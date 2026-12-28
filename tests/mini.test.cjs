'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
for(const part of ['mesh','bogie','air','train','cast','pose','spruce'])require('../assets/eb/mini-'+part+'.js');

test('Бюджет загрузки текстур каждого транспорта с учётом панорамы',()=>{
  const bytes=name=>{
    const data=fs.readFileSync(path.join(__dirname,'../assets/eb/mini-'+name+'.webp'));
    assert.equal(data.toString('ascii',8,12),'WEBP');
    return data.length;
  };
  for(const kind of ['train','air']){
    const base=bytes('faces-'+kind+'-lite'),train=kind==='train';
    assert.ok(base<=(train?17000:8000));
    assert.ok(base+bytes('faces-'+kind)+bytes('fibres-lite')<(train?125000:61000));
    assert.ok(base+bytes('portrait-'+kind)+bytes('fibres')<(train?350000:220000));
  }
});

for(const fine of [true,false]){
  test('Новогодняя ель · '+(fine?'полная сетка':'облегчённая сетка'),()=>{
    const {triangles,groups,lights,actors}=globalThis.ebMiniMesh('spruce',fine);
    assert.ok(triangles<(fine?290000:47000));
    assert.equal(actors.length,0);
    assert.ok(lights.length>60&&lights.every(({p,id,r})=>groups.has(id)&&p.every(Number.isFinite)&&r>0));
    let vertices=0,foliage=0,pendants=0;
    for(const {id,count,chunks,pivot} of groups.values()){
      if(id.startsWith('bauble')){
        pendants++;
        assert.ok(pivot.every(Number.isFinite)&&pivot[1]>0);
      }
      assert.equal(count%3,0);
      for(const chunk of chunks){
        const bytes=new Uint8Array(chunk.buffer,chunk.byteOffset,chunk.byteLength);
        for(let i=0;i<chunk.length;i+=6){
          if(!Number.isFinite(chunk[i]+chunk[i+1]+chunk[i+2]))assert.fail('Координаты '+id);
          if(bytes[4*i+22]===6)foliage++;
          vertices++;
        }
      }
    }
    assert.ok(foliage/3>(fine?120000:22000));
    assert.equal(vertices,triangles*3);
    assert.ok(pendants>=30,'У каждой игрушки отдельный подвес');
  });
}

