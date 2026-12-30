'use strict';
// node tests/academy-incident-browser.cjs — только локальные страницы и вымышленные ответы.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require('playwright'),channel=process.env.BROWSER_CHANNEL||'msedge';
const engine=pw[channel]||pw.chromium,root=path.resolve(__dirname,'..');
const base='http://localhost/ot-training-portal/',lab='#incident-lab',entry='.incident-link[href="#incident"]';
const courses=['ot-intro','ot-program-a','ot-program-b','ot-ppe'];
const name=id=>id==='ot-program-b'||id==='ot-ppe'?id+'.html':'academy.html?course='+id;
const act=k=>'[data-ic="'+k+'"]',choice=i=>act('choice')+'[data-choice="'+i+'"]',fact=i=>act('fact')+'[data-i="'+i+'"]';
let stage='каталог';
const frames=new Set(),issues=[],stats={completed:0,winter:0,regular:0,facts:0,answers:0,wrong:0,models:0,lite:0,noGL:0,
  history:0,reloads:0,restarts:0,layouts:0,keyboard:0,touch:0,volumeLinks:0,lateLoads:0,storageOff:0,compare:0,refs:0,pins:0,photos:0,records:0,sliders:0};
async function setup(browser,{width,small=false,noGL=false,noStorage=false,waitFile}){
  const touch=width<700;
  const ctx=await browser.newContext({locale:'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',
    viewport:{width,height:width===320?690:touch?844:840},reducedMotion:'reduce',
    hasTouch:touch,isMobile:touch&&engine!==pw.firefox});
  ctx.setDefaultTimeout(20000);
  const loaded=[];
  await ctx.route('**/*',async r=>{
    const req=r.request(),url=req.url();
    const rel=url.startsWith(base)?decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]):'';
    const file=path.resolve(root,rel);
    if(req.method()!=='GET'||!file.startsWith(root+path.sep)||
        !fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      issues.push(stage+' / запрос за пределами проекта или отсутствует '+rel);
      return r.abort();
    }
    loaded.push(rel);
    if(waitFile)await waitFile(rel);
    return r.fulfill({path:file});
  });
  if(ctx.routeWebSocket)await ctx.routeWebSocket('**/*',socket=>{issues.push('WebSocket');socket.close();});
  await ctx.addInitScript(({small,noGL,noStorage})=>{
    if(noStorage)Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError');}});
    for(const prop of ['hardwareConcurrency','deviceMemory'])Object.defineProperty(navigator,prop,{value:small?2:8});
    const old=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      if(noGL&&String(name).startsWith('webgl'))return null;
      return old.call(this,name,...args);
    };
  },{small,noGL,noStorage});
  const p=await ctx.newPage();
  await p.clock.setFixedTime(new Date(width===390?'2026-07-14T12:00Z':'2026-12-21T12:00Z'));
  p.on('pageerror',err=>issues.push(stage+' / '+err.message));
  p.on('console',m=>{if(m.type()==='error')issues.push(stage+' / '+m.text().slice(0,200));});
  const hit=async(selector)=>{
    const el=p.locator(selector+':visible').first();
    if(touch){await el.tap();stats.touch++;}
    else{await el.press('Enter');stats.keyboard++;}
  };
  const wait=s=>p.locator(s).first().waitFor({state:'visible'});
  const step=i=>wait(lab+'[data-step="'+i+'"]');
  const mode=k=>wait(lab+'[data-mode="'+k+'"]');
  return {p,ctx,loaded,hit,wait,step,mode};
}
async function layout(p){
  const bad=await p.evaluate(async()=>{
    await document.fonts.ready;
    const doc=document.documentElement,bad=[];
    if(doc.scrollWidth>doc.clientWidth+1)bad.push('документ '+doc.scrollWidth+'/'+doc.clientWidth);
    for(const el of document.querySelectorAll('#incident-lab,#incident-lab :is(button,a,canvas,img,p,h1,h2,h3),.crumb a')){
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height)continue;
      if(r.left< -1||r.right>doc.clientWidth+1||el.clientWidth&&el.scrollWidth>el.clientWidth+2)
        bad.push((el.dataset.ic||el.tagName)+' '+el.textContent.trim().slice(0,35)+' '+Math.round(r.left)+'…'+Math.round(r.right));
      if(el.matches('a,button')&&!el.textContent.trim()&&!el.getAttribute('aria-label'))bad.push('без имени');
    }
    return bad;
  });
  if(bad.length)issues.push(stage+' / '+bad.join(', '));
  stats.layouts++;
}
async function answer({p,hit,wait,step},i,scene){
  await step(i);await wait(choice(0));
  const options=scene.decisions[i].options;
  assert.equal(await p.locator(act('choice')+':visible').count(),3);
  assert.ok(!await p.isVisible('.ic-feedback'));
  for(const n of [2,1,0]){
    const [option,reason]=options[n];
    const btn=choice(n);
    assert.ok((await p.textContent(btn)).includes(option),option);
    await hit(btn);
    const fb='.ic-feedback[data-right="'+(n===0)+'"]';
    await wait(fb);await layout(p);
    assert.ok((await p.textContent(fb)).includes(reason),reason);
    const {ref,clause}=scene.decisions[i];
    const expected=await p.evaluate(k=>coursePack.sources[k][1],ref);
    const link=p.locator(fb+' a.ic-law');
    assert.equal(await link.getAttribute('href'),expected);
    assert.ok((await link.textContent()).includes(clause));
    assert.equal(await link.getAttribute('rel'),'noopener noreferrer');stats.refs++;
    assert.ok(await p.evaluate(()=>document.activeElement?.matches('.ic-feedback h3')));
    assert.equal(await p.locator(act('choice')+':disabled').count(),3);
    if(await p.getAttribute('html','data-paper')==='night'){
      const inherits=await p.locator(fb+' p').evaluate(e=>getComputedStyle(e).color===getComputedStyle(e.parentElement).color);
      assert.ok(inherits,'Ночной режим осветлил пояснение на светлом фоне');
    }
    stats.answers++;
    if(n===0){await hit(act('next'));return;}
    assert.equal(await p.locator(act('next')+':visible:enabled').count(),0,'Ошибка не должна давать доступ к следующему шагу');
    await hit(act('retry'));await wait(choice(0));await step(i);
    assert.ok(!await p.isVisible('.ic-feedback'));
    stats.wrong++;
  }
}
async function compare(env,scene,noGL,tag){
  const {p,hit,wait}=env;
  const verify=async(after,i)=>{
    const selector=after?'after':'before';
    assert.equal(await p.getAttribute(act(selector),'aria-pressed'),'true');
    const code=await p.getAttribute('#winter','aria-pressed')==='true'?'w':'s';
    const file='ic-'+tag+'-'+code+Number(after)+'-'+i+'.webp';
    if(noGL){
      await wait('.ic-photo[src$="'+file+'"]');
      const info=await p.locator('.ic-photo').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.clientWidth]});
      assert.ok(info[0]>250&&info[1]>100,file);frames.add(file);stats.photos++;
    }
  };
  assert.ok((await p.innerText(lab)).includes(scene.check));
  assert.equal(await p.locator('.ic-lessons a').count(),new Set([scene.lesson,...scene.evidence.map(f=>f.lesson)]).size);
  for(const i of noGL?[0,1,2,3]:[0]){
    if(i)await hit(fact(i-1));
    await hit(act('before'));await verify(false,i);
    await hit(act('after'));await verify(true,i);
    if(noGL){
      await hit('#winter');await verify(true,i);
      await hit(act('before'));await verify(false,i);
      await hit('#winter');
    }
    stats.compare++;
  }
}
async function summary(env,scene,tag){
  const {p,hit,wait,step}=env;
  await hit('.ic-record summary');await wait('.ic-record[open] ol');await layout(p);
  assert.deepEqual(await p.locator('.ic-record time').allTextContents(),scene.evidence.map(v=>v.time).sort());
  assert.deepEqual(await p.locator('.ic-record h3').allTextContents(),scene.decisions.map(v=>v.options[0][0]));
  assert.equal(await p.locator('.ic-record a.ic-law').count(),3);stats.records++;
  await hit(act('overview'));await hit(act('split'));
  const wipe='.ic-wipe',slider=wipe+' input[type=range]';
  await wait(slider);
  assert.ok(await p.evaluate(()=>document.activeElement?.matches('.ic-wipe input')));
  assert.equal(await p.getAttribute(act('split'),'aria-pressed'),'true');
  const photos=async view=>{
    const code=await p.getAttribute('#winter','aria-pressed')==='true'?'w':'s';
    const files=await p.locator(wipe+' img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
      await img.decode();return img.currentSrc.split('/').pop();
    })));
    assert.deepEqual(files.sort(),[0,1].map(n=>'ic-'+tag+'-'+code+n+'-'+view+'.webp'));
  };
  await photos(0);
  for(const [key,value] of [['Home','0'],['End','100'],['ArrowLeft','99']]){
    await p.locator(slider).press(key);
    assert.equal(await p.inputValue(slider),value);
    assert.equal(await p.locator(wipe).evaluate(el=>getComputedStyle(el).getPropertyValue('--divide').trim()),value+'%');
  }
  await hit(fact(1));await photos(2);await hit(act('after'));
  assert.ok(!await p.isVisible(slider));stats.sliders++;
  await hit('.ic-lessons a');await wait('.lesson');await hit('.crumb a[href="#incident"]');await step('finish');
}
async function matrix(browser,config,stories){
  const env=await setup(browser,config),{p,ctx,loaded,hit,wait,step,mode}=env;
  const {width,small,noGL}=config,desktop=width===1366;
  try{
    await p.goto(base+'course-ot.html');
    await wait('.subject a.primary');
    const links=await p.locator('.subject a.primary').evaluateAll(nodes=>nodes.map(el=>el.href));
    assert.deepEqual(links.slice().sort(),courses.map(id=>base+name(id)).sort());
    for(const [index,id] of courses.entries()){
      stage=width+' / '+id;
      loaded.length=0;
      const url=links.find(url=>url.includes(id)),tag=['entry','office','workshop','locker'][index],scene=stories[tag];
      assert.ok(url&&scene);
      await p.goto(url);await wait(entry);
      assert.equal(await p.evaluate(()=>coursePack.id),id);
      assert.equal(await p.getAttribute('#winter','aria-pressed'),String(width!==390));
      assert.ok(!loaded.some(s=>/\/(?:volume-engine|incident-props|vendor\/three)/.test(s)),'3D загружено до показа');
      const old=await p.evaluate(()=>{
        const key='sdo:guide:1:'+coursePack.id+':attempt:'+coursePack.version;
        const row=academyEngine(coursePack).create();row.answers=[1,0,2];
        const raw=JSON.stringify(row);localStorage.setItem(key,raw);return {key,raw};
      });
      if(desktop){
        await hit('.display .volume-key');await wait('dialog.volume[data-ready=yes]');
        await hit('dialog.volume a[data-vol=incident]');stats.volumeLinks++;
      }else await hit(entry);
      await step(0);assert.equal(new URL(p.url()).hash,'#incident');
      assert.equal(await p.locator('dialog.volume').count(),0);
      assert.ok((await p.textContent(lab)).includes(scene.title));
      await mode(desktop?'3d':'photo');
      if(small){
        assert.ok(!loaded.some(s=>/\/(?:volume-engine|incident-props|vendor\/three)/.test(s)),'Тяжёлая модель в лёгком режиме');
        stats.lite++;
      }
      if(noGL){
        stats.noGL++;
        if(!index){
          await hit('#read');await hit('[data-option=size][data-val=large]');
          await hit('[data-option=space][data-val=airy]');await hit('[data-option=paper][data-val=night]');await hit('#close');
        }
      }
      await layout(p);await answer(env,0,scene);
      await step('inspect');await layout(p);
      if(small){
        await hit(act('mode'));await mode('3d');await layout(p);
      }
      if(!noGL){
        await wait(lab+' canvas');
        assert.equal(await p.locator(lab+' canvas:visible').count(),1);
        assert.equal(new Set(loaded.filter(s=>/\/volume-(?:entry|office|workshop|locker)\.js$/.test(s))).size,1);
        stats.models++;
      }
      const before=await p.getAttribute('#winter','aria-pressed');
      await hit('#winter');assert.equal(await p.getAttribute('#winter','aria-pressed'),String(before!=='true'));
      await step('inspect');await mode(noGL?'photo':'3d');
      await hit('#winter');assert.equal(await p.getAttribute('#winter','aria-pressed'),before);
      await step('inspect');await mode(noGL?'photo':'3d');
      if(!noGL){
        await wait(act('pin')+'[data-i="2"]');
        assert.equal(await p.locator(act('pin')+':visible').count(),3);
        await hit(act('pin')+'[data-i="2"]');
        assert.equal(await p.getAttribute(fact(2),'aria-pressed'),'true');
        await hit(act('overview'));stats.pins++;
      }
      if(small){await hit(act('mode'));await mode('photo');}
      await layout(p);
      const locked=async()=>assert.equal(await p.locator(act('next')+':visible:enabled').count(),0,'Можно пройти без осмотра');
      const inspect=async j=>{
        await hit(fact(j));await step('inspect');await layout(p);
        assert.ok((await p.innerText(lab)).includes(scene.evidence[j].detail),scene.evidence[j].detail);
        stats.facts++;
      };
      await locked();await inspect(2);await locked();await inspect(2);await locked();
      await p.reload();stats.reloads++;await step('inspect');await locked();
      await inspect(0);await locked();await inspect(1);
      await hit(act('next'));await step(1);
      await p.goBack();await wait(entry);assert.equal(await p.locator(lab).count(),0);
      await p.goForward();await step(1);stats.history++;
      await answer(env,1,scene);await answer(env,2,scene);
      await step('finish');await wait(act('restart'));await layout(p);
      assert.ok((await p.innerText(lab)).includes(scene.outcome),scene.outcome);
      assert.match(await p.innerText(lab),/к которым вы вернулись\s*·\s*3/);
      await compare(env,scene,noGL,tag);await summary(env,scene,tag);
      await p.reload();await step('finish');stats.reloads++;
      await hit(act('restart'));await step(0);stats.restarts++;
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),old.key),old.raw,'Изменились ответы теста');
      await hit('a[href="#home"]');await wait(entry);
      assert.equal(await p.locator(lab+',dialog.volume').count(),0);
      stats.completed++;stats[before==='true'?'winter':'regular']++;
      console.log(stage,'OK');
    }
  }finally{await ctx.close();}
}
// Если ученик покинул страницу на медленной сети, отложенная загрузка не должна перехватить управление.
async function interrupt(browser){
  stage='Отложенная загрузка';
  let resume,started;
  const gate=new Promise(r=>resume=r),found=new Promise(r=>started=r);
  const {p,ctx,wait,step,hit}=await setup(browser,{width:320,small:true,waitFile:async rel=>{
    if(/\/incident(?:-stories)?\.js$/.test(rel)){started();await gate;}
  }});
  try{
    await p.goto(base+name(courses[1]));await wait(entry);await hit(entry);
    let timer;
    await Promise.race([found,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Модуль расследования не запрошен')),5000);})]).finally(()=>clearTimeout(timer));
    await p.evaluate(()=>{location.hash='topics';});await wait('#list');
    resume();
    await p.waitForLoadState('networkidle');await wait('#list');
    assert.equal(await p.locator(lab+',dialog.volume').count(),0);
    await p.goBack();await step(0);stats.lateLoads++;
    await p.goto(base+'academy.html?course=fire-in#incident');await wait('.hero');
    assert.equal(await p.locator(lab+','+entry).count(),0,'Расследование в посторонней программе');
  }finally{resume();await ctx.close();}
}
async function unavailableStorage(browser){
  stage='Хранилище недоступно';
  const env=await setup(browser,{width:320,small:true,noStorage:true}),{p,ctx,wait,step,hit}=env;
  try{
    await p.goto(base+name(courses[2])+'#incident');await step(0);
    await wait('#warning');await hit(choice(0));await hit(act('next'));await step('inspect');
    await hit('a[href="#home"]');await wait(entry);await hit(entry);await step('inspect');
    await p.reload();await step(0);stats.storageOff++;
  }finally{await ctx.close();}
}
(async()=>{
  const {stories}=await import('../assets/academy/incident-stories.js');
  const browser=await engine.launch({headless:true,
    ...(engine===pw.chromium&&channel!=='chromium'?{channel}:{}),
    ...(engine===pw.chromium?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']}:{})});
  try{
    for(const config of [{width:1366},{width:390,small:true},{width:320,noGL:true}])await matrix(browser,config,stories);
    await interrupt(browser);await unavailableStorage(browser);
    assert.equal(stats.completed,12);assert.equal(stats.answers,108);assert.equal(stats.wrong,72);
    assert.equal(stats.history,12);assert.equal(stats.restarts,12);
    assert.equal(stats.sliders,12);assert.equal(stats.records,12);
    assert.equal(frames.size,64);assert.equal(stats.refs,108);
    assert.deepEqual(issues,[]);console.log(channel,browser.version(),JSON.stringify(stats));
  }finally{await browser.close();}
})().catch(err=>{console.error(channel,stage,stats,issues.slice(0,8),err.message.slice(0,560),
  err.stack.split('\n').filter(l=>l.includes('academy-incident-browser.cjs')).slice(-4));process.exitCode=1;});
