'use strict';
globalThis.academyTopics=[
 [
  "ot-intro",
  "Вводный инструктаж",
  "Первые шаги",
  "Как сориентироваться на объекте, заметить опасность и сообщить о ней.",
  "ot-intro.html",
  "entry",
  "0b6557",
  "ddf0e2",
  "Проверить маршрут",
  "Уточните у ответственного пути выхода, место сбора и способ вызова помощи. На разных объектах они отличаются."
 ],
 [
  "ot-program-a",
  "Общие вопросы охраны труда и СУОТ",
  "Программа А",
  "Кто организует работу, как распределяют обязанности и проверяют результат.",
  "ot-program-a.html",
  "office",
  "34469b",
  "e8eaff",
  "Сверить решение",
  "Назовите риск, меру защиты, ответственного и способ проверить результат. Одной подписи под планом недостаточно."
 ],
 [
  "ot-program-b",
  "Безопасные методы работы",
  "Программа Б",
  "Как разобрать задачу до старта и остановиться при изменении условий.",
  "",
  "workshop",
  "99401a",
  "ffeadb",
  "Осмотреть зону",
  "Сравните задачу с фактическими условиями. Когда границы опасной зоны неясны, отложите начало и уточните их."
 ],
 [
  "ot-ppe",
  "Применение СИЗ",
  "Защита работника",
  "Как проверить назначение, совместимость и состояние комплекта перед работой.",
  "",
  "locker",
  "005979",
  "ddf3fa",
  "Проверить комплект",
  "Сверьте маркировку, размер и совместимость. Повреждение или сомнение в пригодности требует решения до начала работы."
 ],
 [
  "fire-in",
  "Вводный противопожарный инструктаж",
  "Пожарная безопасность",
  "От первого признака горения до сообщения в пожарную охрану.",
  "fire-intro-materials.html",
  "alarm",
  "9a3225",
  "ffe5da",
  "Как сообщить",
  "При пожаре из безопасного места звоните 101 или 112. Назовите объект, адрес, место пожара и свою фамилию. Для тренировки проговорите сообщение без звонка и запуска извещателя."
 ],
 [
  "fire-place",
  "Первичный противопожарный инструктаж",
  "На рабочем месте",
  "Выходы, оборудование и особенности конкретного помещения.",
  "fire-workplace-materials.html",
  "stairs",
  "903058",
  "fae6ed",
  "Сверить путь",
  "Найдите основной и предусмотренный запасной путь. Уточните, как действовать при задымлении и кому сообщать о препятствии."
 ],
 [
  "go",
  "Гражданская оборона и ЧС",
  "Оповещение",
  "Как различить сигналы, получить указания и действовать по обстановке.",
  "course-gochs.html",
  "radio",
  "364980",
  "e4e9fa",
  "Принять сообщение",
  "Сирена привлекает внимание. Сначала получите официальное сообщение с указаниями для вашей территории."
 ],
 [
  "drone",
  "Угроза БПЛА",
  "Личная безопасность",
  "Укрытие, сообщение об опасности и действия при обнаружении обломков.",
  "course-bpla.html",
  "shelter",
  "3a5b39",
  "e4f0db",
  "Уйти от окон",
  "Не задерживайтесь у стекла ради наблюдения. Следуйте в безопасное место согласно местному оповещению."
 ],
 [
  "aid",
  "Первая помощь",
  "Практикум",
  "Оценка обстановки, вызов помощи и действия до прибытия бригады.",
  "course-first-aid.html",
  "kit",
  "a21c43",
  "ffe5ef",
  "Найти аптечку",
  "Назовите место аптечки на своём объекте и объясните коллеге, как её принести, не подвергая себя опасности."
 ],
 [
  "hotel",
  "Гигиена в гостинице",
  "Санитарные правила",
  "Разделение потоков белья, уборка и хранение средств.",
  "course-hygiene.html",
  "linen",
  "066367",
  "d9f4f4",
  "Разделить потоки",
  "Уточните, куда направляется использованное бельё и где хранится чистое. Проверьте разделение на всём маршруте."
 ],
 [
  "mentor",
  "Наставничество",
  "Работа в паре",
  "Поручение, показ приёма и проверка самостоятельного решения.",
  "course-mentorship.html",
  "mentor",
  "64409a",
  "f1e8ff",
  "Поменяться ролями",
  "Попросите ученика объяснить следующий шаг и условия остановки своими словами. Согласие кивком этого не показывает."
 ],
 [
  "talk",
  "Разрешение конфликтов",
  "Рабочий диалог",
  "Как услышать собеседника, обозначить границы и вовремя позвать помощь.",
  "course-conflict.html",
  "dialogue",
  "80501d",
  "fff0d6",
  "Сменить ракурс",
  "Отделите наблюдаемый факт от предположения о намерении. При угрозе безопасности приоритет у выхода и помощи."
 ]
].map(([id,title,tag,description,original,scene,color,pale,action,tip])=>({id,title,tag,description,original,scene,color,pale,action,tip}));

