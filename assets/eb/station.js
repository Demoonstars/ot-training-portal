'use strict';
(()=>{
  const lab=document.querySelector('#poteu-trainer');
  if(!lab)return;
  const list=lab.querySelector('#poteuStepsList');
  const buttons=Array.from(list.children);
  const lights=lab.querySelectorAll('.step-meter i');
  const status=lab.querySelector('#poteuStatusBanner');
  const message=lab.querySelector('#poteuStatusText');
  const counter=lab.querySelector('#poteuProgressCounter');
  const repeat=lab.querySelector('#poteuRepeat');
  const first=message.textContent;
  const why=[
    'Задача первого шага — отделить место работы от всех источников питания.',
    'Теперь исключают повторное включение. Устное предупреждение эту меру не заменяет.',
    'Запрет виден там, откуда аппарат могут включить. Плакат дополняет блокировку.',
    'Положение выключателя не доказывает, что на частях, подлежащих заземлению, нет напряжения.',
    'Заземление выполняют после проверки отсутствия напряжения. Переставлять эти шаги опасно.',
    'Обозначают заземление и границы работы. Подготовка места сама по себе не даёт разрешения начать работу.'
  ];
  function explain(button,text){
    const note=document.createElement('span');
    note.className='step-reason';
    note.textContent=text;
    button.querySelector('span').append(note);
  }
  const hints=[
    'Сначала отделяют место работы от источников питания.',
    'После отключения нужно исключить повторную подачу напряжения.',
    'Следующий шаг предупреждает персонал о запрете включения.',
    'Положение выключателя само по себе не подтверждает отсутствие напряжения.',
    'После проверки отсутствия напряжения переходят к заземлению.',
    'Осталось обозначить границы и условия работы.'
  ];
  let count=0;
  let elAudioCtx = null;
  function playElBeep(ok = true) {
    try {
      if (!elAudioCtx) elAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (elAudioCtx.state === 'suspended') elAudioCtx.resume();
      const osc = elAudioCtx.createOscillator();
      const gain = elAudioCtx.createGain();
      osc.type = ok ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(ok ? 780 : 180, elAudioCtx.currentTime);
      gain.gain.setValueAtTime(0.035, elAudioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, elAudioCtx.currentTime + (ok ? 0.14 : 0.28));
      osc.connect(gain); gain.connect(elAudioCtx.destination);
      osc.start(); osc.stop(elAudioCtx.currentTime + (ok ? 0.14 : 0.28));
    } catch (e) { /* audio optional */ }
  }

  function reset(){
    count=0;
    status.classList.remove('status-ok','status-error');
    message.textContent=first;
    counter.textContent='0 / 6';
    repeat.hidden=true;
    lights.forEach(light=>light.classList.remove('on'));
    const previous=buttons[0];
    for(let i=buttons.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [buttons[i],buttons[j]]=[buttons[j],buttons[i]];
    }
    if(buttons[0]===previous)buttons.push(buttons.shift());
    buttons.forEach(button=>{
      button.classList.remove('step-done','step-wrong');
      button.querySelector('.step-reason')?.remove();
      button.removeAttribute('aria-disabled');
      button.querySelector('.poteu-step-badge').textContent='Выбрать';
    });
    list.replaceChildren(...buttons);
  }
  lab.querySelector('#poteuResetBtn').onclick=reset;
  repeat.onclick=()=>{
    reset();
    lab.querySelector('#poteuResetBtn').focus({preventScroll:true});
    lab.scrollIntoView({block:'start'});
  };
  reset();
  list.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button||button.classList.contains('step-done'))return;
    const previous=list.querySelector('.step-wrong');
    if(previous){
      previous.classList.remove('step-wrong');
      previous.querySelector('.step-reason')?.remove();
      previous.querySelector('.poteu-step-badge').textContent='Выбрать';
    }
    const ok=Number(button.dataset.stepOrder)===count+1;
    playElBeep(ok);
    status.classList.toggle('status-error',!ok);
    const badge=button.querySelector('.poteu-step-badge');
    if(!ok){
      button.classList.add('step-wrong');
      badge.textContent='Пока рано';
      message.textContent='Попробуйте ещё раз. '+hints[count];
      explain(button,hints[count]);
      return;
    }
    button.classList.add('step-done');
    button.setAttribute('aria-disabled','true');
    lights[count].classList.add('on');
    explain(button,why[count]);
    count++;
    badge.textContent='✓ Шаг '+count;
    counter.textContent=count+' / 6';
    if(count<buttons.length){
      message.textContent='Верно! Выберите действие для шага '+(count+1)+' из 6.';
      return;
    }
    status.classList.add('status-ok');
    message.textContent='Готово! Все шесть мер выбраны верно. Сверьте последовательность ниже.';
    repeat.hidden=false;
    buttons.sort((a,b)=>a.dataset.stepOrder-b.dataset.stepOrder);
    list.replaceChildren(...buttons);
    status.tabIndex=-1;
    status.focus({preventScroll:true});
    status.scrollIntoView({block:'nearest'});
  });

  // При замыкании на землю сравниваются места, в таблице 1 — две категории расстояний.
  const title=lab.querySelector('#voltTitle'),desc=lab.querySelector('#voltDesc');
  const values=lab.querySelectorAll('.volt-metrics strong');
  const names=lab.querySelectorAll('.volt-metrics span');
  const ground={title:title.textContent,desc:desc.textContent,
    labels:Array.from(names,n=>n.textContent),values:Array.from(values,n=>n.textContent)};
  const distances={v1:['0,6 м','1,0 м'],v110:['1,0 м','1,5 м'],v220:['2,0 м','2,5 м']};
  const tabs=lab.querySelectorAll('.volt-tab-btn');
  for(const tab of tabs)tab.onclick=()=>{
    for(const t of tabs){
      t.setAttribute('aria-pressed',String(tab===t));
      t.classList.toggle('active',tab===t);
    }
    const pair=distances[tab.dataset.volt];
    title.textContent=pair?'Под напряжением · '+tab.textContent:ground.title;
    desc.textContent=pair?'Минимальные расстояния до токоведущих частей по таблице 1. Для механизма с грузом действует отдельное значение.':ground.desc;
    const labels=pair?['Работник, инструмент, приспособление или временное ограждение','Механизмы, подъёмные сооружения, стропы, захваты и грузы']:ground.labels;
    values.forEach((value,i)=>{
      value.textContent=(pair||ground.values)[i];
      names[i].textContent=labels[i];
    });
  };
})();
