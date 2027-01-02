import {random,texture} from './volume-kit.js?v=3';

// Декорации за срезом настольного макета. Окна, переплёты, фальцы,
// свет в цехах и гирлянда запекаются один раз на обе стороны улицы.
function works(k){
 const {winter,lite}=k,r=random(1253),n=lite?768:1536;
 return texture(n,n/4,(c,w)=>{
   c.scale(w/1536,w/1536);
   function rect(x,y,b,h,tone){c.fillStyle=tone;c.fillRect(x,y,b,h);}
   function wash(x,y,size,tone){
     const glow=c.createRadialGradient(x,y,0,x,y,size);
     glow.addColorStop(0,tone);glow.addColorStop(1,'#ffb65c00');
     rect(x-size,y-size,size*2,size*2,glow);
   }
   function fade(y,height,from,to){
     const g=c.createLinearGradient(0,y,0,y+height);
     g.addColorStop(0,from);g.addColorStop(1,to);return g;
   }
   rect(0,0,1536,384,fade(0,384,'#24394a','#566b72'));
   for(let x=0;x<1536;x+=8){
     rect(x,0,2,384,'#0e203958');rect(x+2,0,1.3,384,'#91abc141');
   }
   for(let i=0;i<12;i++){
     const x=128*i;
     rect(x,0,4,384,'#101d2d');rect(x+4,0,2,384,'#9bafbf');
     for(const y of [56,188]){
       const light=r()>.36;
       rect(x+10,y-5,113,102,'#091422');rect(x+9,y+96,115,3,'#9bb2ba');
       c.save();c.beginPath();c.rect(x+13,y,107,93);c.clip();
       rect(x+13,y,107,93,light?fade(y,90,'#e6ae6e','#60564d'):fade(y,88,'#41647d','#142d41'));
       if(light){
         wash(x+66,y+17,74,'#ffe7b0be');
         for(let j=0;j<2;j++)rect(x+25+50*j,y+10,34,3,'#ffefcc');
         for(let j=0;j<7;j++){
           const a=x+12+r()*100,b=y+24+r()*55;
           rect(a,b,3+r()*16,78,'#212f3896');rect(a-7,b,25,3,'#383330a6');
         }
         rect(x+42,y,3,75,'#402918a8');
       }
       for(let j=0;j<3;j++)for(let m=0;m<3;m++){
         rect(x+13+j*36,y+m*31,36,31,'rgba(22,51,70,'+(r()*.24)+')');
         rect(x+13+j*36,y,2.1,95,'#122637');rect(x+13,y+m*31,109,2.2,'#172a38');
       }
       c.restore();
     }
     if(i===5||i===6){
       rect(x-1,151,130,233,'#162f42');
     }
     if(i%3===0){
       wash(x+62,322,67,'#ffd18180');rect(x+50,302,23,3,'#fff6bd');
     }
   }
   for(const y of [29,161,361]){
     rect(0,y,1536,9,'#122a39');rect(0,y,1536,2,winter?'#bccfdb':'#849ea8');
   }
   rect(680,228,176,156,'#0f1d27');
   for(const x of [687,771]){
     rect(x,233,78,149,'#578589');rect(x+4,238,70,111,fade(238,111,'#faca85','#6e6055'));
     rect(x+31,241,3,107,'#374650');rect(x+4,294,70,4,'#31424c');
     rect(x===687?752:778,300,4,26,'#14283b');
   }
   rect(696,179,144,14,'#102635');rect(722,184,92,3,'#fbd99d');
   if(winter)for(let i=0;i<12;i++)for(let j=0;j<11;j++){
     const x=i*128+11.64*j,y=12+19*Math.sin(Math.PI*j/11);
     wash(x,y,12,'#ffc156bb');rect(x-1,y,3,4,j%3===0?'#a6f6ef':'#fff4c4');
   }
 });
}

