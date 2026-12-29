'use strict';
(()=>{
  const $=selector=>document.querySelector(selector);
  const view=$('#view'),notice=$('#message3'),warning=$('#storage-warning');
  const chapters=['Работа в бригаде','Первая помощь','Подготовка персонала','Устройство и эксплуатация','Особые условия'];
  const section=i=>i<5?0:i<7?1:i<12?2:i<18?3:4;
  const number=i=>String(i+1).padStart(2,'0');
  const modeName={core:'Общая часть',mixed:'С рабочими задачами',archive:'Прежняя версия'};
  const docs={
    '№ 903н':'https://www.consultant.ru/document/cons_doc_LAW_372952/',
    '№ 796':'https://www.consultant.ru/document/cons_doc_LAW_374368/',
    '№ 811':'https://legalacts.ru/doc/prikaz-minenergo-rossii-ot-12082022-n-811-ob-utverzhdenii/',
    '№ 1070':'https://www.consultant.ru/document/cons_doc_LAW_433519/',
    '№ 220н':'https://www.consultant.ru/document/cons_doc_LAW_477698/',
    'ПУЭ':'https://www.eng-in.ru/images/spravka/normativ/PUE.pdf',
    'МЧС':'https://mchs.gov.ru/deyatelnost/bezopasnost-grazhdan/serdechno-legochnaya-reanimaciya-slr_3',
    'Перечень':'https://bazanpa.ru/rostekhnadzor-perechen-ot10082026-h7217878/'
  };
  const symbols={
    pause:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9.5 8v8m5-8v8',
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
  const ref=(key,label,url=docs[key])=>`<a class="ref3" href="${url}" target="_blank" rel="noopener noreferrer">${label} ${icon('out')}</a>`;
  const citation=q=>ref(q.doc,q.source,shiftManual.url(q));
  function references(items){
    const links=new Set();
    for(const q of items){
      links.add(citation(q));
      const extra=shiftManual.secondary(q);
      if(extra)links.add(ref(q.doc,...extra));
    }
    return [...links].join('');
  }
  const lite=document.documentElement.matches('.light-device,.save-data');
  // Быстрый повтор живёт в открытой вкладке, отдельно от зачёта и отметок уроков.
  const practiceAnswers=shiftStudy.map(()=>null);
  const allTopics=shiftStudy.map((_,i)=>i);
  let reviewKey,reviewAnswers,focusTopics;
  const selection=()=>focusTopics||allTopics;
  const solutions=()=>focusTopics?reviewAnswers:practiceAnswers;
  const sceneLink=i=>(focusTopics?'focus-':'scene-')+(i+1);
  let diagrams;
  const loadScenes=()=>diagrams??=load('shift-scenes').catch(()=>{diagrams=null;});
  const readyScenes=()=>typeof shiftScenes!=='undefined';
  function exhibit(i,small=false){
    if(small&&lite)return '';
    const sheet=Math.floor(i/4)+1;
    const detail=small||lite?'':`<source media="(min-width: 741px)" srcset="assets/eb/lessons3/detail-${sheet}.webp">`;
    return `<picture class="model3 part3-${i%4}" aria-hidden="true">${detail}<img width="352" height="352" decoding="async" ${small?'loading="lazy"':''} alt="" src="assets/eb/lessons3/compact-${sheet}.webp"></picture>`;
  }
  function sceneOption(i){
    const status=solutions()[i];
    return number(i)+' · '+(status===null?'':status?'Готово · ':'Повторить · ')+shiftStudy[i].title;
  }
  function sceneTitle(i,quick=false){
    const saved=state.saved.includes(i);
    const zoom=`<button type="button" class="push3 glass3 mini3" data-act="font" aria-label="Увеличенный текст" aria-pressed="${view.classList.contains('large3')}">Аа</button>`;
    return `<div class="cap3 exhibit3">
      <div class="display3">${exhibit(i)}</div><div class="trim3" aria-hidden="true"><i></i><i></i><i></i></div>
      ${label(quick&&focusTopics?'По итогам теста · '+(focusTopics.indexOf(i)+1)+' из '+focusTopics.length:(quick?'Быстрый повтор':state.done.includes(i)?'Изучено · Тема':'Тема')+' '+number(i)+' из 20 · '+chapters[section(i)])}
      <h1>${shiftStudy[i].title}</h1>${quick?'':window.ebExample?.position(i)||''}
      <div class="row3">
      ${quick?`${link(lessonLink(i),'Открыть урок','glass3 mini3','guide')}
        <label class="picker3 push3 glass3 mini3">${focusTopics?'Мои темы':'Все схемы'}
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>
          <select id="scene-picker3" aria-label="Выбрать схему">${selection().map(j=>`<option value="${j+1}" ${j===i?'selected':''}>${sceneOption(j)}</option>`).join('')}</select>
        </label>${zoom}`:
        `<button type="button" class="push3 glass3 mini3" data-act="mark" data-id="${i}" aria-pressed="${saved}">${icon('mark')}<span>${saved?'В закладках':'В закладки'}</span></button>
        ${zoom}${button('rules',icon('guide')+' К правилам','glass3 mini3')}`}
      </div>
    </div>`;
  }
  function compare(i){
    const [title,rule,...options]=shiftCompare[i];
    const [href,second,tag]=readyScenes()?shiftScenes.links[i]:[];
    const zoom=readyScenes()&&typeof HTMLDialogElement!=='undefined'&&HTMLDialogElement.prototype.showModal;
    return `<section class="contrast3">
      <div class="compareTop3">
        ${label(icon('repeat')+' Сравните условия')}
        ${zoom?`<button type="button" class="expand3" data-act="expand" aria-haspopup="dialog" aria-label="Увеличить схему">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>
          <span>Крупнее</span></button>`:''}
      </div>
      <h2 id="scene-title3">${title}</h2>
      <div class="switch3" role="group" aria-label="Выберите условие">
      ${options.map(([name],j)=>`<button data-act="compare" data-id="${i}" data-pick="${j}" aria-pressed="${j===0}">${name}</button>`).join('')}</div>
      <div class="compareBody3">
        ${readyScenes()?`<div class="diagram3${zoom?' scalable3':''}">${shiftScenes.draw(i,0)}</div>`:''}
        <div class="solution3" aria-live="polite" aria-atomic="true">${comparisonText(i,0)}</div>
      </div>
      <div class="row3">${href?ref('',rule,href):rule}${second?ref('',tag,second):''}</div>
    </section>`;
  }
  function magnify(control){
    const section=control.closest('.contrast3');
    const modal=document.createElement('dialog');
    const spacer=document.createElement('div');
    const position=section.getBoundingClientRect().top;
    spacer.style.height=section.offsetHeight+'px';
    spacer.style.marginTop=getComputedStyle(section).marginTop;
    modal.className='loupe3';
    modal.setAttribute('aria-labelledby','scene-title3');
    modal.innerHTML=`<div class="barZoom3">${label(icon('repeat')+' Сравните условия')}<button type="button" class="push3 glass3 mini3" data-act="collapse" autofocus>Закрыть ×</button></div>`;
    // Одна и та же схема сохраняет выбор, порядок клавиатурного обхода и уникальные id в SVG.
    section.before(spacer,modal);
    modal.append(section);
    modal.onclose=()=>{
      if(!modal.isConnected)return;
      spacer.replaceWith(section);
      modal.remove();
      control.focus({preventScroll:true});
      window.scrollBy(0,section.getBoundingClientRect().top-position);
    };
    modal.showModal();
  }
  function scenario(i){
    if(!readyScenes())return '';
    const [question,a,b]=shiftScenes.cases[i];
    return `<section class="sceneCheck3">
      ${label(icon('tasks')+' Ваша очередь · без оценки')}
      <h2>${question}</h2>
      <div class="decisions3" role="group" aria-label="Ваше решение">
        ${shiftModel.mix([a,b]).map((option,j)=>`<button type="button" data-act="decide" data-id="${i}" data-answer="${option===a}" aria-pressed="false"><span>${'АБ'[j]}</span><b>${option}</b></button>`).join('')}
      </div>
      <div class="finding3" role="status" aria-atomic="true"></div>
    </section>`;
  }
  function decide(i,control){
    const [,answer,,why,code]=shiftScenes.cases[i];
    const ok=control.dataset.answer==='true';
    if($('.quick3')){
      solutions()[i]=ok;
      $('#scene-picker3').selectedOptions[0].textContent=sceneOption(i);
      $('.recap3').innerHTML=recap(i);
    }
    for(const choice of view.querySelectorAll('.decisions3 button'))choice.setAttribute('aria-pressed',String(choice===control));
    const card=code&&bank?.find(q=>q.code===code&&q.topic===i);
    const more=$('.quick3')?link(lessonLink(i),'Подробнее в уроке','mini3','guide'):
      card&&location.hash!=='#rule-'+card.id?link('rule-'+card.id,'Правило и пример','mini3','guide'):
        button('scroll-notes','Вернуться к конспекту','mini3');
    const result=$('.finding3');
    result.innerHTML=`<div class="${ok?'resolved3':'revisit3'}">
      ${ok?'<b>Верно</b>':`<small>Правильный ответ</small><b>${answer}</b>`}<p>${why}</p>
      ${more}
    </div>`;
    if(result.getBoundingClientRect().bottom>innerHeight)result.scrollIntoView({block:'nearest'});
  }
  function recap(i){
    const list=selection(),answers=solutions();
    const count=list.filter(j=>answers[j]).length;
    const missed=list.find(j=>j!==i&&answers[j]===false);
    return `<div class="meter3">Решено за этот повтор <b>${count} из ${list.length}</b>${bar(count,list.length)}</div>
      ${missed!==undefined?link(sceneLink(missed),'Повторить задачу '+number(missed),'mini3','repeat'):''}`;
  }
  function quick(i,plan){
    if(!readyScenes()){
      show(`<section class="sheet3"><h1>Не удалось загрузить схемы</h1>${link(lessonLink(i),'Читать урок')} ${button('reload','Обновить')}</section>`);return;
    }
    if(plan){
      focusTopics=plan.map(item=>item.topic);
      const key=JSON.stringify(state.exam);
      if(reviewKey!==key){reviewKey=key;reviewAnswers=shiftStudy.map(()=>null);}
    }
    const list=selection(),pos=list.indexOf(i);
    const next=pos+1<list.length?link(sceneLink(list[pos+1]),'Следующий пример','gold3'):
      plan?link('exam','К результату','gold3','test'):link('test','К тесту','gold3');
    const prev=pos?link(sceneLink(list[pos-1]),'Назад','','back'):
      plan?link('exam','К результату','','back'):link('topics','Все темы','','grid');
    show(`<article class="sheet3 quick3">
      ${plan?`<div class="focus-top3"><a href="#exam">${icon('back')} Мой результат</a><span>${counts(plan[pos])}</span></div>`:''}
      ${sceneTitle(i,true)}${compare(i)}${scenario(i)}
      <div class="between3 recap3" aria-live="polite">${recap(i)}</div>
      <div class="row3 finish3">
        ${plan&&list.length===1?'':prev}${next}
      </div>
    </article>`);
    $('#scene-picker3').onchange=e=>go(sceneLink(Number(e.target.value)-1));
  }
  function comparisonText(i,choice){
    const [,answer,reason]=shiftCompare[i][2+choice];
    return `<strong>${answer}</strong><p>${reason}</p>`;
  }
  const label=t=>`<div class="label3">${t}</div>`;
  const bar=(n,max)=>`<progress value="${n}" max="${max}" aria-label="Прогресс"></progress>`;
  // Латунный обод, насечки и дорожки рисуются только для открытой темы.
  function insignia(kind){
    const shape=[
      'M-23 8v-4a23 23 0 0 1 16-22m14 0A23 23 0 0 1 23 4v4M-7 0v-21H7V0M-26 8h52v6h-52ZM-17 16q17 13 34 0',
      'M-24-8h16v-16H8v16h16V8H8v16H-8V8h-16Zm-9 8h22l4-5 5 10 5-11 5 6h25',
      'M-22-20Q-11-23 0-16 11-23 22-20v37Q11 14 0 21q-11-7-22-4ZM0-16v37M-15-9l8 2m-8 7 8 2M6 3l4 4 7-11',
      'M-18 25-4-25h8l14 50M-9-11H9l12 5h-42l12-5m-4 12h26l13 6h-52l13-6m0 8 31 16M13 9l-31 16M-21-6v4m42-4v4M-26 7v5m52-5v5',
      'M-26 8-7-11m14 0L26 8m-39-15-4-4L0-28l17 17-4 4M-23 8l7 7 17-17M23 8l-7 7L-1-2m-8 12 9 10 9-10M0 20v7',
      'M-20-20h40v40h-40zM-12-10H0M-12 0H0m-12 10H0M8-11l2 3 6-7M8-1l2 3 6-7M8 9l2 3 6-7'
    ][kind];
    return `<svg class="seal3" viewBox="-88 -88 176 176" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="brass3" x1="0" y1="0" x2="0.88" y2="1">
          <stop stop-color="#f8be5b"/><stop offset=".24" stop-color="#fff5c3"/><stop offset=".43" stop-color="#c7802b"/>
          <stop offset=".68" stop-color="#ffdc8c"/><stop offset="1" stop-color="#a25817"/>
        </linearGradient>
        <radialGradient id="enamel3" cx=".28" cy=".12" r=".92">
          <stop stop-color="#3d627e"/><stop offset=".67" stop-color="#112e48"/><stop offset="1" stop-color="#071527"/>
        </radialGradient>
      </defs>
      <g stroke="url(#brass3)">
        <circle r="77" opacity=".38"/><circle r="70" stroke-width="6" stroke-dasharray="1 4.5" opacity=".65"/>
        <circle r="58" fill="#081727" stroke-width="7"/><circle cy="-2" r="55" stroke-width="5" fill="url(#enamel3)"/>
        <circle cy="-2" r="48" opacity=".8"/>
      </g>
      <path d="M-46-13A48 48 0 0 1 32-37Q-8-19-41 19Z" fill="#ffffff0e"/>
      <path d="${shape}" stroke="#060e1e" transform="translate(0 2)" stroke-linejoin="round" stroke-width="4"/>
      <path d="${shape}" stroke="#ffda88" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.3"/>
      <g class="needle3"><path d="M-35-68A77 77 0 0 1 35-68" stroke="#ffe0a2" stroke-width="2"/>
        <circle cy="-77" r="7" fill="#ffe4a237"/><circle cy="-77" r="3" fill="#fff5d5"/></g>
    </svg>`;
  }
  const head=(small,title,more='',kind=5)=>`<div class="cap3">${insignia(kind)}${label(small)}<h1>${title}</h1>${more}</div>`;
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
  let guideText='',topicText='',savedOnly=false,guideDoc='';
  window.ebFinder?.(()=>shiftStudy.map((t,i)=>({title:t.title,section:chapters[section(i)],done:state?.done.includes(i)})),()=>$('.menu3').click());
  const prefs='ot-training:eb:3:';
  try{
    lit=localStorage.getItem(prefs+'light')!=='0';
    view.classList.toggle('large3',localStorage.getItem(prefs+'zoom')==='1');
  }catch{}
  function rememberSetting(control,key,on){
    control.setAttribute('aria-pressed',String(on));
    try{localStorage.setItem(prefs+key,on?'1':'0');}catch{}
  }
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
    <p>Потребители электроэнергии, III группа до 1000 В. В общей части ${ref('Перечень','раздела V перечня Ростехнадзора от 10.08.2026')} отобрана 291 позиция с обеими отметками. В карточке указан номер внутри блока документа. Узкоспециальные разделы по отдельным видам оборудования в эту подборку не входят.</p>
    <p>Формулировки адаптированы для подготовки. Варианты, разборы и ещё 50 рабочих задач составлены для курса. Порог зачёта и формат попытки установлены порталом.</p>
    <p>Сверка от 26 декабря 2026 года охватывает весь банк из 341 задания. Откройте разбор, чтобы увидеть пункт или главу. В главах ПУЭ учитывайте область применения и напряжение установки. Приёмы первой помощи отрабатывайте очно с инструктором.</p>
    <div class="row3">${Object.keys(docs).slice(0,-1).map(k=>ref(k,k)).join('')}</div></details>`;
  function load(name){
    return new Promise((ok,fail)=>{
      const script=document.createElement('script');
      script.src='assets/eb/'+name+'.js?v=261226b';
      script.onload=ok;script.onerror=fail;document.head.append(script);
    });
  }
  function questions(){
    return loading??=Promise.all([load('questions2'),load('shift-items'),load('shift-briefs'),load('shift-tips')]).then(()=>{
      bank=shiftModel.compile(shiftItems,questions2,lessons);
      for(const q of bank){
        q.tip??=shiftTips[q.code];
        indexes[q.topic]+=' '+clean([q.code,q.title,q.source,q.tip,shiftManual.note(q)[0]].join(' '));
      }
      if(state.exam?.variants.some((v,i)=>v.length!==bank[state.exam.order[i]].options.length)){
        return save(s=>{s.exam=null;},JSON.stringify(state.exam));
      }
    });
  }
  function show(markup,refresh=false){
    observer?.disconnect();
    ebShow.stop();
    view.innerHTML=markup;
    const title=view.querySelector('h1');
    document.title=(title?.textContent||'III группа')+' · Электробезопасность';
    if(title)title.tabIndex=-1;
    if(refresh)return;
    title?.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function home(refresh){
    const count=state.done.length,run=state.exam;
    const next=ebProgress.nextTopic(state,shiftStudy.length);
    const resume=run&&run.answers.length<50;
    const dock=(to,k,title,sub)=>`<a class="tile3" href="#${to}"><span>${icon(k)}</span><div><b>${title}</b><small>${sub}</small></div>${icon('out')}</a>`;
    show(`<section class="hero3">
      <div class="art3 ${lit?'lit3':''}" aria-hidden="true"><i></i><b></b><em></em><span class="fir3"></span><span class="lamps3"></span></div>
      <div class="copy3">${label(icon('bolt')+' Электробезопасность')}
        <h1>III группа</h1><div class="volt3">до 1000 В</div>
        <p>Подготовка персонала потребителей.<br>От допуска бригады до первой помощи.</p>
        <div class="row3">${link(lessonLink(Math.max(next,0)),next<0?'Повторить курс':state.opened||state.lesson||count?'Продолжить':'Начать обучение','gold3')}
        ${link(resume?'exam':'test',resume?'Тест · '+run.answers.length+'/50':'Тест · 50','glass3','test')}</div>
      </div>
      <button class="light3" type="button" data-act="light" aria-pressed="${lit}" aria-label="Подсветка макета" title="Подсветка макета">${icon('bulb')}</button>
      </section>
      <div class="dock3">${dock('tasks','tasks','Рабочая смена','5 ситуаций с разбором')}
        ${dock('scene-1','repeat','Быстрый повтор','20 схем и 20 задач')}
        ${dock('guide','guide','Банк вопросов','291 вопрос и 50 задач')}
        ${run?dock('exam','test',resume?'Прерванный тест':'Итоги теста',resume?'Ответов · '+run.answers.length+' из 50':'Верно · '+ebProgress.score(run)+' из 50'):dock('saved','mark','Мои закладки','Сохранено тем · '+state.saved.length)}
      </div>
      ${state.missed.length?`<div class="alert3">${link('mistakes','Отработать ошибки · '+state.missed.length,'','repeat')}</div>`:''}
      ${window.ebExample?.library(shiftStudy,12)||''}
      ${syllabus(true)}${sources}`,refresh);
    const art=$('.art3');
    if('IntersectionObserver' in window){
      observer=new IntersectionObserver(([entry])=>art.classList.toggle('on3',entry.isIntersecting));
      observer.observe(art);
    }
    bindTopics(!refresh);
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
  function rememberTopics(href,url){
    history.replaceState({...history.state,list3:{href,topicText,savedOnly}},'',url);
  }
  function bindTopics(restore=false){
    const input=$('#search3');
    input.value=topicText;
    input.oninput=()=>{
      topicText=input.value;
      if(topicText&&!bank&&!loading)questions().then(()=>{if(input.isConnected)input.oninput();}).catch(()=>{});
      $('#list3').innerHTML=chapters.map((name,n)=>{
        const rows=shiftStudy.map(({title},i)=>{
          const saved=state.saved.includes(i),done=state.done.includes(i);
          if(section(i)!==n||(savedOnly&&!saved)||!matches(topicText,indexes[i],i))return '';
          return `<a class="entry3 ${done?'done3':''}" href="#${lessonLink(i)}">
            ${exhibit(i,true)}<b><small>${done?icon('check')+' Изучено · ':''}Тема ${number(i)}</small>${title}</b>
            ${saved?icon('mark'):''}${icon('next')}</a>`;
        }).join('');
        return rows?`<section class="block3"><h3>${name}</h3>${rows}</section>`:'';
      }).join('')||`<div><p>${savedOnly?'Здесь будут темы, отмеченные закладкой.':'Тема не найдена. Попробуйте другое слово или поищите в банке вопросов.'}</p>${button('clear','Показать все темы')}</div>`;
    };
    input.oninput();
    const href=restore&&history.state?.list3?.href;
    if(href){
      const entry=Array.from(view.querySelectorAll('.entry3')).find(a=>a.hash===href);
      focusBlock(entry||input);
    }
  }
  const intent=q=>shiftManual.caution(q);
  const alertLabel=q=>intent(q)?`<div class="caution3">${icon('bulb')}${intent(q)[0]}</div>`:'';
  function explain(q,selected,fromLesson=false,inPractice=false){
    const warning=intent(q),[name]=shiftManual.note(q);
    return `<div class="detail3" data-code="${q.code}">
      ${selected>0?`<div class="wrong3">Ваш ответ<br><b>${q.options[selected]}</b></div>`:''}
      <div class="right3${warning?' exception3':''}"><span>${warning?warning[1]:'Верный ответ'}</span><strong>${q.options[0]}</strong></div>
      <p>${q.why}</p>${q.example?`<p>${q.example}</p>`:''}
      ${ebStudy.insight(q.tip)}
      <div class="between3">${references([q])}
      ${fromLesson?link('item-'+q.id,'Проверить себя','mini3'):''}</div>
      ${inPractice?`<details class="inline3"><summary>${name} ${icon('plus')}</summary>${noteBody(shiftManual.note(q))}</details>`:
        `<a class="jump3" href="#rule-${q.id}">${icon('guide')}<span><small>Урок ${number(q.topic)} · правило и пример</small>${name}</span>${icon('next')}</a>`}
      </div>`;
  }
  function card(q,answer,lesson=false){
    const tag=q.applied?'Задача '+(q.id-290):q.doc+' · вопрос '+q.n;
    return `<details class="card3" id="card-${q.id}"><summary><span>${label(tag)}${q.title}</span>${icon('plus')}</summary>${explain(q,answer,lesson)}</details>`;
  }
  function guide(){
    show(`<section class="sheet3">${head('III группа · До 1000 В','Банк вопросов')}
      <p>291 вопрос и 50 рабочих задач. В каждом разборе есть ссылка на правило и пример из урока.</p>
      <div class="tools3"><label class="find3">${icon('search')}<input type="search" aria-label="Поиск по вопросам и ответам" placeholder="Например, заземление" id="search3"></label>
      <select id="doc3" aria-label="Фильтр по документу"><option value="">Все документы</option>
      ${Object.keys(docs).slice(0,-1).map(d=>`<option value="${d}">${d} · ${bank.filter(q=>q.doc===d).length}</option>`).join('')}</select>
      ${link('test','Тест · 50','gold3')}</div>
      <div class="between3"><p id="count3" role="status"></p><button class="push3 mini3" id="reset3" hidden>Сбросить фильтры</button></div>
      <div id="list3"></div><button class="push3" id="more3">Показать ещё</button>
      ${sources}</section>`);
    const input=$('#search3'),more=$('#more3'),list=$('#list3');
    input.value=guideText;
    const filter=$('#doc3'),reset=$('#reset3');
    filter.value=guideDoc;
    filter.onchange=()=>{guideDoc=filter.value;input.oninput();};
    reset.onclick=()=>{input.value=filter.value=guideDoc='';input.oninput();input.focus();};
    const haystack=bank.map(q=>clean([q.title,...q.options,q.why,q.tip,q.source,shiftStudy[q.topic].title,...shiftManual.note(q)].join(' ')));
    let pool,cursor;
    more.onclick=()=>{
      list.insertAdjacentHTML('beforeend',pool.slice(cursor,cursor+16).map(q=>card(q)).join(''));
      cursor+=16;
      more.hidden=cursor>=pool.length;
    };
    input.oninput=()=>{
      guideText=input.value;cursor=0;
      reset.hidden=!guideText&&!guideDoc;
      const code=guideText.trim().toUpperCase();
      pool=bank.filter(q=>(!guideDoc||guideDoc===q.doc)&&(/^[OSWEUMK]\d+$/.test(code)?code===q.code:matches(guideText,haystack[q.id],q.topic)));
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
  function noteBody([,rule,example]){
    return `<div class="ex3"><p>${rule}</p><div>${label(icon('bulb')+' Как применять')}<p>${example}</p></div></div>`;
  }
  function readings(pool,current){
    const groups=new Map();
    for(const q of pool){
      const note=shiftManual.note(q);
      if(!groups.has(note))groups.set(note,[]);
      groups.get(note).push(q);
    }
    return `<section class="readings3" id="rules3">
      ${label(icon('guide')+' К каждому вопросу')}
      <h2>Правила на примерах</h2>
      ${[...groups].map(([brief,items],j)=>{
        const selected=items.includes(current);
        const first=selected?current:items[0];
        const sources=[first,...items.filter(q=>q!==first)];
        return `<details class="unit3" ${selected?'id="selected3" open':''}>
          <summary><span>${number(j)}</span>${brief[0]}${icon('plus')}</summary>
          <div class="reading3">
            ${noteBody(brief)}
            ${selected?ebStudy.insight(first.tip):''}
            <div class="row3 citations3">${references(sources)}</div>
            <div class="row3">${link('item-'+first.id,'Решить задачу','ink3 mini3','test')}
              <button type="button" class="push3 mini3" data-act="locate" data-id="${first.id}">К разбору ${first.code}</button></div>
          </div></details>`;
      }).join('')}
    </section>`;
  }
  function focusBlock(el){
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'start'});
  }
  function glossary(topic,pool){
    const list=shiftManual.terms([topic.title,...topic.body,topic.example,...pool.flatMap(q=>[q.title,q.options[0],q.why,...shiftManual.note(q)])].join(' '));
    return list.length?`<details class="inline3 definitions3">
      <summary>Сокращения в теме · ${list.length} ${icon('plus')}</summary>
      <dl>${list.map(([name,description])=>`<div><dt>${name}</dt><dd>${description}</dd></div>`).join('')}</dl>
    </details>`:'';
  }
  function calculation(i,n){
    const crew=i===1,result=crew?Math.min(n,3):3*n;
    const cause=crew?(n<=3?'На одного члена с III или выше приходится максимум один со II.':'Сработал общий предел. Даже если работников с III или выше больше трёх, со II по общему правилу можно взять только троих.'):
      (result<10?'Кроме свободной площади проверьте общую. Всё помещение должно занимать не меньше 10 м².':'Даже свободной площади уже нужно больше 10 м². Прибавьте площадь оборудования и материалов.');
    return `<strong>${crew?'До '+result+' чел. со II группой':n+' × 3 = '+result+' м² свободно'}</strong>
      <div class="parts3" aria-hidden="true">${Array.from({length:5},(_,j)=>`<span class="${j<n?'lit-part3':''}">${j<n?(crew?(j<3?'II':'—'):'3 м²'):''}</span>`).join('')}</div>
      <p>${cause}</p>`;
  }
  function calculator(i){
    if(i!==1&&i!==18)return '';
    const crew=i===1,seed=crew?4:2;
    const prompt=crew?'Члены бригады с III группой и выше':'Сварочные посты в отдельном помещении';
    const code=crew?'O38':'U97';
    return `<section class="calc3">
      ${label(icon('grid')+' Проверьте расчёт')}
      <h2>${crew?'Сколько работников со II группой можно добавить?':'Хватит ли свободной площади?'}</h2>
      <p>${prompt}</p>
      <div role="group" class="digits3" aria-label="${prompt}">
        ${[1,2,3,4,5].map(n=>`<button type="button" data-act="calc" data-id="${i}" data-pick="${n}" aria-pressed="${n===seed}">${n}</button>`).join('')}
      </div>
      <div class="math3" aria-live="polite" aria-atomic="true">${calculation(i,seed)}</div>
      ${crew?'<p>Это верхняя граница. Для конкретной работы дополнительно проверяют квалификацию, специальные требования и возможность надзора.</p>':''}
      ${citation(bank.find(q=>q.code===code))}
    </section>`;
  }
  function lesson(i,current){
    const topic=shiftStudy[i],pool=bank.filter(q=>q.topic===i);
    const done=state.done.includes(i);
    const steps=aids[i]?.map(([key,text])=>`<div><strong>${key}</strong><span>${text}</span></div>`).join('');
    const parts=topic.body.map(part=>{
      const cut=part.indexOf('. ');
      return cut>0&&cut<95?`<section><h2>${part.slice(0,cut)}</h2><p>${part.slice(cut+2)}</p></section>`:`<p>${part}</p>`;
    }).join('');
    show(`<article class="sheet3 reader3">
      ${sceneTitle(i)}
      <div class="tabs3" role="group" aria-label="Разделы урока">
        ${window.ebExample?button('scroll-demo','Пример','mini3'):''}
        ${button('scroll-notes','Конспект','mini3')}
        ${button('scroll-scene','Схема','mini3')}
        ${button('scroll-practice','Самопроверка','mini3')}
        <a class="push3 mini3" href="#scene-${i+1}">Быстрый повтор ${icon('next')}</a>
      </div>
      ${window.ebExample?.(i)||''}
      ${steps?`<div class="steps3">${steps}</div>`:''}
      ${glossary(topic,pool)}
      <div class="prose3" tabindex="-1">${parts}</div>
      ${compare(i)}
      ${scenario(i)}
      ${calculator(i)}
      <div class="prose3">
      <aside class="sample3">${label(icon('tasks')+' На рабочем месте')}<p>${topic.example}</p></aside></div>
      <div class="notes3">${topic.ref}</div>
      ${readings(pool,current)}
      <div class="between3 topicPractice3"><h2>Проверьте себя</h2>${link('practice-'+(i+1),'5 вопросов','gold3')}</div>
      <div class="row3 finish3">
        ${i?link(lessonLink(i-1),'Назад','','back'):link('topics','Все темы','','grid')}
        <button class="push3 ink3" data-act="done" data-id="${i}">${done?'': 'Изучено · '}${i===19?'К тесту':'Дальше'} ${icon('next')}</button>
      </div>
      <h2>Разборы по теме · ${pool.length}</h2><p>Откройте вопрос, чтобы сверить решение с правилом.</p>
      ${pool.map(q=>card(q,undefined,true)).join('')}
      <div class="row3 foot3">${link('topics','Все темы','','grid')}${link('test','К тесту','gold3')}</div>
      </article>`);
    if(current)focusBlock($('#selected3 summary'));
    else save(s=>{s.lesson=i;s.opened=true;});
  }
  function test(){
    const run=state.exam,n=run?.answers.length;
    const option=(mode,title,text)=>`<button class="choice3" data-act="${mode}"><span>${icon(mode==='core'?'test':'tasks')}</span><div><b>${title}</b><small>${text}</small></div>${icon('next')}</button>`;
    show(`<section class="sheet3">${head('III группа · Анонимная тренировка','Проверка знаний',
      `<div class="metrics3"><b>50 <small>вопросов</small></b><b>47 <small>верных для зачёта</small></b><b>3 <small>ошибки допустимы</small></b></div>`)}
      ${run?`<div class="sample3 between3"><b>${modeName[run.mode]} · ${n===50?'Верно '+ebProgress.score(run)+'/50':'Ответов '+n+'/50'}</b>${link('exam',n===50?'Мой результат':'Продолжить','gold3')}</div>`:''}
      <h2>${run?'Новая попытка':'Выберите тренировку'}</h2>
      ${option('core','Общая часть','50 вопросов из 291 по перечню Ростехнадзора')}
      ${option('mixed','С рабочими задачами','40 вопросов и 10 задач на применение правил')}
      <div id="confirm3" hidden class="sample3" role="group" aria-label="Замена попытки"><p>Новая попытка заменит текущую. Отметки уроков и список ошибок сохранятся.</p>
      <div class="row3">${button('cancel','Отмена')}${button('replace','Начать заново','gold3')}</div></div>
      <p>Без анкеты и отправки данных. ${local?'Ответы доступны до обновления страницы.':'В браузере сохраняется последняя попытка. Можно продолжить с того же вопроса.'}</p>
      <p>Вопросы и варианты перемешиваются. В обеих тренировках есть задания по допуску, подготовке места и первой помощи. Отметьте трудные вопросы флажком, чтобы найти их в разборе после теста.</p>
      ${state.missed.length?link('mistakes','Отработать ошибки · '+state.missed.length,'','repeat'):''}${sources}</section>`);
  }
  function question(run,practiceMode=false){
    const n=run.answers.length,total=run.order.length,q=bank[run.order[n]];
    const choices=run.variants[n].map((id,j)=>`<label class="variant3"><input type="radio" name="answer" autocomplete="off" value="${id}"><span>${'АБВГД'[j]}</span><b>${q.options[id]}</b></label>`).join('');
    show(`<section class="sheet3 quiz3">
      <div class="between3">${label(practiceMode?'Самопроверка':modeName[run.mode])}
        ${practiceMode?link(practice.back,'Выйти','mini3','back'):link('test','Пауза','mini3 pause3','pause')}</div>
      <div class="counter3">${n+1} из ${total} ${bar(n,total)}</div>
      ${alertLabel(q)}
      <h1 id="task3">${q.title}</h1>
      <div class="options3" role="radiogroup" aria-labelledby="task3">${choices}</div>
      <div id="feedback3" tabindex="-1"></div>
      ${practiceMode?'':'<div class="answer-bar"><div id="draft-note" class="draft-note" role="status"></div>'}
      <div class="between3">${practiceMode?'<span>С разбором сразу</span>':ebStudy.toggle()}
      <button class="push3 gold3" data-act="answer" ${practiceMode?'':'aria-describedby="draft-note"'} disabled>${practiceMode?'Проверить':n===49?'Завершить тест':'Ответить'}${icon('next')}</button></div>${practiceMode?'':'</div>'}
      </section>`);
    if(practiceMode)$('.options3').onchange=()=>{$('[data-act="answer"]').disabled=false;};
    else ebStudy.bind($('.quiz3'),run,3);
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
      const flagged=$('.study-pin').getAttribute('aria-pressed')==='true';
      const ok=await save(s=>{
        ebStudy.remember(s.exam,flagged);
        s.exam.answers.push(value);
        track(s,q.id,value);
      },JSON.stringify(run));
      if(!ok||active!==version)return;
      if(state.exam.answers.length===50){celebrate=true;result(state.exam);}
      else question(state.exam);
      return;
    }
    run.answers.push(value);
    document.querySelectorAll('.variant3 input').forEach(input=>{
      input.disabled=true;
      if(input.value==='0'||input.checked)input.parentElement.classList.add(input.value==='0'?(intent(q)?'except3':'yes3'):'no3');
    });
    const check=$('[data-act="answer"]');
    check.dataset.act='advance';
    check.textContent=run.answers.length===run.order.length?'К итогу':'Дальше';
    const feedback=$('#feedback3');
    feedback.innerHTML=`<h2>${value===0?'Ответ засчитан':'Разберём ошибку'}</h2>${explain(q,value,false,true)}`;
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
  // Считаем по завершённой попытке. Упражнения и повтор не переписывают результат.
  function reviewTopics(run){
    if(run?.answers.length!==50)return [];
    const marked=new Set(ebStudy.positions(run));
    const rows=allTopics.map(topic=>({topic,miss:0,pin:0}));
    run.order.forEach((id,j)=>{
      const row=rows[bank[id].topic];
      if(run.answers[j])row.miss++;
      if(marked.has(j))row.pin++;
    });
    const urgent=r=>Number(r.miss>0&&[3,4,5,6].includes(r.topic));
    return rows.filter(r=>r.miss||r.pin).sort((a,b)=>urgent(b)-urgent(a)||b.miss-a.miss||b.pin-a.pin);
  }
  const counts=row=>[row.miss?'Ошибок · '+row.miss:'',row.pin?'Отмечено · '+row.pin:''].filter(Boolean).join(' / ');
  function reviewPanel(run){
    const plan=reviewTopics(run);
    if(!plan.length)return '';
    const first=plan[0].topic;
    return `<section class="focus3">
      <div class="focus-hero3"><div>
        ${label(icon('repeat')+' Повтор по результату')}
        <h2>${shiftStudy[first].title}</h2>
        <p>${plan.length===1?'Сравните условия на схеме и решите задачу.':'Начните с этой темы. Повторите остальные по схемам и решите по одной задаче.'} Балл за тест не изменится.</p>
        ${link('focus-'+(first+1),'Начать повтор','gold3')}
      </div>${lite?'':`<div class="display3">${exhibit(first,true)}</div>`}</div>
      <details class="focus-list3"><summary>Темы для повтора · ${plan.length}</summary>
       ${plan.map(row=>`<a href="#focus-${row.topic+1}"><b>${number(row.topic)}</b><span>${shiftStudy[row.topic].title}<small>${counts(row)}</small></span>${icon('next')}</a>`).join('')}
      </details></section>`;
  }
  function result(run){
    const score=ebProgress.score(run),pass=score>=47;
    const errors=run.order.filter((id,j)=>run.answers[j]!==0);
    const review=errors.map(id=>card(bank[id],run.answers[run.order.indexOf(id)])).join('');
    const urgent=[...new Set(errors.map(id=>bank[id].topic).filter(i=>[3,4,5,6].includes(i)))];
    show(`<section class="sheet3">
      <div class="score3 ${pass?'pass3':''}">${label('III группа · '+modeName[run.mode])}
        <h1>${pass?'Зачёт!':'Пока без зачёта'}</h1><div class="points3">${score}<small> / 50</small></div>
        <div>Ошибок · ${errors.length} &nbsp; Допускается · 3</div>
        ${pass?`<button type="button" class="replay" aria-label="Повторить салют"><span class="medallion">III</span></button>`:''}
      </div>
      <div class="row3">${errors.length?button('review',ebStudy.reviewLabel(errors.length),'gold3'):link('tasks','Решить рабочие задачи','gold3')}
        ${link('test','Новая попытка','','repeat')}</div>
      <p>${pass?'Поздравляем! Вы прошли учебный тест.':score===46?'До зачёта не хватило одного верного ответа. Разберите ошибки и попробуйте ещё раз.':'Для зачёта нужно 47 верных ответов. Разберите ошибки и попробуйте ещё раз.'}</p>
      ${ebStudy.list(run,bank)}
      ${urgent.length?`<aside class="sample3">${label('Особое внимание · безопасность')}${urgent.map(i=>link(lessonLink(i),shiftStudy[i].title,'mini3')).join('')}</aside>`:''}
      ${reviewPanel(run)}
      <section id="review3" tabindex="-1">${errors.length?`<div class="between3"><h2>Разбор ошибок</h2>${link('retry','Повторить','ink3','repeat')}</div>${review}`:''}
      ${score?`<details class="scope3" ${errors.length?'':'open'}><summary>Верные ответы · ${score}</summary>${run.order.filter((_,j)=>!run.answers[j]).map(id=>card(bank[id])).join('')}</details>`:''}</section>
      ${link('materials','К курсу','','back')}</section>`);
    ebStudy.connect(view,run,id=>$('#card-'+id));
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
  async function route(event){
    const active=++version;
    practice=null;focusTopics=null;state=read();
    const key=location.hash.slice(1);
    const [,type,num]=/^(lesson|practice|item|rule|scene|focus)-(\d+)$/.exec(key)||[];
    const i=Number(num)-1;
    const validTopic=i>=0&&i<shiftStudy.length;
    const refresh=event?.type==='storage';
    if(!refresh){
      const list=history.state?.list3;
      topicText=list?.topicText||'';
      savedOnly=key==='saved'||!!list?.savedOnly;
    }
    if(key==='topics'||key==='saved'){
      show(syllabus(false)+sources,refresh);bindTopics(!refresh);return;
    }
    if(key==='test'||(key==='exam'&&!state.exam)){test();return;}
    if(validTopic&&type==='scene'){
      if(!readyScenes())show('<div class="sheet3" role="status">Открываем схемы…</div>');
      await loadScenes();
      if(version===active)quick(i);
      return;
    }
    if(validTopic&&type==='focus'&&state.exam?.answers.length!==50){test();return;}
    if(!(validTopic&&['lesson','practice','focus'].includes(type))&&!(('item'===type||'rule'===type)&&Number(num)<341)&&
      !['guide','exam','tasks','mistakes','retry'].includes(key)){home(refresh);return;}
    if(!bank)show('<div class="sheet3" role="status">Открываем материалы…</div>');
    try{await Promise.all([questions(),(type==='lesson'||type==='rule'||type==='focus')&&loadScenes()]);}
    catch{
      if(version!==active)return;
      show('<div class="sheet3"><h1>Не удалось загрузить вопросы</h1><p>Проверьте соединение и обновите страницу. Сохранённая попытка останется на устройстве.</p>'+button('reload','Обновить','gold3')+'</div>');
      return;
    }
    if(version!==active)return;
    if(type==='focus'){
      const plan=reviewTopics(state.exam);
      if(plan.some(row=>row.topic===i))quick(i,plan);
      else if(state.exam?.answers.length===50)result(state.exam);
      else test();
    }
    else if(type==='lesson')lesson(i);
    else if(type==='rule')lesson(bank[Number(num)].topic,bank[Number(num)]);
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
      case 'collapse':
        control.closest('dialog').close();break;
      case 'expand':
        magnify(control);break;
      case 'decide':
        decide(i,control);break;
      case 'scroll-demo':
      case 'scroll-scene':
      case 'scroll-notes':
      case 'scroll-practice':{
        const element=$({'scroll-demo':'.bench','scroll-scene':'.contrast3','scroll-notes':'.prose3','scroll-practice':'.topicPractice3'}[action]);
        element.tabIndex=-1;focusBlock(element);break;
      }
      case 'calc':
        for(const toggle of view.querySelectorAll('.digits3 button'))toggle.setAttribute('aria-pressed',String(toggle===control));
        $('.math3').innerHTML=calculation(i,Number(control.dataset.pick));
        break;
      case 'rules':
        focusBlock($('.unit3 summary'));break;
      case 'locate':{
        const target=$('#card-'+i);
        target.open=true;focusBlock(target.querySelector('summary'));break;
      }
      case 'compare':
        for(const toggle of view.querySelectorAll('.switch3 button'))toggle.setAttribute('aria-pressed',String(toggle===control));
        if(readyScenes()&&$('.diagram3'))$('.diagram3').innerHTML=shiftScenes.draw(i,Number(control.dataset.pick));
        $('.solution3').innerHTML=comparisonText(i,Number(control.dataset.pick));
        break;
      case 'light':
        lit=$('.art3').classList.toggle('lit3');rememberSetting(control,'light',lit);break;
      case 'font':
        rememberSetting(control,'zoom',view.classList.toggle('large3'));break;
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
        if(['#topics','#saved'].includes(location.hash))rememberTopics(null,savedOnly?'#saved':'#topics');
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
    if(e.target.closest('.scalable3')&&!e.target.closest('dialog')){
      magnify($('.expand3'));return;
    }
    const jump=e.target.closest('.jump3');
    if(jump&&location.hash===jump.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
      e.preventDefault();
      const selected=$('#selected3');
      selected.open=true;focusBlock(selected.querySelector('summary'));return;
    }
    const entry=e.target.closest('.entry3');
    if(entry&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)rememberTopics(entry.hash);
    const control=e.target.closest('button[data-act]');
    if(!control||locked)return;
    locked=true;
    try{await act(control);}finally{locked=false;}
  });
  $('.menu3').addEventListener('click',e=>{
    if(location.hash!=='#topics'||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    savedOnly=false;topicText='';
    rememberTopics(null);route();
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
    }else if(!location.hash||['#topics','#saved','#materials'].includes(location.hash)){
      const active=document.activeElement,y=window.scrollY;
      const {selectionStart,selectionEnd,selectionDirection}=active;
      route(e);
      if(!active.isConnected){
        const target=Array.from(view.querySelectorAll('a,button,input,h1')).find(el=>
          el.tagName===active.tagName&&el.id===active.id&&el.href===active.href&&el.dataset.act===active.dataset.act
        )||$('#search3');
        target.focus({preventScroll:true});
        if(selectionStart!=null)target.setSelectionRange(selectionStart,selectionEnd,selectionDirection);
      }
      window.scrollTo(0,y);
    }
  });
  route();
})();
