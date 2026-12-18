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
      state.saved = Array.isArray(data?.saved) ? [...new Set(data.saved.filter(n => index(n,limit)))] : [];
      function attempt(run){
        if (current && Array.isArray(run?.order) && run.order.length === size &&
            new Set(run.order).size === size && run.order.every(id => index(id,121)) &&
            Array.isArray(run.variants) && run.variants.length === size &&
            Array.isArray(run.answers) && run.answers.length <= size &&
            run.variants.every((v,i) => {
              const count = typeof questions2 === 'undefined' ? v?.length : questions2[run.order[i]].options.length;
              return [3,4,5].includes(count) && permutation(v,count) &&
                (i >= run.answers.length || index(run.answers[i],count));
            })) {
          const {order,variants,answers,id,owner,start,end,agreed,sent}=run;
          const exam={order,variants,answers};
          if(id===undefined) return exam;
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
      state.exam=attempt(run);
      const practice=attempt(data?.practice);
      state.practice=practice?.id?null:practice;
      return state;
    }
    if (permutation(run?.order, size) && Array.isArray(run.variants) &&
        run.variants.length === size && run.variants.every(a => permutation(a, 3)) &&
        Array.isArray(run.answers) && run.answers.length <= size && run.answers.every(i => index(i, 3))) {
      state.exam = {order: run.order, variants: run.variants, answers: run.answers};
    }
    return state;
  }

  function score(run) {
    return run.answers.filter(a => a === 0).length;
  }

  function update() {
    document.querySelectorAll('[data-eb-status]').forEach(node => {
      try {
        const {exam, done, practice} = read(node.dataset.ebStatus);
        if(Number(node.dataset.ebStatus)===2 && (exam||practice)){
          const describe=(r,label)=>label+' · '+(r.answers.length<size
            ? r.answers.length+' из 50'
            : (score(r)>=47?'Зачёт':'Незачёт')+' '+score(r)+'/50');
          node.textContent=[
            exam && (exam.id?describe(exam,'Тест')+(exam.answers.length<size?'':exam.sent?' · Запись подтверждена':' · Запись не подтверждена'):describe(exam,'Локально')),
            practice && describe(practice,'Тренировка')
          ].filter(Boolean).join(' / ');
          return;
        }
        const count = exam?.answers.length;
        node.textContent = exam ? count === size
          ? (score(exam) >= size - 3 ? 'Сдано' : 'Не сдано') + ' · ' + score(exam) + ' из ' + size
          : 'Тест · ' + count + ' из ' + size
          : done.length ? 'Изучено тем · ' + done.length + (Number(node.dataset.ebStatus) === 2 ? ' из 43' : ' из 5') : node.dataset.default;
      } catch { node.textContent = node.dataset.default; }
    });
  }
  window.addEventListener('pageshow', update);
  window.addEventListener('storage', update);
  function started() {
    try {
      return [2,3].some(group => {
        const {exam, practice, done, lesson} = read(group);
        return exam || practice || done.length || lesson;
      });
    } catch { return false; }
  }
  return {read, score, started, save(group, state) { localStorage.setItem(key(group) + (Number(group) === 2 ? ':pdf' : ''), JSON.stringify(state)); }};
})();
