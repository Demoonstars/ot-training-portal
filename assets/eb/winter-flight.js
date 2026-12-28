'use strict';
// Ночная почта. Один пролёт в существующем цикле aurora.js, без собственного таймера.
window.ebWinterValley=({host,plate,light})=>{
  const button=host.querySelector('.festival-key');
  if(!button||!window.Path2D||document.documentElement.classList.contains('save-data'))return;
  const {sin,cos,PI,pow,min,max}=Math;
  const narrow=matchMedia('(max-width:760px)');
  const model=window.ebMiniature?.air;
  const clamp=x=>max(0,min(1,x));
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  if(!g)return;
  // Координаты фрагмента панорамы 1680 × 560. Слева от x=800 нет ни одного пикселя траектории.
  const scale=light ? .5 : 1.15;
  canvas.width=canvas.height=1;
  canvas.className='airship';
  Object.assign(canvas.style,{right:'0',top:'0',width:(880/16.8)+'%',height:(400/5.6)+'%'});
  // Контур ближних лап. Гондола скрывается за хвоей, тёплый отсвет остаётся на снегу.
  const spruce=[[800,0],[1493,0],[1497,19],[1521,22],[1531,40],[1548,31],[1556,51],[1575,47],
    [1603,10],[1630,5],[1599,51],[1597,73],[1635,57],[1622,80],[1580,91],[1567,90],
    [1544,100],[1520,106],[1499,138],[1517,133],[1502,158],[1520,145],[1521,165],[1546,147],
    [1544,165],[1573,141],[1585,141],[1576,157],[1599,145],[1592,175],[1600,193],[1632,155],
    [1617,206],[1598,220],[1568,234],[1546,242],[1545,250],[1521,262],[1507,293],[1514,290],
    [1504,320],[1523,298],[1534,313],[1550,288],[1577,278],[1548,337],[1537,360],[1567,324],
    [1569,354],[1595,318],[1609,400],[800,400]];
  const sky=new Path2D();
  for(const [x,y] of spruce)sky.lineTo(x,y);
  sky.closePath();

  const original=button.innerHTML,oldLabel=button.title;
  button.innerHTML=`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 26 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10c3-8 19-7 19 0s-16 8-19 0Zm1-2L2 5v10l4-3m4 4 1 4h6l1-4M5 10h19M18 5q5 5 0 10"/></svg><span><span class="festival-verb">Зимний </span>полёт</span>`;
  button.title='Зимний полёт — запустить дирижабль и зажечь огни';
  button.setAttribute('aria-label',button.title);
  function restore(){
    button.innerHTML=original;button.title=oldLabel;button.setAttribute('aria-label',oldLabel);
  }
  // Две текстуры света для всех огней, включая отражение на позолоте.
  function bloom(rgb){
    const c=document.createElement('canvas');c.width=c.height=72;
    const k=c.getContext('2d'),v=k.createRadialGradient(36,36,0,36,36,36);
    for(const [t,a] of [[0,1],[.08,.94],[.17,.54],[.38,.22],[1,0]])
      v.addColorStop(t,'rgba('+rgb+','+a+')');
    k.fillStyle=v;k.fillRect(0,0,72,72);
    return c;
  }
  const warm=bloom('255,169,48'),moon=bloom('147,215,255'),ice=bloom('242,251,255');
  // Полутень на склоне. Буфер занимает лишь нижнюю часть кадра и существует
  // только во время пролёта. Угол света отсчитывается от луны (1437,71).
  const night=bloom('1,10,26');
  const treeGlow=[[1529,133,66],[1567,103,54],[1618,249,84],[1539,277,59],[1593,312,37]];
  const ground=document.createElement('canvas'),slope=ground.getContext('2d');
  Object.assign(ground.style,{right:'0',bottom:'0',width:(800/16.8)+'%',height:(160/5.6)+'%'});
  ground.width=ground.height=1;
  const bank=new Path2D('M900 568 L987 532 1095 507 1168 489 1303 481 1446 453 1559 411 1680 410V560Z');
  function shadow(x,y,w,alpha){
    if(!slope||!ground.isConnected)return;
    slope.clearRect(880,400,800,160);
    // Удалённая тень расплывается, а близкий борт перекрывает больше света.
    const height=clamp((418-y)/310);
    const projected=x+(x-1437)*height*.33;
    const factor=alpha*clamp((projected-928)/164)*clamp((1720-projected)/132);
    if(factor<.002)return;
    slope.save();slope.clip(bank);
    slope.translate(projected,518-(projected-1200)*.208);
    slope.rotate(-.207);
    const radius=w*(.59+.11*height);
    slope.globalAlpha=factor*.69;
    slope.drawImage(night,-radius,-61,radius*2,122);
    slope.globalAlpha=factor*.38;
    slope.drawImage(night,-radius*.57,-29,radius*1.14,58);
    slope.globalCompositeOperation='lighter';
    slope.globalAlpha=factor*.27;
    slope.drawImage(warm,(x-projected)+w*.07,-27,w*.78,56);
    if(!light){
      slope.globalAlpha=factor*.47;
      slope.drawImage(warm,(x-projected)+w*.31,-11,w*.29,13);
    }
    slope.restore();
  }
  // Пропуски между ветками уводят корпус за хвою. Полосу полутени
  // и мягкий край готовим один раз, вне цикла движения.
  let needles;
  function pineEdge(){
    const c=document.createElement('canvas');
    c.width=216;c.height=400;
    const p=c.getContext('2d');
    p.translate(-1464,0);p.lineJoin=p.lineCap='round';
    p.beginPath();
    for(let i=1;i<spruce.length-1;i++)p.lineTo(...spruce[i]);
    for(const [w,a] of [[14,.14],[7,.27],[3,.61]]){
      p.strokeStyle='rgba(0,0,0,'+a+')';p.lineWidth=w;p.stroke();
    }
    for(let i=2;i<spruce.length-1;i++){
      const [x,y]=spruce[i-1],[u,v]=spruce[i];
      if(v<y)continue;
      for(let j=0;j<12;j++){
        const k=(i*701+j*163)%123/123,q=sin(i*4.31+j*6.92);
        const a=x+(u-x)*k,b=y+(v-y)*k;
        p.globalAlpha=.58+.38*q;
        p.beginPath();p.moveTo(a,b);p.lineTo(a-4-4*q,b+4+5*q);p.stroke();
      }
    }
    return c;
  }
  function halo(x,y,r,a,texture=warm){
    if(a<.002)return;
    g.globalAlpha=clamp(a);g.drawImage(texture,x-r,y-r,2*r,2*r);
  }
  function glint(x,y,r){
    if(r<1)return;
    g.globalAlpha=.88;g.fillStyle='#fffee6';g.beginPath();
    g.moveTo(x-r,y);g.lineTo(x-3,y-3);g.lineTo(x,y-r*.79);g.lineTo(x+3,y-3);
    g.lineTo(x+r,y);g.lineTo(x+3,y+3);g.lineTo(x,y+r*.79);g.lineTo(x-3,y+3);g.fill();
  }
  // Положение колб на оригинале 1536 × 1024, независимые фазы вдоль провисающего шнура.
  const lights=[[225,458],[258,446],[289,442],[314,467],[356,488],[408,495],[459,491],
    [509,470],[552,444],[609,444],[644,468],[686,484],[933,482],[972,466],[1005,443],
    [1068,444],[1111,469],[1158,484],[1207,486],[1257,481],[1298,461],[1332,438]];
  // В запасном WebP свет уже запечён в стёклах. Рамы и нижние перила
  // перекрывают силуэты. У 3D-модели своя рубка и своя перспектива.
  const panes=new Path2D(),crew=new Path2D(
    'M-19 25Q-18 9-14 8L-7 5 -8 1Q-15-10-9-17Q-1-24 8-17L13-15 9-13 9-9 12-5 9-4Q10 1 5 1L5 5Q17 7 18 18L20 26Z'
  );
  for(const mid of [696,792,888]){
    panes.moveTo(mid-30,811);panes.lineTo(mid-30,784);
    panes.bezierCurveTo(mid-30,746,mid+30,746,mid+30,784);
    panes.lineTo(mid+30,811);panes.closePath();
  }
  function cabin(t,fade){
    g.save();g.clip(panes);
    g.globalAlpha=fade*.9;
    g.fillStyle='#281314';
    const lean=sin(1.7*t+.33*sin(4*t));
    g.save();g.translate(884+4*lean,788+1.5*lean);g.rotate(.085*lean);
    g.fill(crew);
    // Отблеск на фуражке и рукав у приборной панели.
    g.strokeStyle='#ffae56';g.lineWidth=2;
    g.beginPath();g.moveTo(-8,-18);g.quadraticCurveTo(0,-24,10,-16);g.stroke();
    g.strokeStyle='#311716';g.lineWidth=7;
    g.beginPath();g.moveTo(11,14);g.lineTo(23,18);g.lineTo(33,8+lean*7);g.stroke();
    g.restore();
    // Второй человек проходит из среднего окна в кормовое, за переплётом.
    const step=ease((t-4.1)/3.3),walk=sin(step*PI);
    g.translate(803-112*step,792+walk*2.7*sin(step*9*PI)+1.2*sin(2*t));
    g.scale(-.89,.91);g.rotate(.053*sin(t*2.4));g.fill(crew);
    g.restore();
  }
  function propeller(t){
    // Эллипс вращения за кормой, короткие шлейфы трёх лопастей.
    g.save();g.translate(-2,461);
    g.fillStyle='#c3863d';g.fillRect(-18,-9,58,18);
    g.translate(-13,0);g.scale(.23,1);g.rotate(t);
    for(let i=0;i<3;i++){
      g.rotate(2*PI/3);
      g.fillStyle='#bf7724';g.beginPath();
      g.moveTo(-26,0);g.quadraticCurveTo(-55,-156,0,-184);
      g.quadraticCurveTo(59,-184,24,-14);g.fill();
      g.beginPath();g.arc(0,0,175,-2.31,-1.62);g.strokeStyle='#ffecb78c';g.lineWidth=7;g.stroke();
    }
    g.restore();
  }
  // Рассеяние фары в морозном воздухе. Готовим один раз, с мягкими краями.
  const beam=document.createElement('canvas');
  beam.width=216;beam.height=124;
  const lamp=beam.getContext('2d');
  const rays=lamp.createLinearGradient(0,0,216,0);
  rays.addColorStop(0,'#ffecaca8');rays.addColorStop(.24,'#ffcb6852');rays.addColorStop(1,'#ffbc5f00');
  lamp.fillStyle=rays;lamp.globalAlpha=.085;
  for(let n=0;n<17;n++){
    const r=6+n*3.4;
    lamp.beginPath();lamp.moveTo(0,58);lamp.lineTo(216,62-r);lamp.lineTo(216,62+r);
    lamp.lineTo(0,66);lamp.fill();
  }
  // Шарниры луча и центр вихря рассчитываются той же перспективной проекцией,
  // что в mini-light. При повороте носа к зрителю луч укорачивается.
  // Опорные точки переживают весь пролёт, в кадре меняются только координаты.
  const prop={x:0,y:461,k:1},head={x:1110,y:782,k:1},end={x:1890,y:894};
  const rotor={mesh:true},lens={mesh:true},aim={mesh:true};
  const options={span:1660,scene:4,lens:5200};
  const windows=[615,694,794,890,962];
  function projectPoint(out,dx,dy,sy,cy,sp,cp){
    const depth=dx*sy*cp+dy*sp,k=1536/1660/(1-depth/5200);
    out.x=768+dx*cy*k;out.y=512+(dx*sy*sp-dy*cp)*k;out.k=k;
    return out;
  }
  function lighting(t,start,end,face,alpha){
    g.globalCompositeOperation='lighter';
    g.save();
    g.translate(start.x,start.y);
    g.rotate(Math.atan2(end.y-start.y,end.x-start.x));
    const length=Math.hypot(end.x-start.x,end.y-start.y);
    const strength=alpha*(.58+.42*face);
    g.globalAlpha=strength;
    g.drawImage(beam,0,-184*start.k,length,368*start.k);
    // Снежинки становятся видны только в толще луча.
    if(!light)for(let i=1;i<=16;i++){
      const a=(i*.382+t*(.31+i*.014))%1;
      const h=(.94+.23*sin(i*8.15+t))*sin(i*1.6+t*(1+.06*i))*(1-a);
      halo(length*(1-a),h*56,4+i%4,strength*.76*sin(a*PI),ice);
    }
    g.restore();
    halo(start.x,start.y,208*start.k,alpha*(.13+.48*face));
    if(start.mesh)return;
    halo(1110,782,214,.88);glint(1110,782,107);
    for(let i=0;i<lights.length;i+=light?2:1){
      const [x,y]=lights[i],pulse=pow(.5+.5*cos(t*3.1-i*.43),5);
      halo(x,y,35+52*pulse,.16+.83*pulse);
      if(!light&&pulse>.69)glint(x,y,104*(pulse-.69));
    }
    for(const x of windows)halo(x,789,96,.17+.075*cos(4*t-x));
    const flash=pow(.5+.5*sin(3.7*t),10);
    halo(804,195,94,flash);
    const frost=pow(.5+.5*sin(t*1.83),7);
    halo(810,394,230,.12+.5*frost);glint(810,394,144*frost);
    halo(1090+300*sin(t*.71),311,217,.25,moon);
  }

  // Отсвет на стойках опоры и заснеженных лапах появляется ровно тогда,
  // когда луч проходит через них. Для каждого плана своя ширина пучка.
  const crystals=Array.from({length:light?6:23},(_,i)=>{
    const z=.42+.58*((i*11)%23)/22;
    return {z,fall:47+98*z*z,r:2.2+z**3*6.5};
  });
  function illuminate(source,tip,x,y,tilt,offset,fade){
    const w=offset*1536;
    const dx=offset*cos(tilt),dy=offset*sin(tilt);
    const ox=x+dx*(source.x-768)-dy*(source.y-512);
    const oy=y+dy*(source.x-768)+dx*(source.y-512);
    const vx=(tip.x-source.x)*dx-(tip.y-source.y)*dy;
    const vy=(tip.x-source.x)*dy+(tip.y-source.y)*dx;
    if(vx<1)return;
    const tangent=vy/vx;
    // Тёплые отражения повторяют уклон стального уголка.
    const h=oy+tangent*(1225-ox),k=clamp((1225-ox)/vx);
    const power=fade*4*k*(1-k);
    if(power>.01&&h>84&&h<390){
      for(let side=-1;side<=1;side+=2){
        const px=1225+side*(23+.108*(h-170)),py=h+(px-1225)*tangent;
        if(px<ox)continue;
        g.save();g.translate(px,py);g.rotate(-side*.108);
        g.globalAlpha=power*.44;g.drawImage(warm,-14,-44,28,88);
        g.globalAlpha=power*.69;g.drawImage(ice,-2.3,-17,4.6,34);
        g.restore();
      }
    }
    for(const [a,b,r] of treeGlow){
      const u=(a-ox)/vx;
      if(u<=0||u>=1)continue;
      const distance=oy+vy*u-b;
      const weight=Math.exp(-((distance/(22+35*u))**2))*fade*(1-u*u)*ease(u*8);
      if(weight<.01)continue;
      g.save();g.translate(a,b);g.rotate(-.43);
      g.globalAlpha=.77*weight;
      g.drawImage(warm,-r,-r*.53,r*2,r*1.06);
      g.globalAlpha=.47*weight;
      g.drawImage(ice,-r*.58,-r*.1,r*1.16,r*.2);
      g.restore();
    }
    // Ближняя взвесь проходит и перед корпусом. Крупинки в конусе
    // прожектора загораются и гаснут по мере удаления от оси луча.
    const breeze=21*sin(time*.78)+9*sin(time*1.6);
    for(let i=0;i<crystals.length;i++){
      const {z,fall,r}=crystals[i];
      const px=821+(i*137+time*31*z+z*(38+breeze+9*sin(i+time*2)))%829;
      const py=(i*349+time*fall)%424-12;
      if(py+3*r<0||py-3*r>400)continue;
      const lift=ease((px-ox)/39)*ease((ox+vx-px)/64);
      const overlap=lift*clamp(1-Math.abs(py-oy-(px-ox)*tangent)/38);
      const near=clamp(1-((px-x)/(w*.62))**2-((py-y)/(w*.33))**2);
      const a=fade*(.21+.53*overlap+.28*near)*(.85+.15*sin(i+time*3));
      g.globalAlpha=a;g.drawImage(ice,px-r,py-r-z,2*r,2*r+2*z);
      if(overlap>.09)halo(px,py,r*2.7,a*.69*overlap);
    }
  }

  const ship=new Image(),duration=11.8;
  let time=duration,loaded=false,failed=false,boost=0;
  // На планшете текст растёт относительно панорамы. Поднимаем траекторию над
  // подзаголовком, проверяя фактическую длину строк только при смене геометрии.
  let startX=1000,startY=245,corridor=224,capacity=350,tight=false;
  function project(){
    const r=plate.getBoundingClientRect();
    if(!r.width)return;
    const right=selector=>{
      const range=document.createRange();
      range.selectNodeContents(host.querySelector(selector));
      return (range.getBoundingClientRect().right-r.left)*1680/r.width;
    };
    if(narrow.matches){
      // На телефоне пролетаем между паузой, кнопкой 3D и заголовком. Запас
      // учитывает нос, гондолу и корму даже в крайних положениях при крене.
      const top=host.querySelector('.mini-call')?.getBoundingClientRect().bottom||r.top+56;
      const bottom=host.querySelector('h1').getBoundingClientRect().top;
      const gap=(bottom-top)*560/r.height;
      const pause=host.querySelector('.motion-key')?.getBoundingClientRect();
      startX=pause?max(975,(pause.right-r.left)*1680/r.width+108):1026;
      capacity=max(126,min(488,(gap-16)*1.59));
      corridor=min(277,(top-r.top)*560/r.height+gap*.47);
      startY=corridor+min(34,gap*.12);
    }else{
      startX=max(971,right('h1')+124);
      tight=right('p')>startX-121;
      startY=tight?min(190,(host.querySelector('p').getBoundingClientRect().top-r.top)*560/r.height-72):334;
    }
  }
  const resize=window.ResizeObserver?new ResizeObserver(()=>{if(time<duration)project();}):null;
  resize?.observe(host);
  ship.decoding='async';
  ship.onload=()=>{loaded=true;};
  ship.onerror=()=>{failed=true;stop();restore();};
  function launch(){
    if(failed)return;
    if(time<duration-.5){boost=1;return;}
    if(time<duration)stop();
    if(!ship.src)ship.src='assets/eb/winter-zeppelin'+(light?'-lite':'')+'.webp';
    model?.warm(null,true);
    project();time=boost=0;
  }
  function stop(){
    time=duration;canvas.remove();model?.cool();
    // Убираем и буфер, пока посетитель работает с программами ниже.
    canvas.style.opacity='';canvas.width=canvas.height=1;
    ground.remove();ground.width=ground.height=1;
  }
  function tick(dt){
    if(time>=duration)return;
    time+=dt;
    if(time>=duration){stop();return;}
    if(!loaded){
      // На медленной сети не запускать бесконечную перерисовку в ожидании изображения.
      if(time>4)stop();
      return;
    }
    if(!canvas.isConnected){
      canvas.width=Math.round(880*scale);canvas.height=Math.round(400*scale);
      g.scale(scale,scale);g.translate(-800,0);
      if(slope){
        const k=light ? .25 : .5;
        ground.width=800*k;ground.height=160*k;
        slope.scale(k,k);slope.translate(-880,-400);
        plate.append(ground);
      }
      if(!light)needles??=pineEdge();
      time=min(.45,time);plate.append(canvas);
    }
    g.clearRect(800,0,880,400);
    const u=clamp((time-.18)/(duration-.18)),mobile=narrow.matches;
    const climb=ease(u/.53),pass=ease((u-.39)/.56);
    // В начале видим нос над долиной. По мере сближения растут и угловой
    // размер, и скорость. Мягкое изменение дифферента опережает подъём.
    const wind=sin(1.07*time+.4)+.43*sin(1.83*time-.6);
    const x=startX+(1220-startX)*u+135*u*u+490*u**4;
    const y=mobile?startY+(corridor-startY)*climb+3.1*wind
      :startY+((tight?144:151)-startY)*climb+6*wind+pass*22;
    const w=mobile?84+(capacity-84)*ease((u+.11)/.83)
      :86+370*ease(1.12*u)+106*u*u;
    const fade=ease(u*6.4),endFade=1-ease((u-.916)/.084);
    shadow(x,y,w,fade*endFade);
    if(u>.916)canvas.style.opacity=String(endFade);
    if(!fade)return;
    const yaw=.96-1.6*ease((u-.04)/.96)+.026*sin(.83*time);
    const pitch=.115-.312*ease(u/.68)+.016*cos(1.19*time);
    const tilt=(mobile?-.036:-.118)*(1-climb)+.018*sin(time*1.07-1.09)
      +.008*sin(1.83*time-1.63)+.022*sin(pass*PI);
    // Умеренные обороты уменьшают стробоскопический эффект при редких кадрах.
    const angle=(light?9.5:13.2)*time+1.48*climb+.37*sin(1.14*time);
    const backlight=Math.exp(-(((x-1437)/(w*.47))**2+((y-w*.066-71)/(w*.26))**2));
    options.yaw=yaw;options.pitch=pitch;options.angle=angle;options.time=time;
    options.exposure=.8+.23*climb+.07*pass-.14*backlight;options.travel=u*.45;
    const hull=model?.frame(690,460,options);
    const sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch);
    const hub=hull?projectPoint(rotor,-748,74,sy,cy,sp,cp):prop;
    const source=hull?projectPoint(lens,354,-270,sy,cy,sp,cp):head;
    const tip=hull?projectPoint(aim,1160,-383,sy,cy,sp,cp):end;
    const face=hull?ease((yaw+.09)/.85):.4;
    const beamAlpha=ease((u-.08)*9);
    g.save();
    // Пока борт, луч и рассеянный свет не доходят до ближней хвои,
    // граница самого холста уже отсекает всё за пределами неба.
    if(x+w*1.12>1480||backlight>.04)g.clip(sky);
    if(!light&&backlight>.04){
      g.globalCompositeOperation='lighter';
      halo(1437,71,159,backlight*.53,moon);
    }
    g.save();
    g.translate(x,y);g.rotate(tilt);g.scale(w/1536,w/1536);g.translate(-768,-512);
    // Тёплая взвесь у окон. За кормой свободные кристаллы закручиваются
    // в струе от винта и постепенно рассеиваются в холодной дымке.
    g.globalCompositeOperation='lighter';
    halo(799,777,411,fade*.16);
    for(let i=1;i<=(light?9:32);i++){
      const a=(i*.618+time*(.54+.014*(i%9)))%1;
      const phase=i*4.32+a*7.7+time*.65;
      const swirl=(65+(i%6)*16+128*a)*hub.k;
      const px=hub.x-(a*1030*cy+swirl*sy*sin(phase))*hub.k;
      const py=hub.y+swirl*cos(phase)+a*(181+92*a-900*sy*sp);
      const alpha=fade*ease(6*a)*pow(1-a,1.8);
      halo(px,py,6+(i%5)*2,alpha*.67,i%5?moon:warm);
      if(!light)halo(px,py,2.4+i%4,alpha*.84,ice);
    }
    g.globalCompositeOperation='source-over';g.globalAlpha=fade;
    if(hull)g.drawImage(hull,0,0,1536,1024);
    else{
      propeller(angle);
      g.drawImage(ship,0,0,1536,1024);
      if(w>127)cabin(time,fade*ease((w-127)/82));
    }
    g.restore();
    // Плотный корпус даже вдали не просвечивает. На прогалине между
    // хребтами контраст снижает воздушная дымка, при сближении она исчезает.
    g.globalCompositeOperation='source-atop';
    if(climb<1){
      g.globalAlpha=(1-climb)*.39;
      g.fillStyle='#6d9fc6';g.fillRect(x-w,y-w*.61,2*w,1.22*w);
    }
    if(backlight>.04){
      halo(1437,71,119,.51*backlight,moon);
      halo(1437,71,62,.36*backlight,ice);
    }
    if(!light&&x+w*.5>1410){
      // Затенение борта перед уходом за еловую ветку.
      halo(1586,111,203,.58,night);halo(1564,287,145,.47,night);
    }
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(w/1536,w/1536);g.translate(-768,-512);
    if(u>.08)lighting(time,source,tip,face,beamAlpha);
    g.restore();
    if(needles&&x+w*.54>1464){
      g.globalCompositeOperation='destination-out';g.globalAlpha=1;
      g.drawImage(needles,1464,0);
    }
    g.restore();
    g.save();g.globalCompositeOperation='lighter';
    if(boost>0){
      halo(x,y,w*.81,boost*.38);boost=max(0,boost-dt*1.45);
    }
    // Луч сначала проходит по хвое, затем огни гондолы дают второй,
    // тёплый и более широкий отсвет на заснеженных лапах переднего плана.
    if(u>.08)illuminate(source,tip,x,y,tilt,w/1536,beamAlpha);
    const reflected=Math.exp(-(((x-1501)/163)**2));
    halo(1529,141,100,.46*reflected);halo(1560,260,134,.57*reflected);
    g.restore();
  }
  return {launch,stop,tick,get active(){return time<duration;},
    dispose(){resize?.disconnect();ship.onload=ship.onerror=null;stop();restore();}};
};
