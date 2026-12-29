'use strict';
// Первые четыре сюжета. Координаты привязаны к полному снимку, до кадрирования браузером.
(()=>{
 const TAU=Math.PI*2,{sin,cos,abs,pow}=Math;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const wave=x=>(1+Math.sin(x))*.5;
 const pulse=(p,width)=>Math.exp(-((p/width)**2));
 const interp=(a,b,u)=>a+(b-a)*u;
 function curve(a,b,c,d,p){
   const f=1-p;
   return a*f*f*f+3*b*p*f*f+3*c*p*p*f+d*p*p*p;
 }
 const points=(s,p)=>[curve(s[0],s[2],s[4],s[6],p),curve(s[1],s[3],s[5],s[7],p)];
 function paths(d){return new Path2D(d);}
 function makeCloud(){
   const img=document.createElement('canvas');img.width=img.height=120;
   const a=img.getContext('2d');if(!a)return null;
   let key=2341;const rand=()=>((key=key*48271%2147483647)/2147483647);
   for(let i=0;i<80;i++){
     const v=rand()*6.28,dist=rand()*36,x=60+cos(v)*dist,y=60+sin(v)*dist;
     const g=a.createRadialGradient(x,y,0,x,y,8+14*rand());
     g.addColorStop(0,'rgba(239,242,255,'+(.085+rand()*.16)+')');g.addColorStop(1,'#c7deff00');
     a.fillStyle=g;a.fillRect(x-23,y-23,46,46);
   }
   return img;
 }
 let vapor;
 globalThis.academyWorks=({scene,winter,c,glow,glint,snow,mini,short})=>{
   const line=(x,y,a,b,color,width=1)=>{
     c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=width;c.strokeStyle=color;c.stroke();
   };
   const poly=(ps,color)=>{
     c.beginPath();c.moveTo(...ps[0]);for(let i=1;i<ps.length;i++)c.lineTo(...ps[i]);
     c.closePath();c.fillStyle=color;c.fill();
   };
   const dot=(x,y,r,col,ry=r)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);c.fill();};
   const mask=(path,draw)=>{c.save();c.clip(path);draw();c.restore();};
   function gleam(x,y,w,h,ang,a,kind='gold'){
     c.save();c.translate(x,y);c.rotate(ang);glow(0,0,w,a,kind,h);c.restore();
   }
   function bulbs(lights,t,gain=1,r=17){
     for(let i=0;i<lights.length;i+=2){
       const x=lights[i],y=lights[i+1],b=wave(t*1.94-y*.036+x*.012+sin(i*121)*1.3);
       const a=.14+.74*b*b;
       glow(x,y,r*(.8+.3*b),a*gain,'warm');
       if(!mini&&i%4===0)glint(x,y,r*.84,gain*b**5,'gold');
     }
   }
   function vaporTrail(x,y,dx,dy,size,t,gain=1){
     if(!vapor)vapor=makeCloud();if(!vapor)return;
     const n=mini?9:19;
     c.save();
     for(let j=0;j<n;j++){
       const p=(j/n+t*.164)%1,z=t*.9+j*3,rad=size*(.24+p*1.45);
       const a=x+dx*p+sin(z+p*7)*p*size*.53,b=y+dy*(1.3*p-.3*p*p)+cos(z-p*9)*p*size*.43;
       c.globalAlpha=gain*(mini?.65:.42)*Math.sin(Math.PI*p**.56)*(1-p*.43);
       c.drawImage(vapor,a-rad,b-rad*.86,rad*2,rad*1.72);
     }
     c.restore();
   }
   function motes(t,x,y,w,h,n){
     c.save();
     for(let i=0;i<(mini?n*.3:n);i++){
       const u=(i*.618+t*.021+.02*sin(i*7+t*.74))%1,v=(i*.3247+t*.04+.028*cos(t*.62+i))%1;
       c.globalAlpha=.6*sin(Math.PI*u)**2*sin(Math.PI*v)**2;
       dot(x+w*u,y+h*v,.65+(i%4)*.31,'#ffecb7');
     }
     c.restore();
   }
   // Плоскости чеканной звезды. Фактический угол задаёт видимость и освещение каждой грани.
   function star(x,y,r,t){
     const phase=.57*sin(t*.92),cx=cos(phase),cz=sin(phase);
     const ring=[];
     for(let j=0;j<16;j++){
       const a=j*TAU/16-Math.PI/2,k=j%2?.32:j%4?.69:1,depth=-cos(a)*cz;
       ring.push([r*k*cx*cos(a),r*k*sin(a),depth]);
     }
     c.save();c.translate(x,y);c.rotate(.06*sin(t*.9));
     glow(0,0,r*2.35,.32+.1*sin(t*1.5),'warm');
     for(let j=0;j<16;j++){
       const [u,v,z]=ring[j],[a,b]=ring[(j+1)%16];
       const tint=wave(phase*4+j*2.56+z);
       const g=c.createLinearGradient(0,0,u,v);g.addColorStop(0,'#fffada');
       g.addColorStop(.58,'hsl(39 98% '+(42+54*tint)+'%)');g.addColorStop(1,'#ffefb6');
       poly([[r*.235*cz,0],[u,v],[a,b]],g);
       if(!(j%2))line(u,v,r*.235*cz,0,'#ffefb7',.95);
     }
     dot(0,0,r*.17,'#ffffe8');glint(0,0,r*.92,.66,'white');
     glint(ring[2][0],ring[2][1],r*.72,wave(t*2.1)**5,'gold');c.restore();
   }
   // Отражённая полоска бежит по изгибу дорожки. Её ширина уменьшается в перспективе.
   const track=winter?[[979,684,1101,570,1436,520,1455,472],[1455,472,1462,452,1368,440,1329,438]]:
     [[1003,683,1067,489,1345,496,1370,448],[1370,448,1377,434,1339,428,1281,421]];
   function walkway(t){
     c.save();c.globalCompositeOperation='lighter';
     const at=v=>v<.78?points(track[0],v/.78):points(track[1],(v-.78)/.22);
     const u=(t*.163+.37)%1;
     for(let i=0;i<16;i++){
       let v=u-i*.011;if(v<0)break;
       const [x,y]=at(v),[a,b]=at(v+.012),m=(1-i/16)*smooth((1-v)*9);
       c.globalAlpha=m*.56;
       const width=(winter?21:40)*(1-v)**2+2;
       line(x,y,a,b,'#7ffbdb',width);
       if(i%3===0)glow(x,y,width*1.9+5,m*.48,'aqua');
       if(i===0)glint(x,y,width+13,.91,'white');
     }
     c.restore();
   }
   if(scene==='entry'){
     const pine=[1092,56,1075,88,1110,81,1062,110,1094,119,1120,127,1148,142,1078,141,1049,151,1088,173,1115,166,1162,187,1157,212,1117,219,1091,212,1066,218,1017,240,1053,253,1086,243,1120,246,1172,253,1190,267,1221,282,1155,291,1113,293,1084,301,1034,312,1004,300,988,316,966,345,1010,351,1038,356,1085,343,1125,358,1174,345,1211,356,1227,382,1195,408,1141,386,1105,403,1053,406,1014,413,956,404,1033,434,1098,437,1196,443];
     const rays=paths('M853 222L938 217L989 188L1060 171L1132 164L972 64L952 64Z');
     return (t,dt,mx,my)=>{
       if(winter){
         vaporTrail(856,251,119,-71,24,t,.76);
         bulbs(pine,t,1.3,25);star(1091,35,27,t);
         for(const [x,y] of [[822,461],[927,432],[1255,424],[706,426],[1316,409]]){
           glow(x,y,61,.38,'warm');gleam(x+1,y+96,6,36,0,.26,'gold');
         }
         const tilt=sin(t*.72)*12;
         glint(1443+tilt,137+tilt*.3,22,.55,'white');glow(1474-tilt*.4,175,9,.56,'ice');
         glow(1445,469,69,.15+.09*sin(t),'aqua',14);
         snow(144,.85);
       }else{
         mask(rays,()=>{
           c.save();c.translate(965,69);c.rotate(.068*sin(t*.62));
           c.globalCompositeOperation='lighter';
           for(let i=0;i<15;i++){
             const off=sin(i*38)*.6,w=.012+(i%4)*.018;
             c.rotate(off);
             const g=c.createLinearGradient(0,0,0,175);
             g.addColorStop(0,'#ffe39842');g.addColorStop(1,'#ffdb7a00');
             poly([[0,0],[w*160,183],[-w*114,183]],g);c.rotate(-off);
           }
           c.restore();
         });
         glow(965,70,146,.37+.15*sin(t*.85),'warm');glint(965,70,72,.72,'white');
         glint(1066+13*sin(t*.76),183-3*sin(t*.76),50,.45,'gold');
         motes(t,758,61,534,466,54);
         for(const [x,y] of [[780,425],[1537,417],[1462,390]])glow(x,y,45,.26+.1*sin(t+x),'warm');
         // Падающие медные листья, вращение вокруг продольной оси.
         for(let i=0;i<7;i++){
           const p=(t*.105+.423*i)%1,theta=t*2.1+i*3.49;
           c.save();c.translate(620+i*62+130*p+26*sin(theta*.75),sin(i)*52+570*p);
           c.rotate(theta*.44+sin(theta)*.67);c.scale(Math.max(.12,abs(cos(theta))),1);
           c.globalAlpha=Math.min(1,6*p,6*(1-p))*.8;
           poly([[0,-10],[5,4],[0,9]],'#aa601e');poly([[0,-10],[-5,1],[0,9]],'#fbc35b');c.restore();
         }
       }
       walkway(t);
       for(const [a,b] of (winter?[[1153,565],[1255,522],[1312,502],[826,634]]:[[944,556],[780,581],[1175,455],[1195,514]])){
         gleam(a,b,13,62,.09,.13+.14*wave(t*1.8+a),'gold');
       }
       if(mx>0&&my>0&&abs(my-470)<100)glow(mx,490,70,.14,'warm',95);
     };
   }
   // Модель служебного микроавтобуса. Корпус, остекление и шины проектируются с учётом касательной к дороге.
   function shuttle(X,Y,theta,scale,alpha,t){
     const u=cos(theta),v=sin(theta),tilt=.43;
     c.save();c.translate(X,Y);c.scale(scale,scale);c.globalAlpha=alpha;
     const pt=(x,y,z)=>[x*u-y*v,(x*v+y*u)*tilt-z];
     const surface=(color,...p)=>poly(p.map(q=>pt(...q)),color);
     const beam=(x,y,z,a,b,d,color,w)=>line(...pt(x,y,z),...pt(a,b,d),color,w);
     const side=u>0?1:-1,end=v>0?1:-1,h=side*7.2;
     const dark='#121525',cream='#ffefc7',paint=winter?'#bb2824':'#c38129';
     for(const m of [-4.6,4.6]){
       c.save();c.scale(1,tilt);c.rotate(theta);
       glow(31,m,21,.43,'gold',6.9);glow(-21,m,10,.44,'red',4);
       c.restore();
     }
     dot(0,0,20,'#170f14a6',5+abs(v)*4);
     for(const sign of [-1,1])for(const w of [-11,11]){
       const p=pt(w,sign*7.3,3);
       dot(...p,3.8*abs(u)+.85,dark,3.9);
       dot(...p,1.9*abs(u)+.3,'#939799',1.8);
       const [a,b]=p;line(a,b,a+1.6*abs(u)*cos(t*6),b+1.6*sin(t*6),'#fff7dd',.6);
     }
     surface(paint,[-17,h,4],[17,h,4],[17,h,11],[13.2,h,18],[-16,h,18],[-17,h,15]);
     surface('#681f22',[17*end,-7,4],[17*end,7,4],[17*end,7,11],[14*end,7,18],[14*end,-7,18],[17*end,-7,11]);
     surface('#1a2c3b',[16.9*end,-6,11],[16.9*end,6,11],[14.5*end,6,16.9],[14.5*end,-6,16.9]);
     beam(16.5*end,-5.7,12.3,14.4*end,5.7,16.4,'#afd6ea70',1.2);
     for(let i=0;i<5;i++){
       let a=i*6-15.5;
       surface('#1e2b3a',[a,h,10],[a+5.25,h,10],[a+5.25,h,16.4],[a,h,16.4]);
       beam(a,h,15.6,a+4.9,h,15.6,cream,1);
       beam(a+.3,h,13.2,a+4.9,h,13.2,'#eeaa44',1.5);
       beam(a+2.6,h,11,a+2.6,h,14,'#482413',1.5);
     }
     beam(-16,h,8.5,16,h,8.5,cream,1.3);
     surface(cream,[-16,-7,18],[14,-7,18],[14,7,18],[-16,7,18]);
     surface('#73684f',[-5,-4,18.3],[6,-4,18.3],[6,4,18.3],[-5,4,18.3]);
     surface('#ddd6c9',[-5,-4,19],[6,-4,19],[6,4,19],[-5,4,19]);
     beam(17*end,6,4.5,17*end,-6,4.5,'#c7bbbb',1.3);
     for(const j of [-5,5]){
       const [x,y]=pt(17*end,j,7);
       dot(x,y,1.3,end===1?'#fffbd9':'#ff6340');
       glow(x,y,7.4,.84,end===1?'gold':'red');
     }
     c.restore();
   }
   function aurora(t){
     c.save();c.globalCompositeOperation='lighter';
     for(let i=0;i<82;i++){
       const x=626+6.6*i,y=119+sin(i*.139+t*.47)*21+sin(i*.28-t*.54)*9;
       const h=84+32*sin(t*.58+i*.2)+4*sin(t*1.1+i*3.48);
       const r=wave(i*.085+.68*t),g=c.createLinearGradient(x,y+24,x+9,y-h);
       g.addColorStop(0,'#1bcdc300');g.addColorStop(.24,'#45e9c2a8');
       g.addColorStop(.56,'#5892e982');g.addColorStop(1,'#c184ff00');
       c.globalAlpha=sin(Math.PI*i/82)**2*(.11+.48*r*r)*(.8+.2*sin(i*8.74+.75*t));
       poly([[x,y+24],[x+10,y+24],[x+19,y-h],[x+9,y-h]],g);
     }
     c.restore();
   }
   if(scene==='office'){
     const sky=paths('M646 96L841 67V190L646 245Z M865 64L1111 43V117L1063 181H865Z M697 23L845 0V50L671 76Z M865 0H1110V26L865 47Z');
     const yard=paths('M445 0H1600V315L1587 456L1534 472L1429 488L1360 497L1160 495L885 466L568 440L445 421Z');
     const road=winter?[[1299,418,1412,475,1342,509,900,451],[900,451,875,434,944,412,886,401]]:
       [[1564,401,1332,476,1405,426,1320,454],[1320,454,1239,476,1169,496,1113,520]];
     const snowRoad=paths('M1280 411L1405 425L1391 478L1357 495L1305 494L1310 477L1334 460L1321 440Z M1206 476L953 453L930 421L934 400L890 394L891 421L859 448L953 474L1157 493Z');
     const lit=[957,382,998,431,1015,426,1041,430,1056,448,709,417,744,413,748,402,666,367,684,369,807,356,1127,338,1176,341,1192,338,1215,332,1359,354,1414,409,1435,415,1467,229,1229,249,1293,236,1324,240,1360,234,1215,290,1256,286,1268,283];
     const rig=[883,345,969,316,1002,329,1032,353,1067,353,1140,344,1209,387,1236,396,1260,400,1290,404,1312,410,1345,419,1375,436,1431,405,1463,390,1541,373];
     return (t,dt,mx)=>{
       if(winter){
         mask(sky,()=>aurora(t));
         vaporTrail(1089,129,111,-113,36,t,.72);vaporTrail(1210,132,89,-66,23,t*1.13,.77);
         vaporTrail(951,205,61,-42,17,t*.91,.72);vaporTrail(835,244,27,-25,9,t,.69);
         bulbs(lit,t,.85,19);
         star(861,305,11,t);bulbs([855,342,871,355,844,375,861,371,863,390,871,388,877,401,838,396,856,410],t,1,14);
         bulbs([1398,43,1555,20,1576,146,1313,23,1236,18],t,.81,26);
         for(let j=0;j<12;j++)glint(890+46*j,469+sin(j*.175)*22,6,wave(t*1.4+j)**4*.65,'ice');
       }else{
         vaporTrail(825,233,129,-58,17,t,.43);
         vaporTrail(1414,224,70,-40,15,t*1.14,.42);
         glow(1472,121,112,.17+.06*sin(t),'warm');bulbs(rig,t,.79,26);
         glint(1151,207,16,.68,'gold');
         gleam(1083+14*sin(.85*t),424,5.5,50,0,.4);
         gleam(1167+13*sin(.85*t),423,5.5,63,0,.43);
         motes(t,808,25,686,455,29);
       }
       const drive=(p)=>{
         const at=q=>q<.58?points(road[0],q/.58):points(road[1],(q-.58)/.42);
         const [x,y]=at(p),[a,b]=at(p+.001);
         const opacity=smooth(Math.min(p,1-p)*11);
         shuttle(x,y,Math.atan2((b-y)/.43,a-x),winter?.68+(y-409)*.002:.62+(y-395)*.003,opacity,t);
       };
       if(winter){
         mask(snowRoad,()=>{drive((t*.092+.092)%1);drive((t*.092+.804)%1);});
         mask(yard,()=>snow(139,.7));
       }else drive((t*.088+.465)%1);
       const shine=mx>0?mx:1080+425*sin(t*.46);
       const base=winter?505+(shine-935)*.063:459+(shine-701)*.35;
       gleam(shine,base,107,13,winter?.052:.35,.38);
       glint(shine,base,14,.84);
     };
   }
   function metal(x,w,colors){
     const g=c.createLinearGradient(x,0,x+w,0);
     for(const [p,shade] of colors)g.addColorStop(p,shade);
     return g;
   }
   function shafts(x,y,r,angle,alpha){
     c.save();c.translate(x,y);c.rotate(angle);
     const beam=c.createLinearGradient(0,0,0,r);
     beam.addColorStop(0,'rgba(255,215,132,'+alpha+')');beam.addColorStop(1,'#ffb74a00');
     poly([[-26,0],[22,0],[r*.4,r],[-r*.4,r]],beam);c.restore();
   }
   if(scene==='workshop'){
     const windowGlass=paths('M646 1H665V306H646Z M721 0H830V309H721Z M835 0L1018 37V306H835Z M1059 64L1176 107V194H1059Z');
     const zone=paths('M939 307L1178 296V405L939 412Z');
     const amber=metal(-12,24,[[0,'#2f1504'],[.11,'#974b0b'],[.26,'#ffbb36'],[.41,'#ffe7a7'],[.58,'#ed930c'],[1,'#4e2204']]);
     const steel=metal(-10,20,[[0,'#1a1311'],[.18,'#806c50'],[.26,'#f3ded0'],[.45,'#655f60'],[.68,'#27282d'],[.83,'#fcf3dc'],[1,'#4e423a']]);
     const guard=paths('M903 309L1193 294L1193 317L904 331Z');
     function gripper(t){
       const cycle=(t+.42)%6.8;
       const down=smooth((cycle-.36)/1.44)-smooth((cycle-3.19)/1.43);
       const turn=smooth((cycle-2)/.71)-smooth((cycle-5.22)/.8);
       const extent=down*(winter?37:16);
       const closing=smooth((cycle-1.6)/.48)-smooth((cycle-2.84)/.46);
       c.save();c.translate(winter?1102:1105,winter?312:269);
       c.fillStyle=steel;c.fillRect(-10,-5,20,extent+7);
       c.translate(0,extent);
       c.fillStyle=amber;c.fillRect(-12,0,24,8);
       dot(0,8,12,'#2b1d0c',2.4);
       c.fillStyle=steel;c.fillRect(-10,8,20,6);
       dot(0,14,10,'#191a1c',3.3);
       c.scale(winter?.73:1,winter?.92:1);
       const width=36-13*closing;
       c.fillStyle='#252424';c.fillRect(-width,12,2*width,6);
       line(-width,13,width,14,'#ebe2d3',1.2);
       for(const side of [-1,1]){
         c.save();c.translate(side*width,11);
         c.fillStyle=steel;c.fillRect(-6,0,12,10);
         c.fillStyle='#292522';c.fillRect(-3,9,6,9);
         dot(0,5,2.4,'#14161d');dot(-.4,4.6,1.3,'#c7c2ae');
         line(2,9,2,18,'#97816c',1);c.restore();
       }
       if(winter){
         const p=1+turn*TAU;
         dot(0,23,21,'#19191a',6);
         c.fillStyle=steel;c.fillRect(-20,17,40,6);
         dot(0,17,21,'#bea47a',6);dot(0,17,12,'#302b25',4);
         for(let j=0;j<7;j++)dot(17*cos(p+j*TAU/7),17+4.8*sin(p+j*TAU/7),1.7,'#25272a',1);
         glint(15*sin(p),17,9,.64,'gold');
       }
       c.restore();
       if(winter){
         // Сетка всегда перед механикой. Ничто не пересекает границу ограждения.
         mask(zone,()=>{
           for(let j=0;j<=7;j++){
             const x=1060+12.6*j;
             line(x,300,x-1,389,'#423019b8',1.8);line(x+1,300,x,389,'#cb964b',1.2);
           }
           for(let j=0;j<7;j++)line(1058,310+j*11.6,1151,306+j*11.6,'#ac793e',1.25);
         });
         c.save();c.clip(guard);
         line(1047,305,1186,298,'#492707',7);line(1047,304,1186,297,'#de9018',5);
         line(1047,302,1186,295,'#ffe498',1.4);c.restore();
       }
       const elbow=winter?[1226,203]:[1149,166];
       const a=-1.5+turn*1.9+down*.45;
       glint(elbow[0]+16*cos(a),elbow[1]+16*sin(a),14,.28+.36*closing,'gold');
       glow(1102,310+extent,38,.14+.3*closing,'gold');
     }
     return (t)=>{
       if(winter){
         mask(windowGlass,()=>snow(147,1.3));
         glow(869,82,94,.21+.05*sin(.93*t),'ice');
         star(801,147,14,t);
         bulbs([785,177,803,177,829,193,812,205,784,210,792,237,775,246,814,240,832,252,798,266,782,283,768,301,823,288],t,.81,19);
         bulbs([1461,70,1484,18,1564,22,1554,114],t,.78,56);
         const drift=sin(.7*t)*.016;
         shafts(1088,43,265,drift,.19);shafts(1214,125,155,-.13+drift,.23);
         glow(1088,41,90,.32,'warm');glow(1215,125,59,.25,'warm');
         gleam(1087,581,12,56,.19,.23+.08*sin(t));
         gleam(920,563,24,65,.25,.13+.04*sin(t+.6),'ice');
       }else{
         shafts(1274,28,525,1+.03*sin(t*.4),.117);
         shafts(1439,32,552,.99+.04*sin(.43*t),.088);
         glow(1077,163,137,.12+.043*cos(t*.85),'warm');
         glint(1171+48*wave(t),153-14*wave(t),20,.43,'gold');
         gleam(940,594,63,18,-.34,.16+.08*cos(t*1.4));
       }
       gripper(t);motes(t,789,61,445,286,50);
       const light=wave(.76*t);
       const u=(winter?704:612)+787*light;
       glint(u,winter?331-(u-710)*.065:329+(u-850)*.008,20,.36,'gold');
       gleam(u,winter?567:590,98,8,.075,.22);
     };
   }
   const glass=paths(winter?
     'M1169 430Q1174 400 1293 414Q1450 418 1465 451L1450 511Q1443 551 1350 526Q1329 467 1307 464Q1282 460 1247 513Q1206 530 1173 498Z':
     'M1029 427Q1034 408 1157 436L1295 457L1288 537Q1242 572 1160 544L1138 494Q1129 462 1109 469Q1092 475 1075 531Q1025 529 1029 487Z');
   const helmet=paths(winter?
     'M1108 354Q1132 168 1285 163Q1454 151 1495 338L1516 408L1435 378L1071 402Z':
     'M1068 358C1068 201 1196 107 1303 116Q1456 131 1493 291L1536 375Q1457 326 1304 396L1219 431L1004 408Z');
   const pane=paths('M535 0H772V321L536 343Z M788 0H957V25H924L879 66L927 106L963 99L993 159L855 221L824 281L809 336L788 331Z M961 0H1104V258L1026 181L951 178L1008 135Z');
   const left=paths(winter?'M834 408Q821 288 915 275L881 376Z M947 373Q954 290 1021 287L1062 312L1045 387L1017 375Z':
     'M768 322Q771 206 853 213L818 329Z M909 339Q907 168 1007 218L1042 275L1022 388Z');
   function sheen(path,position,w,h,tint,strength){
     mask(path,()=>{
       const g=c.createLinearGradient(position-w,0,position+w,h*.48);
       for(const [u,a] of [[0,0],[.26,.05],[.45,.37],[.463,.16],[.52,.23],[.62,.075],[1,0]])g.addColorStop(u,'rgba('+tint+','+a*strength+')');
       c.fillStyle=g;c.fillRect(600,0,1000,668);
     });
   }
   return (t,dt,mx,my)=>{
     const view=wave(.66*t-1.7),d=mx>690?mx:780+908*view,scan=mx>690?mx:685+1110*view;
     if(winter){
       mask(pane,()=>snow(115,1.07));
       bulbs([950,33,1085,127,1218,19,1398,120,1465,47,1528,24,1541,58,1503,244,1566,329,1587,213],t,1,39);
       glow(1357,252,182,.079+.045*cos(t),'gold',134);
       // Золотая канитель и два разных материала шаров.
       glint(1266+13*sin(.96*t),44,10,.63,'gold');glint(1502+11*sin(.96*t),92,31,.74,'white');
       gleam(1487,141+11*sin(t*.86),9,23,-.27,.25,'ice');
       glint(980+46*view,438,17,.64,'gold');
       glow(1496,491,82,.12+.078*sin(t*1.2),'warm',31);
     }else{
       shafts(467,29,561,-1+sin(t*.72)*.04,.062);motes(t,522,0,570,366,33);
       glow(1192,235,156,.11+.045*sin(t),'ice');
       gleam(1202,573,11,45,-.27,.14+.13*sin(t),'aqua');
     }
     sheen(helmet,d,110,160,'255,244,223',.74);sheen(left,scan,94,152,'145,225,255',1.2);
     mask(glass,()=>{
       const a=winter?1155:1025;
       for(let i=0;i<5;i++){
         const q=scan-31*i;
         gleam(q,465,9+i*2,76,.28,.45-i*.064,i%2?'gold':'ice');
       }
       const b=wave(t*1.1);
       glint(a+267*b,457+13*sin(t),19,.75,'white');
       glow(a+130,490,127,.15*b,'aqua',48);
     });
     if(mx>0&&my>0)mask(helmet,()=>glow(mx,my,76,.24,'white'));
     for(const [x,y] of (winter?[[1150,348],[1345,379],[1303,413],[1466,439],[928,205]]:[[1041,424],[1296,295],[1449,343],[1187,451],[1027,216]])){
       glint(x,y,24,pulse((x-d),73)*.82,'white');
     }
   };
 };
})();
