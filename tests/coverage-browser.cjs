// node tests/coverage-browser.cjs — все 71 урок и 588 разборов на экранах разной ширины.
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
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
 await context.route('**/*',route=>{
   const url=route.request().url();
   if(!url.startsWith(base)||route.request().method()!=='GET'){external.push(url);return route.abort();}
   const file=path.resolve(root,decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]));
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){console.log('missing',url);return route.fulfill({status:404})}
   return route.fulfill({path:file});
 });
 const files=['','el-group-1.html','el-group-2-materials.html','el-group-3.html'];
 const size=(width,height)=>page.setViewportSize({width,height});
 const open=async(i,to,sel)=>{
   await page.goto(base+files[i]+to);
   await page.locator(sel).first().waitFor();
   await page.evaluate(()=>document.fonts.ready);
 };
 const winter=async on=>{if(!!await page.locator('html.winter').count()!==on)await page.locator('.season').click()};
 const stations=[null,'.rule-cases','.lesson-head','.reader3 .card3'];
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{value:2});Object.defineProperty(navigator,'deviceMemory',{value:2})});
 for(const width of (process.argv[2]||'320,390,1440').split(',').map(Number)){
   await size(width,810);
   for(const g of [1,2,3]){
     await open(g,'#lesson-1',stations[g]);await winter(width!==390);
     const result=await page.evaluate(async g=>{
       const bank=g===1?introExam.bank:g===2?academy.bank:shiftModel.compile(shiftItems,questions2,lessons);
       const qs=bank.map((q,id)=>({
         id,topic:q.topic,key:q.code||String(id+1),options:q.options,title:q.title||q.ask,
         why:q.why||q.explanation,tip:q.tip||shiftTips[q.code],
         url:g===1?introSources[q.refs[0]][1]:g===2?q.referenceUrl:shiftManual.url(q)
       }));
       const next=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
       const problem=[],seen=new Set(),find=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
       const clean=s=>s.replace(/\s+/g,' ').replace(/ё/g,'е').trim();
       const fail=(k,v)=>problem.push([k,v]);
       const count=[0,8,43,20][g];
       const selector=[null,'[data-situation]','[data-worked]','.card3'][g];
       for(let n=0;n<count;n++){
          if(n){
           const nav=new Promise(r=>addEventListener('hashchange',r,{once:true}));
           location.hash='lesson-'+(n+1);await nav;
          }
          await next();
          const pool=qs.filter(x=>x.topic===n);
          if(all(selector).length!==pool.length)fail(n,'count '+all(selector).length+' expected '+pool.length);
          for(let d of all('.rule-cases,'+selector))d.open=true;
          for(let q of pool){
            const d=find([null,'[data-situation="'+q.id+'"]','[data-worked="'+(q.id+1)+'"]','#card-'+q.id][g]);
            if(!d){fail(q.key,'absent');continue}
            const body=clean(d.textContent);
            for(let s of [q.title,q.options[0],q.why,q.tip]){
              if(!body.includes(clean(s)))fail(q.key,s.slice(0,39));
            }
            if(!d.querySelector('.rule-insight p')?.getClientRects().length)fail(q.key,'invisible');
            let a=[...d.querySelectorAll('a[href^="https:"]')];
            if(!a.some(x=>x.href===q.url&&x.rel.includes('noopener')&&x.rel.includes('noreferrer')))fail(q.key,'source '+a[0]?.href);
            if(g===1&&d.querySelectorAll('.distractors p b').length!==q.options.length-1)fail(q.key,'alternative');
            if(seen.has(q.key))fail(q.key,'duplicate');seen.add(q.key);
            const r=d.querySelector('.rule-insight').getBoundingClientRect();
            const p=d.querySelector('.rule-insight p').getBoundingClientRect();
            if(r.left<0||r.right>innerWidth||p.bottom>r.bottom+1||p.top<r.top)fail(q.key,'layout');
          }
          if(document.documentElement.scrollWidth>innerWidth)fail(n,'wide '+document.documentElement.scrollWidth);
       }
       return {count:seen.size,missing:qs.filter(q=>!seen.has(q.key)).map(q=>q.key),issues:problem.length,first:problem.slice(0,6)};
     },g);
     assert.equal(result.count,[0,96,151,341][g]);
     console.log({width,g,...result});
     if(result.issues+result.missing.length)errors.push([width,g,result.issues]);
   }
 }
 console.log({errors,external});assert.equal(errors.length,0);assert.equal(external.length,0);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
