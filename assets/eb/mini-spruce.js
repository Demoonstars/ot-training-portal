'use strict';
// Оси Y вверх, Z к зрителю. Вся геометрия, включая хвою и провод, собирается
// в рабочем потоке только при открытии новогодней миниатюры.
globalThis.ebMiniSpruce=({fine,part,tri,box,ball,rod,pipe,torus,glow})=>{
  const {sin,cos,min,max,hypot,PI}=Math,tau=PI*2,up=[0,1,0];
  const polar=(r,a,y)=>[sin(a)*r,y,cos(a)*r];
  const add=([x,y,z],[a,b,c],f=1)=>[x+a*f,y+b*f,z+c*f];
  const norm=([x,y,z])=>{const d=hypot(x,y,z)||1;return [x/d,y/d,z/d];};
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)>>>8)/16777216;
  const rnd=seed(59382),spark=seed(771),orn=seed(4258);
  const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
  const spin=(m,y,h,r,top=r)=>rod(m,[0,y,0],[0,y+h,0],r,top,fine?84:36);
  // Срез ореха, две точёные кромки, снежная поляна.
  spin('wood',0,20,292,300);spin('gold',18,4,300.6);
  spin('wine',22,15,300.6,296);spin('brass',36,4,296,300);
  spin('snow',40,8,300,292);spin('wood',46,819,28,2.4);
  if(fine){
    torus('copper',[0,11,0],up,297,1.8,96,6);
    for(let i=0;i<96;i++){
      const a=i/96*tau;
      ball('gold',polar(299,a,28),i%4?1.7:3.47,6,3);
    }
  }
  for(let i=0;i<19;i++){
    const a=i*2.4;
    ball('snow',polar(152+87*rnd(),a,44),[37+35*rnd(),6+9*rnd(),44],fine?9:6,4,[0,a,0]);
  }
  const shade=['firDeep','firMid','firMid','firTip','firSilver'];
  // Побег несёт спираль отдельных заострённых игл. К концу побега они
  // прижимаются к стеблю, наружная кромка светлее затенённого основания.
  function shoot(a,b,thick,density,ice){
    const d=add(b,a,-1),len=hypot(...d),v=norm(d);
    const i=norm(cross(v,[0,1,.005])),j=cross(i,v);
    const count=Math.floor(len*density);
    if(fine){
      const base=add(a,i,thick*.103),edge=add(a,i,-thick*.103);
      tri('firDeep',base,edge,b);
      tri('firDeep',add(a,j,thick*.145),add(a,j,-thick*.104),b);
    }
    for(let k=0;k<count;k++){
      const t=(k+rnd())/count,along=add(a,d,t);
      const phi=k*2.399963+.6*rnd();
      const around=add([i[0]*cos(phi),i[1]*cos(phi),i[2]*cos(phi)],j,sin(phi));
      const axis=norm(add(around,v,.51+.6*rnd()+1.47*t*t));
      const tip=add(along,axis,thick*(.68+.54*rnd())*(1-.23*t*t));
      const side=norm(add(cross(axis,v),around,.86*(rnd()-.5)));
      const w=(fine?1.09:2.41)*(.65+.69*rnd())*(1.32-.44*t);
      const light=rnd()*.69+.17*axis[1]+.21*t;
      const material=ice&&axis[1]>.22&&rnd()<.59?'firIce':shade[min(4,max(0,Math.floor(light*5)))];
      const n=norm(add(around,up,.34));
      tri(material,add(along,side,w),add(along,side,-w),tip,
        norm(add(n,side,.75)),norm(add(n,side,-.75)),norm(add(n,v,.82)));
    }
  }
  // Неровная снежная шапка ложится вдоль верхней части веточки.
  function drift(a,b,width){
    const dir=add(b,a,-1),side=norm(cross(dir,up));
    const steps=fine?6:3;
    let last;
    for(let q=0;q<=steps;q++){
      const u=q/steps,k=sin(u*PI)**.54,w=width*(.63+rnd()*.47)*k;
      const p=add(add(a,dir,u),up,8+2.6*rnd());
      if(fine&&k>.6&&q%2===0){
        const edge=add(p,side,(q===2?-.4:.35)*w);
        ball('snow',edge,[w*.88,w*.53,w*.78],7,4);
      }
      const row=[-1,-.61,0,.68,1].map(s=>[add(add(p,side,s*w),up,(1-s*s)*(.72*w+2)*k-5),norm(add(up,side,s*1.6))]);
      if(q)for(let f=1;f<row.length;f++){
        const [l,h]=last[f-1],[r,v]=last[f],[m,n]=row[f],[o,g]=row[f-1];
        tri('snow',l,r,m,h,v,n);tri('snow',l,m,o,h,n,g);
      }
      last=row;
    }
  }
  const spread=y=>max(0,(879-y)*.386+16);
  part('canopy');
  for(let tier=0;tier<12;tier++){
    const level=224+55*tier;
    const count=(fine?12:10)-Math.floor(tier*(fine?.63:.54));
    for(let arm=0;arm<count;arm++){
      const alpha=arm*tau/count+tier*2.4+.12*rnd();
      const r=spread(level)*(.86+.19*rnd());
      const drop=9+min(47,r*.176)*(.48+rnd()*1.04);
      const point=u=>polar(u*r,alpha+.095*sin(4*u+arm),
        level-drop*u+min(51,r*.18)*u**4+8*sin(u*6+tier));
      const knots=steps(4,point);
      pipe('wood',fine?knots:[knots[0],knots[2],knots[4]],fine?2.36:2.86,4);
      const n=fine?Math.floor(6+r/12.8):Math.floor(2.1+r/23);
      for(let f=0;f<n;f++){
        const u=(f+.57)/n,p=point(u),side=f%2?1:-1;
        const angle=alpha+side*(.91+.26*rnd()-.4*u);
        const length=(1.03-u*.6)*min(93,r*.43)*(1+.4*rnd());
        const tip=add(p,polar(length,angle,(rnd()-.42)*32+u*12));
        const ice=rnd()<.32&&u>.31;
        shoot(p,tip,(fine?18:24)*(1-.16*u),fine?.87:.42,ice);
        if(ice&&(fine?f%3!==1:f%4===0))drift(p,tip,(fine?13:15)*(1.43-u*.6));
        if(fine&&u>.39&&f%2===1){
          const branch=add(p,add(tip,p,-1),.54);
          shoot(branch,add(branch,polar(length*.45,angle-side*.84,24)),12,.63,false);
        }
      }
      shoot(point(.62),point(1.09),fine?18:25,fine?1.12:.42,true);
      if(arm%3===0)drift(point(.69),point(1.04),17);
    }
  }
  shoot([0,806,0],[0,900,0],26,1.61,true);
  for(let i=0;i<15;i++){
    const y=764+i*7.77,a=2.4*i;
    shoot([0,y,0],polar(42-i*1.7,a,y+45),fine?16:21,fine?.95:.53,i%3===0);
  }
  part('body');
  // По двойной витой нити идёт тёплая волна огней. Крепление на верхней
  // ветке, мягкий провис между опорами и миниатюрные латунные патроны.
  let previous;
  const count=fine?315:136;
  for(let i=0;i<=count;i++){
    const u=i/count,a=tau*6.28*u+.17;
    const y=206+617*u+15*cos(3*a)+3.6*sin(5*a);
    const p=polar(spread(y)+13+6*sin(6.7*a),a,y);
    if(i)rod('firDeep',previous,p,1.46,1.46,4);
    if(fine&&i)rod('copper',add(previous,up,1.47),add(p,up,1.47),.46,.46,3);
    previous=p;
    if(i%2)continue;
    const q=add(p,polar(3.47,a,-6.8)),bulb=i%10===0?'ice':i%14===0?'red':'gold';
    rod('brass',p,q,1.65,2.4,5);
    const at=add(q,polar(1.7,a,-2.83));
    ball(bulb==='red'?'led':bulb==='ice'?'pearl':'lamp',at,[3.79,4.76,3.8],fine?7:4,fine?4:2);
    glow(at,30+spark()*22,bulb,.4+spark()*tau);
  }
  // Набор выдувных шаров. Рисунок золотой росписи следует за сферой.
  function ornament(p,r,mat,id){
    const attach=add(p,up,1.76*r),a=Math.atan2(p[0],p[2]);
    const branch=add(attach,polar(-r*1.13,a,2.4));
    const stem=add(branch,polar(-r*2.52,a,7));
    rod('wood',stem,branch,3.8,1.8,4);
    shoot(stem,branch,18,fine?1.04:.46,id%3===0);
    shoot(branch,add(attach,polar(5,a+.5,11)),14,fine?1.32:.47,true);
    rod('gold',add(attach,up,4),add(p,up,r+6),.82,.82,5);
    part('bauble'+id,attach);
    ball(mat,p,r,fine?22:9,fine?14:6);
    rod('gold',add(p,up,r*.94),add(p,up,r+5),r*.24,r*.18,fine?12:6);
    if(fine){
      torus('gold',add(p,up,r+6),[sin(a),0,cos(a)],3.16,.65,9,4);
      for(const sign of [-1,1]){
        const v=add(p,up,r*sign*.61);
        torus('brass',v,up,r*.79,.58,30,4);
      }
    }
    part('body');
  }
  const baubles=['ruby','champagne','peacock','ruby','porcelain','champagne','peacock'];
  let id=0;
  for(let k=0;k<6;k++){
    const n=8-k;
    for(let i=0;i<n;i++){
      const a=tau*i/n+k*1.668-.26;
      const y=206+100*k+21*sin(a*3+1.6);
      ornament(polar(spread(y)+17,a,y),21+orn()*9-k*.87,baubles[(k*2+i)%baubles.length],id++);
    }
  }
  // Звезда с объёмными лучами из двух тонов латуни и гранёной серединой.
  const star=[0,945,0];
  rod('gold',[0,869,0],star,7,3,10);
  const tip=(j,z)=>{
    const a=PI*j/8,r=j%2?25:j%4?50:72;
    return [sin(a)*r,945+cos(a)*r,z];
  };
  for(let j=0;j<16;j++){
    const a=tip(j,0),b=tip(j+1,0);
    for(const s of [-1,1]){
      const m=add(star, [a[0]+b[0],a[1]+b[1]-1890,0],.18);
      const q=add(m,up,0);q[2]=16*s;
      const hub=add(star,[0,0,24*s]);
      tri(j%2?'gold':'brass',a,b,q);tri('gold',q,b,hub);tri('brass',a,q,hub);
    }
    rod('lamp',a,b,1.18,1.18,4);
    if(j%2===0)glow(a,28,'gold',j+.89);
  }
  for(const s of [-1,1]){
    const center=[0,945,24*s];
    rod('bronze',[0,945,15*s],center,21,19,16);
    torus('gold',center,[0,0,1],18.8,1.98,24,5);
    ball('peacock',center,[17.6,17.6,10.5],18,8);
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      ball(i%2?'gold':'lamp',[sin(a)*20.4,945+cos(a)*20.4,25*s],2.08,6,3);
      if(fine&&i%2===0)rod('gold',[sin(a)*23,945+cos(a)*23,s*17],[sin(a)*42,945+cos(a)*42,9*s],1.26,.46,6);
    }
    glow([0,945,34*s],62,'gold',.75);
  }
  // Бумага с золотой лентой и петлями банта. Задние коробки тоже видны при повороте.
  function parcel(p,size,mat,tint,angle){
    const [w,h,d]=size;
    const map=(x,y,z)=>add(p,[x*cos(angle)+z*sin(angle),y,-x*sin(angle)+z*cos(angle)]);
    const block=(m,y,a,b,c)=>box(m,map(0,y,0),[a,b,c],0,[0,angle,0]);
    block(mat,h/2,w,h,d);block(mat,h-5,w+3,12,d+3);
    block(tint,h/2,12,h+3,d+4);block(tint,h/2,w+4,h+3,12);
    if(!fine){
      for(const s of [-1,1])ball(tint,map(s*10,h+5,0),[13,6,5],5,3,[0,angle,s*.29]);
      return;
    }
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const run=steps(12,t=>map(s*(16-16*cos(t*tau)),h+3+(1-cos(t*tau))*4.7+6.6*sin(t*tau),j*2-2+4*sin(t*PI)));
        pipe(tint,run,1.39,4);
      }
    }
    ball(tint,map(0,h+6,0),[9,6,6],9,5);
  }
  for(let i=0;i<8;i++){
    const a=i*tau/8+.15;
    parcel(polar(188+28*sin(3*a),a,48),[86+17*orn(),52+32*orn(),78],
      ['wine','peacock','red','pine'][i%4],i%3?'gold':'ivory',a-.28);
  }
};
