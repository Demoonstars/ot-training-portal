// Короткие сцены показывают возможное развитие ситуации на учебном участке.
// Видеозагрузка начинается только после явного выбора пользователя.
const scripts={
 entry:[
   ['Обычный переход закрыт. Двое подходят к ограждению.','Стрела поднимается перед грузовиком.','Пешеходы поворачивают к проезду.','Грузовик и оба пешехода остановились. Контакта нет.'],
   ['Переход закрыт на ремонт. У ворот поставили ограждение, шлагбаум опускается.','У турникетов дежурный показывает новичку проверенный обход до цеха.']
 ],
 office:[
   ['Путь упаковщика упирается в ограждение.','Штабель заслоняет человека от водителя.','Упаковщик выходит из-за коробок. Погрузчик тормозит.','Водитель остановился, но к тому же месту идёт второй работник.'],
   ['Погрузчики стоят. Штабель убрали, старый переход перекрыли.','Мастер проверяет пешеходный путь за ограждением, не выходя в проезд.']
 ],
 workshop:[
   ['Калитка закрыта. По виду створок нельзя судить об исправности защиты.','В журнале диагностики видны перебои сигнала.','Ограничения не указали в сменной записи.','На панели всё ещё сообщение о неисправности.'],
   ['Доступ ограничен. Пуск исключают по процедуре предприятия. Одной таблички для этого недостаточно.','В сменной записи указали неисправность и запрет. Восстановление защиты ещё не подтверждено.']
 ],
 locker:[
   ['На учебном манекене проверяют посадку очков с наушниками.','Дужка приподнимает мягкое кольцо у виска.','На уплотнении виден отдельный надрыв.','У исправной пары той же модели с этими очками тоже есть зазор.'],
   ['В тихой зоне примеряют другое сочетание очков и наушников.','Кольцо прилегает без видимого зазора. Такая примерка не измеряет защиту от шума.']
 ]
};
export function film({id,solved,prefs,signal,icon}){
 const dialog=document.createElement('dialog');
 dialog.className='pt-film';dialog.setAttribute('aria-labelledby','pt-film-title');
 dialog.innerHTML=`<div><h2 id="pt-film-title">${{entry:'Проходная',office:'Склад',workshop:'Цех',locker:'СИЗ'}[id]} · ${solved?'До и после':'Событие'}</h2><button type="button" aria-label="Закрыть показ">×</button></div>
   <div class="pt-frame"></div><p></p><div class="pt-film-menu">
   <button type="button">Событие · 16 с</button>${solved?'<button type="button">Изменения · 8 с</button>':''}</div>
   <small>${icon('find')}Время условно. Пример относится ко всему участку.</small>`;
 document.body.append(dialog);
 const [close,...tabs]=dialog.querySelectorAll('button'),holder=dialog.querySelector('.pt-frame');
 const note=dialog.querySelector('p'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const local=new AbortController();
 let video,active=-1;
 function clear(){
   if(video){video.pause();video.removeAttribute('src');video.load();video.remove();video=null;}
 }
 function pause(){video?.pause();}
 function finish(){
   if(local.signal.aborted)return;
   local.abort();signal.removeEventListener('abort',finish);clear();dialog.close();dialog.remove();
 }
 function show(i){
   if(active===i)return;
   active=i;clear();
   const script=scripts[id][i],v=video=document.createElement('video');
   tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   const update=()=>{
     if(video!==v||v.error)return;
     const n=Math.min(script.length-1,Math.floor(v.currentTime/4));
     note.textContent=script[n];note.dataset.index=n;
   };
   v.controls=true;v.muted=true;v.playsInline=true;v.preload='metadata';
   v.setAttribute('aria-label',i?'Участок после мер защиты':'Исходное событие');
   for(const name of ['timeupdate','seeked','ended'])v.addEventListener(name,update);
   v.addEventListener('error',()=>{
     if(video===v)note.textContent='Видео не загрузилось. '+script.join(' ');
   });
   v.src=new URL('./art/'+(i?'patrol-':'replay-')+id+(prefs.winter==='yes'?'-w':'')+'.mp4',import.meta.url);
   holder.append(v);update();
   if(!reduce.matches&&prefs.still!=='yes'&&!document.hidden)v.play().catch(()=>{});
 }
 signal.addEventListener('abort',finish,{once:true});
 close.onclick=finish;dialog.onclose=finish;
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});
 tabs.forEach((b,i)=>b.onclick=()=>show(i));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},{signal:local.signal});
 window.addEventListener('pagehide',pause,{signal:local.signal});
 reduce.addEventListener('change',pause,{signal:local.signal});
 dialog.showModal();show(solved?1:0);
}
