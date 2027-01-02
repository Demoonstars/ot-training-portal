'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),test=require('node:test');
const src=path.resolve(__dirname,'../assets/academy');
const {sources,stops}=require(path.join(src,'shift-board.js'));
const {titles}=require(path.join(src,'atlas.js'));
test('Практикум смены · в маршруте четыре программы ОТ, у каждой два решения на повтор',()=>{
  assert.deepEqual(stops.map(s=>s.id),['ot-intro','ot-program-a','ot-ppe','ot-program-b']);
  assert.equal(new Set(stops.flatMap(s=>s.tasks.map(a=>a[1]))).size,8);
  const code=fs.readFileSync(path.join(src,'shift-board.js'),'utf8');
  assert.doesNotMatch(code,/localStorage|fetch\(|XMLHttpRequest|sendBeacon|\.innerHTML\s*=\s*(location|history)/);
});
for(const stop of stops)test('Практикум смены · '+stop.place+' · заголовок, ссылка на урок, сезон и разбор',()=>{
  assert.equal(titles[stop.id][stop.lesson-1],stop.label);
  assert.match(sources[stop.source][1],/^\d+\/[a-f0-9]{40}$/);
  assert.equal(stop.tasks.length,2);
  for(const [heading,problem,yes,no,why] of stop.tasks){
    assert.ok(heading&&problem.length>50&&yes.length>10&&no.length>10&&yes!==no);
    assert.ok(why.length>=100);
  }
  for(const suffix of ['','-w']){
    const image=fs.readFileSync(path.join(src,'art','look-'+stop.id+'-'+stop.lesson+suffix+'.webp'));
    assert.equal(image.toString('ascii',8,12),'WEBP');
  }
});
test('Витрина ОТ · внизу только практикум и справка, облегчённые обложки меньше 55 КБ',()=>{
  const code=fs.readFileSync(path.join(src,'guide.js'),'utf8');
  const end=code.slice(code.indexOf('<div id="programs"'),code.indexOf("globalThis.mountAtlas"));
  assert.match(end,/id="practice"/);assert.match(end,/class="faq"/);
  assert.doesNotMatch(end,/course-electrical-safety|class="other"|small-sub/);
  for(const s of ['s','w']){
    const bytes=fn=>fs.statSync(path.join(src,'art','ot-shift-'+s+fn+'.webp')).size;
    assert.ok(bytes(0)<100000&&bytes(1)<55000&&bytes(1)<bytes(0));
  }
});
