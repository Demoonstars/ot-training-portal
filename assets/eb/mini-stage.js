'use strict';
// Подключаем только модель текущей страницы. В экономном режиме все сетки,
// шейдеры и буферы ждут явного открытия 3D.
(()=>{
  const root=document.documentElement;
  const base=new URL('.',document.currentScript.src),files=new Map();
  const lite=root.matches('.light-device,.save-data');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const contrast=matchMedia('(forced-colors: active)');
  let session;
  const cube='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M12 2 22 7.5v10L12 23 2 17.5v-10Z M2 7.5 12 13l10-5.5M12 13v10M7 5l10 5.5"/></svg>';
  function load(name){
    if(!files.has(name)){
      const s=document.createElement('script');
      s.src=new URL('mini-'+name+'.js?v=261228a',base);
      files.set(name,new Promise((resolve,reject)=>{
        s.onload=resolve;
        s.onerror=()=>{files.delete(name);s.remove();reject(Error(name));};
        document.head.append(s);
      }));
    }
    return files.get(name);
  }
  function stage(air){
    const kind=air?'air':'train';
    let engine,loading,canvas,stamp,stop,closed=false,view,retired=lite;
    function build(){
      if(!window.WebGL2RenderingContext)return Promise.resolve();
      if(engine&&!engine.lost())return Promise.resolve(engine);
      if(loading)return loading;
      const scripts=['mesh','light',...(air?['air']:['train','bogie'])];
      loading=Promise.all(scripts.map(load)).then(()=>{
        if(closed||!root.classList.contains('winter')||retired&&!view)return;
        canvas=document.createElement('canvas');
        const renderer=window.ebMiniLight(canvas,air,!lite);
        if(!renderer)return;
        try{
          const mesh=window.ebMiniMesh(kind,!lite);
          renderer.upload(mesh);canvas.dataset.mesh=kind;canvas.dataset.faces=mesh.triangles;
          if(renderer.lost())throw Error('WebGL');
          engine=renderer;
          return renderer;
        }catch(e){renderer.destroy();throw e;}
      }).finally(()=>{loading=null;});
      return loading;
    }
    function dispose(){
      engine?.destroy();engine=null;
      if(canvas){canvas.width=canvas.height=1;canvas.remove();canvas=null;}
    }
    function button(container){
      const b=document.createElement('button');
      b.type='button';b.className='mini-call';b.setAttribute('aria-haspopup','dialog');
      b.title=air?'Рассмотреть дирижабль в 3D':'Рассмотреть поезд в 3D';
      b.setAttribute('aria-label',b.title);b.innerHTML=cube+'<span>3D</span>';
      b.addEventListener('click',async event=>{
        event.preventDefault();event.stopPropagation();
        if(view||b.hasAttribute('aria-busy'))return;
        b.setAttribute('aria-busy','true');
        try{
          await load('view');
          if(!closed&&b.isConnected&&!view){
            view=window.ebMiniView({air,lite,trigger:b,build:async()=>{
              const renderer=await build();
              if(renderer)return {renderer,canvas};
            },done(){
              view=null;
              if((lite&&retired)||engine?.lost())dispose();

              stamp?.();
            }});
          }
        }catch{
          b.title='3D пока недоступно. Нажмите, чтобы повторить.';
        }finally{b.removeAttribute('aria-busy');}
      });
      container.append(b);
      return b;
    }
    function warm(repaint,manual=false){
      stamp=repaint;
      if((lite&&!manual)||closed||reduced.matches||contrast.matches||!root.classList.contains('winter'))return;
      retired=false;
      build().then(()=>{if(!closed&&!view)stamp?.();}).catch(()=>{});
    }
    function frame(w,h,options){
      if(!engine||view||closed||engine.lost())return;
      if(lite){
        if(air){w=345;h=230;}else{w=504;h=133;}
      }
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      return engine.render(options);
    }
    function destroy(){
      closed=true;stamp=null;view?.close();dispose();stop?.();
    }
    if(air){
      const host=document.querySelector('.panorama');
      button(host);
      const observer=new MutationObserver(()=>{
        if(!root.classList.contains('winter')){view?.close();dispose();}
      });
      observer.observe(root,{attributes:true,attributeFilter:['class']});
      stop=()=>observer.disconnect();
    }
    function cool(){
      if(lite&&!view){retired=true;dispose();}
    }
    return {button,warm,frame,cool,destroy};
  }
  if(!window.HTMLDialogElement||!window.ResizeObserver)return;
  if(document.querySelector('.panorama'))session=stage(true);
  window.ebMiniature={air:session,train:()=>stage(false)};
})();
