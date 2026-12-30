// Кадры и время условны. Показ не выставляет оценки и не открывает точки осмотра.
const cases={
 entry:[
   ['Переход','Двое выходят к переходу. Здесь ремонт, а на стенде ещё старый маршрут.'],
   ['Стрела','К воротам подъезжает грузовик. Шлагбаум поднимается для машины.'],
   ['Поворот','У ограждения коллеги сворачивают к краю проезда.'],
   ['Остановка','Оба остаются на тротуаре. Грузовик останавливается перед конусами.']
 ],
 office:[
   ['Разметка','Упаковщик с коробкой идёт по разметке. Впереди ограждение.'],
   ['Штабель','Он сворачивает к краю ограждения. За коробками водитель его не видит.'],
   ['Торможение','Упаковщик выходит из-за штабеля перед погрузчиком. Водитель тормозит.'],
   ['Второй риск','Контакта нет. Заметьте, откуда к этому же месту идёт второй работник.']
 ],
 workshop:[
   ['Калитка','13:48 · Робот неподвижен. Створка закрыта, петли и сетка выглядят целыми.'],
   ['Сигнал','13:52 · В журнале видны перебои сигнала датчика. Наладчики оформили заявку.'],
   ['Запись','13:57 · В сменной записи только «Робот остановлен». Строка ограничений пуста.'],
   ['Смена','14:02 · На пульте остаётся сообщение об отказе. Подтверждения ремонта нет.']
 ],
 locker:[
   ['Примерка','В тихой зоне к очкам добавляют наушники. Посмотрите на край чашки у виска.'],
   ['Зазор','Дужка приподнимает мягкое кольцо. Метка показывает щель у виска.'],
   ['Надрыв','Чашку отвели. В стороне от дужки на уплотнении виден отдельный надрыв.'],
   ['Замена','У исправной пары той же модели с этими очками снова остаётся щель.']
 ]
};
const modules={
 entry:()=>import('./replay-entry.js?v=1'),office:()=>import('./replay-office.js?v=1'),
 workshop:()=>import('./replay-workshop.js?v=1'),locker:()=>import('./replay-locker.js?v=1')
};
const symbols={
 play:'M7 4L20 12 7 20Z',pause:'M8 5V19M16 5V19',
 repeat:'M3 11a9 9 0 1 1 3 8M3 4v7h7',back:'M19 12H5M12 5l-7 7 7 7',
 camera:'M3 8h4l2-3h6l2 3h4v12H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
};
const svg=n=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="${n==='play'?'currentColor':'none'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${n==='pause'?4:2}" stroke="currentColor" aria-hidden="true"><path d="${symbols[n]}"/></svg>`;
export function showReplay({lab,id,player,winter,from=0,auto,leave,canPlay}){
 const rows=cases[id],stop=new AbortController();
 const listen=(el,event,handler)=>el.addEventListener(event,handler,{signal:stop.signal});
 const $=s=>lab.querySelector(s),panel=$('.rp-panel'),head=$('.rp-head'),scene=$('.ic-scene');
 const video=document.createElement('video');
 let at=from,rate=1,request=0,previous=0,chapter=-1,running=false,dead=false,ready=false,model=false;
 let lastLabel='',seconds=-1,lag=0,slow=false,failed=false;
 const button=(cmd,title,name='',attrs='')=>`<button type="button" data-rp="${cmd}" ${attrs}>${name?svg(name):''}${title}</button>`;
 lab.dataset.replay='pending';
 head.innerHTML=`<span role="status">Готовим показ…</span>${button('close','К делу','back')}`;
 panel.innerHTML=`<div class="rp-controls">
   ${button('play','', 'play','aria-label="Смотреть" disabled')}
   <input type="range" min="0" max="16" step="0.05" value="0" aria-label="Перемотка, секунды">
   <span class="rp-time">0:00 / 0:16</span>
   ${button('rate','1×','','aria-label="Замедлить вдвое"')}
 </div>
 <div class="rp-chapters" role="group" aria-label="Эпизоды. Открываются на паузе">${rows.map(([name],i)=>button('jump',`<span>0${i+1}</span>${name}`,'',`data-part="${i}"`)).join('')}</div>
 <p class="rp-caption" aria-live="polite" aria-atomic="true"></p>
 <div class="rp-base"><span></span>${button('camera','Ракурс','camera','hidden')}${button('return','К делу','back','hidden')}</div>`;
 const message=$('.rp-head span'),slider=$('.rp-controls input'),toggle=$('[data-rp=play]'),speed=$('[data-rp=rate]');
 const hint=$('.rp-base span'),chips=[...panel.querySelectorAll('[data-part]')];
 const clock=t=>'0:'+String(Math.floor(t)).padStart(2,'0');
 function sync(){
   const i=Math.min(3,Math.floor(at/4)),sec=Math.floor(at),ended=at>=16;
   if(i!==chapter){
     chapter=i;chips.forEach((b,j)=>{if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
     $('.rp-caption').textContent=rows[i][1];
   }
   if(seconds!==sec){
     seconds=sec;$('.rp-time').textContent=clock(at)+' / 0:16';
     slider.setAttribute('aria-valuetext',sec+' с из 16. '+rows[i][0]);
   }
   slider.value=at;
   const name=running?'pause':ended?'repeat':'play';
   if(name!==lastLabel){
     lastLabel=name;toggle.innerHTML=svg(name);
     const label=running?'Пауза':ended?'Смотреть сначала':'Смотреть';
     toggle.title=label;toggle.setAttribute('aria-label',label);
     lab.dataset.playing=String(running);
     $('[data-rp=return]').hidden=!ended;
     $('[data-rp=camera]').hidden=!model||running||ended;
     hint.textContent=ended?'Показ завершён':model&&!running?'На паузе макет можно вращать.':'Время условно · Без звука';
   }
 }
 function pause(){
   cancelAnimationFrame(request);request=previous=0;running=false;
   if(!model){
     if(!video.paused&&video.readyState>=1)at=Math.min(16,video.currentTime);
     video.pause();
   }
   sync();
 }
 function seek(t){
   pause();at=Math.max(0,Math.min(16,t));
   if(model){try{if(!player.reconstruct(at))throw Error('replay');}catch{fallback();return;}}
   else if(!failed&&video.readyState>=1)video.currentTime=at;
   sync();
 }
 function tick(now){
   request=0;
   if(dead||!running)return;
   if(!canPlay()){pause();return;}
   if(model){
     const dt=previous?now-previous:0;
     if(!previous||dt>=39){
       previous=now;
       lag=Math.max(0,lag+(dt>115?1:-.25));
       if(lag>4){slow=true;fallback(true);return;}
       at=Math.min(16,at+Math.min(dt,140)*rate/1000);
       try{if(!player.reconstruct(at))throw Error('replay');}catch{fallback(true);return;}
       if(at>=16){pause();return;}
       sync();
     }
   }else if(!previous||now-previous>64){
     previous=now;if(video.readyState>=1)at=Math.min(16,video.currentTime);sync();
   }
   request=requestAnimationFrame(tick);
 }
 function play(){
   if(!ready||running||dead||!canPlay())return;
   if(at>=16)seek(0);
   running=true;previous=0;sync();
   if(!model){
     video.playbackRate=rate;
     video.play().catch(e=>{
       if(dead||!running||e.name==='AbortError')return;
       pause();message.textContent='Нажмите «Смотреть» ещё раз';
     });
   }
   request=requestAnimationFrame(tick);
 }
 let pending=auto;
 function start(){
   ready=true;toggle.disabled=false;
   lastLabel='';sync();
   if(pending)play();
   pending=false;
 }
 function fallback(resume=false){
   if(dead)return;
   if(model){pause();try{player.reconstruct(-1);}catch{/* Потерян контекст. */}}
   model=false;ready=false;pending=resume;
   lab.dataset.replay='video';message.textContent='Загружаем видео…';
   toggle.disabled=true;lastLabel='';sync();
   video.muted=true;video.playsInline=true;video.preload='auto';
   video.setAttribute('aria-label','Учебная реконструкция. Описание под видео.');
   listen(video,'loadedmetadata',()=>{if(at)video.currentTime=at;});
   listen(video,'loadeddata',()=>{
     message.textContent=slow?'Видео · Лёгкий режим':'Реконструкция · Видео';
     if(!ready)start();
   });
   listen(video,'ended',()=>{at=16;pause();});
   listen(video,'pause',()=>{if(running&&video.paused&&!video.ended)pause();});
   listen(video,'error',()=>{
     failed=true;pause();ready=false;
     toggle.disabled=slider.disabled=speed.disabled=true;
     lab.dataset.replay='text';message.textContent='Видео недоступно';
     hint.textContent='Выберите эпизод для чтения. Чтобы повторить загрузку, откройте показ заново.';
   });
   video.src=new URL('./art/replay-'+id+(winter?'-w':'')+'.mp4',import.meta.url);
   scene.append(video);
   // На устройствах с экономией трафика загрузка может ждать явного нажатия.
   start();
 }
 function suspend(){pending=false;if(running)pause();}
 function close(){
   if(dead)return;
   dead=true;stop.abort();cancelAnimationFrame(request);
   if(model){try{player.reconstruct(-1);}catch{/* Уже закрыт. */}}
   if(video.isConnected){video.pause();video.removeAttribute('src');video.load();video.remove();}
   head.replaceChildren();panel.replaceChildren();
   delete lab.dataset.replay;delete lab.dataset.playing;
 }
 listen(head,'click',e=>{if(e.target.closest('[data-rp=close]'))leave();});
 listen(panel,'click',e=>{
   const b=e.target.closest('button[data-rp]');if(!b)return;
   const cmd=b.dataset.rp;
   if(cmd==='play'){pending=false;if(running)pause();else play();}
   if(cmd==='jump'){pending=false;seek(4*Number(b.dataset.part)+2.5);}
   if(cmd==='rate'){
     rate=rate===1?.5:1;video.playbackRate=rate;
     speed.textContent=rate===1?'1×':'0,5×';
     speed.setAttribute('aria-label',rate===1?'Замедлить вдвое':'Обычная скорость');
   }
   if(cmd==='camera')seek(at);
   if(cmd==='return')leave();
 });
 listen(slider,'input',()=>{pending=false;seek(slider.valueAsNumber);});
 listen(scene,'pointerdown',()=>{if(model)suspend();});
 listen(scene,'keydown',suspend);listen(scene,'wheel',suspend);
 listen(lab,'keydown',e=>{if(e.key==='Escape'){e.preventDefault();leave();}});
 listen(document,'visibilitychange',()=>{if(document.hidden)suspend();});
 listen(window,'pagehide',suspend);
 sync();
 $('.rp-head button').focus({preventScroll:true});
 $('.ic-visual').scrollIntoView({block:'nearest'});
 if(player){
   modules[id]().then(({buildReplay})=>{
     if(dead)return;
     player.prepareReplay(buildReplay);
     if(!player.reconstruct(at))throw Error('replay');
     lab.dataset.replay='model';model=true;
     message.textContent='Реконструкция · 3D';start();
   }).catch(()=>{if(!dead)fallback(pending);});
 }else fallback(auto);
 return {close,suspend,time:()=>at};
}
