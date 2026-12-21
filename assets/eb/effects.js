'use strict';
const ebShow=(()=>{
  let cancel=()=>{};
  const {min,max,sqrt,sin,cos,exp,PI,random}=Math;
  const clamp=x=>min(1,max(0,x));
  const palette=['#ffb147','#ffdb84','#93e9ff','#fd668f','#39f9d6','#b391ff','#fff3cf'];

  // Маленькие текстуры для раскалённого центра, ореола, дыма и искры.
  function texture(size,paint){
    const c=document.createElement('canvas');
    c.width=c.height=size;
    const g=c.getContext('2d');
    if(!g)return null;
    g.translate(size/2,size/2);
    paint(g,size/2);
    return c;
  }
  function sprites(){
    const lights=palette.map(color=>texture(64,(g,r)=>{
      const bloom=g.createRadialGradient(0,0,0,0,0,r);
      bloom.addColorStop(0,'#ffffff');
      bloom.addColorStop(.065,'#fff9e7');
      bloom.addColorStop(.14,color+'ef');
      bloom.addColorStop(.25,color+'89');
      bloom.addColorStop(.51,color+'31');
      bloom.addColorStop(1,color+'00');
      g.fillStyle=bloom;g.fillRect(-r,-r,r*2,r*2);
    }));
    const smoke=texture(144,(g,r)=>{
      for(let j=0;j<68;j++){
        const a=random()*2*PI,s=sqrt(random())*r*.68;
        const x=cos(a)*s,y=sin(a)*s*.76,b=r*(.09+random()*.29);
        const puff=g.createRadialGradient(x,y,0,x,y,b);
        puff.addColorStop(0,'#a6bdde55');puff.addColorStop(1,'#63779a00');
        g.fillStyle=puff;g.fillRect(x-b,y-b,2*b,2*b);
      }
    });
    return {lights,smoke};
  }

  // Направления равномерно распределены по сфере. Разные длины горения
  // оставляют асимметричное облако углей, а не плоскую окружность.
  function shell(time,x,y,size,kind,outer,inner,n,lean){
    const stars=[],offset=random()*2*PI;
    const willow=kind==='willow',small=kind==='peony';
    for(let i=0;i<n;i++){
      const z=1-(2*i+1)/n;
      const a=i*2.399963+offset+(random()-.5)*.11;
      const core=i%5===1&&!willow;
      const speed=(.8+.26*random())*(core? .52:1)*sqrt(1-z*z);
      const depth=.92+z*.15;
      const life=(willow?2.16:small?1.02:1.52)*(.63+.39*random())*(core? .78:1);
      const color=core?inner:(willow&&i%7===0?6:outer);
      stars.push({
        dx:cos(a)*speed*depth,dy:sin(a)*speed*depth,
        z,seed:random()*2*PI,life,color,
        brightness:.62+random()*.37,
        drift:random()*.16-.08,fall:(willow? .26:.17)+random()*.08,
        trail:willow? .77+random()*.23:small? .09+random()*.13:.33+random()*.27,
        glitter:willow||i%3===0,core
      });
    }
    return {time,x,y,size,small,willow,outer,inner,stars,lean,duration:willow?2.28:small?1.16:1.69};
  }

  function celebrate(host){
    cancel();
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    if(!host||reduce.matches||document.hidden)return;
    const button=host.querySelector('.replay');
    const c=document.createElement('canvas');
    c.setAttribute('aria-hidden','true');
    c.className='sparks';
    host.prepend(c);
    const g=c.getContext('2d');
    if(!g){c.remove();return;}
    const light=!!navigator.connection?.saveData||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4;
    const compact=innerWidth<760;
    const ratio=min(devicePixelRatio||1,light?1.25:2);
    const {lights,smoke}=sprites();
    if(!smoke||lights.some(v=>!v)){c.remove();return;}
    let w,h,radius;
    function resize(){
      w=c.clientWidth;h=c.clientHeight;
      c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
      g.scale(ratio,ratio);
      g.globalCompositeOperation='lighter';
      g.lineCap='round';
      radius=min(w*.193,h*.432);
    }
    resize();
    const n=light?54:compact?78:118;
    const shells=[
      shell(.61,.195,.44,1,'mum',1,2,n,-.088),
      shell(1.02,.803,.486,.93,'mum',2,3,n,.075),
      shell(1.64,.315,.292,.59,'peony',3,1,n>>1,.04),
      shell(1.92,.687,.297,.56,'peony',4,5,n>>1,-.03),
      shell(2.42,.176,.37,.87,'willow',0,1,n,-.082),
      shell(2.73,.814,.393,1.03,'willow',1,6,n,.071)
    ];
    function glow(x,y,r,idx,alpha){
      if(alpha<.012)return;
      g.globalAlpha=clamp(alpha);
      g.drawImage(lights[idx],x-r,y-r,2*r,2*r);
    }
    function rocket(s,t){
      const dur=s.small? .48:.61;
      if(t< -dur||t>.46)return;
      const k=min(1,1+t/dur),cx=s.x*w,cy=s.y*h;
      const tail=clamp(1-t/.45);
      // В начале подъёма скорость больше, у верхней точки ракета замедляется.
      const ax=s.lean*min(490,w);
      const x=cx-ax*(1-k),y=cy+(h-cy)*1.13*(1-k)**1.68;
      const length=light?13:24;
      for(let j=0;j<length;j++){
        const u=(j+.5)/length,f=k-u*.39;
        if(f<0)break;
        const a=cx-ax*(1-f)+sin(18*u+t*4)*u*3;
        const b=cy+(h-cy)*1.13*(1-f)**1.68+max(0,t)*47;
        glow(a,b,(1-u*.73)*4.6,0,(1-u)*tail*(.73+.26*sin(j*12.01+t*22)));
        if(j%2&&u<.79){
          g.fillStyle='#ffcb70';g.globalAlpha=(1-u)*tail*.66;
          g.fillRect(a+u*5*cos(j*61),b+u*4,1.05,1.05);
        }
      }
      if(t<0){
        glow(x,y,13,0,1);glow(x,y,3.8,6,1);
      }
    }

    function burst(s,t){
      if(t<0||t>s.duration)return;
      const cx=w*s.x,cy=h*s.y,R=s.size*radius;
      const fade=clamp((s.duration-t)*1.5);
      const flash=exp(-t*8);
      const cloudR=R*(.38+.55*t);
      if(!light){
        g.globalAlpha=(.24*flash+.16)*fade;
        g.drawImage(smoke,cx-cloudR+t*13,cy-cloudR-t*3,cloudR*2,cloudR*2);
      }
      glow(cx,cy,R*(1.07+t),s.outer,(.52*flash+.19)*fade);
      glow(cx,cy,R*.58,6,flash);
      // Сопротивление замедляет разлёт звёзд. Под действием тяжести
      // траектории опускаются, ветер сносит лёгкие частицы вправо.
      const speed=s.small?3.7:s.willow?2.36:2.86;
      const travel=1-exp(-speed*t);
      const drift=R*.087*t*t;
      for(const p of s.stars){
        if(t>p.life)continue;
        const age=t/p.life;
        const hot=clamp((1-age)*3.2);
        const scale=R*(1+p.z*.09*travel);
        const vx=p.dx*scale,vy=p.dy*scale;
        const gravity=R*p.fall,wind=R*p.drift;
        const x=cx+vx*travel+drift+wind*t;
        const y=cy+vy*travel+gravity*t*t;
        const sparkle=.5+.5*sin(p.seed+t*23);
        const brightness=p.brightness*hot*(.8+.2*sparkle)*(.66+.34*clamp(t*3));
        const tail=min(t,p.trail*(1-.38*age));
        const count=light?3:p.glitter?7:4;
        const start=max(.015,t-tail);
        const end=max(start,t);
        // Ломаная повторяет полёт светящейся частицы, шлейф остывает от головы к концу.
        let px=x,py=y;
        const base=(s.small? .76:1)*(.78+.18*p.z);
        g.strokeStyle=palette[p.color];
        for(let j=1;j<=count;j++){
          const u=j/count,b=end-(end-start)*u;
          const extent=1-exp(-b*speed);
          const tx=cx+vx*extent+R*.087*b*b+wind*b,ty=cy+vy*extent+gravity*b*b;
          const strength=brightness*(1.14-u)*(1-.47*age);
          if(strength>.03){
            g.globalAlpha=clamp(strength*(p.glitter? .67:.57));
            g.lineWidth=base*(1.46-u*.76);
            g.beginPath();g.moveTo(px,py);g.lineTo(tx,ty);g.stroke();
            // Отдельные искры отделяются от золотого следа и проседают.
            if(p.glitter&&age>.08){
              const v=sin(p.seed*27+j*7.71);
              const sx=tx+v*u*3.3,sy=ty+(t-b)*u*9;
              const fire=.55+.45*sin(t*16+j*1.63+p.seed);
              g.globalAlpha=clamp(strength*(.65+fire));
              g.fillStyle=j%3===0?'#fff5b5':'#ffb645';
              g.fillRect(sx,sy,1+fire*.44,1+fire*.44);
              if(fire>.83&&!light)glow(sx,sy,3.8,1,strength*.84);
            }
          }
          px=tx;py=ty;
        }
        // Головка ярче следа. При угасании остаются редкие вспыхивающие угольки.
        const twinkle=p.glitter&&age>.48? .39+.61*sparkle:1;
        const alpha=brightness*twinkle;
        const size=(s.small?4.7:6.4)*(.95+.22*p.z)*(.82+.23*sparkle)*min(1,R/75+.14);
        glow(x,y,size,p.color,alpha);
        if(!light&&p.glitter&&sparkle>.78)glow(x,y,size*1.9,1,alpha*.45);
        if(!light&&p.glitter&&p.z>.39&&age>.49&&age<.91){
          // Три малые искры вспыхивают у конца части длинных следов.
          const phase=(age-.49)/.42;
          for(let j=0;j<3;j++){
            const angle=p.seed+j*2.0944;
            const r=R*.138*phase;
            glow(x+r*cos(angle),y+r*sin(angle)+phase*phase*4,3.8,1,sin(phase*PI)*.88);
          }
        }
        g.globalAlpha=clamp(alpha*1.26);
        g.fillStyle=age<.52?'#fff8df':palette[p.color];
        g.fillRect(x-.65,y-.65,1.3,1.3);
      }
    }

    let frame=0,last=0;
    const start=performance.now();
    function paint(now){
      const seconds=(now-start)/1000;
      if(!c.isConnected||seconds>4.99){cancel();return;}
      if(now-last>=(light?32:16)){
        last=now;
        g.clearRect(0,0,w,h);
        for(const s of shells){
          const elapsed=seconds-s.time;
          rocket(s,elapsed);
          burst(s,elapsed);
        }
      }
      frame=requestAnimationFrame(paint);
    }
    const hide=event=>{if(document.hidden||event.type==='pagehide')cancel();};
    const disable=()=>{if(reduce.matches)cancel();};
    function control(active){
      if(!button)return;
      const label=active?'Остановить салют':'Повторить салют';
      button.setAttribute('aria-label',label);
      button.title=label;
      button.classList.toggle('playing',active);
    }
    const observer=window.IntersectionObserver&&new IntersectionObserver(entries=>{
      if(!entries[entries.length-1].isIntersecting&&c.isConnected)cancel();
    });
    observer?.observe(c);
    window.addEventListener('resize',resize);
    window.addEventListener('pagehide',hide);
    document.addEventListener('visibilitychange',hide);
    reduce.addEventListener('change',disable);
    control(true);
    cancel=()=>{
      window.removeEventListener('resize',resize);
      window.removeEventListener('pagehide',hide);
      document.removeEventListener('visibilitychange',hide);
      reduce.removeEventListener('change',disable);
      observer?.disconnect();
      cancelAnimationFrame(frame);
      c.remove();
      control(false);
      cancel=()=>{};
    };
    frame=requestAnimationFrame(paint);
  }
  function result(host,fresh){
    const button=host.querySelector('.replay');
    const medal=host.querySelector('.medallion');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0;
    function center(){
      cancelAnimationFrame(frame);
      medal.classList.remove('moving');
      medal.removeAttribute('style');
    }
    function tilt(e){
      if(reduce.matches)return;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const rect=button.getBoundingClientRect();
        if(!rect.width)return;
        const x=clamp((e.clientX-rect.left)/rect.width);
        const y=clamp((e.clientY-rect.top)/rect.height);
        medal.classList.add('moving');
        medal.style.setProperty('--x',x*100+'%');
        medal.style.setProperty('--y',y*100+'%');
        medal.style.setProperty('--rx',(.5-y)*32+'deg');
        medal.style.setProperty('--ry',(x-.5)*36+'deg');
      });
    }
    button.onpointerdown=button.onpointermove=tilt;
    button.onpointerleave=button.onpointercancel=center;
    button.onclick=()=>button.classList.contains('playing')?cancel():celebrate(host);
    if(fresh)celebrate(host);
  }
  return {result,celebrate,stop:()=>cancel()};
})();
