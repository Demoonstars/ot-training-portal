// Осмотр ячейки перед пуском. Манипулятор и инструмент остаются неподвижными.
// Поворот и приближение не изменяют состояние ограждения, блокировки или привода.
export function build(kit){
 const {T,root,group,box,cyl,tube,mat,mesh,shadow,label,lamp,animate,winter,lite}=kit;
 const pi=Math.PI,tau=2*pi;
 let seed=2147;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function surface(w,h,paint){
   const image=document.createElement('canvas');
   image.width=w;image.height=h;
   paint(image.getContext('2d'),w,h);
   const tex=new T.CanvasTexture(image);
   tex.wrapS=tex.wrapT=T.RepeatWrapping;
   tex.anisotropy=lite?1:4;
   tex.colorSpace=T.SRGBColorSpace;
   return tex;
 }
 // Три масштаба фактуры. Царапины меняют отражение и шероховатость вместе с цветом.
 const size=lite?128:384;
 function finish(kind){
   return surface(size,size,(a,w,h)=>{
     const pixels=a.createImageData(w,h),data=pixels.data;
     for(let v=0;v<h;v++){
       const streak=kind==='steel'?rand()*22:0;
       let line=rand();
       for(let u=0;u<w;u++){
         if(rand()<.072)line=rand();
         const i=(u+v*w)*4,t=kind==='steel'?streak+line*14+rand()*12:kind==='rubber'?rand()*56:rand()*25;
         data[i]=data[i+1]=data[i+2]=255-t;data[i+3]=255;
       }
     }
     a.putImageData(pixels,0,0);
     if(kind==='rubber')return;
     a.lineCap='round';
     for(let i=0;i<w*.22;i++){
       const x=rand()*w,y=rand()*h,length=rand()**3*w*.083+1;
       const dy=kind==='steel'?rand()-.5:(rand()-.5)*length;
       for(let j=0;j<2;j++){
         a.strokeStyle=j?'#412d1f45':'#ffffffcc';a.lineWidth=.48+rand()*.66;
         a.beginPath();a.moveTo(x,y+j);a.lineTo(x+length,y+j+dy);a.stroke();
       }
     }
   });
 }
 const grain=finish('paint'),brushed=finish('steel'),gum=finish('rubber');
 const texture=(map,bumpScale)=>lite?{map}:{map,roughnessMap:map,bumpMap:map,bumpScale};
 const painted=(color,m=.22,r=.426)=>mat(color,m,r,texture(grain,.0028));
 const orange=painted(0xff7214),lip=painted(0xff9a32),burnt=painted(0xb03d0e);
 const gold=painted(0xffb521,.23,.42),red=painted(0xef3114,.1,.32);
 const alloy=(color,m,r)=>mat(color,lite?m*.76:m,r,texture(brushed,.0011));
 const metal=alloy(0xc3cdd3,.81,.45),bright=alloy(0xecefe9,.84,.27);
 const anodized=alloy(0x738695,.68,.52),iron=alloy(0x414f5d,.63,.46);
 const carbon=mat(0x1d242f,.41,.42),rubber=mat(0x1b2029,.05,.79,texture(gum,.0023)),wire=mat(0x262e37,.41,.42);
 const nickel=alloy(0xd7b361,.67,.4);
 const dark=mat(0x050c15,.13,.69),cyan=mat(0x298cab,.31,.36);
 const led=mat(0xffdea6,.14,.24,{emissive:0xffb862,emissiveIntensity:1.55});
 const indicator=mat(0x8ddbef,.06,.24,{emissive:0x42caff,emissiveIntensity:.7});
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const disk=(p,m,x,y,z,r,d,n=24)=>{
   const a=cyl(p,m,x,y,z,r,d,r,n);a.rotation.x=pi/2;return a;
 };
 const bar=(p,m,a,b,r,n=10)=>{
   const start=V(...a),end=V(...b),v=end.clone().sub(start);
   const mid=start.lerp(end,.5),part=cyl(p,m,mid.x,mid.y,mid.z,r,v.length(),r,n);
   part.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());
   return part;
 };
 const grid=(p,m,x,y,z,w,h,pitch,t=.014,dented=false)=>{
   const countX=Math.round(w/pitch),countY=Math.round(h/pitch);
   // Локальное смятие сварной сетки на левой створке. Одна деформация для обоих направлений.
   const dent=(u,v)=>{
     const a=Math.max(0,1-Math.hypot((u-.11)/.264,(v-.404)/.341));
     return [x+u-.112*a,y+v-.119*a,z+.195*a];
   };
   function bent(points){
     const curve=new T.CatmullRomCurve3(points.map(q=>V(...q)));
     mesh(p,new T.TubeGeometry(curve,points.length*2,t*.59,5),m);
   }
   for(let j=1;j<countX;j++){
     const u=w*(j/countX-.5);
     if(dented&&Math.abs(u-.11)<.264)bent(Array.from({length:17},(_,i)=>dent(u,h*(i/16-.5))));
     else box(p,m,x+u,y,z,t,h,t);
   }
   for(let j=1;j<countY;j++){
     const v=h*(j/countY-.5);
     if(dented&&Math.abs(v-.404)<.341)bent(Array.from({length:10},(_,i)=>dent(w*(i/9-.5),v)));
     else box(p,m,x,y+v,z-t*.84,w,t,t);
   }
 };
 // Один профиль для всех стальных винтов с фаской, внутренним шестигранником и гнездом.
 const turned=(profile,sides)=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),sides);
 let headShape;
 function bolt(p,x,y,z,r=.035,ax='z'){
   const part=group(p,x,y,z);
   if(ax==='z')part.rotation.x=pi/2;
   if(ax==='-z')part.rotation.x=-pi/2;
   if(ax==='x')part.rotation.z=-pi/2;
   if(ax==='-x')part.rotation.z=pi/2;
   cyl(part,iron,0,r*.12,0,1.43*r,.26*r,1.43*r,lite?8:14);
   if(lite){
     cyl(part,metal,0,r*.48,0,r,r*.75,r,6);
     return;
   }
   if(!headShape){
     headShape=turned([[1,.21],[1,.77],[.867,.91],[.54,.91],[.448,.812],[.448,.34]],6).toNonIndexed();
     headShape.computeVertexNormals();
   }
   const head=mesh(part,headShape,metal);
   head.scale.setScalar(r);head.rotation.y=rand()*pi;
   cyl(part,dark,0,r*.344,0,r*.49,r*.02,r*.49,9);
 }
 // Многослойный силовой рукав. Изменяем радиус колец одной сетки вместо сотен тороидов.
 function loom(p,points,r){
   const curve=new T.CatmullRomCurve3(points.map(q=>V(...q)));
   const n=Math.ceil(curve.getLength()/(lite?.046:.031))*2,s=lite?8:12;
   const g=new T.TubeGeometry(curve,n,r,s,false);
   const a=g.attributes.position,b=g.attributes.normal;
   for(let i=1;i<n;i+=2)for(let k=i*(s+1);k<(i+1)*(s+1);k++){
     const v=V(a.getX(k),a.getY(k),a.getZ(k));
     v.addScaledVector(V(b.getX(k),b.getY(k),b.getZ(k)),-r*.19);
     a.setXYZ(k,v.x,v.y,v.z);
   }
   g.computeVertexNormals();
   mesh(p,g,rubber);
 }
 function edge(p,points,material,d,thickness=.016){
   const path=new T.Shape();
   points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));
   path.closePath();
   return mesh(p,new T.ExtrudeGeometry(path,{depth:d,bevelSegments:lite?1:2,bevelSize:thickness,bevelThickness:thickness,curveSegments:4}),material,0,0,-d/2);
 }
 const striped=surface(128,64,(ctx,w,h)=>{
   ctx.fillStyle='#24272a';ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffbc20';
   ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(w/2,h);ctx.lineTo(w,0);ctx.lineTo(w/2,0);ctx.fill();
   for(let i=0;i<450;i++){
     ctx.fillStyle=i%2?'#b0a38b51':'#1819264a';
     ctx.fillRect(rand()*w,rand()*h,rand()*6,.33+rand()*1.4);
   }
 });
 function stripe(p,x,z,len,angle=0,y=.007){
   const geom=new T.PlaneGeometry(len,.18);
   const uv=geom.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*len/.40);
   const part=mesh(p,geom,tape,x,y,z);
   part.rotation.order='YXZ';part.rotation.y=angle;part.rotation.x=-pi/2;
 }
 const tape=mat(0xffffff,.07,.63,{map:striped});
 const plate=surface(128,128,(c,w,h)=>{
   c.fillStyle='#5b6872';c.fillRect(0,0,w,h);
   for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){
     c.save();c.translate(i*32,j*32);c.rotate((i+j)%2?pi/4:-pi/4);
     c.beginPath();c.ellipse(0,0,3.8,12.4,0,0,tau);c.fillStyle='#1b2835';c.fill();
     c.beginPath();c.ellipse(-1.6,-1.7,3.5,12,0,0,tau);c.fillStyle='#94a4b3';c.fill();c.restore();
   }
   for(let i=0;i<600;i++){
     c.fillStyle='#e2f5ff22';c.fillRect(rand()*w,rand()*h,rand()*6,.75);
   }
 });
 plate.repeat.set(5,4);
 const tread=mat(0xffffff,.65,.53,{map:plate,bumpMap:plate,bumpScale:.009});
 // Рама основания, сервисный канал сзади и предупреждающие полосы на полу.
 box(root,iron,-1.62,.052,-.38,2.52,.096,2.02,.024);
 mesh(root,new T.PlaneGeometry(2.42,1.92),tread,-1.62,.101,-.38).rotation.x=-pi/2;
 shadow(root,-1.62,.012,-.38,3.6,2.9,.71);
 for(const x of [-2.74,-.50])for(const z of [.48,-1.24])bolt(root,x,.103,z,.054,'y');
 stripe(root,-.26,2.85,8.35);
 stripe(root,-4.58,-.06,5.75,pi/2);
 stripe(root,4.03,-.57,4.53,pi/2);
 stripe(root,-.36,1.04,5.78);
 for(const x of [-3.34,2.63])stripe(root,x,-.36,2.98,pi/2);
 box(root,iron,-.29,.073,-2.14,7.09,.144,.24,.02);
 for(let i=0;i<18;i++)box(root,metal,-3.65+i*.393,.149,-2.14,.36,.011,.197);
 // Поворотное основание с фланцами, анкерами, маслёнками и линией разъёма.
 const pedestal=group(root,-1.62,.11,-.38);
 for(const [m,y,r,h,rb=r] of [
   [carbon,.064,.884,.128],[anodized,.14,.82,.044],[iron,.31,.686,.35,.768],
   [carbon,.486,.72,.066],[metal,.53,.713,.025],[dark,.58,.684,.074],
   [orange,.65,.731,.08],[lip,.697,.721,.025],[orange,.796,.47,.18,.592]
 ])cyl(pedestal,m,0,y,0,r,h,rb,lite?24:48);
 for(let j=0;j<12;j++){
   const a=j*pi/6;
   bolt(pedestal,.814*Math.sin(a),.128,.814*Math.cos(a),.045,'y');
   bolt(pedestal,.653*Math.sin(a),.715,.653*Math.cos(a),.027,'y');
 }
 box(pedestal,carbon,-.65,.308,.21,.23,.3,.38,.032);
 for(const z of [.13,.29])bar(pedestal,metal,[-.76,.308,z],[-.832,.308,z],.061,6);
 box(pedestal,anodized,0,.316,.745,.35,.17,.026);
 label(pedestal,'R–06',0,.316,.761,.30,.141,'#c9e6ef','#1b2634');
 for(const z of [-.29,.29]){
   const yoke=group(pedestal,0,0,z);
   edge(yoke,[[-.468,.786],[.463,.786],[.325,1.568],[-.312,1.568]],orange,.19,.042);
   edge(group(yoke,0,0,.112),[[-.34,.9],[.335,.9],[.282,1.037],[-.28,1.037]],burnt,.025);
 }
 const z0=-.38,A=[-1.62,1.66],B=[-.81,4.045],C=[1.43,3.675];
 // Анодированный шильдик с лазерной маркировкой. Обозначение относится к модели.
 const badge=surface(lite?256:512,lite?64:128,(c,w,h)=>{
   c.scale(w/512,h/128);
   const strip=c.createLinearGradient(0,0,0,128);
   for(const [p,v] of [[0,'#1b2736'],[.46,'#3f4c57'],[.54,'#303c45'],[1,'#101722']])strip.addColorStop(p,v);
   c.fillStyle=strip;c.fillRect(0,0,512,128);
   c.lineWidth=2;c.strokeStyle='#c2cdda';c.strokeRect(4,4,504,120);
   c.fillStyle='#dae5e7';c.font='bold 54px Arial';c.fillText('МР–06',31,69);
   c.font='bold 26px Arial';c.fillText('МАКЕТ',34,102);
   c.fillStyle='#ffc351';c.fillRect(231,17,5,94);
   c.fillStyle='#e2ebf5';c.font='bold 30px Arial';c.fillText('РЕДУКТОР',255,56);
   c.font='26px Arial';c.fillText('ОСЬ',256,96);c.font='bold 34px Arial';c.fillText('03',330,97);
   for(let j=0;j<3;j++){
     c.fillStyle=j===2?'#ff9b36':'#91a6b0';
     c.fillRect(409+j*23,101,16,-24-j*27);
   }
 });
 const print=mat(0xffffff,.38,.42,{map:badge});
 // Два звена из литого профиля с фрезерованными накладками по обе стороны.
 function link(a,b,w1,w2,depth){
   const jump=Math.hypot(b[0]-a[0],b[1]-a[1]);
   const part=group(root,...a,z0);
   part.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const upper=b===C;
   const reach=jump-(upper?.759:.04);
   edge(part,[[.07,-w1],[reach,-w2],[reach,w2],[.07,w1]],orange,depth,.052);
   const length=jump-(upper?1.204:.65);
   for(const side of [-1,1]){
     const rib=group(part,.385,0,side*(depth/2+.047));
     if(side<0)rib.rotation.x=pi;
     const a=w1*.68,b=w2*.68;
     edge(rib,[[0,-a],[length,-b],[length,b],[0,a]],burnt,.026,.008);
     edge(group(rib,.03,0,.026),[[0,-a+.03],[length-.06,-b+.032],[length-.06,b-.032],[0,a-.03]],orange,.023,.011);
     for(const [x,y] of [[upper?.087:.147,a-.067],[length-(upper?.083:.17),b-.055]])for(const s of [-1,1])bolt(rib,x,s*y,.051,.023);
     if(upper){
       box(rib,metal,.505,0,.058,.779,.207,.026,.008);
       mesh(rib,new T.PlaneGeometry(.745,.185),print,.505,0,.073);
     }else{
       for(let j=0;j<3;j++)box(rib,lip,length*.44+j*.106,0,.053,.041,.19,.014).rotation.z=-.42;
     }
   }
   for(const x of [.527,jump-(upper?1:.5)])for(const s of [-1,1]){
     const w=w1+(w2-w1)*x/reach;
     const fin=box(part,lip,x,s*(w+.044),0,.116,.048,depth+.045,.012);
     fin.rotation.z=s*(w2-w1)/jump;
   }
   return part;
 }
 link(A,B,.328,.271,.54);link(B,C,.244,.16,.43);
 // Риски токарной обработки и радиальные отметки на крышке редуктора.
 const dial=surface(lite?192:512,lite?192:512,(c,w,h)=>{
   c.translate(w/2,h/2);c.scale(w/512,h/512);
   c.fillStyle='#adbac4';c.fillRect(-256,-256,512,512);
   for(let i=0;i<270;i++){
     c.beginPath();c.arc(0,0,i,.0,tau);
     c.lineWidth=rand()+.32;c.strokeStyle=i%3?'#1e2d4425':'#e6f4fb79';c.stroke();
   }
   c.save();
   for(let j=0;j<36;j++){
     c.rotate(tau/36);c.fillStyle=j%3?'#f7f2e7':'#142335';
     c.fillRect(-3,-241,6,j%3?16:37);
   }
   c.restore();
   c.fillStyle='#102236';c.beginPath();c.arc(0,0,181,0,tau);c.fill();
   c.fillStyle='#f6af3f';c.beginPath();c.moveTo(-26,-121);c.lineTo(0,-172);c.lineTo(26,-121);c.fill();
   c.fillStyle='#e7e8e8';c.font='bold 74px Arial';c.textAlign='center';c.fillText('МР',0,33);
 });
 const face=mat(0xffffff,.56,.37,{map:dial});
 function rim(p,m,r,z,t=.006,s=40){
   mesh(p,new T.TorusGeometry(r,t,6,s),m,0,0,z);
 }
 function joint(pos,r,span,motor){
   const u=group(root,...pos,z0),d=span*.5,n=lite?24:40;
   disk(u,orange,0,0,0,r,span,n);
   for(const s of [1,-1]){
     const cap=group(u,0,0,s*d);
     if(s<0)cap.rotation.y=pi;
     for(const [m,z,ratio,width] of [[burnt,.015,.96,.03],[lip,.053,.935,.054],[orange,.098,.887,.046],[iron,.136,.66,.032],[carbon,.162,.584,.035],[anodized,.187,.417,.027],[iron,.205,.356,.019]]){
       disk(cap,m,0,0,z,r*ratio,width,n);
     }
     if(s>0||!motor){
       mesh(cap,new T.CircleGeometry(r*.348,n),face,0,0,.2154);
       if(!lite){
         rim(cap,bright,r*.359,.208,.006);
         rim(cap,iron,r*.56,.18,.008);
         rim(cap,metal,r*.646,.147,.008);
         rim(cap,burnt,r*.886,.106,.007);
         for(const k of [-1,1]){
           disk(cap,metal,k*r*.489,0,.184,r*.059,.011,14);
           disk(cap,dark,k*r*.489,0,.191,r*.028,.005,6);
         }
       }
     }
     for(let j=0;j<8;j++){
       const t=tau*j/8;
       const x=Math.cos(t)*r*.77,y=Math.sin(t)*r*.77;
       if(!lite)disk(cap,burnt,x,y,.121,r*.109,.003,14);
       bolt(cap,x,y,.122,r*.065);
     }
   }
   if(motor){
     disk(u,iron,0,0,-d-.23,r*.77,.11,n);
     disk(u,orange,0,0,-d-.45,r*.726,.39,n);
     disk(u,carbon,0,0,-d-.658,r*.733,.051,n);
     disk(u,orange,0,0,-d-.725,r*.708,.094,n);
     disk(u,burnt,0,0,-d-.786,r*.603,.031,n);
     for(let j=-2;j<3;j++)box(u,iron,0,j*.063,-d-.806,r*(1-Math.abs(j)*.114),.027,.023);
     if(!lite){
       for(let j=0;j<12;j++){
         const a=j*tau/12;
         box(u,lip,Math.sin(a)*r*.725,Math.cos(a)*r*.725,-d-.481,.022,.025,.298).rotation.z=-a;
       }
       rim(u,iron,r*.574,-d-.795,.009);
       for(let j=0;j<4;j++){
         const a=pi*.25+j*pi/2;
         bolt(u,Math.cos(a)*r*.596,Math.sin(a)*r*.596,-d-.783,.022,'-z');
       }
     }
     box(u,iron,-r*.55,-r*.35,-d-.45,.232,.193,.292,.036);
   }
 }
 joint(A,.486,.92,true);joint(B,.387,.673,true);joint(C,.29,.492,false);
 const tilt=group(root,.738,3.79,z0);tilt.rotation.z=-.164;
 for(const [x,r,d,m] of [[-.079,.34,.044,orange],[-.046,.34,.024,lip],[-.007,.324,.054,carbon],[.053,.313,.072,anodized],[.203,.282,.242,orange],[.348,.275,.058,lip],[.401,.235,.061,iron],[.526,.189,.218,orange]]){
   cyl(tilt,m,x,0,0,r,d).rotation.z=pi/2;
 }
 if(!lite)for(let i=0;i<8;i++){
   const a=tau*i/8;
   bolt(tilt,.091,.294*Math.sin(a),.294*Math.cos(a),.015,'x');
 }
 // Обратная сторона с уравновешивающим цилиндром, штоком и каналом питания.
 const p1=[-2.009,1.067,-.988],p3=[-1.43,3.55,-.988];
 const axis=t=>p1.map((x,i)=>x+t*(p3[i]-x)),p2=axis(.485);
 bar(root,iron,p1,p2,.158,22);bar(root,bright,p2,p3,.069,16);
 for(const a of [.079,.425,.469])bar(root,metal,axis(a),axis(a+.022),.165,22);
 bar(root,rubber,axis(.491),axis(.51),.111,16);
 for(const [x,y,z] of [p1,p3]){
   disk(root,carbon,x,y,z,.134,.218);
   disk(root,metal,x,y,z-.124,.062,.047,8);
   box(root,orange,x+.116,y,z+.277,.316,.171,.472,.031);
 }
 loom(root,[[-2.44,.423,-.251],[-2.66,.58,-.253],[-2.647,1.167,-.313],[-2.409,2.248,-.323],[-1.954,3.553,-.458],[-1.484,4.451,-.47],[-.798,4.696,-.384],[.206,4.438,-.338],[.964,4.087,-.306],[1.365,3.994,-.392]],.086);
 for(const [x,y,z,u,v] of [[-2.637,1.065,-.314,-1.882,1.065],[-1.963,3.528,-.456,-1.078,3.235],[.243,4.429,-.338,.171,3.918]]){
   const arm=group(root,x,y,z);
   arm.rotation.z=Math.atan2(v-y,u-x);
   cyl(arm,anodized,0,0,0,.099,.085);
   const d=Math.hypot(u-x,v-y);
   box(arm,carbon,d*.5,0,0,d,.067,.053);
   if(!lite){
     for(const q of [-1,1])cyl(arm,metal,0,q*.041,0,.101,.008);
     box(arm,iron,.137,0,0,.119,.109,.087,.011);
     bolt(arm,.137,0,.044,.024);
   }
 }
 bar(root,carbon,[1.199,4.019,-.391],[1.382,3.991,-.391],.103,16);
 bar(root,anodized,[1.288,4.004,-.391],[1.332,3.998,-.391],.12,8);
 box(root,iron,1.364,3.945,-.391,.136,.17,.22,.022);
 tube(root,rubber,[[-1.91,1.527,-1.285],[-2.085,1.693,-1.51],[-2.09,2.031,-1.49],[-1.885,2.663,-1.253],[-1.53,3.642,-1.14],[-1.073,3.858,-1.021]],.045);
 for(const [x,y,z] of [[-1.91,1.527,-1.285],[-1.073,3.858,-1.021]]){
   disk(root,nickel,x,y,z+.046,.069,.151,6);
   disk(root,rubber,x,y,z-.012,.066,.094,16);
 }
 tube(root,cyan,[[-2.446,.423,-.09],[-2.724,.813,-.134],[-2.694,1.687,-.15],[-2.24,2.96,-.366],[-1.605,4.202,-.364],[-.848,4.546,-.335],[-.211,4.393,-.229],[.393,4.204,-.226],[.524,4.141,-.226]],.023);
 cyl(root,nickel,.541,4.059,-.226,.064,.125,.064,6);
 cyl(root,iron,.541,4.131,-.226,.05,.077,.05,12);
 bar(root,nickel,[.537,4.13,-.226],[.463,4.172,-.226],.044,6);
 bar(root,rubber,[.471,4.167,-.226],[.415,4.194,-.226],.034,14);
 bar(root,metal,[.46,4.173,-.226],[.445,4.18,-.226],.039,14);
 if(!lite){
   // Металлическая обойма держит шланг в стороне от выступа редуктора.
   bar(root,iron,[.211,4.352,-.325],[.206,4.255,-.225],.026,12);
   bar(root,anodized,[.166,4.282,-.221],[.247,4.256,-.223],.034,16);
 }
 // Поворотное запястье с пневматическим захватом.
 const hand=group(root,C[0],C[1],z0);
 for(const [m,y,r,h] of [[orange,-.284,.207,.19],[carbon,-.402,.216,.061],[metal,-.46,.191,.058],[anodized,-.53,.152,.094],[bright,-.599,.205,.058],[carbon,-.65,.21,.045]])cyl(hand,m,0,y,0,r,h);
 box(hand,iron,0,-.741,0,.624,.185,.338,.043);
 for(const s of [-1,1]){
   bar(hand,metal,[s*.243,-.77,0],[s*.414,-1.094,0],.067,8);
   bar(hand,metal,[s*.414,-1.094,0],[s*.286,-1.317,0],.059,8);
   for(const f of [-1,1]){
     const claw=group(hand,0,0,f*.089);
     edge(claw,[[s*.21,-.78],[s*.362,-1.082],[s*.273,-1.266],[s*.334,-1.296],[s*.47,-1.084],[s*.286,-.76]],anodized,.033,.011);
     disk(hand,bright,.241*s,-.761,.167*f,.077,.038);
     disk(hand,carbon,.241*s,-.761,.19*f,.044,.019,6);
     disk(hand,carbon,.414*s,-1.094,.109*f,.031,.021,8);
   }
   box(hand,rubber,.267*s,-1.327,0,.08,.134,.16,.013);
   tube(hand,s===1?cyan:rubber,[[s*.146,-.226,-.127],[s*.218,-.381,-.195],[s*.25,-.542,-.258],[s*.188,-.712,-.171]],.023);
   if(!lite){
     for(let j=0;j<4;j++)box(hand,carbon,.226*s,-1.272-j*.034,0,.014,.017,.155);
     disk(hand,nickel,s*.188,-.712,-.189,.048,.081,6);
     disk(hand,rubber,s*.188,-.712,-.227,.034,.027,14);
     bolt(hand,s*.129,-.745,.17,.026);
     for(const f of [-1,1]){
       disk(hand,iron,.242*s,-.761,.205*f,.031,.023,12);
       disk(hand,metal,.414*s,-1.094,.12*f,.016,.02,6);
     }
   }
 }
 // Сборочная плита на стойках и застрявшая деталь. Оси зажима и захвата совпадают.
 const bench=group(root,C[0],0,z0);
 shadow(bench,0,.011,0,3.32,2.65,.75);
 for(const x of [-.851,.851])for(const z of [-.557,.557]){
   box(bench,iron,x,.528,z,.16,1.023,.16,.018);
   box(bench,metal,x,.058,z,.353,.101,.308,.013);
   bolt(bench,x+.11,.111,z,.032,'y');
   bolt(bench,x-.11,.111,z,.032,'y');
 }
 box(bench,iron,0,.435,0,1.827,.114,1.221);
 box(bench,anodized,0,1.003,0,2.221,.221,1.513,.037);
 for(let i=0;i<8;i++)box(bench,metal,-.95+i*.27,1.141,0,.251,.068,1.451,.008);
 box(bench,iron,0,1.218,0,1.35,.085,.976);
 for(const z of [-.281,.281]){
   bar(bench,metal,[-.81,1.367,z],[.81,1.367,z],.081);
   for(const x of [-.931,.931])bolt(bench,x,1.176,z,.047,'y');
 }
 for(const s of [-1,1]){
   const jack=group(bench,s*.472,1.262,0);
   box(jack,anodized,0,.121,0,.347,.273,.951,.024);
   box(jack,bright,-s*.145,.235,0,.105,.369,.723,.013);
   for(const z of [-.31,.31])bolt(jack,.025,.259,z,.043,'y');
   for(const z of [-.47,.47]){
     cyl(bench,bright,s*.874,1.409,z,.069,.479);
     box(bench,iron,s*.789,1.645,z,.321,.084,.144,.012);
     bolt(bench,s*.874,1.685,z,.044,'y');
   }
 }
 cyl(bench,iron,0,1.453,0,.25,.246);
 cyl(bench,bright,0,1.59,0,.273,.049);
 cyl(bench,carbon,0,1.618,0,.123,.009);
 for(let i=0;i<6;i++)cyl(bench,iron,.21*Math.cos(i*tau/6),1.616,.21*Math.sin(i*tau/6),.023,.007,.023,8);
 // Движение есть только у вентиляции и индикатора расхода воздуха, у привода его нет.
 function gauge(u,y,width){
   const face=surface(256,144,c=>{
     const g=c.createLinearGradient(0,0,0,144);
     g.addColorStop(0,'#1d3145');g.addColorStop(.8,'#0c1826');g.addColorStop(1,'#243b4c');
     c.fillStyle=g;c.fillRect(0,0,256,144);
     c.fillStyle='#98e2ea';c.font='bold 22px Arial';c.textAlign='center';c.fillText('ВОЗДУХ',128,93);
     c.translate(128,127);
     c.beginPath();c.arc(0,0,94,-2.61,-.531);c.lineWidth=2;c.strokeStyle='#89b6d6';c.stroke();
     for(let i=0;i<31;i++){
       c.save();c.rotate((i-15)*.069);c.fillStyle=i%5?'#b8e3fc':'#daffff';
       c.fillRect(-1.5,-111,3,i%5?7:15);c.restore();
     }
   });
   const screen=mat(0xffffff,.07,.29,{map:face,emissiveMap:face,emissive:0x9fe0ff,emissiveIntensity:.59});
   mesh(u,new T.PlaneGeometry(width,.31),screen,0,y,.428);
   const dial=group(u,0,y-.118,.44);dial.userData.dynamic=true;
   const needle=box(dial,led,0,.108,0,.011,.217,.006);needle.castShadow=false;
   disk(u,metal,0,y-.118,.453,.023,.013,12);
   if(!lite){
     const film=mat(0xbce7ff,.27,.12,{transparent:true,opacity:.18,depthWrite:false});
     mesh(u,new T.PlaneGeometry(width,.31),film,0,y,.465);
   }
   animate(t=>{dial.rotation.z=.14-.218*Math.sin(.82*t-.19)-.043*Math.sin(t*2.7)-.008*Math.cos(8*t);});
 }
 function cabinet(x,z,w,h,fan){
   const u=group(root,x,0,z);
   shadow(u,0,.011,0,w*1.72,1.34,.71);
   box(u,iron,0,.086,0,w-.08,.172,.51,.018);
   box(u,anodized,0,h*.5+.15,0,w,h,.603,.051);
   box(u,carbon,0,h*.5+.15,.307,w-.082,h-.092,.026);
   box(u,metal,0,h*.5+.15,.34,w-.118,h-.132,.045,.02);
   box(u,iron,w*.34,h*.365,.392,.054,.205,.057,.018);
   for(let j=0;j<7;j++){
     box(u,iron,-.055,.405+j*.052,.365,w*.514,.019,.016);
     box(u,metal,-.055,.42+j*.052,.383,w*.535,.021,.036);
     box(u,carbon,0,h-.245-j*.063,-.305,w*.713,.044,.024);
   }
   for(const a of [-1,1])for(const b of [.282,h-.02])bolt(u,a*(w*.5-.147),b,.364,.028);
   const v=h-.546;
   if(fan){
     disk(u,iron,0,v,.375,.457,.057,32);disk(u,dark,0,v,.412,.418,.034,32);
     const blades=[];
     for(let i=0;i<7;i++){
       const points=[[.072,-.033],[.316,-.152],[.388,-.069],[.35,.032],[.122,.048]];
       const path=new T.Shape(points.map(q=>new T.Vector2(...q)));
       const g=new T.ExtrudeGeometry(path,{depth:.012,bevelEnabled:false});
       g.rotateX(.21);g.rotateZ(i*tau/7);blades.push(g);
     }
     const rotor=mesh(u,T.mergeGeometries(blades),anodized,0,v,.473);
     for(const g of blades)g.dispose();
     rotor.userData.dynamic=true;rotor.castShadow=false;
     animate(t=>{rotor.rotation.z=-1.91*t+.39*Math.cos(.82*t)+.021*Math.cos(t*2.7);});
     disk(u,bright,0,v,.506,.122,.083);
     for(const r of [.166,.253,.34,.435]){
       mesh(u,new T.TorusGeometry(r,.012,5,32),carbon,0,v,.56);
     }
     for(const a of [-1,1])box(u,iron,0,v,.568,.021,.877,.02).rotation.z=a*pi*.25;
     disk(u,iron,0,v,.574,.073,.018,12);
   }else{
     box(u,carbon,0,v,.384,w*.58,.491,.054,.018);
     box(u,iron,0,v+.054,.417,w*.49,.312,.019);
     gauge(u,v+.054,w*.49);
     for(const a of [-1,0,1])disk(u,a===-1?indicator:iron,a*.143,v-.165,.412,.039,.037,12);
     label(u,'C–06',0,h-.098,.364,.461,.13,'#e6eeff','#233448');
   }
 }
 cabinet(2.916,-1.69,1.233,2.117,true);
 cabinet(-3.493,-1.709,1.126,1.824,false);
 loom(root,[[-2.401,.3,-.67],[-2.553,.219,-1.574],[-2.656,.215,-2.14],[-3.263,.187,-2.14]],.064);
 // Ограждение по всему периметру. У проволоки есть глубина и обратная сторона.
 const L=-4.284,R=3.724,F=2.537,H=-2.676;
 const xs=[L,-2.23,-.196,1.804,R],zs=[H,-.941,.794,F];
 const gateX=(xs[2]+xs[3])/2,span=.855;
 function post(x,z,h){
   box(root,gold,x,.036,z,.35,.068,.336,.014);
   box(root,gold,x,h*.5+.04,z,.138,h,.138,.019);
   box(root,carbon,x,h+.051,z,.15,.043,.15,.009);
   for(const side of [-1,1]){
     bolt(root,x+side*.124,.072,z-.112,.028,'y');
     bolt(root,x+side*.124,.072,z+.112,.028,'y');
     for(const y of [.328,h/2,h-.247])bolt(root,x,y,z+side*.07,.038,side>0?'z':'-z');
   }
   if(!lite)shadow(root,x,.012,z,.584,.589,.55);
 }
 function panel(x,z,len,angle,h,gate=false){
   const u=group(root,x,0,z);
   u.rotation.y=angle;
   const y=.126+h*.5;
   for(const side of [-1,1]){
     const px=side*(len*.5-.033);
     box(u,carbon,px,y,0,.066,h,.063);
     box(u,anodized,px,y,-.035,.023,h,.008);
     box(u,carbon,0,y+side*(h*.5-.043),0,len-.122,.086,.084);
     box(u,iron,0,y+side*(h*.5-.043)+.037,0,len-.122,.016,.097);
     if(!gate)for(const d of [.284,h-.073]){
       box(u,iron,side*(len*.5+.012),d,.032,.168,.104,.053);
       bolt(u,side*(len*.5-.026),d,.057,.031);
     }
   }
   grid(u,wire,0,y,.009,len-.116,h-.156,lite?.187:.142,lite?.017:.013,gate&&x<gateX);
   return u;
 }
 for(const x of xs){post(x,F,2.36);post(x,H,2.868);}
 for(const x of [L,R])for(const z of zs.slice(1,3))post(x,z,2.73);
 for(let i=0;i<xs.length-1;i++){
   const x=(xs[i]+xs[i+1])*.5,len=xs[i+1]-xs[i]-.174;
   panel(x,H,len,0,2.674);
   if(i!==2)panel(x,F,len,0,2.13);
 }
 for(let i=0;i<zs.length-1;i++)for(const x of [L,R]){
   const len=zs[i+1]-zs[i]-.174;
   panel(x,(zs[i+1]+zs[i])*.5,len,pi/2,i===2?2.16:2.495);
 }
 for(const side of [-1,1]){
   const door=panel(gateX+side*.461,F,span,0,2.148,true);
   const hx=side*.45;
   for(const y of [.491,1.889]){
     box(door,iron,hx,y,.054,.183,.212,.064,.012);
     cyl(door,carbon,hx,y,.106,.039,.284,.039,12);
     for(const d of [-1,1])cyl(door,metal,hx,y+.124*d,.106,.041,.013,.041,12);
     bolt(door,hx-side*.067,y,.091,.022);
   }
   box(door,gold,-side*.425,1.208,.037,.021,2.137,.009);
 }
 // Замок и блокировка на калитке показаны без разреза.
 const latch=group(root,gateX,1.166,F+.051);
 box(latch,iron,-.078,0,0,.199,.23,.121,.023);
 box(latch,carbon,.117,.037,.044,.217,.151,.117,.017);
 box(latch,metal,.004,.046,.117,.244,.056,.04,.008);
 disk(latch,gold,-.086,-.035,.074,.044,.057,16);
 disk(latch,carbon,-.086,-.035,.105,.023,.014,8);
 tube(latch,carbon,[[.104,.026,.067],[.106,.02,.224],[.25,.018,.247],[.36,.018,.227],[.364,.02,.046]],.032);
 box(latch,iron,.36,.025,-.011,.095,.123,.147,.009);
 if(!lite){
   for(const x of [-.135,-.031,.057,.161])bolt(latch,x,.079,x<0?.06:.102,.017);
   bar(latch,rubber,[.164,.02,.242],[.323,.018,.237],.044,12);
   for(const x of [.166,.314])bar(latch,iron,[x,.019,.24],[x+.013,.019,.24],.046,12);
 }
 // Отдельный пост управления за пределами ячейки.
 const desk=group(root,4.355,0,1.676);
 desk.rotation.y=.076;
 box(desk,iron,0,.063,0,.81,.126,.709,.023);
 shadow(desk,0,.01,0,1.15,1.1,.71);
 for(const x of [-.302,.302])for(const z of [-.243,.243])bolt(desk,x,.125,z,.039,'y');
 box(desk,anodized,0,.756,0,.29,1.271,.244,.023);
 box(desk,metal,0,.192,0,.405,.137,.355,.021);
 const head=group(desk,0,1.695,0);
 head.rotation.x=-.681;
 box(head,iron,0,0,0,.766,.85,.39,.048);
 box(head,metal,0,0,.201,.748,.841,.073,.038);
 for(const x of [-.304,.304])for(const y of [-.346,.346])bolt(head,x,y,.241,.027);
 disk(head,carbon,0,.046,.25,.246,.05,32);
 disk(head,gold,0,.046,.291,.225,.053,32);
 disk(head,iron,0,.046,.354,.108,.122,24);
 const button=turned([[0,.385],[.133,.385],[.152,.414],[.154,.438],[.174,.46],[.18,.484],[.18,.524],[.174,.542],[.158,.556],[.11,.563],[0,.567]],lite?20:36);
 mesh(head,button,red,0,.046,0).rotation.x=pi/2;
 if(!lite){
   const trim=group(head,0,.046,0);
   rim(trim,burnt,.174,.47,.006);
   rim(trim,red,.119,.56,.006);
   for(let j=0;j<22;j++){
     const a=tau*j/22;
     box(trim,red,.18*Math.cos(a),.18*Math.sin(a),.506,.008,.013,.043).rotation.z=a;
   }
 }
 label(head,'СТОП',0,-.275,.241,.432,.123,'#ffffff','#83241e');
 loom(desk,[[-.192,1.61,-.141],[-.253,1.106,-.178],[-.22,.643,-.15],[-.214,.293,-.115],[-.116,.153,-.149]],.034);
 // Светильники под задней фермой подсвечивают цех. Свет направлен внутрь.
 for(let i=0;i<4;i++){
   const x=(xs[i]+xs[i+1])*.5;
   box(root,iron,x,2.573,H+.108,1.372,.144,.139,.024);
   box(root,led,x,2.534,H+.179,1.243,.077,.061,.018);
   for(const side of [-1,1]){
     box(root,anodized,x+side*.646,2.64,H+.057,.078,.164,.174);
     box(root,carbon,x+side*.646,2.543,H+.126,.091,.143,.179);
     if(!lite)bolt(root,x+side*.646,2.545,H+.218,.024);
     if(!lite)lamp(root,x+side*.352,2.528,H+.244,0xffaf54,.72);
   }
 }
 if(!lite){
   // Отдельные пылинки различимы только там, где их подсветили задние софиты.
   const count=82,coords=new Float32Array(count*3),g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(coords,3));
   const particles=new T.Points(g,new T.PointsMaterial({color:0xffe6c1,size:.026,map:kit.dot,transparent:true,opacity:.53,depthWrite:false}));
   particles.userData.dynamic=true;particles.frustumCulled=false;root.add(particles);
   animate(t=>{
     for(let i=0;i<count;i++){
       const j=i%4,phase=i*33.741+t*(.24+.025*(i%6));
       coords[3*i]=.5*(xs[j]+xs[j+1])+.57*Math.sin(phase*.75);
       coords[3*i+1]=2.024+.364*Math.cos(phase);
       coords[3*i+2]=H+.63+.352*Math.sin(phase*1.17);
     }
     g.attributes.position.needsUpdate=true;
   });
 }
 if(winter){
   // Отдельный фонарь за ячейкой. На остеклении кристаллы ветвятся от кромки вверх.
   const frost=surface(512,256,(c,w,h)=>{
     const g=c.createLinearGradient(0,0,0,h);
     g.addColorStop(0,'#89dfff5f');g.addColorStop(.19,'#16497f24');g.addColorStop(.74,'#6fb9ed30');g.addColorStop(1,'#daefffcb');
     c.fillStyle=g;c.fillRect(0,0,w,h);
     function fern(x,y,angle,len,level){
       const endX=x+Math.sin(angle)*len,endY=y-Math.cos(angle)*len;
       c.beginPath();c.moveTo(x,y);c.lineTo(endX,endY);c.stroke();
       if(!level)return;
       for(let j=1;j<=4;j++){
         const k=j/5;
         for(const side of [-1,1])fern(x+(endX-x)*k,y+(endY-y)*k,angle+side*.83,len*(.39-.2*k),level-1);
       }
     }
     c.strokeStyle='#e6f4ff99';c.lineWidth=.85;
     for(let i=0;i<29;i++)fern(rand()*w,h,(rand()-.5)*1.57,rand()*73+17,i%3?1:2);
     c.strokeStyle='#dcf7ff66';c.lineWidth=1.1;
     for(let i=0;i<7;i++){
       const x=rand()*w,y=rand()*h;
       for(let j=0;j<6;j++)fern(x,y,j*pi/3,14+2*rand(),1);
     }
     for(let i=0;i<750;i++){
       c.fillStyle='#edffff65';c.fillRect(rand()*w,rand()*h,rand()*2,rand()*3);
     }
   });
   const glass=mat(0xe4f6ff,.22,.33,{map:frost,side:T.DoubleSide,transparent:true,depthWrite:false,emissive:0x367aa9,emissiveIntensity:.65});
   const z=-3.078;
   for(const x of xs){
     box(root,iron,x,1.941,z,.068,3.876,.069);
     box(root,anodized,x,.031,z,.241,.062,.197);
     if(!lite)for(const d of [-1,1])bolt(root,x+.078*d,.062,z,.021,'y');
   }
   for(const y of [2.876,3.859])box(root,anodized,(L+R)/2,y,z,R-L+.091,.084,.093);
   for(let j=0;j<4;j++){
     const x=(xs[j]+xs[j+1])*.5;
     mesh(root,new T.PlaneGeometry(xs[j+1]-xs[j]-.062,.976),glass,x,3.368,z);
     box(root,iron,x,3.368,z,.026,.972,.031);
   }
   // Два подвеса снаружи, на отдельном оконном переплёте. Каждый собран одной сеткой.
   const flakes=[];
   function blade(x,y,angle,length,width){
     const g=new T.BoxGeometry(width,length,.026);
     g.translate(0,length*.5,0);g.rotateZ(angle);g.translate(x,y,0);
     flakes.push(g);
   }
   for(let j=0;j<6;j++){
     const angle=j*pi/3;
     blade(0,0,angle,.219,.026);
     for(const side of [-1,1])for(const pos of [.077,.146]){
       blade(-pos*Math.sin(angle),pos*Math.cos(angle),angle+side*.89,pos===.077?.069:.082,.018);
     }
   }
   const shape=T.mergeGeometries(flakes);
   flakes.forEach(g=>g.dispose());
   for(const [x,drop] of [[-3.739,.469],[3.212,.587]]){
     box(root,iron,x,3.856,z-.048,.069,.061,.125);
     cyl(root,nickel,x,3.856-(drop-.192)/2,z-.085,.007,drop-.192,.007,6);
     const pendant=group(root,x,3.856-drop,z-.085);
     pendant.userData.dynamic=true;
     const snow=mesh(pendant,shape,nickel);
     snow.castShadow=false;
     if(!lite){
       const light=lamp(root,x,3.856-drop,z-.13,0xffdb96,.436);
       animate(t=>light.scale.setScalar(.374+.048*Math.sin(t*1.21+x)));
     }
     animate(t=>{
       pendant.rotation.y=.27*Math.sin(1.37*t+x)+.06*Math.sin(.58*t+.74*x);
       pendant.rotation.x=.041*Math.sin(t*1.24+x);
     });
   }
 }
 return {
   center:[0,1.42,0],azimuth:.29,elevation:.434,
   detail:{target:[-.388,4.103,-.142],distance:2.49,azimuth:-.324,elevation:.201,name:'Редуктор локтя'},
   points:[
     {target:[-.22,1.09,.05],distance:13.05,azimuth:-.42,elevation:1.04},
     {target:[gateX,1.18,F],distance:4.83,azimuth:.16,elevation:.209},
     {target:[-.05,2.726,z0],distance:7.92,azimuth:.263,elevation:.326}
   ]
 };
}
