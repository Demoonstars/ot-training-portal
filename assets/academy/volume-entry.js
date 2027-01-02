import {horizon} from './entry-sky.js?v=1';
import {grove} from './entry-grove.js?v=1';
import {paving,landscape} from './entry-yard.js?v=2';
import {post as postHouse} from './entry-post.js?v=4';
import {relay} from './entry-relay.js?v=1';
import {instruments} from './entry-instruments.js?v=1';
import {texture,random} from './volume-kit.js?v=3';
export function build(k){
 const {root,box,ball,mat,mesh,cyl,group,tube,lamp,shadow,label,T,winter,lite,animate}=k;
 const rng=random(129),steel=mat(0xb3c3cf,.81,.29),iron=mat(0x243647,.72,.41),light=mat(0x8c979e,.51,.5);
 const zinc=mat(0x8795a5,.78,.26),gold=mat(0xfbbc23,.42,.3),white=mat(0xf9f6e8,.06,.65),red=mat(0xbe291d,.12,.48);
 const paint=mat(0x415767,.53,.42),panel=mat(0x132d30,.21,.33);
 const glow=mat(0xffe6a2,.1,.4,{emissive:0xffae41,emissiveIntensity:2});
 const rubber=mat(0x101a22,.01,.84);
 const brushed=texture(lite?96:256,lite?128:384,(c,w,h)=>{
   const a=c.createImageData(w,h);
   for(let j=0;j<h;j++){
     const v=216+33*rng();
     for(let i=0;i<w;i++){
       const off=4*(i+j*w),n=v+15*(rng()-.5)+7*Math.cos(i*.079+j*.024);
       a.data[off]=n;a.data[off+1]=n;a.data[off+2]=n;a.data[off+3]=255;
     }
   }
   c.putImageData(a,0,0);
   for(let j=0;j<90;j++){c.fillStyle=j%3?'#3b41441c':'#ffffff81';c.fillRect(rng()*w,rng()*h,8+rng()*79,rng()*.92);}
 });
 brushed.wrapS=brushed.wrapT=T.RepeatWrapping;
 Object.assign(steel,{map:brushed,metalness:.76,roughness:.245});
 Object.assign(zinc,{map:brushed,roughness:.36});
 Object.assign(light,{map:brushed,roughness:.52});
 if(!lite){steel.roughnessMap=brushed;steel.bumpMap=brushed;steel.bumpScale=.0008;}
 const grainRubber=texture(96,96,c=>{
   c.fillStyle='#ccc';c.fillRect(0,0,96,96);
   for(let i=0;i<1800;i++){c.fillStyle=i%2?'#555':'#eee';c.fillRect(rng()*96,rng()*96,1,1);}
 });
 if(!lite){rubber.bumpMap=grainRubber;rubber.bumpScale=.002;}
 const mist=texture(lite?128:384,lite?96:256,(c,w,h)=>{
   c.fillStyle='#b9def0';c.fillRect(0,0,w,h);
   const reflection=c.createLinearGradient(0,h,0,0);
   reflection.addColorStop(0,'#2d4d69ad');reflection.addColorStop(.4,'#39698e70');
   reflection.addColorStop(.43,'#efffff3d');reflection.addColorStop(1,'#daeeff4a');
   c.fillStyle=reflection;c.fillRect(0,0,w,h);
   for(let i=0;i<34;i++){
     c.fillStyle='#182c422b';const y=h*(.41+rng()*.16);c.fillRect(w*i/34,y,w/34,h*.6-y);
   }
   if(winter){
     for(let i=0;i<w*4;i++){
       const x=rng()*w,L=h*(.018+rng()*.18)*(.6+.32*Math.cos(x*.12)+.08*Math.sin(x*.31));
       c.strokeStyle='rgba(240,249,255,'+(.34+rng()*.43)+')';c.lineWidth=.85;
       c.beginPath();c.moveTo(x,h);c.lineTo(x-L*.28,h-L);c.moveTo(x,.4);c.lineTo(x+2,L*.28);c.stroke();
       if(!lite)for(let j=1;j<=6;j++){
         const a=j*.14,xx=x-L*.28*a,yy=h-L*a;
         c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+L*(1-a)*.10,yy-L*.12);c.stroke();
       }
     }
   }
   c.fillStyle='#f9ffffbc';c.fillRect(0,0,w,3);c.fillRect(0,0,2,h);c.fillRect(w-3,0,3,h);
 });
 const glass=new T.MeshPhysicalMaterial({color:0xc9f0ff,map:mist,roughness:.125,metalness:.24,clearcoat:lite?0:1,clearcoatRoughness:.071,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide});
 const lens=mat(0x0b2541,.68,.069,{emissive:0x001530});
 const orange=mat(0xd18623,.55,.3);
 function grain(w,h,color,bump,spread){
   const map=texture(w,h,(c,w,h)=>{
     const img=c.createImageData(w,h);
     for(let j=0;j<h;j++)for(let i=0;i<w;i++){
       const t=4*(j*w+i),l=230-(rng()-.14)*spread;
       img.data[t]=img.data[t+1]=img.data[t+2]=l;img.data[t+3]=255;
     }
     c.putImageData(img,0,0);
   });
   return mat(color,.04,.83,{map,bumpMap:map,bumpScale:bump});
 }
 const snow=grain(160,160,0xf3faff,.006,24);

 const flatWasher=lite?new T.CircleGeometry(1,10):null;
 function rivet(host,x,y,z,r=.026){
   const b=group(host,x,y,z);
   const disk=(m,r,d,h,n)=>{cyl(b,m,0,0,d,r,h,r,n).rotation.x=Math.PI/2;};
   if(lite)mesh(b,flatWasher,iron,0,0,.004).scale.setScalar(r*1.29);
   else disk(iron,r*1.29,.001,.006,12);
   disk(steel,r,.007,.012,6);
   if(!lite){disk(rubber,r*.39,.014,.003,6);disk(zinc,r*.27,.015,.001,6);}
   return b;
 }
 function bolt(x,y,z){rivet(root,x,y,z);}
 const finishes={steel,iron,light,zinc,gold,white,red,paint,panel,glow,rubber,snow,glass,lens,orange,rivet,brushed};
 paving(k,finishes);
 // Тени под подошвами и ореолы от тёплых фонарей на брусчатке.
 shadow(root,-1.37,.117,-1.12,3.8,4.35,.86);
 for(const x of [-4.834,-3.813,-2.792])shadow(root,x,.117,.066,.74,1.43,.95);
 for(const x of [-.336,2.939])for(const z of [.68,2.927]){
   const m=new T.MeshBasicMaterial({map:k.dot,color:0xff9f40,transparent:true,opacity:.256,blending:T.AdditiveBlending,depthWrite:false});
   mesh(root,new T.PlaneGeometry(1.27,1.42),m,x,x<0?.12:.153,z).rotation.x=-Math.PI*.5;
 }
 // Корпус КПП, вентилируемая облицовка, приёмное окно и стол дежурного.
 const x0=-1.38,z0=-1.24;
 // Стол, органы управления и оператор смещаются как единая система.
 const station=group(root,0,-.185,0);
 // У пола верхняя грань на пороге двери. Стенки занимают только периметр.
 box(root,iron,x0,.139,z0,2.38,.04,2.66);
 const tiles=texture(128,128,(c,w,h)=>{
   const gen=random(682),pixels=c.createImageData(w,h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const n=4*(i+j*w),v=93+gen()*17-(i===0||j===0?45:i===1||j===1?-17:0);
     pixels.data.set([v-12,v,v+7,255],n);
   }
   c.putImageData(pixels,0,0);
 });
 tiles.wrapS=tiles.wrapT=T.RepeatWrapping;tiles.repeat.set(5,6);
 mesh(root,new T.PlaneGeometry(2.31,2.57),mat(0xffffff,.07,.63,{map:tiles}),x0,.16,z0).rotation.x=-Math.PI/2;
 for(const d of [-1,1]){
   for(const front of [true,false]){
     const wall=group(root,x0+(front?0:1.142*d),0,z0+(front?1.27*d:0));
     wall.rotation.y=front?(d===1?Math.PI:0):-d*Math.PI/2;
     const length=front?2.36:2.45;
     box(wall,paint,0,.665,0,length,1.01,.094);
     box(wall,iron,0,.21,.057,length,.101,.023);
     box(wall,steel,0,.264,.063,length,.011,.014);
     box(wall,light,0,1.15,.048,length,.023,.067);
   }
 }
 // Внутренний откос и ручка на той же оси, что и наружная дверь.
 box(root,iron,-.884,1.22,-2.405,.971,2.122,.05);
 box(root,paint,-.884,1.213,-2.371,.886,2.076,.023);
 box(root,rubber,-.884,1.672,-2.355,.632,.706,.021);
 box(root,light,-.884,1.672,-2.342,.578,.664,.009);
 box(root,steel,-1.233,1.16,-2.32,.048,.172,.051);
 box(root,zinc,-1.161,1.18,-2.283,.188,.021,.027,.007);
 for(const s of [-1,1]){
   for(let j=0;j<3;j++){
     box(root,light,x0+(j-1)*.79,.638,z0+1.342*s,.771,.98,.038,.012);
     box(root,light,x0+1.202*s,.638,z0+(j-1)*.88,.045,.984,.865,.012);
   }
   for(const x of [-2.49,-.27]){
     box(root,iron,x,1.88,z0+s*1.268,.123,1.64,.15,.014);
     bolt(x,2.47,z0+1.35);
   }
   mesh(root,new T.PlaneGeometry(2.13,1.31),glass,x0,1.89,z0+s*1.238);
   for(const y of [1.255,2.488]){
     box(root,rubber,x0,y,z0+s*1.257,2.157,.034,.063);
     box(root,rubber,x0+s*1.132,y,z0,.056,.034,2.4);
   }
   for(const x of [-2.42,-.34]){
     box(root,rubber,x,1.872,z0+s*1.249,.026,1.26,.051);
     for(const y of [.23,1.03])rivet(root,x,y,z0+s*1.363,.022).rotation.y=s<0?Math.PI:0;
   }
   mesh(root,new T.PlaneGeometry(2.43,1.31),glass,x0+s*1.125,1.89,z0).rotation.y=Math.PI/2;
   for(const y of [1.197,2.55]){
     box(root,paint,x0,y,z0+s*1.26,2.38,.096,.112);
     box(root,paint,x0+s*1.142,y,z0,.102,.096,2.46);
   }
   box(root,iron,x0+1.15*s,1.87,z0,.081,1.46,.065);
   box(root,iron,x0,1.87,z0+1.27*s,.048,1.46,.08);
 }
 box(root,paint,x0,2.71,z0,2.57,.29,2.87,.048);
 box(root,iron,x0,2.87,z0,2.45,.055,2.74,.016);
 if(!winter)for(let i=0;i<16;i++)box(root,light,-2.54+.154*i,2.916,z0,.019,.052,2.67);
 if(winter)box(root,snow,x0,2.956,z0,2.52,.084,2.83,.038);
 label(root,'ПРОХОДНАЯ',x0,2.727,.203,1.73,.226,'#fff6dd','#254550');
 // Внутренние детали видны через тонированное окно и с тыльной стороны поста.
 const wood=lite?null:texture(384,96,(ctx,w,h)=>{
   const gen=random(6587);
   ctx.fillStyle='#95603d';ctx.fillRect(0,0,w,h);
   for(let j=0;j<244;j++){
     const y=gen()*h;ctx.strokeStyle=gen()<.6?'#4b230f26':'#eec18f26';
     ctx.beginPath();ctx.moveTo(0,y);
     ctx.bezierCurveTo(w*.37,y-7*gen(),w*.59,y+4*gen(),w,y+gen());ctx.stroke();
   }
 });
 box(station,wood?mat(0xffffff,.013,.59,{map:wood,bumpMap:wood,bumpScale:.00013}):0x985e33,-1.34,1.255,-.42,1.95,.067,.49,.023);
 box(station,iron,-1.79,1.306,-.44,.37,.026,.29);
 const vents=group(station,-1.79,1.678,-.405);
 vents.rotation.y=-.18;
 for(let i=0;i<8;i++)box(vents,rubber,-.084+i*.024,.091,.03,.014,.038,.007);
 // Фасадные часы с эмалевым циферблатом, латунным рантом и подсветкой.
 const clock=group(root,x0,3.482,-.105);
 const dial=texture(lite?256:512,lite?256:512,(c,w,h)=>{
   c.translate(w*.5,h*.5);c.scale(w/512,h/512);
   const g=c.createRadialGradient(0,0,0,0,0,254);
   g.addColorStop(0,'#fffae5');g.addColorStop(.79,'#fff0c3');g.addColorStop(1,'#cb9d61');
   c.fillStyle=g;c.fillRect(-256,-256,512,512);
   c.fillStyle='#153144';c.textAlign='center';c.textBaseline='middle';
   c.font='bold 54px Arial';
   for(let i=0;i<60;i++){
     c.save();c.rotate(i*Math.PI/30);c.fillRect(i%5?-2:-5,-233,i%5?4:10,i%5?13:29);c.restore();
     if(!(i%5))c.fillText(String(i/5||12),166*Math.sin(i*Math.PI/30),-166*Math.cos(i*Math.PI/30)+3);
   }
   for(const r of [112,241,247]){
     c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle='#976434';c.lineWidth=2;c.stroke();
   }
 });
 const ivory=mat(0xfffcf8,.14,.37,{map:dial,emissiveMap:dial,emissive:0xffe6be,emissiveIntensity:.71});
 for(const [m,r,z,d] of [[panel,.509,0,.206],[orange,.514,.074,.028],[iron,.483,.111,.044],[gold,.446,.14,.022]]){
   cyl(clock,m,0,0,z,r,d,r,lite?32:64).rotation.x=Math.PI/2;
 }
 mesh(clock,new T.CircleGeometry(.429,lite?36:64),ivory,0,0,.152);
 for(const side of [-1,1]){
   for(let i=0;i<3;i++){
     const len=.82-.156*i,y=-.389+i*.091;
     box(clock,panel,side*(.35+len*.5-.017*i),y,0,len,.091,.149,.007);
     box(clock,i===1?glow:orange,side*(.35+len*.5-.017*i),y,.08,len-.026,.027,.017);
     if(winter)box(clock,snow,side*(.35+len*.5-.017*i),y+.049,0,len-.011,.021,.156);
   }
   box(clock,iron,side*.764,-.485,0,.124,.255,.136);
   if(!lite)rivet(clock,side*.764,-.464,.071,.02);
 }
 const hand=(color,length,width,z)=>{
   const a=group(clock,0,0,z);box(a,color,0,length*.369,0,width,length,.009);
   a.userData.dynamic=true;return a;
 };
 const h=hand(panel,.252,.038,.16),m=hand(iron,.403,.019,.174),seconds=hand(red,.44,.008,.188);
 cyl(clock,orange,0,0,.191,.043,.027,.043,18).rotation.x=Math.PI/2;
 // Сценическое время начинается с 10:10. Все стрелки имеют общий ход.
 animate(t=>{
   seconds.rotation.z=-t*Math.PI/30;
   m.rotation.z=-Math.PI/3-t*Math.PI/1800;
   h.rotation.z=11*Math.PI/36-t*Math.PI/21600;
 });
 if(winter){
   const seed=random(982);
   // Иней и примёрзший снег на верхней дуге, отдельно от стекла и стрелок.
   const n=lite?18:42,cap=new T.PlaneGeometry(1,1,n,4),p=cap.attributes.position;
   for(let j=0;j<=4;j++)for(let i=0;i<=n;i++){
     const a=(i/n-.5)*2.65,r=.498+Math.sin(j*Math.PI/4)*Math.sin(i*Math.PI/n)*(.054+.051*seed());
     p.setXYZ(i+j*(n+1),r*Math.sin(a),r*Math.cos(a),j*.058-.109);
   }
   cap.computeVertexNormals();mesh(clock,cap,snow);
   for(let i=-5;i<=5;i++){
     const a=i*.211;
     box(clock,orange,.475*Math.sin(a),-.475*Math.cos(a),.139,.031,.034,.021).rotation.z=a;
     mesh(clock,new T.IcosahedronGeometry(.021,0),glow,.475*Math.sin(a),-.475*Math.cos(a),.155);
   }
   if(!lite)lamp(root,x0,3.512,.205,0xffd48c,.473);
 }
 for(const side of [-1,1]){
   const strip=group(root,x0+side*.96,.645,.128);
   box(strip,paint,0,0,0,.176,.914,.026);
   for(let j=0;j<8;j++)box(strip,zinc,0,-.309+j*.088,.019,.149,.022,.021);
   box(strip,glow,0,.391,.019,.14,.024,.017);
 }
 box(station,iron,-1.79,1.449,-.335,.079,.297,.068);
 box(station,iron,-1.79,1.538,-.368,.156,.06,.053);
 // Кронштейны под столешницей и узкая тумба с утопленными ручками.
 for(const x of [-2.235,-.465]){
   box(station,iron,x,1.031,-.108,.039,.41,.054);
   box(station,paint,x,1.009,-.319,.036,.545,.04).rotation.x=-.781;
 }
 box(station,iron,-2.081,.889,-.411,.454,.682,.506,.013);
 for(const y of [.719,1.051]){
   box(station,paint,-2.081,y,-.667,.43,.324,.018,.008);
   box(station,zinc,-2.081,y+.103,-.683,.169,.018,.028,.004);
 }
 box(station,iron,-1.79,1.678,-.405,.685,.414,.059,.02).rotation.y=-.18;
 const indicator=group(root,-.57,1.389,-.107);
 box(indicator,iron,0,0,0,.399,.194,.035,.009);
 box(indicator,zinc,0,-.116,0,.053,.048,.018);
 box(indicator,iron,0,-.14,.005,.336,.021,.111,.005);
 const panelSign=texture(lite?512:1024,lite?224:448,(c,w,h)=>{
   c.scale(w/1024,h/448);c.fillStyle='#102636';c.fillRect(0,0,1024,448);
   c.fillStyle='#f8b747';c.fillRect(36,38,246,372);c.fillStyle='#132838';c.font='bold 179px Arial';c.fillText('01',58,291);
   c.fillStyle='#f1fcff';c.font='bold 194px Arial';c.fillText('КПП',332,242);
   c.fillStyle='#84ecdb';c.font='bold 65px Arial';c.fillText('ПРОХОДНАЯ',339,357);
 });
 mesh(indicator,new T.PlaneGeometry(.379,.168),new T.MeshBasicMaterial({map:panelSign,toneMapped:false}),0,0,.018);
 // Со стороны оператора видно положение стрелы. Отдельная шкала
 // повторяет привод без покадровой перерисовки изображения.
 const gauge=group(indicator,0,0,-.018);gauge.rotation.y=Math.PI;
 const meter=texture(512,224,(c,w,h)=>{
   c.fillStyle='#061d2c';c.fillRect(0,0,w,h);c.fillStyle='#f1f8fe';
   c.font='bold 46px Arial';c.fillText('ШЛАГБАУМ',34,66);
   c.fillStyle='#678998';c.fillRect(34,110,444,28);
   c.fillStyle='#c8e8f4';c.font='bold 29px Arial';c.fillText('ВНИЗУ',34,193);c.fillText('ВВЕРХУ',365,193);
   for(let i=0;i<11;i++)c.fillRect(34+44.3*i,87,3,14);
 });
 mesh(gauge,new T.PlaneGeometry(.379,.168),new T.MeshBasicMaterial({map:meter,toneMapped:false}));
 const bar=box(gauge,new T.MeshBasicMaterial({color:0x84f4df,toneMapped:false}),-.16,-.009,.001,.005,.021,.001);
 bar.userData.dynamic=true;
 for(let i=0;i<4;i++)box(station,i%2?white:0x19967c,-1.07,1.3045+i*.032,-.531,.33,.032,.24).rotation.y=.11*i;
 // У обычного осмотра и смены общая стойка, поясничная опора и сиденье
 // меняются вместе с позой. Ноги опираются на отдельную рифлёную подножку.
 // У двери сохраняется низкий пол. Под рабочим местом настил с окантовкой.
 // От настила до сиденья 496 мм, до верхней поверхности стола 754 мм.
 box(root,iron,x0,.248,-.951,2.139,.176,1.854);
 box(root,paint,x0,.343,-.951,2.133,.014,1.854);
 box(root,zinc,x0,.341,-1.873,2.139,.019,.027);
 box(root,orange,x0,.352,-1.844,2.132,.003,.026);
 const seat=group(station,-1.099,1.001,-1.15);seat.userData.dynamic=true;
 const base=group(station,-1.099,.16,-1.15);
 const feet=group(base);feet.userData.dynamic=true;feet.visible=false;
 shadow(base,0,.378,0,1.14,1.12,.98);
 for(let i=0;i<5;i++){
   const spoke=group(base,0,.45,0);spoke.rotation.y=i*Math.PI*.4;
   box(spoke,iron,0,.029,.168,.049,.043,.346,.012).rotation.x=.154;
   box(spoke,zinc,0,.047,.184,.023,.013,.284).rotation.x=.154;
   box(spoke,iron,0,-.02,.315,.038,.052,.04);
   for(const side of [-1,1]){
     cyl(spoke,rubber,side*.018,-.042,.315,.033,.02,.033,14).rotation.z=Math.PI/2;
     if(!lite)cyl(spoke,steel,side*.029,-.042,.315,.014,.005,.014,12).rotation.z=Math.PI/2;
   }
 }
 cyl(base,iron,0,.533,0,.061,.142,.077,24);
 cyl(base,zinc,0,.602,0,.063,.021,.063,24);
 cyl(base,steel,0,.658,0,.04,.109,.04,24);
 cyl(base,iron,0,.73,0,.181,.07,.092,24);
 box(base,paint,0,.78,0,.342,.05,.334,.015);
 box(base,steel,0,.384,.469,.584,.016,.312,.006);
 box(base,rubber,0,.394,.469,.578,.004,.306);
 if(!lite)for(let i=0;i<13;i++)box(base,iron,0,.396,.324+.024*i,.557,.003,.007);
 const trousers=mat(0x192937,.01,.9),boot=mat(0x17222d,.04,.51);
 for(const d of [-1,1]){
   const x=d*.129;
   const shin=cyl(feet,trousers,x,.688,.371,.082,.351,.061,lite?12:20);
   shin.rotation.x=-.072;
   ball(feet,trousers,x,.875,.354,.085,.103,.118);
   ball(feet,trousers,x,.924,.192,.095,.081,.224);
   box(feet,rubber,x,.417,.44,.132,.042,.254,.019);
   box(feet,boot,x,.474,.441,.125,.095,.244,.04);
   cyl(feet,boot,x,.522,.382,.073,.089,.065,14);
 }
 box(seat,panel,0,-.044,0,.561,.148,.518,.068);
 box(seat,rubber,0,.254,-.263,.08,.568,.055,.024);
 box(seat,panel,0,.34,-.255,.538,.567,.115,.056).rotation.x=-.118;
 for(const x of [-.186,.186]){
   box(seat,paint,x,.337,-.207,.1,.497,.056,.025).rotation.x=-.118;
   box(base,iron,x,.735,-.034,.058,.068,.216,.013);
 }
 for(let i=0;i<6;i++)box(root,0xd4b488,-2.263+i*.139,1.841,-2.35,.139,1.156,.027).rotation.y=.4;
 let desk;
 if(!lite){desk=new T.PointLight(0xffbf60,4.3,3);desk.position.set(-1.22,2.185,-.869);root.add(desk);}
 box(root,glow,x0,2.5,-.344,1.54,.038,.118);
 const deskHalo=lamp(root,x0,2.4,-.071,0xffb64a,1.37);
 // Несущий узел крыши и теплоизоляция кромки.
 for(const s of [-1,1]){
   box(root,zinc,-1.38,2.84,z0+s*1.431,2.567,.043,.039);
   for(const x of [-2.511,-.235])rivet(root,x,2.72,z0+s*1.442,.035).rotation.y=s<0?Math.PI:0;
 }
 if(winter){
   const path=[];
   for(let i=0;i<=30;i++){
     const x=-5.016+2.42*i/30,y=2.313-.082*Math.abs(Math.sin(i*Math.PI/10));
     path.push([x,y,.596]);
     if(i%2===0){box(root,iron,x,y-.007,.596,.023,.04,.021);ball(root,glow,x,y-.046,.596,.019,.027,.019);}
     if(!lite&&i%4===0)lamp(root,x,y-.046,.62,0xffb048,.19);
   }
   tube(root,iron,path,.006);
 }
 const displaySurface=postHouse(k,{...finishes,clock,x0,z0,station});
 // Козырёк, считыватели, поворотные штанги и камеры.
 for(const x of [-4.94,-2.676]){
   box(root,paint,x,1.231,-.207,.099,2.25,.134);
   box(root,steel,x,.198,-.207,.224,.19,.228,.02);
 }
 box(root,paint,-3.81,2.405,-.404,2.57,.167,1.97,.047);
 if(!winter)for(let j=0;j<10;j++)box(root,iron,-4.917+j*.246,2.503,-.406,.049,.043,1.91);
 if(winter)box(root,snow,-3.81,2.548,-.406,2.55,.085,1.928,.036);
 // Защитное стекло считывателя, пиктограмма бесконтактной карты и утопленные винты.
 const artwork=texture(lite?96:192,lite?144:288,(c,w,h)=>{
   c.scale(w/192,h/288);
   const backdrop=c.createLinearGradient(0,0,180,288);
   for(const [v,col] of [[0,'#1d3343'],[.47,'#122434'],[.48,'#182c3a'],[1,'#0a161c']])backdrop.addColorStop(v,col);
   c.fillStyle=backdrop;c.fillRect(0,0,192,288);
   c.lineWidth=2;c.strokeStyle='#4b6774';c.strokeRect(7,7,178,274);
   c.fillStyle='#78ebce';c.fillRect(52,26,88,7);
   c.lineCap='round';c.lineJoin='round';c.lineWidth=6;c.strokeStyle='#cef7f1';
   c.save();c.translate(83,137);c.rotate(-.16);
   c.strokeRect(-47,-39,76,80);c.fillStyle='#84c5c6';c.fillRect(-34,-35,12,70);c.restore();
   for(let i=0;i<3;i++){c.beginPath();c.arc(104,129,24+16*i,-.716,.716);c.stroke();}
   c.font='600 19px Arial';c.fillStyle='#a1c1c9';c.textAlign='center';c.fillText('ПРОПУСК',96,236);
 });
 const tag=mat(0xe4f6ff,.21,.286,{map:artwork,emissiveMap:artwork,emissive:0x9abcca,emissiveIntensity:.31});
 const tripods=[];
 for(let i=0;i<3;i++){
   const x=-4.834+i*1.021;
   box(root,iron,x,.18,.074,.29,.12,.898,.037);
   box(root,steel,x,.718,.074,.244,1.047,.852,.075);
   box(root,iron,x,1.246,.076,.25,.072,.77,.033);
   box(root,panel,x,1.287,.242,.172,.028,.265,.01);
   box(root,rubber,x,1.086,.507,.169,.012,.009);
   label(root,'0'+(i+1),x,.706,.503,.133,.067,'#263039','#c9cbc9');
   for(let j=0;j<4;j++)box(root,rubber,x,.319+.021*j,.502,.123,.007,.01);
   if(!lite){
     for(const side of [-1,1]){
       box(root,rubber,x+.115*side,.836,.068,.015,.004,.604);
       box(root,rubber,x+.115*side,.433,.068,.015,.004,.604);
     }
     box(root,iron,x,1.096,.503,.163,.027,.014,.004);
     box(root,lens,x,1.096,.512,.127,.014,.01);
   }
   if(!lite)for(const side of [-1,1])for(const y of [.235,1.141])rivet(root,x+side*.078,y,.502,.012);
   mesh(root,new T.PlaneGeometry(.156,.241),tag,x,1.302,.242).rotation.x=-Math.PI*.5;
   if(!lite)for(const d of [-1,1])for(const v of [-1,1]){
     cyl(root,zinc,x+d*.067,1.303,.242+v*.108,.0046,.002,.0046,8);
     box(root,rubber,x+d*.067,1.3045,.242+v*.108,.006,.001,.001).rotation.y=d*.39;
   }
   label(root,'↑',x,.968,.503,.163,.225,'#71ffbb','#172c2a');
   bolt(x,.553,.501);
   if(i===2)break;
   box(root,glow,x+.5,2.296,.101,.55,.038,.133);
   lamp(root,x+.5,2.197,.18,0xffba57,.69);
   cyl(root,iron,x+.151,.871,.029,.124,.065).rotation.z=Math.PI/2;
   const drum=group(root,x+.203,.871,.029);
   drum.userData.dynamic=true;tripods.push(drum);
   cyl(drum,light,0,0,0,.112,.049,.112,lite?12:24).rotation.z=Math.PI/2;
   cyl(drum,iron,.031,0,0,.093,.027,.093,lite?12:24).rotation.z=Math.PI/2;
   for(let j=0;j<3;j++){
     const blade=group(drum);blade.rotation.x=j*Math.PI*2/3+.16;
     const bend=new T.CurvePath();
     const start=new T.Vector3(.012,0,.063),elbow=new T.Vector3(.175,0,.202);
     bend.add(new T.CubicBezierCurve3(start,new T.Vector3(.068,0,.157),new T.Vector3(.091,0,.202),elbow));
     bend.add(new T.LineCurve3(elbow,new T.Vector3(.579,0,.202)));
     mesh(blade,new T.TubeGeometry(bend,lite?12:24,.026,lite?8:12),steel);
     for(const [u,z,r,d,m] of [[.348,.202,.027,.055,iron],[.398,.202,.028,.044,gold],[.58,.202,.03,.021,iron]]){
       cyl(blade,m,u,0,z,r,d,r,lite?6:12).rotation.z=Math.PI/2;
     }
     if(!lite)rivet(blade,.044,0,.056,.014).rotation.y=Math.PI/2;
   }
 }
 shadow(root,-3.85,.126,-.08,3.4,2.39,.66);
 const mount=group(root,-2.39,2.593,.23);
 box(mount,iron,0,0,0,.193,.18,.093,.027);
 box(mount,steel,0,0,.092,.075,.075,.145);
 for(const side of [-1,1])rivet(mount,side*.063,.046,.048,.018);
 const cam=group(mount,0,-.077,.249);cam.rotation.y=-.42;cam.rotation.x=.355;
 cam.userData.dynamic=true;
 animate(t=>{const u=(t+3.8)%17;
   const pan=ease(u/6.5)-ease((u-8.5)/6.5),tilt=ease((u-.24)/6)-ease((u-8.7)/6);
   cam.rotation.y=-.779+.748*pan;cam.rotation.x=.337-.317*tilt*(1-tilt);});
 box(cam,steel,0,0,0,.198,.155,.44,.038);
 cyl(cam,iron,0,0,.226,.069,.086).rotation.x=Math.PI/2;
 cyl(cam,lens,0,0,.274,.048,.015).rotation.x=Math.PI/2;
 ball(cam,lens,0,0,.284,.043,.043,.014);
 box(cam,paint,0,.079,.049,.224,.017,.527);
 for(let i=0;i<8;i++)ball(cam,zinc,.056*Math.cos(i*Math.PI/4),.056*Math.sin(i*Math.PI/4),.272,.005);
 // Кольца объектива, вентиляция, крепления и защитная плёнка купола.
 const optic=mat(0x6786cb,.5,.037,{opacity:.43,transparent:true,depthWrite:false,envMapIntensity:2});
 ball(cam,optic,0,0,.291,.043,.043,.016);
 for(const side of [-1,1]){
   for(let i=0;i<6;i++)box(cam,rubber,.099*side,0,-.145+i*.022,.003,.065,.008);
   for(const z of [-.176,.199])rivet(cam,side*.098,.029,z,.008).rotation.y=side*Math.PI/2;
 }
 if(winter)box(cam,snow,0,.093,.017,.201,.015,.436,.007);
 const link=tube(root,rubber,[[-2.53,2.648,.175],[-2.55,2.56,.337],[-2.472,2.555,.408],[-2.396,2.563,.373]],.014);
 link.castShadow=false;
 // Подъёмная стрела с опорным подшипником, стальным фланцем и нижним амортизатором.
 const powder=texture(128,128,(c,w,h)=>{
   const image=c.createImageData(w,h);
   for(let i=0;i<image.data.length;i+=4){
     const n=202+Math.floor(rng()*53);
     image.data[i]=image.data[i+1]=image.data[i+2]=n;image.data[i+3]=255;
   }
   c.putImageData(image,0,0);
   c.lineWidth=.61;
   for(let i=0;i<28;i++){
     const x=rng()*w,y=rng()*h,d=.4+rng()*2;
     for(let j=0;j<2;j++){
       c.strokeStyle=j?'#12192566':'#ffffff81';c.beginPath();
       c.moveTo(x+j*.5,y);c.lineTo(x+.9+j*.5,y+d);c.stroke();
     }
   }
 });
 const enamel=mat(0xffb52b,.26,.45,{map:powder,...(!lite?{roughnessMap:powder,bumpMap:powder,bumpScale:.00052}: {})});
 const coat=mat(0xfaf8ef,.41,.26,{map:brushed});
 const tape=texture(144,72,(c,w,h)=>{
   c.fillStyle='#ff3944';c.fillRect(0,0,w,h);
   for(let j=0;j<h;j+=5)for(let i=0;i<w;i+=5){
     c.fillStyle=j%2?'#88000977':'#a6061899';
     c.beginPath();c.moveTo(i,j);c.lineTo(i+4,j+1);c.lineTo(i+2,j+4);c.fill();
   }
   c.fillStyle='#ffffff95';c.fillRect(0,2,w,1);
 });
 const reflector=mat(0xfcb7ba,.21,.23,{map:tape,emissive:0x350004});
 box(root,enamel,.19,.623,-.68,.289,1.213,.45,.046);
 box(root,paint,.19,.157,-.68,.354,.31,.492,.013);
 box(root,rubber,.19,1.202,-.68,.299,.019,.454,.004);
 box(root,iron,.19,1.242,-.68,.318,.074,.462,.014);
 box(root,zinc,.19,1.217,-.68,.319,.004,.463);
 // Корпус неподвижен. Передняя и задняя щеки вращаются вместе со стрелой,
 // зазор между ними и лимбом сохраняется на всём подъёме.
 const plate=group(root,.19,1.027,-.385);plate.userData.dynamic=true;
 const disk=(p,m,r,z,h,n=32)=>{const a=cyl(p,m,0,0,z,r,h,r,n);a.rotation.x=Math.PI/2;return a;};
 box(plate,coat,1.17,0,0,2.344,.119,.078,.014);
 for(let i=0;i<5;i++)box(plate,reflector,.36+i*.456,0,0,.22,.1195,.080,lite?0:.003);
 box(plate,rubber,1.252,-.07,0,2.125,.023,.056,.009);
 box(plate,rubber,2.342,0,0,.027,.123,.082,.009);
 for(const side of [-1,1]){
   box(plate,steel,.091,.001,side*.043,.298,.151,.016,.005);
   box(plate,rubber,.241,0,side*.038,.007,.117,.009);
   box(plate,zinc,.119,.065*side,0,.225,.011,.078);
 }
 disk(plate,iron,.105,.012,.116,lite?28:56);
 disk(plate,steel,.087,.078,.022,lite?24:48);
 disk(plate,rubber,.062,.093,.014);
 disk(plate,zinc,.042,.101,.019,12);
 rivet(plate,0,0,.112,.027);
 for(let i=0;i<6;i++)rivet(plate,.074*Math.cos(i*Math.PI/3),.074*Math.sin(i*Math.PI/3),.089,.009);
 for(const s of [-1,1]){
   rivet(plate,.19,s*.043,.051,.014);
   disk(group(plate,.19,s*.043,0),iron,.018,-.054,.008,8);
   box(plate,zinc,1.26,.051*s,.041,2.007,.003,.003);
 }
 const axle=group(root,.19,1.027,-.517);
 disk(axle,rubber,.137,.063,.01);
 disk(axle,zinc,.132,.07,.009);
 disk(axle,iron,.101,.078,.01);
 disk(axle,steel,.088,.085,.008);
 // Отсчёт угла по неподвижной шкале и метке на вращающейся ступице.
 for(let i=0;i<=18;i++){
   const a=-Math.PI*.5+i*Math.PI/36;
   const tick=box(axle,i%9===0?red:iron,-.12*Math.cos(a),.12*Math.sin(a),.075,
     i%3?.009:.019,i%3?.0025:.004,.002);
   tick.rotation.z=-a;
 }
 box(plate,gold,-.098,0,.07,.014,.008,.003);
 // Лицевая шайба с проточками. Следы работы резца меняют блеск,
 // стрелка на вращающейся части видна на фоне неподвижных рисок.
 const machined=texture(lite?160:384,lite?160:384,(c,w,h)=>{
   const seed=random(51);c.translate(w/2,h/2);c.scale(w/384,h/384);
   const g=c.createLinearGradient(-137,80,113,-110);
   for(const [p,v] of [[0,'#82602f'],[.21,'#ffd688'],[.31,'#af8247'],[.51,'#faf3d2'],[.82,'#a37136'],[1,'#edc78d']])g.addColorStop(p,v);
   c.fillStyle=g;c.fillRect(-192,-192,384,384);
   for(let i=100;i<192;i++){
     c.beginPath();c.arc(0,0,i,0,Math.PI*2);c.strokeStyle=i%2?'#33211982':'#ffe6b1aa';c.lineWidth=.21+.59*seed();c.stroke();
   }
   for(let j=0;j<6;j++){
     c.rotate(Math.PI/3);c.fillStyle='#534022';c.fillRect(-2,-187,4,43);
     for(let q=1;q<8;q++){
       c.save();c.rotate(q*Math.PI/24);c.fillRect(-1,-183,2,q===4?15:8);c.restore();
     }
   }
 });
 const brass=mat(0xfffcf4,.58,.368,{map:machined,...(lite?{}:{roughnessMap:machined})});
 mesh(plate,new T.CircleGeometry(.084,lite?28:48),brass,0,0,.0896);
 // Янтарный световод утоплен ниже отражающей полосы.
 const edgeGlow=mat(0xf39b41,.23,.365,{emissive:0xff9f41,emissiveIntensity:.05});
 box(plate,rubber,1.27,-.054,.04,2.035,.013,.006);
 for(let i=0;i<9;i++)box(plate,edgeGlow,.367+.226*i,-.054,.044,.176,.007,.002);
 for(const y of [-.031,.031])box(plate,iron,.127,y,.051,.041,.002,.003);
 const mark=texture(164,48,c=>{
   c.fillStyle='#20353f';c.fillRect(0,0,164,48);
   c.fillStyle='#ebede3';c.font='bold 33px Arial';c.fillText('КПП  01',9,36);
   c.fillStyle='#e99c28';c.fillRect(145,6,9,36);
 });
 mesh(plate,new T.PlaneGeometry(.103,.03),mat(0xffffff,.22,.46,{map:mark}),.17,0,.052);
 if(winter){
   // Тонкая белая кромка уплотнителя, в стороне от шарнира.
   box(plate,light,1.279,.055,.04,2.033,.004,.004);
 }
 if(!lite){
   for(const [r,z,d,m] of [[.103,.065,.0024,zinc],[.088,.086,.002,iron],[.061,.099,.0025,steel],[.045,.098,.002,orange]]){
     mesh(plate,new T.TorusGeometry(r,d,5,40),m,0,0,z);
   }
   for(const y of [-.055,.055])box(plate,zinc,.136,y,.051,.078,.004,.003);
   for(const y of [-.023,.023])box(plate,iron,.164,y,.051,.111,.002,.001);
   for(const side of [-1,1]){
     box(plate,zinc,1.267,.046*side,-.04,2.026,.004,.003);
     box(plate,iron,1.261,-.069,.026*side,2.109,.002,.003);
   }
 }
 // Призматическая оптика. Мягкое постоянное свечение без стробоскопа.
 const opticMap=texture(lite?96:256,128,(c,w,h)=>{
   const color=c.createLinearGradient(0,0,0,h);
   for(const [p,v] of [[0,'#a64816'],[.11,'#ffd965'],[.4,'#ffb545'],[.51,'#ffdc7f'],[.79,'#ffba43'],[1,'#993911']])color.addColorStop(p,v);
   c.fillStyle=color;c.fillRect(0,0,w,h);
   for(let j=0;j<w;j+=4){
     c.fillStyle='#fffbda87';c.fillRect(j,0,.92,h);
     c.fillStyle='#53281480';c.fillRect(j+2,0,.85,h);
   }
   for(let j=15;j<h;j+=18){
     c.fillStyle='#732b0899';c.fillRect(0,j,w,2);
     c.fillStyle='#fff9eacc';c.fillRect(0,j+2,w,1);
   }
 });
 const beacon=mat(0xffc15c,.18,.186,{map:opticMap,emissiveMap:opticMap,emissive:0xffae41,emissiveIntensity:.07});
 cyl(root,iron,.19,1.305,-.71,.086,.055,.094);
 cyl(root,beacon,.19,1.394,-.71,.077,.131,.08,24);
 cyl(root,iron,.19,1.469,-.71,.064,.019,.079);
 if(!lite)for(let i=0;i<6;i++)cyl(root,orange,.19,1.349+.018*i,-.71,.081-i*.0005,.002,.081-i*.0005,24);
 cyl(root,zinc,.19,1.324,-.71,.088,.007,.089,24);
 cyl(root,rubber,.19,1.283,-.71,.095,.01,.101,24);
 const aura=lamp(root,.19,1.398,-.559,0xffa232,.57);
 // Отражатель маяка вращается под неподвижной призмой. Одна
 // текстура с мягким сектором, без переключений яркости и мерцания.
 const sector=texture(128,8,(c,w,h)=>{
   const band=c.createLinearGradient(0,0,w,0);
   for(const [p,v] of [[0,'#ffb835'],[.33,'#fdb648'],[.51,'#fff7cf'],[.69,'#ffb543'],[1,'#ffb835']])band.addColorStop(p,v);
   c.fillStyle=band;c.fillRect(0,0,w,h);
 });
 sector.wrapS=T.RepeatWrapping;beacon.emissiveMap=sector;
 // Приёмный башмак на неподвижной стойке у бордюра. При касании
 // резиновая пята утапливает шток, пружина остаётся на направляющей.
 const socket=group(root,2.447,0,-.385),heel=group(socket);
 heel.userData.dynamic=true;
 box(socket,iron,.124,.171,0,.108,.044,.219);
 box(socket,enamel,.124,.495,0,.089,.641,.115,.008);
 box(socket,iron,.124,.644,0,.091,.139,.118);
 box(socket,reflector,.124,.644,0,.092,.057,.12);
 box(socket,iron,.055,.815,0,.229,.056,.152,.008);
 cyl(socket,zinc,0,.84,0,.049,.034,.049,14);
 for(const side of [-1,1]){
   box(socket,rubber,.094,.888,side*.071,.081,.128,.021);
   box(socket,iron,-.042,.887,side*.071,.013,.124,.014);
   box(socket,iron,.015,.944,side*.071,.115,.013,.014);
   box(socket,reflector,.094,.893,side*.082,.056,.031,.003);
   if(!lite)rivet(socket,.116,.829,side*.082,.011).rotation.y=side<0?Math.PI:0;
 }
 box(heel,rubber,0,-.009,0,.092,.018,.104,.004);
 cyl(heel,steel,0,-.083,0,.016,.136,.016,12);
 const springPoints=[];
 for(let i=0;i<=36;i++){
   const a=i*Math.PI/4.5;
   springPoints.push(new T.Vector3(.034*Math.cos(a),i*.066/36,.034*Math.sin(a)));
 }
 const spring=mesh(socket,new T.TubeGeometry(new T.CatmullRomCurve3(springPoints),lite?28:56,.004,lite?4:6,false),light,0,.857,0);
 spring.userData.dynamic=true;
 // Сегментная шкала фактического положения, без таймера и миганий.
 const level=group(root,.19,.852,-.452);
 box(level,rubber,0,0,0,.197,.038,.014,.006);
 box(level,zinc,0,0,.008,.182,.026,.004);
 box(level,lens,0,0,.011,.172,.02,.004);
 const scale=box(level,glow,0,0,.014,.161,.014,.002);scale.userData.dynamic=true;
 for(let i=1;i<11;i++)box(level,iron,.161*(i/11-.5),0,.016,.003,.017,.002);
 if(winter){
   // Снег лежит на неподвижном козырьке, вне плоскости движения стрелы.
   // Высота плавно убывает у основания фонаря, по краям виден наст.
   const drift=new T.PlaneGeometry(.317,.46,lite?9:24,lite?13:32);
   drift.rotateX(-Math.PI/2);
   const v=drift.attributes.position,flake=random(715);
   for(let i=0;i<v.count;i++){
     const x=v.getX(i),z=v.getZ(i),r=Math.hypot(x,z+.03);
     const edge=Math.min(.1585-Math.abs(x),.23-Math.abs(z));
     const cover=Math.min(1,Math.max(0,(r-.074)*41));
     const depth=.025+.006*Math.cos(23*x+3*z)+.005*Math.sin(z*61+x*12)+.006*flake();
     const border=Math.min(1,Math.max(0,edge*63));
     v.setXYZ(i,x*(.991-.027*flake()),cover*depth*border-(1-border)*(.009+.009*flake()),z*(.991-.027*flake()));
   }
   drift.computeVertexNormals();
   mesh(root,drift,snow,.19,1.279,-.68);
   const top=new T.SphereGeometry(1,lite?10:21,lite?4:8,0,Math.PI*2,0,Math.PI*.52);
   mesh(root,top,snow,.19,1.477,-.71).scale.set(.069,.024,.069);
 }
 box(root,iron,.19,.68,-.448,.201,.287,.009);
 box(root,enamel,.19,.68,-.44,.19,.277,.012);
 for(let q=0;q<7;q++)box(root,iron,.19,.428+.019*q,-.45,.117,.009,.017);
 for(const s of [-1,1]){
   for(const y of [.572,.779])rivet(root,.19+.067*s,y,-.43,.011);
   for(const z of [-.54,-.84])cyl(root,zinc,.19+s*.147,.32,z,.018,.024,.018,6);
 }
 // Шов уплотнения, цилиндровый замок и жалюзи сервисной крышки.
 const lock=group(root,.19,.749,-.433);
 disk(lock,rubber,.031,0,.009,18);
 disk(lock,zinc,.026,.008,.009,20);
 disk(lock,iron,.019,.014,.005,16);
 box(lock,steel,0,0,.017,.024,.004,.002).rotation.z=.66;
 for(const side of [-1,1]){
   const hatch=group(root,.19+side*.144,.78,-.68);
   hatch.rotation.y=side*Math.PI/2;
   box(hatch,rubber,0,0,0,.338,.733,.005);
   box(hatch,enamel,0,0,.004,.329,.722,.005);
   for(let i=0;i<6;i++){
     const y=.16+i*.023;
     box(hatch,iron,0,y,.007,.207,.01,.002);
     box(hatch,orange,0,y+.006,.011,.217,.008,.014).rotation.x=.34;
   }
   if(!lite){
     for(const x of [-.14,.14])for(const y of [-.321,.321])rivet(hatch,x,y,.007,.011);
     for(const y of [-.224,.12])box(hatch,iron,-.164,y,.011,.017,.085,.014);
     for(const y of [-.199,.145])box(hatch,zinc,-.164,y,.018,.017,.007,.002);
   }
 }
 label(root,'ПР-01',.19,.654,-.428,.155,.066,'#e1e6ea','#2d3542');
 // Мягкая контактная тень под стрелой для устройств без теневой карты.
 const wash=shadow(root,1.35,.025,-.518,2.94,.39,.33);wash.userData.dynamic=true;
 const ease=v=>v<0?0:v>1?1:v*v*v*(10+v*(-15+v*6));
 // Мягкое торможение с короткой упругой доводкой перед верхним упором.
 const rise=u=>.963*ease(u/.873)+.037*ease((u-.718)/.282);
 const angleAt=t=>1.52*(rise((t-1)/3.2)-rise((t-6.1)/3.6));
 // Тренировочный ход турникетов без людей. Три фиксированных
 // положения на оборот, два прохода с разнесёнными по времени шагами.
 let demo=false;
 function accessAt(t){
   for(let i=0;i<tripods.length;i++){
     const u=t-1.42*i-.52;
     const step=ease(u/1.49)+ease((u-3.23)/1.49)+ease((u-6.46)/1.49);
     tripods[i].rotation.x=step===3?0:step*Math.PI*2/3;
   }
 }
 animate(t=>{if(!demo)accessAt(t%11);});
 // Точка на стреле всегда остаётся в кадре. Отъезд на обратном ходе
 // показывает положение вала относительно неподвижного лимба и корпуса.
 function driverView(t){
   const a=angleAt(t),orbit=ease((t-.97)/4.48)-ease((t-6.22)/4.34);
   const approach=ease((t-.12)/1.92)-ease((t-3.23)/1.52);
   return {
     target:[.19+.129*Math.cos(a),1.083+.016*approach+.092*Math.sin(a),-.395],
     distance:1.482-.32*approach+.077*orbit,
     azimuth:.34-.497*orbit,elevation:.185+.069*orbit
   };
 }
 const cycle={
   duration:11,view:{target:[1.15,1.55,-.56],distance:6.34,azimuth:-.12,elevation:.21},
   driverView,
   viewAt(t){
     // Следящий ракурс вдоль проезда. Горизонт остаётся ровным, движение затихает у упоров.
     const sweep=ease((t-.36)/4.99)-ease((t-5.73)/5.02);
     const lift=angleAt(t)/1.52;
     return {target:[1.18-.48*lift,1.42+.169*lift,-.492],
       distance:6.11+.54*lift,azimuth:-.27+.54*sweep,elevation:.216+.083*sweep};
   },
   stages:[[0,'Привод в покое'],[1,'Стрела поднимается'],[4.2,'Верхнее положение'],[6.1,'Плавное опускание'],[9.7,'Привод остановлен']],
   sample(t,live=false){
     demo=t>=0||live;
     accessAt(live?0:t);
     const power=ease((t-.34)/.52)-ease((t-9.71)/.6);
     plate.rotation.z=angleAt(t);
     const angle=plate.rotation.z;
     const ratio=.043+.957*angle/1.52;
     bar.scale.x=.329*ratio;bar.position.x=.1645*(ratio-1);
     scale.scale.x=.161*ratio;scale.position.x=.0805*(ratio-1);
     const reach=Math.min(.047,2.211*Math.tan(angle)-.0815*(1/Math.cos(angle)-1));
     heel.position.y=.9455+reach;
     spring.scale.y=(.0705+reach)/.066;
     sector.offset.x=power>0?-.41*t:0;
     edgeGlow.emissiveIntensity=.04+power*1.52;
     beacon.emissiveIntensity=.07+power*1.18;
     aura.visible=power>.003;aura.scale.setScalar(.57*power);
     const u=Math.cos(plate.rotation.z);
     wash.position.x=.19+1.16*u;wash.scale.x=.22+2.72*u;
   }
 };
 instruments(k,{...finishes,cam,mount,tripods,plate,axle,enamel,reflector,coat,heel,socket,edgeGlow,scale,lock,beacon});
 cycle.sample(-1);
 for(const x of [-.336,2.939])for(const z of [.68,2.927]){
   cyl(root,iron,x,.48,z,.071,.73,.079);
   for(let j=0;j<3;j++)cyl(root,zinc,x,.76+j*.033,z,.077,.009,.077);
   cyl(root,light,x,.179,z,.11,.08);cyl(root,glow,x,.887,z,.067,.139);
   cyl(root,iron,x,.987,z,.075,.038,.091);lamp(root,x,.905,z,0xffbb4e,.724);
   shadow(root,x,.154,z,.46,.39);
 }
 // Ограждение из сварной сетки.
 for(const s of [-1,1]){
   const x=s*5.061;
   for(let j=0;j<5;j++){
     box(root,paint,x,1.037,-3.194+j*1.596,.076,1.948,.076);
     box(root,steel,x,2.017,-3.194+j*1.596,.095,.051,.095);
   }
   for(let j=0;j<=39;j++)box(root,zinc,x,1.05,-3.12+j*.16,.011,1.609,.011);
   for(let j=0;j<12;j++)box(root,zinc,x, .264+j*.146,0,.012,.012,6.38);
 }
 // Место сбора. Знак рисуется в высоком разрешении, читается при приближении.
 const sign=texture(512,512,c=>{
   c.fillStyle='#007144';c.fillRect(0,0,512,512);c.strokeStyle=c.fillStyle='#fff';c.lineWidth=12;c.strokeRect(9,9,494,494);
   for(let i=0;i<4;i++){
     c.save();c.translate(256,256);c.rotate(Math.PI/2*i);c.lineWidth=22;
     c.beginPath();c.moveTo(187,187);c.lineTo(99,99);c.moveTo(96,166);c.lineTo(96,96);c.lineTo(166,96);c.stroke();c.restore();
   }
   for(const x of [203,309,256]){
     const y=x===256?238:215;c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.fill();
     c.fillRect(x-21,y+25,42,51);c.fillRect(x-15,y+75,11,26);c.fillRect(x+4,y+75,11,26);
   }
 });
 const stand=group(root,4.039,0,1.61);stand.rotation.y=-.259;
 for(const s of [-1,1])for(const h of [1.103,2.039]){
   box(stand,zinc,s*.367,h,-.048,.163,.077,.052);
   for(const dx of [-.055,.055])rivet(stand,s*.367+dx,h,-.074,.016).rotation.y=Math.PI;
 }
 for(const x of [-.367,.367])cyl(stand,zinc,x,.88,0,.037,1.63);
 box(stand,steel,0,1.57,0,1.17,1.17,.085,.035);
 mesh(stand,new T.PlaneGeometry(1.118,1.118),mat(0xffffff,.07,.63,{map:sign}),0,1.57,.044);
 if(winter)box(stand,snow,0,2.162,0,1.163,.044,.108,.019);
 horizon(k);
 grove(k,finishes);
 landscape(k,finishes,stand);
 // Хвоя и ледяная корка ложатся по контуру клумб.
 for(const x0 of [-4,3.935]){
   shadow(root,x0,.158,2.94,2.34,.73,.68);
   box(root,paint,x0,.18,2.952,1.876,.15,.57,.047);
   const branches=[],colors=[],col=new T.Color();
   for(let j=0;j<(lite?330:1170);j++){
     const x=x0+(rng()-.5)*1.84,z=2.954+(rng()-.5)*.59;
     const dy=Math.max(0,.35-Math.abs(z-2.95)*.61-.066*Math.cos(x*7)+rng()*.08);
     const y=.244+dy;
     const a=rng()*6.28,dx=.051*Math.cos(a),dz=.051*Math.sin(a);
     branches.push(x-dx,y-.12,z+dz,x+dx,y-.08,z-dz,x+dx*1.6,y,z+dz*1.6);
     col.set(winter&&rng()>.57&&dy>.30?0xe8f6ff:rng()>.57?0x1b422f:0x336845);
     colors.push(col.r*.2,col.g*.2,col.b*.2,col.r*.61,col.g*.61,col.b*.61,col.r,col.g,col.b);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(branches,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
   mesh(root,g,mat(0xffffff,.01,.81,{vertexColors:true,side:T.DoubleSide}));
 }
 // Вытяжка тёплого помещения. Один буфер отвечает за весь шлейф
 // конденсата на морозе, направление совпадает с флюгером.
 const chimney=group(root,-2.163,2.884,-1.865);
 cyl(chimney,iron,0,.075,0,.139,.154,.161,16);
 cyl(chimney,zinc,0,.237,0,.102,.273,.102,16);
 for(const y of [.158,.322])cyl(chimney,iron,0,y,0,.116,.024,.116,16);
 cyl(chimney,rubber,0,.375,0,.091,.005,.091,16);
 if(winter&&!lite){
   const vapor=new T.BufferGeometry(),pts=new Float32Array(288);
   vapor.setAttribute('position',new T.BufferAttribute(pts,3).setUsage(T.DynamicDrawUsage));
   const puff=new T.Points(vapor,new T.PointsMaterial({map:k.dot,size:.54,color:0xfffaff,transparent:true,opacity:.071,depthWrite:false}));
   puff.userData.dynamic=true;puff.frustumCulled=false;chimney.add(puff);
   animate(t=>{
     for(let i=0;i<96;i++){
       const q=(t*.28+i/96)%1,spread=.024+q*q*.224;
       pts[3*i]=-q*q*(1.027+.193*Math.sin(1.48*t+q))+spread*Math.cos(i*32.1+q*7);
       pts[3*i+1]=.423+.721*q+.09*q*Math.sin(2.64*t-5*q)+spread*Math.sin(i*2.319+q*6.2);
       pts[3*i+2]=.161*q*Math.sin(t*.92+q*7)+spread*Math.cos(i*7.145+q*6.8);
     }
     vapor.attributes.position.needsUpdate=true;
   });
 }
 // Чашечный анемометр и указатель направления на крыше.
 const post=group(root,-.681,winter?2.996:2.907,-1.951);
 cyl(post,iron,0,.21,0,.034,.51);cyl(post,steel,0,.023,0,.119,.071);
 const rotor=group(post,0,.51,0);rotor.userData.dynamic=true;
 const vane=group(post,0,.277,0);vane.userData.dynamic=true;
 box(vane,iron,-.03,0,0,.583,.015,.015);
 box(vane,gold,-.25,0,0,.145,.116,.012);
 for(const side of [-1,1])box(vane,orange,.21,side*.031,0,.114,.019,.016).rotation.z=-side*.57;
 animate(t=>{vane.rotation.y=.118*Math.sin(t*.92)-.043*Math.sin(t*2.83);});
 cyl(rotor,iron,0,0,0,.063,.133);
 for(let i=0;i<3;i++){
   const arm=group(rotor);arm.rotation.y=i*Math.PI*2/3;
   box(arm,steel,.184,0,0,.369,.028,.028);
   mesh(arm,new T.SphereGeometry(.083,12,8,0,Math.PI),mat(0x243b51,.65,.32,{side:T.DoubleSide}),.374,0,0);
 }
 animate(t=>{rotor.rotation.y=2.166*t+.638*(1-Math.cos(t*.92));});
 const detail={name:'Камера КПП',target:[-2.45,2.50,.79],distance:1.04,azimuth:-.25,elevation:-.058};
 const album=[detail,
   {name:'Часы',target:[-1.38,3.456,.01],distance:2.41,azimuth:.29,elevation:.142},
   {name:'Окно выдачи',target:[-1.033,1.449,.179],distance:1.956,azimuth:.195,elevation:.245},
   {name:'Считыватель',target:[-3.813,1.161,.331],distance:1.036,azimuth:.43,elevation:.494},
   {name:'Привод',target:[.215,1.012,-.342],distance:1.265,azimuth:.344,elevation:.266},
   {name:'Опора',target:[2.448,.874,-.381],distance:.982,azimuth:-.66,elevation:.201},
   {name:'Датчик ветра',target:[-.681,3.348,-1.951],distance:1.749,azimuth:1.28,elevation:.259},
   {name:'Вентилятор',target:[-1.929,.76,-2.935],distance:1.827,azimuth:2.88,elevation:.214},
   {name:winter?'Украшения':'Хвоя',target:[3.91,2.968,-1.623],distance:4.063,azimuth:-.693,elevation:.151},
   {name:'Внутри КПП',target:[-1.287,1.133,-.988],distance:1.558,azimuth:-2.36,elevation:.239,indoor:'room'},
   {name:'Монитор',target:[-1.784,1.498,-.437],distance:.764,azimuth:Math.PI-.18,elevation:.051,indoor:'display'}
 ];
 // Повтор происшествия и задание используют исходную конфигурацию поста.
 const shiftSetup={finishes,offset:station.position.y,enter(active){
   seat.visible=tripods[1].visible=!active;
   feet.visible=active;
   deskHalo.scale.setScalar(active?.72:1.37);
   glass.opacity=active?.21:.32;
   if(desk){
     desk.color.set(active?0xffdfae:0xffbf60);
     desk.intensity=active?1.3:4.3;desk.distance=active?2:3;
     if(active)desk.position.set(-1.0,2.24,-.405);else desk.position.set(-1.22,2.185,-.869);
   }
 },barrier:cycle.sample};
 return {cycle,shiftSetup,monitor:k.backdrop?relay(k,displaySurface):null,center:[0,1.14,0],azimuth:.172,elevation:.471,
   detail,album,points:[
   {target:[-3.772,1.09,.169],distance:4.584,azimuth:.178,elevation:.223},
   {target:[1.49,.19,1.448],distance:6.115,azimuth:-.388,elevation:1.021},
   {target:[4.04,1.564,1.63],distance:3.464,azimuth:-.218,elevation:.166}
 ]};
}
