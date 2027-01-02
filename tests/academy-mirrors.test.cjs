'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const library=import('../assets/academy/volume-kit.js');
const mirrors=import('../assets/academy/entry-mirrors.js');

test('КПП · зеркало отражает наблюдателя и все четыре угла при наклоне кузова',async()=>{
 const {T}=await library;
 const {optics}=await mirrors;
 const v=(...args)=>new T.Vector3(...args);
 const root=new T.Group(),glass=new T.Group(),camera=new T.PerspectiveCamera();
 root.add(glass);root.position.set(1.31,.04,-6.8);root.rotation.set(.03,-.13,.07);
 const project=optics(T);
 for(const side of [0,1,-1]){
   const w=side?.199:.229,h=side?.11:.065;
   glass.position.set(.873*side,side?1.034:1.338,side?.528:.351);
   glass.rotation.set(side?.07:-.234,Math.PI+(side?.43*side:-.485),-.14,'YXZ');
   const center=glass.getWorldPosition(v()),n=glass.getWorldDirection(v());
   for(const dx of [-.08,0,.08]){
     const eye=root.localToWorld(v(.344+dx,1.2,.111));
     assert.equal(project(camera,glass,w,h,eye),true);
     const line=eye.clone().sub(center);
     assert.ok(camera.position.distanceTo(line.reflect(n).add(center))<1e-8);
     // Изображение в FBO ещё не перевёрнуто по U. Высота сохраняется.
     for(const x of [-1,1])for(const y of [-1,1]){
       const p=glass.localToWorld(v(x*w/2,y*h/2,0)).project(camera);
       assert.ok(p.distanceTo(v(-x,y,-1))<1e-6);
     }
     // Отражённый луч за кромкой должен попасть в ту же точку стекла.
     const spot=glass.localToWorld(v(.023,-.01,0));
     const ray=spot.clone().sub(eye).normalize().reflect(n);
     const world=spot.clone().addScaledVector(ray,7).project(camera);
     assert.ok(Math.abs(world.x+.046/w)<1e-7&&Math.abs(world.y+.02/h)<1e-7);
     assert.ok(world.z>-1&&world.z<1);
   }
   assert.equal(project(camera,glass,w,h,center.clone().addScaledVector(n,-1)),false);
 }
});

for(const lite of [false,true])test('КПП · три отражения без рекурсии, остановка, перемотка и освобождение '+(lite?'lite':'full'),async()=>{
 const {T,release}=await library;
 const {reflections}=await mirrors;
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(82,1,.05,110),campus=new T.Group();
 scene.add(campus);campus.visible=false;eye.position.z=-1;eye.lookAt(0,0,0);eye.updateMatrixWorld();
 const panes=[],views=[],targets=new Set();
 const m=reflections({T,lite,mesh:(parent,geo,mat,x,y,z)=>{
   const a=new T.Mesh(geo,mat);parent.add(a);a.position.set(x,y,z);panes.push(a);return a;
 }});
 for(const [x,name] of [[-.35,'right'],[0,'rear'],[.35,'left']]){
   const group=new T.Group();group.position.x=x;scene.add(group);
   m.add(name,group,.2,.11,0,.009);
   const p=new T.Vector3();assert.ok(m.point(name,p));assert.equal(p.x,x);
 }
 assert.equal(m.point('unknown',new T.Vector3()),false);
 const initial={};let buffer=initial,freed=0;
 const renderer={shadowMap:{needsUpdate:true},getRenderTarget:()=>buffer,setRenderTarget:value=>{buffer=value},
   render:(s,cam)=>{
     targets.add(buffer);
     const refresh=renderer.shadowMap.needsUpdate;
     renderer.shadowMap.needsUpdate=false;
     views.push({refresh,rect:buffer.viewport.toArray(),hidden:panes.every(a=>!a.visible),camera:cam,outer:campus.visible});
   }};
 const draw=(t,active)=>m.update(renderer,scene,eye,t,active,1,'drive',campus);
 draw(0,true);
 assert.equal(views.length,3);assert.equal(targets.size,1);
 assert.ok(views.every(v=>v.hidden&&v.outer));
 assert.equal(new Set(views.map(v=>v.camera)).size,3);
 const [target]=targets;target.addEventListener('dispose',()=>freed++);
 assert.equal(target.width,lite?384:896);
 assert.equal(target.height,lite?224:512);
 assert.deepEqual(views.map(v=>v.rect),[[target.width/2,0,target.width/2,target.height/2],[0,target.height/2,target.width,target.height/2],[0,0,target.width/2,target.height/2]]);
 assert.ok(panes.every(p=>p.visible&&p.material.uniforms.ready.value===1));
 assert.deepEqual(views.map(v=>v.refresh),[true,false,false]);
 assert.equal(buffer,initial);assert.ok(scene.matrixWorldAutoUpdate&&!renderer.shadowMap.needsUpdate&&!campus.visible);
 draw(.001,true);assert.equal(views.length,3);
 draw(.001,false);assert.equal(views.length,6);
 renderer.shadowMap.needsUpdate=true;
 draw(0,true);assert.equal(views.length,9);
 assert.deepEqual(views.slice(-3).map(v=>v.refresh),[true,false,false]);
 eye.lookAt(0,0,-2);eye.updateMatrixWorld();draw(.25,true);assert.equal(views.length,9);
 eye.lookAt(0,0,0);eye.updateMatrixWorld();
 renderer.shadowMap.needsUpdate=true;
 renderer.render=()=>{throw Error('отказ GPU')};draw(.251,true);
 assert.equal(freed,1);assert.equal(buffer,initial);
 assert.ok(panes.every(p=>p.visible&&p.material.uniforms.ready.value===0&&!p.material.uniforms.frames.value));
 assert.ok(scene.matrixWorldAutoUpdate&&renderer.shadowMap.needsUpdate&&!campus.visible);
 release(scene);assert.equal(freed,1);
});
