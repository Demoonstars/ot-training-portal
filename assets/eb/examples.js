'use strict';
// Один стенд на открытый урок. Все значения берутся из локального набора примеров.
// Переключение затрагивает только стенд, не перезапускает урок и не пишет в хранилище.
if(typeof ebExamples!=='undefined')window.ebExample=(()=>{
  const marks={
    plug:'M8 3v6m8-6v6M5 9h14v2a7 7 0 0 1-14 0zm7 9v4',
    bolt:'m14 2-11 12h8l-1 8 11-13h-8z',
    fire:'M12 2c5 4 2 7 5 10 2-2 2-4 2-4 5 8 0 14-7 14s-11-8-6-14c0 3 2 4 2 4s-1-6 4-10Zm0 11q-5 7 0 9 5-2 0-9Z',
    drop:'M12 2S4 11 4 14a8 8 0 0 0 16 0c0-3-8-12-8-12ZM8 14q0 3 3 4',
    aid:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    key:'M13 13A6 6 0 1 1 16 16l-6 6H3v-6ZM5 16v3h3v-3h3v-3m5-5h1',
    paper:'M5 2h10l4 4v16H5zm10 0v5h4M9 11h6m-6 4h6m-6 4h4',
    shield:'M12 2 3 6v5q1 7 9 11 8-4 9-11V6zM8 12l3 3 5-6',
    tools:'m3 17 10-10q-1-6 6-5l-3 3 3 3 3-3q1 7-5 6L7 21q-5 1-4-4Z',
    light:'M9 18h6m-5 3h4m-5-6C0 5 9 2 12 2s12 3 3 13zm0-6 3 3 3-3',
    chain:'M10 6h4l4 6-4 6h-4l-4-6zM2 12h4m12 0h4M12 2v4m0 12v4',
    open:'M3 11h18v11H3zm5 0V6a5 5 0 0 1 10 0m-6 9v3',
    handset:'M7 3H4Q1 3 3 9c2 6 7 10 12 12q6 2 6-2v-3l-5-2-2 2q-4-2-6-6l2-2z'
  };
  const path=(key,x,y,size,color='currentColor')=>`<path transform="translate(${x} ${y}) scale(${size/24})" d="${marks[key]}" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const defs=`<defs>
    <linearGradient id="demo-metal" x2=".28" y2="1"><stop stop-color="#fff"/><stop offset=".18" stop-color="#b9c9d6"/><stop offset=".45" stop-color="#64798e"/><stop offset=".74" stop-color="#e0eaf0"/><stop offset="1" stop-color="#8292a3"/></linearGradient>
    <linearGradient id="demo-shell" x2=".25" y2="1"><stop stop-color="#304d6b"/><stop offset="1" stop-color="#0a1828"/></linearGradient>
    <linearGradient id="demo-brass" x2=".3" y2="1"><stop stop-color="#fff8d8"/><stop offset=".45" stop-color="var(--honey)"/><stop offset="1" stop-color="#d18515"/></linearGradient>
    <linearGradient id="demo-wire" x2="0" y2="1"><stop stop-color="#0006"/><stop offset=".25" stop-color="#fff5"/><stop offset=".51" stop-color="#fff0"/><stop offset="1" stop-color="#0006"/></linearGradient>
    <radialGradient id="demo-led" cx=".35" cy=".27" r=".7"><stop stop-color="#fff"/><stop offset=".5" stop-color="#ffdf81"/><stop offset="1" stop-color="#fc9518"/></radialGradient>
    <radialGradient id="demo-field"><stop stop-color="#f8a435"/><stop offset=".46" stop-color="#e5772c" stop-opacity=".48"/><stop offset="1" stop-color="#e36b2e" stop-opacity="0"/></radialGradient>
  </defs>`;
  const silver='url(#demo-metal)',gold='url(#demo-brass)',ink='url(#demo-shell)';
  const label=(x,y,text,size=17,fill='#f7fbff',weight=680)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-size="${size}" font-weight="${weight}">${text}</text>`;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const lamp=(x,y)=>`<circle cx="${x}" cy="${y}" r="8" fill="#ffd97230"/><circle cx="${x}" cy="${y}" r="4.3" fill="url(#demo-led)"/>`;
  function angleFor(max,value){
    const number=Number.parseFloat(value.replaceAll(' ','').replace(',','.'));
    return 'rotate('+(150*number/Number(max)-75)+' 130 122)';
  }
  const draw={
    devices(_,opts,index){
      const cut=(n,x,width)=>{
        const hot=index===n;
        return `<g transform="translate(${x} 12)">
          <rect y="6" width="${width}" height="117" rx="8" fill="#758498"/>
          <rect width="${width}" height="118" rx="8" fill="${hot?'#fff5d9':'#acbece'}" stroke="${hot?'#ffcd5f':'#758999'}" stroke-width="2"/>
          ${repeat(n+1,j=>repeat(2,k=>`<g transform="translate(${width/(n+1)*(j+.5)} ${k?105:14})">
            <circle r="8" fill="#1e3348"/><circle r="5.8" fill="${silver}"/><path d="M-3 -3l6 6" stroke="#304050" stroke-width="1.8"/></g>`))}
          <rect y="28" width="${width}" height="63" rx="3" fill="${hot?ink:'#42556c'}"/>
          ${label(width/2,47,opts[n][1],16,hot?'#fff3ca':'#d6e5f4')}
          ${n?`<circle cx="98" cy="68" r="13" fill="${gold}"/>${label(98,73,'T',14,'#102137')}`:''}
          <rect x="14" y="52" width="${n?56:52}" height="34" rx="4" fill="#071729"/>
          <rect x="14" y="${hot?66:53}" width="${n?56:52}" height="19" rx="4" fill="${hot?gold:silver}"/>
          ${repeat(3,j=>`<path d="M25 ${(hot?72:59)+j*3}h30" stroke="#253142" opacity=".55"/>`)}
        </g>`;
      };
      return `<rect y="43" width="260" height="66" fill="${silver}"/><rect y="49" width="260" height="54" fill="${ink}"/>
        ${cut(0,20,80)}${cut(1,117,123)}`;
    },
    plate(_,opts,index){
      return `<rect x="11" y="13" width="110" height="123" rx="7" fill="#fffdf3"/>
        ${label(66,40,'НАРЯД',16,'#3b5163')}
        <path d="M27 50h78m-78 7h65m-65 49h62m-62 7h78m-78 7h53" stroke="#acb8ca" stroke-width="3"/>
        ${label(66,88,'Ввод № 1',19,'#162a46')}
        <rect x="138" y="13" width="111" height="123" rx="7" fill="${silver}"/>
        <rect x="142" y="17" width="103" height="115" rx="6" fill="${ink}"/>
        <path d="M164 33h58m-58 6h58m-58 6h58" stroke="#829bb7" stroke-width="3"/>
        <rect x="147" y="62" width="93" height="39" rx="3" fill="${index?'#ffb18d':'#fff4d5'}"/>
        <g class="bench-target">${label(193,88,opts[index][0],18,'#172a43')}</g>
        <circle cx="227" cy="117" r="8" fill="${silver}"/><path d="M227 112v10" stroke="#273444" stroke-width="2"/>
        <path d="M122 81h24" stroke="${index?'#ffac80':'#c3f6e1'}" stroke-width="3"/>
        ${index?'<path d="M124 72l18 18m0-18-18 18" stroke="#ffab70" stroke-width="4"/>':''}`;
    },
    indicator(_,opts,index){
      return index?`<path d="M99 117C112 168 233 137 177 102" stroke="#90a3b7" fill="none" stroke-width="5"/>
        <g transform="rotate(-14 90 74)">
          <rect x="85" y="11" width="6" height="29" rx="1" fill="${silver}"/>
          <rect x="70" y="31" width="36" height="95" rx="12" fill="${gold}"/>
          <rect x="60" y="31" width="56" height="9" rx="4" fill="#ffdb85"/>
          <rect x="76" y="47" width="24" height="69" rx="7" fill="#142335"/>
          ${repeat(5,i=>`<circle cx="88" cy="${56+12*i}" r="3.7" fill="#7f93a8"/>`)}
        </g>
        <g transform="rotate(18 183 74)"><rect x="180" y="10" width="6" height="32" fill="${silver}"/>
          <rect x="172" y="39" width="22" height="82" rx="9" fill="${gold}"/>
          <rect x="160" y="37" width="46" height="9" rx="4" fill="#ffdb85"/>
          ${repeat(6,i=>`<path d="M172 ${68+6*i}h22" stroke="#a36116" stroke-width="2"/>`)}
        </g>`:`<circle cx="130" cy="60" r="43" fill="${silver}"/>
          <circle cx="130" cy="60" r="37" fill="#071322"/>
          <circle cx="130" cy="60" r="32" fill="${ink}" stroke="#587187"/>
          <path d="M106 48q8-18 35-12" stroke="#9eacb981" stroke-width="6" fill="none" stroke-linecap="round"/>
          ${label(130,131,'Индикатор погас',19)}`;
    },
    sources(_,opts,index){
      const count=Number(opts[index][1]);
      return `${repeat(count,i=>{
        const y=74+(i-(count-1)/2)*47;
        return `<rect x="14" y="${y-20}" width="85" height="40" rx="8" fill="${ink}" stroke="#859ab2"/>
          ${path('bolt',22,y-13,25,'#ffdf84')}${label(68,y+6,'№ '+(i+1),16)}
          <path class="bench-flow" pathLength="1" d="M99 ${y}H130L165 ${74+(i-(count-1)/2)*24}H186" fill="none" stroke="#ffd573" stroke-width="3"/>${lamp(124,y)}`;
      })}<rect x="186" y="29" width="57" height="90" rx="10" fill="${ink}" stroke="#d7e5f4"/>
      <path d="M201 46h27m-27 8h27m-27 8h27" stroke="#9ebad0" stroke-width="3"/>
      ${path('light',199,74,31,'#fee39b')}`;
    },
    id(_,opts,index){
      return `<rect x="26" y="24" width="208" height="111" rx="14" fill="${silver}"/>
        <rect x="29" y="27" width="202" height="105" rx="11" fill="${ink}"/>
        <path d="M37 45h186" stroke="#7193ac" stroke-width="2"/>
        <rect x="117" y="10" width="26" height="30" fill="${gold}" rx="6"/><path d="M123 17h14" stroke="#5d4838" stroke-linecap="round" stroke-width="5"/>
        <rect x="43" y="57" width="58" height="60" rx="8" fill="#08192c" stroke="#6590aa"/>
        <circle cx="72" cy="80" r="13" fill="${silver}"/><path d="M50 110q4-26 22-13 18-13 22 13" fill="${silver}"/>
        <path d="M56 77q1-16 16-16t16 16Z" fill="${gold}"/><path d="M53 77h38" stroke="#ffcd5f" stroke-width="4" stroke-linecap="round"/>
        ${label(163,71,'ГРУППА',14,'#bed2e8')}
        <g class="bench-target">${label(163,114,opts[index][1],43,'#ffde85',780)}</g>`;
    },
    date(_,opts,index){
      const [count,unit]=opts[index][1].split('|');
      return `<rect x="47" y="17" width="166" height="119" rx="14" fill="${silver}"/>
        <rect x="47" y="17" width="166" height="114" rx="14" fill="#fffdf3"/>
        <path d="M47 48V31q0-14 14-14h138q14 0 14 14v17Z" fill="${gold}"/>
        ${repeat(4,i=>`<rect x="${72+36*i}" y="10" width="9" height="24" rx="4" fill="${silver}" stroke="#524431"/>`)}
        <g class="bench-bar">${label(130,95,count,41,'#102941',780)}${label(130,118,unit,16,'#335477')}</g>`;
    },
    wire(_,opts,index){
      const name=opts[index][1],bands=x=>`<path d="M${x} 65h40" stroke="#209052" stroke-width="28"/>
        ${repeat(4,j=>`<path d="M${x+j*10} 65h5" stroke="#ffe244" stroke-width="28"/>`)}`;
      return `<path d="M5 65H255" stroke="#d88a49" stroke-width="17"/>
        ${repeat(4,j=>`<path d="M5 ${59+j*4}H255" stroke="#844520" stroke-width="1.7"/>`)}
        <g class="bench-bar"><path d="M28 65h204" stroke="${name==='PE'?'#259154':'#5ac5ff'}" stroke-width="28"/>
        ${name==='N'?'':name==='PE'?repeat(5,i=>bands(30+i*40)):bands(28)+bands(192)}
        <rect x="28" y="51" width="204" height="28" fill="url(#demo-wire)"/></g>
        ${label(130,122,name,29,'#ffe38b')}`;
    },
    area(_,opts,index){
      const n=opts[index][1],r=11*Math.sqrt(Number(n.replace(',','.'))),tone=n==='16'?silver:'url(#demo-brass)';
      return `<circle cx="70" cy="74" r="58" fill="#122840" stroke="${silver}" stroke-width="3"/>
        <g class="bench-target"><circle cx="70" cy="74" r="${r}" fill="${tone}" stroke="#fff9dc"/>
          <path d="M${70-r} 74h${2*r}m-${r} -${r}v${2*r}" stroke="#664829" stroke-dasharray="3 3"/>
        </g><path d="M${70+r*.55} ${74-r*.55}L136 32h81" stroke="#dae2e8" fill="none"/>${lamp(217,32)}
        ${label(189,84,n,36,'#ffe892')}${label(189,110,'мм²',21)}`;
    },
    tn(_,opts,index){
      const mode=opts[index][1],lines=mode==='TN-C'?[[20,249,61,'PEN']]:mode==='TN-S'?[[20,249,34,'N'],[20,249,84,'PE']]:[[11,112,59,'PEN'],[114,249,34,'N'],[114,249,84,'PE']];
      return `${mode==='TN-C-S'?'<path d="M114 34v50" stroke="#c3d6e7" stroke-width="5" stroke-linecap="round"/>':''}
        ${lines.map(([x,to,y,name])=>`<path d="M${x} ${y}H${to}" stroke="${name==='N'?'#6fd3ff':name==='PE'?'#74e3be':'#ffce70'}" stroke-width="5"/>
          <rect x="${(x+to)/2-27}" y="${y-15}" width="54" height="30" rx="8" fill="#0b1c2f" stroke="#97b1cb"/>
          ${label((x+to)/2,y+6,name,17)}`).join('')}
        ${mode==='TN-C-S'?lamp(114,59):''}
        ${label(130,132,mode,23,'#ffe08c')}`;
    },
    ground(_,opts,index){
      const pos=opts[index][1],on=key=>pos===key?'#ffcd58':'#8baac9';
      return `<path d="M0 104H260V148H0Z" fill="#665748"/><path d="M0 104H260" stroke="#a69679" stroke-width="2"/>
        ${repeat(14,i=>`<path d="M${i*20} 104l-11 15" stroke="#95866c" stroke-width="2"/>`)}
        <rect x="37" y="16" width="84" height="61" rx="7" stroke="${on('parts')}" stroke-width="3" fill="${ink}"/>
        <path d="M49 32h59" stroke="${on('parts')}" stroke-width="6" stroke-linecap="round"/>
        <path d="M108 32h26q48 0 48 40v20" stroke="${on('link')}" fill="none" stroke-width="6"/>
        <path d="M182 92v45" stroke="${on('soil')}" stroke-width="11"/>
        <path d="M77 46v13m-13 0h26m-21 6h16m-12 6h8" stroke="#d7e8f1" stroke-width="2.4"/>
        <g class="bench-target"><circle cx="${pos==='soil'?182:pos==='parts'?77:177}" cy="${pos==='soil'?120:pos==='parts'?32:52}" r="21" stroke="#ffe8ab" fill="#ffb02c24" stroke-width="2" stroke-dasharray="5 3"/></g>`;
    },
    ratio(_,opts,index){
      const missed=Number(opts[index][1]);
      return `${repeat(10,i=>`<g transform="translate(${22+i%5*45} ${14+41*Math.floor(i/5)})">
        <rect width="37" height="34" rx="7" fill="${i<missed?'#734136':'#124657'}" stroke="${i<missed?'#ffb080':'#65c5ce'}"/>
        <path class="bench-flow" pathLength="1" d="${i<missed?'M12 11l13 13m0-13L12 24':'m10 17 6 6 11-12'}" stroke="${i<missed?'#ffce99':'#8bebd9'}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`)}
        ${label(130,125,missed*10+' % ошибок',23,'#ffe497')}`;
    },
    steps(_,opts,index){
      const step=Number(opts[index][1]);
      return `<path d="M27 58H232" stroke="#718aa4" stroke-width="5"/>
        <path class="bench-flow" pathLength="1" d="M27 58h${(step-1)*41}" stroke="#ffcc5d" stroke-width="5"/>
        ${repeat(6,i=>`<circle cx="${27+41*i}" cy="58" r="17" fill="${i===step-1?gold:ink}" stroke="${i<step?'#ffcd68':'#8297b2'}" stroke-width="2"/>
          ${label(27+41*i,64,i+1,17,i===step-1?'#111e33':'white')}`)}
        ${lamp(27+41*(step-1),26)}${label(130,115,'Шаг '+step+' из 6',22,'#ffebbb')}`;
    },
    crew([,limit],opts,index){
      const n=Number(opts[index][1]);
      const row=(y,count,badge)=>`${repeat(4,i=>`<g transform="translate(${24+i*56} ${y})">
          <rect width="44" height="45" rx="10" stroke="${i<count?'#91b9d1':'#58748d'}" fill="${i<count?ink:'none'}" stroke-dasharray="${i<count?'none':'3 4'}"/>
          ${i<count?`<g class="bench-bar"><path d="M8 19q1-15 14-15t14 15Z" fill="${badge==='II'?gold:silver}"/><path d="M6 19h32" stroke="${badge==='II'?'#ffe285':'#eaf6ff'}" stroke-width="3" stroke-linecap="round"/>
          ${label(22,39,badge||i+1,15)}</g>`:''}</g>`)}`;
      return limit?row(19,n,'III+')+row(83,Math.min(n,3),'II'):row(28,n,'')+label(130,113,n+' человека',21,'#ffe9b6');
    },
    distance(_,opts,index){
      const value=opts[index][1],distance=Math.round(218*parseFloat(value.replace(',','.')));
      return `<path d="M21 25V120M${21+distance} 25V120" stroke="#abcde0" stroke-width="2" stroke-dasharray="4 3"/>
        <path d="M21 74h${distance}" stroke="#ffdb7f" stroke-width="3"/>
        <path d="M21 74l12-6v12ZM${21+distance} 74l-12-6v12Z" fill="#ffda71"/>
        <path class="bench-flow" pathLength="1" d="M21 100H239" stroke="#98b9d5"/>
        ${repeat(21,i=>`<path d="M${21+i*10.9} 100v${i%2?7:13}" stroke="#c2dbf3" stroke-width="2"/>`)}
        ${label(21+distance/2,52,value,24,'#ffe194')}`;
    },
    fork([,icon],opts,index){
      return `<rect x="12" y="46" width="56" height="56" rx="14" fill="${ink}" stroke="#94b7cc"/>
        ${path(icon,24,58,32,'#fff2c4')}
        ${opts.map(([,text],i)=>{
          const y=i?111:37,hot=index===i;
          const d=`M68 74H79Q90 74 90 ${i?85:63}V${y+(i?-11:11)}Q90 ${y} 101 ${y}H113`;
          return `<path d="${d}" fill="none" stroke="#688096" stroke-width="3"/>
            ${hot?`<path class="bench-flow" pathLength="1" d="${d}" fill="none" stroke="var(--honey)" stroke-width="4"/>`:''}
            <rect x="110" y="${y-22}" width="137" height="44" rx="9" stroke="${hot?'#ffebbb':'#657990'}" fill="${hot?gold:ink}"/>
            ${label(178,y+5,text,Math.min(16,202/text.length),hot?'#142133':'#cad6e4')}
            ${hot?lamp(90,y+(i?-14:14)):''}`;
        }).join('')}`;
    },
    phone(_,opts,index){
      return `<rect x="19" y="23" width="222" height="102" rx="20" fill="${silver}"/>
        <rect x="21" y="25" width="218" height="98" rx="18" fill="#071729"/>
        <rect x="31" y="36" width="70" height="76" rx="12" fill="${ink}" stroke="#516981"/>
        ${path(opts[index][1],44,52,44,'#ffd583')}
        ${path('handset',123,43,20,'#a1ebdc')}${label(184,58,'Вызов',16,'#a1ebdc')}
        ${label(161,103,'112',43)}${repeat(4,i=>`<rect class="bench-bar" x="${208+i*5}" y="${96-i*4}" width="3" height="${5+i*4}" rx="1" fill="#a1ebdc"/>`)}`;
    },
    inspect(_,opts,index){
      const cut=opts[index][1]==='tear';
      return `<image href="assets/eb/intro-${cut?'tear-264':'wheel'}.webp" width="260" height="148" preserveAspectRatio="xMidYMid slice"/>
        <g transform="translate(${cut?'79 73':'118 123'})">
          <rect x="-48" y="-17" width="96" height="34" fill="none" stroke="#fff" stroke-width="2" rx="8"/>
          <rect x="-50" y="-19" width="100" height="38" fill="transparent" stroke="#ffe263" stroke-width="2.5" rx="8" class="bench-frame"/>
          <path d="M47 -15l21 -20H95" stroke="#ffe49e" fill="none" stroke-width="2"/>${lamp(95,-35)}
        </g>`;
    },
    zone(_,opts,index){
      const near=opts[index][1]==='near';
      return `<ellipse cx="22" cy="73" rx="165" ry="153" fill="url(#demo-field)"/>
        ${repeat(6,i=>`<circle cx="22" cy="73" r="${23+i*23}" fill="none" stroke="#fdbe7d" stroke-opacity="${.95-.125*i}"/>`)}
        <path d="M-5 4q49 18 27 69" stroke="#081524" stroke-width="9" fill="none"/><path d="M-5 4q49 18 27 69" stroke="${silver}" stroke-width="4" fill="none"/>
        ${lamp(22,73)}${path('bolt',33,44,28,'#fff4cf')}
        <g transform="translate(${near?113:212} 72)"><g class="bench-target"><circle r="25" fill="#10223b" stroke="#fff" stroke-width="2"/>
        ${repeat(2,j=>`<g transform="scale(1 ${j?1:-1})">
          <path fill="#f3f8fc" d="M-15 2c6-1 9 2 14 2C5 4 11-2 17 4c6 7-6 13-13 10-7-3-10-3-18-2-7 0-7-9-1-10Z"/>
          <path d="M-11 3v8m5-7v6M4 5l4 7m-1-8 5 7m-1-8 4 6" stroke="#395570" stroke-width="1.7"/>
        </g>`)}
        ${near?'<path d="M39 0h71m-13-12 13 12-13 12" fill="none" stroke="#fff" stroke-width="4"/>':'<path d="M-37 -21v42" stroke="#ffb167" stroke-width="5"/>'}</g>
        ${label(0,51,'Вы')}</g>`;
    },
    meter([,max],opts,index){
      const value=opts[index][1];
      return `<path d="M22 104A109 109 0 0 1 238 104" stroke="${silver}" stroke-width="5" fill="none"/>
        <path d="M20 110A111 111 0 0 1 240 110" stroke="${ink}" stroke-width="3" fill="none"/>
        ${repeat(41,i=>`<path d="M130 19v${i%5?6:14}" transform="rotate(${-75+3.75*i} 130 122)" stroke="${i%5?'#b9d1e6':'var(--honey)'}" stroke-width="${i%5?1:2.5}"/>`)}
        <g transform="${angleFor(max,value)}"><g>
          <path d="M130 25l-5 97h10Z" fill="#031122"/><path d="M130 23l-4 98h8Z" fill="${gold}"/><path d="M130 23v89" stroke="#fff4ae"/>
        </g></g>
        ${label(29,122,'0',14,'#deebf6')}${label(231,122,max,14,'#deebf6')}
        <rect x="65" y="91" width="130" height="47" rx="10" fill="#041222" stroke="#7491ae"/>
        ${label(130,123,value,25,'#ffe493')}`;
    },
  };
  // Запоминаем переключатели в пределах открытой страницы, без записи в прогресс.
  const choices=new Map();
  let lastPreview;
  function render(i){
    const active=choices.get(i)??0;
    const [format,prompt,...opts]=ebExamples[i],layout=format.split(':');
    const [type]=layout;
    const figure=j=>`<svg viewBox="0 0 260 148" aria-hidden="true" focusable="false">${defs}${draw[type](layout,opts,j)}</svg>`;
    const note=([,,title,body],j)=>`<div aria-hidden="${active!==j}"><strong>${title}</strong><span>${body}</span></div>`;
    const panelId='bench-notes-'+i;
    return `<section class="bench" aria-labelledby="bench-question-${i}" data-lesson="${i}">
      <div class="bench-desk">
        <div class="bench-mode"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></svg>Меняйте условие</div>
        <div class="bench-question" id="bench-question-${i}">${prompt}</div>
        <div class="bench-keys" role="group" aria-labelledby="bench-question-${i}">${opts.map(([title],j)=>`<button type="button" aria-controls="${panelId}" data-pick="${j}" aria-pressed="${active===j}">${title}</button>`).join('')}</div>
      </div>
      <button type="button" class="bench-plate" aria-expanded="false" aria-label="Увеличить иллюстрацию">
        <span class="bench-screen">${figure(active)}</span>
        <svg class="bench-expand" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><path d="M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6"/></svg>
      </button>
      <div class="bench-notes" id="${panelId}" role="status" aria-atomic="true">${opts.map(note).join('')}</div>
    </section>`;
  }
  // На главной строим только список. Сама схема создаётся при раскрытии.
  render.library=(topics,first)=>`<div class="bench-stop"><details class="bench-library">
    <summary><svg width="37" height="37" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 31a17 17 0 1 1 30 0zM20 6v4M8 13l3 2m21-2-3 2M5 23h3m24 0h3"/><path d="m22 21 5-7" stroke-width="3"/><circle cx="20" cy="24" r="3"/></svg>
      <span class="bench-rail" aria-hidden="true"></span>
      <span class="bench-caption"><b>Примеры из уроков</b><small>Меняйте условия и сравнивайте решения</small></span><span class="bench-count">${topics.length}</span>
    </summary>
    <div class="bench-carousel">
      <div class="bench-nav">
        <button type="button" aria-label="Предыдущий пример" data-cycle="-1"></button>
        <div class="bench-selector"><span aria-hidden="true"></span><select aria-label="Выберите тему для разбора">${topics.map((topic,i)=>`<option value="${i}"${(lastPreview??first)===i?' selected':''}>${i+1}. ${topic.title}</option>`).join('')}</select></div>
        <button type="button" aria-label="Следующий пример" data-cycle="1"></button>
      </div>
      <div class="bench-preview"></div>
      <a href="#lesson-${first+1}">Открыть урок</a>
    </div>
  </details></div>`;
  function preview(box){
    const select=box.querySelector('select');
    const index=select.selectedIndex;
    lastPreview=index;
    select.previousElementSibling.textContent=select.options[index].text;
    box.querySelector('.bench-preview').innerHTML=render(index);
    const link=box.querySelector('.bench-carousel>a');
    link.href='#lesson-'+(index+1);
    link.textContent='Открыть урок '+(index+1);
  }
  document.addEventListener('toggle',e=>{
    if(e.target.matches('.bench-library[open]')&&!e.target.querySelector('.bench'))preview(e.target);
  },true);
  document.addEventListener('change',e=>{
    if(e.target.matches('.bench-nav select'))preview(e.target.closest('.bench-library'));
  });
  document.addEventListener('click',e=>{
    const cycle=e.target.closest('.bench-nav [data-cycle]');
    if(cycle){
      const box=cycle.closest('.bench-library'),select=box.querySelector('select');
      select.selectedIndex=(select.selectedIndex+Number(cycle.dataset.cycle)+select.length)%select.length;
      preview(box);
      return;
    }
    const expand=e.target.closest('.bench-plate');
    if(expand){
      const wide=expand.closest('.bench').classList.toggle('bench-zoom');
      expand.setAttribute('aria-expanded',String(wide));
      expand.setAttribute('aria-label',wide?'Уменьшить иллюстрацию':'Увеличить иллюстрацию');
      if(expand.getBoundingClientRect().top<80)expand.scrollIntoView({block:'center',behavior:'instant'});
      return;
    }
    const button=e.target.closest('.bench-keys button');
    if(!button||button.getAttribute('aria-pressed')==='true')return;
    const root=button.closest('.bench');
    const [format,,...opts]=ebExamples[Number(root.dataset.lesson)],layout=format.split(':');
    const index=Number(button.dataset.pick),notes=root.querySelector('.bench-notes');
    choices.set(Number(root.dataset.lesson),index);
    for(const key of root.querySelectorAll('.bench-keys button'))key.setAttribute('aria-pressed',String(key===button));
    const screen=root.querySelector('.bench-screen svg');
    if(layout[0]==='meter'){
      screen.querySelector('g').setAttribute('transform',angleFor(layout[1],opts[index][1]));
      screen.lastElementChild.textContent=opts[index][1];
    }else{
      screen.innerHTML=defs+draw[layout[0]](layout,opts,index);
    }
    [...notes.children].forEach((note,i)=>note.setAttribute('aria-hidden',String(index!==i)));
  });
  // Положение в учебнике, без привязки к оценкам или отметкам о прочтении.
  render.position=(i,count=ebExamples.length)=>{
    const x=(i+.5)*240/count;
    return `<svg aria-hidden="true" class="bench-track" width="240" height="16" viewBox="0 0 240 16">
      <path d="M1 8H239" stroke="#bed4e245" stroke-width="1.5"/>
      <path d="M1 8H${x}" stroke="currentColor" stroke-width="2.5" class="bench-index"/>
      <path d="M${120/count} 8h240" stroke-linecap="round" stroke-dasharray=".1 ${240/count-.1}" stroke-width="2.8" stroke="#ecf1f8" opacity=".8"/>
      <g transform="translate(${x} 8)"><circle r="8" fill="currentColor" opacity=".23"/><circle r="4.5" fill="#192d47" stroke="currentColor" stroke-width="1.7"/><circle r="2" fill="#fff3d3"/></g>
    </svg>`;
  };
  return render;
})();
