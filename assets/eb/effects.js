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
    const count=light?18:32;
    let last=0;
    let w,h;
    function resize(){
      w=c.clientWidth;h=c.clientHeight;
      c.width=w*ratio;c.height=h*ratio;
      ctx.scale(ratio,ratio);
      ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
    }
    resize();
    const colors=['#ffe2a1','#9dfff0','#ffbe65','#f4faff','#8cd5ff','#ffdb71'];
    const glow=ctx.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,'#fffae7');glow.addColorStop(.24,'#ffba4cab');glow.addColorStop(1,'#ff8c1a00');
    function lightAt(x,y,size){
      ctx.save();ctx.translate(x,y);ctx.scale(size,size);
      ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const sparks=[];
    let frame, start=performance.now();
    const bursts=[[196,.205,.44],[346,.79,.38]];
    function paint(now){
      if(!c.isConnected||document.hidden||reduce.matches||now-start>1450){cancel();return;}
      if(light&&now-last<32){frame=requestAnimationFrame(paint);return;}
      last=now;
      const t=now-start;
      ctx.clearRect(0,0,w,h);
      for(const [when,x,y] of bursts){
        const f=1-(when-t)/196;
        if(f<0||f>1)continue;
        ctx.globalAlpha=.9;ctx.strokeStyle='#ffcb59';ctx.lineWidth=1.5;
        const arc=k=>[x*w+(x-.5)*53*(1-k),y*h+(1-k)**1.5*h*.6];
        ctx.beginPath();ctx.moveTo(...arc(Math.max(0,f-.18)));ctx.lineTo(...arc(f));ctx.stroke();
        lightAt(...arc(f),9);
      }
      while(bursts.length&&bursts[0][0]<=t){
        const [born,x,y]=bursts.shift();
        for(let i=0;i<count;i++){
          const a=Math.PI*2*i/count+Math.random()*.09;
          const speed=(i%2? .54:1)*(.78+Math.random()*.42)*Math.min(122,w*.25);
          sparks.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed*.83,
            color:colors[i%colors.length],life:.68+Math.random()*.4,born});
        }
      }
      for(const p of sparks){
        const age=(t-p.born)/1000;
        if(age>p.life)continue;
        const trail=Math.max(0,age-.095),a=1-Math.exp(-age*3.2),b=1-Math.exp(-trail*3.2);
        const x=p.x*w+p.vx*a,y=p.y*h+p.vy*a+age*age*48;
        ctx.globalAlpha=Math.max(0,1-(age/p.life)**1.6);
        ctx.strokeStyle=p.color;ctx.lineWidth=1.35;
        ctx.beginPath();ctx.moveTo(p.x*w+p.vx*b,p.y*h+p.vy*b+trail*trail*48);ctx.lineTo(x,y);ctx.stroke();
        if(!light)lightAt(x,y,4.6);
        ctx.fillStyle='#fff4c9';ctx.fillRect(x-1,y-1,2,2);
      }
      frame=requestAnimationFrame(paint);
    }
    window.addEventListener('resize',resize);
    cancel=()=>{
      window.removeEventListener('resize',resize);
      cancelAnimationFrame(frame);
      c.remove();
      cancel=()=>{};
    };
    frame=requestAnimationFrame(paint);
  }
  return {celebrate,stop:()=>cancel()};
})();
