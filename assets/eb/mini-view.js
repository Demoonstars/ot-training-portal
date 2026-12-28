'use strict';
// Крупные планы задаются точками в пространстве модели. Орбита проходит вокруг
// выбранного узла, и при смене ракурса цель следует за камерой без скачка.
window.ebMiniView=({air,tree=false,lite,trigger,build,done})=>{
  const root=document.documentElement,controller=new AbortController();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const hasTrain=root.classList.contains('line-viewing');
  const dialog=document.createElement('dialog');
  const title=tree?'Новогодняя ель':air?'Полярный дирижабль':'Новогодний экспресс';
  const narrow=innerWidth<620;
  // Название, точка, азимут, угол подъёма, ширина и высота кадра.
  const shots=tree?[
    ['Общий вид',[0,473,0],.13,.09,812,1190],
    ['Хвоя',[32,454,181],.16,.11,394,290],
    ['Игрушки',[-72,216,287],-.35,-.054,252,174],
    ['Звезда',[0,939,0],-.25,.083,239,184],
    ['Подарки',[15,104,161],.08,.27,490,300]
  ]:air?[
    ['Общий вид',[771,476,0],.49,.12,1680,945],
    ['Рубка',[790,226,82],.04,.046,366,180],
    ['Орнамент',[805,603,221],.14,.11,521,388],
    ['Винт',[123,572,0],-.9,.24,784,749],
    ['Фара',[1097,248,4],.54,.038,338,217]
  ]:[
    ['Общий вид',[488,68,0],narrow?-.82:-.52,narrow ? .39 : .23,1158,462],
    ['Дед Мороз',[98,114,61],-.22,.066,61,44],
    ['Колёса',[129,32,49],-.21,.14,207,110],
    ['Токоприёмник',[296,190,0],-.41,.31,254,144],
    ['Купе',[736,109,38],-.05,.034,85,54],
    ['Кабина',[104,93,0],-.93,.133,314,220]
  ];
  const inside=tree?-1:air?1:4;
  const windows=air?['Штурман','Рубка','Капитан']:['Купе 1 из 5','Купе 2 из 5','Купе 3 из 5','Купе 4 из 5','Купе 5 из 5'];
  const middle=air?1:2;
  let focus=middle,opposite=false;
  const far=air?['Второй пилот','Рубка','Навигатор']:['Купе 5','Купе 3','Купе 1'];
  const paths={people:'M3 8V5a2 2 0 012-2h3m8 0h3a2 2 0 012 2v3M3 16v3a2 2 0 002 2h3m8 0h3a2 2 0 002-2v-3M7 17a5.4 5.4 0 0110 0M15 9a3 3 0 11-6 0 3 3 0 016 0Z',side:'M5 8h14l-4-4M19 16H5l4 4',snow:'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3.3 7l17.4 10M3.8 10.6l4.1-1.1-1.1-4M20.2 13.4l-4.1 1.1 1.1 4M20.7 7 3.3 17M20.2 10.6l-4.1-1.1 1.1-4M3.8 13.4l4.1 1.1-1.1 4',lamp:'M9 18h6m-5 3h4M9 15a7 7 0 1 1 6 0zM10 10l2 2 2-2m-2 2v3',prev:'M15 5L8 12l7 7',next:'M9 5l7 7-7 7',x:'M5 5l14 14M5 19 19 5',pause:'M8 5v14M16 5v14',play:'M7 4v16l13-8Z',
    plus:'M4 12h16M12 4v16',minus:'M4 12h16',spin:'M20 5v6h-6 M4 19v-6h6 M20 11a8 8 0 0 0-14-4 M4 13a8 8 0 0 0 14 4',
    home:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5'};
  const svg=name=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const control=(name,action,label)=>`<button type="button" class="mini-${action}" title="${label}" aria-label="${label}">${svg(name)}</button>`;
  dialog.className=tree?'mini-room spruce-room':'mini-room';
  dialog.setAttribute('aria-labelledby','mini-title');
  dialog.innerHTML=`<div class="mini-top"><span class="mini-edition">3D</span><strong id="mini-title">${title}</strong>
    ${control('x','close','Закрыть модель')}</div>
    <div class="mini-stage"><div role="status">Собираем модель…</div></div>
    <div class="mini-tools">
      ${control('pause','toggle','Пауза')}${control('spin','turn','Вращать модель по кругу')}
      <span class="mini-tip">Потяните, чтобы повернуть</span>
      ${control('minus','out','Отдалить')}${control('home','home','Исходный ракурс')}${control('plus','in','Приблизить')}
    </div>
    <div class="mini-cuts" role="group" aria-label="Крупные планы">${shots.map(([label])=>`<button type="button">${label}</button>`).join('')}</div>`;
  const el=name=>dialog.querySelector('.mini-'+name);
  const heading=dialog.querySelector('#mini-title');
  heading.setAttribute('aria-live','polite');
  const browse=document.createElement('div');
  browse.className='mini-browse';
  browse.innerHTML=control('prev','prev',air?'Предыдущее окно':'Предыдущее купе')+
    control('next','next',air?'Следующее окно':'Следующее купе');
  const switchSide=document.createElement('button');
  switchSide.type='button';switchSide.className='mini-side';
  switchSide.innerHTML=svg('side')+'<span>Другой борт</span>';
  switchSide.title='Посмотреть с другой стороны';switchSide.setAttribute('aria-label',switchSide.title);
  switchSide.onclick=()=>select(inside,false,opposite?middle:1,!opposite);
  // Портреты — отдельные точки той же орбиты. Для каждой позиции известны
  // окно и сторона, к которым возвращаемся, выйдя из режима крупного плана.
  // Название, X, азимут, номер окна, противоположный борт.
  const {min,max,exp,PI}=Math;
  const people=tree?[]:air?[
    ['Капитан',904,-.24,2],['Штурман',672,.24,0],
    ['Навигатор',672,PI-.24,2,true],['Второй пилот',904,PI+.24,0,true]
  ]:[
    ['Дед Мороз',98,-.126,-1],
    ['Купе 1',611,.21,0],['Купе 2',686,-.21,1],['Купе 3',727,.28,2],['Купе 3',745,-.28,2],
    ['Купе 4',802,-.2,3],['Купе 5',844,.22,4],['Купе 5',861,PI+.2,0,true],
    ['Купе 3',728,PI-.2,1,true],['Купе 1',628,PI+.21,2,true]
  ];
  // Порядок обхода окон отличается от порядка скелетов в модели.
  const seats=air?[0,1,3,2]:[9,0,1,2,3,4,5,8,7,6];
  let portrait=-1;
  const aim=[0,0,0];
  const portraits=document.createElement('button');
  portraits.type='button';portraits.className='mini-people';
  portraits.innerHTML=svg('people')+'<span>Портреты</span>';
  portraits.title=air?'Портреты экипажа':'Портреты машиниста и пассажиров';
  portraits.setAttribute('aria-label',portraits.title);
  portraits.setAttribute('aria-pressed','false');
  portraits.onclick=()=>{
    if(portrait>=0){select(slot,false,focus,opposite);return;}
    const match=people.findIndex(([,,,i,far=false])=>i===focus&&far===opposite);
    showPerson(slot===inside&&match>=0?match:0);
  };
  function showPerson(i){
    const [,,,index,reverse=false]=people[i];
    select(index<0?1:inside,false,index,reverse,i);
  }
  const step=i=>{
    if(portrait>=0){showPerson((portrait+i+people.length)%people.length);return;}
    const n=(opposite?far:windows).length;
    select(inside,false,(focus+n+i)%n,opposite);
  };
  browse.firstElementChild.onclick=()=>step(-1);
  browse.lastElementChild.onclick=()=>step(1);
  const stage=el('stage'),cuts=[...el('cuts').children],toggle=el('toggle'),turn=el('turn');
  const clamp=(n,lo,hi)=>min(hi,max(lo,n));
  cuts[tree?2:inside].dataset.interior='';
  if(!tree&&!air)cuts[1].dataset.frost='';
  let mesh,raf=0,next=0,last=0,dead=false,slot=0,clock=0,velocity=0;
  let playing=!lite&&!reduced.matches,rotating=false,slow=lite,load=0,angle=0;
  let camera,goal,bright=false,litAt=-5,flakeAt=-9,brief=false;
  function snow(){
    if(!tree||reduced.matches||poster||!mesh)return;
    if(!playing){brief=true;playing=true;controls();}
    flakeAt=clock;request();
  }
  if(tree){
    const lamp=document.createElement('button');
    lamp.className='mini-illumination';lamp.type='button';
    lamp.innerHTML=svg('lamp')+'<span>Огни</span>';
    lamp.title='Усилить свет гирлянды';
    lamp.setAttribute('aria-label',lamp.title);lamp.setAttribute('aria-pressed','false');
    lamp.onclick=()=>{
      bright=!bright;litAt=playing&&!reduced.matches?clock:-5;
      lamp.setAttribute('aria-pressed',String(bright));request();
    };
    const button=document.createElement('button');
    button.className='mini-snow';button.type='button';button.title='Стряхнуть снег с веток';
    button.setAttribute('aria-label',button.title);
    button.innerHTML=svg('snow')+'<span>Стряхнуть снег</span>';
    button.onclick=snow;
    el('top').insertBefore(button,el('close'));
    el('top').insertBefore(lamp,el('close'));
  }
  const pointers=new Map();
  let poster;
  function controls(){
    const label=playing?'Приостановить движение':'Запустить движение';
    dialog.classList.toggle('mini-idle',!playing);
    toggle.title=label;toggle.setAttribute('aria-label',label);
    toggle.innerHTML=svg(playing?'pause':'play');
    turn.setAttribute('aria-pressed',String(rotating));
  }
  function select(index,instant=false,windowIndex=middle,reverse=false,person=-1){
    if(camera&&portrait>=0&&camera[7]>1&&goal[7]>1){
      for(let j=0;j<3;j++)camera[j]=aim[j];
    }
    slot=index;
    portrait=person;
    const closeup=portrait>=0;
    dialog.classList.toggle('mini-portrait',closeup);
    portraits.setAttribute('aria-pressed',String(closeup));
    if(!tree){
      browse.firstElementChild.setAttribute('aria-label',closeup?'Предыдущий портрет':air?'Предыдущее окно':'Предыдущее купе');
      browse.lastElementChild.setAttribute('aria-label',closeup?'Следующий портрет':air?'Следующее окно':'Следующее купе');
    }
    const interior=index===inside&&!poster;
    opposite=interior&&reverse;
    focus=opposite?Math.min(windowIndex,far.length-1):windowIndex;
    heading.textContent=interior?(opposite?far:windows)[focus]:!air&&!tree&&index===1?'Дед Мороз':title;
    if((interior||closeup)&&mesh){
      if(!browse.isConnected)stage.append(browse);
      if(closeup)switchSide.remove();
      else if(!switchSide.isConnected)el('top').insertBefore(switchSide,el('close'));
      switchSide.setAttribute('aria-pressed',String(opposite));
    }else{browse.remove();switchSide.remove();}
    const [,point,yaw,pitch,w,h]=shots[index];
    rotating=false;velocity=0;
    goal=[...point,yaw,pitch,w,h,1];
    if(closeup){
      const [name,x,y]=people[portrait],side=opposite?-1:1;
      heading.textContent=name+' · '+(portrait+1)+'/'+people.length;
      goal=air?[x,233.5,side*80,y,.035,41,39,1]:interior?
        [x,112,side*35,y,.039,18.3,17.4,1]:[99.46,117.4,64,y,.046,32.4,28,1];
    }else if(opposite){
      const offset=(1-focus)*(air?1:2);
      goal=air?[790+offset*100.67,227,-86,PI-.026*offset,.058,focus===1?366:170,focus===1?180:102,1]:
        [736+offset*58,109,-38,PI-.037*offset,.04,85,54,1];
    }else if(interior&&focus!==middle){
      const offset=focus-middle;
      goal=air?[790+offset*100.67,227,86,offset*.026,.058,170,102,1]:
        [736+offset*58,109,38,.037*offset,.04,85,54,1];
    }
    if(!camera||instant||reduced.matches)camera=goal.slice();
    else camera[3]=goal[3]+Math.atan2(Math.sin(camera[3]-goal[3]),Math.cos(camera[3]-goal[3]));
    cuts.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
    if(poster){
      poster.alt=title+' — '+shots[index][0];
      poster.src='assets/eb/mini-'+(tree?'spruce':air?'air':'train')+'-'+index+'.webp?v=261230d';
      return;
    }
    controls();request();
  }
  function halt(){
    cancelAnimationFrame(raf);raf=next=last=0;
  }
  function request(){
    if(!mesh||dead||document.hidden||!dialog.open)return;
    if(!raf){next=0;raf=requestAnimationFrame(draw);}
  }
  // На длинной серии запоздавших кадров уменьшаем только разрешение 3D.
  // Интерфейс остаётся резким. Порог восстановления выше, чем порог снижения,
  // чтобы при неровном темпе не приходилось постоянно пересоздавать буфер.
  let detail=1,steady=0,interval=0;
  function fit(schedule=true){
    if(!mesh)return;
    const {canvas}=mesh;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    const dpr=detail*min(max(devicePixelRatio||1,1.18),lite?1.44:1.62,Math.sqrt((lite?335000:1550000)/(w*h)));
    const width=Math.round(w*dpr),height=Math.round(h*dpr);
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    if(schedule)request();
  }
  function draw(now){
    raf=0;
    if(dead||document.hidden||!mesh)return;
    // При замедлении процессора системный таймер может опаздывать на 100+ мс.
    // На промежуточных кадрах только сверяем срок, не обращаясь к WebGL.
    if(now+.65<next){raf=requestAnimationFrame(draw);return;}
    const {canvas,renderer}=mesh;
    if(renderer.lost()){failure();return;}
    const dt=last?min(.12,(now-last)/1000):1/60;
    last=now;
    if(interval&&dt>.001*max(52,interval*1.52)){
      load++;steady=0;
    }else{
      load=max(0,load-.38);steady+=dt;
    }
    if(load>=6){
      load=steady=0;slow=true;
      if(detail>.71){detail=max(.7,detail*.84);fit(false);}
    }else if(steady>9&&detail<1){
      steady=0;detail=min(1,detail+.1);
      if(detail===1)slow=lite;
      fit(false);
    }
    if(playing){
      clock+=dt;angle+=dt*(air?8.2:3.1);
      if(brief&&clock-flakeAt>=4){playing=brief=false;controls();}
    }
    if(rotating)goal[3]+=dt*.28;
    if(Math.abs(velocity)>.02){goal[3]+=dt*velocity;velocity*=exp(-5*dt);}else velocity=0;
    let active=false;
    const k=reduced.matches?1:1-exp(-dt*(pointers.size?41:7.8));
    for(let i=0;i<goal.length;i++){
      const delta=goal[i]-camera[i];
      if(Math.abs(delta)<(i<3 ? .05 : .0006))camera[i]=goal[i];
      else{camera[i]+=delta*k;active=true;}
    }
    const [x,y,z,yaw,pitch,w,h,zoom]=camera;
    // При переезде между купе и кабиной на мгновение показываем кузов.
    const slide=tree?0:air?min(172,Math.abs(goal[0]-x)*1.6):min(108,Math.abs(goal[0]-x)*.53);
    const orbitRoom=slot===inside||portrait>=0?Math.sin(goal[3]-yaw)**2*(air?262:154):0;
    const span=max(w,h*canvas.width/canvas.height)/zoom+slide+orbitRoom;
    aim[0]=x;aim[1]=y;aim[2]=z;
    const face=portrait>=0&&goal[7]>1?seats[portrait]:-1;
    renderer.render({span,target:aim,face,zoom,yaw,pitch,time:clock,angle,track:!air&&!tree,
      flurry:clock-flakeAt,snow:!reduced.matches,joy:bright?(!playing||reduced.matches?5:clock-litAt):-1,
      sway:(air||tree)?0:.32*Math.sin(angle),travel:tree?0:air?clock*.014:angle*.022,
      lens:max(tree?1440:air?1520:840,w*2.7),exposure:1});
    if(playing||active||velocity||rotating){
      const moving=active||pointers.size||velocity||rotating;
      interval=1000/(slow?(moving?30:tree?20:24):moving?60:tree?30:40);
      next=next>now-interval?next+interval:now+interval;
      raf=requestAnimationFrame(draw);
    }else next=last=0;
  }
  function zoom(factor){
    goal[7]=clamp(goal[7]*factor,.58,air?6:8);
    request();
  }
  function orbit(dx,dy){
    if(rotating){rotating=false;controls();}
    goal[3]+=dx;goal[4]=clamp(goal[4]+dy,-1.47,1.47);
    request();
  }
  function separation(){
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y)||1;
  }
  stage.onpointerdown=e=>{
    if(e.button!==0||!mesh||browse.contains(e.target))return;
    stage.setPointerCapture(e.pointerId);
    if(pointers.size)for(const p of pointers.values())p.tap=false;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp,travel:0,tap:!pointers.size});
    velocity=0;orbit(0,0);
  };
  stage.onpointermove=e=>{
    const p=pointers.get(e.pointerId);
    if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y,dt=e.timeStamp-p.t;
    const distance=pointers.size===2?separation():0;
    p.x=e.clientX;p.y=e.clientY;p.t=e.timeStamp;
    p.travel+=Math.abs(dx)+Math.abs(dy);
    if(distance){zoom(separation()/distance);velocity=0;return;}
    if(pointers.size!==1)return;
    const delta=-dx*PI/max(245,stage.clientWidth*.64);
    orbit(delta,dy*3/max(375,stage.clientHeight));
    p.velocity=dt>0?clamp(delta*1000/dt,-3,3):0;
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    const p=pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if(tree&&p?.tap&&p.travel<7&&e.type==='pointerup'&&clock-flakeAt>.65)snow();
    if(p&&e.type==='pointerup'&&!pointers.size&&!reduced.matches&&e.timeStamp-p.t<75){
      velocity=p.velocity||0;request();
    }
  };
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();zoom(exp(-clamp(e.deltaY,-150,150)*.0019));
  },{passive:false});
  stage.ondblclick=e=>{if(!tree&&!browse.contains(e.target))select(slot,false,focus,opposite);};
  dialog.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const keys={ArrowLeft:()=>orbit(-.19,0),ArrowRight:()=>orbit(.19,0),ArrowUp:()=>orbit(0,.14),
      ArrowDown:()=>orbit(0,-.14),'+':()=>zoom(1.25),'=':()=>zoom(1.25),'-':()=>zoom(.8),Home:()=>select(0)};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();e.stopPropagation();keys[e.key]();}
  });
  const visibility=()=>{halt();request();};
  const calm=()=>{if(reduced.matches){playing=brief=rotating=false;velocity=0;litAt=-5;flakeAt=-9;controls();request();}};
  const resize=new ResizeObserver(()=>fit());
  function close(){
    if(dead)return;
    dead=true;controller.abort();halt();resize.disconnect();
    document.removeEventListener('visibilitychange',visibility);
    reduced.removeEventListener('change',calm);
    dialog.close();dialog.remove();
    root.classList.remove('mini-open');
    if(!hasTrain)root.classList.remove('line-viewing');
    if(trigger.isConnected)trigger.focus({preventScroll:true});
    done();
  }
  dialog.addEventListener('close',close);
  dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
  el('close').onclick=close;
  el('home').onclick=()=>select(0);
  el('out').onclick=()=>zoom(.76);el('in').onclick=()=>zoom(1/.76);
  turn.onclick=()=>{rotating=!rotating;velocity=0;controls();request();};
  toggle.onclick=()=>{brief=false;playing=!playing;if(!playing){rotating=false;litAt=-5;}controls();request();};
  cuts.forEach((b,j)=>b.onclick=()=>select(j));
  document.addEventListener('visibilitychange',visibility);
  reduced.addEventListener('change',calm);
  root.classList.add('mini-open','line-viewing');
  document.body.append(dialog);dialog.showModal();
  select(0,true);
  function failure(){
    if(dead||poster)return;
    halt();resize.disconnect();mesh=null;
    poster=new Image();poster.decoding='async';
    const text=document.createElement('div');
    text.setAttribute('role','status');
    text.textContent='Вращение недоступно. Выберите ракурс внизу.';
    poster.onerror=()=>{text.textContent='Не удалось загрузить вид. Проверьте соединение.';};
    portraits.remove();
    stage.replaceChildren(poster,text);dialog.classList.add('unavailable');
    select(slot);
  }
  build().then(result=>{
    if(dead)return;
    if(!result){failure();return;}
    mesh=result;
    mesh.textures?.then(()=>{if(!dead)request();});
    const {canvas}=mesh;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',title+'. Вращение стрелками, масштаб клавишами плюс и минус.');
    stage.replaceChildren(canvas);
    if(!tree)el('top').insertBefore(portraits,el('close'));
    if(slot===inside)select(inside,true,focus,opposite);
    resize.observe(stage);fit();
    canvas.addEventListener('webglcontextlost',()=>{if(!dead)failure();},{once:true,signal:controller.signal});
  }).catch(failure);
  return {close};
};
