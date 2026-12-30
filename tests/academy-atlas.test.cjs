'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const {prepare,search,titles}=require('../assets/academy/atlas.js');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../assets/'+f+'.js'),'utf8');
const run=(file,c={})=>{vm.runInNewContext(read(file),c,{filename:file});return c;};
const catalog=run('academy/subjects').academyTopics;
const rows=prepare(catalog);
const match=q=>search(rows,q).map(row=>row.t.id+'#lesson-'+row.n);

test('Поиск охватывает все 12 программ и не содержит посторонних направлений',()=>{
  assert.equal(catalog.length,12);
  assert.deepEqual(Object.keys(titles),Array.from(catalog,t=>t.id));
  assert.equal(rows.length,131);
});
for(const {id,title} of catalog){
  test(id+' · каждый заголовок совпадает с исходным уроком и ведёт на его номер',()=>{
    const ctx={};
    if(id==='aid')run('aid/lessons',ctx);
    const pack=run('academy/'+id,ctx).coursePack;
    assert.deepEqual(titles[id],Array.from(pack.lessons,l=>l.title));
    const hits=match(title);
    assert.ok(hits[0].startsWith(id+'#lesson-'));
    for(const [i,l] of pack.lessons.entries()){
      const target=id+'#lesson-'+(i+1);
      assert.ok(hits.includes(target),target);
      assert.equal(match(l.title)[0],target,l.title);
    }
  });
}
test('Похожие аббревиатуры, разные программы и номера экстренных служб',()=>{
  assert.equal(match('соут')[0],'ot-program-a#lesson-4');
  assert.equal(match('СУОТ')[0],'ot-program-a#lesson-11');
  assert.equal(match('СИЗ').length,13);
  assert.equal(match('программа А').length,11);
  assert.equal(match('программа Б')[0],'ot-program-b#lesson-1');
  assert.equal(match('ГО и ЧС').length,10);
  assert.equal(match('112').length,3);
  assert.deepEqual(match('113'),[]);
});
test('Разговорные запросы и опечатки с удалением, заменой и перестановкой',()=>{
  for(const [q,target] of [
    ['ЧТО ДЕЛАТЬ ЕСЛИ МЕНЯ ШИБАНУЛО ТОКОМ','aid#lesson-11'],
    ['нет дыхания','aid#lesson-6'],['человек не дышит','aid#lesson-6'],
    ['сердечно-лёгочная реанимация','aid#lesson-6'],['подавился','aid#lesson-8'],
    ['кровотичение','aid#lesson-3'],['кровотечние','aid#lesson-3'],
    ['кровотчеение','aid#lesson-3'],['кровотечениее','aid#lesson-3'],
    ['беспилотник','drone#lesson-1'],['турникет','ot-intro#lesson-2'],
    ['спецоценка','ot-program-a#lesson-4'],['шлагбаум','ot-intro#lesson-2'],
    ['эвакуацыя','go#lesson-7'],['огнетушитель','fire-place#lesson-4'],
    ['каска','ot-ppe#lesson-4'],['станок','ot-program-b#lesson-5']
  ])assert.equal(match(q)[0],target,q);
});
test('Запросы ограничены, результаты уникальны, внешних запросов и записи нет',()=>{
  for(const q of ['', '  ', '!', 'А', '<script>alert(1)</script>', 'x'.repeat(10000)])assert.deepEqual(match(q),[]);
  for(const q of ['СИЗ','эвакуация','СЛР','вводный','тревога','СИЗ СИЗ']){
    const found=match(q);assert.ok(found.length);assert.equal(new Set(found).size,found.length);
  }
  assert.doesNotMatch(read('academy/atlas'),/innerHTML|insertAdjacentHTML|fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/);
});
