'use strict';
// Подсветка витрины III группы. Система координат совпадает с shift-snow-1600.webp.
// Левую часть обложки с заголовком не включаем в холст.
(()=>{
  const root=document.documentElement,view=document.getElementById('view');
  if(!view||!window.IntersectionObserver||!window.ResizeObserver||!window.Path2D)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)'),contrast=matchMedia('(forced-colors: active)'),print=matchMedia('print');
  const lite=root.classList.contains('light-device');
  const {sin,cos,PI}=Math,tau=PI*2;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{const a=clamp(x);return a*a*(3-2*a);};

  function bloom(rgb){
    const c=document.createElement('canvas');
    c.width=c.height=64;
    const g=c.getContext('2d'),fade=g.createRadialGradient(32,32,0,32,32,32);
    for(const [p,a] of [[0,1],[.09,.92],[.3,.46],[.55,.18],[1,0]])fade.addColorStop(p,'rgba('+rgb+','+a+')');
    g.fillStyle=fade;
    g.fillRect(0,0,64,64);
    return c;
  }
  // Три оттенка тёплого стекла. На каждую разновидность один маленький
  // спрайт с бликами на хвое, колбой, яркой нитью и отражением снизу.
  function treeBulb(tint,tilt){
    const tile=document.createElement('canvas');
    tile.width=tile.height=96;
    const g=tile.getContext('2d');
    g.translate(48,48);g.rotate(tilt);
    const halo=g.createRadialGradient(0,0,1,0,0,48);
    halo.addColorStop(0,'#fff2c4');halo.addColorStop(.14,tint+'c4');
    halo.addColorStop(.42,tint+'47');halo.addColorStop(1,tint+'00');
    g.fillStyle=halo;g.fillRect(-48,-48,96,96);
    // В просветах между иголками свет рассеивается, на кромках ловит блики.
    for(let i=0;i<25;i++){
      const side=i%2?1:-1,x=(i-12)*2.67,y=-10+Math.abs(x)*.13;
      const length=8+4*sin(25*i+tilt);
      g.beginPath();g.moveTo(x,y);
      g.quadraticCurveTo(x+3,y+side*length*.4,x+7+3*cos(i),y+side*length);
      g.lineWidth=1.6;g.globalCompositeOperation='destination-out';
      g.strokeStyle='#0009';g.stroke();
      g.globalCompositeOperation='source-over';g.lineWidth=.85;
      g.strokeStyle=i%3?tint+'a3':'#fff6cab5';g.stroke();
    }
    const glass=g.createRadialGradient(-1.5,-1,1,0,0,7);
    glass.addColorStop(0,'#fff');glass.addColorStop(.44,'#fffbe1');
    glass.addColorStop(.73,tint);glass.addColorStop(.88,'#f8ae6290');
    glass.addColorStop(1,'#ffeabd90');
    g.fillStyle=glass;g.beginPath();g.ellipse(0,0,5.6,7,0,0,tau);g.fill();
    g.fillStyle='#fff';g.fillRect(-3,-4.5,2,2);
    g.fillStyle='#ffe0a6c4';g.fillRect(-3,-8,6,1.3);
    g.fillStyle='#ffde9e9c';g.beginPath();g.ellipse(1,11,7,1.4,0,0,tau);g.fill();
    // Угол колбы меняется, короткий отсвет на снегу остаётся горизонтальным.
    g.rotate(-tilt);g.translate(2,18);g.scale(1,.37);
    g.globalCompositeOperation='destination-over';
    const snow=g.createRadialGradient(0,0,0,0,0,25);
    snow.addColorStop(0,'#ffb76488');snow.addColorStop(.42,tint+'38');snow.addColorStop(1,tint+'00');
    g.fillStyle=snow;g.fillRect(-25,-25,50,50);
    return tile;
  }
  // В слое света с режимом screen тени пропадут. Маленькое окно
  // диспетчерской лежит отдельно поверх фотографии и под холстом.
  function controlRoom(){
    const glass=document.createElementNS('http://www.w3.org/2000/svg','svg');
    glass.setAttribute('viewBox','0 0 94 40');
    glass.setAttribute('preserveAspectRatio','none');
    glass.setAttribute('aria-hidden','true');
    Object.assign(glass.style,{position:'absolute',left:'80.375%',top:'52.7736%',
      width:'5.875%',height:'5.997%',pointerEvents:'none',overflow:'hidden'});
    glass.innerHTML=`
      <defs><clipPath id="dispatch-panes">
        <path d="M2 3h16v29H2ZM20 3h16v29H20ZM39 3h16v29H39ZM58 3h16v29H58ZM77 3h15v29H77Z"/>
      </clipPath></defs>
      <g transform="skewY(3)" clip-path="url(#dispatch-panes)">
        <path fill="#482318" stroke="#b65d22" stroke-width=".6"
          d="M-7 37Q-8 22-4 20L-1 19V17L-3 16L-3.1 14.4L-4.3 14L-3 12.2
             C-4 6 6 5 5.3 12.5Q5 15 3 17L4 19Q10 19 9 37Z"/>
        <path stroke="#b5762b" stroke-width="1.1" d="M0 13H94M0 23H94M10 1V33M28 1V33M47 1V33M66 1V33M84 1V33"/>
      </g>`;
    const figure=glass.querySelector('g path');
    let opacity=-1;
    return {glass,walk(x,t){
      // На середине пути дежурный задерживается у стола.
      const next=ease((102-x)/10)*ease((x+10)/9);
      if(opacity!==next){glass.style.opacity=String(next);opacity=next;}
      if(!next)return;
      const step=sin(x*.48),lean=sin(t*3)*.65+step*.73;
      figure.setAttribute('transform','translate('+x+' '+lean+')');
    }};
  }
  function model(ctx,room){
    const gold=bloom('255,153,41'),white=bloom('255,243,203'),frost=bloom('153,214,255'),ruby=bloom('255,60,14');
    const steam=bloom('243,221,202'),teal=bloom('50,235,184');
    const prism=new Path2D('M614 194L1500 215V504L614 452Z');
    const lid=new Path2D('M606 184L724 156L1563 180L1504 211Z');
    const lamps=[[697,310,406,648],[867,304,432,847],[1035,257,410,1066],[1261,245,404,1182]];
    // Улица за окном имеет другой масштаб, чем макет. Снег за стеклом
    // проходит мимо заводских труб и скрывается за верхним ребром витрины.
    const skyline=new Path2D('M871 0H1514V171L871 155Z');
    const city=[[912,136],[961,125],[1026,137],[1060,139],[1209,144],
      [1277,134],[1325,137],[1368,125],[1412,150],[1460,137],[1501,127]];
    const skyFlakes=Array.from({length:lite?13:57},(_,i)=>({
      x:i*.618034%1,y:i*.754878%1,z:(i*.317+1)%1
    }));
    // Градиент каждого столба полярного сияния готовится один раз.
    const curtain=document.createElement('canvas');
    curtain.width=14;curtain.height=88;
    const ray=curtain.getContext('2d');
    const polar=ray.createLinearGradient(0,0,0,88);
    for(const [p,c] of [[0,'#366cf500'],[.46,'#00bcff27'],[.78,'#0ebcb675'],[.94,'#50ffb3da'],[1,'#24ffb000']])polar.addColorStop(p,c);
    ray.fillStyle=polar;ray.fillRect(0,0,14,88);
    const blend=ray.createLinearGradient(0,0,14,0);
    blend.addColorStop(0,'#0000');blend.addColorStop(.5,'#000');blend.addColorStop(1,'#0000');
    ray.globalCompositeOperation='destination-in';ray.fillStyle=blend;ray.fillRect(0,0,14,88);
    const flakes=Array.from({length:lite?42:204},(_,i)=>({
      seed:Math.random(),phase:Math.random()*tau,x:615+Math.random()*874,
      z:Math.random(),size:Math.random()+.52,airborne:i%3===0
    }));
    // По ярусам настоящей ели на фотографии, с разрывом там, где впереди
    // стоит маленькая заснеженная ель. Третья координата — видимость лампы.
    const garland=[
      [1385,415,.72],[1398,420,.9],[1409,420,.75],[1423,426,.54],
      [1454,414,.59],[1468,410,.84],[1482,401,.64],
      [1486,385,.58],[1470,392,.74],[1447,396,.95],[1432,393,.8],[1419,398,.55],[1404,394,.82],[1390,388,.66],
      [1392,379,.9],[1403,369,.56],[1414,371,.69],[1431,377,.86],[1445,376,.67],[1455,370,.96],[1478,366,.68],
      [1472,350,.76],[1464,346,.52],[1443,358,.9],[1425,350,.82],[1407,355,.7],[1405,342,.83],
      [1419,334,.84],[1430,331,.56],[1444,338,.95],[1460,335,.67],[1468,320,.49],
      [1451,316,.7],[1431,321,.87],[1421,315,.8],[1419,299,.73],[1430,303,.57],[1446,308,.88],[1457,302,.55],
      [1449,281,.87],[1438,284,.66],[1428,281,.91],[1431,273,.6],[1439,272,.92],[1447,264,.7],[1431,264,.84],[1444,254,.89]
    ];
    const ornaments=[[1412,405,5.6],[1426,385,5.5],[1459,388,6.2],
      [1406,380,3.8],[1471,363,3.7],[1455,355,4.7],[1433,342,4.3],[1458,327,3.9],[1445,286,3.2]];
    const bulbs=lite?null:[treeBulb('#ffad3b',-.46),treeBulb('#ffdc96',.51),treeBulb('#ff7731',-.26)];
    const sidePane=new Path2D('M1505 216L1559 186V464L1505 505Z');
    const stars=Array.from({length:lite?32:88},(_,i)=>{
      const a=i*2.399963,reach=Math.sqrt(1-(1-2*(i+.5)/(lite?32:88))**2)*(.73+.34*Math.random());
      return [reach*cos(a),reach*sin(a),Math.random()];
    });
    function glow(sprite,x,y,r,p,h=r){
      if(p<.005)return;
      ctx.globalAlpha=clamp(p);ctx.drawImage(sprite,x-r,y-h,r*2,h*2);
    }
    function glint(x,y,r,p){
      glow(gold,x,y,r*1.6,p*.7);
      glow(white,x,y,r*.54,p);
      glow(white,x,y,r*1.31,p,1.8);
      glow(white,x,y,1.6,p,r);
    }
    // У реального и отражённого сияния общие складки. Геометрию волны
    // считаем один раз и переиспользуем при проекции на крышку.
    const count=lite?19:68,columnWidth=1240/count;
    const folds=Array.from({length:count},(_,j)=>{
      const u=(j+.5)/count;
      return {u,x:919+488*u-columnWidth*.5,edge:sin(PI*u),y:0,h:0,alpha:0};
    });
    function aurora(t,mirror){
      ctx.save();
      ctx.clip(mirror?lid:skyline);
      // Зеркальное отражение сжато по глубине и лежит в плоскости крышки.
      if(mirror)ctx.transform(.89,.026,0,-.224,111,172);
      for(let j=0;j<count;j++){
        const col=folds[j];
        if(!mirror){
          const u=col.u,wav=sin(10*u-1.6*t),fold=sin(29*u+t*2.15);
          col.y=86-47*u+16*wav+5*fold+5*cos(16*u-t);
          col.h=65+26*fold+14*sin(23*u+t*1.63);
          col.alpha=col.edge*(.65+.25*wav+.1*sin(j*91+t));
        }
        ctx.globalAlpha=(mirror?.34:.53)*col.alpha;
        ctx.drawImage(curtain,col.x,col.y-col.h,columnWidth,col.h);
      }
      ctx.restore();
      if(mirror){
        const x=1163+158*sin(t*.96);
        glow(teal,x,187+(x-1163)*.035,171,.32,16);
        glow(teal,x,200+(x-1171)*.025,97,.53,2.1);
      }
    }
    function highway(t){
      // Свет в просветах между деревьями на другом берегу, за витриной.
      const x=1524-111*t,y=143+(x-870)*.022;
      const open=ease((1515-x)/38)*ease((x-868)/34)*(1-ease((x-1072)/29)*ease((1208-x)/28));
      if(open<.03)return;
      const shine=open*(.79+.18*cos(x*.11));
      glow(frost,x-12,y+4,42,shine*.57,6.8);
      glow(white,x,y,10.6,shine);
      glow(white,x-4,y,5.6,shine);
      glow(ruby,x+17,y-.8,8,shine*.91);
      glow(white,x+17,y-.8,2,shine*.7);
      glow(frost,x-2,y+2,18,.77*shine,1.3);
      ctx.save();ctx.clip(lid);
      const h=172+(x-870)*.029;
      glow(frost,x-13,h,37,.62*shine,5.6);
      glow(ruby,x+9,h,14,.49*shine,3.8);
      ctx.restore();
    }
    function cityNight(t){
      aurora(t,false);
      ctx.save();ctx.clip(skyline);
      // Тёплые клубы пара дрейфуют в сторону под действием ветра.
      const n=lite?4:11;
      for(let i=0;i<n;i++){
        const a=(t*.29+i/n)%1;
        const y=98-52*a-6*a*sin(13*a+t);
        const radius=7+22*a;
        glow(steam,1438+a*(45+34*a),y,radius,.41*sin(a*PI),radius*(.75+.17*sin(a*32)));
      }
      for(const [x,y] of city)glow(gold,x,y,17,.32+.24*sin(x+t*1.87),10);
      const signal=.13+.87*Math.pow(.5+.5*cos(t*4.44),5);
      glow(ruby,1008,93,15,signal);
      glow(ruby,1398,52,15,signal);
      glow(ruby,1420,51,13,signal);
      const wind=12*sin(.83*t);
      for(const f of skyFlakes){
        const x=851+(f.x*710+wind+t*(18+43*f.z))%710;
        const y=(f.y*210+t*(24+54*f.z))%210-20;
        if(x<862||x>1523||y< -8||y>=167)continue;
        const near=f.z*f.z;
        const shade=clamp((167-y)/22);
        glow(frost,x,y,2.6+5*near,(.27+.38*near)*shade);
      }
      ctx.restore();aurora(t,true);
      if(!lite)highway(t);
    }
    // Рисунок волокон столешницы одинаков для четырёх фонарей. Достаточно
    // одной узкой текстуры, в кадре меняется только её освещённость.
    const grain=lite?null:document.createElement('canvas');
    if(grain){
      grain.width=160;grain.height=220;
      const brush=grain.getContext('2d');brush.scale(2,2);
      for(let j=0;j<12;j++){
        const u=j/12,r=17+12*cos(j*33),h=1.37+u;
        brush.globalAlpha=.22-.14*u;
        brush.drawImage(j%3?gold:white,43+6*sin(79*j)-7*u-r,5+9*j-h,2*r,2*h);
      }
    }
    const litLevel=new Float64Array(lamps.length);
    function wake(t){
      // Отражения проходят по полированной грани стекла и нижнему латунному канту.
      const u=ease((t-.05)/2.42),power=sin(PI*u);
      glow(gold,606+896*u,466+49*u,189,power,5);
      glint(607+895*u,187+24*u,15,power);
      for(let j=0;j<lamps.length;j++){
        const [x,y,ground,mirror]=lamps[j],a=t-.1-j*.31;
        if(a<=0){litLevel[j]=0;continue;}
        const turn=ease(a*5),peak=Math.exp(-2.2*(a-.2)**2);
        litLevel[j]=turn;
        const level=turn*(.52+.44*peak+.04*cos(4*a));
        glow(gold,x,y,81,level*.73);
        glow(white,x,y,22,level,9);
        if(!lite)glint(x,y,31,peak*turn*.92);
        glow(gold,x-10,ground,80,level*.73,25);
        glow(gold,mirror,589,73,level*.61,102);
        glow(gold,mirror,532+(mirror-850)*.05,74,level,6);
        if(grain&&level>.02){
          ctx.globalAlpha=level;ctx.drawImage(grain,mirror-43,544+(mirror-650)*.045,80,110);
        }
      }
      const visitor=105-52*ease((t-1.42)/1.93)-68*ease((t-3.69)/2.46);
      room?.walk(visitor,t);
      for(let j=0;j<5;j++){
        const s=ease((t-1.23-j*.09)/.18);
        const x=1296+j*18;
        const cast=room?1-.87*ease(1-Math.abs(x-1286-visitor)/16):1;
        glow(gold,x,369+j,21,.78*s*cast,31);
        if(room){
          // Перекрытый силуэтом свет гаснет и в проекции окна на снег.
          const spread=(j-2)*1.8;
          glow(white,x+spread,419+j,11,.48*s*cast,12);
          glow(gold,x+spread*1.6,425+j,18,.46*s*cast,9);
        }
      }
      glow(gold,1338,421,118,.51*ease((t-1.42)*2),28);
    }
    function tree(t){
      const front=(t-1.49)*garland.length/1.82;
      if(front<=0)return;
      for(let j=0;j<garland.length;j+=lite?2:1){
        const d=front-j;
        if(d<=0)break;
        const [x,y,depth]=garland[j],sparkle=d>24?0:Math.exp(-.06*(d-2)**2);
        const shimmer=.5+.5*cos(t*4.6-j*.68);
        const level=depth*ease(d/2.5)*(.46+.62*sparkle+.44*shimmer);
        if(lite){
          glow(gold,x,y,15+sparkle*6,level);
          glow(white,x,y,4.6,level*1.52);
          continue;
        }
        const bead=bulbs[j%7===2?2:j%3===0?1:0];
        glow(bead,x,y,15+depth*7,level);
        // На передней стенке остаётся более слабое второе изображение.
        if(j%3===1){
          glow(white,x,y,10,.89*level*(sparkle+.34*shimmer),1.25);
          glow(white,x+3.4,y-2.1,2.1,.42*level);
        }
      }
      const top=ease((t-3.18)/.34),crest=Math.exp(-6*(t-3.57)**2)*top;
      glow(gold,1411,426,49,ease(t-1.58)*.52,17);
      glow(gold,1470,425,32,ease(t-1.71)*.39,12);
      glow(gold,1442,245,65,.66*crest);
      glint(1442,245,13*top+24*crest,top);
      if(!lite){
        // Неподвижные зеркальные шары отражают переменный свет гирлянды.
        for(const [x,y,r] of ornaments){
          const power=ease((t-1.6-(415-y)*.0106)*3);
          if(!power)continue;
          const angle=sin(t*3.1+y*.43);
          const strength=power*(.64+.33*angle);
          glow(white,x-r*.41,y-r*.5,r*.46,strength);
          glow(gold,x+r*.23,y+r*.65,r*.82,power*.76,r*.31);
          glow(white,x+r*.44,y-r*.18,r*.21,power*(.54-.37*angle));
        }
        ctx.save();ctx.clip(sidePane);
        for(let j=2;j<garland.length;j+=4){
          const [x,y,depth]=garland[j],power=depth*ease((front-j)/4);
          const rx=1505+(1505-x)*.46,ry=y-(rx-1505)*.57;
          glow(gold,rx,ry,7,.37*power,9);
          glow(white,rx,ry,1.45,.49*power,2.7);
        }
        glow(gold,1512,333,21,.23*top,97);
        ctx.restore();
        glow(white,1499,212,37,.56*crest,2);
        glint(1502,211,14,.89*crest);
      }
    }
    function flurry(t){
      const breeze=ease(t*.48)*(1-ease((t-2.38)/1.8));
      ctx.save();ctx.clip(prism);
      ctx.fillStyle='#fffbec';
      for(const f of flakes){
        if(!f.airborne&&t>=4.64)continue;
        // На переднем плане снежные хлопья быстрее и крупнее. Вихрь поднимается с пола витрины.
        const depth=.28+.72*f.z,turn=t*(2.5+f.z)+f.phase;
        const x=f.x+sin(turn)*breeze*91*depth;
        const floor=433+(x-615)*.056+12*f.z;
        let y;
        if(f.airborne){
          const sky=197+(x-615)*.024;
          const phase=(f.seed+t*(.118+.183*depth+.036*f.size))%1;
          y=sky+(floor-sky)*phase;
        }
        else{
          const gust=ease((t-.31-(f.x-615)*.0011)*1.6)*(1-ease((t-2.25-f.seed*.59)/1.8));
          if(gust<.03)continue;
          y=floor-gust*(29+141*f.seed+24*cos(turn));
        }
        const alpha=depth*clamp((floor-y)/10)*clamp((y-217)/14);
        if(alpha<.03)continue;
        const r=f.size*(.84+1.49*f.z);
        const spot=x<786?0:x<950?1:x<1150?2:3;
        const [lx,ly]=lamps[spot],h=Math.max(0,y-ly);
        const warm=litLevel[spot]*clamp(h/22)*clamp(1-Math.abs(x-lx)/(14+h*.46));
        const fall=f.airborne?1.35:1;
        if(f.z>.84&&!lite){
          glow(warm>.1?gold:frost,x,y,3.8*r,alpha*.66);
          glow(white,x,y,1.81*r,alpha*.71);
        }else{
          ctx.globalAlpha=clamp(alpha*(.72+.28*warm));ctx.fillStyle=warm>.19?'#ffe5ab':'#dcf2ff';
          ctx.beginPath();ctx.ellipse(x,y,r*.78,r*fall,.54*breeze*cos(turn),0,tau);ctx.fill();
        }
      }
      ctx.restore();
    }
    function fireworks(time,x,y,radius,light){
      if(time<=0||time>2.65)return;
      const t=time-.48;
      if(t<0){
        const lift=y+(131-y)*(t/.48)**2;
        glow(gold,x,lift+5,1.3,1,13);glow(white,x,lift,5,1);
        return;
      }
      const decay=ease(1-t/2.2),burst=decay*ease(t/.22);
      const width=radius*(1-Math.exp(-2.66*t)),sy=y+12*t*t;
      glow(light,x,sy,radius*1.35,burst*.29);
      glow(white,x,y,22,(1-ease(t/.31))*.72);
      ctx.strokeStyle=light===gold?'#ffcd70':'#b9eeff';
      const tail=lite?0:.5*Math.exp(-t*1.52);
      if(!lite)ctx.lineWidth=1.1;
      for(const [vx,vy,key] of stars){
        const dx=vx*width,dy=vy*width,xx=x+dx+2*t,yy=sy+dy;
        const alpha=clamp(1.05+key*.4-t*.78)*clamp((132-yy)/12);
        if(alpha<.03)continue;
        if(!lite){
          ctx.globalAlpha=alpha*.72;
          ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx-dx*tail*.5,yy-dy*tail*.5-2.6*t,xx-dx*tail,yy-dy*tail-4.1*t);ctx.stroke();
        }
        glow(light,xx,yy,4.2,alpha);
        glow(white,xx,yy,2.2,alpha*(.82+.18*cos(t*16+key*8)));
      }
      // Опрокинутое отражение на горизонтальной крышке, слабый блик на столешнице.
      if(lite)return;
      ctx.save();ctx.clip(lid);
      const mirror=175+(x-944)*.036;
      glow(light,x,mirror,88,burst*.6,19);
      for(let j=0;j<stars.length;j+=4){
        const [vx,vy]=stars[j];
        glow(light,x+vx*width,mirror-vy*width*.24,4,burst*.63,1.8);
      }
      ctx.restore();
      glow(light,x,189+(x-606)*.023,56,burst*.86,3);
      glow(light,x-36,598,90,burst*.3,57);
    }
    return t=>{
      ctx.clearRect(560,0,1040,667);
      cityNight(t);wake(t);flurry(t);tree(t);
      fireworks(t-3.08,1115,81,53,gold);
      if(!lite){
        fireworks(t-3.75,956,72,37,frost);
        fireworks(t-4.09,1261,73,53,gold);
      }
    };
  }
  let scene,autoShown=false,hidden=false;
  function auto(){
    if(autoShown||lite)return false;
    try{return localStorage.getItem('ot-training:winter:train')!=='0'&&localStorage.getItem('ot-training:winter:motion')!=='0';}
    catch{return true;}
  }
  function mount(art){
    const hero=art.closest('.hero3'),lamp=hero.querySelector('.light3');
    const button=document.createElement('button');
    button.type='button';button.className='winter-show3';button.setAttribute('aria-label','Оживить макет');
    button.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
      '<path d="M10 5C9 11 8 12 2 13c6 1 7 2 8 8 1-6 2-7 8-8-6-1-7-2-8-8ZM18 2v6m-3-3h6m-1 12v4m-2-2h4"/>'+
      '<path d="M6 6H18V18H6Z" fill="currentColor"/></svg><span>Оживить макет</span>';
    hero.append(button);hero.classList.add('winter-model3');
    let canvas,paint,room,raf=0,due=0,last=0,elapsed=0,opacity=-1,slow=lite,busy=0,on=art.classList.contains('lit3');
    const duration=lite?5.8:6.62;
    function fit(){
      if(!canvas)return;
      const width=Math.min(lite?410:1120,Math.round(art.clientWidth*.65*Math.min(devicePixelRatio||1,lite?1:1.55)));
      const height=Math.round(width*667/1040);
      if(!width||canvas.width===width&&canvas.height===height)return;
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      ctx.setTransform(width/1040,0,0,canvas.height/667,-560*width/1040,0);
      paint(elapsed);
    }
    const resize=new ResizeObserver(fit);
    function pause(){
      cancelAnimationFrame(raf);
      due=raf=last=0;
    }
    function allowed(){
      return art.isConnected&&on&&art.classList.contains('on3')&&!hidden&&!document.hidden&&!root.classList.contains('line-viewing');
    }
    function stop(){
      pause();resize.disconnect();
      if(!canvas)return;
      room?.glass.remove();canvas.remove();canvas.width=canvas.height=1;
      canvas=paint=room=null;opacity=-1;
      button.lastElementChild.textContent='Оживить макет';
      button.setAttribute('aria-label','Оживить макет');
      button.classList.remove('playing3');
    }
    function tick(now){
      raf=0;
      if(!canvas||!allowed()){pause();return;}
      if(now+.6<due){raf=requestAnimationFrame(tick);return;}
      const gap=last?now-last:0;
      busy=Math.max(0,busy+(gap>80?1:-.35));
      if(busy>=3)slow=true;
      last=now;elapsed+=Math.min(.1,gap/1000)*(lite?1.12:1);
      if(elapsed>=duration){stop();return;}
      const next=ease(elapsed/.18)*ease((duration-elapsed)/.87);
      if(opacity!==next){canvas.style.opacity=String(next);opacity=next;}
      paint(elapsed);
      const interval=1000/(slow?15:30);
      due=due>now-interval?due+interval:now+interval;
      raf=requestAnimationFrame(tick);
    }
    function run(){
      if(!canvas||!allowed()){pause();return;}
      if(!raf)raf=requestAnimationFrame(tick);
    }
    function start(){
      if(canvas||!on)return;
      autoShown=true;
      canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d');
      if(!ctx){canvas=null;button.remove();hero.classList.remove('winter-model3');return;}
      canvas.className='winter-glass3';
      if(!lite){
        room=controlRoom();
        art.append(room.glass);
      }
      paint=model(ctx,room);elapsed=last=0;
      button.lastElementChild.textContent='Остановить';
      button.setAttribute('aria-label','Остановить анимацию макета');
      button.classList.add('playing3');
      fit();art.append(canvas);resize.observe(art);run();
    }
    function sync(){
      const previous=on;
      on=art.classList.contains('lit3');
      if(!on){stop();return;}
      if(!previous||auto()&&allowed()&&document.readyState==='complete')start();
      else run();
    }
    button.addEventListener('click',()=>{
      if(canvas)stop();
      else if(!on)lamp.click();
      else start();
    });
    const observer=new MutationObserver(sync);
    observer.observe(art,{attributes:true,attributeFilter:['class']});
    sync();
    return {art,sync,stop,pause,dispose(){
      observer.disconnect();stop();hero.classList.remove('winter-model3');button.remove();
    }};
  }

  function refresh(){
    const art=root.classList.contains('winter')&&!root.classList.contains('save-data')&&!still.matches&&!contrast.matches&&!print.matches
      ?view.querySelector('.hero3 .art3'):null;
    if(scene?.art===art){scene.sync();return;}
    scene?.dispose();scene=art?mount(art):null;
  }
  new MutationObserver(refresh).observe(view,{childList:true});
  new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['class']});
  for(const query of [still,contrast,print])query.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',()=>scene?.sync());
  addEventListener('load',refresh);
  addEventListener('pagehide',()=>{hidden=true;scene?.pause();});
  addEventListener('pageshow',()=>{hidden=false;refresh();});
  document.addEventListener('click',event=>{
    if(event.composedPath().some(node=>node.classList?.contains('line-toggle')&&node.title==='Запустить поезд'))scene?.stop();
  });
  refresh();
})();
