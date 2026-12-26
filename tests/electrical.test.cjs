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
    if(group===2){
      assert.ok(source('assets/eb/academy.js').includes("'group2'"));
      assert.ok(!source(page).includes(file));
    }else assert.ok(source(page).includes(file));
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
      assert.ok(existsSync(join(root, path.split('?')[0])), path);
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

test('II группа · старые именные результаты не попадают в карточку тренировки',()=>{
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
  assert.doesNotMatch(badge.textContent,/47\/50|Запись/);
  assert.match(badge.textContent,/Тренировка · Незачёт 46\/50/);
  assert.equal(progress.read(2).practice.id,undefined);
  exam.sent=true;progress.save(2,{practice,exam});events.storage();
  assert.doesNotMatch(badge.textContent,/47\/50|Запись/);
  progress.save(2,{practice:exam,exam});
  assert.equal(progress.read(2).practice,null);
});

test('II группа · поиск по ситуации, схемы и отсутствие спорного пособия',()=>{
  const ui=vm.runInNewContext(source('assets/eb/lessons.js')+'\nebLessons');
  assert.equal(ui.suggest('что делать если ударило током')[0],4);
  assert.equal(ui.suggest('шаговое напряжение')[0],42);
  assert.equal(ui.suggest('узо')[0],15);
  assert.equal(ui.suggest('меня шибануло током')[0],4);
  assert.equal(ui.suggest('шаговое напрежение')[0],42);
  assert.equal(ui.suggest('кузов грузовика').length,0);
  assert.equal(ui.suggest('абвгд').length,0);
  assert.equal(ui.suggest('первая помошь')[0],6);
  assert.equal(ui.suggest('кабельные линии')[0],38);
  for(let i=0;i<5;i++){
    assert.ok(ui.graphic(i));
    assert.match(ui.caseStudy(i),/data-choice/);
  }
  for(const name of ['course','academy','lessons'])assert.doesNotMatch(source('assets/eb/'+name+'.js'),/Electrical(?: |%20)safety(?: |%20)group(?: |%20)2\.pdf/);
});

test('II группа · устаревшие ответы, перезапуск, удаление и правки учебника из другой вкладки',async()=>{
  storage.clear();
  const run=academy.createExam();
  run.answers=[0,1,0];
  ebProgress.save(2,{practice:run});
  const first=JSON.stringify(ebProgress.read(2).practice);
  const second=await ebProgress.updateCourse(first,s=>s.practice.answers.push(1,0));
  assert.equal(second.practice.answers.length,5);
  for(const mutate of [s=>s.practice.answers.push(1),s=>{s.practice=null;},s=>{s.practice=academy.createExam();}]){
    assert.equal(await ebProgress.updateCourse(first,mutate),null);
  }
  await ebProgress.updateCourse(undefined,s=>s.saved.push(2));
  await ebProgress.updateCourse(undefined,s=>s.done.push(4));
  const result=ebProgress.read(2);
  assert.equal(result.practice.answers.length,5);
  assert.equal(result.saved[0],2);assert.equal(result.done[0],4);
  await ebProgress.updateCourse(JSON.stringify(result.practice),s=>{s.practice=null;});
  assert.equal(await ebProgress.updateCourse(first,s=>{s.practice=run;}),null);
  assert.equal(ebProgress.read(2).practice,null);
});

