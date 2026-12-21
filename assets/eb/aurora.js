'use strict';
// Сцены над обложками. Вся геометрия задана в пикселях исходного рисунка.
// Изображение и его слои масштабируются вместе, без чтения размеров в каждом кадре.
(()=>{
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const still=matchMedia('print, (forced-colors: active)');
  const light=root.classList.contains('light-device');
  const saveKey='ot-training:winter:motion';
  const {sin,cos,PI,abs,sqrt,exp,min,max,random}=Math;
  const tau=2*PI;
  const clamp=x=>max(0,min(1,x));

  function layer(parent,name,w,h,res=1){
    const c=document.createElement('canvas');
    c.width=Math.round(w*res);
    c.height=Math.round(h*res);
    c.className=name;
    const g=c.getContext('2d',light&&name==='light'?{willReadFrequently:true}:undefined);
    if(!g)return null;
    g.scale(c.width/w,c.height/h);
    if(parent)parent.append(c);
    return g;
  }
  function seed(v){
    return ()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296);
  }
  function dot(g,x,y,r){
    g.beginPath();
    g.arc(x,y,r,0,tau);
    g.fill();
  }
  function stroke(g,x,y,u,v,color,width){
    g.strokeStyle=color;
    g.lineWidth=width;
    g.beginPath();
    g.moveTo(x,y);
    g.lineTo(u,v);
    g.stroke();
  }

  // Мягкое свечение и четыре луча изготавливаются один раз, не внутри цикла отрисовки.
  function halo(warm){
    const g=layer(null,'',96,96);
    const ramp=g.createRadialGradient(48,48,0,48,48,48);
    const colors=warm?['#fffde8','#ffedaa','#ffa928a8','#ff861343','#ff720000']:
      ['#f7ffff','#d1f6ff','#96dfff9c','#4bb4ff36','#679bff00'];
    [0,.061,.16,.41,1].forEach((at,i)=>ramp.addColorStop(at,colors[i]));
    g.fillStyle=ramp;
    g.fillRect(0,0,96,96);
    g.fillStyle=warm?'#fff5b8b5':'#eaffffd6';
    g.beginPath();
    g.moveTo(48,13);
    for(let i=1;i<8;i++){
      const a=i*PI/4,r=i%2?2.3:i%4?21:35;
      g.lineTo(48+r*sin(a),48-r*cos(a));
    }
    g.fill();
    return g.canvas;
  }
  let gold,ice;
  function shine(g,x,y,r,opacity,sprite=gold){
    g.globalAlpha=clamp(opacity);
    g.drawImage(sprite,x-r,y-r,2*r,2*r);
  }

  // Короткая еловая лапа в окне. Леска огней проходит между передними и задними побегами.
  const wire=[[1334,44],[1368,68],[1413,86],[1460,87],[1506,114],[1530,155]];
  let spray;
  function* spruce(){
    const g=layer(null,'',260,210,light?1:2);
    g.translate(-1280,0);
    const rand=seed(417);
    g.lineCap='round';
    function twig(x,y,u,v,front){
      stroke(g,x,y,u,v,'#130f0a',5.5);
      stroke(g,x-1,y-1,u,v,'#735439',2.1);
      const dx=u-x,dy=v-y,len=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
      // Два ряда игл с разным наклоном, светлой кромкой и инеем на верхней стороне.
      for(let side of [-1,1]){
        for(let i=0;i<len*.89;i++){
          const t=i/(len*.89),bx=x+t*dx,by=y+t*dy;
          const ang=a+side*(.4+rand()*.83-.28*t);
          const length=(9+rand()*19)*(1-.36*t)*(front?1:.95);
          const ex=bx+cos(ang)*length,ey=by+sin(ang)*length;
          const upper=ey<by;
          let heat=0;
          for(const [lx,ly] of wire){
            const d=(ex-lx)**2+(ey-ly)**2;
            if(d<1450)heat=max(heat,1-d/1450);
          }
          const k=(.38+rand()*.66)*(upper?1:.72)*(front?1:.7);
          const tint='rgb('+[19*k+142*k*heat,69*k+56*k*heat,65*k-22*k*heat].map(Math.round)+')';
          stroke(g,bx,by,ex,ey,'#020f14df',2.1);
          stroke(g,bx-.4,by-.4,ex,ey,tint,1.42);
          if(rand()>.36)stroke(g,bx*.52+ex*.48,by*.52+ey*.48-.6,ex,ey-.5,
            heat>.47?'#ffe6a495':'#a0d4db80',.63);
          if(upper&&rand()>.42){
            g.fillStyle=heat>.38?'#ffebc1c9':'#cfeaffc2';
            dot(g,ex,ey,.4+rand()*.95);
            if(rand()>.5)stroke(g,ex,ey,ex*.76+bx*.24,ey*.76+by*.24,'#bddfff99',1.25);
          }
        }
      }
    }
    for(const v of [[1555,-5,1371,71],[1500,-7,1329,13],[1487,7,1378,41],[1556,18,1421,115],
      [1554,15,1490,144],[1550,90,1538,183],[1480,20,1413,70]]){twig(...v,false);yield;}
    for(const [color,w] of [['#211207',2.7],['#a6834c',1]]){
      g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(1295,-7);
      for(const [x,y] of wire)g.quadraticCurveTo(x-20,y-12,x,y-9);
      g.lineTo(1543,174);g.stroke();
    }
    for(const v of [[1502,-8,1401,20],[1569,-12,1459,75],[1533,-4,1503,82],[1562,55,1526,127]]){twig(...v,true);yield;}
    for(const [x,y] of wire){
      stroke(g,x,y-9,x,y-4,'#352714',5);
      stroke(g,x-1,y-8,x-1,y-5,'#e2b665',1);
      g.fillStyle='#ffae3c';
      dot(g,x,y,4.2);
      g.fillStyle='#fff9dc';
      dot(g,x-.8,y-.6,3);
    }
    spray=g.canvas;
  }

  // Профиль вертикального луча. Цвет меняется от зелёной нижней кромки до синего неба.
  function ray(stops){
    const g=layer(null,'',4,180),gradient=g.createLinearGradient(0,0,0,180);
    stops.forEach(([p,c])=>gradient.addColorStop(p,c));
    g.fillStyle=gradient;
    g.fillRect(0,0,4,180);
    return g.canvas;
  }
  let curtains;
  function northernLights(g,t){
    curtains??=[
      ray([[0,'#8461fb00'],[.25,'#7851ec1a'],[.5,'#098bde43'],[.72,'#00cbba89'],[.818,'#40ffc8ed'],[.87,'#0fd59f65'],[1,'#23bccc00']]),
      ray([[0,'#3228f900'],[.33,'#474bc536'],[.65,'#337dd878'],[.81,'#40ecd7df'],[.91,'#2ba5d335'],[1,'#398dff00']])
    ];
    const step=light?6:3;
    for(let i=0;i<2;i++){
      const n=i?258:454,x0=i?856:734;
      for(let x=0;x<n;x+=step){
        const u=x/n,slide=u*12+t*.51+i;
        const fold=sin(slide+.92*sin(slide*.62-t*.23));
        const wave=sin(5.3*u-t*.36+i*1.5);
        const y=(i?245:218)-(i?70:154)*u+23*wave+fold*(i?8:17);
        const h=(i?80:150)+26*sin(slide*2.35)+31*wave+14*sin(x*.31+t);
        const energy=.52+.28*fold+.16*sin(33*u+wave*3+t*.7)+.09*sin(.45*x-t);
        g.globalAlpha=clamp((i? .62:.87)*sin(PI*u)*energy);
        g.drawImage(curtains[i],x+x0,y-.82*h,step+.7,h);
      }
    }
  }

  // Две фары движутся по изгибам дороги в долине.
  const road=[[915,395],[946,399],[961,405],[922,412],[954,418],[958,423],[924,435],[884,443],
    [862,450],[860,454],[869,461],[910,471],[948,479],[991,494],[1017,506],[1012,512],[984,522]];
  function headlights(g,t){
    const p=(t*.54+7)%(road.length-1),i=Math.floor(p),f=p-i;
    const [x,y]=road[i],[u,v]=road[i+1],r=5+.49*p;
    shine(g,x+f*(u-x),y+f*(v-y),r,clamp(min(p,16-p)),ice);
  }

  const cab=[
    ...wire.map(([x,y])=>[x,y,34]),
    [1336,420,39],[1361,339,41],[1408,338,32],[1460,339,40],[1492,375,31],
    [1478,474,38],[1408,497,49],[1486,297,33],[1459,205,20],[1531,288,26],
    [992,301,12],[1015,323,12],[1034,328,16],[1054,275,14],[1061,289,12],[1068,326,15],
    [1315,319,11],[1320,293,13],[1326,303,13],[1227,324,26],[1243,324,22],[1270,323,18],
    [1289,361,19],[1090,404,17],[1419,445,25],[1443,449,14]
  ];
  const forest=[
    [1551,29,53],[1660,118,62],[1596,199,47],[1667,267,51],[1540,422,51],[1637,532,58],
    [1617,340,36],[1631,376,25],[1574,479,32],[1567,512,16],[1640,77,22],
    [1062,461,18],[1031,464,16],[1082,468,14],[996,469,18],[941,428,12],[912,395,9]
  ];
  function lamps(g,lights,t,boost){
    lights.forEach(([x,y,r],i)=>{
      const pulse=sin(i*1.73-t*1.71+.45*sin(i+t));
      const k=clamp(.43+.41*pulse+.18*sin(i*8-t*2.5)+boost);
      shine(g,x,y,r*(.66+.78*k),.16+.84*k);
    });
  }
  function atmosphere(globe,g){
    const rand=seed(711);
    const stars=Array.from({length:globe?14:38},()=>[
      globe?1010+rand()*266:734+rand()*731,globe?106+rand()*120:12+rand()*166,
      rand()*8+5,rand()*tau
    ]);
    const flakes=Array.from({length:light?15:36},()=>[rand()*1000,rand()*575,rand()*1.7+.53,rand()*6]);
    return (t,kick=0)=>{
      g.clearRect(globe?820:640,0,globe?720:1040,globe?550:560);
      if(!globe){
        northernLights(g,t);
        headlights(g,t);
        shine(g,1437,71,97,.26+.1*sin(t*.71),ice);
      }
      lamps(g,globe?cab:forest,t,kick);
      for(const [x,y,r,phase] of stars){
        const alpha=sin(t*1.21+phase);
        if(alpha>.24)shine(g,x,y,r,(alpha-.24)*.87,ice);
      }
      if(globe){
        // Дальний план и отражение на латунной полосе основания.
        for(const [x,y,r,p] of flakes){
          const yy=(y+t*(10+5*r))%276;
          const xx=1152+(x-500)*.32+8*sin(p+t*.65);
          if((xx-1152)**2+(yy-172)**2>35800)continue;
          g.globalAlpha=clamp(.65*sin(yy/276*PI));
          g.fillStyle='#ddf7ff';dot(g,xx,yy+64,.6+r*.56);
        }
        const glint=144*sin(t*.71);
        shine(g,1152+glint,404-glint*glint*.00037,21,.24+.12*sin(t)+kick);
        shine(g,1305,129,28,.32+.24*sin(t)+kick,ice);
        shine(g,1009,99,29,.26+.18*sin(t*1.51)+kick,ice);
        shine(g,981,458,22,.24+.19*sin(t*.82)+kick);
        shine(g,1288,397,19,.3+.2*sin(t*.97)+kick);
      }else{
        g.fillStyle='#fffded';
        for(const [x,y,r,p] of flakes){
          const yy=(y+t*(12+r*14))%575;
          g.globalAlpha=clamp(.38+.24*sin(t+p));
          dot(g,652+x+15*sin(yy*.014+p),yy-5,r*.86);
        }
      }
      g.globalAlpha=1;
    };
  }

  // Стекло имеет радиус 202, но снежинки движутся внутри сферы радиуса 195.
  // Вращение воды после толчка затухает, тяжёлые хлопья оседают быстрее.
  function snow(g){
    const balls=[];
    const R=195;
    let elapsed=9,side=1;
    g.translate(208,208);
    function kick(){
      side=-side;
      const count=light?156:370;
      while(balls.length<count){
        const a=tau*random(),r=123*sqrt(random());
        balls.push({x:r*cos(a),z:r*sin(a),y:104+random()*26,
          size:.63+random()**3*1.72,phase:tau*random(),spin:random()*2-1});
      }
      for(const p of balls){
        const floor=clamp((p.y+55)/120);
        p.vx=(39+random()*166)*side+random()*235-118;
        p.vz=(random()-.5)*431;
        p.vy=(1-floor)*(90+random()*180)-floor*(205+random()*733);
        p.lag=elapsed>7? .19*random():0;
      }
      elapsed=0;
    }
    function step(dt){
      elapsed+=dt;
      const swirl=side*exp(-1.5*elapsed),drag=exp(-2.2*dt);
      for(const p of balls){
        if(p.lag>0){p.lag-=dt;continue;}
        const roll=p.phase+elapsed*(2+p.spin);
        p.vx=drag*p.vx+dt*(41*sin(roll)-3.7*p.y*swirl);
        p.vz=drag*p.vz+dt*(47*cos(roll)-2*p.x*swirl);
        p.vy=drag*p.vy+dt*(84+p.size*44+3.7*p.x*swirl);
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
        const d2=p.x*p.x+p.y*p.y+p.z*p.z;
        if(d2>R*R){
          const s=R/sqrt(d2);
          p.x*=s;p.y*=s;p.z*=s;
          const normal=max(0,(p.x*p.vx+p.y*p.vy+p.z*p.vz)/(R*R))*1.28;
          p.vx-=normal*p.x;p.vy-=normal*p.y;p.vz-=normal*p.z;
        }
        const bed=124+p.z*.12;
        if(p.y>bed){p.y=bed;p.vy=0;p.vx*=.6;p.vz*=.6;}
      }
    }
    function draw(dt){
      while(dt>0){const d=min(dt,1/60);step(d);dt-=d;}
      g.clearRect(-208,-208,416,364);
      if(elapsed>7.5){balls.length=0;return;}
      g.save();
      // Два независимых ограничения исключают следы на подставке и за ободком.
      g.beginPath();g.arc(0,0,197,0,tau);g.clip();
      g.beginPath();g.rect(-200,-200,400,341);g.clip();
      for(const p of balls){
        if(p.lag>0)continue;
        const x=p.x,y=p.y,depth=(p.z+R)/(R*2);
        // В задней половине шара снег скрывается за горами, лесом и домиком.
        if(p.z<-40&&y>5+24*sin(x*.047))continue;
        const alpha=clamp((124+p.z*.12-y)/15)*clamp((7.5-elapsed)*1.6);
        if(!alpha)continue;
        const r=p.size*(.6+depth*.8),shineAt=sin(p.phase+elapsed*4.4);
        g.fillStyle=p.spin>.86?'#ffe9b9':depth<.38?'#c4e7ff':'#f6fcff';
        g.globalAlpha=clamp((.59+depth*.41+.14*shineAt)*alpha);
        if(r>2.45){
          g.globalAlpha*=.25;dot(g,x,y,r*1.76);g.globalAlpha*=2.6;
        }
        dot(g,x,y,r);
        if(shineAt>.94&&r>1.3&&!light)shine(g,x,y,6*r,alpha*(shineAt-.94)*12,ice);
      }
      // Отражение движется вдоль стекла, не сдвигая ни пейзаж, ни буквы.
      if(elapsed<1.6){
        const decay=exp(-2.8*elapsed),a=3.98+side*.4*sin(elapsed*10)*decay;
        g.lineWidth=3.6;
        g.strokeStyle='#efffff';
        g.globalAlpha=decay*.76;
        g.beginPath();g.arc(0,0,185,a-.21,a+.35);g.stroke();
        shine(g,185*cos(a),185*sin(a),62,decay,ice);
        shine(g,183*cos(3*PI-a),183*sin(3*PI-a),48,decay);
      }
      g.restore();
    }
    return {draw,kick,get active(){return elapsed<=7.5;},get glow(){return .52*exp(-3*elapsed);}};
  }

  function motion(){
    try{
      const value=localStorage.getItem(saveKey);
      if(value!=null)return value==='1';
    }catch{}
    return !root.classList.contains('save-data');
  }
  function mount(host){
    const globe=host.classList.contains('globe'),box=host.querySelector('.snow-air');
    const plate=document.createElement('div');
    plate.className='plate';
    const ratio=light? .42:.76;
    const lamps=layer(plate,'light',globe?720:1040,globe?550:560,ratio);
    const glass=globe&&layer(plate,'drift',416,364,light? .78:1.35);
    if(!lamps||(globe&&!glass))return;
    const tree=globe&&layer(plate,'bough',260,210,light?1:2);
    // Раскладываем генерацию хвои на короткие фрагменты. Повторно используем готовый рисунок.
    const build=tree&&!spray?spruce():null;
    let branchFrame=0,painted=false;
    function branch(){
      branchFrame=0;
      if(!tree||painted||!visible||document.hidden)return;
      const limit=performance.now()+(light?3:6);
      while(!spray){
        build.next();
        if(performance.now()>=limit)break;
      }
      if(spray){
        tree.drawImage(spray,0,0,260,210);
        painted=true;
      }else branchFrame=requestAnimationFrame(branch);
    }
    // Свечение добавляется поверх хвои, снег имеет свой независимый слой.
    plate.append(lamps.canvas);
    if(glass)plate.append(glass.canvas);
    gold??=halo(true);ice??=halo(false);
    lamps.translate(globe?-820:-640,0);
    const paint=atmosphere(globe,lamps),flakes=glass&&snow(glass);
    const key=document.createElement('button');
    key.type='button';key.className='motion-key';
    key.setAttribute('aria-label','Анимация обложки');
    const trigger=host.querySelector('.let-snow');
    let running=motion(),manual=false,visible=false,last=0,sceneTime=0,nextLight=0,frame=0,timer=0;
    function stop(){
      clearTimeout(timer);
      cancelAnimationFrame(branchFrame);
      cancelAnimationFrame(frame);
      timer=frame=last=0;
    }
    function allowed(){
      return visible&&!document.hidden&&host.isConnected&&(running||(manual&&flakes?.active));
    }
    function request(){
      if(allowed()&&!frame)frame=requestAnimationFrame(tick);
    }
    function tick(now){
      frame=0;
      if(!allowed())return;
      const dt=last?min((now-last)/1000,.085):0;
      last=now;
      if(running)sceneTime+=dt;
      if(running&&now>=nextLight){
        paint(sceneTime,flakes?.glow);
        nextLight=now+(light?87:38);
      }
      if(flakes?.active){
        flakes.draw(dt);
        if(!flakes.active){
          manual=false;
          glass.canvas.classList.remove('fall');
          host.classList.remove('shaken');
        }
      }
      if(!allowed())return;
      // Ограничиваем число пробуждений, даже если экран поддерживает 120 Гц.
      const wait=flakes?.active?(light?23:9):light?93:43;
      timer=setTimeout(request,wait);
    }
    function sync(){
      stop();
      if(tree&&!painted&&visible&&!document.hidden)branchFrame=requestAnimationFrame(branch);
      key.setAttribute('aria-pressed',String(running));
      key.title=running?'Приостановить анимацию обложки':'Оживить обложку';
      request();
    }
    key.onclick=()=>{
      running=!running;
      manual=false;
      try{localStorage.setItem(saveKey,running?'1':'0');}catch{}
      sync();
    };
    if(trigger)trigger.onclick=()=>{
      manual=!running;
      flakes.kick();
      glass.canvas.classList.add('fall');
      host.classList.add('shaken');
      const badge=trigger.querySelector('.shake-hint svg');
      badge?.animate?.([{transform:'rotate(0)'},{transform:'rotate(-19deg)'},{transform:'rotate(15deg)'},{transform:'rotate(-8deg)'},{transform:'rotate(0)'}],{duration:420});
      sync();
    };
    box.replaceChildren(plate);
    host.querySelector(globe?'.cover-copy .actions':'.sky-copy').append(key);
    host.classList.add('live');
    if(!running)paint(0);
    const observer=new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;
      sync();
    });
    observer.observe(box);
    sync();
    return {host,sync,update(){running=motion();manual=false;sync();},dispose(){
      stop();observer.disconnect();
      key.remove();
      box.replaceChildren();
      host.classList.remove('live','shaken');
      if(trigger)trigger.onclick=null;
    }};
  }

  if(!window.IntersectionObserver||!CSS.supports('width','1cqw'))return;
  let scene,target;
  // Сначала показываем статичную страницу. Даже при прямом переходе к якорю
  // ниже обложки не инициализируем холсты за пределами экрана.
  const enter=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.target!==target||!entry.isIntersecting||scene)continue;
      enter.unobserve(target);
      scene=mount(target);
    }
  });
  function reset(){
    enter.disconnect();target=null;
    scene?.dispose();scene=null;
  }
  function refresh(){
    const host=root.classList.contains('winter')&&!reduced.matches&&!still.matches?document.querySelector('.sky'):null;
    if(host===target)return;
    reset();
    target=host;
    if(host)enter.observe(host);
  }
  const observer=new MutationObserver(refresh);
  observer.observe(root,{attributes:true,attributeFilter:['class']});
  const view=document.getElementById('view');
  if(view)observer.observe(view,{childList:true});
  for(const query of [reduced,still])query.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',()=>scene?.sync());
  addEventListener('storage',e=>{if(!e.key||e.key===saveKey)scene?.update();});
  addEventListener('pagehide',reset);
  addEventListener('pageshow',refresh);
  refresh();
})();
