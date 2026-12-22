'use strict';
// Номера вопросов связаны с уроками. Решение проверяется в исходном порядке вариантов.
const aidExam=(()=>{
  const bank=aidLessons.flatMap(({questions},topic)=>questions.map(([ask,correct,b,c,why,section])=>({
    topic,ask,options:[correct,b,c],why,section
  })));
  const ids=t=>bank.flatMap((item,i)=>item.topic===t?[i]:[]);
  const shuffle=arr=>{
    const a=arr.slice();
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[j],a[i]]=[a[i],a[j]];
    }
    return a;
  };
  function sample(perTopic,total){
    const base=[],rest=[];
    aidLessons.forEach((_,i)=>{
      const rows=shuffle(ids(i));
      base.push(...rows.splice(0,perTopic));
      rest.push(...rows);
    });
    return shuffle(base.concat(shuffle(rest).slice(0,total-base.length)));
  }
  function create(){
    const order=sample(3,50);
    return {serial:Date.now(),order,choices:order.map(()=>shuffle([0,1,2])),answers:[]};
  }
  const inRange=(n,limit=3)=>Number.isInteger(n)&&n>=0&&n<limit;
  function valid(r){
    if(!r||!Number.isSafeInteger(r.serial)||![r.order,r.choices,r.answers].every(Array.isArray)||
      r.order.length!==50||r.choices.length!==50||r.answers.length>50||
      new Set(r.order).size!==50||!Array.from(r.order).every(i=>inRange(i,bank.length)))return false;
    return Array.from(r.choices).every(a=>Array.isArray(a)&&a.length===3&&
      new Set(a).size===3&&Array.from(a).every(n=>inRange(n)))&&
      Array.from(r.answers).every(n=>inRange(n))&&
      aidLessons.every((_,i)=>r.order.filter(id=>bank[id].topic===i).length>=3);
  }
  const score=r=>r.answers.filter(n=>n===0).length;
  return {bank,ids,shuffle,sample,create,valid,score,passed:r=>valid(r)&&r.answers.length===50&&score(r)>=47};
})();
