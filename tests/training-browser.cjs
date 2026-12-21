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
    await tab.evaluate(answer=>{
      document.querySelector('.quiz input[value="'+answer+'"]').click();
      document.querySelector('.quiz button[type=submit]').click();
    },n<3?1:0);
  }
  await tab.waitForFunction(([k,i])=>JSON.parse(localStorage.getItem(k)).practice.answers.length===i,[key,to]);
}

async function winter(tab){
  await tab.bringToFront();
  await tab.emulateMedia({reducedMotion:'no-preference'});
  await tab.waitForSelector('.let-snow');
  for(const width of [320,390,768,1440]){
    await tab.setViewportSize({width,height:844});
    const plate=await tab.locator('.plate').boundingBox();
    const snow=await tab.locator('.drift').boundingBox();
    assert.ok(Math.abs((snow.x-plate.x)/plate.width-944/1540)<.001);
    assert.ok(Math.abs((snow.y-plate.y)/plate.height-28/550)<.001);
    assert.ok(Math.abs(snow.width/snow.height-416/364)<.002);
  }
  await tab.setViewportSize({width:390,height:844});
  await tab.click('.let-snow');
  await tab.click('.let-snow');
  assert.equal(await tab.locator('.drift.fall').count(),1);
  // Считаем пиксели именно слоя снега. Допуск в два пикселя на сглаживание.
  await tab.waitForFunction(()=>{
    const c=document.querySelector('.drift');
    const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let visible=0;
    for(let i=3;i<rgba.length;i+=4){
      if(rgba[i]<10)continue;
      const n=(i-3)/4,x=(n%c.width+.5)*416/c.width-208,y=(Math.floor(n/c.width)+.5)*364/c.height-208;
      if(x*x+y*y>199*199||y>143)throw Error('Снег за пределами стекла');
      if(y<55)visible++;
    }
    return visible>25;
  });
  await tab.emulateMedia({reducedMotion:'reduce'});
  await tab.waitForSelector('.sky canvas',{state:'detached'});
  assert.equal(await tab.locator('.let-snow:visible').count(),0);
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
    await first.goto(base+'course-electrical-safety.html');
    await first.click('.group-two .enter');
    await first.waitForSelector('.rail');
    assert.equal(first.url(),course);
    const season=first.locator('.season');
    if(await season.getAttribute('aria-pressed')==='false')await season.click();
    assert.equal(await first.locator('.let-snow:visible').count(),0);
    await winter(first);
    await first.click('.rail a:first-child');
    await first.click('.outline summary');
    await first.click('.outline button:first-of-type');
    await first.click('.type-control');
    await first.reload();
    await first.waitForSelector('.type-control[aria-pressed=true]');
    await first.click('.type-control');
    await first.goto(course);
    for(const [text,lesson] of [['меня шибануло током',5],['шаговое напрежение',43],['первая помошь',7],['кабельные линии',39]]){
      await first.fill('#find',text);
      await first.waitForSelector('.suggest a:first-of-type[href="#lesson-'+lesson+'"]');
    }
    await first.fill('#find','абвгдж');
    await first.waitForSelector('#list p:has-text("Подходящих тем нет")');
    await first.goto(course+'#lesson-5');
    for(let i=1;i<=5;i++){
      const step=first.getByRole('link',{name:new RegExp('^Шаг '+i+'[.]')});
      assert.equal(await step.textContent(),String(i));
      await step.focus();
      assert.equal(await step.evaluate(el=>document.activeElement===el),true);
    }
    await first.click('[data-action=done]');
    await first.waitForURL(/lesson-6/);
    await first.goto(course+'#materials');
    await first.waitForSelector('.recall');
    const days=await first.evaluate(k=>(JSON.parse(localStorage.getItem(k)).reviewAt-Date.now())/86400000,key);
    assert.ok(days>6.99&&days<=7);
    await first.click('.recall');
    await first.waitForSelector('[data-case="9"]');
    assert.equal(await first.locator('.exercise').count(),2);
    const choose=(id,n)=>first.click('[data-case="'+id+'"] [data-scenario="'+n+'"]');
    await choose(8,0);await choose(9,1);
    assert.ok(await first.evaluate(k=>JSON.parse(localStorage.getItem(k)).reviewAt>Date.now(),key));
    await first.clock.setFixedTime(new Date(Date.now()+8*86400000));
    await first.goto(course+'#materials');
    await first.click('.recall:has-text("Пора повторить")');
    await choose(8,1);await choose(9,1);
    await first.waitForSelector('#weekly:has-text("1 из 2")');
    await choose(8,0);
    await first.waitForSelector('#weekly:has-text("Повторение пройдено")');
    await first.reload();
    await first.waitForSelector('#weekly:has-text("Повторение пройдено")');
    await first.goto(course+'#materials');
    await first.waitForSelector('.recall:has-text("Повторение пройдено")');
    assert.equal(await first.locator('.recall:has-text("Пора повторить")').count(),0);
    const repeat=await first.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.ok(repeat.reviewDone&&!repeat.reviewAt);
    await first.goto(course+'#test');
    await first.click('[data-action=practice]');
    await advance(first,0,3);
    await first.click('.pause');
    await first.click('[href="#training"]');
    await first.waitForSelector('.quiz-track progress[value="3"][max="50"]');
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
    await first.emulateMedia({reducedMotion:'no-preference'});
    await advance(first,6,50);
    await first.waitForSelector('.pass h1:has-text("47 из 50")');
    await first.waitForSelector('.replay.playing');
    await first.click('.replay');
    assert.equal(await first.locator('.sparks').count(),0);
    await first.click('.replay');
    await first.waitForSelector('.sparks');
    await first.emulateMedia({reducedMotion:'reduce'});
    await first.waitForSelector('.sparks',{state:'detached'});
    assert.equal(await first.locator('.replay:visible').count(),0);
    await first.reload();
    await first.waitForSelector('.pass h1:has-text("47 из 50")');
    assert.equal(await first.locator('.sparks').count(),0);
    assert.deepEqual(blocked,[]);
    console.log('Поиск, повторение, две вкладки, закладки, повтор салюта и отсутствие отправки проверены');
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
