'use strict';
// Небольшой скрипт до первой отрисовки выбирает только нужную иллюстрацию.
const ebWinter=(()=>{
  const root=document.documentElement;
  const key='ot-training:eb:2:winter';
  function winterDate(){
    const d=new Date(),md=100*(d.getMonth()+1)+d.getDate();
    return md>=1220||md<=115;
  }
  function apply(on){
    root.classList.toggle('winter',on);
    const button=document.querySelector('.season');
    if(button)button.setAttribute('aria-pressed',String(on));
  }
  function read(){
    let saved;
    try{saved=localStorage.getItem(key);}catch{}
    apply(saved==='1'||(saved!=='0'&&winterDate()));
  }
  read();
  if(navigator.connection?.saveData)root.classList.add('save-data');
  if(navigator.connection?.saveData||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4)
    root.classList.add('light-device');
  addEventListener('pageshow',read);
  addEventListener('storage',e=>{if(e.key===key||!e.key)read();});
  document.addEventListener('DOMContentLoaded',()=>{
    const button=document.querySelector('.season');
    if(!button)return;
    button.hidden=false;
    button.setAttribute('aria-pressed',String(root.classList.contains('winter')));
    button.addEventListener('click',()=>{
      const on=!root.classList.contains('winter');
      apply(on);
      try{localStorage.setItem(key,on?'1':'0');}catch{}
    });
  });
  return {winterDate};
})();
