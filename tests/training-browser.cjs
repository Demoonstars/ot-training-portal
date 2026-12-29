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

// Медленная обложка не оставляет в воздухе огоньки, снег или кнопку встряхивания.
async function pendingArtwork(context){
  const tab=await context.newPage();
  await tab.addInitScript(()=>localStorage.setItem('ot-training:eb:2:winter','1'));
  await tab.emulateMedia({reducedMotion:'no-preference'});
  for(const [url,width,name] of [[course,1440,'globe-1540'],[base+'course-electrical-safety.html',390,'horizon-900'],[course,320,'globe-896']]){
    await tab.setViewportSize({width,height:820});
    const pattern=base+'assets/eb/'+name+'.webp';
    let count=0,release;
    const pending=new Promise(resolve=>{release=resolve;});
    await tab.route(pattern,async request=>{
      count++;
      await pending;
      await request.fallback();
    });
    try{
      const started=tab.waitForRequest(pattern);
      await tab.goto(url,{waitUntil:'domcontentloaded'});
      await started;
      await tab.waitForSelector('.sky');
      await tab.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      assert.equal(await tab.locator('.sky canvas,.let-snow:visible').count(),0);
    }finally{release();}
    await tab.waitForSelector('.plate');
    assert.equal(count,1);
    await tab.unroute(pattern);
  }
  await tab.close();
}

async function winter(tab){
  await tab.bringToFront();
  await tab.emulateMedia({reducedMotion:'no-preference'});
  await tab.waitForSelector('.let-snow');
  for(const width of [320,390,768,1440]){
    await tab.setViewportSize({width,height:844});
    // При смене ширины шрифт и обложка могут поменять размеры между двумя обращениями к браузеру.
    const [plate,snow]=await tab.locator('.plate .drift').evaluate(canvas=>[
      canvas.closest('.plate').getBoundingClientRect().toJSON(),
      canvas.getBoundingClientRect().toJSON()
    ]);
    assert.ok(Math.abs((snow.x-plate.x)/plate.width-944/1540)<.001);
    assert.ok(Math.abs((snow.y-plate.y)/plate.height-28/550)<.001);
    assert.ok(Math.abs(snow.width/snow.height-416/364)<.002);
  }
  await tab.setViewportSize({width:390,height:844});
  const area=await tab.locator('.let-snow').boundingBox();
  await tab.mouse.move(area.x+area.width*.7,area.y+area.height*.5);
  await tab.mouse.down();
  await tab.mouse.move(area.x+area.width*.42,area.y+area.height*.52,{steps:5});
  await tab.mouse.up();
  assert.equal(await tab.locator('.drift.fall').count(),1);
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

async function lightWinter(context){
  const tab=await context.newPage();
  const errors=[];
  tab.on('pageerror',e=>errors.push(e.message));
  await tab.addInitScript(()=>{
    Object.defineProperty(navigator,'hardwareConcurrency',{value:2});
    Object.defineProperty(navigator,'connection',{value:{saveData:true}});
  });
  await tab.emulateMedia({reducedMotion:'no-preference'});
  await tab.goto(course);
  const season=tab.locator('.season'),motion=tab.locator('.motion-key');
  if(await season.getAttribute('aria-pressed')==='false')await season.click();
  const paused=()=>tab.waitForSelector('html.light-device.save-data .motion-key[aria-pressed=false]');
  const playing=()=>tab.waitForSelector('.motion-key[aria-pressed=true]');
  async function staticCover(){
    await tab.waitForSelector('.sky canvas, .sky .motion-key',{state:'detached'});
    assert.equal(await tab.locator('.let-snow').isVisible(),false);
  }
  // Экономия трафика отключает автозапуск, но разрешает разовое встряхивание.
  await paused();
  await tab.click('.let-snow');
  await tab.waitForSelector('.drift.fall');
  await paused();
  await motion.click();
  await playing();
  await tab.reload();
  await playing();
  await motion.click();
  await paused();
  await tab.reload();
  await paused();
  // Отключение зимы убирает анимацию, повторное включение сохраняет паузу.
  await season.click();
  await staticCover();
  await season.click();
  await paused();
  await tab.goto(base+'course-electrical-safety.html');
  await paused();
  await motion.click();
  await playing();
  await tab.emulateMedia({reducedMotion:'reduce'});
  await staticCover();
  await tab.emulateMedia({reducedMotion:'no-preference'});
  await playing();
  assert.equal(await motion.count(),1);
  assert.deepEqual(errors,[]);
  await tab.close();
}

async function station(tab){
  const step=i=>tab.locator('[data-step-order="'+i+'"]');
  await tab.click('.lab-jump');
  await tab.waitForSelector('#poteuStepsList');
  // Текст и светлая поверхность раньше оказывались почти белыми одновременно.
  const readable=await step(1).locator('span:first-of-type').evaluate(el=>{
    const fg=getComputedStyle(el).color.match(/\d+/g).slice(0,3).map(Number);
    const bg=getComputedStyle(el.closest('button')).backgroundImage.match(/rgb\(\d+, \d+, \d+\)/g);
    const luminance=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      .reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0)+.05;
    return bg?.every(c=>luminance(c.match(/\d+/g).map(Number))/luminance(fg)>=4.5);
  });
  assert.equal(readable,true);
  await step(4).click();
  assert.equal(await tab.locator('.step-wrong').count(),1);
  assert.equal(await tab.textContent('#poteuProgressCounter'),'0 / 6');
  for(let i=1;i<=6;i++){
    await step(i).click();
    assert.equal(await tab.locator('.step-done').count(),i);
    assert.equal(await tab.locator('.step-meter .on').count(),i);
  }
  assert.equal(await tab.locator('.status-ok').count(),1);
  assert.equal(await tab.locator('.step-wrong').count(),0);
  await tab.click('#poteuRepeat');
  assert.equal(await tab.locator('.step-done').count(),0);
  await step(1).click();await tab.click('#poteuResetBtn');
  assert.equal(await tab.textContent('#poteuProgressCounter'),'0 / 6');
  for(const [id,pair] of [['v1',['0,6 м','1,0 м']],['v110',['1,0 м','1,5 м']],['v220',['2,0 м','2,5 м']],['step',['8 м','4 м']]]){
    await tab.click('[data-volt="'+id+'"]');
    assert.deepEqual(await tab.locator('.volt-metrics strong').allTextContents(),pair);
    assert.equal(await tab.locator('.volt-tab-btn[aria-pressed=true]').count(),1);
  }
}

