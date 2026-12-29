'use strict';
// Только для анонимных тренировок. До завершения попытки правильные ответы не выводятся.
const ebStudy=(()=>{
  const flag=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4m0 1c6-6 8 4 15-1v10c-7 5-9-5-15 1"/></svg>`;
  function toggle(){
    return `<button type="button" class="study-pin" aria-pressed="false" aria-label="Отметить для разбора после теста">${flag}<span>Отметить для разбора</span></button>`;
  }
  // Черновик живёт в одной вкладке отдельно от подтверждённых ответов.
  // Для старых попыток без идентификатора сверяем всю перестановку заданий.
  const step=run=>JSON.stringify([run.startedAt,run.mode,run.revision,run.order,run.variants,run.answers.length]);
  const progressKeys=[null,'ot-training:eb:1:v1:test20','ot-training:eb:v1:2:pdf','ot-training:eb:v1:3:shift1'];
  let active=null;
  function discard(key=active?.key){
    if(!key)return;
    try{sessionStorage.removeItem(key);}catch{}
    active=null;
  }
  // В другой вкладке могли подтвердить ответ или заменить попытку во время паузы.
  globalThis.addEventListener?.('storage',e=>{
    if(!active)return;
    if(e.key===null)return discard();
    const {group,id}=active;
    if(e.key!==progressKeys[group])return;
    try{
      const state=JSON.parse(localStorage.getItem(e.key));
      const run=group===1?state:group===2?state?.practice:state?.exam;
      if(!run||step(run)!==id)discard();
    }catch{discard();}
  });
  function bind(root,run,group){
    const key='ot-training:eb:draft:'+group,id=step(run);
    const pin=root.querySelector('.study-pin');
    const submit=root.querySelector('button[type=submit],[data-act=answer]');
    const note=root.querySelector('.draft-note');
    const marked=()=>pin.getAttribute('aria-pressed')==='true';
    const setPin=on=>{
      pin.setAttribute('aria-label',on?'Отмечено · снять отметку для разбора':'Отметить для разбора после теста');
      pin.setAttribute('aria-pressed',String(on));
      pin.querySelector('span').textContent=on?'Отмечено · снять':'Отметить для разбора';
    };
    function update(restored=false){
      const input=root.querySelector('input[name=answer]:checked');
      const answer=input?Number(input.value):null;
      submit.disabled=!input;
      const letter=input?'АБВГД'[run.variants[run.answers.length].indexOf(answer)]:'';
      note.textContent=restored?(input?'Черновик восстановлен. Выбран вариант '+letter+'.':'Черновик восстановлен. Вопрос отмечен.'):
        input?'Вариант '+letter+' ещё не подтверждён.':marked()?'Вопрос отмечен для разбора.':'Выберите один ответ.';
      if(restored)return;
      if(!input&&!marked())return discard();
      active={key,group,id,answer,marked:marked()};
      try{sessionStorage.setItem(key,JSON.stringify(active));}
      catch{
        // Если квота исчерпана, оставляем свежий выбор в памяти до перезагрузки.
        try{sessionStorage.removeItem(key);}catch{}
      }
    }
    pin.onclick=()=>{setPin(!marked());update();};
    root.onchange=()=>update();
    let saved=active;
    if(!saved)try{saved=JSON.parse(sessionStorage.getItem(key));}catch{discard(key);}
    if(saved?.group===group&&saved.id===id&&typeof saved.marked==='boolean'&&
       (saved.answer===null&&saved.marked||run.variants[run.answers.length].includes(saved.answer))){
      active={key,group,id,answer:saved.answer,marked:saved.marked};
      if(saved.answer!==null)root.querySelector('input[name=answer][value="'+saved.answer+'"]').checked=true;
      setPin(saved.marked);
      update(true);
    }else{
      if(saved)discard(key);
      update();
    }
    return marked;
  }
  function positions(run){
    if(!Array.isArray(run.marked))return [];
    return run.answers.map((_,i)=>i).filter(i=>run.marked.includes(i));
  }
  function remember(run,selected){
    if(active&&active.id===step(run))discard();
    if(selected)run.marked=[...positions(run),run.answers.length];
  }
  function list(run,bank){
    const marked=positions(run);
    if(!marked.length||run.answers.length!==run.order.length)return '';
    return `<details class="study-list"><summary>${flag}Отмеченные вопросы · ${marked.length}</summary>
      <p>Откройте вопрос, чтобы сверить свой ответ с объяснением.</p>
      ${marked.map(i=>{
        const q=bank[run.order[i]];
        return `<button type="button" data-marked="${i}"><strong>№ ${i+1} · ${run.answers[i]?'Ошибка':'Верно'}</strong>${q.ask||q.title}</button>`;
      }).join('')}</details>`;
  }
  function connect(root,run,findCard){
    const box=root.querySelector('.study-list');
    if(!box)return;
    const jump=target=>{
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'center'});
    };
    for(const entry of box.querySelectorAll('button[data-marked]')){
      const node=findCard(run.order[Number(entry.dataset.marked)]);
      if(!node)continue;
      const back=document.createElement('button');
      back.type='button';
      back.className='study-back';
      back.textContent='↑ К отмеченным вопросам';
      back.onclick=()=>{box.open=true;jump(entry);};
      node.append(back);
      entry.onclick=()=>{
        for(let x=node;x&&x!==root;x=x.parentElement)if(x.tagName==='DETAILS')x.open=true;
        const summary=node.querySelector('summary');
        summary.focus({preventScroll:true});
        summary.scrollIntoView({block:'start'});
      };
    }
  }
  // Пояснение относится к конкретной формулировке в учебнике или завершённом разборе.
  function insight(tip){
    if(!tip)return '';
    return `<div class="rule-insight"><strong><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7 11l2.4 2.4L14 8"/></svg>На что обратить внимание</strong><p>${tip}</p></div>`;
  }
  function reviewLabel(n){
    const word=n%10===1&&n!==11?'ошибку':[2,3,4].includes(n%10)&&![12,13,14].includes(n)?'ошибки':'ошибок';
    return 'Разобрать '+n+' '+word;
  }
  return {toggle,bind,positions,remember,list,connect,insight,reviewLabel};
})();
