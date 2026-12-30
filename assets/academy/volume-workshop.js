// При осмотре перед пуском привод стоит, левая створка повреждена.
// Отдельная демонстрация показывает исправную закрытую ячейку. Кнопки пульта неуправляемы.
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
 // Открытое снизу кольцо и диск в глубине гнезда. Скрытых торцов под винтом нет.
 const washerShape=turned(lite?[[1.42,0],[.94,.25]]:[[1.42,0],[1.36,.25],[.94,.25]],lite?6:10);
 const insetShape=new T.CircleGeometry(.465,6);
 let headShape;
 function bolt(p,x,y,z,r=.035,ax='z'){
   const part=group(p,x,y,z);
   if(ax==='z')part.rotation.x=pi/2;
   if(ax==='-z')part.rotation.x=-pi/2;
   if(ax==='x')part.rotation.z=-pi/2;
   if(ax==='-x')part.rotation.z=pi/2;
   mesh(part,washerShape,iron).scale.setScalar(r);
   const inset=mesh(part,insetShape,dark,0,r*(lite?.86:.35),0);
   inset.scale.setScalar(r);inset.rotation.x=-pi/2;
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
   return mesh(p,g,rubber);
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
 // Шарниры с локальным центром вращения. В нулевой позе координаты совпадают с макетом.
 function moving(p,...xyz){
   const o=group(p,...xyz);
   o.userData.dynamic=true;
   return o;
 }
 function pivot(parent,x,y,z){
   const axis=moving(parent,x,y,z),local=group(axis,-x,-y,-z);
   return {axis,local};
 }
 const z0=-.38,A=[-1.62,1.66],B=[-.81,4.045],C=[1.43,3.675];
 const turntable=pivot(root,A[0],0,z0),yaw=turntable.local;
 const shoulder=pivot(yaw,...A,z0),lower=shoulder.local;
 const elbow=pivot(yaw,...B,z0),upper=elbow.local;
 // Поворотное основание с фланцами, анкерами, маслёнками и линией разъёма.
 const pedestal=group(root,-1.62,.11,-.38);
 const rotary=group(yaw,-1.62,.11,-.38);
 for(const [m,y,r,h,rb=r] of [
   [carbon,.064,.884,.128],[anodized,.14,.82,.044],[iron,.31,.686,.35,.768],
   [carbon,.486,.72,.066],[metal,.53,.713,.025],[dark,.58,.684,.074],
   [orange,.65,.731,.08],[lip,.697,.721,.025],[orange,.796,.47,.18,.592]
 ])cyl(y>.6?rotary:pedestal,m,0,y,0,r,h,rb,lite?20:48);
 for(let j=0;j<12;j++){
   const a=j*pi/6;
   bolt(pedestal,.814*Math.sin(a),.128,.814*Math.cos(a),.045,'y');
   bolt(rotary,.653*Math.sin(a),.715,.653*Math.cos(a),.027,'y');
 }
 box(pedestal,carbon,-.65,.308,.21,.23,.3,.38,.032);
 for(const z of [.13,.29]){
   bar(pedestal,metal,[-.76,.308,z],[-.832,.308,z],.061,6);
   bar(pedestal,rubber,[-.83,.308,z],[-.857,.308,z],.053,10);
 }
 box(pedestal,anodized,0,.316,.745,.35,.17,.026);
 label(pedestal,'R–06',0,.316,.761,.30,.141,'#c9e6ef','#1b2634');
 for(const z of [-.29,.29]){
   const yoke=group(rotary,0,0,z);
   edge(yoke,[[-.468,.786],[.463,.786],[.325,1.568],[-.312,1.568]],orange,.19,.042);
   edge(group(yoke,0,0,.112),[[-.34,.9],[.335,.9],[.282,1.037],[-.28,1.037]],burnt,.025);
 }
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
   const part=group(b===C?upper:lower,...a,z0);
   part.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const distal=b===C;
   const reach=jump-(distal?.759:.04);
   edge(part,[[.07,-w1],[reach,-w2],[reach,w2],[.07,w1]],orange,depth,.052);
   const length=jump-(distal?1.204:.65);
   for(const side of [-1,1]){
     const rib=group(part,.385,0,side*(depth/2+.047));
     if(side<0)rib.rotation.x=pi;
     const a=w1*.68,b=w2*.68;
     edge(rib,[[0,-a],[length,-b],[length,b],[0,a]],burnt,.026,.008);
     edge(group(rib,.03,0,.026),[[0,-a+.03],[length-.06,-b+.032],[length-.06,b-.032],[0,a-.03]],orange,.023,.011);
     for(const [x,y] of [[distal?.087:.147,a-.067],[length-(distal?.083:.17),b-.055]])for(const s of [-1,1])bolt(rib,x,s*y,.051,.023);
     if(distal){
       box(rib,metal,.505,0,.058,.779,.207,.026,.008);
       const mark=mesh(rib,new T.PlaneGeometry(.745,.185),print,.505,0,.073);
       if(side<0)mark.rotation.z=pi;
     }else{
       for(let j=0;j<3;j++)box(rib,lip,length*.44+j*.106,0,.053,.041,.19,.014).rotation.z=-.42;
     }
   }
   for(const x of [.527,jump-(distal?1:.5)])for(const s of [-1,1]){
     const w=w1+(w2-w1)*x/reach;
     const fin=box(part,lip,x,s*(w+.044),0,.116,.048,depth+.045,.012);
     fin.rotation.z=s*(w2-w1)/jump;
   }
   return part;
 }
 const arm1=link(A,B,.328,.271,.54),arm2=link(B,C,.244,.16,.43);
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
   const u=group(pos===A?yaw:pos===B?lower:upper,...pos,z0),d=span*.5,n=lite?18:40;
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
 const tilt=group(upper,.738,3.79,z0);tilt.rotation.z=-.164;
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
 const sleeve=pivot(yaw,...p1);
 bar(sleeve.local,iron,p1,p2,.158,22);
 const rod=bar(yaw,bright,p2,p3,.069,16);rod.userData.dynamic=true;
 for(const a of [.079,.425,.469])bar(sleeve.local,metal,axis(a),axis(a+.022),.165,22);
 bar(sleeve.local,rubber,axis(.491),axis(.51),.111,16);
 for(const p of [p1,p3]){
   const [x,y,z]=p,mount=p===p1?yaw:lower;
   disk(mount,carbon,x,y,z,.134,.218);
   disk(mount,metal,x,y,z-.124,.062,.047,8);
   box(mount,orange,x+.116,y,z+.277,.316,.171,.472,.031);
 }
 box(yaw,iron,-2.066,1.07,-.173,.215,.176,.323,.016);
 for(const a of [-.251,-.088])bar(yaw,nickel,[-2.102,1.046,a],[-2.221,.971,a],a===-.251?.094:.042,8);
 const power=loom(yaw,[[-2.047,1.088,-.251],[-2.478,.856,-.253],[-2.647,1.167,-.313],[-2.409,2.248,-.323],[-1.954,3.553,-.458],[-1.484,4.451,-.47],[-.798,4.696,-.384],[.206,4.438,-.338],[.964,4.087,-.306],[1.365,3.994,-.392]],.086);
 for(const [x,y,z,u,v] of [[-2.637,1.065,-.314,-1.882,1.065],[-1.963,3.528,-.456,-1.078,3.235],[.243,4.429,-.338,.171,3.918]]){
   const arm=group(y<1.5?yaw:y<4?lower:upper,x,y,z);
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
 bar(upper,carbon,[1.199,4.019,-.391],[1.382,3.991,-.391],.103,16);
 bar(upper,anodized,[1.288,4.004,-.391],[1.332,3.998,-.391],.12,8);
 box(upper,iron,1.364,3.945,-.391,.136,.17,.22,.022);
 const backPipe=tube(yaw,rubber,[[-1.91,1.527,-1.285],[-2.085,1.693,-1.51],[-2.09,2.031,-1.49],[-1.885,2.663,-1.253],[-1.53,3.642,-1.14],[-1.073,3.858,-1.021]],.045);
 for(const [x,y,z] of [[-1.91,1.527,-1.285],[-1.073,3.858,-1.021]]){
   disk(y<2?yaw:lower,nickel,x,y,z+.046,.069,.151,6);
   disk(y<2?yaw:lower,rubber,x,y,z-.012,.066,.094,16);
 }
 const air=tube(yaw,cyan,[[-2.047,1.088,-.088],[-2.617,.844,-.134],[-2.694,1.687,-.15],[-2.24,2.96,-.366],[-1.605,4.202,-.364],[-.848,4.546,-.335],[-.211,4.393,-.229],[.393,4.204,-.226],[.524,4.141,-.226]],.023);
 cyl(upper,nickel,.541,4.059,-.226,.064,.125,.064,6);
 cyl(upper,iron,.541,4.131,-.226,.05,.077,.05,12);
 bar(upper,nickel,[.537,4.13,-.226],[.463,4.172,-.226],.044,6);
 bar(upper,rubber,[.471,4.167,-.226],[.415,4.194,-.226],.034,14);
 bar(upper,metal,[.46,4.173,-.226],[.445,4.18,-.226],.039,14);
 if(!lite){
   // Металлическая обойма держит шланг в стороне от выступа редуктора.
   bar(upper,iron,[.211,4.352,-.325],[.206,4.255,-.225],.026,12);
   bar(upper,anodized,[.166,4.282,-.221],[.247,4.256,-.223],.034,16);
 }
 // Поворотное запястье с пневматическим захватом.
 const fingers=[],hand=moving(yaw,C[0],C[1],z0);
 for(const [m,y,r,h] of [[orange,-.284,.207,.19],[carbon,-.402,.216,.061],[metal,-.46,.191,.058],[anodized,-.53,.152,.094],[bright,-.599,.205,.058],[carbon,-.65,.21,.045]])cyl(hand,m,0,y,0,r,h);
 if(!lite){
   // Риски юстировки на муфте и шесть утопленных стопорных винтов.
   for(let j=0;j<36;j++){
     const a=j*tau/36,x=Math.sin(a),z=Math.cos(a);
     box(hand,iron,.205*x,-.586,.205*z,j%3?.004:.008,j%3?.017:.031,.003).rotation.y=a;
     if(!(j%6)){
       const screw=group(hand,.188*x,-.46,.188*z);screw.rotation.y=a;
       disk(screw,iron,0,0,0,.022,.012,16);
       disk(screw,dark,0,0,.006,.012,.003,6);
     }
   }
   for(const y of [-.491,-.566])cyl(hand,carbon,0,y,0,.156,.01,.156,24);
 }
 box(hand,iron,0,-.741,0,.624,.185,.338,.043);
 // Пневмоцилиндр со штоком, ползун и две серьги постоянной длины.
 const shuttle=moving(hand,0,-1,0);
 // Пыльник на штоке складывается между манжетой и верхней гранью ползуна.
 // Варьируется только расстояние между складками, радиус остаётся постоянным.
 const bellows=mesh(hand,turned([[.045,-1],[.062,-.9],[.05,-.76],[.062,-.64],[.05,-.51],[.062,-.39],[.05,-.27],[.062,-.14],[.05,0]],lite?9:18),rubber,0,-.921,0);
 bellows.userData.dynamic=true;
 cyl(hand,anodized,0,-.864,0,.078,.099,.078,lite?10:24);
 cyl(hand,nickel,0,-.91,0,.081,.021,.081,lite?10:24);
 cyl(shuttle,bright,0,.114,0,.043,.19,.043,lite?10:24);
 box(shuttle,iron,0,0,.046,.183,.081,.162,lite?0:.012);
 if(!lite){
   cyl(hand,carbon,0,-.923,0,.055,.012,.055,24);
   cyl(shuttle,anodized,0,.049,0,.057,.024,.057,8);
   label(hand,'ПЗ–06',0,-.743,.17,.168,.069,'#e0e6e9','#121b27');
 }
 for(const s of [-1,1]){
   const finger=pivot(hand,s*.241,-.761,0),jaw=finger.local;
   const toggle=moving(hand);
   fingers.push([finger.axis,s,toggle]);
   box(toggle,nickel,.145,0,0,.29,.046,.022,lite?0:.007);
   for(const x of [0,.29]){
     disk(toggle,nickel,x,0,0,.034,.027,lite?8:18);
     disk(toggle,iron,x,0,.011,.018,.02,6);
     if(!lite)disk(toggle,bright,x,0,.021,.009,.006,10);
   }
   disk(jaw,anodized,s*.308,-.934,.114,.036,.036,lite?8:16);
   if(!lite)box(toggle,iron,.145,0,.011,.168,.016,.004,.002);
   bar(jaw,metal,[s*.243,-.77,0],[s*.414,-1.094,0],.067,8);
   bar(jaw,metal,[s*.414,-1.094,0],[s*.286,-1.317,0],.059,8);
   for(const f of [-1,1]){
     const claw=group(jaw,0,0,f*.089);
     edge(claw,[[s*.21,-.78],[s*.362,-1.082],[s*.273,-1.266],[s*.334,-1.296],[s*.47,-1.084],[s*.286,-.76]],anodized,.033,.011);
     disk(hand,bright,.241*s,-.761,.167*f,.077,.038,lite?12:32);
     disk(hand,carbon,.241*s,-.761,.19*f,.044,.019,6);
     disk(jaw,carbon,.414*s,-1.094,.109*f,.031,.021,8);
   }
   box(jaw,rubber,(lite?.267:.270)*s,-1.327,0,.08,.134,.16,.013);
   const cheek=group(jaw,s*.39,-1.158,.119);
   cheek.rotation.z=-s*.51;
   box(cheek,iron,0,0,0,.046,.128,.012,lite?0:.006);
   for(let j=0;j<3;j++)box(cheek,lip,0,-.034+j*.034,.007,.035,.017,.004).rotation.z=s*.31;
   if(!lite)for(const y of [-.055,.055])disk(cheek,metal,0,y,.007,.005,.006,6);
   tube(hand,s===1?cyan:rubber,[[s*.146,-.226,-.127],[s*.218,-.381,-.195],[s*.25,-.542,-.258],[s*.188,-.712,-.171]],.023);
   if(!lite){
     for(let j=0;j<4;j++)box(jaw,carbon,.234*s,-1.276-j*.034,0,.014,.022,.155);
     disk(hand,nickel,s*.188,-.712,-.189,.048,.081,6);
     disk(hand,rubber,s*.188,-.712,-.227,.034,.027,14);
     bolt(hand,s*.129,-.745,.17,.026);
     for(const f of [-1,1]){
       disk(hand,iron,.241*s,-.761,.205*f,.031,.023,12);
       disk(hand,dark,.241*s,-.761,.217*f,.014,.003,6);
       mesh(jaw,new T.TorusGeometry(.027,.003,4,12),metal,.414*s,-1.094,.12*f);
       disk(jaw,metal,.414*s,-1.094,.12*f,.016,.02,6);
     }
   }
 }
 // Сборочная плита на стойках. Оси зажима и захвата совпадают.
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
 // Два ложемента с одинаковым уровнем опоры. Неподвижные элементы тисков
 // удерживают оправку нижней станции, съёмная ступица стоит на её торце.
 const seat=1.77,destX=-.52,destZ=1.45;
 cyl(bench,iron,0,1.452,0,.197,.384,.197,18);
 const rack=group(root,destX,0,destZ);
 shadow(rack,0,.014,0,1.73,1.6,.68);
 for(const [m,y,r,h,rb=r] of [
   [iron,.047,.55,.09,.584],[metal,.115,.411,.05],[carbon,.225,.261,.183,.36],
   [anodized,.9,.214,1.205],[gold,1.365,.218,.088],[iron,1.551,.375,.182,.217]
 ])cyl(rack,m,0,y,0,r,h,rb,lite?16:36);
 if(!lite)for(let i=0;i<6;i++){
   const a=tau*i/6;
   bolt(rack,.475*Math.sin(a),.093,.475*Math.cos(a),.042,'y');
   box(rack,metal,.216*Math.sin(a),.82,.216*Math.cos(a),.059,1.015,.025).rotation.y=a;
 }
 // Приёмный шпиндель. Крутится только оправка со ступицей, стойка
 // и наружная обойма остаются неподвижными. Буртик входит в расточку.
 const spindle=moving(rack);
 cyl(rack,iron,0,1.566,0,.389,.038,.373,lite?20:36);
 cyl(rack,gold,0,1.612,0,.4,.059,.391,lite?20:36);
 cyl(spindle,metal,0,seat+.022,0,.096,.044,.096,lite?16:32);
 cyl(spindle,bright,0,seat+.049,0,.089,.01,.096,lite?16:32);
 cyl(spindle,iron,0,seat+.055,0,.064,.004,.064,lite?16:32);
 for(let i=0;i<12;i++){
   const face=group(spindle);face.rotation.y=i*tau/12;
   box(face,i===0?red:metal,0,seat-.097,.419,i===0?.054:.014,.04,.005);
 }
 // Неподвижная головка за оправкой. Рассеянный свет включается
 // на время контрольного оборота, когда манипулятор уже отвёл губки.
 const reader=group(rack);reader.rotation.y=2.41;
 box(reader,iron,0,1.529,.479,.106,.091,.391,.008);
 box(reader,anodized,0,1.737,.637,.071,.416,.059);
 box(reader,iron,0,1.955,.617,.21,.157,.166,.012);
 box(reader,lip,0,1.955,.614,.214,.161,.032);
 disk(reader,bright,0,1.955,.526,.072,.036,lite?12:24);
 disk(reader,carbon,0,1.955,.492,.054,.037,lite?12:24);
 disk(reader,cyan,0,1.955,.472,.042,.005,lite?12:24);
 const scan=mat(0xc9f0ff,.15,.334,{emissive:0x9fe5ff,emissiveIntensity:.05});
 for(const x of [-.08,.08])box(reader,scan,x,1.955,.529,.018,.118,.023);
 if(!lite)for(const d of [-1,1])bolt(reader,d*.07,1.975,.701,.018);
 for(const platform of [bench,spindle]){
   cyl(platform,iron,0,seat-.096,0,.42,.072,.414,lite?20:36);
   cyl(platform,platform===spindle?nickel:metal,0,seat-.051,0,.412,.021,.412,lite?20:36);
   cyl(platform,carbon,0,seat-.02,0,.314,.04,.314,lite?20:36);
   if(!lite)for(let i=0;i<6;i++){
     const a=tau*i/6;
     bolt(platform,.359*Math.sin(a),seat-.041,.359*Math.cos(a),.023,'y');
     const tick=box(platform,carbon,.387*Math.sin(a+.45),seat-.039,.387*Math.cos(a+.45),.013,.003,.035);
     tick.rotation.y=a+.45;
   }
 }
 // Рифлёный пояс на стойке и отражающая полоска отличают приёмную опору от исходной.
 if(!lite){
   for(let j=0;j<20;j++){
     const theta=j*tau/20;
     const stud=box(rack,iron,.218*Math.sin(theta),1.277,.218*Math.cos(theta),.024,.071,.011);
     stud.rotation.y=theta;
   }
   for(const platform of [bench,spindle]){
     const ridge=mesh(platform,new T.TorusGeometry(.41,.005,4,36),bright,0,seat-.061,0);
     ridge.rotation.x=pi*.5;
   }
 }
 const blank=moving(root,C[0],seat,z0);
 // Контрольная метка на фаске помогает проследить ровно один оборот.
 const witness=group(blank);witness.rotation.y=.398;
 for(let i=-1;i<=1;i++)box(witness,i?gold:iron,i*.013,.308,.215,.012,.008,.01).rotation.x=.84;
 // Ступица. Полированная фаска, матовая посадочная шейка, цилиндрическая
 // расточка и глухие сверления с настоящей глубиной сохраняются и в lite.
 const latheSteps=lite?28:56;
 // Отдельная цилиндрическая развёртка. На шейке видны следы резца,
 // лазерная маркировка и две полосы перекрёстной накатки.
 const steelMap=surface(lite?512:1024,lite?80:160,(c,w,h)=>{
   let seed=3154;
   const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   c.scale(w/1024,h/160);
   const g=c.createLinearGradient(0,0,0,160);
   for(const [p,v] of [[0,'#676e71'],[.11,'#c7cdd6'],[.32,'#d7e3eb'],[.7,'#adb5c0'],[.82,'#e4e6dc'],[1,'#737982']])g.addColorStop(p,v);
   c.fillStyle=g;c.fillRect(0,0,1024,160);
   for(let i=0;i<160;i++){
     c.fillStyle=next()>.54?'#f4fcff3e':'#262a301b';c.fillRect(0,i,1024,.82);
   }
   for(const y of [14,100]){
     c.fillStyle='#414956';c.fillRect(0,y-1,1024,19);
     for(let i=-16;i<1024;i+=8){
       c.strokeStyle='#bac9d6';c.lineWidth=2;
       c.beginPath();c.moveTo(i,y);c.lineTo(i+16,y+16);c.stroke();
       c.strokeStyle='#808b9d';c.beginPath();c.moveTo(i+16,y);c.lineTo(i,y+16);c.stroke();
     }
   }
   c.font='bold 34px monospace';c.textAlign='center';
   for(let i=-1;i<5;i++){
     const x=i*256-33;
     c.fillStyle='#f9ffff';c.fillText('МР · 06',x,80);
     c.fillStyle='#35404b';c.fillText('МР · 06',x,78);
     for(let j=0;j<7;j++)c.fillRect(x+84+j*6,50,2+j%3,30);
   }
 });
 const satin=mat(0xe2e8eb,lite?.37:.69,.415,texture(steelMap,.0018));
 const faceGrain=surface(lite?160:384,lite?160:384,(a,w,h)=>{
   a.translate(w/2,h/2);a.scale(w/384,h/384);
   a.fillStyle='#e3e5e3';a.fillRect(-192,-192,384,384);
   for(let i=0;i<207;i++){
     a.beginPath();a.arc(0,0,i,.0,tau);
     a.lineWidth=.25+rand()*.84;a.strokeStyle=i%2?'#9eacb68c':'#f9fcffcd';a.stroke();
   }
   for(let i=0;i<45;i++){
     const v=rand()*tau;a.beginPath();a.arc(0,0,96+rand()*96,v,v+rand()*.248);
     a.strokeStyle=i%2?'#fffcfcd4':'#57595c8c';a.lineWidth=.58;a.stroke();
   }
   for(const r of [109,113,176,178,186]){
     a.beginPath();a.arc(0,0,r,0,tau);a.strokeStyle='#5e6069';a.lineWidth=1.42;a.stroke();
   }
 });
 const rings=mat(0xe4ebe9,lite?.37:.69,.414,texture(faceGrain,.0016));
 const ring=(m,profile,steps=latheSteps)=>mesh(blank,turned(profile,steps),m);
 ring(metal,[[.101,0],[.25,0],[.278,.012],[.284,.021],[.284,.048],[.279,.055]]);
 ring(bright,[[.279,.055],[.265,.065],[.229,.074],[.227,.08]]);
 const neck=ring(satin,[[.227,.08],[.227,.267],[.224,.27],[.224,.276],[.227,.28],[.227,.29]]).geometry.attributes;
 for(let i=0;i<neck.uv.count;i++)neck.uv.setY(i,(neck.position.getY(i)-.08)/.21);
 ring(bright,[[.227,.29],[.22,.304],[.208,.314]]);
 ring(nickel,[[.227,.093],[.229,.095],[.229,.118],[.227,.12]]);
 ring(anodized,[[.111,.314],[.101,.302],[.101,.291],[.104,.286],[.104,.279],[.101,.276],[.101,0]]);
 const flange=new T.Shape();
 function bore(path,x,y,r,n,clockwise){
   for(let i=0;i<n;i++){
     const a=(clockwise?-1:1)*tau*i/n;
     path[i?'lineTo':'moveTo'](x+r*Math.cos(a),y+r*Math.sin(a));
   }
   path.closePath();
   if(path!==flange)flange.holes.push(path);
 }
 bore(flange,0,0,.208,latheSteps,true);
 bore(new T.Path(),0,0,.111,latheSteps,false);
 const sides=lite?8:16;
 const lining=turned([[.022,0],[.017,-.005],[.017,-.041]],sides);
 const baseHole=new T.CircleGeometry(.017,sides);
 for(let i=0;i<6;i++){
   const a=i*tau/6,x=.157*Math.cos(a),z=.157*Math.sin(a);
   bore(new T.Path(),x,-z,.022,sides,false);
   mesh(blank,lining,anodized,x,.314,z);
   mesh(blank,baseHole,dark,x,.273,z).rotation.x=-pi/2;
 }
 const annulus=new T.ShapeGeometry(flange),uv=annulus.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setXY(j,.5+uv.getX(j)/.416,.5+uv.getY(j)/.416);
 mesh(blank,annulus,rings,0,.314,0).rotation.x=-pi/2;
 if(!lite){
   ring(iron,[[.284,.024],[.2844,.025],[.2844,.033],[.284,.034]]);
   ring(iron,[[.224,.269],[.2248,.271],[.2248,.275],[.224,.276]]);
   ring(iron,[[.102,.282],[.102,.277]]);
 }
 // Вентиляция и прибор продолжают работу независимо от положения робота.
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
 let bentMesh,wholeMesh;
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
   const infill=(p,bent)=>grid(p,wire,0,y,.009,len-.116,h-.156,lite?.187:.142,lite?.017:.013,bent);
   if(gate&&x<gateX){
     bentMesh=moving(u);wholeMesh=moving(u);
     infill(bentMesh,true);infill(wholeMesh,false);wholeMesh.visible=false;
   }else infill(u,false);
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
 // Дальний план виден через остекление. Одна панорама на всю длину
 // цеха, без источников света и геометрии для каждого отдельного окна.
 const stacks=[];
 const ridge=surface(lite?768:1536,lite?96:192,(c,w,h)=>{
   let seed=3814;
   const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const sky=c.createLinearGradient(0,0,0,h);
   sky.addColorStop(0,winter?'#132c65':'#3e7299');
   sky.addColorStop(.67,winter?'#5989be':'#e0e6dc');
   sky.addColorStop(1,winter?'#e79c72':'#fbe5be');
   c.fillStyle=sky;c.fillRect(0,0,w,h);
   c.scale(w/1536,h/192);
   if(winter)for(let j=0;j<180;j++){
     c.fillStyle='#fffbda9a';c.fillRect(1536*next(),76*next(),1.7,1.7);
   }
   for(let j=0;j<2;j++){
     c.fillStyle=j?'#2f5674':'#6586a6';c.beginPath();c.moveTo(0,192);
     for(let i=0;i<=1536;i+=4)c.lineTo(i,86+32*j+17*Math.sin(i*.0126)+9*Math.cos(i*.022)+next()*5);
     c.lineTo(1536,192);c.fill();
   }
   for(let x=0;x<1536;){
     const y=114+next()*51,span=21+next()*61;
     c.fillStyle='#1c344b';c.fillRect(x,y,span,92);
     if(winter){c.fillStyle='#bbd5e9';c.fillRect(x,y,span,3);}
     for(let j=y+8;j<192;j+=11)for(let i=x+3;i<x+span-6;i+=10){
       c.fillStyle=next()>.52?'#ffdab0':'#38617e';c.fillRect(i,j,6,5);
     }
     if(next()<.38){
       c.fillStyle='#203349';c.fillRect(x+7,y-42,6,42);c.fillStyle='#ffc879';c.fillRect(x+7,y-42,6,3);
       if(x>40&&x<1370)stacks.push([L+(R-L)*(x+10)/1536,3.8655-.995*(y-42)/192]);
     }
     x+=span+next()*6;
   }
   // Хвоя двух планов. Кисти и снег входят в готовую карту и не рисуются на кадре.
   for(let j=0;j<51;j++){
     const x=next()*1536,s=33+93*next(),lean=next()*6-3;
     const color=j<20?'#234b64':'#0c2638';
     c.fillStyle=color;c.fillRect(x-1,194-s,2,s);
     for(let i=0;i<22;i++)for(const d of [-1,1]){
       const k=i/22,y=194-s+k*s+(next()-.5)*4;
       const r=s*(.035+k*.218)*(.52+.48*next()),u=x+(1-k)*lean;
       for(let m=0;m<2;m++){
         if(m&&!winter)continue;
         c.strokeStyle=m?(d===1?'#68849a':'#cadbec'):color;
         c.lineWidth=m?.9:2.6;c.beginPath();
         for(let p=0;p<8;p++){
           const q=p*.14,xx=u+q*r*d,yy=y+q*r*.56+(next()-.5)*3-m*1.1;
           c.moveTo(xx,yy);c.lineTo(xx+d*(2+3*next()),yy+4*next()+1);
         }
         c.stroke();
       }
     }
   }
 });
 const pane=mat(0xbbd8e6,.16,.51,{map:ridge,emissiveMap:ridge,emissive:0xfff0da,emissiveIntensity:.72,side:T.DoubleSide});
 mesh(root,new T.PlaneGeometry(R-L,.995),pane,(R+L)/2,3.368,-3.194).castShadow=false;
 if(winter&&stacks.length){
   // Зимой пар относится ветром от оголовков. Один буфер на все трубы.
   const count=lite?5:12,g=new T.BufferGeometry(),a=new Float32Array(stacks.length*count*3);
   g.setAttribute('position',new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage));
   const steam=new T.Points(g,new T.PointsMaterial({color:0xe9f3ff,size:.172,map:kit.dot,transparent:true,opacity:lite?.48:.29,depthWrite:false}));
   steam.userData.dynamic=true;steam.frustumCulled=false;root.add(steam);
   const wind=t=>{
     for(let i=0;i<stacks.length;i++)for(let j=0;j<count;j++){
       const k=(i*count+j)*3,u=(t*.227+i*.168+j/count)%1,phase=i*2.7+t*.74+u*2.4;
       a[k]=stacks[i][0]+u*u*(.424+.19*Math.cos(phase));
       a[k+1]=stacks[i][1]+u*(.387+.072*Math.sin(phase));
       a[k+2]=-3.16;
     }
     g.attributes.position.needsUpdate=true;
   };
   wind(0);if(!lite)animate(wind);
 }
 for(const x of xs){
   box(root,iron,x,4.088,-3.079,.089,.484,.133);
   if(!winter)box(root,iron,x,1.938,-3.079,.068,3.876,.069);
 }
 for(const y of [2.876,3.859,4.32])box(root,anodized,(L+R)/2,y,-3.078,R-L+.091,.084,.093);
 for(let i=0;i<4;i++){
   const x=(xs[i]+xs[i+1])*.5;
   for(let j=0;j<4;j++){
     const step=(xs[i+1]-xs[i])/4;
     box(root,iron,x+(j-1.5)*step,4.089,-3.08,Math.hypot(step,.41),.064,.093).rotation.z=(j%2?1:-1)*Math.atan2(.41,step);
   }
   box(root,gold,x,3.851,-3.021,1.628,.026,.023);
   if(!lite)for(const y of [3.87,4.313])bolt(root,x,y,-3.021,.031);
 }
 const board=group(root,2.733,4.089,-2.978);
 box(board,iron,0,0,0,1.888,.512,.083,.012);
 label(board,'ЦЕХ    06',0,0,.043,1.606,.414,'#ffc252','#172637');
 for(const side of [-1,1])box(board,led,side*.857,0,.046,.023,.34,.017);
 if(winter){
   // Отдельный фонарь за ячейкой. На остеклении кристаллы ветвятся от кромки вверх.
   const frost=surface(512,256,(c,w,h)=>{
     const g=c.createLinearGradient(0,0,0,h);
     g.addColorStop(0,'#89dfff5f');g.addColorStop(.19,'#16497f24');g.addColorStop(.74,'#6fb9ed30');g.addColorStop(1,'#daefffcb');
     c.fillStyle=g;c.fillRect(0,0,w,h);
     // Отражение тёплых огней под верхней фрамугой. Одна карта на все
     // пролёты без динамических источников света и дополнительных спрайтов.
     c.lineWidth=1.6;c.strokeStyle='#132536aa';
     const sag=x=>8+33*Math.sin(x*tau/w)**2;
     c.beginPath();c.moveTo(0,8);
     for(let x=0;x<=w;x+=4)c.lineTo(x,sag(x));
     c.stroke();
     for(let j=0;j<12;j++){
       const x=w*(j+.5)/12,y=sag(x),r=24+8*Math.sin(j*2.7);
       const glow=c.createRadialGradient(x,y+5,0,x,y+5,r);
       glow.addColorStop(0,'#fff5b4fa');glow.addColorStop(.21,'#ffd079ac');
       glow.addColorStop(.52,'#ffb35a45');glow.addColorStop(1,'#ffb35a00');
       c.fillStyle=glow;c.fillRect(x-r,y+5-r,2*r,2*r);
       c.fillStyle='#594337';c.fillRect(x-2,y-1,4,4);
       c.fillStyle='#fffbda';c.beginPath();c.ellipse(x,y+5.4,2.1,3.8,0,0,tau);c.fill();
     }
     for(let j=0;j<6;j++){
       const x=47+144*j,cold=c.createLinearGradient(x-50,h,x+156,h);
       cold.addColorStop(0,'#deefff00');cold.addColorStop(.31,'#def4ff11');cold.addColorStop(1,'#d7f0ff00');
       c.fillStyle=cold;c.beginPath();c.moveTo(x-51,0);c.lineTo(x+95,0);
       c.lineTo(x-4,h);c.lineTo(x-158,h);c.fill();
     }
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
   const glass=mat(0xf6faff,.19,.28,{map:frost,side:T.DoubleSide,transparent:true,depthWrite:false,
     emissiveMap:frost,emissive:0xffe6c6,emissiveIntensity:.72});
   const z=-3.078;
   for(const x of xs){
     box(root,iron,x,1.941,z,.068,3.876,.069);
     box(root,anodized,x,.031,z,.241,.062,.197);
     if(!lite)for(const d of [-1,1])bolt(root,x+.078*d,.062,z,.021,'y');
   }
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
     box(root,iron,x,3.856,z+.059,.069,.061,.155);
     cyl(root,nickel,x,3.856-(drop-.207)/2,z+.112,.006,drop-.207,.006,6);
     if(!lite)for(let i=0;i<5;i++){
       const bead=mesh(root,new T.IcosahedronGeometry(i===4?.021:.011,0),i%2?nickel:bright,x,3.856-drop+.238+.038*i,z+.112);
       bead.castShadow=false;
     }
     const pendant=group(root,x,3.856-drop,z+.112);
     pendant.userData.dynamic=true;
     const snow=mesh(pendant,shape,nickel);
     snow.castShadow=false;
     if(!lite){
       const jewel=new T.IcosahedronGeometry(.04,0);
       for(const f of [-1,1]){
         const stone=mesh(pendant,jewel,x>0?red:cyan,0,0,.017*f);
         stone.castShadow=false;
         const bezel=mesh(pendant,new T.TorusGeometry(.046,.006,5,20),bright,0,0,.017*f);
         bezel.castShadow=false;
       }
       for(let j=0;j<6;j++){
         const a=j*pi/3;
         const tip=mesh(pendant,jewel,bright,.216*Math.sin(a),.216*Math.cos(a),0);
         tip.castShadow=false;tip.scale.set(.44,.61,.41);tip.rotation.z=-a;
       }
       const light=lamp(root,x,3.856-drop,z+.024,0xffdb96,.436);
       animate(t=>light.scale.setScalar(.374+.048*Math.sin(t*1.21+x)));
     }
     animate(t=>{
       pendant.rotation.y=.27*Math.sin(1.37*t+x)+.06*Math.sin(.58*t+.74*x);
       pendant.rotation.x=.041*Math.sin(t*1.24+x);
     });
   }
 }
 // Привязка гибких линий к двум звеньям. Исходная сетка неизменна, смещение и
 // нормали на каждом кадре считаются заново, без накопления ошибки при перемотке.
 const ease=u=>u<=0?0:u>=1?1:u*u*u*(10+u*(6*u-15));
 const flex=[power,air,backPipe].map(o=>{
   o.userData.dynamic=true;o.frustumCulled=false;
   const {position,normal}=o.geometry.attributes;
   position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
   const p=position.array.slice(),n=normal.array.slice();
   const first=new Float32Array(position.count),second=new Float32Array(position.count);
   const slack=new Float32Array(position.count);
   for(let j=0;j<position.count;j++){
     const x=p[3*j],y=p[3*j+1];
     first[j]=o===backPipe?ease((y-1.82)/1.62):ease((y-1.28)/1.98);
     second[j]=o===backPipe?0:ease((x+1.53)/1.54);
     // Только свободные пролёты кабеля отклоняются при повороте.
     slack[j]=Math.sin(first[j]*pi)**2+.55*Math.sin(second[j]*pi)**2;
     p[3*j]-=A[0];p[3*j+1]-=A[1];
   }
   return {position,normal,p,n,first,second,slack};
 });
 const v1=B[0]-A[0],v2=B[1]-A[1];
 function bendHoses(c1,s1,c2,s2,sway){
   const ox=v1*(c1-c2)-v2*(s1-s2),oy=v2*(c1-c2)+v1*(s1-s2);
   for(const {position,normal,p,n,first,second,slack} of flex){
     const a=position.array,b=normal.array;
     for(let j=0,i=0;j<position.count;j++,i+=3){
       const w=first[j],v=w*second[j];
       const c=1+(c1-1)*w+(c2-c1)*v,s=s1*w+(s2-s1)*v;
       a[i]=A[0]+c*p[i]-s*p[i+1]+v*ox;
       a[i+1]=A[1]+s*p[i]+c*p[i+1]+v*oy;
       a[i+2]=p[i+2]+slack[j]*sway;
       b[i]=c*n[i]-s*n[i+1];b[i+1]=s*n[i]+c*n[i+1];
     }
     position.needsUpdate=true;normal.needsUpdate=true;
   }
 }
 // Прямая и обратная подача. Губки сходятся на цилиндрической шейке.
 // Деталь меняет опору только по завершении захвата и после полного опускания.
 const half=7.2,homeR=C[0]-A[0],farR=Math.hypot(destX-A[0],destZ-z0);
 const turnAngle=-Math.atan2(destZ-z0,destX-A[0]),pickH=seat+.21+1.327;
 const L1=Math.hypot(v1,v2),L2=Math.hypot(C[0]-B[0],C[1]-B[1]);
 const strut0=Math.atan2(p3[1]-p1[1],p3[0]-p1[0]),up=V(0,1,0),direction=V(0,0,0);
 const rodLength=1.577;
 rod.scale.y=rodLength;
 let lastSample;
 // Кинематика камеры и захвата использует одну траекторию. Поддерживается
 // переход к произвольной секунде, в том числе в середине обратного хода.
 function pathAt(seconds){
   const t=Math.max(0,half-Math.abs(half-seconds));
   const approach=ease(t/1.1),closed=ease((t-1.12)/.45)-ease((t-5.86)/.45);
   const lift=ease((t-1.65)/1.23)-ease((t-4.55)/1.26),turn=ease((t-2.67)/2.08);
   const leave=ease((t-6.35)/.64),angle=turn*turnAngle;
   const r=homeR+(farR-homeR)*turn-.212*Math.sin(turn*pi);
   const h=pickH+(C[1]-pickH)*(1-approach+leave)+(4.19-pickH)*lift;
   return {closed,angle,turn,r,h,lift};
 }
 function sample(seconds){
   const demo=seconds>=0;
   wholeMesh.visible=demo;bentMesh.visible=!demo;
   if(seconds===lastSample)return;
   lastSample=seconds;
   const {closed,angle,r,h,lift,turn}=pathAt(seconds);
   turntable.axis.rotation.y=angle;
   // Обратная кинематика для локтя сверху. Длины обоих звеньев постоянны.
   const h0=h-A[1];
   const joint=-Math.acos(Math.max(-1,Math.min(1,(r*r+h0*h0-L1*L1-L2*L2)/(2*L1*L2))));
   const baseAngle=Math.atan2(h0,r)-Math.atan2(L2*Math.sin(joint),L1+L2*Math.cos(joint));
   const a=baseAngle-arm1.rotation.z,b=baseAngle+joint-arm2.rotation.z;
   const ca=Math.cos(a),sa=Math.sin(a);
   shoulder.axis.rotation.z=a;
   elbow.axis.position.set(A[0]+ca*v1-sa*v2,A[1]+sa*v1+ca*v2,z0);
   elbow.axis.rotation.z=b;
   hand.position.set(A[0]+r,h,z0);
   // Координаты пальца серьги берём на самой челюсти. Вылет штока
   // определяется расстоянием между осями, без растяжения металла.
   const opening=(1-closed)*.184,co=Math.cos(opening),so=Math.sin(opening);
   const dx=.181+.067*co+.173*so,dy=Math.sqrt(.29*.29-dx*dx);
   shuttle.position.y=-.761+.067*so-.173*co-dy;
   bellows.scale.y=-shuttle.position.y-.98;
   for(const [finger,sign,toggle] of fingers){
     finger.rotation.z=sign*opening;
     toggle.position.set(sign*.06,shuttle.position.y,.136);
     toggle.rotation.z=Math.atan2(dy,sign*dx);
   }
   const x=p3[0]-A[0],y=p3[1]-A[1];
   direction.set(A[0]+ca*x-sa*y-p1[0],A[1]+sa*x+ca*y-p1[1],0);
   sleeve.axis.rotation.z=Math.atan2(direction.y,direction.x)-strut0;
   const extension=direction.length();
   direction.normalize();
   rod.position.set(...p1).addScaledVector(direction,extension-rodLength*.5);
   rod.quaternion.setFromUnitVectors(up,direction);
   const sway=.017*Math.sin(turn*tau)*Math.sin(turn*pi)+.007*Math.sin(lift*tau)*Math.sin(lift*pi);
   bendHoses(ca,sa,Math.cos(b),Math.sin(b),sway);
   blank.position.set(A[0]+r*Math.cos(angle),seat+(4.19-pickH)*lift,z0-r*Math.sin(angle));
   // Оборот начинается только после выхода губок выше верхнего торца
   // и завершается до обратного подхода. Вычисляется и при перемотке.
   const u=Math.min(1,Math.max(0,(seconds-6.674)/1.052));
   const turnIndex=u<.2?u*u/.32:u>.8?1-(1-u)*(1-u)/.32:(u-.1)/.8;
   scan.emissiveIntensity=.05+1.57*(ease((seconds-6.49)/.27)-ease((seconds-7.64)/.27));
   spindle.rotation.y=turnIndex===1?0:turnIndex*tau;
   blank.rotation.y=angle+spindle.rotation.y;
 }
 sample(-1);
 // Мягкое сопровождение захвата. На обратном пути отъезжаем к общему виду,
 // чтобы увидеть весь цикл относительно ограждения. Без анимации используется view.
 function viewAt(t){
   const pickup=ease(t/1.82)-ease((t-1.97)/2.5);
   const drop=ease((t-3.98)/2.47)-ease((t-8.57)/3.18);
   const pan=ease((t-1.88)/4.99)-ease((t-7.22)/5.83);
   const rise=ease((t-1.63)/1.45)-ease((t-4.47)/1.51);
   return {
     target:[-.29+1.528*pickup-.254*drop,2.74-.376*pickup-.357*drop+.24*rise,.428-.731*pickup+.912*drop],
     distance:10.35-4.71*pickup-5.3*drop,
     azimuth:-.327+.249*pickup-.345*pan,
     elevation:.538-.163*pickup-.166*drop
   };
 }
 function driverView(seconds){
   const {angle,r,h,lift,turn,closed}=pathAt(seconds);
   // Сопровождаем точку контакта. На возврате смотрим на вторую губку,
   // при подлёте отклоняемся от оси, чтобы в кадре было видно опору.
   const reverse=ease((seconds-5.92)/2.56)-ease((seconds-12.65)/1.75);
   const standOff=(h-pickH-(4.19-pickH)*lift)/(C[1]-pickH);
   const azimuth=angle-.377+.468*turn+.462*reverse;
   const liftY=h-1.1-.174*standOff;
   return {
     target:[A[0]+r*Math.cos(angle),liftY,z0-r*Math.sin(angle)],
     distance:2.418+.415*standOff-.268*closed+.192*lift,
     azimuth,elevation:.329+.105*turn+.095*standOff-.123*lift
   };
 }
 const cycle={
   duration:half*2,
   view:viewAt(0),viewAt,driverView,
   stages:[[0,'Подход к детали'],[1.12,'Захват'],[1.65,'Подъём'],[2.67,'Перенос'],
     [4.55,'Укладка на стойку'],[5.86,'Освобождение детали'],[6.35,'Отвод захвата'],
     [6.674,'Контрольный оборот'],[7.726,'Обратный ход'],[8.09,'Захват со стойки'],[8.59,'Подъём'],
     [9.65,'Возврат к столу'],[11.52,'Укладка в гнездо'],[12.83,'Освобождение детали'],[13.3,'Отвод захвата']],
   sample
 };
 return {
   cycle,center:[0,1.42,0],azimuth:.29,elevation:.434,
   detail:{target:[-.388,4.103,-.142],distance:2.49,azimuth:-.324,elevation:.201,name:'Редуктор локтя'},
   points:[
     {target:[-.22,1.09,.05],distance:13.05,azimuth:-.42,elevation:1.04},
     {target:[gateX,1.18,F],distance:4.83,azimuth:.16,elevation:.209},
     {target:[-.05,2.726,z0],distance:7.92,azimuth:.263,elevation:.326}
   ]
 };
}
