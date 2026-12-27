'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const part of ['mesh','bogie','air','train'])require('../assets/eb/mini-'+part+'.js');

for(const kind of ['train','air'])for(const fine of [true,false]){
  test('Зимняя сцена · '+kind+(fine?' · полная сетка':' · экономный режим'),()=>{
    const {triangles,groups,lights}=globalThis.ebMiniMesh(kind,fine);
    assert.ok(triangles>0&&triangles<(fine?210000:40000));
    assert.ok(lights.length>0&&lights.every(({p,id,r})=>groups.has(id)&&p.every(Number.isFinite)&&r>0));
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
      assert.equal(groups.has('pane-air'),fine,'Отдельное стекло рубки только в полной модели');
    }
  });
}