async function cable(tab){
  await tab.click('.cable-link');
  await tab.waitForSelector('.cable canvas');
  const range=tab.locator('#depth');
  await range.press('Home');
  await tab.waitForSelector('.cable output:has-text("0%")');
  await range.press('End');
  await tab.waitForSelector('.cable output:has-text("100%")');
  await tab.click('.cable-mode');
  await tab.click('.cable-quiz');
  await tab.click('.cable-pin[data-layer="0"]');
  assert.match(await tab.textContent('.cable-feedback'),/Попробуйте/);
  for(const i of [1,2,0]){
    await tab.click('.cable-list [data-layer="'+i+'"]');
    assert.match(await tab.textContent('.cable-feedback'),/Верно|Готово/);
    await tab.click('.cable-quiz');
  }
  assert.equal(await tab.evaluate(k=>JSON.parse(localStorage.getItem(k)).practice??null,key),null);
  await tab.click('.back-groups');
  await tab.waitForURL(/#choose-group$/);
  await tab.click('.group-two .enter');
  await tab.waitForSelector('.rail');
}

async function referenceBook(tab){
  await tab.setViewportSize({width:320,height:800});
  await tab.click('.shortcuts a[href="#guide"]');
  await tab.waitForSelector('#guide-search');
  assert.equal(await tab.locator('.guide-list .row').count(),151);
  await tab.fill('#guide-search','№ 811');
  await tab.waitForSelector('.guide-list [data-ref="№ 811"] .row');
  await tab.fill('#guide-search','№ 8');
  assert.equal(await tab.locator('.guide-list .row').count(),1);
  await tab.click('.guide-list [href="#note-8"]');
  await tab.waitForSelector('.study .lesson-head h1');
  assert.equal(await tab.locator('.study .solution').isVisible(),false);
  await tab.click('.study-key summary');
  await tab.waitForSelector('.study .solution');
  await tab.click('.study .try-first');
  await tab.click('[data-single="0"]');
  await tab.waitForSelector('.instant .solution');
  await tab.click('a[href="#note-8"]');
  await tab.locator('a[href="#guide"]').first().click();
  assert.equal(await tab.inputValue('#guide-search'),'№ 8');
  await tab.waitForSelector('.guide-list [href="#note-8"]:focus');
  await tab.fill('#guide-search','абвгдж');
  await tab.waitForSelector('.guide-list .empty');
  await tab.click('.guide-tools button');
  assert.equal(await tab.locator('.guide-list .row').count(),151);
  await tab.goto(course+'#lesson-16');
  await tab.waitForSelector('.lesson-head .seal svg');
  await tab.evaluate(()=>scrollTo(0,document.body.scrollHeight));
  await tab.click('.outline-key');
  await tab.waitForSelector('.outline[open] summary:focus');
  await tab.click('.outline button:first-of-type');
  assert.equal(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await tab.goto(course);
  await tab.waitForSelector('.rail');
  assert.equal(await tab.locator('.outline-key').isVisible(),false);
  await tab.setViewportSize({width:390,height:844});
}

// Раньше врезка в первом уроке при прокрутке накладывалась на следующие абзацы.
async function lessonFlow(tab){
  const original=tab.viewportSize();
  await tab.waitForSelector('.lesson>.margin-rule');
  await tab.evaluate(()=>document.fonts.ready);
  for(const width of [320,800,801,890,1059,1060,1440]){
    await tab.setViewportSize({width,height:790});
    const result=await tab.evaluate(()=>{
      const rule=document.querySelector('.lesson>.margin-rule');
      const target=document.querySelector('.lesson>.case');
      const box=el=>el.getBoundingClientRect();
      scrollTo({top:0,behavior:'instant'});
      const initial=box(rule).top;
      target.scrollIntoView({block:'start',behavior:'instant'});
      const moved=Math.abs(box(rule).top+scrollY-initial);
      const clear=box(rule).bottom<=0&&box(target).top>=box(document.querySelector('.trail')).bottom;
      scrollTo({top:0,behavior:'instant'});
      return {moved,clear,overflow:document.documentElement.scrollWidth>innerWidth};
    });
    assert.ok(result.moved<1&&result.clear&&!result.overflow,
      'Прокрутка урока при ширине '+width+' px: '+JSON.stringify(result));
  }
  await tab.setViewportSize(original);
}

async function basicCourse(context){
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const path=base+'el-group-1.html';
  await page.setViewportSize({width:320,height:820});
  await page.goto(base+'course-electrical-safety.html#choose-group');
  await page.click('.group-one .enter');
  await page.waitForSelector('.basic-path');
  assert.equal(await page.locator('.globe,.let-snow').count(),0);
  const lamp=page.locator('.lamp-switch');
  const initial=await lamp.getAttribute('aria-pressed');
  await lamp.click();
  await page.reload();
  assert.equal(await lamp.getAttribute('aria-pressed'),String(initial==='false'));
  await lamp.click();
  await page.click('.inspect');
  await page.click('.desk-detail');
  await page.waitForSelector('.magnified[open]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.magnified',{state:'hidden'});
  await page.click('.desk-pin-0');
  for(let n=0;n<4;n++){
    await page.click('.desk-choices [data-choice-id="0"]');
    await page.waitForSelector('.desk-ok');
    if(n===3)assert.match(await page.textContent('.desk-end'),/4 из 4/);
    await page.click('.desk-next');
  }
  await page.waitForSelector('.desk-choices');
  await page.goto(path+'#lesson-4');
  await page.click('.load-board label:nth-child(1)');
  await page.click('.load-board label:nth-child(2)');
  assert.match(await page.innerText('.overload output'),/300/);
  await page.click('.challenge [data-choice="1"]');
  await page.waitForSelector('.why:not([hidden]) .solution');
  await page.click('[data-cmd=done]');
  await page.waitForURL(/lesson-5$/);
  await page.goto(path+'#guide');
  assert.equal(await page.locator('.guide-list .concept').count(),96);
  // Каждый разбор открывает нужное правило и возвращает фокус на исходный вопрос.
  await page.evaluate(async()=>{
    const move=link=>new Promise(resolve=>{
      window.addEventListener('hashchange',resolve,{once:true});
      link.click();
    });
    const ids=Array.from(document.querySelectorAll('.guide-list .concept'),e=>e.dataset.question);
    for(const id of ids){
      const item=()=>document.querySelector('.guide-list [data-question="'+id+'"]');
      const anchor=item().querySelector('.to-rule');
      const label=anchor.textContent;
      await move(anchor);
      const h=document.querySelector('.from-question');
      if(!h||!label.includes(h.textContent)||h!==document.activeElement)throw Error('Переход к правилу '+id);
      await move(document.querySelector('.return-link .back-review'));
      if(!item().open||document.activeElement!==item().querySelector('summary'))throw Error('Возврат к вопросу '+id);
    }
  });
  for(const term of ['меня шибануло током','шаговое напрежение','№ 96']){
    await page.fill('#guide-search',term);
    await page.waitForSelector('.guide-list .concept');
  }
  await page.fill('#guide-search','удлинител');
  await page.waitForSelector('.guide-list .concept');
    await page.goto(path+'#lesson-6');
    await page.click('[data-gap="wide"]');
    await page.waitForSelector('.soil.apart');
    await page.click('[data-gap="near"]');
    assert.equal(await page.locator('.soil.apart').count(),0);
    await page.goto(path+'#memo');
    assert.match(await page.getAttribute('a[download]','href'),/Электробезопасность\.pdf/);
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('.only-print:visible').count(),8);
    await page.emulateMedia({media:'screen'});
    await page.goto(path+'#oral');
  assert.equal(await page.locator('.oral-item').count(),8);
  await page.click('.oral-item [data-rating="again"]');
  await page.click('[data-cmd=filter]');
  assert.equal(await page.locator('.oral-item:visible').count(),1);
  await page.click('.back-groups');
  await page.click('.group-one .exam-link');
  await page.waitForURL(path+'#test');
  const another=await context.newPage();
  for(const misses of [4,3]){
    await page.goto(path+'#test');
    await page.click('[data-cmd=start]');
    for(let i=0;i<20;i++){
      await page.waitForFunction(n=>document.querySelector('.quiz-count b')?.textContent==='Вопрос '+n+' из 20',i+1);
      if(!i&&misses===4){
        await another.goto(path+'#training');
        await another.waitForSelector('.quiz');
      }
      if(i===2&&misses===4){
        const prompt=await page.textContent('#prompt');
        await page.click('.pause');
        await page.reload();
        await page.click('[href="#training"]');
        assert.equal(await page.textContent('#prompt'),prompt);
      }
      await page.evaluate(v=>{
        document.querySelector('.quiz input[value="'+v+'"]').click();
        document.querySelector('.quiz button[type=submit]').click();
      },i<misses?1:0);
      if(!i&&misses===4){
        await another.waitForSelector('[data-cmd=sync]');
        await another.click('[data-cmd=sync]');
        await another.waitForSelector('.quiz-count b:has-text("Вопрос 2 из 20")');
        await another.close();
      }
    }
    await page.waitForSelector(misses===3?'.pass':'.repeat');
    assert.equal(await page.locator('.incorrect').count(),misses);
    assert.match(await page.textContent('.outcome h1'),misses===3?/17 из 20/:/16 из 20/);
    const file=page.waitForEvent('download');
    await page.click('[data-cmd=export]');
    const bytes=await require('node:fs/promises').readFile(await (await file).path(),'utf8');
    assert.match(bytes,/Анонимная самопроверка/);
    assert.equal(bytes.split('\r\n').length,24);
    await page.click('.incorrect .to-rule');
    await page.waitForSelector('.from-question:focus');
    await page.click('.return-link .back-review');
    await page.waitForSelector('.incorrect[open] > summary:focus');
    await page.click('[data-cmd=repeat]');
    await page.click('button[data-choice="0"]');
    await page.waitForSelector('.why:not([hidden])');
    await page.reload();
    await page.waitForSelector('.result');
    assert.equal(await page.locator('.incorrect').count(),misses);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert.deepEqual(errors,[]);
  await page.close();
}

// Входы с карточек и повтор в анонимном режиме. Все запросы обслуживает локальный маршрут.
async function studyRoutes(context){
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:320,height:740});
  await page.goto(base+'el-group-1.html#oral');
  await page.click('.rehearse-link');
  await page.click('.rehearsal [data-cmd=reveal]');
  const prompt=await page.textContent('.rehearse-prompt');
  await page.click('.rehearse-key [data-cmd=again]');
  assert.notEqual(await page.textContent('.rehearse-prompt'),prompt);
  await page.goto(course+'#plan-1');
  for(let n=1;n<=4;n++){
    await page.click('.workshop-choices a[href="#plan-'+n+'"]');
    await page.waitForSelector('.workshop-choices [href="#plan-'+n+'"][aria-current]');
    assert.equal(await page.locator('.workshop-tasks a[href^="#lesson-"]').count(),4);
    await page.click('.workshop-tasks a[href^="#lesson-"]');
    await page.click('.tools [href="#plan-'+n+'"]');
    await page.click('.workshop-go');
    await page.click('[data-pick="0"]');
    await page.waitForSelector('.instant:not([hidden])');
    await page.click('.coach [href="#plan-'+n+'"]');
  }
  await page.goto(course+'#lesson-43');
  await page.click('.tools [href="#topics-43"]');
  await page.waitForSelector('#list a[href="#lesson-43"]:focus');

  await page.goto(base+'el-group-3.html#test');
  await page.click('[data-act=mixed]');
  for(let i=0;i<50;i++){
    await page.waitForFunction(n=>document.querySelector('.counter3')?.textContent.startsWith(n+' из 50'),i+1);
    await page.evaluate(n=>{
      if(n===0||n===49)document.querySelector('.study-pin').click();
      document.querySelector('.variant3 input[value="'+(n<3?1:0)+'"]').click();
      document.querySelector('[data-act=answer]').click();
    },i);
  }
  await page.waitForSelector('.score3.pass3');
  await page.reload();
  await page.click('.study-list summary');
  assert.equal(await page.locator('.study-list button').count(),2);
  await page.click('[data-marked="49"]');
  await page.click('.scope3[open] .card3[open] .study-back');
  await page.waitForSelector('[data-marked="49"]:focus');
  const attempt=()=>page.evaluate(()=>JSON.stringify(ebProgress.shift().exam));
  const before=await attempt();
  const links=await page.locator('.focus-list3 a').evaluateAll(nodes=>nodes.map(a=>a.hash));
  assert.ok(links.length>0&&links.length<=4);
  assert.equal(new Set(links).size,links.length);
  await page.click('.focus3 .gold3');
  for(const hash of links){
    await page.waitForURL(u=>u.hash===hash);
    await page.click('.quick3 [data-answer="true"]');
    await page.waitForSelector('.resolved3');
    await page.click('.finish3 .gold3');
  }
  await page.waitForSelector('.score3.pass3');
  assert.equal(await attempt(),before);
  assert.deepEqual(errors,[]);
  await page.close();
}