for(const kind of ['train','air'])for(const fine of [true,false]){
  test('Зимняя сцена · '+kind+(fine?' · полная сетка':' · экономный режим'),()=>{
    const {triangles,groups,lights,actors}=globalThis.ebMiniMesh(kind,fine);
    // Суммарная детализация экспортного кадра. Для обложки и портретов
    // в браузере ниже проверяем раздельные, более строгие ограничения.
    assert.ok(triangles>0&&triangles<(kind==='train'?(fine?373000:55000):(fine?195000:30000)));
    assert.ok(lights.length>0&&lights.every(({p,id,r})=>groups.has(id)&&p.every(Number.isFinite)&&r>0));
    assert.ok(groups.has('salon'));
    const cast=groups.get('salon'),{starts}=cast;
    assert.equal(starts.length,actors.length+1);
    assert.equal(starts[0],0);
    assert.equal(starts.at(-1),cast.count);
    const features=actors.map(()=>new Set());
    const strands=actors.map(()=>new Set());
    const profile=actors.map(()=>({nose:0,eye:0,brow:0}));
    let pos=0,who=0;
    for(const chunk of cast.chunks){
      const b=new Uint8Array(chunk.buffer,chunk.byteOffset,chunk.byteLength);
      for(let j=0;j<b.length;j+=24,pos++){
        if(pos===starts[who+1])who++;
        assert.equal(Math.floor(b[j+23]/8),who,'Граница отсечения разрезала фигуру');
        const x=chunk[j/4],y=chunk[j/4+1],z=chunk[j/4+2],p=profile[who];
        if(fine&&b[j+22]===11&&b[j+15]>=227&&b[j+15]<=248){
          strands[who].add(b[j+21]);
        }
        if(b[j+22]===19){
          assert.ok(b[j+16]&&b[j+17]&&b[j+16]<255&&b[j+17]<255);
          features[who].add(z>0?'left':'right');
          p.eye=Math.max(p.eye,x);
        }
        if(b[j+22]===10||b[j+22]===17){
          if(y>2.32&&y<2.5)p.nose=Math.max(p.nose,x);
          if(y>3.87&&y<4.2&&Math.abs(z)>.72)p.brow=Math.max(p.brow,x);
          assert.ok(b[j+19]>0&&b[j+19]<255&&b[j+20]>0&&b[j+20]<255,'Край текстуры');
          features[who].add(b[j+22]);
          if(b[j+21]<127)features[who].add('lid');
        }
      }
    }
    for(const f of features)assert.deepEqual(f,new Set([10,17,'lid','left','right']));
    if(fine)for(const flow of strands)assert.ok(flow.size>8,'Разные направления тонких волосков');
    for(const {nose,eye,brow} of profile){
      assert.ok(nose>eye+.61&&brow>eye+.075,'Глазницы должны находиться за надбровными дугами');
    }
    assert.equal(actors.length,kind==='train'?10:4);
    assert.ok(actors.length*8<=80,'Лимит матриц вершинного шейдера');
    let vertices=0,snow=0;
    for(const {id,count,chunks} of groups.values()){
      const pane=id.startsWith('pane-');
      let rim=false,center=false,size=0;
      for(const chunk of chunks){
        const bytes=new Uint8Array(chunk.buffer,chunk.byteOffset,chunk.byteLength);
        size+=chunk.length/6;
        for(let i=0;i<chunk.length;i+=6){
          if(!Number.isFinite(chunk[i]+chunk[i+1]+chunk[i+2]))assert.fail('Координаты '+id);
          const kind=bytes[4*i+22];
          if(kind===4)snow++;
          if(id==='salon'&&bytes[4*i+23]>=actors.length*8)assert.fail('Неизвестный сустав');
          if(pane){
            if(kind!==3)assert.fail('В прозрачном проходе допустимо только стекло');
            if(bytes[4*i+15])rim=true;else center=true;
          }
        }
      }
      assert.equal(size,count);
      assert.equal(count%3,0);
      if(pane)assert.ok(rim&&center,'У окна есть прозрачный центр и обмерзающая кромка');
      vertices+=count;
    }
    assert.equal(vertices,triangles*3);
    assert.ok(snow>100,'Снег должен сохранять рельеф');
    if(kind==='train'){
      assert.equal(actors.filter(a=>a.job==='frost').length,1);
      const glass=groups.get('pane-cab');
      for(const chunk of glass.chunks)for(let q=0;q<chunk.length;q+=6){
        if(chunk[q+2]>50&&Math.abs(chunk[q]-98)<12&&Math.abs(chunk[q+1]-114)<15)assert.fail('Окно машиниста должно быть открыто');
      }
      assert.ok(groups.has('pane-cab')&&groups.has('pane-coach'));
      assert.equal([...groups.keys()].filter(k=>k.startsWith('wheel')).length,10);
    }else{
      assert.ok(groups.has('propeller'));
      assert.ok(groups.has('helm-near')&&groups.has('helm-far'));
      assert.equal(groups.has('pane-air'),fine,'Отдельное стекло рубки только в полной модели');
    }
  });
}

for(const kind of ['train','air'])for(const fine of [true,false]){
  test('Раздельная сборка панорамы и портретов · '+kind+(fine?' · обычная':' · лёгкая'),()=>{
    const far=ebMiniPack(ebMiniMesh(kind,fine,true)),close=ebMiniPack(ebMiniMesh(kind,fine,false,true));
    const train=kind==='train',salon=far.groups.get('salon');
    assert.ok(far.triangles<(train?(fine?190000:44500):(fine?150000:25000)));
    assert.ok(salon.count/3<(train?9200:4000));
    assert.deepEqual([...close.groups.keys()],['salon']);
    assert.deepEqual(far.actors,close.actors);
    assert.ok(close.triangles<(train?(fine?194000:20700):(fine?49000:8900)));
    for(const scene of [far,close]){
      const group=scene.groups.get('salon');
      assert.equal(group.starts.length,scene.actors.length+1);
      assert.equal(group.starts.at(-1),group.count);
      assert.ok(group.starts.every((a,i,s)=>!i||a>s[i-1]));
      if(!fine)assert.ok(scene.indices instanceof Uint16Array);
      for(const i of scene.indices)if(i>=scene.vertices)assert.fail('Индекс вне буфера');
    }
    const size=m=>m.vertices*24+m.indices.byteLength;
    if(fine)assert.ok(size(close)<(train?6550000:1200000));
    else assert.ok(size(far)+size(close)<(train?2200000:890000));
  });
}