// Одна граница сезона для ранней обложки, каталога, панорам, уроков и 3D.
// В январе и феврале действует тот же выбор, что в предшествующем декабре.
globalThis.academySeason=function(saved,now=new Date()){
  const m=now.getMonth(),winter=m===11||m<2;
  const period=(winter?'winter-':'regular-')+(now.getFullYear()-(m<2?1:0));
  const manual=saved?.seasonPeriod===period&&['yes','no'].includes(saved.winter);
  return {period,manual,winter:manual?saved.winter:(winter?'yes':'no')};
};

// Дать браузеру адрес единственной нужной обложки, пока сценарии и задания ещё в пути.
if(typeof document!=='undefined'){
  const id=document.currentScript?.dataset.course||document.body?.dataset.course||new URLSearchParams(location.search).get('course');
  const course=academyTopics.find(t=>t.id===id);
  if(course&&(!location.hash||location.hash==='#home')&&!location.pathname.endsWith('/fire-workplace-test.html')){
    let saved;
    try{saved=JSON.parse(localStorage.getItem('sdo:guide:1:display'));}catch{}
    const winter=academySeason(saved).winter==='yes';
    document.documentElement.dataset.winter=winter?'yes':'no';
    const path='assets/academy/art/'+course.scene+(winter?'-w':'');
    const lite=navigator.connection?.saveData||/^(slow-2g|2g)$/.test(navigator.connection?.effectiveType)||
      navigator.hardwareConcurrency<=2||navigator.deviceMemory<=2;
    // Один элемент от старта запроса до готовой обложки, включая режим без кэша.
    const art=document.createElement('img');
    art.className='artwork';art.width=1600;art.height=668;art.alt='';art.fetchPriority='high';
    art.dataset.scene=course.scene;art.dataset.loaded=path;
    art.onerror=()=>{
      art.onerror=()=>{art.hidden=true;};
      art.removeAttribute('srcset');art.src=path+'-t.webp';
    };
    art.sizes='(max-width: 600px) 100vw, min(93vw, 1216px)';
    if(!lite)art.srcset=path+'-s.webp 760w, '+path+'.webp 1600w';
    art.src=path+(lite&&matchMedia('(max-width:600px)').matches?'-l.avif':'-s.webp');
    function previewCover(){
      const main=document.getElementById('main-content');
      document.body.classList.add(course.scene);
      document.documentElement.classList.toggle('lite',!!lite);
      main.innerHTML='<nav class="crumb"><a class="plain" href="course-ot.html">К программам</a></nav>'+
        '<section class="hero" data-preparing><div class="copy"><div class="eyebrow"></div><h1></h1><p></p>'+
        '<div class="cover-loading" role="status">Загрузка… При сбое обновите страницу.</div></div></section>';
      main.querySelector('.hero').prepend(art);
      main.querySelector('.eyebrow').textContent=course.tag;
      main.querySelector('h1').textContent=course.title;
      main.querySelector('p').textContent=course.description;
    }
    if(document.readyState==='loading')document.addEventListener('readystatechange',previewCover,{once:true});
    else previewCover();
  }
}
