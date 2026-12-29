'use strict';
// node tests/academy-observation-browser.cjs. Только локальные файлы. Нужен Playwright и Edge.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require('playwright'),channel=process.env.BROWSER_CHANNEL||'msedge';
const engine=pw[channel]||pw.chromium,root=path.resolve(__dirname,'..');
const base='http://localhost/ot-training-portal/';
const courses={'ot-intro':10,'ot-program-a':11,'ot-program-b':11,'ot-ppe':13};
const errors=[],seen=new Set(),stats={lessons:0,regular:0,winter:0,choices:0,dialogs:0,restoredViews:0,returns:0,noJS:0};
let step='каталог';
const study='#observe [data-do=study-view]',panel='#observe .observation-result';
const vol=k=>'dialog.volume [data-vol="'+k+'"]';
async function session(browser,width,noJS=false){
 const touch=width<700;
 const ctx=await browser.newContext({viewport:{width,height:touch?740:890},locale:'ru-RU',
  reducedMotion:'reduce',deviceScaleFactor:1,hasTouch:touch,isMobile:touch&&engine!==pw.firefox,
  serviceWorkers:'block',javaScriptEnabled:!noJS});
 ctx.setDefaultTimeout(18000);
 let allow=false;
 const models=[];
 await ctx.route('**/*',route=>{
   const req=route.request(),u=req.url();
   const rel=u.startsWith(base)?decodeURIComponent(u.slice(base.length).split(/[?#]/)[0]):'';
   const file=path.resolve(root,rel);
   if(req.method()!=='GET'||!file.startsWith(root+path.sep)||
       !/^(?:assets\/academy\/|assets\/eb\/onest-[a-z]+\.woff2$|(?:course-ot|ot-ppe|ot-program-b|academy)\.html$)/.test(rel)||
       !fs.existsSync(file)||!fs.statSync(file).isFile()){
     errors.push(step+' / запрещён '+req.method()+' '+(rel||'внешний адрес'));
     return route.abort();
   }
   if(/\/(?:vendor\/three|volume(?:\.|-engine|-kit|-entry|-locker|-office|-workshop|-base))/.test(rel)&&!allow)
     errors.push(step+' / ранняя загрузка '+rel);
   if(/\/volume-(?:entry|locker|office|workshop)\.js$/.test(rel))models.push(rel);
   return route.fulfill({path:file});
 });
 await ctx.addInitScript(small=>{
   Object.defineProperty(navigator,'hardwareConcurrency',{value:small?2:8});
   Object.defineProperty(navigator,'deviceMemory',{value:small?2:8});
   const old=HTMLCanvasElement.prototype.getContext;
   window.__glCalls=0;
   HTMLCanvasElement.prototype.getContext=function(name,...args){
     if(name.startsWith('webgl'))window.__glCalls++;
     return old.call(this,name,...args);
   };
 },touch);
 const page=await ctx.newPage();
 page.on('pageerror',err=>errors.push(step+' / '+err.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(step+' / '+m.text().slice(0,200));});
 return {ctx,page,models,permit(value){allow=value;models.length=0;},
  hit:selector=>touch?page.locator(selector).tap():page.locator(selector).press('Enter')};
}
async function checkLayout(page,selector){
 const issues=await page.locator(selector).evaluate(node=>{
   const list=[node,...node.querySelectorAll('img,button,canvas,h2,p,a')];
   return [document.documentElement.scrollWidth-innerWidth,node.scrollWidth-node.clientWidth,
    ...list.filter(el=>{
      const r=el.getBoundingClientRect();
      return r.width>0&&r.height>0&&(r.left< -1||r.right>innerWidth+1);
    }).map(el=>el.tagName+' '+el.className)];
 });
 if(issues.length>2||issues[0]>1||issues[1]>1)errors.push(step+' / '+selector+' / '+JSON.stringify(issues));
}
async function image(page,id,n){
 const winter=await page.getAttribute('#winter','aria-pressed')==='true';
 const file='look-'+id+'-'+n+(winter?'-w':'')+'.webp';
 const el=page.locator('#observe img');
 await el.scrollIntoViewIfNeeded();
 const ok=await el.evaluate(async(img,key)=>{
   await img.decode();
   return img.currentSrc.split('?')[0].endsWith('/'+key)&&!img.hidden&&img.naturalWidth>0&&
     img.naturalHeight>0&&img.getBoundingClientRect().width>100&&!!img.alt.trim();
 },file);
 assert.ok(ok,step+' / '+file);
 seen.add(file);stats[winter?'winter':'regular']++;
}
async function reply(page,n){
 const btn=page.locator('#observe button[data-observe="'+n+'"]');
 await btn.press('Enter');
 assert.equal(await btn.getAttribute('aria-pressed'),'true');
 const status=await page.locator(panel).evaluate(el=>({
   shown:!el.hidden&&el.clientHeight>0,ok:el.dataset.right,
   text:el.querySelector('p')?.textContent.trim(),source:el.querySelector('.refs')?.textContent.trim()
 }));
 assert.equal(status.ok,String(n===0));
 assert.ok(status.shown&&status.text?.length>20&&status.source,step+' / '+JSON.stringify(status));
 await checkLayout(page,'#observe');stats.choices++;
}
async function scene(env){
 const {page,hit,models,permit}=env;
 const before=page.url(),explanation=await page.locator(panel).innerText();
 assert.equal(await page.evaluate(()=>window.__glCalls),0);
 permit(true);await hit(study);
 await page.waitForSelector('dialog.volume[data-ready=yes]');
 await checkLayout(page,'dialog.volume');
 assert.ok(await page.evaluate(()=>window.__glCalls>0));
 assert.equal(models.length,1);stats.dialogs++;
 const lesson=vol('lesson-view');
 assert.equal(await page.getAttribute(lesson,'aria-pressed'),'true');
 const snap=async()=>{
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   // При передаче фокуса клавишей Enter меняется обводка холста и кнопок.
   // Сравниваем только центральную область сцены, без рамки, подсказок и панели.
   const r=await page.locator('dialog.volume canvas').boundingBox();
   return page.screenshot({clip:{x:r.x+r.width*.16,y:r.y+r.height*.22,width:r.width*.64,height:r.height*.56},scale:'css'});
 };
 const first=await snap();
 await hit(vol('home'));assert.equal(await page.getAttribute(lesson,'aria-pressed'),'false');
 const overview=await snap();
 await hit(lesson);assert.equal(await page.getAttribute(lesson,'aria-pressed'),'true');
 const restored=await snap();
 const [changed,returned]=await page.evaluate(async list=>{
   const data=[];
   for(const item of list){
     const bmp=await createImageBitmap(new Blob([Uint8Array.from(atob(item),c=>c.charCodeAt(0))],{type:'image/png'}));
     const c=document.createElement('canvas').getContext('2d');
     c.drawImage(bmp,0,0,96,64);bmp.close();
     data.push(c.getImageData(0,0,96,64).data);
   }
   return data.slice(1).map(img=>data[0].filter((v,i)=>Math.abs(v-img[i])>22).length);
 },[first,overview,restored].map(x=>x.toString('base64')));
 assert.ok(changed>600,step+' / ракурс совпал с общим видом');
 assert.ok(returned<360,step+' / не восстановился ракурс, отклонений '+returned);stats.restoredViews++;
 await hit(vol('exercise'));await page.waitForSelector('dialog.volume',{state:'detached'});
 assert.equal(page.url(),before);assert.equal(await page.locator(panel).innerText(),explanation);
 assert.ok(await page.evaluate(()=>document.activeElement?.matches('#observe [data-observe][aria-pressed=true]')));
 await checkLayout(page,'#observe');stats.returns++;
 permit(false);
}
async function run(browser,width){
 const env=await session(browser,width),{page,hit,ctx}=env;
 const urls=[];
 try{
   step=width+' / каталог';
   await page.goto(base+'course-ot.html');await page.waitForSelector('.subject a.primary');
   const links=await page.locator('.subject a.primary').evaluateAll(nodes=>nodes.map(a=>a.href.split('#')[0]));
   assert.equal(new Set(links).size,4);
   const covered=new Set();
   for(const url of links){
     await page.goto(url);await page.waitForSelector('.display');
     const id=await page.evaluate(()=>coursePack.id);
     assert.ok(Object.hasOwn(courses,id));covered.add(id);urls.push(url);
     await hit('a.seek');await hit('[data-topic="0"]');
     for(let n=1;n<=courses[id];n++){
       step=width+' / '+id+' / '+n;
       if(n>1)await page.locator('.rungs a[href="#lesson-'+n+'"]').press('Enter');
       await page.waitForSelector('.rungs [aria-current=step][href="#lesson-'+n+'"]');
       assert.ok(await page.isVisible(study),step+' / нет кнопки 3D');
       assert.equal(await page.locator('#observe [data-observe]').count(),2);
       assert.equal(await page.isVisible(panel),false);
       await image(page,id,n);await reply(page,1);
       await page.locator('#winter').press('Enter');
       await image(page,id,n);await reply(page,0);stats.lessons++;
     }
     await scene(env);console.log(step,'OK');
   }
   assert.equal(covered.size,4);
 }finally{await ctx.close();}
 if(width===390){
   const basic=await session(browser,width,true);
   try{
     for(const url of urls){
       step='без JS / '+url.slice(base.length);
       await basic.page.goto(url+'#lesson-1');
       assert.ok((await basic.page.locator('main').innerText()).includes('JavaScript'));
       assert.equal(await basic.page.locator('canvas').count(),0);
       stats.noJS++;
     }
   }finally{await basic.ctx.close();}
 }
}
(async()=>{
 const browser=await engine.launch({headless:true,
   ...(engine===pw.chromium&&channel!=='chromium'?{channel}:{}),
   ...(engine===pw.chromium?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']}: {})});
 try{
   for(const width of [1366,390,320])await run(browser,width);
   assert.equal(seen.size,90);assert.equal(stats.lessons,135);assert.equal(stats.returns,12);
   assert.deepEqual(errors,[]);
   console.log(channel,browser.version(),JSON.stringify(stats),'files',seen.size,'issues',errors.length);
 }finally{await browser.close();}
})().catch(err=>{console.error(channel,step,stats,errors.slice(0,5),err.message.slice(0,540),err.stack.split('\n').filter(l=>l.includes('academy-observation-browser.cjs')).slice(-4));process.exitCode=1;});
