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
  // Наклон к плечу после поворота головы, вокруг её собственной оси взгляда.
  function cant(i,angle){
    const c=cos(angle),s=sin(angle);
    for(let j=12*i+1;j<12*i+12;j+=4){
      const y=matrix[j],z=matrix[j+1];
      matrix[j]=c*y+s*z;matrix[j+1]=c*z-s*y;
    }
  }
  function arm(i,side,x,y,z,wrist,turn,rise,reach,width=5.04){
    const j=i+(side===1?2:5),h=15.81+rise,l=7.47,r=6.4;
    const dx=x-reach,dy=y-h,dz=side*width-z;
    const span=hypot(dx,dz),len=max(l-r+.002,min(l+r-.002,hypot(span,dy)));
    const direction=atan2(span,-dy);
    const upper=direction-arc((len*len+l*l-r*r)/(2*l*len));
    const lower=direction+arc((len*len+r*r-l*l)/(2*r*len));
    put(j,i,reach,h,side*width,upper,atan2(dz,dx));
    put(j+1,j,0,-l,0,lower-upper);
    put(j+2,i,0,0,0,wrist,turn);
    for(let axis=0;axis<3;axis++){
      const p=(j+1)*12+axis*4;
      matrix[p+15]=matrix[p+3]-r*matrix[p+1];
    }
  }
  // На каждого участника четыре канала мимики. Изменяем существующий
  // буфер, без массива свёрток на каждый кадр и без таймера на каждого героя.
  // 3 uvec4 вместо десяти дополнительных матриц на малых GPU.
  const expression=new Uint32Array(12),intent=new Uint32Array(12);
  // Глаза находят цель до поворота головы. Паузы между переводами взгляда
  // длиннее самих движений. Последние два байта — запаздывание кончиков волос.
  function gaze(i,job,phase,time,side){
    const t=time+phase,q=t%8.6;
    const beat=(t*.63+i*.071)%3.91;
    const read=job==='book'||job==='map';
    const glance=hold(beat,.12,1.79,.084)-.72*hold(beat,1.93,3.54,.102);
    let dx=glance*.042,dy=.015*sin(2.2*t+i);
    let lag=.09*sin(2.7*t+i),lift=sin(t*2.83+i)*.047;
    if(job==='frost'){
      const track=hold(q,4.14,6.65,.43);
      dx-=.091*(track-.48*hold(q,4.31,6.93,.84));
      dy+=.028*hold(q,2.7,3.26,.12)-.047*hold(q,3.27,4.02,.37);
      lag+=.76*(hold(q,4.31,6.93,.84)-hold(q,4.54,7.16,.84));
      lift+=.52*(hold(q,3.27,4.23,.46)-hold(q,3.49,4.45,.46));
    }else if(read){
      const look=hold((time+4.18+.236*phase)%(job==='map'?7.84:side<0?10.83:9.12),3.22,6.51,.74);
      const line=t%1.83;
      dx=dx*look+(.078-.152*ramp(line/1.49)*ramp((1.83-line)/.21))*(1-look);
      dy-=.065*(1-look);
      lag+=.27*(look-hold((time+4.18+.236*phase)%(job==='map'?7.84:side<0?10.83:9.12),3.55,6.85,.74));
    }else if(job==='helm')dy-=.049*(1-hold((time+3.09+phase*.18)%(side<0?9.34:8.11),1.96,5.63,.69));
    else if(job==='tea')dy-=.071*hold((t+5.68)%8.75,.74,4.84,1.19);
    intent[i]=(128+Math.round(940*dx))|((128+Math.round(962*dy))<<8)|
      ((128+Math.round(lag*219))<<16)|((128+Math.round(lift*219))<<24);
  }
  function face(i,job,phase,time,side){
    const t=time+phase,q=t%8.6;
    const period=3.23+.46*(i%4)+.21*phase;
    const blink=(time+phase*.91+i*1.72)%(period*2.35);
    // Быстрое закрытие и чуть более медленный подъём века.
    const close=ramp((blink-.61)/.079)*ramp((.882-blink)/.161)+
      ramp((blink-period-.12)/.08)*ramp((period+.408-blink)/.178);
    let left=close,right=close,open=0;
    let smile=.36+.14*sin(time*1.46+i*.7)+.09*sin(t*2.4);
    if(job==='frost'){
      // Подмигивание между взмахами варежки, затем улыбка и кивок.
      left=max(left,hold(q,1.76,2.24,.15));
      smile=.28+.64*(1-hold(q,3.8,7.4,1.1));
      open=.6*hold(q,.18,3.78,.74)*(.67+.33*sin(8.7*t))-.23;
    }else if(job==='talk'||job==='listen'&&side===1){
      const speech=t%8.33,reply=job==='listen';
      const word=reply?hold(speech,3.8,7.86,.49):hold(speech,.27,3.28,.45);
      const vowel=.48+.31*sin(15.7*t)+.18*sin(22.1*t+.74)+.13*sin(8.31*t);
      open=word*max(0,vowel)*(.67+.33*cos(5.41*t));
      smile+=.27*(1-word);
    }else if(job==='wave')smile+=.31+.14*cos(t*2.1);
    else if(job==='tea')smile*=1-hold((t+5.68)%8.75,2.1,4.6,.5);
    expression[i]=Math.round(255*left)|(Math.round(255*right)<<8)|
      (Math.round(64+190*open)<<16)|(Math.round(255*min(1,smile))<<24);
  }
  function pose(time){
    for(let n=0;n<actors.length;n++){
      const {job,origin,facing,side,k,phase}=actors[n];
      const i=n*8,t=time+phase;
      face(n,job,phase,time,side);
      gaze(n,job,phase,time,side);
      // Свои темпы дыхания и переноса веса. Все движения зависят от времени,
      // а не от частоты кадров, в том числе при просмотре на паузе (time=0).
      const shift=sin(t*.89+n)*.69+.31*sin(t*.51+phase);
      const breath=sin(t*(1.31+.092*(n%5))+n*.53+.17*shift);
      const neck=19.18+.094*breath;
      let lean=-.054+.011*breath,tilt=-.035+.027*shift,look=-.22+.052*shift;
      let roll=.023*shift+.014*breath,rise=.133*breath,reach=.17+.08*shift;
      let farRise=.128*breath,farReach=.17-.06*shift,farWidth=5.04;
      let x=7.2,y=7.67+.1*breath,z=4.8,wrist=.03,turn=.22;
      let farX=7.2,farY=8,farZ=-4.5;
      let yaw=0,farWrist=.06,farTurn=-.21;
      if(job==='frost'){
        // Локти, манжеты и варежки вынесены за плоскость открытой рамы.
        // Левой рукой машет, правой держится за наружную кромку окна.
        // Сначала замечает зрителя, делает два взмаха с паузой, кивает,
        // затем смотрит на путь. Кисть отстаёт от движения предплечья.
        const q=t%8.6,hello=1-hold(q,3.79,7.62,1.08);
        const energy=hello*(1-.82*hold(q,1.41,2.52,.46));
        const beat=t*4.42+.47*sin(t*1.3)+.29*sin(t*2.7)+.21*sin(t*3.71);
        const greeting=sin(beat)*energy,lag=sin(beat-.46)*energy;
        const glance=hold(q,4.31,6.93,.84),nod=hold(q,3.27,4.23,.46);
        const wink=hold(q,1.31,2.73,.63);
        yaw=-1.372+.012*shift+.028*glance;
        lean=-.107-.012*breath-.021*hello-.017*nod;
        tilt=.106+.022*shift-.165*nod-.073*glance+.05*wink;
        look=.024+.046*shift+.69*glance-.121*wink+.036*greeting;
        roll+=.057*hello+.058*wink-.046*glance;
        rise+=.47*hello+.19*greeting+.11*sin(beat+.4)*energy;
        reach+=.42*hello;
        x=4.87+1.59*(1-hello)+.15*breath+.23*lag;
        y=11.38+9.8*hello+.47*greeting-.58*wink-.44*nod;
        z=7.14+1.7*hello+1.43*greeting+.24*lag;
        wrist=-.29-.398*lag-.88*(1-hello);turn=-1.57+.102*shift+.137*greeting;
        // Запястье на краю подоконника закреплено относительно вагона.
        // Переводим опору из координат модели в координаты торса.
        const u=(90.1-origin[0])*facing/k,v=(101.86-origin[1])/k,d=(60.62-origin[2])/k;
        const a=u*cos(yaw)-d*sin(yaw);
        farX=a*cos(lean)+v*sin(lean);farY=v*cos(lean)-a*sin(lean);
        farZ=u*sin(yaw)+d*cos(yaw);
        farWrist=-.69-lean;farTurn=-1.09-yaw;
        farWidth=5.94;farReach=-.25;farRise-=.21;
      }else if(job==='book'||job==='map'){
        const chart=job==='map',q=(time+4.18+.236*phase)%(chart?7.84:side<0?10.83:9.12);
        const glance=hold(q,3.36,6.76,.86),lower=hold(q,3.61,6.98,1.08);
        // Строку читает медленно, возвращается к началу следующей быстрее.
        const line=t%1.83;
        const scan=chart?.21*sin(t*1.84):.13-.25*ramp(line/1.49)*ramp((1.83-line)/.34);
        yaw=-.123*lower;
        lean+=-.062+.094*lower;
        tilt+=-.369+.48*glance+.026*sin(t*2.7)-.081*hold(q,5.63,6.43,.34);
        look+=.17-(chart?1.061:.96)*glance+scan*(1-glance);
        roll+=chart?-.059*glance:.094-.15*glance;
        x=9.76-.49*lower;
        y=chart?17.78+.41*shift-.88*lower:12.89+shift*.56-2.95*lower;
        z=3.62;wrist=-.22-.38*glance;turn=chart?.46+.12*shift:.07*shift;
        farX=x-7.47*sin(turn);farY=y+.2;farZ=z-7.47*cos(turn);
      }else if(job==='wave'){
        const q=(time+1.395+.5*phase)%(phase>2?8.21:7.02);
        const lift=hold(q,.58,4.84,1.06),hello=hold(q,1.34,4.07,.6);
        const glance=hold(q,.18,5.34,.83),nod=hold(q,3.41,4.22,.38);
        yaw=-.154*lift;
        look-=(side<0?.94:1.04)*glance;
        tilt+=.067*lift-.108*nod+.03*sin(t*4.4);
        lean+=.044*lift;
        roll+=(facing<0?-.098:.075)*glance-.046*nod;
        const beat=q*(side<0?7.13:facing<0?5.4:6.8)+.43*sin(t*2.5);
        const wave=sin(beat)*hello;
        rise+=.57*lift+.083*wave;reach+=.47*lift;
        x=6.44+(facing<0?2.16:1.32)*lift+1.06*wave;y=7.36+13.5*lift+.51*hello;
        // На обратном месте ладонь проходит между стеклом и коробкой.
        z=facing<0?10.43-2.05*lift:5+3.38*lift;
        wrist=-1.63*(1-lift)-.39*sin(beat-.54)*hello;turn=.15*wave;
      }else if(job==='tea'){
        const q=(t+5.68)%8.75,raise=hold(q,.71,5.68,1.76),sip=hold(q,2.48,4.08,.58);
        const glance=hold(q,5.62,8.52,.83);
        lean-=.05*raise;
        tilt+=-.12+.11*raise+.154*sip;
        yaw=-.094*glance;look=-.47-.779*glance+.048*shift;
        tilt+=.178*glance;roll=(roll+.086*glance)*(1-raise);
        wrist=.11+.43*sip;turn=0;
        // Наклоняем чашку вокруг кромки, касающейся губ, а не вокруг кулака.
        const lip=2.74*cos(tilt)-1.56*sin(tilt);
        const rimX=1.05+lip*cos(look)+.35*cos(wrist)+1.74*sin(wrist);
        const rimY=neck+1.56*cos(tilt)+2.74*sin(tilt)+.35*sin(wrist)-1.74*cos(wrist);
        x=7.29+1.5*sin(raise*Math.PI)+(rimX-7.29)*raise;
        y=8.39+(rimY-8.39)*raise;z=4.8-(3.49+lip*sin(look))*raise;
        reach+=.57*raise;rise+=.22*raise;
      }else if(job==='helm'){
        const q=(time+3.09+phase*.18)%(side<0?9.34:8.11);
        const check=hold(q,2.1,5.73,.91);
        tilt+=-.142+.205*check+.105*hold(q,6.34,7.86,.74);
        look=-.14-1.11*check+.067*shift;
        roll+=.049*check;
        lean+=.026*shift;
        // Верхняя спица штурвала проходит по окружности. Пересчитываем хват
        // обратно в систему корпуса, компенсируя его наклон и смещение ладони.
        const axis=globalThis.ebMiniHelm(time,side)+Math.PI/2;
        const gx=(origin[0]-890.66667-16*cos(axis))/k;
        const gy=(210+16*sin(axis)-origin[1])/k;
        wrist=.67+.12*cos(axis);turn=-.22;
        x=gx*cos(lean)+gy*sin(lean)-cos(wrist)*cos(turn);
        y=gy*cos(lean)-gx*sin(lean)-sin(wrist);
        z=(93-78)/k+sin(turn)*cos(wrist);
        // Вторая ладонь лежит на ближней к креслу части обода.
        const second=axis-1.15;
        const ux=(origin[0]-890.66667-16*cos(second))/k;
        const uy=(210+16*sin(second)-origin[1])/k;
        farWrist=.1;farTurn=-1.42;
        farX=ux*cos(lean)+uy*sin(lean)-cos(farTurn)*cos(farWrist);
        farY=uy*cos(lean)-ux*sin(lean)-sin(farWrist);
        farZ=(93-78)/k+sin(farTurn)*cos(farWrist);
      }else if(job==='listen'&&side<0){
        // Путешественница у дальнего окна рассматривает бант на коробке.
        const q=(t+.09)%9.5,glance=hold(q,.24,5.08,1.08);
        const ribbon=hold(q,5.69,8.98,1.12);
        lean-=.044*ribbon;
        look-=.94*glance+.34*(1-glance);
        tilt+=.08*glance-.48*(1-glance)+.05*shift;
        roll+=.104*glance-.06*ribbon;
        x=5.02+.72*ribbon;y=11.63+.67*ribbon;z=7.87-.59*ribbon;
        wrist=-.18+.25*ribbon;turn=.22+.17*ribbon;
      }else{
        const q=t%8.33,reply=job==='listen';
        const beat=reply?hold(q,3.8,7.86,.94):hold(q,.27,3.28,.88);
        const nod=reply?hold(q,2.31,3.04,.35)+.63*hold(q,3.1,3.67,.26):
          hold(q,6.43,7.31,.41)+.53*hold(q,7.47,8.01,.26);
        const glance=hold((q+(reply?3.11:1.66))%8.33,.19,4.15,.84);
        lean+=-.068*beat;
        tilt+=.044*beat-.137*nod+.04*beat*sin(q*5.2)+.087*glance;
        yaw=-.124*glance;
        look+=.144*beat-(reply?.92:1.12)*glance;
        roll+=(reply?-.085:.071)*glance+.05*nod;
        const accent=beat*(.57+.43*sin(q*4.6-.81));
        rise+=.2*accent;reach+=.36*beat;
        x+=beat*(1.19+.64*sin(q*3.23));y+=beat*3.81+1.94*accent;
        wrist+=beat*(.41+.24*sin(q*4.44));z-=beat;turn+=.25*beat;
      }
      put(i,-1,origin[0],origin[1],origin[2],lean,yaw,facing,side,k);
      put(i+1,i,1.05,neck,0,tilt,look);
      cant(i+1,roll);
      arm(i,1,x,y,z,wrist,turn,rise,reach);
      arm(i,-1,farX,farY,farZ,farWrist,farTurn,farRise,farReach,farWidth);
    }
    return matrix;
  }
  pose.expression=expression;pose.intent=intent;
  return pose;
};
