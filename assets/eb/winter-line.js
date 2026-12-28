'use strict';
// Один состав и одна камера. Все расстояния заданы в координатах исходных панорам.
(()=>{
  // Панорамы соединены слева направо по одной линии рельсов. Положение состава
  // и угол колёс задаются пройденным путём, камера двигается независимо от колёс.
  const W=1254,H=390,TAU=Math.PI*2,{sin,cos}=Math;
  const leg=9,wait=1.5,ramp=1.3,lap=leg*3+ramp+wait;
  const origin=wait+ramp/2;
  const lines=[
    {name:'Посёлок',h:391,y:366,start:origin+leg},
    {name:'Мост',h:431,y:232,start:origin+2*leg},
    {name:'Вокзал',h:428,y:381,start:wait+.22}
  ];
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>x*x*(3-2*x);
  // При удалении камеры на мосту один оборот проходит меньше пикселей пути.
  // Первообразная ease(t) = t³ − t⁴/2. Интегрируем обратный масштаб, чтобы
  // в любой точке пути r·dθ·scale = ds и на стыке круга фаза точно совпадала.
  const bridgeSpan=.243,baseScale=.748,radius=15;
  const extra=54*TAU*radius-3*W/baseScale;
  function runningGear(s,out){
    const z=clamp(1-Math.abs(2-s)/bridgeSpan),q=z*z*z*(1-.5*z);
    const scale=1/(1/baseScale+extra*ease(z)/(bridgeSpan*W));
    const angle=(s*W/baseScale+extra*(s<2?q:1-q))/radius;
    out.scale=scale;out.angle=angle;return out;
  }
  function journey(time,out={}){
    // Стоянка и два участка равноускоренного движения у вокзала.
    const t=Math.max(0,time%lap-wait),left=lap-wait-t;
    const d=t<ramp?t*t/(2*ramp):left<ramp?3*leg-left*left/(2*ramp):t-ramp/2;
    const s=d/leg,i=Math.floor(s),u=s-i;
    const from=(i+2)%3,to=(from+1)%3;
    out.from=from;out.to=to;out.u=u;out.id=u<.5?from:to;
    out.distance=W*s;out.speed=Math.min(t/ramp,left/ramp,1);
    return out;
  }

  // Маленькие многократно используемые спрайты. Фильтры и тени в цикле не нужны.
  function tile(width,height,paint){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    paint(c.getContext('2d'));
    return c;
  }
  // Для маленьких фигур заранее запекаем контуры, свет и складки одежды.
  // В цикле остаётся поворачивать готовые слои вокруг точек опоры.
  function detail(w,h,paint){
    return tile(w*3,h*3,p=>{
      p.scale(3,3);
      paint((color,path)=>{p.fillStyle=color;p.fill(new Path2D(path));},(x,y,colors)=>{
        const g=p.createLinearGradient(0,0,x,y);
        colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
        return g;
      });
    });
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
    // Взвесь снега рассеивает свет. Узкая сердцевина и мягкая полутень
    // расходятся от отражателя. Считаем профиль один раз при сборке сцены.
    const image=c.createImageData(330,126),data=image.data;
    for(let x=0;x<330;x++){
      const d=329-x,fall=(x/329)**1.15/(1+d*.009);
      for(let y=0;y<126;y++){
        const k=4*(y*330+x),r=Math.abs(y-62.5)/(6+d*.19);
        data[k]=255;data[k+1]=235-d*.08;data[k+2]=193-d*.13;
        data[k+3]=255*fall*(.48*Math.exp(-r*r*5)+.46*Math.exp(-r*r*1.1));
      }
    }
    c.putImageData(image,0,0);
  }
  // Центры реальных лампочек на панорамах 1254 и на ближней хвое 468 × 624.
  const bulbs=[
    [[76,146],[105,76],[149,83],[170,60],[207,39],[276,47],[255,84],[208,126],[194,140],[272,124],[297,144],[86,185],
      [213,219],[273,203],[186,246],[311,255],[88,309],[147,295],[216,338],[233,298],[307,316],[322,329],
      [384,40],[431,28],[884,174],[910,104],[943,174],[978,167],[1062,130],[1079,179],[1132,173],[1176,179],[1216,175]],
    [[56,136],[78,58],[74,214],[147,318],[98,374],[176,288],[180,227],[155,252],
      [1134,162],[1127,176],[1171,171],[1160,215],[1141,216],[1134,234]],
    [[75,21],[41,41],[74,42],[72,97],[89,112],[32,106],[28,160],[79,149],[106,181],[141,200],[65,205],
      [143,246],[69,257],[43,260],[88,303],[58,320],[93,329],[144,349],[169,333],[305,236],[354,240],[408,210],
      [445,249],[706,268],[1146,309],[1165,303]]
  ];
  const pineLights=[[130,255],[186,301],[118,353],[61,432],[280,438],[293,454],[369,421],[397,418],[146,536],[345,526]];
  // Веточка растёт вправо из (0,0). Иголки по спирали вокруг побега,
  // с укорочением к почке. Нижний ряд в тени, на верхнем видна кромка инея.
  function sprig(warm,droop=false){
    return tile(208,120,p=>{
      p.scale(2,2);p.translate(6,20);
      const palette=warm?['#100f08','#282512','#4a411f','#80622c','#c89751','#ffdfa0']
        :['#041214','#102426','#203535','#364d53','#708c9f','#c3dbf0'];
      function twig(x,y,length,drop,n){
        p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+length*.58,y-4,x+length,y+drop);
        p.strokeStyle=palette[1];p.lineWidth=1.6;p.stroke();
        for(let i=0;i<n;i++){
          const u=i/n,k=i*2.39996+x+Number(droop),side=cos(k),depth=sin(k);
          const a=x+length*u*(1.16-.16*u),b=y+u*((drop+8)*u-8);
          const tilt=Math.atan2(2*(drop+8)*u-8,length*(1.16-.32*u));
          const angle=tilt+side*(1.21-.47*u)+.34*sin(k*7.63+i*2.83);
          const size=(11.5+3.4*sin(k*4.39))*(1-.31*u*u)*(.58+.42*Math.abs(side));
          const tx=a+size*cos(angle),ty=b+size*sin(angle);
          const level=clamp(.42-side*.21+depth*.13+.18*sin(k*11.439)+.19*cos(k*.73+i*i*.62));
          p.fillStyle=palette[Math.round(level*5)];
          p.beginPath();p.moveTo(a-.62*sin(angle),b+.62*cos(angle));
          p.quadraticCurveTo((a+tx)/2,(b+ty)/2+.77,tx,ty);
          p.lineTo(a+.62*sin(angle),b-.62*cos(angle));p.fill();
        }
      }
      twig(9,0,droop?28:45,21,103);twig(41,2,droop?21:34,droop?28:22,89);
      twig(23,1,39,-4,75);twig(0,0,84,droop?25:12,165);
      // Неровный снежный гребень с холодной полутенью между комочками.
      const snow=p.createLinearGradient(0,-11,-3,9);
      snow.addColorStop(0,warm?'#ffebc9':'#d7eaff');snow.addColorStop(.36,warm?'#cca783':'#88a4c8');
      snow.addColorStop(.82,warm?'#684122':'#314867');snow.addColorStop(1,'#0e203900');
      const crest=x=>-3+(droop?.008:.0045)*(x-34)**2+sin(x*.36)+1.2*cos(x*.17+Number(warm));
      p.fillStyle=snow;p.beginPath();
      for(let i=0;i<83;i++){
        const x=77*((i*.618)%1),y=crest(x)+1.6*cos(i*3.1),r=2.6+1.55*sin(i*7.3)+1.8*sin(x*.047)**2;
        p.moveTo(x+r,y);p.arc(x,y,r,0,TAU);
      }
      p.globalAlpha=.84;p.fill();
      for(let j=0;j<213;j++){
        const x=6+72*((j*.618)%1),y=crest(x)-2+4.5*sin(17*j),r=.45+.32*cos(4.3*j);
        p.fillStyle=palette[j%3?5:3];p.globalAlpha=.32+.18*sin(j*6.8);
        p.beginPath();p.arc(x,y,r,0,TAU);p.fill();
      }
      const feather=p.createLinearGradient(0,0,33,0);
      feather.addColorStop(0,'#0000');feather.addColorStop(1,'#000');
      p.globalCompositeOperation='destination-in';p.globalAlpha=1;p.fillStyle=feather;
      p.fillRect(-6,-20,104,60);
    });
  }
  // Точка крепления, длина со знаком стороны и наклон побега под снегом.
  const boughs=[
    [[258,47,.97,.32],[276,109,.79,.17],[274,163,.93,.29],[272,230,1.04,.22],[269,282,.82,.16],[404,-3,1.13,.08]],
    [[139,80,.48,.15],[152,138,.51,.25],[166,196,.58,.21],[1168,161,-.39,.19],[1150,223,-.48,.21]],
    [[76,38,.44,.28],[84,89,.38,.35],[99,151,.59,.38],[105,199,.58,.22],[101,231,.73,.23],[111,288,.78,.28]],
    [[230,106,.84,.05],[253,161,1.02,.23],[216,168,-.91,.19],[101,204,-.65,.18],[263,208,.88,.13],
      [174,249,-.82,.21],[222,279,-.93,.29],[369,268,.76,.14],[79,316,-.81,.20],[294,319,.89,.28],
      [156,353,-.93,.29],[327,373,1.21,.19],[203,426,-1.08,.24],[357,459,.97,.26],[112,469,-1.1,.37],[245,472,.83,.11]]
  ];
  function renderer(c,lite,model){
    const gold=halo('255,158,49'),white=halo('255,248,213'),red=halo('255,37,5');
    const ice=halo('193,236,255'),aqua=halo('16,248,200'),shadow=halo('0,0,8');
    const wheel=tile(64,64,makeWheel),beam=tile(330,126,headlight);
    const frame=tile(960,54,underframe);
    // У тележек тень плотнее, между кузовами на снег попадает свет.
    // Профиль переиспользуется целиком и сдвигается вместе с ближним рельсом.
    const contact=tile(1120,48,p=>{
      p.translate(66,24);
      for(const x of [241,736]){
        p.globalAlpha=.6;p.drawImage(shadow,x-305,-21,610,42);
        p.globalAlpha=.8;p.drawImage(shadow,x-257,-11,514,20);
      }
      for(const x of [124,348,578,894]){
        p.globalAlpha=.81;p.drawImage(shadow,x-114,-12,228,27);
      }
      p.globalAlpha=1;
      for(const x of [60,124,188,284,348,412,548,608,864,924]){
        p.drawImage(shadow,x-20,-4,40,9);
        p.drawImage(shadow,x-9,-2,18,5);
      }
    });
    const plume=lite?null:tile(200,62,p=>{
      // Неравномерная кромка снежной пыли без покадрового шума и фильтров.
      for(let j=0;j<57;j++){
        const u=(j*.61803399)%1,x=18+u*144,r=7+u*27;
        const y=49-u*(15+10*sin(j*91));
        p.globalAlpha=(1-u)*.41;
        p.drawImage(ice,x-r,y-r*.61,2*r,r*1.22);
      }
    });
    // У взвеси нет резкой границы. Один профиль переиспользуем для тумана
    // в долине, конденсата на платформе и остатков дыма от залпов.
    const cloud=tile(128,70,p=>{
      for(let j=0;j<21;j++){
        const x=64+32*sin(j*4.8),y=35+12*cos(j*2.7),r=15+11*sin(j*3.1)**2;
        p.globalAlpha=.38;
        p.drawImage(ice,x-r,y-r*.82,2*r,r*1.64);
      }
    });
    const defocus=tile(24,24,p=>{
      const disk=p.createRadialGradient(12,12,0,12,12,12);
      disk.addColorStop(0,'#fff');disk.addColorStop(.38,'#f1faffd8');
      disk.addColorStop(.69,'#d7edff60');disk.addColorStop(1,'#c3ddff00');
      p.fillStyle=disk;p.fillRect(0,0,24,24);
    });
    // Блики имеют постоянные координаты на насте. Камера увозит их
    // немного быстрее самих шпал, свет фар проявляет их только на миг.
    const crust=lite?null:tile(352,18,p=>{
      for(let j=0;j<91;j++){
        const x=6+340*((j*.618)%1),y=8+6*cos(j*5.42);
        const r=1+(j%5);
        p.globalAlpha=.33+.19*sin(j*1.74);
        p.drawImage(white,x-r,y-1.6,r*2,3.2);
      }
    });
    // У каждого плана свой список. Размер, фокус и скорость до встречи с
    // ветром постоянны. Не обходим все снежинки дважды за один кадр.
    const farSnow=[],nearSnow=[];
    for(let i=0;i<(lite?21:88);i++){
      const depth=(i%4+1)/4,w=1+.45*cos(i*27);
      (depth>.7?nearSnow:farSnow).push({
        x:W*((i*.61803)%1),y:420*((i*.4573+.63)%1),depth,w,phase:2.4*i,
        fall:27+depth*66,r:w*(1.15+1.9*depth),focus:depth===1&&w>1.17?2.16:1
      });
    }
    // В переходах виден лишь участок каждой панорамы. Отсекаем дальние
    // источники до подготовки команд Canvas, особенно в крупном плане.
    let leftEdge=-Infinity,rightEdge=Infinity,topEdge=-Infinity,bottomEdge=Infinity;
    let loX=0,hiX=W,loY=0,hiY=H;
    function bounds(x=0,y=0){
      leftEdge=loX-x;rightEdge=hiX-x;topEdge=loY-y;bottomEdge=hiY-y;
    }
    function unbound(){
      leftEdge=topEdge=-Infinity;rightEdge=bottomEdge=Infinity;
    }
    function shine(sprite,x,y,r,a=1,ry=r){
      if(x+r<=leftEdge||x-r>=rightEdge||y+ry<=topEdge||y-ry>=bottomEdge||a<.008){c.globalAlpha=1;return;}
      c.globalAlpha=clamp(a);c.drawImage(sprite,x-r,y-ry,r*2,ry*2);c.globalAlpha=1;
    }
    function star(x,y,r,a){
      if(x+r<=leftEdge||x-r>=rightEdge||y+r<=topEdge||y-r>=bottomEdge)return;
      shine(gold,x,y,r,a);shine(white,x,y,r*.2,a);
      if(!lite&&a>.72){
        shine(white,x,y,r*.83,(a-.72)*2,1.45);
        shine(white,x,y,1.2,(a-.72)*1.6,r*.81);
      }
    }
    // У стеклянной лампочки тёплая полутень, яркая нить и слабое рассеяние
    // по граням инея. Весь оптический профиль выводится одним drawImage.
    const glass=tile(96,96,p=>{
      p.drawImage(gold,0,0,96,96);
      p.globalCompositeOperation='lighter';p.globalAlpha=.6;
      p.drawImage(gold,22,22,52,52);p.drawImage(white,36,36,24,24);
      p.globalAlpha=.44;p.drawImage(white,9,46,78,4);p.drawImage(white,46,25,4,46);
      p.globalAlpha=1;p.drawImage(white,41,38,14,20);
    });
    function garland(points,t,r,intensity=1){
      for(let j=0;j<points.length;j+=lite?2:1){
        const [x,y]=points[j],radius=r*(1+.18*sin(5*j));
        if(x+radius<=leftEdge||x-radius>=rightEdge||y+radius<=topEdge||y-radius>=bottomEdge)continue;
        const wave=.5+.5*sin(t*(1.4+j%3*.55)+j*11);
        c.globalAlpha=intensity*(.28+.61*wave*wave+.09*sin(t*2.7+j));
        c.drawImage(glass,x-radius,y-radius,2*radius,2*radius);
      }
      c.globalAlpha=1;
    }
    function snow(t,near,drift,lampX,lampY,sweep,from,to,edge,rail){
      const flakes=near?nearSnow:farSnow;
      for(const f of flakes){
        // Мелкие хлопья оседают медленнее. С продвижением камеры след
        // ближнего хлопья удлиняется за время одной выдержки.
        const a=t*f.w+f.phase;
        const x=(f.x+drift*f.depth+11*sin(a))%(W+40)-20;
        const margin=f.r*4.7;
        if(x+margin<=loX||x-margin>=hiX)continue;
        const y=(f.y+f.fall*t*f.w+6*cos(a*1.37))%(H+40)-20;
        if(y+margin<=loY||y-margin>=hiY)continue;
        const {r,focus}=f,blur=sweep*f.depth;
        // У каждого хлопья свой фон даже когда в кадре две локации.
        const scene=x>=edge?from:to,local=x-edge+(x>=edge?0:W);
        let lit=0;
        const lamps=lights[scene];
        for(let i=0;i<lamps.length;i++){
          const dx=Math.abs(local-lamps[i][0]);
          if(dx<85){
            const dy=y-rail+lines[scene].y-lamps[i][1];
            lit=Math.max(lit,1-dx*dx/7225-dy*dy/12100);
          }
        }
        const ahead=lampX-x;
        const beamDepth=lampY+ahead*.15-y;
        if(near&&ahead>0&&ahead<240&&Math.abs(beamDepth)<9+ahead*.19){
          lit=Math.max(lit,(1-ahead/310)*(1-Math.abs(beamDepth)/(14+ahead*.22)));
        }
        const strength=(.29+f.depth*.45+.17*sin(a*2.1)+lit)/focus;
        if(lit>.13)shine(gold,x,y,r*4.7,lit*.68);
        shine(lit>.15?white:defocus,x,y,r*focus+blur,strength,r*focus+.46*f.depth);
      }
      c.globalAlpha=1;
    }
    const powderSources=[188,412,608,924];
    function powder(t,speed,offset){
      if(speed<=0||lite)return;
      // Дальняя пыль тянется за последней тележкой, тяжёлые крупинки
      // поднимаются из-под гребней и падают обратно с ускорением.
      for(const start of powderSources){
        const u=t*4.4+start,x=start+offset;
        c.globalAlpha=speed*(.48+.12*sin(u));
        c.drawImage(plume,x-18,-43+3*cos(u),148+14*sin(u*.53),54);
        c.globalAlpha=speed*(.28+.07*cos(u));
        c.drawImage(plume,x-21,-22,105,30);
      }
      c.globalAlpha=1;
      for(let j=0;j<23;j++){
        const v=(t*(1.9+.37*cos(j))+j*.618)%1;
        const x=(j%3===0?412:j%3===1?924:188)+offset+v*(87+9*(j%7));
        const y=-speed*v*(1-v)*(41+17*(j%6));
        shine(white,x,y,3.8+v*2,speed*(1-v)*.68,1.9+v*2);
      }
    }
    // У занавеса сияния наиболее яркая часть вдоль нижней кромки.
    // Верх отдельной складки сходит на нет в холодном синем свете.
    const veil=tile(64,112,p=>{
      const vertical=p.createLinearGradient(0,0,0,112);
      vertical.addColorStop(0,'#4276e100');vertical.addColorStop(.59,'#238ad177');
      vertical.addColorStop(.84,'#29e9cecd');vertical.addColorStop(.92,'#46ffb7fa');
      vertical.addColorStop(1,'#58ffd000');
      p.fillStyle=vertical;p.fillRect(0,0,64,112);
      const horizontal=p.createLinearGradient(0,0,64,0);
      horizontal.addColorStop(0,'#0000');horizontal.addColorStop(.52,'#000');horizontal.addColorStop(1,'#0000');
      p.globalCompositeOperation='destination-in';p.fillStyle=horizontal;p.fillRect(0,0,64,112);
    });
    const ridge=new Path2D('M144 -20H1060V31L953 36L830 70L683 107L531 149L415 114L345 88L294 63L144 70Z');
    const deck=[361,414,468,529,584,638,687,734,779,825,877,932,987,1041,1087];
    const arch=[[551,369],[577,351],[612,326],[651,305],[696,291],[736,282],[782,275],[813,276],[853,280],[903,291],[927,307],[950,316],[976,338],[1001,365],[1025,390]];
    function northernLights(t){
      c.save();c.clip(ridge);
      const count=lite?12:37;
      c.transform(1,0,-.31,1,0,0);
      for(let j=0;j<count;j++){
        const u=(j+.5)/count;
        const x=208+752*u+26*sin(t*.65+u*5);
        if(x+107<leftEdge||x-163>rightEdge)continue;
        const y=67-49*u+70*sin(4*u)*sin(3.2*u)+13*cos(t*.94+15*u)+9*cos(t*.71-36*u);
        const w=780/count*(2.2+.67*sin(t*.81+31*u)),h=89+34*cos(22*u-.8*t);
        c.globalAlpha=sin(Math.PI*u)*(.29+.16*cos(t+u*20));
        c.drawImage(veil,x-w*.5,y-h,w,h);
      }
      c.restore();
      const tide=.5+.5*cos(.92*t);
      shine(aqua,445+139*sin(.66*t),108,247,.08+.08*tide,74);
      shine(cloud,401+114*sin(.25*t),186,294,.27,44);
      if(!lite){
        shine(cloud,539+83*cos(.31*t),194,229,.18,29);
        shine(aqua,516,236,262,.22*tide,11);
      }
      for(const x of deck){
        const pulse=.5+.5*cos(t*1.6-x*.018);
        star(x,251,27,.45+.37*pulse*pulse);
      }
      for(let j=0;j<arch.length;j+=lite?2:1){
        const [x,y]=arch[j];
        shine(gold,x,y,23,.32+.33*cos(t*1.73-j*.43));
      }
    }
    // Слабый боковой ветер увлекает более старую часть струйки.
    function vapor(x,y,t,k,wind,alpha=1){
      if(x+116<leftEdge||x-116>rightEdge)return;
      const count=lite?3:7;
      for(let j=0;j<count;j++){
        const u=(t*.19+j/count)%1,spread=k*(9+36*u);
        const drift=k*(wind*u*u+7*u*sin(t*1.43-6*u)+4*sin(.87*t+u*1.5));
        shine(cloud,x+drift,y-k*89*u,spread*1.43,alpha*.28*sin(u*Math.PI),spread);
      }
    }
    const needles=lite?null:[sprig(false),sprig(true),sprig(false,true)];
    // Миниатюрные подвесы под снежными лапами. Латунный патрон, отражение
    // холодного неба на колбе и нить накаливания запекаются вместе.
    const pendant=lite?null:detail(16,31,(fill,shade)=>{
      fill('#191818','M7 0H9V12H7Z');
      fill(shade(13,0,['#27170d','#ac6730','#ffda7c','#6a3819','#211117']),'M4 10Q8 7 12 10V16H4Z');
      fill('#f2ae62','M3 11H13V12H3ZM3 14H13V15H3Z');
      fill(shade(14,0,['#d9e7ff','#fca73b','#fff5a2','#df8023']),'M4 16H12C12 18 15 19 15 23A7 7 0 0 1 1 23C1 19 4 18 4 16');
      fill('#fffce7','M2 23Q2 19 5 19L4 23ZM6 18L8 24L10 18L9 26H7Z');
      fill('#b95013','M1 23Q5 32 15 23Q14 29 8 30Q2 29 1 23');
    });
    // Угловой отклик на порывы того же ветра, который уносит снежинки.
    // Соседние ветви движутся с задержкой, ствол и шов панорам неподвижны.
    function foliage(id,t,alpha,pressure=0){
      if(!needles)return;
      const points=boughs[id],warm=id===0||id===2;
      c.save();c.globalCompositeOperation='source-over';c.globalAlpha=alpha;
      for(let j=0;j<points.length;j++){
        const [x,y,size,tilt]=points[j];
        if(x+123<leftEdge||x-123>rightEdge||y+112<topEdge||y-65>bottomEdge)continue;
        const phase=t-.003*y,wind=.028*cos(phase*.72)+.017*cos(phase*1.27+.6);
        const swing=wind+.012*cos(phase*3.1+.8*j)+pressure*cos(phase*4+j*.77);
        const angle=tilt+size*swing;
        c.save();c.translate(x,y);c.scale(size,Math.abs(size));
        c.rotate(angle);c.drawImage(needles[warm?1:(j%2)*2],-6,-20,104,60);
        if(id===3&&(j===0||j===2||j===4||j===9||j===10)){
          // Подвес следует за веткой только в точке крепления. Сам плафон
          // отклоняется от вертикали с запаздыванием при проходе поезда.
          c.translate(52+8*cos(j*1.6),7);
          c.rotate(-angle+size*(2*wind+(.043+pressure*2.7)*sin(phase*4.3+j)));
          c.drawImage(pendant,-8,0,16,31);
          c.globalCompositeOperation='lighter';
          c.globalAlpha=alpha*(.73+.24*sin(t*2.53+j));
          c.drawImage(glass,-41,-18,82,82);
        }
        c.restore();
      }
      c.restore();
    }
    // Снежная мука и несколько тяжёлых комочков слетают с края лапы.
    // Два масштаба одного облачка вместо покадрового перебора кристаллов.
    const flakesOff=lite?null:tile(108,76,p=>{
      for(let j=0;j<59;j++){
        const a=j*2.39996,r=Math.sqrt(j/59);
        const x=54+46*r*cos(a),y=38+30*r*sin(a),d=2+2*cos(j*.91);
        p.globalAlpha=.86-r*.44;p.drawImage(ice,x-d,y-d,d*2,d*2);
      }
    });
    function shake(x,y,age,alpha){
      if(!flakesOff||age<=0||age>=1||x+72<leftEdge||x-42>rightEdge)return;
      const light=alpha*ease(clamp(age*12))*(1-age*age);
      const dx=age*(27+6*sin(8*age)),fall=127*age*age;
      shine(cloud,x+dx,y+fall*.41,17+41*age,.68*light,8+32*age);
      shine(flakesOff,x+dx,y+fall*.63,15+35*age,light,9+37*age);
      shine(flakesOff,x+dx*.44,y+fall,13+17*age,light,5+23*age);
    }
    const shaft=tile(128,142,p=>{
      // Пучок фонаря с полутенью в снегопаде. Однократная растеризация.
      const g=p.createLinearGradient(0,0,0,142);
      g.addColorStop(0,'#fffada22');g.addColorStop(.12,'#ffc4710c');
      g.addColorStop(.86,'#ffc58304');g.addColorStop(1,'#ffb15600');
      p.fillStyle=g;
      for(let j=0;j<10;j++){
        const r=21+4.6*j;
        p.beginPath();p.moveTo(59,0);p.lineTo(69,0);
        p.lineTo(64+r,142);p.lineTo(64-r,142);p.fill();
      }
    });
    // Блики на мелкой ледяной корке остаются привязаны к насту.
    const frost=lite?null:tile(180,22,p=>{
      for(let i=0;i<83;i++){
        const u=(i*.61803)%1,x=5+170*u,y=11+8*sin(i*1.346);
        p.globalAlpha=(.45+.4*cos(11*i))*sin(u*Math.PI);
        p.drawImage(i%3?white:gold,x-4,y-1.6,8,3.2);
      }
    });
    function lamp(x,y,floor,t,scale,pair=0){
      if(x+161<leftEdge||x-161>rightEdge)return;
      const a=.79+.08*sin(.9*t+x)+.04*sin(2.4*t+y);
      const r=92*scale;
      c.globalAlpha=a;c.drawImage(shaft,x-r,y,r*2,floor-y+10);
      shine(gold,x,y,r,.39*a);
      shine(white,x,y,r*.92,.28*a,2.4);
      shine(gold,x,floor,r*1.34,.49*a,15);
      shine(white,x,floor+7,r*.56,.41*a,2.1);
      if(lite)return;
      // Три плафона у вокзала светят раздельно, отблеск на снегу общий.
      if(pair){
        const sideY=y+pair*.49;
        shine(glass,x-pair,sideY,pair*1.42,.58*a);
        shine(glass,x+pair,sideY,pair*1.42,.58*a);
      }
      shine(white,x,y-24*scale,r*.34,.24*a,6*scale);
      shine(frost,x,floor,r*.89,.66*a,10);
      const age=(t*.56+x*.31)%1;
      shine(flakesOff,x+(age-.5)*scale*32,y+(floor-y)*age*.79,scale*(27+30*age),.94*sin(Math.PI*age),38*scale);
    }
    // Блики на красных шарах вокзальной ели. Стекло остаётся на фотографии.
    const baubles=[[92,77],[108,141],[109,212],[143,281]];
    function ornaments(t){
      if(lite||leftEdge>165)return;
      for(const [x,y] of baubles){
        const wave=sin(t*1.73+y);
        shine(red,x+3,y+3,10,.22+.13*wave);
        shine(white,x-3+wave,y-3,3.8,.69+.26*cos(t*2.1+x),2.6);
        shine(gold,x+6,y-2,1.8,.6+.18*wave,3.7);
      }
    }
    // Стрелки замерзают вместе с поездом на паузе. Исходные ободок и
    // римские цифры сохранены, новая механика занимает центр циферблата.
    function clock(t){
      if(610<leftEdge||554>rightEdge)return;
      c.save();c.translate(582,151);c.transform(.82,-.016,.03,1,0,0);
      c.globalCompositeOperation='source-over';
      c.fillStyle='#ffedbd';c.beginPath();c.arc(0,0,17.1,0,TAU);c.fill();
      const time=10*3600+8*60+38+t;
      const hand=(angle,r,w,color)=>{
        c.save();c.rotate(angle);
        c.fillStyle=color;c.beginPath();c.moveTo(0,-r);
        c.lineTo(w,-r*.63);c.lineTo(w*.44,4);
        c.lineTo(-w*.44,4);c.lineTo(-w,-r*.63);c.fill();
        c.restore();
      };
      hand(time*TAU/43200,14,2.3,'#351709');
      hand(time*TAU/3600,19.5,1.55,'#351709');
      hand(time*TAU/60,21,.78,'#b63010');
      c.fillStyle='#46200d';c.beginPath();c.arc(0,0,2.2,0,TAU);c.fill();
      c.restore();
    }
    // У каждого залпа своя фаза. Направление и время жизни искры в каждом
    // повторе одинаковы, поэтому проекцию сферы строим один раз.
    const bursts=new Map();
    function burstAt(x){
      if(bursts.has(x))return bursts.get(x);
      const points=[],n=lite?18:53;
      for(let j=0;j<n;j++){
        const a=j*2.39996+x,z=1-(2*j+1)/n;
        const r=Math.sqrt(1-z*z)*(.94+.09*sin(j*2.41));
        points.push({x:r*cos(a),y:r*sin(a),z,life:2.12+.54*sin(35*j)});
      }
      bursts.set(x,points);return points;
    }
    // Летящие искры сначала замедляются от сопротивления воздуха, затем осыпаются.
    function salute(t,x,y,size,color){
      if(t<0||t>3.8||x+size*2<leftEdge)return;
      if(t<.68){
        const lift=200*(1-t/.68)**1.55;
        shine(gold,x,y+lift+10,2.1,1,18);shine(white,x,y+lift,7);
        return;
      }
      const u=t-.68,flash=Math.exp(-5*u),fade=ease(clamp((3.1-u)*.58));
      // Общий импульс взрыва на куполе, в тумане, окнах и на насте.
      shine(color,x,y,size*1.72,.12*fade+.55*flash);
      shine(white,x,y,37,flash);
      shine(color,x,363,193,.37*flash+.14*fade,18);
      if(!lite){
        shine(color,574,79,73,.53*flash);
        shine(color,375,151,108,.27*flash);
        shine(cloud,x+u*19,y-5*u,size*(.45+u*.58),.29*fade,size*(.38+u*.25));
      }
      if(u>2.66||x-size*1.1>rightEdge)return;
      const rad=size*(1-Math.exp(-u*2.14)),gravity=u*u*18,tail=.46/(1+u*4);
      if(y+rad*1.04+gravity+10<=topEdge||y-rad*1.04-10>=bottomEdge)return;
      const points=burstAt(x);
      if(!lite)c.strokeStyle=color===gold?'#ffd282':'#a6eeff';
      for(let j=0;j<points.length;j++){
        const point=points[j],z=point.z;
        const alpha=ease(clamp((point.life-u)*.88))*(.83+.17*sin(u*16+j*1.3));
        if(alpha<.025)continue;
        const dx=rad*point.x,dy=rad*point.y;
        const px=x+dx+u*9,py=y+dy+gravity;
        if(!lite){
          c.globalAlpha=alpha*.86;c.lineWidth=1.2+.49*z;
          c.beginPath();c.moveTo(px,py);
          c.quadraticCurveTo(px-dx*tail*.4,py-dy*tail*.4-gravity*.16,px-dx*tail-1,py-dy*tail-gravity*.24);c.stroke();
          if(j%3===0)shine(color,px-dx*tail*1.3,py-dy*tail*1.3-gravity*.3,3.8,alpha*.51);
        }
        shine(color,px,py,7+2*z,alpha);shine(white,px,py,2.4+z*.8,alpha);
      }
    }
    // Снегирь на изгибе кронштейна. При наклоне головы лапки остаются
    // на снежной шапке, а с края осыпается несколько кристаллов.
    const plumage=detail(38,21,(fill,shade)=>{
      fill('#3e302b','M9 15L10 19L6 20H11L11 15M14 15L16 19L13 20H17L16 15');
      fill('#152039','M21 7L37 17L35 18L36 20L19 13Z');
      fill(shade(13,13,['#ffce87','#e95026','#902221','#e6c6a9']),'M1 7Q5 -5 19 4L24 12Q8 23 1 7');
      fill(shade(2,11,['#ccd5de','#636a7c','#162036']),'M8 3Q15 -.4 24 6L29 14L18 11Q10 10 8 3');
      fill('#e7e8e5','M14 6L23 7L25 9L17 8');
      fill('#939cae','M19 10L32 16L26 12M21 5L28 11L24 8');
    });
    const bill=detail(15,13,fill=>{
      fill('#0d1421','M0 5L4 3C10 -3 16 4 14 8L10 6L6 12L4 8L1 7Z');
      fill('#c4cde4','M0 5L4 3L4 4.5ZM7 4h1.3v1.3H7Z');
    });
    function bullfinch(t){
      if(leftEdge>486||rightEdge<423||topEdge>191)return;
      const time=(t+1.4)%4.7;
      const dip=Math.exp(-((time-1.6)**2)*28)+.7*Math.exp(-((time-2.15)**2)*35);
      c.save();c.globalCompositeOperation='source-over';
      c.drawImage(plumage,432,32,38,21);
      c.translate(438,37);c.rotate(-dip*.85+.09*sin(t*3.1));
      c.drawImage(bill,-12,-9,15,13);c.restore();
      if(!lite&&time>1.61&&time<3){
        for(let i=0;i<8;i++){
          const age=time-1.61-.04*i;
          if(age>0&&age<1)shine(white,429+4*sin(i*3.4)+13*age,54+age*age*(101+4*i),1.6,.8*(1-age));
        }
      }
    }
    // Дальний склон. Шкивы идут по касательной к тросу, а подвесная
    // кабина сохраняет вертикаль и слегка качается при смене направления.
    const gondola=detail(36,37,(fill,shade)=>{
      fill('#16263b','M10 1h2l5 8h5v4h-3v-2h-4Z');
      fill(shade(35,0,['#19233c','#803636','#c03b24','#531d28']),'M7 11H28Q35 13 34 22L33 32Q28 37 7 35Q2 33 2 22Q2 13 7 11');
      fill('#abc7de','M2 14Q6 10 9 10H27Q32 10 34 14Z');
      fill('#19253d','M4 16H32V28H5Z');
      fill(shade(0,28,['#376380','#f4ac52','#ffeaad','#a35a2a']),'M5 17H10V26H6ZM12 17H20V26H12ZM22 17H27V26H22ZM29 17H31V26H29Z');
      fill('#622f26','M16 26Q14 20 17 20Q20 21 18 23L20 26M22 26Q22 21 25 21L26 26Z');
      fill('#f5bf69','M5 29H32V30H5Z');
    });
    const rope=new Path2D('M141 58Q627 119 1113 48');
    function cableway(t){
      if(leftEdge>=1113||rightEdge<=141||topEdge>136)return;
      const phase=(t-20)*.091,u=.5+.485*sin(phase),x=141+972*u,y=58+122*u-132*u*u;
      c.save();c.globalCompositeOperation='source-over';
      c.strokeStyle='#0c243d9c';c.lineWidth=1.15;c.stroke(rope);
      const opacity=.86*ease(clamp((Math.min(u,1-u)-.06)*20));
      if(opacity>0&&x+23>leftEdge&&x-23<rightEdge){
        c.globalAlpha=opacity;c.translate(x,y);
        c.save();c.rotate(Math.atan((122-264*u)/972));
        c.fillStyle='#19243b';c.fillRect(-10,-1.7,20,3.8);c.restore();
        c.rotate(.047*sin(2.61*t)+.042*sin(phase));
        c.drawImage(gondola,-18,0,36,37);
        c.globalCompositeOperation='lighter';c.globalAlpha=.52*opacity;
        c.drawImage(gold,-25,0,50,45);
      }
      c.restore();
    }
    // Контровой свет платформы слева, холодный край со стороны леса.
    const platform=detail(62,74,(fill,shade)=>{
      fill('#151627','M11 41L18 41L16 69L15 72H5L6 70L10 68L12 56ZM18 42H25L24 55L27 72H16L17 70L21 68L17 55Z');
      fill('#534758','M14 53L11 68L12 54L16 48ZM20 55L22 68L23 67Z');
      fill('#dda26a','M11 6Q10 2 19 4L20 19L13 20L14 12L11 12L11 10L9 9Z');
      fill(shade(24,0,['#f6b96f','#575063','#121829']),'M10 7Q11 -2 19 1Q25 2 23 11L21 15L14 14L13 8Z');
      fill('#704535','M10 5Q17 5 24 9L24 11L10 7Z');
      fill(shade(27,0,['#e2af6c','#40536e','#0f1729','#2b3751']),'M7 48L9 32Q6 18 13 15L22 14Q30 15 29 32L32 47Q19 50 7 48');
      fill('#d78844','M9 28Q6 18 12 16Q9 20 9 28M8 48L10 32L10 44Z');
      fill('#10172a','M21 21L24 34L29 43L32 42L30 29L27 19L31 24L34 42L31 46L26 44L21 33Z');
      fill('#a82b20','M10 13L22 12L24 18L16 19L13 32L10 27L13 19L9 17Z');
      fill('#eb9750','M10 14L11 17L21 16L9 13M13 21L12 25L14 21');
      fill('#1b1b2c','M30 43H32L40 55L38 57Z');
      fill(shade(48,0,['#d09757','#833d23','#3b1d1b']),'M29 56L46 50L50 65L33 71Z');
      fill('#c28047','M29 56L46 50L46 51L30 57ZM32 55L33 55L37 69L36 70ZM41 53L42 52L46 66L45 67Z');
      fill('#151423','M33 69H37V73H33Z');
    });
    const child=detail(25,49,(fill,shade)=>{
      fill('#132035','M7 29L12 29L11 48H3L7 45ZM12 30H18L19 48H12L15 45Z');
      fill('#e4aa64','M6 9L15 8V16H6Z');
      fill(shade(19,0,['#ffd082','#b73d22','#61232a']),'M4 9Q5 2 9 3Q6 -1 12 0Q15 0 14 3Q20 3 19 13L10 12L10 9Z');
      fill('#fbdca5','M4 8Q16 7 19 11V13Q14 10 4 10Z');
      fill(shade(20,0,['#ed9149','#ab3220','#591d28']),'M3 32L6 16L14 13Q22 15 24 26L21 29L18 26L21 33Q11 36 3 32');
      fill('#ddaa70','M4 15L18 12L17 16L6 18Z');
    });
    const sleeve=detail(8,19,fill=>{
      fill('#741f1d','M1 18L.5 9L2 6Q0 1 3 .3Q6 0 6 6L8 10L7 18Z');
      fill('#ffd091','M1 18L.5 8L6 7L6 9L2 9Z');
    });
    function farewell(t){
      if(leftEdge>1091||rightEdge<976||bottomEdge<260)return;
      c.save();c.globalCompositeOperation='source-over';
      shine(shadow,1051,358,56,.78,4.7);
      shine(shadow,1021,358,21,.79,3.6);
      c.drawImage(platform,1028,286,62,74);
      c.drawImage(child,1009,310,25,49);
      c.translate(1018,329);c.rotate(-.8+.41*sin(5.96*t));
      c.drawImage(sleeve,-4,-17,8,19);
      c.restore();
      if(!lite){
        const u=(t*.32+.31)%1,v=(t*.41+.14)%1;
        shine(cloud,1037-24*u,296-12*u,7+17*u,.56*sin(Math.PI*u),4+10*u);
        shine(cloud,1015-15*v,322-8*v,6+12*v,.48*sin(Math.PI*v),4+9*v);
      }
    }
    const villageLamps=[[464,130],[1149,124],[996,243],[1128,243]];
    const stationLamps=[[236,190,26],[555,264,0],[666,245,17],[852,262,13]];
    const bridgeLamps=[[361,251],[584,249],[779,250],[1041,249]];
    const lights=[villageLamps,bridgeLamps,stationLamps];
    // Из проекции ближнего фонаря в координаты кузова, с учётом наклона
    // камеры и увеличения на мосту. На мосту свет идёт из-под настила.
    function fixture(u,from,to,edge,x,scale,yaw,slope,pitch){
      const id=u<.5?from:to;
      const [lx,ly]=lights[id][id===1?1:0];
      const z=211;
      const a=(lx+edge-(u<.5?0:W)-x)/scale+z*sin(yaw);
      const b=(lines[id].y-ly)/scale+(a-494)*sin(yaw)*sin(pitch)+(z-39)*slope;
      const overlap=2*Math.min(u,1-u);
      return [a,b,z,(id===1?1.32:2.34)*(1-overlap**4)];
    }
    function night(id,t){
      c.globalCompositeOperation='lighter';
      if(id!==1){
        foliage(id,t,id===0?.73:.51);
        garland(bulbs[id],t,id===0?24:21);
      }
      if(id===0){
        bullfinch(t);
        lamp(464,130,348,t,1.26);
        shake(343,201,(t+1.6)%8,.84);
        shine(gold,1128,246,79,.36+.14*cos(t*1.1));
        shine(gold,1153,121,67,.23+.14*sin(t*1.2));
        vapor(709,183,t,.82,35);
        if(!lite){
          vapor(552,209,t+2,.65,46);
          shine(cloud,655+190*sin(t*.28),302,272,.26,40);
          for(let j=0;j<5;j++)shine(gold,510+j*42,154-11*j,28,.25+.21*sin(t*.95+j*2));
          // Мягкая тень за освещёнными стёклами мансарды.
          const u=(t/7.1)%1;
          if(u<.55&&rightEdge>1129&&leftEdge<1177&&topEdge<143){
            c.save();c.globalCompositeOperation='source-over';
            c.beginPath();c.rect(1129,107,48,36);c.clip();
            const x=1112+84*ease(u/.55);
            shine(shadow,x,128,11,.54,12);shine(shadow,x,145,21,.58,15);
            c.restore();
          }
        }
      }else if(id===1){
        star(224,167,17,.51+.41*cos(t*1.7));
        star(232,125,14,.46+.36*cos(t*1.9));
        northernLights(t);
        cableway(t);
      }else{
        const time=(t+1.43)%6;
        salute(time,988,84,86,gold);
        if(!lite)salute(time-1.1,849,100,63,ice);
        salute((time+3.1)%6,1122,82,72,gold);
        for(const [x,y,pair] of stationLamps)lamp(x,y,367,t,x===236?1.13:.77,pair);
        ornaments(t);
        shake(162,260,(t+6.4)%8.4,.74);
        clock(t);
        farewell(t);
        shine(gold,582,151,62,.18+.06*sin(t));
        if(!lite){
          shine(cloud,803+113*sin(t*.49),329,239,.23,39);
          vapor(595,339,t+.6,.86,37);
        }
      }
      c.globalCompositeOperation='source-over';
    }
    // У запасного спрайта масштаб вагона отличается. Его колёса за этот же
    // путь совершают 51 оборот, а центры остаются над теми же пятнами контакта.
    const coachScale=54/51,axles=[[60,124,188],[284,348,412]];
    const bogies=[[548,608],[864,924]].map(row=>row.map(x=>(x-485)/coachScale));
    function headlamps(yaw,rise,sway){
      // Тот же косоугольный вид, что в WebGL. Лучи начинаются в центре линз
      // и немного наклонены к пути. У верхнего прожектора более узкий пучок.
      c.save();c.globalCompositeOperation='lighter';
      function cone(x,y,width,height,slope,a){
        c.save();c.translate(x,y);c.rotate(-slope);c.globalAlpha=a;
        c.drawImage(beam,-width,-height/2,width,height);c.restore();
        shine(gold,x,y,44,.39*a);
        shine(white,x,y,61,.64*a,2.4);
      }
      const shift=-sin(yaw);
      cone(83.8,-175-39*rise-sway,440,105,.097,.36);
      for(const z of [-32.5,32.5]){
        cone(11.37+shift*z,-60+(z-39)*rise-sway,351,124,.15,.46);
      }
      // Тёплая подсветка снежной обочины, узкие отблески на головке рельса.
      shine(gold,-139,1,207,.84,30);
      shine(white,-107,0,155,.78,3.8);
      shine(white,-171,-78*rise,147,.42,2.6);
      shine(red,979,2,58,.51,9);
      for(let i=0;i<5;i++){
        const x=620+i*58+shift*59;
        // Рассеяние тёплого света в стекле и на ближнем снегу.
        shine(gold,x,-112+20*rise-sway,36,.26,40);
        shine(gold,x,8,42,.35,13);
        shine(white,x,1,22,.24,2.5);
      }
      c.restore();
    }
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
    // Координаты внутри второго ряда express-320 / express-640.
    // Между импостом и подоконником остаётся 23 единицы высоты.
    const panes=[144.5,202.5,260.5,318,375.5];
    let travellers;
    function passengers(t){
      if(!travellers){
        const profile=(hat)=>detail(12,13,(fill,shade)=>{
          fill(shade(10,0,['#271014','#482023','#d77839']),'M3 13L4 9Q.2 6 2 3Q4 .3 7 1.4Q10 1.8 9.5 5L11 7L10 7.5L9.4 10Q9 11 7 10L8 13Z');
          fill('#2e1214','M3 10Q-.5 6 2 2Q5 -1 9 1Q11 2 10 4L7 3L6 6Q4 5 5 8Z');
          fill('#d99756','M1.1 4Q1 .5 5 .4Q8 -.2 10 2Q5 -.3 1.1 4');
          if(hat)fill('#68211c','M1 7Q0 3 2 1Q8 -2 10 3L11 5Q5 4 1 7');
        });
        travellers={
          hair:profile(false),cap:profile(true),
          coat:detail(18,14,(fill,shade)=>{
            fill(shade(18,0,['#bf6d30','#3c1b19','#271519','#72371e']),'M.5 14Q0 4 6 3L5 1L12 0L13 3Q16 4 17.5 14Z');
            fill('#aa4d25','M4 3L13 1L12 4L7 5L11 12L5 7Z');
            fill('#f1a35a','M11.5 4Q16 2 17 10Q15 5 11.5 4');
          }),
          book:detail(13,9,fill=>{
            fill('#6d261d','M.3 .8L6 3L12 .1L11 6L6 9L1 6Z');
            fill('#ffd577','M0 0L6 2L12 .1L6 4Z');
          }),
          mitten:detail(7,14,fill=>{
            fill('#5e2219','M.5 14L2 6Q0 1 3 .3Q5 0 5 5Q8 3 5.2 7L6 14Z');
            fill('#fbb560','M1 7L6 6L6 8L1 9Z');
          })
        };
      }
      const {coat,hair,cap,book,mitten}=travellers;
      function seat(p,i,offset,facing,tilt,knit=false,size=1){
        p.save();p.translate(panes[i]+offset,-84.6);p.scale(facing*size,size);
        p.drawImage(coat,-9,-12,18,12);
        p.translate(0,-10);p.rotate(tilt);
        p.drawImage(knit?cap:hair,-6,-12,12,13);
        p.restore();
      }
      function seated(p,time){
        seat(p,1,-8,1,.06+.16*sin(time*2.35),true);
        seat(p,1,8,-1,.1*sin(time*3.1),false,.91);
        seat(p,3,6,-1,.49+.03*cos(time*1.37),false,.93);
        seat(p,4,-8,1,.21+.16*cos(time*1.88));
        seat(p,4,7,-1,-.22+.14*sin(time*1.83),true,.76);
      }
      if(lite){
        // На слабом телефоне оставляем движение в первом и третьем окне.
        // Пять других фигур занимают один слой размером около 80 КБ.
        if(!travellers.still)travellers.still=tile(424,48,p=>{
          p.scale(2,2);p.translate(-183,108);seated(p,0);
        });
        c.drawImage(travellers.still,183,-108,212,24);
      }else seated(c,t);
      seat(c,0,-6,1,.29+.085*sin(t*1.67));
      c.drawImage(book,panes[0]-1,-94+sin(t*1.67)*.34,13,9);
      seat(c,2,-4,1,-.12+.09*sin(t*2.14),true);
      c.save();c.translate(panes[2]+7,-87);c.rotate(.22+.39*sin(t*6.2));
      c.drawImage(mitten,-3.5,-14,7,14);c.restore();
    }
    function stock(atlas,coach,d,t){
      const unit=atlas.width/480;
      const row=coach?211:0,h=coach?atlas.height/unit-row:208;
      chassis(coach,d);
      c.save();
      const sway=lite?0:.49*sin(d/15)+.25*sin(d/7.5);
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
      if(coach)passengers(t);
      c.globalCompositeOperation='lighter';
      if(coach){
        for(let i=0;i<panes.length;i++){
          const x=panes[i];
          shine(gold,x,-99,46,.2+.042*sin(t*2.7+i*1.6),59);
          shine(white,x,-114,12,.87);
          if(!lite)shine(gold,x,-1,43,.27,6);
        }
        shine(red,461,-50,28,.98);shine(white,461,-50,5);
        shine(red,486,1,39,.63,7);
      }else{
        for(const x of [70,105,145,199,380,423])shine(gold,x,-111,31,.56+.16*cos(t*2+x));
        // Три настоящих источника на носу и на крыше, отсветы на снегу и рельсе.
        c.save();c.translate(29,-60);c.rotate(-.15);
        c.globalAlpha=.6;c.drawImage(beam,-330,-63);c.restore();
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
    // Свет фар проявляет имеющийся рельеф, без пятна в просветах между
    // лапами. Берём только освещённый участок, отдельно для зеркального стыка.
    const reflected=new WeakMap();
    function headlightOnSnow(fir,mirror,gain){
      if(gain<.01)return;
      if(!reflected.has(fir))reflected.set(fir,[]);
      const pair=reflected.get(fir),left=mirror?0:272;
      if(!pair[mirror])pair[mirror]=tile(196,236,p=>{
        p.drawImage(fir,-left,-301,468,624);
        p.globalCompositeOperation='source-atop';p.fillStyle='#ff932855';p.fillRect(0,0,196,236);
        p.globalCompositeOperation='destination-in';p.drawImage(white,mirror?-65:1,0,260,236);
      });
      c.globalAlpha=gain;c.drawImage(pair[mirror],left,301);
    }
    // На стыке панорам объектив приближается к поезду. Оба фона остаются
    // в своём масштабе, а ближние заснеженные ветки перекрывают край декораций.
    function crossing(t,id,x,y,fir,engine){
      const onBridge=id!==2,w=onBridge?272:361,h=onBridge?427:566;
      c.save();c.translate(x,y);
      if(id===1)c.scale(-1,1);
      const top=onBridge?-322:-442;
      if(fir){
        const intensity=c.globalAlpha,d=engine-x;
        c.translate(-w/2,top);c.scale(w/468,h/624);
        c.drawImage(fir,0,0,468,624);
        const impulse=.052*clamp(1-Math.abs(d+65)/180);
        foliage(3,t,.81*intensity,impulse);
        c.globalCompositeOperation='lighter';
        garland(pineLights,t,36,intensity);
        if(!lite){
          const light=clamp(1-Math.abs(d-w*.45)/164);
          headlightOnSnow(fir,Number(id===1),intensity*.89*light);
          // Время после прохода головной тележки в системе координат дерева.
          const age=-d*leg/W,direction=id===1?-1:1;
          shake(349,339,age+direction*w*.25*leg/W,intensity);
          shake(89,379,age-direction*w*.31*leg/W,intensity);
        }
      }else{
        // Хвоя может не загрузиться независимо от маршрута.
        c.fillStyle='#061827';c.fillRect(-2,-390,4,595);
        shine(shadow,0,-146,54,.96,690);
      }
      c.restore();
    }
    function landscape(img,id,x,rail,t,lo,hi){
      if(x>=hi||x+W<=lo)return;
      const {y,h}=lines[id];
      c.save();c.translate(x,rail-y);
      // Под полупрозрачным краем хвои не должно оставаться пикселей прошлого кадра.
      if(rail>y||rail-y+h<H){
        c.fillStyle='#06162f';
        if(rail>y)c.fillRect(0,y-rail,W,rail-y+1);
        if(rail-y+h<H)c.fillRect(0,h-1,W,H-h+y-rail+1);
      }
      c.beginPath();c.rect(0,0,W,h);c.clip();
      c.drawImage(img,0,0,W,h);
      bounds(x,rail-y);
      night(id,t);
      unbound();
      c.restore();
    }
    // Собственная тень на ближнем насте меняет наклон при проезде фонаря.
    // На мосту за рельсом уже начинается решётка, там виден лишь узкий кант.
    const shadowCenters=[237,736];
    function foreground(distance,rail,x,scale,rise,from,to,edge){
      let light=0,skew=0;
      const mid=x+scale*492;
      for(let j=0;j<=1;j++){
        for(const source of lights[j?to:from]){
          const dx=(mid-edge+j*W-source[0])/510;
          const w=Math.max(0,1-dx*dx);
          light+=w;skew+=dx*w;
        }
      }
      const near=1-rise,drift=distance*14*352/(3*W);
      c.save();c.translate(x,rail);c.scale(scale,scale);
      const shade=.12+.14*Math.min(1,light);
      c.transform(1,0,skew*1.63,1,0,0);
      for(const center of shadowCenters){
        shine(shadow,center,9+7*near,348,shade,9+22*near);
        shine(shadow,center,7,271,.26,6+6*near);
      }
      c.restore();
      if(!crust||near<.02)return;
      c.save();c.globalCompositeOperation='lighter';
      for(let pos=drift%352-352;pos<W;pos+=352){
        const beam=clamp(1-Math.abs(x-108-pos-176)/255);
        c.globalAlpha=near*(.26+.71*beam);
        c.drawImage(crust,pos,rail+8);
      }
      c.restore();
    }
    // Передние ветки моста в фокусе слабее поезда. Кэшируем два небольших
    // фрагмента самой панорамы с мягким альфа-краем вместо жёсткого выреза.
    const branches=new WeakMap();
    function trees(img,x,y,lo,hi,t){
      if(!img||x>=hi||x+W<=lo||(x+276<=lo&&x+W-172>=hi))return;
      if(!branches.has(img)){
        const pair=[0,1].map(side=>{
          const width=side?172:246,h=300,left=side?W-width:0;
          const cut=tile(width,h,p=>{
            const mask=tile(width,h,q=>{
              // Снег и хвоя образуют размытый, неровный край на разных высотах.
              for(let j=0;j<h;j+=2){
                const edge=side?Math.min(139,46+.385*j):Math.min(219,61+.67*j);
                const end=edge+7*sin(j*.163)+3*sin(j*.81)+6*sin(j*.051);
                const softness=side?16:21;
                const m=q.createLinearGradient(end-softness,0,end+softness,0);
                m.addColorStop(0,'#000');m.addColorStop(.5,'#0009');m.addColorStop(1,'#0000');
                q.fillStyle=m;q.fillRect(0,j,width,2);
              }
            });
            p.drawImage(img,-left,0,W,lines[1].h);
            p.globalCompositeOperation='destination-in';
            if(side){p.translate(width,0);p.scale(-1,1);}
            p.drawImage(mask,0,0);
          });
          return {left,width,cut};
        });
        branches.set(img,pair);
      }
      c.save();c.translate(x,y);
      bounds(x,y);
      for(const {left,width,cut} of branches.get(img)){
        if(left<rightEdge&&left+width>leftEdge)c.drawImage(cut,left,0);
      }
      // Свечение на ближних елях должно остаться перед поездом вместе с ветвями.
      foliage(1,t,.57);
      c.globalCompositeOperation='lighter';
      garland(bulbs[1],t,24);
      shake(205,211,(t+2.6)%7.1,.72);
      unbound();
      c.restore();
    }
    const gear={},frameOptions={span:1120,target:[494,112,0],rail:true,lens:1e6};
    return function draw({from,to,u,distance,speed},t,images,zoom,vertical){
      const {plates,atlas,fir}=images;
      const side=u<.5?from:to,through=from!==2;
      const arc=through?ease(clamp(Math.min(u,1-u)/bridgeSpan)):0;
      const rise=side===1?1-arc:0;
      const height=(H-142*arc)/vertical,width=(H-142*arc)*W/H/zoom;
      const rail=(through?365-139*arc-147*rise:365);
      const s=distance/W,{scale,angle}=runningGear(s,gear);
      const scene=from+1+ease(clamp((u-.24)/.52));
      // Нулевая скорость камеры в начале и конце проводки. Шов выходит из
      // края кадра, когда передняя ель уже заслоняет смену декораций.
      const shift=ease(clamp((u-.108)/.784));
      const edge=W*shift;
      const x=(W-985*scale)/2+edge-W*u;
      const follow=clamp((zoom-1)/.61);
      const center=W/2+(edge-W*u)*arc*.97*(1-follow)+follow*(x+205-W/2);
      const lo=Math.max(0,Math.min(W-width,center-width/2));
      const top=Math.max(0,Math.min(H-142*arc-height,rail-.87*height));
      loX=lo;hiX=lo+width;loY=top;hiY=top+height;
      c.setTransform(c.canvas.width/width,0,0,c.canvas.height/height,0,0);
      c.translate(-lo,-top);
      if(plates[from])landscape(plates[from],from,edge,rail,t,lo,lo+width);
      if(plates[to])landscape(plates[to],to,edge-W,rail,t,lo,lo+width);
      const drift=35*t+sin(t*.72)*17+8*sin(t*1.27+.6)+(distance+edge-W*u)*4*(W+40)/(3*W);
      const q=clamp((u-.108)/.784),sweep=11*q*(1-q)*speed;
      snow(t,false,drift,0,0,sweep,from,to,edge,rail);
      foreground(distance+edge-W*u,rail,x,scale,rise,from,to,edge);
      c.save();
      // Вид со стороны кабины. Видимая ширина междурельсья соответствует
      // заднему плану. Колёса катятся по z=39, токосъёмная планка по z=0.
      const yaw=-.352-.136*cos(s*TAU),pitch=.113+.023*arc;
      const slope=cos(yaw)*sin(pitch),offset=-39*sin(yaw);
      const sway=speed*(.37*sin(angle)+.48*sin(angle/3)+.19*cos(angle*2));
      if(!lite){
        const level=rail-scale*(227+39*slope+sway),shoe=x+294.5*scale;
        c.beginPath();c.moveTo(lo,level+2);
        c.quadraticCurveTo(shoe-95,level+2,shoe,level);
        c.quadraticCurveTo(shoe+95,level+2,lo+width,level+2);
        c.strokeStyle='#0c152890';c.lineWidth=2;c.stroke();
        c.strokeStyle='#ebe3ce91';c.lineWidth=.72;c.stroke();
        shine(gold,shoe,level,34,.5,1.8);
      }
      c.translate(x,rail);c.scale(scale,scale);
      const wide=zoom>1||c.canvas.width>900;
      frameOptions.yaw=yaw;frameOptions.pitch=pitch;frameOptions.target[1]=112-39*slope;
      frameOptions.angle=angle;frameOptions.time=t;frameOptions.travel=s;frameOptions.scene=scene;
      frameOptions.plates=plates;frameOptions.sway=sway;
      // Теневой проход запоминает предыдущее положение лампы отдельно.
      frameOptions.lamp=lite||!model?null:fixture(u,from,to,edge,x,scale,yaw,slope,pitch);
      const rolling=model?.frame(wide?1680:840,wide?444:222,frameOptions);
      c.drawImage(contact,(rolling?offset:0)-66,-24);
      if(rolling){
        c.drawImage(rolling,-66,-260,1120,296);
        headlamps(yaw,slope,sway);
      }else{
        c.fillStyle='#171822';c.fillRect(462,-37,62,11);
        c.fillStyle='#ae885b';c.fillRect(462,-35,62,2);
        stock(atlas,false,angle*radius,t);
        c.save();c.translate(485,0);c.scale(coachScale,coachScale);
        stock(atlas,true,angle*radius/coachScale+13,t);
        c.restore();
      }
      powder(t,speed,rolling?offset:0);
      if(!lite){
        // Мелкая ледяная пыль и пар у ходовой части. Над полотном в штиль
        // остаётся лёгкая взвесь, при разгоне поток уносит её к хвосту.
        c.globalCompositeOperation='lighter';
        shine(cloud,83+45*sin(t*.77),-6,139,.095+.06*speed,23);
        shine(cloud,938+68*speed+43*sin(t*1.18),-9,127+58*speed,.09+.13*speed,29);
        if(speed<.95)vapor(416,-22,t,.75,55,1-ease(speed));
      }
      c.restore();
      if(through)trees(plates[1],from===1?edge:edge-W,rail-lines[1].y,lo,lo+width,t);
      // При крупном плане переход может пройти полностью вне окна камеры.
      if(u>.08&&u<.92&&edge+196>lo&&edge-196<lo+width){
        const strength=ease(clamp((Math.min(u,1-u)-.08)*8));
        c.globalAlpha=strength;
        crossing(t,from,edge,rail,fir,x);
        c.globalAlpha=1;
      }
      snow(t,true,drift,x+scale*(rolling?11+offset:29),rail-scale*60,sweep,from,to,edge,rail);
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
    let paint,zoomed=false,zoom=1,vertical=1,version=0;
    let frame=0,timer=0,previous=0,next=0,time=lines[home].start,elapsed=0,hidden=false;
    let pressure=0,slow=lite,remaining=lap,selection=-1;
    const compact={plates:[]},wide={plates:[]},mixed={plates:[]},loads=new Map(),position={};
    const canvas=document.createElement('canvas'),keys=document.createElement('div'),dialog=document.createElement('dialog');
    panel.classList.remove('line-off');
    keys.className='line-keys';
    keys.innerHTML='<button type="button" class="line-toggle"></button><button type="button" class="line-expand" aria-haspopup="dialog"></button>';
    const open=keys.lastElementChild;
    const model=window.ebMiniature?.train();
    model?.button(keys);
    label(open,'expand','Рассмотреть новогодний поезд');
    dialog.className='line-room';dialog.setAttribute('aria-label','Новогодний экспресс');
    dialog.innerHTML=`<div class="line-head">${icon('train')}<strong>Новогодний экспресс</strong>
        <button type="button" class="line-toggle"></button><button type="button" class="line-zoom"></button><button type="button" class="line-close" autofocus></button>
      </div>
      <div class="line-window"><span class="line-state" role="status"></span></div>
      <div class="line-route" role="group" aria-label="Выберите пейзаж">${lines.map((l,i)=>`<button type="button">${icon(['village','arch','time'][i])}${l.name}</button>`).join('')}</div>`;
    const windowBox=dialog.querySelector('.line-window'),status=windowBox.firstElementChild;
    const zoomBtn=dialog.querySelector('.line-zoom'),close=dialog.querySelector('.line-close');
    if(model)zoomBtn.before(model.button(dialog.querySelector('.line-head')));
    const pick=[...dialog.querySelectorAll('.line-route button')];
    const toggle=[keys.firstElementChild,dialog.querySelector('.line-toggle')];
    label(close,'close','Закрыть панораму');
    const describe=()=>{
      for(const b of toggle)label(b,playing?'pause':'play',playing?'Приостановить поезд':'Запустить поезд');
    };
    function fit(){
      if(dead||!paint)return;
      const full=dialog.open;
      const width=(full?windowBox:panel).clientWidth;
      if(!width)return;
      const portrait=full&&width<660&&innerHeight>innerWidth;
      zoom=zoomed?(portrait?2.16:1.65):1;
      vertical=portrait?1:zoom;
      // Одинаковая пропорция для всех трёх локаций — страница стоит на месте.
      const ratio=(W/H)*vertical/zoom;
      if(full)windowBox.style.aspectRatio=String(ratio);
      const size=Math.min(lite?576:full?1440:864,Math.round(width*Math.min(devicePixelRatio||1,lite?1.2:1.7)));
      const height=Math.round(size/ratio);
      if(canvas.width!==size||canvas.height!==height){canvas.width=size;canvas.height=height;}
      draw();
    }
    // Уведомления о компоновке невидимых карточек не должны будить рендер.
    let refit=false;
    const resize=new ResizeObserver(()=>{
      if(!inView()){refit=true;return;}
      fit();
    });
    function halt(){
      clearTimeout(timer);cancelAnimationFrame(frame);frame=timer=previous=next=0;
    }
    function inView(){
      return !dead&&!hidden&&!document.hidden&&!root.classList.contains('mini-open')&&(visible||dialog.open);
    }
    function run(){
      if(!ready||!playing||!inView()){halt();return;}
      if(!frame&&!timer)frame=requestAnimationFrame(step);
    }
    function fetchOnce(name){
      if(!loads.has(name)){
        const request=picture(name).finally(()=>loads.delete(name));
        loads.set(name,request);
      }
      return loads.get(name);
    }
    // Сначала видимый пейзаж, затем следующий. Тяжёлые текстуры нужны
    // только в панораме, и то если устройство позволяет.
    async function prepare(id,hd=false){
      const target=hd?wide:compact;
      if(!target.plates[id]){
        const img=await fetchOnce(`line-${id+1}-${hd?1254:576}`);
        if(!dead&&(!hd||dialog.open))target.plates[id]=img;
      }
    }
    function detail(id){
      if(lite||!dialog.open||dead||(wide.atlas!==undefined&&wide.plates[id]!==undefined))return;
      const done=()=>{if(inView()&&dialog.open)draw();};
      const ready=img=>{if(!dead&&dialog.open){wide.atlas=img;done();}};
      if(wide.atlas===undefined&&!loads.has('express-640'))fetchOnce('express-640').then(ready,()=>{wide.atlas=false;});
      const name=`line-${id+1}-1254`;
      if(wide.plates[id]===undefined&&!loads.has(name))prepare(id,true).then(done,()=>{wide.plates[id]=false;});
    }
    function warm(id){
      if(compact.fir===undefined&&!loads.has('pines-228')){
        fetchOnce('pines-228').then(img=>{compact.fir=img;},()=>{compact.fir=false;});
      }
      if(!compact.plates[id]&&!loads.has(`line-${id+1}-576`)){
        prepare(id).then(()=>{if(inView()&&journey(time).to===id)detail(id);},()=>{
          if(!inView()||!playing||compact.plates[id]||journey(time).to!==id)return;
          setRunning(false);
          status.textContent='Не удалось загрузить пейзаж. Нажмите «Запустить поезд», чтобы повторить.';
        });
      }
    }
    function draw(){
      const loc=journey(time,position);
      const hd=dialog.open&&!lite;
      if(hd){
        for(let i=0;i<lines.length;i++)mixed.plates[i]=wide.plates[i]||compact.plates[i];
        mixed.atlas=wide.atlas||compact.atlas;mixed.fir=wide.fir||compact.fir;
      }
      paint(loc,elapsed,hd?mixed:compact,zoom,vertical);
      if(loc.id!==selection){
        selection=loc.id;
        pick.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selection)));
        canvas.dataset.stop=String(selection+1);
      }
    }
    function step(stamp){
      frame=0;
      if(!playing||!inView()){halt();return;}
      // Пропуск без отрисовки. Таймер выставляется только при ожидании сети,
      // чтобы задержка таймера не складывалась со временем рендера.
      if(stamp+.6<next){frame=requestAnimationFrame(step);return;}
      const gap=previous?stamp-previous:0;
      if(!slow&&gap<240){
        pressure=Math.max(0,pressure+(gap>72?2:-.5));
        if(pressure>=6)slow=true;
      }
      const delta=Math.min(.1,gap/1000);
      previous=stamp;elapsed+=delta;
      const loc=journey(time,position);
      if(loc.u<.8&&elapsed>.34){
        if(!compact.plates[loc.to]||compact.fir===undefined)warm(loc.to);
        else if(dialog.open)detail(loc.to);
      }
      // На медленной сети подождём в границах текущей панорамы.
      const advance=loc.u<.06||!!compact.plates[loc.to];
      if(advance)time=(time+delta)%lap;
      draw();
      if(advance&&!dialog.open&&slow&&(remaining-=delta)<=0){playing=false;describe();halt();return;}
      if(advance){
        const interval=1000/(slow?15:30);
        next=next>stamp-interval?next+interval:stamp+interval;
        frame=requestAnimationFrame(step);
      }else timer=setTimeout(()=>{timer=0;run();},160);
    }
    function setRunning(on){
      playing=on;
      if(on){remaining=lap;status.textContent='';}
      describe();run();
    }
    function updateZoom(on){
      zoomed=on;
      label(zoomBtn,on?'minus':'plus',on?'Общий план':'Крупный план поезда');
      fit();
    }
    async function select(id){
      const token=++version;
      if(!compact.plates[id])status.textContent='Загружаем пейзаж…';
      try{
        await prepare(id);
        if(dead||token!==version||!dialog.open)return;
        time=lines[id].start;remaining=lap;
        status.textContent='';draw();detail(id);
      }catch{
        if(dead||token!==version)return;
        status.textContent='Пейзаж недоступен. Попробуйте ещё раз.';
      }
    }
    function enlarge(){
      if(!ready||dialog.open)return;
      document.body.append(dialog);
      windowBox.prepend(canvas);dialog.showModal();
      root.classList.add('line-viewing');
      status.textContent='';
      updateZoom(innerWidth<660&&innerHeight>innerWidth);
      if(lite)model?.warm(run,true);
      const loc=journey(time);
      detail(selection);
      if(loc.u>.08&&loc.u<.92)detail(selection===loc.to?loc.from:loc.to);
      if(!lite)fetchOnce('pines-468').then(img=>{if(!dead&&dialog.open)wide.fir=img;},()=>{});
      run();
    }
    function collapse(){
      if(dead||dialog.open)return;
      root.classList.remove('line-viewing');
      version++;dialog.remove();
      model?.cool();
      wide.plates.length=mixed.plates.length=0;
      wide.atlas=wide.fir=mixed.atlas=mixed.fir=undefined;
      panel.append(canvas);
      if(slow)remaining=(lines[home].start+lap-time)%lap||lap;
      updateZoom(false);run();open.focus({preventScroll:true});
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
        paint=renderer(ctx,lite,model);
        compact.plates[home]=plate;compact.atlas=atlas;
        fit();
        panel.append(canvas);panel.classList.add('line-running');
        panel.closest('.bench-stop').append(keys);
        resize.observe(panel);resize.observe(windowBox);
        ready=true;
        // Готовность фоновой сетки сама по себе не должна менять кадр
        // после паузы или включения системной настройки уменьшения движения.
        model?.warm(run);
        setRunning(playing);
      }catch{destroy();panel.classList.add('line-off');}
    }
    const observe=new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;
      if(visible)load();
      if(refit&&inView()){refit=false;fit();}
      run();
    });
    function destroy(){
      dead=true;halt();observe.disconnect();resize.disconnect();model?.destroy();
      panel.removeEventListener('click',inspect);
      if(dialog.open)dialog.close();
      root.classList.remove('line-viewing');
      dialog.remove();keys.remove();canvas.remove();
      panel.classList.remove('line-running');
    }
    observe.observe(panel);
    return {panel,destroy,setRunning,page(on){
      hidden=!on;
      if(refit&&inView()){refit=false;fit();}
      run();
    }};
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
