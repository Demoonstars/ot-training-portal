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
  // Раскрой шкурок по месту: зерно не закручивается к центру радиальной выкройки.
  function unwrap(part,project){
    const {position,uv}=part.geometry.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,...project(
      position.getX(i),position.getY(i),position.getZ(i),uv.getX(i),uv.getY(i)));
    return part;
  }
  const leatherPanel=part=>unwrap(part,(x,y,z)=>[x*.327+.024*z,z*.569+.013*x]);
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
        const pore=h>.982?1:0;
        // Прожилки и фолликулы меняют и цвет, и наклон зерна.
        const fibre=lite?0:crest(sin(tau*4*v+3.1*sin(tau*u)+.36*warp[x]),.14)*(.2+.8*h);
        relief=.436*grain+.223*f+.119*h+.066*shade-.315*pore-.135*fibre;
        brightness=99+101*relief+27*h+14*shade-39*pore-12*fibre;
        tint=6*shade+4*(h-.5);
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
  const leather=atlas('hide',lite?96:288,3.32,1.88);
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
  const ochre=hide(0xb67938,.91),glovePalm=hide(0x935021,.94),suede=hide(0x3e3029,.995);
  const edging=hide(0x583215),gold=mat(0xe9aa44,.57,.316,finish(machine,.18));
  const flax=mat(0xe5bc79,0,.65,two),canvas=hide(0xffe6bc,.85,true);
  const turquoise=mat(0x007e89,.19,.276,finish(polymer,.105)),cyan=mat(0x37b1b1,.44,.27,two);
  const pale=mat(0xece7db,.045,.246,finish(polymer,.055)),offwhite=mat(0xdcd2bf,.05,.38,two);
  const steelBlue=mat(0x254557,.39,.273,two);
  const pearls=mat(0xc8e1e4,.41,.13,two);
  const strap=hide(0x68828c,.79,true);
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
    cyl(p,chrome,0,.017,0,.737*r,.022,.78*r,lite?16:24);
    cyl(p,graphite,0,.029,0,.31*r,.008,.31*r,6);
    if(!lite){
      cyl(p,gun,0,.035,0,.235*r,.004,.267*r,6);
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
  let showcase=false,lastSwing=0,swing,adjust,flex;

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
    const dome=skin(h,pale,lite?88:168,lite?18:39,shellPoint,true);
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
    line(h,steelBlue,along(t=>{const [x,y,z]=brim(t,1);return [x,y-.051,z];},64,true),.018,80,true);
    for(const s of [-1,1]){
      const rib=group(h,s*1.50,.444,-.20);
      box(rib,offwhite,.022*s,0,0,.137,.39,.69,.042);
      box(rib,pale,s*.07,.04,0,.114,.34,.61,.038);
      box(rib,rubber,s*.018,.193,0,.08,.02,.43,.009);
      // Проушины крепления, паз и рельеф на боковой грани.
      if(!lite){
        for(const z of [-.24,.24])box(rib,offwhite,.114*s,.005,z,.057,.283,.033,.011);
        box(rib,offwhite,.128*s,-.103,0,.045,.071,.503,.023);
        for(let i=0;i<5;i++)box(rib,offwhite,.131*s,.043,(i-2)*.079,.024,.141,.029);
      }
      for(const k of [-1,1]){
        const a=PI*.5+k*.69;
        const foot=group(h,s*1.498*sin(a),.326,1.764*cos(a));foot.rotation.y=s*a;
        // Прессованный переход от купола к поясу с наклонными рёбрами.
        const post=(u,v)=>{
          const w=.305-.119*v,y=.292*v;
          return [w*cos(u*tau),y,(.095-.064*v)*sin(u*tau)+.052-.064*v];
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
    const lining=skin(h,offwhite,lite?32:84,lite?8:15,(u,v)=>{
      const k=cos(v*PI*.5);
      return [1.435*sin(u*tau)*k,.263+1.955*sin(v*PI*.5),1.713*cos(u*tau)*k];
    },true,true);
    tint(lining,(u,v)=>.617-.343*ease(.08,.82,v)+.071*sin(6*tau*u)*(1-v));
    if(!lite){
      // Два ребра изнутри пресс-формы, со скруглёнными кромками.
      for(const row of [.143,.48])skin(h,offwhite,66,3,(u,v)=>{
        const a=tau*u,b=PI*(row+.022*v)/2,r=cos(b)-.014*sin(PI*v);
        return [1.435*sin(a)*r,.263+1.955*sin(b)-.009*sin(PI*v),1.713*cos(a)*r];
      },true,true);
    }
    skin(h,offwhite,lite?42:96,lite?1:3,(u,v)=>{
      const [x,y,z]=brim(u,1);
      return [1.435*sin(u*tau)*(1-v)+v*x,.263*(1-v)+v*(y-.068),1.713*cos(u*tau)*(1-v)+v*z];
    },true);
    const liner=group(h);liner.userData.dynamic=true;
    const band=(u,v)=>{
      const a=tau*u;
      return [(1.317+.053*v)*sin(a),.094+.404*v+.036*cos(a*2), (1.552+.067*v)*cos(a)];
    };
    skin(liner,graphite,lite?40:76,2,band,true);
    if(!lite){
      // Внутренний кант и формованная кромка закрывают торец несущего обруча.
      skin(liner,rubber,76,2,(u,v)=>{
        const [x,y,z]=band(u,0);
        return [(1-.034*v)*x,y-.012*sin(v*PI),z*(1-.034*v)];
      },true);
    }
    line(liner,carbon,along(t=>band(t,0),40,true),.035,48,true);
    if(!lite){
      const liningEdge=(u,v)=>{
        const [x,y,z]=band(.578+.844*u,v);
        const fold=sin(u*tau*27+v)*sin(PI*v)*.007;
        return [(.961+fold)*x,y+.009,z*(.961+fold)];
      };
      const edging=skin(liner,binding,94,5,liningEdge);
      unwrap(edging,(x,y,z,u,v)=>[u*4.5,v*.28]);
      for(const row of [.143,.857])line(liner,flax,along(t=>liningEdge(t,row),31),.006,65,false,true);
    }
    for(let i=0;i<6;i++){
      const angle=tau*(i+.5)/6,st=sin(angle),ct=cos(angle);
      const strapPoint=(u,v)=>{
        const p=v*PI/2,f=(u-.5)*.242;
        return [1.347*st*cos(p)+ct*f,.341+(1.51+.009*i)*sin(p),1.582*ct*cos(p)-st*f];
      };
      const woven=skin(h,strap,lite?2:4,lite?9:17,strapPoint);
      tint(woven,(u,v)=>.79+.67*sin(PI*u)-.437*v);
      unwrap(woven,(x,y,z,u,v)=>[u*.176,v*1.52]);
      if(!lite)for(const edge of [.106,.894]){
        const hem=t=>{const [x,y,z]=strapPoint(edge,t*.81);return [x-.008*st,y-.006,z-.008*ct];};
        line(h,carbon,along(hem,10),.011,13);
        const seam=t=>{
          const [x,y,z]=strapPoint(edge<.4?.219:.781,t*.81);
          const f=sin(t*1.21);
          return [x-.008*st,y-.016*f,z-.008*ct];
        };
        line(h,flax,along(seam,16),.006,27,false,true);
      }
      if(!lite){
        // Закрепка внахлёст на концах ремней.
        for(const cross of [-1,1])line(h,flax,along(t=>{
          const [x,y,z]=strapPoint(.5+cross*(t-.5)*.566,.071+t*.077);
          return [x-.012*st,y-.002,z-.012*ct];
        },6),.007,5,false,true);
      }
      const lug=group(h,1.36*st,.383,1.609*ct);lug.rotation.y=angle;
      box(lug,carbon,0,0,0,.323,.224,.19,lite?0:.027);
      box(lug,gun,0,.055,-.095,.252,.031,.023);
      if(!lite){
        // Внутренняя планка видна с изнанки поверх мягкой обкладки.
        box(lug,graphite,0,-.013,-.106,.302,.179,.046);
        box(lug,steelBlue,0,.048,-.139,.261,.031,.023);
        cyl(lug,gun,0,-.028,-.138,.052,.045,.056,16).rotation.x=PI*.5;
        cyl(lug,graphite,0,-.028,-.16,.025,.021,.025,6).rotation.x=PI*.5;
      }
    }
    cyl(h,rubber,0,1.897,0,.266,.108,.267,24);
    cyl(h,carbon,0,1.84,0,.201,.026,.173,24);
    cyl(h,turquoise,0,1.816,0,.121,.024,.115,28);
    mesh(h,new T.TorusGeometry(.181,.009,5,32),gold,0,1.824,0).rotation.x=PI/2;
    if(!lite){
      cyl(h,gun,0,1.805,0,.059,.018,.062,24);
      cyl(h,carbon,0,1.792,0,.028,.016,.028,6);
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        box(h,gun,.147*sin(a),1.822,.147*cos(a),.024,.012,.034).rotation.y=a;
      }
    }
    box(h,graphite,0,.129,-1.727,.99,.213,.412,.068);
    box(h,graphite,0,.241,-1.988,.409,.354,.152,.036);
    const wheel=group(h,0,.24,-2.116);wheel.rotation.x=PI/2;wheel.userData.dynamic=true;
    cyl(wheel,rubber,0,0,0,.202,.152,.2,28);
    cyl(wheel,graphite,0,-.083,0,.16,.03,.16,26);
    for(let i=0;i<18;i++){
      const a=tau*i/18;
      box(wheel,i%6===0?gold:graphite,.201*sin(a),0,.201*cos(a),.018,.142,.031).rotation.y=a;
    }
    // Рифлёный затылочный регулятор. Неподвижная риска на корпусе и подвижный указатель.
    cyl(wheel,turquoise,0,-.099,0,.112,.02,.094,22);
    box(wheel,gold,0,-.111,-.103,.031,.011,.133);
    box(h,flax,0,.416,-2.064,.038,.019,.083);
    const racks=[];
    for(const s of [-1,1]){
      const rack=group(h,s*.491,.149,-1.751);
      rack.rotation.y=-s*.337;rack.userData.dynamic=true;
      box(rack,rubber,.114*s,0,0,.413,.094,.084);
      for(let j=0;j<7;j++)box(rack,gun,s*(j*.05-.016),0,-.044,.023,.081,.013);
      racks.push([rack,s]);
    }
    adjust=amount=>{
      wheel.rotation.y=-amount*2.081;
      liner.scale.set(1-.043*amount,1,1-.013*amount);
      for(const [rack,s] of racks){
        rack.position.x=s*(.491-.091*amount);
        rack.position.z=-1.743-.032*amount;
      }
    };
    // Контрастные заводские вставки. Геометрия повторяет кривизну оболочки.
    for(const s of [-1,1]){
      const flank=(t,k,bias)=>{
        const [x,y,z]=shellPoint(s*(.055+.285*t+.015*k),.119+.028*sin(PI*t)+k*(.057+.026*t));
        return [x*(1+bias),y+bias*.55,z*(1+bias)];
      };
      skin(h,turquoise,lite?23:48,3,(u,v)=>flank(u,v,.004),false,s<0);
      skin(h,gold,lite?18:36,1,(u,v)=>flank(.038+u*.881,.064+v*.123,.008),false,s<0);
      for(let j=0;j<3;j++){
        skin(h,pearls,lite?2:6,2,(u,v)=>flank(.09+.084*j+.038*u,.265+.721*v,.008),false,s<0);
      }
    }
    // Инвентарный номер, без вымышленных знаков сертификации.
    const mark=label(h,'№ 04',0,0,0,lite?.693:1.69,lite?.239:.59,'#efffff','#143846');
    h.remove(mark);mark.geometry.dispose();
    skin(h,mark.material,18,5,(u,v)=>{
      const [x,y,z]=shellPoint((u-.5)*.073,.117+.073*v);
      return [x,y+.002,z+.007];
    });
  }

  // Изолирующие чашки с уплотнительным валиком, осью шарнира и раздвижной дужкой.
  function earmuffs(){
    const pair=group(phones.body,.48,.008,-1.69);pair.rotation.y=.27;
    phones.contact(pair,0,.009,0,4.18,2.67,.43);
    for(const s of [-1,1]){
      const slide=group(pair),swivel=group(slide,s*1.491,1.07,.143);
      slide.userData.dynamic=swivel.userData.dynamic=true;
      pivots.push({s,swivel,slide});
      const cup=group(swivel,-s*.676,-.112,-.143);
      cup.rotation.order='YXZ';cup.rotation.y=-s*.21;cup.rotation.z=s*.16;
      phones.contact(pair,s*.84,.012,.02,1.98,2.07,.8);
      const shell=(material,profile,wrinkle=false)=>{
        const profileMesh=skin(cup,material,wrinkle&&!lite?88:42,profile.length-1,(u,v,i)=>{
          const a=tau*u,[d,r]=profile[i];
          const wrinkleDepth=(.007*sin(37*a+sin(a*7))+.004*sin(21*a+v*5))*sin(PI*v);
          const l=r*(1+(wrinkle?wrinkleDepth:0));
          return [s*d,-sin(a)*l,cos(a)*l*.809];
        },true,s<0);
        if(wrinkle){
          tint(profileMesh,(u,v)=>.93+.092*sin(37*tau*u+sin(tau*u*7))-.27*crest(v-.03,.13)
            -.49*ease(.62,1,v)-.22*crest(v-.197,.056));
          unwrap(profileMesh,(x,y,z,u,v)=>[u,v*.53]);
        }
      };
      shell(turquoise,[[-.027,.861],[.05,.867],[.18,.864],[.23,.84],[.392,.748],[.517,.6],[.594,.43],[.64,.21],[.65,.002]]);
      if(!lite){
        shell(steelBlue,[[.131,.866],[.143,.87],[.158,.867]]);
        shell(turquoise,[[.411,.728],[.431,.717],[.446,.699]]);
      }
      shell(steelBlue,[[-.06,.852],[-.045,.874],[.017,.877],[.039,.866]]);
      shell(gold,[[.064,.864],[.08,.87],[.096,.863]]);
      shell(graphite,[[-.244,.845],[-.228,.874],[-.192,.888],[-.085,.891],[-.064,.886],[-.041,.867],[-.035,.836]]);
      shell(gun,[[-.124,.891],[-.11,.895],[-.1,.891]]);
      shell(darkFoam,[[-.20,.819],[-.226,.877],[-.271,.894],[-.292,.889],[-.306,.902],[-.395,.912],[-.49,.89],[-.558,.84],[-.593,.755],[-.591,.67],[-.562,.61],[-.489,.565],[-.36,.533],[-.222,.552]],true);
      if(!lite){
        // Термический шов по внешнему краю мягкого валика, два формованных кольца чашки.
        shell(graphite,[[-.295,.889],[-.299,.901],[-.305,.896]]);
        shell(turquoise,[[.555,.521],[.568,.516],[.587,.48],[.592,.448]]);
        shell(steelBlue,[[.621,.294],[.634,.286],[.641,.239]]);
      }
      shell(carbon,[[-.23,.558],[-.219,.411],[-.206,.001]]);
      const pivot=group(cup,s*.638,0,0);
      cyl(pivot,graphite,0,0,0,.196,.1,.196,24).rotation.z=PI/2;
      if(!lite){
        cyl(pivot,gun,s*.046,0,0,.166,.017,.19,32).rotation.z=PI/2;
        cyl(pivot,graphite,s*.058,0,0,.131,.019,.146,32).rotation.z=PI/2;
        mesh(pivot,new T.TorusGeometry(.164,.006,5,32),chrome,s*.053,0,0).rotation.y=PI/2;
      }
      // Фланец и втулка. Тяга уходит в паз за внешней крышкой.
      cyl(pivot,gold,s*.093,0,0,.14,.012,.14,24).rotation.z=PI/2;
      cyl(pivot,graphite,s*.127,0,0,.129,.072,.118,20).rotation.z=PI/2;
      cyl(pivot,gun,s*.161,0,0,.092,.026,.097,20).rotation.z=PI/2;
      cyl(pivot,carbon,s*.178,0,0,.047,.015,.057,6).rotation.z=PI/2;
      shell(gold,[[.581,.49],[.588,.484],[.595,.462]]);
      if(!lite){
        for(let j=0;j<24;j++){
          const a=tau*j/24;
          const ridge=box(pivot,j%6===0?gold:chrome,-.028*s,.36*sin(a),.291*cos(a),.019,j%6===0?.049:.025,.014);
          ridge.rotation.x=PI/2-a;
        }
      }
      // Стальные полозья идут из обивки через направляющую к оси.
      const rail=group(slide,s*1.41,2.09,.009),guide=group(pair,s*1.41,2.09,.009);
      guide.rotation.z=rail.rotation.z=s*.34;
      box(guide,chrome,0,-.074,0,.075,.41,.13);
      box(guide,gold,0,-.048,0,.145,.041,.197);
      box(rail,chrome,0,-.062,0,.105,.74,.176,.027);
      box(rail,graphite,0,-.395,0,.136,.164,.26,.033);
      box(guide,gun,0,.065,0,.19,.228,.412,.035);
      box(guide,carbon,0,.136,0,.198,.177,.439,.052);
      for(let j=0;j<11;j++)box(rail,j%5===0?gold:graphite,0,.26-.049*j,.09,j%5===0?.092:.056,.012,.013);
      if(!lite){
        flatPin(guide,s*.094,.071,0,.058,s);
        flatPin(rail,s*.074,-.39,0,.051,s);
        for(let j=0;j<15;j++)box(rail,j%5===0?gold:gun,.054*s,.253-.038*j,0,.011,.014,j%5===0?.15:.102);
      }
      const wire=[[1.532,1.714,0],[1.635,1.577,.05],[1.66,1.415,.129],[1.552,1.087,.14]];
      line(slide,chrome,wire.map(([x,y,z])=>[s*x,y,z]),.048,13);
      line(slide,gun,wire.map(([x,y,z])=>[s*x,y,z-.063]),.026,13);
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
    const lens=mat(0xb7e6f4,.16,.057,{...two,transparent:true,opacity:.22,depthWrite:false,envMapIntensity:1.59});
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
          float archGlass=(1.0-smoothstep(.04,.09,abs(dirGlass.y-.61+.127*dirGlass.x)))
              *smoothstep(.03,.44,dirGlass.z);
          diffuseColor.a=clamp(.142+.42*angleGlass+.45*fresnelGlass+.36*reflection+.12*archGlass,.105,.935);
          outgoingLight=outgoingLight*vec3(.69,.86,.992)
              +vec3(1.34,1.625,1.80)*reflection+vec3(.81,1.305,1.64)*fresnelGlass
              +vec3(.846,.986,1.214)*archGlass;
          #include <opaque_fragment>
        `);
      };
    }
    const edge=mat(0xbde9ed,.31,.136,{...two,transparent:true,opacity:.49,depthWrite:false});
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
    line(g,edge,along(u=>pane(u,0),62),.021,72);
    if(!lite){
      // Шлифованный торец поликарбоната с узкой фаской.
      skin(g,edge,84,2,(u,v)=>{
        const [x,y,z]=pane(u,0);
        return [x*(1-.006*v),y+.015*v,z-.027*v];
      });
      line(g,pearls,along(u=>{const [x,y,z]=pane(u,0);return [x*.994,y+.013,z-.03];},58),.006,76);
    }
    const rail=(u,v)=>{
      const [x,y,z]=pane(.004+.992*v,1),a=tau*u;
      return [x, y+.014-.057*ease(.91,.995,abs(2*v-1))+.076*pow(abs(sin(a)),.789)*Math.sign(sin(a)),
        z-.029+.08*cos(a)];
    };
    skin(g,graphite,lite?10:16,54,rail,true);
    line(g,bridge,along(t=>rail(.235,.006+.988*t),48),.027,58);
    line(g,cyan,along(t=>rail(.039,.006+.988*t),36),.015,54);
    const nose=t=>pane(.379+.242*t,0);
    line(g,rubber,along(nose,24),.064,34);
    line(g,bridge,along(t=>{const [x,y,z]=nose(t);return [x,y,z+.046];}),.031,29);
    for(const t of [0,1]){
      const [x,y,z]=nose(t);
      kit.ball(g,rubber,x,y,z,.064);
      kit.ball(g,bridge,x,y,z+.046,.031);
    }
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
      // Неподвижная ось на оправе и поворотная проушина дужки.
      const lug=group(bracket,s*1.52,.869,.331);
      box(lug,graphite,0,0,-.045,.159,.229,.235,.051);
      cyl(hinge,gun,0,.012,0,.091,.239,.087,lite?18:30);
      cyl(hinge,gold,0,.141,0,.069,.022,.079,lite?16:30);
      cyl(hinge,graphite,0,.153,0,.031,.009,.038,6);
      flatPin(lug,s*.094,.005,-.05,.068,s);
      if(!lite){
        cyl(hinge,carbon,0,.159,0,.022,.005,.028,6);
        mesh(hinge,new T.TorusGeometry(.076,.007,6,24),graphite,0,.136,0).rotation.x=PI/2;
        for(let i=0;i<4;i++){
          cyl(hinge,chrome,0,.048*i-.078,0,.092,.012,.093,24);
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

  // Один небольшой раппорт на обе манжеты: петли двух цветов, двойной рубчик, снежные розетки.
  function winterBand(){
    const n=lite?64:192,pixels=new Uint8ClampedArray(n*n*4),noise=seeded(916);
    const navy=[3,17,26],teal=[9,94,105],wheat=[228,155,57],wool=[232,211,168];
    for(let i=0;i<n*n;i++){
      const u=i%n/n,v=Math.floor(i/n)/n;
      const a=abs(Math.floor(u*25)-12),b=abs(Math.floor(v*19)-9);
      let color=b>=8?teal:b===7?wheat:navy;
      if(b<=6){
        const star=(a===0&&b<=5)||(b===0&&a<=5)||(a===b&&a<=3)
          ||(a===1&&b===4)||(b===1&&a===4);
        const chain=a>5&&abs(a-12)+b===5;
        if(star||chain)color=wool;
        else if(a+b===6||a===12&&b===0)color=teal;
        if(a+b<2||a>=11&&b===0)color=wheat;
      }
      const knit=lite?.85:.78+.154*cos(tau*(u*25+.36*abs(sin(v*19*PI))))+.089*noise();
      for(let k=0;k<3;k++)pixels[i*4+k]=color[k]*knit;
      pixels[i*4+3]=255;
    }
    const map=bitmap(new Uint8Array(pixels.buffer),n,6,1);
    return mat(0xffffff,0,.91,{...two,map,...(lite?{}:{normalMap:weave.normalMap,normalScale:new T.Vector2(.48,.48)})});
  }
  const jacquard=winter?winterBand():null;
  // Сгибаем верх перчатки вместе с накладками и нитками после пакетирования сеток.
  // Один раз рассчитываем позы по трём осям фаланг. При перемотке меняются только
  // две координаты и нормали. На неподвижном кадре записи в буферы нет.
  function articulation(digits){
    let buffers,last=0;
    const joints=[[.716,-.092,.42],[.46,.014,.714],[.244,.031,.298]];
    function prepare(o){
      const {position,normal}=o.geometry.attributes;
      const keys=new Float32Array(position.count*12);
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),z=position.getZ(i);
        const length=1.752-.15*abs(x+.162)-.284*ease(.124,.826,x);
        const f=(z-.466)/length,k=i*12;
        for(let stage=0;stage<3;stage++){
          let Y=position.getY(i),Z=z,turn=0;
          if(stage)for(const [fraction,height,range] of joints){
            const angle=range*stage*.5*ease(fraction-.09,fraction+.092,f)*(1+.133*x);
            const center=.466+fraction*length,dy=Y-height,dz=Z-center;
            Y=height+dy*cos(angle)-dz*sin(angle);
            Z=center+dy*sin(angle)+dz*cos(angle);
            turn+=angle;
          }
          const ny=normal.getY(i),nz=normal.getZ(i),j=k+4*stage;
          keys[j]=Y;keys[j+1]=Z;
          keys[j+2]=ny*cos(turn)-nz*sin(turn);
          keys[j+3]=ny*sin(turn)+nz*cos(turn);
        }
      }
      // Отклонённые напалки остаются видимы при сильном увеличении сбоку.
      o.geometry.computeBoundingSphere();o.geometry.boundingSphere.radius+=1.38;
      buffers.push({position,normal,keys});
    }
    return amount=>{
      if(amount===last)return;
      if(!buffers){
        buffers=[];digits.traverse(o=>{if(o.isMesh)prepare(o);});
      }
      last=amount;
      const second=amount>=.5,v=2*amount-(second?1:0),u=1-v;
      for(const {position,normal,keys} of buffers){
        const p=position.array,n=normal.array;
        for(let j=1,k=second?4:0;j<p.length;j+=3,k+=12){
          p[j]=u*keys[k]+v*keys[k+4];p[j+1]=u*keys[k+1]+v*keys[k+5];
          n[j]=u*keys[k+2]+v*keys[k+6];n[j+1]=u*keys[k+3]+v*keys[k+7];
        }
        position.needsUpdate=normal.needsUpdate=true;
      }
    };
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
    const count=lite?18:42,rng=seeded(top?3154:1079);
    const sgnPow=(n,k)=>Math.sign(n)*pow(abs(n),k);
    const width=z=>.918+.136*crest(z+2.10,.618)-.16*crest(z+.904,.371)-.101*ease(.576,.909,z);
    // Свободный край верхней краги провисает за манжетой нижней.
    const sag=z=>.014*cos(z*2.7)+.018*sin(z*11)*crest(z+.716,.369)
      -(top?.248*pow(Math.max(0,(-z-1.355)/.665),2):0);
    const thickness=z=>.239-.041*crest(z+.87,.32)+.03*crest(z,.56)-.173*ease(.465,.887,z);
    const cuff=-2.02, end=.887;
    const fold=(x,z)=>{
      const w=z+.883+.066*sin(x*3.31)+.053*x;
      const t=crest(w,.391);
      return t*(.042*sin(22*w+1.6*x)-.053*crest(w-.062,.06)+.011*sin(37*w))
        +.022*crest(z+.325,.51)*sin(20*x-2*z)+.011*sin(5*z+7*x);
    };
    const sleeve=(u,z,lin=0)=>{
      const x=sgnPow(cos(u*tau),.722),y=sgnPow(sin(u*tau),.722);
      const gathers=(y>0?1:.36)*fold(x,z);
      const fingers=.026*ease(.073,.529,z)*(.6+cos(14.27*x+z*.213+PI));
      const welt=crest(z+.912,.394)*.037*sin(x*16+z*24);
      const corner=crest(z-cuff,.57)*(.035*sin(3*x)+.035*cos(7*x));
      const scallop=ease(.552,end,z)*(.059*cos(12.73*x+PI)-.064*x*x);
      return [x*(width(z)-lin+welt),sag(z)+y*(thickness(z)+gathers+fingers-lin),z+corner+scallop];
    };
    const surface=(x,z,bias=0)=>{
      const a=Math.acos(sgnPow(T.MathUtils.clamp(x/width(z),-1,1),1/.722));
      const p=sleeve(a/tau,z);p[1]+=bias;return p;
    };
    const segments=lite?25:55;
    const hand=skin(g,skinColor,count,segments,(u,v)=>sleeve(u,cuff+(end-cuff)*v),true);
    tint(hand,(u,v,x,y,z)=>{
      const wrist=crest(z+.9,.432),bend=fold(x,z);
      const seat=top?.74+.26*ease(-.27,.13,y):.26+.74*ease(-.27,.13,y);
      const exposed=top?1:.48+.52*ease(.72,1.159,x);
      const wear=.1*sin(z*3+2*x)+.106*sin(16*x+z*7)+.031*sin(11*z-24*x);
      return Math.max(.22,(.89+wear-.29*wrist+1.78*bend+.24*abs(x))*seat*exposed);
    });
    unwrap(hand,(x,y,z,u,v)=>{
      const a=tau*u,angle=Math.atan2(sgnPow(sin(a),.722),sgnPow(cos(a),.722))/tau;
      return [(angle<0?1+angle:angle)*.747+.253*u,v];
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
      return [x*(1-v),y*(1-v),z-.211*v];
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
        const w=.004+.0052*rng(),l=.42+.53*rng();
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
    if(winter){
      // Длина дуги выравнивает петли узора по ширине плоской манжеты.
      const band=skin(g,jacquard,count,lite?4:9,(u,v)=>sleeve(u,cuff+.156+v*.591,-.016),true);
      const arc=[0],rim=along(u=>sleeve(u,cuff+.391,-.016),count).map(point);
      for(let j=1;j<=count;j++)arc[j]=arc[j-1]+rim[j].distanceTo(rim[j-1]);
      unwrap(band,(x,y,z,u,v)=>[arc[Math.round(u*count)]/arc[count],v]);
      line(g,binding,along(t=>sleeve(t,cuff+.147,-.014),36,true),.014,38,true);
    }else{
      line(g,edging,cuffLine(cuff+.125),.012,42,true);
      line(g,flax,cuffLine(cuff+.19),.008,65,true,true);
    }
    line(g,suede,cuffLine(-.944),.021,42,true);
    line(g,flax,cuffLine(-.866),.008,56,true,true);
    if(!lite){
      const strapSeam=along(t=>surface((t-.5)*1.47,-1.043+.045*sin(t*4.5),.004));
      line(g,edging,strapSeam,.012,32);
      line(g,flax,along(t=>surface((t-.5)*1.47,-1.091+.05*sin(t*4.5),.008)),.008,23,false,true);
    }
    // Двойная строчка. Входы уходят под поверхность, середина стежка слегка поднята.
    function seam(path,stitches,radius,sign) {
      const samples=along(path,54,true);
      if(lite||!top){line(g,flax,samples,radius,stitches,true,true);return;}
      const outline=new T.CatmullRomCurve3(samples.map(point),true);
      const n=stitches*4,rail=outline.getSpacedPoints(n);
      const thread=skin(g,flax,n,3,(u,v)=>{
        const i=Math.round(u*n),s=sin(PI*(i%4)/4),angle=tau*v+.25*sin(2.94*i);
        const dir=rail[(i+1)%n].clone().sub(rail[(i+n-1)%n]).normalize();
        const p=rail[i],r=radius*(.68+.46*s),run=r*cos(angle);
        return [p.x+run*dir.z,p.y+sign*(radius*(1.93*s-.86)+r*sin(angle)),p.z-run*dir.x];
      },true);
      tint(thread,(u,v)=>.29+.84*abs(sin(PI*u*stitches))+.09*cos(tau*(v+stitches*u)));
    }
    // Усиление ладони повторяет форму нижней стороны и становится видно в витрине.
    if(top){
      const pad=(u,v)=>{
        const x=.757*sgnPow(cos(u*tau),.613)*v;
        const z=-.083+.574*sgnPow(sin(u*tau),.667)*v+.073*cos(3*x)+.101*x;
        const bend=crest(z-.125-.13*x,.043)+.86*crest(z-.271-.13*x,.031)+.58*crest(z+.31+.21*x,.067);
        const a=Math.acos(sgnPow(T.MathUtils.clamp(x/width(z),-1,1),1/.722));
        const p=sleeve(1-a/tau,z);
        p[1]-=.082-.027*bend-.047*ease(.813,1,v);
        return p;
      };
      const grip=skin(g,glovePalm,lite?25:47,lite?8:16,pad,true,true);
      tint(grip,(u,v,x,y,z)=>.765+.137*sin(16*z)+.115*sin(9*x+5*z)+.296*v-.23*crest(v-.879,.042)
        -.18*crest(z-.125-.13*x,.046)-.23*crest(z+.31+.21*x,.051));
      leatherPanel(grip);
      line(g,edging,along(t=>pad(t,.972),38,true),.014,54,true);
      seam(t=>pad(t,.882),53,.008,-1);
      if(!lite)seam(t=>pad(t,.785),52,.0065,-1);
    }
    // Накладка на тыле с мягкой фаской и строчкой по периметру.
    const patch=(u,v)=>{
      const x=.836*sgnPow(cos(tau*u),.573)*v;
      const z=-.08+.403*sgnPow(sin(tau*u),.729)*v+.113*x*x+.034*sin(6*x)*v;
      return surface(x,z,.065+.014*sin(11*x+6*z)-.05*ease(.858,1,v));
    };
    const inset=skin(g,suede,lite?28:48,lite?8:16,patch,true);
    tint(inset,(u,v,x,y,z)=>.62+.69*pow(v,3)+.26*crest(x+z,.34)+.18*sin(22*x-3*z)-.26*crest(v-.882,.039));
    leatherPanel(inset);
    line(g,edging,along(t=>patch(t,.977),34,true),.014,54,true);
    seam(t=>patch(t,.885),58,.008,1);
    if(!lite)seam(t=>patch(t,.771),54,.0065,1);
    const digits=top?group(g):g;
    if(top){
      digits.userData.dynamic=true;
      flex=articulation(digits);
    }
    // Плоский крой: боковые ластовицы, подогнутый кант, разная длина и изгиб пальцев.
    // Место сгиба меняется поперёк выкройки, складки не образуют колец вокруг пальца.
    for(let n=0;n<4;n++){
      const len=[1.57,1.77,1.633,1.266][n],px=[-.649,-.211,.222,.631][n];
      const width=[.223,.221,.208,.186][n],splay=[-.094,-.054,-.031,.076][n];
      const tilt=[.051,-.013,-.042,-.075][n],knuckle=[.459,.461,.473,.489][n];
      const crease=(x,f,face)=>{
        const k=f-knuckle-.033*x*(n%2?1:-1)-.009*sin(3*x+2*n);
        const first=crest(k,.026)-.47*crest(k+.041,.029)+.38*crest(k+.086,.019);
        const second=crest(f-.718+.032*x,.025)-.43*crest(f-.754+.032*x,.029);
        return (first+.68*second)*face*face*(face>0?.77:1);
      };
      const capline=u=>.814+.022*cos(tau*u+n)-.214*ease(-.02,.87,-sin(tau*u));
      const finger=(u,f)=>{
        const x=sgnPow(cos(u*tau),.605),face=sgnPow(sin(u*tau),.569);
        const k=crease(x,f,face),tip=ease(.779,1,f);
        const end=sqrt(Math.max(0,1-pow(Math.max(0,(f-.883)/.117),2)));
        const taper=(1-.154*ease(.11,.768,f)-.043*tip)*end;
        const root=.53+.47*ease(0,.198,f),w=width*root*taper;
        const fold=.007*sin(f*38+5*x+3*n)*crest(f-.311,.22);
        const depth=(.151-.031*f+.015*crest(f-.22,.19)+.01*crest(f-.649,.132)
          -.028*k+fold)*root*end;
        const drift=splay*f+.025*sin(PI*f+n*.52)+.031*tilt*x;
        const arch=top?(.192+.022*n)*ease(.223,1,f):.122*ease(.242,1,f);
        const fall=.027+.031*sin(PI*f)-arch-.032*tip;
        return [s*(px+drift+x*w),fall+face*depth+tilt*x*w,.466+f*len-.019*x*x*tip+.028*tilt*x];
      };
      const pad=skin(digits,skinColor,lite?12:20,lite?16:31,(u,f)=>finger(u,f*.863),true,s===-1);
      tint(pad,(u,f)=>{
        f*=.863;
        const x=cos(u*tau),face=sin(u*tau),k=crease(x,f,face);
        return Math.max(.19,(.57+.485*abs(face)+.063*sin(12*f+7*x+n))
          *(1.064-.389*k-.19*crest(f-capline(u),.028))*(top?1:.49+.51*ease(.18,.59,f)));
      });
      unwrap(pad,(x,y,z,u)=>[.31*u,z*.529]);
      // Цельный загнутый напалок. По бокам он уходит на ладонь, обхватывая край.
      const tab=(u,v)=>{
        const f=capline(u)*(1-v)+v;
        const p=finger(u,f),d=.017+.007*sin(PI*v);
        p[0]+=s*d*cos(u*tau)*(1-ease(.844,1,f));
        p[1]+=d*sin(u*tau)*(1-ease(.869,1,f));
        p[2]+=.017*ease(.844,1,f);return p;
      };
      const veneer=skin(digits,suede,lite?12:20,lite?6:11,tab,true,s===-1);
      tint(veneer,(u,v)=>.76+.36*abs(sin(tau*u))+.24*v-.235*crest(v-.127,.083));
      unwrap(veneer,(x,y,z,u)=>[u*.22,z*.51]);
      line(digits,flax,along(u=>tab(u,.159),22,true),.007,lite?11:18,true,true);
      const path=along(t=>t<.5?finger(0,2*t):finger(.5,2-2*t),lite?28:52);
      line(digits,edging,path,.013,lite?28:39);
      for(const u of [.113,.387]){
        const edge=t=>{const p=finger(u,.102+.714*t);p[1]+=.003;return p;};
        line(digits,flax,along(edge,lite?12:28),.006,lite?12:19,false,true);
      }
      if(!lite)for(const shift of [0,.5]){
        const inset=skin(digits,suede,4,16,(a,b)=>{
          const u=shift+(a-.5)*.177;
          const [x,y,z]=finger(u,.081+(capline(u)-.081)*b);
          return [x+(shift?-.006:.006)*s,y,z];
        },false,s===-1);
        tint(inset,(u,v)=>.51+.46*ease(.13,.83,v));
      }
    }
    const thumb=(u,v)=>{
      const a=v*PI/2,x=sgnPow(cos(u*tau),.662),face=sgnPow(sin(u*tau),.618);
      const tip=sqrt(Math.max(0,1-pow(Math.max(0,(v-.876)/.124),2)));
      const r=.291*tip*(1-.33*v),dx=r*x;
      const crease=.128*crest(v-.449+.064*x,.031)*face*face;
      return [s*(-.566-.614*sin(a)+dx-.048*sin(PI*v)),
        -.021-.023*v+(.717-crease)*r*face-(top?.197:.094)*v*v,-.607+1.505*v+.474*dx*cos(a)];
    };
    const thumbPad=skin(g,skinColor,lite?14:22,lite?16:29,(u,f)=>thumb(u,f*.853),true,s===-1);
    tint(thumbPad,(u,v)=>.621+.429*abs(sin(u*tau))-.23*crest(.853*v-.449+.064*cos(tau*u),.031));
    unwrap(thumbPad,(x,y,z,u,v)=>[.42*u,.913*v]);
    const tip=(u,v)=>{
      const f=.756+.051*sin(u*tau);
      const p=thumb(u,f+v*(1-f));
      p[0]+=.018*s*cos(u*tau)*(1-v*v);p[1]+=.018*sin(u*tau)*(1-v*v);p[2]+=.016*v;
      return p;
    };
    skin(g,suede,lite?12:20,lite?5:10,tip,true,s===-1);
    line(g,flax,along(u=>tip(u,.146),23,true),.007,19,true,true);
    line(g,suede,along(t=>t<.5?thumb(.5,2*t):thumb(0,1-1.22*(t-.5)),36),.015,36);
    line(g,flax,along(t=>thumb(.383,t*.739),16),.007,20,false,true);
    const badge=(u,v)=>surface(1.133*(u-.5),-1.728+.39*v,.043);
    skin(g,binding,18,8,badge);
    if(top){
      // Вшитая этикетка повторяет изгиб манжеты.
      const id=label(g,'09 / L',0,0,0,lite?.743:1.486,lite?.202:.404,'#ffdea2','#392b24');
      const badgeMat=id.material;
      g.remove(id);id.geometry.dispose();
      skin(g,badgeMat,12,5,(u,v)=>surface(.615*(u-.5),-1.438-.193*v,.057));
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
        // Грани вставки и мелкая гильошировка по эмали с обеих сторон.
        for(const s of [-1,1]){
          const spin=group(star);
          spin.rotation.y=s<0?PI:0;
          cyl(spin,cyan,0,0,.042,.019,.016,.034,6).rotation.x=PI/2;
          for(let j=0;j<12;j++){
            const a=tau*j/12,r=j%2?.164:.215;
            cyl(spin,j%2?gold:pearls,r*sin(a),r*cos(a),.024,.006,.014,.014,6).rotation.x=PI/2;
          }
          skin(spin,cyan,216,1,(u,v)=>{
            const a=u*tau,r=.214+.005*cos(54*a)+.005*v;
            return [r*cos(a),r*sin(a),.0226+.002*v];
          },true);
        }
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
      if(showcase){
        // Подвес догоняет поворот оголовья и затухает после остановки.
        const dt=Math.max(0,t-16.62);
        card.rotation.y+=.57*sin(3.43*dt)*exp(-.274*dt);
        card.rotation.z+=.123*sin(5.15*dt)*exp(-.317*dt);
      }
    };
    animate(t=>{lastSwing=t;if(!showcase)swing(t);});
    swing(0);
  }
  // Витринный показ. Кадр однозначно задан временем, включая перемотку и возврат в урок.
  // Все углы отсчитываются от реальной оси детали, стоп-кадр не зависит от предыстории.
  const duration=31;
  const stages=[
    [0,'Комплект на смену'],[1,'Перчатки · усиление ладони'],[8,'Очки · дужки и обзор'],
    [15,'Наушники · прилегание'],[22,'Каска · обруч и ленты'],[30,'Проверка комплекта']
  ];
  // Метки камеры. Время, центр кадра (x, y, z), дистанция, азимут и угол подъёма.
  const track=[
    [0,0,1.14,0,15.77,-.064,.541],
    [.82,0,1.14,0,15.77,-.064,.541],
    [2.78,3.481,2.214,-.125,7.896,.589,.764],
    [3.59,3.427,2.32,-.127,8.558,.578,.861],
    [4.57,3.406,2.396,-.09,7.66,.431,1.01],
    [5.82,3.501,2.296,.11,7.387,.19,1.084],
    [6.91,3.331,1.932,-.09,8.59,.316,.842],
    [7.95,1.721,.872,.875,10.05,.456,.63],
    [9.58,.136,1.867,1.875,5.801,-.398,.349],
    [11.4,.136,2.024,2.012,5.39,.102,.592],
    [13.1,.766,2.094,2.37,3.986,.763,.323],
    [14.03,.236,1.39,1.924,6.53,.614,.454],
    [15,.098,1.328,.003,8.833,.362,.613],
    [16.95,.49,2.359,-1.422,7.104,.347,.188],
    [18.47,.38,2.341,-1.319,7.212,-.71,.315],
    [19.9,.584,3.309,-1.215,4.489,-.173,.132],
    [21.21,.207,2.073,-1.409,7.724,.056,.355],
    [22.05,-1.37,1.679,-.708,10.144,-.064,.514],
    [23.68,-3.19,2.878,-.564,7.71,-.423,.404],
    [25.48,-3.264,3.031,-.505,9.521,-.181,.472],
    [26.71,-3.228,3.019,-.535,9.447,.224,.364],
    [27.67,-3.25,2.99,-.502,9.36,.324,.426],
    [29.06,-2.974,1.961,-.601,9.79,.037,.617],
    [30.74,0,1.14,0,15.77,-.064,.541],
    [duration,0,1.14,0,15.77,-.064,.541]
  ];
  // Отдельный проезд объектива вдоль швов, шарнира, амбушюра и подвески каски.
  // В промежутках выбираем безопасный коридор над столом, когда предметы поворачиваются.
  const macro=[
    [0,0,1.14,0,12.42,-.064,.541],
    [.57,.461,1.051,.045,11.86,-.012,.648],
    [1.71,3.257,1.744,-.049,5.309,.14,.933],
    [2.607,3.347,2.452,.398,3.887,.39,.966],
    [3.62,3.442,2.333,.463,4.592,.016,.671],
    [4.67,3.449,2.581,-.628,3.819,.109,.89],
    [5.642,3.255,2.918,.796,4.338,-.373,.798],
    [6.82,3.4,2.124,-.18,5.942,.178,.849],
    [7.95,1.911,.983,1.026,7.23,.316,.612],
    [9.07,-.238,1.429,2.313,3.67,-.377,.271],
    [9.84,.034,1.916,2.856,2.519,-.254,.139],
    [10.93,1.318,2.057,2.713,2.12,.393,.253],
    [11.84,1.51,2.063,2.727,1.493,.915,.341],
    [12.73,1.509,2.112,2.715,1.779,1.387,.197],
    [13.73,.705,1.802,2.472,4.388,.936,.428],
    [14.94,.131,1.311,-.249,6.854,.241,.655],
    [16.18,.489,1.607,-.889,3.83,.162,.277],
    [16.946,.497,1.795,-1.057,2.97,.168,.171],
    [17.628,-.776,2.476,-.861,3.793,-.945,.29],
    [18.231,-.948,2.531,-.906,2.641,-1.08,.199],
    [18.747,-.808,1.968,-.823,2.837,-1.141,.249],
    [19.25,.017,2.77,-1.061,3.661,-.622,.171],
    [19.98,.663,3.299,-1.24,1.868,-.048,.13],
    [20.52,.678,3.182,-1.337,2.277,.257,.171],
    [21.995,-1.431,1.392,-.334,6.92,-.021,.535],
    [23.57,-2.988,3.271,1.526,2.436,-.249,.217],
    [24.36,-2.988,3.325,1.622,1.916,.191,.239],
    [25.122,-3.091,3.663,.58,5.396,.246,.151],
    [25.887,-3.155,3.161,-.42,3.721,.08,.173],
    [26.65,-2.637,3.981,-.213,2.643,-.317,.026],
    [27.87,-3.207,3.27,-.32,6.709,.255,.425],
    [29.229,-2.598,1.92,-.326,8.312,.074,.617],
    [30.74,0,1.14,0,12.42,-.064,.541],
    [duration,0,1.14,0,12.42,-.064,.541]
  ];
  // Ограниченные касательные предотвращают рывки и перелёт за точку наблюдения.
  function trajectory(track){
    const tangents=track.map((row,i)=>row.map((v,j)=>{
      if(i===0||i===track.length-1)return 0;
      const prev=track[i-1],next=track[i+1];
      const a=(v-prev[j])/(row[0]-prev[0]),b=(next[j]-v)/(next[0]-row[0]);
      return a*b>0?2*a*b/(a+b):0;
    }));
    return t=>{
      let k=0;
      while(k<track.length-2&&t>track[k+1][0])k++;
      const a=track[k],b=track[k+1],step=b[0]-a[0];
      const u=T.MathUtils.clamp((t-a[0])/step,0,1),v=1-u;
      const f=j=>a[j]*v*v*(1+2*u)+b[j]*u*u*(1+2*v)
        +step*(tangents[k][j]*u*v*v-tangents[k+1][j]*v*u*u);
      return {target:[f(1),f(2),f(3)],distance:f(4),azimuth:f(5),elevation:f(6)};
    };
  }
  const viewAt=trajectory(track),driverView=trajectory(macro);
  function sample(t){
    const show=(a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t));
    showcase=t>0&&t<duration;
    swing(showcase?t+1.23*show(17,19.93,20.72,22):lastSwing);
    const held=show(1,2.73,6.43,7.903);
    const palm=show(2.582,4.66,5.66,6.902);
    flex(.735*show(1.986,2.966,3.664,4.52)+show(4.66,5.494,5.753,6.593));
    leatherGlove.turn(1.62*held,.146*held,.099*held,
      -.185*held+.094*palm,-.153*held,-.088*held-2.955*palm);
    const glasses=show(8,9.775,13.286,14.8);
    const turn=show(9.23,11.02,12.79,14.546);
    visor.turn(1.362*glasses,0,.319*glasses,.15*turn,.283*glasses-.321*turn,-.074*turn);
    for(const {pin,s,axis} of temples){
      // Дужки складываются по очереди, чтобы концы не проходили друг сквозь друга.
      const stroke=s>0?show(10.982,11.992,12.373,13.695):show(9.498,10.503,10.856,11.818);
      pin.quaternion.setFromAxisAngle(axis,s*1.099*stroke);
    }
    const audio=show(15,16.91,20.073,21.861),angle=show(16.61,18.403,19.293,21.352);
    phones.turn(.88*audio,.058*audio,.259*audio,-.052*audio,.182*audio-.178*angle,.043*angle);
    for(const {s,swivel,slide} of pivots){
      const shift=s>0?.236:0;
      const travel=show(16.281+shift,17.645+shift,18.109+shift,19.148+shift);
      const extension=.413*travel-.003*sin(tau*8*travel);
      slide.position.set(s*.333487*extension,-.942755*extension,0);
      swivel.rotation.x=-.391*show(16.614+shift,17.844+shift,18.356+shift,19.946+shift);
    }
    const crown=show(22,23.763,28.533,30);
    const tilt=show(24.346,25.893,26.795,28.739);
    const back=show(22.345,23.57,27.168,29.514);
    hardHat.turn(1.907*crown,-.102*crown,.134*crown,
      .479*show(22.869,23.501,24.369,25.129)+1.956*tilt,(PI-.115)*back,0);
    const tension=show(23.384,24.391,27.632,28.916);
    adjust(tension-.009*sin(12*PI*tension));
  }
  const cycle={duration,stages,view:viewAt(0),viewAt,driverView,sample};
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
