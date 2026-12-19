const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');

function setup(fetch){
  const files=['group2','library','questions2','bank','progress','report'];
  const source=files.map(file=>readFileSync(join(__dirname,'..','assets','eb',file+'.js'),'utf8')).join('\n');
  const storage=new Map();
  return vm.runInNewContext(source.replace('const url=null;', "const url='https://example.invalid/mock';")+'\n;({academy,questions2,ebReport,ebProgress})',{
    crypto:webcrypto,TextEncoder,AbortController,setTimeout,clearTimeout,fetch,
    window:{addEventListener(){}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
  });
}
const person={fullName:'Тест Проверки',organization:'Пример',position:'Тест',department:'Нет',hireDate:'',birthDate:''};

test('II группа · журнал сохраняет исходные номера всех вариантов после перемешивания',()=>{
  const {academy,questions2,ebReport}=setup();
  const r={...academy.createExam(),agreed:1,end:3,start:2,id:ebReport.id()};
  for(const [id,q] of questions2.entries()){
    r.order=Array.from({length:50},(_,i)=>(id+i)%questions2.length);
    for(const n of q.options.keys()){
      r.answers=r.order.map((_,i)=>i===0?n:0);
      const data=ebReport.payload(r,person);
      assert.equal(data.responses[0][0],id);
      assert.equal(q.options[data.responses[0][1]],academy.bank[id].options[n]);
      assert.equal(data.responses.filter(([k,v])=>questions2[k].correct!==v).length,n===0?0:1);
      assert.equal(data.group,'II');
      assert.ok(!('score' in data || 'owner' in data));
    }
  }
  assert.throws(()=>ebReport.payload({...r,agreed:0},person));
  assert.throws(()=>ebReport.payload({...r,answers:r.answers.slice(1)},person));
});

test('II группа · подтверждение относится к участнику, коду попытки и числу верных ответов',async()=>{
  let ack,calls=0;
  const {academy,ebReport,ebProgress}=setup(async(url,request)=>{
    calls++;
    assert.equal(request.credentials,'omit');
    assert.equal(JSON.parse(request.body).responses.length,50);
    return {ok:true,json:async()=>ack};
  });
  const id=ebReport.id();
  const r={...academy.createExam(),id,start:2,end:3,agreed:1,owner:await ebReport.fingerprint(id,person)};
  r.answers=r.order.map((_,i)=>+(i<4));
  await assert.rejects(ebReport.submit(r,{...person,fullName:'Иной Участник'}),/mismatch/);
  assert.equal(calls,0);
  for(ack of [{status:'error',id,score:46},{status:'success',id,score:47},{status:'success',id:'other',score:46}]){
    await assert.rejects(ebReport.submit(r,person),/Receipt/);
  }
  ack={status:'success',id,score:46};
  await ebReport.submit(r,person);
  ebProgress.save(2,{exam:{...r,sent:true,...person}});
  const saved=ebProgress.read(2).exam;
  assert.equal(saved.id,id);
  assert.equal(saved.sent,true);
  assert.ok(!('fullName' in saved));
  ebProgress.save(2,{exam:{...r,owner:'invalid'}});
  assert.equal(ebProgress.read(2).exam,null);
});
