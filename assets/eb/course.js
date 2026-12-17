'use strict';
(() => {
  const group = Number(document.body.dataset.group);
  const roman = 'I'.repeat(group);
  const view = document.querySelector('#view');
  const warning = document.querySelector('#storage-warning');
  const bank = lessons.flatMap((lesson, topic) => lesson.questions.map(
    ([title, correct, b, c, explanation, source]) =>
      ({title, options: [correct, b, c], explanation, source, topic})
  ));
  const limit = 3;
  let state = {lesson: 0, done: [], exam: null};
  let practice;
  function load() {
    try { state = ebProgress.read(group); }
    catch { warning.hidden = false; }
  }
  function save() {
    try { ebProgress.save(group, state); }
    catch { warning.hidden = false; }
  }

  // Fisher–Yates. Сохраняем идентификаторы вариантов, а не позиции на экране.
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  function createRun(topic) {
    const order = shuffle(bank.map((_, i) => i).filter(i => topic == null || bank[i].topic === topic));
    return {topic, order, variants: order.map(() => shuffle([0, 1, 2])), answers: []};
  }

  const references = [
    ['372952', '№ 903н · Охрана труда при эксплуатации электроустановок'],
    ['428583', '№ 811 · Эксплуатация электроустановок потребителей'],
    ['374368', '№ 796 · Работа с персоналом'],
    ['477698', '№ 220н · Порядок оказания первой помощи'],
    ['541956/c8dc05b6dad8df48f122171913e6115a39484fbf', 'Перечень вопросов Ростехнадзора для потребителей от 10.08.2026']
  ];

  function sources() {
    return `<details class="refs"><summary>Документы и дополнительные материалы</summary>
      <p>Проверено 17 декабря 2026 года. Номера пунктов без указания приказа относятся к Правилам № 903н.</p>
      ${references.map(([id, title]) => `<a target="_blank" rel="noopener noreferrer" href="https://www.consultant.ru/document/cons_doc_LAW_${id}/">${title} ↗</a>`).join('')}
      <a target="_blank" rel="noopener noreferrer" href="https://82.mchs.gov.ru/deyatelnost/poleznaya-informaciya/rekomendacii-naseleniyu/esli-vy-obnaruzhili-oborvannye-elektricheskie-provoda">МЧС · Оборванные провода ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://mchs.gov.ru/deyatelnost/bezopasnost-grazhdan/serdechno-legochnaya-reanimaciya-slr_3">МЧС · Сердечно-лёгочная реанимация ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://docs.cntd.ru/document/1200193070">ГОСТ Р 50571.4.41-2022 · Защита от поражения током ↗</a>
      <a target="_blank" rel="noopener noreferrer" href="https://openstax.org/books/physics/pages/19-1-ohms-law">OpenStax · Закон Ома (на английском) ↗</a>
      ${group === 2 ? '<a href="assets/Electrical%20safety%20group%202.pdf" target="_blank" rel="noopener noreferrer">Дополнительное пособие портала · PDF, 129 стр. ↗</a><p>Для нормативных требований сверяйтесь с действующими приказами.</p>' : ''}
    </details>`;
  }

  function display(html) {
    // Все шаблоны заполняются только локальными данными курса и проверенными числовыми индексами.
    view.innerHTML = html;
    const heading = view.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
    window.scrollTo(0, 0);
  }
  function examLabel() {
    if (!state.exam) return 'Итоговый тест';
    return state.exam.answers.length === bank.length ? 'Посмотреть результат' : 'Продолжить тест';
  }
  function outline() {
    const n = state.done.length;
    display(`<section class="banner">
      <div><div class="over">Программа обучения</div><h1>${roman} группа</h1>
        <p>${group === 2 ? 'Научитесь распознавать опасность, выбирать инструмент и действовать при электротравме.' : 'Разберите допуск бригады, подготовку рабочего места и контроль безопасного ведения работ.'}</p>
        <div class="actions"><a class="btn" href="#lesson-${state.lesson+1}">${n === lessons.length ? 'Повторить материал' : n || state.lesson ? 'Продолжить обучение' : 'Начать обучение'} →</a>
        <a class="btn alt" href="#test">${examLabel()}</a></div>
      </div><img src="assets/eb/${group === 2 ? 'meter' : 'panel'}.svg" alt="">
    </section>
    <div class="columns"><section class="paper"><div class="split"><h2>Содержание</h2><span>${n} из ${lessons.length} тем</span></div>
      <progress value="${n}" max="${lessons.length}" aria-label="Изучено тем"></progress>
      ${lessons.map((lesson,i) => `<a class="row" href="#lesson-${i+1}"><span class="num ${state.done.includes(i) ? 'done' : ''}">${state.done.includes(i) ? '✓' : '0'+(i+1)}</span>${lesson.title}<span>›</span></a>`).join('')}
    </section>
    <aside class="paper"><div class="over">Самопроверка</div><h2>50 вопросов</h2>
      <p>До трёх ошибок включительно. В каждой теме можно сначала потренироваться на 10 вопросах с подсказками после ответа.</p>
      <a class="btn dark" href="#test">${examLabel()} →</a>
      <p class="note">Прогресс хранится в этом браузере.</p>
    </aside></div>${sources()}`);
  }

  const back = '<a class="back" href="#materials">← К содержанию</a>';
  function lesson(i) {
    state.lesson = i;
    save();
    const item = lessons[i];
    display(`<div class="reading">${back}<article class="paper">
      <div class="over">Тема 0${i+1} / 0${lessons.length}</div><h1>${item.title}</h1>
      ${item.body.map(line => {
        const pos = line.indexOf('. ');
        return `<h2>${line.slice(0,pos)}</h2><p>${line.slice(pos+2)}</p>`;
      }).join('')}
      <div class="case"><b>Ситуация на участке</b><p>${item.example}</p></div>
      <p class="note">${item.ref}${i === 4 ? ' · МЧС, рекомендации по СЛР' : ''}</p>
      <div class="actions"><button class="btn" id="learned">${i === lessons.length-1 ? 'Завершить и перейти к тесту' : 'Изучено · следующая тема'} →</button>
      <a href="#practice-${i+1}" class="btn alt">Тренировка · 10 вопросов</a></div>
    </article>${sources()}</div>`);
    view.querySelector('#learned').onclick = () => {
      if (!state.done.includes(i)) state.done.push(i);
      state.lesson = (i+1) % lessons.length;
      save();
      location.hash = i === lessons.length-1 ? 'test' : 'lesson-' + (i+2);
    };
  }

  function intro() {
    const current = state.exam?.answers.length;
    if (current === bank.length) return result(state.exam);
    display(`<div class="reading">${back}<section class="paper">
      <div class="over">Итоговый тест · ${roman} группа</div><h1>50 вопросов</h1>
      <p>Для зачёта нужно не менее <b>47 правильных ответов</b>. Допускается до трёх ошибок. Пройдите все вопросы, даже если ошиблись больше трёх раз.</p>
      <p>Выберите один вариант и подтвердите его. Изменить принятый ответ нельзя. После завершения вы увидите результат и разбор.</p>
      <div class="case">${state.exam ? `Сохранено ответов: ${current} из 50. Порядок вопросов и вариантов сохранён.` : 'В каждой попытке вопросы и варианты перемешиваются. Ограничения по времени нет.'}</div>
      <p class="note">Авторские учебные вопросы. Правила зачёта установлены для этого тренажёра.</p>
      <button id="start" class="btn">${state.exam ? 'Продолжить тест' : 'Начать тест'} →</button>
    </section></div>`);
    view.querySelector('#start').onclick = () => {
      if (!state.exam) { state.exam = createRun(); save(); }
      location.hash = 'exam';
    };
  }

  function feedback(q, answer) {
    return `<div class="case ${answer === 0 ? 'ok' : 'wrong'}">
      <b>${answer === 0 ? 'Верно' : 'Правильный ответ'}</b><p>${q.options[0]}</p>
      <p>${q.explanation}</p><small>${q.source}</small></div>`;
  }
  function question(run) {
    const training = run === practice;
    const step = run.answers.length;
    if (step === run.order.length) return result(run);
    const q = bank[run.order[step]];
    const last = step === run.order.length - 1;
    const next = last ? 'Показать результат' : 'Следующий вопрос';
    display(`<div class="reading">
      <div class="split"><a class="back" href="${training ? '#lesson-'+(run.topic+1) : '#materials'}">← ${training ? 'К уроку' : 'К содержанию'}</a>
      <span>${training ? 'Тренировка' : 'Итоговый тест'}</span></div>
      <form class="paper">
        <div class="over">Вопрос ${step+1} из ${run.order.length}</div>
        <progress value="${step}" max="${run.order.length}" aria-label="Принято ответов"></progress>
        <h1 id="prompt">${q.title}</h1>
        <div role="radiogroup" aria-labelledby="prompt">
        ${run.variants[step].map((id,pos) => `<label><input type="radio" name="choice" value="${pos}" required><span>${q.options[id]}</span></label>`).join('')}
        </div><div id="response" role="status"></div>
        <button class="btn" type="submit" disabled>${training ? 'Проверить ответ' : last ? 'Завершить тест' : 'Подтвердить ответ'} →</button>
      </form></div>`);
    const form = view.querySelector('form');
    const btn = form.querySelector('button');
    form.onchange = () => { btn.disabled = false; };
    form.onsubmit = event => {
      event.preventDefault();
      if (run.answers.length !== step) return;
      const answer = run.variants[step][form.elements.choice.value];
      if (answer === undefined) return;
      run.answers.push(answer);
      if (!training) {
        save();
        question(run);
        return;
      }
      form.querySelectorAll('input').forEach(input => {input.disabled = true;});
      form.querySelector('#response').innerHTML = feedback(q,answer);
      btn.type = 'button';
      btn.textContent = next + ' →';
      btn.onclick = () => question(run);
      btn.scrollIntoView({block:'nearest'});
      btn.focus({preventScroll:true});
    };
  }

  function result(run) {
    const training = run === practice;
    const total = run.order.length;
    const correct = ebProgress.score(run);
    const errors = total - correct;
    const missed = run.answers.map((a,i) => i).filter(i => run.answers[i] !== 0);
    display(`<div class="reading">${back}<section class="paper">
      <div class="over">${training ? 'Тренировка' : 'Итоговый тест'} · ${roman} группа</div>
      <h1>${training ? 'Тренировка завершена' : errors <= limit ? 'Тест сдан' : 'Тест не сдан'}</h1>
      <div class="case ${errors > (training ? 0 : limit) ? 'wrong' : 'ok'}"><b>Верно ${correct} из ${total} · Ошибок ${errors}</b>
      ${training ? '' : '<p>Проходной результат — 47 из 50. Допускается не более трёх ошибок.</p>'}</div>
      <div class="actions"><button id="retry" class="btn">Пройти заново</button>
      ${training ? `<a class="btn alt" href="#lesson-${run.topic+1}">К уроку</a>` : '<a class="btn alt" href="course-electrical-safety.html">Выбор группы</a>'}</div>
      ${errors ? '<h2>Разбор ошибок</h2>' : '<p>Все ответы верны.</p>'}
      ${missed.map(i => {
        const q = bank[run.order[i]];
        return `<section class="review"><h3>${i+1}. ${q.title}</h3>
        <p>Ваш ответ — ${q.options[run.answers[i]]}</p>${feedback(q,run.answers[i])}
        <a href="#lesson-${q.topic+1}">Повторить · ${lessons[q.topic].title} →</a></section>`;
      }).join('')}
    </section>${sources()}</div>`);
    view.querySelector('#retry').onclick = () => {
      if (training) {
        practice = createRun(run.topic);
        question(practice);
      } else {
        state.exam = createRun();
        save();
        if (location.hash === '#exam') question(state.exam);
        else location.hash = 'exam';
      }
    };
  }
  function route() {
    const hash = location.hash;
    if (hash === '#test') return intro();
    if (hash === '#exam') return state.exam ? question(state.exam) : intro();
    const match = /^#(lesson|practice)-([1-5])$/.exec(hash);
    if (!match) return outline();
    const i = Number(match[2]) - 1;
    if (match[1] === 'lesson') return lesson(i);
    practice = createRun(i);
    question(practice);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pageshow', event => { if (event.persisted) { load(); route(); } });
  window.addEventListener('storage', event => {
    if (event.key === 'ot-training:eb:v1:' + group) { load(); route(); }
  });
  load();
  route();
})();
