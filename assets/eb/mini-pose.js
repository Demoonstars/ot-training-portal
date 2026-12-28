'use strict';
// Кисть задаёт цель в локальных координатах торса. Длины плеча и предплечья
// не меняются, локоть получаем из треугольника, предметы закреплены за запястьем.
// Короткая поправка курса, затем удержание руля обеими руками.
{
  const step=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  globalThis.ebMiniHelm=(time,side)=>{
    const t=time+(side===1?.4:4.7);
    const q=(t+.16*Math.sin(.93*t))%10.8;
    return .057*Math.sin(.82*t)+.024*Math.sin(1.68*t+.79)+.176*step(q/1.26)
      -.077*step((q-1.42)/.92)-.342*step((q-4.15)/1.74)+.243*step((q-7.33)/2.12);
  };
}
globalThis.ebMiniPose=actors=>{
  const {min,max,sin,cos,acos,atan2,hypot}=Math;
  const matrix=new Float32Array(actors.length*8*12);
  const ramp=t=>t<=0?0:t>=1?1:t*t*t*(10+t*(6*t-15));
  const arc=t=>acos(min(1,max(-1,t)));
  const hold=(t,a,b,d)=>t<=a||t>=b?0:ramp((t-a)/d)*ramp((b-t)/d);
  // Отдельные акценты с замедлением у края и более долгим возвратом.
  const pulse=(t,a,p,b)=>t<=a||t>=b?0:t<p?ramp((t-a)/(p-a)):ramp((b-t)/(b-p));
  // Глаза находят новую цель, пока голова только начинает поворачиваться.
  const lead=(t,a,b,d)=>pulse(t,a-.133,a+.026,a+.62*d)-pulse(t,b-d-.109,b-d+.051,b-.29*d);
  const byte=v=>max(0,min(255,Math.round(v)));
  const salute=q=>pulse(q,.11,.52,1.01)-.84*pulse(q,.6,1.13,1.63)+.29*pulse(q,1.26,1.68,2.03)
    +.88*pulse(q,2.07,2.53,3.04)-.65*pulse(q,2.69,3.11,3.64)+.22*pulse(q,3.32,3.73,4.19);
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
  // Наклон головы или кисти вокруг её собственной продольной оси.
  function cant(i,angle){
    const c=cos(angle),s=sin(angle);
    for(let j=12*i+1;j<12*i+12;j+=4){
      const y=matrix[j],z=matrix[j+1];
      matrix[j]=c*y+s*z;matrix[j+1]=c*z-s*y;
    }
  }
  function arm(i,side,x,y,z,wrist,turn,rise,reach,width=5.04,swivel=0){
    const j=i+(side===1?2:5),h=15.81+rise,l=7.47,r=6.4;
    const dx=x-reach,dy=y-h,dz=side*width-z;
    const span=hypot(dx,dz),len=max(l-r+.002,min(l+r-.002,hypot(span,dy)));
    const direction=atan2(span,-dy);
    const upper=direction-arc((len*len+l*l-r*r)/(2*l*len));
    const lower=direction+arc((len*len+r*r-l*l)/(2*r*len));
    if(swivel){
      // Поворот плоскости локтя вокруг линии плечо — ладонь оставляет
      // обе длины и точку хвата прежними. Используем ещё пустую ячейку кисти.
      put(j+2,i,reach,h,side*width,direction,atan2(dz,dx));
      put(j,j+2,0,0,0,upper-direction,swivel);
    }else put(j,i,reach,h,side*width,upper,atan2(dz,dx));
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
  const blink=(q,d)=>q<=0||q>=d?0:ramp(q/(d*.31))*ramp((d-q)/(d*.59));
  function face(i,job,t,phase,side,q,attention){
    // Интервалы и длительность миганий меняются. Левое веко на несколько
    // миллисекунд опережает правое, в длинную паузу возможен второй взмах.
    const period=3.13+.39*(i%4)+.158*phase;
    const at=(t+i*1.72+.184*sin(.86*t+i))%(period*2.35);
    const first=at-.62,second=at-period-.14,third=second-.423;
    const paired=phase>1.3&&job!=='wave' ? .76 : 0;
    let left=blink(first,.239)+blink(second,.274)+paired*blink(third,.212);
    let right=blink(first-.009,.251)+blink(second-.013,.263)+paired*blink(third-.007,.224);
    let open=0,smile=.29+.087*sin(t*1.37+i*.7)+.035*sin(t*2.4);
    if(job==='frost'){
      // Перед подмигиванием подавляем обычное мигание обоих глаз.
      const wink=hold(q,1.71,2.25,.182),ready=1-hold(q,1.39,2.65,.24);
      left=max(left*ready,wink);
      right=right*ready+.065*wink;
      smile=.28+.459*(1-hold(q,3.8,7.4,1.1))+.236*pulse(q,1.27,2.24,3.56);
      open=.55*pulse(q,.19,.63,1.3)+.46*pulse(q,.99,1.4,1.78)
        +.57*pulse(q,2.21,2.75,3.54)-.19;
    }else if(job==='talk'||job==='listen'&&side===1){
      const word=job==='listen'?hold(q,3.8,7.86,.49):hold(q,.27,3.28,.45);
      const vowel=.48+.31*sin(15.7*t)+.18*sin(22.1*t+.74)+.13*sin(8.31*t);
      const rest=1-.94*pulse(q,1.75,1.93,2.16)-.86*pulse(q,5.25,5.63,5.97);
      open=word*max(0,vowel)*(.67+.33*cos(5.41*t))*rest;
      smile+=.29*(1-word)+.154*attention;
    }else if(job==='wave')smile+=.43*attention+.12*pulse(q,2.28,3.11,4.27);
    else if(job==='tea')smile*=1-hold(q,2.1,4.6,.5);
    else smile+=.18*attention;
    expression[i]=byte(255*left)|(byte(255*right)<<8)|(byte(64+190*open)<<16)|(byte(255*smile)<<24);
  }
  function pose(time){
    const drift=.126*sin(.43*time);
    for(let n=0;n<actors.length;n++){
      const {job,origin,facing,side,k,phase}=actors[n];
      // Небольшой дрейф темпа не требует хранения предыдущего кадра.
      // У собеседников одинаковая фаза, реплики не наползают друг на друга.
      const i=n*8,clock=time+drift*sin(.74*time+phase),t=clock+phase;
      const fixation=(t*.91+n*.55)%4.67;
      let dx=.021*hold(fixation,.32,1.97,.112)-.029*hold(fixation,2.38,4.27,.099);
      let dy=.008*sin(1.63*t+n)-.017*hold(fixation,.52,1.43,.107);
      let lag=.042*sin(t*2.23+n),lift=.033*sin(t*2.58+n);
      let q=0,attention=0,twist=0;
      // Свои темпы дыхания и переноса веса. Все движения зависят от времени,
      // а не от частоты кадров, в том числе при просмотре на паузе (time=0).
      const shift=sin(t*.89+n)*.69+.31*sin(t*.51+phase);
      const lungs=t*(1.18+.103*(n%5))+n*.53+.24*shift;
      const breath=(.86+.11*cos(.82*t+n))*sin(lungs+.29*cos(lungs));
      const neck=19.18+.092*breath-.024*shift;
      let lean=-.054+.009*breath+.007*shift,tilt=-.035+.021*shift,look=-.22+.043*shift;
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
        q=t%8.6;
        const hello=1-hold(q,3.8,8.52,1.31),glance=hold(q,4.31,6.93,.84);
        const energy=.92+.115*cos(.69*t+.31);
        const greeting=salute(q)*energy,trail=salute(q-.113)*energy;
        const wink=hold(q,1.28,2.77,.67),nod=pulse(q,3.18,3.57,4.24);
        const returnNod=pulse(q,6.68,7.15,7.87),aim=lead(q,4.31,6.93,.84);
        const draft=(t+.43*sin(.7*t))%5.77;
        const gust=pulse(draft,.18,.89,2.06)-.48*pulse(draft,1.46,2.43,3.37);
        dx+=.046*wink-.083*aim-.024*glance;
        dy+=.023*wink-.036*pulse(q,2.96,3.21,3.71)-.021*returnNod;
        // При повороте головы концы бороды запаздывают, на улице к этому
        // добавляется порыв ветра. Концы волос отыгрывают немного позже.
        lag+=.75*(glance-hold(q,4.55,7.17,.84))+.137*gust-.048*greeting;
        lift+=.48*(nod-pulse(q,3.34,3.73,4.4))+.11*returnNod+.135*gust;
        yaw=-1.372+.014*shift+.046*hold(q,4.49,7.15,.97);
        lean=-.107-.009*breath-.024*hello-.021*nod+.013*returnNod;
        tilt=.102+.023*shift-.161*nod-.073*glance+.05*wink-.077*returnNod;
        look=.024+.046*shift+.69*glance-.121*wink+.029*trail+.047*pulse(q,5.05,5.44,6.16);
        roll+=.057*hello+.069*wink-.046*glance+.022*trail;
        const shoulder=1-hold(q,3.65,8.33,1.35);
        rise+=.47*shoulder+.17*salute(q+.092)*energy;
        reach+=.42*shoulder;
        x=4.87+1.59*(1-hello)+.13*breath+.23*trail+.54*sin(hello*Math.PI);
        y=11.38+9.8*hello-.38*greeting*greeting-.49*wink-.4*nod;
        z=7.14+1.7*hello+1.54*greeting+.21*trail+.31*wink;
        wrist=-.29-.433*trail-.88*(1-hello)+.161*wink;
        turn=-1.57+.087*shift+.145*greeting;
        twist=.106*trail-.078*wink;
        // Запястье на краю подоконника закреплено относительно вагона.
        // Переводим опору из координат модели в координаты торса.
        const u=(90.1-origin[0])*facing/k,v=(101.86-origin[1])/k,d=(60.62-origin[2])/k;
        const a=u*cos(yaw)-d*sin(yaw);
        farX=a*cos(lean)+v*sin(lean);farY=v*cos(lean)-a*sin(lean);
        farZ=u*sin(yaw)+d*cos(yaw);
        farWrist=-.69-lean;farTurn=-1.09-yaw;
        farWidth=5.94;farReach=-.25;farRise-=.21;
      }else if(job==='book'||job==='map'){
        const chart=job==='map';
        q=(clock+4.18+.236*phase)%(chart?7.84:side<0?10.83:9.12);
        const glance=hold(q,3.36,6.76,.86),lower=hold(q,3.61,6.98,1.08);
        attention=glance;
        // Взгляд делает короткие остановки вдоль строки, голова движется
        // плавнее и с меньшей амплитудой. На карте взгляд идёт по маршруту.
        const line=(t+.135*sin(t*.71+n))%2.03;
        const stops=ramp((line-.23)/.119)+ramp((line-.611)/.101)+
          ramp((line-1.11)/.137)+ramp((line-1.55)/.11);
        const scan=chart?.146*sin(t*1.69):.064-.128*ramp(line/1.57)*ramp((2.03-line)/.46);
        const track=chart?.061*sin(t*1.69+.41):.074-.037*stops*ramp((2.03-line)/.219);
        dx=dx*glance+track*(1-glance)+.069*lead(q,3.36,6.76,.86);
        dy-=(.052+(chart?.024*cos(t*1.69):.008*stops*ramp((2.03-line)/.219)))*(1-glance);
        lag-=.49*(glance-hold(q,3.54,6.94,.86));
        yaw=-.123*lower;
        lean+=-.062+.094*lower;
        tilt+=-.369+.48*glance+.016*sin(t*2.7)-.081*pulse(q,5.63,5.98,6.48);
        look+=.17-(chart?1.061:.96)*glance+scan*(1-glance);
        roll+=chart?-.059*glance:.094-.15*glance;
        x=9.76-.49*lower+.086*breath;
        y=chart?17.78+.41*shift-.88*lower:12.89+shift*.43-2.95*lower;
        z=3.62;wrist=-.22-.38*glance+.021*breath;turn=chart?.46+.12*shift:.07*shift;
        // Вторая ладонь лежит на краю обложки в точке [0,.2,-7.47].
        // Переносим её вместе с разворотом и наклоном обеих страниц.
        farX=x-7.47*sin(turn)-.2*sin(wrist)*cos(turn);
        farY=y+.2*cos(wrist);
        farZ=z-7.47*cos(turn)+.2*sin(wrist)*sin(turn);
      }else if(job==='wave'){
        q=(clock+1.395+.5*phase)%(phase>2?8.21:7.02);
        const raised=hold(q,.48,5.11,1.23),hello=hold(q,1.34,4.07,.6);
        const glance=hold(q,.18,5.34,.83),nod=pulse(q,3.41,3.76,4.27);
        attention=glance;
        dx+=.082*lead(q,.18,5.34,.83)+.013*glance;
        dy+=.025*pulse(q,.5,1.16,1.94)-.036*nod;
        lag-=.55*(glance-hold(q,.37,5.53,.83));
        lift+=.28*(nod-pulse(q,3.59,3.94,4.45));
        yaw=-.154*raised;
        look-=(side<0?.94:1.04)*glance;
        tilt+=.067*raised-.108*nod+.013*sin(t*3.18);
        lean+=.044*raised;
        roll+=(facing<0?-.098:.075)*glance-.046*nod;
        const rate=side<0?6.78:facing<0?5.31:6.2;
        const beat=(q-1.42)*rate+.49*sin(t*2.17);
        const energy=hello*(1-.63*pulse(q,2.12,2.57,2.94)-.19*nod);
        const wave=sin(beat)*energy,trail=sin(beat-.58)*energy;
        const shoulder=hold(q,.35,5.04,1.16);
        rise+=.57*shoulder+.083*wave;reach+=.47*shoulder;
        x=6.44+(facing<0?2.16:1.32)*raised+1.06*wave+.68*sin(Math.PI*raised);
        y=7.36+13.5*raised+.63*hello-.37*wave*wave;
        // На обратном месте ладонь проходит между стеклом и коробкой.
        z=(facing<0?10.43-2.05*raised:5+3.38*raised)+.26*trail;
        wrist=-1.63*(1-raised)-.405*trail+.09*nod;turn=.15*wave;
        twist=.132*trail+.03*breath;
      }else if(job==='tea'){
        q=(t+5.68)%8.75;
        const raise=hold(q,.71,5.68,1.76),sip=hold(q,2.48,4.08,.58);
        const glance=hold(q,5.62,8.52,.83);
        attention=glance;
        dx+=.067*lead(q,5.62,8.52,.83)-.017*raise;
        dy-=.065*hold(q,.23,4.86,1.09);
        lag-=.37*(glance-hold(q,5.78,8.68,.83));
        lift+=.28*(sip-hold(q,2.62,4.22,.58));
        lean-=.05*raise;
        tilt+=-.12+.11*raise+.154*sip-.061*pulse(q,4.01,4.45,5.22);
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
        q=(clock+3.09+phase*.18)%(side<0?9.34:8.11);
        const check=hold(q,2.1,5.73,.91);
        attention=check;
        dx+=.083*lead(q,2.1,5.73,.91)-.033*pulse(q,6.12,6.45,7.23);
        dy-=.039*(1-check)-.049*hold(q,6.2,7.64,.52);
        lag-=.28*(check-hold(q,2.27,5.9,.91));
        tilt+=-.142+.205*check+.105*hold(q,6.34,7.86,.74);
        look=-.14-1.11*check+.067*shift;
        roll+=.049*check;
        lean+=.054+.024*shift;
        // Верхняя спица штурвала проходит по окружности. Пересчитываем хват
        // обратно в систему корпуса, компенсируя его наклон и смещение ладони.
        const axis=globalThis.ebMiniHelm(time,side)+Math.PI/2;
        const gx=(origin[0]-890.66667-16*cos(axis))/k;
        const gy=(210+16*sin(axis)-origin[1])/k;
        wrist=.67+.254*cos(axis);turn=-.22;
        x=gx*cos(lean)+gy*sin(lean)-cos(wrist)*cos(turn);
        y=gy*cos(lean)-gx*sin(lean)-sin(wrist);
        z=(93-78)/k+sin(turn)*cos(wrist);
        // Вторая ладонь держит обод ниже локтя первой руки. Вместе с ней
        // вперёд и вниз уходит плечо, иначе пальцы задевают верхний рукав.
        const second=axis-1.91;
        const ux=(origin[0]-890.66667-16*cos(second))/k;
        const uy=(210+16*sin(second)-origin[1])/k;
        farWidth=4.18;farRise-=1.12;farReach+=1.75;
        farWrist=.1+.113*cos(axis);farTurn=-1.42;
        farX=ux*cos(lean)+uy*sin(lean)-cos(farTurn)*cos(farWrist);
        farY=uy*cos(lean)-ux*sin(lean)-sin(farWrist);
        farZ=(93-78)/k+sin(farTurn)*cos(farWrist);
      }else if(job==='listen'&&side<0){
        // Путешественница у дальнего окна рассматривает бант на коробке.
        q=(t+.09)%9.5;
        const glance=hold(q,.24,5.08,1.08);
        const ribbon=hold(q,5.69,8.98,1.12);
        attention=glance;
        dx+=.061*lead(q,.24,5.08,1.08)+.042*pulse(q,6.45,7.19,7.62);
        dy-=.062*(1-glance);
        lag-=.49*(glance-hold(q,.43,5.27,1.08));
        lean-=.044*ribbon;
        look-=.94*glance+.34*(1-glance);
        tilt+=.08*glance-.48*(1-glance)+.05*shift;
        roll+=.104*glance-.06*ribbon;
        x=5.02+.72*ribbon;y=11.63+.67*ribbon;z=7.87-.59*ribbon;
        wrist=-.18+.25*ribbon;turn=.22+.17*ribbon;
        twist=-.164*pulse(q,6.41,7.23,8.39);
      }else{
        q=t%8.33;
        const reply=job==='listen';
        const beat=reply?hold(q,3.8,7.86,.94):hold(q,.27,3.28,.88);
        const nod=reply?pulse(q,2.31,2.62,3.09)+.53*pulse(q,3.05,3.29,3.71):
          pulse(q,6.43,6.79,7.35)+.47*pulse(q,7.43,7.68,8.09);
        const focus=(q+(reply?3.11:1.66))%8.33;
        const glance=hold(focus,.19,4.15,.84);
        attention=nod;
        dx+=.073*lead(focus,.19,4.15,.84)-.018*beat;
        dy+=.025*nod-.038*beat;
        lag-=.41*(glance-hold(focus,.38,4.34,.84));
        lift+=.177*nod;
        lean+=-.068*beat;
        tilt+=.044*beat-.137*nod+.04*beat*sin(q*5.2)+.087*glance;
        yaw=-.124*glance;
        look+=.144*beat-(reply?.92:1.12)*glance;
        roll+=(reply?-.085:.071)*glance+.05*nod;
        const accent=reply?pulse(q,4.08,4.88,5.87)+.73*pulse(q,5.92,6.37,7.38):
          .74*pulse(q,.38,1.21,1.91)+pulse(q,1.92,2.39,3.14);
        rise+=.24*accent;reach+=.36*beat;
        x+=beat*1.04+.77*accent;y+=beat*3.67+2.01*accent;
        wrist+=.285*beat+.329*accent;z-=beat+.36*accent;turn+=.213*beat;
        twist=(reply?-.314:.291)*accent;
      }
      put(i,-1,origin[0],origin[1],origin[2],lean,yaw,facing,side,k);
      put(i+1,i,1.05,neck,0,tilt,look);
      cant(i+1,roll);
      // Рукава пилота должны проходить позади вращающихся спиц.
      arm(i,1,x,y,z,wrist,turn,rise,reach,5.04,job==='helm'?-.68:0);
      arm(i,-1,farX,farY,farZ,farWrist,farTurn,farRise,farReach,farWidth,job==='helm'?-.72:0);
      if(job==='helm')cant(i+7,.76);
      if(twist)cant(i+4,twist);
      face(n,job,t,phase,side,q,attention);
      // Два младших байта — зрачки, старшие — инерция волос и бороды.
      intent[n]=byte(128+940*dx)|(byte(128+962*dy)<<8)|
        (byte(128+219*lag)<<16)|(byte(128+219*lift)<<24);
    }
    return matrix;
  }
  pose.expression=expression;pose.intent=intent;
  return pose;
};
