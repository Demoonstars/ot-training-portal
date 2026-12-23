'use strict';
const ebProgress = (() => {
  const size = 50;
  const key = group => 'ot-training:eb:v1:' + group;
  const index = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;
  const permutation = (a, n) => Array.isArray(a) && a.length === n &&
    new Set(a).size === n && a.every(i => index(i, n));

  function read(group) {
    const current = Number(group) === 2 && localStorage.getItem(key(group) + ':pdf');
    const data = JSON.parse(current || localStorage.getItem(key(group)) || '{}');
    const limit = current ? 43 : 5;
    const state = { done: [], lesson: 0, exam: null };
    if (Array.isArray(data?.done)) state.done = [...new Set(data.done.filter(n => index(n, limit)))];
    if (index(data?.lesson, limit)) state.lesson = data.lesson;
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
            return exam;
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
    if(!['core','mixed','archive'].includes(run?.mode)||!Array.isArray(run.order)||
      run.order.length!==size||unique(run.order,341).length!==size||
      run.order.filter(n=>n>=291).length!==({core:0,mixed:10,archive:50})[run.mode]||
      !Array.isArray(run.answers)||run.answers.length>size||
      !Array.isArray(run.variants)||run.variants.length!==size)return state;
    if(!run.variants.every((v,i)=>[3,4,5].includes(v?.length)&&permutation(v,v.length)&&
      (i>=run.answers.length||index(run.answers[i],v.length))))return state;
    state.exam={mode:run.mode,order:run.order,variants:run.variants,answers:run.answers};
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

  function update() {
    document.querySelectorAll('[data-eb-status]').forEach(node => {
      try {
        const data=Number(node.dataset.ebStatus)===3&&localStorage.getItem(shiftKey)?shift():read(node.dataset.ebStatus);
        const {done,practice}=data;
        const exam=Number(node.dataset.ebStatus)===2?null:data.exam;
        if(Number(node.dataset.ebStatus)===2 && practice){
          node.textContent='Тренировка · '+(practice.answers.length<size
            ? practice.answers.length+' из 50'
            : (score(practice)>=47?'Зачёт':'Незачёт')+' '+score(practice)+'/50');
          return;
        }
        const count = exam?.answers.length;
        node.textContent = exam ? count === size
          ? (score(exam) >= size - 3 ? 'Сдано' : 'Не сдано') + ' · ' + score(exam) + ' из ' + size
          : 'Тест · ' + count + ' из ' + size
          : done.length ? 'Изучено тем · ' + done.length + (Number(node.dataset.ebStatus) === 2 ? ' из 43' : data.shift?' из 20':' из 5') : node.dataset.default;
      } catch { node.textContent = node.dataset.default; }
    });
  }
  window.addEventListener('pageshow', update);
  window.addEventListener('storage', update);
  function started() {
    try {
      return localStorage.getItem('ot-training:eb:1:v1:last') !== null ||
        !!localStorage.getItem('ot-training:eb:1:v1:test') || [2,3].some(group => {
        const {exam, practice, done, lesson} = group===3?shift():read(group);
        return (group===3&&exam) || practice || done.length || lesson;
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
  return {read, shift, shiftKey, changeShift, score, started, updateCourse, save(group, state) { localStorage.setItem(key(group) + (Number(group) === 2 ? ':pdf' : ''), JSON.stringify(state)); }};
})();
