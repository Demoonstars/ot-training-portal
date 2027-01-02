'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');

// Подменены лишь декодирование атласа и кисти Canvas. Геометрия, материалы
// и деформации — те же объекты Three, что получит рендерер в смене.
for(const lite of [true,false]){
 test('КПП · геометрия трёх лиц, взгляд и перемотка · '+(lite?'телефон':'полный режим'),async t=>{
   const {portrait,prepareFaces}=await import('../assets/academy/entry-portrait.js');
   const {kit,release,T}=await import('../assets/academy/volume-kit.js');
   const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
     putImageData(){},fillRect(){},beginPath(){},moveTo(){},quadraticCurveTo(){},stroke(){},
     createRadialGradient:()=>({addColorStop(){}})};
   const previous={document:global.document,Image:global.Image};
   t.after(()=>{for(const [key,value] of Object.entries(previous)){
     if(value===undefined)delete global[key];else global[key]=value;
   }});
   global.document={createElement:()=>({getContext:()=>ctx})};
   global.Image=class {set src(v){this.onload()}};
   await prepareFaces(lite);
   const scene=new T.Scene(),k=kit(scene,'ot-intro',true,lite);
   t.after(()=>release(scene));
   const maps=new Set();
   for(const role of ['guard','walker','driver']){
     const head=k.group(k.root),act=portrait(k,head,role);
     const moving=[];
     head.traverse(o=>{
       if(!o.isMesh)return;
       const g=o.geometry,n=g.attributes.position.count;
       for(const a of [...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()]){
         assert.equal(a.count,n);assert.ok(a.array.every(Number.isFinite));
       }
       if(g.index)assert.ok(g.index.array.every(i=>i<n));
       if(o.morphTargetInfluences)moving.push(o);
     });
     assert.equal(moving.length,lite?1:2);
     const face=moving.find(o=>o.geometry.attributes.anatomy);
     maps.add(face.material.map);
     const shader={uniforms:{},vertexShader:'',fragmentShader:''};
     face.material.onBeforeCompile(shader);
     const {acting,portraitEye}=shader.uniforms;
     const uv=face.geometry.attributes.uv,version=uv.version;
     const pose=()=>[acting.value.toArray(),portraitEye.value.toArray(),...moving.map(o=>o.morphTargetInfluences.slice())];
     const cue={blink:0,smile:.59,brow:-.27,lookX:.84,lookY:.21};
     act(4.73,cue);const reference=pose();
     assert.notEqual(acting.value.x,0);
     if(!lite&&role!=='walker')assert.equal(moving[1].morphTargetInfluences[2],cue.smile);
     act(11.04,{...cue,blink:1});
     assert.equal(portraitEye.value.w,0);
     assert.equal(Math.abs(acting.value.x)+Math.abs(acting.value.y),0);
     act(4.73,cue);assert.deepEqual(pose(),reference);
     assert.equal(uv.version,version,'Движение глаз не должно перезаписывать UV всей головы');
   }
   assert.equal(maps.size,1);
 });
}
