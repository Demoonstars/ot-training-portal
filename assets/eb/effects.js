'use strict';
const ebShow=(()=>{
  let cancel=()=>{};
  function celebrate(host){
    cancel();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden)return;
    const c=document.createElement('canvas');
    c.setAttribute('aria-hidden','true');
    c.className='sparks';
    host.prepend(c);
    const ctx=c.getContext('2d');
    if(!ctx){c.remove();return;}
    const light=innerWidth<760||navigator.connection?.saveData||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4;
    const ratio=light?1:Math.min(devicePixelRatio,1.5);
    const count=light?22:48;
    let last=0;
    const w=c.clientWidth,h=c.clientHeight;
    c.width=w*ratio;c.height=h*ratio;
    ctx.scale(ratio,ratio);
    const colors=['#ffc43c','#7efde2','#ff9368','#f4faff','#82baff','#ffd365'];
    const sparks=[];
    let frame, start=performance.now();
    const bursts=[[0,.18,.29],[370,.82,.34],[820,.49,.21],[1490,.27,.25],[1930,.76,.19]];
    if(light)bursts.length=3;
    function paint(now){
      if(!c.isConnected||document.hidden||now-start>(light?2600:4400)){cancel();return;}
      if(light&&now-last<32){frame=requestAnimationFrame(paint);return;}
      last=now;
      const t=now-start;
      ctx.clearRect(0,0,w,h);
      while(bursts.length&&bursts[0][0]<=t){
        const [,x,y]=bursts.shift();
        for(let i=0;i<count;i++){
          const a=Math.PI*2*i/count, speed=40+Math.random()*Math.min(230,w*.27);
          sparks.push({x:x*w,y:y*h,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-34,
            color:colors[i%colors.length],life:1.1+Math.random()*.95,born:t,angle:a});
        }
      }
      for(const p of sparks){
        const age=(t-p.born)/1000;
        if(age>p.life)continue;
        const f=1-Math.exp(-age*1.6);
        ctx.save();
        ctx.globalAlpha=Math.max(0,1-Math.pow(age/p.life,2));
        ctx.translate(p.x+p.vx*f,p.y+p.vy*f+age*age*79);
        ctx.rotate(p.angle+age*4);
        ctx.fillStyle=p.color;
        ctx.fillRect(-3,-1,age<.2?10:6,2.7);
        ctx.restore();
      }
      frame=requestAnimationFrame(paint);
    }
    cancel=()=>{cancelAnimationFrame(frame);c.remove();};
    frame=requestAnimationFrame(paint);
  }
  return {celebrate,stop:()=>cancel()};
})();
