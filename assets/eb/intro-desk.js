'use strict';

// Общий вид служит картой. У каждого участка своя учебная ситуация и крупный план.
function introDesk(host,onFinish) {
  const cases=[
    {
      title:'Удлинитель', image:'spill', alt:'У опрокинутой кружки лужа дошла до блока розеток.',
      ask:'Вода из кружки дошла до подключённого удлинителя. Искр нет. Что делать?',
      choices:[
        'Отойти, предупредить людей и срочно вызвать помощь для отключения',
        'Сначала проверить, горит ли индикатор на удлинителе',
        'Подождать, пока вода высохнет, и вернуться к работе'
      ],
      traps:['','Лампочка не показывает, безопасны ли корпус и вода рядом.','Даже если поверхность высохла, вода могла остаться внутри.'],
      why:'Не подходите к мокрому месту, не трогайте воду, провод и удлинитель. Сразу сообщите руководителю. Нужны безопасное отключение питания и проверка специалистом. Если людям угрожает опасность, звоните 112 из безопасного места.'
    },
    {
      title:'Вилка и шнур', image:'tear', alt:'Через разрыв чёрной оболочки видны изолированные жилы.',
      ask:'Вилка вынута из розетки. Через разрыв оболочки видны цветные жилы в изоляции. Можно включить прибор?',
      choices:[
        'Нет. Оставить отключённым и сразу сообщить руководителю',
        'Можно, если через разрыв не видно голого металла',
        'Можно на время проверки, если прибор исправно работал вчера'
      ],
      traps:['','Наружная оболочка тоже защищает кабель. Оценить все повреждения по виду нельзя.','Вчерашняя работа прибора ничего не говорит о состоянии шнура сегодня.'],
      why:'Разрыв виден уже при осмотре. Не включайте прибор даже для проверки. Предупредите коллег и передайте информацию непосредственному руководителю.'
    },
    {
      title:'Кресло и провод', image:'wheel', alt:'Колесо кресла прижимает кабель к полу.',
      ask:'Колёсико зажало сетевой кабель. Оборудование работает. Как поступить?',
      choices:[
        'Прекратить работу, не двигать кресло и сообщить руководителю',
        'Дождаться сбоя питания и тогда сообщить о проблеме',
        'Оставить всё как есть до плановой уборки рабочего места'
      ],
      traps:['','Питание может сохраняться даже при повреждении изоляции.','Пока вы ждёте, кто-то может сдвинуть кресло и ещё сильнее повредить провод.'],
      why:'Ролик сдавливает кабель. Не тяните за него и не перекатывайте через него кресло. Предупредите коллег. До возобновления работы нужны проверка кабеля и укладка вне пути колёс.'
    },
    {
      title:'Крепление под столом', image:'clip', alt:'Целый шнур закреплён в держателях под столешницей.',
      ask:'Этот участок сухой. Шнур цел, лежит в широких держателях без натяжения, вдали от колёс. Что видно по укладке?',
      choices:[
        'На этом участке признаков пережатия и натяжения нет',
        'Кабель опасен, потому что проходит ниже столешницы',
        'Раз есть держатели, остальную часть шнура можно не проверять'
      ],
      traps:['','Важны защита от ударов, перегибов и сдавливания. Сама высота не доказывает опасность.','Держатели защищают только свой участок. На другом конце шнур мог повредиться.'],
      why:'Здесь кабель защищён от колёс и не пережат. Всё равно осмотрите доступную часть шнура, вилку и розетку. При других опасностях на рабочем месте начинать работу нельзя.'
    }
  ];
  const lab=document.createElement('section');
  lab.className='desk-lab';
  lab.setAttribute('aria-label','Осмотр рабочего места');
  lab.innerHTML=`
    <p class="desk-tip">Выберите номер на общем плане. На каждом участке своя ситуация. Рассмотрите деталь и решите, как поступить.</p>
    <div class="desk-layout">
      <div class="desk-left">
        <div class="desk-scene">
          <img src="assets/eb/intro-office-576.webp" ${document.documentElement.classList.contains('light-device')?'':'srcset="assets/eb/intro-office-576.webp 576w, assets/eb/intro-office-1152.webp 1152w"'} sizes="(max-width:760px) 94vw, 540px" width="1152" height="768" alt="На столе слева удлинитель, справа вилка. Под столом кресло и кабель в держателях.">
          ${cases.map((item,i)=>`<button type="button" class="desk-pin desk-pin-${i}" aria-controls="closeup"><span>${i+1}</span></button>`).join('')}
        </div>
        <div class="desk-foot"><div class="desk-tally"></div>
          <button type="button" class="desk-reset">Сначала</button>
        </div>
      </div>
      <div class="desk-view" id="closeup"></div>
    </div>
    <dialog aria-labelledby="detail-caption" class="magnified"><div>
      <img alt="" width="762" height="506">
      <footer><span id="detail-caption"></span><button type="button" autofocus>Закрыть ×</button></footer>
    </div></dialog>`;
  host.replaceChildren(lab);
  const pins=[...lab.querySelectorAll('.desk-pin')];
  const view=lab.querySelector('.desk-view'),tally=lab.querySelector('.desk-tally');
  const restart=lab.querySelector('.desk-reset'),zoom=lab.querySelector('dialog');
  zoom.querySelector('button').onclick=()=>zoom.close();
  zoom.onclick=e=>{if(e.target===zoom)zoom.close();};
  let answers,orders;

  function status(current){
    const solved=answers.filter(a=>a!==null).length;
    tally.innerHTML=`Осмотрено <b>${solved} из ${cases.length}</b><span aria-hidden="true">${answers.map(a=>`<i class="${a===null?'':a===0?'desk-ok':'desk-miss'}"></i>`).join('')}</span>`;
    restart.disabled=!solved;
    pins.forEach((pin,i)=>{
      const tried=answers[i]!==null;
      pin.setAttribute('aria-pressed',String(i===current));
      pin.setAttribute('aria-label',`Участок ${i+1}. ${cases[i].title}${tried?answers[i]===0?'. Верно':'. Повторите':''}`);
      pin.classList.toggle('desk-ok',tried&&answers[i]===0);
      pin.classList.toggle('desk-miss',tried&&answers[i]!==0);
      pin.firstElementChild.textContent=tried?answers[i]===0?'✓':'!':i+1;
    });
  }
  function inspect(i,move=true){
    status(i);
    const item=cases[i],answer=answers[i];
    const pending=answers.indexOf(null),done=answer!==null;
    const correct=answer===0,score=answers.filter(a=>a===0).length;
    const next=answers.findIndex((a,k)=>a===null&&k>i);
    view.innerHTML=`
      <div class="desk-head"><h2 tabindex="-1">${i+1}. ${item.title}</h2><button class="desk-overview" type="button">К плану ↑</button></div>
      <button class="desk-detail" type="button" aria-haspopup="dialog" aria-label="Увеличить. ${item.alt}">
        <img src="assets/eb/intro-${item.image}.webp" width="762" height="506" alt="${item.alt}">
        <span aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M10 6v8M6 10h8"/></svg></span>
      </button>
      <p class="desk-ask">${item.ask}</p>
      ${done?`
      <div tabindex="-1" class="desk-feedback ${correct?'desk-ok':'desk-miss'}">
        <strong>${correct?'Верно':'Что важно заметить'}</strong>
        <p>${correct?'':'Ваш выбор — '+item.choices[answer].toLowerCase()+'. '+item.traps[answer]+' '}${item.why}</p>
      </div>
      ${pending===-1?`
      <div class="desk-end"><b>Верно с первого раза · ${score} из ${cases.length}</b>
      <p>Пока на месте есть хотя бы одна опасность, работу не начинайте. Назовите руководителю место, оборудование и видимый дефект.</p>
      ${cases.map((c,k)=>`<button type="button" data-spot="${k}"><span>${answers[k]===0?'✓':'!'} ${c.title}</span> ${answers[k]===0?'Разбор':'Повторить'} →</button>`).join('')}</div>
      <button type="button" class="desk-next">Повторить осмотр</button>`:`
      <button type="button" class="desk-next">Следующий участок →</button>`}`:
      `<div class="desk-choices">${orders[i].map((index,n)=>`<button type="button" data-choice-id="${index}"><span>${'АБВ'[n]}</span>${item.choices[index]}</button>`).join('')}</div>`}`;
    view.querySelector('.desk-overview').onclick=()=>{
      pins[i].focus({preventScroll:true});lab.querySelector('.desk-scene').scrollIntoView({block:'center'});
    };
    view.querySelector('.desk-detail').onclick=()=>{
      const img=zoom.querySelector('img');
      img.alt=item.alt;img.src=view.querySelector('img').src;
      zoom.querySelector('span').textContent=item.alt;
      zoom.showModal();
    };
    if(done){
      view.querySelector('.desk-next').onclick=()=>pending===-1?begin():inspect(next===-1?pending:next);
      view.querySelectorAll('[data-spot]').forEach(b=>b.onclick=()=>inspect(+b.dataset.spot));
    }else{
      for(const button of view.querySelectorAll('[data-choice-id]')){
        button.onclick=()=>{
          if(answers[i]!==null)return;
          answers[i]=Number(button.dataset.choiceId);
          if(!answers.includes(null))onFinish(answers.filter(x=>x===0).length);
          inspect(i);
        };
      }
    }
    if(move){
      const target=view.querySelector(done?'.desk-feedback':'h2');
      target.focus({preventScroll:true});
      const box=view.getBoundingClientRect();
      if(box.top<72||box.bottom>innerHeight)target.scrollIntoView({block:done?'center':'start'});
    }
  }
  function begin(move=true){
    answers=cases.map(()=>null);
    orders=cases.map(({choices})=>{
      const order=choices.map((_,i)=>i);
      for(let j=order.length-1;j>0;j--){
        const k=Math.floor(Math.random()*(j+1));
        [order[j],order[k]]=[order[k],order[j]];
      }
      return order;
    });
    inspect(0,move);
  }
  pins.forEach((pin,i)=>pin.onclick=()=>inspect(i));
  restart.onclick=()=>begin();
  begin(false);
}
