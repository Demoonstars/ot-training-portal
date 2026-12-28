'use strict';
// Небольшие фигуры в собственной системе координат. X — взгляд вперёд,
// Y — высота от сиденья, Z — к окну. Связи с суставами остаются на GPU.
globalThis.ebMiniCast=({fine,joint,tri,ball,rod,box,distant=false},air)=>{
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
  // На общем плане рост сидящего человека — от 12 до 55 пикселей.
  // Те же суставы и точки хвата, но ворс, пальцы и ресницы сливаются в силуэт.
  function farPerson(base,style){
    const {job}=actors[base/8],frost=style===13,crew=job==='helm';
    const [cloth,wool,tone,pigment,cut]=frost?['#a51026','#fff4db','#eee7de','#eb9874','frost']:looks[style];
    const coat=cloth+':13',scarf=wool+(frost?':12':':18'),hair=tone+':11',skin=pigment+':15';
    const oval=(mat,p,r,a)=>ball(mat,p,r,6,4,a);
    set(base,0);
    if(frost){
      shape(coat,[[-1,-10,2.4,4],[5.96,-7.82,2.83,5.51],[8,-3.15,3.8,5.68],
        [11.42,-.57,4.52,6.04],[15,0,4.51,6.47],[18.48,.3,2.1,2.2]],10);
      shape(scarf,[[15.2,.24,4.3,5.83],[16.8,.36,5,6.34],[19.63,.88,2.32,2.6]],10);
      shape(scarf,[[8.2,.76,.35,.76],[11.42,3.98,.49,.95],[15.4,4.54,.59,1.32]],6);
      for(const [x,y] of [[2.3,9.52],[3.86,11.38],[4.12,13.18]])
        rod(gold,[x+.55,y,-2],[x+.55,y,2],.19,.19,4,0);
    }else{
      shape(coat,[[-2,0,3.8,4.7],[6,.21,3.87,4.83],[12,.2,3.97,5.46],[15.75,.1,3.6,6.12],[18.4,.61,2.1,2.2]],8);
      rod(skin,[.66,17,0],[1.1,21,0],1.74,1.72,6,0);
      if(crew){
        shape(coat,[[16.5,.4,3.15,3.5],[18.84,.6,2.6,2.66]],8);
        for(const s of [-1,1])box(gold,[.12,17.42,4.72*s],[2,.45,2.51],0,[-s*.29,0,0]);
      }else{
        shape(scarf,[[16.14,.47,3.08,3.62],[17.7,.58,3.58,4.05],[19.13,.77,2.4,2.65]],8);
        oval(scarf,[3.98,14.45,1.38],[.65,3.48,1.24],[0,0,.15]);
      }
    }

    set(base,1);
    // Уголки глаз, нос и линия губ остаются на тех же координатах атласа.
    // За висками сетка замыкается волосами без второго слоя под причёской.
    const [cx,eye,gap,noseY,lip,temple,width,jaw,nose]=scans[style];
    const u=p=>Math.max(4,Math.min(251,Math.round(p*255/313)));
    const angles=[-PI,-2.62,-2.09,-PI/2,-.99,-.48,-.17,0,.17,.48,.99,PI/2,2.09,2.62];
    const rows=[[.06,1,.91,1.04*jaw,0,304,-1.62],[.89,.38,2.29,1.99*jaw,0,lip+22,-.49],
      [1.5,.16,2.61,2.25*jaw,0,lip,-.19],[2.39,.02,2.75,2.53*width,.88,noseY-9,-.08],
      [3.42,-.19,2.84,2.57*width,.37,eye,-.11],[4.1,-.14,3,2.62*width,.07,eye-32,.06],
      [5.26,-.29,2.97,2.7*width,0,eye-79,.28],[6.62,-.54,2.33,2.31*width,0,9,.86],
      [7.31,-.57,.02,.02,0,7,5]];
    let prev;
    for(const [y,x,r,w,tip,py,pitch] of rows){
      const row=angles.map(a=>{
        const c=cos(a),s=sin(a),z=w*s,k=1/hypot(1,pitch);
        const side=c<0&&y>1.5?(cut==='bob'?.72:.29):0;
        const X=x+(r+side)*c+tip*nose*Math.max(0,1-Math.abs(a)*4);
        const px=c<0?Math.sign(s)*temple:Math.max(-temple,Math.min(temple,z/width*gap/1.18));
        return [[X*(frost?1.13:1),y,z+side*s],[c*k,pitch*k,s*k,u(cx+px),u(py),128,0]];
      });
      if(prev)for(let j=0;j<row.length;j++){
        const i=(j+1)%row.length,[a,n]=row[j],[b,m]=row[i],[c,v]=prev[i],[d,h]=prev[j];
        const mat=y>5.26||((j<3||j>=11)&&y>1.5)?hair:pigment+':10';
        tri(mat,a,b,c,n,m,v);tri(mat,a,c,d,n,v,h);
      }
      prev=row;
    }
    if(frost){
      shape(coat,[[5.7,-.34,4,3.81],[7.95,-.47,3.61,3.49],[9.18,-.51,2.67,2.43],[9.93,-.51,.02,.02]],12);
      shape(scarf,[[4.53,-.24,3.51,3.4],[5.16,-.31,4.38,4.06],[6.43,-.37,3.97,3.85]],12);
      shape(gold,[[6.37,-.37,4.12,3.97],[6.76,-.37,4.05,3.9]],12);
      oval(gold,[3.85,6.85,0],[.43,.97,.8]);
      oval('#094368',[4.11,6.88,0],[.27,.68,.56]);
      shape(hair,[[-6.25,4.21,.13,.33],[-4.8,3.86,.94,2.23],[-2.15,2.9,1.6,2.97],
        [.18,1.24,2.71,3.04],[1.16,.52,2.65,2.53]],12);
      for(const s of [-1,1]){
        oval(hair,[.21,2.03,2.65*s],[1.79,3.18,.79]);
        oval(hair,[3.21,1.7,1.24*s],[.55,.48,1.49],[.19*s,.3*s,0]);
        oval(hair,[2.82,4.06,1.19*s],[.3,.21,1.02],[.13*s,.37*s,0]);
      }
    }else{
      for(const s of [-1,1])ball(skin,[-.09,2.87,2.52*width*s],[.56,.91,.4],5,3);
      if(crew||cut==='wool'){
        shape(crew?coat:scarf,[[4.49,-.28,3.42,3.15],[5.55,-.25,3.61,3.34],
          [7.71,crew?.26:-.94,crew?4.13:2.5,crew?3.77:2.51],[8.49,-.91,.1,.16]],9);
        if(crew){
          oval(boot,[2.72,4.61,0],[1.97,.31,3.23]);
          shape(gold,[[5.12,-.28,3.7,3.48],[5.51,-.27,3.71,3.51]],9);
          oval(gold,[3.65,6.42,0],[.37,.68,.76]);
        }else{
          oval(cream,[-1.55,8.46,0],[1.39,1.49,1.56]);
          shape(cream,[[4.51,-.22,3.57,3.36],[5.67,-.26,3.78,3.54]],9);
        }
      }else if(cut==='beret'){
        ball(scarf,[-.76,6.2,.63],[4.33,1.92,3.94],9,4,[.24,.1,.06]);
        ball(cream,[1.21,5.64,3.61],[.59,.63,.39],5,3);
      }else{
        oval(hair,[1.28,5.76,.05],[1.88,.94,2.5],[.21*sin(style),0,-.17]);
        if(cut==='bun'||cut==='tail')oval(hair,[-3.29,cut==='bun'?5.85:2.86,0],
          cut==='bun'?[1.86,1.81,1.99]:[1.46,3.14,1.64],[0,0,-.26]);
        if(cut==='earmuff')for(const s of [-1,1])oval(cream,[-.17,2.97,2.88*s],[1.33,1.63,.88]);
        if(cut==='braid')oval(hair,[-3.12,1.75,2.23],[.96,3.73,1.04],[-.26,0,0]);
        if(cut==='beard')oval(hair,[.85,.56,0],[2.12,.93,2.1]);
        if(cut==='bob')oval(hair,[-1.25,2.12,0],[2.67,3.41,3.21]);
      }
    }
    for(let arm=0;arm<2;arm++){
      const n=frost?8:6,r=frost?2.36:2.05;
      set(base,2+arm*3);
      shape(coat,[[-8.75,0,.22,.24],[-7.12,0,r*.91,r*.9],[.16,0,r,r],[2,0,.31,.32]],n);
      set(base,3+arm*3);
      shape(coat,[[-6.43,0,r*.65,r*.68],[-4.11,0,r*.86,r*.87],[0,0,r*.89,r*.91],[1.64,0,.3,.3]],n);
      shape(crew?gold:scarf,frost?[[-6.77,0,.8,.83],[-6.32,0,2.54,2.54],[-4.36,0,2.4,2.4]]:
        [[-6.57,0,.56,.58],[-6.39,0,1.5,1.5],[-5.66,0,1.64,1.64]],n);
      set(base,4+arm*3);
      if(frost){
        if(!arm){
          ball(coat,[0,1.82,0],[1.61,2.53,1.05],9,5);
          oval(coat,[-1.52,1.76,-.27],[.65,1.32,.66],[0,0,.56]);
          for(let j=0;j<3;j++){
            const x=1.09*sin(j*PI/3),y=1.09*cos(j*PI/3);
            rod(gold,[x,2+y,-1.07],[-x,2-y,-1.07],.11,.11,4,0);
          }
        }else oval(coat,[1.54,-.27,0],[2.44,1.15,1.6],[0,0,-.21]);
      }else if(crew)oval(skin,[1,0,0],[1.37,1.13,1.19]);
      else if(job==='book'||job==='map'){
        oval(skin,[.16,1.03,arm?-.48:.48],[.9,1.45,.58]);
        if(!arm)for(const s of [-1,1])box(job==='map'?cream:'#284744',[.2,2,s*1.98-3.74],[.7,5.63,4.27],0,[0,.21*s,-.22]);
      }else if(!arm&&job==='tea'){
        oval(skin,[.42,.51,.28],[1.18,.95,.62]);
        rod(cream,[1.15,-.88,-1.31],[1.15,1.72,-1.31],1.27,1.5,8);
        rod(boot,[1.15,1.69,-1.31],[1.15,1.75,-1.31],1.28,1.28,8,2);
      }else if(!arm&&(job==='wave'||job==='talk')){
        oval(skin,[0,.94,0],[1.02,1.38,.49]);
        for(let i=0;i<4;i++)oval(skin,[(i-1.5)*.54,2.54,.1],[.28,1.09+.18*sin(i*1.43),.25],[0,0,(1.5-i)*.112]);
        oval(skin,[1.03,1.08,-.16],[.33,.97,.34],[0,0,-.54]);
      }else oval(skin,[.41,.63,0],[1.19,.92,.89]);
    }
  }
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
    const scale=santa?1.13:1;
    const lips=santa?1.36:1.48;
    const iris=['#456758','#4a4b37','#576a4c','#356186','#564339','#61452e','#435e70',
      '#705331','#596945','#4b3329','#806331','#55728a','#413325','#487598'][style]+':19';
    // Кольца идут от нижней челюсти до темени. Два контура рта и дуги век
    // соединены с соседними участками кожи, но двигаются независимо.
    // Высота, центр профиля, радиус, ширина, переносица, Y атласа, зона.
    const rows=[
      [santa?-.92:.04,1.08,.54,.69,0,305],
      [.23,.86,1.55,1.23*jaw,0,300],
      [.48,.67,1.94,1.65*jaw,0,287],
      [.76,.49,2.18,1.91*jaw,0,274],
      [1.01,.31,2.28,2.04*jaw,0,mouth+23],
      [lips-.24,.2,2.48,2.15*jaw,0,mouth+15],
      [lips-.117,.17,2.62,2.2*jaw,0,mouth+(santa?14:7)],
      [lips,.14,2.59,2.23*jaw,0,mouth+(santa?11:1),-1],
      [lips,.14,2.59,2.23*jaw,0,mouth-(santa?10:1),1],
      [lips+.154,.13,2.72,2.28*jaw,0,mouth-(santa?14:8)],
      [1.84,.09,2.67,2.35*width,0,mouth-19],
      [2.01,.07,2.66,2.41*width,.115,base+8],
      [2.14,.04,2.68,2.44*width,.46,base+2],
      [2.25,.04,2.71,2.48*width,.77,base-3],
      [2.395,.018,2.76,2.52*width,.91,base-11],
      [2.54,-.008,2.8,2.56*width,.85,base-18],
      [2.69,-.04,2.83,2.59*width,.71,base-26],
      [2.93,-.079,2.85,2.62*width,.59,eye+26],
      [3.084,-.116,2.84,2.62*width,.53,eye+18],
      [3.19,-.16,2.88,2.61*width,.48,eye+13,2],
      [3.29,-.17,2.88,2.59*width,.442,eye+10,3],
      [3.42,-.19,2.86,2.56*width,.39,eye,4],
      [3.592,-.18,2.87,2.57*width,.33,eye-10,5],
      [3.68,-.156,2.89,2.56*width,.3,eye-14,6],
      [3.79,-.156,2.92,2.58*width,.226,eye-20,7],
      [3.96,-.14,3.015,2.61*width,.135,eye-28],
      [4.19,-.14,2.99,2.62*width,.04,eye-41],
      [4.52,-.165,2.99,2.65*width,.01,eye-58],
      [4.99,-.26,2.93,2.61*width,0,eye-82],
      [5.53,-.39,2.75,2.5*width,0,7],
      [6.41,-.49,2.1,2.11*width,0,6],
      [6.94,-.44,.52,.57,0,6]
    ];
    // Не тратим рёбра на затылок под причёской. У обеих сеток одни и те же
    // внутренние и наружные уголки глаз и место смыкания губ.
    const lines=fine?rows:rows.filter((_,i)=>![1,3,5,10,13,16,18,23,26,29,31].includes(i));
    const steps=fine?[0,.115,.22,.337,.459,.59,.731,.91,1.08,1.255,1.443,1.615,1.77,1.962,2.18,2.4,2.535,2.6,2.86,3.25,3.83,4.6]:
      [0,.28,.59,.89,1.18,1.49,1.77,2.23,2.6,3.24,4.6];
    const last=steps.length-1,cols=last*2;
    const clamp=v=>Math.min(1,Math.max(0,v));
    const G=(a,b)=>Math.exp(-((a/b)**2));
    const brow=[.12,.21,.115,.18,.23,.093,.21,.132,.11,.214,.12,.258,.137,.26][style];
    const high=style===5||style===2||style===10?.298:bearded?.227:.26;
    const aperture=[1,.72,.95,.89,.73,.81,.74,1,.87,.91,.94,.64,1,.69][style];
    const lid=style===5?.092:.043;
    const map=p=>Math.max(4,Math.min(251,Math.round(p*255/313)));
    const data=lines.map(([y,c,r,w,tip,py,zone=0])=>Array.from({length:cols},(_,i)=>{
      const s=i<last?-1:1,u=steps[Math.abs(i-last)];
      const front=u<=2.6,a=front?Math.asin(u/2.6):PI/2+(u-2.6)*PI/4;
      const eyeBand=zone>=2&&zone<=7,lip=zone===-1||zone===1;
      const z=sin(a)*w,az=z/width;
      const q=(u-1.18)/.59,dome=Math.max(0,1-q*q);
      const h=aperture*dome**.86;
      const corner=clamp(1-(Math.abs(q)-1)*2.86);
      const inset=G(u-1.15,.85);
      const jawline=Math.max(0,1-(az/1.12)**2);
      let X=c+r*cos(a),Y=y,blink=0,vertical=py;
      if(front){
        // Височные ямки, скулы и мышцы рта. Подглазничный край остаётся
        // впереди глазницы даже в чистом профиле.
        X-=.088*G(az-2.24,.51)*G(y-3.77,.6);
        X+=high*G(az-1.68,.78)*G(y-2.76,.53);
        X+=.085*G(az-1.26,.83)*G(y-2.18,.37);
        X-=.069*G(az-.78-.42*(2.18-y),.174)*G(y-1.92,.454);
        X+=.102*G(az,.91)*G(y-.54,.32);
        X-=.036*G(az,.66)*G(y-1.03,.168);
        X+=(santa?.65:bearded?.17:0)*Math.max(0,1-y/2.37)*clamp(1.8*cos(a));
        X+=.07*G(az,.93)*G(y-1.56,.36);
        X-=.068*G(az,.114)*G(y-1.86,.18);
        if(lip){
          Y+=.097*(1-jawline)*clamp(2.04-az)+(santa?.132*zone*jawline:0);
          vertical=mouth+(py-mouth)*jawline;
        }
        // Кончик носа, хрящи крыльев, выемки ноздрей и переход к переносице.
        const widthAtTip=.29+.142*G(y-2.42,.257)+.05*(nose-.96);
        X+=tip*nose*G(az,widthAtTip)*(santa?1:.91);
        X+=.289*G(az-.483,.213)*G(y-2.318,.193);
        X-=.118*G(az-.339,.13)*G(y-2.137,.085);
        X-=.061*G(az-.699,.125)*G(y-2.336,.21);
        Y+=.065*G(az-.396,.21)*G(y-2.14,.122);
        X+=brow*G(y-3.989,.201)*inset;
        X-=.275*G(y-3.461,.414)*inset;
        if(eyeBand){
          const mid=3.423+lid*q;
          // Роговица выпукла, а веки лежат поверх неё: при закрытии
          // верхнее проходит длинную дугу, нижнее подаётся чуть вверх.
          const height=[0,0,-.116-.127*h,-.147*h,0,.196*h,.081+.19*h,.201+.16*h][zone];
          Y+=(mid+height-Y)*corner;
          X+=inset*corner*[0,0,.064,.089,.092,.093,.074,.009][zone];
          X+=dome*[0,0,.052,.109,.131,.115,.104,.026][zone];
          blink=corner*h*[0,0,.052,.09,-.046,-.25,-.219,-.054][zone];
          vertical=eye+(py-eye)*(1-.58*corner+.58*h)-q*1.3*corner;
        }
      }
      const dx=Math.min(temple,(eyeBand?u:az)*gap/1.18);
      const uv=[map(center+s*(front?dx:temple)),map(vertical),Math.round(128+blink*380)];
      return {p:[X*scale,Y,z*s],uv,u,zone,side:s};
    }));
    const normal=(a,b,c,d)=>{
      const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];
      const u=c[0]-d[0],v=c[1]-d[1],w=c[2]-d[2];
      const p=y*w-z*v,q=z*u-x*w,r=x*v-y*u,k=hypot(p,q,r)||1;
      return [p/k,q/k,r/k];
    };
    for(let i=0;i<lines.length;i++)for(let j=0;j<cols;j++){
      const row=data[i],up=data[Math.min(i+1,lines.length-1)],down=data[Math.max(0,i-1)];
      const high=lines[i][6]===-1?data[i+2]:up,low=lines[i][6]===1?data[i-2]:down;
      const a=row[j],n=normal(high[j].p,low[j].p,row[(j+1)%cols].p,row[(j+cols-1)%cols].p);
      a.n=n.concat(a.uv,a.zone===-1?255:0);
      if(a.u>=.59&&a.u<=1.77&&a.zone>=3&&a.zone<=5){
        const dx=(a.u-1.18)*a.side,dy=a.p[1]-3.42;
        const dz=dx*.93+a.side*.312,R=hypot(1,dy*1.44,dz);
        a.eye=[1/R,dy*1.44/R,dz/R,Math.round(128+dx*204),Math.round(128+dy*344),a.uv[2],0,a.uv[0],a.uv[1]];
      }
    }
    for(let i=1;i<lines.length;i++){
      const low=data[i-1],high=data[i],h=lines[i];
      const cavity=h[6]===1;
      const mat=cavity&&!santa?'#441e21:16':skin+(h[6]===-1||h[0]<lips?':17':':10');
      for(let j=0;j<cols;j++){
        const k=(j+1)%cols,a=low[j],b=high[j],c=high[k],d=low[k];
        if(cavity&&Math.min(a.u,d.u)>1.35)continue;
        if(a.eye&&b.eye&&c.eye&&d.eye){
          tri(iris,a.p,b.p,c.p,a.eye,b.eye,c.eye);
          tri(iris,a.p,c.p,d.p,a.eye,c.eye,d.eye);
        }else{
          tri(mat,a.p,b.p,c.p,a.n,b.n,c.n);
          tri(mat,a.p,c.p,d.p,a.n,c.n,d.n);
        }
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
    const textile=mat.endsWith(':13')||mat.endsWith(':18');
    const layers=rows.map(([y,x,rx,rz,bias=0,ripple=0,z=0,cross=0],i)=>{
      const row=[];
      for(let j=0;j<n;j++){
        const a=2*PI*j/n,u=cos(a),v=sin(a);
        const t=seed+4*a+.24*i;
        const fold=ripple*(cos(t)+.47*sin(3*a-t*.28)+.33*sin(7*a+.5*i));
        const tufts=pile?.094*sin(11*a+i*.47)+.046*sin(17*a-i):0;
        const p=x+(rx+fold+tufts)*u,q=y+bias*(u+.37*v)+cross*v+tufts*1.52,r=z+(rz+fold+tufts)*v;
        row.push(alongX?[q,-p,r]:[p,q,r]);
      }
      return row;
    });
    let normals;
    function end(v){const copy=v.slice();copy[3]=255;return copy;}
    for(let i=0;i<rows.length;i++){
      const row=layers[i],lo=layers[i-1]||row,hi=layers[i+1]||row;
      const ns=row.map((_,j)=>{
        const a=row[(j+n-1)%n],b=row[(j+1)%n];
        const x=hi[j][0]-lo[j][0],y=hi[j][1]-lo[j][1],z=hi[j][2]-lo[j][2];
        const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
        const p=y*w-z*v,q=z*u-x*w,r=x*v-y*u,d=hypot(p,q,r)||1;
        const normal=[p/d,q/d,r/d];
        if(!textile)return normal;
        // На вогнутых сгибах падает рассеянный свет. Глубину складки
        // считаем раз при пошиве, а не для каждого пикселя при показе.
        const bend=point=>{
          const vx=point[0]-row[j][0],vy=point[1]-row[j][1],vz=point[2]-row[j][2];
          return (vx*p+vy*q+vz*r)/(d*(hypot(vx,vy,vz)||1));
        };
        const tuck=Math.max(0,bend(lo[j])+bend(hi[j]))+.5*Math.max(0,bend(a)+bend(b));
        const ao=255-Math.round(Math.min(104,tuck*128));
        const height=Math.max(0,Math.min(255,Math.round((rows[i][0]-rows[0][0])*255/24)));
        return [...normal,Math.round(255*j/n),height,ao,255];
      });
      if(i)for(let j=0;j<n;j++){
        const k=(j+1)%n;
        // По кромке U=1 и U=0 совпадают в пространстве.
        const nr=textile&&!k?end(ns[k]):ns[k],nl=textile&&!k?end(normals[k]):normals[k];
        tri(mat,row[j],row[k],lo[k],ns[j],nr,nl);
        tri(mat,row[j],lo[k],lo[j],ns[j],nl,normals[j]);
      }
      normals=ns;
    }
    return layers;
  }

  // Параллельные швы повторяют фактический рельеф края. Небольшой
  // выступ отводит кант от полотна, не образуя зазора в повороте.
  function piping(mat,row,thickness=.048){
    const len=row.length;
    const edge=(i,offset)=>{
      const p=row[i%len],a=row[(i+len-1)%len],b=row[(i+1)%len];
      const dx=b[2]-a[2],dz=a[0]-b[0],k=thickness*.84/(hypot(dx,dz)||1);
      return [p[0]+k*dx,p[1]+offset,p[2]+k*dz];
    };
    let a=edge(0,-thickness),b=edge(0,thickness);
    for(let i=1;i<=len;i++){
      const c=edge(i,thickness),d=edge(i,-thickness);
      tri(mat,a,b,c);tri(mat,a,c,d);
      a=d;b=c;
    }
  }
  // Тёмная подкладка лежит за кистью. Высокий ракурс больше не просвечивает
  // через полую манжету и промежуток вокруг запястья.
  function lining(row,mat='#2b2023'){
    for(let j=2;j<row.length;j++)tri(mat,row[0],row[j-1],row[j]);
  }
  // Направление волокон задаёт кривая роста. Для расчёски оставляем ширину
  // и продольную координату в компактной вершине сетки. По той же кривой
  // огибаем широкую прядь и выпускаем отдельные тонкие волоски на контуре.
  function filament(mat,steps,lanes,depth,guide){
    const path=[];
    for(let i=0;i<=steps;i++)path.push(guide(i/steps));
    let prev;
    for(let i=0;i<=steps;i++){
      const lo=path[i-1]||path[i],hi=path[i+1]||path[i];
      const [x,y,z,r,fx,fy,fz]=path[i];
      const dx=hi[0]-lo[0],dy=hi[1]-lo[1],dz=hi[2]-lo[2];
      // Поперечник перпендикулярен направлению роста и нормали основания.
      let u=dy*fz-dz*fy,v=dz*fx-dx*fz,w=dx*fy-dy*fx;
      const len=hypot(u,v,w)||1;
      u/=len;v/=len;w/=len;
      let nx=v*dz-w*dy,ny=w*dx-u*dz,nz=u*dy-v*dx;
      const q=hypot(nx,ny,nz)||1;
      nx/=q;ny/=q;nz/=q;
      const row=[],t=i/steps;
      for(let j=0;j<=lanes;j++){
        const s=j*2/lanes-1,b=1-s*s;
        const lift=r*depth*b,tilt=lanes===1?.09*s:s*1.52*depth;
        const length=Math.sqrt(1+tilt*tilt);
        const p=[x+r*s*u+nx*lift,y+r*s*v+ny*lift,z+r*s*w+nz*lift];
        const shade=lanes===1?238:Math.round(147+52*b+52*Math.min(1,t*3));
        const n=[(nx+tilt*u)/length,(ny+tilt*v)/length,(nz+tilt*w)/length,
          Math.round(255*j/lanes),Math.round(255*t),shade,246];
        row.push([p,n]);
        if(i&&j){
          const [a,na]=prev[j-1],[b,nb]=prev[j],[c,nc]=row[j-1];
          tri(mat,a,b,p,na,nb,n);tri(mat,a,p,c,na,n,nc);
        }
      }
      prev=row;
    }
  }
  // Дед Мороз. Для полушубка профиль от пояса до груди изогнут через
  // подоконник. Орнамент, высокий околыш и мех — собственная геометрия.
  function frost(){
    const base=actors.length*8;
    actors.push({job:'frost',origin:[98,90.6,58.4],facing:-1,side:1,k:1.35,phase:.24});
    if(distant)return farPerson(base,13);
    const red='#a51026:13',ruby='#730b24:13',fur='#fff4db:12',ice='#d4e5ee:12',warm='#e4a446:14';
    const skin='#eb9874',glint='#fff9b7:14',steel='#3e677a';
    const silk='#975028:14',powder='#ffe8a0:14',rime='#e3edf8:12',lacquer='#094368';
    const n=fine?15:10;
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
      // Длинная ость и густой короткий подшёрсток чередуются по окружности.
      // Разный наклон соседних пучков разделяет кончики ворса.
      const crest=a>3;
      for(let j=0;j<count;j++){
        const phase=j*2.39996,u=(j+.26*sin(j*4.74))*2*PI/count;
        for(let l=0;l<(fine?3:1);l++){
          const length=h*(1.05+.173*sin(phase)+.17*cos(j*2.7+l))*(l===2?1.07:1);
          const base=u+.21*l/a,reach=(l?.07:.105)*sin(phase+l);
          const width=l?.023+.008*cos(phase):a*(2.54+.82*cos(phase))/count;
          const mat=(j+l)%5===1?rime:fur;
          filament(mat,l===2?2:3,l?1:2,.31,t=>{
            const angle=base+t*reach+.04*sin(PI*t+phase+l),c=cos(angle),s=sin(angle);
            const puff=.074*sin(t*PI)+.048*sin(phase+l)-.12*t*t+(l?.116:0);
            const lift=crest?.109:.074;
            return [x+c*(a+puff),y+lift+(l?.063:.2)-t*length,(b+puff)*s,
              .003+width*(.51+.52*sin(PI*t))*(1-t*t),c,-.12,s];
          });
        }
      }
    }
    set(base,0);
    if(fine){
      const tunic=drape(red,[[-1,-10,2.4,4],[5.96,-7.82,2.83,5.51],[8,-3.15,3.8,5.68],
        [9.47,-2.16,4.24,5.92,-.31,.11],[10.23,-1.89,4.02,5.89,.02,.08],[11.42,-.57,4.52,6.04,.28,.16],
        [12.42,-.22,4.37,6.29,-.13,.18],[13.17,-.17,4.16,6.04,.21,.12],
        [14.04,-.07,4.36,6.31,-.27,.14],[15,0,4.51,6.47,.05,.07],[17.31,.1,3.81,5.44],[18.48,.3,2.1,2.2]],24);
      piping(ruby,tunic[3],.09);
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
        o(ice,3.88,15.2,s*2.83,1.04,3.46,1.38,[.63*s,.12,-.22],13,6);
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
          // Бранденбуры пришиты двумя петлями на расшитой планке.
          for(const d of [-1,1]){
            const a=[x+.24,y+d*.17,1.91*s],b=[x+.57,y+d*.108,.91*s];
            seam(d>0?powder:warm,a,b,.065);
            seam(d>0?powder:warm,b,[x+.71,y-.09,0],.059);
            seam(silk,[x+.09,y,2.13*s],[x-.03,y+d*.23,2.54*s],.074);
          }
        }else{
          o(warm,x+.12,y,1.89*s,.364,.342,.341);
          seam(warm,[x+.26,y,1.9*s],[x+.905,y-.09,0],.122);
        }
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
    drape(red,crown,fine?36:12);
    if(fine){
      drape(fur,[[4.53,-.24,3.51,3.43],[4.71,-.25,4.14,3.86],[5.21,-.31,4.32,4.02],
        [5.87,-.33,4.33,4.03],[6.29,-.35,4.17,3.97],[6.44,-.37,3.91,3.81]],46,0,true);
      fringe(5.14,-.3,4.31,4,.72,77);
      shape(silk,[[6.31,-.37,4.11,3.96],[6.71,-.38,4.05,3.91]],36);
      shape(warm,[[6.39,-.37,4.16,4.01],[6.52,-.37,4.19,4.03],[6.63,-.38,4.11,3.96]],36);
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
          // Двойной колос с развилками, нить у верхушки тоньше.
          braid(head,a,7.91,a+.49*s,8.35,.043,.023);
          braid(head,a+.49*s,8.35,a,8.71,.033,.052);
          braid(head,a,8.56,a+.36*s,8.97,.048,.019);
          braid(head,a+.36*s,8.97,a+.08*s,9.21,.026,.016);
          braid(head,x+.17*s,6.66,x+.75*s,7.23,.035,.038,silk);
          braid(head,x+.75*s,7.23,x+.24*s,7.97,.038,.018,silk);
          braid(head,x+.12*s,7.94,x+.38*s,8.48,.022,.054);
          braid(head,x+.38*s,8.48,x,8.23,.032,.025);
        }
        o(glint,...head(a+d*.5,7.31,.09),.16,.19,.16,undefined,5,3);
      }
      o(warm,-.46,9.89,0,.62,.27,.54);
      // Сапфир в ободке с каплями жемчуга.
      o(silk,3.73,6.84,0,.49,1.13,.91,undefined,11,6);
      o(warm,3.84,6.84,0,.51,1,.81,undefined,12,6);
      o(lacquer,4.01,6.86,0,.56,.81,.62,undefined,14,9);
      o(steel,4.35,6.73,.02,.25,.56,.43);
      for(let i=0;i<14;i++){
        const a=i*PI/7;
        o(powder,4.13,6.85+.9*cos(a),.73*sin(a),.117,.12,.12,undefined,5,3);
      }
      o(glint,4.53,7.18,.11,.07,.159,.124);
    }else{
      shape(fur,[[4.53,-.24,3.51,3.4],[4.92,-.31,4.36,4.01],[5.87,-.33,4.42,4.09],[6.44,-.37,3.91,3.81]],n);
      shape(warm,[[6.36,-.37,4.12,3.97],[6.68,-.37,4.08,3.91]],12);
      for(let j=0;j<8;j++){
        const a=j*PI/4,lead=[3.7*cos(a)-.46,7.97,3.54*sin(a)];
        for(const d of [-1,1]){
          const v=a+.23*d,p=[3.99*cos(v)-.41,7.32,3.79*sin(v)];
          seam(warm,lead,p,.068);
          seam(warm,p,[4.02*cos(a)-.39,6.58,3.86*sin(a)],.065);
        }
      }
      o(warm,3.72,6.85,0,.39,1.03,.86);
      o(steel,4.01,6.87,0,.26,.72,.54);
      for(let i=0;i<8;i++){
        const c=cos(i*PI/4),s=sin(i*PI/4),peak=[2.8*c-.5,9.29,2.52*s];
        seam(glint,[4.08*c-.37,6.52,3.86*s],[3.64*c-.47,7.95,3.54*s],.047);
        seam(glint,[3.64*c-.47,7.95,3.54*s],peak,.047);
        seam(glint,peak,[-.5,10,0],.047);
      }
    }
    // Борода растёт от скул к груди. Сердцевина удерживает округлый объём
    // при поворотах. На ней лежат волны разной длины и выбившиеся волоски.
    const silver='#e3e3da:11',white='#fff7e7:11',low='#c3cdd5:11';
    if(!fine)fringe(5.14,-.3,4.31,4,.72,36);
    shape(silver,[[-6.19,4.21,.19,.54],[-5.74,4.15,.52,1.22],[-4.82,3.83,.77,1.96],
      [-3.35,3.29,1.19,2.52],[-1.88,2.76,1.48,2.78],[-.34,1.87,1.91,2.94],
      [.32,1.08,2.54,2.87],[.932,.619,2.817,2.67],
      [1.09,.552,2.767,2.546],[1.188,.532,2.539,2.449]],fine?21:10);
    for(let layer=0;layer<(fine?3:2);layer++){
      const count=fine?[24,41,108][layer]:[17,27][layer];
      const loose=fine?layer===2:layer===1;
      for(let j=0;j<count;j++){
        const d=(j+.45)*2/count-1,m=d*d,seed=j*2.39996+layer*11;
        const root=1.067+.891*m+.141*cos(seed);
        const length=root+6.46-1.92*m*m+.36*sin(seed*2.4)+.263*cos(seed*.76);
        const phase=d*3.1+.68*sin(j*2.69);
        const radius=loose?(fine?.019:.036)+.006*cos(seed):layer?.127:.5*(fine?1:1.31);
        const mat=(j+layer)%4===0?(loose?low:silver):white;
        filament(mat,fine?(loose?9:11):6,loose?1:layer?2:fine?4:3,.47,t=>{
          const bend=t*PI;
          const curl=phase+11.7*t+.94*sin(t*5+seed);
          const fly=loose?.163*sin(t*8.6+seed)*t:.057*cos(t*10+seed);
          const wave=(.098+.187*t)*cos(curl);
          const slack=sin(PI*t);
          const z=d*(2.49+.59*slack-1.16*t*t)+wave+.053*sin(t*16+phase)+fly;
          const x=3.33+3.48*t-1.99*t*t-(1.66-.68*t)*m+.129*sin(curl)
            +(.207*layer+.064*sin(seed))*slack+.102*layer*t+fly-.092*(1-t)**9;
          const r=.002+radius*(.092+.974*sin(bend)**.57)*Math.sqrt(1-t*t);
          return [x,root-length*t,z,r,1,.42-.61*t,.76*d];
        });
      }
    }
    // Молодые волоски соединяют густую бороду с кожей под губой.
    const chin=fine?101:29;
    for(let j=0;j<chin;j++){
      const d=(2*j+1-chin)/chin,m=d*d,seed=j*2.39996;
      filament(j%4===0?low:silver,4,1,.22,t=>{
        const z=2.51*d+.106*sin(6*t+seed);
        const x=3.351-1.52*m+.641*t+.071*sin(seed+t*4.1);
        const y=1.193+.822*m+.088*cos(seed)-(1.097+.51*sin(seed))*t;
        return [x,y,z,.006+(fine?(j%3?.025:.113):.163)*sin(PI*t)**.62,1,.44,.74*d];
      });
    }
    for(const s of [-1,1]){
      o(silver,-1.69,2.09,s*2.35,1.98,3.04,1.23,[-.16*s,.06,-.18]);
      o(white,-.17,1.91,s*2.63,1.4,2.84,.71,[-.14*s,.1,-.28]);
      // Серебристые виски выходят из-под опушки. Вдоль линии челюсти
      // направление постепенно меняется, у подбородка завитки уже свободны.
      for(let layer=0;layer<(fine?3:1);layer++){
        const count=fine?[10,12,24][layer]:7;
        for(let j=0;j<count;j++){
          const a=(j+.44)/count,seed=j*2.42+layer*4.27+s;
          const width=layer===2?.021:layer===1?.147:.43*(fine?1:1.36);
          const track=layer===2?.13:.056;
          const length=8.12+cos(seed*.32)-2.34*a;
          const mat=(j+layer)%5===0?low:(j+layer)%3===0?white:silver;
          filament(mat,fine?(layer===2?7:9):5,layer===2?1:layer===1?2:3,.55,t=>{
            const wave=sin(9.4*t+seed*.57);
            const y=5.28-length*t;
            const x=1.86-a*4.84+(.33+a*2.22)*t+1.22*t*t+.117*wave+track*cos(seed+t*12);
            const z=2.58+.93*sin(a*PI)+.237*sin(t*PI)+.163*cos(t*9.4+seed*.57)
              -.58*t*t+.093*layer+track*sin(t*9+seed);
            const r=.003+width*(.28+sin(PI*t)**.54)*Math.sqrt(1-t*t);
            return [x,y,z*s,r,.67-a*.98,-.21,s];
          });
        }
      }
      // Усы следуют над уголками улыбки. Верхняя губа остаётся открытой.
      for(let j=0;j<(fine?32:4);j++){
        const seed=j*2.39996,fly=j>=7;
        const mat=j%3===0?silver:white;
        filament(mat,fine?9:6,fly?1:2,.43,t=>{
          const z=.061+.055*cos(seed)+(1.876+.283*sin(seed))*t;
          const x=3.512+.068*sin(t*5+seed*.73)-1.449*t*t+.139*sin(t*PI)+(fly?.112:0);
          const y=1.994+.12*cos(seed)-.249*sin(t*PI*.83)+.051*t+.099*sin(t*7+seed);
          const r=.002+(fly?.012:.118)*sin(PI*t)**.46;
          return [x,y,s*z,r,1,.12,s*t];
        });
      }
    }
    for(let arm=0;arm<2;arm++){
      set(base,2+arm*3);
      // Окат рукава, складки на сгибе и отворот с меховой кромкой.
      if(fine)drape(red,[[-8.75,0,.4,.4],[-7.55,0,2.1,2.16],[-6.72,.05,2.22,2.18,.18,.11],
        [-6.25,.25,1.92,1.97,-.06,.08],[-5.86,0,2.25,2.18,-.21,.13],[-4.15,0,2.12,2.16,.19,.1],
        [-2.2,0,2.37,2.38,.26,.09],[-1.42,.09,2.28,2.33,-.19,.084],[-.65,.17,2.34,2.42,-.07,.062],
        [.6,0,2.27,2.2,.09,.13],[1.53,0,1.68,1.81],[2.12,0,.3,.3]],17,arm);
      else drape(red,[[-8.75,0,.4,.4],[-7.55,0,2.1,2.16],[-2.2,0,2.31,2.31],[.6,0,2.22,2.18],[2.12,0,.3,.3]],8);
      set(base,3+arm*3);
      if(fine){
        const velvet=drape(red,[[-6.58,0,1.52,1.52],[-4.08,0,2.31,2.31],[-2.09,0,2.13,2.13],[-1.86,.06,2.3,2.24,.16,.12],
          [-1.38,.06,1.99,2.17,.23,.09],[-.92,.17,2.16,2.21,.26,.14],[-.63,0,2.06,2.08,.32,.11],
          [-.12,0,2.17,2.12,.08,.08],[.9,0,1.72,1.79,-.08,.07],[1.68,0,.35,.35]],21);
        piping(silk,velvet[2],.058);
        const cuff=drape(fur,[[-6.83,0,1.28,1.3],[-6.59,0,2.21,2.22],[-6.12,0,2.49,2.46],[-5.33,0,2.57,2.56],
          [-4.84,0,2.52,2.47],[-4.41,0,2.23,2.23]],31,0,true);
        lining(cuff[0],ruby);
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
            braid(point,x+s*.71,-3.13,x+s*.89,-2.89,.051,.035);
            braid(point,x+s*.89,-2.89,x,-2.23,.035,.027);
            braid(point,x+s*.89,-2.26,x,-2.23,.048,.045);
          }
          if(j%2===0)frostStar(point,x,-3.14,.49,.044);
          else o(powder,...point(x,-3.13,.08),.18,.25,.18,undefined,5,3);
        }
      }else{
        drape(red,[[-6.58,0,1.52,1.52],[-4.08,0,2.31,2.31],[-.12,0,1.92,1.92],[1.68,0,.35,.35]],8);
        lining(drape(fur,[[-6.71,0,1.29,1.26],[-6.39,0,2.48,2.46],[-4.72,0,2.46,2.46],[-4.41,0,2.23,2.23]],9,0,true)[0],ruby);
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
          const glove=drape(red,[[-.81,0,.88,.86],[.09,0,1.16,.93,.12,.077],
            [.29,0,1.34,1.01,.07,.063],[.43,.04,1.22,.92,-.025,.058],[.57,.05,1.36,.98,-.028,.044],
            [1.01,0,1.48,1.023,.014,.019],[1.94,.04,1.577,1.089],[2.59,.07,1.58,1.066],
            [3.12,.08,1.51,.989,-.033,.013],[3.53,.1,1.365,.938,-.089,.018],
            [3.89,.025,1.139,.808,-.14,.015],[4.12,-.058,.742,.574,-.116,.02],[4.252,-.13,.37,.31,-.056],
            [4.304,-.18,.036,.034]],20,1.6);
          piping(ruby,glove[3],.035);
          drape(red,[[.39,-.62,.39,.45],[.93,-1.027,.728,.747,.18,.018,-.22],
            [1.32,-1.295,.718,.728,.246,.035,-.237],[1.59,-1.542,.602,.626,.263,.021,-.251],
            [1.865,-1.727,.624,.665,.235,.026,-.283],[2.261,-1.89,.589,.601,.214,.014,-.31],
            [2.611,-2.015,.484,.474,.153,.022,-.323],[2.824,-2.078,.297,.271,.11,.015,-.33],
            [2.913,-2.116,.023,.02]],12,.34);
          const palm=(x,y,h)=>[x,y,-1.123*Math.sqrt(Math.max(.12,1-.357*(x-.06)**2-.124*(y-2.13)**2))-h];
          frostStar(palm,.04,2.19,1.24,.078);
          o(glint,.04,2.2,-1.21,.16,.16,.09);
          // Поднятая кручёная нить огибает бугорок над ладонью.
          for(let i=0;i<6;i++){
            const a=i*PI/3+PI/6,x=.04+sin(a)*.874,y=2.19+cos(a)*.874;
            braid(palm,x-.115,y,x,y+.128,.033,.026);
            braid(palm,x,y+.128,x+.115,y,.026,.03);
            braid(palm,x+.115,y,x,y-.128,.03,.021);
            braid(palm,x,y-.128,x-.115,y,.021,.033);
          }
          for(let j=-1;j<2;j++){
            const x=j*.66;
            braid(palm,x-.33,1.02,x,.69,.048);
            braid(palm,x,.69,x+.33,1.02,.048);
          }
        }else{
          drape(red,[[-.76,0,.95,.81],[.22,0,1.21,.941],[1.5,.04,1.587,1.06],[2.45,.07,1.529,1.07],
            [3.57,.015,1.288,.88,-.08],[4.07,-.11,.76,.61,-.12],[4.26,-.17,.06,.05]],9);
          drape(red,[[.43,-.69,.32,.38],[1.29,-1.29,.738,.737,.25,0,-.214],
            [2.2,-1.86,.607,.625,.22,0,-.293],[2.87,-2.11,.057,.062]],6);
          const palm=(x,y,h)=>[x,y,-1.13+.14*x*x+.063*(y-2)**2-h];
          frostStar(palm,0,2.03,1.24,.111);
          o(warm,0,2,-1.1,.28,.26,.12);
        }
      }else{
        // Нижняя ладонь обтекает край подоконника и собирает ткань у запястья.
        const resting=[[-.92,.1,.699,.92],[-.18,-.045,.891,1.18,.12,.023],
          [.08,.015,1.02,1.31,-.082,.054],[.28,0,.983,1.213,-.12,.03],
          [.497,0,1.096,1.399,-.045,.014],[1.54,.085,1.131,1.619],[2.23,.144,1.076,1.548],
          [2.91,.263,.971,1.411,.05,.024],[3.42,.482,.831,1.183,.097,.022],
          [3.87,.705,.558,.722,.111,.011],[4.081,.827,.07,.121,.023]];
        drape(red,fine?resting:resting.filter((_,k)=>![1,3,4,6,9].includes(k)),fine?16:8,1,false,true);
        oval(red,[1.71,.16,1.382],[1.28,.72,.68],fine?10:6,fine?5:3,[.06,-.34,0]);
        if(fine){
          const rest=(x,z,h)=>[x,1.182*Math.sqrt(Math.max(.1,1-.16*(x-1.6)**2-.34*z*z))-.08*x+h,z];
          frostStar(rest,1.81,0,1.23,.076);
        }
      }
    }
  }
  // Кисть в пространстве запястья. У каждого пальца своя ось и несколько
  // сечений по фалангам. Ноготь лежит на дуге последней фаланги.
  function hand(skin,task,near,style){
    const s=near?1:-1,book=task==='book'||task==='map';
    const wheel=task==='helm',wave=task==='wave',tea=task==='tea';
    const gesture=task==='talk'||task==='listen';
    const close=fine&&(near||book||wheel);
    const unit=([a,b,c])=>{const d=hypot(a,b,c)||1;return [a/d,b/d,c/d];};
    const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
    const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
    const add=(a,b,r=1)=>[a[0]+b[0]*r,a[1]+b[1]*r,a[2]+b[2]*r];
    const shade=(tint,t)=>'#'+[1,3,5].map(j=>Math.round(parseInt(skin.slice(j,j+2),16)*(1-t)+parseInt(tint.slice(j,j+2),16)*t).toString(16).padStart(2,'0')).join('')+':15';
    const nail=shade('#ffe1ce',.334),crease=shade('#8d443d',.201);
    const width=[1,4,6,9,11].includes(style)?1.05:style===5?.95:.988;
    const axis=wave?[-1,0,0]:[0,-s,0];
    const segments=close?(wave?9:wheel?8:7):fine?5:4;
    // Координаты центра, полуширина, толщина, затенение и степень сгиба.
    function loft(rows,lateral=axis,div=segments,id=0){
      const layers=[];
      for(let j=0;j<rows.length;j++){
        const a=rows[j],b=rows[j-1]||a,c=rows[j+1]||a;
        const delta=sub(c,b),len=hypot(...delta)||1,dir=unit(delta);
        const deep=unit(cross(lateral,dir)),wide=cross(dir,deep);
        const points=[];
        function onRing(t,lift=0){
          const u=cos(t),v=sin(t),r=a[3],w=a[4];
          const p=add(add(a,wide,u*(r+lift)),deep,v*(w+lift));
          const taper=((c[3]-b[3])*w*u*u+(c[4]-b[4])*r*v*v)/len;
          const n=unit(add(add([0,0,0],wide,w*u),add([0,0,0],deep,r*v)));
          const normal=unit(add(n,dir,-taper/Math.max(.024,hypot(w*u,r*v))));
          return [p,normal.concat(Math.round(a[5]*(.9+.1*v*v)),Math.round(a[6]||0),id,255)];
        }
        for(let i=0;i<div;i++)points.push(onRing(i*2*PI/div));
        if(j){
          const prev=layers[j-1].points;
          for(let i=0;i<div;i++){
            const k=(i+1)%div,[p,a]=points[i],[q,b]=points[k],[r,c]=prev[k],[w,d]=prev[i];
            tri(skin,p,q,r,a,b,c);tri(skin,p,r,w,a,c,d);
          }
        }
        layers.push({points,onRing});
      }
      // Замыкаем все сечения на концах пальцев и под костяшками. Даже при
      // повороте камеры вдоль оси пальца не видна изнанка оболочки.
      const end=layers[layers.length-1].points;
      for(let j=2;j<div;j++){
        const [p,a]=end[0],[q,b]=end[j-1],[r,c]=end[j];
        tri(skin,p,q,r,a,b,c);
      }
      if(!id||!close)return;
      // По три дуги разной ширины. Привязка сгиба та же, что у основания.
      let prev;
      for(let j=0;j<3;j++){
        const row=[],r=layers[layers.length-4+j];
        for(let i=-1;i<=1;i++)row.push(r.onRing(PI*.5+i*(j===1?.79:.54),.012));
        if(prev)for(let k=0;k<2;k++){
          const [a,u]=row[k],[b,v]=row[k+1],[c,r]=prev[k+1],[d,w]=prev[k];
          tri(nail,a,b,c,u,v,r);tri(nail,a,c,d,u,r,w);
        }
        prev=row;
      }
    }
    const palm=close?(wave?16:12):fine?7:6;
    if(wave){
      loft([[-.05,-.27,-.06,.68,.51,164],[-.04,.46,-.01,.79,.53,218],
        [0,1.04,0,1.015,.484,241],[0,1.58,.025,1.036,.409,237],
        [.018,1.92,.032,.984,.321,212],[.035,2.1,0,.68,.137,163]],axis,palm);
      // Подушечка у основания большого пальца и его две фаланги.
      const thumb=[[.08,.295,.042,.341,.28,199],[.72,.87,.116,.429,.355,229],
        [1.01,1.19,.25,.306,.267,221,14],[1.27,1.46,.32,.271,.261,233,54],
        [1.52,1.73,.34,.25,.234,201,101],[1.63,1.92,.345,.216,.213,243,152],
        [1.71,2.04,.354,.178,.179,241,191],[1.756,2.09,.36,.107,.116,226,217],[1.78,2.13,.37,.012,.01,213,225]];
      loft(fine?thumb:[thumb[0],thumb[2],thumb[4],thumb[6],thumb[8]],[-.73,.67,-.38],segments,5);
      for(let f=0;f<4;f++){
        const base=(f-1.5)*.484,spread=[-.4,-.14,.081,.303][f];
        const high=[3.42,3.98,4.14,3.92][f]+.113*sin(style*3.1+f*.79);
        const radius=[.212,.234,.248,.239][f]*width;
        const arc=(t,r,ao)=>{
          const x=base+spread*t+.039*t*sin(style+f),y=1.73+(high-1.73)*t;
          const z=.03+.096*t+.14*t*t*t+.052*t*cos(.71*style+f);
          return [x,y,z,radius*r,radius*r*.96,ao,255*Math.max(0,(t-.15)/.85)];
        };
        const path=close?[arc(0,1.12,154),arc(.14,1.074,199),arc(.37,.99,241),arc(.5,1.014,222),
          arc(.554,.989,178),arc(.593,.953,239),arc(.746,.911,215),arc(.805,.869,239),
          arc(.903,.795,248),arc(.967,.579,239),arc(1,.024,221)]:
          [arc(0,1.11,177),arc(.26,1,231),arc(.68,.929,223),arc(.95,.753,241),arc(1,.183,213)];
        loft(path,axis,segments,f+1);
      }
      if(close){
        // Тонкие впадины линий ладони повторяют поверхность эллипса.
        for(const [h,tilt,span] of [[1.657,.123,.739],[1.34,-.142,.759],[.995,-.206,.543]]){
          let last;
          for(let i=0;i<=6;i++){
            const u=i/3-1,x=u*span,y=h+u*tilt+.098*u*u;
            const r=y>1.58?.409-.26*(y-1.58):.484-.139*(y-1.04);
            const z=.032+r*Math.sqrt(1-(x/1.035)**2);
            const a=[x,y,z],b=[x,y+.017*(1-u*u),z+.002];
            if(last){
              const n=[x*.32,.12,1,213,0,0,255];
              tri(crease,last[0],a,b,n);tri(crease,last[0],b,last[1],n);
            }
            last=[a,b];
          }
        }
      }
      return;
    }
    if(wheel){
      // Дуги обхвата в системе обода. Палец проходит сверху и загибается
      // вокруг латунного кольца, большой палец охватывает его снизу.
      const along=unit(near?[.8,-.56,-.22]:[.15,.921,-.32]);
      const up=unit(cross(near?[.17,-.13,.98]:[.98,-.1,.15],along));
      const outside=cross(along,up).map(x=>s*x);
      const project=(u,v,w,r,d,ao)=>add(add(add([1,0,0],along,u),up,v),outside,w).concat(r,d,ao);
      const horizontal=along.map(x=>s*x);
      const root=near?[-.82,-.67,-.16]:[-.14,.11,.98];
      loft([project(...root,.61,.397,190),project(-.41,-.49,.81,.76,.42,202),
        project(-.18,-.099,1.23,.942,.424,238),project(-.042,.413,1.165,1.017,.347,244),
        project(0,.71,.917,.871,.233,199)],horizontal,palm);
      const thumb=[project(-.336,-.36,.96,.381,.36,201),project(.182,-.573,1.09,.361,.324,221),
        project(.556,-.751,.913,.342,.305,216),project(.813,-.899,.695,.305,.278,223),
        project(.948,-1.065,.324,.278,.268,234),project(.926,-1.117,-.117,.248,.226,242),
        project(.805,-1.084,-.333,.186,.162,231),project(.684,-1.035,-.476,.015,.013,191)];
      loft(fine?thumb:[thumb[0],thumb[2],thumb[4],thumb[6]],horizontal,segments,5);
      for(let f=0;f<4;f++){
        const a=(f-1.5)*.443,reach=[2.09,2.52,2.66,2.49][f];
        const radius=[.194,.211,.222,.22][f]*width;
        const arc=(t,r,ao)=>{
          const phi=.38+(reach-.38)*t,dist=1.179-.1*t;
          return project(a+.076*sin(t*PI),sin(phi)*dist,cos(phi)*dist,radius*r,radius*r,ao);
        };
        loft(close?[arc(0,1.17,178),arc(.14,1.1,232),arc(.35,.977,255),arc(.48,1.04,213),
          arc(.6,.993,243),arc(.78,.89,211),arc(.907,.859,239),arc(.964,.622,228),arc(1,.018,194)]:
          [arc(0,1.14,185),arc(.361,1.07,235),arc(.68,.977,224),arc(.913,.843,247),arc(1,.037,222)],
          horizontal,segments,f+1);
      }
      return;
    }
    const rows=book?[[-.4,-.157,.19,.562,.449,167],[.013,.018,.579,.8,.41,222],
      [.514,.136,.635,.87,.38,247],[.966,.212,.48,.854,.326,237],[1.113,.231,.34,.694,.199,181]]:
      tea?[[-.34,0,.033,.631,.422,163],[.199,.05,.22,.829,.453,227],
        [.76,.132,.346,.886,.362,239],[1.19,.212,.382,.867,.317,237],[1.47,.226,.312,.723,.181,211]]:
        [[-.35,0,0,.669,.467,167],[.51,.03,.024,.794,.427,219],
          [1.01,.058,.116,.901,.419,249],[1.42,.09,.207,.89,.34,223],[1.66,.119,.18,.64,.163,194]];
    // Вторая кисть подхватывает второй лист. Оба хвата заданы в системе
    // обложки, поэтому книга не проходит сквозь ладони при наклоне.
    const orient=rows=>s>0?rows:rows.map(([x,y,z,...r])=>[x,y+(book?.2:0),-z-(book?7.47:0),...r]);
    const lateral=axis;
    loft(orient(fine?rows:[rows[0],rows[2],rows[3],rows[4]]),lateral,palm);
    const thumb=book?[[.144,.322,.52,.33,.31,191],[-.27,.598,.286,.31,.267,219],
      [-.445,.824,-.041,.272,.261,233],[-.5,1.079,-.364,.247,.251,204],[-.56,1.256,-.619,.216,.215,236],
      [-.624,1.331,-.788,.165,.161,229],[-.639,1.4,-.864,.011,.012,195]]:
      tea?[[.23,.505,.241,.33,.36,176],[-.19,.727,-.12,.32,.294,219],[-.422,.832,-.52,.263,.276,241],
        [-.53,.929,-.93,.246,.243,198],[-.491,1.014,-1.29,.223,.201,242],[-.416,1.03,-1.52,.178,.166,230],
        [-.374,1.022,-1.62,.023,.019,195]]:
        [[.164,.266,-.12,.321,.366,189],[.531,.572,-.307,.347,.317,219],
          [.867,.839,-.471,.28,.281,238],[1.171,1.026,-.528,.248,.232,217],
          [1.377,1.13,-.532,.216,.217,241],[1.54,1.199,-.521,.178,.191,224],[1.657,1.23,-.512,.021,.022,188]];
    loft(orient(close?thumb:[thumb[0],thumb[2],thumb[4],thumb[6]]),book||tea?[0,-s,0]:[.67,-.742*s,0],segments,5);
    for(let f=0;f<4;f++){
      const radius=[.177,.202,.216,.202][f]*width;
      const offset=(f-1.5)*.43,reach=[.76,.94,1,.926][f];
      const arc=(t,r,ao)=>{
        const h=offset*(1+(gesture?.178:.039)*t);
        let x,y,z;
        if(book){
          const u=t*reach;
          x=.814+.37*sin(PI*u*1.1)+h*.212;
          y=.18+h+.18*u;z=.58-1.87*u;
        }else if(tea){
          const phi=.049+1.12*t*reach,rr=1.547+.079*h;
          x=1.15+sin(phi)*rr;y=.229+h+.095*t;z=-1.31+cos(phi)*rr+.179*(1-t)*(1-t);
        }else{
          x=1.256+reach*t*(gesture?1.98:1.75);
          y=.089+h+.091*t;
          z=.23+.08*sin(t*PI)-(gesture?.23:.53)*t*t-.087*t*(3-f);
        }
        return [x,y,z,radius*r,radius*r*.96,ao,gesture?Math.round(t*t*220):0];
      };
      loft(orient(close?[arc(0,1.12,166),arc(.176,1.07,223),arc(.388,.983,232),arc(.5,1.049,211),
        arc(.61,.93,243),arc(.788,.889,209),arc(.891,.844,247),arc(.963,.556,229),arc(1,.025,206)]:
        [arc(0,1.13,176),arc(.29,1.021,234),arc(.68,.928,237),arc(.948,.758,239),arc(1,.172,219)]),
        lateral,segments,f+1);
    }
  }
  function person(job,style,origin,facing,side,k,phase){
    const base=actors.length*8;
    actors.push({job,origin,facing,side,k,phase});
    if(distant)return farPerson(base,style);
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
    const edging=crew?'#d1a96b:14':style%3===0?'#ead9b5:18':style%3===1?'#8a4833:18':'#e0ad63:18';
    const lapel=crew?'#152036:13':coat;
    if(full){
      drape(coat,[[-2,0,3.8,4.7],[1,.23,4,5.1],[4.3,.44,3.37,4.29,-.19,.09],[6,.21,3.87,4.83,.24,.14],
        [7,.14,3.52,4.51,.03,.13],[12,.2,3.97,5.46,.01,.09],[15,.1,3.6,6.12,-.16,.06],[16.4,.15,3.3,5.8],
        [17.6,.38,2.77,4.2],[18.4,.61,2.1,2.2]],14,style);
      orb(coat,1.3,1,0,4.02,2.61,4.9);
      shape(skin,[[17,.52,1.98,1.95],[18,.7,1.77,1.67],[19,.76,1.57,1.49],
        [20.11,.82,1.61,1.58],[20.82,.97,1.77,1.62]],14);
      // Лацкан с перекатом. По направлению от борта к плечу полы
      // расширяются. Уголок и долевая отстрочка приподняты над грудью.
      for(const s of [-1,1]){
        const rows=[[11.18,.06,.22,4.15],[13.2,.73,2.42,4.26],[14.93,1.12,3.78,4.06],
          [15.39,1.21,3.01,3.93],[15.81,1.29,3.95,3.91],[16.94,1.53,3.4,3.51],
          [17.47,1.79,2.69,2.55]];
        let prev;
        for(const [y,l,r,x] of rows){
          const row=[0,.24,.88,1].map(t=>{
            const w=l+(r-l)*t;
            return [x-.061*w*w+.166*sin(PI*t),y+t*.147,w*s];
          });
          if(prev){
            for(let i=1;i<row.length;i++){
              tri(lapel,prev[i-1],prev[i],row[i]);
              tri(lapel,row[i],row[i-1],prev[i-1]);
            }
            if(!quilted)trim(crew?edging:lapel,prev[2],row[2],crew?.04:.052);
          }
          prev=row;
        }
      }
      if(!crew){
        for(let i=0;i<3;i++)oval(gold,[4.09,8.8+i*2.7,.1],[.21,.27,.25],5,3);
      }
    }else{
      drape(coat,[[-2,0,4,5.1],[12,.1,3.86,5.51],[15.7,.1,3.72,6.12],[18,.52,2,2]],8);
      shape(skin,[[17.4,.6,1.76,1.65],[19.1,.72,1.54,1.46],[20.82,.92,1.68,1.62]],8);
    }
    if(crew){
      // Ворот форменной рубашки и узел галстука под клапанами кителя.
      const linen='#efead9:13';
      drape(linen,[[15.94,.52,3.34,3.09],[17.71,.69,2.57,2.9,-.21],[18.58,.81,2.54,2.7,-.35],
        [19.42,.97,2.08,2.38,-.47]],full?15:9);
      drape(scarf,[[12.53,4.08,.12,.43],[15.73,3.93,.36,.48],[16.39,3.87,.36,.41],
        [17.23,3.77,.44,.77],[17.69,3.44,.27,.62]],full?8:5);
      for(const s of [-1,1]){
        const a=[3.59,17.64,.27*s],b=[3.01,18.78,1.48*s],c=[4.12,16.01,1.07*s];
        tri(linen,a,b,c);tri(linen,c,b,[3.36,17.27,2.65*s]);
        if(full)for(let j=0;j<3;j++)oval(gold,[4.07-j*.12,10.22+2.55*j,s*1.76],[.21,.33,.32],6,3);
        // Погон оборачивает плечо. Галун и тёмная основа имеют один изгиб.
        const ep=(x,z,h)=>[.12+x,18.44-.28*(z-3.51)-.114*x*x+h,z*s];
        function band(mat,l,r,h,w){
          const cols=full?6:3;
          let prev;
          for(let j=0;j<=cols;j++){
            const x=w*(2*j/cols-1),a=ep(x,l,h),b=ep(x,r,h);
            if(prev){tri(mat,prev[0],prev[1],b);tri(mat,prev[0],b,a);}
            prev=[a,b];
          }
        }
        band(lapel,3.14,6.07,0,1.94);
        // Подбивка на плече закрывает срез галуна.
        const cols=full?6:3;
        for(let i=1;i<=cols;i++){
          const x=1.94*(2*(i-1)/cols-1),y=1.94*(2*i/cols-1);
          tri(lapel,ep(x,6.07,0),ep(y,6.07,0),ep(y,5.97,-.64));
          tri(lapel,ep(x,6.07,0),ep(y,5.97,-.64),ep(x,5.97,-.64));
        }
        for(const x of [-1.94,1.94]){
          tri(lapel,ep(x,3.14,0),ep(x,6.07,0),ep(x,5.97,-.64));
          tri(lapel,ep(x,3.14,0),ep(x,5.97,-.64),ep(x,3.47,-.86));
        }
        if(full){
          const a=ep(1.94,3.14,0),b=ep(1.94,6.07,0);
          trim(gold,a,b,.049);
          oval(gold,ep(0,3.62,.038),[.33,.16,.33],7,4);
        }
        for(const z of cut==='captain'?[4.24,4.81,5.38]:[4.64,5.29])band(gold,z,z+.27,.04,1.92);
      }
    }else{
      // Два оборота шарфа. Мягкая изнанка у шеи, нависающий верхний
      // валик и асимметрично заправленный нижний конец.
      const sideSlope=.32*hue+.14*sin(style*2.1);
      const loop=full?[
        [16.05,.42,2.66,3.37,-.43,.04],[16.51,.52,3.19,3.93,-.42,.09,0,sideSlope],
        [16.85,.56,3.44,4.06,-.31,.064,0,sideSlope],[17.28,.6,3.48,4.01,-.23,.083,0,sideSlope],
        [17.56,.64,3.12,3.65,-.18,.071,0,sideSlope],[17.78,.53,3.45,3.92,-.22,.06,0,sideSlope],
        [18.13,.45,3.48,3.89,-.29,.073,0,sideSlope],[18.62,.51,3.19,3.66,-.41,.08,0,sideSlope*.6],
        [19.08,.64,2.82,3.06,-.47,.05],[19.25,.84,2.08,2.19,-.52,.04]
      ]:[
        [16.18,.58,2.73,3.26,-.33],[16.94,.47,3.43,3.8,-.28,.07,0,sideSlope],
        [17.61,.62,3.29,3.69,-.16,.06,0,sideSlope],[18.29,.45,3.49,3.83,-.26,.08,0,sideSlope],
        [19.21,.84,2.08,2.19,-.51]
      ];
      const wrap=drape(scarf,loop,full?17:9,style);
      if(full)piping(edging,wrap[2],.059);
      if(full)piping(style===2||style===5?gold:edging,wrap[7],.047);
      const end=style===2?9.8:11.82;
      const tail=drape(scarf,full?[
        [end,4.22,.39,1.14,-.12,.036,1.36,-.28],[end+.35,4.24,.43,1.17,-.09,.046,1.39,-.24],
        [end+.87,4.23,.46,1.19,-.09,.032,1.45,-.21],[15.2,3.91,.56,1.17,.23,.09,1.31],
        [16.73,3.65,.73,1.13,.28,.05,1.54],[17.51,3.12,.56,.94,.13,.06,1.77]
      ]:[[end,4.31,.4,1.14,.13,.03,1.46],[15.21,3.96,.6,1.14,.21,.03,1.24],[17.8,3.01,.7,.98,0,0,1.66]],full?9:5,style);
      if(full){
        piping(edging,tail[1],.114);piping(edging,tail[2],.062);
        for(let j=0;j<8;j++){
          const z=.42+.268*j,y=end-.24*(z-1.42);
          trim(scarf,[4.35,y+.18,z],[4.51-.18*sin(j),y-.47-.19*cos(j*2.27),z+.066*cos(j)],.079);
        }
        if(style===2||style===5||style===7){
          // Брошь из бирюзы с золотым рантом и полированным бликом.
          oval(gold,[3.34,17.2,2.59],[.64,.74,.62],9,5);
          oval('#146568',[3.58,17.25,2.78],[.51,.53,.48],9,5);
          oval('#b3e8d1',[3.84,17.51,3.104],[.091,.134,.093],4,3);
        }
      }
    }
    set(base,1);
    const long=['tail','bob','bun','beret','braid','earmuff'].includes(cut);
    portrait(style,pigment);
    // Пробор и нижний край волос огибают виски и уши, открывая лоб.
    // Сначала непрерывная округлая поверхность волос, затем расчёсанные
    // ленты по ней, с более тонкими торчащими волосками на самом контуре.
    const part=style===2||style===4||style===12?-1:1;
    const tucked=hat||cut==='beret',bob=cut==='bob',tied=cut==='bun'||cut==='tail';
    const w=scans[style][6];
    const curl=bob?.162:tied?.078:.053;
    const mix=(a,b,t)=>a+(b-a)*t;
    const smooth=x=>{const t=Math.max(0,Math.min(1,x));return (3-2*t)*t*t;};
    function scalp(a,t,lift=0){
      const c=cos(a),s=sin(a);
      const high=5.19+.23*s*part+.1*sin(6*a+style)+.12*cos(style*1.52);
      const low=bob||cut==='earmuff'?-.28:1.04+.32*sin(style*4);
      const line=mix(mix(low,3.23,smooth((c+.67)*1.51)),high,smooth((c-.19)*1.71));
      const crest=tucked?5.69:7.46+.085*cos(style);
      const h=crest-(crest-line)*(1-cos(t*PI*.5));
      const rise=Math.max(0,(h-3.85)/3.62);
      const r=Math.sqrt(Math.max(0,1-rise*rise));
      const u=a+part*(.22+.13*sin(style))*(1-t)+curl*sin(6*t+style+sin(a));
      const undercut=bob||cut==='earmuff'?.13:.39;
      const edge=smooth((t-.805)*5.13)*smooth((c-.105)*1.48);
      const pitch=(tucked?.927:1)*(1-undercut*smooth((3.31-h)/2.62)-.088*edge);
      const x=-.36+cos(u)*(r*3.69*pitch+lift);
      const z=sin(u)*(r*3.08*w*pitch+lift);
      return [x,h+lift*rise,z,cos(u)*r,rise,sin(u)*r];
    }
    const length=full?(tucked?5:8):4,ring=full?24:12;
    let lastHair;
    for(let i=0;i<=length+1;i++){
      const row=[],t=Math.min(1,i/length);
      for(let j=0;j<=ring;j++){
        const a=PI*2*j/ring;
        const [x,y,z,nx,ny,nz]=scalp(a,t,i>length?-.76:.035);
        const len=hypot(nx,ny,nz);
        row.push([[x,y,z],[nx/len,ny/len,nz/len,Math.round(j*255/ring),Math.round(255*t),214,255]]);
        if(lastHair&&j){
          const [p,r]=row[j-1],[q,s]=row[j],[u,v]=lastHair[j],[k,l]=lastHair[j-1];
          tri(hair,p,q,u,r,s,v);tri(hair,p,u,k,r,v,l);
        }
      }
      lastHair=row;
    }
    const waves=full?(tucked?8:16):tucked?0:8;
    for(let j=0;j<waves;j++){
      const rise=tucked?.62:.086;
      const a=tucked?1.18+3.89*j/waves:2*PI*j/waves;
      const seed=j*2.39+style;
      for(let l=0;l<(full?3:1);l++){
        const stray=l>0;
        const end=(bob?1.071:1.012)+.022*sin(seed*1.7)+(stray?.023:0);
        filament(hair,full?(tucked?4:stray?7:8):4,stray||!full?1:3,.44,q=>{
          const t=mix(rise,end,q);
          const reach=sin(q*PI);
          const offset=.08*sin(4*PI*t+seed)*reach+.043*sin(seed*2.71);
          const angle=a+offset+.061*l+part*.217*reach+.051*l*sin(7*t+seed);
          const puff=(stray?.122:.008)+(.099+.68*curl*sin(6*t+seed))*reach+.047*l*cos(8*t+a);
          const [x,y,z,nx,ny,nz]=scalp(angle,t,puff);
          const r=.004+(stray?.016:.437)*(.14+.86*reach**.59)*(1-q*q)**.47;
          return [x,y,z,r,nx,ny,nz];
        });
      }
    }
    if(full&&!tucked){
      // Свободные завитки вдоль висков. Поднятые волосы у лица
      // переходят в короткие пряди перед ухом, не закрывая очки.
      for(const s of [-1,1])for(let j=0;j<(long?6:3);j++){
        const seed=1.47*j+style+s;
        const end=(long?2.02:1.29)+.32*cos(seed*1.7);
        const width=j<2?.101:.021;
        filament(hair,6,j<2?2:1,.45,t=>{
          const twist=sin(5.1*t+seed)*.14;
          return [1.41-.72*t+twist,5.25-end*t,
            (2.29+.46*t+.016*j+.067*sin(6*t+seed))*s,
            .003+width*(.32+.68*sin(t*PI))*(1-t*t),.47,0,s];
        });
      }
      // Короткие вторичные пряди выходят из линии роста на лбу.
      for(let j=0;j<11;j++){
        const a=(j-5)*.177;
        filament(hair,4,1,.28,t=>{
          const [x,y,z,nx,ny,nz]=scalp(a+part*.13*t+.042*cos(j*2.9+t*PI),
            .77+(.249+.018*sin(j*2.62))*t,.016+.092*sin(PI*t));
          return [x,y,z,.003+.038*(1-t*t),nx,ny,nz];
        });
      }
    }
    for(const s of [-1,1]){
      const root=2.49*w;
      // Валик завитка, его канавка и углубление раковины. Нижняя мочка
      // меньше верхней дуги и чуть выступает наружу.
      const segments=full?11:7;
      const arcs=full?[[1.04,-.24],[1,.23],[.81,.39],[.61,.268],[.42,.308],[.025,.136]]:
        [[1.03,-.21],[.92,.337],[.049,.229]];
      let prev;
      for(let i=0;i<arcs.length;i++){
        const [r,h]=arcs[i],row=[];
        for(let j=0;j<segments;j++){
          const a=j*PI*2/segments,c=cos(a),v=sin(a);
          const x=-.067+.54*r*c*(1+.19*v)-.182*r*v;
          const y=2.82+.884*r*v+.044*c*r;
          const z=(root+h+.054*v+.076*r*c)*s;
          const dir=i<2?1:i===2?.06:-.36;
          const face=full&&i<2?.36:1;
          const l=hypot(dir,face);
          row.push([[x,y,z],[dir*c/l,dir*v/l,face*s/l]]);
        }
        if(prev)for(let j=0;j<segments;j++){
          const k=(j+1)%segments,[a,u]=row[j],[b,v]=row[k],[c,r]=prev[k],[d,e]=prev[j];
          const dye=i===5?'#b96b52:15':skin;
          tri(dye,a,b,c,u,v,r);tri(dye,a,c,d,u,r,e);
        }
        prev=row;
      }
      if(full&&long)oval(gold,[.043,1.94,s*(root+.25)],[.181,.239,.169],8,4);
    }
    if(tied){
      const bun=cut==='bun';
      const center=bun?5.85:2.86;
      oval(hair,[-3.29,center,0],bun?[1.86,1.81,1.99]:[1.46,3.14,1.64],full?14:7,full?8:4,[0,0,-.26]);
      if(full){
        line(gold,[-3.18,4.23,0],[-3.26,4.43,0],1.22);
        for(let j=0;j<12;j++){
          filament(hair,8,2,.45,t=>{
            const a=j*PI/6+.78*t;
            const y=cos(t*PI)*(bun?1.73:3.18)+center;
            const rad=(bun?1.99:1.55)*sin(t*PI);
            return [-3.34+cos(a)*rad+(bun?0:.74*cos(t*PI)),y,rad*sin(a),
              .02+.239*sin(PI*t),cos(a),.31*cos(PI*t),sin(a)];
          });
        }
      }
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
      // В косе три пряди поочерёдно ложатся друг на друга. Внизу лента
      // стягивает плетение, свободный хвостик слегка расходится.
      for(let j=0;j<3;j++){
        for(let l=0;l<(full?4:1);l++){
          filament(hair,full?26:14,l?1:full?4:2,.77,t=>{
            const phase=j*PI*2/3+t*PI*3.46;
            const knot=1-.57*smooth((t-.668)*5.83)+.298*smooth((t-.84)*12);
            const fuzz=l?.071*sin(14*t+j+l):0;
            const x=-2.75-.55*sin(t*PI)+knot*.491*sin(phase)+fuzz;
            const z=1.38+1.67*t+knot*.365*sin(phase*2)+(l?.231+.059*l:0);
            const y=4.96-(6.76+.167*cos(j+l))*t;
            const r=(l?.022:.602)*knot*(1-.978*smooth((t-.9)*10));
            return [x,y,z,r,.42*sin(phase)-.29,.17,1];
          });
        }
      }
      orb(scarf,-3.03,-.83,2.81,.77,.33,.609);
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
        const sleeve=drape(coat,lines,near?13:7,p*style);
        if(near){
          // Отстрочка по контуру проймы, две утяжки у пуховиков.
          piping(coat,sleeve[quilted?7:6],.058);
          if(quilted)for(const i of [4,6])piping(coat,sleeve[i],.044);
        }
      }else drape(coat,[[-8.31,0,1.23,1.32],[-6.74,0,1.91,1.85],[-3.4,0,2.09,2.1,-.28,.074],
        [-1.42,0,2.07,2.1],[.81,0,1.87,1.94],[1.93,0,.58,.53]],8,style);
      set(base,3+arm*3);
      if(full){
        const forearm=drape(coat,[[-6.58,0,1.24,1.32],[-5.63,0,1.56,1.43],[-4.8,0,1.42,1.46,.11,.08],
          [-2.7,-.17,1.88,1.69,-.22,.13],[-2.17,-.13,1.68,1.61,-.3,.06],[-1.84,0,1.82,1.74,-.31,.12],
          [-1.31,0,1.67,1.59,-.09,.07],[.43,0,1.72,1.68,.22,.11],[1.79,0,.33,.32]],near?11:7,style);
        const cuff=drape(crew?lapel:scarf,[[-6.66,0,.98,1.04],[-6.58,0,1.43,1.41],[-6.37,0,1.54,1.49],
          [-5.91,0,1.63,1.61]],near?11:7,style);
        lining(cuff[0]);
        if(near)piping(crew?gold:edging,cuff[1],.046);
        if(crew||quilted){
          const bands=crew?(cut==='captain'?3:2):1;
          for(let i=0;i<bands;i++){
            const t=.106+.36*i;
            const stripe=forearm[1].map(([x,y,z],j)=>{
              const q=forearm[2][j];
              return [(x*(1-t)+q[0]*t)*1.034,y*(1-t)+q[1]*t,(z*(1-t)+q[2]*t)*1.034];
            });
            piping(crew?gold:cream,stripe,.083);
          }
        }else if(near){
          // Две латунные пуговицы на шлице.
          for(const y of [-5.38,-4.75])oval(gold,[0,y,1.54],[.23,.23,.12],5,3);
        }
      }else{
        drape(coat,[[-6.43,0,1.21,1.26],[-5.47,0,1.48,1.52],[-2.15,0,1.72,1.63,.19,.087],
          [-.71,0,1.87,1.68],[1.24,0,.71,.67]],7,style);
        lining(drape(crew?gold:scarf,[[-6.57,0,1.4,1.46],[-5.86,0,1.53,1.54]],7)[0]);
      }
      set(base,4+arm*3);
      const carrying=job==='book'||job==='map';
      if(!near&&carrying)set(base,4);
      hand(skin,near||carrying||crew?job:'rest',near,style);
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
        const n=full?24:9;
        rod(cream,[1.15,-.88,-1.31],[1.15,1.72,-1.31],1.27,1.5,n);
        if(full){
          rod(boot,[1.15,1.71,-1.31],[1.15,1.75,-1.31],1.32,1.28,n);
          rod(gold,[1.15,1.27,-1.31],[1.15,1.43,-1.31],1.51,1.52,n);
        }
        // Ручка цельным изгибом уходит в стенку чашки в обоих режимах.
        const seg=full?14:6,div=full?7:4;
        let last;
        for(let i=0;i<=seg;i++){
          const a=PI*(i/seg-.5),u=cos(a),v=sin(a),ring=[];
          const r=.145+.041*v*v;
          for(let j=0;j<div;j++){
            const b=2*PI*j/div,w=cos(b),normal=[u*w,v*w,sin(b)];
            ring.push([[2.413+.098*v+(.989+r*w)*u,.435+(.827+r*w)*v,-1.31+r*sin(b)],normal]);
          }
          if(last)for(let j=0;j<div;j++){
            const k=(j+1)%div,[p,a]=ring[j],[q,b]=ring[k],[s,c]=last[k],[t,d]=last[j];
            tri(cream,p,q,s,a,b,c);tri(cream,p,s,t,a,c,d);
          }
          last=ring;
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
