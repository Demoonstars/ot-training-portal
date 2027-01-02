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
   for(const name of ['story','guard','pass','person','car','axle','wide','officer','arrival','driver','cab','badge','switch','grip','booth','eyes','walk','drive','rear','left','right','monitor']){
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
   assert.doesNotMatch(read(file),/entry-(?:guard|walker|car|shift|timing|portrait|campus|first-person)\.js|shift-entry\S*\.mp4/);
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
test('КПП · внутри поста и у монитора камера неподвижна, объектив остаётся в кабине',async()=>{
 const {camera,duration}=await timing;
 // Положение остекления и пола из volume-entry.js, ближняя плоскость из volume-engine.js.
 function inside(x,y,z,label){
   assert.ok(Math.abs(x+1.38)<1.125&&Math.abs(z+1.24)<1.238&&y>.16&&y<2.488,label);
 }
 for(const ar of [.36,.49,390/612,.89,.9,1,1366/768,1.9,3.8]){
   for(const key of ['booth','monitor']){
     const q=camera(0,key,false,ar),label=key+' / '+ar;
     for(const still of [false,true])for(let i=0;i<=duration*30;i++){
       assert.deepEqual(camera(i/30,key,still,ar),q,label);
     }
     assert.ok(q.fov>0&&q.fov<180,label);
     const d=q.distance*Math.max(1,q.width/ar);
     const [tx,ty,tz]=q.target;
     const sa=Math.sin(q.azimuth),ca=Math.cos(q.azimuth),se=Math.sin(q.elevation),ce=Math.cos(q.elevation);
     const x=tx+d*sa*ce,y=ty+d*se,z=tz+d*ca*ce;
     inside(x,y,z,label);
     const near=.05,tan=Math.tan(q.fov*Math.PI/360);
     for(const h of [-near*tan,near*tan])for(const w of [-near*tan*ar,near*tan*ar]){
       inside(x-near*sa*ce+w*ca-h*sa*se,y-near*se+h*ce,z-near*ca*ce-w*sa-h*ca*se,label);
     }
     if(key==='monitor'){
       // Центр и размеры поверхности дисплея в entry-post.js с учётом поворота корпуса.
       assert.ok(Math.hypot(tx+1.778,ty-1.398,tz+.434)<.01,label);
       assert.ok(d*tan*ar>.631/2&&d*tan>.358/2,label);
     }else{
       assert.ok(Math.hypot(tx+1.287,ty-1.133,tz+.988)<.05,label);
       assert.ok(q.fov>=60,label);
     }
   }
 }
});
test('КПП · резервные кадры для монитора двух сезонов и разрешений',()=>{
 const art=path.join(src,'art');
 const files=fs.readdirSync(art).filter(f=>/^post-stills-.*\.webp$/.test(f));
 assert.equal(files.length,4);
 const frames=new Map();
 for(const season of ['s','w'])for(const lite of [false,true]){
   const name='post-stills-'+season+(lite?'-lite':'')+'.webp';
   const bytes=fs.readFileSync(path.join(art,name));
   assert.equal(bytes.toString('ascii',0,4),'RIFF',name);
   assert.equal(bytes.readUInt32LE(4)+8,bytes.length,name);
   assert.equal(bytes.toString('ascii',8,12),'WEBP',name);
   let pixels=0;
   for(let p=12;p<bytes.length;){
     const tag=bytes.toString('ascii',p,p+4),size=bytes.readUInt32LE(p+4);
     assert.ok(p+8+size<=bytes.length,name);
     assert.ok(!['EXIF','XMP ','ANIM','ANMF'].includes(tag),name);
     if(tag==='VP8 '){
       pixels++;
       assert.equal(bytes.toString('hex',p+11,p+14),'9d012a',name);
       assert.deepEqual([bytes.readUInt16LE(p+14)&16383,bytes.readUInt16LE(p+16)&16383],lite?[768,442]:[1280,736],name);
     }
     p+=8+size+(size%2);
   }
   assert.equal(pixels,1,name);
   for(const other of frames.values())assert.ok(!other.equals(bytes),name);
   if(lite)assert.ok(bytes.length<frames.get('post-stills-'+season+'.webp').length,name);
   frames.set(name,bytes);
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
