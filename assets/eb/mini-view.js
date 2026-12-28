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
    ['Кабина',[104,93,0],-.95,.14,331,232],
    ['Колёса',[129,32,49],-.21,.14,207,110],
    ['Токоприёмник',[296,190,0],-.41,.31,254,144],
    ['Купе',[736,109,38],-.05,.034,85,54]
  ];
  const inside=tree?-1:air?1:4;
  const windows=air?['Штурман','Рубка','Капитан']:['Купе 1 из 5','Купе 2 из 5','Купе 3 из 5','Купе 4 из 5','Купе 5 из 5'];
  const middle=air?1:2;
  let focus=middle;
  const paths={lamp:'M9 18h6m-5 3h4M9 15a7 7 0 1 1 6 0zM10 10l2 2 2-2m-2 2v3',prev:'M15 5L8 12l7 7',next:'M9 5l7 7-7 7',x:'M5 5l14 14M5 19 19 5',pause:'M8 5v14M16 5v14',play:'M7 4v16l13-8Z',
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
  browse.firstElementChild.onclick=()=>select(inside,false,(focus+windows.length-1)%windows.length);
  browse.lastElementChild.onclick=()=>select(inside,false,(focus+1)%windows.length);
  const stage=el('stage'),cuts=[...el('cuts').children],toggle=el('toggle'),turn=el('turn');
  const {min,max,exp,PI}=Math;
  const clamp=(n,lo,hi)=>min(hi,max(lo,n));
  cuts[tree?2:inside].dataset.interior='';
  let mesh,raf=0,next=0,last=0,dead=false,slot=0,clock=0,velocity=0;
  let playing=!lite&&!reduced.matches,rotating=false,slow=lite,load=0,angle=0;
  let camera,goal,bright=false,litAt=-5;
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
  function select(index,instant=false,windowIndex=middle){
    focus=windowIndex;
    slot=index;
    const interior=index===inside&&!poster;
    heading.textContent=interior?windows[focus]:title;
    if(interior&&mesh){if(!browse.isConnected)stage.append(browse);}
    else browse.remove();
    const [,point,yaw,pitch,w,h]=shots[index];
    rotating=false;velocity=0;
    goal=[...point,yaw,pitch,w,h,1];
    if(interior&&focus!==middle){
      const offset=focus-middle;
      goal=air?[790+offset*100.67,227,86,offset*.026,.058,170,102,1]:
        [736+offset*58,109,38,.037*offset,.04,85,54,1];
    }
    if(!camera||instant||reduced.matches)camera=goal.slice();
    else camera[3]=yaw+Math.atan2(Math.sin(camera[3]-yaw),Math.cos(camera[3]-yaw));
    cuts.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
    if(poster){
      poster.alt=title+' — '+shots[index][0];
      poster.src='assets/eb/mini-'+(tree?'spruce':air?'air':'train')+'-'+index+'.webp?v=261229b';
      return;
    }
    controls();request();
  }
  function halt(){
    cancelAnimationFrame(raf);raf=next=last=0;
  }
  function request(){
    if(!mesh||dead||document.hidden||!dialog.open)return;
    next=0;
    if(!raf)raf=requestAnimationFrame(draw);
  }
  function fit(){
    if(!mesh)return;
    const {canvas}=mesh;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    const dpr=min(max(devicePixelRatio||1,1.3),lite?1.5:1.75,Math.sqrt((lite?380000:2160000)/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);request();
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
    load=max(0,load+(dt>.085?1:-.3));if(load>4)slow=true;
    if(playing){
      clock+=dt;angle+=dt*(air?8.2:3.1);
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
    const span=max(w,h*canvas.width/canvas.height)/zoom;
    renderer.render({span,target:[x,y,z],yaw,pitch,time:clock,angle,track:!air&&!tree,joy:bright?(!playing||reduced.matches?5:clock-litAt):-1,
      sway:(air||tree)?0:.32*Math.sin(angle),travel:tree?0:air?clock*.014:angle*.022,
      lens:max(tree?1440:air?1520:840,w*2.7),exposure:1});
    if(playing||active||velocity||rotating){
      const interval=1000/(tree?(slow?15:active?45:30):slow?24:active?60:40);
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
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp});
    velocity=0;orbit(0,0);
  };
  stage.onpointermove=e=>{
    const p=pointers.get(e.pointerId);
    if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y,dt=e.timeStamp-p.t;
    const distance=pointers.size===2?separation():0;
    p.x=e.clientX;p.y=e.clientY;p.t=e.timeStamp;
    if(distance){zoom(separation()/distance);velocity=0;return;}
    if(pointers.size!==1)return;
    const delta=-dx*PI/max(245,stage.clientWidth*.64);
    orbit(delta,dy*3/max(375,stage.clientHeight));
    p.velocity=dt>0?clamp(delta*1000/dt,-3,3):0;
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    const p=pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if(p&&e.type==='pointerup'&&!pointers.size&&!reduced.matches&&e.timeStamp-p.t<75){
      velocity=p.velocity||0;request();
    }
  };
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();zoom(exp(-clamp(e.deltaY,-150,150)*.0019));
  },{passive:false});
  stage.ondblclick=e=>{if(!browse.contains(e.target))select(slot,false,focus);};
  dialog.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const keys={ArrowLeft:()=>orbit(-.19,0),ArrowRight:()=>orbit(.19,0),ArrowUp:()=>orbit(0,.14),
      ArrowDown:()=>orbit(0,-.14),'+':()=>zoom(1.25),'=':()=>zoom(1.25),'-':()=>zoom(.8),Home:()=>select(0)};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();e.stopPropagation();keys[e.key]();}
  });
  const visibility=()=>{halt();request();};
  const calm=()=>{if(reduced.matches){playing=rotating=false;velocity=0;litAt=-5;controls();request();}};
  const resize=new ResizeObserver(fit);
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
  toggle.onclick=()=>{playing=!playing;if(!playing){rotating=false;litAt=-5;}controls();request();};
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
    stage.replaceChildren(poster,text);dialog.classList.add('unavailable');
    select(slot);
  }
  build().then(result=>{
    if(dead)return;
    if(!result){failure();return;}
    mesh=result;
    const {canvas}=mesh;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',title+'. Вращение стрелками, масштаб клавишами плюс и минус.');
    stage.replaceChildren(canvas);
    if(slot===inside)stage.append(browse);
    resize.observe(stage);fit();
    canvas.addEventListener('webglcontextlost',()=>{if(!dead)failure();},{once:true,signal:controller.signal});
  }).catch(failure);
  return {close};
};
