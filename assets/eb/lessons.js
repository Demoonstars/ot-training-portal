'use strict';
const ebLessons=(()=>{
  const path='https://www.consultant.ru/document/cons_doc_LAW_';
  const pages={
    personnel:'374368', consumer:'428583', safety:'372952', aidRules:'477698',
    ohm:'https://openstax.org/books/physics/pages/19-1-ohms-law',
    pue:'https://ips-energo.ru/upload/NTD/pue_7_izd.pdf',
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
  const paths=[
    'M5 4h14v16H5z M9 9l2 2 4-4 M9 16h6',
    'M12 3 2 20h20Z M12 9v4 M12 16v.2',
    'M14 4a5 5 0 0 0-5 7l-6 6a2.8 2.8 0 1 0 4 4l6-6a6 6 0 0 0 7-7l-4 4-4-4 4-4Z',
    'M8 3v5 M16 3v5 M5 8h14v3a7 7 0 0 1-14 0z M12 18v4',
    'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z'
  ];
  const icon=i=>`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[i]}"/></svg>`;
  function route(done){
    const next=cases.findIndex((_,i)=>!done.includes(i));
    return `<section class="track"><div class="split"><h2>Пять шагов для старта</h2><strong>${cases.filter((_,i)=>done.includes(i)).length} из 5</strong></div>
      <div class="rail">${cases.map(([title],i)=>`<a href="#lesson-${i+1}" class="${done.includes(i)?'finished':next===i?'current':''}"><span>${icon(i)}</span><div><small>${done.includes(i)?'✓ Изучено':'Шаг 0'+(i+1)}</small>${title}</div></a>`).join('')}</div></section>`;
  }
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
  function rule(i,source){
    if(i===8)return link('first','№ 220н · приложение 2, п. 4.1')+' · '+link('cpr','МЧС · СЛР');
    const ref={5:'aidRules',11:'ohm',29:'distance',31:'permit',32:'teams',33:'members',
      34:'isolation',35:'voltage',36:'ground',37:'distance',39:'toolTable',40:'toolTable',41:'pue'};
    const key=ref[i]||(i<=9?'first':i<=20?'pue':i<=24?'personnel':i<=27?'consumer':'safety');
    return link(key,i===10?source.split(' · ')[1]:source.split(' · ')[0]);
  }
  const extra=i=>[26,27,34,35,36,41].includes(i);
  const tag='<small class="info-tag">Справочно</small>';
  const context=(i,text)=>extra(i)||/выше (1000 В|1 кВ)|3[–-]35 кВ|специальн\S* работ|оперативн\S* переключени/.test(text)?tag:'';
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
      <figcaption>Что сработает?</figcaption>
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
    figure.querySelector('p').textContent=events[n][1];
  }
  function graphic(i){
    if(i===1||i===42)return zone();
    if([4,5,6].includes(i))return aid();
    if(i===15)return devices();
    if(i===2||i===38)return `<figure class="scheme"><figcaption>Переносной светильник · верхний предел</figcaption><div class="metrics pair"><b>50 В<small>Повышенная опасность или особо опасное помещение</small></b><b>12 В<small>Особо неблагоприятные условия, например металлический резервуар</small></b></div></figure>${link('toolTable','№ 903н · п. 44.4')}`;
    if(i===3)return `<figure class="scheme"><figcaption>Если питание исчезло</figcaption><ol><li>Прекратите работу.</li><li>Безопасно отсоедините инструмент от сети.</li><li>Исключите неожиданный пуск. При неисправности сообщите руководителю.</li></ol></figure>${link('toolTable','№ 903н · пп. 44.5, 44.8')}`;
    if(i===0)return `<figure class="scheme"><figcaption>До начала самостоятельной работы</figcaption><ol><li>Обучение безопасным методам и первой помощи</li><li>Проверка знаний для вашей должности</li><li>Допуск к порученной работе в установленном порядке</li></ol></figure>`;
    return '';
  }
  const intents=[
    [/(?:шибанул|ударил|стукнул|долбанул|дернул|тряхнул|щиплет|бьет)[а-я]* (?:электрическим )?ток(?:ом)?(?: |$)|током (?:удар|шибан|тряхн)|электротравм|пораж[а-я]* (?:электрическим )?ток/,[4,42,6,8]],
    [/оборван[а-я]* (?:провод|кабел)|обрыв (?:провод|лини)|упал провод|провод (лежит|упал)|шагов[а-я]* напр[яе]жен/,[42,1,37]],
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
  return {route,rule,caseStudy,respond,cite,context,graphic,devices,updateDevice,suggest};
})();
