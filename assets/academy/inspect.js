'use strict';
// Подключается только при открытии практикума. Координаты привязаны к четырём учебным макетам.
(()=>{
 const exhibits={
  entry:{
   alt:'Проходная с турникетами. Рядом с проездом техники нанесена разметка, справа стоит знак места сбора.',
   steps:[
    ['Турникеты','У встречающего','У случайного прохожего','Тот, кто идёт следом, может направляться в другую зону.','M98 206H241V305H98Z'],
    ['Пересечение путей','По установленному пути','По примеру коллеги','Привычный для другого человека путь может пересекать проезд техники. На макете разметка заканчивается у газона. До перехода выясните, куда ведёт путь.','M357 318H525L550 377H335Z'],
    ['Место сбора','Уточнить по плану объекта','Выбрать дальний газон','Свободная площадка и назначенное место сбора могут не совпадать.','M630 208H717V287H630Z']
   ]
  },
  office:{
   alt:'Погрузчик рядом с разметкой у ограждения. Справа расположен упаковочный стол. Проверьте, где заканчивается переход.',
   steps:[
    ['Точка пересечения','Пути людей и техники','Только адрес стола','Переход упирается в ограждение. Посмотрите, не вынудит ли это человека идти по проезду.','M219 309L352 302L443 404L263 421Z'],
    ['Ограждение','Проверить разделение путей','Достаточно линии на плане','Линия на плане сама по себе не исключает встречу с погрузчиком. Убедитесь, что ограждение оставляет людям безопасный путь.','M309 168L479 284V397L306 252Z'],
    ['Пост упаковки','Проверить маршрут в смене','Сверить только дату в отчёте','Закрытая задача в отчёте не показывает, как люди реально подходят к столу.','M519 226L606 190L723 232V337L569 347Z']
   ]
  },
  workshop:{
   alt:'Робот внутри ограждения, спереди калитка, справа снаружи пульт. Видимая граница условна.',
   steps:[
    ['Контур ячейки','Свериться с инструкцией','Оценить по длине руки робота','Перспектива скрывает часть зоны движения. По картинке нельзя определить безопасное расстояние.','M42 365L40 126L216 14H558L675 112V358L602 464H107Z'],
    ['Калитка','Отложить пуск и сообщить','Положиться на блокировку','Наличие блокировки не заменяет исправное ограждение.','M325 241H612V453H325Z'],
    ['Остановленный механизм','Нет, дождаться специалистов','Да, если робот неподвижен','Остановка движения сама по себе не означает устранения опасной энергии.','M200 225L262 75L325 16L479 51L505 183L421 196L410 110L344 104L342 243Z']
   ]
  },
  locker:{
   alt:'Комплект на столе. Слева каска, в центре наушники и очки, справа перчатки. Снимок не подтверждает пригодность комплекта.',
   steps:[
    ['Перчатки','Сверить с опасностями работы','Оценить только внешний вид','Внешне похожие изделия могут защищать от разных воздействий. Необходимость перчаток зависит от работы.','M459 389L569 176L625 166L744 265L695 478L525 486Z'],
    ['Очки и наушники','Подобрать совместимую пару','Ослабить прижатие наушников','Щель у уплотнения может ухудшить защиту слуха. Обе требуемые защиты должны работать одновременно.','M316 293L295 137L330 57L421 20L520 64L535 166L492 291L429 313L443 424L361 459H174L149 366Z'],
    ['Каска','Уточнить порядок после удара','Хватит внешнего осмотра','Целая поверхность не исключает скрытых повреждений.','M25 219Q41 60 167 78Q264 84 288 228L328 286Q200 402 15 268Z']
   ]
  }
 };
 globalThis.academyExhibit=({area,id,stops,mix,lite,btn,esc,advance,related,picks})=>{
   const data=exhibits[id],card=area.querySelector('#framing'),stage=area.querySelector('.panorama');
   if(!data)return;
   const lessons={entry:[2,2,7],office:[6,6,11],workshop:[3,5,5],locker:[2,3,13]}[id];
   card.removeAttribute('role');
   const orders=stops.map(()=>mix([0,1]));
   const tray=document.createElement('div');
   tray.className='exhibit-tools';
   tray.innerHTML=btn('model','Макет','','aria-pressed="false"')+btn('plan','Схема','','aria-pressed="true"')+'<span role="status"></span>';
   stage.append(tray);
   const switcher=tray.querySelector('[data-do=model]'),plan=tray.querySelector('[data-do=plan]'),note=tray.querySelector('span');
   const model=document.createElement('div');
   model.className='exhibit';model.hidden=true;
   model.innerHTML=`<img width="756" height="504" alt="${esc(data.alt)}" draggable="false">
     <svg aria-hidden="true" viewBox="0 0 756 504">${data.steps.map((row,i)=>`<g data-trace="${i}" fill="none" stroke-linejoin="round"><path d="${row[4]}" pathLength="1"/><path d="${row[4]}" pathLength="1"/></g>`).join('')}</svg>
     ${data.steps.map(([name],i)=>btn('spot',String(i+1),'spot',`data-spot="${i}" title="${esc(name)}" aria-label="${i+1} · ${esc(name)}"`)).join('')}`;
   stage.prepend(model);
   const image=model.querySelector('img');
   let ready=false,want=false,enhancing=false;
   function view(on){
     want=on;
     if(on&&!ready){
       note.textContent='Загружаем…';
       if(!image.hasAttribute('src'))image.src='assets/academy/art/'+id+'-model.webp';
       return;
     }
     note.textContent=on?'Выберите точку':lite&&!ready?'Лёгкая схема':'';
     stage.classList.toggle('has-model',on);model.hidden=!on;
     switcher.setAttribute('aria-pressed',String(on));
     plan.setAttribute('aria-pressed',String(!on));
     if(on&&!enhancing){
       enhancing=true;
       // Макет и задания остаются рабочими и без дополнительного слоя.
       import('./model-effects.js?v=20261229.1').then(({enhance})=>{
         if(model.isConnected)enhance({area,stage,model,tray,image,id});
       }).catch(()=>{enhancing=false;});
     }
   }
   image.onload=()=>{ready=true;if(stage.isConnected)view(want);};
   image.onerror=()=>{
     image.removeAttribute('src');ready=false;view(false);note.textContent='Доступна схема';
   };
   switcher.onclick=()=>view(true);plan.onclick=()=>view(false);
   const targets=model.querySelectorAll('.spot');
   targets.forEach((b,k)=>b.onclick=()=>advance(k));
   const phase=()=>Number(area.dataset.frame);
   function feedback(){
     const k=phase(),pick=picks[k];
     const result=card.querySelector('.spot-feedback');
     card.querySelectorAll('[data-answer]').forEach(b=>b.setAttribute('aria-pressed',String(pick===Number(b.dataset.answer))));
     result.hidden=pick==null;
     if(pick==null)return;
     const why=pick===1?data.steps[k][3]+' ':'';
     result.innerHTML=`<b>${pick===0?'Верно':'Что важно учесть'}</b><p>${esc(why+stops[k][2])}</p>${related(lessons[k]-1,k)}`;
     result.dataset.right=String(pick===0);
   }
   function draw(k){
     targets.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)));
     card.innerHTML=`<b>${esc(stops[k][1])}</b><div class="spot-answers">${orders[k].map(p=>btn('try',esc(data.steps[k][p+1]),'',`data-answer="${p}"`)).join('')}</div>
       <div class="spot-feedback" role="status" hidden></div>`;
     card.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{picks[k]=Number(b.dataset.answer);feedback();});
     feedback();
   }
   draw(phase());view(!lite);
   return draw;
 };
})();
