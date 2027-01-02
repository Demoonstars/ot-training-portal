// Общая карта трёх вымышленных персонажей. Размеры в миллиметрах, взгляд по +Z.
// Кривая силуэта замыкается на затылке. Между персонажами делится только текстура.
import {random,texture} from './volume-kit.js?v=3';
const ids={guard:0,walker:1,driver:2};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const gauss=x=>Math.exp(-x*x);
const atlases=new WeakMap(),images=new Map(),ready=new Map();
export function prepareFaces(lite){
 if(images.has(lite))return images.get(lite);
 const src=new URL(lite?'./art/shift-faces-lite.webp':'./art/shift-faces.webp',import.meta.url);
 const pending=new Promise(resolve=>{
   const pic=new Image();pic.decoding='async';
   pic.onload=()=>{ready.set(lite,pic);resolve(pic);};pic.onerror=()=>{images.delete(lite);resolve(null);};
   pic.src=src.href;
 });
 images.set(lite,pending);return pending;
}
function atlas(k){
 if(atlases.has(k.root))return atlases.get(k.root);
 const image=ready.get(k.lite);
 if(image){
   const map=new k.T.Texture(image);
   map.colorSpace=k.T.SRGBColorSpace;map.anisotropy=k.lite?1:4;map.needsUpdate=true;
   atlases.set(k.root,map);return map;
 }
 // Вне сети остаётся локальная карта с тем же расположением глаз, бровей и губ.
 const map=texture(k.lite?768:1536,k.lite?512:1024,(c,w,h)=>{
   c.scale(w/1536,h/1024);
   for(const cx of [267,771,1293]){
     c.fillStyle=cx===771?'#dfaa87':'#bc856a';c.fillRect(cx-261,0,523,1024);
     for(const side of [-1,1]){
       const x=cx+side*104;
       for(const [color,y,w,h] of [['#54362b',337,63,12],['#ece3cd',384,43,14],['#44332b',384,17,17],['#171d25',384,8,11],['#fff4d8',378,3,3]]){
         c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
       }
     }
     c.fillStyle='#9f5443';c.beginPath();c.ellipse(cx,628,73,15,0,0,Math.PI*2);c.fill();
   }
 });
 atlases.set(k.root,map);map.anisotropy=k.lite?1:4;
 prepareFaces(k.lite).then(pic=>{
   if(!pic||!k.root.parent)return;
   const cv=map.image,ctx=cv.getContext('2d');ctx.resetTransform();
   ctx.drawImage(pic,0,0,cv.width,cv.height);map.needsUpdate=true;k.invalidate?.();
 });
 return map;
}
// Y, половина ширины, точка спереди, глубина затылка, полуширина на карте.
const profile=[
 [178,2,-14,-18,4],[166,36,33,-65,104],[151,60,65,-92,168],[130,75,82,-105,206],
 [109,81,91,-106,220],[94,82,94,-105,225],[82,81,95,-101,224],[68,80,93,-96,220],
 [55,81,94,-88,221],[42,82,95,-81,220],[30,80,94,-73,217],[16,77,94,-63,213],
 [3,75,95,-53,207],[-9,72,95,-43,199],[-19,68,93,-29,192],[-30,61,92,-8,176],
 [-39,54,94,12,153],[-48,43,94,32,127],[-55,29,89,49,85],[-60,16,82,60,47],[-62,1,73,70,2]
];
function slice(y,d){
 let j=0;while(j<profile.length-2&&profile[j+1][0]>y)j++;
 const a=profile[j],b=profile[j+1],u=clamp((a[0]-y)/(a[0]-b[0]));
 const row=[0];
 for(let i=1;i<5;i++){
   const prev=profile[j-1]||a,next=profile[j+2]||b;
   const s=(b[i]-prev[i])/(b[0]-prev[0])*(b[0]-a[0]);
   const e=(next[i]-a[i])/(next[0]-a[0])*(b[0]-a[0]);
   row.push(a[i]+(b[i]-a[i])*smooth(u)+u*(1-u)*((1-u)*s-u*e));
 }
 const jaw=smooth((27-y)/54),temple=gauss((y-76)/32);
 row[1]*=1+([.038,-.049,.011][d]*jaw)+[.012,-.025,-.012][d]*temple;
 row[2]+=[2,0,1.3][d]*jaw;
 return row;
}
function relief(d,x,y){
 const a=Math.abs(x),orbit=gauss((a-33)/16);
 const lid=(y-67+.038*(a-33))/6.2;
 const tip=[0,-1.7,1][d];
 const ridge=gauss(a/(9.5+gauss((y-36)/22)*2.1));
 const nose= ridge*(18*gauss((y-45)/29)+15*gauss((y-28-tip)/9.6))
   +10.2*gauss((a-13.6)/6.7)*gauss((y-24)/6.5)
   -4.1*gauss((a-11)/4)*gauss((y-21)/2.8)
   +3.8*gauss(a/4.7)*gauss((y-19)/4.3);
 const brow=5.8*gauss((y-82-.082*(a-33))/8.4)*gauss((a-32)/23);
 const eye=orbit*(-6.1*gauss((y-68)/13)+4.6*gauss(lid)+1.4*gauss((lid-1.08)/.31)
   -1.32*gauss((lid-1.63)/.32)+1.33*gauss((lid+.94)/.34)-.75*gauss((lid+1.62)/.51));
 const cheek=(7.1*gauss((y-44)/17)+1.9*gauss((y-18)/20))*gauss((a-43)/19);
 const crease=-2.5*gauss((a-19-.36*(22-y))/3.2)*gauss((y-7)/19);
 const lips=gauss(a/21)*(4.1*gauss((y+3.6-.81*gauss((a-5)/2))/3.5)+5.2*gauss((y+11)/3.7)
   -2.37*gauss((y+7.7)/1.31)-2.5*gauss((y+20)/4.6))
   -2.7*gauss((a-26)/5.7)*gauss((y+8)/4.85)-gauss(a/2.5)*gauss((y-6)/7);
 // Переход крыла носа в щёку, парные выступы над губой и мягкая ямка подбородка.
 const philtrum=1.09*gauss((a-4.1+.06*y)/1.95)*gauss((y-6)/6.7);
 const alar=-1.38*gauss((a-18.8+.16*(y-24))/2.1)*gauss((y-23)/6.1);
 // Короткие складки под нижними веками, височная ямка, разграничение
 // верхней части щеки и наружного края глазницы.
 const swell=(d===1?.49:1)*(.78*gauss((y-56.2-.009*(a-35)**2)/3.3)-
   .54*gauss((y-53.6-.015*(a-35)**2)/2.3))*gauss((a-35)/15);
 const temple=-1.52*gauss((a-66)/9)*gauss((y-76)/24);
 const chin=(3.65*gauss(x/23)-[.96,.29,.61][d]*gauss(x/4))*gauss((y+37)/12);
 return nose+brow+eye+cheek+crease+lips+chin+alar+philtrum+swell+temple;
}
function surface(row,d,x,y){
 const w=Math.sqrt(Math.max(0,1-(x/row[1])**2));
 return row[2]+(row[3]-row[2])*.5*(1-w)+w*relief(d,x,y);
}
// Поры и мелкие заломы в координатах поверхности. Одна плитка рельефа
// на троих, без зависимости от разрешения фотокарты или от положения глаз.
const reliefMaps=new WeakMap();
function dermis(k){
 if(reliefMaps.has(k.root))return reliefMaps.get(k.root);
 const rng=random(27393);
 const bump=texture(256,256,(c,w,h)=>{
   const tex=c.createImageData(w,h),a=tex.data;
   const field=new Float32Array(w*h);
   const id=(x,y)=>(x&255)+((y&255)<<8);
   for(let i=0;i<field.length;i++)field[i]=rng()-.5;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const n=field[id(x,y)],f=field[id(x+1,y)]+field[id(x-1,y)]+field[id(x,y+1)]+field[id(x,y-1)];
     const j=4*id(x,y);
     a[j]=152+30*n+7*f;a[j+1]=204+29*n+6*f;a[j+2]=128+24*field[id(x>>1,y>>1)]+34*n;a[j+3]=255;
   }
   for(let i=0;i<2670;i++){
     const x=rng()*w,y=rng()*h,s=.42+rng()*.91;
     for(let v=Math.floor(y)-2;v<=y+2;v++)for(let u=Math.floor(x)-2;u<=x+2;u++){
       const q=((u-x)**2+.79*(v-y)**2)/(s*s);
       if(q>4)continue;
       const j=4*id(u,v),core=Math.exp(-q*1.72);
       a[j]+=14*Math.exp(-((q-1.42)**2))-83*core;a[j+1]-=42*core;a[j+2]-=67*core;
     }
   }
   c.putImageData(tex,0,0);
 });
 bump.wrapT=bump.wrapS=k.T.RepeatWrapping;bump.channel=1;
 bump.colorSpace=k.T.NoColorSpace;bump.anisotropy=2;
 reliefMaps.set(k.root,bump);return bump;
}
function complexion(k,d,map){
 const {lite,T}=k;
 const detail=lite?null:dermis(k);
 const iris=new T.Vector4([267,771,1293][d],[380,386,384][d],[104,106,111][d],1);
 // Смещение взгляда в пикселях атласа, улыбка и напряжение переносицы.
 // Больше не отправляем на GPU весь UV-буфер головы при каждом движении глаз.
 const expression=new T.Vector4(0,0,0,0);
 const fixation=new T.Vector2(0,5.1);
 const skin=k.mat(0xffffff,0,lite?.67:.74,{map,vertexColors:true,
   emissiveMap:map,emissive:0xffdac2,emissiveIntensity:lite?.094:.127,
   ...(lite?{}:{bumpMap:detail,bumpScale:.000097,roughnessMap:detail})});
 skin.onBeforeCompile=shader=>{
   shader.uniforms.portraitEye={value:iris};
   shader.uniforms.fixation={value:fixation};
   shader.uniforms.acting={value:expression};
   const detailInput=lite?'':'attribute vec4 zones; varying vec4 vSkin;\n';
   shader.vertexShader=detailInput+'attribute vec4 anatomy; varying vec4 vAnatomy;\n'+shader.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\n vAnatomy=anatomy;'+(lite?'':' vSkin=zones;'));
   shader.fragmentShader=(lite?'':'varying vec4 vSkin;\n')+'varying vec4 vAnatomy; uniform vec4 portraitEye; uniform vec4 acting; uniform vec2 fixation;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
     vec2 atlasPx=vec2(1536.,1024.);
     vec2 lidPx=atlasPx*vec2(vMapUv.x,1.-vMapUv.y)-portraitEye.xy;
     float eyeSide=sign(lidPx.x);
     lidPx.x-=eyeSide*portraitEye.z;
     // На шкале атласа глазная щель неподвижна, а центр радужки перемещается
     // по видимой части сферы. Вблизи экрана оба глаза слегка сходятся.
     float eyeArc=lidPx.x*lidPx.x*.0062;
     float lidGap=abs(lidPx.y-.8)+eyeArc;
     float openEye=(1.-smoothstep(10.,16.,lidGap))*vAnatomy.w;
     vec2 offset=acting.xy-vec2(eyeSide*fixation.x,1.65);
     vec2 eyePx=(lidPx-offset)*(1.+offset*offset*vec2(.00032,.00035));
     vec4 faceColor=texture2D(map,vMapUv);
     vec4 templeColor=texture2D(map,vAnatomy.xy);
     vec4 albedo=mix(faceColor,templeColor,vAnatomy.z);
     float cornea=openEye*portraitEye.w;
     vec2 atlasDX=dFdx(vMapUv),atlasDY=dFdy(vMapUv);
     if(cornea>.003){
       // Не растягиваем исходный зрачок на белке. Изображение каждого глаза
       // берётся именно из его сектора, включая цвет и волокна радужки.
       float radius=length(eyePx);
       vec2 irisSample=vec2(eyePx.x,clamp(eyePx.y,-8.,10.)-.9);
       float inward=eyeSide*eyePx.x;
       vec2 scleraSample=vec2(eyeSide*(inward<0.?-1.:1.)*
          clamp(22.5+.45*(abs(inward)-16.),22.,30.),lidPx.y*.236+.72);
       vec2 eyeOrigin=portraitEye.xy+vec2(eyeSide*portraitEye.z,0.);
       vec2 irisUV=(eyeOrigin+irisSample)/atlasPx;
       vec2 scleraUV=(eyeOrigin+scleraSample)/atlasPx;
       vec3 pigment=textureGrad(map,vec2(irisUV.x,1.-irisUV.y),atlasDX,atlasDY).rgb;
       vec3 sclera=textureGrad(map,vec2(scleraUV.x,1.-scleraUV.y),atlasDX,atlasDY).rgb;
       float limbus=1.-smoothstep(.2,2.4,abs(radius-17.8));
       float irisEdge=1.-smoothstep(16.4,19.5,radius);
       float pupil=1.-smoothstep(fixation.y-.55,fixation.y+.68,radius);
       float shade=1.-smoothstep(-11.,-2.,lidPx.y-eyeArc);
       #ifdef USE_BUMPMAP
         vec2 axis=eyePx/max(1.,radius);
         float fibres=sin(77.*axis.x+63.*axis.y+.17*radius)*sin(35.*axis.x-48.*axis.y);
         float stroma=smoothstep(6.,9.,radius)*(1.-smoothstep(15.,18.,radius));
         pigment*=1.+stroma*(.122+.154*fibres);
       #endif
       pigment=mix(pigment,vec3(.003,.004,.006),pupil*.84);
       vec3 globe=mix(sclera*.97,pigment,irisEdge);
       globe*=1.-.255*limbus-.25*shade-.11*smoothstep(7.,14.,lidGap);
       albedo.rgb=mix(albedo.rgb,globe,cornea);
     }
     #ifdef USE_BUMPMAP
       vec3 grain=texture2D(bumpMap,vBumpMapUv).rgb;
       float textureVariation=(grain.b-.488)*.38+(grain.r-.57)*.185;
       albedo.rgb*=1.+textureVariation*(1.-cornea);
       albedo.rgb*=1.-vSkin.y*acting.z-vSkin.z*acting.w;
     #endif
     diffuseColor*=albedo;
   `)
   .replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     #ifdef USE_BUMPMAP
       normal=normalize(mix(normal,nonPerturbedNormal,cornea));
     #endif
   `)
   .replace('#include <emissivemap_fragment>',`
     vec2 reflection=eyePx+offset*.32+vec2(4.2,3.8)-normalize(vViewPosition).xy*vec2(6.,-6.);
     float halo=1./(1.+dot(reflection,reflection)*.235);
     vec2 sunDot=reflection-vec2(6.6,.68);
     float rim=1./(1.+dot(sunDot,sunDot)*.86);
     float crescent=(1.-smoothstep(.55,1.9,abs(eyePx.y-7.9+.034*eyePx.x*eyePx.x)))*(1.-smoothstep(6.,12.,abs(eyePx.x)));
     totalEmissiveRadiance*=albedo.rgb;
     #ifdef USE_BUMPMAP
       float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
       totalEmissiveRadiance+=vec3(.114,.049,.022)*albedo.rgb*grazing*grazing;
       float tearLine=1.-smoothstep(.24,1.42,abs(lidPx.y-11.6+eyeArc));
       totalEmissiveRadiance+=vec3(.134,.174,.198)*cornea*tearLine;
     #endif
     totalEmissiveRadiance+=vec3(.74,.87,1.)*cornea*(halo*halo+.26*rim*rim+.051*crescent);
   `)
   .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     #ifdef USE_BUMPMAP
       roughnessFactor-=vSkin.x*.125+vSkin.w*.17;
     #endif
     roughnessFactor=mix(roughnessFactor,.209,cornea);
   `);
 };
 return {skin,iris,expression,fixation};
}
// Ресницы и брови следуют тем же деформациям, что и лицо.
// На телефоне их рисунок уже есть в общей карте, отдельную сетку не создаём.
function fineHair(k,frame,d,weights){
 const {T}=k,verts=[],colors=[],lids=[],brows=[],indices=[];
 const smile=[],tension=[];
 const rng=random(9145+d*714),c=new T.Color();
 function wisp(x,y,dx,dy,zLift,w,isLash){
   const b=verts.length/3,side=Math.sign(x);
   const r=Math.abs(x),diff=y-67+.038*(r-33);
   const lid=gauss(((r-33)/17)**2);
   const fall=clamp(diff/6.78,-1,1)*6.57*lid+1.3*gauss(diff/8)*lid;
   const base=surface(slice(y,d),d,x,y);
   const light=rng();
   c.set([0x4d3529,0x71442d,0x34261f][d]).multiplyScalar(.625+.86*light);
   for(let j=0;j<3;j++){
     const u=j/2,xx=x+dx*u,yy=y+dy*u+(j===1?.44:0);
     const z=isLash?base+zLift*u+.28:surface(slice(yy,d),d,xx,yy)+.25+zLift*Math.sin(u*Math.PI);
     const h=w*(1-u*.955);
     for(const a of [-1,1]){
       verts.push(xx+a*h*(isLash?1:.49),yy+a*h*(isLash?.06:.8),z);
       const m=.63+.42*u;
       colors.push(c.r*m,c.g*m,c.b*m);
       lids.push(0,isLash?-fall-u*1.72:0,isLash?1.19*gauss(diff/8)*lid-.42*u:0);
       const fold=isLash?0:gauss((yy-81)/7.6)*gauss((Math.abs(xx)-18)/13);
       brows.push(side*1.35*fold,isLash?0:(3.52+.39*side)*gauss((yy-82)/7.6)*gauss((Math.abs(xx)-27)/24),-.85*fold);
     }
   }
   indices.push(b,b+1,b+2,b+1,b+2,b+3,b+2,b+3,b+4,b+3,b+4,b+5);
 }
 for(const side of [-1,1]){
   for(let i=0;i<48;i++){
     const u=(i+rng())/48,x=side*(21.2+24.6*u);
     const y=67.1+4.22*Math.sin(Math.PI*u)**.77-.54*u;
     wisp(x,y,side*(.14+1.92*u),.39+1.17*rng(),1.42+1.94*rng(),.108+.073*rng(),true);
   }
   for(let i=0;i<104;i++){
     const u=rng(),x=side*(14.3+39.4*u);
     const y=81.38+2.6*Math.sin(Math.PI*u)-2.84*u+4.13*(rng()-.5);
     wisp(x,y,side*(1.63+3.16*rng()),1.93-3.77*u+.79*rng(),.45+.32*rng(),.106+.135*rng(),false);
   }
 }
 // Усы следуют движению верхней губы и уголков рта вместе с кожей.
 // Используют тот же вызов отрисовки, что и брови и ресницы.
 if(d!==1){
   smile.length=tension.length=verts.length;smile.fill(0);tension.fill(0);
   for(const side of [-1,1])for(let i=0;i<231;i++){
     const x0=2+26*rng(),along=x0/28,y0=4.2+6*rng()-9.7*along**2;
     const reach=Math.min(y0+2.7+6.9*along**3,3.8+rng()*6.3);
     if(reach<=.1)continue;
     const b=verts.length/3,drift=.64+along*3.1+rng()*1.39,width=.087+rng()*.088;
     c.set(d===0?(rng()<.19?0x896e5b:0x49332b):0x35231c).multiplyScalar(.69+rng()*.79);
     for(let j=0;j<3;j++){
       const u=j/2,r=x0+drift*u,y=y0-reach*u,x=side*r;
       const z=surface(slice(y,d),d,x,y)+.34+(j===1?.93:.34*u);
       const corner=gauss((r-24)/13)*gauss((y+6)/13),lift=corner*(1+.154*side);
       const line=gauss((r-19-.36*(22-y))/3.2)*gauss((y-7)/19);
       const lip=gauss(r/22)*gauss((y+8)/10);
       for(const sign of [-1,1]){
         verts.push(x+sign*width*(1-.89*u),y,z);
         const light=.64+.46*u;
         colors.push(c.r*light,c.g*light,c.b*light);
         brows.push(0,0,0);lids.push(0,0,0);
         smile.push(side*2.74*lift,5.29*lift,-2.8*lift-.87*line);
         tension.push(-side*lip,lip*(y+8)*.21-.54*corner,1.31*lip);
       }
     }
     indices.push(b,b+1,b+2,b+1,b+2,b+3,b+2,b+3,b+4,b+3,b+4,b+5);
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
 g.morphTargetsRelative=true;
 const offsets=d===1?[lids,brows]:[lids,brows,smile,tension];
 g.morphAttributes.position=offsets.map(a=>new T.Float32BufferAttribute(a,3));
 const obj=k.mesh(frame,g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
 obj.userData.dynamic=true;
 return ()=>{
   const targets=obj.morphTargetInfluences;
   targets[0]=weights[0];targets[1]=weights[2];
   if(d!==1){targets[2]=weights[1];targets[3]=weights[3];}
 };
}
function cranium(k,frame,d,skin,iris,expression,fixation){
 const {T,lite}=k;
 const ys=lite?[178,162,140,110,93,84,78,73,70,67,64,61,56,47,38,33,28,24,20,16,10,3,-3,-7,-12,-18,-28,-39,-48,-56,-62]:
 [178,174,168,158,148,136,124,111,101,94,90,86,83,80,77,75,73,71.5,70,68.5,67,65.5,64,62,60,57,54,50,46,42,38,35,32,30,28,26,24,22,20,18,16,13,10,7,4,1,-1,-3,-5,-6.5,-8,-10,-12,-14,-16,-19,-22,-26,-30,-35,-40,-44,-47,-51,-55,-58,-60,-62];
 // На лице больше сечений у век, губ и контура нижней челюсти.
 const cols=lite?58:138;
 if(!lite)for(let j=ys.length-1;j>0;j--){
   const y=ys[j];
   if(y<90&&y>-60&&ys[j-1]-y>=3)ys.splice(j,0,.5*(ys[j-1]+y));
 }
 const face=new T.PlaneGeometry(1,1,cols,ys.length-1);
 const {position,uv}=face.attributes,colors=[],morph=[[],[],[],[]],zones=[],detailUV=[],tissue=[];
 const cx=[267,771,1293][d],eyeY=[380,386,384][d],mouthY=[624,628,625][d];
 const eyeScale=[3.13,3.176,3.35][d];
 for(const [j,y] of ys.entries()){
   const row=slice(y,d),a=row[1],b=row[2],back=row[3];
   const imageY=y>=67?eyeY-(y-67)*3.27:y>=-8?eyeY+(mouthY-eyeY)*(67-y)/75:mouthY+(-8-y)*[3.25,2.95,3.26][d];
   for(let i=0;i<=cols;i++){
     const n=2*i/cols-1,theta=Math.PI*(.398*n+.602*n**5);
     const w=Math.cos(theta),x=a*Math.sin(theta),r=Math.abs(x),side=Math.sign(x);
     const z=.5*(b+back)+.5*(b-back)*w+Math.max(0,w)*relief(d,x,y);
     const idx=j*(cols+1)+i;
     position.setXYZ(idx,x,y,z);
     // Компрессия у висков исключает повторное появление глаз и щёк на затылке.
     const edge=row[4],lim=Math.min(edge*.68,Math.min(49,a*.64)*eyeScale);
     const raw=r*eyeScale;
     const arc=Math.asin(clamp(lim/(a*eyeScale)));
     const u=clamp((Math.abs(theta)-arc)/(1.645-arc));
     const falloff=1.02+.55*gauss((y-68)/20);
     const h=raw<lim&&w>=0?raw:lim+(edge-lim)*u*(1+falloff)/(1+u*falloff);
     const tail=smooth((-w-.062)/.7);
     const bu=(cx+side*h*(1-tail*.69))/1536,bv=1-(imageY+1.4*side+(882-imageY)*tail)/1024;
     uv.setXY(idx,bu,bv);
     // Плавно подмешиваем собственную боковую проекцию от скулы до уха.
     // В отличие от фронтальной, она не сжимается до линии в профиль.
     const along=clamp((Math.abs(theta)-.74)/1.07);
     const width=clamp((y+64)/67,.39,1);
     const slide=(218-89*along+8*Math.sin(7.7*along+.044*y))*width;
     const sampleY=imageY+smooth(along*4.1)*(72*gauss((y-64)/23)+39*gauss((y+1)/21));
     const masked=smooth((.824-w)/.53)*smooth((w+.43)/.28)*smooth((y+55)/23)*smooth((92-y)/22);
     const highlight=smooth(w*3)*gauss(((r-33)/15.4)**2)*gauss(((y-67+.04*(r-33))/6.45)**2);
     zones.push((cx+side*slide)/1536,1-sampleY/1024,masked*.576,highlight);
     if(!lite)detailUV.push(theta*(1.9+.16*gauss((y-40)/54)),y/36+.029*Math.sin(6*theta));
     const light=(.93+.07*smooth(w*3))*(1-.23*smooth((-36-y)/25))*(1-.34*smooth((y-84)/33));
     // Эффект тонкой кожи у крыльев носа, щёк и мягкий край линии роста.
     const pink=smooth(w*3)*(.065*gauss((r-44)/17)*gauss((y-39)/15)+.045*gauss(r/19)*gauss((y-27)/12));
     const crease=(d===1?.027:.083)*smooth(w*3)*gauss((r-50)/8)*gauss((y-63)/9);
     const under=smooth((75-y)/11)*smooth((y-47)/12)*gauss((r-33)/17)*smooth(w*3);
     // Рассеянная окклюзия у ноздрей, под нижней губой и бровями.
     const shadow=smooth(w*3)*(.105*gauss((y-18.1)/3.9)*gauss(x/15)+
       .087*gauss((y+19)/4.3)*gauss(x/16.5)+.058*gauss((y-70)/11)*gauss((r-35)/23));
     const tone=light*(1-crease-.052*under-shadow);
     colors.push(tone*(1+pink),tone*(1-.28*pink),tone*(1-.68*pink));
     const envelope=smooth(w*3);
     const lid= envelope*gauss(((r-33)/17)**2);
     const diff=y-67+.038*(r-33);
     const shut=clamp(diff/6.78,-1,1)*6.57*lid*smooth((14-Math.abs(diff))/7);
     morph[0].push(0,-shut-1.3*gauss(diff/8)*lid,1.19*gauss(diff/8)*lid);
     const smile=envelope*gauss((r-24)/13)*gauss((y+6)/13);
     const lift=smile*(1+.154*side*(d===1?-1:1));
     const squint=lid*gauss((diff+4.5)/4.3);
     const furrow=envelope*gauss((y-81)/7.6)*gauss((r-18)/13);
     const cheek=envelope*gauss((y-33)/22)*gauss((r-39)/17);
     const fold=envelope*gauss((r-19-.36*(22-y))/3.2)*gauss((y-7)/19);
     morph[1].push(side*(2.74*lift+.81*cheek),5.29*lift+1.43*squint+2.32*cheek,
       -2.8*lift+1.72*cheek-.87*fold+.66*squint);
     const lip=envelope*gauss(r/22)*gauss((y+8)/10);
     const wing=envelope*gauss((r-12.4)/6)*gauss((y-24)/4.75);
     const jaw=envelope*gauss(x/37)*gauss((y+32)/16);
     morph[3].push(side*(.51*wing-lip-.75*furrow),lip*(y+8)*.21-.54*smile-.44*furrow+.29*wing-.9*jaw,
       1.31*lip+.33*furrow+.31*wing-.59*jaw);
     morph[2].push(side*1.35*furrow,envelope*(3.52+.39*side)*gauss((y-82)/7.6)*gauss((r-27)/24),-.85*furrow);
     if(!lite){
       const bridge=envelope*gauss(x/14)*gauss((y-35)/29);
       const lipSheen=lip*(.81*gauss((y+11)/3.3)+.46*gauss((y+4)/2.3));
       const crease=envelope*gauss((r-7+.16*(y-86))/2.47)*gauss((y-86)/11);
       const corner=envelope*gauss((r-51)/8)*gauss((y-63+.28*(r-50))/2.57);
       tissue.push(bridge,.239*fold+(d===1?.121:.247)*corner,.19*crease,lipSheen);
     }
   }
 }
 face.setAttribute('anatomy',new T.Float32BufferAttribute(zones,4));
 if(!lite){
   face.setAttribute('uv1',new T.Float32BufferAttribute(detailUV,2));
   face.setAttribute('zones',new T.BufferAttribute(Uint8Array.from(tissue,v=>Math.round(clamp(v)*255)),4,true));
 }
 face.setAttribute('color',new T.Float32BufferAttribute(colors,3));face.computeVertexNormals();
 face.morphTargetsRelative=true;
 face.morphAttributes.position=morph.map(m=>new T.Float32BufferAttribute(m,3));
 // Новые нормали для улыбки и нахмуривания рассчитываются один раз.
 // Затем GPU меняет блик на скулах и у губ вместе с формой лица.
 if(!lite){
   const work=new T.BufferGeometry();
   const v=position.clone(),N=face.attributes.normal.array;
   work.setIndex(face.index);work.setAttribute('position',v);
   face.morphAttributes.normal=morph.map((offset,m)=>{
     // При полном закрытии складка век сходится почти в линию.
     // Выбираем промежуточную позу, чтобы избежать инверсии освещения.
     const gain=m===0?.68:1;
     for(let i=0;i<offset.length;i++)v.array[i]=position.array[i]+offset[i]*gain;
     work.computeVertexNormals();
     const normals=work.attributes.normal.clone();
     for(let i=0;i<N.length;i++)normals.array[i]-=N[i];
     return normals;
   });
   work.dispose();
 }
 const obj=k.mesh(frame,face,skin);obj.userData.dynamic=true;
 const weights=obj.morphTargetInfluences;
 const lashes=lite?null:fineHair(k,frame,d,weights);
 // Микродвижения привязаны к времени. При перемотке не скапливается погрешность.
 const pace=[1.54,1.96,1.38][d];
 const cues=[[.56,2.7,4.14,6.51,8.48,10.03,12.77,15.51,16.98],
   [.78,2.18,3.68,5.14,7.37,8.06,9.79,11.31,13.43,17.42],
   [1.32,2.83,5.43,7.43,9.55,11.08,12.45,14.87,17.38]][d];
 return (t,p)=>{
   const blink=clamp(p.blink||0);
   weights[1]=clamp(p.smile||0);
   weights[2]=clamp(p.brow||0,-1,1);
   const shift=1-blink;
   iris.w=shift*shift;
   let dart=0,tension=0;
   for(let j=0;j<cues.length;j++){
     const dt=t-cues[j];
     if(dt<-.22||dt>1.3)continue;
     dart+=(j%2?1:-1)*smooth((dt+.09)/.085)*(1-smooth((dt-.075)/.39));
     if(j%2===0)tension+=gauss((dt-.27)/.32);
   }
   const breath=.5+.5*Math.sin(t*pace+d);
   weights[3]=tension*.49+.21*breath;
   // Рефлекторное движение век и аккомодация не зависят от частоты кадров.
   const focus=Number.isFinite(p.distance)?clamp(p.distance,.27,20):3;
   const scan=(d===0?.033:.076)*dart;
   const yaw=clamp(scan+(p.lookX||0)*(d===1?-1:1),-1,1);
   const pitch=clamp((p.lookY||0)+scan*.46,-1,1);
   const convergence=Math.atan(.033/focus);
   fixation.set(36*convergence*shift,5.47-.95*clamp(convergence*14)+.136*Math.sin(2.4*t+d));
   weights[0]=blink+shift*(.039*yaw*yaw-.139*pitch);
   weights[2]=clamp(weights[2]+.081*dart+.096*pitch,-1,1);lashes?.();
   const dx=36*Math.sin(.43*yaw)*shift;
   const dy=34*Math.sin(.265*pitch)*shift;
   expression.set(dx,-dy,weights[1],clamp(weights[3]-.92*weights[2]));
 };
}

// Ушная раковина с завитком, углублением и козелком.
function ears(k,frame,d){
 const {T,lite}=k,positions=[],colors=[],indices=[],uv=[],skinUV=[],color=new T.Color();
 const ns=lite?18:48,nr=lite?8:18;
 for(const side of [-1,1]){
   const off=positions.length/3,scale=[1.07,.967,1][d];
   for(let j=0;j<=nr;j++)for(let i=0;i<ns;i++){
     const a=2*Math.PI*i/ns,f=j/nr,h=Math.cos(a)*f,q=Math.sin(a)*f;
     const upper=1-smooth((-h-.33)/.44);
     const rim=gauss((f-.855)/.108)*(.56+.44*upper);
     const curl=gauss((f-.47-.08*h)/.122)*(.8+.2*q)*upper;
     const lobe=gauss((h+.71)/.31)*gauss((q-.065)/.63);
     const fork=gauss((q+.112-.24*h)/.12)*gauss((h-.424)/.28);
     const pit=gauss((q+.136)/.31)*gauss((h+.143)/.28);
     const tragus=gauss((q+.36)/.15)*gauss((h+.18)/.21);
     const width=1+.249*h+.091*lobe;
     const x=84.6+q*7.45*width+2.2*h+3.3*rim+3.08*curl-.71*pit+3.8*tragus+3.36*lobe+2.5*fork-4.9*smooth((f-.89)/.11);
     const y=44+h*30*scale;
     const z=1.5-q*17.6*width-6.46*h+2.8*rim+2.6*curl-.71*pit+.27*lobe;
     positions.push(side*x,y,z);
     const shade=.68+.16*f+.21*rim+.16*curl-.356*pit+.076*h-.179*gauss((f-.667)/.104)+.14*tragus+.14*fork+.067*lobe;
     // Небольшой участок кожи возле скулы даёт ушам фактуру и тон того же персонажа.
     color.set([0xfbf0ed,0xf4e7de,0xffefee][d]).multiplyScalar(shade*1.065);
     colors.push(color.r*(1.053+.091*rim),color.g*(1-.18*pit),color.b);
     uv.push(([267,771,1293][d]+side*(155+q*33))/1536,1-(499-h*54)/1024);skinUV.push(z/36,y/36);
     if(j){
       const end=off+j*ns+i,b=end-ns,step=i===ns-1?1-ns:1;
       if(side===1)indices.push(b,end,end+step,end+step,b+step,b);
       else indices.push(b,end+step,end,end+step,b,b+step);
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(!lite)g.setAttribute('uv1',new T.Float32BufferAttribute(skinUV,2));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 k.mesh(frame,g,k.mat(0xffffff,0,.79,{map:atlas(k),side:T.DoubleSide,vertexColors:true,emissive:0x502413,emissiveIntensity:.23,
   ...(lite?{}:{bumpMap:dermis(k),bumpScale:.00012,roughnessMap:dermis(k)})}));
}
// Одна сетка для обеих линз, локальная система координат оправы.
// Выпуклость и наклон определяют, где окажется отражение при повороте головы.
function spectacles(k,frame){
 const {T,lite}=k,verts=[],faces=[];
 const n=lite?22:48,rings=lite?2:6;
 for(const side of [-1,1]){
   const off=verts.length/3,tilt=.176*side;
   for(let j=0;j<=rings;j++)for(let i=0;i<n;i++){
     const a=2*Math.PI*i/n,r=j/rings;
     const x=26.42*r*Math.cos(a),y=19.6*r*Math.sin(a),z=2.86*(1-r*r);
     verts.push(side*35+x*Math.cos(tilt)+z*Math.sin(tilt),66+y,99+z*Math.cos(tilt)-x*Math.sin(tilt));
     if(j){
       const left=off+(j-1)*n+i,right=off+(j-1)*n+(i+1)%n;
       if(j>1)faces.push(left,left+n,right);
       faces.push(right,left+n,right+n);
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces);g.computeVertexNormals();
 const glass=k.mat(0x94baca,.08,.105,{transparent:true,opacity:.055,depthWrite:false});
 if(!lite)glass.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 V=normalize(vViewPosition);
     vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
     float glancing=pow(1.-clamp(dot(normal,V),0.,1.),4.);
     float xPane=R.x+.22*R.y;
     float windowLine=(1.-smoothstep(.013,.031,abs(xPane+.37)))*smoothstep(.06,.27,R.y);
     float canopy=(1.-smoothstep(.045,.13,abs(R.y-.31)))*smoothstep(-.4,.51,R.z);
     float beam=(1.-smoothstep(.008,.025,abs(R.y-.49)))*smoothstep(-.25,.25,R.x);
     float shine=windowLine*.116+canopy*.085+beam*.185;
     outgoingLight=mix(vec3(.155,.326,.385),vec3(.84,.9,1.),clamp(shine*6.,0.,1.));
     diffuseColor.a=.031+shine+glancing*.21;
     #include <opaque_fragment>`);
 };
 const pair=k.mesh(frame,g,glass);pair.castShadow=false;pair.receiveShadow=false;
}
const locks=new WeakMap();
function fibres(k){
 if(locks.has(k.root))return locks.get(k.root);
 const rng=random(80341);
 const relief=texture(256,256,(c,w,h)=>{
   c.fillStyle='#787878';c.fillRect(0,0,w,h);
   for(let i=0;i<740;i++){
     const x=rng()*w,y=rng()*h,len=22+rng()*121;
     const tint=Math.round(32+193*rng());
     c.lineWidth=.46+rng()*1.23;c.strokeStyle='rgba('+tint+','+tint+','+tint+',.69)';
     const end=(rng()-.5)*5;
     for(const ox of x>247?[-w,0]:x<9?[w,0]:[0])for(const oy of y+len>h?[0,-h]:[0]){
       c.beginPath();c.moveTo(x+ox,y+oy);
       c.quadraticCurveTo(x+ox+3.1,y+oy+len*.49,x+ox+end,y+oy+len);c.stroke();
     }
   }
 });
 relief.wrapS=relief.wrapT=k.T.RepeatWrapping;
 relief.colorSpace=k.T.NoColorSpace;relief.channel=1;relief.anisotropy=2;
 locks.set(k.root,relief);return relief;
}
function cut(k,frame,d){
 const {T,lite,winter}=k;
 const rng=random([5521,2321,9821][d]);
 const strands=[],tones=[],c=new T.Color(),cap=d!==2||winter;
 const hair=[[0x403531,0x645752,0x857b70,0xb4a895],[0x573821,0x784c28,0x986842,0xb28253],[0x221b18,0x302320,0x533627,0x674433]][d];
 const stubble=new T.Color(0xb28160);
 const shade=()=>hair[Math.min(3,Math.floor(rng()**1.62*4))];
 const put=(p,br)=>{strands.push(...p);tones.push(c.r*br,c.g*br,c.b*br);};
 function hairPoint(a,y,off){
   const [,r,z,b]=slice(y,d);
   return [(r+off)*Math.sin(a),y,(z+b)*.5+((z-b)*.5+off)*Math.cos(a)];
 }
 const boundary=a=>{
   a=Math.abs(a);
   return 136-9*gauss(a/.24)-15*gauss((a-.834)/.224)
      -87*smooth((a-.875)/.47)+32*gauss((a-1.6)/.227)-38*smooth((a-1.65)/.81);
 };
 // Поверхность постепенно уходит под кожу у висков. Плотность контурных
 // прядей выше по линии роста. На затылке направление следует за вихром.
 const cols=lite?52:140,rings=lite?8:19;
 const base=new T.PlaneGeometry(1,1,cols,rings);
 const bc=[],flow=[];
 function loft(a,v){
   return cap?0:gauss((a+.15)/.92)*gauss((v-.41)/.36)*(8.8+1.6*Math.cos(21*a+v*5));
 }
 function lineAt(a){
   return boundary(a)+Math.sin(a*18.3)*1.25+.75*Math.sin(a*39.13)+1.2*Math.sin(13*a+.2);
 }
 for(let i=0;i<=cols;i++){
   const a=2*Math.PI*(i/cols-.5),bottom=lineAt(a)+rng()*.7;
   for(let j=0;j<=rings;j++){
     const v=(j/rings)**1.37,y=bottom+v*(177-bottom);
     const spread=smooth((y-bottom)/10);
     const depth=-.43+spread*(4.1-.87*v+loft(a,v)+.84*rng());
     const [x,h,z]=hairPoint(a,y,depth);
     const idx=(rings-j)*(cols+1)+i;
     base.attributes.position.setXYZ(idx,x,h,z);
     const u=[262,769,1288][d]+126*Math.sin(a*3.47+.794*v+.174*Math.sin(a*4));
     const ty=117-82*v+8*Math.cos(a*6.45+.791*v);
     base.attributes.uv.setXY(idx,u/1536,1-ty/1024);
     // Волокна поворачивают от пробора к вискам, за ухом идут вдоль затылка.
     const along=a*2.228-.258*v*Math.sin(a*1.72)-.176*v*v+.053*Math.cos(a*12+v*5);
     flow[2*idx]=along;flow[2*idx+1]=h/64;
     const streak=(.94+.08*Math.sin(along*59)+.033*Math.cos(121*along));
     const light=(.99-.14*smooth((h-91)/35))*(.928+.14*rng())*(.85+.15*spread)*streak;
     bc[3*idx]=light;bc[3*idx+1]=light;bc[3*idx+2]=light;
   }
 }
 base.setAttribute('color',new T.Float32BufferAttribute(bc,3));base.computeVertexNormals();
 if(!lite)base.setAttribute('uv1',new T.Float32BufferAttribute(flow,2));
 const hairMat=k.mat(0xffffff,0,.68,{map:atlas(k),vertexColors:true,
   ...(lite?{}:{bumpMap:fibres(k),bumpScale:.000174})});
 if(!lite)hairMat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float strand=texture2D(bumpMap,vBumpMapUv).r-.47;
     diffuseColor.rgb*=1.08+strand*1.36;`);
 };
 k.mesh(frame,base,hairMat);
 function tuft(a,b,e,w,dir){
   const dx=Math.cos(dir)*w,dz=-Math.sin(dir)*w;
   const a1=[a[0]+dx,a[1]+.14*w,a[2]+dz],b1=[b[0]+dx*.64,b[1]+w*.14,b[2]+dz*.64];
   put(a,.57);put(a1,.52);put(b,1);put(b,1);put(a1,.52);put(b1,.91);
   put(b,1);put(b1,.91);put(e,1.22);
 }
 const n=lite?132:cap?736:1340;
 for(let j=0;j<n;j++){
   const a=(rng()-.5)*Math.PI*2;
   if(cap&&Math.abs(a)<.89)continue;
   const line=lineAt(a),y=line+(167-line)*rng()**2;
   const l=7+10*rng(),swirl=.046*Math.sin(a)+.045*(rng()-.5);
   const v=clamp((y-line)/(177-line));
   c.set(shade());
   const depth=loft(a,v);
   tuft(hairPoint(a,Math.min(177,y+l),3.1+depth),hairPoint(a+swirl,Math.min(175,y+l*.4),5.14+rng()*1.74+depth),
     hairPoint(a+swirl*1.6,y-4*rng(),1.42+3.5*smooth(v*7)+depth),.149+rng()*.27,a);
 }
 const groups=lite?98:cap?350:435;
 for(let i=0;i<groups;i++){
   const side=rng()<.5?-1:1;
   const a=side*(cap?1.03+1.18*rng():2.31*rng());
   const length=4+rng()*8,comb=side*(.018+rng()*.045);
   for(let j=0;j<(lite?1:4);j++){
     const phi=a+(rng()-.5)*.045;
     const y=lineAt(phi)+rng()*3.24;
     c.set(shade()).lerp(stubble,.068*rng());
     tuft(hairPoint(phi+comb,y+length,3.8+rng()),hairPoint(phi+comb*.34,y+length*.22,2.1+2.1*rng()),
       hairPoint(phi,y-4.94*rng(),.66+1.52*rng()),.16+rng()*.36,phi);
   }
 }
 if(!cap){
   for(let i=0;i<(lite?76:548);i++){
     const a=(rng()-.5)*2.53,y=lineAt(a)+rng()*18;
     const curl=.108+.124*rng(),depth=gauss((a+.15)/.98);
     const rise=6.9+6.2*rng(),end=Math.min(175,y+rise+8.5*rng());
     c.set(shade());tuft(hairPoint(a,y-2.7*rng(),2.1),hairPoint(a-curl*.38,y+rise*.74,5+depth*8.7+rng()*2.75),
       hairPoint(a-curl,end,4+depth*6.9+rng()),.13+rng()*.39,a);
   }
 }
 // Неровный контур висков, бакенбард и щетины. Середину губ оставляем свободной.
 if(d!==1){
   for(let i=0;i<(lite?126:2960);i++){
     const y=-55+rng()*110,row=slice(y,d),side=rng()>.5?1:-1;
     const f=rng()**.59,x=side*f*row[1];
     const beardLine=12-20*gauss((x-40*side)/19)+43*smooth((f-.71)/.26);
     if(y>beardLine||Math.abs(x)<34&&y>-27)continue;
     const z=surface(row,d,x,y),l=.51+(d===2?2:1.75)*rng();
     const offset=side*f*(.53+rng()*.91);
     c.set(shade()).lerp(stubble,.2+.17*rng());
     const flank=side*(.04+f*.08);
     const bend=offset*.49+.2*(rng()-.5);
     const mid=[x+bend,y-l*.47,z+.83],edge=[x+bend+flank,y-l*.47+.05,z+.85];
     if(!lite){
       put([x,y,z+.07],.64);put([x+flank*1.6,y+.135,z+.24],.87);put(mid,.91);
       put(mid,.91);put([x+flank*1.6,y+.135,z+.24],.87);put(edge,.95);
     }
     put(lite?[x,y,z+.11]:mid,.82);put(lite?[x+.26,y+.16,z+.43]:edge,.96);
     put([x+offset,y-l,z+1.03],1.07);
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(strands,3));
 g.setAttribute('color',new T.Float32BufferAttribute(tones,3));g.computeVertexNormals();
 k.mesh(frame,g,k.mat(0xffffff,0,.79,{vertexColors:true,side:T.DoubleSide}));
}
export function portrait(k,head,role){
 k.onHead?.(role,head);
 const d=ids[role],frame=k.group(head,0,[0,.001,-.067][d],0);
 if(d!==0)frame.scale.setScalar(.001);
 if(d===1)frame.rotation.y=Math.PI;
 const map=atlas(k);
 const {skin,iris,expression,fixation}=complexion(k,d,map);
 const express=cranium(k,frame,d,skin,iris,expression,fixation);
 ears(k,frame,d);cut(k,frame,d);
 if(d===2)spectacles(k,frame);
 return express;
}
