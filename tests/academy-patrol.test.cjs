'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
const dir=path.resolve(__dirname,'../assets/academy');
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const moduleOf=f=>import('data:text/javascript;base64,'+Buffer.from(read(f+'.js')).toString('base64'));
const ids={entry:'ot-intro',office:'ot-program-a',workshop:'ot-program-b',locker:'ot-ppe'};
const plain=text=>typeof text==='string'&&text.trim()&&/[А-Яа-яЁё]/.test(text);
const mark=i=>({i,x:0,y:0});
const identity=a=>a.slice(),reverse=a=>a.slice().reverse();
const sample=[{lesson:1,focus:1},{lesson:2,focus:2},{lesson:3,focus:3},{lesson:1,focus:1},{lesson:1,focus:2}];
const fresh=api=>api.createRound(identity,sample);
const solved=api=>{
  const state=fresh(api);
  state.marks=[0,1,2].map(mark);api.checkMarks(state);api.advance(state);
  return state;
};

function frame(file){
  const b=fs.readFileSync(path.join(dir,'art',file+'.webp'));
  assert.equal(b.toString('ascii',0,4),'RIFF',file);
  assert.equal(b.readUInt32LE(4)+8,b.length,file);
  assert.equal(b.toString('ascii',8,12),'WEBP',file);
  const type=b.toString('ascii',12,16);
  let size;
  if(type==='VP8X')size=[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
  if(type==='VP8 ')size=[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
  if(type==='VP8L')size=[(b.readUInt32LE(21)&16383)+1,((b.readUInt32LE(21)>>>14)&16383)+1];
  assert.deepEqual(size,[960,600],file);
  return b;
}

for(const [id,course] of Object.entries(ids)){
  test(id+' · каждый из трёх ориентиров можно выбрать на плане или в текстовом списке',async()=>{
    const {patrolSpots}=await moduleOf('patrol-spots'),{findSpot}=await moduleOf('patrol-state');
    const spots=patrolSpots[id];
    assert.equal(spots.length,3);
    assert.equal(new Set(spots.flatMap(s=>[s.name,s.decoy])).size,6);
    for(const [i,s] of spots.entries()){
      assert.ok([s.name,s.decoy,s.observation].every(plain));
      const [x1,y1,x2,y2]=s.zones[0];
      assert.ok(x1<=s.x&&s.x<=x2&&y1<=s.y&&s.y<=y2);
      for(const width of [280,320,390,680,960]){
        const pixel=n=>Math.round(width*n/960)*960/width;
        assert.equal(findSpot(spots,pixel(s.x),pixel(s.y),24*960/width),i);
      }
      for(const [l,t,r,b] of s.zones){
        assert.ok(0<=l&&l<r&&r<=960&&0<=t&&t<b&&b<=600);
        assert.equal(findSpot(spots,l,t,0),i);
        assert.equal(findSpot(spots,r,b,0),i);
        for(const other of spots.slice(i+1))for(const [x,y,z,w] of other.zones)
          assert.ok(r<x||l>z||b<y||t>w,'Разные объекты перекрываются');
      }
    }
    assert.equal(findSpot(spots,0,0,24),6);
    for(const season of ['s','w'])frame('ic-'+id+'-'+season+'0-0');
  });
  test(id+' · два независимых ракурса от лица участников и сезонные снимки без WebGL',async()=>{
    const {viewpoints}=await moduleOf('patrol-views');
    const cameras=viewpoints(id);
    assert.equal(cameras.length,2);
    assert.notEqual(cameras[0].name,cameras[1].name);
    const photos=[];
    for(const [i,c] of cameras.entries()){
      assert.ok(plain(c.name)&&plain(c.detail));
      assert.ok(c.target.length===3&&c.target.every(Number.isFinite));
      assert.ok(Number.isFinite(c.distance)&&c.distance>0&&Math.abs(c.azimuth)<=Math.PI&&Math.abs(c.elevation)<Math.PI/2);
      assert.ok(c.target[1]+Math.sin(c.elevation)*c.distance>0,'Камера под полом');
      for(const season of ['s','w']){
        const photo=frame('pov-'+id+'-'+season+'-'+i);
        assert.ok(photo.length<=175*1024,'Снимок превышает бюджет для мобильной версии');
        assert.ok(!photos.some(b=>photo.equals(b)),'Ракурс или сезон продублирован');
        photos.push(photo);
      }
    }
  });
  test(id+' · пять разных ситуаций, три решения с последствиями и ссылки на свой курс',async()=>{
    const {patrolCases}=await moduleOf('patrol-cases'),cases=patrolCases[id];
    const ctx=vm.createContext({});
    vm.runInContext(read(course+'.js'),ctx);
    const {sources,lessons}=ctx.coursePack;
    assert.equal(cases.length,5);
    for(const key of ['title','brief'])assert.equal(new Set(cases.map(s=>s[key])).size,5);
    assert.deepEqual(new Set(cases.map(s=>s.focus)),new Set([1,2,3]));
    for(const s of cases){
      assert.ok([s.title,s.role,s.brief,s.check,s.clause].every(plain),s.title);
      assert.ok(Number.isInteger(s.lesson)&&plain(lessons[s.lesson-1]?.title),s.title);
      assert.ok(Object.hasOwn(sources,s.ref),s.ref);
      const url=new URL(sources[s.ref][1]);
      assert.equal(url.origin,'https://www.consultant.ru');
      assert.ok(!url.username&&!url.password);
      assert.equal(s.choices.length,3);
      for(const row of s.choices)assert.ok(Array.isArray(row)&&row.length===2&&row.every(plain),s.title);
      for(const col of [0,1])assert.equal(new Set(s.choices.map(row=>row[col])).size,3);
    }
  });
}

test('Ближайшая область выбирается с допуском, точное попадание важнее соседней области',async()=>{
  const {findSpot}=await moduleOf('patrol-state');
  const regions=[{zones:[[0,0,5,5]]},{zones:[[11,0,16,5]]}];
  assert.equal(findSpot(regions,9,0,5),1);
  assert.equal(findSpot(regions,11,0,12),1);
  assert.equal(findSpot(regions,19,9,5),1);
  assert.equal(findSpot(regions,19,9,4),6);
});
test('Смешивание и приоритет уроков с ошибками сохраняют все задания и случайный порядок при равенстве',async()=>{
  const {createRound}=await moduleOf('patrol-state');
  assert.deepEqual(createRound(reverse,sample).order,[4,3,2,1,0]);
  assert.deepEqual(createRound(reverse,sample,[1,0]).order,[1,4,3,0,2]);
  const repeat=[2,4,1];
  const state=createRound(a=>a.reverse(),sample,[1,0],repeat);
  assert.deepEqual(state.order,[1,4,2]);
  assert.deepEqual(repeat,[2,4,1]);
  for(const bad of [[],[1,1],[5],[-1],['0'],{},null]){
    const row=createRound(identity,sample,[],bad);
    assert.ok(!row.review&&row.phase==='scan'&&row.order.length===5);
  }
});
test('Штатный алгоритм допускает все 120 порядков заданий и 6 порядков вариантов, разбор сохраняет смысл',async()=>{
  const api=await moduleOf('patrol-state');
  // Перебор всех индексов, доступных на каждом шаге перемешивания Фишера — Йетса.
  // Результат детерминирован и не зависит от того, повезло ли с Math.random.
  let seed,bound;
  const ctx=vm.createContext({draw:()=>{
    const n=bound--,index=seed%n;
    seed=Math.floor(seed/n);
    return (index+.5)/n;
  }});
  vm.runInContext('Math.random=draw;',ctx);
  vm.runInContext(read('engine.js'),ctx);
  const {mix}=ctx.academyEngine({lessons:[]});
  const orders=new Set(),variants=new Set();
  for(let i=0;i<120;i++){
    seed=i;bound=5;
    const run=api.createRound(mix,sample);
    orders.add(run.order.join(''));
    assert.deepEqual(run.order.slice().sort(),[0,1,2,3,4]);
    run.marks=[0,1,2].map(mark);api.checkMarks(run);api.advance(run);
    for(const id of run.order){
      seed=(i+id)%6;bound=3;
      const options=mix([0,1,2]);
      variants.add(options.join(''));
      if(id===2)assert.ok(api.choose(run,options.find(x=>x!==0)));
      assert.ok(api.choose(run,options[options.indexOf(0)]));api.advance(run);
    }
    assert.deepEqual(api.coaching(run,sample).individual,[2]);
  }
  assert.equal(orders.size,120);
  assert.equal(variants.size,6);
});
test('Проверка сохраняет первые пропуски, отбрасывает посторонние отметки и открывает решения только после осмотра',async()=>{
  const api=await moduleOf('patrol-state'),state=fresh(api);
  api.checkMarks(state);api.advance(state);
  assert.deepEqual(state,fresh(api));
  assert.equal(api.choose(state,0),false);
  state.marks=[2,3,6].map(mark);api.checkMarks(state);
  assert.deepEqual(state.marks,[mark(2)]);
  assert.deepEqual(state.missed,[0,1]);
  assert.equal(state.phase,'scan');
  state.marks.push(mark(0),mark(1));api.checkMarks(state);
  assert.deepEqual(state.missed,[0,1]);
  assert.equal(state.phase,'brief');
  assert.equal(api.choose(state,0),false);
  assert.deepEqual(api.readRound(state),state);
  api.advance(state);assert.equal(state.phase,'decide');
});
test('Повторный ответ не засчитывается, после ошибки требуется исправление, в конце нельзя добавить ответ',async()=>{
  const api=await moduleOf('patrol-state'),state=solved(api);
  for(const i of [3,-1,1.5,'1',null])assert.equal(api.choose(state,i),false);
  for(const i of [1,2]){
    assert.ok(api.choose(state,i));
    assert.equal(api.choose(state,i),false);
    api.advance(state);assert.equal(state.answers.length,1);
  }
  for(let n=0;n<5;n++){
    assert.equal(state.phase,'decide');
    assert.ok(api.choose(state,0));
    assert.equal(api.choose(state,2),false);
    api.advance(state);assert.deepEqual(api.readRound(state),state);
  }
  assert.equal(state.phase,'summary');
  assert.equal(api.choose(state,0),false);
  assert.deepEqual(state.answers,[[1,2,0],[0],[0],[0],[0]]);
});
test('Рекомендации связывают первое решение и пропущенные детали, убирают повторы и учитывают перемешивание',async()=>{
  const api=await moduleOf('patrol-state'),state=api.createRound(reverse,sample);
  state.marks=[0,1,6].map(mark);api.checkMarks(state);
  state.marks.push(mark(2));api.checkMarks(state);api.advance(state);
  for(const id of state.order){
    if(id===4||id===2||id===0)api.choose(state,1);
    api.choose(state,0);api.advance(state);
  }
  const first=api.coaching(state,sample);
  assert.deepEqual(first,{redo:[4,2,0],individual:[4,2,0],lessons:[1,3]});
  const repeat=api.createRound(reverse,sample,[],first.redo);
  for(const id of repeat.order){api.choose(repeat,0);api.advance(repeat);}
  assert.equal(repeat.phase,'summary');
  assert.deepEqual(api.readRound(repeat),repeat);
  assert.deepEqual(api.coaching(repeat,sample),{redo:[],individual:[],lessons:[]});
  const clean=solved(api);
  clean.missed=[1];
  for(const id of clean.order){api.choose(clean,0);api.advance(clean);}
  assert.deepEqual(api.coaching(clean,sample),{redo:[1,4],individual:[],lessons:[2,1]});
});
test('Черновик восстанавливается независимо от исходных массивов и не переносит посторонние поля',async()=>{
  const api=await moduleOf('patrol-state'),state=solved(api);
  api.choose(state,2);state.missed=[0];state.marks[1]={i:1,x:960,y:600};
  const raw=JSON.parse(JSON.stringify(state));raw.extra='ignored';raw.marks[0].extra='ignored';
  const copy=api.readRound(raw);
  raw.marks[0].x=20;raw.answers[0].push(1);raw.order.reverse();raw.missed.length=0;
  assert.deepEqual(copy,state);
});
test('Чужие этапы, неверные координаты, лишние повторы и незаконченные решения не восстанавливаются',async()=>{
  const api=await moduleOf('patrol-state'),row=fresh(api),active=solved(api),redo=api.createRound(identity,sample,[],[1,3]);
  for(const value of [null,{},'bad',false,[],{...row,phase:'finished'},{...row,checked:1},{...row,review:'yes'},
    {...row,answers:[[1]]},{...row,missed:[0]},{...row,phase:'brief'},{...row,order:[1,2,3]},
    {...row,order:[0,1,2,3,3]},{...row,order:[0,1,2,3,5]}, {...row,marks:[mark(3),mark(3)]},
    {...row,marks:[mark(7)]},{...row,marks:[{i:1,x:961,y:0}]},{...row,marks:[{i:1,x:0,y:-1}]},
    {...row,marks:[{i:1,x:1.2,y:2}]},{...row,marks:[0,1,2,3].map(mark)},
    {...active,marks:[0,1,4].map(mark)},{...active,missed:[2,2]},{...active,missed:[3]},
    {...active,answers:[[1],[0]]},{...active,answers:[[0,1]]},{...active,answers:[[1,1]]},
    {...active,answers:[[3]]},{...active,answers:[]},{...active,phase:'summary'},
    {...redo,phase:'scan'},{...redo,phase:'brief'},{...redo,answers:[[0],[0],[0]]},
    {...redo,checked:true},{...redo,marks:[mark(0)]},{...redo,checked:true,missed:[1]},
    {...row,order:[0,1,,3,4]},{...row,marks:Array(1)},{...active,answers:[Array(1)]},{...active,missed:Array(1)}
  ])assert.equal(api.readRound(value),null,JSON.stringify(value));
});
for(const id of Object.keys(ids)){
  test(id+' · пример мер защиты, видео по 8 секунд в двух сезонах без звуковой дорожки',()=>{
    const clips=['','-w'].map(suffix=>fs.readFileSync(path.join(dir,'art','patrol-'+id+suffix+'.mp4')));
    assert.ok(!clips[0].equals(clips[1]));
    for(const bytes of clips){
      const offset=bytes.indexOf('moov');
      assert.ok(offset>0&&offset<bytes.indexOf('mdat'));
      assert.ok(bytes.length<900000);
      const info=bytes.subarray(offset,bytes.indexOf('mdat'));
      const mv=info.indexOf('mvhd')+4;
      assert.ok(mv>=4&&info[mv]===0);
      assert.equal(info.readUInt32BE(mv+16)/info.readUInt32BE(mv+12),8);
      assert.ok(info.includes('avc1')&&info.includes('vide')&&!info.includes('soun'));
    }
  });
}
test('Показ по запросу и отдельная загрузка 3D, без сторонних сервисов и персонального учёта',()=>{
  const text=['patrol','patrol-film','patrol-display','patrol-room','patrol-winter'].map(n=>read(n+'.js')).join('\n');
  assert.doesNotMatch(text,/\bfetch\s*\(|sendBeacon|XMLHttpRequest|new WebSocket|localStorage|sessionStorage|document\.cookie|indexedDB/);
  assert.match(text,/import\('\.\/patrol-room\.js/);
  assert.doesNotMatch(read('guide.js'),/\.mp4\b/);
});
