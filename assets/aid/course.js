'use strict';
(()=>{
 const $=s=>document.querySelector(s),view=$('#view'),L=aidLessons,I=aidIcon;
 const {bank,ids,sample,shuffle,create,valid,score,passed}=aidExam;
 const ns='ot-training:aid:v1:',fallback=new Map();
 let reviewId=null,volatile=false,dispose=()=>{},mode='all',guideSearch='',opener=null;
 const fmt=n=>String(n).padStart(2,'0');
 function save(id,value){
   const key=ns+id;
   if(!volatile)try{
     if(value===undefined){
       let raw=localStorage.getItem(key);
       if(raw===null)return null;
       try{const data=JSON.parse(raw);fallback.set(key,data);return data;}catch{return null;}
     }
     localStorage.setItem(key,JSON.stringify(value));
   }catch{volatile=true;$('#warning').hidden=false;}
   if(value!==undefined)fallback.set(key,value);
   return fallback.get(key)??null;
 }
 function attempt(){const r=save('test');return valid(r)?r:null;}
 const done=r=>r?.answers.length===50;
 const read=i=>save('read-'+i)===true;
 const marked=i=>save('star-'+i)===true;
 const studied=()=>L.filter((_,i)=>read(i)).length;
 const link=(hash,title,cl='btn')=>`<a class="${cl}" href="#${hash}">${title}</a>`;
 const button=(cmd,title,cl='btn alt')=>`<button type="button" class="${cl}" data-do="${cmd}">${title}</button>`;
 const jump=(hash,title)=>link(hash,title+I('next',18),'textlink');
 const pct=(n,total)=>`<progress value="${n}" max="${total}" aria-label="Прогресс"></progress>`;
 const refs=t=>`<details class="refs"><summary>Документы и пояснения</summary><p>${t.note}. Откройте источник для подробностей.</p>${t.refs.map(k=>`<a href="${aidSources[k][1]}" target="_blank" rel="noopener noreferrer">${aidSources[k][0]} ↗</a>`).join('')}</details>`;
 function show(html){
   dispose();dispose=()=>{};ebShow.stop();
   view.innerHTML=html;
   const heading=$('h1');
   heading.tabIndex=-1;heading.focus({preventScroll:true});window.scrollTo(0,0);
   document.title=heading.textContent+(heading.textContent==='Первая помощь'?' | СДО':' · Первая помощь');
 }
 function bar(hash='home',title='К курсу',right=''){
   return `<div class="backbar">${link(hash,I('back',19)+title,'back')}${right}</div>`;
 }
 const tag=(copy,icon)=>`<div class="tag">${icon?I(icon,17):''}${copy}</div>`;
 const num=i=>`<span class="num">${fmt(i+1)}</span>`;
 const label=(title,n)=>`<div class="headline"><h2>${title}</h2><span>${n}</span></div>`;
 const pages=(over,title,intro,body,top=bar())=>show(`<div class="reader">${top}<article class="article">${tag(over)}<h1>${title}</h1>${intro?`<p class="lead">${intro}</p>`:''}${body}</article></div>`);
 const tools=[
   ['sos','phone','Первые действия','Порядок и вызов 112'],
   ['rhythm','pulse','Ритм СЛР','Метроном и практика'],
   ['guide','book','Разборы','Все 96 вопросов'],
   ['memo','file','Памятка','Скачать или распечатать']
 ];
 const sections=['Безопасность и кровотечение','Дыхание и реанимация','Травмы и воздействие среды','Неотложные состояния и передача'];
 const unit=(t,i)=>link('lesson-'+(i+1),`<span class="tile">${I(t.icon,23)}</span><span class="unit-title"><small>Урок ${fmt(i+1)}${read(i)?' · Изучено':''}${marked(i)?' · Сохранено':''}</small>${t.title}</span>${I(read(i)?'check':'arrow',19)}`,`unit ${read(i)?'done':''}`);
 function list(){
   const block=$('#units');let html='';
   for(let j=0;j<4;j++){
     let rows='';
     for(let i=j*4;i<j*4+4;i++)if(mode==='all'||(mode==='marks'?marked(i):!read(i)))rows+=unit(L[i],i);
     if(rows)html+=`<section class="module"><h3>${sections[j]}</h3><div class="units">${rows}</div></section>`;
   }
   block.innerHTML=html||`<div class="box">${mode==='marks'?'Нажмите на закладку в начале урока, чтобы сохранить его здесь.':'Все уроки отмечены. Можно переходить к тесту.'}</div>`;
   view.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===mode)));
 }
 function courseList(){
   return `<div id="lessons">
     <div class="row heading"><h2 tabindex="-1">Уроки по порядку</h2><span class="muted">${studied()} из 16 изучено</span></div>
     <div class="row split"><div class="filters">
     <button data-filter="all">Все</button><button data-filter="new">Осталось</button><button data-filter="marks">${I('mark',16)}Закладки</button></div>
     ${button('find',I('search',19)+'Найти тему','btn small alt')}</div><div id="units"></div></div>`;
 }
 const sceneCards=()=>aidScenes.map(({image,place,title},i)=>link('scene-'+(i+1),`
    <img alt="" src="assets/aid/${image}.webp" width="614" height="408" loading="lazy" decoding="async">
    <strong>${title}</strong><span>${place} · 4 решения</span><i>${I(save('scene-'+i)===true?'check':'next',19)}</i>`,'scene')).join('');
 function home(topics){
   const n=studied(),last=save('last'),r=attempt();
   const next=Number.isInteger(last)&&L[last]&&!read(last)?last:L.findIndex((_,i)=>!read(i));
   const resume=next>=0&&(n||last!==null);
   show(`<div class="dash"><section class="hero">
     <picture><source media="(max-width:680px)" srcset="assets/aid/kit-600.webp"><img alt="" src="assets/aid/kit-1170.webp" width="1170" height="780" fetchpriority="high"></picture>
     <div class="fringe" aria-hidden="true"></div>
     <div class="hero-copy">
       ${tag('Практический курс','shield')}
       <h1>Первая помощь</h1>
       <p>${resume?'Дальше · '+L[next].title:next<0?'Все уроки изучены. Проверьте себя в рабочих ситуациях.':'Как действовать до приезда скорой. От первых секунд до передачи бригаде.'}</p>
       <div class="actions">${link(next<0?'practice':'lesson-'+(next+1),(next<0?'К практике':resume?'Продолжить':'Начать обучение')+I('next',20),'btn sun')}
       ${link(r?'exam':'test',I('test',19)+(done(r)?'Мой результат':r?'К тесту · '+r.answers.length+'/50':'Тест · 50'),'btn glass')}</div>
     </div>
     <div class="hero-floor">${link('topics',I('stack',18)+'Уроки · '+n+' из 16','start-count')}${pct(n,16)}${link('sources','Приказ № 220н','docs')}</div>
   </section>
   <div class="tools">${tools.map(([hash,ic,title,sub])=>link(hash,`<span class="tile">${I(ic,25)}</span><span><strong>${title}</strong><small>${sub}</small></span>`,'tool shortcut-'+hash)).join('')}</div>
   <div class="row heading"><h2>Ситуации на смене</h2>${jump('practice','Вся практика')}</div>
   <section class="scenes">${sceneCards()}</section>
   ${courseList()}
   <section class="endcap"><div>${tag('Самопроверка','test')}<h2>Проверьте себя</h2><p>50 вопросов по всем темам. До трёх ошибок. Анонимно.</p></div>${link('test','К тесту'+I('next',18))}</section>
   <div class="row endlinks">${jump('sources','Источники и обучение')}${button('season',I('snow',18)+'Зимнее оформление','textlink snow-option')}</div>
   </div>`);
   list();
   const winter=$('.snow-option');winter.setAttribute('aria-pressed',document.documentElement.classList.contains('winter'));
   if(topics){const h=$('#lessons h2');h.focus({preventScroll:true});h.scrollIntoView();}
 }
 function lesson(i,section){
   save('last',i);save('started',1);
   const t=L[i];
   const fromResult=section&&reviewId!==null&&bank[reviewId]?.topic===i&&done(attempt());
   const special={1:['sos','Короткий алгоритм'],4:['fork','Проверить решение'],5:['rhythm','Поймать ритм'],6:['scene-1','Случай в холле'],7:['scene-2','Случай в ресторане'],9:['scene-3','Случай на кухне'],10:['scene-4','Случай на крыльце']}[i];
   const top=bar(fromResult?'exam':'topics',fromResult?'К разбору':'Все уроки',`<div class="row">${button('zoom','Аа','square')}${button('star',I('mark',20),'square')}</div>`);
   const topicLink=(i,k)=>'lesson-'+(i+1)+'-'+(k+1);
   show(`<div class="reading">${top}
    <aside><div class="outline">
     ${tag('Урок '+fmt(i+1)+' из 16')}
     ${pct(studied(),16)}
     ${t.parts.map(([title],k)=>link(topicLink(i,k),title,'part')).join('')}
     ${link('lesson-'+(i+1)+'-5','Проверьте себя','part')}
     ${jump('test','К тесту')}
    </div></aside>
    <article class="article lesson">
      <div class="lesson-title">${tag('Урок '+fmt(i+1)+' из 16',t.icon)}
      <h1>${t.title}</h1><p>${t.scene}</p></div>
      <details class="mobile-outline"><summary>${I('stack',17)}В этом уроке</summary>
       ${t.parts.map(([title],k)=>link(topicLink(i,k),title,'part')).join('')}
       ${link('lesson-'+(i+1)+'-5','Проверьте себя','part')}</details>
      <div class="principal">${I('shield',25)}<strong>${t.rule}</strong></div>
      ${i===5?`<div class="metrics"><b>100–120<small>в минуту</small></b><b>5–6 см<small>глубина</small></b><b>30 : 2<small>нажатий и вдохов</small></b></div>`:''}
      ${t.parts.map(([title,p],k)=>`<section class="piece" id="section-${k+1}" tabindex="-1"><h2>${num(k)}${title}</h2><p>${p}</p>
        ${k===1&&special?jump(...special):''}</section>${k===1?aidVisuals.render(i):''}`).join('')}
      <div class="warning"><b>Чего избегать</b>${t.stop}</div>
      <div class="coach"><b>С инструктором</b>${t.task}</div>
      ${refs(t)}
      <div class="piece cases" id="section-5" tabindex="-1"><h2>Проверьте себя</h2>${ids(i).slice(0,2).map((id,j)=>`<section class="challenge">${tag('Ситуация '+(j+1)+' из 2')}<h3>${bank[id].ask}</h3>${options(bank[id].options)}${feedback()}</section>`).join('')}</div>
      <div class="actions">${button('read',(i===15?'Завершить урок':'Изучено · дальше')+I('next',19),'btn')}${link('topic-'+(i+1),'Все 6 заданий','btn alt')}</div>
      <div class="row pager">${i?link('lesson-'+i,I('back',17)+'Назад','textlink'):''}${jump('home','К курсу')}</div>
    </article></div>`);
   aidVisuals.bind($('.demo'));
   const star=$('[data-do=star]'),zoom=$('[data-do=zoom]');
   function settings(){
     star.setAttribute('aria-pressed',marked(i));star.title='Закладка';star.setAttribute('aria-label','Закладка урока');
     zoom.title='Увеличенный текст';zoom.setAttribute('aria-label',zoom.title);zoom.setAttribute('aria-pressed',save('zoom')===true);
     $('.lesson').classList.toggle('large',save('zoom')===true);
   }
   settings();
   star.onclick=()=>{save('star-'+i,!marked(i));settings();};
   zoom.onclick=()=>{save('zoom',save('zoom')!==true);settings();};
   $('[data-do=read]').onclick=()=>{save('read-'+i,true);const n=L.findIndex((_,j)=>!read(j));location.hash=i===15?(n===-1?'test':'topics'):'lesson-'+(i+2);};
   view.querySelectorAll('.challenge').forEach((box,k)=>{
     const q=bank[ids(i)[k]];bind(box,q.options,q.why,jump(topicLink(i,q.section),'Повторить правило'));
   });
   if(section)focusSection(section);
 }
 function focusSection(section){
   const node=$('#section-'+section);
   if(node){node.focus({preventScroll:true});node.scrollIntoView();}
 }
 function sos(){
   pages('Действия до приезда помощи','Если это происходит сейчас','',`
     <section class="urgent"><b>Остановитесь в безопасном месте.</b>
     <p>Оцените угрозу для себя и других. Не входите в дым, зону тока или газа. Предупредите людей. Сразу поручите вызов. Если вы один, включите громкую связь.</p>
     <div class="actions"><a href="tel:112" class="btn red">${I('phone',20)}Позвонить 112</a><a href="tel:103" class="btn alt">Скорая 103</a></div>
     <p>Адрес и вход, что случилось, опасности, число людей, сознание, дыхание, кровь и ваш телефон. Следуйте указаниям диспетчера.</p></section>
     <div class="fast">${button('to-cpr','Не дышит','btn small alt')}${button('to-blood','Кровотечение','btn small alt')}${link('lesson-8-3','Подавился ребёнок','btn small alt')}</div>
     <h2>Если взрослый подавился</h2>
     <p>Сильно кашляет — пусть кашляет, наблюдайте. Не может вдохнуть, говорить или кашлять — сразу помогите.</p>
     <details class="fold"><summary>Воздух не проходит</summary>
     <p>Наклоните вперёд, поддерживая грудь. До пяти ударов основанием ладони между лопатками, проверяйте после каждого. Не помогло — до пяти толчков в живот над пупком внутрь и вверх. При беременности и выраженном ожирении вместо живота толчки в нижнюю часть груди. Чередуйте, пока препятствие остаётся и есть сознание.</p>
     <p>Потерял сознание при полной закупорке — опустите на спину и начните СЛР. Убирайте изо рта только видимый доступный предмет.</p>${jump('lesson-8-3','Если подавился ребёнок')}</details>
     <h2 id="blood" tabindex="-1">Первый осмотр</h2>
     <p><b>Кровь.</b> Подходите только если безопасно. Защитите руки. Не давите на травмированный глаз, выпавшие органы, торчащий предмет или кость. Если давление безопасно, сразу прижмите кровоточащую рану через чистую ткань. Если кровь остановилась, закрепите давящую повязку.</p>
     ${jump('lesson-3-3','Опасное кровотечение из руки или ноги')}
     <p><b>Сознание.</b> Громко обратитесь и осторожно коснитесь плеч. Отвечает — расспросите, осмотрите и наблюдайте.</p>
     <p><b>Не отвечает.</b> Запрокиньте голову с подъёмом подбородка. До 10 секунд смотрите на грудь, слушайте дыхание и ощущайте воздух щекой.</p>
     <section class="warning" id="cpr" tabindex="-1"><b>Нет нормального дыхания или только редкие судорожные вздохи</b>
     <p>Убедитесь, что вызвали скорую. Сразу начните СЛР. Взрослый на спине на твёрдой ровной поверхности. Основание ладони в центр груди, вторая ладонь сверху. Прямыми руками нажимайте вертикально на 5–6 см, 100–120 раз в минуту. Давайте груди расправиться.</p>
     <p>Если обучены и можете, чередуйте 30 нажатий и 2 вдоха. Иначе непрерывно нажимайте. Попросите принести автоматический наружный дефибриллятор (АНД), включите и следуйте командам. При анализе и разряде никто не касается человека. Продолжайте по подсказкам диспетчера до появления признаков жизни или передачи помощи бригаде, пока это безопасно и вы можете действовать.</p></section>
     <div class="coach"><b>Дышит нормально, но без сознания</b>По возможности уложите устойчиво на бок. Если травма мешает повороту, удерживайте дыхательные пути открытыми с подъёмом подбородка и запрокидыванием головы. Контролируйте дыхание до передачи бригаде. Если оно перестало быть нормальным, начните СЛР.</div>
     ${jump('lesson-7-3','Дети и утопление')}
     <h2>Другие ситуации</h2>
     ${[8,9,10,11,12,13].map(i=>unit(L[i],i)).join('')}${refs(L[4])}`);
 }
 function memo(){
   pages('Пособие для печати','Первая помощь под рукой','Сохраните файл заранее. На первой странице — порядок действий для взрослого, дальше по одному листу на каждую тему.',`
     <a class="btn" href="assets/first-aid.pdf?v=20261222" download>${I('file',19)}Скачать PDF · 17 страниц</a>
     <h2>Что найти до начала смены</h2>
     <ul class="checklist">${['Точный адрес, корпус и въезд для скорой','Место аптечки и время доступа к ней','Где находится АНД, если он предусмотрен','Кого позвать на помощь и кто встретит бригаду','Безопасный путь к пострадавшему и выход из зоны риска'].map((s,i)=>`<li><label><input type="checkbox" data-plan="${i}" ${save('plan-'+i)===true?'checked':''}>${s}</label></li>`).join('')}</ul>
     <p class="muted">Отметки видны только в этом браузере.</p>
     ${jump('sos','Открыть короткий алгоритм')}`);
   view.onchange=e=>{if(e.target.hasAttribute('data-plan'))save('plan-'+e.target.dataset.plan,e.target.checked);};
 }
 function sources(){
   pages('О курсе','Основания и практика','Курс помогает вспомнить порядок действий и подготовиться к занятию с инструктором.',`
     <div class="principal"><span>Зачёт на сайте показывает результат самопроверки. Он не подтверждает прохождение обязательного обучения или практические навыки.</span></div>
     <h2>Как устроена подготовка</h2><p>Для самостоятельной программы обучения работников первой помощи пункт 36 Правил № 2464 предусматривает минимум 8 часов. Практические занятия занимают не менее половины общего учебного времени. На занятиях нужны тренажёры, медицинские изделия и наглядные пособия.</p>
     <p>Разберите со специалистом особенности рабочего места, содержимое аптечки и внутренний порядок вызова помощи. Условия теста и задания разработаны для этого портала.</p>
     <h2>Документы и памятки</h2><p>Основной порядок действий в России определяет приказ Минздрава № 220н. Пособия поясняют приёмы. Справка NHS приведена только для риска при неизвестном отравлении. Номера экстренных служб для России — 112 и 103.</p>
     <div class="registry">${Object.values(aidSources).map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}</div>
     <p class="muted">Материалы проверены 22 декабря 2026 года. На практике следуйте командам диспетчера и специалистов.</p>`);
 }
 function rhythm(){
   pages('Тренажёр · СЛР взрослому','Поймайте ритм','Нажимайте пальцем на экран или пробелом на кнопке. Не тренируйтесь на человеке.',`
     <div class="rhythm"><div class="station">
      <div class="disc">${I('heart',42)}<b id="beatValue">30 тактов</b></div>
      <div><label for="tempo">Темп в минуту</label><select id="tempo"><option>100</option><option selected>110</option><option>120</option></select>
      <label id="audioInfo"><input type="checkbox" id="audio"> Звук</label></div></div>
      <button type="button" class="btn sun" id="beatStart">Начать 30 тактов</button>
      <p>Это учебный отрезок. В реальной ситуации не останавливайтесь из-за конца счётчика.</p>
     </div>
     <div class="row heading"><h2>Проверьте себя</h2><button class="textlink" id="restart">Сбросить</button></div>
     <button id="pad" class="btn">${I('pulse',30)}Нажимайте здесь</button>
     <p id="pace" role="status">Сделайте 12 нажатий в своём ритме.</p>
     <p>Цель — от 100 до 120 в минуту. Попробуйте со звуком, затем без подсказки. Оценивается только средняя частота касаний. Положение рук, глубину нажатий и расправление груди проверьте с инструктором на манекене.</p>${jump('lesson-6','Техника СЛР взрослому')}`,
     bar('practice','К практике'));
   dispose=aidRhythm($('.reader'));
 }
 function practice(){
   show(`<div class="dash practice">${bar()}${tag('Без оценки','play')}<h1>Практикум</h1>
     <p class="lead">Примите четыре решения подряд в одной ситуации. После каждого шага вы увидите объяснение.</p>
     <section class="scenes">${sceneCards()}</section>
     <section class="practools">
       ${[['fork','wind','Как дышит человек?','Выбор действия в трёх случаях'],['rhythm','pulse','Ритм СЛР','Метроном и измерение темпа'],['training','stack','16 заданий','По одному из каждого урока'],['guide','book','Разборы','Изучить все вопросы с ответами']].map(([hash,ic,title,copy])=>link(hash,`<span class="tile">${I(ic,28)}</span><span><strong>${title}</strong><small>${copy}</small></span>${I('next')}`,'tool')).join('')}
     </section>${label('Тренировка по темам','6 заданий в каждой')}<div class="units">${L.map((t,i)=>link('topic-'+(i+1),num(i)+`<b>${t.title}</b>`+I('arrow',18),'unit')).join('')}</div></div>`);
 }
 const options=arr=>`<div class="options">${shuffle([0,1,2]).map((v,n)=>`<button type="button" class="option" data-pick="${v}"><i>${'АБВ'[n]}</i><span>${arr[v]}</span></button>`).join('')}</div>`;
 const feedback=()=>'<div class="feedback" hidden tabindex="-1"></div>';
 const explain=q=>`<strong>${q.options[0]}</strong><p>${q.why}</p>`;
 const ruleLink=q=>jump('lesson-'+(q.topic+1)+'-'+(q.section+1),L[q.topic].parts[q.section][0]);
 const quickRule=q=>{
   const [label,copy]=L[q.topic].parts[q.section];
   return `<details class="fold tip"><summary>${label}</summary><p>${copy}</p></details>`;
 };
 function bind(box,arr,why,extra,after){
   const result=box.querySelector('.feedback');
   const choices=box.querySelectorAll('[data-pick]');
   choices.forEach(b=>b.onclick=()=>{
     if(b.disabled)return;
     const ok=b.dataset.pick==='0';
     choices.forEach(v=>{v.disabled=true;v.classList.toggle('right',v.dataset.pick==='0');});
     if(!ok)b.classList.add('miss');
     result.hidden=false;result.classList.toggle('fix',!ok);
     result.innerHTML=`<b>${ok?'Верно':'Правильное действие'}</b>${ok?'':`<p>${arr[0]}</p>`}<p>${why}</p>${extra}`;
     result.focus({preventScroll:true});result.scrollIntoView({block:'nearest'});
     if(after)after(ok,result);
   });
 }
 function drill(rows,title,back,room=''){
   let step=0;
   const mistakes=[];
   function ask(){
     if(step===rows.length){
       if(room)save('scene-'+aidScenes.indexOf(room),true);
       pages(title,'Верно с первого раза · '+(step-mistakes.length)+' из '+step,mistakes.length?'Повторите решения, в которых сомневались.':'Все решения верны. Попробуйте объяснить их напарнику.',`
        <div class="actions">${mistakes.length?button('retry','Повторить ошибки','btn'):''}${button('again','Сначала')}${link('practice','К практикуму','btn alt')}</div>
        ${mistakes.map(q=>`<section class="piece"><h3>${q.ask}</h3>${explain(q)}${ruleLink(q)}</section>`).join('')}${jump('test','К тесту') }`,bar(back,'Назад'));
       if(mistakes.length)$('[data-do=retry]').onclick=()=>drill(shuffle(mistakes),'Повторение',back);
       $('[data-do=again]').onclick=()=>drill(room?rows:shuffle(rows),title,back,room);return;
     }
     const q=rows[step];
     show(`<div class="reader drill">${bar(back,'Назад',`<b>Шаг ${step+1} из ${rows.length}</b>`)}
      <article class="article">${room?`<div class="setting"><img src="assets/aid/${room.image}.webp" alt=""><b>${room.place}</b></div>`:''}
      ${tag(title)}${pct(step,rows.length)}<h1>${q.ask}</h1>${options(q.options)}${feedback()}</article></div>`);
     bind(view,q.options,q.why,`<div class="actions">${button('next',(step===rows.length-1?'Итог':'Дальше')+I('next',17),'btn')}</div>${quickRule(q)}`,(ok,result)=>{
       if(!ok)mistakes.push(q);
       result.querySelector('button').onclick=()=>{step++;ask();};
     });
   }
   ask();
 }
 function scene(i){
   const s=aidScenes[i];drill(s.steps.map(([topic,ask,a,b,c,why],n)=>({topic,ask,options:[a,b,c],why,section:[[2,1,1,1],[0,1,1,3],[0,0,1,3],[1,0,2,1]][i][n]})),s.title,'practice',s);
 }
 function fork(){
   const responses=['СЛР и вызов скорой','Обеспечить открытые дыхательные пути, по возможности на бок, вызвать скорую и следить','Расспросить, осмотреть и наблюдать, при необходимости вызвать скорую'];
   const rows=[
    ['Реакции нет. Дыхательные пути открыты. За 10 секунд только один судорожный вздох.',0,2,'Такой вздох не означает нормального дыхания. Действуйте без промедления.'],
    ['Не отвечает. После открытия дыхательных путей грудь регулярно поднимается, воздух ощущается щекой.',1,3,'Нормальное дыхание сохранено. Следите за ним и при исчезновении переходите к СЛР.'],
    ['В ответ на ваше обращение открывает глаза, называет имя и жалуется на боль в плече.',2,0,'Человек отвечает. Найдите возможные травмы, обеспечьте покой и наблюдение.']
   ];
   drill(shuffle(rows).map(([ask,id,section,why])=>({topic:4,section,ask:'Взрослый. Место безопасно, кровотечения нет. '+ask,options:[responses[id],...responses.filter((_,k)=>k!==id)],why})),'Сознание и дыхание','practice');
 }
 const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 const words=s=>norm(s).split(' ').filter(x=>x.length>2&&!['при','как','что','меня','него','нее','если','человек','делать','очень','быть','кого','она'].includes(x));
 function similar(a,b){
   if(b.startsWith(a)||a.length>=5&&b.startsWith(a.slice(0,-1)))return true;
   if(a.length<5||Math.abs(a.length-b.length)>1)return false;
   let k=0;
   while(k<a.length&&a[k]===b[k])k++;
   return a.slice(k+(a.length>=b.length?1:0))===b.slice(k+(b.length>=a.length?1:0));
 }
 const corpus=L.map(t=>[words(t.title+' '+t.keys),words([t.scene,t.rule,...t.parts.flat(),t.stop].join(' '))]);
 function rank(str){
   const terms=words(str);
   const id=norm(str).match(/^\d{1,2}$/);
   if(id&&L[+id[0]-1])return [+id[0]-1];
   if(!terms.length)return L.map((_,i)=>i);
   return corpus.map(([key,text],i)=>({i,points:terms.reduce((s,w)=>s+(key.some(k=>similar(w,k))?10:text.some(k=>similar(w,k))?1:0),0)}))
     .filter(x=>x.points).sort((a,b)=>b.points-a.points).map(x=>x.i);
 }
 const dialog=$('#searchBox'),field=$('#query'),find=$('#find');
 function results(){
   const list=rank(field.value);
   $('#matches').innerHTML=link('sos',I('phone',18)+'Первые действия · 112','textlink')+
    (list.length?list.map(i=>unit(L[i],i)).join(''):'<p>Совпадений нет. Попробуйте «кровь», «подавился» или «обморок».</p>');
   $('#matches').scrollTop=0;
 }
 function search(){
   opener=document.activeElement;field.value='';results();
   if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
   field.focus();
 }
 function close(){
   if(dialog.close)dialog.close();else dialog.removeAttribute('open');
   opener?.focus({preventScroll:true});
 }
 find.innerHTML=I('search',21)+'<span>Поиск</span>';find.hidden=false;
 find.onclick=search;field.oninput=results;$('#close').onclick=close;
 dialog.onclick=e=>{if(e.target===dialog||e.target.closest('a'))close();};
 function guide(){
   pages('Справочник','Разборы заданий','Ищите по вопросу, номеру или теме. Правильный ответ спрятан под каждым вопросом.',`
     <input id="guide" placeholder="Например, ожог или № 14" type="search" aria-label="Поиск по разборам">
     <p id="count" role="status"></p><div id="rows"></div>`);
   const input=$('#guide');
   function fill(){
     guideSearch=input.value;
     const term=norm(guideSearch),keys=words(term),number=/^\d+$/.test(term);
     let count=0;
     const topics=rank(guideSearch);
     $('#rows').innerHTML=bank.map((q,id)=>{
       const t=L[q.topic];
       if(number&&id+1!==Number(term))return '';
       if(!number&&term&&!norm(q.ask+' '+q.why+' '+q.options[0]).includes(term)&&!(keys.length&&topics.includes(q.topic)&&keys.some(w=>corpus[q.topic][0].some(k=>similar(w,k)))))return '';
       count++;
       return `<details class="fold"><summary><small>№ ${id+1} · ${t.title}</small>${q.ask}</summary>${explain(q)}${ruleLink(q)}</details>`;
     }).join('');
     $('#count').textContent=count?'Найдено · '+count+' из 96':'Попробуйте другое слово или номер от 1 до 96.';
   }
   input.value=guideSearch;input.oninput=fill;fill();
 }
 function test(){
   const r=attempt();
   pages('Анонимная тренировка','Проверка знаний','50 разных вопросов из 96. В каждой попытке будут все 16 тем. Порядок вопросов и ответов меняется.',`
    <div class="metrics"><b>50<small>вопросов</small></b><b>47<small>для зачёта</small></b><b>3<small>ошибки максимум</small></b></div>
    ${r?`<div class="coach"><b>${done(r)?'Результат · '+score(r)+' из 50':'Сохранено ответов · '+r.answers.length+' из 50'}</b>${jump('exam',done(r)?'Открыть разбор':'Продолжить')}</div>`:''}
    <div class="actions">${button('start',(r?'Новая попытка':'Начать тест')+I('next',20),'btn')}${link('training','Тренировка · 16','btn alt')}</div>
    <p>Выберите один ответ. После подтверждения изменить его нельзя. Прервать тест можно в любой момент. Ответы остаются в вашем браузере, анкеты и отправки нет.</p>
    <p class="muted">Это учебный зачёт портала. Для обязательного обучения нужны практические занятия и проверка у работодателя или в обучающей организации.</p>${jump('sources','Об основании курса')}`);
   $('[data-do=start]').onclick=()=>{
     if(r&&!confirm('Заменить сохранённую попытку новой? Разбор этой попытки будет недоступен.'))return;
     write(r,create(),()=>{save('started',1);if(location.hash==='#exam')question();else location.hash='exam';});
   };
 }
 const conflict=()=>pages('Сохранение','Ответы изменены в другой вкладке','Загрузите текущую попытку. Ранее сохранённые ответы останутся на месте.',button('sync','Обновить','btn'));
 function write(prev,next,after){
   const run=()=>{
     if(JSON.stringify(attempt())!==JSON.stringify(prev))return conflict();
     save('test',next);after();
   };
   if(!volatile&&navigator.locks?.request)return navigator.locks.request(ns+'test',run);
   run();
 }
 function question(){
   const r=attempt();
   if(!r)return test();
   if(done(r))return summary(r);
   const i=r.answers.length,q=bank[r.order[i]];
   show(`<div class="reader quiz">${bar('test','К условиям',`<b>Вопрос ${i+1} из 50</b>`)}
     <form class="article" aria-labelledby="prompt">${tag('Выберите один ответ')}${pct(i,50)}
      <h1 id="prompt">${q.ask}</h1>
      <div class="options">${r.choices[i].map((v,n)=>`<label class="option"><input type="radio" name="choice" value="${v}" required><i>${'АБВ'[n]}</i><span>${q.options[v]}</span></label>`).join('')}</div>
      <div class="actions"><button type="submit" class="btn" disabled>${i===49?'Завершить тест':'Подтвердить ответ'}${I('next',18)}</button>${link('test',I('pause',16)+'Перерыв','textlink')}</div>
     </form></div>`);
   const form=$('form'),submit=$('[type=submit]');
   form.onchange=()=>{submit.disabled=false;};
   form.onsubmit=e=>{
     e.preventDefault();
     const choice=new FormData(form).get('choice');
     if(choice===null||submit.disabled||!r.choices[i].includes(Number(choice)))return;
     submit.disabled=true;
     const next={...r,answers:[...r.answers,Number(choice)]};
     write(r,next,()=>{if(form.isConnected)done(next)?summary(next,true):question();});
   };
 }
 function summary(r,fresh=false){
   const pass=passed(r),sum=score(r),errors=50-sum;
   const entries=r.order.map((id,i)=>({i,q:bank[id],v:r.answers[i]})).sort((a,b)=>Number(!!b.v)-Number(!!a.v));
   const wrong=entries.filter(x=>x.v).map(x=>x.q);
   const focus=[...new Set(wrong.filter(q=>[1,2,4,5,6,7,12].includes(q.topic)).map(q=>q.topic))];
   const ending=errors%10===1&&errors!==11?'ошибку':[2,3,4].includes(errors%10)&&![12,13,14].includes(errors)?'ошибки':'ошибок';
   show(`<div class="reader result">${bar()}<article class="article">
    <div class="outcome ${pass?'pass':'fail'}">
      ${pass?`<div class="medal"><div class="medallion" aria-hidden="true"></div><button class="replay" aria-label="Повторить салют">${I('repeat',16)}</button></div>`:''}
      ${tag('Учебный тест')}<h1>${pass?'Зачёт':'Не зачтено'} · ${sum} из 50</h1>
      <p>${pass?(errors?'Поздравляем! Тренировка пройдена.':'Без единой ошибки. Отличная работа!'):'Для зачёта нужно 47 верных ответов. Разберите ошибки и попробуйте снова.'}</p>
      <strong>${sum*2}% верно · Ошибок ${errors} · Допустимо 3</strong>
    </div>
    ${errors?button('review','Разобрать '+errors+' '+ending+I('next',18),'btn review'):''}
    ${focus.length?`<div class="warning"><b>Повторите в первую очередь</b>${focus.map(i=>jump('lesson-'+(i+1),L[i].title)).join('')}</div>`:''}
    <div class="actions">${link('test','К тесту','btn alt')}${jump('practice','К практике')}${button('print','Печать','textlink')}</div>
    <p class="muted">Анонимная самопроверка. Результат не заменяет практику и проверку знаний.</p>
    <h2 tabindex="-1" id="answers">Разбор ответов</h2>${errors?button('redo','Решить ошибки заново','btn'):''}
    ${entries.map(({q,i,v})=>`<details data-review="${r.order[i]}" class="fold ${v?'incorrect':''}" ${v?'open':''}><summary><small>${v?'Ошибка':'Верно'} · Вопрос ${i+1}</small>${q.ask}</summary>
       ${v?`<p class="chosen">Ваш выбор · ${q.options[v]}</p>`:''}${explain(q)}${ruleLink(q)}</details>`).join('')}
   </article></div>`);
   if(pass)ebShow.result($('.pass'),fresh);
   if(reviewId!==null&&!fresh){
     const x=view.querySelector('[data-review="'+reviewId+'"]');
     if(x){x.open=true;x.querySelector('summary').focus({preventScroll:true});x.scrollIntoView();}
   }
   reviewId=null;
   if(errors)$('[data-do=redo]').onclick=()=>{location.hash='retry';};
 }
 function route(){
   if(dialog.open)close();
   view.onchange=null;
   const hash=location.hash.slice(1);
   const match=/^lesson-([1-9]|1[0-6])(?:-([1-5]))?$/.exec(hash);
   if(match)return lesson(+match[1]-1,+match[2]);
   if(hash!=='exam')reviewId=null;
   if(/^scene-[1-4]$/.test(hash))return scene(+hash.slice(-1)-1);
   if(/^topic-([1-9]|1[0-6])$/.test(hash)){
     const i=+hash.slice(6)-1;
     return drill(shuffle(ids(i)).map(id=>bank[id]),L[i].title,'lesson-'+(i+1));
   }
   switch(hash){
     case 'exam':return question();
     case 'retry':{
       const r=attempt();
       if(!done(r)||score(r)===50)return question();
       const wrong=r.order.filter((_,i)=>r.answers[i]!==0).map(id=>bank[id]);
       return drill(shuffle(wrong),'Повторение ошибок','exam');
     }
     case 'test':case 'test-gate':return test();
     case 'sos':case 'emergency-algorithms':return sos();
     case 'guide':return guide();
     case 'sources':return sources();
     case 'memo':return memo();
     case 'practice':case 'ar-simulator':return practice();
     case 'rhythm':case 'cpr-simulator':return rhythm();
     case 'training':return drill(sample(1,16).map(id=>bank[id]),'Тренировка','practice');
     case 'fork':return fork();
     case 'topics':case 'materials':mode='all';return home(true);
     default:return home(false);
   }
 }
 view.addEventListener('click',e=>{
   const a=e.target.closest('a');
   if(a?.closest('.mobile-outline'))a.closest('details').open=false;
   if(a?.closest('[data-review]'))reviewId=Number(a.closest('[data-review]').dataset.review);
   if(a?.hash===location.hash&&a.hash.startsWith('#lesson-')){
     const part=a.hash.match(/^#lesson-\d+-([1-5])$/);
     if(part)focusSection(+part[1]);
   }
   const b=e.target.closest('button');
   if(!b)return;
   if(b.dataset.filter){mode=b.dataset.filter;list();}
   switch(b.dataset.do){
     case 'to-cpr':case 'to-blood':{
       const dest=$('#'+b.dataset.do.slice(3));dest.focus({preventScroll:true});dest.scrollIntoView();break;
     }
     case 'sync':route();break;
     case 'print':window.print();break;
     case 'review':$('#answers').focus({preventScroll:true});$('#answers').scrollIntoView();break;
     case 'find':search();break;
     case 'season':{
       const on=document.documentElement.classList.toggle('winter');
       b.setAttribute('aria-pressed',String(on));
       try{localStorage.setItem('ot-training:eb:2:winter',on?'1':'0');}catch{}
       break;
     }
   }
 });
 addEventListener('storage',e=>{
   if(e.key==='ot-training:eb:2:winter')$('.snow-option')?.setAttribute('aria-pressed',String(document.documentElement.classList.contains('winter')));
   if(e.key===null||e.key===ns+'test'){
     if($('.quiz'))return conflict();
     if(['#test','#test-gate','#exam'].includes(location.hash))route();
   }
   if($('#units')&&(!e.key||e.key.startsWith(ns))){
     const at=scrollY;home(false);scrollTo(0,at);
   }
 });
 addEventListener('pageshow',e=>{if(e.persisted)route();});
 addEventListener('hashchange',route);
 route();
})();
