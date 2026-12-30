'use strict';
// node tests/academy-browser.cjs [full]. Никаких запросов к реальным платформам.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require('playwright'),channel=process.env.BROWSER_CHANNEL||'msedge';
const local=path.resolve(__dirname,'..'),base='http://localhost/ot-training-portal/';
const full=process.argv.includes('full'),mobile=['webkit','chrome'].includes(channel);
const runs={courses:0,screens:0,lessons:0,decisions:0,cards:0,attempts:0,breaks:0};
const dimensions=full?[320,390,768,1024,1440]:[360,1280];
const errors=[],requests=[];
const outDir=process.env.ACADEMY_SHOTS;
async function main(){
 const engine=pw[channel]||pw.chromium;
 const browser=await engine.launch({headless:true,...(engine===pw.chromium?{channel}:{})});
 try{
 const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',
   viewport:{width:390,height:820},hasTouch:mobile,isMobile:mobile});
 let block=false;
 await context.route('**/*',route=>{
   const url=route.request().url();
   if(!url.startsWith(base)||route.request().method()!=='GET'){requests.push(url);return route.abort();}
   const file=path.resolve(local,decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]));
   if(block&&file.endsWith('ot-intro.js'))return route.abort();
   if(!file.startsWith(local+path.sep)||!fs.existsSync(file)){errors.push('Missing '+file);return route.fulfill({status:404});}
   return route.fulfill({path:file});
 });
 context.on('page',p=>p.on('pageerror',e=>errors.push(String(e))));
 context.setDefaultTimeout(7500);
 await context.addInitScript(()=>Object.defineProperty(navigator,'hardwareConcurrency',{value:2}));
 const page=await context.newPage();
 const click=s=>page.locator(s).first().click(), wait=(s,opts)=>page.waitForSelector(s,opts);
 const jump=async(hash,s)=>{await page.evaluate(h=>location.hash=h,hash);await wait(s);};
 const screen=async(label,save=false)=>{
   const [w,actual,controls]=await page.evaluate(async()=>{
    await document.fonts.ready;
    const html=document.documentElement;
    return [html.clientWidth,html.scrollWidth,Array.from(document.querySelectorAll('main button,main a,header button,summary')).filter(b=>b.offsetWidth&&(!b.textContent.trim()&&!b.getAttribute('aria-label')||b.getBoundingClientRect().right>html.clientWidth+2)).map(b=>b.outerHTML.slice(0,90))];
   });
   assert.ok(actual<=w+1,label+' '+w+' → '+actual);assert.deepEqual(controls,[],label+' '+w);
   if(outDir&&save)await page.screenshot({path:path.join(outDir,'new-'+channel+'-'+w+'-'+label+'.png')});
   runs.screens++;
 };
 const open=async(file,s)=>{await page.goto(base+file);await wait(s);};
 const setWidth=width=>page.setViewportSize({width,height:width<600?800:900});
 const start=async()=>{
   await click('[data-do=start]');if(await page.isVisible('#replace'))await click('[data-do=replace]');
   await wait('.quiz');
 };
 const respond=async(n,wrong)=>{
   await page.evaluate(({n,wrong})=>{
     const f=document.querySelector('.quiz form');
     if(!f||document.querySelector('progress').value!==n)throw Error('Ожидался вопрос '+n);
     f.querySelector('[value="'+(n<wrong?1+n%2:0)+'"]').click();
     if(n===48)f.querySelector('[data-do=flag]').click();
     f.querySelector('[type=submit]').click();
     if(n===49)f.ownerDocument.querySelector('[data-do=finish-test]').click();
   },{n,wrong});
   await page.waitForFunction(n=>n===49?!!document.querySelector('.result'):document.querySelector('progress')?.value===n+1,n,{polling:10});
 };
 await open('course-ot.html','.subject');
 assert.equal(await page.locator('.subject').count(),4);
 const topics=await page.evaluate(()=>academyTopics.map(t=>t.id));
 assert.equal(topics.length,12);
 const links=await page.locator('.subject a.primary,.other a').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
 if(await page.getAttribute('#winter','aria-pressed')!=='true')await click('#winter');await click('#read');await click('[data-val=large]');await click('[data-val=airy]');await click('[data-option=still]');await click('#close');
 for(const w of dimensions){await setWidth(w);await screen('directory',w===390||w===1440);}
 for(const [index,id] of topics.entries()){
   const file=links.find(url=>url.includes(id));
   assert.ok(file,id+' link');
   await open(file,'.display');
   assert.equal(await page.evaluate(()=>coursePack.id),id);
   assert.equal(await page.getAttribute('#winter','aria-pressed'),'true');
   await click('[data-do=inspect]');await wait('#hint');await click('[data-do=inspect]');
   const [size,total]=await page.evaluate(()=>[coursePack.lessons.length,academyEngine(coursePack).bank.length]);
   for(const w of dimensions){await setWidth(w);await screen(id,w===390||w===1440);}
   await setWidth(dimensions[0]);
   await click('a[href="#topics"]');await wait('#list');
   await page.fill('input[type=search]','урок '+size);assert.equal(await page.locator('[data-topic]').count(),1);
   await click('[data-key=todo]');await click('[data-topic]');await wait('.lesson');
   await click('.crumb a');await wait('.find input');
   assert.equal(await page.inputValue('.find input'),'урок '+size);
   assert.equal(await page.getAttribute('[data-key=todo]','aria-pressed'),'true');
   await page.fill('input[type=search]','Нетсовпадений999');await click('[data-do=reset]');
   assert.equal(await page.locator('[data-topic]').count(),size);
   await click('[data-topic="0"]');await wait('.lesson');
   await click('[data-do=star]');
   assert.equal(await page.getAttribute('[data-do=star]','aria-pressed'),'true');
   for(let i=0;i<(full?size:1);i++){
     if(i)await page.evaluate(i=>location.hash='#lesson-'+(i+1),i);
     await page.waitForFunction(i=>document.querySelector('.lesson h1')?.textContent===coursePack.lessons[i].title,i);
     await screen(id+'-lesson-'+(i+1),i===0&&index===0);
     if(!i){
       const drawer=page.locator('.drawer');
       if(await drawer.isVisible()){
         assert.equal(await drawer.getAttribute('aria-expanded'),'false');
         await drawer.focus();await page.keyboard.press('Enter');
         assert.equal(await drawer.getAttribute('aria-expanded'),'true');
       }
       await page.focus('.map a[href="#task"]');await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'task');}
     const checks=await page.evaluate(i=>{
       const l=coursePack.lessons[i];
       if(document.querySelectorAll('.steps li').length!==l.steps.length||document.querySelector('.situation p').textContent!==l.example)throw Error('Ход урока '+i);
       let verified=0;
       const unseen=new Set(l.questions.map(q=>q[0]));
       for(let j=0;j<l.questions.length;j++){
        const prompt=document.querySelector('#task legend').textContent;
        const q=l.questions.find(q=>q[0]===prompt);
        if(!q||!unseen.delete(prompt))throw Error('Повтор задания '+prompt);
        for(const n of [1,2,0]){
         document.querySelector('#task input[value="'+n+'"]').click();
         const reasons=Array.from(document.querySelectorAll('#feedback .reason'));
         if(reasons.length!==3||!reasons[n].querySelector('b').textContent.includes(n?'Ваш выбор':'Верно')||reasons[n].querySelector('p').textContent!==q[n+4])throw Error('Ответ '+n);
         verified++;
        }
        document.querySelector('#drill [data-do=more]').click();
       }
       if(unseen.size||document.querySelector('#drill:not([hidden])'))throw Error('Повтор практики');
       return verified;
     },i);
     runs.decisions+=checks;runs.lessons++;
   }
   await click('[data-do=done]');await page.waitForURL(/#(test|lesson-2)$/);
   await jump('#saved','[data-topic="0"]');
   await click('[data-topic="0"]');await wait('.lesson');await click('.crumb a');await wait('[data-key=saved][aria-pressed=true]');
   assert.equal(await page.locator('[data-topic]').count(),1);
   await jump('#guide','#card-0');
   assert.equal(await page.locator('.item').count(),total);
   const count=await page.evaluate(async full=>{
     const qs=academyEngine(coursePack).bank;
     const rows=Array.from(document.querySelectorAll('.item')).slice(0,full?qs.length:1);
     for(const e of rows)e.open=true;
     await new Promise((ok,fail)=>{
       let tries=0;function check(){if(rows.every(row=>row.querySelector('.explain')))return ok();
         if(tries++>100)return fail(Error('Недоступен разбор'));setTimeout(check,15);}check();
     });
     rows.forEach((card,n)=>{
       const {i,q}=qs[n],parts=Array.from(card.querySelectorAll('.reason'));
       if(parts.length!==3||parts.some((r,v)=>!r.querySelector('b').textContent.includes(q[v+1])||r.querySelector('p').textContent!==q[v+4])||!card.querySelector('.refs a')||card.querySelector('a.plain').hash!=='#lesson-'+(i+1)+'-guide')throw Error('Карточка '+n);
     });
     return rows.length;
   },full);
   runs.cards+=count;
   await page.fill('input[type=search]','№ 1');await click('#card-0 summary');await click('#card-0 a.plain');
   await wait('.lesson');await click('a[href="#guide"]');await wait('#card-0[open] .explain');
   await jump('#test','[data-do=start]');await start();
   assert.equal(await page.isDisabled('[type=submit]'),true);
   await click('.answer');await wait('.quiz input:checked');await click('[data-do=flag]');await wait('[data-do=flag][aria-pressed=true]');await page.reload();await wait('.quiz input:checked',{state:'attached'});
   assert.equal(await page.getAttribute('[data-do=flag]','aria-pressed'),'true');
   await screen(id+'-quiz',index===1);
   await click('a[href="#test"]');await wait('.notice');await click('[data-do=start]');await click('[data-do=keep]');await click('a[href="#run"]');await wait('.quiz');
   const wrong=index%6===5?50:index%6;
   for(let j=0;j<(full?50:1);j++)await respond(j,wrong);
   if(full){
     runs.attempts++;
     assert.equal(await page.textContent('.result strong'),(50-wrong)+' из 50');
     assert.equal(await page.textContent('.result h1'),wrong<=3?'Зачёт':'Пока без зачёта');
     await screen(id+'-result',index===3||index===4);
     if(wrong){await click('[data-do=errors]');await wait('#errors + details[open] .explain');}
     await click('[data-do=marked][data-n]:last-child');await wait('.item[open] .explain');
     const marked=await page.locator('[data-do=marked]').last().getAttribute('data-n');
     await click('#card-'+marked+' a.plain');await wait('.lesson');await click('[href="#review"]');
     await wait('#card-'+marked+'[open] .explain');
   }
   runs.courses++;
 }
 await open('course-ot.html','.directory a[href$="#continue"]');
 await click('.directory a[href$="#continue"]');await wait(full?'.result':'.quiz');
 await click('#read');await click('[data-val=night]');await click('#close');
 await screen('night');
 await open('fire-workplace-test.html','[data-do=start]');await screen('fire-legacy');
 await open('academy.html?course=unknown','h1');assert.match(await page.textContent('h1'),/не найдено/);
 const file='academy.html?course=ot-intro';
 block=true;await open(file,'main .actions');assert.match(await page.textContent('h1'),/не загрузился/);
 block=false;await click('main a.primary');await wait('.display');runs.breaks++;
 await jump('#test','[data-do=start]');await start();
 const another=await context.newPage();await another.goto(base+file+'#run');await another.waitForSelector('.quiz');
 await respond(0,0);await another.waitForSelector('[data-do=sync]');await another.click('[data-do=sync]');await another.waitForSelector('.quiz progress[value="1"]');await another.close();runs.breaks++;
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}}));
 await open(file+'&memory=1#test','[data-do=start]');await start();await respond(0,0);assert.match(await page.textContent('#warning'),/недоступно/);runs.breaks++;
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log(channel,JSON.stringify(runs));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(channel,runs,e);process.exitCode=1;});
