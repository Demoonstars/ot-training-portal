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
 return nose+brow+eye+cheek+crease+lips+3.65*gauss((y+37)/12)*gauss(x/23);
}
function surface(row,d,x,y){
 const w=Math.sqrt(Math.max(0,1-(x/row[1])**2));
 return row[2]+(row[3]-row[2])*.5*(1-w)+w*relief(d,x,y);
}
function cranium(k,frame,d,skin){
 const {T,lite}=k;
 const ys=lite?[178,162,140,110,93,84,78,73,70,67,64,61,56,47,38,33,28,24,20,16,10,3,-3,-7,-12,-18,-28,-39,-48,-56,-62]:
 [178,174,168,158,148,136,124,111,101,94,90,86,83,80,77,75,73,71.5,70,68.5,67,65.5,64,62,60,57,54,50,46,42,38,35,32,30,28,26,24,22,20,18,16,13,10,7,4,1,-1,-3,-5,-6.5,-8,-10,-12,-14,-16,-19,-22,-26,-30,-35,-40,-44,-47,-51,-55,-58,-60,-62];
 const cols=lite?48:100;
 const face=new T.PlaneGeometry(1,1,cols,ys.length-1);
 const {position,uv}=face.attributes,colors=[],morph=[[],[],[]],irises=[];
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
     const light=(.93+.07*smooth(w*3))*(1-.23*smooth((-36-y)/25))*(1-.34*smooth((y-84)/33));
     colors.push(light,light,light);
     const envelope=smooth(w*3);
     const lid= envelope*gauss(((r-33)/17)**2);
     const diff=y-67+.038*(r-33);
     const shut=clamp(diff/6.78,-1,1)*6.57*lid*smooth((14-Math.abs(diff))/7);
     morph[0].push(0,-shut-1.3*gauss(diff/8)*lid,1.19*gauss(diff/8)*lid);
     const smile=envelope*gauss((r-24)/13)*gauss((y+6)/13);
     morph[1].push(side*2.7*smile,5.75*smile+1.45*envelope*gauss((y-33)/22)*gauss((r-39)/17),-2.8*smile);
     morph[2].push(0,envelope*(3.52+.39*side)*gauss((y-82)/7.6)*gauss((r-27)/24),0);
     if(w>0&&Math.abs(diff)<8&&Math.abs(r-33)<18){
       const f=smooth((17.6-Math.abs(r-33))/10)*smooth((8-Math.abs(diff))/4.3);
       irises.push([idx,bu,bv,f]);
     }
   }
 }
 face.setAttribute('color',new T.Float32BufferAttribute(colors,3));face.computeVertexNormals();
 face.morphTargetsRelative=true;
 face.morphAttributes.position=morph.map(m=>new T.Float32BufferAttribute(m,3));
 const obj=k.mesh(frame,face,skin);obj.userData.dynamic=true;
 const weights=obj.morphTargetInfluences;
 return (t,p)=>{
   const blink=clamp(p.blink||0);
   weights[0]=blink;weights[1]=clamp(p.smile||0);
   weights[2]=clamp(p.brow||0,-1,1);
   const shift=1-blink;
   const dx=clamp((p.lookX||0)*(d===1?-1:1),-1,1)*.0065*shift,dy=clamp(p.lookY||0,-1,1)*.0046*shift;
   for(const [idx,u,v,f] of irises)uv.setXY(idx,u-f*dx,v-f*dy);
   uv.needsUpdate=true;
 };
}

