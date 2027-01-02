'use strict';
(function startGuide(){
  // Обложка загружается параллельно со стилями. Если справочник задержался, ждём его до события load.
  if(!globalThis.academyTopics&&document.readyState!=='complete'){
    window.addEventListener('load',startGuide,{once:true});
    return;
  }
  const $=s=>document.querySelector(s),root=$('#main-content'),html=document.documentElement;
  $('.skip')?.addEventListener('click',e=>{
    e.preventDefault();
    root.focus({preventScroll:true});root.scrollIntoView();
  });
  const catalog=globalThis.academyTopics;
  const id=document.body.dataset.course||new URLSearchParams(location.search).get('course');
  const current=catalog?.find(t=>t.id===id);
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
  const fallback={size:'normal',space:'normal',paper:'white',still:'no'};
  const savedDisplay=read('display');
  const resolveSeason=globalThis.academySeason||(()=>({winter:'no',period:'',manual:false}));
  let season=resolveSeason(savedDisplay);
  let prefs={...fallback};
  for(const [k,v] of Object.entries(savedDisplay||{})){
    if(Object.hasOwn(fallback,k)&&['normal','large','airy','cream','white','night','yes','no'].includes(v))prefs[k]=v;
  }
  prefs.winter=season.winter;
  if(!catalog||!globalThis.academyStudio||!globalThis.academyEngine){
    const status=root.querySelector('[role=status]');
    if(status)status.textContent='Не удалось загрузить часть учебника. Проверьте сеть и обновите страницу.';
    return;
  }
  const {glyphs:extra,picture,scenes,mount}=globalThis.academyStudio;
  const glyphs={...extra,stack:'M7 6.5 18 3l4 15-11 3zM6 17l-3-1.2L7 3l3 1M11 10l6-1.6M12 14l4-1.1',cube:'M12 2 2.8 7.2v9.6L12 22l9.2-5.2V7.2L12 2ZM3 7.3l9 5.2 9-5.2M12 12.5V22M7.4 4.6l9.2 5.2',
    panorama:'M3 4h6M3 4v6M15 4h6v6M3 14v6h6M15 20h6v-6M6 16l4-5 3 3 2-2 3 4M15 8h.1',
    next:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',bookmark:'M6 4h12v17l-6-4-6 4Z',
    snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M5 8v-4m0 4-4 1m18-1V4m0 4 4 1M5 16v4m0-4-4-1m18 1v4m0-4 4-1',
    tick:'M4 12l5 5L20 6',find:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    library:'M3 4l9 3 9-3v14l-9 3-9-3ZM12 7v14',pause:'M8 5v14m8-14v14',
    list:'M4 6h1m0 6H4m1 6H4M9 6h11M9 12h11M9 18h11'
  };
  const icon=n=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[n]}"/></svg>`;
  const sos=$('.sos');
  if(sos)sos.innerHTML=icon('call')+'112';
  const forms=(n,one,two,many)=>n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?two:many;
  const anchor=(url,text,cl='btn',sym='')=>`<a class="${cl}" href="${esc(url)}">${sym==='back'?icon(sym):''}${text}${sym&&sym!=='back'?icon(sym):''}</a>`;
  const btn=(cmd,text,cl='',attrs='')=>`<button type="button" class="${cl}" data-do="${cmd}" ${attrs}>${text}</button>`;
  const arrow=(url,t)=>anchor(url,t,'btn primary','next');
  const tag=t=>`<span class="tag">${esc(t)}</span>`;
  const num=n=>String(n).padStart(2,'0');
  const winter=$('#winter'),readKey=$('#read'),dialog=$('#settings');
  winter.innerHTML=icon('snow')+'<span>Зима</span>';
  winter.title='Зимнее оформление';winter.setAttribute('aria-label','Зима — зимнее оформление');
  readKey.setAttribute('aria-label','Аа — настроить чтение');
  winter.hidden=false;
  readKey.title='Размер текста, интервалы, фон и анимация';
  const calendar=document.createElement('button');
  calendar.type='button';calendar.id='auto-winter';
  calendar.textContent='Зима по календарю';
  calendar.title='С декабря по февраль включительно, по дате устройства';
  dialog.querySelector('.reading')?.after(calendar);
  const lite=navigator.connection?.saveData||/^(slow-2g|2g)$/.test(navigator.connection?.effectiveType)||navigator.hardwareConcurrency<=2||navigator.deviceMemory<=2;
  html.classList.toggle('lite',!!lite);
  const badge=(name)=>`<span class="seal" aria-hidden="true">${icon(name)}</span>`;
  const still=()=>btn('still',icon('pause'),'glass still','aria-label="Приостановить анимацию"');
  const cinema=(directory=false)=>typeof dialog.showModal==='function'?btn('cinema',icon('panorama')+(directory?' Панорамы':''),directory?'panorama-link':'glass cinema-key','aria-haspopup="dialog" aria-label="Панорамы курсов" title="Панорамы курсов"'):'';
  const mode=document.createElement('span');
  mode.id='network';mode.setAttribute('role','status');$('#warning').after(mode);
  const connectivity=()=>{mode.textContent=navigator.onLine?'':'Нет сети. Открытый курс доступен, пока вкладка открыта. Для внешних ссылок и новых страниц нужна связь.';};
  for(const name of ['online','offline'])addEventListener(name,connectivity);connectivity();
  function updateStill(){
    const image=root.querySelector('#observe img');
    if(!image)return;
    const path=image.dataset.base+(prefs.winter==='yes'?'-w':'')+'.webp';
    if(image.getAttribute('src')===path)return;
    image.hidden=false;
    image.onerror=()=>{image.hidden=true;image.closest('.observation-photo').classList.add('no-still');};
    image.onload=()=>image.closest('.observation-photo').classList.remove('no-still');
    image.src=path;
  }
  function paint(){
    Object.assign(html.dataset,prefs);mount(root);updateStill();
    if(id==='directory')globalThis.otBoard?.season(prefs.winter==='yes',lite);
    winter.setAttribute('aria-pressed',String(prefs.winter==='yes'));
    calendar.setAttribute('aria-pressed',String(!season.manual));
    winter.title=season.manual?'Выбрано вручную до смены сезона. Автоматический режим — в «Аа»':'Зима по календарю · декабрь — февраль';
    dialog.querySelectorAll('[data-option]').forEach(b=>b.setAttribute('aria-pressed',String(prefs[b.dataset.option]===b.dataset.val)));
  }
  function settings(){
    if(prefs.winter!==season.winter){
      season={period:resolveSeason().period,winter:prefs.winter,manual:true};
    }
    paint();write('display',{...prefs,seasonPeriod:season.manual?season.period:'auto'});
  }
  calendar.onclick=()=>{
    if(season.manual){
      season=resolveSeason();prefs.winter=season.winter;
    }else{
      // Снятие режима «по календарю» оставляет текущий вид до следующего сезона.
      season={...season,manual:true};
    }
    settings();
  };
  function refreshSeason(){
    if(document.hidden||document.querySelector('dialog[open]'))return;
    const current=resolveSeason(read('display'));
    if(current.period===season.period&&current.manual===season.manual&&current.winter===prefs.winter)return;
    season=current;prefs.winter=current.winter;paint();
  }
  window.addEventListener('storage',e=>{if(e.key===prefix+'display'||e.key===null)refreshSeason();});
  window.addEventListener('pageshow',refreshSeason);
  document.addEventListener('visibilitychange',refreshSeason);
  document.addEventListener('close',refreshSeason,true);
  // Единственное пробуждение в полночь смены сезона. Коротких циклических таймеров нет.
  function nextBoundary(){
    const now=new Date(),m=now.getMonth(),y=now.getFullYear();
    const end=m<2?new Date(y,2,1):m<11?new Date(y,11,1):new Date(y+1,2,1);
    setTimeout(()=>{refreshSeason();nextBoundary();},Math.min(2147400000,end-now+100));
  }
  nextBoundary();
  root.addEventListener('click',async e=>{
    const b=e.target.closest('button');
    if(b?.dataset.do==='still'){prefs.still=prefs.still==='yes'?'no':'yes';settings();}
    if(b?.dataset.do!=='cinema'||b.getAttribute('aria-busy')==='true')return;
    b.setAttribute('aria-busy','true');
    try{
      await globalThis.academyStudio.part('cinema');
      if(b.isConnected&&!$('dialog[open]')){
        connectivity();
        globalThis.academyCinema({root,prefs,settings,btn,icon,esc,picture,still,catalog,href,current,mount});
      }
    }catch{if(b.isConnected)mode.textContent='Не удалось открыть панорамы. Проверьте соединение и попробуйте ещё раз.';}
    finally{b.removeAttribute('aria-busy');}
  });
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
  let cleanup=()=>{};
  function show(markup,title){
    cleanup();cleanup=()=>{};
    const preview=root.querySelector('.hero[data-preparing]');
    if(preview&&markup.includes('<section class="hero">')){
      // Оставляем уже декодированную обложку в документе и добавляем управление после получения банка.
      const t=document.createElement('template');t.innerHTML=markup;
      const ready=t.content.querySelector('.hero');
      preview.removeAttribute('data-preparing');
      preview.querySelector('.artwork').after(ready.querySelector('.weather'));
      preview.querySelector('.eyebrow').innerHTML=ready.querySelector('.eyebrow').innerHTML;
      preview.querySelector('.cover-loading').replaceWith(ready.querySelector('.actions'));
      preview.append(ready.querySelector('.display'));
      root.firstElementChild.replaceWith(t.content.querySelector('.crumb'));
      ready.remove();root.append(t.content);
    }else root.innerHTML=markup;
    mount(root);
    document.title=title+' · Самоподготовка';
    const h=root.querySelector('h1');
    if(h){h.tabIndex=-1;h.focus({preventScroll:true});}
    scrollTo(0,0);
  }
  const cover=(t,small)=>`<div class="illustration" aria-hidden="true">${picture(t,small)}</div>`;
  const nav=(text='Все направления',url='course-ot.html#all')=>`<nav class="crumb" aria-label="В курсе">${anchor(url,text,'plain','back')}${current?anchor('#topics','Уроки','plain','list')+anchor('#test','Тест','plain','plan'):''}</nav>`;
  function archive(t){
    return t.original?`<details class="archive"><summary>${t.id==='aid'?'Памятки и архив':'Архив'}</summary>${anchor(t.original,t.id==='aid'?'Практикум и памятки':'Прежние материалы','minor')}</details>`:'';
  }
  function directory(){
    const list=catalog.slice(0,4).map(t=>`<article class="subject ${t.scene}">
      <div class="visual">${cover(t,true)}${tag(t.tag)}${badge(scenes[t.scene][0])}
        <a class="model-shortcut" href="${href(t)}#3d" aria-label="3D-макет · ${esc(t.title)}">${icon('cube')}3D</a></div>
      <div class="subject-text"><h2>${t.title}</h2><p>${t.description}</p>
      <div class="actions">${arrow(href(t),'Учиться')}${anchor(href(t)+'#test','Тест')}</div>
      <a class="pt-access" href="${href(t)}#patrol">${icon('find')}Виртуальная инспекция ${icon('next')}</a>
      ${archive(t)}</div></article>`).join('');
    const others=catalog.slice(4).map(t=>anchor(href(t),t.title,'plain','next')).join('');
    const seen=catalog.slice(0,4).find(t=>t.id===read('recent'));
    const practice=globalThis.otBoard;
    show(`${nav('Каталог программ','programs.html').replace('</nav>',cinema(true)+'</nav>')}
      <section class="directory">
        <div class="ot-backdrop"><img width="1350" height="668" fetchpriority="high" decoding="async" alt=""></div>
        <div class="ot-lead"><div class="overline">Самоподготовка &nbsp; / &nbsp; 4 программы</div><h1>Охрана труда</h1>
          <p>Выберите программу по заданию работодателя или ${seen&&practice?'<a href="#practice">разберите четыре ситуации</a>':'разберите четыре ситуации'} одной смены.</p>
          <div class="ot-go">${seen?anchor(href(seen)+'#continue','Продолжить · '+seen.title,'btn primary','next'):practice?anchor('#practice','Пройти практикум','btn primary','next'):anchor('#programs','Выбрать программу','btn primary','next')}
          ${anchor(href(catalog[0])+'#shift','Смена на КПП · 3D','btn ot-open','cube')}</div>
        </div>
      </section>
      <div class="lesson-finder"></div>
      <details class="ot-jump" id="all"><summary>Быстрый переход к другим программам</summary><nav aria-label="Программы портала" class="other">${others}
        ${anchor('course-electrical-safety.html','Электробезопасность','plain','next')}</nav></details>
      <div id="programs" class="subjects">${list}</div>
      ${practice?'<section id="practice" aria-labelledby="shift-heading"></section>':''}
      <details class="faq"><summary>Чем отличаются инструктаж и обучение?</summary>
        <p>Вводный инструктаж знакомит с организацией и действиями при опасности. Обучение по программам А и Б зависит от обязанностей работника. Для СИЗ, применение которых требует практических навыков, важно отработать действия с реальным комплектом.</p>
        <p>Для работ повышенной опасности может потребоваться отдельное обучение по программе В. Эти четыре раздела не исчерпывают требований для каждого рабочего места.</p>
        <a href="https://www.consultant.ru/document/cons_doc_LAW_405174/" target="_blank" rel="noopener noreferrer">Правила № 2464, пп. 10–11, 38–41, 46, 53–55 ↗</a>
      </details>`,'Охрана труда');
    if(practice){
      cleanup=practice.mount($('#practice'),catalog.slice(0,4).map(href),icon);
      practice.season(prefs.winter==='yes',lite);
    }
    globalThis.mountAtlas?.($('.lesson-finder'),catalog,href);
    if(location.hash==='#all'){$('#all').open=true;$('#all').scrollIntoView();}
    if(location.hash==='#practice')$('#practice')?.scrollIntoView();
  }
  if(id==='directory'){directory();window.addEventListener('pageshow',e=>{if(e.persisted)directory();});return;}
  if(!current){show('<h1>Направление не найдено</h1>'+arrow('course-ot.html','Выбрать курс'),'Выбор курса');return;}
  document.body.classList.add(current.scene);
  function script(file){return new Promise((ok,fail)=>{
    const el=document.createElement('script');
    el.src='assets/'+file+'.js?v=20261230.2';el.onload=ok;el.onerror=fail;document.head.append(el);
  });}
  let inspection;
  function prepareInspection(){
    if(!inspection){
      const styles=new Promise((ok,fail)=>{
        const link=document.createElement('link');
        link.rel='stylesheet';link.href='assets/academy/inspect.css?v=20261229.12';
        link.onload=ok;link.onerror=fail;document.head.append(link);
      });
      inspection=Promise.all([styles,script('academy/inspect')]).catch(()=>{inspection=null;});
    }
    return inspection;
  }
  async function load(){
    // Для медленной связи обложка уже показана, ссылки оживут по готовности данных.
    await Promise.all([script('academy/cases/'+id).catch(()=>{}),
      (async()=>{if(id==='aid')await script('aid/lessons');await script('academy/'+id);})()]);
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
    const cases=globalThis.studyCases;
    const has=cases?.id===id&&cases.items?.length===lessons.length;
    const items=has?cases.items:[];
    const groups=has?cases.groups:[['Все уроки',lessons.map((_,i)=>i)]];
    const [mainIcon,sceneTitle,...stops]=scenes[current.scene];
    const illustrated=items.findIndex(l=>l.figure);
    const missing=has?'':'<p class="notice">Дополнительные ситуации не загрузились. Основные уроки и тест доступны. Можно обновить страницу при восстановлении связи.</p>';
    const heading=(title,kicker,g=mainIcon)=>`<div class="chapter">${picture(current)}<div>${tag(kicker)}<h1>${esc(title)}</h1></div>${badge(g)}</div>`;
    const {bank,limit,size,search,valid,create,mark,score,range,mix}=academyEngine(pack,items);
    const count=lessons.length;
    const courseNav=()=>nav('Программы','course-ot.html'+(catalog.indexOf(current)>3?'#all':''));
    const overview=()=>nav('К курсу','#home');
    const done=i=>check('read:',i),star=i=>check('star:',i);
    const readCount=()=>lessons.filter((_,i)=>done(i)).length;
    // Новая редакция не должна пересчитывать старую попытку по исправленным ключам.
    const revision=pack.previousVersion||pack.id.startsWith('ot-')?':'+pack.version:'';
    const attemptKey='attempt'+revision;
    const test=()=>{const r=get(attemptKey);return valid(r)?r:null;};
    function oldAttempt(){
      if(!pack.previousVersion)return '';
      const row=[get('attempt:'+pack.previousVersion),get('attempt')].find(r=>
        r?.rev===pack.previousVersion&&valid({...r,rev:pack.version}));
      if(!row)return '';
      const total=row.answers.length;
      const note=total===size?'Прежний результат · '+row.answers.filter(v=>v===0).length+' из '+size:
        'В незавершённой попытке было ответов · '+total+' из '+size;
      return `<details class="faq previous"><summary>Предыдущая редакция · ${esc(row.rev)}</summary>
        <p>${note}. Мы уточнили вопросы и разборы. Прежняя попытка хранится отдельно, продолжить её с новыми формулировками нельзя. Отметки об уроках и закладки сохранены.</p></details>`;
    }
    const results=()=>{const r=test();return r&&score(r);};
    const missed=()=>results()?.missed||[];
    const priority=()=>{
      const misses=missed().map(n=>bank[n].i);
      // Сначала темы с наибольшим количеством неверных решений. Порядок равных сохраняется.
      const total=i=>misses.filter(n=>n===i).length;
      return [...new Set(misses)].sort((a,b)=>total(b)-total(a));
    };
    const lessonUrl=i=>'#lesson-'+(i+1);
    const linkLesson=i=>anchor(lessonUrl(i),esc(lessons[i].title),'chip','next');
    const before=()=>courseNav()+`<p class="topnote">${esc(current.title)}</p>`;
    const source=(l,q)=>{
      const ref=q?.[8]||l.ref;
      const refs=[...new Set([ref,...(q&&l.stepInfo?[]:l.links||[])])];
      return refs.map((r,n)=>{
        const item=sources[r];
        if(!item||!/^https:\/\//.test(item[1]))return `<span class="source">${esc(item?.[0]||r)} ${esc(q?.[7]||l.point)}</span>`;
        const name=!n&&/^ст\.\s*\d/.test(q?.[7]||l.point)&&/^ТК РФ[, .·]+статья /i.test(item[0])?'ТК РФ':item[0];
        return `<a class="source" href="${esc(item[1])}" target="_blank" rel="noopener noreferrer">${esc(name)}${n?'':' · '+esc(q?.[7]||l.point)} ↗</a>`;
      }).join(' ');
    };
    // Ответ вспоминают до показа решения. Самооценки хранятся отдельно
    // от попытки теста, по одному ключу на вариант рабочей ситуации.
    const recall=has&&globalThis.academyRecall?.(items,get,save,mix);
    const interval=d=>d===1?'завтра':'через '+d+' '+forms(d,'день','дня','дней');
    function recallLink(){
      if(!recall)return '';
      const {due,total,fresh,next}=recall.plan();
      const meter=fresh<total?`<progress value="${total-fresh}" max="${total}" aria-label="Просмотрено карточек"></progress>`:'';
      const label=due?'На повторение · '+due:fresh?'Вспомните без подсказки':'Все ситуации открыты';
      return `<a class="recall-link" href="#cards">${icon('stack')}
        <span><b>${label}</b><small>${due?'Начните с отложенных ситуаций':fresh?'Объясните своё решение своими словами':next?'Ближайшее повторение '+interval(next):'Повторите в удобном темпе'} · ${fresh<total?'Просмотрено '+(total-fresh)+' из '+total:total+' '+forms(total,'карточка','карточки','карточек')+' в курсе'}</small>${meter}</span>
        <span class="recall-action">Карточки ${icon('next')}</span></a>`;
    }
    function recallView(unit){
      const review=unit==='errors',one=Number.isInteger(unit);
      const focus=priority();
      if(!recall||review&&!focus.length||one&&!items[unit])return home();
      const ids=review?focus:one?[unit]:null;
      const back=one?anchor(lessonUrl(unit),'В урок','plain','back'):review?anchor('#review','К разбору','plain','back'):anchor('#home','К курсу','plain','back');
      const top=`<nav class="crumb" aria-label="Повторение">${back}${anchor('#topics','Все уроки','plain','list')}</nav>`;
      const {hand,early}=recall.plan(ids,focus,one?items[unit].choices.length:3);
      const mode=review?'По темам с ошибками':early?'Досрочный повтор':'Карточки';
      let index=0;
      const again=[];
      function render(){
        const entry=hand[index];
        if(!entry){
          const {due,next,fresh}=recall.plan(ids);
          const title=again.length?'Вернитесь к трудным ситуациям':'Серия завершена';
          const note=due?'Осталось на повторение сегодня · '+due:next?'Ближайшее повторение '+interval(next)+'.':'Можно продолжить практику.';
          show(`${top}<section class="sheet recall-finish">${heading(title,'Самопроверка · '+hand.length+' из '+hand.length,'stack')}
            <h2>${note}</h2>${fresh?'<p>Новые ситуации · '+fresh+'. Можно перейти к следующей серии.</p>':''}<p>${temporary?'Отметки доступны до перезагрузки.':'Отметки о повторении сохранены в этом браузере.'} Оценка в тесте не меняется.</p>
            <div class="chips">${[...new Set(again.map(c=>c.i))].map(linkLesson).join('')}</div>
            <div class="actions">${again.length?btn('replay','Ещё раз · '+again.length,'primary'):''}${btn('another',one?'Повторить серию':due||fresh?'Ещё одна серия':'Повторить досрочно',again.length?'':'primary')}${anchor('#home','К курсу')}</div></section>`,title);
          if(again.length)$('[data-do=replay]').onclick=()=>{hand.splice(0,hand.length,...mix(again));again.length=0;index=0;render();};
          $('[data-do=another]').onclick=()=>recallView(unit);
          return;
        }
        const {i,k}=entry,item=items[i],l=lessons[i];
        const [label,change,action,why,point,ref]=item.choices[k];
        show(`${top}<article class="sheet recall">
          <div class="case-header">${picture(current,true)}
            <div class="recall-meta">${icon('stack')} ${mode} · ${index+1} из ${hand.length}</div>
            <h1 aria-label="${esc(item.title)}. Карточка ${index+1} из ${hand.length}">${esc(item.title)}</h1>
            <progress aria-label="Просмотрено в серии" value="${index}" max="${hand.length}"></progress>
          </div>
          <div class="recall-body">
            <p class="recall-base">${esc(item.base)}</p>
            <div class="recall-clue">${badge(item.icon)}<div><b>${esc(label)}</b><p>${esc(change)}</p></div></div>
            <h2>Как поступите и почему?</h2>
            <p class="muted">Сформулируйте решение своими словами. Сверьте его с разбором.</p>
            ${btn('reveal',icon('eye')+' Показать решение','primary','aria-expanded="false" aria-controls="solution"')}
            <section id="solution" hidden></section>
          </div>
        </article>`,'Карточки');
        const reveal=$('[data-do=reveal]'),panel=$('#solution');
        reveal.onclick=()=>{
          reveal.hidden=true;
          panel.innerHTML=`<h2 tabindex="-1">${icon('shield')} Решение</h2><p>${esc(action)}</p><h3>Почему</h3><p>${esc(why)}</p>
            <div class="refs">${source(l,{7:point,8:ref})}</div>
            <p class="recall-note">«Повторить» вернёт ситуацию в конце серии. ${entry.row?.[0]?'При ответе «Вспомнил» назначим повтор через неделю. Если повторяете досрочно, дата останется прежней.':'Если вспомнили сами, предложим повтор через день, затем через неделю.'}</p>
            <div class="actions">${btn('forgot','Повторить') }${btn('remember',icon('tick')+' Вспомнил','primary')}</div>`;
          panel.hidden=false;
          const h=panel.querySelector('h2');h.focus({preventScroll:true});h.scrollIntoView({block:'start'});
          const rate=known=>{
            if(!panel.isConnected)return;
            entry.row=recall.grade(entry,known);
            if(!known)again.push(entry);
            index++;render();
          };
          $('[data-do=forgot]').onclick=()=>rate(false);
          $('[data-do=remember]').onclick=()=>rate(true);
        };
      }
      render();
    }
    function practicalNote(){
      return ['aid','ot-ppe'].includes(id)?'<p class="notice">Для первой помощи и СИЗ практические навыки отрабатывают очно. Онлайн-задания помогают подготовиться к занятию. <a href="https://www.consultant.ru/document/cons_doc_LAW_405174/3c3ed0b17d06634ab1ffb9e6a30a72127ecee0b2/" target="_blank" rel="noopener noreferrer">Правила № 2464, п. 66 ↗</a></p>':'';
    }
    function groupsView(){
      return `<nav class="route-cards" aria-label="Подборки уроков">${groups.map(([name,ids],j)=>{
        const tally=ids.filter(done).length;
        return `<a href="#unit-${j+1}">${badge(items[ids[0]]?.icon||mainIcon)}<span>${num(j+1)} &nbsp; / &nbsp; ${tally===ids.length?'Изучено ✓':tally+' из '+ids.length}</span>
          <b>${esc(name)}</b>${icon('next')}<progress value="${tally}" max="${ids.length}" aria-label="Изучено в разделе «${esc(name)}»"></progress></a>`;
      }).join('')}</nav>`;
    }
  // Три учебных среза по сюжету. Схемы условны, подписи дублирует текст.
    function sketch(n){
    const steps=stops.map(([name],i)=>`<g class="${n===i?'hot':'cold'}" transform="translate(${60+i*112} 143)">
      <circle r="10"/><text y="4">${i+1}</text><text class="caption" y="28">${esc(name)}</text></g>`).join('');
    const plans={
      alarm:`<path d="M25 22H78V50M49 89h22m-12-9v9m-19 0h38M48 54h23v18H48zm5 6h13m-13 6h13"/>
        <circle cx="170" cy="63" r="36"/><circle cx="170" cy="63" r="29"/><path d="M170 63h-7v30m43-44q8 11 0 25m-70-25q-8 11 0 25"/>
        <path d="M262 102V35h44v67m-38-37h25m-12-11 12 11-12 11M52 32v5m13-5v5"/>
        ${mark([[58,62],[170,63],[283,64]][n])}`,
      stairs:`<path d="M27 92h66V33H40v59m10-26h9M132 100h20V84h20V68h20V52h21M135 82l62-51M132 113l79-63"/>
        <rect x="260" y="21" width="46" height="89" rx="8"/><path d="M275 29h15m-11 73h8M266 37h34v56h-34z"/>
        ${mark([[61,64],[173,65],[283,64]][n])}`,
      radio:`<path d="M30 71h22l22 16V35L52 50H30zm55-22q10 10 0 23m9-32q16 17 0 41"/>
        <rect x="128" y="44" width="86" height="55" rx="6"/><path d="M137 44l55-26m-55 38h38m-38 10h38m-38 10h38m-38 10h38m50-22h20"/>
        <circle cx="194" cy="67" r="10"/><path d="M260 34h54v62h-54zm9 10h29m-29 9h20m-16 20 9 8 18-21"/>
        ${mark([[61,62],[173,67],[285,65]][n])}`,
      shelter:`<path d="M24 28h68v67H24zm34 0v67M24 61h68m4 0h25m-10-10 10 10-10 10"/>
        <rect x="145" y="28" width="44" height="74" rx="6"/><path d="M142 108h50m-41-70h32v50h-32zM245 98l15-22 20 5 10-12 25 29zm19-38 15-26 15 26zm15-16v6m0 5v1"/>
        ${mark([[62,62],[167,66],[277,85]][n])}`,
      kit:`<path d="M28 34h58L57 89zm29 13v20m0 5v1M95 65h24m-10-8 10 8-10 8M218 65h15"/>
        <circle cx="153" cy="44" r="14"/><circle cx="193" cy="44" r="14"/><path d="M132 95V80q21-29 42 0v15m0-16q19-28 39 1v15"/>
        <rect x="246" y="43" width="74" height="52" rx="9"/><path d="M272 43V31h24v12m-13 13v26m-13-13h26"/>
        ${mark([[57,60],[175,65],[284,69]][n])}`,
      linen:`<rect x="25" y="34" width="68" height="18" rx="7"/><rect x="25" y="55" width="68" height="18" rx="7"/><rect x="25" y="76" width="68" height="18" rx="7"/>
        <path d="M123 29h10l10 53h58l11-40h-76m10 51h49m-38-38h34m-34 11h34"/>
        <circle cx="153" cy="101" r="5"/><circle cx="191" cy="101" r="5"/>
        <path d="M246 33h14l40 56h17m-11-8 11 8-11 8M246 89h14l40-56h17m-11-8 11 8-11 8"/>
        ${mark([[61,64],[173,65],[280,61]][n])}`,
      mentor:`<path d="M34 28h53v70H34zm8 12h34M42 54h27M42 70l8 7 12-15"/>
        <path d="M125 32h88v49h-88zm45 49v24m-26 0h52m-45-49 14 12 25-26m-10 0h10v10"/>
        <circle cx="271" cy="45" r="14"/><path d="M244 96V78q28-29 54 0v18m-14-26 10 8 20-23"/>
        ${mark([[61,64],[171,56],[279,69]][n])}`,
      dialogue:`<path d="M25 31h75v46H64L44 92V77H25zm10 12h53M35 55h32m-32 10h42"/>
        <path d="M130 42h74v48h-13v15l-18-15h-43zm29 16c0-15 24-14 21 1-1 6-10 7-10 14m0 6v1"/>
        <path d="M263 29h51v70h-51zm-23 35h53m-12-12 12 12-12 12"/>
        ${mark([[61,58],[169,66],[285,65]][n])}`,
      entry:`<path stroke-width="14" opacity=".27" d="M37 99h70l18-23h75l30-30h78"/>
        <path class="dash" d="M37 99h70l18-23h75l30-30h78"/>
        <g transform="translate(27 43)"><path d="M0 49V10h66v39m-50 0V22h34v27m-33-14h17M4 3h57M34 22v31"/></g>
        <path d="M128 25h75v87h-75zM138 31v76m54-76v76" opacity=".6"/>
        <path stroke-width="5" d="M145 64v24m10-24v24m10-24v24m10-24v24m10-24v24"/>
        <path d="M254 34h36v34h-36zm4 4 9 9m-9 16 9-9m18-16-9 9m9 16-9-9m-14-14v6h-5m25-6v6h5"/>
        ${mark([[60,92],[165,76],[271,51]][n])}`,
      office:`<path stroke-width="17" opacity=".2" d="M28 66h276"/>
        <path d="M29 66h275" class="dash"/>
        <path d="M65 26v77l53 0V25h139v80" class="dash"/>
        <path d="M36 84h48v22H36zm7 4h14v14H43zM87 35l-5 5m5-5v7m0-7h-7"/>
        <path stroke-width="5" d="M135 41h93m-93 55h93m-87-51v10m81-10v10"/>
        <path d="M241 24h30v24h-30zm6 10 5 5 11-11M262 92l-6 10-6-10"/>
        ${mark([[65,66],[178,42],[256,35]][n])}`,
      workshop:`<path d="M38 27h264v84H38zM38 34h264M38 103h106m52 0h106M44 34v69m252-69v69" stroke-dasharray="4 3"/>
        <path d="M180 95h-47v-9h47zm-26-10 34-28-42-9m-6 5-15 17m3 4-9 2-3-7" stroke-width="7"/>
        <circle cx="188" cy="57" r="8"/><circle cx="144" cy="48" r="7"/>
        <path d="M144 102v14m52-14v14m-52-6 39-16m60-34h18v19h-18zm3 0q1-19 12 0"/>
        ${mark([[45,68],[168,105],[252,66]][n])}`,
      locker:`<path d="M32 84h68v8H32zm6-2q3-52 55-4l1 6M62 64V51h10v20M39 96h57"/>
        <path d="M134 70q32-20 70 0l-5 23q-15 8-29-8-12 15-31 7Zm0 0-5-13m75 13 8-13m-67 19 9-4m28 4 9-4"/>
        <path stroke-width="5" d="M151 64q14-58 45 4M151 62v20m44-20v20"/>
        <path d="M252 101l-15-27q0-9 10 0l6 8V48q3-6 7 0v18-24q4-6 8 0v24-20q4-7 8 0v22-16q5-6 8 1v34l-8 14zM257 88l17-14m-6 13 8-7"/>
        ${mark([[68,73],[154,73],[268,80]][n])}`
    };
    function mark([x,y]){return `<circle class="target" cx="${x}" cy="${y}" r="22"/><circle class="hotspot" cx="${x}" cy="${y}" r="4"/>`;}
    const generic=stops.map((_,i)=>`<g transform="translate(${40+112*i} 47) scale(1.7)" opacity="${i===n?1:.6}"><path d="${glyphs[[mainIcon,'eye','shield'][i]]}"/></g>`).join('')+mark([60+n*112,68]);
    return `<svg viewBox="0 0 344 184" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${plans[current.scene]||generic}</g><path stroke="currentColor" opacity=".5" d="M60 143H284"/>${steps}</svg>`;
  }
    const scenePicks=[];
    const hasVolume=['entry','office','workshop','locker'].includes(current.scene)&&typeof dialog.showModal==='function';
    const volumeKey=long=>hasVolume?btn('volume',icon('cube')+(long?' 3D-макет':' 3D'),'volume-key','aria-label="Открыть 3D-макет" title="Открыть 3D-макет" aria-haspopup="dialog"'):'';
    const incidentTitle={
      entry:'Короткий путь у шлагбаума',office:'Слепая зона у упаковки',
      workshop:'Калитка закрыта. Можно запускать?',locker:'Щель под чашкой наушников'
    }[current.scene];
    const patrolKey='patrol:1';
    function patrolLink(){
      const row=get(patrolKey);
      const n=Array.isArray(row?.answers)?Math.min(5,row.answers.filter(a=>Array.isArray(a)&&a.at(-1)===0).length):0;
      const series=Array.isArray(row?.order)&&row.order.length>0&&row.order.length<=5?row.order.length:5;
      const label=row?.phase==='summary'?'К разбору':row?.phase?'Продолжить':'На осмотр';
      return `<a class="pt-link" href="#patrol">
        <span class="ic-emblem">${icon('panorama')}</span>
        <span><small>${n?'Решено · '+n+' из '+series:'Найдите 3 объекта · Примите 5 решений'}</small><b>Виртуальная инспекция</b></span>
        <span class="ic-entry">${label} ${icon('next')}</span>
      </a>`;
    }
    function patrol(){
      show(`${overview()}<div id="patrol"><p class="notice" role="status">Готовим участок…</p></div>`,'Виртуальная инспекция');
      const lab=$('#patrol');
      import('./patrol.js?v=3').then(({start})=>{
        if(lab.isConnected&&location.hash==='#patrol'){
          const stops=catalog.slice(0,4).map(t=>({url:href(t)+'#patrol',id:t.scene,label:t.tag,
            done:read(t.id+':'+patrolKey)?.phase==='summary'}));
          cleanup=start({lab,id:current.scene,prefs,lite,get,save,mix,esc,icon,sources,lessons,stops,
            priority:priority(),key:patrolKey,storageKey:prefix+key(patrolKey)});
        }
      }).catch(()=>{
        if(lab.isConnected)lab.innerHTML='<p class="notice" role="alert">Инспекция не загрузилась. Проверьте соединение и обновите страницу.</p><a class="btn" href="#home">К курсу</a>';
      });
    }
    function incidentLink(){
      if(!incidentTitle)return '';
      const state=get('incident:1');
      const action=state?.step==='finish'?'К выводам':state?.step?'Продолжить':'Расследовать';
      return `<div class="pt-gates">${patrolLink()}<a class="incident-link" href="#incident">
        <span class="ic-emblem">${icon('find')}</span>
        <span><small>Расследование · Показ события и 3 факта</small><b>${esc(incidentTitle)}</b></span>
        <span class="ic-entry">${action} ${icon('next')}</span>
      </a></div>`;
    }
    function investigate(){
      show(`${overview()}<div id="incident-lab"><p class="notice" role="status">Открываем материалы расследования…</p></div>`,'Расследование');
      const lab=$('#incident-lab');
      import('./incident.js?v=4').then(({start})=>{
        if(lab.isConnected&&['#incident','#replay'].includes(location.hash)){
          cleanup=start({lab,id:current.scene,prefs,lite,get,save,mix,esc,icon,sources,lessons});
        }
      }).catch(()=>{
        if(!lab.isConnected)return;
        lab.innerHTML=`<p class="notice" role="alert">Материалы не загрузились. Проверьте соединение и обновите страницу.</p>${anchor('#topics','К урокам','btn')}`;
      });
    }
    function home(step){
      const last=get('last'),pending=lessons.map((_,i)=>i).filter(i=>!done(i));
      const next=pending.includes(last)?last:pending[0];
      const saved=test(),review=priority(),history=get('history');
      const c=readCount(),starred=lessons.filter((_,i)=>star(i)).length;
      const badges=[c===count?'Все темы изучены':c?'Первый урок пройден':'',get('quick')===true?'Разминка пройдена':'',results()?.passed?'Тест зачтён':''].filter(Boolean);
      show(`${courseNav()}
        <section class="hero">
          ${picture(current)}<canvas class="weather" aria-hidden="true"></canvas>
          <div class="copy"><div class="eyebrow">${icon(mainIcon)}${esc(current.tag)}<span>·</span> ${count} ${forms(count,'урок','урока','уроков')}</div>
          <h1>${esc(current.title)}</h1><p>${esc(current.description)}</p>
          <div class="actions">${arrow(next==null?'#topics':lessonUrl(next),next==null?'Повторить темы':c||range(last,count)?'Продолжить':'Начать с нуля')}
          ${anchor(saved?'#run':'#test',saved?(score(saved)?'Итоги':'К тесту · '+saved.answers.length+'/'+size):'Тест · '+size,'btn glass')}</div></div>
          <div class="display">${btn('inspect',icon('wide')+current.action,'glass inspect','aria-expanded="false" aria-controls="hint"')}${volumeKey(false)}${cinema()}${still()}</div>
        </section>
        <section id="hint" hidden aria-labelledby="scene-name">
          <div class="panorama" tabindex="0" role="group" aria-label="Сюжет. Листайте влево и вправо или используйте стрелки">${picture(current)}<div class="scheme"></div></div>
          <div class="story"><div class="line"><h2 id="scene-name">${esc(sceneTitle)}</h2>${btn('collapse','×','','aria-label="Свернуть сюжет"')}</div>
          <p>${esc(current.tip)}</p><div class="chips">${stops.map(([name],k)=>btn('stage',name,'','data-step="'+k+'"')).join('')}</div>
          <div id="framing" role="status"></div><div class="actions">${btn('advance','Дальше'+icon('next'),'primary')}${btn('expand',icon('wide')+' Развернуть')}${volumeKey(true)}</div></div>
        </section>
        <div class="trailbar"><b>Изучено ${c} из ${count}</b><progress value="${c}" max="${count}" aria-label="Изученные уроки"></progress>
        ${anchor('#topics','Все уроки','plain','list')}${anchor('#saved','Закладки · '+starred,'plain','bookmark')}</div>
        ${incidentLink()}${missing}<div class="line pathhead"><h2>Ваш маршрут</h2>${anchor('#five',icon('bolt')+'Разминка · 5','btn')}</div>${groupsView()}
        ${recallLink()}
        ${illustrated>=0?`<a class="example-link" href="#lesson-${illustrated+1}-example">${badge(items[illustrated].icon)}<span><small>ПРАКТИКУМ · СРАВНИТЕ УСЛОВИЯ</small><b>${esc(items[illustrated].title)}</b></span>${icon('next')}</a>`:''}
        ${practicalNote()}<section class="road"><div><h2>${review.length?'Требуют внимания':next==null?'Курс изучен':'Следующий шаг'}</h2><p>${review.length?'Вернитесь к темам с ошибками последней попытки. Затем решите новые ситуации.':next==null?'Все уроки отмечены. Проверьте себя в тренировочном тесте.':esc(lessons[next].lead)}</p>
          <div class="chips">${review.length?review.map(linkLesson).join('')+anchor('#five-errors','Повторить · 5 вопросов','btn primary'):next==null?arrow('#test','Проверить себя'):linkLesson(next)}</div></div>
          <div class="side"><h3>${bank.length} ${forms(bank.length,'задание','задания','заданий')}</h3><p>В тесте ${size} вопросов. Для зачёта можно допустить до ${limit} ошибок.</p>
          ${anchor('#guide','Задания с разбором','plain','next')}</div></section>
        ${badges.length?`<div class="wins">${badges.map(b=>tag(b)).join('')}${icon('medal')}</div>`:''}
        ${Array.isArray(history)&&history.length?`<details class="faq"><summary>Недавние уроки</summary><div class="chips">${history.slice(0,5).filter(i=>range(i,count)).map(linkLesson).join('')}</div></details>`:''}
        <div class="line"><h2>Темы курса</h2>${anchor('#topics','Поиск','btn','find')}</div>${rows(lessons.map((_,i)=>i))}
        <details class="faq"><summary>Источники и рамки курса</summary><p>Версия учебного материала ${esc(pack.version)}. Примеры объясняют решения на вымышленном объекте. Местные процедуры уточняйте у работодателя. Варианты заданий и порог зачёта установлены для тренировки на портале.</p>
        ${Object.values(sources).map(([label,url])=>/^https:\/\//.test(url)?`<p><a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(label)} ↗</a></p>`:'').join('')}</details>${archive(current)}`,current.title);
      const area=$('#hint'),scene=$('.panorama'),toggle=$('[data-do=inspect]');
      let phase=0,origin,drawModel;
      if(illustrated>=0)toggle.addEventListener('click',async()=>{
        if(!area.hidden||drawModel)return;
        await prepareInspection();
        if(!inspection||!area.isConnected||area.hidden||drawModel)return;
        const related=(i,k)=>anchor(lessonUrl(i)+'-spot-'+(k+1),'Урок · '+esc(lessons[i].title),'plain','next')+'<div class="refs">'+source(lessons[i])+'</div>';
        drawModel=globalThis.academyExhibit?.({area,id:current.scene,stops,mix,lite,btn,esc,advance:frame,related,picks:scenePicks});
      });
      function frame(n){
        phase=(n+stops.length)%stops.length;
        const [,question,solution]=stops[phase];
        area.dataset.frame=phase;$('.scheme').innerHTML=sketch(phase);
        if(drawModel)drawModel(phase);
        else $('#framing').innerHTML=`<b>${esc(question)}</b>`+(illustrated>=0
          ?`<details class="faq"><summary>Показать разбор</summary><p>${esc(solution)}</p></details>`
          :`<p>${esc(solution)}</p>`);
        area.querySelectorAll('[data-step]').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===phase)));
        $('[data-do=advance]').innerHTML=(phase===stops.length-1?'Сначала':'Дальше')+icon('next');
      }
      frame(step??0);
      area.onclick=e=>{
        const cmd=e.target.closest('button')?.dataset;
        if(cmd?.do==='stage')frame(+cmd.step);
        if(cmd?.do==='advance')frame(phase+1);
        if(cmd?.do==='collapse'){toggle.click();toggle.focus();}
        if(cmd?.do==='expand'){
          const wide=area.classList.toggle('expanded');
          $('[data-do=expand]').innerHTML=icon('wide')+(wide?' Уменьшить':' Развернуть');
          area.scrollIntoView({block:'start'});
        }
      };
      scene.onkeydown=e=>{
        if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();frame(phase+(e.key==='ArrowRight'?1:-1));}
      };
      scene.onpointerdown=e=>{if(!e.target.closest('button')&&e.isPrimary&&e.button===0){scene.setPointerCapture(e.pointerId);origin=e.clientX;}};
      if(hasVolume){
        let busy=false;
        async function launch(e){
          const source=e.currentTarget;
          if(busy||$('dialog[open]'))return;
          busy=true;source.setAttribute('aria-busy','true');
          try{
            const {display}=await import('./volume.js?v=19');
            if(!source.isConnected||$('dialog[open]'))return;
            cleanup=display({root,id:current.scene,title:sceneTitle,source,lite,prefs,settings,mount,esc,icon,btn,
              exercise(n){
                frame(n);
                if(area.hidden)toggle.click();
                scene.focus({preventScroll:true});area.scrollIntoView({block:'start'});
              }
            });
          }catch{
            mode.textContent='Не удалось загрузить 3D. Доступны схема и задания.';
            if(area.hidden&&source.isConnected)toggle.click();
          }finally{busy=false;source.removeAttribute('aria-busy');}
        }
        root.querySelectorAll('[data-do=volume]').forEach(key=>key.onclick=launch);
        if(location.hash==='#3d'||(current.scene==='entry'&&location.hash==='#shift')||(current.scene==='office'&&location.hash==='#portrait'))$('.display .volume-key').click();
      }
      if(step!=null&&illustrated>=0)toggle.click();
      scene.onpointercancel=scene.onlostpointercapture=()=>{origin=null;};
      scene.onpointerup=e=>{
        if(origin!=null&&Math.abs(e.clientX-origin)>36)frame(phase+(e.clientX<origin?1:-1));origin=null;
      };
    }
    function rows(ids){
      return `<div class="rows">${ids.map(i=>`<a href="${lessonUrl(i)}" data-topic="${i}"><span class="ordinal">${num(i+1)}</span>
        <span>${esc(lessons[i].title)}<small>${done(i)?'Изучено · ':''}${star(i)?'В закладках · ':''}Заданий · ${lessons[i].questions.length}</small></span>${icon('next')}</a>`).join('')}</div>`;
    }
    let query='',filter='all',lastLink,fromUnit,focusFind=false;
    function topics(saved,unit){
      const active=groups[unit];
      if(saved)filter='saved';
      else if(!active&&filter==='saved')filter='all';
      show(`${overview()}<section class="sheet library">${heading(active?active[0]:saved?'Закладки':'Уроки',current.tag,'book')}
        <label class="find">${icon('find')}<input type="search" autocomplete="off" spellcheck="false" maxlength="96" placeholder="Тема, номер или ситуация" aria-label="Найти урок"></label>
        <div class="chips">${['Все','Не изучены','Закладки','С ошибками'].map((name,i)=>btn('filter',name,'','data-key="'+['all','todo','saved','wrong'][i]+'"')).join('')}</div>
        ${active?`<div class="actions">${anchor('#topics','Все темы','plain','back')}${anchor('#five-'+(unit+1),'5 вопросов по разделу','btn primary')}</div>`:''}
        <p id="matches" role="status"></p><div id="list"></div></section>`,'Уроки');
      const field=$('.find input');
      field.value=query;
      function update(){
        const mistakes=filter==='wrong'?priority():[];
        const ids=search(query).filter(i=>!active||active[1].includes(i)).filter(i=>filter==='saved'?star(i):filter==='todo'?!done(i):filter==='wrong'?mistakes.includes(i):true);
        root.querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===filter)));
        $('.library h1').textContent=active?active[0]:filter==='saved'?'Закладки':'Уроки';
        $('#matches').textContent='Найдено '+ids.length+' из '+(active?active[1].length:count);
        $('#list').innerHTML=ids.length?(active||query?rows(ids):groups.map(([name,set])=>{const part=ids.filter(i=>set.includes(i));return part.length?'<h2>'+esc(name)+'</h2>'+rows(part):'';}).join('')):`<p>${query?'Попробуйте другое слово или номер урока.':filter==='saved'?'В уроке нажмите «В закладки», чтобы вернуться к нему здесь.':filter==='wrong'?active?'В этом разделе нет отмеченных ошибок.':'В последней завершённой тренировке нет ошибок или тест ещё не пройден.':active?'Все уроки раздела уже изучены.':'Все уроки уже изучены.'}</p>${btn('reset','Показать все уроки')}`;
      }
      field.oninput=()=>{query=field.value;update();};
      root.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{
        filter=b.dataset.key;
        if(!active)history.replaceState(null,'',filter==='saved'?'#saved':'#topics');
        update();
      });
      $('#list').onclick=e=>{
        if(e.target.closest('[data-do=reset]')){query=field.value='';filter='all';if(active){location.hash='#topics';return;}history.replaceState(null,'','#topics');update();field.focus();}
        const a=e.target.closest('[data-topic]');if(a){lastLink=a.dataset.topic;fromUnit=active?unit:null;}
      };
      update();
      if(lastLink!=null)root.querySelector('[data-topic="'+lastLink+'"]')?.focus();
      if(focusFind){field.focus();focusFind=false;}
      field.onkeydown=e=>{
        if(e.key==='Enter')$('#list [data-topic]')?.click();
        if(e.key==='ArrowDown'){e.preventDefault();$('#list [data-topic]')?.focus();}
      };
      lastLink=null;
    }
    function options(n,order,name){
      const {q}=bank[n];
      return order.map((v,j)=>`<label class="answer"><input type="radio" autocomplete="off" name="${name}" value="${v}" required><span>${'АБВ'[j]}</span><b>${esc(q[v+1])}</b></label>`).join('');
    }
    function explain(n,pick){
      const {q,i}=bank[n],l=lessons[i];
      return `<div class="explain"><h3>${pick==null?'Разбор решения':pick?'Разберём выбор':'Верно'}</h3>
      ${[0,1,2].map(v=>`<div class="reason ${v?(v===pick?'chosen-trap':''):'right'}"><b>${v===0?'Верно':v===pick?'Ваш выбор · ошибка':'Неверно'} · ${esc(q[v+1])}</b><p>${esc(q[v+4])}</p></div>`).join('')}
      <div class="refs">${source(l,q)}</div></div>`;
    }
    function task(n,pos,length){
      return `<section class="task" id="task" tabindex="-1" aria-label="Практика по теме">${tag('Практика · '+(pos+1)+' из '+length)}
        <fieldset><legend>${esc(bank[n].q[0])}</legend>${options(n,mix([0,1,2]),'case')}</fieldset>
        <div role="status" id="feedback"></div><div class="actions" id="drill" hidden></div></section>`;
    }
    function detail(item,k){
      const shape=item.figure;
      if(!shape)return '';
      let art='',legend='';
      if(shape==='matrix'){
        const rows=[['Редко','Часто'],['Лёгкий вред','Тяжёлый вред']];
        // Один квадрат не имеет примера. Его запрещено интерпретировать как отсутствие риска.
        return `<div class="matrix" aria-label="Учебная матрица риска" role="group">
          <span>Вероятность ↓</span><b>${rows[1][0]}</b><b>${rows[1][1]}</b>
          <b>${rows[0][0]}</b><button data-cell="0">Накладка</button><button data-cell="1">Груз</button>
          <b>${rows[0][1]}</b><span>Нет примера</span><button data-cell="2">Угроза наезда</button>
          </div>`.replace('data-cell="'+k+'"','data-cell="'+k+'" class="chosen"');
      }
      if(shape==='calendar'){
        const day=[60,61,10][k];
        legend=['Ровно 60 дней. Порог не превышен.','61-й день. Перерыв превысил 60 дней.','Перерыв 10 дней. Изменилось само задание.'][k];
        art=`<path d="M22 30h300M22 54h300" opacity=".3"/>
          ${Array.from({length:61},(_,i)=>`<path d="M${22+5*i} 32v20" stroke-width="3" stroke="${i<day?'var(--light)':'#ffffff38'}"/>`).join('')}
          <path d="M317 17V64" stroke-dasharray="3 4"/>
          <text x="23" y="77">Начало</text><text x="318" y="77" text-anchor="end">60 дней</text>
          <circle cx="${17+day*5}" cy="24" r="5" fill="var(--light)"/>`;
      }
      if(shape==='guard'){
        legend=['Калитка не закрыта. Пуск исключён.','Ограждение сместилось. Остановка по инструкции.','Заготовка внутри. Доступ пока не разрешён.'][k];
        art=`<path d="M125 15h188v67H125zM155 15v67m45 0V15m45 0v67m42 0V15M125 30h188m-188 31h188" opacity=".45"/>
          <path d="M245 68v-8l-24-24 34-10 12 13" stroke-width="6"/><path d="M267 39v9m-6 2 6-4 6 4"/>
          <path d="M122 16v66H72V16h50m-4 11H79m0 43h39" transform="rotate(${[-12,-27,0][k]} 72 82)" stroke="var(--light)" stroke-width="3"/>
          <path d="M15 49H47m-10-9 10 9-10 9M57 33v32" stroke-width="4" stroke="var(--light)"/>
          ${k===2?'<path d="M260 56h17v18h-17z" fill="var(--light)"/>':''}`;
      }
      if(shape==='fit'){
        legend=['Зазор у уплотнения. Защита слуха под вопросом.','Нет зазора. Проверьте и остальные условия.','Индекс модели отличается. Проверьте документы.'][k];
        art=`<path d="M158 9v82" stroke-width="3"/>
         <path d="M${k===0?178:162} 19h36a28 28 0 0 1 0 56h-${k===0?36:52}z" fill="#ffffff15"/>
         <path d="M${k===0?178:162} 22v51" stroke-width="8" stroke="var(--light)"/>
         <path d="M72 44h75q20 0 20 12v${k===0?26:0}" stroke-width="${k===0?6:2}"/>
         <path d="M252 44h57m-279 9h98" opacity=".4"/>
         <text x="245" y="37">Чашка</text><text x="20" y="37">Дужка</text>
         ${k===2?'<text x="196" y="53">?</text>':''}`;
      }
      return `<figure class="technical"><svg viewBox="0 0 344 96" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${art}</g></svg><figcaption>${esc(legend)}</figcaption></figure>`;
    }
    function experiment(l,item,i){
      if(!item)return missing;
      return `<section id="decision" class="decision">
        <div class="overline">Практикум &nbsp; / &nbsp; Измените условия</div><h2>${esc(item.title)}</h2>
        <p>${esc(item.base)}</p>
        <div class="chips" role="group" aria-label="Выберите условие">${item.choices.map(([label],k)=>btn('vary',esc(label),'','data-k="'+k+'"')).join('')}</div>
        <div id="outcome" aria-live="polite"></div></section>
        <section id="checklist"><h2>Проверка перед действием</h2>${item.check.map(t=>`<label class="verify"><input type="checkbox">${esc(t)}</label>`).join('')}
        <p class="muted" role="status" id="checks">Отметьте то, что можете объяснить без подсказки.</p>
        ${recall?anchor('#cards-'+(i+1),icon('stack')+' Вспомнить без подсказки','btn self-check','next'):''}</section>`;
    }
    // У каждого урока свой короткий разбор и ракурс. На чтении нужен только один снимок.
    function observation(data,i){
      if(!data)return '';
      const [,,label,question,correct,trap]=data;
      return `<section class="observation" id="observe" aria-labelledby="observe-label">
       <div class="observation-photo">
        <img loading="lazy" decoding="async" data-base="assets/academy/art/look-${id}-${i+1}" width="640" height="425" alt="${esc(label)}. Учебный макет">
        ${hasVolume?btn('study-view',icon('cube')+' Открыть в 3D','','aria-haspopup="dialog"'):''}
       </div>
       <div class="observation-side"><span class="look-tag">Осмотр · ${num(i+1)}</span>
       <h2 id="observe-label">${esc(label)}</h2>
       <p>${esc(question)}</p>
       <div class="observe-options">${mix([0,1]).map(n=>btn('observe',esc(n?trap:correct),'','aria-pressed="false" data-observe="'+n+'"')).join('')}</div>
       </div>
       <div class="observation-result" role="status" hidden></div></section>`;
    }
    function lesson(i,origin){
      const direct=origin==='example';
      if(direct)origin=null;
      const l=lessons[i],n=bank.findIndex(item=>item.i===i);
      const windowStart=Math.max(0,Math.min(i-2,count-5));
      const cases=[n,...mix(l.questions.slice(1).map((_,k)=>n+k+1))];
      let pos=0;
      if(!origin){save('last',i);save('place','read');write('recent',id);}
      const fromList=lastLink!=null;
      const history=get('history');
      if(!origin)save('history',[i,...(Array.isArray(history)?history:[]).filter(n=>n!==i&&range(n,count)).slice(0,4)]);
      const item=items[i];
      const back=origin==='patrol'&&incidentTitle?anchor('#patrol','К инспекции','plain','back'):origin==='incident'&&incidentTitle?anchor('#incident','К расследованию','plain','back'):origin?.startsWith('spot-')?anchor('#'+origin,'К осмотру','plain','back'):origin==='review'?anchor('#review','К разбору','plain','back'):origin==='guide'?anchor('#guide','К заданиям','plain','back'):fromList&&groups[fromUnit]?anchor('#unit-'+(fromUnit+1),'К разделу','plain','back'):fromList?anchor(filter==='saved'?'#saved':'#topics',filter==='saved'?'К закладкам':query||filter!=='all'?'К выборке':'Все уроки','plain','back'):anchor('#topics','Все уроки','plain','back');
      const points=l.steps.map((text,k)=>{
        const [title,ref,clause]=l.stepInfo?.[k]||[];
        const src=sources[ref];
        const shortName=src?.[0].match(/№\s*\d+(?:-ФЗ|[а-я])?/i)?.[0]||(src?.[0].startsWith('ТК РФ')?'ТК РФ':src?.[0].split('.')[0]);
        const link=src&&/^https:\/\//.test(src[1])?`<a class="step-source" target="_blank" rel="noopener noreferrer" href="${esc(src[1])}" title="${esc(src[0])}">${esc(clause?shortName+' · '+clause:src[0])} ↗</a>`:'';
        return `<li><b>${num(k+1)}</b><span>${title?'<strong class="step-title">'+esc(title)+'</strong>':''}${esc(text)}${link?'<span class="step-foot">'+link+'</span>':''}</span></li>`;
      }).join('');
      const next=i+1<count?lessonUrl(i+1):'#test';
      const observationData=has?globalThis.studyCases.observations?.[i]:null;
      const sections=[['essence','Главное'],...(observationData?[['observe','Осмотр']]:[]),['points','Как действовать'],['case','Ситуация'],...(item?[['decision','Практикум'],['checklist','Проверка']]:[]),['task','Вопросы']];
      const map=`<nav id="chapter-links" class="map" aria-label="В этом уроке">${sections.map(([key,name],j)=>`<a href="#${key}"><span>${num(j+1)}</span>${name}</a>`).join('')}</nav>`;
      show(`<nav class="crumb">${back}${anchor('#home','К курсу','plain')}${btn('star',icon('bookmark')+(star(i)?'В закладках':'В закладки'),'','aria-pressed="'+star(i)+'"')}</nav>
        <article class="lesson reading">
          ${heading(l.title,'Урок '+(i+1)+' из '+count+' · '+current.tag,item?.icon)}
          <div role="navigation" class="rungs" id="lesson-index" aria-label="Уроки курса">${lessons.map((row,k)=>`<a href="${lessonUrl(k)}" ${k<windowStart||k>=windowStart+5?'class="distant"':''} ${k===i?'aria-current="step"':''} aria-label="${num(k+1)}. ${esc(row.title)}${done(k)?', изучено':''}" title="${esc(row.title)}">${done(k)?icon('tick'):num(k+1)}</a>`).join('')}${count>5?btn('numbers','Все','more-lessons','aria-label="Все номера уроков" aria-controls="lesson-index" aria-expanded="false"'):''}</div>
          <div class="columns"><aside class="outline"><h2>В этом уроке</h2>${btn('contents',icon('list')+'В этом уроке <span>'+sections.length+' '+forms(sections.length,'раздел','раздела','разделов')+'</span>','drawer','aria-controls="chapter-links" aria-expanded="false"')}${map}<progress value="${readCount()}" max="${count}" aria-label="Изученные уроки"></progress>Изучено ${readCount()} из ${count}</aside>
          <div class="sheet copybook">
          <section id="essence" class="lead"><h2>${icon('book')}Главное</h2>${esc(l.lead)}<div class="refs">${source(l,l.stepInfo?{}:null)}</div>${item?anchor("#decision",icon("route")+"Практикум · "+esc(item.title),"plain jump","next"):""}</section>
          ${observation(observationData,i)}
          <h2 id="points">Как действовать</h2><ol class="steps">${points}</ol>
          <section class="situation" id="case"><h2>Рабочая ситуация</h2><p>${esc(l.example)}</p></section>
          <aside class="caution"><b>${icon('alert')} Что важно не упустить</b><p>${esc(l.stop)}</p></aside>
          ${experiment(l,item,i)}
          ${task(n,pos,cases.length)}
          <details class="faq"><summary>Задания по теме · ${l.questions.length}</summary>${l.questions.map((q,k)=>questionCard(n+k)).join('')}</details>
          <div class="actions">${btn('done',done(i)?'Изучено ✓ · дальше':'Отметить изученным','primary')}${anchor(next,i+1<count?'Следующий урок':'К тесту','btn','next')}</div>
          ${origin?back:''}</div></div>
        </article>`,l.title);
      if(item){
        function vary(k){
          const [,change,action,why,point,ref]=item.choices[k];
          root.querySelectorAll('[data-k]').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===k)));
          $('#outcome').innerHTML=`${detail(item,k)}<div class="branch">
            ${[['Что изменилось',change,item.icon],['Решение',action,'shield'],['Почему',why,'eye']].map(([label,txt,sym])=>`<div>${badge(sym)}<div><b>${label}</b><p>${esc(txt)}</p></div></div>`).join('')}</div>
            <div class="refs">${source(l,{7:point,8:ref})}</div>`;
          root.querySelectorAll("[data-cell]").forEach((el,n)=>{el.setAttribute("aria-label",el.textContent+" · "+item.choices[n][0]);el.setAttribute("aria-pressed",String(n===k));});
        }
        vary(0);
        $('#outcome').onclick=e=>{
          const cell=e.target.closest('button[data-cell]');if(!cell)return;
          const k=Number(cell.dataset.cell);
          vary(k);$('#outcome .chosen').focus({preventScroll:true});
        };
        root.querySelectorAll('[data-k]').forEach((el,k)=>el.onclick=()=>vary(k));
        $('#checklist').onchange=()=>{
          const c=root.querySelectorAll('.verify :checked').length;
          $('#checks').textContent=c===item.check.length?'Готово. Теперь проверьте себя на примере.':'Отмечено '+c+' из '+item.check.length;
        };
      }
      const drawer=$('[data-do=contents]');
      const numbers=$('[data-do=numbers]');
      if(numbers)numbers.onclick=()=>{
        const open=$('.rungs').classList.toggle('all-numbers');
        numbers.setAttribute('aria-expanded',String(open));
        numbers.textContent=open?'Скрыть':'Все';
        numbers.setAttribute('aria-label',open?'Скрыть дальние номера уроков':'Все номера уроков');
      };
      drawer.onclick=()=>drawer.setAttribute('aria-expanded',String(drawer.getAttribute('aria-expanded')!=='true'));
      const nodes=sections.map(([key])=>$('#'+key));
      let request;
      const highlight=()=>{
        request=0;
        const active=nodes.filter(n=>n.getBoundingClientRect().top<=Math.min(230,innerHeight*.44)).pop()||nodes[0];
        root.querySelectorAll('.map a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+active.id?'location':'false'));
      };
      const position=()=>{if(!request)request=requestAnimationFrame(highlight);};
      addEventListener('scroll',position,{passive:true});highlight();
      let closeInspection;
      cleanup=()=>{closeInspection?.();removeEventListener('scroll',position);cancelAnimationFrame(request);};
      if(observationData){
        updateStill();
        const [scene,view,caption,,,,explanation]=observationData;
        const buttons=root.querySelectorAll('[data-observe]'),panel=$('.observation-result');
        for(const b of buttons)b.onclick=()=>{
          const ok=b.dataset.observe==='0';
          buttons.forEach(k=>k.setAttribute('aria-pressed',String(k===b)));
          panel.hidden=false;panel.dataset.right=String(ok);
          panel.innerHTML=`<b>${ok?'Верно':'Присмотритесь ещё раз'}</b><p>${esc(explanation)}</p><div class="refs">${source(l)}</div>`;
        };
        const open=$('[data-do=study-view]');
        if(open)open.onclick=async()=>{
          if(open.hasAttribute('aria-busy')||$('dialog[open]'))return;
          open.setAttribute('aria-busy','true');
          try{
            const {display}=await import('./volume.js?v=19');
            if(!open.isConnected||$('dialog[open]'))return;
            const lessonView={target:view.slice(0,3),distance:view[3],azimuth:view[4],elevation:view[5]};
            closeInspection=display({root,id:scene,title:caption,source:open,lite,prefs,settings,mount,esc,icon,lessonView,
              exercise(){
                const focused=$('#observe [aria-pressed=true]')||buttons[0];
                focused.focus({preventScroll:true});$('#observe').scrollIntoView({block:'center'});
              }
            });
          }catch{
            if(open.isConnected)mode.textContent='Не удалось открыть 3D. На вопрос можно ответить в уроке.';
          }finally{open.removeAttribute('aria-busy');}
        };
      }
      $('[data-do=star]').onclick=e=>{
        const on=!star(i);save('star:'+i,on);e.currentTarget.innerHTML=icon('bookmark')+(on?'В закладках':'В закладки');
        e.currentTarget.setAttribute('aria-pressed',String(on));
      };
      $('[data-do=done]').onclick=()=>{save('read:'+i,true);location.hash=origin?'#'+origin:next;};
      if(direct&&item){$('#decision').tabIndex=-1;$('#decision').focus({preventScroll:true});$('#decision').scrollIntoView();}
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
          nodes[nodes.indexOf(area)]=$('#task');
          practice();$('#task').focus({preventScroll:true});$('#task').scrollIntoView();
        };
      }
      practice();
      root.querySelectorAll('.map a,.jump').forEach(a=>a.onclick=e=>{
        e.preventDefault();
        if(a.closest('.map')&&drawer.offsetWidth)drawer.setAttribute('aria-expanded','false');
        const node=$(a.hash);node.tabIndex=-1;node.focus({preventScroll:true});node.scrollIntoView();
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
    function five(unit){
      const ids=unit==='errors'?priority():groups[unit]?.[1]||[];
      const retry=unit==='errors'?mix(missed()):[];
      const first=retry.concat(mix(bank.flatMap((item,n)=>ids.includes(item.i)&&!retry.includes(n)?[n]:[])));
      const order=first.concat(mix(bank.flatMap((item,n)=>ids.includes(item.i)?[]:[n]))).slice(0,5);
      let i=0;
      const wrong=[];
      const render=()=>{
        if(i===5){
          save('quick',true);
          show(`${overview()}<section class="sheet">${heading('Верно '+(5-wrong.length)+' из 5','Разминка','bolt')}
            <p>${wrong.length?'Загляните в уроки по этим вопросам.':'Все пять решений верны. Попробуйте полный тест.'}</p>
            <div class="chips">${[...new Set(wrong)].map(linkLesson).join('')}</div>
            <div class="actions">${btn('retry','Ещё 5 вопросов','primary')}${anchor('#test','К тесту')}</div></section>`,'Разминка');
          $('[data-do=retry]').onclick=()=>five(unit);return;
        }
        const n=order[i];
        show(`${overview()}<section class="sheet quick"><h1>Разминка · ${i+1} из 5</h1>
          <p>Ответ покажем сразу. Результат основного теста сохранится.</p>
          ${unit==='errors'?retry.length?'<p>Сначала разберём задания, в которых вы ошиблись. Если их меньше пяти, добавим новые.</p>':'<p>Сохранённых ошибок нет. Подобраны вопросы из всего курса.</p>':''}${task(n,i,5)}</section>`,'Разминка');
        $('#task').onchange=e=>{
          const pick=Number(e.target.value);
          if(pick)wrong.push(bank[n].i);
          $('#task fieldset').disabled=true;
          $('#feedback').innerHTML=explain(n,pick);
          $('#feedback').tabIndex=-1;$('#feedback').focus();
          $('#drill').hidden=false;
          $('#drill').innerHTML=btn('forward',i===4?'Итоги':'Дальше','primary');
          $('[data-do=forward]').onclick=()=>{i++;render();};
        };
      };
      render();
    }
    function intro(){
      const r=test(),s=results();
      show(`${overview()}<section class="sheet">
        ${heading('Тренировка',current.tag,'plan')}
        <p>${esc(current.title)}</p>${practicalNote()}
        <div class="counts"><b>${size}<small>вопросов</small></b><b>${size-limit}<small>верных для зачёта</small></b><b>${limit}<small>ошибки допустимы</small></b></div>
        ${r?`<section class="notice"><b>${s?'Последний результат · '+s.points+' из '+size:'Отвечено · '+r.answers.length+' из '+size}</b>
          ${arrow('#run',s?'Результат и разбор':'Продолжить')}</section>`:''}
        ${oldAttempt()}<h2>Тренировка без анкеты</h2><p>Вопросы из всех уроков и варианты ответов перемешиваются. Время не ограничено. В конце вы увидите разбор. ${temporary?'При перезагрузке ответы пропадут.':'Если хранение разрешено, ответы сохранятся только в этом браузере.'}</p>
        ${btn('start',r?'Новая попытка':'Начать тест',r?'':'primary')}
        <div id="replace" class="notice" hidden><p>Новая попытка заменит предыдущие ответы и разбор. Закладки и изученные темы сохранятся.</p>
        <div class="actions">${btn('keep','Отмена')}${btn('replace','Начать заново','primary')}</div></div>
        <p class="muted">Условия учебные. Для официального обучения и проверки знаний действуют свои правила. Эта страница не регистрирует инструктаж.</p>
        ${anchor('#five','Разминка · 5 вопросов','btn')} ${anchor('#guide','Посмотреть все задания','plain','next')}</section>`,'Тренировка');
      $('[data-do=start]').onclick=()=>{
        if(!r)return update(null,create());
        $('#replace').hidden=false;$('[data-do=keep]').focus();
      };
      $('[data-do=keep]').onclick=()=>{$('#replace').hidden=true;$('[data-do=start]').focus();};
      $('[data-do=replace]').onclick=()=>update(r,create());
    }
    let cache=null;
    const draftKey=prefix+key('draft'+revision);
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
        save(attemptKey,next);save('place','quiz');draft(null);write('recent',id);
        if(location.hash==='#run')question();else location.hash='#run';
      };
      if(navigator.locks?.request)return navigator.locks.request(prefix+key(attemptKey),commit);
      commit();
    }
    function question(){
      const r=test();
      if(!r)return intro();
      const p=r.answers.length;
      if(p===size)return result(r);
      const n=r.order[p],item=bank[n];
      show(`<section class="sheet quiz"><div class="quiz-cap">${picture(current,true)}<div class="quiz-brand">${icon(mainIcon)}${esc(current.tag)}</div><div class="line"><b>Вопрос ${p+1} из ${size}</b>${anchor('#test','Пауза','btn','pause')}</div>
        <progress max="${size}" value="${p}" aria-label="Подтверждённые ответы"></progress></div>
        <h1 id="prompt">${esc(item.q[0])}</h1>
        <form autocomplete="off"><div role="radiogroup" aria-labelledby="prompt">${options(n,r.choices[p],'answer')}</div>
        <p id="choice" role="status">Выберите один вариант.</p>
        <div class="actions">${btn('flag',icon('bookmark')+'Отметить','','aria-pressed="false" title="Сохранить вопрос для разбора после теста"')}<button type="submit" class="primary" disabled>${p===size-1?'Завершить тест':'Ответить'}${icon('next')}</button></div></form></section>`,'Вопрос '+(p+1));
      const form=$('form'),flag=$('[data-do=flag]'),submit=$('[type=submit]'),memo=draft();
      let pinned=false;
      const stamp=r.start+'-'+p+'-'+n;
      function refresh(restored=false){
        const selected=form.querySelector('input:checked');
        submit.disabled=!selected;
        flag.setAttribute('aria-pressed',String(pinned));
        flag.innerHTML=icon('bookmark')+(pinned?'Снять отметку':'Отметить');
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
        const finish=()=>{submit.disabled=true;update(r,mark(r,Number(form.elements.answer.value),pinned));};
        if(p!==size-1)return finish();
        if(!dialog.showModal){if(confirm('Завершить тренировку и открыть разбор?'))finish();return;}
        const ask=document.createElement('dialog');
        ask.setAttribute('aria-labelledby','confirm-title');
        ask.innerHTML=`<h2 id="confirm-title">Завершить тест?</h2><p>Вы ответили на все ${size} вопросов. Для разбора отмечено · ${r.flags.length+(pinned?1:0)}. После подтверждения изменить ответы нельзя. Итог и разбор останутся в этом браузере, если хранилище доступно.</p>
          ${btn('cancel-test','Вернуться')}${btn('finish-test','Завершить и посмотреть итог','primary')}`;
        root.append(ask);ask.onclose=()=>ask.remove();ask.showModal();
        $('[data-do=cancel-test]').onclick=()=>ask.close();
        $('[data-do=finish-test]').onclick=()=>{ask.close();finish();};
      };
    }
    function result(r){
      const s=score(r),wrong=s.missed.length;
      const errorsByLesson=priority().map(i=>{
        const positions=[];
        r.order.forEach((n,j)=>{if(bank[n].i===i&&r.answers[j])positions.push([j,n]);});
        return `<div class="mistake-row">
          <div class="mistake-head"><span>Урок ${num(i+1)} · ${positions.length} ${forms(positions.length,'ошибка','ошибки','ошибок')}</span>
            ${anchor(lessonUrl(i)+'-review',esc(lessons[i].title),'mistake-topic','next')}</div>
          <div class="mistake-keys">${positions.map(([j,n])=>btn('jump-error','№ '+(j+1),'','data-n="'+n+'" aria-label="Разобрать вопрос '+(j+1)+'"')).join('')}</div>
        </div>`;
      }).join('');
      const draw=(n,i)=>questionCard(n,r.answers[i],i,'review');
      const group=ok=>r.order.map((n,i)=>Boolean(!r.answers[i])===ok?draw(n,i):'').join('');
      show(`${overview()}<section class="sheet"><div class="result ${s.passed?'passed':'revisit'}">${picture(current)}${badge(s.passed?'medal':'book')}
        ${tag('Учебный результат')}<h1>${s.passed?'Зачёт':'Пока без зачёта'}</h1>
        <strong>${s.points} из ${size}</strong><p>${s.passed?(wrong?"Зачёт получен. Закрепите сложные темы.":"Без единой ошибки. Отличная работа!"):"До зачёта не хватает "+(wrong-limit)+" "+((wrong-limit)%10===1&&(wrong-limit)!==11?"верного ответа":"верных ответов")+"."}</p><p>${wrong} ${forms(wrong,'ошибка','ошибки','ошибок')} · Допустимо до ${limit}</p>
        <div class="actions">${wrong?btn('errors','Разобрать '+wrong+' '+forms(wrong,'ошибку','ошибки','ошибок'),'primary'):anchor('#topics','Повторить темы','btn primary')}${anchor('#test','Новая попытка')}</div></div>
        <p class="muted">Учебный результат. Не подтверждает квалификацию или допуск к работе.</p>
        ${wrong?`<section class="follow-up"><h2>Что повторить</h2>
          <p>Откройте урок или нажмите на номер вопроса, чтобы разобрать свой ответ.</p>
          <div class="mistake-list">${errorsByLesson}</div>
          <div class="actions">${anchor('#five-errors',icon('bolt')+' Разминка по ошибкам · 5','btn')}
          ${recall?anchor('#cards-errors',icon('stack')+' Карточки по этим темам','btn'):''}</div></section>`
          :`<p>Все ответы верны. Попробуйте объяснить порядок действий коллеге без подсказки.</p>${recallLink()}`}
        ${r.flags.length?`<h2>Отмеченные вопросы</h2><div class="chips">${r.flags.map(i=>btn('marked','№ '+(i+1),'','data-n="'+r.order[i]+'"')).join('')}</div>`:''}
        ${wrong?'<h2 id="errors" tabindex="-1">Разбор ошибок</h2>'+group(false):''}
        ${s.points?`<details class="faq correct" ${wrong?'':'open'}><summary>Верные ответы · ${s.points}</summary>${group(true)}</details>`:''}
        ${anchor('#home','К курсу','plain','back')}</section>`,'Итог');
      restore();
    }
    const searchLink=document.createElement('a');
    searchLink.className='seek';searchLink.href='#topics';searchLink.setAttribute('aria-label','Поиск по курсу');
    searchLink.innerHTML=icon('find')+'<span>Поиск по курсу</span><kbd aria-hidden="true">/</kbd>';
    $('.brand').after(searchLink);
    searchLink.onclick=()=>{filter='all';query='';focusFind=true;if(location.hash==='#topics')topics(false);};
    addEventListener('keydown',e=>{
      if(e.defaultPrevented||$('dialog[open]')||e.target.matches('input,textarea,select,[contenteditable]'))return;
      if(e.key==='/'||(e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();searchLink.click();}
    });
    function route(){
      let h=location.hash;
      if(h==='#continue'){
        const last=get('last'),pending=lessons.findIndex((_,i)=>!done(i));
        const lessonIndex=range(last,count)&&!done(last)?last:pending;
        h=get('place')==='quiz'&&(test()||oldAttempt())?(test()?'#run':'#test'):lessonIndex>=0?lessonUrl(lessonIndex):'#home';
        history.replaceState(null,'',h);
      }
      const unit=/^#unit-(\d+)$/.exec(h),short=/^#five(?:-(errors|\d+))?$/.exec(h);
      if(unit&&groups[+unit[1]-1]){
        if(fromUnit!==+unit[1]-1){query='';filter='all';}
        return topics(false,+unit[1]-1);
      }
      const cards=/^#cards(?:-(errors|[1-9]\d*))?$/.exec(h);
      if(cards){
        const unit=cards[1]==='errors'?'errors':cards[1]?Number(cards[1])-1:null;
        return unit===null||unit==='errors'||range(unit,count)?recallView(unit):home();
      }
      if(short)return five(short[1]==='errors'?'errors':+short[1]-1);
      if(h==='#patrol'&&incidentTitle)return patrol();
      if((h==='#incident'||h==='#replay')&&incidentTitle)return investigate();
      if(h==='#topics'||h==='#saved')return topics(h==='#saved');
      if(h==='#guide')return guide();
      if(/^#spot-[123]$/.test(h)&&illustrated>=0)return home(Number(h.slice(-1))-1);
      if(h==='#test'||(!h&&location.pathname.endsWith('/fire-workplace-test.html')))return intro();
      if(h==='#review'||h==='#run')return question();
      const lessonMatch=/^#lesson-(\d+)(?:-(guide|review|example|incident|patrol|spot-[123]))?$/.exec(h);
      if(lessonMatch&&range(+lessonMatch[1]-1,count))return lesson(+lessonMatch[1]-1,lessonMatch[2]);
      home();
    }
    root.addEventListener('click',e=>{
      const a=e.target.closest('a'),b=e.target.closest('button');
      if(a?.closest('.item')&&a.hash.startsWith('#lesson-'))returnTo=a.closest('.item').id;
      if(a?.hash==='#home'){lastLink=null;fromUnit=null;query='';filter='all';}
      if(a?.closest('.route-cards')){query='';filter='all';fromUnit=null;lastLink=null;}
      if(a?.getAttribute('href')==='#topics'&&!(lastLink!=null&&$('.lesson'))){filter='all';query='';if(location.hash==='#topics')topics(false);}
      if(b?.dataset.do==='inspect'){
        const open=$('#hint').hidden;
        $('#hint').hidden=!open;
        b.setAttribute('aria-expanded',String(open));
        $('.display').classList.toggle('checking',open);
        if(open){globalThis.academyStudio.assets($('#hint'));$('.panorama').focus({preventScroll:true});$('#hint').scrollIntoView({block:'nearest'});}
      }
      if(b?.dataset.do==='sync')route();
      if(b?.dataset.do==='errors'){
        $('#errors').nextElementSibling.open=true;fillCard($('#errors').nextElementSibling);$('#errors').focus();$('#errors').scrollIntoView();
      }
      if(b?.dataset.do==='marked'||b?.dataset.do==='jump-error'){
        const target=$('#card-'+b.dataset.n);
        if(target.closest('.correct'))$('.correct').open=true;
        returnTo=target.id;restore();
      }
    });
    window.addEventListener('storage',e=>{
      if(e.key!==prefix+key(attemptKey)&&e.key!==null)return;
      if($('.quiz'))conflict();
      else if(['#test','#run','#review'].includes(location.hash))route();
    });
    window.addEventListener('hashchange',route);
    window.addEventListener('pageshow',e=>{if(e.persisted)route();});
    route();
  }
})();
