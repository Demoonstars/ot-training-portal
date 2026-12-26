'use strict';
// Один состав и одна камера. Все расстояния заданы в координатах исходных панорам.
(()=>{
  const W=1254,TAU=Math.PI*2,{sin,cos}=Math;
  const lines=[
    {name:'Посёлок',h:391,y:366,scale:.77,run:15,brake:.32,start:6.48},
    {name:'Мост',h:431,y:232,scale:.63,run:13,brake:0,start:6.23},
    {name:'Вокзал',h:428,y:381,scale:.8,run:16,brake:1,start:5.85}
  ];
  const clamp=x=>Math.min(1,Math.max(0,x));

  // Маленькие многократно используемые спрайты. Фильтры и тени в цикле не нужны.
  function tile(width,height,paint){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    paint(c.getContext('2d'));
    return c;
  }
  function halo(color){
    return tile(80,80,c=>{
      const g=c.createRadialGradient(40,40,0,40,40,40);
      for(const [at,a] of [[0,1],[.08,.87],[.23,.52],[.51,.19],[1,0]])
        g.addColorStop(at,`rgba(${color},${a})`);
      c.fillStyle=g;c.fillRect(0,0,80,80);
    });
  }
  function makeWheel(c){
    c.translate(32,32);
    function hub(r,fill){
      c.fillStyle=fill;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
    }
    hub(32,'#140c0a');hub(29,'#c7ab8e');hub(27,'#605453');hub(24,'#1b1519');
    for(let i=0;i<10;i++){
      c.rotate(TAU/10);c.fillStyle='#774234';c.fillRect(-3,-25,6,23);
      c.fillStyle='#bf8462';c.fillRect(-3,-23,1.5,17);
    }
    hub(10,'#613a2b');hub(7,'#e1bc7f');hub(4,'#714731');
  }
  function underframe(c){
    c.scale(2,2);
    const metal=c.createLinearGradient(0,0,0,27);
    ['#05060c','#423d3d','#130e10','#453d38','#141111'].forEach((v,i)=>metal.addColorStop(i/4,v));
    c.fillStyle=metal;c.fillRect(22,0,440,13);c.fillRect(123,6,226,17);
    for(let i=0;i<8;i++){
      const x=22+55*i;
      c.fillStyle='#0a090e';c.fillRect(x+1,2,52,6);
      c.fillStyle='#967966';c.fillRect(x+5,3,2,2);c.fillRect(x+50,3,2,2);
    }
    for(let i=0;i<3;i++){
      c.fillStyle='#171416';c.fillRect(146+i*57,9,47,17);
      c.fillStyle=metal;c.fillRect(147+i*57,9,45,15);
      c.fillStyle='#ac9281';c.fillRect(149+i*57,11,39,1);
    }
    c.fillStyle='#948475';c.fillRect(123,20,226,1);
  }
  function headlight(c){
    const beam=c.createLinearGradient(0,0,330,0);
    beam.addColorStop(0,'#ffdea800');beam.addColorStop(.6,'#ffe9ae38');beam.addColorStop(1,'#fffadaec');
    c.fillStyle=beam;c.fillRect(0,0,330,126);
    c.globalCompositeOperation='destination-in';
    const edge=c.createLinearGradient(0,0,0,126);
    edge.addColorStop(0,'#fff0');edge.addColorStop(.5,'#fff');edge.addColorStop(1,'#fff0');
    c.fillStyle=edge;c.fillRect(0,0,330,126);
    // Сходящиеся к отражателю края.
    c.globalCompositeOperation='destination-out';c.fillStyle='#000';
    for(const y of [0,126]){
      c.beginPath();c.moveTo(0,y);c.lineTo(330,y);c.lineTo(330,63+(y?6:-6));c.fill();
    }
  }
  const bulbs=[
    [[74,147],[169,65],[102,76],[203,38],[276,46],[194,140],[274,124],[84,183],
      [209,220],[277,205],[189,246],[88,309],[162,295],[221,330],[306,318],[317,283],
      [387,39],[431,28],[879,176],[913,102],[975,169],[1060,129],[1081,181],[1176,180],[1216,176]],
    [[56,133],[72,213],[144,316],[96,371],[224,169],[1133,175],[1176,172]],
    [[77,22],[69,99],[89,113],[28,160],[79,158],[129,193],[66,207],[69,258],[87,304],
      [56,322],[144,348],[306,230],[354,240],[401,214],[445,249],[706,268],[1148,309],[1166,304]]
  ];
  const bridge=new Path2D('M0 0H1254V92L1165 94L1154 130L1145 151L1152 148L1135 171L1148 167L1133 201L1144 198L1128 240L1136 240L1121 270H215L214 247L218 230L200 214L213 210L194 190L205 187L183 165L193 163L174 139L184 138L163 114L171 106L152 90H0Z');

  function renderer(c,lite){
    const gold=halo('255,158,49'),white=halo('255,248,213'),red=halo('255,37,5');
    const ice=halo('193,236,255'),aqua=halo('16,248,200'),shadow=halo('0,0,8');
    const wheel=tile(64,64,makeWheel),beam=tile(330,126,headlight);
    const frame=tile(960,54,underframe);
    const flakes=Array.from({length:lite?19:86},(_,i)=>({
      x:Math.random()*W,y:Math.random()*470,depth:(i%4+1)/4,w:Math.random()+.6
    }));
    function shine(sprite,x,y,r,a=1,ry=r){
      c.globalAlpha=clamp(a);c.drawImage(sprite,x-r,y-ry,r*2,ry*2);c.globalAlpha=1;
    }
    function star(x,y,r,a){
      shine(gold,x,y,r,a);shine(white,x,y,r*.2,a);
      if(!lite&&a>.72){
        shine(white,x,y,r*.83,(a-.72)*2,1.45);
        shine(white,x,y,1.2,(a-.72)*1.6,r*.81);
      }
    }
    function snow(t,near,h){
      c.fillStyle=near?'#fff':'#c3dff7';
      const breeze=sin(t*.72)*12;
      for(const f of flakes){
        if((f.depth>.7)!==near)continue;
        const x=(f.x+35*t*f.depth+breeze+9*sin(t*f.w+f.y))%(W+40)-20;
        const y=(f.y+(25+f.depth*74)*t*f.w)%(h+40)-20;
        const r=f.w*(.8+1.5*f.depth);
        if(near&&r>2.65)shine(ice,x,y,r*3,.52);
        else{
          c.globalAlpha=.26+f.depth*.53;
          c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
        }
      }
      c.globalAlpha=1;
    }
    function northernLights(t){
      for(let j=0;j<(lite?5:18);j++){
        const x=281+j*(lite?115:32)+30*sin(t*.68+j*.52);
        const y=70+29*sin(x/158-1.42)+13*cos(t*.81+x*.04)-(x-325)*.11;
        shine(aqua,x,y-18,62,.17+.16*sin(.011*x+1.38*t),66);
      }
      for(let j=0;j<16;j++){
        const x=362+48.1*j;
        star(x,251,29,.57+.4*cos(t*2.7+j*.57));
        if(!lite&&j<13)shine(gold,425+45*j,278+.00129*(350-45*j)**2,17,.47+.41*cos(t*2.3-j*.9));
      }
    }
    // Летящие искры сначала замедляются от сопротивления воздуха, затем осыпаются.
    function salute(t,x,y,size,color){
      if(t<0||t>3.1)return;
      if(t<.68){
        const lift=200*(1-t/.68)**1.55;
        shine(gold,x,y+lift+10,2.1,1,18);shine(white,x,y+lift,7);
        return;
      }
      const u=t-.68,fade=clamp(1.14-u*.48);
      shine(color,x,y,size*.89,fade*.33);shine(white,x,y,26,1-u*2.5);
      const n=lite?15:49,rad=size*(1-Math.exp(-u*2.04));
      for(let j=0;j<n;j++){
        const a=j*2.4,r=rad*(.56+.42*sin(j*91));
        const dx=r*cos(a),dy=r*sin(a);
        const px=x+dx+u*5,py=y+dy+u*u*15;
        const alpha=fade*(.85+.15*sin(u*15+j));
        if(!lite){
          c.strokeStyle=color===gold?'#ffd282':'#a6eeff';
          c.globalAlpha=alpha*.72;c.lineWidth=1.6;
          c.beginPath();c.moveTo(px,py);c.lineTo(px-dx*.15,py-dy*.15-u*4);c.stroke();
        }
        shine(color,px,py,6,alpha);shine(white,px,py,2.6,alpha);
      }
    }
    function night(id,t){
      c.globalCompositeOperation='lighter';
      const lamps=bulbs[id];
      for(let j=0;j<lamps.length;j+=lite?2:1){
        const [x,y]=lamps[j];
        star(x,y,16+6*sin(5*j),.51+.45*sin(t*(1.4+j%3*.55)+j*11));
      }
      if(id===0){
        shine(gold,464,130,117,.48+.14*sin(t*2));
        shine(gold,468,348,148,.66,17);
        shine(gold,1128,246,79,.44+.3*cos(t*1.1));
        shine(gold,1153,121,67,.37+.2*sin(t*1.2));
        if(!lite)for(let j=0;j<5;j++)shine(gold,510+j*42,154-11*j,28,.32+.3*sin(t*.95+j*2));
      }else if(id===1)northernLights(t);
      else{
        const time=(t+1.43)%6;
        salute(time,988,84,86,gold);
        if(!lite)salute(time-1.1,849,100,63,ice);
        salute(time-2.9,1122,82,72,gold);
        for(const [x,y] of [[235,194],[554,264],[666,248],[851,264]]){
          shine(gold,x,y,85,.42+.14*sin(1.55*t+x));
          shine(gold,x,367,62,.5,10);
        }
        shine(gold,582,151,64,.28+.16*sin(t));
      }
      c.globalCompositeOperation='source-over';
    }
    const axles=[[60,124,188],[284,348,412]],bogies=[[54,107],[367,420]];
    function chassis(coach,d){
      const theta=-d/15;
      c.drawImage(frame,0,-36,480,27);
      for(const row of coach?bogies:axles){
        for(const x of row){
          c.save();c.translate(x,-15);
          c.rotate(theta);
          c.drawImage(wheel,-15,-15,30,30);c.restore();
        }
        if(!coach){
          const x=row[0]+7*cos(theta),y=-15+7*sin(theta);
          c.fillStyle='#211c21';c.fillRect(x-5,y-3,139,8);
          c.fillStyle='#a58665';c.fillRect(x-4,y-2,137,5);
          c.fillStyle='#fff0c8';c.fillRect(x-4,y-2,137,1.3);
          c.fillStyle='#6b4437';
          for(let k=0;k<3;k++)c.fillRect(x+k*64-2,y-2,4,4);
        }
      }
    }
    function stock(atlas,coach,d,t){
      const unit=atlas.width/480;
      const row=coach?211:0,h=coach?atlas.height/unit-row:208;
      chassis(coach,d);
      c.save();
      const sway=lite?0:.53*sin(d*.043)+.34*sin(d*.097);
      c.translate(0,sway);
      c.drawImage(atlas,0,row*unit,atlas.width,h*unit,0,coach?-171:-230,480,h);
      const left=coach?59:185,right=coach?446:402,n=coach?30:18;
      const roof=coach?-133:-139;
      if(!lite){
        c.beginPath();c.moveTo(left,roof);
        const segment=(right-left)*6/n;
        for(let x=left;x<right-.01;x+=segment)c.quadraticCurveTo(x+segment/2,roof+14,x+segment,roof);
        c.strokeStyle='#431f0e';c.lineWidth=1.35;c.stroke();
      }
      c.globalCompositeOperation='lighter';
      if(coach){
        for(let i=0;i<5;i++){
          const x=150+i*59;
          shine(gold,x,-99,46,.42+.14*sin(t*2.7+i*1.6),59);
          shine(white,x,-111,12,.87);
          if(!lite)shine(gold,x,-1,43,.27,6);
        }
        shine(red,461,-50,28,.98);shine(white,461,-50,5);
        shine(red,486,1,39,.63,7);
      }else{
        for(const x of [70,105,145,199,380,423])shine(gold,x,-111,31,.56+.16*cos(t*2+x));
        // Три настоящих источника на носу и на крыше, отсветы на снегу и рельсе.
        c.globalAlpha=.6;c.drawImage(beam,-301,-123);c.globalAlpha=1;
        shine(gold,-80,1,198,.65,21);
        shine(white,-59,-2,111,.65,5);
        for(const [x,y] of [[29,-60],[87,-60],[97,-165]]){
          shine(gold,x,y,60,.93);shine(white,x,y,23,.9);
          if(!lite)shine(white,x,y,57,.76,2.1);
        }
      }
      // Струна мелких лампочек ныряет между кронштейнами вдоль карниза.
      for(let j=0;j<=n;j++){
        const x=left+j*(right-left)/n;
        const u=(j%6)/6,y=roof+28*u*(1-u);
        const a=.56+.44*sin(t*3.3-j*.9);
        if(!lite)shine(j%4===0?red:gold,x,y,12,a);
        c.fillStyle=j%4===0?'#ff634a':'#ffe99a';c.globalAlpha=a;c.fillRect(x-1.6,y-1.6,3.2,3.2);
      }
      c.restore();
    }
    return function draw({id,plate,atlas},t,zoom,vertical){
      const {scale,h,y,run,brake,start}=lines[id];
      // Интеграл скорости. У вокзала скорость и ускорение сходят к нулю перед стоянкой.
      const stop=id===2?1.2:0,clock=(t+start)%(run+stop);
      const p=(clock-Math.min(stop,Math.max(0,clock-run/2)))/run;
      const ramp=.135,offset=p-.5,a=Math.abs(offset),k=Math.min(a,ramp);
      const phase=stop
        ? .5+Math.sign(offset)*(a-k/2-ramp*sin(Math.PI*k/ramp)/TAU)/(1-ramp)
        :p+brake*sin(p*TAU)/TAU;
      const span=W+998*scale+106,d=span*phase,x=W+70-d;
      const width=W/zoom,height=h/vertical;
      const pan=(W-width)*(.5+.5*sin(phase*TAU+.69));
      const top=(h-height)*(id===1 ? .44 : .97);
      c.setTransform(c.canvas.width/width,0,0,c.canvas.height/height,0,0);
      c.translate(-pan,-top);
      c.drawImage(plate,0,0,W,h);
      night(id,t);snow(t,false,h);
      c.save();
      // Дальний берег моста: поезд уходит за ветки у въезда.
      if(id===1)c.clip(bridge);
      if(!lite){
        // Контактный провод проходит по верхней кромке полоза токоприёмника.
        const level=y-scale*227;
        c.fillStyle='#0c152875';c.fillRect(0,level-1,W,2);
        c.fillStyle='#ebe3ce91';c.fillRect(0,level-1,W,.65);
        shine(gold,x+265*scale,level,41,.65,1.8);
      }
      c.translate(x,y);c.scale(scale,scale);
      shine(shadow,482,-1,682,.93,15);
      c.fillStyle='#171822';c.fillRect(462,-37,62,11);
      c.fillStyle='#ae885b';c.fillRect(462,-35,62,2);
      stock(atlas,false,d/scale,t);
      c.save();c.translate(485,0);c.scale(1.055,1.055);
      stock(atlas,true,d/(scale*1.055)+13,t);
      c.restore();
      if(!lite){
        const speed=stop?(1-cos(Math.PI*k/ramp))*.36:(1+brake*cos(p*TAU))*.5;
        for(let j=0;j<20;j++){
          const v=(t*2.15+j*.618)%1;
          const px=(j%2?184:912)+v*(90+12*(j%6));
          shine(ice,px,-v*(19+8*(j%4)),6+v*15,speed*(1-v)*.68);
        }
      }
      c.restore();
      snow(t,true,h);
    };
  }

  const view=document.getElementById('view'),root=document.documentElement;
  const home=Number(document.body.dataset.group)-1;
  if(!view||!lines[home]||!window.IntersectionObserver||!window.ResizeObserver||!window.HTMLDialogElement)return;
  const lite=root.classList.contains('light-device');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),contrast=matchMedia('(forced-colors: active)');
  const key='ot-training:winter:train',skyKey='ot-training:winter:motion';
  const base=new URL('.',document.currentScript.src);
  // До вставки разметки уроков исключаем запрос старого статичного постера.
  root.classList.add('line-enabled');
  function autopilot(){
    if(reduced.matches)return false;
    try{return localStorage.getItem(key)!=='0'&&localStorage.getItem(skyKey)!=='0';}catch{return true;}
  }
  function picture(file){
    const img=new Image();
    img.decoding='async';img.src=new URL(file+'.webp',base).href;
    return img.decode().then(()=>img);
  }
  const glyphs={
    play:'M7 4L20 12 7 20Z',pause:'M8 5V19M16 5V19',close:'M5 5L19 19M5 19L19 5',
    expand:'M9 4H4V9M15 4H20V9M9 20H4V15M15 20H20V15',
    plus:'M16 16L21 21M7 10H13M10 7V13M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0Z',
    minus:'M16 16L21 21M7 10H13M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0Z',
    village:'M2 12L12 3 22 12M5 10V21H19V10M10 21V15H14V21M18 8V5',
    arch:'M2 8H22M2 12H22M4 20a8 8 0 0 1 16 0M5 4V8M12 4V8M19 4V8',
    time:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM12 6V12L16 14',
    train:'M6 17Q4 17 4 14V6Q4 3 8 3H16Q20 3 20 6V14Q20 17 18 17ZM4 11H20M12 3V11M8 14H8.2M16 14H16.2M8 17L4 21M16 17L20 21'
  };
  const icon=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${id==='pause'?3:1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[id]}"/></svg>`;
  function label(button,id,title){
    button.innerHTML=icon(id);button.title=title;button.setAttribute('aria-label',title);
  }
  function mount(panel){
    let dead=false,visible=false,ready=false,playing=autopilot(),loaded=false;
    let scene,small,paint,zoomed=false,zoom=1,vertical=1,version=0;
    let frame=0,timer=0,previous=0,elapsed=0,remaining=Infinity,hidden=false;
    let pressure=0,slow=lite;
    const canvas=document.createElement('canvas'),keys=document.createElement('div'),dialog=document.createElement('dialog');
    panel.classList.remove('line-off');
    keys.className='line-keys';
    keys.innerHTML='<button type="button" class="line-toggle"></button><button type="button" class="line-expand" aria-haspopup="dialog"></button>';
    const open=keys.lastElementChild;
    label(open,'expand','Рассмотреть новогодний поезд');
    dialog.className='line-room';dialog.setAttribute('aria-label','Новогодний экспресс');
    dialog.innerHTML=`<div class="line-head">${icon('train')}<strong>Новогодний экспресс</strong>
        <button type="button" class="line-toggle"></button><button type="button" class="line-zoom"></button><button type="button" class="line-close" autofocus></button>
      </div>
      <div class="line-window"><span class="line-state" role="status"></span></div>
      <div class="line-route" role="group" aria-label="Выберите пейзаж">${lines.map((l,i)=>`<button type="button">${icon(['village','arch','time'][i])}${l.name}</button>`).join('')}</div>`;
    const windowBox=dialog.querySelector('.line-window'),status=windowBox.firstElementChild;
    const zoomBtn=dialog.querySelector('.line-zoom'),close=dialog.querySelector('.line-close');
    const pick=[...dialog.querySelectorAll('.line-route button')];
    const toggle=[keys.firstElementChild,dialog.querySelector('.line-toggle')];
    label(close,'close','Закрыть панораму');
    const describe=()=>{
      for(const b of toggle)label(b,playing?'pause':'play',playing?'Приостановить поезд':'Запустить поезд');
    };
    function fit(){
      if(dead||!scene)return;
      const full=dialog.open;
      const width=(full?windowBox:panel).clientWidth;
      if(!width)return;
      const portrait=full&&width<660&&innerHeight>innerWidth;
      zoom=zoomed?(portrait?2.16:1.65):1;
      vertical=portrait?1:zoom;
      const ratio=(W/lines[scene.id].h)*vertical/zoom;
      if(full)windowBox.style.aspectRatio=String(ratio);
      const size=Math.min(lite?576:full?1440:864,Math.round(width*Math.min(devicePixelRatio||1,lite?1.2:1.7)));
      const height=Math.round(size/ratio);
      if(canvas.width!==size||canvas.height!==height){canvas.width=size;canvas.height=height;}
      paint(scene,elapsed,zoom,vertical);
    }
    // Уведомления о первом размере совпадают с ручной отрисовкой при открытии.
    let lastSize='';
    const resize=new ResizeObserver(()=>{
      const size=[dialog.open,panel.clientWidth,windowBox.clientWidth,innerWidth<innerHeight].join('/');
      if(size!==lastSize){lastSize=size;fit();}
    });
    function halt(){
      clearTimeout(timer);cancelAnimationFrame(frame);frame=timer=previous=0;
    }
    function run(){
      if(!ready||dead||!playing||hidden||document.hidden||(!visible&&!dialog.open)){halt();return;}
      if(!frame&&!timer)frame=requestAnimationFrame(step);
    }
    function step(stamp){
      frame=0;
      const gap=previous?stamp-previous:0;
      if(!slow&&gap<240){
        pressure=Math.max(0,pressure+(gap>72?2:-.5));
        if(pressure>=6)slow=true;
      }
      const delta=Math.min(.1,gap/1000);
      previous=stamp;elapsed+=delta;
      paint(scene,elapsed,zoom,vertical);
      // Ограничиваем цикл на бюджетном устройстве одним проездом. По запросу можно продолжить.
      if(!dialog.open&&lite&&(remaining-=delta)<=0){playing=false;describe();halt();return;}
      timer=setTimeout(()=>{timer=0;run();},slow?53:23);
    }
    function budget(){
      const cycle=lines[home].run+(home===2?1.2:0);
      remaining=cycle-elapsed%cycle;
      if(remaining<.75)remaining+=cycle;
    }
    function setRunning(on){
      playing=on;budget();
      describe();run();
    }
    function updateZoom(on){
      zoomed=on;
      label(zoomBtn,on?'minus':'plus',on?'Общий план':'Крупный план поезда');
      fit();
    }
    function routeButtons(){
      pick.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===scene.id)));
    }
    async function select(id){
      const token=++version;
      const wide=!lite;
      if(scene.id!==id)status.textContent='Загружаем пейзаж…';
      try{
        const atlas=wide&&scene.atlas===small.atlas?picture('express-640'):scene.atlas;
        const plate=!wide&&id===home?small.plate:picture(`line-${id+1}-${wide?1254:576}`);
        const [back,stock]=await Promise.all([plate,atlas]);
        if(dead||token!==version)return;
        if(scene.id!==id)elapsed=0;
        scene={id,plate:back,atlas:stock};
        routeButtons();status.textContent='';fit();
      }catch{
        if(dead||token!==version)return;
        status.textContent=scene.id===id?'':'Пейзаж недоступен. Попробуйте ещё раз.';
      }
    }
    function enlarge(){
      if(!ready||dialog.open)return;
      document.body.append(dialog);
      windowBox.prepend(canvas);dialog.showModal();
      root.classList.add('line-viewing');
      status.textContent='';routeButtons();
      updateZoom(innerWidth<660&&innerHeight>innerWidth);
      if(!lite)select(home);
      run();
    }
    function collapse(){
      if(dead||dialog.open)return;
      root.classList.remove('line-viewing');
      version++;dialog.remove();
      if(scene.id!==home)elapsed=0;
      scene=small;panel.append(canvas);
      updateZoom(false);budget();run();open.focus({preventScroll:true});
    }
    for(const button of toggle)button.addEventListener('click',()=>{
      setRunning(!playing);
      try{localStorage.setItem(key,playing?'1':'0');}catch{}
    });
    function inspect(event){
      if(!ready)return;
      event.preventDefault();enlarge();
    }
    open.addEventListener('click',enlarge);
    panel.addEventListener('click',inspect);
    close.addEventListener('click',()=>dialog.close());
    zoomBtn.addEventListener('click',()=>updateZoom(!zoomed));
    dialog.addEventListener('close',collapse);
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    pick.forEach((b,i)=>b.addEventListener('click',()=>select(i)));

    async function load(){
      if(loaded||dead)return;
      loaded=true;
      try{
        const [plate,atlas]=await Promise.all([picture(`line-${home+1}-576`),picture('express-320')]);
        if(dead)return;
        const ctx=canvas.getContext('2d',{alpha:false});
        if(!ctx)throw Error();
        paint=renderer(ctx,lite);
        scene=small={id:home,plate,atlas};
        fit();
        panel.append(canvas);panel.classList.add('line-running');
        panel.closest('.bench-stop').append(keys);
        resize.observe(panel);resize.observe(windowBox);
        ready=true;
        setRunning(playing);
      }catch{destroy();panel.classList.add('line-off');}
    }
    const observe=new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;
      if(visible)load();
      run();
    });
    function destroy(){
      dead=true;halt();observe.disconnect();resize.disconnect();
      panel.removeEventListener('click',inspect);
      if(dialog.open)dialog.close();
      root.classList.remove('line-viewing');
      dialog.remove();keys.remove();canvas.remove();
      panel.classList.remove('line-running');
    }
    observe.observe(panel);
    return {panel,destroy,setRunning,page(on){hidden=!on;run();}};
  }

  let active;
  function sync(){
    const panel=root.classList.contains('winter')&&!root.classList.contains('save-data')&&!contrast.matches
      ?view.querySelector('.bench-rail'):null;
    if(active?.panel===panel)return;
    active?.destroy();active=panel?mount(panel):null;
  }
  new MutationObserver(sync).observe(view,{childList:true});
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  contrast.addEventListener('change',sync);
  reduced.addEventListener('change',()=>active?.setRunning(autopilot()));
  addEventListener('storage',e=>{if(!e.key||e.key===key||e.key===skyKey)active?.setRunning(autopilot());});
  document.addEventListener('click',e=>{
    if(e.target.closest('.motion-key'))active?.setRunning(autopilot());
  });
  document.addEventListener('visibilitychange',()=>active?.page(!document.hidden));
  addEventListener('pagehide',()=>active?.page(false));
  addEventListener('pageshow',()=>active?.page(true));
  sync();
})();
