'use strict';
// Небольшие векторные макеты. Один раз строятся видимые сцены, без таймеров и Canvas.
globalThis.academyScene=(theme,small=false)=>{
  const {scene:s,color}=theme;
  const id='v-'+s;
  const paint=name=>'url(#'+id+'-'+name+')';
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const g=(x,y,b,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${b}</g>`;
  const rect=(x,y,w,h,r,c,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${extra}/>`;
  const path=(d,c,stroke='none',w=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const grad=(name,a,b)=>`<linearGradient id="${id}-${name}" x1="0" y1="0" x2="0.35" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const ink='#102737',metal=paint('metal'),wood=paint('wood'),glass=paint('glass'),paper=paint('paper'),gold=paint('gold'),red=paint('red');
  const brass=(x,y)=>dot(x,y,3,'#705433')+dot(x,y-1,2.4,'#ffe9b0')+path('M'+(x-1)+' '+y+'l2 -2','none',ink,.8);
  const studs=(x,y,w,h)=>brass(x,y)+brass(x+w,y)+brass(x,y+h)+brass(x+w,y+h);
  const book=(x,y,w,h,c)=>g(x,y,rect(0,0,w,h,4,c)+rect(2,2,2,h-4,1,'#ffffff60')+rect(0,8,w,4,0,'#ffd688')+rect(0,h-12,w,2,0,'#eed29a'));
  const books=g(0,0,book(0,9,16,75,red)+book(17,0,16,84,wood)+book(34,12,17,72,glass)+book(52,1,20,83,gold));
  const folder=rect(0,0,122,142,8,wood)+rect(8,7,106,125,4,paper)+rect(34,-4,54,18,5,metal)+
    many(4,i=>rect(20,29+i*24,13,13,3,'#acc4ca')+path('M22 '+(34+i*24)+'l4 4 7-10','none','#0f7065',3)+rect(43,31+i*24,56-i*5,4,2,ink)+rect(43,39+i*24,45,2,1,'#799398'));
  const lamp=g(0,0,rect(0,42,52,9,4,metal)+path('M26 42V-19h24','none',metal,5)+dot(51,-2,11,'#ffecb3')+path('M30 0l11-19h20L73 0Z',gold)+path('M30 0L-2 49H102L72 0Z','#ffd48030'));
  const phone=rect(0,0,59,103,10,metal)+rect(3,3,53,97,8,ink)+rect(8,15,43,73,4,glass)+rect(21,8,17,2,1,paper)+dot(30,94,3,paper)+dot(29,53,16,'#097564')+path('M20 45q0 15 16 17l3-6-6-3-3 3-5-6 2-3-4-5Z','#fff');
  const lid=path('M1 73Q6 10 68 10T136 73Z',gold)+path('M57 63V19Q57 3 68 3t11 16v44M24 64Q26 25 46 21M112 64Q108 25 91 21','none','#fff0ad',5)+rect(-5,62,149,15,6,gold)+path('M1 65h133','none','#fff9cd',2)+rect(36,77,64,5,2,'#674620');
  const bag=rect(40,0,68,31,9,metal)+rect(48,6,52,19,5,ink)+rect(0,16,150,99,13,red)+rect(3,20,144,90,10,'none','stroke="#ffddb6" stroke-width="1.5"')+
    many(2,i=>rect(17+i*99,14,16,25,3,metal)+rect(19+i*99,19,12,12,2,ink))+path('M65 36h20v18h18v20H85v18H65V74H47V54h18Z','#fff6e2');
  const door=rect(0,0,105,149,2,metal)+rect(6,6,93,143,0,ink)+rect(12,9,80,140,0,glass)+rect(18,15,68,128,0,'#193d4c')+rect(24,22,55,47,3,glass)+rect(18,87,68,7,3,metal)+rect(27,-23,50,17,3,'#17856b')+path('M40 -14H65m-5-5 5 5-5 5','none','#fff',3);
  const cone=rect(0,73,70,10,3,ink)+path('M9 73L29 0h12l21 73Z',red)+path('M25 14h20l4 14H21Zm-8 29h36l4 14H13Z',paper);
  const pile=many(4,i=>g(i%2*4,25*i,rect(0,0,137,28,12,i===2?glass:paper)+path('M13 21H123q13-9 0-13h-20','none','#50728460',2)+rect(20,0,8,27,2,'#0c737855')+rect(32,0,2,27,0,'#0c737855')));
  const radio=rect(0,0,164,101,12,metal)+rect(5,5,154,91,9,ink)+path('M20 0L98 -64','none',metal,5)+rect(15,14,134,25,4,gold)+many(25,i=>rect(20+i*5,16,1,i%4?7:13,0,ink))+rect(92,14,3,25,1,'#b12226')+many(8,i=>rect(15,48+i*5,82,2,1,metal))+dot(124,67,22,metal)+dot(124,67,18,ink)+path('M124 66l8-12','none','#fce098',3);
  const table=rect(70,161,330,16,3,wood)+rect(79,177,308,22,2,'#503421')+rect(82,199,17,38,1,wood)+rect(368,199,17,38,1,wood)+rect(214,182,32,5,2,metal);
  const seat=rect(6,1,74,56,12,glass)+rect(0,48,86,16,6,wood)+rect(10,64,8,26,2,metal)+rect(68,64,8,26,2,metal);
  const board=rect(0,0,149,99,5,wood)+rect(5,5,139,88,2,paper)+path('M14 13h68v26h50v44H14Zm45 0v46h41v24M14 63h22V40h23','none','#93a6af',3)+path('M28 24v24h19v24h29V51h47m-6-5 6 5-6 5','none','#147058',5)+dot(28,24,6,red);
  // Путь внимания для каждого макета задаётся в его собственной системе координат.
  const routes={
    entry:'M244 78v24h19v24h29V105h47',office:'M197 75h43m-43 26h43m-43 23h43',
    workshop:'M78 219L101 146l109-20 34 92H78',locker:'M112 108Q132 31 208 74l18 37H112M145 169v47h29',
    alarm:'M111 83a60 60 0 1 1-3 72M231 117h19l-7-6m7 6-7 6M268 122l6 7 11-13',stairs:'M369 117l-164 109h-77v-69',
    radio:'M128 99q39-67 88 0M260 89h43v69h-43',shelter:'M349 193H164l-47-24v-34',
    kit:'M93 131h33m-13-12 13 12-13 12M309 128h-32l12-12m-12 12 12 12',
    linen:'M122 203h75l-8-7m8 7-8 7M337 203h-71l8-7m-8 7 8 7',mentor:'M137 153q79-87 162 0l-20-4m20 4-2-22',
    dialogue:'M113 136q90 140 209 0l-1 24m1-24-21 7'
  };
  const needles=many(small?6:14,i=>{
    const x=i*(small?7:3);
    return 'M'+x+' 0l-11 -'+(5+i%4)+'m11 '+(5+i%4)+'l-10 '+(6+i%5);
  });
  const sprig=path('M-8 0H43','none','#695135',2)+path(needles,'none','#164539',3)+
    g(1,-2,path(needles,'none','#659783',1.45))+path('M-7 -8L6 -6m4-2 7 3m7-2 6 2','none','#e3f7ef',1.7);
  const fir=many(small?4:9,i=>'<g transform="translate('+(i*8)+' '+(i*2)+') rotate('+(i%2?54:7)+')">'+sprig+'</g>');
  const lampSet=many(small?10:17,i=>{
    const t=i/(small?9:16),x=37+385*t,y=23+48*t*(1-t);
    return g(+x.toFixed(2),+y.toFixed(2),rect(-1.9,-1,3.8,5,1,ink)+dot(0,5,14,paint('bloom'))+dot(0,5,2.7,i%3?'#fff5b1':'#fff'));
  });
  const bauble=(x,y,n)=>g(x,y,path('M0 -'+(y-24)+'V-8','none','#d2b776',1)+rect(-3,-11,6,6,1,metal)+
    dot(0,0,9,n?gold:red)+path('M-7 1q7 6 14 0','none','#ffe9b5',1.5)+dot(-3,-4,2,'#ffffea'));
  const scenes={
    entry:()=> g(81,88,door)+g(216,54,board)+g(278,159,lid,.77)+g(227,167,cone,.85),
    office:()=>g(65,49,folder,.8)+table+g(89,101,books,.72)+g(279,106,lamp,1.08)+g(172,47,folder,.81)+g(344,96,phone,.62),
    workshop:()=>rect(70,37,278,108,5,'#162a34')+many(12,i=>many(4,j=>dot(84+i*22,52+23*j,2,'#536a70')))+table+g(223,76,lid)+g(81,145,cone,1.14)+g(143,168,cone,.85)+path('M95 149l100-16','none',gold,9),
    locker:()=>rect(82,28,265,211,4,metal)+rect(90,34,170,200,0,ink)+many(5,i=>rect(282,48+9*i,46,3,1,ink))+rect(274,136,9,28,4,ink)+g(103,46,lid)+rect(90,130,171,8,2,metal)+path('M129 144h35v53l28 12v17h-65Z',gold)+path('M127 220h65v8h-65Z',ink)+g(189,156,phone,.72),
    alarm:()=>rect(70,36,275,177,15,metal)+rect(78,44,259,161,10,red)+studs(90,56,233,138)+dot(160,123,60,ink)+dot(160,120,56,red)+dot(160,114,42,'#ed5a47')+dot(160,118,10,metal)+g(241,62,phone,1.12),
    stairs:()=>g(72,66,door)+many(6,i=>rect(184+i*31,213-i*20,31,26+i*20,1,metal))+path('M187 197v-52l160-102v57','none',gold,6)+many(3,i=>path('M'+(226+i*32)+' '+(121-i*20)+'v59','none',gold,4)),
    radio:()=>table+g(98,69,radio,.92)+g(292,70,phone,.88)+many(3,i=>path('M'+(230+i*10)+' '+(32-i*4)+'q19 10 8 26','none','#fbd790',3)),
    shelter:()=>g(70,82,door)+rect(202,60,141,178,4,metal)+rect(215,75,115,163,2,ink)+path('M215 75l23 20v132l-23 11Z',glass)+g(280,124,phone,.82),
    kit:()=>table+g(137,43,bag)+g(309,84,phone,.75),
    linen:()=>rect(73,45,152,188,9,wood)+rect(82,54,134,170,3,ink)+g(91,62,pile,.94)+
      rect(82,146,134,9,2,wood)+g(91,161,pile,.77)+rect(86,55,127,164,1,'#a5e9ff35')+
      path('M82 112l45-57h20l-65 91Z','#ffffff21')+rect(201,119,6,36,3,metal)+
      rect(244,119,138,111,12,metal)+rect(249,125,128,95,8,'#525e68')+
      rect(236,104,154,26,8,gold)+rect(277,85,72,26,11,metal)+rect(284,92,58,14,4,ink)+
      rect(258,144,111,31,3,paper)+'<text x="313" y="165" text-anchor="middle" fill="#192e3a" font-size="16" font-weight="800">В СТИРКУ</text>'+
      dot(264,230,9,ink)+dot(360,230,9,ink),
    mentor:()=>table+g(107,80,books,.97)+g(193,36,folder,.87)+g(331,110,lamp,.92)+g(120,147,seat)+g(265,147,seat),
    dialogue:()=>table+g(70,144,seat)+g(295,144,seat)+g(170,62,phone,.95)+g(256,111,lamp)+path('M73 40h84v41H99L82 95V81h-9Z',paper)+many(3,i=>dot(96+i*18,61,4,ink))
  };
  return `<svg aria-hidden="true" focusable="false" class="studio" viewBox="0 0 460 284">
  <defs>${grad('metal','#dfe7df','#627983')}${grad('wood','#e5ad6a','#8e5135')}${grad('glass','#9fdfec','#326279')}${grad('paper','#fffef2','#d5d9c9')}${grad('red','#ff8664','#a52224')}${grad('gold','#fff28a','#e58812')}${grad('wall','#'+color,'#102634')}${grad('sky','#132848','#417999')}
    <radialGradient id="${id}-bloom"><stop stop-color="#fffadf"/><stop offset=".27" stop-color="#ffd47f" stop-opacity=".48"/><stop offset="1" stop-color="#ffbf52" stop-opacity="0"/></radialGradient>
    <clipPath id="${id}-frost">${rect(286,35,109,113,2,'white')}</clipPath>
    <g id="${id}-fir">${fir}</g>
  </defs>
  ${rect(8,10,443,258,20,'#0e1e2d')}${rect(12,13,435,249,17,paint('wall'))}
  ${path('M12 30L55 52V211L12 245ZM447 30L401 52V211L447 245Z','#06131f40')}
  ${path('M14 243L55 209H402L446 243v6H14Z',wood)}${many(9,i=>path('M'+(62+i*41)+' 209l'+(i*9-38)+' 38','none','#4e351a77'))}
  ${rect(281,30,119,123,5,ink)}${rect(286,35,109,113,2,paint('sky'))}
  ${many(6,i=>rect(288+17*i,84-i%3*13,15,64+i%3*13,1,ink)+many(small?2:6,j=>rect(291+i*17+j%2*6,90-i%3*13+Math.floor(j/2)*10,3,5,0,(j+i)%3?'#ffc485':'#31607d')))}
  ${path('M340 31v117m-54-65h110','none','#172c40',5)}
  <g class="season-art">
    <g clip-path="${paint('frost')}">${dot(368,54,31,paint('bloom'))}${dot(368,54,10,'#fff6ca')}
    ${many(6,i=>rect(287+17*i,83-i%3*13,17,3,1.5,paper))}
    <g class="flurry">${many(small?10:30,i=>dot(286+i*27%110,32+i*17%110,(i%3+1)*.62,'#fbfff7cc'))}</g></g>
  ${path('M17 250Q150 239 223 249T444 249v5H17Z',paper)}</g>
  <g>${scenes[s]()}</g>
  <g class="season-art">${path('M37 23Q229 47 422 23','none','#071e23',2.2)}
  ${lampSet}<use href="#${id}-fir" transform="translate(30 20)"/><use href="#${id}-fir" transform="translate(429 20) scale(-1 1)"/>
  ${bauble(44,56,s==='alarm'||s==='stairs')}${bauble(418,64,1)}${bauble(395,49,0)}
  ${path('M21 19Q42 11 67 19T123 19M351 17Q374 12 410 18T438 18','none','#ebfbff',4)}</g>
  <g class="inspection">
    ${path(routes[s],'none','#071b29',8)}
    <path d="${routes[s]}" class="trace" pathLength="1" fill="none" stroke="#fff299" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/>
  </g>
  <g class="inspection">${path('M32 44h30M32 44v30m396-30h-30m30 0v30M32 233h30m-30 0v-30m396 30h-30m30 0v-30','none','#fff4ba',3)}</g>
  ${studs(24,25,408,226)}</svg>`;
};
