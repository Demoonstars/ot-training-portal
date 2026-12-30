'use strict';
// Курс выбирается только из встроенного справочника. Координаты относятся к сцене, не к реальному объекту.
(()=>{
 const glyphs={
 gate:'M3 21V5l9-3 9 3v16M7 21V8h10v13M2 21h7m6 0h7M12 19v-8m-3 3 3-3 3 3',
 exit:'M2 20h5v-4h5v-4h5V8h5M3 11l8-8M4 3h7v7',
 beacon:'M12 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm-5.5-2a6 6 0 0 0 0 8m11-8a6 6 0 0 1 0 8M3.3 1.8a10 10 0 0 0 0 10.4m17.4 0a10 10 0 0 0 0-10.4M7 22l5-12 5 12m-8-4h6',
 layers:'M2 7l10-4 10 4-10 4ZM2 12l10 4 10-4M2 17l10 4 10-4',
 barriers:'M2 7h20v7H2zM5 14v7m14-7v7M3 21h4m10 0h4M3 14l5-7m1 7 5-7m1 7 5-7M5 4V3m14 1V3',
 chart:'M9 5H5a1 1 0 0 0-1 1v15h16V6a1 1 0 0 0-1-1h-4M9 3h6v4H9zM8 17v-3m4 3v-6m4 6v-4',
 pause:'M8 5v14m8-14v14',
 route:'M5 10a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm14 10a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM8 7h8a2.5 2.5 0 0 1 0 5H8a2.5 2.5 0 0 0 0 5h8',
 plan:'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 12l1.5 1.5L12 10m2 2h2m-8 5h8',
 shield:'M12 2l9 4v5c0 5-4 9-9 11-5-2-9-6-9-11V6Z M8 12l3 3 5-6',
 helmet:'M3 16a9 10 0 0 1 6-10m6 0a9 10 0 0 1 6 10M9 12V4h6v8M2 16h20v3H2z',
 people:'M9 11a4 4 0 1 1 .01 0M2 21v-2a7 5 0 0 1 14 0v2m1-17a4 4 0 0 1 0 7m1 4q4 1 4 6',
 stop:'M8 2h8l6 6v8l-6 6H8l-6-6V8ZM7 12h10',
 alert:'M12 3 1.5 21h21ZM12 10v4m0 3v.2',
 aid:'M8 7V4h8v3M3 7h18v13H3zm6 6h6m-3-3v6',
 eye:'M2 12Q12-4 22 12 12 28 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
 tools:'M4 3l4 4 3-3-2-2a6 6 0 0 1 5 8l7 7-4 4-7-7A6 6 0 0 1 4 3Zm13 14 1 1',
 clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-16v6l5 3',
 book:'M2 4l10 3 10-3v15l-10 2-10-2ZM12 7v14M6 9l2 .5',
 mask:'M6 8l6-3 6 3v9l-6 3-6-3ZM6 9Q-1 6 6 17M18 9q7-3 0 8M9 11h6m-6 3h6',
 ear:'M4 13V9a8 7 0 0 1 16 0v4M3 12h5v9H3zm13 0h5v9h-5z',
 glove:'M7 20 2 11Q2 8 5 10l2 3V5q2-3 3 0v5-7q2-2 3 0v7-6q2-2 3 0v7-4q2-2 3 0v8l-2 5zm0-3h10',
 boots:'M4 3h9v10l7 2q2 1 1 6H3Zm0 14h16m-7-6h-3m3-4h-3',
 fire:'M12 2q2 5-4 10l-2-4c-9 16 14 19 14 6 0-5-4-10-8-12Zm0 19q-4-2 1-7 4 7-1 7',
 call:'M7 3 3 5q0 12 16 16l2-5-6-3-2 2-4-4 2-2ZM15 7q2 0 2 2m-2-6q6 0 6 6',
 play:'M6 4v16l13-8Z',wide:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 medal:'M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2q0 7 5 6m11-6h4q0 7-5 6m-6 3v5m2-5v5M7 21h10',
 bolt:'M13 2 4 14h7l-1 8 10-13h-8Z',message:'M3 4h18v13H9l-6 4ZM7 9h10m-10 4h6'
 };
 const scenes={
 entry:['gate','Путь от проходной',['Вход','Вы пришли на объект впервые. У кого уточните разрешённый маршрут и правила прохода?','Остановитесь у входа и обратитесь к встречающему. Цвет дорожки на рисунке условный.'],['Переход','Коллега сокращает путь через проезд техники. Как поступите?','Останьтесь на установленном пути для пешеходов. Если проход закрыт, запросите безопасный обход.'],['Сбор','Как найти место сбора после эвакуации?','Заранее уточните место сбора и способ сообщить о себе. Его нельзя угадать по расположению проходной.']],
 office:['chart','Перенос участка',['Риск','Упаковку переносят ближе к складу. Что изменится?','Проверьте пересечение маршрутов людей и погрузчиков. Соберите наблюдения работников обеих смен.'],['Решение','На плане нарисовали новую линию. Достаточно ли этого?','Рассмотрите разделение потоков и физическую защиту. Закрепите исполнителя, срок и способ проверки меры.'],['Контроль','План закрыт. Как понять, помогла ли мера?','Проверьте движение на месте в часы пик. Если люди обходят защиту через проезд, оцените риск заново.']],
 workshop:['barriers','До запуска линии',['Граница','Где заканчивается опасная зона?','Уточните по документации и инструктажу. Дальность движения механизма по рисунку определить нельзя.'],['Ограждение','Калитка ограждения повреждена. Можно начать?','Не запускайте линию. Сообщите ответственному и действуйте по установленному порядку. Не обходите блокировку.'],['Остановка','Движение прекратилось. Можно войти за застрявшей деталью?','Нет. Сохраняется риск повторного пуска и остаточной энергии. Устранение поручают уполномоченным работникам.']],
 locker:['helmet','Комплект на смену',['Назначение','Весь ли комплект подходит для вашей задачи?','Сопоставьте опасности и выданные средства с требованиями к работе и маркировкой. Фото пригодность не подтверждает.'],['Посадка','Дужки очков мешают плотной посадке наушников. Что изменить?','Сообщите о несовместимости до начала работы. Нужен совместимый комплект, сохраняющий защиту глаз и слуха.'],['Состояние','После удара на каске нет трещин. Достаточно ли осмотра?','Не используйте её до решения по установленному порядку и указаниям изготовителя. Повреждение может быть скрытым.']],
 alarm:['fire','Признаки горения',['Признак','Чувствуете гарь без открытого пламени. Ждать?','Не ждите появления огня. Сообщите о признаках пожара в пожарную охрану с безопасного места.'],['Вызов','Что сказать диспетчеру 101 или 112?','Назовите объект, адрес, место пожара и свою фамилию. Скажите, есть ли угроза людям.'],['Выход','Можно ли задержаться, чтобы найти источник?','Не подвергайте себя опасности. Предупредите людей и эвакуируйтесь безопасным путём.']],
 stairs:['exit','Проверка выхода',['Дверь','Выход перекрыт при доставке. Что сделать до пожара?','Сообщите ответственному, добейтесь освобождения выхода. Не ждите тревоги.'],['Маршрут','По основному пути распространяется дым.','Не входите в дым. Следуйте по доступному безопасному пути эвакуации согласно указаниям на объекте.'],['Помощь','Безопасного выхода нет.','Сообщите 112 точное местоположение и что выход отрезан. Защититесь от дыма и выполняйте указания диспетчера.']],
 radio:['beacon','Сигнал в городе',['Сирена','Слышна сирена. Что она сообщает?','Она привлекает внимание. Получите официальное сообщение через доступные каналы оповещения.'],['Адрес','В чате переслали оповещение без даты.','Проверьте территорию, время и источник по официальному каналу. Не распространяйте непроверенное сообщение.'],['Указание','Сообщение относится к вашему району.','Выполните полученные указания. Решение об укрытии или эвакуации зависит от обстановки.']],
 shelter:['shield','Внутри здания',['Окно','Снаружи громкий шум. Вы у стекла.','Отойдите от окон. Не задерживайтесь ради съёмки, выполните местные указания по укрытию.'],['Связь','Замечена опасность. Куда обратиться?','Из безопасного места сообщите 112 место и то, что наблюдали. Не идите уточнять детали.'],['Находка','После отбоя на пути лежит обломок.','Не подходите и не трогайте. Предупредите окружающих и сообщите 112 с безопасного расстояния.']],
 kit:['aid','Помощь на месте',['Обстановка','Человек лежит рядом с повреждённым кабелем.','Остановитесь вне опасной зоны. Не прикасайтесь к человеку и кабелю. Предупредите людей, вызовите 112.'],['Помощник','Вы на безопасном месте с коллегой.','Чётко распределите действия. Поручите конкретному человеку вызов 112 и попросите подтвердить вызов.'],['Средства','Где искать аптечку?','До происшествия выясните её место и доступность. При необходимости попросите помощника принести её.']],
 linen:['layers','Маршрут белья',['Комплект','Чистое бельё ждёт развоза.','Сверьте условия хранения. Защитите чистый комплект от контакта с использованным.'],['Сбор','Куда поставить использованное бельё?','Используйте предусмотренную для него тару и маршрут. Исключите контакт с чистым бельём.'],['Пересечение','Чистую стопку положили на использованное бельё.','Не выдавайте её как чистую. Отделите и сообщите ответственному для обработки по принятой процедуре.']],
 mentor:['people','Обучение в паре',['Цель','Новичок кивает при объяснении.','Уточните, что он должен показать и когда обязан остановиться. Попросите повторить цель своими словами.'],['Показ','Приём кажется привычным.','Объясните важные решения и опасности во время разрешённого показа. Сохраните все защитные меры.'],['Проверка','Ученик объяснил шаги. Этого достаточно?','Проверьте навык в разрешённых условиях с необходимым наблюдением. Самостоятельный допуск оформляют отдельно.']],
 dialogue:['message','Разговор с коллегой',['Факт','«Вы всегда задерживаете смену». Что услышит коллега?','Замените обобщение наблюдаемым фактом. Например, сегодня передача началась на десять минут позже.'],['Запрос','Как понять причину задержки?','Задайте открытый вопрос и выслушайте ответ. Договоритесь о конкретном следующем шаге.'],['Граница','Вместо обсуждения звучит угроза.','Прекратите разговор, отойдите в безопасное место и обратитесь за помощью по правилам объекта.']]
 };
 const picture=(t,small=false)=>`<img class="artwork" sizes="(max-width: 600px) 100vw, min(93vw, 1216px)" data-scene="${t.scene}" alt="" width="${small?440:1600}" height="${small?246:668}" ${small?'loading="lazy" data-small':'fetchpriority="high"'} decoding="async">`;
 const assets=root=>{
   const winter=document.documentElement.dataset.winter==='yes';
   root.querySelectorAll('img[data-scene]').forEach(img=>{
     if(img.closest('#hint[hidden]'))return;
     const tiny=img.hasAttribute('data-small'),compact=document.documentElement.classList.contains('lite')&&matchMedia('(max-width:600px)').matches,path='assets/academy/art/'+img.dataset.scene+(winter?'-w':'');
     if(img.dataset.loaded===path)return;
     img.dataset.loaded=path;img.hidden=false;
     img.onerror=()=>{
       if(img.getAttribute('src')===path+'-t.webp'){img.hidden=true;return;}
       img.removeAttribute('srcset');img.src=path+'-t.webp';
     };
     if(!tiny&&!document.documentElement.classList.contains('lite'))img.srcset=path+'-s.webp 760w, '+path+'.webp 1600w';
     img.src=path+(compact?'-l.avif':tiny?'-t.webp':'-s.webp');
   });
 };
 // Загружаем графику только для видимой сцены. Для тренировки остаются статические обложки.
 const media=matchMedia('(prefers-reduced-motion: reduce)'),scripts=new Map(),times=new WeakMap();
 function part(name){
   if(!['atmosphere','works','vignettes','cinema'].includes(name))return Promise.reject();
   if(!scripts.has(name))scripts.set(name,new Promise((ok,fail)=>{
     const script=document.createElement('script');
     script.src='assets/academy/'+name+'.js?v=20261229.9';script.fetchPriority='low';
     script.onload=ok;script.onerror=()=>{scripts.delete(name);script.remove();fail();};
     document.head.append(script);
   }));
   return scripts.get(name);
 }
 const html=document.documentElement;
 const reduced=()=>media.matches||html.classList.contains('lite');
 const stopped=()=>reduced()||html.dataset.still==='yes';
 const season=()=>html.dataset.winter==='yes';
 let tidy=()=>{};
 function animate(canvas,img,mode){
   if(!canvas||!img||stopped()||!('IntersectionObserver' in window))return ()=>{};
   const scene=img.dataset.scene,winter=season(),work=['entry','office','workshop','locker'].includes(scene);
   const mini=mode==='card',short=mode==='chapter',stage=canvas.parentElement;
   let alive=true,shown=false,loading=false,stop=()=>{},player=null;
   const update=()=>{
     if(!alive)return;
     const visible=shown&&!stopped()&&!document.hidden&&canvas.isConnected&&!img.hidden;
     if(player){player.active(visible);return;}
     if(!visible||loading||!img.complete||!img.naturalWidth)return;
     loading=true;
     Promise.all([part('atmosphere'),part(work?'works':'vignettes'),img.decode?.()]).then(()=>{
       if(!alive||!canvas.isConnected)return;
       const create=work?globalThis.academyWorks:globalThis.academyVignettes;
       player=globalThis.academyAtmosphere({canvas,img,scene,winter,mini,short,stage,create,times});
       update();
     }).catch(()=>{loading=false;});
   };
   const io=new IntersectionObserver(([entry])=>{shown=entry.isIntersecting;update();});
   io.observe(canvas);img.addEventListener('load',update);img.addEventListener('error',update);
   document.addEventListener('visibilitychange',update);
   stop=()=>{
     alive=false;io.disconnect();img.removeEventListener('load',update);img.removeEventListener('error',update);
     document.removeEventListener('visibilitychange',update);
     player?.destroy();
   };
   return stop;
 }
 function directory(root){
   // Один активный фрагмент на весь каталог, по намерению читателя.
   let selected,finish=()=>{};
   function off(){finish();selected=null;finish=()=>{};}
   function on(e){
     const card=e.target.closest?.('.subject,.small-sub');
     if(!card||selected===card||e.pointerType==='touch'||!card.querySelector('img'))return;
     off();selected=card;
     const host=card.querySelector('.visual')||card;
     const canvas=document.createElement('canvas');
     canvas.className='card-light';canvas.setAttribute('aria-hidden','true');
     host.querySelector('img').after(canvas);
     const cancel=animate(canvas,host.querySelector('img'),'card');
     finish=()=>{cancel();canvas.remove();};
   }
   function leave(e){if(selected&&!selected.contains(e.relatedTarget))off();}
   root.addEventListener('pointerover',on);root.addEventListener('pointerout',leave);
   root.addEventListener('focusin',on);root.addEventListener('focusout',leave);
   return ()=>{off();root.removeEventListener('pointerover',on);root.removeEventListener('pointerout',leave);
     root.removeEventListener('focusin',on);root.removeEventListener('focusout',leave);};
 }
 function mount(root){
   tidy();tidy=()=>{};
   assets(root);
   root.querySelectorAll('[data-do=still]').forEach(b=>{
     b.hidden=reduced();b.setAttribute('aria-pressed',String(stopped()));
     b.title=stopped()?'Включить анимацию':'Приостановить анимацию';
     b.setAttribute('aria-label',b.title);b.querySelector('path').setAttribute('d',stopped()?glyphs.play:glyphs.pause);
   });
   const screen=root.querySelector('dialog.cinema[open],dialog.volume[open]')||root;
   const reel=screen.querySelector('.reel');if(reel)reel.hidden=stopped();
   for(const cv of root.querySelectorAll('canvas.weather,canvas.chapter-light')){
     if(cv.dataset.season!==String(season())||reduced()){
       cv.width=1;cv.height=1;cv.dataset.season=String(season());
     }
   }
   if(stopped())return;
   if(screen.querySelector('.subjects')){tidy=directory(screen);return;}
   const hero=screen.querySelector('.weather');
   if(hero){tidy=animate(hero,hero.parentElement.querySelector('.artwork'),'hero');return;}
   const chapter=screen.querySelector('.lesson .chapter');
   if(chapter){
     const cv=document.createElement('canvas');cv.className='chapter-light';cv.setAttribute('aria-hidden','true');chapter.querySelector('.artwork').after(cv);
     const cancel=animate(cv,chapter.querySelector('.artwork'),'chapter');
     tidy=()=>{cancel();cv.remove();};
   }
 }
 media.addEventListener?.('change',()=>mount(document));
 addEventListener('pagehide',()=>tidy());
 addEventListener('pageshow',e=>{if(e.persisted)mount(document);});
 globalThis.academyStudio={scenes,glyphs,picture,mount,assets,part};
})();
