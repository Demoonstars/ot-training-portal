'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {service}=require('../server/eb1/service.cjs');
const bank=require('../server/eb1/build.cjs');
const origin='https://demoonstars.github.io';
const code='0123456789abcdef'.repeat(2);
function setup(){
  let time=Date.now(),status=200;
  const calls=[];
  const config={codes:[createHash('sha256').update(code).digest('hex')],sign:'only-for-tests',batch:'qa',
    expires:time+5*3600000,operator:'Учебный оператор',contact:'Служебный адрес',days:90,bucket:'example'};
  const handle=service(config,bank,async(url,request)=>{
    calls.push({url,...request});
    return {status};
  },()=>time);
  const post=async(data,extra={})=>{
    const r=await handle({httpMethod:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
      isBase64Encoded:true,body:Buffer.from(JSON.stringify({code,...data})).toString('base64'),...extra},
      {token:{access_token:'test-only'}});
    return {status:r.statusCode,...JSON.parse(r.body||'{}')};
  };
  return {calls,post,tick:()=>time+=14400001,fail:n=>status=n};
}
async function prepare(post,misses=3){
  const info=await post({action:'policy'});
  const consent={policy:info.policy,accept:true};
  const {token,questions}=await post({action:'begin',...consent});
  const seen=new Set(),counts=Array(8).fill(0);
  assert.equal(questions.length,20);
  assert.ok(!JSON.parse(Buffer.from(token.split('.')[0],'base64url')).list);
  const answers=questions.map((v,i)=>{
    const entry=bank.find(e=>e.ask===v.text);
    seen.add(entry.id);counts[entry.topic]++;
    assert.deepEqual(Object.keys(v),['text','options']);
    const pos=v.options.indexOf(entry.options[i<misses?1:0]);
    assert.ok(pos>=0);
    return pos;
  });
  assert.equal(seen.size,20);
  assert.ok(counts.every(n=>n===2||n===3));
  return {action:'finish',...consent,name:'Тест Учебный',job:'Проверяющий',company:'Учебная организация',answers,token};
}
test('Журнал · сервер считает результат заново, сохраняет все ответы и не передаёт участнику реквизиты хранилища',async()=>{
  for(const n of [0,3,4,20]){
    const {post,calls}=setup();
    const data=await prepare(post,n);
    const r=await post({...data,passed:true,score:20});
    assert.equal(r.score,20-n);assert.equal(r.passed,n<=3);assert.equal(r.missed.length,n);
    assert.ok(r.recorded);assert.equal(r.status,200);
    assert.ok(!JSON.stringify(r).includes('Учебный'));
    const record=calls[0];
    assert.match(record.url,/^https:\/\/storage.yandexcloud.net\/example\/eb1\/\d{4}-\d{2}-\d{2}\/I-qa-001-.*\.csv$/);
    assert.equal(record.method,'PUT');assert.equal(record.headers.Authorization,'Bearer test-only');
    assert.match(record.body.toString(),/Тест Учебный/);
    assert.equal(record.body.toString().match(/;"(?:Ошибка|Верно)"\r\n/g).length,20);
    assert.equal((await post(data)).ref,r.ref);
    assert.equal(calls.length,1);
  }
});
test('Журнал · без приглашения, согласия и действительной попытки записи нет',async()=>{
  const {post,calls,tick}=setup();
  assert.equal((await post({action:'policy',code:'1'.repeat(32)})).status,403);
  assert.equal((await post({action:'policy'},{headers:{origin:'https://example.org'}})).status,403);
  assert.equal((await post({action:'begin'})).status,400);
  const submission=await prepare(post);
  for(const changes of [{accept:false},{token:'invalid'},{policy:'v0'},{name:'=test'},{job:'-1*2'},{company:'<div>'},
    {answers:Array(20).fill('1')},{answers:Array(20).fill(3)},{answers:[0]}]){
    assert.ok((await post({...submission,...changes})).status>=400);
  }
  tick();
  assert.equal((await post(submission)).status,410);
  assert.equal(calls.length,0);
});
test('Журнал · сбой не подтверждает сохранение, повтор использует тот же ключ',async()=>{
  const {post,calls,fail}=setup();
  const data=await prepare(post);
  fail(503);assert.deepEqual(await post(data),{status:503});
  fail(200);assert.equal((await post(data)).recorded,true);
  assert.equal(calls[0].url,calls[1].url);
  await post({...data,name:'Другое Имя'});assert.notEqual(calls[0].url,calls[2].url);
});
