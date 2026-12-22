'use strict';

// Отдельная самопроверка. Выбор ученика остаётся в пределах этого экрана.
function introDesk(host) {
  const cases=[
    {
      title:'Вода у розеток', view:'47 228 253 133',
      ask:'Вода из кружки дошла до подключённого удлинителя. Искр нет. Что делать?',
      choices:[
        'Отойти, предупредить коллег и сразу сообщить руководителю',
        'Сначала проверить, горит ли индикатор на удлинителе',
        'Подождать, пока вода высохнет, и вернуться к работе'
      ],
      traps:['','Лампочка не показывает, безопасны ли корпус и вода рядом.','Даже если поверхность высохла, вода могла остаться внутри.'],
      why:'Не подходите к мокрому месту, не трогайте воду, провод и удлинитель. Нужны безопасное отключение питания и проверка специалистом. Если людям угрожает опасность, звоните 112 из безопасного места.'
    },
    {
      title:'Вилка и шнур', view:'493 155 246 130',
      ask:'Вилка вынута из розетки. Через разрыв оболочки видны цветные жилы в изоляции. Можно включить прибор?',
      choices:[
        'Нет. Оставить отключённым и сразу сообщить руководителю',
        'Можно, если через разрыв не видно голого металла',
        'Можно на время проверки, если прибор исправно работал вчера'
      ],
      traps:['','Наружная оболочка тоже защищает кабель. Оценить все повреждения по виду нельзя.','Вчерашняя работа прибора ничего не говорит о состоянии шнура сегодня.'],
      why:'Разрыв виден уже при осмотре. Не включайте прибор даже для проверки. Предупредите коллег и передайте информацию непосредственному руководителю.'
    },
    {
      title:'Кресло и провод', view:'107 439 299 157',
      ask:'Колёсико зажало сетевой кабель. Оборудование работает. Как поступить?',
      choices:[
        'Прекратить работу, не двигать кресло и сообщить руководителю',
        'Дождаться сбоя питания и тогда сообщить о проблеме',
        'Оставить всё как есть до плановой уборки рабочего места'
      ],
      traps:['','Питание может сохраняться даже при повреждении изоляции.','Пока вы ждёте, кто-то может сдвинуть кресло и ещё сильнее повредить провод.'],
      why:'Ролик сдавливает кабель. Не тяните за него и не перекатывайте через него кресло. Предупредите коллег. До возобновления работы нужны проверка кабеля и укладка вне пути колёс.'
    },
    {
      title:'Крепление под столом', view:'452 305 221 116',
      ask:'Этот участок сухой. Шнур цел, лежит в широких держателях без натяжения, вдали от колёс. Что видно по укладке?',
      choices:[
        'На этом участке признаков пережатия и натяжения нет',
        'Кабель опасен, потому что проходит ниже столешницы',
        'Раз есть держатели, остальную часть шнура можно не проверять'
      ],
      traps:['','Важны защита от ударов, перегибов и сдавливания. Сама высота не доказывает опасность.','Держатели защищают только свой участок. На другом конце шнур мог повредиться.'],
      why:'Здесь кабель защищён от колёс и не пережат. Всё равно осмотрите доступную часть шнура, вилку и розетку. При других опасностях на рабочем месте начинать работу нельзя.'
    }
  ];
  // Общая сцена и четыре увеличения используют один рисунок. Все ссылки локальные.
  const id='desk-'+Math.random().toString(36).slice(2)+'-';
  const ref=name=>'url(#'+id+name+')';
  const use=(name,transform='')=>`<use href="#${id+name}" transform="${transform}"/>`;
  function repeat(n,render){return Array.from({length:n},(_,i)=>render(i)).join('');}
  function gradient(name,colors,axis='x2="0" y2="1"'){
    return `<linearGradient id="${id+name}" ${axis}>${colors.split(' ').map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
  }
  function cord(d,r=9){
    return `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="#0a1626" stroke-width="${r+3}" opacity=".28" transform="translate(2 5)"/><path d="${d}" stroke="#0a1422" stroke-width="${r}"/><path d="${d}" stroke="#5d7382" stroke-width="${r*.21}" transform="translate(0 -2)"/></g>`;
  }
  const defs=`<defs>
    ${gradient('wall','07182d 1f5167 447b84','x1="1" y1="0" x2="0" y2="1"')}
    ${gradient('floor','103345 355d71 447885','x1=".2" y1=".1" x2=".8" y2=".9"')}
    ${gradient('wood','b8815b fbdaa2 e9b47d c98c60','x1=".9" y1=".1" x2="0" y2="1"')}
    ${gradient('rim','cf905a 955632 5e3325')}
    ${gradient('steel','476579 96b1b8 d6eaed 8097a4 2e4558','x2="1" y2=".1"')}
    ${gradient('black','3a5566 132c42 091727')}
    ${gradient('screen','215266 082637 0d2541 1c4051','x2=".6" y2="1"')}
    ${gradient('chair','51a89c 187575 13495c','x2=".12" y2="1"')}
    ${gradient('gold','ffdd80 e3921d a35609')}
    ${gradient('white','fefff9 dbe2e2 88a3ac')}
    ${gradient('water','cff7ff 67c9de 0281b6','x1="0" y1="0" x2=".2" y2="1"')}
    <pattern id="${id}grid" width="100" height="100" patternUnits="userSpaceOnUse" patternTransform="matrix(1 -.16 .66 .5 0 0)">
      <path d="M100 0H0V100" fill="none" stroke="#091d33" stroke-width="2" opacity=".53"/>
      <path d="M100 2H2V100" fill="none" stroke="#bad7e5" opacity=".28"/>
    </pattern>
    <pattern id="${id}grain" width="250" height="31" patternUnits="userSpaceOnUse">
      <path d="M0 5Q15 1 43 5T100 5T175 5T250 5M0 9H80q30 4 58 2t112-2M0 17Q80 13 130 17T250 17M0 29H250" fill="none" stroke="#763c1e" opacity=".31" stroke-width="1.5"/>
      <path d="M0 14H250M0 22Q105 25 182 22T250 22" fill="none" stroke="#ffeecc" stroke-width="2.6"/>
    </pattern>
    <pattern id="${id}mesh" width="5" height="5" patternUnits="userSpaceOnUse">
      <path d="M0 0L5 5M0 5L5 0" opacity=".26" stroke="#082844"/><circle cx="2.5" cy="2.5" r=".8" fill="#9ad7c2" opacity=".45"/>
    </pattern>
    <g id="${id}socket">
      <circle r="18" fill="#faf6ed"/><circle cy="-1" r="15" fill="#8c9ca2"/><circle cy="1" r="14" fill="#c1cbce"/>
      <path d="M0-15v5M0 10v5" stroke="#f8eaca" stroke-width="4"/><circle cx="-7" r="2.8" fill="#24394d"/><circle cx="7" r="2.8" fill="#24394d"/>
    </g>
    <g id="${id}wheel">
      <ellipse cx="4" cy="12" rx="26" ry="9" fill="#030f22" opacity=".44"/>
      <circle cx="8" cy="-2" r="16" fill="#010a13"/><path d="m-4-16 13-2v32l-13 2" fill="${ref('black')}"/>
      <circle cx="-4" r="16" fill="#0b1c2a" stroke="#364b5d" stroke-width="2"/><circle cx="-4" r="9" fill="${ref('steel')}"/><circle cx="-4" r="5" fill="#20334a"/>
      <path d="M-17-8Q-4-27 21-12L15-24L-1-25Z" fill="#334c58"/>
    </g>
    <g id="${id}keys">
      ${repeat(12,i=>`<rect x="${4+i*14}" y="0" width="12" height="13" rx="2" fill="#041524"/><rect x="${4+i*14}" y="-2" width="12" height="12" rx="2" fill="url(#${id}black)" stroke="#668294"/><path d="M${7+i*14} 2h3" stroke="#c6d9e3" stroke-width="1.5"/>`)}
    </g>
  </defs>`;
  const room=`<path fill="${ref('wall')}" d="M0 0h800v608H0z"/>
    <path d="M0 413L800 285v323H0Z" fill="${ref('floor')}"/>
    <path d="M0 413L800 285v323H0Z" fill="${ref('grid')}"/>
    <path d="M0 409L800 281" stroke="#11283c" stroke-width="26"/><path d="M0 395L800 267" stroke="#67939c" stroke-width="3"/>
    <path d="M0 43 139 0h35L0 308zM0 345 198 0h52L10 425z" opacity=".08" fill="#fffde3"/>
    <path d="m510 0 0 153m188-153v154" stroke="#6b9aa6" stroke-width="1" opacity=".35"/>
    <g transform="matrix(1 -.16 0 1 609 52)">
      <circle r="43" fill="#0a192a" opacity=".46" transform="translate(2 5)"/><circle r="41" fill="${ref('steel')}"/><circle r="37" fill="#10293b" stroke="#020f1b" stroke-width="3"/>
      ${repeat(12,i=>`<path transform="rotate(${i*30})" d="M0-31v5" stroke="#98c9d3" stroke-width="2"/>`)}
      <path d="M-16-9 0 0 14-18" fill="none" stroke="#edf9f7" stroke-width="4" stroke-linecap="round"/><circle r="4" fill="#ffb629"/>
    </g>
    <path d="M10 444 556 350 796 466 673 532 230 571Z" fill="#061525" opacity=".5"/>
    <path d="M63 454 184 522 307 499V321L63 278Z" fill="${ref('black')}"/>
    <g transform="matrix(1 -.16 0 1 185 357)">
      <path d="M0 0H122V164H0z" fill="#091723"/>
      ${repeat(3,i=>`<g transform="translate(2 ${i*53+2})"><rect width="118" height="50" rx="4" fill="url(#${id}black)"/><rect x="41" y="12" width="38" height="6" rx="3" fill="url(#${id}steel)"/></g>`)}
    </g>
    <path d="M707 325v138l24 11 19-4V309" fill="${ref('black')}"/><path d="M731 474V310" stroke="#628493" stroke-width="2"/>
    <path d="M444 360 716 316V367L444 410Z" fill="#122d42"/>
    ${cord('M425 376C515 386 567 348 705 338',11)}
    ${[499,605,667].map(x=>`<g transform="translate(${x} ${Math.round(457-x*.16)})"><path d="M-12-52 14-56 14 2Q2 12-10 5Z" fill="#081826" opacity=".7"/><path d="M-10-47 10-50V-1Q1 5-10 1Z" fill="url(#${id}steel)"/><circle r="3" cy="-10" fill="#17344a"/></g>`).join('')}
    <path d="M28 247 604 155 778 290v21L202 403 28 268Z" fill="${ref('rim')}"/><path d="m28 247 174 135v21L28 268Z" fill="#8f532f"/>
    <g transform="matrix(1 -.16 .667 .517 28 247)">
      <rect width="576" height="261" rx="7" fill="${ref('wood')}" stroke="#ffdcaa" stroke-width="3"/>
      <rect width="576" height="261" rx="7" fill="${ref('grain')}" opacity=".26"/>
      <rect x="130" y="126" width="327" height="120" rx="11" fill="#052839"/>
      <rect x="130" y="123" width="327" height="120" rx="11" fill="#1e5960" stroke="#0d3641" stroke-width="3"/>
      <rect x="136" y="128" width="315" height="109" rx="8" fill="none" stroke="#509693" stroke-width="1.8" stroke-dasharray="4 3"/>
    </g>`;
  const equipment=`
    <ellipse cx="339" cy="252" rx="114" ry="17" fill="#57332c" opacity=".28" transform="rotate(-8 339 252)"/>
    <path d="m268 244 117-18 50 32-119 19-48-28Z" fill="#304758"/>
    <path d="m268 244 117-18 50 28-119 19Z" fill="${ref('steel')}" stroke="#d3e2e0" stroke-width="2"/>
    <path d="m317 189 42-7 12 67-41 7Z" fill="${ref('steel')}"/><path d="m330 217 29-5" stroke="#14283b" stroke-width="7"/>
    <g transform="matrix(1 -.16 0 1 173 82)">
      <rect x="7" y="-3" width="294" height="151" rx="10" fill="${ref('steel')}"/>
      <rect width="295" height="152" rx="9" fill="#091726" stroke="#46616c" stroke-width="2"/>
      <rect x="8" y="7" width="279" height="132" rx="4" fill="${ref('screen')}"/>
      <path d="M22 7h66L39 139H8V58ZM98 7h18L67 139H49Z" fill="#92d7ed" opacity=".09"/>
      <path d="M130 92 144 66h17l-13 18h14l-25 29 6-21Z" fill="#80c2d1" opacity=".24" transform="translate(0 -14)"/>
      <path d="M133 145h26" stroke="#526778" stroke-width="2"/>
      <circle cx="279" cy="145" r="2" fill="#fcb134"/>
    </g>
    <g transform="matrix(1 -.16 .62 .5 298 296)">
      <rect y="6" width="179" height="83" rx="6" fill="#081725"/>
      <rect width="179" height="83" rx="6" fill="#19374d" stroke="#608996" stroke-width="2"/>
      ${repeat(5,i=>use('keys','translate(2 '+(i*15+7)+')'))}
      <rect x="46" y="65" width="84" height="12" rx="3" fill="#345263" stroke="#86a4a8"/>
    </g>
    <g transform="translate(541 289) rotate(-23)">
      <ellipse cx="-2" cy="4" rx="22" ry="28" fill="#0b2637"/><rect x="-18" y="-27" width="36" height="53" rx="16" fill="${ref('white')}"/>
      <path d="M0-27v21" stroke="#102b37" stroke-width="2"/><rect x="-3" y="-19" width="6" height="10" rx="3" fill="#143047"/>
    </g>
    <g transform="translate(107 250)">
      <ellipse rx="39" ry="10" fill="#342b2c" opacity=".42"/>
      <path d="M-30-45H30L22-4Q0 5-22-4Z" fill="${ref('gold')}"/>
      <ellipse rx="30" ry="10" cy="-45" fill="#322722" stroke="#ffda98" stroke-width="4"/>
      ${repeat(9,i=>`<path d="M0-44Q-32-82 0-${91+(i%3)*15}Q29-75 0-44" fill="${['#1c6f63','#4e9f6b','#85b862','#388066'][i%4]}" stroke="#13574a" transform="rotate(${(i-4)*16} 0 -45)"/>`)}
    </g>`;
  const hazards=`
    ${cord('M104 259C32 238 41 282-15 283',9)}
    <g transform="matrix(.78 .6 -1 .16 102 257)">
      <rect x="10" y="0" width="166" height="51" rx="10" fill="#764122" opacity=".55"/>
      <rect x="4" y="-9" width="166" height="50" rx="10" fill="#7a94a1"/>
      <rect x="-8" y="-17" width="166" height="49" rx="9" fill="${ref('white')}" stroke="#d5e0dc" stroke-width="3"/>
      <rect width="17" height="27" y="-6" rx="4" fill="#6a3129"/><rect x="3" y="-2" width="11" height="16" rx="2" fill="#f16b38"/>
      ${repeat(3,i=>use('socket','translate('+(43+i*45)+' 7)'))}
    </g>
    <path d="M224 284q40 27 9 32t-61 8q-8 9-28 2t3-16q-5-13 34-13t21-16Z" fill="#3c4444" opacity=".53"/>
    <path d="M215 279q45 13 20 24t-42 9q-13 19-33 10t-6-20q28-16 46-13Z" fill="${ref('water')}" opacity=".87" stroke="#e2ffff" stroke-width="2"/>
    <path d="M163 307q17-12 35-10m11 10 16-4" stroke="#e8ffff" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="231" cy="322" rx="8" ry="4" fill="#60bed0" stroke="#eaffff"/><ellipse cx="246" cy="315" rx="4" ry="2" fill="#82e2e7" stroke="white"/>
    <g transform="translate(243 272) rotate(-24)">
      <path d="M-19-20Q-21-46 6-40Q17-38 13-21" fill="none" stroke="#91480a" stroke-width="10"/>
      <path d="M-19-20Q-21-46 6-40Q17-38 13-21" fill="none" stroke="#ffd274" stroke-width="6"/>
      <path d="M-24-24 23-22Q40-3 23 22L-24 24Z" fill="${ref('gold')}"/>
      <ellipse cx="-24" cy="1" rx="15" ry="24" fill="#804413" stroke="#ffedac" stroke-width="4"/>
      <path d="M-36 11Q-29 7-14 3Q-23 23-36 11" fill="#87e0f0"/>
      <path d="M-10-19 18-17" stroke="#fff1b1" stroke-width="3" stroke-linecap="round"/>
    </g>
    ${cord('M605 222C630 224 646 214 666 223Q694 237 655 252Q626 264 686 300',14)}
    <path d="M622 221Q636 216 652 221" stroke="#ef9b56" stroke-width="12" fill="none"/>
    <path d="M619 218Q636 211 654 218" stroke="#287cc2" stroke-width="5" fill="none"/>
    <path d="M619 225Q637 217 654 225" stroke="#ac4829" stroke-width="4" fill="none"/>
    <path d="m615 215 10-7-3 10m35-6-9 10 10-1m-38 5 7 6-10-2" fill="#162233"/>
    <g transform="translate(560 219) rotate(5)">
      <path d="M-6-11h-31M-6 7h-31" stroke="#555556" stroke-width="7" stroke-linecap="round"/>
      <path d="M-6-13h-31M-6 5h-31" stroke="#ebebd4" stroke-width="3" stroke-linecap="round"/>
      <path d="M-8-22H18L43-11H54V9H43L18 20H-8Z" fill="${ref('black')}" stroke="#091523" stroke-width="2"/>
      <path d="M-2-15H15L33-7" fill="none" stroke="#71878c" stroke-width="3"/>
      ${repeat(4,i=>`<path d="M${39+i*5}-10V9" stroke="#526272" stroke-width="2"/>`)}
    </g>
    ${cord('M687 299C705 317 680 400 690 441Q692 456 712 478',11)}
    <path d="M699 489 728 478 765 515 765 536 730 547 699 508Z" fill="#041221"/>
    <path d="M699 489 728 478 765 515 730 527Z" fill="#25435a" stroke="#607f8d" stroke-width="1.5"/>
    <path d="M718 493 728 489 745 504 734 509Z" fill="#9bb3bc"/>
    ${cord('M-14 480Q91 486 188 528Q262 562 454 540T628 575Q629 613 477 596L350 622',12)}`;
  const chair=`
    <ellipse cx="375" cy="525" rx="183" ry="55" opacity=".25" fill="#071325"/>
    ${use('wheel','translate(474 481)')}${use('wheel','translate(384 565)')}${use('wheel','translate(256 532)')}${use('wheel','translate(532 534)')}
    <path d="M419 508 474 455M419 508 383 539M419 508 532 508M419 508 255 506" stroke-width="21" stroke="#0a1e2b" stroke-linecap="round" fill="none"/>
    <path d="M419 503 474 450M419 503 383 534M419 503 532 503M419 503 255 501" stroke-width="10" stroke="#39586c" stroke-linecap="round" fill="none"/>
    <rect x="402" y="433" width="32" height="79" rx="10" fill="${ref('black')}"/><rect x="407" y="436" width="22" height="47" fill="${ref('steel')}"/>
    <path d="M275 401Q273 362 348 353T496 367Q578 390 527 430Q429 479 302 437Q274 423 275 401" fill="${ref('black')}"/>
    <path d="M282 395Q293 359 350 352Q432 334 513 368Q569 402 514 423Q379 463 301 422Q279 409 282 395" fill="${ref('chair')}" stroke="#72b3ab" stroke-width="3"/>
    <path d="M318 427Q305 368 309 291Q321 259 417 290Q467 298 470 343L466 421Q445 454 318 427" fill="#092132" stroke="#0d3548" stroke-width="6"/>
    <path d="M323 418Q304 318 317 297Q332 275 406 292Q472 300 462 351L458 416Q436 438 323 418Z" fill="${ref('chair')}" stroke="#72aea2" stroke-width="2"/>
    <path d="M323 418Q304 318 317 297Q332 275 406 292Q472 300 462 351L458 416Q436 438 323 418Z" fill="${ref('mesh')}"/>
    <path d="M323 417Q355 403 359 375Q393 383 428 372Q434 412 456 417M395 437V385" fill="none" stroke="#153047" stroke-width="15"/>
    <rect x="369" y="365" width="53" height="22" rx="8" fill="${ref('black')}"/><path d="M381 375h28" stroke="#668395" stroke-width="3"/>
    <path d="M478 423Q513 431 510 384L486 368" fill="none" stroke="#0a1f2c" stroke-width="14"/>
    <path d="M474 364 524 383" stroke="#132b39" stroke-width="19" stroke-linecap="round"/>
    <path d="M474 359 524 378" stroke="#4c6676" stroke-width="6" stroke-linecap="round"/>
  `;

  const artwork=`<svg viewBox="0 0 800 608" aria-hidden="true" focusable="false">${defs}
    <g id="${id}scene">${room}${equipment}${hazards}<g transform="translate(0 90) scale(1 .83)">${chair}</g></g>
    <g fill="#ffcc57" stroke-linecap="round" stroke-linejoin="round">
      ${[[78,190,126,259,173,315],[689,104,660,152,638,219],[83,515,162,502,251,546],[660,462,589,434,552,363]].map(([x,y,u,v,a,b])=>{
        const path='M'+x+' '+y+' L'+u+' '+v+' '+a+' '+b;
        return `<path d="${path}" fill="none" stroke="#041729" stroke-width="6"/><path d="${path}" fill="none" stroke="#ffdc84" stroke-width="3"/><circle cx="${a}" cy="${b}" r="8" stroke="#0f243d" stroke-width="3"/>`;
      }).join('')}
    </g></svg>`;

  if(!host)return artwork;
  const lab=document.createElement('section');
  lab.className='desk-lab';
  lab.setAttribute('aria-label','Осмотр рабочего места');
  lab.innerHTML=`
    <p class="desk-tip">Выберите метку на схеме и решите, как поступить. Оцените каждый участок отдельно.</p>
    <div class="desk-layout">
      <div class="desk-left">
        <div class="desk-scene">${artwork}
          ${cases.map((item,i)=>`<button type="button" class="desk-pin desk-pin-${i}"><span>${i+1}</span></button>`).join('')}
        </div>
        <div class="desk-foot"><div class="desk-tally"></div>
          <button type="button" class="desk-reset">Сначала</button>
        </div>
      </div>
      <div class="desk-view"></div>
    </div>`;
  host.replaceChildren(lab);
  const pins=[...lab.querySelectorAll('.desk-pin')];
  const view=lab.querySelector('.desk-view'),tally=lab.querySelector('.desk-tally');
  const restart=lab.querySelector('.desk-reset');
  let answers,orders;

  function status(current){
    const solved=answers.filter(a=>a!==null).length;
    tally.innerHTML=`Осмотрено <b>${solved} из ${cases.length}</b><span aria-hidden="true">${answers.map(a=>`<i class="${a===null?'':a===0?'desk-ok':'desk-miss'}"></i>`).join('')}</span>`;
    restart.disabled=!solved;
    pins.forEach((pin,i)=>{
      const tried=answers[i]!==null;
      pin.setAttribute('aria-pressed',String(i===current));
      pin.setAttribute('aria-label',`Участок ${i+1}. ${cases[i].title}${tried?answers[i]===0?'. Верно':'. Повторите':''}`);
      pin.classList.toggle('desk-ok',tried&&answers[i]===0);
      pin.classList.toggle('desk-miss',tried&&answers[i]!==0);
    });
  }
  function focusPanel(){
    const heading=view.querySelector('h2');
    heading.focus({preventScroll:true});
    const box=view.getBoundingClientRect();
    if(box.top<75||box.bottom>innerHeight)heading.scrollIntoView({block:'start'});
  }
  function inspect(i,move=true){
    status(i);
    const item=cases[i],answer=answers[i];
    const pending=answers.indexOf(null),done=answer!==null;
    const correct=answer===0,score=answers.filter(a=>a===0).length;
    const next=answers.findIndex((a,k)=>a===null&&k>i);
    view.innerHTML=`
      <h2 tabindex="-1" aria-describedby="${id}message">${i+1}. ${item.title}</h2>
      <div class="desk-detail">
        <svg viewBox="${item.view}" aria-hidden="true" focusable="false">${use('scene')}</svg>
      </div>
      <p class="desk-ask" ${done?'':'id="'+id+'message"'}>${item.ask}</p>
      ${done?`
      <div id="${id}message" class="desk-feedback ${correct?'desk-ok':'desk-miss'}">
        <strong>${correct?'Верно':'Что важно заметить'}</strong>
        <p>${correct?'':item.traps[answer]+' '}${item.why}</p>
      </div>
      ${pending===-1?`
      <p class="desk-end">Верных решений с первого раза <b>${score} из ${cases.length}</b>. ${score<cases.length?'Нажмите на метку со знаком вопроса, чтобы перечитать объяснение.':'Теперь осмотрите своё рабочее место с безопасного расстояния.'}</p>
      <button type="button" class="desk-next">Повторить осмотр</button>`:`
      <button type="button" class="desk-next">Следующий участок →</button>`}`:
      `<div class="desk-choices">${orders[i].map(index=>`<button type="button" data-choice-id="${index}">${item.choices[index]}</button>`).join('')}</div>`}`;
    if(done){
      view.querySelector('.desk-next').onclick=()=>pending===-1?begin():inspect(next===-1?pending:next);
    }else{
      for(const button of view.querySelectorAll('[data-choice-id]')){
        button.onclick=()=>{
          if(answers[i]!==null)return;
          answers[i]=Number(button.dataset.choiceId);
          inspect(i);
        };
      }
    }
    if(move)focusPanel();
  }
  function begin(move=true){
    answers=cases.map(()=>null);
    orders=cases.map(({choices})=>{
      const order=choices.map((_,i)=>i);
      for(let j=order.length-1;j>0;j--){
        const k=Math.floor(Math.random()*(j+1));
        [order[j],order[k]]=[order[k],order[j]];
      }
      return order;
    });
    inspect(0,move);
  }
  pins.forEach((pin,i)=>pin.onclick=()=>inspect(i));
  restart.onclick=()=>begin();
  begin(false);
}
