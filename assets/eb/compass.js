'use strict';
// Кнопки сохраняют подпись и направление без JS. Украшаем только элементы навигации.
(()=>{
  const view=document.getElementById('view');
  const svgNS='http://www.w3.org/2000/svg';
  function arrow(direction){
    const svg=document.createElementNS(svgNS,'svg'),path=document.createElementNS(svgNS,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('width','19');svg.setAttribute('height','19');
    svg.setAttribute('class','direction');
    svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',direction==='←'?'M20 12H4m7-7-7 7 7 7':direction==='↓'?'M12 4v16m-7-7 7 7 7-7':'M4 12h16m-7-7 7 7-7 7');
    svg.append(path);
    return svg;
  }
  function decorate(root){
    for(const node of root.querySelectorAll('.enter span,.lab-jump span,.sky-path,.coach-link>b,.btn,.split>a,.with-code,.invitation i,.browse-lessons a')){
      const first=node.firstChild,last=node.lastChild;
      if(first?.nodeType===3&&/^←/.test(first.data)){
        first.data=first.data.slice(1).trimStart();
        node.prepend(arrow('←'));
      }else if(last?.nodeType===3&&/[→↓]$/.test(last.data)){
        const sign=last.data.slice(-1);
        last.data=last.data.slice(0,-1).trimEnd();
        node.append(arrow(sign));
      }
    }
  }
  if(!view){decorate(document);return;}
  const wide=matchMedia('(min-width:1060px)');
  const key=document.querySelector('.outline-key');
  function mounted(){
    decorate(view);
    const outline=view.querySelector('#lesson-outline');
    if(outline){
      key.setAttribute('aria-controls',outline.id);
      key.setAttribute('aria-label','Оглавление урока');
      key.setAttribute('aria-expanded',String(outline.open));
    }else{
      key?.removeAttribute('aria-controls');
      key?.removeAttribute('aria-expanded');
    }
  }
  view.addEventListener('toggle',event=>{
    if(event.target.id==='lesson-outline')key.setAttribute('aria-expanded',String(event.target.open));
  },true);
  view.addEventListener('click',event=>{
    const summary=event.target.closest('#lesson-outline[open]>summary');
    if(!summary||wide.matches)return;
    event.preventDefault();
    summary.parentElement.open=false;
    key.focus({preventScroll:true});
  });
  function reflow(){
    const outline=view.querySelector('#lesson-outline');
    if(outline&&!outline.contains(document.activeElement))outline.open=wide.matches;
  }
  wide.addEventListener?.('change',reflow);
  mounted();
  new MutationObserver(mounted).observe(view,{childList:true});
})();
