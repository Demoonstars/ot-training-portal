// Запуск из корня проекта — node --test tests/intro.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const source = path => readFileSync(join(__dirname, '..', path), 'utf8');
const scripts = ['work', 'rescue', 'lessons', 'shift', 'exam'].map(name => source('assets/eb/intro-' + name + '.js'));
// Воспроизводим порядок розыгрышей, не меняя Math.random у остальных тестов.
let seed = 7943;
const math = Object.create(Math);
math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const { introWork, introRescue, introLessons, introSources, introExam, introPairs, introTraps } = vm.runInNewContext(
  scripts.join('\n') + '\n;({introWork, introRescue, introLessons, introSources, introExam, introPairs, introTraps})',
  { Math: math }
);
const { bank } = introExam;
const text = value => typeof value === 'string' && value.trim().length > 0;
const pair = entry => Array.isArray(entry) && entry.length === 2 && entry.every(text);

test('I группа · 96 заданий, по двенадцать на тему, с разбором и источником', () => {
  assert.equal(introWork.length, 32);
  assert.equal(introRescue.length, 32);
  assert.equal(bank.length, 96);
  const questions = new Set();
  const saved=[...introWork,...introRescue];
  for (const [id, q] of bank.entries()) {
    const original = saved[id];
    if (original) for (const key of ['topic', 'ask', 'options', 'why', 'source']) {
      assert.deepEqual(q[key], original[key], 'Нарушена связь с заданием ' + id + ', поле ' + key);
    }
    assert.ok(Number.isInteger(q.section) && pair(introLessons[q.topic].parts[q.section-1]), q.ask);
    assert.equal(q.topic, id<64 ? Math.floor(id / 8) : Math.floor((id-64)/4), 'Нарушен порядок тем у задания ' + id);
    assert.ok([q.ask, q.why, q.source].every(text), 'Пропуск в задании ' + id);
    const ask = q.ask.trim().toLowerCase();
    assert.ok(!questions.has(ask), q.ask);
    questions.add(ask);
    assert.ok(Array.isArray(q.options) && q.options.length === 3 && q.options.every(text), q.ask);
    assert.equal(new Set(q.options.map(s => s.trim().toLowerCase())).size, 3, q.ask);
  }
});

test('I группа · в каждом уроке есть объяснение, устный вопрос и ссылки на источники', () => {
  assert.equal(introLessons.length, 8);
  assert.equal(new Set(introLessons.map(lesson => lesson.title)).size, 8);
  introLessons.forEach((lesson, topic) => {
    const { title, short, scene, rule, parts, oral, refs, stop } = lesson;
    assert.ok([title, short, scene, rule, stop].every(text), 'Неполный урок ' + topic);
    assert.ok(Array.isArray(parts) && parts.length && parts.every(pair), title);
    assert.ok(pair(oral), title);
    assert.ok(Array.isArray(refs) && refs.length, title);
    for (const key of refs) {
      assert.ok(Object.hasOwn(introSources, key) && introSources[key], title + ' · ' + key);
    }
    assert.equal(bank.filter(q => q.topic === topic).length, 12, title);
  });
});

test('I группа · выборка из 20 заданий охватывает все темы и перемешивает ответы', () => {
  const slots = Array.from({ length: bank.length }, () => new Set());
  const starts = new Set();
  const before = JSON.stringify(bank);
  for (let i = 0; i < 100; i++) {
    const run = introExam.create();
    assert.ok(introExam.valid(run));
    assert.equal(run.answers.length, 0);
    assert.equal(run.order.length, 20);
    assert.equal(new Set(run.order).size, 20);
    assert.equal(run.variants.length, 20);
    const counts = Array(8).fill(0);
    starts.add(run.order[0]);
    const next=introExam.create(run);
    assert.ok(introExam.valid(next));
    assert.equal(next.order.some(id=>run.order.includes(id)),false);
    run.order.forEach((id, n) => {
      assert.ok(Number.isInteger(id) && id >= 0 && id < bank.length);
      counts[bank[id].topic]++;
      const options = run.variants[n];
      assert.deepEqual([...options].sort(), [0, 1, 2]);
      slots[id].add(options.indexOf(0));
    });
    assert.ok(counts.every(count => count >= 2 && count <= 3), counts.join(', '));
  }
  assert.ok(starts.size > 1, 'Первый вопрос не меняется');
  slots.forEach((seen, id) => assert.equal(seen.size, 3, 'Позиции верного ответа в задании ' + id));
  assert.equal(JSON.stringify(bank), before, 'Исходный банк изменён перемешиванием');
});

