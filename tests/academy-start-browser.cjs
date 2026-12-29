'use strict';
// node tests/academy-start-browser.cjs — порядок загрузки справочника и отказ компонентов при холодном старте.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const pw=require('playwright');
const channel=process.env.BROWSER_CHANNEL||'msedge';
const base='http://localhost/ot-training-portal/';
const root=path.resolve(__dirname,'..');
const files=[['academy.html?course=ot-intro','ot-intro','entry'],['ot-program-b.html','ot-program-b','workshop'],['ot-ppe.html','ot-ppe','locker']];
(async()=>{
 const browser=await (pw[channel]||pw.chromium).launch({headless:true,...(pw[channel]?{}:{channel})});
 const issues=[];
 let checks=0;
 try{
   for(const lite of [true,false]){
     const ctx=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',viewport:{width:lite?390:1366,height:900}});
     await ctx.addInitScript(flag=>{
       Object.defineProperty(navigator,'hardwareConcurrency',{value:flag?2:8});
       Object.defineProperty(navigator,'deviceMemory',{value:flag?2:8});
     },lite);
     const p=await ctx.newPage();
     p.setDefaultTimeout(7500);
     p.on('pageerror',err=>issues.push(err.message));
     let state='',asked=[];
     await ctx.route('**/*',async r=>{
       const req=r.request(),url=req.url();
       if(!url.startsWith(base)||req.method()!=='GET'){issues.push(req.method()+' external');return r.abort();}
       const name=decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]);
       const file=path.resolve(root,name);
       if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.fulfill({status:404});
       if(name.includes('/art/'))asked.push(name);
       if(state==='slow'&&name.endsWith('/subjects.js'))await new Promise(ok=>setTimeout(ok,600));
       if(state==='early'&&name.endsWith('/field.css'))await new Promise(ok=>setTimeout(ok,400));
       if(name==='assets/academy/'+state+'.js')return r.abort();
       return r.fulfill({path:file});
     });
     for(const [url,id,baseScene] of files)for(state of ['early','slow','subjects','studio','engine','guide',id]){
       const winter=state==='early';
       await p.clock.setFixedTime(new Date(winter?'2026-12-15T12:00Z':'2027-06-15T12:00Z'));
       const scene=baseScene+(winter?'-w':'');
       asked=[];
       await p.goto(base+url);
       if(state==='early'||state==='slow'){
         await p.waitForSelector('.hero a.primary');
         assert.equal(await p.locator('.hero').count(),1);
         assert.equal(await p.getAttribute('html','data-winter'),winter?'yes':'no');
         assert.equal(await p.evaluate(()=>coursePack.id),id);
         assert.equal(await p.locator('[data-preparing]').count(),0);
         assert.equal(await p.locator('.hero canvas.weather').count(),1);
         await p.waitForFunction(()=>document.querySelector('.hero img').naturalWidth>0);
         // Автоматический откат с неподдерживаемого AVIF к миниатюре WebP допустим.
         assert.equal(new Set(asked).size,asked.length,channel+' '+state+' '+asked.join(','));
         if(asked.length>1){
           assert.equal(lite,true);
           assert.deepEqual(asked,['assets/academy/art/'+scene+'-l.avif','assets/academy/art/'+scene+'-t.webp']);
         }
         if(lite){
           assert.ok(asked.some(src=>src.endsWith('/'+scene+'-l.avif')),asked.join(' '));
           assert.equal(asked.filter(src=>src.endsWith('.avif')).length,1);
         }
         await p.click('.hero a.primary');await p.waitForSelector('.lesson');
       }else{
         const msg=await p.innerText('main');
         assert.match(msg,/не загрузился|Не удалось загрузить|обновите|нужен JavaScript/i,id+' '+state+' '+msg.slice(0,200));
         assert.ok(await p.locator('main a[href="course-ot.html"]').count(),id+' '+state);
       }
       checks++;
     }
     await ctx.close();
   }
   assert.deepEqual(issues,[]);
   console.log(channel,{checks,errors:issues.length});
 }finally{await browser.close();}
})().catch(err=>{console.error(err.message.slice(0,500));process.exitCode=1;});
