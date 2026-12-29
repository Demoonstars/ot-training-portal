'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const run=(file,ctx)=>vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/'+file+'.js'),'utf8'),ctx,{filename:file});
const context=vm.createContext({});
run('academy/subjects',context);
const topics=context.academyTopics;
test('В каталоге 12 разных маршрутов, все материалы открываются локально',()=>{
  assert.equal(new Set(topics.map(t=>t.id)).size,12);
  for(const t of topics)if(t.original)assert.ok(fs.existsSync(path.resolve(__dirname,'..',t.original.split('#')[0])),t.original);
  for(const f of ['course-ot','ot-program-b','ot-ppe','academy','fire-workplace-test']){
    const s=fs.readFileSync(path.resolve(__dirname,'..',f+'.html'),'utf8');
    assert.match(s,/connect-src 'none'/);
    assert.doesNotMatch(s,/<script[^>]+(?:https:|onload=)/);
    assert.match(s,/lang="ru"/);
  }
});
for(const {id} of topics){
  const c=vm.createContext({});
  run('academy/engine',c);
  if(id==='aid')run('aid/lessons',c);
  run('academy/'+id,c);
  const p=c.coursePack,engine=c.academyEngine(p),{bank,search,create,mark,valid,score}=engine;
  if(['ot-intro','ot-program-a','ot-program-b','ot-ppe'].includes(id)){
    test(id+' · каждому уроку соответствуют осмотр, ракурс и две лёгкие иллюстрации',()=>{
      const lessonData=vm.createContext({});
      run('academy/cases/'+id,lessonData);
      const rows=lessonData.studyCases.observations;
      assert.equal(rows.length,p.lessons.length);
      assert.equal(new Set(rows.map(row=>row[3])).size,rows.length);
      for(const [i,[scene,pose,label,q,answer,trap,why]] of rows.entries()){
        assert.ok(['entry','office','workshop','locker'].includes(scene));
        assert.ok(pose.length===6&&pose.every(Number.isFinite)&&pose[3]>.52&&pose[5]<=1.52,label);
        assert.ok([label,q,answer,trap,why].every(s=>typeof s==='string'&&s.trim()),label);
        assert.notEqual(answer,trap);
        assert.doesNotMatch(why,/в (первой|второй) записи|первый вариант|второй вариант/i);
        for(const suffix of ['','-w']){
          const file='look-'+id+'-'+(i+1)+suffix+'.webp';
          const data=fs.readFileSync(path.resolve(__dirname,'../assets/academy/art',file));
          assert.equal(data.toString('ascii',8,12),'WEBP',file);
          assert.ok(data.length<=90*1024,file);
        }
      }
    });
  }
  test(id+' · полнота и привязка банка к урокам',()=>{
    assert.equal(p.id,id);assert.ok(p.version);
    assert.ok(bank.length>=50);assert.equal(new Set(bank.map(x=>x.q[0].trim().toLowerCase())).size,bank.length);
    for(const [i,l] of p.lessons.entries()){
      for(const field of ['title','lead','example','stop','point'])assert.ok(String(l[field]||'').trim(),i+' '+field);
      assert.ok(l.steps.length>=2&&l.questions.length>=3,l.title);
      assert.equal(search('урок '+(i+1))[0],i);
      assert.ok(search(l.title).includes(i));
      for(const q of l.questions){
        for(const entry of q.slice(0,7))assert.ok(typeof entry==='string'&&entry.trim().length,q[0]);
        assert.equal(new Set(q.slice(1,4)).size,3,q[0]);
        assert.equal(new Set(q.slice(4,7)).size,3,q[0]);
        const source=p.sources[q[8]||l.ref];
        assert.ok(source?.[0]&&/^https:\/\//.test(source[1]),q[0]+' '+JSON.stringify(source));
      }
    }
  });
  test(id+' · в каждой попытке есть все темы, порядок и позиции меняются',()=>{
    const initial=create(),first=new Set(),answers=new Set();
    for(let i=0;i<20;i++){
      const r=create();assert.ok(valid(r));assert.equal(r.order.length,50);
      for(const [l] of p.lessons.entries())assert.ok(r.order.filter(n=>bank[n].i===l).length>=3);
      first.add(r.order[0]);r.choices.forEach(a=>answers.add(a[0]));
    }
    assert.ok(first.size>1);assert.equal(answers.size,3);assert.ok(valid(initial));
  });
  for(const mistakes of [0,1,2,3,4,50]){
    test(id+' · проверка результата при числе ошибок '+mistakes,()=>{
      let r=create();const selected=r.order.slice(0,mistakes);
      for(let j=0;j<50;j++){
        assert.equal(score(r),null);
        const next=mark(r,j<mistakes?1+j%2:0,j===0||j===49);
        assert.equal(r.answers.length,j);r=next;
      }
      assert.equal(mark(r,0,false),null);
      assert.deepEqual(Array.from(r.flags),[0,49]);
      const result=score(JSON.parse(JSON.stringify(r)));
      assert.equal(result.passed,mistakes<=3);assert.equal(result.points,50-mistakes);
      assert.deepEqual(Array.from(result.missed),Array.from(selected));
    });
  }
  test(id+' · попытка с ошибками хранения не продолжается',()=>{
    const r=create();
    for(const change of [{rev:'invalid'},{order:Array(50).fill(0)},{answers:[-1]},{answers:[3]},{answers:['1']},{flags:[1]},{choices:Array(50).fill([0,2,2])},{start:null}]){
      assert.ok(!valid({...r,...change}));assert.equal(score({...r,...change}),null);
    }
    assert.equal(mark(r,5,false),null);
  });
}
