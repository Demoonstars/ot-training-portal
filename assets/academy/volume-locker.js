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
    const geo=new T.TubeGeometry(curve,stitch?2*segments:segments,r,stitch?3:6,closed);
    if(stitch) {
      const kept=[],a=geo.index.array;
      for(let i=0;i<a.length;i+=36)for(let k=0;k<18;k++)kept.push(a[i+k]);
      geo.setIndex(kept);
    }
    return mesh(parent,geo,material);
  }
  const along=(f,n=20,loop=false)=>Array.from({length:loop?n:n+1},(_,i)=>f(i/n));
  // Зерно кожи, сплетение ткани, вкрапления износа. Одна таблица для цвета и микрорельефа.
  function grain(cloth=false) {
    const n=lite?96:192,data=new Uint8Array(n*n*4);
    let seed=1209;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
      const k=4*(y*n+x), u=tau*x/n,v=tau*y/n;
      const rand=(seed=seed*16807%2147483647)/2147483647;
      const wave=sin(u*2+sin(7*v))*cos(v*3)+cos(u*5+cos(3*v))*cos(v*8);
      const thread=cloth?sin(PI*(x+y)*.5)*22+cos(PI*(x-y)) * 14:wave*16;
      const l=T.MathUtils.clamp(175+thread+rand*68-(cloth?0:95*pow(rand,11)),74,255);
      data[k]=data[k+1]=data[k+2]=l; data[k+3]=255;
    }
    const map=new T.DataTexture(data,n,n);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
    map.repeat.set(cloth?3:2,cloth?2:1);map.needsUpdate=true;
    return map;
  }
  const leather=grain(),weave=grain(true);
  function hide(color,cloth=false,rough=.8){
    const map=cloth?weave:leather;
    return mat(color,0,rough,{...two,map,...(lite?{}:{bumpMap:map,bumpScale:cloth?.009:.029})});
  }
  const graphite=mat(0x1b262f,.15,.4,two),carbon=mat(0x08131b,.08,.56,two);
  const darkFoam=hide(0x17202b,false,.57),rubber=mat(0x26373e,0,.68,two);
  const chrome=mat(0xdae7eb,.84,.21),gun=mat(0x66767d,.75,.32);
  const ochre=hide(0xd98636),glovePalm=hide(0xb96526),suede=hide(0x69391d);
  const edging=hide(0x5c2d18),gold=mat(0xf5b849,.14,.42,two);
  const flax=mat(0xffda92,0,.65,two),canvas=hide(0xffe6b9,true);
  const turquoise=mat(0x009eaa,.25,.23,two),cyan=mat(0x39d0cc,.37,.22,two);
  const pale=mat(0xf3ede1,.09,.19,{...two,...(lite?{}:{roughnessMap:leather})}),offwhite=mat(0xe7dcca,.05,.38,two);
  const steelBlue=mat(0x255569,.35,.27,two);
  const pearls=mat(0xc8e1e4,.41,.13,two);
  const strap=hide(0x40525c,true);
  function flatPin(g,x,y,z,r,axis=1) {
    const p=group(g,x,y,z);p.rotation.z=-PI/2*axis;
    cyl(p,gun,0,0,0,r,.032,r,20);
    cyl(p,chrome,0,.017,0,.74*r,.022,.74*r,16);
    cyl(p,graphite,0,.029,0,.31*r,.008,.31*r,6);
  }

  // Каска. Продольные рёбра являются частью оболочки. Край плавно переходит в козырёк.
  function helmet(){
    const h=group(root,-3.15,-.021,-.745);h.rotation.y=.202;
    shadow(h,0,.024,.22,4.6,5.08,.7);
    shadow(h,0,.029,.05,3.8,4.23,.54);
    const front=(z)=>pow(Math.max(z,0),3);
    const shellPoint=(u,v)=>{
      const a=u*tau,p=v*PI/2, r=cos(p);
      const x=sin(a)*r,z=cos(a)*r;
      const mid=1-ease(.175,.245,abs(x)), outer=1-ease(.025,.076,abs(abs(x)-.54));
      const height=(.115*mid+.075*outer)*ease(.19,.62,sin(p));
      return [1.50*x,.325+2.03*sin(p)+height-.018*front(z),1.78*z-.06*sin(p)+.032*mid*front(z)];
    };
    skin(h,pale,lite?88:128,lite?18:32,shellPoint,true);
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
      for(const k of [-1,1]){
        const a=PI*.5+k*.69;
        const foot=group(h,s*1.5*sin(a),.45,1.8*cos(a));foot.rotation.y=s*a;
        box(foot,pale,0,0,0,.5,.32,.16,.038);
        box(foot,offwhite,0,-.105,.038,.52,.18,.137,.03);
      }
    }
    // Внутренние ленты и регулировочное колесо видны в нижнем ракурсе.
    skin(h,graphite,50,2,(u,v)=>[1.33*sin(tau*u),.065+.36*v,1.57*cos(tau*u)],true);
    for(let i=0;i<3;i++){
      const g=group(h);g.rotation.y=i*PI/3;
      skin(g,strap,2,22,(u,v)=>[(u-.5)*.24,.32+1.6*sin(v*PI),1.37*cos(v*PI)]);
    }
    box(h,graphite,0,.24,-1.69,.99,.38,.28,.09);
    const wheel=group(h,0,.24,-1.865);wheel.rotation.x=PI/2;
    cyl(wheel,rubber,0,0,0,.202,.152,.2,28);
    cyl(wheel,graphite,0,-.083,0,.16,.03,.16,26);
    for(let i=0;i<18;i++){
      const a=tau*i/18;
      box(wheel,graphite,.2*sin(a),0,.2*cos(a),.018,.142,.022).rotation.y=a;
    }
    const mark=group(h,.024,.665,1.778);mark.rotation.x=-.19;
    // Номер места выдачи. Надпись не имитирует подтверждение соответствия.
    label(mark,'№ 04',0,0,0,.52,.167,'#203c43','#e3e5dc');
  }

  // Изолирующие чашки с уплотнительным валиком, осью шарнира и раздвижной дужкой.
  function earmuffs(){
    const pair=group(root,.48,.008,-1.69);pair.rotation.y=.27;
    shadow(pair,0,.009,0,4.18,2.67,.43);
    for(const s of [-1,1]){
      const cup=group(pair,s*.815,.958,0);
      cup.rotation.order='YXZ';cup.rotation.y=-s*.21;cup.rotation.z=s*.16;
      shadow(pair,s*.84,.012,.02,1.98,2.07,.8);
      const shell=(material,profile,wrinkle=false)=>{
        skin(cup,material,wrinkle&&!lite?80:42,profile.length-1,(u,v,i)=>{
          const a=tau*u,[d,r]=profile[i],l=r*(1+(wrinkle?.0045*sin(37*a+sin(a*7))*sin(PI*v):0));
          return [s*d,-sin(a)*l,cos(a)*l*.809];
        },true,s<0);
      };
      shell(turquoise,[[-.027,.861],[.05,.867],[.23,.84],[.392,.748],[.517,.6],[.594,.43],[.64,.21],[.65,.002]]);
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
      line(pair,carbon,along(t=>arch(t,.007,.255*s)),.019,36);
      line(pair,gun,along(t=>arch(t,.084,.219*s)),.009,53,false,true);
    }
  }

  // Поликарбонатный щиток с вырезом для переносицы и боковой защитой.
  function glasses(){
    const g=group(root,.07,-.005,1.687);
    g.rotation.y=-.267;
    const lens=mat(0xb7e6f4,.33,.11,{...two,transparent:true,opacity:.395,depthWrite:false,envMapIntensity:1.55});
    const edge=mat(0xccebf2,.46,.14,{...two,transparent:true,opacity:.83,depthWrite:false});
    const bridge=mat(0x108e9d,.11,.24,two);
    const glare=mat(0xe4fdff,.21,.18,{...two,transparent:true,opacity:.34,depthWrite:false});
    shadow(g,0,.008,.38,4.25,2.5,.34);shadow(g,0,.011,.653,3.8,1.1,.4);
    const pane=(u,v)=>{
      const a=u*2-1,b=abs(a),top=1.007-.071*a*a;
      const bottom=.066+.146*pow(a,6)+.486*crest(a,.131)-.039*crest(b-.426,.247);
      return [a*(1.576-.073*(1-v)),bottom+(top-bottom)*v,.945-.483*pow(a,2)-.102*(1-v)+.054*sin(PI*v)];
    };
    skin(g,lens,52,10,pane);
    for(let i=0;i<2;i++){
      line(g,edge,along(u=>pane(u,i),46),i?.041:.022,52);
      line(g,pearls,along(v=>pane(i,v),10),.026,12);
    }
    line(g,bridge,along(u=>pane(.378+.244*u,0)),.053,28);
    line(g,cyan,along(u=>{const [x,y,z]=pane(.399+.202*u,0);return [x,y,z+.046];}),.012,19);
    for(const s of [-1,1]){
      const outer=(u,v)=>[s*(1.535+.041*v+.088*sin(PI*u)),.189+.426*ease(0,1,u)+v*(.749-.486*u),.465-1.024*u-.105*(1-v)];
      skin(g,lens,12,4,outer,false,s===1);
      for(const row of [0,1])line(g,edge,along(u=>outer(u,row)),.028,20);
      for(let i=0;i<7;i++){
        const d=.169+i*.111;
        line(g,edge,along(v=>outer(d,.15+.702*v),4),.012,6);
      }
      flatPin(g,s*1.596,.79,.351,.061,s);
      const arm=[[1.542,.776,-.577],[1.423,.763,-.864],[1.305,.65,-1.173],[1.241,.437,-1.395],[1.157,.266,-1.644]];
      line(g,edge,arm.map(([x,y,z])=>[s*x,y,z]),.071,22);
      line(g,bridge,arm.slice(2).map(([x,y,z])=>[s*x,y,z]),.074,14);
      // Узкое отражение софтбокса на криволинейной поверхности.
      skin(g,glare,5,8,(u,v)=>{
        const [x,y,z]=pane(.5+s*(.388-.038*v+.041*u),.38+.486*v);
        return [x,y,z+.007];
      });
    }
  }

  // Швы построены по форме заготовок. На каждом пальце два сгиба, ногтевая фаланга и кант.
  function glove(top) {
    const s=top?1:-1;
    const g=group(root,top?3.25:3.52,top?.816:.30,top?-.37:.29);
    g.rotation.y=top?-.15:-.115;
    const skinColor=top?ochre:glovePalm;
    const lower=group(root,g.position.x,0,g.position.z);
    lower.rotation.y=g.rotation.y;
    shadow(lower,0,.008,0,3.54,6.32,.56);
    if(!top) shadow(lower,.09,.014,.13,2.77,5.87,.69);
    const count=lite?18:28;
    const sgnPow=(n,k)=>Math.sign(n)*pow(abs(n),k);
    const width=z=>.927+.115*crest(z+2.10,.618)-.091*crest(z+.975,.371)-.134*ease(.576,.909,z);
    // Свободный край верхней краги провисает за манжетой нижней.
    const sag=z=>.015*cos(z*2.7)+.018*sin(z*11)*crest(z+.716,.369)
      -(top?.248*pow(Math.max(0,(-z-1.355)/.665),2):0);
    const thickness=z=>.251-.042*crest(z+.87,.32)+.03*crest(z,.56)-.16*ease(.601,.914,z);
    const cuff=-2.02, end=.918;
    const sleeve=(u,z,lin=0)=>{
      const x=sgnPow(cos(u*tau),.722),y=sgnPow(sin(u*tau),.722);
      const ripple=.023*crest(z+.81,.42)*sin(z*22+2*x);
      return [x*(width(z)-lin),sag(z)+y*(thickness(z)+ripple-lin),z];
    };
    const surface=(x,z,bias=0)=>{
      const a=Math.acos(sgnPow(T.MathUtils.clamp(x/width(z),-1,1),1/.722));
      const p=sleeve(a/tau,z);p[1]+=bias;return p;
    };
    const segments=lite?21:34;
    skin(g,skinColor,count,segments,(u,v)=>sleeve(u,cuff+(end-cuff)*v),true);
    skin(g,edging,count,5,(u,v)=>sleeve(u,cuff+.756*v,.065),true,true);
    skin(g,edging,count,2,(u,v)=>{
      const [x,y,z]=sleeve(u,-1.296,.061);
      return [x*(1-v),y*(1-v),z+.22*v];
    },true,true);
    skin(g,skinColor,count,2,(u,v)=>{
      const [x,y,z]=sleeve(u,end);
      return [x*(1-v),y*(1-v),z-.06*v];
    },true);
    for(const dir of [0,.5]){
      const path=along(v=>sleeve(dir,cuff+v*(.675-cuff)));
      line(g,suede,path,.029,28);
    }
    const cuffLine=z=>along(t=>sleeve(t,z,-.006),count,true);
    line(g,gold,cuffLine(cuff),.061,44,true);
    line(g,edging,cuffLine(cuff+.125),.012,42,true);
    line(g,flax,cuffLine(cuff+.19),.008,65,true,true);
    line(g,suede,cuffLine(-.944),.021,42,true);
    line(g,flax,cuffLine(-.866),.008,56,true,true);
    // Накладка на тыле с мягкой фаской и строчкой по периметру.
    const patch=(u,v)=>{
      const x=.826*sgnPow(cos(tau*u),.537)*v;
      const z=-.124+.371*sgnPow(sin(tau*u),.633)*v+.054*x*x;
      return surface(x,z,.065-.05*ease(.858,1,v));
    };
    skin(g,suede,36,10,patch,true);
    line(g,edging,along(t=>patch(t,.977),34,true),.014,54,true);
    line(g,flax,along(t=>patch(t,.885),42,true),.009,58,true,true);
    for(let n=0;n<4;n++){
      const len=[1.54,1.711,1.518,1.163][n];
      const px=[-.666,-.207,.235,.646][n], r=[.221,.219,.205,.18][n];
      const finger=(u,f)=>{
        const z=.578+f*len, k=f+.022*sin(PI*n*.67+tau*u);
        const knuckle=crest(k-.454,.036)+.69*crest(k-.717,.032)+.32*crest(k-.365,.028);
        const scale=sqrt(Math.max(0,1-pow(Math.max(0,(f-.844)/.156),2)));
        const x=px*(1+.129*f)+(.91-.063*knuckle)*r*scale*sgnPow(cos(u*tau),.813);
        const arch=top?-.143*ease(.24,1,f):-.037*ease(.61,1,f);
        const y=-.029-.059*f+.049*sin(f*PI)+arch+(.936-.205*knuckle)*r*scale*sgnPow(sin(u*tau),.77);
        return [s*x,y,z];
      };
      skin(g,skinColor,lite?10:16,lite?24:40,finger,true,s===-1);
      const path=along(t=>t<.5?finger(0,2*t):finger(.5,2-2*t),34);
      line(g,edging,path,.017,42);
      for(const u of [.085,.415])line(g,flax,along(t=>finger(u,.056+.921*t),12),.007,19,false,true);
    }
    const thumb=(u,v)=>{
      const a=v*PI/2;
      const scale=sqrt(Math.max(0,1-pow(Math.max(0,(v-.804)/.196),2)));
      const r=.286*scale*(1-.27*v), dx=r*cos(u*tau);
      return [s*(-.613-.613*sin(a)+dx),-.032-.021*v+.835*r*sin(u*tau)-(top?.14:.05)*v*v,-.641+1.539*v+.474*dx*cos(a)];
    };
    skin(g,skinColor,16,24,thumb,true,s===-1);
    line(g,suede,along(t=>thumb(.5,t),14),.018,18);
    line(g,flax,along(t=>thumb(.419,t*.94),16),.008,21,false,true);
    if(top){
      skin(g,edging,10,5,(u,v)=>surface(.806*(u-.5),-1.651+.383*v,.019));
      const tag=group(g,0,.294,-1.456);tag.rotation.x=-PI/2-.121;
      label(tag,'09 / L',0,0,.006,.681,.259,'#ffdea2','#5a331f');
    }
  }

  // Съёмный ярлык на тесьме. Зимняя вставка из фольги качается вместе с карточкой.
  function ticket(){
    const cord=group(root,.48,3.18,-1.69);cord.rotation.y=.27;
    line(cord,edging,[[.048,-.43,.234],[.011,-.11,.253],[0,.04,.274],
      [0,.151,.078],[0,.084,-.239],[.026,-.126,-.168],[.048,-.43,.234]],.015,21);
    const card=group(cord,.048,-.397,.23);card.userData.dynamic=true;
    box(card,canvas,0,-.309,0,.526,.742,.025,.012);
    const eye=mesh(card,new T.TorusGeometry(.053,.017,6,16),gun,0,.005,.014);eye.castShadow=false;
    if(winter){
      const star=group(card,0,-.342,.017),crystal=new T.Shape();
      for(let i=0;i<6;i++) {
        const a=tau*i/6;
        for(const [x,y] of [[.009,.016],[.009,.084],[.068,.143],[.057,.154],[.009,.107],[.009,.205],
          [-.009,.205],[-.009,.107],[-.057,.154],[-.068,.143],[-.009,.084]]) {
          crystal[i===0&&y===.016?'moveTo':'lineTo'](x*cos(a)-y*sin(a),x*sin(a)+y*cos(a));
        }
      }
      crystal.closePath();
      mesh(star,new T.ExtrudeGeometry(crystal,{depth:.006,bevelEnabled:false}),steelBlue);
      box(star,gold,0,0,.012,.072,.072,.012).rotation.z=PI/4;
    }else{
      label(card,'СИЗ',0,-.334,.015,.458,.235,'#153f45','#ffe0a3');
    }
    box(card,turquoise,0,-.615,0,.531,.067,.028);
    animate(t=>{
      card.rotation.x=.06+.07*sin(1.48*t)+.014*sin(t*2.93);
      card.rotation.y=.163*sin(.976*t)+.05*sin(t*2.134);
      card.rotation.z=.074*sin(1.487*t+.31);
    });
  }
  helmet();earmuffs();glasses();glove(false);glove(true);ticket();
  return {
    center:[0,1.08,-.03],azimuth:-.035,elevation:.598,
    points:[
      {target:[3.454,.42,.204],distance:8.08,azimuth:.526,elevation:.979},
      {target:[.207,1.09,.126],distance:9.19,azimuth:.53,elevation:.55},
      {target:[-3.092,.746,-.268],distance:6.44,azimuth:-.235,elevation:.482}
    ]
  };
}
