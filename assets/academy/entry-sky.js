// Дальняя перспектива за витриной. Один проход без освещения и отражений.
// Панорама строится один раз на сезон и проецируется на внутреннюю сторону сферы.
import {texture,random} from './volume-kit.js?v=3';
export function horizon(k){
 if(!k.backdrop)return;
 const {root,T,lite,winter,mesh,shadow}=k;
 const rng=random(537);
 const map=texture(lite?1152:3072,lite?576:1536,(c,w,h)=>{
   const scale=w/3072;
   c.scale(scale,scale);
   const sky=c.createLinearGradient(0,440,0,1144);
   const bands=winter?['#091629','#192c4b','#345675','#7395ad','#40607b','#203c56','#0d2136']:
     ['#112436','#2c4965','#668498','#efc097','#6a7c87','#314c5b','#10273a'];
   for(const [i,p] of [0,.205,.317,.406,.49,.665,1].entries())sky.addColorStop(p,bands[i]);
   c.fillStyle=sky;c.fillRect(0,0,3072,1536);
   function pool(x,y,r,colour,tall=1){
     c.save();c.translate(x,y);c.scale(1,tall);
     const g=c.createRadialGradient(0,0,0,0,0,r);
     g.addColorStop(0,colour);g.addColorStop(1,'#73787e00');
     c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
   }
   for(let i=0;i<83;i++)pool(68+2940*rng(),556+157*rng(),23+126*rng(),i%2?'#bccfe21c':'#233f5115',.045+.15*rng());
   if(winter)for(let i=0;i<370;i++){
     c.fillStyle='rgba(206,225,249,'+(.085+.41*rng())+')';
     c.fillRect(rng()*3072,482+177*rng(),1.44,.95);
   }
   // Планы разной контрастности имитируют дымку над промышленным кварталом.
   for(let layer=0;layer<3;layer++){
     const top=763+layer*7;
     const colour=winter?['#455f78','#2e465d','#172f47'][layer]:['#817b7b','#485466','#243d52'][layer];
     for(let x=-44;x<3072;){
       const width=36+85*rng(),h=12+27*rng(),y=top-h;
       if(layer===1&&rng()<.35){
         const ht=42+85*rng();
         c.fillStyle='#455a6b';c.fillRect(x+4,y-ht,7.8,ht);
         for(let q=0;q<5;q++){
           c.fillStyle=q%2?'#ae837a':'#d6dbd6';c.fillRect(x+4,y-ht+q*7,8,7);
         }
         for(let j=0;j<21;j++)pool(x+8+j*4,y-ht-3-Math.sqrt(j)*6,6+j*.61,'#cfdeed25',.79);
         pool(x+7,y-ht,7,'#ffb25d91');
       }
       c.fillStyle=colour;c.fillRect(x,y,width,h+5);
       if(rng()<.72)c.fillRect(x+width*.24,y-6,9+12*rng(),7);
       c.fillStyle='#bed7db42';c.fillRect(x-1,y,width+2,1.3);
       if(layer>0)for(let j=0;j<width-7;j+=7.1){
         if(rng()<.35)continue;
         c.fillStyle=rng()>.57?'#fbcd86aa':'#92cced82';c.fillRect(x+j+3,y+6,4.7,3.8);
         if(h>26&&rng()>.52)c.fillRect(x+j+3,y+15,4.7,3.8);
       }
       x+=width+4+36*rng();
     }
   }
   for(let i=0;i<164;i++){
     const x=rng()*3072,z=785+rng()*6,H=12+rng()*36;
     c.fillStyle=rng()>.55?'#152c40':'#233849';
     for(let j=0;j<7;j++){
       const y=z-H+j*H*.118,b=H*.033*(j+1);
       c.beginPath();c.moveTo(x,y-3);c.lineTo(x-b,y+.27*H);c.lineTo(x+b,y+.27*H);c.fill();
     }
   }
   const floor=c.createLinearGradient(0,778,0,1180);
   floor.addColorStop(0,'#2d4459');floor.addColorStop(.24,'#243b50');floor.addColorStop(1,'#0a1a2e');
   c.fillStyle=floor;c.fillRect(0,778,3072,758);
   for(let x=28;x<3062;x+=39+rng()*92){
     const y=732+rng()*32;
     c.fillStyle='#1f3146';c.fillRect(x,y,1.6,779-y);
     const warm=rng()<.7;
     pool(x,y,17,warm?'#ffb958de':'#92d7ffe3');
     pool(x,y,5,warm?'#ffebc5':'#e3fbff');c.fillStyle='#fff4c4';c.fillRect(x-2.7,y-1.6,6,2.4);
     pool(x,820,9,warm?'#ffc78459':'#a3d8f353',4.2);
   }
   for(let j=0;j<1300;j++){
     c.fillStyle=j%3?'#1a2a3a1c':'#b0def519';c.fillRect(rng()*3072,783+Math.pow(rng(),2)*200,2+24*rng(),1);
   }
   pool(705,888,274,'#42758d70',.54);
   pool(2344,835,283,winter?'#627d994c':'#ffc49a45',.65);
   // Однократная оптическая нерезкость дальнего плана, включая стык 360°.
   const copy=document.createElement('canvas');copy.width=w;copy.height=h;copy.getContext('2d').drawImage(c.canvas,0,0);
   c.setTransform(1,0,0,1,0,0);
   if('filter' in c)c.filter='blur('+Math.max(1.65,scale*2.7)+'px)';
   c.drawImage(copy,0,0);
   copy.width=copy.height=1;
 });
 map.wrapS=T.RepeatWrapping;map.anisotropy=1;
 const material=new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false,toneMapped:false});
 const world=mesh(root,new T.SphereGeometry(77,lite?32:64,lite?16:32),material);
 world.renderOrder=-10;world.frustumCulled=false;world.raycast=()=>{};
 world.onBeforeRender=(renderer,scene,camera)=>{
   // С высоты виден соседний цех по верхнему краю поля зрения.
   const tilt=Math.asin(Math.max(-1,Math.min(1,-camera.matrixWorld.elements[6])));
   map.offset.y=Math.min(.197,Math.max(0,tilt-.196)/Math.PI);
   world.position.copy(camera.position);
   world.updateMatrixWorld(true);
 };
 shadow(root,0,-.619,.22,16.9,11.87,.98);
 shadow(root,0,-.597,.03,14.4,9.12,.91);
}
