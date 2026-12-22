'use strict';
const ebFinish=(()=>{
  const steps=['Допуск','Опасная зона','Инструмент','Перед пуском','Первая помощь'];
  function route(done){
    const next=steps.findIndex((_,i)=>!done.includes(i));
    return `<section class="track"><div class="split"><h2>Пять шагов для старта</h2><strong><span class="step-dots" aria-hidden="true">${steps.map((_,i)=>`<i class="${done.includes(i)?'filled':''}"></i>`).join('')}</span>${steps.filter((_,i)=>done.includes(i)).length} из 5</strong></div>
      <div class="rail">${steps.map((title,i)=>`<a href="#lesson-${i+1}" class="${done.includes(i)?'finished':next===i?'current':''}" ${next===i?'aria-current="step"':''}><span class="step-art art-${i}" aria-hidden="true"></span><div><small>${done.includes(i)?'✓ Изучено':'Шаг 0'+(i+1)}</small>${title}</div></a>`).join('')}</div></section>`;
  }
  const extra=i=>[26,27,34,35,36,41].includes(i);
  const tag='<small class="info-tag">Справочно</small>';
  const context=(i,text)=>extra(i)||/выше (1000 В|1 кВ)|3[–-]35 кВ|специальн\S* работ|оперативн\S* переключени/.test(text)?tag:'';

  const date=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  function reminder({reviewAt:due,reviewDone}){
    if(reviewDone&&!due)return '<a class="recall" href="#recall"><span><strong>Повторение пройдено · 2 из 2</strong>Электротравма · '+date(reviewDone)+'</span><b>✓</b></a>';
    if(!due)return '';
    const when=Date.now()>=due?'Пора повторить':('Повторите '+date(due));
    return `<a class="recall" href="#recall"><span><strong>${when} · электротравма</strong>Две новые ситуации без подсказок до выбора ответа</span><b>→</b></a>`;
  }

  function weekly(s){
    if(s.reviewAt)return Date.now()>=s.reviewAt?'Для завершения решите обе ситуации верно. Можно исправить ответ.':
      'Пока это пробный подход. Срок повторения с '+date(s.reviewAt)+'. Ответьте ещё раз после наступления срока.';
    if(s.reviewDone)return 'Повторение пройдено · 2 из 2 · '+date(s.reviewDone)+ribbon(3,s.winterReview);
    return 'Чтобы назначить повторение, отметьте пятый шаг изученным.';
  }
  // Векторная гравировка. В каждой паре отдельно заданы контур и цветная вставка.
  // Порядок соответствует темам каталога, с шестой до сорок третьей.
  const plates=[
    ['M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z','M9 10h6m-3-3v6'],
    ['M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0Z','M12 5v7l5 3'],
    ['M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2Z','M9 15q0 3 3 3'],
    ['M3 11Q-1 2 8 3q2 0 4 3 5-6 9-1 3 4-1 9l-8 8-7-7','M2 12h6l2-4 3 9 2-5h7'],
    ['M3 18h18M3 5v16m18-9v9M4 13h6l3-3 7 1M9 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0','M11 5h4m-2-2v4M18 5h3'],
    ['M4 3h16v18H4zM8 6h8M8 18h8','M13 8l-4 5h5l-3 4'],
    ['M3 18v-5a9 9 0 0 1 18 0v5H3ZM7 13h.1M9 9h.1M13 8h.1','M12 15l5-6m-6 6h2'],
    ['M7 3v10a5 5 0 1 0 6 0V3a3 3 0 0 0-6 0ZM17 4h3m-3 4h2m-2 4h3','M10 7v11m-1-1h2'],
    ['M2 11 12 3l10 8M5 10v11h14V10','M12 10q-6 8 0 8t0-8Z'],
    ['M3 8h7v8H3M10 9h5v6h-5','M15 11h7m-7 2h7'],
    ['M4 3h16v18H4zM4 8h16M8 5.5h.2M12 5.5h.2','M9 12h6v5H9zM12 12v-2'],
    ['M3 4h18M3 20h18M6 4v16M18 4v16','M10 10h4v4h-4zM12 4v6m0 4v6'],
    ['M12 3v11M4 14h16','M7 17.5h10M10 21h4'],
    ['M3 3h18M5 3v7h6v5m7-12v9m-3-4h6','M7 15h8M9 18h4m-2 3h.1'],
    ['M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0Z','M7 17h3v-2a5 5 0 1 1 4 0v2h3'],
    ['M3 5h18v14H3zM7 5v3m5-3v5m5-5v3','M7 14h10m-9-1-1 1 1 1m8-2 1 1-1 1'],
    ['M3 20h6v-5h6v-5h6V4','M4 11l8-8M6 3h6v6'],
    ['M3 5h18v16H3zM7 3v4m10-4v4M3 10h18','m8 15 3 3 5-5'],
    ['M5 4h14v18H5zM9 2h6v4H9z','M8 18v-3m4 3v-6m4 6V9'],
    ['M3 4h18v11H3zM12 15v6m-4 0h8','M7 11l4-4 3 3 3-3'],
    ['M8 8a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM4 21q0-7 8-7','M18 13l4 2q0 4-4 7-4-3-4-7z'],
    ['M8 2h8v6H8zM2 16h7v6H2zM15 16h7v6h-7z','M12 8v4m-7 4v-4h14v4'],
    ['M2 5h13v13H2zM5 9h7v4H5z','M18 7l2-3m-2 7h4m-4 4 3 3'],
    ['M2 12q10-16 20 0-10 16-20 0Z','M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z'],
    ['M11 13a6 6 0 1 1 3 3l-5 5H3v-5l5-5','M16 8h.3M7 17l-3 3'],
    ['M5 3h10l4 4v14H5zM14 3v5h5M8 11h4m-4 4h2','m13 16 1.5 1.5 4-5'],
    ['M3 6h18v15H3zM7 3v6m10-6v6M3 11h18','M8 15h.1m4 0h.1m4 0h.1M8 18h.1m4 0h.1'],
    ['M8 7a4 4 0 1 1 8 0 4 4 0 0 1-8 0ZM4 21a8 7 0 0 1 16 0Z','M10 14l2 5 2-5'],
    ['M9 8a3 3 0 1 1 6 0 3 3 0 0 1-6 0ZM6 20a6 6 0 0 1 12 0Z','M5 6a3 3 0 0 0 0 6m14-6a3 3 0 0 1 0 6M2 17l2-2m16 0 2 2'],
    ['M2 16h3m14 0h3M8 16a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0m11 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0','M8 14l9-10'],
    ['M7 3h10v14H7zM10 6h4v4h-4zM12 17v5','M10 13.5h4'],
    ['M4 3h10v4H4zM9 7v8q0 4 4 4','M17 7v6m-4 0h8m-6 3h4m-2 3h.1'],
    ['M3 4v16M21 4v16','M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3'],
    ['M8 17C-6 2 30 2 16 17ZM9 20h6m-4 2h2','m9 11 3 3 3-3M12 14v3'],
    ['M2 6h3c5 0 5 4 0 4 5 0 5 4 0 4 5 0 5 4 0 4H2m20-12h-3c-5 0-5 4 0 4-5 0-5 4 0 4-5 0-5 4 0 4h3','M11 4v16m2-16v16'],
    ['M3 3h18v18H3z','M8 8h8v8H8z'],
    ['M2 6h5l3 5-4 2-4-7m1 14h18','M12 12l3-4m-1 7 6-1m-9 0-1 3'],
    ['M12 3 1.5 21h21Z','M12 9v5m0 3h.1']
  ];
  function seal(topic){
    const paths=plates[topic-5];
    if(!paths)return '';
    const tone=topic<10?'jade':topic<21?'marine':topic<28?'indigo':topic<38?'bronze':'steel';
    return `<span class="seal tone-${tone}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[0]}"/><path class="inlay" d="${paths[1]}"/></svg></span>`;
  }
  function subject(i){
    return i<5?`<span class="step-art art-${i}" aria-hidden="true"></span>`:seal(i);
  }
  const coachIcon=i=>seal([10,25,30,8,11,22,33,38,42][i]);
  const chapterIcon=i=>seal([23,8,17,21,25,30,34,38][i]);
  const guideIcons={'№ 796':21,'№ 903н':34,'№ 811':25,'№ 1070':26,'ПУЭ':17,'№ 220н':8};
  const referenceIcon=ref=>seal(guideIcons[ref]);
  const lines={
    'mixed':'M3 5h4L17 19h4m-3-3 3 3-3 3M3 19h4l3-4m4-6 3-4h4m-3-3 3 3-3 3',
    'score':'M4 20h17M6 16v-6m6 6V4m6 12V8',
    'check':'M4 13l5 5L20 6',
    'case':'M4 7h16a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1ZM8 7V4h8v3M3 11l9 3 9-3M12 12v4',
    'example':'M10 21h4m-5-3h6c0-3 4-4 4-9a7 7 0 0 0-14 0c0 5 4 6 4 9Zm3-1v-5l-3-3m3 3 3-3',
    'close':'m6 6 12 12M6 18 18 6',
    'chevron':'m9 6 6 6-6 6',
    'contents':'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
    'pause':'M9 7v10m6-10v10M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0Z',
    catalog:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
    guide:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    'saved-list':'M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5z',
    practice:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 8l6 4-6 4z',
    print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h1',
    'clear-practice':'M4 6h16M9 5V3h6v2M6 6l1 15h10l1-15M10 10v7m4-7v7',
    schedule:'M4 5h16v16H4ZM8 3v4m8-4v4M4 10h16M9 15l2 2 4-4',
    mistakes:'M16 3H4v18h16V11M10 9l2 2 9-9M8 16h8',
    snow:'M12 1v22M3 6.5l18 11M3 17.5l18-11M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m12 0-1 4 4 1M3 14l4 1-1 4m12 0-1-4 4-1'
  };
  function glyph(k){
    return `<svg class="glyph" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${lines[k]}"/></svg>`;
  }
  function decorate(view){
    for(const [selector,icon] of [['.lesson>.case>b','case'],['.try-first','practice'],['.pause','pause'],['.clue summary','example']]){
      for(const el of view.querySelectorAll(selector))el.insertAdjacentHTML('afterbegin',glyph(icon));
    }
    for(const el of view.querySelectorAll('.shortcuts>* , .cover .alt, [data-action=mixed], [data-action=print], [data-action=practice], [data-action=clear-practice], [data-action=schedule], .discuss')){
      el.insertAdjacentHTML('afterbegin',glyph(el.dataset.action||el.dataset.icon||'guide'));
    }
  }
  const names=['Пять шагов безопасности','Свет без ошибок','Работа над ошибками','Знания закреплены'];
  const goals=['Отметьте все пять базовых шагов.','Ответьте верно на все 50 вопросов.','За один повтор ответьте верно на все вопросы, в которых ошиблись.','Решите обе задачи в день повторения или позже.'];
  function badge(i,earned=true){
    return `<span class="badge enamel coin-${i}${earned?'':' locked'}" aria-hidden="true"></span>`;
  }
  const title=(i,snow)=>i===3&&snow?'Закрепил зимой':names[i];
  const ribbon=(i,snow)=>`<div class="ribbon">${badge(i)}<div><small>Достижение</small><b>${title(i,snow)}</b></div></div>`;
  function awards(s){
    const got=[steps.every((_,i)=>s.done.includes(i)),s.perfect,s.corrected,s.reviewDone];
    const next=steps.findIndex((_,i)=>!s.done.includes(i));
    const links=[['#lesson-'+(next+1),'Шаг '+(next+1)],['#test','К тренировке'],
      s.practice?.answers.length===50&&s.practice.answers.some(Boolean)?['#training','К ошибкам']:null,
      s.reviewAt?['#recall','К повторению']:['#lesson-5','К уроку']];
    return `<details class="awards"><summary><span>Мои достижения <small>${got.filter(Boolean).length} из 4</small></span><span class="pins">${got.map((on,i)=>badge(i,!!on)).join('')}</span></summary>
      <div>${got.map((on,i)=>`<div class="pin ${on?'earned':''}">${badge(i,!!on)}<div><strong>${title(i,s.winterReview)}</strong><small>${on?'Получено':goals[i]}</small>
        ${!on&&links[i]?`<a href="${links[i][0]}">${links[i][1]} →</a>`:''}</div></div>`).join('')}</div>
      <p>Достижения хранятся в этом браузере. Они не влияют на балл тренировки.</p></details>`;
  }
  return {glyph,subject,chapterIcon,coachIcon,referenceIcon,route,context,badge,awards,ribbon,weekly,reminder,decorate};
})();
