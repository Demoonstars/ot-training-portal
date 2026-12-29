'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../assets/academy/subjects.js'),'utf8');
const context=vm.createContext({});
vm.runInContext(source,context,{filename:'subjects.js'});

// Даты без Z намеренно заданы в местном времени устройства.
function check(date,saved,period,winter,manual=false){
  const actual=context.academySeason(saved,new Date(date));
  assert.deepEqual({...actual},{period,winter,manual},date+' / '+JSON.stringify(saved));
}
for(const [date,period,winter] of [
  ['2026-11-30T23:59:59.999','regular-2026','no'],
  ['2026-12-01T00:00:00.000','winter-2026','yes'],
  ['2026-12-31T23:59:59.999','winter-2026','yes'],
  ['2027-01-01T00:00:00.000','winter-2026','yes'],
  ['2027-02-28T23:59:59.999','winter-2026','yes'],
  ['2027-03-01T00:00:00.000','regular-2027','no'],
  ['2027-07-14T12:15:00','regular-2027','no'],
  ['2028-02-29T23:59:59.999','winter-2027','yes'],
  ['2028-03-01T00:00:00.000','regular-2028','no']
]){
  test('Календарь оформления · '+date+' · '+period,()=>{
    check(date,undefined,period,winter);
    check(date,{seasonPeriod:'auto',winter:winter==='yes'?'no':'yes'},period,winter);
  });
}
test('Ручное выключение в декабре сохраняется после Нового года до конца февраля',()=>{
  const saved=Object.freeze({seasonPeriod:'winter-2026',winter:'no'});
  for(const date of ['2026-12-01','2027-01-01','2027-02-28'])
    check(date+'T12:00:00',saved,'winter-2026','no',true);
  check('2027-03-01T00:00:00',saved,'regular-2027','no');
  check('2027-12-01T00:00:00',saved,'winter-2027','yes');
});
test('Зима, включённая летом, действует до конца ноября и не возвращается следующей весной',()=>{
  const saved={seasonPeriod:'regular-2027',winter:'yes'};
  check('2027-11-30T23:59:59',saved,'regular-2027','yes',true);
  check('2027-12-01T00:00:00',saved,'winter-2027','yes');
  check('2028-03-01T00:00:00',saved,'regular-2028','no');
});
test('Ручной режим остаётся ручным и при совпадении с календарём',()=>{
  check('2026-12-22T13:00:00',{seasonPeriod:'winter-2026',winter:'yes'},'winter-2026','yes',true);
  check('2027-10-10T09:00:00',{seasonPeriod:'regular-2027',winter:'no'},'regular-2027','no',true);
});
test('Старое значение winter без периода и записи другого сезона не блокируют календарь',()=>{
  for(const winter of ['yes','no']){
    for(const seasonPeriod of [undefined,null,'winter','regular','winter-2025','regular-2026',2027]){
      check('2027-01-15T10:00:00',{winter,seasonPeriod},'winter-2026','yes');
      check('2027-04-15T10:00:00',{winter,seasonPeriod},'regular-2027','no');
    }
  }
});
test('Повреждённые или неполные настройки игнорируются',()=>{
  for(const saved of [null,false,'yes',1,[],{},...['YES','true','0','auto',true,false,1,null,[],{}]
    .map(winter=>({seasonPeriod:'winter-2026',winter}))])
    check('2027-02-01T12:00:00',saved,'winter-2026','yes');
});
