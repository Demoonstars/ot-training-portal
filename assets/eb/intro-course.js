(()=>{
  'use strict';
  const view=document.getElementById('view'),key=document.querySelector('.outline-key');
  const topics=introLessons,{bank,create,shuffle,valid,score,passed,length:total,threshold,limit}=introExam;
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
  window.ebFinder?.(()=>topics.map((t,i)=>({title:t.title,section:t.short,done:done(i)})),route);
  const readCount=()=>topics.filter((_,i)=>done(i)).length;
  function attempt(){
    const saved=storage('test20');
    return valid(saved)?saved:null;
  }
  const doneTest=r=>r?.answers.length===total;
  const recordIcon='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v3"/></svg>';
  const back='<a href="#materials">← К курсу</a>';
  const allTopics='<a href="#topics">← Все уроки</a>';
  const progress=(v,n)=>`<progress value="${v}" max="${n}" aria-label="Прогресс"></progress>`;
  const link=(hash,title,style='alt')=>`<a class="btn ${style}" href="#${hash}">${title}</a>`;
  const button=(cmd,title,style='alt')=>`<button type="button" class="btn ${style}" data-cmd="${cmd}">${title}</button>`;
  const photos=['cabinet','printer','tear','kettle','exit','storm','phone','kit'];
  const light=document.documentElement.matches('.light-device,.save-data');
  // Координаты четырёх лампочек и осей ветвей на intro-lamp-1152.
  // Пары хвоинок собраны в несколько контуров. Меняем только яркость
  // группы вместе с её лампочкой, геометрия в кадре не пересчитывается.
  function windowFir(){
    if(light)return '';
    const bulbs=[[946,56],[1059,49],[1115,12],[1118,85]];
    const sprigs=[
      [[945,16,813,61,6],[934,39,875,116,-5],[949,50,929,97,5]],
      [[1026,11,969,114,10],[1059,19,1025,76,2]],
      [[1092,20,1055,65,4],[1148,3,1111,37,-3]],
      [[1128,64,1000,139,3],[1117,90,1056,192,6],[1135,89,1135,173,2]]
    ];
    return bulbs.map(([cx,cy],j)=>{
      const ink=['','',''];
      for(const [x,y,tx,ty,arc] of sprigs[j]){
        const dx=tx-x,dy=ty-y,length=Math.hypot(dx,dy),u=dx/length,v=dy/length;
        const n=Math.ceil(length/4.7);
        for(let i=0;i<n;i++)for(const side of [-1,1]){
          const p=(i+.45+.23*side)/n,bend=arc*4*p*(1-p);
          const a=x+p*dx-v*bend,b=y+p*dy+u*bend;
          const s=Math.sin(i*42.31+j+side*2.7),d=10+3*s;
          const h=side*(8+3*Math.sin(i*4.1-side))*(1-.38*p);
          const ex=a+u*d-v*h,ey=b+v*d+u*h;
          const distance=Math.hypot(ex-cx,ey-cy);
          if(distance<9||Math.hypot(a-cx,b-cy)<9)continue;
          const k=distance<35?2:distance<72?1:0;
          const w=side*(.43+.19*s);
          ink[k]+='M'+Math.round(a)+' '+Math.round(b)+'Q'+Math.round(a+u*d*.84-v*h*.28)+' '+
            Math.round(b+v*d*.84+u*h*.28)+' '+Math.round(ex)+' '+Math.round(ey)+
            'L'+(a-v*w).toFixed(1)+' '+(b+u*w).toFixed(1)+'Z';
        }
      }
      return `<i><svg viewBox="${cx-160} ${cy-160} 320 320" focusable="false" aria-hidden="true">
        <path fill="#d0edcd" opacity=".23" d="${ink[0]}"/>
        <path fill="#ffe59e" opacity=".42" d="${ink[1]}"/>
        <path fill="#fff1ba" opacity=".82" d="${ink[2]}"/></svg></i>`;
    }).join('');
  }
  const thumb=(i,small=false)=>{
    const base='assets/eb/intro-'+photos[i];
    const compact=light||(small&&matchMedia('(max-width:540px)').matches);
    return `<img loading="lazy" decoding="async" width="600" height="398" src="${base}${compact?'-264':''}.webp" alt="">`;
  };
  const heading=i=>`<div class="chapter-shot"><div><div class="over">I группа · Урок ${i+1} из 8</div><h1>${topics[i].title}</h1>${window.ebExample?.position(i)||''}</div>${thumb(i)}</div>`;
  const refs=i=>`<details class="basic-sources"><summary>Документы и памятки</summary>${topics[i].refs.map(code=>{
    const [label,url]=introSources[code];
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  }).join('')}</details>`;
  const lampView=!document.documentElement.classList.contains('save-data')&&window.IntersectionObserver?new IntersectionObserver(([entry])=>{
    entry.target.classList.toggle(light?'lite-desk':'at-desk',entry.isIntersecting);
    if(entry.isIntersecting)entry.target.classList.add(light?'lite-unfolded':'unfolded');
  }):null;
  function display(html){
    lampView?.disconnect();
    ebShow.stop();
    key.hidden=true;
    view.innerHTML=html;
    const h=view.querySelector('h1');
    h.tabIndex=-1;h.focus({preventScroll:true});scrollTo(0,0);
    document.title=h.textContent+' · I группа | Электробезопасность';
  }
  const menu=(title,body,over='I группа',wide='')=>display(`<div class="reading ${wide}">${back}<section class="paper">
    <div class="over">${over}</div><h1>${title}</h1>${body}</section></div>`);
  const deck=i=>introExam.byTopic[i];
  let returnId=null;
  function showItem(target){
    if(!target)return;
    target.open=true;
    const chapter=target.closest('.chapter');
    if(chapter)chapter.open=true;
    target.querySelector('summary').focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
  function topicCards(){
    return topics.map((t,i)=>`<a class="unit-link ${done(i)?'learned':''}" href="#lesson-${i+1}">
      ${thumb(i,true)}<span><small>${done(i)?'✓ Изучено':'Урок 0'+(i+1)}</small><b>${t.title}</b><span>${t.short}</span></span>${glyph('chevron')}</a>`).join('');
  }
  const notice='Результат тренировки не присваивает I группу. Для присвоения нужен инструктаж с устным опросом и при необходимости проверкой навыков.';
  // Вторая ситуация проверяет перенос правила на новый пример. В экзаменационный банк не входит.
  const transfer=[
    ['Ключ от щита оставили вам. Коллега предлагает просто посмотреть, какой автомат отключился.','Щит оставлю закрытым. Передам руководителю, где исчезло питание, и вызову ответственного за обслуживание. Ключ не даёт полномочий.'],
    ['Новый сотрудник в сухой обуви предлагает ещё раз коснуться корпуса.','Остановлю его. Сухая обувь не гарантирует защиту. Исключу использование прибора, предупрежу остальных и сообщу о неисправности. Если человека уже ударило током, вызову медицинскую помощь.'],
    ['На вилке прибора виден след нагрева, но розетка выглядит целой. Что передать специалисту?','Назову место, прибор и обнаруженный след. Попрошу проверить и вилку, и розетку. В другую розетку для проверки прибор не включу.'],
    ['Удлинитель рассчитан на 2 200 Вт. К чайнику на 1 500 Вт хотят добавить прибор на 800 Вт.','Вместе получится 2 300 Вт. Это на 100 Вт больше предела. Не подключу второй прибор. Проверю требования инструкций и разрешённые варианты подключения.'],
    ['Вода подошла к сетевому фильтру. Дыма пока нет. Можно убрать воду тряпкой?','Не буду заходить в воду, касаться фильтра или вытирать пол рядом. Предупрежу людей и потребую безопасного отключения у специалистов. При угрозе людям вызову 112 из безопасного места.'],
    ['Вы уже в стороне от провода, а со двора к нему бежит человек.','Предупрежу голосом, не приближаясь. Из безопасного места вызову 112, укажу адрес и ориентиры. Даже если искр нет, подходить нельзя.'],
    ['Рядом с оборудованием человек без движения. Никто не знает, отключено ли питание.','Останусь в безопасном месте. Предупрежу других, организую вызов 112 и срочное отключение специалистами. До устранения опасности не буду касаться человека или оборудования.'],
    ['Место безопасно. У взрослого восстановилось нормальное дыхание, но сознания нет. Повороту ничто не мешает.','Прекращу нажатия. Придам устойчивое боковое положение, проконтролирую вызов скорой и буду следить за дыханием. Если нормальное дыхание исчезнет, возобновлю СЛР.']
  ];
  function rehearse(repeat){
    const queue=shuffle(topics.map((_,i)=>i).filter(i=>!repeat||storage('oral-'+i)==='again'));
    if(!queue.length)return oral();
    let n=0;
    function show(){
      if(n===queue.length){
        const more=topics.map((_,i)=>i).filter(i=>storage('oral-'+i)==='again');
        menu('Репетиция завершена',`<p>Вы разобрали ${n} из ${n} ситуаций. Отметки отражают вашу самооценку.</p>
        ${more.length?`<section class="priority"><b>Повторить · ${more.length}</b>${more.map(i=>link('lesson-'+(i+1),topics[i].title,'link')).join('')}</section>${button('once-more','Повторить сложные','dark')}`:'<p>Теперь попробуйте объяснить те же решения на своём рабочем месте.</p>'}
        <div class="actions">${link('oral','Устный опрос')}${link('test','К тесту →','dark')}</div><p class="note">${notice}</p>`);
        const again=view.querySelector('[data-cmd=once-more]');
        if(again)again.onclick=()=>rehearse(true);
        return;
      }
      const i=queue[n],t=topics[i];
      const [question,answer]=transfer[i];
      menu('Как вы поступите?',`<div class="rehearse-top">${thumb(i,true)}<div><b>${t.title}</b><small>Задание ${n+1} из ${queue.length}</small>${progress(n+1,queue.length)}</div></div>
        <p class="rehearse-prompt">${question}</p>
        <p class="note">Скажите вслух, что сделаете и почему. Запись голоса не ведётся.</p>
        ${button('reveal','Сверить ответ →','dark')}
        <div class="rehearse-key" hidden><div class="takeaway" tabindex="-1"><b>Пример ответа</b><p>${answer}</p></div>
        <details class="concept"><summary>Что запомнить</summary><p>${t.rule}</p><p>${t.stop}</p></details>
        <div class="actions">${button('again','Нужно повторить')}${button('ok','Ответил уверенно →','dark')}</div></div>
        <a class="btn link" href="#oral">← К устному опросу</a>`,'Репетиция · без оценки','rehearsal');
      const reveal=view.querySelector('[data-cmd=reveal]'),panel=view.querySelector('.rehearse-key');
      reveal.onclick=()=>{
        reveal.hidden=true;
        panel.hidden=false;
        panel.firstElementChild.focus({preventScroll:true});
        panel.scrollIntoView({block:'nearest'});
      };
      panel.querySelectorAll('button[data-cmd]').forEach(b=>b.onclick=()=>{
        storage('oral-'+i,b.dataset.cmd);
        n++;show();
      });
    }
    show();
  }
  function home(focus){
    const count=readCount();
    const r=attempt(),last=storage('last');
    const first=Number.isInteger(last)&&topics[last]?last:0;
    const start=topics.map((_,n)=>(first+n)%topics.length).find(i=>!done(i))??-1;
    const hot=doneTest(r)?'Результат':r?'К тесту · '+r.answers.length+'/'+total:'Тест · 20';
    display(`<div class="dashboard">
      <section class="foyer">
        <div class="foyer-copy">
          <div class="brass"><span>I группа</span> Инструктаж</div>
          <h1>Электробезопасность</h1>
          <p>Для неэлектротехнического персонала</p>
          <div class="actions">${start===-1?link('oral','Устный опрос →',''):link('lesson-'+(start+1),count||last!==null?'Продолжить →':'Начать с нуля →','')}
          ${link(r?'training':'test',glyph('practice')+hot)}</div>
          <a class="lesson-meter" href="#topics"><span aria-hidden="true">${topics.map((_,i)=>`<i class="${done(i)?'filled':''}"></i>`).join('')}</span>Изучено ${count} из 8</a>
          <a class="with-code" href="el-group-1-record.html">${recordIcon}Именной тест с ФИО →</a>
        </div>
        <div class="lamp-art">
          <button type="button" class="lamp-switch" data-cmd="lamp" aria-label="Свет настольной лампы" aria-pressed="${storage('lamp')!==false}">
            <span class="lit-window" aria-hidden="true"></span>
            <span class="paper-stage" aria-hidden="true">
              <span class="glass-lights">${windowFir()}</span>
              <span class="outside">
                <i class="roof-air"></i><i class="roof-glow"></i>
                <i class="street-lights"></i><i class="house-lights"></i>
              </span>
              <span class="lamp-shimmer"></span>
              <span class="paper-book">
                <i class="paper-crease"></i>
                <span class="skyline">
                  <i class="town-west"></i>
                  <i class="town-tower"><i class="town-clock"></i></i>
                  <i class="town-east"></i>
                </span>
                <i class="paper-foot"></i>
                <span class="paper-village">
                  <i class="paper-star"></i><i class="paper-windows"></i>
                  <i class="fold-lights"></i>
                  <svg class="attic" viewBox="0 0 28 34" focusable="false" aria-hidden="true">
                    <path fill="#48261d" d="M3 35Q2 27 7 24Q10 22 9 18Q6 16 7 12L6 5L11 9Q14 8 16 9L21 5L20 12Q21 15 18 18Q17 21 21 25Q25 27 24 35Z"/>
                    <path stroke="#975322" stroke-width="1.5" d="M14 0V34M0 12H28M0 24H28"/>
                  </svg>
                  <i class="paper-smoke"></i><i class="paper-dust"></i>
                </span>
              </span>
            </span>
            <span class="toggle"><i></i>Лампа</span>
          </button>
        </div>
      </section>
      <div class="shortcuts">
        <a href="#topics">${glyph('catalog')}Все уроки</a>
        <a href="#guide">${glyph('search')}Разборы · ${bank.length}</a>
        <a href="#oral">${glyph('case')}Устный опрос</a>
        <a href="#memo">${glyph('guide')}Памятка</a>
      </div>
      ${window.ebExample?.library(topics,2)||''}
      <section class="field-work" aria-label="Практикум">
        <a href="#desk" class="inspect">
          <img src="assets/eb/intro-office-576.webp" alt="" width="576" height="384" decoding="async">
          <div><span class="over">Осмотр · 4 участка</span><strong>Рабочее место</strong><small>Найдите опасные детали и решите, можно ли начать работу.</small>
          <b>${storage('desk')?'Осмотреть снова':'Осмотреть стол'} ${glyph('chevron')}</b></div></a>
        <a href="#practice" class="cases">
          <img src="assets/eb/intro-bell.webp" alt="" width="600" height="398" decoding="async">
          <div><span class="over">Практика · 16 ситуаций</span><strong>Случаи на смене</strong><small>Выберите действие и сразу узнайте, что стоило учесть.</small>
          <b>Начать разбор ${glyph('chevron')}</b></div></a>
      </section>
      <section class="basic-path" id="units"><div class="split"><h2 tabindex="-1">Уроки по порядку</h2><strong>${count} из 8</strong></div>
      ${progress(count,8)}<div class="unit-list">${topicCards()}</div></section>
      <a class="coach-link" href="#oral"><span class="coach-icon">${glyph('contents')}</span><span><strong>Подготовьтесь к устному опросу</strong><small>Сначала ответьте вслух. Затем сверьтесь с подсказкой.</small></span><b>→</b></a>
      </div>`);
    lampView?.observe(view.querySelector('.lamp-switch'));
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
    ['Ориентиры СЛР','Угроза тока устранена. Кровотечения нет, взрослый без сознания и не дышит нормально. Вызовите скорую или поручите это помощнику. Начинайте СЛР.']
  ];
  function exercise(i){
    const [title,desc]=checks[i];
    let tools='';
    if(i===2)tools=link('desk','Осмотреть рабочее место →','');
    if(i===3)tools=`<div class="load-board">${['Чайник · 1 500 Вт','Обогреватель · 1 000 Вт','Монитор · 60 Вт'].map((s,j)=>`<label><input type="checkbox" value="${[1500,1000,60][j]}">${s}</label>`).join('')}
      <meter aria-label="Сумма мощностей в ваттах" min="0" max="2560" low="1" high="2200" optimum="1500" value="0"></meter><output aria-live="polite">0 из 2 200 Вт</output><small>Даже в пределах мощности проверяйте инструкцию, условия и разрешение на подключение.</small></div>`;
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
    if(i===7)tools=`<div class="adult-beats"><b>100–120 <small>в минуту</small></b><b>5–6 см <small>глубина</small></b><b>30 и 2 <small>нажатий и вдохов</small></b></div><small>Для взрослого. Если вдохи выполнить нельзя, продолжайте нажатия.</small>`;
    return `<section class="onsite"><h2>${title}</h2><p>${desc}</p>${tools}</section>`;
  }
  function contrast(i){
    const [title,a,b]=introPairs[i];
    return `<section class="compare" data-piece>
      <span class="over">Сравните ситуации</span>
      <h2>${title}</h2>
      <div class="pair-switch">${[a,b].map(([label],idx)=>`<button type="button" aria-pressed="${!idx}" aria-controls="comparison" data-compare="${idx}">${label}</button>`).join('')}</div>
      <div id="comparison" aria-live="polite">${[a,b].map(([,label,body],idx)=>`<div ${idx?'hidden':''}><b>${label}</b><p>${body}</p></div>`).join('')}</div></section>`;
  }
  function answer(id,choice=0){
    const q=bank[id];
    const {tip,source:caption,refs:[primary,other]}=q;
    const source=(code,text=introSources[code][0])=>`<a href="${introSources[code][1]}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`;
    const why=choice?`<div class="wrong-hint"><b>В чём ошибка</b><p>${introTraps[id][choice-1]}</p></div>`:'';
    return `${why}<div class="solution"><b>Верный ответ</b><p>${q.options[0]}</p></div><p>${q.why}</p>${ebStudy.insight(tip)}
      <div class="rule-refs">${source(primary,caption)}${other?source(other):''}</div>`;
  }
  function alternatives(id){
    return `<details class="distractors"><summary>Почему другие варианты не подходят</summary>${introTraps[id].map((tip,k)=>`<p><b>${bank[id].options[k+1]}</b></p><p>${tip}</p>`).join('')}</details>`;
  }
  function situations(topic,section,selected){
    const ids=deck(topic).filter(id=>bank[id].section===section);
    if(!ids.length)return '';
    const expanded=ids.includes(selected);
    return `<details class="rule-cases" ${expanded?'open':''}>
      <summary>Разбор заданий по этому правилу <span>${ids.length}</span></summary>
      ${ids.map(id=>`<details class="rule-item" data-situation="${id}" ${selected===id?'open':''}>
        <summary>№ ${id+1} · ${bank[id].ask}</summary>${answer(id)}${alternatives(id)}</details>`).join('')}
      </details>`;
  }
  function rule(id){
    const q=bank[id],[title,body]=topics[q.topic].parts[q.section-1];
    return `<details class="rule-copy"><summary>Урок ${q.topic+1} · ${title}</summary><p>${body}</p></details>`;
  }
  function ruleLink(id,from){
    const q=bank[id];
    return `<a class="to-rule" href="#${from}-${id+1}">Урок ${q.topic+1} · ${topics[q.topic].parts[q.section-1][0]} →</a>`;
  }
  function options(id){
    return shuffle([0,1,2]).map((v,n)=>`<button type="button" class="response" data-choice="${v}"><span>${'АБВ'[n]}</span>${bank[id].options[v]}</button>`).join('');
  }
  function oralCard(i,open=false){
    const t=topics[i];
    return `<div class="speak"><div class="over">Ответьте вслух</div><h2>${t.oral[0]}</h2>
      <details class="concept" ${open?'open':''}><summary>Пример ответа</summary><p>${t.oral[1]}</p><p class="oral-points"><b>Проверьте себя.</b> ${introPairs[i][3]}</p></details></div>`;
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
      box.innerHTML=`<h3>${ok?'Верно':'Разберём ошибку'}</h3>${answer(id,+b.dataset.choice)}${next}`;
      box.hidden=false;
      box.focus({preventScroll:true});
      box.scrollIntoView({block:'nearest'});
    });
  }
  function lesson(i,section=0,from=null,selected=null){
    const t=topics[i];
    if(!from)storage('last',i);
    const origin=from?`<a href="#${from}" class="back-review">← ${from==='training'?'К разбору':'К вопросу'}</a>`:allTopics;
    const card=(j,k)=>`<section class="challenge coach" data-item="${j}"><div class="paper"><div class="over">Ситуация ${k+1} из 2</div>
      <h3>${bank[j].ask}</h3>${options(j)}<div class="why" tabindex="-1" hidden></div></div></section>`;
    display(`<div class="reading reader">
      <div class="split tools">${origin}<button type="button" class="type-control" aria-label="Увеличенный текст урока" data-cmd="size" aria-pressed="${storage('zoom')===true}">Аа</button>${link('test','Тест · 20','link')}</div>
      <details class="outline" id="lesson-outline" ${matchMedia('(min-width:1060px)').matches?'open':''}>
        <summary>${glyph('contents')}В этом уроке</summary>
        ${['Начало урока',...t.parts.map(p=>p[0]),'Сравнение','Две ситуации','Устный ответ'].map((x,n)=>`<button type="button" data-part="${n}">${x}</button>`).join('')}
      </details>
      <article class="paper lesson">${heading(i)}
       ${i===5?'<p class="wire-call">Не приближайтесь. Предупредите людей и звоните 112 из безопасного места.</p>':''}
       <p class="basic-scene">${t.scene}</p>
       <p class="takeaway">${i===5?'Опасным может оказаться и грунт. Ток растекается по земле, поэтому можно пострадать, даже не коснувшись провода.':t.rule}</p>
       ${window.ebExample?.(i)||''}
       ${t.parts.map(([title,body],n)=>`<h2 data-piece>${title}</h2><p>${body}</p>${n===0?exercise(i):''}${situations(i,n+1,selected)}`).join('')}
       ${contrast(i)}
       <div class="halt"><b>Где остановиться</b><p>${t.stop}</p></div>
       ${refs(i)}
       <h2 data-piece>Как поступите вы?</h2>
       ${shuffle(deck(i)).slice(0,2).map(card).join('')}
       <section data-piece>${oralCard(i)}</section>
       <div class="actions pager">${link('topic-'+(i+1),'12 вопросов по теме')}${button('done',i===7?'К устному опросу →':'Изучено · дальше →','')}</div>
       <nav class="browse-lessons" aria-label="Переход между уроками">
         ${i?'<a href="#lesson-'+i+'">← Урок '+i+'</a>':'<a href="#materials">← К курсу</a>'}
         <a href="#topics">Все уроки</a>
         ${i<7?'<a href="#lesson-'+(i+2)+'">Урок '+(i+2)+' →</a>':'<a href="#test">К тесту →</a>'}
       </nav>
      </article>
    </div>`);
    const article=view.querySelector('.lesson'),toc=view.querySelector('.outline');
    key.hidden=false;
    key.onclick=()=>{toc.open=true;toc.querySelector('summary').focus({preventScroll:true});toc.scrollIntoView();};
    const parts=[article,...article.querySelectorAll('[data-piece]')];
    const example=document.createElement('button');
    example.type='button';example.dataset.part='example';example.textContent='Пример с пояснением';
    if(article.querySelector('.bench'))toc.querySelector('button').after(example);
    if(section){
      const target=parts[section];
      target.classList.add('from-question');
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
      toc.querySelector('[data-part="'+section+'"]').setAttribute('aria-current','location');
      target.nextElementSibling.insertAdjacentHTML('afterend','<div class="return-link">'+origin+'</div>');
    }
    const compareButtons=article.querySelectorAll('[data-compare]');
    compareButtons.forEach(b=>b.onclick=()=>{
      compareButtons.forEach((v,k)=>{
        v.setAttribute('aria-pressed',String(v===b));
        article.querySelector('#comparison').children[k].hidden=v!==b;
      });
    });
    for(const b of toc.querySelectorAll('button')){
      b.onclick=()=>{
        toc.open=matchMedia('(min-width:1060px)').matches;
        toc.querySelector('[aria-current]')?.removeAttribute('aria-current');
        b.setAttribute('aria-current','location');
        const node=b===example?article.querySelector('.bench'):parts[Number(b.dataset.part)];node.tabIndex=-1;node.focus({preventScroll:true});node.scrollIntoView();
      };
    }
    view.querySelectorAll('.challenge').forEach(el=>bindAnswer(el,+el.dataset.item));
    const board=article.querySelector('.load-board');
    if(board)board.onchange=()=>{
      const sum=[...board.querySelectorAll(':checked')].reduce((v,b)=>v+Number(b.value),0);
      board.classList.toggle('overload',sum>2200);
      board.querySelector('meter').value=sum;
      const values=[...board.querySelectorAll(':checked')].map(b=>b.value);
      const eq=values.length>1?values.join(' + ')+' = ':'';
      board.querySelector('output').textContent=eq+sum+' Вт · '+(sum>2200?'Превышение на '+(sum-2200)+' Вт. Не подключайте.':'До предела остаётся '+(2200-sum)+' Вт.');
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
    menu('Репетиция устного опроса',`<p>Ответьте вслух. Откройте пример, сравните его со своим ответом и отметьте темы для повторения. Запись голоса не ведётся.</p>
      <a class="rehearse-link" href="#speak">${glyph('practice')}<span><b>Репетиция по одной карточке</b><small>8 новых ситуаций · ответьте без подсказки</small></span>${glyph('chevron')}</a>
      <div class="oral-tracker"><b role="status"></b>${button('filter','Только для повторения','alt')}</div>
      ${topics.map((t,i)=>`<section class="oral-item" data-index="${i}">${oralCard(i)}<div class="self-check">
      <button type="button" data-rating="ok">Ответил уверенно</button>
      <button type="button" data-rating="again">Нужно повторить</button></div><a href="#lesson-${i+1}">К уроку ${i+1} →</a></section>`).join('')}
      <div class="takeaway"><b>Перед инструктажем узнайте</b><p>Где выход и аптечка? Кому сообщить о поломке? Какие приборы разрешены именно вам? Кто отвечает за отключение оборудования?</p></div>
      <p class="note">${notice}</p>${link('test','К тренировке →','dark')}`);
    const filter=view.querySelector('[data-cmd=filter]'),items=view.querySelectorAll('.oral-item');
    let only=false;
    const update=()=>{
      const values=topics.map((_,i)=>storage('oral-'+i));
      const again=values.filter(x=>x==='again').length;
      if(!again)only=false;
      filter.hidden=!again;
      filter.textContent=only?'Все вопросы':'Только для повторения';
      filter.setAttribute('aria-pressed',String(only));
      const quick=view.querySelector('.rehearse-link');
      quick.href=only?'#speak-repeat':'#speak';
      quick.querySelector('small').textContent=only?'Только трудные темы · '+again:'8 новых ситуаций · ответьте без подсказки';
      view.querySelector('.oral-tracker b').textContent='Уверенно · '+values.filter(x=>x==='ok').length+' из 8. Повторить · '+again;
      items.forEach((el,i)=>{
        el.hidden=only&&values[i]!=='again';
        el.querySelectorAll('[data-rating]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rating===values[i])));
      });
    };
    filter.onclick=()=>{only=!only;update();};
    items.forEach((el,i)=>el.querySelectorAll('[data-rating]').forEach(b=>b.onclick=()=>{
      storage('oral-'+i,storage('oral-'+i)===b.dataset.rating?null:b.dataset.rating);
      update();
      if(el.hidden)filter.focus();
    }));
    update();
  }
  function memo(){
    menu('Памятка перед сменой',`<p>Повторите главное. При печати вы получите полный конспект восьми уроков с примерами устных ответов.</p>
      ${button('print',glyph('print')+' Печать','dark')} <a class="btn alt" download href="assets/Электробезопасность.pdf?v=261222r">Скачать PDF · 8 стр.</a>
      ${topics.map((t,i)=>`<section class="memo-part"><h2>${i+1}. ${t.title}</h2><p>${t.rule}</p>
      <div class="only-print">${t.parts.map(([title,text])=>`<h3>${title}</h3><p>${text}</p>`).join('')}
      <b>${t.oral[0]}</b><p>${t.oral[1]}</p><small>${t.refs.map(k=>introSources[k][0]).join(' · ')}</small></div>
      <p>${t.stop}</p><a href="#lesson-${i+1}">Разобрать подробнее →</a></section>`).join('')}<p class="note">${notice}</p>`);
  }
  let term='';
  function guide(){
    menu('Разборы вопросов',`<p>${bank.length} заданий по восьми темам. Найдите ситуацию, откройте разбор и сравните варианты. В уроках эти же задания собраны под соответствующими правилами. Сверка от 26 декабря 2026 г.</p>
      <div class="lookup">${glyph('search')}<input type="search" id="guide-search" maxlength="96" aria-label="Поиск заданий" placeholder="Удлинитель, ударило током или № 42"></div>
      <div class="word-list">${['Ударило током','Шаговое напряжение','Удлинитель','СЛР'].map(w=>`<button type="button" data-word>${w}</button>`).join('')}</div>
      <div class="guide-tools"><span id="matches" role="status"></span>${button('clear','Сбросить','link')}</div>
      <div class="guide-list"></div>`,'Справочник · I группа');
    const field=view.querySelector('input'),list=view.querySelector('.guide-list');
    const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/напрежен/g,'напряжен').replace(/дефибрилят/g,'дефибриллят').replace(/[^а-яa-z0-9]+/g,' ').trim();
    const terms=[
      'первая группа допуск присвоение кто присваивает группа 1 периодичность',
      'бьет током щиплет корпус прибора действие тока',
      'осмотреть провод розетка вилка неисправность шнура шнур трещина',
      'перегрузка удлинитель мощность кВт нагрузка узо',
      'пожар дым горит гарь искрит искры эвакуация залила вода',
      'упал оборванный оборвался провод провода на земле шаговое напряжение гусиный шаг',
      'электротравма первая помощь ударило током 112 поражение электрическим током',
      'первая помощь слр реанимация дыхание не дышит без сознания компрессии дефибриллятор'
    ];
    const indexed=bank.map(q=>norm([q.ask,...q.options,q.why,q.source,q.tip,topics[q.topic].title,terms[q.topic]].join(' ')));
    const update=()=>{
      term=field.value;
      const query=norm(term)
        .replace(/(меня |его |ее |коллегу )?(шибанул[ао]?|ударил[ао]?|дернул[ао]?|стукнул[ао]?) током/,'электротравма')
        .replace(/что делать( если)?|как быть|почему /g,'').trim();
      const words=query.split(/\s+/),number=/^(?:№|#)\s*(\d{1,2})$/.exec(term.trim());
      let count=0;
      const priority=query.includes('электротравм')?6:query.includes('шагов')?5:query.includes('удлинител')?3:-1;
      const order=topics.map((_,i)=>i).sort((a,b)=>Number(b===priority)-Number(a===priority));
      list.innerHTML=order.map(i=>{
        const t=topics[i];
        const ids=deck(i).filter(id=>number?id+1===Number(number[1]):words.every(w=>indexed[id].includes(w)));
        if(!ids.length)return '';
        count+=ids.length;
        return `<details class="chapter" ${term.trim()?'open':''}><summary>${subject(t.icon-1)}<span>${t.title}</span><small>${ids.length}</small></summary>
          ${ids.map(id=>`<details class="concept" data-question="${id}"><summary>№ ${id+1} · ${bank[id].ask}</summary>${answer(id)}
          ${alternatives(id)}
          <div class="actions">${ruleLink(id,'rule')}${link('topic-'+(i+1),'Проверить себя по теме')}</div></details>`).join('')}</details>`;
      }).join('');
      view.querySelector('#matches').textContent=count?'Найдено · '+count+' из '+bank.length:'Ничего не найдено. Попробуйте другое слово.';
      view.querySelector('[data-cmd=clear]').hidden=!term;
    };
    field.oninput=update;field.value=term;update();
    if(returnId!==null){
      showItem(list.querySelector('[data-question="'+returnId+'"]'));returnId=null;
    }
    view.querySelectorAll('[data-word]').forEach(b=>b.onclick=()=>{field.value=b.textContent;update();});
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
        ${errors.map(i=>`<details class="concept"><summary>${bank[i].ask}</summary>${answer(i)}${ruleLink(i,'rule')}</details>`).join('')}
        <div class="actions pager">${link(returnTo,'Назад')}${link('test','Тест · 20 →','')}</div>`,title);
        const retry=view.querySelector('[data-cmd=retry]');
        if(retry)retry.onclick=()=>practice(errors,'Повторение',returnTo);
        return;
      }
      display(`<div class="reading coach"><div class="split">${link(returnTo,'← Назад','link')}<b>${n+1} из ${order.length}</b></div>
        <section class="paper"><div class="over">${title} · Без оценки</div>${progress(n,order.length)}<h1>${q.ask}</h1>
          ${options(id)}<div class="why" tabindex="-1" hidden></div></section></div>`);
      const box=view.querySelector('.coach');
      bindAnswer(box,id,`<div class="actions">${button('next',n===order.length-1?'Итог →':'Дальше →','')}</div>${rule(id)}`);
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
    const msg=complete?'Последний результат · '+score(r)+' из '+total:'Сохранено ответов · '+(r?.answers.length||0)+' из '+total;
    const old=storage('test');
    menu('Как пройти тест?',`<p class="test-limits"><strong>${total} вопросов</strong><span>Зачёт от ${threshold} верных ответов. Можно допустить до ${limit} ошибок.</span></p>
      <div class="test-options">
        <section class="test-option named">
          <h2>${recordIcon}Именной тест</h2>
          <p>По коду приглашения. Понадобятся ФИО, организация и должность. Организатор увидит любой результат.</p>
          <a class="btn" href="el-group-1-record.html">Заполнить анкету →</a>
        </section>
        <section class="test-option private">
          <h2>${glyph('practice')}Самопроверка</h2>
          <p>Без анкеты и отправки результата. ${temporary?'При обновлении страницы ответы пропадут.':'Можно продолжить в этом браузере.'}</p>
          ${r?`<strong>${msg}</strong>${link('training',complete?'Открыть разбор →':'Продолжить →','dark')}`:''}
          ${button('start',r?'Новая попытка без ФИО':'Начать без ФИО →',r?'link':'alt')}
        </section>
      </div>
      <p class="note">В тесте по 2–3 вопроса из каждой темы. Варианты ответов перемешиваются. В самопроверке две соседние попытки не содержат одинаковых вопросов. Флажок поможет найти трудные вопросы в разборе.</p>
      ${introExam.legacy(old)&&old.answers.length?link('archive','Старый формат · ответы '+old.answers.length+' из 50','link'):''}
      <p>Для присвоения I группы нужен инструктаж с устным опросом и при необходимости проверкой навыков. Прохождение теста не присваивает группу.</p>
      <div class="actions">${link('oral','Устный опрос')}${link('practice','16 ситуаций')}</div>${refs(0)}`,`I группа · ${bank.length} заданий`,'modes-page intro-choice');
    view.querySelector('[data-cmd=start]').onclick=()=>{
      if(r&&!complete&&!confirm('Начать заново? Сохранённые ответы этой тренировки будут заменены.'))return;
      storeTest(r,create(r),()=>{
        if(location.hash==='#training')question();
        else location.hash='training';
      });
    };
  }
  function archive(){
    const old=storage('test');
    if(!introExam.legacy(old))return test();
    menu('Предыдущий формат',`<p>Ответов сохранено · ${old.answers.length} из 50. Верных · ${score(old)}. Эта попытка остаётся в архиве и не влияет на новые результаты.</p>
      ${link('test','К тесту из 20 вопросов →','')}
      ${old.answers.map((a,i)=>{
        const id=old.order[i],q=bank[id];
        return `<details class="concept"><summary>${a?'Ошибка':'Верно'} · ${i+1}. ${q.ask}</summary>
          <p>Ваш выбор · ${q.options[a]}</p>${answer(id,a)}</details>`;
      }).join('')}`,'I группа · Архив');
  }
  function changed(){
    menu('Тест изменён в другой вкладке',`<p>Загрузите сохранённые ответы, чтобы продолжить.</p>${button('sync','Обновить','dark')}`);
  }
  function storeTest(previous,next,after){
    const commit=()=>{
      if(JSON.stringify(previous)!==JSON.stringify(attempt()))return changed();
      storage('test20',next);
      after();
    };
    if(navigator.locks?.request)return navigator.locks.request(ns+'test20',commit);
    commit();
  }
  function question(){
    const r=attempt();
    if(!r)return test();
    if(doneTest(r))return summary(r);
    const i=r.answers.length,q=bank[r.order[i]];
    display(`<div class="reading">
      <form class="paper quiz" aria-labelledby="prompt" autocomplete="off"><div class="quiz-status">
      <div class="split quiz-count"><b>Вопрос ${i+1} из ${total}</b><span class="answered">Отвечено ${i} из ${total}</span><a href="#test" class="pause">${glyph('pause')}Пауза</a></div>
      <div class="quiz-track">${progress(i,total)}</div></div><h1 id="prompt">${q.ask}</h1>
      ${r.variants[i].map((v,n)=>`<label><b class="letter">${'АБВ'[n]}</b><input type="radio" name="answer" required value="${v}"><span>${q.options[v]}</span></label>`).join('')}
      <div class="answer-bar"><div id="draft-note" class="draft-note" role="status"></div>
      <div class="actions quiz-end">${ebStudy.toggle()}<button class="btn dark" type="submit" aria-describedby="draft-note" disabled>${i===total-1?'Завершить тест':'Ответить →'}</button></div></div></form></div>`);
    const form=view.querySelector('form'),submit=form.querySelector('button[type=submit]');
    const marked=ebStudy.bind(form,r,1);
    if(i>0)form.querySelector('.quiz-track').style.setProperty('--lit',((i-.5)*100/total)+'%');
    form.onsubmit=e=>{
      e.preventDefault();
      const v=new FormData(form).get('answer');
      if(v===null||submit.disabled||!r.variants[i].includes(Number(v)))return;
      submit.disabled=true;
      const next={...r,answers:[...r.answers]};
      ebStudy.remember(next,marked());
      next.answers.push(Number(v));
      if(doneTest(next))next.finishedAt=Date.now();
      storeTest(r,next,()=>{if(form.isConnected)doneTest(next)?summary(next,true):question();});
    };
  }
  function dial(sum){
    // Дуга показывает долю верных ответов. Штрих на 17/20 отмечает порог зачёта.
    return `<div class="medal score-dial" role="img" aria-label="${sum*100/total}% верных ответов, порог зачёта ${threshold*100/total}%">
      <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke-width="6">
        <circle cx="50" cy="50" r="44" stroke="#fbb06d"/>
        <path d="M50 6a44 44 0 1 1 0 88a44 44 0 1 1 0 -88" pathLength="${total}" stroke-dasharray="${sum} ${total}" stroke="#77e4cf"/>
        <circle cx="50" cy="50" r="36" pathLength="${total}" stroke-dasharray=".22 .78" stroke="#d7f0e2" stroke-opacity=".44" stroke-width="3"/>
        <path d="M10.36 21.20L19.26 27.66" stroke="white" stroke-width="2.4"/>
      </svg><span>${sum*100/total}%</span></div>`;
  }
  function saveAttempt(r){
    const time=Number.isSafeInteger(r.finishedAt)&&r.finishedAt>0&&r.finishedAt<=8640000000000000?
      new Date(r.finishedAt).toISOString():'';
    const rows=[
      ['Электробезопасность · I группа','Анонимная самопроверка','Дата завершения UTC','Верных','Всего','Ошибок','Лимит ошибок'],
      ['Результат',passed(r)?'Зачёт':'Не зачтено',time,score(r),total,total-score(r),limit],
      [],['№','№ в банке','Тема','Вопрос','Выбранный ответ','Правильный ответ','Оценка'],
      ...r.order.map((id,i)=>{
        const q=bank[id],v=r.answers[i];
        return [i+1,id+1,topics[q.topic].title,q.ask,q.options[v],q.options[0],v?'Ошибка':'Верно'];
      })
    ];
    const quote=s=>'"'+String(s).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
    const csv=rows.map(row=>row.map(quote).join(';')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    a.download='ЭБ-I-'+(time.slice(0,10)||'самопроверка')+'.csv';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function summary(r,fresh=false){
    const ok=passed(r),sum=score(r),errors=total-sum;
    const gap=threshold-sum;
    const shortfall=gap%10===1&&gap!==11?'верного ответа':'верных ответов';
    const entries=r.order.map((id,i)=>({id,i,a:r.answers[i]}));
    const missed=entries.filter(x=>x.a);
    const wrong=missed.map(x=>x.id);
    const safety=[7,6,5,4,2,1,3].filter(t=>wrong.some(id=>bank[id].topic===t)).slice(0,3);
    const card=({id,i,a})=>`<details data-question="${id}" class="concept answered-item ${a?'incorrect':'correct'}" ${a?'open':''}>
        <summary><span><b class="answer-state">${glyph(a?'close':'check')}${a?'Ошибка':'Верно'} · ${i+1}</b>${bank[id].ask}</span></summary>
        ${a?`<p class="your-answer">Ваш выбор · ${bank[id].options[a]}</p>`:''}${answer(id,a)}
        ${ruleLink(id,'review')}</details>`;
    const correct=entries.filter(x=>!x.a).map(card).join('');
    display(`<div class="reading result">${back}<section class="paper"><div class="outcome ${ok?'pass':'repeat'}">
      <div class="outcome-copy"><div class="over">Учебный тест · I группа</div>
      <h1>${ok?'Зачёт':'Не зачтено'}<span> · </span><b>${sum} из ${total}</b></h1>
      <p>${ok?'Поздравляем! Тренировка пройдена.':`Порог зачёта — ${threshold} из ${total}. Не хватило ${gap} ${shortfall}.`}</p>
      <div class="stats">${ok?`<b>${sum*100/total}% верно</b>`:''}<b>Ошибок · ${errors}</b><b>Допускается · ${limit}</b></div></div>
      ${ok?`<div class="spark-stage"><div class="medal"><div class="medallion"><img src="assets/eb/intro-crest.webp" width="340" height="340" alt=""></div>
        <button type="button" class="replay" aria-label="Повторить салют" title="Повторить салют"><span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8.5 8.5 0 1 1 2 8M4 4v6h6"/></svg></span></button></div></div>`:dial(sum)}
      <div class="quiz-track complete" aria-hidden="true">${progress(total,total)}</div></div>
      ${errors?button('mistakes',glyph('mistakes')+' '+ebStudy.reviewLabel(errors),'discuss'):''}
      ${ebStudy.list(r,bank)}
      ${safety.length?`<div class="priority"><b>Повторите в первую очередь</b>${safety.map(i=>`<a href="#lesson-${i+1}">${topics[i].title} →</a>`).join('')}</div>`:''}
      <p class="note">${notice}</p>
      <div class="actions pager">${link('oral','Устный опрос','dark')}${link('test','К условиям')}${button('export','Скачать результат · CSV','alt')}${button('print','Печать','link')}</div>
      <h2 tabindex="-1" id="answers">Разбор ответов</h2>
      ${errors?button('repeat','Решить ошибки заново','dark'):''}
      ${missed.map(card).join('')}
      ${errors&&sum?`<details class="chapter correct-answers"><summary><span>Верные ответы</span> <small>${sum}</small></summary>${correct}</details>`:correct}
      </section></div>`);
    if(returnId!==null){
      showItem(view.querySelector('[data-question="'+returnId+'"]'));returnId=null;
    }
    view.querySelector('[data-cmd=export]').onclick=()=>saveAttempt(r);
    ebStudy.connect(view,r,id=>view.querySelector(`[data-question="${id}"]`));
    if(ok)ebShow.result(view.querySelector('.spark-stage'),fresh);
    if(errors)view.querySelector('[data-cmd=repeat]').onclick=()=>practice(wrong,'Повторение ошибок','training');
  }
  function route(){
    const hash=location.hash.slice(1);
    document.documentElement.classList.toggle('large-reading',storage('zoom')===true);
    const focus=/^(review|rule)-(\d{1,2})$/.exec(hash);
    if(focus){
      const id=+focus[2]-1,q=bank[id];
      if(q){
        returnId=id;
        const from=focus[1]==='review'&&doneTest(attempt())?'training':'guide';
        return lesson(q.topic,q.section,from,id);
      }
    }
    if(hash!=='training'&&hash!=='guide')returnId=null;
    if(hash==='desk'){
      menu('Найдите опасности',`<div id="desk-host"></div><div class="actions pager">${link('lesson-3','К осмотру прибора')}${link('practice','16 ситуаций →','dark')}</div>${refs(2)}`,'Практикум · I группа','desk-page');
      return introDesk(document.getElementById('desk-host'),value=>storage('desk',{score:value}));
    }
    if(['practice','simulator-block'].includes(hash))return practice(topics.flatMap((_,i)=>shuffle(deck(i)).slice(0,2)),'Ситуации');
    if(hash==='oral')return oral();
    if(hash==='speak'||hash==='speak-repeat')return rehearse(hash==='speak-repeat');
    if(hash==='first-aid')return firstAid();
    if(hash==='guide')return guide();
    if(hash==='memo')return memo();
    if(hash==='test'||hash==='test-gate')return test();
    if(hash==='archive')return archive();
    if(hash==='training')return question();
    const match=/^(lesson|topic)-([1-8])$/.exec(hash);
    if(match){
      const i=+match[2]-1;
      return match[1]==='lesson'?lesson(i):practice(deck(i),topics[i].title,'lesson-'+(i+1));
    }
    home(hash==='topics');
  }
  view.addEventListener('click',e=>{
    const anchor=e.target.closest('a');
    if(anchor?.hash==='#training'&&location.hash==='#training'){
      e.preventDefault();return question();
    }
    const button=e.target.closest('[data-cmd]');
    if(!button)return;
    switch(button.dataset.cmd){
      case 'lamp':{
        const on=button.getAttribute('aria-pressed')!=='true';
        button.setAttribute('aria-pressed',String(on));
        button.classList.add('used');
        storage('lamp',on);break;
      }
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
    if(e.key!==ns+'test20'&&e.key!==null)return;
    if(view.querySelector('.quiz'))changed();
    else if(view.querySelector('.modes-page,.result'))route();
  });
  addEventListener('hashchange',route);
  addEventListener('pageshow',e=>{if(e.persisted)route();});
  route();
})();
