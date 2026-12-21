'use strict';
const ebFinish=(()=>{
  const steps=['Допуск','Опасная зона','Инструмент','Перед пуском','Первая помощь'];
  function route(done){
    const next=steps.findIndex((_,i)=>!done.includes(i));
    return `<section class="track"><div class="split"><h2>Пять шагов для старта</h2><strong>${steps.filter((_,i)=>done.includes(i)).length} из 5 шагов</strong></div>
      <div class="rail">${steps.map((title,i)=>`<a href="#lesson-${i+1}" class="${done.includes(i)?'finished':next===i?'current':''}"><span class="step-art art-${i}" aria-hidden="true"></span><div><small>${done.includes(i)?'✓ Изучено':'Шаг 0'+(i+1)}</small>${title}</div></a>`).join('')}</div></section>`;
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
  const lines={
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
    for(const el of view.querySelectorAll('.shortcuts>* , .cover .alt, [data-action=print], [data-action=practice], [data-action=clear-practice], [data-action=schedule], .discuss')){
      el.insertAdjacentHTML('afterbegin',glyph(el.dataset.action||(el.closest('.cover')?'practice':'guide')));
    }
  }
  const names=['Пять шагов безопасности','Свет без ошибок','Работа над ошибками','Знания закреплены'];
  const goals=['Отметьте все пять базовых шагов.','Ответьте верно на все 50 вопросов.','Верно решите все ошибки за один повтор.','Решите обе задачи после наступления срока.'];
  function badge(i,earned=true){
    return `<span class="badge enamel coin-${i}${earned?'':' locked'}" aria-hidden="true"></span>`;
  }
  const title=(i,snow)=>i===3&&snow?'Закрепил зимой':names[i];
  const ribbon=(i,snow)=>`<div class="ribbon">${badge(i)}<div><small>Достижение</small><b>${title(i,snow)}</b></div></div>`;
  function awards(s){
    const got=[steps.every((_,i)=>s.done.includes(i)),s.perfect,s.corrected,s.reviewDone];
    return `<details class="awards"><summary><span>Мои достижения <small>${got.filter(Boolean).length} из 4</small></span><span class="pins">${got.map((on,i)=>badge(i,!!on)).join('')}</span></summary>
      <div>${got.map((on,i)=>`<div class="pin ${on?'earned':''}">${badge(i,!!on)}<div><strong>${title(i,s.winterReview)}</strong><small>${on?'Получено':goals[i]}</small></div></div>`).join('')}</div>
      <p>Достижения хранятся в этом браузере. Они не влияют на балл тренировки.</p></details>`;
  }
  return {route,context,badge,awards,ribbon,weekly,reminder,decorate};
})();
