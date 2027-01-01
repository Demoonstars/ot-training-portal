import {patrolCases} from './patrol-cases.js?v=1';
import {patrolSpots} from './patrol-spots.js?v=1';
import {viewpoints} from './patrol-views.js?v=1';
import {createRound,readRound,findSpot,checkMarks,choose,advance,coaching} from './patrol-state.js?v=1';
import {stories} from './incident-stories.js?v=1';
import {film} from './patrol-film.js?v=1';
import {display} from './patrol-display.js?v=2';

const places={
 entry:['Проходная','Как попасть в цех?','У проходной идёт ремонт. Найдите три объекта, по которым стоит проверить путь от турникетов до цеха.'],
 office:['Склад','Где теряется обзор?','Пост упаковки перенесли. Отметьте три места, которые нужно проверить на пути человека с коробкой.'],
 workshop:['Цех','Что известно об остановке?','Робот остановлен. Снаружи найдите три объекта, которые помогут сверить состояние ячейки с передачей смены.'],
 locker:['Выдача СИЗ','Подходит ли комплект?','Очки и наушники нужны одновременно. Найдите, что осмотреть и где сверить результат совместной примерки.']
};
let styles;
function style(){
 return styles??=new Promise((resolve,reject)=>{
   const link=document.createElement('link');
   link.rel='stylesheet';link.href=new URL('./patrol.css?v=1',import.meta.url);
   link.onload=resolve;link.onerror=()=>{styles=null;link.remove();reject();};
   document.head.append(link);
 });
}
export function start({lab,id,prefs,lite,get,save,mix,esc,icon,sources,lessons,stops,priority,key,storageKey}){
 const spots=patrolSpots[id],missions=patrolCases[id],views=viewpoints(id),story=stories[id];
 const [place,title,aim]=places[id],names=spots.map(s=>s.name).concat(spots.map(s=>s.decoy));
 const ctrl=new AbortController(),{signal}=ctrl;
 const $=s=>lab.querySelector(s),all=s=>[...lab.querySelectorAll(s)];
 const button=(cmd,text,attrs='')=>`<button type="button" data-pt="${cmd}" ${attrs}>${text}</button>`;
 const main=(cmd,text)=>button(cmd,text+icon('next'),'class="pt-main"');
 const link=n=>`<a href="#lesson-${n}-patrol" class="pt-lesson">${icon('list')}${esc(lessons[n-1].title)} ${icon('next')}</a>`;
 const law=m=>{
   const row=sources[m.ref];
   if(!row||!/^https:\/\//.test(row[1]))return '';
   const name=row[0].startsWith('ТК РФ')?'ТК РФ':row[0].split(' · ')[0];
   return `<a class="pt-law" target="_blank" rel="noopener noreferrer" href="${esc(row[1])}">${esc(name)} · ${esc(m.clause)}&nbsp;↗</a>`;
 };
 const randomList=mix(names.map((_,i)=>i));
 let snapshot=JSON.stringify(get(key));
 let state=readRound(get(key))||createRound(mix,missions,priority);
 let displayArea,choices=[],frozen=false;
 const active=()=>state.answers.length-1,answer=()=>state.answers.at(-1),task=()=>missions[state.order[active()]];
 const focus=el=>{el?.focus({preventScroll:true});};
 const jump=el=>{
   if(!el)return;
   const box=el.getBoundingClientRect();
   if(box.top<82||box.top>innerHeight-126||box.bottom>innerHeight+24)el.scrollIntoView({block:'start'});
 };
 function conflict(){
   frozen=true;const el=$('.pt-conflict');if(!el)return;
   el.hidden=false;
   el.innerHTML=`Прогресс изменился в другой вкладке. ${button('reload','Показать сохранённый этап')}`;
   $('.pt-sheet').inert=true;
   focus(el.querySelector('button'));jump(el);
 }
 function record(){
   if(snapshot!==JSON.stringify(get(key))){conflict();return false;}
   snapshot=JSON.stringify(state);save(key,JSON.parse(snapshot));
   return true;
 }
 function route(){
   $('.pt-route').innerHTML=stops.map(s=>`<a href="${esc(s.url)}" ${s.id===id?'aria-current="page"':''}>
     ${(s.id===id?state.phase==='summary':s.done)?icon('tick'):''}${esc(places[s.id][0])}</a>`).join('');
   const page=['scan','brief','decide','summary'].indexOf(state.phase);
   $('.pt-steps').innerHTML=['Поиск','Наблюдения','Решения','Итоги'].map((name,i)=>
     `<li ${page===i?'aria-current="step"':page>i?'class="pt-done"':''}><span>${page>i?icon('tick'):i+1}</span>${name}</li>`).join('');
   lab.dataset.phase=state.phase;
 }
 function say(text){$('.pt-live').textContent=text;}
 function markers(){
   displayArea.markers(state.marks);
   const full=state.marks.length===3;
   for(const b of all('[data-pt=object]')){
     const selected=state.marks.some(m=>m.i===+b.dataset.n);
     b.setAttribute('aria-pressed',String(selected));b.disabled=full&&!selected;
   }
   $('.pt-slots').innerHTML=Array.from({length:3},(_,j)=>{
     const m=state.marks[j];
     return m?button('remove',`<i>${j+1}</i><span>${esc(names[m.i]||'Участок на плане')}</span><b aria-hidden="true">×</b>`,
       `data-n="${j}" aria-label="Снять отметку ${j+1}. ${esc(names[m.i]||'Участок на плане')}"`):`<span><i>${j+1}</i>Место для отметки</span>`;
   }).join('');
   $('[data-pt=check]').disabled=!state.marks.length;
   $('.pt-total').textContent=state.marks.length+' из 3';
 }
 function mark(i,x=0,y=0){
   if(frozen||state.phase!=='scan')return;
   const idx=state.marks.findIndex(m=>m.i===i&&i<6);
   if(idx>=0)return remove(idx);
   if(state.marks.length===3){say('Уже три отметки. Снимите одну или проверьте выбор.');return;}
   if(i<3){x=spots[i].x;y=spots[i].y;}
   state.marks.push({i,x,y});
   if(!record())return;
   markers();
   say(state.marks.length===3?'Все отметки собраны. Проверьте выбор.':'Отмечено · '+state.marks.length+' из 3');
 }
 function remove(n){
   state.marks.splice(n,1);
   if(!record())return;
   markers();say('Отметка снята. Осталось '+state.marks.length+' из 3.');
 }
 function scan(){
   return `<div class="pt-line"><small>Задание на осмотр</small><span class="pt-total"></span></div>
     <h2 tabindex="-1">${title}</h2><p class="pt-full-aim">${aim}</p>
     <div class="pt-slots"></div>
     <details class="pt-list"><summary>Выбрать из списка</summary>
       <div>${randomList.map(i=>button('object',esc(names[i]),`data-n="${i}" aria-pressed="false"`)).join('')}</div>
     </details>
     <div class="pt-live" tabindex="-1" role="status">Нажмите на объект на плане или выберите его из списка.</div>
     ${main('check','Проверить отметки')}
     ${state.checked?button('help','Показать пропущенные места','class="pt-simple"'):''}`;
 }
 function findings(){
   return `<small>${state.missed.length?'На что обратить внимание':'Все три места найдены'}</small>
     <h2 tabindex="-1">Сверьте наблюдения</h2>
     <p>Откройте детали и сопоставьте их с записями на участке.</p>
     <div class="pt-facts">${spots.map((s,i)=>`<details ${i===(state.missed[0]??0)?'open':''}>
       <summary data-point="${i}">${esc(s.name)} ${state.missed.includes(i)?'<span>Пропущено</span>':''}</summary>
       <p>${esc(s.observation)}</p>
       <small>${esc(story.evidence[i].source)} · ${story.evidence[i].time}</small>
       <p>${esc(story.evidence[i].detail)}</p>
       ${button('detail',icon('find')+'Посмотреть крупно',`data-n="${i}"`)}
     </details>`).join('')}</div>
     ${main('next','К решениям')}`;
 }
 function taskBody(){
   const m=task(),attempt=answer(),last=attempt.at(-1),solved=last===0;
   if(!choices.length)choices=mix([0,1,2]);
   const options=choices.map((i,j)=>{
     const used=attempt.includes(i);
     return button('choose',`<i>${used?(i?'×':icon('tick')):'АБВ'[j]}</i><span>${esc(m.choices[i][0])}</span>`,
       `data-n="${i}" ${used?'data-result="'+(i?'error':'correct')+'"':''} ${used||solved?'disabled':''}`);
   }).join('');
   return `<div class="pt-line"><small>${esc(m.role)}</small><b>${active()+1} / ${state.order.length}</b></div>
     <div class="pt-meter" aria-hidden="true">${state.order.map((_,i)=>`<span class="${i<active()||i===active()&&solved?'filled':i===active()?'current':''}"></span>`).join('')}</div>
     <h2 tabindex="-1">${esc(m.title)}</h2><p>${esc(m.brief)}</p>
     <div class="pt-options">${options}</div>
     ${last==null?'':`<div class="pt-impact" data-correct="${solved}">
       <h3 tabindex="-1">${solved?'Решение принято':'Риск остаётся'}</h3>
       <p>${esc(m.choices[last][1])}</p>
       ${solved?`<p><b>Проверка на месте.</b> ${esc(m.check)}</p>`:''}
       ${law(m)}
       ${button('film',icon('panorama')+(solved?'Как изменили участок · 8 с':'Исходное событие · 16 с'),'class="pt-watch"')}
       ${button('see',icon('find')+(solved?'Сравнить обстановку':'Рассмотреть риск'),'class="pt-see"')}
     </div>
     ${solved?main('next',state.answers.length===state.order.length?'Итоги инспекции':'Следующая ситуация'):main('retry','Изменить решение')}`}`;
 }
 function report(){
   const {redo,individual,lessons:units}=coaching(state,missions);
   const next=stops.find(s=>!s.done&&s.id!==id);
   return `<small>${state.review?'Повторение':'Разбор инспекции'} · ${place}</small>
     <h2 tabindex="-1">${individual.length?'Все решения разобраны':'Все решения верны с первого раза'}</h2>
     <div class="pt-score">
      ${state.review?'':`<span><b>${3-state.missed.length} / 3</b>Найдено с первого раза</span>`}
      <span><b>${state.order.length-individual.length} / ${state.order.length}</b>Решено с первого раза</span>
     </div>
     ${redo.length?`<p>${individual.length?'Начните с решений, которые пришлось изменить.':'Вернитесь к местам, пропущенным при осмотре.'}</p>
        ${main('review','Повторить сложное · '+redo.length)}
        <div class="pt-lessons">${units.map(link).join('')}</div>`:
        `<p>${esc(story.check)}</p>${next?`<a class="btn pt-main" href="${esc(next.url)}">Дальше · ${esc(places[next.id][0])} ${icon('next')}</a>`:''}`}
     <div class="pt-facts">${state.order.map((index,j)=>{
       const m=missions[index],a=state.answers[j];
       return `<details><summary>${esc(m.title)} ${a.length>1?'<span>С повтором</span>':''}</summary>
        ${a.map(i=>`<p><b>${i?'Вы пробовали':'Решение'} · ${esc(m.choices[i][0])}</b></p><p>${esc(m.choices[i][1])}</p>`).join('')}
        ${law(m)}${link(m.lesson)}</details>`;
     }).join('')}</div>
     ${button('film',icon('panorama')+'Сравнить два видео','class="pt-watch"')}
     <div class="pt-again">${button('reset','Новая инспекция')}<a href="#incident" class="btn">Расследование ${icon('next')}</a></div>`;
 }
 function render(jumpTo=true){
   const phase=state.phase;
   route();
   const sheet=$('.pt-sheet');
   sheet.innerHTML=phase==='scan'?scan():phase==='brief'?findings():phase==='summary'?report():taskBody();
   const fixed=phase==='summary'||(phase==='decide'&&answer().at(-1)===0);
   const detail=phase==='brief'?(state.missed[0]??0)+3:phase==='decide'?task().focus+2:0;
   displayArea.render(phase,detail,fixed);
   if(phase==='scan')markers();
   const heading=$('.pt-impact h3')||$('h2');
   focus(heading);
   if(jumpTo)jump(heading);
 }
 function action(b){
   const cmd=b.dataset.pt,n=+b.dataset.n;
   if(cmd==='reload'){location.reload();return;}
   if(frozen)return;
   if(cmd==='film')return film({id,solved:answer().at(-1)===0,prefs,signal,icon});
   if(cmd==='object')return mark(n);
   if(cmd==='remove'){remove(n);focus($('.pt-slots button')||$('.pt-list summary'));return;}
   if(cmd==='check'){
     const before=state.marks.length;
     checkMarks(state);
     if(!record())return;
     if(state.phase==='scan'){
       render(false);
       say('Подходят '+state.marks.length+' из 3. '+(before>state.marks.length?'Лишние отметки сняты. ':'')+'Продолжите поиск или откройте подсказку.');
       focus($('.pt-live'));jump($('.pt-live'));return;
     }
   }else if(cmd==='help'){
     state.marks=spots.map(({x,y},i)=>({i,x,y}));state.phase='brief';
   }else if(cmd==='choose'){
     if(!choose(state,n))return;
   }else if(cmd==='retry'){
     const option=$('.pt-options button:enabled');focus(option);jump($('.pt-options'));return;
   }else if(cmd==='next'){
     advance(state);choices=[];
   }else if(cmd==='review'||cmd==='reset'){
     state=createRound(mix,missions,priority,cmd==='review'?coaching(state,missions).redo:null);
     choices=[];
   }else if(cmd==='detail'||cmd==='see'){
     if(cmd==='detail')displayArea.select(n+3);else displayArea.select(answer().at(-1)===0?6:task().focus+2);
     displayArea.focus();return;
   }else return;
   if(record())render();
 }
 style().then(()=>{
   if(signal.aborted)return;
   lab.innerHTML=`<div class="pt-conflict" role="alert" hidden></div>
     <div class="pt-head"><div><small>${icon('panorama')} Виртуальная инспекция</small>
       <h1 tabindex="-1">${place}</h1></div><canvas class="pt-pine" width="300" height="96" aria-hidden="true"></canvas><nav class="pt-route" aria-label="Участки охраны труда"></nav></div>
     <ol class="pt-steps" aria-label="Этапы инспекции"></ol>
     <p class="pt-mission">${aim}</p>
     <div class="pt-grid"><section class="pt-board" aria-label="Макет участка" tabindex="-1"></section>
     <section class="pt-sheet" aria-label="Задание"></section></div>
     <p class="pt-note">Учебные ситуации на одном макете. Условия каждой задачи указаны отдельно. Прогресс хранится на этом устройстве и не влияет на балл теста.</p>`;
   const pine=$('.pt-pine');
   let decorated=false;
   const dress=()=>{
     if(decorated||prefs.winter!=='yes')return;
     decorated=true;
     import('./patrol-winter.js?v=1').then(({branch})=>{if(!signal.aborted)branch(pine,id,lite);})
       .catch(()=>{decorated=false;});
   };
   const observer=new MutationObserver(dress);
   observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-winter']});
   signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
   dress();
   displayArea=display({board:$('.pt-board'),id,views,spots,prefs,lite,icon,esc,signal,
     locate:(x,y,r)=>mark(findSpot(spots,x,y,r),x,y),
     list:()=>{const el=$('.pt-list');if(el){el.open=true;focus(el.querySelector('summary'));jump(el);}},
     read:()=>{focus($('h2'));jump($('.pt-sheet'));}});
   lab.addEventListener('click',e=>{
     const b=e.target.closest('button[data-pt]');
     if(b&&!b.disabled)action(b);
     const item=e.target.closest('summary[data-point]');
     if(item&&!item.parentNode.open)displayArea.select(+item.dataset.point+3);
   },{signal});
   window.addEventListener('storage',e=>{if((e.key===storageKey||e.key===null)&&snapshot!==JSON.stringify(get(key)))conflict();},{signal});
   render(false);focus($('h1'));
   if(!readRound(get(key)))record();
 }).catch(()=>{
   if(!signal.aborted)lab.innerHTML='<p class="notice" role="alert">Не удалось открыть инспекцию. Обновите страницу после восстановления связи.</p><a href="#home" class="btn">К курсу</a>';
 });
 return ()=>ctrl.abort();
}
