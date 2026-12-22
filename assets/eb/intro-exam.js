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
  function create(){
    const base=[],extra=[];
    for(let t=0;t<introLessons.length;t++){
      const group=shuffle(byTopic[t]);
      base.push(...group.splice(0,6));
      extra.push(...group);
    }
    const order=shuffle(base.concat(shuffle(extra).slice(0,50-base.length)));
    return {order,variants:order.map(()=>shuffle([0,1,2])),answers:[]};
  }
  const inRange=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
  function valid(r){
    if(!r||![r.order,r.variants,r.answers].every(Array.isArray)||
      r.order.length!==50||r.variants.length!==50||r.answers.length>50||
      new Set(r.order).size!==50||!Array.from(r.order).every(i=>inRange(i,bank.length)))return false;
    return Array.from(r.variants).every(row=>Array.isArray(row)&&row.length===3&&
      new Set(row).size===3&&Array.from(row).every(i=>inRange(i,3)))&&
      Array.from(r.answers).every(i=>inRange(i,3))&&
      introLessons.every((_,t)=>r.order.filter(i=>bank[i].topic===t).length>=6);
  }
  const score=r=>r.answers.filter(i=>i===0).length;
  return {bank,byTopic,create,valid,score,shuffle,passed:r=>valid(r)&&r.answers.length===50&&score(r)>=47};
})();
