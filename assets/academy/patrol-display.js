// На плане координаты совпадают с экспортом 960×600. При повороте камеры
// отметки скрываются, чтобы нельзя было приписать их соседнему предмету.
export function display({board,id,views,spots,prefs,lite,icon,esc,signal,locate,list,read}){
 const $=s=>board.querySelector(s),all=s=>[...board.querySelectorAll(s)];
 const listen=(target,type,fn,opts)=>target.addEventListener(type,fn,{...opts,signal});
 const button=(cmd,text,attrs='')=>`<button type="button" data-map="${cmd}" ${attrs}>${text}</button>`;
 const viewButton=(i,text)=>button('look',text,`data-view="${i}" aria-pressed="false"`);
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const light=!!lite||innerWidth<740||navigator.deviceMemory<=4||navigator.connection?.saveData;
 let winter=prefs.winter==='yes',visible=true,view=0,phase='scan',fixed=false,scale=0;
 let machine,model,observer,marks=[],token=0,drag,skipClick=false;
 const levels=[1,1.55,2.25,3.2];
 const allow=()=>visible&&!document.hidden&&!light&&!media.matches&&prefs.still!=='yes';
 board.innerHTML=`<div class="pt-top">
    <strong>${icon('panorama')}<span></span></strong>
    <div>${button('minus','−','aria-label="Отдалить"')}${button('plus','+','aria-label="Приблизить"')}
    ${button('model',icon('cube')+'3D','aria-pressed="false"')}</div>
   </div>
   <div class="pt-screen">
    <div class="pt-scroll">
     <div class="pt-stage">
       <img class="pt-image" draggable="false" alt="">
       <div class="pt-pins" aria-hidden="true"></div>
       <div class="pt-lens" hidden aria-hidden="true"><img draggable="false" alt=""></div>
     </div>
    </div>
    <div class="pt-compare" hidden>
      <img alt="" class="pt-c-before"><img alt="" class="pt-c-after">
      <b>До</b><b>После</b><i></i>
      <input type="range" min="0" max="100" step="1" value="44" aria-label="Доля исходной обстановки слева, в процентах">
    </div>
    <div class="pt-webgl" hidden></div>
    <span class="pt-missing" role="status" hidden></span>
    <i class="pt-frost" aria-hidden="true"></i>
    <span class="pt-aim" aria-hidden="true"></span>
    <div class="pt-chip"></div>
   </div>
   <div class="pt-angles" role="group" aria-label="Точки обзора">
    ${viewButton(0,'План')}${views.map((v,i)=>viewButton(i+1,esc(v.name))).join('')}
   </div>
   <div class="pt-details" role="group" aria-label="Объекты"></div>
   <div class="pt-under"><span role="status"></span>${button('back','К плану')+button('names','Список')+button('task','К заданию')}</div>`;
 const viewport=$('.pt-scroll'),stage=$('.pt-stage'),image=$('.pt-image'),lens=$('.pt-lens');
 const compare=$('.pt-compare'),bar=$('.pt-compare input'),area=$('.pt-webgl');
 const note=t=>$('.pt-under span').textContent=t;
 const modeButton=$('[data-map=model]');
 const path=i=>{
   const tail=winter?'w':'s';
   if(i===1||i===2)return `assets/academy/art/pov-${id}-${tail}-${i-1}.webp`;
   return `assets/academy/art/ic-${id}-${tail}${i===6?1:0}-${i>=3&&i<6?i-2:0}.webp`;
 };
 function markers(items){
   marks=items;
   const box=$('.pt-pins');box.replaceChildren();
   if(view!==0||phase!=='scan')return;
   marks.forEach(({i,x,y},index)=>{
     if(i>=3&&i<6)return;
     const pin=document.createElement('span');
     pin.textContent=index+1;pin.style.left=x/9.6+'%';pin.style.top=y/6+'%';box.append(pin);
   });
 }
 function magnify(event){
   if(light||phase!=='scan'||view!==0||model||event.pointerType!=='mouse'||scale>0||drag||image.hidden||!image.naturalWidth)return;
   const r=stage.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
   const glass=lens.firstElementChild;
   if(glass.src!==image.src)glass.src=image.src;
   lens.hidden=false;
   const half=lens.clientWidth/2,ratio=2.3;
   lens.style.transform=`translate(${x-half}px,${y-half}px)`;
   glass.style.width=ratio*r.width+'px';
   glass.style.transform=`translate(${half-x*ratio}px,${half-y*ratio}px)`;
 }
 function zoom(n){
   lens.hidden=true;
   const x=(viewport.scrollLeft+viewport.clientWidth/2)/(stage.clientWidth||1);
   const y=(viewport.scrollTop+viewport.clientHeight/2)/(stage.clientHeight||1);
   scale=Math.max(0,Math.min(levels.length-1,n));
   stage.style.width=levels[scale]*100+'%';
   board.dataset.zoom=scale;
   viewport.scrollLeft=x*stage.clientWidth-viewport.clientWidth/2;
   viewport.scrollTop=y*stage.clientHeight-viewport.clientHeight/2;
   $('[data-map=minus]').disabled=!model&&!scale;
   $('[data-map=plus]').disabled=!model&&scale===levels.length-1;
   if(view===6&&!model)$('[data-map=minus]').disabled=$('[data-map=plus]').disabled=true;
 }
 function divide(){
   compare.style.setProperty('--cut',bar.value+'%');
   bar.setAttribute('aria-valuetext','До изменений слева '+bar.value+' процентов');
 }
 // Снимки приходят независимо. Пока нет обоих, сравнивать обстановку нельзя.
 const pair=all('.pt-compare img'),notice=$('.pt-missing');
 const retries=new Map();
 function loadShot(img,src){
   const current=img.getAttribute('src')||'';
   // Браузер может запомнить битый WebP даже при ответе 200.
   if(current.split('?')[0]===src&&img.complete&&!img.naturalWidth){
     retries.set(src,(retries.get(src)||0)+1);
   }
   const url=retries.has(src)?src+'?retry='+retries.get(src):src;
   if(current!==url)img.src=url;
 }
 function syncShots(){
   const comparing=view===6,shots=comparing?pair:[image];
   const failed=!model&&shots.some(img=>img.complete&&!img.naturalWidth);
   const waiting=!model&&!failed&&shots.some(img=>!img.complete);
   const ready=!model&&!failed&&!waiting;
   image.hidden=comparing||!ready;
   compare.hidden=!comparing||!ready;
   bar.disabled=compare.hidden;
   notice.hidden=!(failed||waiting);
   const msg=failed?'Снимок не загрузился. Выберите ракурс ещё раз или продолжайте по тексту.':
     waiting?(comparing?'Загружаем оба снимка для сравнения…':'Загружаем снимок…'):'';
   if(notice.textContent!==msg)notice.textContent=msg;
 }
 function select(n){
   view=n;board.dataset.view=n;
   const before=n===0,personal=n===1||n===2,detail=n>=3&&n<6,after=n===6;
   const heading=personal?views[n-1].name:detail?spots[n-3].name:after?(model?'После изменений':'До и после'):'Общий план';
   $('.pt-top strong span').textContent=heading;
   $('.pt-chip').textContent=after?'Пример изменений':personal?'Взгляд участника':detail?'Крупный план':phase==='scan'?'Поиск на плане':'До изменений';
   const result=$('[data-view="6"]');
   if(result)result.textContent=model?'После изменений':'До и после';
   for(const b of all('[data-view]'))b.setAttribute('aria-pressed',String(+b.dataset.view===view));
   $('[data-map=back]').hidden=phase!=='scan'||(before&&!model);
   $('[data-map=names]').hidden=phase!=='scan'||!before||!!model;
   $('[data-map=task]').hidden=phase==='scan';
   viewport.hidden=!!model||after;area.hidden=!model;
   if(model){
     try{model.frame(n,winter);}catch{noModel();return;}
   }else if(after){
     bar.value=44;divide();
     loadShot(pair[0],path(0));loadShot(pair[1],path(6));
   }else{
     image.alt=heading;loadShot(image,path(n));
   }
   syncShots();markers(marks);zoom(0);
   const aim=phase==='scan'?'Нажмите на плане, чтобы поставить отметку.':'Выберите ракурс для сравнения.';
   note(after?(model?'Открыт пример мер для всего участка. «План» вернёт исходный вид.':'Сдвиньте границу. Справа показан пример мер для всего участка.'):
     personal?views[n-1].detail:detail?spots[n-3].name+' · Сопоставьте деталь с условием.':model?'Вращайте макет. Для отметок вернитесь к плану.':aim);
 }
 function off(){
   token++;
   machine?.abort();model=machine=null;
   area.replaceChildren();area.hidden=true;
   modeButton.setAttribute('aria-pressed','false');
   modeButton.innerHTML=icon('cube')+'3D';
   modeButton.removeAttribute('aria-busy');
 }
 function noModel(){
   off();select(view);
   note('Не удалось открыть 3D. Все задания доступны на снимках.');
 }
 async function start3d(){
   const request=++token;
   machine=new AbortController();
   modeButton.setAttribute('aria-busy','true');modeButton.textContent='Отмена';
   note('Подготавливаем объёмную сцену…');
   const canvas=document.createElement('canvas');
   canvas.tabIndex=0;canvas.setAttribute('aria-label','Осмотр в 3D. Стрелки вращают, плюс и минус меняют масштаб. Для отметок вернитесь к плану.');
   area.append(canvas);
   try{
     const {room}=await import('./patrol-room.js?v=2');
     if(request!==token)return;
     const data=await room({id,canvas,views,light,lost:()=>{if(token===request)noModel();},signal:machine.signal});
     if(!data||token!==request)return;
     model=data;modeButton.removeAttribute('aria-busy');
     modeButton.setAttribute('aria-pressed','true');modeButton.textContent='К фото';
     model.motion(allow());select(view);
   }catch{if(token===request)noModel();}
 }
 function render(step,detail,changed){
   phase=step;fixed=changed;
   board.dataset.stage=phase;
   const details=$('.pt-details');details.hidden=phase==='scan';
   details.innerHTML=details.hidden?'':spots.map((s,i)=>viewButton(i+3,esc(s.name))).join('')+
      (fixed?viewButton(6,model?'После изменений':'До и после'):'');
   if(phase==='scan'&&machine)off();
   select(fixed?6:detail);
 }
 function motion(){
   const change=winter!==(prefs.winter==='yes');
   winter=prefs.winter==='yes';
   if(change)select(view);
   board.toggleAttribute('data-alive',allow()&&winter);
   model?.motion(allow());
 }
 const season=new MutationObserver(motion);
 season.observe(document.documentElement,{attributes:true,attributeFilter:['data-winter','data-still']});
 if('IntersectionObserver' in window){
   observer=new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;motion();});
   observer.observe(board);
 }
 listen(document,'visibilitychange',motion);listen(media,'change',motion);
 listen(bar,'input',divide);
 for(const img of [image,...pair])for(const event of ['load','error'])listen(img,event,syncShots);
 listen(stage,'pointerdown',e=>{
   skipClick=false;lens.hidden=true;
   if(scale&&e.pointerType==='mouse'&&e.button===0){
     drag=[e.clientX,e.clientY,viewport.scrollLeft,viewport.scrollTop];
     stage.setPointerCapture(e.pointerId);
   }
 });
 listen(stage,'pointermove',e=>{
   if(!drag)return magnify(e);
   const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
   if(Math.hypot(dx,dy)>5)skipClick=true;
   if(skipClick){viewport.scrollLeft=drag[2]-dx;viewport.scrollTop=drag[3]-dy;}
 });
 listen(stage,'pointerleave',()=>{lens.hidden=true;});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(stage,type,()=>{drag=null;});
 listen(stage,'click',e=>{
   if(skipClick||phase!=='scan'||view!==0||image.hidden||model)return;
   const rect=stage.getBoundingClientRect();
   const x=Math.round(960*(e.clientX-rect.left)/rect.width),y=Math.round(600*(e.clientY-rect.top)/rect.height);
   if(x>=0&&x<=960&&y>=0&&y<=600)locate(x,y,Math.min(17,7*960/rect.width));
 });
 listen(board,'click',e=>{
   const b=e.target.closest('button[data-map]');if(!b||b.disabled)return;
   const cmd=b.dataset.map;
   if(cmd==='model'){
     if(machine){off();select(view);}else start3d();
   }
   if(cmd==='look'){
     const n=+b.dataset.view;
     if(phase==='scan'&&n===0&&machine)off();
     select(n);
   }
   if(cmd==='back'){off();select(0);}
   if(cmd==='names')list();
   if(cmd==='task')read();
   if(cmd==='plus'||cmd==='minus'){
     const inc=cmd==='plus';
     if(model)model.scale(inc?.78:1.28);else zoom(scale+(inc?1:-1));
   }
 });
 signal.addEventListener('abort',()=>{observer?.disconnect();season.disconnect();off();},{once:true});
 motion();
 return {markers,render,select,focus(){board.focus({preventScroll:true});board.scrollIntoView({block:'start'});}};
}
