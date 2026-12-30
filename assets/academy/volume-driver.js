// Локальная система головы. X направлен вперёд, Y вверх, Z к правому виску.
// Исходная текстура вымышленного лица. Сечения заданы в миллиметрах, ориентиры в текселях.
export function buildHead(kit,head,neckMat){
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
     if(neckMat&&image===photo){
       neckMat.map?.dispose();
       neckMat.map=tex;neckMat.color.set(0xfff1e8);neckMat.needsUpdate=true;
     }
     for(const material of [skin,complexion,cornea,lidSkin]){
       material.color.set(material===cornea?0xfff6f2:0xfff1e8);
       material.map=tex;material.needsUpdate=true;
     }
     if(!lite&&image===photo){skin.bumpMap=complexion.bumpMap=lidSkin.bumpMap=tex;lidSkin.bumpScale=.00021;skin.bumpScale=.00022; complexion.bumpScale=.00031;}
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
   x+=.69*gauss((y-587)/27)*gauss((f-39)/17);
   x+=.74*gauss((y-623)/88)*gauss((z-42)/15)-.45*gauss((y-826)/18)*gauss((z+21)/8);
   return x+6*gauss((y-1015)/55)*gauss(f/22);
 }
 function shape(y,angle,row=section(y)){
   const [r,front,temple,back,width]=row,c=Math.cos(angle),s=Math.sin(angle),z=r*s;
   const x=c>0?temple+(front-temple)*Math.pow(c,.738)+relief(y,z)*clamp(c*2.9)
      :temple+(temple-back)*c;
   let off=s*width;
   if(c<.52){
     // Выводим кончик брови за край виска без зеркального повтора у волос.
     const k=clamp((723-y)/150),az=.52-c;
     const flat=.854-.49*az;
     off=Math.sign(s)*width*(flat+k*(.854+.084*Math.sin(az*5.4)-flat));
   }
   const around=clamp((.52-c)/.72);
   let uvY=y+around*clamp((y-335)/90)*(y<732?46:46-(y-732)*.54);
   // На затылке выбираем участок без бороды и не переходим на серый фон у мочки.
   const nape=clamp((.14-c)/.52)*clamp((y-532)/114);
   off=off*(1-nape)+nape*Math.sign(s)*(231+53*Math.sin(angle*2.35));
   uvY=uvY*(1-nape)+nape*(631+142*clamp((y-695)/295));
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
 const rows=lite?42:82,cols=lite?54:100;
 const profile=Array.from({length:rows+1},(_,i)=>{
   const y=i<rows*.2?55+390*i/(rows*.2):445+674*(i/rows-.2)/.8;return [y,section(y)];
 });
 // Три независимые пары мышц. Ход в миллиметрах, у края маски смещение плавно
 // сходит к нулю. Запоминаем коэффициенты один раз, на кадре меняются только веса.
 const muscles=[];
 function rig(o,normals){
   const g=o.geometry,base=g.attributes.position;
   const targets=(lite?[0,1,2]:[0,1,2,3,4]).map(()=>new T.BufferAttribute(new Float32Array(base.count*3),3));
   for(let j=0;j<base.count;j++){
     const x=base.getX(j)*1000,y=base.getY(j)*1000,z=base.getZ(j)*1000;
     if(x<33)continue;
     const a=Math.abs(z),front=clamp((x-33)*.03),side=z<0?.85:1;
     const brow=gauss((y-91)/9)*gauss((a-29)/26)*front*clamp((y-79)/8);
     const temple=gauss((a-49)/16)*gauss((y-89)/11)*front;
     const cheek=gauss((a-42)/17)*gauss((y-49)/13)*front*clamp((58-y)/6);
     const corner=gauss((a-28)/12)*gauss((y+8)/9)*front;
     const press=gauss((y+8)/7)*gauss(a/24)*front;
     const jaw=clamp((5-y)/23)*front*gauss(a/60);
     if(!lite){
       // Независимое напряжение губ и односторонний подъём брови при развороте.
       const seal=front*gauss((y+8)/9)*gauss(a/27);
       const fold=front*gauss((a-21)/5.5)*gauss((y-5)/16);
       const wing=front*gauss((a-14)/6)*gauss((y-28)/6);
       const glabella=front*gauss(a/12)*gauss((y-94)/15);
       targets[3].setXYZ(j,.0013*seal-.0012*fold+.0009*wing,-.00028*(y+8)*seal+.0009*corner,z*.000038*(wing+corner));
       targets[4].setXYZ(j,.00086*glabella+.0006*side*brow,
        (z<0?-.00048:.00266)*brow+.0014*temple*side-.0009*corner*side,-.000045*z*brow);
     }
     targets[0].setXYZ(j,.00094*brow,.0039*brow*side+.0012*temple,z*.000025*brow);
     targets[1].setXYZ(j,.0023*cheek-.00062*corner,.0027*cheek+.00165*corner*side+.0006*temple,.00004*z*corner);
     targets[2].setXYZ(j,-.00165*jaw+.0011*press,-.0033*jaw+.00013*(y+8)*press,-.000031*z*press);
   }
   if(normals){
     const n0=g.attributes.normal.array.slice(),points=base.array.slice();
     g.morphAttributes.normal=targets.map(delta=>{
       for(let i=0;i<points.length;i++)base.array[i]=points[i]+delta.array[i];
       g.computeVertexNormals();
       const n=g.attributes.normal.array;
       const change=new Float32Array(n.length);
       for(let i=0;i<n.length;i++)change[i]=n[i]-n0[i];
       return new T.BufferAttribute(change,3);
     });
     base.array.set(points);g.attributes.normal.array.set(n0);
   }
   g.morphAttributes.position=targets;g.morphTargetsRelative=true;
   o.userData.dynamic=true;o.updateMorphTargets();
   muscles.push(o.morphTargetInfluences);
 }
 const complexion=skin.clone();
 // На висках и шее плоская проекция фасного снимка растягивает поры.
 // Разворачиваем кожу вдоль дуги головы на второй UV-сетке. Используем
 // тот же участок щеки с плавным переходом, без загрузки второй карты.
 const sideUV=new T.BufferAttribute(new Float32Array((cols+1)*(rows+1)*3),3);
 const face=patch(head,complexion,cols,rows,(u,v)=>{
   const [y,row]=profile[Math.round(v*rows)];
   const a=2*u-1,theta=pi*(.375*a+.625*a*a*a);
   const p=shape(y,theta,row),dist=Math.abs(theta);
   const band=x=>1-Math.abs(1-((x%2)+2)%2);
   const weight=clamp((dist-.89)/.55)*clamp((y-525)/112);
   const U=142+164*band((dist-.92)*2.12+(y-735)/821);
   const V=614+138*band((y-589)/194+.08*Math.sin(6.3*theta));
   sideUV.setXYZ(Math.round(v*rows)*(cols+1)+Math.round(u*cols),
     (630-Math.sign(a)*U)/1254,1-V/1254,weight*weight*(3-2*weight));
   return p;
 },true).piece;
 face.geometry.setAttribute('ridge',sideUV);
 complexion.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec3 ridge; varying vec3 vRidge;\n'+shader.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\nvRidge=ridge;');
   shader.fragmentShader='varying vec3 vRidge;\n'+shader.fragmentShader.replace(
     '#include <map_fragment>',`
       #ifdef USE_MAP
         vec4 skinFront=texture2D(map,vMapUv);
         vec4 skinSide=texture2D(map,vRidge.xy);
         diffuseColor*=mix(skinFront,skinSide,vRidge.z);
       #endif`);
 };
 const dermis=face.geometry.attributes.position;
 const tones=new T.BufferAttribute(new Float32Array(dermis.count*3),3);
 for(let j=0;j<dermis.count;j++){
   const h=dermis.getY(j)*1000,q=Math.abs(dermis.getZ(j))*1000;
   const shade=1-.28*clamp((h-94)/33)-.13*clamp((-h-20)/42);
   const blood=gauss((h-44)/20)*gauss((q-42)/21)+.52*gauss((h-34)/11)*gauss(q/17);
   tones.setXYZ(j,shade*(1+.075*blood),shade*(1-.055*blood),shade*(1-.044*blood));
 }
 complexion.vertexColors=true;face.geometry.setAttribute('color',tones);
 rig(face,!lite);
 // Мелкая неоднородность поверхностного жира на скулах и лбу. Та же карта
 // работает в зимнем и летнем свете, в малом режиме дополнительной выборки нет.
 if(!lite){
   const pixels=new Uint8Array(128*128*4);
   for(let k=0;k<pixels.length;k+=4){
     const value=203+Math.floor(random()*52);
     pixels[k]=pixels[k+1]=pixels[k+2]=value;pixels[k+3]=255;
   }
   const grain=new T.DataTexture(pixels,128,128);
   grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(10,10);
   grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;
   grain.needsUpdate=true;
   complexion.roughnessMap=grain;complexion.roughness=.69;
 }
 // Наружная раковина и загнутый край хряща.
 for(const s of sides){
   const ear=patch(head,skin,lite?16:28,lite?6:11,(u,v)=>{
     const a=tau*u,ct=Math.cos(a),st=Math.sin(a),r=Math.sin(v*1.86);
     const arch=.5+.5*ct,fold=gauss((v-.655)/.127);
     const z=88.5+5.4*r*ct+fold*(4+arch)+st*2.7*r-14.2*v**10;
     const x=-9-15.5*r*ct-5*r*st+fold*(1.9-2.25*arch)-2*st*st;
     const dx=387+21*v*ct+6*v*st-6*gauss((st+.62)/.33);
     return [x*mm,.035+.034*r*st,z*s*mm,(630-s*dx)/1254,1-(684-102*v*st)/1254];
   });
   ear.piece.castShadow=false;
 }
 // Глаз закрывается по дуге, смыкание начинается чуть раньше у наружного края.
 // Готовые координаты и нормали ключевых поз смешиваются без пересчёта поверхности.
 const lashes=mat(0x39211b,0,.79,{side:T.DoubleSide});
 const cornea=lite?mat(0xcea88f,0,.61,{side:T.DoubleSide})
   :new T.MeshPhysicalMaterial({color:0xcea88f,roughness:.31,metalness:0,
       specularIntensity:.107,side:T.DoubleSide,envMapIntensity:.64});
 // На периферии подвижного века цвет и тень плавно переходят в скулу.
 const lidSkin=skin.clone();
 lidSkin.transparent=true;lidSkin.depthWrite=false;lidSkin.vertexColors=true;
 lidSkin.forceSinglePass=true;
 const eyelids=[];
 for(const sign of sides){
   const n=lite?12:23;
   let blink=0;
   function surface(u,v,part){
     const dist=67+u*163,amp=Math.sin(pi*u)**.77;
     const mid=555-5*u+(sign<0?1:0),upper=mid-34*amp,lower=mid+24*amp;
     const seam=mid+6*amp,top=upper+(seam-upper)*blink,bottom=lower+(seam-lower)*blink;
     let y,tex;
     if(part==='top'){y=487+(top-487)*v;tex=487+(upper-5*amp-487)*v;}
     if(part==='bottom'){y=610+(bottom-610)*v;tex=610+(lower+3*amp-610)*v;}
     if(part==='eye'){y=tex=top+v*(bottom-top);}
     if(part==='lash'){y=tex=top+1.6*amp-amp*(2.5+1.7*u)*v;}
     const p=front(y,dist*sign);
     const dome=amp*.0057*gauss((y-547)/38);
     p[0]+=.00066+dome+(part==='lash'?.00058+amp*v*.00068:0);
     if(part==='eye')p[0]+=.00043*amp*Math.sin(v*pi)*(1-blink);
     p[4]=1-tex/1254;
     return p;
   }
   const parts=['top','bottom','eye','lash'].map(part=>{
     const at=(u,v)=>surface(u,v,part);
     const material=part==='lash'?lashes:part==='eye'?cornea:lidSkin;
     const panel=patch(head,material,n,part==='lash'?1:lite?4:7,at,true);
     panel.piece.castShadow=false;
     const {position,normal,uv}=panel.piece.geometry.attributes;
     if(material===lidSkin){
       const color=new T.BufferAttribute(new Float32Array(position.count*4),4);
       for(let j=0;j<position.count;j++){
         const u=j%(n+1)/n,v=Math.floor(j/(n+1))/(lite?4:7);
         const edge=clamp(Math.min(u,1-u)*7)*clamp((part==='top'?v:1-v)*1.95);
         color.setXYZW(j,1,.985,.99,edge*edge*(3-2*edge));
       }
       panel.piece.geometry.setAttribute('color',color);
     }
     const states=[];
     for(const b of [0,.5,1]){
       blink=b;
       if(b)panel.fill(at);
       states.push([position.array.slice(),normal.array.slice(),uv.array.slice()]);
     }
     if(part==='eye')states[2][1].set(states[1][1]);
     blink=0;
     const fields=[position,normal,uv];
     for(let i=0;i<3;i++)fields[i].array.set(states[0][i]);
     return (b,dx,dy,moved)=>{
       const idx=b<.5?0:1,mix=b*2-idx;
       if(!moved&&part!=='eye')return;
       for(let i=moved?0:2;i<3;i++){
         const a=states[idx][i],end=states[idx+1][i],attr=fields[i],out=attr.array;
         for(let j=0;j<a.length;j++)out[j]=a[j]+mix*(end[j]-a[j]);
         if(part==='eye'&&i===2){
           for(let j=0;j<attr.count;j++){
             const u=j%(n+1)/n,y=(1-out[j*2+1])*1254;
             const w=clamp(Math.min(u,1-u)*3.2)*clamp((37-Math.abs(y-546))/13)/1254;
             out[j*2]+=dx*w;out[j*2+1]+=dy*w;
           }
         }
         attr.needsUpdate=true;
       }
     };
   });
   eyelids.push((b,dx,dy)=>{
     b=clamp(b+(sign<0?.08:-.08)*b*(1-b));
     for(const pose of parts)pose(b,dx,dy,blink!==b);
     blink=b;
   });
 }
 // Масса волос повторяет голову. У виска короткая растушёвка, над ухом выстриг.
 // Направление прядей плавно меняется от виска к затылку.
 const locks=[],rgb=[],tint=new T.Color();
 // Направление прядей меняется от виска к затылку. Слой коротких волос
 // с просветами по краям запекается один раз, отдельно от текстуры лица.
 function comb(){
   const c=document.createElement('canvas'),w=c.width=lite?512:1024,h=c.height=w/3|0;
   const pen=c.getContext('2d');
   if(!pen)return null;
   const layers=['#221912','#38291f','#564030','#463123','#2b1f18','#634d3a','#8e7c68'];
   const g=pen.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#1c130e');g.addColorStop(.56,'#33251e');g.addColorStop(.92,'#574033');
   g.addColorStop(1,'#8a6150');pen.fillStyle=g;pen.fillRect(0,0,w,h);
   const count=lite?3800:12500;
   pen.lineCap='round';
   for(let j=0;j<count;j++){
     const x=random()*w,y=random()*h,u=x/w,v=y/h;
     const length=h*(.022+.152*random())*(1-.55*v);
     const turn=(.3*Math.sin(u*6.28)+.18*Math.cos(51*u+v*5)+.32*(random()-.5))*length;
     pen.strokeStyle=layers[j%29===0?6:(random()*6)|0];
     pen.globalAlpha=.31+random()*.62;pen.lineWidth=(.32+.94*random())*(lite?.74:1);
     pen.beginPath();pen.moveTo(x,y-length);
     pen.quadraticCurveTo(x+turn*.75+1.4*Math.sin(x),y-length*.54,x+turn,y);pen.stroke();
   }
   pen.globalAlpha=1;
   const pixels=pen.getImageData(0,0,w,h);
   for(let k=0;k<w;k++){
     const limit=h*(.95+.013*Math.sin(k*.22)+.028*random());
     for(let j=0;j<h;j++){
       const edge=Math.min(k,w-1-k)-(.003+.004*Math.sin(j*.067))*w;
       if(j>limit||edge<0||((h-j)<h*.11||edge<.016*w)&&random()>Math.min((limit-j)/(.082*h),edge/(.012*w)))
         pixels.data[4*(j*w+k)+3]=0;
     }
   }
   pen.putImageData(pixels,0,0);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=lite?1:4;
   return map;
 }
 const fibreMap=comb();
 const scalp=mat(fibreMap?0xf9eee1:0x432d24,0,.68,{side:T.DoubleSide,map:fibreMap,alphaTest:.39});
 if(!lite&&fibreMap){scalp.bumpMap=fibreMap;scalp.bumpScale=.00037;}

 function hairPoint(u,v){
   const angle=(u-.5)*(3.972-.071*v+.027*Math.sin(5.52*v))+pi,d=Math.abs(angle-pi);
   const hairline=806-244*gauss((d-1.496)/.283)-116*gauss((d-1.97)/.12)
     -24*gauss((d-1.87)/.22)+4*Math.sin(85*u)+5*Math.cos(234*u);
   const y=287+v*(hairline-287);
   const [x,h,z]=shape(y,angle);
   const depth=.00034+.0048*(1-v*v)+.00039*Math.sin(154*u+v*5);
   return [x+depth*Math.cos(angle),h,z+depth*Math.sin(angle),
     u,1-v];
 }
 patch(head,scalp,lite?36:78,lite?7:13,hairPoint);
 function fiber(p,q,w,color){
   const x=q[0]-p[0],z=q[2]-p[2],k=w/(Math.hypot(x,z)||1);
   locks.push(...p.slice(0,3),p[0]+z*k,p[1]+w*.33,p[2]-x*k,...q.slice(0,3));
   tint.set(color);
   for(const f of [.51,.77,1.22])rgb.push(tint.r*f,tint.g*f,tint.b*f);
 }
 for(let i=0;i<(lite?405:2430);i++){
   const u=random(),v=i%4?.22+.76*random():.85+.14*random();
   const a=(u-.5)*3.94+pi,sweep=(.002+.0032*random())*Math.sin(a);
   const span=.016+.052*random(),l=.0007+.00185*random();
   const p=hairPoint(u,v);
   const q=hairPoint(u+sweep+.005*(random()-.5),v+span);
   q[0]+=l*Math.cos(a);q[2]+=l*Math.sin(a);
   fiber(p,q,.00038+random()*.00075,i%29===0?0x947f6d:i%7?0x362319:0x5e4433);
 }
 // Короткий неровный переход от бакенбардов к виску.
 for(const s of sides)for(let i=0;i<(lite?58:296);i++){
   const v=.12+.878*random(),b=s>0?0:1;
   const p=hairPoint(b,v),q=hairPoint(b,v+.07*random());
   const reach=.0011+.0058*random();
   p[0]-=.0011;p[2]+=s*.0019;
   q[0]+=reach;q[1]-=.0003+.0042*random();q[2]+=s*(.00069-reach*.36);
   fiber(p,q,.00054,i%5?0x503b2b:0x8c644b);
 }
 // У линии роста волос тёмная масса разбивается на отдельные сужающиеся пряди.
 for(let i=0;i<(lite?142:760);i++){
   const u=random(),v=.886+.077*random(),angle=(u-.5)*3.94+pi;
   if(Math.abs(Math.abs(u-.5)-.38)<.055)continue;
   const p=hairPoint(u,v),q=hairPoint(u+.007*(random()-.5),.94+.062*random());
   const h=.0013+.0021*random();
   p[0]+=h*Math.cos(angle);p[2]+=h*Math.sin(angle);
   q[0]+=.002*Math.cos(angle);q[2]+=.002*Math.sin(angle);
   q[1]-=.0009+.005*random();
   fiber(p,q,.00083,i%6?0x372319:0x735544);
 }
 function flushHair(animated){
   const fuzz=new T.BufferGeometry();
   fuzz.setAttribute('position',new T.Float32BufferAttribute(locks,3));
   fuzz.setAttribute('color',new T.Float32BufferAttribute(rgb,3));fuzz.computeVertexNormals();
   const detail=mesh(head,fuzz,mat(0xffffff,.02,.89,{side:T.DoubleSide,vertexColors:true}));
   detail.castShadow=false;
   if(animated)rig(detail,false);
   locks.length=rgb.length=0;
 }
 flushHair(false);
 // Короткая щетина вдоль линии челюсти и отдельные волоски бровей.
 if(!lite)for(let i=0;i<1390;i++){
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
 flushHair(true);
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
 // Две утопленные по цвету светоотражающие полосы повторяют кривизну оболочки.
 const inlay=mat(0x456482,.33,.41,{side:T.DoubleSide});
 const copper=mat(0xf6a934,.31,.38,{side:T.DoubleSide});
 for(const s of sides)for(let k=0;k<2;k++){
   patch(hat,k?copper:inlay,6,2,(u,v)=>{
     const a=s*(.488+u*.739+.082*v+.013*k);
     const [x,y,z]=dome(a/tau,.827+v*(k?.015:.048)+k*.057);
     return [x+.00094*Math.cos(a),y+.00023,z+.00094*Math.sin(a)];
   });
 }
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
 const blinks=[1.731,5.475,8.48,12.21,15.292,19.29,21.773];
 const step=(t,at,d)=>{const u=clamp((t-at)/d);return u*u*(3-2*u);};
 const hold=(t,a,b,d)=>step(t,a,d)-step(t,b,d);
 let lastBlink=-1,gazeX=0,gazeY=0;
 return function expression(t,look,check){
   portrait();
   // Сначала глаза переводятся на цель, затем голова догоняет взгляд.
   // Поза получается из времени кадра, включая перемотку, без случайного дрейфа.
   const turn=hold(t,15.34,15.83,.16)-hold(t,20.06,20.57,.18);
   const forks=hold(t,.22,1.04,.18)+hold(t,12.34,13.2,.18);
   const lift=hold(t,6.35,7.15,.22),verify=hold(t,3.8,5.77,.57)+hold(t,13.09,14.61,.39);
   const rigour=.72*check+.24*verify;
   const brow=.79*hold(t,15.12,16.78,.41)+.56*lift-.6*rigour+.09*Math.sin(2.16*t);
   const cheek=.56*rigour+.35*look+.21*hold(t,7.62,8.42,.34);
   const jaw=.24+.17*Math.sin(1.59*t-.7)+.39*turn-.56*verify-.17*check;

   let blink=0;
   for(const at of blinks){
     const dt=t-at;
     if(dt>-.079&&dt<.162){
       const lid=dt<0?step(dt,-.079,.077):1-step(dt,.014,.148);
       blink=at===12.21?.76*lid:lid;
     }
   }
   const focus=hold(t,1.34,2.38,.46)+hold(t,4.52,6.17,.54)+hold(t,13.28,15.10,.6);
   const shift=hold(t,15.21,17.41,.7)-.45*hold(t,7.63,9.12,.51);
   for(const weights of muscles){
     weights[0]=brow-.18*blink+.09*Math.sin(4.05*t)*verify;
     weights[1]=cheek+.23*blink-.07*Math.sin(1.59*t);
     weights[2]=jaw-.16*focus+.08*Math.sin(3.21*t);
     if(!lite){
       weights[3]=.79*focus+.12*Math.sin(1.59*t)+.18*look;
       weights[4]=shift-.32*focus+.15*lift;
     }
   }
   const squint=.125*rigour+.095*look+.022*focus;
   blink=Math.round((blink+(1-blink)*squint)*64)/64;
   const fix=2.2*hold(t,2.77,3.47,.089)-3.4*hold(t,4.95,5.64,.1)
      +3.8*hold(t,8.02,9.33,.115)-4.5*hold(t,11.02,11.78,.14)
      +3.3*hold(t,17.92,19.21,.17);
   const dx=Math.round(15.6*turn+6*look+fix+1.6*hold(t,15.91,16.3,.15)+.84*Math.sin(t*2.85));
   const dy=Math.round(6*forks+3.9*check-5.3*lift-1.6*look+.73*Math.sin(1.26*t));
   if(blink===lastBlink&&dx===gazeX&&dy===gazeY)return;
   for(const move of eyelids)move(blink,dx,dy);
   lastBlink=blink;gazeX=dx;gazeY=dy;
 };
}
