'use strict';
globalThis.academyEngine=(pack,extras=[])=>{
  const lessons=pack.lessons;
  const bank=lessons.flatMap((l,i)=>l.questions.map((q,j)=>({q,i,j})));
  const size=50,limit=3;
  const mix=items=>{
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){
      const n=Math.floor(Math.random()*(i+1));
      [a[n],a[i]]=[a[i],a[n]];
    }
    return a;
  };
  const clean=s=>s.toLowerCase().replace(/ё/g,'е').replace(/напреж/g,'напряж').replace(/помош/g,'помощ').replace(/[^a-zа-я0-9]+/g,' ').trim();
  const expansions=[
    [/шибан|током|ударил.*ток/,'электротравм'],[/шлем/,'каск'],[/не дыш|реанимац/,'слр'],
    [/не слыш|громк|беруш/,'шум'],[/ругат|нахам|скандал/,'конфликт'],[/сигнализац|загорел/,'пожар'],
    [/беспилот|дрон/,'бпла'],[/пролил|скольз/,'мокр'],[/не вышел|опоздал/,'смен'],
    [/сирен/,'оповещ'],[/кто отвечает/,'ответствен'],[/порани|порез|кровь/,'кровотеч'],
    [/сломал|поломк/,'неисправ'],[/увол|отказат/,'отказ'],[/упал|поскольз/,'паден']
  ];
  // Одна вставка, замена, пропуск или перестановка в содержательном слове.
  function close(a,b){
    if(a.length<5||Math.abs(a.length-b.length)>1)return false;
    let n=0;
    while(n<a.length&&a[n]===b[n])n++;
    if(a.length===b.length)return a.slice(n+1)===b.slice(n+1)||
      a[n]===b[n+1]&&a[n+1]===b[n]&&a.slice(n+2)===b.slice(n+2);
    return a.length>b.length?a.slice(n+1)===b.slice(n):b.slice(n+1)===a.slice(n);
  }
  let index;
  function search(s){
    const query=clean(s);
    if(!query)return lessons.map((_,i)=>i);
    if(/^(?:урок )?\d+$/.test(query)){
      const n=Number(query.split(' ').pop())-1;
      if(lessons[n])return [n];
    }
    index??=lessons.map((l,i)=>[clean([l.title,l.words,extras[i]?.title,extras[i]?.tags].join(" ")),clean([l.point,l.lead,l.steps,l.example,l.stop,extras[i]?.base,extras[i]?.check,...(extras[i]?.choices||[]).flatMap(option=>option.slice(0,4)),...l.questions.map(q=>q[0])].join(' '))]);
    const alt=expansions.filter(([re])=>re.test(query)).map(x=>x[1]);
    const parts=query.split(' ').filter(w=>!['как','что','если','мне','когда','меня','у','из','на','и','при','делать','по','с','в'].includes(w));
    return index.map(([head,body],i)=>{
      const text=head+' '+body;
      const weight=parts.reduce((sum,w)=>sum+(head.includes(w)?4:body.includes(w)?2:
        w.length>=5&&head.split(" ").some(b=>close(w,b))?3:w.length>=5&&text.includes(w.slice(0,-2))?1:0),0);
      return {i,w:weight+(head.includes(query)?6:0)+(alt.some(a=>text.includes(a))?5:0)};
    }).filter(row=>row.w).sort((a,b)=>b.w-a.w).map(row=>row.i);
  }
  function create(){
    if(bank.length<size)throw Error('Недостаточно вопросов для тренировки');
    const pools=lessons.map((_,i)=>mix(bank.flatMap((x,n)=>x.i===i?[n]:[])));
    const main=pools.flatMap(p=>p.splice(0,Math.min(3,Math.floor(size/lessons.length))));
    const order=mix(main.concat(mix(pools.flat()).slice(0,size-main.length)));
    return {start:Date.now(),rev:pack.version,order,choices:order.map(()=>mix([0,1,2])),answers:[],flags:[]};
  }
  const range=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
  const set=(a,n)=>Array.isArray(a)&&a.length<=n&&new Set(a).size===a.length&&a.every(k=>range(k,n));
  function valid(r){
    return r?.rev===pack.version&&Number.isSafeInteger(r.start)&&set(r.order,bank.length)&&r.order.length===size&&
      Array.isArray(r.choices)&&r.choices.length===size&&r.choices.every(a=>set(a,3)&&a.length===3)&&
      Array.isArray(r.answers)&&r.answers.length<=size&&r.answers.every(i=>range(i,3))&&set(r.flags,r.answers.length);
  }
  function mark(r,value,flag){
    if(!valid(r)||r.answers.length===size||!range(value,3))return null;
    const i=r.answers.length;
    return {...r,answers:r.answers.concat(value),flags:flag?r.flags.concat(i):r.flags};
  }
  function score(r){
    if(!valid(r)||r.answers.length!==size)return null;
    const missed=r.answers.flatMap((x,n)=>x?[r.order[n]]:[]);
    return {points:size-missed.length,passed:missed.length<=limit,missed};
  }
  return {bank,size,limit,mix,search,create,valid,mark,score,range};
};
