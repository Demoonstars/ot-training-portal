'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../assets/academy');
const read=f=>fs.readFileSync(path.join(src,f),'utf8');
const timing=import('data:text/javascript;base64,'+Buffer.from(read('entry-timing.js')).toString('base64'));
test('КПП · пауза перед шлагбаумом, зазор перед зеброй, отсутствие движения до подъёма',async()=>{
 const {duration,movement}=await timing;
 assert.equal(duration,18);
 let last=movement(0);
 for(let i=0;i<=duration*60;i++){
   const t=i/60,m=movement(t);
   assert.ok(m.z>=last.z&&m.z-1.95>=-9.69&&m.z+1.95<1.3);
   assert.ok(m.speed>=0&&m.speed<1.6);
   if(m.motor<4.2)assert.ok(m.z+1.95<-.7);
   if(t>=9.48&&t<=13.66)assert.equal(m.speed,0);
   if(t>=9.48&&t<=13.21)assert.equal(m.braking,1);
   if(t>=13.61)assert.equal(m.motor,4.2);
   if(t>=17.71)assert.equal(m.speed,0);
   last=m;
 }
 assert.equal(last.braking,1);
 assert.ok(last.z+1.95>.8);
});
test('КПП · створка ждёт пропуск и остаётся открытой до выхода человека',async()=>{
 const {movement}=await timing;
 for(let i=0;i<=1080;i++){
   const t=i/60,{gate}=movement(t);
   assert.ok(gate>=0&&gate<=1);
   if(t<=5.25||t>=10.18)assert.equal(gate,0);
   if(t>=6.5&&t<=9.2)assert.equal(gate,1);
 }
});
test('КПП · все камеры и перемотка повторяемы в обоих направлениях',async()=>{
 const {duration,stages,movement,camera}=await timing;
 assert.equal(stages[0][0],0);
 stages.forEach(([t,text],i)=>{assert.ok(text.length&&t<duration);if(i)assert.ok(stages[i-1][0]<t);});
 const frames=Array.from({length:1081},(_,i)=>movement(i/60));
 for(let i=1080;i>=0;i--)assert.deepEqual(movement(i/60),frames[i]);
 for(const ar of [.54,1,1.9,3.8]){
   for(const name of ['story','guard','pass','person','car','axle','wide','officer','arrival','driver','cab','badge','switch','grip']){
     for(let i=0;i<=duration*10;i++){
       const q=camera(i/10,name,false,ar);
       assert.ok([...q.target,q.width,q.distance,q.azimuth,q.elevation].every(Number.isFinite));
       assert.ok(q.distance>0&&q.width>0);
     }
   }
   assert.deepEqual(camera(0,'story',true,ar),camera(duration,'story',true,ar));
 }
});
test('КПП · смена подключается отдельно от инспекции и расследования',()=>{
 for(const file of ['guide.js','volume-entry.js','incident.js','patrol.js','patrol-room.js']){
   assert.doesNotMatch(read(file),/entry-(?:guard|walker|car|shift|timing|portrait)\.js|shift-entry\S*\.mp4/);
 }
 assert.match(read('volume.js'),/import\('\.\/entry-shift\.js/);
 for(const id of ['car','guard','walker','shift','timing','portrait']){
   assert.doesNotMatch(read('entry-'+id+'.js'),/https?:|requestAnimationFrame|setTimeout|localStorage|fetch\(|setInterval/);
 }
});
test('КПП · видео обоих сезонов в H.264 без звуковой дорожки, метаданные впереди',()=>{
 for(const suffix of ['','-w']){
   const b=fs.readFileSync(path.join(src,'art','shift-entry'+suffix+'.mp4'));
   assert.ok(b.length<2550000&&b.length>160000);
   assert.equal(b.toString('ascii',4,8),'ftyp');
   assert.ok(b.indexOf('moov')>0&&b.indexOf('moov')<b.indexOf('mdat'));
   assert.ok(b.subarray(0,b.indexOf('mdat')).includes('avc1'));
   assert.ok(!b.subarray(0,b.indexOf('mdat')).includes('soun'));
 }
});
test('КПП · лица трёх персонажей имеют общую локальную карту и отдельный бюджет для телефона',()=>{
 for(const role of ['guard','walker','car']){
   assert.match(read('entry-'+role+'.js'),/from '\.\/entry-portrait\.js/);
 }
 for(const [suffix,limit] of [['',390000],['-lite',60000]]){
   const image=fs.readFileSync(path.join(src,'art','shift-faces'+suffix+'.webp'));
   assert.equal(image.toString('ascii',0,4),'RIFF');
   assert.equal(image.toString('ascii',8,12),'WEBP');
   assert.ok(image.length<limit&&image.length>20000);
   assert.ok(!image.includes('EXIF')&&!image.includes('XMP '));
 }
});
test('КПП · камера у охранника не пересекает переднее стекло даже на вытянутом экране',async()=>{
 const {camera,duration}=await timing;
 const front=-1.24+1.238; // положение передней плоскости в volume-entry.js
 for(const ar of [.36,.49,.58,.67,1,1.9,3.8]){
   for(const still of [true,false]){
     for(let i=0;i<=duration*30;i++){
       const q=camera(i/30,'officer',still,ar);
       const distance=q.distance*Math.max(1,q.width/ar);
       const z=q.target[2]+distance*Math.cos(q.azimuth)*Math.cos(q.elevation);
       assert.ok(z<front-.015);
     }
   }
 }
});
test('КПП · камеры деталей приходят к рабочему моменту во всех профилях',async()=>{
 const {camera,movement}=await timing;
 const options=[...read('volume.js').matchAll(/<option value="(\w+)" data-time="([\d.]+)"/g)];
 assert.deepEqual(options.map(([,id,t])=>[id,+t]),[['badge',4.85],['switch',10.32],['grip',9.7]]);
 for(const [,id,at] of options){
   const t=Number(at);
   for(const ar of [.4,.54,1.53,2.1])for(const reduced of [true,false]){
     const q=camera(t,id,reduced,ar);
     assert.ok(q.distance>=.52&&q.distance<.65);
     assert.ok(q.target[1]>.95&&q.target[1]<1.59);
     if(id==='badge')assert.equal(movement(t).gate,0);
     if(id==='switch')assert.ok(q.target[2]+q.distance*Math.max(1,q.width/ar)*Math.cos(q.azimuth)*Math.cos(q.elevation)<-.08);
     if(id==='grip'){
       assert.equal(movement(t).speed,0);
       const delta=camera(17,id,reduced,ar).target[2]-q.target[2];
       assert.ok(Math.abs(delta-(movement(17).z-movement(t).z))<1e-12);
     }
   }
 }
});
