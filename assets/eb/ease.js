'use strict';
(()=>{
  const jumps=document.querySelector('.group-jump');
  if(jumps){
    // Якоря работают и без JS. Подсветка нужна только при одной колонке.
    const cards=[...document.querySelectorAll('#groups .program')];
    const links=[...jumps.querySelectorAll('a')];
    const narrow=matchMedia('(max-width:760px)');
    let frame=0,active=-1;
    function update(){
      frame=0;
      const line=jumps.getBoundingClientRect().bottom+Math.min(innerHeight*.18,120);
      const next=cards.reduce((index,card,i)=>card.getBoundingClientRect().top<=line?i:index,0);
      if(next===active)return;
      links[active]?.removeAttribute('aria-current');
      links[next].setAttribute('aria-current','location');
      active=next;
    }
    function sync(){
      if(!frame)frame=requestAnimationFrame(update);
    }
    function track(){
      if(narrow.matches){
        sync();
        window.addEventListener('scroll',sync,{passive:true});
        window.addEventListener('resize',sync);
      }else{
        window.removeEventListener('scroll',sync);
        window.removeEventListener('resize',sync);
      }
    }
    track();
    narrow.addEventListener?.('change',track);
    return;
  }

  const clean=s=>s.toLowerCase().replace(/ё/g,'е').replace(/напреж/g,'напряж').replace(/[^а-яa-z0-9]+/g,' ').trim();
  // Словарь к заголовкам. Не загружаем ради быстрого перехода весь банк заданий.
  function hints(q,group){
    if(/(удар|шибан|долбан|дерну|пора[зж]).*ток|током|электротравм|перв[а-я]* помо[шщ]|^112$/.test(q))
      return [[],[7,8],[5,6,7,9,10],[6,7]][group];
    if(/шагов|обрыв провод|провод (лежит|упал)|упал провод|оборва.*провод/.test(q))
      return [[],[6],[43,2,38],[6]][group];
    if(/слр|реанимац|не дыш/.test(q))return [[],[8],[9],[7]][group];
    if(/без сознания|потерял сознание|кровотеч/.test(q))return [[],[8],[7,8,9,10],[7]][group];
    if(group===1&&/кабел|вилк|изоляци|проводк/.test(q))return [3,4];
    if(group===2&&/кабельн[а-я]* лини/.test(q))return [39];
    if(group===2&&/узо|дифавтомат|автоматич.*выключ/.test(q))return [16];
    return [];
  }
  window.ebFinder=(lessons,showAll)=>{
    const nav=document.querySelector('.eb-page header nav');
    if(!nav||!window.HTMLDialogElement?.prototype.showModal)return;
    const group=Number(document.body.dataset.group);
    const key=document.createElement('button');
    key.type='button';
    key.className='find-lesson';
    key.setAttribute('aria-haspopup','dialog');
    key.setAttribute('aria-label','Найти урок');
    key.setAttribute('aria-keyshortcuts','Control+k Meta+k');
    key.title='Найти урок (Ctrl + K)';
    key.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg><span>Найти урок</span>';
    nav.querySelector('.groups-link').before(key);
    nav.classList.add('has-finder');
    const box=document.createElement('dialog');
    box.className='lesson-finder';
    box.setAttribute('aria-labelledby','finder-heading');
    box.innerHTML=`<div class="finder-head"><h2 id="finder-heading">Уроки · ${'I'.repeat(group)} группа</h2>
      <button type="button" class="finder-close" aria-label="Закрыть поиск"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M6 18 18 6"/></svg></button></div>
      <input type="search" autofocus placeholder="Название или номер урока" maxlength="80" autocomplete="off" aria-label="Название или номер урока" enterkeyhint="go">
      <div class="finder-tools"><button type="button" aria-pressed="false">Только неизученные</button><span role="status"></span></div>
      <div class="finder-list"></div>
      <div class="finder-foot"><a href="programs.html">Каталог программ</a><a href="#topics">Все темы →</a></div>`;
    document.body.append(box);
    const field=box.querySelector('input'),list=box.querySelector('.finder-list');
    const unread=box.querySelector('[aria-pressed]'),count=box.querySelector('[role=status]');
    let rows=[];
    function filter(){
      const q=clean(field.value),suggest=hints(q,group);
      const number=/^(?:(?:урок|тема) )?(\d+)$/.exec(q);
      const words=q.split(' ');
      const onlyNew=unread.getAttribute('aria-pressed')==='true';
      const visible=rows.filter(({n,done,text})=>(!onlyNew||!done)&&
        (suggest.includes(n)||(number?Number(number[1])===n:words.every(w=>text.includes(w)))));
      const priority=n=>suggest.includes(n)?suggest.indexOf(n):suggest.length;
      if(suggest.length)visible.sort((a,b)=>priority(a.n)-priority(b.n));
      count.textContent='Найдено '+visible.length+' из '+rows.length;
      list.replaceChildren(...visible.map(item=>item.link));
      if(!visible.length){
        const p=document.createElement('p'),clear=document.createElement('button');
        p.textContent=q?'Такого урока нет. Попробуйте часть названия или номер.':'Вы изучили все темы этой группы.';
        clear.type='button';
        clear.textContent='Показать все уроки';
        clear.onclick=()=>{reset();field.focus();};
        list.append(p,clear);
      }
      list.scrollTop=0;
    }
    function reset(){
      field.value='';
      unread.setAttribute('aria-pressed','false');
      filter();
    }
    // Экранная клавиатура может уменьшить видимую часть страницы без изменения 100dvh.
    const viewport=window.visualViewport;
    function fit(){
      if(!viewport||viewport.scale!==1)return;
      box.style.top=viewport.offsetTop+'px';
      box.style.bottom=Math.max(0,innerHeight-viewport.height-viewport.offsetTop)+'px';
      box.style.maxHeight=Math.max(0,viewport.height-12)+'px';
      box.classList.toggle('compact',viewport.height<470);
    }
    box.onclose=()=>{
      viewport?.removeEventListener('resize',fit);
      viewport?.removeEventListener('scroll',fit);
    };
    function open(){
      if(document.querySelector('dialog[open]'))return;
      rows=lessons().map(({title,section,done},i)=>{
        const link=document.createElement('a'),n=i+1;
        link.href='#lesson-'+n;
        if(location.hash===link.hash)link.setAttribute('aria-current','page');
        link.innerHTML='<span></span><b></b><small></small>';
        link.firstChild.textContent=String(n).padStart(2,'0');
        link.querySelector('b').textContent=title;
        link.lastChild.textContent=(done?'✓ Изучено · ':'')+(location.hash===link.hash?'Открыто сейчас':section);
        if(done)link.className='is-read';
        return {link,n,done,text:clean(title+' '+section)};
      });
      reset();
      fit();
      viewport?.addEventListener('resize',fit);
      viewport?.addEventListener('scroll',fit);
      box.showModal();
      field.focus();
    }
    key.onclick=open;
    box.querySelector('.finder-close').onclick=()=>box.close();
    box.onclick=e=>{
      const a=e.target.closest('a');
      if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      box.close();
      if(location.hash===a.hash){
        e.preventDefault();
        if(a.hash==='#topics')return showAll();
        document.querySelector('#view h1')?.focus({preventScroll:true});
        window.scrollTo(0,0);
      }
    };
    box.addEventListener('click',e=>{
      if(e.target!==box)return;
      const r=box.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
    });
    unread.onclick=()=>{
      unread.setAttribute('aria-pressed',String(unread.getAttribute('aria-pressed')!=='true'));
      filter();
    };
    field.oninput=filter;
    box.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.target===field&&e.key==='Enter'){
        e.preventDefault();
        list.querySelector('a')?.click();
      }
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        const down=e.key==='ArrowDown';
        if(e.target===field&&!down)return;
        if(e.target!==field&&!list.contains(e.target))return;
        e.preventDefault();
        const to=e.target===field?list.querySelector('a'):down?e.target.nextElementSibling:e.target.previousElementSibling||field;
        to?.focus();
      }
    };
    window.addEventListener('keydown',e=>{
      if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.code==='KeyK'){
        e.preventDefault();
        open();
      }
    });
    window.addEventListener('hashchange',()=>{if(box.open)box.close();});
  };
})();
