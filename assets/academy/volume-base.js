import {T,random,texture} from './volume-kit.js?v=3';
// Ветки строятся отдельными рядами. Верхушки наклонены к свету, на концах лап лежит снег.
export function pine(k,parent,x,y,z,height,lit=false){
 const {group,lite,winter,cyl,mesh,ball,mat,lamp,animate}=k;
 const rng=random(8421+Math.round(x*157)),tree=group(parent,x,y,z);
 tree.scale.setScalar(height);cyl(tree,0x563524,0,.26,0,.017,.52,.039,9);
 const xyz=[],rgb=[],u=new T.Color(),K=Math.PI*2;
 function tri(a,b,c,color,br){
   xyz.push(...a,...b,...c);u.set(color).multiplyScalar(br);
   for(let j=0;j<3;j++)rgb.push(u.r,u.g,u.b);
 }
 const n=lite?8:12;
 const firRng=random(1797);
 for(let i=0;i<n;i++){
   const h=i/n,reach=(1-h)*.228+.025;
   const width=lite?7:10;
   for(let j=0;j<width;j++){
     const a=K*(j/width+i*.322+rng()*.025),L=reach*(.8+.28*rng());
     const at=(d,t,dy)=>[L*(d*Math.cos(a)-t*Math.sin(a)),.24+h*.76+dy+L*(.14*d-.56*Math.sin(d*1.65)),L*(d*Math.sin(a)+t*Math.cos(a))];
     const br=.5+rng()*.62;
     for(let q=0;q<7;q++){
       const v=q*.125,w=.27*(1-v)+.07,core=at(v,0,0);
       for(const s of [-1,1]){
         const side=at(v+.14,s*w,-.016);
         tri(core,side,at(v+.31,0,.002),q<4?0x0d433a:0x206650,br);
         for(let l=0;l<(lite?1:4);l++){
           const p=v+.084*l;
           tri(at(p-.12,0,0),at(p+.08,s*w*.62,.018),at(p+.19+rng()*.07,s*w*(.9+rng()*.35),rng()*.024-.024),rng()>.45?0x0b5b43:0x337450,br);
         }
         // Отдельные кончики хвои по бокам лап. Они попадают в тот же буфер, что и ветви.
         if(!lite||lit&&q%2===0)for(let l=0;l<(lite?1:lit?5:2);l++){
           const p=v+firRng()*.16,b=s*w*(.23+firRng()*.65);
           const y= .011-.015*firRng(),a=at(p,b,y),c=at(p+.076,b*.95,y-.004);
           const end=at(p+.17+firRng()*.074,b+s*.039,y+firRng()*.036-.021);
           tri(a,c,end,firRng()<.13&&winter?0xd4e7ef:firRng()>.4?0x28745d:0x508761,br);
         }
         if(winter&&q<6&&(j+i*3)%4!==2){
           tri(at(v,0,.024),at(v+.1,s*w*.73,.013),at(v+.28,0,.022),0xd6e8f7,.79+rng()*.21);
         }
       }
     }
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
 mesh(tree,g,mat(0xffffff,.01,.92,{side:T.DoubleSide,vertexColors:true}));
 if(!lit||!winter)return tree;
 const gold=mat(0xf1a440,.7,.21),red=mat(0xa61e18,.48,.2),warm=new T.MeshBasicMaterial({color:0xffe6a8});
 const lights=[],spiral=[];
 const garnet=mat(0x9d1532,.74,.15),cap=mat(0xf4cb83,.84,.27);
 for(let i=0;i<78;i++){
   const v=i/78,a=35*v,h=.2+v*.74,r=.265*(1-v)+.018;
   const x=r*Math.cos(a),z=r*Math.sin(a);
   spiral.push([x,h+.012,z]);
   if(i%3===0){
     ball(tree,i%2?gold:i%4?red:garnet,x,h-.013,z,.023);
     if(!lite)cyl(tree,cap,x,h+.011,z,.007,.008,.009,8);
   }
   else{
     ball(tree,warm,x,h,z,.009);
     if(!lite&&i%2===0)lights.push(lamp(tree,x,h,z,0xffac45,.126));
   }
 }
 k.tube(tree,0x263e34,spiral,.0015);
 cyl(tree,gold,0,1.005,0,.005,.117,.009,8);
 const star=new T.Shape();
 for(let i=0;i<10;i++){const a=i*K/10,R=i%2?.037:.081;star[i?'lineTo':'moveTo'](Math.sin(a)*R,Math.cos(a)*R);}
 star.closePath();
 const top=mesh(tree,new T.ExtrudeGeometry(star,{depth:.014,bevelSegments:1,bevelSize:.004,bevelThickness:.004}),gold,0,1.05,0);
 top.userData.dynamic=true;lamp(tree,0,1.05,0,0xffb636,.26);
 animate(t=>{top.rotation.y=t*.27;lights.forEach((s,i)=>s.scale.setScalar(.132+.028*Math.sin(i*3+t*1.8)));});
 return tree;
}
export function base(k){
 const {root,box,mat,lamp,mesh,ball,animate,winter,id,lite}=k;
 const rng=random(),outside=id==='entry',fabric=id==='locker';
 const grain=texture(512,320,(c,w,h)=>{
   const a=c.createImageData(w,h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=4*(y*w+x),v=188+Math.round(54*rng()+9*Math.sin(x*3+y*2)+(fabric?10*Math.sin(x*3-y*2):0));
     a.data[i]=a.data[i+1]=a.data[i+2]=v;a.data[i+3]=255;
   }c.putImageData(a,0,0);
 });
 const zinc=mat(0x415572,.77,.32,{roughnessMap:grain}),gold=mat(winter?0xeeb15a:0xb6ccd9,.67,.23);
 const graphite=mat(0x15273b,.56,.36),floor=mat(fabric?0x293d48:outside?0x394550:0x738091,.13,.69,{map:grain,bumpMap:grain,bumpScale:.004});
 box(root,graphite,0,-.385,0,10.48,.37,6.91,.145);
 box(root,gold,0,-.247,0,10.52,.045,6.96,.02);
 box(root,zinc,0,-.17,0,10.56,.155,6.98,.061);
 box(root,floor,0,-.067,0,10.37,.134,6.79,.037);
 for(const side of [-1,1]){
   for(let i=0;i<=26;i++)box(root,gold,(i-13)*.38,-.15,3.491*side,.012,i%5?.038:.084,.006);
   for(let i=0;i<=12;i++)box(root,gold,5.282*side,-.15,(i-6)*.5,.008,.066,.015);
 }
 if(!winter)return;
 // Сезонная отделка на цоколе, вне путей движения людей и оборудования.
 const cord=mat(0x0c3227,.12,.8),shell=mat(0x186140,.2,.6),wire=mat(0xefd798,.41,.32,{emissive:0xff9f22,emissiveIntensity:1.55});
 // Тонкие лапы у основания КПП занимают всего несколько пикселей.
 // У них общий низкополигональный сердечник, отдельные иглы поверх него.
 const bead=outside?new T.SphereGeometry(1,lite?6:9,lite?4:6):null;
 function trim(p,m,x,y,z,w,h,d){
   if(!bead)return ball(p,m,x,y,z,w,h,d);
   const o=mesh(p,bead,m,x,y,z);o.scale.set(w,h,d);o.castShadow=false;return o;
 }
 const lamps=[],needles=[],tints=[],color=new T.Color();
 const bauble=mat(0xac2231,.56,.18);
 function sprig(x,y,z,axis,s){
   const push=(u,v,w)=>needles.push(x+(axis?w*s:u),y+v,z+(axis?u:w*s));
   for(let j=0;j<(lite?5:21);j++){
     const a=rng()*6.283,b=rng()*.19-.095,r=.065+rng()*.05,dir=b>0?1:-1;
     const v=Math.sin(a)*r,w=Math.cos(a)*r;
     push(b,-.009,.008);push(b+.025*dir,.012,.014);push(b+dir*.055,v,w);
     color.set(j%6===1?0x4f976e:0x287352);
     tints.push(.003,.018,.012,.005,.043,.027,color.r,color.g,color.b);
   }
 }
 for(const s of [-1,1])for(const axis of [0,1]){
   const len=axis?6.55:10.1,N=axis?26:40;
   const points=[];
   for(let i=0;i<=N;i++){
     const a=(i/N-.5)*len,b=-.366+.064*Math.cos(i*.924),d=(axis?5.25:3.47)*s;
     const x=axis?d:a,z=axis?a:d;
     points.push([x,b,z]);
     sprig(x,b,z,axis,s);
     const p=trim(root,cord,x,b,z,axis?.035:.14,.039,axis?.14:.035);
     p.rotation.y=(rng()-.5)*.24;
     if(i%4===0){
       const cap=k.cyl(root,gold,x+(axis?s*.061:0),b+.047,z+(axis?0:s*.061),.021,.034,.02,8);
       cap.rotation.z=.18*Math.sin(i);
     }
     trim(root,shell,x,b+.029,z,axis?.038:.082,.028,axis?.082:.038);
     trim(root,wire,x+(axis?s*.074:0),b,z+(axis?0:s*.074),.023,.032,.023);
     if(!lite&&i%5===1)lamps.push(lamp(root,x+(axis?s*.094:0),b,z+(axis?0:s*.094),0xffad48,.31));
   }
   if(outside){
     const wirePath=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
     mesh(root,new T.TubeGeometry(wirePath,N*2,.018,lite?4:6,false),cord).castShadow=false;
   }else k.tube(root,cord,points,.018);
   // На металлических серьгах по кромке витрины закреплены гранёные подвесы.
   if(!lite){
     for(let i=3;i<N-1;i+=7){
       const [x,y,z]=points[i],X=x+(axis?s*.062:0),Z=z+(axis?0:s*.062);
       k.cyl(root,gold,X,y-.035,Z,.011,.078,.012,8);
       const cut=mesh(root,new T.IcosahedronGeometry(.053),i%2?gold:bauble,X,y-.098,Z);
       cut.scale.y=1.28;cut.rotation.y=i*.734;
     }
   }
 }
 const fir=new T.BufferGeometry();
 fir.setAttribute('position',new T.Float32BufferAttribute(needles,3));fir.setAttribute('color',new T.Float32BufferAttribute(tints,3));fir.computeVertexNormals();
 mesh(root,fir,mat(0xffffff,.01,.81,{vertexColors:true,side:T.DoubleSide}));
 animate(t=>lamps.forEach((p,i)=>p.scale.setScalar(.284+.078*Math.sin(t*1.32+i*.71)+.03*Math.sin(i*.27+t*.52))));
 // Снежинки перед витриной и за ней. Внутренние сцены остаются чистыми.
 const count=lite?45:outside?428:220;
 const dots=new Float32Array(count*3),speed=[];
 for(let i=0;i<count;i++){
   dots[i*3]=rng()*18-9;dots[i*3+1]=rng()*10-2;dots[i*3+2]=(rng()-.5)*15;
   if(!outside&&Math.abs(dots[i*3])<6.4)dots[i*3+2]=(rng()<.5?1:-1)*(4.2+rng()*3.5);
   speed.push(.38+rng()*.56);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(dots,3));
 const snow=new T.Points(g,new T.PointsMaterial({color:0xe9f9ff,size:.071,map:k.dot,transparent:true,opacity:.8,depthWrite:false}));
 snow.frustumCulled=false;root.add(snow);
 animate((t,dt)=>{
   for(let i=0;i<count;i++){
     dots[i*3+1]-=speed[i]*dt;
     if(dots[i*3+1]<(outside?0:-2))dots[i*3+1]+=outside?8:10;
     dots[i*3]+=((.085+speed[i]*.15)*Math.cos(.72*t+7*i)+.105*Math.sin(.53*t))*dt;
   }
   g.attributes.position.needsUpdate=true;
 });
}
