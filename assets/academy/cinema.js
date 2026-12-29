'use strict';
// Подробный осмотр композиций. Для приближения используются прокрутка и исходный размер сцены.
globalThis.academyCinema=({root,prefs,settings,btn,icon,esc,picture,still,catalog,href,current,mount})=>{
 const d=document.createElement('dialog');
 const names=['У проходной','Территория завода','За ограждением','Перед сменой','Система оповещения','Путь к выходу','Город в эфире','Внутри здания','Аптечка','Чистое бельё','Две каски','Рабочий разговор'];
 let index=Math.max(0,catalog.indexOf(current)),detail=false,drag,move,timer,showing=false,remaining=0;
 const opener=root.querySelector('[data-do=cinema]'),media=matchMedia('(prefers-reduced-motion: reduce)');
 const select=s=>d.querySelector(s);
 const key=(id,label,pic)=>btn(id,icon(pic),'glass','title="'+label+'" aria-label="'+label+'"');
 d.className='cinema';d.setAttribute('aria-labelledby','view-title');
 d.innerHTML=`<div class="film-head">
   <h2 id="view-title">Панорамы курсов</h2>
   <div class="film-options">${key('season','Зимнее оформление','snow')}${still()}
   ${btn('zoom','<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/><path class="plus" d="M10 7v6"/></svg>','glass','aria-pressed="false" aria-label="Рассмотреть детали" title="Рассмотреть детали"')}
   ${btn('exit','<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>','glass','title="Закрыть" aria-label="Закрыть панорамы" autofocus')}</div></div>
   <div class="film-window"><div class="viewport" tabindex="0" role="group" aria-label="Панорама. При увеличении перемещайтесь по изображению стрелками"></div></div>
   <p class="film-status" role="status"></p>
   <div class="film-controls">
    ${key('before','Предыдущая панорама','back')}
    <div class="film-caption" aria-live="polite" aria-atomic="true"></div>
    ${key('after','Следующая панорама','next')}
    ${btn('tour',icon('play')+'Автопоказ','glass reel','aria-pressed="false"')}
    <a class="btn primary"></a>
   </div>`;
 root.append(d);
 const box=select('.viewport'),zoom=select('[data-do=zoom]'),season=select('[data-do=season]'),status=select('.film-status');
 const reel=select('.reel'),caption=select('.film-caption');
 function schedule(){
   clearTimeout(timer);
   if(document.hidden||!d.open||!showing)return;
   const img=select('.artwork');
   if(img.hidden){play(false);return;}
   if(!img.complete)return;
   timer=setTimeout(()=>{
     if(!d.open||!showing||document.hidden)return;
     if(--remaining>0)step(1);
     else play(false);
   },8000);
 }
 function play(on){
   reel.hidden=media.matches||document.documentElement.classList.contains('lite')||prefs.still==='yes';
   showing=on&&!reel.hidden&&prefs.still!=='yes';
   remaining=showing?catalog.length:0;
   reel.setAttribute('aria-pressed',String(showing));
   reel.innerHTML=showing?icon('pause')+'Остановить':icon('play')+'Автопоказ';
   caption.setAttribute('aria-live',showing?'off':'polite');
   schedule();
 }
 function stop(){play(false);}
 function dissolve(){
   select('.film-veil')?.remove();
   if(reel.hidden||!select('.artwork')?.naturalWidth||!box.clientWidth)return;
   const veil=document.createElement('canvas'),layer=select('.weather'),photo=select('.artwork');
   const ctx=veil.getContext('2d');if(!ctx)return;
   const w=veil.width=Math.min(1450,box.clientWidth),h=veil.height=Math.round(w*box.clientHeight/box.clientWidth);
   const scale=w/box.clientWidth,ratio=photo.naturalWidth/photo.naturalHeight;
   const W=layer.clientWidth*scale,H=layer.clientHeight*scale;
   const dw=Math.max(W,H*ratio),dh=Math.max(H,W/ratio);
   ctx.translate(-box.scrollLeft*scale,-box.scrollTop*scale);
   ctx.drawImage(photo,(W-dw)*.72,(H-dh)*.5,dw,dh);
   ctx.drawImage(layer,0,0,W,H);
   veil.className='film-veil';veil.setAttribute('aria-hidden','true');
   box.after(veil);
 }
 async function reveal(e){
   const img=e.target,url=img.currentSrc;
   try{await img.decode?.();}catch{return;}
   if(!d.open||img!==select('.artwork')||img.currentSrc!==url)return;
   const veil=select('.film-veil');
   if(veil){
     if(!reel.hidden&&veil.animate)veil.animate([{opacity:1},{opacity:0}],{duration:showing?680:240,easing:'ease-in-out',fill:'forwards'}).finished.then(()=>veil.remove(),()=>veil.remove());
     else veil.remove();
   }
   describe();schedule();
 }
 const updateSeason=()=>season.setAttribute('aria-pressed',String(prefs.winter==='yes'));
 const center=()=>{
   if(!d.open)return;
   box.scrollLeft=Math.round(.795*(box.scrollWidth-box.clientWidth));box.scrollTop=Math.round((box.scrollHeight-box.clientHeight)/2);
 };
 function describe(){
   const img=select('.artwork');
   status.textContent=img?.hidden?'Изображение недоступно. Проверьте подключение и откройте панораму снова.':box.scrollWidth>box.clientWidth+1?'Перемещайте панораму пальцем, мышью или стрелками.':'';
 }
 function layout(){
   cancelAnimationFrame(move);move=requestAnimationFrame(()=>{center();describe();});
 }
 function display(){
   drag=null;dissolve();
   const course=catalog[index],here=current?.id===course.id;
   const title=names[index]||course.title;
   d.className='cinema '+course.scene;
   box.innerHTML=`<div class="film-stage">${picture(course)}<canvas class="weather" aria-hidden="true"></canvas></div>`;
   box.setAttribute('aria-label',title+'. В режиме приближения перемещайтесь по изображению стрелками.');
   const art=select('.artwork');
   art.sizes='(max-width:760px) max(100vw, 100vh), min(98vw, 1600px)';
   art.addEventListener('load',reveal);art.addEventListener('error',()=>requestAnimationFrame(()=>{
     if(art.hidden&&art.isConnected){select('.film-veil')?.remove();stop();describe();}
   }));
   select('.film-caption').innerHTML=`<b>${esc(title)}</b><span>${index+1} из ${catalog.length} · ${esc(course.title)}</span>`;
   const a=select('a');a.textContent=here?'Вернуться к курсу':'Открыть курс';a.href=here?'#home':href(course);
   a.onclick=here?e=>{e.preventDefault();d.close();}:null;
   updateSeason();mount(root);layout();
 }
 function step(delta){index=(index+catalog.length+delta)%catalog.length;display();}
 d.addEventListener('click',e=>{
   const action=e.target.closest('button')?.dataset.do;
   if(action&&action!=='tour')stop();
   switch(action){
     case 'tour':play(!showing);break;
     case 'exit':d.close();break;
     case 'before':step(-1);break;
     case 'after':step(1);break;
     case 'zoom':detail=!detail;box.classList.toggle('zoomed',detail);zoom.setAttribute('aria-pressed',String(detail));layout();break;
     case 'season':dissolve();prefs.winter=prefs.winter==='yes'?'no':'yes';updateSeason();settings();break;
   }
 });
 d.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.target===box&&box.scrollWidth>box.clientWidth+1)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();stop();step(e.key==='ArrowRight'?1:-1);}
 });
 box.onpointerdown=e=>{
   if(showing)stop();
   if(e.pointerType!=='mouse'||e.button!==0)return;
   box.setPointerCapture(e.pointerId);drag=[e.clientX+box.scrollLeft,e.clientY+box.scrollTop];
 };
 box.onpointermove=e=>{if(drag){box.scrollLeft=drag[0]-e.clientX;box.scrollTop=drag[1]-e.clientY;}};
 box.onpointercancel=box.onlostpointercapture=()=>{drag=null;};
 const ro=window.ResizeObserver&&new ResizeObserver(layout);
 ro?.observe(box);
 function cleanup(){
   clearTimeout(timer);cancelAnimationFrame(move);ro?.disconnect();d.remove();
   document.removeEventListener('visibilitychange',schedule);
   media.removeEventListener?.('change',stop);
   if(root.isConnected){mount(root);if(opener?.isConnected)opener.focus({preventScroll:true});}
   window.removeEventListener('hashchange',cleanup);
 }
 window.addEventListener('hashchange',cleanup);
 d.addEventListener('close',cleanup,{once:true});
 document.addEventListener('visibilitychange',schedule);
 media.addEventListener?.('change',stop);
 d.showModal();display();stop();
};
