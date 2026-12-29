'use strict';
// Кадр в координатах исходной панорамы. Кадрирование повторяет CSS object-fit и object-position.
(()=>{
 const TAU=Math.PI*2;
 const palette={warm:[255,170,75],ice:[107,185,255],gold:[255,212,114],aqua:[70,255,201],red:[255,79,34],white:[220,244,255]};
 const sprites=new Map();
 function sprite(style,star){
   const key=style+(star?'*':'');
   if(sprites.has(key))return sprites.get(key);
   const tex=document.createElement('canvas');tex.width=tex.height=96;
   const a=tex.getContext('2d');if(!a)return;
   const color=(palette[style]||palette.warm).join(',');
   const g=a.createRadialGradient(48,48,0,48,48,48);
   for(const [r,alpha] of [[0,1],[.08,.88],[.23,.51],[.48,.21],[.75,.058],[1,0]])g.addColorStop(r,'rgba('+color+','+alpha+')');
   a.fillStyle=g;a.fillRect(0,0,96,96);
   if(star){
     a.translate(48,48);a.rotate(-.16);
     for(let i=0;i<8;i++){
       a.rotate(Math.PI/4);const l=i%2?46:21;
       const s=a.createLinearGradient(0,0,l,0);s.addColorStop(0,'#fff');s.addColorStop(1,'rgba('+color+',0)');
       a.fillStyle=s;a.beginPath();a.moveTo(0,-2.4);a.lineTo(l,0);a.lineTo(0,2.4);a.fill();
     }
     a.fillStyle='#fffbea';a.beginPath();a.arc(0,0,4,0,TAU);a.fill();
   }
   sprites.set(key,tex);return tex;
 }
 const clip=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 globalThis.academyAtmosphere=({canvas,img,scene,winter,mini,short,stage,create,times})=>{
   const c=canvas.getContext('2d',{alpha:true});if(!c||!create)return null;
   let t=times.get(canvas)||0,elapsed=0,frame=0,last=0,alive=true,active=false;
   let sx,sy,ox,oy,paint,slow=0,grid,mouseX=-1,mouseY=-1,x=-1,y=-1,wind=0;
   let fps=mini?18:short?20:30,limit=mini?470:short?880:1600;
   const dots=[];
   function light(star,u,v,r,alpha,style,ry){
     if(!(r>0&&ry>0&&alpha>.002))return;
     const tex=sprite(style,star);if(!tex)return;
     const old=c.globalAlpha,op=c.globalCompositeOperation;
     c.globalAlpha=old*Math.min(1,alpha);c.globalCompositeOperation='lighter';
     c.drawImage(tex,u-r,v-ry,r*2,ry*2);c.globalAlpha=old;c.globalCompositeOperation=op;
   }
   const glow=(x,y,r,a,k='warm',ry=r)=>light(false,x,y,r,a,k,ry);
   const glint=(x,y,r,a,k='warm')=>light(true,x,y,r,a,k,r);
   // У снежинок три дальности. Размер, снос ветром и длина следа зависят от глубины.
   function snow(count=88,speed=1){
     count=Math.ceil(count*(mini?.32:fps<20?.52:1));
     if(!dots.length){
       let seed=80771;
       const random=()=>((seed=seed*16807%2147483647)/2147483647);
       for(let j=0;j<160;j++){
         const depth=j%11===0?2:j%3===0?1:0;
         dots.push({a:random()*TAU,u:random()*1680,v:random()*730,r:(.68+random()*.81)*[.9,1.42,2.9][depth],
           velocity:(.72+random()*.53)*[42,82,152][depth],depth});
       }
     }
     c.save();c.fillStyle='#e7f5ff';c.strokeStyle='#e7f5ff';c.lineCap='round';
     const base=c.globalAlpha;
     for(let i=0;i<Math.min(dots.length,count);i++){
       const p=dots[i],q=t*speed,drift=p.velocity*(.22*q+.11*Math.sin(q*.67+p.a)+wind);
       const a=((p.u-drift)%1680+1680)%1680-40,b=(p.v+p.velocity*q)%730-25;
       c.globalAlpha=base*(.4+.12*Math.sin(p.a+q*1.5));
       if(p.depth===2)c.drawImage(sprite('white',false),a-p.r*1.6,b-p.r*1.6,p.r*3.2,p.r*3.2);
       else if(speed>.6&&p.depth){c.lineWidth=p.r;c.beginPath();c.moveTo(a,b);c.lineTo(a-1.6,b+p.r*1.75);c.stroke();}
       else {c.beginPath();c.arc(a,b,p.r,0,TAU);c.fill();}
     }
     c.restore();
   }
   function resize(){
     if(!alive||!img.naturalWidth)return;
     const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
     const size=Math.min(limit/width,(short?320:720)/height,devicePixelRatio||1);
     const W=Math.round(width*size),H=Math.round(height*size);
     const style=getComputedStyle(img),tag=[W,H,style.objectPosition,img.currentSrc].join('|');
     if(tag===grid)return;grid=tag;
     const ratio=img.naturalWidth/img.naturalHeight;
     const crop=/-t\.webp(?:\?|$)/.test(img.currentSrc);
     const fraction=crop?ratio/(['entry','office','workshop','locker'].includes(scene)?1600/667:957/390):1;
     const [ax,ay]=style.objectPosition.split(' ').map(value=>parseFloat(value)*.01);
     const drawW=Math.max(W,H*ratio),drawH=Math.max(H,W/ratio);
     sx=drawW/(1600*fraction);sy=drawH/668;
     ox=(W-drawW)*ax-drawW*(1/fraction-1);oy=(H-drawH)*ay;
     canvas.width=W;canvas.height=H;
     paint=create({scene,winter,c,glow,snow,glint,mini,short});
   }
   let due=0;
   function tick(now){
     if(!active||!alive||!canvas.isConnected||document.hidden)return;
     const step=1000/fps;
     if(now+.6<due){frame=requestAnimationFrame(tick);return;}
     due=now+step-Math.min(step*.8,Math.max(0,now-due));
     const interval=last?(now-last)/1000:0,dt=Math.min(.075,interval);
     last=now;elapsed+=dt;t+=dt;times.set(canvas,t);
     if(!paint)resize();
     if(!paint)return;
     const start=performance.now();
     const k=1-Math.exp(-dt*8);
     x=x<0||mouseX<0?mouseX:x+(mouseX-x)*k;y=y<0||mouseY<0?mouseY:y+(mouseY-y)*k;wind*=Math.exp(-dt*2);
     c.clearRect(0,0,canvas.width,canvas.height);
     c.save();c.setTransform(sx,0,0,sy,ox,oy);
     if(short)c.globalAlpha=.72*clip((4.2-elapsed)*1.4,0,1);
     try{paint(t,dt,x,y);}catch{alive=false;}
     c.restore();
     if(!alive||short&&elapsed>=4.2)return;
     const cost=performance.now()-start;
     slow=clip(slow+(cost>9||interval>Math.max(.064,1.55/fps)?2:-.25),0,30);
     if(slow>=20){
       slow=0;
       if(fps<=15){active=false;c.clearRect(0,0,canvas.width,canvas.height);return;}
       fps=15;limit=Math.min(860,limit);resize();
     }
     frame=requestAnimationFrame(tick);
   }
   function run(show){
     cancelAnimationFrame(frame);active=show;last=0;due=0;
     if(show&&alive&&(!short||elapsed<4.2)){resize();frame=requestAnimationFrame(tick);}
   }
   function move(e){
     if(!active||e.pointerType==='touch'||!sx)return;
     const b=canvas.getBoundingClientRect();
     const u=((e.clientX-b.left)*canvas.width/b.width-ox)/sx,v=((e.clientY-b.top)*canvas.height/b.height-oy)/sy;
     if(mouseX>=0)wind=clip(wind-(u-mouseX)*.001,-.24,.24);
     mouseX=u;mouseY=v;
   }
   function leave(){mouseX=mouseY=-1;}
   const ro=window.ResizeObserver&&new ResizeObserver(()=>{if(active)resize();});
   ro?.observe(canvas);img.addEventListener('load',resize);
   if(!mini&&!short){stage.addEventListener('pointermove',move,{passive:true});stage.addEventListener('pointerleave',leave);}
   return {active:run,destroy(){
     alive=false;cancelAnimationFrame(frame);ro?.disconnect();img.removeEventListener('load',resize);
     stage.removeEventListener('pointermove',move);stage.removeEventListener('pointerleave',leave);
   }};
 };
})();
