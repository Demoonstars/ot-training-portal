// node tests/examples-browser.cjs — примеры, варианты, возврат к уроку и режимы движения.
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

 await page.addInitScript(()=>{
   const small=innerWidth===320;
   Object.defineProperty(navigator,'hardwareConcurrency',{value:small?2:8});
   Object.defineProperty(navigator,'deviceMemory',{value:small?2:8});
 });
 const counts=[0,8,43,20];
 for(const width of (process.argv[2]||'320,390,768,1440').split(',').map(Number)){
   await size(width,850);
   await page.emulateMedia({reducedMotion:width===390?'reduce':'no-preference'});
   await open(0,'#choose-group','.program-cover');
   await winter(width!==768);
   await page.click('.same-case summary');
   assert.equal(await page.locator('.same-case nav a').count(),3);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   for(const g of [1,2,3]){
     await open(g,'','.bench-library');
     assert.equal(await page.locator('.bench').count(),0);
     await page.locator('.bench-library summary').press('Enter');
     await page.locator('.bench').waitFor();
     const select=page.locator('.bench-nav select');
     assert.equal(await select.locator('option').count(),counts[g]);
     await select.selectOption('0');
     await page.locator('[data-cycle="-1"]').press('Enter');
     assert.equal(await select.inputValue(),String(counts[g]-1));
     await page.locator('[data-cycle="1"]').press('Space');
     assert.equal(await select.inputValue(),'0');
     assert.equal(await page.locator('.bench-carousel>a').getAttribute('href'),'#lesson-1');
     await page.locator('.bench-carousel>a').click();
     await page.waitForSelector('article .bench[data-lesson="0"]');
     if(width===320)await page.locator('.type-control,[data-act=font]').first().click();
     const stats=await page.evaluate(async ({g,count})=>{
       const problems=[],distinct=new Set(),types=new Set();
       let states=0;
       const next=()=>new Promise(r=>requestAnimationFrame(r));
       for(let i=0;i<count;i++){
         const fail=x=>problems.push([i+1,x]);
         if(i){
           const loaded=new Promise(r=>addEventListener('hashchange',r,{once:true}));
           location.hash='lesson-'+(i+1);
           await loaded;await next();
         }
         const bench=document.querySelector('article .bench');
         if(!bench||Number(bench.dataset.lesson)!==i){fail('lesson');continue}
         const find=s=>bench.querySelector(s),all=s=>[...bench.querySelectorAll(s)];
         const keys=all('.bench-keys button');
         if(keys.length<2||keys.length>3)fail('choice count');
         distinct.add(find('.bench-question').textContent);types.add(ebExamples[i][0].split(':')[0]);
         const shots=new Set(),explanations=new Set();
         const fit=()=>{
           if(document.documentElement.scrollWidth>innerWidth)fail('page overflow');
           for(const el of all('.bench-question,.bench-notes span,.bench-keys button,.bench-plate,.bench-screen')){
             const b=el.getBoundingClientRect();
             if(b.left<0||b.right>innerWidth+1||el.scrollWidth>el.clientWidth+2)fail('width '+el.className);
             if(el.tagName==='BUTTON'&&b.height<43)fail('touch area');
           }
           for(const text of all('svg text')){
             const {x,width}=text.getBBox();
             if(!text.closest('g[transform]')&&(x<0||x+width>260))fail('SVG '+text.textContent);
           }
         };
         for(const [j,key] of keys.entries()){
           key.click();
           if(key.getAttribute('aria-pressed')!=='true'||all('.bench-keys [aria-pressed=true]').length!==1)fail('pressed');
           const shown=all('.bench-notes>div').filter(el=>getComputedStyle(el).visibility==='visible');
           if(shown.length!==1||shown[0]?.textContent!==ebExamples[i][2+j].slice(2).join(''))fail('explanation');
           const svg=find('.bench-screen svg').innerHTML;
           if(/undefined|NaN/.test(svg))fail('diagram');
           if(shown[0])explanations.add(shown[0].textContent);
           shots.add(svg);states++;fit();
         }
         if(shots.size!==keys.length||explanations.size!==keys.length)fail('duplicate');
         const expand=find('.bench-plate'),before=find('.bench-screen').getBoundingClientRect();
         expand.click();fit();
         if(find('.bench-screen').getBoundingClientRect().width<=before.width)fail('zoom');
         expand.click();keys[0].click();
         if(expand.getAttribute('aria-expanded')!=='false')fail('collapse');
         if((matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.matches('.light-device,.save-data'))&&bench.getAnimations({subtree:true}).length)fail('motion');
       }
       return {g,count,states,unique:distinct.size,types:types.size,issues:problems.length,first:problems.slice(0,4)};
     },{g,count:counts[g]});
     console.log({width,...stats});
     if(stats.issues||stats.unique!==counts[g])errors.push([width,g,stats.issues,stats.unique]);
   }
 }
 assert.deepEqual(errors,[]);
 assert.deepEqual(external,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
