'use strict';
document.addEventListener("DOMContentLoaded", function() {

    const prefersReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    /* === 3. СКРОЛЛ И КАПСУЛА ШАПКИ === */
    const scrollProgress = document.getElementById('scrollProgress');
    const toTopBtn = document.getElementById('toTopBtn');
    const quantumHeader = document.getElementById('quantumHeader');
    window.addEventListener('scroll', () => {
      const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
      const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (scrollHeight > 0 && scrollProgress) scrollProgress.style.width = (scrollTop / scrollHeight) * 100 + "%";
      if (toTopBtn) toTopBtn.classList.toggle('visible', scrollTop > 400);
      if (quantumHeader) quantumHeader.classList.toggle('is-scrolled', scrollTop > 60);
    }, { passive: true });

    if (toTopBtn) toTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' }));

    /* === 6. HEADER POPOVERS & ПАСПОРТ СДО === */
    const qAppBtn = document.getElementById('qAppBtn');
    const qAppDropdown = document.getElementById('qAppDropdown');
    const qPassportBtn = document.getElementById('qPassportBtn');
    const qPassportPopover = document.getElementById('qPassportPopover');

    function closeHeaderPopovers() {
      if (qAppDropdown) { qAppDropdown.classList.remove('open'); qAppBtn?.setAttribute('aria-expanded', 'false'); }
      if (qPassportPopover) { qPassportPopover.classList.remove('open'); qPassportBtn?.setAttribute('aria-expanded', 'false'); }
    }
    qAppBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !qAppDropdown.classList.contains('open');
      closeHeaderPopovers();
      if (willOpen) { qAppDropdown.classList.add('open'); qAppBtn.setAttribute('aria-expanded', 'true'); }
    });
    qPassportBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !qPassportPopover.classList.contains('open');
      closeHeaderPopovers();
      if (willOpen) { qPassportPopover.classList.add('open'); qPassportBtn.setAttribute('aria-expanded', 'true'); }
    });
    qAppDropdown?.addEventListener('click', (e) => e.stopPropagation());
    qPassportPopover?.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', closeHeaderPopovers);

    function readStorageKey(key) {
      try {
        const val = parseInt(localStorage.getItem(key), 10);
        return Number.isFinite(val) && val >= 1 ? val : null;
      } catch (e) { return null; }
    }

    const passportCourses = [
      { title: 'Охрана труда (Комплекс)', icon: '🛡️', url: 'course-ot.html', page: readStorageKey('program_a_pdf_page') || readStorageKey('ot_intro_pdf_page') },
      { title: 'Пожарная безопасность', icon: '🔥', url: 'course-fire-safety.html', page: readStorageKey('fire_intro_pdf_page') },
      { title: 'Первая помощь', icon: '🩹', url: 'course-first-aid.html', page: readStorageKey('ot-training:aid:v1:started') },
      { title: 'Действия при угрозе БПЛА', icon: '🚁', url: 'course-bpla.html', page: readStorageKey('bpla_pdf_page') },
      { title: 'ГО и защита от ЧС', icon: '📢', url: 'course-gochs.html', page: readStorageKey('gochs_pdf_page') },
      { title: 'Электробезопасность', icon: '⚡', url: 'course-electrical-safety.html', page:null },
      { title: 'Гигиеническое обучение', icon: '🧼', url: 'course-hygiene.html', page: readStorageKey('hygiene_pdf_page') },
      { title: 'Наставничество', icon: '🛎️', url: 'course-mentorship.html', page: readStorageKey('mentor_pdf_page') },
      { title: 'Управление конфликтами', icon: '🧠', url: 'course-conflict.html', page: readStorageKey('conflict_pdf_page') }
    ];
    const qRingFill = document.getElementById('qRingFill');
    const qPassportPct = document.getElementById('qPassportPct');
    const qPassportRank = document.getElementById('qPassportRank');
    const qPassportList = document.getElementById('qPassportList');

    function renderDigitalPassport() {
      let activeCount = 0;
      passportCourses.forEach(c => { if (c.page !== null && c.page >= 1) activeCount++; });
      const pct = Math.round((activeCount / passportCourses.length) * 100);
      if (qPassportPct) qPassportPct.textContent = `${pct}%`;
      const progressText=`Начато курсов на портале · ${activeCount} из ${passportCourses.length} (${pct}%)`;
      qPassportBtn?.setAttribute('title',progressText);
      qPassportBtn?.setAttribute('aria-label','Открыть паспорт обучения. '+progressText);
      if (qRingFill) {
        const circumference = 62.83;
        const offset = circumference - (pct / 100) * circumference;
        qRingFill.style.strokeDashoffset = `${offset}`;
      }
      if (qPassportRank) {
        qPassportRank.textContent = `Начато курсов · ${activeCount} из ${passportCourses.length}`;



      }
      if (qPassportList) {
        qPassportList.innerHTML = passportCourses.map(c => `
          <a href="${c.url}" class="q-pass-item">
            <div class="q-pass-item-left"><span aria-hidden="true">${c.icon}</span><span class="q-pass-item-title">${c.title}</span></div>
            <span class="q-pass-item-status ${c.page ? 'in-progress' : ''}">${c.page ? (['course-first-aid.html','course-electrical-safety.html'].includes(c.url) ? 'Начато' : `Стр. ${c.page}`) : 'Не начат'}</span>
          </a>
        `).join('');
      }
    }
    function refreshPassport(){
      try{
        const entry=passportCourses.find(c=>c.url==='course-electrical-safety.html');
        entry.page=ebProgress.started()?1:null;
      }catch{}
      renderDigitalPassport();
    }
    refreshPassport();
    addEventListener('pageshow',refreshPassport);
    addEventListener('storage',e=>{if(!e.key||e.key.startsWith('ot-training:eb:'))refreshPassport();});

    /* Практикум работает независимо от навигации и поиска. */

    /* === 10. МОДАЛКИ И ГОЛОСОВОЙ ПОИСК === */
    const searchItems = [
      { title: 'Первые действия при электротравме', tag: 'Первая помощь', words:'удар током ток электротравма 112 реанимация слр дыхание пострадавший', icon: '✚', url: 'el-group-1.html#first-aid' },
      { title: 'Провод на земле и шаговое напряжение', tag:'Урок 6 · I группа', words:'упал лежит обрыв провода линия лэп', icon:'⚡', url:'el-group-1.html#lesson-6' },
      { title: 'Именной тест · I группа', tag:'По приглашению', words:'код есть отчет фио журнал должность', icon:'▤', url:'el-group-1-record.html' },
      { title: 'Осмотреть рабочее место', tag: 'осмотр провод 1 группа', icon: '⌕', url: 'el-group-1.html#desk' },
      { title: 'Карточки устной репетиции', tag:'I группа', words:'без подсказки восемь ситуаций', icon:'◉', url:'el-group-1.html#speak' },
      { title: 'Тренировка устного опроса', tag: 'инструктаж 1 группа', icon: '◉', url: 'el-group-1.html#oral' },
      { title: 'Как получить II группу', tag:'II группа', words:'стаж обучение часы 72 требования',icon:'▤',url:'el-group-2-materials.html#lesson-1' },
      { title: 'Пять вопросов с разбором', tag:'II группа', words:'подготовка короткая тренировка',icon:'⑤',url:'el-group-2-materials.html#coach' },
      { title: 'У станка человек без сознания', tag:'Ситуации · II группа', words:'первая помощь коллега не отвечает',icon:'✚',url:'el-group-2-materials.html#plan-1' },
      { title: 'Инструмент в сыром помещении', tag:'Ситуации · II группа', words:'влажность класс инструмента',icon:'▤',url:'el-group-2-materials.html#plan-2' },
      { title: 'Защита при повреждении изоляции', tag:'Ситуации · II группа', words:'кабель корпус автомат узо n pe',icon:'ϟ',url:'el-group-2-materials.html#plan-3' },
      { title: 'Замена в бригаде', tag:'Ситуации · II группа', words:'наряд допуск состав бригады',icon:'▤',url:'el-group-2-materials.html#plan-4' },
      { title: 'Подготовка места со снятием напряжения', tag:'II группа', words:'шесть 6 меры шаги порядок плакаты 16 1',icon:'⑥',url:'el-group-2-materials.html#lesson-35' },
      { title: 'Стаж и требования к образованию',tag:'III группа',words:'как получить условия месяц',icon:'◷',url:'el-group-3.html#lesson-1' },
      { title: 'Быстрый повтор · 20 схем', tag:'III группа', words:'схема ситуации практика',icon:'↻',url:'el-group-3.html#scene-1' },
      { title: 'Как различить TN-C и TN-S',tag:'III группа',words:'защита pen pe схемы заземление',icon:'↻',url:'el-group-3.html#scene-14' },
      { title: 'Главная страница СДО', tag: 'Дашборд', icon: '🏠', url: 'index.html' },
      { title: 'Каталог всех программ (9)', tag: 'Реестр', icon: '📚', url: 'programs.html' },
      { title: 'Инструкции по обучению', tag: 'Регламент', icon: '📋', url: 'instructions.html' },
      { title: 'Раздел «Ответственным»', tag: 'ИТР', icon: '👔', url: 'for-responsibles.html' },
      { title: 'I группа по электробезопасности (Инструктаж)', tag: '1 группа ПОТЭУ 903н', icon: '⚡', url: 'el-group-1.html' },

      { title: 'Тест по электробезопасности · I группа', tag: '20 вопросов 1 группа', icon: '🎯', url: 'el-group-1.html#test' },
      { title: 'Электробезопасность · II группа (2 группа)', tag: 'Обучение', icon: '⚡', url: 'el-group-2-materials.html' },
      { title: 'Электробезопасность · III группа (3 группа)', tag: 'Обучение', icon: '⚡', url: 'el-group-3.html' },
      { title: 'Тест по электробезопасности · II группа (2 группа)', tag: '50 вопросов', icon: '🎯', url: 'el-group-2-materials.html#test' },
      { title: 'Тест по электробезопасности · III группа (3 группа)', tag: '50 вопросов', icon: '🎯', url: 'el-group-3.html#test' },
      { title: 'Охрана труда (Комплекс)', tag: 'ПП № 2464', icon: '🛡️', url: 'course-ot.html' },
      { title: 'Пожарная безопасность', tag: 'МЧС № 1120', icon: '🔥', url: 'course-fire-safety.html' },
      { title: 'Первая помощь пострадавшим', tag: 'Минздрав 220н', icon: '🩹', url: 'course-first-aid.html' },
      { title: 'Действия при угрозе атаки БПЛА', tag: 'ФЗ-35 / 68-ФЗ', icon: '🚁', url: 'course-bpla.html' },
      { title: 'ГО и защита от ЧС', tag: 'ФЗ № 28', icon: '📢', url: 'course-gochs.html' }
    ];
    const searchModal = document.getElementById('searchModal');
    const modalSearchInput = document.getElementById('searchModalInput');
    const searchResultsList = document.getElementById('searchResultsList');
    const sosModal = document.getElementById('sosModal');
    let previousFocus = null, activeModal = null;

    function getFocusable(modal) {
      return Array.from(modal.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ));
    }
    function trapFocusHandler(e) {
      if (e.key !== 'Tab' || !activeModal) return;
      const focusable = getFocusable(activeModal);
      if (focusable.length === 0) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    function openModal(modal, focusTarget) {
      closeHeaderPopovers();
      previousFocus = document.activeElement;
      activeModal = modal;
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      modal.removeAttribute('inert');
      document.addEventListener('keydown', trapFocusHandler, true);
      const target = focusTarget || getFocusable(modal)[0];
      target?.focus({preventScroll:true});
      if(target && document.activeElement!==target){
        requestAnimationFrame(()=>{
          if(activeModal===modal&&!modal.contains(document.activeElement))target.focus({preventScroll:true});
        });
      }
    }
    function closeModal(modal) {
      if (!modal.classList.contains('open')) return;
      modal.classList.remove('open');
      modal.setAttribute('inert', '');
      modal.setAttribute('aria-hidden', 'true');
      document.removeEventListener('keydown', trapFocusHandler, true);
      if (activeModal === modal) activeModal = null;
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
        previousFocus = null;
      }
    }
    function renderSearchModalList(query = '') {
      const normalize=text=>text.toLowerCase().replaceAll('ё','е').replace(/напрежен/g,'напряжен')
        .replace(/[^а-яa-z0-9]+/g,' ').trim()
        .replace(/(^| )(iii|треть[а-я]+|3(?: я)?)(?= |$)/g,'$1 3')
        .replace(/(^| )(ii|втор[а-я]+|2(?: я)?)(?= |$)/g,'$1 2')
        .replace(/(^| )(i|перв[а-я]+|1(?: я)?) (?=групп)/g,'$1 1 ')
        .replace(/групп[а-я]*/g,'группа').trim();
      const q=normalize(query.slice(0,160)).replace(/.*(?:шибанул|ударил|стукнул|дернул|бьет|било|удар)[а-я]* (?:электрическим )?током.*/,'электротравма')
        .replace(/.*(?:провод[а-я]* (?:оборвал|упал|лежит)|(?:обрыв|оборван|упал)[а-я]* провод).*/,'провод на земле');
      const words=q.split(' ').filter(x=>!['что','как','если','делать','меня','я','в','на','и'].includes(x));
      const filtered=searchItems.filter(i=>{
        const text=normalize([i.title,i.tag,i.words].join(' '));
        return words.every(w=>/^[123]$/.test(w)?text.split(' ').includes(w):text.includes(w));
      });
      searchResultsList.innerHTML = filtered.length === 0
        ? `<div class="search-empty">Попробуйте другое слово или выберите раздел выше.</div>`
        : filtered.map(i => `<a href="${i.url}" class="search-result-item" ${i.url.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}><div class="sri-left"><span aria-hidden="true">${i.icon}</span><span>${i.title}</span></div><span class="sri-tag">${i.tag}</span></a>`).join('');
    }
    function openSearchModal() { openModal(searchModal, modalSearchInput); modalSearchInput.value = ''; renderSearchModalList(''); }
    function closeSearchModalFn() { closeModal(searchModal); }
    function openSosModal() { openModal(sosModal, document.getElementById('closeSosModal')); }
    function closeSosModalFn() { closeModal(sosModal); }

    document.getElementById('qHeaderSearchBtn')?.addEventListener('click', openSearchModal);
    document.getElementById('mobSearchBtn')?.addEventListener('click', openSearchModal);
    document.getElementById('closeSearchModal')?.addEventListener('click', closeSearchModalFn);
    searchModal?.addEventListener('click', (e) => { if (e.target === searchModal) closeSearchModalFn(); });
    modalSearchInput?.addEventListener('input', (e) => renderSearchModalList(e.target.value));

    document.getElementById('qHeaderSosBtn')?.addEventListener('click', openSosModal);
    document.getElementById('mobSosBtn')?.addEventListener('click', openSosModal);
    document.getElementById('closeSosModal')?.addEventListener('click', closeSosModalFn);
    sosModal?.addEventListener('click', (e) => { if (e.target === sosModal) closeSosModalFn(); });

    const voiceSearchBtn = document.getElementById('voiceSearchBtn');
    voiceSearchBtn?.addEventListener('click', () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        voiceSearchBtn.title = 'Голосовой поиск не поддерживается';
        voiceSearchBtn.setAttribute('aria-label', 'Голосовой поиск не поддерживается вашим браузером');
        modalSearchInput?.focus();
        return;
      }
      try {
        const recognition = new SR();
        recognition.lang = 'ru-RU';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        voiceSearchBtn.disabled = true;
        voiceSearchBtn.textContent = '⏳';
        recognition.onresult = (e) => {
          const transcript = e.results[0][0].transcript;
          if (modalSearchInput) {
            modalSearchInput.value = transcript;
            renderSearchModalList(transcript);
            modalSearchInput.focus();
          }
        };
        recognition.onerror = () => { /* silent */ };
        recognition.onend = () => {
          voiceSearchBtn.disabled = false;
          voiceSearchBtn.textContent = '🎤';
        };
        recognition.start();
      } catch (e) {
        voiceSearchBtn.disabled = false;
        voiceSearchBtn.textContent = '🎤';
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.code==='KeyK'||e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        if (searchModal.classList.contains('open')) closeSearchModalFn();
        else if(!sosModal.classList.contains('open')) openSearchModal();
      }
      if (e.key === 'Escape') {
        closeHeaderPopovers();
        if (searchModal.classList.contains('open')) closeSearchModalFn();
        if (sosModal.classList.contains('open')) closeSosModalFn();
      }
    });
  });
