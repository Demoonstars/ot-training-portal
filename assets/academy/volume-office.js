// Склад • учебный макет. Переход на разметке упирается в непрерывное ограждение.
// Геометрия в метрах условной сцены, без привязки к проектным расстояниям.
export function build(kit) {
  const {T,root,group,box,cyl,tube,mat,mesh,shadow,label,lamp,animate,winter,lite}=kit;
  const pi=Math.PI,half=pi/2,both=[-1,1];
  const steel=mat(0x697b90,.68,.32),silver=mat(0xc8d7e3,.83,.24), iron=mat(0x374151,.65,.38);
  const navy=mat(0x18395d,.5,.35), blue=mat(0x245493,.54,.35), dark=mat(0x18202d,.44,.49);
  const rubber=mat(0x15181e,.04,.86), tread=mat(0x282e37,.07,.8), neutral=mat(0x8795a7,.5,.55);
  const amber=mat(0xffaf14,.38,.32), safety=mat(0xff7910,.31,.32), red=mat(0xb72d20,.4,.34);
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
    const b=cyl(p,silver,x,y,z,size,.018,size,6);
    b.rotation.x=side*half;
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
    c.restore();speckle(c,w,h,52000,.22);
  });
  const enamel=mat(0xffffff,.16,.54,{map:floorTex});
  box(F,enamel,0,-.013,0,10,.026,6.4);
  const panelTexture=map(256,256,(c,w,h)=>{
    c.fillStyle='#ecddc5';c.fillRect(0,0,w,h);speckle(c,w,h,18000,.24);
    c.fillStyle='#66443124';for(let i=0;i<500;i++)c.fillRect(random()*w,random()*h,.6,random()*30);
  });
  const carton=mat(0xd79956,0,.78,{map:panelTexture}),kraft=mat(0xf1ba7c,0,.76,{map:panelTexture});
  const grain=map(192,192,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#e4e6ed');g.addColorStop(.21,'#c7c9d1');
    g.addColorStop(.64,'#efeff2');g.addColorStop(.94,'#ceced6');g.addColorStop(1,'#acb0b6');
    c.fillStyle=g;c.fillRect(0,0,w,h);speckle(c,w,h,5200,.097);
  });
  for(const material of [steel,neutral,navy,blue,iron,amber,safety])material.map=grain;
  const wood=mat(0xcf8e54,.03,.69,{map:panelTexture}),tape=mat(0xedc18a,.12,.37);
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
    box(q,index%2?carton:kraft,0,0,0,w,h,d);
    box(q,tape,0,h/2+.001,0,w*.122,.003,d+.005);
    box(q,wood,0,h/2+.003,0,.005,.002,d);
    for(const side of both){
      box(q,tape,0,h*.36,side*(d/2+.002),w*.122,h*.28,.004);
      if(strap)box(q,iron,side*w*.3,0,0,.018,h+.009,d+.009);
    }
    if(!lite||w>.63)face(q,sticker,-w*.16,h*.017,d/2+.009,w*.38,w*.21);
    return q;
  }
  function pallet(p,x,y,z,w,d){
    const part=group(p,x,y,z);
    for(const dx of [-.42,0,.42]){
      box(part,wood,dx*w,.018,0,.15*w,.036,d);
      for(const dz of [-.41,0,.41])box(part,kraft,dx*w,.084,dz*d,w*.15,.097,d*.15);
    }
    for(let i=0;i<6;i++)box(part,wood,0,.149,(i-2.5)*d/6,w,.034,d/7);
    return part;
  }
  // Остекление сквозное с отдельными рамами с обеих сторон. За ним смена сезона.
  const windowTex=map(1024,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,winter?'#0c294d':'#4a95c0');g.addColorStop(.79,winter?'#6099c3':'#e0edf3');g.addColorStop(1,'#ecd4a0');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    if(winter){
      c.fillStyle='#fffae7ad';
      for(let i=0;i<220;i++)c.fillRect(w*random(),h*random(),1.7,1.8);
      c.fillStyle='#e3fafe';c.beginPath();c.arc(624,68,31,0,pi*2);c.fill();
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
      c.fillStyle='#edfeffbf';for(let i=0;i<176;i++){const r=.65+random()*2;
        c.beginPath();c.arc(w*random(),h*random(),r,0,pi*2);c.fill();}
    }
  });
  const windowMat=mat(0xe4f6ff,.06,.36,{map:windowTex,emissive:0xffffff,emissiveMap:windowTex,emissiveIntensity:.42,side:T.DoubleSide});
  const hall=group(F,0,0,-2.973);
  face(hall,windowMat,-2.16,3.32,0,5.25,1.1);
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
  box(rear,iron,.579,1.118,.014,1.204,2.235,.055);
  box(rear,navy,.579,1.089,.059,1.117,2.178,.054);
  line(rear,silver,[.128,1.053,.118],[.32,1.053,.118],.019);
  label(rear,'СКЛАД   •   А 03',.58,1.624,.091,.95,.222,'#ffefe0','#1b2c4a');
  for(const x of [-3.759,3.544]){
    box(rear,navy,x,2.447,.041,1.262,.125,.11);
    box(rear,bulb,x,2.438,.104,1.073,.057,.024);
    for(const dx of [-.47,.47])lamp(rear,x+dx,2.427,.118,0xfab378,.259);
  }
  box(hall,dark,-.59,1.105,.174,1.21,2.21,.085);
  box(hall,steel,-.59,1.084,.225,1.136,2.166,.05);
  box(hall,navy,-.59,1.69,.258,.64,.41,.026);
  for(const y of [.32,1.11,1.92])cyl(hall,silver,-1.15,y,.255,.022,.107,.022,10);
  box(hall,dark,-.16,1,.26,.068,.215,.04);
  line(hall,silver,[-.17,1.03,.33],[-.33,1.03,.33],.021);
  label(hall,'А 03',-.59,1.69,.278,.542,.25,'#fff7e7','#15324c');
  for(const x of [-3.34,-3.21]){
    line(hall,silver,[x,.08,.115],[x,2.54,.115],.028);
    for(const y of [.39,.73,1.16,2.26])box(hall,iron,x,y,.12,.08,.06,.086);
  }
  box(hall,dark,-3.28,1.59,.189,.69,.832,.25);
  box(hall,neutral,-3.28,1.59,.334,.66,.8,.046);
  for(let i=0;i<8;i++)box(hall,iron,-3.28,1.28+.03*i,.36,.38,.015,.013);
  box(hall,led,-3.47,1.86,.365,.061,.061,.02);
  for(const y of [2.41,2.54])line(hall,steel,[-4.79,y,.116],[4.74,y,.116],.037);
  for(const x of [-4.29,-3.29,-1.73,.14,1.37,2.32,3.42,4.4]){
    box(hall,navy,x,2.475,.15,.046,.265,.074);
    bolt(hall,x,2.468,.197);
  }
  for(const x of [-4.6,-1.85,.54,4.67]){
    box(hall,navy,x,3.85,.47,.091,.115,1.055);
    line(hall,steel,[x,3.24,.148],[x,3.84,.878],.036);
  }
  box(hall,iron,0,3.805,.965,9.38,.086,.102);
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
      line(hall,gold,[x,y,.156],[x,y-.061,.156],.009,6);
      if(i%2||!lite)sphere(hall,i%4===0?led:bulb,x,y-.067,.156,.024);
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
  box(desk,bulb,0,2.205,.161,2.117,.021,.149);
  tube(desk,rubber,[[1.085,2.267,.216],[1.132,2.19,-.367],[1.105,1.447,-.46],[1.05,1.116,-.484],[.992,.951,-.512],[.21,.654,-.476]],.015);
  box(desk,dark,-.419,1.155,.017,1.025,.148,.765);
  box(desk,silver,-.419,1.235,.017,1.042,.029,.78);
  box(desk,led,-.648,1.151,.402,.344,.094,.012);
  label(desk,'2.845 кг',-.648,1.151,.411,.298,.085,'#19282a','#65efe2');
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
  box(desk,blue,.806,1.274,.195,.105,.208,.268);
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
  const rail=group(F,.655,0,0);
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
  const lift=group(F,-2.91,0,.056);lift.rotation.y=.57;
  shadow(lift,.179,.009,0,3.873,2.142,.94);
  shadow(lift,-.163,.013,.028,3.55,1.682,.75);
  const rotateZ=(part)=>{part.rotation.x=half;return part;};
  for(const [x,r,span] of [[-.987,.332,.238],[.765,.411,.298]]){
    rotateZ(cyl(lift,iron,x,r,0,.142,1.372,.142,14));
    for(const s of both){
      const hub=group(lift,x,r,s*.627);
      if(s===-1)hub.rotation.y=pi;
      shadow(hub,0,.012-r,0,r*2.7,.58,.87);
      const n=lite?20:32;
      // Выпуклая боковина, отдельный обод и два смещённых ряда зацепов.
      rotateZ(lathe(hub,rubber,0,0,0,[
        [r*.51,-span*.42],[r*.74,-span*.53],[r*.89,-span*.48],
        [r*.96,-span*.34],[r*.96,span*.34],[r*.89,span*.48],
        [r*.74,span*.53],[r*.51,span*.42],[r*.51,-span*.42]
      ],n));
      for(let j=0;j<n;j++){
        const a=j*pi*2/n;
        const cleat=group(hub,Math.sin(a)*r*.958,Math.cos(a)*r*.958,0);cleat.rotation.z=-a;
        for(const lane of both){
          const k=box(cleat,tread,0,0,lane*span*.204,r*3.93/n,.073*r,.422*span);
          k.rotation.y=lane*.21;
        }
      }
      rotateZ(cyl(hub,iron,0,0,0,r*.539,span*.89,r*.539,n));
      rotateZ(cyl(hub,steel,0,0,span*.44,r*.483,.018,r*.483,n));
      mesh(hub,new T.TorusGeometry(r*.506,r*.034,6,n),silver,0,0,span*.438);
      rotateZ(cyl(hub,dark,0,0,span*.494,r*.302,.032,r*.302,16));
      rotateZ(cyl(hub,iron,0,0,span*.528,r*.197,.052,r*.224,16));
      for(let j=0;j<8;j++){
        const a=j*pi/4;
        bolt(hub,Math.sin(a)*r*.254,Math.cos(a)*r*.254,span*.552,1,.019);
        rotateZ(cyl(hub,dark,Math.sin(a)*r*.39,Math.cos(a)*r*.39,span*.474,.018,.012,.018,8));
      }
    }
  }
  box(lift,dark,-.147,.424,0,2.435,.436,.978,.064);
  mould(lift,amber,[[-1.368,.643],[-.481,.634],[-.362,.536],[-.284,.265],[.362,.265],[.391,.686],
    [.589,.849],[.941,.849],[1.04,.903],[.842,.946],[.52,.962],[.297,.858],[.199,.656],
    [-.231,.656],[-.332,1.007],[-1.289,1.007],[-1.449,.924],[-1.445,.75]],1.207,0,.028);
  box(lift,amber,-1.206,.924,0,.592,.449,1.264,.131);
  box(lift,iron,-1.171,1.138,0,.573,.092,1.172,.043);
  box(lift,dark,-1.491,.957,0,.058,.241,.834,.024);
  for(let i=0;i<5;i++)box(lift,steel,-1.527,.873+i*.041,0,.021,.015,.782);
  box(lift,iron,-1.369,.543,0,.239,.237,1.035,.059);
  box(lift,dark,-1.49,.515,0,.12,.166,.341,.023);
  cyl(lift,silver,-1.534,.516,0,.028,.181,.028,10);
  box(lift,iron,-.612,1.037,0,.908,.15,1.14,.078);
  box(lift,tread,.036,.643,0,.752,.126,.994,.034);
  for(const s of both){
    box(lift,rubber,.021,.354,.629*s,.628,.081,.163);
    box(lift,steel,.021,.459,.62*s,.632,.042,.137);
    for(let i=0;i<11;i++)box(lift,silver,i*.053-.245,.483,.62*s,.015,.011,.13);
    for(const [x,y] of [[.72,.863],[.619,.865],[-1.186,.773],[-.61,.723],[-.388,.745]])bolt(lift,x,y,.613*s,s,.017);
    box(lift,dark,-1.472,.979,.489*s,.086,.179,.176,.03);
    box(lift,red,-1.519,1.014,.49*s,.036,.085,.159,.012);
    box(lift,signal,-1.519,.945,.49*s,.036,.041,.159);
    box(lift,iron,-.845,.861,s*.612,.498,.165,.025);
    for(let i=0;i<7;i++)box(lift,dark,-1.031+i*.061,.86,.63*s,.023,.104,.012).rotation.z=-.18;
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
    tube(lift,silver,[[.715,1.16,.551*s],[.708,1.19,.617*s],[.693,1.591,.617*s],[.687,1.624,.558*s]],.016);
  }
  box(lift,dark,-.809,2.258,0,.128,.097,1.109);
  box(lift,dark,.597,2.258,0,.128,.097,1.109);
  for(let i=0;i<6;i++)box(lift,iron,-.109,2.284,(i-2.5)*.177,1.284,.054,.084);
  // Приборы, отлитые подлокотники и профилированная спинка.
  const seat=group(lift,-.423,1.173,.03);
  box(seat,rubber,0,-.023,0,.588,.063,.567,.015);
  box(seat,tread,0,.037,0,.573,.144,.579,.071);
  box(seat,rubber,-.317,.35,0,.133,.613,.604,.063).rotation.z=.15;
  box(seat,tread,-.266,.361,0,.089,.487,.427,.044).rotation.z=.15;
  for(const s of both){
    box(seat,iron,-.145,.144,.313*s,.058,.261,.067);
    box(seat,rubber,-.069,.279,.313*s,.305,.068,.084,.031);
    box(seat,red,-.045,.098,.278*s,.078,.051,.041);
    tube(seat,steel,[[-.213,.093,.226*s],[-.197,.248,.232*s],[-.262,.578,.236*s]],.006);
  }
  const dash=group(lift,.48,.69,.109);
  line(dash,dark,[0,0,0],[-.112,.652,0],.073);
  box(dash,iron,.046,.483,-.129,.264,.316,.617,.047);
  box(dash,led,-.097,.53,-.093,.022,.058,.168);
  for(let j=0;j<4;j++)box(dash,j===0?red:amber,-.097,.427,-.272+j*.069,.028,.041,.054);
  const wheel=group(dash,-.112,.652,0);wheel.rotation.z=.492;
  const hoop=mesh(wheel,new T.TorusGeometry(.181,.019,8,32),rubber);hoop.rotation.x=half;
  cyl(wheel,dark,0,0,0,.065,.057,.055,16);
  cyl(wheel,silver,0,.032,0,.038,.007,.039,16);
  for(let j=0;j<3;j++)line(wheel,iron,[0,0,0],[.177*Math.cos(j*2*pi/3),0,.177*Math.sin(j*2*pi/3)],.016);
  sphere(wheel,dark,.18,.036,0,.031);
  for(const x of [-.025,.078,.176]){
    line(lift,steel,[x,.687,-.405],[x-.072,1.24,-.405],.012);
    sphere(lift,rubber,x-.072,1.256,-.405,.038);
  }
  for(const z of [.021,.195])box(lift,tread,.302,.738,z,.104,.058,.093).rotation.z=.184;
  // Проблесковый фонарь. Световой поток постоянный, плавно поворачивается отражатель внутри.
  cyl(lift,dark,-.732,2.36,0,.111,.078,.122,20);
  cyl(lift,signal,-.732,2.468,0,.061,.126,.065,22);
  cyl(lift,amber,-.732,2.541,0,.081,.02,.094,22);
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
    line(lift,silver,[1.077,1.945,.284*s],[1.077,2.536,.284*s],.039);
    for(const h of [.339,1.907])cyl(lift,gold,1.077,h,.284*s,.089,.069,.089,12);
    line(lift,dark,[.578,.593,.452*s],[.897,.742,.452*s],.063);
    line(lift,silver,[.875,.739,.452*s],[1.113,.857,.452*s],.031);
    tube(lift,rubber,[[.652,.578,s*.303],[.797,.564,s*.253],[.926,.912,s*.203],
      [.915,2.252,s*.204],[.979,2.397,s*.201],[1.18,2.42,s*.2],[1.283,2.32,s*.203],
      [1.286,.661,s*.194],[1.148,.503,s*.194]],.024);
    rotateZ(cyl(lift,steel,1.12,2.328,s*.208,.082,.065,.082,14));
    for(const y of [.222,.526,1.267,2.378,2.582])bolt(lift,1.171,y,s*.583,s,.023);
    box(lift,amber,1.163,1.712,s*.574,.095,.231,.009);
    for(let k=0;k<3;k++)box(lift,dark,1.163,1.67+k*.059,s*.583,.081,.019,.005).rotation.z=-.5;
    mould(lift,iron,[[1.374,.029],[2.665,.029],[2.665,.048],[2.416,.079],[1.499,.09],
      [1.445,.142],[1.445,.721],[1.374,.721]],.148,.298*s,.005);
    shadow(lift,1.963,.009,.298*s,1.83,.263,.69);
  }
  for(const y of [.254,.67,2.591])box(lift,dark,1.193,y,0,.149,.124,1.11);
  for(const y of [.281,.613,1.197])box(lift,iron,1.33,y,0,.085,.083,1.262);
  for(let i=0;i<9;i++)box(lift,iron,1.33,.75,(i-4)*.151,.06,.913,.034);
  return {
    center:[.205,.9,.34],azimuth:-.284,elevation:.43,
    points:[
      {target:[-1.42,.52,1.18],distance:6.16,azimuth:-.46,elevation:.84},
      {target:[.618,.576,.856],distance:5.47,azimuth:-.885,elevation:.46},
      {target:[3.428,1.24,.041],distance:4.69,azimuth:-.297,elevation:.382}
    ]
  };
}
