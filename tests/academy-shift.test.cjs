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
   for(const name of ['story','guard','pass','person','car','axle','wide']){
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
   assert.doesNotMatch(read(file),/entry-(?:guard|walker|car|shift|timing)\.js|shift-entry\S*\.mp4/);
 }
 assert.match(read('volume.js'),/import\('\.\/entry-shift\.js/);
 for(const id of ['car','guard','walker','shift','timing']){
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
