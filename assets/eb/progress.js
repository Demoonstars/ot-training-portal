'use strict';
const ebProgress = (() => {
  const size = 50;
  const key = group => 'ot-training:eb:v1:' + group;
  const index = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;
  const permutation = (a, n) => Array.isArray(a) && a.length === n &&
    new Set(a).size === n && a.every(i => index(i, n));
  function readMarks(target,run){
    if(Array.isArray(run.marked)){
      const selected=new Set(run.marked.slice(0,size));
      const marks=target.answers.map((_,i)=>i).filter(i=>selected.has(i));
      if(marks.length)target.marked=marks;
    }
    return target;
  }

  function read(group) {
    const current = Number(group) === 2 && localStorage.getItem(key(group) + ':pdf');
    const data = JSON.parse(current || localStorage.getItem(key(group)) || '{}');
    const limit = current ? 43 : 5;
    const state = { done: [], lesson: 0, exam: null };
    if (Array.isArray(data?.done)) state.done = [...new Set(data.done.filter(n => index(n, limit)))];
    if (index(data?.lesson, limit)) state.lesson = data.lesson;
    if(data?.opened===true)state.opened=true;
    const run = data?.exam;
    if (Number(group) === 2) {
      // v1 хранит задания из другой базы. Сохраняем отметки чтения, не переносим чужие ключи.
      // Отдельно от результатов теста сохраняем последнее решение каждого учебного задания.
      state.cards=Array.isArray(data?.cards)?data.cards.slice(0,151).map(n=>n===1||n===2?n:0):[];
      state.saved = Array.isArray(data?.saved) ? [...new Set(data.saved.filter(n => index(n,limit)))] : [];
      function attempt(run){
        if (current && Array.isArray(run?.order) && run.order.length === size &&
            new Set(run.order).size === size && run.order.every(id => index(id,151)) &&
            Array.isArray(run.variants) && run.variants.length === size &&
            Array.isArray(run.answers) && run.answers.length <= size &&
            run.variants.every((v,i) => {
              const count = typeof questions2 === 'undefined' ? v?.length : (questions2[run.order[i]]||cases2[run.order[i]-questions2.length]).options.length;
              return [3,4,5].includes(count) && permutation(v,count) &&
                (i >= run.answers.length || index(run.answers[i],count));
            })) {
          const {order,variants,answers,id,owner,start,end,agreed,sent}=run;
          const exam={order,variants,answers};
          if(id===undefined){
            if(run.revision===2)exam.revision=2;
            return readMarks(exam,run);
          }
          if(typeof id==='string' && /^EB2-[a-f0-9]{32}$/.test(id) &&
            typeof owner==='string' && /^[a-f0-9]{64}$/.test(owner) &&
            [agreed,start].every(t=>Number.isSafeInteger(t) && t>0 && t<=8640000000000000) &&
            agreed<=start && (answers.length<size || (Number.isSafeInteger(end) && start<=end && end<=8640000000000000))) {
            const record={...exam,id,owner,start,agreed};
            if(answers.length===size) Object.assign(record,{end,sent:sent===true});
            return record;
          }
        }
        return null;
      }
      if(Number.isSafeInteger(data?.reviewAt)&&data.reviewAt>0&&data.reviewAt<8640000000000000)state.reviewAt=data.reviewAt;
      if(Number.isSafeInteger(data?.reviewDone)&&data.reviewDone>0&&data.reviewDone<8640000000000000)
        state.reviewDone=data.reviewDone;
      if(data?.winterReview===true)state.winterReview=true;
      if(data?.perfect===true)state.perfect=true;
      if(data?.corrected===true)state.corrected=true;
      state.exam=attempt(run);
      const practice=attempt(data?.practice);
      state.practice=practice?.id?null:practice;
      if(state.practice?.answers.length===size && score(state.practice)===size)state.perfect=true;
      return state;
    }
    if (permutation(run?.order, size) && Array.isArray(run.variants) &&
        run.variants.length === size && run.variants.every(a => permutation(a, 3)) &&
        Array.isArray(run.answers) && run.answers.length <= size && run.answers.every(i => index(i, 3))) {
      state.exam = {order: run.order, variants: run.variants, answers: run.answers};
    }
    return state;
  }

  // В III группе номера 291–340 соответствуют 50 задачам прежнего курса.
  const shiftKey=key(3)+':shift1';
  function readShift(data){
    const unique=(list,n)=>Array.isArray(list)?[...new Set(list.filter(v=>index(v,n)))]:[];
    const state={shift:true,lesson:index(data?.lesson,20)?data.lesson:0,done:unique(data?.done,20),
      saved:unique(data?.saved,20),missed:unique(data?.missed,341),exam:null};
    const run=data?.exam;
    if(data?.opened===true)state.opened=true;
    if(!['core','mixed','archive'].includes(run?.mode)||!Array.isArray(run.order)||
      run.order.length!==size||unique(run.order,341).length!==size||
      run.order.filter(n=>n>=291).length!==({core:0,mixed:10,archive:50})[run.mode]||
      !Array.isArray(run.answers)||run.answers.length>size||
      !Array.isArray(run.variants)||run.variants.length!==size)return state;
    if(!run.variants.every((v,i)=>[3,4,5].includes(v?.length)&&permutation(v,v.length)&&
      (i>=run.answers.length||index(run.answers[i],v.length))))return state;
    state.exam=readMarks({mode:run.mode,order:run.order,variants:run.variants,answers:run.answers},run);
    return state;
  }
  function shift(){
    const stored=localStorage.getItem(shiftKey);
    if(stored)return readShift(JSON.parse(stored));
    const {lesson,done,exam}=read(3);
    return readShift({lesson,done,exam:exam&&{...exam,mode:'archive',order:exam.order.map(i=>i+291)}});
  }
  function changeShift(expected,change){
    const commit=()=>{
      const next=shift();
      if(expected!==undefined&&JSON.stringify(next.exam)!==expected)return null;
      change(next);
      localStorage.setItem(shiftKey,JSON.stringify(next));
      return next;
    };
    return globalThis.navigator?.locks?.request
      ? navigator.locks.request(shiftKey,commit)
      : Promise.resolve().then(commit);
  }

  function score(run) {
    return run.answers.filter(a => a === 0).length;
  }

  // Сначала возвращаем человека к открытой теме, затем ищем ближайшую неизученную.
  function nextTopic({lesson,done},total){
    for(let n=0;n<total;n++){
      const i=(lesson+n)%total;
      if(!done.includes(i))return i;
    }
    return -1;
  }
  function interruptedIntro(){
    const ns='ot-training:eb:1:v1:';
    const get=id=>{try{return JSON.parse(localStorage.getItem(ns+id));}catch{return null;}};
    const done=Array.from({length:8},(_,i)=>i).filter(i=>get('read-'+i)===true);
    const last=get('last'),test=get('test20');
    const valid=Array.isArray(test?.order)&&test.order.length===20&&new Set(test.order).size===20&&
      test.order.every(id=>index(id,96))&&Array.isArray(test.variants)&&test.variants.length===20&&
      test.variants.every(a=>permutation(a,3))&&Array.isArray(test.answers)&&test.answers.length<=20&&
      test.answers.every(a=>index(a,3));
    return {lesson:index(last,8)?last:0,opened:index(last,8),done,practice:valid?test:null};
  }
  function overview(group){
    const data=group===1?interruptedIntro():group===2?read(2):shift();
    const total=[0,8,43,20][group],length=group===1?20:50;
    const run=group===3?data.exam:data.practice;
    const answers=run?.answers.length;
    return {
      total,length,answers,correct:answers===length?score(run):null,
      next:data.opened||data.done.length||data.lesson?nextTopic(data,total):-1,
      completed:data.done.length
    };
  }
  const shortcuts=new Map();
  function update() {
    document.querySelectorAll('[data-eb-status]').forEach(node=>{
      const group=Number(node.dataset.ebStatus);
      const slot=(node.closest?.('.program')||node.parentElement)?.querySelector('.waypoint');
      if(!slot){
        // В старой разметке видна только строка состояния.
        node.textContent=node.dataset.default||'';
        try{
          const {total,length,answers,correct,completed}=overview(group);
          if(answers!==undefined){
            const finish=correct!==null,pass=correct>=length-3;
            const badge=group===2?'Тренировка · '+(finish?(pass?'Зачёт ':'Незачёт '):''):
              (finish?(pass?'Сдано':'Не сдано'):'Тест')+' · ';
            node.textContent=badge+(correct??answers)+(group===2&&finish?'/':' из ')+length;
          }else if(completed)node.textContent='Изучено тем · '+completed+' из '+total;
        }catch{}
        return;
      }
      if(!shortcuts.has(slot))shortcuts.set(slot,slot.firstElementChild);
      const initial=shortcuts.get(slot);
      const file=initial.getAttribute('href').split('#')[0];
      const dial=node.parentElement.querySelector('.equipment');
      dial?.style.removeProperty('--read-arc');
      // Вставляем только подписи, рассчитанные из чисел. Данные именного режима не читаем.
      const items=[];
      function add(target,title,description){
        const link=document.createElement('a');
        link.href=file+'#'+target;
        link.textContent=title;
        link.setAttribute('aria-label',description+', группа '+'I'.repeat(group));
        items.push(link);
      }
      node.textContent=node.dataset.default;
      try{
        const {total,length,next,completed,answers,correct}=overview(group);
        if(completed)dial?.style.setProperty('--read-arc',completed/total+'turn');
        if(next>=0)add('lesson-'+(next+1),(answers===undefined?'Продолжить · тема ':'Тема ')+(next+1),'Продолжить с темы '+(next+1));
        if(answers!==undefined){
          const ready=answers===length;
          const name=ready?(correct>=length-3?'Зачёт':'Незачёт'):'Тест';
          const value=ready?correct:answers;
          add(group===3?'exam':'training',name+' · '+value+'/'+length,
            (ready?'Итоги тренировки, '+name+', верно ':'Продолжить тренировку, отвечено ')+value+' из '+length);
        }
        if(completed||next>=0)node.textContent='Изучено тем · '+completed+' из '+total;
      }catch{ /* Без хранилища остаются обычные ссылки. */ }
      slot.classList.toggle('returning',items.length>0);
      slot.replaceChildren(...(items.length?items:[initial]));
    });
  }
  window.addEventListener('pageshow', update);
  window.addEventListener('storage',e=>{if(!e?.key||e.key.startsWith('ot-training:eb:'))update();});
  function started() {
    try {
      const intro=interruptedIntro();
      return intro.opened||!!intro.done.length||!!intro.practice||!!localStorage.getItem('ot-training:eb:1:v1:test')||[2,3].some(group => {
        const {exam, practice, done, lesson, opened} = group===3?shift():read(group);
        return (group===3&&exam) || practice || done.length || lesson || opened;
      });
    } catch { return false; }
  }
  // Запись только после чтения последнего состояния внутри блокировки.
  // Устаревший ответ, сброс или перезапуск не заменяют более новую попытку.
  function updateCourse(expected,mutate){
    const commit=()=>{
      const next=read(2);
      if(expected!==undefined&&JSON.stringify(next.practice)!==expected)return null;
      mutate(next);
      localStorage.setItem(key(2)+':pdf',JSON.stringify(next));
      return next;
    };
    return globalThis.navigator?.locks?.request
      ? navigator.locks.request(key(2),commit)
      : Promise.resolve().then(commit);
  }
  return {read, nextTopic, overview, shift, shiftKey, changeShift, score, started, updateCourse, save(group, state) { localStorage.setItem(key(group) + (Number(group) === 2 ? ':pdf' : ''), JSON.stringify(state)); }};
})();
