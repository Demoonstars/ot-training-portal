'use strict';
// Небольшие фигуры в собственной системе координат. X — взгляд вперёд,
// Y — высота от сиденья, Z — к окну. Связи с суставами остаются на GPU.
globalThis.ebMiniCast=({fine,joint,tri,ball,rod,box},air)=>{
  const {cos,sin,PI,hypot}=Math;
  const actors=[];
  const set=(base,offset)=>joint(base+offset);
  const gold='#e8a24e:14',cream='#f2dcbc',boot='#271c25',claret='#882634',sea='#18525b';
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
  // Координаты ориентиров внутри 313-пиксельных исходников. Вертикаль от линии
  // зрачков до губ и ширина скул различаются. Их не растягиваем до одного овала.
  // Центр, высота глаз, полуширина между зрачками, крылья носа, губы, висок,
  // коэффициенты ширины черепа, нижней челюсти и длины носа.
  const scans=[
    [163,121,56,203,246,123,.94,.87,.94], [161,114,60,195,239,122,1.02,1.03,1.08],
    [165,125,57,204,245,122,.95,.89,.97], [165,115,58,192,234,119,.97,.94,1.02],
    [164,108,58,187,230,124,1.03,1.05,1.1],[162,113,56,195,234,119,.98,.89,.94],
    [163,101,58,178,221,127,1.04,1.04,1.11],[168,112,56,195,236,117,.95,.91,.93],
    [165,110,59,184,230,120,.99,.96,.96],[162,100,60,187,231,124,1,1.02,1.1],
    [165,118,59,200,244,123,.97,.88,.99],[165,103,56,174,217,129,1.06,1.06,1.1],
    [164,106,58,189,233,118,.95,.94,1.03],[162,89,55,157,215,145,1.12,1.12,1.19]
  ];
  function portrait(style,skin){
    const santa=style===13;
    const [center,eye,gap,base,mouth,temple,width,jaw,nose]=scans[style];
    const bearded=style===6||style===11||style===1;
    const scale=santa?1.15:1;
    const lips=santa?1.36:1.48;
    // Вертикальные сечения. Линии верхней и нижней губ разделены для речи.
    // Высота, центр профиля, радиус, полуширина, выступ носа, UV по Y.
    const rows=[
      [santa?-.92:.05,1.14,.55,.72,0,305],
      [.34,.82,1.64,1.43*jaw,0,296],
      [.72,.49,2.1,1.88*jaw,0,278],
      [1.08,.22,2.41,2.07*jaw,0,mouth+21],
      [lips-.12,.17,2.57,2.2*jaw,0,mouth+(santa?14:7)],
      [lips,.14,2.54,2.23*jaw,0,mouth+(santa?11:1),-1],
      [lips,.14,2.54,2.23*jaw,0,mouth-(santa?10:1),1],
      [lips+.18,.13,2.63,2.29*jaw,0,mouth-(santa?14:8)],
      [1.96,.07,2.68,2.39*width,.02,base+9],
      [2.14,.04,2.72,2.44*width,.29,base+2],
      [2.36,.02,2.81,2.52*width,.59,base-10],
      [2.53,-.01,2.85,2.59*width,.57,base-19],
      [2.89,-.06,2.93,2.63*width,.39,eye+29],
      [3.19,-.16,2.89,2.62*width,.31,eye+13],
      [3.42,-.19,2.87,2.56*width,.27,eye],
      [3.66,-.16,2.89,2.55*width,.19,eye-13],
      [3.99,-.14,3.01,2.62*width,.13,eye-30],
      [4.34,-.16,3,2.65*width,.04,eye-47],
      [4.83,-.24,2.99,2.62*width,0,eye-77],
      [5.51,-.39,2.75,2.5*width,0,7],
      [6.36,-.49,2.1,2.11*width,0,6],
      [6.94,-.44,.52,.57,0,6]
    ];
    // От губ до надбровья экономная версия сохраняет тот же профиль.
    const lines=fine?rows:rows.filter((_,i)=>![2,4,7,8,11,17,19,21].includes(i));
    const steps=fine?[0,.12,.23,.36,.47,.59,.71,.83,.94,1,1.78,2.84,3.14]:
      santa?[0,.17,.3,.46,.64,.8,.95,1,1.86,3.14]:[0,.21,.45,.69,.92,1,2.4,3.14];
    // Лицевая область параметризована поперёк скул. Затем дуга за ушами.
    const last=steps.length-1,cols=last*2;
    const data=lines.map(([y,c,r,w,tip,py,lip])=>Array.from({length:cols},(_,i)=>{
      const s=i<last?-1:1,u=steps[Math.abs(i-last)];
      const front=u<=1,a=front?Math.asin(u):u;
      const z=sin(a)*w,az=z/width;
      const eyes=Math.max(0,1-((az-1.18)/.74)**4);
      const jawline=Math.max(0,1-(az/1.12)**2);
      const socket=Math.exp(-((y-3.42)**2)*7)*eyes;
      const cheek=Math.exp(-((y-2.85)**2)*2.1-((az-1.65)**2)*2.4);
      const nasal=tip*nose*Math.exp(-(az**2)*(y<2.64?4.7:8));
      const nostril=(y===2.36||y===2.14)?.23*Math.exp(-((az-.49)**2)*36):0;
      const smile=lip?.077*(1-jawline)*Math.min(1,Math.max(0,2.04-az)):0;
      const x=scale*(c+r*cos(a)+(front?nasal+nostril+.18*cheek-.1*socket+
        (bearded?.15*Math.max(0,1-y/2.5):0)+(santa?.65*Math.max(0,1-y/2.3):0):0));
      const y1=y+smile+(santa&&lip?.136*lip*jawline:0);
      // Нормали и координаты запекаются в Worker один раз. Текстура не ездит по коже.
      const hx=gap/1.18,dx=Math.min(temple,az*hx);
      const tx=front?dx:temple;
      const map=p=>Math.max(4,Math.min(251,Math.round(p*255/313)));
      const blink=front&&y===3.42?-.089*eyes:front&&y===3.66?-.31*eyes:front&&y===3.19?.115*eyes:0;
      const v=lip?mouth+(py-mouth)*jawline:py;
      const uv=[map(center+s*tx),map(v),Math.round(128+blink*380)];
      return {p:[x,y1,z*s],uv};
    }));
    const normal=(a,b,c,d)=>{
      const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];
      const u=c[0]-d[0],v=c[1]-d[1],w=c[2]-d[2];
      const p=y*w-z*v,q=z*u-x*w,r=x*v-y*u,k=hypot(p,q,r)||1;
      return [p/k,q/k,r/k];
    };
    for(let i=0;i<lines.length;i++)for(let j=0;j<cols;j++){
      const row=data[i],up=data[Math.min(i+1,lines.length-1)],down=data[Math.max(0,i-1)];
      // По обе стороны рта верхняя и нижняя половины сетки сшиты.
      const high=lines[i][6]===-1?data[i+2]:up,low=lines[i][6]===1?data[i-2]:down;
      const n=normal(high[j].p,low[j].p,row[(j+1)%cols].p,row[(j+cols-1)%cols].p);
      row[j].n=n.concat(row[j].uv,lines[i][6]===-1?255:0);
    }
    for(let i=1;i<lines.length;i++){
      const low=data[i-1],high=data[i],h=lines[i];
      const cavity=h[6]===1;
      const mat=cavity&&!santa?'#441e21:16':skin+(h[6]===-1||h[0]<lips?':17':':10');
      for(let j=0;j<cols;j++){
        const k=(j+1)%cols,a=low[j],b=high[j],c=high[k],d=low[k];
        if(cavity&&Math.abs(j+.5-last)>(fine?4:santa?3:2))continue;
        tri(mat,a.p,b.p,c.p,a.n,b.n,c.n);
        tri(mat,a.p,c.p,d.p,a.n,c.n,d.n);
      }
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

  // Срезы мягкой ткани. Уклон шва меняется от ряда к ряду, складки идут
  // непрерывно через локоть. Нормали берём с уже согнутой поверхности.
  function drape(mat,rows,n,seed=0,pile=false,alongX=false){
    const layers=rows.map(([y,x,rx,rz,bias=0,ripple=0,z=0],i)=>{
      const row=[];
      for(let j=0;j<n;j++){
        const a=2*PI*j/n,u=cos(a),v=sin(a);
        const t=seed+4*a+.24*i;
        const fold=ripple*(cos(t)+.47*sin(3*a-t*.28)+.33*sin(7*a+.5*i));
        const tufts=pile?.094*sin(11*a+i*.47)+.046*sin(17*a-i):0;
        const p=x+(rx+fold+tufts)*u,q=y+bias*(u+.37*v)+tufts*1.52,r=z+(rz+fold+tufts)*v;
        row.push(alongX?[q,-p,r]:[p,q,r]);
      }
      return row;
    });
    let normals;
    for(let i=0;i<rows.length;i++){
      const row=layers[i],lo=layers[i-1]||row,hi=layers[i+1]||row;
      const ns=row.map((_,j)=>{
        const a=row[(j+n-1)%n],b=row[(j+1)%n];
        const x=hi[j][0]-lo[j][0],y=hi[j][1]-lo[j][1],z=hi[j][2]-lo[j][2];
        const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
        const p=y*w-z*v,q=z*u-x*w,r=x*v-y*u,d=hypot(p,q,r)||1;
        return [p/d,q/d,r/d];
      });
      if(i)for(let j=0;j<n;j++){
        const k=(j+1)%n;
        tri(mat,row[j],row[k],lo[k],ns[j],ns[k],normals[k]);
        tri(mat,row[j],lo[k],lo[j],ns[j],normals[k],normals[j]);
      }
      normals=ns;
    }
  }

  // Дед Мороз. Для полушубка профиль от пояса до груди изогнут через
  // подоконник. Орнамент, высокий околыш и мех — собственная геометрия.
  function frost(){
    const base=actors.length*8;
    actors.push({job:'frost',origin:[98,90.6,58.4],facing:-1,side:1,k:1.35,phase:.24});
    const red='#a51026:13',ruby='#730b24:13',fur='#fff4db:12',ice='#d4e5ee:12',warm='#e4a446:14';
    const skin='#eb9874',glint='#fff9b7:14',steel='#3e677a';
    const silk='#975028:14',powder='#ffe8a0:14',rime='#e3edf8:12',lacquer='#094368';
    const n=fine?15:8;
    const o=(mat,x,y,z,w,h,d,rot,s=7,r=4)=>oval(mat,[x,y,z],[w,h,d],fine?s:4,fine?r:3,rot);
    const seam=(color,a,b,r=.086)=>rod(color,a,b,r,r,4,0);
    // Вышивка лежит на самом рукаве или клине шапки. Два ската нити
    // приподняты над бархатом, поэтому при повороте блик бежит вдоль стежка.
    function braid(point,u,v,x,y,w=.066,tip=w,mat=warm){
      const len=hypot(x-u,y-v),a=(v-y)/len,b=(x-u)/len;
      const p=point(u,v,.052),q=point(x,y,.052);
      for(const s of [-1,1]){
        const left=point(u+s*w*a,v+s*w*b,.016),right=point(x+s*tip*a,y+s*tip*b,.016);
        const c=s===1?mat:powder;
        if(s===1){tri(c,p,q,right);tri(c,p,right,left);}
        else{tri(c,p,right,q);tri(c,p,left,right);}
      }
    }
    function frostStar(point,x,y,r,w){
      for(let i=0;i<6;i++){
        const a=i*PI/3,u=sin(a),v=cos(a);
        braid(point,x,y,x+u*r,y+v*r,w,w*.64);
        for(const s of [-1,1]){
          const dx=.84*u+s*.24*v,dy=.84*v-s*.24*u;
          braid(point,x+r*.55*u,y+r*.55*v,x+dx*r,y+dy*r,w*.73,w*.37);
        }
      }
    }
    // Кромка щипаного меха. Короткие раздельные пряди размывают край
    // опушки и отбрасывают цветные полутени на нижний слой.
    function fringe(y,x,a,b,h,count){
      for(let j=0;j<count;j++){
        const t=j*2*PI/count,u=cos(t),v=sin(t),w=a*3.48/count;
        const l=h*(.68+.21*sin(j*4.2)+.18*cos(j*2.7));
        const normal=[u,-.28,v],r=[u*.89,-.39,v*.89];
        const p=[x+u*(a+.06),y,(b+.06)*v];
        const tip=[x+u*(a-.12)-v*w*.36,y-l,v*(b-.12)+u*w*.36];
        const mat=j%3===0?ice:j%3===1?rime:fur;
        tri(mat,p,[x+u*(a-.04)+v*w,y+.1,v*(b-.04)-u*w],tip,normal,r,r);
        tri(mat,p,tip,[x+u*(a-.04)-v*w,y+.1,v*(b-.04)+u*w],normal,r,r);
      }
    }
    set(base,0);
    if(fine){
      drape(red,[[-1,-10,2.4,4],[5.96,-7.82,2.83,5.51],[8,-3.15,3.8,5.68],
        [9.47,-2.16,4.24,5.92,-.31,.11],[10.23,-1.89,4.02,5.89,.02,.08],[11.42,-.57,4.52,6.04,.28,.16],
        [14.04,-.07,4.36,6.31,-.27,.14],[15,0,4.51,6.47,.05,.07],[17.31,.1,3.81,5.44],[18.48,.3,2.1,2.2]],21);
      drape(fur,[[15.14,.24,4.05,5.57,-1.01],[15.42,.24,4.51,6.17,-1.06,.1],[16.29,.34,4.98,6.42,-.92,.1],
        [17.42,.41,4.92,6.32,-.59,.07],[18.64,.6,3.84,4.33,.16,.04],[19.63,.88,2.32,2.6,.03]],36,0,true);
      drape(rime,[[8.18,.79,.27,.68],[9.26,2.17,.33,.91],[9.64,2.58,.29,.93],[10.49,3.39,.31,.94],[11.42,3.98,.37,.96],[14.78,4.48,.54,1.31]],16,0,true);
    }else{
      shape(red,[[-1,-10,2.4,4],[5.96,-7.82,2.83,5.51],[8,-3.15,3.8,5.68],
        [11.42,-.57,4.52,6.04],[15,0,4.51,6.47],[17.31,.1,3.81,5.44],[18.48,.3,2.1,2.2]],n);
      shape(fur,[[15.3,.24,4.05,5.82],[17.15,.36,4.74,6.22],[18.64,.6,3.84,4.33],[19.63,.88,2.32,2.6]],n);
    }
    for(const s of [-1,1]){
      if(fine){
        o(ice,3.88,15.2,s*2.83,1.04,3.46,1.38,[.63*s,.12,-.22]);
        const placket=(u,v,h)=>[4.08+.16*(v-11.42)-.056*u*u+h,v,s*u];
        for(let i=0;i<3;i++){
          const y=11.11+i*1.21;
          braid(placket,1.13,y,1.48,y+.59,.082,.043,silk);
          braid(placket,1.48,y+.59,1.13,y+1.21,.043,.082,silk);
        }
      }
      for(let i=0;i<3;i++){
        const x=[2.29,3.84,4.12][i],y=9.51+i*1.83;
        if(fine){
          o(silk,x,y,1.91*s,.31,.41,.42);
          o(warm,x+.14,y,1.91*s,.31,.33,.36);
          o(lacquer,x+.41,y,1.91*s,.14,.21,.21,undefined,5,3);
          seam(powder,[x+.27,y,1.9*s],[x+.74,y-.21,0],.084);
        }else seam(warm,[x,y,1.9*s],[x+.48,y-.09,0],.113);
      }
      if(!fine){
        seam(fur,[.76,8.06,.5*s],[4.02,11.42,.5*s],.55);
        seam(fur,[4.02,11.42,.5*s],[4.61,15.2,.5*s],.55);
      }
    }
    set(base,1);
    portrait(13,skin);
    // Клинья бархатной шапки расходятся от зернёной пуговицы на макушке.
    const crown=[[4.94,-.32,3.97,3.84],[6.52,-.37,3.98,3.77],[7.95,-.47,3.61,3.49],
      [9.18,-.51,2.67,2.43],[9.84,-.51,1.19,1.08],[9.91,-.51,.03,.03]];
    shape(red,crown,fine?24:n);
    if(fine){
      drape(fur,[[4.53,-.24,3.51,3.43],[4.71,-.25,4.14,3.86],[5.21,-.31,4.32,4.02],
        [5.87,-.33,4.33,4.03],[6.29,-.35,4.17,3.97],[6.44,-.37,3.91,3.81]],46,0,true);
      fringe(5.14,-.3,4.31,4,.72,77);
      shape(silk,[[6.31,-.37,4.11,3.96],[6.71,-.38,4.05,3.91]],24);
      shape(warm,[[6.39,-.37,4.16,4.01],[6.52,-.37,4.19,4.03],[6.63,-.38,4.11,3.96]],24);
      const head=(u,v,h)=>{
        let i=2;while(i<crown.length-1&&v>crown[i][0])i++;
        const p=crown[i-1],q=crown[i],t=(v-p[0])/(q[0]-p[0]);
        const l=j=>p[j]+(q[j]-p[j])*t;
        return [l(1)+(l(2)+h+.051)*cos(u/3.86),v,(l(3)+h+.051)*sin(u/3.86)];
      };
      const d=PI*3.86/6;
      for(let j=0;j<12;j++){
        const a=j*d;
        for(const [lo,hi,w] of [[6.56,7.95,.069],[7.95,9.18,.056],[9.18,9.84,.041]])braid(head,a,lo,a,hi,w);
        for(const s of [-1,1]){
          const x=a+d*.5;
          braid(head,x,7.99,x+.57*s,7.25,.075,.05);
          braid(head,x+.57*s,7.25,x,6.65,.05,.075);
          braid(head,a,7.91,a+.49*s,8.35,.043,.023);
        }
        o(glint,...head(a+d*.5,7.31,.09),.16,.19,.16,undefined,5,3);
      }
      o(warm,-.46,9.89,0,.62,.27,.54);
      // Сапфир в ободке с каплями жемчуга.
      o(silk,3.73,6.84,0,.49,1.13,.91,undefined,11,6);
      o(warm,3.84,6.84,0,.51,1,.81,undefined,12,6);
      o(lacquer,4.01,6.86,0,.56,.81,.62,undefined,10,6);
      o(steel,4.35,6.73,.02,.25,.56,.43);
      for(let i=0;i<14;i++){
        const a=i*PI/7;
        o(powder,4.13,6.85+.9*cos(a),.73*sin(a),.117,.12,.12,undefined,5,3);
      }
      o(glint,4.53,7.18,.11,.07,.159,.124);
    }else{
      shape(fur,[[4.53,-.24,3.51,3.4],[4.92,-.31,4.36,4.01],[5.87,-.33,4.42,4.09],[6.44,-.37,3.91,3.81]],n);
      shape(warm,[[6.36,-.37,4.12,3.97],[6.68,-.37,4.08,3.91]],n);
      o(warm,3.72,6.85,0,.39,1.03,.86);
      o(steel,4.01,6.87,0,.26,.72,.54);
      for(let i=0;i<8;i++){
        const c=cos(i*PI/4),s=sin(i*PI/4),peak=[2.8*c-.5,9.29,2.52*s];
        seam(glint,[4.08*c-.37,6.52,3.86*s],[3.64*c-.47,7.95,3.54*s],.047);
        seam(glint,[3.64*c-.47,7.95,3.54*s],peak,.047);
        seam(glint,peak,[-.5,10,0],.047);
      }
    }
    // Борода растёт от скул. У внутреннего слоя непрерывный силуэт,
    // пряди с затухающей амплитудой выходят за него на разную длину.
    const silver='#e6e3d8:11',white='#fff7e7:11',low='#c5c6c6:11';
    shape(silver,[[-6.93,4.52,.07,.19],[-6.12,4.29,.71,1.05],[-4.67,3.98,.9,1.95],
      [-3.23,3.46,1.24,2.52],[-1.88,2.96,1.61,2.88],[-.34,1.92,2.21,3.12],
      [.28,1.19,2.44,2.92],[1.08,.24,2.62,2.76]],fine?20:10);
    for(const s of [-1,1]){
      o(silver,-1.84,2.18,s*2.52,1.83,3.17,1.26,[-.16*s,.06,-.18]);
      o(white,-.08,1.92,s*2.76,1.35,2.92,.74,[-.14*s,.1,-.28]);
      for(let j=0;j<(fine?7:3);j++){
        const a=j/(fine?6:2);
        const strand=[];
        for(let i=0;i<=(fine?7:4);i++){
          const t=i/(fine?7:4),u=1-t;
          const x=2.79-2.67*a+1.12*u-.94*t*t+.115*sin(8*t+a*14);
          const z=(1.34+.87*t+.88*a+.46*sin(2.64*t)+.21*cos(6*t+4*a))*s;
          const w=.026+.51*sin(PI*t)**.53;
          strand.push([-3.8-.5*sin(j)+t*(6.19+a*2.95),x,w,w*.77,z]);
        }
        shape(j%3?white:silver,strand,fine?6:4);
      }
    }
    // Короткие бакенбарды продолжаются к усам, нижние пучки прикрывают
    // стык бороды с подбородком и двигаются вместе с краем губы.
    for(const s of [-1,1]){
      const n=fine?8:3;
      for(let j=0;j<n;j++){
        const d=(j+.26)/n;
        const x=3.21-.11*d-1.43*d*d,z=s*(.25+2.42*d);
        const start=.91+.76*d+.09*cos(3*j);
        const rows=[];
        for(let i=0;i<=(fine?5:3);i++){
          const t=i/(fine?5:3),u=1-t,w=.044+.37*sin(t*PI)**.58;
          rows.push([start-u*(2.84+.23*sin(j)),x+1.24*u+.086*cos(t*6.82+j),
            w,w*(fine?1.07:1.9),z*(.92+.19*u)+.07*sin(8*t-j)]);
        }
        shape(j%3?white:silver,rows,fine?5:4);
      }
      // Отдельные кончики усов над краем улыбки. Оставляем центр
      // открытым — он должен двигаться вместе с верхней губой.
      for(let j=0;j<(fine?5:1);j++){
        let edge;
        const m=fine?9:5;
        for(let i=0;i<=m;i++){
          const t=i/m,z=.77+.06*j+1.46*t;
          const x=3.09-.13*t-1.42*t*t+.029*j;
          const y=1.94-.039*j-.44*sin(t*PI*.86)+.122*t;
          const r=.009+.079*sin(t*PI)**.63;
          const row=[];
          for(let l=0;l<4;l++){
            const a=l*PI*.5,c=cos(a),v=sin(a);
            const len=hypot(c,v,c*t);
            row.push([[x+c*r,y+v*r,s*z],[c/len,v/len,s*c*t/len]]);
          }
          if(edge)for(let l=0;l<4;l++){
            const [a,u]=row[l],[b,v]=row[(l+1)%4],[c,r]=edge[(l+1)%4],[d,w]=edge[l];
            const dye=j%2?low:silver;
            tri(dye,a,b,c,u,v,r);tri(dye,a,c,d,u,r,w);
          }
          edge=row;
        }
      }
    }
    const count=fine?7:3;
    for(let i=-count;i<=count;i++){
      const rows=[],d=i/count;
      const len=6.57-1.87*Math.abs(d)+.44*sin(i*7)+.21*cos(i*13);
      for(let j=0;j<=(fine?9:4);j++){
        const t=j/(fine?9:4),u=1-t;
        const x=3.79-.81*d*d+1.16*sin(u*1.93)+.19*sin(9*t+i*1.4);
        const z=d*(1.02+1.47*t)+.22*cos(8*t+i*2.1);
        const w=.018+(fine?.38:.63)*sin(t*PI)**.63;
        rows.push([ .36-d*d*.47-len*u,x,w*.94,w*1.26,z]);
      }
      shape(i%4===0?low:i%2?white:silver,rows,fine?6:4);
    }
    for(let arm=0;arm<2;arm++){
      set(base,2+arm*3);
      // Окат рукава, складки на сгибе и отворот с меховой кромкой.
      if(fine)drape(red,[[-8.75,0,.4,.4],[-7.55,0,2.1,2.16],[-6.72,.05,2.22,2.18,.18,.11],
        [-6.25,.25,1.92,1.97,-.06,.08],[-5.86,0,2.25,2.18,-.21,.13],[-4.15,0,2.12,2.16,.19,.1],
        [-2.2,0,2.37,2.38,.26,.09],[.6,0,2.27,2.2,.09,.13],[1.53,0,1.68,1.81],[2.12,0,.3,.3]],13,arm);
      else shape(red,[[-8.75,0,.4,.4],[-7.55,0,2.1,2.16],[-2.2,0,2.31,2.31],[.6,0,2.22,2.18],[2.12,0,.3,.3]],6);
      set(base,3+arm*3);
      if(fine){
        drape(red,[[-6.58,0,1.52,1.52],[-4.08,0,2.31,2.31],[-2.09,0,2.13,2.13],[-1.86,.06,2.3,2.24,.16,.12],
          [-1.38,.06,1.99,2.17,.23,.09],[-.92,.17,2.16,2.21,.26,.14],[-.63,0,2.06,2.08,.32,.11],
          [-.12,0,2.17,2.12,.08,.08],[.9,0,1.72,1.79,-.08,.07],[1.68,0,.35,.35]],16);
        drape(fur,[[-6.83,0,1.6,1.59],[-6.59,0,2.21,2.22],[-6.12,0,2.49,2.46],[-5.33,0,2.57,2.56],
          [-4.84,0,2.52,2.47],[-4.41,0,2.23,2.23]],31,0,true);
        fringe(-6.07,0,2.49,2.46,.86,39);
        shape(silk,[[-4.54,0,2.41,2.41],[-4.01,0,2.37,2.37]],16);
        shape(warm,[[-4.41,0,2.42,2.42],[-4.22,0,2.48,2.48],[-4.12,0,2.4,2.4]],16);
        const point=(u,y,h)=>{
          const r=2.34-.09*(4.08+y)+h,a=u/2.24;
          return [r*cos(a),y,r*sin(a)];
        };
        for(let j=0;j<8;j++){
          const x=j*PI*.56;
          for(const s of [-1,1]){
            braid(point,x,-3.98,x+s*.71,-3.13,.052,.086);
            braid(point,x+s*.71,-3.13,x,-2.36,.086,.041);
          }
          if(j%2===0)frostStar(point,x,-3.14,.49,.044);
          else o(powder,...point(x,-3.13,.08),.18,.25,.18,undefined,5,3);
        }
      }else{
        shape(red,[[-6.58,0,1.52,1.52],[-4.08,0,2.31,2.31],[-.12,0,1.92,1.92],[1.68,0,.35,.35]],6);
        shape(fur,[[-6.71,0,1.78,1.74],[-6.39,0,2.53,2.53],[-4.72,0,2.46,2.46],[-4.41,0,2.23,2.23]],6);
        shape(warm,[[-4.38,0,2.36,2.36],[-4.03,0,2.34,2.34]],6);
        for(let j=0;j<6;j++){
          const a=j*PI/3;
          const apex=[2.22*cos(a+.52),-2.75,2.22*sin(a+.52)];
          for(const d of [a,a+PI/3])tri(powder,apex,[2.43*cos(d-.065),-4.1,2.43*sin(d-.065)],[2.43*cos(d+.065),-4.1,2.43*sin(d+.065)]);
        }
      }
      set(base,4+arm*3);
      if(!arm){
        if(fine){
          // Варежка раздаётся к костяшкам, у мизинца уже. Шестиугольная
          // вышивка следует форме ладони, узор не отрывается при взмахах.
          shape(red,[[-.52,0,.97,.94],[.23,0,1.21,.89],[.97,0,1.47,1.02],[2.23,.04,1.59,1.09],
            [3.18,.08,1.48,.99],[3.77,.03,1.21,.86],[4.12,-.11,.7,.62],[4.23,-.17,.12,.19]],16);
          o(ruby,-1.34,1.52,-.22,.7,1.34,.73,[0,0,.57],9,5);
          o(red,-1.83,2.24,-.31,.59,.79,.64,[0,.06,.47],8,5);
          const palm=(x,y,h)=>[x,y,-1.121*Math.sqrt(Math.max(.12,1-.34*(x-.06)**2-.128*(y-2.13)**2))-h];
          frostStar(palm,.04,2.19,1.24,.078);
          o(glint,.04,2.2,-1.21,.16,.16,.09);
          for(let j=-1;j<2;j++){
            const x=j*.66;
            braid(palm,x-.33,1.02,x,.69,.048);
            braid(palm,x,.69,x+.33,1.02,.048);
          }
        }else{
          oval(red,[0,1.81,0],[1.61,2.61,1.08],7,4);
          o(ruby,-1.34,1.48,-.31,.66,1.46,.65,[0,0,.53]);
          const palm=(x,y,h)=>[x,y,-1.13+.14*x*x+.063*(y-2)**2-h];
          frostStar(palm,0,2.03,1.24,.111);
          o(warm,0,2,-1.1,.28,.26,.12);
        }
      }else{
        oval(red,[1.59,0,0],[2.43,1.15,1.67],fine?13:7,fine?7:4,[.05,0,-.08]);
        o(ruby,1.71,.16,1.4,1.28,.72,.68,[.06,-.34,0]);
        if(fine){
          const rest=(x,z,h)=>[x,1.19*Math.sqrt(Math.max(.1,1-.164*(x-1.6)**2-.34*z*z))-.08*(x-1.6)+h,z];
          frostStar(rest,1.81,0,1.23,.076);
        }
      }
    }
  }
  function person(job,style,origin,facing,side,k,phase){
    const base=actors.length*8;
    actors.push({job,origin,facing,side,k,phase});
    const [baseCoat,wool,tone,pigment,cut]=looks[style],skin=pigment+':15';
    const coat=baseCoat+':13',scarf=wool+':18';
    const hair=tone+':11';
    const full=fine,detail=fine&&side===1,hat=cut==='wool'||cut==='cap'||cut==='captain';
    const orb=(mat,x,y,z,w,h,d,angles)=>oval(mat,[x,y,z],[w,h,d],detail?8:5,detail?4:3,angles);
    const line=(mat,a,b,r)=>rod(mat,a,b,r,r,5);
    const trim=(mat,a,b,r=.075)=>rod(mat,a,b,r,r,4,0);
    set(base,0);
    // У сидящих пальто собирается на талии. Нижний край шарфа наклонён
    // к застёжке, а у двубортных кителей плечо держит форму погона.
    const crew=job==='helm',quilted=cut==='wool'||cut==='earmuff'||cut==='bob';
    const hue=style%2?1:-1;
    if(full){
      drape(coat,[[-2,0,3.8,4.7],[1,.23,4,5.1],[4.3,.44,3.37,4.29,-.19,.09],[6,.21,3.87,4.83,.24,.14],
        [7,.14,3.52,4.51,.03,.13],[12,.2,3.97,5.46,.01,.09],[15,.1,3.6,6.12,-.16,.06],[16.4,.15,3.3,5.8],
        [17.6,.38,2.77,4.2],[18.4,.61,2.1,2.2]],11,style);
      orb(coat,1.3,1,0,4.02,2.61,4.9);
      line(skin,[.66,17,0],[1.1,21,0],1.74);
      for(const s of [-1,1]){
        const v=[3.78,11,.12*s];
        tri(scarf,[2.65,17.92,1.73*s],[3.3,16,3.46*s],v);
        tri(coat,[3.3,16,3.46*s],[3.08,14,4.4*s],v);
      }
      if(!crew)for(let i=0;i<3;i++)oval(gold,[4.07,8.8+i*2.7,.1],[.21,.27,.25],5,3);
      drape(scarf,[[16.52,.55,2.87,3.51,.49*hue],[17.31,.53,3.37,3.97,.25*hue,.1],
        [17.79,.61,3.17,3.61,.12*hue,.1],[18.34,.4,3.43,3.94,-.38*hue,.09],
        [18.75,.6,3.18,3.44,-.36*hue,.07],[19.63,.93,2.13,2.27]],11,style);
      if(crew){
        for(const s of [-1,1]){
          box(coat,[.1,17.91,4.52*s],[3.95,.68,2.29],0,[.27*s,0,0]);
          for(const d of [-1,1])box(gold,[.1,18.3-d*.15,(4.68+d*.57)*s],[3.72,.16,.28],0,[.27*s,0,0]);
          for(let j=0;j<3;j++)oval(gold,[3.81,10.22+2.55*j,s*1.76],[.21,.33,.32],6,3);
        }
      }else{
        const tail=wool===cream?scarf:style%2?cream:gold;
        const end=style===2?9.8:11.82;
        drape(scarf,[[end,4.36,.41,1.12,-.09,.04,1.4],[15.2,3.96,.6,1.17,.23,.09,1.11],
          [18.46,2.6,.89,1.09,-.36,.04,1.41]],8,style);
        for(const dy of [0,.49])shape(tail,[[end+dy,4.36,.51,1.21],[end+dy+.25,4.36,.51,1.21]],7,1.4);
        if(style===2||style===5||style===7){
          orb(gold,3.01,17.5,2.73,.63,.66,.55);
          orb('#116266',3.24,17.51,3,.43,.48,.46);
        }
      }
    }else{
      shape(coat,[[-2,0,4,5.1],[12,.1,3.86,5.51],[15.7,.1,3.72,6.12],[18,.52,2,2]],8);
      shape(scarf,[[16.69,.55,2.87,3.48],[18.4,.4,3.44,3.65],[19.63,.93,2.13,2.27]],7);
      shape(skin,[[17.4,.6,1.76,1.65],[20.67,.88,1.72,1.7]],6);
    }
    set(base,1);
    const long=['tail','bob','bun','beret','braid','earmuff'].includes(cut);
    portrait(style,pigment);
    // Пробор и нижний край волос огибают виски и уши, открывая лоб.
    // Боковые пряди не пересекают брови при поворотах.
    const part=style===2||style===4?-1:1,locks=long?11:9;
    const tucked=hat||cut==='beret';
    const w=scans[style][6];
    let lastHair;
    const ring=full?20:10;
    for(const [h,rx,rz,x] of [[0,2.9,2.77,-.31],[.22,3.24,2.95,-.41],[.57,3.18,2.97,-.44],[.82,2.43,2.42,-.45],[1,.09,.13,-.51]]){
      const row=[];
      for(let j=0;j<ring;j++){
        const a=PI*2*j/ring,c=cos(a),s=sin(a);
        const start=4.96-(long?5.39:4.09)*Math.max(0,Math.min(1,.51-c*.69))+.23*s*part;
        const y=start+((tucked?5.68:7.42)-start)*h;
        const taper=tucked&&h>.4?.84:1;
        const nx=c*(1-h),ny=h*h,nz=s*(1-h),len=hypot(nx,ny,nz);
        row.push([[x+c*rx*taper,y,rz*s*w*taper],[nx/len,ny/len,nz/len]]);
      }
      if(lastHair)for(let j=0;j<ring;j++){
        const k=(j+1)%ring,[a,u]=row[j],[b,v]=row[k],[c,r]=lastHair[k],[d,t]=lastHair[j];
        tri(hair,a,b,c,u,v,r);tri(hair,a,c,d,u,r,t);
      }
      lastHair=row;
    }
    if(!tucked&&full){
      for(let j=0;j<locks;j++){
        const a=j/locks*PI*2,s=sin(a),c=cos(a);
        const start=4.93-(long?6.55:4.09)*Math.max(0,Math.min(1,.55-c*.76))+.21*s*part;
        const curl=cut==='bob'||cut==='bun'?.31:.11;
        const rows=[];
        for(let i=0;i<=5;i++){
          const t=i/5,v=a+part*.81*t+.12*sin(7*t+style);
          const r=.027+.52*sin(PI*t)**.61;
          const radius=2.94*(1-.91*t*t*t)+curl*.62*sin(6*t+j);
          rows.push([start+(7.27-start)*t,-.49+radius*cos(v),r,r*w,-.24*part*t+radius*sin(v)*w*.97]);
        }
        shape(hair,rows,5);
      }
    }
    for(const s of [-1,1]){
      const root=2.48*w;
      orb(skin,-.21,2.8,s*root,.57,.89,.41);
      if(full){
        orb('#ad5c48',-.16,2.88,s*(root+.33),.31,.53,.1);
        if(long)orb(gold,-.12,1.88,s*(root+.27),.21,.29,.2);
      }
    }
    if(cut==='tail'||cut==='bun'){
      ball(hair,[-3.35,cut==='bun'?5.98:2.86,0],cut==='bun'?[2,1.96,2.1]:[1.46,3.37,1.71],full?9:5,full?5:3,[0,0,-.26]);
      if(full)line(gold,[-3.2,4.23,0],[-3.29,4.46,0],1.31);
    }else if(hat){
      const navy=cut!=='wool';
      shape(navy?coat:scarf,[[4.49,-.28,3.42,3.15],[5.55,-.25,3.61,3.34],
        [7.71,navy?.26:-.94,navy?4.13:2.5,navy?3.77:2.51],[8.49,-.91,.1,.16]],full?16:9);
      if(navy){
        oval(boot,[2.72,4.61,0],[1.97,.31,3.23],full?16:9,full?5:3);
        shape(boot,[[4.53,-.29,3.48,3.18],[5.11,-.28,3.65,3.45]],full?16:9);
        if(full||air){
          orb(gold,3.55,6.42,0,.34,.7,.79);
          shape(gold,[[5.12,-.28,3.7,3.48],[5.42,-.27,3.71,3.51]],16);
          for(const s of [-1,1]){
            trim(gold,[3.73,6.22,0],[3.71,6.67,1.59*s],.13);
            orb(gold,.27,5.63,3.28*s,.44,.38,.16);
          }
          if(cut==='captain')shape(gold,[[5.81,-.19,3.82,3.54],[5.95,-.15,3.84,3.56]],16);
        }
      }else{
        orb(cream,-1.55,8.46,0,1.39,1.49,1.56);
        shape(cream+':18',[[4.51,-.22,3.49,3.2],[5.67,-.26,3.7,3.45]],full?16:9);
        if(full)for(let i=0;i<13;i++){
          const a=i*PI/6.5;
          trim(cream,[-.26+3.46*cos(a),4.61,3.2*sin(a)],[-.3+3.69*cos(a),5.58,3.34*sin(a)],.117);
          trim(scarf,[-.31+3.61*cos(a),5.68,3.35*sin(a)],[-.88+2.6*cos(a),7.64,2.58*sin(a)],.061);
        }
      }
    }else if(cut==='beret'){
      oval(scarf,[-.76,6.2,.63],[4.33,1.92,3.94],full?14:9,full?7:4,[.24,.1,.06]);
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
      trim(metal,[3.04,3.29,-.46],[3.04,3.29,.46],.064);
      for(const s of [-1,1]){
        // Очки сидят на переносице, а дужки проходят точно над ушами.
        const ring=full?16:9;
        let last;
        for(let i=0;i<=ring;i++){
          const a=i*PI*2/ring,u=cos(a),v=sin(a);
          const p=[2.69-.39*u,3.39+.664*v,(1.26+.92*u)*s];
          if(last)trim(metal,last,p,full?.058:.087);
          last=p;
        }
        trim(metal,[2.3,3.42,2.18*s],[-.47,3.51,2.86*s],.071);
      }
    }
    for(let arm=0;arm<2;arm++){
      const near=!arm;
      if(!full&&!near&&!air)continue;
      set(base,2+arm*3);
      // На внутреннем сгибе рукава несколько сжатых складок. У стёганых
      // курток шире окат и есть стяжки между секциями утеплителя.
      if(full){
        const p=near?1:-1;
        const lines=quilted?[
          [-8.75,0,.32,.4],[-7.55,0,1.97,1.8],[-6.3,0,1.86,1.87,.21,.08],[-5,0,2.21,2.12,-.1,.07],
          [-4.3,0,1.84,1.92,-.27,.09],[-3.4,0,2.33,2.18,-.21,.09],[-2.31,0,1.9,1.91,-.16,.09],
          [-1.23,0,2.32,2.35,.14,.08],[.48,.06,2.13,2.1,.12,.08],[1.58,.12,1.38,1.47],[2.08,.12,.43,.48]
        ]:[
          [-8.75,0,.32,.4],[-7.55,0,1.97,1.8],[-6.46,.16,2.02,1.9,-.31,.11],[-6.09,.06,1.78,1.66,-.16,.11],
          [-5.64,0,1.95,1.84,.13,.09],[-4.53,0,1.8,1.74,.34,.08],[-1.23,0,2.1,2.1,-.28,.07],
          [.5,.09,2.04,2.02,.08,.08],[1.48,.12,1.34,1.48],[1.93,.12,.43,.48]
        ];
        drape(coat,lines,near?9:6,p*style);
      }else shape(coat,[[-8.31,0,1.23,1.32],[-6.74,0,1.91,1.85],[-1.42,0,2.07,2.1],[.81,0,1.87,1.94],[1.93,0,.58,.53]],7);
      set(base,3+arm*3);
      if(full){
        drape(coat,[[-6.58,0,1.24,1.32],[-5.63,0,1.56,1.43],[-4.8,0,1.42,1.46,.11,.08],
          [-2.7,-.17,1.88,1.69,-.22,.13],[-2.17,-.13,1.68,1.61,-.3,.06],[-1.84,0,1.82,1.74,-.31,.12],
          [-1.31,0,1.67,1.59,-.09,.07],[.43,0,1.72,1.68,.22,.11],[1.79,0,.33,.32]],near?8:6,style);
        shape(crew?gold:scarf,[[-6.65,0,1.31,1.4],[-5.91,0,1.57,1.56]],8);
        if(crew||quilted){
          const bands=crew?(cut==='captain'?3:2):1;
          for(let i=0;i<bands;i++){
            const y=-5.66+.36*i;
            shape(crew?gold:cream,[[y,0,1.63,1.62],[y+.2,0,1.64,1.63]],8);
          }
        }else if(near){
          // Две латунные пуговицы на шлице.
          for(const y of [-5.38,-4.75])oval(gold,[0,y,1.54],[.23,.23,.12],5,3);
        }
      }else{
        shape(coat,[[-6.43,0,1.21,1.26],[-5.47,0,1.48,1.52],[-.71,0,1.87,1.68],[1.24,0,.71,.67]],6);
        shape(crew?gold:scarf,[[-6.57,0,1.27,1.32],[-5.86,0,1.47,1.52]],6);
      }
      set(base,4+arm*3);
      if(job==='wave'&&near){
        shape(skin,[[-.21,0,.72,.54],[.73,0,1.02,.58],[1.68,0,1.13,.53],[2.12,0,1.09,.36],[2.28,0,.71,.22]],full?10:6);
        for(let f=0;f<4;f++){
          const a=f-1.5,h=4.09-.186*a*a+.11*a;
          drape(skin,[[1.49,.48*a,.26,.23],[2.18,.54*a,.27,.24,0,0,.04],
            [h-.81,.62*a,.24,.22,0,0,-.045],[h-.25,.68*a,.21,.2,0,0,-.14],
            [h,.69*a,.108,.107,0,0,-.23]],full?7:4);
          if(full)oval('#e7a58d:15',[.669*a,h-.266,-.307],[.155,.214,.066],6,3,[.15,0,-.079*a]);
        }
        oval(skin,[1.09,1.22,.19],[.372,1.07,.42],full?9:6,full?6:4,[.19,0,-.67]);
      }else{
        orb(skin,.79,0,0,1.41,.83,1.01);
        if(full||air){
          const s=near?1:-1;
          orb(skin,1.2,.51,-.66*s,1.06,.43,.45,[.12,.22*s,.1]);
          if(near||detail)for(let f=0;f<4;f++){
            // Пальцы на ободе и ручке кружки согнуты сильнее, чем при беседе.
            const a=f-1.5,grip=job==='talk'||job==='listen'?.23:job==='book'||job==='map'?.58:.93;
            const tip=2.97-.157*a*a-.26*grip;
            drape(skin,[[1.12,-.37*a,.24,.3,0,0,.56*s],[1.89,-.39*a,.21,.25,0,0,.64*s],
              [tip-.23,-.41*a,.18,.22,0,0,(.59-.57*grip)*s],[tip,-.408*a,.087,.09,0,0,(.59-1.01*grip)*s]],5,0,false,true);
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
