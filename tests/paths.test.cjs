'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function tools(){
  const storage=new Map();
  const context={
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},
    window:{addEventListener(){}}
  };
  const src=['progress','study-tools'].map(file=>
    fs.readFileSync(path.join(__dirname,'../assets/eb',file+'.js'),'utf8')).join('\n');
  return {...vm.runInNewContext(src+'\n;({progress:ebProgress,study:ebStudy})',context),storage};
}
function run(size){
  return {order:Array.from({length:size},(_,i)=>size-i-1),
    variants:Array.from({length:size},()=>[2,0,1]),answers:[]};
}

test('Вход из выбора группы ведёт к открытой или ближайшей неизученной теме',()=>{
  const {progress,storage}=tools();
  for(const [group,total] of [[1,8],[2,43],[3,20]]){
    assert.equal(progress.overview(group).next,-1);
    assert.equal(progress.overview(group).total,total);
    assert.equal(progress.nextTopic({lesson:total-1,done:[total-1,0]},total),1);
    assert.equal(progress.nextTopic({lesson:0,done:run(total).order},total),-1);
  }
  storage.set('ot-training:eb:1:v1:last','0');
  progress.save(2,{opened:true,lesson:0});
  storage.set(progress.shiftKey,JSON.stringify({opened:true,lesson:0}));
  for(const group of [1,2,3])assert.equal(progress.overview(group).next,0);
  progress.save(2,{lesson:4,done:[0,1,2,3,4]});
  assert.equal(progress.overview(2).next,5);
});

test('Отметки переживают перезагрузку и не выдают ответ до конца теста',()=>{
  const {progress,study,storage}=tools();
  for(const group of [1,2,3]){
    const size=group===1?20:50,attempt=run(size);
    const bank=attempt.order.map((_,id)=>({title:'Вопрос '+id}));
    const store=()=>{
      if(group===1)storage.set('ot-training:eb:1:v1:test20',JSON.stringify(attempt));
      if(group===2)progress.save(2,{practice:attempt});
      if(group===3)storage.set(progress.shiftKey,JSON.stringify({exam:{...attempt,mode:'core'}}));
    };
    study.remember(attempt,true);
    attempt.answers.push(1);
    store();
    assert.equal(progress.overview(group).answers,1);
    assert.equal(progress.overview(group).correct,null);
    assert.equal(study.list(attempt,bank),'');
    attempt.answers.push(1,1);
    while(attempt.answers.length<size){
      study.remember(attempt,attempt.answers.length===size-1);
      attempt.answers.push(0);
    }
    attempt.marked.push(0,-1,'4',size,1.5);
    store();
    const saved=group===1?attempt:group===2?progress.read(2).practice:progress.shift().exam;
    assert.deepEqual([...study.positions(saved)],[0,size-1]);
    if(group!==1)assert.deepEqual([...saved.marked],[0,size-1]);
    assert.equal(progress.overview(group).correct,size-3);
    const list=study.list(saved,bank);
    assert.ok(list.includes('№ 1 · Ошибка</strong>Вопрос '+(size-1)));
    assert.ok(list.includes('№ '+size+' · Верно</strong>Вопрос 0'));
    assert.equal(list.match(/data-marked=/g).length,2);
  }
});

test('Старая вкладка не стирает отметки при одновременном ответе',async()=>{
  const {progress,study}=tools();
  for(const group of [2,3]){
    const write=group===2?progress.updateCourse:progress.changeShift;
    const field=group===2?'practice':'exam';
    const initial=await write('null',s=>{s[field]=group===2?run(50):{mode:'core',...run(50)};});
    const expected=JSON.stringify(initial[field]);
    const [saved,stale]=await Promise.all([
      write(expected,s=>{study.remember(s[field],true);s[field].answers.push(1);}),
      write(expected,s=>{s[field].answers.push(0);})
    ]);
    assert.ok(saved);
    assert.equal(stale,null);
    const data=group===2?progress.read(2):progress.shift();
    assert.deepEqual([...data[field].marked],[0]);
    assert.deepEqual([...data[field].answers],[1]);
  }
});

test('Именной тест и старые повреждённые записи не создают ссылку на анонимный результат',()=>{
  const {progress,storage}=tools();
  storage.set('ot-training:eb:1:v1:test20','{"order":{}}');
  storage.set('ot-training:eb:1:v1:record',JSON.stringify(run(20)));
  progress.save(2,{practice:{...run(50),id:'old'}});
  storage.set(progress.shiftKey,JSON.stringify({exam:{...run(50),mode:'core',answers:[8]}}));
  for(const group of [1,2,3])assert.equal(progress.overview(group).answers,undefined);
});
