'use strict';
const academy = (() => {
  const topics = [...lessons.map(t=>({...t,section:'Основной курс',source:t.ref})), ...library];
  // Нулевой индекс в движке означает верный ответ. У каждого вопроса свой порядок показа.
  const bank = questions2.map(({correct,options,...q},id)=>({
    ...q,id,options:[options[correct],...options.filter((_,i)=>i!==correct)]
  }));
  function shuffle(items) {
    const a=items.slice();
    for(let i=a.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  function createExam() {
    const order=shuffle(bank.map(q=>q.id)).slice(0,50);
    return {order,variants:order.map(id=>shuffle(bank[id].options.map((_,i)=>i))),answers:[]};
  }
  return {topics, bank, createExam};
})();
