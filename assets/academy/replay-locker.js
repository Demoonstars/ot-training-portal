// Стенд примерки в тихой зоне. Цельная форма головы, гибкая кромка
// амбушюры и две пары одного размера. Модель не рассчитывает ослабление шума.
export function buildReplay(k,preset,exhibit,contents){
 const {root,T,lite,winter,mesh,group,mat,ball,cyl,box,tube,shadow}=k;
 const {PI,sin,cos,abs,exp,sqrt,min,max}=Math,tau=PI*2,H=2.42;
 const clamp=x=>max(0,min(1,x)),bell=(x,w)=>exp(-(x*x)/(w*w));
 const joint=(p,...v)=>{const a=group(p,...v);a.userData.dynamic=true;return a;};
 // Сохраняем вместе со столом добавленные после него улики. Цоколь и снег
 // остаются на месте, но при макросъёмке не рисуем скрытые под кадром гирлянды.
 const start=root.children.indexOf(contents[0]);
 const props=root.children.slice(start),plinth=root.children.slice(0,start);
 const saved=joint(root),base=joint(root);
 for(const node of props)saved.add(node);
 for(const node of plinth){
   // Не отключаем сам пол и обод — их края могут оставаться в поле зрения.
   if(node.isSprite||node.isMesh&&(node.position.y<-.28||node.position.y===0))base.add(node);
 }
 const rig=joint(root,0,H,0);
 const doubles={side:T.DoubleSide};
 const ivory=mat(0xe1cfb1,.04,.57,doubles),shade=mat(0xad9479,.05,.64);
 const steel=mat(0x9caeb7,.71,.29),black=mat(0x16262f,.34,.36,doubles);
 const edge=mat(0x355468,.55,.31,doubles),velvet=mat(0x0d1520,.05,.86,doubles);
 const enamel=mat(0x007e90,.44,.28,doubles),aqua=mat(0x4adcda,.3,.28);
 const gold=mat(0xecaa4a,.48,.28,doubles),pearl=mat(0xe2edef,.46,.32);
 const arm=mat(0x133045,.2,.29,doubles);
 const count=lite?28:46;
 // Параметрические поверхности с отдельной сваркой нормалей у шва.
 function loft(p,m,n,h,at,loop=true,shape=null){
   const geo=new T.BufferGeometry(),pos=[],uv=[],tri=[],morph=[],stride=n+1;
   for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
     pos.push(...at(i/n,j/h,j,i));uv.push(i/n,j/h);
     if(shape)morph.push(...shape(i/n,j/h,j,i));
     if(i===n||j===h)continue;
     const a=j*stride+i,b=a+stride;
     tri.push(a,a+1,b,b,a+1,b+1);
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setIndex(tri);geo.computeVertexNormals();
   if(loop){
     const attr=geo.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
     for(let j=0;j<=h;j++){
       const lo=j*stride,hi=lo+n;
       a.fromBufferAttribute(attr,lo).add(b.fromBufferAttribute(attr,hi)).normalize();
       for(const i of [lo,hi])attr.setXYZ(i,a.x,a.y,a.z);
     }
   }
   if(shape)geo.morphAttributes.position=[new T.Float32BufferAttribute(morph,3)];
   const o=mesh(p,geo,m);
   if(shape)o.userData.dynamic=true;
   return o;
 }
 function path(n,f){return Array.from({length:n},(_,i)=>f(i/n));}
 function arc(p,m,x,ry,rz,r){
   return tube(p,m,path(lite?10:17,u=>[x,ry*sin(tau*u),rz*cos(tau*u)]),r,true);
 }
 function stud(p,x,y,z){
   const post=cyl(p,steel,x,y,z,.066,.029,.066,lite?10:18);
   post.rotation.z=PI/2;
   cyl(p,black,x+.016,y,z,.029,.003,.029,6).rotation.z=PI/2;
 }
 // Продольные сечения слепка. Прямая зона у виска служит для наблюдения за контактом.
 const sections=[
   [-1.47,.05,.52,.78],[-1.40,.38,.16,1.04],[-1.22,.58,-.29,1.15],
   [-1,.79,-.56,1.16],[-.7,.974,-.785,1.154],[-.45,1.036,-1.067,1.183],
   [-.18,1.068,-1.266,1.22],[.20,1.086,-1.397,1.25],[.5,1.09,-1.404,1.26],
   [.86,1.066,-1.345,1.216],[1.22,.978,-1.19,1.102],[1.51,.795,-.91,.891],
   [1.71,.56,-.68,.64],[1.822,.319,-.409,.346],[1.87,.002,-.04,-.037]
 ];
 function section(y){
   let i=1;while(i<sections.length-1&&y>sections[i][0])i++;
   const a=sections[i-1],b=sections[i],x=clamp((y-a[0])/(b[0]-a[0]));
   const l=sections[max(0,i-2)],r=sections[min(sections.length-1,i+1)];
   const dh=b[0]-a[0];
   return [1,2,3].map(q=>{
     const m=(b[q]-l[q])*dh/(b[0]-l[0]),n=(r[q]-a[q])*dh/(r[0]-a[0]);
     return a[q]+(b[q]-a[q])*x*x*(3-2*x)+m*x*(x-1)*(x-1)+n*x*x*(x-1);
   });
 }
 const temple=(y,z)=>{
   const [r,a,b]=section(y),u=(2*z-b-a)/(b-a);
   return r*sqrt(max(0,1-u*u))*(1+.394*u*u);
 };
 loft(rig,ivory,lite?72:120,lite?62:109,(u,v)=>{
   const theta=(u-.5)*tau,y=-1.47+3.34*v,c=cos(theta),[r,a,b]=section(y);
   const x=r*sin(theta)*(1+.394*c*c),s=abs(x);
   let z=(b-a)*c/2+(a+b)/2;
   if(c>0){
     z+=.046*bell(s-.52,.32)*bell(y+.19,.255)
       -.109*bell(s-.45,.335)*bell(y-.294,.199)
       +.117*bell(s-.434,.23)*bell(y-.239,.103)
       -.028*bell(s-.434,.233)*bell(y-.257+.026*bell(s-.42,.11),.025)
       +.063*bell(s-.43,.359)*bell(y-.511+.14*s,.083)
       +.257*bell(x,.152)*bell(y-.039,.412)
       +.166*bell(x,.18)*bell(y+.188,.106)
       +.115*bell(s-.173,.091)*bell(y+.244,.08)
       -.056*bell(s-.119,.06)*bell(y+.297,.047)
       +.058*bell(x,.345)*bell(y+.533,.174)
       +.052*bell(s-.105,.201)*bell(y+.542,.041)
       +.06*bell(x,.273)*bell(y+.621,.042)
       -.043*bell(x,.401)*bell(y+.79,.065)
       +.067*bell(x,.375)*bell(y+1.052,.216);
   }
   return [x,y,z];
 });
 const neck=[[-2.2,.96,.93,-.063],[-2.114,.84,.83,-.071],[-1.864,.714,.679,-.124],[-1.25,.67,.734,-.148],[-.7,.75,.801,-.161]];
 loft(rig,ivory,count,neck.length-1,(u,v,j)=>{
   const [y,rx,rz,z]=neck[j];return [rx*sin(tau*u),y,z+rz*cos(tau*u)];
 });
 for(const side of [-1,1]){
   const h=group(rig);h.scale.x=side;
   // Хрящевая дуга, противозавиток и козелок.
   const ear=group(h,1.075,.07,-.078);
   ball(ear,shade,.007,.031,.003,.097,.402,.198);
   ball(ear,ivory,.086,-.299,.054,.091,.122,.113);
   tube(ear,ivory,[[.067,.096,.156],[.096,.295,.131],[.119,.367,.005],
      [.123,.291,-.122],[.157,.102,-.171],[.151,-.128,-.126],[.101,-.29,.013]],.047);
   tube(ear,ivory,[[.101,-.178,.068],[.129,-.016,-.078],[.122,.087,-.098],[.097,.2,.047]],.037);
   ball(ear,ivory,.09,-.074,.12,.038,.058,.052);
 }
 // Витринное основание с точёным ободом и рифлением.
 const stand=group(rig,0,-H,0);
 shadow(stand,0,0,0,4.27,3.98,.8);
 for(const [y,r,d,m] of [[.08,1.294,.134,black],[.158,1.295,.022,winter?gold:steel],[.188,1.249,.055,edge],[.23,1.198,.043,black],[.259,.992,.031,steel]])
   cyl(stand,m,0,y,0,r,d,r,lite?44:72);
 for(let i=0,n=lite?48:96;i<n;i++){
   const a=tau*i/n;box(stand,steel,1.296*sin(a),.086,1.296*cos(a),.009,i%6?.031:.066,.005).rotation.y=a;
 }
 for(const s of [-1,1]){
   const rail=group(stand,s*3.46,0,-2.681);
   cyl(rail,edge,0,1.82,0,.068,3.64);
   for(const [y,m] of [[.21,black],[2.184,winter?gold:steel],[3.57,black]])cyl(rail,m,0,y,0,.096,.117);
   cyl(rail,pearl,0,2.88,0,.054,1.25);
   if(winter){
     const lamp=mat(0xffad48,.12,.24,{emissive:0xff9c28,emissiveIntensity:1.75});
     const twist=path(52,t=>[.144*sin(t*34.8),.37+t*3.19,.144*cos(t*34.8)]);
     tube(rail,0x184336,twist,.038);
     for(const [i,p] of twist.entries())if(i%3===0)ball(rail,lamp,...p,.044);
     ball(rail,mat(s>0?0xc22535:0x017a67,.65,.25),0,3.864,0,.237);
     cyl(rail,gold,0,4.115,0,.085,.081,.085,10);
   }
 }
 // Изогнутый цельный экран, перемычка, шарнир и толстый заушник.
 const glass=mat(0x85e4f3,.17,.13,{...doubles,transparent:true,opacity:.22,depthWrite:false});
 function lens(u,v){
   const x=2*u-1,edge=Math.pow(abs(x),4),bridge=bell(x,.105);
   const low=-.116+.116*edge+.355*bridge,hi=.632-.131*edge;
   return [x*1.12,low+(hi-low)*v,1.684-.706*x*x+.063*4*v*(1-v)];
 }
 loft(rig,glass,58,8,lens,false);
 const ridge=path(25,u=>lens(u*25/24,1)),rim=path(31,u=>lens(u*31/30,0));
 tube(rig,arm,ridge,.059);tube(rig,aqua,ridge.map(([x,y,z])=>[x,y+.038,z]),.028);
 tube(rig,arm,rim,.033);
 for(const side of [-1,1]){
   const h=group(rig);h.scale.x=side;
   box(h,arm,1.111,.395,1.026,.167,.234,.324,.047);
   tube(h,arm,[[1.119,0,.98],[1.129,.032,.984],[1.123,.279,1.031]],.033);
   const hinge=group(h,1.155,.404,.936);
   box(hinge,black,0,0,0,.148,.158,.147,.038);
   stud(hinge,.06,0,0);
   box(h,arm,1.155,.379,.549,.188,.196,.777,.039);
   box(h,aqua,1.244,.407,.533,.013,.043,.741,.006);
   box(h,steel,1.157,.43,.91,.162,.094,.035,.01);
   tube(h,arm,[[1.156,.375,.264],[1.154,.375,.207],[1.165,.46,-.064],[1.16,.39,-.264],[1.134,.148,-.48]],.084);
   tube(h,black,[[1.16,.33,-.333],[1.134,.153,-.48],[1.131,.046,-.509]],.085);
 }

 // Стальная дуга меняет ширину вместе с чашками, подвесы качаются на шарнирах.
 const set=joint(rig),arch=joint(set),cups=[],pads=[];
 const spreadAtRest=1.68;
 for(const z of [-.157,.157]){
   const arc=path(19,u=>[spreadAtRest*cos(u*19/18*PI),.57+1.609*sin(u*19/18*PI),z]);
   tube(arch,steel,arc,.047);
   tube(arch,black,arc.slice(3,-3),.076);
 }
 loft(arch,black,12,24,(u,v)=>{
   const a=.43+(PI-.86)*v,r=.126*cos(u*tau);
   return [(1.68+r)*cos(a),.57+(1.609+r)*sin(a),.266*sin(u*tau)];
 });
 for(const s of [-1,1])tube(arch,edge,path(17,u=>[1.68*cos(.43+(PI-.86)*u*17/16),.57+1.609*sin(.43+(PI-.86)*u*17/16),s*.26]),.017);
 const trim=mat(0xe4aa51,.59,.22,doubles);
 const leather=mat(0x27323b,.08,.56,doubles);
 // Тиснение мягкого материала — одна небольшая повторяемая текстура на обе чашки.
 if(!lite){
   const data=new Uint8Array(64*64*4);
   let seed=391;
   for(let i=0;i<data.length;i+=4){
     seed=(seed*16807)%2147483647;
     data[i]=data[i+1]=data[i+2]=seed&255;data[i+3]=255;
   }
   const grain=new T.DataTexture(data,64,64);
   grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(10,3);grain.needsUpdate=true;
   grain.minFilter=T.LinearMipmapLinearFilter;grain.generateMipmaps=true;
   leather.bumpMap=grain;leather.bumpScale=.009;
 }
 let cut;
 for(const sign of [-1,1]){
   const pivot=joint(set),cup=group(pivot,-sign*.6,0,0);
   cup.scale.x=sign;
   cups.push({sign,pivot});
   // Деталь соприкасается с формой головы только внутренним краем. Над дужкой
   // контактный край отгибается, теряя прилегание на соседнем участке.
   const bead=(u,v,pressure)=>{
     const a=tau*u,b=tau*v,fac=.0026*sin(62*a+sin(7*a))*sin(43*a+b*2);
     const y=(.712+(.151+fac)*cos(b))*sin(a),z=(.557+(.134+fac)*cos(b))*cos(a);
     const contact=(1-sin(b))*.5,join=temple(y+.02,z-.06)-1.08;
     const bulge=.251*bell(Math.atan2(sin(a-.538),cos(a-.538)),.427);
     const x=.161+(.16+fac)*sin(b)+pressure*contact*(join+bulge);
     return [x,y,z];
   };
   pads.push(loft(cup,leather,lite?52:92,lite?13:24,(u,v)=>bead(u,v,0),true,(u,v)=>bead(u,v,1)));
   ball(cup,velvet,.305,0,0,.029,.748,.599);
   const casing=[
     [.267,.765,.581],[.299,.815,.634],[.368,.83,.654],[.412,.814,.649],
     [.428,.775,.617],[.47,.775,.617],[.691,.72,.573],[.784,.657,.511],
     [.854,.585,.445],[.9,.481,.355],[.917,.421,.314],[.926,.035,.023],
   ];
   loft(cup,enamel,count,casing.length-1,(u,v,j)=>{
     const [x,ry,rz]=casing[j];return [x,ry*sin(u*tau),rz*cos(u*tau)];
   });
   arc(cup,black,.313,.807,.631,.046);arc(cup,steel,.376,.821,.648,.016);
   arc(cup,trim,.461,.773,.615,.024);arc(cup,black,.889,.482,.355,.023);
   ball(cup,black,.921,0,0,.052,.462,.334);
   ball(cup,edge,.96,0,0,.017,.333,.223);
   for(let j=-2;j<=2;j++)box(cup,black,.975,.082*j,0,.019,.036,.321-.044*abs(j),.009);
   for(const j of [-1,1]){
     const z=.487*j;
     tube(cup,edge,[[.615,.843,.121*j],[.674,.73,.302*j],[.783,.462,.429*j],[.81,.005,z]],.049);
     stud(cup,.842,.011,z);
     if(!lite)tube(cup,steel,[[.641,.836,.119*j],[.699,.733,.305*j],[.808,.462,.435*j],[.839,.054,z]],.014);
   }
   box(cup,black,.593,.881,0,.263,.329,.51,.061);
   box(cup,trim,.726,.909,0,.019,.066,.462,.008);
   for(const j of [-1,1])stud(cup,.723,.821,j*.123);
   if(sign<0)continue;
   // Неровный разрыв на наружной кромке ниже дужки, видны поролон и отвороты оболочки.
   cut=joint(cup);
   const foam=mat(0xe2ad64,.04,.77,doubles),crease=mat(0x100e0d,.03,.77,doubles);
   const fault=(u,v,depth)=>{
     const a=-.213-u*.527,jag=sin(14*u)+.43*sin(39*u),size=sin(u*PI)**.53;
     const b=.032+.156*jag+v*.367*size;
     const [x,y,z]=bead(a/tau,b/tau,0);
     return [x+depth*sin(b),y+depth*sin(a),z+depth*cos(a)];
   };
   loft(cut,crease,23,6,(u,v)=>fault(u,2*v-1,.013),false);
   loft(cut,foam,23,4,(u,v)=>fault(u,1.31*v-.655,.018),false);
   for(const j of [-1,1])loft(cut,leather,23,4,(u,v)=>fault(u,(.83+v*.5)*j,.031*(1-v)),false);
 }

 const marker=joint(rig,1.095,.219,.635);
 const honey=mat(0xffcc48,.13,.42,{emissive:0xff9a22,emissiveIntensity:.75});
 box(marker,honey,0,0,0,.116,.01,.014);
 for(const s of [-1,1])cyl(marker,honey,.051*s,0,0,.023,.04,.001,8).rotation.z=-s*PI/2;
 const smooth=T.MathUtils.smoothstep;
 function sample(t){
   saved.visible=false;rig.visible=true;base.visible=t<2.8||t>11.1&&t<13.7;
   const lift=2.06*(1-smooth(t,0,2.1))+3*(smooth(t,11,12)-smooth(t,12,13.55));
   const seal=smooth(t,1.92,3.54)-smooth(t,7.44,8.94)+smooth(t,13.38,14.93);
   const free=1-seal,spread=.55*free;
   set.position.set(0,.02+lift,-.06+.071*lift);
   arch.scale.x=1+spread/spreadAtRest;
   for(const {sign,pivot} of cups){
     pivot.position.x=sign*(spreadAtRest+spread);
     pivot.rotation.z=sign*(.056*free+.059*sin(lift*2));
   }
   for(const p of pads)p.morphTargetInfluences[0]=smooth(seal,.58,1);
   marker.visible=t>=4.7&&t<7.45||t>=14.9;
   marker.scale.setScalar(t<8?smooth(t,4.7,5.1)*(1-smooth(t,7.11,7.45)):smooth(t,14.9,15.3));
   cut.visible=t<12;
   trim.color.set(t<12?0xecaa4a:0x9fe5ee);
 }
 // Время, цель в координатах слепка, расстояние, азимут и угол подъёма.
 const track=[
   [0,.08,.92,0,11.75,.71,.148],
   [2,.45,.26,.17,6.14,1.016,.138],
   [3.7,1.02,.216,.408,3.11,.687,.052],
   [5.26,1.13,.27,.546,1.364,.422,.062],
   [7.4,1.13,.257,.548,1.05,.265,.022],
   [9.18,1.79,-.335,.535,1.569,.197,.082],
   [10.96,1.806,-.361,.563,1.286,.051,.035],
   [12,.945,.228,.2,5.64,.925,.144],
   [13.66,1.08,.208,.36,3.431,.751,.049],
   [15.1,1.125,.27,.55,1.364,.391,.046],
   [16,1.118,.257,.558,1.12,.262,.015]
 ];
 function view(t){
   let i=1;while(i<track.length-1&&t>track[i][0])i++;
   const a=track[i-1],b=track[i],w=smooth(t,a[0],b[0]);
   const [,x,y,z,distance,azimuth,elevation]=a.map((v,q)=>v+w*(b[q]-v));
   return {target:[x,y+H,z],distance,azimuth,elevation};
 }
 function hide(){saved.visible=base.visible=true;rig.visible=false;}
 hide();
 return {sample,view,hide};
}
