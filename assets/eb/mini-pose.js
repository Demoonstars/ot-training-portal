'use strict';
// Кисть задаёт цель в локальных координатах торса. Длины плеча и предплечья
// не меняются, локоть получаем из треугольника, предметы закреплены за запястьем.
globalThis.ebMiniHelm=(time,side)=>{
  const t=time+(side===1?.4:4.7);
  return .24*Math.sin(t*1.51)+.17*Math.sin(t*.71);
};
globalThis.ebMiniPose=actors=>{
  const {min,max,sin,cos,acos,atan2,hypot}=Math;
  const matrix=new Float32Array(actors.length*8*12);
  const ramp=t=>{t=min(1,max(0,t));return t*t*t*(10+t*(6*t-15));};
  const arc=t=>acos(min(1,max(-1,t)));
  const hold=(t,a,b,d)=>ramp((t-a)/d)*ramp((b-t)/d);
  function put(i,parent,x,y,z,angle,yaw=0,f=1,s=1,k=1){
    const c=cos(angle),v=sin(angle),h=cos(yaw),u=sin(yaw);
    for(let j=0;j<3;j++){
      const p=parent*12+j*4,at=i*12+j*4;
      const a=parent<0?(j===0?f*k:0):matrix[p];
      const b=parent<0?(j===1?k:0):matrix[p+1];
      const d=parent<0?(j===2?s*k:0):matrix[p+2];
      const across=a*h-d*u;
      matrix[at]=across*c+b*v;
      matrix[at+1]=-across*v+b*c;
      matrix[at+2]=a*u+d*h;
      matrix[at+3]=parent<0?(j===0?x:j===1?y:z):matrix[p+3]+x*a+y*b+z*d;
    }
  }
  function arm(i,side,x,y,z,wrist,turn=0){
    const j=i+(side===1?2:5),h=15.81,l=7.47,r=6.4;
    const dx=x-.17,dy=y-h,dz=side*5.04-z;
    const span=hypot(dx,dz),len=max(l-r+.002,min(l+r-.002,hypot(span,dy)));
    const direction=atan2(span,-dy);
    const upper=direction-arc((len*len+l*l-r*r)/(2*l*len));
    const lower=direction+arc((len*len+r*r-l*l)/(2*r*len));
    put(j,i,.17,h,side*5.04,upper,atan2(dz,dx));
    put(j+1,j,0,-l,0,lower-upper);
    put(j+2,i,0,0,0,wrist,turn);
    for(let axis=0;axis<3;axis++){
      const p=(j+1)*12+axis*4;
      matrix[p+15]=matrix[p+3]-r*matrix[p+1];
    }
  }
  return time=>{
    for(let n=0;n<actors.length;n++){
      const {job,origin,facing,side,k,phase}=actors[n];
      const i=n*8,t=time+phase;
      const breath=sin(t*1.6+n*.53),shift=sin(t*.91+n);
      let lean=-.054+.013*breath,tilt=-.035+.028*shift,look=-.22+.061*shift;
      let x=7.2,y=7.67+.1*breath,z=4.8,wrist=.03,turn=.22;
      let farX=7.2,farY=8,farZ=-4.5;
      let yaw=0,farWrist=.06,farTurn=-.21;
      if(job==='frost'){
        // Локти, манжеты и варежки вынесены за плоскость открытой рамы.
        // Левой рукой машет, правой держится за наружную кромку окна.
        const q=t%8.6,hello=1-hold(q,3.98,7.21,.88);
        const greeting=sin(t*4.86+.44*sin(t*1.28))*hello;
        const glance=hold(q,4.35,7.06,.83);
        yaw=-1.372+.023*shift;
        lean=-.105-.026*breath-.024*hello;
        tilt=.102+.056*sin(t*1.82)-.093*glance;
        look=.047+.084*shift+.59*glance;
        x=4.94+1.65*(1-hello)+.19*breath;
        y=11.4+9.64*hello+.72*greeting;
        z=7.15+1.73*hello+1.6*greeting;
        wrist=-.31-.38*greeting-.93*(1-hello);turn=-1.57+.153*shift;
        farX=1.09;farY=8.59;farZ=-4.92;
        farWrist=-.56;farTurn=.29;
      }else if(job==='book'||job==='map'){
        const chart=job==='map',q=t%(chart?7.34:side<0?10.83:9.12);
        const glance=hold(q,3.54,6.51,.83);
        const scan=chart?.24*sin(t*1.84):.14*sin(t*2.7+.51*sin(t*3));
        lean+=-.064+.097*glance;
        tilt+=-.386+.48*glance+.037*sin(t*2.7);
        look+=.17-(chart?.98:.78)*glance+scan*(1-glance);
        x=9.76-.49*glance;
        y=chart?17.78+.41*shift-.6*glance:12.89+shift*.56-2.95*glance;
        z=3.62;wrist=-.22-.38*glance;turn=chart?.46+.12*shift:.07*shift;
        farX=x-7.47*sin(turn);farY=y+.2;farZ=z-7.47*cos(turn);
      }else if(job==='wave'){
        const q=t%(phase>2?8.21:7.02);
        const lift=hold(q,.51,4.69,.99),hello=hold(q,1.4,3.92,.41);
        look-=.98*hold(q,.18,5.1,.8);
        tilt+=.08*lift+.04*sin(t*4.4);
        lean+=.067*lift;
        const wave=sin(q*(side<0?7.13:facing<0?5.4:6.8)+.43*sin(t*2.5))*hello;
        x=6.56+(facing<0?1.13:2.01)*lift+1.23*wave;y=8.04+12.86*lift+.51*hello;
        z=5+3.45*lift;wrist=-1.38*(1-lift)-.34*wave;turn=.11*wave;
      }else if(job==='tea'){
        const q=t%8.75,raise=hold(q,.71,5.68,1.76),sip=hold(q,2.48,4.08,.58);
        lean-=.05*raise;
        tilt+=-.12+.11*raise+.154*sip;
        look=-.47-.43*(1-raise)*hold(q,5.62,8.35,.8)+.068*shift;
        x=7.29+1.3*sin(raise*3.14)-3.11*raise;y=8.39+11.03*raise+.72*sip;
        z=4.8-2.06*raise;wrist=.12+.4*sip;turn=0;
      }else if(job==='helm'){
        const check=hold(t%8.11,2.1,5.1,.94);
        tilt+=-.14+.28*check;
        look=-.14-.94*check+.093*shift;
        lean+=.026*shift;
        // Верхняя спица штурвала проходит по окружности. Пересчитываем хват
        // обратно в систему корпуса, компенсируя его наклон и смещение ладони.
        const axis=globalThis.ebMiniHelm(time,side)+Math.PI/2;
        const gx=(origin[0]-890.66667-16*cos(axis))/k;
        const gy=(210+16*sin(axis)-origin[1])/k;
        wrist=.67;turn=-.22;
        x=gx*cos(lean)+gy*sin(lean)-cos(wrist);
        y=gy*cos(lean)-gx*sin(lean)-sin(wrist);
        z=6.89;
        // Вторая ладонь лежит на ближней к креслу части обода.
        const second=axis-1.15;
        const ux=(origin[0]-890.66667-16*cos(second))/k;
        const uy=(210+16*sin(second)-origin[1])/k;
        farWrist=.1;farTurn=-1.42;
        farX=ux*cos(lean)+uy*sin(lean)-cos(farTurn)*cos(farWrist);
        farY=uy*cos(lean)-ux*sin(lean)-sin(farWrist);
        farZ=6.89+sin(farTurn)*cos(farWrist);
      }else{
        const q=t%8.33,reply=job==='listen';
        const beat=reply?hold(q,3.8,7.86,.94):hold(q,.27,3.28,.88);
        const nod=reply?hold(q,2.31,4.14,.42):hold(q,6.43,8.1,.4);
        lean+=-.068*beat;
        tilt+=.044*beat-.129*nod*(1+sin(q*7.7))+.04*beat*sin(q*5.2);
        look+=.144*beat;
        if(side<0)look-=1.17*hold(q,2.7,6.82,1.18);
        x+=beat*(1.73+.8*sin(q*3.23));y+=beat*(5.2+1.37*cos(q*3.6));
        wrist+=beat*(.61+.28*sin(q*4.44));z-=beat;turn+=.11*beat;
      }
      put(i,-1,origin[0],origin[1],origin[2],lean,yaw,facing,side,k);
      put(i+1,i,1.05,19.18+.09*breath,0,tilt,look);
      arm(i,1,x,y,z,wrist,turn);
      arm(i,-1,farX,farY,farZ,farWrist,farTurn);
    }
    return matrix;
  };
};
