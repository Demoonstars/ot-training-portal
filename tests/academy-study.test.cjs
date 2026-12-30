'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const run=(file,c)=>vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/academy/'+file+'.js'),'utf8'),c,{filename:file});
const programs={'ot-intro':[10,54,24,46,2],'ot-program-a':[11,60,28,45,0],'ot-program-b':[11,57,27,44,1],'ot-ppe':[13,69,35,54,0]};
const courses={};
for(const [id,[count,questions,cases,steps,examples]] of Object.entries(programs)){
  const c=courses[id]=vm.createContext({});
  run('engine',c);run(id,c);run('cases/'+id,c);
  const {coursePack:pack,studyCases:scenes}=c;
  const source=(ref,context)=>{
    const row=pack.sources[ref];
    assert.ok(row?.[0],context+' · '+ref);
    const url=new URL(row[1]);
    assert.ok(['https://www.consultant.ru','https://edu.endocrincentr.ru'].includes(url.origin),context);
    assert.ok(!url.username&&!url.password);
  };
  test(id+' · у шагов есть заголовки и ссылки, учебные примеры отделены',()=>{
    assert.equal(pack.lessons.length,count);
    let links=0;
    for(const l of pack.lessons){
      assert.equal(l.stepInfo.length,l.steps.length,l.title);
      for(const [i,[title,ref]] of l.stepInfo.entries()){
        assert.ok(title.trim()&&l.steps[i].trim(),l.title);
        if(ref){source(ref,title);links++;}
      }
    }
    assert.equal(pack.lessons.flatMap(l=>l.steps).length,steps);
    assert.equal(links,steps-examples);
  });
  test(id+' · для каждого вопроса есть ключ, две альтернативы, три объяснения и основание',()=>{
    const seen=new Set();let longest=0;
    for(const l of pack.lessons)for(const q of l.questions){
      const label=q[0].trim().toLowerCase().replace(/ё/g,'е');
      assert.ok(!seen.has(label),label);seen.add(label);
      for(const offset of [1,4]){
        const rows=q.slice(offset,offset+3).map(v=>v.trim().toLowerCase());
        assert.ok(rows.every(Boolean),label);
        assert.equal(new Set(rows).size,3,label);
      }
      source(q[8]||l.ref,label);assert.ok((q[7]||l.point).trim(),label);
      if(q[1].length>Math.max(q[2].length,q[3].length))longest++;
    }
    assert.equal(seen.size,questions);
    assert.ok(longest<questions/2,'Длина правильного ответа стала слишком частой подсказкой');
  });
  test(id+' · все ситуации занятий сохраняют связь с уроком и разбором',()=>{
    const rows=scenes.items.flatMap(x=>x.choices);
    assert.equal(rows.length,cases);
    for(const row of rows){
      assert.ok(row.slice(0,5).every(s=>s.trim()),row[0]);
      source(row[5],row[0]);
    }
    assert.equal(scenes.items.length,count);
    assert.equal(scenes.observations.length,count);
  });
  test(id+' · предыдущая редакция не участвует в оценке',()=>{
    assert.ok(pack.previousVersion&&pack.previousVersion!==pack.version);
    const e=c.academyEngine(pack),a=e.create();
    for(let i=0;i<5;i++){
      const row={...a,answers:a.order.map((_,n)=>n<i?1:0)};
      assert.equal(e.score(row).points,50-i);
      assert.equal(e.score(row).passed,i<=3);
      assert.equal(e.score({...row,rev:pack.previousVersion}),null);
    }
  });
}
test('Диспетчеры при ухудшении самочувствия и задымлении различаются',()=>{
  const choices=courses['ot-intro'].studyCases.items.flatMap(x=>x.choices);
  const help=choices.find(row=>row[0]==='Потемнело в глазах')[2];
  const smoke=choices.find(row=>row[1].includes('у северного выхода дым')||row[1].includes('У северного выхода дым'))[2];
  assert.match(help,/103 или 112/);assert.doesNotMatch(help,/101/);
  assert.match(smoke,/101 или 112/);assert.doesNotMatch(smoke,/103/);
});
test('В программах сохранены граничный срок, адресат сообщения и исключение для обуви',()=>{
  const answer=(id,rx)=>courses[id].coursePack.lessons.flatMap(l=>l.questions).find(q=>rx.test(q[0]))[1];
  assert.match(answer('ot-intro',/ровно 60 календарных/),/Нет.*выше 60/);
  assert.match(answer('ot-intro',/привёз иной материал/),/непосредственн/);
  assert.match(answer('ot-ppe',/спецобувь.*75/),/Нет/);
});
function scheduler(){
  const db=new Map();let day=new Date(2026,11,31,23,59);
  const items=Array.from({length:3},()=>({choices:['a','b']}));
  const r=courses['ot-intro'].academyRecall(items,k=>db.get(k),(k,v)=>db.set(k,v),a=>a.slice(),()=>day);
  return {...r,db,tomorrow:n=>{day=new Date(2027,0,n,0,1);}};
}
test('Сначала забытые ситуации и проблемные темы, без дублей внутри серии',()=>{
  const {plan,grade}=scheduler(),hand=plan(null,[1]).hand;
  assert.equal(hand[0].i,1);
  assert.equal(new Set(hand.map(x=>x.key)).size,3);
  grade(hand[2],false);assert.equal(plan(null,[0]).hand[0].key,hand[2].key);
  assert.equal(plan([1]).hand.length,2);
});
test('Один вопрос сегодня не дополняется заданиями на завтра. Досрочная карточка не меняет дату',()=>{
  const {plan,grade,tomorrow,db}=scheduler();
  const all=plan(null,[],6).hand;
  for(const entry of all)grade(entry,true);
  assert.ok(plan().early);
  const c=all[1],due=db.get(c.key);
  grade(c,true);assert.equal(db.get(c.key),due);
  grade(c,false);assert.equal(plan().hand.length,1);assert.equal(plan().hand[0].key,c.key);
  grade(c,true);assert.equal(plan().next,1);
  tomorrow(1);assert.equal(plan().due,6);grade(c,true);
  assert.equal(plan().next,7);assert.equal(plan().due,5);
  tomorrow(8);assert.equal(plan().due,6);
});
test('Некорректные локальные оценки не исключают карточки из повторения',()=>{
  const {plan,db}=scheduler(),card=plan().hand[0];
  for(const row of [{},[3,100],[1,'15000'],[2,1e15],[1,-10],[2,1,1]]){
    db.set(card.key,row);assert.equal(plan().fresh,6);
  }
});