function foliage(k){
 const {winter,lite}=k,n=lite?128:256,r=random(817);
 return texture(n,n*2,(c,w)=>{
   c.scale(w/256,w/256);
   c.fillStyle='#1f2c32';c.fillRect(123,57,9,454);
   c.lineCap='round';
   function stroke(x,y,d,b,color,width){
     c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x+d,y+b);c.stroke();
   }
   for(let tier=21;tier>0;tier--){
     const y=tier*18;
     for(const sign of [-1,1])for(let i=0;i<6;i++){
       const span=(6+tier*5.1)*(.35+r()*.65),slope=8+r()*18+tier*1.04;
       const start=y+r()*21;
       stroke(128,start,sign*span,slope,'#142933',5);
       for(let j=0;j<span;j+=2){
         const x=128+sign*j,dy=start+slope*j/span;
         stroke(x,dy,sign*(r()*11),r()*23,r()>.5?'#254843':'#143a38',3.3);
         stroke(x,dy,sign*r()*7,-r()*12,winter&&i>2?'#8aaabe':'#39605a',2.6);
         if(winter&&r()>.54)stroke(x,dy-5,sign*6,-r()*4,'#c7dae2',3.8);
       }
     }
   }
   if(winter)for(let i=0;i<57;i++){
     const y=38+r()*414,x=128+(r()-.5)*y*.44;
     const g=c.createRadialGradient(x,y,1,x,y,10);
     g.addColorStop(0,'#ffbc53ee');g.addColorStop(1,'#ffac4900');
     c.fillStyle=g;c.fillRect(x-10,y-10,20,20);
     stroke(x,y,0,1.7,i%4?'#fff5b7':'#9ae8e7',2);
   }
 });
}
export function campus(k,p){
 const {T,box,mesh,group,root,lite,mat,winter}=k;
 const {iron,zinc,steel,road,snow,paint,gold}=p;
 const set=group(root);set.userData.dynamic=true;
 const flat=(map,alphaTest=0)=>new T.MeshBasicMaterial({map,alphaTest,side:T.DoubleSide,toneMapped:false});
 const glass=flat(works(k)),fir=flat(foliage(k),.5);
 const slab=mat(winter?0x92a4ad:0xa49780,.03,.87);
 // Солнечные тени перил, мокрые швы и зерно отдельных плит. Один UV-лист
 // на всю дорожку, без теневого прохода и отдельных моделей для каждой плиты.
 const walkMap=texture(lite?160:384,lite?768:1536,(c,w,h)=>{
   const rng=random(885),img=c.createImageData(w,h),pixels=img.data;
   const sx=w/3,sy=h/19;
   const line=x=>Math.abs(x-Math.round(x));
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const edge=Math.min(x,w-x)/w,index=(y*w+x)*4;
     const gap=Math.min(line(x/sx),line(y/sy));
     const grout=gap<.009?-.39:gap<.018?.07:0;
     const tone=.95+.029*Math.sin((Math.floor(x/sx)+2.12)*(1+Math.floor(y/sy)))-.29*Math.exp(-edge*24);
     const post=line((y/h*12.54-.26+x/w*1.25)/1.51);
     const shade=post<.03&&x<w*.53||Math.abs(x/w-.49)<.014?.16:0;
     const u=tone+grout-shade+.158*(rng()+rng()-1)-(rng()<.023?.146:0);
     pixels[index]=u*170;pixels[index+1]=u*174;pixels[index+2]=u*(winter?177:161);pixels[index+3]=255;
   }
   c.putImageData(img,0,0);
 });
 const walk=mat(0xffffff,.07,.8,{map:walkMap,...(lite?{}:{bumpMap:walkMap,bumpScale:.0018})});
 const trim=winter?snow:steel;
 const beam=new T.MeshBasicMaterial({color:winter?0xffda8b:0xfff0cf,toneMapped:false});
 const shadow=new T.MeshBasicMaterial({map:k.dot,color:0x101b23,transparent:true,opacity:.73,depthWrite:false});
 const rect=new T.PlaneGeometry(1,1);
 function plane(parent,m,x,y,z,w,h,angle=0){
   const q=mesh(parent,rect,m,x,y,z);q.rotation.y=angle;q.scale.set(w,h,1);return q;
 }
 function pool(x,y,z,w,d){
   plane(set,shadow,x,y,z,w,d).rotation.x=-Math.PI*.5;
 }
 // Продолжение тротуара от северного края, с уклоном швов и перилами.
 box(set,winter?mat(0xb2c6d9,.01,.9):mat(0x5b734f,.01,.9),0,-.093,0,62,.158,62);
 for(const dir of [-1,1]){
   const len=dir<0?16-9.69:25-3.3,z=dir*(dir<0?16-len/2:25-len/2);
   box(set,road,1.3,0,z,2.52,.035,len);
   for(const side of [-1,1]){
     box(set,gold,1.3+1.15*side,.019,z,.042,.004,len);
     box(set,slab,1.3+1.37*side,.052,z,.215,.105,len);
   }
 }
 box(set,iron,-3.3,.03,-9.6,2.75,.14,12.6);
 box(set,slab,-3.3,.105,-9.6,2.74,.021,12.6);
 plane(set,walk,-3.3,.118,-9.6,2.74,12.6).rotation.x=-Math.PI*.5;
 for(const side of [-1,1]){
   const x=-3.3+1.33*side;
   box(set,zinc,x,.705,-9.58,.04,.044,12.43);
   box(set,paint,x,1.06,-9.58,.053,.058,12.43);
   box(set,trim,x,1.099,-9.58,.051,.023,12.43);
   for(let i=0;i<9;i++){
     const z=-3.52-i*1.51;
     box(set,paint,x,.567,z,.065,1.03,.065);
     box(set,gold,x,.862,z,.069,.083,.069);
     box(set,iron,x,.152,z,.156,.072,.16);
   }
 }
 const planeAngle=Math.PI/2;
 function hall(x,z,yaw,height){
   const wall=group(set,x,0,z);wall.rotation.y=yaw;
   if(z===-16){
     // Сквозной проём за автомобилем. Облицовка обрезана по контуру
     // ворот, соседние окна сохраняют исходные UV-координаты.
     for(const [a,b,y,top] of [[-12,2.7,0,height],[6.5,12,0,height],[2.7,6.5,3.94,height]]){
       const g=new T.PlaneGeometry(b-a,top-y),uv=g.attributes.uv;
       for(let i=0;i<uv.count;i++){
         uv.setXY(i,(12+a+(b-a)*uv.getX(i))/24,(y+(top-y)*uv.getY(i))/height);
       }
       mesh(wall,g,glass,(a+b)*.5,(top+y)*.5,0);
     }
   }else plane(wall,glass,0,height/2,0,24,height);
   box(wall,iron,0,height-.06,0,24.3,.19,.3);
   box(wall,trim,0,height+.06,0,24.33,.092,.32);
   if(z===-16)k.label(wall,'КОРПУС  02',0,2.728,1.307,2.6,.367,'#ffe7ae','#0a2033');
   box(wall,paint,0,2.7,.564,4.21,.335,1.47);
   box(wall,trim,0,2.89,.564,4.27,.063,1.55);
   box(wall,beam,0,2.519,1.194,3.98,.036,.034);
   for(const x of [-10,-6,-2,2,6,10]){
     if(z===-16&&x===6)continue;
     box(wall,paint,x,height*.5,.047,.119,height,.134);
     box(wall,iron,x,1.28,.092,.24,2.56,.18);
     box(wall,gold,x,1.37,.19,.25,.23,.033);
   }
   for(const x of [-8,-6,3,4,9]){
     box(wall,zinc,x,height+.45,-.5,1.27,.886,1.17);
     box(wall,iron,x,height+.48,.095,1.09,.615,.02);
     box(wall,trim,x,height+.906,-.5,1.36,.063,1.25);
   }
 }
 hall(-3.3,-16,0,6);hall(-14,-4,planeAngle,6.37);
 hall(7,25,Math.PI,6);hall(15,9,-planeAngle,6);
 // На въезде дорога выходит из крытого проезда, на дальнем конце — ворота.
 for(const z of [-15.4,24.4]){
   const bay=group(set,1.3,0,z);if(z>0)bay.rotation.y=Math.PI;
   if(z<0){
     box(bay,road,0,0,-7.95,3.8,.035,14.7);
     box(bay,iron,0,4.07,-6.8,4.29,.26,14.1);
     box(bay,paint,0,1.996,-13.7,4.29,4,.27);
     for(const side of [-1,1]){
       box(bay,paint,side*2.08,2,-6.78,.36,4,14);
       box(bay,zinc,side*1.89,.65,-7,.041,1.23,13.61);
       box(bay,gold,side*1.15,.021,-7.18,.047,.005,13.28);
       for(let i=0;i<6;i++){
         const d=-i*2.53;
         box(bay,iron,side*1.834,1.956,d,.126,3.918,.153);
         box(bay,gold,side*1.827,.667,d,.168,.842,.183);
         box(bay,beam,side*1.81,2.5,d+.094,.139,.643,.04);
         if(side===1)box(bay,beam,0,3.82,d,2.46,.082,.231);
       }
     }
   }else box(bay,iron,0,2.052,0,4.41,4.14,.36);
   box(bay,steel,0,4.18,.24,4.55,.18,.89);
   box(bay,trim,0,4.29,.24,4.56,.055,.9);
   if(z>0)for(let i=0;i<14;i++)box(bay,i===6?iron:zinc,0,.135+i*.279,.188,3.8,.268,.073);
   for(const side of [-1,1]){
     box(bay,gold,side*1.99,1.38,.22,.134,2.75,.112);
     box(bay,beam,side*1.097,4.075,.49,.977,.054,.11);
   }
 }
 // Частый ряд сигнальных столбиков даёт ориентиры для оценки движения в зеркалах.
 for(const side of [-1,1])for(let i=0;i<4;i++){
   const x=1.3+side*1.374,z=-10.3-i*1.45;
   box(set,iron,x,.55,z,.112,.9,.122);
   box(set,gold,x,.78,z,.118,.141,.129);
   box(set,trim,x,1.011,z,.134,.051,.154);
 }
 const rng=random(4634);
 for(const side of [-1,1]){
   for(let i=0;i<12;i++){
     const h=2.76+2.6*rng(),x=side<0?-6-rng()*3:6.62+rng()*4;
     const z=-14.6+i*2.9+rng()*.82;
     plane(set,fir,x,h/2,z,h*.53,h,side*-.94);
     plane(set,fir,x,h/2,z,h*.53,h,side*.73);
     if(!lite)pool(x,.002,z,4.6,3.7);
   }
 }
 for(const z of [-5.79,-10.65,-14.22]){
   for(const x of [-5.25,-1.34]){
     const h=2.17+rng()*.91,yaw=rng()*.61;
     plane(set,fir,x,h*.5-.02,z,h*.56,h,yaw);
     plane(set,fir,x,h*.5-.02,z,h*.56,h,1.57+yaw);
     pool(x,.001,z,2.16,1.78);
   }
 }
 // Низкие светильники с матовыми рассеивателями вдоль подхода.
 for(const z of [-4.47,-8.13,-12.63,5.3,10.6,16.3,21.5]){
   const x=z>0?3.13:-1.64;
   if(!lite)pool(x+.18,0,z-.27,.84,1.09);
   box(set,iron,x,.615,z,.127,1.394,.127);
   box(set,beam,x,1.39,z,.149,.245,.149);
   box(set,trim,x,1.534,z,.211,.047,.211);
   box(set,steel,x,.108,z,.31,.215,.31);
 }
 set.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
 return set;
}
