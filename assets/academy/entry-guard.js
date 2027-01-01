import {portrait} from './entry-portrait.js?v=1';
import {random,texture} from './volume-kit.js?v=3';

// Смена на проходной. Координаты головы в миллиметрах, остальные размеры в метрах.
// Мягкие детали одного сустава используют общий материал и объединяются через batch.
export function guard(k){
 const {root,group,mesh,T,mat,lite,winter}=k;
 const pi=Math.PI,sides=[-1,1];
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const wave=(a,b,t)=>smooth((t-a)/(b-a));
 const cloth=mat(0xffffff,.017,.74,{vertexColors:true});
 if(!lite){
   const grain=random(347);
   // Шахматное переплетение нитей и армирующая сетка в одной текстуре.
   const fabric=texture(192,192,(c,w,h)=>{
     const image=c.createImageData(w,h),p=image.data;
     for(let j=0;j<h;j++)for(let i=0;i<w;i++){
       const q=(i+j*w)*4,twill=Math.sin((i+2*j)*pi/3),warp=Math.cos((i-j)*pi/2);
       const line=(i%48<2||j%48<2)?-14:(i%48===2||j%48===2)?8:0;
       const v=228+line+11*twill+6*warp+25*(grain()-.5);
       p[q]=v-2;p[q+1]=v;p[q+2]=v+2;p[q+3]=255;
     }
     c.putImageData(image,0,0);
   });
   fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(3.75,1.9);
   cloth.map=fabric;cloth.bumpMap=fabric;cloth.bumpScale=.00027;
 }
 const navy=winter?0x233d55:0x355774,blue=winter?0x35546a:0x597c92;
 const dark=0x142536,black=0x101a24,teal=0x5bbbad,stone=0xb9c6c8;
 const hand=0xbf8063,skin=0xa2694e;
 const cutis=mat(0xffffff,.005,.64,{vertexColors:true});
 if(!lite){
   const scatter=random(44227);
   const tex=texture(96,96,(ctx,w,h)=>{
     const buf=ctx.createImageData(w,h);
     for(let i=0;i<buf.data.length;i+=4){
       const n=240+13*(scatter()+scatter()-1);
       buf.data[i]=n+5;buf.data[i+1]=n;buf.data[i+2]=n-2;buf.data[i+3]=255;
     }
     ctx.putImageData(buf,0,0);
   });
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3.1,2.1);
   cutis.map=tex;cutis.bumpMap=tex;cutis.bumpScale=.00008;
 }
 function joint(parent,x=0,y=0,z=0){
   const o=group(parent,x,y,z);o.userData.dynamic=true;return o;
 }
 function piece(parent,g,color,x=0,y=0,z=0){
   const rgb=new T.Color(color),n=g.attributes.position.count;
   const cols=new T.BufferAttribute(new Float32Array(n*3),3);
   for(let i=0;i<n;i++)cols.setXYZ(i,rgb.r,rgb.g,rgb.b);
   g.setAttribute('color',cols);
   return mesh(parent,g,color===hand||color===skin||color===0xd8957d||color===0xae7358?cutis:cloth,x,y,z);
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
   g.computeVertexNormals();
   const out=piece(o,g,c);
   if(!lite&&(c===navy||c===blue||c===dark)){
     const rgb=g.attributes.color,uv=g.attributes.uv;
     for(let i=0;i<rgb.count;i++){
       const a=uv.getX(i),v=uv.getY(i);
       const y=p.getY(i),f=rows[0][0]>1?.001:1;
       const seam=Math.sin(a*38+3.1*v+.38*Math.cos(8*a));
       const light=.978+.058*seam-.054*Math.cos(8*pi*v+9*a);
       rgb.setXYZ(i,rgb.getX(i)*light,rgb.getY(i)*light,rgb.getZ(i)*light);
       uv.setY(i,y*6.86*f);
     }
   }
   return out;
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
 // Полы утеплённой куртки собираются поперёк живота, у плеч толще.
 form(chest,navy,[
   [.525,.077,.085,.047],[.505,.139,.118,.043],[.484,.202,.123,.039],
   [.436,.225,.132,.034],[.385,.219,.146,.039],[.327,.203,.151,.031],
   [.264,.202,.138,.027],[.249,.201,.137,.025],[.22,.202,.142,.017],[.215,.191,.136,.013],[.203,.204,.149,.011],[.19,.205,.135,.009],
   [.157,.201,.145,-.004],[.091,.204,.149],[.032,.211,.144],[-.046,.201,.148],[-.07,0,0]
 ],lite?11:24,.83);
 for(const d of sides){
   bead(chest,dark,d*.107,-.008,.19,.102,.056,.222,10);
   const patch=group(chest,d*.107,.353,.177);
   patch.rotation.y=.27*d;
   form(patch,blue,[[.017,0,0],[.016,.065,.01],[-.054,.067,.009],[-.073,.063,.01],[-.085,.024,.009],[-.086,0,0]],lite?9:16,.42);
   form(patch,dark,[[.038,.07,.009,.009],[.012,.07,.01,.014],[.002,.063,.011,.014],[-.005,.014,.01,.015],[-.006,0,0,.014]],lite?8:16,.45);
   fac(patch,teal,0,.031,.019,.136,.004,.002);
   if(!lite){
     fac(patch,navy,0,-.037,.01,.026,.076,.005);
     coin(patch,black,0,.008,.024,.0067,.004,12).rotation.x=pi/2;
     coin(patch,stone,0,.008,.026,.0047,.002,12).rotation.x=pi/2;
     thread(patch,navy,[[-.058,-.009,.008],[-.057,-.063,.008],[0,-.08,.009],[.057,-.063,.008],[.058,-.009,.008]],.00135,8);
     for(const u of sides)for(let i=0;i<6;i++)fac(patch,0x80949e,u*(.004+i*.01),.003+i*.0016,.024-.001*i,.004,.0011,.0013);
     const ep=group(chest,d*.16,.502,.041);ep.rotation.z=-.233*d;
     fac(ep,dark,0,0,0,.119,.021,.093);
     fac(ep,blue,0,.011,0,.108,.004,.076);
     fac(ep,teal,d*.023,.014,0,.004,.003,.077);
     for(const side of sides){
       thread(ep,black,[[-.052,.007,.044*side],[0,.011,.044*side],[.052,.007,.044*side]],.0027,6);
       for(let j=0;j<7;j++)fac(ep,0x8c979d,.044-.014*j,.014,.034*side,.007,.0008,.001);
     }
     coin(ep,black,-d*.035,.015,0,.01,.004,12);
     coin(ep,stone,-d*.035,.018,0,.0078,.004,12);
     fac(ep,blue,-d*.035,.02,0,.008,.001,.0017);
     if(d>0){
       for(let i=0;i<2;i++){
         const pen=group(patch,.03+.013*i,-.041,.014);
         coin(pen,i===0?navy:0x38619c,0,0,0,.0055,.067,7);
         coin(pen,stone,0,.031,0,.0059,.011,7);
         fac(pen,stone,0,.015,.006,.003,.022,.002);
       }
     }
   }
 }
 thread(chest,dark,[[0,.013,.149],[0,.184,.146],[0,.285,.178],[0,.367,.194],[0,.449,.163],[0,.503,.154]],.009,20);
 if(!lite){
   fac(chest,stone,.003,.411,.184,.01,.032,.006).rotation.x=-.3;
   thread(chest,stone,[[0,.013,.158],[0,.184,.155],[0,.285,.187],[0,.367,.203],[0,.44,.173]],.0014,18);
 }
 // Рельеф гортани и косых мышц шеи. Затемнение под челюстью и у стойки воротника.
 const neckSegments=lite?14:32;
 const neck=form(chest,skin,[
   [.715,.057,.062,.07],[.671,.059,.067,.066],[.629,.061,.064,.061],[.611,.058,.063,.059],
   [.599,.057,.062,.058],[.591,.057,.061,.057],[.585,.057,.061,.056],[.578,.057,.062,.055],
   [.57,.059,.064,.054],[.562,.062,.067,.053],[.558,.064,.068,.052],[.553,.066,.071,.051],
   [.544,.071,.076,.049],[.522,.078,.081,.045],[.489,.083,.086,.04]
 ],neckSegments).geometry;
 const tone=new T.Color(0xbf8c6c),pNeck=neck.attributes.position,neckColor=neck.attributes.color;
 for(let i=0;i<pNeck.count;i++){
   const a=pi*(2*(i%(neckSegments+1))/neckSegments-1),y=pNeck.getY(i);
   const rise=wave(.524,.649,y),chin=wave(.558,.621,y);
   const throat=Math.exp(-((y-.585)**2)/.000091-a*a/.061);
   const tendon=Math.exp(-((Math.abs(a)-(.26+1.26*rise))**2)/.059)*Math.sin(pi*rise);
   const fold=Math.exp(-((y-.557-.003*Math.cos(3*a))**2)/.000008);
   pNeck.setZ(i,pNeck.getZ(i)+.004*tendon+.006*throat-.001*fold);
   pNeck.setX(i,pNeck.getX(i)+Math.sin(a)*tendon*.003);
   const shade=.96-.5*chin-.15*(1-wave(.54,.56,y))+.072*tendon+.052*throat-.071*fold;
   neckColor.setXYZ(i,tone.r*shade,tone.g*shade,tone.b*shade);
 }
 neck.computeVertexNormals();
 form(chest,dark,[[.551,.077,.081,.05],[.547,.094,.1,.049],[.54,.097,.103,.049],[.531,.093,.106,.049],[.507,.103,.116,.043],[.49,.129,.124,.038],[.468,.131,.126,.041]],lite?12:28);
 form(chest,blue,[[.547,.0946,.1009,.049],[.542,.097,.104,.049]],lite?12:28);
 for(const d of sides){
   // Отвороты и мягкая лента по краю молнии.
   const lapel=group(chest,.062*d,.508,.144);
   lapel.rotation.set(-.34,.545*d,-.58*d);
   form(lapel,navy,[[.038,.017,.007],[.023,.043,.012],[-.012,.041,.013],[-.039,.014,.011],[-.046,0,0]],lite?8:16,.58);
   if(!lite){
     thread(lapel,blue,[[.029*d,.024,.012],[.036*d,.011,.013],[.031*d,-.017,.012],[.009*d,-.035,.011]],.00105,7);
     for(let i=0;i<10;i++){
       const u=i*.008;
       fac(chest,0x71899a,d*.007,.452-u,.165+.033*Math.sin(u*16),.005,.002,.003);
     }
   }
 }
 if(!lite){
   const tab=group(chest,0,.454,.169);
   coin(tab,stone,0,0,0,.005,.014,10).rotation.z=pi/2;
   thread(tab,dark,[[.003,.001,.005],[.009,-.016,.016],[.006,-.03,.024],[-.002,-.031,.02],[-.005,-.014,.011],[-.003,.002,.004]],.0017,10);
 }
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
 const express=portrait(k,head,'guard');
 // Форменная кепка из шести клиньев, кант, окантовка козырька и вышитый щит.
 const hat=group(head,0,109,-5);
 const dome=[[88,0,0,-12],[85,32,41,-12],[77,54,67,-11],[65,75,92,-8],[43,89,109,-3],[17,93,115],[6,92,115],[2,89,111]];
 form(hat,navy,dome,lite?16:36);
 form(hat,dark,[[14,93.4,116],[3,93,116],[-2,89,110]],lite?16:32);
 coin(hat,dark,0,88,-12,7,5);
 const brim=(x,f)=>[x*(85+8*f),11-x*x*16-14*f-3*f*f,108*Math.sqrt(1-.823*x*x)+f*(21+40*(1-x*x))];
 const n=lite?10:24;
 const visor=new T.PlaneGeometry(1,1,n,4);
 for(let j=0;j<=4;j++)for(let i=0;i<=n;i++){
   visor.attributes.position.setXYZ(i+j*(n+1),...brim(i*2/n-1,j/4));
 }
 visor.computeVertexNormals();piece(hat,visor,dark);
 const underside=visor.clone();
 for(let i=0;i<underside.index.count;i+=3){
   const v=underside.index.getX(i);underside.index.setX(i,underside.index.getX(i+1));underside.index.setX(i+1,v);
 }
 underside.computeVertexNormals();piece(hat,underside,black,0,-2.67,0);
 const arc=f=>Array.from({length:15},(_,i)=>brim(i/7-1,f));
 thread(hat,navy,arc(1),2.72,24);
 if(!lite){
   thread(hat,0x569294,arc(.958),1.25,28);
   for(const f of [.71,.81,.9])thread(hat,blue,arc(f).map(([x,y,z])=>[x,y+.44,z]),.47,23);
   for(let i=0;i<6;i++){
     const a=i*pi/3;
     const pts=angle=>dome.slice(0,6).map(([y,w,r,z=0])=>[(w+1)*Math.sin(angle),y+.31,z+(r+1)*Math.cos(angle)]);
     thread(hat,dark,pts(a),1.09,12);
     thread(hat,blue,pts(a-.022),.67,12);
     const phi=a+pi/6;
     const hole=group(hat,82*Math.sin(phi),55,101*Math.cos(phi)-5);
     hole.rotation.set(-.6,phi,0,'YXZ');
     coin(hole,blue,0,0,0,4.2,2.1,10).rotation.x=pi/2;
     coin(hole,black,0,0,1.05,2.52,1.48,10).rotation.x=pi/2;
   }
   for(const side of sides){
     thread(hat,navy,Array.from({length:5},(_,i)=>brim(side,i/4)),2.51,7);
     fac(hat,dark,side*27,6,-111,26,12,5).rotation.y=-.34*side;
   }
   fac(hat,0x56707e,0,6,-115,24,13,4);
   fac(hat,navy,0,6,-117,20,8,2);
 }
 const shield=group(hat,0,40,111);shield.rotation.x=-.232;
 form(shield,0xb88540,[[19,17,3],[16,18,4],[1,17,5],[-10,13,4],[-20,0,1]],lite?9:18,.51);
 form(shield,dark,[[16,15,2],[13,16,2],[1,15,2],[-9,10,2],[-16,0,1]],lite?8:16,.61).position.z=4.4;
 thread(shield,teal,[[-8,2,7],[-2,-4,7],[9,9,7]],2,5);
 if(!lite){
   for(const d of sides)thread(shield,0xf4c667,[[0,-19,4],[d*13,-9,4],[d*17,2,4],[d*16,18,4],[0,18,4]],.96,9);
 }

 // Пульт стоит на краю письменного стола за папками.
 const desk=group(root,-.783,1.289,-.603);
 // Выдвижная полка под правой рукой и небольшой трекбол. Вторая кисть лежит
 // на папке и приподнимается перед движением к кнопке.
 fac(root,0x765034,-1.247,1.264,-.777,.934,.052,.245);
 fac(root,dark,-1.416,1.293,-.752,.181,.009,.221);
 const mouse=group(root,-1.424,1.304,-.735);
 mouse.rotation.y=-.277;
 form(mouse,black,[[.009,.05,.077],[.004,.052,.078],[-.006,.049,.075],[-.007,0,0]],lite?10:22,.84);
 form(mouse,blue,[[.040,0,0,-.013],[.037,.024,.044,-.013],[.028,.039,.065,-.006],[.019,.046,.073],[.008,.05,.076]],lite?10:24,.89);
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
   // У запястья сначала виден пояс манжеты, затем сухожилия и пястные кости.
   const heel=form(palm,hand,[
     [.10,0,0],[.096,.028,.012,.001],[.089,.042,.016,.001],[.073,.045,.019],
     [.06,.045,.021,.001],[.042,.042,.023,.003],[.022,.035,.021,.002],
     [.005,.033,.021],[-.016,.031,.023],[-.048,.035,.027],[-.053,0,0]
   ],lite?10:20,.76);
   heel.rotation.x=pi*.5;
   form(forearm,black,[[-.267,.046,.048],[-.284,.041,.039],[-.285,.035,.031]],lite?9:16);
   if(!lite){
     const underside=heel.geometry.attributes.color;
     for(let q=0;q<underside.count;q++){
       const i=q%21,j=Math.floor(q/21),h=1-.075*Math.cos(i*pi/10)-.071*Math.sin(j*pi/5);
       underside.setXYZ(q,underside.getX(q)*h,underside.getY(q)*h*.96,underside.getZ(q)*h);
     }
     // Плавные поперечные складки при раскрытой ладони.
     thread(palm,0xae7358,[[-s*.03,-.014,.078],[0,-.018,.076],[s*.017,-.018,.071],[s*.035,-.013,.064]],.00039,12);
     thread(palm,0xae7358,[[-s*.035,-.014,.065],[-s*.019,-.02,.054],[-s*.011,-.023,.033],[-s*.016,-.02,.017]],.00051,12);
     thread(palm,0xae7358,[[-s*.019,-.02,.054],[0,-.023,.052],[s*.016,-.022,.046],[s*.031,-.017,.041]],.00043,11);
     for(const side of sides){
       thread(upper,blue,[[side*.036,.046,.023],[side*.068,.007,.036],[side*.074,-.048,.039],[side*.074,-.092,.027]],.00145,10);
       thread(forearm,blue,[[side*.06,-.053,.037],[side*.058,-.109,.021],[side*.059,-.15,.016],[side*.05,-.216,.017]],.0011,9);
     }
     for(let j=0;j<4;j++){
       const x=s*(-.0294+.0196*j);
       bead(palm,hand,x,.007,.077,.011,.011,.023,8);
       thread(palm,hand,[[x*.44,.015,.014],[x*.75,.015,.052],[x,.014,.075]],.00111,7);
     }
     for(let j=0;j<5;j++){
       const a=.43*j;
       fac(forearm,blue,Math.sin(a)*.044,-.273,Math.cos(a)*.044,.0018,.011,.0022);
     }
   }
   if(s>0){
     coin(forearm,black,0,-.26,0,.056,.025,16);
     if(!lite){
       coin(forearm,stone,0,-.26,-.054,.022,.009,14).rotation.x=.5*pi;
       coin(forearm,dark,0,-.26,-.06,.02,.004,14).rotation.x=.5*pi;
       fac(forearm,teal,0,-.255,-.063,.002,.013,.001);
       fac(forearm,stone,-.006,-.26,-.063,.011,.002,.001);
     }
   }
   // Фаланги собраны одной сеткой на кисть. Три позы рассчитываются один
   // раз при сборке, при движении на GPU меняются лишь веса сгиба.
   const thumb=joint(palm,-s*.029,-.002,.036);
   thumb.rotation.order='YXZ';
   form(thumb,hand,[
     [.085,0,0,.009,s*.023],[.082,.0075,.007,.009,s*.022],[.076,.0105,.0105,.009,s*.019],
     [.065,.0111,.0113,.008,s*.014],[.056,.0118,.0119,.008,s*.01],[.053,.0128,.012,.008,s*.0085],
     [.049,.0125,.0118,.008,s*.007],[.041,.014,.013,.008,s*.004],[.032,.016,.015,.007,s*.002],
     [.021,.019,.018,.007],[.009,.021,.019,.006],[-.008,.016,.015,.006],[-.021,0,0,.005]
   ],lite?7:13).rotation.x=.5*pi;
   if(!lite)bead(thumb,0xd8957d,s*.017,.002,.07,.007,.0022,.008,10).rotation.y=s*.44;
   const S=lite?7:12,R=lite?9:19;
   function digitsPose(mode){
     const P=[],C=[],uv=[],faces=[],pale=new T.Color(),add=(x,y,z,colour,lum=1)=>{
       P.push(x,y,z);uv.push(x*7,z*9);pale.set(colour);C.push(pale.r*lum,pale.g*lum,pale.b*lum);
     };
     for(let j=0;j<4;j++){
       const len=[.079,.086,.079,.063][j],width=[.0107,.011,.0101,.009][j];
       const reach=.09-[.001,.001,.005,.012][j],x=s*(-.0285+.019*j);
       const turn=s*(j-1.42)*(mode===2?.091:s<0?.127:.069);
       const aa=Math.cos(turn),ab=Math.sin(turn);
       // Задаём суставы отдельно для руки на мыши, нажатия и приветствия.
       let bend;
       if(s<0){
         bend=j<2?[-.046,.345,.729]:[.157,.648,1.129];
         if(j===0&&mode===1)bend=[.029,.401,.765];
       }else if(mode===2)bend=[-.01,.058,.129];
       else if(mode===1)bend=j===0?[.202,.617,.794]:[-.33+j*.06,.865+j*.06,1.654+j*.12];
       else bend=[.054+j*.05,.29+j*.063,.55+j*.082];
       const ramps=(f,a)=>smooth((f-a+.081)/.162);
       const angle=f=>bend[0]+ramps(f,.461)*(bend[1]-bend[0])+ramps(f,.753)*(bend[2]-bend[1]);
       let z=reach-.019,y=.001;
       const start=P.length/3,rows=[];
       for(let row=0;row<=R;row++){
         const f=row===0?-.019/len:row===1?-.06:1-(1-(row-1)/(R-1))**1.25;
         const a=angle(f);
         if(row>0){
           const old=rows[row-1],sweep=(a+old.a)*.5;
           z+=(f-old.f)*len*Math.cos(sweep);y-=(f-old.f)*len*Math.sin(sweep);
         }
         const taper=Math.sqrt(Math.max(.003,1-Math.max(0,(f-.874)/.126)**2));
         const joint=Math.exp(-((f-.461)**2)*537)+Math.exp(-((f-.753)**2)*873);
         const radius=width*taper*(1.038-.227*f+.11*joint);
         rows.push({f,z,y,a,radius});
         for(let l=0;l<S;l++){
           const az=2*pi*l/S,sn=Math.sin(az),cs=Math.cos(az);
           const dx=sn*radius,dy=cs*radius;
           const dz=(z-reach)+dy*Math.sin(a);
           const lum=.928+.066*cs-.163*joint-.027*(row===0);
           add(x+aa*dx+ab*dz,y+dy*Math.cos(a),reach-ab*dx+aa*dz,f>.768?0xc27b5e:hand,lum);
           if(row<R){
             const i=start+row*S+l,b=start+row*S+(l+1)%S;
             faces.push(i,i+S,b,b,i+S,b+S);
           }
         }
       }
       if(!lite){
         // Ногтевая пластина следует поверхности пальца и сужается у кутикулы.
         const base=P.length/3;
         for(let q=0;q<=5;q++){
           for(let l=0;l<=6;l++){
             const u=l/3-1,k=q/5;
             const f=.796+.163*k+.029*u*u*(1-2*k);
             let i=1;while(rows[i].f<f)i++;
             const m=rows[i-1],n=rows[i],v=(f-m.f)/(n.f-m.f),lerp=key=>m[key]+(n[key]-m[key])*v;
             const r=lerp('radius'),a=lerp('a'),dx=.66*r*u;
             const dy=Math.sqrt(r*r-dx*dx)+.00059-.00041*u*u;
             const dz=lerp('z')-reach+dy*Math.sin(a);
             add(x+aa*dx+ab*dz,lerp('y')+dy*Math.cos(a),reach-ab*dx+aa*dz,q===5?0xe1b496:q===0?0xc17e5d:0xdf9a81);
             if(q<5&&l<6){
               const b=base+q*7+l;
               faces.push(b,b+7,b+1,b+1,b+7,b+8);
             }
           }
         }
       }
     }
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(P,3));
     g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals();
     return g;
   }
   const fingers=digitsPose(0),poses=s>0?[digitsPose(1),digitsPose(2)]:[digitsPose(1)];
   for(const a of ['position','normal'])fingers.morphAttributes[a]=poses.map(g=>g.attributes[a]);
   const grip=mesh(palm,fingers,cutis);grip.userData.dynamic=true;
   // Опорная точка указательного пальца в полностью согнутом положении.
   const offset=V(),rotation=new T.Quaternion().setFromEuler(new T.Euler(.426,0,.085,'YXZ'));
   if(s>0){
     let low=Infinity;
     for(let i=0;i<S*(R+1);i++){
       const q=scratch.fromBufferAttribute(poses[0].attributes.position,i).applyQuaternion(rotation);
       if(q.y<low){low=q.y;offset.copy(q);}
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

   return (press,cta,salute,t)=>{
     sh.set(s*.199,.447,.027).applyMatrix4(chest.matrix);
     if(s>0){
       // В момент подтверждения кончик указательного пальца касается клавиши.
       palm.rotation.set(.066+press*.36-salute*1.53,.125*(1-press)+salute*1.51,-.08*(1-press)+press*.085-salute*.16,'YXZ');
       thumb.rotation.set(.221+.128*press,-.69-.253*salute,-.35,'YXZ');
       grip.morphTargetInfluences[0]=press;
       grip.morphTargetInfluences[1]=salute;
       const contact=offset;
       wrist.set(-.971+.016*cta,1.467+.011*cta,-.796);
       const y=1.495-.0315*wave(9.97,10.169,t)-.011*wave(10.169,10.3,t)+.011*wave(10.43,10.523,t)+.0315*wave(10.523,10.65,t);
       wrist.x+=(-.783-contact.x-wrist.x)*press;
       wrist.y+=(y-contact.y-wrist.y)*press+.054*Math.sin(pi*press);
       wrist.z+=(-.603-contact.z-wrist.z)*press;
       wrist.x+=(-.668-wrist.x)*salute;
       wrist.y+=(1.841+.017*Math.sin(t*5.5)-wrist.y)*salute;
       wrist.z+=(-1.352-.033*Math.sin(t*4.2)-wrist.z)*salute;
     }else{
       const click=wave(.39,.485,t)-wave(.535,.65,t)+wave(15.85,15.954,t)-wave(16.003,16.164,t);
       thumb.rotation.set(.406,.794,.292,'YXZ');
       grip.morphTargetInfluences[0]=.83*click;
       palm.rotation.set(.162+.007*Math.sin(4.44*t),-.277,.046,'YXZ');
       wrist.set(-1.412+.003*cta,1.372+.0007*Math.sin(5.3*t),-.837);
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
 const expression={};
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
   const breath=Math.sin(1.51*t+.28+.16*Math.sin(.63*t))+.15*Math.sin(3.04*t+.51);
   const settle=.19*at(8.27,8.78)-.19*at(8.78,9.53);
   chest.position.x=-1.1-.011*staff+.014*car+.011*button;
   chest.position.z=-1.149+.019*check+.018*button-.024*salute+.002*breath;
   chest.position.y=1.24+.0027*breath;
   chest.scale.y=1+.0035*breath;
   chest.rotation.set(.039+.013*Math.sin(1.21*t)+.042*check+.054*button,bodyYaw,.023*staff-.029*car,'YXZ');
   chest.updateMatrix();
   const heading=-.674-.354*staff-.144*check+1.79*car+.537*approach-.8*button;
   head.rotation.set(.219-.18*staff+.24*check+.187*nod-.128*car+.303*button+.018*Math.sin(t*2.7),
     heading+.19*settle-bodyYaw+.021*Math.sin(t*2.11),-.019+.043*staff-.046*car+.01*Math.sin(1.46*t),'YXZ');
   let blink=0;
   for(const a of blinks)blink+=hold(a-.076,a,a+.01,a+.153);
   // Взгляд опережает поворот головы. При переводе внимания сначала
   // двигаются глаза, затем поворачивается шея и чуть позже плечи.
   const glance=hold(.81,1.05,1.32,2.41),track=hold(6.41,6.73,7.13,8.52);
   const buttonGaze=hold(9.26,9.51,10.48,10.76),ack=hold(4.96,5.64,6.18,7.3);
   expression.blink=blink;
   expression.lookX=-.17-.43*glance-.22*staff+.79*track+.31*car-.49*buttonGaze-.45*hold(15.23,15.66,16.15,17.29)+.046*Math.sin(2.07*t);
   expression.lookY=-.24+.32*staff-.47*check+.24*nod+.17*car-.72*buttonGaze+.036*Math.cos(t*2.7);
   expression.smile=.065+.47*ack+.38*hold(11.25,11.93,12.5,13.18);
   expression.brow=.31*glance-.29*check+.35*ack+.24*track-.35*buttonGaze+.27*salute;
   express(t,expression);
   key.position.y=.164-.011*hold(10.169,10.3,10.43,10.523);
   left(press,car,salute,t);right(press,car,salute,t);
 };
}
