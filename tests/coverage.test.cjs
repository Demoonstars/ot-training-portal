'use strict';
// Контроль целостности разбора. Содержание и актуальность нормы оцениваются отдельно.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function load(scripts,expr){
  return vm.runInNewContext(scripts.split(' ').map(s=>read('assets/eb/'+s+'.js')).join('\n')+'\n;('+expr+')');
}
const one=load('intro-work intro-rescue intro-lessons intro-shift intro-exam',
  '({bank:introExam.bank,topics:introLessons,sources:introSources,traps:introTraps})');
const two=load('group2 library questions2 bank','academy');
const three=load('group3 shift-study questions2 shift-items shift-model shift-briefs shift-tips',
  '({bank:shiftModel.compile(shiftItems,questions2,lessons),topics:shiftStudy,manual:shiftManual,tips:shiftTips,rows:shiftItems})');
const indexed=new Map(three.bank.map(q=>[q.code,q]));
const https=url=>assert.equal(new URL(url).protocol,'https:',url);

test('Каждое из 588 заданий имеет урок, объяснение, отдельную подсказку и источник',()=>{
  let total=0;
  for(const [g,{bank,topics}] of [one,two,three].entries()){
    assert.equal(bank.length,[96,151,341][g]);
    const distinct=new Set();
    for(const [i,q] of bank.entries()){
      const msg=`Группа ${g+1}, вопрос ${i+1}`;
      const tip=q.tip||three.tips[q.code];
      assert.ok(topics[q.topic]?.title,msg);
      assert.ok((q.why||q.explanation).trim()&&q.source.trim(),msg);
      assert.ok(tip?.length>40&&tip!==q.why&&tip!==q.explanation,msg);
      assert.doesNotMatch(tip,/undefined|<script|javascript:/i,msg);
      assert.ok(!distinct.has(tip),msg);
      distinct.add(tip);
      assert.equal(new Set(q.options.map(v=>v.trim().toLowerCase())).size,q.options.length,msg);
      if(g===0){
        assert.ok(topics[q.topic].parts[q.section-1]?.[1],msg);
        assert.equal(q.options.length-1,one.traps[i].length,msg);
        assert.ok(q.refs.length,msg);
        for(const ref of q.refs)https(one.sources[ref][1]);
      }else if(g===1){
        https(q.referenceUrl);
        if(q.otherRef)https(q.otherRef[1]);
      }else{
        assert.ok(three.manual.note(q).every(s=>s.trim()),msg);
        https(three.manual.url(q));
      }
      total++;
    }
  }
  assert.equal(total,588);
});

test('Все 121 общие позиции II и III групп используют одинаковые варианты, ключи, нормы и подсказки',()=>{
  const seen=new Set();
  for(const [code,,...fields] of three.rows){
    if(fields.length!==1)continue;
    const id=fields[0],q=two.bank[id],other=indexed.get(code);
    assert.ok(!seen.has(id)&&!q.applied,code);
    seen.add(id);
    assert.equal(q.title,other.title,code);
    assert.deepEqual([...q.options],[...other.options],code);
    assert.equal(q.tip,other.tip,code);
    assert.equal(q.source,other.source,code);
    assert.equal(q.referenceUrl,three.manual.url(other),code);
  }
  assert.equal(seen.size,121);
  assert.equal(Object.keys(three.tips).length,220);
  assert.ok(Object.keys(three.tips).every(k=>indexed.has(k)&&!indexed.get(k).tip));
});

test('Пограничные условия в заданиях и конспектах совпадают',()=>{
  const q=k=>indexed.get(k);
  assert.match(q('K13').options[0],/обособленного подразделения/);
  for(const k of ['K17','O50'])assert.match(q(k).title,/по наряду/);
  assert.match(q('U45').title,/проводимости и непрерывности/);
  assert.doesNotMatch(q('U45').title,/демонтаж/);
  assert.match(q('U45').tip,/сторонним/);
  assert.match(q('U46').options[0],/металлорукава/);
  assert.match(q('U2').options[0],/Свыше 60 % до 75 % включительно/);
  assert.match(q('W28').options[0],/Свыше 30 %.*одной области/);
  assert.match(q('S10').options[0],/^12 В$/);
  assert.match(q('U80').options[0],/50 В/);
  assert.match(two.topics[38].compare.rows[2][1],/42 В.*12 В/);
  assert.match(q('M9').options[0],/СЛР.*АНД/);
  assert.match(q('M10').options[0],/бокового положения/);
  assert.match(one.bank[78].tip,/400 Вт/);
});
