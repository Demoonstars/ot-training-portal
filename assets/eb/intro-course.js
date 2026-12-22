(()=>{
  'use strict';
  const view=document.getElementById('view'),key=document.querySelector('.outline-key');
  const topics=introLessons,{bank,create,shuffle,valid,score,passed}=introExam;
  const {glyph,subject}=ebFinish;
  const ns='ot-training:eb:1:v1:',fallback=new Map();
  let temporary=false;
  function storage(id,value){
    const name=ns+id;
    if(!temporary)try{
      if(value===undefined){
        const raw=localStorage.getItem(name);
        if(raw===null)return null;
        try{const item=JSON.parse(raw);fallback.set(name,item);return item;}catch{return null;}
      }
      localStorage.setItem(name,JSON.stringify(value));
    }catch{
      temporary=true;
      document.getElementById('storage-warning').hidden=false;
    }
    if(value!==undefined)fallback.set(name,value);
    return fallback.get(name)??null;
  }
  const done=i=>storage('read-'+i)===true;
  const readCount=()=>topics.filter((_,i)=>done(i)).length;
  function attempt(){
    const saved=storage('test');
    return valid(saved)?saved:null;
  }
  const doneTest=r=>r?.answers.length===50;
  const back='<a href="#materials">← К курсу</a>';
  const allTopics='<a href="#topics">← Все уроки</a>';
  const progress=(v,n)=>`<progress value="${v}" max="${n}" aria-label="Прогресс"></progress>`;
  const link=(hash,title,style='alt')=>`<a class="btn ${style}" href="#${hash}">${title}</a>`;
  const button=(cmd,title,style='alt')=>`<button type="button" class="btn ${style}" data-cmd="${cmd}">${title}</button>`;
  const heading=(i,title=topics[i].title)=>`<div class="lesson-head">${subject(topics[i].icon-1)}<div><div class="over">I группа · Урок ${i+1} из 8</div><h1>${title}</h1></div></div>`;
  const refs=i=>`<details class="basic-sources"><summary>Документы и памятки</summary>${topics[i].refs.map(code=>{
    const [label,url]=introSources[code];
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  }).join('')}</details>`;
  function display(html){
    ebShow.stop();
    key.hidden=true;
    view.innerHTML=html;
    const h=view.querySelector('h1');
    h.tabIndex=-1;h.focus({preventScroll:true});scrollTo(0,0);
    document.title=h.textContent+' · I группа | Электробезопасность';
  }
  const menu=(title,body,over='I группа',wide='')=>display(`<div class="reading ${wide}">${back}<section class="paper">
    <div class="over">${over}</div><h1>${title}</h1>${body}</section></div>`);
  const deck=(i,n)=>Array.from({length:n},(_,k)=>i*8+k);
  function topicCards(){
    return topics.map((t,i)=>`<a class="unit-link ${done(i)?'learned':''}" href="#lesson-${i+1}">
      ${subject(t.icon-1)}<span><small>${done(i)?'✓ Изучено':'Урок 0'+(i+1)}</small><b>${t.title}</b><span>${t.short}</span></span>${glyph('chevron')}</a>`).join('');
  }
  const notice='Зачёт на портале не присваивает I группу. Инструктаж завершается устным опросом и при необходимости проверкой навыков.';
  function home(focus){
    const count=readCount(),next=topics.findIndex((_,i)=>!done(i));
    const r=attempt(),last=storage('last');
    const start=Number.isInteger(last)&&topics[last]&&!done(last)?last:next;
    const hot=doneTest(r)?'Мой результат':r?'Продолжить тест':'Тест · 50';
    display(`<div class="dashboard">
      <section class="cover sky globe">
        <div class="snow-air" aria-hidden="true"></div>
        <div class="festoon" aria-hidden="true"><div class="fir"></div><div class="pendant"></div></div>
        <button type="button" class="let-snow" aria-label="Встряхнуть снежный шар" title="Нажмите или проведите по шару"><span class="shake-hint">${glyph('snow')}Встряхнуть шар</span></button>
        <div class="cover-copy"><div class="eyebrow">I группа <span>Инструктаж</span></div>
          <h1>Электробезопасность</h1>
          <p>Для неэлектротехнического персонала.<br>${count?'Изучено тем · '+count+' из 8':'Восемь уроков с примерами из жизни.'}</p>
          <div class="actions">${start===-1?link('oral','Устный опрос →',''):link('lesson-'+(start+1),count||last!==null?'Продолжить →':'Начать с нуля →','')}
          ${link(r?'training':'test',glyph('practice')+hot)}</div>
        </div>
      </section>
      <div class="shortcuts">
        <a href="#topics">${glyph('catalog')}Все уроки</a>
        <a href="#guide">${glyph('search')}Разборы · 64</a>
        <a href="#oral">${glyph('case')}Устный опрос</a>
        <a href="#memo">${glyph('guide')}Памятка</a>
      </div>
      <section class="field-work">
        <a href="#desk" class="inspect"><div class="desk-art" aria-hidden="true">${introDesk(null)}</div>
          <span class="over">Практикум · Осмотр</span><strong>Найдите опасности</strong><small>Проверьте рабочее место до включения техники.</small><b>Осмотреть стол ${glyph('chevron')}</b></a>
        <a href="#practice" class="cases"><div class="case-artwork" aria-hidden="true"><i></i><i></i><i></i></div>
          <span class="over">Практикум · 16 ситуаций</span><strong>Как вы поступите?</strong><small>Выберите действие и сразу узнайте, что важно учесть.</small><b>К ситуациям ${glyph('chevron')}</b></a>
      </section>
      <section class="basic-path" id="units"><div class="split"><h2 tabindex="-1">Уроки по порядку</h2><strong>${count} из 8</strong></div>
      ${progress(count,8)}<div class="unit-list">${topicCards()}</div></section>
      <a class="coach-link" href="#oral"><span class="coach-icon">${glyph('contents')}</span><span><strong>Подготовьтесь к устному опросу</strong><small>Сначала ответьте вслух. Затем сверьтесь с подсказкой.</small></span><b>→</b></a>
      <p class="note">${notice}</p></div>`);
    if(focus){
      const h=view.querySelector('#units h2');h.focus({preventScroll:true});h.scrollIntoView();
    }
  }
  const checks=[
    ['На своём месте','Покажите инструктирующему разрешённую технику. Назовите, кто принимает заявку о неисправности и как его вызвать.'],
    ['Почему нельзя проверять рукой','Ток может пройти через корпус, руку и тело к полу. Для такой цепи достаточно одного касания.'],
    ['Маршрут осмотра','Розетка → вилка → кабель → ввод в корпус → сам корпус → место установки.'],
    ['Сложите нагрузку','Выберите приборы. Максимальная нагрузка этого удлинителя 2 200 Вт.'],
    ['Сначала люди','С безопасного места сообщите о пожаре. Покажите на плане два пути эвакуации, если они предусмотрены.'],
    ['Выход из опасной зоны','Стопы рядом. Скользите от места замыкания мелкими шагами. Не заходите обратно.'],
    ['Скажите диспетчеру','«Производственная площадка, адрес …, вход …, этаж … . Пострадал один человек. Есть угроза тока. К нему пока нельзя подойти. Мой телефон …».'],
    ['Проверьте решение','Человек не реагирует. Угроза тока устранена. Наружного кровотечения нет. Дыхательные пути открыты. Оцените дыхание и выберите нужную ветку.']
  ];
  function exercise(i){
    const [title,desc]=checks[i];
    let tools='';
    if(i===2)tools=link('desk','Осмотреть рабочее место →','');
    if(i===3)tools=`<div class="load-board">${['Чайник · 1 500 Вт','Обогреватель · 1 000 Вт','Монитор · 60 Вт'].map((s,j)=>`<label><input type="checkbox" value="${[1500,1000,60][j]}">${s}</label>`).join('')}
      <output aria-live="polite">0 из 2 200 Вт</output><small>Даже в пределах мощности проверяйте инструкцию, условия и разрешение на подключение.</small></div>`;
    if(i===5){
      const shoe=`<svg viewBox="0 0 42 95" aria-hidden="true">
        <path fill="#061a2c" stroke="#e0fcff" stroke-width="2.4" d="M22 2C34 2 40 14 39 28S32 52 33 60Q36 82 30 89T9 89Q4 86 5 71L2 36Q-1 5 22 2Z"/>
        <g fill="none" stroke="#a9d8e6" stroke-width="3.3" stroke-linejoin="round">
          <path d="M10 15l11-6 10 5M7 25l13-8 14 6M7 34l13-8 13 6M8 43l12-7 11 5M10 51l10-6 8 4M10 65l9 5 10-5M10 74l9 5 10-5M11 83l8 4 9-4"/>
        </g><path stroke="#ffdc8c" stroke-width="2" d="M12 58h14"/>
      </svg>`;
      tools=`<div class="stride"><div class="soil" aria-hidden="true"><i>${shoe}</i><i>${shoe}</i></div>
      <span>Сравните расстояние между стопами на схеме</span><div class="pairs">
      <button type="button" aria-pressed="true" data-gap="near">Стопы рядом</button><button type="button" data-gap="wide" aria-pressed="false">Широкий шаг</button></div><output>Когда стопы рядом, разность потенциалов между ними обычно меньше. Опасность остаётся.</output></div>`;
    }
    if(i===7)tools=`<div class="breathing">
      <details><summary>Дышит нормально</summary>Устойчивое боковое положение, если возможно, вызов скорой и непрерывный контроль дыхания. Если поворот невозможен, удерживайте дыхательные пути открытыми.</details>
      <details><summary>Редкие вздохи или дыхания нет</summary>Вызвать скорую, если ещё не вызвали. Немедленно начать СЛР и использовать АНД при наличии. Подробный алгоритм ниже.</details></div>`;
    return `<section class="onsite"><h2>${title}</h2><p>${desc}</p>${tools}</section>`;
  }
  function answer(id){
    const q=bank[id];
    return `<div class="solution"><b>Верный ответ</b><p>${q.options[0]}</p></div><p>${q.why}</p><p class="note">${q.source}</p>`;
  }
  function options(id){
    return shuffle([0,1,2]).map((v,n)=>`<button type="button" class="response" data-choice="${v}"><span>${'АБВ'[n]}</span>${bank[id].options[v]}</button>`).join('');
  }
  function oralCard(i,open=false){
    const t=topics[i];
    return `<div class="speak"><div class="over">Ответьте вслух</div><h2>${t.oral[0]}</h2>
      <details class="concept" ${open?'open':''}><summary>Пример ответа</summary><p>${t.oral[1]}</p></details></div>`;
  }
  function bindAnswer(host,id,next=''){
    const box=host.querySelector('.why');
    host.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
      if(b.disabled)return;
      const ok=b.dataset.choice==='0';
      for(const row of host.querySelectorAll('[data-choice]')){
        row.disabled=true;
        row.classList.toggle('right',row.dataset.choice==='0');
      }
      b.classList.toggle('miss',!ok);
      box.innerHTML=`<h3>${ok?'Верно':'Разберём ошибку'}</h3>${answer(id)}${next}`;
      box.hidden=false;
      box.focus({preventScroll:true});
      box.scrollIntoView({block:'nearest'});
    });
  }
  function lesson(i){
    const t=topics[i];
    storage('last',i);
    const card=j=>`<section class="challenge coach" data-item="${j}"><div class="paper"><div class="over">Ситуация ${j%8+1} из 2</div>
      <h3>${bank[j].ask}</h3>${options(j)}<div class="why" tabindex="-1" hidden></div></div></section>`;
    display(`<div class="reading reader">
      <div class="split tools">${allTopics}<button type="button" class="type-control" aria-label="Увеличенный текст урока" data-cmd="size" aria-pressed="${storage('zoom')===true}">Аа</button>${link('test','Тест · 50','link')}</div>
      <details class="outline" id="lesson-outline" ${matchMedia('(min-width:1060px)').matches?'open':''}>
        <summary>${glyph('contents')}В этом уроке</summary>
        ${['Начало урока',...t.parts.map(p=>p[0]),'Две ситуации','Устный ответ'].map((x,n)=>`<button type="button" data-part="${n}">${x}</button>`).join('')}
      </details>
      <article class="paper lesson">${heading(i)}
       ${i===5?`<figure class="wire-photo"><img loading="lazy" decoding="async" src="assets/eb/line-small.webp" alt="На мокрой дороге лежит оборванный провод с оголёнными жилами" width="720" height="405"><figcaption>Остановитесь. Предупредите людей. Вызовите 112 из безопасного места.</figcaption></figure>`:''}
       <p class="basic-scene">${t.scene}</p>
       <p class="takeaway">${t.rule}</p>
       ${t.parts.map(([title,body],n)=>`<h2 data-piece>${title}</h2><p>${body}</p>${n===0?exercise(i):''}`).join('')}
       <div class="halt"><b>Где остановиться</b><p>${t.stop}</p></div>
       ${refs(i)}
       <h2 data-piece>Как поступите вы?</h2>
       ${deck(i,2).map(card).join('')}
       <section data-piece>${oralCard(i)}</section>
       <div class="actions pager">${link('topic-'+(i+1),'Все 8 вопросов по теме')}${button('done',i===7?'К устному опросу →':'Изучено · дальше →','')}</div>
      </article>
    </div>`);
    const article=view.querySelector('.lesson'),toc=view.querySelector('.outline');
    key.hidden=false;
    key.onclick=()=>{toc.open=true;toc.querySelector('summary').focus({preventScroll:true});toc.scrollIntoView();};
    const parts=[article,...article.querySelectorAll('[data-piece]')];
    for(const b of toc.querySelectorAll('button')){
      b.onclick=()=>{
        toc.open=matchMedia('(min-width:1060px)').matches;
        toc.querySelector('[aria-current]')?.removeAttribute('aria-current');
        b.setAttribute('aria-current','location');
        const node=parts[Number(b.dataset.part)];node.tabIndex=-1;node.focus({preventScroll:true});node.scrollIntoView();
      };
    }
    view.querySelectorAll('.challenge').forEach(el=>bindAnswer(el,+el.dataset.item));
    const board=article.querySelector('.load-board');
    if(board)board.onchange=()=>{
      const sum=[...board.querySelectorAll(':checked')].reduce((v,b)=>v+Number(b.value),0);
      board.classList.toggle('overload',sum>2200);
      board.querySelector('output').textContent=sum+' Вт · '+(sum>2200?'Превышение на '+(sum-2200)+' Вт. Не подключайте.':'Предел 2 200 Вт не превышен.');
    };
    article.querySelectorAll('[data-gap]').forEach(b=>b.onclick=()=>{
      const wide=b.dataset.gap==='wide';
      article.querySelector('.soil').classList.toggle('apart',wide);
      article.querySelectorAll('[data-gap]').forEach(a=>a.setAttribute('aria-pressed',String(a===b)));
      article.querySelector('output').textContent=wide?'При широком шаге разность потенциалов может стать больше. Так выходить опасно.':'Когда стопы рядом, разность потенциалов между ними обычно меньше. Опасность остаётся.';
    });
    view.querySelector('[data-cmd=done]').onclick=()=>{
      storage('read-'+i,true);
      location.hash=i===7?'oral':'lesson-'+(i+2);
    };
  }

  function firstAid(){
    menu('Электротравма',`<div class="aid-alert"><b>Если это происходит сейчас</b><p>Остановитесь в безопасном месте. Предупредите людей. Вызовите 112, сообщите о риске поражения током и пострадавших.</p><a class="btn" href="tel:112">Позвонить 112</a></div>
      <h2>Питание неизвестно</h2><p>Не касайтесь человека, оборудования или провода. Не входите в опасную зону. Требуйте срочного отключения у специалистов. Выполняйте указания диспетчера.</p>
      ${link('lesson-6','Провод на земле →','link')}
      <h2>Только когда подход безопасен</h2>
      <ol class="aid-order"><li>Быстро проверьте, есть ли продолжающееся наружное кровотечение. При наличии остановите его.</li>
      <li>Осторожно потрогайте взрослого за плечи и громко обратитесь к нему. Если отвечает, обеспечьте покой, осмотрите и наблюдайте до передачи медикам.</li>
      <li>Если реакции нет, запрокиньте голову с подъёмом подбородка и до 10 секунд проверяйте нормальное дыхание зрением, слухом и щекой.</li></ol>
      <div class="takeaway"><b>Без сознания, дышит нормально</b><p>Вызовите скорую, если ещё не вызвали. Придайте устойчивое боковое положение, если травма не препятствует. Иначе удерживайте дыхательные пути открытыми. Следите за дыханием.</p></div>
      <div class="halt"><b>Без сознания и нет нормального дыхания</b><p>Редкие судорожные вздохи не считаются нормальным дыханием. Обеспечьте вызов 112 или 103. Немедленно начните СЛР взрослому на твёрдой ровной поверхности.</p>
      <p>Нажимайте на центр грудной клетки 100–120 раз в минуту на глубину 5–6 см. Чередуйте 30 нажатий и 2 вдоха, если обучены и можете их сделать. Иначе непрерывно нажимайте. Используйте АНД при наличии, выполняйте команды прибора и диспетчера.</p></div>
      ${link('lesson-8','Подробно о первой помощи →','dark')}${refs(7)}`,'Первая помощь взрослому');
  }
  function oral(){
    menu('Репетиция устного опроса',`<p>Представьте своё рабочее место. Ответьте без подсказки, затем откройте пример и добавьте детали своей работы.</p>
      ${topics.map((t,i)=>`<section class="oral-item">${oralCard(i)}<a href="#lesson-${i+1}">Повторить урок ${i+1} →</a></section>`).join('')}
      <div class="takeaway"><b>Перед инструктажем узнайте</b><p>Где выход и аптечка? Кому сообщить о поломке? Какие приборы разрешены именно вам? Кто отвечает за отключение оборудования?</p></div>
      <p class="note">${notice}</p>${link('test','К тренировке →','dark')}`);
  }
  function memo(){
    menu('Памятка перед сменой',`<p>Повторите главное. При печати вы получите полный конспект восьми уроков с примерами устных ответов.</p>
      ${button('print',glyph('print')+' Печать','dark')} <a class="btn alt" download href="assets/Электробезопасность.pdf?v=261222a">Скачать PDF · 8 стр.</a>
      ${topics.map((t,i)=>`<section class="memo-part"><h2>${i+1}. ${t.title}</h2><p>${t.rule}</p>
      <div class="only-print">${t.parts.map(([title,text])=>`<h3>${title}</h3><p>${text}</p>`).join('')}
      <b>${t.oral[0]}</b><p>${t.oral[1]}</p><small>${t.refs.map(k=>introSources[k][0]).join(' · ')}</small></div>
      <p>${t.stop}</p><a href="#lesson-${i+1}">Разобрать подробнее →</a></section>`).join('')}<p class="note">${notice}</p>`);
  }
  let term='';
  function guide(){
    menu('Разборы вопросов',`<p>Все 64 задания по темам. Выберите вопрос, чтобы проверить себя и прочитать объяснение.</p>
      <div class="lookup">${glyph('search')}<input type="search" id="guide-search" maxlength="96" aria-label="Поиск заданий" placeholder="Например, удлинитель"></div>
      <div class="guide-tools"><span id="matches" role="status"></span>${button('clear','Сбросить','link')}</div>
      <div class="guide-list"></div>`,'Справочник · I группа');
    const field=view.querySelector('input'),list=view.querySelector('.guide-list');
    const norm=s=>s.toLowerCase().replaceAll('ё','е').trim();
    const update=()=>{
      term=field.value;
      const words=norm(term).split(/\s+/),number=/^(?:№|#)\s*(\d{1,2})$/.exec(term.trim());
      let count=0;
      list.innerHTML=topics.map((t,i)=>{
        const ids=deck(i,8).filter(id=>{
          const q=bank[id],text=norm([q.ask,q.options[0],q.why,q.source,t.title,'№ '+(id+1)].join(' '));
          return number?id+1===Number(number[1]):words.every(w=>text.includes(w));
        });
        if(!ids.length)return '';
        count+=ids.length;
        return `<details class="chapter" ${term.trim()?'open':''}><summary>${subject(t.icon-1)}<span>${t.title}</span><small>${ids.length}</small></summary>
          ${ids.map(id=>`<details class="concept"><summary>${bank[id].ask}</summary>${answer(id)}
          <div class="actions">${link('topic-'+(i+1),'Проверить себя по теме')}${link('lesson-'+(i+1),'К уроку →','link')}</div></details>`).join('')}</details>`;
      }).join('');
      view.querySelector('#matches').textContent=count?'Найдено · '+count+' из 64':'Измените запрос';
      view.querySelector('[data-cmd=clear]').hidden=!term;
    };
    field.oninput=update;field.value=term;update();
    view.querySelector('[data-cmd=clear]').onclick=()=>{field.value='';update();field.focus();};
  }
  function practice(ids,title,returnTo='materials'){
    const order=shuffle(ids),errors=[];
    let n=0;
    function ask(){
      const id=order[n],q=bank[id];
      if(!q){
        menu('Верно с первого раза · '+(n-errors.length)+' из '+n,`<p>${errors.length?'Вернитесь к трудным моментам.':'Все ситуации разобраны. Попробуйте объяснить решения своими словами.'}</p>
        ${errors.length?button('retry','Повторить ошибки · '+errors.length,'dark'):''}
        ${errors.map(i=>`<details class="concept"><summary>${bank[i].ask}</summary>${answer(i)}<a href="#lesson-${bank[i].topic+1}">К уроку →</a></details>`).join('')}
        <div class="actions pager">${link(returnTo,'Назад')}${link('test','Тест · 50 →','')}</div>`,title);
        const retry=view.querySelector('[data-cmd=retry]');
        if(retry)retry.onclick=()=>practice(errors,'Повторение',returnTo);
        return;
      }
      display(`<div class="reading coach"><div class="split">${link(returnTo,'← Назад','link')}<b>${n+1} из ${order.length}</b></div>
        <section class="paper"><div class="over">${title} · Без оценки</div>${progress(n,order.length)}<h1>${q.ask}</h1>
          ${options(id)}<div class="why" tabindex="-1" hidden></div></section></div>`);
      const box=view.querySelector('.coach');
      bindAnswer(box,id,`<div class="actions">${button('next',n===order.length-1?'Итог →':'Дальше →','')}${link('lesson-'+(q.topic+1),'К уроку','link')}</div>`);
      box.onclick=e=>{
        if(e.target.closest('[data-cmd=next]')){
          if(box.querySelector('.miss'))errors.push(id);
          n++;ask();
        }
      };
    }
    ask();
  }
  function test(){
    const r=attempt(),complete=doneTest(r);
    const msg=complete?'Последний результат · '+score(r)+' из 50':'Сохранено ответов · '+(r?.answers.length||0)+' из 50';
    menu('Учебный тест',`<div class="brief"><p>Случайные задания по всем восьми темам. Варианты ответа тоже перемешиваются.</p>
      <section class="scheme"><h2>Для зачёта на портале</h2><div class="exam-facts"><span><b>50</b>вопросов</span><span><b>47</b>верных</span><span><b>3</b>ошибки максимум</span></div></section></div>
      <p class="note">Анонимно, без отправки данных. На этом устройстве можно прервать тест и продолжить с сохранённого вопроса.</p>
      ${r?`<section class="takeaway"><b>${msg}</b><div class="actions">${link('training',complete?'Открыть разбор →':'Продолжить →','dark')}</div></section>`:''}
      <div class="actions">${button('start',r?'Новая попытка':'Начать тест →','')}${link('practice','16 ситуаций')}</div>
      <p>${notice}</p><a href="#oral">Подготовиться к устному опросу →</a>${refs(0)}`,'I группа · 64 задания','modes-page');
    view.querySelector('[data-cmd=start]').onclick=()=>{
      if(r&&!complete&&!confirm('Начать заново? Сохранённые ответы этой тренировки будут заменены.'))return;
      storeTest(r,create(),()=>{
        if(location.hash==='#training')question();
        else location.hash='training';
      });
    };
  }
  function changed(){
    menu('Тест изменён в другой вкладке',`<p>Загрузите сохранённые ответы, чтобы продолжить.</p>${button('sync','Обновить','dark')}`);
  }
  function storeTest(previous,next,after){
    const commit=()=>{
      if(JSON.stringify(previous)!==JSON.stringify(attempt()))return changed();
      storage('test',next);
      after();
    };
    if(navigator.locks?.request)return navigator.locks.request(ns+'test',commit);
    commit();
  }
  function question(){
    const r=attempt();
    if(!r)return test();
    if(doneTest(r))return summary(r);
    const i=r.answers.length,q=bank[r.order[i]];
    display(`<div class="reading"><div class="split quiz-count"><a href="#test">← К условиям</a><b>Вопрос ${i+1} из 50</b></div>
      <form class="paper quiz" aria-labelledby="prompt"><div class="quiz-status">
      <div class="quiz-line"><div class="over">Выберите один ответ</div><span class="answered">${i*2}%</span></div>
      <div class="quiz-track">${progress(i,50)}</div></div><h1 id="prompt">${q.ask}</h1>
      ${r.variants[i].map((v,n)=>`<label><b class="letter">${'АБВ'[n]}</b><input type="radio" name="answer" required value="${v}"><span>${q.options[v]}</span></label>`).join('')}
      <div class="actions quiz-end"><button class="btn dark" type="submit" disabled>${i===49?'Завершить тест':'Подтвердить ответ →'}</button>
      <a href="#test" class="pause">${glyph('pause')}Сделать перерыв</a></div></form></div>`);
    const form=view.querySelector('form'),submit=form.querySelector('button');
    if(i>0)form.querySelector('.quiz-track').style.setProperty('--lit',(2*i-1)+'%');
    form.onchange=()=>{submit.disabled=false;};
    form.onsubmit=e=>{
      e.preventDefault();
      const v=new FormData(form).get('answer');
      if(v===null||submit.disabled||!r.variants[i].includes(Number(v)))return;
      submit.disabled=true;
      const next={...r,answers:[...r.answers,Number(v)]};
      storeTest(r,next,()=>{if(form.isConnected)doneTest(next)?summary(next,true):question();});
    };
  }
  function summary(r,fresh=false){
    const ok=passed(r),sum=score(r),errors=50-sum;
    const entries=r.order.map((id,i)=>({id,i,a:r.answers[i]})).sort((a,b)=>Number(!!b.a)-Number(!!a.a));
    const wrong=entries.filter(x=>x.a).map(x=>x.id);
    const safety=[...new Set(wrong.map(id=>bank[id].topic).filter(t=>t>=4))];
    display(`<div class="reading result">${back}<section class="paper"><div class="outcome ${ok?'pass':'repeat'}">
      <div class="outcome-copy"><div class="over">Учебный тест · I группа</div>
      <h1>${ok?'Зачёт':'Не зачтено'}<span> · </span><b>${sum} из 50</b></h1>
      <p>${ok?'Поздравляем! Тренировка пройдена.':'Для зачёта нужно 47 верных ответов. Разберите ошибки и повторите попытку.'}</p>
      <div class="stats"><b>${sum*2}% верно</b><b>Ошибок · ${errors}</b><b>Допускается · 3</b></div></div>
      ${ok?`<div class="spark-stage"><div class="medal"><div class="medallion">${ebFinish.badge(4)}</div>
        <button type="button" class="replay" aria-label="Повторить салют" title="Повторить салют"><span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8.5 8.5 0 1 1 2 8M4 4v6h6"/></svg></span></button></div></div>`:`<div class="medal">${ebFinish.badge(5)}</div>`}
      <div class="quiz-track complete" aria-hidden="true">${progress(50,50)}</div></div>
      ${errors?button('mistakes',glyph('mistakes')+' Разобрать '+errors+' '+(errors%10===1&&errors!==11?'ошибку':[2,3,4].includes(errors%10)&&![12,13,14].includes(errors)?'ошибки':'ошибок'),'discuss'):''}
      ${safety.length?`<div class="priority"><b>Повторите в первую очередь</b>${safety.map(i=>`<a href="#lesson-${i+1}">${topics[i].title} →</a>`).join('')}</div>`:''}
      <p class="note">${notice}</p>
      <div class="actions pager">${link('oral','Устный опрос','dark')}${link('test','К условиям')}${button('print','Печать','link')}</div>
      <h2 tabindex="-1" id="answers">Разбор ответов</h2>
      ${errors?button('repeat','Решить ошибки заново','dark'):''}
      ${entries.map(({id,i,a})=>`<details class="concept answered-item ${a?'incorrect':'correct'}" ${a?'open':''}>
        <summary><span><b class="answer-state">${glyph(a?'close':'check')}${a?'Ошибка':'Верно'} · ${i+1}</b>${bank[id].ask}</span></summary>
        ${a?`<p class="your-answer">Ваш выбор · ${bank[id].options[a]}</p>`:''}${answer(id)}
        <a href="#lesson-${bank[id].topic+1}">${topics[bank[id].topic].title} →</a></details>`).join('')}</section></div>`);
    if(ok)ebShow.result(view.querySelector('.spark-stage'),fresh);
    if(errors)view.querySelector('[data-cmd=repeat]').onclick=()=>practice(wrong,'Повторение ошибок','training');
  }
  function route(){
    const hash=location.hash.slice(1);
    document.documentElement.classList.toggle('large-reading',storage('zoom')===true);
    if(hash==='desk'){
      menu('Найдите опасности',`<div id="desk-host"></div><div class="actions pager">${link('lesson-3','К осмотру прибора')}${link('practice','16 ситуаций →','dark')}</div>${refs(2)}`,'Практикум · I группа','desk-page');
      return introDesk(document.getElementById('desk-host'));
    }
    if(['practice','simulator-block'].includes(hash))return practice(topics.flatMap((_,i)=>shuffle(deck(i,8)).slice(0,2)),'Ситуации');
    if(hash==='oral')return oral();
    if(hash==='first-aid')return firstAid();
    if(hash==='guide')return guide();
    if(hash==='memo')return memo();
    if(hash==='test'||hash==='test-gate')return test();
    if(hash==='training')return question();
    const match=/^(lesson|topic)-([1-8])$/.exec(hash);
    if(match){
      const i=+match[2]-1;
      return match[1]==='lesson'?lesson(i):practice(deck(i,8),topics[i].title,'lesson-'+(i+1));
    }
    home(hash==='topics');
  }
  view.addEventListener('click',e=>{
    const button=e.target.closest('[data-cmd]');
    if(!button)return;
    switch(button.dataset.cmd){
      case 'print':window.print();break;
      case 'sync':route();break;
      case 'size':{
        const on=document.documentElement.classList.toggle('large-reading');
        storage('zoom',on);button.setAttribute('aria-pressed',String(on));break;
      }
      case 'mistakes':{
        const h=view.querySelector('#answers');h.focus({preventScroll:true});h.scrollIntoView();break;
      }
    }
  });
  window.addEventListener('storage',e=>{
    if(e.key!==ns+'test'&&e.key!==null)return;
    if(view.querySelector('.quiz'))changed();
    else if(view.querySelector('.modes-page,.result'))route();
  });
  addEventListener('hashchange',route);
  addEventListener('pageshow',e=>{if(e.persisted)route();});
  route();
})();
