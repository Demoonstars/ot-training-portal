import {portrait} from './entry-portrait.js?v=1';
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
     const n=(j*w+i)*4,v=235+rand()*19-((i+j*2)%4===0?23:0)
       -((j>>1)%2!==(i>>1)%2?8:0)-8*(.5+.5*cos((i-3*j)*pi/8));
     a.data[n]=a.data[n+1]=a.data[n+2]=v;a.data[n+3]=255;
   }
   c.putImageData(a,0,0);
 });
 clothMap.wrapS=clothMap.wrapT=T.RepeatWrapping;
 const cloth=mat(0xffffff,.034,.79,{vertexColors:true,map:clothMap,...(lite?{}:{bumpMap:clothMap,bumpScale:.00028})});
 // Маленькая карта пор для кожи шеи и открытых рук, без повторения плетения куртки.
 const pores=texture(lite?64:192,lite?64:192,(c,w,h)=>{
   const a=c.createImageData(w,h),noise=random(63892);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const n=(j*w+i)*4,v=noise()+noise()+noise()-1.5;
     const freckles=noise()<.014?noise()*41:0;
     a.data[n]=247+v*9-freckles*.58;
     a.data[n+1]=246+v*12-freckles;
     a.data[n+2]=245+v*13-freckles;
     a.data[n+3]=255;
   }
   c.putImageData(a,0,0);
 });
 pores.wrapS=pores.wrapT=T.RepeatWrapping;
 const tissue=mat(0xfffcfa,0,.68,{vertexColors:true,map:pores,emissive:0x9d4732,emissiveIntensity:.065});
 const navy=0x203749,dark=0x112230,blue=0x415e71,ink=0x111823,sole=0x282b30;
 const trim=0x607a88,edges=0x10212e,warm=0x9e421e,coal=0x2a4152,thread=0xebad65,graphite=0x162936;
 const orange=winter?0xf37928:0xf29a1a,light=0xd9e8e4,skin=0xc88e6b,glove=winter?0x264456:skin;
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
 function cut(parent,tint,sections,n=lite?8:16,crease=0){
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
       const angular=Math.abs(sin(a)),corner=sin(4*a+j*.81)+.62*cos(7*a+j+1.23*sin(a));
       const gathers=marks?(.25+1.14*angular)*corner:corner;
       const d=1+crease*gathers;
       ao.push(marks?1+crease*(3.25*gathers-.87*angular):1);
       xyz.push(x+rx*sin(a)*d,y+crease*Math.min(.06,rx)*cos(a*3+j*.9),z-rz*cos(a)*d);
       uv.push(i/n,y*3);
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
 cut(core,vest,chest,lite?24:48,.016);
 for(const s of sides){
   for(const f of [-1,1]){
     pad(core,ink,s*.114,.122,f*.12,.097,.012,.013).rotation.y=s*f*.49;
   }
   const pocket=group(core,s*.062,.365,-.148);pocket.rotation.y=-s*.204;
   // Горловины нагрудных карманов, клапаны с закрепками и окантовка.
   cut(pocket,y=>y<-.039?warm:y<.028?orange:navy,[[-.045,.037,.006],[-.039,.049,.012],
     [.02,.049,.011],[.028,.051,.016],[.047,.048,.009],[.049,.02,.006]],lite?6:14);
   pad(pocket,navy,0,.026,-.012,.094,.025,.009);
   pad(pocket,light,s*.012,.029,-.017,.041,.004,.002);
   pad(pocket,orange,-s*.034,.028,-.017,.008,.021,.003);
   pad(core,blue,s*.072,.061,-.133,.008,.083,.012).rotation.z=-s*.61;
   if(!lite){
     for(const x of [-.04,.04])braid(pocket,thread,[[x,.019,-.009],[x,-.026,-.009],[x*.85,-.039,-.009]],.00087,4);
     pad(pocket,blue,0,.018,-.016,.087,.001,.003);
     pad(pocket,warm,0,-.038,-.012,.066,.002,.001);
     for(const h of [.194,.232,.266,.306]){
       const rim=[];
       for(let j=0;j<=9;j++){
         const a=j*.134*s;
         rim.push([(.193+.072*(h-.2))*sin(a),h,-(.146+.058*(h-.2))*cos(a)]);
       }
       braid(core,warm,rim,.001,4);
     }
     braid(core,blue,[[s*.009,.019,-.14],[s*.097,.017,-.133],[s*.179,.017,-.055]],.003);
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
 pad(core,trim,0,.465,-.153,.014,.026,.008).rotation.x=.135;
 pad(core,ink,0,.445,-.16,.009,.027,.006).rotation.x=.19;
 pad(core,orange,0,.435,-.163,.009,.005,.006);
 if(!lite)for(const d of sides)braid(core,graphite,[[d*.009,.472,-.149],[d*.01,.36,-.155],[d*.01,.232,-.149],[d*.011,.142,-.142]],.0015);
 // На спине маркировка без персональных данных и съёмный зимний капюшон.
 pad(core,navy,0,.394,.153,.143,.062,.015);
 for(let i=0;i<4;i++)pad(core,i===3?orange:light,.024*i-.036,.394,.162,.014,.026,.004).rotation.z=-.42;
 if(winter){
   oval(core,navy,0,.48,.112,.175,.1,.077,lite?9:16);
   oval(core,blue,0,.513,.126,.159,.059,.069,lite?8:16);
 }
 // Грудино-ключично-сосцевидные мышцы обозначены рельефом по бокам шеи.
 // Тон и затенение переходят от края воротника к основанию челюсти.
 const neck=cut(trunk,skin,[[.51,.075,.07],[.551,.069,.061],[.563,.064,.057],[.579,.059,.055,-.002],
   [.597,.057,.055,-.004],[.612,.056,.055,-.006],[.638,.056,.058,-.009],[.67,.061,.061,-.012]],lite?12:28);
 neck.material=tissue;
 const geom=neck.geometry,verts=geom.attributes.position,tones=geom.attributes.color;
 for(let i=0;i<verts.count;i++){
   const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i),u=clamp((y-.55)/.1);
   geom.attributes.uv.setXY(i,2*geom.attributes.uv.getX(i),5*y);
   const cords=Math.exp(-(((Math.abs(x)-(.014+.044*u))/.01)**2))*clamp(-25*z);
   const throat=Math.exp(-((x/.014)**2+((y-.585)/.013)**2))*clamp(-25*z);
   verts.setXYZ(i,x,y,z-.0038*cords-.0045*throat);
   color.set(0xc38c70).multiplyScalar(.73+.24*sin(pi*u)+.1*cords-.19*u-.12*clamp(-25*z));
   tones.setXYZ(i,color.r,color.g,color.b);
 }
 shadeRings(geom,lite?12:28);
 const collar=winter?.562:.551;
 cut(trunk,y=>y<collar-.012?navy:y<collar-.008?blue:y<collar-.003?graphite:dark,[
   [.518,.156,.114],[.536,.128,.108],[collar-.012,.119,.102],[collar-.008,.114,.10],
   [collar-.003,.107,.094],[collar,.102,.091],[collar+.002,.058,.052]],lite?16:32,.011);
 const express=portrait(k,head,'walker');
 if(winter){
   cut(head,navy,[[.104,.094,.108,.007],[.153,.103,.119,.011],[.169,.099,.114,.012],[.184,.088,.098,.017],[.194,.072,.088,.018],[.199,.055,.071,.02],[.203,.031,.042,.02],[.205,0,0,.021]],lite?16:32,.011);
   cut(head,blue,[[.101,.093,.108,.005],[.104,.101,.117,.009],[.143,.106,.12,.009],[.149,.101,.117,.009]],lite?18:32);
   cut(head,orange,[[.139,.109,.123,.009],[.146,.109,.123,.009]],lite?18:32);
   if(!lite){
     // Мягкая резинка с рельефным краем, без оторванных от сетки швов.
     const band=cut(head,navy,[[.104,.102,.119,.009],[.115,.105,.12,.009],[.135,.107,.121,.009],[.14,.107,.121,.009]],128);
     const geo=band.geometry,pos=geo.attributes.position,cols=geo.attributes.color;
     for(let i=0;i<pos.count;i++){
       const ridge=i%129%2===0;
       const d=ridge?1.011:.996;
       pos.setXYZ(i,pos.getX(i)*d,pos.getY(i),.009+(pos.getZ(i)-.009)*d);
       color.set(ridge?blue:navy);cols.setXYZ(i,color.r,color.g,color.b);
     }
     shadeRings(geo,128);
   }
 }else{
   cut(head,navy,[[.103,.091,.106,.001],[.126,.097,.116,.005],[.143,.099,.119,.005],[.165,.096,.114,.006],[.185,.089,.103,.008],[.197,.078,.088,.011],[.204,.067,.071,.013],[.209,.033,.036,.011],[.211,.002,.002,.009]],lite?14:24);
   oval(head,orange,0,.104,-.098,.097,.008,.076,lite?9:16).rotation.x=-.11;
   oval(head,navy,0,.108,-.098,.098,.007,.076,lite?9:16).rotation.x=-.11;
   oval(head,blue,0,.211,.009,.012,.005,.011,7);
   if(!lite)for(let i=0;i<6;i++){
     const a=2*pi*i/6+pi/6;
     braid(head,blue,[[.093*sin(a),.107,.001-.106*cos(a)],[.10*sin(a),.143,.005-.119*cos(a)],
       [.09*sin(a),.185,.008-.103*cos(a)],[.068*sin(a),.204,.013-.071*cos(a)],[0,.211,.009]],.00185);
   }
 }
 pad(head,orange,0,.125,winter?-.114:-.109,.039,.022,.006);
 for(let i=-1;i<=1;i++)pad(head,ink,.009*i,.125,winter?-.1175:-.1125,.004,.012,.0015).rotation.z=-.42;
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
 // В кисти ладонь плавно переходит в основания фаланг. Сечение каждого
 // пальца идёт по собственной линии сгиба, без зазоров между «шарнирами».
 function palm(hand,side){
   const pinch=side<0;
   const fabric=winter?glove:skin,tips=winter?dark:0xd59978;
   const n=lite?5:10;
   cut(hand,fabric,[[-.097,.029,.013,.0],[-.089,.041,.018,.001],[-.071,.046,.023,.002],[-.049,.044,.024],
     [-.03,.039,.023,-.001],[-.011,.033,.021],[.005,.034,.023],[.014,.028,.021]],lite?9:16);
   // Кистевая часть под большим пальцем выступает над ладонью.
   oval(hand,fabric,side*.025,-.058,-.014,.023,.038,.016,n).rotation.z=-side*.29;
   const fold=pinch?hand:joint(hand,0,-.076,0);
   const finger=(points,radii)=>{
     const data=[],norm=[],ids=[],uv=[];
     const u=new T.Vector3(),v=new T.Vector3(),q=new T.Vector3(),base=new T.Vector3(1,0,0);
     for(let j=0;j<points.length;j++){
       const point=points[j],prev=points[Math.max(0,j-1)],next=points[Math.min(j+1,points.length-1)];
       q.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize();
       v.crossVectors(q,base).normalize();u.crossVectors(v,q).normalize();
       for(let i=0;i<n;i++){
         const a=i*2*pi/n,x=u.x*cos(a)+v.x*sin(a),y=u.y*cos(a)+v.y*sin(a),z=u.z*cos(a)+v.z*sin(a);
         data.push(point[0]+x*radii[j],point[1]+y*radii[j]+(pinch?0:.076),point[2]+z*radii[j]);
         norm.push(x,y,z);uv.push(i/n,j/14);
         if(j>0){const ix=n*j+i,b=n*j+(i+1)%n;ids.push(ix-n,b-n,ix,b-n,b,ix);}
       }
     }
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);
     const o=piece(fold,g,fabric);
     const c=o.geometry.attributes.color;
     for(let j=0;j<points.length;j++){
       color.set(winter&&j>=points.length-3?tips:winter&&j===3?coal:fabric);
       if(j===3||j===5)color.multiplyScalar(winter?.84:.77);
       if(!winter&&j>5)color.set(j===6?0xc2876c:0xd89979);
       for(let i=0;i<n;i++)c.setXYZ(j*n+i,color.r,color.g,color.b);
     }
   };
   for(let j=0;j<4;j++){
     const x=side*(.032-.0215*j),dist=[.051,.055,.049,.04][j],offset=side*(1.5-j)*.0019;
     const path=[[x,-.073,-.001],[x,-.086,0]];
     for(const f of [.24,.46,.58,.76,.89,.97,1]){
       const theta=(pinch?j===0?.365:.73:1.55)*f;
       const y=-.086-dist*f*(1-.35*theta*theta/2.5);
       const z=(pinch&&j===0?.013*sin(1.47*f):dist*f*sin(theta)*.78);
       path.push([x+offset*f,y,z]);
     }
     const rad=(j===3?.0094:.011)*(winter?1.03:.963);
     finger(path,[1.15,1.08,1.02,1.04,.92,.9,.82,.59,.056].map(q=>q*rad));
     if(!lite){
       oval(hand,winter?navy:0xc68967,x,-.08,j===0||j===3?-.009:-.012,.009,.011,.004,6);
       if(winter)braid(hand,blue,[[x,-.058,-.022],[x,-.074,-.021],[x,-.086,-.013]],.0015,4);
       if(!winter&&pinch&&j===0)oval(hand,0xe3b69a,x,-.128,.021,.005,.006,.0016,7);
     }
   }
   const x=side*.035;
   if(pinch){
     finger([[x,-.041,-.01],[x-.01,-.065,-.013],[x-.011,-.081,-.016],[x-.008,-.099,-.017],
       [x-.005,-.108,-.018],[x,-.121,-.016],[x+.003,-.129,-.014],[x+.005,-.133,-.012],[x+.005,-.136,-.011]],
       [.018,.017,.016,.015,.014,.013,.012,.008,.001]);
     if(!winter)oval(hand,0xeabfa1,x,-.121,-.028,.008,.01,.0017,8).rotation.z=-.29;
     else braid(hand,blue,[[x-.006,-.078,-.031],[x-.011,-.091,-.031],[x-.005,-.106,-.03]],.0017,4);
   }else{
     // Пружинящая свободная кисть. Большой палец связан с ладонью.
     oval(hand,fabric,.045,-.061,-.008,.015,.034,.017,n).rotation.z=.26;
     oval(hand,tips,.052,-.096,.005,.014,.021,.014,n).rotation.x=-.57;
   }
   if(winter){
     // Обтачка манжеты, усиления перчатки и хлястик со светлым кантом.
     cut(hand,navy,[[-.032,.04,.027],[-.025,.043,.028],[.003,.039,.027],[.013,.039,.028]],lite?7:13);
     cut(hand,blue,[[-.029,.041,.028],[-.024,.043,.029]],lite?7:13);
     pad(hand,graphite,0,-.039,-.023,.054,.014,.006);
     pad(hand,trim,0,-.043,-.027,.049,.002,.001);
     if(!lite)for(let i=-1;i<=1;i++)pad(hand,blue,.014*i,-.058,-.023,.011,.014,.005).rotation.x=-.1;
   }else if(!lite){
     for(let h of [-.012,-.015])braid(hand,0xa56f53,[[-.022,h,-.018],[.002,h,-.023],[.023,h,-.018]],.00074,4);
   }
   if(!winter)hand.traverse(o=>{if(o.isMesh&&o.material===cloth)o.material=tissue;});
   return fold;
 }
 let pass;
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
   cut(sleeve,y=>y<.055?blue:y>.075&&y<.097?light:navy,[[-.01,.036,.035],[.013,.051,.046],[.055,.064,.061],[.075,.064,.065],[.097,.064,.065],[.116,.061,.065],[.168,.064,.071],[.209,.067,.078],[.277,.064,.074],[.307,.057,.063],[.334,.004,.009]],lite?8:16,.036);
   cut(sleeve,navy,[[-.012,.041,.036],[-.008,.049,.043],[.022,.059,.054],[.028,.056,.053]],lite?8:16,.024);
   pad(sleeve,graphite,0,.016,-.047,.049,.019,.014);
   pad(sleeve,trim,.012,.015,-.054,.013,.007,.004);
   if(!lite){
     for(let i=0;i<8;i++)pad(thigh,blue,s*(.101+.065*(.06-i*.014)),.178+i*.014,-.046,.008,.008,.003);
   }
   const flex=palm(fist,s);
   if(s<0){
     pass=joint(fist,0,-grip,0);
     pad(pass,light,-.032,-.176+grip,0,.072,.111,.003);
     const print=mesh(pass,new T.PlaneGeometry(.071,.109),cardPrint,-.032,-.176+grip,-.002);
     print.rotation.y=pi;
   }
   return {s,thigh,calf,boot,upper,sleeve,fist,shoeShadow,flex};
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
   // Рука чуть запаздывает за опорной ногой. Бёдра и плечи поворачиваются встречно.
   const swing=(leaving?1:-1)*cos(pi*pace-.135)*gait;
   const breathe=sin(1.81*t+.37)+.19*sin(3.62*t+1.15);

   const reach=pulse(t,3.21,4.52,5.27,6.34);
   const tap=pulse(t,4.12,4.55,5.25,5.78);
   const look=pulse(t,2.19,3.83,5.18,6.38),tilt=pulse(t,3.06,4.43,5.36,6.32);
   const survey=-.69*pulse(t,10.08,11.8,12.79,14.24)+.61*pulse(t,13.71,14.93,15.48,17.4);
   const shift=.018*sin(t*1.63)*pulse(t,11,12.31,16.56,18)+.009*pulse(t,5.64,6.26,6.5,6.88);
   const nod=.059*pulse(t,5.13,5.34,5.51,5.79);
   const x=-3.30+.032*sway-.037*tilt+shift;
   const y=1.045-.024*gait+.023*lift*lift-.01*tilt+.0024*breathe;
   trunk.position.set(x,y,z-.049*tilt);
   trunk.rotation.set(-.04-.046*gait-.105*tilt+.008*breathe-.007*swing,.091*swing+.195*tilt+.33*survey,-.042*sway+.045*tilt-shift,'YXZ');
   trunk.updateMatrix();
   head.rotation.set(-.042-.312*look+.018*sin(2*t)+.012*lift-nod,.014*cos(t*3.1)+.46*look+.72*survey-.092*swing,.042*sway-.046*tilt+.051*survey,'YXZ');
   // Взгляд приходит на площадку и на следующий ориентир раньше поворота головы.
   const focus=pulse(t,1.96,2.77,5.08,5.8),toward=pulse(t,9.91,10.38,11.86,13.66);
   const other=pulse(t,13.38,13.91,15.23,16.98),confirm=pulse(t,4.89,5.12,5.46,5.89);
   const blink=Math.max(pulse(t,1.15,1.223,1.238,1.34),pulse(t,5.76,5.83,5.859,5.98),
     pulse(t,10.82,10.907,10.93,11.06),pulse(t,14.31,14.38,14.407,14.54),pulse(t,17.1,17.18,17.207,17.32));
   express(t,{blink,lookX:-.68*focus+.37*look+.58*toward-.53*other+.42*survey+.045*sin(3.43*t),
     lookY:-.69*focus+.29*look-.16*confirm+.096*toward+.033*sin(t*4.29),
     smile:.08+.39*pulse(t,5.02,5.68,6.17,7.44)+.32*pulse(t,10.49,11.43,12.76,14.2),
     brow:-.32*look+.44*confirm+.26*toward+.065*cos(1.63*t)});
   if(vapor)vapor(t);
   bodyShadow.position.set(x,.12,z);
   for(let i=0;i<2;i++){
     const {s,thigh,calf,boot,upper,sleeve,fist,shoeShadow,flex}=parts[i];
     const dz=b[i]-a[i],stride=Math.min(1,Math.abs(dz)*1.32);
     const roll=-.28*sin(2*pi*phase)*lift*stride;
     const rise=(.099-.033*phase)*lift*lift*stride;
     ankle.set(-3.3+s*(.097+.009*stride*lift),.212+rise,mix(a[i],b[i],f));
     hip.set(x+s*.092,y+.006*s*sway,z-.019*s*swing);
     pole.set(s*.12,0,-1);
     solve(thigh,calf,hip,ankle,.445,.443);
     boot.position.copy(ankle);boot.rotation.set(roll,-.083*s,0,'YXZ');
     shoeShadow.position.set(ankle.x,.121,ankle.z-.063);
     shoeShadow.scale.set(.293-rise,.421-rise,1);
     shoulder.set(s*.211,.439,0).applyMatrix4(trunk.matrix);
     const wrist=fist.position;
     wrist.set(x+s*(.266-.012*gait)+.005*sin(1.5*t+s),
       y-.125+.035*gait+.026*s*swing+.005*breathe,z-.12+s*.182*swing+.006*sin(2.07*t+s));
     const swipe=i===0?reach:0;
     if(i===1)flex.rotation.x=-.088-.064*sin(2*t)-.086*swing;
     if(i===0){
       // Мягкая дуга поднесения. Сначала поднять кисть, затем положить карту на площадку.
       const advance=smooth((swipe-.44)/.56);
       pass.rotation.x=swipe*(pi/2-angle);
       wrist.x=mix(wrist.x,-3.813+.032*cos(.225)+reachZ*sin(.225),advance)+.038*sin(pi*swipe);
       wrist.y=mix(wrist.y,1.331+grip*cos(angle),smooth(swipe*2.35))+.064*sin(pi*swipe)+.051*(swipe-tap);
       wrist.z=mix(wrist.z,.242+reachZ*cos(.225)-.032*sin(.225),advance);
     }
     fist.rotation.set(mix(.128-.095*s*swing+.044*sin(t*2.7+s),angle,smooth(swipe*1.79)),mix(-s*1.14,.225,smooth(swipe*1.62)),s*.17*(1-smooth(swipe*1.62)),'YXZ');
     pole.set(s*(.235-.139*gait+swipe*.12),-.48+.552*swipe,1+.12*swipe);
     solve(upper,sleeve,shoulder,wrist,.32,.282);
   }
 }
 pose(0);
 return pose;
}
