// На ближних планах видны побеги, на дальних альфа-маска сохраняет контур ели.
import {texture,random} from './volume-kit.js?v=3';
const tau=2*Math.PI;
function shoots(winter,small){
 const r=random(8642);
 return texture(small?256:512,small?128:256,(c,w,h)=>{
   c.scale(w/512,h/256);c.lineCap='round';
   function stroke(x,z,X,Z,width,colour){
     c.strokeStyle=colour;c.lineWidth=width;c.beginPath();c.moveTo(x,z);c.lineTo(X,Z);c.stroke();
   }
   const deep=['#143531','#113d37','#18463a','#133932','#1e5448'];
   function tip(x,z,dx,dz,b){
     const n=small?16:31;
     stroke(x,z,x+dx,z+dz,3.8,'#173b32');
     for(let q=0;q<n;q++){
       const t=q/n,L=(10+16*r())*(1-t*.58),a=Math.atan2(dz,dx);
       for(const s of [-1,1]){
         const f=a+s*(.34+.87*r()),v=x+t*dx,u=z+t*dz;
         stroke(v,u,v+L*Math.cos(f),u+L*Math.sin(f),1.4+1.6*r(),deep[Math.floor(r()*5)]);
         stroke(v,u-1.6,v+L*Math.cos(f),u+L*Math.sin(f)-2,.74+1.5*r(),r()<.32?'#6a9c74':'#397154');
       }
     }
     if(winter&&b){
       for(let j=0;j<20;j++){
         const t=r()*.8,rx=4+r()*13;
         c.fillStyle=j<9?'#97b6cc':'#e5f1fc';c.beginPath();
         c.ellipse(x+t*dx,z+t*dz-6,rx,rx*.57,Math.atan2(dz,dx),0,tau);c.fill();
       }
     }
   }
   stroke(0,128,493,128,9,'#694127');
   for(let j=0;j<20;j++){
     const x=5+j*22,t=j/20;
     for(const side of [-1,1]){
       const z=128+(r()-.5)*8,span=1-.71*t;
       tip(x,z,span*(69+77*r()),side*span*(71+35*r()),r()<.39);
       tip(x,z,(97+32*r())*span,side*span*(7+47*r()),r()<.27);
     }
   }
   tip(420,128,83,0,winter);
 });
}
export function grove(k,p){
 const {root,group,cyl,mesh,shadow,mat,T,lite,winter,lamp,animate}=k;
 const {orange}=p,rng=random(1861);
 const foliage=mat(0xffffff,.01,.88,{map:shoots(winter,lite),alphaTest:.39,side:T.DoubleSide,vertexColors:true});
 foliage.alphaToCoverage=!lite;
 const gold=mat(0xefaa39,.72,.19),red=mat(0xc51725,.54,.212),blue=mat(0x066a7a,.56,.14);
 const cord=mat(0x1d483b,.31,.59);
 const spark=new T.MeshBasicMaterial({color:0xffe6a1,toneMapped:false});
 const glass=new T.SphereGeometry(1,lite?7:13,lite?5:9),led=new T.SphereGeometry(1,6,4);
 const lamps=[];
 function spruce(x,z,h,decorated){
   shadow(root,x,.156,z,1.93,1.72,.89);
   const conifer=group(root,x,.152,z);
   cyl(conifer,0x4c3021,0,.496*h,0,.0036*h,.992*h,.029*h,10);
   const tree=group(conifer);tree.scale.setScalar(h);
   tree.userData.dynamic=!lite&&decorated;
   const xyz=[],uv=[],rgb=[],index=[];
   const tiers=lite?14:20,radials=lite?11:16;
   for(let j=0;j<tiers;j++){
     const v=j/tiers,base=.201+v*.798,reach=.285*(1-v)+.022;
     for(let i=0;i<radials;i++){
       const a=tau*(i/radials+j*.135)+.122*rng(),L=reach*(.821+.261*rng());
       const cos=Math.cos(a),sin=Math.sin(a),slope=.238+rng()*.187;
       const start=xyz.length/3,shade=.744+.312*rng(),y=base+.038*rng()-.011;
       const pieces=lite?2:4;
       // Внешние побеги тянутся вверх, а старые лапы опускаются под весом хвои.
       const tilt=((i+j)%3-1)*.089,young=i%4===0;
       // Лапа выгнута дугой и имеет ребро. Часть боковых побегов растёт вертикально.
       for(let q=0;q<=pieces;q++){
         const f=q/pieces,X=L*f,Y=y+L*((young?.285:.145)*f*f-(young?.146:slope)*Math.sin(f*1.795))+.022*f*v;
         for(let b=-1;b<=1;b++){
           const Z=L*(b*.401+.05*Math.sin(f*3.1));
           xyz.push(X*cos-Z*sin,Y+L*(b*tilt-Math.abs(b)*.176),X*sin+Z*cos);
           const mix=shade*(.212+.67*f);
           rgb.push(mix*.98,mix,mix*1.06);
           uv.push(f,(1+b)*.5);
         }
         if(q)for(let b=0;b<2;b++){
           const n=start+(q-1)*3+b;index.push(n,n+1,n+3,n+1,n+4,n+3);
         }
       }
     }
   }
   const crown=new T.BufferGeometry();
   crown.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   crown.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   crown.setAttribute('color',new T.Float32BufferAttribute(rgb,3));crown.setIndex(index);crown.computeVertexNormals();
   mesh(tree,crown,foliage);
   if(!winter||!decorated)return;
   function bead(shape,m,x,y,z,size){
     const b=mesh(tree,shape,m,x,y,z);b.scale.setScalar(size);b.castShadow=false;return b;
   }
   const turns=5.41*tau,points=[];
   for(let j=0;j<=104;j++){
     const t=j/104,r=.235*(1-t)+.029,a=turns*t;
     const x=r*Math.cos(a),z=r*Math.sin(a),y=.168+t*.765+.011*Math.cos(3*a);
     points.push(new T.Vector3(x,y,z));
     if(j%4===0){
       const size=(.016+.007*rng())*(1-t*.27);
       const m=j%12===0?red:j%8===0?gold:blue;
       bead(glass,m,x,y-size*1.4,z,size);
       cyl(tree,orange,x,y-.005,z,.005,.011,.008,7);
       if(!lite)cyl(tree,cord,x,y+.002,z,.0011,.015,.0011,5);
     }else{
       bead(led,spark,x,y,z,.0055);
       if(!lite&&j%5===1)lamps.push(lamp(tree,x,y,z,0xffb74c,.108));
     }
   }
   mesh(tree,new T.TubeGeometry(new T.CatmullRomCurve3(points),136,.00172,5,false),cord);
   cyl(tree,gold,0,.993,0,.004,.094,.008,8);
   // Грани звезды сходятся у выпуклого центра.
   const star=[],tint=[];
   for(const side of [-1,1])for(let i=0;i<10;i++){
     star.push(0,1.047,.031*side);
     for(const j of [i,i+1]){
       const r=j%2?.035:.078;
       star.push(r*Math.sin(j*tau/10),1.047+r*Math.cos(j*tau/10),0);
     }
     for(let v=0;v<3;v++)tint.push(1,.46+.38*(i%2),.135);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(star,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.computeVertexNormals();
   mesh(tree,g,mat(0xffde90,.61,.215,{vertexColors:true,side:T.DoubleSide,emissive:0x9d4308,emissiveIntensity:.52}));
   lamp(tree,0,1.047,0,0xffbe53,.237);
   if(!lite)animate(t=>{
     tree.rotation.z=.0034*Math.sin(t*.92)+.0017*Math.sin(t*1.47+.3);
     tree.rotation.x=.0023*Math.sin(t*1.18);
     for(let j=0;j<lamps.length;j++)lamps[j].scale.setScalar(.119+.024*Math.sin(t*1.42-.6*j)+.01*Math.sin(t*.7+j));
   });
 }
 spruce(3.93,-1.84,3.54,true);
 spruce(3.406,-.27,2.039,false);
 spruce(4.548,-.48,2.289,false);
}
