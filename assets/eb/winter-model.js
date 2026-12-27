'use strict';
// Подсветка витрины III группы. Система координат совпадает с shift-snow-1600.webp.
// Левую часть обложки с заголовком не включаем в холст.
(()=>{
  const root=document.documentElement,view=document.getElementById('view');
  if(!view||!window.IntersectionObserver||!window.ResizeObserver||!window.Path2D)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)'),contrast=matchMedia('(forced-colors: active)'),print=matchMedia('print');
  const lite=root.classList.contains('light-device');
  const {sin,cos,PI}=Math,tau=PI*2;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{const a=clamp(x);return a*a*(3-2*a);};

  function bloom(rgb){
    const c=document.createElement('canvas');
    c.width=c.height=64;
    const g=c.getContext('2d'),fade=g.createRadialGradient(32,32,0,32,32,32);
    for(const [p,a] of [[0,1],[.09,.92],[.3,.46],[.55,.18],[1,0]])fade.addColorStop(p,'rgba('+rgb+','+a+')');
    g.fillStyle=fade;
    g.fillRect(0,0,64,64);
    return c;
  }
  function model(ctx){
    const gold=bloom('255,153,41'),white=bloom('255,243,203'),frost=bloom('153,214,255'),ruby=bloom('255,60,14');
    const prism=new Path2D('M614 194L1500 215V504L614 452Z');
    const lid=new Path2D('M606 184L724 156L1563 180L1504 211Z');
    const lamps=[[697,310,406,648],[867,304,432,847],[1035,257,410,1066],[1261,245,404,1182]];
    const flakes=Array.from({length:lite?42:204},(_,i)=>({
      seed:Math.random(),phase:Math.random()*tau,x:615+Math.random()*874,
      z:Math.random(),size:Math.random()+.52,airborne:i%3===0
    }));
    const garland=Array.from({length:55},(_,j)=>{
      const p=j/54,a=p*4.85*tau+1.85,r=53*(1-p)+3;
      return [1442+r*cos(a),414-161*p+8*sin(a),.62+.38*sin(a)];
    });
    const stars=Array.from({length:lite?32:88},(_,i)=>{
      const a=i*2.399963,reach=Math.sqrt(1-(1-2*(i+.5)/(lite?32:88))**2)*(.73+.34*Math.random());
      return [reach*cos(a),reach*sin(a),Math.random()];
    });
    function glow(sprite,x,y,r,p,h=r){
      if(p<.005)return;
      ctx.globalAlpha=clamp(p);ctx.drawImage(sprite,x-r,y-h,r*2,h*2);
    }
    function glint(x,y,r,p){
      glow(gold,x,y,r*1.6,p*.7);
      glow(white,x,y,r*.54,p);
      glow(white,x,y,r*1.31,p,1.8);
      glow(white,x,y,1.6,p,r);
    }
    function wake(t){
      // Отражения проходят по полированной грани стекла и нижнему латунному канту.
      const u=ease((t-.05)/2.42),power=sin(PI*u);
      glow(gold,606+896*u,466+49*u,189,power,5);
      glint(607+895*u,187+24*u,15,power);
      for(let j=0;j<lamps.length;j++){
        const [x,y,ground,mirror]=lamps[j],a=t-.1-j*.31;
        if(a<=0)continue;
        const turn=ease(a*5),peak=Math.exp(-2.2*(a-.2)**2);
        const level=turn*(.52+.44*peak+.04*cos(4*a));
        glow(gold,x,y,81,level*.73);
        glow(white,x,y,22,level,9);
        if(!lite)glint(x,y,31,peak*turn*.92);
        glow(gold,x-10,ground,80,level*.73,25);
        glow(gold,mirror,589,73,level*.61,102);
        glow(gold,mirror,532+(mirror-850)*.05,74,level,6);
      }
      for(let j=0;j<5;j++){
        const s=ease((t-1.23-j*.09)/.18);
        glow(gold,1296+j*18,369+j,21,.78*s,31);
      }
      glow(gold,1338,421,118,.51*ease((t-1.42)*2),28);
    }
    function tree(t){
      const front=(t-1.58)*31;
      if(front<=0)return;
      for(let j=0;j<garland.length;j++){
        const d=front-j;
        if(d<=0)break;
        const [x,y,depth]=garland[j],sparkle=Math.exp(-.033*d*d);
        const level=depth*ease(d/3)*(.64+.55*sparkle+.21*sin(4*t+j*1.35));
        glow(j%7===1?ruby:j%5===3?frost:gold,x,y,14+sparkle*9,level);
        glow(white,x,y,4.6,level*1.65);
      }
      const top=ease((t-3.18)/.34),crest=Math.exp(-6*(t-3.57)**2)*top;
      glow(gold,1441,417,70,ease(t-2)*.49,26);
      glow(gold,1442,246,79,.73*crest);
      glint(1442,246,15*top+29*crest,top);
      if(!lite){
        glow(gold,1512,333,21,.34*top,97);
        glow(white,1499,212,37,.56*crest,2);
        glint(1502,211,14,.89*crest);
      }
    }
    function flurry(t){
      const breeze=ease(t*.48)*(1-ease((t-2.38)/1.8));
      ctx.save();ctx.clip(prism);
      ctx.fillStyle='#fffbec';
      for(const f of flakes){
        // На переднем плане снежные хлопья быстрее и крупнее. Вихрь поднимается с пола витрины.
        const depth=.28+.72*f.z,turn=t*(2.5+f.z)+f.phase;
        const x=f.x+sin(turn)*breeze*91*depth;
        const floor=433+(x-615)*.056+12*f.z;
        let y;
        if(f.airborne)y=floor-(f.seed*212+t*(16+f.size*22))%212;
        else{
          const gust=ease((t-.31-(f.x-615)*.0011)*1.6)*(1-ease((t-2.25-f.seed*.59)/1.8));
          if(gust<.03)continue;
          y=floor-gust*(29+141*f.seed+24*cos(turn));
        }
        const alpha=depth*clamp((floor-y)/10)*clamp((y-217)/14);
        if(alpha<.03)continue;
        const r=f.size*(.77+1.48*f.z);
        if(f.z>.82)glow(frost,x,y,2.8*r,alpha*.75);
        ctx.globalAlpha=alpha*.86;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
      }
      ctx.restore();
    }
    function fireworks(time,x,y,radius,light){
      if(time<=0||time>2.65)return;
      const t=time-.48;
      if(t<0){
        const lift=y+(131-y)*(t/.48)**2;
        glow(gold,x,lift+5,1.3,1,13);glow(white,x,lift,5,1);
        return;
      }
      const decay=ease(1-t/2.2),burst=decay*ease(t/.22);
      const width=radius*(1-Math.exp(-2.66*t)),sy=y+12*t*t;
      glow(light,x,sy,radius*1.35,burst*.29);
      glow(white,x,y,22,(1-ease(t/.31))*.72);
      ctx.strokeStyle=light===gold?'#ffcd70':'#b9eeff';
      for(const [vx,vy,key] of stars){
        const dx=vx*width,dy=vy*width,xx=x+dx+2*t,yy=sy+dy;
        const alpha=clamp(1.05+key*.4-t*.78)*clamp((132-yy)/12);
        if(alpha<.03)continue;
        if(!lite){
          const tail=.5*Math.exp(-t*1.52);
          ctx.globalAlpha=alpha*.72;ctx.lineWidth=1.1;
          ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx-dx*tail*.5,yy-dy*tail*.5-2.6*t,xx-dx*tail,yy-dy*tail-4.1*t);ctx.stroke();
        }
        glow(light,xx,yy,4.2,alpha);
        glow(white,xx,yy,2.2,alpha*(.82+.18*cos(t*16+key*8)));
      }
      // Опрокинутое отражение на горизонтальной крышке, слабый блик на столешнице.
      if(lite)return;
      ctx.save();ctx.clip(lid);
      const mirror=175+(x-944)*.036;
      glow(light,x,mirror,88,burst*.6,19);
      for(let j=0;j<stars.length;j+=4){
        const [vx,vy]=stars[j];
        glow(light,x+vx*width,mirror-vy*width*.24,4,burst*.63,1.8);
      }
      ctx.restore();
      glow(light,x,189+(x-606)*.023,56,burst*.86,3);
      glow(light,x-36,598,90,burst*.3,57);
    }
    return t=>{
      ctx.clearRect(560,0,1040,667);
      wake(t);flurry(t);tree(t);
      fireworks(t-3.08,1115,81,53,gold);
      if(!lite){
        fireworks(t-3.75,956,72,37,frost);
        fireworks(t-4.09,1261,73,53,gold);
      }
    };
  }
  let scene,autoShown=false,hidden=false;
  function auto(){
    if(autoShown||lite)return false;
    try{return localStorage.getItem('ot-training:winter:train')!=='0'&&localStorage.getItem('ot-training:winter:motion')!=='0';}
    catch{return true;}
  }
  function mount(art){
    const hero=art.closest('.hero3'),lamp=hero.querySelector('.light3');
    const button=document.createElement('button');
    button.type='button';button.className='winter-show3';button.setAttribute('aria-label','Оживить макет');
    button.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
      '<path d="M10 5C9 11 8 12 2 13c6 1 7 2 8 8 1-6 2-7 8-8-6-1-7-2-8-8ZM18 2v6m-3-3h6m-1 12v4m-2-2h4"/>'+
      '<path d="M6 6H18V18H6Z" fill="currentColor"/></svg><span>Оживить макет</span>';
    hero.append(button);hero.classList.add('winter-model3');
    let canvas,paint,raf=0,timer=0,last=0,elapsed=0,slow=lite,busy=0,on=art.classList.contains('lit3');
    const duration=lite?5.8:6.62;
    function fit(){
      if(!canvas)return;
      const width=Math.min(lite?410:1120,Math.round(art.clientWidth*.65*Math.min(devicePixelRatio||1,lite?1:1.55)));
      const height=Math.round(width*667/1040);
      if(!width||canvas.width===width&&canvas.height===height)return;
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      ctx.setTransform(width/1040,0,0,canvas.height/667,-560*width/1040,0);
      paint(elapsed);
    }
    const resize=new ResizeObserver(fit);
    function pause(){
      clearTimeout(timer);cancelAnimationFrame(raf);
      timer=raf=last=0;
    }
    function allowed(){
      return art.isConnected&&on&&art.classList.contains('on3')&&!hidden&&!document.hidden&&!root.classList.contains('line-viewing');
    }
    function stop(){
      pause();resize.disconnect();
      if(!canvas)return;
      canvas.remove();canvas=paint=null;
      button.lastElementChild.textContent='Оживить макет';
      button.setAttribute('aria-label','Оживить макет');
      button.classList.remove('playing3');
    }
    function tick(now){
      raf=0;
      if(!canvas||!allowed()){pause();return;}
      const gap=last?now-last:0;
      busy=Math.max(0,busy+(gap>80?1:-.35));
      if(busy>=3)slow=true;
      last=now;elapsed+=Math.min(.1,gap/1000)*(lite?1.12:1);
      if(elapsed>=duration){stop();return;}
      canvas.style.opacity=String(ease(elapsed/.18)*ease((duration-elapsed)/.87));
      paint(elapsed);
      timer=setTimeout(()=>{timer=0;run();},slow?58:25);
    }
    function run(){
      if(!canvas||!allowed()){pause();return;}
      if(!raf&&!timer)raf=requestAnimationFrame(tick);
    }
    function start(){
      if(canvas||!on)return;
      autoShown=true;
      canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d');
      if(!ctx){canvas=null;button.remove();hero.classList.remove('winter-model3');return;}
      canvas.className='winter-glass3';
      paint=model(ctx);elapsed=last=0;
      button.lastElementChild.textContent='Остановить';
      button.setAttribute('aria-label','Остановить анимацию макета');
      button.classList.add('playing3');
      fit();art.append(canvas);resize.observe(art);run();
    }
    function sync(){
      const previous=on;
      on=art.classList.contains('lit3');
      if(!on){stop();return;}
      if(!previous||auto()&&allowed()&&document.readyState==='complete')start();
      else run();
    }
    button.addEventListener('click',()=>{
      if(canvas)stop();
      else if(!on)lamp.click();
      else start();
    });
    const observer=new MutationObserver(sync);
    observer.observe(art,{attributes:true,attributeFilter:['class']});
    sync();
    return {art,sync,stop,pause,dispose(){
      observer.disconnect();stop();hero.classList.remove('winter-model3');button.remove();
    }};
  }

  function refresh(){
    const art=root.classList.contains('winter')&&!root.classList.contains('save-data')&&!still.matches&&!contrast.matches&&!print.matches
      ?view.querySelector('.hero3 .art3'):null;
    if(scene?.art===art){scene.sync();return;}
    scene?.dispose();scene=art?mount(art):null;
  }
  new MutationObserver(refresh).observe(view,{childList:true});
  new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['class']});
  for(const query of [still,contrast,print])query.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',()=>scene?.sync());
  addEventListener('load',refresh);
  addEventListener('pagehide',()=>{hidden=true;scene?.pause();});
  addEventListener('pageshow',()=>{hidden=false;refresh();});
  document.addEventListener('click',event=>{
    if(event.composedPath().some(node=>node.classList?.contains('line-toggle')&&node.title==='Запустить поезд'))scene?.stop();
  });
  refresh();
})();