test('II группа · компактный каталог соответствует всем темам, отправка из курса отключена',()=>{
  const shell=source(pages[0]),ui=source('assets/eb/academy.js');
  const models=vm.runInNewContext(source('assets/eb/catalog.js')+'\nebCatalog');
  assert.equal(JSON.stringify(models),JSON.stringify(academy.topics.map(({section,title})=>({section,title}))));
  assert.match(shell,/connect-src 'none'/);
  assert.doesNotMatch(shell+ui,/report\.js|script\.google|ebReport|fetch\(|sendBeacon|id="profile"/);
  assert.doesNotMatch(source('assets/eb/report.js'),/script\.google/);
  const coach=vm.runInNewContext(source('assets/eb/mentor.js')+'\nebMentor');
  assert.equal(coach.before(4).split('data-case=').length-1,2);
  assert.match(coach.after(4),/data-case=/);
  for(const f of ['board-small','line-small','field-540','field-1080'])assert.ok(existsSync(join(root,'assets/eb/'+f+'.webp')));
});

test('II группа · позиции перечня и учебные ситуации разделены',()=>{
  const base=academy.bank.filter(q=>!q.applied),tasks=academy.bank.filter(q=>q.applied);
  assert.equal(base.length,121);
  assert.ok(base.every(q=>Number.isInteger(q.number)&&q.number>0));
  assert.equal(new Set(base.map(q=>q.source.split(' · ')[0]+' '+q.number)).size,121);
  assert.equal(tasks.length,30);
  assert.equal(new Set(academy.bank.map(q=>q.title)).size,151);
  for(const q of tasks){
    assert.ok(academy.topics[q.topic]&&q.explanation.length>=80&&q.source);
    assert.equal(new Set(q.options).size,3);
  }
});
test('II группа · 40 вопросов и 10 задач, сохранение и граница зачёта',()=>{
  const seen=new Set();
  for(let n=0;n<200;n++){
    const run=academy.createExam(true);
    assert.equal(new Set(run.order).size,50);
    const cases=run.order.filter(id=>academy.bank[id].applied);
    assert.equal(cases.length,10);
    cases.forEach(id=>seen.add(id));
    run.answers=run.order.map((_,i)=>i<3?1:0);
    ebProgress.save(2,{practice:run,cards:[1,2,-1,88]});
    const state=ebProgress.read(2);
    assert.deepEqual([...state.cards],[1,2,0,0]);
    assert.deepEqual(state.practice,run);
    assert.equal(ebProgress.score(state.practice),47);
    state.practice.answers[3]=1;
    assert.equal(ebProgress.score(state.practice),46);
  }
  assert.equal(seen.size,30);
});

test('II группа · 151 разбор с примером, ответом и пунктом документа',()=>{
  const ui=vm.runInNewContext(source('assets/eb/study-tools.js')+'\n'+source('assets/eb/lessons.js')+'\nebLessons');
  const {bank,topics}=academy;
  assert.equal(bank.length,151);
  assert.equal(new Set(bank.map(q=>q.example)).size,151);
  const documents=new Map();
  for(const q of bank){
    const doc=q.source.split(' · ')[0];
    documents.set(doc,1+(documents.get(doc)||0));
    assert.match(q.source,/ · (пп?\. |прил\. )/);
    assert.ok(q.example.length>=60 && q.explanation.length>=80,q.heading);
    const html=ui.solution(q);
    for(const text of [q.options[0],q.explanation,q.example,q.source,q.referenceUrl,q.tip])assert.ok(html.includes(text),q.heading);
    assert.ok(q.tip.length>40 && html.includes('class="rule-insight"'));
    if(q.otherRef)for(const text of q.otherRef)assert.ok(html.includes(text),q.heading);
    assert.match(html,/class="source" target="_blank" rel="noopener noreferrer" href="https:\/\//);
    if(q.answerLabel)assert.ok(html.includes('solution exception')&&html.includes(q.answerLabel));
    if([9,16,22,52,55,84].includes(q.id+1))assert.ok(q.answerLabel);
  }
  assert.deepEqual(Object.fromEntries(documents),{'№ 796':29,'№ 903н':30,'№ 811':10,'№ 1070':9,'№ 220н':18,'ПУЭ':55});
  assert.ok(topics.filter(t=>t.compare).length>=14);
  for(const {compare} of topics.filter(t=>t.compare)){
    assert.ok(compare.title&&compare.rows.length>=2);
    for(const [key,text,ref] of compare.rows){
      assert.ok(key&&text&&ref);
      assert.match(ui.reference(ref),/href="https:\/\//);
    }
  }
});
test('II группа · условия безопасности остаются в вопросах и объяснениях',()=>{
  const item=n=>academy.bank[n-1];
  assert.match(item(3).options[0],/охране труда и пожарной безопасности/);
  assert.match(item(8).title,/10 кВ.*электрозащитных средств/);
  assert.match(item(17).title,/не ответвление/);
  assert.match(item(39).explanation,/проинструктировать/);
  assert.match(item(78).title,/выше 1 кВ.*эффективно заземлённой/);
  assert.match(item(84).explanation,/Минздрав/);
  assert.match(item(98).source,/10\.10/);
  assert.match(item(104).options[0],/СЛР.*АНД/);
  assert.match(item(120).example,/наряд-допуск/);
  assert.match(item(121).explanation,/12 В/);
  for(const n of [45,62,110])assert.match(item(n).title,/верхний предел/);
  const run={...academy.createExam(true),revision:2};
  const key='ot-training:eb:v1:2:pdf',old=storage.get(key);
  try{
    storage.set(key,JSON.stringify({practice:run}));
    assert.equal(ebProgress.read(2).practice.revision,2);
    delete run.revision;
    storage.set(key,JSON.stringify({practice:run}));
    assert.equal(ebProgress.read(2).practice.revision,undefined);
    assert.deepEqual(ebProgress.read(2).practice.order.slice().join(','),run.order.join(','));
  }finally{if(old===undefined)storage.delete(key);else storage.set(key,old);}
});
