// node tests/mini-browser.cjs — три модели, физическое движение, жесты, пауза и смена тем.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost/ot-training-portal/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true});
 try {
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'no-preference',locale:'ru-RU'});
 const page=await context.newPage();page.setDefaultTimeout(9500);
 const errors=[],external=[],requests=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await context.route('**/*',route=>{
   const url=route.request().url();
   if(!url.startsWith(base)||route.request().method()!=='GET'){external.push(url);return route.abort();}
   const file=path.resolve(root,decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]));
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){console.log('missing',url);return route.fulfill({status:404})}
   requests.push(path.basename(file));return route.fulfill({path:file});
 });
 const files=['course-electrical-safety.html','el-group-1.html','el-group-2-materials.html','el-group-3.html'];
 const size=(width,height)=>page.setViewportSize({width,height});
 const open=async(i,to,sel)=>{
   await page.goto(base+files[i]+to);
   await page.locator(sel).first().waitFor();
   await page.evaluate(()=>document.fonts.ready);
 };
 const winter=async on=>{if(!!await page.locator('html.winter').count()!==on)await page.locator('.season').click()};

 await context.addInitScript(()=>{
   localStorage.setItem('ot-training:eb:2:winter','1');
   localStorage.setItem('ot-training:winter:motion','1');
   const mode=location.search;
   if(mode.includes('noworker'))Object.defineProperty(window,'Worker',{value:undefined});
   if(mode.includes('nogl'))Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined});
   Object.defineProperty(navigator,'hardwareConcurrency',{value:mode.includes('lite')?2:8});
   Object.defineProperty(navigator,'deviceMemory',{value:8});
   Object.defineProperty(navigator,'connection',{value:{saveData:mode.includes('save')}});
 });
 const visible=s=>page.locator(s).waitFor();
 const gone=s=>page.locator(s).first().waitFor({state:'detached'});
 const enter=s=>page.locator(s).press('Enter');
 const check=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await context.addInitScript(()=>{
   const frames=window.vehicleFrames=[];
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
   proto.drawImage=function(src,...args){
     if(src.dataset?.mesh)frames.push([src.dataset.mesh,src.width,src.height]);
     return draw.call(this,src,...args);
   };
 });
 const scene='.mini-room canvas',mesh=page.locator(scene);
 const close=async()=>{
   await page.keyboard.press('Escape');
   await gone('.mini-room');
   assert.equal(await page.locator('html.mini-open').count(),0);
 };
 const count=()=>page.evaluate(()=>vehicleFrames.length);
 const geometry=async()=>{
   await check();
   assert.ok(await page.locator('.mini-room').evaluate(d=>{
     const r=d.getBoundingClientRect();
     const fits=Array.from(d.querySelectorAll('button')).every(b=>{
       if(!b.getClientRects().length)return b.classList.contains('mini-home')&&innerHeight<=340&&innerWidth>innerHeight;
       const a=b.getBoundingClientRect();
       return a.x>=r.x&&a.right<=r.right+1&&a.y>=r.y&&a.bottom<=r.bottom+1;
     });
     return fits&&d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1;
   }));
 };
 for(const mobile of [false,true])for(const i of [0,1,2,3]){
   await size(mobile?360:1366,mobile?820:850);
   const button=i?'.line-keys .mini-call':'.panorama .mini-call';
   const kind=i?'train':'air';
   requests.length=0;
   await open(i,mobile?'?lite':'',i?'.bench-rail':button);
   if(i)await page.locator('.bench-rail').first().scrollIntoViewIfNeeded();
   await visible(button);
   if(mobile&&i)assert.ok(await page.evaluate(()=>{
     const keys=document.querySelector('.line-keys'),rail=document.querySelector('.bench-rail');
     return keys.getBoundingClientRect().top+1>=rail.getBoundingClientRect().bottom&&
       Array.from(keys.children).every(b=>b.getBoundingClientRect().height>=44);
   }),'На телефоне управление должно находиться под поездом');
   if(mobile)assert.ok(!requests.some(r=>r.startsWith('mini-faces-')));
   if(mobile)assert.ok(!requests.some(r=>/mini-(mesh|light|train|air|bogie|cast|pose)\.js$/.test(r)));
   if(!i){await visible('.festival-key');await enter('.festival-key');}
   if(!mobile||!i)await page.waitForFunction(k=>vehicleFrames.filter(v=>v[0]===k).length>3,kind);
   assert.ok(!requests.some(r=>/^mini-(portrait-|fibres)/.test(r)),'Крупные планы загружаются только при осмотре');
   await enter(button);await visible(scene);await geometry();
   const n=await count();
   assert.equal(await mesh.getAttribute('data-mesh'),kind);
   assert.equal(await page.evaluate(()=>typeof window.ebMiniMesh),'undefined','Сетка должна собираться в отдельном потоке');
   await page.waitForFunction(()=>{const c=document.querySelector('.mini-room canvas');return c.width>300&&c.height>150;});
   assert.equal(await mesh.evaluate(c=>c.getContext('webgl2').getError()),0);
   const triangles=Number(await mesh.getAttribute('data-faces'));
   assert.ok(mobile?triangles<44500:triangles>100000&&triangles<190000);
   const detail=Number(await mesh.getAttribute('data-portraits'));
   assert.ok(mobile?detail>7000&&detail<20700:detail>30000&&detail<155000);
   await enter('.mini-people');await visible('.mini-people[aria-pressed=true]');
   for(let z=0;z<5;z++)await enter('.mini-in');
   await page.waitForTimeout(330);
   assert.equal(await mesh.evaluate(c=>c.getContext('webgl2').getError()),0);
   const atlas=['mini-faces-'+kind+'-lite.webp','mini-'+(mobile?'faces-':'portrait-')+kind+'.webp',
     mobile?'mini-fibres-lite.webp':'mini-fibres.webp'];
   assert.deepEqual([...new Set(requests.filter(f=>/^mini-(faces-|portrait-|fibres)/.test(f)))].sort(),atlas.sort());
   const portraits=i?10:4;
   for(let p=1;p<=portraits;p++){
     assert.ok((await page.locator('#mini-title').innerText()).endsWith(' · '+p+'/'+portraits));
     await geometry();
     await enter('.mini-next');
   }
   await enter('.mini-prev');
   assert.ok((await page.locator('#mini-title').innerText()).endsWith(' · '+portraits+'/'+portraits));
   await enter('.mini-people');await visible('.mini-people[aria-pressed=false]');
   await enter('.mini-home');await gone('.mini-browse');
   const expected=i?'Купе':'Фара';
   if(i){
     await enter('.mini-cuts [data-frost]');
     assert.equal(await page.locator('#mini-title').innerText(),'Дед Мороз');
     await page.waitForTimeout(140);await geometry();
   }
   await enter('.mini-cuts button:nth-child(5)');
   assert.equal(await page.locator('.mini-cuts [aria-pressed=true]').textContent(),expected);
   if(!i)await enter('.mini-cuts button:nth-child(2)');
   const totalViews=i?5:3;
   const visit=new Set();
   for(let j=0;j<totalViews;j++){
     visit.add(await page.locator('#mini-title').innerText());
     await enter('.mini-next');
   }
   assert.equal(visit.size,totalViews,'Все ракурсы доступны с клавиатуры');
   await enter('.mini-prev');
   assert.equal(await page.locator('#mini-title').innerText(),i?'Купе 2 из 5':'Штурман');
   await geometry();
   await enter('.mini-side');await visible('.mini-side[aria-pressed=true]');
   await enter('.mini-next');
   assert.equal(await page.locator('#mini-title').innerText(),i?'Купе 1':'Навигатор');
   await geometry();await enter('.mini-side');
   await enter('.mini-in');await enter('.mini-out');await enter('.mini-home');
   await gone('.mini-browse');
   await page.keyboard.press('ArrowLeft');
   const r=await mesh.boundingBox();
   await page.mouse.move(r.x+r.width*.5,r.y+r.height*.5);await page.mouse.down();
   await page.mouse.move(r.x+r.width*.26,r.y+r.height*.7,{steps:5});await page.mouse.up();
   await enter('.mini-turn');await visible('.mini-turn[aria-pressed=true]');
   await enter('.mini-toggle');
   for(const [w,h] of mobile?[[320,580],[697,338],[568,320]]:[[768,900],[1024,742]]){
     await size(w,h);await page.waitForTimeout(80);await geometry();
   }
   assert.equal(await count(),n,'Фоновая сцена должна остановиться на время осмотра');
   await close();await visible(button+':focus');
   if(i){
     await enter('.line-keys .line-expand');await visible('.line-room[open]');
     await enter('.line-room .mini-call');await visible(scene);
     await close();await visible('html.line-viewing .line-room[open]');
     await page.keyboard.press('Escape');await gone('.line-room');
   }
   assert.ok(!requests.some(r=>r.startsWith('mini-spruce')),'Ель не должна загружаться вместе с транспортом');
   const spruce=button.replace('mini-call','spruce-call');
   await visible(spruce);
   if(i===0||i===2){
     await size(mobile?320:1230,mobile?580:798);
     await enter(spruce);await visible(scene);await geometry();const before=await count();
     assert.equal(await mesh.getAttribute('data-mesh'),'spruce');
     assert.equal(await page.locator('.spruce-room.mini-idle').count(),mobile?1:0);
     await enter('.mini-snow');await visible('.mini-toggle[aria-label="Приостановить движение"]');
     await enter('.mini-illumination');await visible('.mini-illumination[aria-pressed=true]');
     await enter('.mini-cuts button:nth-child(3)');
     assert.equal(await page.locator('.mini-browse').count(),0);
     await page.keyboard.press('ArrowRight');
     await page.waitForTimeout(360);
     assert.equal(await mesh.evaluate(c=>c.getContext('webgl2').getError()),0);
     assert.equal(await count(),before,'Фон не отрисовывается при осмотре ели');
     await close();await visible(spruce+':focus');
   }
   console.log(kind,i,mobile?'lite':'full',triangles);
 }
 await size(390,830);await page.emulateMedia({reducedMotion:'reduce'});
 await open(0,'?noworker','.panorama .mini-call');await enter('.panorama .mini-call');await visible(scene);
 assert.equal(await page.evaluate(()=>typeof window.ebMiniMesh),'function','Без Worker доступна локальная сборка');
 await visible('.mini-toggle[aria-label="Запустить движение"]');
 await close();await winter(false);assert.equal(await page.locator('.mini-call').isVisible(),false);
 await page.emulateMedia({reducedMotion:'no-preference'});
 requests.length=0;
 await open(0,'?lite-save','.panorama .mini-call');
 await enter('.panorama .mini-call');await visible(scene);await enter('.mini-people');
 await page.waitForTimeout(350);
 assert.deepEqual(requests.filter(f=>/^mini-(faces-|portrait-|fibres)/.test(f)),['mini-faces-air-lite.webp']);
 await close();
 for(const i of [0,1]){
   requests.length=0;
   await open(i,'?nogl',i?'.bench-rail':'.panorama');
   if(i)await page.locator('.bench-rail').first().scrollIntoViewIfNeeded();
   await enter(i?'.line-keys .mini-call':'.panorama .mini-call');
   await visible('.mini-room.unavailable img');
   await enter('.mini-cuts button:nth-child(3)');
   await page.waitForFunction(()=>document.querySelector('.mini-room img')?.naturalWidth>0);
   assert.equal(requests.filter(f=>/^mini-.*\.webp$/.test(f)).length,2);
   await close();
   await enter(i?'.line-keys .spruce-call':'.panorama .spruce-call');
   await visible('.spruce-room.unavailable img');
   await enter('.mini-cuts button:nth-child(4)');
   await page.waitForFunction(()=>{const img=document.querySelector('.spruce-room img');return img?.naturalWidth&&img.src.includes('spruce-3');});
   await close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
