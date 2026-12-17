'use strict';
const ebProgress = (() => {
  const size = 50;
  const key = group => 'ot-training:eb:v1:' + group;
  const index = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;
  const permutation = (a, n) => Array.isArray(a) && a.length === n &&
    new Set(a).size === n && a.every(i => index(i, n));

  function read(group) {
    const data = JSON.parse(localStorage.getItem(key(group)) || '{}');
    const state = { done: [], lesson: 0, exam: null };
    if (Array.isArray(data?.done)) state.done = [...new Set(data.done.filter(n => index(n, 5)))];
    if (index(data?.lesson, 5)) state.lesson = data.lesson;
    const run = data?.exam;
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
        const {exam, done} = read(node.dataset.ebStatus);
        const count = exam?.answers.length;
        node.textContent = exam ? count === size
          ? (score(exam) >= size - 3 ? 'Сдано' : 'Не сдано') + ' · ' + score(exam) + ' из ' + size
          : 'Тест · ' + count + ' из ' + size
          : done.length ? 'Изучено тем · ' + done.length + ' из 5' : node.dataset.default;
      } catch { node.textContent = node.dataset.default; }
    });
  }
  window.addEventListener('pageshow', update);
  window.addEventListener('storage', update);
  function started() {
    try {
      return [2,3].some(group => {
        const {exam, done, lesson} = read(group);
        return exam || done.length || lesson;
      });
    } catch { return false; }
  }
  return {read, score, started, save(group, state) { localStorage.setItem(key(group), JSON.stringify(state)); }};
})();
