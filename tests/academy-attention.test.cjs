'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');

test('КПП · камера из кресла в сюжете, при ручном выборе и при снижении движения',async()=>{
 const {camera}=await import('../assets/academy/entry-timing.js');
 for(const ar of [.41,.86,1.52,2.1])for(const time of [0,2.15,8.78,8.79,9.12,9.57,9.58,15.77,18]){
   const view=camera(time,'eyes',false,ar);
   assert.ok(view.eyes&&view.fov>=58&&view.fov<=96);
   assert.equal(!!camera(time,'story',false,ar).eyes,time>=8.79&&time<9.58);
   assert.deepEqual(camera(time,'story',true,ar),camera(time,'wide',true,ar));
   assert.deepEqual(camera(time,'eyes',true,ar),view);
 }
});

test('КПП · дежурный сопровождает реальные лица и окна повёрнутого монитора при перемотке',async t=>{
 const {T,kit,release}=await import('../assets/academy/volume-kit.js');
 const {guard}=await import('../assets/academy/entry-guard.js');
 const {walker}=await import('../assets/academy/entry-walker.js');
 const {vehicle}=await import('../assets/academy/entry-car.js');
 const {movement}=await import('../assets/academy/entry-timing.js');
 // Геометрия и анимация штатные. Вместо растеризации достаточно холста без вывода.
 const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
   createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},
   {get:(obj,key)=>obj[key]||(()=>{})});
 const old=global.document,oldImage=global.Image;
 global.Image=class {set src(url){this.onload?.()}};
 t.after(()=>{if(oldImage===undefined)delete global.Image;else global.Image=oldImage;});
 global.document={createElement:()=>({getContext:()=>ctx})};
 t.after(()=>{if(old===undefined)delete global.document;else global.document=old;});
 const scene=new T.Scene(),k=kit(scene,'ot-intro',true,true);
 t.after(()=>release(scene));
 const heads={},display=k.group(k.root,-1.778,1.398,-.434);
 display.rotation.set(-.112,Math.PI-.4,0,'YXZ');
 const actors={...k,heads,display,onHead:(role,node)=>{heads[role]=node;}};
 const p=Object.fromEntries(['iron','steel','rubber','zinc','snow'].map(name=>[name,k.mat(0x608090,.4,.7)]));
 const pose=guard({...actors,root:k.group(k.root,0,-.185,0)},p);
 const walk=walker(actors,p),drive=vehicle(actors,p),s=pose.sight;
 const v=(...args)=>new T.Vector3(...args);
 function sample(time){
   const {z,speed,braking}=movement(time);
   walk(time);drive(time,z,speed,braking);pose(time);
   return [...s.point.toArray(),...s.eye.toArray(),s.yaw,s.pitch,...s.head.quaternion.toArray()];
 }
 const snapshots=[];
 const last=v();
 for(let i=0;i<=1080;i++){
   const snap=sample(i/60);
   assert.ok(snap.every(Number.isFinite));
   assert.ok(s.eye.y>1.5&&s.eye.y<1.8);
   if(i){
     assert.ok(last.distanceTo(s.eye)<.021,'скачок камеры '+i);
     assert.ok(Math.abs(s.yaw-snapshots[i-1][6])<.17,'рывок поворота '+i);
   }
   snapshots.push(snap);last.copy(s.eye);
 }
 for(let i=1080;i>=0;i-=13)assert.deepEqual(sample(i/60),snapshots[i]);
 for(const [time,role] of [[2.24,'walker'],[5.61,'walker'],[9.2,'driver'],[11.98,'driver'],[15.33,'driver']]){
   sample(time);
   assert.equal(s.focus,role);
   const target=()=>heads[role].localToWorld(role==='walker'?v(0,.068,-.084):v(0,0,.084));
   assert.ok(s.point.distanceTo(target())<1e-8);
   const before=s.point.clone();
   heads[role].position.y+=.05;pose(time);
   assert.ok(s.point.distanceTo(before)>.04&&s.point.distanceTo(target())<1e-8);
   heads[role].position.y-=.05;
 }
 for(const [time,role] of [[.5,'gate'],[4.73,'gate'],[6.91,'road'],[17.45,'zebra']]){
   sample(time);assert.equal(s.focus,role);
   const local=display.worldToLocal(s.point.clone());
   assert.ok(Math.abs(local.z)<1e-8&&Math.abs(local.x)<.315&&Math.abs(local.y)<.179);
 }
 sample(10.32);
 assert.equal(s.focus,'button');
 assert.ok(s.point.distanceTo(v(-.783,1.278,-.602))<.003);
});
