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
  let state={lesson:0,done:[],saved:[],exam:null,practice:null};
  let filter='', bookmarks=false;
  const topicsBank=indices.map(i=>bank.filter(q=>q.topic===i));
  const save=()=>{try{ebProgress.save(group,state);}catch{storageWarning();}};
  function load(){try{state=ebProgress.read(group);}catch{storageWarning();}}
  function display(html) {
    // Только содержимое курса. Локальные данные участвуют через проверенные индексы.
    ebShow.stop();
    view.innerHTML=html;
    view.querySelectorAll('.devices').forEach(el=>ebLessons.updateDevice(el,0));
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
    const hints=ebLessons.suggest(norm(filter)).filter(i=>!bookmarks||state.saved.includes(i));
    const quick=hints.length?`<section class="suggest"><b>С чего начать</b>${hints.map(i=>`<a class="row" href="${lessonLink(i)}">${topics[i].title}<span>›</span></a>`).join('')}</section>`:'';
    const matches=indices.filter(i=>!hints.includes(i)&&(!bookmarks||state.saved.includes(i))&&
      norm(filter).split(' ').every(word=>searchText[i].includes(word)));
    const parts=sections.map(s=>{
      const ids=matches.filter(i=>topics[i].section===s);
      if(!ids.length)return '';
      return `<details class="chapter" ${filter||bookmarks||s===topics[state.lesson].section?'open':''}>
        <summary>${s} <small>${ids.filter(i=>state.done.includes(i)).length} / ${ids.length}</small></summary>
        ${ids.map(i=>`<a class="row" href="${lessonLink(i)}"><span class="num ${state.done.includes(i)?'done':''}">${state.done.includes(i)?'✓':String(i+1).padStart(2,'0')}</span>${state.saved.includes(i)?'★ ':''}<span>${topics[i].title} ${ebLessons.context(i,'')}</span><span>›</span></a>`).join('')}
      </details>`;
    });
    const hits=filter.trim()?bank.filter(q=>(!bookmarks||state.saved.includes(q.topic))&&norm(filter).split(' ').every(w=>terms(q).includes(w))):[];
    const links=hits.length?`<details class="chapter" open><summary>Разборы вопросов · ${hits.length}</summary>${hits.map(q=>`<a class="row" href="#note-${q.id+1}">${q.heading}<span>›</span></a>`).join('')}</details>`:'';
    view.querySelector('#list').innerHTML=quick+links+parts.join('')||'<p>Подходящих тем нет. Измените запрос или покажите все темы.</p>';
  }
  function home(){
    const next=state.done.includes(state.lesson)?indices.find(i=>!state.done.includes(i))??state.lesson:state.lesson;
    display(`<div>
      <section class="banner power"><div><div class="over">Учебник и тренажёр · ${topics.length} темы</div>
      <h1>Электробезопасность<br><em>${roman} группа</em></h1><p>${caveat}</p>
      <div class="actions"><a class="btn" href="${lessonLink(next)}">${state.done.length||state.lesson?'Продолжить':'Начать обучение'} →</a>
      <a class="btn alt" href="#test">${label}</a><a href="#guide">Разборы · ${bank.length}</a></div></div>
      <img alt="" src="assets/eb/switchgear.svg"></section>
      ${ebLessons.route(state.done)}
      <div class="columns"><section class="paper catalog">
        <div class="split"><h2>Учебник</h2><strong>${state.done.length} из ${topics.length}</strong></div>
        ${progress(state.done.length,topics.length)}
        <input type="search" id="find" aria-label="Поиск по учебнику" placeholder="Тема, термин или пункт правил">
        <div class="queries">${['Ударило током','УЗО','Шаговое напряжение'].map(s=>`<button type="button" data-query="${s}">${s}</button>`).join('')}</div>
        <div class="actions">${action('marks',bookmarks?'Показать все темы':'★ Закладки · '+state.saved.length,'link')}
        ${action('clear','Сбросить поиск','link')}</div><div id="list"></div></section>
        <aside><section class="paper rescue"><div class="over">Экстренная помощь · 112</div><h2>Первая помощь</h2>
          <p>Как действовать при электротравме, остановить кровотечение и распознать остановку дыхания.</p>
          <div class="actions"><a class="btn dark" href="${lessonLink(firstAid)}">К алгоритму →</a></div></section>
        <section class="paper"><div class="over">Два режима</div><h2>${label}</h2>
          <p>Тренируйтесь без анкеты или пройдите именной тест с записью в журнал. Зачёт от 47 верных ответов.</p>
          <div class="actions"><a class="btn" href="#test">${state.exam||state.practice?'Мои попытки':'Перейти к тесту'} →</a></div></section>
        <p class="note">Закладки, изученные темы и попытки обоих режимов сохраняются в этом браузере.</p>
        </aside></div>${sources()}</div>`);
    const input=view.querySelector('#find');
    input.value=filter;
    input.oninput=()=>{filter=input.value; contents();};
    contents();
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
  function lesson(i){
    const u=topics[i], next=i+1<topics.length?lessonLink(i+1):'#test';
    state.lesson=i; save();
    display(`<div class="reading"><div class="split">${back}${action('star',state.saved.includes(i)?'★ В закладках':'☆ В закладки','link')}</div>
      <article class="paper lesson"><div class="over">${u.section} · ${i+1} / ${topics.length} ${ebLessons.context(i,'')}</div><h1>${u.title}</h1>${i<5?`<div class="steps-nav" aria-label="Основной курс">${topics.slice(0,5).map((t,j)=>`<a href="#lesson-${j+1}" aria-label="${t.title}" aria-current="${i===j?'step':'false'}" class="${state.done.includes(j)?'read':''}">${j+1}</a>`).join('')}</div>`:progress(i+1,topics.length)}
      ${u.rows?`<p>${u.summary}</p>${graphic(u)}<h2>Ключевые правила</h2>
        <p class="note">Раскройте ситуацию, чтобы увидеть правило и пример его применения.</p>
        ${action('reveal','Раскрыть все правила','link')}
        ${u.rows.map(([q,a,why])=>`<details class="concept"><summary>${q} ${ebLessons.context(-1,q+' '+a+' '+why)}</summary><strong>${a}</strong><p>${why}</p>${ebLessons.rule(i,u.source)}</details>`).join('')}`:
        graphic(u)+u.body.map((p,n)=>{
          const dot=p.indexOf('. ');
          const text=dot>0&&dot<85?`<h2>${p.slice(0,dot)} ${ebLessons.context(-1,p)}</h2><p>${p.slice(dot+2)}</p>`:`<p>${p}</p>`;
          return text+ebLessons.cite(i,n)+(i===1&&n===2?ebLessons.devices():'');
        }).join('')}
      <div class="case"><b>${u.rows?'На практике':'Ситуация на объекте'}</b><p>${u.tip||u.example}</p></div>
      <p class="note">${u.source}</p>
      ${i<5?ebLessons.caseStudy(i):''}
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
  const done=(run=state.exam)=>run?.answers.length===50;
  function note(q) {
    const list=topicsBank[q.topic];
    const next=list[list.indexOf(q)+1];
    display(`<div class="reading"><div class="split"><a href="#guide">← Справочник</a>${done()||done(state.practice)?'<a href="#test">Мои результаты →</a>':back}</div>
      <article class="paper"><div class="over">${q.source}</div><h1>${q.heading}</h1>
      <p>${q.title}</p>
      <div class="case"><b>Как рассуждать</b><p>${q.explanation}</p></div>
      <details class="concept" open><summary>Верная формулировка</summary><strong>${q.options[0]}</strong></details>
      <div class="actions pager"><a class="btn dark" href="${lessonLink(q.topic)}">К теме «${topics[q.topic].title}»</a>
      ${next?`<a href="#note-${next.id+1}">Следующий разбор →</a>`:'<a href="#guide">Все разборы →</a>'}</div></article></div>`);
  }

  let person=null, consentAt=0, resuming=false, pending=null, failed='';
  const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const stamp=ebReport.date;
  const startFlow=(resume=false)=>{
    if(pending)return;
    if(!resume&&state.exam&&(!done()||state.exam.id&&!state.exam.sent)&&
      !confirm('При новой попытке предыдущие ответы и возможность их отправить будут потеряны. Продолжить?'))return;
    resuming=resume;
    consentAt=0;
    failed='';
    person=null;
    location.hash='consent';
  };
  function startPractice(){
    if(state.practice&&!done(state.practice)&&!confirm('Начать тренировку заново? Ответы предыдущей тренировки будут потеряны.'))return;
    state.practice=createExam();
    save();
    if(location.hash==='#training')question(true);
    else location.hash='training';
  }
  function intro(){
    const mode=(local)=>{
      const r=local?state.practice:state.exam;
      const title=local?'Тренировка':'Именной тест';
      const msg=local?'Без анкеты. Ответы и результат остаются в этом браузере.':'Только по заданию организатора. После согласия и анкеты итог и ответы уйдут в Google Таблицы, включая незачёт.';
      const status=r?(done(r)?`${ebProgress.score(r)>=47?'Зачёт':'Незачёт'} · ${ebProgress.score(r)} из 50${r.id?(r.sent?' · Запись подтверждена':' · Запись не подтверждена'):''}`:`Сохранено ответов · ${r.answers.length} из 50`):'';
      return `<article class="choice ${local?'local':''}">
        <div class="over">${local?'Без ФИО и отправки':'С записью в журнал'}</div><h2>${title}</h2><p>${msg}</p>
        ${status?`<strong>${status}</strong>`:''}
        <div class="actions">${r?`<a class="btn dark" href="#${local?'training':'exam'}">${done(r)?'Открыть результат':'Продолжить'} →</a>`:''}
        ${action(local?'practice':'start',r?'Начать заново':local?'Тренироваться →':'Условия и согласие →',r?'link':local?'':'alt')}</div>
      </article>`;
    };
    display(`<div class="reading">${back}<section class="paper test-intro"><div class="over">II группа · до 1000 В</div>
      <h1>Проверка знаний</h1>
      <p>Выберите режим. У каждого своя попытка. В любой момент можно вернуться к учебнику.</p>
      <div class="choices">${mode(true)}${mode(false)}</div>
      <figure class="scheme"><figcaption>Одинаковые условия для обоих режимов</figcaption><div class="metrics">
        <b>50<small>вопросов</small></b><b>47<small>минимум верных</small></b><b>3<small>допустимые ошибки</small></b></div></figure>
      <p>По одному ответу на вопрос. Время не ограничено. Разбор откроется после всех 50 ответов, даже если вы ошиблись больше трёх раз.</p>
      <details class="concept"><summary>Как выбираются вопросы из ${bank.length}</summary>
      <p>Для новых попыток портал выбирает минимум 6 вопросов по первой помощи, 4 по организации работ, 3 по защите в сети, 2 по инструменту и освещению и 1 по безопасности на месте. Остальные 34 выбираются случайно из всех оставшихся. Повторов нет. Порядок вопросов и ответов перемешивается.</p>
      <p>Это учебные условия портала. Результат не присваивает группу.</p></details>
      <a href="#guide">Изучить все разборы →</a></section></div>`);
  }
  function consent(){
    display(`<div class="reading"><a href="#test">← К выбору режима</a><section class="paper onboarding">
      <div class="over">01 / 02 · Именной тест</div><h1>Согласие на обработку персональных данных</h1>
      <p>Я разрешаю организатору обучения обрабатывать мои данные для регистрации попытки по электробезопасности, учёта результатов и подготовки учебного протокола.</p>
      <h2>Какие данные используются</h2>
      <p>ФИО, организация, должность и подразделение. Даты рождения и трудоустройства передаются, если я их укажу. Также записываются группа, время согласия, начало и окончание, код попытки, ответы и оценка.</p>
      <h2>Где хранится результат</h2>
      <p>После последнего ответа данные автоматически передаются организатору через Google Apps Script и хранятся в Google Таблицах, в том числе при незачёте. Возможна обработка за пределами РФ. Организатор использует записи для учёта, уточнения и формирования протоколов до достижения цели обработки или отзыва согласия, если закон не требует дальнейшего хранения.</p>
      <h2>Как отказаться</h2>
      <p>До завершения можно отменить попытку без отправки. Отозвать согласие после отправки можно письменным обращением к организатору через службу охраны труда с указанием кода попытки. Отказ не ограничивает доступ к учебнику.</p>
      <p class="note">Если организация не сообщила вам реквизиты оператора и порядок обработки данных, выберите <a href="#test">тренировку без анкеты</a>.</p>
      <form id="permission"><label><input type="checkbox" required name="agree"><span>Я прочитал(а) условия и даю согласие на обработку и передачу перечисленных данных.</span></label>
      <div class="actions"><button type="submit" class="btn" disabled>Перейти к анкете →</button>${back}</div></form></section></div>`);
    const form=view.querySelector('#permission');
    form.onchange=()=>{form.querySelector('button').disabled=!form.elements.agree.checked;};
    form.onsubmit=e=>{
      e.preventDefault();
      if(form.elements.agree.checked){consentAt=Date.now();location.hash='profile';}
    };
  }
  function registration(){
    if(!consentAt)return consent();
    const date=new Date().toLocaleDateString('sv-SE');
    display(`<div class="reading"><a href="#consent">← К согласию</a><section class="paper onboarding">
      <div class="over">02 / 02 · Электробезопасность · II группа</div><h1>Данные участника</h1>
      <p>${resuming?'Чтобы подтвердить владельца попытки, повторите данные, введённые при старте, включая заполненные даты.':'Проверьте написание имени и места работы. Эти сведения войдут в учебный протокол.'}</p>
      <form id="profile" autocomplete="off">
      <div class="fields">${ebReport.fields.map(([name,caption,min])=>`<label class="field"><span>${caption}${!min?' · по желанию':''}</span>
        <input type="${min?'text':'date'}" name="${name}" ${min?`required minlength="${min}" maxlength="140"`:`max="${date}" min="1900-01-01"`}></label>`).join('')}</div>
      <p class="note">Если подразделения нет, укажите «Нет». Анкета не сохраняется в постоянном хранилище браузера. После перезагрузки до отправки потребуется ввести её снова.</p>
      <p id="form-error" role="alert"></p>
      <button class="btn dark" type="submit">${resuming?(done()?'Повторить отправку':'Продолжить тест'):'Начать · 50 вопросов'} →</button></form></section></div>`);
    const form=view.querySelector('#profile');
    form.onsubmit=async e=>{
      e.preventDefault();
      const p=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim().replace(/\s+/g,' ')]));
      const problem=msg=>{form.querySelector('#form-error').textContent=msg;form.querySelector('button').disabled=false;};
      for(const [name,caption,min] of ebReport.fields){
        if(p[name].length<min||/[<>]|^[\s\u200b]*[=+@-]|https?:/i.test(p[name])){
          form.elements[name].focus();return problem('Проверьте поле «'+caption+'». Используйте текст без ссылок и служебных символов.');
        }
      }
      if(!/^\p{L}[\p{L}\p{M} .’'‐–-]+$/u.test(p.fullName))return problem('Укажите ФИО буквами.');
      if(p.hireDate&&p.birthDate&&p.hireDate<=p.birthDate)return problem('Дата трудоустройства должна быть позже даты рождения.');
      form.querySelector('button').disabled=true;
      try{
        const r=resuming?state.exam:{...createExam(),id:ebReport.id()};
        const owner=await ebReport.fingerprint(r.id,p);
        if(!form.isConnected)return;
        if(resuming&&r.owner!==owner)return problem('Анкета не совпадает. Проверьте данные, включая даты, или начните новую попытку.');
        if(!resuming)Object.assign(r,{start:Date.now(),agreed:consentAt,owner});
        state.exam=r;person=p;consentAt=0;resuming=false;failed='';
        save();location.hash='exam';
        if(done())send(r);
      }catch{problem('Не удалось подготовить попытку. Откройте портал через HTTPS в современном браузере.');}
    };
  }
  function delivery(r){
    if(!r.id)return '<p class="note">Попытка выполнена до подключения журнала. Этот результат хранится только в браузере.</p>';
    const msg=r.sent?'Результат записан в журнал':pending?'Записываем результат…':failed||'Запись ещё не подтверждена.';
    const seconds=Math.round((r.end-r.start)/1000);
    const dates=person?ebReport.fields.filter(([k,,min])=>!min&&person[k])
      .map(([k,label])=>`<small>${label} · ${esc(person[k].split('-').reverse().join('.'))}</small>`).join(''):'';
    return `<section class="receipt ${r.sent?'recorded':''}" role="status"><b>${msg}</b>
      <small>Код попытки · ${esc(r.id)}</small>
      <small>${stamp(r.start)} — ${stamp(r.end)} (МСК) · ${Math.floor(seconds/60)} мин ${seconds%60} с</small>
      ${person?`<p>${esc(person.fullName)} · ${esc(person.organization)}<br>${esc(person.position)} · ${esc(person.department)}</p>`:''}
      <div class="print-details">${dates}<small>Согласие · ${stamp(r.agreed)} (МСК) · Учебная проверка</small></div>
      <div class="actions">${r.sent||pending?'':action('retry','Повторить отправку','dark')}${action('print','Печать результата') }
      ${!pending?action('clear-person','Завершить сеанс','link'):''}</div></section>`;
  }
  function refreshReceipt(r){
    if(r!==state.exam)return;
    const where=view.querySelector('#delivery');
    if(where)where.innerHTML=delivery(r);
    if(location.hash==='#test')intro();
    const next=view.querySelector('[data-action=start]');
    if(next)next.disabled=!!pending;
  }
  async function send(r){
    if(r.sent||pending||!r.id||!done())return;
    if(!person)return startFlow(true);
    failed='';pending=r;refreshReceipt(r);
    try{
      await ebReport.submit(r,person);
      r.sent=true;
      if(state.exam===r)save();
    }catch{failed='Нет подтверждения записи. Проверьте сеть и повторите отправку.';}
    finally{pending=null;refreshReceipt(r);}
  }
  function question(local=false){
    const r=local?state.practice:state.exam;
    if(!r)return intro();
    if(done(r))return summary(r,false,local);
    if(!local&&(!r.id||!person)){
      display(`<div class="reading">${back}<section class="paper"><div class="over">II группа · сохранённая попытка</div><h1>Готово ${r.answers.length} из 50</h1><p>${r.id?'Для продолжения подтвердите данные участника. Если это чужая попытка, начните новую.':'Старая попытка начата без согласия на обработку данных. Начните заново для регистрации в журнале.'}</p><div class="actions">${r.id?action('resume','Подтвердить данные','dark'):''}${action('start','Начать заново')}</div></section></div>`);
      return;
    }
    const i=r.answers.length;
    const q=bank[r.order[i]];
    display(`<div class="reading"><div class="split"><a href="#test">← К условиям</a><b>Вопрос ${i+1} из 50</b></div>
      <form class="paper quiz" aria-labelledby="prompt"><div class="over">${local?'Тренировка · без отправки':'Именной тест'} · один ответ</div>
      ${progress(i,50)}<h1 id="prompt">${q.title}</h1>
      ${r.variants[i].map((v,index)=>`<label><b class="letter">${"АБВГД"[index]}</b><input type="radio" name="answer" required value="${v}"><span>${q.options[v]}</span></label>`).join('')}
      <div class="actions quiz-end"><button class="btn dark" type="submit" disabled>${i===49?'Завершить тест':'Ответить и продолжить →'}</button>${action('cancel','Отменить попытку','link')}</div>
      </form></div>`);
    const form=view.querySelector('form');
    form.onchange=()=>{form.querySelector('button').disabled=!form.elements.answer.value;};
    form.onsubmit=e=>{
      e.preventDefault();
      const answer=new FormData(e.target).get('answer');
      if(answer===null||r.answers.length!==i||!r.variants[i].includes(Number(answer)))return;
      r.answers.push(Number(answer));
      if(!local&&done(r))r.end=Math.max(r.start,Date.now());
      save();
      if(done(r)){
        summary(r,true,local);
        if(!local)send(r);
      }else question(local);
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
  function review(container,entries){
    const queue=academy.shuffle(entries.filter(x=>x.a!==0).map(x=>x.q));
    if(!queue.length)return;
    const begin=container.querySelector('button');
    begin.onclick=()=>{
      let i=0,correct=0;
      const render=()=>{
        const q=queue[i];
        if(!q){
          container.replaceChildren(begin);
          begin.textContent='Повторить ошибки ещё раз';
          const message=document.createElement('p');
          message.textContent=`Верно при повторении · ${correct} из ${i}. Исходная оценка сохранена.`;
          container.prepend(message);
          begin.focus();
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
          container.querySelector('.feedback').innerHTML=`<b>${ok?'Верно':'Правильный ответ · '+q.options[0]}</b><p>${q.explanation}</p>`;
          const next=container.querySelector('.btn');
          next.hidden=false;
          next.onclick=()=>{i++;render();};
        });
      };
      render();
    };
  }
  function summary(r,fresh=false,local=false){
    const score=ebProgress.score(r);
    const entries=r.order.map((id,i)=>({q:bank[id],i,a:r.answers[i]})).sort((a,b)=>Number(a.a===0)-Number(b.a===0));
    const passed=score>=47;
    const mistakes=[...new Set(entries.filter(x=>x.a).map(x=>x.q.topic))];
    display(`<div class="reading result">${back}<section class="paper">
    <div class="outcome ${passed?'pass':'repeat'}">
      <div class="medal" aria-hidden="true">${passed?'✓':'↻'}</div>
      <div class="over">${local?'Тренировка':'Электробезопасность'} · II группа · до 1000 В</div>
      <h1>${passed?'Зачёт':'Не зачтено'} · ${score} из 50</h1>
      <p>${passed?(score===50?'Без единой ошибки! Вы ответили верно на все 50 вопросов.':'Поздравляем! Вы справились с проверкой знаний.'):'До зачёта не хватило верных ответов. Разберите ошибки и попробуйте ещё раз.'}</p>
      <div class="stats"><b>${score*2}% верно</b><b>Ошибок · ${50-score}</b><b>Допускается · 3</b></div>
    </div>
    ${local?`<section class="receipt recorded"><b>Тренировка · без отправки</b><small>Результат сохранён только на этом устройстве при доступном хранилище.</small><div class="actions">${action('print','Печать результата')}${action('clear-practice','Удалить тренировку','link')}</div></section>`:`<div id="delivery">${delivery(r)}</div>`}
    <div class="actions pager">${action(local?'practice':'start',local?'Новая тренировка':'Новый именной тест','dark')}<a href="#guide">Справочник</a></div>
    ${mistakes.length?`<section class="related"><h2>Что повторить</h2>${mistakes.map(i=>`<a class="row" href="${lessonLink(i)}">${topics[i].title}<span>›</span></a>`).join('')}</section>`:''}
    ${breakdown(entries)}
    ${mistakes.length?`<section class="review-box"><button type="button" class="btn dark">Повторить ошибки · ${50-score}</button></section>`:''}
    <h2>Разбор ответов</h2><p class="note">${score<50?'Ошибки показаны первыми.':'Откройте любой вопрос для разбора.'}</p>
    ${entries.map(({q,i,a})=>`<details class="concept" ${a?'open':''}><summary>${a?'Ошибка':'Верно'} · ${i+1}. ${q.title}</summary>
      <div class="case ${a===0?'ok':'wrong'}">${a?`<p>Ваш выбор<br>${q.options[a]}</p>`:''}
      <p><strong>Верный ответ</strong><br>${q.options[0]}</p><p>${q.explanation}</p><small>${q.source}</small></div>
      <a href="#note-${q.id+1}">Повторить · ${q.heading} →</a></details>`).join('')}
    </section></div>`);
    if(mistakes.length)review(view.querySelector('.review-box'),entries);
    if(passed&&fresh)ebShow.celebrate(view.querySelector('.outcome'));
    if(!local)refreshReceipt(r);
  }
  view.addEventListener('click',e=>{
    const choice=e.target.closest('[data-choice]');
    if(choice)return ebLessons.respond(choice,state.lesson);
    const toggle=e.target.closest('[data-event]');
    if(toggle)return ebLessons.updateDevice(toggle.closest('.devices'),Number(toggle.dataset.event));
    const query=e.target.closest('[data-query]');
    if(query){
      filter=query.dataset.query;
      view.querySelector('#find').value=filter;
      contents();return;
    }
    const button=e.target.closest('button[data-action]');
    if(!button)return;
    const cmd=button.dataset.action,i=state.lesson;
    if(cmd==='marks'||cmd==='clear'){
      bookmarks=cmd==='marks'?!bookmarks:false;
      if(cmd==='clear'){filter='';bookmarks=false;}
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

    if(cmd==='practice')startPractice();
    if(cmd==='clear-practice'||cmd==='cancel'&&location.hash==='#training'){
      if(confirm('Удалить тренировку на этом устройстве?')){
        state.practice=null;save();location.hash='test';
      }
      return;
    }
    if(cmd==='start')startFlow();
    if(cmd==='resume')startFlow(true);
    if(cmd==='retry')send(state.exam);
    if(cmd==='print')window.print();
    if(cmd==='clear-person'||cmd==='cancel'){
      if(pending)return;
      if((cmd==='cancel'||!state.exam.sent)&&!confirm('Очистить эту попытку на устройстве? Неотправленные данные будут потеряны.'))return;
      person=null;consentAt=0;state.exam=null;resuming=false;failed='';save();location.hash='materials';
    }
  });
  function route(){
    const hash=location.hash;
    if(hash==='#test'||hash.startsWith('#practice-'))return intro();
    if(hash==='#consent'){consentAt=0;return consent();}
    if(hash==='#profile'&&consentAt)return registration();
    if(hash==='#training'){
      person=null;consentAt=0;resuming=false;
      return question(true);
    }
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
  window.addEventListener('pagehide',()=>{person=null;consentAt=0;});
  window.addEventListener('pageshow',e=>{if(e.persisted){load();route();}});
  load();route();
})();
