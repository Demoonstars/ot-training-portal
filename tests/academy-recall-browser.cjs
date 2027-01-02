'use strict';
// node tests/academy-recall-browser.cjs [full]. Только локальная копия сайта.
// full дополнительно открывает все серии всех уроков и проверяет каждое решение.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const pw=require('playwright');
const channel=process.env.BROWSER_CHANNEL||'msedge',full=process.argv.includes('full');
const base='http://localhost/ot-training-portal/',local=path.resolve(__dirname,'..');
const counts={courses:0,cards:0,lessonSeries:0,layouts:0,keyboard:0,touch:0,reloads:0,replayed:0,
  attempts:0,oldPartial:0,oldComplete:0,unversioned:0};
const problems=[],blocked=[];
let current='Каталог';
async function main(){
  const engine=pw[channel]||pw.chromium;
  const browser=await engine.launch({headless:true,...(engine===pw.chromium&&channel!=='chromium'?{channel}:{})});
  async function localContext(){
    const context=await browser.newContext({locale:'ru-RU',timezoneId:'Europe/Moscow',reducedMotion:'reduce',
      viewport:{width:320,height:780},hasTouch:true,serviceWorkers:'block'});
    context.setDefaultTimeout(6000);
    context.on('page',p=>p.on('pageerror',err=>problems.push(current+' '+String(err))));
    await context.route('**/*',r=>{
      const req=r.request(),url=req.url();
      if(req.method()!=='GET'||!url.startsWith(base)){
        blocked.push(req.method()+' '+new URL(url).origin);
        return r.abort();
      }
      const file=path.resolve(local,decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]));
      if(!file.startsWith(local+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
        problems.push(current+' Недоступный файл '+path.basename(file));
        return r.fulfill({status:404});
      }
      return r.fulfill({path:file});
    });
    if(context.routeWebSocket)await context.routeWebSocket('**/*',socket=>{
      blocked.push('WebSocket');socket.close();
    });
    await context.addInitScript(()=>Object.defineProperty(navigator,'hardwareConcurrency',{value:2}));
    return context;
  }
  try{
    const context=await localContext();
    const page=await context.newPage();
    // В Москве наступает полночь, UTC-дата ещё не меняется.
    const start=Date.parse('2026-01-20T23:59:30+03:00'),today=Date.UTC(2026,0,20)/86400000;
    await page.clock.setFixedTime(new Date(start));
    const find=s=>page.locator(s).first();
    const wait=s=>find(s).waitFor({state:'visible'});
    const go=async(hash,s)=>{
      await page.evaluate(h=>location.hash=h,hash);
      await wait(s);
    };
    const activate=async(s,how='key')=>{
      const el=find(s);
      if(how==='tap'){await el.tap();counts.touch++;}
      else{await el.press(how==='space'?'Space':'Enter');counts.keyboard++;}
    };
    const width=w=>page.setViewportSize({width:w,height:w===320?780:900});
    const reload=async s=>{await page.reload();await wait(s);counts.reloads++;};
    const screen=async(label)=>{
      const layout=await page.evaluate(async()=>{
        await document.fonts.ready;
        const html=document.documentElement;
        const issues=[];
        const selector='.recall,.recall-finish,.recall-link,.recall-clue,.recall p,.recall h1,.recall h2,.recall a,.recall button,.recall-finish button,.recall-finish a,.crumb a';
        for(const el of document.querySelectorAll(selector)){
          const rect=el.getBoundingClientRect();
          if(!rect.width)continue;
          if(rect.left< -1||rect.right>html.clientWidth+1||el.scrollWidth>el.clientWidth+2&&el.clientWidth)
            issues.push(el.tagName+'.'+el.className+' '+el.textContent.trim().slice(0,40));
          if(el.matches('a,button')&&!el.textContent.trim()&&!el.getAttribute('aria-label'))issues.push('без имени');
        }
        if(html.scrollWidth>html.clientWidth+1)issues.push(html.clientWidth+' → '+html.scrollWidth);
        return [html.clientWidth,issues];
      });
      if(layout[1].length)problems.push(current+' '+label+' '+layout[0]+' '+layout[1].join(', '));
      counts.layouts++;
    };
    const card='.recall [data-do=reveal]',end='.recall-finish',home='.recall-link[href="#cards"]';
    const key='sdo:guide:1:';
    const stored=k=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
    const cardKey=entry=>key+current+':recall:1:'+entry.i+':'+entry.k;
    const packs=new Map();
    const attemptKey=()=>packs.get(current).active;
    // У каждого сценария собственный пустой профиль. В него попадают только
    // вымышленные ответы, никаких данных из обычного браузера не читаем.
    async function checkArchives(complete){
      const profile=await localContext();
      try{
        const tab=await profile.newPage();
        await tab.setViewportSize({width:complete?1366:320,height:820});
        await tab.goto(base+'course-ot.html');
        const startButton='[data-do=start]';
        const readRaw=k=>tab.evaluate(k=>localStorage.getItem(k),k);
        for(const [id,{url,version,previous,active,plain}] of packs){
          current=id;
          if(!previous){
            // У восьми других курсов проверяем фактический ключ записи один раз.
            if(complete)continue;
            await tab.goto(url+'#test');await tab.click(startButton);await tab.waitForSelector('.quiz');
            assert.equal(JSON.parse(await readRaw(plain))?.rev,version);
            assert.equal(await readRaw(plain+':'+version),null);
            counts.unversioned++;
            continue;
          }
          assert.notEqual(version,previous);
          const order=Array.from({length:50},(_,n)=>49-n);
          const old=JSON.stringify({start:start-86400000,rev:previous,order,choices:order.map(()=>[2,0,1]),
            answers:order.slice(0,complete?50:7).map((_,n)=>n<4?1+n%2:0),flags:[0,6]});
          const prefix=key+id+':';
          await tab.evaluate(({plain,old,prefix})=>{
            localStorage.setItem(plain,old);
            localStorage.setItem(prefix+'place',JSON.stringify('quiz'));
            localStorage.setItem(prefix+'read:1','true');
            localStorage.setItem(prefix+'star:1','true');
          },{plain,old,prefix});
          const inspectPrevious=async()=>{
            await tab.waitForSelector('.previous summary');
            const title=await tab.textContent('.previous summary');
            assert.ok(title.includes(previous),title);
            await tab.locator('.previous summary').press('Enter');
            await tab.waitForSelector('.previous[open] p');
            const note=await tab.textContent('.previous p');
            assert.match(note,complete?/Прежний результат · 46 из 50/:/незавершённой попытке было ответов · 7 из 50/);
            assert.equal(await tab.locator('.previous a,.previous button').count(),0);
            assert.equal(await readRaw(plain),old,'Изменилась сохранённая попытка прежней редакции');
            for(const mark of ['read:1','star:1'])assert.equal(await readRaw(prefix+mark),'true');
          };
          await tab.goto(url+'#continue');
          await inspectPrevious();
          assert.equal(new URL(tab.url()).hash,'#test');
          assert.equal(await readRaw(active),null);
          assert.equal(await tab.locator('a[href="#run"]').count(),0,'Нельзя продолжить прежнюю редакцию');
          await tab.click(startButton);await tab.waitForSelector('.quiz progress[value="0"]');
          assert.equal(await readRaw(plain),old);
          const first=JSON.parse(await readRaw(active));
          assert.equal(first.rev,version);
          assert.deepEqual(first.answers,[]);
          await tab.locator('.quiz .answer').first().click();
          await tab.click('.quiz [type=submit]');
          await tab.waitForSelector('.quiz progress[value="1"]');
          const updated=await readRaw(active);
          assert.equal(JSON.parse(updated).answers.length,1);
          await tab.reload();counts.reloads++;
          await tab.waitForSelector('.quiz progress[value="1"]');
          await tab.click('.quiz a[href="#test"]');
          await inspectPrevious();
          assert.match(await tab.textContent('.notice b'),/Отвечено · 1 из 50/);
          await tab.click(startButton);await tab.click('[data-do=keep]');
          assert.equal(await readRaw(active),updated,'Отмена заменила текущую попытку');
          await tab.click(startButton);await tab.click('[data-do=replace]');
          await tab.waitForSelector('.quiz progress[value="0"]');
          assert.deepEqual(JSON.parse(await readRaw(active)).answers,[]);
          await tab.click('.quiz a[href="#test"]');await inspectPrevious();
          counts[complete?'oldComplete':'oldPartial']++;
        }
      }finally{await profile.close();}
    }
    async function entryAt(index,max){
      await wait(card);
      return page.evaluate(({index,max})=>{
        const text=s=>document.querySelector(s)?.textContent;
        const progress=document.querySelector('.recall progress'),reveal=document.querySelector('[data-do=reveal]');
        if(progress.value!==index||progress.max!==max||!progress.getAttribute('aria-label'))
          throw Error('Прогресс '+progress.value+'/'+progress.max+' вместо '+index+'/'+max);
        if(!document.querySelector('#solution[hidden]')||text('#solution')||document.querySelector('[data-do=remember]')||
            reveal.getAttribute('aria-expanded')!=='false'||reveal.getAttribute('aria-controls')!=='solution')throw Error('Подсказка открылась заранее');
        const i=studyCases.items.findIndex(item=>item.title===text('.recall h1')&&item.base===text('.recall-base'));
        const k=studyCases.items[i]?.choices.findIndex(([title,change])=>title===text('.recall-clue b')&&change===text('.recall-clue p'));
        if(i<0||!(k>=0))throw Error('Карточка не соответствует материалам урока');
        return {i,k};
      },{index,max});
    }
    async function grade(entry,known,how='key'){
      await activate(card,how);
      await wait('#solution [data-do=remember]');
      await page.evaluate(({i,k})=>{
        const [,,action,why,point,ref]=studyCases.items[i].choices[k];
        const panel=document.querySelector('#solution');
        const [a,b]=panel.querySelectorAll(':scope > p');
        if(a?.textContent!==action||b?.textContent!==why)throw Error('Перепутаны объяснения');
        if(document.activeElement!==panel.querySelector('h2'))throw Error('Нет фокуса на решении');
        const link=panel.querySelector('.refs a');
        if(!link||link.getAttribute('href')!==coursePack.sources[ref][1]||!link.textContent.includes(point)||
           !link.relList.contains('noopener')||!link.relList.contains('noreferrer'))throw Error('Неверная ссылка на норму');
      },entry);
      await screen('решение');
      await activate(known?'[data-do=remember]':'[data-do=forgot]',how==='key'?'space':how);
      counts.cards++;
    }
    async function lessonSeries(i,how,row){
      const size=await page.evaluate(i=>studyCases.items[i].choices.length,i);
      const seen=new Set();
      for(let j=0;j<size;j++){
        const entry=await entryAt(j,size);
        assert.equal(entry.i,i);assert.ok(!seen.has(entry.k),'Повтор внутри урока');seen.add(entry.k);
        await grade(entry,true,how);
        if(row)assert.deepEqual(await stored(cardKey(entry)),row);
      }
      await wait(end);await screen('итог урока');counts.lessonSeries++;
      assert.equal(await find('[data-do=replay]').count(),0);
    }
    await page.goto(base+'course-ot.html');await wait('.subject');
    const courses=await page.evaluate(()=>academyTopics.map(({id})=>id));
    assert.equal(new Set(courses).size,12);
    await activate('#read','tap');await activate('[data-val=large]','tap');await activate('[data-val=airy]','tap');await activate('#close','tap');
    for(const id of courses){
      current=id;
      await width(320);
      await page.goto(base+'course-ot.html');await wait('.subject');
      if(!id.startsWith('ot-'))await page.locator('#all summary').tap();
      const link=page.locator('.subject a.primary,.other a').and(page.locator('a[href*="'+id+'"]'));
      assert.equal(await link.count(),1,id);
      await link.tap();await wait(home);
      const {lessons,version,previous}=await page.evaluate(()=>({
        lessons:coursePack.lessons.length,version:coursePack.version,previous:coursePack.previousVersion
      }));
      assert.equal(await page.evaluate(()=>coursePack.id),id);
      assert.equal(Boolean(previous),['ot-intro','ot-program-a','ot-program-b','ot-ppe'].includes(id));
      const plain=key+id+':attempt',active=previous?plain+':'+version:plain;
      packs.set(id,{url:page.url().split('#')[0],version,previous,active,plain});
      assert.equal(await page.getAttribute('html','data-size'),'large');
      assert.equal(await page.getAttribute('html','data-space'),'airy');
      assert.equal(await stored(attemptKey()),null);
      await screen('обложка');
      await activate(home,'tap');await wait(card);
      assert.equal(new URL(page.url()).hash,'#cards');
      const first=await entryAt(0,3);
      await screen('вопрос');
      assert.equal(await stored(cardKey(first)),null,'Смешались отметки разных курсов');
      await grade(first,false,'tap');
      assert.deepEqual(await stored(cardKey(first)),[0,today]);
      await reload(card);
      assert.deepEqual(await entryAt(0,3),first,'После перезагрузки нужна трудная ситуация');
      await grade(first,false,'tap');
      const seen=new Set([first.i]);
      for(let j=1;j<3;j++){
        const e=await entryAt(j,3);
        assert.ok(!seen.has(e.i),'В начальной серии должны быть разные уроки');seen.add(e.i);
        await grade(e,true,'tap');
        assert.deepEqual(await stored(cardKey(e)),[1,today+1]);
      }
      await wait(end);await screen('нужен повтор');
      assert.equal(await page.getAttribute('.recall-finish .chips a','href'),'#lesson-'+(first.i+1));
      await activate('.crumb a[href="#home"]','tap');await wait(home);
      assert.match(await page.textContent(home),/На повторение\s*·\s*1\b/);
      await page.goBack();await wait(card);assert.deepEqual(await entryAt(0,3),first);
      await page.goForward();await wait(home);
      await activate(home,'tap');
      for(let j=0;j<3;j++){
        const e=await entryAt(j,3);if(!j)assert.deepEqual(e,first);
        await grade(e,j!==0,'tap');
      }
      await wait(end);
      await activate('[data-do=replay]','tap');
      assert.deepEqual(await entryAt(0,1),first);
      await grade(first,true,'tap');await wait(end);
      assert.deepEqual(await stored(cardKey(first)),[1,today+1]);
      assert.equal(await find('[data-do=replay]').count(),0);counts.replayed++;
      await activate('[data-do=another]','tap');
      const fresh=await entryAt(0,3);
      assert.equal(await stored(cardKey(fresh)),null,'Ожидалась новая карточка');
      await width(1366);await screen('широкий экран');
      await activate('.crumb a[href="#topics"]');await wait('[data-topic="1"]');
      await activate('[data-topic="1"]');await wait('.lesson');
      await activate('#checklist a[href="#cards-2"]');
      await wait(card);
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'reveal','Решение должно быть доступно клавишей Tab');
      await lessonSeries(1,'key',[1,today+1]);
      await activate('[data-do=another]');
      await lessonSeries(1,'key',[1,today+1]);
      assert.match(await page.textContent('.recall-finish h2'),/завтра/);
      await activate('.crumb a[href="#lesson-2"]');await wait('.lesson');
      assert.equal(await page.textContent('.lesson h1'),await page.evaluate(()=>coursePack.lessons[1].title));
      if(full)for(let i=0;i<lessons;i++)if(i!==1){
        await width(i%2?1366:320);
        await go('#cards-'+(i+1),card);await lessonSeries(i,'key',[1,today+1]);
      }
      assert.equal(await stored(attemptKey()),null,'Карточки создали попытку теста');
      await go('#cards-errors',home);
      assert.equal(await page.locator('.recall').count(),0);
      await go('#cards-'+(lessons+1),home);
      counts.courses++;
    }
    current='ot-program-b';
    await width(320);
    await page.goto(base+'ot-program-b.html#cards-2');await wait(card);
    await page.clock.setFixedTime(new Date(start+60000));
    await reload(card);
    await lessonSeries(1,'tap',[2,today+8]);
    assert.match(await page.textContent('.recall-finish h2'),/через 7 дней/);
    await go('#test','[data-do=start]');await activate('[data-do=start]','tap');await wait('.quiz');
    // Три неверных решения в двух определённых темах. Ответы идут через настоящую форму.
    const expected=await page.evaluate(k=>{
      const topics=coursePack.lessons.flatMap((l,i)=>l.questions.map(()=>i));
      const attempt=JSON.parse(localStorage.getItem(k));
      const left=[2,1];
      return attempt.order.map(n=>left[topics[n]]>0?(left[topics[n]]--,1):0);
    },attemptKey());
    assert.equal(expected.filter(Boolean).length,3);
    for(const [n,pick] of expected.entries()){
      await page.evaluate(({n,pick})=>{
        const form=document.querySelector('.quiz form');
        if(!form||document.querySelector('.quiz progress').value!==n)throw Error('Вопрос '+(n+1));
        form.querySelector('input[value="'+pick+'"]').click();
        form.querySelector('[type=submit]').click();
      },{n,pick});
      if(n===49)await activate('[data-do=finish-test]','tap');
      else await page.waitForFunction(value=>document.querySelector('.quiz progress')?.value===value,n+1,{polling:10});
    }
    await wait('.result.passed');assert.equal(await page.textContent('.result strong'),'47 из 50');
    counts.attempts++;
    const completed=await stored(attemptKey());
    await activate('[href="#cards-errors"]','tap');await wait(card);await reload(card);
    // Урок 2 только что повторён, его карточки назначены на следующую неделю.
    // Сначала доступна короткая серия из урока 1, без подмешивания будущих.
    const due=await page.evaluate(()=>studyCases.items[0].choices.length);
    assert.equal(due,2);
    const reviewed=new Set();
    for(let n=0;n<due;n++){
      const e=await entryAt(n,due);
      assert.equal(e.i,0,'Будущие повторы попали в текущую серию');
      reviewed.add(e.k);await grade(e,true,'tap');
    }
    assert.equal(reviewed.size,due);
    await wait(end);
    assert.match(await page.textContent('[data-do=another]'),/досрочно/);
    await activate('[data-do=another]','tap');await wait(card);
    // Теперь по явному запросу ученика доступны обе темы с ошибками.
    const topics=new Set(),review=new Set();
    for(let n=0;n<3;n++){
      const e=await entryAt(n,3);
      assert.ok([0,1].includes(e.i),'В разбор попала посторонняя тема');
      assert.match(await page.textContent('.recall-meta'),/ошибкам/);
      topics.add(e.i);review.add(cardKey(e));
      await grade(e,n===0,'tap');
      if(!n)await width(1366);
    }
    assert.equal(review.size,3);assert.equal(topics.size,2);
    await wait(end);await activate('[data-do=replay]');await wait(card);
    for(let j=0;j<2;j++){
      const e=await entryAt(j,2);assert.ok(review.delete(cardKey(e)));
      assert.deepEqual(await stored(cardKey(e)),[0,today+1]);
      await grade(e,true);
    }
    await wait(end);await activate('.crumb a[href="#review"]');await wait('.result.passed');
    await reload('.result.passed');
    assert.deepEqual(await stored(attemptKey()),completed);
    assert.equal(await page.locator('.mistake-row').count(),2);
    assert.equal(await page.textContent('.result strong'),'47 из 50');
    // Без доступа к хранилищу тренировку можно закончить в рамках текущей страницы.
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('нет доступа');}}));
    // Уникальный адрес создаёт новый документ. Смена только хеша не запустит addInitScript.
    await page.goto(base+'ot-program-b.html?storage=disabled#cards-2');
    await lessonSeries(1,'key');
    assert.match(await page.textContent('#warning'),/недоступно/);
    assert.match(await page.textContent('.recall-finish p'),/до перезагрузки/);
    await context.close();
    await checkArchives(false);
    await checkArchives(true);
    assert.deepEqual([counts.oldPartial,counts.oldComplete,counts.unversioned],[4,4,8]);
    assert.deepEqual(blocked,[],'Попытка внешнего запроса');
    assert.deepEqual(problems,[]);
    console.log(channel,JSON.stringify({...counts,blocked:blocked.length}));
  }finally{await browser.close();}
}
main().catch(e=>{console.error(channel,current,counts,blocked,problems.slice(0,10),e);process.exitCode=1;});
