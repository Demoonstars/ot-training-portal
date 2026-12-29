// Именной сценарий без сети. Страницы берутся из репозитория, хранилище заменено функцией в памяти.
// Установите Playwright и запустите node tests/record-browser.cjs.
'use strict';
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {service}=require('../server/eb1/service.cjs');
const bank=require('../server/eb1/build.cjs');
const root=path.resolve(__dirname,'..');
const base='https://demoonstars.github.io/ot-training-portal/';
const endpoint='https://registry.invalid/test';
const code='b'.repeat(32);
const fake={name:'Учебный Пример',job:'Оператор',company:'Учебная организация'};

async function run(){
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:320,height:780},reducedMotion:'reduce',serviceWorkers:'block',offline:true});
    const tab=await ctx.newPage(),errors=[],calls=[],writes=[];
    tab.setDefaultTimeout(7500);
    tab.on('pageerror',e=>errors.push(e.message));
    const handle=service({codes:[createHash('sha256').update(code).digest('hex')],sign:'test',
      operator:'Учебный оператор',contact:'Адрес примера',expires:Date.now()+3600000,batch:'qa',bucket:'example'},bank,
      async (url,{body})=>{writes.push({url,body});return {status:writes.length===1?503:200};});
    await ctx.route('**/*',async route=>{
      const req=route.request(),url=req.url();
      if(url===endpoint && ['OPTIONS','POST'].includes(req.method())){
        const body=req.postData()||'';
        if(req.method()==='POST')calls.push(JSON.parse(body));
        const res=await handle({httpMethod:req.method(),headers:req.headers(),body},{token:{access_token:'test'}});
        return route.fulfill({status:res.statusCode,headers:res.headers,body:res.body});
      }
      if(req.method()==='GET'&&url.startsWith(base)){
        const file=path.resolve(root,decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]));
        if(file===path.join(root,'el-group-1-record.html'))return route.fulfill({path:path.join(__dirname,'fixtures/eb-record-offline.html')});
        if(file.startsWith(root+path.sep))return route.fulfill({path:file});
      }
      errors.push('Непредусмотренный запрос');
      return route.abort();
    });
    const check=async()=>{
      assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Горизонтальная прокрутка');
      const saved=await tab.evaluate(()=>JSON.stringify([localStorage,sessionStorage,location.href]));
      for(const value of [code,...Object.values(fake)])assert.ok(!saved.includes(value));
    };
    const submit=()=>tab.click('form [type=submit]');
    await tab.goto(base+'course-electrical-safety.html');
    assert.equal(await tab.locator('.group-one .with-code').getAttribute('href'),'el-group-1-record.html');
    await tab.click('.group-one .exam-link');
    await tab.waitForSelector('.test-options .named a');
    assert.match(await tab.textContent('.test-option.private button'),/без ФИО/);
    await tab.click('.test-option.named a');
    await tab.waitForSelector('#invite');
    assert.equal(await tab.locator('.locked-profile input:disabled').count(),3);
    assert.equal(await tab.locator('input[type=date]').count(),0);
    await check();
    await tab.click('#journal-policy summary');
    await tab.waitForSelector('#journal-policy .terms');
    assert.doesNotMatch(await tab.textContent('#journal-policy'),/Адрес примера/);
    await tab.click('#journal-policy summary');
    assert.equal(calls.length,0);
    await tab.fill('#invite','короткий');
    await submit();
    await tab.waitForSelector('[role=alert]:visible');
    assert.equal(calls.length,0);
    for(const mistakes of [3,4]){
      if(mistakes===4){
        await tab.setViewportSize({width:1280,height:840});
        await tab.click('header .season');
      }
      await tab.fill('#invite',code);
      await submit();
      await tab.waitForSelector('#candidate:enabled');
      assert.equal(await tab.locator('.identity input:required').count(),4);
      assert.equal(await tab.locator('input[type=date]').count(),0);
      assert.deepEqual(Object.keys(calls.at(-1)).sort(),['action','code']);
      await tab.click('.policy summary');
      await tab.waitForSelector('.terms');
      await check();
      await tab.click('.policy summary');
      await tab.fill('#candidate',fake.name);
      await tab.fill('#company',fake.company);
      await tab.fill('#job',fake.job);
      await submit();
      assert.equal(calls.at(-1).action,'policy');
      await tab.check('#agree');
      await submit();
      await tab.waitForSelector('#prompt');
      assert.deepEqual(Object.keys(calls.at(-1)).sort(),['accept','action','code','policy']);
      for(let i=0;i<20;i++){
        const title=await tab.textContent('#prompt');
        const entry=bank.find(e=>e.ask===title);
        assert.ok(entry);
        const pos=(await tab.locator('.quiz label span').allTextContents()).indexOf(entry.options[i<mistakes?1:0]);
        assert.ok(pos>=0);
        await tab.locator('.quiz label').nth(pos).click();
        await check();
        await submit();
      }
      if(mistakes===3){
        await tab.waitForSelector('[role=alert]:visible');
        assert.equal(await tab.locator('.receipt').count(),0);
        await submit();
      }
      await tab.waitForSelector('.receipt');
      await check();
      assert.ok((await tab.textContent('h1')).startsWith(mistakes===3?'Зачёт · 17':'Не зачтено · 16'));
      assert.equal(await tab.locator('#misses details').count(),mistakes);
      assert.match(writes.at(-1).body.toString(),/Учебный Пример/);
      assert.deepEqual(Object.keys(calls.at(-1)).sort(),['accept','action','answers','code','company','job','name','policy','token']);
      await tab.click('#exit');
      await tab.waitForSelector('#invite');
      assert.equal(await tab.inputValue('#invite'),'');
    }
    assert.equal(writes.length,3);
    assert.equal(writes[0].url,writes[1].url);
    assert.notEqual(writes[1].url,writes[2].url);
    assert.deepEqual(errors,[]);
    console.log('Именной тест без сети. Проверены код, согласие, отсутствие ФИО в браузерных хранилищах, повторная отправка, 17/20 и 16/20.');
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
