'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const sources=['lessons','scenes','exam','tools','visuals'].map(s=>read('assets/aid/'+s+'.js'));
let seed=552;
const math=Object.create(Math);
math.random=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
const {L,R,exam,S,V}=vm.runInNewContext(sources.join('\n')+'\n;({L:aidLessons,R:aidSources,exam:aidExam,S:aidScenes,V:aidVisuals})',{Math:math});
test('Первая помощь · 16 тем, для каждого из 96 заданий есть объяснение и раздел урока',()=>{
 assert.equal(L.length,16);
 assert.equal(exam.bank.length,96);
 const seen=new Set();
 L.forEach((t,i)=>{
   assert.equal(t.parts.length,4);
   assert.equal(t.questions.length,6);
   assert.ok(t.refs.length>=2);
   t.refs.forEach(k=>{assert.match(R[k][1],/^https:\/\//);});
   for(const [a,b] of t.parts)assert.ok(a&&b);
   for(const [ask,answer,b,c,why,section] of t.questions){
     assert.ok(ask&&answer&&b&&c&&why);
     assert.equal(new Set([answer,b,c]).size,3);
     assert.ok(!seen.has(ask),ask);
     seen.add(ask);assert.ok(t.parts[section]);
   }
   const v=V.render(i);
   assert.doesNotMatch(v,/undefined/);
   assert.equal((v.match(/data-state="/g)||[]).length,2);
 });
});
test('Первая помощь · розыгрыш с охватом каждой темы и без изменения исходного банка',()=>{
 const old=JSON.stringify(exam.bank);
 const slots=exam.bank.map(()=>new Set());
 for(let n=0;n<200;n++){
   const r=exam.create();assert.ok(exam.valid(r));
   assert.equal(new Set(r.order).size,50);
   assert.equal(r.answers.length,0);
   L.forEach((_,i)=>assert.ok(r.order.filter(id=>exam.bank[id].topic===i).length>=3));
   r.order.forEach((id,j)=>slots[id].add(r.choices[j].indexOf(0)));
 }
 slots.forEach(s=>assert.equal(s.size,3));
 assert.equal(JSON.stringify(exam.bank),old);
 const short=exam.sample(1,16);assert.equal(new Set(short.map(j=>exam.bank[j].topic)).size,16);
});
test('Первая помощь · граница 47 из 50 и валидация сохранений',()=>{
 const r=exam.create();
 for(const [n,score,pass] of [[47,47,false],[50,47,true],[50,46,false],[50,50,true],[50,0,false]]){
   r.answers=Array.from({length:n},(_,i)=>i<score?0:1);
   assert.equal(exam.passed(r),pass);assert.equal(exam.score(r),score);
 }
 for(const change of [
   x=>x.order.pop(),x=>x.order[1]=x.order[0],x=>x.choices.pop(),x=>x.choices[0]=[0,1,1],
   x=>x.answers.push(1),x=>x.answers[0]=3,x=>x.answers[9]=null,x=>x.order[0]=96,
   x=>x.serial=null,x=>x.order=Array.from({length:50},(_,i)=>i)
 ]){
   const bad=structuredClone(r);change(bad);assert.ok(!exam.valid(bad));
 }
});
test('Первая помощь · четыре случая, доступность локальной графики и пособия',()=>{
 assert.equal(S.length,4);
 for(const room of S){
   assert.ok(fs.statSync(path.join(root,'assets/aid',room.image+'.webp')).size<100000);
   assert.equal(room.steps.length,4);
   for(const [topic,p,a,b,c,why] of room.steps){
     assert.ok(L[topic]&&p&&a&&b&&c&&why);
     assert.equal(new Set([a,b,c]).size,3);
   }
 }
 const pdf=fs.readFileSync(path.join(root,'assets/first-aid.pdf')).toString('latin1');
 assert.equal((pdf.match(/\/Type \/Page\b/g)||[]).length,17);
 assert.ok(pdf.length<400000);
});
test('Первая помощь · анонимная страница, переходы и краткие памятки на портале',()=>{
 const html=read('course-first-aid.html');
 assert.match(html,/connect-src 'none'/);
 assert.match(html,/href="tel:112"/);
 for(const [,f] of html.matchAll(/<script[^>]+src="([^"]+)"/g)){
   assert.match(f,/^assets\/(aid|eb)\//);
   const js=read(f.split('?')[0]);
   assert.doesNotMatch(js,/sendBeacon|XMLHttpRequest|report\.js|script\.google|fetch\s*\(/);
   new vm.Script(js);
 }
 for(const f of fs.readdirSync(root).filter(x=>x.endsWith('.html'))){
   const src=read(f);
   assert.doesNotMatch(src,/github\.io\/First_aid\/|firstaid_pdf_page/i);
   if(src.includes('Первая помощь (СЛР)')){
     assert.match(src,/course-first-aid\.html#sos/);
     assert.match(src,/Нет нормального дыхания/);
     assert.match(src,/course-first-aid\.html#test/);
   }
 }
});
