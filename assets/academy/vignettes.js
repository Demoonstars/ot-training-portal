'use strict';
// Кисти для восьми предметных сцен. Все привязки измерены на мастер-кадре 957 × 390.
// Контроллер снаружи отвечает за бюджет кадра, видимость и движение по запросу.
globalThis.academyVignettes=({scene,winter:w,c,glow,snow,glint})=>{
  const {sin,cos,PI,max,min,exp}=Math,turn=PI*2,kx=1600/957,ky=668/390;
  const wave=a=>.5+.5*cos(a);
  const lens=d=>new Path2D(d);
  let t=0,mx=0,my=0,aimX=-1,aimY=-1,aim=0;
  function attention(x,y,r=100){
    return aim*exp(-((aimX-x)**2+(aimY-y)**2)/(r*r));
  }
  function line(a,b,x,y,color,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();
  }
  // Небольшие независимые заготовки готовятся при открытии, без чтения пикселей фото.
  function tile(width,height,paint,scale=2){
    const bitmap=document.createElement('canvas');
    bitmap.width=width*scale;bitmap.height=height*scale;
    const g=bitmap.getContext('2d');
    if(!g)return bitmap;
    g.scale(scale,scale);paint(g);return bitmap;
  }
  function ramp(g,x0,y0,x1,y1,palette){
    const v=g.createLinearGradient(x0,y0,x1,y1);
    palette.forEach((s,i)=>v.addColorStop(i/(palette.length-1),s));return v;
  }
  const streak=tile(120,96,g=>{
    g.fillStyle=ramp(g,0,0,120,0,['#ffe0ae00','#ffca7425','#fff9de5c','#fffefa','#fff9de5c','#ffca7425','#ffe0ae00']);
    g.fillRect(0,0,120,96);
    g.globalCompositeOperation='destination-in';
    g.fillStyle=ramp(g,0,0,0,96,['#0000','#0005','#000d','#000','#000d','#0005','#0000']);
    g.fillRect(0,0,120,96);
  },1);
  function gloss(clip,x,y,a,width,height,strength){
    c.save();c.clip(clip);c.translate(x,y);c.rotate(a);c.globalAlpha*=strength;
    c.drawImage(streak,-width/2,-height/2,width,height);c.restore();
  }
  // Две расходящиеся полосы света на круговой шлифовке крышки.
  function brass(x,y,r,a,ratio=1){
    c.save();c.translate(x,y);c.scale(1,ratio);c.rotate(a+mx*.28);
    for(let i=0;i<2;i++){
      c.rotate(PI);
      for(let j=0;j<3;j++){
        const w=.43/(1+j*2);
        c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-w,w);c.closePath();
        c.fillStyle=j===2?'#fff5cf3b':'#ffd78b1c';c.fill();
      }
    }
    c.restore();
    glow(x,y,r*1.4,.07+.22*attention(x,y,70),'gold');
  }
  function garland(points,offset=0,power=1){
    for(let i=0;i<points.length;i++){
      const [x,y,r=15]=points[i],phase=t*.84-i*.68+offset;
      const lumen=wave(phase)*(.65+.35*wave(phase*.57+i))+.46*attention(x,y,70);
      glow(x,y,r,min(.84,power*(.11+.42*lumen)),'gold');
      if(lumen>.59)glint(x,y,r*.54,min(.69,(lumen-.59)*1.13*power),'warm');
    }
  }
  // Рисование только через стекло. Передние рамы, перила и кромки оставлены в тени.
  function flurry(mask,x,y,width,height,count,pace=.68){
    c.save();
    if(Array.isArray(mask))for(const p of mask)c.clip(p,'evenodd');
    else c.clip(mask);
    c.translate(x,y);c.scale(width/1600,height/668);snow(count,pace);c.restore();
  }
  // Отражение источника распадается на короткие штрихи на полированной поверхности.
  function bounce(x,y,length,size,power,slope=0){
    c.save();c.translate(x,y);c.rotate(slope);
    glow(0,length*.48,size*1.4,power*.46,'gold',length*.83);
    c.fillStyle='#ffdda5';const opacity=c.globalAlpha;
    for(let j=1;j<length;j+=3){
      const offset=sin(j*3.1+t*.66),width=size*(.35+.63*wave(17*j+t*.58));
      c.globalAlpha=opacity*power*.44*(1-j/length)*(.34+.6*wave(j*6.92+t*.53));
      c.fillRect(-width*.5+offset,j,width,.6);
    }
    c.restore();
  }
  // Отблеск вдоль узкой изогнутой поверхности с направлением по касательной.
  function rail(x,y,u,v,phase,r=22,level=.55){
    const f=wave(phase),a=x+f*(u-x),b=y+f*(v-y);
    c.save();c.translate(a,b);c.rotate(Math.atan2(v-y,u-x));
    glow(0,0,r,level,'warm',2.4);glow(0,0,r*.66,level*.35,'gold',7);
    c.restore();
  }
  function alarm(){
    const body=w?lens('M532 202C538 57 708 6 732 186C726 389 520 394 532 202Z'):
      lens('M561 201C565 47 751 -64 837 89C892 226 746 381 621 327Q558 290 561 201Z');
    const bulbs=[[591,4],[639,49,10],[704,15,20],[740,32],[890,0]];
    const [x,y,h]=w?[592,194,449]:[648,164,420];
    const hammer=w?lens('M733 280L755 175L764 175L745 284Z M741 144L755 134L787 137L786 174L750 169Z'):
      lens('M829 259L844 164L858 164L845 266Z M821 123L875 126L869 164L819 155Z');
    return ()=>{
      const q=sin(t*.72)*.66+mx*.42,power=attention(x+35,y,160);
      // Блик от переплёта окна скользит по красной эмали. Боёк и спринклер неподвижны.
      gloss(body,x+51+q*95,143,-.36,88,298,.13+.07*power);
      // Кривизна выпуклой поверхности сжимает отражение к внешнему краю.
      c.save();c.clip(body);
      for(let j=0;j<20;j++){
        const v=j/19,arc=1-(v-.5)**2*1.52;
        const u=(w?637:694)+(55*q+31)*arc-8*cos(v*3);
        const h=(w?83:42)+v*174;
        glow(u,h,3.8,.14*sin(v*PI),'white',14);
        glow(u+16*arc,h,2.1,.11*sin(v*PI),'warm',12);
      }
      c.restore();
      glow(x+13,y+33,123,.14+.14*power,'red',109);
      brass(x,y,9,t*.46,1.26);
      glint(x-6,y-9,11,.17+.36*wave(t*.85),'warm');
      gloss(hammer,w?752:843,210+87*sin(t*.71+.7)+my*28,1.68,25,114,.52);
      const Y=w?208:214;
      glow(h,Y-27,6,.24+.11*wave(t),'red',16);
      glint(h+6,Y-1,8,.35+.27*wave(t*.95),'warm');
      if(w){
        garland(bulbs);
        const u=sin(t*.88)+mx*.71;
        for(let i=0;i<2;i++){
          const a=i?879:909,b=i?233:145,r=i?33:55;
          // У соседних игрушек разная кривизна, отражения сдвигаются с разной скоростью.
          for(let j=-2;j<=2;j++){
            const angle=u*.4+j*.34-.37;
            glow(a+sin(angle)*r,b-.32*r+5*angle,2.4,.28+.15*cos(j+t*.72),'warm',r*.3);
          }
          glint(a-.51*r,b-.43*r,r*.26,.42+.23*wave(t+i),'warm');
        }
        rail(400,89,538,25,t*.6+1,36,.42);
      }else{
        glow(237,242,82,.24+.12*q,'warm');glow(81,336,47,.23,'gold');
        rail(704,36,759,72,t*.59,19,.4);
        rail(513,33,645,1,t*.74,25,.45);
      }
    };
  }
  function stairs(){
    const mask=w?[
      lens('M491 0H930L921 138L807 265L489 283Z M489 43L929 -46L930 -36L489 54Z M490 158L921 114L921 130L490 172Z'),
      lens('M480 -6H944V293H480Z M567 -3H581L578 288H568Z M769 -3H786L787 285H773Z M825 93H839V290H825Z M692 185H705V286H692Z'),
      lens('M480 -5H942V293H480Z M540 297L931 -12L943 -6L555 297Z M622 290L953 19V26L627 290Z M669 290L953 55V63L677 290Z M725 289L954 91V97L734 289Z M770 290L952 139V145L777 290Z')
    ]:null;
    const lights=[[670,70],[653,97],[683,106],[696,120],[641,134],[664,162],[647,181],[628,203],[647,218],[626,229],[666,216],[714,233],[683,254]];
    const risers=w?lens('M745 376L957 373V377L742 381Z M792 325L957 320V325L791 330Z M854 279L957 272V276L855 283Z M905 240L957 234V238L905 244Z'):
      lens('M730 345L957 357V363L730 352Z M763 308L957 311V318L763 314Z M807 274L957 276V281L807 279Z M824 247L957 246V251L824 253Z M851 196L957 190V195L851 203Z M873 166L957 160V165L873 173Z');
    return ()=>{
      if(w){
        flurry(mask,470,-4,492,312,115);
        garland(lights,t*.1,.85);
        rail(471,363,942,0,t*.53+.4,49);
        rail(592,348,948,58,t*.53+.85,28,.26);
        glow(674,105,73,.09+.07*sin(t*.54),'warm');
        glow(105,166,96,.19+.1*wave(t*.6),'warm');
      }else{
        for(let i=0;i<5;i++)glow([630,645,575,705,615][i],[55,118,184,41,11][i],13,.18+.21*wave(t*.7+i*2),'warm',23);
        rail(441,381,730,112,t*.48,44,.68);
        rail(514,386,736,177,t*.48+.32,26,.42);
        rail(764,114,890,7,t*.59,27,.56);
        glow(199,180,51,.24+.05*cos(t),'gold',87);
      }
      gloss(risers,810+103*cos(t*.62)+mx*32,255,.34,101,405,.59);
      const a=w?232:331;
      rail(a-40,w?314:302,a+53,w?314:302,t*.55+1.6);
      rail(a+91,w?314:300,a+164,w?314:300,t*.55+2.6);
    };
  }
  function radio(){
    // Вся шкала статична, в каждом кадре поверх неё отрисовывается только механика.
    const dial=tile(212,66,g=>{
      const light=g.createRadialGradient(103,54,10,104,54,117);
      for(const [a,s] of [[0,'#ffe9a8'],[.47,'#ffc460'],[.85,'#d58a32'],[1,'#74330e']])light.addColorStop(a,s);
      g.fillStyle=light;g.fillRect(0,0,212,66);
      g.fillStyle=ramp(g,0,0,0,66,['#300f00f7','#5c1f004d','#6d210000','#fff2ab24','#7b390024']);g.fillRect(0,0,212,66);
      g.fillStyle=ramp(g,0,0,212,0,['#220c0099','#49230700','#85430500','#66350600','#46180484']);g.fillRect(0,0,212,66);
      for(let i=0;i<960;i++){
        g.fillStyle=i%2?'#fffbd620':'#40170018';g.fillRect(105+105*sin(i*211),33+32*cos(i*i+5),.67,.62);
      }
      g.translate(106,174);g.strokeStyle='#6b310d';g.lineWidth=.85;
      for(const r of [132,146,148]){
        g.beginPath();g.arc(0,0,r,-PI*.5-.673,-PI*.5+.673);g.stroke();
      }
      for(let j=-28;j<=28;j++){
        g.save();g.rotate(j*.0235);
        const length=j%7===0?10:j%2===0?5:3;
        g.fillStyle='#622809';g.fillRect(-.38,-148-length,j%7===0?1.18:.68,length+2);
        if(j%2===0)g.fillRect(-.35,-132,.66,j%14===0?6:2);
        g.restore();
      }
      g.fillStyle='#6e2d0860';g.fillRect(-96,-126,192,.65);
    });
    const pane=lens('M3 0L208 0Q211 0 211 4L211 61Q211 65 207 65H3Q0 65 0 62V4Q0 0 3 0Z');
    const lights=[[228,13],[207,46],[220,70],[190,108],[246,115],[326,88],[348,56],[410,133],[426,151],[448,194],[404,280],[275,284],[341,298],[460,290],[361,243],[331,199],[430,242]];
    const glass=lens('M428 0H525V113H436Z M555 0H582L832 93V99L555 109Z M606 0H865V84L822 74Z');
    const lamp=w?[772,275,29]:[673,263,29];
    let needle=w?0:.21,velocity=0;
    return dt=>{
      if(w){
        c.save();c.beginPath();c.rect(426,0,438,110);c.clip();flurry(glass,405,-1,468,120,98,.62);c.restore();
        garland(lights,.6,.87);
        bounce(408,305,74,14,.62);bounce(464,303,84,11,.53);bounce(341,306,54,9,.68);
      }else{
        glow(652,378,54,.43,'gold',19);glow(918,82,80,.11+.07*wave(t),'warm',29);
        rail(464,99,866,4,t*.54,35,.76);
      }
      // Курсор задаёт направление настройки. Инерция стрелки гасит скачки и дрожание.
      const target=.067+.092*sin(t*.71)+.126*sin(t*1.21+.53)+.265*mx;
      for(let h=min(.09,dt);h>0;h-=.012){
        const d=min(.012,h);
        velocity+=d*(72*(target-needle)-12*velocity);needle+=d*velocity;
      }
      c.save();
      if(w)c.transform(.931,.021,-.007,.922,620,154);
      else c.transform(.988,-.026,-.009,.963,583,139);
      c.clip(pane);c.drawImage(dial,0,0,212,66);
      c.save();c.translate(106,174);c.rotate(needle);
      line(3,-169,4,-94,'#87250059',5);line(0,-170,0,-94,'#8e1606',3.3);
      line(-.46,-170,-.46,-94,'#ff4010',1.18);
      c.restore();
      gloss(pane,71+45*sin(t*.49)+mx*28,26,.42,34,136,.18);
      c.restore();
      const [x,y,r]=lamp;
      brass(x,y,r,needle*3.1+.65,1.08);brass(x-82,y+6,10,needle*2-.42,1.1);
      const q=w?1-wave(t*.54):wave(t*.54);
      const a=w?589+240*q:471+403*q,b=w?15+81*q:100-98*q;
      if(w)rail(589,15,829,96,t*.54+PI,32,.69);
      glint(a,b,13,.44+.32*attention(a,b,95),'gold');
      glow(w?722:685,w?201:184,109,.14+.05*wave(t*1.2),'gold',28);
    };
  }
  function shelter(){
    const posts=w?[[627,253,23,93],[665,230,18,74],[687,218,10,49],[820,270,24,90]]:[];
    const lights=[[797,64],[817,77],[789,83],[809,99],[781,110],[772,131],[812,130],[785,160],[754,173],[800,180],[770,205],[812,214],[751,218]];
    const window=lens('M691 64L780 59L778 85L734 88V61H730V89L692 91Z M691 95L730 94V141H692Z M735 94L778 92L763 140H735Z M692 145L730 144V193H692Z M735 145H762L745 194H735Z');
    const arch=w?lens('M497 27L610 55V332L497 371Z'):lens('M765 44L866 6V339L765 301Z');
    return ()=>{
      const q=wave(t*.6),a=.12+.05*sin(t*.64);
      gloss(arch,w?512+q*80:774+q*82,142,.23,65,461,a);
      if(w){
        flurry(window,690,57,105,143,69,.65);
        garland(lights,1,.95);
        for(let i=0;i<posts.length;i++){
          const [x,y,r,l]=posts[i],v=.45+.21*wave(t*1.88+i)+.12*sin(t*.96+i*3);
          glow(x,y,r*1.78,v,'gold',r*2.35);
          bounce(x,y+r*1.28,l*.83,r*.86,v*.88,.04*sin(i));
          // Свет через декоративное стекло рассеивается в направлении наблюдателя.
          c.save();c.translate(x,y+r*1.5);c.globalAlpha*=.13*v;
          for(let j=-2;j<=2;j++){
            const offset=j*4+sin(t*.72+i);
            line(j*1.8,0,offset*2,l*.7,'#ffd28c',1.45);
          }
          c.restore();
        }
        rail(533,149,545,149,t*.79,8,.53);
        rail(622,339,831,354,t*.78,34,.5);
      }else{
        const y=241+81*q;
        glow(718,y,22,.31,'warm',72);
        bounce(722,295,91,16,.47+.14*q,.2);
        glow(735,62,47,.23,'warm',15);glow(707,102,39,.2,'warm',8);
        rail(642,295,757,299,t*.77,21,.48);rail(805,167,844,167,t*.64,13,.63);
        rail(879,7,880,327,t*.46,55,.52);
        glow(518,106,38,.22,'warm',67);
        for(let j=0;j<4;j++)rail(854,38+j*93,858,41+j*93,t*.3+j,4,.34);
      }
    };
  }
  // Подвеска с шестью огранёнными лучами. Каждая грань освещается по направлению нормали.
  function crystal(){
    const profile=[];
    for(let i=0;i<12;i++){
      const a=i*PI/6,r=i%2?7.2:18;
      profile.push([r*sin(a),-r*cos(a)]);
    }
    const colors=['#643706','#a3681a','#db9637','#ffc96f','#fffde0'];
    return ()=>{
      const pitch=.69*sin(t*.71)+mx*.65;
      const tilt=.046*sin(t*1.52)+mx*.034;
      c.save();c.translate(613,5);c.rotate(tilt);
      line(0,0,0,20,'#b67727',1.25);line(.38,0,.38,20,'#fff5b9',.43);
      c.translate(0,37);
      const project=([u,v],z)=>[(u*cos(pitch)+z*sin(pitch)),v-.14*(z*cos(pitch)-u*sin(pitch))];
      const core=project([0,0],4.6);
      c.lineJoin='round';
      for(const depth of [-1.6,0]){
        for(let i=0;i<12;i++){
          const [a,b]=project(profile[i],depth),[u,v]=project(profile[(i+1)%12],depth);
          const normal=(v-b)*cos(pitch)+(u-a)*sin(pitch);
          const light=wave(i*PI*.39+pitch*2+normal*.2);
          c.beginPath();c.moveTo(...core);c.lineTo(a,b);c.lineTo(u,v);c.closePath();
          c.fillStyle=depth?'#694321':colors[Math.round(light*4)];
          c.strokeStyle=depth?'#562f10':'#ffce87';c.lineWidth=.49;c.fill();c.stroke();
        }
      }
      glow(0,0,29,.17,'gold');
      glint(...core,11,.33+.38*wave(pitch*4.3),'white');
      c.restore();
    };
  }
  function kit(){
    const chrome=w?lens('M611 156L619 121L630 121L622 157Z M641 156L647 122L656 123L652 157Z'):
      lens('M867 114L878 115L898 176L885 179Z');
    const lights=[[616,5],[653,5],[731,24],[759,49],[813,30],[858,11,26],[907,8]];
    const badge=w?lens('M640 186H669V216H697V247H668V277H640V247H612V216H640Z'):
      lens('M663 142L696 144L695 180L729 181V215L693 214L692 249L661 248L662 212L628 211L629 177L662 178Z');
    const ornament=w?crystal():null;
    return ()=>{
      const q=sin(t*.72)*.67+mx*.4;
      if(w){
        garland(lights,t*.14);
        ornament();
        glint(868+q*7,74+q*4,11,.52,'white');
        glint(792+q*4,67-q*2,8,.66,'warm');
        glow(897+q*6,117,15,.24,'red',8);
        rail(588,119,722,122,t*.65,23,.21);
        glow(456,304,58,.12+.07*wave(t),'gold',51);
        bounce(906,376,25,32,.51);
      }else{
        glow(942,47,119,.21+.08*q,'warm');
        rail(565,82,789,88,t*.56,34,.18);
        glow(442,110,6,.47,'ice',11);
        const drop=(t*.36)%1;
        glow(442,118+drop*66,4,.34*sin(drop*PI),'ice',9);
        bounce(927,326,56,30,.46);
        rail(918,268,957,273,t*.6+2,11,.68);
      }
      const x=w?634:883,y=w?138:149;
      gloss(chrome,x,y+21*q,1.63,9.5,83,.68);
      glint(x+(w?15:0),y+9*q,10,.4+.4*attention(x,y,73),'white');
      // Белая ткань отражает тот же мягкий источник света, что и застёжки.
      gloss(badge,(w?658:678)+q*70,211,.31,77,160,.28);
      glow((w?717:678)+q*39,w?158:119,120,.055+.08*attention(679,148),'red',64);
    };
  }
  function linen(){
    const mask=w?lens('M240 0H343V19L240 3Z M358 0H447V41L358 24Z M240 15L344 35V270L241 277Z M359 39L447 57V270L359 275Z'):null;
    const lamps=[[307,51],[323,69],[292,94],[329,107],[271,158],[295,169],[327,163],[272,208],[312,233],[349,226],[266,249],[307,258]];
    const glowMask=w?lens('M557 116Q573 71 607 83L838 60L695 365L517 351Q465 334 491 280L528 263Q478 209 538 178L589 171Z'):
      lens('M527 109Q532 58 564 55L788 50L777 345L421 334Q370 326 389 254Q410 220 466 217Q438 191 468 151Q479 130 549 128Z');
    // Крона за стеклом. Мягкие полутени подвижны, ворс и швы остаются на месте.
    const leaf=tile(128,70,g=>{
      const shade=g.createRadialGradient(64,35,3,64,35,63);
      shade.addColorStop(0,'#08282895');shade.addColorStop(.59,'#06252258');shade.addColorStop(1,'#0b182500');
      g.translate(0,16);g.scale(1,.54);g.fillStyle=shade;g.fillRect(0,-29,128,128);
    },1);
    const vase=w?lens('M917 235L957 231V356H917Z'):lens('M919 162L955 116L956 370Q916 378 919 313Z');
    return ()=>{
      const q=cos(t*.45)+mx*.21;
      if(w){
        flurry(mask,225,-5,234,307,115,.69);garland(lamps);
        glow(939,293,33,.28+.16*wave(t),'gold',94);
        glint(910,151,8,.46+.32*wave(t*.82),'warm');
        glint(929,184,6,.49+.29*wave(t*.84),'gold');
        rail(495,360,897,375,t*.41,55,.52);
      }else{
        glow(475,115,124,.12+.05*q,'white',132);
        rail(279,332,475,345,t*.53,46,.55);
      }
      gloss(vase,937+13*q,244,.06,15,289,.39);
      gloss(glowMask,602+111*q,202,-.57,189,523,.139+.045*attention(669,222,230));
      const amplitude=w?3.5:9;
      c.save();c.clip(glowMask);
      for(let j=0;j<14;j++){
        const a=t*.95+j*2.7;
        c.save();c.globalAlpha*=(w?.16:.26)*(.76+.23*sin(a));
        c.translate(625+139*sin(j*9)+amplitude*sin(a)+7*q,202+136*sin(j*4.8)+amplitude*cos(a*.76));
        c.rotate((j%2?-1:1)*.65+sin(a)*.12);c.drawImage(leaf,-68,-36);c.restore();
      }
      c.restore();
    };
  }
  function mentor(){
    const lights=[[493,5],[512,10],[526,22],[560,23],[587,19],[601,6],[646,8],[809,9],[837,9],[862,26],[877,5],[942,16],[894,122],[847,99,19],[725,92,16],[673,90,16],[650,104],[585,102],[558,80],[510,136]];
    const helmets=w?lens('M468 252C488 82 631 93 684 171Q731 79 828 103Q918 120 948 236L935 251L706 325L626 310L610 293L662 254L511 292L432 284Z'):
      lens('M450 251L492 222C519 15 681 59 713 122C786 49 931 71 951 227L956 255L757 325Q655 324 605 294L650 228Q513 296 450 251Z');
    const window=lens('M809 0H840V23H809Z M849 0H891V19H849Z M899 0H947V15H899Z M810 30H841V78H810Z M851 27H894V79H851Z M900 21H947V77H900Z');
    const points=w?[[314,342],[413,306],[492,313],[455,330],[554,342],[607,316]]:[[335,339],[438,295],[553,304],[490,333],[611,346],[655,326]];
    const trace=new Path2D();let length=0;
    points.forEach(([x,y],j)=>{
      if(j===0)trace.moveTo(x,y);
      else{trace.lineTo(x,y);length+=Math.hypot(x-points[j-1][0],y-points[j-1][1]);}
    });
    return ()=>{
      if(w){
        garland(lights,.6);
        for(let j=0;j<4;j++)glow(660+j*62,97+sin(j)*8,28,.12+.14*wave(t*.94+j),'gold',18);
        glint(668,24,16,.21+.26*wave(t*.59),'gold');
        rail(628,350,732,372,t*.58,23,.54);
      }else{
        glow(903,40,103,.21+.12*wave(t*.57),'gold',46);
        c.save();c.clip(window);
        for(let i=0;i<4;i++){
          const f=(t*.117+i*.063)%1;
          const x=958-197*f,y=55+i*7-45*f+3*sin(i+t*2),wing=sin(t*5+i)*2.1;
          c.beginPath();c.moveTo(x-3.5,y-wing);c.quadraticCurveTo(x-2,y-1,x,y+.55);
          c.quadraticCurveTo(x+2,y-1,x+3.5,y-wing);
          c.strokeStyle='#642e22a8';c.lineWidth=.86;c.stroke();
        }
        c.restore();
        rail(710,363,888,324,t*.58,21,.58);
      }
      const q=sin(t*.72)*.75+mx*.5;
      gloss(helmets,666+q*158,191,.58,75,303,.148);
      gloss(helmets,689+q*158,191,.58,8,294,.098);
      glint((w?710:705)+14*q,w?161:174,15,.41+.25*wave(t*.52),'warm');
      const p=wave(t*.51+Math.PI);
      c.save();c.lineJoin='round';c.lineCap='round';c.setLineDash([p*length,length]);
      c.strokeStyle='#8c48297a';c.lineWidth=2.7;c.stroke(trace);c.strokeStyle='#fff0c7ca';c.lineWidth=1.1;c.stroke(trace);
      c.restore();
      let d=0;
      for(let j=1;j<points.length;j++){
        const [x,y]=points[j-1],[u,v]=points[j],r=Math.hypot(u-x,v-y);
        const f=(p*length-d)/r;
        if(f>=0&&f<1)glow(x+f*(u-x),y+f*(v-y),12,.68,'gold',6);
        d+=r;
      }
    };
  }
  function porcelain(){
    return tile(80,54,g=>{
      const ellipse=(x,y,r,s,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,r,s,0,0,turn);g.fill();};
      const porcelain=ramp(g,14,0,64,0,['#72462d','#a97044','#deba98','#f9debc','#d69458','#764528','#e7a65c']);
      ellipse(36,43,35,7,'#27150e70');ellipse(39,42,33,7,'#533320');
      ellipse(39,41,33,6,porcelain);ellipse(39,40,32,5,'#c28f5d');
      ellipse(39,40,30,4.6,'#ffdea6');ellipse(39,40,29,4.4,'#ab7547');
      ellipse(38,40,22,4,'#61402f9a');
      g.beginPath();g.moveTo(58,14);g.bezierCurveTo(78,5,74,31,55,33);g.strokeStyle='#895734';g.lineWidth=6;g.stroke();
      g.strokeStyle='#d3a97a';g.lineWidth=3.9;g.stroke();
      g.strokeStyle='#fff0cc';g.lineWidth=1.1;g.stroke();
      g.beginPath();g.moveTo(14,10);g.quadraticCurveTo(15,35,29,39);g.lineTo(29,42);g.quadraticCurveTo(40,44,49,41);
      g.lineTo(49,39);g.quadraticCurveTo(62,34,63,10);g.closePath();g.fillStyle=porcelain;g.fill();
      g.save();g.clip();g.fillStyle=ramp(g,0,10,0,41,['#ffdf9147','#ffe29b00','#3912062d','#220f0389']);g.fillRect(9,8,64,35);
      for(let i=0;i<15;i++)ellipse(15+3.4*i,15+2.2*sin(i*.22),.6+sin(i*.33)*.3,1.8,'#fff5b459');
      g.restore();
      g.beginPath();g.moveTo(15,15);g.quadraticCurveTo(39,23,62,15);g.strokeStyle='#ae743b';g.lineWidth=1;g.stroke();
      ellipse(38.5,10,24.5,5.1,'#fffae7');ellipse(38.5,10,22.4,4.1,'#b68460');
      ellipse(38.5,10.8,21.6,3.55,'#55260e');ellipse(39,11,19.5,3,'#2d1005');
      ellipse(31,9.3,7,.55,'#ffc075a6');ellipse(40,26,1.5,6,'#fff8cb59');
      ellipse(29,25,.6,5,'#fff7dd3c');ellipse(21,8.4,2,.48,'#fffdf2');
    });
  }
  function dialogue(){
    const cup=porcelain(),lights=[[655,156],[674,174],[702,121],[723,53],[748,7],[740,60],[763,48],[731,74],[753,94],[791,81],[784,110],[763,137],[727,153],[811,149],[915,178,38]];
    const panes=lens('M639 0H839V172Q744 178 641 219Z M867 0H957V146H897V177H867Z M912 224H957V327L907 323Z');
    const lamp=w?lens('M461 108Q520 -2 602 107Z M526 119L537 118V187H526Z'):lens('M595 73C603 19 680 17 699 74Z M644 77H652V202H644Z');
    function coffee(x,y,r,dir){
      c.save();c.translate(x,y);c.scale(r*dir,r);
      c.drawImage(cup,-39,-44,80,54);
      const breeze=mx*17+7*sin(t*.71);
      for(let branch=0;branch<2;branch++){
        for(let i=0;i<33;i++){
          const u=i/33,z=branch*PI+u*6-t*1.52;
          const dx=branch*13-6+sin(z)*(3+9*u)+sin(z*.76)*6*u+breeze*u*u;
          const depth=(.4+.3*sin(t*.8+branch)+.2*wave(z*.64));
          glow(dx,-35-u*94,5+u*16,.096*depth*(1-u*u),'white',11+u*15);
        }
      }
      c.restore();
    }
    return ()=>{
      const q=sin(t*.64)*.68+mx*.62;
      if(w){
        flurry(panes,635,0,340,355,118,.72);
        garland(lights,t*.09,.91);
        glow(487,276,51,.34+.21*wave(t*1.8),'gold');
        glint(546,214,11,.57,'gold');
        bounce(488,292,9,24,.7);
        coffee(608,287,.74,1);
      }else{
        glow(646,90,146,.22+.08*q,'gold',74);
        glow(613+q*28,302,31,.18,'gold',74);
        coffee(554,211,.71,-1);coffee(706,214,.83,1);
      }
      gloss(lamp,(w?527:649)+q*38,81,.16,25,178,.36);
      glow(w?535:650,w?109:76,69,.19+.12*q,'warm',17);
      const a=w?246:224;
      glow(750,a,94,.12+.1*wave(t*.61),'warm',40);
    };
  }
  const draw=({alarm,stairs,radio,shelter,kit,linen,mentor,dialogue})[scene]?.();
  return (time,dt,x,y)=>{
    t=time;
    const k=1-exp(-dt*5);
    aimX=x/kx;aimY=y/ky;aim+=((x<0?0:1)-aim)*k;
    mx+=((x<0?0:max(-1,min(1,(aimX-670)/265)))-mx)*k;
    my+=((y<0?0:max(-1,min(1,(aimY-195)/195)))-my)*k;
    c.save();c.scale(kx,ky);
    draw?.(dt);
    c.restore();
  };
};
