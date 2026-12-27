'use strict';
// Ночная почта. Формируем сетку один раз, отдельно от вращающегося винта.
// X направлена к носу, Y вверх. X=800 — середина оболочки, Y=586 — ось вала.
globalThis.ebMiniAir=({fine,drift,box,ball,rod,lathe,part,glow,tri})=>{
  const {PI,cos,sin,hypot,sqrt,abs,min,max}=Math,tau=2*PI;
  const Y=586,both=[1,-1],axis=[1,0,0],up=[0,1,0];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit=v=>{const h=hypot(...v)||1;return [v[0]/h,v[1]/h,v[2]/h];};
  const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
  function quad(mat,a,b,c,d,normal){
    if(dot(cross(sub(b,a),sub(c,a)),normal)<0){tri(mat,c,b,a);tri(mat,d,c,a);}
    else{tri(mat,a,b,c);tri(mat,a,c,d);}
  }
  // Непрерывная проволока с переносом локальной системы координат.
  function wire(mat,path,r,n=fine?5:3){
    let u,prev;
    for(let i=0;i<path.length;i++){
      const p=path[i],t=unit(sub(path[min(i+1,path.length-1)],path[max(0,i-1)]));
      const v=unit(cross(t,u||(abs(t[0])<.9?axis:up)));
      u=cross(v,t);
      const ring=seq(n,a=>add(u.map(x=>x*cos(a*tau)),v,sin(a*tau)));
      if(i)for(let j=0;j<n;j++){
        const a=add(path[i-1],prev[j],r),b=add(path[i-1],prev[j+1],r);
        const c=add(p,ring[j+1],r),d=add(p,ring[j],r);
        tri(mat,a,b,c,prev[j],prev[j+1],ring[j+1]);
        tri(mat,a,c,d,prev[j],ring[j+1],ring[j]);
      }
      prev=ring;
    }
  }
  // Заклёпка с шестигранной головкой. Скрытого основания нет.
  function stud(p,N,r,mat='gold'){
    const u=unit(cross(N,abs(N[0])>.95?up:axis)),v=cross(N,u);
    const tip=add(p,N,r*.83);
    let a=add(p,u,r);
    for(let i=1;i<=6;i++){
      const b=add(add(p,u,r*cos(i*PI/3)),v,r*sin(i*PI/3));
      tri(mat,a,b,tip);a=b;
    }
  }
  // Резной лист с центральным ребром. map проектирует плоский рисунок на металл.
  function leaf(map,x,y,u,v,w,h=4,z=2,mat='gold'){
    const l=hypot(u,v),a=map(x,y,z),tip=map(x+u,y+v,z);
    const mid=map(x+.48*u,y+.48*v,z+h);
    const a1=map(x+.4*u-w*v/l,y+.4*v+w*u/l,z);
    const a2=map(x+.4*u+w*v/l,y+.4*v-w*u/l,z);
    const points=fine?[a,
      map(x+.19*u-.35*w*v/l,y+.19*v+.35*w*u/l,z-.9),a1,
      map(x+.69*u-.59*w*v/l,y+.69*v+.59*w*u/l,z+.8),tip,
      map(x+.65*u+.84*w*v/l,y+.65*v-.84*w*u/l,z+.5),a2,
      map(x+.15*u+.45*w*v/l,y+.15*v-.45*w*u/l,z-.9)]:[a,a1,tip,a2];
    const N=sub(mid,map(x+.48*u,y+.48*v,z));
    const base=map(x+.48*u,y+.48*v,-.8);
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[(i+1)%points.length];
      const reverse=dot(cross(sub(p,mid),sub(q,mid)),N)<0;
      tri(mat,mid,reverse?q:p,reverse?p:q);
      if(fine)tri('brass',base,reverse?p:q,reverse?q:p);
    }
  }
  function frond(map,x,y,u,v,k=1){
    const l=hypot(u,v),a=u/l,b=v/l;
    const at=(d,h,r)=>map(x+u*d-b*h*k,y+v*d+a*h*k,r);
    wire('brass',seq(fine?8:4,t=>at(t,6*sin(t*PI),3.7)),k*2.35);
    const n=fine?6:3;
    for(let j=1;j<=n;j++){
      const t=.76*j/n,s=sin(t*PI),d=5.8*k*s;
      for(const f of both){
        const w=k*f*(10+12*s),len=k*(10+s*8);
        leaf(map,x+u*t-b*d,y+v*t+a*d,len*a-w*b,len*b+w*a,k*4.8,k*6,2);
        if(fine&&j%2){
          const blade=seq(6,r=>at(t+.098*r,6*s+f*(3*r+15*r*r),4.3+2*sin(PI*r)));
          wire('gold',blade,k*1.6,4);
          ball('brass',blade[6],2.65*k,6,3);
        }
      }
    }
    leaf(map,x+u*.82,y+v*.82,u*.19,v*.19,5*k,6*k,3);
  }

  const tubeX=(m,profile,n=fine?36:20)=>lathe(m,profile,Y,0,n);
  const radius=x=>228*Math.pow(max(0,1-((x-804)/707)**2),.595);
  const radial=a=>[0,sin(a),cos(a)];
  const polar=(x,a,d)=>[x,Y+d*sin(a),d*cos(a)];
  const shell=(x,a,z=0)=>polar(x,a,radius(x)+z);
  // Сгущаем сетку у штевней, где кривизна сильнее.
  const stations=seq(fine?56:30,t=>804-707*cos(PI*t));
  tubeX('red',stations.map(x=>[x,radius(x)]),fine?72:36);
  // Стрингеры и силовые шпангоуты, медные закраины и ряды крепежа.
  for(let i=0;i<12;i++){
    const a=i*PI/6+.095;
    wire('bronze',stations.slice(3,-3).map(x=>shell(x,a)),fine?1.9:2.6,fine?4:3);
  }
  const hoops=[209,288,406,586,1018,1211,1346,1440];
  for(const x of hoops){
    const edge=x===209||x===1440?5:8;
    const band=fine?[[-1,.1],[-1,4],[-.83,6],[-.61,4.2],[.61,4.2],[.83,6],[1,4],[1,.1]]
      :[[-1,-1],[-1,5],[1,5],[1,-1]];
    tubeX('brass',band.map(([d,h])=>[x+d*edge,radius(x+d*edge)+h]),fine?72:36);
    if(fine){
      const count=Math.floor(tau*radius(x)/20);
      for(let j=0;j<count;j++){
        const a=tau*(j+.5)/count;
        stud(shell(x,a,3.8),radial(a),2.85);
      }
    }
  }
  // Снежная шапка ложится по кривизне оболочки. В экономном режиме
  // сохраняем весь силуэт, уменьшая только число сечений.
  {
    const n=fine?197:40,m=fine?22:8;
    const rows=seq(n,(u,i)=>seq(m,(v,j)=>{
      const x=262+1095*u+2.7*sin(17*u+3*v);
      const side=2*v-1,tip=min(1,min(u,1-u)*12);
      const depth=.345+.037*sin(23*u+2*v)+.026*sin(67*u+2*v)+
        (fine ? .018*cos(147*u-3*v)+.009*sin(381*u+4*v):0);
      const a=PI/2+depth*side*(.42+.58*sin(tip*PI*.5));
      const edge=min(1,min(i,n-i)*.42)*min(1,min(j,m-j)*.42);
      const drift=11.4+2.2*sin(28*u+4*v)+1.6*cos(10*v-57*u)+1.08*sin(92*u+11*v);
      const grain=fine?1.12*sin(216*u-16*v)+.62*cos(397*u+39*v):0;
      // Талая воронка вокруг основания красного маяка.
      const light=min(1,((x-804)**2+(side*78)**2)/1320);
      const h=edge===0?-2.8:(4.4+light*(drift+grain-4.4))*sqrt(edge*(2-edge));
      return shell(x,a,h);
    }));
    const normals=seq(n,(_,i)=>seq(m,(_,j)=>unit(cross(
      sub(rows[min(n,i+1)][j],rows[max(0,i-1)][j]),
      sub(rows[i][min(m,j+1)],rows[i][max(0,j-1)])))));
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=rows[i],b=rows[i+1],u=normals[i],v=normals[i+1];
      tri('snow',a[j],b[j],b[j+1],u[j],v[j],v[j+1]);
      tri('snow',a[j],b[j+1],a[j+1],u[j],v[j+1],u[j+1]);
    }
  }
  // Рельеф на изогнутой обшивке. У каждого борта своя зеркальная инкрустация.
  for(const side of both){
    const angled=(x,a,h)=>shell(x,side===1?a:PI-a,h);
    const map=(u,v,h)=>angled(804+u,.118+v/227,h);
    const C=map(0,0,11);
    for(let i=0;i<6;i++){
      const a=PI/2+i*PI/3,dx=cos(a),dy=sin(a);
      const ray=(r,k,h)=>map(dx*r-dy*k,dy*r+dx*k,h);
      wire('bronze',seq(5,t=>ray(139*t,0,6)),7,5);
      wire('gold',seq(5,t=>ray(139*t,0,11)),3.9,5);
      leaf(map,dx*106,dy*106,dx*51,dy*51,11,12,5);
      if(fine){
        const head=ray(118,0,15);
        rod('gold',head,ray(118,0,19),6,5.6,6);
        rod('bronze',ray(118,-3,19.1),ray(118,3,19.1),1.2,1.2,4);
      }
      for(const s of both){
        for(const d of fine?[37,76,101,119]:[42,86]){
          const len=d===76?38:22,spread=s*(d===76?30:19);
          leaf(map,dx*d,dy*d,dx*len-dy*spread,dy*len+dx*spread,7.3,9,6);
          if(fine&&d===76){
            for(const l of both)leaf(map,dx*99-dy*spread*.59,dy*99+dx*spread*.59,
              dx*(16-l*11)-dy*s*(14+l*11),dy*(16-l*11)+dx*s*(14+l*11),4,5,4);
          }
        }
      }
      const b=a+PI/6;
      leaf(map,cos(b)*16,sin(b)*16,cos(b)*57,sin(b)*57,10,10,5);
      wire('gold',seq(fine?6:4,t=>map(37*cos(a+t*PI/3),37*sin(a+t*PI/3),10)),2.9);
      if(fine)stud(map(152*dx,152*dy,6),[0,0,side],4);
    }
    ball('brass',C,22,12,6);
    ball('pearl',map(0,0,24),13,14,7);
    if(fine)for(let i=0;i<12;i++){
      const a=i*PI/6;
      const p=map(cos(a)*14,sin(a)*14,27);
      ball('gold',p,3.8,7,5);
    }
    for(const direction of both){
      const trim=(x,y,z)=>angled(x,direction*(.90+y/radius(x)),z);
      for(const [x,w,k] of [[803,174,1],[507,70,.67],[1111,76,.7],[350,45,.48],[1276,49,.52]]){
        if(!fine&&k<.8)continue;
        for(const d of both)frond(trim,x,0,w*d,-17,k);
        leaf(trim,x,-8,0,53*k,9*k,8*k);
        if(fine){
          for(const d of both)leaf(trim,x,-8,37*d*k,38*k,7*k,6*k);
          stud(trim(x,-7,4),radial(side===1?direction*.9:PI-direction*.9),8*k);
        }
      }
    }
  }

  // Латунные розетки стягивают трос. На каждом провисе отдельные патроны с колбами.
  for(const s of both){
    const pin=(x,y,h)=>{
      const r=radius(x);
      return [x,y,s*(sqrt(max(0,r*r-(y-Y)**2))+h)];
    };
    for(const [x,y] of [[164,587],[688,556],[920,556],[1432,591]]){
      rod('bronze',pin(x,y,-4),pin(x,y,18),7,4,fine?9:5);
      ball('gold',pin(x,y,18),6,fine?8:5,fine?5:3);
    }
    for(const x of [287,586,1018,1346]){
      const at=d=>pin(x,610,d);
      rod('bronze',at(2),at(16),22,20,fine?18:8);
      rod('gold',at(15),at(18),21,19,fine?18:8);
      ball('brass',at(17),[15,15,9],fine?14:7,fine?6:3);
      if(fine){
        for(let j=0;j<12;j++){
          const a=j*PI/6;
          stud(add(at(17),[cos(a),sin(a),0],17),[0,0,s],2.65);
        }
        rod('gold',at(21),at(31),7,6,6);
        box('bronze',at(31),[8,1.8,1],0,[0,0,.7]);
      }
    }
    const spans=[[164,587,287,610,19,3],[287,610,586,610,66,8],[586,610,688,556,10,3],
      [920,556,1018,610,10,3],[1018,610,1346,610,66,8],[1346,610,1432,591,13,2]];
    for(const [a,ya,b,yb,sag,count] of spans){
      const path=(t,r=0,h=0)=>pin(a+t*(b-a),ya+(yb-ya)*t-4*t*(1-t)*sag+h,14.4+3.1*cos(2*t*PI)+r);
      wire('brass',seq(count*(fine?3:1),t=>path(t)),fine?2.45:3.3);
      if(fine)wire('copper',seq(count*5,t=>path(t,2*cos(count*12*t),2*sin(count*12*t))),1.3,4);
      for(let j=0;j<count;j++){
        const t=(j+.5)/count,p=path(t),lamp=add(p,up,-19);
        rod('bronze',p,add(p,up,-10),4,5.1,fine?7:4);
        if(fine){
          rod('gold',add(p,up,-6),add(p,up,-10),6,6,8);
          stud(add(p,[0,0,s],2),[0,0,s],4);
        }
        ball('window',lamp,[10.4,11.3,10.4],fine?10:5,fine?7:3);
        if(fine){
          const bulb=add(lamp,[0,0,s],9.2);
          wire('lamp',[add(bulb,[-2,5,0]),add(bulb,[-4,0,0]),add(bulb,[0,-3,s]),
            add(bulb,[4,0,0]),add(bulb,[2,5,0])],.95,4);
        }
        glow(lamp,49,'gold',lamp[0]*.012);
      }
    }
  }

  // Конические колпаки оболочки, рёбра носа и пакет втулок редуктора.
  tubeX('bronze',[[111,0],[111,69],[157,81],[205,107],[212,101]],fine?40:20);
  tubeX('brass',[[39,25],[44,47],[55,52],[70,55],[92,73],[119,74],[127,71],[140,69]],fine?44:22);
  for(const [x,r] of [[48,50],[73,60],[99,76],[117,77],[144,81]])
    tubeX('gold',[[x-3,r-6],[x-3,r],[x+2,r],[x+3,r-5]],fine?34:16);
  if(fine){
    for(let i=0;i<20;i++){
      const a=i*tau/20;
      rod('copper',polar(71,a,54),polar(99,a,73),3.7,4,6);
      stud(polar(109,a,73),radial(a),4);
      stud(polar(120,a,65),[-1,0,0],4);
    }
  }
  tubeX('brass',[[1447,83],[1476,66],[1491,53],[1503,32],[1514,27],[1520,20],[1526,0]],fine?48:20);
  tubeX('gold',[[1490,48],[1492,56],[1496,56],[1501,41]],fine?32:16);
  tubeX('bronze',[[1507,26],[1510,32],[1516,30],[1517,23]],fine?32:16);
  for(let i=0;i<(fine?12:6);i++){
    const a=i*tau/(fine?12:6);
    const deco=(x,k,z)=>shell(x,a+k/radius(x),z);
    wire('gold',seq(7,t=>shell(1371+120*t,a,6)),3.3);
    if(fine)for(const d of both){
      for(const x of [1410,1434,1458,1482])leaf(deco,x,0,-37,d*14,5,7,3);
      stud(polar(1494,a,55),radial(a),3);
    }
  }

  // Четыре киля с выгнутой кромкой и золочёным обводом, внутри каждого свой лонжерон.
  for(let fin=0;fin<4;fin++){
    const angle=PI*.5*fin,N=radial(angle),B=[0,cos(angle),-sin(angle)];
    const spot=(x,r,z)=>add(add([x,Y,0],N,r),B,z);
    const n=fine?15:7,outer=[],inner=[];
    for(let j=0;j<=n;j++){
      const t=j/n;
      outer.push([75+272*t,266-108*t*t*(1.9-.9*t)+13*sin(PI*t)]);
      inner.push([131+216*t,96+22*t+11*t*t]);
    }
    const rim=[...outer,...inner.slice().reverse()];
    for(let j=1;j<=6;j++){
      const t=j/7;
      rim.push([131-56*t+17*sin(PI*t),96+170*t]);
    }
    for(const s of both){
      const face=(x,y,z=0)=>spot(x,y,s*(z+6.5));
      const out=N.map((_,j)=>s*B[j]);
      const hub=face(193,170);
      for(let j=0;j<rim.length;j++){
        const a=rim[j],b=rim[(j+1)%rim.length];
        const p=face(...a),q=face(...b);
        if(dot(cross(sub(p,hub),sub(q,hub)),out)>0)tri('red',hub,p,q);
        else tri('red',hub,q,p);
        if(s===1){
          quad('bronze',p,q,spot(...b,-6.5),spot(...a,-6.5),sub(p,hub));
        }
      }
      const rudder=rim.slice(outer.length+inner.length-1).concat([outer[0]]);
      const contour=rim.concat([rim[0]]).map(p=>face(...p));
      wire('brass',contour,5.4,fine?6:4);
      rod('bronze',face(139,103),face(93,261),2.6,2.4,fine?8:4);
      ball('gold',face(76,265),10,fine?9:5,fine?6:3);
      ball('brass',face(131,96),7,fine?8:5,fine?5:3);
      if(fine){
        wire('gold',rudder.map(p=>face(...p,4)),2.3);
        for(let i=0;i<=6;i++){
          const y=116+i*20,x=139-(y-103)*46/158;
          stud(face(x,y,1.7),out,2.4,'gold');
        }
        for(let i=0;i<outer.length;i+=2)stud(face(...outer[i],4.6),out,2.7);
        frond(face,264,156,-121,76,1.04);
        frond(face,257,159,-75,-12,.66);
      }else leaf(face,252,159,-120,70,12,8);
    }
    // Усиленная тяга и два шарнира крепления к баллону.
    rod('brass',spot(121,64,0),spot(326,158,0),7,6,fine?9:5);
    for(const x of [151,248])
      rod('bronze',spot(x,radius(x)+2,-13),spot(x,radius(x)+2,13),10,10,fine?10:6);
  }

  // Бортовой маяк с линзой Френеля.
  rod('brass',[804,810,0],[804,824,0],21,12,fine?20:8);
  ball('led',[804,827,0],[10,9,10],fine?12:6,fine?6:3);
  glow([804,831,0],54,'red',0);

  // Трёхлопастный воздушный винт. У комля сечение толще и наклонено круче.
  part('propeller',[20,Y,0]);
  tubeX('brass',[[1,0],[4,12],[13,19],[32,19],[38,15],[50,15]],fine?26:12);
  for(let blade=0;blade<3;blade++){
    const a=blade*tau/3,T=[0,cos(a),-sin(a)];
    const slices=fine?17:9,cuts=fine?12:6;
    const sections=seq(slices,(t,i)=>{
      const r=12+178*t,sweep=9*t-31*t*t;
      const center=add(polar(20,a,r),T,sweep);
      const pitch=.69*(1-t)+.1,bulge=sqrt(max(0,1-t**6));
      const chord=(8+14*sin(t*PI*.88))*bulge+.8,depth=(5.4-3.1*t)*bulge+.3;
      return seq(cuts,h=>{
        const w=chord*cos(h*tau),d=depth*sin(h*tau);
        return add(add(center,T,w*cos(pitch)-d*sin(pitch)),axis,d*cos(pitch)+w*sin(pitch));
      });
    });
    for(let i=0;i<slices;i++)for(let j=0;j<cuts;j++){
      const p=sections[i][j],q=sections[i][j+1],b=sections[i+1];
      const core=add(sections[i][(j+cuts/2)%cuts],p,-1);
      const mat=i>=slices-2||j===0||j===cuts-1?'gold':i===slices-3?'wine':'wood';
      quad(mat,p,q,b[j+1],b[j],core.map(x=>-x));
    }
    if(fine)for(let k=0;k<4;k++){
      const p=sections[2+k][0],N=unit(sub(p,sections[2+k][cuts/2]));
      stud(p,N,2.3,'brass');
    }
  }
  part('body');


  // Восьмигранная гондола с выносными галереями. Один набор шпангоутов
  // определяет геометрию днища, обвязок, стен и крыши.
  const X=790;
  function belt(x,y,z,c){
    return [[x-c,z],[-x+c,z],[-x,z-c],[-x,-z+c],[-x+c,-z],[x-c,-z],[x,-z+c],[x,z-c]]
      .map(([u,v])=>[X+u,y,v]);
  }
  function loft(mat,...bands){
    let prev;
    for(const dims of bands){
      const row=belt(...dims);
      for(let j=0;j<8;j++){
        const k=(j+1)%8,p=row[j],q=row[k];
        if(prev)quad(mat,prev[j],prev[k],q,p,[p[0]-X,0,p[2]]);
      }
      prev=row;
    }
  }
  const cap=(mat,b,underside=false)=>{
    const row=belt(...b);
    for(let i=1;i<7;i++){
      if(underside)tri(mat,row[0],row[i],row[i+1]);
      else tri(mat,row[0],row[i+1],row[i]);
    }
  };
  const keel=[102,117,43,21],deck=[273,171,139,49],top=[116,337,50,24];
  loft('red',keel,[167,122,77,39],[211,135,88,56],[257,158,125,69]);
  loft('gold',[235,150,113,60],[275,160,140,51],[278,165,141,52]);
  loft('bronze',[278,165,141,52],deck);
  cap('bronze',keel,true);cap('wood',deck);
  if(fine){
    loft('brass',[146,119,65,35],[176,122,81,39],[187,126,83,41]);
    for(const s of both){
      const map=(x,y,h)=>[X+x,127+y,
        (h+(y<8?88+(y-8)*.846:88+(y-8)*1.61))*s];
      for(const d of both)frond(map,0,1,118*d,19,.65);
      for(let x=-218;x<220;x+=26){
        stud([790+x,165,s*141],[0,0,s],2.7,'gold');
        box('bronze',[790+x,171,s*118],[1.3,1,42]);
      }
    }
  }
  rod('brass',[X,103,0],[X,120,0],14,31,fine?18:8);
  ball('gold',[X,101,0],13,fine?14:7,fine?7:4);
  rod('gold',[X,82,0],[X,94,0],2,10,fine?10:5);
  if(fine){
    const under=(x,y,h)=>[X+x,117-h,y];
    for(const s of both){
      for(const d of both)leaf(under,23*s,0,45*s,29*d,7,6,1);
      leaf(under,18*s,0,76*s,0,9,7,1);
    }
    for(const p of belt(95,117,36,19))stud(p,[0,-1,0],4);
  }

  // Арочные окна. За каждым проёмом есть простенки, внутренний откос и
  // обстановка рубки. При повороте камеры меняется видимая часть интерьера.
  function cabin(at,w,H,m,N,shape,room){
    const upper=289,mid=222;
    const inset=room<0?15:room===1?31:46;
    const yaw=Math.atan2(N[0],N[2]);
    function block(material,x,y,z,width,height,depth,tilt=0){
      box(material,at(x,y,z),[width,height,depth],0,[0,yaw,tilt]);
    }
    function wall(mat,l,b,r,t,z=0){
      quad(mat,at(l,b,z),at(l,t,z),at(r,t,z),at(r,b,z),N);
    }
    const half=w/.796;
    wall('wine',-half,170,half,H);
    for(const s of both)wall('wine',s*w,H,s*half,upper);
    for(let k=1;k<shape.length-2;k++){
      const p=shape[k],q=shape[k+1],a=add(p,up,upper-p[1]),b=add(q,up,upper-q[1]);
      quad('wine',p,q,b,a,N);
    }
    const center=at(0,mid,1.4);
    const rim=[...N,1],clear=[...N,0];
    const inside=shape.map(p=>add(center,sub(p,center),.76));
    for(let k=0;k<shape.length;k++){
      const j=(k+1)%shape.length,a=shape[k],b=shape[j];
      quad('wood',a,b,add(b,N,-inset-2),add(a,N,-inset-2),sub(center,a));
    }
    if(!fine){
      wall('window',-w,H,w,m+w,-inset);
      if(room===0||room===2){
        const lx=(room===0?-1:1)*21*Math.sign(at(1,0)[0]-at(0,0)[0]||1);
        rod('brass',at(lx,265,-12),at(lx,244,-12),1,1,6);
        rod('lamp',at(lx,235,-12),at(lx,246,-12),9,4.6,7);
      }
      if(room===0||room===2)block('wood',0,200,-12,2*w,4,19);
      if(room===0){
        if(N[2])part(N[2]>0?'helm-near':'helm-far',at(0,210,-6));
        wire('brass',seq(13,t=>at(16*sin(t*tau),210+16*cos(t*tau),-6)),2.3,4);
        for(let j=0;j<3;j++){
          const x=18*cos(j*PI/3),y=18*sin(j*PI/3);
          rod('wood',at(x,210+y,-6),at(-x,210-y,-6),1.62,1.62,5);
        }
        part('body');
      }
      if(room===1)for(let k=0;k<4;k++)rod('pine',at(0,193+10*k,-18),at(0,218+10*k,-18),17-3*k,.2,7);
      return;
    }
    part('pane-air');
    for(let k=0;k<shape.length;k++){
      const j=(k+1)%shape.length;
      tri('glass',shape[k],shape[j],inside[j],rim,rim,clear);
      tri('glass',inside[j],inside[k],shape[k],clear,clear,rim);
      tri('glass',center,inside[k],inside[j],clear,clear,clear);
    }
    part('body');
    wall(room<0?'wall':'shade',-w,H,w,m+w,-inset);
    if(room<0){
      // Цветные переплёты на угловых гранях.
      for(const s of both)block('wood',s*w*.49,225,-9,2,68,1.1);
      return;
    }
    for(const s of both){
      block('wood',s*w*.64,225,-inset+1,3.8,78,2);
      block('brass',s*w*.58,225,-inset+2,1.1,78,1.1);
    }
    block('wood',0,237,-inset+1,2*w,4,2);
    block('wood',0,198,-inset+1,2*w,7,2);
    // Распашные портьеры с рёбрами складок и латунными подхватами.
    for(const s of both){
      let last;
      for(let i=0;i<6;i++){
        const d=w*(.97-.062*i),z=-5.4-2.6*(i%2);
        const row=[at(s*d,H,z),at(s*(w*.42+.56*d),218,z),
          at(s*d,m+Math.sqrt(w*w-d*d),z)];
        if(last)for(let k=0;k<2;k++)quad(i%2?'wine':'#cb4624',last[k],last[k+1],row[k+1],row[k],N);
        last=row;
      }
      block('gold',s*w*.86,218,-4,w*.23,2,1);
    }
    if(room===1){
      // Настольная ёлка. Плотность ветвей у вершины ниже, чем у подножия.
      block('wood',0,196,-15,11,10,9);
      for(let k=0;k<5;k++){
        const y=199+8*k,r=17-2.6*k;
        rod('pine',at(0,y,-17),at(0,y+19,-17),r,.6,10);
        for(let l=0;l<4;l++){
          const a=l*.78+k*.68;
          ball(l%2?'scarlet':'lamp',at(cos(a)*r*.89,y+2.7,-17+sin(a)*r*.89),1.85,6,3);
        }
      }
      ball('lamp',at(0,251,-17),3.7,8,4);
      glow(at(0,248,-13),25,'gold',2);
    }else{
      // Стол, карты на стенах и приборы, смещённые относительно переплёта.
      block('wood',0,201,-15,w*1.67,4,21);
      block('brass',0,203,-5,w*1.67,1.4,1.1);
      if(room===0){
        const p=at(0,210,-6);
        if(N[2])part(N[2]>0?'helm-near':'helm-far',p);
        const knots=seq(20,t=>at(16*sin(t*tau),210+16*cos(t*tau),-6));
        wire('brass',knots,2.2,6);
        for(let j=0;j<4;j++){
          const x=21*cos(PI*j/4),y=21*sin(PI*j/4);
          rod('wood',at(x,210+y,-6),at(-x,210-y,-6),1.38,1.38,6);
        }
        rod('gold',p,add(p,N,5),4.8,4,8);
        part('body');
      }else{
        block('brass',-7,222,-42,23,26,2);
        block('ivory',-7,222,-40,19,22,2);
        for(let j=0;j<6;j++)block(j%2?'wood':'pine',-12,206+j*2.7,-23,19-(j%3)*2,2.55,11);
      }
    }
    const lampX=room===1?-12:(room===0?-1:1)*21*Math.sign(at(1,0)[0]-at(0,0)[0]||1);
    rod('brass',at(lampX,278,-11),at(lampX,248,-11),1,1,6);
    rod('window',at(lampX,233,-11),at(lampX,248,-11),10.4,5.4,12);
    ball('lamp',at(lampX,233,-11),4.6,8,4);
    rod('gold',at(lampX,232,-11),at(lampX,234,-11),10.7,10.7,12);
    glow(at(lampX,233,-9),45,'gold',.5*room);
  }
  const wallBase=[213,170,99,62],wallTop=[213,289,99,62];
  cap('wood',wallTop,true);
  const corners=belt(...wallBase);
  for(let i=0;i<8;i++){
    const a=corners[i],b=corners[(i+1)%8],u=unit(sub(b,a)),N=[u[2],0,-u[0]];
    const count=i%4===0?3:1,L=hypot(...sub(b,a))/count;
    const P=(d,y,h=0)=>[a[0]+u[0]*d+N[0]*h,y,a[2]+u[2]*d+N[2]*h];
    rod('brass',a,P(0,296),5.2,5,fine?9:5);
    if(fine){
      for(const y of [177,265,280])rod('gold',P(0,y),P(0,y+7),y===280?6:9,y===280?12:6,8);
      for(let j=0;j<5;j++)stud(P(0,190+j*16,5.6),N,2.1);
    }
    for(let j=0;j<count;j++){
      const center=L*(j+.5),w=.398*L,H=192,m=231;
      const at=(d,y,h=0)=>P(center+d,y,h);
      const arc=seq(fine?12:6,t=>at(-w*cos(t*PI),m+w*sin(t*PI),1.4));
      const shape=[at(-w,H,1.4),...arc,at(w,H,1.4)];
      const line=shape.concat([shape[0]]);
      const room=i%2?-1:count===3?(i===0?j:2-j):i===6?0:2;
      cabin(at,w,H,m,N,shape,room);
      wire('brass',line,4.7);
      if(fine){
        wire('gold',line.map(p=>add(p,N,2)),2.9);
        const bar=room===0||room===2?199:m+3;
        rod('bronze',at(-w,bar,4),at(w,bar,4),1.48,1.48,6);
        const apex=room===0||room===2?m+21:m;
        for(const d of both)rod('brass',at(0,apex,4.8),at(d*w*.683,m+w*.732,4.8),1.6,1.6,6);
        if(room===0||room===2)stud(at(0,apex,4.8),N,3.54);
        rod('gold',at(-w-3,H-1,4),at(w+3,H-1,4),3.7,3.7,6);
        if(j>0)rod('brass',at(-L*.5,172,3),at(-L*.5,290,3),3.8,3.8,8);
        for(const d of both)leaf(at,0,182,w*d*.77,0,4.4,4,1);
        stud(at(0,182,2),N,4);
        if(room<0){
          ball('lamp',at(0,219,3),[7.7,10,7.7],10,6);
          for(const y of [209,229])rod('bronze',at(0,y-1.6,7),at(0,y+1.6,7),6,5,8);
        }
        // Расклёпанная фрамуга и два винта в декоративной накладке.
        for(const d of both){
          const f=at(d*.8*w,182,2);
          rod('brass',f,add(f,N,3),3.7,3.7,6);
          rod('bronze',add(add(f,N,3),up,-2.5),add(add(f,N,3),up,2.5),.85,.85,4);
        }
      }
      rod('bronze',at(0,room<0?H:room===1?m:fine?m+21:m+w*.79,4.8),at(0,m+w,4.8),1.9,1.9,fine?6:4);
      if(room<0)glow(at(0,221,6),44,'gold',i+j);
      else if(!fine)glow(at(0,253,0),24,'gold',i+j);
    }
  }
  loft('brass',[210,284,96,60],[244,294,123,64],[245,300,125,65]);
  loft('red',[245,300,125,65],[211,314,102,58],[175,331,81,41],top);
  // Снег на гондоле огибает восьмигранную крышу. На свесе
  // соседние поперечные сечения разделяют кромку без разрыва шва.
  {
    const profile=fine?[[190,320,89,47],[196,323,94,47],[195,326,94,47],
      [189,330,91,46],[174,335,84,41],[137,340,61,31],[100,342,42,19],[38,342,14,7]]:
      [[193,320,92,47],[194,326,93,47],[174,334,82,41],[114,340,47,24]];
    const rows=profile.map((dims,k)=>{
      const path=belt(...dims);
      return path.flatMap((p,i)=>{
        const cuts=fine?(i%4===0?32:i%2===0?10:7):(i%4===0?6:2);
        const edge=sub(path[(i+1)%8],p);
        return Array.from({length:cuts},(_,j)=>{
          const at=add(p,edge,j/cuts),t=(i+j/cuts)*PI/4;
          const bump=.9*sin(17*t)+1.2*sin(39*t)+.64*cos(83*t);
          const lip=k<4?bump*(1-k*.19):0;
          at[0]+=lip*(at[0]-X)/390;
          at[1]+=lip+.64*sin(at[0]*.15+at[2]*.08)+.61*cos(at[2]*.27);
          at[2]+=lip*at[2]/190;
          return at;
        });
      });
    });
    const n=rows[0].length,last=rows.length-1,uphill=[X,342,0];
    const normals=rows.map((row,i)=>row.map((p,j)=>unit(cross(
      sub(rows[min(i+1,last)][j],rows[max(i-1,0)][j]),
      sub(row[(j+1)%n],row[(j+n-1)%n])))));
    for(let i=1;i<=last;i++)for(let j=0;j<n;j++){
      const k=(j+1)%n,a=rows[i-1],b=rows[i],u=normals[i-1],v=normals[i];
      tri('snow',a[j],b[j],b[k],u[j],v[j],v[k]);
      tri('snow',a[j],b[k],a[k],u[j],v[k],u[k]);
      if(i===last)tri('snow',uphill,b[k],b[j],up,v[k],v[j]);
    }
  }
  if(fine){
    for(const s of both){
      for(let i=-6;i<=6;i++){
        const x=X+i*26;
        wire('brass',[[x,300,s*125],[X+i*24,314,s*103],[X+i*21,329,s*81]],1.85);
      }
    }
  }
  // Леера и точёные стойки открытой палубы.
  for(const height of fine?[173,190,209]:[205]){
    const rail=belt(269,height,136,50);
    wire('brass',[...rail,rail[0]],height<205?2:3.2);
  }
  if(fine)for(const s of both){
    // В тени рубки остаются побольше снега и наледи, на поручнях — тонкие гребни.
    for(const [start,len] of [[579,85],[704,115],[835,58],[937,47]]){
      drift((x,y,z)=>[start+x,210.7+y,136*s+z],len,4.2,3.4,start+s,17);
    }
    for(let i=0;i<5;i++){
      const left=592+i*81+4*s;
      drift((x,y,z)=>[left+x,171+y,124*s+z],68+13*sin(i+s),6+1.6*cos(i+s),10.4,i+s,16);
    }
  }
  const floor=belt(269,171,136,50);
  for(let j=0;j<8;j++){
    const a=floor[j],d=sub(floor[(j+1)%8],a),count=j%4===0?(fine?13:7):j%2===0?5:2;
    for(let k=0;k<count;k++){
      const p=add(a,d,k/count);
      const large=!k||k===count-1;
      rod('brass',p,add(p,up,37),large?3.9:2.1,large?3.6:2,fine?7:4);
      if(fine&&large){
        ball('gold',add(p,up,41),6.5,8,5);
        rod('bronze',p,add(p,up,9),6,4,7);
      }
    }
  }
  // Мостики подвески с опорными башмаками и диагональными растяжками.
  rod('bronze',[X,338,0],[X,363,0],21,28,fine?20:8);
  function stay(mat,a,b,r1,r2,sides){
    rod(mat,a,b,r1,r2,sides);
    if(!fine)return;
    // Зажим ставится ровно в точке пересечения тяги с оболочкой.
    let lo=0,hi=1;
    const d=sub(b,a);
    for(let i=0;i<11;i++){
      const t=(lo+hi)*.5,[x,y,z]=add(a,d,t);
      if(hypot(y-Y,z)<radius(x))hi=t;
      else lo=t;
    }
    const p=add(a,d,lo),N=unit([0,p[1]-Y,p[2]]);
    rod('bronze',add(p,N,-3),add(p,N,4),9+r2,7+r2,10);
    rod('gold',add(p,N,4),add(p,N,6),7+r2,6+r2,10);
    for(const sign of both)stud(add(add(p,N,5.1),axis,sign*(r2+4)),N,2.4);
  }
  for(const d of both)for(const s of both){
    const base=[X+d*202,307,s*65];
    const end=[X+d*239,414,s*98];
    stay('brass',base,end,7,5,fine?10:5);
    stay('gold',base,[X+d*136,403,s*94],4,2.6,fine?8:4);
    rod('bronze',add(base,up,-7),add(base,up,9),16,10,fine?12:5);
    const p=[X+d*216,413,s*116];
    rod('gold',add(base,up,19),p,3.6,2,fine?8:4);
    if(fine){
      rod('bronze',p,add(p,[d,0,s],10),12,8,10);
      wire('gold',[base,[X+d*194,345,s*84],[X+d*185,360,s*86],[X+d*164,368,s*91],
        [X+d*147,380,s*93],[X+d*136,403,s*94]],2.2);
      stay('steel',add(base,up,7),[X-d*68,394,s*75],1.5,1.5,5);
    }
    const l=[X+d*226,326,s*49];
    rod('brass',add(l,up,-32),l,4,2,fine?8:4);
    ball('lamp',l,[8,11,8],fine?9:5,fine?6:3);
    rod('brass',add(l,up,8),add(l,up,15),11,2,fine?9:5);
    glow(l,45,'gold',d+s);
  }
  // Поворотный корпус прожектора с рифлёной оправой.
  const light=242;
  lathe('bronze',[[998,15],[1014,21],[1029,16],[1046,18],[1074,34],[1103,36],[1112,31]],light,0,fine?32:16);
  lathe('brass',[[1083,34],[1087,39],[1092,39],[1094,36],[1104,36],[1106,40],[1114,39],[1118,29]],light,0,fine?32:16);
  ball('lamp',[1114,light,0],[8,30,30],fine?16:8,fine?10:5);
  glow([1121,light,0],121,'gold');glow([1122,light,0],54,'white');
  if(fine)for(let j=0;j<16;j++){
    const a=j*tau/16;
    stud(add([1110,light,0],radial(a),38),radial(a),3);
    rod('gold',add([1043,light,0],radial(a),17),add([1085,light,0],radial(a),36),2,3.7,6);
  }
};
