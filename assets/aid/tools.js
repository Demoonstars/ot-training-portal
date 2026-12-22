'use strict';
const aidIcon=(name,size=22)=>{
 const paths={
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  shield:'M12 2c3 2 6 3 9 3 0 9-2 13-9 17C5 18 3 14 3 5q5 0 9-3Zm-4 9 3 3 5-6',
  phone:'M21 16v4q0 2-3 1A20 20 0 0 1 3 6Q2 3 4 3h4l2 5-3 2q2 5 7 7l2-3ZM15 3a7 7 0 0 1 6 6m-6-2a3 3 0 0 1 2 2',
  drop:'M12 2Q5 10 5 14a7 7 0 1 0 14 0Q19 10 12 2ZM9 15q0 2 2 2',
  bandage:'M3 14 14 3C18-1 25 6 21 10L10 21C6 25-1 18 3 14Zm4-4 7 7m-4-10 7 7M7 17h.1M17 7h.1',
  wind:'M3 8h9a3 3 0 1 0-3-3m-6 7h16a2 2 0 1 0-2-2M5 16h8a3 3 0 1 1-3 3',
  heart:'M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3A5.5 5.5 0 0 1 22 8c0 6-7 10-10 13ZM7 11h3l1-3 2 6 1-3h3',
  bolt:'M13 2 4 14h7l-1 8 10-13h-8Z',
  air:'M11 3a7 7 0 0 1 7 7l3 4h-3v4h-5v3M5 21v-6a7 7 0 0 1 6-12M3 16h6l-2-2m2 2-2 2',
  scan:'M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3M8 12h8m-4-4v8',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  snow:'M12 2v20M9 5l3 3 3-3M9 19l3-3 3 3M3 7l18 10M3 17 21 7M4 11l4-1-1-4m10 12-1-4 4-1M4 13l4 1-1 4M17 6l-1 4 4 1',
  flask:'M8 3h8m-6 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8m-6 3h.1',
  pulse:'M2 12h5l3-9 4 18 3-9h5',leaf:'M21 3C13 5 1 3 4 16q3 6 11 3c6-3 6-10 6-16ZM3 21l12-11',
  chat:'M21 11a9 9 0 0 1-13 8l-5 2 1-6a9 9 0 1 1 17-4ZM8 10h8m-8 4h5',
  route:'M7 6a2.5 2.5 0 1 1 0-.1ZM22 18a2.5 2.5 0 1 1 0-.1ZM7 6h9a3 3 0 1 1 0 6H7a3 3 0 1 0 0 6h10',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  next:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',arrow:'m9 6 6 6-6 6',check:'m5 12 4 4L19 6',
  test:'M8 5H5a1 1 0 0 0-1 1v14q0 2 2 2h12q2 0 2-2V6a1 1 0 0 0-1-1h-3M8 3h8v4H8ZM8 14l3 3 5-6',
  play:'M6 4v16l14-8Z',close:'M6 6l12 12M6 18 18 6',pause:'M8 5v14m8-14v14',
  mark:'M6 4q0-1 2-1h8q2 0 2 1v17l-6-5-6 5Z',file:'M14 2H5v20h14V7ZM14 2v6h5m-10 5h6m-6 4h4',
  crown:'M7 4h10v7a5 5 0 0 1-10 0ZM7 6H3q0 7 5 7m9-7h4q0 7-5 7M12 16v5m-4 0h8',
  repeat:'M20 9a8 8 0 1 0 0 7M20 3v6h-6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  stack:'M3 5h2v2H3Zm0 6h2v2H3Zm0 6h2v2H3ZM10 6h11m-11 6h11m-11 6h11',
  bag:'M3 7h18v14H3ZM8 7V3h8v4m-7 7h6m-3-3v6'
 };
 return `<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
};

// Тренажёр задаёт ритм, звуковая дорожка планируется по часам аудиоустройства.
function aidRhythm(host){
 const q=s=>host.querySelector(s),start=q('#beatStart'),meter=q('#beatValue'),pad=q('#pad'),feedback=q('#pace'),audio=q('#audio'),select=q('#tempo');
 let timer=0,ctx=null,zero=0,count=0,history=[];
 function stop(){
   clearInterval(timer);timer=0;
   if(ctx)ctx.close().catch(()=>{});
   ctx=null;
   start.textContent='Начать 30 тактов';
   select.disabled=audio.disabled=false;
   host.classList.remove('playing');
   q('.disc').getAnimations?.().forEach(x=>x.cancel());
 }
 function startBeats(){
   const bpm=Number(select.value),ms=60000/bpm;
   if(timer){stop();meter.textContent='Пауза';return;}
   if(audio.checked)try{
     ctx=new (window.AudioContext||window.webkitAudioContext)();
     ctx.resume().catch(()=>{});
     for(let i=0;i<30;i++){
       const t=ctx.currentTime+.09+i*ms/1000;
       const osc=ctx.createOscillator(),gain=ctx.createGain();
       osc.frequency.value=i%5?620:840;
       gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.004);
       gain.gain.exponentialRampToValueAtTime(.001,t+.082);
       osc.connect(gain);gain.connect(ctx.destination);
       osc.start(t);osc.stop(t+.09);
     }
   }catch{q('#audioInfo').textContent='Звук недоступен. Следите за счётчиком.';}
   count=0;zero=performance.now()+90;meter.textContent='…';
   select.disabled=audio.disabled=true;
   start.textContent='Остановить';
   host.classList.add('playing');
   const tick=()=>{
     const n=Math.floor((performance.now()-zero)/ms)+1;
     if(n<=count)return;
     if(n>30){stop();meter.textContent='Готово';return;}
     count=n;meter.textContent=n+' / 30';
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
       q('.disc').animate?.([{transform:'scale(.94)'},{transform:'scale(1)'}],{duration:240,easing:'ease-out'});
   };
   timer=setInterval(tick,35);
 }
 start.onclick=startBeats;
 const clear=()=>{history=[];feedback.textContent='Сделайте 12 нажатий в своём ритме.';};
 q('#restart').onclick=clear;
 pad.onclick=()=>{
   const now=performance.now();
   if(history.length===12||now-history[history.length-1]>3000)history=[];
   history.push(now);feedback.textContent=history.length+' из 12';
   if(history.length===12){
     const bpm=Math.round(660000/(now-history[0]));
     feedback.textContent=bpm+' в минуту. '+(bpm<100?'Попробуйте немного быстрее.':bpm>120?'Попробуйте медленнее.':'В целевом диапазоне.')+' Для новой серии нажмите снова.';
   }
 };
 const pause=()=>{if(timer){stop();meter.textContent='Пауза';}};
 const hidden=()=>{if(document.hidden)pause();};
 const observer=window.IntersectionObserver&&new IntersectionObserver(es=>{if(!es[es.length-1].isIntersecting)pause();});
 observer?.observe(host);
 addEventListener('pagehide',pause);document.addEventListener('visibilitychange',hidden);
 return ()=>{stop();observer?.disconnect();removeEventListener('pagehide',pause);document.removeEventListener('visibilitychange',hidden);};
}
