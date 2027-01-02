'use strict';
// node tests/academy-shift-browser.cjs · только локальные файлы
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base='http://localhost/ot-training-portal/';
const v=n=>'[data-vol="'+n+'"]',lens='.vol-lens select',scrub='.vol-scrub input';
const issues=[],stats={routes:0,views:0,steps:0,layout:0,clips:0,stills:0};
let stage='КПП';
async function session(b,width){
 const phone=width<600,poor=width===360;
 const ctx=await b.newContext({locale:'ru-RU',timezoneId:'Europe/Moscow',viewport:{width,height:phone?780:900},isMobile:phone,hasTouch:phone,serviceWorkers:'block',reducedMotion:phone?'reduce':'no-preference'});
 const loaded=[];
 await ctx.addInitScript(({phone,poor})=>{
   for(const prop of ['deviceMemory','hardwareConcurrency'])Object.defineProperty(navigator,prop,{value:phone?2:8});
   Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g'}});
   if(poor){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...args){return n.startsWith('webgl')?null:get.call(this,n,...args)}}
 },{phone,poor});
 await ctx.route('**/*',r=>{
   const q=r.request(),url=q.url();
   if(!url.startsWith(base)||q.method()!=='GET'){issues.push('blocked '+q.method());return r.abort()}
   const rel=decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]);
   const f=path.resolve(root,rel);
   if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){
     issues.push('bad path '+rel.slice(0,80));return r.abort();
   }
   loaded.push(rel);return r.fulfill({path:f});
 });
 const p=await ctx.newPage();p.setDefaultTimeout(28000);
 const frames=[];
 p.on('response',r=>{if(r.url().includes('/post-stills-'))frames.push(r);});
 const screen=async(season,from=0)=>{
   const rel='assets/academy/art/post-stills-'+season+(phone?'-lite':'')+'.webp';
   const match=r=>r.url().split(/[?#]/)[0]===base+rel;
   const response=frames.slice(from).find(match)||await p.waitForResponse(match);
   assert.equal(response.status(),200,rel);
   assert.ifError(await response.finished());
   assert.equal(response.request().resourceType(),'image',rel);
   assert.ok(loaded.filter(f=>f.includes('post-stills-')).every(f=>f.endsWith('-lite.webp')===phone),rel);
   stats.stills++;
 };
 p.on('response',r=>{if(r.status()>=400)issues.push([r.status(),r.url().slice(base.length,base.length+90)])});
 p.on('pageerror',e=>issues.push(e.message));p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID|Shader Error/.test(m.text()))issues.push(m.text().slice(0,170))});
 const hit=async s=>phone?p.locator(s).first().tap():p.locator(s).first().click();
 const press=n=>hit(v(n)),wait=s=>p.waitForSelector(s);
 const layout=async()=>{
   const bad=await p.evaluate(()=>{
     const d=document.querySelector('dialog.volume'),arr=[];
     if(d.scrollWidth>d.clientWidth+1||d.scrollHeight>d.clientHeight+1)arr.push('scroll');
     for(const e of d.querySelectorAll('button,select,input,canvas,video')){
       const box=e.getBoundingClientRect();
       if(box.width&&(box.left<-1||box.right>innerWidth+1||box.top<-1||box.bottom>innerHeight+1))arr.push(e.dataset.vol||e.tagName);
     }
     return arr;
   });
   assert.deepEqual(bad,[],stage+' '+JSON.stringify(bad));stats.layout++;
 };
 const seek=async t=>{
   await p.locator(scrub).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},t);
   await p.waitForTimeout(115);
   assert.equal(+(await p.inputValue(scrub)),t);
 };
 const video=async()=>{
   stage=width+' видео';
   await press('film');await wait('.vol-cinema video');
   const clip=p.locator('.vol-cinema video');
   await clip.evaluate(c=>c.play());
   await p.waitForFunction(()=>document.querySelector('.vol-cinema video').currentTime>.18);
   assert.equal(await clip.evaluate(c=>c.duration),18);
   await layout();await press('endfilm');
   assert.equal(await clip.count(),0);stats.clips++;
 };
 const initial=phone?'left':'rear';
 const direct=base+'academy.html?course=ot-intro&view='+initial+'#shift';
 stage=width+' макет';
 await p.goto(base+'academy.html?course=ot-intro#3d',{waitUntil:'domcontentloaded'});
 await wait('dialog.volume[data-ready='+(poor?'error':'yes')+']');
 await layout();
 assert.ok(!loaded.some(s=>s.includes('shift-faces')||s.includes('entry-portrait')||s.includes('entry-guard')||s.includes('entry-walker')||s.includes('entry-car')||s.includes('entry-shift')||s.includes('.mp4')));
 if(poor){await video();await press('exit');await ctx.close();stats.routes++;return;}
 if(await p.getAttribute(v('season'),'aria-pressed')!=='true')await press('season');
 await press('shift');await wait('.showing-shift');
 for(const id of ['timing','first-person','mirrors','campus','guard','walker','car','shift','portrait'])assert.ok(loaded.includes('assets/academy/entry-'+id+'.js'),id);
 await p.waitForFunction(()=>+document.querySelector('.vol-scrub input').value>.18);
 await press('play');assert.equal(await p.getAttribute(scrub,'max'),'18');
 assert.equal(loaded.some(s=>s.includes('.mp4')),false);
 const atlas='assets/academy/art/shift-faces'+(phone?'-lite':'')+'.webp';
 assert.deepEqual(loaded.filter(f=>f.includes('shift-faces')),[atlas]);
 await screen('w');
 stage=width+' ракурсы';
 for(const [name,t] of [['person',2.24],['pass',4.85],['guard',10.3],['axle',6.5],['car',8.62],['wide',12],['story',15.16],['arrival',.25],['officer',8.02],['driver',9.7],['cab',11.63],['badge',4.85],['switch',10.32],['grip',9.7],['booth',9.7],['walk',4.85],['walk',9.7],['drive',8],['drive',11.38],['rear',10.32],['left',6.83],['right',15.57],['eyes',2.1],['eyes',9.34],['eyes',13.92],['monitor',9.7]]){
   const detail=['badge','switch','grip'].includes(name);
   if(detail)await press('play');
   await p.selectOption(lens,name);
   if(detail){
     assert.equal(await p.getAttribute(v('play'),'data-state'),'play');
     await p.waitForTimeout(140);assert.equal(Number(await p.inputValue(scrub)),t);
   }else await seek(t);
   if(['rear','left','right'].includes(name)||name==='eyes'&&t===9.34||name==='walk'&&t===4.85||name==='drive'&&t===8){
     const surface=p.locator('.vol-space canvas');
     const take=async()=>{await p.waitForTimeout(170);return surface.screenshot();};
     const front=await take();
     await press('closer');await press('closer');
     const closer=await take();assert.ok(!closer.equals(front));
     await surface.press('ArrowRight');assert.ok(!(await take()).equals(closer));
     assert.equal(await p.getAttribute(v('follow'),'aria-pressed'),'true');
     await surface.press('Home');assert.equal(await p.inputValue(lens),name);
     await press('follow');assert.equal(Number(await p.inputValue(scrub)),t);
   }
   await layout();assert.equal(await p.inputValue(lens),name);stats.views++;
 }
 // Четыре прямоугольника монитора. Сравниваем только изображение,
 // без часов, индикаторов, подписей и остальных элементов интерфейса.
 const bounds=await p.locator('.vol-space canvas').boundingBox();
 const shots=async (t)=>{
   await seek(t);await p.waitForTimeout(140);
   return Promise.all(Array.from({length:4},async(_,i)=>{
     const x=Math.floor(bounds.x+bounds.width*(.5+(i%2?1:-1)*.153));
     const y=Math.floor(bounds.y+bounds.height*(.5+(i<2?-1:1)*(phone?.081:.158)));
     const r=phone?24:60;
     return {x,y,pixels:await p.screenshot({clip:{x:x-r,y:y-r,width:r*2,height:r*2}})};
   }));
 };
 const early=await shots(4.85),late=await shots(16.22);
 for(const [i,tile] of early.entries()){
   assert.ok(!tile.pixels.equals(late[i].pixels),'статичная камера '+(i+1));
   const click=async()=>phone?p.touchscreen.tap(tile.x,tile.y):p.mouse.click(tile.x,tile.y);
   await click();await p.waitForTimeout(85);
   assert.equal(await p.inputValue(lens),'cam'+(i+1));await layout();
   assert.equal(Number(await p.inputValue(scrub)),16.22);
   await click();await p.waitForTimeout(85);
   assert.equal(await p.inputValue(lens),'monitor');stats.views++;
 }
 await seek(9.7);
 // Изменение скорости сохраняет стоп-кадр. После продолжения проверяем ход часов.
 const rate='.vol-rate';
 assert.equal(await p.inputValue(rate),'1');
 for(const factor of [.25,.5,1]){
   await p.selectOption(rate,String(factor));await layout();
   const [elapsed,amount]=await p.evaluate(async()=>{
     const button=document.querySelector('[data-vol=play]'),scrub=document.querySelector('.vol-scrub input');
     const start=scrub.valueAsNumber,from=performance.now();
     button.click();await new Promise(r=>setTimeout(r,1100));button.click();
     return [(performance.now()-from)/1000,scrub.valueAsNumber-start];
   });
   assert.ok(amount/elapsed>factor*.60&&amount/elapsed<factor*1.21,'speed '+factor+' / '+amount+' in '+elapsed);
 }
 await press('closer');assert.equal(await p.getAttribute(v('follow'),'aria-pressed'),'false');
 await press('follow');assert.equal(await p.getAttribute(v('follow'),'aria-pressed'),'true');
 await p.selectOption(lens,'cam2');
 const beforeSummer=frames.length;
 await press('season');await seek(4.7);assert.equal(await p.getAttribute(v('season'),'aria-pressed'),'false');
 await screen('s',beforeSummer);
 assert.equal(await p.inputValue(lens),'cam2');
 for(const name of ['booth','monitor']){
   await p.selectOption(lens,name);await layout();
   assert.equal(await p.inputValue(lens),name);
   assert.equal(await p.inputValue(rate),'1');
   assert.equal(Number(await p.inputValue(scrub)),4.7);
   stats.views++;
 }
 await press('season');await seek(0);
 assert.deepEqual(loaded.filter(f=>f.includes('shift-faces')),[atlas]);
 for(let j=1;j<=10;j++){
   assert.equal(Number((await p.textContent('.vol-chapter')).split('/')[0]),j);
   await press('next');stats.steps++;
 }
 assert.equal(await p.getAttribute(v('play'),'data-state'),'again');
 await press('prior');assert.equal(await p.inputValue(scrub),'13.66');
 await seek(17.91);await press('play');await wait('[data-state=again]');await press('play');
 await p.waitForFunction(()=>+document.querySelector('.vol-scrub input').value<4);await press('play');
 if(phone){
   for(const wh of [[320,640],[640,320],[390,844],[844,390],[360,740],[768,1024]]){
     await p.setViewportSize({width:wh[0],height:wh[1]});await layout();
   }
   await p.setViewportSize({width,height:780});
 }
 await p.selectOption(rate,'0.5');await seek(8.22);await video();assert.equal(await p.inputValue(rate),'0.5');assert.equal(await p.inputValue(scrub),'8.22');
 await press('show');assert.equal(await p.isVisible(scrub),false);
 await press('show');await wait(scrub);assert.equal(await p.getAttribute(scrub,'max'),'11');await press('show');
 await press('macro');await press('prevDetail');
 assert.equal((await p.textContent(v('show'))).trim(),'В эфир');
 await press('show');await wait('.showing-shift');assert.equal(await p.inputValue(lens),'monitor');
 await press('show');await wait('.viewing-detail');assert.equal((await p.textContent(v('show'))).trim(),'В эфир');
 await press('macro');assert.equal((await p.textContent(v('show'))).trim(),'Шлагбаум');
 await press('shift');await wait('.showing-shift');assert.equal(await p.inputValue(rate),'1');await press('show');assert.equal(await p.isVisible(rate),false);await press('exit');
 stage=width+' ссылка';await p.goto(direct);await wait('.showing-shift');
 await p.waitForFunction(name=>document.querySelector('.vol-lens select')?.value===name,initial);
 if(phone){assert.equal(await p.getAttribute(v('play'),'data-state'),'play');await p.waitForTimeout(160);assert.equal(await p.inputValue(scrub),'0');}
 else await p.waitForFunction(()=>+document.querySelector('.vol-scrub input').value>.2);
 await p.keyboard.press('Escape');await p.waitForSelector('dialog.volume',{state:'detached'});
 if(phone){
   // Отсутствие карты портретов не блокирует паузу, камеры и возврат к осмотру.
   let fallback=0;
   await ctx.route('**/shift-faces-lite.webp',r=>{fallback++;return r.fulfill({contentType:'image/webp',body:'invalid'})});
   await p.goto('about:blank');await p.goto(direct);await wait('.showing-shift');
   await p.selectOption(lens,'cab');await seek(11.62);await layout();assert.ok(fallback>0);
   await press('show');await press('exit');
   // На медленной сети переход к видео должен отменять отложенный запуск 3D.
   await ctx.unroute('**/shift-faces-lite.webp');
   let resume;
   const hold=new Promise(resolve=>{resume=resolve;});
   await ctx.route('**/shift-faces-lite.webp',async r=>{
     await hold;await r.fulfill({path:path.join(root,atlas)});
   });
   await p.goto('about:blank');await p.goto(base+'academy.html?course=ot-intro#3d');
   await wait('dialog.volume[data-ready=yes]');
   const asset=p.waitForRequest(r=>r.url().endsWith(atlas));
   await press('shift');await asset;await press('film');await wait('.vol-cinema video');resume();
   await p.waitForSelector(v('shift')+'[aria-busy]',{state:'detached'});
   assert.equal(await p.locator('.showing-shift').count(),0);
   await press('endfilm');await press('exit');
 }
 assert.deepEqual(issues,[]);stats.routes++;console.log('PASS',width,loaded.length,JSON.stringify(stats));
 await ctx.close();
}
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{for(const width of [390,1366,360])await session(b,width);assert.deepEqual(issues,[]);console.log(b.version(),stats);}
 finally{await b.close()}
})().catch(err=>{console.error(stage,stats,issues.slice(0,4),err.stack.slice(0,720));process.exitCode=1;});
