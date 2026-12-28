// node tests/covers-browser.cjs — зимние обложки, повтор, остановка, экономия трафика.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost/ot-training-portal/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true});
 try {
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'no-preference',locale:'ru-RU'});
 const page=await context.newPage();page.setDefaultTimeout(5200);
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
   Object.defineProperty(navigator,'hardwareConcurrency',{value:mode.includes('lite')?2:8});
   Object.defineProperty(navigator,'deviceMemory',{value:8});
   Object.defineProperty(navigator,'connection',{value:{saveData:mode.includes('save')}});
 });
 const visible=s=>page.locator(s).waitFor();
 const gone=s=>page.locator(s).first().waitFor({state:'detached'});
 const enter=s=>page.locator(s).press('Enter');
 const check=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 const rasters=()=>requests.filter(n=>/^winter-(village|zeppelin|paper-city).*webp$/.test(n));
 await open(0,'','.festival-key');
 // Автопоказ может быть пропущен на загруженном процессоре.
 await enter('.festival-key');await visible('.airship');
 await enter('.motion-key');
 await gone('.airship');
 // Ручной показ при сохранённой паузе не должен включать постоянное движение.
 await enter('.festival-key');
 await visible('.airship');
 await enter('.festival-key');
 assert.equal(await page.locator('.airship').count(),1);
 await visible('.motion-key[aria-pressed=true]');
 await page.locator('.airship').waitFor({state:'detached',timeout:17600});
 await visible('.motion-key[aria-pressed=false]');
 await enter('.festival-key');await visible('.airship');
 await winter(false);await gone('.plate');
 await winter(true);await visible('.festival-key');
 await page.emulateMedia({reducedMotion:'reduce'});await gone('.plate');
 await page.emulateMedia({reducedMotion:'no-preference'});
 for(const width of [320,768,1440]){
   await size(width,834);
   const mode=width===320?'?lite':'';
   requests.length=0;
   await open(0,mode,'.festival-key');
   if(mode)assert.equal(rasters().length,0);
   await enter('.festival-key');
   await visible('.airship');
   await check();
   assert.equal(await page.locator('.airship').evaluate(c=>c.width<=440),!!mode);
   assert.ok(rasters().includes(mode?'winter-zeppelin-lite.webp':'winter-zeppelin.webp'));
   await open(1,mode,'.paper-stage');
   if(await page.locator('.lamp-switch').getAttribute('aria-pressed')==='false')await enter('.lamp-switch');
   await visible('.lamp-switch[aria-pressed=true]');
   await check();
   const placed=await page.evaluate(()=>{
     const box=s=>document.querySelector(s).getBoundingClientRect();
     const book=box('.paper-book'),badge=box('.brass'),lamp=box('.lamp-switch');
     return book.bottom<lamp.bottom&&book.left>lamp.left&&book.right<lamp.right&&
       (book.bottom<badge.top||book.top>badge.bottom);
   });
   assert.ok(placed,'Открытка должна помещаться на столе и не задевать подпись');
   assert.ok(rasters().includes(mode?'winter-village-lite.webp':'winter-village.webp'));
   await visible('.lamp-switch[aria-pressed=true] .skyline');
   assert.ok(rasters().includes(mode?'winter-paper-city-lite.webp':'winter-paper-city.webp'));
   if(mode)assert.ok(!rasters().includes('winter-paper-city.webp'));
   assert.equal(await page.locator('.town-clock').count(),1);
   await enter('.lamp-switch');await visible('.lamp-switch[aria-pressed=false]');
   await winter(false);assert.equal(await page.locator('.paper-stage').isVisible(),false);
   await open(2,mode,'.let-snow');
   await enter('.let-snow');await visible('.drift.fall');await check();
   await enter('.motion-key');await gone('.drift.fall');
   await open(3,mode,'.winter-show3');await check();
   if(mode){
     assert.equal(await page.locator('.winter-glass3').count(),0);
     await enter('.winter-show3');
   }
   await visible('.winter-glass3');
   await enter('.winter-show3');await gone('.winter-glass3');
   await enter('.winter-show3');await visible('.winter-glass3');
   await page.emulateMedia({reducedMotion:'reduce'});await gone('.winter-glass3,.winter-show3');
   await page.emulateMedia({reducedMotion:'no-preference'});
 }
 requests.length=0;
 await open(0,'?save','.festival-key');await enter('.festival-key');await visible('.festival');await gone('.airship');
 await open(1,'?save','.lamp-switch');await enter('.lamp-switch');
 assert.equal(await page.locator('.paper-stage').isVisible(),false);
 await open(3,'?save','.hero3');await gone('.winter-show3,.winter-glass3');
 assert.deepEqual(rasters(),[]);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('Обложки ЭБ · автостарт, клавиатура, повтор, пауза, три ширины, два ядра, экономия трафика, уменьшение движения — успешно');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