// Сверяем каждое число включая упакованные нормали и номера суставов.
// Локальная таблица индексов не должна склеивать грани на швах.
for(const kind of ['train','air','spruce'])for(const fine of [true,false]){
  test('Геометрия после уплотнения · '+kind+(fine?' · полная':' · лёгкая'),()=>{
    const mesh=globalThis.ebMiniMesh(kind,fine);
    const raw=Buffer.concat([...mesh.groups.values()].flatMap(g=>g.chunks.map(c=>Buffer.from(c.buffer,c.byteOffset,c.byteLength))));
    globalThis.ebMiniPack(mesh);
    const packed=Buffer.concat([...mesh.groups.values()].flatMap(g=>g.chunks.map(c=>Buffer.from(c.buffer,c.byteOffset,c.byteLength))));
    assert.equal(packed.length,mesh.vertices*24);
    assert.ok(packed.length+mesh.indices.byteLength<raw.length*.91);
    let k=0;
    for(const g of mesh.groups.values()){
      for(let i=0;i<g.count;i++,k++){
        const idx=g.indexed?mesh.indices[g.start+i]:g.start+i;
        if(raw.compare(packed,idx*24,idx*24+24,k*24,k*24+24))assert.fail(g.id+' · '+i);
        if(g.bounds){
          const a=g.bounds.length===6?0:Math.floor(i/2304)*6;
          for(let axis=0;axis<3;axis++){
            const v=raw.readFloatLE(k*24+4*axis);
            if(!(Math.abs(v-g.bounds[a+axis])<=g.bounds[a+3+axis]))assert.fail('Рамка '+g.id);
          }
        }
      }
    }
    assert.equal(k*24,raw.length);
  });
}

for(const kind of ['train','air']){
  test('Инерция волос при поворотах · '+kind,()=>{
    const {actors}=globalThis.ebMiniMesh(kind,false);
    const pose=globalThis.ebMiniPose(actors);
    const last=new Int16Array(2*actors.length),peak=new Int16Array(actors.length);
    for(let i=0;i<60*24;i++){
      pose(i/60);
      for(let j=0;j<actors.length;j++)for(let axis=0;axis<2;axis++){
        const k=2*j+axis,v=((pose.intent[j]>>>(16+8*axis))&255)-128;
        assert.ok(Math.abs(v)<=110);
        if(i)assert.ok(Math.abs(last[k]-v)<20,'Скачок на стыке жестов');
        last[k]=v;peak[j]=Math.max(peak[j],Math.abs(v));
      }
    }
    assert.ok(peak.every(x=>x>0),'Все причёски реагируют на движение');
  });
  test('Зимняя сцена · '+kind+' · движение суставов и пауза',()=>{
    const {actors}=globalThis.ebMiniMesh(kind,false);
    const pose=globalThis.ebMiniPose(actors);
    const rest=pose(0).slice();
    const restingFace=pose.expression.slice(),intent=pose.intent.slice();
    const eyeShift=actors.map(()=>false);
    assert.notDeepEqual(pose(2.44),rest);
    for(let i=0;i<600;i++){
      const time=i/20,m=pose(time);
      if(!m.every(Number.isFinite))assert.fail('Ошибка координат на секунде '+time);
      for(let j=0;j<actors.length;j++){
        const {k,job,side}=actors[j];
        if(((intent[j]^pose.intent[j])&65535)!==0)eyeShift[j]=true;
        const follow=(bone,next,len)=>{
          const a=(j*8+bone)*12,b=(j*8+next)*12;
          const d=Math.hypot(m[a+3]-m[b+3],m[a+7]-m[b+7],m[a+11]-m[b+11]);
          assert.ok(Math.abs(d-len*k)<.001,'Длина руки меняется');
        };
        for(const arm of [2,5]){
          follow(arm,arm+1,7.47);follow(arm+1,arm+2,6.4);
        }
        if(job==='helm'){
          const p=(j*8+4)*12,a=globalThis.ebMiniHelm(time,side);
          const x=m[p]+m[p+3],y=m[p+4]+m[p+7];
          assert.ok(Math.hypot(x-890.66667+16*Math.sin(a),y-210-16*Math.cos(a))<.2,'Ладонь оторвалась от спицы');
        }
      }
    }
    assert.deepEqual(pose(0),rest,'Остановка и возврат не накапливают смещение');
    assert.deepEqual(pose.expression,restingFace);
    assert.deepEqual(pose.intent,intent);
    assert.ok(eyeShift.every(Boolean),'Перевод взгляда у каждого персонажа');
  });
}

test('У каждого персонажа свой ритм, разговор по очереди, Дед Мороз подмигивает',()=>{
  const {actors}=globalThis.ebMiniMesh('train',false);
  const pose=globalThis.ebMiniPose(actors);
  const speech=actors.map(()=>0),blink=actors.map(()=>0);
  for(let f=0;f<500;f++){
    pose(f/30);
    for(let i=0;i<actors.length;i++){
      const state=pose.expression[i];
      if((state&255)>210)blink[i]++;
      if(((state>>>16)&255)>100)speech[i]++;
    }
    assert.ok(![2,3].every(i=>((pose.expression[i]>>>16)&255)>100));
  }
  assert.ok(blink.every(Boolean)&&speech[2]>0&&speech[3]>0);
  pose(1.72);
  const frost=pose.expression[9];
  assert.ok((frost&255)>220&&((frost>>>8)&255)<20);
});
