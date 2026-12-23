'use strict';
(()=>{
  const $=selector=>document.querySelector(selector);
  const view=$('#view'),notice=$('#message3'),warning=$('#storage-warning');
  const chapters=['Работа в бригаде','Первая помощь','Подготовка персонала','Устройство и эксплуатация','Особые условия'];
  const section=i=>i<5?0:i<7?1:i<12?2:i<18?3:4;
  const number=i=>String(i+1).padStart(2,'0');
  const modeName={core:'Общая часть',mixed:'С рабочими задачами',archive:'Прежняя версия'};
  const docs={
    '№ 903н':'https://legalacts.ru/doc/prikaz-mintruda-rossii-ot-15122020-n-903n-ob-utverzhdenii/',
    '№ 796':'https://legalacts.ru/doc/prikaz-minenergo-rossii-ot-22092020-n-796-ob-utverzhdenii/',
    '№ 811':'https://legalacts.ru/doc/prikaz-minenergo-rossii-ot-12082022-n-811-ob-utverzhdenii/',
    '№ 1070':'https://legalacts.ru/doc/prikaz-minenergo-rossii-ot-04102022-n-1070-ob-utverzhdenii/',
    '№ 220н':'https://legalacts.ru/doc/prikaz-minzdrava-rossii-ot-03052024-n-220n-ob-utverzhdenii/',
    'ПУЭ':'https://gktgs.ru/assets/files/gost/pue-6-7-izdanie.pdf',
    'МЧС':'https://mchs.gov.ru/deyatelnost/bezopasnost-grazhdan/serdechno-legochnaya-reanimaciya-slr_3',
    'Перечень':'https://bazanpa.ru/rostekhnadzor-perechen-ot10082026-h7217878/'
  };
  const symbols={
    next:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',check:'m4 12 5 5L20 6',
    mark:'M6 4Q6 3 7 3h10q1 0 1 1v17l-6-4-6 4z',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
    bulb:'M9 21h6m-6-4c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9H9Zm3 0V9m-2 0 2 2 2-2',
    tasks:'M2 9a10 10 0 0 1 20 0v5H2zm4 5v4l6 3 6-3v-4M9 3v5m6-5v5M3 11h18',
    guide:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4Q16 3 12 6v15M6 9h2m8 0h2M6 13h2m8 0h2',
    repeat:'M3 5v6h6M3 11a9 9 0 1 1 2 7m7-11v5l3 2',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    bolt:'M14 2 4 14h7l-1 8 10-12h-7z',plus:'M4 12h16M12 4v16',
    test:'M8 5H4v16h16V5h-4M8 3h8v4H8zM8 14l3 3 5-6',out:'M6 18 18 6M7 6h11v11'
  };
  const icon=k=>`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[k]}"/></svg>`;
  const link=(to,label,style='',symbol='next')=>`<a class="push3 ${style}" href="#${to}">${label}${icon(symbol)}</a>`;
  const button=(action,label,style='')=>`<button type="button" class="push3 ${style}" data-act="${action}">${label}</button>`;
  const ref=(key,label)=>`<a class="ref3" href="${docs[key]}" target="_blank" rel="noopener noreferrer">${label} ${icon('out')}</a>`;
  const sections={
    0:'372952/61e0f091360ef276b216e99b00e4449169246c5c',
    1:'372952/f002825645c84a651180e58ed2ef07d95d32a468',
    3:'372952/e376db49b6c087fde15616edd4d43bbfb28216ef',
    6:'477698/b3bff558c42175d685ba919d095586a664ff2f7d',
    8:'374368/a1302ea11ef6033c3013c436f73113240266becc',
    17:'372952/c2c27040d6635b9f846e1f29f9f4bc2415325bf3'
  };
  function compare(i){
    const [title,rule,...options]=shiftCompare[i];
    const href=i===5?'https://82.mchs.gov.ru/deyatelnost/poleznaya-informaciya/rekomendacii-naseleniyu/esli-vy-obnaruzhili-oborvannye-elektricheskie-provoda':
      sections[i]?'https://www.consultant.ru/document/cons_doc_LAW_'+sections[i]+'/':
      docs[Object.keys(docs).find(doc=>rule.startsWith(doc))];
    return `<section class="contrast3">
      ${label(icon('repeat')+' Сравните условия')}
      <h2>${title}</h2>
      <div class="switch3" role="group" aria-label="Выберите условие">
      ${options.map(([name],j)=>`<button data-act="compare" data-id="${i}" data-pick="${j}" aria-pressed="${j===0}">${name}</button>`).join('')}</div>
      <div class="solution3" aria-live="polite" aria-atomic="true">${comparisonText(i,0)}</div>
      <a class="ref3" href="${href}" rel="noopener noreferrer" target="_blank">${rule} ${icon('out')}</a>
    </section>`;
  }
  function comparisonText(i,choice){
    const [,answer,reason]=shiftCompare[i][2+choice];
    return `<strong>${answer}</strong><p>${reason}</p>`;
  }
  const label=t=>`<div class="label3">${t}</div>`;
  const bar=(n,max)=>`<progress value="${n}" max="${max}" aria-label="Прогресс"></progress>`;
  const head=(small,title,more='')=>`<div class="cap3">${label(small)}<h1>${title}</h1>${more}</div>`;
  const lessonLink=i=>'lesson-'+(i+1);
  const clean=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim();
  const matches=(query,text,i)=>{
    const s=clean(query);
    if(!s)return true;
    if(/(удар|шибан|долбан|дерну|пора[зж]).*ток|током|электротравм|перв[а-я]* помощ|реанимац|человек не дыш/.test(s)&&section(i)===1)return true;
    if(/шагов|обрыв провод|провод (лежит|упал)|оборва.*провод/.test(s)&&i===5)return true;
    return s.replace(/напреж/g,'напряж').split(' ').every(w=>text.includes(w));
  };
  let local=false,state,bank,loading,observer,version=0,practice,lit=true,celebrate=false,locked=false;
  let guideText='',topicText='',savedOnly=false;
  const indexes=shiftStudy.map(o=>clean([o.title,...o.body,o.ref,o.example].join(' ')));
  function read(){
    if(local)return state;
    try{return ebProgress.shift();}
    catch{warning.hidden=false;local=true;return {lesson:0,done:[],saved:[],missed:[],exam:null};}
  }
  async function save(change,expected){
    if(!local){
      try{
        const next=await ebProgress.changeShift(expected,change);
        if(next){state=next;return true;}
        state=read();
        notice.textContent='В другой вкладке тест уже изменился. Открыта последняя сохранённая попытка.';
        await route();
        return false;
      }catch{warning.hidden=false;local=true;}
    }
    change(state);
    return true;
  }
  const sources=`<details class="scope3"><summary>Какие вопросы входят в курс</summary>
    <p>Потребители электроэнергии, III группа до 1000 В. В общей части ${ref('Перечень','раздела V перечня Ростехнадзора от 10.08.2026')} отобраны 291 позиция с обеими отметками. В карточке указан номер внутри блока документа. Узкоспециальные разделы по отдельным видам оборудования в эту подборку не входят.</p>
    <p>Формулировки адаптированы для подготовки. Варианты, разборы и ещё 50 рабочих задач составлены для курса. Порог зачёта и формат попытки установлены порталом.</p>
    <div class="row3">${Object.keys(docs).slice(0,-1).map(k=>ref(k,k)).join('')}</div></details>`;
  function load(name){
    return new Promise((ok,fail)=>{
      const script=document.createElement('script');
      script.src='assets/eb/'+name+'.js?v=261223e';
      script.onload=ok;script.onerror=fail;document.head.append(script);
    });
  }
  function questions(){
    return loading??=Promise.all([load('questions2'),load('shift-items')]).then(()=>{
      bank=shiftModel.compile(shiftItems,questions2,lessons);
      if(state.exam?.variants.some((v,i)=>v.length!==bank[state.exam.order[i]].options.length)){
        return save(s=>{s.exam=null;},JSON.stringify(state.exam));
      }
    });
  }
  function show(markup){
    observer?.disconnect();
    ebShow.stop();
    view.innerHTML=markup;
    const title=view.querySelector('h1');
    document.title=(title?.textContent||'III группа')+' · Электробезопасность';
    if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
    window.scrollTo(0,0);
  }
  function home(){
    const count=state.done.length,run=state.exam;
    const resume=run&&run.answers.length<50;
    const dock=(to,k,title,sub)=>`<a class="tile3" href="#${to}"><span>${icon(k)}</span><div><b>${title}</b><small>${sub}</small></div>${icon('out')}</a>`;
    show(`<section class="hero3">
      <div class="art3 ${lit?'lit3':''}" aria-hidden="true"><i></i><b></b><em></em></div>
      <div class="copy3">${label(icon('bolt')+' Электробезопасность')}
        <h1>III группа</h1><div class="volt3">до 1000 В</div>
        <p>Подготовка персонала потребителей.<br>От допуска бригады до первой помощи.</p>
        <div class="row3">${link(lessonLink(state.lesson),state.lesson||count?'Продолжить':'Начать обучение','gold3')}
        ${link(resume?'exam':'test',resume?'Тест · '+run.answers.length+'/50':'Тест · 50','glass3','test')}</div>
      </div>
      <button class="light3" type="button" data-act="light" aria-pressed="${lit}" aria-label="Подсветка макета" title="Подсветка макета">${icon('bulb')}</button>
      </section>
      <div class="dock3">${dock('tasks','tasks','Рабочая смена','5 ситуаций с разбором')}
        ${dock('guide','guide','Банк вопросов','291 вопрос и 50 задач')}
        ${run?dock('test','test',resume?'Прерванный тест':'Итоги теста',resume?'Ответов · '+run.answers.length+' из 50':'Верно · '+ebProgress.score(run)+' из 50'):dock('topics','mark','Мои закладки','Сохранено тем · '+state.saved.length)}
      </div>
      ${state.missed.length?`<div class="alert3">${link('mistakes','Отработать ошибки · '+state.missed.length,'','repeat')}</div>`:''}
      ${syllabus(true)}${sources}`);
    const art=$('.art3');
    if('IntersectionObserver' in window){
      observer=new IntersectionObserver(([entry])=>art.classList.toggle('on3',entry.isIntersecting));
      observer.observe(art);
    }
    bindTopics();
  }
  function syllabus(onHome){
    const tag=onHome?'h2':'h1';
    return `<section class="syllabus3">
      <div class="between3"><div>${label('III группа · До 1000 В')}<${tag}>Программа обучения</${tag}></div>
      <div class="meter3">Изучено тем <b>${state.done.length} из 20</b>${bar(state.done.length,20)}</div></div>
      <div class="tools3"><label class="find3">${icon('search')}<input type="search" id="search3" placeholder="Поиск по урокам" aria-label="Поиск по урокам"></label>
      <button data-act="saved" class="push3" aria-pressed="${savedOnly}">${icon('mark')}Закладки · ${state.saved.length}</button></div>
      <div id="list3"></div></section>
      <div class="row3 foot3">${link('materials','К началу курса','','back')}${link('test','Перейти к тесту','gold3')}</div>`;
  }
  function bindTopics(){
    const input=$('#search3');
    input.value=topicText;
    input.oninput=()=>{
      topicText=input.value;
      $('#list3').innerHTML=chapters.map((name,n)=>{
        const rows=shiftStudy.map(({title},i)=>{
          const saved=state.saved.includes(i),done=state.done.includes(i);
          if(section(i)!==n||(savedOnly&&!saved)||!matches(topicText,indexes[i],i))return '';
          return `<a class="entry3 ${done?'done3':''}" href="#${lessonLink(i)}">
            <span>${done?icon('check'):number(i)}</span><b>${title}</b>${saved?icon('mark'):''}${icon('next')}</a>`;
        }).join('');
        return rows?`<section class="block3"><h3>${name}</h3>${rows}</section>`:'';
      }).join('')||`<div><p>${savedOnly?'Здесь будут темы, отмеченные закладкой.':'Тема не найдена. Попробуйте другое слово или поищите в банке вопросов.'}</p>${button('clear','Показать все темы')}</div>`;
    };
    input.oninput();
  }
  function explain(q,selected,fromLesson=false){
    return `<div class="detail3">
      ${selected>0?`<div class="wrong3">Ваш ответ<br><b>${q.options[selected]}</b></div>`:''}
      <div class="right3">Верный ответ<br><strong>${q.options[0]}</strong></div>
      <p>${q.why}</p>${q.example?`<p>${q.example}</p>`:''}
      <div class="between3">${ref(q.doc,q.source)}
      ${fromLesson?link('item-'+q.id,'Проверить себя','mini3'):link(lessonLink(q.topic),'Урок '+number(q.topic),'mini3','guide')}</div></div>`;
  }
  function card(q,answer,lesson=false){
    const tag=q.applied?'Задача '+(q.id-290):q.doc+' · вопрос '+q.n;
    return `<details class="card3"><summary><span>${label(tag)}${q.title}</span>${icon('plus')}</summary>${explain(q,answer,lesson)}</details>`;
  }
  function guide(){
    show(`<section class="sheet3">${head('III группа · До 1000 В','Банк вопросов')}
      <p>291 вопрос и 50 задач. Откройте карточку, чтобы увидеть верное решение и его обоснование.</p>
      <div class="tools3"><label class="find3">${icon('search')}<input type="search" aria-label="Поиск по вопросам и ответам" placeholder="Например, заземление" id="search3"></label>
      ${link('test','Тест · 50','gold3')}</div>
      <p id="count3" role="status"></p><div id="list3"></div><button class="push3" id="more3">Показать ещё</button>
      ${sources}</section>`);
    const input=$('#search3'),more=$('#more3'),list=$('#list3');
    input.value=guideText;
    const haystack=bank.map(q=>clean([q.title,q.options[0],q.why,q.source,shiftStudy[q.topic].title].join(' ')));
    let pool,cursor;
    more.onclick=()=>{
      list.insertAdjacentHTML('beforeend',pool.slice(cursor,cursor+16).map(q=>card(q)).join(''));
      cursor+=16;
      more.hidden=cursor>=pool.length;
    };
    input.oninput=()=>{
      guideText=input.value;cursor=0;
      pool=bank.filter(q=>matches(guideText,haystack[q.id],q.topic));
      $('#count3').textContent=pool.length?'Найдено · '+pool.length:'Совпадений нет. Попробуйте сократить запрос.';
      list.replaceChildren();more.onclick();
    };
    input.oninput();
  }
  // Опорные схемы напоминают о развилках. Условия и исключения раскрыты под ними.
  const aids={
    0:[['18 лет','Минимальный возраст'],['1–3 месяца','Стаж со II для работников по образованию'],['3 или 6 месяцев','Для практикантов по категории']],
    2:[['Наряд','Место, срок, состав и меры защиты'],['Распоряжение','Разовое задание в пределах рабочего дня или смены'],['Текущая эксплуатация','Только по утверждённому перечню и при соблюдении условий']],
    3:[['01–02','Отключение и защита от включения'],['03–04','Запрещающие плакаты и проверка отсутствия напряжения'],['05–06','Заземление, ограждения и плакаты']],
    5:[['Есть опасность','Остановитесь. Не касайтесь пострадавшего'],['112','Предупредите людей и вызовите помощь с безопасного места'],['Место безопасно','Проверьте кровотечение, сознание и дыхание']],
    6:[['Взрослый без сознания','Открыть дыхательные пути. Оценить дыхание за 10 секунд или быстрее'],['Дышит нормально','Поддерживать проходимость дыхательных путей, вызвать помощь, наблюдать'],['Нет нормального дыхания','112 или 103, СЛР и АНД при наличии']],
    7:[['Стажировка','От 2 до 14 рабочих дней или смен'],['Проверка знаний','По выполняемым функциям'],['Дублирование','При подготовке по новой должности от 12 смен для указанных категорий']],
    13:[['N','Рабочий нейтральный проводник'],['PE','Защитный проводник'],['PEN','Совмещает функции PE и N']]
  };
  function lesson(i){
    const topic=shiftStudy[i],pool=bank.filter(q=>q.topic===i);
    const done=state.done.includes(i),saved=state.saved.includes(i);
    const steps=aids[i]?.map(([key,text])=>`<div><strong>${key}</strong><span>${text}</span></div>`).join('');
    const parts=topic.body.map(part=>{
      const cut=part.indexOf('. ');
      return cut>0&&cut<95?`<section><h2>${part.slice(0,cut)}</h2><p>${part.slice(cut+2)}</p></section>`:`<p>${part}</p>`;
    }).join('');
    show(`<article class="sheet3 reader3">
      ${head('Тема '+number(i)+' из 20 · '+chapters[section(i)],topic.title,
        `<div class="row3"><button class="push3 glass3 mini3" data-act="mark" data-id="${i}" aria-pressed="${saved}">${icon('mark')}<span>${saved?'В закладках':'В закладки'}</span></button>
        ${button('font','Аа','glass3 mini3')}${done?'Изучено':''}</div>`)}
      ${steps?`<div class="steps3">${steps}</div>`:''}
      <div class="prose3">${parts}</div>
      ${compare(i)}
      <div class="prose3">
      <aside class="sample3">${label(icon('tasks')+' На рабочем месте')}<p>${topic.example}</p></aside></div>
      <div class="notes3">${topic.ref}</div>
      <div class="between3"><h2>Проверьте себя</h2>${link('practice-'+(i+1),'5 вопросов','gold3')}</div>
      <div class="row3 finish3">
        ${i?link(lessonLink(i-1),'Назад','','back'):link('topics','Все темы','','grid')}
        <button class="push3 ink3" data-act="done" data-id="${i}">${done?'': 'Изучено · '}${i===19?'К тесту':'Дальше'} ${icon('next')}</button>
      </div>
      <h2>Разборы по теме · ${pool.length}</h2><p>Откройте вопрос, чтобы сверить решение с правилом.</p>
      ${pool.map(q=>card(q,undefined,true)).join('')}
      <div class="row3 foot3">${link('topics','Все темы','','grid')}${link('test','К тесту','gold3')}</div>
      </article>`);
    $('[data-act="font"]').setAttribute('aria-label','Увеличенный текст урока');
    $('[data-act="font"]').setAttribute('aria-pressed',String(view.classList.contains('large3')));
    save(s=>{s.lesson=i;});
  }
  function test(){
    const run=state.exam,n=run?.answers.length;
    const option=(mode,title,text)=>`<button class="choice3" data-act="${mode}"><span>${icon(mode==='core'?'test':'tasks')}</span><div><b>${title}</b><small>${text}</small></div>${icon('next')}</button>`;
    show(`<section class="sheet3">${head('III группа · Анонимная тренировка','Проверка знаний',
      `<div class="metrics3"><b>50 <small>вопросов</small></b><b>47 <small>верных для зачёта</small></b><b>3 <small>ошибки допустимы</small></b></div>`)}
      ${run?`<div class="sample3 between3"><b>${modeName[run.mode]} · ${n===50?'Верно '+ebProgress.score(run)+'/50':'Ответов '+n+'/50'}</b>${link('exam',n===50?'Мой результат':'Продолжить','gold3')}</div>`:''}
      <h2>${run?'Новая попытка':'Выберите тренировку'}</h2>
      <p>Вопросы и ответы перемешиваются. В каждой подборке есть задания по допуску, подготовке места и первой помощи. Разбор откроется после завершения.</p>
      ${option('core','Общая часть','50 вопросов из 291 по перечню Ростехнадзора')}
      ${option('mixed','С рабочими задачами','40 вопросов и 10 задач на применение правил')}
      <div id="confirm3" hidden class="sample3" role="group" aria-label="Замена попытки"><p>Новая попытка заменит текущую. Отметки уроков и список ошибок сохранятся.</p>
      <div class="row3">${button('cancel','Отмена')}${button('replace','Начать заново','gold3')}</div></div>
      <p>Без анкеты и отправки данных. На этом устройстве сохраняется последняя попытка. Можно прерваться и продолжить с того же вопроса.</p>
      ${state.missed.length?link('mistakes','Отработать ошибки · '+state.missed.length,'','repeat'):''}${sources}</section>`);
  }
  function question(run,practiceMode=false){
    const n=run.answers.length,total=run.order.length,q=bank[run.order[n]];
    const choices=run.variants[n].map((id,j)=>`<label class="variant3"><input type="radio" name="answer" value="${id}"><span>${'АБВГД'[j]}</span><b>${q.options[id]}</b></label>`).join('');
    show(`<section class="sheet3 quiz3">
      <div class="between3">${label(practiceMode?'Самопроверка':modeName[run.mode])}
        ${link(practiceMode?practice.back:'test',practiceMode?'Выйти':'Пауза','mini3','back')}</div>
      <div class="counter3">${n+1} из ${total} ${bar(n+1,total)}</div>
      <h1 id="task3">${q.title}</h1>
      <div class="options3" role="radiogroup" aria-labelledby="task3">${choices}</div>
      <div id="feedback3" tabindex="-1"></div>
      <div class="between3"><span>${practiceMode?'С разбором сразу':'Один верный ответ'}</span>
      <button class="push3 gold3" data-act="answer" disabled>${practiceMode?'Проверить':n===49?'Завершить тест':'Ответить'}${icon('next')}</button></div>
      </section>`);
    $('.options3').onchange=()=>{$('[data-act="answer"]').disabled=false;};
  }
  function track(s,id,value){
    if(value===0)s.missed=s.missed.filter(v=>v!==id);
    else if(!s.missed.includes(id))s.missed.push(id);
  }
  async function answer(){
    const run=practice?.run||state.exam,selected=$('input[name=answer]:checked');
    if(!selected)return;
    const q=bank[run.order[run.answers.length]],value=Number(selected.value);
    const active=version;
    if(!practice){
      const ok=await save(s=>{s.exam.answers.push(value);track(s,q.id,value);},JSON.stringify(run));
      if(!ok||active!==version)return;
      if(state.exam.answers.length===50){celebrate=true;result(state.exam);}
      else question(state.exam);
      return;
    }
    run.answers.push(value);
    document.querySelectorAll('.variant3 input').forEach(input=>{
      input.disabled=true;
      if(input.value==='0'||input.checked)input.parentElement.classList.add(input.value==='0'?'yes3':'no3');
    });
    const check=$('[data-act="answer"]');
    check.dataset.act='advance';
    check.textContent=run.answers.length===run.order.length?'К итогу':'Дальше';
    const feedback=$('#feedback3');
    feedback.innerHTML=`<h2>${value===0?'Верно':'Разберём ошибку'}</h2>${explain(q,value)}`;
    feedback.focus({preventScroll:true});feedback.scrollIntoView({block:'nearest'});
    await save(s=>track(s,q.id,value));
  }
  function practiceEnd(){
    const {run,back}=practice;
    const wrong=run.order.filter((id,j)=>run.answers[j]!==0);
    show(`<section class="sheet3">${head('Самопроверка','Верно '+ebProgress.score(run)+' из '+run.order.length)}
      <div class="row3 finish3">${link(back,back.startsWith('lesson')?'Вернуться к уроку':'Вернуться','gold3','back')}
      ${wrong.length?button('again','Повторить ошибки'):link('test','К тесту')}</div>
      ${wrong.map(id=>card(bank[id],run.answers[run.order.indexOf(id)])).join('')}</section>`);
  }
  function result(run){
    const score=ebProgress.score(run),pass=score>=47;
    const errors=run.order.filter((id,j)=>run.answers[j]!==0);
    const review=errors.map(id=>card(bank[id],run.answers[run.order.indexOf(id)])).join('');
    const urgent=[...new Set(errors.map(id=>bank[id].topic).filter(i=>[3,4,5,6].includes(i)))];
    show(`<section class="sheet3">
      <div class="score3 ${pass?'pass3':''}">${label('III группа · '+modeName[run.mode])}
        <h1>${pass?'Зачёт!':'Пока без зачёта'}</h1><div class="points3">${score}<small> / 50</small></div>
        <div>Ошибок · ${50-score} из 3 допустимых</div>
        ${pass?`<button type="button" class="replay" aria-label="Повторить салют"><span class="medallion">III</span></button>`:''}
      </div>
      <div class="row3">${errors.length?button('review','Разбор ошибок · '+errors.length,'gold3'):link('tasks','Решить рабочие задачи','gold3')}
        ${link('test','Новая попытка','','repeat')}</div>
      <p>${pass?'Поздравляем! Вы прошли учебный тест.':'Для зачёта нужно 47 верных ответов. Разберите ошибки и попробуйте ещё раз.'}</p>
      ${urgent.length?`<aside class="sample3">${label('Особое внимание · безопасность')}${urgent.map(i=>link(lessonLink(i),shiftStudy[i].title,'mini3')).join('')}</aside>`:''}
      <section id="review3" tabindex="-1">${errors.length?`<div class="between3"><h2>Разбор ошибок</h2>${link('retry','Повторить','ink3','repeat')}</div>${review}`:''}
      <details class="scope3"><summary>Верные ответы · ${score}</summary>${run.order.filter((_,j)=>!run.answers[j]).map(id=>card(bank[id])).join('')}</details></section>
      ${link('materials','К курсу','','back')}</section>`);
    if(pass)ebShow.result($('.score3'),celebrate);
    celebrate=false;
  }
  function begin(items,back){
    if(!items.length){show(`<section class="sheet3"><h1>Ошибок для повтора нет</h1>${link(back,'Вернуться','gold3','back')}</section>`);return;}
    practice={run:shiftModel.round(items,'practice'),back};
    question(practice.run,true);
  }
  function go(to){
    if(location.hash==='#'+to)route();
    else location.hash=to;
  }
  async function route(){
    const active=++version;
    practice=null;state=read();
    const key=location.hash.slice(1);
    const [,type,num]=/^(lesson|practice|item)-(\d+)$/.exec(key)||[];
    const i=Number(num)-1;
    const validTopic=i>=0&&i<shiftStudy.length;
    if(key==='topics'){
      show(syllabus(false)+sources);bindTopics();return;
    }
    if(key==='test'||(key==='exam'&&!state.exam)){test();return;}
    if(!(validTopic&&['lesson','practice'].includes(type))&&!(type==='item'&&Number(num)<341)&&
      !['guide','exam','tasks','mistakes','retry'].includes(key)){home();return;}
    if(!bank)show('<div class="sheet3" role="status">Открываем материалы…</div>');
    try{await questions();}
    catch{
      show('<div class="sheet3"><h1>Не удалось загрузить вопросы</h1><p>Проверьте соединение и обновите страницу. Сохранённая попытка останется на устройстве.</p>'+button('reload','Обновить','gold3')+'</div>');
      return;
    }
    if(version!==active)return;
    if(type==='lesson')lesson(i);
    else if(type==='practice')begin(shiftModel.mix(bank.filter(q=>q.topic===i)).slice(0,5),lessonLink(i));
    else if(type==='item')begin([bank[Number(num)]],lessonLink(bank[Number(num)].topic));
    else if(key==='guide')guide();
    else if(key==='tasks')begin(lessons.map((_,topic)=>shiftModel.mix(bank.filter(q=>q.applied&&q.topic===topic))[0]),'materials');
    else if(key==='mistakes')begin(state.missed.map(id=>bank[id]),'materials');
    else if(key==='retry'&&state.exam?.answers.length===50)begin(state.exam.order.filter((_,j)=>state.exam.answers[j]).map(id=>bank[id]),'exam');
    else if(!state.exam)test();
    else if(state.exam.answers.length===50)result(state.exam);
    else question(state.exam);
  }
  async function act(control){
    const action=control.dataset.act,i=Number(control.dataset.id);
    notice.textContent='';
    switch(action){
      case 'compare':
        for(const toggle of view.querySelectorAll('.switch3 button'))toggle.setAttribute('aria-pressed',String(toggle===control));
        $('.solution3').innerHTML=comparisonText(i,Number(control.dataset.pick));
        break;
      case 'light':
        lit=$('.art3').classList.toggle('lit3');control.setAttribute('aria-pressed',String(lit));break;
      case 'font':
        control.setAttribute('aria-pressed',String(view.classList.toggle('large3')));break;
      case 'mark':
        await save(s=>{s.saved=s.saved.includes(i)?s.saved.filter(v=>v!==i):s.saved.concat(i);});
        control.setAttribute('aria-pressed',String(state.saved.includes(i)));
        control.querySelector('span').textContent=state.saved.includes(i)?'В закладках':'В закладки';break;
      case 'done':
        await save(s=>{if(!s.done.includes(i))s.done.push(i);s.lesson=Math.min(i+1,19);});
        go(i===19?'test':lessonLink(i+1));break;
      case 'saved':
      case 'clear':
        savedOnly=action==='saved'&&!savedOnly;
        if(action==='clear')topicText='';
        $('[data-act="saved"]').setAttribute('aria-pressed',String(savedOnly));bindTopics();break;
      case 'cancel':$('#confirm3').hidden=true;break;
      case 'core':
      case 'mixed':
      case 'replace':{
        if(state.exam&&action!=='replace'){
          const box=$('#confirm3');box.hidden=false;
          $('[data-act="replace"]').dataset.mode=action;
          $('[data-act="cancel"]').focus();
          box.scrollIntoView({block:'nearest'});return;
        }
        const active=version,expected=JSON.stringify(state.exam),mode=control.dataset.mode||action;
        control.disabled=true;
        try{await questions();}
        catch{notice.textContent='Не удалось загрузить вопросы. Проверьте соединение и обновите страницу.';control.disabled=false;return;}
        if(active===version&&await save(s=>{s.exam=shiftModel.exam(bank,mode==='mixed',s.exam?.order);},expected))go('exam');
        break;
      }
      case 'answer':await answer();break;
      case 'advance':
        if(practice.run.answers.length===practice.run.order.length)practiceEnd();
        else question(practice.run,true);break;
      case 'again':{
        const {run,back}=practice;
        begin(run.order.filter((_,j)=>run.answers[j]).map(id=>bank[id]),back);break;
      }
      case 'review':
        $('#review3 .card3').open=true;$('#review3').focus();$('#review3').scrollIntoView();break;
      case 'reload':location.reload();break;
    }
  }
  view.addEventListener('click',async e=>{
    if(e.target.closest('.tile3[href="#topics"]')){savedOnly=true;topicText='';}
    const control=e.target.closest('button[data-act]');
    if(!control||locked)return;
    locked=true;
    try{await act(control);}finally{locked=false;}
  });
  $('.menu3').addEventListener('click',()=>{
    savedOnly=false;topicText='';
    if(location.hash==='#topics')route();
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('pageshow',e=>{if(e.persisted)route();});
  window.addEventListener('storage',e=>{
    if(e.key!==ebProgress.shiftKey||local)return;
    if(location.hash==='#exam'||location.hash==='#test'){
      if(JSON.stringify(state.exam)!==JSON.stringify(read().exam)){
        notice.textContent='Тест обновлён в другой вкладке. Здесь открыт последний сохранённый шаг.';
        route();
      }
    }else if(!location.hash||['#topics','#materials'].includes(location.hash))route();
  });
  route();
})();
