'use strict';
// Только для анонимных тренировок. До завершения попытки правильные ответы не выводятся.
const ebStudy=(()=>{
  const flag=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4m0 1c6-6 8 4 15-1v10c-7 5-9-5-15 1"/></svg>`;
  function toggle(){
    return `<button type="button" class="study-pin" aria-pressed="false" aria-label="Отметить для разбора после теста">${flag}<span>Отметить для разбора</span></button>`;
  }
  function bind(root){
    const pin=root.querySelector('.study-pin');
    pin.onclick=()=>{
      const on=pin.getAttribute('aria-pressed')!=='true';
      pin.setAttribute('aria-label',on?'Отмечено · снять отметку для разбора':'Отметить для разбора после теста');
      pin.setAttribute('aria-pressed',String(on));
      pin.querySelector('span').textContent=on?'Отмечено · снять':'Отметить для разбора';
    };
    return ()=>pin.getAttribute('aria-pressed')==='true';
  }
  function positions(run){
    if(!Array.isArray(run.marked))return [];
    return run.answers.map((_,i)=>i).filter(i=>run.marked.includes(i));
  }
  function remember(run,selected){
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
  return {toggle,bind,positions,remember,list,connect,insight};
})();
