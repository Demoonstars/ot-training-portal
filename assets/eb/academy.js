'use strict';
(() => {
  const group = Number(document.body.dataset.group);
  const roman = 'I'.repeat(group);
  const view = document.querySelector('#view');
  const warning = document.querySelector('#storage-warning');
  const references = [
    ['372952', '№ 903н · Охрана труда при эксплуатации электроустановок'],
    ['428583', '№ 811 · Эксплуатация электроустановок потребителей'],
    ['374368', '№ 796 · Работа с персоналом'],
    ['477698', '№ 220н · Порядок оказания первой помощи'],
    ['541956/c8dc05b6dad8df48f122171913e6115a39484fbf', 'Перечень вопросов Ростехнадзора для потребителей от 10.08.2026']
  ];

  function sources() {
    return `<details class="refs"><summary>Документы и дополнительные материалы</summary>
      <p>В учебном банке 121 вопрос по разделу V перечня и 30 дополнительных ситуаций. Для II группы до 1000 В выбраны позиции с обеими отметками по напряжению и группе. Специальные разделы по отдельным видам оборудования требуют отдельной подготовки. Номера пунктов без указания приказа относятся к Правилам № 903н.</p>
      <a target="_blank" rel="noopener noreferrer" href="https://bazanpa.ru/rostekhnadzor-perechen-ot10082026-h7217878/">Перечень от 10.08.2026 · полная таблица по группам ↗</a>
      ${references.map(([id, title]) => `<a target="_blank" rel="noopener noreferrer" href="https://www.consultant.ru/document/cons_doc_LAW_${id}/">${title} ↗</a>`).join('')}
      <a target="_blank" rel="noopener noreferrer" href="https://82.mchs.gov.ru/deyatelnost/poleznaya-informaciya/dopolnitelnye-stranicy/god-kultury-bezopasnosti/azy-bezopasnosti/esli-vy-obnaruzhili-oborvannye-elektricheskie-provoda">МЧС · Оборванные провода ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://mchs.gov.ru/deyatelnost/bezopasnost-grazhdan/serdechno-legochnaya-reanimaciya-slr_3">МЧС · Сердечно-лёгочная реанимация ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://docs.cntd.ru/document/1200193070">ГОСТ Р 50571.4.41-2022 · Защита от поражения током ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://openstax.org/books/physics/pages/19-1-ohms-law">OpenStax · Закон Ома (на английском) ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://www.ruscable.ru/info/snip/Data1/7/7177/index.htm">ПУЭ · 7-е издание ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://legalacts.ru/doc/prikaz-minenergo-rossii-ot-04102022-n-1070-ob-utverzhdenii/">№ 1070 · Эксплуатация станций и сетей ↗</a>
    </details>`;
  }



  let topics=ebCatalog,bank=[],topicsBank=[],searchText=[];
  const sections=[...new Set(topics.map(t=>t.section))];
  const label='Тренировка · 50 вопросов';
  const indices=topics.map((_,i)=>i);
  const lessonLink=i=>'#lesson-'+(i+1);
  const back='<a href="#topics">← Все темы</a>';
  let state={lesson:0,done:[],saved:[],cards:[],practice:null};
  window.ebFinder?.(()=>topics.map((t,i)=>({title:t.title,section:t.section,done:state.done.includes(i)})),route);
  let filter='',bookmarks=false,offline=false,searchTimer;
  const scripts=new Map();
  function script(name){
    if(!scripts.has(name))scripts.set(name,new Promise((resolve,reject)=>{
      const el=document.createElement('script');
      el.onload=resolve;
      el.onerror=()=>{scripts.delete(name);el.remove();reject(Error(name));};
      el.src='assets/eb/'+name+'.js?v='+(['questions2','lessons','library'].includes(name)?'261226b':name==='coach'?'261226a':name==='cable'?'261222a':'261221d');
      document.head.append(el);
    }));
    return scripts.get(name);
  }
  let unmountCable,cableStyle;
  function showCable(host){
    if(!cableStyle)cableStyle=new Promise((resolve,reject)=>{
      const css=document.createElement('link');
      css.rel='stylesheet';
      css.href='assets/eb/cable.css?v=261222a';
      css.onload=resolve;
      css.onerror=()=>{css.remove();cableStyle=null;reject(Error('cable.css'));};
      document.head.append(css);
    });
    const text=host.textContent;
    Promise.all([script('cable'),cableStyle]).then(()=>{
      if(host.isConnected)unmountCable=ebCable(host);
    }).catch(()=>{host.textContent=text;});
  }
  async function material(){
    if(bank.length)return;
    await Promise.all(['library','group2','questions2','lessons','mentor'].map(script));
    await script('bank');
    if(bank.length)return;
    topics=academy.topics;bank=academy.bank;
    topicsBank=indices.map(i=>bank.filter(q=>q.topic===i));
  }
  const done=run=>run?.answers.length===50;
  function storageWarning(){warning.hidden=false;offline=true;}
  function load(){if(!offline)try{state=ebProgress.read(group);}catch{storageWarning();}}
  async function change(mutator,expected){
    if(!offline){
      try{
        const next=await ebProgress.updateCourse(expected,mutator);
        if(next){state=next;return true;}
        conflict();
        return false;
      }catch{storageWarning();}
    }
    mutator(state);
    return true;
  }
  function conflict(){
    load();
    const r=state.practice;
    display(`<div class="reading">${back}<section class="paper conflict" role="alert">
      <div class="over">Прогресс изменился</div><h1>Тренировка открыта в другой вкладке</h1>
      <p>${r?`Сохранено ответов · ${r.answers.length} из 50.`:'В другой вкладке попытку удалили.'} Изменения с этого экрана не записаны. Продолжайте в одной вкладке.</p>
      ${action('sync',r?(done(r)?'Открыть результат':'Продолжить с сохранённого места'):'К тренировке','dark')}
    </section></div>`);
  }
  function unavailable(){
    display(`<div class="reading">${back}<div class="paper"><h1>Материал не загрузился</h1><p>Проверьте соединение и попробуйте ещё раз. Сохранённые ответы остаются в браузере.</p>${action('reload','Повторить','dark')}</div></div>`);
  }
  try{document.documentElement.classList.toggle('large-reading',localStorage.getItem('ot-training:eb:large')==='1');}catch{}
  let readingObserver;
  const outlineKey=document.querySelector('.outline-key');
  function display(html) {
    // Только содержимое курса. Локальные данные участвуют через проверенные индексы.
    readingObserver?.disconnect();
    readingObserver=null;
    outlineKey.hidden=true;
    outlineKey.removeAttribute('aria-controls');
    outlineKey.onclick=null;
    unmountCable?.();unmountCable=null;
    ebShow.stop();
    view.innerHTML=html;
    ebFinish.decorate(view);
    view.querySelectorAll('.devices').forEach(el=>ebLessons.updateDevice(el,0));
    const h=view.querySelector('h1');
    document.title=h.textContent.trim()+' · II группа | Электробезопасность';
    h.tabIndex=-1;
    h.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  const action=(id,text,style='alt')=>`<button type="button" class="btn ${style}" data-action="${id}">${text}</button>`;
  const progress=(value,max)=>`<progress aria-label="Прогресс" max="${max}" value="${value}"></progress>`;
  const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ').trim();

  const terms=q=>norm([q.heading,q.title,q.explanation,q.example,q.tip,q.source,q.options[0]].join(' '));
  const savedLabel=()=>ebFinish.glyph(bookmarks?'catalog':'saved-list')+(bookmarks?'Все темы':'Закладки · '+state.saved.length);
  function contents() {
    const list=view.querySelector('#list');
    if(!list)return;
    const words=norm(filter).split(' ');
    view.querySelector('[data-action="clear"]').disabled=!filter&&!bookmarks;
    view.querySelectorAll('[data-query]').forEach(b=>b.setAttribute('aria-pressed',String(norm(b.dataset.query)===norm(filter))));
    if(filter.trim()&&!bank.length){
      material().then(contents,()=>{
        if(list.isConnected)list.insertAdjacentHTML('beforeend','<p>Полный поиск пока недоступен. Проверьте соединение.</p>');
      });
    }
    if(filter.trim()&&!searchText.length&&bank.length){
      searchText=topics.map((t,i)=>norm([t.title,t.section,t.summary,t.source,t.tip,t.body,t.example,t.rows,t.compare?.rows,ebMentor.index(i),...topicsBank[i].map(terms)].flat(2).join(' ')));
    }
    const hints=(bank.length?ebLessons.suggest(norm(filter)):[]).filter(i=>!bookmarks||state.saved.includes(i));
    const quick=hints.length?`<section class="suggest"><b>С чего начать</b>${hints.map(i=>`<a class="row" href="${lessonLink(i)}">${topics[i].title}<span>›</span></a>`).join('')}</section>`:'';
    const matches=indices.filter(i=>!hints.includes(i)&&(!bookmarks||state.saved.includes(i))&&
      words.every(word=>(searchText[i]||norm(topics[i].title+' '+topics[i].section)).includes(word)));
    const parts=sections.map((s,sectionIndex)=>{
      const ids=matches.filter(i=>topics[i].section===s);
      if(!ids.length)return '';
      return `<details class="chapter" ${filter||bookmarks||s===topics[state.lesson].section?'open':''}>
        <summary>${ebFinish.chapterIcon(sectionIndex)}<span>${s}</span><small>${ids.filter(i=>state.done.includes(i)).length} / ${ids.length}</small></summary>
        ${ids.map(i=>`<a class="row" href="${lessonLink(i)}"><span class="num ${state.done.includes(i)?'done':''}">${state.done.includes(i)?'✓':String(i+1).padStart(2,'0')}</span>${state.saved.includes(i)?ebFinish.glyph('saved-list'):''}<span>${topics[i].title} ${ebFinish.context(i,'')}</span><span>›</span></a>`).join('')}
      </details>`;
    });
    const hits=filter.trim()?bank.filter(q=>(!bookmarks||state.saved.includes(q.topic))&&words.every(w=>terms(q).includes(w))):[];
    const links=hits.length?`<details class="chapter" open><summary>Разборы вопросов · ${hits.length}</summary>${hits.map(q=>`<a class="row" href="#note-${q.id+1}">${q.heading}<span>›</span></a>`).join('')}</details>`:'';
    view.querySelector('#list').innerHTML=quick+links+parts.join('')||(bookmarks&&!state.saved.length?'<p class="empty">Откройте урок и нажмите «В закладки». Сохранённые темы появятся здесь.</p>':bank.length?'<p>Подходящих тем нет. Измените запрос или покажите все темы.</p>':'<p>Поиск по тексту…</p>');
  }
  // Номера совпадают с оглавлением. У каждого маршрута есть собственная ссылка.
  const plans=[
    {title:'Первая помощь',icon:8,lead:'Коллега у станка не отвечает',
      cue:'Можно ли подойти? Чем будут отличаться действия при сохранённом дыхании и при его отсутствии?',steps:[6,7,9,10]},
    {title:'Инструмент',icon:40,lead:'Нужно работать в сыром помещении',
      cue:'Какие условия меняют выбор инструмента? Сверьте класс и способ защиты, затем вспомните, что проверить до пуска.',steps:[14,3,41,4]},
    {title:'Защита',icon:15,lead:'Повреждена изоляция кабеля',
      cue:'Когда корпус может оказаться под напряжением? От чего защищают автомат и УЗО? Зачем различать N и PE?',steps:[15,16,17,18]},
    {title:'Бригада',icon:32,lead:'Вам предлагают выйти на замену',
      cue:'Какие документы и полномочия нужны? Определите, у кого есть право допуска и как проверить состав бригады.',steps:[29,31,33,34]}
  ];
  const planOf=(p,i)=>plans[p-1]?.steps.includes(i+1)?plans[p-1]:null;
  const planPage=(p,n)=>n?'#lesson-'+n+'-p'+p:'#plan-'+p;
  function planPanel(p){
    const plan=plans[p-1];
    const finished=plan.steps.filter(n=>state.done.includes(n-1)).length;
    return `<section class="workshop" aria-label="Подборки по рабочим ситуациям">
      <div class="workshop-choices">${plans.map(({title},i)=>`<a href="#plan-${i+1}" ${p===i+1?'aria-current="true"':''}>${title}</a>`).join('')}</div>
      <div class="workshop-grid">
        <div class="workshop-case"><div>${ebFinish.subject(plan.icon)}<span>Ситуация 0${p} / 04</span></div>
        <h2 tabindex="-1">${plan.lead}</h2><p>${plan.cue}</p></div>
        <div class="workshop-tasks"><div>Изучено тем <b>${finished} из ${plan.steps.length}</b></div>
        ${plan.steps.map((n,i)=>`<a href="${planPage(p,n)}"><b ${state.done.includes(n-1)?'class="read" aria-label="Изучено"':''}>${state.done.includes(n-1)?'✓':i+1}</b><span>${topics[n-1].title}</span>${ebFinish.glyph('chevron')}</a>`).join('')}
        <a class="workshop-go" href="#check-${p}">Вопросы по ситуации ${ebFinish.glyph('chevron')}</a></div>
      </div></section>`;
  }
  function home(p){
    const next=ebProgress.nextTopic(state,topics.length);
    const resume=state.opened||state.done.length||state.lesson;
    const run=state.practice;
    const learned=state.done.length;
    display(`<div class="dashboard">
      <section class="cover sky globe">
        <div class="snow-air" aria-hidden="true"></div>
        <div class="festoon" aria-hidden="true"><div class="fir"></div><div class="pendant"></div></div>
        <button type="button" class="let-snow" aria-label="Встряхнуть снежный шар" title="Нажмите или проведите по шару влево или вправо">
          <span class="shake-hint"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5Q0 11 5 17M19 5Q24 11 19 17M8 16a6.5 6.5 0 1 1 8 0l2 4H6zM8 16h8M12 7v5M9.5 9.5h5"/></svg>Встряхнуть шар</span>
        </button>
        <div class="cover-copy"><div class="eyebrow">II группа <span>до 1000 В</span></div>
          <h1>Электробезопасность</h1>
          <p>${learned?`Изучено тем · ${learned} из 43`:'Пять основных уроков для старта.'}<br>${run?(done(run)?`Последний результат · ${ebProgress.score(run)} из 50`:`Отвечено · ${run.answers.length} из 50`):'43 темы и 151 задание с объяснениями.'}</p>
          <div class="actions"><a class="btn" href="${lessonLink(Math.max(0,next))}">${next<0?'Повторить основы':!resume?'Начать с нуля':'К теме '+(next+1)} →</a>
          <a class="btn alt" data-icon="${run&&done(run)?'score':'practice'}" href="${run?'#training':'#test'}">${run?(done(run)?'Мой результат':'Продолжить тест'):'Тест · 50'}</a></div>
        </div>
      </section>
      <div class="shortcuts">
        ${action('catalog','Все 43 темы','link')}${action('search','Найти тему','link')}
        <a href="#guide">Разборы · 151</a>
        ${action('saved-list','Мои закладки','link')}
      </div>
      ${ebFinish.reminder(state)}
      ${ebFinish.route(state.done)}
      ${window.ebExample?.library(topics,12)||''}
      <a class="coach-link" href="#coach">
        <span class="coach-icon" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 9 16 3 29 9 16 15Z M3 15l13 6 13-6 M3 21l13 7 13-7"/></svg></span>
        <span><strong>Пять вопросов за раз</strong><small>${state.cards.some(Boolean)?'Верно · '+state.cards.filter(x=>x===1).length+' из 151':'Выберите тему и сразу разберите ответ'}</small></span><b>→</b></a>
      ${planPanel(p||1)}
      ${ebFinish.awards(state)}
      <div class="columns"><section class="paper catalog">
        <div class="split"><h2>Учебник</h2><strong>${learned} из 43</strong></div>
        ${progress(learned,43)}
        <div class="lookup">${ebFinish.glyph('search')}<input type="search" id="find" aria-label="Поиск по учебнику" maxlength="96" placeholder="Тема, ситуация или пункт"></div>
        <div class="queries">${['Ударило током','УЗО','Шаговое напряжение','Кабель'].map(s=>`<button type="button" data-query="${s}">${s}</button>`).join('')}</div>
        <div class="actions">${action('marks',savedLabel(),'link')}
        ${action('clear','Сбросить поиск','link')}</div><div id="list"></div></section>
        <aside>
        <section class="paper compass"><div class="over">Моё обучение</div>
          <h2>${resume?'Последняя тема':'С чего начать'}</h2>
          <a class="row" href="${lessonLink(state.lesson)}">${topics[state.lesson].title}<span>›</span></a>
          <a class="row" href="#lesson-5">Практикум по электротравме<span>›</span></a>
          <a class="row cable-link" href="#lesson-15">Кабель в разрезе<span>›</span></a>
          <a class="row" href="#lesson-16">Сравнение защитных аппаратов<span>›</span></a>
        </section>
        <section class="paper training-tile"><div class="over">Без анкеты и отправки</div><h2>${run?(done(run)?'Ваш результат':'Тренировка начата'):'Проверьте себя'}</h2>
          <p>${run?(done(run)?ebProgress.score(run)+' верных из 50':'Сохранено ответов · '+run.answers.length+' из 50'):'121 вопрос и 30 рабочих ситуаций. Для зачёта нужно не менее 47 верных ответов.'}</p>
          <a class="btn" href="${run?'#training':'#test'}">${run?(done(run)?'Посмотреть разбор':'Продолжить'):'К тренировке'} →</a></section>
        <p class="note">Закладки, изученные темы и последняя тренировка сохраняются в этом браузере.</p></aside>
      </div>${sources()}</div>`);
    const input=view.querySelector('#find');
    input.value=filter;
    input.oninput=()=>{filter=input.value;clearTimeout(searchTimer);searchTimer=setTimeout(contents,105);};
    contents();
    if(p){
      const box=view.querySelector('.workshop');
      box.querySelector('[aria-current]').focus({preventScroll:true});
      box.scrollIntoView({block:'start'});
      document.title=plans[p-1].lead+' · Ситуации | II группа';
    }
  }
  function graphic(u){
    const custom=ebLessons.graphic(topics.indexOf(u));
    if(custom)return custom;
    if(u.title==='Буквы и цвета на схемах')return `<figure class="scheme wires">
      <figcaption>Проводники по п. 1.1.29 ПУЭ</figcaption>
      <div><i aria-hidden="true"></i><b>N</b>Рабочий · голубой</div>
      <div><i class="pe" aria-hidden="true"></i><b>PE</b>Защитный · жёлто-зелёный</div>
      <div><i class="pen" aria-hidden="true"></i><b>PEN</b>Совмещённый · голубой с жёлто-зелёными концами</div>
    </figure>`;
    const steps=(name,labels)=>`<figure class="scheme"><figcaption>${name}</figcaption><ol>${labels.map(s=>`<li>${s}</li>`).join('')}</ol></figure>`;
    if(u.title==='Если нет нормального дыхания')return `<figure class="scheme"><figcaption>СЛР у взрослого</figcaption><div class="metrics"><b>100–120<small>в минуту</small></b><b>5–6 см<small>глубина</small></b><b>30 ꞉ 2<small>если умеете делать вдохи</small></b></div></figure>`;
    if(u.title.startsWith('Шесть мер')||u.title.startsWith('Подготовка места'))return steps('Общий порядок по п. 16.1',['Отключить и отсоединить','Исключить повторное включение','Вывесить запрещающие плакаты','Проверить отсутствие напряжения','Установить заземление','Обозначить заземление, установить необходимые ограждения и плакаты']);
    if(u.title.startsWith('Расстояния'))return `<table class="clearance"><caption>Расстояния в метрах · таблица 1</caption><thead><tr><th>Установка</th><th>Человек и инструмент</th><th>Механизм и груз</th></tr></thead><tbody><tr><th>ВЛ 0,4 кВ</th><td>0,6</td><td>1,0</td></tr><tr><th>Другие до 1 кВ</th><td>Без касания</td><td>1,0</td></tr><tr><th>1–35 кВ</th><td>0,6</td><td>1,0</td></tr></tbody></table>`;
    if(u.title.startsWith('От назначения'))return steps('Оперативный работник на новой должности · основные этапы',['Стажировка','Проверка знаний','Дублирование','Оформленный допуск']);
    if(u.title.startsWith('Вольты'))return steps('Расчёт тока для активной нагрузки',['Мощность P = 2 300 Вт','Напряжение U = 230 В','Ток I = P / U = 10 А']);
    return '';
  }
  function compare({compare}){
    if(!compare)return '';
    return `<figure class="compare"><figcaption>${compare.title}</figcaption>
      <dl>${compare.rows.map(([label,body,source])=>`<div><dt>${label}</dt>
        <dd>${body}<div class="norms">${ebLessons.reference(source)}</div></dd></div>`).join('')}</dl></figure>`;
  }
  function worked(q,n){
    return `<details class="worked" data-worked="${q.id+1}">
      <summary><span class="item-no">${String(n+1).padStart(2,'0')}</span><span>${q.heading}</span></summary>
      <p>${q.title}</p>${ebLessons.solution(q)}
      <div class="actions"><a href="#drill-${q.id+1}">Ответить самостоятельно →</a>
      <a href="#note-${q.id+1}">Открыть отдельно</a></div>
    </details>`;
  }
  function drill(q){
    const order=academy.shuffle([...q.options.keys()]);
    display(`<div class="reading coach"><div class="split"><a href="${lessonLink(q.topic)}">← К уроку</a><a href="#note-${q.id+1}">К разбору</a></div>
      <article class="paper"><div class="over">Самопроверка · без оценки</div><h1>${q.title}</h1>
      ${order.map((n,j)=>`<button class="response" type="button" data-single="${n}"><span>${'АБВГД'[j]}</span>${q.options[n]}</button>`).join('')}
      <div class="instant" tabindex="-1" hidden></div></article></div>`);
    const choices=view.querySelectorAll('[data-single]');
    choices.forEach(button=>button.onclick=()=>{
      const ok=button.dataset.single==='0';
      choices.forEach(el=>{
        el.disabled=true;
        el.classList.toggle('right',el.dataset.single==='0');
      });
      button.classList.toggle('miss',!ok);
      const box=view.querySelector('.instant');
      box.hidden=false;
      box.innerHTML=`<h2>${ok?'Верно':'Давайте разберём'}</h2>${ebLessons.solution(q)}
        <div class="actions"><button type="button" class="btn dark">Ещё раз</button><a href="#coach-${q.topic+1}">Тренировка по теме →</a></div>`;
      box.querySelector('button').onclick=()=>drill(q);
      box.focus();
    });
  }
  // Содержание выводится по реальным заголовкам. При смене урока отключаем наблюдение.
  function indexLesson(){
    const article=view.querySelector('article.lesson');
    const targets=[...article.querySelectorAll(':scope>.lesson-head h1,:scope>.bench,:scope>h2,:scope>.case,:scope>.situation,:scope>.related')];
    const nav=document.createElement('details');
    nav.className='outline';
    nav.open=matchMedia('(min-width:1060px)').matches;
    nav.id='lesson-outline';
    outlineKey.setAttribute('aria-controls',nav.id);
    nav.innerHTML='<summary>'+ebFinish.glyph('contents')+'В этом уроке</summary>';
    outlineKey.hidden=false;
    outlineKey.onclick=()=>{
      nav.open=true;
      nav.querySelector('summary').focus({preventScroll:true});
      nav.scrollIntoView({block:'start'});
    };
    const links=new Map();
    for(const node of targets){
      const b=document.createElement('button');
      b.type='button';
      b.textContent=node.matches('h1')?'Начало урока':node.matches('.bench')?'Пример с пояснением':node.matches('.case')?'На практике':node.matches('.situation')?'Самопроверка':node.matches('.related')?'Закрепить материал':node.textContent.trim();
      b.onclick=()=>{
        if(!matchMedia('(min-width:1060px)').matches)nav.open=false;
        node.tabIndex=-1;
        node.focus({preventScroll:true});
        (node.matches('h1')?article:node).scrollIntoView({block:'start'});
      };
      links.set(node,b);nav.append(b);
    }
    view.querySelector('.tools').after(nav);
    if('IntersectionObserver' in window){
      readingObserver=new IntersectionObserver(entries=>{
        for(const e of entries)if(e.isIntersecting){
          nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
          links.get(e.target).setAttribute('aria-current','location');
        }
      },{rootMargin:'-60px 0px -'+Math.floor(innerHeight*.45)+'px 0px'});
      targets.forEach(node=>readingObserver.observe(node));
    }
  }
  function bookmark(saved){
    return `<svg aria-hidden="true" width="18" height="19" viewBox="0 0 24 24" fill="${saved?'#ffcd56':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5z"/></svg>${saved?'В закладках':'В закладки'}`;
  }
  let earnedSteps=false;
  function lesson(i,p){
    const plan=planOf(p,i);
    const step=plan?.steps.indexOf(i+1);
    const u=topics[i], next=i+1<topics.length?lessonLink(i+1):'#test';
    state.lesson=i;
    change(s=>{s.lesson=i;s.opened=true;});
    display(`<div class="reading reader"><div class="split tools">${plan?`<a href="#plan-${p}">← К ситуации</a>`:`<a href="#topics-${i+1}">← ${bookmarks?'Закладки':filter.trim()?'К поиску':'Все темы'}</a>`}
      <button type="button" data-action="text-size" class="type-control" aria-label="Увеличенный текст урока" title="Увеличенный текст урока" aria-pressed="${document.documentElement.classList.contains('large-reading')}">Аа</button>
      <button type="button" class="btn link" data-action="star" aria-pressed="${state.saved.includes(i)}">${bookmark(state.saved.includes(i))}</button></div>
      <article class="paper lesson"><div class="lesson-head">${ebFinish.subject(i)}<div><div class="over">${i<5?`Шаг ${i+1} из 5 · II группа до 1000 В`:`${u.section} · Тема&nbsp;${i+1}&nbsp;из&nbsp;43 ${ebFinish.context(i,'')}`}</div><h1>${u.title}</h1>${window.ebExample?.position(i,i<5?5:43)||''}</div></div>${i<5?`<div class="steps-nav" aria-label="Основной курс">${topics.slice(0,5).map((t,j)=>`<a href="#lesson-${j+1}" aria-label="Шаг ${j+1}. ${t.title}" aria-current="${i===j?'step':'false'}" class="${state.done.includes(j)?'read':''}">${j+1}</a>`).join('')}</div>`:''}
        ${plan?`<a class="workshop-step" href="#plan-${p}">${plan.lead} · ${step+1} из ${plan.steps.length}</a>`:''}
        ${earnedSteps?ebFinish.ribbon(0):''}
      ${i===0?'<aside class="margin-rule"><b>Что даёт II группа</b><p>Проверка знаний подтверждает уровень подготовки. Конкретную работу поручают с учётом должности и условий допуска. Самостоятельно осматривать электроустановку с одной лишь II группой нельзя.</p><a target="_blank" rel="noopener noreferrer" href="https://www.consultant.ru/document/cons_doc_LAW_372952/f002825645c84a651180e58ed2ef07d95d32a468/">Приказ № 903н, пп. 3.4 и 3.5 ↗</a></aside>':''}
      ${topicsBank[i].length?action('worked',ebFinish.glyph('guide')+'К заданиям · '+topicsBank[i].length+' ↓','link'):''}
      ${window.ebExample?.(i)||''}
      ${ebMentor.before(i)}
      ${u.rows?`<p>${u.summary}</p>${graphic(u)}${compare(u)}<h2>Ключевые правила</h2>
        <p class="note">Раскройте ситуацию, чтобы увидеть правило и пример его применения.</p>
        ${action('reveal','Раскрыть все правила','link')}
        ${u.rows.map(([q,a,why])=>`<details class="concept"><summary>${q} ${ebFinish.context(-1,q+' '+a+' '+why)}</summary><strong>${a}</strong><p>${why}</p>${ebLessons.rule(i,u.source,q)}</details>`).join('')}`:
        graphic(u)+u.body.map((p,n)=>{
          const dot=p.indexOf('. ');
          const text=dot>0&&dot<85?`<h2>${p.slice(0,dot)} ${ebFinish.context(-1,p)}</h2><p>${p.slice(dot+2)}</p>`:`<p>${p}</p>`;
          return text+ebLessons.cite(i,n)+(i===1&&n===2?ebLessons.devices():'');
        }).join('')}
      <div class="case"><b>${u.rows?'На практике':'Ситуация на объекте'}</b><p>${u.tip||u.example}</p></div>
      <p class="note">${u.source}</p>
      ${i<5?ebLessons.caseStudy(i):''}
      ${ebMentor.after(i)}
      ${i===4?'<p class="note">Отметьте урок изученным. В учебнике появится ссылка на две новые ситуации для повторения через неделю. Дата сохраняется только в браузере.</p>':''}
      ${i<5||topicsBank[i].length?`<section class="related"><h2>Закрепите материал</h2><a class="btn alt" href="#coach-${i+1}">${i<5?'Пять вопросов по шагу':'Проверить себя по теме'} →</a>${topicsBank[i].length?`<h2 id="worked" tabindex="-1">Задания по теме · ${topicsBank[i].length}</h2><p class="note">Откройте разбор или раскройте все сразу, чтобы сравнить похожие условия. В каждом разборе есть пример и ссылка на норму.</p>${action('expand-worked','Все разборы по теме','link')}${topicsBank[i].map(worked).join('')}`:''}</section>`:''}
      <div class="actions pager"><a class="btn dark" href="#test">Тест · 50 вопросов</a>
      ${action('done',state.done.includes(i)?'Изучено ✓ · дальше':'Изучено · дальше →','')}</div>
      ${plan?`<div class="split pager"><a href="${planPage(p,plan.steps[step-1])}">← Назад</a><a href="${planPage(p,plan.steps[step+1])}">${topics[plan.steps[step+1]-1]?.title||'К ситуации'} →</a></div>`:
      `<div class="split pager">${i?`<a href="${lessonLink(i-1)}">← Назад</a>`:back}<a href="${next}">${topics[i+1]?.title||label} →</a></div>`}</article>${sources()}</div>`);
    indexLesson();
    const cable=view.querySelector('.cable');
    if(cable)showCable(cable);
    earnedSteps=false;
    if(filter.trim()&&i===38&&ebMentor.index(i).toLowerCase().includes(norm(filter))) {
      const section=view.querySelector('details.scope');
      if(section)section.open=true;
    }
  }


  const origin=q=>q.applied?'Рабочая ситуация':`По перечню · ${q.source.split(' · ')[0]} · вопрос ${q.number}`;
  let guideFilter='',guideFocus;
  const guideOpen=new Set();
  function noteLink(q) {
    return `<a class="row" href="#note-${q.id+1}"><span class="guide-index">${String(q.id+1).padStart(2,'0')}</span><span>${q.heading}${q.applied?' <small class="info-tag">Ситуация</small>':''}</span>${ebFinish.glyph('chevron')}</a>`;
  }
  function guide(){
    const refs=[...new Set(bank.map(q=>q.source.split(' · ')[0]))];
    const titles={'№ 796':'Работа с персоналом', '№ 903н':'Охрана труда', '№ 811':'Эксплуатация у потребителей', '№ 1070':'Станции и сети', 'ПУЭ':'Устройство электроустановок', '№ 220н':'Первая помощь'};
    display(`<div class="reading reference-book">${back}<section class="paper">
      <div class="over">Справочник · ${bank.length} разборов</div>
      <h1>Что проверяют в тесте</h1>
      <p>121 вопрос по перечню Ростехнадзора и 30 рабочих ситуаций. Попробуйте ответить сами или сразу откройте объяснение.</p>
      <div class="lookup">${ebFinish.glyph('search')}<input type="search" id="guide-search" maxlength="96" aria-label="Найти разбор" placeholder="Тема, пункт или № задания" autocomplete="off"></div>
      <div class="guide-tools"><span role="status" id="guide-count" aria-atomic="true"></span><button type="button" class="btn link" hidden>${ebFinish.glyph('close')} Сбросить</button></div>
      <div class="guide-list"></div>
      <details class="guide-info"><summary>Как устроен справочник</summary>
      <p class="note">Сверка 151 задания от 26 декабря 2026 г. Формулировки адаптированы для обучения. Номер задания в курсе может отличаться от номера вопроса в разделе V перечня. Для поиска задания введите его номер со знаком №, например № 15.</p></details>
      <a class="btn dark pager" href="#test">Тест · 50 вопросов →</a></section></div>`);
    const field=view.querySelector('#guide-search'),list=view.querySelector('.guide-list');
    const clear=view.querySelector('.guide-tools button'),count=view.querySelector('#guide-count');
    const data=refs.map(ref=>{
      const items=bank.filter(q=>q.source.startsWith(ref+' · ')).sort((a,b)=>a.heading.localeCompare(b.heading,'ru'));
      return {ref,items:items.map(q=>({q,text:norm(terms(q)+' '+titles[ref])}))};
    });
    function update(){
      guideFilter=field.value;
      const phrase=norm(guideFilter),words=phrase.replace(/^№\s*/, '№ ').trim().split(' ');
      const number=/^(?:№|#)\s*(\d{1,3})$/.exec(phrase);
      // «№ 8» обозначает задание, «№ 796» и «№ 811» — приказы.
      const index=number?Number(number[1]):null;
      let total=0;
      const groups=data.map(({ref,items})=>{
        const hits=items.filter(({q,text})=>index!==null&&index<=bank.length?q.id+1===index:words.every(w=>text.includes(w)));
        total+=hits.length;
        if(!hits.length)return '';
        return `<details class="chapter" data-ref="${ref}" ${phrase||guideOpen.has(ref)?'open':''}>
          <summary>${ebFinish.referenceIcon(ref)}<span><b>${ref}</b>${titles[ref]}</span><small>${hits.length}</small></summary>
          ${hits.map(({q})=>noteLink(q)).join('')}</details>`;
      });
      list.innerHTML=total?groups.join(''):'<p class="empty">Попробуйте другое слово или введите номер задания со знаком №.</p>';
      clear.hidden=!phrase;
      count.textContent=phrase?'Найдено · '+total+' из '+bank.length:'Выберите документ';
    }
    field.value=guideFilter;
    update();
    field.oninput=update;
    clear.onclick=()=>{field.value='';update();field.focus();};
    list.addEventListener('toggle',e=>{
      if(!e.target.matches('.chapter')||norm(guideFilter))return;
      if(e.target.open)guideOpen.add(e.target.dataset.ref);else guideOpen.delete(e.target.dataset.ref);
    },true);
    list.onclick=e=>{guideFocus=e.target.closest('a')?.hash;};
    if(guideFocus){
      const target=list.querySelector('a[href="'+guideFocus+'"]');
      guideFocus=null;
      if(target){
        target.closest('details').open=true;
        target.focus({preventScroll:true});target.scrollIntoView({block:'center'});
      }
    }
  }
  let reviewItem=null;
  function note(q) {
    const backToReview=reviewItem!==null&&done(state.practice)&&state.practice.order.includes(reviewItem);
    const returnLink=backToReview?'<a class="back-review" href="#training">← К ответу в тесте</a>':'<a href="#guide">← Справочник</a>';
    const list=topicsBank[q.topic];
    const next=list[list.indexOf(q)+1];
    display(`<div class="reading"><div class="split">${returnLink}${backToReview?'<a href="#guide">Все разборы →</a>':done(state.practice)?'<a href="#training">Мой результат →</a>':back}</div>
      <article class="paper study"><div class="lesson-head">${ebFinish.subject(q.topic)}<div><div class="over">Задание&nbsp;№&nbsp;${q.id+1} · ${origin(q)}</div><h1>${q.heading}</h1></div></div>
      <p>${q.title}</p>
      <div class="study-actions"><a class="try-first" href="#drill-${q.id+1}">Ответить самостоятельно</a></div>
      <details class="concept study-key" ${backToReview?'open':''}><summary>Ответ и объяснение</summary>${ebLessons.solution(q)}</details>
      <div class="actions pager"><a class="btn dark" href="${lessonLink(q.topic)}">К теме «${topics[q.topic].title}»</a>
      ${next?`<a href="#note-${next.id+1}">Следующий разбор →</a>`:'<a href="#guide">Все разборы →</a>'}</div></article></div>`);
  }

  async function startPractice(mixed=false){
    const r=state.practice;
    if(r&&!done(r)&&!confirm('Начать заново? Ответы предыдущей тренировки будут потеряны.'))return;
    const expected=JSON.stringify(r);
    const hash=location.hash;
    try{await material();}catch{return unavailable();}
    if(hash!==location.hash)return;
    const run=academy.createExam(mixed);
    run.revision=2;
    if(!await change(s=>{s.practice=run;},expected))return;
    if(location.hash==='#training')question();
    else location.hash='training';
  }
  const notice='47 из 50 — порог тренировки на портале. Результат не заменяет протокол комиссии и не присваивает группу.';
  function intro(){
    const r=state.practice;
    display(`<div class="reading modes-page">${back}<section class="paper test-intro">
      <div class="brief"><div>
      <div class="over">II группа · до 1000 В</div>
      <h1>Тренировка</h1>
      <p>Без анкеты и отправки данных. ${offline?'Ответы доступны до обновления страницы.':'Можно продолжить в этом браузере.'}</p></div>
      <figure class="scheme"><figcaption>Условия зачёта</figcaption><div class="metrics">
        <b>50<small>вопросов</small></b><b>47<small>верных для зачёта</small></b><b>3<small>ошибки максимум</small></b></div></figure></div>
      ${r?`<div class="case"><b>${r.order.some(id=>id>=121)?'Смешанный тест':'Тест по перечню'}</b><br>${done(r)?`Верных ответов · ${ebProgress.score(r)} из 50`:`Сохранено ответов · ${r.answers.length} из 50`}
        <div class="actions"><a class="btn dark" href="#training">${done(r)?'Результат и разбор':'Продолжить'} →</a>${action('clear-practice','Удалить тренировку','link')}</div></div>`:''}
      <h2>Выберите формат</h2>
      <div class="modes">
        <button type="button" class="format" data-action="practice"><span class="mode-art list-art" aria-hidden="true"></span><span><b>По перечню</b><small>50 из 121 вопроса по темам перечня Ростехнадзора</small></span></button>
        <button type="button" class="format" data-action="mixed"><span class="mode-art case-art" aria-hidden="true"></span><span><b>С рабочими ситуациями</b><small>40 вопросов и 10 из 30 задач на применение правил</small></span></button>
      </div>
      <a href="#coach">По 5 вопросов с разбором&nbsp;→</a>
      <p>Выберите один ответ. Вопросы и варианты перемешиваются. Время не ограничено. Отметьте трудные вопросы флажком, чтобы найти их в разборе после теста.</p>
      <p class="note">Это условия портала. Состав заданий и порог на проверке знаний могут отличаться. Тренировка не присваивает группу.</p>
      <details class="concept"><summary>Как выбираются вопросы из 121</summary>
      <p>Минимум 6 вопросов по первой помощи, 4 по организации работ, 3 по защите в сети, 2 по инструменту и освещению и 1 по безопасности на месте. В обычной тренировке ещё 34 выбираются случайно из оставшихся. В смешанной к этим 16 добавляются 24 вопроса по перечню и 10 авторских задач. Повторов нет. Порядок вопросов и ответов перемешивается.</p></details>
      <a href="#guide">Все разборы →</a></section></div>`);
  }
  function question(){
    const r=state.practice;
    if(!r)return intro();
    if(done(r))return summary(r);
    const expected=JSON.stringify(r);
    const i=r.answers.length;
    const q=bank[r.order[i]];
    display(`<div class="reading">
      <form class="paper quiz" aria-labelledby="prompt" autocomplete="off"><div class="quiz-status">
      <div class="split quiz-count"><b>Вопрос ${i+1} из 50</b><span class="answered">Отвечено ${i} из 50</span><a href="#test" class="pause">Пауза</a></div>
      <div class="quiz-track">${progress(i,50)}<span aria-hidden="true"></span></div></div>
      ${q.applied?'<div class="over">Рабочая ситуация</div>':''}<h1 id="prompt">${q.title}</h1>
      ${r.variants[i].map((v,index)=>`<label><b class="letter">${"АБВГД"[index]}</b><input type="radio" name="answer" required value="${v}"><span>${q.options[v]}</span></label>`).join('')}
      <div class="answer-bar"><div id="draft-note" class="draft-note" role="status"></div>
      <div class="actions quiz-end">${ebStudy.toggle()}<button class="btn dark" type="submit" aria-describedby="draft-note" disabled>${i===49?'Завершить тест':'Ответить →'}</button></div></div>
      <details class="stop-run"><summary>Управление попыткой</summary>Ответы сохраняются в этом браузере, если хранилище доступно. ${action('cancel','Отменить попытку','link')}</details>
      </form></div>`);
    const form=view.querySelector('form'),marked=ebStudy.bind(form,r,2);
    if(i>0)form.querySelector('.quiz-track').style.setProperty('--lit',(2*i-1)+'%');
    form.onsubmit=async e=>{
      e.preventDefault();
      const answer=new FormData(e.target).get('answer'),flagged=marked();
      if(answer===null||r.answers.length!==i||!r.variants[i].includes(Number(answer)))return;
      form.querySelector('button[type=submit]').disabled=true;
      if(!await change(s=>{
        ebStudy.remember(s.practice,flagged);
        s.practice.answers.push(Number(answer));
        if(done(s.practice)&&ebProgress.score(s.practice)===50)s.perfect=true;
      },expected)||!form.isConnected)return;
      if(done(state.practice))summary(state.practice,true);
      else question();
    };
  }
  function breakdown(entries){
    const rows=sections.map(section=>{
      const items=entries.filter(({q})=>topics[q.topic].section===section);
      if(!items.length)return '';
      const correct=items.filter(({a})=>a===0).length;
      return `<div class="skill ${correct===items.length?'complete':''}">
        <span>${section}</span><b>${correct} из ${items.length}</b>
        <progress value="${correct}" max="${items.length}" aria-label="${section}"></progress></div>`;
    });
    return `<details class="concept distribution"><summary>Верные ответы по разделам</summary>${rows.join('')}</details>`;
  }
  // Разбор доступен в обоих режимах. Не меняет сохранённые ответы и не вызывает отправку.
  function review(container,entries,expected){
    const queue=academy.shuffle(entries.filter(x=>x.a!==0).map(x=>x.q));
    if(!queue.length)return;
    const begin=container.querySelector('button');
    begin.onclick=()=>{
      let i=0,correct=0;
      const render=async()=>{
        const q=queue[i];
        if(!q){
          container.replaceChildren(begin);
          begin.textContent='Повторить ошибки ещё раз';
          const message=document.createElement('p');
          message.textContent=`Верно при повторении · ${correct} из ${i}. Исходная оценка сохранена.`;
          container.prepend(message);
          if(correct===i && await change(s=>{s.corrected=true;},expected) && container.isConnected){
            message.insertAdjacentHTML('afterend',ebFinish.ribbon(2));
          }
          if(begin.isConnected)begin.focus();
          return;
        }
        const order=academy.shuffle([...q.options.keys()]);
        container.innerHTML=`<div class="over">Повторение · ${i+1} из ${queue.length} · без записи</div>
          <h3 tabindex="-1">${q.title}</h3>
          ${order.map(n=>`<button type="button" class="response" data-option="${n}">${q.options[n]}</button>`).join('')}
          <div class="feedback" role="status"></div><button class="btn dark" type="button" hidden>${i+1===queue.length?'Итог повторения':'Следующий вопрос →'}</button>`;
        container.querySelector('h3').focus();
        const choices=container.querySelectorAll('.response');
        choices.forEach(button=>button.onclick=()=>{
          const ok=button.dataset.option==='0';
          if(ok)correct++;
          choices.forEach(b=>{
            b.disabled=true;
            b.classList.toggle('right',b.dataset.option==='0');
          });
          button.classList.toggle('miss',!ok);
          container.querySelector('.feedback').innerHTML=`<b>${ok?'Верно':'Разберём выбор'}</b>${ebLessons.solution(q)}`;
          const next=container.querySelector('.btn');
          next.hidden=false;
          next.onclick=()=>{i++;render();};
        });
      };
      render();
    };
  }
  function summary(r,fresh=false){
    const score=ebProgress.score(r);
    const entries=r.order.map((id,i)=>({q:bank[id],i,a:r.answers[i]})).sort((a,b)=>Number(a.a===0)-Number(b.a===0));
    const passed=score>=47;
    const critical=entries.filter(({a,q})=>a&&[7,8,13,29,80,89,103,104,121,122,123,124,125,126,128].includes(q.id));
    const total=50-score;
    const missed=entries.filter(x=>x.a);
    const mistakes=[...new Set(missed.map(x=>x.q.topic))];
    const card=({q,i,a})=>`<details data-reviewed="${q.id}" class="concept answered-item ${a?'incorrect':'correct'}" ${a?'open':''}><summary><span><b class="answer-state">${ebFinish.glyph(a?'close':'check')}${a?'Ошибка':'Верно'} · ${i+1}</b>${q.title}</span></summary>
      <div class="case ${a===0?'ok':'wrong'}">${a&&r.revision===2?`<p>Ваш выбор<br>${q.options[a]}</p>`:''}
      ${ebLessons.solution(q)}</div>
      <a href="#note-${q.id+1}">Повторить · ${q.heading} →</a></details>`;
    const correct=entries.filter(x=>!x.a).map(card).join('');
    display(`<div class="reading result">${back}<section class="paper">
    <div class="outcome ${passed?'pass':'repeat'}">
      <div class="outcome-copy">
        <div class="over">${r.order.some(id=>bank[id].applied)?'Смешанный тест':'Тренировка'} · II группа · до 1000&nbsp;В</div>
        <h1>${passed?'Зачёт':'Не зачтено'}<span> · </span><b>${score} из 50</b></h1>
        <p>${passed?(score===50?'Без единой ошибки! Вы ответили верно на все 50 вопросов.':'Поздравляем! Тренировка зачтена.'):(score===46?'До зачёта не хватило одного верного ответа. Разберите ошибки и попробуйте ещё раз.':'Разберите ошибки и попробуйте ещё раз. Для зачёта нужно 47 верных ответов.')}</p>
        <div class="stats"><b>${score*2}% верно</b><b>Ошибок · ${total}</b><b>Допускается · 3</b></div>
      </div>
      ${passed?`<div class="spark-stage">
        <div class="medal">
          <div class="medallion">${ebFinish.badge(4)}</div>
          <button type="button" class="replay" aria-label="Повторить салют" title="Повторить салют"><span aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8.5 8.5 0 1 1 2 8M4 4v6h6"/></svg>
          </span></button>
        </div>
      </div>`:`<div class="medal">${ebFinish.badge(5)}</div>`}
      <div class="quiz-track complete" aria-hidden="true">${progress(50,50)}</div>
    </div>
    ${score===50?ebFinish.ribbon(1)+`<div class="next-week">${state.reviewAt?ebFinish.reminder(state):action('schedule','Вернуться через неделю','')}</div>`:''}
    ${total?`<button type="button" class="btn discuss" data-action="mistakes">${ebStudy.reviewLabel(total)} ↓</button>`:''}
    ${ebStudy.list(r,bank)}
    ${critical.length?`<section class="priority"><b>Повторите в первую очередь</b>${critical.map(({q})=>`<a href="#note-${q.id+1}">${q.heading} →</a>`).join('')}<a href="#lesson-5">Практикум по электротравме →</a></section>`:''}
    ${r.revision!==2?'<p class="note">Тренировка начата до обновления формулировок. Балл сохранён. Ниже приведены актуальные варианты и объяснения.</p>':''}
    <p class="note result-note">Без отправки данных. ${notice}</p>
    <div class="actions pager">${action(r.order.some(id=>bank[id].applied)?'mixed':'practice','Новая тренировка',score===50?'alt':'dark')}<a href="#test">Сменить формат</a><a href="#guide">Справочник</a>
      ${action('print','Печать','link')}${action('clear-practice','Удалить тренировку','link')}</div>
    ${mistakes.length?`<section class="related"><h2>Что повторить</h2>${mistakes.map(i=>`<a class="row" href="${lessonLink(i)}">${topics[i].title}<span>›</span></a>`).join('')}</section>`:''}
    ${breakdown(entries)}
    ${mistakes.length?`<section class="review-box"><button type="button" class="btn dark">Повторить ошибки · ${50-score}</button></section>`:''}
    <h2 tabindex="-1" id="answers">Разбор ответов</h2><p class="note">${score<50?'Ошибки показаны первыми.':'Откройте любой вопрос для разбора.'}</p>
    ${missed.map(card).join('')}
    ${total&&score?`<details class="chapter correct-answers"><summary><span>Верные ответы</span> <small>${score}</small></summary>${correct}</details>`:correct}
    </section></div>`);
    ebStudy.connect(view,r,id=>view.querySelector('[data-reviewed="'+id+'"]'));
    if(reviewItem!==null){
      const target=view.querySelector('[data-reviewed="'+reviewItem+'"]');
      reviewItem=null;
      if(target){
        const chapter=target.closest('.chapter');
        if(chapter)chapter.open=true;
        target.open=true;
        target.querySelector('summary').focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      }
    }
    if(mistakes.length)review(view.querySelector('.review-box'),entries,JSON.stringify(r));
    if(passed)ebShow.result(view.querySelector('.spark-stage'),fresh);
  }
  view.addEventListener('click',async e=>{
    const noteLink=e.target.closest('.result a[href^="#note-"]');
    if(noteLink)reviewItem=Number(noteLink.hash.slice(6))-1;
    const scenario=e.target.closest('[data-scenario]');
    if(scenario){
      ebMentor.choose(scenario);
      const status=view.querySelector('#weekly');
      if(!status||!state.reviewAt||state.reviewAt>Date.now())return;
      const due=state.reviewAt;
      scenario.closest('[data-case]').dataset.due=String(due);
      const solved=[...view.querySelectorAll('.exercise')].filter(el=>el.dataset.correct==='true'&&Number(el.dataset.due)===due);
      if(solved.length<2){status.textContent='Верно · '+solved.length+' из 2. Можно попробовать ещё раз.';return;}
      await change(s=>{
        if(s.reviewAt!==due||Date.now()<due)return;
        s.reviewDone=Date.now();
        delete s.reviewAt;
        if(ebWinter.winterDate())s.winterReview=true;
      });
      if(status.isConnected)status.innerHTML=ebFinish.weekly(state);
      return;
    }
    const choice=e.target.closest('[data-choice]');
    if(choice)return ebLessons.respond(choice,Number(location.hash.split('-')[1])-1);
    const toggle=e.target.closest('[data-event]');
    if(toggle)return ebLessons.updateDevice(toggle.closest('.devices'),Number(toggle.dataset.event));
    const query=e.target.closest('[data-query]');
    if(query){
      filter=query.getAttribute('aria-pressed')==='true'?'':query.dataset.query;
      view.querySelector('#find').value=filter;
      contents();return;
    }
    const button=e.target.closest('button[data-action]');
    if(!button)return;
    const cmd=button.dataset.action,i=Number(location.hash.split('-')[1])-1;
    if(cmd==='text-size'){
      const large=document.documentElement.classList.toggle('large-reading');
      button.setAttribute('aria-pressed',String(large));
      try{localStorage.setItem('ot-training:eb:large',large?'1':'0');}catch{}
      return;
    }
    if(cmd==='schedule'){
      await change(schedule,JSON.stringify(state.practice));
      if(button.isConnected){
        const box=button.parentElement;
        box.innerHTML=ebFinish.reminder(state);
        box.querySelector('a').focus();
      }
      return;
    }
    if(['catalog','search','saved-list'].includes(cmd)){
      const input=view.querySelector('#find');
      if(cmd!=='search'){
        bookmarks=cmd==='saved-list';filter='';input.value='';
        view.querySelector('[data-action="marks"]').innerHTML=savedLabel();
        contents();
      }
      if(cmd==='search')input.focus({preventScroll:true});
      view.querySelector('.catalog').scrollIntoView();return;
    }
    if(cmd==='mistakes'){
      const h=view.querySelector('#answers');h.focus({preventScroll:true});h.scrollIntoView();return;
    }
    if(cmd==='reload')return route();
    if(cmd==='sync'){
      if(location.hash==='#training'&&state.practice)return route();
      if(location.hash==='#test')return route();
      location.hash='test';return;
    }
    if(cmd==='marks'||cmd==='clear'){
      bookmarks=cmd==='marks'?!bookmarks:false;
      if(cmd==='clear'){filter='';bookmarks=false;}
      view.querySelector('#find').value=filter;
      view.querySelector('[data-action="marks"]').innerHTML=savedLabel();
      contents();return;
    }
    if(cmd==='star'){
      const add=!state.saved.includes(i);
      await change(s=>{s.saved=s.saved.filter(j=>j!==i);if(add)s.saved.push(i);});
      button.setAttribute('aria-pressed',String(state.saved.includes(i)));
      button.innerHTML=bookmark(state.saved.includes(i));
    }
    if(cmd==='worked'){
      const h=view.querySelector('#worked');
      h.focus({preventScroll:true});h.scrollIntoView();return;
    }
    if(cmd==='expand-worked'){
      const items=[...view.querySelectorAll('.worked')],open=items.some(el=>!el.open);
      items.forEach(el=>{el.open=open;});
      button.textContent=open?'Свернуть все разборы':'Все разборы по теме';
      return;
    }
    if(cmd==='reveal'){
      const items=[...view.querySelectorAll('.concept')],open=items.some(el=>!el.open);
      items.forEach(el=>{el.open=open;});
      button.textContent=open?'Свернуть правила':'Раскрыть все правила';
    }
    if(cmd==='done'){
      await change(s=>{
        if(!s.done.includes(i)){
          s.done.push(i);
          earnedSteps=i<5&&[0,1,2,3,4].every(n=>s.done.includes(n));
        }
        if(i===4&&!s.reviewDone)schedule(s);
      });
      const p=Number(location.hash.split('-p')[1]),plan=planOf(p,i);
      if(button.isConnected)location.hash=plan?planPage(p,plan.steps[plan.steps.indexOf(i+1)+1]):i+1<topics.length?lessonLink(i+1):'#test';
    }
    if(cmd==='practice'||cmd==='mixed')return startPractice(cmd==='mixed');
    if(cmd==='clear-practice'||cmd==='cancel'){
      if(!confirm('Удалить тренировку на этом устройстве?'))return;
      if(!await change(s=>{s.practice=null;},JSON.stringify(state.practice)))return;
      if(location.hash==='#test')intro();else location.hash='test';
    }
    if(cmd==='print')window.print();
  });
  function schedule(s){
    if(s.reviewAt)return;
    const day=new Date();
    day.setDate(day.getDate()+7);
    s.reviewAt=day.getTime();
  }
  async function route(){
    clearTimeout(searchTimer);
    load();
    const hash=location.hash;
    if(!/^#(?:note-\d+|training)$/.test(hash))reviewItem=null;
    if(hash==='#recall'){
      try{await script('mentor');}catch{if(hash===location.hash)unavailable();return;}
      if(hash===location.hash)display(ebMentor.recall(ebFinish.weekly(state)));
      return;
    }
    if(['#test','#consent','#profile','#exam'].includes(hash)||hash.startsWith('#practice-'))return intro();
    const catalog=/^#topics(?:-(\d+))?$/.exec(hash);
    if(catalog){
      if(!catalog[1]){filter='';bookmarks=false;}
      home();
      const current=view.querySelector('#list a[href="#lesson-'+Number(catalog[1])+'"]');
      if(current){
        const section=current.closest('details');
        if(section)section.open=true;
        current.setAttribute('aria-current','location');
        current.focus({preventScroll:true});
        current.scrollIntoView({block:'center'});
      }else{
        const title=view.querySelector('.catalog h2');
        title.tabIndex=-1;
        title.focus({preventScroll:true});
        view.querySelector('.catalog').scrollIntoView({block:'start'});
      }
      return;
    }
    const p=Number(/^#plan-(\d+)$/.exec(hash)?.[1]);
    if(plans[p-1]){
      const current=view.querySelector('.workshop');
      if(!current)return home(p);
      current.outerHTML=planPanel(p);
      const next=view.querySelector('.workshop');
      next.querySelector('[aria-current]').focus({preventScroll:true});
      if(next.getBoundingClientRect().top<65)next.scrollIntoView({block:'start'});
      document.title=plans[p-1].lead+' · Ситуации | II группа';
      return;
    }
    const check=Number(/^#check-(\d+)$/.exec(hash)?.[1]);
    const plan=plans[check-1];
    const match=/^#(lesson|note|drill)-(\d+)(?:-p(\d+))?$/.exec(hash);
    const coach=/^#coach(?:-(\d+))?$/.exec(hash);
    if(match||coach||plan||hash==='#training'||hash==='#guide'){
      if(!bank.length){
        view.innerHTML='<p role="status">Загружаем учебный материал…</p>';
        try{await material();}catch{if(hash===location.hash)unavailable();return;}
        if(hash!==location.hash)return;
        load();
      }
      if(coach||plan){
        try{await script('coach');}catch{if(hash===location.hash)unavailable();return;}
        if(hash===location.hash)ebCoach({display,view,state,change,origin,topic:Number(coach?.[1])-1,plan,check});
        return;
      }
      if(hash==='#guide')return guide();
      if(hash==='#training')return question();
      const i=Number(match[2])-1;
      if(match[1]==='lesson'&&topics[i])return lesson(i,Number(match[3]));
      if(match[1]==='note'&&bank[i])return note(bank[i]);
      if(match[1]==='drill'&&bank[i])return drill(bank[i]);
    }
    home();
  }
  window.addEventListener('storage',e=>{
    if(offline||e.key!==null&&e.key!=='ot-training:eb:v1:2:pdf')return;
    if(!view.querySelector('.quiz,.result,.test-intro,.conflict'))return;
    const previous=JSON.stringify(state.practice);
    load();
    if(previous!==JSON.stringify(state.practice))conflict();
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('pageshow',e=>{if(e.persisted)route();});
  route();
})();
