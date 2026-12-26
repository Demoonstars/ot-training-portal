'use strict';
const ebLessons=(()=>{
  const path='https://www.consultant.ru/document/cons_doc_LAW_';
  const pages={
    check:'374368/a1302ea11ef6033c3013c436f73113240266becc',
    double:'374368/b513d5eb431eaded8fef1653f3eaff7c59aa011c',
    brief:'374368/04410330a415f2578558d657d3082929b10be8cf',
    personnel:'374368', consumer:'428583', safety:'372952', aidRules:'477698',
    'ГОСТ 31996-2012':'https://base.garant.ru/70625118/',
    ohm:'https://openstax.org/books/physics/pages/19-1-ohms-law',
    pue:'https://www.ruscable.ru/info/snip/Data1/7/7177/index.htm',
    fire:'https://sudact.ru/law/postanovlenie-pravitelstva-rf-ot-16092020-n-1479/pravila-protivopozharnogo-rezhima-v-rossiiskoi/xvi/',
    industrial:'https://base.garant.ru/400147192/',
    '№ 796':'https://legalacts.ru/doc/prikaz-minenergo-rossii-ot-22092020-n-796-ob-utverzhdenii/',
    '№ 903н':'https://legalacts.ru/doc/prikaz-mintruda-rossii-ot-15122020-n-903n-ob-utverzhdenii/',
    '№ 811':'https://legalacts.ru/doc/prikaz-minenergo-rossii-ot-12082022-n-811-ob-utverzhdenii/',
    '№ 1070':'https://legalacts.ru/doc/prikaz-minenergo-rossii-ot-04102022-n-1070-ob-utverzhdenii/',
    '№ 220н':'https://legalacts.ru/doc/prikaz-minzdrava-rossii-ot-03052024-n-220n-ob-utverzhdenii/',
    teams:'372952/5f58ca59427377b5afe409df85126cb9885ccab4',
    members:'372952/4e92c731969781306ebd1095867d2385f83ac7af',
    permit:'372952/6f3c460669836a64c9eed97ad418370b46b29758',
    isolation:'372952/8f7693a6cd4335315f77bfc4797bc7c78c2c6e79',
    voltage:'372952/e376db49b6c087fde15616edd4d43bbfb28216ef',
    ground:'372952/f665e4859a988f42e588a23a35c65a61b6cd54ff',
    people:'372952/e0642a7c1a02d3a02f6604f3624ccf82bc0137a4',
    group:'372952/61e0f091360ef276b216e99b00e4449169246c5c',
    tools:'372952/c2c27040d6635b9f846e1f29f9f4bc2415325bf3',
    toolTable:'372952/c072120a4ac74f47c84230bc95c35cb8caaedbab',
    distance:'372952/f002825645c84a651180e58ed2ef07d95d32a468',
    work:'372952/0aa2ac0f7d6286f9d1f67c86dba9f50d34b2c997',
    first:'477698/b3bff558c42175d685ba919d095586a664ff2f7d',
    line:'https://82.mchs.gov.ru/deyatelnost/poleznaya-informaciya/rekomendacii-naseleniyu/esli-vy-obnaruzhili-oborvannye-elektricheskie-provoda',
    cpr:'https://mchs.gov.ru/deyatelnost/bezopasnost-grazhdan/serdechno-legochnaya-reanimaciya-slr_3'
  };
  function link(key,text){
    const href=pages[key].startsWith('https:')?pages[key]:path+pages[key]+'/';
    return `<a class="source" target="_blank" rel="noopener noreferrer" href="${href}">${text} ↗</a>`;
  }
  const sources=[
    [['group','№ 903н · приложение 1'],['group','№ 903н · приложение 1, II группа'],['people','№ 903н · пп. 2.1–2.4, 2.9–2.11'],['people','№ 903н · пп. 2.5, 2.7–2.8']],
    [null,null,null,['distance','№ 903н · таблица 1 и п. 3.7'],['line','МЧС · оборванные провода']],
    [['toolTable','№ 903н · п. 44.5'],['tools','№ 903н · п. 44.2'],null,['toolTable','№ 903н · таблица 7'],['toolTable','№ 903н · пп. 44.4 и 44.10']],
    [['toolTable','№ 903н · п. 44.5'],['work','№ 903н · п. 4.8'],['toolTable','№ 903н · п. 44.6'],['toolTable','№ 903н · п. 44.9'],['people','№ 903н · п. 2.7']],
    [['distance','№ 903н · п. 3.8'],['first','№ 220н · приложение 2, пп. 1–3'],['first','№ 220н · приложение 2, п. 4.1'],['cpr','МЧС · СЛР'],['first','№ 220н · приложение 2, пп. 4.2, 5, 9']]
  ];
  const cases=[
    ['Допуск','Вас перевели на другой участок. Оборудование кажется знакомым. С чего начать?',
      ['Уточнить границы задания и подтвердить допуск на новом месте','Начать привычную операцию по старому допуску'],0,
      'Сравнить полученное задание с инструктажем и уточнить, кто руководит работой.',
      'При переводе группа подтверждается применительно к новому участку. Если допуск неясен, не начинайте работу и обратитесь к руководителю.','people','№ 903н · п. 2.3'],
    ['Опасная зона','Впереди на дороге лежит провод. Рядом неподвижный человек. Искр нет. Как поступите?',
      ['Подойти ближе, чтобы проверить дыхание','Остановиться, предупредить людей и вызвать 112 из безопасного места'],1,
      'Не приближаясь, назвать диспетчеру место, ориентиры и число пострадавших.',
      'Отсутствие искр ничего не доказывает. Не входите в опасную зону. Дождитесь специалистов, которые устранят угрозу.','line','МЧС · оборванные провода'],
    ['Инструмент','Внутри тесного металлического резервуара предлагают использовать переносной светильник на 36 В. Что делать?',
      ['Отказаться и запросить подходящий светильник до 12 В','Согласиться, ведь напряжение ниже 50 В'],0,
      'Сверить маркировку прибора и условия работы с заданием.',
      'В особо неблагоприятных условиях предел составляет 12 В. Если подходящего оборудования нет, остановитесь и обратитесь к руководителю.','toolTable','№ 903н · п. 44.4'],
    ['Перед пуском','При сверлении исчезло питание. Инструмент исправен. Как исключить неожиданный пуск?',
      ['Отсоединить инструмент от сети безопасным способом','Просто дождаться восстановления питания'],0,
      'В пределах инструкции выключить исправный инструмент и отсоединить его от сети. Так же поступают при перерыве.',
      'При повреждении кабеля или вилки не касайтесь опасных частей. Прекратите работу и сообщите руководителю.','toolTable','№ 903н · пп. 44.5, 44.8–44.9'],
    ['Первая помощь','Угроза устранена, наружного кровотечения нет. Взрослый без сознания, после открытия дыхательных путей нормального дыхания нет. Что дальше?',
      ['Продолжить поиск пульса, отложив вызов помощи','Обеспечить вызов 112 или 103, начать СЛР, применить АНД при наличии'],1,
      'Позвать на помощь, дать конкретному человеку задание вызвать скорую и принести АНД. Если вы один, используйте громкую связь при вызове.',
      'Пока есть риск поражения током, не приближайтесь. Когда место безопасно, при отсутствии сознания и нормального дыхания не откладывайте СЛР ради поиска пульса.','first','№ 220н · приложение 2, пп. 1–4']
  ];
  function caseStudy(i){
    const [,prompt,choices,,can,stop,ref,clause]=cases[i];
    return `<section class="situation"><div class="over">Самопроверка · шаг ${i+1} из 5</div>
      <h2>${prompt}</h2>${choices.map((c,n)=>`<button type="button" class="response" data-choice="${n}" aria-pressed="false">${c}</button>`).join('')}
      <div role="status" class="feedback"></div></section>
      <div class="limits"><div><b>Что можно сделать самому</b>${can}</div><div><b>Когда остановиться</b>${stop}</div></div>${link(ref,clause)}`;
  }
  function respond(button,i){
    const box=button.closest('.situation');
    const correct=Number(button.dataset.choice)===cases[i][3];
    for(const choice of box.querySelectorAll('button')){
      choice.setAttribute('aria-pressed',String(choice===button));
      choice.classList.toggle('miss',choice===button&&!correct);
    }
    const traps=[
      'Похожее оборудование создаёт ощущение, что прежнего допуска достаточно. Но на новом участке границы работ могут отличаться.',
      'Проверять дыхание нужно лишь после устранения угрозы. Без искр провод всё ещё может быть под напряжением.',
      'Предел 50 В для особо опасного помещения легко перепутать с пределом 12 В для особо неблагоприятных условий.',
      'Ожидание кажется безопасным, пока питание отключено. При его восстановлении возможен неожиданный пуск.',
      'Поиск пульса кажется дополнительной проверкой. При отсутствии сознания и нормального дыхания он задерживает начало СЛР.'
    ];
    box.querySelector('.feedback').textContent=(correct?'Верно. '+cases[i][4]:'Попробуйте ещё раз. '+cases[i][5])+' '+traps[i];
  }
  function cite(i,n){
    const item=sources[i]?.[n];
    return item?link(...item):'';
  }
  // Для разбора по нескольким пунктам показываем начало соответствующей главы.
  const pueChapters={
    '1.1':'https://www.elec.ru/library/direction/pue/glava-1-1.html',
    '1.2':'https://dipol.school/docs/pue/pue-glava-1-2.pdf#page=1',
    '1.7':'https://dipol.school/docs/pue/pue-glava-1-7.pdf',
    '6.1':'https://www.elec.ru/library/direction/pue/glava-6-1.html',
    '7.6':'https://samelectrik.ru/wp-content/uploads/2019/03/pue-7-7-6.pdf'
  };
  const puePages={'1.7.11':5,'1.7.12':5,'1.7.15':6,'1.7.28':6,'1.7.29':6,'1.7.117':30,
    '1.7.121':31,'1.7.122':32,'1.7.126':32,'1.7.127':33,'1.7.137':35,'7.6.19':5,'7.6.25':5,'7.6.57':11};
  const sourceLink=(text,url)=>`<a class="source" target="_blank" rel="noopener noreferrer" href="${url}">${text} ↗</a>`;
  function reference(source){
    if(source.startsWith('ПУЭ')){
      const found=/(\d\.\d)\.\d+/.exec(source);
      if(found&&pueChapters[found[1]]){
        const page=puePages[found[0]];
        return sourceLink(source,pueChapters[found[1]]+(page?'#page='+page:''));
      }
    }
    if(source==='№ 903н · п. 44.4')return link('toolTable',source);
    if(source==='№ 1070 · п. 633')return sourceLink(source,'https://www.consultant.ru/document/cons_doc_LAW_433519/41c63aea4ef0349ea0108e53eb80424c3ba9c58a/');
    if(source.startsWith('№ 220н · прил. 2'))return link('first',source);
    const ref={'№ 796 · п. 47':'check','№ 796 · п. 61':'check','№ 796 · п. 66':'double','№ 796 · п. 87':'brief'};
    const [doc]=source.split(' · ');
    const key=ref[source]||(doc==='ПУЭ'?'pue':doc);
    return pages[key]?link(key,source):source;
  }
  function evidence(q){
    const more=q.id===119?link('fire','ПП РФ № 1479 · п. 372')+link('industrial','Приказ № 528 · область применения'):
      q.id===121?link('line','МЧС · оборванные провода'):'';
    return `<div class="norms">${q.referenceUrl?sourceLink(q.source,q.referenceUrl):reference(q.source)}${q.otherRef?sourceLink(...q.otherRef):''}${more}</div>`;
  }
  function reasoning(q){
    return `<p>${q.explanation}</p><div class="example"><b>Разберём на примере</b><p>${q.example}</p></div>${ebStudy.insight(q.tip)}${evidence(q)}`;
  }
  function solution(q){
    return `<div class="solution${q.answerLabel?' exception':''}">
      <b>${q.answerLabel||'Ответ'}</b><p>${q.options[0]}</p></div>${reasoning(q)}`;
  }
  function rule(i,source,question=''){
    if(i===20){
      if(question.includes('металлорукав'))return reference('ПУЭ · пп. 1.7.121–1.7.123');
      if(question.includes('сторонней'))return reference('ПУЭ · п. 1.7.122');
      if(question.includes('табличный'))return reference('ПУЭ · п. 1.7.126, таблица 1.7.5');
      if(question.includes('заземлителем'))return reference('ПУЭ · п. 1.7.117');
      if(question.includes('уравнивания'))return reference('ПУЭ · п. 1.7.137');
      return reference('ПУЭ · п. 1.7.127');
    }
    if(i===38&&question.startsWith('Верхний предел'))return link('toolTable','№ 903н · п. 44.4');
    if([12,13,14,16,17,18,19,41].includes(i))return reference(source);
    if(i===10&&/открытом воздухе|параллельных кабелей|непосредственно присоединён/.test(question))return reference('№ 1070 · прил. 1');
    if(i===10&&/сооружений для/.test(question))return reference('№ 811 · прил. 1');
    if(i===7&&question.startsWith('Кровотечение остановлено'))return reference('№ 220н · прил. 2, п. 3');
    if(i===21&&question.startsWith('Перерыв оперативного'))return link('double','№ 796 · п. 66');
    if(i===22&&/комисси/.test(question))return link('check','№ 796 · п. 61');
    if(i===22&&/перевели|нарушение|семь месяцев/.test(question))return link('check','№ 796 · п. 47');
    if(i===24)return link('brief',source);
    if(i===8)return link('first','№ 220н · приложение 2, п. 4.1')+' · '+link('cpr','МЧС · СЛР');
    const ref={5:'aidRules',11:'ohm',29:'distance',31:'permit',32:'teams',33:'members',
      34:'isolation',35:'voltage',36:'ground',37:'distance',39:'toolTable',40:'toolTable',41:'pue'};
    const key=ref[i]||(i<=9?'first':i<=20?'pue':i<=24?'personnel':i<=27?'consumer':'safety');
    return link(key,i===10?source.split(' · ')[1]:source.split(' · ')[0]);
  }
  function zone(){
    return `<figure class="scheme incident">
      <div class="scene">
        <img loading="lazy" decoding="async" srcset="assets/eb/line-small.webp 720w, assets/eb/fallen-line.webp 1672w" sizes="(max-width:760px) 90vw, 726px" src="assets/eb/fallen-line.webp" width="1672" height="941" alt="Оборванный провод лежит на мокрой дороге у линии электропередачи. Искр нет.">
        <span>Обрыв линии</span>
      </div>
      <figcaption>Провод на земле</figcaption>
      <div class="incident-body">
        <b>Не подходите к проводу</b>
        <p>Даже без искр он может быть под напряжением. Предупредите окружающих. Не касайтесь провода, пострадавшего или предметов рядом.</p>
        <div class="callout"><strong>112</strong><span>Позвоните из безопасного места. Назовите адрес или ориентиры и сообщите о пострадавших.</span></div>
        <details><summary>Если вы уже рядом с проводом</summary>
          <p>Удаляйтесь мелкими скользящими шагами. Держите стопы рядом, не отрывайте их от земли. Не бегите и не пытайтесь перетащить человека с помощью ткани или палки.</p>
        </details>
        <details><summary>Почему опасен широкий шаг</summary>
          <p>В зоне растекания тока точки опоры ног могут иметь разные потенциалы. Разность между ними называют шаговым напряжением. При широком шаге она может увеличиться. Границу опасной зоны на глаз не определить.</p>
        </details>
      </div>
      </figure>${link('line','МЧС · оборванные провода')}
      <details class="concept"><summary>К чему относятся 4 и 8 метров?</summary><p>При замыкании на землю в установках 3–35 кВ особый порядок действует ближе 4 м в ЗРУ и 8 м в ОРУ и на ВЛ. Приближение допускается только для предусмотренных п. 3.7 переключений по ликвидации замыкания и освобождения людей с применением электрозащитных средств. Для очевидца правило одно — не входить.</p>${link('distance','№ 903н · п. 3.7')}</details>`;
  }
  function aid(){
    return `<figure class="scheme aid-map"><figcaption>Первая помощь взрослому</figcaption>
      <ol><li>Сначала безопасность. Если угроза сохраняется, не приближайтесь. Вызовите 112.</li>
      <li>После устранения угрозы проведите обзорный осмотр. Остановите продолжающееся наружное кровотечение.</li>
      <li>Проверьте сознание. Если человек не реагирует, откройте дыхательные пути и оцените дыхание не дольше 10 секунд. Редкие судорожные вздохи не считаются нормальным дыханием.</li></ol>
      <div class="decision">Человек без сознания. Дышит нормально?</div>
      <div class="fork"><div><b>Да · 112 или 103</b>Поверните на бок, если позволяет травма. Если нет, поддерживайте дыхательные пути открытыми. Контролируйте дыхание.</div><div><b>Нет · 112 или 103</b>Обеспечьте вызов скорой и начните сердечно-лёгочную реанимацию (СЛР). Примените автоматический наружный дефибриллятор (АНД), если он доступен. Выполняйте подсказки диспетчера.</div></div>
      <p>Если сознание сохранено, расспросите и осмотрите пострадавшего. После электротравмы обеспечьте вызов скорой и наблюдайте до передачи специалистам.</p>
      </figure>${link('first','№ 220н · приложение 2, пп. 1–5, 9')}`;
  }
  const events=[
    ['Перегрузка','Ток в цепи слишком велик. Защиту от перегрузки обеспечивают автомат и дифавтомат. УЗО без защиты от сверхтока для этого не предназначено.'],
    ['Утечка','Часть тока уходит в обход обратного проводника. При достижении условий срабатывания разность токов обнаружат УЗО и дифавтомат. Обычный автомат может не сработать.']
  ];
  function devices(){
    return `<figure class="scheme devices">
      <div class="scene">
        <img loading="lazy" decoding="async" srcset="assets/eb/board-small.webp 720w, assets/eb/switchboard.webp 1672w" sizes="(max-width:760px) 90vw, 726px" src="assets/eb/switchboard.webp" width="1672" height="941" alt="Учебная иллюстрация трёх модульных аппаратов на DIN-рейке.">
        <span>Защита цепи</span>
      </div>
      <figcaption>Что сработает?</figcaption><p>Какой аппарат реагирует в обоих случаях? Сравните две ситуации и найдите его по подписи.</p>
      <div class="switches">${events.map(([title],i)=>`<button type="button" aria-pressed="${i===0}" data-event="${i}">${title}</button>`).join('')}</div>
      <div class="units">${['Автомат','УЗО (ВДТ)','Дифавтомат'].map(name=>`<div><b>${name}</b><small></small></div>`).join('')}</div>
      <p role="status"></p><small>Показаны типовые функции. УЗО здесь — выключатель дифференциального тока без встроенной защиты от сверхтока. Вид аппарата определяют по маркировке и паспорту. Иллюстрация условная.</small></figure>`;
  }
  function updateDevice(figure,n){
    figure.querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));
    figure.querySelectorAll('.units div').forEach((el,i)=>{
      const on=i===n||i===2;
      el.classList.toggle('on',on);
      el.querySelector('small').textContent=on?'✓ Есть защита':'Нет функции';
    });
    figure.querySelector('[role=status]').textContent=events[n][1];
  }
  function graphic(i){
    if(i===1||i===42)return zone();
    if([4,5,6].includes(i))return aid();
    if(i===14)return `<h2>Кабель в разрезе</h2>
      <div class="cable">Медные проволоки образуют одну токопроводящую жилу. Её окружает изоляция. Поверх изоляции в этом примере находится наружная оболочка.</div>
      <p class="note">Цвета и масштаб условны. Два видимых слоя ещё не доказывают двойную изоляцию. Для этого нужны основная и независимая дополнительная изоляция.</p>
      <div class="norms">${reference('ГОСТ 31996-2012 · п. 5.2.1')}${reference('ПУЭ · пп. 1.7.39–1.7.41')}</div>`;
    if(i===15)return devices();
    if(i===2||i===38)return `<figure class="scheme"><figcaption>Переносной светильник · верхний предел</figcaption><div class="metrics pair"><b>50 В<small>Повышенная опасность или особо опасное помещение</small></b><b>12 В<small>Особо неблагоприятные условия, например металлический резервуар</small></b></div></figure>${link('toolTable','№ 903н · п. 44.4')}`;
    if(i===3)return `<figure class="scheme"><figcaption>Если питание исчезло</figcaption><ol><li>Прекратите работу.</li><li>Безопасно отсоедините инструмент от сети.</li><li>Исключите неожиданный пуск. При неисправности сообщите руководителю.</li></ol></figure>${link('toolTable','№ 903н · пп. 44.5, 44.8')}`;
    if(i===0)return `<figure class="scheme"><figcaption>До начала самостоятельной работы</figcaption><ol><li>Обучение безопасным методам и первой помощи</li><li>Проверка знаний для вашей должности</li><li>Допуск к порученной работе в установленном порядке</li></ol></figure>`;
    return '';
  }
  const intents=[
    [/(?:^| )перв[а-я]* (?:медицинск[а-я]* )?помо[шщ][а-я]*(?: |$)/,[6,4,8]],
    [/(?:^| )кабельн[а-я]* лини[а-я]*(?: |$)/,[38]],
    [/(?:шибанул|ударил|стукнул|долбанул|дернул|тряхнул|щиплет|бьет)[а-я]* (?:электрическим )?ток(?:ом)?(?: |$)|током (?:удар|шибан|тряхн)|электротравм|пораж[а-я]* (?:электрическим )?ток/,[4,42,6,8]],
    [/оборван[а-я]* (?:провод|кабел)|обрыв (?:провод|лини)|упал провод|провод (лежит|упал)|шагов[а-я]* напр[яе]жен/,[42,1,37]],
    [/кабель в разрезе|^кабель$|устройств[ао] кабел|ввг|медн[а-я]* жил|^жил[аы]$|оболочк|изоляци[а-я]* жил/,[14]],
    [/не дыш|нет дыхан|реанимац|^слр$|массаж сердц/,[8,4,6]],
    [/без сознания|потерял сознание/,[6,9,8]],
    [/(?:^| )узо(?: |$)|дифавтомат|выбил[а-я]* автомат|утечк/,[15,14,1]],
    [/кровотеч|остановить кровь/,[7,6]],
    [/дрел|болгарк|сверлен/,[3,2,38]]
  ];
  function suggest(query){
    const words=query.toLowerCase().replaceAll('ё','е').replace(/[^а-я0-9]+/g,' ').trim();
    return intents.find(([re])=>re.test(words))?.[1]||[];
  }
  return {reference,evidence,reasoning,solution,rule,caseStudy,respond,cite,graphic,devices,updateDevice,suggest};
})();
