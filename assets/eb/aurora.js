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
  let spray;
  function* spruce(){
    const g=layer(null,'',260,210,light?1:2);
    g.translate(-1280,0);
    const rand=seed(417);
    g.lineCap='round';
    function* twig(x,y,u,v,front){
      stroke(g,x,y,u,v,'#130f0a',5.5);
      stroke(g,x-1,y-1,u,v,'#735439',2.1);
      const dx=u-x,dy=v-y,len=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
      // Два ряда игл с разным наклоном, светлой кромкой и инеем на верхней стороне.
      for(let side of [-1,1]){
        for(let i=0;i<len*.89;i++){
          if(i&&i%24===0)yield;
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
      [1554,15,1490,144],[1550,90,1538,183],[1480,20,1413,70]]){yield* twig(...v,false);yield;}
    for(const [color,w] of [['#211207',2.7],['#a6834c',1]]){
      g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(1295,-7);
      for(const [x,y] of wire)g.quadraticCurveTo(x-20,y-7,x,y-12);
      g.lineTo(1543,174);g.stroke();
    }
    for(const v of [[1502,-8,1401,20],[1569,-12,1459,75],[1533,-4,1503,82],[1562,55,1526,127]]){yield* twig(...v,true);yield;}
    wire.forEach(([x,y],i)=>bulb(g,x,y,.16*sin(i*7)-.14));
    spray=g.canvas;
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
  function northernLights(g,t,mini=false){
    curtains??=[
      ray([[0,'#9661fb00'],[.25,'#835ce923'],[.55,'#098bde61'],[.71,'#00cbba86'],[.82,'#45ffc8e6'],[.86,'#20eaa372'],[1,'#23bccc00']]),
      ray([[0,'#3228f900'],[.32,'#9464f636'],[.65,'#337dd878'],[.81,'#40ecd7df'],[.91,'#2ba5d335'],[1,'#398dff00']])
    ];
    const step=light?9:5;
    g.save();
    if(mini){
      // Дальний свет под стеклом, только в области неба внутри шара.
      g.beginPath();g.arc(1152,236,182,0,tau);g.clip();
      g.translate(644,68);g.scale(.44,.49);
    }
    for(let i=0;i<(mini?1:2);i++){
      const n=i?285:480,x0=i?838:736;
      for(let x=0;x<n;x+=step){
        const u=x/n,slide=u*12+t*.51+i;
        const fold=sin(slide+.92*sin(slide*.62-t*.23));
        const wave=sin(5.3*u-t*.36+i*1.5);
        const y=(i?245:218)-(i?70:154)*u+23*wave+fold*(i?8:17);
        const h=(i?80:150)+22*sin(slide*2.35)+31*wave+8*sin(x*.31+t);
        const energy=.52+.28*fold+.16*sin(33*u+wave*3+t*.7)+.09*sin(.45*x-t);
        const k=clamp((mini ? .96 : i ? .74 : 1)*sin(PI*u)*energy);
        const width=step*(4.8+.75*wave);
        g.globalAlpha=k*.46;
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

  // Две фары движутся по изгибам дороги в долине.
  const road=[[915,395],[946,399],[961,405],[922,412],[954,418],[958,423],[924,435],[884,443],
    [862,450],[860,454],[869,461],[910,471],[948,479],[991,494],[1017,506],[1012,512],[984,522]];
  function headlights(g,t){
    const p=(t*.54+7)%(road.length-1),i=Math.floor(p),f=p-i;
    const [x,y]=road[i],[u,v]=road[i+1],r=5+.49*p;
    const cx=x+f*(u-x),cy=y+f*(v-y),power=clamp(min(p,16-p));
    shine(g,cx,cy,r,power,ice);
    if(light)return;
    // Свет ложится вдоль дороги. Издали пара фар сливается в одну точку.
    g.save();g.translate(cx,cy);g.rotate(Math.atan2(v-y,u-x));g.globalAlpha=power*.59;
    g.drawImage(pearl,0,-r*.31,r*2.7,r*.62);
    g.fillStyle='#fffee2';g.globalAlpha=power;
    dot(g,0,-p*.096,r*.106);dot(g,0,p*.096,r*.106);g.restore();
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
    const cycle=(t*.237)%1;
    for(let i=0;i<9;i++){
      const u=(cycle+i/9)%1;
      const x=1260+u*(8*sin(t*.71-u*2.7)-10*u);
      shine(g,x,284-u*43,4+12*u,.19*(1-u),mist);
    }
  }
  // Дальний лес подсвечен внизу, свет не ложится поверх опоры и текста.
  const village=[
    [739,441],[735,457],[742,455],[747,459],[731,467],[741,470],[753,465],
    [727,481],[738,486],[747,483],[759,480],[724,504],[738,498],[748,502],[766,497],
    [1478,380],[1474,392],[1483,396],[1473,404],[1481,410],[1486,406],[1470,416],[1484,420]
  ];
  function treeLights(g,globe,t,age){
    const bulbs=globe?strings:village;
    // От нижних веток к верхушке пробегает отсвет от встряхивания.
    const pulse=globe&&age<3.4;
    for(let i=0;i<bulbs.length;i++){
      const [x,y]=bulbs[i];
      const wave=sin(x*.38+y*.21-t*1.36)+.33*sin(t*.57-i*1.73);
      const front=age-.27-(330-y)*.018;
      const sweep=pulse&&front>0&&front<.84?sin(front*PI/.84)**2:0;
      const high=clamp(.51+.31*wave+.66*sweep),r=globe?6:5;
      const warm=i%8!==5;
      shine(g,x,y,r+high*6+5*sweep,high,warm?gold:ice);
      if(!light||sweep){
        g.globalAlpha=clamp(high+.22);g.fillStyle=warm?'#fff5b0':'#bdfbff';dot(g,x,y,globe?1.14:.94);
      }
    }
    if(!globe)return;
    const peak=pulse&&age>1.3&&age<3.3?sin(PI*(age-1.3)/2)**3:0;
    shine(g,1051,248,14+31*peak,.56+.16*sin(t*1.5)+peak);
    if(peak)shine(g,1051,248,58,peak*.5,ice);
    shine(g,1051,343,39,.2+.06*sin(t*1.24)+peak*.27,amber);
  }
  function garland(g,globe,t,kick,age){
    treeLights(g,globe,t,age);
    if(globe){
      farLights.forEach(([x,y,r],i)=>shine(g,x,y,r*1.3,.28+.16*sin(t*.87+i*1.6),bokeh));
      shine(g,1241,352,41,.16+.05*sin(t*.91)+kick*.27,amber);
      if(!light)chimney(g,t);
    }else{
      // Блики на гранях стеклянных игрушек и заснеженном склоне.
      const k=.5+.4*sin(t*1.17);
      shine(g,1613,343,32,k);shine(g,1644,368,23,.9-k*.8);
      shine(g,1547,490,28,.76-k*.5,ice);
      shine(g,1058,467,64,.28+.08*sin(.63*t),amber);
    }
    const points=globe?cab:forest;
    points.forEach(([x,y,r],i)=>{
      const near=globe?r>=30:i<6;
      const pulse=sin(i*1.73-t*1.39+.32*sin(i+t));
      const k=clamp(.5+.32*pulse+.14*sin(i*8-t*2.13)+kick);
      if(near){
        const cool=globe&&i%5===3;
        // Отражённый свет на ближайшей хвое и снегу, смещён от центра лампы.
        shine(g,x+6*sin(i*2),y-(globe?11:16),r*1.5,.18+.34*k,cool?pearl:amber);
        shine(g,x,y,r*(.66+.6*k),.22+.7*k,cool?ice:gold);
        if(k>.76)shine(g,x,y,r*1.4,(k-.76)*1.6,glint);
      }else shine(g,x,y,r*(.62+.6*k),.2+.63*k);
    });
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
        for(const [vx,vy,d,b] of sparkles){
          const drift=max(0,s-.78),px=x+scale*vx+d*drift*16,py=y+scale*vy+drift*drift*(18+d*23);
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

  function glassLights(g,t,age){
    // Блик скользит по кромке сферы. Вспышка при встряхивании отражается на соседней игрушке.
    const impulse=age<2.8?sin(PI*age/2.8)**2:0;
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
  function atmosphere(globe,g){
    const rand=seed(711);
    const stars=Array.from({length:globe?14:light?18:38},()=>[
      globe?1010+rand()*266:734+rand()*731,globe?106+rand()*120:12+rand()*166,
      rand()*8+5,rand()*tau
    ]);
    const flakes=Array.from({length:light?15:36},()=>[rand()*1000,rand()*575,rand()*1.7+.53,rand()*6]);
    return (t,kick=0,age=9)=>{
      g.clearRect(globe?820:640,0,globe?720:1040,globe?550:560);
      if(!globe){
        northernLights(g,t);
        headlights(g,t);
        meteor(g,t+7);
        shine(g,1437,71,97,.26+.1*sin(t*.71),ice);
      }
      if(globe)northernLights(g,t,true);
      garland(g,globe,t,kick,age);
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
        if(!light)glassLights(g,t,age);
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
  function snow(g){
    const balls=[],flake=light?null:crystal();
    const R=195;
    let elapsed=9,side=1,power=1,look=0,aim=0;
    g.translate(208,208);
    function kick(direction,force=1){
      side=direction||-side;
      power=force;
      look=side*power*.78;
      const renewed=elapsed<2;
      const count=light?136:370;
      while(balls.length<count){
        const a=tau*random(),r=123*sqrt(random());
        balls.push({x:r*cos(a),z:r*sin(a),y:104+random()*26,
          size:.63+random()**3*1.72,phase:tau*random(),spin:random()*2-1});
      }
      for(const p of balls){
        p.rest=false;
        const floor=clamp((p.y+55)/120);
        // Новый толчок сохраняет часть текущей скорости. Ближе к дну импульс сильнее.
        const inertia=renewed ? .32 : 0;
        p.vx=(p.vx||0)*inertia+(41+random()*176)*side*power+random()*229-114;
        p.vz=(p.vz||0)*inertia+(random()-.5)*428;
        p.vy=(p.vy||0)*inertia+(1-floor)*(75+random()*150)-floor*(268+random()*705)*sqrt(power);
        p.lag=renewed ? .06*random() : .22*random();
      }
      elapsed=0;
    }
    function step(dt){
      elapsed+=dt;
      look+=(aim-look)*(1-exp(-8*dt));
      const swirl=side*power*exp(-1.23*elapsed),vortex=exp(-.85*elapsed),drag=exp(-2.15*dt);
      for(const p of balls){
        if(p.rest)continue;
        if(p.lag>0){p.lag-=dt;continue;}
        const roll=p.phase+elapsed*(2+p.spin);
        const eddy=sin(.019*p.y+roll*.43+elapsed);
        p.vx=drag*p.vx+dt*(44*sin(roll)-4.5*p.y*swirl+1.6*p.z*vortex);
        p.vz=drag*p.vz+dt*(47*cos(roll)-1.6*p.x*vortex);
        p.vy=drag*p.vy+dt*(79+p.size*46+4.5*p.x*swirl+106*eddy*vortex);
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
        const d2=p.x*p.x+p.y*p.y+p.z*p.z;
        if(d2>R*R){
          const s=R/sqrt(d2);
          p.x*=s;p.y*=s;p.z*=s;
          const normal=max(0,(p.x*p.vx+p.y*p.vy+p.z*p.vz)/(R*R))*1.28;
          p.vx-=normal*p.x;p.vy-=normal*p.y;p.vz-=normal*p.z;
        }
        const bed=124+p.z*.12;
        if(p.y>bed){p.y=bed;p.vy=p.vz=p.vx=0;p.rest=true;}
      }
    }
    function draw(dt){
      while(dt>0){const d=min(dt,1/60);step(d);dt-=d;}
      g.clearRect(-208,-208,416,364);
      if(elapsed>7.5||elapsed>3.6&&balls.every(p=>p.rest)){elapsed=9;balls.length=0;return;}
      const blur=light?0:exp(-elapsed*3)*.011;
      g.save();
      // Два независимых ограничения исключают следы на подставке и за ободком.
      g.beginPath();g.arc(0,0,197,0,tau);g.clip();
      g.beginPath();g.rect(-200,-200,400,341);g.clip();
      for(const p of balls){
        if(p.rest||p.lag>0)continue;
        const x=p.x,y=p.y,depth=(p.z+R)/(R*2);
        // В задней половине шара снег скрывается за горами, лесом и домиком.
        if(p.z<-40&&y>5+24*sin(x*.047))continue;
        const alpha=clamp((124+p.z*.12-y)/15)*clamp((7.5-elapsed)*1.6);
        if(!alpha)continue;
        const r=p.size*(.6+depth*.8),shineAt=sin(p.phase+elapsed*4.4);
        g.fillStyle=p.spin>.86?'#ffe9b9':depth<.38?'#c4e7ff':'#f6fcff';
        g.globalAlpha=clamp((.59+depth*.41+.14*shineAt)*alpha);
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
        for(const [a,w,size,opacity] of [[4.01,2.1,54,.88],[5.53,1.3,36,.57],[3.46,1.1,18,.48]]){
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
      clear(){elapsed=9;balls.length=0;g.clearRect(-208,-208,416,364);},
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
    amber??=bloom([[0,'#ffc554cb'],[.3,'#ff9b2682'],[1,'#ff851300']]);
    pearl??=bloom([[0,'#fff2c2b9'],[.32,'#b7eeff56'],[1,'#5494ff00']]);
    bokeh??=bloom([[0,'#ffb34e88'],[.52,'#ffc960b3'],[.65,'#ffd27d88'],[1,'#ff9e1d00']]);
    glint??=bloom([[0,'#fffbeacc'],[.34,'#ffd18860'],[1,'#ffaf4300']]);
    mist??=bloom([[0,'#e1f4ffce'],[.46,'#c7e4ff73'],[1,'#a2dbff00']]);
    lamps.translate(globe?-820:-640,0);
    const paint=atmosphere(globe,lamps),flakes=glass&&snow(glass);
    const show=globe?null:valleyShow(host,plate,lamps);
    const resize=show&&window.ResizeObserver?new ResizeObserver(()=>{
      if(show.active)show.project();
    }):null;
    const key=document.createElement('button');
    key.type='button';key.className='motion-key';
    key.setAttribute('aria-label','Анимация обложки');
    const trigger=host.querySelector('.let-snow');
    const ornament=host.querySelector('.pendant'),badge=trigger?.querySelector('.shake-hint svg');
    let swing,wink,pressure=0,slow=light,scheduled=0;
    let running=motion(),manual=false,visible=false,last=0,sceneTime=0,nextLight=0,frame=0,timer=0;
    function stop(){
      clearTimeout(timer);
      cancelAnimationFrame(branchFrame);
      cancelAnimationFrame(frame);
      timer=frame=last=0;
    }
    function inView(){
      return visible&&!document.hidden&&!root.classList.contains('line-viewing');
    }
    function allowed(){
      return inView()&&host.isConnected&&(running||(manual&&flakes?.active)||show?.active);
    }
    function request(){
      if(allowed()&&!frame)frame=requestAnimationFrame(tick);
    }
    function tick(now){
      frame=0;
      if(!allowed())return;
      // При перегрузке устройства оставляем геометрию, снижаем частоту.
      // Единичное долгое событие и возврат из фона не влияют на оценку.
      const busy=last&&now-last>scheduled+41;
      pressure=busy?min(8,pressure+2):max(0,pressure-.5);
      if(pressure>=6)slow=true;
      const dt=last?min((now-last)/1000,.16):0;
      last=now;
      if(running)sceneTime+=dt;
      if(show&&!greeted&&running&&!slow&&sceneTime>.85){
        greeted=true;show.launch();
      }
      if(show?.active||(running&&now>=nextLight)){
        paint(sceneTime,flakes?.glow,flakes?.age);
        if(show?.active){
          show.draw(dt);
          if(!show.active&&!running)sync();
        }
        nextLight=now+(slow?(flakes?.active?126:109):38);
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
      scheduled=flakes?.active?(slow?31:10):show?.active?(slow?85:24):slow?112:43;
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
      const playing=running||!!show?.active;
      key.setAttribute('aria-pressed',String(playing));
      key.title=playing?'Приостановить анимацию обложки':'Оживить обложку';
      request();
    }
    function setMotion(value){
      running=value;
      manual=false;
      if(!running){
        show?.stop();
        swing?.cancel();wink?.cancel();
        if(flakes){flakes.clear();glass.canvas.classList.remove('fall');}
        host.classList.remove('shaken','lit');
        paint(sceneTime);
      }
      sync();
    }
    key.onclick=()=>{
      setMotion(!(running||show?.active));
      try{localStorage.setItem(saveKey,running?'1':'0');}catch{}
    };
    if(show){
      show.button.hidden=false;
      show.button.onclick=()=>{greeted=true;show.launch();sync();};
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
    if(!running)paint(0);
    const observer=new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;
      sync();
    });
    observer.observe(box);
    sync();
    return {host,sync,update(){setMotion(motion());},dispose(){
      stop();observer.disconnect();swing?.cancel();wink?.cancel();
      if(show){
        resize?.disconnect();show.stop();
        show.button.hidden=true;show.button.onclick=null;
      }
      key.remove();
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
