import {portrait} from './entry-portrait.js?v=6';
import {texture,random} from './volume-kit.js?v=3';

// Служебный хэтчбек. Размеры в метрах, продольная ось +Z. Кузов и колёса
// привязаны к дороге независимо. Вся кинематика обратима при перемотке.
export function vehicle(k,p){
 const {root,T,lite,winter,mat,mesh,group,box,cyl,shadow,dot}=k;
 const {iron,rubber,zinc,steel}=p;
 const pi=Math.PI,sides=[-1,1],axle=1.195,R=.309;
 const base=group(root,1.31,0,0),body=group(base,0,0,0);base.userData.dynamic=body.userData.dynamic=true;
 const ink=mat(0x121921,.27,.39),alloy=mat(0xbcc5cc,lite?.37:.79,.25);
 const paint=mat(0xe4ecef,.29,.232),blue=mat(0x115573,.34,.275),amber=mat(0xf4af32,.31,.266);

 const optics=mat(0xbdd4ea,.41,.141,{emissive:0x709acc,emissiveIntensity:.31});
 const beam=mat(0xfcfaff,.1,.24,{emissive:0xe9f7ff,emissiveIntensity:3.3});
 const tail=mat(0x9c131a,.12,.199,{emissive:0xff0a00,emissiveIntensity:.39});
 const bead=mat(0xbc2a26,.24,.218);
 const randomize=random(5202);
 const glazing=texture(lite?96:256,lite?64:192,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w*.2,h);
   for(const [u,col] of [[0,'#def7ff'],[.46,'#9cc8e7'],[.54,'#6985a6'],[.68,'#304965'],[1,'#141d2a']])g.addColorStop(u,col);
   c.fillStyle=g;c.fillRect(0,0,w,h);
   for(let j=0;j<16;j++){
     const x=w*j/16,y=h*(.42+.18*randomize());
     c.fillStyle='#182c431f';c.fillRect(x,y,w/16,h-y);
   }
   for(const x of [.041,.092,.84,.859,.932]){
     c.fillStyle='#efffff1c';c.beginPath();c.moveTo(w*x,0);c.lineTo(w*(x+.13),h);
     c.lineTo(w*(x+.13+randomize()*.08),h);c.lineTo(w*(x+.014),0);c.fill();
   }
   if(winter)for(let j=0;j<w*3;j++){
     const x=randomize()*w,y=randomize()**2*.034*h;
     c.fillStyle='#fafcffa1';c.fillRect(x,y,.8,.71);c.fillRect(w-x,h-y,.65,.87);
   }
 });
 const glass=mat(0x86b9d1,lite?.2:.43,.084,{map:glazing,transparent:true,opacity:lite?.188:.227,
   emissiveMap:glazing,emissive:0x9ab8e1,emissiveIntensity:lite?.48:.29,envMapIntensity:1.12,depthWrite:false,side:T.DoubleSide});
 const v=(x,y,z)=>new T.Vector3(x,y,z);
 function blob(h,m,x,y,z,a,b,c,n=lite?6:11){
   const o=mesh(h,new T.SphereGeometry(1,n,Math.ceil(n*.55)),m,x,y,z);
   o.scale.set(a,b,c);return o;
 }
 function cord(h,m,pts,r,n=lite?3:5){
   const line=new T.CatmullRomCurve3(pts.map(a=>v(...a)));
   return mesh(h,new T.TubeGeometry(line,pts.length===2?1:(pts.length-1)*(lite?1:2),r,n),m);
 }
 let softCloth;
 // Сетка вдоль последовательных поперечных сечений.
 function loft(h,m,rows,flip=false){
   const pos=[],uv=[],tri=[],n=rows[0].length;
   rows.forEach((row,j)=>row.forEach((a,i)=>{
     pos.push(...a);uv.push(i/(n-1),j/(rows.length-1));
     if(i&&j){const q=j*n+i;
       if(flip)tri.push(q-n-1,q-1,q,q-n-1,q,q-n);
       else tri.push(q-n-1,q-n,q,q-n-1,q,q-1);
     }
   }));
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(tri);g.computeVertexNormals();
   // Сшиваем освещение на границе развёртки закрытых профилей.
   if(n>3){
     const {normal,position}=g.attributes,a=v(),b=v();
     for(let j=0;j<rows.length;j++){
       const start=j*n,end=start+n-1;
       if(a.fromBufferAttribute(position,start).distanceToSquared(b.fromBufferAttribute(position,end))>1e-12)continue;
       a.fromBufferAttribute(normal,start).add(b.fromBufferAttribute(normal,end)).normalize();
       normal.setXYZ(start,a.x,a.y,a.z);normal.setXYZ(end,a.x,a.y,a.z);
     }
   }
   if(softCloth&&(m===wool||m===fabric)){
     const uv=g.attributes.uv;
     for(let i=0;i<uv.count;i++)uv.setY(i,(m===wool?.01:.51)+uv.getY(i)*.48);
     return mesh(h,g,softCloth);
   }
   return mesh(h,g,m);
 }
 function interp(table,z){
   let i=1;while(i<table.length-1&&table[i][0]<z)i++;
   const a=table[i-1],b=table[i],f=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));
   return a.map((q,j)=>q+f*(b[j]-q));
 }
 // Кромка капота, пояс кузова, выпуклые крылья. У арок своя отбортовка.
 const shells=[[-1.88,.56,.882],[-1.84,.68,.921],[-1.76,.754,.97],[-1.55,.798,.99],
   [-1.22,.81,.993],[-.82,.794,.983],[-.1,.781,.953],[.62,.789,.918],
   [1,.806,.897],[1.28,.815,.874],[1.56,.801,.845],[1.73,.771,.814],
   [1.804,.719,.774],[1.853,.635,.743],[1.884,.511,.718]];
 const arc=lite?10:22;
 const stations=new Set([-1.61,.846,...shells.map(a=>a[0])]);
 for(const s of sides)for(let i=0;i<=arc;i++)stations.add(s*axle+.365*Math.cos(pi*i/arc));
 const zs=[...stations].sort((a,b)=>a-b);
 function section(z,s){
   const [,w,h]=interp(shells,z),a=Math.abs(Math.abs(z)-axle);
   const ha=a<=.36501?.322+Math.sqrt(Math.max(0,.365**2-a*a)):.205;
   return [[w-.072,ha],[w-.036,ha+.014],[w-.017,Math.min(h-.175,Math.max(ha+.022,.572))],[w,h-.163],
     [w-.004,h-.147],[w-.024,h-.123],[w-.056,h-.048],[w-.094,h-.017],
     [w*.72,h],[w*.67,h+.011],[w*.39,h+.016],[0,h+.023]].map(([x,y])=>[x*s,y,z]);
 }
 for(const s of sides){
   for(const list of [zs.filter(z=>z<=-1.61),zs.filter(z=>z>=.846)])
     loft(body,paint,list.map(z=>section(z,s)),s<0);
   const inner=zs.filter(z=>z>=-1.61&&z<=.846);
   loft(body,paint,inner.map(z=>section(z,s).slice(0,7)),s<0);
   loft(body,ink,inner.map(z=>{
     const [x,y]=section(z,s)[6];
     return [[s*.636,.421,z],[s*.661,y-.043,z],[x,y,z]];
   }),s>0);
   for(const a of [-1.61,.846]){
     const [x,y]=section(a,s)[6];
     loft(body,ink,[[[x,.318,a],[x,y,a]],[[0,.318,a],[0,y+.076,a]]],s*a>0);
   }
   for(const z of [-1.043,.114,.52])box(body,iron,s*.652,.772,z,.048,.052,.273);
   for(const a of sides){
     const rows=[];
     for(let i=0;i<=arc;i++){
       const q=pi*i/arc,dy=Math.sin(q),dz=-Math.cos(q),z=a*axle+.366*dz,w=interp(shells,z)[1];
       rows.push([[s*(w-.224),.324+.358*dy,z],[s*(w+.004),.324+.358*dy,z],
         [s*(w+.014),.324+.373*dy,z+.009*dz],[s*(w+.013),.324+.397*dy,z+.033*dz],
         [s*(w-.024),.324+.399*dy,z+.035*dz]]);
     }
     loft(body,ink,rows,s<0);
     const g=mesh(body,new T.CircleGeometry(.374,arc,.0,pi),rubber,s*.554,.32,a*axle);
     g.rotation.y=s*pi/2;
     for(const d of sides){
       const z=a*axle+d*.376,w=interp(shells,z)[1];
       box(body,ink,s*(w-.094),.293,z,.197,.088,.036);
     }
   }
   box(body,ink,s*.757,.235,0,.066,.094,1.648);
   box(body,alloy,s*.79,.261,0,.014,.017,1.47);
   const band=(m,hi,lo,begin,end,off)=>{
     const rows=[begin,...zs.filter(z=>z>begin&&z<end),end].map(z=>{
       const [,w,h]=interp(shells,z);
       return [[s*(w+off-.003),h+lo,z],[s*(w+off),h+hi,z]];
     });
     loft(body,m,rows,s<0);
   };
   band(blue,-.178,-.254,-1.53,.825,.006);
   band(amber,-.27,-.294,-.87,.748,.005);
 }
 // Объёмные капоты, бамперы и торцы.
 for(const s of sides){
   const z=s>0?1.884:-1.88;
   const a=section(z,-1),b=section(z,1);
   const rows=a.map((point,i)=>[point,b[i]]);
   loft(body,paint,rows,s<0);
   box(body,ink,0,.304,s*1.799,1.221,.177,.172,lite?0:.039);
 }
 box(body,rubber,0,.297,0,1.18,.166,3.54);
 // Замкнутый периметр остекления. У лобового стекла собственная кривизна.
 const roof=[[-1.692,.931,.688],[-1.645,1.052,.68],[-1.356,1.419,.612],[-1.234,1.479,.602],
   [-1.05,1.509,.602],[-.57,1.525,.609],[-.082,1.515,.615],[.168,1.481,.622],
   [.321,1.406,.635],[.63,1.182,.677],[.95,.916,.717]];
 const shell=(z,s,u=0)=>{
   const [,h,w]=interp(roof,z);return [s*w*(1-u),h-.058+.059*Math.sin(u*pi*.5),z];
 };
 const top=(start,end)=>[start,...roof.map(a=>a[0]).filter(z=>z>start&&z<end),end].map(z=>
   [-1,-.82,-.6,-.3,0,.3,.6,.82,1].map(x=>shell(z,Math.sign(x),1-Math.abs(x))));
 loft(body,paint,top(-1.39,.317),true);
 loft(body,glass,top(.317,.945),true);
 loft(body,glass,top(-1.68,-1.39),true);
 // Обогрев повторяет кривизну стекла. Фильтрация по площади пикселя
 // оставляет нити сплошными и при уменьшении в салонном зеркале.
 if(!lite){
   const lines=texture(64,512,c=>{
     c.fillStyle='#88583b';
     for(let i=0;i<8;i++)c.fillRect(1,30+64*i,62,4);
   });
   const heat=new T.MeshBasicMaterial({map:lines,transparent:true,opacity:.48,
     side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
   const grid=top(-1.646,-1.398);
   for(const row of grid)for(const p of row)p[1]-=.003;
   loft(body,heat,grid,true);
 }
 const win=(s,z,f)=>{
   const [,w,h]=interp(shells,z),a=shell(z,s),y=h-.046;
   return [s*(w-.048)*(1-f)+a[0]*f,y+(a[1]-y)*f,z];
 };
 for(const s of sides){
   const pane=(m,a,b)=>loft(body,m,[a,...roof.map(t=>t[0]).filter(z=>z>a&&z<b),b].map(z=>[win(s,z,0),win(s,z,1)]),s<0);
   pane(paint,-1.68,-1.214);pane(glass,-1.214,-.452);
   pane(ink,-.452,-.37);pane(glass,-.37,.826);pane(paint,.826,.949);
   cord(body,ink,[-1.28,-.48,.21,.94].map(z=>win(s,z,0)),.019);
   cord(body,alloy,[-1.28,-.48,.21,.94].map(z=>win(s,z,0).map((q,i)=>q+(i===0?s*.012:i===1?-.009:0))),.007);
   const ridge=roof.map(([z])=>shell(z,s));
   cord(body,paint,ridge,.03);
   cord(body,ink,ridge.slice(2).map(([x,y,z])=>[x+s*.005,y-.028,z]),.014);
   for(const z of [-1.132,-.311]){
     const [,w,h]=interp(shells,z);
     box(body,ink,s*(w-.026),h-.083,z,.049,.043,.178);
     box(body,alloy,s*(w+.002),h-.077,z,.023,.025,.146);
   }
   for(const z of [-.411,.765]){
     const [,w,h]=interp(shells,z);
     cord(body,ink,[[s*(w-.048),h-.041,z],[s*(w-.021),h-.12,z],[s*(w+.008),h-.161,z],[s*(w+.005),.649,z],[s*(w-.019),.348,z-.023],[s*(w-.022),.282,z-.057]],.005,3);
   }
   // При движении опорная площадка и стекло следуют за кузовом.
   const mirror=group(body,s*.873,1.034,.528);
   const casing=group(mirror);
   casing.rotation.set(s>0?.102:.027,s>0?.411:-.596,s>0?-.066:.061,'YXZ');
   cord(mirror,ink,[[-s*.181,-.101,.049],[-s*.112,-.087,.058],[-s*.062,-.026,.035]],.021);
   box(mirror,ink,-s*.155,-.106,.037,.089,.059,.079,.019);
   box(casing,blue,0,.003,.012,.215,.132,.093,.042);
   box(casing,ink,0,0,-.013,.216,.13,.057,.027);
   box(casing,rubber,0,0,-.027,.207,.119,.032,.016);
   box(casing,optics,s*.017,-.008,.058,.132,.012,.006,.003);
   if(winter){
     blob(casing,p.snow,-s*.008,.068,.018,.081,.009,.029);
     if(!lite)blob(casing,p.snow,s*.052,.066,.013,.043,.007,.022);
   }
   if(!lite){
     box(casing,ink,0,-.019,.056,.152,.004,.006);
     for(const edge of [-1,1])box(casing,zinc,edge*.077,-.012,.052,.005,.009,.006);
   }
   k.mirror?.(s>0?'left':'right',casing,.199,.110,-.0435,.017);
   const rail=[-1.3,-1.20,-.61,-.04,.136].map((z,j)=>{
     let [x,y]=shell(z,s,.21);return [x,y+(j===0||j===4?0:.043),z];
   });
   cord(body,ink,rail,.019);
   if(winter)cord(body,p.snow,rail.slice(1,4).map(([x,y,z])=>[x,y+.016,z]),.012);
   if(!lite)cord(body,rubber,[[s*.577,.973,.792],[s*.318,.981,.836],[s*.058,.984,.865]],.009);
 }
 for(const z of [-1.389,.316,.925]){
   cord(body,ink,[-1,-.72,0,.72,1].map(x=>shell(z,Math.sign(x),1-Math.abs(x))),.019);
 }
 if(winter){
   for(const s of sides){
     const edge=[.43,.57,.72,.83].map(z=>shell(z,s,.048));
     cord(body,p.snow,edge,.019);
   }
   for(let j=0;j<4;j++){
     const s=j%2?1:-1,z=j<2?-.897:-.367;
     const drift=[];
     for(let i=0;i<=(lite?6:14);i++){
       const q=i/(lite?6:14),local=z+(q-.5)*.802;
       drift.push([.33,.422,.46,.514,.568].map((x,n)=>{
         const a=shell(local,s,1-x/interp(roof,local)[2]);
         const b=Math.sin(q*pi)**.57*Math.sin(n*pi/4);
         return [a[0],a[1]-.004+b*(.024+.029*randomize()),a[2]];
       }));
     }
     loft(body,p.snow,drift,s>0);
   }
 }
 // Утопленные швы капота и двери багажника, скруглённые молдинги.
 for(const s of sides){
   const line=[.86,1.0,1.28,1.56,1.73,1.804,1.853].map(z=>{
     const [,w,h]=interp(shells,z);return [s*w*.727,h+.002,z];
   });
   cord(body,ink,line,.0045);
   cord(body,ink,[[s*.554,.392,-1.854],[s*.567,.521,-1.874],[s*.559,.671,-1.88],[s*.571,.886,-1.878],[s*.621,.938,-1.769],[s*.681,.968,-1.61]],.005,4);
   box(body,ink,s*.267,.267,-1.884,.036,.087,.013);

 }
 cord(body,ink,[[-.567,.441,-1.878],[0,.401,-1.882],[.567,.441,-1.878]],.006);
 cord(body,alloy,[[-.559,.419,-1.87],[0,.388,-1.872],[.559,.419,-1.87]],.012);
 const aerial=blob(body,ink,0,1.519,-1.006,.032,.039,.096);
 aerial.rotation.x=-.19;
 cord(body,ink,[[.061,1.092,-1.589],[.012,1.093,-1.59],[-.369,1.089,-1.593]],.013);
 box(body,ink,.139,1.083,-1.598,.208,.023,.02);
 // Блоки света с круглыми проекторами, секциями указателей и контуром ДХО.
 const flare=mat(0xffffff,.1,.9,{transparent:true,map:dot,opacity:.66,blending:T.AdditiveBlending,depthWrite:false,emissive:0xc1dbff,emissiveIntensity:1.55});
 const ring=(h,m,x,y,z,r,d,n=16)=>{
   const c=cyl(h,m,x,y,z,r,d,r,n);c.rotation.x=pi*.5;return c;
 };
 const fleet=texture(128,96,(ctx,w,h)=>{
   ctx.fillStyle='#146078';ctx.fillRect(2,27,w-4,38);
   ctx.fillStyle='#f8b43a';ctx.fillRect(2,66,w-4,6);
   ctx.fillStyle='#f5fbff';ctx.font='italic 900 39px Arial';ctx.textAlign='center';ctx.fillText('07',91,60);
   ctx.beginPath();ctx.moveTo(11,58);ctx.lineTo(32,32);ctx.lineTo(43,32);ctx.lineTo(22,58);ctx.fill();
   ctx.beginPath();ctx.moveTo(30,58);ctx.lineTo(50,32);ctx.lineTo(61,32);ctx.lineTo(41,58);ctx.fill();
 });
 const crest=mat(0xfafdfc,.11,.327,{map:fleet,alphaTest:.5});
 for(const s of sides)mesh(body,new T.PlaneGeometry(.319,.239),crest,s*.792,.579,.376).rotation.y=s*pi/2;
 const plate=texture(lite?160:320,lite?40:80,(c,w,h)=>{
   c.scale(w/320,h/80);
   c.fillStyle='#19242c';c.fillRect(0,0,320,80);
   c.fillStyle='#f9f8ef';c.fillRect(7,7,306,66);
   c.fillStyle='#1b2832';c.textAlign='center';c.textBaseline='middle';
   c.font='700 51px Arial';c.fillText('ПАРК   07',160,43);
   for(const x of [18,302]){c.beginPath();c.arc(x,40,5,0,2*pi);c.fill();}
 });
 const plateM=mat(0xffffff,.025,.342,{map:plate});
 for(const s of sides){
   mesh(body,new T.PlaneGeometry(.467,.119),plateM,0,s===1?.455:.665,s*1.894).rotation.y=s===1?0:pi;
   const c=group(body,s*.566,.659,1.838);c.rotation.y=s*.477;
   const shape=[[-.172,-.034,-.029,.026],[-.158,-.048,-.018,.034],[-.08,-.071,.019,.048],
     [.02,-.079,.054,.072],[.07,-.075,.061,.092],[.108,-.052,.063,.109],[.155,.008,.047,.112],
     [.181,.056,.031,.113],[.209,.09,-.014,.106]];
   loft(c,ink,shape.map(([x,y,z,h])=>[[x*s,y,z-.005],[x*s,h,z]]),s>0);
   loft(c,alloy,shape.map(([x,y,z])=>[[x*s,y-.01,z-.022],[x*s,y,z-.005]]),s>0);
   const cx=s*.046;
   ring(c,ink,cx,.002,.045,.066,.038);
   ring(c,alloy,cx,.002,.067,.054,.009);
   ring(c,optics,cx,.002,.076,.046,.014);
   ring(c,beam,cx,.002,.086,.029,.006);
   if(!lite)blob(c,beam,cx,.002,.08,.029,.029,.017);
   for(let j=0;j<3;j++){
     const x=-s*(.041+j*.041);
     box(c,optics,x,-.007,.043-j*.018,.034,.052,.021);
     box(c,beam,x,-.001,.055-j*.018,.021,.029,.006);
   }
   cord(c,beam,[[-s*.147,.021,-.004],[0,.062,.055],[s*.115,.092,.071],[s*.201,.1,.005]],.007);
   box(c,amber,s*.131,.046,.063,.043,.039,.015);
   mesh(c,new T.PlaneGeometry(.57,.356),flare,cx,.004,.099);
   const marker=group(body,s*.642,.409,1.818);
   marker.rotation.y=s*.66;
   box(marker,ink,0,0,0,.147,.175,.064,lite?0:.018);
   ring(marker,alloy,0,-.028,.036,.049,.008,12);
   ring(marker,optics,0,-.028,.042,.041,.009,12);
   if(!lite){blob(marker,optics,0,-.028,.047,.033,.033,.014,14);ring(marker,ink,0,-.028,.062,.015,.003);}
   for(const y of [.021,.049])box(marker,rubber,0,y,.034,.125,.012,.013);
   // Опоясывающие задние фонари с отдельными тормозными секциями.
   const stop=group(body,s*.614,.781,-1.841);stop.rotation.y=pi-s*.396;
   box(stop,ink,0,0,0,.273,.157,.041);
   box(stop,bead,0,.015,.022,.256,.108,.022);
   for(let j=0;j<5;j++)box(stop,tail,(.103-.052*j)*s,.032,.034,.042,.042,.016);
   box(stop,tail,0,-.018,.04,.235,.011,.003);
   box(stop,optics,s*.034,-.047,.031,.141,.02,.016);
   box(stop,amber,-s*.081,-.047,.031,.072,.02,.018);
   const sideLens=(m,hi,lo,offset)=>{
     loft(body,m,[[-1.812,.722],[-1.74,.776],[-1.618,.796],[-1.507,.804]].map(([z,x])=>[
       [s*(x+offset),lo,z],[s*(x+offset-.012),hi,z]
     ]),s<0);
   };
   sideLens(ink,.867,.777,0);
   sideLens(bead,.862,.786,.002);
   sideLens(tail,.831,.809,.01);
   box(body,bead,s*.499,.333,-1.891,.136,.033,.024);
 }
 // Мелкая перфорация не требует геометрии отдельных отверстий.
 const grate=texture(128,64,(c,w,h)=>{
   c.fillStyle='#11151b';c.fillRect(0,0,w,h);
   for(let y=-8;y<72;y+=8)for(let x=0;x<136;x+=16){
     c.beginPath();for(let i=0;i<6;i++)c.lineTo(x+(y%16?8:0)+Math.cos(pi*i/3)*5.28,y+Math.sin(pi*i/3)*5.28);
     c.closePath();c.strokeStyle='#606973';c.lineWidth=1.5;c.stroke();
   }
 });
 grate.wrapS=grate.wrapT=T.RepeatWrapping;grate.repeat.set(3.2,1.42);
 const grille=mat(0xb7c7d9,.44,.49,{map:grate});
 box(body,ink,0,.595,1.883,.909,.153,.015);
 mesh(body,new T.PlaneGeometry(.891,.133),grille,0,.595,1.892);
 box(body,alloy,0,.669,1.895,.917,.014,.014);
 box(body,blue,0,.655,1.897,.907,.014,.013);
 box(body,rubber,0,.356,1.881,1.036,.15,.018);
 for(let j=0;j<4;j++)box(body,ink,0,.306+.031*j,1.899,1.017,.01,.014);
 box(body,alloy,0,.268,1.893,1.027,.023,.023);
 for(const x of [-.438,.438])ring(body,zinc,x,.477,1.887,.019,.016,8);
 for(const z of [-1.888,1.896]){
   const s=z<0?-1:1;
   const y=s===1?.597:.811;
   ring(body,alloy,0,y,z,.051,.011);
   ring(body,blue,0,y,z+s*.007,.04,.008);
   box(body,alloy,0,y,z+s*.012,.042,.016,.005).rotation.z=pi/4;
 }
 box(body,alloy,0,.734,-1.885,.834,.024,.008);
 box(body,ink,0,.721,-1.888,.475,.025,.013);
 box(body,tail,0,1.398,-1.432,.35,.021,.015);
 box(body,paint,0,1.416,-1.359,1.194,.036,.151,lite?0:.018);
 ring(body,steel,-.426,.217,-1.818,.052,.108);
 ring(body,rubber,-.426,.217,-1.873,.042,.006);
 // Полуоткрытая приборная панель и руль, ремни, подголовники.
 const cushion=mat(0x414951,.02,.883),skin=mat(0xc08364,.014,.654),coat=mat(0x325264,.072,.689);
 // Матовое тиснение и утопленный двойной шов. Одна повторяющаяся
 // полоса на торпедо и обеих дверях вместо отдельных нитей и пор.
 const trimMap=texture(lite?128:384,lite?128:384,(ctx,w,h)=>{
   const rnd=random(10282),a=ctx.createImageData(w,h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const at=4*(j*w+i),u=i/w,v=j/h;
     const pebble=Math.cos(2*pi*(53*u+37*v)+1.85*Math.sin(2*pi*(7*u-13*v)));
     const valley=Math.cos(2*pi*(41*u-62*v)+2.32*Math.cos(2*pi*17*u));
     const shade=78+17*rnd()+7*pebble+9*valley+5*valley*pebble;
     a.data[at]=shade*.765;a.data[at+1]=shade*.893;a.data[at+2]=shade;a.data[at+3]=255;
   }
   ctx.putImageData(a,0,0);
   ctx.scale(w/384,h/384);
   ctx.fillStyle='#192430';ctx.fillRect(0,221,384,3);
   ctx.fillStyle='#8290a0';ctx.fillRect(0,224,384,1);
   for(const y of [216,229])for(let i=0;i<32;i++){
     ctx.fillStyle='#141d28';ctx.fillRect(i*12,y,10,2.1);
     ctx.fillStyle='#9caebc';ctx.fillRect(i*12+.7,y,8.1,1.18);
   }
 });
 trimMap.wrapS=T.RepeatWrapping;
 const trim=mat(0xffffff,.025,.775,{map:trimMap,...(lite?{}:{bumpMap:trimMap,bumpScale:.0011})});
 const dash=new T.RoundedBoxGeometry(1.365,.218,.348,lite?1:3,.046);
 const dp=dash.attributes.position;
 for(let i=0;i<dp.count;i++){
   const u=dp.getX(i)*3.1,v=.62+2*dp.getZ(i)+.99*(dp.getY(i)-.109);
   dash.attributes.uv.setXY(i,u,v);
 }
 mesh(body,dash,trim,0,.858,.662);
 box(body,ink,0,.764,-1.326,1.364,.406,.588);
 box(body,cushion,0,.738,-1.013,1.328,.491,.162,lite?0:.06);
 box(body,ink,0,.558,-.848,1.312,.187,.348);
 // Передняя ниша для стоп заканчивается у щитка моторного отсека.
 box(body,rubber,0,.421,-.659,1.317,.14,1.648);
 box(body,rubber,0,.421,.946,1.317,.14,.194);
 // Сплошной ковёр до порогов закрывает просветы, через которые
 // при взгляде вниз раньше проступала разметка под машиной.
 box(body,rubber,0,.358,.506,1.35,.046,.706);
 for(const s of sides)box(body,ink,s*.645,.401,.506,.052,.098,.706);
 box(body,cushion,-.024,.701,.173,.11,.193,.67,lite?0:.018);
 box(body,ink,-.016,.583,.349,.144,.402,.411,lite?0:.017);
 box(body,ink,0,.803,.292,.089,.034,.166,lite?0:.012);
 box(body,zinc,0,.824,.292,.08,.019,.136);
 box(body,rubber,0,.834,.292,.066,.005,.123);
 box(body,cushion,0,.837,.292,.022,.003,.096);
 cyl(body,ink,0,.867,.293,.017,.089,.017,8);
 blob(body,ink,0,.908,.293,.036,.03,.023,lite?10:21);
 if(!lite){
   blob(body,zinc,0,.927,.293,.032,.011,.021,18);
   blob(body,ink,0,.93,.293,.03,.01,.019,18);
   box(body,zinc,0,.905,.272,.038,.009,.006,.003);
   for(let j=0;j<4;j++)box(body,j===3?alloy:cushion,-.024,.838,.327-j*.021,.008,.001,.005);
 }
 blob(body,ink,.344,.943,.566,.166,.077,.064);
 // Щели обдува лобового стекла заглублены в облицовку.
 for(const x of [-.329,.039,.334]){
   box(body,ink,x,.967,.731,.194,.004,.039);
   box(body,rubber,x,.969,.731,.186,.002,.031);
   for(const z of [.724,.736])box(body,cushion,x,.971,z,.184,.003,.003).rotation.x=.32;
   if(!lite)for(let i=-5;i<=5;i++)box(body,cushion,x+i*.016,.971,.731,.002,.003,.033).rotation.y=.19;
 }
 box(body,iron,0,.884,.483,.315,.157,.117);
 // Подвес и обод внутреннего зеркала. Передняя поверхность обращена к водителю.
 const rearView=group(body,0,1.338,.351);
 rearView.rotation.set(-.234,-.485,-.119,'YXZ');
 box(rearView,ink,0,0,0,.246,.081,.034,.012);
 box(rearView,rubber,0,-.04,-.004,.041,.009,.015);
 box(rearView,rubber,0,0,-.012,.235,.072,.013,.006);
 cord(body,ink,[[0,1.338,.351],[0,1.392,.38],[0,1.402,.345]],.009,6);
 blob(body,ink,0,1.402,.345,.032,.018,.019);
 k.mirror?.('rear',rearView,.229,.065,-.019,.006);
 for(const s of sides){
   const seat=group(body,s*.344,.771,-.209);
   seat.rotation.x=-.114;
   box(seat,cushion,0,.092,0,.511,.547,.165,lite?0:.05);
   box(seat,cushion,0,.457,0,.306,.199,.12,lite?0:.047);
   if(!lite)for(const x of [-.081,.081])cyl(seat,steel,x,.405,0,.011,.222,.011,7);
   box(body,ink,s*(s>0?.69:.633),.788,.032,s>0?.058:.082,.281,.904,lite?0:.019);
   box(body,cushion,s*.324,1.049,-1.08,.299,.207,.142,lite?0:.039);
   box(body,cushion,s*.344,.644,-.011,.516,.144,.438,lite?0:.053);
 }
 // Кабина. Все размеры заданы в координатах кузова, ось Z смотрит вперёд.
 const man=group(body,.344,0,0),fabric=mat(winter?0x315675:0x5686a0,.012,.852);
 const knit=mat(0x1c2a38,.014,.868),seam=mat(0x7193a5,.012,.74);
 const lining=mat(winter?0x536e80:0x92b4bd,.023,.82);
 const digit=mat(0xbe8060,.01,.59);
 const satin=mat(0xffffff,.083,.614,{vertexColors:true});
 const pad=mat(0x232e36,.016,.791);
 const wool=mat(0x233d55,.013,.89);
 // Верхняя часть двери попадает в поле зрения при переводе взгляда
 // на пост и в боковое зеркало. Сторону водителя оставляем шире у локтя.
 for(const s of sides){
   const door=group(body,s*(s>0?.661:.592),0,0);
   const cap=new T.RoundedBoxGeometry(.081,.07,.927,lite?1:2,.016);
   const edge=cap.attributes.position;
   for(let i=0;i<edge.count;i++){
     const x=s*edge.getX(i),y=edge.getY(i),z=edge.getZ(i);
     cap.attributes.uv.setXY(i,z*3.1,.474+2*x+2.18*(y-.035));
   }
   mesh(door,cap,trim,s*.032,.912,.034);
   box(door,rubber,s*.071,.946,.03,.013,.014,.904);
   cord(door,lining,[[-s*.009,.92,-.394],[-s*.01,.92,.032],[-s*.01,.921,.25],
     [-s*.01,.93,.381],[-s*.01,.93,.482]],.0021,4);
   const latch=group(door,-s*.012,.88,s>0?.36:.332);
   latch.rotation.x=-.112;
   box(latch,pad,0,0,0,.026,.076,.226,lite?0:.012);
   box(latch,ink,-s*.012,.002,0,.01,.057,.206,lite?0:.005);
   const handle=[[-s*.016,-.009,-.071],[-s*.033,-.006,-.066],[-s*.038,.006,.02],[-s*.036,.01,.055],[-s*.014,.008,.072]];
   cord(latch,alloy,handle,.0095,lite?6:10);
   if(!lite)cord(latch,lining,handle.map(([x,y,z])=>[x-s*.0056,y+.007,z]),.0013,4);
   box(latch,ink,-s*.022,.006,.086,.013,.036,.018);
   box(latch,bead,-s*.029,.01,.086,.001,.019,.008);
   // Клавиши на наклонной подставке с отдельной передней кромкой.
   const deck=group(door,-s*.022,.777,s>0?.369:.333);
   deck.rotation.x=-.116;
   box(deck,knit,0,0,0,.085,.047,.205,lite?0:.015);
   box(deck,ink,-s*.005,.022,0,.06,.008,.18,lite?0:.004);
   for(const z of (s>0?[-.035,.035]:[0]))for(const x of (s>0?[-.014,.014]:[0])){
     const rocker=group(deck,x-s*.005,.028,z);rocker.rotation.x=.114;
     box(rocker,pad,0,0,0,.024,.011,.052);
     box(rocker,lining,0,.006,-.019,.02,.001,.003);
     if(!lite)cord(rocker,seam,[[-.006,.006,.009],[-.006,.006,-.003],[.006,.006,-.004],[.006,.006,.009]],.00074,3);
   }
   if(!lite){
     cord(door,pad,[[0,.708,-.154],[-s*.015,.7,.122],[-s*.023,.721,.223],[-s*.03,.775,.312]],.023,8);
     cord(door,seam,[[-s*.013,.727,-.154],[-s*.03,.717,.122],[-s*.038,.738,.223],[-s*.045,.792,.312]],.001,4);
   }
 }
 if(lite){
   // Один общий материал для вязки и саржи, без рельефных карт на телефоне.
   const swatch=texture(256,192,(c,w,h)=>{
     const rnd=random(291),a=c.createImageData(w,h);
     const dyed=winter?[49,86,117]:[86,134,160],hem=[35,61,85];
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       const i=(y*w+x)*4,rib=y>=h/2;
       const n=.85+.16*rnd()+(rib?.17*Math.cos(x*pi*.25+.2*Math.sin(y*1.72)):
         .064*Math.sin((x+y)*pi*.5)+.043*Math.cos((x-2*y)*pi*.25));
       const dye=rib?hem:dyed;
       for(let ch=0;ch<3;ch++)a.data[i+ch]=dye[ch]*n;
       a.data[i+3]=255;
     }
     c.putImageData(a,0,0);
   });
   swatch.wrapS=T.RepeatWrapping;swatch.repeat.x=3;
   softCloth=mat(0xffffff,.018,.88,{map:swatch});
 }else{
   const rib=texture(384,144,(ctx,w,h)=>{
     // Обе дужки петли в рубчике наклонены в разные стороны.
     // Канавки и светлая нить делят одну карту на шапке, манжетах и вороте.
     const rnd=random(825),a=ctx.createImageData(w,h);
     for(let i=0;i<w;i++)for(let j=0;j<h;j++){
       const x=pi*i/6+.19*Math.sin(j*pi/18),y=pi*j/4;
       const loop=Math.cos(2*x-.63*Math.sin(y)-.24*Math.cos(2*y));
       const ridge=Math.cos(x+.28*Math.sin(y));
       const q=197+28*ridge+18*loop+9*Math.sin(y)*Math.cos(x)+39*rnd();
       const p=(j*w+i)*4;
       a.data[p]=q-2;a.data[p+1]=q;a.data[p+2]=q+2;a.data[p+3]=255;
     }
     ctx.putImageData(a,0,0);
   });
   rib.wrapS=T.RepeatWrapping;rib.repeat.x=3;
   Object.assign(wool,{map:rib,bumpMap:rib,bumpScale:.00079});
 }
 {
   // Кисть и фаланги имеют разную развёртку. Ногтевая пластинка лежит
   // на подушечке последней фаланги, без выступающих отдельных мешей.
   for(const m of (lite?[digit]:[skin,digit])){
     const fingers=m===digit,rnd=random(fingers?412:201);
     const pores=texture(lite?80:160,lite?112:224,(ctx,w,h)=>{
       const a=ctx.createImageData(w,h);
       for(let j=0;j<h;j++)for(let i=0;i<w;i++){
         const u=i/w-.5,y=1-j/h;
         const x=u+.006*Math.sin(y*18);
         const bone=Math.pow(Math.cos(x*pi),4);
         const pore=226+23*rnd()+4*Math.sin(91*x+6*Math.cos(23*y));
         let vein=0,flush=0,blue=0;
         if(fingers){
           for(const c of [.32,.59]){
             const d=(y-c)+.027*Math.cos(x*16)+.004*Math.sin(x*77);
             flush+=bone*Math.exp(-d*d*245);
             vein+=bone*Math.exp(-d*d*1200)*(15+19*Math.cos(d*330));
           }
           // Тень между пальцами и розоватая зона на подушечке.
           vein+=(23+9*(1-y))*(1-bone);
           flush+=.63*(1-bone)*Math.exp(-((y-.82)**2)*72);
         }else{
           const dorsum=Math.exp(-((u+.25)**2)*35);
           const trunk=u+.28+.04*Math.sin(5.4*y-.62)+.0065*Math.sin(16*y);
           const fork=trunk+.185*(y-.52);
           blue=(Math.exp(-trunk*trunk*3160)+Math.exp(-fork*fork*6590)*Math.max(0,2*y-1))
             *Math.sin(y*pi);
           const tendon=4.2*pi*Math.cos(2*pi*u)+.36*Math.sin(5*y);
           vein=3*Math.sin(u*8*pi+Math.sin(y*10))+dorsum*(7*Math.cos(tendon)*y+9*blue)
             +40*Math.max(0,1-y*3.1);
           flush=dorsum*Math.pow(y,3)*(.72+.6*Math.cos(tendon));
         }
         const n=(j*w+i)*4;
         a.data[n]=pore-vein*.61-16*blue;
         a.data[n+1]=pore-vein-14*flush;
         a.data[n+2]=pore-vein*.79-8*flush+4*blue;
         a.data[n+3]=255;
       }
       ctx.putImageData(a,0,0);
       if(!fingers){
         // Короткий пушок на тыле кисти, несколько веснушек у запястья.
         for(let q=0;q<136;q++){
           const x=13+rnd()*54,y=55+rnd()*142;
           ctx.lineWidth=.34+rnd()*.44;
           ctx.strokeStyle=q%7?'#512c192f':'#78331b4d';
           ctx.beginPath();ctx.moveTo(x,y);
           ctx.quadraticCurveTo(x+2,y-2,x+rnd()*4,y-2-rnd()*8);ctx.stroke();
         }
         for(let q=0;q<16;q++){
           ctx.fillStyle='#80402d4a';ctx.beginPath();
           ctx.ellipse(20+rnd()*33,41+rnd()*103,.5+rnd()*.69,.7+rnd()*1.5,0,0,2*pi);ctx.fill();
         }
       }
       if(fingers){
         if(lite)ctx.scale(.5,.5);
         const film=ctx.createLinearGradient(0,7,0,52);
         film.addColorStop(0,'#fffef7');film.addColorStop(.14,'#fffbee');
         film.addColorStop(.21,'#fff6ed');film.addColorStop(.86,'#fff1e0');film.addColorStop(1,'#ffd9cf');
         ctx.beginPath();ctx.moveTo(58,15);
         ctx.bezierCurveTo(58,6,102,6,102,15);
         ctx.bezierCurveTo(100,30,99,49,80,49);
         ctx.bezierCurveTo(61,49,60,30,58,15);
         ctx.closePath();ctx.fillStyle=film;ctx.fill();
         ctx.lineWidth=1.1;ctx.strokeStyle='#8442396a';ctx.stroke();
         ctx.clip();
         ctx.fillStyle='#fffbec85';ctx.beginPath();ctx.ellipse(80,48,13,5,0,0,pi*2);ctx.fill();
         for(let q=0;q<22;q++){
           ctx.fillStyle=rnd()>.5?'#fffbef48':'#b9817812';
           ctx.fillRect(58+q*2,9,.7,36);
         }
       }
     });
     Object.assign(m,{map:pores,...(lite?{}:{bumpMap:pores,bumpScale:.00046})});
   }
 }
 if(!lite){
   const weave=texture(256,256,(c,w,h)=>{
     const rnd=random(7072),a=c.createImageData(w,h);
     for(let j=0;j<h;j++)for(let i=0;i<w;i++){
       const t=pi/2*(i+j+.1*Math.sin(j*pi/8));
       const dye=8*Math.sin(i*pi/32+.08*Math.sin(j*pi/8))*Math.sin(j*pi/32);
       const yarn=219+dye+10*Math.sin(t)+8*Math.cos(i*pi/2)*Math.sin(j*pi/2)+27*rnd();
       const p=(j*w+i)*4;
       a.data[p]=yarn-4;a.data[p+1]=yarn;a.data[p+2]=yarn+2;a.data[p+3]=255;
     }
     c.putImageData(a,0,0);
   });
   weave.wrapS=weave.wrapT=T.RepeatWrapping;
   weave.repeat.set(3,2);
   Object.assign(fabric,{map:weave,bumpMap:weave,bumpScale:.00058,vertexColors:true});
   // Износ боковой поддержки, кант и строчки на кожаных подголовниках.
   for(const s of sides){
     const x=.344*s;
     for(const a of sides){
       cord(body,seam,[[x+.2*a,.668,-.107],[x+.2*a,.83,-.124],[x+.2*a,1.084,-.149]],.0025,4);
       cord(body,pad,[[x+.111*a,1.145,-.191],[x+.125*a,1.213,-.195],[x+.115*a,1.302,-.215]],.002,4);
       blob(body,pad,x+.208*a,.862,-.133,.056,.195,.065,17);
     }
     box(body,pad,s*.699,.851,-.068,.037,.081,.58);
     cord(body,alloy,[[s*.67,.854,.094],[s*.658,.868,.033],[s*.665,.857,-.074]],.005,5);
     box(body,ink,s*.63,1.25,-.382,.064,.133,.061,.01);
     box(body,zinc,s*.618,1.241,-.356,.058,.022,.021);
     box(body,knit,s*.322,1.425,.212,.405,.036,.16,.012);
   }
   box(body,pad,0,1.419,.28,.036,.108,.028);
 }
 // Приборы видны из глаз водителя. Статичная карта шкал и цифр общая
 // для всех скоростей. На каждом шаге меняются только три числа.
 const gauges=group(man,0,.962,.463);
 gauges.rotation.x=.398;
 const dial=texture(lite?512:1024,lite?256:512,(ctx,w,h)=>{
   ctx.scale(w/256,h/128);
   const surround=ctx.createLinearGradient(0,0,0,96);
   surround.addColorStop(0,'#1c303e');surround.addColorStop(.51,'#07101b');surround.addColorStop(1,'#111f28');
   ctx.fillStyle=surround;ctx.fillRect(0,0,256,128);
   ctx.textAlign='center';ctx.textBaseline='middle';
   for(const x of [49,207]){
     const gauge=ctx.createRadialGradient(x,48,3,x,48,47);
     gauge.addColorStop(0,'#142433');gauge.addColorStop(.68,'#09131d');gauge.addColorStop(.9,'#122434');gauge.addColorStop(1,'#030912');
     ctx.fillStyle=gauge;ctx.beginPath();ctx.arc(x,48,47,0,pi*2);ctx.fill();
     for(const [r,color,stroke] of [[45,'#243444',1.8],[44.3,'#628194',.5],[39.7,'#89dfed',.45]]){
       ctx.strokeStyle=color;ctx.lineWidth=stroke;
       ctx.beginPath();ctx.arc(x,48,r,pi*.755,pi*2.245);ctx.stroke();
     }
     ctx.fillStyle='#9ac3d7';ctx.font='bold 5px sans-serif';ctx.fillText(x===49?'×1000':'км/ч',x,65);
     const count=x===49?40:45;
     for(let i=0;i<=count;i++){
       const a=(i/count-.5)*4.72,major=i%5===0,red=x===49&&i>=32;
       ctx.save();ctx.translate(x,48);ctx.rotate(a);
       ctx.fillStyle=red?'#ff8b67':major?'#d9f9ff':'#83bfd9';
       ctx.fillRect(major?-.57:-.32,-42.7,major?1.14:.64,major?6.6:2.7);ctx.restore();
       if(major){
         ctx.font='bold 6.8px sans-serif';ctx.fillStyle=red?'#ff9973':'#d4f1ff';
         ctx.fillText(String(x===49?i/5:i*4),x+29*Math.sin(a),48-29*Math.cos(a));
       }
     }
   }
   ctx.fillStyle='#90cec9';ctx.font='bold 8px sans-serif';ctx.fillText('КМ/Ч',128,61);
   ctx.fillStyle='#8de4ef';ctx.fillRect(104,69,48,.6);
   ctx.fillStyle='#d3f0ff';ctx.font='bold 13px sans-serif';ctx.fillText('D',128,80);
   ctx.fillStyle='#3facbd';ctx.fillRect(102,79,16,.68);ctx.fillRect(138,79,16,.68);
   // Указатели уровня топлива и прогрева, без мигающих предупреждений.
   for(const x of [49,207]){
     ctx.font='bold 5px sans-serif';ctx.fillStyle='#97ccde';
     ctx.fillText(x===49?'C':'E',x-17,80);ctx.fillText(x===49?'H':'F',x+17,80);
     for(let j=0;j<10;j++){
       ctx.fillStyle=j<(x===49?5:7)?'#6fc8d7':'#24394a';ctx.fillRect(x-13+2.7*j,78,1.9,4);
     }
   }
   ctx.fillStyle='#1a2e3d';ctx.fillRect(0,96,256,32);
   ctx.fillStyle='#f3ffff';ctx.font='bold 30px sans-serif';
   for(let j=0;j<10;j++)ctx.fillText(String(j),12+j*24,113);
 });
 const readings=new T.Vector3(-2.36+4.72*.78/8,-2.36,0);
 const face=new T.ShaderMaterial({toneMapped:false,uniforms:{dial:{value:dial},readings:{value:readings}},
   vertexShader:`
    varying vec2 p;
    void main(){
      p=vec2(uv.x*256.,(1.-uv.y)*96.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    uniform sampler2D dial;
    uniform vec3 readings;
    varying vec2 p;
    void main(){
      vec2 tex=p;
      vec2 digit=p-vec2(116.,20.);
      if(abs(digit.x-12.)<11.9&&abs(digit.y-16.)<15.9)tex=digit+vec2(readings.z*24.,96.);
      vec3 rgb=texture2D(dial,vec2(tex.x/256.,1.-tex.y/128.)).rgb;
      float angle=p.x<128.?readings.x:readings.y;
      vec2 axis=vec2(sin(angle),-cos(angle));
      vec2 from=p-vec2(p.x<128.?49.:207.,48.);
      float along=dot(from,axis);
      float side=abs(dot(from,vec2(axis.y,-axis.x)));
      float mask=(1.-smoothstep(.72,1.51,side+.008*along))*smoothstep(-7.,-6.,along)*(1.-smoothstep(37.,38.,along));
      rgb=mix(rgb,vec3(1.,.29,.043),mask);
      float hub=length(from);
      rgb=mix(rgb,vec3(.44,.67,.8),1.-smoothstep(3.,3.8,hub));
      rgb=mix(rgb,vec3(.015,.031,.046),1.-smoothstep(2.,2.8,hub));
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`});
 face.addEventListener('dispose',()=>dial.dispose());
 const screen=mesh(gauges,new T.PlaneGeometry(.266,.1),face,0,0,0);
 screen.rotation.y=pi;screen.castShadow=false;screen.receiveShadow=false;
 // Заглублённая окантовка и мягкий козырёк не перекрывают цифры.
 box(gauges,ink,0,0,.044,.298,.128,.081,lite?0:.016);
 box(gauges,knit,0,.059,-.012,.291,.014,.052,lite?0:.006);
 box(gauges,pad,0,-.055,0,.284,.01,.024,lite?0:.004);
 for(const side of sides)box(gauges,pad,side*.138,0,0,.01,.11,.016,lite?0:.004);
 if(!lite)cord(gauges,lining,[[-.128,.053,-.037],[0,.053,-.037],[.128,.053,-.037]],.00125);
 // На боковых дефлекторах створки слегка развёрнуты к окнам.
 box(body,ink,0,.93,.423,.372,.099,.063,lite?0:.012);
 for(const s of sides){
   for(const edge of [true,false]){
     const vent=group(body,s*(edge?.568:.093),edge?.904:.93,edge?.478:.398);
     if(edge)vent.rotation.y=s*.113;
     const w=edge?.115:.156;
     box(vent,zinc,0,0,0,w,.072,.026,lite?0:.009);
     box(vent,rubber,0,0,-.008,w-.008,.064,.017,lite?0:.006);
     for(let i=0;i<5;i++){
       const y=-.023+i*.0117;
       box(vent,pad,0,y,-.017,w-.017,.005,.014).rotation.x=.17;
       if(!lite)box(vent,lining,0,y+.002,-.024,w-.022,.001,.001);
     }
     if(!lite)for(const d of [-2,-1,0,1,2])box(vent,ink,d*w*.137,0,-.015,.002,.058,.004);
     box(vent,ink,0,.001,-.026,.032,.011,.014,lite?0:.003);
     box(vent,alloy,0,.002,-.034,.026,.003,.002);
   }
   // Два поворотных регулятора с насечками по кромке и индексами.
   const dial=group(body,s*.104,.834,.406);
   dial.rotation.z=s*.48;
   for(const [m,z,r,h] of [[zinc,.006,.032,.017],[pad,-.005,.028,.018],[ink,-.015,.021,.005]])
     cyl(dial,m,0,0,z,r,h,r,lite?12:24).rotation.x=pi*.5;
   box(dial,lining,0,.02,-.018,.003,.011,.002);
   if(!lite)for(let i=0;i<16;i++){
     const a=i*pi/8;
     box(dial,cushion,.0278*Math.sin(a),.0278*Math.cos(a),-.007,.003,.002,.012).rotation.z=-a;
   }
 }
 box(body,ink,0,.93,.386,.023,.042,.024,lite?0:.004);
 cord(body,bead,[[-.007,.926,.373],[0,.939,.373],[.007,.926,.373]],.0017);
 box(body,bead,0,.926,.373,.016,.003,.003);
 box(body,knit,0,.845,.413,.321,.079,.03,lite?0:.01);
 for(let i=-1;i<=1;i++){
   const x=i*.042;
   box(body,pad,x,.839,.394,.038,.026,.014,lite?0:.005);
   box(body,i===0?lining:knit,x,.846,.386,.011,.002,.002);
   if(!lite)for(let j=-1;j<=1;j++){
     const a=x+.005*j;
     cord(body,seam,[[a,.831,.387],[a-.001,.834,.387],[a+.001,.838,.387],[a,.842,.387]],.00065,3);
   }
 }
 const joint=(owner,...args)=>{const a=group(owner,...args);a.userData.dynamic=true;return a;};
 // Посадка на подушке с опорой пяток. Два звена каждой ноги сходятся в
 // колене, без масштабирования бедра при повороте носка между педалями.
 const legs=[],upLeg=v(0,1,0),shinLine=v(),kneePole=v(),hip=v(),ankle=v(),knee=v();
 for(const side of sides){
   const thigh=joint(man),shin=joint(man);
   const boot=side>0?group(man):joint(man);
   boot.position.set(side>0?.131:-.114,.394,.622);
   boot.rotation.set(-.51,.115,0,'YXZ');
   const folds=(owner,profile)=>loft(owner,pad,profile.map(([y,w,h=w],j)=>{
     const n=lite?8:14;
     return Array.from({length:n+1},(_,i)=>{
       const a=pi*2*i/n,crease=.0023*Math.sin(3*a+j*2)*Math.sin(j*pi/(profile.length-1));
       return [(w+crease)*Math.sin(a),y+crease,(h+crease)*Math.cos(a)];
     });
   }));
   folds(thigh,[[-.081,.018],[-.046,.077,.064],[.063,.079,.069],[.191,.069,.061],
     [.257,.067,.059],[.306,.064,.053],[.35,.061,.05],[.378,.059,.054],[.41,.054,.041],[.432,.001]]);
   folds(shin,[[-.051,.012],[-.028,.051],[.009,.063],[.043,.061],[.078,.065],
     [.132,.063],[.213,.05],[.28,.046],[.304,.05],[.334,.049],[.34,.001]]);
   // Единый силуэт ботинка с опорой на скруглённую пятку.
   const shoe=[[-.043,.005,.042,.049],[-.033,.036,.012,.099],[-.016,.045,-.002,.127],
     [.034,.046,-.006,.114],[.084,.044,.001,.083],[.146,.053,-.005,.071],
     [.198,.049,0,.063],[.218,.038,.007,.054],[.232,.008,.021,.037]];
   const n=lite?8:14;
   loft(boot,ink,shoe.map(([z,w,b,t])=>Array.from({length:n+1},(_,i)=>{
     const a=pi*2*i/n;
     return [w*Math.sin(a),b+(t-b)*(.5+.5*Math.cos(a)),z];
   })));
   if(!lite){
     for(const s of sides)cord(boot,rubber,shoe.map(([z,w,b,t])=>[s*w*.86,b+.015,z]),.004,4);
     for(let j=0;j<4;j++)cord(boot,pad,[[-.027,.1-j*.007,.052+j*.016],[.027,.099-j*.007,.059+j*.016]],.0022,4);
   }
   legs.push({side,thigh,shin,boot});
 }
 const pedals=[];
 for(const s of sides){
   const plate=joint(man,s>0?-.061:-.163,.626,.804);
   box(plate,ink,0,-.074,.016,.018,.158,.016);
   box(plate,rubber,0,-.153,0,s>0?.078:.053,.073,.014,.004).rotation.x=.32;
   if(!lite)for(let j=0;j<4;j++)box(plate,pad,0,-.174+j*.014,-.015+.004*j,s>0?.065:.041,.004,.004);
   pedals.push(plate);
 }
 function pedalWork(brake,gas,cross,weight,bob){
   pedals[0].rotation.x=-.106*gas;
   pedals[1].rotation.x=-.14*brake;
   for(const {side,thigh,shin,boot} of legs){
     if(side<0){
       const lift=4*cross*(1-cross);
       boot.rotation.set(-.503-.151*lift+.103*gas+.139*brake,-.29+.593*cross,-.041*lift,'YXZ');
     }
     boot.updateMatrix();
     hip.set(.079*side-.002*weight,.783-bob*.14,-.028+.003*weight);
     ankle.set(0,.082,.016).applyMatrix4(boot.matrix);
     const span=shinLine.subVectors(ankle,hip).length();
     shinLine.normalize();
     kneePole.set(-side*.087+(side<0?.037*cross:0),1,0);
     kneePole.addScaledVector(shinLine,-shinLine.dot(kneePole)).normalize();
     const along=(.376**2-.335**2+span*span)/(2*span);
     knee.copy(hip).addScaledVector(shinLine,along).addScaledVector(kneePole,Math.sqrt(Math.max(0,.376**2-along**2)));
     thigh.position.copy(hip);
     thigh.quaternion.setFromUnitVectors(upLeg,shinLine.subVectors(knee,hip).normalize());
     shin.position.copy(knee);
     shin.quaternion.setFromUnitVectors(upLeg,shinLine.subVectors(ankle,knee).normalize());
   }
 }
 // Профиль меняет толщину у каждого шва, на перегибах рукава и в зоне локтя.
 function sleeve(owner,m,rows,n=lite?8:18,wrinkle=0,cuff=false){
   const cloth=m===fabric;
   // В макросъёмке добавляем промежуточные сечения швов и неровную
   // линию складок. На слабом устройстве сохраняются только опорные.
   const sections=cloth&&!lite?new T.CatmullRomCurve3(rows.map(([y,x,z=x])=>v(y,x,z)))
     .getPoints((rows.length-1)*2).map(p=>p.toArray()):rows;
   const tones=[];
   const shell=loft(owner,m,sections.map(([y,rx,rz=rx,z=0],j)=>Array.from({length:n+1},(_,i)=>{
     const a=pi*2*i/n,phase=j/(sections.length-1);
     let fold=wrinkle*Math.sin(a*3+phase*12)*Math.sin(pi*phase);
     if(cloth&&!lite){
       const torso=rx>.1,weight=torso?.81:1;
       const bias=Math.sin(2*a+.63)*.011+.006*Math.cos(3*a+1);
       const t=(y+bias)*(torso?93:126)+Math.sin(a*3+phase*2);
       const crease=1.04*Math.sin(t)+.38*Math.cos(2*t+.45)+.29*Math.sin(a*8-t*.57);
       fold+=wrinkle*weight*crease*Math.sin(phase*pi);
       // Локальное затенение в глубине сборки, включая внутренний сгиб локтя.
       const elbow=cuff?Math.exp(-((y-.033)**2)*302):0;
       const shade=.97+.124*Math.tanh(fold*315)-elbow*Math.max(0,-Math.cos(a))*.18;
       tones.push(shade,shade,shade+.013);
     }
     if(cuff&&cloth&&y>.198)fold*=Math.max(0,(.214-y)/.016);
     const roll=cuff&&m===wool?.00174*Math.sin(2*a+.94)*Math.max(0,(y-.218)/.052):0;
     return [Math.sin(a)*(rx+fold),y+fold*.36+roll,z+Math.cos(a)*(rz+fold)];
   })));
   if(tones.length)shell.geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
   return shell;
 }
 const chest=joint(man,0,.759,0);
 const head=joint(chest,0,.444,.031);
 sleeve(chest,fabric,[[-.072,.174,.098],[-.036,.189,.111],[.042,.193,.125],[.053,.183,.126],
   [.075,.183,.116],[.097,.193,.123],[.175,.213,.137],[.237,.219,.124],[.267,.2,.11],
   [.289,.167,.086],[.304,.083,.061],[.31,.048,.045]],lite?12:36,.0034);
 // Переход от затылка к ключицам. Грудинно-ключично-сосцевидная
 // мышца идёт от уха вперёд и внутрь, кадык смещён к переднему краю.
 // Тени от подбородка и ворота уже в цвете вершин.
 {
   const n=lite?16:36,m=lite?5:15,rgb=[],c=new T.Color(),rnd=random(9361);
   const falloff=t=>Math.exp(-t*t);
   const rings=Array.from({length:m+1},(_,j)=>{
     const t=j/m,h=.293+t*.123;
     return Array.from({length:n+1},(_,i)=>{
       const a=2*pi*(i%n)/n,s=Math.sin(a),z=Math.cos(a);
       const throat=falloff((h-.349)/.012)*falloff((z-1)/.062);
       const cord=falloff((Math.acos(z)-(.083+t*1.67))/.212)*Math.sin(t*pi);
       const front=Math.max(0,z),fold=falloff((h-.341-.004*s)/.0038)*front;
       const neck=.056+.009*Math.cos(t*2*pi)+.0035*cord+.003*throat-.001*fold;
       const shade=.91+.115*cord-.13*fold+.068*throat+.035*rnd()
         -.37*falloff((h-.322)/.01)-(.35+.26*front)*falloff((h-.384)/.035);
       c.set(0xb47d60).multiplyScalar(shade);
       rgb.push(c.r,c.g,c.b);
       return [s*neck,h,.008+.005*t+z*(neck+.007)];
     });
   });
   const neck=loft(chest,satin,rings);
   neck.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 }
 sleeve(chest,wool,[[.256,.089,.092,.008],[.292,.078,.073,.008],[.316,.074,.074,.012],
   [.324,.071,.071,.014],[.327,.067,.067,.014],[.327,.061,.061,.014],[.322,.058,.055,.014]],lite?20:38,.001);
 for(const s of sides){
   const contour=points=>new T.CatmullRomCurve3(points.map(q=>v(...q))).getPoints(lite?8:15).map(q=>q.toArray());
   const flap=contour([[.005,.217,.151],[.06,.273,.13],[.088,.321,.068],[.077,.327,-.047],[0,.325,-.077]]);
   const folded=contour([[.025,.209,.144],[.112,.244,.124],[.136,.297,.06],[.09,.312,-.056],[0,.307,-.088]]);
   const segments=lite?3:5;
   loft(chest,wool,flap.map(([x,y,z],i)=>Array.from({length:segments+1},(_,j)=>{
     const t=j/segments,[X,Y,Z]=folded[i],puff=.008*Math.sin(pi*t);
     return [s*(x+(X-x)*t+puff*.44),y+(Y-y)*t+puff*.69,z+(Z-z)*t+puff];
   })),s<0);
   cord(chest,lining,flap.map(([x,y,z])=>[s*x,y,z+.001]),.0028,5);
   if(!lite){
     cord(chest,seam,folded.map(([x,y,z])=>[s*x,y,z+.001]),.0014,4);
     const yoke=[[s*.199,.249,.06],[s*.171,.245,.084],[s*.133,.238,.109],[s*.095,.231,.124],[s*.035,.222,.134]];
     cord(chest,knit,yoke,.0032);
     cord(chest,seam,yoke.map(([x,y,z])=>[x,y-.005,z]),.0009,4);
     const pocket=group(chest,s*.108,.161,.119);
     pocket.rotation.y=s*.375;
     box(pocket,fabric,0,0,0,.104,.082,.014,.006);
     box(pocket,knit,0,.031,.009,.104,.013,.008,.003);
     box(pocket,alloy,s*.036,.018,.014,.008,.024,.004,.001);
     box(pocket,ink,s*.036,.011,.016,.004,.007,.003);
     box(pocket,lining,0,.034,.013,.083,.001,.001);
   }
 }
 cord(chest,knit,[[0,-.041,.114],[0,.093,.132],[0,.17,.14],[0,.219,.134]],.007);
 cord(chest,alloy,[[0,.106,.14],[0,.177,.146],[0,.217,.138]],.002);
 box(chest,zinc,0,.21,.141,.012,.025,.006);
 // Направляющая на стойке неподвижна. Запас ремня уходит в паз
 // при наклоне корпуса и при повороте к окну проходной.
 box(man,pad,.274,1.232,-.411,.063,.137,.067,lite?0:.012);
 box(man,ink,.244,1.235,-.394,.097,.083,.061,lite?0:.011);
 box(man,knit,.244,1.23,-.361,.093,.017,.007);
 if(!lite)box(man,alloy,.241,1.212,-.358,.084,.005,.006);
 const strap=[[.216,.468,-.408],[.223,.369,-.208],[.212,.31,-.084],[.191,.298,.003],[.165,.279,.073],[.137,.25,.107],
   [.098,.215,.139],[.037,.156,.154],[-.058,.083,.14],[-.129,.039,.114],[-.209,-.016,.04],[-.236,-.07,-.016]];
 // Ремень огибает плечо всей шириной, а к стойке почти горизонтален.
 const web=strap.map(([x,y,z],i)=>{
   const a=[0,.03,.096,.29,.51,.73,.77,.84,.83,.62,.3,.04][i];
   return sides.map(s=>[x-s*.023*Math.cos(a),y+s*.023*Math.sin(a),z+.001]);
 });
 loft(chest,ink,web);
 for(let i=0;i<2;i++){
   const edge=web.map(row=>row[i]);
   cord(chest,pad,edge,.0017,4);
   if(!lite)cord(chest,seam,edge.map(([x,y,z],j)=>[x*.948+.052*strap[j][0],
     y*.948+.052*strap[j][1]+.0007,z+.0008]),.00048,3);
 }
 box(man,iron,-.232,.721,0,.043,.071,.061);
 box(man,bead,-.232,.759,.007,.036,.008,.043);
 // Вязаная шапка со вторым слоем на отвороте. Волосы и лицо строятся общим модулем.
 if(winter){
   // Край приподнят над бровями, уходит за уши. Четыре клина
   // стягиваются к макушке. У всех деталей одна и та же линия посадки.
   const cap=(a,y,rx,rz)=> {
     const t=Math.max(0,(y-.078)/.065),off=Math.sin(a*2+.8)*.0019;
     const tuck=Math.pow(Math.cos(2*a+.78+t*.17),22)*Math.sin(t*pi);
     const fold=(.0014*Math.sin(5*a+44*y)+off-.0048*tuck)*Math.min(1,rx/.017);
     return [(rx+fold)*Math.sin(a)-.011*t*t,
       y+(.0061*(Math.cos(a)-1)+.0027*Math.sin(a)+off-.0014)*(1-t)-.002*tuck,
       (rz+fold)*Math.cos(a)-.009-.021*t*t];
   };
   const knitCap=(rows,n)=>loft(head,wool,rows.map(row=>
     Array.from({length:n+1},(_,i)=>cap(i*2*pi/n,...row))));
   knitCap([[.047,.098,.111],[.078,.101,.114],[.09,.098,.111],[.104,.088,.101],
     [.12,.071,.084],[.132,.05,.06],[.14,.026,.031],[.143,.007,.008],[.143,0,0]],lite?20:42);
   knitCap([[.041,.09,.104],[.042,.099,.111],[.046,.104,.116],[.053,.105,.118],
     [.069,.104,.117],[.076,.103,.116],[.081,.099,.112],[.082,.094,.106]],lite?20:42);
   if(!lite){
     for(let i=0;i<96;i++){
       const a=pi*2*i/96;
       cord(head,i%3?knit:coat,[cap(a-.003,.046,.104,.116),
         cap(a+.002,.059,.105,.118),cap(a,.076,.103,.116)],.00085,3);
     }
     for(const edge of [[.046,.104,.116],[.076,.103,.116]]){
       cord(head,knit,Array.from({length:35},(_,i)=>cap(pi*i/17,...edge)),.00125,4);
     }
   }
   const patch=group(head,0,.061,.109);
   patch.rotation.z=.034;
   box(patch,pad,0,0,0,.033,.024,.004);
   for(const x of [-.007,0,.007])box(patch,bead,x,.001,.002,.003,.012,.002).rotation.z=-.49;
   if(!lite)for(const y of [-.009,.009])box(patch,seam,0,y,.002,.028,.00054,.00084);
 }
 // Тонкая дужка и литой мост. Прозрачная зона линз оставляет глаза читаемыми.
 for(const s of sides){
   const frame=mesh(head,new T.TorusGeometry(.0265,.00149,lite?4:6,lite?18:40),ink,s*.035,-.001,.099);
   frame.scale.y=.74;frame.rotation.y=.176*s;
   cord(head,ink,[[s*.061,.003,.094],[s*.077,.004,.052],[s*.09,.007,.006],[s*.09,.001,-.017]],.0019,4);
   if(!lite){
     box(head,zinc,s*.062,.004,.094,.007,.003,.003);
     // Фаска на заушнике и светлая головка винта у шарнира.
     cord(head,zinc,[[s*.063,.005,.089],[s*.066,.005,.082],[s*.068,.005,.077]],.00067,4);
     blob(head,alloy,s*.063,.004,.0955,.00089,.00089,.00029,7);
     cord(head,zinc,[[s*.009,-.005,.104],[s*.011,-.008,.101],[s*.011,-.012,.098]],.00068,4);
     blob(head,ink,s*.011,-.012,.098,.0013,.0033,.0018,9).rotation.z=.34*s;
     cord(head,zinc,[[s*.02,.015,.103],[s*.032,.0187,.101],[s*.041,.0172,.1]],.0006,3);
   }
 }
 cord(head,ink,[[-.01,.003,.104],[0,.008,.11],[.01,.003,.104]],.002,5);
 // Руки держатся за обод. Пальцы строятся по изогнутым фалангам от суставов до кончиков.
 const hub=group(man,0,.949,.335);hub.rotation.x=.417;
 const steer=joint(hub);
 const radius=.159;
 // Мелкая перфорация, канавка и перекрёстная стяжка из одной
 // повторяемой полосы. Стежки не требуют отдельных объектов.
 const bandSize=lite?128:256;
 const leather=texture(bandSize,bandSize,(c,w,h)=>{
   const rnd=random(838);
   const img=c.createImageData(w,h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const n=(j*w+i)*4;
     const a=20+17*rnd()+4*Math.cos(2*pi*(8*j+33*i)/w);
     img.data[n]=a-7;img.data[n+1]=a;img.data[n+2]=a+7;img.data[n+3]=255;
   }
   c.putImageData(img,0,0);
   c.scale(w/256,h/256);c.lineCap='round';
   for(let j=0;j<20;j++)for(let i=0;i<16;i++){
     c.fillStyle='#070d1675';c.beginPath();c.arc(i*16+4+(j%2)*8,j*12.8,2.1,0,pi*2);c.fill();
   }
   c.fillStyle='#070a11';c.fillRect(0,91,256,7);
   for(let i=-1;i<12;i++){
     const x=i*256/12;
     for(const side of [-1,1]){
       c.beginPath();c.moveTo(x,94-side*7);c.lineTo(x+15,94+side*7);
       c.strokeStyle='#05090d';c.lineWidth=5.8;c.stroke();
       c.strokeStyle=side>0?'#99afbc':'#65798c';c.lineWidth=3.1;c.stroke();
     }
   }
 });
 leather.wrapS=T.RepeatWrapping;leather.repeat.x=10;
 const leatherGrip=mat(0xffffff,.025,.584,{map:leather,...(lite?{}:{bumpMap:leather,bumpScale:.0013})});
 mesh(steer,new T.TorusGeometry(radius,.0167,lite?10:16,lite?48:96),leatherGrip);
 cyl(hub,pad,0,0,.105,.039,.181,.045,12).rotation.x=pi*.5;
 blob(steer,ink,0,-.004,0,.071,.061,.041,lite?9:17);
 ring(steer,alloy,0,0,-.041,.019,.004,12);
 ring(steer,blue,0,0,-.044,.016,.004,12);
 box(steer,alloy,0,0,-.046,.011,.002,.003).rotation.z=pi/4;
 for(const s of sides){
   box(steer,ink,s*.092,-.008,0,.125,.043,.028).rotation.z=s*.102;
   box(steer,ink,s*.028,-.091,0,.024,.135,.022).rotation.z=s*.094;
   if(!lite){
     cord(steer,alloy,[[s*.127,-.025,-.014],[s*.066,-.03,-.021],[s*.039,-.049,-.015],[s*.033,-.136,-.013]],.0033);
     // Клавиши на спицах поворачиваются с рулём, подрулевые рычаги
     // закреплены на неподвижном кожухе колонки.
     for(const j of [0,1,2]){
       const x=s*(.079+j*.015),y=-.008+j*.0015;
       box(steer,pad,x,y,-.017,.0125,.015,.006);
       if(j===1){
         box(steer,lining,x,y,-.0205,.0055,.0012,.001);
         if(s>0)box(steer,lining,x,y,-.0205,.0012,.0055,.001);
       }else{
         const tip=s*(j-1)*.0015;
         cord(steer,lining,[[x-tip,y+.0025,-.0205],[x+tip,y,-.0205],[x-tip,y-.0025,-.0205]],.00065,4);
       }
     }
     cord(hub,ink,[[s*.026,-.012,.086],[s*.089,-.005,.087],[s*.128,.014,.08],[s*.181,.021,.079]],.008,8);
     const lever=group(hub,s*.169,.02,.079);lever.rotation.z=s*.117;
     cyl(lever,pad,0,0,0,.014,.061,.012,16).rotation.z=pi/2;
     for(const u of [-.013,.014])cyl(lever,ink,s*u,0,0,.0144,.002,.0144,16).rotation.z=pi/2;
     box(lever,seam,s*.004,0,-.013,.007,.0015,.001);
   }
 }
 // Каждая кисть следует за рулём, локти вычисляются из геометрии плеча и предплечья.
 const arms=[];
 for(const s of sides){
   const grip=group(steer);grip.rotation.z=s*.301;
   // Граница объединения геометрии проходит по кисти. Иначе при
   // повороте запястья пальцы запекаются на ободе и отрываются от ладони.
   const hand=lite?group(grip,s*radius,0,0):joint(grip,s*radius,0,0);
   // Непрерывная поверхность запястья, пясти и костяшек. Сечение
   // у манжеты наклонено к предплечью и сужается к основаниям пальцев.
   const palm=[
     [-.079,-.04,.024,.014,.013,.93],[-.071,-.033,.024,.026,.027,.79],
     [-.058,-.023,.024,.032,.031,.65],[-.048,-.011,.023,.032,.036,.48],
     [-.038,-.004,.022,.032,.043,.31],[-.029,-.001,.023,.027,.043,.17],
     [-.024,.001,.025,.024,.041,.08],[-.018,.001,.028,.019,.04,0]
   ];
   const subdivisions=lite?4:6,slices=8*subdivisions+4;
   const contour=palm.map(([z,y,x,rx,ry,angle],j)=>Array.from({length:slices+1},(_,i)=>{
     const a=pi*2*i/slices,b=ry*Math.cos(a);
     const knuckles=-.00245*Math.max(0,Math.sin(a))*Math.cos(313*b+.3)*Math.sin(j*.31);
     return [s*(x+rx*Math.sin(a)+knuckles),y-b*Math.cos(angle),z+b*Math.sin(angle)];
   }));
   // Каждая фаланга начинается на общей с пястью кромке. Промежутки
   // между соседними пальцами замыкаются одной перемычкой под суставом.
   const levels=[-.036,-.0188,0,.019,.0392];
   const wedges=levels.map((y,i)=>[-1,0,1].map(q=>[
     s*(.029+q*.007-(i===0?.002:0)), y+(i===0?-1:i===4?1:0)*.001*(1-q*q),
     -.007-.0016*Math.abs(2-i)+.001*(1-q*q)
   ]));
   const span=(j,side)=>Array.from({length:subdivisions-1},(_,i)=>{
     const u=(i+1)/subdivisions,a=wedges[j][1+side],b=wedges[j+1][1+side];
     const arch=Math.sin(u*pi);
     return [a[0]+u*(b[0]-a[0])+s*side*arch*(side>0?.006:.003),
       a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2])+.0017*arch];
   });
   const boundary=[wedges[0][1],wedges[0][2]],bases=[],inner=[];
   for(let j=0;j<4;j++){
     const outside=span(j,1);
     inner.push(span(j,-1).reverse());
     boundary.push(...outside,wedges[j+1][2]);
     const loop=[...wedges[j],...outside,...wedges[j+1].slice().reverse(),...inner[j]];
     bases.push([...loop.slice(-subdivisions/2),...loop.slice(0,-subdivisions/2)]);
   }
   boundary.push(wedges[4][1],wedges[4][0]);
   for(let j=3;j>=0;j--)boundary.push(...inner[j],wedges[j][0]);
   boundary.push(boundary[0]);
   for(const j of [6,7]){
     const f=j===7?.64:.23;
     contour[j].forEach((q,i)=>{
       q[0]+=f*(boundary[i][0]-q[0]);q[1]+=f*(boundary[i][1]-q[1]);
       q[2]+=f*(boundary[i][2]+.01);
     });
   }
   contour.push(boundary);
   const junctions=new Map();
   function meet(point,normals,index){
     if(!junctions.has(point))junctions.set(point,[]);
     junctions.get(point).push([normals,index]);
   }
   // У основания большого пальца вырезаем участок пясти и продолжаем
   // граничное кольцо фалангой. В обоих разрешениях это единый силуэт.
   const middle=Math.round(slices*2/3),extent=lite?2:3,start=middle-extent,end=middle+extent;
   const socket=[];
   for(let i=middle;i>start;i--)socket.push([6,i]);
   for(let j=6;j>2;j--)socket.push([j,start]);
   for(let i=start;i<end;i++)socket.push([2,i]);
   for(let j=2;j<6;j++)socket.push([j,end]);
   for(let i=end;i>middle;i--)socket.push([6,i]);
   const palmSurface=loft(hand,lite?digit:skin,contour,s<0);
   const palmGeo=palmSurface.geometry,indices=[],fingers=[];
   for(let j=0;j<contour.length-1;j++)for(let i=0;i<slices;i++){
     if(j>=2&&j<6&&i>=start&&i<end)continue;
     const a=6*(j*slices+i);
     for(let q=0;q<6;q++)indices.push(palmGeo.index.getX(a+q));
   }
   palmGeo.setIndex(indices);palmGeo.computeVertexNormals();
   boundary.forEach((point,i)=>meet(point,palmGeo.attributes.normal,(contour.length-1)*(slices+1)+i));
   if(lite){
     // Ладонь и фаланги используют общий атлас без добавочного вызова отрисовки.
     const uv=palmGeo.attributes.uv;
     for(let i=0;i<uv.count;i++)uv.setXY(i,.23+.54*uv.getX(i),.01+.235*uv.getY(i));
   }else if(s<0){
     // Небольшой сдвиг поверхностного рисунка на второй руке.
     const uv=palmGeo.attributes.uv;
     for(let i=0;i<uv.count;i++)uv.setXY(i,.044+.903*uv.getX(i),.021+.97*uv.getY(i));
   }
   // Большой палец входит с тыла. Остальные четыре обхватывают обод
   // спереди. Сечения уплощаются у руля и расходятся над суставами.
   function finger(pts,r,loop){
     const thumb=!loop;
     const edge=loop||socket.map(([row,col])=>contour[row][col]);
     const track=new T.CatmullRomCurve3(pts.map(([x,y,z])=>v(x,y,z)));
     const steps=thumb?(lite?11:19):(lite?16:23),n=edge.length,dir=thumb?-1:1;
     const rings=[],axisT=[];
     for(let j=0;j<=steps;j++){
       // Плотнее распределяем те же кольца по дуге подушечки.
       // Координаты текстуры следуют за дугой, чтобы ноготь не тянулся к торцу.
       const u=j/steps,f=Math.max(0,(u-.72)/.28);
       const t=u+.27*f*f*(1-f);
       axisT.push(t);
       const pos=track.getPointAt(t),axis=track.getTangentAt(t);
       const outer=v(dir*axis.z,0,-dir*axis.x).normalize();
       const across=v().crossVectors(axis,outer).normalize();
       const bulge=1.11-.219*t+.093*Math.exp(-((t-.302)**2)*604)
         +.086*Math.exp(-((t-.598)**2)*309)-.058*Math.sin(t*5*pi);
       const root=thumb?1+.24*Math.exp(-((t-.18)**2)*17):1+.04*Math.exp(-((t-.196)**2)*40);
       const endCap=thumb?.192:.15;
       const cap=root*Math.sqrt(Math.max(0,1-Math.max(0,(t-1+endCap)/endCap)**2));
       const height=r*bulge*cap,width=r*(1.096-.237*t-.048*Math.cos(5.89*pi*t))*cap;
       rings.push(Array.from({length:n+1},(_,i)=>{
         const angle=pi*(2*i/n-1),c=Math.cos(angle);
         const pad=c<0?.86:t>.74?1.155-.17*c:1;
         const p=pos.clone().addScaledVector(outer,c*height*pad).addScaledVector(across,width*Math.sin(angle));
         if(t<.25){
           return [s*p.x,p.y,p.z].map((x,h)=>x+(edge[i%n][h]-x)*(1-t/.25)**2);
         }
         return [s*p.x,p.y,p.z];
       }));
     }
     const surface=loft(hand,digit,rings,s<0);
     fingers.push({surface,axisT,cols:n+1,thumb});
     const attrs=surface.geometry.attributes;
     const tip=attrs.normal;
     for(let i=0;i<=n;i++)meet(edge[i%n],tip,i);
     if(thumb)for(let i=0;i<n;i++){
       const [row,col]=socket[i];
       meet(edge[i],palmGeo.attributes.normal,row*(slices+1)+col);
     }
     for(let j=0;j<=steps;j++)for(let i=0;i<=n;i++){
       const blend=Math.min(1,axisT[j]/.36);
       attrs.uv.setXY(j*(n+1)+i,.5+(i/n-.5)*(.35+.65*blend),axisT[j]);
     }
     const tangent=track.getTangent(1);
     for(let i=steps*(n+1);i<tip.count;i++)tip.setXYZ(i,s*tangent.x,tangent.y,tangent.z);
   }
   for(let j=0;j<4;j++){
     const y=[.0292,.0095,-.0099,-.0269][j],r=[.0101,.0103,.0095,.0085][j];
     const fan=[.0015,.0005,-.001,-.001][j],end=[-.003,-.012,-.004,.009][j];
     const d=[.001,.002,.001,-.0025][j],z=j===3?-.006:0;
     finger([[.030,y,-.01+z*.5],[.031+d,y,.002+z],
       [.026+d,y+fan,.015+z*.5],[.015,y+fan,.023],[.002,y+fan,.025],
       [-.012,y+fan,.023+j*.00048],[-.021,y+fan,.016],[-.024,y+fan,.012],[-.0235,y+fan,end-.009]],r,bases[3-j]);
   }
   finger([[0,.015,-.037],
     [-.012,.022,-.032],[-.023,.031,-.024],[-.027,.039,-.019],[-.028,.045,-.009],
     [-.025,.047,.003]],.0137);
   const total=v(),part=v();
   for(const owners of junctions.values()){
     total.set(0,0,0);
     for(const [normals,i] of owners)total.add(part.fromBufferAttribute(normals,i));
     if(total.lengthSq()<.001)continue;
     total.normalize();
     for(const [normals,i] of owners)normals.setXYZ(i,total.x,total.y,total.z);
   }
   // Три малых движения хвата. Кончики распрямляются по касательной
   // к ободу. Общая с ладонью кромка имеет нулевой вес во всех позах.
   // Все фаланги одной руки отрисовываются за один вызов на обоих профилях.
   const surfaces=fingers.map(f=>f.surface);
   if(lite)surfaces.unshift(palmSurface);
   const digits=T.mergeGeometries(surfaces.map(o=>o.geometry));
   const count=digits.attributes.position.count;
   const deltas=Array.from({length:3},()=>new T.BufferAttribute(new Float32Array(count*3),3));
   let startAt=lite?palmGeo.attributes.position.count:0;
   for(const [j,{surface,axisT,cols,thumb}] of fingers.entries()){
     const shift=deltas[thumb?0:j<2?1:2];
     for(let row=1;row<axisT.length;row++){
       const u=axisT[row],f=u*u*(3-2*u);
       const reach=thumb?.0061:[.0068,.0043,.0039,.0065][j];
       const lift=thumb?.005:j===0?.0015:j===3?-.0017:0;
       const dx=-s*reach*f*(thumb?.84:.74);
       const dz=reach*f*(thumb?-.26:1.04);
       for(let col=0;col<cols;col++){
         const index=startAt+row*cols+col;
         shift.setXYZ(index,dx,lift*f,dz);
       }
     }
     startAt+=surface.geometry.attributes.position.count;
   }
   digits.morphTargetsRelative=true;
   digits.morphAttributes.position=deltas;
   for(const o of surfaces){o.removeFromParent();o.geometry.dispose();}
   const flex=mesh(hand,digits,digit).morphTargetInfluences;
   const upper=joint(man),fore=joint(man);
   const jacket=sleeve(upper,fabric,[[-.064,.014],[-.047,.048],[-.024,.066],[.002,.079],[.055,.083],[.129,.072],[.153,.076],
     [.166,.065],[.2,.071],[.227,.061],[.26,.072],[.287,.063],[.32,.031],[.321,0]],lite?8:24,.0038);
   if(!lite){
     // Кант вшит по поверхности рукава, повторяет заломы без разрывов.
     const p=jacket.geometry.attributes.position;
     const columns=25;
     const band=[9,10,11].map(j=>Array.from({length:columns},(_,i)=>{
       const q=v().fromBufferAttribute(p,j*columns+i);
       return [q.x*1.022,q.y,q.z*1.022];
     }));
     loft(upper,coat,band);
     cord(upper,lining,band[0],.0011,3);
   }
   const shell=sleeve(fore,fabric,[[-.033,.033],[-.014,.06],[.01,.066],[.04,.071],[.055,.064],[.076,.071],
     [.087,.063],[.097,.068],[.148,.06],[.175,.063],[.188,.056],[.202,.061],[.216,.056],[.218,.044]],lite?12:24,.0032,true);
   sleeve(fore,wool,[[.208,.051],[.218,.055],[.223,.049],[.232,.0465],[.244,.045],[.253,.0415],[.26,.0394],
     [.263,.0403],[.266,.0405],[.269,.039],[.27,.036],[.269,.032],[.267,.027],[.263,.02],[.255,0]],lite?14:36,.00066,true);
   if(!lite){
     sleeve(fore,seam,[[.216,.0563],[.218,.0555]],24);
     sleeve(fore,lining,[[.224,.0495],[.2255,.0491]],36);
     const patch=group(upper,s*.078,.107,0);
     box(patch,knit,0,0,0,.011,.047,.055,.003);
     box(patch,lining,s*.006,0,-.006,.003,.01,.028);
     box(patch,seam,s*.006,.011,-.006,.003,.005,.028);
     // Двойная отстрочка следует поверхности даже на гребне складки.
     const {position,normal}=shell.geometry.attributes;
     for(const offset of [0,.16]){
       const strip=[];
       for(let j=4;j<=24;j++){
         const i=j*25+(s>0?9:15);
         const sample=a=>v().fromBufferAttribute(a,i).lerp(v().fromBufferAttribute(a,i+s),offset);
         strip.push(sample(position).addScaledVector(sample(normal),.00042).toArray());
       }
       cord(fore,offset?lining:knit,strip,offset?.00071:.00114,4);
     }
   }
   const wristLocal=v(s*.024,-.033,-.071);
   arms.push({s,upper,fore,wristLocal,grip,hand,flex});
 }
 const yAxis=v(0,1,0),shoulder=v(),wrist=v(),elbow=v(),line=v(),out=v();
 function gripWheel(rolling,brace,inhaling,relax,recover,reach,damping,t){
   chest.updateMatrix();steer.updateMatrix();hub.updateMatrix();
   for(const {s,upper,fore,wristLocal,grip,hand,flex} of arms){
     // После остановки пальцы поочерёдно смещаются по ободу на несколько
     // миллиметров. Опорная точка остаётся общей у ладони и предплечья.
     const release=s>0?relax:recover;
     // Большой палец сдвигается первым, безымянный и мизинец чуть
     // запаздывают. Перед началом движения хват снова становится плотным.
     const pause=t-(s>0?9.73:10.25),rest=t-(s>0?17.43:17.65);
     const tension=1-Math.min(.94,brace*.78+Math.abs(rolling)*.29);
     const shift=release*(1-release)*4;
     flex[0]=tension*(.12+.05*inhaling+.41*release+.39*shift+.43*Math.exp(-rest*rest*20));
     flex[1]=tension*(.16+.38*release+.44*Math.exp(-((pause-.08)**2)*37)+.33*Math.exp(-((rest-.1)**2)*27));
     flex[2]=tension*(.17+.08*inhaling+.32*release+.4*Math.exp(-((pause-.24)**2)*20)+.35*Math.exp(-((rest-.2)**2)*25));
     grip.rotation.z=s*(.301-(s>0?.044:.036)*release+.011*brace);
     // Пронация вокруг осевой линии обода. Проворот ладони меняет
     // точку запястья, но не уводит пальцы с рулевого колеса.
     hand.rotation.y=s*(.065*release-.026*brace+.009*Math.sin(2.42*t+s))-.036*rolling;
     hand.updateMatrix();grip.updateMatrix();
     const load=.0048*reach*s+.0027*s*rolling;
     const lift=.002*inhaling+.005*brace-.004*release+load-.3*damping;
     shoulder.set(s*(.192-.002*brace),.253+lift,
       -.009+.006*brace-.003*release+1.55*load+.002*shift).applyMatrix4(chest.matrix);
     wrist.copy(wristLocal).applyMatrix4(hand.matrix).applyMatrix4(grip.matrix).applyMatrix4(steer.matrix).applyMatrix4(hub.matrix);
     const span=line.subVectors(wrist,shoulder).length();
     line.normalize();
     out.set(s*(.221+.01*brace-.004*release)+.011*rolling+.004*inhaling,
       -1,.034*s*reach);out.addScaledVector(line,-out.dot(line)).normalize();
     const along=(.274**2-.266**2+span*span)/(2*span);
     const away=Math.sqrt(Math.max(.00001,.274**2-along**2));
     elbow.copy(shoulder).addScaledVector(line,along).addScaledVector(out,away);
     upper.position.copy(shoulder);
     upper.quaternion.setFromUnitVectors(yAxis,line.subVectors(elbow,shoulder).normalize());
     fore.position.copy(elbow);
     fore.quaternion.setFromUnitVectors(yAxis,line.subVectors(wrist,elbow).normalize());
     // Ткань закручивается вместе с предплечьем. Поворот вокруг оси
     // локоть–запястье сохраняет вычисленную выше точку хвата.
     fore.rotateY(s*(.087*release-.043*brace)+.097*rolling+.024*reach);
     upper.rotateY(s*(.039*release-.026*brace)+.044*reach);
   }
 }
 // Поддерживаем только один слой прозрачного стекла снаружи.
 const panes=[];
 body.traverse(o=>{if(o.material===glass)panes.push(o);});
 const windscreen=T.mergeGeometries(panes.map(o=>o.geometry));
 if(windscreen){
   for(const o of panes){o.removeFromParent();o.geometry.dispose();}
   mesh(body,windscreen,glass);
 }
 // Протектор и боковины. Рисунок каждого ряда повёрнут навстречу соседнему.
 const tireTex=texture(128,256,(c,w,h)=>{
   c.fillStyle='#484c51';c.fillRect(0,0,w,h);
   for(let j=0;j<620;j++){
     c.fillStyle=j%2?'#11182260':'#aabbcc2a';c.fillRect(randomize()*w,randomize()*h,2,2);
   }
   for(let row=0;row<5;row++){
     for(let j=-1;j<17;j++){
       c.save();c.translate(row*w/5,16*j);c.fillStyle='#21252b';c.fillRect(0,0,1.3,16);
       c.strokeStyle='#171d25';c.lineWidth=2.2;
       c.beginPath();c.moveTo(1,0);c.lineTo(w/5,row<2?9:-9);c.stroke();
       c.restore();
     }
   }
 });
 tireTex.wrapT=T.RepeatWrapping;tireTex.repeat.y=4;
 const tread=mat(0x858588,.012,.82,{map:tireTex,...(lite?{}:{bumpMap:tireTex,bumpScale:.0018})});
 const rim=mat(0xb9c3cf,lite?.37:.69,.288);
 const wheels=[];
 for(const a of sides){
   // Каждая ось сохраняет собственную фазу и собственное вертикальное смещение.
   const axleFrame=group(base,0,R,a*axle);
   axleFrame.userData.dynamic=true;wheels.push(axleFrame);
   for(const s of sides){
     const tyre=group(axleFrame,s*.692,0,0);
     const stations=lite?18:36;
     const spin=(m,points,steps=stations)=>{
       const rows=[];
       for(let i=0;i<=steps;i++){
         const q=2*pi*i/steps;
         rows.push(points.map(([x,r])=>[s*x,Math.cos(q)*r,Math.sin(q)*r]));
       }
       loft(tyre,m,rows,s<0);
     };
     spin(rubber,lite?[[.092,.182],[.108,.239],[.097,.286],[.084,R]]:[
       [.092,.182],[.103,.216],[.106,.219],[.112,.239],[.11,.264],[.1,.286],[.091,.302],[.084,R]]);
     spin(tread,[[.084,R],[-.084,R]]);
     if(!lite){
       spin(ink,[[.106,.227],[.112,.229],[.111,.232]]);
       spin(ink,[[.11,.256],[.113,.26],[.109,.266]]);
       spin(rim,[[.104,.198],[.108,.203],[.099,.208]]);
       spin(zinc,[[.044,.096],[.046,.117],[.045,.139],[.043,.148]]);
       for(let j=0;j<18;j++){
         const marker=group(tyre);marker.rotation.x=2*pi*j/18;
         box(marker,rubber,s*.044,.134,0,.006,.008,.008);
         if(j%6===0)box(marker,iron,s*.115,.243,0,.004,.014,.086);
       }
     }
     spin(rubber,[[-.084,R],[-.102,.277],[-.102,.0]]);
     spin(rim,[[.019,.182],[.105,.188],[.104,.201],[.096,.205]]);
     const pin=(m,x,r,d,n)=>{
       const o=cyl(tyre,m,s*x,0,0,r,d,r,n);o.rotation.z=pi/2;
     };
     pin(rubber,.018,.193,.018,stations);
     if(!lite)pin(rim,.037,.154,.009,stations);
     pin(rim,.091,.065,.044,12);
     pin(rubber,.114,.032,.006,12);
     pin(rim,.118,.023,.004,10);
     for(let j=0;j<5;j++){
       const slot=group(tyre);slot.rotation.x=j*2*pi/5;
       for(const d of lite?[0]:sides){
         const o=box(slot,rim,s*.092,.123,d*.034,.023,.147,lite?.041:.021);
         o.rotation.x=d*.225;
         if(!lite){
           const lip=box(slot,zinc,s*.104,.122,d*.033,.005,.143,.009);
           lip.rotation.x=d*.225;
         }
       }
       if(!lite){
         const stud=cyl(slot,rubber,s*.114,.048,0,.009,.007,.009,6);stud.rotation.z=pi/2;
         const nut=cyl(slot,rim,s*.119,.048,0,.006,.007,.006,6);nut.rotation.z=pi/2;
       }
     }
   }
 }
 shadow(base,0,.025,0,2.4,5.25,.84);
 for(const a of sides)for(const s of sides)shadow(base,s*.692,.026,a*axle,.521,.69,.97);
 // Два пятна ближнего света. Координаты привязаны к полотну, на торцах
 // отсутствует свечение в пустоте за кромкой макета.
 const beams=texture(lite?96:256,lite?128:384,(c,w,h)=>{
   const a=c.createImageData(w,h);
   for(let i=0;i<w;i++)for(let j=0;j<h;j++){
     const x=2*i/w-1,l=j/h,spread=.131+.69*l;
     const u=.49-.23*l;
     const intensity=(Math.exp(-((x-u)**2)/spread**2)+Math.exp(-((x+u)**2)/spread**2))
       *Math.min(1,(1-Math.abs(x))*10)*Math.min(1,l*6)*(1-l)**1.39;
     const idx=(j*w+i)*4;
     a.data[idx]=229;a.data[idx+1]=243;a.data[idx+2]=255;a.data[idx+3]=255*intensity;
   }
   c.putImageData(a,0,0);
 });
 const flood=new T.MeshBasicMaterial({map:beams,color:0xe6f5ff,transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending});
 const nx=lite?28:62;
 const lightPatch=mesh(base,new T.PlaneGeometry(2.445,4,1,nx),flood);
 lightPatch.userData.dynamic=true;
 lightPatch.frustumCulled=false;
 const xyz=lightPatch.geometry.attributes.position;
 // Пологий вал и стальная решётка. Подрессоренная масса реагирует на них
 // через причинный затухающий отклик. Результат не зависит от шага времени.
 function road(z){
   const h=Math.abs(z+5.15),d=Math.abs(z+2.65);
   return .018+(h<.36?.055*Math.cos(pi*h/.72)**2:0)
     +.021*Math.max(0,Math.min(1,(.167-d)/.068));
 }
 const weights=Array.from({length:28},(_,i)=>{
   const sec=(i+.5)*.032;
   return Math.exp(-6.19*sec)*Math.sin(8.44*sec);
 });
 const total=weights.reduce((a,b)=>a+b,0);
 const sprung=(z,v)=>{
   let h=0;
   for(let i=0;i<weights.length;i++)h+=weights[i]*road(z-v*(i+.5)*.032);
   return h/total;
 };
 // Повторно используем одинаковую геометрию с запечённым цветом.
 // Это позволяет kit.batch объединить детали разной окраски в один вызов.
 const lacquer=mat(0xffffff,.313,.239,{vertexColors:true});
 const spun=mat(0xffffff,lite?.37:.69,.284,{vertexColors:true});
 const colors=new Map();
 base.traverse(o=>{
   if(!o.isMesh)return;
   const src=o.material;
   if(src===satin)return;
   if(src.transparent||src.map||src.emissive?.getHex()||!src.color)return;
   const key=o.geometry.id+'-'+src.id;
   let g=colors.get(key);
   if(!g){
     g=o.geometry.clone();
     const rgb=new Float32Array(g.attributes.position.count*3);
     for(let j=0;j<rgb.length;j+=3)src.color.toArray(rgb,j);
     g.setAttribute('color',new T.BufferAttribute(rgb,3));colors.set(key,g);
   }
   o.geometry=g;
   o.material=o.parent===head||o.parent.parent===head?satin:src===alloy||src===rim||src===steel||src===zinc?spun:
     src===paint||src===blue||src===amber||src===bead?lacquer:satin;
 });
 colors.clear();
 // Конденсат в мороз. Абсолютный возраст частиц определяет и снос,
 // и рассеивание, поэтому шлейф одинаков на паузе и при обратной прокрутке.
 let mist;
 if(winter&&!lite){
   const count=51,g=new T.BufferGeometry();
   const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
   const rgba=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
   g.setAttribute('position',pos);g.setAttribute('color',rgba);
   const cloud=new T.Points(g,new T.PointsMaterial({map:dot,vertexColors:true,
     size:.379,transparent:true,opacity:.143,depthWrite:false,color:0xecf5ff}));
   cloud.frustumCulled=false;cloud.userData.dynamic=true;base.add(cloud);
   mist=(t,speed)=>{
     for(let j=0;j<count;j++){
       const q=(j/count+t*.788)%1,r=.017+q*q*.223;
       const drift=.179*q*q*Math.sin(t*.964-q);
       pos.setXYZ(j,-.426+drift+r*Math.cos(j*11.91+q*7),
         body.position.y+.217+body.rotation.x*1.873+.453*q*q+r*Math.sin(j*23.71+q*8),
         -1.888-(.577+speed*.79)*q-.038*Math.sin(q*7));
       rgba.setXYZW(j,1,1,1,Math.min(1,16*q)*(1-q*q));
     }
     pos.needsUpdate=rgba.needsUpdate=true;
   };
 }
 // Угол обода мал, поскольку проезд прямой. Взгляд чуть раньше головы
 // переходит от приборов к зеркалу, к посту, затем к переходу за стрелой.
 const express=portrait(k,head,'driver');
 const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
 const blinkAt=[1.127,3.713,6.947,9.186,11.377,12.784,15.148,17.713];
 function drive(t,speed,braking,nose,rear){
   const hold=(a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c));
   const glance=hold(.457,1.083,1.643,2.218);
   const mirror=hold(2.84,3.58,4.14,4.776);
   const visit=hold(8.948,9.767,12.52,13.438);
   const smile=hold(10.47,11.285,11.98,13.1);
   const nod=hold(11.13,11.466,11.521,11.931);
   const lift=hold(12.667,13.427,13.916,14.572);
   const check=hold(15.365,16.199,16.64,17.42);
   const breath=Math.sin(1.686*t+.1*Math.sin(2.19*t)-.22*visit);
   const decel=Math.min(1,1.67*speed)*braking;
   // Короткое запаздывание массы головы на неровности получаем из профиля
   // дороги за 100 мс до текущего положения. История кадров не нужна.
   const delayed=base.position.z-.1*speed;
   const lag=speed>0?(sprung(delayed+axle,speed)+sprung(delayed-axle,speed))*.5-body.position.y:0;
   const push=hold(5.31,5.75,6.03,7.13)+.58*hold(13.71,14.04,14.33,15.58);
   const release=hold(9.43,9.615,9.665,10.031)+.53*hold(17.66,17.796,17.81,18.12);
   const pedal=hold(7.074,7.526,13.245,13.656)+hold(15.393,15.886,18.1,18.5);
   const gas=hold(5.18,5.59,6.52,7.013)+.58*hold(13.646,14.058,14.646,15.33);
   // Тахометр иллюстрирует нагрузку мотора. Спидометр и цифровое окно
   // привязаны к фактической скорости модели на этой отметке.
   const kmh=Math.max(0,speed*3.6),rpm=.78+.093*speed+.37*gas;
   readings.set(-2.36+4.72*rpm/8,-2.36+4.72*kmh/180,Math.min(9,Math.round(kmh)));
   pedalWork(braking,gas,pedal,decel-push,body.position.y-.018);
   const rebound=nose-rear;
   steer.rotation.z=.123*hold(5.312,6.315,6.482,7.517)-.082*hold(7.21,7.952,8.094,9.225)
     -.108*hold(13.655,14.75,14.952,15.97)+.065*hold(15.56,16.242,16.613,17.58);
   const settle=hold(8.367,8.666,8.71,9.066)+hold(16.48,16.79,16.845,17.33);
   const roll=hold(5.196,6.19,6.36,7.44)-hold(7.21,7.9,8.15,9.15)-hold(13.357,14.265,14.83,16);
   const brace=.77*decel+.32*settle+.16*hold(7.62,8.05,9.37,9.625)+.12*push;
   const relax=hold(9.327,9.848,12.129,12.781);
   const recover=hold(9.933,10.447,12.471,13.109);
   const lean=hold(9.12,9.88,12.598,13.578);
   const torque=hold(5.43,6.35,6.55,7.59)-hold(7.31,8.04,8.21,9.32)-hold(13.73,14.83,15.08,16.09);
   chest.position.x=-.008*lean+.003*torque+.00085*Math.sin(1.82*t);
   chest.position.y=.759+.0021*breath-.25*(body.position.y-.018)-.002*brace+.29*lag;
   chest.position.z=.008*brace-.0027*settle+.0015*breath-.006*push-.003*release;
   // Рёбра при вдохе расходятся прежде подъёма плеч. При повороте
   // к окну плечевой пояс нагружается несимметрично, затем расслабляется.
   const ribs=Math.sin(1.686*t+.24-.22*visit);
   chest.scale.x=1+.007*ribs-.003*brace;
   chest.scale.z=1+.014*ribs+.004*lean-.005*brace;
   head.position.y=.444-.0032*nod-.0015*settle+.0008*breath+.19*lag;
   head.position.z=.031+.005*nod+.0032*decel-.0024*push;
   head.position.x=-.004*visit+.001*torque;
   chest.rotation.set(.028*decel+.028*lean+.005*breath+.25*rebound-.017*push-.012*release,
     -.112*lean+.028*mirror+.012*torque,.013*lean+.006*roll+.015*steer.rotation.z,'YXZ');
   // Направление на окно из точки водителя. Сначала взгляд, чуть позже
   // поворот головы и плеч. Во время кивка глаза удерживают собеседника.
   const bearing=Math.atan2(-2.708,-1.067-base.position.z);
   const pitch=.025+.225*glance+.148*mirror-.153*visit+.169*nod-.107*lift+.046*check
     +.033*decel+.34*rebound-.25*lag-.017*push-.022*release+.009*Math.sin(1.37*t);
   const yaw=.744*bearing*visit-.17*glance+.394*mirror+.16*check+.017*Math.sin(1.69*t+.6);
   head.rotation.set(pitch,yaw,.036*visit-.02*mirror+.01*Math.sin(1.41*t),'YXZ');
   let blink=0;
   for(const at of blinkAt)blink+=hold(at-.067,at,at+.013,at+.146);
   const acquire=hold(8.904,9.091,12.291,12.555);
   const fix=(bearing-yaw-chest.rotation.y)/.278;
   const lookX=-.22*hold(.33,.51,1.619,1.79)+.78*hold(2.73,2.933,4.03,4.319)
     +Math.max(-.84,fix)*acquire+.48*hold(12.356,12.6,12.89,13.321)
     +.37*hold(15.186,15.504,16.57,16.876)+.049*Math.sin(3.627*t);
   const lookY=-.54*glance-.476*mirror+.073*acquire+.66*nod+.29*lift-.15*check+.034*Math.cos(2.93*t);
   express(t,{blink,lookX,lookY,smile:.64*smile,brow:.28*visit+.175*mirror-.15*glance-.22*check});
   gripWheel(roll,brace,breath,relax,recover,lean,lag,t);
 }
 const move=(t,z,speed,braking)=>{
   base.position.z=z;
   const rear=sprung(z-axle,speed),nose=sprung(z+axle,speed);
   body.position.y=(rear+nose)*.5;
   body.rotation.x=Math.atan2(rear-nose,2*axle)+.015*braking*Math.min(1,1.9*speed);
   body.rotation.z=.00095*Math.sin(1.38*t)*speed;
   for(const wheel of wheels){
     wheel.position.y=R+road(z+wheel.position.z);
     wheel.rotation.x=(z+7.19)/R;
   }
   const end=3.245-z;
   for(let j=0;j<=nx;j++){
     const d=Math.min(end,1.799+4.35*j/nx),h=road(z+d)+.013;
     xyz.setXYZ(j*2,-1.222,h,d);xyz.setXYZ(j*2+1,1.222,h,d);
   }
   xyz.needsUpdate=true;
   if(mist)mist(t,speed);
   tail.emissiveIntensity=.33+2.78*braking;
   drive(t,speed,braking,nose,rear);
 };
 move(0,-7.19,0,0);
 return move;
}
