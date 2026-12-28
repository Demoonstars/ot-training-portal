'use strict';
// Сцены над обложками. Вся геометрия задана в пикселях исходного рисунка.
// Изображение и его слои масштабируются вместе, без чтения размеров в каждом кадре.
(()=>{
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const still=matchMedia('print, (forced-colors: active)');
  const light=root.classList.contains('light-device');
  const saveKey='ot-training:winter:motion';
  let greeted=false;
  const {sin,cos,PI,abs,sqrt,exp,min,max,random}=Math;
  const tau=2*PI;
  const clamp=x=>max(0,min(1,x));

  function layer(parent,name,w,h,res=1){
    const c=document.createElement('canvas');
    c.width=Math.round(w*res);
    c.height=Math.round(h*res);
    c.className=name;
    const g=c.getContext('2d');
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
    if(opacity<.002)return;
    g.drawImage(sprite,x-r,y-r,2*r,2*r);
  }

  // Общая текстура засветки для ламп, огней вдали и мягких бликов на стекле.
  function bloom(colors){
    const g=layer(null,'',96,96),grad=g.createRadialGradient(48,48,0,48,48,48);
    colors.forEach(([at,color])=>grad.addColorStop(at,color));
    g.fillStyle=grad;
    g.fillRect(0,0,96,96);
    return g.canvas;
  }
  let amber,pearl,bokeh,glint,mist;
  function bulb(g,x,y,tilt){
    g.save();
    g.translate(x,y);
    g.rotate(tilt);
    // Витая проволока, цоколь, выдувное стекло и нить в центре колбы.
    stroke(g,0,-13,0,-6,'#221c12',2.2);
    stroke(g,-1,-12,-1,-7,'#e5b874',.65);
    const brass=g.createLinearGradient(-3,0,3,0);
    ['#290f07','#985220','#ffea95','#aa6121','#493114'].forEach((c,i)=>brass.addColorStop(i/4,c));
    g.fillStyle=brass;
    g.fillRect(-3,-8,6,6);
    for(let i=0;i<3;i++)stroke(g,-3,-7+i*1.7,3,-7+i*1.7,'#321504b0',.7);
    const shell=g.createRadialGradient(-1,1,1,0,2,7);
    shell.addColorStop(0,'#fffae5');shell.addColorStop(.45,'#ffd164');shell.addColorStop(.79,'#ee8926');shell.addColorStop(1,'#75210a');
    g.beginPath();g.moveTo(-2.6,-2.5);
    g.bezierCurveTo(-6,2,-3.6,7,0,9);
    g.bezierCurveTo(3.6,7,6,2,2.6,-2.5);g.closePath();
    g.fillStyle=shell;g.fill();g.strokeStyle='#ffecac';g.lineWidth=.85;g.stroke();
    stroke(g,-1,-1,.3,5,'#fffced',1.8);
    stroke(g,-3,.5,-2.4,3,'#ffffe8',.8);
    g.restore();
  }

  // Короткая еловая лапа в окне. Леска огней проходит между передними и задними побегами.
  const wire=[[1334,44],[1368,68],[1413,86],[1460,87],[1506,114],[1530,155]];
  const evergreen=[];
  function* spruce(g){
    const rand=seed(417);
    g.lineCap='round';
    function* twig(x,y,u,v,front){
      stroke(g,x,y,u,v,'#130f0a',5.5);
      stroke(g,x-1,y-1,u,v,'#735439',2.1);
      const dx=u-x,dy=v-y,len=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
      // Два ряда игл с разным наклоном, светлой кромкой и инеем на верхней стороне.
      const count=len*(light ? .56 : .89);
      for(let side of [-1,1]){
        for(let i=0;i<count;i++){
          if(i&&i%24===0)yield;
          const t=i/count,bx=x+t*dx,by=y+t*dy;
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
          const bend=(ex-bx)*.078,center=(ey+by)*.5+bend;
          const nx=(by-ey)/length,ny=(ex-bx)/length;
          g.beginPath();g.moveTo(bx,by);
          g.quadraticCurveTo((bx+ex)*.5+nx*1.83,center+ny*1.83,ex,ey);
          g.quadraticCurveTo((bx+ex)*.5-nx*1.83,center-ny*1.83,bx,by);
          g.fillStyle=tint;g.fill();
          g.strokeStyle='#0212158a';g.lineWidth=.49;g.stroke();
          if(rand()>.36)stroke(g,(bx+ex)*.5,center-.43*bend-.44,ex,ey-.3,
            heat>.47?'#ffe6a495':'#a0d4db80',.57);
          if(upper&&rand()>.49){
            g.fillStyle=heat>.38?'#ffebc1c9':'#cfeaffc2';
            dot(g,ex,ey,.25+rand()*.78);
            if(rand()>.5)stroke(g,ex,ey,ex*.76+bx*.24,ey*.76+by*.24,'#bddfff99',1.25);
          }
        }
      }
    }
    for(const v of [[1555,-5,1371,71],[1500,-7,1329,13],[1487,7,1378,41],[1556,18,1421,115],
      [1554,15,1490,144],[1550,90,1538,183],[1480,20,1413,70]]){yield* twig(...v,false);yield;}
    for(const [color,w] of [['#211207',2.7],['#a6834c',1]]){
      g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(1295,-7);
      for(const [x,y] of wire)g.quadraticCurveTo(x-20,y-7,x,y-12);
      g.lineTo(1543,174);g.stroke();
    }
    for(const v of [[1502,-8,1401,20],[1569,-12,1459,75],[1533,-4,1503,82],[1562,55,1526,127]]){yield* twig(...v,true);yield;}
    wire.forEach(([x,y],i)=>bulb(g,x,y,.16*sin(i*7)-.14));
  }

  // На фото видны кончики лап, под тяжестью снега они слегка поникают.
  // Для каждой кисти задано направление роста и видимая длина хвоинок.
  const roomTips=[
    [1537,360,1389,281,18],[1458,320,1404,293,16],
    [1390,368,1338,374,19],[1404,372,1361,355,12],
    [1551,384,1469,421,21],[1544,405,1487,436,15]
  ];
  const slopeTips=[
    [1578,-8,1509,19,14],[1614,-3,1542,43,17],[1642,-3,1596,63,15],
    [1647,102,1517,146,18],[1609,137,1589,178,14],[1693,73,1632,123,18],
    [1653,223,1519,310,17],[1632,260,1579,336,16],[1587,327,1532,374,13],
    [1584,449,1463,516,19],[1672,411,1613,487,18],[1640,492,1599,551,14]
  ];
  function* tips(g,globe,reflectors){
    const rand=seed(globe?758:812);
    g.lineCap='round';
    const lamps=globe?cab:forest;
    for(const [x,y,u,v,size] of globe?roomTips:slopeTips){
      const angle=Math.atan2(v-y,u-x),count=Math.ceil(Math.hypot(u-x,v-y)*1.13);
      for(let i=0;i<count;i++){
        if(i%30===0)yield;
        const f=i/count,side=i%2?1:-1;
        const a=angle+side*(.42+.86*rand()-.21*f);
        const length=size*(.61+.84*rand())*(1-.38*f**3);
        const bx=x+f*(u-x),by=y+(v-y)*f+sin(PI*f)*1.81;
        const dx=cos(a),dy=sin(a),ex=bx+length*dx,ey=by+length*dy;
        // Леска и сами игрушки проходят перед ветвями.
        if(!globe&&((ex-1565)**2+(ey-507)**2<39**2||(ex-1631)**2+(ey-359)**2<41**2||
          (abs(ex-1565)<14&&ey>439&&ey<479)||(abs(ex-1632)<13&&ey>293&&ey<337)))continue;
        const upper=ey<by,shine=rand();
        const shade=upper&&shine>.74?'#b9cfdf':shine>.52?'#496463':'#173e41';
        const width=.38+.54*rand();
        // Выраженный центральный гребень, тёмная нижняя грань, отдельные
        // кристаллы на холодной стороне. Не перекрываем снег плотной заливкой.
        g.globalAlpha=upper ? .12 : .29;
        stroke(g,bx,by,ex,ey,upper?'#8a9eb2':'#01131e',width+.87);
        g.globalAlpha=(upper&&!globe ? .13 : .25)+.27*shine;
        stroke(g,bx,by-.49,ex,ey-.27,shade,width);
        stroke(g,ex-dx*length*.34,ey-dy*length*.34-.55,ex,ey-.44,
          upper?'#ffffff':'#abcfde',width*.65);
        if(upper&&shine>.56){
          g.fillStyle='#ebf7ff';dot(g,ex,ey,.48+.83*rand());
          dot(g,ex-dx*4,ey-dy*4,.31+.53*rand());
        }
        // Свет от лампочек запекается отдельно от самой хвои. Во время
        // анимации меняется только яркость уже готовой карты бликов.
        for(let j=globe?6:0;j<(globe?12:6);j++){
          const [lx,ly]=lamps[j],d=(ex-lx)**2+(ey-ly)**2;
          if(d>2401||shine<.26)continue;
          const h=reflectors[j]??=layer(null,'',100,100,1);
          if(!h)continue;
          const px=ex-lx+50,py=ey-ly+50;
          h.globalAlpha=(1-d/2401)*(.46+.54*shine);
          stroke(h,px,py,px-dx*length*.7,py-dy*length*.7,upper?'#ffdab1':'#ffb747',1.25);
          if(shine>.76){h.fillStyle='#ffedcd';dot(h,px,py,1.38);}
        }
      }
    }
    g.globalAlpha=1;
  }
  function* decorate(globe){
    const w=260,h=globe?(light?210:490):560;
    const g=layer(null,'bough',w,h,light?1:1.5);
    if(!g)return;
    Object.assign(g.canvas.style,{right:'0',top:'0',width:w/(globe?15.4:16.8)+'%',height:h/(globe?5.5:5.6)+'%'});
    g.translate(w-(globe?1540:1680),0);
    const reflectors=[],grove=[],rime=[];
    if(globe)yield* spruce(g);
    if(!light){
      yield* tips(g,globe,reflectors);
      yield* miniatureTrees(globe,grove);
      if(globe)yield* iceLace(rime);
    }
    evergreen[+globe]={canvas:g.canvas,reflectors,grove,rime};
  }

  // Профиль вертикального луча. Цвет меняется от зелёной нижней кромки до синего неба.
  function ray(stops){
    const g=layer(null,'',24,180),gradient=g.createLinearGradient(0,0,0,180);
    stops.forEach(([p,c])=>gradient.addColorStop(p,c));
    g.fillStyle=gradient;
    g.fillRect(0,0,24,180);
    // Рассеянные края луча исключают резкие швы между соседними полосами сияния.
    g.globalCompositeOperation='destination-in';
    const cross=g.createLinearGradient(0,0,24,0);
    for(const [x,a] of [[0,0],[.2,.34],[.5,1],[.8,.34],[1,0]])cross.addColorStop(x,'rgba(255,255,255,'+a+')');
    g.fillStyle=cross;g.fillRect(0,0,24,180);
    return g.canvas;
  }
  // Нижняя кромка движется медленнее вертикальных складок. Разная ширина
  // лучей даёт мягкий дальний занавес и тонкие нити ближе к зрителю.
  let curtains;
  // Координаты и огибающая складок не меняются при движении сияния.
  const stripeStep=light?10:6;
  const bands=[480,285].map(n=>Array.from({length:Math.ceil(n/stripeStep)},(_,i)=>{
    const x=i*stripeStep,u=x/n;
    return {x,u,edge:sin(PI*u)};
  }));
  let globeRim,globeSky;
  function northernLights(g,t,mini=false){
    curtains??=[
      ray([[0,'#9661fb00'],[.25,'#835ce923'],[.55,'#098bde61'],[.71,'#00cbba86'],[.82,'#45ffc8e6'],[.86,'#20eaa372'],[1,'#23bccc00']]),
      ray([[0,'#3228f900'],[.32,'#9464f636'],[.65,'#337dd878'],[.81,'#40ecd7df'],[.91,'#2ba5d335'],[1,'#398dff00']])
    ];
    g.save();
    if(mini){
      // Дальний свет под стеклом, только в области неба внутри шара.
      if(!globeRim){
        globeRim=new Path2D();globeRim.arc(1152,236,188,0,tau);
        globeSky=new Path2D('M947 17H1350V224L1277 201 1234 232 1172 247 1156 81H1148L1131 250 1025 223 947 240Z');
      }
      g.clip(globeRim);g.clip(globeSky);
      g.translate(370,46);g.scale(.8,.71);
    }
    for(let i=0;i<(mini?1:2);i++){
      const x0=i?838:736;
      for(const {x,u,edge} of bands[i]){
        const slide=u*12+t*.51+i;
        const fold=sin(slide+.92*sin(slide*.62-t*.23));
        const wave=sin(5.3*u-t*.36+i*1.5);
        const y=(i?245:218)-(i?70:154)*u+23*wave+fold*(i?8:17);
        const h=(i?80:150)+22*sin(slide*2.35)+31*wave+8*sin(x*.31+t);
        const energy=.52+.28*fold+.16*sin(33*u+wave*3+t*.7)+.09*sin(.45*x-t);
        const k=clamp((mini ? .85 : i ? .74 : 1)*edge*energy);
        if(k<.004)continue;
        const width=stripeStep*(4.8+.75*wave);
        g.globalAlpha=k*(mini ? .38:.47);
        g.drawImage(curtains[i],x+x0-width/2,y-.82*h,width,h);
        if(!light&&k>.12){
          const thread=.6+.4*sin(145*u+fold*9-t*.94);
          g.globalAlpha=k*thread*.39;
          g.drawImage(curtains[i],x+x0+1.6*sin(x*1.8+t*.44),y-h*.65,2.3+thread,h*.79);
        }
      }
    }
    g.restore();
  }

  // Встречные машины идут по серпантину. Кривая проходит через привязки
  // на дороге, касательная не скачет на стыках и направляет пятно света.
  const road=[[915,395],[946,399],[961,405],[922,412],[954,418],[958,423],[924,435],[884,443],
    [862,450],[860,454],[869,461],[910,471],[948,479],[991,494],[1017,506],[1012,512],[984,522]];
  function roadPosition(i,f,axis){
    const a=road[max(0,i-1)][axis],b=road[i][axis],c=road[i+1][axis],d=road[min(16,i+2)][axis];
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  }
  function traffic(g,p,tail){
    const i=Math.floor(p),f=p-i,r=4.5+.55*p;
    const x=roadPosition(i,f,0),y=roadPosition(i,f,1);
    const dx=roadPosition(i,f+.02,0)-x,dy=roadPosition(i,f+.02,1)-y;
    const v=clamp(min(p,16-p)),width=r*.12;
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));
    g.translate(0,tail?-width:width);
    if(!tail){
      g.globalAlpha=v*.72;
      g.drawImage(pearl,0,-r*.33,r*2.6,r*.66);
    }
    shine(g,0,0,r*(tail ? .77 : 1),v,tail?tailLamp:ice);
    if(!light){
      g.fillStyle=tail?'#ff7b5b':'#fffbea';
      dot(g,0,-width,r*.085);dot(g,0,width,r*.085);
    }
    g.restore();
  }
  let tailLamp;
  function headlights(g,t){
    tailLamp??=bloom([[0,'#ffb38f'],[.19,'#ff3e1b'],[.54,'#ff59176f'],[1,'#ff4a0800']]);
    traffic(g,(t*.88+7)%16,false);
    traffic(g,(t*-.67%16+28.6)%16,true);
    if(!light)traffic(g,(t*.77+.83)%16,false);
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
  // Огни на ёлках сделаны в масштабе миниатюры, отражения на снегу мягче.
  const strings=[
    [1049,266],[1055,276],[1044,282],[1053,285],[1061,283],[1049,295],[1039,298],[1059,299],
    [1037,312],[1047,314],[1057,311],[1068,309],[1030,322],[1044,326],[1055,329],[1066,325],
    [1010,294],[1005,306],[1014,303],[1003,316],[1012,320],[1020,316],
    [1320,279],[1316,289],[1324,291],[1313,302],[1322,305],[1329,301],[1310,316],[1322,320],[1330,315]
  ];
  const farLights=[[870,345,10],[926,322,10],[959,316,10],[900,394,12],[1345,122,10],
    [1458,205,12],[1446,267,10],[1487,232,10],[1531,288,11]];
  // В каждом плане свет имеет свой масштаб. У метеора пропадает след раньше,
  // чем он доходит до границы неба. Дым поднимается только над трубой домика.
  function meteor(g,t){
    const u=((t+.16)%22)/1.83;
    if(u>=1)return;
    const k=sin(PI*u)**1.4,x=1146-302*u,y=15+123*u,length=97*k;
    for(let i=0;i<5;i++){
      const d=i*length/5;
      g.globalAlpha=k*(1-i*.2)*.79;
      stroke(g,x+d,y-d*.406,x+d+length/5,y-(d+length/5)*.406,'#d7f8ff',1.55-i*.25);
    }
    shine(g,x,y,23,k,ice);
    shine(g,x,y,9,k);
  }
  function chimney(g,t){
    // У каждой порции пара свой возраст. Порыв достигает верхушки струи
    // с задержкой, поэтому дым изгибается, не качаясь целиком.
    const cycle=(t*.19)%1,n=light?6:14;
    for(let i=0;i<n;i++){
      const u=(cycle+i/n)%1;
      const x=1260+u*(11*sin(t*.86-u*2.7)-38*u+2.9*sin(16*u-t*2.1));
      const r=3+15*u;
      g.globalAlpha=(light ? .39 : .24)*clamp(u*10)*(1-u*u);
      g.drawImage(mist,x-r*1.35,285-u*52-r,2.7*r,2*r);
    }
  }
  // Туман состоит из двух полупрозрачных прядей. Рельеф каждой запечён
  // в небольшой текстуре, движение и растяжение зависят от высоты.
  let vapor,polarGlow,flurry,corona;
  function cloud(){
    const h=layer(null,'',216,46),r=seed(141);
    for(let i=0;i<94;i++){
      const x=r()*184+16,y=25+4*sin(x*.05)+6*(r()-.5);
      const radius=5+14*r();
      h.globalAlpha=.48*sin(PI*x/216)**2;
      h.drawImage(mist,x-1.6*radius,y-radius,3.2*radius,2*radius);
    }
    return h.canvas;
  }
  function haze(g,x,y,w,h,opacity,sprite=vapor){
    g.globalAlpha=clamp(opacity);
    g.drawImage(sprite,x-w*.5,y-h*.5,w,h);
  }

  // В слое света нельзя получить тёмный силуэт. Оставляем под ним только
  // небольшой участок у луны или поляну внутри шара. В паузах буфер пуст.
  function wildlife(plate,globe){
    if(light)return null;
    const [x,y,w,h]=globe?[1068,318,144,63]:[1302,17,232,133];
    const g=layer(plate,'',w,h,globe?1.5:1);
    if(!g)return null;
    const sw=globe?1540:1680,sh=globe?550:560;
    Object.assign(g.canvas.style,{left:100*x/sw+'%',top:100*y/sh+'%',width:100*w/sw+'%',height:100*h/sh+'%'});
    g.translate(-x,-y);
    let coat,shade;
    if(globe){
      coat=g.createRadialGradient(-1,-9,2,-1,-9,15);
      for(const [p,c] of [[0,'#fff8e4'],[.36,'#d7e3ed'],[.65,'#92aac4'],[.88,'#496889'],[1,'#2c415f']])coat.addColorStop(p,c);
      shade=bloom([[0,'#101d37eb'],[.55,'#1b2e5196'],[1,'#26325300']]);
    }
    let dirty=false;
    return (t,age)=>{
      const s=globe?(t+1)%24:(t+15)%28;
      if(dirty)g.clearRect(x,y,w,h);
      dirty=s<(globe?16:4.7);
      if(!dirty)return;
      g.save();
      if(globe)clearing(g,s,age,coat,shade);
      else nightFlight(g,s/4.7);
      g.restore();
    };
  }
  // Сова пересекает диск луны. За двумя взмахами следует планирование;
  // кисть крыла запаздывает относительно плеча, маховые перья расходятся.
  function nightFlight(g,u){
    const x=1520-203*u,y=59+50*u-10*sin(PI*u);
    const phase=u*63+1.25,stroke=clamp((abs(u-.68)-.08)*7);
    const elbow=.29+stroke*(.04+sin(phase));
    const tip=.11+stroke*(.11+sin(phase-.71));
    const k=sin(PI*u),roll=.54*sin(u*8.2-1.9);
    g.translate(x,y+1.25*stroke*sin(phase+.3));
    g.scale(.64+.31*u,.64+.31*u);
    g.rotate(-.16);
    g.globalAlpha=clamp(4*k)*.97;
    g.fillStyle='#061326';
    function wing(side){
      const joint=-12*elbow+9*side*roll,outer=-19*tip+joint+7*side*roll;
      const wind=9*side;
      g.beginPath();g.moveTo(-6,-2);
      g.quadraticCurveTo(-4+wind*.4,joint*.7,-8+wind*.65,joint);
      g.bezierCurveTo(-9+wind,(joint+outer)*.5,-4+wind*1.3,outer,1+wind*1.45,outer);
      for(let j=0;j<6;j++){
        const px=1+wind*1.45+j*2.5,py=outer+(j-1)**2*(joint-outer)*.031;
        g.quadraticCurveTo(px+2.8,py,px-1.6,py+(joint-outer)*.22);
      }
      g.quadraticCurveTo(8+wind*.8,joint,5,2);g.fill();
    }
    wing(1);
    g.beginPath();g.moveTo(-14,-.2);g.lineTo(-11,-1.7);g.bezierCurveTo(-10,-8,-4,-8,4,-3);
    g.lineTo(16,-3);g.quadraticCurveTo(18,0,16,3);g.lineTo(5,2);
    g.quadraticCurveTo(-10,6,-12,0);g.fill();
    wing(-1);
  }
  // Шесть прыжков между ёлками и домиком. В полёте тело вытягивается,
  // тень на поляне становится мягче, а уши отклоняются назад.
  function clearing(g,s,age,coat,shade){
    const n=min(6,s<2.1?s/.7:3+max(0,s-4.9)/.7);
    const hop=sin(PI*(n%1)),x=1091+16*n,y=363-n*2.35+sin(n)*1.5;
    const snow=age<6?clamp((age-3)*.51)+clamp(1-age*1.1):1;
    // Углубления и светлая кромка следов остаются позади на несколько секунд.
    for(let i=1;i<=n;i++){
      const a=snow*clamp((10+i-s)*.4);
      if(!a)continue;
      const px=1091+i*16,py=363-i*2.35+sin(i)*1.5;
      g.globalAlpha=a*.61;
      for(let j=0;j<2;j++){
        stroke(g,px-2+j*3,py+1,px+j*3,py+.5,'#fff9e7',1.9);
        stroke(g,px-2+j*3,py,px+j*3,py-.4,'#254667',1.55);
      }
    }
    if(n===6)return;
    const a=clamp(min(n,6-n)*1.4),ears=.19*sin(s*4.3)+hop*.91;
    haze(g,x-2,y,23+hop*6,7+hop*2,a*(.91-.51*hop),shade);
    g.translate(x,y-5.3-7*hop);
    g.rotate(-.12-.13*hop*cos(n*tau));g.scale(1+.19*hop,1-.17*hop);
    g.globalAlpha=a;
    g.fillStyle='#dbeaff';dot(g,-7.3,-1,1.7);
    for(let i=0;i<2;i++){
      g.save();g.translate(3+i*1.7,-6);g.rotate(-.57+.39*i-.77*ears);
      g.fillStyle=i?'#99a9c0':'#485e79';g.beginPath();g.ellipse(0,-3.6,1.3,5,0,0,tau);g.fill();
      stroke(g,.4,-1,.3,-6,'#dde3e4',.9);
      g.fillStyle='#16283e';dot(g,0,-8,.81);g.restore();
    }
    g.fillStyle=coat;g.beginPath();g.moveTo(-7,1);
    g.bezierCurveTo(-7,-6,-2,-5,1,-5);g.bezierCurveTo(5,-11,8,-8,9,-4);
    g.quadraticCurveTo(9,-2,6,-2);g.bezierCurveTo(5,6,-6,5,-7,1);g.fill();
    g.fillStyle='#223954';dot(g,6.25,-5.65,.78);dot(g,8.9,-4.4,.51);
    stroke(g,-4,2,-2-8*hop,4,'#7087a1',2.2);
    stroke(g,3,1.8,5+3*hop,4,'#e1ecf3',1.8);
  }

  // Снег соскальзывает с реальной заснеженной кромки лапы. Крупные
  // комочки падают первыми, пыль подхватывает запоздавший порыв ветра.
  function powder(g,t,x,y){
    if(t>2.65)return;
    for(let i=0;i<20;i++){
      const z=sin(14.07*i)*.5+.5,age=t-(1-z)*.37;
      if(age<=0)continue;
      const f=age/(2.25-1.11*z);
      if(f>=1)continue;
      const px=x+11*sin(i*7.8)-age*(22+14*cos(i)+33*(1-z));
      const py=y+52*age*age*(1+2*z);
      const radius=1.5+z*2.7;
      haze(g,px,py,2*radius,radius*(2+3*f),.81*sin(PI*f)**.57,flurry);
    }
    const u=t/2.65;
    haze(g,x-79*u,y+77*u*u,38+86*u,17+41*u,.64*sin(PI*u)**1.4);
  }
  // Холодный свет идёт от сияния, тёплый просвечивает через туман снизу.
  // Отблеск на снегу остаётся на поверхности склона.
  const crests=[[1472,170,0],[1017,271,.45]];
  const cabinWindows=[1226,1244,1270],windowSills=[1226,1244,1268];
  function valleyWeather(g,t){
    const pulse=.5+.5*sin(.57*t+.62*sin(t*.31));
    const drift=sin(.22*t),gust=sin(.52*t+2.68);
    haze(g,960+68*drift,378+5*gust,418,67,.12+.07*pulse);
    haze(g,964+31*gust,406,174,25,.22+.08*gust,amber);
    if(light)return;
    // Световой венец усиливается, когда тонкие облака закрывают луну.
    corona??=bloom([[0,'#e8ffff00'],[.22,'#cdedff16'],[.31,'#83d8ff75'],
      [.35,'#f9d4c350'],[.39,'#e394ab27'],[.43,'#a4aef409'],[.51,'#8bd2ff34'],[.58,'#ffa0a11f'],[.75,'#a0deff00']]);
    const cloudiness=exp(-((drift*2.44)**2));
    shine(g,1437,71,146+8*gust,.14+.72*cloudiness,corona);
    // На каждой ветке свой интервал между осыпями.
    powder(g,(t+13.8)%18,1522,131);
    powder(g,(t+8.9)%25,1528,287);
    haze(g,1110+47*sin(.35*t),437+gust*3,245,34,.21);
    haze(g,839+26*gust,340+drift*4,280,42,.14);
    haze(g,978+59*drift,291,350,123,.12+.27*pulse,polarGlow);
    haze(g,1442+drift*143,78+12*gust,261,53,.28);
    haze(g,1412+drift*100,92+6*gust,148,34,.16);
    // Засветка снега, сорванного ветром с двух горных гребней.
    for(const [x,y,a] of crests){
      for(let j=0;j<3;j++){
        const u=(t*.14+a+j/3)%1;
        haze(g,x-12-72*u,y+2-11*u+u*5*gust,46+119*u,14+23*u,.33*sin(PI*u));
      }
    }
    g.save();g.translate(1293,501);g.rotate(-.207);
    haze(g,94*drift,-4,390,44,.3+.36*pulse,polarGlow);
    haze(g,17+128*drift,9,230,25,.19+.084*gust);
    haze(g,84+68*gust,-12,203,19,.17);
    g.restore();
  }
  function house(g,t){
    // Неровный свет камина попадает через окна на веранду и снег у дома.
    const fire=.5+.29*sin(t*3.3+sin(t*1.51))+.12*cos(t*5.4)+.09*sin(8*t);
    const pulse=.5+.5*sin(.61*t);
    const sweep=clamp((t%17-3)/3.1);
    for(let i=0;i<3;i++){
      const x=cabinWindows[i],k=1-exp(-(((x-1213-74*sweep)/8)**2));
      haze(g,x,321,14,24,.34+.61*fire*k,glint);
      haze(g,x-4,350,16+fire*4,31,.31+.34*k*fire,amber);
    }
    haze(g,1210,351,90,17,.14+fire*.22,amber);
    haze(g,1183-45*pulse,356,146,23,.21+.51*pulse,polarGlow);
    chimney(g,t);
    if(light)return;
    haze(g,1068+17*sin(t*.44),239,130,21,.18);
    haze(g,1235+21*sin(t*.38),230,173,29,.19);
    // Зеркальный отблеск ручья света в лаке у самой подставки.
    haze(g,1405,532,83,9,.31+.25*fire,amber);
    haze(g,1405,517,24,46,.45+.26*fire,amber);
    haze(g,1437,462,64,16,.21+.24*pulse,polarGlow);
    haze(g,1140+67*sin(.54*t),393,116,7,.55+.23*pulse,glint);
    haze(g,1130+62*sin(.54*t),476,138,9,.18+.14*pulse,pearl);
    // Снег за настоящим окном комнаты. Правый край стекла и рама
    // остаются перед снежинками; у фонарей за окном хлопья теплеют.
    for(let i=0;i<12;i++){
      const z=(i*17%13)/13,y=(i*53+t*(32+44*z))%306;
      const x=1439+(i*31+t*11+8*sin(i+t))%108;
      if(x>1534||abs(y-125+(x-1430)*.14)<12)continue;
      const a=clamp(min(1534-x,y-.1,304-y)/18),r=2+5*z;
      haze(g,x,y,r*2,r*2.6,.59*a,z>.7?mist:flurry);
      if(y>187)haze(g,x,y,r*3.1,r*3.1,.37*a,glint);
    }
  }
  // Дальний лес подсвечен внизу, свет не ложится поверх опоры и текста.
  const village=[
    [739,457],[735,468],[739,471],[743,468],[732,480],[741,483],[747,481],
    [727,496],[737,499],[746,501],[753,496],[720,515],[732,520],[746,519],[758,514],
    [780,463],[776,474],[784,475],[771,489],[781,493],[791,487],[768,508],[783,513],[798,507],
    [1473,377],[1470,386],[1475,387],[1468,397],[1473,400],[1478,396],[1465,408],[1475,411],
    [1493,365],[1489,375],[1497,377],[1485,390],[1493,394],[1501,388]
  ];
  // Миниатюрные ёлки. Привязка по верхушкам на исходной панораме.
  // В одной карте отражённый свет от неба, во второй — от гирлянды.
  function* miniatureTrees(globe,result){
    const rand=seed(521);
    const bulbs=globe?strings:village;
    const crowns=globe?[[1051,245,100,31],[1011,273,66,15],[1320,260,69,15]]:
      [[739,458,93,26],[780,457,81,23],[1473,369,53,11],[1493,358,67,13]];
    for(const [x,y,height,r] of crowns){
      const w=r*2+10,h=height+12;
      const snow=layer(null,'',w,h,1.3),gold=layer(null,'',w,h,1.3);
      if(!snow||!gold)return;
      for(const brush of [snow,gold]){
        brush.translate(w/2,4);brush.lineCap='round';
      }
      for(let j=1;j<=8;j++){
        const row=j/9;
        for(const side of [-1,1]){
          const reach=side*r*(.1+.86*row)*(.82+.21*rand());
          const n=Math.ceil(abs(reach)*1.6);
          for(let i=0;i<n;i++){
            const u=rand(),px=u*reach,py=row*height+u*u*5+rand()*1.7;
            const ex=px+side*(1.3+2.6*rand()),ey=py+1+3.1*rand();
            snow.globalAlpha=.16+.64*rand();
            stroke(snow,px,py,ex,ey,'#aedcff',.48+.59*rand());
            if(rand()>.74){snow.fillStyle='#edffff';dot(snow,px,py,.51+.55*rand());}
            let hit=0;
            for(const [lx,ly] of bulbs){
              const d=(x+ex-lx)**2+(y+ey-ly)**2;
              if(d<95)hit=max(hit,1-d/95);
            }
            if(hit>.12){
              gold.globalAlpha=hit*(.25+.46*rand());
              stroke(gold,px,py+1.6,ex,ey+1.6,'#ffb853',1.25);
            }
          }
        }
        yield;
      }
      result.push({x:x-w*.5,y:y-4,w,h,snow:snow.canvas,gold:gold.canvas});
    }
  }
  let topper;
  function treeStar(){
    const h=layer(null,'',40,40);
    // У каждой грани собственная нормаль к источнику света.
    h.translate(20,20);
    for(let i=0;i<10;i++){
      const a=i*PI/5,b=a+PI/5,r=i%2?7:19,s=26-r;
      h.beginPath();h.moveTo(0,0);h.lineTo(r*sin(a),-r*cos(a));h.lineTo(s*sin(b),-s*cos(b));
      h.fillStyle=i%2?'#ffcf68':'#fffada';h.fill();
    }
    return h.canvas;
  }
  function treeLights(g,globe,t,age){
    const bulbs=globe?strings:village;
    // От нижних веток к верхушке пробегает отсвет от встряхивания.
    const pulse=globe&&age>3&&age<6.45;
    const grove=evergreen[+globe]?.grove;
    if(grove)for(let i=0;i<grove.length;i++){
      const {x,y,w,h,snow,gold}=grove[i];
      const wave=.5+.5*cos(t*1.41-i*1.83+.54*sin(t*.79-i));
      const chase=pulse?clamp(1-abs(age-4.39-i*.38)*1.77):0;
      g.globalAlpha=.14+.26*(1-wave);
      g.drawImage(snow,x,y,w,h);
      g.globalAlpha=clamp(.13+.51*wave+.54*chase);
      g.drawImage(gold,x,y,w,h);
    }
    for(let i=0;i<bulbs.length;i++){
      const [x,y]=bulbs[i];
      const wave=sin(x*.38+y*.21-t*1.36)+.33*sin(t*.57-i*1.73);
      const front=age-3.13-(330-y)*.018-(x>1200 ? .52 : 0);
      const sweep=pulse&&front>0&&front<.84?sin(front*PI/.84)**2:0;
      const high=clamp(.51+.31*wave+.66*sweep),r=globe?6:5;
      const warm=i%8!==5;
      shine(g,x,y,r+high*6+5*sweep,high,warm?gold:ice);
      if(!light||sweep){
        g.globalAlpha=clamp(high+.22);g.fillStyle=warm?'#fff5b0':'#bdfbff';dot(g,x,y,globe?1.14:.94);
      }
    }
    if(!globe)return;
    const peak=pulse&&age>4.22&&age<6.2?sin(PI*(age-4.22)/1.98)**3:0;
    if(!light){
      topper??=treeStar();
      const r=8+peak*2;
      g.globalAlpha=clamp(.86+.14*cos(t*1.7)+peak);
      g.drawImage(topper,1051-r,243-r,r*2,r*2);
    }
    shine(g,1051,243,17+31*peak,.56+.16*sin(t*1.5)+peak);
    if(peak)shine(g,1051,243,58,peak*.5,ice);
    shine(g,1051,343,39,.2+.06*sin(t*1.24)+peak*.27,amber);
    if(pulse){
      for(let j=0;j<3;j++){
        const x=windowSills[j],lit=clamp(1-abs(age-4.32-j*.31)*.72);
        shine(g,x,323,25,lit*.93);
        if(!light)shine(g,x-4,350,29,lit*.63,amber);
      }
      shine(g,1319,273,33,clamp(1-abs(age-5.48)*1.3),ice);
    }
  }
  // Точечные лампы отражаются в выпуклых рёбрах шара. Когда загорается
  // соседняя лампа, её отражение становится главным, огни остаются на месте.
  function ornamentGlass(g,x,y,r,t,warm){
    const wave=.5+.5*sin(t*1.41),turn=.27*sin(t*.71);
    g.save();g.translate(x,y);
    g.scale(r/40,r/40);
    for(let i=0;i<5;i++){
      const a=i*.29-2.17;
      const u=27*cos(a)*1.46,v=28*sin(a);
      const power=(.5+.5*sin(t*1.39+i*1.65))**3;
      if(power>.08){
        haze(g,u,v,8,19,.48*power,warm?glint:pearl);
        shine(g,u,v,6.1,power*.71,warm?gold:ice);
      }
    }
    // Углубления зеркалят тёплую полосу снизу, а кромка — свет из окна.
    haze(g,5,16,41,9,.22+.18*wave,amber);
    g.rotate(-.93+turn);
    haze(g,32,1,7,28,.32+.33*wave,pearl);
    haze(g,28,-1,2.4,19,.42+.41*wave,flurry);
    g.restore();
  }
  function garland(g,globe,t,kick,age){
    treeLights(g,globe,t,age);
    if(!light){
      if(globe)ornamentGlass(g,1413,430,48,t,false);
      else{
        ornamentGlass(g,1631,358,37,t+.9,true);
        ornamentGlass(g,1563,505,32,t-1.6,false);
      }
    }
    if(globe){
      for(let i=0;i<farLights.length;i++){
        const [x,y,r]=farLights[i];
        shine(g,x,y,r*1.3,.28+.16*sin(t*.87+i*1.6),bokeh);
      }
      shine(g,1241,352,41,.16+.05*sin(t*.91)+kick*.27,amber);
      house(g,t);
    }else{
      // Блики на гранях стеклянных игрушек и заснеженном склоне.
      const k=.5+.4*sin(t*1.17);
      shine(g,1613,343,32,k);shine(g,1644,368,23,.9-k*.8);
      shine(g,1547,490,28,.76-k*.5,ice);
      shine(g,1058,467,64,.28+.08*sin(.63*t),amber);
    }
    const points=globe?cab:forest,reflectors=evergreen[+globe]?.reflectors;
    for(let i=0;i<points.length;i++){
      const [x,y,r]=points[i];
      const near=globe?r>=30:i<6;
      const pulse=sin(i*1.73-t*1.39+.32*sin(i+t));
      const k=clamp(.5+.32*pulse+.14*sin(i*8-t*2.13)+kick);
      if(near){
        const cool=globe&&i%5===3;
        const reflection=reflectors?.[i];
        if(reflection){
          g.globalAlpha=.11+.87*k*k;
          g.drawImage(reflection.canvas,x-50,y-50,100,100);
        }
        // Отражённый свет на ближайшей хвое и снегу, смещён от центра лампы.
        shine(g,x+6*sin(i*2),y-(globe?11:16),r*1.5,.18+.34*k,cool?pearl:amber);
        shine(g,x,y,r*(.66+.6*k),.22+.7*k,cool?ice:gold);
        if(k>.76)shine(g,x,y,r*1.4,(k-.76)*1.6,glint);
      }else shine(g,x,y,r*(.62+.6*k),.2+.63*k);
    }
  }
  // Тонкие прожилки кристалла растеризуем один раз, включая версию для слабых телефонов.
  let iceRose;
  function makeRose(){
    const g=layer(null,'',240,240,light ? .5 : 1);
    g.translate(120,120);g.lineCap='round';
    for(let i=0;i<6;i++){
      g.rotate(PI/3);
      stroke(g,0,0,0,-103,'#ffb637ad',5);
      stroke(g,0,0,0,-103,'#fffada',2);
      for(const sign of [-1,1]){
        stroke(g,0,-34,sign*27,-49,'#ffcc6d',2.4);
        stroke(g,0,-65,sign*19,-85,'#ffbd50',3);
        stroke(g,0,-65,sign*19,-85,'#fffcec',1.45);
        stroke(g,0,-79,sign*12,-92,'#ffeba0',2);
        stroke(g,sign*19,-85,sign*19,-92,'#fff3c9',1.7);
        shine(g,sign*27,-49,7,.93,ice);
      }
      shine(g,0,-103,17,1);
    }
    return g.canvas;
  }
  // Праздничные огни на странице выбора группы. Все слои используют общее поле света.
  function valleyShow(host,plate,g){
    const button=host.querySelector('.festival-key');
    if(!button)return null;
    const ornament=host.querySelector('.pendant');
    const rand=seed(517),sparkles=[];
    // На шести лучах ледяной звезды искры расходятся неравномерно, потом оседают.
    for(let i=0;i<6;i++)for(let j=0;j<(light?3:12);j++){
      const a=i*PI/3-PI/2+(rand()-.5)*(j%3===0 ? .12 : .87);
      const r=j<2?1:.36+rand()*.65;
      sparkles.push([r*cos(a),r*sin(a),rand(),.68+rand()*.55]);
    }
    const life=5.1;
    let age=life,x=0,y=0,radius=0;
    function project(){
      // Пересчёт нужен на старте и при изменении кадрирования, а не для каждого кадра.
      const rect=plate.getBoundingClientRect(),pendant=ornament.getBoundingClientRect();
      if(!rect.width)return;
      if(pendant.width){
        x=(pendant.left+.5*pendant.width-rect.left)*1680/rect.width;
        y=(pendant.top+.78*pendant.height-rect.top)*560/rect.height;
        radius=min(102,pendant.width*1680/rect.width*1.17);
      }else{
        x=1071;y=202;radius=77;
      }
    }
    function launch(){
      if(age<1.6)return;
      iceRose??=makeRose();
      host.classList.remove('festival');
      project();
      age=0;
    }
    function stop(){
      age=life;
      host.classList.remove('festival');
    }
    function draw(dt){
      if(age>=life)return;
      const before=age;
      age+=dt;
      if(age>=life){stop();return;}
      if(before<1&&age>=1)host.classList.add('festival');
      const s=age-1;
      if(s<.47){
        for(let i=light?7:24;i>=0;i--){
          const u=age-.46*i/(light?7:24);
          if(u<0||u>1)continue;
          const a=clamp(1-i/(light?7:24))*clamp(6*u);
          const sx=x-178*(1-u),sy=8+(y-8)*u*u;
          shine(g,sx,sy,(i?7:39)*a,a,i%4?gold:ice);
          if(!i)shine(g,sx,sy,19,a);
          if(!light&&i%2){
            const spread=12*(1-a);
            shine(g,sx+spread*cos(i*24),sy+spread*sin(i*3),4,a*.85);
          }
        }
      }
      if(s<=0)return;
      const breath=clamp(s*3)*clamp((life-age)*.53);
      if(s<2.8){
        const scale=radius*(1-exp(-s*3.1)),fade=clamp(1.34-s*.49);
        shine(g,x,y,radius*1.35,breath*.6,amber);
        shine(g,x,y,86,clamp(1-s*1.3));
        g.globalAlpha=clamp(s*3)*clamp(1.85-s);
        g.drawImage(iceRose,x-scale,y-scale,2*scale,2*scale);
        shine(g,x,y,30,clamp(1.8-s));
        const drift=max(0,s-.78);
        for(const [vx,vy,d,b] of sparkles){
          const px=x+scale*vx+d*drift*16,py=y+scale*vy+drift*drift*(18+d*23);
          const k=fade*(.75+.25*sin(15*s+18*d));
          shine(g,px,py,(light?13:10)*b,k,d<.3?ice:gold);
        }
      }
      // Отсвет пробегает по ближайшей хвое и по склону, постепенно гаснет у края.
      for(let j=0;j<forest.length;j++){
        const [u,v,r]=forest[j];
        const wave=clamp(1-abs(s-1.42+.0019*(u-1180)-.0037*(v-260))*.86);
        if(wave>0)shine(g,u,v,r*1.7,wave*breath,j<6?amber:gold);
      }
      if(!light){
        shine(g,1599,351,26,.88*breath,glint);
        shine(g,1553,503,24,.75*breath,ice);
        shine(g,1070,459,119,.66*breath,amber);
      }
      g.globalAlpha=1;
    }
    return {button,draw,launch,stop,project,get active(){return age<life;}};
  }

  // Закраины инея на двух участках сферы и в углу настоящего окна.
  // Отростки кристалла растут под 60°, к центру стекло остаётся прозрачным.
  function* iceLace(tiles){
    const rand=seed(732);
    for(let i=0;i<3;i++){
      const [x,y,w,h]=[[950,152,52,134],[1284,118,71,120],[1424,107,116,132]][i];
      const g=layer(null,'',w,h,1.3);
      if(!g)continue;
      g.translate(-x,-y);
      g.lineCap='round';
      function crystal(x,y,a,length,depth){
        const dx=length*cos(a),dy=length*sin(a);
        g.globalAlpha=(.42+.5*rand())*(depth===0 ? .73 : 1);
        stroke(g,x,y,x+dx,y+dy,depth?'#caf2ff':'#87c3ed',.58+.45*depth);
        if(!depth)return;
        const spacing=.11+rand()*.07;
        for(let u=.16;u<.91;u+=spacing){
          const v=length*(1-u)*(.32+.45*rand());
          if(v<1)continue;
          for(let side of [-1,1]){
            if(rand()<.12)continue;
            crystal(x+dx*u,y+dy*u,a+side*PI/3,v*(.69+.38*rand()),depth-1);
          }
        }
      }
      for(let j=0;j<20;j++){
        if(j%3===0)yield;
        const f=(j+rand())/20;
        if(i===2){
          const edge=j%3!==1;
          crystal(edge?1431:1431+f*97,edge?143+f*84:143-f*14,
            (edge?0:PI/2)+rand()-.51,5+29*rand()**2,2);
        }else{
          const a=i?-.56+.51*f:PI-.25+.63*f;
          const r=199-4*rand();
          crystal(1152+r*cos(a),236+r*sin(a),a+PI+rand()-.5,3+19*rand()**2,2);
        }
      }
      tiles.push({x,y,w,h,texture:g.canvas});
    }
  }
  function glassLights(g,t,age){
    // Блик скользит по кромке сферы. Вспышка при встряхивании отражается на соседней игрушке.
    const impulse=age<2.8?sin(PI*age/2.8)**2:0;
    const frost=evergreen[1]?.rime;
    if(frost)for(let i=0;i<frost.length;i++){
      const {x,y,w,h,texture}=frost[i];
      const light=.5+.5*cos(t*.81+i*2.51);
      g.globalAlpha=.16+.26*light+impulse*(i===2 ? .07 : .36);
      g.drawImage(texture,x,y,w,h);
    }
    // У верхней грани два отражения оконного переплёта. Внутреннее
    // сдвигается чуть меньше из-за преломления в толще стекла.
    const angleGlass=-2.36+.13*sin(t*.71)-.22*impulse;
    g.save();g.translate(1152,236);g.rotate(angleGlass);
    haze(g,187,-6,9,83,.26+.36*impulse,pearl);
    haze(g,168,-17*impulse,4,43,.16+.15*impulse,flurry);
    haze(g,180,4,15,3,.16+.22*impulse,mist);
    g.restore();
    const angle=-1.87+.42*sin(t*.58)+.59*impulse;
    const x=1152+198*cos(angle),y=236+198*sin(angle);
    shine(g,x,y,23+impulse*15,.35+.21*sin(t*1.52)+.4*impulse,ice);
    shine(g,x,y,5,.72,pearl);
    shine(g,1404,413,19,.16+.13*sin(t*1.39)+.48*impulse,pearl);
    shine(g,1432,465,35,.13+.4*impulse,amber);
    // Падающая звезда за ёлками, слева от опоры.
    const u=age<2.8?(age-.42)/1.32:((t+4)%18)/1.32;
    if(u<0||u>=1)return;
    const k=sin(u*PI),mx=1119-u*95,my=103+u*85;
    for(let i=0;i<5;i++){
      g.globalAlpha=k*(1-i*.19);
      stroke(g,mx+i*6,my-i*5.36,mx+i*6+6,my-(i+1)*5.36,'#d7faff',1.45-.2*i);
    }
    shine(g,mx,my,13,k,ice);
  }
  function atmosphere(globe,g,nature){
    const rand=seed(711);
    vapor??=cloud();
    polarGlow??=bloom([[0,'#83ffefba'],[.46,'#3fdcdc75'],[1,'#30b8e100']]);
    flurry??=bloom([[0,'#fff'],[.35,'#f1ffffec'],[.6,'#d7f0ff98'],[1,'#c7e9ff00']]);
    const stars=Array.from({length:globe?14:light?18:38},()=>[
      globe?1010+rand()*266:734+rand()*731,globe?106+rand()*120:12+rand()*166,
      rand()*8+5,rand()*tau
    ]);
    const flakes=Array.from({length:light?15:36},()=>{
      const x=rand()*1000,y=rand()*575,r=rand()*1.7+.53,p=rand()*6;
      const near=clamp((r-1.53)*1.44);
      return {x,y,r,p,fall:16+r*r*17,radius:.98+r*.78+near*4,alpha:1-.49*near};
    });
    return (t,kick=0,age=9)=>{
      g.clearRect(globe?820:640,0,globe?720:1040,globe?550:560);
      nature?.(t,age);
      if(!globe){
        northernLights(g,t);
        valleyWeather(g,t);
        headlights(g,t);
        if(!light)meteor(g,t+7);
        shine(g,1437,71,125,.31+.15*sin(t*.53),mist);
      }
      if(globe){
        northernLights(g,t,true);
        if(age>1&&age<3.8){
          const gleam=sin((age-1)*PI/2.8)**2;
          shine(g,1152,201,158,gleam*.53,pearl);
          shine(g,1152,395,61,gleam*.7,ice);
        }
      }
      garland(g,globe,t,kick,age);
      for(const [x,y,r,phase] of stars){
        const alpha=sin(t*1.21+phase);
        if(alpha>.24)shine(g,x,y,r,(alpha-.24)*.87,ice);
      }
      if(globe){
        // Дальний план и отражение на латунной полосе основания.
        g.fillStyle='#ddf7ff';
        for(const {x,y,r,p} of flakes){
          const yy=(y+t*(10+5*r))%276;
          const xx=1152+(x-500)*.32+8*sin(p+t*.65);
          if((xx-1152)**2+(yy-172)**2>35800)continue;
          g.globalAlpha=clamp(.65*sin(yy/276*PI));
          dot(g,xx,yy+64,.6+r*.56);
        }
        if(!light)glassLights(g,t,age);
        const glint=144*sin(t*.71);
        shine(g,1152+glint,404-glint*glint*.00037,21,.24+.12*sin(t)+kick);
        shine(g,1305,129,28,.32+.24*sin(t)+kick,ice);
        shine(g,1009,99,29,.26+.18*sin(t*1.51)+kick,ice);
        shine(g,981,458,22,.24+.19*sin(t*.82)+kick);
        shine(g,1288,397,19,.3+.2*sin(t*.97)+kick);
      }else{
        // Скорость, резкость и порыв связаны с глубиной. Ближние к объективу
        // хлопья теряют фокус, на правом краю подхватывают цвет гирлянды.
        const breeze=24*sin(t*.54)+6*sin(t*.79);
        for(const {x,y,r,p,fall,radius,alpha} of flakes){
          const yy=(y+t*fall)%575-7;
          const xx=653+((x+t*r*8+1060+r*(breeze+8*sin(yy*.023+p)))%1000);
          const lit=clamp(1-abs(xx-1580)/101);
          const a=(.55+.18*sin(t*1.61+p))*alpha;
          haze(g,xx,yy,radius*2,radius*2+r*.85,a,flurry);
          if(lit>0&&!light)shine(g,xx,yy,radius*2.7,lit*.68,amber);
        }
      }
      g.globalAlpha=1;
    };
  }

  // Стекло имеет радиус 202, но снежинки движутся внутри сферы радиуса 195.
  // Вращение воды после толчка затухает, тяжёлые хлопья оседают быстрее.
  function crystal(){
    const g=layer(null,'',40,40);
    g.translate(20,20);
    g.lineCap='round';
    g.drawImage(pearl,-20,-20,40,40);
    for(let i=0;i<6;i++){
      g.rotate(PI/3);
      stroke(g,0,0,0,17,'#eafcff',2.45);
      for(const side of [-1,1])stroke(g,0,8,side*4,12,'#efffff',1.8);
    }
    return g.canvas;
  }
  // Шестилучевой кристалл. Грани образуют рёбра из треугольных призм.
  // Вершины тоже служат точками притяжения для поднятых со дна хлопьев.
  function icePrism(){
    const nodes=[],faces=[],points=[],tips=[];
    const shades=['#123858a8','#20598ad3','#168cc8df','#74d7f0ec','#c1effdf7','#f7ffff'];
    const edges=['#17668eaf','#3793bfbe','#64deebd3','#8bece4db','#e5fbefeb','#fff7cf'];
    const golds=['#593714','#b0772b','#dd922c','#ffc859','#fff2c2','#ffffff'];
    const blue=bloom([[0,'#1ceafaba'],[.33,'#2478ae89'],[.79,'#093d6f36'],[1,'#0c294d00']]);
    function vertex(a,d,w,z){
      const p={x:d*sin(a)+w*cos(a),y:-d*cos(a)+w*sin(a),z};
      nodes.push(p);return p;
    }
    function facet(a,b,c,material){
      const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
      const ex=c.x-a.x,ey=c.y-a.y,ez=c.z-a.z;
      const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;
      const length=(nz<0?-1:1)/Math.hypot(nx,ny,nz);
      faces.push({a,b,c,material,nx:nx*length,ny:ny*length,nz:nz*length});
    }
    // Каждый луч расколот вдоль оси на светлую и тёмную грань.
    function blade(a,r,reach,w,side,depth,material){
      const start=vertex(a,r,0,depth),tip=vertex(a,r+reach,side,depth+1);
      const h=(side===0 ? .57 : .48)*reach;
      const q=vertex(a,r+h,side*.5,depth+w*.93);
      const left=vertex(a,r+h+w*side/reach,.5*side-w,depth);
      const right=vertex(a,r+h-w*side/reach,.5*side+w,depth);
      facet(left,start,q,material);facet(right,start,q,material);
      facet(left,q,tip,material);facet(right,q,tip,material);
      points.push(start,tip,left,right);
      return tip;
    }
    const crown=vertex(0,0,0,29),rim=[];
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      blade(a+PI/6,14,43,9,0,0,edges);
      for(const sign of [-1,1]){
        blade(a,37,35,5.3,36*sign,1,edges);
        blade(a,63,26,4.2,21*sign,2,shades);
        if(!light)blade(a,75,17,2.1,14*sign,4,edges);
      }
      tips.push(blade(a,9,108,10.5,0,4,shades));
      blade(a,8,36,9.3,0,13,edges);
      rim.push(vertex(a+PI/6,16,0,20));
    }
    for(let i=0;i<6;i++)facet(crown,rim[i],rim[(i+1)%6],golds);
    const ease=k=>clamp(k)**2*(3-2*clamp(k));
    let lx,ly,lz,mid,opacity,ray;
    function project(t,side){
      const open=ease((t-.63)/.94),release=ease((t-2.85)/.64);
      opacity=ease((t-1.11)/.66)*(1-release);
      const spin=side*(1.71*(1-open)-.17*(t-2.01)-.36*release);
      const yaw=side*.51*sin(1.91*(t-1.56)),tilt=.28*cos(t*2.35);
      const ca=cos(spin),sa=sin(spin),cy=cos(yaw),sy=sin(yaw),ct=cos(tilt),st=sin(tilt);
      const size=.49+.51*open+.16*release;
      mid=-34+5*sin(t*2.3);
      ray=side*138*sin(3.83*t);
      // Мягкая перспектива. Лицевая и дальняя стороны по-разному преломляют свет.
      for(const n of nodes){
        const x=ca*n.x-sa*n.y,y=ca*n.y+sa*n.x;
        const z=cy*n.z-sy*x,d=size*635/(635-z*ct-y*st);
        n.u=(cy*x+sy*n.z)*d;n.v=(y*ct-z*st)*d+mid;n.depth=z*ct+y*st;
      }
      lx=.72*sin(t*3.1+yaw);ly=-.65*cos(t*2.5+tilt);lz=.42+.17*sin(t*5.7);
    }
    function draw(g,t,side){
      if(!opacity)return;
      shine(g,0,mid,161,opacity*.88,blue);
      g.save();
      g.globalAlpha=opacity*.91;g.lineWidth=.89;g.strokeStyle='#d5feffca';g.lineJoin='round';
      for(const {a,b,c,nx,ny,nz,material} of faces){
        // Узкий движущийся блик полируется по линии отражения от каждой грани.
        const distance=(a.u+b.u+c.u)*.333-.14*(a.v+b.v+c.v)-ray;
        const spec=nx*lx+ny*ly+nz*lz+.64*clamp(1-abs(distance)/16);
        g.fillStyle=material[Math.floor(clamp(.34+spec*.65)*5.99)];
        g.beginPath();g.moveTo(a.u,a.v);g.lineTo(b.u,b.v);g.lineTo(c.u,c.v);
        g.closePath();g.fill();if(!light)g.stroke();
      }
      g.restore();
      for(let j=0;j<tips.length;j++){
        const tip=tips[j],spark=clamp(.6+.45*sin(t*6-j*1.2));
        shine(g,tip.u,tip.v,11+spark*18,opacity*spark,j%2?ice:gold);
      }
      shine(g,crown.u,crown.v,55,opacity*.76);
      shine(g,crown.u,crown.v,22,opacity,ice);
      if(!light)for(let j=0;j<rim.length;j++){
        const point=rim[j],intensity=opacity*clamp(.24+.87*cos(j*PI/3-t*4.2));
        shine(g,point.u,point.v,14,intensity,gold);
        const b=tips[(j+1)%6],q=clamp(1-abs(ray+b.u)*.023);
        if(q>.24)shine(g,b.u*.62,mid+(b.v-mid)*.68,22,q*opacity,ice);
      }
      // Парные отражения кристалла на выпуклой поверхности стекла.
      if(!light){
        for(const sign of [-1,1]){
          const a=(sign>0?5.8:3.58)+side*.17*cos(t*2.9);
          g.lineWidth=2;g.strokeStyle='#d3ffff';
          g.globalAlpha=opacity*.46;g.beginPath();g.arc(0,0,188,a-.27,a+.26);g.stroke();
          shine(g,182*cos(a),182*sin(a),51,opacity*.69,ice);
        }
      }
    }
    function embers(g,t,side){
      // Искры скользят по дугам к окошкам домика и двум макушкам.
      for(let j=0;j<3;j++){
        const u=(t-3.03-j*.19)/1.32;
        if(u<=0||u>1.21)continue;
        const x=j===0?94:j===1?-101:167,y=j===0?86:j===1?13:37;
        const n=light?4:10;
        for(let i=0;i<n;i++){
          const v=u-.21*i/n;
          if(v<0||v>1)continue;
          const power=(1-i/n)*clamp(5*v)*clamp((1-v)*9);
          const px=x*(.38+.62*v)+side*21*sin(v*PI);
          const py=(j?2:24)*(1-v)+v*y-(j?68:48)*v*(1-v)*4;
          shine(g,px,py,i===0?16:6,power,j===2?ice:gold);
          if(i===0&&!light)shine(g,px,py,6,power,ice);
        }
      }
    }
    return {points,project,draw,embers};
  }
  function snow(g){
    const balls=[],count=light?136:370,flake=light?null:crystal();
    const highlights=[[4.01,2.1,54,.88],[5.53,1.3,36,.57],[3.46,1.1,18,.48]];
    const rim=new Path2D(),bedClip=new Path2D();
    rim.arc(0,0,197,0,tau);bedClip.rect(-200,-200,400,341);
    const resting=p=>p.rest;
    let prism;
    const R=195;
    let elapsed=9,side=1,power=1,look=0,aim=0;
    g.translate(208,208);
    function kick(direction,force=1){
      prism??=icePrism();
      side=direction||-side;
      power=force;
      look=side*power*.78;
      const renewed=elapsed<2;
      // Перемешиваем снег при новом запуске, сохраняя уже выделенные частицы.
      if(elapsed>=9){
        for(let i=0;i<count;i++){
          const a=tau*random(),r=123*sqrt(random()),p=balls[i]??={};
          p.x=r*cos(a);p.z=r*sin(a);p.y=104+random()*26;
          p.size=.63+random()**3*1.72;p.phase=tau*random();p.spin=random()*2-1;
        }
      }
      const inertia=renewed ? .32 : 0,speed=sqrt(power);
      for(let i=0;i<balls.length;i++){
        const p=balls[i];
        p.node=i%2===0?prism.points[(i*19/2)%prism.points.length]:null;
        p.released=false;
        p.rest=false;
        const floor=clamp((p.y+55)/120);
        // Новый толчок сохраняет часть текущей скорости. Ближе к дну импульс сильнее.
        p.vx=(p.vx||0)*inertia+(41+random()*176)*side*power+random()*229-114;
        p.vz=(p.vz||0)*inertia+(random()-.5)*428;
        p.vy=(p.vy||0)*inertia+(1-floor)*(75+random()*150)-floor*(268+random()*705)*speed;
        p.lag=renewed ? .06*random() : .22*random();
      }
      elapsed=0;
    }
    function step(dt){
      elapsed+=dt;
      look+=(aim-look)*(1-exp(-8*dt));
      const swirl=side*power*exp(-1.23*elapsed),vortex=exp(-.85*elapsed),drag=exp(-2.15*dt);
      const gather=elapsed>.47&&elapsed<3.51;
      if(gather)prism.project(elapsed,side);
      const grip=clamp((elapsed-.47)/.84),spring=10+grip*8;
      const spiral=side*(1-grip)*5.8,k=spring*spring;
      for(const p of balls){
        if(p.rest)continue;
        if(p.lag>0){p.lag-=dt;continue;}
        if(gather&&p.node&&elapsed<2.86+p.phase*.083){
          const n=p.node;
          p.vx+=dt*(k*(n.u-p.x)-2*spring*(p.vx+spiral*(p.y+34)));
          p.vy+=dt*(k*(n.v-p.y)-2*spring*(p.vy-spiral*p.x));
          p.vz+=dt*(k*(58+n.depth-p.z)-2*spring*p.vz);
        }else{
          if(p.node&&elapsed>2.86&&!p.released){
            p.released=true;
            p.vx=1.6*p.x+177*sin(p.phase);p.vy=1.38*(p.y+34)+106*cos(p.phase);
            p.vz=130*p.spin;
          }
          const roll=p.phase+elapsed*(2+p.spin);
          const eddy=sin(.019*p.y+roll*.43+elapsed);
          p.vx=drag*p.vx+dt*(44*sin(roll)-4.5*p.y*swirl+1.6*p.z*vortex);
          p.vz=drag*p.vz+dt*(47*cos(roll)-1.6*p.x*vortex);
          p.vy=drag*p.vy+dt*(79+p.size*46+4.5*p.x*swirl+106*eddy*vortex);
        }
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
        const d2=p.x*p.x+p.y*p.y+p.z*p.z;
        if(d2>R*R){
          const s=R/sqrt(d2);
          p.x*=s;p.y*=s;p.z*=s;
          const normal=max(0,(p.x*p.vx+p.y*p.vy+p.z*p.vz)/(R*R))*1.28;
          p.vx-=normal*p.x;p.vy-=normal*p.y;p.vz-=normal*p.z;
        }
        const bed=124+p.z*.12;
        if(p.y>bed){p.y=bed;p.vy=p.vz=p.vx=0;p.rest=!p.node||p.released;}
      }
    }
    function draw(dt){
      while(dt>1e-12){const d=min(dt,1/60);step(d);dt-=d;}
      g.clearRect(-208,-208,416,364);
      if(elapsed>7.5||elapsed>6.3&&balls.every(resting)){elapsed=9;return;}
      const blur=light?0:exp(-elapsed*3)*.011;
      g.save();
      // Два независимых ограничения исключают следы на подставке и за ободком.
      g.clip(rim);g.clip(bedClip);
      if(elapsed>1&&elapsed<3.51)prism.draw(g,elapsed,side);
      if(elapsed>3&&elapsed<5.2)prism.embers(g,elapsed,side);
      const focal=clamp((elapsed-1.19)*2)*clamp((3.45-elapsed)*2);
      const fade=clamp((7.5-elapsed)*1.6);
      const trail=!light&&elapsed>.5&&elapsed<1.46?.024*sin((elapsed-.5)*PI/.96):0;
      for(const p of balls){
        if(p.rest||p.lag>0)continue;
        const x=p.x,y=p.y,depth=(p.z+R)/(R*2);
        // В задней половине шара снег скрывается за горами, лесом и домиком.
        if(p.z<-40&&y>5+24*sin(x*.047))continue;
        const alpha=clamp((124+p.z*.12-y)/15)*fade*(1-focal*(p.node ? .78 : .38));
        if(!alpha)continue;
        const r=p.size*(.6+depth*.8),shineAt=sin(p.phase+elapsed*4.4);
        g.fillStyle=p.spin>.86?'#ffe9b9':depth<.38?'#c4e7ff':'#f6fcff';
        g.globalAlpha=clamp((.59+depth*.41+.14*shineAt)*alpha);
        if(trail&&p.node&&r>1.03){
          stroke(g,x,y,x-p.vx*trail,y-p.vy*trail,'#97e0ffa8',r*.92);
        }
        if(flake&&depth>.56&&p.size>1.92){
          g.save();
          g.translate(x,y);
          g.rotate(p.phase+p.spin*elapsed*1.8);
          g.scale(.58+.42*abs(sin(p.phase+elapsed*2)),1);
          const size=2.47*r;
          g.drawImage(flake,-size,-size,size*2,size*2);
          g.restore();
        }else if(depth>.8&&r>1.55){
          shine(g,x,y,r*2.35,alpha*.67,pearl);
        }else{
          // Короткий след сохраняет направление в момент сильного броска.
          if(blur>.002&&abs(p.vy)>170)stroke(g,x,y,x-p.vx*blur,y-p.vy*blur,'#e0f6ff77',r*.92);
          dot(g,x,y,r);
        }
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
      // Свет в стекле следует за волной, граница шара остаётся неподвижной.
      if(elapsed<3.6){
        const shimmer=exp(-elapsed*1.38),tilt=side*sin(elapsed*8.6)*shimmer*.39;
        for(const [a,w,size,opacity] of highlights){
          const angle=a+tilt+.094*look;
          g.beginPath();g.arc(0,0,193,angle-.18,angle+.14);
          g.strokeStyle='#e3faff';g.lineWidth=w;g.globalAlpha=shimmer*opacity;g.stroke();
          shine(g,187*cos(angle),187*sin(angle),size,shimmer*opacity,ice);
        }
        // Отражение окна в выпуклой линзе. Оконная рама распадается на два блика.
        if(!light){
          const a=3.85+.22*look+tilt*.52;
          g.save();g.rotate(a);
          for(let i=0;i<2;i++){
            g.globalAlpha=shimmer*(i ? .085 : .19);
            g.fillStyle='#cef7ff';
            g.beginPath();g.ellipse(171-i*13,-14+i*8,6-i,46-i*8,-.08,0,tau);g.fill();
          }
          g.restore();
        }
        g.globalAlpha=shimmer*.19;g.lineWidth=1.35;g.strokeStyle='#d2f3ff';
        g.beginPath();
        for(let x=-131;x<=131;x+=4){
          const y=114+shimmer*(11*sin(.034*x-elapsed*8)+x*tilt*.3);
          g.lineTo(x,y);
        }
        g.stroke();
      }
      g.restore();
    }
    return {draw,kick,
      point(x){aim=x;},
      clear(){elapsed=9;g.clearRect(-208,-208,416,364);},
      get age(){return elapsed;},get side(){return side;},
      get active(){return elapsed<=7.5;},get glow(){return .52*exp(-3*elapsed);}};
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
    const ratio=light? .39:.76;
    const lamps=layer(plate,'light',globe?720:1040,globe?550:560,ratio);
    const glass=globe&&layer(plate,'drift',416,364,light? .72:1.35);
    if(!lamps||(globe&&!glass))return;
    // Раскладываем генерацию хвои на короткие фрагменты. Повторно используем готовый рисунок.
    const tree=globe||!light;
    const build=tree&&!evergreen[+globe]?decorate(globe):null;
    let branchFrame=0,painted=false;
    function branch(){
      branchFrame=0;
      if(!tree||painted||!inView()||!host.isConnected)return;
      const limit=performance.now()+(light?2:4);
      while(!evergreen[+globe]){
        if(build.next().done&&!evergreen[+globe]){painted=true;return;}
        if(performance.now()>=limit&&!evergreen[+globe]){
          branchFrame=requestAnimationFrame(branch);return;
        }
      }
      plate.insertBefore(evergreen[+globe].canvas,lamps.canvas);
      painted=true;
      if(!running&&!festive()&&!manual)paint(sceneTime);
    }
    gold??=halo(true);ice??=halo(false);
    amber??=bloom([[0,'#ffc554cb'],[.3,'#ff9b2682'],[1,'#ff851300']]);
    pearl??=bloom([[0,'#fff2c2b9'],[.32,'#b7eeff56'],[1,'#5494ff00']]);
    bokeh??=bloom([[0,'#ffb34e88'],[.52,'#ffc960b3'],[.65,'#ffd27d88'],[1,'#ff9e1d00']]);
    glint??=bloom([[0,'#fffbeacc'],[.34,'#ffd18860'],[1,'#ffaf4300']]);
    mist??=bloom([[0,'#e1f4ffce'],[.46,'#c7e4ff73'],[1,'#a2dbff00']]);
    lamps.translate(globe?-820:-640,0);
    const paint=atmosphere(globe,lamps,wildlife(plate,globe)),flakes=glass&&snow(glass);
    // Свечение, отражения и летящий снег всегда ближе зрителю, чем силуэты.
    plate.append(lamps.canvas);
    if(glass)plate.append(glass.canvas);
    const show=globe?null:valleyShow(host,plate,lamps);
    const resize=show&&window.ResizeObserver?new ResizeObserver(()=>{
      if(show.active)show.project();
    }):null;
    const key=document.createElement('button');
    key.type='button';key.className='motion-key';
    key.setAttribute('aria-label','Анимация обложки');
    const trigger=host.querySelector('.let-snow');
    const ornament=host.querySelector('.pendant'),badge=trigger?.querySelector('.shake-hint svg');
    let swing,wink,pressure=0,slow=light,scheduled=0,flightDue=0;
    let running=motion(),manual=false,visible=false,last=0,sceneTime=0,nextLight=0,frame=0,timer=0;
    function stop(){
      clearTimeout(timer);
      cancelAnimationFrame(branchFrame);
      cancelAnimationFrame(frame);
      timer=frame=last=flightDue=0;
    }
    function inView(){
      return visible&&!document.hidden&&!root.classList.contains('line-viewing');
    }
    function festive(){
      return !!(show?.active||valley?.active);
    }
    function allowed(){
      return inView()&&host.isConnected&&(running||(manual&&flakes?.active)||festive());
    }
    function request(){
      if(allowed()&&!frame)frame=requestAnimationFrame(tick);
    }
    function tick(now){
      frame=0;
      if(!allowed())return;
      // На замедленном процессоре setTimeout может опаздывать на сотни
      // миллисекунд. Пока летим, пропускаем промежуточные кадры до срока
      // без вызовов Canvas и WebGL. После пролёта возвращаемся к таймеру.
      if(flightDue&&now+.6<flightDue){request();return;}
      // При перегрузке устройства оставляем геометрию, снижаем частоту.
      // Единичное долгое событие и возврат из фона не влияют на оценку.
      const busy=last&&now-last>scheduled+41;
      pressure=busy?min(8,pressure+2):max(0,pressure-.5);
      if(pressure>=6)slow=true;
      const dt=last?min((now-last)/1000,.16):0;
      last=now;
      if(running)sceneTime+=dt;
      if(show&&!greeted&&running&&!slow&&sceneTime>.85){
        greeted=true;show.launch();valley?.launch();
      }
      if(show?.active||((running||manual)&&now>=nextLight)){
        paint(sceneTime,flakes?.glow,flakes?.age);
        if(show?.active)show.draw(dt);
        nextLight=now+(slow?(flakes?.active?126:109):38);
      }
      if(flakes?.active){
        flakes.draw(dt);
        if(!flakes.active){
          if(manual)paint(sceneTime);
          manual=false;
          glass.canvas.classList.remove('fall');
          host.classList.remove('shaken');
        }
      }
      valley?.tick(dt);
      if(!globe&&!running&&!festive())sync();
      if(!allowed())return;
      // Ограничиваем число пробуждений, даже если экран поддерживает 120 Гц.
      if(valley?.active){
        scheduled=1000/(slow?18:30);
        flightDue=flightDue>now-scheduled?flightDue+scheduled:now+scheduled;
        request();return;
      }
      flightDue=0;
      if(flakes?.active)scheduled=slow?31:10;
      else if(festive())scheduled=slow?85:24;
      else scheduled=slow?112:43;
      timer=setTimeout(request,scheduled);
    }
    function sync(){
      stop();
      host.classList.toggle('lit',running&&inView());
      if(!inView()){swing?.pause();wink?.pause();}
      else if(manual||running){
        if(swing?.playState==='paused')swing.play();
        if(wink?.playState==='paused')wink.play();
      }
      if(tree&&!painted&&inView())branchFrame=requestAnimationFrame(branch);
      const playing=running||festive();
      key.setAttribute('aria-pressed',String(playing));
      key.title=playing?'Приостановить анимацию обложки':'Оживить обложку';
      request();
    }
    function setMotion(value){
      running=value;
      manual=false;
      if(!running){
        show?.stop();valley?.stop();
        swing?.cancel();wink?.cancel();
        if(flakes){flakes.clear();glass.canvas.classList.remove('fall');}
        host.classList.remove('shaken','lit');
        paint(sceneTime);
      }
      sync();
    }
    key.onclick=()=>{
      setMotion(!(running||festive()));
      try{localStorage.setItem(saveKey,running?'1':'0');}catch{}
    };
    if(show){
      show.button.hidden=false;
      show.button.onclick=()=>{greeted=true;show.launch();valley?.launch();sync();};
      resize?.observe(box);
      if(!running)greeted=true;
    }
    function shake(direction,force){
      manual=!running;
      flakes.kick(direction,force);
      direction=flakes.side;
      glass.canvas.classList.add('fall');
      host.classList.add('shaken');
      wink?.cancel();
      wink=badge?.animate?.([0,-19,15,-8,0].map(d=>({transform:'rotate('+d+'deg)'})),{duration:420});
      // Подвес держится за верхнее звено. Амплитуда зависит от скорости жеста.
      if(ornament?.animate&&!light){
        const from=swing?.playState==='running'?getComputedStyle(ornament).transform:'rotate(0deg)';
        swing?.cancel();
        const turns=[3.9,-2.8,1.9,-1.1,.6,0].map(deg=>({
          transform:'rotate('+deg*force*direction+'deg)',easing:'ease-in-out'
        }));
        swing=ornament.animate([{transform:from,easing:'ease-out'},...turns],{duration:2310});
      }
      nextLight=0;
      sync();
    }
    if(trigger){
      let start=null,swiped=false;
      trigger.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        swiped=false;
        start={x:e.clientX,y:e.clientY,time:e.timeStamp,id:e.pointerId};
        trigger.setPointerCapture(e.pointerId);
      };
      trigger.onpointercancel=()=>{start=null;flakes.point(0);};
      trigger.onpointermove=e=>{
        if(start&&start.id===e.pointerId)flakes.point(max(-1,min(1,(e.clientX-start.x)/80)));
      };
      trigger.onpointerup=e=>{
        if(!start||e.pointerId!==start.id)return;
        const dx=e.clientX-start.x,dy=e.clientY-start.y,dt=e.timeStamp-start.time;
        start=null;flakes.point(0);
        if(abs(dx)<24||abs(dx)<abs(dy)*1.3)return;
        swiped=true;
        const speed=abs(dx)/max(60,dt);
        shake(Math.sign(dx),.78+.65*clamp(speed/1.1));
      };
      trigger.onclick=event=>{
        if(event.detail&&swiped){swiped=false;return;}
        const rect=glass.canvas.getBoundingClientRect();
        const direction=event.detail?(event.clientX-rect.left)/rect.width-.5:0;
        shake(abs(direction)>.12?Math.sign(direction):0,1);
      };
    }
    box.replaceChildren(plate);
    host.querySelector(globe?'.cover-copy .actions':'.sky-copy').append(key);
    host.classList.add('live');
    const valley=globe?null:window.ebWinterValley?.({host,plate,light});
    if(!running)paint(0);
    const observer=new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;
      sync();
    });
    observer.observe(box);
    sync();
    return {host,sync,update(){setMotion(motion());},dispose(){
      stop();observer.disconnect();swing?.cancel();wink?.cancel();
      valley?.dispose();
      if(show){
        resize?.disconnect();show.stop();
        show.button.hidden=true;show.button.onclick=null;
      }
      key.remove();
      // Кешируем только саму ветку. Иначе элемент через parentNode
      // удерживал бы старую панораму, слои освещения и снежного шара.
      evergreen[+globe]?.canvas.remove();
      box.replaceChildren();
      host.classList.remove('live','shaken','lit');
      if(trigger)trigger.onclick=trigger.onpointerdown=trigger.onpointermove=trigger.onpointercancel=trigger.onpointerup=null;
    }};
  }

  if(!window.IntersectionObserver||!CSS.supports('width','1cqw'))return;
  let scene,target,loading,visible=false;
  // Дожидаемся именно того WebP, который уже выбрал фон в CSS. На медленной
  // связи снег, огни и кнопка встряхивания не должны появляться в пустоте.
  function coverURL(host){
    const value=getComputedStyle(host,'::before').backgroundImage;
    return /^url\(["']?([^"')]+)["']?\)$/.exec(value)?.[1];
  }
  function prepare(host){
    if(loading||scene||!visible||target!==host)return;
    const url=coverURL(host);
    if(!url)return;
    const image=loading=new Image();
    image.onload=()=>{
      if(loading!==image)return;
      loading=null;
      if(!visible||target!==host||!host.isConnected)return;
      if(url!==coverURL(host))return prepare(host);
      enter.unobserve(host);
      scene=mount(host);
    };
    image.onerror=()=>{if(loading===image)loading=null;};
    image.src=url;
  }
  const enter=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.target!==target||scene)continue;
      visible=entry.isIntersecting;
      if(visible)prepare(target);
    }
  });
  function reset(){
    enter.disconnect();target=null;visible=false;
    if(loading){loading.onload=loading.onerror=null;loading=null;}
    scene?.dispose();scene=null;
  }
  function refresh(){
    const host=root.classList.contains('winter')&&!reduced.matches&&!still.matches?document.querySelector('.sky'):null;
    if(host===target){scene?.sync();return;}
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
