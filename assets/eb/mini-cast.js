'use strict';
// Небольшие фигуры в собственной системе координат. X — взгляд вперёд,
// Y — высота от сиденья, Z — к окну. Связи с суставами остаются на GPU.
globalThis.ebMiniCast=({fine,joint,tri,ball,rod,box},air)=>{
  const {cos,sin,PI,hypot}=Math;
  const actors=[];
  const set=(base,offset)=>joint(base+offset);
  const gold='#e8a24e',cream='#f2dcbc',boot='#271c25',claret='#882634',sea='#18525b';
  const looks=[
    // Пальто, шарф, волосы, кожа, причёска.
    [sea,'#d07832','#542c25','#e7a176','tail'],
    ['#414662','#d4a557','#3a2826','#d78b60','beard'],
    [claret,'#fde1b5','#a04e23','#e7a474','bun'],
    ['#28435a','#9d2c30','#493129','#ecad80','wool'],
    ['#774034','#9cb0a9','#c9aea0','#db9269','crop'],
    ['#653349','#d39155','#361d1e','#c27c52','beret'],
    ['#172f4a','#d7ccbd','#4c322d','#df9060','cap'],
    ['#14534e','#a8342c','#7e341c','#edaa80','bun'],
    ['#62342c','#f5c074','#b67a46','#d88363','bob'],
    ['#103b57','#a5d8ce','#39241e','#b37450','crop'],
    ['#31574e','#cd9b32','#b1642f','#f3be97','earmuff'],
    ['#30304f','#eda84f','#d2c9ad','#c78661','captain'],
    ['#54462e','#238e9b','#2d1f24','#b87953','braid']
  ];
  // Профиль из эллиптических сечений [высота, продольный центр, два радиуса].
  function shape(mat,rows,n,offset=0){
    let prev;
    for(let i=0;i<rows.length;i++){
      const [y,x,a,b,z=offset]=rows[i],l=rows[i-1]||rows[i],h=rows[i+1]||rows[i];
      const row=[];
      for(let j=0;j<n;j++){
        const c=cos(j*2*PI/n),s=sin(j*2*PI/n);
        const nx=c*b, nz=s*a;
        const ny=-(nx*(h[1]-l[1]+c*(h[2]-l[2]))+nz*((h[4]??offset)-(l[4]??offset)+s*(h[3]-l[3])))/(h[0]-l[0]||1);
        const len=hypot(nx,ny,nz)||1;
        row.push([[x+a*c,y,z+b*s],[nx/len,ny/len,nz/len]]);
      }
      if(prev)for(let j=0;j<n;j++){
        const k=(j+1)%n,[p,r]=row[j],[q,s]=row[k],[u,v]=prev[k],[w,z]=prev[j];
        tri(mat,p,q,u,r,s,v);tri(mat,p,u,w,r,v,z);
      }
      prev=row;
    }
  }
  // В профиль улыбка огибает щёку. Уголки тоньше, середина мягко опущена.
  function smile(mat,x,y,w,rise,thick,depth){
    let a,b;
    const n=fine?10:4;
    for(let i=0;i<=n;i++){
      const k=i*2/n-1,t=k*k;
      const p=[x-depth*t,y+rise*t,w*k];
      const q=[p[0],p[1]-thick*(1-.89*t),p[2]];
      if(i){
        tri(mat,a,p,b);tri(mat,p,q,b);
      }
      a=p;b=q;
    }
  }
  // Эллипсоиды без нулевых граней у полюсов. При таком масштабе гладкие
  // нормали позволяют отдать больше геометрии лицам и вышивке.
  function oval(mat,p,r,segments,rings,angles){
    const [x,y,z]=r,[a=0,b=0,c=0]=angles||[];
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c);
    function rotate(x,y,z){
      const v=y*ca-z*sa,w=y*sa+z*ca,u=x*cb+w*sb;
      return [u*cc-v*sc,u*sc+v*cc,w*cb-x*sb];
    }
    let prev;
    for(let i=0;i<=rings;i++){
      const lat=PI*(i/rings-.5),h=sin(lat),rad=cos(lat),row=[];
      for(let j=0;j<segments;j++){
        const angle=j*PI*2/segments,dx=cos(angle)*rad,dz=-sin(angle)*rad;
        const v=rotate(x*dx,y*h,z*dz);
        const len=hypot(dx/x,h/y,dz/z);
        row.push([[v[0]+p[0],v[1]+p[1],v[2]+p[2]],rotate(dx/x/len,h/y/len,dz/z/len)]);
      }
      if(prev)for(let j=0;j<segments;j++){
        const k=(j+1)%segments,[u,r]=prev[j],[v,s]=prev[k],[w,t]=row[k],[q,m]=row[j];
        if(i>1)tri(mat,u,v,w,r,s,t);
        if(i<rings)tri(mat,u,w,q,r,t,m);
      }
      prev=row;
    }
  }

  // Дед Мороз. Для полушубка профиль от пояса до груди изогнут через
  // подоконник. Орнамент, высокий околыш и мех — собственная геометрия.
  function frost(){
    const base=actors.length*8;
    actors.push({job:'frost',origin:[98,90.6,58.4],facing:-1,side:1,k:1.35,phase:.24});
    const red='#b71327',ruby='#76102a',fur='#fff4db',ice='#d4e5ee',warm='#f5c074';
    const skin='#eb9874',glint='#fff9b7',steel='#3e677a';
    const n=fine?15:8;
    const o=(mat,x,y,z,w,h,d,rot,s=7,r=4)=>oval(mat,[x,y,z],[w,h,d],fine?s:4,fine?r:3,rot);
    const seam=(color,a,b,r=.086)=>rod(color,a,b,r,r,4);
    set(base,0);
    shape(red,[[-1,-10,2.4,4],[5.96,-7.82,2.83,5.51],[8,-3.15,3.8,5.68],
      [11.42,-.57,4.52,6.04],[15,0,4.51,6.47],[17.31,.1,3.81,5.44],[18.48,.3,2.1,2.2]],n);
    shape(fur,[[15.3,.24,4.05,5.82],[17.15,.36,4.74,6.22],[18.64,.6,3.84,4.33],[19.63,.88,2.32,2.6]],n);
    for(const s of [-1,1]){
      if(fine){
        o(ice,3.67,15.2,s*2.83,1.04,3.46,1.38,[.63*s,.12,-.22]);
        for(let i=0;i<5;i++){
          const a=i*.347;
          o(i%2?ice:fur,.49+3.68*sin(a),17.55-i*.31,5.57*cos(a)*s,1.22,1.44,1.2);
        }
      }
      for(let i=0;i<3;i++){
        const x=[2.12,3.71,4.12][i],y=9.51+i*1.83;
        if(fine)o(warm,x,y,1.9*s,.24,.31,.33);
        seam(warm,[x,y,1.9*s],[x+.48,y-.09,0],.113);
      }
      seam(fur,[.76,8.06,.5*s],[4.02,11.42,.5*s],.55);
      seam(fur,[4.02,11.42,.5*s],[4.61,15.2,.5*s],.55);
    }
    set(base,1);
    shape(skin,[[0,1.24,.57,.99],[.65,.63,2.39,2.16],[1.68,.37,2.73,2.66],[2.65,.13,3.03,2.87],
      [3.51,-.14,2.99,2.7],[4.22,-.13,3.14,2.91],[5.93,-.33,2.88,2.57],[6.79,-.56,.52,.7]],n);
    // Полукруглая шапка с клиньями, кантами и камнем в оправе.
    shape(red,[[4.94,-.32,3.97,3.84],[6.52,-.37,3.98,3.77],[7.95,-.47,3.61,3.49],
      [9.18,-.51,2.67,2.43],[9.84,-.51,1.19,1.08],[9.91,-.51,.03,.03]],n);
    shape(fur,[[4.53,-.24,3.51,3.4],[4.92,-.31,4.36,4.01],[5.87,-.33,4.42,4.09],[6.44,-.37,3.91,3.81]],n);
    shape(warm,[[6.36,-.37,4.12,3.97],[6.68,-.37,4.08,3.91]],n);
    o(warm,3.72,6.85,0,.39,1.03,.86);
    o(steel,4.01,6.87,0,.26,.72,.54);
    if(fine){
      for(let j=0;j<14;j++){
        const a=j*PI/7,dx=cos(a),dz=sin(a);
        o(j%3?fur:ice,-.26+3.93*dx,5.52+.08*cos(j*4),3.7*dz,.56,.82,.96,[0,-a,.1],6,4);
        const start=[3.98*dx-.34,6.5,3.81*dz];
        const high=[3.63*dx-.44,8.07,3.53*dz];
        const peak=[2.68*dx-.5,9.21,2.45*dz];
        seam(warm,start,high,.095);seam(glint,high,peak,.088);seam(warm,peak,[-.5,10,0],.073);
        const edge=a+PI/14;
        const tip=[3.97*cos(edge)-.41,7.38,3.81*sin(edge)];
        seam(warm,tip,high,.072);seam(warm,tip,start,.072);
        const next=a+PI/7;
        seam(warm,tip,[3.63*cos(next)-.44,8.07,3.53*sin(next)],.068);
        seam(warm,tip,[3.98*cos(next)-.34,6.5,3.81*sin(next)],.072);
        o(glint,...tip,.124,.144,.123,undefined,5,3);
      }
      o(warm,-.46,9.89,0,.75,.33,.68);
      o(glint,4.26,7.14,.16,.069,.147,.105);
    }else{
      for(let i=0;i<8;i++){
        const c=cos(i*PI/4),s=sin(i*PI/4),peak=[2.8*c-.5,9.29,2.52*s];
        seam(glint,[4.08*c-.37,6.52,3.86*s],[3.64*c-.47,7.95,3.54*s],.047);
        seam(glint,[3.64*c-.47,7.95,3.54*s],peak,.047);
        seam(glint,peak,[-.5,10,0],.047);
      }
    }
    // Каскад локонов свисает на грудь. Основа бороды непрерывна в обоих режимах.
    shape(ice,[[-6.58,4.31,.14,.23],[-5.66,4.08,.64,1.11],[-3.4,3.08,1.12,2.09],
      [-1.12,2.09,1.73,2.64],[.41,1.32,2.31,2.91],[1.55,1.04,1.78,2.86]],n);
    smile('#722739',4,1.27,1.38,.29,.45,.21);
    smile('#fff0d3',4.02,1.26,1.01,.18,.17,.12);
    o(fur,3.58,.44,0,.42,.29,1.27);
    for(const s of [-1,1]){
      o(ice,-1.69,2.04,2.43*s,1.65,3.16,1.06,[-.21*s]);
      o(fur,.97,1.61,2.39*s,1.49,2.36,.74,[-.2*s,.12,-.26]);
      o('#e88c6a',2.073,2.59,1.54*s,.69,.59,.78,[0,-s*.59,.15]);
      o(fur,3.56,1.98,1.09*s,.77,.57,1.5,[-.11*s,-.19*s,.07]);
      o(fur,2.66,4.14,1.28*s,.44,.255,1.01,[.05*s,.46*s,.02]);
      const r=[0,.44*s,0];
      o('#ffeedb',2.51,3.42,1.26*s,.222,.298,.61,r);
      o('#234a63',2.72,3.41,1.34*s,.148,.269,.27,r);
      if(fine){
        o('#141529',2.815,3.415,1.39*s,.093,.19,.172,r);
        o('#fffdfa',2.91,3.506,1.38*s,.053,.066,.059);
        seam('#743c32',[2.89,3.56,.78*s],[2.37,3.67,1.89*s],.054);
        o(fur,2.55,4.09,s*1.72,.29,.19,.81,[.32*s,.64*s,0]);
        for(let j=0;j<4;j++){
          o(j%2?ice:fur,-1.68+j*.52,2.23-.13*j,(2.86+j*.08)*s,.46,2.65,.36,[-.1*s,-.05,-.13-.03*j]);
          o(j%2?ice:fur,3.59-j*.27,-.67-j*.47,(1.33+j*.45)*s,.46,1.75,.46,[.17*s,.12,.32]);
        }
        for(let j=0;j<3;j++)o(fur,3.94,1.7+j*.16,(.98+.23*j)*s,.47,.21,1.14,[-.13*s,.37*s,.02]);
        for(let j=0;j<3;j++)o(fur,3.72-j*.21,-.37-j*.29,(.46+j*.52)*s,.55,1.07,.5,[.23*s,.18,.39]);
      }
    }
    for(let j=-3;j<=3;j++){
      const d=Math.abs(j);
      const rows=[];
      for(let m=0;m<=(fine?7:3);m++){
        const t=m/(fine?7:3),u=1-t;
        const x=3.63-.23*d+.78*u+.21*sin(9*t+j*1.6);
        const z=j*(.18+.49*t)+.18*cos(t*8+j);
        const r=.021+.54*sin(t*PI)**.63;
        rows.push([-.1-.16*d-u*(6.47-.43*d),x,r,r*.81,z]);
      }
      shape(j%2?fur:ice,rows,fine?6:4);
    }
    shape('#e78b67',[[1.98,3.44,.27,.39],[2.25,3.38,.74,.72],[2.63,3.31,.91,.76],
      [2.91,3.21,.74,.57],[3.22,2.97,.59,.42],[4.02,2.74,.26,.27]],fine?12:6);
    if(fine)o('#ffba8d',4.12,2.68,-.17,.085,.084,.144);
    for(let arm=0;arm<2;arm++){
      set(base,2+arm*3);
      shape(red,[[-8.75,0,.4,.4],[-7.55,0,2.1,2.16],[-2.2,0,2.31,2.31],[.6,0,2.22,2.18],[2.12,0,.3,.3]],fine?10:6);
      set(base,3+arm*3);
      shape(red,[[-6.58,0,1.52,1.52],[-4.08,0,2.31,2.31],[-.12,0,1.92,1.92],[1.68,0,.35,.35]],fine?10:6);
      shape(fur,[[-6.71,0,1.78,1.74],[-6.39,0,2.53,2.53],[-4.72,0,2.46,2.46],[-4.41,0,2.23,2.23]],fine?10:6);
      shape(warm,[[-4.38,0,2.36,2.36],[-4.03,0,2.34,2.34]],fine?10:6);
      if(fine)for(let j=0;j<8;j++){
        const a=j*PI/4;
        o(j%2?ice:fur,2.24*cos(a),-5.51,2.24*sin(a),.62,1.21,.97,[0,-a,.14],6,4);
        const mid=[2.19*cos(a+.39),-2.85,2.19*sin(a+.39)];
        for(const v of [a,a+.785])seam(warm,[2.32*cos(v),-4.1,2.32*sin(v)],mid,.095);
      }
      set(base,4+arm*3);
      if(!arm){
        o(red,0,1.72,0,1.59,2.61,1.08,undefined,10,6);
        o(ruby,-1.34,1.48,-.31,.66,1.46,.65,[0,0,.53]);
        for(let j=0;j<6;j++){
          const a=j*PI/3;
          seam(glint,[0,2,-1.09],[1.22*cos(a),2+1.23*sin(a),-.91],.082);
        }
        o(warm,0,2,-1.1,.28,.26,.12);
      }else{
        o(red,1.59,0,0,2.43,1.15,1.67,undefined,10,6);
        o(ruby,1.71,.16,1.4,1.28,.72,.68,[.06,-.34,0]);
        if(fine)for(const d of [-1,1])seam(warm,[1.12,1.14,d*.77],[2.83,1.06,0],.078);
      }
    }
  }
  function person(job,style,origin,facing,side,k,phase){
    const base=actors.length*8;
    actors.push({job,origin,facing,side,k,phase});
    const [coat,scarf,hair,skin,cut]=looks[style];
    const full=fine,detail=fine&&side===1,hat=cut==='wool'||cut==='cap'||cut==='captain';
    const orb=(mat,x,y,z,w,h,d,angles)=>oval(mat,[x,y,z],[w,h,d],detail?8:5,detail?4:3,angles);
    const line=(mat,a,b,r)=>rod(mat,a,b,r,r,5);
    const trim=(mat,a,b,r=.075)=>rod(mat,a,b,r,r,4);
    set(base,0);
    // Спина опирается на кресло. Рукава и шарф перекрывают стыки при наклоне.
    shape(coat,full?[
      [-2,0,3.8,4.7],[1,.23,4,5.1],[4.3,.44,3.37,4.29],[6,.21,3.87,4.83],
      [7,.14,3.52,4.51],[12,.2,3.97,5.46],[15,.1,3.6,6.12],[16.4,.15,3.3,5.8],
      [17.6,.38,2.77,4.2],[18.4,.61,2.1,2.2]
    ]:[[-2,0,4,5],[14,.1,3.85,6],[18,.52,2,2]],full?10:6);
    if(full){
      orb(coat,1.3,1,0,4.02,2.61,4.9);
      line(skin,[.66,17,0],[1.1,21,0],1.74);
      for(const s of [-1,1]){
        const v=[3.78,11,.12*s];
        tri(scarf,[2.65,17.92,1.73*s],[3.3,16,3.46*s],v);
        tri(coat,[3.3,16,3.46*s],[3.08,14,4.4*s],v);
      }
      for(let i=0;i<3;i++)orb(gold,4.07,8.8+i*2.7,.1,.23,.27,.25);
    }
    shape(scarf,[[16.69,.55,2.87,3.48],[18.4,.4,3.44,3.65],[19.63,.93,2.13,2.27]],full?10:5);
    if(full){
      shape(scarf,[[17.8,.61,3.25,3.35],[18.2,.51,3.63,3.8],[18.56,.54,3.24,3.65]],8);
      if(job==='helm'){
        for(const s of [-1,1]){
          box(gold,[.1,17.92,4.52*s],[3.77,.6,2.1],0,[.27*s,0,0]);
          for(let j=0;j<3;j++)orb(gold,3.81,10.22+2.55*j,s*1.76,.21,.33,.32);
        }
      }else{
        const tail=scarf===cream?scarf:style%2?cream:gold;
        const end=style===2?9.8:11.82;
        shape(scarf,[[end,4.36,.41,1.12],[15.2,3.96,.6,1.17],[18.46,2.6,.89,1.09]],7,1.26);
        for(const dy of [0,.49])shape(tail,[[end+dy,4.36,.48,1.21],[end+dy+.25,4.36,.48,1.21]],7,1.26);
        if(style===2||style===5||style===7){
          orb(gold,3.01,17.5,2.73,.63,.66,.55);
          orb('#116266',3.24,17.51,3,.43,.48,.46);
        }
      }
    }
    set(base,1);
    // Затылок, скулы, подбородок и линия надбровья. У каждого своя форма носа и волос.
    const long=['tail','bob','bun','beret','braid','earmuff'].includes(cut);
    const chin=long?1.39:1.75,nose=long?.55:style===4?.77:.68;
    const jaw=style===1||style===6?2.36:long?1.99:2.19;
    shape(skin,full?[
      [.17,1.1,.13,.16],[.54,1.03,1.57,chin],[1.45,.17,2.46,jaw],
      [2.78,-.13,2.99,2.69],[3.48,-.32,2.92,2.55],[4.19,-.36,3.14,2.66],
      [5.06,-.34,2.96,2.59],[6.71,-.47,1.99,2.18],[7,-.6,.2,.1]
    ]:[[.14,1.5,.9,1.46],[2.5,-.05,3,2.69],[6,-.3,2.61,2.4]],detail?14:full?10:6);
    shape(skin,[[2.15,2.69,.2,.39],[2.39,2.86,nose,.52],[2.68,2.81,.87*nose,.48],
      [3.76,2.48,.31,.29],[4.05,2.36,.12,.17]],detail?8:full?6:4);
    shape(hair,[[long?-1:.7,-2.16,.94,long?2.54:1.55],[2.83,-1.77,1.84,2.89],
      [4.67,-.66,3.12,2.98],[6.1,-.28,3.06,2.96],[7.56,-.52,.23,.18]],full?10:5);
    const iris=['#215461','#293843','#556239','#166f80','#365675','#583627'][style%6];
    for(const s of [-1,1]){
      const gaze=[0,s*.47,.02];
      orb('#fae7ce',2.24,3.44,1.19*s,.257,.256,.511,gaze);
      orb(iris,2.435,3.43,1.29*s,.158,.237,.232,gaze);
      if(full){
        orb('#201a26',2.545,3.44,1.33*s,.108,.167,.153,gaze);
        oval('#fffaef',[2.64,3.519,1.34*s],[.071,.079,.063],4,3);
        trim('#56302b',[2.58,3.574,.85*s],[2.068,3.64,1.74*s],long?.063:.054);
        trim(hair,[2.6,4.04,.74*s],[2.31,4.22,1.38*s],long?.076:.117);
        trim(hair,[2.31,4.22,1.38*s],[1.77,4.08,1.99*s],.078);
        if(!hat)orb(hair,.66,4.74,2.34*s,1.31,1.12,.64);
      }else tri(hair,[2.64,4,.85*s],[2.65,4.3,.81*s],[2.03,4.16,1.74*s]);
    }
    smile(long?'#a23b38':'#883e34',2.746,1.56,job==='wave'?.95:.79,job==='wave'?.3:.146,long?.186:.13,.155);
    if(full){
      orb(hair,-.47,5.93,.16,3.18,1.67,2.87);
      if(!hat)for(let j=0;j<(detail?5:3);j++){
        const z=1.69+j*.244;
        const w=cut==='crop'?1.46:long?2.3:1.61;
        orb(hair,-1.42+j*.23,4.79-j*.15,z,1.08,w-j*.082,.47,[0,.16,-.71]);
      }
      if(!hat&&detail){
        const part=style===2||style===4?-1:1;
        for(let j=0;j<3;j++){
          orb(hair,1.82-.24*j,5.64+.37*j,part*(.62+.23*j),1.01,.71,2.33,[.25*part,.26*part,-.27]);
        }
      }
      if(cut==='beard'||cut==='cap'||cut==='captain'){
        shape(hair,[[-.33,1.6,.72,.69],[.61,.62,2.57,1.86],[1.29,.95,1.89,2.22]],10);
        for(const s of [-1,1]){
          orb(hair,2.75,1.99,.65*s,.36,.25,.79,[.22*s,.32*s]);
        orb(hair,1.01,1.26,s*1.89,1.82,.57,.45,[.14*s,.31*s,-.37]);
        }
      }
      for(const s of [-1,1]){
        orb(skin,-.21,2.8,s*2.53,.61,.91,.42);
        orb('#bc7152',-.16,2.88,s*2.88,.31,.54,.097);
        if(detail&&long)orb(gold,-.12,1.88,s*2.84,.22,.33,.2);
      }
    }
    if(cut==='tail'||cut==='bun'){
      ball(hair,[-3.35,cut==='bun'?5.98:2.86,0],cut==='bun'?[2,1.96,2.1]:[1.46,3.37,1.71],full?9:5,full?5:3,[0,0,-.26]);
      if(full)line(gold,[-3.2,4,0],[-3.29,4.33,0],1.47);
    }else if(hat){
      const navy=cut!=='wool';
      shape(navy?coat:scarf,[[4.49,-.28,3.42,3.15],[5.55,-.25,3.61,3.34],
        [7.71,navy?.26:-.94,navy?4.13:2.5,navy?3.77:2.51],[8.49,-.91,.1,.16]],full?11:5);
      if(navy){
        orb(boot,2.7,4.61,0,2,.34,3.23);
        if(full){
          orb(gold,3.55,6.42,0,.34,.7,.79);
          shape(gold,[[5.12,-.28,3.65,3.44],[5.45,-.27,3.65,3.45]],12);
          for(const s of [-1,1]){
            trim(gold,[3.73,6.22,0],[3.71,6.67,1.59*s],.13);
            orb(gold,.27,5.63,3.28*s,.44,.38,.16);
          }
          if(cut==='captain')shape(gold,[[5.81,-.22,3.91,3.63],[5.95,-.2,3.91,3.63]],10);
        }
      }else{
        orb(cream,-1.55,8.46,0,1.39,1.49,1.56);
        if(full)shape(cream,[[4.51,-.22,3.49,3.2],[5.67,-.26,3.7,3.45]],10);
        if(full)for(let i=0;i<13;i++){
          const a=i*PI/6.5;
          trim(cream,[-.26+3.46*cos(a),4.61,3.2*sin(a)],[-.3+3.69*cos(a),5.58,3.34*sin(a)],.117);
          trim(scarf,[-.31+3.61*cos(a),5.68,3.35*sin(a)],[-.88+2.6*cos(a),7.64,2.58*sin(a)],.061);
        }
      }
    }else if(cut==='beret'){
      orb(scarf,-.76,6.2,.63,4.38,1.81,3.91,[.29,.1,.06]);
      orb(coat,-1.27,7.92,.45,.5,.5,.47);
      orb(cream,1.21,5.64,3.61,.59,.63,.39);
    }else if(cut==='earmuff'){
      for(const s of [-1,1]){
        orb(cream,-.17,2.97,2.88*s,1.33,1.63,.88);
        orb(scarf,-.15,3.04,3.51*s,.95,1.04,.44);
        trim(scarf,[-.31,3.3,3.22*s],[-.38,6.34,2.75*s],.35);
        trim(scarf,[-.38,6.34,2.75*s],[-.47,7.63,0],.35);
      }
    }else if(cut==='braid'){
      for(let i=0;i<(full?7:4);i++)orb(hair,-3.15+.16*(i%2),4.63-i,1.97+.16*i,.93,1.1,.78);
      orb(scarf,-3.06,-.83,2.72,.92,.4,.78);
    }
    if(style===4||style===0||style===9){
      const metal=style===4?'#b58145':'#3e2d31';
      trim(metal,[3.27,3.3,-.56],[3.27,3.3,.56],.089);
      for(const s of [-1,1]){
        // Очки сидят на переносице, а дужки проходят точно над ушами.
        const ring=full?10:6;
        let last;
        for(let i=0;i<=ring;i++){
          const a=i*PI*2/ring,u=cos(a),v=sin(a);
          const p=[2.84-.38*u,3.39+.72*v,(1.33+.99*u)*s];
          if(last)trim(metal,last,p,full?.082:.118);
          last=p;
        }
        trim(metal,[2.46,3.42,2.29*s],[-.47,3.51,2.86*s],.096);
      }
    }
    for(let arm=0;arm<2;arm++){
      const near=!arm;
      if(!full&&!near&&job!=='wave')continue;
      set(base,2+arm*3);
      shape(coat,full?[[-8.75,0,.32,.4],[-7.55,0,1.97,1.8],[-5.34,0,1.73,1.86],
        [-1.23,0,2.1,2.1],[1,.09,1.78,1.9],[1.84,.12,.43,.48]]:[[-8,0,1.69,1.83],[1.12,0,2.07,2.1]],full?8:5);
      set(base,3+arm*3);
      shape(coat,full?[[-6.58,0,1.24,1.32],[-5.63,0,1.56,1.43],[-4.8,0,1.42,1.46],
        [-2.4,-.17,1.88,1.69],[.43,0,1.72,1.68],[1.79,0,.33,.32]]:[[-6.43,0,1.24,1.32],[.55,0,1.83,1.65]],full?7:5);
      if(full)shape(job==='helm'?gold:scarf,[[-6.65,0,1.31,1.4],[-5.91,0,1.57,1.56]],8);
      set(base,4+arm*3);
      if(job==='wave'&&near){
        orb(skin,0,1.02,0,1.15,1.62,.66);
        for(let f=0;f<4;f++){
          const a=f-1.5;
          const h=1.27-.13*a*a;
          oval(skin,[a*.648,2.83-.11*a*a,.08],[.274,h,.268],full?6:4,full?4:3,[.045,0,-.153*a]);
        }
        orb(skin,1.22,1.41,.2,.434,1.04,.43,[.19,0,-.68]);
      }else{
        orb(skin,.79,0,0,1.41,.83,1.01);
        if(full){
          const s=near?1:-1;
          orb(skin,1.2,.51,-.66*s,1.06,.43,.45,[.12,.22*s,.1]);
          if(near||detail)for(let f=0;f<4;f++){
            const a=f-1.5;
            const grip=job==='talk'||job==='listen'?.07:.54;
            oval(skin,[1.87-.12*a*a,.368*a,.46*s],[.98-.076*a*a,.237,.31],6,3,[0,s*grip,.03*a]);
          }
        }
      }
      if(near&&(job==='book'||job==='map')){
        const cover=job==='map'?cream:'#284744';
        for(const s of [-1,1]){
          const center=[.2,2,s*1.98-3.74];
          const tilt=[0,.21*s,-.22];
          box(cover,center,[.7,5.63,4.27],0,tilt);
          if(full){
            if(job==='book')box(cream,[-.14,2,center[2]],[.58,5.28,4.05],0,tilt);
            if(job==='book'){
              for(const v of [-1,1])box(gold,[.7+v*.45,2+v*1.92,center[2]],[.14,.21,4.02],0,tilt);
              box(claret,[-.42,-.45,center[2]+s*1.66],[.22,2.07,.42],0,tilt);
              box(gold,[.54,2.22,center[2]],[.15,1.23,1.23],0,[.79,.21*s,-.22]);
            }else{
              // Путь по двум листам складывается вместе с картой.
              const paper=(u,v)=>{
                const dx=-.46*cos(.21)+s*u*sin(.21);
                return [.2+dx*cos(.22)+v*sin(.22),2+v*cos(.22)-dx*sin(.22),center[2]+u*cos(.21)+.46*s*sin(.21)];
              };
              for(let j=-1;j<2;j++)trim('#669fa8',paper(-1.88,j),paper(1.88,j),.059);
              for(const i of [-1,1])trim('#669fa8',paper(i,-2.36),paper(i,2.36),.047);
              const path=[paper(-1.74,1.62*s),paper(-.77,.84*s),paper(.92,.9*s),paper(1.71,-1.38*s)];
              for(let i=1;i<path.length;i++)trim(claret,path[i-1],path[i],.105);
              for(const p of path)oval('#b8442c',p,[.19,.19,.19],5,3);
            }
          }
        }
      }
      if(near&&job==='tea'){
        rod(cream,[1.15,-.88,-1.31],[1.15,1.72,-1.31],1.27,1.5,full?10:5);
        if(full){
          rod(boot,[1.15,1.71,-1.31],[1.15,1.75,-1.31],1.32,1.28,10);
          rod(gold,[1.15,1.27,-1.31],[1.15,1.43,-1.31],1.51,1.52,10);
          trim(cream,[2.52,1.12,-1.31],[3.32,1.31,-1.31],.14);
          trim(cream,[3.32,1.31,-1.31],[3.47,.38,-1.31],.16);
          trim(cream,[3.47,.38,-1.31],[2.28,-.35,-1.31],.14);
        }
      }
    }
  }
  if(air){
    for(const s of [1,-1]){
      person('helm',s>0?6:11,[909,187,78*s],-1,s,2.24,s>0?.4:4.7);
      person('map',s>0?7:12,[667,187,77*s],1,s,2.21,s>0?1.6:5);
    }
  }else{
    const seat=(i,s,f,job,style,phase,k=1)=>person(job,style,[620+i*58-f*11.05,91,s*34],f,s,k,phase);
    seat(0,1,1,'wave',3,.11);
    seat(1,1,-1,'book',0,1.81);
    seat(2,1,1,'talk',1,.26);
    seat(2,1,-1,'listen',2,.26,.963);
    seat(3,1,-1,'wave',5,4.57,.96);
    seat(4,1,1,'tea',4,1.18);
    seat(0,-1,-1,'listen',8,2.4);
    seat(2,-1,1,'book',9,3);
    seat(4,-1,-1,'wave',10,2.03);
    frost();
  }
  return actors;
};
