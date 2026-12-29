'use strict';
(()=>{
  const $=s=>document.querySelector(s),root=$('#main-content'),html=document.documentElement;
  const catalog=globalThis.academyTopics;
  const id=document.body.dataset.course||new URLSearchParams(location.search).get('course');
  const current=catalog.find(t=>t.id===id);
  const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const href=t=>['ot-program-b','ot-ppe'].includes(t.id)?t.id+'.html':'academy.html?course='+t.id;
  const prefix='sdo:guide:1:';
  const memory=new Map();
  let temporary=false;
  function warning(){
    temporary=true;
    $('#warning').textContent='Хранилище недоступно. Новые отметки сохранятся только до перезагрузки.';
  }
  function read(k){
    if(temporary&&memory.has(k))return memory.get(k);
    let s;
    try{s=localStorage.getItem(prefix+k);}catch{warning();return memory.get(k);}
    try{return JSON.parse(s);}catch{return null;}
  }
  function write(k,v){
    memory.set(k,v);
    if(!temporary)try{localStorage.setItem(prefix+k,JSON.stringify(v));}catch{warning();}
  }
  const key=name=>id+':'+name;
  const get=name=>read(key(name)),save=(name,value)=>write(key(name),value);
  const check=(name,i)=>get(name+i)===true;
  const fallback={size:'normal',space:'normal',paper:'white',still:'no',winter:'no'};
  let prefs={...fallback};
  for(const [k,v] of Object.entries(read('display')||{})){
    if(Object.hasOwn(fallback,k)&&['normal','large','airy','cream','white','night','yes','no'].includes(v))prefs[k]=v;
  }
  const glyphs={
    next:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',bookmark:'M6 4h12v17l-6-4-6 4Z',
    snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M5 8v-4m0 4-4 1m18-1V4m0 4 4 1M5 16v4m0-4-4-1m18 1v4m0-4 4-1',
    tick:'M4 12l5 5L20 6',find:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    library:'M3 4l9 3 9-3v14l-9 3-9-3ZM12 7v14',pause:'M8 5v14m8-14v14',
    list:'M4 6h1m0 6H4m1 6H4M9 6h11M9 12h11M9 18h11'
  };
  const icon=n=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[n]}"/></svg>`;
  const anchor=(url,text,cl='btn',sym='')=>`<a class="${cl}" href="${esc(url)}">${sym==='back'?icon(sym):''}${text}${sym&&sym!=='back'?icon(sym):''}</a>`;
  const btn=(cmd,text,cl='',attrs='')=>`<button type="button" class="${cl}" data-do="${cmd}" ${attrs}>${text}</button>`;
  const arrow=(url,t)=>anchor(url,t,'btn primary','next');
  const tag=t=>`<span class="tag">${esc(t)}</span>`;
  const num=n=>String(n).padStart(2,'0');
  const winter=$('#winter'),readKey=$('#read'),dialog=$('#settings');
  winter.innerHTML=icon('snow')+'<span>Зима</span>';
  winter.title='Зимнее оформление';winter.setAttribute('aria-label','Зимнее оформление');
  winter.hidden=false;
  const lite=navigator.connection?.saveData||navigator.hardwareConcurrency<=2||navigator.deviceMemory<=2;
  html.classList.toggle('lite',!!lite);
  function paint(){
    Object.assign(html.dataset,prefs);
    winter.setAttribute('aria-pressed',String(prefs.winter==='yes'));
    dialog.querySelectorAll('[data-option]').forEach(b=>b.setAttribute('aria-pressed',String(prefs[b.dataset.option]===b.dataset.val)));
  }
  function settings(){
    paint();write('display',prefs);
  }
  paint();
  winter.onclick=()=>{prefs.winter=prefs.winter==='yes'?'no':'yes';settings();};
  if(typeof dialog.showModal==='function'){
    readKey.hidden=false;readKey.onclick=()=>dialog.showModal();
    $('#close').onclick=()=>dialog.close();
    $('#defaults').onclick=()=>{prefs={...fallback,winter:prefs.winter};settings();};
    dialog.onclick=e=>{
      const b=e.target.closest('[data-option]');if(!b)return;
      const {option,val}=b.dataset;
      prefs[option]=option==='still'&&prefs.still==='yes'?'no':val;settings();
    };
  }
  function show(markup,title){
    root.innerHTML=markup;
    document.title=title+' · Самоподготовка';
    const h=root.querySelector('h1');
    if(h){h.tabIndex=-1;h.focus({preventScroll:true});}
    scrollTo(0,0);
  }
  const cover=(t,small)=>`<div class="illustration" aria-hidden="true">${globalThis.academyScene?.(t,small)||''}</div>`;
  const nav=(text='Все направления',url='course-ot.html#all')=>`<nav class="crumb" aria-label="В курсе">${anchor(url,text,'plain','back')}${current?anchor('#topics','Уроки','plain','list'):''}${current?anchor('#test','Тест','plain'):''}</nav>`;
  function directory(){
    const list=catalog.slice(0,4).map(t=>`<article class="subject ${t.scene}">
      <div class="visual">${tag(t.tag)}${cover(t,true)}</div>
      <div class="subject-text"><h2>${t.title}</h2><p>${t.description}</p>
      <div class="actions">${arrow(href(t),'Учиться')}${anchor(href(t)+'#test','Тест')}</div>
      ${t.original?anchor(t.original,'Прежние материалы','minor'):''}</div></article>`).join('');
    const others=catalog.slice(4).map(t=>`<a class="small-sub ${t.scene}" href="${href(t)}"><span>${t.tag}</span><b>${t.title}</b>${icon('next')}</a>`).join('');
    const seen=catalog.find(t=>t.id===read('recent'));
    show(`${nav('Каталог программ','programs.html')}
      <section class="directory">
        <div><h1>Охрана труда</h1><p>Выберите тему для самоподготовки. Какие виды обучения нужны для вашей работы, уточните у работодателя.</p></div>
        ${seen?anchor(href(seen)+'#continue','Продолжить · '+seen.title,'btn primary','next'):anchor('#all','Другие направления','btn','list')}
      </section>
      <div class="subjects">${list}</div>
      <details class="faq"><summary>Чем отличаются инструктаж и обучение?</summary>
        <p>Вводный инструктаж знакомит с организацией и действиями при опасности. Обучение по программам А и Б зависит от обязанностей работника. Для СИЗ, применение которых требует практических навыков, важно отработать действия с реальным комплектом.</p>
        <p>Для работ повышенной опасности может потребоваться отдельное обучение по программе В. Эти четыре раздела не исчерпывают требований для каждого рабочего места.</p>
        <a href="https://www.consultant.ru/document/cons_doc_LAW_405174/" target="_blank" rel="noopener noreferrer">Правила № 2464, пп. 10–11, 38–41, 46, 53–55 ↗</a>
      </details>
      <section id="all" tabindex="-1"><h2>Другие направления</h2><p>Самостоятельные темы. У каждой свои цели, правила и условия применения.</p><div class="other">${others}
      <a class="small-sub" href="course-electrical-safety.html"><span>Группы I, II и III</span><b>Электробезопасность</b>${icon('next')}</a></div></section>`,'Охрана труда');
    if(location.hash==='#all')$('#all').scrollIntoView();
  }
  if(id==='directory'){directory();window.addEventListener('pageshow',e=>{if(e.persisted)directory();});return;}
  if(!current){show('<h1>Направление не найдено</h1>'+arrow('course-ot.html','Выбрать курс'),'Выбор курса');return;}
  document.body.classList.add(current.scene);
  function script(file){return new Promise((ok,fail)=>{
    const el=document.createElement('script');
    el.src='assets/'+file+'.js?v=20261229.4';el.onload=ok;el.onerror=fail;document.head.append(el);
  });}
  async function load(){
    if(id==='aid')await script('aid/lessons');
    await script('academy/'+id);
    const p=globalThis.coursePack;
    if(!p||p.id!==id||!p.lessons?.length)throw Error('pack');
    run(p);
  }
  load().catch(()=>{
    show(`<h1>Материал не загрузился</h1><p>Проверьте связь и повторите попытку. Ваши отметки останутся в этом браузере, если хранилище доступно.</p>
      <div class="actions">${anchor(location.href.split('#')[0],'Загрузить снова','btn primary')}${anchor('course-ot.html','К программам')}${current.original?anchor(current.original,'Прежние материалы'):''}</div>`,'Материал недоступен');
  });
  function run(pack){
    const {lessons,sources}=pack;
    const {bank,limit,size,search,valid,create,mark,score,range,mix}=academyEngine(pack);
    const count=lessons.length;
    const courseNav=()=>nav('Программы','course-ot.html'+(catalog.indexOf(current)>3?'#all':''));
    const overview=()=>nav('К курсу','#home');
    const done=i=>check('read:',i),star=i=>check('star:',i);
    const readCount=()=>lessons.filter((_,i)=>done(i)).length;
    const test=()=>{const r=get('attempt');return valid(r)?r:null;};
    const results=()=>{const r=test();return r&&score(r);};
    const missed=()=>results()?.missed||[];
    const priority=()=>Array.from(new Set(missed().map(n=>bank[n].i)));
    const lessonUrl=i=>'#lesson-'+(i+1);
    const linkLesson=i=>anchor(lessonUrl(i),esc(lessons[i].title),'chip','next');
    const before=()=>courseNav()+`<p class="topnote">${esc(current.title)}</p>`;
    const source=(l,q)=>{
      const ref=q?.[8]||l.ref;
      const refs=[...new Set([ref,...(l.links||[])])];
      return refs.map((r,n)=>{
        const item=sources[r];
        if(!item||!/^https:\/\//.test(item[1]))return `<span class="source">${esc(item?.[0]||r)} ${esc(q?.[7]||l.point)}</span>`;
        return `<a class="source" href="${esc(item[1])}" target="_blank" rel="noopener noreferrer">${esc(item[0])}${n?'':' · '+esc(q?.[7]||l.point)} ↗</a>`;
      }).join(' ');
    };
    function practicalNote(){
      return ['aid','ot-ppe'].includes(id)?'<p class="notice">Для первой помощи и СИЗ практические навыки отрабатывают очно. Онлайн-задания помогают подготовиться к занятию. <a href="https://www.consultant.ru/document/cons_doc_LAW_405174/3c3ed0b17d06634ab1ffb9e6a30a72127ecee0b2/" target="_blank" rel="noopener noreferrer">Правила № 2464, п. 66 ↗</a></p>':'';
    }
    function home(){
      const last=get('last'),pending=lessons.map((_,i)=>i).filter(i=>!done(i));
      const next=pending.includes(last)?last:pending[0];
      const saved=test(),review=priority();
      const c=readCount();
      show(`${courseNav()}
        <section class="hero">
          <div class="copy">${tag(current.tag)}<h1>${esc(current.title)}</h1>
          <p>${esc(current.description)}</p>
          <div class="actions">${arrow(next==null?'#topics':lessonUrl(next),next==null?'Повторить темы':c||last!=null?'Продолжить':'Начать с нуля')}
          ${anchor(saved?'#run':'#test',saved?(score(saved)?'Итоги':'К тесту · '+saved.answers.length+'/'+size):'Тест · '+size,'btn glass')}</div></div>
          <div class="display">${cover(current,false)}${btn('inspect',current.action,'glass inspect','aria-expanded="false" aria-controls="hint"')}</div>
          <div id="hint" hidden>${esc(current.tip)}</div>
        </section>
        <div class="trailbar"><b>Изучено ${c} из ${count}</b><progress value="${c}" max="${count}" aria-label="Изученные уроки"></progress>
        ${anchor('#topics','Все уроки','plain','list')}${anchor('#saved','Закладки · '+lessons.filter((_,i)=>star(i)).length,'plain','bookmark')}</div>
        ${practicalNote()}<section class="road"><div><h2>Ваш маршрут</h2><p>${review.length?'Вернитесь к темам с ошибками последней попытки. Затем решите новые ситуации.':next==null?'Все уроки отмечены. Проверьте знания в тренировке.':esc(lessons[next].lead)}</p>
          <div class="chips">${review.length?review.map(linkLesson).join(''):next==null?arrow('#test','Проверить себя'):linkLesson(next)}</div></div>
          <div class="side"><h3>${bank.length} заданий</h3><p>В тесте ${size} вопросов. Для зачёта допускается до ${limit} ошибок.</p>
          ${anchor('#guide','Задания с разбором','plain','next')}<br>${current.original?anchor(current.original,id==='aid'?'Практикум и памятки':'Прежние материалы','minor'):''}</div></section>
        <div class="line"><h2>Темы курса</h2>${anchor('#topics','Поиск','btn','find')}</div>${rows(lessons.map((_,i)=>i))}
        <details class="faq"><summary>Источники и рамки курса</summary><p>Версия учебного материала ${esc(pack.version)}. Примеры объясняют решения на вымышленном объекте. Местные процедуры уточняйте у работодателя. Варианты заданий и порог зачёта установлены для тренировки на портале.</p>
        ${Object.values(sources).map(([label,url])=>/^https:\/\//.test(url)?`<p><a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(label)} ↗</a></p>`:'').join('')}</details>`,current.title);
    }
    function rows(ids){
      return `<div class="rows">${ids.map(i=>`<a href="${lessonUrl(i)}" data-topic="${i}"><span class="ordinal">${num(i+1)}</span>
        <span>${esc(lessons[i].title)}<small>${done(i)?'Изучено · ':''}${star(i)?'В закладках · ':''}Заданий · ${lessons[i].questions.length}</small></span>${icon('next')}</a>`).join('')}</div>`;
    }
    let query='',filter='all',lastLink;
    function topics(saved){
      if(saved)filter='saved';
      else if(filter==='saved')filter='all';
      show(`${overview()}<section class="sheet"><h1>Уроки</h1>
        <label class="find">${icon('find')}<input type="search" autocomplete="off" maxlength="96" placeholder="Тема, номер или ситуация" aria-label="Найти урок"></label>
        <div class="chips">${['Все','Не изучены','Закладки','С ошибками'].map((name,i)=>btn('filter',name,'','data-key="'+['all','todo','saved','wrong'][i]+'"')).join('')}</div>
        <p id="matches" role="status"></p><div id="list"></div></section>`,'Уроки');
      const field=$('.find input');
      field.value=query;
      function update(){
        const ids=search(query).filter(i=>filter==='saved'?star(i):filter==='todo'?!done(i):filter==='wrong'?priority().includes(i):true);
        root.querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===filter)));
        $('#matches').textContent='Найдено '+ids.length+' из '+count;
        $('#list').innerHTML=ids.length?rows(ids):`<p>${query?'Попробуйте другое слово или номер урока.':filter==='saved'?'В уроке нажмите «В закладки», чтобы вернуться к нему здесь.':filter==='wrong'?'В последней завершённой тренировке нет ошибок или тест ещё не пройден.':'Все уроки уже изучены.'}</p>${btn('reset','Показать все уроки')}`;
      }
      field.oninput=()=>{query=field.value;update();};
      root.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{
        filter=b.dataset.key;
        history.replaceState(null,'',filter==='saved'?'#saved':'#topics');
        update();
      });
      $('#list').onclick=e=>{
        if(e.target.closest('[data-do=reset]')){query=field.value='';filter='all';history.replaceState(null,'','#topics');update();field.focus();}
        const a=e.target.closest('[data-topic]');if(a)lastLink=a.dataset.topic;
      };
      update();
      if(lastLink!=null)root.querySelector('[data-topic="'+lastLink+'"]')?.focus();
      lastLink=null;
    }
    function options(n,order,name){
      const {q}=bank[n];
      return order.map((v,j)=>`<label class="answer"><input type="radio" autocomplete="off" name="${name}" value="${v}" required><span>${'АБВ'[j]}</span><b>${esc(q[v+1])}</b></label>`).join('');
    }
    function explain(n,pick){
      const {q,i}=bank[n],l=lessons[i];
      return `<div class="explain"><h3>${pick==null?'Разбор решения':pick?'Разберём выбор':'Верно'}</h3>
      ${[0,1,2].map(v=>`<div class="reason ${v?'':'right'}"><b>${v===0?'Верно':v===pick?'Ваш выбор':'Неверно'} · ${esc(q[v+1])}</b><p>${esc(q[v+4])}</p></div>`).join('')}
      <div class="refs">${source(l,q)}</div></div>`;
    }
    function task(n,pos,length){
      return `<section class="task" id="task" tabindex="-1" aria-label="Практика по теме">${tag('Практика · '+(pos+1)+' из '+length)}
        <fieldset><legend>${esc(bank[n].q[0])}</legend>${options(n,mix([0,1,2]),'case')}</fieldset>
        <div role="status" id="feedback"></div><div class="actions" id="drill" hidden></div></section>`;
    }
    function lesson(i,origin){
      const l=lessons[i],n=bank.findIndex(item=>item.i===i);
      const cases=[n,...mix(l.questions.slice(1).map((_,k)=>n+k+1))];
      let pos=0;
      if(!origin){save('last',i);save('place','read');write('recent',id);}
      const fromList=lastLink!=null;
      const back=origin==='review'?anchor('#review','К разбору','plain','back'):origin==='guide'?anchor('#guide','К заданиям','plain','back'):fromList?anchor(filter==='saved'?'#saved':'#topics',filter==='saved'?'К закладкам':query||filter!=='all'?'К выборке':'Все уроки','plain','back'):anchor('#topics','Все уроки','plain','back');
      const points=l.steps.map((text,k)=>`<li><b>${num(k+1)}</b><span>${esc(text)}</span></li>`).join('');
      const next=i+1<count?lessonUrl(i+1):'#test';
      show(`<nav class="crumb">${back}${anchor('#home','К курсу','plain')}${btn('star',icon('bookmark')+(star(i)?'В закладках':'В закладки'),'','aria-pressed="'+star(i)+'"')}</nav>
        <article class="sheet lesson reading">
          ${tag('Урок '+(i+1)+' из '+count+' · '+current.tag)}
          <h1>${esc(l.title)}</h1>
          <div class="lead">${esc(l.lead)}</div>
          <div class="map"><a href="#points">Шаги</a><a href="#case">Ситуация</a><a href="#task">Практика</a></div>
          <h2 id="points">Как действовать</h2><ol class="steps">${points}</ol>
          <div class="refs">${source(l)}</div>
          <section class="situation" id="case"><h2>Рабочая ситуация</h2><p>${esc(l.example)}</p></section>
          <aside class="caution"><b>Что важно не упустить</b><p>${esc(l.stop)}</p></aside>
          ${task(n,pos,cases.length)}
          <details class="faq"><summary>Задания по теме · ${l.questions.length}</summary>${l.questions.map((q,k)=>questionCard(n+k)).join('')}</details>
          <div class="actions">${btn('done',done(i)?'Изучено ✓ · дальше':'Отметить изученным','primary')}${anchor(next,i+1<count?'Следующий урок':'К тесту','btn','next')}</div>
          ${origin?back:''}
        </article>`,l.title);
      $('[data-do=star]').onclick=e=>{
        const on=!star(i);save('star:'+i,on);e.currentTarget.innerHTML=icon('bookmark')+(on?'В закладках':'В закладки');
        e.currentTarget.setAttribute('aria-pressed',String(on));
      };
      $('[data-do=done]').onclick=()=>{save('read:'+i,true);location.hash=origin?'#'+origin:next;};
      function practice(){
        const area=$('#task'),bar=$('#drill');
        area.onchange=e=>{
          $('#feedback').innerHTML=explain(cases[pos],Number(e.target.value));
          bar.hidden=false;
          bar.innerHTML=btn('more',pos+1<cases.length?'Следующая ситуация':'Пройти ещё раз','primary')+
            (pos+1===cases.length?btn('finish','Завершить урок'):'');
        };
        bar.onclick=e=>{
          if(e.target.closest('[data-do=finish]'))return $('[data-do=done]').click();
          if(!e.target.closest('[data-do=more]'))return;
          pos=(pos+1)%cases.length;
          if(!pos)cases.splice(0,cases.length,...mix(cases));
          area.outerHTML=task(cases[pos],pos,cases.length);
          practice();$('#task').focus({preventScroll:true});$('#task').scrollIntoView();
        };
      }
      practice();
      root.querySelectorAll('.map a').forEach(a=>a.onclick=e=>{
        e.preventDefault();const node=$(a.hash);node.tabIndex=-1;node.focus({preventScroll:true});node.scrollIntoView();
      });
    }
    function questionCard(n,pick,position,from='guide'){
      const {i,q}=bank[n];
      return `<details class="item" id="card-${n}" data-item="${n}" data-pick="${pick??''}"><summary>${tag((pick==null?'Задание':pick?'Ошибка':'Верно')+' · '+((position??n)+1))}<span>${esc(q[0])}</span></summary>
       ${anchor(lessonUrl(i)+'-'+from,'Урок · '+esc(lessons[i].title),'plain','next')}</details>`;
    }
    function fillCard(item){
      if(!item?.matches('.item')||item.querySelector('.explain'))return;
      const {item:n,pick}=item.dataset;
      item.querySelector('summary').insertAdjacentHTML('afterend',explain(Number(n),pick===''?undefined:Number(pick)));
    }
    root.addEventListener('toggle',event=>{if(event.target.open)fillCard(event.target);},true);
    let guideQuery='',returnTo='';
    function guide(){
      show(`${overview()}<section class="sheet"><h1>Задания с разбором</h1>
        <label class="find">${icon('find')}<input type="search" maxlength="96" placeholder="Часть вопроса или номер" aria-label="Найти задание"></label>
        <p id="matches" role="status"></p><div id="list"></div></section>`,'Разборы');
      const field=$('.find input');
      field.value=guideQuery;
      (field.oninput=()=>{
        guideQuery=field.value;const term=guideQuery.trim().toLowerCase().replace(/^№\s*/,'').replace(/ё/g,'е');
        const items=bank.flatMap(({q,i},n)=>(/^\d+$/.test(term)?n+1===Number(term):(q[0]+' '+lessons[i].title).toLowerCase().replace(/ё/g,'е').includes(term))?[n]:[]);
        $('#matches').textContent=items.length?'Заданий · '+items.length:'Ничего не найдено. Попробуйте другое слово.';
        $('#list').innerHTML=items.map(n=>questionCard(n)).join('');
      })();
      restore();
    }
    function restore(){
      const item=returnTo&&document.getElementById(returnTo);
      if(item){const parent=item.closest('.correct');if(parent)parent.open=true;item.open=true;fillCard(item);item.querySelector('summary').focus({preventScroll:true});item.scrollIntoView();}
      returnTo='';
    }
    function intro(){
      const r=test(),s=results();
      show(`${overview()}<section class="sheet">
        ${tag(current.tag)}<h1>Тренировка</h1>
        <p>${esc(current.title)}</p>${practicalNote()}
        <div class="counts"><b>${size}<small>вопросов</small></b><b>${size-limit}<small>верных для зачёта</small></b><b>${limit}<small>ошибки допустимы</small></b></div>
        ${r?`<section class="notice"><b>${s?'Последний результат · '+s.points+' из '+size:'Отвечено · '+r.answers.length+' из '+size}</b>
          ${arrow('#run',s?'Результат и разбор':'Продолжить')}</section>`:''}
        <h2>Без анкеты и отправки</h2><p>В каждой попытке есть вопросы из всех уроков. Вопросы и варианты перемешиваются. Время не ограничено. Разбор доступен в конце.</p>
        ${btn('start',r?'Новая попытка':'Начать тест',r?'':'primary')}
        <div id="replace" class="notice" hidden><p>Новая попытка заменит предыдущие ответы и разбор. Закладки и изученные темы сохранятся.</p>
        <div class="actions">${btn('keep','Отмена')}${btn('replace','Начать заново','primary')}</div></div>
        <p class="muted">Условия учебные. Для официального обучения и проверки знаний действуют свои правила. Эта страница не регистрирует инструктаж.</p>
        ${anchor('#guide','Посмотреть все задания','plain','next')}</section>`,'Тренировка');
      $('[data-do=start]').onclick=()=>{
        if(!r)return update(null,create());
        $('#replace').hidden=false;$('[data-do=keep]').focus();
      };
      $('[data-do=keep]').onclick=()=>{$('#replace').hidden=true;$('[data-do=start]').focus();};
      $('[data-do=replace]').onclick=()=>update(r,create());
    }
    let cache=null;
    const draftKey=prefix+key('draft');
    function draft(value){
      if(value!==undefined)cache=value;
      try{
        if(value===null)sessionStorage.removeItem(draftKey);
        else if(value!==undefined)sessionStorage.setItem(draftKey,JSON.stringify(value));
        else return JSON.parse(sessionStorage.getItem(draftKey))||cache;
      }catch{}
      return cache;
    }
    function conflict(){
      draft(null);
      show(`<section class="sheet"><h1>Попытка изменилась в другой вкладке</h1><p>Сохранены ответы из более новой версии. Продолжите с неё.</p>${btn('sync','Открыть последнее состояние','primary')}</section>`,'Изменения');
    }
    function update(expected,next){
      if(!next)return;
      const commit=()=>{
        if(JSON.stringify(test())!==JSON.stringify(expected))return conflict();
        save('attempt',next);save('place','quiz');draft(null);write('recent',id);
        if(location.hash==='#run')question();else location.hash='#run';
      };
      if(navigator.locks?.request)return navigator.locks.request(prefix+key('attempt'),commit);
      commit();
    }
    function question(){
      const r=test();
      if(!r)return intro();
      const p=r.answers.length;
      if(p===size)return result(r);
      const n=r.order[p],item=bank[n];
      show(`<section class="sheet quiz"><div class="line"><b>Вопрос ${p+1} из ${size}</b>${anchor('#test','Пауза','btn','pause')}</div>
        <progress max="${size}" value="${p}" aria-label="Подтверждённые ответы"></progress>
        <h1 id="prompt">${esc(item.q[0])}</h1>
        <form autocomplete="off"><div role="radiogroup" aria-labelledby="prompt">${options(n,r.choices[p],'answer')}</div>
        <p id="choice" role="status">Выберите один вариант.</p>
        <div class="actions">${btn('flag','Отметить','','aria-pressed="false"')}<button type="submit" class="primary" disabled>${p===size-1?'Завершить тест':'Ответить'}${icon('next')}</button></div></form></section>`,'Вопрос '+(p+1));
      const form=$('form'),flag=$('[data-do=flag]'),submit=$('[type=submit]'),memo=draft();
      let pinned=false;
      const stamp=r.start+'-'+p+'-'+n;
      function refresh(restored=false){
        const selected=form.querySelector('input:checked');
        submit.disabled=!selected;
        flag.setAttribute('aria-pressed',String(pinned));
        flag.textContent=pinned?'Снять отметку':'Отметить';
        $('#choice').textContent=(restored?'Черновик восстановлен. ':'')+(selected?'Выбран вариант '+selected.nextElementSibling.textContent+'. ':'Выберите один вариант. ')+(pinned?'Отмечено для разбора.':'');
        draft({stamp,pinned,value:selected?.value});
      }
      if(memo?.stamp===stamp){
        pinned=memo.pinned===true;
        if(['0','1','2'].includes(memo.value))form.querySelector('input[value="'+memo.value+'"]').checked=true;
        refresh(true);
      }
      form.onchange=()=>refresh();
      flag.onclick=()=>{pinned=!pinned;refresh();};
      form.onsubmit=e=>{
        e.preventDefault();
        if(submit.disabled||!form.querySelector('input:checked'))return;
        submit.disabled=true;
        update(r,mark(r,Number(form.elements.answer.value),pinned));
      };
    }
    function result(r){
      const s=score(r),wrong=s.missed.length;
      const draw=(n,i)=>questionCard(n,r.answers[i],i,'review');
      const group=ok=>r.order.map((n,i)=>Boolean(!r.answers[i])===ok?draw(n,i):'').join('');
      show(`${overview()}<section class="sheet"><div class="result">
        ${tag('Учебный результат')}<h1>${s.passed?'Зачёт':'Пока без зачёта'}</h1>
        <strong>${s.points} из ${size}</strong><p>Ошибок · ${wrong} &nbsp; Допускается · ${limit}</p>
        <div class="actions">${wrong?btn('errors','Разбор ошибок · '+wrong,'primary'):anchor('#topics','Повторить темы','btn primary')}${anchor('#test','Новая попытка')}</div></div>
        ${wrong?`<h2>Что повторить</h2><div class="chips">${priority().map(linkLesson).join('')}</div>`:'<p>Все ответы верны. Попробуйте объяснить порядок действий коллеге без подсказки.</p>'}
        ${r.flags.length?`<h2>Отмеченные вопросы</h2><div class="chips">${r.flags.map(i=>btn('marked','№ '+(i+1),'','data-n="'+r.order[i]+'"')).join('')}</div>`:''}
        ${wrong?'<h2 id="errors" tabindex="-1">Разбор ошибок</h2>'+group(false):''}
        ${s.points?`<details class="faq correct" ${wrong?'':'open'}><summary>Верные ответы · ${s.points}</summary>${group(true)}</details>`:''}
        ${anchor('#home','К курсу','plain','back')}</section>`,'Итог');
      restore();
    }
    function route(){
      let h=location.hash;
      if(h==='#continue'){
        const last=get('last'),pending=lessons.findIndex((_,i)=>!done(i));
        const lessonIndex=range(last,count)&&!done(last)?last:pending;
        h=get('place')==='quiz'&&test()?'#run':lessonIndex>=0?lessonUrl(lessonIndex):'#home';
        history.replaceState(null,'',h);
      }
      if(h==='#topics'||h==='#saved')return topics(h==='#saved');
      if(h==='#guide')return guide();
      if(h==='#test'||(!h&&location.pathname.endsWith('/fire-workplace-test.html')))return intro();
      if(h==='#review'||h==='#run')return question();
      const lessonMatch=/^#lesson-(\d+)(?:-(guide|review))?$/.exec(h);
      if(lessonMatch&&range(+lessonMatch[1]-1,count))return lesson(+lessonMatch[1]-1,lessonMatch[2]);
      home();
    }
    root.addEventListener('click',e=>{
      const a=e.target.closest('a'),b=e.target.closest('button');
      if(a?.closest('.item')&&a.hash.startsWith('#lesson-'))returnTo=a.closest('.item').id;
      if(a?.hash==='#home'){lastLink=null;}
      if(a?.getAttribute('href')==='#topics'&&!(lastLink!=null&&$('.lesson'))){filter='all';query='';if(location.hash==='#topics')topics(false);}
      if(b?.dataset.do==='inspect'){
        const open=$('#hint').hidden;
        $('#hint').hidden=!open;
        b.setAttribute('aria-expanded',String(open));
        $('.display').classList.toggle('checking',open);
      }
      if(b?.dataset.do==='sync')route();
      if(b?.dataset.do==='errors'){
        $('#errors').nextElementSibling.open=true;fillCard($('#errors').nextElementSibling);$('#errors').focus();$('#errors').scrollIntoView();
      }
      if(b?.dataset.do==='marked'){
        const target=$('#card-'+b.dataset.n);
        if(target.closest('.correct'))$('.correct').open=true;
        returnTo=target.id;restore();
      }
    });
    window.addEventListener('storage',e=>{
      if(e.key!==prefix+key('attempt')&&e.key!==null)return;
      if($('.quiz'))conflict();
      else if(['#test','#run','#review'].includes(location.hash))route();
    });
    window.addEventListener('hashchange',route);
    window.addEventListener('pageshow',e=>{if(e.persisted)route();});
    route();
  }
})();
