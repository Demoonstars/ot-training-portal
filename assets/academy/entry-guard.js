import {random,texture} from './volume-kit.js?v=3';

// Смена на проходной. Координаты головы в миллиметрах, остальные размеры в метрах.
// Мягкие детали одного сустава используют общий материал и объединяются через batch.
export function guard(k){
 const {root,group,mesh,T,mat,lite,winter}=k;
 const pi=Math.PI,sides=[-1,1],rnd=random(431665);
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const wave=(a,b,t)=>smooth((t-a)/(b-a)),gauss=x=>Math.exp(-x*x);
 const cloth=mat(0xffffff,.017,.74,{vertexColors:true});
 if(!lite){
   const grain=random(347);
   const fabric=texture(128,128,c=>{
     c.fillStyle='#fffcfb';c.fillRect(0,0,128,128);
     for(let i=0;i<128;i++)for(let j=i%2;j<128;j+=2){
       c.fillStyle='rgba(67,49,39,'+(.03+grain()*.17)+')';c.fillRect(i,j,1,1);
     }
   });
   fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(3,2);
   cloth.map=fabric;cloth.bumpMap=fabric;cloth.bumpScale=.00023;
 }
 const navy=winter?0x233d55:0x355774,blue=winter?0x35546a:0x597c92;
 const dark=0x142536,black=0x101a24,teal=0x5bbbad,stone=0xb9c6c8;
 const hand=0xd39470,skin=0xc48261,hair=0x4a372e;
 function joint(parent,x=0,y=0,z=0){
   const o=group(parent,x,y,z);o.userData.dynamic=true;return o;
 }
 function piece(parent,g,color,x=0,y=0,z=0){
   const rgb=new T.Color(color),n=g.attributes.position.count;
   const cols=new T.BufferAttribute(new Float32Array(n*3),3);
   for(let i=0;i<n;i++)cols.setXYZ(i,rgb.r,rgb.g,rgb.b);
   g.setAttribute('color',cols);
   return mesh(parent,g,cloth,x,y,z);
 }
 function bead(o,c,x,y,z,w,h=w,d=w,r=8){
   const n=lite?Math.max(5,Math.round(r*.66)):r;
   const m=piece(o,new T.SphereGeometry(1,n,Math.max(4,Math.round(n*.61))),c,x,y,z);
   m.scale.set(w,h,d);return m;
 }
 function fac(o,c,x,y,z,w,h,d){
   return piece(o,new T.BoxGeometry(w,h,d),c,x,y,z);
 }
 function coin(o,c,x,y,z,r,h,n=lite?8:16){
   return piece(o,new T.CylinderGeometry(r,r,h,n),c,x,y,z);
 }
 function thread(o,c,pts,r,n=10){
   const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
   return piece(o,new T.TubeGeometry(path,lite?Math.ceil(n/2):n,r,lite?3:5),c);
 }
 // Кольца идут от макушки к основанию. Дополнительный сдвиг меняет посадку ткани.
 function form(o,c,rows,n=lite?9:18,power=1){
   const g=new T.PlaneGeometry(1,1,n,rows.length-1),p=g.attributes.position;
   const shape=v=>Math.sign(v)*Math.abs(v)**power;
   rows.forEach(([y,width,depth,z=0,x=0],j)=>{
     for(let i=0;i<=n;i++){
       const a=pi*(2*i/n-1);
       p.setXYZ(i+(n+1)*j,x+width*shape(Math.sin(a)),y,z+depth*shape(Math.cos(a)));
     }
   });
   g.computeVertexNormals();return piece(o,g,c);
 }
 const seat=group(root,-1.099,1.165,-1.15);
 bead(seat,0x44332f,0,-.035,0,.298,.065,.291,12);
 const back=group(seat,0,.251,-.217);back.rotation.x=-.092;
 bead(back,0x473431,0,0,0,.294,.329,.082,14);
 bead(back,0x61473e,0,.136,.01,.256,.192,.081,12);
 if(!lite)for(const d of sides){
   bead(back,0x342824,d*.232,.021,.01,.066,.274,.097,10);
   thread(back,0x94684c,[[d*.207,-.21,.074],[d*.238,.01,.1],[d*.198,.22,.077]],.002);
 }
 const chest=joint(root,-1.1,1.24,-1.149);
 form(chest,navy,[
   [.525,.077,.085,.047],[.505,.139,.118,.043],[.484,.202,.123,.039],
   [.436,.225,.132,.034],[.385,.219,.146,.039],[.327,.203,.151,.031],
   [.249,.201,.137,.025],[.219,.192,.139,.014],[.19,.205,.135,.009],
   [.157,.201,.145,-.004],[.091,.204,.149],[.032,.211,.144],[-.046,.201,.148],[-.07,0,0]
 ],lite?11:24,.83);
 for(const d of sides){
   bead(chest,dark,d*.107,-.008,.19,.102,.056,.222,10);
   const patch=group(chest,d*.104,.353,.176);
   patch.rotation.y=.27*d;
   fac(patch,blue,0,-.029,0,.136,.104,.018);
   fac(patch,dark,0,.019,.012,.14,.037,.012);
   fac(patch,teal,0,.031,.019,.14,.005,.002);
   if(!lite){
     fac(patch,navy,0,-.032,.01,.035,.086,.005);
     coin(patch,stone,0,.01,.02,.005,.003).rotation.x=pi/2;
     for(let i=0;i<9;i++)fac(patch,0x708999,(i-4)*.014,-.074,.01,.007,.001,.002);
     fac(chest,dark,d*.16,.51,.041,.096,.014,.096).rotation.z=-.23*d;
     fac(chest,teal,d*.177,.514,.041,.008,.003,.092).rotation.z=-.23*d;
     coin(chest,stone,d*.131,.525,.041,.007,.004);
   }
 }
 thread(chest,dark,[[0,.013,.149],[0,.184,.146],[0,.285,.178],[0,.367,.194],[0,.449,.163],[0,.503,.154]],.009,20);
 if(!lite){
   fac(chest,stone,.003,.411,.184,.01,.032,.006).rotation.x=-.3;
   thread(chest,stone,[[0,.013,.158],[0,.184,.155],[0,.285,.187],[0,.367,.203],[0,.44,.173]],.0014,18);
 }
 form(chest,skin,[[.723,.061,.071,.071],[.613,.067,.077,.062],[.59,.069,.077,.062],[.543,.076,.085,.054],[.49,.088,.09,.04]],lite?9:16);
 form(chest,dark,[[.565,.079,.083,.05],[.558,.102,.106,.049],[.504,.114,.134,.043],[.475,.151,.128,.045]],lite?12:24);
 form(chest,blue,[[.559,.102,.106,.049],[.552,.104,.108,.049]],lite?12:24);
 const badge=group(chest,.103,.414,.17);badge.rotation.set(-.247,.233,.035);
 fac(badge,black,0,0,.002,.131,.039,.005);
 const plate=texture(lite?128:256,64,(ctx,w,h)=>{
   ctx.fillStyle='#192837';ctx.fillRect(0,0,w,h);ctx.fillStyle='#fff4c4';
   ctx.font='bold 44px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText('ОХРАНА',w*.5,h*.54,w*.946);
 });
 mesh(badge,new T.PlaneGeometry(.126,.036),mat(0xffffff,.05,.8,{map:plate}),0,0,.005);
 // Тангента рации и шнур, уходящий под ворот.
 const radio=group(chest,-.128,.391,.174);radio.rotation.set(-.197,-.326,.119);
 fac(radio,black,0,0,.014,.078,.099,.037);
 for(let i=0;i<(lite?3:6);i++)fac(radio,0x495663,0,.028-i*.008,.034,.057,.003,.004);
 fac(radio,0x87f6b6,.023,.042,.034,.011,.005,.005);
 if(!lite){
   thread(chest,black,[[-.133,.347,.207],[-.124,.303,.203],[-.179,.325,.174],[-.187,.476,.135],[-.121,.502,.098],[-.113,.51,-.034]],.005,20);
   fac(radio,0x777e81,0,-.033,.034,.043,.008,.003);
   coin(radio,black,-.023,.053,.015,.008,.016,8);
 }
 const head=joint(chest,0,.65,.07);
 head.scale.setScalar(.001);
 // Профиль лица. Передняя дуга уплотнена у крыльев носа, глубина затылка
 // задаётся независимо. Опорная точка поворота находится под ушами.
 const skull=[
  [195,5,0,-40],[181,59,48,-91],[154,77,77,-111],[128,82,91,-112],
  [99,84,94,-110],[84,84,95,-108],[70,85,92,-104],[58,85,92,-99],
  [44,86,96,-88],[28,83,98,-77],[10,79,98,-62],[-9,76,99,-47],
  [-21,71,97,-33],[-36,64,96,-9],[-46,54,94,12],[-53,41,98,35],[-60,28,95,52],[-65,3,78,73]
 ];
 function contour(y){
   let i=0;while(i<skull.length-2&&skull[i+1][0]>y)i++;
   const a=skull[i],b=skull[i+1],u=clamp((a[0]-y)/(a[0]-b[0]));
   return [1,2,3].map(j=>a[j]+(b[j]-a[j])*u);
 }
 function relief(y,x){
   const f=Math.abs(x);
   return 5*gauss((y-86)/8)*gauss((f-31)/22)-6*gauss((y-68)/11)*gauss((f-33)/18)
     +5*gauss((y-44)/17)*gauss((f-46)/17)+gauss(f/12)*(18*gauss((y-39)/27)+10*gauss((y-29)/11))
     +9*gauss((y-26)/7)*gauss((f-12)/6)-3*gauss((y-19)/3)*gauss((f-10)/3)
     -3*gauss((f-18-.39*(21-y))/3)*gauss((y-9)/17)
     +4*gauss((y+3)/5)*gauss(f/24)+6*gauss((y+11)/5)*gauss(f/19)-2*gauss((y+21)/5)*gauss(f/19);
 }
 function front(x,y){
   const [r,a,b]=contour(y),z=Math.sqrt(Math.max(0,1-(x/r)**2));
   return .5*(a+b)+.5*(a-b)*z+relief(y,x)*z;
 }
 const col=lite?28:54,lines=lite?21:44,faceShape=new T.PlaneGeometry(1,1,col,lines);
 for(let j=0;j<=lines;j++){
   const v=j/lines,y=v<.18?195-103*v/.18:92-157*(v-.18)/.82;
   const [r,fore,rear]=contour(y);
   for(let i=0;i<=col;i++){
     const a=2*i/col-1,phi=pi*(.48*a+.52*a**3),x=r*Math.sin(phi),w=Math.cos(phi);
     const z=.5*(fore+rear)+.5*(fore-rear)*w+Math.max(0,w)*relief(y,x),idx=i+(col+1)*j;
     faceShape.attributes.position.setXYZ(idx,x,y,z);
     faceShape.attributes.uv.setXY(idx,.5+x/180,(y+65)/260);
   }
 }
 faceShape.computeVertexNormals();
 const complexion=texture(lite?144:360,lite?208:520,(c,w,h)=>{
   c.scale(w/180,h/260);c.translate(90,195);c.scale(1,-1);
   c.fillStyle='#d99a78';c.fillRect(-90,-65,180,260);
   const shade=(x,y,rx,ry,col,alpha=1)=>{
     c.save();c.translate(x,y);c.scale(rx,ry);
     const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col+'00');
     c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
   };
   const line=(x,y,u,v,col,size)=>{
     c.lineWidth=size;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
   };
   shade(0,119,128,56,'#5e3c33',.79);shade(0,54,49,41,'#f2ba95',.76);
   shade(0,-29,72,48,'#594e4d',.79);shade(0,-7,31,9,'#7e302b',.92);shade(0,-10,23,4,'#e18a72',.88);
   shade(0,24,17,10,'#9b4e3a');shade(0,31,12,10,'#efb08c');
   for(const s of sides){
     shade(s*34,70,34,19,'#67352b',.75);shade(s*34,58,27,6,'#7e443a',.61);
     shade(s*52,37,27,19,'#bf5b49',.45);shade(s*45,47,24,8,'#ebab8a',.54);
     shade(s*10,20,6,3,'#4e231b');shade(s*18,27,6,10,'#9f503a');
     shade(s*56,-5,32,55,'#463c39',.86);shade(s*74,12,13,48,'#4b443d',.79);
     shade(s*37,82,31,7,'#633827');
     for(let i=0;i<4;i++)line(s*54,68+i,s*68,64+i*4,'#71382644',.83);
     for(let i=0;i<124;i++){
       const u=rnd(),x=s*(11+u*46),y=82+5*Math.sin(pi*u)-4*u+6*(rnd()-.5);
       line(x,y,x+s*4,y+3-u*7,i%8?'#41291cbd':'#c4987799',.8);
     }
     for(let i=0;i<1200;i++){
       const x=82*rnd(),y=-61+rnd()*107;
       if(y>Math.max(-17+.003*x*x,1.22*(x-49))||x>77)continue;
       line(s*x,y,s*(x-.85),y-2.8,rnd()<.84?'#47302766':'#e9caad50',.72);
     }
   }
   for(let i=0;i<(lite?800:8500);i++){
     c.fillStyle=i%2?'#ffebc735':'#732b1c21';c.fillRect(rnd()*180-90,rnd()*193-65,.63,.54);
   }
 });
 mesh(head,faceShape,mat(0xffffff,0,.79,{map:complexion}));
 const eyeTile=texture(128,64,c=>{
   c.fillStyle='#dfcec1';c.fillRect(0,0,128,64);
   const iris=c.createRadialGradient(64,32,8,64,32,24);
   for(const [u,color] of [[0,'#1b201d'],[.11,'#976c44'],[.55,'#6d7563'],[1,'#122522']])iris.addColorStop(u,color);
   for(const [x,y,r,color] of [[64,32,25,iris],[64,32,11,'#141913'],[57,42,4.2,'#fffae4'],[65,43,2,'#fffffc']]){
     c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();
   }
   const g=c.createLinearGradient(0,0,0,64);g.addColorStop(0,'#48271fc5');g.addColorStop(.63,'#ab685900');
   c.fillStyle=g;c.fillRect(0,0,128,64);
 });
 const cornea=mat(0xffffff,0,.27,{map:eyeTile});
 const eyes=[];
 for(const s of sides){
   const ear=group(head,82*s,43,-5);ear.rotation.z=-s*.18;
   bead(ear,skin,2*s,1,1,13,31,16,10);bead(ear,0x924939,10*s,2,8,6,20,9);
   if(!lite)thread(ear,0xde9572,[[5*s,-12,14],[14*s,4,11],[11*s,19,6],[9*s,20,-7]],2.6);
   // Волосы на висках, короткая седина и кромка бакенбардов.
   bead(head,hair,s*73,88,-14,14,58,51,13);
   bead(head,0x574339,s*79,82,24,7,47,15,12);
   bead(head,hair,s*77,57,-38,7,39,23,11);
   if(!lite)for(let i=0;i<34;i++){
     const a=i/34*2.5,y=54+rnd()*31;
     thread(head,i%3?0x635043:0x998575,[[s*(81+7*Math.sin(a)),y+31,46*Math.cos(a)-6],
       [s*(82+5*Math.sin(a)),y+9,45*Math.cos(a)-9],[s*(81+3*Math.sin(a)),y,42*Math.cos(a)-12]],.79,4);
   }
   const tear=group(head,s*33,67,0);
   const eye=joint(tear);
   const steps=lite?6:14,eyeball=new T.PlaneGeometry(1,1,steps,4);
   const rim=[],lower=[],fold=[];
   for(let i=0;i<=steps;i++){
     const u=2*i/steps-1,x=14.85*u,arch=1-u*u;
     for(let j=0;j<=4;j++){
       const y=(4.9-2.13*j)*arch+.95*u,z=front(s*(33+x),67+y)+.7+arch*(3.4-(2-j)**2*.41);
       const m=i+j*(steps+1);
       eyeball.attributes.position.setXYZ(m,s*x,y,z);
       eyeball.attributes.uv.setXY(m,.5+s*x/40,.5+y/18);
       if(j===0&&i%2===0){
         rim.push([s*x,y,z]);
         const b=y+1.75+1.57*arch;
         fold.push([s*x,b,front(s*(33+x),67+b)+.54]);
       }
       if(j===4&&i%2===0)lower.push([s*x,y-.28,z]);
     }
   }
   if(s<0){
     const idx=eyeball.index;
     for(let i=0;i<idx.count;i+=3){const v=idx.getX(i);idx.setX(i,idx.getX(i+1));idx.setX(i+1,v);}
   }
   eyeball.computeVertexNormals();
   mesh(eye,eyeball,cornea);
   thread(eye,0x613226,rim,.83,10);
   thread(eye,0xc17f62,lower,.74,12);
   if(!lite)thread(tear,0x975339,fold,.53,12);
   eyes.push(eye);
   bead(head,0x632e25,s*10,20.3,front(s*10,20)+.23,3.8,1.54,1.6);
 }
 const lip=[];
 for(let i=-5;i<=5;i++){
   const x=4.8*i,y=-7+1.5*gauss(i/1.1)-1.4*gauss((Math.abs(i)-3)/1.6);
   lip.push([x,y,front(x,y)+.41]);
 }
 thread(head,0x70342e,lip,.86,13);
 // Подстриженные волосы на затылке перекрывают затылочную часть проекции лица.
 bead(head,hair,0,91,-58,81,91,60,20);
 bead(head,hair,0,55,-55,74,60,54,15);
 if(!lite)for(const d of sides)for(let i=0;i<25;i++){
   const angle=-.04+i*.059,y=3+rnd()*18;
   const xx=Math.cos(angle)*d,zz=Math.sin(angle);
   thread(head,i%4?0x584437:0x726053,[[78*xx,y+37,-42-zz*70],[73*xx,y+14,-43-zz*65],[64*xx,y,-38-zz*53]],.61,4);
 }
 // Форменная кепка из шести клиньев, кант, окантовка козырька и вышитый щит.
 const hat=group(head,0,109,-6);
 form(hat,navy,[[105,0,0,-9],[98,45,51,-13],[81,79,88,-12],[59,90,110,-5],[36,92,117],[6,91,116],[1,88,111]],lite?14:32);
 form(hat,dark,[[16,92,117],[0,92,116],[-3,88,106]],lite?14:32);
 coin(hat,dark,0,105,-9,8,6);
 const brim=(x,f)=>[x*89,12-x*x*16-14*f,62+48*(1-x*x)+f*(21+39*(1-x*x))];
 const n=lite?8:20;
 const visor=new T.PlaneGeometry(1,1,n,3);
 for(let j=0;j<=3;j++)for(let i=0;i<=n;i++){
   visor.attributes.position.setXYZ(i+j*(n+1),...brim(i*2/n-1,j/3));
 }
 visor.computeVertexNormals();piece(hat,visor,dark);
 const underside=visor.clone();
 for(let i=0;i<underside.index.count;i+=3){
   const v=underside.index.getX(i);underside.index.setX(i,underside.index.getX(i+1));underside.index.setX(i+1,v);
 }
 underside.computeVertexNormals();piece(hat,underside,black,0,-1.34,0);
 thread(hat,navy,Array.from({length:11},(_,i)=>brim(i/5-1,1)),2.8,20);
 if(!lite){
   thread(hat,0x6daaa5,Array.from({length:11},(_,i)=>brim(i/5-1,.957)),1.28,23);
   for(let i=0;i<6;i++){
     const a=i*pi/3;
     thread(hat,blue,[[0,105,-9],[46*Math.sin(a),98,52*Math.cos(a)-13],[80*Math.sin(a),81,89*Math.cos(a)-12],[91*Math.sin(a),59,111*Math.cos(a)-5],[92*Math.sin(a),16,117*Math.cos(a)]],1.2,12);
   }
 }
 const shield=group(hat,0,51,114);shield.rotation.x=-.192;
 bead(shield,0xf2bc62,0,0,0,16,19,3,10);
 bead(shield,dark,0,0,2,13,16,2,10);
 thread(shield,teal,[[-7,1,4],[0,-6,5],[8,7,4]],2.2,5);

 // Пульт стоит на краю письменного стола за папками.
 const desk=group(root,-.783,1.289,-.603);
 // Выдвижная полка под правой рукой и небольшой трекбол. Вторая кисть лежит
 // на папке и приподнимается перед движением к кнопке.
 fac(root,0x765034,-1.247,1.264,-.777,.934,.052,.245);
 fac(root,dark,-1.416,1.293,-.752,.181,.009,.221);
 const mouse=group(root,-1.424,1.304,-.735);
 mouse.rotation.y=-.277;
 bead(mouse,black,0,.006,0,.052,.031,.083,12);
 bead(mouse,blue,0,.012,0,.049,.028,.074,12);
 thread(mouse,teal,[[-.044,.011,.036],[0,.008,.075],[.044,.011,.031]],.0015);
 if(!lite)bead(mouse,stone,0,.037,.026,.004,.005,.014,7);
 fac(desk,black,0,.074,0,.16,.148,.104);
 fac(desk,blue,0,.146,.002,.148,.012,.097);
 coin(desk,black,0,.154,0,.036,.007);
 const key=joint(desk,0,.164,0);coin(key,teal,0,0,0,.028,.021);
 if(!lite)for(const d of sides)for(const u of sides)coin(desk,stone,.061*d,.153,.033*u,.003,.003,6);

 // Плечо и предплечье соединены аналитической цепочкой из двух звеньев.
 // Кончики пальцев, костяшки и запястье остаются в собственной системе кисти.
 const V=(...xyz)=>new T.Vector3(...xyz),scratch=V(),down=V(0,-1,0);
 function arm(s){
   const upper=joint(root),forearm=joint(root),palm=joint(root);
   form(upper,navy,[
     [.061,0,0],[.054,.029,.036],[.034,.058,.069],[.018,.072,.077],[-.008,.079,.081],[-.046,.082,.088],
     [-.101,.079,.084],[-.144,.079,.077],[-.158,.074,.073,.003],[-.172,.076,.074],[-.189,.068,.071],[-.208,.073,.074,.004],[-.228,.062,.07,.009],
     [-.251,.071,.07],[-.285,.058,.065],[-.312,.032,.031],[-.324,0,0]
   ],lite?8:16);
   form(upper,blue,[[-.067,.084,.089],[-.079,.083,.088]],lite?8:16);
   const sleeve=group(upper,.076*s,-.133,0);sleeve.rotation.y=s*pi/2;
   bead(sleeve,black,0,0,0,.048,.052,.006,10);
   bead(sleeve,0xe3b564,0,0,.002,.039,.043,.005,10);
   bead(sleeve,dark,0,0,.005,.033,.036,.004,10);
   if(!lite)thread(sleeve,teal,[[-.017,.008,.01],[-.001,-.012,.011],[.018,.017,.01]],.004,6);
   form(forearm,navy,[
     [.051,0,0],[.033,.046,.048],[0,.061,.064],[-.05,.069,.074],[-.119,.061,.064],
     [-.15,.064,.061],[-.168,.057,.055],[-.187,.058,.054],[-.214,.051,.056],
     [-.238,.057,.054],[-.251,.045,.045],[-.262,.04,.038],[-.268,0,0]
   ],lite?8:16);
   form(forearm,dark,[[-.24,.052,.053],[-.251,.055,.054],[-.276,.045,.044],[-.278,0,0]],lite?8:16);
   form(forearm,blue,[[-.252,.056,.055],[-.258,.054,.053]],lite?8:16);
   const heel=form(palm,hand,[
     [.105,0,0],[.098,.039,.013,.001],[.092,.044,.016,.001],[.079,.047,.018],
     [.043,.045,.02],[.025,.039,.021],[.005,.035,.022],[-.038,.033,.021],[-.04,0,0]
   ],lite?8:18,.74);
   heel.rotation.x=pi*.5;
   if(s>0){
     coin(forearm,black,0,-.26,0,.056,.025,16);
     if(!lite){
       coin(forearm,stone,0,-.26,-.054,.022,.009,14).rotation.x=.5*pi;
       coin(forearm,dark,0,-.26,-.06,.02,.004,14).rotation.x=.5*pi;
       fac(forearm,teal,0,-.255,-.063,.002,.013,.001);
       fac(forearm,stone,-.006,-.26,-.063,.011,.002,.001);
     }
   }
   const thumb=group(palm,-s*.032,0,.036);
   thumb.rotation.y=-s*.69;thumb.rotation.x=.19;
   bead(thumb,hand,0,-.006,.019,.019,.017,.036);
   bead(thumb,hand,s*.004,-.009,.058,.012,.013,.024).rotation.y=s*.272;
   const curl=s>0?joint(palm,0,0,.093):palm;
   for(let j=0;j<4;j++){
     const x=s*(-.0294+.0196*j),length=[.08,.087,.081,.066][j];
     const d=group(s>0&&j>0?curl:palm,x,.002,s>0&&j>0?-.003:.09);
     d.rotation.y=s*(j-1.42)*.084;d.rotation.x=.066+j*.049;
     const rings=lite?[
       [1,.001,.001,.005],[.936,.008,.008,.005],[.52,.01,.01,.001],
       [.23,.0104,.01],[0,.01,.009],[-.12,0,0]
     ]:[
       [1,0,0,.005],[.981,.005,.005,.005],[.936,.008,.008,.005],[.829,.0091,.0088,.004],
       [.76,.009,.009,.003],[.712,.0088,.0085,.002],[.59,.0091,.0093,.001],
       [.48,.0095,.01,.001],[.436,.0098,.0108,0],[.42,.0098,.0103,0],
       [.367,.0097,.0107,0],[.248,.01,.0106,0],[.178,.0101,.011,0],[.05,.011,.012,0],
       [-.086,.011,.012,0],[-.18,.009,.011,0],[-.19,0,0,0]
     ];
     const columns=lite?7:12;
     const finger=form(d,hand,rings.map(([q,w,r,z])=>[q*length,w,r,z||0]),columns);
     finger.rotation.x=pi*.5;
     if(!lite){
       const rgb=finger.geometry.attributes.color;
       for(let q=0;q<rgb.count;q++){
         const row=Math.floor(q/(columns+1));
         const tone=row===5||row===9?.84:row===1?.93:1;
         rgb.setXYZ(q,rgb.getX(q)*tone,rgb.getY(q)*tone,rgb.getZ(q)*tone);
       }
       bead(palm,hand,x,.007,.084,.011,.009,.016,9);
       bead(d,0xe5a886,0,.0058,length*.851,.0064,.00132,.0074,11).rotation.x=.177;
     }
   }
   const sh=V(),el=V(),wrist=palm.position;
   const h=V(),bend=V(),normal=V();
   const vector=(obj,from,to,len)=>{
     obj.position.copy(from);
     h.subVectors(to,from);
     obj.scale.y=h.length()/len;
     obj.quaternion.setFromUnitVectors(down,h.normalize());
   };
   const offset=V(-.038,-.0095,.163);
   return (press,cta,salute,t)=>{
     sh.set(s*.199,.447,.027).applyMatrix4(chest.matrix);
     if(s>0){
       // В момент подтверждения кончик указательного пальца касается клавиши.
       palm.rotation.set(.066+press*.36-salute*1.53,.125*(1-press)+salute*1.51,-.08*(1-press)+press*.085-salute*.16,'YXZ');
       curl.rotation.x=.063-.289*press-.087*salute;
       const contact=scratch.copy(offset).applyQuaternion(palm.quaternion);
       wrist.set(-.971+.016*cta,1.467+.011*cta,-.796);
       const y=1.497-.029*wave(9.97,10.169,t)-.011*wave(10.169,10.3,t)+.011*wave(10.43,10.523,t)+.029*wave(10.523,10.65,t);
       wrist.x+=(-.783-contact.x-wrist.x)*press;
       wrist.y+=(y-contact.y-wrist.y)*press+.054*Math.sin(pi*press);
       wrist.z+=(-.603-contact.z-wrist.z)*press;
       wrist.x+=(-.668-wrist.x)*salute;
       wrist.y+=(1.841+.017*Math.sin(t*5.5)-wrist.y)*salute;
       wrist.z+=(-1.352-.033*Math.sin(t*4.2)-wrist.z)*salute;
     }else{
       palm.rotation.set(.172+.009*Math.sin(8*t),-.277,.046,'YXZ');
       wrist.set(-1.403+.003*cta,1.373+.001*Math.sin(5.3*t),-.823);
     }
     h.subVectors(wrist,sh);
     const d=h.length();h.normalize();
     normal.set(s*.473,-1,-.732);
     bend.copy(normal).addScaledVector(h,-normal.dot(h)).normalize();
     const along=(d*d+.302**2-.28**2)/(2*d);
     el.copy(sh).addScaledVector(h,along).addScaledVector(bend,Math.sqrt(Math.max(.002,.302**2-along**2)));
     vector(upper,sh,el,.287);vector(forearm,el,wrist,.277);
   };
 }
 const left=arm(1),right=arm(-1);
 const blinks=[1.11,4.339,7.041,9.76,12.58,16.58];
 // Смена направления начинается со взгляда, плечи поворачиваются с запаздыванием.
 return t=>{
   const at=(a,b)=>wave(a,b,t),hold=(a,b,c,d)=>at(a,b)-at(c,d);
   const staff=hold(.985,2.95,6.51,7.93);
   const check=hold(3.43,4.39,4.94,5.55);
   const nod=hold(5.33,5.67,5.69,6.13)+.67*hold(11.62,11.91,11.96,12.34);
   const car=hold(6.57,8.52,15.77,17.74);
   const approach=hold(7.56,8.92,13.82,16.3);
   const button=hold(9.43,10.05,10.53,11.14),press=hold(9.26,9.97,10.65,11.24);
   const salute=hold(11.19,12,12.54,13.43);
   const bodyYaw=-.164-.2*hold(1.37,3.68,6.43,8.04)+.632*hold(6.97,8.86,15.48,17.93);
   const breath=Math.sin(1.51*t+.28)+.15*Math.sin(3.04*t+.51);
   chest.position.y=1.24+.0027*breath;
   chest.scale.y=1+.0035*breath;
   chest.rotation.set(.039+.013*Math.sin(1.21*t)+.042*check+.054*button,bodyYaw,.023*staff-.029*car,'YXZ');
   chest.updateMatrix();
   const heading=-.674-.354*staff-.144*check+1.79*car+.537*approach-.8*button;
   head.rotation.set(.219-.18*staff+.24*check+.187*nod-.128*car+.342*button+.018*Math.sin(t*2.7),
     heading-bodyYaw+.021*Math.sin(t*2.11),-.019+.043*staff-.046*car+.01*Math.sin(1.46*t),'YXZ');
   let blink=0;
   for(const a of blinks)blink+=hold(a-.076,a,a+.01,a+.153);
   for(const e of eyes)e.scale.y=1-.973*blink-.083*(1-blink)*nod;
   eyeTile.offset.x=.031*staff-.055*approach+.077*button+.011*Math.sin(t*2.08);
   eyeTile.offset.y=-.018+.046*check+.074*button-.022*nod;
   key.position.y=.164-.011*hold(10.169,10.3,10.43,10.523);
   left(press,car,salute,t);right(press,car,salute,t);
 };
}
