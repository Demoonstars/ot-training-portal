'use strict';
// node tests/academy-cycle-browser.cjs — автономная проверка четырёх демонстраций.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require('playwright'),channel=process.env.BROWSER_CHANNEL||'msedge';
const engine=pw[channel]||pw.chromium,root=path.resolve(__dirname,'..');
const base='http://localhost/ot-training-portal/';
const urls=['academy.html?course=ot-intro','academy.html?course=ot-program-a','ot-program-b.html','ot-ppe.html'];
let stage='';
const stats={direct:0,portrait:0,camera:0,texture:0,started:0,paused:0,layout:0,phase:0,winter:0,follow:0,repeat:0,ended:0,lesson:0,rendered:0};
const issues=[],vol=k=>'dialog.volume [data-vol="'+k+'"]',scrub='.vol-scrub input';
async function session(b,phone){
 const ctx=await b.newContext({locale:'ru-RU',serviceWorkers:'block',hasTouch:phone,isMobile:phone&&engine!==pw.firefox,
   viewport:phone?{width:390,height:844}:{width:1366,height:840},reducedMotion:phone?'reduce':'no-preference'});
 ctx.setDefaultTimeout(28000);
 await ctx.route('**/*',r=>{
   const req=r.request(),url=req.url();
   const rel=url.startsWith(base)?decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]):'';
   const f=path.resolve(root,rel);
   if(req.method()!=='GET'||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){
     issues.push(stage+' / запрос за пределами проекта');return r.abort();
   }
   return r.fulfill({path:f});
 });
 await ctx.addInitScript(flag=>{
   // Каждый независимый показ начинается зимой. Предыдущий показ завершался летом.
   localStorage.removeItem('sdo:guide:1:display');
   for(const prop of ['deviceMemory','hardwareConcurrency'])Object.defineProperty(navigator,prop,{value:flag?2:8});
   window.draws=0;
   if(!window.WebGL2RenderingContext)return;
   const gl=WebGL2RenderingContext.prototype,clear=gl.clear;
   gl.clear=function(...args){
     if(this.canvas.closest?.('.volume'))window.draws++;
     return clear.apply(this,args);
   };
 },phone);
 const p=await ctx.newPage();
 await p.clock.setFixedTime(new Date('2026-12-20T12:00Z'));
 const portraits=[];
 p.on('request',r=>{if(/\/operator(-lite)?\.webp$/.test(r.url()))portraits.push(r.url().split('/').pop())});
 p.on('pageerror',err=>issues.push(err.message));
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,200))});
 return {ctx,p,portraits};
}
async function layout(p){
 const overflow=await p.evaluate(()=>{
   const d=document.querySelector('dialog.volume'),bad=[];
   for(const item of d.querySelectorAll('button,input,canvas')){
     const r=item.getBoundingClientRect();
     if(r.width&&(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1))
       bad.push(item.dataset.vol||item.tagName);
   }
   if(d.scrollWidth>d.clientWidth+1||d.scrollHeight>d.clientHeight+1)bad.push('scroll');
   return bad;
 });
 assert.deepEqual(overflow,[],stage+' / '+JSON.stringify(p.viewportSize())+' / '+overflow.join());stats.layout++;
}
// Допускаем только единичное округление цвета на субпиксельных границах WebGL.
async function samePose(p,first,last){
 if(first.equals(last))return;
 const [pixels,different,peak]=await p.evaluate(async frames=>{
   const read=async s=>{
     const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],{type:'image/png'}));
     const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;
     const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);bitmap.close();
     return ctx.getImageData(0,0,c.width,c.height).data;
   };
   const [a,b]=await Promise.all(frames.map(read));
   let changed=0,peak=0;
   if(a.length!==b.length)throw Error('Размер кадра изменился');
   for(let j=0;j<a.length;j+=4){
     const d=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]));
     if(d)changed++;
     peak=Math.max(peak,d);
   }
   return [a.length/4,changed,peak];
 },[first,last].map(x=>x.toString('base64')));
 assert.ok(peak<=1&&different<=pixels*.0005,'Различие после перемотки '+different+'/'+pixels+', максимум '+peak);
}
async function run(b,phone){
 const {ctx,p,portraits}=await session(b,phone);
 const hit=k=>phone?p.locator(vol(k)).tap():p.locator(vol(k)).press('Enter');
 const seek=async t=>{
   await p.locator(scrub).evaluate((r,t)=>{r.value=String(t);r.dispatchEvent(new Event('input',{bubbles:true}))},t);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))));
 };
 const value=async()=>Number(await p.inputValue(scrub));
 const frame=async()=>{
   const r=await p.locator('dialog.volume canvas').boundingBox();
   return p.screenshot({clip:{x:r.x+r.width*.23,y:r.y+r.height*.22,width:r.width*.54,height:r.height*.56}});
 };
 try{
   for(let i=0;i<4;i++){
     stage=(phone?'compact':'desktop')+' / '+urls[i];
     const initial=phone?{width:390,height:844}:{width:1366,height:840};
     portraits.length=0;await p.setViewportSize(initial);
     await p.goto(base+urls[i]+(phone?'#lesson-1':'#3d'));
     if(phone){
       await p.locator('[data-observe="1"]').tap();
       await p.locator('[data-do=study-view]').tap();
     }
     await p.waitForSelector('dialog.volume[data-ready=yes]');
     assert.equal(await p.isVisible(scrub),false);
     assert.equal(await p.getAttribute(vol('season'),'aria-pressed'),'true');
     assert.equal(await p.isVisible(vol('shot')),false);assert.deepEqual(portraits,[]);
     await layout(p);await hit('show');
     await p.waitForFunction(()=>+document.querySelector('.vol-scrub input').value>.15);
     stats.started++;await hit('play');
     assert.equal(await p.getAttribute(vol('play'),'data-state'),'play');
     const at=await value();await p.waitForTimeout(330);assert.equal(await value(),at);
     const max=Number(await p.getAttribute(scrub,'max'));
     await seek(0);const a=await frame();
     await seek([5,11,4,11][i]);const d=await frame();
     assert.ok(!a.equals(d),stage+' / одинаковые кадры');stats.rendered++;
     await p.waitForTimeout(330);
     const before=await p.evaluate(()=>draws);
     await p.waitForTimeout(280);assert.equal(await p.evaluate(()=>draws),before,stage+' / пауза');stats.paused++;
     const pos=await value();
     assert.deepEqual(portraits,i===1?[phone?'operator-lite.webp':'operator.webp']:[]);stats.texture++;
     await hit('shot');assert.equal(await p.getAttribute(vol('shot'),'aria-pressed'),'true');
     await seek(pos);assert.ok(!(await frame()).equals(d),stage+' / крупный план совпал с общим');
     await hit('shot');assert.equal(await p.getAttribute(vol('shot'),'aria-pressed'),'false');
     assert.equal(await value(),pos);await hit('shot');stats.camera++;
     assert.equal(await p.isVisible(vol('portrait')),i===1);
     if(i===1){
       const cabin=await frame();await hit('portrait');
       assert.equal(await value(),pos);
       assert.equal(await p.getAttribute(vol('shot'),'aria-pressed'),'false');
       assert.equal(await p.getAttribute(vol('portrait'),'aria-pressed'),'true');
       await seek(pos);const front=await frame();
       assert.ok(!cabin.equals(front),'портрет совпал с кабиной');
       await seek(17.42);const back=await frame();assert.ok(!front.equals(back),'нет поворота головы');
       await seek(pos);await samePose(p,front,await frame());
       await hit('shot');assert.equal(await p.getAttribute(vol('portrait'),'aria-pressed'),'false');
       await hit('portrait');stats.portrait++;
     }
     await hit('season');await p.waitForSelector('.volume[data-ready=yes]');
     assert.equal(await value(),pos);stats.winter++;
     assert.equal(await p.getAttribute(vol(i===1?'portrait':'shot'),'aria-pressed'),'true');
     for(const [width,height] of phone?[[320,660],[360,740],[568,320],[844,390],[390,844]]:[[768,1024],[1024,768],[1920,1080],[1366,840]]){
       await p.setViewportSize({width,height});await p.waitForTimeout(80);await layout(p);
     }
     await hit('home');assert.equal(await p.getAttribute(vol('follow'),'aria-pressed'),'false');
     assert.equal(await p.getAttribute(vol('shot'),'aria-pressed'),'false');
     assert.equal(await p.getAttribute(vol('portrait'),'aria-pressed'),'false');
     assert.equal(await value(),pos);await hit('follow');
     await hit('closer');assert.equal(await p.getAttribute(vol('follow'),'aria-pressed'),'false');
     await hit('follow');assert.equal(await p.getAttribute(vol('follow'),'aria-pressed'),'true');stats.follow++;
     await seek(0);
     const count=Number((await p.textContent('.vol-chapter')).split('/')[1].split('·')[0].trim());
     assert.ok(count>=4);
     for(let j=1;j<count;j++){
       const prev=await value();await hit('next');
       assert.ok(await value()>prev);
       assert.equal(Number((await p.textContent('.vol-chapter')).split('/')[0]),j+1);
       stats.phase++;
     }
     await hit('prior');assert.equal(Number((await p.textContent('.vol-chapter')).split('/')[0]),count-1);
     await seek(max-.16);await hit('play');
     await p.waitForSelector('[data-vol=play][data-state=again]');assert.equal(await value(),max);
     stats.ended++;await hit('play');assert.ok(await value()<max/2);stats.repeat++;
     await hit('show');assert.equal(await p.isVisible(scrub),false);
     assert.equal(await p.isVisible(vol('exercise')),true);
     if(phone){
       await hit('exercise');await p.waitForSelector('.observation-result[data-right=false]');
       assert.ok(p.url().endsWith('#lesson-1'));stats.lesson++;
     }else await p.keyboard.press('Escape');
     await p.waitForSelector('dialog.volume',{state:'detached'});
     console.log(stage,'OK');
   }
   stage=(phone?'compact':'desktop')+' / #portrait';
   await p.goto(base+urls[1]+'#portrait');
   await p.waitForSelector('dialog.volume[data-ready=yes]');
   await layout(p);
   assert.equal(await p.getAttribute(vol('portrait'),'aria-pressed'),'true');
   assert.equal(await p.getAttribute(vol('play'),'data-state'),'play');
   await p.waitForTimeout(410);assert.equal(await value(),.15);
   await hit('play');await p.waitForFunction(()=>+document.querySelector('.vol-scrub input').value>.42);
   await hit('exit');await p.waitForSelector('dialog.volume',{state:'detached'});
   assert.ok(p.url().endsWith('#home'));stats.direct++;

 }finally{await ctx.close();}
}
(async()=>{
 const b=await engine.launch({headless:true,...(pw[channel]?{}:{channel})});
 try{
   for(const phone of [false,true])await run(b,phone);
   assert.deepEqual(issues,[]);console.log(channel,b.version(),stats);
 }finally{await b.close()}
})().catch(err=>{console.error(stage,err.message.slice(0,460),err.stack.split('\n').slice(-4),issues.slice(0,5));process.exitCode=1;});
