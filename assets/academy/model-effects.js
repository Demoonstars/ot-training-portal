// Оптика макетов. Единая система координат 756 × 504, без чтения пикселей и изменения исходного снимка.
// Для каждой точки заданы центр осмотра и место лупы в свободной части кадра.
const focusMap={
 entry:[[216,239,289,372],[446,346,278,339],[667,247,586,388]],
 office:[[254,314,159,189],[365,265,215,223],[646,254,542,370]],
 workshop:[[144,313,259,181],[472,344,601,377],[463,152,323,162]],
 locker:[[621,272,513,387],[398,348,247,364],[122,211,240,349]]
};
const W=756,H=504,turn=2*Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function tile(w,h){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 return canvas.getContext('2d');
}
function ellipse(c,x,y,rx,ry,fill){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,turn);c.fillStyle=fill;c.fill();
}
function line(c,x,y,x1,y1,color,w){
 c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function poly(c,points,fill){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.closePath();c.fillStyle=fill;c.fill();
}
function ring(c,x,y,r,color,w){
 c.beginPath();c.arc(x,y,r,0,turn);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function stops(g,colors){
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
 return g;
}
function metal(c,x,y,dx,dy,warm=false){
 return stops(c.createLinearGradient(x,y,x+dx,y+dy),
   warm?['#422816','#d39155','#fff1b7','#8d5532','#472719','#c48952','#ffedb4','#63341d']:
   ['#131f28','#778698','#f7ffff','#606f82','#263849','#acc7d6','#f8ffff','#243949']);
}
function seeded(seed){
 return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
}
function glow(colors){
 const t=tile(80,80);if(!t)return null;
 const g=stops(t.createRadialGradient(40,40,0,40,40,40),colors);
 t.fillStyle=g;t.fillRect(0,0,80,80);
 return t.canvas;
}
function light(c,s,x,y,r,a,ry=r){
 if(!s)return;
 c.globalAlpha=clamp(a,0,1);
 c.drawImage(s,x-r,y-ry,r*2,ry*2);
 c.globalAlpha=1;
}
const anchors={
 entry:[[112,152],[170,152],[316,148],[329,238],[300,308],[540,260],[576,311],[494,98],[544,98],[607,87],[662,90]],
 office:[[193,116],[354,94],[531,71],[672,87],[653,183]],
 workshop:[[142,77],[204,47],[468,38],[590,74]],
 locker:[[140,143],[262,383],[348,168],[462,191]]
};

// Свет меняется вместе с углом осмотра. Блик ограничен реальным материалом предмета.
function sheen(c,shape,x,y,width,tilt,opacity,cool){
 const g=c.createLinearGradient(x-width,y,x+width,y+tilt);
 const shade=cool?'#b8e3ff':'#fff0c1';
 g.addColorStop(0,shade+'00');g.addColorStop(.28,shade+'35');
 g.addColorStop(.5,'#ffffff');g.addColorStop(.56,shade+'82');g.addColorStop(1,shade+'00');
 c.globalAlpha=opacity;c.fillStyle=g;c.fill(shape);c.globalAlpha=1;
}
function details(id){
 const paths={
  entry:[
   'M258 143H348V220H258ZM93 211L228 207V293H93Z',
   'M343 377L364 324H520L535 380Z',
   'M641 214L708 217L706 281L639 277Z'
  ],
  office:[
   'M225 317L335 308L405 390L276 403Z',
   'M319 192L459 292V382H450V300L319 201ZM321 218L457 314V321L321 226Z',
   'M557 209L590 205L620 212V246L586 251L557 242Z'
  ],
  workshop:[
   'M50 114L60 115L64 364H51ZM138 180H157V442H135ZM646 105L662 104L654 350H646Z',
   'M327 244H343L348 444H326ZM584 180H607L600 440H570ZM454 337H498V349H454Z',
   'M251 158L306 46L339 41L446 78L474 94L474 112L438 111L328 88L301 150L319 146L340 151V181L300 194L285 216H254Z'
  ],
  locker:[
   'M468 365Q446 366 469 328L536 224L588 194L626 198L699 227L595 379L559 393L597 326L544 397L512 389L555 319L496 393L475 392L511 312Z',
   'M211 402L410 351L419 404Q418 425 369 443Q354 447 350 427Q337 390 315 423L301 447Q293 468 216 456Z',
   'M34 224Q56 92 141 87Q257 83 274 219L309 281Q318 313 190 342L139 341L31 270Z'
  ]
 };
 return paths[id].map(d=>new Path2D(d));
}

// Стальная оправа изготовлена один раз. В центре отрисовывается фрагмент оригинала.
function loupe(){
 const t=tile(236,236);if(!t)return null;
 t.translate(118,118);
 const brass=metal(t,-69,-69,144,141,true),steel=metal(t,-81,-59,165,148);
 const edge=t.createRadialGradient(0,0,68,0,0,98);
 edge.addColorStop(0,'#1e404e00');edge.addColorStop(.84,'#03213848');edge.addColorStop(1,'#02151ee6');
 ellipse(t,0,0,98,98,edge);
 ring(t,0,0,99,'#101f2d',15);
 ring(t,0,0,102,steel,7);ring(t,0,0,95,brass,4);
 ring(t,0,0,91,'#b3dcea',.9);
 for(let k=0;k<120;k++){
   line(t,0,99,0,105,'#111a248f',1.25);
   if(k%10===0)line(t,0,86,0,90,'#fff9d6c9',1.5);
   t.rotate(turn/120);
 }
 t.beginPath();t.arc(0,0,81,3.54,4.82);t.strokeStyle='#e3f6ff70';t.lineWidth=2;t.stroke();
 t.beginPath();t.arc(0,0,85,.39,1.31);t.strokeStyle='#e3f6ff92';t.lineWidth=1.5;t.stroke();
 for(let k=0;k<3;k++){
   ellipse(t,0,102,4.6,4.6,'#101d2c');
   ellipse(t,0,102,3,3,'#e1e9e9');line(t,-2,100.5,2,103.5,'#1b2435',1.35);
   t.rotate(turn/3);
 }
 return t.canvas;
}
function glass(c,frame,image,x,y,m,n){
 const dx=m-x,dy=n-y,len=Math.hypot(dx,dy)||1;
 if(len>118){
   line(c,x,y,m,n,'#021523bc',4);line(c,x,y,m,n,'#ffe8b8dc',1.8);
   ring(c,x,y,14,'#071625',5);ring(c,x,y,14,'#ffe9a8',2.4);
 }
 c.save();c.translate(m,n);
 for(let i=0;i<6;i++)ellipse(c,3,7,103+2*i,103+2*i,'#02122221');
 c.save();c.beginPath();c.arc(0,0,95,0,turn);c.clip();
 const s=42;
 c.drawImage(image,x-s,y-s,2*s,2*s,-95,-95,190,190);
 const shine=c.createLinearGradient(-68,-54,36,99);
 shine.addColorStop(0,'#cee5ff74');shine.addColorStop(.34,'#c7e4ff07');
 shine.addColorStop(.6,'#e4faff00');shine.addColorStop(1,'#76a3bc61');
 c.fillStyle=shine;c.fillRect(-95,-95,190,190);
 c.restore();
 if(frame)c.drawImage(frame,-118,-118);
 c.restore();
}
// На улице снег остаётся у кромок, внутри помещения он виден за верхним остеклением.
// Ветки и провода рендерятся один раз. В цикле остаются огни и движение подвески.
function winterScene(id,warm,cold){
 const rand=seeded(71),bulbs=[],snow=[];
 const t=tile(W,H);if(!t)return null;
 function bulb(x,y){
   const blue=rand()<.37;
   const sprite=blue?cold:warm;
   ellipse(t,x,y,2,2.4,blue?'#c9eeff':'#fff0ae');
   light(t,sprite,x,y,7,.6);bulbs.push([x,y,sprite,turn*rand()]);
 }
 function chain(ax,ay,bx,by,h,count){
   let u=ax,v=ay;
   for(let i=1;i<=count;i++){
     const a=i/count,x=ax+(bx-ax)*a,y=ay+(by-ay)*a+4*h*a*(1-a);
     line(t,u,v,x,y,'#142d2b',1.45);u=x;v=y;
     if(i%2)bulb(x,y+1.6);
   }
 }
 function needles(ax,ay,x,y,size){
   const d=Math.atan2(y-ay,x-ax),ln=Math.hypot(x-ax,y-ay);
   t.save();t.translate(ax,ay);t.rotate(d);
   line(t,0,0,ln,0,'#614033',2.2);
   for(let k=0;k<ln*2;k++){
     const r=rand(),z=rand(),s=k%2?-1:1;
     const a=d*.05+s*(.27+z*.91);
     const l=size*(.52+rand()*.5)*(1-r*.3);
     const ex=r*ln+Math.cos(a)*l,ey=Math.sin(a)*l;
     const color=['#051e1c','#11332f','#145049','#25625b','#3e8176','#89b4a1'][Math.floor(rand()*5.6)];
     line(t,r*ln,0,ex,ey,color,.55+rand()*.85);
     if(rand()>.74)line(t,ex-2,ey-s*1.6,ex,ey,'#ecffffb0',.7);
   }
   t.restore();
 }
 let ball;
 if(id==='entry'){
   for(const [x,y,w] of [[560,154,33],[625,131,29],[683,143,24]]){
     for(let j=0;j<3;j++){
       const width=w*(j+1)/3;chain(x-width,y+20+j*22,x+width,y+21+j*22,7,6+2*j);
     }
     bulb(x,y+8);light(t,warm,x,y+8,15,.7);
   }
   // Рыхлая снежная кромка. Не перекрываем сигналы, проход и знак места сбора.
   const cap=(ax,ay,bx,by,height)=>{
     const len=Math.hypot(bx-ax,by-ay);
     for(let i=0;i<len*3;i++){
       const q=i/(len*3),x=ax+(bx-ax)*q,y=ay+(by-ay)*q;
       const h=height*(.45+.32*Math.sin(i/15)+rand()*.45);
       ellipse(t,x,y,1+rand()*2.9,h,'#8baabc8f');
       ellipse(t,x,y-.8-rand(),1+rand()*3,h*.75,'#eef5ffcb');
     }
   };
   for(const [x,y,a,b,h] of [[49,136,208,135,2],[178,103,351,103,2],[180,102,211,83,1.8],
     [211,83,372,83,2],[351,103,373,84,1.8],[395,72,626,61,1.6],[628,61,704,76,1.6],
     [12,213,50,194,1.4],[713,124,746,210,1.4]])cap(x,y,a,b,h);
   for(const [x,y,rx,ry]of [[59,314,26,10],[112,304,42,11],[245,302,24,12],[282,272,32,14],
     [677,326,47,10],[566,186,14,9],[623,166,19,12],[679,175,15,12]]){
     for(let k=0;k<76;k++){
       const a=rand()*2-1;
       ellipse(t,x+rx*a,y+a*a*ry+rand()*ry,rand()*3,.33+rand()*1.5,'#e4f2ff91');
     }
   }
   for(let n=0;n<113;n++)snow.push([rand()*W,rand()*H,.5+rand()*1.5,turn*rand()]);
 }else if(id==='office'){
   // Угольники и перекрытия сохраняют перспективу. За стеклом идут мелкие хлопья снега.
   for(let i=0;i<38;i++)snow.push([rand()*W,rand()*H,.6+rand(),turn*rand()]);
   for(let i=0;i<3;i++){
     const x=38+170*i,y=87-21*i;
     for(let k=0;k<9;k++)needles(x+k*18,y-2*k,x+k*18+21,y+6-2*k,9);
     chain(x,y,x+170,y-21,15,22);
   }
 }else{
   const right=id==='workshop',a=W,dx=-1,z=right?115:232;
   const count=right?9:17;
   for(let i=count;i>=0;i--){
     const x=a+dx*z*i/count;
     needles(x-dx*46,21,x+dx*18,9+rand()*15,11+rand()*5);
     needles(x-dx*21,19,x+dx*13,13+rand()*18,10+rand()*5);
   }
   chain(a,23,a+dx*z,17,10,count*2);
   ball=right?[707,25,60,21]:[601,27,64,28];
 }
 const flakes=id==='office'?new Path2D('M211 91L231 80L342 65L320 78ZM400 64L428 48L531 35L505 51Z'):null;
 return function winter(c,time){
   c.drawImage(t.canvas,0,0);
   for(const [x,y,sprite,ph]of bulbs){
     const u=.58+.34*Math.sin(time*1.6+ph);
     light(c,sprite,x,y,6+7*u,u);
   }
   if(snow.length){
     c.save();
     if(flakes)c.clip(flakes);
     for(const [x,y,r,p]of snow){
       const sx=flakes?210+x*.43:x;
       const sy=(y+time*(12+r*23))%(flakes?67:503);
       const dx=9*Math.sin(time*.7+p);
       c.globalAlpha=flakes?.9:.2+Math.min(sy/175,.33);
       ellipse(c,sx+dx,sy+(flakes?29:0),r*.85,r,'#e4f5ff');
     }
     c.restore();
   }
   if(!ball)return;
   const [x,y,l,r]=ball;
   c.save();c.translate(x,y);
   c.rotate(.064*Math.cos(time*2.08)+.013*Math.sin(time*2.83));
   line(c,0,0,0,l-r,'#ebc689',1);
   c.translate(0,l);c.fillStyle=metal(c,-5,0,10,0,true);c.fillRect(-5,-r-5,10,7);
   const lacquer=c.createRadialGradient(-r*.36,-r*.51,0,0,0,r);
   stops(lacquer,id==='locker'?['#ffefb3','#e9ae4b','#8b4926','#4e1b14','#d69e58']:['#effcff','#4d9bad','#095069','#081c39','#4c7f87']);
   ellipse(c,0,0,r,r,lacquer);
   ellipse(c,-r*.32,-r*.52,3.8,2,'#fffae7cd');
   for(let i=0;i<6;i++){
     line(c,0,0,0,11,'#ffecbbdf',1);line(c,0,8,-2,6,'#ffe3aae9',1);line(c,0,8,2,6,'#ffe3aae9',1);
     c.rotate(turn/6);
   }
   c.restore();
 };
}

// Привод у станка не движется. Вентилятор за решёткой на дальней стене независим от механизма.
function fan(c,t){
 c.save();c.translate(527,121);
 c.fillStyle='#131416';c.fillRect(-28,-28,56,56);
 for(const x of [-24,24])for(const y of [-24,24]){
   ellipse(c,x,y,2,2,'#84868d');line(c,x-1,y,x+1,y,'#2b2b2b',1);
 }
 ellipse(c,0,0,26,26,metal(c,-19,-19,38,38));ellipse(c,0,0,24,24,'#0e1114');
 c.save();c.rotate(t*1.54);
 for(let i=0;i<5;i++){
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-3,-8,-2,-24,7,-21);c.lineTo(15,-14);c.quadraticCurveTo(8,-15,2,0);
   c.fillStyle=stops(c.createLinearGradient(-3,0,15,0),['#263239','#acaa97','#433c35']);c.fill();
   c.rotate(turn/5);
 }
 c.restore();
 ellipse(c,0,0,7,7,metal(c,-6,-2,10,4));
 for(const r of [11,17,22])ring(c,0,0,r,'#161616',1.45);
 for(let i=0;i<4;i++){line(c,5,0,24,0,'#151616',2);c.rotate(turn/4);}
 c.restore();
}
// Полусферы анемометра поворачиваются вокруг вертикальной оси, боковые виды сжимаются в проекции.
function cups(c,t){
 const x=319,y=59;
 ellipse(c,x,89,6,2,'#182231ad');
 line(c,x,y,x,89,'#131e29',4);line(c,x-.9,y,x-.9,89,'#a4abb4',1);
 const parts=[];
 for(let k=0;k<3;k++){
   const a=t*2.08+k*turn/3;
   parts.push([Math.cos(a),Math.sin(a)]);
 }
 parts.sort((p,q)=>p[1]-q[1]);
 for(const [u,v]of parts){
   const px=x+u*28,py=y+v*8;
   line(c,x,y,px,py,'#081822',2.5);line(c,x,y-.8,px,py-.8,'#bdcad0',1.35);
   ellipse(c,px,py,6,5,metal(c,px,py-6,1,12));
   if(u>.02)ellipse(c,px-v*3.4,py+.5,5*u,4,'#101d2c');
 }
 ellipse(c,x,y,4,4,metal(c,x-4,y,8,0));
}
function beacon(c,t,warm){
 const a=t*1.82,u=Math.cos(a),v=Math.sin(a),x=148,y=186;
 const sx=x+u*138,sy=y+v*53;
 c.save();
 c.beginPath();c.moveTo(x,y);c.lineTo(sx-v*32,sy+u*18);c.lineTo(sx+v*32,sy-u*18);
 const beam=c.createLinearGradient(x,y,sx,sy);
 beam.addColorStop(0,'#ff970c69');beam.addColorStop(1,'#ff990000');c.fillStyle=beam;c.fill();
 light(c,warm,x+4*u,y,28,.76+.18*v);
 light(c,warm,sx,sy,45,.28,17);
 c.restore();
}
// Шнурок и бирка на гофрированной перчатке. Положение рассчитывается по изгибу шнурка.
function tag(c,t){
 const u=.15*Math.sin(t*1.74)+.05*Math.cos(t*2.19),x=695,y=224;
 c.save();c.translate(x,y);c.rotate(-.43+u);
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(4,-9,7,27);c.quadraticCurveTo(-8,34,0,0);
 c.strokeStyle='#301b11';c.lineWidth=2.8;c.stroke();c.strokeStyle='#f9cf81';c.lineWidth=1;c.stroke();
 c.translate(3,25);c.rotate(.19+u);
 c.save();c.translate(2,3);poly(c,[-11,6,0,-6,11,6,11,44,-11,44],'#20141185');c.restore();
 poly(c,[-11,6,0,-6,11,6,11,44,-11,44],metal(c,-11,-4,28,21,true));
 c.fillStyle='#3d2920';c.fillRect(-9,8,18,34);
 ring(c,0,2,2,'#402217',1.2);
 for(let i=0;i<4;i++)line(c,-5,14+i*6,5,14+i*6,'#c6945a',.9);
 c.restore();
}
export function enhance({area,stage,model,tray,image,id}){
 if(!window.IntersectionObserver||!window.Path2D||model.querySelector('.model-motion'))return;
 const sheet=tile(W,H);if(!sheet)return;
 const html=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const c=sheet,canvas=c.canvas;
 canvas.className='model-motion';canvas.setAttribute('aria-hidden','true');
 const pin=model.querySelector('.spot');
 model.insertBefore(canvas,pin);
 const lens=document.createElement('button');
 lens.type='button';lens.className='optic-switch';lens.textContent='Лупа';
 lens.dataset.do='lens';lens.setAttribute('aria-pressed','false');
 lens.title='Увеличить детали макета. Коснитесь предмета, переместите указатель или нажмите Shift и стрелки.';
 lens.setAttribute('aria-description','С включённой лупой удерживайте Shift и используйте стрелки. Escape выключает лупу.');
 lens.setAttribute('aria-label','Лупа для осмотра деталей');
 const note=tray.querySelector('span');tray.insertBefore(lens,note);
 const warm=glow(['#ffebc1f7','#ffc15b8f','#ff93252e','#ff8a0a0c','#ff8a0a00']);
 const cold=glow(['#eefffffe','#a8f3ff8a','#76cbff3b','#4ea9ff0e','#4ea9ff00']);
 const shapes=details(id),targets=focusMap[id];
 const speed=matchMedia('(pointer:coarse)').matches?1000/18:1000/24;
 const point=()=>Number(area.dataset.frame);
 let target=targets[point()],pos=target.slice(),sceneTime=0;
 let frame=0,previous=0,season=null,metalFrame=null,zoom=false,visible=false,away=false,disabled=false,dead=false;
 function onScreen(){return !dead&&!away&&!document.hidden&&visible&&!model.hidden&&!area.hidden&&model.isConnected;}
 function draw(){
   const i=point(),winter=html.dataset.winter==='yes';
   c.clearRect(0,0,W,H);
   if(winter&&!season)season=winterScene(id,warm,cold);
   if(!winter)season=null;
   const [x,y,m,n]=pos,t=sceneTime;
   // Общий источник освещения и отражение только на выбранной поверхности.
   anchors[id].forEach(([px,py],j)=>{
     const glow=.44+.16*Math.cos(t*1.7+j)+.11*Math.sin(t*.6+px);
     light(c,winter&&id==='locker'?cold:warm,px,py,29,glow,17);
   });
   const sweep=(id==='workshop'?195:125)*Math.sin(t*1.06);
   sheen(c,shapes[i],x+sweep,y,65,-42,.31,winter);
   if(id==='entry'){
     cups(c,t);
     const z=.5+.35*Math.sin(1.46*t);
     for(const [a,b] of [[395,282],[301,378],[541,322],[576,386]])light(c,warm,a,b,15,z*.6,44);
     light(c,warm,303,192,69,.23+.08*Math.sin(t),43);
   }else if(id==='office'){
     beacon(c,t,warm);
     light(c,warm,648,247,85,.27+.1*Math.sin(t),22);
     light(c,warm,375,398,78,.21+.08*Math.sin(t),16);
   }else if(id==='workshop'){
     fan(c,t);
     light(c,cold,438+20*Math.sin(t),209,34,.49,9);
     light(c,warm,362+53*Math.sin(t*.84),78,32,.48,6);
   }else if(id==='locker'){
     tag(c,t);
     sheen(c,shapes[1],325+155*Math.cos(t*.74),389,24,12,.43,true);
     light(c,cold,157+65*Math.sin(t*.89),159+26*Math.cos(t*.74),50,.37,21);
     const wave=Math.sin(t*.91);
     light(c,warm,418+72*wave,44+34*wave*wave,24,.46,9);
   }
   season?.(c,t);
   light(c,cold,x,y,98,.19);
   if(zoom){
     if(!metalFrame)metalFrame=loupe();
     glass(c,metalFrame,image,x,y,m,n);
   }
 }
 function paint(){
   try{draw();}catch{dispose();}
 }
 function tick(now){
   frame=0;
   if(!onScreen()||disabled)return;
   if(!previous||now-previous>=speed-1){
     const dt=previous?Math.min(.10,(now-previous)/1000):0;
     previous=now;sceneTime+=dt;
     const f=1-Math.exp(-dt*12.7);
     for(let i=0;i<4;i++)pos[i]+=(target[i]-pos[i])*f;
     paint();
   }
   if(!dead)frame=requestAnimationFrame(tick);
 }
 function sync(){
   cancelAnimationFrame(frame);frame=0;previous=0;
   disabled=html.classList.contains('lite')||html.dataset.still==='yes'||reduced.matches;
   if(!onScreen()||document.querySelector('dialog[open]'))return;
   if(disabled){pos=target.slice();paint();return;}
   frame=requestAnimationFrame(tick);
 }
 function aim(px,py){
   const x=clamp(px,42,W-42),y=clamp(py,42,H-42);
   // Не заслоняем увеличиваемый предмет, не перехватываем прокрутку по вертикали.
   const [, ,ax,ay]=targets[point()];
   const mx=ax<W/2?589:181,my=346;
   const shift=Math.hypot(ax-x,ay-y)<116;
   target=[x,y,shift?mx:ax,shift?my:ay];
   if(disabled){pos=target.slice();paint();}
 }
 function magnify(event){
   if(!zoom||event.target.closest('button')||!event.isPrimary)return;
   if(event.type==='pointerdown')event.stopPropagation();
   if(disabled&&event.type==='pointermove')return;
   if(event.pointerType==='touch'&&event.type==='pointermove'&&!event.buttons)return;
   const r=model.getBoundingClientRect();
   aim((event.clientX-r.left)*W/r.width,(event.clientY-r.top)*H/r.height);
 }
 function keys(event){
   if(!zoom)return;
   if(event.key==='Escape'){event.preventDefault();lens.click();return;}
   if(!event.shiftKey)return;
   const d={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowDown:[0,16],ArrowUp:[0,-16]}[event.key];
   if(!d)return;
   event.preventDefault();event.stopPropagation();
   aim(target[0]+d[0],target[1]+d[1]);
 }
 function moveToPoint(){
   target=targets[point()];
   sync();
 }
 lens.onclick=()=>{
   zoom=!zoom;
   lens.setAttribute('aria-pressed',String(zoom));
   model.dataset.lens=zoom?'on':'off';
   note.textContent=zoom?'Укажите деталь':'Выберите точку';
   moveToPoint();
 };
 const root=new MutationObserver(()=>{
   if(!model.isConnected){dispose();return;}
   if(model.hidden&&zoom){
     zoom=false;model.dataset.lens='off';
     lens.setAttribute('aria-pressed','false');target=targets[point()];
   }
   sync();
 });
 const spots=new MutationObserver(moveToPoint);
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();});
 function leave(event){
   if(!event.persisted){dispose();return;}
   away=true;sync();
 }
 function resume(){away=false;sync();}
 function dispose(){
   dead=true;cancelAnimationFrame(frame);
   root.disconnect();spots.disconnect();io.disconnect();
   window.removeEventListener('pagehide',leave);window.removeEventListener('pageshow',resume);
   reduced.removeEventListener?.('change',sync);
   document.removeEventListener('visibilitychange',sync);
   stage.removeEventListener('keydown',keys,true);
   model.removeEventListener('pointermove',magnify);model.removeEventListener('pointerdown',magnify);
   lens.remove();canvas.remove();delete model.dataset.lens;
   season=metalFrame=null;
 }
 root.observe(html,{attributes:true,attributeFilter:['class','data-still','data-winter']});
 root.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 root.observe(area,{attributes:true,attributeFilter:['hidden']});
 root.observe(model,{attributes:true,attributeFilter:['hidden']});
 root.observe(area.parentNode,{childList:true});
 spots.observe(area,{attributes:true,attributeFilter:['data-frame']});
 io.observe(model);
 window.addEventListener('pagehide',leave);window.addEventListener('pageshow',resume);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync);
 stage.addEventListener('keydown',keys,true);
 model.addEventListener('pointermove',magnify,{passive:true});model.addEventListener('pointerdown',magnify,{passive:true});
}
