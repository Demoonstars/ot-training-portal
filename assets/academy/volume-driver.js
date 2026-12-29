// Локальная система головы. X направлен вперёд, Y вверх, Z к правому виску.
// Исходная текстура вымышленного лица. Сечения заданы в миллиметрах, ориентиры в текселях.
export function buildHead(kit,head){
 const {T,group,mesh,mat,box,ball,cyl,tube,lite}=kit;
 const pi=Math.PI,tau=2*pi,sides=[1,-1],mm=.001;
 const clamp=x=>Math.max(0,Math.min(1,x)),gauss=x=>Math.exp(-x*x);
 let seed=21798;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 const skin=mat(0xc98966,0,.79,{side:T.DoubleSide});
 let started=false;
 function portrait(){
   if(started||typeof Image==='undefined')return;
   started=true;
   const photo=new Image();
   photo.decoding='async';
   function apply(image){
     if(!kit.root.parent)return;
     const tex=new T.Texture(image);
     tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=lite?1:4;tex.needsUpdate=true;
     skin.color.set(0xfff1e8);skin.map=tex;
     if(!lite&&image===photo){skin.bumpMap=tex;skin.bumpScale=.00023;}
     skin.needsUpdate=true;kit.invalidate?.();
   }
   photo.onload=()=>apply(photo);
   photo.onerror=()=>{
     if(!kit.root.parent)return;
     // На слабой сети не запрашиваем более тяжёлый файл. Если фото недоступно,
     // оставляем читаемый силуэт и мимику на упрощённой процедурной текстуре.
     if(!lite&&!photo.src.endsWith('-lite.webp')){
       photo.src=new URL('./art/operator-lite.webp',import.meta.url);
       return;
     }
     const tile=document.createElement('canvas');tile.width=tile.height=256;
     const c=tile.getContext('2d');if(!c)return;
     c.scale(256/1254,256/1254);
     c.fillStyle='#ca926f';c.fillRect(0,0,1254,1254);
     c.fillStyle='#352723';c.fillRect(0,0,1254,182);
     const spot=(x,y,w,h,tint)=>{
       c.fillStyle=tint;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
     };
     for(const s of sides){
       const x=630+s*151;
       spot(x,475,93,13,'#5d4031');spot(x,546,62,20,'#d7c6ba');
       spot(x,546,23,21,'#422a1f');spot(x-5,539,5,4,'#eee0d5');
       spot(630+s*44,740,17,7,'#603729');
     }
     spot(630,876,116,15,'#a76653');spot(630,877,111,4,'#6b392a');
     apply(tile);
   };
   photo.src=new URL('./art/operator'+(lite?'-lite':'')+'.webp',import.meta.url);
 }
 // Кусочно-кубический профиль. Независимые глубины скул и затылка сохраняют силуэт сбоку.
 const sections=[
 //  y    R    X     X виска  X затылка   половина ширины UV
  [ 55, 39,   30,   -10, -61, 190],
  [200, 74,   77,    -9, -94, 285],
  [347, 82,   88,    -9,-102, 323],
  [460, 84,   95,    -7,-103, 333],
  [532, 84,   92,    -6,-100, 331],
  [606, 86,   94,    -6, -96, 330],
  [684, 84,   97,    -5, -89, 328],
  [765, 81,   98,    -4, -78, 325],
  [840, 77,   99,    -1, -60, 314],
  [902, 74,   98,     9, -49, 305],
  [961, 68,   95,    19, -36, 281],
  [1021,56,   96,    31, -15, 239],
  [1067,44,   95,    45,  14, 176],
  [1100,29,   87,    60,  41, 128],
  [1119, 3,   72,    68,  63,  13]
 ];
 function section(y){
   let i=0;
   while(i<sections.length-2&&sections[i+1][0]<y)i++;
   const a=sections[i],b=sections[i+1],l=sections[i-1]||a,r=sections[i+2]||b;
   const h=b[0]-a[0],t=clamp((y-a[0])/h),u=1-t;
   const value=j=>a[j]*u*u*(1+2*t)+b[j]*t*t*(1+2*u)
       +h*t*u*(u*(b[j]-l[j])/(b[0]-l[0])-t*(r[j]-a[j])/(r[0]-a[0]));
   return [value(1),value(2),value(3),value(4),value(5)];
 }
 const level=y=>.071-(y-546)*.000237;
 const normal=(a,b)=>a/Math.max(.00001,b);
 function relief(y,z){
   const f=Math.abs(z);
   // Надбровье, глазницы и переход от нижнего века к скуле.
   let x=5.1*gauss((y-468)/34)*gauss((f-31)/27)-7.4*gauss((y-543)/43)*gauss((f-35)/17)
     +6.8*gauss((y-627)/76)*gauss((f-46)/20)-2.4*gauss((y-786)/68)*gauss((f-50)/16);
   // Спинка носа, кончик, крылья и небольшая поднутрённая область под ними.
   x+=gauss(z/11.9)*(12.7*gauss((y-588)/93)+14.4*gauss((y-667)/79));
   x+=11.8*gauss((y-705)/46)*gauss(z/13.7)+10.8*gauss((y-720)/28)*gauss((f-14)/6.7);
   x-=5.9*gauss((y-738)/11)*gauss((f-11.8)/4.3);
   x+=6.3*gauss((y-750)/16)*gauss(z/4.7);
   const fold=19+.136*(y-738);
   x-=2.2*gauss((y-800)/57)*gauss((f-fold)/3.1);
   // Кожная перегородка, две дуги губ, уголки и подбородок.
   x-=1.4*gauss((y-801)/32)*gauss(z/3.3);
   const lip=gauss(f/23);
   x+=lip*(5.6*gauss((y-860)/18)+7.1*gauss((y-894)/19)-2.4*gauss((y-878)/6)-3.5*gauss((y-936)/18));
   x-=2.8*gauss((y-884)/20)*gauss((f-29)/5);
   return x+6*gauss((y-1015)/55)*gauss(f/22);
 }
 function shape(y,angle,row=section(y)){
   const [r,front,temple,back,width]=row,c=Math.cos(angle),s=Math.sin(angle),z=r*s;
   const x=c>0?temple+(front-temple)*Math.pow(c,.738)+relief(y,z)*clamp(c*2.9)
      :temple+(temple-back)*c;
   let off=s*width;
   if(c<.52)off=Math.sign(s)*width*(.854-.49*(.52-c));
   const uvY=c<.52?y-clamp((.52-c)/.82)*Math.max(0,y-330)*.39:y;
   return [x*mm,level(y),z*mm,(630-off)/1254,1-uvY/1254];
 }
 function front(y,du){
   const row=section(y);return shape(y,Math.asin(Math.max(-.998,Math.min(.998,normal(du,row[4])))),row);
 }
 // Развёртка сетки не требует дополнительных библиотек.
 function patch(host,material,n,m,point,dynamic=false){
   const g=new T.BufferGeometry(),verts=new Float32Array((n+1)*(m+1)*3),uvs=new Float32Array((n+1)*(m+1)*2),ix=[];
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
     const a=j*(n+1)+i,b=a+n+1;
     ix.push(a,a+1,b,b,a+1,b+1);
   }
   const pos=new T.BufferAttribute(verts,3),uv=new T.BufferAttribute(uvs,2);
   g.setAttribute('position',pos);g.setAttribute('uv',uv);g.setIndex(ix);
   function fill(cb){
     let p=0;
     for(let j=0;j<=m;j++)for(let i=0;i<=n;i++,p++){
       const [x,y,z,u=i/n,v=1-j/m]=cb(i/n,j/m);
       pos.setXYZ(p,x,y,z);uv.setXY(p,u,v);
     }
     pos.needsUpdate=uv.needsUpdate=true;g.computeVertexNormals();
   }
   fill(point);
   const piece=mesh(host,g,material);
   if(dynamic){piece.userData.dynamic=true;piece.frustumCulled=false;}
   return {piece,fill};
 }
 // Концентрация вершин на овале лица, в особенности между бровями и губами.
 const rows=lite?40:82,cols=lite?54:100;
 const profile=Array.from({length:rows+1},(_,i)=>{
   const y=i<rows*.2?55+390*i/(rows*.2):445+674*(i/rows-.2)/.8;return [y,section(y)];
 });
 patch(head,skin,cols,rows,(u,v)=>{
   const [y,row]=profile[Math.round(v*rows)];
   const a=2*u-1;
   return shape(y,pi*(.375*a+.625*a*a*a),row);
 });
 // Наружная раковина и загнутый край хряща.
 for(const s of sides){
   const ear=patch(head,skin,lite?16:28,lite?6:11,(u,v)=>{
     const a=tau*u,ct=Math.cos(a),st=Math.sin(a),depth=3.6*gauss((v-.81)/.14)-1.8*gauss((v-.4)/.22);
     const z=89+5*v*ct+1.53*depth+v*st*3-5*v**10;
     const x=-8-17*v*ct-6.1*v*st+depth;
     const dx=376+46*v*ct+14*v*st;
     return [x*mm,.036+.036*v*st,z*s*mm,(630-s*dx)/1254,1-(687-145*v*st)/1254];
   });
   ear.piece.castShadow=false;
   // Внутренний край уходит под височную область и мочку.
   patch(head,skin,16,2,(u,v)=>{
     const ct=Math.cos(tau*u),st=Math.sin(tau*u);
     return [(-8-16*ct-6.1*st)*mm,.036+.035*v*st,(69+v*(14+5*ct+3*st))*s*mm,
       (630-s*(374+46*ct+14*st))/1254,1-(687-145*st)/1254];
   });
 }
 // Обе дуги век и роговица делят один профиль. При моргании глаз закрывается
 // по кривой века, рисунок радужки остаётся на месте до самого смыкания.
 const lashes=mat(0x51352b,0,.68,{side:T.DoubleSide});
 const eyelids=[];
 for(const sign of sides){
   const n=lite?12:19;
   let blink=0;
   function surface(u,v,part){
     const dist=67+u*163,amp=Math.sin(pi*u)**.77;
     const mid=555-5*u,upper=mid-35*amp,lower=mid+25*amp;
     const seam=mid+5*amp,top=upper+(seam-upper)*blink,bottom=lower+(seam-lower)*blink;
     let y,tex;
     if(part==='top'){y=487+(top-487)*v;tex=487+(upper-5*amp-487)*v;}
     if(part==='bottom'){y=610+(bottom-610)*v;tex=610+(lower+3*amp-610)*v;}
     if(part==='eye'){y=tex=top+v*(bottom-top);}
     if(part==='lash'){y=tex=top-amp*3*v;}
     const p=front(y,dist*sign);
     p[0]+=(part==='lash'?.00107:.00056)+amp*.0053*gauss((y-547)/38);
     p[4]=1-tex/1254;
     return p;
   }
   const parts=['top','bottom','eye','lash'].map(part=>{
     const at=(u,v)=>surface(u,v,part);
     const panel=patch(head,part==='lash'?lashes:skin,n,part==='lash'?1:lite?4:7,at,true);
     panel.piece.castShadow=false;
     return {panel,at};
   });
   const eye=parts[2].panel.piece.geometry.getAttribute('uv'),base=eye.array.slice();
   eyelids.push((b,dx,dy)=>{
     if(blink!==b){
       blink=b;
       for(const {panel,at} of parts)panel.fill(at);
       base.set(eye.array);
     }
     for(let i=0;i<eye.count;i++){
       const u=i%(n+1)/n,y=(1-base[2*i+1])*1254;
       const k=Math.sin(pi*u)**2*clamp((34-Math.abs(y-546))/14)/1254;
       eye.setXY(i,base[2*i]+dx*k,base[2*i+1]+dy*k);
     }
     eye.needsUpdate=true;
   });
 }
 // Короткий затылок тёмными прядями, волосяной покров и боковые бакенбарды.
 const locks=[],rgb=[],tint=new T.Color();
 function hairPoint(u,v){
   const angle=(u-.5)*3.94+pi,d=Math.abs(angle-pi);
   const y=290+v*(480-134*gauss((d-1.6)/.33)-96*gauss((d-1.96)/.081)+7*Math.sin(88*u)+4*Math.cos(234*u));
   const [x,h,z]=shape(y,angle);
   return [x+.002*Math.cos(angle),h,z+.0027*Math.sin(angle),.5+.164*Math.sin(11*u),1-(78+72*v)/1254];
 }
 patch(head,skin,lite?32:78,13,hairPoint);
 function fiber(p,q,w,color){
   const x=q[0]-p[0],z=q[2]-p[2],k=w/(Math.hypot(x,z)||1);
   locks.push(...p.slice(0,3),p[0]+z*k,p[1]+w*.33,p[2]-x*k,...q.slice(0,3));
   tint.set(color);
   for(const f of [.51,.77,1.22])rgb.push(tint.r*f,tint.g*f,tint.b*f);
 }
 for(let i=0;i<(lite?340:2140);i++){
   const u=random(),v=.19+.81*random();
   if(Math.abs(Math.abs(u-.5)-.38)<.046&&v>.66)continue;
   const p=hairPoint(u,v),q=hairPoint(u+.012*(random()-.5),v+.017+.064*random());
   const a=(u-.5)*3.94+pi,b=.001+.003*random();
   q[0]+=b*Math.cos(a);q[2]+=b*Math.sin(a);
   fiber(p,q,.0012,i%5?0x34251c:0x594130);
 }
 // Короткая щетина вдоль линии челюсти и отдельные волоски бровей.
 if(!lite)for(let i=0;i<1050;i++){
   const s=i%2?1:-1,y=754+346*random(),w=section(y)[4],d=w*random();
   if(y<945&&(d<145||d<270&&y<844))continue;
   const p=front(y,d*s),q=p.slice();
   q[0]+=.00048+random()*.0009;q[1]-=.00055+random()*.0012;q[2]+=s*(.00032+random()*.001);
   fiber(p,q,.00034,i%5?0x4c3021:0x967965);
 }
 for(const s of sides)for(let i=0;i<(lite?28:102);i++){
   const u=random(),a=64+u*208,y=478-18*Math.sin(pi*u)+u*u*10+25*random();
   const p=front(y,a*s),q=front(y-11+16*u,(a+17)*s);q[0]+=.0017;
   fiber(p,q,.00059,i%4?0x492c1f:0x6a4832);
 }
 const fuzz=new T.BufferGeometry();
 fuzz.setAttribute('position',new T.Float32BufferAttribute(locks,3));fuzz.setAttribute('color',new T.Float32BufferAttribute(rgb,3));fuzz.computeVertexNormals();
 mesh(head,fuzz,mat(0xffffff,.02,.89,{side:T.DoubleSide,vertexColors:true})).castShadow=false;
 // Оболочка каски с формованным козырьком и тремя продольными рёбрами.
 const plastic=mat(0xf1f0e5,.06,.37,{side:T.DoubleSide}),edge=mat(0xd0d5d6,.18,.31);
 const band=mat(0x202838,.1,.79),clip=mat(0x42546a,.36,.33),metal=mat(0xb1b5b4,.79,.38);
 const hat=group(head,-.004,.127,0);
 hat.rotation.z=-.041;
 const dome=(u,v)=>{
   const a=tau*u,b=v*pi/2,h=Math.sin(b);
   return [.129*h*Math.cos(a)-.009,.111*Math.cos(b)+.01*h+.011*h*Math.cos(a),.111*h*Math.sin(a)];
 };
 patch(hat,plastic,lite?38:68,lite?9:19,dome);
 const lip=(u,v)=>{
   const [x,y,z]=dome(u,1),c=Math.cos(tau*u),s=Math.sin(tau*u),k=Math.pow(Math.max(0,c),4);
   const r=.009+.052*k;
   return [x+r*c*v,y-.004*v-.01*k*v*v,z+(.012+.01*k)*s*v];
 };
 patch(hat,plastic,lite?40:76,4,lip);
 const loop=(v,y)=>Array.from({length:42},(_,i)=>{const a=lip(i/42,v);a[1]+=y;return a;});
 tube(hat,edge,loop(1,-.002),.0025,true);
 tube(hat,plastic,loop(.05,.003),.0032,true);
 const seal=group(hat,-.009,.004,0);seal.rotation.z=.078;
 cyl(seal,band,0,0,0,.105,.017,.106,32).scale.z*=.913;
 for(const z of [-.046,0,.046]){
   const line=[];
   for(let j=0;j<=13;j++){
     const a=-1.05+2.01*j/13,s=Math.sqrt(1-z*z/(.111*.111));
     line.push([-.009+.129*s*Math.sin(a),.109*s*Math.cos(a)+.008*Math.abs(Math.sin(a))+.01*Math.sin(a),z]);
   }
   tube(hat,plastic,line,z?.005:.009);
 }
 for(const s of sides){
   box(hat,plastic,-.029,.025,s*.108,.064,.035,.01,.004);
   box(hat,band,-.029,.032,s*.113,.045,.009,.002);
   box(hat,clip,-.029,.029,s*.114,.035,.003,.002);
   if(!lite)box(hat,plastic,-.029,.048,s*.096,.061,.018,.014,.003);
   if(!lite)for(let k=0;k<4;k++){
     box(hat,edge,-.051+.014*k,.051,s*.102,.009,.004,.004,.001);
     box(hat,clip,-.051+.014*k,.051,s*.104,.007,.002,.001);
   }
   for(const x of [-.052,-.007])ball(hat,metal,x,.019,s*.113,.0023);
 }
 box(hat,clip,-.113,-.007,0,.022,.042,.068,.008);
 cyl(hat,band,-.128,-.007,0,.02,.018,.02,20).rotation.z=pi/2;
 if(!lite)for(let i=0;i<16;i++){
   const a=i*tau/16;box(hat,clip,-.129,.02*Math.cos(a)-.007,.02*Math.sin(a),.014,.003,.002).rotation.x=a;
 }
 let lastBlink=0,gazeX=0,gazeY=0;
 return function expression(t,look,check){
   portrait();
   let blink=0;
   for(const at of [1.731,5.475,8.48,12.21,15.292,19.29,21.773]){
     const dt=t-at;
     if(dt>-.08&&dt<.133)blink=Math.max(blink,Math.pow(Math.cos((dt<0?dt/.08:dt/.133)*pi/2),1.35));
   }
   // Переход взгляда немного опережает поворот головы. Поза зависит только от времени.
   const scan=.25*(Math.tanh((t-15.53)*7)-Math.tanh((t-16.33)*6));
   const dx=Math.round(15*scan+7*look+1.6*Math.tanh(5*Math.sin(t*1.72)));
   const dy=Math.round(5*check+1.1*Math.sin(t*.94));
   if(Math.abs(blink-lastBlink)<.015&&blink>0&&blink<1)blink=lastBlink;
   if(blink===lastBlink&&dx===gazeX&&dy===gazeY)return;
   lastBlink=blink;
   for(const move of eyelids)move(lastBlink,dx,dy);
   gazeX=dx;gazeY=dy;
 };
}
