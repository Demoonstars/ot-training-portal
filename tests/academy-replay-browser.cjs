'use strict';
// node tests/academy-replay-browser.cjs — изолированный браузер, без записи в сеть.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require('playwright'),channel=process.env.BROWSER_CHANNEL||'msedge';
const root=path.resolve(__dirname,'..'),engine=pw[channel]||pw.chromium;
const base='http://localhost/ot-training-portal/';
const samples={
 entry:'academy.html?course=ot-intro',office:'academy.html?course=ot-program-a',
 workshop:'ot-program-b.html',locker:'ot-ppe.html'
};
const cuts=k=>'[data-rp="'+k+'"]',lab='#incident-lab',errors=[];
const stats={model:0,video:0,seek:0,seasons:0,layout:0,returns:0,failure:0,finished:0};
let stage='';
async function run(b,id,width,broken=false){
 const route=samples[id],small=width<700,mode=broken?'text':small?'video':'model',winter=width!==390;
 stage=id+' '+width+' '+mode;
 const ctx=await b.newContext({locale:'ru-RU',timezoneId:'Europe/Moscow',viewport:{width,height:small?825:900},
   hasTouch:small,isMobile:small&&engine!==pw.firefox,reducedMotion:'reduce',serviceWorkers:'block'});
 const urls=[];
 ctx.setDefaultTimeout(18000);
 try{
   await ctx.route('**/*',async r=>{
     const req=r.request(),url=req.url();
     const rel=url.startsWith(base)?decodeURIComponent(url.slice(base.length).split('?')[0]):'';
     const file=path.resolve(root,rel);
     if(req.method()!=='GET'||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
       errors.push(req.method()+' '+rel);return r.abort();
     }
     urls.push(rel);
     if(file.endsWith('.mp4')){
       if(broken)return r.abort();
       const data=fs.readFileSync(file),range=/^bytes=(\d+)-(\d*)$/.exec(req.headers().range||'');
       if(range){
         const start=+range[1],end=range[2]?+range[2]:data.length-1;
         return r.fulfill({status:206,contentType:'video/mp4',headers:{'accept-ranges':'bytes','content-range':`bytes ${start}-${end}/${data.length}`},body:data.subarray(start,end+1)});
       }
     }
     return r.fulfill({path:file});
   });
   await ctx.addInitScript(small=>{
     Object.defineProperty(navigator,'connection',{value:{effectiveType:small?'3g':'4g',saveData:false}});
     for(const prop of ['hardwareConcurrency','deviceMemory'])Object.defineProperty(navigator,prop,{value:small?2:8});
   },small);
   const p=await ctx.newPage();
   p.on('pageerror',err=>errors.push(err.message));
   p.on('console',m=>{if(m.type()==='error'&&!(broken&&m.text().includes('ERR_FAILED')))errors.push(m.text().slice(0,200));});
   await p.clock.setFixedTime(new Date(winter?'2026-12-20T14:00Z':'2026-07-14T12:00Z'));
   const wait=s=>p.locator(s).first().waitFor({state:'visible'});
   const hit=async s=>{const el=p.locator(s).first();await el.scrollIntoViewIfNeeded();if(small)await el.tap();else await el.press('Enter');};
   const read=q=>p.getAttribute(lab,'data-'+q);
   const shot=async label=>{if(process.env.REPLAY_SHOTS)await p.locator('.ic-visual').screenshot({path:path.join(process.env.REPLAY_SHOTS,`rp-${id}-${width}-${label}.png`)});};
   async function layout(){
     const bad=await p.evaluate(async()=>{
       await document.fonts.ready;
       const doc=document.documentElement,bad=[];
       if(doc.scrollWidth>doc.clientWidth+1)bad.push('document');
       for(const el of document.querySelectorAll('.ic-visual,.ic-visual :is(button,input,video,canvas,p)')){
         const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
         if(r.left< -1||r.right>doc.clientWidth+1||el.scrollWidth>el.clientWidth+2||el.matches('button')&&r.height<43)
           bad.push((el.dataset.rp||el.dataset.ic||el.tagName)+' '+el.clientWidth+'/'+el.scrollWidth);
       }
       return bad;
     });
     assert.deepEqual(bad,[]);stats.layout++;
   }
   if(width===320||broken)await p.goto(base+route+'#replay');
   else{
     await p.goto(base+route);
     await hit('.incident-link');
     await wait(lab+'[data-mode="photo"],'+lab+'[data-mode="3d"]');
     assert.equal(await read('mode'),small?'photo':'3d');
     assert.equal(urls.some(x=>x.includes('replay')),false);
     await layout();await shot('start');await hit('[data-ic=show]');
   }
   const ready=async()=>{
     await wait(lab+'[data-replay="'+mode+'"]');
     if(mode==='video')await p.waitForFunction(()=>document.querySelector('.ic-scene video')?.readyState>=2);
     assert.equal(await read('playing'),'false');await layout();
   };
   await ready();
   const slider=p.locator('.rp-controls input');
   if(broken){
     assert.ok(await p.isDisabled(cuts('play')));
     await hit('[data-part="2"]');assert.ok(await p.textContent('.rp-caption'));
     await hit(cuts('close'));await wait('[data-ic=choice]');stats.failure++;return;
   }
   if(small){
     assert.ok(urls.some(x=>x.endsWith('replay-'+id+(winter?'-w':'')+'.mp4')));
     assert.ok(!urls.some(x=>/volume-engine|vendor\/three|incident-props/.test(x)));
   }else assert.ok(!urls.some(x=>x.endsWith('.mp4')));
   await hit(cuts('rate'));assert.equal(await p.textContent(cuts('rate')),'0,5×');
   await hit(cuts('play'));await p.waitForFunction(()=>Number(document.querySelector('.rp-controls input')?.value)>.12);
   await hit(cuts('play'));assert.equal(await read('playing'),'false');
   for(const i of [3,0,2,1]){
     await hit('[data-part="'+i+'"]');
     assert.equal(await slider.inputValue(),String(i*4+2.5));
     assert.equal(await p.getAttribute('[data-part="'+i+'"]','aria-current'),'step');
     if(small)await p.waitForFunction(t=>{const v=document.querySelector('.ic-scene video');return v&&!v.seeking&&Math.abs(v.currentTime-t)<.1;},i*4+2.5);
     if(i===2)await shot('replay');
     stats.seek++;
   }
   if(!small){
     const cv=p.locator('.ic-canvas canvas');
     for(const k of ['ArrowRight','+','Home'])await cv.press(k);
     await hit(cuts('camera'));
   }
   await hit('#winter');await ready();
   assert.equal(await slider.inputValue(),'6.5');stats.seasons++;
   if(small)assert.ok(urls.some(x=>x.endsWith('replay-'+id+(winter?'':'-w')+'.mp4')));
   await slider.press('Home');assert.equal(await slider.inputValue(),'0');
   await slider.press('End');await wait(cuts('return'));
   await hit(cuts('rate'));await hit(cuts('play'));
   await p.waitForFunction(()=>{const n=Number(document.querySelector('.rp-controls input').value);return n>.04&&n<1.6;});
   await slider.evaluate(el=>{el.value='15.5';el.dispatchEvent(new Event('input',{bubbles:true}));});
   await hit(cuts('play'));await wait(cuts('return'));stats.finished++;
   assert.equal(await read('playing'),'false');
   await hit(cuts('return'));await wait('[data-ic=choice]');
   assert.equal(await read('step'),'0');assert.equal(await p.locator('.ic-scene video').count(),0);
   await hit('[data-ic=choice][data-choice="0"]');await hit('[data-ic=next]');
   await hit('[data-ic=fact][data-i="1"]');await hit('[data-ic=show]');await ready();
   await hit('[data-part="3"]');await p.keyboard.press('Escape');
   assert.equal(await read('step'),'inspect');assert.equal(await p.getAttribute('[data-ic=fact][data-i="1"]','aria-pressed'),'true');
   await wait('.ic-evidence h3');stats.returns++;stats[mode]++;
   assert.deepEqual(errors,[]);console.log(stage,'OK');
 }finally{await ctx.close();}
}
(async()=>{
 const b=await engine.launch({headless:true,...(pw[channel]?{}:{channel})});
 try{
   for(const width of (process.env.MOBILE_ONLY?[390,320]:[1366,390,320]))for(const id of Object.keys(samples)){
     if(process.argv.length===2||process.argv.includes(id))await run(b,id,width);
   }
   await run(b,'workshop',360,true);
   assert.deepEqual(errors,[]);console.log(stats);
 }finally{await b.close();}
})().catch(err=>{console.error(stage,errors.slice(0,3),err.stack.slice(0,950));process.exitCode=1;});
