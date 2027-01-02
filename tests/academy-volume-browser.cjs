'use strict';
// node tests/academy-volume-browser.cjs. Требуются Playwright и Edge, BROWSER_CHANNEL переопределяет браузер.
// Браузер получает файлы рабочей копии. Внешние запросы и запись результатов запрещены.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const pw=require('playwright');
const root=path.resolve(__dirname,'..');
const base='http://localhost/ot-training-portal/';
const channel=process.env.BROWSER_CHANNEL||'msedge';
const engine=pw[channel]||pw.chromium;
const issues=[];
const scenes=['entry','office','workshop','locker'];
const details=['Камера КПП','Погрузчик','Редуктор локтя','Крепление дужки'];
const stats={desktop:0,phone:0,poorGpu:0,openedByHash:0,views:0,drag:0,touchDrag:0,pinch:0,
  zoom:0,winter:0,layout:0,keyboard:0,rotation:0,paused:0,exercise:0,focus:0,changes:0,
  macro:0,light:0,beamMove:0,entryViews:0};
let stage='каталог';
const dialog='dialog.volume',open='.display .volume-key',canvas=dialog+' canvas';
const vol=cmd=>dialog+' [data-vol="'+cmd+'"]';
const bench=async(browser,profile)=>{
 const phone=profile!=='desktop';
 const ctx=await browser.newContext({
   locale:'ru-RU',serviceWorkers:'block',reducedMotion:'no-preference',deviceScaleFactor:1,
   viewport:phone?{width:390,height:844}:{width:1366,height:850},
   hasTouch:phone,isMobile:phone&&engine!==pw.firefox
 });
 ctx.setDefaultTimeout(18000);
 const requested=[];
 await ctx.route('**/*',route=>{
   const req=route.request(),u=req.url();
   const rel=u.startsWith(base)?decodeURIComponent(u.slice(base.length).split(/[?#]/)[0]):'';
   const file=path.resolve(root,rel);
   if(req.method()!=='GET'||!file.startsWith(root+path.sep)||
      !/^(?:assets\/academy\/|assets\/eb\/onest-[a-z]+\.woff2$|(?:course-ot|ot-ppe|ot-program-b|academy)\.html$)/.test(rel)||
      !fs.existsSync(file)||!fs.statSync(file).isFile()){
     issues.push(stage+' / запрещён '+req.method()+' '+(rel||'внешний адрес'));
     return route.abort();
   }
   if(/\/(?:volume[.-]|vendor\/three)/.test(rel))requested.push(path.basename(rel));
   return route.fulfill({path:file});
 });
 await ctx.addInitScript(mode=>{
   const count=mode==='desktop'?8:2;
   Object.defineProperty(navigator,'hardwareConcurrency',{value:count});
   Object.defineProperty(navigator,'deviceMemory',{value:count});
   window.__volumeDraws=0;
   if(window.WebGL2RenderingContext){
     const api=WebGL2RenderingContext.prototype;
     for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
       const draw=api[name];
       api[name]=function(...args){
         if(this.canvas.closest?.('dialog.volume'))window.__volumeDraws++;
         return draw.apply(this,args);
       };
     }
   }
   if(mode==='poorGpu'){
     const original=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(name,...args){
       return name==='webgl2'?null:original.call(this,name,...args);
     };
   }
 },profile);
 const page=await ctx.newPage();
 page.on('pageerror',err=>issues.push(stage+' / '+err.message));
 page.on('console',msg=>{if(msg.type()==='error')issues.push(stage+' / '+msg.text().slice(0,200));});
 const cdp=phone&&engine===pw.chromium&&profile!=='poorGpu'?await ctx.newCDPSession(page):null;
 const hit=s=>phone?page.locator(s).tap():page.locator(s).press('Enter');
 return {ctx,page,phone,cdp,hit,requested};
};
async function ready(page,value='yes'){
 await page.waitForSelector(dialog+'[open]');
 await page.waitForFunction(()=>['yes','error'].includes(document.querySelector('dialog.volume')?.dataset.ready));
 const actual=await page.getAttribute(dialog,'data-ready');
 assert.equal(actual,value,stage+' / '+await page.locator(dialog+' [role=status]').textContent());
}
async function layout(page){
 const issues=await page.evaluate(()=>{
   const d=document.querySelector('dialog.volume');
   const outside=[...d.querySelectorAll('button,canvas')].filter(el=>{
     const r=el.getBoundingClientRect();
     return r.width&&r.height&&(r.left<-1||r.right>innerWidth+1);
   });
   return {page:Math.max(0,document.documentElement.scrollWidth-innerWidth),
     dialog:Math.max(0,d.scrollWidth-d.clientWidth),outside:outside.map(el=>el.title||el.localName)};
 });
 assert.ok(issues.page<=1&&issues.dialog<=1&&!issues.outside.length,stage+' / '+JSON.stringify(issues));
 stats.layout++;
}
// Проверяем готовый кадр в центре сцены без кнопок. Контекст WebGL и его буфер остаются неизменными.
async function shot(page){
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
 const b=await page.locator(canvas).boundingBox();
 assert.ok(b&&b.width>=200&&b.height>=100,stage+' / холст недоступен');
 const clip={x:b.x+.18*b.width,y:b.y+.15*b.height,width:.64*b.width,height:.64*b.height};
 const png=await page.screenshot({clip,type:'png',scale:'css'});
 const result=await page.evaluate(async data=>{
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   const bmp=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
   const sample=document.createElement('canvas');
   sample.width=72;sample.height=48;
   const c=sample.getContext('2d');c.drawImage(bmp,0,0,72,48);bmp.close();
   return [...c.getImageData(0,0,72,48).data];
 },png.toString('base64'));
 assert.ok(Math.max(...result.filter((_,i)=>!(i%4)))-Math.min(...result.filter((_,i)=>!(i%4)))>25,stage+' / пустой кадр');
 return result;
}
function diff(a,b,label){
 let n=0;
 for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)n++;
 assert.ok(n>90,stage+' / '+label+' / изменились только '+n+' пикселей из 3456');
 stats.changes++;
}
async function gesture(env){
 const {page,cdp}=env;
 const b=await page.locator(canvas).boundingBox(),x=b.x+.43*b.width,y=b.y+.5*b.height;
 const start=await shot(page);
 if(cdp){
   const touch=(type,...xs)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y,id}))});
   await touch('touchStart',x);
   for(let i=1;i<=5;i++)await touch('touchMove',x+b.width*.046*i);
   await touch('touchEnd');
   const middle=await shot(page);
   diff(start,middle,'поворот пальцем');stats.touchDrag++;
   await touch('touchStart',x-24,x+24);
   for(let i=1;i<=4;i++)await touch('touchMove',x-24-6*i,x+24+6*i);
   await touch('touchEnd');
   diff(middle,await shot(page),'приближение двумя пальцами');stats.pinch++;
 }else{
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(x+.184*b.width,y+.071*b.height,{steps:5});await page.mouse.up();
   diff(start,await shot(page),'поворот мышью');stats.drag++;
 }
}
async function detail(env,index,prev){
 const {page,phone,hit}=env;
 const pressed=cmd=>page.getAttribute(vol(cmd),'aria-pressed');
 assert.equal((await page.locator(vol('macro')).innerText()).trim(),details[index],stage+' / название детали');
 assert.equal(await pressed('macro'),'false');
 assert.equal(await pressed('light'),'false');
 await hit(vol('macro'));
 assert.equal(await pressed('macro'),'true');
 assert.equal(await page.locator(dialog+' [data-point][aria-pressed=true]').count(),0);
 const close=await shot(page);
 diff(prev,close,'крупный план');
 stats.macro++;
 await hit(vol('light'));
 assert.equal(await pressed('light'),'true');
 const lit=await shot(page);
 diff(close,lit,'включение фонаря');
 // Изменение подсказки у краёв холста или сглаживания не доказывает, что на модели появился свет.
 let litPixels=0;
 for(let y=10;y<38;y++)for(let x=14;x<58;x++){
   const k=(y*72+x)*4;
   if(lit[k]+lit[k+1]+lit[k+2]>close[k]+close[k+1]+close[k+2]+24)litPixels++;
 }
 assert.ok(litPixels>=45,stage+' / в центре крупного плана под фонарём посветлело всего '+litPixels+' пикселей');
 if(!phone){
   const b=await page.locator(canvas).boundingBox();
   await page.mouse.move(b.x+b.width*.68,b.y+b.height*.48);
   diff(lit,await shot(page),'перемещение луча');stats.beamMove++;
 }
 await hit(vol('light'));
 assert.equal(await pressed('light'),'false');
 assert.equal(await pressed('macro'),'true');
 const unlit=await shot(page);
 diff(lit,unlit,'выключение фонаря');
 assert.ok(close.filter((n,i)=>Math.abs(n-unlit[i])>15).length<500,stage+' / освещение после выключения');
 stats.light++;
 if(index===0){
   const labels=['Камера КПП','Часы','Окно выдачи','Считыватель','Привод','Опора','Датчик ветра','Вентилятор',
     await pressed('season')==='true'?'Украшения':'Хвоя','Внутри КПП','Монитор'];
   let prior=unlit;
   for(let j=1;j<=labels.length;j++){
     await hit(vol('nextDetail'));
     const i=j%labels.length;
     assert.equal(await page.textContent(vol('macro')+' span'),labels[i]);
     assert.equal(await page.getAttribute(vol('macro'),'data-pos'),(i+1)+' / 11');
     const frame=await shot(page);
     diff(prior,frame,labels[i]);prior=frame;
     const bounds=await page.locator(dialog+' .vol-start').boundingBox();
     assert.ok(bounds.x>=0&&bounds.x+bounds.width<=page.viewportSize().width+1);
     stats.entryViews++;
   }
   await hit(vol('prevDetail'));assert.equal(await page.textContent(vol('macro')+' span'),labels[10]);
   await hit(vol('nextDetail'));assert.equal(await page.textContent(vol('macro')+' span'),labels[0]);
 }else assert.equal(await page.locator(vol('nextDetail')).count(),0);
 return unlit;
}
async function finish(env,point){
 const {page,hit}=env;
 await hit(vol('exercise'));
 await page.waitForSelector(dialog,{state:'detached'});
 await page.waitForSelector('#hint[data-frame="'+point+'"] [data-answer="0"]');
 await hit('#hint [data-do=plan]');
 await page.waitForSelector('#hint .scheme:visible');
 await hit('#hint [data-answer="0"]');
 await page.waitForSelector('#hint .spot-feedback[data-right=true]:visible');
 stats.exercise++;
}
async function run(browser,profile){
 const env=await bench(browser,profile);
 const {page,hit,ctx,requested}=env;
 try{
   await page.goto(base+'course-ot.html');
   await page.waitForSelector('.subject a.primary');
   const urls=await page.locator('.subject a.primary').evaluateAll(nodes=>nodes.map(a=>a.href.split('#')[0]));
   assert.equal(new Set(urls).size,4);
   for(const [index,url] of urls.entries()){
     const scene=scenes[index];
     if(process.env.VOLUME_SCENE&&process.env.VOLUME_SCENE!==scene)continue;
     stage=profile+' / '+scene;
     requested.length=0;
     await page.goto(url);await page.waitForSelector(open);
     assert.deepEqual(requested,[],stage+' / до клика запрошены модули 3D');
     await hit(open);
     if(profile==='poorGpu'){
       await ready(page,'error');
       assert.equal(await page.isVisible(vol('macro')),false);
       assert.equal(await page.isVisible(vol('light')),false);
       assert.equal(requested.some(f=>/^volume-(?:engine|kit|entry|locker|workshop|office)/.test(f)),false);
       await layout(page);await finish(env,0);stats.poorGpu++;
       continue;
     }
     await ready(page);
     assert.deepEqual(requested.filter(f=>scenes.some(id=>f==='volume-'+id+'.js')),['volume-'+scene+'.js']);
     await layout(page);
     if(profile==='desktop'){
       if(await page.getAttribute(vol('motion'),'aria-label')==='Включить анимацию')await hit(vol('motion'));
       await hit(vol('rotate'));
       assert.equal(await page.getAttribute(vol('rotate'),'aria-pressed'),'true');
       const a=await shot(page);
       await page.waitForTimeout(500);
       diff(a,await shot(page),'автоповорот');stats.rotation++;
       await hit(vol('motion'));
       assert.equal(await page.getAttribute(vol('motion'),'aria-label'),'Включить анимацию');
       assert.equal(await page.isVisible(vol('rotate')),false);
       // После смены качества графический конвейер может ещё выдавать предыдущий кадр.
       // На паузе проверяем прекращение самой работы WebGL, независимо от сглаживания композитором.
       await page.waitForTimeout(160);
       const b=await shot(page),draws=await page.evaluate(()=>window.__volumeDraws);
       assert.ok(draws>0,stage+' / нет отрисовки');
       await page.waitForTimeout(320);
       assert.equal(await page.evaluate(()=>window.__volumeDraws),draws,stage+' / фоновые вызовы WebGL на паузе');stats.paused++;
       await page.locator(canvas).press('ArrowRight');
       diff(b,await shot(page),'поворот клавишей');stats.keyboard++;
       await page.locator(canvas).press('Home');
     }else{
       assert.equal(await page.isVisible(vol('motion')),false);
       assert.equal(await page.isVisible(vol('rotate')),false);
       for(const size of [[320,640],[844,390],[390,844]]){
         await page.setViewportSize({width:size[0],height:size[1]});await layout(page);
       }
     }
     const original=await shot(page);
     await gesture(env);
     await hit(vol('home'));
     const restored=await shot(page);
     assert.ok(original.filter((n,i)=>Math.abs(n-restored[i])>15).length<500,stage+' / возврат к общему виду');
     await hit(vol('closer'));const near=await shot(page);
     diff(restored,near,'приближение');
     await hit(vol('farther'));diff(near,await shot(page),'отдаление');stats.zoom++;
     const before=await page.getAttribute(vol('season'),'aria-pressed');
     await hit(vol('season'));
     assert.equal(await page.getAttribute(vol('season'),'aria-pressed'),String(before==='false'));
     await ready(page);
     await layout(page);stats.winter++;
     let prev=await detail(env,index,await shot(page));
     for(const i of [0,1,2]){
       await hit(dialog+' [data-point="'+i+'"]');
       assert.equal(await page.getAttribute(vol('macro'),'aria-pressed'),'false');
       assert.equal(await page.locator(dialog+' [data-point][aria-pressed=true]').getAttribute('data-point'),String(i));
       const next=await shot(page);diff(prev,next,'точка '+(i+1));prev=next;
       stats.views++;
     }
     await page.keyboard.press('Escape');
     await page.waitForSelector(dialog,{state:'detached'});
     assert.equal(await page.evaluate(selector=>document.activeElement===document.querySelector(selector),open),true);
     stats.focus++;
     await page.goto(url+'#3d');await ready(page);stats.openedByHash++;
     const point=index%3;
     await hit(dialog+' [data-point="'+point+'"]');
     await finish(env,point);
     assert.equal(await page.evaluate(()=>location.hash==='#3d'),false);
     stats[profile]++;
     console.log(stage,'OK');
   }
 }finally{await ctx.close();}
}
(async()=>{
 if(process.env.VOLUME_SCENE)assert.ok(scenes.includes(process.env.VOLUME_SCENE));
 const browser=await engine.launch({headless:true,
   ...(engine===pw.chromium&&channel!=='chromium'?{channel}:{}),
   ...(engine===pw.chromium?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']}: {})});
 try{
   for(const profile of ['desktop','phone','poorGpu'])await run(browser,profile);
   assert.deepEqual(issues,[]);
   console.log(channel,browser.version(),JSON.stringify(stats),'issues',issues.length);
 }finally{await browser.close();}
})().catch(err=>{console.error(channel,stage,stats,issues.slice(0,4),err.message.slice(0,450),err.stack.split('\n').filter(l=>l.includes('academy-volume-browser.cjs')).slice(-4));process.exitCode=1;});
