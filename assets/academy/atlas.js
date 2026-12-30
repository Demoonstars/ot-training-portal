// В каталог попадают только заголовки. Порядок проверяет tests/academy-atlas.test.cjs.
(()=>{
  'use strict';
  const titles={
    "ot-intro": [
      "Первый день и первая задача",
      "Маршрут по территории",
      "Вводный и рабочее место",
      "Что меняет привычный порядок",
      "Опасность, неисправность или усталость",
      "От царапины до расследования",
      "Сигнал тревоги и путь выхода",
      "У происшествия есть приоритеты",
      "Первые решения рядом с пострадавшим",
      "Как завершают вводный инструктаж"
    ],
    "ot-program-a": [
      "Чем управляет руководитель",
      "Роли, участие работников и контроль",
      "Цели, план и бюджет",
      "Специальная оценка условий труда",
      "Опасный класс и право на информацию",
      "Оценка риска на реальной операции",
      "Кому и где учиться",
      "Изменения и проверка знаний",
      "Подготовка смены и здоровье работников",
      "После несчастного случая",
      "Как понять, работает ли СУОТ"
    ],
    "ot-program-b": [
      "Какие опасности есть у меня на работе",
      "Что показать наставнику",
      "Как заметить риск до происшествия",
      "Пешеходы, погрузчики и скользкий пол",
      "Оборудование не готово к пуску",
      "Материал, вытяжка и признаки отравления",
      "Что защищает всю смену",
      "Проверка защиты за минуту до старта",
      "Новая операция или возвращение после перерыва",
      "Работа на площадке заказчика",
      "Первые минуты после травмы"
    ],
    "ot-ppe": [
      "Чему нужно научиться на практике",
      "Как понять, что должны выдать",
      "На что смотреть в маркировке и документации",
      "Примерка комплекта и учёт выдачи",
      "Осмотр перед началом и после использования",
      "Дежурный комплект между сменами",
      "Защита кожи до контакта",
      "Чем очищать кожу после работы",
      "Мороз, ветер и сезонная выдача",
      "Подрядчик на чужой площадке",
      "Сроки, испытания и замена модели",
      "Чистка, сушка и хранение",
      "Когда изделие нужно вывести из работы"
    ],
    "fire-in": [
      "Кто пришёл на объект",
      "Календарь смены",
      "Что зависит от каждого",
      "От источника тепла до задымления",
      "Дорога к выходу",
      "Праздник в конференц-зале",
      "Дым без видимого огня",
      "Люди, автоматика и имущество",
      "За стойкой гостиницы",
      "От репетиции к проверке"
    ],
    "fire-place": [
      "Новая точка работы",
      "От ворот до рабочего стола",
      "Что может загореться на смене",
      "Класс пожара и маркировка",
      "Что есть за дверцей шкафа",
      "Сигнал на посту",
      "Если привычный путь отрезан",
      "Первая помощь при термическом ожоге",
      "Последний обход помещения",
      "Практика с инструктором"
    ],
    "go": [
      "Первый месяц на новом месте",
      "Инструктаж по действиям при ЧС",
      "Сирена и сообщение «Внимание всем!»",
      "Как не перепутать две команды",
      "Вызов 112 с территории предприятия",
      "Когда дали команду занять убежище",
      "Эвакуация и регистрация на сборном пункте",
      "Сопровождение без давки и спешки",
      "У человека рядом резко ухудшилось состояние",
      "Разговор с растерявшимся коллегой и разбор тренировки"
    ],
    "drone": [
      "Сирена и сообщение об угрозе",
      "Подготовьте доступный путь",
      "Внутри здания",
      "Гости в холле и две разные угрозы",
      "На улице или на открытом месте",
      "В дороге",
      "Помогите тем, кто рядом",
      "На дорожке лежит обломок",
      "Связь со службой 112",
      "Отбой и безопасное возвращение"
    ],
    "aid": [
      "Безопасность и аптечка",
      "Первые минуты и вызов 112",
      "Кровотечение и жгут",
      "Особые ранения",
      "Сознание и дыхание",
      "СЛР взрослому",
      "Дефибриллятор, дети и вода",
      "Человек подавился",
      "Осмотр и травмы",
      "Ожоги и перегревание",
      "Холод и электротравма",
      "Отравления и химикаты",
      "Судороги, инсульт и боль в груди",
      "Укусы, аллергия и лекарства",
      "Положение и поддержка",
      "Перемещение и передача"
    ],
    "hotel": [
      "Как проверить помещение до заселения",
      "Соседние помещения и отделка",
      "От прачечной до бельевой",
      "Пятьдесят номеров или пятьдесят один",
      "Календарь уборки",
      "Санузел по точкам контакта",
      "Средство и рабочий раствор",
      "Отдельный комплект и цикл очистки",
      "Проверка кладовой и отходов",
      "Заселение и смена белья"
    ],
    "mentor": [
      "Что именно вам поручили",
      "Оплата, объём и завершение поручения",
      "План первой смены в паре",
      "Показ приёма без скрытых шагов",
      "Объяснение своими словами",
      "Когда прервать показ",
      "Учебные примеры и личные данные",
      "Как исправить ошибку и сохранить доверие",
      "Повторение в новой ситуации",
      "Передача смены и оценка результата"
    ],
    "talk": [
      "Претензия или угроза",
      "Первые фразы у стойки",
      "Где проходит граница приватности",
      "Спор о брони и опоздании",
      "Откуда взялась доплата",
      "Ранний заезд и поздний выезд",
      "Решение в пределах своих полномочий",
      "Границы разговора без ответной грубости",
      "Когда спорят две службы",
      "От обращения до проверенного результата"
    ]
  };

  // Разговорные формулировки и сокращения привязаны к конкретным урокам.
  const aliases={
    'ot-intro':{1:'новичок начало смены',2:'проходная турникет шлагбаум переход идти пешком',5:'поломка сломался',6:'микротравма порез травма',7:'эвакуация тревога выход'},
    'ot-program-a':{4:'СОУТ спецоценка',6:'профессиональные риски профриски управление рисками ОПР',7:'обучение охране труда',9:'медосмотр',10:'расследование несчастный случай травма'},
    'ot-program-b':{4:'транспорт дорога проезд скользко поскользнулся',5:'станок робот ограждение запуск остановка',6:'вентиляция пары',7:'коллективная защита СКЗ',10:'подрядчик',11:'травма несчастный случай'},
    'ot-ppe':{2:'спецодежда нормы выдачи ЕТН',3:'сертификат этикетка',4:'забыл каску каска очки перчатки размер совместимость',7:'крем дерматологические ДСИЗ',9:'зима холод зимняя одежда',11:'срок замены',13:'износ неисправность списание'},
    'fire-in':{4:'возгорание пожар огонь',5:'эвакуация выход',7:'пожар дым пахнет гарью',8:'пожарная сигнализация тревога'},
    'fire-place':{4:'огнетушитель пожар тушение',5:'пожарный кран шкаф рукав',7:'эвакуация выход дым',8:'ожог обжегся'},
    go:{3:'сигнал оповещение тревога',5:'экстренный номер телефон',6:'укрытие',7:'место сбора'},
    drone:{1:'тревога сирена',3:'помещение',8:'находка упал дрон',9:'сообщить'},
    aid:{1:'аптечка',2:'скорая телефон позвонить вызвать номер',3:'кровь остановить рана порез сильное кровотечение',5:'потерял сознание обморок без сознания проверка дыхания',6:'сердечно легочная реанимация непрямой массаж сердца компрессии взрослый человек не дышит нет дыхания остановка сердца',7:'АНД дефибриллятор ребенок утонул',8:'поперхнулся подавился инородное тело',9:'перелом ушиб упал',10:'тепловой солнечный удар ожог ожег',11:'ударило шибануло током поражение электрическим током переохлаждение обморожение',13:'приступ сердце инфаркт'},
    hotel:{3:'прачечная стирка',5:'дезинфекция',7:'моющее средство',9:'мусор'},
    mentor:{3:'стажировка новичок',7:'персональные данные',8:'обратная связь'},
    talk:{1:'агрессия жалоба',3:'персональные данные',4:'бронирование',8:'хамство грубость'}
  };
  const names={drone:'дрон беспилотник БПЛА',go:'ГО ГОЧС', 'ot-intro':'ОТ', 'ot-program-a':'ОТ','ot-program-b':'ОТ','ot-ppe':'ОТ'};
  const words=s=>String(s).toLowerCase().replace(/ё/g,'е').match(/[а-яa-z0-9]+/g)||[];
  const stop=new Set(words('как что где когда если кто при рядом меня мне или там надо делать нужно не без откуда у по на с в из до за и к во для после перед ли'));
  const term=s=>s.length<5?s:s.replace(/(?:иями|ами|ями|ыми|его|ого|ому|ему|ах|ях|ов|ев|ие|ию|ия|ий|ое|ой|ая|ые|ом|ам|ем|ы|а|у|е|и|я|ю|ь)$/,'');
  function close(a,b){
    if(a.length<5||Math.abs(a.length-b.length)>1)return false;
    if(a.length>b.length)[a,b]=[b,a];
    let i=0;
    while(i<a.length&&a[i]===b[i])i++;
    if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1)||
      (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
  }
  function prepare(catalog){
    const rows=[];
    for(const t of catalog){
      if(!Object.prototype.hasOwnProperty.call(titles,t.id))continue;
      const course=words(t.title).join(' ');
      const topic=words(t.title+' '+t.tag+' '+(names[t.id]||''));
      titles[t.id].forEach((title,i)=>{
        const lesson=words(title),more=words(aliases[t.id]?.[i+1]||'');
        const tokens=[...new Set([...lesson,...topic,...more])].map(w=>[w,term(w),lesson.includes(w)?9:more.includes(w)?7:5]);
        rows.push({t,n:i+1,title,tokens,course,phrase:lesson.join(' ')});
      });
    }
    return rows;
  }
  function search(rows,query){
    const parts=words(query.slice(0,120));
    const phrase=parts.join(' ');
    const terms=[...new Set(parts.filter(w=>!stop.has(w)))].map(w=>w==='a'?'а':w==='b'?'б':w);
    if(!terms.length||phrase.length<2)return [];
    const ranked=[];
    for(const row of rows){
      let score=phrase===row.phrase?1000:phrase===row.course?100:0;
      for(const q of terms){
        const stem=term(q);
        let best=0;
        for(const [w,root,weight] of row.tokens){
          const hit=w===q?weight+4:q.length>=3&&w.startsWith(q)?weight+1:
            stem.length>=3&&stem===root?weight:close(q,w)?weight-3:0;
          if(hit>best)best=hit;
          if(best===13)break;
        }
        if(!best){score=0;break;}
        score+=best;
      }
      if(score)ranked.push({row,score});
    }
    return ranked.sort((a,b)=>b.score-a.score).map(x=>x.row);
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={prepare,search,titles};
  let unbind;
  globalThis.mountAtlas=(container,catalog,href)=>{
    if(!container)return;
    unbind?.();
    const rows=prepare(catalog);
    const doc=container.ownerDocument;
    function node(tag,cl,txt){
      const el=doc.createElement(tag);el.className=cl;
      if(txt)el.textContent=txt;
      if(tag==='button')el.type='button';
      return el;
    }
    const bar=node('div','atlas-bar'),field=node('div','atlas-field');
    const label=node('label','atlas-label','Найти урок'),input=node('input','atlas-input');
    const reset=node('button','atlas-clear','×'),hint=node('kbd','atlas-key','/');
    const examples=node('div','atlas-ideas'),status=node('div','atlas-status');
    const results=node('ul','atlas-results');
    container.setAttribute('role','search');container.setAttribute('aria-label','Уроки по всем программам');
    input.type='search';input.id='atlas-query';input.maxLength=120;
    input.autocomplete='off';input.enterKeyHint='go';input.spellcheck=false;
    input.placeholder='Поиск по '+rows.length+' уроку';
    input.setAttribute('aria-keyshortcuts','/');label.htmlFor=input.id;
    input.setAttribute('aria-controls','atlas-results');
    status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    results.id='atlas-results';results.hidden=reset.hidden=true;
    reset.setAttribute('aria-label','Очистить поиск');reset.title='Очистить поиск';
    hint.setAttribute('aria-hidden','true');
    field.append(input,hint,reset);
    examples.setAttribute('role','group');examples.setAttribute('aria-label','Примеры поиска');
    for(const text of ['СИЗ','Эвакуация','СЛР']){
      const button=node('button','atlas-example',text);
      button.addEventListener('click',()=>{input.value=text;update();input.focus();input.select();});
      examples.append(button);
    }
    bar.append(label,field,examples);container.replaceChildren(bar,status,results);
    function update(){
      const q=input.value.trim();
      const found=q?search(rows,q):[];
      reset.hidden=!input.value;hint.hidden=!reset.hidden;
      results.hidden=!found.length;
      const list=doc.createDocumentFragment();
      for(const {t,n,title} of found){
        const item=node('li','atlas-item'),a=node('a','atlas-link');
        a.href=href(t)+'#lesson-'+n;
        a.append(node('b','atlas-name',title),node('span','atlas-meta',t.title+' · Урок '+n));
        item.append(a);list.append(item);
      }
      results.replaceChildren(list);results.scrollTop=0;
      status.textContent=!q?'':q.length<2?'Введите хотя бы две буквы.':
        found.length?'Найдено уроков — '+found.length:'Совпадений нет. Попробуйте другое слово.';
    }
    function clear(){input.value='';update();input.focus();}
    input.addEventListener('input',update);reset.addEventListener('click',clear);
    function keys(e){
      if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||doc.querySelector('dialog[open]'))return;
      if(e.key==='/'&&!e.target.isContentEditable&&!e.target.closest?.('input,textarea,select')){
        e.preventDefault();input.focus();input.select();return;
      }
      if(!container.contains(e.target))return;
      if(e.key==='Escape'){e.preventDefault();clear();return;}
      if(!['Enter','ArrowDown','ArrowUp'].includes(e.key))return;
      const links=results.querySelectorAll('a');
      if(!links.length)return;
      if(e.target===input){
        if(e.key==='Enter'){e.preventDefault();links[0].click();}
        if(e.key==='ArrowDown'){e.preventDefault();links[0].focus();}
      }else if(e.key!=='Enter'&&results.contains(e.target)){
        const index=Array.prototype.indexOf.call(links,e.target);
        e.preventDefault();
        (e.key==='ArrowDown'?links[index+1]||links[index]:links[index-1]||input).focus();
      }
    }
    doc.addEventListener('keydown',keys);
    unbind=()=>doc.removeEventListener('keydown',keys);
  };
})();
