'use strict';
const introExam=(()=>{
  const bank=[...introWork,...introRescue].map((q,i)=>({...q,section:introSections[q.topic][i%8]})).concat(introShift);
  const ids=bank.map((_,i)=>i);
  const byTopic=introLessons.map((_,topic)=>ids.filter(i=>bank[i].topic===topic));
  function shuffle(array){
    const deck=[...array];
    for(let i=deck.length-1;i>0;i--){
      const k=Math.floor(Math.random()*(i+1));
      [deck[i],deck[k]]=[deck[k],deck[i]];
    }
    return deck;
  }
  const length=20,limit=3,threshold=length-limit;
  // Две задачи из каждой темы, ещё в четырёх случайных темах по одной.
  // В каждой теме 12 заданий, поэтому можно исключить всю прошлую попытку.
  function create(previous){
    const used=new Set(valid(previous)?previous.order:[]);
    const more=shuffle(byTopic.map((_,t)=>t)).slice(0,length-2*byTopic.length);
    const order=shuffle(byTopic.flatMap((group,t)=>
      shuffle(group.filter(id=>!used.has(id))).slice(0,more.includes(t)?3:2)));
    return {order,variants:order.map(()=>shuffle([0,1,2])),answers:[],startedAt:Date.now()};
  }
  const inRange=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
  function check(r,count,low,high){
    if(!r||![r.order,r.variants,r.answers].every(Array.isArray)||
      r.order.length!==count||r.variants.length!==count||r.answers.length>count||
      new Set(r.order).size!==count||!Array.from(r.order).every(i=>inRange(i,bank.length)))return false;
    return Array.from(r.variants).every(row=>Array.isArray(row)&&row.length===3&&
      new Set(row).size===3&&Array.from(row).every(i=>inRange(i,3)))&&
      Array.from(r.answers).every(i=>inRange(i,3))&&
      introLessons.every((_,t)=>{
        const n=r.order.filter(i=>bank[i].topic===t).length;
        return n>=low&&n<=high;
      });
  }
  const valid=r=>check(r,length,2,3);
  const legacy=r=>check(r,50,6,8);
  const score=r=>r.answers.filter(i=>i===0).length;
  return {bank,byTopic,create,valid,legacy,score,shuffle,length,limit,threshold,
    passed:r=>valid(r)&&r.answers.length===length&&score(r)>=threshold};
})();
