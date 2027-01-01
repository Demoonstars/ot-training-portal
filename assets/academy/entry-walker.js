import {texture,random} from './volume-kit.js?v=3';

// Система проходной, метры. Вперёд — отрицательная Z. Время задаёт общая шкала сцены.
export function walker(k,p){
 const {root,group,mesh,mat,shadow,T,winter,lite}=k;
 const pi=Math.PI,sin=Math.sin,cos=Math.cos,rand=random(38421),sides=[-1,1];
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,u)=>a+(b-a)*u;
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))-smooth((t-c)/(d-c));
 const joint=(parent,x,y,z)=>{const j=group(parent,x,y,z);j.userData.dynamic=true;return j;};
 // Общая фактура и цвет в вершинах. Статические фрагменты сливаются отдельно внутри каждого сустава.
 const clothMap=texture(lite?64:192,lite?64:192,(c,w,h)=>{
   const a=c.createImageData(w,h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const n=(j*w+i)*4,v=229+rand()*22-((i+j*2)%4===0?20:0);
     a.data[n]=a.data[n+1]=a.data[n+2]=v;a.data[n+3]=255;
   }
   c.putImageData(a,0,0);
 });
 clothMap.wrapS=clothMap.wrapT=T.RepeatWrapping;
 const cloth=mat(0xffffff,.034,.79,{vertexColors:true,map:clothMap,...(lite?{}:{bumpMap:clothMap,bumpScale:.00028})});
 const navy=0x203747,dark=0x132331,blue=0x38556b,ink=0x0f1922,sole=0x242729;
 const orange=winter?0xff7926:0xfaa51b,light=0xe6efe8,skin=0xd99c76,glove=winter?0x253947:skin;
 const color=new T.Color();
 function piece(parent,g,tint,x=0,y=0,z=0){
   const a=g.attributes.position,arr=new Float32Array(a.count*3);
   color.set(tint);
   for(let i=0;i<a.count;i++)color.toArray(arr,i*3);
   g.setAttribute('color',new T.BufferAttribute(arr,3));
   return mesh(parent,g,cloth,x,y,z);
 }
 function pad(parent,tint,x,y,z,w,h,d){
   const o=piece(parent,new T.BoxGeometry(),tint,x,y,z);o.scale.set(w,h,d);return o;
 }
 function oval(parent,tint,x,y,z,w,h,d,n=lite?6:9){
   const o=piece(parent,new T.SphereGeometry(1,n,Math.ceil(n*.68)),tint,x,y,z);
   o.scale.set(w,h,d);return o;
 }
 // Продольные сечения от низа к верху. Складки на локтях, под коленями и по бокам.
 function cut(parent,tint,sections,n=lite?8:16,crease=0){
   const xyz=[],uv=[],ix=[];
   for(let j=0;j<sections.length;j++){
     const [y,rx,rz,z=0,x=0]=sections[j];
     for(let i=0;i<=n;i++){
       const a=2*pi*i/n,d=1+crease*(sin(4*a+j*.9)+.52*cos(7*a+j));
       xyz.push(x+rx*sin(a)*d,y+crease*.06*cos(a*3+j*.9),z-rz*cos(a)*d);
       uv.push(i/n,y*3);
       const q=j*(n+1)+i;
       if(j&&i<n)ix.push(q-n-1,q,q-n,q-n,q,q+1);
     }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(ix);g.computeVertexNormals();
   if(typeof tint!=='function')return piece(parent,g,tint);
   // Световозвращающие полосы и кокетка вшиты в сам крой. Так складки ткани
   // не пробивают поверхностный слой при наклоне и повороте плеча.
   const flat=g.toNonIndexed(),result=piece(parent,flat,navy),t=flat.attributes.color.array;
   for(let j=1;j<sections.length;j++)for(let i=0;i<n;i++){
     color.set(tint((sections[j-1][0]+sections[j][0])/2,pi*2*(i+.5)/n));
     const off=((j-1)*n+i)*18;
     for(let q=0;q<18;q+=3)color.toArray(t,off+q);
   }
   g.dispose();
   return result;
 }
 const trunk=joint(root),head=joint(trunk,0,.626,-.021);
 const core=group(trunk);
 if(winter)core.scale.set(1.03,1,1.055);
 const vest=(y,a)=>{
   if(y<.142)return navy;
   const band=(y>.195&&y<.231)||(y>.267&&y<.305);
   const vertical=y>.305&&y<.539&&Math.abs(Math.abs(sin(a))-.61)<.123;
   return band||vertical?light:orange;
 };
 const chest=[[-.067,.006,.003],[-.051,.174,.128],[-.022,.19,.139],[.037,.193,.142],[.091,.173,.129],
   [.141,.189,.138],[.146,.192,.144],[.195,.191,.144],[.231,.194,.145],[.267,.2,.152],[.305,.204,.153],[.395,.217,.151],
   [.47,.224,.141],[.516,.189,.121],[.539,.124,.105],[.554,.086,.092]];
 cut(core,vest,chest,lite?24:48,.016);
 for(const s of sides){
   for(const f of [-1,1]){
     pad(core,ink,s*.114,.122,f*.12,.097,.012,.013).rotation.y=s*f*.49;
   }
   if(!lite){
     pad(core,orange,s*.064,.362,-.146,.095,.08,.019).rotation.y=s*.23;
     pad(core,navy,s*.064,.389,-.157,.09,.019,.013).rotation.y=s*.23;
     pad(core,light,s*.063,.388,-.164,.029,.006,.004).rotation.y=s*.23;
     pad(core,blue,s*.07,.062,-.135,.011,.092,.008).rotation.z=s*.62;
   }
 }
 // Молния повторяет выпуклость груди и изгиб воротника.
 for(let j=3;j<chest.length-1;j++){
   const [y,,r]=chest[j],[y1,,r1]=chest[j+1];
   const tilt=Math.atan2(r-r1,y1-y),d=Math.hypot(y-y1,r-r1);
   pad(core,dark,0,(y+y1)/2,-(r+r1)/2-.001,.017,d+.004,.011).rotation.x=tilt;
   if(!lite){
     const n=Math.max(1,Math.round(d/.008));
     for(let q=0;q<n;q++){
       const u=(q+.5)/n;
       pad(core,blue,0,mix(y,y1,u),-mix(r,r1,u)-.007,.006,.003,.002).rotation.x=tilt;
     }
   }
 }
 pad(core,light,0,.457,-.152,.008,.031,.006).rotation.x=.135;
 // На спине маркировка без персональных данных и съёмный зимний капюшон.
 pad(core,navy,0,.394,.153,.143,.062,.015);
 for(let i=0;i<4;i++)pad(core,i===3?orange:light,.024*i-.036,.394,.162,.014,.026,.004).rotation.z=-.42;
 if(winter){
   oval(core,navy,0,.48,.112,.175,.1,.077,lite?9:16);
   oval(core,blue,0,.513,.126,.159,.059,.069,lite?8:16);
 }
 cut(trunk,skin,[[.50,.061,.059],[.595,.056,.05,-.005],[.635,.056,.052,-.014],[.67,.054,.068,-.022]]);
 cut(trunk,dark,[[.496,.131,.101],[.53,.125,.11],[winter?.582:.555,.104,.096],[winter?.584:.556,.063,.063]],lite?12:22);
 // Отдельная сетка лица с распределением вершин к переносице, губам и надбровью.
 // Для мелких деталей берём уже имеющуюся текстуру вымышленного лица из учебника.
 const faceMap=texture(lite?256:512,lite?256:512,(c,w,h)=>{
   c.scale(w/512,h/512);c.fillStyle='#ca956f';c.fillRect(0,0,512,512);
   const spot=(x,y,w,h,tint)=>{c.fillStyle=tint;c.beginPath();c.ellipse(x,y,w,h,0,0,pi*2);c.fill();};
   for(const s of sides){
     spot(256+s*62,195,36,6,'#51311d');spot(256+s*62,224,25,8,'#b19885');
     spot(256+s*62,224,11,10,'#4e352c');spot(254+s*62,221,3,3,'#fffaf7');
     spot(256+s*17,296,7,3,'#88503e');
   }
   spot(256,359,48,8,'#a76455');spot(256,358,48,2,'#643831');
 });
 const skinMat=mat(0xfff6f0,0,.74,{map:faceMap});
 const faceRows=[
 // Высота на исходной развёртке, радиус и глубина затылка, лица и висков (мм)
   [457,3,55,61,57],[448,42,18,89,51],[428,59,-3,94,34],[401,72,-33,94,14],
   [375,76,-47,98,4],[365,77,-52,99,3],[357,78,-56,99,2],[348,78,-63,99,1],
   [323,79,-76,98,0],[304,80,-82,96,-1],[294,81,-86,96,-2],[281,82,-90,95,-3],
   [268,83,-96,96,-4],[248,84,-101,96,-5],[225,85,-106,92,-5],[212,85,-108,93,-5],
   [190,84,-110,97,-5],[166,82,-105,94,-6],[135,81,-101,92,-7],
   [104,77,-94,89,-8],[76,68,-90,80,-10],[49,51,-71,62,-8],[17,1,-7,-5,-6]
 ];
 const xyz=[],uv=[],ix=[],cols=lite?28:58,gauss=x=>Math.exp(-x*x);
 for(let j=0;j<faceRows.length;j++){
   const [row,radius,back,front,temple]=faceRows[j];
   for(let i=0;i<=cols;i++){
     const a=2*i/cols-1,theta=pi*(.39*a+.61*a*a*a),c=cos(theta),s=sin(theta);
     const x=radius*s,u=Math.abs(x);
     let depth=temple+(c>0?(front-temple)*Math.pow(c,.78):(temple-back)*c);
     if(c>0){
       depth+=gauss(x/12)*(17*gauss((row-267)/40)+15*gauss((row-282)/14))
         +8*gauss((u-13)/6)*gauss((row-290)/10)-6*gauss((u-34)/20)*gauss((row-225)/17)
         +5*gauss((u-42)/19)*gauss((row-258)/21)+6*gauss((u-32)/29)*gauss((row-191)/17)
         +gauss(x/24)*(5*gauss((row-348)/9)+6*gauss((row-365)/6)-4*gauss((row-381)/8))
         +6*gauss(x/26)*gauss((row-420)/19);
     }
     xyz.push(.001*x,.068-(row-224)*.000575,-.001*depth);
     const wrap=clamp((.52-c)*1.47),side=mix(256-132*s,256-Math.sign(s)*(124-21*cos(theta*3.1)),wrap);
     const v=mix(row,Math.min(314,Math.max(167,row+11)),wrap);
     const limit=121-17*smooth((v-286)/84)-66*smooth((v-368)/86);
     const skinU=mix(side,256-73*s,clamp((row-372)/55));
     // На висках небольшой участок щеки повторяется вдоль дуги, без растяжки до затылка.
     const angle=Math.abs(theta),width=Math.min(limit,Math.abs(skinU-256));
     const sideU=limit-(18+11*smooth((v-257)/70))*(1-Math.abs(cos((angle-.97)*4.3)));
     const mapped=mix(width,sideU,smooth((angle-.87)/.22));
     uv.push((256-Math.sign(s)*mapped)/512,1-v/512);
     const q=j*(cols+1)+i;
     if(j&&i<cols)ix.push(q-cols-1,q,q-cols,q-cols,q,q+1);
   }
 }
 const face=new T.BufferGeometry();
 face.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 face.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 face.setIndex(ix);face.computeVertexNormals();mesh(head,face,skinMat);
 if(typeof Image!=='undefined'){
   const pic=new Image();pic.decoding='async';
   pic.onload=()=>{
     if(!root.parent)return;
     // Меняется содержимое существующей карты. При сбое сети остаётся нарисованное лицо.
     const canvas=faceMap.image;
     const c=canvas.getContext('2d');
     c.resetTransform();c.drawImage(pic,0,0,canvas.width,canvas.height);
     faceMap.needsUpdate=true;k.invalidate?.();
   };
   pic.src=new URL('./art/operator-lite.webp',import.meta.url);
 }
 const lids=joint(head,0,.068,-.081);
 for(const s of sides){
   oval(head,skin,s*.085,.054,-.003,.016,.034,.017);
   oval(head,0xb56144,s*.094,.054,-.009,.007,.022,.009);
   oval(head,0x362b26,s*.081,.089,.019,.011,.036,.048).rotation.x=.12;
   oval(lids,skin,s*.037,.001,.002,.021,.009,.006).rotation.y=-s*.32;
   if(!lite)oval(lids,0x4a2d23,s*.037,-.004,0,.019,.0017,.005).rotation.y=-s*.32;
 }
 oval(head,0x352924,0,.076,.061,.084,.085,.057,lite?9:17);
 if(winter){
   cut(head,navy,[[.104,.094,.108,.007],[.153,.103,.119,.011],[.183,.097,.117,.012],[.204,.083,.092,.019],[.222,.047,.061,.027],[.228,.001,.005,.028]],lite?14:28,.022);
   cut(head,blue,[[.101,.093,.108,.005],[.104,.101,.117,.009],[.143,.106,.12,.009],[.149,.101,.117,.009]],lite?18:32);
   cut(head,orange,[[.139,.107,.121,.009],[.146,.107,.121,.009]],lite?18:32);
   if(!lite)for(let i=0;i<38;i++){
     const a=2*pi*i/38;
     pad(head,navy,.104*sin(a),.121,.009-.118*cos(a),.004,.033,.004).rotation.y=-a;
   }
 }else{
   cut(head,navy,[[.103,.091,.106,.001],[.143,.099,.119,.005],[.185,.089,.103,.008],[.204,.067,.071,.013],[.211,.002,.002,.009]],lite?14:24);
   oval(head,orange,0,.104,-.098,.097,.008,.076,lite?9:16).rotation.x=-.11;
   oval(head,navy,0,.108,-.098,.098,.007,.076,lite?9:16).rotation.x=-.11;
 }
 pad(head,orange,0,.123,-.108,.039,.022,.007);
 pad(head,ink,0,.123,-.112,.022,.006,.003);
 // Пропуск без ФИО и номера. На время касания плоскость карты параллельна датчику.
 const cardMap=texture(lite?96:192,lite?144:288,(c,w,h)=>{
   c.scale(w/192,h/288);
   c.fillStyle='#fffbec';c.fillRect(0,0,192,288);
   c.fillStyle='#057773';c.fillRect(5,5,182,56);
   c.fillStyle='#fff';c.font='700 28px Arial';c.fillText('ПРОПУСК',25,44);
   c.fillStyle='#bccfc8';c.fillRect(23,81,76,93);
   c.fillStyle='#284158';c.beginPath();c.arc(61,115,22,0,2*pi);c.fill();
   c.beginPath();c.ellipse(61,170,33,27,0,pi,2*pi);c.fill();
   c.strokeStyle='#267c78';c.lineWidth=7;
   for(let j=0;j<3;j++){
     c.beginPath();c.arc(112,123,14+j*14,-.83,.83);c.stroke();
   }
   for(let i=0;i<3;i++)c.fillRect(23,192+i*18,142-25*i,7);
   c.fillStyle='#e7951d';c.fillRect(0,252,192,36);
 });
 const cardPrint=mat(0xffffff,.07,.39,{map:cardMap});
 const angle=.97,grip=.136,reachZ=.176-grip+grip*sin(angle);
 let pass;
 const parts=sides.map(s=>{
   const thigh=joint(root),calf=joint(root),boot=joint(root);
   const upper=joint(root),sleeve=joint(root),fist=joint(root);
   const shoeShadow=shadow(root,0,.115,0,.285,.444,.95);shoeShadow.userData.dynamic=true;
   cut(thigh,navy,[[-.055,.019,.027],[-.036,.068,.074],[.025,.078,.082],[.092,.078,.081],[.141,.088,.096],[.235,.093,.106],[.322,.097,.123],[.412,.097,.132],[.466,.083,.101],[.489,.022,.028]],lite?8:16,.031);
   cut(thigh,blue,[[.048,.081,.088],[.118,.086,.096]],lite?8:16,.024);
   pad(thigh,blue,s*.089,.238,.012,.025,.137,.134).rotation.z=-s*.065;
   pad(thigh,ink,s*.097,.286,.012,.027,.039,.14).rotation.z=-s*.065;
   pad(thigh,light,s*.113,.286,.007,.004,.015,.045);
   cut(calf,navy,[[-.018,.041,.043],[.046,.043,.05],[.083,.052,.059],[.161,.067,.064],[.26,.073,.087,.013],[.337,.068,.08,.006],[.396,.078,.079],[.444,.075,.082],[.481,.062,.066],[.505,.006,.007]],lite?8:16,.038);
   for(const [color,y,h] of [[orange,.157,.019],[light,.179,.04]]){
     cut(calf,color,[[y,.073,.075,.003],[y+h,.077,.081,.007]],lite?8:16,.02);
   }
   // Пятка, подносок и рифлёная подошва. Ноль по оси Y — центр голеностопа.
   cut(boot,ink,[[-.094,.005,.014,-.068],[-.093,.062,.151,-.068],[-.062,.064,.155,-.068],[-.056,.058,.15,-.068]],lite?10:20);
   cut(boot,sole,[[-.067,.064,.154,-.068],[-.035,.068,.156,-.068],[-.012,.063,.149,-.068],[.009,.061,.112,-.039],[.039,.061,.076,-.004],[.091,.066,.079],[.1,.051,.056]],lite?10:20);
   oval(boot,ink,0,-.045,-.157,.063,.042,.071);
   pad(boot,orange,0,-.023,.076,.058,.012,.006);
   if(!lite){
     for(let i=0;i<6;i++)pad(boot,ink,0,-.09,.044-.045*i,.107,.012,.023);
     for(let i=0;i<4;i++)pad(boot,ink,0,.004+.011*i,-.133+i*.016,.067,.011,.014).rotation.z=(i%2?.13:-.13);
   }
   cut(upper,y=>y<.111?navy:y<.153?light:y<.166?navy:orange,[[-.056,.03,.021],[-.031,.066,.07],[.038,.073,.081],[.111,.079,.089],
     [.153,.086,.095],[.166,.084,.096],[.21,.088,.101],[.279,.088,.098],[.328,.079,.086],[.36,.06,.065],[.384,.004,.004]],lite?10:20,.025);
   cut(sleeve,y=>y<.055?blue:y>.075&&y<.097?light:navy,[[-.01,.036,.035],[.013,.051,.046],[.055,.064,.061],[.075,.064,.065],[.097,.064,.065],[.116,.061,.065],[.168,.064,.071],[.209,.067,.078],[.277,.064,.074],[.307,.057,.063],[.334,.004,.009]],lite?8:16,.036);
   oval(fist,glove,0,-.044,0,.047,.067,.024);
   for(let i=0;i<4;i++){
     const x=-.032+i*.021,len=[.035,.04,.038,.03][i];
     oval(fist,glove,x,-.083-len*.51,.007,.012,len,.011,lite?5:8).rotation.x=s<0?-.11:-.71;
     if(!lite)oval(fist,glove,x,-.086-len*1.25,s<0?.007:.031,.011,.018,.01,7).rotation.x=s<0?.3:-1.12;
   }
   oval(fist,glove,s*.04,-.054,-.015,.016,.045,.016).rotation.z=s*.18;
   oval(fist,glove,s*.035,-.11,-.014,.014,.037,.014).rotation.z=-s*.34;
   if(winter)pad(fist,blue,0,-.045,-.022,.056,.029,.009);
   if(s<0){
     pass=joint(fist,0,-grip,0);
     pad(pass,light,-.032,-.176+grip,0,.072,.111,.003);
     const print=mesh(pass,new T.PlaneGeometry(.071,.109),cardPrint,-.032,-.176+grip,-.002);
     print.rotation.y=pi;
   }
   return {s,thigh,calf,boot,upper,sleeve,fist,shoeShadow};
 });
 const bodyShadow=shadow(root,0,.115,0,1.28,1.03,.59);bodyShadow.userData.dynamic=true;
 // Два выдоха, когда сотрудник остановился. Исходная точка во рту, частицы
 // расширяются при движении вперёд и чуть поднимаются по мере рассеивания.
 let vapor;
 if(winter&&!lite){
   const count=38,positions=new T.Float32BufferAttribute(new Float32Array(count*3),3);
   const clouds=new T.BufferGeometry();
   clouds.setAttribute('position',positions);
   const mist=new T.PointsMaterial({color:0xe6f3ff,map:k.dot,transparent:true,opacity:.08,
     depthWrite:false,toneMapped:false,sizeAttenuation:true,size:.16});
   const plume=new T.Points(clouds,mist);
   plume.frustumCulled=false;head.add(plume);
   const points=Array.from({length:count},()=>[rand()*.31,rand()-.5,rand()-.5,rand()]);
   vapor=t=>{
     const u=t<8?t-3.18:t-11.46;
     plume.visible=u>0&&u<1.32;
     if(!plume.visible)return;
     mist.opacity=.077*pulse(u,0,.17,.37,1.32);
     mist.size=.115+.134*u;
     let live=0;
     for(const [delay,x,y,z] of points){
       const age=u-delay;
       if(age<0)continue;
       const swell=.014+.163*age;
       positions.setXYZ(live++,x*swell+.026*age*age,
         -.01+y*swell+.099*age*age,-.126-(.267+.136*z)*age);
     }
     clouds.setDrawRange(0,live);positions.needsUpdate=true;
   };
 }
 // Координаты пяток в каждом двойном опорном положении. Одновременно движется только одна стопа.
 const entry=[[2.28,2.34],[1.8,2.34],[1.8,1.28],[.72,1.28],[.72,.84]];
 const exit=[[.72,.84],[.72,.16],[-.41,.16],[-.41,-1.02],[-1.61,-1.02],[-1.61,-2.18],[-2.72,-2.18],[-2.72,-2.62]];
 const centre=pair=>(pair[0]+pair[1])*.5;
 const up=new T.Vector3(0,1,0),temp=new T.Vector3(),v=new T.Vector3(),pivot=new T.Vector3(),pole=new T.Vector3();
 const hip=new T.Vector3(),ankle=new T.Vector3(),shoulder=new T.Vector3();
 // Аналитическое решение двух звеньев, полюс фиксирует сторону сгиба.
 // Все векторы переиспользуются. Ни шага интегрирования, ни накопленных углов.
 function bone(j,from,to,nominal){
   j.position.copy(from);temp.subVectors(to,from);
   const length=temp.length();
   j.quaternion.setFromUnitVectors(up,temp.multiplyScalar(1/length));
   j.scale.y=length/nominal;
 }
 function solve(a,b,base,end,u,w){
   v.subVectors(end,base);
   const len=v.length();v.multiplyScalar(1/len);
   const along=(u*u-w*w+len*len)/(2*len),height=Math.sqrt(Math.max(0,u*u-along*along));
   pole.addScaledVector(v,-pole.dot(v)).normalize();
   pivot.copy(base).addScaledVector(v,along).addScaledVector(pole,height);
   bone(a,pivot,base,u);bone(b,end,pivot,w);
 }
 function pose(t){
   const leaving=t>=6.5,path=leaving?exit:entry,count=path.length-1;
   const pace=clamp((t-(leaving?6.5:.6))/(leaving?4.5:2.6))*count;
   const step=Math.min(count-1,Math.floor(pace)),phase=pace-step;
   const a=path[step],b=path[step+1],f=smooth(phase),lift=sin(pi*phase);
   const z0=centre(a),z1=centre(b);
   const dz0=step?.5*(z1-centre(path[step-1])):0,dz1=step+1<count?.5*(centre(path[step+2])-z0):0;
   const z=mix(z0,z1,f)+phase*(1-phase)*mix(dz0,-dz1,phase);
   const gait=clamp(Math.min(pace*2,(count-pace)*2)),sway=(a[0]===b[0]?-1:1)*lift;
   const swing=(leaving?1:-1)*cos(pi*pace)*gait;
   const reach=pulse(t,3.21,4.52,5.27,6.34);
   const tap=pulse(t,4.12,4.55,5.25,5.78);
   const look=pulse(t,2.19,3.83,5.18,6.38),tilt=pulse(t,3.06,4.43,5.36,6.32);
   const survey=-.69*pulse(t,10.08,11.8,12.79,14.24)+.61*pulse(t,13.71,14.93,15.48,17.4);
   const shift=.018*sin(t*1.63)*pulse(t,11,12.31,16.56,18);
   const x=-3.30+.032*sway-.037*tilt+shift;
   const y=1.045-.024*gait+.023*lift*lift-.01*tilt;
   trunk.position.set(x,y,z-.049*tilt);
   trunk.rotation.set(-.04-.046*gait-.105*tilt+.005*sin(3*t),.091*swing+.195*tilt+.33*survey,-.042*sway+.045*tilt-shift,'YXZ');
   trunk.updateMatrix();
   head.rotation.set(-.049-.34*look+.02*sin(2*t)+.019*lift,.014*cos(t*3.1)+.46*look+.72*survey-.092*swing,.042*sway-.046*tilt+.051*survey,'YXZ');
   lids.scale.y=.001+.999*Math.max(pulse(t,1.15,1.22,1.24,1.34),pulse(t,5.77,5.84,5.89,6.03),pulse(t,10.83,10.9,10.94,11.06),pulse(t,14.38,14.44,14.49,14.6));
   lids.visible=lids.scale.y>.03;
   if(vapor)vapor(t);
   bodyShadow.position.set(x,.12,z);
   for(let i=0;i<2;i++){
     const {s,thigh,calf,boot,upper,sleeve,fist,shoeShadow}=parts[i];
     const dz=b[i]-a[i],stride=Math.min(1,Math.abs(dz)*1.32);
     const roll=-.28*sin(2*pi*phase)*lift*stride;
     const rise=(.099-.033*phase)*lift*lift*stride;
     ankle.set(-3.3+s*(.097+.009*stride*lift),.212+rise,mix(a[i],b[i],f));
     hip.set(x+s*.092,y,z-.019*s*swing);
     pole.set(s*.12,0,-1);
     solve(thigh,calf,hip,ankle,.445,.443);
     boot.position.copy(ankle);boot.rotation.set(roll,-.083*s,0,'YXZ');
     shoeShadow.position.set(ankle.x,.121,ankle.z-.063);
     shoeShadow.scale.set(.293-rise,.421-rise,1);
     shoulder.set(s*.211,.439,0).applyMatrix4(trunk.matrix);
     const wrist=fist.position;
     wrist.set(x+s*(.267-.012*gait),y-.125+.035*gait+.026*s*swing,z-.12+s*.189*swing);
     const swipe=i===0?reach:0;
     if(i===0){
       // Мягкая дуга поднесения. Сначала поднять кисть, затем положить карту на площадку.
       const advance=smooth((swipe-.44)/.56);
       pass.rotation.x=swipe*(pi/2-angle);
       wrist.x=mix(wrist.x,-3.813+.032*cos(.225)+reachZ*sin(.225),advance)+.038*sin(pi*swipe);
       wrist.y=mix(wrist.y,1.331+grip*cos(angle),smooth(swipe*1.76))+.055*sin(pi*swipe)+.061*(swipe-tap);
       wrist.z=mix(wrist.z,.242+reachZ*cos(.225)-.032*sin(.225),advance);
     }
     fist.rotation.set(mix(.113-.095*s*swing,angle,smooth(swipe*1.79)),mix(-s*1.14,.225,smooth(swipe*1.62)),s*.17*(1-smooth(swipe*1.62)),'YXZ');
     pole.set(s*(.235-.139*gait+swipe*.12),-.48+.552*swipe,1+.12*swipe);
     solve(upper,sleeve,shoulder,wrist,.32,.282);
   }
 }
 pose(0);
 return pose;
}
