'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const part of ['mesh','bogie','air','train','cast','pose','spruce'])require('../assets/eb/mini-'+part+'.js');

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
    assert.ok(triangles>0&&triangles<(fine?210000:40000));
    assert.ok(lights.length>0&&lights.every(({p,id,r})=>groups.has(id)&&p.every(Number.isFinite)&&r>0));
    assert.ok(groups.has('salon'));
    assert.equal(actors.length,kind==='train'?9:4);
    assert.ok(actors.length*8<=72,'Лимит матриц вершинного шейдера');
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
      assert.ok(groups.has('pane-cab')&&groups.has('pane-coach'));
      assert.equal([...groups.keys()].filter(k=>k.startsWith('wheel')).length,10);
    }else{
      assert.ok(groups.has('propeller'));
      assert.ok(groups.has('helm-near')&&groups.has('helm-far'));
      assert.equal(groups.has('pane-air'),fine,'Отдельное стекло рубки только в полной модели');
    }
  });
}

for(const kind of ['train','air']){
  test('Зимняя сцена · '+kind+' · движение суставов и пауза',()=>{
    const {actors}=globalThis.ebMiniMesh(kind,false);
    const pose=globalThis.ebMiniPose(actors);
    const rest=pose(0).slice();
    assert.notDeepEqual(pose(2.44),rest);
    for(let i=0;i<600;i++){
      const time=i/20,m=pose(time);
      if(!m.every(Number.isFinite))assert.fail('Ошибка координат на секунде '+time);
      for(let j=0;j<actors.length;j++){
        const {k,job,side}=actors[j];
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
  });
}
