// node tests/rail-browser.cjs — движение миниатюры, управление и ограничения для телефона.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost/ot-training-portal/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true});
 try {
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'no-preference',locale:'ru-RU'});
 const page=await context.newPage();page.setDefaultTimeout(5200);
 let errors=[],external=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await context.route('**/*',route=>{
   const url=route.request().url();
   if(!url.startsWith(base)||route.request().method()!=='GET'){external.push(url);return route.abort();}
   const file=path.resolve(root,decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]));
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){console.log('missing',url);return route.fulfill({status:404})}
   return route.fulfill({path:file});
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
   if(location.href==='about:blank')return;
   localStorage.setItem('ot-training:eb:2:winter','1');
   const mode=location.search;
   if(mode.includes('lite'))Object.defineProperty(navigator,'hardwareConcurrency',{value:2});
   if(mode.includes('save'))Object.defineProperty(navigator,'connection',{value:{saveData:true}});
   // Замеряем фактическую отрисовку, не меняя часы и параметры самого курса.
   const logs=window.railFrames=[];
   const prototype=CanvasRenderingContext2D.prototype,draw=prototype.drawImage;
   prototype.drawImage=function(img,...args){
     if(img.dataset?.mesh==='train'){
       // Проекция единого состава в WebGL. Для запасного варианта ниже по-прежнему
       // измеряем по отдельности два кузова на одинаковой высоте.
       const m=this.getTransform();
       logs.push({at:performance.now(),x:m.e,floor:m.f,mesh:true,car:false,
         width:this.canvas.width,stop:this.canvas.dataset.stop});
     }
     if(img.src&&/\/express-\d+\.webp/.test(img.src)){
       const m=this.getTransform();
       logs.push({at:performance.now(),x:m.e,y:m.f+args[5]*m.d,
         floor:m.f+(args[5]+args[7])*m.d,car:args[1]>0,width:this.canvas.width,stop:this.canvas.dataset.stop});
     }
     return draw.call(this,img,...args);
   };
 });
 const settle=ms=>page.waitForTimeout(ms);
 const n=()=>page.evaluate(()=>railFrames.length);
 const line=page.locator('.bench-rail'),toggle=page.locator('.line-keys .line-toggle');
 const animated=async()=>{
   const before=await n();await page.waitForFunction(a=>railFrames.length>a+6,before);
 };
 const stopped=async()=>{
   await settle(180);const count=await n();await settle(320);assert.equal(await n(),count);
 };
 const center=()=>line.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
 const card=async(g,query='')=>{
   await open(g,query,'.bench-library');await center();await toggle.waitFor();
 };
 const requests=[];
 // Завершаем предыдущий документ, прежде чем считать запросы нового.
 // Иначе фон и хвоя следующего перегона могут прийти от старого маршрута.
 const freshPage=async()=>{
   await page.goto('about:blank');
   requests.length=0;
 };
 page.on('request',r=>{if(/\/(rail-|line-|express-|pines-)\d/.test(r.url()))requests.push(r.url())});
 const click=sel=>page.locator(sel).click();
 const fit=async()=>{
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.line-room,.line-keys')].some(el=>el.scrollWidth>el.clientWidth+1)),false);
 };
 for(const g of [1,2,3]){
   await size(1366,800);await card(g);
   await animated();
   const frames=await page.evaluate(()=>railFrames.slice(-8));
   for(let j=frames[0].car?1:0;j<frames.length;j++){
     if(frames[j].mesh){
       assert.ok(Number.isFinite(frames[j].floor)&&frames[j].floor>0);
       continue;
     }
     const a=frames[j],b=frames[j+1];
     assert.ok(!a.car&&b.car&&a.x<b.x);
     assert.ok(Math.abs(a.floor-b.floor)<a.width*.006,'Кузова должны опираться на колёса на одной высоте');
     j++;
   }
   const engines=frames.filter(f=>!f.car);
   assert.ok(engines[0].x>engines.at(-1).x,'Состав едет влево');
   await toggle.press('Enter');await stopped();await toggle.press('Space');await animated();
   await page.locator('.line-expand').press('Enter');
   await page.locator('.line-room[open] canvas').waitFor();
   assert.equal(await page.locator('html.line-viewing').count(),1);
   assert.equal(await page.locator('.sky.lit').count(),0,'Обложка не должна работать за панорамой');
   assert.equal(await page.locator('.bench-library[open]').count(),0);
   assert.equal(await line.locator('canvas').count(),0);
   for(const width of [1440,820,390,320]){
     await size(width,740);await click('.line-zoom');await fit();
   }
   for(const i of [1,0,2]){
     const button=page.locator('.line-route button').nth(i);
     await button.click();await page.waitForFunction(k=>document.querySelectorAll('.line-route button')[k].ariaPressed==='true',i);
   }
   await click('.line-room .line-toggle');await stopped();
   await page.keyboard.press('Escape');
   await line.locator('canvas').waitFor();await stopped();
   assert.equal(await page.locator('html.line-viewing').count(),0);
   assert.ok(await page.locator('.line-expand:focus').count());
   await center();await toggle.click();await animated();await fit();
   await page.locator('.bench-library summary').press('Enter');
   await page.locator('.bench-library[open] .bench').waitFor();
   await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
   // Изменение scrollTop опережает уведомление наблюдателей о выходе из кадра.
   await line.evaluate(panel=>new Promise(resolve=>{
     const observer=new IntersectionObserver(([entry])=>{
       if(!entry.isIntersecting){observer.disconnect();resolve();}
     });
     observer.observe(panel);
   }));
   await stopped();await center();await animated();
   await page.evaluate(()=>location.hash='lesson-1');
   await page.waitForSelector('.bench-rail',{state:'detached'});await stopped();
   await page.evaluate(()=>location.hash='');await center();await animated();
   assert.equal(await page.locator('.line-keys').count(),1);
   await winter(false);await page.locator('.line-keys').waitFor({state:'detached'});await stopped();
   await winter(true);await center();await animated();
   await page.emulateMedia({reducedMotion:'reduce'});await stopped();
   await page.emulateMedia({reducedMotion:'no-preference'});await animated();
   await freshPage();await card(g,'?lite');
   assert.equal(requests.length,2,'На старте нужны только компактный фон и состав');
   assert.ok(requests.some(r=>r.endsWith('express-320.webp')));
   assert.ok(requests.some(r=>r.endsWith('line-'+g+'-576.webp')));
   await animated();await click('.line-expand');await click('.line-route button:last-child');await settle(360);
   assert.ok(await page.evaluate(()=>railFrames.every(f=>f.width<=576)));
   assert.ok(!requests.some(r=>/1254|express-640/.test(r)));
   await page.keyboard.press('Escape');
   await freshPage();await open(g,'?save','.bench-stop');await settle(220);
   assert.deepEqual(requests,[]);assert.equal(await n(),0);
   assert.equal(await page.locator('.line-keys').count(),0);
 }
 // Проезд без нажатий. В облегчённом режиме поезд должен пройти все стыки,
 // завершить круг в начальной точке и остановить отрисовку.
 await freshPage();
 await card(1,'?lite');
 await page.waitForSelector('.line-keys button[aria-label="Запустить поезд"]',{timeout:49000});
 await stopped();
 const lap=await page.evaluate(()=>{
   const engine=railFrames.filter(f=>!f.car&&f.stop);
   const stops=engine.filter((f,i)=>f.stop!==engine[i-1]?.stop).map(f=>f.stop);
   const continuity=engine.every((f,i)=>!i||Math.abs(f.x-engine[i-1].x)<f.width*.1);
   return {stops,continuity,width:Math.max(...engine.map(f=>f.width))};
 });
 assert.deepEqual(lap.stops,['1','2','3','1']);
 assert.ok(lap.continuity&&lap.width<=576);
 assert.deepEqual(requests.map(r=>path.basename(r)).sort(),['express-320.webp','line-1-576.webp','line-2-576.webp','line-3-576.webp','pines-228.webp']);
 await toggle.click();await animated();
 await open(0,'?lite','.festival-key');
 await page.locator('.festival-key').press('Enter');
 await page.locator('.sky.festival').waitFor();
 await click('.motion-key');
 assert.equal(await page.locator('.sky.festival').count(),0);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.locator('.festival-key').waitFor({state:'hidden'});
 console.log('Проверены полный круг и его остановка, геометрия, пауза, выбор места, размеры, клавиатура, уход из кадра и в урок, экономия трафика и лёгкий режим');
 console.log({errors,external});assert.equal(errors.length,0);assert.equal(external.length,0);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
