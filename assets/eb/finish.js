'use strict';
const ebFinish=(()=>{
  const steps=['Допуск','Опасная зона','Инструмент','Перед пуском','Первая помощь'];
  const paths=[
    'M5 4h14v16H5z M9 9l2 2 4-4 M9 16h6',
    'M12 3 2 20h20Z M12 9v4 M12 16v.2',
    'M14 4a5 5 0 0 0-5 7l-6 6a2.8 2.8 0 1 0 4 4l6-6a6 6 0 0 0 7-7l-4 4-4-4 4-4Z',
    'M8 3v5 M16 3v5 M5 8h14v3a7 7 0 0 1-14 0z M12 18v4',
    'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z'
  ];
  const icon=i=>`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[i]}"/></svg>`;
  function route(done){
    const next=steps.findIndex((_,i)=>!done.includes(i));
    return `<section class="track"><div class="split"><h2>Пять шагов для старта</h2><strong>${steps.filter((_,i)=>done.includes(i)).length} из 5 шагов</strong></div>
      <div class="rail">${steps.map((title,i)=>`<a href="#lesson-${i+1}" class="${done.includes(i)?'finished':next===i?'current':''}"><span>${icon(i)}</span><div><small>${done.includes(i)?'✓ Изучено':'Шаг 0'+(i+1)}</small>${title}</div></a>`).join('')}</div></section>`;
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
  // Никаких запросов к серверу. Сезон по местной дате, выбор пользователя приоритетнее.
  const key='ot-training:eb:2:winter';
  function winterDate(){
    const d=new Date(),md=100*(d.getMonth()+1)+d.getDate();
    return md>=1220||md<=115;
  }
  let winter=winterDate();
  try{const v=localStorage.getItem(key);if(v==='1'||v==='0')winter=v==='1';}catch{}
  function toggle(button){
    winter=!winter;
    button.setAttribute('aria-pressed',String(winter));
    try{localStorage.setItem(key,winter?'1':'0');}catch{}
  }
  function season(){
    return `<button type="button" class="season" aria-label="Зима · зимнее оформление" title="Зимнее оформление" aria-pressed="${winter}" data-action="season">${glyph('snow')}<span>Зима</span><i></i></button><div class="frost" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
  }
  const names=['Пять шагов безопасности','Свет без ошибок','Работа над ошибками','Знания закреплены'];
  const goals=['Отметьте все пять базовых шагов.','Ответьте верно на все 50 вопросов.','Верно решите все ошибки за один повтор.','Решите обе задачи после наступления срока.'];
  const marks=[lines.snow,'M14 1 4 14h7l-1 9 10-13h-7z','M5 9a8 8 0 1 1 0 7M4 4v6h6M9 13l3 3 5-6',lines.schedule,'M4 12l5 5L20 6','M4 9a9 9 0 1 1 0 7M4 3v7h7'];
  function badge(i,earned=true){
    const colors=['#4ce6dc','#ffd66a','#93baff','#ab99ff','#6bf0c4','#9ed2ed'];
    const face=i===0?'M32 4 56 13V31Q54 50 32 61 10 50 8 31V13Z':i===2?'M17 5H47L62 32 47 59H17L2 32Z':'M32 3a29 29 0 1 1 0 58 29 29 0 1 1 0-58';
    return `<svg class="badge" aria-hidden="true" width="64" height="64" viewBox="0 0 64 66" color="${earned?colors[i]:'#a8bdcd'}">
      <path d="${face}" fill="#071e34" transform="translate(0 3)"/>
      <path d="${face}" fill="currentColor" stroke="#fff" stroke-width=".8"/>
      <path d="${face}" transform="translate(3.2 3.2) scale(.9)" fill="#112d46" stroke="#061d30"/>
      <path d="${face}" transform="translate(6.4 6.4) scale(.8)" fill="currentColor" fill-opacity=".09" stroke="currentColor" stroke-width="1.4" stroke-dasharray="1 3"/>
      <path d="M12 24Q22 0 49 17L15 40Z" fill="#fff" opacity=".08"/>
      <path transform="translate(13 12) scale(1.58)" d="${marks[i]}" fill="${i===1?'currentColor':'none'}" stroke="currentColor" stroke-width="${i===0?1.5:2}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M28 54l4-2 4 2-4 2Z" fill="currentColor"/>
      ${earned?'<path fill="white" d="M49 1l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>':''}</svg>`;
  }
  const title=(i,snow)=>i===3&&snow?'Закрепил зимой':names[i];
  const ribbon=(i,snow)=>`<div class="ribbon">${badge(i)}<div><small>Достижение</small><b>${title(i,snow)}</b></div></div>`;
  function awards(s){
    const got=[steps.every((_,i)=>s.done.includes(i)),s.perfect,s.corrected,s.reviewDone];
    return `<details class="awards"><summary><span>Мои достижения <small>${got.filter(Boolean).length} из 4</small></span><span class="pins">${got.map((on,i)=>badge(i,!!on)).join('')}</span></summary>
      <div>${got.map((on,i)=>`<div class="pin ${on?'earned':''}">${badge(i,!!on)}<div><strong>${title(i,s.winterReview)}</strong><small>${on?'Получено':goals[i]}</small></div></div>`).join('')}</div>
      <p>Достижения хранятся в этом браузере. Они не влияют на балл тренировки.</p></details>`;
  }
  return {route,context,season,toggle,winterDate,badge,awards,ribbon,weekly,reminder,decorate};
})();