// Ушная раковина с завитком, углублением и козелком.
function ears(k,frame,d){
 const {T,lite}=k,positions=[],colors=[],indices=[],color=new T.Color();
 const ns=lite?10:21,nr=lite?5:10;
 for(const side of [-1,1]){
   const off=positions.length/3;
   for(let j=0;j<=nr;j++)for(let i=0;i<=ns;i++){
     const a=2*Math.PI*i/ns,f=j/nr,h=Math.cos(a)*f,q=Math.sin(a)*f;
     const rim=gauss((f-.84)/.13),curl=.8*gauss((f-.53)/.12);
     const width=1+.206*h;
     const pit=gauss((q+.086)/.24)*gauss((h+.045)/.32);
     const x=83+q*11.3*width+2.6*h+4.1*rim+3*curl-4.1*pit;
     positions.push(side*x,44+h*30,1-q*16*width-7*h+5*rim+3*curl-3*pit);
     color.set([0xba7a5e,0xd39069,0xb77957][d]).multiplyScalar(.59+.19*f+.22*rim+.09*curl-.365*pit+.084*h);
     colors.push(color.r,color.g,color.b);
     if(i&&j){
       const end=off+j*(ns+1)+i,b=end-ns-1;
       if(side===1)indices.push(b-1,b,end,end,end-1,b-1);
       else indices.push(b-1,end,b,end,b-1,end-1);
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 k.mesh(frame,g,k.mat(0xffffff,.01,.77,{side:T.DoubleSide,vertexColors:true}));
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
 // Цветовые пряди в общей сетке. Основание повторяет обхват черепа.
 const cols=lite?32:88,rings=lite?6:15;
 const base=new T.PlaneGeometry(1,1,cols,rings);
 const bc=[];
 for(let i=0;i<=cols;i++){
   const a=2*Math.PI*(i/cols-.5),bottom=boundary(a)+rng()*1.7;
   for(let j=0;j<=rings;j++){
     const v=j/rings,y=bottom+v*(177-bottom);
     const loft=cap?0:gauss((a+.15)/.92)*gauss((v-.41)/.36)*(7.8+1.6*Math.cos(21*a+v*5));
     const [x,h,z]=hairPoint(a,y,3.8-.87*v+loft+1.04*rng());
     const idx=(rings-j)*(cols+1)+i;
     base.attributes.position.setXYZ(idx,x,h,z);
     // Локоны из той же фотокарты ложатся по наклону прядей от макушки к вискам.
     const u=[262,769,1288][d]+127*Math.sin(a*2.83+.24*v+.14*Math.sin(a*4));
     const ty=116-82*v+8*Math.cos(a*6.45+.791*v);
     base.attributes.uv.setXY(idx,u/1536,1-ty/1024);
     const light=(.93-.29*smooth((h-91)/35))*(.965+.07*rng());
     bc[3*idx]=light;bc[3*idx+1]=light;bc[3*idx+2]=light;
   }
 }
 base.setAttribute('color',new T.Float32BufferAttribute(bc,3));base.computeVertexNormals();
 k.mesh(frame,base,k.mat(0xffffff,0,.81,{map:atlas(k),vertexColors:true}));
 function tuft(a,b,e,w){
   const a1=[a[0]+w,a[1]+.14*w,a[2]+w*.68],b1=[b[0]+w*.68,b[1]+w*.14,b[2]+w*.55];
   put(a,.48);put(a1,.52);put(b,1);put(b,1);put(a1,.52);put(b1,.91);
   put(b,1);put(b1,.91);put(e,1.32);
 }
 const n=lite?105:cap?630:1010;
 for(let j=0;j<n;j++){
   const a=(rng()-.5)*Math.PI*2;
   if(cap&&Math.abs(a)<.89)continue;
   const line=boundary(a),y=line+(167-line)*rng()**2;
   const u=clamp(y-line,0,18),l=8+8*rng(),swirl=.07*Math.sin(a)*rng();
   c.set(shade());
   tuft(hairPoint(a,Math.min(177,y+l),3.7),hairPoint(a+swirl,Math.min(175,y+l*.4),5.4+rng()*2.9),
     hairPoint(a+swirl*1.6,y-4*rng()+u*.052,3.8+rng()*2.2),.19+rng()*.39);
 }
 if(!cap){
   for(let i=0;i<(lite?70:320);i++){
     const a=(rng()-.5)*2.53,y=boundary(a)+rng()*18;
     const curl=.108+.124*rng(),depth=gauss((a+.15)/.98);
     const rise=6.9+6.2*rng(),end=Math.min(175,y+rise+8.5*rng());
     c.set(shade());tuft(hairPoint(a,y-2.7*rng(),3),hairPoint(a-curl*.38,y+rise*.74,5+depth*8.7+rng()*2.75),
       hairPoint(a-curl,end,4+depth*6.9+rng()),.13+rng()*.44);
   }
 }
 // Неровный контур висков, бакенбард и щетины. Середину губ оставляем свободной.
 if(d!==1){
   for(let i=0;i<(lite?94:924);i++){
     const y=-55+rng()*110,row=slice(y,d),side=rng()>.5?1:-1;
     const f=rng()**.59,x=side*f*row[1];
     const beardLine=12-20*gauss((x-40*side)/19)+43*smooth((f-.71)/.26);
     if(y>beardLine||Math.abs(x)<34&&y>-27)continue;
     const z=surface(row,d,x,y),l=.51+(d===2?2:1.75)*rng();
     const offset=side*f*.67;
     c.set(shade()).lerp(stubble,.31);put([x,y,z+.08],.6);put([x+.3,y+.22,z+.45],.95);
     put([x+offset,y-l,z+1.23],1.13);
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(strands,3));
 g.setAttribute('color',new T.Float32BufferAttribute(tones,3));g.computeVertexNormals();
 k.mesh(frame,g,k.mat(0xffffff,0,.79,{vertexColors:true,side:T.DoubleSide}));
}
export function portrait(k,head,role){
 const d=ids[role],frame=k.group(head,0,[0,.001,-.067][d],0);
 if(d!==0)frame.scale.setScalar(.001);
 if(d===1)frame.rotation.y=Math.PI;
 const map=atlas(k);
 const skin=k.mat(0xffffff,0,.69,{map,vertexColors:true,emissiveMap:map,emissive:0xffdac2,
   emissiveIntensity:k.lite?.09:.123,...(k.lite?{}:{bumpMap:map,bumpScale:.000056})});
 const express=cranium(k,frame,d,skin);
 ears(k,frame,d);cut(k,frame,d);
 return express;
}
