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
  // Учебные минимумы портала. Добираем остальные вопросы из всей оставшейся базы.
  function createExam() {
    const selected=new Set();
    function take(topics,count){
      const pool=bank.filter(q=>topics.includes(q.topic)&&!selected.has(q.id));
      for(const q of shuffle(pool).slice(0,count))selected.add(q.id);
    }
    for(const topic of [5,6,7,8,9,37])take([topic],1);
    take([5,6,7,8,9],1);
    take([28,30,32,33],4);
    take([38,39],2);
    take([14,15,17],3);
    const rest=shuffle(bank.map(q=>q.id).filter(id=>!selected.has(id)));
    const order=shuffle([...selected,...rest.slice(0,50-selected.size)]);
    return {order,variants:order.map(id=>shuffle(bank[id].options.map((_,i)=>i))),answers:[]};
  }
  return {topics, bank, createExam, shuffle};
})();
