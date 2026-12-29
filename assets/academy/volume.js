// Диалог открывается только по явной команде. Движок и одна выбранная модель загружаются отдельно.
const names={
 entry:['Турникеты','Переход','Место сбора'],
 office:['Пересечение','Ограждение','Пост упаковки'],
 workshop:['Контур ячейки','Калитка','Робот'],
 locker:['Перчатки','Очки и наушники','Каска']
};
const imports={
 entry:()=>import('./volume-entry.js?v=2'),office:()=>import('./volume-office.js?v=2'),
 workshop:()=>import('./volume-workshop.js?v=2'),locker:()=>import('./volume-locker.js?v=2')
};
const symbols={
 light:'M4 3h16v4l-4 5v8a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-8L4 7V3Zm0 4h16M8 12h8m-4 3v2',
 macro:'M4 13a8 8 0 1 0 16 0 8 8 0 1 0-16 0Zm4 0h8M12 9v8M3 5l2-2m16 2-2-2',
 rotate:'M5 8C7 3 17 2 21 9m-6-1 6 1 1-6M19 16c-2 5-12 6-16-1m6 1-6-1-1 6',
 exit:'M6 6l12 12M6 18 18 6',closer:'M5 12h14M12 5v14',farther:'M5 12h14',
 home:'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5M8 12h8m-4-4v8',
 motion:'M8 5v14m8-14v14',resume:'M7 4l12 8L7 20Z'
};
let styles;
function style(){
 if(!styles)styles=new Promise((ok,fail)=>{
   const link=document.createElement('link');
   link.rel='stylesheet';link.href=new URL('./volume.css?v=2',import.meta.url);
   link.onload=ok;link.onerror=()=>{link.remove();styles=null;fail();};document.head.append(link);
 });
 return styles;
}
export function display({root,id,title,source,lite,prefs,settings,mount,esc,icon,exercise,lessonView}){
 const d=document.createElement('dialog'),media=matchMedia('(prefers-reduced-motion: reduce)');
 const $=s=>d.querySelector(s),key=n=>$('[data-vol="'+n+'"]');
 const svg=n=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[n]}"/></svg>`;
 const b=(name,text)=>`<button type="button" aria-label="${text}" title="${text}" data-vol="${name}">${name==='season'?icon('snow'):svg(name)}</button>`;
 d.className='volume';
 d.setAttribute('aria-labelledby','volume-title');
 d.dataset.ready='loading';
 d.innerHTML=`<div class="vol-head">
  <div class="vol-title">${icon('cube')}<h2 id="volume-title">${esc(title)}</h2></div>
  <div class="vol-bar">${b('season','Зимнее оформление')}${b('motion','Приостановить анимацию')}${b('exit','Закрыть 3D-макет')}</div>
 </div>
 <div class="vol-space">
   <button type="button" class="vol-macro" data-vol="macro" aria-pressed="false">${svg('macro')}<span>Детали</span></button>
   <canvas tabindex="0" aria-label="Интерактивная модель. Стрелки вращают, с Shift сдвигают, плюс и минус меняют масштаб. Home возвращает общий вид." aria-describedby="vol-tip"></canvas>
   <div class="vol-center" role="status"><b>Собираем макет…</b><span>Готовим освещение и материалы</span></div>
   <div class="vol-tools">${b('closer','Приблизить')}${b('farther','Отдалить')}${b('home','Общий вид')}${b('light','Фонарь')}${b('rotate','Вращать автоматически')}</div>
   <p id="vol-tip">Вращайте мышью · Колесо меняет масштаб · Двойной щелчок приближает деталь</p>
 </div>
 <div class="vol-bottom">
   <div class="vol-points" role="group" aria-label="Ракурсы макета">${names[id].map((s,i)=>`<button type="button" data-point="${i}" aria-pressed="false"><span>${i+1}</span>${s}</button>`).join('')}</div>
   <button type="button" data-vol="exercise">${lessonView?'К уроку':'К заданию'}${icon('next')}</button>
 </div>`;
 root.append(d);
 const canvas=$('canvas'),status=$('.vol-center'),points=[...d.querySelectorAll('[data-point]')];
 if(navigator.maxTouchPoints>0)$('#vol-tip').textContent='Одним пальцем вращайте, двумя меняйте масштаб и положение';
 let closed=false,player,selected=-1,shown=false;
 const tip=$('#vol-tip'),hint=tip.textContent;
 key('light').setAttribute('aria-pressed','false');
 if(lessonView){
   const q=document.createElement('button');q.type='button';q.dataset.vol='lesson-view';
   q.textContent='Ракурс урока';$('.vol-points').prepend(q);d.classList.add('from-lesson');
 }
 const update=()=>{
   key('season').setAttribute('aria-pressed',String(prefs.winter==='yes'));
   const paused=prefs.still==='yes'||media.matches;
   key('motion').hidden=media.matches||lite;
   key('motion').innerHTML=svg(paused?'resume':'motion');
   key('motion').setAttribute('aria-label',key('motion').title=paused?'Включить анимацию':'Приостановить анимацию');
   key('rotate').hidden=paused||lite;
   player?.motion(!paused&&!lite);
 };
 function select(n){selected=n;key('macro').setAttribute('aria-pressed',String(n===3));key('lesson-view')?.setAttribute('aria-pressed',String(n===4));points.forEach((p,i)=>p.setAttribute('aria-pressed',String(i===n)));}
 function moving(on){key('rotate').setAttribute('aria-pressed',String(on));key('rotate').setAttribute('aria-label',key('rotate').title=on?'Остановить вращение':'Вращать автоматически');}
 function close(task=false,silent=false){
   if(closed)return;
   closed=true;
   media.removeEventListener?.('change',update);
   window.removeEventListener('pagehide',leave);
   if(d.open)d.close();
   d.remove();player?.dispose();player=null;
   if(silent)return;
   if(location.hash==='#3d')history.replaceState(null,'','#home');
   mount(root);
   if(task)exercise(selected>=0&&selected<3?selected:0);
   else source.focus({preventScroll:true});
 }
 function leave(){close();}
 function unavailable(message){
   if(closed)return;
   d.dataset.ready='error';player?.dispose();player=null;
   status.hidden=false;status.querySelector('b').textContent=message;
   status.querySelector('span').textContent=lessonView?'Рассмотрите иллюстрацию и ответьте на вопрос в уроке.':'Можно продолжить по схеме и разобрать те же три ситуации.';
   key('exercise').textContent=lessonView?'К уроку':'Открыть задание';key('exercise').focus();
 }
 function present(){
   if(closed||shown)return;
   shown=true;d.showModal();mount(root);key('exit').focus();
 }
 async function start(){
   try{await style();}catch{close(true);return;}
   if(closed)return;
   present();
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(closed)return;
   let gl;
   try{gl=canvas.getContext('webgl2',{alpha:true,antialias:!lite,powerPreference:'low-power',preserveDrawingBuffer:false});}catch{}
   if(!gl){unavailable('Браузер не поддерживает WebGL 2');return;}
   canvas.addEventListener('webglcontextlost',()=>{if(d.dataset.ready!=='error')unavailable('Графический режим приостановлен');},{once:true});
   let engine,subject;
   try{[engine,subject]=await Promise.all([import('./volume-engine.js?v=2'),imports[id]()]);}
   catch{
     gl.getExtension('WEBGL_lose_context')?.loseContext();
     unavailable('Модель не загрузилась. Проверьте соединение');return;
   }
   if(closed||d.dataset.ready==='error'){gl.getExtension('WEBGL_lose_context')?.loseContext();return;}
   player=engine.create({id,canvas,gl,lite,build:subject.build,select,moving,lessonView,fail:()=>unavailable('Не удалось показать макет')});
   player.season(prefs.winter==='yes');
   key('macro').querySelector('span').textContent=player.detailName();
   update();moving(false);
   status.hidden=true;d.dataset.ready='yes';canvas.focus({preventScroll:true});
 }
 d.addEventListener('cancel',e=>{e.preventDefault();close();});
 d.onclick=e=>{
   const button=e.target.closest('button');
   if(!button)return;
   const cmd=button.dataset.vol;
   if(cmd==='exit')return close();
   if(cmd==='exercise')return close(true);
   if(cmd==='season'){
     prefs.winter=prefs.winter==='yes'?'no':'yes';settings();update();
     try{player?.season(prefs.winter==='yes');}catch{unavailable('Не удалось сменить сезон');}
   }
   if(cmd==='motion'){prefs.still=prefs.still==='yes'?'no':'yes';settings();update();}
   if(!player)return;
   if(cmd==='light'){
     const on=key('light').getAttribute('aria-pressed')!=='true';
     key('light').setAttribute('aria-pressed',String(on));player.light(on);
     tip.textContent=on?(navigator.maxTouchPoints?'Поверните нужную деталь к центру луча':'Наведите луч на деталь. Для перемещения макета удерживайте Shift'):hint;
   }else if(cmd==='macro')player.focus(3);
   else if(cmd==='lesson-view')player.focus(4);
   else if(button.hasAttribute('data-point')){
     select(+button.dataset.point);player.focus(selected);
   }else if(cmd==='rotate')player.turn();
   else if(cmd==='home')player.focus(-1);
   else if(cmd==='closer'||cmd==='farther')player.scale(cmd==='closer'?.76:1.32);
 };
 media.addEventListener?.('change',update);window.addEventListener('pagehide',leave);
 update();start().catch(e=>{if(!closed){console.error('3D',e.message);unavailable('Не удалось загрузить макет');}});
 return ()=>close(false,true);
}
