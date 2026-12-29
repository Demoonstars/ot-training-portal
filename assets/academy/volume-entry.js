import {pine} from './volume-base.js';
import {texture,random} from './volume-kit.js';
export function build(k){
 const {root,box,ball,mat,mesh,cyl,group,tube,lamp,shadow,label,T,winter,lite,animate}=k;
 const rng=random(129),steel=mat(0xb3c3cf,.81,.29),iron=mat(0x243647,.72,.41),light=mat(0x8c979e,.51,.5);
 const zinc=mat(0x8795a5,.78,.26),gold=mat(0xfbbc23,.42,.3),white=mat(0xf9f6e8,.06,.65),red=mat(0xbe291d,.12,.48);
 const paint=mat(0x415767,.53,.42),panel=mat(0x132d30,.21,.33);
 const glow=mat(0xffe6a2,.1,.4,{emissive:0xffae41,emissiveIntensity:2});
 const glass=mat(0x8ed8eb,.37,.22,{transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
 function grain(w,h,color,bump,spread,tracks=false){
   const map=texture(w,h,(c,w,h)=>{
     const img=c.createImageData(w,h);
     for(let j=0;j<h;j++)for(let i=0;i<w;i++){
       const t=4*(j*w+i),u=i/w;
       const tread=tracks?Math.max(0,1-Math.abs(Math.abs(u-.5)-.248)*10):0;
       const l=230-(rng()-.14)*spread-tread*(21+6*Math.cos(.3*j+Math.abs(i-w*.5)*.8));
       img.data[t]=img.data[t+1]=img.data[t+2]=l;img.data[t+3]=255;
     }
     c.putImageData(img,0,0);
   });
   return mat(color,.04,tracks?.69:.83,{map,bumpMap:map,bumpScale:bump});
 }
 const snow=grain(160,160,0xf3faff,.006,24);
 const stone=grain(96,96,0xa9a59e,.006,43),turf=grain(200,350,0x457a39,.025,67);
 function bolt(x,y,z){cyl(root,zinc,x,y,z,.027,.02,.027,6).rotation.x=Math.PI/2;}
 // Проезд, трап и площадка из отдельных плит. Разметка со стороны клумбы заканчивается у бордюра.
 const road=grain(344,780,0x434b54,.011,66,true);
 box(root,road,1.3,.005,0,2.52,.025,6.6);
 for(let i=0;i<8;i++)for(let j=0;j<10;j++)box(root,stone,-4.75+i*.635,.056,-2.98+j*.66,.628,.116,.651,.014);
 for(const x of [.04,2.57]){
   box(root,stone,x,.074,0,.115,.15,6.59,.015);
   for(const z of [-1.57,2.97])box(root,gold,x+Math.sign(1.3-x)*.12,.021,z,.05,.009,z<0?3.29:.61);
 }
 for(let i=0;i<6;i++)box(root,white,.37+i*.37,.021,1.87,.197,.008,1.14);
 box(root,iron,1.31,.026,-2.65,2.24,.018,.22);
 for(let j=0;j<39;j++)box(root,light,.24+.056*j,.037,-2.65,.029,.008,.214);
 box(root,winter?snow:turf,3.88,.08,0,2.44,.14,6.49,.045);

 // Тени под подошвами и ореолы от тёплых фонарей на брусчатке.
 shadow(root,-1.37,.117,-1.12,3.8,4.35,.86);
 for(const x of [-4.834,-3.813,-2.792])shadow(root,x,.117,.066,.74,1.43,.95);
 for(const x of [-.336,2.939])for(const z of [.68,2.927]){
   const m=new T.MeshBasicMaterial({map:k.dot,color:0xff9f40,transparent:true,opacity:.256,blending:T.AdditiveBlending,depthWrite:false});
   mesh(root,new T.PlaneGeometry(1.27,1.42),m,x,x<0?.12:.153,z).rotation.x=-Math.PI*.5;
 }
 // Корпус КПП, вентилируемая облицовка, приёмное окно и стол дежурного.
 const x0=-1.38,z0=-1.24;
 box(root,iron,x0,.644,z0,2.38,1.05,2.66);
 for(const s of [-1,1]){
   for(let j=0;j<3;j++){
     box(root,light,x0+(j-1)*.79,.638,z0+1.342*s,.771,.98,.038,.012);
     box(root,light,x0+1.202*s,.638,z0+(j-1)*.88,.045,.984,.865,.012);
   }
   for(const x of [-2.49,-.27]){
     box(root,iron,x,1.88,z0+s*1.268,.123,1.64,.15,.014);
     bolt(x,2.47,z0+1.35);
   }
   box(root,glass,x0,1.89,z0+s*1.238,2.13,1.31,.021);
   box(root,glass,x0+s*1.125,1.89,z0,.023,1.31,2.43);
   for(const y of [1.197,2.55]){
     box(root,paint,x0,y,z0+s*1.26,2.38,.096,.112);
     box(root,paint,x0+s*1.142,y,z0,.102,.096,2.46);
   }
   box(root,iron,x0+1.15*s,1.87,z0,.081,1.46,.065);
   box(root,iron,x0,1.87,z0+1.27*s,.048,1.46,.08);
 }
 box(root,paint,x0,2.71,z0,2.57,.29,2.87,.048);
 box(root,iron,x0,2.87,z0,2.45,.055,2.74,.016);
 for(let i=0;i<16;i++)box(root,light,-2.54+.154*i,2.916,z0,.019,.052,2.67);
 if(winter)box(root,snow,x0,2.956,z0,2.52,.084,2.83,.038);
 label(root,'ПРОХОДНАЯ',x0,2.727,.203,1.73,.226,'#fff6dd','#254550');
 box(root,0x985e33,-1.34,1.255,-.42,1.95,.067,.49,.023);
 box(root,iron,-1.79,1.445,-.437,.109,.32,.11);
 box(root,iron,-1.79,1.678,-.405,.685,.414,.059,.02).rotation.y=-.18;
 label(root,'КПП   01',-.778,1.441,-.28,.586,.264,'#d7f0eb','#203035');
 for(let i=0;i<4;i++)box(root,i%2?white:0x19967c,-.948,1.316+i*.032,-.531,.33,.032,.24).rotation.y=.11*i;
 box(root,0x482f22,-1.39,1.55,-1.65,.61,.173,.59,.07);
 box(root,0x482f22,-1.39,1.79,-1.918,.61,.56,.154,.059);
 for(let i=0;i<6;i++)box(root,0xd4b488,-2.22+i*.332,1.853,-2.35,.126,1.35,.049).rotation.y=.4;
 if(!lite){const desk=new T.PointLight(0xffbf60,4.3,3);desk.position.set(-1.22,2.185,-.869);root.add(desk);}
 box(root,glow,x0,2.5,-.344,1.54,.038,.118);
 lamp(root,x0,2.4,-.071,0xffb64a,1.37);
 // Козырёк, считыватели, поворотные штанги и камеры.
 for(const x of [-4.94,-2.676]){
   box(root,paint,x,1.231,-.207,.099,2.25,.134);
   box(root,steel,x,.198,-.207,.224,.19,.228,.02);
 }
 box(root,paint,-3.81,2.405,-.404,2.57,.167,1.97,.047);
 for(let j=0;j<10;j++)box(root,iron,-4.917+j*.246,2.503,-.406,.049,.043,1.91);
 if(winter)box(root,snow,-3.81,2.548,-.406,2.55,.085,1.928,.036);
 for(let i=0;i<3;i++){
   const x=-4.834+i*1.021;
   box(root,iron,x,.18,.074,.29,.12,.898,.037);
   box(root,steel,x,.718,.074,.244,1.047,.852,.075);
   box(root,iron,x,1.246,.076,.25,.072,.77,.033);
   box(root,panel,x,1.287,.242,.172,.028,.265,.01);
   for(let j=0;j<3;j++)box(root,0x46c9b9,x,1.304,.193+j*.049,.056+j*.025,.006,.014);
   label(root,'↑',x,.968,.503,.163,.225,'#71ffbb','#172c2a');
   bolt(x,.553,.501);
   if(i===2)break;
   box(root,glow,x+.5,2.296,.101,.55,.038,.133);
   lamp(root,x+.5,2.197,.18,0xffba57,.69);
   cyl(root,iron,x+.169,.871,.029,.113,.1).rotation.z=Math.PI/2;
   for(let j=0;j<3;j++){
     const a=j*Math.PI*2/3-.16;
     tube(root,steel,[[x+.2,.87,.03],[x+.318,.87+.185*Math.sin(a),.03+.185*Math.cos(a)],[x+.778,.87+.202*Math.sin(a),.03+.202*Math.cos(a)]],.026);
   }
 }
 shadow(root,-3.85,.126,-.08,3.4,2.39,.66);
 const cam=group(root,-2.361,2.519,.25);cam.rotation.y=-.42;cam.rotation.x=.355;
 box(cam,steel,0,0,0,.198,.155,.44,.038);
 cyl(cam,iron,0,0,.226,.069,.086).rotation.x=Math.PI/2;
 cyl(cam,0x15344a,0,0,.274,.048,.015).rotation.x=Math.PI/2;
 // Привод закрытого шлагбаума, светоотражатели и тумбы освещения.
 box(root,gold,.19,.623,-.68,.289,1.213,.45,.046);
 box(root,paint,.19,.157,-.68,.354,.31,.492,.013);
 box(root,iron,.19,1.24,-.68,.318,.078,.446,.016);
 box(root,white,1.35,1.027,-.414,2.344,.119,.078,.016);
 for(let i=0;i<5;i++)box(root,red,.445+i*.46,1.027,-.414,.22,.121,.081);
 cyl(root,iron,.19,1.023,-.396,.09,.126).rotation.x=Math.PI/2;
 bolt(.19,1.024,-.323);
 for(const x of [-.336,2.939])for(const z of [.68,2.927]){
   cyl(root,iron,x,.48,z,.071,.73,.079);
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
 for(const x of [-.367,.367])cyl(stand,zinc,x,.88,0,.037,1.63);
 box(stand,steel,0,1.57,0,1.17,1.17,.085,.035);
 mesh(stand,new T.PlaneGeometry(1.118,1.118),mat(0xffffff,.07,.63,{map:sign}),0,1.57,.044);
 if(winter)box(stand,snow,0,2.162,0,1.163,.044,.108,.019);
 for(const [x,z,h] of [[3.93,-1.84,3.54],[3.18,-.34,2.039],[4.548,-.48,2.289]]){
   shadow(root,x,.164,z,1.87,1.571,.72);pine(k,root,x,.152,z,h,h>3);
 }
 for(const s of [-1,1])for(let i=0;i<10;i++){
   const x=(s<0?-4.707:3.294)+.135*i,z=2.932+.12*Math.sin(i*1.325);
   ball(root,0x294a2e,x,.226,z,.149,.12+rng()*.1,.18);
   if(winter)ball(root,snow,x,.47,z,.146,.069,.151);
 }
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
 // Флюгер с тремя полусферическими чашками на крыше.
 const post=group(root,-.681,3.012,-1.951);
 cyl(post,iron,0,.21,0,.034,.51);cyl(post,steel,0,.023,0,.119,.071);
 const rotor=group(post,0,.51,0);rotor.userData.dynamic=true;
 cyl(rotor,iron,0,0,0,.063,.133);
 for(let i=0;i<3;i++){
   const arm=group(rotor);arm.rotation.y=i*Math.PI*2/3;
   box(arm,steel,.184,0,0,.369,.028,.028);
   mesh(arm,new T.SphereGeometry(.083,12,8,0,Math.PI),mat(0x243b51,.65,.32,{side:T.DoubleSide}),.374,0,0);
 }
 animate((t,dt)=>{rotor.rotation.y+=dt*(2.166+.587*Math.sin(t*.92));});
 return {center:[0,1.14,0],azimuth:.172,elevation:.471,points:[
   {target:[-3.772,1.09,.169],distance:4.584,azimuth:.178,elevation:.223},
   {target:[1.49,.19,1.448],distance:6.115,azimuth:-.388,elevation:1.021},
   {target:[4.04,1.564,1.63],distance:3.464,azimuth:-.218,elevation:.166}
 ]};
}