// С компьютера можно начать любой курс без прокрутки. На телефоне та же
// навигация доступна с клавиатуры и не закрывает начало карточки.
async function navigation(context){
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>localStorage.setItem('ot-training:eb:2:winter','0'));
  await page.setViewportSize({width:1366,height:768});
  await page.goto(base+'course-electrical-safety.html');
  await page.evaluate(()=>document.fonts.ready);
  const buttons=page.locator('.program .entry a');
  assert.equal(await buttons.count(),6);
  assert.ok(await buttons.evaluateAll(links=>links.every(a=>a.getBoundingClientRect().bottom<=innerHeight)));
  await page.setViewportSize({width:390,height:844});
  for(const n of [3,2,1]){
    await page.click('.group-jump [href="#group-'+n+'"]');
    await page.waitForSelector('.group-jump [href="#group-'+n+'"][aria-current=location]');
    await page.waitForFunction(n=>{
      const card=document.querySelector('#group-'+n).getBoundingClientRect();
      const bar=document.querySelector('.group-jump').getBoundingClientRect();
      return card.top>=bar.bottom-1&&card.top<bar.bottom+24;
    },n);
  }
  for(const [file,count,lesson] of [['el-group-1.html',8,6],['el-group-2-materials.html',43,43],['el-group-3.html',20,6]]){
    await page.goto(base+file+'#test');
    const field=page.locator('.lesson-finder input'),rows=page.locator('.finder-list a');
    for(const width of [320,390,768,1280]){
      await page.setViewportSize({width,height:760});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(count===43)assert.ok(await page.locator('.modes .format b').evaluateAll(headings=>
        headings.length===2&&headings.every(b=>b.parentElement.getBoundingClientRect().width>100&&b.getBoundingClientRect().height<70)));
      await page.click('.find-lesson');
      await page.waitForSelector('.lesson-finder input:focus');
      assert.equal(await rows.count(),count);
      assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.lesson-finder,.finder-list')].every(e=>e.scrollWidth<=e.clientWidth)));
      await page.keyboard.press('Escape');
      await page.waitForSelector('.find-lesson:focus');
    }
    await page.keyboard.press('Control+k');
    await field.fill('шаговое напрежение');
    assert.equal(await rows.first().getAttribute('href'),'#lesson-'+lesson);
    await field.fill('абвгдж');
    await page.click('.finder-list button');
    await page.click('.finder-tools button');
    assert.equal(await page.locator('.finder-list .is-read').count(),0);
    await page.click('.finder-tools button');
    await field.fill('№ '+count);
    assert.equal(await rows.count(),1);
    await field.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForURL(base+file+'#lesson-'+count);
    await page.waitForSelector('#view h1:focus');
    assert.equal(await page.locator('dialog[open]').count(),0);
  }
  assert.deepEqual(errors,[]);
  await page.close();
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
    await pendingArtwork(context);
    const first=await context.newPage(),second=await context.newPage();
    await first.goto(base+'course-electrical-safety.html');
    await first.bringToFront();
    await first.click('#mobSearchBtn');
    await first.waitForSelector('#searchModal.open #searchModalInput');
    await first.waitForFunction(()=>document.activeElement?.id==='searchModalInput');
    for(const [phrase,href] of [['меня шибануло током','#first-aid'],['шаговое напрежение','#lesson-6'],['есть код','el-group-1-record.html']]){
      await first.fill('#searchModalInput',phrase);
      assert.ok((await first.locator('#searchResultsList a').first().getAttribute('href')).endsWith(href));
    }
    await first.keyboard.press('Escape');
    await station(first);
    await first.click('.group-two .enter');
    await first.waitForSelector('.rail');
    assert.equal(first.url(),course);
    const season=first.locator('.season');
    if(await season.getAttribute('aria-pressed')==='false')await season.click();
    assert.equal(await first.locator('.let-snow:visible').count(),0);
    await winter(first);
    await cable(first);
    await referenceBook(first);
    await first.click('.rail a:first-child');
    await lessonFlow(first);
    await first.click('.outline-key');
    await first.waitForSelector('.outline[open] summary:focus');
    await first.click('.outline button:first-of-type');
    await first.click('.type-control');
    await first.reload();
    await first.waitForSelector('.type-control[aria-pressed=true]');
    await lessonFlow(first);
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
    await first.click('.quiz .study-pin');
    assert.ok(await first.isDisabled('.quiz button[type=submit]'));
    await advance(first,0,3);
    await first.click('.pause');
    await first.click('[href="#training"]');
    await first.waitForSelector('.quiz-track progress[value="3"][max="50"]');
    const question=await first.locator('.quiz').innerText();
    await first.click('.back-groups');
    await first.click('.group-two .exam-link');
    await first.click('[href="#training"]');
    await first.waitForSelector('.quiz-track progress[value="3"]');
    assert.equal(await first.locator('.quiz').innerText(),question);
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
    assert.equal(await first.locator('.incorrect .answer-state').count(),3);
    assert.equal(await first.locator('.correct .answer-state').count(),47);
    assert.equal(await first.locator('.study-list [data-marked="0"]').count(),1);
    await first.waitForSelector('.replay.playing');
    await first.locator('.replay').hover();
    await first.waitForSelector('.medallion.moving');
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
    const mistake=first.locator('.incorrect[data-reviewed]').first();
    const reviewed=await mistake.getAttribute('data-reviewed');
    await mistake.locator('a[href^="#note-"]').click();
    await first.click('.back-review');
    await first.waitForSelector('[data-reviewed="'+reviewed+'"][open]>summary:focus');
    await lightWinter(context);
    await basicCourse(context);
    await studyRoutes(context);
    await navigation(context);
    assert.deepEqual(blocked,[]);
    console.log('I–III группы, практикум, устная репетиция, маршруты, разборы, флажки, повтор, две вкладки, закладки, шар, салют, облегчённая зима и отсутствие отправки проверены');
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
