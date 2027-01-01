import {stories} from './incident-stories.js?v=1';
// Просмотр записи отделён от осмотра. Ответами нельзя привести механизмы в движение.
const models={
 entry:()=>import('./volume-entry.js?v=7'),office:()=>import('./volume-office.js?v=7'),
 workshop:()=>import('./volume-workshop.js?v=6'),locker:()=>import('./volume-locker.js?v=6')
};
const key='incident:1',steps=[0,'inspect',1,2,'finish'];
const labels=['Срочное решение','Осмотр','Причина','Профилактика','Выводы'];
let css;
const style=()=>css??=new Promise((resolve,reject)=>{
 const el=document.createElement('link');
 el.rel='stylesheet';el.href=new URL('./incident.css?v=2',import.meta.url);
 el.onload=resolve;el.onerror=()=>{css=null;el.remove();reject();};
 document.head.append(el);
});
export function restore(record){
 const blank={step:0,bits:0,wrong:0};
 if(!record||!steps.includes(record.step)||
   ![record.bits,record.wrong].every(n=>Number.isInteger(n)&&n>=0&&n<=7)||
   (record.step===0&&record.bits)||(steps.indexOf(record.step)>1&&record.bits!==7))return blank;
 return {step:record.step,bits:record.bits,wrong:record.wrong};
}
const count=n=>Number(!!(n&1))+Number(!!(n&2))+Number(!!(n&4));
export function start({lab,id,prefs,lite,get,save,mix,esc,icon,sources,lessons}){
 const story=stories[id];
 let state=restore(get(key)),player=null,dead=false,mode='loading',seq=0,selected=-1,changed=state.step==='finish';
 let comparing=false,replay=null,opening=false,launch=0;
 let photo='',chosen=null, winter=prefs.winter==='yes',visible=true;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const ctrl=new AbortController(),listen=(o,k,fn)=>o.addEventListener(k,fn,{signal:ctrl.signal});
 const $=s=>lab.querySelector(s),all=s=>[...lab.querySelectorAll(s)];
 const button=(cmd,text,attrs='')=>`<button type="button" data-ic="${cmd}" ${attrs}>${text}</button>`;
 const tool=(cmd,text,path)=>button(cmd,`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`,`aria-label="${text}" title="${text}"`);
 const law=({ref,clause})=>{
   const row=sources[ref];
   if(!row||!/^https:\/\//.test(row[1]))return '';
   const title=row[0].startsWith('ТК РФ')?'ТК РФ':row[0].split(' · ')[0];
   return `<a class="ic-law" href="${esc(row[1])}" target="_blank" rel="noopener noreferrer">${esc(title)} · ${esc(clause)} ↗</a>`;
 };
 const topic=n=>lessons[n-1]?`<a href="#lesson-${n}-incident">${esc(lessons[n-1].title)} ${icon('next')}</a>`:'';
 let observer,visibility,initialView;
 function focus(el,scroll=true){
   if(!el)return;
   el.focus({preventScroll:true});
   const box=el.getBoundingClientRect();
   if(scroll&&(box.top<78||box.bottom>innerHeight-30))el.scrollIntoView({block:'center'});
 }
 function status(){
   const pos=steps.indexOf(state.step);
   lab.dataset.step=state.step;
   $('.ic-stages').innerHTML=labels.map((v,i)=>`<li ${pos===i?'aria-current="step"':pos>i?'class="ic-past"':''}><span>${pos>i?icon('tick'):i+1}</span>${v}</li>`).join('');
 }
 function render(){
   if(dead)return;
   lab.innerHTML=`<div class="ic-heading">
       <div><p>${icon('find')} Учебное расследование</p><h1 tabindex="-1">${esc(story.title)}</h1></div>
       <div class="ic-place">${icon('clock')} ${esc(story.time)} · ${esc(story.location)}</div>
     </div>
     <ol class="ic-stages" aria-label="Ход расследования"></ol>
     <div class="ic-grid">
       <section class="ic-visual" aria-label="Реконструкция места">
         <div class="ic-toolbar">
           <span>${icon('cube')}<span data-ic-status aria-live="polite"></span></span>
           ${button('show','<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3L21 12 6 21Z"/></svg>Как всё произошло','class="rp-enter"')}
           ${button('mode','Фото')}
         </div>
         <div class="rp-head"></div>
         <div class="ic-scene">
           <img class="ic-photo" alt="" hidden>
           <span class="ic-noimage" hidden>Ракурс не загрузился. Все наблюдения доступны в описаниях.</span>
           <div class="ic-canvas"></div>
           <div class="ic-wipe" hidden>
             <img alt="" data-side="1"><img alt="" data-side="0">
             <span class="ic-split"></span><b>До</b><b>После</b>
             <input type="range" min="0" max="100" value="50" aria-label="Доля исходного снимка слева, в процентах">
           </div>
           <div class="ic-pins"><svg aria-hidden="true">${'<path/><circle r="3"/>'.repeat(3)}</svg>${story.evidence.map((f,i)=>button('pin',String(i+1),`data-i="${i}" aria-label="Осмотреть · ${esc(f.name)}" hidden`)).join('')}</div>
           <div class="ic-tools">
             ${tool('in','Приблизить','M12 5v14M5 12h14')}
             ${tool('out','Отдалить','M5 12h14')}
             ${tool('light','Фонарь','M5 3h14v4l-4 5v9H9v-9L5 7zM5 7h14M9 12h6')}
           </div>
         </div>
         <div class="rp-panel"></div>
         <div class="ic-caption">${button('overview',icon('wide')+' Общий вид')}<span class="ic-action"></span></div>
         <div class="ic-evidence"></div>
       </section>
       <section class="ic-sheet" aria-label="Решения по ситуации"></section>
     </div>
     <p class="ic-note">Учебная реконструкция. Объекты и показания условны. Ответы не меняют балл теста. Для официального расследования действует отдельный порядок.</p>`;
   focus($('h1'),false);
   listen($('.ic-photo'),'error',()=>{
     if(mode==='3d')return;
     $('.ic-photo').hidden=true;$('.ic-noimage').hidden=false;
   });
   listen($('.ic-photo'),'load',()=>{
     $('.ic-photo').hidden=mode==='3d';$('.ic-noimage').hidden=true;
   });
   const slider=$('.ic-wipe input');
   listen(slider,'input',()=>$('.ic-wipe').style.setProperty('--divide',slider.value+'%'));
   all('.ic-wipe img').forEach(image=>listen(image,'error',()=>{
     if(!comparing)return;
     compare(false);
     $('.ic-action').textContent='Нет второго снимка. Сравните виды по очереди.';
   }));
   renderStep(false);
   const idle=!!lite||(navigator.deviceMemory<=4&&navigator.hardwareConcurrency<=4)||/^(2g|slow-2g|3g)$/.test(navigator.connection?.effectiveType);
   const direct=location.hash==='#replay';
   if(idle)usePhoto();else open3d();
   if(direct){
     const token=launch;
     const begin=()=>{if(dead||token!==launch)return;if(mode==='loading')return;showEvent(false);};
     if(mode==='loading')initialView=begin;else begin();
   }
   observer=new MutationObserver(()=>{
     if(winter!==(prefs.winter==='yes')){
       const resume=replay?.time()??(opening?0:-1);
       closeEvent(false);
       winter=!winter;
       if(player){try{player.season(winter);}catch{usePhoto(true);}}
       else updatePhoto();
       if(comparing)compare(true);
       if(resume>=0)showEvent(false,resume);
     }
     motion();
   });
   observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-winter','data-still']});
   listen(reduce,'change',motion);
   if('IntersectionObserver' in window){
     visibility=new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;motion();});
     visibility.observe($('.ic-scene'));
   }
 }
 function motion(){
   const on=visible&&!reduce.matches&&prefs.still!=='yes';
   if(!on)replay?.suspend();
   player?.motion(on&&!lite);
 }
 function closeEvent(restoreFocus=true){
   ++launch;opening=false;
   const enter=$('[data-ic=show]');enter?.removeAttribute('aria-busy');
   if(!replay)return;
   const old=replay;replay=null;
   old.close();
   if(!dead){
     setView(selected,true);
     if(restoreFocus)focus(enter);
   }
 }
 async function showEvent(auto,from=0){
   if(opening||replay||dead)return;
   const token=++launch,enter=$('[data-ic=show]');
   opening=true;enter.setAttribute('aria-busy','true');
   try{
     const {showReplay}=await import('./replay.js?v=1');
     if(dead||token!==launch||!lab.isConnected)return;
     opening=false;enter.removeAttribute('aria-busy');
     const lamp=$('[data-ic=light]');
     if(lamp.getAttribute('aria-pressed')==='true'){
       lamp.setAttribute('aria-pressed','false');player?.light(false);
     }
     replay=showReplay({lab,id,player:mode==='3d'?player:null,winter,from,
       auto:auto&&!reduce.matches&&prefs.still!=='yes',leave:closeEvent,canPlay:()=>!dead&&visible&&!document.hidden});
   }catch{
     if(dead||token!==launch)return;
     opening=false;enter.removeAttribute('aria-busy');delete lab.dataset.replay;
     $('.ic-action').textContent='Показ не загрузился. Повторите при восстановлении связи.';
   }
 }
 // Подписи разводим в экранных координатах, при вращении привязка остаётся на детали.
 const placed=[];
 let lines=[],dots=[];
 function project(i,x,y,z,w,h){
   if(i===0)placed.length=0;
   const pin=pins[i];
   if(!pin)return;
   const hit=state.step==='inspect'&&selected<0&&z>=-1&&z<=1&&x>=0&&x<=1&&y>=0&&y<=1;
   pin.hidden=!hit;
   if(!hit){lines[i].style.display=dots[i].style.display='none';return;}
   const cx=Math.round(x*w),cy=Math.round(y*h);
   let X,Y,best=Infinity;
   // Оставляем место справа под фонарь и управление масштабом.
   const bound=(value,min,max)=>Math.max(min,Math.min(value,max));
   for(const radius of [0,38,61,87,116]){
     for(let k=0;k<(radius?12:1);k++){
       const angle=(k+3)*Math.PI/6;
       const a=bound(Math.round(cx+radius*Math.cos(angle)),28,w-82);
       const b=bound(Math.round(cy+radius*Math.sin(angle)),28,h-28);
       const penalty=placed.filter(p=>(p.x-a)**2+(p.y-b)**2<55*55).length;
       const score=penalty*1e6+(a-cx)**2+(b-cy)**2;
       if(score<best){best=score;X=a;Y=b;}
     }
     if(best<1e6)break;
   }
   placed.push({x:X,y:Y});
   pin.style.left=X+'px';pin.style.top=Y+'px';
   lines[i].style.display=dots[i].style.display=best>26*26?'':'none';
   if(best>26*26){
     lines[i].setAttribute('d','M'+cx+' '+cy+'L'+X+' '+Y);
     dots[i].setAttribute('cx',cx);dots[i].setAttribute('cy',cy);
   }
 }
 let pins=[];
 function updatePins(){
   pins=all('[data-ic=pin]');
   lines=all('.ic-pins path');dots=all('.ic-pins circle');
   for(const el of [...lines,...dots])el.style.display='none';
   pins.forEach((pin,i)=>{
     pin.hidden=true;
     pin.dataset.seen=String(!!(state.bits&(1<<i)));
   });
 }
 function updatePhoto(){
   const image=$('.ic-photo');
   if(mode==='3d'){image.hidden=true;return;}
   const next=`assets/academy/art/ic-${id}-${winter?'w':'s'}${changed?'1':'0'}-${selected+1}.webp`;
   if(next!==photo){photo=next;image.hidden=true;image.src=next;}
 }
 function switchMode(value,error){
   mode=lab.dataset.mode=value;
   const ready=value==='3d',loading=value==='loading';
   $('[data-ic-status]').textContent=ready?'Макет · 3D':loading?'Готовим 3D…':error?'3D недоступно · Фото':'Фото макета';
   $('[data-ic=mode]').innerHTML=ready?'К фото':loading?'Только фото':'Открыть 3D';
   $('.ic-tools').hidden=!ready;
   $('.ic-noimage').hidden=true;
   $('.ic-canvas').hidden=!ready&&!loading;
   updatePhoto();caption();
   $('[data-ic=show]').disabled=loading;
   if(!loading&&initialView){const begin=initialView;initialView=null;begin();}
 }
 function usePhoto(error=false){
   const resume=replay?.time();
   if(replay)closeEvent(false);
   seq++;
   player?.dispose();player=null;
   $('.ic-canvas').replaceChildren();updatePins();
   switchMode('photo',error);
   if(resume!==undefined)showEvent(false,resume);
   const img=$('.ic-photo');
   if(img.complete){img.hidden=!img.naturalWidth;$('.ic-noimage').hidden=!!img.hidden;}
 }
 async function open3d(){
   const token=++seq,old=()=>dead||!lab.isConnected||token!==seq;
   switchMode('loading');
   const canvas=document.createElement('canvas');
   let gl;
   try{
     gl=canvas.getContext('webgl2',{alpha:true,antialias:!lite,powerPreference:'low-power',preserveDrawingBuffer:false});
     if(!gl)return usePhoto(true);
     const [engine,model,props]=await Promise.all([import('./volume-engine.js?v=8'),models[id](),import('./incident-props.js?v=2')]);
     if(old()){gl.getExtension('WEBGL_lose_context')?.loseContext();return;}
     canvas.tabIndex=0;
     canvas.setAttribute('aria-label','Осмотр. Стрелки вращают макет, Shift со стрелками перемещает. Плюс и минус меняют масштаб. Home возвращает общий вид.');
     $('.ic-canvas').replaceChildren(canvas);
     const failed=()=>{if(!old())usePhoto(true);};
     listen(canvas,'webglcontextlost',failed);
     const lightweight=lite||innerWidth<740||navigator.deviceMemory<=4;
     player=engine.create({id,canvas,gl,lite:lightweight,build:model.build,incident:{build:props.buildIncident,project},
       select:()=>{},moving:()=>{},fail:failed});
     motion();
     player.season(winter);
     if(old())return;
     switchMode('3d');$('[data-ic=light]').setAttribute('aria-pressed','false');
     setView(selected,true);
   }catch{
     if(!player)gl?.getExtension('WEBGL_lose_context')?.loseContext();
     if(!old())usePhoto(true);
   }
 }
 function compare(on){
   comparing=on;
   const box=$('.ic-wipe'),control=$('[data-ic=split]');
   box.hidden=!on;
   lab.dataset.compare=String(on);
   control?.setAttribute('aria-pressed',String(on));
   if(control){
     $('[data-ic=before]').setAttribute('aria-pressed',String(!on&&!changed));
     $('[data-ic=after]').setAttribute('aria-pressed',String(!on&&changed));
   }
   if(on){
     for(const img of box.querySelectorAll('img')){
       const path='assets/academy/art/ic-'+id+'-'+(winter?'w':'s')+img.dataset.side+'-'+(selected+1)+'.webp';
       if(img.getAttribute('src')!==path)img.src=path;
     }
   }
   caption();
 }
 function caption(){
   if(comparing){$('.ic-action').textContent='Двигайте границу между снимками';return;}
   const fact=story.evidence[selected];
   $('.ic-action').textContent=fact?fact.name:state.step==='finish'?(changed?'После изменений':'Исходная обстановка'):state.step==='inspect'?'Выберите точку осмотра':mode==='3d'?'Поверните макет для осмотра':'Реконструкция события';
 }
 function setView(i,snap=false){
   selected=i;caption();updatePins();
   if(player){player.resolve(changed);player.focus(i,snap);}else updatePhoto();
   for(const b of all('[data-ic=fact]'))b.setAttribute('aria-pressed',String(+b.dataset.i===selected));
 }
 function facts(){
   return story.evidence.map((f,i)=>button('fact',`<span>${state.bits&(1<<i)?icon('tick'):i+1}</span>${esc(f.name)}${icon('next')}`,`data-i="${i}" aria-pressed="${selected===i}"`)).join('');
 }
 function evidence(){
   const f=story.evidence[selected],details=$('.ic-evidence');
   details.hidden=!f;
   details.innerHTML=f?`<article aria-live="polite"><small>${esc(f.time)} · ${esc(f.source)}</small>
     <h3 tabindex="-1">${esc(f.name)}</h3><p>${esc(f.detail)}</p></article>`:'';
 }
 function menu(){
   return `<div class="ic-facts">${facts()}</div>`;
 }
 function renderStep(jump=true){
   compare(false);status();const q=story.decisions[state.step],sheet=$('.ic-sheet');
   const factsDone=state.bits===7;
   chosen=null;
   if(state.step==='inspect'){
     sheet.innerHTML=`<small>Место события · Осмотр</small><h2 tabindex="-1">Соберите факты</h2>
       <p>Откройте три точки на макете или в списке. Сопоставьте показания с обстановкой.</p>
       ${menu()}<div class="ic-count" role="status">Изучено ${count(state.bits)} из 3</div>
       ${button('next','К причине '+icon('next'),'class="primary"'+(factsDone?'':' disabled'))}`;
   }else if(state.step==='finish'){
     const n=count(state.wrong);
     sheet.innerHTML=`<small>Разбор завершён</small><h2 tabindex="-1">Что изменилось</h2>
       <p>${esc(story.outcome)}</p>
       <div class="ic-verify">${icon('shield')} <b>Как проверить</b><p>${esc(story.check)}</p></div>
       ${law(story)}<p>${n?'Решений, к которым вы вернулись · '+n+'.':'Все три решения приняты с первой попытки.'}</p>
       <details class="ic-record"><summary>Хронология и решения</summary>
         <ol>${story.evidence.slice().sort((a,b)=>a.time.localeCompare(b.time)).map(f=>`<li>
           <b><time>${esc(f.time)}</time> · ${esc(f.source)}</b><p>${esc(f.detail)}</p></li>`).join('')}</ol>
         ${story.decisions.map((decision,i)=>`<div><small>${state.wrong&(1<<i)?'Со второй попытки или позже':'С первого раза'} · ${labels[i?i+1:0]}</small>
           <h3>${esc(decision.options[0][0])}</h3><p>${esc(decision.options[0][1])}</p>${law(decision)}</div>`).join('')}
       </details>
       <div class="ic-lessons"><b>Повторить по урокам</b>${[...new Set([story.lesson,...story.evidence.map(f=>f.lesson)])].map(topic).join('')}</div>
       <a class="pt-access" href="#patrol">${icon('panorama')}Пройти инспекцию ${icon('next')}</a>
       <div class="ic-exit">${button('restart','Пройти заново')}<a class="btn primary" href="#home">К курсу ${icon('next')}</a></div>`;
   }else{
     const options=mix([0,1,2]).map((idx,i)=>button('choice',`<span>${'АБВ'[i]}</span>${esc(q.options[idx][0])}`,`data-choice="${idx}"`)).join('');
     sheet.innerHTML=`<small>${esc(story.role)} · Решение ${state.step+1} из 3</small>
       ${state.step===0?`<p class="ic-brief">${esc(story.brief)}</p>`:''}
       <h2 tabindex="-1">${esc(q.question)}</h2>
       <div class="ic-choices">${options}</div><div class="ic-response" aria-live="polite"></div>`;
   }
   $('.ic-evidence').innerHTML='';
   $('.ic-evidence').hidden=true;
   const old=$('.ic-revisit');if(old)old.remove();
   if(state.step===1||state.step===2||state.step==='finish'){
     const finish=state.step==='finish';
     $('.ic-evidence').before(Object.assign(document.createElement('div'),{className:'ic-revisit'}));
     $('.ic-revisit').innerHTML=finish?`<div class="ic-compare" role="group" aria-label="Сравнить обстановку">${button('before','До','aria-pressed="false"')}${button('after','После','aria-pressed="true"')}${button('split','Сравнить','aria-pressed="false"')}</div>`+menu():menu();
   }
   setView(-1);
   if(jump){focus(sheet.querySelector('h2'),false);$('.ic-grid').scrollIntoView({block:'start'});}
 }
 function answer(b){
   const i=+b.dataset.choice,d=story.decisions[state.step];
   if(chosen!==null||!d||!d.options[i])return;
   chosen=i;
   if(i){state.wrong|=1<<state.step;save(key,state);}
   b.dataset.result=i?'wrong':'right';
   all('[data-ic=choice]').forEach(x=>{x.disabled=true;});
   $('.ic-response').innerHTML=`<section class="ic-feedback" data-right="${i===0}">
     <h3 tabindex="-1">${i?'Что может пойти не так':'Почему это решение подходит'}</h3>
     <p>${esc(d.options[i][1])}</p>${law(d)}
     ${i?button('retry','Изменить решение'):button('next',['Осмотреть место','Как исключить повтор','Сравнить до и после'][state.step]+icon('next'),'class="primary"')}</section>`;
   const title=$('.ic-feedback h3');focus(title,false);$('.ic-feedback').scrollIntoView({block:'nearest'});
 }
 listen(lab,'click',e=>{
   const b=e.target.closest('button[data-ic]');
   if(!b||b.disabled)return;
   const cmd=b.dataset.ic;
   if(cmd==='show')return showEvent(true);
   if(opening||replay)closeEvent(false);
   if(cmd==='choice')answer(b);
   if(cmd==='retry'){
     chosen=null;$('.ic-response').replaceChildren();
     all('[data-ic=choice]').forEach(x=>{x.disabled=false;delete x.dataset.result;});
     focus($('.ic-sheet h2'));
   }
   if(cmd==='next'&&((state.step==='inspect'&&state.bits===7)||chosen===0)){
     state.step=steps[steps.indexOf(state.step)+1];save(key,state);
     changed=state.step==='finish';renderStep();
   }
   if(cmd==='fact'||cmd==='pin'){
     const i=+b.dataset.i;
     if(state.step==='inspect'){
       state.bits|=1<<i;save(key,state);
       $('[data-ic=fact][data-i="'+i+'"] span').innerHTML=icon('tick');
       $('.ic-count').textContent='Изучено '+count(state.bits)+' из 3';
       $('[data-ic=next]').disabled=state.bits!==7;
     }
     if(state.step==='finish'&&changed&&!comparing)setCompare(false);
     setView(i);evidence();if(comparing)compare(true);
     focus($('.ic-evidence h3'),false);
     $('.ic-visual').scrollIntoView({block:'nearest'});
   }
   if(cmd==='overview'){setView(-1);evidence();if(comparing)compare(true);}
   if(cmd==='split'){
     compare(!comparing);
     if(comparing){focus($('.ic-wipe input'),false);$('.ic-scene').scrollIntoView({block:'nearest'});}
   }
   if(cmd==='before'||cmd==='after'){compare(false);setCompare(cmd==='after');setView(selected);if(changed)$('.ic-evidence').hidden=true;else evidence();}
   if(cmd==='in'||cmd==='out')player?.scale(cmd==='in'?.75:1.32);
   if(cmd==='mode'){compare(false);if(mode==='photo')open3d();else usePhoto();}
   if(cmd==='light'&&player){
     const on=b.getAttribute('aria-pressed')!=='true';
     b.setAttribute('aria-pressed',String(on));player.light(on);
   }
   if(cmd==='restart'){state=restore(null);save(key,state);changed=false;renderStep();}
 });
 function setCompare(on){
   changed=on;
   $('[data-ic=before]').setAttribute('aria-pressed',String(!on));
   $('[data-ic=after]').setAttribute('aria-pressed',String(on));
 }
 style().then(render,()=>{
   if(!dead)lab.innerHTML='<p class="notice" role="alert">Не удалось загрузить оформление. Обновите страницу после восстановления связи.</p>';
 });
 return ()=>{dead=true;seq++;closeEvent(false);ctrl.abort();observer?.disconnect();visibility?.disconnect();player?.dispose();player=null;};
}
