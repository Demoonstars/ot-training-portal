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
  function runningGear(s){
    const z=clamp(1-Math.abs(2-s)/bridgeSpan),q=z*z*z*(1-.5*z);
    const scale=1/(1/baseScale+extra*ease(z)/(bridgeSpan*W));
    const angle=(s*W/baseScale+extra*(s<2?q:1-q))/radius;
    return {scale,angle};
  }
  function journey(time){
    // Стоянка и два участка равноускоренного движения у вокзала.
    const t=Math.max(0,time%lap-wait),left=lap-wait-t;
    const d=t<ramp?t*t/(2*ramp):left<ramp?3*leg-left*left/(2*ramp):t-ramp/2;
    const s=d/leg,i=Math.floor(s),u=s-i;
    const from=(i+2)%3,to=(from+1)%3;
    return {from,to,u,id:u<.5?from:to,distance:W*s,speed:Math.min(t/ramp,left/ramp,1)};
  }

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
  const bulbs=[
    [[74,147],[169,65],[102,76],[203,38],[276,46],[194,140],[274,124],[84,183],
      [209,220],[277,205],[189,246],[88,309],[162,295],[221,330],[306,318],[317,283],
      [387,39],[431,28],[879,176],[913,102],[975,169],[1060,129],[1081,181],[1176,180],[1216,176]],
    [[56,133],[72,213],[144,316],[96,371],[224,169],[1133,175],[1176,172]],
    [[77,22],[69,99],[89,113],[28,160],[79,158],[129,193],[66,207],[69,258],[87,304],
      [56,322],[144,348],[306,230],[354,240],[401,214],[445,249],[706,268],[1148,309],[1166,304]]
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
    function snow(t,near,drift,lampX,lampY,speed){
      c.fillStyle=near?'#fff':'#c3dff7';
      const breeze=sin(t*.72)*12;
      for(const f of flakes){
        if((f.depth>.7)!==near)continue;
        // При движении камеры ближние хлопья проходят быстрее далёких.
        const x=(f.x+35*t*f.depth+breeze+9*sin(t*f.w+f.y)+drift*f.depth)%(W+40)-20;
        const y=(f.y+(25+f.depth*74)*t*f.w)%(H+40)-20;
        const r=f.w*(.8+1.5*f.depth);
        const ahead=lampX-x;
        const beamDepth=lampY+ahead*.15-y;
        if(near&&ahead>0&&ahead<240&&Math.abs(beamDepth)<9+ahead*.19){
          const light=(1-ahead/310)*(1-Math.abs(beamDepth)/(14+ahead*.22));
          shine(gold,x,y,r*4.2,light*.9);
          shine(white,x,y,1+r*(1+speed*.65),.62+light,r);
        }else if(near&&r>2.65)shine(ice,x,y,r*3,.52);
        else{
          c.globalAlpha=.26+f.depth*.53;
          c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
        }
      }
      c.globalAlpha=1;
    }
    function powder(t,speed,offset){
      if(speed<=0||lite)return;
      // Дальняя пыль тянется за последней тележкой, тяжёлые крупинки
      // поднимаются из-под гребней и падают обратно с ускорением.
      for(const start of [188,412,608,924]){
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
          c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px-dx*.09,py-dy*.09-u*4,px-dx*.21,py-dy*.21-u*6);c.stroke();
          if(j%3===0)shine(color,px-dx*.28,py-dy*.28-u*7,4.2,alpha*.67);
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
    // На стыке панорам объектив приближается к поезду. Оба фона остаются
    // в своём масштабе, а ближние заснеженные ветки перекрывают край декораций.
    function crossing(t,id,x,y,fir,engine){
      const onBridge=id!==2,w=onBridge?272:361,h=onBridge?427:566;
      c.save();c.translate(x,y);
      if(id===1)c.scale(-1,1);
      const top=onBridge?-322:-442;
      if(fir){
        c.drawImage(fir,-w/2,top,w,h);
        const intensity=c.globalAlpha;
        c.globalCompositeOperation='lighter';
        for(const [a,b] of treeLights)star((a-.5)*w,top+b*h,20,intensity*(.62+.29*cos(t*2.7+a*47)));
        if(!lite){
          // Отражение фар на правом краю снежной кроны перед проездом за ней.
          const light=clamp(1-Math.abs(engine-x-w*.5)/130);
          if(light)shine(gold,w*(id===1?-.4:.4),-48,86,light*.51,60);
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
      c.drawImage(img,0,0,W,h);
      night(id,t);
      c.restore();
    }
    const treeLights=[[.28,.41],[.40,.485],[.252,.566],[.75,.506],[.13,.695],[.60,.703],[.625,.73],[.49,.302],[.66,.35]];
    // Передние ветки моста в фокусе слабее поезда. Кэшируем два небольших
    // фрагмента самой панорамы с мягким альфа-краем вместо жёсткого выреза.
    const branches=new WeakMap();
    function trees(img,x,y,lo,hi){
      if(!img||x>hi||x+W<lo)return;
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
      for(const {left,width,cut} of branches.get(img)){
        if(x+left<hi&&x+left+width>lo)c.drawImage(cut,x+left,y);
      }
    }
    return function draw({from,to,u,distance,speed},t,images,zoom,vertical){
      const {plates,atlas,fir}=images;
      const side=u<.5?from:to,through=from!==2;
      const arc=through?ease(clamp(Math.min(u,1-u)/bridgeSpan)):0;
      const rise=side===1?1-arc:0;
      const height=(H-142*arc)/vertical,width=(H-142*arc)*W/H/zoom;
      const rail=(through?365-139*arc-147*rise:365);
      const s=distance/W,{scale,angle}=runningGear(s);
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
      c.setTransform(c.canvas.width/width,0,0,c.canvas.height/height,0,0);
      c.translate(-lo,-top);
      if(plates[from])landscape(plates[from],from,edge,rail,t,lo,lo+width);
      if(plates[to])landscape(plates[to],to,edge-W,rail,t,lo,lo+width);
      const drift=(distance+edge-W*u)*4*(W+40)/(3*W);
      snow(t,false,drift,0,0,speed);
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
      const rolling=model?.frame(zoom>1||c.canvas.width>900?1680:840,zoom>1||c.canvas.width>900?444:222,
        {yaw,pitch,span:1120,target:[494,112-39*slope,0],angle,time:t,
          travel:s,scene,plates,sway,rail:true,lens:1e6});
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
      c.restore();
      if(through)trees(plates[1],from===1?edge:edge-W,rail-lines[1].y,lo,lo+width);
      if(u>.08&&u<.92){
        const strength=ease(clamp((Math.min(u,1-u)-.08)*8));
        c.globalAlpha=strength;
        crossing(t,from,edge,rail,fir,x);
        c.globalAlpha=1;
      }
      snow(t,true,drift,x+scale*(rolling?11+offset:29),rail-scale*60,speed);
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
    const compact={plates:[]},wide={plates:[]},loads=new Map();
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
      if(lite||!dialog.open||dead)return;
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
      const loc=journey(time);
      const hd=dialog.open&&!lite;
      const images=hd?{
        plates:lines.map((_,i)=>wide.plates[i]||compact.plates[i]),
        atlas:wide.atlas||compact.atlas,fir:wide.fir||compact.fir
      }:compact;
      paint(loc,elapsed,images,zoom,vertical);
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
      const loc=journey(time);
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
      wide.plates=[];wide.atlas=wide.fir=undefined;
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
