// Диалог открывается только по явной команде. Движок и одна выбранная модель загружаются отдельно.
const names={
 entry:['Турникеты','Переход','Место сбора'],
 office:['Пересечение','Ограждение','Пост упаковки'],
 workshop:['Контур ячейки','Калитка','Робот'],
 locker:['Перчатки','Очки и наушники','Каска']
};
const imports={
 entry:()=>import('./volume-entry.js?v=13'),office:()=>import('./volume-office.js?v=7'),
 workshop:()=>import('./volume-workshop.js?v=6'),locker:()=>import('./volume-locker.js?v=6')
};
const detailCameras={office:'Водитель',workshop:'Камера захвата',entry:'Привод',locker:'Макросъёмка'};
const shows={entry:'Шлагбаум',office:'Погрузка',workshop:'Цикл робота',locker:'Показ СИЗ'};
const symbols={
 prevDetail:'M15 5l-7 7 7 7',nextDetail:'M9 5l7 7-7 7',
 portrait:'M4 8V4h4m8 0h4v4M4 16v4h4m8 0h4v-4M9 10a3 3 0 1 1 6 0 3 3 0 1 1-6 0ZM7 17c1-4 9-4 10 0',
 shot:'M3 6h4l2-3h6l2 3h4v14H3ZM8 13a4 4 0 1 1 8 0 4 4 0 1 1-8 0',
 back:'M20 12H4M11 5l-7 7 7 7',play:'M7 4v16l13-8Z',pause:'M8 5v14m8-14v14',
 prior:'M18 5 8 12l10 7V5ZM5 5v14',next:'M6 5l10 7-10 7V5Zm13 0v14',
 follow:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z',
 again:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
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
   link.rel='stylesheet';link.href=new URL('./volume.css?v=12',import.meta.url);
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
  <div class="vol-bar">${id==='entry'?'<button type="button" data-vol="film" aria-label="Смена на КПП. Смотреть видео без 3D" title="Смотреть видео без 3D">Видео</button>':''}${b('season','Зимнее оформление')}${b('motion','Приостановить анимацию')}${b('exit','Закрыть 3D-макет')}</div>
 </div>
 <div class="vol-space">
   <div class="vol-start">${id==='entry'?`
     <button type="button" data-vol="shift" title="Охранник, сотрудник с пропуском и автомобиль · 18 секунд">${svg('play')}Смена на КПП</button>
     <label class="vol-lens" hidden>${svg('shot')}<select aria-label="Камера смены на КПП">
       <option value="story">По сюжету</option>
       <optgroup label="От первого лица">
         <option value="walk">Глазами сотрудника</option>
         <option value="eyes">Глазами охранника</option>
         <option value="drive">Глазами водителя</option>
       </optgroup>
       <optgroup label="Зеркала автомобиля">
         <option value="rear">Салонное зеркало</option>
         <option value="left">Левое зеркало</option>
         <option value="right">Правое зеркало</option>
       </optgroup>
       <option value="guard">Охранник</option>
       <option value="person">Сотрудник</option><option value="pass">Пропуск</option>
       <option value="car">Автомобиль</option><option value="axle">Подвеска</option>
       <option value="wide">Вся площадка</option>
       <optgroup label="Крупные планы">
         <option value="booth">Внутри КПП</option><option value="monitor">Монитор</option>
         <option value="arrival">У проходной</option><option value="officer">За стеклом</option>
         <option value="driver">Водитель</option><option value="cab">В салоне</option>
       </optgroup>
       <optgroup label="Камеры монитора">
         <option value="cam1">01 · Турникет</option><option value="cam2">02 · Въезд</option>
         <option value="cam3">03 · Переход</option><option value="cam4">04 · Проходная</option>
       </optgroup>
       <optgroup label="Детали · с паузой">
         <option value="badge" data-time="4.85">Карта в руке</option>
         <option value="switch" data-time="10.32">Кнопка</option>
         <option value="grip" data-time="9.7">Хват руля</option>
       </optgroup>
     </select></label>
     <select class="vol-rate" aria-label="Скорость показа смены" title="Скорость показа" hidden>
       <option value="1" aria-label="Обычная скорость">1×</option>
       <option value="0.5" aria-label="Вдвое медленнее">½×</option>
       <option value="0.25" aria-label="Вчетверо медленнее">¼×</option>
     </select>`:''}
   <button type="button" data-vol="show" hidden>${svg("play")}${shows[id]}</button>
   <button type="button" data-vol="shot" aria-pressed="false" hidden>${svg('shot')}${detailCameras[id]}</button>
   <button type="button" data-vol="portrait" aria-pressed="false" hidden>${svg('portrait')}Портрет</button>
   ${id==='entry'?b('prevDetail','Предыдущая деталь'):''}
   <button type="button" class="vol-macro" data-vol="macro" aria-pressed="false">${svg('macro')}<span>Детали</span></button>${id==='entry'?b('nextDetail','Следующая деталь'):''}</div>
   <canvas tabindex="0" aria-label="Интерактивная модель. Стрелки вращают, с Shift сдвигают, плюс и минус меняют масштаб. Home возвращает общий вид." aria-describedby="vol-tip"></canvas>
   ${id==='entry'?'<span class="vol-camera-tip" hidden></span>':''}
   <div class="vol-center" role="status"><b>Собираем макет…</b><span>Готовим освещение и материалы</span></div>
   <div class="vol-tools">${b('closer','Приблизить')}${b('farther','Отдалить')}${b('home','Общий вид')}${b('light','Фонарь')}${b('rotate','Вращать автоматически')}</div>
   <p id="vol-tip">Вращайте мышью · Колесо меняет масштаб · Двойной щелчок приближает деталь</p>
 </div>
 <div class="vol-bottom">
   <div class="vol-points" role="group" aria-label="Ракурсы макета">${names[id].map((s,i)=>`<button type="button" data-point="${i}" aria-pressed="false"><span>${i+1}</span>${s}</button>`).join('')}</div>
   <div class="vol-links">${lessonView?'':'<a data-vol="patrol" href="#patrol">'+icon("panorama")+'Инспекция</a><a data-vol="incident" href="#incident">'+icon("find")+'Расследование</a>'}<button type="button" data-vol="exercise">${lessonView?'К уроку':'К заданию'}${icon('next')}</button></div>
 </div>
 <div class="vol-sequence" role="group" aria-label="Демонстрация движения" hidden>
   <div class="vol-chapter" aria-live="polite" aria-atomic="true"></div>
   <div class="vol-scrub">
     ${b('prior','Предыдущий этап')}${b('play','Приостановить показ')}${b('next','Следующий этап')}
     <input type="range" min="0" max="1" step="0.01" value="0" aria-label="Положение в демонстрации">
     <span class="vol-time"></span>
     ${b('follow','Вернуть камеру показа')}
   </div>
 </div>`;
 root.append(d);
 const canvas=$('canvas'),status=$('.vol-center'),points=[...d.querySelectorAll('[data-point]')];
 if(navigator.maxTouchPoints>0)$('#vol-tip').textContent='Одним пальцем вращайте, двумя меняйте масштаб и положение';
 let closed=false,player,selected=-1,shown=false;
 let detail=0;
 function refreshDetails(){
   if(id!=='entry'||!player)return;
   const control=key('macro'),open=selected===3;
   d.classList.toggle('viewing-detail',open);
   if(!demo){
     const room=open&&player.detailRoom();
     show.innerHTML=svg('play')+(room?'В эфир':shows[id]);
     show.title=room?'Запустить смену на КПП в этом ракурсе':'Показать работу шлагбаума';
   }
   control.querySelector('span').textContent=open?player.detailName():'Камера КПП';
   control.dataset.pos=open?(detail+1)+' / '+player.macroCount():String(player.macroCount());
   control.title=open?'Вернуться к общему виду':'Открыть крупные планы КПП';
   control.setAttribute('aria-label',open?player.detailName()+', '+(detail+1)+' из '+player.macroCount()+'. Вернуться к общему виду':'Открыть крупные планы КПП, начиная с камеры');
   control.querySelector('span').setAttribute('aria-live','polite');
 }
 const show=key('show'),sequence=$('.vol-sequence'),range=sequence.querySelector('input');
 const chapter=$('.vol-chapter'),timecode=$('.vol-time'),toggle=key('play'),lock=key('follow');
 let demo=false,running=false,stage=-1,tenth=-1;
 const seconds=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 function onCycle(t,run,tracking,closeup=false,portrait=false){
   const active=t>=0;
   const view=key('shot'),face=key('portrait');
   if(face.getAttribute('aria-pressed')!==String(portrait))face.setAttribute('aria-pressed',String(portrait));
   if(view.getAttribute('aria-pressed')!==String(closeup))view.setAttribute('aria-pressed',String(closeup));
   if(demo!==active){
     demo=active;
     d.classList.toggle('showing',demo);
     sequence.hidden=!demo;
     const shift=demo&&!!player?.cycleInfo().shift;
     d.classList.toggle('showing-shift',shift);
     if(id==='entry'){
       const lens=$('.vol-lens');lens.hidden=!shift;
       $('.vol-camera-tip').hidden=true;canvas.removeAttribute('aria-description');
       lens.querySelector('select').value='story';
       const rate=$('.vol-rate');rate.hidden=!shift;rate.value='1';
     }
     range.max=String(player?.cycleInfo()?.duration||1);
     face.hidden=!demo||!player?.cycleInfo().driverPortrait;
     view.hidden=!demo||!player?.cycleInfo().driverView;
     show.innerHTML=demo?svg('back')+'К осмотру':svg('play')+shows[id];
     show.removeAttribute('title');
     $('#volume-title').textContent=shift?'Смена на КПП':demo?'Демонстрация · '+shows[id]:title;
     stage=tenth=-1;
   }
   if(running!==run)chapter.setAttribute('aria-live',run?'off':'polite');
   running=run;
   if(!active)return;
   const {duration,stages}=player.cycleInfo();
   const action=run?'pause':t>=duration?'again':'play';
   if(toggle.dataset.state!==action){
     toggle.dataset.state=action;toggle.innerHTML=svg(action);
     toggle.setAttribute('aria-label',toggle.title=run?'Приостановить показ':t>=duration?'Повторить показ':'Продолжить показ');
   }
   if(lock.getAttribute('aria-pressed')!==String(tracking))lock.setAttribute('aria-pressed',String(tracking));
   let index=0;
   while(index+1<stages.length&&stages[index+1][0]<=t)index++;
   if(stage!==index){
     stage=index;
     chapter.textContent=(index+1)+' / '+stages.length+'  ·  '+stages[index][1];
   }
   if(!run||tenth!==Math.floor(10*t)){
     tenth=Math.floor(10*t);
     range.value=String(t);
     range.setAttribute('aria-valuetext',seconds(t)+' из '+seconds(duration)+'. '+stages[stage][1]);
     const stamp=seconds(t)+' / '+seconds(duration);
     if(timecode.textContent!==stamp)timecode.textContent=stamp;
   }
 }
 range.oninput=()=>player?.seek(range.valueAsNumber);
 function playback(){
   if(running)player.pause();else player.play();
 }
 canvas.addEventListener('keydown',e=>{
   if(demo&&e.code==='Space'){e.preventDefault();if(!e.repeat)playback();}
 });
 const tip=$('#vol-tip'),hint=tip.textContent;
 key('light').setAttribute('aria-pressed','false');
 if(lessonView){
   const q=document.createElement('button');q.type='button';q.dataset.vol='lesson-view';
   q.textContent='Ракурс урока';$('.vol-points').prepend(q);d.classList.add('from-lesson');
 }
 let activePref=media.matches;
 const update=()=>{
   key('season').setAttribute('aria-pressed',String(prefs.winter==='yes'));
   const paused=prefs.still==='yes'||media.matches;
   key('motion').hidden=media.matches||lite;
   key('motion').innerHTML=svg(paused?'resume':'motion');
   key('motion').setAttribute('aria-label',key('motion').title=paused?'Включить анимацию':'Приостановить анимацию');
   key('rotate').hidden=paused||lite;
   if(media.matches&&running&&activePref!==media.matches)player?.pause();
   activePref=media.matches;
   player?.motion(!paused&&!lite&&!film);
 };
 function select(n){selected=n;refreshDetails();key('macro').setAttribute('aria-pressed',String(n===3));key('lesson-view')?.setAttribute('aria-pressed',String(n===4));points.forEach((p,i)=>p.setAttribute('aria-pressed',String(i===n)));}
 function moving(on){key('rotate').setAttribute('aria-pressed',String(on));key('rotate').setAttribute('aria-label',key('rotate').title=on?'Остановить вращение':'Вращать автоматически');}
 let film;
 function endFilm(){
   if(!film)return;
   film.pause();film.removeAttribute('src');film.load();film=null;
   $('.vol-cinema').remove();d.classList.remove('in-cinema');update();
   if(!closed)key('film').focus({preventScroll:true});
 }
 function playFilm(){
   if(film||id!=='entry'||d.dataset.ready==='loading')return;
   if(running)player.pause();
   player?.motion(false);
   const screen=document.createElement('div');screen.className='vol-cinema';
   screen.innerHTML='<video controls muted playsinline aria-label="Смена на КПП, 18 секунд, без звука" aria-describedby="vol-script"></video><p id="vol-script" role="status">Работник прикладывает пропуск и проходит через створку. Водитель ждёт, пока охранник поднимет шлагбаум, проезжает и останавливается перед переходом.</p><button type="button" data-vol="endfilm">Вернуться</button>';
   $('.vol-space').append(screen);d.classList.add('in-cinema');
   const clip=film=screen.querySelector('video');
   clip.src=new URL('./art/shift-entry'+(prefs.winter==='yes'?'-w':'')+'.mp4?v=9',import.meta.url);
   clip.addEventListener('error',()=>{
     if(film===clip)screen.querySelector('p').textContent='Видео не загрузилось. Проверьте соединение и откройте его снова.';
   });
   clip.play().catch(()=>{ /* Встроенная кнопка запуска остаётся доступной. */ });
   key('endfilm').focus({preventScroll:true});
 }
 function close(task=false,silent=false){
   if(closed)return;
   closed=true;endFilm();
   media.removeEventListener?.('change',update);
   window.removeEventListener('pagehide',leave);
   if(d.open)d.close();
   d.remove();player?.dispose();player=null;
   if(silent)return;
   if(['#3d','#portrait','#shift'].includes(location.hash))history.replaceState(null,'','#home');
   mount(root);
   if(task)exercise(selected>=0&&selected<3?selected:0);
   else source.focus({preventScroll:true});
 }
 function leave(){close();}
 let loadingShift=false,retryShift=false;
 if(id==='entry')$('.vol-rate').onchange=e=>player?.speed(Number(e.currentTarget.value));
 function onMonitor(name){
   $('.vol-lens select').value=name;
   player?.chooseView(name);
   const monitor=name==='monitor',single=/^cam[1-4]$/.test(name);
   const tip=monitor?'Нажмите на изображение камеры, чтобы увеличить его':single?'Нажмите на экран монитора, чтобы вернуть все камеры':'';
   const guide=$('.vol-camera-tip');
   guide.hidden=!tip;
   guide.textContent=monitor?'Нажмите на камеру, чтобы увеличить':single?'Нажмите ещё раз для возврата к четырём камерам':'';
   if(['rear','left','right'].includes(name)){
     guide.hidden=false;
     guide.textContent='Потяните, чтобы изменить угол обзора';
     canvas.setAttribute('aria-description','Сместите точку обзора перетаскиванием или стрелками. Плюс и минус меняют приближение, Home возвращает исходный вид.');
   }else if(['eyes','walk','drive'].includes(name))canvas.setAttribute('aria-description','Вид от первого лица. Стрелки поворачивают взгляд, плюс и минус меняют приближение. Home возвращает исходный ракурс.');
   else if(tip)canvas.setAttribute('aria-description',tip+'. Выбор доступен в списке камер.');
   else canvas.removeAttribute('aria-description');
 }
 if(id==='entry')$('.vol-lens select').onchange=e=>{
   const lens=e.currentTarget,at=lens.selectedOptions[0]?.dataset.time;
   if(at!=null)player?.seek(Number(at));
   onMonitor(lens.value);
 };
 async function launchShift(link=false,room){
   if(!player||loadingShift||demo||id!=='entry')return;
   loadingShift=true;
   const control=room?show:key('shift'),label=control.innerHTML;
   control.setAttribute('aria-busy','true');control.textContent='Загрузка…';
   try{
     const mod=await (retryShift?import('./entry-shift.js?v=9&retry'):import('./entry-shift.js?v=9'));
     if(closed||!player||demo||film)return;
     // Не показываем временную текстуру первым кадром. Медленная сеть не блокирует сцену.
     let delay;
     try{
       await Promise.race([mod.prepareFaces(lite),new Promise(resolve=>{delay=setTimeout(resolve,1250);})]);
     }finally{clearTimeout(delay);}
     if(closed||!player||demo||film)return;
     // При открытии ссылки учитываем системный и ручной запрет автовоспроизведения.
     player.startShift(mod.buildShift,!link||(!media.matches&&prefs.still!=='yes'));
     if(room)onMonitor(room==='room'?'booth':'monitor');
     else if(link){
       const name=new URLSearchParams(location.search).get('view');
       if(['monitor','eyes','walk','drive','rear','left','right','officer','booth','arrival','cab'].includes(name))onMonitor(name);
     }
     toggle.focus({preventScroll:true});
   }catch{
     if(!closed&&player&&!demo){
       retryShift=true;
       tip.textContent='Сцена не загрузилась. Проверьте соединение и нажмите «Смена на КПП» ещё раз.';
       tip.setAttribute('role','status');
     }
   }finally{
     loadingShift=false;control.removeAttribute('aria-busy');if(!room||!demo)control.innerHTML=label;
   }
 }
 function unavailable(message){
   if(closed)return;
   if(demo)onCycle(-1,false,false);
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
   try{[engine,subject]=await Promise.all([import('./volume-engine.js?v=16'),imports[id]()]);}
   catch{
     gl.getExtension('WEBGL_lose_context')?.loseContext();
     unavailable('Модель не загрузилась. Проверьте соединение');return;
   }
   if(closed||d.dataset.ready==='error'){gl.getExtension('WEBGL_lose_context')?.loseContext();return;}
   player=engine.create({id,canvas,gl,lite,build:subject.build,select,moving,lessonView,onCycle,onMonitor,fail:()=>unavailable('Не удалось показать макет')});
   player.season(prefs.winter==='yes');
   key('macro').querySelector('span').textContent=player.detailName();refreshDetails();
   const c=player.cycleInfo();
   if(c){range.max=String(c.duration);show.hidden=false;}
   update();moving(false);
   status.hidden=true;d.dataset.ready='yes';canvas.focus({preventScroll:true});
   // Ссылка на крупный план не запускает движение без нажатия «Продолжить».
   if(location.hash==='#shift'&&id==='entry')launchShift(true);
   if(location.hash==='#portrait'&&c?.driverPortrait){
     player.play();player.changeCamera(true);player.seek(.15);
     toggle.focus({preventScroll:true});
   }
 }
 d.addEventListener('cancel',e=>{e.preventDefault();if(film)endFilm();else close();});
 d.onclick=e=>{
   const button=e.target.closest('button');
   if(!button)return;
   const cmd=button.dataset.vol;
   if(cmd==='exit')return close();
   if(cmd==='film')return playFilm();
   if(cmd==='endfilm')return endFilm();
   if(cmd==='exercise')return close(true);
   if(cmd==='season'){
     prefs.winter=prefs.winter==='yes'?'no':'yes';settings();update();
     try{player?.season(prefs.winter==='yes');refreshDetails();}catch{unavailable('Не удалось сменить сезон');}
   }
   if(cmd==='motion'){prefs.still=prefs.still==='yes'?'no':'yes';settings();update();}
   if(!player)return;
   if(cmd==='shift')return launchShift();
   if(cmd==='show'){
     if(id==='entry'&&!demo&&selected===3&&player.detailRoom())return launchShift(false,player.detailRoom());
     const fromShift=d.classList.contains('showing-shift');
     if(demo)player.leaveCycle();else player.play();
     if(demo)toggle.focus({preventScroll:true});else (fromShift&&selected!==3?key('shift'):show).focus({preventScroll:true});
   }else if(cmd==='shot'||cmd==='portrait')player.changeCamera(cmd==='portrait');
   else if(cmd==='play')playback();
   else if(cmd==='follow')player.follow();
   else if(cmd==='prior'||cmd==='next'){
     const c=player.cycleInfo();
     const index=cmd==='next'?stage+1:Math.max(0,stage-1);
     player.seek(c.stages[index]?.[0]??c.duration);
   }else if(cmd==='light'){
     const on=key('light').getAttribute('aria-pressed')!=='true';
     key('light').setAttribute('aria-pressed',String(on));player.light(on);
     tip.textContent=on?(navigator.maxTouchPoints?'Поверните нужную деталь к центру луча':'Наведите луч на деталь. Для перемещения макета удерживайте Shift'):hint;
   }else if(cmd==='prevDetail'||cmd==='nextDetail'){
     detail=player.macroStep(cmd==='prevDetail'?-1:1);refreshDetails();
   }else if(cmd==='macro'){
     if(id!=='entry')player.focus(3);
     else if(selected===3)player.focus(-1);
     else {detail=player.macroStep(-detail);refreshDetails();}
   }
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
