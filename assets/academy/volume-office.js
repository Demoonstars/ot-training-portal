import {buildHead} from './volume-driver.js?v=3';
// Склад • учебный макет. Переход на разметке упирается в непрерывное ограждение.
// Геометрия в метрах условной сцены, без привязки к проектным расстояниям.
export function build(kit) {
  const {T,root,group,box,cyl,tube,mat,mesh,shadow,label,lamp,animate,winter,lite}=kit;
  const pi=Math.PI,half=pi/2,both=[-1,1];
  const steel=mat(0x7d8ca0,.64,.41),silver=mat(0xd0dce4,.79,.29),iron=mat(0x455468,.53,.44);
  const navy=mat(0x204268,.46,.39),blue=mat(0x295a9c,.48,.46),dark=mat(0x252f3c,.37,.45);
  const rubber=mat(0x272b30,.03,.77),tread=mat(0x373c44,.05,.79),neutral=mat(0x98a5b3,.42,.56);
  const amber=mat(0xffad0c,.23,.36),safety=mat(0xff8215,.25,.42),red=mat(0xc33624,.29,.35);
  const white=mat(0xe4ddca,.11,.57), gold=mat(0xe3b664,.69,.32);
  const emitting=(color,power)=>mat(color,.18,.26,{emissive:color,emissiveIntensity:power});
  const bulb=emitting(0xffdeb1,1.8),signal=emitting(0xff8a0a,.84),led=emitting(0x47d7d0,.62);
  const F=group(root,0,.026,0);
  let seed=5013;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  function sphere(p,m,x,y,z,r){
    return mesh(p,new T.SphereGeometry(r,12,8),m,x,y,z);
  }
  function line(p,m,a,b,r,n=10){
    const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),c=v.addScaledVector(d,.5);
    const part=cyl(p,m,c.x,c.y,c.z,r,d.length(),r,n);
    part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    return part;
  }
  function lathe(p,m,x,y,z,profile,segments=24){
    return mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments),m,x,y,z);
  }
  function mould(p,m,path,depth,z=0,r=.015){
    const shape=new T.Shape(path.map(([x,y])=>new T.Vector2(x,y)));
    const shapeGeo=new T.ExtrudeGeometry(shape,{depth:depth-2*r,bevelEnabled:!!r,bevelThickness:r,bevelSize:r,bevelSegments:lite?1:2});
    return mesh(p,shapeGeo,m,0,0,z-depth/2+r);
  }
  function map(w,h,paint) {
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');
    paint(c,w,h);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=lite?1:4;
    return tex;
  }
  function speckle(c,w,h,count,opacity=1){
    const old=c.globalAlpha;
    for(let i=0;i<count;i++){
      c.globalAlpha=opacity*random();
      c.fillStyle=i%2?'#ffffff':'#000000';
      c.fillRect(random()*w,random()*h,random()*2+.7,random()+.5);
    }
    c.globalAlpha=old;
  }
  function face(p,m,x,y,z,w,h){
    return mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);
  }
  function bolt(p,x,y,z,side=1,size=.022){
    const b=cyl(p,silver,x,y,z,size*.88,.018,size,6);
    b.rotation.x=side*half;
    if(!lite){
      cyl(p,iron,x,y,z-side*.008,size*1.22,.007,size*1.32,12).rotation.x=side*half;
      cyl(p,dark,x,y,z+side*.009,size*.42,.002,size*.42,6).rotation.x=side*half;
    }
  }
  // Карты заготавливаются при открытии. На мобильном остаётся цвет и геометрия рельефа.
  function surface(m,tex,depth=.001){
    m.map=tex;
    if(!lite){
      m.roughnessMap=tex;
      if(depth){m.bumpMap=tex;m.bumpScale=depth;}
    }
    return m;
  }
  // Наносим разметку и следы разворота на один слой. Упор перехода виден и сверху, и вблизи.
  const floorTex=map(lite?768:1536,lite?512:1024,(c,w,h)=>{
    c.save();c.scale(w/1000,h/640);
    const g=c.createLinearGradient(0,0,300,640);
    g.addColorStop(0,'#242f44');g.addColorStop(.51,'#53617a');g.addColorStop(1,'#43516a');
    c.fillStyle=g;c.fillRect(0,0,1000,640);
    c.fillStyle='#254771';c.fillRect(591,0,127,640);
    c.fillStyle='#e7e5d7';
    for(let i=0;i<6;i++)c.fillRect(305+i*42,398,23,160);
    c.fillStyle='#ffbe35';
    for(const x of [27,285,560,592,714])c.fillRect(x,0,8,640);
    function strokes(points,w=9){
      c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.stroke();
    }
    c.strokeStyle=c.fillStyle='#fff9e4';
    c.save();c.translate(655,496);c.rotate(-.05);
    c.beginPath();c.arc(-3,-34,8,0,pi*2);c.fill();
    strokes([[-19,2],[-12,-17],[0,-21],[10,-5],[22,0]],6);
    strokes([[0,-21],[-6,3]],12);strokes([[4,34],[4,14],[-7,1],[-13,21],[-28,29]]);
    c.restore();
    c.save();c.translate(158,513);
    strokes([[-39,20],[-39,-3],[-13,-5],[-13,-28],[7,-28],[19,-2],[19,20],[-39,20]],6);
    strokes([[29,-33],[29,21],[59,21]],6);
    c.fillRect(-39,-2,56,22);
    for(const x of [-25,9]){
      c.beginPath();c.arc(x,23,12,0,pi*2);c.fill();
      c.fillStyle='#344159';c.beginPath();c.arc(x,23,6,0,pi*2);c.fill();c.fillStyle='#fff9e4';
    }
    c.restore();
    for(let i=0;i<4;i++){
      c.strokeStyle=i%2?'#17223834':'#17223815';c.lineWidth=i%2?2:11;
      c.beginPath();c.arc(432,670,250+i*.9,.98*pi,1.42*pi);c.stroke();
    }
    for(const x of [244,498,762]){
      c.fillStyle='#07142761';c.fillRect(x,0,1.2,640);c.fillStyle='#fff1';c.fillRect(x+1.2,0,1,640);
    }
    for(const y of [195,376,577]){
      c.fillStyle='#07142761';c.fillRect(0,y,1000,1.2);c.fillStyle='#fff1';c.fillRect(0,y+1.2,1000,1);
    }
    for(const [x,y,r] of [[44,43,288],[470,92,190],[870,64,290],[853,360,181]]){
      const o=c.createRadialGradient(x,y,0,x,y,r);o.addColorStop(0,'#ffc47149');o.addColorStop(1,'#fcc47900');
      c.fillStyle=o;c.fillRect(0,0,1000,640);
    }
    // Потёртости в основном в местах разворота и на линиях пересечения.
    for(let i=0;i<1360;i++){
      const x=66+random()*528,y=154+random()*471;
      c.fillStyle=i%3?'#3e4d6357':'#14203538';c.fillRect(x,y,random()*2+.7,random()*4);
    }
    for(let i=0;i<53;i++){
      c.strokeStyle=i%2?'#ffffff10':'#06121e0e';c.lineWidth=.85+random();
      c.beginPath();c.arc(432,670,(i%3?251:366)+random()*21,pi*(1+random()*.2),pi*(1.25+random()*.25));c.stroke();
    }
    const ao=c.createLinearGradient(0,0,0,118);
    ao.addColorStop(0,'#000514e0');ao.addColorStop(.28,'#07101b6e');ao.addColorStop(1,'#00000000');
    c.fillStyle=ao;c.fillRect(0,10,1000,118);
    c.restore();speckle(c,w,h,lite?12000:46000,.185);
  });
  const enamel=mat(0xffffff,.16,.54,{map:floorTex});
  box(F,enamel,0,-.013,0,10,.026,6.4);
  const panelTexture=map(320,320,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [a,b] of [[0,'#d7cdbf'],[.02,'#fff6e2'],[.13,'#eedfc5'],[.83,'#e6d5bd'],[1,'#b29d85']])g.addColorStop(a,b);
    c.fillStyle=g;c.fillRect(0,0,w,h);speckle(c,w,h,17500,.189);
    c.fillStyle='#66443113';for(let i=0;i<w;i+=3.8)c.fillRect(i,0,1.3,h);
    c.fillStyle='#64443124';for(let i=0;i<580;i++)c.fillRect(random()*w,random()*h,random()*3+.6,1);
    for(const x of [1,w-4]){
      c.fillStyle='#52412f40';c.fillRect(x,0,1.7,h);
      c.fillStyle='#fff7e680';c.fillRect(x+1.6,0,1.6,h);
    }
  });
  const carton=mat(0xd79956,0,.78,{map:panelTexture}),kraft=mat(0xf1ba7c,0,.76,{map:panelTexture});
  surface(carton,panelTexture,.0013);surface(kraft,panelTexture,.0013);
  const grain=map(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#e4e6ed');g.addColorStop(.21,'#c7c9d1');
    g.addColorStop(.64,'#efeff2');g.addColorStop(.94,'#ceced6');g.addColorStop(1,'#acb0b6');
    c.fillStyle=g;c.fillRect(0,0,w,h);speckle(c,w,h,8000,.106);
    for(let i=0;i<260;i++){
      const x=random()*w,y=random()*h;
      c.fillStyle=i%3?'#ffffff2e':'#101b2824';
      c.fillRect(x,y,random()*29,.7);
    }
    for(let i=0;i<28;i++){
      const x=random()*w,y=random()*h;
      c.strokeStyle=i%3?'#ffffff5e':'#1f26394a';c.lineWidth=.7;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*12,y+random()*6);c.stroke();
    }
  });
  for(const material of [steel,neutral,navy,blue,iron,silver,dark])surface(material,grain,.00068);
  // При вытяжке сложных деталей Three даёт UV в координатах профиля, повторяем фактуру.
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  const paint=map(384,384,(c,w,h)=>{
    c.fillStyle='#fffcf7';c.fillRect(0,0,w,h);speckle(c,w,h,13800,.125);
    for(let i=0;i<150;i++){
      const a=i%3===0,x=random()*w,y=a?random()*h:(i%2?h-1:0)+random()*5;
      c.fillStyle=a?'#38282a60':'#64584670';c.fillRect(x,y,random()*4,.5+random()*1.7);
      c.fillStyle='#fff';c.fillRect(x,y+1.7,random()*3,.8);
    }
    for(let i=0;i<16;i++){
      const x=random()*w,y=random()*h;
      c.strokeStyle='#483f3268';c.lineWidth=.9;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*17,y-random()*6);c.stroke();
    }
  });
  paint.wrapS=paint.wrapT=T.RepeatWrapping;
  for(const m of [amber,safety,red])surface(m,paint,.0013);
  const grip=map(192,192,(c,w,h)=>{
    c.fillStyle='#d5d5d5';c.fillRect(0,0,w,h);speckle(c,w,h,9800,.34);
    c.fillStyle='#00000015';for(let i=0;i<h;i+=4)c.fillRect(0,i,w,1);
  });
  for(const m of [rubber,tread])surface(m,grip,.0016);
  const timber=map(384,128,(c,w,h)=>{
    c.fillStyle='#f6dec0';c.fillRect(0,0,w,h);
    for(let i=0;i<88;i++){
      const y=random()*h;c.strokeStyle=i%3?'#8841163a':'#ffe6b7b0';c.lineWidth=random()*2+.4;
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(120,y+Math.sin(y*.055)*8,192,y+Math.cos(y*.11)*14,w,y);c.stroke();
    }
    speckle(c,w,h,4500,.16);
  });
  const wood=surface(mat(0xd99c66,.034,.74),timber,.0023),tape=surface(mat(0xeac292,.12,.37),paint,.0003);
  const sticker=mat(0xffffff,.05,.6,{map:map(256,144,c=>{
    c.fillStyle='#fffce7';c.fillRect(0,0,256,144);c.fillStyle='#151f29';
    c.font='900 30px sans-serif';c.fillText('A • 03',12,34);c.fillRect(12,46,232,3);
    for(let i=12;i<185;i+=Math.floor(3+random()*5))c.fillRect(i,61,1+Math.floor(random()*4),44);
    c.font='19px sans-serif';c.fillText('Склад',12,131);
    for(const x of [209,230]){
      c.fillRect(x,21,5,18);c.beginPath();c.moveTo(x-6,21);c.lineTo(x+2,8);c.lineTo(x+10,21);c.fill();
    }
    c.fillRect(200,40,44,2);c.fillRect(200,62,43,5);c.fillRect(200,73,43,5);
  })});
  function parcel(p,x,y,z,w,h,d,index,strap=false){
    const q=group(p,x,y+h/2,z);
    box(q,index%2?carton:kraft,0,0,0,w,h,d,lite?0:.008);
    box(q,tape,0,h/2+.001,0,w*.122,.003,d+.005);
    box(q,wood,0,h/2+.003,0,.005,.002,d);
    for(const side of both){
      box(q,tape,0,h*.36,side*(d/2+.002),w*.122,h*.28,.004);
      if(strap)box(q,iron,side*w*.3,0,0,.018,h+.009,d+.009);
    }
    if(!lite||w>.63){
      face(q,sticker,-w*.14,h*.017,d/2+.009,w*.322,w*.181);
      face(q,sticker,w/2+.002,h*.16,-d*.13,d*.26,d*.146).rotation.y=half;
    }
    return q;
  }
  function pallet(p,x,y,z,w,d){
    const part=group(p,x,y,z);
    for(const dx of [-.42,0,.42]){
      box(part,wood,dx*w,.018,0,.15*w,.036,d);
      for(const dz of [-.41,0,.41])box(part,wood,dx*w,.084,dz*d,w*.15,.097,d*.15);
    }
    for(let i=0;i<6;i++)box(part,wood,0,.149,(i-2.5)*d/6,w,.034,d/7);
    return part;
  }
  // Остекление сквозное с отдельными рамами с обеих сторон. За ним смена сезона.
  const stacks=[];
  const windowTex=map(1024,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,winter?'#0c294d':'#4a95c0');g.addColorStop(.79,winter?'#6099c3':'#e0edf3');g.addColorStop(1,'#ecd4a0');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    if(winter){
      c.fillStyle='#fffae7ad';
      for(let i=0;i<220;i++)c.fillRect(w*random(),h*random(),1.7,1.8);
      const halo=c.createRadialGradient(622,68,17,622,68,114);
      halo.addColorStop(0,'#deffffab');halo.addColorStop(1,'#dcfaff00');c.fillStyle=halo;c.fillRect(508,0,228,190);
      c.fillStyle='#e3fafe';c.beginPath();c.arc(624,68,23,0,pi*2);c.fill();
      c.fillStyle='#749aaf35';
      for(let j=0;j<21;j++){
        const r=random()*14,a=j*1.317;c.beginPath();c.arc(624+r*Math.sin(a),68+r*Math.cos(a),1+random()*5,0,pi*2);c.fill();
      }
    }
    for(let i=0;i<2;i++){
      c.fillStyle=i?'#486985':'#7497ad';
      c.beginPath();c.moveTo(0,h);
      for(let x=0;x<w+10;x+=8)c.lineTo(x,136+i*41+Math.sin(x*.022+i)*18+Math.sin(x*.005)*12+random()*11);
      c.lineTo(w,h);c.fill();
    }
    for(let i=0;i<25;i++){
      const x=45*i-30,y=172+random()*54;
      c.fillStyle=winter?'#183459':'#6d8ca0';c.fillRect(x,y,55,96);
      if(i%5===1){
        if(x>0&&x+71<w)stacks.push([x+12,y-87]);
        c.fillRect(x+5,y-84,14,92);
        c.fillStyle=winter?'#653647':'#bd6f62';for(let j=0;j<3;j++)c.fillRect(x+5,y-84+j*26,14,12);
        c.fillStyle=winter?'#dfedfe':'#abb9c5';c.fillRect(x+4,y-87,16,3);
      }
      c.fillStyle=winter?'#c5dfea':'#a2b9c9';c.fillRect(x,y-3,55,4);
      for(let j=0;j<18;j++){
        c.fillStyle=winter&&random()>.45?'#ffc886':'#244668';
        c.fillRect(x+4+j%6*7,y+6+Math.floor(j/6)*10,4,6);
      }
    }
    for(let i=0;i<11;i++){
      c.fillStyle=i%2?'#ffffff0d':'#ffffff09';
      c.beginPath();c.moveTo(i*90,0);c.lineTo(i*90+58,0);c.lineTo(i*90-60,h);c.lineTo(i*90-92,h);c.fill();
    }
    if(winter){
      for(let j=0;j<8;j++){
        const base=j*w/8;
        const glaze=c.createLinearGradient(base,0,base+128,0);
        for(const [u,a] of [[0,.66],[.03,.29],[.16,.02],[.82,0],[.96,.21],[1,.55]])glaze.addColorStop(u,'rgba(215,232,248,'+a+')');
        c.fillStyle=glaze;c.fillRect(base,0,128,h);
        c.strokeStyle='#e0f3ff77';c.lineWidth=.9;
        // Перистый иней у нижней кромки и по краям рамы.
        c.beginPath();
        for(let i=0;i<65;i++){
          const x=random()*128,y=h-10;
          const len=6+random()*(10+Math.abs(x-64)*.68);
          const vx=(random()-.5)*.8;
          for(let k=0;k<len;k+=3.8){
            const dx=base+x+k*vx,dy=y-k;
            c.moveTo(dx,dy);c.lineTo(dx+vx*4,dy-4);
            for(const s of both){c.moveTo(dx,dy);c.lineTo(dx+s*(1-k/len)*5,dy-5);}
          }
        }c.stroke();
      }
    }
  });
  const windowMat=mat(0xe4f6ff,.06,.36,{map:windowTex,emissive:0xffffff,emissiveMap:windowTex,emissiveIntensity:.42,side:T.DoubleSide});
  const hall=group(F,0,0,-2.973);
  face(hall,windowMat,-2.16,3.32,0,5.25,1.1);
  if(!lite){
    // Пар и снег за стеклом. Один буфер на все фасадные секции без обновления текстуры.
    const cloudCount=stacks.length*13,n=cloudCount+(winter?154:0);
    const geom=new T.BufferGeometry(),verts=new Float32Array(18*n),tint=new Float32Array(18*n);
    const tex=new Float32Array(n*12);
    for(let i=0;i<n;i++)tex.set([0,0,1,0,1,1,0,0,1,1,0,1],i*12);
    geom.setAttribute('position',new T.BufferAttribute(verts,3));
    geom.setAttribute('color',new T.BufferAttribute(tint,3));
    geom.setAttribute('uv',new T.BufferAttribute(tex,2));
    const mist=mesh(hall,geom,new T.MeshBasicMaterial({map:kit.dot,vertexColors:true,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.76}),0,0,.009);
    mist.frustumCulled=false;mist.userData.dynamic=true;
    const particles=Array.from({length:n},()=>[random()*1024,random(),random()]);
    animate(t=>{
      for(let i=0;i<n;i++){
        const [u,v,w]=particles[i];
        let x,y,b,r;
        if(i<cloudCount){
          const source=stacks[i%stacks.length],f=(t*.179+Math.floor(i/stacks.length)/13+v*.025)%1;
          x=source[0]+f*f*62+f*10*Math.sin(t*.92+i*.65);y=source[1]-f*76;
          b=(winter?.166:.098)*(1-f);r=8+f*29;
        }else{
          const f=(t*(.105+w*.19)+v)%1;
          x=6+((u+1012-(t*(9+w*13))%1012+4*Math.cos(i+t))%1012);y=f*248+4;
          b=(.57+w*.41)*Math.min(1,f*12,(1-f)*12);r=1.5+w*2.7;
        }
        const x0=-4.785+Math.max(0,x-r)*.005127,x1=-4.785+Math.min(1024,x+r)*.005127;
        const y0=3.87-Math.min(256,y+r)*.004297,y1=3.87-Math.max(0,y-r)*.004297;
        const offset=i*18;
        for(let j=0;j<6;j++){
          const a=offset+j*3;
          verts[a]=(j===1||j===2||j===4)?x1:x0;
          verts[a+1]=(j===2||j>3)?y1:y0;
          tint[a]=.9*b;tint[a+1]=.96*b;tint[a+2]=b;
        }
      }
      geom.attributes.position.needsUpdate=geom.attributes.color.needsUpdate=true;
    });
  }
  function wall(x,y,w,h){
    box(hall,neutral,x,y,0,w,h,.064);
    const count=Math.floor(w/.171);
    for(let i=0;i<count;i++)box(hall,steel,x+w*((i+.5)/count-.5),y,0,.048,h,.113);
  }
  wall(-2.16,1.385,5.25,2.77);wall(2.64,1.94,4.35,3.88);
  for(let i=1;i<8;i++)box(hall,navy,-4.785+i*5.25/8,3.32,0,.027,1.1,.145);
  for(const [x,y,w] of [[0,3.89,9.76],[-2.16,2.77,5.28],[0,1.92,9.76],[0,.12,9.76]]){
    box(hall,navy,x,y,0,w,.128,.189);
    box(hall,steel,x,y+.06,0,w,.02,.205);
  }
  for(const x of [-4.78,-2.16,.47,2.69,4.82]){
    box(hall,navy,x,1.96,0,.148,3.92,.17);
    for(const z of [.117,-.104])box(hall,navy,x,1.96,z,.222,3.92,.028);
    box(hall,steel,x,.04,.063,.355,.08,.37);
    for(const y of [.2,1.88,1.97,2.8,3.82])bolt(hall,x,y,.134);
  }
  // Вертикальные коммуникации, щит и металлическая обвязка с обратной стороны.
  for(const x of [-4.78,-2.16,.47,2.69]){
    const b=x+(x<0?2.63:2.16);
    if(x===.47)continue;
    line(hall,steel,[x,2.82,-.091],[b,3.82,-.091],.029);
    line(hall,steel,[x,3.82,-.091],[b,2.82,-.091],.029);
    if(x!==-2.16)line(hall,iron,[x,.28,-.091],[b,1.84,-.091],.038);
  }
  // Наружная стена. Рабочее колесо крутится за неподвижными защитными прутьями.
  const rear=group(hall,0,0,-.076);rear.rotation.y=pi;
  const vent=group(rear,-1.575,2.884,.019);
  box(vent,steel,0,0,0,1.523,1.554,.05);
  cyl(vent,dark,0,0,.034,.672,.041,.672,32).rotation.x=half;
  mesh(vent,new T.TorusGeometry(.68,.023,6,40),silver,0,0,.062);
  const fan=group(vent,0,0,.059);fan.userData.dynamic=true;
  const blades=[];
  for(let j=0;j<7;j++){
    const blade=new T.BoxGeometry(.412,.161,.018);
    blade.rotateX(.092).rotateZ(.292).translate(.364,.025,0).rotateZ(2*pi*j/7);
    blades.push(blade);
  }
  mesh(fan,T.mergeGeometries(blades),neutral);
  for(const blade of blades)blade.dispose();
  animate(t=>{fan.rotation.z=-1.52*t;});
  cyl(vent,iron,0,0,.085,.189,.04,.189,24).rotation.x=half;
  cyl(vent,silver,0,0,.105,.113,.012,.113,10).rotation.x=half;
  for(const r of [.225,.35,.5,.63])mesh(vent,new T.TorusGeometry(r,.012,5,36),iron,0,0,.102);
  for(let i=0;i<8;i++){
    const a=pi*i/4;
    line(vent,iron,[.155*Math.cos(a),.155*Math.sin(a),.101],[.689*Math.cos(a),.689*Math.sin(a),.101],.013,7);
  }
  for(const x of both)for(const y of both)bolt(vent,x*.683,y*.681,.028,1,.031);
  for(const y of [.404,.611]){
    line(rear,steel,[-4.757,y,.075],[-.673,y,.075],.052,12);
    for(let i=0;i<6;i++)line(rear,silver,[-4.5+i*.695,y,.075],[-4.444+i*.695,y,.075],.069,12);
  }
  const doors=pivot(hall),backDoors=pivot(rear);
  box(backDoors,iron,.579,1.118,.014,1.204,2.235,.055);
  box(backDoors,navy,.579,1.089,.059,1.117,2.178,.054);
  line(backDoors,silver,[.128,1.053,.058],[.128,1.053,.118],.018);
  line(backDoors,silver,[.128,1.053,.118],[.32,1.053,.118],.019);
  label(backDoors,'СКЛАД   •   А 03',.58,1.624,.091,.95,.222,'#ffefe0','#1b2c4a');
  for(const x of [-3.759,3.544]){
    box(rear,navy,x,2.447,.041,1.262,.125,.11);
    box(rear,bulb,x,2.438,.104,1.073,.057,.024);
    for(const dx of [-.47,.47])lamp(rear,x+dx,2.427,.118,0xfab378,.259);
  }
  box(doors,dark,-.59,1.105,.174,1.21,2.21,.085);
  box(doors,steel,-.59,1.084,.225,1.136,2.166,.05);
  box(doors,navy,-.59,1.69,.258,.64,.41,.026);
  for(const y of [.32,1.11,1.92])cyl(doors,silver,-1.15,y,.255,.022,.107,.022,10);
  box(doors,dark,-.16,1,.26,.068,.215,.04);
  line(doors,silver,[-.17,1.03,.261],[-.17,1.03,.33],.019);
  line(doors,silver,[-.17,1.03,.33],[-.33,1.03,.33],.021);
  label(doors,'А 03',-.59,1.69,.278,.542,.25,'#fff7e7','#15324c');
  for(const x of [-3.34,-3.21]){
    line(hall,silver,[x,.08,.115],[x,2.54,.115],.028);
    for(const y of [.39,.73,1.16,2.26])box(hall,iron,x,y,.12,.08,.06,.086);
  }
  box(hall,dark,-3.28,1.59,.189,.69,.832,.25);
  box(hall,neutral,-3.28,1.59,.334,.66,.8,.046);
  for(let i=0;i<8;i++)box(hall,iron,-3.28,1.28+.03*i,.36,.38,.015,.013);
  box(hall,led,-3.47,1.86,.365,.061,.061,.02);
  // Секундная стрелка работает от времени сцены и останавливается вместе с ней.
  const clock=group(hall,-1.621,2.067,.142);
  cyl(clock,iron,0,0,0,.286,.116,.281,36).rotation.x=half;
  const dial=map(256,256,(c,w,h)=>{
    c.fillStyle='#f6eddc';c.fillRect(0,0,w,h);c.fillStyle='#0f1b28';c.translate(128,128);
    c.textAlign='center';c.textBaseline='middle';c.font='bold 27px Arial';
    for(let j=0;j<60;j++){
      const a=j*pi/30;c.save();c.rotate(a);c.fillRect(j%5?-1:-2.7,-118,j%5?2:5.4,j%5?8:16);c.restore();
      if(!(j%5))c.fillText(String(j/5||12),83*Math.sin(a),-83*Math.cos(a));
    }
  });
  const dialGeo=new T.CircleGeometry(.253,40);
  mesh(clock,dialGeo,mat(0xffffff,.07,.61,{map:dial}),0,0,.061);
  mesh(clock,new T.TorusGeometry(.261,.012,6,36),silver,0,0,.059);
  for(const [i,len] of [.113,.174,.205].entries()){
    const needle=group(clock,0,0,.07+i*.009);
    needle.userData.dynamic=true;
    box(needle,i===2?red:dark,0,len*.42,0,[.024,.018,.009][i],len*1.16,.005);
    animate(t=>{needle.rotation.z=-(36567+t)*2*pi/[43200,3600,60][i];});
  }
  cyl(clock,red,0,0,.091,.022,.021,.022,10).rotation.x=half;
  for(const y of [2.41,2.54])line(hall,steel,[-4.79,y,.116],[4.74,y,.116],.037);
  for(const x of [-4.29,-3.29,-1.73,.14,1.37,2.32,3.42,4.4]){
    box(hall,navy,x,2.475,.15,.046,.265,.074);
    bolt(hall,x,2.468,.197);
  }
  for(const x of [-4.78,-2.16,.47,4.82]){
    box(hall,navy,x,3.85,.47,.091,.115,1.055);
    box(hall,iron,x,3.244,.143,.179,.221,.044);
    for(const y of [3.174,3.317])bolt(hall,x,y,.164,1,.022);
    line(hall,steel,[x,3.24,.148],[x,3.84,.878],.036);
  }
  box(hall,iron,0,3.805,.965,9.761,.086,.102);
  for(const x of [-3.6,-.754,2.44]){
    line(hall,dark,[x,3.8,.965],[x,3.49,.965],.016);
    cyl(hall,silver,x,3.5,.965,.078,.147,.079,12);
    lathe(hall,iron,x,3.31,.965,[[.348,0],[.345,.042],[.264,.101],[.138,.146],[.093,.176],[0,.176]]);
    cyl(hall,silver,x,3.306,.965,.35,.024,.35);
    cyl(hall,bulb,x,3.267,.965,.338,.058,.318);
    lamp(hall,x,3.23,1.22,0xffcb82,.451);
  }
  if(winter){
    // Свет в виде пятиконечной звезды подвешен у окна вдали от рабочей зоны.
    const star=group(hall,-2.68,3.38,.222);
    line(hall,gold,[-2.68,3.65,.222],[-2.68,3.92,.222],.006);
    line(hall,gold,[-2.68,3.92,.222],[-2.68,3.92,.083],.012);
    const rays=Array.from({length:10},(_,i)=>[Math.sin(i*pi/5)*(i%2?.13:.289),Math.cos(i*pi/5)*(i%2?.13:.289),0]);
    const edges=rays.map((v,i)=>{
      const beam=line(star,bulb,v,rays[(i+1)%10],.015,6);
      beam.updateMatrix();beam.removeFromParent();
      return beam.geometry.clone().applyMatrix4(beam.matrix);
    });
    mesh(star,T.mergeGeometries(edges),bulb);
    for(const edge of edges)edge.dispose();
    lamp(star,0,0,.01,0xffb03e,.245);
    star.userData.dynamic=true;
    animate(t=>{star.rotation.y=.27*Math.sin(t*.73);});
    // Снег снаружи на верхнем отливе. Световая нить закреплена вдоль фрамуги.
    const snow=mat(0xe4f2ff,.02,.94);
    box(hall,snow,0,3.977,-.018,9.79,.059,.186,.024);
    const festoon=[];
    for(let i=0;i<41;i++){
      const x=-4.77+i*.131,y=3.817-.19*Math.sin(i*pi/20)**2;
      festoon.push([x,y,.156]);
      if(i%20===0)line(hall,dark,[x,y,.156],[x,y,.056],.015,6);
      if(i%2||!lite){
        line(hall,gold,[x,y,.156],[x,y-.061,.156],.009,6);
        sphere(hall,i%4===0?led:bulb,x,y-.067,.156,.024);
      }
    }
    tube(hall,dark,festoon,.009);
    if(!lite)for(let i=0;i<25;i++){
      const x=-4.63+.38*i;
      const ice=cyl(hall,snow,x,3.867,-.103,.027,.171+random()*.132,.003,6);
      ice.rotation.z=(random()-.5)*.11;
    }
  }
  // Стеллажи, оранжевые продольные балки и поддоны с затянутыми упаковками.
  const racks=group(F,3.041,0,-2.087);
  shadow(racks,0,.008,0,3.918,2.21,.94);
  for(const x of [-1.52,0,1.52]){
    for(const z of [-.526,.526]){
      box(racks,blue,x,1.525,z,.104,3.05,.094);
      box(racks,iron,x,.033,z,.228,.066,.245);
      for(let i=0;i<17;i++)box(racks,dark,x,.36+i*.155,z+.049,.034,.057,.006);
      box(racks,amber,x,.225,z,.138,.37,.142);
    }
    for(let i=0;i<3;i++)line(racks,steel,[x,.263+i*.876,(i%2?1:-1)*.52],[x,1.128+i*.876,(i%2?-1:1)*.52],.026);
  }
  for(const y of [.162,1.119,2.076]){
    for(const z of [-.526,.526]){
      box(racks,safety,0,y,z,3.036,.123,.093);
      box(racks,amber,0,y+.055,z,3.036,.019,.106);
      for(const x of [-1.424,-.085,.087,1.425])bolt(racks,x,y,z+.055);
    }
    for(const [j,x] of [-.756,.756].entries()){
      pallet(racks,x,y+.065,0,1.335,1.117);
      if((j&&y===.162)||(!j&&y===1.119)){
        for(let i=0;i<2;i++){
          const bin=group(racks,x,y+.358+.31*i,0);
          box(bin,iron,0,0,0,1.19,.25,.916,.022);
          box(bin,steel,0,.117,0,1.25,.076,.941,.013);
          for(let k=0;k<8;k++)box(bin,neutral,-.548+k*.158,-.017,.459,.021,.174,.017);
          box(bin,dark,0,.019,.471,.205,.046,.023);
          for(const dx of [-.49,.49])bolt(bin,dx,.115,.475);
          face(bin,sticker,-.305,-.032,.474,.161,.082);
        }
        continue;
      }
      for(const side of both){
        parcel(racks,x+side*.322,y+.232,0,.62,.62-(j&&side===1?.108:0),.951,(side+1)/2+j,!j);
      }
    }
  }
  // Пост упаковки с подсветкой, роликом ленты и весами.
  const desk=group(F,3.58,0,-.076);
  shadow(desk,0,.007,0,2.81,1.72,.87);
  for(const x of [-1.081,1.081]){
    for(const z of [-.44,.44]){
      shadow(desk,x,.008,z,.357,.367,.75);
      box(desk,iron,x,.531,z,.09,.976,.09);
      cyl(desk,rubber,x,.042,z,.081,.083,.086,10);
    }
    box(desk,steel,x,.245,0,.073,.12,.879);
    box(desk,steel,x,1.687,-.465,.074,1.36,.073);
    line(desk,dark,[x,2.249,-.46],[x,2.249,.188],.045);
  }
  box(desk,iron,0,.962,0,2.228,.099,.89);
  box(desk,wood,0,1,0,2.37,.11,1.087,.026);
  box(desk,tape,0,1.066,0,2.37,.026,1.087);
  box(desk,steel,0,.282,0,2.173,.045,.882);
  parcel(desk,-.534,.308,0,.778,.443,.702,1,true);
  box(desk,iron,.546,.376,0,.78,.149,.654);
  box(desk,neutral,.543,.5,0,.81,.114,.664);
  box(desk,navy,0,2.256,.167,2.26,.094,.183);
  box(desk,bulb,0,2.198,.161,2.117,.032,.163);
  tube(desk,rubber,[[1.085,2.267,.216],[1.132,2.19,-.367],[1.105,1.447,-.46],[1.05,1.116,-.484],[.992,.951,-.512],[.21,.654,-.476],[.154,.524,-.332]],.015);
  box(desk,dark,-.419,1.155,.017,1.025,.148,.765);
  box(desk,silver,-.419,1.235,.017,1.042,.029,.78);
  box(desk,led,-.648,1.151,.402,.344,.094,.012);
  label(desk,'2,845 кг',-.648,1.151,.411,.298,.085,'#19282a','#65efe2');
  for(const x of [-.316,-.246,-.176])box(desk,white,x,1.155,.403,.043,.039,.013);
  parcel(desk,-.423,1.253,.011,.758,.622,.621,1);
  shadow(desk,.623,1.081,.181,.752,.492,.75);
  box(desk,white,.268,1.085,.162,.287,.009,.59).rotation.y=-.068;
  for(let i=0;i<13;i++)box(desk,steel,.26,1.091,-.051+.035*i,.193,.003,.008);
  face(desk,sticker,.277,1.094,.307,.19,.084).rotation.x=-half;
  const cup=group(desk,.859,1.086,-.264);
  cyl(cup,iron,0,.089,0,.076,.172,.07,18);
  cyl(cup,dark,0,.179,0,.063,.01,.063,18);
  for(let i=0;i<3;i++){
    const pen=group(cup,.04*(i-1),.16,(i%2?-.023:.012));
    pen.rotation.z=(1-i)*.205;
    cyl(pen,[red,amber,blue][i],0,.09,0,.012,.2,.012,8);
    cyl(pen,silver,0,.166,0,.0125,.029,.0125,8);
  }
  box(desk,blue,.649,1.124,.195,.474,.086,.268);
  box(desk,blue,.806,1.271,.195,.105,.211,.268);
  cyl(desk,tape,.556,1.256,.181,.132,.127,.132,22).rotation.x=half;
  box(desk,tape,.723,1.385,.181,.27,.005,.122).rotation.z=-.048;
  for(let i=0;i<7;i++)box(desk,silver,.855,1.38,.118+i*.022,.011,.013,.012);
  cyl(desk,iron,.556,1.256,.181,.062,.197,.062,18).rotation.x=half;
  for(const z of [.066,.29])box(desk,blue,.557,1.201,z,.101,.174,.034);
  const stack=group(F,3.752,0,1.966);stack.rotation.y=-.068;
  shadow(stack,0,.009,0,2.34,1.88,.75);
  pallet(stack,0,0,0,1.892,1.333);
  for(const side of both)parcel(stack,.44*side,.167,0,.853,.693,1.194,(side+1)/2,true);
  if(winter){
    const gift=group(stack,.47,.86,-.14);gift.rotation.y=-.181;
    box(gift,red,0,.233,0,.61,.466,.575,.012);
    box(gift,red,0,.453,0,.638,.082,.599,.01);
    box(gift,gold,0,.248,0,.072,.497,.605);
    box(gift,gold,0,.248,0,.641,.498,.063);
    for(const z of both)tube(gift,gold,[[0,.503,0],[z*.174,.62,0],[z*.201,.53,-.01],[z*.091,.51,-.008]],.021,true);
  }
  const rail=pivot(F,.655,0,0);
  for(const z of [-1.22,.034,1.297,2.56]){
    shadow(rail,0,.01,z,.697,.596,.67);
    box(rail,steel,0,.027,z,.336,.054,.33);
    box(rail,safety,0,.578,z,.125,1.068,.114,.015);
    box(rail,amber,0,.084,z,.183,.072,.172);
    for(const dx of both)for(const dz of both)cyl(rail,silver,dx*.124,.069,z+dz*.117,.024,.036,.024,6);
  }
  for(const y of [.348,.739,1.103]){
    line(rail,safety,[0,y,-1.23],[0,y,2.561],.061,16);
    for(const z of [-1.22,.034,1.297,2.56]){
      line(rail,amber,[0,y,z-.09],[0,y,z+.09],.073,14);
      bolt(rail,0,y,z+.094);
    }
  }
  // Погрузчик на стоянке. На местной оси +X расположены мачта и опущенные вилы.
  function pivot(p,x=0,y=0,z=0){
    const node=group(p,x,y,z);node.userData.dynamic=true;return node;
  }
  const lift=pivot(F,-2.91,0,.056);lift.rotation.y=.57;
  const carriage=pivot(lift),ram=pivot(lift),wheels=[],arm=pivot(lift,.078,.687,-.405);
  shadow(lift,.179,.009,0,3.873,2.142,.94);
  shadow(lift,-.163,.013,.028,3.55,1.682,.75);
  const rotateZ=(part)=>{part.rotation.x=half;return part;};
  // На боковине надпись отлита вместе с резиной. Контур остаётся круглым при ракурсе в профиль.
  const tyreTex=map(lite?256:512,lite?256:512,(c,w,h)=>{
    c.save();c.scale(w/512,h/512);
    c.fillStyle='#b9b9b9';c.fillRect(0,0,512,512);speckle(c,512,512,lite?7500:27000,.256);
    c.translate(256,256);
    for(const [r,a] of [[145,'#696969'],[151,'#ececec'],[156,'#878787'],[214,'#efefef'],[219,'#808080']]){
      c.beginPath();c.arc(0,0,r,0,pi*2);c.strokeStyle=a;c.lineWidth=2;c.stroke();
    }
    c.textAlign='center';c.font='900 24px sans-serif';
    function emboss(text,angle){
      for(let j=0;j<text.length;j++){
        c.save();c.rotate(angle+(j-(text.length-1)/2)*.108);
        c.fillStyle='#595959';c.fillText(text[j],1,-177);
        c.fillStyle='#f8f8f8';c.fillText(text[j],-1,-180);c.restore();
      }
    }
    emboss('INDUSTRIAL',0);emboss('SOLID',pi);
    for(let i=0;i<42;i++){
      c.rotate(2*pi/42);
      if(Math.abs(Math.cos(i*2*pi/42))<.61){
        c.fillStyle='#dfdfdf';c.fillRect(-6,-199,10,19);
        c.fillStyle='#868686';c.fillRect(-6,-180,10,3);
      }
    }
    c.restore();
  });
  const tyreMat=surface(mat(0x484749,.02,.88),tyreTex,.0026);
  const disc=surface(mat(0x8e979e,.59,.42),grain,.00068);
  const axleShade=mat(0x10151c,.12,.87);
  const serial=mat(0xffffff,.38,.42,{map:map(256,108,c=>{
    c.fillStyle='#101922';c.fillRect(0,0,256,108);
    c.fillStyle='#cedbe5';c.fillRect(8,10,240,26);c.fillRect(8,92,240,4);
    c.fillStyle='#13202f';c.font='bold 21px Arial';c.fillText('СКЛАД    А 03',16,31);
    c.fillStyle='#fbd783';c.font='bold 37px Arial';c.fillText('ЭП • 07',13,77);
    for(let j=0;j<18;j++)c.fillRect(172+4*j,46,1+(j%3),34);
    speckle(c,256,108,730,.087);
  })});
  for(const [x,r,span] of [[-.987,.332,.238],[.765,.411,.298]]){
    rotateZ(cyl(lift,iron,x,r,0,.142,1.372,.142,14));
    const n=lite?22:34;
    const treadGeo=lite?null:new T.ExtrudeGeometry(new T.Shape([
      [-.49,-.48],[.34,-.48],[.49,-.28],[.49,.37],[.31,.48],[-.35,.48],[-.49,.31]
    ].map(([x,y])=>new T.Vector2(x,y))),{
      bevelEnabled:true,bevelSize:.034,bevelThickness:.066,bevelSegments:1,depth:.9
    });
    if(treadGeo)treadGeo.translate(0,0,-.45).rotateX(-half).scale(r*3.93/n,.073*r,.422*span);
    for(const s of both){
      const hub=pivot(lift,x,r,s*.627);
      if(s===-1)hub.rotation.y=pi;
      shadow(lift,x,.012,s*.627,r*2.7,.58,.87);
      wheels.push([hub,s/r]);
      // Выпуклая боковина, отдельный обод и два смещённых ряда зацепов.
      const tyre=rotateZ(lathe(hub,tyreMat,0,0,0,[
        [r*.51,-span*.42],[r*.74,-span*.53],[r*.89,-span*.48],
        [r*.96,-span*.34],[r*.96,span*.34],[r*.89,span*.48],
        [r*.74,span*.53],[r*.51,span*.42],[r*.51,-span*.42]
      ],n));
      const {uv,position}=tyre.geometry.attributes;
      for(let j=0;j<uv.count;j++)uv.setXY(j,.5+position.getX(j)/(2*r),.5-position.getZ(j)/(2*r));
      if(!lite)for(const [u,v] of [[.592,.489],[.836,.509],[.882,.481]]){
        mesh(hub,new T.TorusGeometry(u*r,.0039,4,n),tread,0,0,span*v);
      }
      for(let j=0;j<n;j++){
        const a=j*pi*2/n;
        const cleat=group(hub,Math.sin(a)*r*.958,Math.cos(a)*r*.958,0);cleat.rotation.z=-a;
        for(const lane of both){
          const k=lite?box(cleat,tread,0,0,lane*span*.204,r*3.93/n,.073*r,.422*span)
            :mesh(cleat,treadGeo,tread,0,0,lane*span*.204);
          k.rotation.y=lane*.21;
        }
      }
      rotateZ(cyl(hub,iron,0,0,0,r*.539,span*.89,r*.539,n));
      rotateZ(cyl(hub,disc,0,0,span*.44,r*.483,.018,r*.483,n));
      if(!lite)mesh(hub,new T.TorusGeometry(r*.446,.006,5,n),steel,0,0,span*.487);
      mesh(hub,new T.TorusGeometry(r*.506,r*.034,6,n),silver,0,0,span*.438);
      rotateZ(cyl(hub,dark,0,0,span*.494,r*.302,.032,r*.302,16));
      rotateZ(cyl(hub,iron,0,0,span*.528,r*.197,.052,r*.224,16));
      rotateZ(cyl(hub,steel,0,0,span*.528+.028,r*.169,.008,r*.174,16));
      if(!lite)rotateZ(cyl(hub,silver,0,0,span*.528+.039,r*.087,.018,r*.089,6));
      for(let j=0;j<8;j++){
        const a=j*pi/4;
        bolt(hub,Math.sin(a)*r*.254,Math.cos(a)*r*.254,span*.552,1,.019);
        rotateZ(cyl(hub,axleShade,Math.sin(a)*r*.39,Math.cos(a)*r*.39,span*.474,.017,.007,.021,12));
      }
    }
  }
  box(lift,dark,-.147,.424,0,2.435,.436,.978,.064);
  mould(lift,amber,[[-1.368,.687],[-.541,.698],[-.362,.536],[-.284,.265],[.362,.265],[.391,.686],
    [.589,.849],[.941,.849],[1.04,.903],[.842,.946],[.52,.962],[.297,.858],[.199,.656],
    [-.231,.656],[-.332,1.007],[-1.289,1.007],[-1.449,.924],[-1.445,.75]],1.207,0,.028);
  box(lift,amber,-1.206,.924,0,.592,.449,1.264,.131);
  box(lift,iron,-1.171,1.138,0,.573,.092,1.172,.043);
  box(lift,dark,-1.491,.957,0,.058,.241,.834,.024);
  face(lift,serial,-1.51,.763,0,.27,.112).rotation.y=-half;
  for(let i=0;i<5;i++)box(lift,steel,-1.527,.873+i*.041,0,.021,.015,.782);
  box(lift,iron,-1.369,.543,0,.239,.237,1.035,.059);
  box(lift,dark,-1.49,.515,0,.12,.166,.341,.023);
  cyl(lift,silver,-1.534,.516,0,.028,.181,.028,10);
  box(lift,iron,-.612,1.037,0,.908,.15,1.14,.078);
  box(lift,steel,-.488,1.117,.02,.628,.047,.516,.015);
  box(lift,rubber,-.479,1.141,.02,.577,.027,.449,.011);
  box(lift,tread,.036,.643,0,.752,.126,.994,.034);
  for(const s of both){
    for(const x of [-.21,.224]){
      box(lift,iron,x,.414,.633*s,.041,.107,.116);
      bolt(lift,x,.414,.695*s,s,.014);
    }
    box(lift,rubber,.021,.354,.629*s,.628,.081,.163,lite?0:.014);
    box(lift,steel,.021,.459,.62*s,.632,.042,.137,lite?0:.006);
    for(let i=0;i<11;i++)box(lift,silver,i*.053-.245,.483,.62*s,.015,.011,.13);
    for(const [x,y] of [[.72,.863],[.619,.865],[-.628,.73],[-.388,.745]])bolt(lift,x,y,.611*s,s,.017);
    box(lift,dark,-1.472,.979,.489*s,.086,.179,.176,.03);
    box(lift,red,-1.519,1.014,.49*s,.036,.085,.159,.012);
    box(lift,signal,-1.519,.945,.49*s,.036,.041,.159);
    if(!lite)for(let k=-2;k<=2;k++)box(lift,rubber,-1.539,1.014,.49*s+.026*k,.003,.072,.003);
    const service=group(lift,-1.082,.878,s*.619);if(s<0)service.rotation.y=pi;
    box(service,iron,0,0,0,.539,.186,.063,lite?0:.017);
    box(service,axleShade,0,0,.033,.504,.157,.015);
    for(let i=0;i<8;i++)box(service,steel,-.207+i*.06,0,.041,.018,.122,.017).rotation.z=-.25;
    const plate=group(lift,-.574,.861,s*.607);if(s<0)plate.rotation.y=pi;
    box(plate,silver,0,0,0,.307,.141,.009);
    face(plate,serial,0,0,.008,.293,.123);
    if(!lite)for(const u of both)bolt(plate,u*.139,.011,.009,1,.006);
    for(const x of [-1.132,-.996])bolt(lift,x,1.056,.636*s,s,.016);
    box(lift,dark,-.978,1.159,.525*s,.187,.05,.18);
    box(lift,iron,.765,.951,.525*s,.156,.06,.154);
    for(const y of [1.223,2.184])bolt(lift,y>2?-.807:-.968,y,.586*s,s,.018);
    // Охранная крыша, стойки и зеркала.
    mould(lift,dark,[[-1.039,1.174],[-.853,2.258],[-.763,2.335],[.586,2.335],
      [.685,2.217],[.829,.967],[.732,.928],[.598,2.189],[.535,2.246],[-.691,2.246],
      [-.769,2.171],[-.911,1.168]],.096,s*.532,.009);
    box(lift,steel,-.09,2.326,s*.544,1.447,.019,.082);
    line(lift,iron,[.674,2.12,s*.53],[.664,2.064,s*.729],.018);
    box(lift,dark,.678,2.042,s*.758,.072,.191,.116,.02);
    box(lift,silver,.64,2.042,s*.758,.007,.156,.096);
    box(lift,dark,.691,2.239,s*.407,.147,.162,.213,.03);
    box(lift,white,.77,2.239,s*.407,.022,.111,.169,.01);
    if(!lite)for(let k=-2;k<=2;k++)box(lift,silver,.781,2.239,s*.407+k*.028,.005,.101,.005);
    tube(lift,silver,[[.715,1.16,.551*s],[.708,1.19,.617*s],[.693,1.591,.617*s],[.687,1.624,.558*s]],.016);
  }
  box(lift,dark,-.809,2.258,0,.128,.097,1.109);
  box(lift,dark,.597,2.258,0,.128,.097,1.109);
  for(let i=0;i<6;i++)box(lift,iron,-.109,2.284,(i-2.5)*.177,1.284,.054,.084);
  const glass=mat(0x9acfef,.24,.093,{transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false});
  const windscreen=group(lift,.683,1.586,0);windscreen.rotation.z=.111;
  for(const z of both)box(windscreen,rubber,0,.013,.492*z,.037,1.221,.023);
  for(const y of [-.621,.63])box(windscreen,dark,0,y,0,.036,.036,1);
  face(windscreen,glass,0,0,0,.986,1.251).rotation.y=half;
  line(windscreen,rubber,[.023,-.621,-.224],[.023,-.201,.114],.012);
  line(windscreen,dark,[.025,-.452,-.046],[.025,.092,.316],.014);
  box(lift,iron,-.732,2.315,0,.222,.042,.27);
  // Приборы, отлитые подлокотники и профилированная спинка.
  const seat=group(lift,-.423,1.173,.03);
  box(seat,rubber,0,-.023,0,.588,.063,.567,.015);
  const vinyl=surface(mat(0x464e5c,.035,.76),grip,.0017);
  vinyl.roughnessMap=null;
  box(seat,vinyl,0,.037,0,.573,.144,.579,.071);
  box(seat,rubber,-.303,.35,0,.133,.613,.604,.063).rotation.z=.15;
  box(seat,vinyl,-.244,.361,0,.12,.537,.433,.049).rotation.z=.15;
  // Поясничный валик и упругие боковые валики, повторяющие спинку.
  box(seat,vinyl,-.18,.213,0,.09,.196,.422,.044).rotation.z=.09;
  for(const s of both){
    box(seat,vinyl,-.201,.347,.236*s,.117,.464,.117,.056).rotation.z=.127;
    if(!lite){
      for(const y of [.179,.324,.472]){
        line(seat,iron,[-.174-.13*y,y,.144*s],[-.139-.125*y,y,.239*s],.003,6);
      }
      wrap(seat,dark,[[-.128,.17,.274*s,.004],[-.137,.256,.269*s,.004],[-.162,.45,.27*s,.004],
        [-.183,.544,.267*s,.004],[-.222,.574,.259*s,.004]], [0,0,1],6);
    }
  }
  for(const s of both){
    box(seat,iron,-.145,.144,.313*s,.058,.261,.067);
    box(seat,rubber,-.069,.279,.313*s,.305,.068,.084,.031);
    box(seat,red,-.045,.098,.278*s,.078,.051,.041);
    box(seat,iron,-.29,.064,.272*s,.065,.114,.056,lite?0:.013);
    bolt(seat,-.29,.063,.305*s,s,.022);
    if(!lite){
      tube(seat,steel,[[-.216,.143,.221*s],[-.216,.248,.217*s],[-.248,.537,.215*s]],.004);
      tube(seat,steel,[[-.194,.106,.219*s],[.159,.103,.219*s],[.214,.097,.18*s]],.004);
      for(let j=0;j<7;j++)box(seat,rubber,-.199+.054*j,.106,.229*s,.021,.003,.004);
    }
  }
  const dash=group(lift,.48,.69,.109);
  line(dash,dark,[0,0,0],[-.176,.716,0],.073);
  box(dash,iron,.046,.483,-.129,.264,.316,.617,.047);
  box(dash,led,-.097,.53,-.211,.022,.058,.168);
  for(let i=0;i<5;i++)box(dash,dark,-.11,.53,-.268+.026*i,.005,.028,.012);
  line(dash,iron,[.044,.074,-.19],[.044,.399,-.19],.041);
  for(let j=0;j<4;j++)box(dash,j===0?red:amber,-.097,.427,-.272+j*.069,.028,.041,.054);
  const wheel=group(dash,-.176,.716,0);wheel.rotation.z=.492;
  const hoop=mesh(wheel,new T.TorusGeometry(.181,.019,8,32),rubber);hoop.rotation.x=half;
  cyl(wheel,dark,0,0,0,.065,.057,.055,16);
  cyl(wheel,silver,0,.032,0,.038,.007,.039,16);
  for(let j=0;j<3;j++)line(wheel,iron,[0,0,0],[.177*Math.cos(j*2*pi/3),0,.177*Math.sin(j*2*pi/3)],.016);
  sphere(wheel,dark,.18,.036,0,.031);
  line(arm,steel,[0,0,0],[-.072,.553,0],.012);
  sphere(arm,rubber,-.072,.569,0,.038);
  for(const x of [-.025,.176]){
    const top=x<0?1.154:1.256;
    line(lift,steel,[x,.687,-.405],[x-.072,top-.016,-.405],.012);
    sphere(lift,rubber,x-.072,top,-.405,.038);
  }
  // Контакт носка с педалью задаётся общей осью поворота у пятки.
  const floorY=.706,pedalAngle=.45;
  const heel=.16-(.791+.021/Math.cos(pedalAngle)-floorY)/Math.tan(pedalAngle);
  const pedal=pivot(lift,heel,floorY,.195);
  mould(lift,rubber,[[heel-.024,.703],[heel+.063,.703],[heel+.063,.731],
    [heel,.706],[heel-.008,.729],[heel-.024,.729]],.139,.195,0);
  for(const s of both)rotateZ(cyl(lift,steel,heel-.003,.713,.195+s*.07,.008,.006,.008,8));
  const padX=(.16-heel)/Math.cos(pedalAngle);
  line(pedal,dark,[padX+.041,-.163,0],[padX,-.021,0],.017);
  box(pedal,tread,padX,-.021,0,.104,.042,.093);
  box(lift,iron,.257,.707,.195,.093,.057,.091);
  line(lift,dark,[.26,.678,.041],[.16,.791,.041],.02);
  box(lift,tread,.16,.791,.041,.104,.042,.093).rotation.z=pedalAngle;
  if(!lite)for(let i=-2;i<=2;i++){
    box(pedal,rubber,padX+i*.019,0,0,.007,.002,.081);
    box(lift,rubber,.16+i*.016,.814+i*.0077,.041,.008,.003,.081).rotation.z=pedalAngle;
  }
  for(const x of [-.025,.078,.176]){
    for(let i=0;i<4;i++)cyl(lift,rubber,x,.716+i*.016,-.405,.047-i*.009,.019,.052-i*.009,12);
  }
  if(!lite){
    const gauge=map(256,128,c=>{
      c.fillStyle='#12272f';c.fillRect(0,0,256,128);
      for(let i=0;i<14;i++){
        c.fillStyle=i<10?'#68e0c3':'#306568';
        c.fillRect(15+i*16,88,11,24);
      }
      c.fillStyle='#d5fff2';c.font='bold 54px monospace';c.fillText('07',12,65);
      c.fillStyle='#78b7b4';c.font='bold 20px monospace';c.fillText('ЭП',85,62);
      c.strokeStyle='#4cf7bc';c.lineWidth=5;c.strokeRect(165,27,51,31);
      c.fillStyle='#4cf7bc';c.fillRect(217,36,6,12);c.fillRect(171,34,27,17);
    });
    face(dash,mat(0xffffff,.07,.45,{map:gauge,emissive:0xffffff,emissiveMap:gauge,emissiveIntensity:.3}),
      -.11,.534,-.211,.176,.088).rotation.y=-half;
    for(const z of both)line(wheel,silver,[0,.02,z*.037],[.022,.021,z*.065],.003,6);
  }
  // Проблесковый фонарь. Световой поток постоянный, плавно поворачивается отражатель внутри.
  cyl(lift,dark,-.732,2.36,0,.111,.078,.122,20);
  cyl(lift,signal,-.732,2.468,0,.061,.126,.065,22);
  cyl(lift,amber,-.732,2.541,0,.081,.02,.094,22);
  cyl(lift,glass,-.732,2.466,0,.089,.147,.099,26);
  if(!lite)for(let i=0;i<4;i++)mesh(lift,new T.TorusGeometry(.098-i*.002,.0028,4,24),gold,-.732,2.41+i*.032,0).rotation.x=half;
  const rotor=group(lift,-.732,2.466,0);rotor.userData.dynamic=true;
  box(rotor,gold,0,0,-.07,.116,.127,.022);
  lamp(rotor,0,0,.079,0xff9a22,.386);
  animate(t=>{rotor.rotation.y=t*1.72;});
  // Подъёмная рама, парные гидроцилиндры, защитная решётка и трассы шлангов.
  for(const s of both){
    const z=s*.515;
    box(lift,dark,1.163,1.399,z,.169,2.522,.109);
    for(const x of [1.09,1.246])box(lift,iron,x,1.399,z,.039,2.522,.165);
    box(lift,steel,1.193,1.484,s*.39,.112,2.417,.085);
    line(lift,iron,[1.077,.281,.284*s],[1.077,1.979,.284*s],.081);
    line(ram,silver,[1.077,1.709,.284*s],[1.077,2.536,.284*s],.039);
    for(const h of [.339,1.907])cyl(lift,gold,1.077,h,.284*s,.089,.069,.089,12);
    line(lift,dark,[.578,.593,.452*s],[.897,.742,.452*s],.063);
    line(lift,silver,[.875,.739,.452*s],[1.113,.857,.452*s],.031);
    tube(lift,rubber,[[.652,.578,s*.303],[.797,.564,s*.253],[.926,.912,s*.203],
      [.915,2.252,s*.204],[.979,2.397,s*.201],[1.18,2.42,s*.2],[1.283,2.32,s*.203],
      [1.286,.661,s*.194],[1.148,.503,s*.194]],.024);
    rotateZ(cyl(lift,steel,1.12,2.328,s*.208,.082,.065,.082,14));
    line(lift,iron,[1.12,2.328,s*.204],[1.12,2.328,s*.525],.034);
    line(lift,silver,[1.077,.38,s*.284],[1.12,.38,s*.498],.036);
    if(!lite){
      for(const y of [.42,.59,1.768,1.852])cyl(lift,steel,1.077,y,s*.284,.086,.023,.086,16);
      for(const y of [1.054,1.214,1.38,1.62]){
        line(lift,silver,[.922,y,s*.204],[1.11,y,s*.284],.01);
        cyl(lift,gold,.925,y,s*.204,.036,.025,.036,10);
      }
      // Парные цепи огибают звёздочку и закреплены на каретке и раме.
      box(carriage,iron,1.272,.707,s*.346,.139,.118,.117);
      rotateZ(cyl(ram,steel,1.202,2.184,s*.347,.071,.068,.071,20));
      rotateZ(cyl(ram,iron,1.202,2.184,s*.429,.026,.188,.026,10));
      box(lift,iron,1.114,1.007,s*.395,.087,.163,.136);
      line(ram,iron,[1.077,2.183,s*.284],[1.2,2.184,s*.347],.045);
    }
    for(const y of [.222,.526,1.267,2.378,2.582])bolt(lift,1.171,y,s*.576,s,.023);
    box(lift,amber,1.163,1.712,s*.574,.095,.231,.011);
    for(let k=0;k<3;k++)box(lift,dark,1.163,1.67+k*.059,s*.583,.081,.019,.005).rotation.z=-.5;
    box(carriage,iron,1.368,.468,.298*s,.071,.438,.117);
    mould(carriage,iron,[[1.374,.007],[2.665,.007],[2.665,.028],[2.416,.065],[1.499,.065],
      [1.445,.142],[1.445,.721],[1.374,.721]],.148,.298*s,.005);
    shadow(lift,1.963,.009,.298*s,1.83,.263,.69);
  }
  box(ram,dark,1.193,2.591,0,.149,.124,1.11);
  for(const y of [.254,.67])box(lift,dark,1.193,y,0,.149,.124,1.11);
  for(const y of [.281,.613,1.197])box(carriage,iron,1.33,y,0,.085,.083,1.262);
  for(let i=0;i<9;i++)box(carriage,iron,1.33,.75,(i-4)*.151,.06,.913,.034);
  // В верхней обойме двукратный полиспаст. Звёздочка поднимается на половину
  // хода каретки. Длина контура и шаг звеньев постоянны даже при перемотке.
  let updateChain=()=>{};
  if(!lite){
    const R=.079,bottom=.706,fixed=1.056,crown=2.184;
    const length=2*crown-bottom-fixed+pi*R,count=39,pitch=length/count;
    const parts=[...both.map(s=>new T.BoxGeometry(.031,pitch*.992,.012).translate(0,0,s*.026)),
      new T.CylinderGeometry(.015,.015,.072,8).rotateX(half).translate(0,pitch/2,0)];
    const links=new T.InstancedMesh(T.mergeGeometries(parts),steel,count*2);
    for(const g of parts)g.dispose();
    links.castShadow=true;links.receiveShadow=true;links.userData.dynamic=true;links.frustumCulled=false;
    lift.add(links);
    const matrix=new T.Matrix4();let last=-1;
    updateChain=h=>{
      if(h===last)return;last=h;
      const apex=crown+h*.5,straight=apex-bottom-h;
      for(let j=0;j<count;j++){
        const d=(j+.5)*pitch-straight,a=Math.min(pi,Math.max(0,d/R));
        const x=1.202+R*Math.cos(a);
        const y=apex+(d<0?d:d>pi*R?pi*R-d:R*Math.sin(a));
        matrix.makeRotationZ(a);
        links.setMatrixAt(j,matrix.setPosition(x,y,.347));
        links.setMatrixAt(j+count,matrix.setPosition(x,y,-.347));
      }
      links.instanceMatrix.needsUpdate=true;
    };
  }
  // Неподвижная зона осмотра и отделённая погрузочная площадка имеют разные
  // маршруты. В показе проезд закрыт для пешеходов, разметка перехода скрыта.
  const pad=pivot(F),cargo=pivot(F),driver=pivot(lift),head=pivot(driver,-.459,1.942,.03);
  const dockH=.007,yaw=.851,scale=.7,cos=Math.cos(yaw),sin=Math.sin(yaw);
  const startX=-3.56,startZ=1.72,entry=1.064,run=1.584,exit=1.066;
  const centre=2.129,under=.19,contact=under-.07,raised=.235;
  const at=d=>[startX+cos*d,startZ-sin*d];
  const setPath=(o,d,y)=>{
    o.position.set(startX+cos*d,y,startZ-sin*d);o.rotation.y=yaw;
  };
  const landing=d=>at(d+centre*scale);
  const [ax,az]=landing(entry),[bx,bz]=landing(entry+run);
  const plateWidth=5.414,plateDepth=6.268;
  const strip=map(lite?512:1024,lite?576:1152,(c,w,h)=>{
    c.save();c.scale(w/plateWidth,h/plateDepth);
    const floor=c.createLinearGradient(0,.1,5,5);
    floor.addColorStop(0,'#2d3747');floor.addColorStop(.51,'#4e5968');floor.addColorStop(1,'#384657');
    c.fillStyle=floor;c.fillRect(0,0,plateWidth,plateDepth);
    c.strokeStyle='#dca440';c.lineWidth=.024;
    c.strokeRect(.24,.718,4.76,5.25);
    for(let i=0;i<5;i++){
      c.fillStyle='#19283765';c.fillRect(1.13*i,0,.009,plateDepth);
      c.fillRect(0,i*1.27,plateWidth,.009);
    }
    for(const [x,z,id,color] of [[ax,az,'А','#e8bf66'],[bx,bz,'Б','#73eed9']]){
      c.save();c.translate(x+4.934,z+3.134);c.rotate(-yaw);
      c.strokeStyle=color;c.lineWidth=.031;c.fillStyle=color;
      for(const q of both)for(const r of both){
        c.beginPath();c.moveTo(q*.246,r*.54);c.lineTo(q*.54,r*.54);c.lineTo(q*.54,r*.246);c.stroke();
      }
      c.font='bold 0.29px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.save();c.translate(0,.796);c.scale(.001,.001);c.font='bold 286px Arial';c.fillText(id,0,0);c.restore();
      c.restore();
    }
    c.translate(startX+4.934,startZ+3.134);c.rotate(-yaw);
    for(const q of both)for(let k=0;k<8;k++){
      c.fillStyle='#0910240a';c.fillRect(-.76,q*.432+k*.014-.045,2.77,.013);
    }
    c.restore();speckle(c,w,h,lite?4900:23400,.161);
  });
  const matting=mat(0xffffff,.14,.65,{map:strip});
  box(pad,matting,-2.227,dockH/2,0,plateWidth,dockH,plateDepth);
  // Низкие передние борта оставляют видимым зазор между вилами и настилом.
  function guard(x,z,endX,endZ,n,height){
    const dx=endX-x,dz=endZ-z;
    for(let k=0;k<n;k++){
      const X=x+dx*k/n,Z=z+dz*k/n;
      box(pad,iron,X,.029,Z,.152,.058,.152);
      box(pad,safety,X,height*.5,Z,.086,height,.086);
      box(pad,white,X,height-.101,Z,.088,.051,.088);
      box(pad,dark,X,height+.012,Z,.095,.033,.095);
    }
    for(const y of [height*.41,height-.028])line(pad,amber,[x,y,z],[endX,y,endZ],.028,9);
  }
  guard(-4.855,-2.423,-4.855,3.012,5,.65);
  guard(-4.855,3.012,.393,3.012,5,.65);
  guard(.393,3.012,.393,-2.423,5,.65);
  guard(.393,-2.423,-4.855,-2.423,5,.65);
  // Лоток с продольными пазами: доски расположены вдоль движения вил.
  // Настил снизу на y=.19. Рабочие поверхности вил y=.07, люфт при входе 4,8 см.
  const runner=.546;
  for(const z of [-runner,0,runner]){
    box(cargo,wood,0,.016,z,1.252,.032,.141);
    for(const x of [-.542,0,.542])box(cargo,wood,x,.111,z,.164,.158,.138);
  }
  for(let k=-3;k<=3;k++){
    box(cargo,wood,.18*k,under+.022,0,.17,.044,1.239);
    if(!lite)for(const z of both)cyl(cargo,steel,.18*k,.235,z*.548,.012,.002,.013,7);
  }
  const load=group(cargo,0,.234,0);
  // Один устойчивый блок, без выступания за края и без рыхлой верхней тары.
  const band=surface(mat(0x1c554f,.1,.56),paint,.0002);
  const crate=surface(mat(winter?0x96653a:0xc29864,.03,.69),timber,.001);
  box(load,crate,0,.438,0,1.097,.876,1.097);
  for(const s of both){
    for(const h of [.075,.807]){
      box(load,wood,0,h,s*.56,1.16,.104,.033);
      box(load,wood,s*.56,h,0,.033,.104,1.097);
    }
    for(const u of both){
      box(load,wood,s*.511,.438,u*.561,.094,.622,.03);
      if(!lite)for(const y of [.074,.808])bolt(load,s*.512,y,u*.58,u,.014);
    }
    box(load,band,s*.352,.438,0,.047,.892,1.171);
    box(load,band,0,.438,s*.362,1.175,.897,.043);
    const stamp=group(load,0,.439,.551*s);if(s<0)stamp.rotation.y=pi;
    face(stamp,sticker,0,0,0,.533,.299);
  }
  const relief=mat(0xffffff,.14,.54,{map:map(256,256,(c,w,h)=>{
    c.fillStyle=winter?'#195068':'#e9ebdc';c.fillRect(0,0,w,h);
    c.strokeStyle=winter?'#ffda82':'#263440';c.lineWidth=7;c.strokeRect(8,8,240,240);
    c.translate(128,128);c.lineCap='round';
    if(winter){
      for(let i=0;i<6;i++){
        c.rotate(pi/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,91);
        for(const z of both){c.moveTo(0,54);c.lineTo(z*26,76);}
        c.stroke();
      }
    }else{
      c.beginPath();
      for(const x of [-34,34]){
        c.moveTo(x,56);c.lineTo(x,-68);
        for(const s of both){c.moveTo(x,-68);c.lineTo(x+s*24,-42);}
      }
      c.moveTo(-74,72);c.lineTo(74,72);c.stroke();
    }
    speckle(c,w,h,3300,.21);
  })});
  face(load,relief,.551,.438,0,.477,.477).rotation.y=half;
  face(load,relief,0,.879,0,.43,.43).rotation.x=-half;
  cargo.scale.setScalar(scale);
  const shade=pivot(F);
  shadow(shade,0,.001,0,1.39,1.39,.8);
  const platform=group(pad,0,0,-2.914);
  box(platform,navy,-.59,1.566,.013,1.15,.373,.046);
  label(platform,'СЕКТОР 03',-.59,1.566,.038,.988,.214,'#f8eaca','#253449');
  for(const x of [-1.132,-.047])for(const y of [1.435,1.697])bolt(platform,x,y,.044);
  // В кабине один пристёгнутый водитель. За передним ограждением людей нет.
  // Профиль детали задаётся рядами поперечных сечений. Одна оболочка и одна
  // развёртка на деталь. На сгибах вместо шарниров видны складки ткани.
  function loft(p,m,rows,n,point){
    const stride=n+1,v=[],uv=[],ix=[];
    for(let i=0;i<rows.length;i++){
      const row=rows[i];
      for(let j=0;j<=n;j++){
        const a=pi*(2*j/n-1),k=i*stride+j;
        v.push(...point(row,Math.cos(a),Math.sin(a),a,i));
        uv.push(j/n,row.v);
        if(i&&j)ix.push(k-stride-1,k-1,k-stride,k-1,k,k-stride);
      }
    }
    const g=new T.BufferGeometry();
    g.setIndex(ix);
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3));
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));
    g.computeVertexNormals();
    const normals=g.attributes.normal,nn=new T.Vector3(),sum=new T.Vector3();
    for(let i=0;i<rows.length;i++){
      const k=i*stride;
      nn.fromBufferAttribute(normals,k).add(sum.fromBufferAttribute(normals,k+n)).normalize();
      for(const j of [k,k+n])normals.setXYZ(j,nn.x,nn.y,nn.z);
    }
    return mesh(p,g,m);
  }
  function tailor(p,m,rings,n=lite?10:18,v0=0,v1=1){
    const lo=rings[0][0],height=rings[rings.length-1][0]-lo;
    return loft(p,m,rings.map(r=>({r,v:v0+(v1-v0)*(r[0]-lo)/height})),n,({r},c,s,a,i)=>{
      const [y,rx,rz,x=0,z=0,gather=0,bias=0,notch=0]=r;
      const drape=gather*(.71*Math.sin(3*a+.87*i)+.63*Math.cos(5*a-.62*i));
      return [x+c*(rx+drape),y+bias*s-notch*Math.max(0,c),z+s*(rz+drape)];
    });
  }
  // Непрерывная изогнутая полоса, в том числе для плоского тканого ремня.
  function wrap(p,m,points,ref=[1,0,0],n=lite?6:9){
    const pts=points.map(a=>new T.Vector3(...a));
    const rows=pts.map((o,i)=>{
      const d=new T.Vector3().subVectors(pts[Math.min(pts.length-1,i+1)],pts[Math.max(0,i-1)]).normalize();
      const a=new T.Vector3(...ref);
      a.addScaledVector(d,-a.dot(d)).normalize();
      const b=new T.Vector3().crossVectors(a,d);
      return {o,a:a.multiplyScalar(points[i][3]),b:b.multiplyScalar(points[i][4]??points[i][3]),v:i/(pts.length-1)};
    });
    return loft(p,m,rows,n,({o,a,b},c,s)=>[o.x+c*a.x+s*b.x,o.y+c*a.y+s*b.y,o.z+c*a.z+s*b.z]);
  }
  function oval(p,m,x,y,z,rx,ry,rz){
    const g=new T.SphereGeometry(1,lite?8:12,lite?5:7);
    const o=mesh(p,g,m,x,y,z);o.scale.set(rx,ry,rz);return o;
  }
  const canvas=map(lite?128:384,lite?128:384,(c,w,h)=>{
    c.fillStyle='#dedede';c.fillRect(0,0,w,h);
    c.fillStyle='#0000000e';
    for(let i=0;i<w;i+=3)c.fillRect(i,0,1,h);
    for(let i=0;i<h;i+=2)c.fillRect(0,i,w,1);
    speckle(c,w,h,lite?3700:37000,.189);
  });
  const shell=surface(mat(winter?0x36557a:0x364966,.02,.84),canvas,.0013);
  const cloth=surface(mat(0x293950,.02,.82),canvas,.0009);
  const hide=surface(mat(0x313236,.07,.63),canvas,.00075);
  const neckMat=mat(0xc98966,0,.86,{vertexColors:true,envMapIntensity:.68});
  const jacket=surface(mat(0xffffff,.07,.77),map(lite?384:1024,lite?192:512,(c,w,h)=>{
    c.save();c.scale(w/1024,h/512);
    c.fillStyle=winter?'#f79516':'#f8ba20';c.fillRect(0,0,1024,512);
    // Жилет с вертикальными лентами по обоим плечам и втачными боковинами.
    function stripe(x,y,w,h){
      const g=c.createLinearGradient(x,y,x+w,y+h);
      for(const [u,col] of [[0,'#a5b1b8'],[.49,'#dfede9'],[1,'#aab2b8']])g.addColorStop(u,col);
      c.fillStyle='#6b6049';c.fillRect(x-2,y-2,w+4,h+4);
      c.fillStyle=g;c.fillRect(x,y,w,h);
      c.setLineDash([4,3]);c.strokeStyle='#65787c';c.lineWidth=1.3;
      c.strokeRect(x+4,y+4,w-8,h-8);c.setLineDash([]);
    }
    for(const x of [70,391,584,906])stripe(x,0,48,325);
    for(const x of [234,732]){
      c.fillStyle='#1b2b3e';c.fillRect(x,0,58,512);
      c.fillStyle='#536071';c.fillRect(x+2,0,3,512);
    }
    for(const y of [291,369])stripe(0,y,1024,41);
    c.fillStyle='#24344c';c.fillRect(0,461,1024,51);
    // Тканевые карманы с клапанами и молнией.
    for(const x of [340,573]){
      c.fillStyle='#8c500b';c.fillRect(x,151,107,113);
      c.fillStyle=winter?'#d66914':'#ddb132';c.fillRect(x+2,153,103,107);
      c.fillStyle='#5636144f';c.fillRect(x+3,182,104,8);
      c.fillStyle=winter?'#253850':'#9b731d';c.fillRect(x-3,148,113,36);
      c.strokeStyle='#ffdc92';c.strokeRect(x,151,106,29);
      c.fillStyle='#e5c691';c.fillRect(x+48,169,9,8);
      c.fillStyle='#442a1980';c.fillRect(x+7,189,2,64);c.fillRect(x+96,189,2,64);
      c.fillStyle='#ffdea7bd';c.fillRect(x+9,189,1,64);c.fillRect(x+94,189,1,64);
    }
    c.fillStyle='#203041';c.fillRect(502,0,20,512);
    c.fillStyle='#adbac3';
    for(let y=4;y<512;y+=8){c.fillRect(507,y,6,3);c.fillRect(511,y+4,6,3);}
    for(let x=0;x<1024;x+=3){c.fillStyle='#35312b0c';c.fillRect(x,0,1,512);}
    for(let y=0;y<512;y+=2){c.fillStyle='#fffffc19';c.fillRect(0,y,1024,1);}
    c.restore();speckle(c,w,h,lite?7600:47600,.21);
  }),.0007);
  // На ткани строчка, шеврон и канты находятся в общей развёртке. Так лента
  // замыкается и на малополигональной версии, не проваливаясь в складки.
  function workwear(sleeve=false){
    return surface(mat(0xffffff,.018,.86),map(lite?256:512,lite?256:512,(c,w,h)=>{
      c.save();c.scale(w/512,h/512);
      c.fillStyle=winter?(sleeve==='leg'?'#273951':'#245270'):'#3c5066';c.fillRect(0,0,512,512);
      for(const x of [68,324]){
        c.fillStyle='#182a4470';c.fillRect(x-11,0,112,512);
        c.strokeStyle='#263a54';c.lineWidth=4;
        c.strokeRect(x-9,-6,109,527);
        c.setLineDash([4,3]);c.strokeStyle='#b9ccdc85';c.lineWidth=1.35;
        c.strokeRect(x-5,-6,101,527);c.setLineDash([]);
      }
      const stripe=sleeve===true?232:358;
      c.fillStyle='#1b2c47';c.fillRect(0,stripe-3,512,49);
      c.fillStyle='#c8d6d8';c.fillRect(0,stripe,512,43);
      for(const y of [stripe+4,stripe+38]){
        c.setLineDash([4,3]);c.strokeStyle='#32476199';c.lineWidth=1.5;
        c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke();
      }
      c.setLineDash([]);
      if(sleeve===true)for(const x of [128,384]){
        c.save();c.translate(x,128);c.scale(x===384?-1:1,1);
        c.fillStyle='#152338';c.strokeStyle='#c38b39';c.lineWidth=3;
        c.beginPath();c.moveTo(-44,-36);c.lineTo(44,-36);c.lineTo(44,14);
        c.quadraticCurveTo(44,32,0,47);c.quadraticCurveTo(-44,32,-44,14);c.closePath();
        c.fill();c.stroke();
        c.strokeStyle='#ffd587';c.setLineDash([3,3]);c.lineWidth=1.7;c.stroke();c.setLineDash([]);
        c.strokeStyle='#e3edf6';c.lineWidth=4;c.beginPath();c.moveTo(-23,3);
        c.lineTo(-23,-7);c.lineTo(-14,-7);c.lineTo(-14,-21);c.lineTo(4,-21);c.lineTo(11,-7);
        c.lineTo(11,3);c.closePath();c.moveTo(16,-22);c.lineTo(16,6);c.lineTo(32,6);c.stroke();
        c.fillStyle='#fee5a5';for(const j of [-15,6]){c.beginPath();c.arc(j,7,5,0,pi*2);c.fill();}
        c.fillStyle='#adbacb';c.fillRect(-18,20,37,2);
        c.restore();
      }
      // Тональная простёжка поперёк внешних панелей. Шов темнее впадины,
      // светлая нитка прерывается по контуру, на сгибе остаётся эластичная вставка.
      if(winter&&sleeve!=='leg'){
        for(const y of sleeve?[57,197,313,387]:[93,181,245]){
          const edge=c.createLinearGradient(0,y-18,0,y+29);
          for(const [u,col] of [[0,'#00000000'],[.29,'#05132435'],[.38,'#06101a79'],[.45,'#bfd6ee36'],[1,'#ffffff00']])edge.addColorStop(u,col);
          c.fillStyle=edge;c.fillRect(0,y-18,512,47);
          c.fillStyle='#e3f0ff88';
          for(let x=0;x<512;x+=7)c.fillRect(x,y+1,4,1.4);
        }
        for(const x of [49,305]){
          const sy=sleeve?37:80,sh=sleeve?284:177;
          c.fillStyle='#06132aab';c.fillRect(x,sy,8,sh);
          c.fillStyle='#e39f59';c.fillRect(x+3,sy,3,sh);
        }
      }
      // Складки расходятся от изнанки локтя или колена.
      for(let i=0;i<34;i++){
        c.save();
        const length=49+random()*183,y=sleeve===true?320+random()*189:random()*156;
        c.translate(random()*546-19,y);c.rotate((random()-.5)*.81);
        const fold=c.createLinearGradient(0,-11,0,14);
        for(const [u,a] of [[0,'#00000000'],[.36,'#0e162230'],[.49,'#0d162139'],[.64,'#acb8cd30'],[1,'#ffffff00']])fold.addColorStop(u,a);
        c.fillStyle=fold;c.beginPath();c.moveTo(-length*.5,0);
        c.quadraticCurveTo(0,-24,length*.5,2);c.quadraticCurveTo(0,26,-length*.5,0);c.fill();
        c.restore();
      }
      c.fillStyle='#ffffff0a';
      for(let i=0;i<512;i+=3){c.fillRect(0,i,512,1);c.fillRect(i,0,1,512);}
      c.restore();speckle(c,w,h,lite?4200:32000,.196);
    }),.00084);
  }
  const coat=workwear(true),trousers=workwear('leg'),liner=winter?workwear():trousers;
  const body=pivot(driver,-.472,1.376,.03);
  for(const fabric of [coat,trousers,jacket,liner,cloth])fabric.roughnessMap=null;
  tailor(driver,cloth,[
    [1.245,.108,.152,-.444,.032],[1.271,.155,.184,-.448,.032],
    [1.308,.179,.213,-.452,.032],[1.364,.177,.218,-.451,.032],
    [1.424,.153,.207,-.458,.032],[1.458,.129,.167,-.449,.032]
  ]);
  tailor(body,jacket,[
    [.024,.115,.137,.025],[.034,.149,.174,.025,0,.005],
    [.061,.157,.18,.025,0,.008,.003],[.088,.141,.174,.023,0,.011,-.005],
    [.114,.152,.181,.019,0,.011,-.004],[.135,.142,.171,.02,0,.006,.003],
    [.208,.15,.184,.023,0,.007],[.262,.157,.199,.025,0,.007],
    [.323,.169,.203,.029,0,.008],[.387,.154,.21,.029,0,.007,.004],
    [.428,.141,.205,.026,0,.007,.004,.016],[.455,.118,.177,.027,0,.004,0,.023],
    [.481,.095,.134,.029,0,0,0,.037],[.486,.079,.087,.029,0,0,0,.039]
  ],lite?18:32);
  // Закрученную кромку разворачиваем по длине ткани, иначе жаккард
  // растягивается на верхней стороне сгиба. Профиль замкнут на изнанке.
  function edgeFabric(wool){
    const w=lite?384:768,h=lite?104:208;
    const tex=map(w,h,(c,w,h)=>{
      c.save();c.scale(w/768,h/208);
      const grad=c.createLinearGradient(0,0,0,208);
      for(const [u,col] of [[0,'#0c1220'],[.2,'#192e42'],[.45,'#345272'],
        [.58,'#283f59'],[.77,'#203c55'],[1,'#0f2030']])grad.addColorStop(u,col);
      c.fillStyle=grad;c.fillRect(0,0,768,208);
      if(wool){
        // Жаккард: снежинки и дорожка из светлых петель.
        for(let x=0;x<768;x+=6){
          c.fillStyle='#06132058';c.fillRect(x-1,0,2,208);
          for(let y=0;y<208;y+=6){
            const dx=Math.abs((x/6)%16-8),dy=Math.round(Math.abs(y-108)/6);
            const snow=(dx===dy&&dx<=3)||(dx===0&&dy<=4)||(dy===0&&dx<=4)||(dx+dy===1);
            const stitch=snow||y===72||y===144||dx===8&&dy<=1;
            c.strokeStyle=stitch?'#c5d4dded':'#e5e9f83d';
            c.lineWidth=stitch?2.45:1.55;
            c.beginPath();c.moveTo(x+.7,y);c.quadraticCurveTo(x+.6,y+3,x+3,y+5);
            c.quadraticCurveTo(x+5,y+4,x+5.4,y);c.stroke();
          }
        }
      }else{
        for(let x=0;x<768;x+=4){
          c.fillStyle='#a1bed12d';c.fillRect(x,0,2,208);
          c.fillStyle='#07111d40';c.fillRect(x+2,0,1,208);
        }
        for(const y of [83,147]){
          c.fillStyle='#152337';c.fillRect(0,y-1,768,6);
          c.fillStyle='#91a5bad9';
          for(let x=0;x<768;x+=10)c.fillRect(x,y,7,2.4);
        }
      }
      c.restore();speckle(c,w,h,lite?5100:19400,.165);
    });
    const m=surface(mat(0xffffff,.013,.88),tex,wool?.00062:.00038);
    m.roughnessMap=null;
    return m;
  }
  function rolledHem(fabric,rings){
    const rows=rings.map((row,i)=>({row,v:i/(rings.length-1)}));
    loft(body,fabric,rows,lite?24:48,({row,v},c,s,a)=>{
      const [rx,rz,y,drop,x]=row;
      const front=(c+Math.sqrt(c*c+.015))*.5;
      const pleat=.0016*Math.sin(6*a+2*v)+.0023*Math.cos(3*a+v);
      return [x+c*(rx+pleat),y-front*drop+.6*pleat+.0024*s, s*(rz+pleat)];
    });
  }
  const lining=mat(0x161e2d,.01,.95);
  if(winter){
    rolledHem(edgeFabric(true),[
      [.135,.154,.461,.052,.022],[.139,.145,.49,.048,.024],
      [.134,.139,.504,.047,.022],[.13,.132,.516,.046,.021],
      [.124,.126,.528,.047,.018],[.117,.12,.537,.052,.016],
      [.108,.111,.544,.056,.014],[.098,.101,.549,.06,.012],
      [.084,.088,.549,.064,.013],[.073,.078,.544,.063,.014],
      [.068,.073,.532,.061,.014],[.063,.068,.51,.051,.014]
    ]);
    rolledHem(cloth,[
      [.147,.165,.434,.046,.021],[.157,.171,.448,.04,.019],
      [.162,.176,.463,.042,.016],[.16,.175,.479,.047,.012],
      [.151,.163,.499,.055,.013],[.143,.151,.507,.056,.014],
      [.135,.142,.508,.055,.016],[.124,.133,.499,.055,.02]
    ]);
  }else{
    rolledHem(edgeFabric(false),[
      [.115,.136,.447,.025,.028],[.122,.134,.465,.032,.028],
      [.113,.119,.483,.04,.027],[.12,.122,.494,.043,.028],
      [.117,.124,.504,.045,.026],[.112,.119,.512,.046,.024],
      [.101,.109,.519,.047,.023],[.089,.095,.522,.047,.022],
      [.079,.085,.52,.046,.021],[.071,.079,.511,.044,.02],
      [.069,.074,.496,.04,.019]
    ]);
  }
  // Непрерывная подкладка закрывает просвет за шеей при наклоне и повороте.
  tailor(body,lining,[
    [.502,.092,.098,.025,0,0,0,.043],[.499,.065,.074,.021,0,0,0,.042],
    [.483,.055,.061,.018,0,0,0,.041],[.467,.033,.036,.015,0,0,0,.036],
    [.455,.004,.004,.014,0,0,0,.024]
  ],lite?14:28);
  if(!lite){
    const tab=group(body,.196,.394,.004);tab.rotation.z=.24;
    box(tab,steel,0,0,0,.012,.026,.015);
    box(tab,rubber,.006,-.021,0,.009,.037,.015);
    box(tab,amber,.012,-.037,0,.003,.007,.015);
  }
  // Шея деформируется между двумя опорами. Нижние кольца зафиксированы у
  // ключиц, верхние входят под кость черепа и повторяют поворот головы.
  // Вершины не привязаны к экрану, совпадение сохраняется при осмотре сзади.
  function makeNeck(){
    const aCount=lite?24:44,yCount=lite?10:21,stride=aCount+1;
    const rows=Array.from({length:yCount+1},(_,i)=>({v:i/yCount}));
    const form=loft(body,neckMat,rows,aCount,({v},c,s)=>[.013+c*.06,.426+.196*v,.064*s]);
    form.userData.dynamic=true;
    const g=form.geometry,{position,normal,uv}=g.attributes;
    const tone=new T.BufferAttribute(new Float32Array(position.count*3),3);
    g.setAttribute('color',tone);
    const rest=new Float32Array(position.count*5);
    const bell=x=>Math.exp(-x*x);
    for(let i=0;i<=yCount;i++){
      const v=i/yCount,h=.426+.196*v;
      for(let j=0;j<=aCount;j++){
        const k=i*stride+j,a=pi*(2*j/aCount-1),c=Math.cos(a),s=Math.sin(a);
        const front=Math.max(0,c),back=Math.max(0,-c),side=Math.abs(s);
        const base=bell((h-.429)/.051),nape=bell((h-.569)/.048);
        // Плавные тяжи от грудины к сосцевидным отросткам и впадины над ключицами.
        const track=.34+1.54*ease(h,.43,.603);
        const ridge=bell((Math.abs(a)-track)/.298)*bell((h-.519)/.081);
        const hollow=bell((Math.abs(a)-track-.41)/.285)*bell((h-.51)/.058);
        const throat=bell((h-.498)/.016)*bell(a/.294);
        const tension=.0064*ridge-.0035*hollow+.0047*throat;
        const shoulder=.022*base+.002*nape;
        const radiusX=.0525+shoulder+.004*back+.004*front*bell((h-.538)/.032);
        const radiusZ=.056+shoulder+.002*side;
        const fold=bell((h-.485-.009*side)/.004)+.58*bell((h-.501-.007*side)/.004);
        const inset=.00115*fold*front;
        const lift=.0065*bell((h-.488)/.025)*bell(a/.246);
        const offset=.012-.005*nape+.005*ease(h,.578,.622);
        rest[5*k]=offset+c*(radiusX+tension-inset);
        rest[5*k+1]=h;
        rest[5*k+2]=s*(radiusZ+tension-inset);
        rest[5*k+3]=lift;
        rest[5*k+4]=ridge;
        // Свет отсекается подбородком и отворотом куртки. У скул
        // оставляем полутон, у кромки ворота — мягкую контактную тень.
        const jaw=.565-.048*front+.024*back;
        const rim=(winter?.538:.504)-.047*front;
        const ao=1-.48*bell((h-jaw)/.029)-.45*bell((h-rim+.007)/.02);
        const light=ao*(.691-.109*hollow-.054*fold*front+.057*ridge+.06*back);
        tone.setXYZ(k,light,light*.969,light*.952);
        // Участок кожи под подбородком на том же снимке, что и лицо.
        // Кромка развёртки остаётся под волосами на затылке.
        const x=630-232*Math.asin(s)/half;
        const dy=1245-(103+8*side-33*back)*ease(h,.456,.601);
        uv.setXY(k,x/1254,1-dy/1254);
      }
    }
    const turn=new T.Quaternion(),rowQ=new T.Quaternion(),axis=new T.Vector3();
    const localHead=new T.Vector3(),point=new T.Vector3(),dy=new T.Vector3(),da=new T.Vector3();
    const weights=rows.map(({v})=>ease(v,.104,.887));
    // Один буфер на все положения. Угол и прогиб зависят лишь от времени,
    // поэтому покадровая перемотка не вносит накопленной ошибки.
    return (t,look)=>{
      turn.copy(body.quaternion).invert();
      localHead.subVectors(head.position,body.position).applyQuaternion(turn);
      turn.multiply(head.quaternion);
      const swallow=bell((t-7.81)/.155)-.26*bell((t-8.08)/.19);
      const strain=.0011*look;
      const p=position.array;
      for(let i=0;i<=yCount;i++){
        rowQ.identity().slerp(turn,weights[i]);
        for(let j=0;j<=aCount;j++){
          const k=i*stride+j,b=5*k;
          const bump=swallow*rest[b+3];
          point.set(rest[b]+bump*.19,rest[b+1]+bump,rest[b+2]-strain*rest[b+4]);
          point.sub(localHead).applyQuaternion(rowQ).add(localHead);
          position.setXYZ(k,point.x,point.y,point.z);
        }
      }
      // Нормали по двум касательным. Крайние вершины имеют одну нормаль
      // с противоположными краями шва, без световой полосы на затылке.
      for(let i=0;i<=yCount;i++){
        for(let j=0;j<=aCount;j++){
          const k=i*stride+j;
          const l=3*(j?k-1:k+aCount-1),r=3*(j<aCount?k+1:k-aCount+1);
          const lo=3*(i?k-stride:k),hi=3*(i<yCount?k+stride:k);
          da.set(p[r]-p[l],p[r+1]-p[l+1],p[r+2]-p[l+2]);
          dy.set(p[hi]-p[lo],p[hi+1]-p[lo+1],p[hi+2]-p[lo+2]);
          axis.crossVectors(dy,da).normalize();
          normal.setXYZ(k,axis.x,axis.y,axis.z);
        }
      }
      position.needsUpdate=normal.needsUpdate=true;
    };
  }
  const flexNeck=makeNeck();
  // Запястья привязаны к органам управления. Изменение позы тянет за собой
  // локоть и плечо, сохраняя хват. Секции рукавов нормированы по длине.
  const steering=group(driver,.304,1.406,.109);steering.rotation.z=.492;
  const fingers=pivot(steering);
  const glove=pivot(driver,.078,.687,-.405),leverHand=group(glove,-.072,.569,0);
  const reach=new T.Vector3(),up=new T.Vector3(0,1,0),joint=new T.Vector3(),wrist=new T.Vector3();
  function align(o,from,to){
    reach.subVectors(to,from);o.position.copy(from);
    o.scale.y=reach.length();
    o.quaternion.setFromUnitVectors(up,reach.normalize());
  }
  const gloveBack=surface(mat(winter?0xe69639:0xe6d6ad,.017,.74),canvas,.00091);
  const arms=[];
  for(const s of both){
    const upper=pivot(driver),lower=pivot(driver);
    tailor(upper,coat,[
      [-.145,.023,.024],[-.108,.048,.045],[-.041,.067,.067,0,0,.005],
      [.03,.069,.069,.002,0,.011,-.013],[.1,.063,.065,.005,0,.007,.018],
      [.181,.071,.072,0,0,.007,.009],[.228,.069,.071,0,0,.008,-.009],
      [.348,.082,.084,.003,0,.008,-.024],[.409,.08,.08,.002,0,.006,.003],
      [.512,.085,.084,0,0,.004],[.67,.092,.092,.003,0,.005],
      [.71,.086,.088,.004,0,.005],[.757,.099,.098,.005,0,.005,.009],
      [.89,.104,.101,.006,0,.004],[1,.103,.098,0,0,.003],
      [1.065,.096,.091],[1.128,.09,.076],[1.194,.063,.056],[1.242,0,0]
    ],lite?9:16);
    tailor(lower,liner,[
      [.049,.043,.043],[.137,.047,.046],[.168,.056,.053,0,0,.004,.01],
      [.24,.054,.051,0,0,.006,-.007],[.288,.057,.055,0,0,.005,.006],
      [.39,.069,.068,-.002,0,.006,.014],[.505,.072,.07,0,0,.004],
      [.544,.065,.064,0,0,.004],[.611,.072,.071,.002,0,.004,-.009],
      [.728,.074,.073,0,0,.008,-.021],[.779,.07,.067,0,0,.007,.003],
      [.84,.073,.072,.002,0,.007,.013],[.89,.067,.068,.001,0,.006,-.016],
      [.97,.073,.074,0,0,.005],[1.038,.068,.067],[1.119,.046,.048],[1.149,.004,.004]
    ],lite?9:16,.39,1);
    tailor(lower,hide,[[-.072,.036,.035],[-.018,.046,.044],[.108,.048,.047],[.141,.053,.051],[.159,.05,.05]],lite?8:14);
    if(!lite){
      tailor(lower,gloveBack,[[.095,.049,.048],[.128,.051,.05]]);
      tailor(lower,rubber,[[.002,.046,.045],[.011,.048,.047],[.061,.049,.048],[.073,.047,.046]]);
    }
    // Две кости разной длины. Плоскость сгиба определяется наружным отводом
    // локтя, хват — матрицей органа управления. Не требуется решатель физики.
    const elbow=new T.Vector3(),axis=new T.Vector3(),out=new T.Vector3();
    const armLength=s>0?.379:.346,forearm=s>0?.338:.32;
    arms.push((twist,lever)=>{
      joint.set(.049+.023*twist,.377+.013*s*twist-.025*lever*(s<0),s*.192);
      joint.applyQuaternion(body.quaternion).add(body.position);
      if(s>0){
        wrist.set(-.009,.095,.026).applyQuaternion(fingers.quaternion).add(fingers.position);
        wrist.applyQuaternion(steering.quaternion).add(steering.position);
        out.set(-.36,-.59,.78);
      }else{
        wrist.set(-.13,.599,.011).applyQuaternion(glove.quaternion).add(glove.position);
        out.set(-.37,-.43,-.54);
      }
      axis.subVectors(wrist,joint);
      const d=axis.length(),l=Math.max(1,d/(armLength+forearm)*1.018);
      axis.divideScalar(d);
      const reachAlong=(d*d+(armLength**2-forearm**2)*l*l)/(2*d);
      const side=Math.sqrt(Math.max(0,(l*armLength)**2-reachAlong**2));
      out.addScaledVector(axis,-axis.dot(out)).normalize();
      elbow.copy(joint).addScaledVector(axis,reachAlong).addScaledVector(out,side);
      align(upper,elbow,joint);align(lower,wrist,elbow);
    });
  }
  // Накладки ладоней и отдельные фаланги огибают обод и шар рычага.
  wrap(fingers,hide,[
    [-.009,.104,.026,.032,.029],[-.007,.065,.023,.044,.03],
    [0,.038,.011,.053,.021],[0,.032,-.01,.047,.014]
  ]);
  wrap(fingers,hide,[[-.031,.057,.021,.022],[-.048,.035,.018,.019],
    [-.047,.01,.03,.017],[-.033,-.006,.032,.016],[-.018,-.012,.029,.014],[-.009,-.012,.028,.009],[-.003,-.012,.027,0]],[0,0,1]);
  wrap(leverHand,hide,[[-.071,.035,.012,.032,.033],[-.044,.039,.006,.045,.028],
    [-.007,.05,0,.05,.023],[.02,.04,0,.045,.016]],[0,0,1]);
  wrap(leverHand,hide,[[-.05,.037,.021,.02],[-.027,.007,.041,.018],
    [-.008,-.013,.044,.016],[.012,-.015,.035,.009],[.019,-.016,.031,0]],[1,0,0]);
  // Напалок — замша, ладонь с цепкой чёрной накладкой. Объёмная верхняя
  // панель замыкается у манжеты, малый радиус ниже обода заворачивает палец.
  wrap(fingers,gloveBack,[
    [-.009,.095,.032,.031,.023],[-.006,.074,.032,.042,.026],
    [0,.054,.024,.052,.025],[0,.042,.004,.052,.017],[0,.033,-.011,.047,.009]
  ]);
  wrap(leverHand,gloveBack,[[-.067,.039,.012,.033,.031],[-.045,.051,.003,.046,.026],
    [-.018,.059,.001,.052,.018],[.007,.054,0,.048,.013],[.017,.041,0,.046,.007]],[0,0,1]);
  if(!lite){
    for(const j of [-.018,0,.018]){
      line(fingers,tread,[j,.043,.046],[j,.068,.056],.0025,6);
      line(leverHand,tread,[-.031,.076,j],[-.004,.074,j],.0025,6);
    }
    for(const side of both){
      wrap(fingers,hide,[[side*.037,.072,.044,.0028],[side*.044,.053,.04,.003],
        [side*.044,.044,.021,.003],[side*.045,.05,.002,.003]], [1,0,0],5);
    }
  }
  for(let i=0;i<4;i++){
    const u=(i-1.5)*.021,len=i===3?.83:i===0?.91:1;
    wrap(fingers,hide,[[u,.041,.002,.013],[u,.029,-.021,.012],[u,.009,-.032,.0113],
      [u,-.012*len,-.029,.0112],[u,-.024*len,-.018,.01],[u,-.027*len,-.009,.007],[u,-.027*len,-.005,0]]);
    const r=Math.sqrt(.05*.05-u*u);
    wrap(leverHand,hide,[[.004,r,u,.012],[r*.67,r*.77,u,.0115],
      [r,r*.28,u,.011],[r,-.006*len,u,.011],[r*.87,-.019*len,u,.009],
      [r*.79,-.025*len,u,.004],[r*.74,-.028*len,u,0]],[0,0,1]);
    if(!lite){
      oval(fingers,gloveBack,u,.041,-.015,.009,.008,.013);
      oval(leverHand,gloveBack,.017,r*.946+.009,u,.013,.008,.01).rotation.z=-.42;
    }
  }
  // Ремень проходит поверх бёдер к замку с кнопкой на боку кресла.
  wrap(driver,axleShade,[[-.474,1.275,.305,.025,.006],[-.357,1.38,.276,.025,.005],
    [-.308,1.437,.239,.026,.005],[-.287,1.462,.168,.026,.005],[-.282,1.453,.098,.026,.005],
    [-.28,1.442,.033,.026,.005],[-.282,1.452,-.031,.026,.005],[-.288,1.461,-.099,.026,.005],
    [-.316,1.433,-.178,.026,.005],[-.373,1.372,-.206,.026,.005],[-.47,1.27,-.245,.025,.006]]);
  box(driver,steel,-.436,1.311,.291,.085,.043,.026).rotation.z=.69;
  box(driver,rubber,-.469,1.27,.304,.084,.093,.041,lite?0:.01);
  box(driver,red,-.476,1.301,.32,.067,.024,.022);
  const boot=pivot(driver,heel,floorY,.195);
  shadow(driver,heel+.062,.706,.195,.321,.229,.83);
  shadow(driver,.039,.706,-.115,.404,.22,.93);
  shadow(driver,-.413,1.281,.035,.751,.662,.86);
  for(const s of both){
    const shod=s>0?boot:group(driver,-.117,floorY,-.115);
    const knee=new T.Vector3(s>0?-.033:-.055,1.311,.038+s*.136);
    const hip=new T.Vector3(-.442,1.375,.034+s*.121);
    const thigh=group(driver);
    align(thigh,knee,hip);
    tailor(thigh,trousers,[
      [-.205,.013,.012],[-.182,.055,.05],[-.101,.083,.086],
      [.048,.093,.092,0,0,.005],[.176,.092,.093,0,0,.005,.009],
      [.281,.09,.091,0,0,.004,-.007],[.405,.101,.099],[.737,.114,.11],
      [.954,.121,.121],[1.109,.091,.085],[1.222,.042,.042]
    ],lite?9:16,.39,1);
    const calf=group(driver);
    align(calf,new T.Vector3(s>0?-.041:-.046,s>0?.854:.837,s>0?.192:-.112),knee);
    tailor(calf,trousers,[
      [.006,.061,.061],[.044,.076,.073,0,0,.006,.003],
      [.09,.081,.079,0,0,.007,.007],[.135,.069,.073,0,0,.007,-.009],
      [.233,.075,.073,-.003,0,.003],[.46,.078,.078,-.007,0,.003],
      [.656,.081,.079,-.008,0,.003],[.738,.078,.076,-.004,0,.009,.013],
      [.794,.082,.08,0,0,.006,-.007],[.941,.091,.09,.003],
      [1.052,.083,.082],[1.137,.062,.066],[1.183,.025,.023]
    ],lite?10:16);
    if(!lite){
      box(driver,shell,-.212,1.35,.033+s*.23,.177,.118,.024,.012).rotation.z=-.12;
      box(driver,cloth,-.211,1.379,.033+s*.243,.184,.043,.012,.005).rotation.z=-.12;
      line(driver,steel,[-.295,1.375,.033+s*.25],[-.129,1.356,.033+s*.25],.002,6);
    }
    // Рельефная подошва, окантовка мыска, берцы и шнуровка.
    mould(shod,axleShade,[[0,0],[.252,0],[.293,.016],[.293,.036],[.008,.038]],.103,0,0);
    tailor(shod,rubber,[
      [.007,.132,.066,.148],[.014,.146,.069,.148],[.041,.149,.069,.149],
      [.051,.144,.068,.15],[.056,.139,.065,.148]
    ],lite?10:18);
    tailor(shod,hide,[
      [.04,.138,.065,.148],[.063,.139,.066,.147],[.085,.129,.065,.138],
      [.107,.103,.063,.112],[.128,.076,.065,.085],[.143,.066,.061,.072],
      [.166,.065,.063,.071],[.181,.056,.055,.071]
    ],lite?10:18);
    if(!lite){
      for(let j=0;j<7;j++)box(shod,tread,.024+.034*j,.014,0,.012,.023,.122);
      for(let j=0;j<4;j++)for(const d of both){
        line(shod,tread,[.136+j*.016,.129-j*.009,d*.032],[.156+j*.016,.127-j*.008,-d*.029],.0037,6);
      }
      oval(shod,rubber,.244,.065,0,.048,.03,.053);
      for(const d of both){
        line(shod,tread,[.063,.073,d*.063],[.111,.101,d*.058],.004,6);
        line(shod,steel,[.091,.066,d*.065],[.136,.092,d*.062],.002,6);
        line(shod,amber,[.06,.044,d*.055],[.16,.045,d*.068],.002,6);
        line(shod,amber,[.16,.045,d*.068],[.243,.046,d*.052],.002,6);
      }
    }
  }
  const faceMotion=buildHead(kit,head,neckMat);
  // Траектория задаётся временем без интегратора, обратная перемотка не накапливает смещение.
  function ease(t,from,to){
    const u=Math.max(0,Math.min(1,(t-from)/(to-from)));
    return u*u*u*(10+u*(6*u-15));
  }
  function position(t){
    const pickup=ease(t,1.84,5.25),travel=ease(t,8.05,12.85),back=ease(t,16.58,20.18);
    const align=ease(t,.59,1.57),raise=ease(t,5.68,7.68),lower=ease(t,13.18,15.23);
    const h=.07*(align-ease(t,20.49,21.63))+(contact+raised-.07)*(raise-lower);
    return {travel,h,drive:entry*pickup+run*travel-exit*back};
  }
  const duration=22.36;
  const neckAnchor=new T.Vector3();
  function pose(t,look,check,incident){
    // Дыхание, инерция при торможении, небольшое усилие плечом у гидрорычага.
    // Движения вычисляются от отметки времени, а не от частоты кадров.
    const fore=position(t+.18),mid=position(t),aft=position(t-.18);
    const speed=incident?incident.brake:Math.abs(fore.drive-aft.drive);
    const inertia=incident?incident.inertia:fore.drive+aft.drive-2*mid.drive;
    const breath=.0046*Math.sin(1.59*t)+.0014*Math.cos(3.18*t+.57);
    const lever=incident?0:(position(t+.128).h-position(t-.032).h)*2.12;
    const hand=incident?0:ease(t,5.25,5.69)-ease(t,7.36,7.87)+ease(t,12.88,13.23)-ease(t,15.08,15.43);
    const twist=incident?0:ease(t,15.62,16.58)-ease(t,20.36,21.5);
    const lean=check*.071+hand*.026-inertia*1.03+.009*Math.sin(1.61*t);
    const vibration=incident?incident.vibration:speed*.004*Math.sin(29*mid.drive);
    body.rotation.set(.031*twist-.013*hand,-.721*twist+.028*Math.sin(1.31*t)+.07*lever,
      -.018-lean-.05*twist,'YXZ');
    body.position.set(-.472+.014*twist,1.365+breath+vibration-.006*hand,.03+.03*twist-.013*hand);
    // Взгляд предваряет разворот плеч. Основание головы движется вместе с шеей.
    const scan=incident?0:.149*(ease(t,.11,.61)-ease(t,.64,1.35))-.148*(ease(t,7.42,8.07)-ease(t,8.16,9.3));
    const refocus=.052*(ease(t,3.8,4.46)-ease(t,5.06,5.57))+.049*(ease(t,13.88,14.25)-ease(t,14.83,15.23));
    head.rotation.set(.035*twist+.016*Math.sin(1.31*t),-1.998*look+scan+.039*Math.sin(t*1.19),
      -.169*check-.055-refocus+.036*twist+inertia*.73+.013*Math.sin(2*t),'YXZ');
    neckAnchor.set(.019,.574,.004+.009*twist).applyQuaternion(body.quaternion).add(body.position);
    head.position.copy(neckAnchor);
    if(driver.visible)flexNeck(t,look);
    arm.rotation.z=glove.rotation.z=lever;
    // Кисть скользит вдоль неподвижного обода при осмотре сзади.
    const gripAngle=2.24+.38*twist-.077*check+.011*Math.sin(1.37*t);
    fingers.position.set(.181*Math.cos(gripAngle),0,.181*Math.sin(gripAngle));
    fingers.rotation.y=half-gripAngle;
    for(const moveArm of arms)moveArm(twist,lever);
    boot.rotation.z=pedal.rotation.z=pedalAngle-.181*speed;
    if(driver.visible&&t>=0)faceMotion(t,look,check);
  }
  function sample(t){
    const scene=t>=0;
    pad.visible=cargo.visible=shade.visible=driver.visible=scene;
    doors.visible=backDoors.visible=rail.visible=!scene;
    if(!scene){
      lift.scale.setScalar(1);lift.position.set(-2.91,0,.056);lift.rotation.y=.57;
      for(const [hub] of wheels)hub.rotation.z=0;
      carriage.position.y=ram.position.y=arm.rotation.z=0;
      updateChain(0);pose(0,0,0);return;
    }
    t=Math.min(t,duration);
    const {travel,h,drive}=position(t);
    lift.scale.setScalar(scale);setPath(lift,drive,dockH);
    for(const [hub,spin] of wheels)hub.rotation.z=-drive*spin/scale;
    carriage.position.y=h;ram.position.y=h*.5;updateChain(h);
    const d=entry+run*travel+centre*scale,dy=Math.max(0,h-contact)*scale;
    setPath(cargo,d,dockH+dy);setPath(shade,d,dockH);
    shade.scale.setScalar(1+dy*.68);
    // Водитель осматривает путь до начала движения назад и возвращается к вилам после остановки.
    const look=ease(t,15.46,16.49)-ease(t,20.2,21.34);
    const check=ease(t,.36,1.46)-ease(t,6.53,7.68)+ease(t,12.48,13.75)-ease(t,15.22,15.78);
    pose(t,look,check);
  }
  // Камера привязана к продольной оси машины. При оглядывании сопровождает поворот головы.
  function driverView(t,steady=false){
    const {drive}=position(t),look=ease(t,15.46,16.49)-ease(t,20.2,21.34);
    // На подъёме мягко открываем обзор на кисть и гидравлическую рукоять.
    const hand=steady?0:ease(t,4.59,6.12)-ease(t,7.14,8.85);
    const [x,z]=at(drive+scale*(-.304-.072*look+.146*hand)),side=(.055+.036*look)*scale;
    return {target:[x+side*sin,F.position.y+dockH+scale*(1.693+.046*look-.082*hand),z+side*cos],
      distance:1.362-.13*look+.106*hand,azimuth:yaw+.676-.781*look+.055*Math.sin(.31*t)-.179*hand,
      elevation:.061+.013*Math.cos(t*.56)+.177*hand};
  }
  // Отслеживаем платформу жёстко, а движение головы оставляем внутри кадра.
  // Оптика обходит стойку с правой стороны при проверке пути назад.
  function driverPortrait(t,steady=false){
    const {drive}=position(t);
    const back=ease(t,15.25,16.79)-ease(t,20.06,21.52);
    const lean=ease(t,.34,1.56)-ease(t,6.32,7.85)+ease(t,12.41,13.85)-ease(t,14.95,15.92);
    const [x,z]=at(drive+scale*(-.396+.061*lean-.058*back));
    const side=scale*(.045+.128*back);
    const pan=steady?0:.19*(ease(t,1.54,5.09)-ease(t,7.53,11.44));
    return {target:[x+side*sin,F.position.y+dockH+scale*(2.014-.021*lean),z+side*cos],
      distance:.488+.023*lean,azimuth:yaw+1.018-1.144*back-pan,elevation:.044-.057*lean};
  }
  function viewAt(t){
    const {drive}=position(t);
    const close=ease(t,.53,3.54)-ease(t,5.92,8.23);
    const place=ease(t,10.31,13.56)-ease(t,15.25,18.05);
    const [x,z]=at(drive+.685+.718*close+.293*place+.36*ease(t,16.51,20.5));
    return {target:[x,.912-.458*close-.181*place,z],
      distance:7.692-3.972*close-1.566*place+.356*ease(t,18.12,21),
      azimuth:.217+.446*ease(t,.21,4.78)-.324*ease(t,6.68,13.59)+.288*ease(t,15.27,19.87),
      elevation:.499-.178*close-.174*place+.109*ease(t,17.41,21.17)};
  }
  sample(-1);
  const cycle={duration,view:{target:[-2.147,.862,.25],distance:9.647,azimuth:.345,elevation:.509},driverView,driverPortrait,viewAt,sample,stages:[
    [0,'Осмотр закрытой площадки'],[.59,'Выравнивание вил'],[1.84,'Вход вил в поддон А'],
    [5.68,'Подъём на месте'],[8.05,'Перевозка к позиции Б'],[13.18,'Постановка поддона'],
    [15.46,'Проверка пути сзади'],[16.58,'Вывод вил'],[20.49,'Остановка и опускание вил']
  ]};
  return {
    cycle,
    // У реконструкции свой путь и торможение. Штатный цикл с погрузкой
    // здесь не запускается, ворота и ограждения остаются на месте.
    replayRig(t,x,z,yaw,scale,drive,look,check,incident){
      lift.position.set(x,0,z);lift.rotation.y=yaw;lift.scale.setScalar(scale);
      driver.visible=true;
      for(const [hub,spin] of wheels)hub.rotation.z=-drive*spin/scale;
      carriage.position.y=.125;ram.position.y=.0625;updateChain(.125);
      pose(t,look,check,incident);
    },
    center:[.205,.9,.34],azimuth:-.284,elevation:.43,
    detail:{target:[-2.735,1.19,.114],distance:5.49,azimuth:.123,elevation:.191,name:'Погрузчик'},
    points:[
      {target:[-1.42,.52,1.18],distance:6.16,azimuth:-.46,elevation:.84},
      {target:[.618,.576,.856],distance:5.47,azimuth:-.885,elevation:.46},
      {target:[3.428,1.24,.041],distance:4.69,azimuth:-.297,elevation:.382}
    ]
  };
}
