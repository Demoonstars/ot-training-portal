'use strict';
// node tests/academy-patrol-browser.cjs. Запросы разрешены только к локальным файлам портала.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require('playwright'),channel=process.env.BROWSER_CHANNEL||'msedge';
const engine=pw[channel]||pw.chromium,root=path.resolve(__dirname,'..');
const base='http://localhost/ot-training-portal/',entry='.pt-link[href="#patrol"]';
const courses={entry:'ot-intro',office:'ot-program-a',workshop:'ot-program-b',locker:'ot-ppe'};
const url=id=>base+(['ot-program-b','ot-ppe'].includes(id)?id+'.html':'academy.html?course='+id);
const act=(cmd,n)=>'[data-pt="'+cmd+'"]'+(n==null?'':'[data-n="'+n+'"]');
const score='.pt-score b',head='.pt-sheet h2',impact='.pt-impact';
const issues=[],stats={rounds:0,regular:0,winter:0,firstTry:0,decisions:0,wrong:0,feedback:0,
  observations:0,review:0,repeated:0,lesson:0,reloads:0,resets:0,layout:0,keyboard:0,touch:0,noStorage:0,other:0};
let stage='Старт';
async function setup(browser,width,winter,blocked=false){
  const phone=width<700;
  const ctx=await browser.newContext({locale:'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',
    viewport:{width,height:phone?800:864},hasTouch:phone,isMobile:phone&&engine!==pw.firefox,reducedMotion:'reduce'});
  ctx.setDefaultTimeout(15000);
  const assets=[];
  await ctx.route('**/*',r=>{
    const req=r.request(),address=req.url();
    const rel=address.startsWith(base)?decodeURIComponent(address.slice(base.length).split(/[?#]/)[0]):'';
    const file=path.resolve(root,rel);
    if(req.method()!=='GET'||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      issues.push(stage+' / недопустимый запрос '+req.method()+' '+rel);return r.abort();
    }
    assets.push(rel);
    return r.fulfill({path:file});
  });
  if(ctx.routeWebSocket)await ctx.routeWebSocket('**/*',ws=>{issues.push('WebSocket');ws.close();});
  await ctx.addInitScript(({phone,blocked})=>{
    if(blocked)Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError');}});
    for(const key of ['hardwareConcurrency','deviceMemory'])Object.defineProperty(navigator,key,{value:phone?2:8});
  },{phone,blocked});
  const p=await ctx.newPage();
  await p.clock.setFixedTime(new Date(winter?'2027-01-03T11:00Z':'2027-07-14T11:00Z'));
  p.on('pageerror',e=>issues.push(stage+' / '+e.message));
  p.on('console',m=>{if(m.type()==='error')issues.push(stage+' / '+m.text().slice(0,200));});
  const wait=s=>p.locator(s).first().waitFor({state:'visible'});
  const phase=s=>wait('#patrol[data-phase="'+s+'"]');
  const hit=async selector=>{
    const target=p.locator(selector+':visible').first();
    if(phone){await target.tap();stats.touch++;}
    else{await target.press('Enter');stats.keyboard++;}
  };
  const reload=async s=>{await p.reload();await phase(s);stats.reloads++;};
  return {ctx,p,hit,wait,phase,reload,assets};
}
async function layout(p){
  const bad=await p.evaluate(async()=>{
    await document.fonts.ready;
    const doc=document.documentElement,bad=[];
    if(doc.scrollWidth>doc.clientWidth+1)bad.push('Страница '+doc.scrollWidth+'/'+doc.clientWidth);
    for(const el of document.querySelectorAll('#patrol,#patrol :is(.pt-sheet,.pt-board,button,a,p,h1,h2,h3,summary),.crumb a')){
      const b=el.getBoundingClientRect();
      if(!b.width||!b.height)continue;
      if(b.left< -1||b.right>doc.clientWidth+1||el.clientWidth&&el.scrollWidth>el.clientWidth+2)
        bad.push((el.dataset.pt||el.tagName)+' '+el.textContent.trim().slice(0,42)+' '+Math.round(b.left)+'…'+Math.round(b.right));
      if(el.matches('a,button,summary')&&!el.textContent.trim()&&!el.getAttribute('aria-label'))bad.push('Без имени '+el.outerHTML.slice(0,75));
    }
    return bad;
  });
  assert.deepEqual(bad,[],stage);
  assert.equal(await p.isVisible('.pt-conflict'),false);
  stats.layout++;
}
async function begin(env,course,winter){
  const {p,assets,hit,wait,phase}=env;
  const prior=assets.length;
  await p.goto(url(course));await wait(entry);
  assert.equal(await p.getAttribute('#winter','aria-pressed'),String(winter));
  assert.ok(!assets.slice(prior).some(f=>/\/patrol(?:[-.]|$)/.test(f)),'Модули инспекции загружены на обложке');
  await hit(entry);await phase('scan');
  assert.equal(new URL(p.url()).hash,'#patrol');
  assert.deepEqual(await p.locator('.pt-route a').evaluateAll(as=>as.map(a=>a.href)),Object.values(courses).map(c=>url(c)+'#patrol'));
  assert.equal(await p.locator('.pt-route a[aria-current=page]').evaluate(a=>a.href),url(course)+'#patrol');
  assert.equal(await p.locator('.pt-steps li[aria-current=step]').count(),1);
  assert.ok(await p.isDisabled(act('check')));
  await layout(p);
}
async function inspect(env,spots,evidence,style){
  const {p,hit,phase,reload}=env;
  await hit('.pt-list summary');await layout(p);
  const labels=spots.map(s=>s.name).concat(spots.map(s=>s.decoy));
  assert.equal(await p.locator(act('object')).count(),6);
  for(const [i,name] of labels.entries())assert.equal(await p.textContent(act('object',i)),name);
  await hit(act('object',0));
  assert.equal(await p.getAttribute(act('object',0),'aria-pressed'),'true');
  await hit(act('remove',0));
  assert.ok(await p.isDisabled(act('check')));
  for(const i of [2,0,style==='clean'?1:4])await hit(act('object',i));
  assert.equal(await p.locator(act('object')+':disabled').count(),3);
  await hit(act('check'));
  if(style!=='clean'){
    await phase('scan');assert.equal(await p.textContent('.pt-total'),'2 из 3');
    assert.match(await p.textContent('.pt-live'),/лишние отметки сняты/i);
    await layout(p);
    if(style==='help')await hit(act('help'));
    else{
      await reload('scan');assert.equal(await p.textContent('.pt-total'),'2 из 3');
      await hit('.pt-list summary');await hit(act('object',1));await hit(act('check'));
    }
  }
  await phase('brief');
  assert.equal(await p.locator('.pt-facts summary span').count(),style==='clean'?0:1);
  for(const [i,s] of spots.entries()){
    const item=p.locator('.pt-facts details').nth(i);
    const label='summary[data-point="'+i+'"]';
    if(!await item.evaluate(d=>d.open))await hit(label);
    assert.ok(await item.locator('small').isVisible());
    const text=await item.textContent();
    for(const fragment of [s.name,s.observation,evidence[i].source,evidence[i].detail])assert.ok(text.includes(fragment),fragment);
    await hit(act('detail',i));await layout(p);stats.observations++;
  }
  await hit(act('next'));await phase('decide');
}
async function option(env,m,n){
  const {p,hit,wait}=env;
  const [name,reason]=m.choices[n];
  assert.equal(await p.textContent(act('choose',n)+' span'),name);
  await hit(act('choose',n));await wait(impact+'[data-correct="'+(n===0)+'"]');
  assert.equal(await p.textContent(impact+' p'),reason);
  assert.ok(await p.isDisabled(act('choose',n)));
  const link=p.locator(impact+' .pt-law');
  assert.equal(await link.getAttribute('href'),await p.evaluate(k=>coursePack.sources[k][1],m.ref));
  assert.ok((await link.textContent()).includes(m.clause));
  assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
  assert.ok(await p.evaluate(()=>document.activeElement?.matches('.pt-impact h3')));
  await layout(p);stats.feedback++;
  if(n){
    assert.equal(await p.locator(act('next')).count(),0);
    await hit(act('retry'));
    assert.ok(await p.evaluate(()=>document.activeElement?.matches('.pt-options button:enabled')));
    stats.wrong++;
  }else{
    assert.ok((await p.textContent(impact)).includes(m.check));
    assert.equal(await p.locator(act('choose')+':disabled').count(),3);
  }
}
async function decisions(env,missions,withErrors){
  const {p,phase,hit,reload}=env;
  const order=[];
  for(let j=0;j<5;j++){
    await phase('decide');
    assert.equal(await p.textContent('.pt-sheet .pt-line b'),(j+1)+' / 5');
    const title=await p.textContent(head),m=missions.find(x=>x.title===title);
    assert.ok(m&&!order.includes(m),title);order.push(m);
    assert.equal(await p.textContent('.pt-sheet .pt-line small'),m.role);
    assert.ok((await p.textContent('.pt-sheet')).includes(m.brief));
    assert.equal(await p.locator(act('choose')+':enabled').count(),3);
    if(withErrors&&j===0){
      await option(env,m,1);await reload('decide');
      assert.equal(await p.textContent(head),title);
      assert.equal(await p.textContent(impact+' p'),m.choices[1][1]);
      assert.ok(await p.isDisabled(act('choose',1)));
      await option(env,m,2);
    }
    if(withErrors&&j===3)await option(env,m,2);
    await option(env,m,0);await hit(act('next'));stats.decisions++;
  }
  await phase('summary');await layout(p);
  return order;
}
async function report(env,order,withErrors){
  const {p,wait,hit,phase,reload}=env;
  const expected=withErrors?['2 / 3','3 / 5']:['3 / 3','5 / 5'];
  assert.deepEqual(await p.locator(score).allTextContents(),expected);
  const rows=p.locator('.pt-facts details');
  assert.equal(await rows.count(),5);
  for(const [i,m] of order.entries()){
    const row=rows.nth(i);
    assert.ok((await row.locator('summary').textContent()).includes(m.title));
    await hit('.pt-facts details:nth-child('+(i+1)+') summary');
    const body=await row.innerText();
    assert.ok(body.includes(m.choices[0][1]));
    if(withErrors&&(i===0||i===3))assert.ok(body.includes(m.choices[2][1]));
    if(withErrors&&i===0)assert.ok(body.includes(m.choices[1][1]));
    assert.equal(await row.locator('a.pt-lesson').getAttribute('href'),'#lesson-'+m.lesson+'-patrol');
  }
  await layout(p);
  if(!withErrors){
    assert.equal(await p.locator(act('review')).count(),0);
    stats.firstTry++;return;
  }
  const redo=order.filter((m,j)=>j===0||j===3||m.focus===2);
  assert.match(await p.textContent(act('review')),new RegExp(redo.length+'$'));
  assert.deepEqual(new Set(await p.locator('.pt-lessons a').evaluateAll(as=>as.map(a=>a.hash))),
    new Set(redo.map(m=>'#lesson-'+m.lesson+'-patrol')));
  await hit('.pt-lessons a');await wait('.lesson');await hit('.crumb a[href="#patrol"]');await phase('summary');
  assert.deepEqual(await p.locator(score).allTextContents(),expected);stats.lesson++;
  await hit(act('review'));await phase('decide');await reload('decide');
  const seen=new Set();
  for(let i=0;i<redo.length;i++){
    const title=await p.textContent(head),m=redo.find(row=>row.title===title);
    assert.ok(m&&!seen.has(m));seen.add(m);
    await option(env,m,0);await hit(act('next'));stats.repeated++;
  }
  await phase('summary');await layout(p);
  assert.deepEqual(await p.locator(score).allTextContents(),[redo.length+' / '+redo.length]);
  assert.equal(await p.locator(act('review')).count(),0);
  assert.equal(await rows.count(),redo.length);stats.review++;
}
async function matrix(browser,width,winter,data){
  const env=await setup(browser,width,winter),{ctx,p,hit,wait,phase}=env;
  const withErrors=(width===1366)===winter;
  try{
    for(const [id,course] of Object.entries(courses)){
      stage=[width,winter?'зима':'лето',course].join(' / ');
      await begin(env,course,winter);
      const test=await p.evaluate(()=>{
        const key='sdo:guide:1:'+coursePack.id+':attempt:'+coursePack.version;
        const row=academyEngine(coursePack).create();row.answers=[2,0,1];
        const raw=JSON.stringify(row);localStorage.setItem(key,raw);return {key,raw};
      });
      await inspect(env,data.spots[id],data.stories[id].evidence,withErrors?(winter?'help':'retry'):'clean');
      const order=await decisions(env,data.cases[id],withErrors);
      await report(env,order,withErrors);
      await hit('a[href="#home"]');await wait(entry);assert.match(await p.textContent(entry),/К разбору/);
      await hit(entry);await phase('summary');await hit(act('reset'));await phase('scan');
      assert.equal(await p.textContent('.pt-total'),'0 из 3');
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),test.key),test.raw);
      assert.deepEqual(issues,[]);
      stats.resets++;stats.rounds++;stats[winter?'winter':'regular']++;console.log(stage,'OK');
    }
  }finally{await ctx.close();}
}
async function slowShots(browser){
  stage='Медленное соединение';
  const env=await setup(browser,390,true),{p,ctx,wait,hit,phase}=env;
  let release;
  const gate=new Promise(resolve=>{release=resolve;});
  let attempts=0;
  try{
    await p.route(base+'assets/academy/art/ic-entry-w1-0.webp*',async r=>{
      attempts++;
      if(attempts===1){
        await gate;
        return r.fulfill({status:200,contentType:'image/webp',body:Buffer.from('broken image')});
      }
      return r.fallback();
    });
    await begin(env,courses.entry,true);
    await hit('.pt-list summary');
    for(let i=0;i<3;i++)await hit(act('object',i));
    await hit(act('check'));await phase('brief');await hit(act('next'));await phase('decide');
    await hit(act('choose',0));await wait('.pt-missing');
    await p.waitForFunction(()=>document.querySelector('.pt-c-before').naturalWidth===960);
    assert.match(await p.textContent('.pt-missing'),/оба снимка/);
    assert.equal(await p.isVisible('.pt-compare'),false);
    assert.ok(await p.isDisabled('.pt-compare input'));
    await layout(p);
    release();
    await p.waitForFunction(()=>document.querySelector('.pt-missing').textContent.includes('ещё раз'));
    assert.equal(await p.isVisible('.pt-compare'),false);
    assert.ok(await p.isEnabled(act('next')));
    await hit('button[data-view="6"]');await wait('.pt-compare input');
    assert.equal(attempts,2);
    assert.equal(await p.isVisible('.pt-missing'),false);
    assert.ok(await p.isEnabled('.pt-compare input'));
    assert.deepEqual(await p.locator('.pt-compare img').evaluateAll(imgs=>imgs.map(e=>e.naturalWidth)),[960,960]);
    await hit('button[data-view="0"]');await wait('.pt-image');
    assert.equal(await p.isVisible('.pt-compare'),false);
    assert.deepEqual(issues,[]);stats.slowShots=1;
  }finally{release();await ctx.close();}
}
async function fallback(browser,data){
  stage='Без хранилища';
  const env=await setup(browser,360,true,true),{p,ctx,wait,hit,phase,reload,assets}=env;
  try{
    await begin(env,courses.entry,true);await wait('#warning');
    await inspect(env,data.spots.entry,data.stories.entry.evidence,'clean');
    await hit('a[href="#home"]');await wait(entry);await hit(entry);await phase('decide');
    await decisions(env,data.cases.entry,false);await reload('scan');
    assert.equal(await p.textContent('.pt-total'),'0 из 3');stats.noStorage++;
    stage='Недоступный маршрут';
    const prior=assets.length;
    await p.goto(base+'academy.html?course=fire-in#patrol');await wait('.hero');
    assert.equal(await p.locator('#patrol,'+entry).count(),0);
    assert.equal(assets.slice(prior).some(f=>f.includes('/patrol')),false);stats.other++;
  }finally{await ctx.close();}
}
(async()=>{
  const {patrolCases:cases}=await import('../assets/academy/patrol-cases.js');
  const {patrolSpots:spots}=await import('../assets/academy/patrol-spots.js');
  const {stories}=await import('../assets/academy/incident-stories.js');
  const data={cases,spots,stories};
  const browser=await engine.launch({headless:true,...(pw[channel]?{}:{channel})});
  try{
    await slowShots(browser);
    await fallback(browser,data);
    for(const width of [1366,360])for(const winter of [true,false])await matrix(browser,width,winter,data);
    assert.equal(stats.rounds,16);assert.equal(stats.review,8);assert.equal(stats.firstTry,8);
    assert.equal(stats.observations,51);assert.equal(stats.decisions,85);assert.equal(stats.wrong,24);
    assert.deepEqual(issues,[]);console.log(channel,browser.version(),JSON.stringify(stats));
  }finally{await browser.close();}
})().catch(err=>{
  console.error(stage,stats,issues.slice(0,6),err.message.slice(0,540),
    err.stack.split('\n').filter(l=>l.includes('academy-patrol-browser.cjs')).slice(-4));
  process.exitCode=1;
});
