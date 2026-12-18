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
      if (group === 2) continue;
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
        if (file !== 'index.html') assert.ok(html.includes('href="' + page + '"'));
        assert.ok(html.includes('href="' + page + '#test"'));
      }
    }
    for (const [, path] of html.matchAll(/(?:src|href)="(assets\/eb\/[^"]+)"/g)) {
      assert.ok(existsSync(join(root, path)), path);
    }
    for (const [, js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(js);
  }
  new vm.Script(source('assets/eb/course.js'));
  new vm.Script(source('assets/eb/academy.js'));
  assert.ok(!source('index.html').includes('eb-shortcut'));
  assert.ok(source('index.html').includes('course-electrical-safety.html'));
});

test('Сохранение, порог зачёта, разделение групп и отбраковка повреждённых попыток', () => {
  const storage = new Map();
  const badge = {dataset: {ebStatus: '3', default: 'start'}};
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
    progress.save(3, {exam});
    events.pageshow();
    assert.equal(progress.score(progress.read(3).exam), 50 - errors);
    assert.ok(badge.textContent.startsWith(errors <= 3 ? 'Сдано' : 'Не сдано'));
    assert.equal(progress.read(2).exam, null);
  }
  exam.variants[1] = [1,1,1];
  progress.save(3, {exam});
  assert.equal(progress.read(3).exam, null);
});


const modules = ['group2','library','questions2','bank','progress'].map(name=>source('assets/eb/'+name+'.js')).join('\n');
const storage = new Map();
const {academy, questions2, ebProgress} = vm.runInNewContext(modules+'\n;({academy, questions2, ebProgress})',{
  localStorage:{getItem:key=>storage.get(key), setItem:(key,val)=>storage.set(key,val)},
  window:{addEventListener(){}}
});
test('II группа · каждому вопросу соответствуют ключ, правило и конкретная тема',()=>{
  assert.equal(academy.topics.length,43);
  assert.equal(questions2.length,121);
  assert.equal(questions2.filter(q=>q.source.includes('220н')).length,13);
  assert.equal(new Set(questions2.map(q=>q.title)).size,121);
  assert.equal(new Set(questions2.map(q=>q.explanation)).size,121);
  questions2.forEach((q,id)=>{
    assert.ok(academy.topics[q.topic]?.title && q.heading && q.explanation.length>60 && q.source);
    assert.ok(q.options.length>=3 && q.options.length<=5);
    assert.equal(new Set(q.options).size,q.options.length);
    assert.ok(q.options[q.correct]);
    assert.equal(academy.bank[id].options[0],q.options[q.correct]);
    assert.deepEqual([...academy.bank[id].options].sort(),[...q.options].sort());
  });
  assert.doesNotMatch(JSON.stringify(academy),/<|PromBez|Назад к билетам|Ссылка на НПА/);
});
test('II группа · случайные 50 из всей базы, независимый порядок ответов и сохранение',()=>{
  const seen=new Set(), positions=new Set();
  for(let n=0;n<200;n++){
    const run=academy.createExam();
    assert.equal(run.order.length,50);
    assert.equal(new Set(run.order).size,50);
    run.order.forEach((id,i)=>{
      seen.add(id);
      const opts=run.variants[i];
      assert.deepEqual([...opts].sort(),Array.from(questions2[id].options.keys()));
      if(id===0)positions.add(opts.indexOf(0));
    });
    for (const errors of [3,4]){
      run.answers=run.order.map((_,i)=>i<errors?1:0);
      ebProgress.save(2,{exam:run,done:[2],saved:[1],lesson:3});
      const data=ebProgress.read(2);
      assert.deepEqual(data.exam,run);
      assert.equal(ebProgress.score(data.exam)>=47,errors===3);
    }
    run.variants[0][0]=run.variants[0][1];
    ebProgress.save(2,{exam:run});
    assert.equal(ebProgress.read(2).exam,null);
  }
  assert.equal(positions.size,questions2[0].options.length);
  assert.equal(seen.size,121);
});
test('Старая попытка II группы не проверяется новыми ключами',()=>{
  storage.clear();
  storage.set('ot-training:eb:v1:2',JSON.stringify({exam:academy.createExam(),done:[0,1]}));
  const state=ebProgress.read(2);
  assert.equal(state.exam,null);
  assert.equal(state.done.length,2);
});

test('II группа · минимумы по критичным темам без повторов',()=>{
  for(let n=0;n<1000;n++){
    const {order}=academy.createExam();
    const topics=order.map(i=>academy.bank[i].topic);
    assert.equal(order.length,50);
    assert.equal(new Set(order).size,50);
    for(const i of [5,6,7,8,9,37])assert.ok(topics.includes(i));
    for(const [ids,min] of [[[5,6,7,8,9],6],[[28,30,32,33],4],[[14,15,17],3],[[38,39],2]]){
      assert.ok(topics.filter(t=>ids.includes(t)).length>=min);
    }
  }
});

test('II группа · тренировка не наследует журнал, зачёт не подтверждает доставку',()=>{
  const storage=new Map(),badge={dataset:{ebStatus:'2'}},events={};
  const progress=vm.runInNewContext(source('assets/eb/progress.js')+'\nebProgress',{
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    document:{querySelectorAll:()=>[badge]},
    window:{addEventListener:(k,fn)=>{events[k]=fn}}
  });
  const practice=academy.createExam(),exam=academy.createExam();
  practice.answers=practice.order.map((_,i)=>+(i<4));
  exam.answers=exam.order.map((_,i)=>+(i<3));
  Object.assign(exam,{id:'EB2-'+'f'.repeat(32),owner:'b'.repeat(64),start:2,end:3,agreed:1});
  progress.save(2,{practice,exam});events.pageshow();
  assert.match(badge.textContent,/Зачёт 47\/50 · Запись не подтверждена/);
  assert.match(badge.textContent,/Тренировка · Незачёт 46\/50/);
  assert.equal(progress.read(2).practice.id,undefined);
  exam.sent=true;progress.save(2,{practice,exam});events.storage();
  assert.match(badge.textContent,/Запись подтверждена/);
  progress.save(2,{practice:exam,exam});
  assert.equal(progress.read(2).practice,null);
});

test('II группа · поиск по ситуации, схемы и отсутствие спорного пособия',()=>{
  const ui=vm.runInNewContext(source('assets/eb/lessons.js')+'\nebLessons');
  assert.equal(ui.suggest('что делать если ударило током')[0],4);
  assert.equal(ui.suggest('шаговое напряжение')[0],42);
  assert.equal(ui.suggest('узо')[0],15);
  for(let i=0;i<5;i++){
    assert.ok(ui.graphic(i));
    assert.match(ui.caseStudy(i),/data-choice/);
  }
  for(const name of ['course','academy','lessons'])assert.doesNotMatch(source('assets/eb/'+name+'.js'),/Electrical(?: |%20)safety(?: |%20)group(?: |%20)2\.pdf/);
});
