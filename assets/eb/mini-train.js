'use strict';
// Кузова «Зимнего экспресса». Высота отсчитывается от рельса. Локальная
// плоскость F(u,v,w) везде обращена наружу, включая торцы и дальний борт.
globalThis.ebMiniTrain=({fine,drift,box,ball,rod,pipe,torus,tri,part,glow})=>{
  const {PI,cos,sin,sqrt}=Math,tau=2*PI;
  const sides=[-1,1],round=fine?4:2;
  const face=(x,y,z,nx,nz)=>Object.assign(
    (u,v,w=0)=>[x+nz*u+nx*w,y+v,z-nx*u+nz*w],
    {normal:[nx,0,nz],yaw:Math.atan2(nx,nz)});
  const side=(x,y,s,z=54)=>face(x,y,s*z,0,s);
  const end=(x,y,s,z=0)=>face(x,y,z,s,0);
  function quad(m,a,b,c,d,na,nb,nc,nd){
    tri(m,a,b,c,na,nb,nc);tri(m,a,c,d,na,nc,nd);
  }
  function bar(f,m,u,v,w,l,h,d){
    box(m,f(u,v,w),[l,h,d],0,[0,f.yaw,0]);
  }
  function pin(f,u,v,w,r=.56,m='brass',n=6){
    if(!fine)return;
    const c=f(u,v,w+.62*r);
    let a=f(u+r,v,w);
    for(let i=1;i<=n;i++){
      const b=f(u+r*cos(i*tau/n),v+r*sin(i*tau/n),w);
      tri(m,c,a,b);a=b;
    }
  }
  function row(f,u0,v0,u1,v1,n,r,m,w=.08){
    if(!fine)return;
    for(let i=0;i<=n;i++)pin(f,u0+(u1-u0)*i/n,v0+(v1-v0)*i/n,w,r,m);
  }
  function outline(a,b,r,n=round){
    const path=[];
    for(let i=0;i<4;i++){
      const x=(i===1||i===2?r-a:a-r),y=i>=2?r-b:b-r;
      for(let j=0;j<=n;j++){
        const angle=(i+j/n)*PI*.5,dx=cos(angle),dy=sin(angle);
        path.push([x+r*dx,y+r*dy,dx,dy]);
      }
    }
    return path;
  }
  // Непрерывная обшивка, кант, молдинги и скругления носа. Каждая
  // следующая образующая задаёт высоту, отступ и материал до новой кромки.
  function shell(x0,x1,z,r,profile,openBand){
    const x=(x0+x1)/2,path=outline((x1-x0)/2,z,r,fine?6:3);
    const normals=path.map(p=>[p[2],0,p[3]]);
    let last;
    for(let i=0;i<profile.length;i++){
      const [y,inset,mat]=profile[i];
      const edge=path.map(([u,v,a,b])=>[x+u-a*inset,y,v-b*inset]);
      for(let j=0;j<edge.length;j++){
        const k=(j+1)%edge.length;
        if(!last){tri(mat,[x,y,0],edge[j],edge[k]);continue;}
        const lower=profile[i-1];
        // В оконном поясе оставляем углы. Борта с проёмами собираются отдельно.
        if(openBand&&openBand===lower[0]&&j%(fine?7:4)===(fine?6:3))continue;
        const a=inset===lower[1]?normals[j]:undefined,b=a&&normals[k];
        quad(lower[2],last[j],edge[j],edge[k],last[k],a,a,b,b);
        if(i===profile.length-1)tri(mat,[x,y,0],edge[k],edge[j]);
      }
      last=edge;
    }
  }
  function coachwork(a,b,top,band){
    const p=fine?
      [[40,1.1,'iron'],[41,0,'bronze'],[43,0,'wine'],[44,-.45,'gold'],[44.8,-.4,'red'],
       [46,0,'red'],[band-1.6,0,'bronze'],[band-1,-.53,'gold'],[band,-.55,'ivory'],
       [band+5,-.55,'gold'],[band+6,-.54,'wine'],[band+7,0,'red'],
       [top-4,0,'bronze'],[top-2,-.55,'brass'],[top-1,-.5,'wine'],[top,0,'iron']]:
      [[40,0,'bronze'],[43,0,'red'],[band-1,0,'gold'],[band+5,0,'red'],[band+7,0,'red'],[top-4,0,'red'],[top,0,'iron']];
    shell(a,b,54,10,p,band+7);
  }
  // Простенки между проёмами, внешняя эмаль и обшивка со стороны пассажиров.
  function wall(f,left,right,bottom,top,holes,paint='red',depth=0){
    function panel(l,r,b,t){
      if(r<=l||t<=b)return;
      const corners=[[l,b],[r,b],[r,t],[l,t]];
      quad(paint,...corners.map(([u,v])=>f(u,v,depth)));
      if(fine)quad('shade',...corners.reverse().map(([u,v])=>f(u,v,depth-2.2)));
    }
    let prev=left;
    for(const [u,v,w,h] of holes.sort((a,b)=>a[0]-b[0])){
      const a=u-w/2,b=u+w/2;
      panel(prev,a,bottom,top);
      panel(a,b,bottom,v-h/2);panel(a,b,v+h/2,top);
      prev=b;
    }
    panel(prev,right,bottom,top);
  }
  // Литая рамка и утопленное стекло. Размеры задаются по внешнему краю.
  function frame(f,width,height,r,layer,mat='window',n=round){
    const path=outline(width*.5,height*.5,r,n);
    let last;
    for(const [offset,w,finish] of layer){
      const edge=path.map(([u,v,x,y])=>f(u-x*offset,v-y*offset,w));
      if(last)for(let j=0;j<path.length;j++){
        const k=(j+1)%path.length;
        quad(finish,last[j],last[k],edge[k],edge[j]);
      }
      last=edge;
    }
    if(mat)for(let i=0;i<path.length;i++)tri(mat,f(0,0,layer[layer.length-1][1]),last[i],last[(i+1)%path.length]);
  }
  const sill=fine?[[0,0],[.44,1.64,'wine'],[1.1,2.38,'gold'],[1.86,2.16,'brass'],[2.26,1.02,'bronze'],[2.58,.26,'wood']]:
    [[0,0],[.85,1.88,'gold'],[2.2,1.35,'brass'],[2.5,.25,'bronze']];
  let car='cab';
  function windowPane(f,w,h,panoramic=false,curtain=true,open=false){
    const r=Math.min(w*.18,4.5);
    // Переход от прямоугольного выреза к литой рамке и внутреннему откосу.
    const corners=outline(w/2,h/2,r);
    for(let i=0;i<corners.length;i++){
      const j=(i+1)%corners.length;
      const [x,y,a,b]=corners[i],[X,Y,A,B]=corners[j];
      if(i%(round+1)!==round)tri('wine',f(Math.sign(x)*w/2,Math.sign(y)*h/2),f(X,Y),f(x,y));
      const d=fine?2.58:2.5;
      quad('wood',f(x-d*a,y-d*b,.26),f(X-d*A,Y-d*B,.26),f(X-d*A,Y-d*B,-2.8),f(x-d*a,y-d*b,-2.8));
    }
    frame(f,w,h,r,sill,null);
    if(open){
      // Стекло опущено. Дубовый подоконник, тёплая кромка латуни и защёлки.
      bar(f,'wood',0,-16.53,.81,w-1.6,2.38,6.42);
      bar(f,'brass',0,-15.55,3.98,w-.9,.43,.63);
      bar(f,'steel',0,-15.58,-.8,w-5.3,.41,.42);
      if(fine){
        drift((x,y,z)=>f(1.6+x,-15.52+y,2.38+z),9.2,1.14,1.48,7.23,8);
        drift((x,y,z)=>f(-12.2+x,-15.52+y,2.38+z),3.7,.74,1.11,4.7,5);
        bar(f,'iron',0,-17.5,4.03,w-2.1,.42,.3);
        for(const s of sides){
          bar(f,'brass',s*13.72,0,1.97,.46,27,.56);
          for(const y of [-12.7,0,12.7])pin(f,s*13.7,y,2.68,.46,'gold');
          bar(f,'bronze',s*11.46,-14.94,1.47,1.81,1.13,1.44);
          pin(f,s*11.46,-14.93,2.15,.41,'gold');
        }
      }
      return;
    }
    // Внешний лист стекла. Четвёртая координата нормали задаёт долю запотевания
    // у уплотнителя. При взгляде с улицы виден только ближайший к зрителю лист.
    part('pane-'+car);
    const edge=[...f.normal,1],clear=[...f.normal,0],center=f(0,0,-.81);
    const pane=corners.map(([x,y,a,b])=>f(x-2.46*a,y-2.46*b,-.81));
    const inset=corners.map(([x,y,a,b])=>f((x-2.46*a)*.75,(y-2.46*b)*.77,-.81));
    for(let i=0;i<corners.length;i++){
      const j=(i+1)%corners.length;
      quad('glass',pane[i],pane[j],inset[j],inset[i],edge,edge,clear,clear);
      tri('glass',inset[i],inset[j],center,clear,clear,clear);
    }
    part(car);
    const a=w/2-2.7,b=h/2-2.7;
    // Отдельные шторы с рельефными складками и латунными подхватами.
    if(fine&&curtain){
      for(const s of sides){
        const d=panoramic?5.8+1.6*sin(f(0,0)[0]*.036+s):2.9;
        let prev;
        for(let i=0;i<=6;i++){
          const u=i/6,r=-3.9+1.23*(i%2);
          const edge=[f(s*(a-u*d-.6),b-.6,r),f(s*(a-u*d*.61),-b*.38,r+.2),f(s*(a-u*d*1.07-.7),-b+.65,r)];
          if(prev)for(let j=0;j<2;j++){
            const color=i%2?'#aa4925':'#e19a52';
            if(s===1)quad(color,edge[j],edge[j+1],prev[j+1],prev[j]);
            else quad(color,prev[j],prev[j+1],edge[j+1],edge[j]);
          }
          prev=edge;
        }
        bar(f,'gold',s*(a-.29*d),-.38*b,-3.2,d*.83,.97,2.38);
      }
    }
    const drop=h*(panoramic ? .325 : .19);
    if(panoramic||w>=21)bar(f,'bronze',0,drop-1.05,1.95,2*a+1.6,1.18,1.09);
    if(fine){
      bar(f,'gold',0,-h/2+.92,2.05,w-3.7,.73,1.25);
      for(const s of sides)for(const t of sides)pin(f,s*(w/2-1.62),t*(h/2-3.5),2.37,.46,'gold');
    }
  }
  function door(f,wide=false){
    const w=wide?32:25.5,a=w/2;
    frame(f,w,92,2.4,[[0,0],[.6,1.58,'iron'],[1.65,1.31,'bronze'],[1.9,.85,'wine']],null,2);
    wall(f,-a+1.5,a-1.5,-44.3,44.3,[[0,22,w-8.5,32.5]],'wine',.9);
    const ff=(u,v,d)=>face(...f(u,v,d),f.normal[0],f.normal[2]);
    windowPane(ff(0,22,.95),w-8.5,32.5);
    bar(f,'brass',0,-44,1.7,w-2,.94,1.8);
    for(const s of sides){
      const x=s*(a+2.55);
      pipe('brass',[f(x,-43,0),f(x,-43,5.9),f(x,-42,7.3),f(x,9,7.3),f(x,10,6),f(x,10,0)],.82,fine?7:4);
      if(fine){
        for(const y of [-43,10]){
          rod('bronze',f(x,y,0),f(x,y,2),1.96,1.44,7);
          ball('gold',f(x,y,7),1.11,6,3);
        }
      }
    }
    if(!fine)return;
    frame(ff(0,-24,.9),w-7,31,1.62,[[0,0],[.48,1,'brass'],[1,.49,'bronze']],'red',2);
    bar(f,'iron',a-5,-2,1.43,2.45,7,.85);
    rod('brass',f(a-5,.55,1.69),f(a-5,.55,4.35),1.25,1.06,8);
    rod('gold',f(a-5,.55,4.25),f(a-11,.55,4.25),.8,.72,8);
    pin(f,a-5,-3.3,1.81,.59,'steel');
    for(const y of [-30,-5,31]){
      bar(f,'bronze',-a+1.6,y,1.65,3.8,3.72,.8);
      rod('brass',f(-a+1,y-2.6,2.35),f(-a+1,y+2.6,2.35),.78,.78,6);
      pin(f,-a+2.9,y,2.09,.5,'gold');
    }
    for(const s of sides)row(f,s*(a-1.22),-42,s*(a-1.22),42,10,.39,'copper',1.64);
  }
  function vent(f,w,h,rows){
    bar(f,'bronze',0,0,.42,w,h,.84);
    bar(f,'black',0,0,.97,w-1.9,h-1.92,.52);
    const step=(h-4)/rows;
    for(let i=0;i<rows;i++){
      const y=-h/2+2+step*(.5+i);
      const x=w/2-2;
      if(fine){
        quad('iron',f(-x,y-.45*step,2.81),f(x,y-.45*step,2.81),f(x,y+.36*step,1.3),f(-x,y+.36*step,1.3));
        bar(f,'copper',0,y-.45*step,2.75,2*x,.56,.47);
      }else bar(f,'steel',0,y,1.65,w-4,.74,.56);
    }
    if(fine)for(const u of sides)for(const v of sides)
      pin(f,u*(w/2-1.06),v*(h/2-1.06),1.22,.55,'brass');
  }
  function lantern(f,r,rear=false){
    const n=fine?20:9;
    rod('iron',f(0,0,-1),f(0,0,r*.36),r*1.22,r*1.14,n);
    // У каждого следующего уступа задняя крышка полностью прилегает
    // к предыдущему. Сохраняем видимые ступени и линзу снаружи.
    rod('bronze',f(0,0,r*.36),f(0,0,r*1.06),r*1.13,r*.93,n,2);
    rod('brass',f(0,0,r*1.06),f(0,0,r*1.31),r*.92,r,n,2);
    rod(rear?'led':'lamp',f(0,0,r*1.31),f(0,0,r*1.46),r*.83,r*.71,n,2);
    if(fine){
      torus('gold',f(0,0,r*1.34),f.normal,r*.88,r*.104,n,5);
      torus('copper',f(0,0,r*.51),f.normal,r*1.11,r*.043,n,4);
      for(let i=0;i<8;i++){
        const a=tau*i/8;
        pin(f,r*.89*cos(a),r*.89*sin(a),r*1.43,r*.065,'bronze');
      }
    }
    glow(f(0,0,r*1.54),r*(rear?3.9:4.7),rear?'red':'white',0);
  }
  function medal(f,r){
    const axle=(m,w,a,mask=2)=>rod(m,f(0,0,w-.65),f(0,0,w),r*a,r*a,fine?24:10,mask);
    axle('bronze',1.1,1.05,3);axle('brass',1.68,.985);axle('wine',2.24,.83);
    // Рельефная молния и шесть крепёжных точек.
    const corners=[[-.34,-.03],[.025,-.03],[-.18,-.67],[.42,.12],[.08,.12],[.29,.62],[-.05,.62]];
    const path=corners.map(([u,v])=>f(r*u,r*v,2.94));
    tri('gold',path[0],path[1],path[4]);quad('gold',path[1],path[2],path[3],path[4]);
    quad('gold',path[0],path[4],path[5],path[6]);
    if(fine)for(let i=0;i<6;i++)pin(f,r*.91*cos(i*PI/3),r*.91*sin(i*PI/3),1.68,.48,'iron');
  }
  function festoon(x0,x1,y,z,taps,s,phase){
    // Провис кабеля между креплениями. Нить проходит за патронами.
    const n=fine?6:4,span=(x1-x0)/taps;
    const point=(u,v=0,w=0)=>[x0+span*u,y-18*(u%1)*(1-u%1)+v,s*(z+w)];
    for(let i=0;i<=taps*n;i++){
      const u=i/n;
      if(fine){
        if(i%n===0)rod('brass',point(u,0,-4),point(u,0,.65),.74,.94,6);
        if(i>0)rod('iron',point((i-1)/n),point(u),.4,.4,4);
        rod('bronze',point(u,-.28),point(u,-1.62),.61,.91,5);
      }
      const m=i%5===0?'led':i%3===0?'window':'lamp';
      ball(m,point(u,-2.14),[1.14,1.61,1.14],fine?7:5,fine?4:3);
      if(i%2===0)glow(point(u,-2.29,1.04),fine?7.2:8,m==='led'?'red':'gold',i*.66+phase);
    }
  }
  function roof(x0,x1,base,height,coach){
    const R=59,n=fine?24:12;
    const sections=[];
    for(let i=0;i<=n;i++){
      const angle=PI*(i/n-.5),y=base+height*cos(angle),z=R*sin(angle);
      const ny=cos(angle)/height,nz=sin(angle)/R,length=sqrt(ny*ny+nz*nz);
      sections.push({y,z,normal:[0,ny/length,nz/length]});
    }
    const p=(x,i,dy=0)=>[x,sections[i].y+dy,sections[i].z];
    for(let i=1;i<=n;i++){
      const j=i-1,a=sections[j].normal,b=sections[i].normal;
      quad('iron',p(x0,j),p(x0,i),p(x1,i),p(x1,j),a,b,b,a);
      for(const s of sides){
        const x=s>0?x1:x0;
        tri('wine',[x,base,0],p(x,s>0?j:i),p(x,s>0?i:j));
        if(fine){
          rod('brass',p(x,j,-1.7),p(x,i,-1.7),.95,.95,6);
          rod('bronze',p(x,j,-3.35),p(x,i,-3.35),.54,.54,4);
        }
      }
    }
    quad('wine',[x0,base,-R],[x1,base,-R],[x1,base,R],[x0,base,R]);
    // У тёплых кожухов и на хомутах слой тоньше. У желоба форма
    // задаётся по нормали к крыше, чтобы снег не уходил внутрь обшивки.
    const bands=coach?[576,896]:[162,398];
    const divisions=fine?Math.ceil((x1-x0)/5.8):16;
    const powder=Array.from({length:divisions+1},(_,i)=>{
      const x=x0+.65+(x1-x0-1.3)*i/divisions;
      const end=Math.min(1,Math.min(i,divisions-i)*.51);
      const band=Math.min(1,...bands.map(k=>Math.abs(x-k)/10));
      const vent=coach?Math.abs(x-620-58*Math.min(4,Math.max(0,Math.round((x-620)/58)))):
        Math.min(Math.abs(x-184),Math.abs(x-414));
      const insulator=Math.min(Math.abs(x-234),Math.abs(x-355));
      const baseDepth=coach?2.36:2.08;
      return sections.map(({normal,y,z},j)=>{
        const slope=Math.abs(normal[2]);
        const drift=.55*sin(x*.052+z*.094)+.35*cos(x*.113-z*.145)+.26*sin(x*.21+z*.17);
        const ripple=fine ? .18*sin(x*.476-z*.38)+.12*cos(x*.87+z*.78):0;
        const offset=(vent*vent+z*z)/420;
        const clear=coach?1:Math.min(Math.abs(z)/36,(insulator**2+(Math.abs(z)-20)**2)/245);
        const rise=Math.min(band,offset,clear);
        const h=(.46+.54*end)*(1.02+rise*(baseDepth-1.02+drift+ripple)+.24*drift);
        const lip=.92+.53*sin(.27*x+z)+.22*cos(.83*x+.1*z);
        return [x,y+h*normal[1]+slope*slope*lip,z+h*normal[2]*(1-.59*slope)];
      });
    });
    // Свет следует настоящему рельефу намётов, включая обе кромки.
    const normals=powder.map((row,i)=>row.map((_,j)=>{
      const a=powder[Math.max(0,i-1)][j],b=powder[Math.min(divisions,i+1)][j];
      const c=row[Math.max(0,j-1)],d=row[Math.min(n,j+1)];
      const u=b[1]-a[1],v=b[2]-a[2],w=b[0]-a[0],r=d[1]-c[1],s=d[2]-c[2];
      const x=r*v-s*u,y=s*w,z=-r*w,length=Math.hypot(x,y,z);
      return [x/length,y/length,z/length];
    }));
    for(let i=1;i<=divisions;i++){
      const a=powder[i-1],b=powder[i],u=normals[i-1],v=normals[i];
      for(let j=1;j<=n;j++){
        quad('snow',a[j-1],a[j],b[j],b[j-1],u[j-1],u[j],v[j],v[j-1]);
        if(i===1)quad('snow',p(a[0][0],j-1),a[j-1],a[j],p(a[0][0],j));
        if(i===divisions)quad('snow',p(b[0][0],j),b[j],b[j-1],p(b[0][0],j-1));
      }
      for(const j of [0,n]){
        const c=p(a[j][0],j),d=p(b[j][0],j);
        if(j)quad('snow',c,d,b[j],a[j]);else quad('snow',d,c,a[j],b[j]);
      }
    }
    for(const z of [-R,R]){
      rod('bronze',[x0,base-.7,z],[x1,base-.7,z],1.46,1.46,8);
      if(fine)rod('brass',[x0,base-.08,z],[x1,base-.08,z],1.49,1.49,8);
    }
    if(fine)for(const x of bands){
      for(let j=1;j<=n;j++)rod('steel',p(x,j-1,2),p(x,j,2),.67,.67,5);
    }
  }
  function chimney(x,y,z,r){
    const tube=(m,a,b,r1,r2=r1,mask=3)=>rod(m,[x,y+a,z],[x,y+b,z],r*r1,r*r2,fine?18:9,mask);
    tube('iron',-3,1,1.16,1.04);
    tube('bronze',1,2,1.02,1.02,2);
    tube('rubber',2,5,.79,.79,0);
    tube('brass',4.6,5.6,.96,.96,1);
    tube('iron',5.6,7,.99,.6);
    if(fine){
      tube('snow',6.5,7.4,.78,.45);
      tube('steel',2.92,3.54,.85);
      for(let i=0;i<8;i++){
        const a=tau*i/8,xa=x+r*.78*cos(a),za=z+r*.78*sin(a);
        rod('copper',[xa,y+1.89,za],[xa,y+4.8,za],.54,.54,5);
      }
    }
  }
  function equipment(){
    // Верхний прожектор, хомуты, кожух и пара медных раструбов.
    box('iron',[112,166,0],[22,9,16],1);
    rod('iron',[96,175,0],[137,175,0],10.75,10.75,18);
    lantern(end(98,175,-1),9.2);
    for(const x of [104,125,133])torus('bronze',[x,175,0],[1,0,0],10.9,.94,fine?18:10,fine?5:3);
    for(const z of [-19,19]){
      rod('bronze',[165,159,z],[165,171,z],2.96,2.4,8);
      rod('brass',[172,172,z],[149,172,z],3.24,2.76,9);
      rod('brass',[149,172,z],[136,172,z],2.76,7.4,12);
      rod('iron',[136,172,z],[135.5,172,z],6.1,5.9,10,2);
      if(fine)torus('gold',[136,172,z],[1,0,0],7,.67,14,4);
    }
    chimney(184,164,0,9);chimney(414,164,0,11);
    for(const s of sides){
      const z=42*s;
      rod('bronze',[164,164,z],[404,164,z],2.35,2.35,fine?12:6);
      if(!fine)continue;
      rod('copper',[164,160,z+5*s],[404,160,z+5*s],1.33,1.33,8);
      for(const x of [164,192,226,260,294,328,362,396]){
        box('iron',[x,157.5,z],[5,7.6,9]);
        torus('brass',[x,164,z],[1,0,0],2.5,.67,10,4);
        rod('brass',[x-1.6,160,z+5*s],[x+1.6,160,z+5*s],2,2,7);
      }
      pipe('bronze',[[403,164,z],[410,164,z],[418,161,z],[420,151,z]],2.2,8);
      pipe('copper',[[164,164,z],[150,164,z],[143,158,z],[143,149,z]],2.1,8);
    }
  }
  // Венок из отдельных веточек, перевитый золотой лентой.
  function wreath(f,r){
    torus('pine',f(0,0,1.18),f.normal,r,r*.13,24,5);
    for(let i=0;i<38;i++){
      const a=i*tau/38,c=cos(a),s=sin(a);
      const leaf=(x,y,z)=>f(c*(r+x)-s*y,s*(r+x)+c*y,z);
      for(const k of sides){
        const tip=leaf(k*(1.68+.54*sin(13*i)),3.16,3+.64*cos(i*27));
        const start=leaf(.11*k,-1.23,.93);
        const middle=leaf(.72*k,1.04,3.39);
        tri('pine',start,tip,middle);
        tri(i%3?'#1e644c':'#3e7954',middle,tip,leaf(1.7*k,.32,1.57));
      }
      if(!(i%3))ball(i%2?'scarlet':'gold',leaf(.11,0,3.29),.72,6,3);
      if(!(i%5))rod('brass',leaf(-1.41,.94,2.38),leaf(1.41,-.92,2.81),.24,.24,5);
    }
    for(const k of sides){
      const o=f(0,r,3.52),a=f(k*3.79,r+1.82,3.73),b=f(k*3.66,r-.75,3.93);
      tri('scarlet',o,a,b);tri('wine',o,b,f(k*3,r-.75,2.97));
      tri('scarlet',o,f(k*2.99,r-3.98,3.43),f(k*.65,r-3.02,3.92));
    }
    ball('gold',f(0,r,4.14),.92,7,5);
  }
  function deckRail(s){
    const x=s>0?466:18,u=-s;
    pipe('brass',[[x,42,-52],[x,81,-52],[x+u,84,-50],[x+u,84,50],[x,81,52],[x,42,52]],1.18,fine?9:5);
    for(const k of sides){
      const z=52*k;
      pipe('brass',[[x,82,z],[x+u*2,88,z],[x+u*6,90,z],[s>0?430:71,90,z]],1.14,fine?9:5);
      if(!fine)continue;
      rod('bronze',[x,40,z],[x,45,z],2.42,2.1,8);
      ball('gold',[x,82,z],1.81,7,5);
      const ox=s>0?440:52;
      rod('brass',[ox,40,z],[ox,90,z],.92,.92,7);
      rod('bronze',[ox,40,z],[ox,44,z],1.92,1.71,7);
      ball('gold',[ox,90,z],1.55,7,4);
    }
  }
  function pendant(x,y,z,r){
    const foot=y-r*.38,top=y+r*.72;
    const ring=(m,v,w,a,b,mask=3)=>rod(m,[x,v,z],[x,w,z],a*r,b*r,fine?14:7,mask);
    ring('brass',top,137,.1,.1,2);
    ring('window',foot,top,1,.48,fine?0:3);
    if(fine){
      ring('gold',foot-.58,foot,.98,1.04);
      ring('bronze',top,top+.9,.53,.45);
      for(let j=0;j<10;j++){
        const c=cos(tau*j/10),s=sin(tau*j/10);
        rod('gold',[x+r*c,foot,z+r*s],[x+r*.48*c,top,z+r*.48*s],.18,.15,4);
      }
    }
    ball('lamp',[x,foot-.1,z],[r*.58,r*.42,r*.58],fine?10:6,fine?5:3);
    glow([x,foot-.58,z],r*3.92,'gold',x*.043);
  }
  function chair(x,z,t,trim,wide){
    const w=wide?26:18,top=wide?107:111;
    box('wood',[x,86,z],[11,8,w+1]);
    box(trim,[x-t*3.6,(top+84)*.5,z],[5.3,top-84,w],fine?1.86:0);
    if(!fine)return;
    box(trim,[x+t*1.72,89,z],[13,3.8,w],1.61);
    box('copper',[x-t*3.55,top-.82,z],[4.3,.96,w]);
    box('ivory',[x-t*1.05,top-3.1,z],[.94,4.6,w*.64]);
    for(const s of sides){
      const o=z+s*(w*.5-.4);
      box('wood',[x+t*2.3,91.3,o],[10.5,6.35,1.83]);
      rod('brass',[x,95,o],[x+t*9,95,o],.7,.7,7);
      const axis=[x-t*3.8,top-3.3,o];
      rod('bronze',axis,[axis[0],axis[1],o+s*1.12],1.44,1.24,6,2);
      if(wide)for(const h of [98,94])rod('gold',[x-t*1.54,h,z+s*4],[x-t*.66,h,z+s*4],.45,.45,6,2);
    }
  }
  function compartment(x,s){
    // Каждое купе занимает 58 единиц по длине. По центру вагона оставлен проход.
    box('wall',[x,107,9*s],[57.5,57,2]);
    for(const t of sides){
      if(t>0||x===620)box('wood',[x+29*t,107,s*29],[1.7,58,43]);
      chair(x-13.35*t,s*34,t,(x===678||x===852)?'pine':'wine',true);
    }
    pendant(x,121.5,s*40,5.1);
    const f=side(x,107,s,10);
    if(!fine){
      bar(f,'wood',0,-2,.7,22,43,1.19);
      bar(f,'window',0,4,1.52,16,18,.52);
      bar(f,'wood',0,4,1.86,.8,18,.32);
      bar(f,'wood',0,7,1.86,16,.91,.32);
      box('brass',[x,88,s*37],[3,12,3]);
      box('ivory',[x,94,s*37],[16,2.1,23]);
      for(const t of sides){
        if(x===620||x===794){
          const h=t===1?4.7:6.5;
          box(t===1?'pine':'scarlet',[x+t*4,95+h/2,s*37],[5.7,h,5.7]);
          box('gold',[x+t*4,95+h/2,s*37],[.85,h+.06,5.91]);
        }else if(x!==852||s!==1||t>0)box('pearl',[x+t*4,96.8,s*37],[3.25,3.54,3.25]);
        bar(f,'ivory',t*16,-3,37,2.8,4,1.62);
      }
      return;
    }
    for(const t of sides){
      bar(f,'wood',t*24,0,.7,3.6,54,1.42);
      bar(f,'brass',t*22,0,.83,.62,54,1.37);
      bar(f,'wood',0,t*20,.7,56,1.94,1.51);
    }
    // Филёнчатая дверь купе, фрамуга и полка. Настоящие объёмы позади окна
    // позволяют по отдельности видеть скрытые при взгляде сбоку предметы.
    bar(f,'wood',0,-2,.7,23,43,1.19);
    bar(f,'shade',0,-2,1.34,20,40,.44);
    const panel=side(x,111,s,11.72);
    frame(panel,16.3,18.3,1.63,[[0,0],[.62,.68,'brass'],[1.2,.39,'bronze']],'window',2);
    bar(panel,'wood',0,2,.56,15.2,.82,.39);
    bar(panel,'wood',0,0,.56,.63,16.5,.39);
    bar(f,'brass',8,-7,2.1,1.16,6.2,1.12);
    for(const t of sides){
      bar(f,'wood',t*16,3,1.32,8.52,20,1.22);
      bar(f,'wall',t*16,3,1.96,7.26,18.8,.51);
    }
    // Столик с белой скатертью и чайной парой.
    rod('brass',[x,81,s*37],[x,93,s*37],1.54,1.29,9,1);
    rod('bronze',[x,91,s*37],[x,92.9,s*37],1.52,3.8,9,1);
    box('wood',[x,94,s*37],[16,2.8,23]);
    box('ivory',[x,95.59,s*37],[16.4,.78,23.2]);
    for(const t of sides){
      // Чашка у окна в последнем купе уже в руке пассажира.
      if(x===852&&s===1&&t<0)continue;
      const cx=x+t*(4+.61*sin(x*t)),cz=s*(37+t*3);
      if(x===620||x===794){
        const m=t>0?'pine':'scarlet',h=t>0?5.24:7.31;
        box(m,[cx,96+h/2,cz],[6,h,6]);
        box('gold',[cx,96+h/2,cz],[1.02,h+.06,6.1]);
        box('brass',[cx,96+h/2,cz],[6.1,h+.08,1.02]);
        for(const sign of sides)torus('brass',[cx+sign*.94,96+h+.58,cz],[0,0,1],.91,.23,7,4);
        continue;
      }
      rod('pearl',[cx,96,cz],[cx,96.52,cz],2.42,2.56,10);
      rod('pearl',[cx,96.58,cz],[cx,99.22,cz],1.26,1.73,10);
      rod('bronze',[cx,99.22,cz],[cx,99.31,cz],1.51,1.41,10,2);
      torus('pearl',[cx+t*1.68,98,cz],[0,0,1],.76,.18,7,4);
    }
  }
  function controls(x,s){
    // Пульт в каждой кабине обращён к ближайшему торцу.
    const desk=x-s*11;
    const back=x-s*(s<0?124:91);
    box('shade',[back,112,0],[3,56,105]);
    box('iron',[desk,91,0],[19,12,93]);
    for(const k of sides){
      const z=k*24;
      chair(x-s*46,z,s,'wine',false);
      // Открываем вид на шапку у переднего окна.
      if(s>0)pendant(x-s*36,121.76,z*1.35,5.1);
      else if(k>0)pendant(x+60,121.76,z*1.35,5.1);
      if(!fine)continue;
      box('wood',[back+s*2,111,z],[1.7,43,28]);
      box('wall',[back+s*3,113,z],[1,35,25]);
      box('brass',[back+s*3.61,125,z],[.61,1.1,26]);
      // Манометры с отдельными ободками и стрелками.
      for(let i=0;i<3;i++){
        const gauge=end(desk+s*5.7,100,-s,z+(i-1)*8.86);
        rod('black',gauge(0,0,-1),gauge(0,0,2),4,4,10);
        rod('ivory',gauge(0,0,1.8),gauge(0,0,2.62),3.1,3.1,10,2);
        rod('iron',gauge(0,0,2.78),gauge(2-i,1+i*.36,2.78),.22,.19,4);
      }
      const c=[desk-s*7,104,z],axis=[-.5*s,.866,0];
      rod('brass',[desk,94,z],c,1.42,1.12,8,2);
      torus('wood',c,axis,7.1,1,16,6);
      for(let i=0;i<3;i++){
        const a=tau*i/3;
        rod('brass',c,[c[0]+6.12*cos(a),104+3.46*s*cos(a),z+7*sin(a)],.61,.44,6);
      }
      rod('steel',[desk-s*4,96,z-12],[desk-s*6.28,106,z-12],.73,.63,6,0);
      ball('scarlet',[desk-s*6.28,106,z-12],1.45,7,4);
    }
    if(fine){
      box('wood',[back+s*2,113,0],[1.5,46,16]);
      box('window',[back+s*3,115,0],[.93,24,12]);
      box('brass',[back+s*3.58,118,0],[.41,.84,13]);
    }
  }
  function cab(){
    part('cab');
    shell(26,457,48,13,[[40,1,'bronze'],[43,0,'red'],[76,0,'wine'],[77,-.5,'gold'],
      [78,-.5,'red'],[83,0,'red'],[86,1.5,'red'],[89,4.7,'red'],[90,8,'wine']]);
    coachwork(72,431,144,82);
    roof(65,439,144,18,false);
    equipment();
    box('wood',[252,138,0],[344,3,106]);
    box('wood',[252,90,0],[344,1.1,97]);
    if(fine){
      box('iron',[51,90.23,0],[31,2,70],.86);
      for(const z of [-29,0,29])box('bronze',[51,91.46,z],[29,.54,1.2]);
      for(let i=0;i<8;i++){
        const x=41+i*3;
        for(const k of sides)rod('steel',[x,91.26,4*k],[x,91.26,25*k],.65,.65,6);
      }
    }
    for(const s of sides){
      deckRail(s);
      controls(s<0?72:431,s);
      // Лобовые стёкла машиниста, разделённые центральной стойкой.
      const x=s<0?72:431;
      wall(end(x,0,s),-44,44,89,140,[[-21,115,36.3,36.5],[21,115,36.3,36.5]]);
      wall(side(0,0,s),s>0?82:-421,s>0?421:-82,89,140,[
        ...[98,133,371].map(u=>[u*s,114,30.1,35.9]),
        ...[182,408].map(u=>[u*s,110,17,32.5])
      ]);
      for(const k of sides){
        const front=end(x,115,s,k*21);
        windowPane(front,36.3,36.5,false,false);
        if(fine){
          const p=front(k*7,-14,3.8);
          rod('iron',p,front(-k*7,4,3.8),.54,.54,6);
          rod('iron',front(-k*11,0,3.91),front(-k*1,11,3.91),.73,.73,6);
          pin(front,k*7,-14,3.87,1.14,'steel');
        }
        lantern(end(s<0?26:457,60,s,k*32.5),s<0?9.5:6.25,s>0);
      }
      medal(end(s<0?26:457,63,s),10.75);
      if(fine&&s<0)wreath(end(26,63,s),12.78);
      if(fine)for(const y of [94,136])row(end(x,0,s),-41,y,41,y,14,.62,'bronze');
      for(const x of [98,133,371])windowPane(side(x,114,s),30.1,35.9,false,true,x===98&&s===1);
      door(side(182,88,s));door(side(408,88,s));
      vent(side(133,63,s),29.5,26.8,7);
      vent(side(303,114,s),42,39,11);
      medal(side(244,114,s),12.8);
      festoon(82,422,143,58,4,s,.75);
      if(!fine)continue;
      const f=side(0,0,s);
      for(const y of [48,138])row(f,83*s,y,421*s,y,41,.52,'copper');
      for(const x of [86,115,148,210,270,337,354,388]){
        if(x>150)row(f,x*s,51,x*s,80,5,.54,'bronze');
        if(x>150&&x<350)row(f,x*s,94,x*s,133,7,.54,'bronze');
      }
      // Люки под высоковольтным отсеком. Панели с петлями и отдельными защёлками.
      for(const x of [233,286,339]){
        const hatch=side(x,63.4,s);
        frame(hatch,46,26.9,1.62,[[0,0],[.7,1.1,'iron'],[1.26,.83,'bronze']],'red',2);
        for(const y of [-7,7]){
          bar(hatch,'bronze',-21.42,y,1.2,3.8,3.94,.97);
          pin(hatch,-20.4,y,1.81,.61,'gold');
          bar(hatch,'iron',20.5,y,1.19,2.2,3.99,.97);
          pin(hatch,20.5,y,1.81,.61,'silver');
        }
      }
      vent(side(53,61,s,48),22,20,6);
    }
  }
  function coach(){
    car='coach';part(car);
    coachwork(507,965,137,76);
    roof(501,971,136.5,20.1,true);
    for(let i=0;i<5;i++)chimney(620+i*58,158,0,10.4);
    for(const s of sides){
      const f=side(0,0,s);
      wall(f,s>0?517:-955,s>0?955:-517,83,133,[
        ...[544,928].map(u=>[u*s,109,17,32.5]),
        ...[579,893].map(u=>[u*s,109,22,42]),
        ...[620,678,736,794,852].map(u=>[u*s,109,48.5,44])
      ]);
      door(side(544,87,s));door(side(928,87,s));
      for(let i=0;i<5;i++)compartment(620+i*58,s);
      const lobby=736+191*s;
      pendant(lobby,120,0,6.12);
      for(const k of sides){
        box('wall',[lobby-7*s,107,k*11],[82,54,2]);
        if(fine){
          box('wood',[lobby,110,k*13],[22,42,1.3]);
          box('window',[lobby,114,k*13.8],[16,23,.4]);
          box('bronze',[lobby,118,k*14.2],[16,.95,.66]);
          box('wood',[lobby+30*s,109,k*13],[1.8,53,24]);
        }
      }
      for(const x of [579,893])windowPane(side(x,109,s),22,42);
      for(let i=0;i<5;i++)windowPane(side(620+i*58,109,s),48.5,44,true);
      festoon(518,954,138.6,58.4,6,s,1.4);
      if(fine){
        for(const y of [47,134.25])row(f,563*s,y,909*s,y,43,.52,'copper');
        for(const x of [520,564,593,649,707,765,823,879,907,952]){
          row(f,x*s,50,x*s,73,4,.56,'bronze');
          row(f,x*s,87,x*s,131,8,.56,'bronze');
        }
        wreath(side(736,61,s),7.58);
        for(const x of [620,678,736,794,852]){
          const panel=side(x,61.2,s);
          frame(panel,51.25,22.4,2.55,[[0,0],[.59,.48,'wine'],[1.69,.58,'bronze'],[2.15,.22,'wine']],null,2);
        }
        for(const x of [565,907]){
          rod('bronze',[x,127,54*s],[x,127,57*s],3.1,2.76,8);
          ball('lamp',[x,127,57*s],2.24,8,4);
          glow([x,127,59*s],9,'gold',s);
        }
      }
      // Торцевой переход с гофрами и парными красными фонарями.
      const x=s<0?507:965;
      const back=end(x,88,s);
      wall(end(x,0,s),-44,44,83,133,[[0,110,23.5,32.5]]);
      for(const k of sides){
        const z=21*k;
        bar(back,'rubber',z,0,3.46,7,93,7);
        bar(back,'iron',z,0,6.99,6.59,93,1.4);
        lantern(end(x,106,s,k*34),4.15,true);
        if(fine){
          for(let j=0;j<=4;j++)bar(back,'steel',z+k*3.6,0,1.45*j+.34,.81,92,.5);
          const dz=40*k;
          pipe('brass',[back(dz,-41),back(dz,-41,5),back(dz,3,5),back(dz,3)],.93,7);
        }
      }
      bar(back,'iron',0,46,4,48,4.57,8);
      bar(back,'steel',0,-45,4,48,2.2,8);
      door(end(x,88,s),true);
    }
  }
  cab();coach();
  // Наметённые полосы остаются на раме и на горизонтальных полках капота.
  // Между ними виден тёплый металл, входы и вентиляционные щели свободны.
  if(fine)for(const s of sides){
    part('cab');
    for(const [x0,len] of [[25,43],[432,26]]){
      drift((x,y,z)=>[x0+x,90.68+y,52*s+z],len,1.91,1.42,x0+s);
    }
    drift((x,y,z)=>[38+x,89.94+y,s*37+z],31,2.4,3.8,12+s);
    drift((x,y,z)=>[432+x,89.85+y,s*25+z],16,2.3,12,8+s);
    part('body');
    for(const [start,count] of [[23,7],[587,5]]){
      for(let j=0;j<count;j++){
        const seed=j*5.7+s+start,left=start+j*63+4*cos(seed);
        drift((x,y,z)=>[left+x,39.97+y,s*57.2+z],54+11*sin(seed),2.65+.74*cos(seed),3.12,seed,14);
      }
    }
  }
  part('body');
};
