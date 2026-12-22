// Запуск с Playwright и Chromium — node tests/first-aid-browser.cjs
// Только локальные файлы. Реальные звонки и внешние запросы не выполняются.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const base='http://localhost/';
const file=base+'course-first-aid.html';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true});
 try{
  const c=await browser.newContext({viewport:{width:320,height:820},reducedMotion:'reduce'});
  const errors=[],outside=[];
  c.on('page',p=>p.on('pageerror',err=>errors.push(err.stack)));
  await c.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    const f=path.resolve(root,decodeURIComponent(url.pathname.slice(1)));
    if(req.method()!=='GET'||url.origin+'/'!==base||!f.startsWith(root+path.sep)){
      outside.push(req.url());return route.abort();
    }
    return route.fulfill({path:f});
  });
  const page=await c.newPage();
  page.setDefaultTimeout(6500);
  const el=sel=>page.locator(sel).first();
  const go=async(hash,sel)=>{await page.goto(file+hash);await el(sel).waitFor();};
  const click=sel=>el(sel).click();
  await go('','.hero');
  for(const s of ['.shortcut-sos','.shortcut-rhythm','.shortcut-guide','.shortcut-memo']){
    assert.ok(await el(s+' strong').isVisible());
    assert.ok(await el(s+' small').isVisible());
    assert.notEqual(await el(s+' strong').evaluate(n=>getComputedStyle(n).color),'rgb(255, 255, 255)');
  }
  const winter=await el('.snow-option').getAttribute('aria-pressed');
  await click('.snow-option');assert.notEqual(await el('.snow-option').getAttribute('aria-pressed'),winter);
  await click('.snow-option');
  await click('.shortcut-sos');
  await el('.urgent').waitFor();
  assert.equal(await el('.urgent a').getAttribute('href'),'tel:112');
  for(const id of ['cpr','blood']){
    await click('[data-do=to-'+id+']');
    assert.equal(await page.evaluate(()=>document.activeElement.id),id);
    assert.ok(await el('#'+id).evaluate(n=>n.getBoundingClientRect().top>=document.querySelector('header').getBoundingClientRect().bottom-1));
  }
  await click('.fast a');
  await page.waitForURL(/lesson-8-3$/);
  for(const k of [3,5,1]){
    await click('.mobile-outline summary');
    await click('.mobile-outline [href="#lesson-8-'+k+'"]');
    await page.waitForFunction(n=>document.activeElement.id==='section-'+n,k);
  }
  await click('#find');await page.fill('#query','меня шибануло током');
  assert.equal(await el('#matches .unit').getAttribute('href'),'#lesson-11');
  await click('#matches .unit');await el('.lesson').waitFor();
  await click('[data-do=zoom]');await click('[data-do=star]');
  await click('.back');await click('[data-filter=marks]');
  assert.equal(await page.locator('#units .unit').count(),1);
  await click('#units .unit');await click('[data-do=read]');
  await page.waitForURL(/lesson-12$/);
  for(const w of [320,390,768,1280]){
    await page.setViewportSize({width:w,height:820});
    const over=await page.evaluate(async()=>{
      const fail=[];
      for(const hash of ['home','practice','rhythm','test','memo','guide','sos','sources','fork','training',...Array.from({length:16},(_,i)=>'lesson-'+(i+1))]){
        if(location.hash!=='#'+hash)await new Promise(r=>{addEventListener('hashchange',r,{once:true});location.hash=hash;});
        const demo=document.querySelector('.demo');
        if(demo){
          demo.querySelectorAll('button')[1].click();
          if(!demo.classList.contains('second')||demo.querySelector('.ex>div:last-child').hidden)fail.push(hash+' comparison');
        }
        document.querySelectorAll('details').forEach(e=>e.open=true);
        if(!document.querySelector('h1')||document.documentElement.scrollWidth>innerWidth)fail.push(hash);
        if(Array.from(document.querySelectorAll('button,summary,h1,h2,h3,label,.tag,.metrics b')).some(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+3))fail.push(hash+' text');
      }
      return fail;
    });
    assert.deepEqual(over,[]);
  }
  await page.setViewportSize({width:390,height:844});
  await go('#cpr-simulator','#beatStart');
  await click('#beatStart');
  await page.waitForFunction(()=>document.querySelector('#beatValue').textContent.includes('/ 30'));
  await click('#beatStart');
  assert.equal(await el('#beatValue').innerText(),'Пауза');
  await page.evaluate(()=>{
    let time=0;
    Object.defineProperty(performance,'now',{configurable:true,value:()=>time+=550});
    for(let i=0;i<12;i++)document.querySelector('#pad').click();
    delete performance.now;
  });
  assert.match(await el('#pace').innerText(),/109 в минуту/);
  await click('#restart');assert.match(await el('#pace').innerText(),/12 нажатий/);
  for(let i=1;i<=4;i++){
    await go('#scene-'+i,'.drill');
    for(let n=0;n<4;n++){
      await click('[data-pick="0"]');await click('[data-do=next]');
    }
    assert.match(await el('h1').innerText(),/4 из 4/);
  }
  await go('#guide','#guide');
  assert.equal(await page.locator('#rows details').count(),96);
  await page.fill('#guide','№ 27');
  assert.equal(await page.locator('#rows details').count(),1);
  await click('#rows summary');await click('#rows a');await page.waitForURL(/lesson-5-1$/);
  const other=await c.newPage();
  for(const misses of [4,3]){
    await go('#test-gate','[data-do=start]');
    if(misses===3)page.once('dialog',d=>d.accept());
    await click('[data-do=start]');
    for(let i=0;i<50;i++){
      await page.waitForFunction(n=>document.querySelector('.quiz .backbar b')?.textContent==='Вопрос '+n+' из 50',i+1);
      if(!i&&misses===4){
        await other.goto(file+'#exam');await other.waitForSelector('.quiz');
        assert.equal(await el('[type=submit]').isDisabled(),true);
      }
      if(i===2){
        const prompt=await el('#prompt').innerText();
        await click('.quiz .actions a');await page.reload();await click('[href="#exam"]');
        assert.equal(await el('#prompt').innerText(),prompt);
      }
      if(i===0){
        await click('.option:has(input[value="1"])');await click('[type=submit]');
      }else await page.evaluate(v=>{
        document.querySelector('input[value="'+v+'"]').click();document.querySelector('[type=submit]').click();
      },i<misses?1:0);
      if(!i&&misses===4){
        await other.click('[data-do=sync]',{timeout:5000});
        await other.waitForSelector('.quiz .backbar b:has-text("Вопрос 2 из 50")');
        await other.close();
      }
    }
    await el(misses===3?'.pass':'.fail').waitFor();
    assert.equal(await page.locator('.incorrect').count(),misses);
    assert.equal(await page.locator('.sparks').count(),0);
    await click('[data-do=review]');
    await click('.incorrect a');await el('.lesson').waitFor();
    assert.match(await el('.back').innerText(),/К разбору/);
    await click('.back');await el('.outcome').waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement.tagName),'SUMMARY');
    await click('[data-do=redo]');await el('.drill').waitFor();
    assert.match(await el('.drill .backbar').innerText(),new RegExp('1 из '+misses));
    await click('[data-pick="1"]');await click('.tip summary');
    assert.ok((await el('.tip p').innerText()).length>40);
    await click('[data-do=next]');
    assert.match(await el('.drill .backbar').innerText(),new RegExp('2 из '+misses));
    await click('.drill .back');await el('.outcome').waitFor();
    assert.equal(await page.locator('.incorrect').count(),misses);
  }
  const blocked=await c.newPage();
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get:()=>{throw new Error('недоступно');}}));
  await blocked.goto(file+'#exam');await blocked.waitForSelector('#warning:visible');
  await blocked.click('[data-do=start]');await blocked.waitForSelector('.quiz');
  await blocked.close();
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  console.log('Первая помощь · маршруты, 16 сравнений, 4 сценария, метроном, 46/50 и 47/50, разбор, две вкладки, недоступное хранилище и отсутствие отправки проверены');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
