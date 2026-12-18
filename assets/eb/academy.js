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
      <p>Материалы для сверки · 17 декабря 2026 года. Номера пунктов без указания приказа относятся к Правилам № 903н.</p>
      ${references.map(([id, title]) => `<a target="_blank" rel="noopener noreferrer" href="https://www.consultant.ru/document/cons_doc_LAW_${id}/">${title} ↗</a>`).join('')}
      <a target="_blank" rel="noopener noreferrer" href="https://82.mchs.gov.ru/deyatelnost/poleznaya-informaciya/rekomendacii-naseleniyu/esli-vy-obnaruzhili-oborvannye-elektricheskie-provoda">МЧС · Оборванные провода ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://mchs.gov.ru/deyatelnost/bezopasnost-grazhdan/serdechno-legochnaya-reanimaciya-slr_3">МЧС · Сердечно-лёгочная реанимация ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://docs.cntd.ru/document/1200193070">ГОСТ Р 50571.4.41-2022 · Защита от поражения током ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://openstax.org/books/physics/pages/19-1-ohms-law">OpenStax · Закон Ома (на английском) ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://ips-energo.ru/upload/NTD/pue_7_izd.pdf">ПУЭ · 7-е издание ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://e-ecolog.ru/docs/lO14NwRy3v_UzbGt_Macp/full">№ 1070 · Эксплуатация станций и сетей ↗</a>
      ${group === 2 ? '<a href="assets/Electrical%20safety%20group%202.pdf" target="_blank" rel="noopener noreferrer">Дополнительное пособие портала · PDF, 129 стр. ↗</a><p>Для нормативных требований сверяйтесь с действующими приказами.</p>' : ''}
    </details>`;
  }



  const {topics,bank,createExam}=academy;
  const sections=[...new Set(topics.map(t=>t.section))];
  const aid='Первая помощь';
  const firstAid=topics.findIndex(t=>t.section===aid);
  const label='Тест · 50 вопросов';
  const caveat='Подготовка для персонала потребителей до 1000 В. Разберите рабочие ситуации, повторите первую помощь и проверьте знания.';
  const indices=topics.map((_,i)=>i);
  const lessonLink=i=>'#lesson-'+(i+1);
  const back='<a href="#materials">← Все темы</a>';
  const storageWarning=()=>{warning.hidden=false;};
  let state={lesson:0,done:[],saved:[],exam:null};
  let filter='', bookmarks=false;
  const topicsBank=indices.map(i=>bank.filter(q=>q.topic===i));
  const save=()=>{try{ebProgress.save(group,state);}catch{storageWarning();}};
  function load(){try{state=ebProgress.read(group);}catch{storageWarning();}}
  function display(html) {
    // Только содержимое курса. Локальные данные участвуют через проверенные индексы.
    view.innerHTML=html;
    const h=view.querySelector('h1');
    h.tabIndex=-1;
    h.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  const action=(id,text,style='alt')=>`<button type="button" class="btn ${style}" data-action="${id}">${text}</button>`;
  const progress=(value,max)=>`<progress aria-label="Прогресс" max="${max}" value="${value}"></progress>`;
  const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ').trim();

  const terms=q=>norm([q.heading,q.title,q.explanation,q.source,q.options[0]].join(' '));
  const searchText=topics.map((t,i)=>norm([t.title,t.section,t.summary,t.source,t.tip,t.body,t.example,t.rows,...topicsBank[i].map(terms)].flat(2).join(' ')));
  function contents() {
    const matches=indices.filter(i=>(!bookmarks||state.saved.includes(i))&&
      norm(filter).split(' ').every(word=>searchText[i].includes(word)));
    const parts=sections.map(s=>{
      const ids=matches.filter(i=>topics[i].section===s);
      if(!ids.length)return '';
      return `<details class="chapter" ${filter||bookmarks||s===topics[state.lesson].section?'open':''}>
        <summary>${s} <small>${ids.filter(i=>state.done.includes(i)).length} / ${ids.length}</small></summary>
        ${ids.map(i=>`<a class="row" href="${lessonLink(i)}"><span class="num ${state.done.includes(i)?'done':''}">${state.done.includes(i)?'✓':String(i+1).padStart(2,'0')}</span>${state.saved.includes(i)?'★ ':''}${topics[i].title}<span>›</span></a>`).join('')}
      </details>`;
    });
    const hits=filter.trim()?bank.filter(q=>(!bookmarks||state.saved.includes(q.topic))&&norm(filter).split(' ').every(w=>terms(q).includes(w))):[];
    const links=hits.length?`<details class="chapter" open><summary>Разборы вопросов · ${hits.length}</summary>${hits.map(q=>`<a class="row" href="#note-${q.id+1}">${q.heading}<span>›</span></a>`).join('')}</details>`:'';
    view.querySelector('#list').innerHTML=links+parts.join('')||'<p>Подходящих тем нет. Измените запрос или покажите все темы.</p>';
  }
  function home(){
    const next=state.done.includes(state.lesson)?indices.find(i=>!state.done.includes(i))??state.lesson:state.lesson;
    display(`<div>
      <section class="banner"><div><div class="over">Учебник и тренажёр · ${topics.length} темы</div>
      <h1>${roman} группа</h1><p>${caveat}</p>
      <div class="actions"><a class="btn" href="${lessonLink(next)}">${state.done.length||state.lesson?'Продолжить':'Начать обучение'} →</a>
      <a class="btn alt" href="#test">${label}</a><a href="#guide">Разборы · ${bank.length}</a></div></div>
      <img alt="" src="assets/eb/meter.svg"></section>
      <div class="columns"><section class="paper catalog">
        <div class="split"><h2>Учебник</h2><strong>${state.done.length} из ${topics.length}</strong></div>
        ${progress(state.done.length,topics.length)}
        <input type="search" id="find" aria-label="Поиск по учебнику" placeholder="Тема, термин или пункт правил">
        <div class="actions">${action('marks',bookmarks?'Показать все темы':'★ Закладки · '+state.saved.length,'link')}
        ${action('clear','Сбросить поиск','link')}</div><div id="list"></div></section>
        <aside><section class="paper rescue"><div class="over">Экстренная помощь · 112</div><h2>Первая помощь</h2>
          <p>Как действовать при электротравме, остановить кровотечение и распознать остановку дыхания.</p>
          <div class="actions"><a class="btn dark" href="${lessonLink(firstAid)}">К алгоритму →</a></div></section>
        <section class="paper"><div class="over">Случайная выборка</div><h2>${label}</h2>
          <p>50 случайных вопросов из ${bank.length}. Для зачёта нужно 47 верных ответов. Незавершённый тест можно продолжить.</p>
          <div class="actions"><a class="btn" href="#test">${state.exam?'Моя попытка':'Перейти к тесту'} →</a></div></section>
        <p class="note">Закладки, изученные темы и последняя попытка сохраняются в этом браузере.</p>
        </aside></div>${sources()}</div>`);
    const input=view.querySelector('#find');
    input.value=filter;
    input.oninput=()=>{filter=input.value; contents();};
    contents();
  }
  function graphic(u){
    const steps=(name,labels)=>`<figure class="scheme"><figcaption>${name}</figcaption><ol>${labels.map(s=>`<li>${s}</li>`).join('')}</ol></figure>`;
    if(u.section===aid && [topics[firstAid],topics[firstAid+1]].includes(u))
      return steps('Если взрослый пострадал от тока',['Безопасность и прекращение воздействия тока','Обзорный осмотр и остановка наружного кровотечения','Проверка сознания. Нет реакции — открыть дыхательные пути и проверить дыхание до 10 секунд'])+
        `<div class="fork"><div><b>Без сознания, дышит нормально</b>Вызвать 112. Повернуть на бок, если позволяет травма, и следить за дыханием.</div><div><b>Нет сознания и нормального дыхания</b>Вызвать 112, начать СЛР, использовать АНД при наличии. Следовать подсказкам диспетчера.</div></div>`;
    if(u.title==='Если нет нормального дыхания')return `<figure class="scheme"><figcaption>СЛР у взрослого</figcaption><div class="metrics"><b>100–120<small>в минуту</small></b><b>5–6 см<small>глубина</small></b><b>30 ꞉ 2<small>если умеете делать вдохи</small></b></div></figure>`;
    if(u.title.startsWith('Шесть мер')||u.title.startsWith('Подготовка места'))return steps('Общий порядок по п. 16.1',['Отключить и отсоединить','Исключить повторное включение','Вывесить запрещающие плакаты','Проверить отсутствие напряжения','Установить заземление','Обозначить заземление, установить необходимые ограждения и плакаты']);
    if(u.title.startsWith('Расстояния'))return `<table><caption>Таблица 1 · выдержка, метры</caption><thead><tr><th>Установка</th><th>Человек и инструмент</th><th>Механизм и груз</th></tr></thead><tbody><tr><th>ВЛ 0,4 кВ</th><td>0,6</td><td>1,0</td></tr><tr><th>Другие до 1 кВ</th><td>Без касания</td><td>1,0</td></tr><tr><th>1–35 кВ</th><td>0,6</td><td>1,0</td></tr></tbody></table>`;
    if(u.title.startsWith('От назначения'))return steps('Оперативный работник на новой должности · основные этапы',['Стажировка','Проверка знаний','Дублирование','Оформленный допуск']);
    if(u.title.startsWith('Вольты'))return steps('Расчёт тока для активной нагрузки',['Мощность P = 2 300 Вт','Напряжение U = 230 В','Ток I = P / U = 10 А']);
    return '';
  }
  function lesson(i){
    const u=topics[i], next=i+1<topics.length?lessonLink(i+1):'#test';
    state.lesson=i; save();
    display(`<div class="reading"><div class="split">${back}${action('star',state.saved.includes(i)?'★ В закладках':'☆ В закладки','link')}</div>
      <article class="paper"><div class="over">${u.section} · ${i+1} / ${topics.length}</div><h1>${u.title}</h1>
      ${u.rows?`<p>${u.summary}</p>${graphic(u)}<h2>Ключевые правила</h2>
        <p class="note">Раскройте ситуацию, чтобы увидеть правило и пример его применения.</p>
        ${action('reveal','Раскрыть все правила','link')}
        ${u.rows.map(([q,a,why])=>`<details class="concept"><summary>${q}</summary><strong>${a}</strong><p>${why}</p></details>`).join('')}`:
        graphic(u)+u.body.map(p=>{const dot=p.indexOf('. ');return dot>0&&dot<85?`<h2>${p.slice(0,dot)}</h2><p>${p.slice(dot+2)}</p>`:`<p>${p}</p>`;}).join('')}
      <div class="case"><b>${u.rows?'На практике':'Ситуация на объекте'}</b><p>${u.tip||u.example}</p></div>
      <p class="note">${u.source}</p>
      ${topicsBank[i].length?`<section class="related"><h2>Разбор вопросов из теста</h2>${topicsBank[i].map(noteLink).join('')}</section>`:''}
      <div class="actions pager"><a class="btn dark" href="#test">Тест · 50 вопросов</a>
      ${action('done',state.done.includes(i)?'Изучено ✓ · дальше':'Изучено · дальше →','')}</div>
      <div class="split pager">${i?`<a href="${lessonLink(i-1)}">← Назад</a>`:back}<a href="${next}">${topics[i+1]?.title||label} →</a></div></article>${sources()}</div>`);
  }


  function noteLink(q) {
    return `<a class="row" href="#note-${q.id+1}">${q.heading}<span>›</span></a>`;
  }
  function guide(){
    const refs=[...new Set(bank.map(q=>q.source.split(' · ')[0]))];
    display(`<div class="reading">${back}<section class="paper"><div class="over">Справочник · ${bank.length} разборов</div>
      <h1>Что проверяют в тесте</h1>
      <p>Откройте нужный документ, выберите вопрос и разберите, какие слова в условии меняют ответ.</p>
      ${refs.map(ref=>{
        const items=bank.filter(q=>q.source.startsWith(ref+' · ')).sort((a,b)=>a.heading.localeCompare(b.heading,'ru'));
        const title=({ '№ 796':'Работа с персоналом', '№ 903н':'Охрана труда', '№ 811':'Эксплуатация у потребителей', '№ 1070':'Станции и сети', 'ПУЭ':'Устройство электроустановок', '№ 220н':'Первая помощь' })[ref];
        return `<details class="chapter"><summary>${ref} · ${title} (${items.length})</summary>${items.map(noteLink).join('')}</details>`;
      }).join('')}
      <a class="btn dark pager" href="#test">Тест · 50 вопросов</a></section></div>`);
  }
  const done=()=>state.exam?.answers.length===50;
  function note(q) {
    const list=topicsBank[q.topic];
    const next=list[list.indexOf(q)+1];
    display(`<div class="reading"><div class="split"><a href="#guide">← Справочник</a>${done()?'<a href="#exam">Мой результат →</a>':back}</div>
      <article class="paper"><div class="over">${q.source}</div><h1>${q.heading}</h1>
      <p>${q.title}</p>
      <div class="case"><b>Как рассуждать</b><p>${q.explanation}</p></div>
      <details class="concept" open><summary>Верная формулировка</summary><strong>${q.options[0]}</strong></details>
      <div class="actions pager"><a class="btn dark" href="${lessonLink(q.topic)}">К теме «${topics[q.topic].title}»</a>
      ${next?`<a href="#note-${next.id+1}">Следующий разбор →</a>`:'<a href="#guide">Все разборы →</a>'}</div></article></div>`);
  }
  function intro(){
    const r=state.exam;
    display(`<div class="reading">${back}<section class="paper"><div class="over">II группа · до 1000 В</div>
      <h1>Проверка знаний</h1>
      <p>В каждой попытке 50 случайных вопросов из ${bank.length} без повторов. Варианты ответов перемешиваются. Выберите один ответ и подтвердите его.</p>
      <figure class="scheme"><figcaption>Условия зачёта на портале</figcaption><div class="metrics">
        <b>50<small>вопросов</small></b><b>47<small>минимум верных</small></b><b>3<small>допустимые ошибки</small></b></div></figure>
      <p>После четвёртой ошибки зачёт уже невозможен. Пройдите тест до конца, чтобы увидеть все объяснения.</p>
      ${r?`<div class="case">${done()?`Последний результат · ${ebProgress.score(r)} из 50`:`Сохранено ответов · ${r.answers.length} из 50`}</div>`:''}
      <div class="actions">${r?`<a class="btn dark" href="#exam">${done()?'Посмотреть результат':'Продолжить тест →'}</a>`:''}
      ${action('start',r?'Новая попытка':'Начать тест →',r?'alt':'')}</div>
      <p class="note">Вопросы и ключи взяты из предоставленных учебных PDF по II группе до 1000 В. Порог 47 из 50 установлен для самопроверки на портале. Результат не присваивает группу.</p>
      <a href="#guide">Изучить все разборы →</a></section></div>`);
  }
  function question(){
    const r=state.exam;
    if(!r)return intro();
    if(done())return summary(r);
    const i=r.answers.length;
    const q=bank[r.order[i]];
    display(`<div class="reading"><div class="split"><a href="#test">← К условиям</a><b>Вопрос ${i+1} из 50</b></div>
      <form class="paper" aria-labelledby="prompt"><div class="over">II группа · выберите один ответ</div>
      ${progress(i,50)}<h1 id="prompt">${q.title}</h1>
      ${r.variants[i].map(v=>`<label><input type="radio" name="answer" required value="${v}"><span>${q.options[v]}</span></label>`).join('')}
      <button class="btn dark" type="submit">${i===49?'Завершить тест':'Ответить и продолжить →'}</button>
      </form></div>`);
    view.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const answer=new FormData(e.target).get('answer');
      if(answer===null||r.answers.length!==i||!r.variants[i].includes(Number(answer)))return;
      r.answers.push(Number(answer));
      save();
      question();
    };
  }
  function summary(r){
    const score=ebProgress.score(r);
    const entries=r.order.map((id,i)=>({q:bank[id],i,a:r.answers[i]})).sort((a,b)=>Number(a.a===0)-Number(b.a===0));
    display(`<div class="reading">${back}<section class="paper">
    <div class="over">Проверка знаний · II группа</div>
    <h1>${score>=47?'Зачёт':'Не зачтено'} · ${score} из 50</h1>${progress(score,50)}
    <p>Ошибок — ${50-score}. ${score<50?'Они показаны первыми. Разберите причину и повторите тему.':'Все ответы верны. Откройте любой вопрос для разбора.'}</p>
    <div class="actions">${action('start','Новая попытка','dark')}<a href="#guide">Справочник</a></div>
    ${entries.map(({q,i,a})=>`<details class="concept" ${a?'open':''}><summary>${a?'Ошибка':'Верно'} · ${i+1}. ${q.title}</summary>
      <div class="case ${a===0?'ok':'wrong'}">${a?`<p>Ваш выбор<br>${q.options[a]}</p>`:''}
      <p><strong>Верный ответ</strong><br>${q.options[0]}</p><p>${q.explanation}</p><small>${q.source}</small></div>
      <a href="#note-${q.id+1}">Повторить · ${q.heading} →</a></details>`).join('')}
    </section></div>`);
  }
  view.addEventListener('click',e=>{
    const button=e.target.closest('button[data-action]');
    if(!button)return;
    const cmd=button.dataset.action,i=state.lesson;
    if(cmd==='marks'||cmd==='clear'){
      bookmarks=cmd==='marks'?!bookmarks:false;
      if(cmd==='clear')filter='';
      view.querySelector('#find').value=filter;
      view.querySelector('[data-action="marks"]').textContent=bookmarks?'Показать все темы':'★ Закладки · '+state.saved.length;
      contents();return;
    }
    if(cmd==='star'){
      state.saved=state.saved.includes(i)?state.saved.filter(j=>j!==i):[...state.saved,i];
      save();button.textContent=state.saved.includes(i)?'★ В закладках':'☆ В закладки';
    }
    if(cmd==='reveal'){
      const items=[...view.querySelectorAll('.concept')],open=items.some(el=>!el.open);
      items.forEach(el=>{el.open=open;});
      button.textContent=open?'Свернуть правила':'Раскрыть все правила';
    }
    if(cmd==='done'){
      if(!state.done.includes(i))state.done.push(i);
      save();location.hash=i+1<topics.length?lessonLink(i+1):'#test';
    }

    if(cmd==='start'){
      if(state.exam&&!done()&&!confirm('Заменить незавершённую попытку новой?'))return;
      state.exam=createExam();
      save();
      if(location.hash==='#exam')question();else location.hash='exam';
    }
  });
  function route(){
    const hash=location.hash;
    if(hash==='#test'||hash.startsWith('#practice-'))return intro();
    if(hash==='#exam')return question();
    if(hash==='#guide')return guide();
    const match=/^#(lesson|note)-(\d+)$/.exec(hash);
    if(match){
      const i=Number(match[2])-1;
      if(match[1]==='lesson'&&topics[i])return lesson(i);
      if(match[1]==='note'&&bank[i])return note(bank[i]);
    }
    home();
  }
  window.addEventListener('hashchange',route);
  window.addEventListener('pageshow',e=>{if(e.persisted&&warning.hidden){load();route();}});
  load();route();
})();