test('I группа · зачёт только после 20 ответов, 17 достаточно, 16 недостаточно', () => {
  const run = introExam.create();
  for (const [total, correct, passed] of [[17, 17, false], [20, 20, true], [20, 17, true], [20, 16, false], [20, 0, false]]) {
    run.answers = Array.from({ length: total }, (_, i) => i < correct ? 0 : 1 + i % 2);
    const restored = JSON.parse(JSON.stringify(run));
    assert.ok(introExam.valid(restored));
    assert.equal(introExam.score(restored), correct);
    assert.equal(introExam.passed(restored), passed);
  }
});

test('I группа · повреждённая попытка не принимается при восстановлении', () => {
  for (const bad of [null, {}, { order: [], variants: [], answers: [] }]) assert.ok(!introExam.valid(bad));
  for (const corrupt of [
    r => r.order.pop(),
    r => { r.order[0] = r.order[1]; },
    r => { r.order[0] = bank.length; },
    r => { r.order[0] = -1; },
    r => { r.order[0] = 1.5; },
    r => r.variants.pop(),
    r => { r.variants[0] = [0, 1]; },
    r => { r.variants[0] = [0, 1, 1]; },
    r => { r.variants[0] = [0, 1, 3]; },
    r => { r.answers = Array(21).fill(0); },
    r => { r.answers = [0, '1']; },
    r => { r.answers = [-1]; },
    r => { r.answers = [3]; },
    r => { r.answers = [0.5]; }
  ]) {
    const run = introExam.create();
    corrupt(run);
    assert.ok(!introExam.valid(run), String(corrupt));
  }
});

test('I группа · тест открывается на портале, страница без внешних скриптов и отправки анкет', () => {
  const hub = source('course-electrical-safety.html');
  const card = hub.match(/<article\b[^>]*\bgroup-one\b[^>]*>[\s\S]*?<\/article>/i);
  assert.ok(card, 'Карточка I группы');
  assert.match(card[0], /<a\b[^>]*\bhref=["']el-group-1\.html#test["']/i);
  assert.doesNotMatch(hub, /Electrical_Safety_Test/i);
  const html = source('el-group-1.html');
  const local = [];
  for (const [, path] of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?([^"'\s>]+)/gi)) {
    assert.match(path, /^(?:\.\/)?assets\/[\w./-]+\.js(?:\?[^#]*)?$/i);
    local.push(source(path.split('?')[0]));
  }
  assert.ok(local.length, 'Нет локальных скриптов курса');
  assert.doesNotMatch(html, /<form\b|\bformaction\s*=/i);
  assert.doesNotMatch([html, ...local].join('\n'), /report\.js|script\.google|ebReport|\bfetch\s*\(|sendBeacon|XMLHttpRequest/i);
});

test('I группа · сохранённая попытка из первых 64 вопросов не теряется', () => {
  const order=Array.from({length:48},(_,k)=>8*Math.floor(k/6)+k%6).concat(6,7);
  const old={order,variants:order.map(()=>[1,2,0]),answers:[2,1,0]};
  assert.ok(introExam.legacy(old));
  assert.ok(!introExam.valid(old));
  assert.equal(introExam.score(old),1);
  assert.deepEqual([...introExam.byTopic.flat()].sort((a,b)=>a-b),Array.from({length:96},(_,i)=>i));
});

test('I группа · все неверные ответы объяснены, у каждой темы две ситуации для сравнения',()=>{
  assert.equal(introTraps.length,bank.length);
  for(const [id,reasons] of introTraps.entries()){
    assert.ok(pair(reasons),bank[id].ask);
    assert.notEqual(reasons[0],reasons[1]);
  }
  assert.equal(introPairs.length,introLessons.length);
  for(const [title,left,right,check] of introPairs) {
    assert.ok(text(title)&&text(check));
    assert.ok([left,right].every(row=>row.length===3&&row.every(text)));
    assert.notEqual(left[0],right[0]);
  }
});

test('I группа · своя обложка, без сцены с шаром и без внешних изображений',()=>{
  const html=source('el-group-1.html');
  const app=source('assets/eb/intro-course.js');
  const css=source('assets/eb/intro.css');
  assert.doesNotMatch(html+app+css,/aurora\.js|let-snow|globe-|<canvas/);
  assert.match(app,/lamp-switch/);
  assert.doesNotMatch(source('assets/eb/intro-desk.js'),/url\(https?:|<use href="#|<svg viewBox="0 0 800/);
  for(const image of ['office-576','lamp-576','night-576','summer-576','spill','tear','wheel','clip','crest']){
    const b=readFileSync(join(__dirname,'..','assets/eb/intro-'+image+'.webp'));
    assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length<50000,image);
  }
});
