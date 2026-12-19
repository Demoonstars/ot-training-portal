// Запуск с установленным Playwright и Chromium — node tests/training-browser.cjs
// Браузер читает файлы репозитория без доступа к внешним ресурсам.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const base='http://localhost/';
const course=base+'el-group-2-materials.html';
const key='ot-training:eb:v1:2:pdf';

async function advance(tab,from,to){
  for(let n=from;n<to;n++){
    await tab.waitForFunction(i=>document.querySelector('.quiz')&&
      document.querySelector('.reading .split b').textContent==='Вопрос '+(i+1)+' из 50',n);
    await tab.evaluate(()=>{
      document.querySelector('.quiz input').click();
      document.querySelector('.quiz button[type=submit]').click();
    });
  }
  await tab.waitForFunction(([k,i])=>JSON.parse(localStorage.getItem(k)).practice.answers.length===i,[key,to]);
}

async function run(){
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const blocked=[];
    await context.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url());
      const file=path.resolve(root,decodeURIComponent(url.pathname.slice(1)));
      if(req.method()!=='GET'||url.origin+'/'!==base||!file.startsWith(root+path.sep)){
        blocked.push(req.method()+' '+url.origin);
        return route.abort();
      }
      return route.fulfill({path:file});
    });
    const first=await context.newPage(),second=await context.newPage();
    await first.goto(course);
    for(const [text,lesson] of [['меня шибануло током',5],['шаговое напрежение',43]]){
      await first.fill('#find',text);
      await first.waitForSelector('.suggest a:first-of-type[href="#lesson-'+lesson+'"]');
    }
    await first.goto(course+'#lesson-5');
    await first.click('[data-action=done]');
    await first.waitForURL(/lesson-6/);
    await first.goto(course+'#materials');
    await first.waitForSelector('.recall');
    const days=await first.evaluate(k=>(JSON.parse(localStorage.getItem(k)).reviewAt-Date.now())/86400000,key);
    assert.ok(days>6.99&&days<=7);
    await first.click('.recall');
    await first.waitForSelector('[data-case="9"]');
    assert.equal(await first.locator('.exercise').count(),2);
    await first.goto(course+'#test');
    await first.click('[data-action=practice]');
    await advance(first,0,3);
    await second.goto(course+'#training');
    await advance(second,3,5);
    await first.waitForSelector('.conflict');
    await first.click('[data-action=sync]');
    await advance(first,5,6);
    await second.goto(course+'#lesson-2');
    await second.click('[data-action=star]');
    await second.waitForSelector('[data-action=star]:has-text("В закладках")');
    await first.reload();
    await first.waitForSelector('.quiz');
    const saved=await first.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.equal(saved.practice.answers.length,6);
    assert.ok(saved.saved.includes(1)&&saved.done.includes(4));
    assert.deepEqual(blocked,[]);
    console.log('Поиск, повторение, две вкладки, закладки и отсутствие отправки проверены');
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
