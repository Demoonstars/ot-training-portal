// Анонимные попытки, без сети. С установленным Playwright — node tests/drafts-browser.cjs
'use strict';
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost/';

async function check(context,group,file,start){
  const tab=await context.newPage(),url=base+file+'#';
  const route=group===3?'exam':'training',pause=group===3?'.quiz3 a[href="#test"]':'.pause';
  const submit=group===3?'[data-act=answer]':'.quiz button[type=submit]';
  const key='ot-training:eb:draft:'+group,pin='.study-pin',selected='input[name=answer]:checked';
  const choose=(page,n)=>page.click('label:has(input[name=answer][value="'+n+'"])');
  const attempt=()=>tab.evaluate(g=>g===1?JSON.parse(localStorage.getItem('ot-training:eb:1:v1:test20')):
    g===2?ebProgress.read(2).practice:ebProgress.shift().exam,group);
  const draft=()=>tab.evaluate(k=>sessionStorage.getItem(k),key);

  await tab.goto(url+'test');
  await tab.click(start);
  await tab.waitForSelector(pin);
  const initial=await attempt();
  await tab.click(pin);
  await tab.reload();
  await tab.waitForSelector(pin);
  assert.equal(await tab.getAttribute(pin,'aria-pressed'),'true');
  assert.ok(await tab.isDisabled(submit));
  assert.equal(await tab.locator(selected).count(),0);

  // Нулевой индекс — полноценный выбор. Сама пауза не подтверждает его.
  await choose(tab,0);
  assert.match(await tab.textContent('.draft-note'),/не подтверждён/);
  await tab.click(pause);
  await tab.click('a[href="#'+route+'"]');
  for(const reload of [false,true]){
    if(reload)await tab.reload();
    await tab.waitForSelector(pin);
    assert.equal(await tab.inputValue(selected),'0');
    assert.equal(await tab.getAttribute(pin,'aria-pressed'),'true');
    assert.ok(await tab.isEnabled(submit));
    assert.match(await tab.textContent('.draft-note[role=status]'),/Черновик восстановлен/);
    assert.equal(await tab.evaluate(()=>document.activeElement.tagName),'H1');
    assert.deepEqual(await attempt(),initial);
  }
  await tab.click(submit);
  await tab.waitForSelector('.quiz progress[value="1"],.quiz3 progress[value="1"]');
  assert.deepEqual((await attempt()).answers,[0]);
  assert.deepEqual((await attempt()).marked,[0]);
  assert.equal(await draft(),null);
  assert.equal(await tab.locator(selected).count(),0);

  // Во второй вкладке нет чужого выбора. Подтверждение в ней убирает устаревший черновик.
  await choose(tab,0);
  assert.ok(await draft());
  const other=await context.newPage();
  await other.goto(url+route);
  await other.waitForSelector(pin);
  assert.equal(await other.locator(selected).count(),0);
  await choose(other,1);
  await other.click(submit);
  await tab.waitForFunction(k=>sessionStorage.getItem(k)===null,key);
  assert.deepEqual((await attempt()).answers,[0,1]);
  await other.close();
  await tab.close();
}

async function run(){
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true});
  try{
    const context=await browser.newContext({viewport:{width:320,height:680},reducedMotion:'reduce',serviceWorkers:'block'});
    const errors=[];
    context.setDefaultTimeout(7500);
    context.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
    await context.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url());
      const file=path.resolve(root,decodeURIComponent(url.pathname.slice(1)));
      if(req.method()==='GET'&&url.origin+'/'===base&&file.startsWith(root+path.sep))return route.fulfill({path:file});
      errors.push(req.method()+' '+url.origin);
      return route.abort();
    });
    await check(context,1,'el-group-1.html','[data-cmd=start]');
    await check(context,2,'el-group-2-materials.html','[data-action=practice]');
    await check(context,3,'el-group-3.html','[data-act=core]');
    assert.deepEqual(errors,[]);
    console.log('Черновики I–III групп, пауза, перезагрузка, подтверждение и две вкладки — OK');
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
