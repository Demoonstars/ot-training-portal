// СИЗ. Предметная съёмка с четырёх сторон. Оси и точки осмотра соответствуют заданиям в inspect.js.
export function build(kit) {
  const {T, root, group, box, cyl, mat, mesh, shadow, label, animate, winter, lite} = kit;
  const {sin, cos, PI, abs, sqrt, pow, exp} = Math, tau = PI * 2;
  const point = (p) => new T.Vector3(...p);
  const ease = (lo, hi, val) => T.MathUtils.smoothstep(val, lo, hi);
  const crest = (x, width) => exp(-pow(x / width, 2));
  const two = {side:T.DoubleSide};

  // Криволинейные поверхности. В замкнутом профиле оставляем шов UV, но сварим нормали.
  function skin(parent, material, nu, nv, sample, loop=false, flip=false) {
    const pos=[], tex=[], idx=[], geometry=new T.BufferGeometry(), step=nu+1;
    for(let j=0;j<=nv;j++) {
      for(let i=0;i<=nu;i++) {
        const u=i/nu,v=j/nv;
        pos.push(...sample(u,v,j));tex.push(u,v);
        if(i===nu||j===nv)continue;
        const a=j*step+i,b=a+1,c=a+step,d=c+1;
        if(flip) idx.push(a,c,b,c,d,b);
        else idx.push(a,b,c,c,b,d);
      }
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    geometry.setIndex(idx);geometry.computeVertexNormals();
    if(loop) {
      const n=geometry.getAttribute('normal'),v=new T.Vector3(),w=new T.Vector3();
      for(let j=0;j<=nv;j++){
        const a=j*step,b=a+nu;
        v.fromBufferAttribute(n,a).add(w.fromBufferAttribute(n,b)).normalize();
        n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);
      }
    }
    return mesh(parent,geometry,material);
  }
  function line(parent, material, path, r, segments=14, closed=false, stitch=false) {
    const curve=new T.CatmullRomCurve3(path.map(point),closed);
    if(lite&&stitch)segments=Math.max(9,Math.ceil(segments*.72));
    const geo=new T.TubeGeometry(curve,stitch?2*segments:segments,r,stitch?3:lite?4:6,closed);
    if(stitch) {
      const kept=[],a=geo.index.array;
      for(let i=0;i<a.length;i+=36)for(let k=0;k<18;k++)kept.push(a[i+k]);
      geo.setIndex(kept);
    }
    return mesh(parent,geo,material);
  }
  const along=(f,n=20,loop=false)=>Array.from({length:loop?n:n+1},(_,i)=>f(i/n));
  // Локальные бесшовные атласы. По высоте зерна считаем нормали один раз.
  // На бюджетном GPU оставляем различия оттенков, без выборки дополнительных карт.
  const seeded=(n=1974)=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  function bitmap(data,n,scaleX,scaleY){
    const map=new T.DataTexture(data,n,n);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
    map.repeat.set(scaleX,scaleY);map.anisotropy=lite?1:4;map.needsUpdate=true;
    return map;
  }
  function atlas(kind,n,sx,sy){
    const rnd=seeded(n),height=new Float32Array(n*n),data=new Uint8ClampedArray(n*n*4);
    const count=Math.floor(n/6),seeds=new Float32Array(count*count*2);
    for(let i=0;i<seeds.length;i++)seeds[i]=.08+.84*rnd();
    // Расстояние до ближайшей границы крошечной изогнутой ячейки кожи.
    function pebble(x,y){
      let m=12,d=12;
      const X=Math.floor(x),Y=Math.floor(y);
      for(let j=Y-1;j<=Y+1;j++)for(let i=X-1;i<=X+1;i++){
        const k=2*(((j+count)%count)*count+(i+count)%count);
        const dx=i+seeds[k]-x,dy=j+seeds[k+1]-y,w=dx*dx+dy*dy;
        if(w<m){d=m;m=w;}else if(w<d)d=w;
      }
      return Math.min(1,(sqrt(d)-sqrt(m))*4.26);
    }
    const satin=kind==='satin',fabric=kind==='fabric',metal=kind==='steel';
    const hair=new Float32Array(n),warp=new Float32Array(n);
    for(let i=0;i<n;i++){hair[i]=rnd();warp[i]=sin(i*tau*5/n)+.45*sin(i*tau*11/n);}
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x,k=i*4,u=x/n,v=y/n,f=rnd(),h=rnd();
      let relief,brightness,tint=0;
      if(fabric){
        const thread=(x+y)%4,over=(x-y+n*4)%6;
        relief=(over<3?thread/4:(3-thread)/4)*.69+.22*f;
        brightness=126+105*relief+32*h;
      }else if(metal){
        relief=.73*hair[y]+.27*f;
        brightness=188+61*relief;
      }else if(satin){
        relief=.6*f+.35*h;
        brightness=230+20*relief;
      }else{
        const grain=pebble(u*count+.32*warp[y],v*count+.264*warp[x]);
        const shade=sin(tau*2*u+warp[y])*cos(tau*v)+sin(tau*4*v+warp[x])*.52;
        const pore=h>.983?1:0;
        relief=.418*grain+.296*f+.139*h+.049*shade-.299*pore;
        brightness=91+111*relief+29*h+19*shade-37*pore;
        tint=6*shade+3*(h-.5);
      }
      height[i]=relief;
      data[k]=brightness+tint;data[k+1]=brightness;data[k+2]=brightness-tint;data[k+3]=255;
    }
    const map=bitmap(new Uint8Array(data.buffer),n,sx,sy);
    if(lite)return {map};
    const normal=new Uint8ClampedArray(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x,j=i*4;
      normal[j]=128+104*(height[y*n+(x+n-1)%n]-height[y*n+(x+1)%n]);
      normal[j+1]=128+104*(height[((y+n-1)%n)*n+x]-height[((y+1)%n)*n+x]);
      normal[j+2]=248;normal[j+3]=255;
    }
    return {map,normalMap:bitmap(new Uint8Array(normal.buffer),n,sx,sy)};
  }
  const leather=atlas('hide',lite?96:256,1.9,1.12);
  const weave=atlas('fabric',lite?96:192,2,1.5);
  const machine=atlas('steel',lite?64:128,1,1);
  const polymer=atlas('satin',lite?64:128,2,1);
  const finish=(maps,strength,extra={})=>({...two,...maps,...(lite?{}:{
    normalScale:new T.Vector2(strength,strength),roughnessMap:maps.map
  }),...extra});
  const hide=(color,rough=.815,cloth=false)=>mat(color,0,rough,finish(cloth?weave:leather,cloth?.59:.87));
  const graphite=mat(0x1b262f,.15,.4,finish(polymer,.19)),carbon=mat(0x08131b,.08,.56,two);
  const darkFoam=mat(0x1d2126,.03,.77,finish(leather,.56)),rubber=mat(0x26373e,0,.68,finish(polymer,.4));
  const chrome=mat(0xe4edef,.93,.204,finish(machine,.21)),gun=mat(0x7d8485,.84,.285,finish(machine,.32));
  const ochre=hide(0xb56b2c),glovePalm=hide(0x965321),suede=hide(0x4b3225);
  const edging=hide(0x583215),gold=mat(0xe9aa44,.57,.316,finish(machine,.18));
  const flax=mat(0xe5bc79,0,.65,two),canvas=hide(0xffe6bc,.85,true);
  const turquoise=mat(0x007e89,.19,.276,finish(polymer,.105)),cyan=mat(0x37b1b1,.44,.27,two);
  const pale=mat(0xece7db,.045,.246,finish(polymer,.055)),offwhite=mat(0xdcd2bf,.05,.38,two);
  const steelBlue=mat(0x254557,.39,.273,two);
  const pearls=mat(0xc8e1e4,.41,.13,two);
  const strap=hide(0x40525c,.79,true);
  const binding=hide(0x211e20,.8,true),velvet=hide(0xa2865c,.89,true);
  const nap=winter&&!lite?mat(0xffffff,.01,.95,{...two,vertexColors:true}):null;
  // Контактное затенение в складках и швах. Сетка запекается вместе с матовой краской.
  const shaded=new Map();
  function tint(part,fn){
    const {position,uv}=part.geometry.attributes;
    const c=new Float32Array(position.count*3);
    for(let i=0;i<position.count;i++){
      const shade=fn(uv.getX(i),uv.getY(i),position.getX(i),position.getY(i),position.getZ(i));
      c[3*i]=shade;c[3*i+1]=shade*(.943+.057*shade);c[3*i+2]=shade*(.895+.105*shade);
    }
    part.geometry.setAttribute('color',new T.BufferAttribute(c,3));
    const src=part.material;
    if(!shaded.has(src)){
      const colored=src.clone();colored.vertexColors=true;shaded.set(src,colored);
    }
    part.material=shaded.get(src);
    return part;
  }
  function flatPin(g,x,y,z,r,axis=1) {
    const p=group(g,x,y,z);p.rotation.z=-PI/2*axis;
    cyl(p,gun,0,0,0,r,.032,r,20);
    cyl(p,chrome,0,.017,0,.74*r,.022,.74*r,16);
    cyl(p,graphite,0,.029,0,.31*r,.008,.31*r,6);
    if(!lite){
      cyl(p,gun,0,.035,0,.227*r,.004,.227*r,6);
      cyl(p,carbon,0,.038,0,.168*r,.004,.168*r,6);
      const ring=mesh(p,new T.TorusGeometry(r*.812,r*.036,5,24),graphite,0,.016,0);
      ring.rotation.x=PI/2;
    }
  }

  // Шарниры заданы в местных координатах. Движение витрины не меняет форму предмета.
  function displayPart(x,y,z){
    const mount=group(root,x,y,z),body=group(mount,-x,-y,-z);
    mount.userData.dynamic=true;
    const glides=[];
    const turn=(lift,dx,dz,tilt,yaw,roll)=>{
      mount.position.set(x+dx,y+lift,z+dz);
      mount.rotation.set(tilt,yaw,roll,'YXZ');
      // Пятно контакта остаётся на столе и мягко растворяется при подъёме.
      const factor=1-ease(0,.64,lift);
      for(const [mesh,alpha] of glides){
        mesh.visible=factor>0;
        mesh.material.opacity=alpha*factor;
      }
    };
    function contact(placed,...args){
      const o=shadow(root,...args);
      o.position.applyQuaternion(placed.quaternion).add(placed.position);
      o.quaternion.premultiply(placed.quaternion);
      o.userData.dynamic=true;
      o.material=o.material.clone();glides.push([o,o.material.opacity]);
    }
    return {body,turn,contact};
  }
  const leatherGlove=displayPart(3.29,.782,-.338),visor=displayPart(.012,.563,1.688);
  const phones=displayPart(.48,1.515,-1.69),hardHat=displayPart(-3.15,1.04,-.632);
  const temples=[],pivots=[];
  let showcase=false,lastSwing=0,swing;

  // Каска. Продольные рёбра являются частью оболочки. Край плавно переходит в козырёк.
  function helmet(){
    const h=group(hardHat.body,-3.15,-.021,-.745);h.rotation.y=.202;
    hardHat.contact(h,0,.024,.22,4.6,5.08,.7);
    hardHat.contact(h,0,.029,.05,3.8,4.23,.54);
    const front=(z)=>pow(Math.max(z,0),3);
    const shellPoint=(u,v)=>{
      const a=u*tau,p=v*PI/2, r=cos(p);
      const x=sin(a)*r,z=cos(a)*r;
      const mid=1-ease(.175,.245,abs(x)), outer=1-ease(.025,.076,abs(abs(x)-.54));
      const height=(.115*mid+.075*outer)*ease(.19,.62,sin(p));
      return [1.50*x,.325+2.03*sin(p)+height-.018*front(z),1.78*z-.06*sin(p)+.032*mid*front(z)];
    };
    const dome=skin(h,pale,lite?88:184,lite?18:45,shellPoint,true);
    tint(dome,(u,v,x,y)=>.811+.20*ease(.315,.646,y)
      -.072*crest(abs(x)-.378,.052)-.065*crest(abs(x)-.93,.083));
    const brim=(t,s)=>{
      const a=t*tau,x=sin(a),z=cos(a),b=front(z);
      return [x*(1.485+s*(.197+.10*b)),.331-.027*s-.151*s*b,z*(1.76+s*(.16+.56*b))];
    };
    skin(h,pale,80,5,(u,v)=>brim(u,v),true,true);
    skin(h,offwhite,80,3,(u,v)=>{
      const [x,y,z]=brim(u,1);
      return [x,y-.068*v,z];
    },true,true);
    line(h,pale,along(t=>brim(t,1),64,true),.026,86,true);
    line(h,offwhite,along(t=>{const [x,y,z]=brim(t,1);return [x,y-.06,z];},64,true),.021,80,true);
    for(const s of [-1,1]){
      const rib=group(h,s*1.50,.444,-.20);
      box(rib,offwhite,0,0,0,.194,.39,.69,.048);
      box(rib,pale,s*.07,.04,0,.114,.34,.61,.038);
      box(rib,rubber,s*.018,.193,0,.08,.02,.43,.009);
      // Проушины крепления, паз и рельеф на боковой грани.
      if(!lite){
        for(const z of [-.24,.24])box(rib,offwhite,.114*s,.005,z,.057,.283,.033,.011);
        box(rib,offwhite,.128*s,-.103,0,.045,.071,.503,.023);
        for(let i=0;i<5;i++)box(rib,offwhite,.131*s,.043,(i-2)*.079,.024,.141,.029,.009);
      }
      for(const k of [-1,1]){
        const a=PI*.5+k*.69;
        const foot=group(h,s*1.498*sin(a),.326,1.764*cos(a));foot.rotation.y=s*a;
        // Прессованный переход от купола к поясу с наклонными рёбрами.
        const post=(u,v)=>{
          const w=.305-.119*v,y=.292*v;
          return [w*cos(u*tau),y,(.147-.071*v)*sin(u*tau)-.037*v];
        };
        skin(foot,pale,lite?18:28,6,post,true);
        skin(foot,offwhite,18,2,(u,v)=>{
          const [x,y,z]=post(u,1);return [x*(1-v),y+.011*v,z*(1-v)];
        },true);
        line(foot,offwhite,along(t=>post(t,.104),16,true),.019,22,true);
      }
    }
    const ledge=along(t=>{const [x,y,z]=brim(t,.124);return [x,y+.006,z];},64,true);
    line(h,offwhite,ledge,.021,92,true);
    // Световозвращающие полосы повторяют форму купола на задней стороне.
    for(const s of [-1,1]){
      const strip=(u,v)=>{
        const [x,y,z]=shellPoint(.5+s*(.017+.112*u),.064+.059*v);
        return [x*1.002,y,z*1.002];
      };
      skin(h,pearls,lite?10:29,3,strip);
      if(!lite){
        for(let j=0;j<4;j++)skin(h,steelBlue,4,3,(u,v)=>{
          const [x,y,z]=strip(.127+j*.19+u*.068+v*.085,.113+.774*v);
          return [x*1.002,y,z*1.002];
        });
      }
    }
    // Настоящая изнанка купола. Кромка отливки и внутренняя поверхность
    // соединены с козырьком, на них опираются шесть текстильных лент.
    const lining=skin(h,offwhite,lite?32:64,lite?8:15,(u,v)=>{
      const k=cos(v*PI*.5);
      return [1.435*sin(u*tau)*k,.263+1.955*sin(v*PI*.5),1.713*cos(u*tau)*k];
    },true,true);
    tint(lining,(u,v)=>.672-.391*ease(.08,.82,v)+.048*sin(6*tau*u)*(1-v));
    skin(h,offwhite,lite?42:77,lite?1:3,(u,v)=>{
      const [x,y,z]=brim(u,1);
      return [1.435*sin(u*tau)*(1-v)+v*x,.263*(1-v)+v*(y-.068),1.713*cos(u*tau)*(1-v)+v*z];
    },true);
    const band=(u,v)=>{
      const a=tau*u;
      return [(1.317+.053*v)*sin(a),.094+.404*v+.036*cos(a*2), (1.552+.067*v)*cos(a)];
    };
    skin(h,graphite,lite?40:76,2,band,true);
    line(h,carbon,along(t=>band(t,0),40,true),.035,48,true);
    if(!lite){
      const liningEdge=(u,v)=>{
        const [x,y,z]=band(.578+.844*u,v);
        return [.972*x,y+.021,z*.971];
      };
      skin(h,binding,42,3,liningEdge);
      for(const row of [.143,.857])line(h,flax,along(t=>liningEdge(t,row),31),.006,65,false,true);
    }
    for(let i=0;i<6;i++){
      const angle=tau*(i+.5)/6,st=sin(angle),ct=cos(angle);
      const strapPoint=(u,v)=>{
        const p=v*PI/2,f=(u-.5)*.242;
        return [1.347*st*cos(p)+ct*f,.341+(1.51+.009*i)*sin(p),1.582*ct*cos(p)-st*f];
      };
      const woven=skin(h,strap,2,lite?9:17,strapPoint);
      tint(woven,(u,v)=>.75+.515*sin(PI*u)-.494*v);
      if(!lite)for(const edge of [.106,.894]){
        const hem=t=>{const [x,y,z]=strapPoint(edge,t*.81);return [x-.008*st,y-.006,z-.008*ct];};
        line(h,carbon,along(hem,10),.011,13);
        const seam=t=>{
          const [x,y,z]=strapPoint(edge<.4?.219:.781,t*.81);
          const f=sin(t*1.21);
          return [x-.008*st,y-.016*f,z-.008*ct];
        };
        line(h,velvet,along(seam,16),.006,27,false,true);
      }
      const lug=group(h,1.36*st,.383,1.609*ct);lug.rotation.y=angle;
      box(lug,carbon,0,0,0,.323,.224,.19,lite?0:.027);
      box(lug,gun,0,.055,-.095,.252,.031,.023);
      if(!lite){
        cyl(lug,gun,0,-.041,-.108,.048,.042,.053,16).rotation.x=PI*.5;
        cyl(lug,graphite,0,-.041,-.128,.024,.021,.024,6).rotation.x=PI*.5;
      }
    }
    cyl(h,rubber,0,1.897,0,.266,.108,.267,24);
    cyl(h,carbon,0,1.84,0,.201,.026,.173,24);
    cyl(h,steelBlue,0,1.82,0,.116,.016,.116,18);
    if(!lite){
      cyl(h,gun,0,1.805,0,.059,.018,.062,24);
      cyl(h,carbon,0,1.792,0,.028,.016,.028,6);
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        box(h,binding,.147*sin(a),1.826,.147*cos(a),.024,.012,.034).rotation.y=a;
      }
    }
    box(h,graphite,0,.24,-1.69,.99,.38,.28,.09);
    const wheel=group(h,0,.24,-1.865);wheel.rotation.x=PI/2;
    cyl(wheel,rubber,0,0,0,.202,.152,.2,28);
    cyl(wheel,graphite,0,-.083,0,.16,.03,.16,26);
    for(let i=0;i<18;i++){
      const a=tau*i/18;
      box(wheel,graphite,.2*sin(a),0,.2*cos(a),.018,.142,.022).rotation.y=a;
    }
    // Номер места выдачи нанесён по кривизне купола.
    const mark=label(h,'№ 04',0,0,0,.57,.181,'#203c43','#e3e5dc');
    h.remove(mark);mark.geometry.dispose();
    skin(h,mark.material,18,5,(u,v)=>{
      const [x,y,z]=shellPoint((u-.5)*.064,.086+.057*v);
      return [x,y,z+.004];
    });
  }

  // Изолирующие чашки с уплотнительным валиком, осью шарнира и раздвижной дужкой.
  function earmuffs(){
    const pair=group(phones.body,.48,.008,-1.69);pair.rotation.y=.27;
    phones.contact(pair,0,.009,0,4.18,2.67,.43);
    for(const s of [-1,1]){
      const swivel=group(pair,s*1.491,1.07,.143);
      swivel.userData.dynamic=true;pivots.push({s,swivel});
      const cup=group(swivel,-s*.676,-.112,-.143);
      cup.rotation.order='YXZ';cup.rotation.y=-s*.21;cup.rotation.z=s*.16;
      phones.contact(pair,s*.84,.012,.02,1.98,2.07,.8);
      const shell=(material,profile,wrinkle=false)=>{
        skin(cup,material,wrinkle&&!lite?80:42,profile.length-1,(u,v,i)=>{
          const a=tau*u,[d,r]=profile[i],l=r*(1+(wrinkle?.0045*sin(37*a+sin(a*7))*sin(PI*v):0));
          return [s*d,-sin(a)*l,cos(a)*l*.809];
        },true,s<0);
      };
      shell(turquoise,[[-.027,.861],[.05,.867],[.18,.864],[.23,.84],[.392,.748],[.517,.6],[.594,.43],[.64,.21],[.65,.002]]);
      if(!lite){
        shell(steelBlue,[[.131,.866],[.143,.87],[.158,.867]]);
        shell(turquoise,[[.411,.728],[.431,.717],[.446,.699]]);
      }
      shell(steelBlue,[[-.06,.852],[-.045,.874],[.017,.877],[.039,.866]]);
      shell(cyan,[[.064,.864],[.08,.87],[.096,.863]]);
      shell(graphite,[[-.244,.845],[-.228,.874],[-.192,.888],[-.085,.891],[-.064,.886],[-.041,.867],[-.035,.836]]);
      shell(gun,[[-.124,.891],[-.11,.895],[-.1,.891]]);
      shell(darkFoam,[[-.20,.819],[-.226,.877],[-.295,.9],[-.395,.912],[-.49,.89],[-.558,.84],[-.593,.755],[-.591,.67],[-.562,.61],[-.489,.565],[-.36,.533],[-.222,.552]],true);
      shell(carbon,[[-.23,.558],[-.219,.411],[-.206,.001]]);
      const pivot=group(cup,s*.638,0,0);
      cyl(pivot,graphite,0,0,0,.196,.1,.196,24).rotation.z=PI/2;
      flatPin(pivot,s*.068,0,0,.111,s);
      // Стальные полозья идут из обивки через направляющую к оси.
      const rail=group(pair,s*1.41,2.09,.009);rail.rotation.z=s*.34;
      box(rail,chrome,0,-.062,0,.105,.74,.176,.027);
      box(rail,graphite,0,-.395,0,.136,.164,.26,.033);
      box(rail,gun,0,.065,0,.19,.228,.412,.035);
      box(rail,carbon,0,.136,0,.198,.177,.439,.052);
      for(let j=0;j<4;j++)box(rail,graphite,0,-.039-.049*j,.09,.067,.012,.013);
      if(!lite){
        flatPin(rail,s*.094,.071,0,.058,s);
        flatPin(rail,s*.074,-.39,0,.051,s);
        for(let j=0;j<8;j++)box(rail,gun,.054*s,-.064-.036*j,0,.011,.014,.134);
      }
      const wire=[[1.532,1.714,0],[1.635,1.577,.05],[1.66,1.415,.129],[1.494,1.099,.14]];
      line(pair,chrome,wire.map(([x,y,z])=>[s*x,y,z]),.048,13);
      line(pair,gun,wire.map(([x,y,z])=>[s*x,y,z-.063]),.026,13);
    }
    const arch=(t,r,z)=>{
      const a=2.432*(t-.5);
      return [sin(a)*(1.43+r),1.742+cos(a)*(1.44+r),z];
    };
    skin(pair,darkFoam,lite?16:24,lite?38:64,(u,v)=>{
      const a=tau*u,r=.143*(1+.024*sin(117*v)*sin(PI*v));
      return arch(v,r*cos(a),.259*sin(a));
    },true);
    for(const s of [-1,1]){
      if(!lite)line(pair,strap,along(t=>arch(t,-.074,.226*s)),.017,56);
      line(pair,carbon,along(t=>arch(t,.007,.255*s)),.019,36);
      line(pair,gun,along(t=>arch(t,.084,.219*s)),.009,53,false,true);
    }
  }

  // Бесцветный щиток с двумя зонами кривизны. Блик зависит от положения глаза.
  function glasses(){
    const g=group(visor.body,.012,-.003,1.688);
    g.rotation.y=-.235;
    const lens=mat(0xb7e6f4,.16,.073,{...two,transparent:true,opacity:.242,depthWrite:false,envMapIntensity:1.51});
    lens.forceSinglePass=true;
    if(!lite){
      // Два продолговатых отражателя фотостудии и затухание по Френелю.
      // Дешевле, чем повторная отрисовка всей сцены в буфер преломления.
      lens.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 Vglass=normalize(vViewPosition);
          vec3 dirGlass=inverseTransformDirection(reflect(-Vglass,normal),viewMatrix);
          float angleGlass=1.0-clamp(abs(dot(Vglass,normal)),0.0,1.0);
          float fresnelGlass=pow(angleGlass,4.0);
          vec2 studioUv=dirGlass.xy/max(0.13,abs(dirGlass.z));
          float stripA=(1.0-smoothstep(0.033,0.085,abs(studioUv.x-.82-.31*studioUv.y)))
              *(1.0-smoothstep(.37,.445,abs(studioUv.y+.285)));
          float stripB=(1.0-smoothstep(.075,.16,abs(studioUv.x+.69-.127*studioUv.y)))
              *(1.0-smoothstep(.30,.514,abs(studioUv.y+.092)));
          float reflection=(stripA+.57*stripB)*smoothstep(.2,.52,dirGlass.z);
          diffuseColor.a=clamp(.13+.44*angleGlass+.45*fresnelGlass+.36*reflection,.105,.935);
          outgoingLight=outgoingLight*vec3(.69,.86,.992)
              +vec3(1.34,1.625,1.80)*reflection+vec3(.81,1.305,1.64)*fresnelGlass;
          #include <opaque_fragment>
        `);
      };
    }
    const edge=mat(0xd0e9f4,.41,.137,{...two,transparent:true,opacity:.7,depthWrite:false});
    edge.forceSinglePass=true;
    const bridge=mat(0x10727d,.077,.29,finish(polymer,.22));
    visor.contact(g,0,.008,.38,4.25,2.5,.34);visor.contact(g,0,.011,.653,3.8,1.1,.4);
    const pane=(u,v)=>{
      const a=u*2-1,b=abs(a),top=1.078-.151*a*a-.048*crest(a,.27);
      const bottom=.075+.165*pow(a,6)+.52*crest(a,.144)-.049*crest(b-.426,.247);
      const x=a*(1.546-.104*(1-v));
      return [x,bottom+(top-bottom)*v,.986-.505*pow(a,2)-.102*(1-v)+.061*sin(PI*v)-.125*pow(a,8)];
    };
    skin(g,lens,lite?38:92,lite?8:18,pane);
    // Полированная кромка линзы, верхний двухкомпонентный обод с мягким вкладышем.
    line(g,edge,along(u=>pane(u,0),62),.022,72);
    if(!lite)line(g,pearls,along(u=>{const [x,y,z]=pane(u,0);return [x,y+.016,z-.027];},58),.006,76);
    const rail=(u,v)=>{
      const [x,y,z]=pane(v,1),a=tau*u;
      return [x, y+.014+.076*pow(abs(sin(a)),.789)*Math.sign(sin(a)),
        z-.029+.08*cos(a)];
    };
    skin(g,graphite,lite?10:16,54,rail,true);
    line(g,bridge,along(t=>rail(.235,.021+.958*t),48),.027,58);
    line(g,cyan,along(t=>rail(.039,.022+.956*t),36),.015,54);
    const nose=t=>pane(.379+.242*t,0);
    line(g,rubber,along(nose,24),.064,34);
    line(g,bridge,along(t=>{const [x,y,z]=nose(t);return [x,y,z+.046];}),.031,29);
    for(const s of [-1,1]){
      const cup=group(g,s*.219,.291,.738);
      cup.rotation.z=s*.48;
      box(cup,bridge,0,.018,0,.133,.372,.128,.057);
      line(cup,bridge,[[0,.106,0],[0,.164,.073],[0,.169,.145]],.061,8);
      if(!lite)for(let k=0;k<5;k++)box(cup,rubber,0,k*.041-.103,-.057,.095,.013,.024);
      // Боковая панель и ось складывания соединены с ободом.
      const fixed=point(pane(s>0?1:0,1));
      const axis=fixed.clone().sub(point(pane(s>0?1:0,0))).normalize();
      const pin=group(g,...fixed.toArray()),bracket=group(pin,-fixed.x,-fixed.y,-fixed.z);
      pin.userData.dynamic=true;temples.push({s,pin,axis});
      const outer=(u,v)=>{
        const [x,y,z]=pane(s>0?1:0,v);
        return [x+s*(.105*sin(PI*u)-.062*u),y+.454*ease(.026,.99,u)*(1-v)-.079*u*v,z-.864*u];
      };
      skin(bracket,lens,lite?9:22,lite?4:9,outer,false,s===1);
      for(const row of [0,1])line(bracket,edge,along(u=>outer(u,row)),.024,14);
      line(bracket,edge,along(t=>outer(0,t),11),.029,12);
      line(bracket,edge,along(t=>outer(1,t),6),.022,8);
      for(let i=0;i<5;i++){
        const d=.167+i*.125;
        line(bracket,edge,along(v=>outer(d,.155+.578*v),5),.011,6);
      }
      const hinge=group(g,s*1.52,.869,.331);
      box(hinge,graphite,0,0,-.045,.159,.229,.235,.051);
      cyl(hinge,gun,0,.012,0,.081,.239,.081,18);
      cyl(hinge,chrome,0,.141,0,.072,.022,.069,16);
      cyl(hinge,graphite,0,.154,0,.035,.01,.036,6);
      flatPin(hinge,s*.094,.005,-.05,.068,s);
      if(!lite){
        for(let i=0;i<4;i++){
          cyl(hinge,chrome,0,.042*i-.078,0,.084,.013,.084,18);
        }
      }
      const armPath=[[1.518,.891,.274],[1.624,.862,.104],[1.614,.829,-.268],[1.533,.77,-.514],
        [1.357,.659,-.858],[1.239,.487,-1.035],[1.138,.224,-1.189],[1.056,.019,-1.269]];
      const arm=new T.CatmullRomCurve3(armPath.map(([x,y,z])=>point([s*x,y,z])));
      const temple=(u,t)=>{
        const a=tau*u,b=Math.max(0,(t-.966)/.034),taper=sqrt(Math.max(0,1-b*b));
        const p=arm.getPoint(t),d=arm.getTangent(t);
        const radial=new T.Vector3(1,0,0).cross(d).normalize(),lateral=d.clone().cross(radial);
        const thickness=.059+.018*ease(.22,.74,t),w=.092+.031*crest(t-.36,.28)-.023*ease(.5,.8,t);
        p.addScaledVector(radial,sin(a)*w*taper).addScaledVector(lateral,cos(a)*thickness*taper);
        if(t>.85)p.y=Math.max(.004,p.y-.016*ease(.85,.985,t));
        return p.toArray();
      };
      skin(bracket,graphite,lite?8:14,lite?10:24,(u,t)=>temple(u,t*.552),true);
      skin(bracket,bridge,lite?8:14,lite?12:26,(u,t)=>temple(u,.552+t*.448),true);
      line(bracket,cyan,along(t=>temple(s>0?.989:.51,.036+.512*t),14),.016,16);
      visor.contact(g,s*1.073,.012,-1.19,.721,.792,.46);
      if(!lite)for(let i=0;i<8;i++){
        const t=.621+i*.042;
        line(bracket,steelBlue,along(u=>temple(u,t),14,true),.005,14,true);
      }
    }
  }

  // Швы построены по форме заготовок. Ладонь и фаланги сминаются по-разному.
  function glove(top) {
    const s=top?1:-1;
    const g=group(top?leatherGlove.body:root,top?3.29:3.47,top?.782:.282,top?-.338:.29);
    g.rotation.y=top?-.163:-.126;
    const skinColor=top?ochre:glovePalm;
    const lower=group(root,g.position.x,0,g.position.z);
    lower.rotation.y=g.rotation.y;
    if(top)leatherGlove.contact(lower,0,.008,0,3.54,6.32,.56);
    else{
      shadow(lower,0,.008,0,3.54,6.32,.56);
      shadow(lower,.09,.014,.13,2.77,5.87,.69);
      shadow(lower,.8,.013,-.225,1.56,2.731,.55);
    }
    const count=lite?18:44,rng=seeded(top?3154:1079);
    const sgnPow=(n,k)=>Math.sign(n)*pow(abs(n),k);
    const width=z=>.934+.127*crest(z+2.10,.618)-.16*crest(z+.904,.371)-.134*ease(.576,.909,z);
    // Свободный край верхней краги провисает за манжетой нижней.
    const sag=z=>.014*cos(z*2.7)+.018*sin(z*11)*crest(z+.716,.369)
      -(top?.248*pow(Math.max(0,(-z-1.355)/.665),2):0);
    const thickness=z=>.239-.041*crest(z+.87,.32)+.03*crest(z,.56)-.16*ease(.601,.914,z);
    const cuff=-2.02, end=.918;
    const fold=(x,z)=>{
      const w=z+.883+.066*sin(x*3.31)+.053*x;
      const t=crest(w,.391);
      return t*(.042*sin(22*w+1.6*x)-.053*crest(w-.062,.06)+.011*sin(37*w))
        +.022*crest(z+.325,.51)*sin(20*x-2*z)+.011*sin(5*z+7*x);
    };
    const sleeve=(u,z,lin=0)=>{
      const x=sgnPow(cos(u*tau),.722),y=sgnPow(sin(u*tau),.722);
      const gathers=(y>0?1:.36)*fold(x,z);
      const fingers=.015*ease(.09,.55,z)*cos(14*x+2*z);
      const welt=crest(z+.912,.394)*.037*sin(x*16+z*24);
      const corner=crest(z-cuff,.57)*(.035*sin(3*x)+.035*cos(7*x));
      return [x*(width(z)-lin+welt),sag(z)+y*(thickness(z)+gathers+fingers-lin),z+corner];
    };
    const surface=(x,z,bias=0)=>{
      const a=Math.acos(sgnPow(T.MathUtils.clamp(x/width(z),-1,1),1/.722));
      const p=sleeve(a/tau,z);p[1]+=bias;return p;
    };
    const segments=lite?25:59;
    const hand=skin(g,skinColor,count,segments,(u,v)=>sleeve(u,cuff+(end-cuff)*v),true);
    tint(hand,(u,v,x,y,z)=>{
      const wrist=crest(z+.9,.432),bend=fold(x,z);
      const seat=top?.74+.26*ease(-.27,.13,y):.26+.74*ease(-.27,.13,y);
      const exposed=top?1:.48+.52*ease(.72,1.159,x);
      const wear=.1*sin(z*3+2*x)+.106*sin(16*x+z*7)+.031*sin(11*z-24*x);
      return Math.max(.22,(.89+wear-.29*wrist+1.78*bend+.24*abs(x))*seat*exposed);
    });
    const cuffLine=z=>along(t=>sleeve(t,z,-.006),count,true);
    const lip=(u,v)=>{
      const z=cuff+.714*v, w=1-ease(.01,.22,v);
      const [x,y,t]=sleeve(u,z,.068+.048*w);
      return [x,y,t-w*(winter?.122:.05)];
    };
    const inside=skin(g,winter?canvas:velvet,count,8,lip,true,true);
    tint(inside,(u,v)=>.035+.75*exp(-14*v));
    skin(g,edging,count,2,(u,v)=>{
      const [x,y,z]=lip(u,1);
      return [x*(1-v),y*(1-v),z+.22*v];
    },true,true);
    skin(g,skinColor,count,2,(u,v)=>{
      const [x,y,z]=sleeve(u,end);
      return [x*(1-v),y*(1-v),z-.06*v];
    },true);
    const rolled=(u,v)=>{
      const [x,y,z]=sleeve(u,cuff,.121*v);
      return [x,y,z-(winter?.118:.05)*v-.059*sin(v*PI)-.015*cos(tau*13*u+2*v)];
    };
    const piping=skin(g,winter?canvas:velvet,lite?28:80,6,rolled,true,true);
    tint(piping,(u,v)=>.69+.118*sin(13*tau*u+2*v)+.14*sin(v*PI));
    // Тонкий ворс опирается на сам подворот. Его профиль остаётся и в лёгкой версии.
    if(winter&&!lite){
      const pos=[],rgb=[];
      for(let j=0;j<800;j++){
        const u=rng(),a=tau*u, h=.023+.048*rng();
        const [x,y,z]=rolled(u,.17+.75*rng()),drift=.025*rng();
        const endX=x+cos(a)*h+sin(a)*drift,endY=y+sin(a)*h-cos(a)*drift;
        const w=.0038+.0044*rng(),l=.42+.53*rng();
        pos.push(x-w*sin(a),y+w*cos(a),z+.011, x+w*sin(a),y-w*cos(a),z+.011,
          endX,endY,z-.04*rng());
        rgb.push(l*.69,l*.51,l*.33, l*.69,l*.51,l*.33, l,l*.9,l*.71);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.computeVertexNormals();
      mesh(g,geo,nap);
    }
    for(const dir of [0,.5]){
      const path=along(v=>sleeve(dir,cuff+v*(.675-cuff)));
      line(g,suede,path,.022,30);
    }
    line(g,binding,cuffLine(cuff),.043,42,true);
    line(g,edging,cuffLine(cuff+.125),.012,42,true);
    line(g,flax,cuffLine(cuff+.19),.008,65,true,true);
    line(g,suede,cuffLine(-.944),.021,42,true);
    line(g,flax,cuffLine(-.866),.008,56,true,true);
    if(!lite){
      const strapSeam=along(t=>surface((t-.5)*1.47,-1.043+.045*sin(t*4.5),.004));
      line(g,edging,strapSeam,.012,32);
      line(g,flax,along(t=>surface((t-.5)*1.47,-1.091+.05*sin(t*4.5),.008)),.008,23,false,true);
    }
    // Усиление ладони повторяет форму нижней стороны и становится видно в витрине.
    if(top){
      const pad=(u,v)=>{
        const x=.757*sgnPow(cos(u*tau),.613)*v;
        const z=-.083+.574*sgnPow(sin(u*tau),.667)*v+.073*cos(3*x)+.101*x;
        const bend=crest(z-.125-.13*x,.043)+.86*crest(z-.271-.13*x,.031);
        const a=Math.acos(sgnPow(T.MathUtils.clamp(x/width(z),-1,1),1/.722));
        const p=sleeve(1-a/tau,z);
        p[1]-=.078-.022*bend-.052*ease(.813,1,v);
        return p;
      };
      const grip=skin(g,glovePalm,lite?25:47,lite?8:16,pad,true,true);
      tint(grip,(u,v,x,y,z)=>.765+.137*sin(16*z)+.115*sin(9*x+5*z)+.296*v);
      line(g,edging,along(t=>pad(t,.972),38,true),.014,54,true);
      line(g,flax,along(t=>pad(t,.882),38,true),.009,53,true,true);
      if(!lite)line(g,flax,along(t=>pad(t,.785),38,true),.007,52,true,true);
    }
    // Накладка на тыле с мягкой фаской и строчкой по периметру.
    const patch=(u,v)=>{
      const x=.836*sgnPow(cos(tau*u),.573)*v;
      const z=-.08+.403*sgnPow(sin(tau*u),.729)*v+.113*x*x+.034*sin(6*x)*v;
      return surface(x,z,.065+.014*sin(11*x+6*z)-.05*ease(.858,1,v));
    };
    const inset=skin(g,suede,lite?28:48,lite?8:16,patch,true);
    tint(inset,(u,v,x,y,z)=>.62+.69*pow(v,3)+.26*crest(x+z,.34)+.18*sin(22*x-3*z));
    line(g,edging,along(t=>patch(t,.977),34,true),.014,54,true);
    line(g,flax,along(t=>patch(t,.885),42,true),.009,58,true,true);
    if(!lite)line(g,flax,along(t=>patch(t,.771),42,true),.006,54,true,true);
    for(let n=0;n<4;n++){
      const len=[1.54,1.711,1.518,1.163][n];
      const px=[-.666,-.207,.235,.646][n], r=[.221,.219,.205,.18][n];
      const bend=(u,f)=>{
        const k=f+.022*sin(PI*n*.67+tau*u)+.014*cos(7*u);
        return crest(k-.454,.032)+.69*crest(k-.717,.031)+.31*crest(k-.365,.028);
      };
      const finger=(u,f)=>{
        const k=bend(u,f),z=.536+f*len;
        const scale=sqrt(Math.max(0,1-pow(Math.max(0,(f-.837)/.163),2)));
        const turn=.021*sin(PI*(f+.22*n))-.03*ease(.26,1,f);
        const x=px*(1+.138*f)+(.986-.135*k-.076*f)*r*scale*sgnPow(cos(u*tau),.792)+turn;
        const arch=top?-(.112+.039*sin(n*3))*ease(.191,1,f):-.037*ease(.61,1,f);
        const wrinkle=(.012*sin(f*46+u*tau)+.008*cos(f*21+u*3*tau))*crest(f-.52,.4);
        const y=-.015-.059*f+.049*sin(f*PI)+arch+((1-.205*k-.089*f)*r*scale+wrinkle)*sgnPow(sin(u*tau),.77);
        return [s*x,y,z];
      };
      const pad=skin(g,skinColor,lite?12:24,lite?22:47,finger,true,s===-1);
      tint(pad,(u,f)=>Math.max(.25,(.59+.47*sin(u*tau)+.04*sin(44*f+14*u))
        *(1.13-.53*bend(u,f)+.091*sin(15*u+14*f))*(top?1:.52+.48*ease(.18,.57,f))));
      if(top&&!lite){
        // Дополнительная накладка на стороне захвата с вдавленной строчкой.
        const tab=(u,v)=>{
          const a=.75+.157*sgnPow(cos(u*tau),.688)*v;
          const f=.62+.271*sgnPow(sin(u*tau),.69)*v;
          const p=finger(a,f);
          p[1]-=.032-.023*ease(.683,1,v);return p;
        };
        skin(g,suede,25,10,tab,true,true);
        line(g,flax,along(t=>tab(t,.793),24,true),.006,19,true,true);
      }
      const path=along(t=>t<.5?finger(0,2*t):finger(.5,2-2*t),34);
      line(g,edging,path,.017,42);
      for(const u of [.085,.415])line(g,flax,along(t=>finger(u,.056+.921*t),lite?12:38),.007,19,false,true);
      if(!lite){
        // Тонкие вставки в развилках пальцев.
        for(const shift of [0,.5]){
          const inset=skin(g,suede,5,21,(a,b)=>{
            const [x,y,z]=finger(shift+(a-.5)*.136,.055+.791*b);
            return [x+(shift?-.006:.006)*s,y,z];
          },false,s===-1);
          tint(inset,(u,v)=>.47+.46*ease(.13,.83,v));
        }
      }
    }
    const thumb=(u,v)=>{
      const a=v*PI/2;
      const scale=sqrt(Math.max(0,1-pow(Math.max(0,(v-.804)/.196),2)));
      const r=.286*scale*(1-.27*v-.089*crest(v-.451,.077)), dx=r*cos(u*tau);
      return [s*(-.613-.586*sin(a)+dx),-.032-.021*v+.835*r*sin(u*tau)-(top?.204:.05)*v*v,-.641+1.539*v+.474*dx*cos(a)];
    };
    const thumbPad=skin(g,skinColor,lite?14:22,lite?20:32,thumb,true,s===-1);
    tint(thumbPad,(u,v)=>.751+.293*sin(u*tau)-.198*crest(v-.45,.079));
    line(g,suede,along(t=>thumb(.5,t),14),.018,18);
    line(g,flax,along(t=>thumb(.419,t*.94),16),.008,21,false,true);
    const badge=(u,v)=>surface(1.133*(u-.5),-1.728+.39*v,.023);
    skin(g,binding,18,8,badge);
    if(top){
      // Вшитая этикетка повторяет изгиб манжеты.
      const id=label(g,'09 / L',0,0,0,.743,.202,'#ffdea2','#392b24');
      const badgeMat=id.material;
      g.remove(id);id.geometry.dispose();
      skin(g,badgeMat,12,5,(u,v)=>surface(.615*(u-.5),-1.438-.193*v,.031));
      for(const v of [.085,.915])line(g,flax,along(t=>badge(t,v)),.008,16,false,true);
      for(const u of [.097,.903]){
        const [x,y,z]=badge(u,.5);
        const knob=group(g,x,y,z);
        knob.rotation.x=-.19;knob.rotation.z=-x*.22;
        cyl(knob,gun,0,.007,0,.055,.015,.057,16);
        cyl(knob,gold,0,.017,0,.038,.012,.048,16);
      }
    }
  }

  // Съёмный выставочный ярлык. Кольцо остаётся на шнуре, подвес движется вокруг цапфы.
  function ticket(){
    const cord=group(phones.body,.48,3.187,-1.69);cord.rotation.y=.27;
    const lace=[[.048,-.427,.253],[.011,-.11,.253],[0,.04,.274],
      [0,.151,.078],[0,.089,-.24],[.026,-.126,-.168],[.048,-.427,.212]];
    line(cord,edging,lace,.016,34);
    const eye=mesh(cord,new T.TorusGeometry(.049,.013,7,18),gold,.048,-.443,.234);
    eye.rotation.y=PI/2;eye.castShadow=false;
    const card=group(cord,.048,-.482,.23);card.userData.dynamic=true;
    mesh(card,new T.TorusGeometry(.049,.012,6,16),gold);
    if(winter){
      // Двухсторонняя эмалевая вставка. Вращение меняет отсвет на гравировке.
      const star=group(card,0,-.331,0),crystal=new T.Shape();
      cyl(star,steelBlue,0,0,0,.285,.044,.285,48).rotation.x=PI/2;
      mesh(star,new T.TorusGeometry(.282,.027,lite?6:10,lite?38:64),gold);
      for(const s of [-1,1])mesh(star,new T.TorusGeometry(.242,.007,5,46),chrome,0,0,s*.023);
      for(let i=0;i<6;i++) {
        const a=tau*i/6;
        for(const [x,y] of [[.009,.016],[.009,.084],[.068,.143],[.057,.154],[.009,.107],[.009,.205],
          [-.009,.205],[-.009,.107],[-.057,.154],[-.068,.143],[-.009,.084]]) {
          crystal[i===0&&y===.016?'moveTo':'lineTo'](x*cos(a)-y*sin(a),x*sin(a)+y*cos(a));
        }
      }
      crystal.closePath();
      mesh(star,new T.ExtrudeGeometry(crystal,{depth:.059,bevelEnabled:!lite,bevelSegments:1,
        bevelSize:.0034,bevelThickness:.004}),pearls,0,0,-.0295);
      cyl(star,gold,0,0,0,.048,.077,.048,6).rotation.x=PI/2;
      if(!lite){
        // Насечка по ободу, один вызов рендера.
        skin(star,gun,216,1,(u,v)=>{
          const a=u*tau,r=.303+.008*cos(54*a);
          return [r*cos(a),r*sin(a),(v-.5)*.021];
        },true);
      }
    }else{
      box(card,canvas,0,-.313,0,.526,.634,.025,.012);
      mesh(card,new T.TorusGeometry(.044,.014,6,16),gun,0,-.061,.014);
      label(card,'СИЗ',0,-.315,.015,.458,.235,'#153f45','#ffe0a3');
      box(card,turquoise,0,-.558,0,.531,.067,.028);
    }
    card.traverse(part=>{if(part.isMesh||part.isInstancedMesh)part.castShadow=false;});
    swing=t=>{
      const gust=sin(.48*t+.7);
      card.rotation.x=.066+.092*sin(1.48*t)+.014*sin(t*2.93);
      card.rotation.y=-.197+.341*sin(.976*t)+.071*sin(t*2.134)+.165*gust;
      card.rotation.z=(.061+.028*gust)*sin(1.487*t+.31);
    };
    animate(t=>{lastSwing=t;if(!showcase)swing(t);});
    swing(0);
  }
  // Витринный показ. Кадр однозначно задан временем, включая перемотку и возврат в урок.
  // Все углы отсчитываются от реальной оси детали, стоп-кадр не зависит от предыстории.
  const duration=31;
  const stages=[
    [0,'Комплект на смену'],[1,'Перчатки · усиление ладони'],[8,'Очки · дужки и обзор'],
    [15,'Наушники · прилегание'],[22,'Каска · внутренние ленты'],[30,'Проверка комплекта']
  ];
  // Метки камеры. Время, центр кадра (x, y, z), дистанция, азимут и угол подъёма.
  const track=[
    [0,0,1.14,0,15.77,-.064,.541],
    [.82,0,1.14,0,15.77,-.064,.541],
    [2.78,3.481,2.214,-.125,7.56,.589,.764],
    [4.57,3.406,2.396,-.09,7.66,.431,1.01],
    [5.82,3.501,2.296,.11,7.387,.19,1.084],
    [6.91,3.331,1.932,-.09,8.59,.316,.842],
    [7.95,1.721,.872,.875,10.05,.456,.63],
    [9.58,.136,1.867,1.875,5.801,-.398,.349],
    [11.4,.136,2.024,2.012,5.39,.102,.592],
    [13.1,.766,2.094,2.37,3.986,.763,.323],
    [14.03,.236,1.39,1.924,6.53,.614,.454],
    [15,.098,1.328,.003,8.833,.362,.613],
    [16.95,.49,2.422,-1.422,6.83,.347,.188],
    [18.47,.38,2.486,-1.319,6.49,-.71,.315],
    [19.9,.584,3.309,-1.215,4.489,-.173,.132],
    [21.21,.207,2.073,-1.409,7.724,.056,.355],
    [22.05,-1.37,1.679,-.708,10.144,-.064,.514],
    [23.68,-3.19,2.878,-.564,7.71,-.423,.404],
    [25.48,-3.264,3.056,-.505,8.927,-.181,.472],
    [26.71,-3.228,3.067,-.535,8.713,.224,.364],
    [27.67,-3.25,2.99,-.502,8.973,.324,.426],
    [29.06,-2.974,1.961,-.601,9.79,.037,.617],
    [30.74,0,1.14,0,15.77,-.064,.541],
    [duration,0,1.14,0,15.77,-.064,.541]
  ];
  // Ограниченные касательные предотвращают рывки и перелёт за точку наблюдения.
  const tangents=track.map((row,i)=>row.map((v,j)=>{
    if(i===0||i===track.length-1)return 0;
    const prev=track[i-1],next=track[i+1];
    const a=(v-prev[j])/(row[0]-prev[0]),b=(next[j]-v)/(next[0]-row[0]);
    return a*b>0?2*a*b/(a+b):0;
  }));
  function viewAt(t){
    let k=0;
    while(k<track.length-2&&t>track[k+1][0])k++;
    const a=track[k],b=track[k+1],step=b[0]-a[0];
    const u=T.MathUtils.clamp((t-a[0])/step,0,1),v=1-u;
    const f=j=>a[j]*v*v*(1+2*u)+b[j]*u*u*(1+2*v)
      +step*(tangents[k][j]*u*v*v-tangents[k+1][j]*v*u*u);
    return {target:[f(1),f(2),f(3)],distance:f(4),azimuth:f(5),elevation:f(6)};
  }
  function sample(t){
    const show=(a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t));
    showcase=t>0&&t<duration;
    swing(showcase?t+1.23*show(17,19.93,20.72,22):lastSwing);
    const held=show(1,2.73,6.43,7.903);
    const palm=show(2.582,4.66,5.66,6.902);
    leatherGlove.turn(1.62*held,.146*held,.099*held,
      -.185*held+.094*palm,-.153*held,-.088*held-2.955*palm);
    const glasses=show(8,9.775,13.286,14.8);
    const turn=show(9.23,11.02,12.79,14.546);
    visor.turn(1.362*glasses,0,.319*glasses,.15*turn,.283*glasses-.321*turn,-.074*turn);
    for(const {pin,s,axis} of temples){
      const offset=s>0?.33:0;
      pin.quaternion.setFromAxisAngle(axis,s*.674*show(9.79+offset,11.35+offset,11.96+offset,13.47+offset));
    }
    const audio=show(15,16.91,20.073,21.861),angle=show(16.61,18.403,19.293,21.352);
    phones.turn(.88*audio,.058*audio,.259*audio,-.052*audio,.182*audio-.178*angle,.043*angle);
    for(const {s,swivel} of pivots){
      const shift=s>0?.268:0;
      swivel.rotation.x=-.237*show(16.614+shift,17.844+shift,18.356+shift,19.946+shift);
    }
    const crown=show(22,23.763,28.533,30);
    const tilt=show(23.427,25.597,26.795,28.739);
    hardHat.turn(1.907*crown,-.102*crown,.134*crown,-1.963*tilt,-.173*tilt,0);
  }
  const cycle={duration,stages,view:viewAt(0),viewAt,sample};
  helmet();earmuffs();glasses();glove(false);glove(true);ticket();
  return {
    cycle,
    center:[0,1.08,-.03],azimuth:-.035,elevation:.598,
    detail:{name:'Крепление дужки',target:[1.287,.69,2.214],distance:2.55,azimuth:.904,elevation:.279},
    points:[
      {target:[3.454,.42,.204],distance:8.08,azimuth:.526,elevation:.979},
      {target:[.207,1.09,.126],distance:9.19,azimuth:.53,elevation:.55},
      {target:[-3.092,.746,-.268],distance:6.44,azimuth:-.235,elevation:.482}
    ]
  };
}
