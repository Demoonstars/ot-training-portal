'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function course(){
  const storage=new Map();
  const context={
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},
    window:{addEventListener(){}}
  };
  const script=['group3','shift-study','questions2','shift-items','shift-model','shift-briefs','progress']
    .map(name=>fs.readFileSync(path.join(__dirname,'../assets/eb',name+'.js'),'utf8')).join('\n');
  const api=vm.runInNewContext(script+'\n;({model:shiftModel,study:shiftStudy,compare:shiftCompare,bank:shiftModel.compile(shiftItems,questions2,lessons),progress:ebProgress,manual:shiftManual,briefs:shiftBriefs,original:questions2})',context);
  return {...api,storage};
}

test('ЭБ III · 291 позиция общей части и 50 задач связаны с 20 уроками',()=>{
  const {bank,study,compare}=course();
  assert.equal(compare.length,study.length);
  assert.equal(bank.length,341);
  assert.equal(study.length,20);
  assert.equal(new Set(bank.map(q=>q.code)).size,341);
  assert.equal(new Set(bank.map(q=>q.title)).size,341);
  const counts={};
  for(const q of bank){
    const doc=q.code[0];
    counts[doc]=(counts[doc]||0)+1;
    assert.ok(q.why&&q.title&&q.source&&q.doc&&study[q.topic]);
    assert.ok(q.options.length>=3&&q.options.length<=5);
    assert.ok(q.options.every(o=>typeof o==='string'&&o.trim().length>0));
    assert.equal(new Set(q.options).size,q.options.length,q.code);
    assert.equal(Boolean(q.applied),q.id>=291);
  }
  assert.deepEqual(counts,{S:17,O:87,W:50,E:30,U:94,M:13,K:50});
  for(const [i,l] of study.entries()){
    assert.equal(compare[i].length,4);
    assert.ok(compare[i].slice(2).every(choice=>choice.length===3&&choice.every(Boolean)));
    assert.ok(l.body.length>=3&&l.ref&&l.example&&l.title);
    assert.ok(bank.filter(q=>q.topic===i).length>=5);
  }
});
test('ЭБ III · в каждой карточке есть конкретная норма, разбор и пример',()=>{
  const {bank,manual,briefs}=course();
  const ids=briefs.flatMap(b=>b[0].split(' '));
  assert.deepEqual([...ids].sort(),Array.from(bank,q=>q.code).sort());
  const docIds={'№ 903н':'372952','№ 796':'374368','№ 1070':'433519','№ 220н':'477698'};
  for(const q of bank){
    const [title,rule,example]=manual.note(q);
    assert.ok(title.length>6&&rule.length>55&&example.length>50,q.code);
    const url=new URL(manual.url(q));
    assert.equal(url.protocol,'https:');
    if(q.doc in docIds)assert.ok(url.pathname.startsWith('/document/cons_doc_LAW_'+docIds[q.doc]+'/'),q.code);
    if(q.doc==='МЧС')assert.equal(url.hostname,'mchs.gov.ru');
    if(url.pathname.endsWith('.pdf'))assert.match(url.hash,/^#page=[1-9]\d*$/,q.code);
    const extra=manual.secondary(q);
    if(extra)assert.ok(extra[0]&&new URL(extra[1]).protocol==='https:'&&extra[1]!==url.href,q.code);
    assert.ok(!q.source.includes('undefined'));
  }
});
test('ЭБ III · различаем запреты, исключения и обычные утвердительные ответы',()=>{
  const {bank,manual}=course();
  const item=k=>bank.find(q=>q.code===k);
  for(const code of ['M13','O3','O31','O33','O90','K36','U46','U56']){
    assert.match(manual.caution(item(code))[1],/нельзя/i,code);
  }
  assert.match(manual.caution(item('M5'))[1],/неверно/);
  assert.equal(manual.caution(item('M9')),undefined);
  assert.equal(manual.caution(item('K50')),undefined);
});
test('ЭБ III · условия, влияющие на ответ и сохранность общего банка',()=>{
  const {bank,manual,original}=course();
  const item=k=>bank.find(q=>q.code===k);
  assert.match(item('K48').title,/со снятием напряжения/);
  assert.match(manual.note(item('K48'))[2],/временных ремонтных перемычках/);
  assert.match(item('U66').title,/не предусмотрена/);
  assert.match(manual.note(item('U66'))[1],/либо теплоизоляцию/);
  assert.match(item('U66').options[0],/^2 м$/);
  assert.doesNotMatch(item('U3').why,/длительно/);
  assert.match(item('O86').options[0],/заземление провода/);
  assert.notEqual(original[102].title,item('U3').title);
  assert.equal(item('U3').options.length,original[102].options.length);
  assert.equal(manual.terms('ВЛ, РУ и КЛ. ВЛ до 1000 В.').length,3);
  assert.equal(manual.terms('Нужны СЛР и АНД.').length,2);
  assert.match(manual.url(item('U66')),/#page=160$/);
  assert.match(manual.url(item('U97')),/#page=8$/);
});
test('ЭБ III · 1000 попыток без повторов внутри теста, с первой помощью и перемешанными вариантами',()=>{
  const {model,bank}=course();
  const seen=new Set(),positions=new Set();
  let prev=[];
  for(let i=0;i<1000;i++){
    const run=model.exam(bank,i%2===1,prev);
    assert.equal(run.order.length,50);
    assert.equal(new Set(run.order).size,50);
    assert.equal(run.order.filter(id=>id>=291).length,i%2===1?10:0);
    for(const topic of [2,3,4,5,6])assert.ok(run.order.some(id=>bank[id].topic===topic));
    for(const [j,id] of run.order.entries()){
      seen.add(id);
      const opts=run.variants[j];
      assert.equal(opts.length,bank[id].options.length);
      assert.equal([...opts].sort().join(','),bank[id].options.map((_,k)=>k).join(','));
      positions.add(opts.indexOf(0));
    }
    prev=run.order;
  }
  assert.equal(seen.size,341);
  assert.ok(positions.size>=3);
});
test('ЭБ III · сохранение зачёта, повторное открытие и защита от устаревшей вкладки',async()=>{
  const {progress,bank,model}=course();
  const run=model.exam(bank,true);
  await progress.changeShift('null',s=>{s.exam=run;});
  const old=JSON.stringify(run);
  await Promise.all([
    progress.changeShift(undefined,s=>s.done.push(0)),
    progress.changeShift(undefined,s=>s.saved.push(19)),
    progress.changeShift(old,s=>s.exam.answers.push(1))
  ]);
  assert.equal(await progress.changeShift(old,s=>{s.exam=null;}),null);
  const saved=progress.shift();
  assert.equal(saved.done[0],0);
  assert.equal(saved.saved[0],19);
  assert.equal(saved.exam.answers[0],1);
  for(const mistakes of [3,4]){
    await progress.changeShift(undefined,s=>{s.exam.answers=Array.from({length:50},(_,i)=>Number(i<mistakes));});
    assert.equal(progress.score(progress.shift().exam),50-mistakes);
  }
});
test('ЭБ III · прежняя попытка ссылается только на исходные 50 задач, повреждённая отбрасывается',()=>{
  const {progress,storage}=course();
  const exam={order:Array.from({length:50},(_,i)=>49-i),variants:Array.from({length:50},()=>[1,2,0]),answers:[2,0,1]};
  progress.save(3,{exam,lesson:2,done:[2]});
  const state=progress.shift();
  assert.equal(state.exam.mode,'archive');
  assert.equal(state.exam.order[0],340);
  assert.equal(state.exam.order[49],291);
  assert.equal(progress.score(state.exam),1);
  assert.equal(state.lesson,2);
  assert.equal(state.done[0],2);
  state.exam.order[1]=340;
  storage.set(progress.shiftKey,JSON.stringify(state));
  assert.equal(progress.shift().exam,null);
  assert.equal(progress.read(3).exam.order[0],49);
});
test('ЭБ III · без сторонних запросов и предварительной загрузки вопросов',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../el-group-3.html'),'utf8');
  assert.match(html,/connect-src 'none'/);
  assert.doesNotMatch(html,/report\.js|shift-items\.js|questions2\.js|src="https?:/);
  const mobile=path.join(__dirname,'../assets/eb/shift-snow-832.webp');
  assert.ok(fs.statSync(mobile).size<40960);
});
