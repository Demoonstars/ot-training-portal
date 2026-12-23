'use strict';
// Наглядные сравнения загружаются только в уроках и при быстром повторении.
// Схемы поясняют один признак. Это не рабочие чертежи и не инструкции по монтажу.
const shiftScenes=(()=>{
  // Учебный пример, решение, альтернативный вариант, объяснение и код связанного разбора, если он есть.
  // Они не меняют экзаменационный банк, балл и историю ошибок.
  const cases=[
    ['У инженера с высшим техническим образованием по машиностроению один месяц стажа во II группе. Минимальный срок уже прошёл?','Нужен ещё месяц','Месяца достаточно','Его профиль не даёт сокращённого срока. Для этой графы минимум два месяца во II группе. После этого ещё нужна проверка знаний.','K3'],
    ['Дежурный с III группой заметил неисправность во время осмотра. Можно сразу перейти к ремонту на основании права осмотра?','Нет, осмотр нужно отделить от ремонта','Да, если это свой щит','Во время осмотра выполнять работы запрещено. О дефекте сообщают в установленном порядке. Ремонт требует собственного основания и подготовки.',null],
    ['Обычный наряд уже продлили на три дня. Можно ещё раз продлить его на оставшиеся двенадцать?','Нет, продление уже использовано','Да, в сумме будет пятнадцать','Важны одновременно два ограничения. Допускается только одно продление, максимум на 15 календарных дней.','K22'],
    ['Бригада перешла из РУ на воздушную линию. Напряжение осталось 400 В. Для проверки отсутствия напряжения хватит одного оперативного работника с III группой?','Нужны двое с III группой','Одного с III группой достаточно','400 В и 0,4 кВ — одно напряжение. Изменилось место. Для ВЛ до 1000 В нужны два работника с III группой.','K38'],
    ['Работа по наряду со снятием напряжения продолжится завтра. Можно убрать ограждения вместе с инструментом?','Ограждения оставить','Снять до следующего допуска','Смена закончилась, но работа ещё нет. Бригаду удаляют. Для этого случая плакаты, ограждения, флажки и заземления сохраняют.','K48'],
    ['Впереди лежит оборванный провод. Искр нет. С безопасного места видно, что в эту сторону идёт прохожий. Что сделать?','Окликнуть его и вызвать 112 из безопасного места','Подойти, чтобы показать место обрыва','Отсутствие искр ничего не говорит об отсутствии напряжения. Предупреждайте на расстоянии. Не подходите сами и не позволяйте другим приближаться.',null],
    ['Место безопасно. У взрослого во время СЛР восстановилось нормальное дыхание, но сознания нет. Повороту ничто не мешает. Что дальше?','Прекратить компрессии, повернуть на бок и контролировать дыхание','Продолжать компрессии до появления сознания','При восстановлении нормального дыхания поддерживайте проходимость дыхательных путей и наблюдайте до прибытия помощи. Если нормальное дыхание исчезло, вновь начните СЛР. Следуйте указаниям диспетчера.','M10'],
    ['Оперативный работник осваивает новую должность. Стажировка закончена, знания проверены. Ему запланировали десять смен дублирования. Достаточно?','Нужно ещё минимум две смены','Да, это больше двух смен','Две смены — нижняя граница стажировки на каждом месте. Для дублирования по новой должности минимум двенадцать рабочих смен.',null],
    ['В комиссии организации пять человек. На заседание пришли трое, но среди них нет ни председателя, ни заместителя. Можно проводить проверку?','Нет, нужен председатель или заместитель','Да, трое присутствуют','Три человека — минимум, но важен и состав. Нужен председатель или его заместитель. При присвоении группы дополнительно проверяют квалификацию по п. 58.',null],
    ['В плане для оперативного персонала есть учебная противопожарная тренировка раз в полгода. Как исправить интервал?','Запланировать раз в три календарных месяца','Оставить полугодовой интервал','Раз в шесть календарных месяцев проводят контрольную тренировку. Для учебной интервал вдвое короче.',null],
    ['У организации один источник питания, 400 В и производственное оборудование. Суммарная максимальная мощность ровно 150 кВт. Превышен ли предел по мощности?','Нет, 150 кВт входит в предел','Да, нужно строго меньше','Правило допускает до 150 кВт включительно. Условия по источнику и напряжению проверяют отдельно. Ответственность сама собой не переходит.','E5'],
    ['У ответственного за электрохозяйство только схемы своего цеха. У организации есть и другие установки. Этого комплекта достаточно?','Нужны все схемы и производственные инструкции','Достаточно комплекта цеха','Полный комплект должен находиться у ответственного. Вопрос об объёме трудовых функций относится к рабочему месту персонала.','E41'],
    ['Два питающих кабеля отходят от одной общей шины. При отказе этой шины оба теряют питание. Подтверждена ли независимость?','Нет, есть общая причина потери питания','Да, кабели разные','Проверьте, сохранится ли питание от другого источника при отказе первого. Два кабеля сами по себе независимость не обеспечивают.','U20'],
    ['На первой части пути функции совмещены в PEN, дальше идут отдельные N и PE. Как называется такая система?','TN-C-S','TN-S','В TN-S разделение сохраняется от источника на всём пути. Если раньше был совмещённый участок, обе буквы C и S остаются в обозначении.','U24'],
    ['Медный PE проложен отдельно, вне кабеля и общей оболочки, без механической защиты. Подходит ли сечение 2,5 мм² по нижней границе п. 1.7.127?','Нет, минимум 4 мм²','Да, проводник медный','Для 2,5 мм² в этих условиях нужна механическая защита. Обычная изоляция жилы сама по себе её не подтверждает. Проектный расчёт проверяют отдельно.','U49'],
    ['От кабеля непосредственно в земле до фундамента оставили 50 см в свету. Сколько не хватает до 0,6 м?','10 см','Зазор достаточен','0,6 м — это 60 см. Вычитаем 50 и получаем 10 см. Значение 0,5 м между группами кабелей в разных траншеях здесь не применяется.','U65'],
    ['Автомат аварийного освещения на станции проверяют каждый месяц, но только ночью. Выполнены ли оба условия?','Нет, проверять нужно в дневное время','Да, достаточно частоты раз в месяц','Пункт 637 отдельно указывает время суток для проверки действия автомата. Испытание при отключении рабочего света имеет свой график.','S12'],
    ['Дрель работала нормально, но теперь у ввода кабеля повреждена изоляция. Можно закончить последнее отверстие?','Немедленно прекратить работу','Завершить короткую операцию','При неисправности работу сразу прекращают. Исключите повторное использование, сообщите о дефекте. Пользователь сам не разбирает и не ремонтирует инструмент.','O90'],
    ['У сварщика III группа, но он не относится к электротехническому персоналу потребителя, на балансе которого находится установка. Можно поручить ему разборное присоединение?','Нет, одной группы недостаточно','Да, III группы достаточно','Важны и группа, и категория, и принадлежность к персоналу того потребителя, на чьём балансе установка. Это относится также к отсоединению и наблюдению за исправностью.','E73'],
    ['Член бригады с III группой имеет право работать под напряжением до 1000 В. Можно по общему правилу назначить его производителем этих работ?','Нет, для производителя нужна как минимум IV','Да, право на работу уже есть','Пункт 38.23 различает требования к члену бригады и к руководящим ролям. Исключения по пп. 38.88 и 38.89 в задаче не рассматриваются.','O85']
  ];
  const pearl='#f4faff',frost='#b8d5ed',gold='#ffd078',mint='#72e0bc',ice='#6dc9ff',red='#ff9679';
  const dim='#34516d',base='#0b2138',bronze='url(#scBrass)',alloy='url(#scAlloy)',copper='url(#scCu)';
  const many=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('');
  // Локальные координаты не зависят от общего сброса transform в режиме без анимации.
  const group=(x,y,s,content)=>`<svg x="${x}" y="${y}" width="${100*s}" height="${100*s}" viewBox="0 0 100 100" overflow="visible">${content}</svg>`;
  const text=(x,y,t,c=pearl,size=16,weight=640,anchor='middle')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}">${t}</text>`;
  const box=(x,y,w,h,r=8,fill=base,stroke=dim)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const dot=(x,y,r,c,stroke='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}"/>`;
  const line=(d,c=frost,w=2,fill='none')=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const trace=(d,c=gold,w=3)=>`<path class="trace3" pathLength="100" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const stamp=(x,y,w,t,c=gold)=>box(x-w/2,y-15,w,30,8,base,c)+text(x,y+5,t,c,15);
  const defs=`<defs>
    <linearGradient id="scBrass" x1="0" x2=".15" y1="0" y2="1"><stop stop-color="#fff3bd"/><stop offset=".35" stop-color="#ffce73"/><stop offset="1" stop-color="#dd872b"/></linearGradient>
    <linearGradient id="scAlloy" x2="1" y2=".5"><stop stop-color="#597891"/><stop offset=".35" stop-color="#d6e5e9"/><stop offset=".65" stop-color="#a1b5c3"/><stop offset="1" stop-color="#57738d"/></linearGradient>
    <radialGradient id="scCu" cx=".28" cy=".2" r=".9"><stop stop-color="#ffe2b2"/><stop offset=".35" stop-color="#eda564"/><stop offset=".9" stop-color="#ac4f2a"/><stop offset="1" stop-color="#702e16"/></radialGradient>
    <radialGradient id="scField"><stop stop-color="#ff9262" stop-opacity=".58"/><stop offset="1" stop-color="#f49340" stop-opacity="0"/></radialGradient>
    <pattern id="scBand" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path fill="#f3cf54" d="M0 0h12v12H0z"/><path fill="#167c61" d="M0 0h6v12H0z"/></pattern>
    <pattern id="scSoil" width="28" height="22" patternUnits="userSpaceOnUse"><path fill="#3c3540" d="M0 0h28v22H0z"/><path stroke="#796050" d="M2 5l4-2m10 11h6m-20 1 3 2M21 0l2 3"/></pattern>
  </defs>`;
  const helm=(x,y,s=1,c=bronze)=>group(x,y,s,
    line('M-25 7v-4a25 25 0 0 1 50 0v4z','#ffd88e',1,c)+
    box(-6,-24,12,24,4,c,'#9b6829')+box(-29,4,58,8,3,c,'#e1a653')+
    line('M-17 1v-5m34 5v-5','#af6a26',2)+line('M-22 14q22 9 44 0',gold,2));
  function idPass(name,min,mark){
    return box(24,22,292,127,13,'#15344f','#7593aa')+box(29,27,282,117,10,'none',dim)+
      box(144,16,52,13,5,alloy)+box(154,20,32,5,3,base)+
      box(42,43,76,83,10,base)+helm(80,82,.99)+
      text(210,60,name,frost,15)+text(210,98,min,gold,32,760)+text(210,123,mark,pearl,15);
  }
  function blocks(n,amt,x,y,width,h,interval=false){
    const step=width/n;
    return many(n,j=>{
      const active=interval?(j+1)%amt===0:j<amt;
      return box(x+step*j,y,step-4,h,4,active?bronze:'#1c3854',active?gold:dim);
    });
  }
  function timeline(alt){
    const x=alt?232:145;
    return text(170,30,'Минимальный стаж во II группе',frost,16)+
      line('M53 88H290',dim,6)+trace('M53 88H'+x,gold,6)+
      [53,145,232,290].map((p,j)=>dot(p,88,p===x?11:6,p<=x?gold:dim)+text(p,122,['Старт','1 мес.','2 мес.',''][j],p===x?gold:frost,15)).join('')+
      line('M284 82l7 6-7 6',frost)+stamp(x,57,104,'Минимум')+
      text(170,155,'Дальше — проверка знаний',pearl,16);
  }
  function permit(alt){
    return box(23,16,294,138,12,'#0e2842','#6789a3')+box(23,16,294,38,10,'#234463','#6789a3')+
      [49,291].map(x=>box(x-4,9,8,17,4,alloy)).join('')+
      text(170,41,alt?'Работа под напряжением':'Со снятием напряжения',pearl,16)+
      blocks(15,alt?1:15,39,68,266,25)+text(170,121,alt?'1 день или смена':'До 15 календарных дней',gold,18)+
      text(170,142,alt?'Дальше нужен новый наряд':'Считают со дня начала работы',frost,14);
  }
  function inspect(alt){
    const linePole=line('M73 135l7-108h6l6 108z',frost,1.5,alloy)+
      line('M42 43h83M52 56h63',frost,4)+[45,66,100,122].map(x=>box(x-4,30,8,11,3,bronze,gold)).join('')+
      line('M3 36l42-4m-18 25 39-25m34 0 50 11m-28-11 38 1',gold,1.5);
    const cabinet=box(46,27,75,107,6,'#45627d',frost)+box(51,32,65,95,3,base,alloy)+
      [0,1,2].map(n=>line('M62 '+(43+n*5)+'h43','#72899b',2)).join('')+
      line('M84 67l-15 26h30z',gold,2,bronze)+line('M85 74l-4 7h6l-4 7',base,2.4)+line('M106 78v20',frost,3);
    return (alt?linePole:cabinet)+line('M32 135h103',dim,3)+text(83,156,alt?'ВЛ · 400 В':'РУ · 400 В',frost,15)+
      trace('M147 87h30l-6-6m6 6-6 6')+
      many(alt?2:1,j=>{
        const x=alt?218+j*68:251;
        return helm(x,69,.9)+text(x,114,'III',gold,23);
      })+text(252,148,alt?'Два работника':'Один работник',pearl,16);
  }
  function breakTime(alt){
    const symbol=alt?line('M61 35a25 25 0 1 0 24 30A23 23 0 0 1 61 35Z',frost,2,alloy):
      dot(61,62,18,bronze)+many(8,n=>{
        const x=Math.cos(n*Math.PI/4),y=Math.sin(n*Math.PI/4);
        return line(`M${61+26*x} ${62+26*y}l${7*x} ${7*y}`,gold,3);
      });
    return symbol+text(61,120,alt?'Смена':'Обед',gold,17)+
      trace('M108 74h32l-7-7m7 7-7 7')+
      box(157,27,166,107,11,'#173750','#4d7291')+
      text(240,55,'Бригада вышла',frost,16)+line('M177 70h126',dim)+
      text(240,94,alt?'Ограждения':'С производителем',pearl,16)+
      text(240,116,alt?'остаются':'или наблюдающим',gold,16);
  }
  function wire(alt){
    const x=alt?163:266;
    return dot(60,77,125,'url(#scField)')+
      [16,34,55,80,110].map((r,j)=>dot(60,77,r,'none',['#ffbd79','#e7a260','#c28051','#916347','#68554b'][j])).join('')+
      line('M-3 15Q29 19 35 48T60 77','#091728',8)+line('M-3 13Q29 17 35 46T60 75',alloy,4)+dot(60,77,6,copper,gold)+
      text(61,116,'Контакт',pearl,14)+
      (alt?trace('M191 74h95l-10-10m10 10-10 10',mint,4):line('M208 43v59',red,5)+dot(208,74,16,red)+line('M199 74h18',base,5))+
      [0,1].map(j=>group(x,62+j*23,.82,box(-17,-8,34,16,7,pearl,frost)+line('M-7-6v12',base,2))).join('')+
      text(243,28,alt?'Стопы вместе':'Стойте в стороне',alt?mint:gold,16)+
      text(239,116,alt?'Мелкие шаги':'Не подходите',pearl,15)+
      text(170,154,'Схема условная, без масштаба',frost,14);
  }
  function breathing(alt){
    const active=alt?243:97;
    return stamp(170,27,211,'Сознания нет')+
      line('M170 43V58H97V80M170 58h73v22',dim,3)+trace('M170 43V58H'+active+'V80',alt?gold:mint)+
      [97,243].map((x,j)=>{
        const on=j===+alt,c=on?(alt?gold:mint):frost;
        return box(x-68,79,136,54,10,on?'#183d51':base,on?c:dim)+
          text(x,100,j?'Нормального':'Дышит',c,15)+text(x,120,j?'дыхания нет':'нормально',c,15);
      }).join('')+text(170,156,'В обоих случаях вызовите 112',pearl,16);
  }
  function stages(alt){
    const labels=['Стажировка','Проверка','Дублирование'];
    return line('M54 49H284',dim,4)+trace('M54 49H'+(alt?284:72),gold,4)+
      [54,162,284].map((x,j)=>{
        const on=j===(alt?2:0);
        return dot(x,49,20,on?bronze:base,on?gold:dim)+text(x,55,String(j+1),on?base:frost,18)+text(x,93,labels[j],on?gold:frost,14);
      }).join('')+stamp(170,133,alt?214:250,alt?'От 12 рабочих смен':'2–14 рабочих дней (смен)');
  }
  function commission(alt){
    return text(170,30,alt?'Минимум на заседании':'Минимум в составе',frost,16)+
      many(5,j=>{
        const on=!alt||j<3,x=50+60*j,c=on?(j?ice:gold):'#4e6882';
        return dot(x,70,12,on?(j?'#214f72':bronze):base,c)+
          line(`M${x-21} 109v-6a21 15 0 0 1 42 0v6z`,c,2,on?(j?'#214f72':bronze):base);
      })+text(170,137,alt?'3 человека':'5 человек',gold,19)+
      text(170,158,alt?'Председатель или заместитель обязателен':'Председатель и заместитель входят',frost,14);
  }
  function calendar(alt){
    const step=alt?6:3;
    return text(170,28,'Пример графика на год',pearl,16)+
      many(12,j=>{
        const x=43+(j%6)*51,y=j<6?60:102,on=(j+1)%step===0;
        return box(x-22,y-18,44,35,7,on?bronze:base,on?gold:dim)+text(x,y+5,['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'][j],on?base:frost,15);
      })+text(170,152,alt?'Раз в 6 календарных месяцев':'Раз в 3 календарных месяца',gold,16);
  }
  function power(alt){
    const sources=alt?[47,115]:[81];
    return box(200,36,124,94,12,'#15344f',alt?red:mint)+text(262,65,'Юрлицо',frost,15)+
      text(262,94,'120 кВт',gold,22)+text(262,117,'400 В',pearl,15)+
      sources.map((y,j)=>box(13,y-22,114,44,10,base,dim)+text(70,y+5,'Источник '+(j+1),pearl,15)+
        trace(`M128 ${y}H163V${alt?62+42*j:81}H198`,j?red:ice)).join('')+
      text(170,157,alt?'Уже два источника':'Один источник питания',alt?red:mint,16);
  }
  function papers(alt){
    const page=(x,y,n)=>group(x,y,1,box(0,0,66,79,6,'#e1e9ed',frost)+box(10,11,45,6,2,'#34516a','none')+
      (n%2===0?line('M11 33h18v13h19V30m-21 17v15h22',base,2)+dot(13,33,3,base)+dot(48,30,3,base):many(5,j=>line(`M11 ${28+j*8}h${j===4?25:44}`,'#425f76',2))));
    return many(alt?2:4,j=>page(18+j*(alt?19:14),26+j*(alt?15:9),j))+
      trace('M148 81h32l-7-7m7 7-7 7')+
      text(253,53,alt?'Рабочее место':'Ответственный',gold,16)+
      box(191,67,133,57,9,'#193d56',dim)+text(257,90,alt?'По трудовым':'Полный',pearl,16)+
      text(257,111,alt?'функциям':'комплект',pearl,16)+text(170,156,'Схемы и производственные инструкции',frost,14);
  }
  function reserve(alt){
    const nodes=alt?[36,84,132]:[53,115];
    return nodes.map((y,j)=>box(13,y-18,122,36,8,base,j===2?gold:ice)+text(74,y+5,'Источник '+(j+1),j===2?gold:pearl,15)+
      trace(`M136 ${y}H${163+j*8}V${alt?58+26*j:69+30*j}H213`,j===2?gold:ice)).join('')+
      box(214,35,114,98,12,'#183b55',frost)+
      text(271,70,alt?'Особая':'I категория',pearl,16)+text(271,93,alt?'группа I':'',pearl,16)+
      text(271,116,alt?'3 источника':'2 источника',gold,15);
  }
  function conductor(alt){
    const core=(y,name,desc,color)=>box(11,y-15,52,30,7,'#162f46','#64869e')+text(37,y+5,name,pearl,16)+
      line(`M75 ${y}H309`,'#071522',15)+trace(`M75 ${y}H309`,color,10)+
      [75,309].map(x=>dot(x,y,7,copper,'#f8cea4')).join('')+text(192,y-15,desc,frost,15);
    return text(170,23,'От источника до приёмника',pearl,15)+
      (alt?core(75,'N','Рабочая функция',ice)+core(132,'PE','Защитная функция','url(#scBand)'):
        core(101,'PEN','Обе функции вместе',gold))+
      text(170,162,'Показаны только функции N и PE',frost,14);
  }
  function sectionPE(alt){
    const r=alt?33:26;
    return dot(86,82,61,'#183049','#426079')+
      (alt?'':dot(86,82,53,alloy)+dot(86,82,46,'#0e2031'))+
      dot(86,82,r+9,'url(#scBand)','#f9de8d')+dot(86,82,r,copper,'#f4af77')+
      dot(86,82,r*.32,copper,'#904222')+many(6,n=>dot(86+r*.65*Math.cos(n*Math.PI/3),82+r*.65*Math.sin(n*Math.PI/3),r*.32,copper,'#904222'))+
      text(240,51,'Медный PE',frost,16)+text(240,89,alt?'4 мм²':'2,5 мм²',gold,30,780)+
      text(240,115,'Нижняя граница',pearl,15)+text(170,160,alt?'Без механической защиты':'С механической защитой',frost,15);
  }
  function trench(alt){
    const cable=x=>dot(x,106,17,'#0a1422','#879caf')+dot(x,106,13,'#445166')+
      [[-5,-3],[5,-3],[0,6]].map(([dx,dy])=>dot(x+dx,106+dy,4.7,copper,'#d08d62')).join('');
    return box(4,73,332,73,4,'url(#scSoil)','none')+line('M5 73H335','#b59666',3)+
      (alt?box(241,40,81,92,3,'#63798a',frost)+many(6,j=>line(`M247 ${51+j*13}h69`,'#9bafbf',1.5)):
        cable(258)+cable(295))+
      cable(45)+cable(82)+
      line('M99 35v78M241 35v78',pearl,1.5)+trace('M100 48h140M108 42l-8 6 8 6M232 42l8 6-8 6',alt?red:mint,2.5)+
      text(170,31,'0,5 м',alt?red:mint,21,750)+
      text(55,163,'Кабели',frost,15)+text(270,163,alt?'Фундамент':'Кабели',frost,15);
  }
  function lamps(alt){
    const fixture=(x,on,name)=>group(x,0,1,
      (on?line('M-46 60l-20 66H66L46 60','none',0,'url(#scField)'):'')+
      line('M-34 40V26H34V40',frost,3)+box(-52,39,104,26,6,alloy)+
      box(-46,48,92,12,4,on?'#fff5cd':base,on?gold:dim)+
      many(5,j=>dot(-36+j*18,54,3,on?'#ffbf4a':dim))+
      text(0,94,name,on?gold:frost,15)+text(0,116,on?'Включён':'Отключён',pearl,15));
    return (alt?fixture(86,false,'Рабочий свет'):box(60,22,58,66,8,alloy)+box(73,35,32,38,5,base)+
      box(75,38,28,15,4,bronze)+text(89,114,'Автомат',pearl,15))+
      fixture(246,true,'Аварийный')+text(170,154,alt?'Проверка при потере рабочего света':'Проверка автомата днём',frost,15);
  }
  function cord(alt){
    const wire='M-5 80H88Q150 80 184 90T350 80';
    return line(wire,'#030e18',31)+line(wire,'#49647c',27)+line(wire,'#182937',20)+
      box(15,53,43,54,11,bronze,gold)+many(3,j=>box(57+j*9,61+j,8,38-j*2,3,alloy))+
      dot(186,86,57,base,alt?mint:red)+line('M134 86H238','#354e64',40)+line('M135 86H237','#102030',31)+
      line('M141 75H231','#5b768f',3)+
      (alt?trace('M172 85l11 11 19-24',mint,4):line('M169 66l8 13-7 11 10 16 15-6-4-10 9-9-9-15',red,1.8,copper)+line('M180 70l8 29M187 72l4 15','#ffc891',2))+
      text(170,21,'Внешний осмотр шнура',pearl,16)+text(170,162,alt?'Другие проверки обязательны':'Повреждение изоляции',alt?mint:red,16);
  }
  function welding(alt){
    return line('M35 135h102',dim,3)+box(31,53,112,78,10,alloy)+line('M64 52V36h45v16',frost,7)+
      box(39,60,78,64,5,base)+dot(59,79,11,bronze)+line('M59 79l5-6',base,2)+
      many(4,j=>line(`M82 ${69+j*6}h24`,frost,2))+
      dot(56,107,9,'#932e1f',red)+dot(94,107,9,'#10151f',frost)+
      stamp(241,48,158,alt?'Электроперсонал':'Сварщик',alt?mint:red)+text(241,98,alt?'от III':'II',alt?mint:red,29,770)+
      text(241,125,alt?'Нужны права':'Недостаточно',pearl,15)+text(170,156,'Разборное присоединение',frost,15);
  }
  const pictures=[timeline,
    v=>idPass(v?'Инженер':'Дежурный',v?'от IV':'от III','Осмотр · 400 В'),
    permit,inspect,breakTime,wire,breathing,stages,commission,calendar,power,papers,reserve,conductor,sectionPE,trench,lamps,cord,welding,
    v=>idPass(v?'Производитель':'Член бригады',v?'от IV':'от III','До 1000 В')
  ];
  function draw(i,pick){
    const [option,result]=shiftCompare[i][2+pick];
    return `<svg class="blueprint3" viewBox="0 0 340 174" role="img" aria-label="${option}. ${result}" focusable="false">${defs}${pictures[i](!!pick)}</svg>`;
  }
  const links=[
    ["https://www.consultant.ru/document/cons_doc_LAW_372952/61e0f091360ef276b216e99b00e4449169246c5c/"],
    ["https://www.consultant.ru/document/cons_doc_LAW_372952/f002825645c84a651180e58ed2ef07d95d32a468/"],
    ["https://www.consultant.ru/document/cons_doc_LAW_372952/6f3c460669836a64c9eed97ad418370b46b29758/"],
    ["https://www.consultant.ru/document/cons_doc_LAW_372952/e376db49b6c087fde15616edd4d43bbfb28216ef/"],
    ["https://www.consultant.ru/document/cons_doc_LAW_372952/cb25e0aeeb5f30f0610b06f33b5e284eb401cb59/"],
    ["https://82.mchs.gov.ru/deyatelnost/poleznaya-informaciya/dopolnitelnye-stranicy/god-kultury-bezopasnosti/azy-bezopasnosti/esli-vy-obnaruzhili-oborvannye-elektricheskie-provoda","https://www.consultant.ru/document/cons_doc_LAW_372952/f002825645c84a651180e58ed2ef07d95d32a468/","№ 903н, п. 3.7"],
    ["https://www.consultant.ru/document/cons_doc_LAW_477698/b3bff558c42175d685ba919d095586a664ff2f7d/","https://mchs.gov.ru/deyatelnost/bezopasnost-grazhdan/serdechno-legochnaya-reanimaciya-slr_3","МЧС · СЛР"],
    ["https://www.consultant.ru/document/cons_doc_LAW_374368/a88a8d17e9f530e00ced25dea6079ba0f01ee07f/","https://www.consultant.ru/document/cons_doc_LAW_374368/b513d5eb431eaded8fef1653f3eaff7c59aa011c/","№ 796, п. 67"],
    ["https://www.consultant.ru/document/cons_doc_LAW_374368/a1302ea11ef6033c3013c436f73113240266becc/"],
    ["https://www.consultant.ru/document/cons_doc_LAW_374368/c99bd4f4a69c4b9ab6a0e58b4f3d34e457e4770c/"],
    ["https://aibukva.ru/docs/prikaz-811-2022"],
    ["https://aibukva.ru/docs/prikaz-811-2022"],
    ["https://dipol.school/docs/pue/pue-glava-1-2.pdf#page=3"],
    ["https://dipol.school/docs/pue/pue-glava-1-7.pdf#page=1"],
    ["https://dipol.school/docs/pue/pue-glava-1-7.pdf#page=33"],
    ["https://www.eng-in.ru/images/spravka/normativ/PUE.pdf#page=152","https://www.eng-in.ru/images/spravka/normativ/PUE.pdf#page=159","ПУЭ, п. 2.3.85"],
    ["https://www.consultant.ru/document/cons_doc_LAW_433519/41c63aea4ef0349ea0108e53eb80424c3ba9c58a/"],
    ["https://www.consultant.ru/document/cons_doc_LAW_372952/c072120a4ac74f47c84230bc95c35cb8caaedbab/"],
    ["https://aibukva.ru/docs/prikaz-811-2022"],
    ["https://www.consultant.ru/document/cons_doc_LAW_372952/0668ed9d50082e874eae683f809505848cb1ccad/"],
  ];
  return {draw,cases,links};
})();
