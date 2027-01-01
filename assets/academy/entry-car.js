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
 const glass=mat(0x86b9d1,lite?.2:.43,.084,{map:glazing,transparent:true,opacity:lite?.43:.47,
   emissiveMap:glazing,emissive:0x9ab8e1,emissiveIntensity:lite?.48:.29,envMapIntensity:1.55,depthWrite:false,side:T.DoubleSide});
 const v=(x,y,z)=>new T.Vector3(x,y,z);
 function blob(h,m,x,y,z,a,b,c,n=lite?6:11){
   const o=mesh(h,new T.SphereGeometry(1,n,Math.ceil(n*.55)),m,x,y,z);
   o.scale.set(a,b,c);return o;
 }
 function cord(h,m,pts,r,n=lite?3:5){
   const line=new T.CatmullRomCurve3(pts.map(a=>v(...a)));
   return mesh(h,new T.TubeGeometry(line,pts.length===2?1:(pts.length-1)*(lite?1:2),r,n),m);
 }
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
   g.setIndex(tri);g.computeVertexNormals();return mesh(h,g,m);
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
 box(body,rubber,0,.321,0,1.18,.214,3.54);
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
   const mirror=group(body,s*.807,1.002,.563);
   cord(mirror,ink,[[s*-.115,-.057,0],[0,-.021,0]],.03);
   blob(mirror,blue,0,0,0,.096,.058,.061);
   blob(mirror,alloy,0,0,-.039,.082,.046,.023);
   box(mirror,optics,s*.016,.005,.054,.107,.008,.009);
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
 const cushion=mat(0x414951,.02,.883),skin=mat(0xd09971,.035,.651),coat=mat(0x325264,.072,.689);
 box(body,cushion,0,.858,.662,1.365,.218,.348,lite?0:.048);
 box(body,ink,0,.764,-1.326,1.364,.406,.588);
 box(body,cushion,0,.738,-1.013,1.328,.491,.162,lite?0:.06);
 box(body,ink,0,.558,-.848,1.312,.187,.348);
 box(body,rubber,0,.421,-.22,1.317,.14,2.526);
 box(body,cushion,0,.709,.173,.123,.208,.67);
 box(body,zinc,0,.824,.292,.08,.019,.136);
 cyl(body,ink,0,.867,.293,.017,.089,.017,8);
 blob(body,ink,0,.908,.293,.036,.03,.023);
 blob(body,ink,.344,.943,.566,.166,.077,.064);
 for(const x of [-.329,.039,.334])box(body,iron,x,.971,.731,.179,.008,.031);
 if(!lite)for(const x of [-.331,.348])box(body,rubber,x,.979,.717,.149,.007,.013);
 box(body,iron,0,.884,.483,.315,.157,.117);
 box(body,ink,0,1.357,.319,.221,.067,.048);
 box(body,alloy,0,1.357,.293,.19,.055,.006);
 for(const s of sides){
   const seat=group(body,s*.344,.771,-.209);
   seat.rotation.x=-.114;
   box(seat,cushion,0,.092,0,.511,.547,.165,lite?0:.05);
   box(seat,cushion,0,.457,0,.306,.199,.12,lite?0:.047);
   if(!lite)for(const x of [-.081,.081])cyl(seat,steel,x,.405,0,.011,.222,.011,7);
   box(body,ink,s*.633,.788,.032,.082,.281,.904);
   box(body,cushion,s*.324,1.049,-1.08,.299,.207,.142,lite?0:.039);
   box(body,cushion,s*.344,.644,-.011,.516,.144,.438,lite?0:.053);
 }
 const man=group(body,.344,0,0);
 blob(man,coat,0,.934,0,.215,.266,.129);
 const head=group(man,0,1.226,.031);head.userData.dynamic=true;
 blob(head,skin,0,-.006,0,.09,.121,.094,lite?10:17);
 blob(head,skin,0,-.011,.089,.011,.029,.015);
 blob(head,skin,0,-.027,.1,.014,.011,.013);
 blob(head,ink,0,.053,-.024,.096,.084,.093);
 cyl(man,skin,0,1.123,.013,.056,.116,.068,10);
 cyl(man,coat,0,1.086,.0,.079,.047,.107,12);
 for(const a of sides)cord(man,alloy,[[a*.066,1.09,.042],[a*.03,1.073,.099],[a*.009,1.051,.109]],.007);
 if(winter){
   cyl(head,blue,0,.069,0,.096,.044,.101,lite?10:20);
   cyl(head,blue,0,.109,0,.055,.048,.095,lite?10:20);
   cyl(head,blue,0,.134,0,.03,.013,.055,lite?10:20);
   if(!lite)cyl(head,amber,0,.069,0,.099,.006,.099,20);
 }else{
   blob(head,ink,0,.068,.04,.089,.049,.059);
   blob(head,ink,-.027,.062,.066,.059,.028,.039);
 }
 for(const s of sides){
   blob(head,skin,s*.084,-.014,.004,.019,.025,.016);
   if(!lite){
     blob(head,paint,s*.035,0,.085,.014,.006,.003);
     blob(head,ink,s*.035,.001,.088,.006,.005,.002);
     blob(head,ink,s*.071,-.011,.044,.009,.045,.009);
     blob(head,ink,s*.052,-.057,.043,.022,.041,.018);
     cord(head,ink,[[s*.019,.017,.089],[s*.048,.02,.081],[s*.056,.015,.073]],.004,4);
   }
   cord(man,coat,[[s*.134,1.039,0],[s*.221,.878,.132],[s*.15,.986,.331]],.062,6);
   blob(man,skin,s*.132,.998,.339,.038,.049,.037);
 }
 if(!lite){
   blob(head,ink,0,-.077,.034,.062,.047,.049);
   blob(head,skin,0,-.047,.069,.056,.031,.023);
   blob(head,0x743f38,0,-.055,.091,.022,.004,.004);
 }
 const strap=[[.23,1.137,-.094],[.177,1.089,.061],[.119,1.04,.134],[-.051,.912,.148],[-.148,.824,.119]];
 loft(man,ink,strap.map(([x,y,z])=>[[x-.013,y+.016,z],[x+.013,y-.016,z]]),true);
 cord(man,iron,[[0,1.039,.119],[0,.958,.131],[0,.872,.125]],.004);
 if(!lite){
   const stitch=mat(0x607a86,.017,.842);
   for(const s of sides){
     const x=.344*s;
     for(const a of sides)cord(body,stitch,[[x+.2*a,.668,-.107],[x+.2*a,.83,-.124],[x+.2*a,1.084,-.149]],.004,4);
     for(let i=0;i<4;i++)blob(man,skin,s*.122,.993-.009*i,.363,.012,.008,.012,6);
     blob(man,skin,s*.115,.999,.329,.017,.024,.016,7);
     cord(man,alloy,[[s*.165,.984,.268],[s*.139,.973,.278],[s*.093,.926,.286]],.009,4);
   }
 }
 if(!lite){
   const faceGuard=group(head,0,0,0);
   for(const s of sides){
     const left=s*.036;
     const eye=mesh(faceGuard,new T.TorusGeometry(.025,.0022,4,12),ink,left,0,.093);
     eye.scale.y=.762;eye.rotation.y=.176*s;
     cord(faceGuard,ink,[[s*.063,.007,.084],[s*.081,.007,.049],[s*.09,.009,.009]],.0024,4);
   }
   cord(faceGuard,ink,[[-.012,.003,.097],[0,.008,.1],[.012,.003,.097]],.0028,4);
 }
 const steer=group(man,0,.943,.361);
 steer.rotation.x=.45;
 mesh(steer,new T.TorusGeometry(.144,.014,lite?4:7,lite?14:22),ink);
 box(steer,ink,0,0,0,.281,.03,.026);
 box(steer,ink,0,0,0,.081,.071,.036);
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
 const satin=mat(0xffffff,.083,.614,{vertexColors:true});
 const lacquer=mat(0xffffff,.313,.239,{vertexColors:true});
 const spun=mat(0xffffff,lite?.37:.69,.284,{vertexColors:true});
 const colors=new Map();
 base.traverse(o=>{
   if(!o.isMesh)return;
   const src=o.material;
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
   o.material=o.parent===head?satin:src===alloy||src===rim||src===steel||src===zinc?spun:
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
   head.rotation.y=.086*Math.sin(.93*t)-.052*braking;
   head.rotation.x=.021*Math.sin(1.57*t)+.043*braking;
 };
 move(0,-7.19,0,0);
 return move;
}
