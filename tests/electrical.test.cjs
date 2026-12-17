// Запуск из корня проекта: node --test tests/electrical.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const root = join(__dirname, '..');
const source = path => readFileSync(join(root, path), 'utf8');
const pages = ['el-group-2-materials.html', 'el-group-3.html'];
const questions = new Set();

for (const [index, page] of pages.entries()) {
  const group = index + 2;
  test('Материалы и варианты ответов группы ' + group, () => {
    const file = 'assets/eb/group' + group + '.js';
    assert.ok(source(page).includes(file));
    const lessons = vm.runInNewContext(source(file) + '\nlessons');
    assert.equal(lessons.length, 5);
    for (const lesson of lessons) {
      assert.ok(lesson.title && lesson.body.length && lesson.example && lesson.ref);
      assert.equal(lesson.questions.length, 10);
      for (const row of lesson.questions) {
        assert.equal(row.length, 6);
        assert.ok(row.every(s => typeof s === 'string' && s.trim() && !s.includes('<')));
        assert.equal(new Set(row.slice(1,4)).size, 3);
        assert.ok(!questions.has(row[0]), row[0]);
        questions.add(row[0]);
      }
    }
  });
}

test('Ссылки на обе группы и локальные файлы', () => {
  for (const file of ['index.html', 'programs.html', 'course-electrical-safety.html', ...pages]) {
    const html = source(file);
    if (!pages.includes(file)) {
      for (const page of pages) {
        assert.ok(html.includes('href="' + page + '"'));
        assert.ok(html.includes('href="' + page + '#test"'));
      }
    }
    for (const [, path] of html.matchAll(/(?:src|href)="(assets\/eb\/[^"]+)"/g)) {
      assert.ok(existsSync(join(root, path)), path);
    }
    for (const [, js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(js);
  }
  new vm.Script(source('assets/eb/course.js'));
});

test('Сохранение, порог зачёта, разделение групп и отбраковка повреждённых попыток', () => {
  const storage = new Map();
  const badge = {dataset: {ebStatus: '2', default: 'start'}};
  const events = {};
  const progress = vm.runInNewContext(source('assets/eb/progress.js') + '\nebProgress', {
    localStorage: {getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v)},
    window: {addEventListener: (k,fn) => {events[k] = fn;}},
    document: {querySelectorAll: () => [badge]}
  });
  const order = Array.from({length:50}, (_,i) => i);
  const exam = {order, variants:order.map(() => [2,0,1]), answers:[]};
  for (const errors of [0,3,4,50]) {
    exam.answers = order.map(i => i < errors ? 2 : 0);
    progress.save(2, {exam});
    events.pageshow();
    assert.equal(progress.score(progress.read(2).exam), 50 - errors);
    assert.ok(badge.textContent.startsWith(errors <= 3 ? 'Сдано' : 'Не сдано'));
    assert.equal(progress.read(3).exam, null);
  }
  exam.variants[1] = [1,1,1];
  progress.save(2, {exam});
  assert.equal(progress.read(2).exam, null);
});
