import {portrait} from './entry-portrait.js?v=6';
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
     const n=(j*w+i)*4;
     const warp=i%16,weft=j%16,grid=warp===0||weft===0?-12:warp===1||weft===1?10:0;
     const v=239+rand()*15-((i+j*2)%4===0?23:0)+grid
       -((j>>1)%2!==(i>>1)%2?9:0)-8*(.5+.5*cos((i-3*j)*pi/8));
     a.data[n]=a.data[n+1]=a.data[n+2]=v;a.data[n+3]=255;
   }
   c.putImageData(a,0,0);
 });
 clothMap.wrapS=clothMap.wrapT=T.RepeatWrapping;
 const cloth=mat(0xffffff,.016,.83,{vertexColors:true,map:clothMap,...(lite?{}:{bumpMap:clothMap,bumpScale:.00033})});
 // Маленькая карта пор для кожи шеи и открытых рук, без повторения плетения куртки.
 const pores=texture(lite?96:192,lite?96:192,(c,w,h)=>{
   const a=c.createImageData(w,h),noise=random(63892);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const n=(j*w+i)*4,v=noise()+noise()+noise()-1.5;
     const freckles=noise()<.018?noise()*46:0;
     const hue=2.8*cos(8*pi*i/w+sin(j*12*pi/h))+2.7*cos((i+j)*14*pi/w);
     a.data[n]=241+v*15-freckles*.58+hue;
     a.data[n+1]=237+v*17-freckles-.9*hue;
     a.data[n+2]=235+v*19-freckles-.7*hue;
     a.data[n+3]=255;
   }
   c.putImageData(a,0,0);
 });
 pores.wrapS=pores.wrapT=T.RepeatWrapping;
 const tissue=mat(0xfffcfa,0,.62,{vertexColors:true,map:pores,emissive:0x9d4732,emissiveIntensity:.048,
   ...(lite?{}:{bumpMap:pores,bumpScale:.00012})});
 const navy=0x203749,dark=0x112230,blue=0x415e71,ink=0x111823,sole=0x282b30;
 const trim=0x607a88,warm=0x9e421e,coal=0x2a4152,thread=0xebad65,graphite=0x162936;
 const orange=winter?0xf37928:0xf29a1a,light=0xd9e8e4,skin=0xbc8668,glove=winter?0x345f78:skin;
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
 // Узкие выпуклые канты следуют за поверхностью детали и объединяются вместе с ней.
 function braid(parent,tint,points,r,n=5){
   const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
   const steps=points.length<3?1:points.length+1;
   return piece(parent,new T.TubeGeometry(path,steps,r,n,false),tint);
 }
 // Начало и конец развёртки имеют общую нормаль, даже при разных UV.
 function shadeRings(g,n){
   g.computeVertexNormals();
   const normals=g.attributes.normal;
   for(let i=0;i<normals.count;i+=n+1){
     const x=normals.getX(i)+normals.getX(i+n),y=normals.getY(i)+normals.getY(i+n),z=normals.getZ(i)+normals.getZ(i+n);
     const d=Math.hypot(x,y,z)||1;
     normals.setXYZ(i,x/d,y/d,z/d);normals.setXYZ(i+n,x/d,y/d,z/d);
   }
 }
 // Продольные сечения от низа к верху. Складки на локтях, под коленями и по бокам.
 function cut(parent,tint,sections,n=lite?8:16,crease=0,drape=false){
   const xyz=[],uv=[],ix=[],ao=[];
   const marks=typeof tint==='function';
   const folds=marks&&!lite?2:1;
   if(folds>1)sections=sections.flatMap((row,j)=>{
     if(!j||row[0]-sections[j-1][0]<.025)return [row];
     const prev=sections[j-1],mid=row.map((v,i)=>.5*(v+(prev[i]||0)));
     return [mid,row];
   });
   for(let j=0;j<sections.length;j++){
     const [y,rx,rz,z=0,x=0]=sections[j];
     for(let i=0;i<=n;i++){
       const a=2*pi*i/n;
       // Плоскость груди почти гладкая, боковые и локтевые сгибы глубже.
       const angular=Math.abs(sin(a)),phase=drape?y*29:j;
       const corner=sin(4*a+phase*.81)+.62*cos(7*a+phase+1.23*sin(a));
       const gathers=marks?(.25+1.14*angular)*corner:corner;
       // Заломы расходятся от проймы и натяжения пояса по косой.
       const fabric=drape?pulse(y,.10,.155,.458,.516)*angular:0;
       const bend=fabric*(lite?.7:1)*(.024*sin(61*y+8*angular+1.4*sin(5*a))
         +.011*cos(106*y+7*angular-2.7*cos(2*a)));
       // У проймы ткань расходится лучами от места втачивания рукава.
       const pull=drape?pulse(y,.36,.404,.497,.518)*pulse(angular,.09,.38,.9,1)
         *sin(91*(y-.421)+8*angular+1.6*sin(a*3+1)):0;
       // Натяжение вдоль шва и в складке сгиба на рукавах и брюках.
       // Тень запекается в существующую сетку без дополнительных слоёв.
       const sleeve=marks&&!drape&&crease>0;
       const seam=sleeve?smooth((angular-.933)/.067):0;
       const creaseLine=sleeve?sin(y*101+3.1*cos(a)+.72*sin(4*a))*pulse(y,.027,.063,.146,.219):0;
       const d=1+crease*gathers+bend+.021*pull-.008*seam+.013*creaseLine;
       const underarm=drape?-.24*smooth((angular-.74)/.26)*pulse(y,.24,.31,.405,.47):0;
       ao.push(marks?1+crease*(3.25*gathers-.87*angular)+bend*3.35+underarm+.19*pull-.105*seam+.075*creaseLine:1);
       xyz.push(x+rx*sin(a)*d,y+crease*Math.min(.06,rx)*cos(a*3+phase*.9)+.068*bend,z-rz*cos(a)*d);
       uv.push(drape?i*4/n:i/n,y*3);
       const q=j*(n+1)+i;
       if(j&&i<n)ix.push(q-n-1,q,q-n,q-n,q,q+1);
     }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(ix);shadeRings(g,n);
   if(typeof tint!=='function')return piece(parent,g,tint);
   // Световозвращающие полосы и кокетка вшиты в сам крой. Так складки ткани
   // не пробивают поверхностный слой при наклоне и повороте плеча.
   const flat=g.toNonIndexed(),result=piece(parent,flat,navy),t=flat.attributes.color.array;
   for(let j=1;j<sections.length;j++)for(let i=0;i<n;i++){
     color.set(tint((sections[j-1][0]+sections[j][0])/2,pi*2*(i+.5)/n));
     const off=((j-1)*n+i)*18;
     for(let q=0;q<18;q+=3){
       const shade=ao[ix[(off+q)/3]];
       t[off+q]=color.r*shade;t[off+q+1]=color.g*shade;t[off+q+2]=color.b*shade;
     }
   }
   g.dispose();
   return result;
 }
 const trunk=joint(root),head=joint(trunk,0,.646,-.021);
 const core=group(trunk);
 if(winter)core.scale.set(1.03,1,1.055);
 const vest=(y,a)=>{
   if(y<.131)return y<.016?dark:navy;
   if(y<.146)return graphite;
   const band=(y>.195&&y<.231)||(y>.267&&y<.305);
   const angle=Math.abs(sin(a));
   if(y>.516)return y<.522?blue:navy;
   if(y>.305&&angle>.494&&angle<.735)return light;
   if(band)return light;
   if(y<.306&&angle>.933)return navy;
   return orange;
 };
 const chest=[[-.067,.006,.003],[-.051,.174,.128],[-.022,.19,.139],[.038,.193,.142],[.091,.174,.129],
   [.131,.186,.134],[.141,.189,.138],[.146,.192,.144],[.195,.191,.144],[.231,.194,.145],[.267,.2,.152],[.305,.204,.153],[.395,.217,.151],
   [.47,.224,.141],[.516,.189,.121],[.522,.176,.117],[.539,.119,.099],[.545,.092,.091]];
 // Огибающая груди и плавный скос плеча между закреплениями молнии.
 const tailored=chest.flatMap(row=>{
   if(row[0]===.47)return [[.421,.221,.148],[.445,.224,.145],row];
   if(row[0]===.516)return [[.484,.219,.136],[.499,.209,.129],row];
   return [row];
 });
 cut(core,vest,tailored,lite?24:48,.016,true);
 for(const s of sides){
   for(const f of [-1,1]){
     pad(core,ink,s*.114,.122,f*.12,.097,.012,.013).rotation.y=s*f*.49;
   }
   const pocket=group(core,s*.061,.365,-.148);pocket.rotation.y=-s*.216;
   // Горловины нагрудных карманов, клапаны с закрепками и окантовка.
   cut(pocket,y=>y<-.039?warm:orange,[[-.045,0,0],[-.044,.037,.005],[-.039,.047,.012],
     [.02,.049,.011],[.034,.046,.01],[.039,0,0]],lite?6:14);
   cut(pocket,y=>y<.014?graphite:navy,[[.012,0,0,-.013],[.013,.043,.005,-.012],
     [.017,.049,.007,-.01],[.037,.049,.008,-.008],[.042,.045,.009,-.005],[.045,.038,.007,-.002],
     [.047,0,0]],lite?8:16);
   pad(pocket,light,s*.01,.029,-.0167,.041,.004,.002);
   pad(pocket,orange,-s*.032,.028,-.016,.008,.021,.004);
   pad(core,blue,s*.072,.061,-.133,.008,.083,.012).rotation.z=-s*.61;
   if(!lite){
     for(const x of [-.04,.04])braid(pocket,thread,[[x,.019,-.009],[x,-.026,-.009],[x*.85,-.039,-.009]],.00087,4);
     pad(pocket,warm,0,-.038,-.012,.063,.0016,.001);
     for(const f of [-1,1])oval(pocket,trim,f*.037,.02,-.015,.0024,.0024,.0014,6);
     braid(pocket,blue,[[-.042,.017,-.014],[0,.016,-.017],[.042,.017,-.014]],.00074,4);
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
       pad(core,q%2?blue:trim,q%2?-.001:.001,mix(y,y1,u),-mix(r,r1,u)-.0075,.006,.003,.002).rotation.x=tilt;
     }
   }
 }
 // Корпус бегунка и свободная петля с плоской резиновой накладкой.
 cut(core,y=>y<.459?blue:trim,[[.453,.005,.002,-.155],[.459,.008,.004,-.154],
   [.469,.007,.004,-.153],[.476,.005,.003,-.152],[.477,0,0,-.152]],lite?6:14);
 braid(core,trim,[[-.004,.468,-.156],[-.004,.463,-.16],[.001,.45,-.164],
   [.007,.451,-.163],[.005,.461,-.16],[.004,.468,-.156]],.00155,4);
 const pull=group(core,.005,.441,-.164);pull.rotation.set(.195,.08,.23);
 cut(pull,y=>y<-.006?orange:ink,[[-.012,0,0],[-.011,.005,.002],[-.006,.005,.0025],[.009,.004,.002],[.01,0,0]],lite?6:10);
 if(!lite)for(const d of sides)braid(core,graphite,[[d*.009,.472,-.149],[d*.01,.36,-.155],[d*.01,.232,-.149],[d*.011,.142,-.142]],.0015);
 // На спине маркировка без персональных данных и съёмный зимний капюшон.
 pad(core,navy,0,.394,.153,.143,.062,.015);
 for(let i=0;i<4;i++)pad(core,i===3?orange:light,.024*i-.036,.394,.162,.014,.026,.004).rotation.z=-.42;
 if(winter){
   // Капюшон складывается за спиной от широкой горловины к узкому низу.
   cut(core,y=>y>.559?graphite:y>.545?blue:navy,[[.336,0,0,.146],[.35,.067,.028,.152],
     [.384,.108,.043,.146],[.414,.134,.043,.146],[.452,.155,.05,.139],
     [.48,.163,.052,.131],[.514,.159,.05,.11],[.545,.14,.044,.094],[.559,.12,.038,.09],
     [.569,.099,.025,.089],[.57,.061,.019,.079],[.544,0,0,.071]],lite?10:22,.049);
 }
 // Грудино-ключично-сосцевидные мышцы обозначены рельефом по бокам шеи.
 // Тон и затенение переходят от края воротника к основанию челюсти.
 const neck=cut(trunk,skin,[[.51,.075,.07],[.551,.069,.061],[.563,.064,.057],[.57,.062,.056,-.001],[.579,.059,.055,-.002],
   [.585,.058,.055,-.003],[.591,.057,.055,-.004],[.597,.057,.055,-.004],[.604,.057,.055,-.005],
   [.612,.056,.055,-.006],[.622,.056,.056,-.008],[.638,.056,.058,-.009],[.67,.061,.061,-.012]],lite?20:42);
 neck.material=tissue;
 const geom=neck.geometry,verts=geom.attributes.position,tones=geom.attributes.color;
 for(let i=0;i<verts.count;i++){
   const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i),u=clamp((y-.55)/.1);
   geom.attributes.uv.setXY(i,2*geom.attributes.uv.getX(i),5*y);
   const cords=Math.exp(-(((Math.abs(x)-(.014+.044*u))/.01)**2))*clamp(-25*z);
   const throat=Math.exp(-((x/.014)**2+((y-.585)/.013)**2))*clamp(-25*z);
   const line=Math.exp(-(((y-.569-.004*sin(x*57)-.0018*cos(z*128))/.0029)**2));
   const shadow=1-smooth((y-(winter?.568:.549))/.024),jaw=clamp(-28*z)*smooth((y-.579)/.041);
   verts.setXYZ(i,x*(1+.033*cords),y,z-.0051*cords-.0045*throat+.0009*line);
   color.set(0xc38c70).multiplyScalar(.77+.21*sin(pi*u)+.13*cords-.14*u-.11*line-.24*shadow-.29*jaw);
   tones.setXYZ(i,color.r,color.g,color.b);
 }
 shadeRings(geom,lite?20:42);
 const collar=winter?.561:.552;
 const collarBand=cut(trunk,y=>y<collar-.012?navy:y<collar-.008?blue:y<collar-.003?graphite:dark,[
   [.518,.156,.114],[.536,.128,.108],[collar-.012,.116,.104],[collar-.008,.111,.099],
   [collar-.003,.104,.092],[collar,.094,.084],[collar+.002,.08,.074],[collar+.004,.073,.068],
   [collar+.003,.066,.059],[collar,.058,.052]],lite?18:40,.014).geometry;
 {
   const {position:p,color:c}=collarBand.attributes;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),z=p.getZ(i),a=Math.atan2(x,-z),edge=clamp((p.getY(i)-collar+.011)/.012);
     const fold=.0018*sin(5*a+.82)+.00125*sin(8*a+.33);
     const ao=1+57*fold-.21*edge;
     p.setY(i,p.getY(i)+edge*(fold+.001+.0025*sin(a)*sin(a)));
     c.setXYZ(i,c.getX(i)*ao,c.getY(i)*ao,c.getZ(i)*ao);
   }
   // Оставляем сглаженные нормали колец. На развёрнутой ткани
   // пересчёт дал бы плоскую грань на каждом стежке.
 }
 // Два язычка у основания ворота переходят к бегунку молнии.
 if(!lite)for(const d of sides){
   braid(trunk,graphite,[[d*.009,.517,-.129],[d*.011,.535,-.11],[d*.015,collar-.007,-.098],[d*.02,collar,-.082]],.0033);
   oval(trunk,trim,d*.026,.542,-.103,.004,.004,.0017,7);
 }
 const express=portrait(k,head,'walker');
 if(winter){
   // Рисунок двух нитей в каждой петле, с тенями на изгибах. Своя карта
   // используется только на тёплой шапке крупной модели.
   let wool=cloth;
   if(!lite){
     const knit=texture(128,128,(c,w,h)=>{
       const noise=random(257),a=c.createImageData(w,h);
       for(let y=0;y<h;y++)for(let x=0;x<w;x++){
         const u=(x%16-8)/8,v=(y%8)/8;
         const st=cos(2*pi*(v-Math.abs(u)*1.21));
         const l=221+st*14+cos(2*pi*u)*8-36*Math.pow(Math.abs(u),7)+noise()*23;
         const i=(y*w+x)*4;
         a.data[i]=a.data[i+1]=a.data[i+2]=l;a.data[i+3]=255;
       }
       c.putImageData(a,0,0);
     });
     knit.wrapS=knit.wrapT=T.RepeatWrapping;
     wool=mat(0xffffff,.013,.93,{vertexColors:true,map:knit,bumpMap:knit,bumpScale:.0005});
   }
   function woven(o){
     o.material=wool;
     const uv=o.geometry.attributes.uv;
     for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*16,uv.getY(i)*8);
     return o;
   }
   // Подкладка по краю горловины повторяет вязку шапки.
   const trimRing=cut(trunk,y=>y<.56?dark:y<.571?navy:y<.575?blue:graphite,[
     [.555,.082,.077],[.562,.078,.073],[.566,.076,.072,-.001],
     [.57,.074,.069,-.001],[.575,.073,.068,-.002],[.577,.069,.065,-.002],
     [.575,.059,.054,-.002]],lite?15:36,.011);
   trimRing.material=wool;
   if(!lite){
     const u=trimRing.geometry.attributes.uv;
     for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*7,u.getY(i)*1.5);
   }
   const crown=woven(cut(head,navy,[[.104,.094,.108,.007],[.148,.099,.113,.009],[.158,.101,.116,.01],[.172,.098,.113,.012],[.184,.088,.098,.013],[.194,.072,.086,.016],[.2,.055,.066,.018],[.204,.031,.042,.02],[.206,0,0,.021]],lite?16:40,.012));
   if(!lite){
     const p=crown.geometry.attributes.position,col=crown.geometry.attributes.color;
     for(let i=0;i<p.count;i++){
       const x=p.getX(i),z=p.getZ(i),a=2*pi*(i%41)/40;
       const seam=Math.pow(.5+.5*cos(8*a),6)*smooth((p.getY(i)-.14)/.058);
       p.setXYZ(i,x*(1-.086*seam),p.getY(i)-.003*seam,z*(1-.086*seam));
       color.set(0x304e63).multiplyScalar(1-.55*seam);
       col.setXYZ(i,color.r,color.g,color.b);
     }
     shadeRings(crown.geometry,40);
   }
   woven(cut(head,blue,[[.101,.093,.108,.005],[.104,.101,.117,.009],[.143,.106,.12,.009],[.149,.106,.12,.009],[.151,.097,.11,.009]],lite?18:36));
   woven(cut(head,orange,[[.139,.108,.122,.009],[.14,.109,.123,.009],[.145,.109,.123,.009],[.146,.108,.122,.009]],lite?18:36));
   if(!lite){
     // Мягкая резинка с рельефным краем, без оторванных от сетки швов.
     const band=woven(cut(head,navy,[[.103,.1,.116,.009],[.106,.102,.119,.009],[.115,.105,.12,.009],[.135,.107,.121,.009],[.14,.107,.121,.009]],128));
     const geo=band.geometry,pos=geo.attributes.position,cols=geo.attributes.color;
     for(let i=0;i<pos.count;i++){
       const ridge=i%129%2===0;
       const d=ridge?1.012:.996;
       pos.setXYZ(i,pos.getX(i)*d,pos.getY(i),.009+(pos.getZ(i)-.009)*d);
       color.set(ridge?blue:navy);cols.setXYZ(i,color.r,color.g,color.b);
     }
     shadeRings(geo,128);
   }
 }else{
   cut(head,navy,[[.103,.091,.106,.001],[.126,.097,.116,.005],[.143,.099,.119,.005],[.165,.096,.114,.006],[.185,.089,.103,.008],[.197,.078,.088,.011],[.204,.067,.071,.013],[.209,.033,.036,.011],[.211,.002,.002,.009]],lite?14:24);
   // Козырёк прилегает к околышу. Окантовка и строчки ложатся на ту же дугу.
   const visor=(u,v)=>[u*(.083+v*.007-.006*v**4),.112-.009*u*u-.013*v-.004*v*v,
     -.098*Math.sqrt(1-.8*u*u)-v*(.077-.045*u*u)];
   const seg=lite?12:26;
   for(const top of [true,false]){
     const g=new T.PlaneGeometry(1,1,seg,4);
     for(let j=0;j<=4;j++)for(let i=0;i<=seg;i++){
       const [x,y,z]=visor((i*2/seg-1)*(top?-1:1),j/4);
       g.attributes.position.setXYZ(j*(seg+1)+i,x,y-(top?0:.0035),z);
     }
     g.computeVertexNormals();piece(head,g,top?navy:dark);
   }
   const arc=(v,h)=>Array.from({length:15},(_,i)=>{
     const [x,y,z]=visor(i/7-1,v);return [x,y+h,z];
   });
   braid(head,orange,arc(1,-.00175),.0025);
   for(const side of sides)braid(head,navy,Array.from({length:6},(_,i)=>{
     const [x,y,z]=visor(side,i/5);return [x,y-.00175,z];
   }),.0024);
   if(!lite)for(const v of [.75,.88])braid(head,blue,arc(v,.00033),.00057);
   oval(head,blue,0,.211,.009,.012,.005,.011,7);
   if(!lite)for(let i=0;i<6;i++){
     const a=2*pi*i/6+pi/6;
     braid(head,blue,[[.093*sin(a),.107,.001-.108*cos(a)],[.098*sin(a),.125,.005-.117*cos(a)],[.1*sin(a),.143,.005-.12*cos(a)],
       [.097*sin(a),.165,.006-.115*cos(a)],[.09*sin(a),.185,.008-.104*cos(a)],[.079*sin(a),.197,.011-.089*cos(a)],
       [.068*sin(a),.204,.013-.072*cos(a)],[.033*sin(a),.209,.011-.036*cos(a)],[0,.211,.009]],.00154);
   }
 }
 // Подкладка замыкает просвет вокруг висков. Нижний край уходит вниз к затылку.
 const bandCount=lite?20:44;
 const lining=cut(head,ink,[[.106,.077,.091,.004],[.103,.084,.098,.005],
   [.105,.092,.107,.005],[.116,.094,.11,.006],[.121,.087,.104,.005]],bandCount);
 const rim=lining.geometry.attributes.position;
 for(let i=0;i<rim.count;i++){
   const a=2*pi*(i%(bandCount+1))/bandCount,t=.5-.5*cos(a);
   rim.setY(i,rim.getY(i)-(.004+.012*t)*clamp((.121-rim.getY(i))/.016));
 }
 shadeRings(lining.geometry,bandCount);
 const patch=winter?-.114:-.1136;
 pad(head,orange,0,.125,patch,.035,.023,.005);
 if(winter){
   // Вышитая снежинка на бирке зимнего комплекта.
   for(let i=0;i<6;i++){
     const a=i*pi/3,x=sin(a),y=cos(a),z=patch-.0029;
     pad(head,navy,.004*x,.125+.004*y,z,.0019,.009,.0009).rotation.z=-a;
     if(!lite)for(const d of sides){
       const b=a+d*.91;
       pad(head,navy,.00455*x+.0017*sin(b),.125+.00455*y+.0017*cos(b),
         z-.0001,.0013,.0036,.0009).rotation.z=-b;
     }
   }
 }else for(let i=-1;i<=1;i++)pad(head,ink,.009*i,.125,patch-.003,.004,.012,.0015).rotation.z=-.42;
 // Пропуск без ФИО и номера. На время касания плоскость карты параллельна датчику.
 const cardMap=texture(lite?160:384,lite?240:576,(c,w,h)=>{
   c.scale(w/192,h/288);
   // Текст читается владельцем поверх считывателя. Плоскость захвата не поворачиваем.
   c.save();c.translate(192,288);c.rotate(pi);
   const gradient=(x,y,x1,y1,...colors)=>{
     const g=c.createLinearGradient(x,y,x1,y1);
     colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
   };
   c.fillStyle=gradient(0,0,180,285,'#e3f2ef','#fffdf3','#d8eae9');c.fillRect(0,0,192,288);
   c.fillStyle=gradient(0,0,179,73,'#051c33','#0b3651','#00635f');c.fillRect(0,0,192,103);
   // Гильоширная сетка уходит под плашки. Никаких имён, кодов и номеров.
   c.lineWidth=.85;
   for(let j=0;j<52;j++){
     const y=j*6;
     c.strokeStyle=y<87?'rgba(147,232,224,.13)':'rgba(51,126,150,.17)';
     c.beginPath();c.moveTo(0,y);
     c.bezierCurveTo(87,y-52+23*cos(j*.18),142,y+42,192,y-19);c.stroke();
   }
   c.fillStyle='#ffae37';
   for(let j=0;j<3;j++){
     c.beginPath();c.moveTo(15+j*10,17);c.lineTo(22+j*10,17);
     c.lineTo(29+j*10,34);c.lineTo(22+j*10,34);c.fill();
   }
   c.fillStyle='#fff';c.font='bold 31px Arial';c.fillText('ПРОПУСК',14,86,164);
   // Розетка из двух видов штрихов на металлизированной полосе.
   c.save();c.translate(161,27);c.lineWidth=.85;
   c.strokeStyle=gradient(-14,-14,12,16,'#ffe9b8','#74d0cb','#f9fdeb','#92cddd');
   for(let i=0;i<12;i++){
     c.rotate(pi/12);c.beginPath();c.ellipse(0,0,6,17,0,0,2*pi);c.stroke();
   }
   c.beginPath();c.arc(0,0,4,0,pi*2);c.stroke();c.restore();
   c.fillStyle='#fcad38';c.fillRect(0,101,192,5);
   // Силуэт сотрудника в каске и обозначение бесконтактного считывания.
   c.fillStyle='#c1dadb';c.fillRect(15,122,80,87);
   c.fillStyle='#15394b';c.beginPath();c.arc(55,158,21,0,2*pi);c.fill();
   c.beginPath();c.ellipse(55,209,36,26,0,pi,2*pi);c.fill();
   c.fillStyle='#ffb337';c.beginPath();c.arc(55,150,22,pi,2*pi);c.fill();
   c.fillRect(29,147,52,5);c.fillRect(51,126,8,13);
   c.strokeStyle='#08776f';c.lineWidth=5;c.lineCap='round';
   for(let j=0;j<4;j++){
     c.beginPath();c.arc(116,164,9+j*12,-.83,.83);c.stroke();
   }
   c.fillStyle='#275364';c.fillRect(15,222,141,5);c.fillRect(15,234,100,4);
   c.fillStyle='#0b3847';c.fillRect(0,252,192,36);
   c.fillStyle='#fff';c.font='bold 21px Arial';c.fillText('КПП',14,277);
   for(let j=0;j<8;j++){
     c.fillStyle=j%2?'#e59227':'#ffb93d';
     c.beginPath();c.moveTo(88+j*16,252);c.lineTo(104+j*16,252);
     c.lineTo(88+j*16,288);c.lineTo(72+j*16,288);c.fill();
   }
   c.restore();
   c.lineWidth=1.6;c.strokeStyle='#ffffff82';c.strokeRect(2,2,188,284);
   // Пятно контакта и рассеянный блик ламината. Хват относительно карты неподвижен.
   c.fillStyle=gradient(0,0,184,129,'#ffffff00','#ffffff18','#ffffff00');c.fillRect(0,0,192,288);
   const shade=c.createRadialGradient(113,28,8,113,28,48);
   shade.addColorStop(0,'rgba(4,17,26,.76)');shade.addColorStop(1,'rgba(4,17,26,0)');
   c.fillStyle=shade;c.fillRect(0,0,192,104);
   const contact=c.createRadialGradient(102,131,12,102,131,44);
   contact.addColorStop(0,'#06131ebe');contact.addColorStop(1,'#06131e00');
   c.fillStyle=contact;c.fillRect(51,80,100,100);
 });
 const cardPrint=mat(0xffffff,.025,.5,{map:cardMap});
 function badge(pass){
   // Общий скруглённый контур у основы и ламинации.
   const rim=new T.Shape(),w=.036,h=.0555,r=.0042;
   rim.moveTo(-w+r,-h);rim.lineTo(w-r,-h);rim.quadraticCurveTo(w,-h,w,-h+r);
   rim.lineTo(w,h-r);rim.quadraticCurveTo(w,h,w-r,h);rim.lineTo(-w+r,h);
   rim.quadraticCurveTo(-w,h,-w,h-r);rim.lineTo(-w,-h+r);rim.quadraticCurveTo(-w,-h,-w+r,-h);
   const seg=lite?2:4;
   const bevel=lite?0:.00031;
   const body=new T.ExtrudeGeometry(rim,{curveSegments:seg,depth:.003-2*bevel,
     bevelEnabled:!lite,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});
   piece(pass,body,light,-.032,-.176+grip,-.0015+bevel);
   const face=new T.ShapeGeometry(rim,seg),uv=face.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,.5+.5*uv.getX(i)/w,.5+.5*uv.getY(i)/h);
   const print=mesh(pass,face,cardPrint,-.032,-.176+grip,-.00165);print.rotation.y=pi;
 }
 // Карта и участок захвата имеют одну систему координат. Запястье
 // поворачивается вместе с ними, не протаскивая карту сквозь фаланги.
 const angle=1.179,grip=.14,reachZ=.176-grip+grip*sin(angle);
 const pitch=pi/2-angle;
 const touch=(x,y,z,r)=>[x,-grip+cos(pitch)*y-sin(pitch)*z,sin(pitch)*y+cos(pitch)*z,r];

 function palm(hand,side){
   const pinch=side<0;
   const fabric=winter?glove:skin;

   // Продольные срезы от пясти к запястью. Закруглённая форма сохраняет
   // толщину у основания пальцев, вместо плоской кромки на согнутой ладони.
   const count=pinch?(lite?24:40):(lite?16:30);
   const palmShell=cut(hand,fabric,[[-.093,0,0,.001],[-.092,.024,.004,.001],[-.09,.035,.01],
     [-.086,.041,.015,-.001],[-.081,.044,.018,-.001],[-.074,.045,.02],[-.066,.045,.022],
     [-.056,.044,.023],[-.046,.042,.023],[-.033,.039,.022],[-.022,.035,.021],
     [-.011,.033,.021],[.005,.034,.023],[.022,.032,.021]],count);
   const pg=palmShell.geometry,xyz=pg.attributes.position,cols=pg.attributes.color;
   // У кожи ладони и корней пальцев общий плавный переход нормалей.
   // Изгиб вдоль пясти задан в системе кисти и не требует пересчёта в кадре.
   const bridge=new T.Vector3(),surface=new T.Vector3();
   const weave=winter?(lite?13:8.7):(lite?11:9);
   function sharedNormal(x,y,z){
     const u=x/.047;
     const bundle=sin(2*pi*(x/(.016+.005*smooth((-y-.014)/.072))+.5))*pulse(y,-.095,-.074,-.04,-.011)*clamp(-z*72);
     bridge.set(.68*u*u*u+.123*bundle,-.81*smooth((-.069-y)/.038),z/.02).normalize();
   }
   // Цвет и полутень у краёв манжет и вдоль вен не должны обрываться
   // на границе между большим пальцем и тыльной поверхностью кисти.
   function toneHand(x,y,z){
     const w=side*x,back=clamp(-z*70);
     const cuff=1-.31*smooth((y+(winter?.048:.032))/.026);
     const fold=back*Math.exp(-(((y+.012+.003*sin(x*143))/.0026)**2));
     color.multiplyScalar(cuff-.11*fold);
     if(winter)return;
     const path=(w+.014+.005*sin(y*76)-.002*sin(y*163))/.0025;
     const branch=(w+.013+.005*sin(y*76)+.61*(y+.047))/.0021;
     const vein=(Math.exp(-path*path)+.62*Math.exp(-branch*branch)*smooth((y+.05)/.016))
       *back*pulse(y,-.082,-.056,-.029,-.006);
     color.r*=1-.2*vein;color.g*=1-.054*vein;color.b*=1+.042*vein;
     // Более тёплый бок ладони, тонкие прохладные ответвления к костяшкам.
     const edge=smooth((Math.abs(w)-.019)/.023)*pulse(y,-.107,-.077,-.047,-.021);
     const veinlet=(w-.007+.22*(y+.038)+.0032*sin(98*y+1))/.0022;
     const blue=Math.exp(-veinlet*veinlet)*back*pulse(y,-.076,-.069,-.054,-.036);
     color.r*=1+.065*edge-.122*blue;color.g*=1-.032*edge;color.b*=1-.059*edge+.053*blue;
   }
   // Костяшки, сухожилия и возвышение большого пальца влияют одновременно
   // на контур, нормали и цвет. Изнанка ладони остаётся мягче тыльной стороны.
   for(let i=0;i<xyz.count;i++){
     const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i),w=x*side;
     const root=Math.exp(-(((w-.029)/.017)**2+((y+.054)/.027)**2));
     const f=clamp((-y-.014)/.072);
     const d=clamp(-z*78),inner=clamp(z*70);
     const prominence=Math.exp(-(((y+.078)/.012)**2));
     const knuckle=prominence*(.5+.5*cos(2*pi*(w/.0205+.5)))*d;
     const tendon=cos(2*pi*(w/(.013+.009*f)+.5))*sin(pi*f);
     const arch=.0031*clamp((.015-w)*24)*prominence;
     const rise=.0081*root+.00145*tendon*d-.003*inner*sin(pi*f)+.0027*knuckle;
     xyz.setXYZ(i,x+side*root*.008,y+.007*clamp(-w*27)*f-.0013*knuckle+arch,z-rise);
     pg.attributes.uv.setXY(i,.5+weave*(x+.47*z),.5+weave*(y-.52*z));
     color.set(fabric).multiplyScalar(1-.11*inner+.085*tendon*d-.055*root-.08*f+.12*knuckle);
     if(!winter){color.g*=1-.16*knuckle;color.b*=1-.154*knuckle;}
     toneHand(x,y,z);
     cols.setXYZ(i,color.r,color.g,color.b);
   }
   shadeRings(pg,count);
   const normals=pg.attributes.normal;
   for(let i=0;i<normals.count;i++){
     const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i);
     sharedNormal(x,y,z);
     const base=smooth((-.066-y)/.016),thumb=smooth((side*x-.014)/.022);
     surface.fromBufferAttribute(normals,i).lerp(bridge,.92*Math.max(base,thumb)).normalize();
     normals.setXYZ(i,surface.x,surface.y,surface.z);
   }
   const fold=joint(hand,0,-.076,0);

   // Кубический сплайн одновременно задаёт ось пальца и плавную толщину.
   // Продолжение кривой за кончиком с отрицательным радиусом образует
   // округлую подушечку, касательная в последнем сечении смотрит вдоль оси.
   function finger(path,owner,thumb=false,index=false){
     const data=[],norm=[],ids=[],uv=[],rgb=[];
     const u=new T.Vector3(),v=new T.Vector3(),q=new T.Vector3(),base=new T.Vector3(1,0,0);
     const exposed=thumb||index,grasp=exposed&&pinch;
     const top=path.length-1,rows=grasp?(lite?24:36):(lite?16:22);
     const n=grasp?(lite?16:24):(lite?(pinch||thumb?10:8):14);
     const after=path[top-1].slice();after[3]*=-1;
     const positions=[];
     for(let j=0;j<=rows;j++){
       const t=top*j/rows,i=Math.min(top-1,Math.floor(t)),f=t-i;
       const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],e=path[i+2]||after;
       const w0=(1-f)**3/6,w1=(4-6*f*f+3*f**3)/6,w3=f**3/6,w2=1-w0-w1-w3;
       const p=b.map((value,k)=>a[k]*w0+value*w1+c[k]*w2+e[k]*w3);
       if(j===rows)p[3]=0;
       positions.push(p);
     }
     for(let j=0;j<=rows;j++){
       const point=positions[j],prev=positions[Math.max(0,j-1)],next=positions[Math.min(j+1,rows)];
       q.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]);
       const length=q.length();q.normalize();
       v.crossVectors(q,base).normalize();u.crossVectors(v,q).normalize();
       const dr=prev[3]-next[3],slope=j===rows?1:dr/Math.hypot(length,dr);
       const sideWeight=Math.sqrt(1-slope*slope),section=top*j/rows;
       const foldAt=thumb?4:3;
       const bend=Math.exp(-(((section-foldAt)/.33)**2))+.7*Math.exp(-(((section-6)/.32)**2));
       const bury=1-smooth(section/3.5);
       const distal=smooth((section-top+4.4)/1.2);
       for(let i=0;i<=n;i++){
         const a=i*2*pi/n,rx=cos(a),rz=sin(a);
         const x=u.x*rx+v.x*rz,y=u.y*rx+v.y*rz,z=u.z*rx+v.z*rz;
         const seam=winter?Math.exp(-((rz/.205)**2))*(1-distal)*(1-bury):0;
         const crease=Math.exp(-(((section-foldAt-.08*rx)/.17)**2))+.85*Math.exp(-(((section-6+.11*rx)/.17)**2));
         // Защитное покрытие собирается в короткие поперечные складки
         // только с внутренней стороны сустава. Кончик у карты остаётся гладким.
         const rib=winter?(1-distal)*(1-bury)*clamp(rz*1.6)*sin(11*section+.62*rx):0;
         const r=point[3]*(1+.027*seam+.024*bend-.041*crease+.014*rib);
         let px=point[0]+x*r,py=point[1]+y*r,pz=point[2]+z*r;
         if(grasp&&section>6){
           // Мягкое уплощение прижима относительно плоскости пластика.
           const sign=thumb?-1:1,depth=sign*(cos(pitch)*pz-sin(pitch)*(py+grip));
           const delta=sign*Math.max(0,(thumb?.00156:.00145)-depth);
           py-=sin(pitch)*delta;pz+=cos(pitch)*delta;
         }
         data.push(px,py+(owner===fold?.076:0),pz);
         // На переходе к пясти слегка выравниваем нормали, не меняя позу.
         surface.set(x*sideWeight+q.x*slope,y*sideWeight+q.y*slope,z*sideWeight+q.z*slope);
         const flared=thumb?1-smooth((Math.abs(px)-.038)/.021):1-smooth((-.087-py)/.014);
         const common=flared*(1-smooth((section-1.9)/(thumb?2.45:1.75)));
         if(common>0){
           sharedNormal(px,py,pz);
           if(owner===fold){
             // Отдельный сустав сгибается относительно пясти. Исходная
             // нормаль соответствует среднему углу полусогнутой кисти.
             const a=pinch?-.18:.072,y=bridge.y,z=bridge.z;
             bridge.y=y*cos(a)-z*sin(a);bridge.z=y*sin(a)+z*cos(a);
           }
           surface.lerp(bridge,.96*common).normalize();
         }
         norm.push(surface.x,surface.y,surface.z);
         // Кожа и нитяная основа не меняют масштаб на границах фаланг.
         uv.push(.5+weave*(px+.47*pz),.5+weave*(py-.52*pz));
         color.set(fabric);
         if(winter){
           const panel=distal+(1-distal)*.58*clamp(rz*2)*(1-bury);
           color.r*=1+.34*seam-.69*panel;color.g*=1+.24*seam-.71*panel;color.b*=1+.19*seam-.69*panel;
         }else{
           color.r*=1+.085*distal;
           color.g*=1-.16*bend+.05*distal;
           color.b*=1-.14*bend+.042*distal;
         }
         toneHand(px,py,pz);
         color.multiplyScalar((1-.11*crease-.045*bend+.105*rib)*(1-.115*rx*rx*(1-distal)*(1-common))*(1-.08*common));
         rgb.push(color.r,color.g,color.b);
         if(j>0&&i<n){
           const k=(n+1)*j+i;
           ids.push(k-n-1,k-n,k);
           if(j<rows)ids.push(k-n,k+1,k);
         }
       }
     }
     if(!winter&&(!lite||exposed)){
       // Ногтевая пластинка повторяет рельеф фаланги. Граница основания
       // и свободный край скруглены независимо, по краям тон чуть темнее.
       const start=data.length/3,m=lite?5:8,h=lite?5:7;
       const obj=new T.Vector3(),nn=new T.Vector3(),lo=new T.Vector3(),hi=new T.Vector3();
       const sample=(out,arr,t,a)=>{
         const y=Math.floor(t),x=Math.floor(a),i=3*(y*(n+1)+x),k=i+3*(n+1);
         out.fromArray(arr,i).lerp(lo.fromArray(arr,i+3),a-x);
         hi.fromArray(arr,k).lerp(lo.fromArray(arr,k+3),a-x);
         return out.lerp(hi,t-y);
       };
       for(let j=0;j<=h;j++){
         const f=j/h;
         for(let b=0;b<=m;b++){
           const l=2*b/m-1,edge=l*l;
           const section=top-(grasp?5:4.15)+f*(grasp?3.2:2.55)+(.42-f*.92)*edge;
           const t=section/top*rows;
           const a=n*((index?.25:.75)+l*(.101+.017*sin(pi*f)));
           sample(obj,data,t,a);sample(nn,norm,t,a).normalize();
           obj.addScaledVector(nn,(lite?.00049:.00028)+.00021*(1-edge));
           data.push(obj.x,obj.y,obj.z);norm.push(nn.x,nn.y,nn.z);uv.push(.03*b,.03*j);
           color.set(j===0?0x995f4d:j===h?0xe1c6b3:f<.31-.16*edge?0xe3b7a7:0xd49786);
           color.multiplyScalar(1-.16*edge+.031*cos(b*5.2));rgb.push(color.r,color.g,color.b);
           if(j&&b<m){const k=start+j*(m+1)+b;ids.push(k-m-1,k-m,k,k-m,k+1,k);}
         }
       }
     }
     const g=new T.BufferGeometry();
     for(const [name,arr,size] of [['position',data,3],['normal',norm,3],['uv',uv,2],['color',rgb,3]])
       g.setAttribute(name,new T.Float32BufferAttribute(arr,size));
     g.setIndex(ids);
     mesh(owner,g,winter?cloth:tissue);
   }
   // Индивидуальная дуга сгиба. Два пальца прижимают карту, остальные
   // слегка подбираются в ладонь, а на свободной руке следуют за шагом.
   for(let j=0;j<4;j++){
     const x=side*(.031-.0205*j);
     if(pinch&&j===0){
       finger([[x,-.068,.001,.012],[x,-.082,.002,.0118],[x-.001,-.097,.007,.011],
         [x-.002,-.104,.011,.0104],[x-.003,-.111,.014,.0106],
         touch(x-.003,.019,.012,.0102),touch(x-.003,.014,.0115,.0096),
         touch(x-.003,.009,.0113,.01),touch(x-.003,.004,.0111,.0096),
         touch(x-.003,-.001,.011,.0081),touch(x-.003,-.004,.011,.0056),
         touch(x-.003,-.0056,.011,.0032),touch(x-.003,-.006,.011,0)],hand,false,true);
       continue;
     }
     const len=[.063,.068,.061,.049][j]*(pinch?.81:1),spread=side*(1.55-j)*.0019;
     const radius=(j===3?.0093:.01035)*(winter?1.025:.96);
     const curl=(pinch?2.44:1.65)+.076*j;
     const curve=[[x,-.061,-.003,.011],[x,-.081+.002*j,-.0006,.012]];
     let y=curve[1][1],z=curve[1][2],prev=0;
     for(const [f,r] of [[.23,1.04],[.37,.99],[.44,1.05],[.6,.95],[.68,.88],[.74,.94],[.85,.89],[.929,.76],[.976,.48],[1,0]]){
       const theta=(pinch?.38:.16)+curl*(.43*smooth((f-.04)/.49)+.45*smooth((f-.39)/.55));
       y-=len*(f-prev)*cos(theta);z+=len*(f-prev)*sin(theta);prev=f;
       curve.push([x+spread*f,y,z,r*radius]);
     }
     finger(curve,fold);
   }
   if(pinch){
     finger([[-.018,-.024,-.003,.014],[-.029,-.043,-.006,.0178],[-.041,-.063,-.011,.0176],
       [-.047,-.08,-.013,.0156],[-.049,-.091,-.014,.0148],[-.048,-.103,-.012,.0139],
       [-.046,-.113,-.009,.0125],touch(-.041,.013,-.0135,.0126),
       touch(-.037,.007,-.0125,.0118),touch(-.034,.001,-.0113,.0106),
       touch(-.032,-.004,-.012,.0071),touch(-.031,-.006,-.012,.0048),touch(-.031,-.007,-.012,0)],hand,true);
   }else{
     finger([[.022,-.025,-.007,.014],[.036,-.044,-.009,.017],[.045,-.06,-.008,.016],
       [.049,-.069,-.007,.014],[.051,-.078,-.004,.0148],[.052,-.088,0,.0137],
       [.052,-.093,.003,.012],[.051,-.102,.008,.0125],[.049,-.108,.014,.011],
       [.047,-.112,.018,.009],[.045,-.115,.02,.006],[.044,-.117,.021,0]],hand,true);
   }
   if(winter){
     // Мягкая манжета, стропа и рельефная защита костяшек.
     cut(hand,y=>y<-.029?ink:y<-.025?trim:y<-.01?navy:coal,[[-.034,.038,.025],[-.029,.041,.027],
       [-.025,.042,.028],[-.01,.04,.027],[.012,.039,.028]],lite?(pinch?16:12):28);
     if(!lite||pinch){
       for(let i=-1;i<=1;i++){
         const line=[];
         for(let j=9;j>=3;j--){
           const lane=i*Math.round(count/15);
           const k=(count+1)*j+(lane<0?count+lane:lane),d=j===3?.005:j===9?.0027:-.0002;
           line.push([xyz.getX(k),xyz.getY(k),xyz.getZ(k)+d]);
         }
         braid(hand,0x7394a6,line,.0022,lite?4:6);
         if(pinch&&!lite){
           // Двойная отстрочка тянется за формой подушечки.
           for(const d of sides)braid(hand,navy,line.map(([x,y,z])=>[x+d*.0028,y,z]),.00058,4);
         }
       }
       // Боковая вставка повторяет уже изогнутый контур перчатки.
       // Обе строчки уходят под резинку манжеты.
       for(const offset of [0,1]){
         const line=[];
         for(let j=3;j<=9;j++){
           const row=(count+1)*j,idx=row+Math.round(.148*count)+offset;
           const p=-side>0?idx:2*row+count-idx;
           line.push([xyz.getX(p),xyz.getY(p),xyz.getZ(p)+(j===3||j===9?.0015:0)]);
         }
         braid(hand,offset?ink:trim,line,offset?.0012:.00078,lite?4:5);
       }
     }
   }
   if(!winter)hand.traverse(o=>{if(o.isMesh&&o.material===cloth)o.material=tissue;});
   return fold;
 }
 // Манжета подворачивается за кистью. Язычок, кнопка, подкладка и отстрочка
 // образуют один пакет. На слабом устройстве он вшит в сам рукав.
 function jacketCuff(sleeve,s){
   const cuff=lite?sleeve:joint(sleeve),close=s<0;
   const n=lite?(close?16:10):(close?32:22);
   cut(cuff,y=>y<-.008?ink:y<-.004?graphite:y>.022?coal:navy,[
     [-.014,.027,.022],[-.013,.039,.034],[-.008,.046,.039],[-.004,.05,.044],
     [.018,.059,.054],[.022,.059,.055],[.026,.057,.053],[.027,.049,.043]],n,.011);
   // Трикотажная вставка закрывает щель с внутренней стороны сгиба.
   cut(cuff,(y,a)=>y<-.023?ink:cos(a*n*.25)>.1?coal:graphite,[
     [-.025,.027,.019],[-.023,.035,.025],[-.012,.041,.032],[.002,.04,.033]],n);
   // На поднесённой руке застёжка обращена в сторону владельца.
   const tab=group(cuff);tab.rotation.y=s*1.28;
   cut(tab,y=>y<-.001||y>.018?dark:graphite,[
     [-.005,.014,.003,-.047],[-.001,.023,.006,-.047],[.004,.029,.008,-.048],
     [.015,.029,.008,-.053],[.018,.027,.007,-.055],[.022,.016,.005,-.056]],lite?10:20);
   const rivet=group(tab,.010,.008,-.057);
   rivet.rotation.set(-.42,-.134,0,'YXZ');
   oval(rivet,ink,0,0,0,.0084,.0084,.0028,lite?8:14);
   oval(rivet,0xacc4c7,0,0,-.0012,.0071,.0071,.0024,lite?8:14);
   oval(rivet,graphite,0,0,-.0025,.0049,.0049,.0015,lite?6:12);
   if(!lite)oval(rivet,trim,0,0,-.0033,.0035,.0035,.0011,10);
   const loop=group(tab,-.011,.008,-.056);
   loop.rotation.set(-.42,.155,0,'YXZ');
   pad(loop,orange,0,0,0,.007,.018,.0025);
   if(!lite){
     for(const d of sides){
       pad(loop,warm,.002*d,0,-.0013,.0007,.017,.00045);
       for(let j=0;j<7;j++){
         const x=.006*j-.017,y=.008+.0087*d;
         pad(tab,trim,x,y,-.0576-.44*(y-.008)+5*x*x,.0039,.00082,.0011).rotation.y=-10*x;
       }
     }
     // Укреплённые края язычка.
     for(const d of sides)braid(tab,d<0?ink:blue,[
       [.021*d,-.002,-.052],[.023*d,.008,-.0555],[.022*d,.017,-.059]],.00079,4);
   }
   return lite?null:cuff;
 }
 const parts=sides.map(s=>{
   const thigh=joint(root),calf=joint(root),boot=joint(root);
   const upper=joint(root),sleeve=joint(root),fist=joint(root);
   const shoeShadow=shadow(root,0,.115,0,.285,.444,.95);shoeShadow.userData.dynamic=true;
   cut(thigh,y=>y>.048&&y<.118?coal:navy,[[-.055,.019,.027],[-.036,.068,.074],[.025,.078,.082],[.048,.081,.088],[.092,.081,.088],[.118,.086,.096],[.141,.088,.096],[.235,.093,.106],[.322,.097,.123],[.412,.097,.132],[.466,.083,.101],[.489,.022,.028]],lite?8:16,.031);
   pad(thigh,blue,s*.089,.238,.012,.025,.137,.134).rotation.z=-s*.065;
   pad(thigh,ink,s*.097,.286,.012,.027,.039,.14).rotation.z=-s*.065;
   pad(thigh,light,s*.113,.286,.007,.004,.015,.045);
   cut(calf,y=>y<.157?navy:y<.176?orange:y<.179?navy:y<.219?light:navy,[[-.018,.041,.043],[.046,.043,.05],[.083,.052,.059],[.105,.054,.064],[.157,.067,.064],[.176,.069,.069,.003],[.179,.07,.07,.003],[.219,.072,.077,.007],[.26,.073,.087,.013],[.337,.068,.08,.006],[.396,.078,.079],[.444,.075,.082],[.481,.062,.066],[.505,.006,.007]],lite?8:16,.038);
   // Пятка, подносок и рифлёная подошва. Ноль по оси Y — центр голеностопа.
   cut(boot,ink,[[-.094,.005,.014,-.068],[-.093,.062,.151,-.068],[-.062,.064,.155,-.068],[-.056,.058,.15,-.068]],lite?10:20);
   cut(boot,sole,[[-.067,.064,.154,-.068],[-.035,.068,.156,-.068],[-.012,.063,.149,-.068],[.009,.061,.112,-.039],[.039,.061,.076,-.004],[.091,.066,.079],[.1,.051,.056]],lite?10:20);
   oval(boot,ink,0,-.045,-.157,.063,.042,.071);
   pad(boot,orange,0,-.023,.078,.05,.009,.009);
   cut(boot,ink,[[.064,.065,.078],[.069,.069,.081],[.09,.069,.082],[.103,.064,.076],[.106,.037,.039]],lite?10:20);
   if(!lite){
     for(let i=0;i<6;i++)pad(boot,ink,0,-.09,.044-.045*i,.097-.009*Math.abs(2.5-i),.012,.023);
     for(let i=0;i<5;i++){
       const y=.011+i*.013,z=[-.146,-.116,-.094,-.087,-.087][i];
       for(const d of sides){
         oval(boot,trim,d*.036,y,z+.018,.006,.005,.006,5);
         braid(boot,ink,[[d*.037,y,z+.018],[0,y+.004,z],[-d*.037,y+.009,z+.024]],.0033,4);
       }
     }
   }
   cut(upper,(y,a)=>y<.111?navy:y<.153?light:y<.166?navy:y>.208&&y<.279&&s*sin(a)>.94?(y>.234&&y<.246?light:navy):orange,[[-.056,.03,.021],[-.031,.066,.07],[.038,.073,.081],[.111,.079,.089],
     [.153,.086,.095],[.166,.084,.096],[.208,.088,.101],[.234,.091,.1],[.246,.091,.1],[.279,.088,.098],[.328,.079,.086],[.352,.068,.075],[.37,.056,.059],[.384,.038,.042],[.389,.02,.023],[.39,0,0]],lite?10:20,.016);
   // Обтачка кармана и сборка у локтя в той же оболочке, что и полоса.
   const pleats=lite?[]:[[.15,.064,.069],[.164,.061,.068],[.177,.066,.073],[.19,.065,.074]];
   const elbow=lite?[]:[[.222,.063,.071],[.233,.068,.078],[.249,.063,.074],[.26,.067,.076]];
   cut(sleeve,(y,a)=>y<.055?blue:y>.075&&y<.097?light:
     y>.116&&y<.222&&s*cos(a+.48)>.77?coal:navy,[
     [-.01,.036,.035],[.013,.051,.046],[.055,.064,.061],[.075,.064,.065],[.097,.064,.065],
     [.116,.061,.065],...pleats,[.209,.067,.078],...elbow,[.277,.064,.074],[.307,.057,.063],
     [.334,.004,.009]],lite?(s<0?14:10):s<0?32:22,.025);
   const cuff=jacketCuff(sleeve,s);
   if(!lite){
     for(let i=0;i<8;i++)pad(thigh,blue,s*(.101+.065*(.06-i*.014)),.178+i*.014,-.046,.008,.008,.003);
   }
   const flex=palm(fist,s);
   if(s<0){
     const pass=group(fist,0,-grip,0);
     pass.rotation.x=pitch;
     badge(pass);
   }
   return {s,thigh,calf,boot,upper,sleeve,fist,shoeShadow,flex,cuff};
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
         -.005+y*swell+.099*age*age,-.126-(.267+.136*z)*age);
     }
     clouds.setDrawRange(0,live);positions.needsUpdate=true;
   };
 }
 // Координаты пяток в каждом двойном опорном положении. Одновременно движется только одна стопа.
 const entry=[[2.28,2.34],[1.8,2.34],[1.8,1.28],[.72,1.28],[.72,.84]];
 const exit=[[.72,.84],[.72,.16],[-.41,.16],[-.41,-1.02],[-1.61,-1.02],[-1.61,-2.18],[-2.72,-2.18],[-2.72,-2.62]];
 const centre=pair=>(pair[0]+pair[1])*.5;
 const up=new T.Vector3(0,1,0),temp=new T.Vector3(),v=new T.Vector3(),pivot=new T.Vector3(),pole=new T.Vector3();
 const hip=new T.Vector3(),ankle=new T.Vector3(),shoulder=new T.Vector3(),inverse=new T.Quaternion();
 const align=new T.Quaternion();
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
   const clock=(t-(leaving?6.5:.6))/(leaving?4.5:2.6)*count;
   const cycle=clamp(clock/count)*count;
   // Внутри шага скорость слегка различается для каждой ноги. В двойной
   // опоре фаза и её производная точно совпадают с общей шкалой КПП.
   const pace=cycle+.019*sin(pi*cycle)**2*sin(1.64*cycle+.72);
   const step=Math.min(count-1,Math.floor(pace)),phase=pace-step;
   const a=path[step],b=path[step+1],f=smooth(phase),lift=sin(pi*phase);
   const z0=centre(a),z1=centre(b);
   const dz0=step?.5*(z1-centre(path[step-1])):0,dz1=step+1<count?.5*(centre(path[step+2])-z0):0;
   const arrest=pulse(t,2.93,3.225,3.29,3.66)+pulse(t,10.68,11.04,11.12,11.62);
   const ready=pulse(t,.05,.53,.61,.97)+pulse(t,6.01,6.44,6.57,6.97);
   const checkDoor=pulse(t,5.48,5.92,6.29,6.85);
   const glance=pulse(t,10.48,11.58,12.72,14.49),returning=pulse(t,13.62,14.97,15.81,17.87);
   const weight=glance-returning;
   const z=mix(z0,z1,f)+phase*(1-phase)*mix(dz0,-dz1,phase)-.012*arrest-.009*ready+.011*weight;
   const gait=smooth(Math.min(pace,count-pace)*1.46);
   const sway=(a[0]===b[0]?-1:1)*lift*smooth(Math.min(pace,count-pace)*3);
   // Таз следует за выносимой ногой. Плечевой пояс идёт навстречу,
   // свободная кисть отстаёт от плеча, а рука с картой делает меньший мах.
   const beat=pi*pace,direction=leaving?1:-1;
   const pelvis=direction*cos(beat+.06)*gait;
   const swing=direction*cos(beat-.135-.043*sin(1.7*t))*gait;
   const trail=direction*cos(beat-.385)*gait;
   const cushion=sin(beat*2-.48)*gait;
   // Нагрузка приходит на пятку до завершения переноса веса и успевает
   // погаснуть уже на следующем шаге, в том числе после последней остановки.
   const follow=pulse(t,3.01,3.26,3.36,3.81)+pulse(t,10.76,11.12,11.23,11.77);
   const local=clock-step;
   const landing=pulse(local,.774,.966,.999,1.24)+(step?pulse(local+1,.774,.966,.999,1.24):0);
   const breathe=sin(1.81*t+.37)+.19*sin(3.62*t+1.15);

   const progress=pulse(t,3.17,4.52,5.27,6.43);
   // Притормозить вынос локтя перед разворотом карты и на обратной дуге.
   // Координаты и скорость в момент прикладывания сохраняются.
   const reach=progress+.046*sin(2*pi*progress)*sin(pi*progress);
   const tap=pulse(t,4.12,4.55,5.25,5.78);
   const look=pulse(t,2.19,3.83,5.18,6.38),tilt=pulse(t,3.06,4.43,5.36,6.32);
   const survey=-.69*pulse(t,10.08,11.8,12.79,14.24)+.61*pulse(t,13.71,14.93,15.48,17.4);
   const shift=.029*weight+.007*sin(t*1.63)*pulse(t,11,12.31,16.56,18)+.009*pulse(t,5.64,6.26,6.5,6.88);
   const nod=.059*pulse(t,5.13,5.34,5.51,5.79)+.048*pulse(t,11.38,11.67,11.72,12.19);
   const transfer=pulse(t,.07,.53,.65,.95)-pulse(t,6.03,6.48,6.57,6.94);
   const x=-3.30+.032*sway-.037*tilt+shift+.011*transfer;
   const y=1.045-.025*gait+.023*lift*lift-.0035*cushion-.01*tilt+.0024*breathe-.0033*Math.abs(transfer)
     -.0057*landing-.005*arrest-.004*(glance+returning);
   trunk.position.set(x,y,z-.049*tilt);
   trunk.rotation.set(-.04-.046*gait-.105*tilt+.008*breathe-.007*swing-.028*ready-.022*arrest+.017*checkDoor,
     .091*swing+.195*tilt+.33*survey-.042*checkDoor,-.042*sway+.045*tilt-shift,'YXZ');
   trunk.updateMatrix();
   head.rotation.set(-.042-.312*look+.018*sin(2*t)+.012*lift*lift-nod-.006*cushion+.016*ready+.015*arrest-.047*checkDoor,
     .014*cos(t*3.1)+.46*look+.72*survey-.092*swing-.121*checkDoor,.042*sway-.046*tilt+.051*survey+.019*weight,'YXZ');
   // Взгляд приходит на площадку и на следующий ориентир раньше поворота головы.
   const focus=pulse(t,1.96,2.77,5.08,5.8),toward=pulse(t,9.91,10.38,11.86,13.66);
   const other=pulse(t,13.38,13.91,15.23,16.98),confirm=pulse(t,4.89,5.12,5.46,5.89);
   const blink=Math.max(pulse(t,1.15,1.223,1.238,1.34),pulse(t,5.76,5.83,5.859,5.98),
     pulse(t,10.82,10.907,10.93,11.06),pulse(t,14.31,14.38,14.407,14.54),pulse(t,17.1,17.18,17.207,17.32));
   const gateLook=pulse(t,5.32,5.54,5.89,6.24);
   express(t,{blink,lookX:-.68*focus+.37*look+.58*toward-.53*other+.42*survey+.045*sin(3.43*t)+.24*gateLook,
     lookY:-.69*focus+.29*look-.16*confirm+.096*toward+.033*sin(t*4.29)-.17*gateLook,
     smile:.08+.39*pulse(t,5.02,5.68,6.17,7.44)+.32*pulse(t,10.49,11.43,12.76,14.2),
     brow:-.32*look+.44*confirm+.26*toward+.065*cos(1.63*t)});
   if(vapor)vapor(t);
   bodyShadow.position.set(x,.12,z);
   for(let i=0;i<2;i++){
     const {s,thigh,calf,boot,upper,sleeve,fist,shoeShadow,flex,cuff}=parts[i];
     const dz=b[i]-a[i],stride=Math.min(1,Math.abs(dz)*1.32);
     // Толчок с носка и посадка на пятку. Поворот вокруг края подошвы
     // смещает голеностоп, пока сам край сохраняет точку опоры.
     const push=pulse(phase,.025,.225,.245,.612)*stride;
     const land=pulse(phase,.484,.768,.786,.986)*stride;
     const roll=-.286*push+.168*land;
     const air=sin(pi*smooth((phase-.079)/.83))**2*stride;
     const yaw=-s*(.083+.032*air);
     const rise=(.062+.002*s)*air+.219*sin(.286*push)+.082*sin(.168*land)+.096*(cos(roll)-1);
     const travel=smooth((phase-.089)/.802);
     // След носка и пятки сохраняется и у немного развёрнутого ботинка.
     const pivotZ=(roll<0?-.219:.082)*(1-cos(roll))-.096*sin(roll);
     ankle.set(-3.3+s*(.097+.011*air)+sin(yaw)*pivotZ,.212+rise,
       mix(a[i],b[i],travel+.024*sin(pi*travel)**2)+cos(yaw)*pivotZ);
     hip.set(x+s*.092,y+.009*s*sway+.006*s*weight,z+.023*s*pelvis+.011*s*weight);
     pole.set(s*(.087+.049*air),0,-1);
     solve(thigh,calf,hip,ankle,.445,.443);
     // Объём ткани перераспределяется поперёк сустава при сгибе.
     // Продольные размеры остаются за решателем и не сдвигают стопу.
     const knee=smooth((.881-hip.distanceTo(ankle))/.114);
     thigh.scale.x=1+.016*knee;thigh.scale.z=1-.009*knee;
     calf.scale.x=1+.018*knee;calf.scale.z=1-.012*knee;
     boot.position.copy(ankle);boot.rotation.set(roll,yaw,.031*s*air,'YXZ');
     shoeShadow.position.set(ankle.x,.121,ankle.z-.063);
     shoeShadow.scale.set(.293-rise,.421-rise,1);
     shoulder.set(s*.211,.439,0).applyMatrix4(trunk.matrix);
     const wrist=fist.position;
     const forward=s*trail,back=smooth((-forward-.22)/.78);
     wrist.set(x+s*(.267-.015*gait+.006*back)+.005*sin(1.5*t+s),
       y-.125+.021*gait+.048*Math.max(forward,0)**2+.013*back+.005*breathe,
       z-.12-forward*(i?.203:.174)+.006*sin(2.07*t+s));
     // Свободная рука не замирает вместе с корпусом. Кисти по инерции
     // завершают мах, при осмотре площадки следуют за поворотом плеч.
     wrist.z-=.043*follow+.075*s*survey+.042*ready;
     wrist.y+=.014*follow+.015*ready;
     if(i===1){
       wrist.z+=.04*checkDoor-.039*glance;
       wrist.y+=.018*checkDoor+.028*glance;
       wrist.x+=.011*glance-.009*checkDoor;
     }else{
       wrist.z-=.048*returning+.019*glance;
       wrist.y+=.049*returning+.016*glance;
       wrist.x+=.018*returning;
     }
     const swipe=i===0?reach:0,arc=sin(pi*swipe);
     if(i===1)flex.rotation.x=-.088-.064*sin(2*t)-.102*trail+.069*tap-.034*cushion+.032*confirm-.071*checkDoor+.09*glance;
     if(i===0){
       // Мягкая дуга поднесения. Сначала поднять кисть, затем положить карту на площадку.
       const advance=smooth((swipe-.48)/.52);
       flex.rotation.x=.014+.052*swing+.145*tap+.041*confirm+.034*arc+.049*returning;
       // Запястье проходит перед плечом. Если сначала поднять его к
       // плечу вплотную, у сгиба локтя теряется устойчивое направление.
       wrist.x=mix(wrist.x,-3.813+.032*cos(.225)+reachZ*sin(.225),advance)+.042*arc;
       wrist.y=mix(wrist.y,1.331+grip*cos(angle),smooth(swipe*1.63))+.069*arc+.031*(swipe-tap);
       wrist.z=mix(wrist.z,.242+reachZ*cos(.225)-.032*sin(.225),smooth(swipe*(1+.34*(1-swipe))))-.014*arc;
     }
     // Сохраняем небольшой сгиб локтя при крайнем выносе руки.
     const length=wrist.distanceTo(shoulder);
     if(length>.576){
       const limit=.576+.022*Math.tanh((length-.576)/.022);
       wrist.lerp(shoulder,1-limit/length);
     }
     const turn=smooth(swipe*1.78);
     fist.rotation.set(mix((i===0?-.159:.128)+.192*forward+.036*sin(t*2.7+s),angle,smooth(swipe*1.15)),
       mix(-s*(1.14+.089*forward),.225,turn),s*(.17+.038*swing-.041*trail)*(1-turn),'YXZ');
     pole.set(s*(.235-.115*gait+swipe*.64+.16*arc),-.48+.54*swipe+.165*arc,1-.38*swipe);
     solve(upper,sleeve,shoulder,wrist,.32,.282);
     // В переносе кисть расслабленно следует за осью предплечья. Перед
     // касанием ведущей становится ориентация карты относительно датчика.
     const free=1-smooth((swipe-.47)/.524);
     if(free>0){
       temp.copy(up).applyQuaternion(fist.quaternion);
       v.copy(up).applyQuaternion(sleeve.quaternion);
       align.identity().slerp(inverse.setFromUnitVectors(temp,v),free*(i?.65:.665));
       fist.quaternion.premultiply(align);
     }
     const bend=smooth((.594-shoulder.distanceTo(wrist))/.311);
     upper.scale.x=1+.025*bend;upper.scale.z=1-.016*bend;
     sleeve.scale.x=1+.022*bend;sleeve.scale.z=1-.018*bend;
     if(cuff){
       // Направление кисти в системе предплечья. Манжета следует только
       // за частью поворота, не скручивается вместе с пропуском.
       temp.copy(up).applyQuaternion(fist.quaternion).applyQuaternion(inverse.copy(sleeve.quaternion).invert());
       const fold=clamp(1-temp.y);
       cuff.quaternion.setFromUnitVectors(up,temp.lerp(up,.812).normalize());
       cuff.scale.y=1-.096*fold;
       cuff.scale.x=1+.032*fold;
     }
   }
 }
 pose(0);
 return pose;
}
