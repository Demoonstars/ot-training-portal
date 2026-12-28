'use strict';
// Размеры деталей заданы в одной системе с панорамами. Треугольники объединяем
// по механизму, так что все заклёпки кузова требуют только одного вызова отрисовки.
(()=>{
  const {sin,cos,PI,min,max,sqrt}=Math,tau=2*PI;
  const add=([a,b,c],[x,y,z])=>[a+x,b+y,c+z];
  const sub=([a,b,c],[x,y,z])=>[a-x,b-y,c-z];
  const mul=([a,b,c],d)=>[a*d,b*d,c*d];
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const unit=([a,b,c])=>{const d=1/(sqrt(a*a+b*b+c*c)||1);return [a*d,b*d,c*d];};
  const axes=k=>{
    const i=unit(cross(Math.abs(k[1])<.95?[0,1,0]:[1,0,0],k));
    return [i,cross(k,i)];
  };
  const zero=[0,0,0],cache=new Map();
  function circle(n){
    if(cache.has(n))return cache.get(n);
    const points=Array.from({length:n},(_,i)=>[cos(tau*i/n),sin(tau*i/n)]);
    cache.set(n,points);return points;
  }
  function rotation(r){
    if(!r||!r.some(Boolean))return v=>v;
    const [a,b,c]=r,[i,j,k]=r.map(cos),[u,v,w]=[sin(a),sin(b),sin(c)];
    return ([x,y,z])=>{
      const s=y*i-z*u,t=z*i+y*u,h=x*j+t*v;
      return [h*k-s*w,h*w+s*k,t*j-x*v];
    };
  }
  // baseColor en sRGB, металличность, шероховатость, излучение, фактура
  const swatches={
    shade:['bf5422',.08,.61,.41],wall:['ee9640',.05,.44,.49],
    red:['a31320',.31,.24,0,1],wine:['570e19',.26,.27,0,1],scarlet:['d62019',.33,.23,0,1],
    brass:['e9ad54',.87,.27,0,2],gold:['ffca68',.91,.21,0,2],bronze:['ab6836',.81,.32,0,2],
    copper:['dd8245',.88,.28,0,2],steel:['929eac',.79,.31,0,2],silver:['dae1e2',.89,.2,0,2],
    iron:['404657',.72,.35,0,2],black:['191c28',.3,.36],rubber:['11121a',.04,.68],
    window:['ffb24c',.06,.16,.84,3],glass:['284661',.48,.09,0,3],
    lamp:['ffe6a1',.03,.15,2.4,3],led:['ff3113',.21,.2,1.9,3],
    pearl:['efebd7',.3,.26,0,1],pine:['144a38',.02,.52],ivory:['ffeac4',.16,.31],
    firDeep:['0b3229',0,.75,0,6],firMid:['1c5745',0,.62,0,6],firTip:['397959',0,.52,0,6],
    firSilver:['588374',0,.56,0,6],firIce:['a6c5c6',0,.53,0,6],
    ruby:['b01721',.47,.135,0,7],peacock:['09546a',.51,.12,0,8],
    champagne:['ffd989',.78,.18,0,9],porcelain:['ece8d6',.21,.17,0,7],
    snow:['e1ecff',.02,.67,0,4],wood:['794127',.04,.49,0,5]
  };
  function material(name){
    // Для костюмов необязательный суффикс указывает класс ткани.
    const [rgb,m,r,e=0,f=0]=swatches[name]||[name.slice(1,7),.18,.37,0,Number(name.slice(8))||0];
    const c=parseInt(rgb,16);
    return [c>>16,(c>>8)&255,c&255,Math.round(r*255),Math.round(255*m),Math.round(e*85),f,255];
  }
  // В рабочем потоке дальний план и портреты упаковываются раздельно.
  // При экспорте кадров можно собрать сразу всю сцену с подробными лицами.
  globalThis.ebMiniMesh=(kind,fine,distant=false,castOnly=false)=>{
    const groups=new Map(),lights=[],materials=new Map();
    const slices=4096*6;
    let group,last,color,bone=-1;
    // У персонажей свободный байт четвёртого атрибута хранит номер сустава.
    const castStarts=[];
    function joint(index){
      bone=index;
      if(index%8===0)castStarts.push(group.size/6);
    }
    function part(id,pivot=zero){
      if(!groups.has(id))groups.set(id,{id,pivot,chunks:[],size:0});
      group=groups.get(id);
    }
    part('body');
    function point(v,n){
      let j=group.size%slices;
      if(j===0){
        const f=group.f=new Float32Array(slices);
        group.b=new Uint8Array(f.buffer);
        group.chunks.push(f);
      }
      const {f,b}=group;
      f[j++]=v[0];f[j++]=v[1];f[j++]=v[2];
      j*=4;
      b[j++]=128+127*n[0]+.5;b[j++]=128+127*n[1]+.5;b[j++]=128+127*n[2]+.5;
      b[j++]=n[3]===1?255:0;
      b.set(color,j);
      if(bone>=0){
        b[j+7]=bone;
        // Свойства поверхности салона не требуют металлического покрытия.
        // В тех же 24 байтах размещаем UV и величину смещения века.
        if(n.length>4){b[j-1]=n[6];b[j+3]=n[3];b[j+4]=n[4];b[j+5]=n[5];}
        // Для роговицы нужны и локальные координаты блика, и адрес на общем атласе.
        if(n.length>8){b[j]=n[7];b[j+1]=n[8];}
      }
      group.size+=6;
    }
    function tri(mat,a,b,c,na,nb,nc){
      if(mat!==last){
        if(!materials.has(mat))materials.set(mat,new Uint8Array(material(mat)));
        last=mat;color=materials.get(mat);
      }
      if(!na)na=unit(cross(sub(b,a),sub(c,a)));
      point(a,na);point(b,nb||na);point(c,nc||na);
    }
    function quad(mat,a,b,c,d,na,nb,nc,nd){
      tri(mat,a,b,c,na,nb,nc);tri(mat,a,c,d,na,nc,nd);
    }
    function join(mat,a,b,flat=false){
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length;
        const [p,r]=a[j],[q,s]=a[k],[u,v]=b[k],[w,z]=b[j];
        if(flat)quad(mat,p,q,u,w);else quad(mat,p,q,u,w,r,s,v,z);
      }
    }
    function box(mat,p,dimensions,r=0,angles){
      const h=mul(dimensions,.5),rot=rotation(angles);
      r=min(r,...h.map(x=>x*.99));
      const curved=r>0;
      const cuts=h.map(x=>curved?[-x,r-x,x-r,x]:[-x,x]);
      for(let i=0;i<3;i++)for(const sign of [-1,1]){
        const a=(i+1)%3,b=(i+2)%3;
        let row;
        for(const y of cuts[b]){
          const next=[];
          for(const x of cuts[a]){
            const v=[0,0,0];v[i]=sign*h[i];v[a]=x;v[b]=y;
            let n=[0,0,0];n[i]=sign;
            if(curved){
              const near=v.map((t,k)=>max(r-h[k],min(h[k]-r,t)));
              n=unit(sub(v,near));
              next.push([add(p,rot(add(near,mul(n,r)))),rot(n)]);
            }else next.push([add(p,rot(v)),rot(n)]);
          }
          if(row)for(let k=1;k<next.length;k++){
            const [m,n]=row[k-1],[u,v]=row[k],[d,e]=next[k],[f,g]=next[k-1];
            if(sign>0)quad(mat,m,u,d,f,n,v,e,g);else quad(mat,m,f,d,u,n,g,e,v);
          }
          row=next;
        }
      }
    }
    function ball(mat,p,r,segments=12,rings=8,angles){
      const [x,y,z]=typeof r==='number'?[r,r,r]:r,rot=rotation(angles);
      let prev;
      for(let j=0;j<=rings;j++){
        const t=PI*j/rings-PI/2,s=sin(t),c=cos(t);
        const row=circle(segments).map(([a,b])=>{
          const u=a*c,w=-b*c;
          return [add(p,rot([u*x,s*y,w*z])),rot(unit([u/x,s/y,w/z]))];
        });
        // На обоих полюсах у сектора только три уникальные вершины.
        if(j===1||j===rings){
          for(let t=0;t<segments;t++){
            const k=(t+1)%segments;
            const [a,u]=prev[t],[b,v]=prev[k],[c,w]=row[k],[d,r]=row[t];
            if(j===1)tri(mat,a,c,d,u,w,r);else tri(mat,a,b,c,u,v,w);
          }
        }else if(prev)join(mat,prev,row);
        prev=row;
      }
    }
    function rod(mat,a,b,r1,r2=r1,segments=10,caps=3){
      const d=sub(b,a),len=Math.hypot(...d);
      if(!len)return;
      const k=mul(d,1/len),[i,j]=axes(k),taper=mul(k,(r1-r2)/len);
      const head=[],tail=[];
      for(const [x,y] of circle(segments)){
        const v=add(mul(i,x),mul(j,y)),n=unit(add(v,taper));
        head.push([add(a,mul(v,r1)),n]);tail.push([add(b,mul(v,r2)),n]);
      }
      join(mat,head,tail,segments<=6);
      for(let n=2;n<segments;n++){
        if(r1&&(caps&1))tri(mat,head[0][0],head[n][0],head[n-1][0]);
        if(r2&&(caps&2))tri(mat,tail[0][0],tail[n-1][0],tail[n][0]);
      }
    }
    function pipe(mat,run,r,segments=8){
      for(let j=1;j<run.length;j++)rod(mat,run[j-1],run[j],r,r,segments);
    }
    function torus(mat,p,axis,R,r,segments=24,tube=6){
      const k=unit(axis),[i,j]=axes(k);
      const rings=circle(segments).map(([a,b])=>{
        const dir=add(mul(i,a),mul(j,b)),at=add(p,mul(dir,R));
        return circle(tube).map(([u,v])=>{
          const n=add(mul(dir,u),mul(k,v));
          return [add(at,mul(n,r)),n];
        });
      });
      for(let j=0;j<segments;j++)join(mat,rings[(j+1)%segments],rings[j]);
    }
    function lathe(mat,profile,y,z,segments=32,faceted=false){
      let prev;
      for(let i=0;i<profile.length;i++){
        const [x,r]=profile[i],[a,b]=profile[max(i-1,0)],[c,d]=profile[min(i+1,profile.length-1)];
        const row=circle(segments).map(([s,t])=>[[x,y+s*r,z+t*r],unit([b-d,s*(c-a),t*(c-a)])]);
        if(prev)join(mat,prev,row,faceted);
        prev=row;
      }
    }
    // Отсечение ушей для произвольных плоских профилей (оперение, кронштейны).
    function prism(mat,polygon,lo,hi){
      const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      const points=polygon.filter((p,i)=>{const q=polygon[(i+1)%polygon.length];return p[0]!==q[0]||p[1]!==q[1];});
      const area=points.reduce((s,p,i)=>s+turn([0,0],p,points[(i+1)%points.length]),0);
      if(area<0)points.reverse();
      const p=points.map(([x,y])=>[x,y,lo]),q=points.map(([x,y])=>[x,y,hi]);
      for(let i=0;i<p.length;i++){
        const j=(i+1)%p.length;quad(mat,p[i],p[j],q[j],q[i]);
      }
      const edge=p.map((_,i)=>i);
      while(edge.length>2){
        const n=edge.length;
        let cut=false;
        for(let i=0;i<n;i++){
          const a=edge[(i+n-1)%n],b=edge[i],c=edge[(i+1)%n];
          if(turn(p[a],p[b],p[c])<1e-8)continue;
          if(edge.some(k=>k!==a&&k!==b&&k!==c&&turn(p[a],p[b],p[k])>0&&turn(p[b],p[c],p[k])>0&&turn(p[c],p[a],p[k])>0))continue;
          tri(mat,q[a],q[b],q[c]);tri(mat,p[c],p[b],p[a]);edge.splice(i,1);cut=true;break;
        }
        if(!cut)break;
      }
    }
    function glow(p,r,hue='gold',phase=0){lights.push({p,r,hue,phase,id:group.id});}
    // Слежавшийся снег на узкой полке. У насыпи отдельные склоны и гребень,
    // ширина и толщина не повторяются по длине. Концы сходят под поверхность.
    function drift(at,length,rise,width,seed=0,steps=10){
      if(!fine)return;
      const rows=[];
      for(let i=0;i<=steps;i++){
        const u=i/steps,x=length*u;
        const fade=min(1,sqrt(max(0,u*(1-u)*7)));
        const h=rise*(.83+.14*sin(x*.28+seed)+.12*sin(x*.94+3.1*seed)) * fade;
        const z=width*(.94+.14*cos(x*.61+seed))*fade;
        const crest=width*.18*sin(x*.38+seed);
        const row=[[-1.02,-.16],[-.67,.57],[-.07,1],[.55,.76],[1,.08],[1.03,-.21]];
        rows.push(row.map(([a,b])=>at(x,h*b-.07*rise,crest+a*(.04+z))));
      }
      const normals=rows.map((row,i)=>row.map((p,j)=>{
        const along=sub(rows[min(steps,i+1)][j],rows[max(0,i-1)][j]);
        const across=sub(row[min(row.length-1,j+1)],row[max(0,j-1)]);
        const n=unit(cross(across,along));
        return n[1]<0?mul(n,-1):n;
      }));
      for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
        const a=rows[i-1],b=rows[i],u=normals[i-1],v=normals[i];
        quad('snow',a[j-1],a[j],b[j],b[j-1],u[j-1],u[j],v[j],v[j-1]);
      }
    }
    const api={fine,drift,box,ball,rod,pipe,torus,lathe,prism,part,glow,tri};
    let actors=[];
    if(kind==='spruce')globalThis.ebMiniSpruce(api);
    else{
      if(!castOnly){
        if(kind==='air')globalThis.ebMiniAir(api);
        else{globalThis.ebMiniTrain(api);globalThis.ebMiniBogie(api);}
      }
      part('salon');
      actors=globalThis.ebMiniCast({...api,joint,distant},kind==='air');
      group.starts=new Uint32Array([...castStarts,group.size/6]);
    }
    let triangles=0;
    for(const [k,g] of groups){
      if(!g.size){groups.delete(k);continue;}
      g.chunks[g.chunks.length-1]=g.f.subarray(0,g.size%slices||slices);
      g.count=g.size/6;triangles+=g.count/3;delete g.f;delete g.b;
    }
    return {groups,lights,triangles,actors};
  };
  // Переиспользуем только побитно одинаковые вершины внутри одного буфера.
  // Совпадения координат мало: у шва могут отличаться нормаль, краска или сустав.
  // Заодно собираем границы участков для отсечения на крупных планах.
  globalThis.ebMiniPack=model=>{
    if(model.indices)return model;
    const groups=model.groups,lookup=new Uint16Array(8192);
    const total=model.triangles*3-(groups.get('canopy')?.count||0);
    const indices=model.triangles*3<65535?new Uint16Array(total):new Uint32Array(total);
    let at=0,base=0;
    for(const g of groups.values()){
      const id=g.id,indexed=id!=='canopy';
      // Большая часть игл состоит из одной грани. Их лучше оставить без индекса.
      g.indexed=indexed;
      g.start=indexed?at:base;
      const fixed=['body','canopy','coach','cab','track'].includes(id);
      const moving=id.startsWith('bauble');
      const span=fixed?2304:g.count;
      if(fixed||moving)g.bounds=new Float32Array(6*Math.ceil(g.count/span));
      let lowX,lowY,lowZ,hiX,hiY,hiZ,read=0,limit=0,k=0;
      const pad=moving?32:groups.has('canopy')?16:3;
      for(let j=0;j<g.chunks.length;j++){
        const f=g.chunks[j],u=new Uint32Array(f.buffer,f.byteOffset,f.length);
        if(indexed)lookup.fill(0);
        let used=0;
        for(let i=0;i<f.length;i+=6){
          if(g.bounds){
            const x=f[i],y=f[i+1],z=f[i+2];
            if(read===limit){
              limit=min(read+span,g.count);lowX=hiX=x;lowY=hiY=y;lowZ=hiZ=z;
            }else{
              lowX=min(lowX,x);lowY=min(lowY,y);lowZ=min(lowZ,z);
              hiX=max(hiX,x);hiY=max(hiY,y);hiZ=max(hiZ,z);
            }
            if(++read===limit){
              const b=g.bounds;
              b[k++]=(lowX+hiX)*.5;b[k++]=(lowY+hiY)*.5;b[k++]=(lowZ+hiZ)*.5;
              b[k++]=pad+(hiX-lowX)*.5;b[k++]=pad+(hiY-lowY)*.5;b[k++]=pad+(hiZ-lowZ)*.5;
            }
          }
          if(!indexed)continue;
          const h=Math.imul(u[i],31)^Math.imul(u[i+1],131)^Math.imul(u[i+2],717)^u[i+3]^u[i+4];
          let slot=Math.imul(h^(h>>>16),0x9e3779b1)>>>19;
          while(lookup[slot]){
            const a=(lookup[slot]-1)*6;
            if(u[a]===u[i]&&u[a+1]===u[i+1]&&u[a+2]===u[i+2]&&u[a+3]===u[i+3]&&u[a+4]===u[i+4]&&u[a+5]===u[i+5])break;
            slot=(slot+1)&8191;
          }
          if(!lookup[slot]){
            const a=used*6;lookup[slot]=++used;
            if(a!==i)for(let q=0;q<6;q++)u[a+q]=u[i+q];
          }
          indices[at++]=base+lookup[slot]-1;
        }
        if(indexed)g.chunks[j]=f.subarray(0,used*6);
        base+=g.chunks[j].length/6;
      }
    }
    // Ориентируемся на фактическое число вершин после уплотнения.
    model.indices=base<=65535&&indices.BYTES_PER_ELEMENT===4?new Uint16Array(indices):indices;
    model.vertices=base;
    return model;
  };
})();

// Этот же файл служит точкой входа выделенного потока. Набор загружаемых
// модулей фиксирован. Передаём владение буферами без копирования всей модели.
if(typeof importScripts==='function'&&typeof window==='undefined'){
  self.onmessage=({data:{air,fine,tree,castOnly=false}})=>{
    if(tree)importScripts('mini-spruce.js?v=261229b');
    else{
      importScripts('mini-cast.js?v=261230d');
      if(!castOnly){
        if(air)importScripts('mini-air.js?v=261229a');
        else importScripts('mini-train.js?v=261230d','mini-bogie.js?v=261230d');
      }
    }
    const model=self.ebMiniMesh(tree?'spruce':air?'air':'train',fine,!tree&&!castOnly,castOnly);
    self.ebMiniPack(model);
    const buffers=[model.indices.buffer];
    for(const part of model.groups.values())for(const chunk of part.chunks)buffers.push(chunk.buffer);
    self.postMessage(model,buffers);
    self.close();
  };
}
