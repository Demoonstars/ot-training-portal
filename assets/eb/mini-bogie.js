'use strict';
// Кинематика в системе координат макета. Y=0 — поверхность катания, ось Z проходит через колёсную пару.
globalThis.ebMiniBogie=({fine,box,rod,pipe,prism,part,tri})=>{
  const {PI,cos,sin}=Math,tau=2*PI;
  const drivers=[[60,124,188],[284,348,412]],trailers=[[548,608],[864,924]];
  const sides=[1,-1];
  // Гайки и шайбы, посаженные на плоскую опору, видны только снаружи.
  // mask=3 сохраняет оба торца у свободного вала или выступающего фланца.
  function cap(m,x,y,z,s,r,h,n=6,mask=2){
    rod(m,[x,y,s*z],[x,y,s*(z+h)],r,r,n,mask);
  }
  function beam(m,x1,y1,x2,y2,z,h,d){
    const dx=x2-x1,dy=y2-y1;
    box(m,[(x1+x2)/2,(y1+y2)/2,z],[Math.hypot(dx,dy),h,d],0,[0,0,Math.atan2(dy,dx)]);
  }
  // Непрерывная проволока с общими нормалями на швах витков.
  function coil(turns,r,rw,place,normal){
    const n=turns*10,m=6;
    let prev;
    for(let i=0;i<=n;i++){
      const a=i*tau/10,ring=[];
      for(let j=0;j<m;j++){
        const b=tau*j/m,t=r+rw*cos(b);
        ring.push([place(i/n,rw*sin(b),t*cos(a),t*sin(a)),normal(sin(b),cos(b)*cos(a),cos(b)*sin(a))]);
      }
      if(prev)for(let j=0;j<m;j++){
        const k=(j+1)%m;
        const [p,u]=prev[j],[q,v]=prev[k],[c,w]=ring[k],[d,b]=ring[j];
        tri('steel',p,d,c,u,b,w);tri('steel',c,q,p,w,v,u);
      }
      prev=ring;
    }
  }
  // Дискретизация осевого сечения бандажа. На тыльной стороне есть гребень,
  // между гребнями помещаются головки рельсов. Плоскость обода остаётся плоской.
  function rim(x,s){
    const count=fine?36:20;
    const profile=fine?[[11.6,34],[11.6,42],[12.25,42.5],[14.5,42.5],[15,42],[15,36],[16.4,35],[16.4,34],[11.6,34]]
      :[[11.6,34],[11.6,42],[15,42],[15,34],[11.6,34]];
    for(let i=0;i<count;i++){
      const a=s*i*tau/count,b=s*(i+1)*tau/count;
      const point=([r,z],t)=>[x+r*cos(t),15+r*sin(t),s*z];
      for(let k=1;k<profile.length;k++){
        const [r,z]=profile[k-1],[u,v]=profile[k],len=Math.hypot(r-u,z-v);
        const norm=t=>[(z-v)*cos(t)/len,(z-v)*sin(t)/len,s*(u-r)/len];
        const p=point(profile[k-1],a),q=point(profile[k],a),j=point(profile[k],b),h=point(profile[k-1],b);
        const m=k===1||k===profile.length-1?'iron':k===2||k===4?'silver':'steel';
        tri(m,p,q,j,norm(a),norm(a),norm(b));tri(m,p,j,h,norm(a),norm(b),norm(b));
      }
    }
  }

  function wheel(x,powered){
    part('wheel'+x,[x,15,0]);
    rod('steel',[x,15,-40],[x,15,40],3.1,3.1,fine?12:7,0);
    for(const s of sides){
      rim(x,s);
      const phase=s>0?0:PI/2;
      if(fine||powered){
        const n=fine?12:8;
        for(let i=0;i<n;i++){
          const a=phase+tau*i/n;
          const pt=(d,w)=>[x+d*cos(a)-w*sin(a),15+d*sin(a)+w*cos(a)];
          const zs=s>0?[36,40.5]:[-40.5,-36];
          // Концы спицы утоплены в ступицу и обод на обоих уровнях детализации.
          const span=[pt(3,-1.05),pt(12.1,-.72),pt(12.1,.72),pt(3,1.05)];
          const lo=span.map(([u,v])=>[u,v,zs[0]]),hi=span.map(([u,v])=>[u,v,zs[1]]);
          const m=powered?'red':'iron';
          for(const j of [0,2]){
            tri(m,lo[j],lo[j+1],hi[j+1]);tri(m,lo[j],hi[j+1],hi[j]);
          }
          tri(m,hi[3],hi[0],hi[1]);tri(m,hi[3],hi[1],hi[2]);
          tri(m,lo[1],lo[0],lo[3]);tri(m,lo[2],lo[1],lo[3]);
        }
      }else cap('iron',x,15,36,s,12,4,12,3);
      cap('bronze',x,15,35,s,4.55,7,fine?16:8,3);
      cap('steel',x,15,42,s,3.55,1.35,fine?14:7);
      if(!powered)continue;
      // Вынос пальца и литой противовес. Кривошипы сторон разнесены на четверть оборота.
      const pt=(d,w)=>[x+d*cos(phase)-w*sin(phase),15+d*sin(phase)+w*cos(phase)];
      const zs=s>0?[39.5,42.5]:[-42.5,-39.5];
      prism('scarlet',[pt(-6,-8.2),pt(-2,-10.9),pt(-5,-1),pt(-2,10.9),pt(-6,8.2),pt(-10,5),pt(-11.8,0),pt(-10,-5)],...zs);
      const [u,v]=pt(6.5,0);
      beam('scarlet',x,15,u,v,s*41,5,4);
      cap('bronze',u,v,38,s,3.35,6.65,fine?14:7,3);
      if(fine){
        cap('gold',x,15,43.35,s,2.4,.88);
        cap('iron',x,15,44.23,s,1,.28);
        for(const v of [-4,0,4])cap('bronze',...pt(-8.1,v),42.5,s,.63,.3);
      }
    }
  }
  for(const row of drivers)for(const x of row)wheel(x,true);
  for(const row of trailers)for(const x of row)wheel(x,false);
  sides.forEach((s,index)=>{
    part('link'+index);
    for(const [a,b,c] of drivers){
      box('steel',[b,15,s*46.2],[c-a,4.25,3.2]);
      if(fine)for(const x of [a,b]){
        box('bronze',[x+32,15,s*47.86],[53,2.35,.2]);
        box('iron',[x+32,15,s*48],[51,1.45,.12]);
      }
      for(const x of [a,b,c]){
        cap('steel',x,15,44.55,s,4.35,4.2,fine?16:8,3);
        cap('brass',x,15,48.75,s,2.81,.85,fine?12:6);
        cap('iron',x,15,49.6,s,1.94,1.3);
        if(fine){
          cap('silver',x,15,50.9,s,.91,.35);
          box('brass',[x,19.24,s*46.5],[1.89,.8,2]);
          box('silver',[x,19.72,s*46.5],[2.45,.41,2.62]);
        }
      }
    }
  });
  part('body');
  // Рамы, продольные балки, моторные кожухи и батарейные ящики.
  for(const [left,right] of [[12,472],[496,976]]){
    const mid=.5*(left+right),len=right-left;
    box('iron',[mid,36,0],[len,8,120]);
    box('black',[mid,29.9,0],[len-12,4.2,62]);
    for(const s of sides){
      box('bronze',[mid,39.1,s*60],[len,1.05,1]);
      box('steel',[mid,32.4,s*59],[len,1.2,3.9]);
      if(fine)for(let x=left+5;x<right-2;x+=14){
        cap('bronze',x,35.9,60,s,1.05,.6);
        cap('brass',x,35.9,60.6,s,.72,.44);
      }
    }
  }
  for(const [x,w] of [[236,46],[663,38],[717,57],[777,50],[817,22]]){
    box('iron',[x,19,0],[w,21,81]);
    for(const s of sides){
      box('steel',[x,10,s*40],[w,1,3]);
      box('black',[x,19,s*40.8],[w-5,14,1]);
      if(fine){
        for(let y=15;y<25;y+=2)box('iron',[x,y,s*41.4],[w-9,1,1]);
        for(const end of [-1,1])for(const y of [12,26])cap('steel',x+end*(w/2-2),y,41,s,.86,.75,6,3);
      }
    }
  }
  // Пружинная подвеска и тормозные колодки.
  function spring(x,z,r,top,bottom){
    if(fine){
      coil(4,r,.99,(t,a,b,c)=>[x+b,bottom+t*(top-bottom)+a,z-c],(a,b,c)=>[b,a,-c]);
      rod('iron',[x,bottom,z],[x,top,z],r*.54,r*.54,7,0);
    }else rod('iron',[x,bottom,z],[x,top,z],r,r,6,0);
    for(const y of [bottom,top])box('bronze',[x,y,z],[r*2+2,1.2,r*2+1.6]);
  }
  for(const s of sides){
    for(const row of drivers){
      const [a,b,c]=row;
      box('black',[b,24,s*29],[162,16,6]);
      for(const x of [a+32,b+32]){
        box('iron',[x,20,s*37],[16,21,7]);
        spring(x,s*38,4.87,30,17);
        for(const side of sides){
          const u=x+side*13;
          box('iron',[u,17,s*38],[3,12,5]);
          if(fine)beam('bronze',u,14,x+side*10,30,s*41,1.8,1.4);
        }
      }
      if(fine)for(const x of row){
        box('iron',[x,28.5,s*48],[25,4,6]);
        box('steel',[x,31,s*48],[14,2.1,6.6]);
        for(const end of sides)cap('brass',x+end*10,28.5,51,s,1,.59);
      }
    }
    for(const [a,b] of trailers){
      const mid=(a+b)*.5;
      box('iron',[mid,22,s*47],[b-a+17,5.4,6]);
      box('steel',[mid,11.8,s*46],[b-a,2.3,4]);
      spring(mid,s*46,5.2,27,15);
      for(const x of [a,b]){
        box('iron',[x,16,s*46],[14,15,7]);
        cap('steel',x,15,49.5,s,5.15,1.8,fine?16:8);
        cap('bronze',x,15,51.3,s,3.5,1.2,fine?12:6);
        cap('iron',x,15,52.5,s,2.25,1.2);
        // Пакет листовых рессор между буксами и рамой.
        for(let k=0;k<(fine?4:1);k++){
          const reach=19-k*3;
          for(const d of sides)beam('steel',x,24.5+k*1.1,x+d*reach,28.5+k*.37,s*47,1,5);
        }
        box('bronze',[x,27,s*47],[5.3,5.8,8.3]);
        if(fine)for(const v of sides)cap('brass',x+v*5,21,49.5,s,.97,.8);
      }
    }
    for(const x of [182,409,544,928]){
      for(const u of [x-12,x+12])box('iron',[u,23,s*59],[2,22,3]);
      for(const y of [12.5,22.5,32.5]){
        box('brass',[x,y,s*61],[28,1.45,8.8]);
        if(fine){
          box('rubber',[x,y+.83,s*61],[26,.4,6.5]);
          for(let k=-11;k<=11;k+=2)box('iron',[x+k,y+1.12,s*61],[.64,.3,5.9]);
          for(const d of sides)cap('bronze',x+11*d,y,65.4,s,.48,.12);
        }
      }
    }
  }
  // Буфера с выдвижным стаканом и тарелкой, винтовая стяжка и рукава тормозной магистрали.
  for(const [x,dir] of [[12,-1],[472,1],[496,-1],[976,1]]){
    const u=d=>x+dir*d;
    for(const s of sides){
      const z=34*s;
      box('iron',[x,33,z],[3,12,13]);
      rod('bronze',[x,33,z],[u(5.5),33,z],4.6,4,fine?14:7,2);
      rod('steel',[u(5.5),33,z],[u(9),33,z],3.2,3.2,fine?12:6,0);
      rod('iron',[u(9),33,z],[u(11.9),33,z],7.8,8.2,fine?20:9);
      if(fine){
        rod('steel',[u(8.9),33,z],[u(9.8),33,z],7.85,8.2,18);
        for(const a of sides)for(const b of sides){
          const y=33+a*4.5,p=z+b*5;
          rod('brass',[u(1.5),y,p],[u(2.3),y,p],.82,.82,6,2);
        }
      }
    }
    box('steel',[x,30.5,0],[3,11,16]);
    box('iron',[u(4),30.5,0],[9,5,6]);
    if(fine){
      const end=x===12?21:14;
      pipe('rubber',[[x,33,16],[u(5),33,16],[u(6),25,16],[u(7),end+2,17],[u(9),end,19],[u(12),end,21]],1.5,6);
      rod('bronze',[u(9),end,19],[u(11.94),end,21],2,2,8);
      pipe('iron',[[u(5),31,0],[u(9),31,0],[u(10),33,0],[u(10),35,0]],1.94,8);
    }
  }
  for(const s of sides)box('bronze',[484,29,s*4.1],[15,3.7,2.1]);
  rod('steel',[484,26,0],[484,32,0],2.65,2.65,8);
  rod('iron',[484,30,0],[484,19,4],.9,.9,6);

  // Узкий V-образный путеочиститель под сцепкой. Нижняя кромка проходит над рельсом.
  for(const s of sides){
    const theta=Math.atan2(14,48)*s;
    box('iron',[11,11,s*24],[2.6,14,50.4],0,[0,theta,-.24]);
    box('steel',[9.09,4.8,s*24],[3,2.2,50.6],0,[0,theta,-.24]);
    box('bronze',[12.23,17.4,s*24],[3,1.8,50.4],0,[0,theta,-.24]);
    beam('iron',18,12.5,32,31,s*33,3.8,5.2);
    if(fine){
      for(const z of [6,17,28,39]){
        const x=1.7+14*z/48;
        box('steel',[x,11,z*s],[1.15,11.8,1.46],0,[0,theta,-.24]);
        for(const y of [7.6,14.4]){
          const u=x+(y-11)*.24;
          rod('bronze',[u-1.6,y,z*s],[u,y,z*s],.72,.72,6);
        }
      }
    }
  }

  part('cab');
  // Ромбический пантограф. Два контура соединены валами, на полозе две контактные вставки.
  for(const s of sides){
    for(const x of [234,355]){
      const z=20*s;
      box('iron',[x,160.2,z],[17,5.6,14]);
      const post=(m,lo,hi,r,R=r,mask=3)=>rod(m,[x,lo,z],[x,hi,z],r,R,fine?14:7,mask);
      post('bronze',163,164.1,6.17,5.25,2);
      post('ivory',164.1,173.29,3.4,3.4,0);
      for(const y of [164.78,167.64,170.5]){
        post('ivory',y,y+2.01,5.88,3.44,fine?2:3);
        if(fine)post('pearl',y-.24,y,5.67,5.88);
      }
      post('bronze',173.28,175.25,4.31,4.31,1);
      box('iron',[x,175.875,z],[13,1.25,10]);
      if(fine){
        // Лапки охватывают продольную балку. У каждой по паре видимых гаек с шайбами.
        box('bronze',[x,178.38,z+3.45*s],[12,3.82,1.14]);
        for(const d of sides){
          const a=x+d*4.05;
          cap('brass',a,178.5,24,s,1.18,.54,10,3);
          cap('iron',a,178.5,24.54,s,.88,.62);
          for(const t of sides){
            const u=x+d*6.7,v=z+t*5.45;
            rod('steel',[u,163,v],[u,163.94,v],.92,.92,6,2);
          }
        }
      }
    }
    box('bronze',[294.5,178.5,s*20],[155,4,6]);
    if(fine){
      box('brass',[294.5,180.5,s*20],[155.4,.75,6.6]);
      for(const x of [218.5,243,259.5,329.5,346,370.5])cap('steel',x,178.5,23,s,1.23,.86);
      for(const x of [259.5,329.5]){
        // Опорный подшипник на каждом конце поворотного вала.
        box('iron',[x,181.6,s*20],[10,5.4,6]);
        cap('gold',x,181,16.56,s,3.65,6.12,14,3);
      }
    }
    for(const d of sides){
      const lower=294.5+d*35,hinge=294.5+d*74,upper=294.5+d*6;
      const z=25*s;
      rod('brass',[lower,181,z],[hinge,201,z],2.35,1.58,fine?12:7,0);
      rod('gold',[hinge,201,z],[upper,222,z],1.45,1.45,fine?10:6,0);
      if(fine){
        rod('copper',[lower-d*6,181,z-4*s],[hinge-d*3,199,z-4*s],.97,.97,6);
        rod('bronze',[hinge,201,z],[294.5-d*7,219,z],.79,.79,6);
      }
      for(const [x,y] of [[lower,181],[hinge,201],[upper,222]]){
        cap('bronze',x,y,21.5,s,3.68,6.6,fine?12:6,3);
        cap('gold',x,y,28.1,s,2.6,.7,fine?9:5);
        if(fine)cap('iron',x,y,28.8,s,1.48,1);
      }
    }
    if(fine){
      rod('iron',[251,182,s*30],[338,182,s*30],.75,.75,6);
      coil(11,1.72,.69,(t,a,b,c)=>[267+52.8*t+a,182+b,s*30+c],(a,b,c)=>[a,b,c]);
      for(const x of [267,319.8])rod('steel',[x,182,s*30],[x,183.72,s*30],.69,.69,6);
      for(const x of [251,338])cap('bronze',x,182,20,s,2.3,11,6,3);
      rod('brass',[220.5,201,s*23],[368.5,201,s*23],.74,.74,6);
    }
  }
  for(const x of [259.5,329.5])rod('bronze',[x,181,-26],[x,181,26],2.45,2.45,fine?12:8,0);
  for(const x of [220.5,368.5])rod('bronze',[x,201,-25],[x,201,25],1.19,1.19,8,0);
  if(fine)for(const d of sides){
    rod('brass',[259.5,181,23*d],[220.5,201,-23*d],.93,.93,6);
    rod('brass',[329.5,181,23*d],[368.5,201,-23*d],.93,.93,6);
  }
  for(const x of [288.5,300.5]){
    pipe('brass',[[x,214,-58],[x,221,-54],[x,225,-46],[x,225,46],[x,221,54],[x,214,58]],1.5,fine?10:6);
    box('iron',[x,226.6,0],[4.4,.8,86]);
  }
  for(const s of sides)box('bronze',[294.5,221.5,25*s],[23,3.8,3.8]);

  part('track');
  // Окантовка витрины. Верх шпал выступает из снега, а низ уходит в балласт.
  box('black',[492.5,-25,0],[1092,14,175],3.2);
  box('brass',[492.5,-27.5,0],[1093,1.7,176],.62);
  box('iron',[492.5,-18.75,0],[1088,4.2,170],1.7);
  for(const s of sides){
    for(let i=0;i<32;i++)cap('bronze',-33+34*i,-22.3,87.6,s,1,.65,6,3);
  }
  // Кромка снега, неровные гребни и спуск к латунной полосе по обеим сторонам.
  for(const side of sides){
    let previous;
    const steps=fine?240:58;
    for(let i=0;i<=steps;i++){
      const x=-50+1085*i/steps;
      const lip=sin(x*.14)+.51*sin(x*.81)+.7*cos(x*.055+side);
      const section=[[45,-16.3],[57+lip*2,-15+lip],[68,-12.1+lip],[76,-10.9+.68*lip],
        [83,-12.4+.9*lip],[85,-16.9],[85,-19]].map(([z,y])=>[x,y,side*z]);
      if(previous)for(let k=1;k<section.length;k++){
        const [a,b,c,d]=[previous[k-1],section[k-1],section[k],previous[k]];
        tri('snow',a,b,c);tri('snow',c,d,a);
      }
      if(!i||i===steps)for(let k=1;k<section.length;k++)tri('snow',[x,-18,side*75],section[k-1],section[k]);
      previous=section;
    }
  }
  if(fine){
    for(let i=0;i<440;i++){
      const x=-45+(i*137.31)%1076,z=-48+(i*47.67)%96;
      const y=-15.3+sin(i*1.41),r=2+cos(i*.9);
      const stone=i%8===0?'snow':i%3===0?'#423e45':'#716b70';
      const v=[x,y,z],a=[x-r,-16.8,z-r],b=[x+r,-16.8,z-.7*r],c=[x,-16.8,z+r];
      tri(stone,v,a,b);tri(stone,v,b,c);tri(stone,v,c,a);
    }
  }
  // Рельс с подошвой и стыковыми накладками. В панораме оставляем рельсы из пейзажа.
  for(const s of sides){
    const z=39*s;
    box('iron',[492.5,-8.8,z],[1085,1.2,10.5]);
    box('steel',[492.5,-5.1,z],[1085,6.5,2]);
    box('steel',[492.5,-1.23,z],[1085,2.05,4.7]);
    box('silver',[492.5,-.17,z],[1085,.34,4.24]);
    if(fine)for(const x of [115,475,835]){
      box('iron',[x,-.02,z],[.82,.13,4.24]);
      for(const d of sides){
        box('iron',[x,-5,z+d*1.65],[42,4,1.45]);
        for(const a of [-16,-7,7,16])cap('steel',x+a,-5,z*d+2.35,d,1.34,.96);
      }
    }
  }
  // Торцы шпал. Волокна и годовые кольца продолжаются на верхней и боковых поверхностях.
  part('sleepers');
  for(let i=0;i<30;i++){
    const x=-29+36*i,len=69.2+1.62*sin(i*7.9),w=8.5+.63*cos(i*3.1);
    if(fine)prism('wood',[[x-w,-17.5],[x+w,-17.5],[x+w,-11.8],[x+w-1.42,-10.5],
      [x-w+1.45,-10.5],[x-w,-11.73]],-len,len);
    else box('wood',[x,-14,0],[2*w,7,len*2]);
    for(const s of sides){
      box('iron',[x,-9.94,s*39],[14,1.12,23]);
      if(!fine)continue;
      for(const z of [30,48]){
        rod('bronze',[x,-9.38,s*z],[x,-8.65,s*z],2.94,2.94,8,2);
        rod('steel',[x,-8.65,s*z],[x,-6.8,s*z],1.9,1.9,6,2);
        box('steel',[x,-8.53,s*(z===30?32:46)],[4,.76,5.3]);
      }
      // Тонкие неоднородные полосы, идущие вдоль волокон. Смещение исключает мерцание.
      for(let k=0;k<7;k++){
        const a=x-5.67+k*1.89+.44*sin(12*i+5*k+s),b=26+22*cos(i*k+s);
        const p=[a-.31,-10.44,s*len],q=[a+.31,-10.44,s*len],r=[a+.15*sin(i),-10.44,s*b];
        tri(k%3?'#3c271c':'#ba8152',p,s>0?q:r,s>0?r:q);
      }
      for(let k=0;k<5;k++){
        const y=-16.7+.99*k,z=s*(len+.052);
        const line=a=>y+.39*sin(.34*a+3.1*i+1.1*s)+.23*cos(a*.19+2*i);
        for(let n=0;n<6;n++){
          const a=(n-3)*(w-.26)/3,b=(n-2)*(w-.26)/3;
          const p=[x+a,line(a),z],q=[x+b,line(b),z],r=[x+a,line(a)+.21,z],u=[x+b,line(b)+.21,z];
          const pigment=k%3?'#39231a':'#a36b40';
          tri(pigment,p,s>0?q:r,s>0?r:q);tri(pigment,q,s>0?u:r,s>0?r:u);
        }
        const a=s*(len-.35),y0=-16.87+k*1.04+.27*sin(i-k);
        const p=[x+s*(w+.048),y0-.2,a],q=[x+s*(w+.048),y0+.2,a],r=[x+s*(w+.048),y0+.3,-a];
        tri(k%3?'#352319':'#9f6b49',q,p,r);
      }
    }
  }
};
