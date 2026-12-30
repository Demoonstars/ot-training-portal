'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
const dir=path.resolve(__dirname,'../assets/academy');
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const readModule=f=>import('data:text/javascript;base64,'+Buffer.from(f).toString('base64'));
const stories=readModule(read('incident-stories.js')).then(x=>x.stories);
const ids={entry:'ot-intro',office:'ot-program-a',workshop:'ot-program-b',locker:'ot-ppe'};
for(const [scene,course] of Object.entries(ids)){
  const context=vm.createContext({});
  vm.runInContext(read(course+'.js'),context);
  const {sources,lessons}=context.coursePack;
  test(scene+' · материалы разделены по ролям и связаны с доступными уроками',async()=>{
    const s=(await stories)[scene];
    assert.ok(s.title&&s.brief&&s.role&&s.location&&s.outcome&&s.check);
    assert.ok(read('guide.js').includes(s.title));
    assert.equal(s.evidence.length,3);
    assert.equal(new Set(s.evidence.map(f=>f.name)).size,3);
    assert.equal(new Set(s.evidence.map(f=>f.time)).size,3);
    for(const f of s.evidence){
      assert.ok(f.name&&f.source&&f.detail);
      assert.match(f.time,/^(?:[01]\d|2[0-3]):[0-5]\d$/);
      assert.ok(f.time<=s.time);
      assert.ok(lessons[f.lesson-1]);
    }
    assert.ok(lessons[s.lesson-1]);
  });
  test(scene+' · три решения, по три различных варианта с объяснениями и ссылкой',async()=>{
    const s=(await stories)[scene];
    assert.equal(s.decisions.length,3);
    for(const d of [s,...s.decisions]){
      assert.ok(d.clause&&sources[d.ref]);
      const link=new URL(sources[d.ref][1]);
      assert.equal(link.origin,'https://www.consultant.ru');
      assert.ok(!link.username&&!link.password);
    }
    for(const d of s.decisions){
      assert.ok(d.question);
      assert.equal(d.options.length,3);
      for(const row of d.options)assert.ok(row.length===2&&row.every(x=>typeof x==='string'&&x.trim()));
      for(const k of [0,1])assert.equal(new Set(d.options.map(row=>row[k])).size,3);
    }
  });
  test(scene+' · оба сезона, до и после, один общий план и три детали без WebGL',()=>{
    for(const season of ['s','w'])for(let i=0;i<4;i++){
      const load=state=>fs.readFileSync(path.join(dir,'art','ic-'+scene+'-'+season+state+'-'+i+'.webp'));
      const before=load(0),after=load(1);
      for(const b of [before,after]){
        assert.equal(b.toString('ascii',8,12),'WEBP');
        assert.equal(b.readUInt32LE(4),b.length-8);
        assert.ok(b.length<220*1024);
      }
      if(!i)assert.ok(!before.equals(after));
    }
  });
}
test('Состояние расследования восстанавливает только шаг, просмотр и темы ошибок',async()=>{
  const {restore}=await readModule(read('incident.js').replace(/^import .*$/m,'const stories={};'));
  const empty={step:0,bits:0,wrong:0};
  for(const s of [null,'unsafe',{},[],{step:'inspect',bits:-1,wrong:0},{...empty,bits:7},{...empty,step:'finish'},
          {...empty,step:'other'}, {...empty,wrong:8},{...empty,bits:1.75}])assert.deepEqual(restore(s),empty);
  for(const s of [{step:'inspect',bits:5,wrong:1},{step:2,bits:7,wrong:3},{step:'finish',bits:7,wrong:7}]){
    assert.deepEqual(restore({...s,other:'text'}),s);
  }
});
test('Самоподготовка не пишет результаты в сеть и не подгружает 3D до выбора',()=>{
  const src=read('incident.js');
  assert.doesNotMatch(src,/\bfetch\s*\(|sendBeacon|XMLHttpRequest|new WebSocket|localStorage|sessionStorage/);
  assert.match(src,/if\(idle\)usePhoto\(\);else open3d\(\);/);
  assert.doesNotMatch(src,/^import .*volume-/m);
  assert.doesNotMatch(src,/player\.play\(/);
  assert.equal((read('guide.js').match(/import\('\.\/incident\.js/g)||[]).length,1);
});
