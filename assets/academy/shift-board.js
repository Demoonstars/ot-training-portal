'use strict';
// Короткий разбор на странице ОТ. При возврате из урока берём номера ответов из истории этой вкладки.
// Изображения и уроки используют те же номера тем. Нет связи с экзаменационной попыткой.
(()=>{
  const sources=[
    ['ТК РФ, ст. 215','34683/d9e91b55bfaa1f838e128d214a7457657f9d56a1'],
    ['ТК РФ, ст. 214','34683/4fe318e6d09155659a4381ef26a85e7df9ebcf94'],
    ['Приказ № 766н, п. 12','405210/1f69438698332daae353bb8da85f3c7d4a7fea4f']
  ];
  const stops=[
    {place:'Проходная',clock:'07:45',id:'ot-intro',lesson:2,source:0,
      label:'Маршрут по территории',alt:'Пешеходный переход рядом со шлагбаумом и знаком места сбора',
      hint:'Шлагбаум регулирует въезд машин. Путь пешехода уточняют отдельно.',
      tasks:[
        ['Путь через въезд','Вы впервые на объекте. Пешеходный проход перекрыт, рядом открывается шлагбаум. Где пройти?',
          'Остаться вне проезда и уточнить безопасный маршрут','Пройти за опытным коллегой вслед за въезжающей машиной',
          'Другие люди могут нарушать правила. Водитель не всегда видит пешехода рядом с машиной. Уточните у сопровождающего, какой проход открыт.'],
        ['Сигнал у проходной','Во время эвакуации вы видите знак места сбора. Прямой путь к нему проходит через полосу движения машин. Что выбрать?',
          'Идти по предусмотренному пути эвакуации','Пересечь полосу по кратчайшей линии к знаку',
          'Знак показывает место сбора. Сам по себе он не указывает, где пересекать проезд. Следуйте схеме эвакуации и указаниям ответственных.']
      ]},
    {place:'Склад',clock:'08:10',id:'ot-program-a',lesson:6,source:1,
      label:'Оценка риска на реальной операции',alt:'Маршрут погрузчика пересекает пешеходный переход у ограждения',
      hint:'На пересечении важно, видят ли водитель и пешеход друг друга.',
      tasks:[
        ['Слепой угол','После перестановки груза с места водителя не виден выход на переход. Вы руководите участком. Как поступить?',
          'Приостановить движение здесь и пересмотреть маршруты','Напомнить о жилетах и оставить движение как есть',
          'Жилет не поможет за непрозрачным грузом. До возобновления движения нужно оценить риск, разделить потоки или восстановить обзор и проверить выбранные меры.'],
        ['Почти столкновение','Второй раз за неделю погрузчик резко тормозит перед пешеходом на переходе. Никто не пострадал. Что сделать руководителю?',
          'Устранить угрозу и проверить причины вместе с работниками','Ограничиться общей беседой на следующем собрании',
          'Повторение указывает на проблему в организации движения. Сначала исключите контакт с техникой. Проверьте обзор и маршруты, выберите меры и убедитесь, что они работают.']
      ]},
    {place:'Экипировка',clock:'08:30',id:'ot-ppe',lesson:5,source:2,
      label:'Осмотр перед началом и после использования',alt:'На столе лежат защитные очки, наушники, каска и перчатки',
      hint:'Осмотрите линзу и крепления. Важны и состояние изделия, и его посадка.',
      tasks:[
        ['Трещина у дужки','Для операции обязательны защитные очки. При осмотре вы заметили трещину у крепления. Как подготовиться к работе?',
          'Сообщить о повреждении и получить исправные очки','Закрепить дужку лентой до конца смены',
          'Лента может удержать дужку, но прочность при ударе неизвестна. Не начинайте операцию без подходящих исправных очков. Сообщите работодателю о повреждении.'],
        ['Два средства защиты','Для задачи нужны и очки, и наушники. Из-за дужек под чашками наушников остаётся зазор. Как поступить?',
          'До начала работы согласовать совместимый комплект','Сильнее затянуть оголовье, даже если зазор остался',
          'Усилие прижима не гарантирует плотного прилегания. Сообщите о проблеме, попросите подобрать совместимые средства и проверьте посадку при совместном применении.']
      ]},
    {place:'Цех',clock:'09:00',id:'ot-program-b',lesson:5,source:0,
      label:'Оборудование не готово к пуску',alt:'Дверца ограждения роботизированной зоны с замком и повреждённой сеткой',
      hint:'Проверьте целостность сетки рядом с замком. Закрытая дверь ещё не гарантирует защиту.',
      tasks:[
        ['Разрыв ограждения','Перед пуском вы заметили разрыв сетки у дверцы. Робот неподвижен. Ваше первое решение?',
          'Отложить пуск и сразу известить руководителя','Провести пробный цикл, пока рядом никого нет',
          'Пробный цикл приведёт механизм в движение при неисправной защите. Оставайтесь вне зоны, предупредите окружающих и сообщите руководителю. Дождитесь устранения неисправности и разрешения на пуск.'],
        ['Застрявшая деталь','Робот остановился. Через щель в защитной сетке видна застрявшая деталь. Вы не уполномочены обслуживать установку. Что делать?',
          'Остаться за ограждением и сообщить руководителю','Вытащить деталь крючком, не открывая дверцу',
          'Инструмент тоже может быть захвачен при движении механизма. Остановка не гарантирует исключения пуска. Не вмешивайтесь в оборудование, дождитесь уполномоченного персонала.']
      ]}
  ];
  if(typeof module!=='undefined'&&module.exports)module.exports={sources,stops};
  let repaint=()=>{};
  function season(winter,lite){
    const hero=document.querySelector('.ot-backdrop img');
    if(hero){
      const path='assets/academy/art/ot-shift-'+(winter?'w':'s')+(lite||matchMedia('(max-width:760px)').matches?'1':'0')+'.webp';
      if(hero.getAttribute('src')!==path){
        hero.hidden=false;hero.onerror=()=>{hero.hidden=true;};hero.src=path;
      }
    }
    repaint(winter);
  }
  function mount(el,links,icon){
    if(!el)return ()=>{};
    const state=[null,null,null,null],map=[0,1,3,2];
    let round=0,index=0,winter=document.documentElement.dataset.winter==='yes';
    const mixed=()=>stops.map(()=>Math.random()<.5?1:0);
    let ok=mixed();
    const previous=history.state?.otShift1;
    const valid=(xs,empty)=>Array.isArray(xs)&&xs.length===4&&xs.every(n=>n===0||n===1||empty&&n===null);
    if(previous&&[0,1].includes(previous.round)&&[0,1,2,3,-1].includes(previous.index)
       &&valid(previous.state,true)&&valid(previous.ok,false)&&(previous.index!==-1||!previous.state.includes(null))){
      ok=previous.ok.slice();index=previous.index;round=previous.round;state.splice(0,4,...previous.state);
    }
    const jump=i=>links[map[i]]+'#lesson-'+stops[i].lesson;
    const count=()=>state.filter(n=>n!==null).length;
    el.innerHTML=`<div class="sb-head"><div><div class="sb-tag">Практикум по охране труда</div>
      <h2 id="shift-heading">Одна смена — четыре решения</h2></div>
      <span class="sb-count" aria-live="polite"></span></div>
      <div class="sb-track" role="group" aria-label="Участки смены"></div><div class="sb-view"></div>`;
    const view=el.querySelector('.sb-view'),track=el.querySelector('.sb-track');
    const actions=stops.map((s,i)=>{
      const b=document.createElement('button');b.type='button';
      b.innerHTML=`<span>${s.clock}</span><b>${s.place}</b><i aria-hidden="true"></i>`;
      b.onclick=()=>{index=i;render(true);};track.append(b);return b;
    });
    function update(){
      // В URL ответов нет. При запрете истории можно продолжать в памяти.
      try{history.replaceState({...history.state,otShift1:{index,round,state,ok}},'');}catch{}
      el.querySelector('.sb-count').textContent='Разобрано '+count()+' из 4';
      actions.forEach((b,i)=>{
        const status=state[i]===null?'':state[i]===ok[i]?'Верно':'Повторить';
        b.setAttribute('aria-pressed',String(index===i));
        b.setAttribute('aria-label',[stops[i].clock,stops[i].place,status].filter(Boolean).join(', '));
        b.querySelector('i').innerHTML=status?(state[i]===ok[i]?icon('tick'):'!'):'';
      });
    }
    function image(){
      const photo=view.querySelector('img');if(!photo)return;
      const s=stops[index],src='assets/academy/art/look-'+s.id+'-'+s.lesson+(winter?'-w':'')+'.webp';
      if(photo.getAttribute('src')===src)return;
      const wrap=photo.closest('.sb-shot');
      photo.onload=()=>wrap.classList.remove('no-photo');
      photo.onerror=()=>wrap.classList.add('no-photo');
      photo.src=src;
    }
    repaint=on=>{winter=on;image();};
    function reveal(node){
      node.focus({preventScroll:true});
      const box=node.getBoundingClientRect();
      if(box.top<94||box.bottom>innerHeight-60)node.scrollIntoView({block:'center',behavior:'instant'});
    }
    function summary(focus=true){
      index=-1;update();
      const miss=stops.map((s,i)=>i).filter(i=>state[i]!==ok[i]);
      view.innerHTML=`<div class="sb-outcome">
        <h3 tabindex="-1">${miss.length?'Что стоит повторить':'Все четыре решения верны'}</h3>
        <p>Верных решений — ${4-miss.length} из 4. Это самопроверка без записи в журнал.</p>
        <div>${(miss.length?miss:[0,1,2,3]).map(i=>`<a href="${jump(i)}">${icon('library')}${stops[i].label}${icon('next')}</a>`).join('')}</div>
        <button type="button" class="sb-next">Другая смена ${icon('next')}</button></div>`;
      view.querySelector('button').onclick=()=>{round=1-round;state.fill(null);ok=mixed();index=0;render(true);};
      if(focus)reveal(view.querySelector('h3'));
    }
    function render(focus=false){
      update();
      const s=stops[index],task=s.tasks[round],answered=state[index]!==null;
      const good=ok[index]===state[index],norm=sources[s.source];
      const choices=[task[2+ok[index]],task[3-ok[index]]];
      view.innerHTML=`<div class="sb-shot" data-place="${index}">
          <div class="sb-photo"><img width="640" height="425" loading="lazy" decoding="async" alt="${s.alt}">
          <span class="sb-pin" aria-hidden="true"></span></div>
          <button type="button" class="sb-lens" aria-expanded="false" aria-controls="sb-hint">${icon('find')}Рассмотреть деталь</button>
          <p id="sb-hint" hidden>${s.hint}</p>
        </div>
        <div class="sb-body">
          <div class="sb-tag">${s.clock} &nbsp; / &nbsp; ${s.place}</div>
          <h3 tabindex="-1">${task[0]}</h3><p>${task[1]}</p>
          ${answered?`<div class="sb-feedback" data-ok="${good}">
            <h4 tabindex="-1">${good?'Верно':'Стоит пересмотреть решение'}</h4>
            <p>Ваш выбор — ${choices[state[index]]}.</p>
            ${good?'':'<p><b>Безопасное действие</b> — '+task[2]+'.</p>'}
            <p>${task[4]}</p>
            <a href="https://www.consultant.ru/document/cons_doc_LAW_${norm[1]}/" rel="noopener noreferrer" target="_blank">${norm[0]} ↗</a></div>
          <div class="sb-actions"><button type="button" class="sb-next">${count()===4?'Итоги смены':'Дальше'}${icon('next')}</button><a href="${jump(index)}">${icon('library')}Разобрать в уроке</a></div>`:
          choices.map((choice,j)=>`<button type="button" class="sb-choice"><span>${j?'Б':'А'}</span>${choice}</button>`).join('')}
        </div>`;
      image();
      const lens=view.querySelector('.sb-lens');
      lens.onclick=()=>{
        const hint=view.querySelector('#sb-hint'),open=hint.hidden;
        hint.hidden=!open;lens.setAttribute('aria-expanded',String(open));
        lens.parentNode.classList.toggle('zoom',open);
        lens.innerHTML=icon('find')+(open?'Общий вид':'Рассмотреть деталь');
      };
      view.querySelectorAll('.sb-choice').forEach((b,i)=>b.onclick=()=>{
        state[index]=i;render();reveal(view.querySelector('h4'));
      });
      const next=view.querySelector('.sb-next');
      if(next)next.onclick=()=>{
        if(count()===4)return summary();
        do{index=(index+1)%4;}while(state[index]!==null);
        render(true);
      };
      if(focus)reveal(view.querySelector('h3'));
    }
    if(index===-1)summary(false);else render();
    return ()=>{repaint=()=>{};};
  }
  globalThis.otBoard={mount,season};
})();
