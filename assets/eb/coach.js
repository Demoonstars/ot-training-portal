'use strict';
// Короткие занятия не создают зачётную попытку и не меняют её балл.
function ebCoach({display,view,state,change,origin,topic,plan,check}){
  const {bank,topics,shuffle}=academy;
  const clues=[
    'Начните с того, что может угрожать вам. Ворота проводят ток.',
    'Различайте быстрый поиск опасной кровопотери и подробный осмотр травм.',
    'Помощь уже вызвана. Оцените, есть ли нормальное дыхание прямо сейчас.',
    'Сравните отсутствие сознания и отсутствие дыхания. Это разные признаки.',
    'Подумайте, как предупредить удар головой, не травмируя человека.',
    'Какие слова описывают тесноту и контакт с проводящей поверхностью?',
    'Спрашивают верхний предел. Проверьте, указаны ли особо неблагоприятные условия.',
    'Что произойдёт, если питание восстановят неожиданно?',
    'Может ли двигатель запуститься, пока вилка в розетке?',
    'Мощность и количество потребителей ограничиваются по-разному.',
    'Проверьте, входит ли сама граница в нижний диапазон.',
    '«Больше» и «не больше» по-разному включают граничное число.',
    'Вспомните, что обозначают буквы PE и N по отдельности.',
    'Посчитайте функции проводника. Здесь их две.',
    'В условии именно шины и именно три фазы.',
    'Эта часть была под напряжением в нормальном режиме или только после поломки?',
    'Определите, какую роль играет вторая независимая изоляция.',
    'Здесь важны три слова — медный, отдельный, незащищённый.',
    'Это проводник основной системы уравнивания потенциалов. Сначала найдите минимум для его материала.',
    'Не перепутайте сталь, алюминий и медь. У каждого материала свой минимум.',
    'Проверьте роль сопровождающего, его группу и право осмотра.',
    'Найдите границу порученной работы в наряде.',
    'Переведите киловольты в вольты и сравните с пределом текущей эксплуатации.',
    'Кто руководит действиями бригады на рабочем месте?',
    'Что меняется при переходе на территорию другого владельца?',
    'Сравните длительность с двумя границами — 30 и 60 дней.',
    'Различайте «от 60» и «более 60».',
    'Обратите внимание, потребуются ли дополнительные знания.',
    'Сначала выясните, кто создал комиссию.',
    'Разберитесь, какие темы человек не прошёл вовремя.'
  ];
  const back=plan?`<a href="#plan-${check}">← К ситуации</a>`:'<a href="#materials">← К учебнику</a>';
  const cards=state.cards;
  const ok=q=>cards[q.id]===1;
  const missed=q=>cards[q.id]===2;
  const groups=[
    ['Все разделы',bank],
    ['Только рабочие ситуации',bank.filter(q=>q.applied)],
    ['По перечню Ростехнадзора',bank.filter(q=>!q.applied)],
    ['Первая помощь',bank.filter(q=>q.topic===4||q.topic>=5&&q.topic<=9)],
    ['Сеть и защита',bank.filter(q=>q.topic>=10&&q.topic<=20)],
    ['Персонал и эксплуатация',bank.filter(q=>q.topic>=21&&q.topic<=27)],
    ['Организация и безопасность работ',bank.filter(q=>q.topic>=28&&q.topic<=37)],
    ['Инструмент и освещение',bank.filter(q=>q.topic>=38||q.topic<4)],
    ['Мои ошибки',bank.filter(missed)]
  ];
  // Пять стартовых уроков охватывают сразу несколько тем справочника.
  const path=[
    [142,143,147,149,150],
    [122,137,138,134,135],
    [127,128,131,132,133],
    [129,130,16,52,107],
    [122,123,124,125,126]
  ];
  if(topics[topic])groups.push([topics[topic].title,path[topic]?.map(id=>bank[id-1])||bank.filter(q=>q.topic===topic)]);
  if(plan){
    const ids=new Set(plan.steps.flatMap(n=>path[n-1]||[]));
    groups.push([plan.title,bank.filter(q=>plan.steps.includes(q.topic+1)||ids.has(q.id+1))]);
  }
  function menu(){
    groups[8][1]=bank.filter(missed);
    const total=bank.filter(ok).length,errors=bank.filter(missed).length;
    display(`<div class="reading coach lessons-menu">${back}<section class="paper">
      <div class="over">Самопроверка · II группа</div><h1>Пять вопросов за раз</h1>
      <p>В занятии до пяти вопросов. После каждого ответа вы увидите объяснение и ссылку на урок.</p>
      <div class="coach-meter"><strong>${total} <small>из ${bank.length} верно</small></strong>
      <progress value="${total}" max="${bank.length}" aria-label="Последний ответ верный"></progress>
      <span>Ещё не решали · ${bank.length-total-errors}</span><span>Повторить · ${errors}</span></div>
      <p class="note">Здесь учитывается последний ответ по каждой карточке. На результат теста это не влияет.</p>
      <div class="pick">${groups.slice(0,9).map(([name,list],n)=>`<button type="button" data-set="${n}" ${!list.length?'disabled':''}>
        ${ebFinish.coachIcon(n)}<strong>${name}</strong><small>${n===8?'К повторению · '+list.length:'Верно · '+list.filter(ok).length+' из '+list.length}</small>${n!==8?`<progress value="${list.filter(ok).length}" max="${list.length}" aria-hidden="true"></progress>`:''}</button>`).join('')}</div>
      <a class="btn alt" href="#test">К тренировке из 50 вопросов →</a>
    </section></div>`);
    view.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>begin(Number(b.dataset.set)));
  }
  function begin(n){
    const [name,pool]=groups[n];
    const priority=q=>!cards[q.id]?0:missed(q)?1:2;
    const queue=shuffle(pool).sort((a,b)=>priority(a)-priority(b)).slice(0,5);
    const wrong=[];
    function ask(i){
      if(i===queue.length){
        display(`<div class="reading coach">${back}<section class="paper">
          <div class="over">Занятие завершено</div><h1>Верно · ${i-wrong.length} из ${i}</h1>
          ${wrong.length?`<h2>Разберите перед повтором</h2>${wrong.map(q=>`<a class="row" href="#note-${q.id+1}">${q.heading} →</a>`).join('')}`:'<p>Все ответы верны. Переходите к следующей теме или проверьте себя на 50 вопросах.</p>'}
          <div class="actions pager"><button type="button" class="btn" data-again>${wrong.length?'Исправить ошибки':'Ещё одно занятие'}</button>
          <a href="#test">Тренировка</a></div></section></div>`);
        view.querySelector('[data-again]').onclick=()=>{
          if(!wrong.length)return plan?begin(9):menu();
          groups[8][1]=wrong;
          begin(8);
        };
        return;
      }
      const q=queue[i];
      display(`<div class="reading coach"><div class="split">${plan?back:'<a href="#coach" class="coach-back">← Выбор темы</a>'}<b>${i+1} из ${queue.length}</b></div>
        <section class="paper"><div class="over">${name}</div>
        <progress value="${i}" max="${queue.length}" aria-label="Вопросы занятия"></progress><h1>${q.title}</h1>
        <details class="clue"><summary>На что смотреть</summary>
          <p>${q.applied?clues[q.id-121]:`Тема — «${q.heading}». ${topics[q.topic].tip||'Выделите условие, которое меняет решение. Сравните, к кому относится каждый вариант.'}`}</p></details>
        ${shuffle([...q.options.keys()]).map((id,j)=>`<button type="button" class="response" data-pick="${id}"><span>${'АБВГД'[j]}</span>${q.options[id]}</button>`).join('')}
        <div class="instant" tabindex="-1" hidden></div></section></div>`);
      if(!plan)view.querySelector('.coach-back').onclick=e=>{if(location.hash==='#coach'){e.preventDefault();menu();}};
      const choices=view.querySelectorAll('[data-pick]');
      choices.forEach(b=>b.onclick=async()=>{
        view.querySelector('.clue').open=false;
        const right=b.dataset.pick==='0';
        if(!right)wrong.push(q);
        choices.forEach(el=>{el.disabled=true;el.classList.toggle('right',el.dataset.pick==='0');});
        b.classList.toggle('miss',!right);
        const box=view.querySelector('.instant');
        cards[q.id]=right?1:2;
        await change(s=>{s.cards[q.id]=right?1:2;});
        if(!box.isConnected)return;
        box.hidden=false;
        box.innerHTML=`<h2>${right?'Верно':'Давайте разберём'}</h2>${ebLessons.solution(q)}<small>${origin(q)}</small>
          <div class="actions"><button type="button" class="btn">${i+1===queue.length?'Итог занятия':'Дальше →'}</button>
          <a href="#lesson-${q.topic+1}">К уроку</a></div>`;
        box.querySelector('button').onclick=()=>ask(i+1);
        box.focus({preventScroll:true});box.scrollIntoView({block:'nearest'});
      });
    }
    ask(0);
  }
  if(groups[9]?.[1].length)begin(9);else menu();
}
