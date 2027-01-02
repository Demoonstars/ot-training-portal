'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const relay=import('../assets/academy/entry-relay.js');
const grid=[0,1,2,3];

test('КПП · первая отрисовка, остановка, перемотка и повтор синхронизируют четыре канала',async()=>{
 const schedule=(await relay).scheduler();
 assert.deepEqual(schedule(0,-1,false,60),grid);
 assert.equal(schedule(0,-1,false,60),null);
 assert.deepEqual(schedule(0,-1,true,60),grid);
 assert.deepEqual(schedule(.02,-1,true,60),[0]);
 assert.deepEqual(schedule(.02,-1,false,60),grid);
 assert.equal(schedule(.02,-1,false,60),null);
 for(const t of [4.85,9.7,9.69,18,0]){
   assert.deepEqual(schedule(t,-1,false,60),grid);
   assert.equal(schedule(t,-1,false,60),null);
 }
});
test('КПП · при воспроизведении на кадр не более одного дополнительного вида',async()=>{
 const {scheduler}=await relay;
 for(const fps of [16,20,30,60])for(const speed of [1,.5,.25]){
   const schedule=scheduler(),rate=fps/speed,seen=[0,0,0,0];
   schedule(0,-1,true,rate);
   for(let j=1;j<=fps*18;j++){
     const next=schedule(j*speed/fps,-1,true,rate);
     assert.equal(next?.length,1);seen[next[0]]++;
   }
   assert.deepEqual(seen,grid.map(()=>fps*18/4));
 }
});
test('КПП · переключение на один объектив и назад при тех же часах',async()=>{
 const {scheduler,channel,tile,views}=await relay;
 const schedule=scheduler();
 assert.deepEqual(views.map(v=>v[0]),['Турникет','Въезд','Переход','Проходная']);
 for(const [i,[x,y]] of [[.25,.75],[.75,.75],[.25,.25],[.75,.25]].entries()){
   assert.equal(tile({x,y}),i);
   assert.equal(channel('cam'+(i+1)),i);
   assert.deepEqual(schedule(5,i,false,30),[i]);
   assert.equal(schedule(5,i,false,30),null);
   assert.deepEqual(schedule(5,-1,false,30),grid);
 }
 for(const v of ['monitor','cam0','cam10','cam5','CAM1',null])assert.equal(channel(v),-1);
});
test('КПП · кадры используют одну цель, восстанавливают рендерер и освобождают память',async t=>{
 const {T,release}=await import('../assets/academy/volume-kit.js');
 const previous=global.document;
 const ctx={};for(const k of ['scale','fillRect','fillText','beginPath','arc','fill'])ctx[k]=()=>{};
 global.document={createElement:()=>({getContext:()=>ctx})};
 t.after(()=>{if(previous===undefined)delete global.document;else global.document=previous});
 for(const lite of [true,false]){
   const panel=new T.Mesh(new T.PlaneGeometry(.6,.35),new T.MeshBasicMaterial({map:new T.Texture()}));
   const scene=new T.Scene();scene.add(panel);
   const monitor=(await relay).relay({T,lite},panel);
   const camera=new T.PerspectiveCamera(36,1.5,.05,110);
   const aim=z=>{camera.position.set(0,0,z);camera.lookAt(0,0,0);camera.updateMatrixWorld()};
   let buffer=null;const targets=new Set(),views=new Set(),areas=[];
   const renderer={getRenderTarget:()=>buffer,setRenderTarget(v){buffer=v},
     render(s,c){
       assert.equal(panel.visible,false);assert.equal(s,scene);
       assert.equal(s.matrixWorldAutoUpdate,false);
       views.add(c);targets.add(buffer);areas.push(buffer.viewport.toArray());
     }};
   const paint=(time=0,name='monitor')=>monitor.paint(renderer,scene,camera,time,false,true,name,60,1,0);
   aim(-1);paint();aim(10);paint();assert.equal(views.size,0);
   // Прогрев не рисует кадры и оставляет первый показ синхронным даже
   // при отказе компиляции. Активная до прогрева цель восстанавливается.
   const before=buffer={},compiled=[];
   renderer.compile=(world,lens)=>{
     compiled.push([world,lens,buffer]);
     if(lite)throw Error('прогрев недоступен');
   };
   monitor.prepare(renderer,scene,camera);
   assert.equal(buffer,before);assert.equal(compiled.length,1);
   assert.equal(compiled[0][0],scene);assert.equal(compiled[0][1],camera);
   assert.ok(compiled[0][2]?.isWebGLRenderTarget);
   assert.equal(views.size,0);buffer=null;
   aim(.8);paint();assert.equal(views.size,4);assert.equal(targets.size,1);
   assert.ok(targets.has(compiled[0][2]));
   const w=lite?320:640,h=w*9/16;
   assert.deepEqual(areas,[[0,h,w,h],[w,h,w,h],[0,0,w,h],[w,0,w,h]]);
   assert.equal(buffer,null);assert.ok(scene.matrixWorldAutoUpdate&&panel.visible);
   paint();assert.equal(areas.length,4);paint(8,'cam2');assert.deepEqual(areas.at(-1),[0,0,w*2,h*2]);
   assert.equal(targets.size,1);assert.equal(areas.length,5);
   let freed=0;
   for(const target of targets)target.addEventListener('dispose',()=>freed++);
   release(scene);assert.equal(freed,1);
 }
});
