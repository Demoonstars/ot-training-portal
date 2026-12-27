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
    ['#653349','#d39155','#361d1e','#c27c52','bob'],
    ['#172f4a','#d7ccbd','#4c322d','#df9060','cap'],
    ['#14534e','#a8342c','#7e341c','#edaa80','bun']
  ];
  // Профиль из эллиптических сечений [высота, продольный центр, два радиуса].
  function shape(mat,rows,n,offset=0){
    let prev;
    for(let i=0;i<rows.length;i++){
      const [y,x,a,b]=rows[i],l=rows[i-1]||rows[i],h=rows[i+1]||rows[i];
      const row=[];
      for(let j=0;j<n;j++){
        const c=cos(j*2*PI/n),s=sin(j*2*PI/n);
        const nx=c*b, nz=s*a;
        const ny=-(nx*(h[1]-l[1]+c*(h[2]-l[2]))+nz*s*(h[3]-l[3]))/(h[0]-l[0]||1);
        const len=hypot(nx,ny,nz)||1;
        row.push([[x+a*c,y,offset+b*s],[nx/len,ny/len,nz/len]]);
      }
      if(prev)for(let j=0;j<n;j++){
        const k=(j+1)%n,[p,r]=row[j],[q,s]=row[k],[u,v]=prev[k],[w,z]=prev[j];
        tri(mat,p,q,u,r,s,v);tri(mat,p,u,w,r,v,z);
      }
      prev=row;
    }
  }
  function person(job,style,origin,facing,side,k,phase){
    const base=actors.length*8;
    actors.push({job,origin,facing,side,k,phase});
    const [coat,scarf,hair,skin,cut]=looks[style];
    const full=fine,detail=fine&&side===1,hat=cut==='wool'||cut==='cap';
    const orb=(mat,x,y,z,w,h,d)=>ball(mat,[x,y,z],[w,h,d],detail?7:5,detail?4:3);
    const line=(mat,a,b,r)=>rod(mat,a,b,r,r,5);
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
    if(detail){
      shape(scarf,[[17.8,.61,3.25,3.35],[18.2,.51,3.63,3.8],[18.56,.54,3.24,3.65]],8);
      if(hat||cut==='bun')box(scarf,[3.87,14.3,1.47],[1.03,7.44,1.88],0,[.01,-.4,.14]);
    }
    set(base,1);
    // Затылок, скулы, подбородок и линия надбровья. У каждого своя форма носа и волос.
    shape(skin,full?[
      [.17,1.1,.13,.16],[.54,1.03,1.57,1.45],[1.45,.17,2.46,2.12],
      [2.78,-.13,2.99,2.69],[3.48,-.32,2.92,2.55],[4.19,-.36,3.14,2.66],
      [5.06,-.34,2.96,2.59],[6.71,-.47,1.99,2.18],[7,-.6,.2,.1]
    ]:[[.14,1.5,.9,1.46],[2.5,-.05,3,2.69],[6,-.3,2.61,2.4]],detail?14:full?10:6);
    shape(skin,[[2.1,2.62,.21,.53],[2.44,2.88,.8,.58],[4,2.46,.24,.31]],full?6:3);
    const long=['tail','bob','bun'].includes(cut);
    shape(hair,[[long?-1:.7,-2.16,.94,long?2.54:1.55],[2.83,-1.77,1.84,2.89],
      [4.67,-.66,3.12,2.98],[6.1,-.28,3.06,2.96],[7.56,-.52,.23,.18]],full?10:5);
    if(!full){
      for(const s of [-1,1]){
        ball('#452527',[2.46,3.47,1.19*s],[.25,.214,.33],4,3);
        tri(hair,[2.64,4,.85*s],[2.65,4.3,.81*s],[2.03,4.16,1.74*s]);
      }
      line('#983934',[2.69,1.62,-.69],[2.69,1.62,.69],.112);
    }
    if(full){
      orb(hair,-.47,5.93,.16,3.18,1.67,2.87);
      if(detail&&long){
        for(let j=0;j<4;j++){
          const z=1.88+j*.29;
          ball(hair,[-1.24+j*.18,4.46-j*.14,z],[1.35,2.52-j*.12,.32],6,4,[0,.15,-.74]);
        }
      }
      if(cut==='beard'||cut==='cap'){
        shape(hair,[[-.33,1.6,.72,.69],[.61,.62,2.57,1.86],[1.49,.95,1.97,2.22]],10);
        orb(hair,2.79,1.99,0,.42,.33,1.05);
      }
      for(const s of [-1,1]){
        orb(skin,-.21,2.8,s*2.53,.61,.91,.42);
        if(detail&&long)orb(gold,-.12,1.88,s*2.84,.22,.33,.2);
        // Линия века и бровь остаются различимы в профиль.
        orb('#452527',2.27,3.47,1.22*s,.241,.15,.28);
        if(detail){
          orb('#f8dfbc',2.472,3.52,1.371*s,.057,.058,.061);
          line('#64392d',[2.46,3.56,1.02*s],[2.09,3.55,1.77*s],.065);
        }
        line(hair,[2.58,4.04,.8*s],[2.08,4.15,1.74*s],.088);
        if(detail){
          line('#913f35',[2.73,1.45,0],[2.45,1.57,.82*s],.081);
          if(!hat)orb(hair,.66,4.74,2.34*s,1.31,1.12,.64);
        }
      }
    }
    if(cut==='tail'||cut==='bun'){
      ball(hair,[-3.35,cut==='bun'?5.98:2.86,0],cut==='bun'?[2,1.96,2.1]:[1.46,3.37,1.71],full?9:5,full?5:3,[0,0,-.26]);
      if(full)line(gold,[-3.2,4,0],[-3.29,4.33,0],1.47);
    }else if(hat){
      const navy=cut==='cap';
      shape(navy?coat:scarf,[[4.49,-.28,3.42,3.15],[5.55,-.25,3.61,3.34],
        [7.71,navy?.26:-.94,navy?4.13:2.5,navy?3.77:2.51],[8.49,-.91,.1,.16]],full?11:5);
      if(navy){
        orb(boot,2.7,4.61,0,2,.34,3.23);
        if(full){
          orb(gold,3.55,6.42,0,.34,.7,.79);
          shape(gold,[[5.12,-.28,3.65,3.44],[5.45,-.27,3.65,3.45]],12);
        }
      }else{
        orb(cream,-1.55,8.46,0,1.39,1.49,1.56);
        if(full)shape(cream,[[4.51,-.22,3.49,3.2],[5.67,-.26,3.7,3.45]],10);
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
        orb(skin,0,1.02,0,1.08,1.67,.68);
        if(full)for(let f=0;f<4;f++){
          const a=f-1.5;
          line(skin,[a*.48,1.95,0],[a*.7,4.24-.24*a*a,0],.236);
        }
        line(skin,[.66,.86,0],[1.67,2.24,0],.34);
      }else{
        orb(skin,1,0,0,1.61,.87,1.09);
        if(full)orb(skin,.95,.56,-.56,.96,.53,.58);
      }
      if(near&&(job==='book'||job==='map')){
        const cover=job==='map'?cream:'#284744';
        for(const s of [-1,1]){
          const center=[.2,2,s*1.98-3.74];
          const tilt=[0,.21*s,-.22];
          box(cover,center,[.7,5.63,4.27],0,tilt);
          if(full){
            box(cream,[-.14,2,center[2]],[.58,5.28,4.05],0,tilt);
            if(job==='book')for(const v of [-1,1])box(gold,[.7+v*.45,2+v*1.92,center[2]],[.14,.21,4.02],0,tilt);
            else for(let j=0;j<4;j++)box(sea,[.28+.18*j,.98+j*.73,center[2]],[.18,.16,2.42+.45*sin(j)],0,tilt);
          }
        }
      }
      if(near&&job==='tea'){
        rod(cream,[1.15,-.88,-1.31],[1.15,1.72,-1.31],1.27,1.5,full?10:5);
        if(full){
          rod(boot,[1.15,1.71,-1.31],[1.15,1.75,-1.31],1.32,1.28,10);
          rod(gold,[1.15,1.27,-1.31],[1.15,1.43,-1.31],1.51,1.52,10);
        }
      }
    }
  }
  if(air){
    for(const s of [1,-1]){
      person('helm',6,[909,187,78*s],-1,s,2.24,s>0?.4:4.7);
      person('map',7,[673,187,77*s],1,s,2.21,s>0?1.6:5);
    }
  }else{
    const seat=(i,s,f,job,style,phase,k=1)=>person(job,style,[620+i*58-f*11.05,91,s*34],f,s,k,phase);
    seat(0,1,1,'wave',3,.11);
    seat(1,1,-1,'book',0,1.81);
    seat(2,1,1,'talk',1,.26);
    seat(2,1,-1,'listen',2,.26,.963);
    seat(3,1,-1,'wave',5,4.57,.96);
    seat(4,1,1,'tea',4,1.18);
    seat(0,-1,-1,'listen',5,2.4);
    seat(2,-1,1,'book',4,3);
    seat(4,-1,-1,'wave',3,2.03);
  }
  return actors;
};
