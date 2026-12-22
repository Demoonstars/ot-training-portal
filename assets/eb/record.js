'use strict';
(()=>{
  const url='https://functions.yandexcloud.net/d4etm3nlpfcdnqcivpgf';
  const page=document.getElementById('view');
  const policy=document.getElementById('journal-policy');
  let code='',terms=null,person=null,run=null,answers=[],pending=false,request=null;
  const $=s=>page.querySelector(s);
  function clean(){
    request?.abort();request=null;
    code='';terms=person=run=null;answers=[];pending=false;
  }
  function show(body){
    policy.open=false;
    policy.hidden=false;
    page.innerHTML='<div class="reading record"><div class="split record-link"><a href="el-group-1.html#test">← Выбор режима</a><span>Именной тест · I группа</span></div>'+body+'</div>';
    const heading=$('h1');
    heading.tabIndex=-1;heading.focus({preventScroll:true});scrollTo(0,0);
  }
  const alert='<p role="alert" class="record-error" hidden></p>';
  function error(message){
    const box=$('[role=alert]');
    if(!box)return;
    box.textContent=message;
    box.hidden=false;
    box.scrollIntoView({block:'nearest'});
  }
  async function send(action,more={}){
    const controller=request=new AbortController();
    const timer=setTimeout(()=>controller.abort(),19000);
    try{
      const response=await fetch(url,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
        signal:controller.signal,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,code,...more})});
      if(!response.ok)throw Object.assign(new Error(),{status:response.status});
      return await response.json();
    }finally{clearTimeout(timer);if(request===controller)request=null;}
  }
  function bind(label,task){
    const form=$('form'),submit=$('[type=submit]');
    form.onsubmit=async e=>{
      e.preventDefault();
      if(pending||!form.reportValidity())return;
      $('[role=alert]').hidden=true;
      const labelNodes=Array.from(submit.childNodes);
      pending=true;submit.disabled=true;submit.textContent=label;
      form.setAttribute('aria-busy','true');
      try{await task(form);}
      catch(reason){
        if(!form.isConnected)return;
        error(reason.status===403?'Приглашение не принято. Проверьте код и срок его действия.':
          reason.status===410?'Срок попытки истёк. Запись не подтверждена. Начните новый тест по приглашению.':
          reason.status===422?'Проверьте ФИО, должность и организацию. Запись не подтверждена.':
          answers.length===20?'Подтверждения записи пока нет. Сохраните вкладку открытой, проверьте связь и повторите отправку.':
          'Сервис временно недоступен. Проверьте соединение и попробуйте ещё раз.');
      }finally{
        pending=false;submit.disabled=false;submit.replaceChildren(...labelNodes);form.removeAttribute('aria-busy');
      }
    };
  }
  const fields=`<label class="field">Фамилия, имя и отчество при наличии<input id="candidate" maxlength="120" spellcheck="false" required minlength="2" autocomplete="off"></label>
    <label class="field">Организация<input id="company" required minlength="2" maxlength="150" autocomplete="off"></label>
    <label class="field">Должность<input id="job" required minlength="2" maxlength="100" autocomplete="off"></label>`;
  function gate(){
    clean();
    show(`<section class="paper access">
      <div class="record-cover"><div class="over">Шаг 1 из 2 · Вход по коду</div><h1>Анкета участника</h1>
      <p>20 вопросов · зачёт от 17 верных ответов</p></div>
      <p id="entry-info">Введите код от организатора. После проверки кода откроются поля анкеты и согласие на обработку данных.</p>
      <form autocomplete="off">
        <label class="field">Код приглашения<input type="password" maxlength="64" required autocomplete="off" id="invite" spellcheck="false" autocapitalize="off" aria-describedby="entry-info" placeholder="Вставьте код"></label>
        ${alert}<button class="btn" type="submit">Проверить код →</button>
      </form>
      <fieldset class="locked-profile" disabled aria-describedby="entry-info">
        <legend>Шаг 2 · Ваши данные</legend>
        ${fields}
      </fieldset>
      <div class="record-help">Нет кода? Запросите его у организатора или выберите <a href="el-group-1.html#test">самопроверку без ФИО</a>.</div>
    </section>`);
    bind('Проверяем код…',async()=>{
      code=$('#invite').value.replace(/[\s-]/g,'').toLowerCase();
      if(!/^[a-f0-9]{32}$/.test(code))return error('Вставьте код полностью. Он содержит 32 буквы и цифры без учёта дефисов.');
      terms=await send('policy');
      if(!terms?.contact||!terms.operator||!terms.policy||!terms.consent)throw Error();
      profile();
    });
  }
  function profile(){
    show(`<section class="paper identity"><div class="over">Шаг 2 из 2 · Код подтверждён</div>
      <h1>Анкета участника</h1>
      <p>Организатор увидит результат при любом балле. Для самопроверки без отправки выберите <a href="el-group-1.html#test">анонимную тренировку</a>.</p>
      <p class="operator"></p><p class="contact"></p>
      <details class="concept policy"><summary>Политика обработки персональных данных</summary></details>
      <form autocomplete="off">
        ${fields}
        <div class="consent"><h2>Согласие на обработку персональных данных</h2>
        <p id="statement"></p>
        <label class="consent-check"><input id="agree" type="checkbox" required>Даю отдельное согласие на обработку моих персональных данных указанным оператором</label></div>
        <p class="note">На тест есть четыре часа. Сведения и ответы передадим после нажатия «Завершить и отправить». При обновлении страницы заполненные поля и незавершённые ответы будут потеряны.</p>
        ${alert}<button class="btn" type="submit">Начать именной тест →</button>
      </form></section>`);
    $('.policy').append(policy.querySelector('.terms').cloneNode(true));
    policy.hidden=true;
    for(const node of page.querySelectorAll('.operator'))node.textContent='Оператор — '+terms.operator+'.';
    for(const node of page.querySelectorAll('.contact'))node.textContent='Адрес для обращений и отзыва согласия — '+terms.contact+'.';
    $('.terms-version').textContent='Редакция '+terms.version;
    $('#statement').textContent=terms.consent;
    bind('Готовим вопросы…',async()=>{
      const name=$('#candidate').value.trim(),job=$('#job').value.trim(),company=$('#company').value.trim();
      if(name.length<2||!/^\p{L}[\p{L}\p{M} '.’-]+$/u.test(name))return error('Проверьте написание фамилии и имени.');
      if([job,company].some(s=>s.length<2||!/^[\p{L}\p{N}«"][\p{L}\p{N}\p{M} №,.()«»'"’/&—–-]+$/u.test(s))||!(/^[\p{L}\p{N}]/u.test(job)))return error('Начните должность с буквы или цифры. Проверьте название организации и должность, уберите специальные знаки.');
      if(!$('#agree').checked)return;
      const next=await send('begin',{accept:true,policy:terms.policy});
      if(!next.token||next.questions?.length!==20)throw Error();
      person={name,job,company};run=next;answers=[];question();
    });
  }
  function question(){
    const n=answers.length,q=run.questions[n];
    show(`<form class="paper quiz" autocomplete="off">
      <div class="quiz-status"><div class="quiz-line"><div class="over">Вопрос ${n+1} из 20</div><span class="answered">${n*5}%</span></div>
      <div class="quiz-track"><progress aria-label="Дано ответов" value="${n}" max="20"></progress></div></div>
      <h1 id="prompt"></h1>
      ${['А','Б','В'].map((l,i)=>`<label><b class="letter">${l}</b><input type="radio" name="answer" required value="${i}"><span></span></label>`).join('')}
      <div class="actions quiz-end"><button class="btn dark" type="submit" disabled>${n===19?'Завершить и отправить':'Подтвердить ответ →'}</button></div>
      ${alert}<p class="note">Именной режим. Ответы хранятся только в этой вкладке до завершения теста.</p>
    </form>`);
    $('#prompt').textContent=q.text;
    page.querySelectorAll('.quiz label span').forEach((el,i)=>el.textContent=q.options[i]);
    if(n)$('.quiz-track').style.setProperty('--lit',(5*n-2.5)+'%');
    $('form').onchange=()=>{$('[type=submit]').disabled=false;};
    $('form').onsubmit=e=>{
      e.preventDefault();
      const answer=$('input:checked');
      if(!answer||pending)return;
      answers.push(+answer.value);
      if(answers.length===20)return finish();
      question();
    };
  }
  function finish(){
    show(`<section class="paper"><div class="over">20 из 20</div><h1>Запись результата</h1>
      <form>${alert}<button class="btn" type="submit">Повторить отправку</button></form>
      <p class="note">Не закрывайте вкладку до подтверждения. Повторять тест при кратковременном сбое не нужно.</p></section>`);
    bind('Сохраняем результат…',async()=>{
      const result=await send('finish',{accept:true,policy:terms.policy,token:run.token,...person,answers});
      if(result.recorded!==true||typeof result.ref!=='string'||!Number.isInteger(result.score)||
        result.score<0||result.score>20||result.passed!==(result.score>=17)||result.missed?.length!==20-result.score)throw Error();
      clean();summary(result);
    });
    $('form').requestSubmit();
  }
  function summary(r){
    show(`<section class="paper">
      <div class="record-cover ${r.passed?'record-pass':''}"><div class="over">Учебный результат · I группа</div>
      <h1>${r.passed?'Зачёт':'Не зачтено'} · ${r.score} из 20</h1><p>Ошибок · ${20-r.score}. Допускается до трёх.</p></div>
      <p class="receipt" role="status"><strong>Запись в журнале тренировок подтверждена</strong><small>Номер записи</small><code></code></p>
      <p>Сохраните номер для связи с организатором. Тест не присваивает группу. Нужен инструктаж с устным опросом и при необходимости проверкой навыков.</p>
      ${r.missed.length?'<h2>Разбор ошибок</h2>':''}<div id="misses"></div>
      <div class="actions"><a class="btn" href="el-group-1.html#oral">Устный опрос →</a><button type="button" class="btn alt" id="print">Печать</button><button type="button" class="btn link" id="exit">Закрыть результат</button></div></section>`);
    $('.receipt code').textContent=r.ref;
    for(const item of r.missed){
      const details=document.createElement('details');details.className='concept';
      for(const [tag,value] of [['summary',item.text],['p','Ваш ответ — '+item.selected],['strong','Верный ответ — '+item.correct],['p',item.rule]]){
        const el=document.createElement(tag);el.textContent=value;details.append(el);
      }
      if(Number.isInteger(item.lesson)&&item.lesson>=1&&item.lesson<=8){
        const a=document.createElement('a');a.textContent='Повторить урок '+item.lesson+' →';a.href='el-group-1.html#lesson-'+item.lesson;a.target='_blank';a.rel='noopener noreferrer';details.append(a);
      }
      $('#misses').append(details);
    }
    $('#print').onclick=()=>window.print();$('#exit').onclick=gate;
  }
  addEventListener('beforeunload',event=>{
    if(!run)return;
    event.preventDefault();event.returnValue=true;
  });
  addEventListener('pagehide',()=>{clean();page.replaceChildren();});
  addEventListener('pageshow',e=>{if(e.persisted)gate();});
  if(top!==self)page.textContent='Для входа откройте тест в отдельной вкладке.';
  else{
    gate();
    if(location.hash==='#journal-policy'){
      policy.open=true;
      policy.scrollIntoView();
    }
  }
})();
