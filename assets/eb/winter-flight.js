'use strict';
// Ночная почта. Один пролёт в существующем цикле aurora.js, без собственного таймера.
window.ebWinterValley=({host,plate,light})=>{
  const button=host.querySelector('.festival-key');
  if(!button||!window.Path2D||document.documentElement.classList.contains('save-data'))return;
  const {sin,cos,PI,pow,min,max}=Math;
  const narrow=matchMedia('(max-width:760px)');
  const model=window.ebMiniature?.air;
  const clamp=x=>max(0,min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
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
  const warm=bloom('255,169,48'),moon=bloom('147,215,255');
  function halo(x,y,r,a,texture=warm){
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
  function propeller(t){
    // Эллипс вращения за кормой, короткие шлейфы трёх лопастей.
    g.save();g.translate(-2,461);
    g.fillStyle='#c3863d';g.fillRect(-18,-9,58,18);
    g.translate(-13,0);g.scale(.23,1);g.rotate(t*21);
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
  function lighting(t,posed){
    g.globalCompositeOperation='lighter';
    g.save();
    if(posed){
      g.translate(posed.x,posed.y);g.scale(posed.squeeze,1);g.translate(-1110,-782);
    }
    g.translate(1110,782);g.rotate(.15+.105*sin(.88*t));g.translate(-1110,-782);
    g.drawImage(beam,1110,557,784,450);g.restore();
    if(posed)return;
    halo(1110,782,214,.88);glint(1110,782,107);
    for(let i=0;i<lights.length;i+=light?2:1){
      const [x,y]=lights[i],pulse=pow(.5+.5*cos(t*3.1-i*.43),5);
      halo(x,y,35+52*pulse,.16+.83*pulse);
      if(!light&&pulse>.69)glint(x,y,104*(pulse-.69));
    }
    for(const x of [615,694,794,890,962])halo(x,789,114,.26+.11*cos(4*t-x));
    const flash=pow(.5+.5*sin(3.7*t),10);
    halo(804,195,94,flash);
    const frost=pow(.5+.5*sin(t*1.83),7);
    halo(810,394,230,.12+.5*frost);glint(810,394,144*frost);
    halo(1090+300*sin(t*.71),311,217,.25,moon);
  }

  const ship=new Image(),duration=11.8;
  let time=duration,loaded=false,failed=false,boost=0;
  // На планшете текст растёт относительно панорамы. Поднимаем траекторию над
  // подзаголовком, проверяя фактическую длину строк только при смене геометрии.
  let startX=1000,startY=245,corridor=224;
  function project(){
    const r=plate.getBoundingClientRect();
    if(!r.width)return;
    const right=selector=>{
      const range=document.createRange();
      range.selectNodeContents(host.querySelector(selector));
      return (range.getBoundingClientRect().right-r.left)*1680/r.width;
    };
    startX=narrow.matches?1026:max(966,right('h1')+104);
    startY=narrow.matches?260:338;
    if(narrow.matches){
      const top=host.querySelector('.mini-call')?.getBoundingClientRect().bottom||r.top+56;
      const bottom=host.querySelector('h1').getBoundingClientRect().top;
      corridor=((top+bottom)/2-r.top)*560/r.height;
    }
    if(!narrow.matches&&right('p')>startX-92){
      startY=min(201,(host.querySelector('p').getBoundingClientRect().top-r.top)*560/r.height-72);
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
    canvas.width=canvas.height=1;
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
      time=min(.45,time);plate.append(canvas);
    }
    g.clearRect(800,0,880,400);
    const u=clamp((time-.54)/(duration-.54)),mobile=narrow.matches;
    const x=startX+max(145,1226-startX)*u+640*u*u*u;
    const y=mobile?startY+(corridor-startY)*ease(u/.45)+5*sin(u*12)
      :startY+(151-startY)*ease(u/.64)+9*sin(u*12)-43*ease((u-.71)/.29);
    const w=(64+236*u+216*u*u)*(mobile?1.19:1);
    const fade=ease(u*5.7);
    if(u>.92)canvas.style.opacity=String(1-ease((u-.92)/.08));
    else if(canvas.style.opacity)canvas.style.opacity='';
    g.save();g.clip(sky);
    // Несколько глубин взвешенного снега в потоке за винтом.
    g.globalCompositeOperation='lighter';
    for(let i=1;i<=(light?9:34);i++){
      const a=(i*.618+time*.56)%1;
      const b=1+(i%4);
      const px=x-w*(.49+a*.75),py=y-w*.032+w*a*(.08+.21*sin(9*a+i));
      halo(px,py,b*(1.9-a),fade*(1-a)*.86,i%3?moon:warm);
    }
    g.globalCompositeOperation='source-over';g.globalAlpha=fade;
    g.translate(x,y);g.rotate(-.114+.105*ease(u/.5)+.028*sin(1.72*time));
    g.scale(w/1536,w/1536);g.translate(-768,-512);
    // Сначала виден нос, при проходе под камерой открываются корма и винт.
    const yaw=.86-1.42*ease(u),pitch=.19-.38*ease(u/.69);
    const hull=model?.frame(690,460,{yaw,pitch,span:1660,angle:time*21,time,travel:u*.58,lens:5200});
    if(hull){
      g.drawImage(hull,0,0,1536,1024);
      const z=354*sin(yaw)*cos(pitch)-270*sin(pitch);
      const k=1536/1660/(1-z/5200);
      if(u>.08)lighting(time,{x:768+354*cos(yaw)*k,y:512+(354*sin(yaw)*sin(pitch)+270*cos(pitch))*k,squeeze:cos(yaw)});
    }else{
      propeller(time);
      g.drawImage(ship,0,0,1536,1024);
      if(u>.08)lighting(time);
    }
    g.restore();
    g.save();g.globalCompositeOperation='lighter';
    if(boost>0){
      halo(x,y,w*.81,boost*.38);boost=max(0,boost-dt*1.45);
    }
    const reflected=Math.exp(-(((x-1456)/149)**2));
    halo(1529,141,100,.66*reflected);halo(1560,260,134,.62*reflected);
    g.restore();
  }
  return {launch,stop,tick,get active(){return time<duration;},
    dispose(){resize?.disconnect();ship.onload=ship.onerror=null;stop();restore();}};
};
