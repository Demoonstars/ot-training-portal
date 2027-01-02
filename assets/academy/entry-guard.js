import {observer} from './entry-attention.js?v=1';
import {portrait} from './entry-portrait.js?v=6';
import {random,texture} from './volume-kit.js?v=3';

// Смена на проходной. Координаты головы в миллиметрах, остальные размеры в метрах.
// Мягкие детали одного сустава используют общий материал и объединяются через batch.
export function guard(k){
 const {root,group,mesh,T,mat,lite,winter}=k;
 const pi=Math.PI,sides=[-1,1];
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const wave=(a,b,t)=>smooth((t-a)/(b-a));
 // Периоды малых движений замыкаются вместе с 18-секундной сценой.
 const beat=(t,cycles,phase=0)=>Math.sin(t*cycles*pi/9+phase);
 const cloth=mat(0xffffff,.017,.74,{vertexColors:true});
 if(!lite){
   const grain=random(347);
   // Шахматное переплетение нитей и армирующая сетка в одной текстуре.
   const fabric=texture(256,256,(c,w,h)=>{
     const image=c.createImageData(w,h),p=image.data;
     for(let j=0;j<h;j++)for(let i=0;i<w;i++){
       const q=(i+j*w)*4,x=i%32,y=j%32;
       const twill=Math.sin((i+2*j)*pi/4),warp=Math.cos((i-j)*pi/2);
       const line=(x===0||y===0)?-21:(x===1||y===1)?11:0;
       const nap=grain()<(winter?.026:.012)?32:0;
       const v=230+line+14*twill+9*warp+nap+31*(grain()-.5);
       p[q]=v-2;p[q+1]=v;p[q+2]=v+2;p[q+3]=255;
     }
     c.putImageData(image,0,0);
   });
   fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(3.45,1.7);
   cloth.map=fabric;cloth.bumpMap=fabric;cloth.bumpScale=.00041;
 }
 const navy=winter?0x233d55:0x355774,blue=winter?0x35546a:0x597c92;
 const dark=0x142536,black=0x101a24,teal=0x5bbbad,stone=0xb9c6c8;
 const hand=lite?0xb07c6d:0xb9806a,skin=0xa2694e;
 const cutis=mat(0xffffff,.005,.64,{vertexColors:true});
 if(!lite){
   const scatter=random(44227);
   const tex=texture(320,320,(ctx,w,h)=>{
     const buf=ctx.createImageData(w,h);
     for(let i=0;i<buf.data.length;i+=4){
       const x=i/4%w,y=Math.floor(i/(4*w));
       const tone=2.3*Math.sin(.356*x+.18*y)+1.78*Math.cos(.215*y-.127*x);
       const n=239+17*(scatter()+scatter()-1)-(scatter()<.019?33:0);
       buf.data[i]=n+6+tone;buf.data[i+1]=n-tone*.32;buf.data[i+2]=n-2-tone*.58;buf.data[i+3]=255;
     }
     ctx.putImageData(buf,0,0);
     // Ладонь занимает отдельный участок той же карты. Складки строятся
     // в миллиметрах в локальных координатах кисти и отражаются на другой руке.
     const crease=(pts,thickness,opacity)=>{
       for(const d of [1,0]){
         ctx.beginPath();ctx.lineCap='round';ctx.lineWidth=thickness;
         ctx.strokeStyle=d?'#fff':'#803b28';ctx.globalAlpha=opacity*(d?1.5:1);
         ctx.moveTo(pts[0],pts[1]+d);
         ctx.bezierCurveTo(pts[2],pts[3]+d,pts[4],pts[5]+d,pts[6],pts[7]+d);ctx.stroke();
       }
     };
     ctx.save();ctx.translate(w*.5,h*.229);ctx.scale(w*.009,h*.00432);
     for(const line of [
       [-32,55,-11,52,1,39,-6,9],[-30,54,-7,44,8,51,24,36],
       [31,57,9,65,1,53,-15,56],[-24,58,-16,57,-5,50,-7,29],
       [-23,3,-4,7,10,5,21,3],[-19,7,-4,10,1,7,15,7],
       [30,51,23,58,14,57,8,57],[-2,21,4,36,3,44,7,51]
     ])crease(line,.83,.145);
     for(let i=0;i<97;i++){
       const x=48*scatter()-24,y=45*scatter()+9,dx=13*scatter()-6,dy=12*scatter()-6;
       crease([x,y,x+.22*dx,y+.43*dy,x+.68*dx,y+.72*dy,x+dx,y+dy],.38,.096);
     }
     ctx.restore();
   });
   tex.wrapS=tex.wrapT=T.RepeatWrapping;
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
   const bare=color===hand||color===skin||color===0xd8957d;
   if(!lite&&bare){
     const u=g.attributes.uv;
     for(let j=0;j<u.count;j++)u.setY(j,.034+.34*u.getY(j));
   }
   return mesh(parent,g,bare?cutis:cloth,x,y,z);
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
 // Сшиваем освещение на границе развёртки, оставляя UV по обе стороны шва.
 function smoothSeam(g){
   g.computeVertexNormals();
   const stride=g.parameters.widthSegments+1,normals=g.attributes.normal;
   const dir=new T.Vector3(),end=new T.Vector3();
   for(let i=0;i<normals.count;i+=stride){
     const last=i+stride-1;
     dir.fromBufferAttribute(normals,i).add(end.fromBufferAttribute(normals,last)).normalize();
     normals.setXYZ(i,dir.x,dir.y,dir.z);normals.setXYZ(last,dir.x,dir.y,dir.z);
   }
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
   smoothSeam(g);
   const out=piece(o,g,c);
   if(c===navy||c===blue||c===dark){
     const rgb=g.attributes.color,uv=g.attributes.uv;
     for(let i=0;i<rgb.count;i++){
       const a=uv.getX(i),v=uv.getY(i);
       const y=p.getY(i),f=rows[0][0]>1?.001:1;
       const seam=Math.sin(a*38+3.1*v+.38*Math.cos(8*a));
       const ripple=Math.cos(8*pi*v+9*a);
       const light=.978+.069*seam-.061*ripple;
       rgb.setXYZ(i,rgb.getX(i)*light,rgb.getY(i)*light,rgb.getZ(i)*light);
       uv.setY(i,y*6.86*f);
     }
   }
   return out;
 }
 const seat=joint(root,-1.099,1.001,-1.15);
 bead(seat,0x44332f,0,-.035,0,.298,.065,.291,22);
 const back=group(seat,0,.251,-.217);back.rotation.x=-.092;
 bead(back,0x473431,0,0,0,.288,.329,.084,22);
 bead(back,0x61473e,0,.136,.036,.256,.192,.081,20);
 if(!lite)for(const d of sides){
   bead(back,0x342824,d*.232,.021,.01,.066,.274,.097,10);
   thread(back,0x94684c,[[d*.207,-.21,.074],[d*.238,.01,.1],[d*.198,.22,.077]],.002);
 }
 // Таз остаётся на подушке при поворотах плечевого пояса.
 form(seat,dark,[
   [.144,0,0,.026],[.125,.169,.145,.024],[.096,.196,.168,.026],
   [.062,.185,.157,.034],[.018,.146,.114,.019],[.012,0,0]
 ],lite?11:22,.79);
 // Раздельный перекат стоп вокруг подушечек плюсны. Для опорной ноги
 // подошва прилегает к подножке. Колено следует за бедром, а не за носком.
 function leg(d){
   const thigh=joint(root),shin=joint(root),shoe=joint(root);
   const upper=new T.Vector3(0,1,0),ax=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3(),hip=new T.Vector3();
   const span=(part,start,end,len)=>{
     ax.subVectors(end,start);part.position.copy(start);
     part.scale.y=ax.length()/len;part.quaternion.setFromUnitVectors(upper,ax.normalize());
   };
   const n=lite?10:21;
   form(thigh,dark,[
     [.387,.052,.054],[.348,.109,.081],[.236,.106,.091],[.134,.09,.078],[.09,.092,.084],
     [.065,.087,.078],[.014,.089,.092],[-.018,.084,.085],[-.065,.069,.061],[-.088,.034,.032],[-.094,0,0]
   ],n,.86);
   form(shin,navy,[
     [.401,0,0],[.389,.046,.054],[.369,.076,.083],[.341,.082,.09],[.309,.078,.085],
     [.287,.079,.081],[.266,.072,.077],[.245,.078,.084,-.006],[.215,.075,.082,-.009],
     [.112,.062,.07,-.006],[.094,.068,.071],[.082,.064,.064],[.061,.069,.071],[.034,.061,.061]
   ],n,.84);
   form(shoe,black,[[.045,.045,.045,0],[.042,.065,.067],[.04,.063,.071],[-.056,.065,.073],[-.113,.065,.076]],n,.76);
   form(shoe,0x243341,[[.008,.051,.056,.01],[-.027,.058,.081,.017],[-.034,.062,.095,.032],
     [-.052,.065,.126,.06],[-.069,.067,.137,.063],[-.094,.069,.137,.063]],n,.66);
   form(shoe,black,[[-.092,.069,.139,.063],[-.097,.071,.139,.063],[-.115,.071,.139,.063],
     [-.118,.07,.138,.063],[-.118,0,0,.063]],n,.6);
   if(!lite){
     form(shoe,0x5e5853,[[-.098,.0718,.140,.063],[-.101,.0718,.140,.063]],26,.6);
     for(let j=0;j<5;j++){
       const z=.036+j*.016,y=.013-.011*j;
       thread(shoe,0x3f454b,[[-.043,y-.01,z],[0,y,z+.004],[.043,y-.01,z]],.0024,6);
     }
     for(const side of sides){
       thread(shin,blue,[[side*.069,.067,0],[side*.063,.116,0],[side*.075,.21,-.009],
         [side*.075,.285,-.002],[side*.082,.34,0]],.0015);
     }
   }
   const toe= new T.Vector3(.129*d-1.099,.558,-.595+(d>0?.012:-.018));
   return (shift,load,lean)=>{
     // Стопа вращается вокруг неподвижной точки на рифлёной опоре.
     const swivel=d*.087+shift*.056;
     shoe.rotation.set(load*.103,swivel,0,'YXZ');
     ankle.set(0,.118,-.184).applyQuaternion(shoe.quaternion).add(toe);
     shoe.position.copy(ankle);
     hip.set(.105*d,.086,.013).applyQuaternion(seat.quaternion).add(seat.position);
     knee.set(-1.099+d*.139+.043*shift+.01*lean*d,1.036+.57*(ankle.y-.676)-.007*lean,
       -.795-.023*d*shift+.006*lean);
     span(thigh,knee,hip,.36);span(shin,ankle,knee,.36);
   };
 }
 const legs=sides.map(leg);
 const chest=joint(root,-1.1,1.110,-1.149);
 // Полы утеплённой куртки собираются поперёк живота, у плеч толще.
 const tunic=form(chest,navy,[
   [.525,.077,.085,.047],[.505,.139,.118,.043],[.484,.202,.123,.039],
   [.46,.218,.127,.036],[.436,.225,.132,.034],[.413,.223,.139,.036],[.385,.219,.146,.039],
   [.366,.214,.149,.036],[.344,.209,.15,.033],[.327,.203,.151,.031],[.303,.2,.146,.03],
   [.282,.201,.141,.029],
   [.264,.202,.138,.027],[.249,.201,.137,.025],[.22,.202,.142,.017],[.215,.191,.136,.013],[.203,.204,.149,.011],[.19,.205,.135,.009],
   [.157,.201,.145,-.004],[.091,.204,.149],[.032,.211,.144],[-.046,.201,.148],[-.07,0,0]
 ],lite?14:32,.83).geometry;
 // Диагональные заломы между лопаткой и проймой. Лёгкая тень от
 // спинки кресла и у шеи остаётся на ткани и при отключённых тенях.
 {
   const {position:p,color:c}=tunic.attributes;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=Math.abs(x);
     const back=wave(.049,-.051,z),armpit=wave(.128,.206,w)*wave(.46,.382,y)*wave(.219,.314,y);
     const shoulder=back*wave(.524,.458,y)*wave(.213,.346,y);
     const flute=Math.sin(71*y+16*x+24*w+1.2*Math.cos(21*x))+.42*Math.sin(144*y-23*w);
     const ripple=shoulder*flute+.65*armpit*Math.cos(101*y+.46*Math.sin(w*88));
     const rim=back*Math.exp(-((y-.417-.71*w*w)**2)/.000052);
     const occlusion=.22*back*wave(.38,.244,y)+.36*armpit+.23*wave(.142,.073,w)*wave(.457,.508,y);
     p.setZ(i,z-.0051*ripple+.002*rim);
     const ao=1+.104*ripple-.25*rim-occlusion;
     c.setXYZ(i,c.getX(i)*ao,c.getY(i)*ao,c.getZ(i)*ao);
   }
   smoothSeam(tunic);
 }
 // Мягкая кокетка опирается на плечевой скат. Наружный край поднимается
 // вместе с плечом, внутренний остаётся прихвачен у воротника.
 const yokes={};
 function shoulder(d){
   const ep=lite?group(chest,d*.104,.515,.044):joint(chest,d*.104,.515,.044);
   yokes[d]=ep;
   ep.rotation.z=d*(lite?.056:-.074);
   const cushion=group(ep,d*.053,-.007,0);
   form(cushion,navy,[
     [.015,.027,.042],[.011,.052,.059],[.001,.069,.074],[-.016,.082,.086],
     [-.03,.089,.092],[-.059,.093,.092],[-.082,.071,.061],[-.11,0,0]
   ],lite?10:24,.85);
   const curve=(u,v)=>.011+.004*Math.sin(pi*u)-.007*v*v-.008*u**4;
   // Полукруглый кончик планки, подогнутый кант и утопленная латунная кнопка.
   const point=(u,v,dy=0)=>[
     d*(.004+.103*u+.009*(1-u)**5*v*v-.005*u**5*v**4),
     curve(u,v)+dy,.037*v*(.9+.1*u)
   ];
   const nx=lite?6:14,nz=lite?4:10;
   const fabric=new T.PlaneGeometry(1,1,nx,nz);
   piece(ep,fabric,blue);
   const {position,color,uv}=fabric.attributes;
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
     const ix=j*(nx+1)+i,u=d>0?i/nx:1-i/nx,v=2*j/nz-1;
     const rim=j===0||j===nz||i===0||i===nx;
     const shade=rim?.54:1+.105*Math.cos(21*u+v)-.24*(1-u)**3;
     position.setXYZ(ix,...point(u,v,rim?-.002:0));
     color.setXYZ(ix,color.getX(ix)*shade,color.getY(ix)*shade,color.getZ(ix)*shade);
     uv.setXY(ix,u*.24,v*.16);
   }
   fabric.computeVertexNormals();
   const stud=group(ep,...point(.16,0,.001));
   coin(stud,dark,0,0,0,.0095,.003,lite?9:24);
   coin(stud,stone,0,.0018,0,.0073,.002,lite?8:24);
   if(lite)return;
   coin(stud,blue,0,.0029,0,.0055,.0004,20);
   coin(stud,0xc1b599,0,.0034,0,.0044,.0014,20);
   for(const v of sides){
     const ribbon=Array.from({length:10},(_,i)=>point(i/9,v,-.0025));
     thread(ep,dark,ribbon,.0028,13);
     for(let i=0;i<10;i++){
       const u=i*.094+.034;
       thread(ep,0x8293a8,[point(u,v*.835,.00027),point(u+.043,v*.835,.00027)],.00044,1);
     }
     thread(ep,0x58999a,[point(.72+v*.013,-.97,.00016),point(.72+v*.013,0,.00016),point(.72+v*.013,.97,.00016)],.00125,12);
   }
   for(const u of [0,1])thread(ep,dark,Array.from({length:9},(_,i)=>point(u,i*.25-1,-.002)),.0024,14);
 }
 for(const d of sides){
   shoulder(d);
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
 const neckSegments=lite?22:48;
 const throat=joint(chest,0,.549,.049);
 const neckPiece=form(throat,skin,[
   [.715,.057,.062,.07],[.671,.059,.067,.066],[.629,.061,.064,.061],[.611,.058,.063,.059],
   [.599,.057,.062,.058],[.591,.057,.061,.057],[.585,.057,.061,.056],[.578,.057,.062,.055],
   [.57,.059,.064,.054],[.562,.062,.067,.053],[.558,.064,.068,.052],[.553,.066,.071,.051],
   [.544,.071,.076,.049],[.522,.078,.081,.045],[.489,.083,.086,.04]
 ],neckSegments);
 neckPiece.position.set(0,-.549,-.049);
 const neck=neckPiece.geometry;
 const tone=new T.Color(0xb07d63),pNeck=neck.attributes.position,neckColor=neck.attributes.color;
 const neckTurn=new T.Euler(0,0,0,'YXZ');
 for(let i=0;i<pNeck.count;i++){
   const a=pi*(2*(i%(neckSegments+1))/neckSegments-1),y=pNeck.getY(i);
   const rise=wave(.524,.649,y),chin=wave(.558,.621,y);
   const throat=Math.exp(-((y-.585)**2)/.000091-a*a/.061);
   const tendon=Math.exp(-((Math.abs(a)-(.26+1.26*rise))**2)/.059)*Math.sin(pi*rise);
   const fold=Math.exp(-((y-.557-.003*Math.cos(3*a))**2)/.000008);
   pNeck.setZ(i,pNeck.getZ(i)+.004*tendon+.006*throat-.001*fold);
   pNeck.setX(i,pNeck.getX(i)+Math.sin(a)*tendon*.003);
   const wrinkle=.042*Math.sin(540*y+1.93*Math.sin(a*2)+a)+.022*Math.cos(217*y-1.42*Math.cos(3*a));
   // Поры лежат на той же карте, что у кистей, но на своём участке.
   neck.attributes.uv.setXY(i,1.86*a/pi,.038+1.39*(y-.489));
   const hairline=wave(.595,.65,y)*wave(1.09,2.52,Math.abs(a));
   const shade=.94-.48*chin-.33*(1-wave(.546,.564,y))+.11*tendon+.062*throat-.117*fold+wrinkle-.14*hairline;
   neckColor.setXYZ(i,tone.r*shade,tone.g*shade,tone.b*shade);
 }
 smoothSeam(neck);
 // Трикотажная подкладка. На морозе стойка выше, у затылка гуще,
 // край немного прогибается к молнии на груди.
 const collarN=lite?28:96;
 const insert=form(chest,winter?0x354352:0x28465b,[
   [.547,.064,.071,.051],[.557,.064,.070,.051],[.559,.068,.074,.051],
   [.557,.072,.077,.051],[.55,.077,.081,.051],[.545,.083,.086,.051]
 ],collarN).geometry;
 {
   const {position:p,color:c}=insert.attributes;
   for(let i=0;i<p.count;i++){
     const a=2*pi*(i%(collarN+1))/collarN;
     const ridge=lite?0:Math.cos(48*a);
     const f=wave(.545,.559,p.getY(i)),edge=.81+f*.23+.184*ridge;
     p.setXYZ(i,p.getX(i)*(1+.007*ridge),p.getY(i)+f*((winter?.008:.002)+.003*Math.cos(a)+.001*Math.sin(4*a)),
       p.getZ(i)+.00031*ridge*Math.cos(a));
     c.setXYZ(i,c.getX(i)*edge,c.getY(i)*edge,c.getZ(i)*edge);
   }
   smoothSeam(insert);
 }
 form(chest,dark,[[.535,.058,.068,.05],[.549,.068,.073,.05],[.551,.077,.081,.05],[.547,.094,.1,.049],[.54,.097,.103,.049],[.531,.093,.106,.049],[.507,.103,.116,.043],[.49,.129,.114,.048],[.468,.131,.105,.054]],lite?16:28);
 form(chest,blue,[[.547,.0946,.1009,.049],[.542,.0976,.104,.049]],lite?16:28);
 if(!lite){
   // Шнурок в стойке воротника и пара рядов мелкой строчки.
   const arc=(a,y,w,h)=>[w*Math.sin(a),y,.049+h*Math.cos(a)];
   const edge=Array.from({length:25},(_,i)=>arc(i*pi/12,.55,.084,.089));
   thread(chest,navy,edge,.00168,40);
   for(let j=0;j<68;j++){
     const a=j*pi/34;
     thread(chest,0x6b8999,[arc(a,.545,.0964,.1028),arc(a+.048,.545,.0964,.1028)],.00052,1);
   }
 }
 for(const d of sides){
   // Отвороты и мягкая лента по краю молнии.
   const lapel=group(chest,.062*d,.508,.144);
   lapel.rotation.set(-.34,.545*d,-.58*d);
   const lining=form(lapel,navy,[
     [.039,0,0],[.037,.018,.007],[.031,.032,.011],[.022,.042,.013],[.003,.044,.014],
     [-.012,.041,.014],[-.03,.026,.012],[-.039,.014,.009],[-.046,0,0]
   ],lite?10:24,.58).geometry;
   {
     const {position:p,color:c}=lining.attributes;
     for(let i=0;i<p.count;i++){
       const x=p.getX(i)*d,y=p.getY(i);
       const seam=Math.sin(137*y+109*x+.51*Math.sin(y*43));
       const light=.84+.26*wave(-.04,.015,y)+.084*seam;
       p.setZ(i,p.getZ(i)+.0015*seam+.044*y);
       c.setXYZ(i,c.getX(i)*light,c.getY(i)*light,c.getZ(i)*light);
     }
     smoothSeam(lining);
   }
   if(!lite){
     thread(lapel,dark,[[-.015*d,.033,.01],[-.036*d,.017,.011],[-.031*d,-.013,.012],[-.012*d,-.035,.01]],.00137,11);
     coin(lapel,black,0,.001,.012,.007,.003,12).rotation.x=.5*pi;
     coin(lapel,0x537188,0,.001,.0135,.0044,.0032,12).rotation.x=.5*pi;
     thread(lapel,blue,[[.025*d,.025,.012],[.035*d,.011,.0127],[.028*d,-.017,.0124],[.009*d,-.035,.0105]],.00114,9);
     for(let i=0;i<10;i++){
       const u=i*.008;
       fac(chest,0x71899a,d*.005,.452-u,.17+.034*Math.sin(u*15),.005,.002,.003);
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
   ctx.fillText('ОХРАНА',w*.5,h*.53,w*.876);
   ctx.strokeStyle='#8c9aad';ctx.lineWidth=1.6;ctx.setLineDash([4,3]);ctx.strokeRect(4,4,w-8,h-8);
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
   for(const i of [-1,1])for(const j of [-1,1]){
     coin(radio,0x677381,.033*i,.042*j,.033,.0022,.002,8).rotation.x=pi*.5;
   }
   for(let i=0;i<5;i++)fac(radio,dark,0,-.015-i*.003,.033,.04-i*.004,.0015,.0017);
   fac(radio,dark,-.039,.007,.013,.008,.051,.022);
   fac(radio,0x3e555f,-.044,.008,.014,.004,.03,.017);
 }
 const head=joint(chest,0,.65,.07);
 head.scale.setScalar(.001);
 const express=portrait(k,head,'guard');
 // Форменная кепка из шести клиньев, кант, окантовка козырька и вышитый щит.
 const hat=group(head,0,109,-5);
 const dome=[[88,0,0,-12],[85,32,41,-12],[77,54,67,-11],[65,75,92,-8],[43,89,109,-3],[17,93,115],[6,92,115],[2,89,111]];
 // Промежуточные профили скругляют силуэт кепки вблизи.
 const crown=lite?dome:[[88,0,0,-12],[87,19,23,-12],[85,32,41,-12],[82,44,55,-11.6],
   [77,54,67,-11],[71,66,81,-9.6],[65,75,92,-8],[56,82,101,-6],[43,89,109,-3],
   [32,91.7,113,-1],[17,93,115],[6,92,115],[2,89,111]];
 form(hat,navy,crown,lite?16:48);
 form(hat,dark,[[14,93.4,116],[11,94,116.8],[5,93.7,116.4],[2,92.6,115.5],[-2,89,110]],lite?16:48);
 // Мягкая внутренняя лента закрывает зазор между козырьком и висками.
 form(hat,black,[[6,91,114],[-1,90,112],[-4,86,109],[-5,79,98],[-1,74,90]],lite?16:40);
 coin(hat,dark,0,88,-12,7,5);
 const brim=(x,f)=>[x*(85+8*f-7*f**5),11-x*x*(16+5*f)-12*f-4*f*f,108*Math.sqrt(1-.823*x*x)+f*(21+40*(1-x*x))];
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
     const pts=angle=>crown.slice(0,-2).map(([y,w,r,z=0])=>[(w+1)*Math.sin(angle),y+.31,z+(r+1)*Math.cos(angle)]);
     thread(hat,dark,pts(a),1.1,18);
     thread(hat,blue,pts(a-.022),.66,18);
     const phi=a+pi/6;
     const hole=group(hat,82*Math.sin(phi),55,101*Math.cos(phi)-5);
     hole.rotation.set(-.6,phi,0,'YXZ');
     coin(hole,blue,0,0,0,4.2,2.1,10).rotation.x=pi/2;
     coin(hole,black,0,0,1.05,2.52,1.48,10).rotation.x=pi/2;
   }
   for(let i=0;i<50;i++){
     const a=pi*(2*i/50+.018);
     if(Math.cos(a)>.53)continue;
     const x=Math.sin(a),z=Math.cos(a);
     fac(hat,0x446178,x*94.14,10,z*117.02,6.6,.81,1.27).rotation.y=Math.atan2(117*x,94*z);
   }
   for(const side of sides){
     thread(hat,navy,Array.from({length:5},(_,i)=>brim(side,i/4)),2.51,7);
     fac(hat,dark,side*27,6,-111,26,12,5).rotation.y=-.34*side;
   }
   fac(hat,0x56707e,0,6,-115,24,13,4);
   fac(hat,navy,0,6,-117,20,8,2);
 }
 const shield=group(hat,0,40,109);shield.rotation.x=-.425;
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
 coin(desk,black,0,.154,0,.036,.007,lite?16:36);
 const key=joint(desk,0,.164,0);coin(key,teal,0,0,0,.028,.021,lite?16:36);
 if(!lite){
   coin(key,0x38766e,0,-.008,0,.0282,.004,36);
   coin(desk,0x778389,0,.156,0,.0363,.0017,36);
   for(const side of sides)for(const d of sides)fac(desk,dark,side*.061,.1547,d*.033,.004,.0005,.001).rotation.y=.52*d;
 }
 if(!lite)for(const d of sides)for(const u of sides)coin(desk,stone,.061*d,.153,.033*u,.003,.003,6);

 // Плечо и предплечье соединены аналитической цепочкой из двух звеньев.
 // Кончики пальцев, костяшки и запястье остаются в собственной системе кисти.
 const V=(...xyz)=>new T.Vector3(...xyz),scratch=V(),down=V(0,-1,0);
 function arm(s){
   const upper=joint(root),forearm=joint(root),palm=joint(root);
   // Смятый рукав. Привязка рельефа к локальным координатам не требует
   // обновлять вершины и не меняет обхват на стыках с манжетой и плечом.
   function drape(sleeve,arm){
     const g=sleeve.geometry,{position,color,uv}=g.attributes;
     for(let i=0;i<position.count;i++){
       const y=position.getY(i),phi=2*pi*uv.getX(i),u=arm?.21:.175;
       const t=y+u+.014*Math.sin(phi+s*.42)+.006*Math.sin(2*phi+1.4);
       const area=wave(.074,.006,Math.abs(y+u));
       const cord=area*(.77*Math.sin(151*t)+.23*Math.cos(262*t+phi));
       const pinch=1+.051*cord;
       position.setX(i,position.getX(i)*pinch);
       position.setZ(i,position.getZ(i)*pinch);
       const light=1+.19*cord-.071*area;
       color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light);
     }
     smoothSeam(g);
     // Рукав состоит из двух подвижных частей. Общая сфера нормалей вокруг
     // локтя сглаживает стык при поворотах, не требует пересборки в кадре.
     const n=g.attributes.normal,radial=V(),blend=V();
     for(let i=0;i<position.count;i++){
       radial.fromBufferAttribute(position,i);
       if(arm)radial.y+=.287;
       const weight=wave(.121,.065,radial.length());
       if(!weight)continue;
       blend.fromBufferAttribute(n,i).lerp(radial.normalize(),.95*weight).normalize();
       n.setXYZ(i,blend.x,blend.y,blend.z);
     }
     if(lite||arm)return;
     // На согнутом предплечье ткань собирается за локтем. Один ключ
     // изгиба передаётся на GPU, деформация не затрагивает края манжеты.
     const wrinkled=g.clone(),pos=wrinkled.attributes.position;
     for(let i=0;i<pos.count;i++){
       const y=pos.getY(i),a=2*pi*uv.getX(i);
       const band=wave(-.244,-.183,y)*wave(-.046,-.091,y);
       const trough=151*y+2.25*Math.sin(a+.74*s)+.76*Math.cos(3*a+1);
       const radial=band*(.048*Math.sin(trough)+.023*Math.cos(2*trough-1.6)+.012);
       pos.setXYZ(i,pos.getX(i)*(1+radial),y+.003*band*Math.cos(trough),pos.getZ(i)*(1+radial));
     }
     smoothSeam(wrinkled);
     g.morphAttributes.position=[pos];g.morphAttributes.normal=[wrinkled.attributes.normal];
     sleeve.updateMorphTargets();sleeve.userData.dynamic=true;
     return sleeve;
   }
   drape(form(upper,navy,[
     [.061,0,0],[.054,.029,.036],[.034,.058,.069],[.018,.072,.077],[-.008,.079,.081],[-.046,.082,.088],
     [-.101,.079,.084],[-.144,.079,.077],[-.158,.074,.073,.003],[-.172,.076,.074],[-.189,.068,.071],[-.208,.073,.074,.004],[-.228,.062,.07,.009],
     [-.251,.069,.07],[-.274,.067,.067],[-.287,.066,.066],[-.311,.062,.062],
     [-.331,.049,.049],[-.345,.031,.031],[-.351,.014,.014],[-.353,0,0]
   ],lite?9:24),true);
   form(upper,blue,[[-.067,.084,.089],[-.079,.083,.088]],lite?8:16);
   const sleeve=group(upper,.076*s,-.133,0);sleeve.rotation.y=s*pi/2;
   bead(sleeve,black,0,0,0,.048,.052,.006,10);
   bead(sleeve,0xe3b564,0,0,.002,.039,.043,.005,10);
   bead(sleeve,dark,0,0,.005,.033,.036,.004,10);
   if(!lite)thread(sleeve,teal,[[-.017,.008,.01],[-.001,-.012,.011],[.018,.017,.01]],.004,6);
   const crease=drape(form(forearm,navy,[
     [.062,0,0],[.052,.035,.035],[.033,.053,.053],[0,.063,.063],[-.024,.066,.069],[-.05,.069,.074],[-.119,.061,.064],
     [-.15,.064,.061],[-.168,.057,.055],[-.187,.058,.054],[-.214,.051,.056],
     [-.238,.057,.054],[-.251,.045,.045],[-.262,.04,.038],[-.268,0,0]
   ],lite?11:32),false);
   form(forearm,dark,[[-.24,.052,.053],[-.251,.055,.054],[-.276,.045,.044],[-.278,0,0]],lite?16:32);
   form(forearm,blue,[[-.252,.056,.055],[-.258,.054,.053]],lite?16:32);
   // У запястья сначала виден пояс манжеты, затем сухожилия и пястные кости.
   const cuff=form(forearm,black,[[-.267,.046,.048],[-.276,.046,.047],[-.282,.044,.042],
     [-.285,.041,.039],[-.286,.034,.029],[-.283,.028,.022],[-.279,0,0]],lite?16:48).geometry;
   if(!lite){
     const {position:p,color:c}=cuff.attributes;
     for(let i=0;i<p.count;i++){
       const ridge=i%49%2===0,stretch=ridge?1.014:.982;
       p.setXYZ(i,p.getX(i)*stretch,p.getY(i),p.getZ(i)*stretch);
       const shade=ridge?1.74:.76;
       c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
     }
     smoothSeam(cuff);
   }
   if(!lite){
     for(const side of sides){
       thread(upper,blue,[[side*.036,.046,.023],[side*.068,.007,.036],[side*.074,-.048,.039],[side*.074,-.092,.027]],.00145,10);
       thread(forearm,blue,[[side*.06,-.053,.037],[side*.058,-.109,.021],[side*.059,-.15,.016],[side*.05,-.216,.017]],.0011,9);
     }
     for(let j=0;j<5;j++){
       const a=.43*j;
       fac(forearm,blue,Math.sin(a)*.044,-.273,Math.cos(a)*.044,.0018,.011,.0022);
     }
   }
   if(s>0){
     coin(forearm,black,0,-.26,0,.056,.025,lite?24:40);
     const watch=group(forearm,0,-.26,-.054);watch.rotation.y=pi;
     coin(watch,stone,0,0,0,.022,.009,lite?12:32).rotation.x=.5*pi;
     coin(watch,dark,0,0,.0056,.0195,.003,lite?12:32).rotation.x=.5*pi;
     fac(watch,teal,0,.005,.008,.0018,.013,.0007).rotation.z=.21;
     fac(watch,stone,.004,0,.008,.011,.0017,.0007).rotation.z=-.43;
     if(!lite){
       for(let i=0;i<12;i++){
         const a=i*pi/6;
         fac(watch,i%3?stone:teal,.016*Math.sin(a),.016*Math.cos(a),.0077,.00116,i%3?.0021:.0037,.00073).rotation.z=-a;
       }
       coin(watch,stone,0,0,.008,.0019,.0015,12).rotation.x=.5*pi;
       coin(watch,stone,.022,0,.001,.0035,.005,12).rotation.z=.5*pi;
       for(const side of sides){
         const path=Array.from({length:27},(_,i)=>{
           const a=.43+(2*pi-.86)*i/26;
           return [.0561*Math.sin(a),.009*side,.0561*Math.cos(a)-.054];
         });
         thread(watch,0x405264,path,.00058,30);
       }
     }
   }
   // Фаланги собраны одной сеткой на кисть. Ключи жеста рассчитываются
   // при сборке. В кадре меняются только веса сгиба на GPU.
   const thumb=joint(palm,-s*.0215,-.003,.033);
   thumb.rotation.order='YXZ';
   const thumbMesh=form(thumb,hand,[
     [.085,0,0,.009,s*.023],[.084,.0043,.0045,.009,s*.0227],[.082,.0075,.007,.009,s*.022],
     [.079,.0094,.0093,.009,s*.0206],[.076,.0105,.0105,.009,s*.019],[.071,.0112,.011,.0085,s*.0167],
     [.065,.0111,.0113,.008,s*.014],[.056,.0118,.0119,.008,s*.01],[.053,.0128,.012,.008,s*.0085],
     [.049,.0125,.0118,.008,s*.007],[.041,.014,.013,.008,s*.004],[.032,.016,.015,.007,s*.002],
     [.021,.017,.016,.007],[.009,.018,.017,.006],[-.008,.013,.012,.006],[-.021,0,0,.005]
   ],lite?12:22);
   thumbMesh.rotation.x=.5*pi;
   {
     const {color,position}=thumbMesh.geometry.attributes;
     for(let i=0;i<position.count;i++){
       const z=position.getY(i);
       const joint=Math.exp(-((z-.053)**2)/.000012),base=1-wave(.014,.041,z);
       const valley=wave(.062,.066,z)*wave(.08,.075,z)*wave(.001,-.002,position.getZ(i));
       const shade=1-.175*base-.154*joint+.047*wave(.06,.081,z)-.135*valley;
       color.setXYZ(i,color.getX(i)*(shade+.076*joint),color.getY(i)*shade,color.getZ(i)*shade);
     }
     const cols=lite?5:10,rows=lite?4:8;
     const spokes=thumbMesh.geometry.parameters.widthSegments,stride=spokes+1;
     const nail=new T.PlaneGeometry(1,1,cols,rows);
     for(let v=0;v<=rows;v++)for(let u=0;u<=cols;u++){
       const q=2*u/cols-1,r=v/rows,z=.078-.016*r-.0029*q*q*(1-2*r);
       // Продольный профиль большого пальца асимметричен. По самому
       // профилю вычисляем и дугу ногтя, и продольную ось, не по эллипсу.
       const turn=Math.asin(q*.659*(1-.18*r**5-.074*(1-r)**4))/(2*pi);
       const coord=(turn>0?1-turn:-turn)*spokes,ring=Math.floor(coord),t=coord-ring;
       let row=0;
       while(position.getY(row+stride)>z)row+=stride;
       const dz=position.getY(row)-position.getY(row+stride);
       const k=(position.getY(row)-z)/dz;
       const lo=row+ring,hi=lo+stride;
       const surface=read=>k+t<=1?
         read(lo)*(1-k-t)+read(lo+1)*t+read(hi)*k:
         read(hi+1)*(k+t-1)+read(lo+1)*(1-k)+read(hi)*(1-t);
       const x=surface(i=>position.getX(i)),y=-surface(i=>position.getZ(i));
       nail.attributes.position.setXYZ((rows-v)*(cols+1)+u,x,y+(lite?.00087:.00059)-.00021*q*q,z);
     }
     nail.computeVertexNormals();piece(thumb,nail,0xd8957d);
     const nailShade=nail.attributes.color;
     for(let i=0;i<nailShade.count;i++){
       const u=i%(cols+1)/cols,v=Math.floor(i/(cols+1))/rows;
       const light=v===1?1.13:v===0?.694:.89+.117*Math.sin(pi*u)+.021*Math.sin(u*25);
       nailShade.setXYZ(i,nailShade.getX(i)*light,nailShade.getY(i)*light*1.12,nailShade.getZ(i)*light*1.18);
     }
   }
   const S=lite?12:24,R=lite?16:27;
   // В облегчённой сетке кольца располагаются на сгибах и у ногтей.
   // Такой шаг сохраняет контур суставов без дополнительной карты кожи.
   const levels=[0,.003,.154,.306,.386,.461,.52,.603,.677,.721,.753,.797,.857,.911,.957,.989,1];
   // В 12-гранном профиле смещены только углы первого кольца: края
   // соседних пальцев должны совпасть в точности по всей ширине кисти.
   const rootX=[0,.5,1,1,1,.5,0,-.5,-1,-1,-1,-.5];
   const rootY=[1,1,1,0,-1,-1,-1,-1,-1,0,1,1];
   function digitsPose(mode){
     const P=[],C=[],uv=[],faces=[],web=[],pale=new T.Color(),add=(x,y,z,colour,lum=1)=>{
       P.push(x,y,z);uv.push(.5+x*7,.096+z*1.54);pale.set(colour);C.push(pale.r*lum,pale.g*lum,pale.b*lum);
     };
     for(let j=0;j<4;j++){
       const len=[.079,.086,.079,.063][j],width=[.0107,.011,.0101,.009][j];
       const reach=.09-[.001,.001,.005,.012][j],x=s*(-.0285+.019*j);
       const turn=s*(j-1.42)*(mode===2?.142:mode===3?.106:s<0?.127:.069);
       const aa=Math.cos(turn),ab=Math.sin(turn);
       // Задаём суставы отдельно для руки на мыши, нажатия и приветствия.
       let bend;
       if(s<0){
         bend=j<2?[-.046,.345,.729]:[.157,.648,1.129];
         if(j===0&&mode===1)bend=[.029,.401,.765];
       }else if(mode===2)bend=[-.048+j*.027,.049+j*.042,.109+j*.066];
       // Между расслабленной кистью и открытой ладонью указательный уже
       // распрямляется, а безымянный и мизинец ещё слегка подогнуты.
       else if(mode===3)bend=[-.044+.14*j/3,.056+.073*j*j,.167+.097*j*j];
       else if(mode===1)bend=j===0?[.202,.617,.794]:[-.257+j*.065,.89+j*.06,1.60+j*.098];
       else bend=[.054+j*.05,.29+j*.063,.55+j*.082];
       const ramps=(f,a)=>smooth((f-a+.151)/.302);
       const angle=f=>bend[0]+ramps(f,.461)*(bend[1]-bend[0])+ramps(f,.753)*(bend[2]-bend[1]);
       let z=reach-.019,y=.001;
       const start=P.length/3,rows=[];
       for(let row=0;row<=R;row++){
         const f=row===0?-.019/len:lite?levels[row]:row===1?.003:1-(1-(row-1)/(R-1))**1.35;
         const a=angle(f);
         if(row>0){
           const old=rows[row-1],sweep=(a+old.a)*.5;
           z+=(f-old.f)*len*Math.cos(sweep);y-=(f-old.f)*len*Math.sin(sweep);
         }
         const taper=Math.sqrt(Math.max(0,1-Math.max(0,(f-.882)/.118)**2));
         const joint=Math.exp(-((f-.461)**2)*537)+Math.exp(-((f-.753)**2)*873);
         const radius=width*taper*(1.015-.209*f+.061*joint+.033*wave(.77,.85,f));
         rows.push({f,a});
         for(let l=0;l<S;l++){
           const az=2*pi*l/S,sn=Math.sin(az),cs=Math.cos(az);
           const dx=sn*radius,dy=cs*radius*(1-.071*wave(.736,.846,f)*Math.max(0,cs));
           const dz=(z-reach)+dy*Math.sin(a);
           if(!row){
             // Корни пальцев сходятся в одну сетку. Внешнее кольцо будет
             // продолжено до запястья, без вклеенных шаров над суставами.
             const side=lite?rootX[l]:Math.max(-1,Math.min(1,sn*Math.SQRT2));
             const up=lite?rootY[l]:Math.max(-1,Math.min(1,cs*Math.SQRT2));
             const rx=x+.0095*side,rxn=rx/.038,round=1-.18*rxn**4;
             const rz=.078-.19*Math.max(0,rx*s)-.0018*rxn**2;
             const ry=.001+.0147*up*round*(1-.12*side**2);
             if(Math.abs(up)>.999||Math.abs(rxn)>.999){
               const twin=web.find(r=>Math.abs(rx-r.x)<1e-6&&Math.abs(up-r.up)<1e-6);
               if(twin)twin.dup=P.length/3;
               else web.push({id:P.length/3,x:rx,up,z:rz,a:Math.atan2(rxn,up)});
             }
             add(rx,ry,rz,hand,.973-.054*side**2);
             if(up<-.1){uv[uv.length-2]=.50+s*rx*9;uv[uv.length-1]=.771-rz*4.32;}
           }else{
             const crease=Math.exp(-((f-.461)**2)*4211)+Math.exp(-((f-.753)**2)*6751);
             const root=1-wave(.002,.111,f),pad=wave(.745,.896,f);
             const lum=.984+.062*cs+.045*joint-(.115+.068*cs)*crease-.046*pad-.11*root+.021*Math.sin(az*3+f*10+j);
             const fat=1+.123*wave(.72,.88,f)*Math.max(0,-cs)-.071*joint*Math.max(0,-cs);
             add(x+aa*dx+ab*dz,y+dy*Math.cos(a)*fat,reach-ab*dx+aa*dz,hand,lum);
             C[C.length-3]*=1+.088*joint+.112*pad;
             C[C.length-2]*=1-.082*joint-.063*pad;
             C[C.length-1]*=1-.017*joint-.066*pad;
           }
           if(row<R){
             const i=start+row*S+l,b=start+row*S+(l+1)%S;
             faces.push(i,i+S,b,b,i+S,b+S);
           }
         }
       }
       // Короткие дуги на тыльной стороне повторяют форму сгибов.
       // Положение берётся с колец той же сетки для каждой позы.
       for(const frac of [.461,.753]){
         const closest=rows.reduce((best,row,i)=>Math.abs(row.f-frac)<Math.abs(rows[best].f-frac)?i:best,1);
         const base=P.length/3,span=Math.round(S/8);
         for(let l=-span;l<=span;l++){
           const p=start+closest*S+(l+S)%S;
           const h=Math.abs(l/span),a=2*pi*l/S;
           for(let side=0;side<2;side++){
             const ratio=(side?1:-1)*(.000293-.00019*h)+.00073*h+.000151*Math.sin(3*j+2*l);
             const near=p+Math.sign(ratio)*S;
             const mix=Math.abs(ratio)/(len*Math.abs(rows[closest+Math.sign(ratio)].f-rows[closest].f));
             const val=k=>P[p*3+k]*(1-mix)+P[near*3+k]*mix;
             const shift=.00011,phi=rows[closest].a;
             add(val(0)+shift*Math.sin(a),val(1)+shift*Math.cos(a)*Math.cos(phi),
               val(2)+shift*Math.cos(a)*Math.sin(phi),0xa06e60,1.029+.166*h);
           }
           if(l<span){
             const idx=base+2*(l+span);
             faces.push(idx,idx+1,idx+2,idx+2,idx+1,idx+3);
           }
         }
       }
       {
         // Ногтевая пластина следует поверхности пальца и сужается у кутикулы.
         const base=P.length/3,cols=lite?6:9,steps=lite?4:8;
         for(let q=0;q<=steps;q++){
           for(let l=0;l<=cols;l++){
             const u=2*l/cols-1,k=q/steps;
             const tip=.948-.022*u*u;
             const root=.795+.022*u*u;
             const f=lite&&q===3?.911:root+(tip-root)*k;
             let i=1;while(rows[i].f<f)i++;
             // Барицентрическая привязка к поверхности треугольника:
             // на редкой сетке край ногтя не проваливается внутрь пальца.
             const m=rows[i-1],n=rows[i],v=(f-m.f)/(n.f-m.f),a=m.a+v*(n.a-m.a);
             const az=Math.asin(.68*u*(1-.18*(1-k)**4-.115*k**5)),pos=S*(1+az/(2*pi)),ring=Math.floor(pos),w=pos-ring;
             const left=start+(i-1)*S+ring%S,right=start+(i-1)*S+(ring+1)%S;
             const at=(idx,c)=>P[3*idx+c];
             const coord=c=>w+v<=1?at(left,c)*(1-w-v)+v*at(left+S,c)+w*at(right,c)
               :at(right+S,c)*(w+v-1)+(1-w)*at(left+S,c)+(1-v)*at(right,c);
             const rise=lite?.00053-.00015*u*u:.00039-.00014*u*u;
             const halfMoon=k<.21-.072*u*u;
             const nailTint=q===steps?0xe8c7b5:q===0?0xaa7462:halfMoon?0xe5b29f:0xd9a193;
             const sx=Math.sin(az)*rise,sy=Math.cos(az)*rise,sz=sy*Math.sin(a);
             add(coord(0)+aa*sx+ab*sz,coord(1)+sy*Math.cos(a),coord(2)-ab*sx+aa*sz,
               nailTint,1.025-.14*u*u+.035*Math.cos(l*4.74));
             if(q<steps&&l<cols){
               const b=base+q*(cols+1)+l,below=b+cols+1;
               faces.push(b,below,b+1,b+1,below,below+1);
             }
           }
         }
       }
     }
     // Плавно меняем сечение от костяшек к тенару и лучезапястному суставу.
     web.sort((a,b)=>a.a-b.a);
     let edge=web.map(r=>r.id);
     const layers=lite?8:15;
     for(let j=1;j<=layers;j++){
       const f=j/layers,z=.077-.104*f,heel=wave(.048,.011,z),wrist=wave(.012,-.024,z);
       // Продольные кольца под манжетой скругляются внутрь, чтобы рука
       // не пересекала ремешок при повороте запястья к кнопке.
       const inside=1-wave(-.003,-.027,z);
       const width=.038+.004*Math.sin(pi*clamp(f*2))-.008*heel+.001*wrist;
       const depth=.0155+.005*wave(.077,.046,z)+.002*wrist;
       const next=web.map(({x,up,z:rz})=>{
         const nx=x/.038,round=1-.308*nx**4;
         const dz=z+(rz-.077)*(1-wave(0,.27,f));
         const u=nx*s,thumb=Math.exp(-((u+.73)**2)/.185-((dz-.038)**2)/.00047);
         const bone=1-Math.cos(4*pi*nx);
         const knuckle=bone*Math.exp(-((dz-.069)**2)/.000154);
         const tendon=Math.cos(4*pi*nx+.29*Math.sin(39*dz));
         const sinew=(1-tendon)*Math.exp(-((dz-.034)**2)/.0011);
         const fold=Math.exp(-((dz-.008-.004*nx**2)**2)/.000016);
         // При вытягивании пальца разгибатель заметнее под кожей.
         const line=u+.76-.23*wave(.065,.007,dz);
         const tension=mode===1?Math.exp(-(line**2)/.019):mode===2?.37:0;
         const bump=up>0?.00171*knuckle+.00079*sinew+.00132*tension*wave(.014,.051,dz):
           .0075*thumb+.002*u*u;
         const y=(up*(depth*round+bump-.0011*fold)+.001-.0016*thumb)*inside;
         const px=(nx*width-s*.0068*thumb-.0037*nx*up*up)*inside;
         const channel=nx-.38-u*.11-.142*Math.sin(dz*66);
         const vein=(Math.exp(-(channel**2)/.013)+.77*Math.exp(-((channel+14*(dz-.029))**2)/.012)*wave(.024,.043,dz))
           *Math.max(0,up)*wave(.002,.021,dz)*wave(.071,.058,dz);
         const shade=.96-.36*wave(.026,-.004,z)-.06*Math.abs(nx)-.052*thumb+.041*sinew-.091*fold;
         add(px,y+.00062*vein,dz,hand,shade);
         C[C.length-3]*=1+.085*knuckle-.172*vein;
         C[C.length-2]*=1-.046*knuckle-.047*vein;
         C[C.length-1]*=1-.02*knuckle+.078*sinew+.04*vein;
         if(up<-.1){
           uv[uv.length-2]=.50+s*px*9;
           uv[uv.length-1]=.771-dz*4.32;
         }
         return P.length/3-1;
       });
       for(let i=0;i<edge.length;i++){
         const k=(i+1)%edge.length;
         faces.push(next[i],edge[i],next[k],next[k],edge[i],edge[k]);
       }
       edge=next;
     }
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(P,3));
     g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals();
     const normals=g.attributes.normal;
     for(const {id,dup} of web)if(dup!==undefined){
       scratch.fromBufferAttribute(normals,id);
       scratch.x+=normals.getX(dup);scratch.y+=normals.getY(dup);scratch.z+=normals.getZ(dup);scratch.normalize();
       for(const i of [id,dup])normals.setXYZ(i,scratch.x,scratch.y,scratch.z);
     }
     return g;
   }
   const fingers=digitsPose(0),poses=s>0?[digitsPose(1),digitsPose(2)]:[digitsPose(1)];
   if(s>0&&!lite)poses.push(digitsPose(3));
   for(const a of ['position','normal'])fingers.morphAttributes[a]=poses.map(g=>g.attributes[a]);
   const grip=mesh(palm,fingers,cutis);grip.userData.dynamic=true;
   // Опорная точка указательного пальца в полностью согнутом положении.
   const touch=new T.Euler(.281,-.113,.069,'YXZ');
   const offset=V(),rotation=new T.Quaternion().setFromEuler(touch);
   if(s>0){
     let low=Infinity;
     for(let i=0;i<S*(R+1);i++){
       const q=scratch.fromBufferAttribute(poses[0].attributes.position,i).applyQuaternion(rotation);
       if(q.y<low){low=q.y;offset.copy(q);}
     }
   }
   const sh=V(),el=V(),wrist=palm.position;
   const h=V(),bend=V(),normal=V();
   const localElbow=V(),inverse=new T.Quaternion(),twist=new T.Quaternion(),axis=V(0,1,0);
   const vector=(obj,from,to,len)=>{
     obj.position.copy(from);
     h.subVectors(to,from);
     obj.scale.y=h.length()/len;
     obj.quaternion.setFromUnitVectors(down,h.normalize());
   };

   return (press,cta,salute,t)=>{
     // Движение начинается с лопатки. Плечевой сустав идёт немного
     // вперёд ещё до отрыва руки и опускается после возвращения кисти.
     const reach=wave(9.14,9.87,t)-wave(10.49,11.31,t);
     const lift=wave(11.09,11.92,t)-wave(12.58,13.62,t);
     const carry=wave(7.46,8.35,t)-wave(15.85,17.33,t);
     const height=s>0?.012*lift+.005*reach:-.003*lift-.004*reach;
     const advance=s>0?.015*reach+.007*lift:.007*carry;
     sh.set(s*(.199-.004*reach),.447+height,.027+advance).applyMatrix4(chest.matrix);
     if(s>0){
       // В момент подтверждения кончик указательного пальца касается клавиши.
       // Запястье ведёт движение. Ладонь раскрывается чуть позже и
       // расслабляется раньше, чем рука возвращается к пульту.
       const tilt=wave(11.5,12.025,t)-wave(12.56,13.19,t);
       // Один короткий взмах в сторону водителя, затем затухающая
       // отдача. Кисть отстаёт от локтя, пальцы раскрываются последними.
       const sweep=wave(11.61,12.03,t)-1.44*wave(12.03,12.36,t)+.44*wave(12.36,12.69,t);
       const drift=wave(11.704,12.126,t)-1.42*wave(12.126,12.454,t)+.42*wave(12.454,12.84,t);
       const spring=wave(12.78,13.19,t)-wave(13.19,13.68,t);
       const bridge=wave(10.66,11.205,t)-wave(11.25,11.85,t);
       const arc=salute*(1-salute);
       const unwind=wave(11.36,12.034,t)-wave(12.61,13.26,t);
       const tuck=wave(8.39,9.34,t)-wave(9.34,9.89,t);
       const relax=wave(13.25,13.68,t)-wave(13.69,14.61,t);
       palm.rotation.set(.066*(1-press)+press*touch.x-salute*1.47+.31*arc+.045*drift+.059*spring,
         .125*(1-press)+press*touch.y+salute*1.68-.094*drift+.119*bridge,
         -.08*(1-press)+press*touch.z-salute*.112+.146*drift+.068*(unwind-salute)-.043*relax,'YXZ');
       thumb.rotation.set(.221+.128*press+.043*drift-.053*spring,
         -.69-.253*tilt+.046*tuck-.029*relax,-.35+.081*unwind+.036*drift,'YXZ');
       const open=unwind*.56+tilt*.44;
       const curl=press+(1-press)*(.16*tuck+.12*relax);
       const weights=grip.morphTargetInfluences;
       weights[0]=curl;
       weights[1]=open*(1-curl);
       if(!lite){
         const trailing=.71*(wave(11.3,11.614,t)-wave(11.615,12.057,t))+
           .51*(wave(12.61,12.91,t)-wave(12.91,13.37,t));
         weights[1]*=1-trailing;
         weights[2]=trailing*(1-curl);
       }
       const contact=offset;
       // До поворота к окну расслабленные пальцы лежат у края папки.
       // Перед нажатием рука слегка приподнимается и отходит от листа.
       wrist.set(-.971+.016*cta+.006*tuck,1.4532+.012*cta+.008*tuck+.002*relax,-.741-.024*cta-.009*tuck);
       const y=1.495-.0315*wave(9.97,10.169,t)-.011*wave(10.169,10.3,t)+.011*wave(10.43,10.523,t)+.0315*wave(10.523,10.65,t);
       wrist.x+=(-.783-contact.x-wrist.x)*press;
       wrist.y+=(y-contact.y-wrist.y)*press+.054*Math.sin(pi*press);
       wrist.z+=(-.603-contact.z-wrist.z)*press;
       wrist.x+=(-.665-wrist.x)*salute+.178*arc+.009*sweep-.007*spring+.048*bridge;
       wrist.y+=(1.838-wrist.y)*salute+.102*arc+.011*sweep-.008*spring+.057*bridge;
       wrist.z+=(-1.148-wrist.z)*salute+.015*sweep+.012*spring-.014*bridge;
     }else{
       const click=wave(.39,.485,t)-wave(.535,.65,t)+wave(15.85,15.954,t)-wave(16.003,16.164,t);
       const flex=wave(7.26,8.52,t)-wave(14.55,16.19,t);
       thumb.rotation.set(.406-.024*click,.794+.031*flex,.292-.016*flex,'YXZ');
       grip.morphTargetInfluences[0]=.83*click+.085*flex;
       palm.rotation.set(.162+.004*beat(t,13)-.018*flex,-.277+.047*flex,.046-.032*flex,'YXZ');
       wrist.set(-1.412-.006*flex+.002*click,1.372+.0007*beat(t,15)+.003*flex,-.837+.002*cta);
     }
     h.subVectors(wrist,sh);
     const d=h.length();h.normalize();
     // Поворот плеча наружу удерживает локоть над кромкой стола.
     normal.set(s>0?1.40+.264*(1-carry)-.61*lift-.205*press:-.324-.25*carry,-1,-.783);
     bend.copy(normal).addScaledVector(h,-normal.dot(h)).normalize();
     const along=(d*d+.302**2-.28**2)/(2*d);
     el.copy(sh).addScaledVector(h,along).addScaledVector(bend,Math.sqrt(Math.max(.002,.302**2-along**2)));
     vector(upper,sh,el,.287);vector(forearm,el,wrist,.277);
     if(s>0){
       // В системе кисти свободная ось локтя не должна принудительно
       // отводить пальцы вбок. Разворачиваем всю ладонь вокруг её нормали,
       // оставляя полностью заданную позу при касании кнопки.
       normal.copy(h).applyQuaternion(inverse.copy(palm.quaternion).invert());
       const turn=Math.atan2(normal.x,normal.z);
       const free=(turn-.301*Math.tanh(turn/.412))*(1-press);
       palm.quaternion.multiply(twist.setFromAxisAngle(axis,free));
     }
     // Пронация начинается с предплечья. Часы и манжета следуют за
     // поворотом кисти, сохраняя ось локоть — запястье и контакт с кнопкой.
     const roll=s>0?.182*salute-.134*press+.036*cta+.006*beat(t,7):-.094*cta+.009*beat(t,5);
     forearm.quaternion.multiply(twist.setFromAxisAngle(axis,roll));
     if(crease)crease.morphTargetInfluences[0]=wave(.496,.219,d);
     if(!lite){
       localElbow.subVectors(el,chest.position).applyQuaternion(inverse.copy(chest.quaternion).invert());
       const rise=wave(.203,.54,localElbow.y);
       yokes[s].position.y=.515+height*.57;
       yokes[s].rotation.z=s*(-.074+.277*rise+.037*lift);
     }
   };
 }
 // Схема поста на верхнем листе совпадает с расположением турникетов и проезда.
 // В рисунке нет записей журнала и сведений о людях.
 if(!lite){
   const plan=texture(512,364,c=>{
     c.fillStyle='#eee9dd';c.fillRect(0,0,512,364);
     c.strokeStyle='#c9d2d0';c.lineWidth=.85;
     for(let i=12;i<512;i+=12){c.beginPath();c.moveTo(i,8);c.lineTo(i,356);c.stroke();}
     for(let i=12;i<364;i+=12){c.beginPath();c.moveTo(6,i);c.lineTo(506,i);c.stroke();}
     c.fillStyle='#243f50';c.fillRect(14,12,484,38);
     c.fillStyle='#edf5ee';c.font='bold 17px sans-serif';c.fillText('КПП   /   СХЕМА ПЛОЩАДКИ',32,37);
     c.strokeStyle='#294c57';c.lineWidth=2;c.strokeRect(17,63,478,284);
     c.fillStyle='#b9cac8';c.fillRect(163,128,141,137);
     c.strokeRect(172,137,123,119);c.fillStyle='#244e55';
     for(const x of [44,87,130]){c.fillRect(x,182,14,43);c.strokeRect(x-4,178,22,51);}
     for(const x of [317,442])c.fillRect(x,76,3,259);
     c.setLineDash([12,7]);c.beginPath();c.moveTo(379,74);c.lineTo(379,335);c.stroke();
     c.setLineDash([]);c.fillStyle='#a95a37';c.fillRect(312,193,118,7);
     for(let x=321;x<434;x+=18)c.fillRect(x,95,9,38);
     c.fillStyle='#354f55';c.font='bold 17px sans-serif';c.fillText('01',224,202);
     c.fillStyle='#138982';c.fillRect(24,311,97,5);
   });
   const sheet=group(root,-1.07,1.4172,-.531);sheet.rotation.y=.33;
   const page=mesh(sheet,new T.PlaneGeometry(.319,.226),mat(0xffffff,0,.92,{map:plan}));
   page.rotation.set(-pi/2,0,pi);
 }
 // Кромка кнопки ловит свет от окна, тень следует за нажатием.
 const contactMark=k.shadow(key,0,.00775,0,.046,.039,.6527);
 if(!lite){
   const rim=mesh(key,new T.TorusGeometry(.0261,.001,5,36),mat(0x75bfb4,.37,.31),0,.01047,0);
   rim.rotation.x=pi*.5;
   for(const a of [-1,1])fac(key,0xe4f6df,a*.0055,.01065,.001,.015,.00026,.0026).rotation.y=-a*.785;
 }
 const left=arm(1),right=arm(-1);
 // Время смыкания и открытия век меняется вместе с задачей.
 const blinks=[[.974,.061,.113],[3.575,.054,.107],[5.95,.072,.149],
   [7.372,.06,.134],[9.504,.057,.118],[12.715,.08,.157],[15.87,.063,.138],[17.578,.071,.165]];
 const expression={};
 const watch=observer(T,head,chest,k.heads||{},k.display);
 const pose=t=>{
   const at=(a,b)=>wave(a,b,t),hold=(a,b,c,d)=>at(a,b)-at(c,d);
   const staff=hold(.98,1.79,5.87,6.65);
   const check=hold(3.55,4.22,4.98,5.59);
   const nod=hold(5.32,5.61,5.66,6.12)+.61*hold(11.62,11.91,11.96,12.38);
   const car=hold(7.21,8.94,15.51,17.56);
   const button=hold(9.46,10.03,10.47,11.21),press=hold(9.26,9.97,10.65,11.24);
   const salute=hold(11.19,12,12.54,13.43);
   const breath=beat(t,4,.28+.16*beat(t,2))+.15*beat(t,8,.51);
   const settle=hold(8.14,8.88,8.93,9.57);
   // Голова начинает поворот, затем разворачиваются плечи, таз и кресло.
   // Опора переходит с одной ноги на другую с отставанием в несколько кадров.
   const rotate=hold(7.52,9.16,15.91,17.89);
   // Перенос веса предваряет подъём руки. После него корпус оседает
   // раньше кресла, стопы переносят нагрузку с небольшой задержкой.
   const brace=hold(10.87,11.55,12.28,13.02);
   const exhale=hold(12.64,13.54,13.69,14.61);
   const swivel=.177*rotate-.036*staff-.084*button+.028*brace-.016*exhale;
   seat.rotation.y=swivel;
   const load=hold(7.48,8.02,8.37,8.96)+.62*hold(11.16,11.76,12.18,13.25);
   const push=hold(9.38,9.86,10.52,11.24)+.77*hold(15.91,16.73,17.03,17.89);
   legs[0](rotate-.29*staff,load,button+.44*check-.29*brace);
   legs[1](rotate-.32*staff,push+.22*exhale,button+.44*check+.34*brace);
   const bodyYaw=-.222-.052*staff+.954*car+.021*settle-.538*button-.102*hold(13.71,15.83,15.91,16.94);
   const straight=staff*(1-check);
   chest.position.x=-1.1-.014*staff+.014*car+.011*button+.009*load-.004*push+.004*brace-.003*exhale;
   chest.position.z=-1.149+.019*check+.018*button-.021*salute+.002*breath+.005*settle-.003*exhale;
   chest.position.y=1.110+.0027*breath+.01*straight+.003*load+.0026*brace-.0036*exhale;
   chest.scale.y=1+.0035*breath+.027*straight-.006*button;
   chest.rotation.set(.039+.013*beat(t,3)+.042*check+.054*button-.04*straight,
     bodyYaw+.021*brace-.011*exhale,.023*staff-.029*car+.013*push-.009*settle+.008*brace,'YXZ');
   chest.updateMatrix();
   head.position.set(.007*car-.005*staff,.65+.002*straight-.0025*nod,.07+.004*check-.006*car);
   watch.track(t,expression,nod,-.018+.042*staff-.04*car+.014*button+.008*beat(t,4));
   neckTurn.setFromQuaternion(head.quaternion,'YXZ');
   throat.rotation.set(.16*neckTurn.x,.49*neckTurn.y,.23*neckTurn.z,'YXZ');
   let blink=0;
   for(const [a,close,open] of blinks){
     if(t>a-close&&t<a+open)blink+=hold(a-close,a,a+.011,a+open);
   }
   const ack=hold(4.96,5.64,6.18,7.3);
   const recognition=hold(10.98,11.44,11.51,12.25);
   const smile=hold(11.28,11.97,12.21,13.33);
   // При узнавании сначала поднимаются брови, улыбка чуть запаздывает.
   // Присмотр к дисплею и к проезду слегка сужает глаза без потери цели.
   expression.blink=blink+(1-blink)*(.082*check+.065*settle+.074*smile);
   expression.smile=.062+.465*ack+.431*smile+.018*breath-.039*check;
   expression.brow=.23*hold(.91,1.41,1.65,2.25)-.29*check+.35*ack+.26*settle-.35*button+
     .29*recognition+.092*salute-.086*exhale;
   express(t,expression);
   contactMark.visible=t>9.92&&t<10.72;
   if(contactMark.visible)contactMark.material.opacity=.59*hold(9.92,10.188,10.51,10.72);
   key.position.y=.164-.011*hold(10.169,10.3,10.43,10.523);
   left(press,car,salute,t);right(press,car,salute,t);
 };
 pose.sight=watch.sight;
 return pose;
}
