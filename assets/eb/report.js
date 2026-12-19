'use strict';
// В постоянное хранилище попадает только состояние попытки. Анкета живёт в памяти страницы.
const ebReport=(()=>{
  // Публичная версия не загружает этот модуль. Адрес журнала удалён.
  const url=null;
  const version='EB2-2026.12', consent='PD-2026.12.18';
  const fields=[
    ['fullName','Фамилия, имя, отчество (при наличии)',3],
    ['organization','Организация',2],
    ['position','Должность',2],
    ['department','Подразделение',1],
    ['birthDate','Дата рождения',0],
    ['hireDate','Дата трудоустройства',0]
  ];
  const id=()=> 'EB2-'+crypto.randomUUID().replaceAll('-','');
  const date=ms=>new Date(ms).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'});
  async function fingerprint(code,person){
    const value=code+JSON.stringify(fields.map(([name])=>person[name].toLowerCase()));
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function payload(r,person){
    if(r.answers.length!==50||!person||!r.agreed||!r.end)throw Error('Missing attempt data');
    // В журнале варианты нумеруются по исходной базе, независимо от порядка на экране.
    const responses=r.order.map((id,i)=>{
      const key=questions2[id].correct, a=r.answers[i];
      return [id,a===0?key:a<=key?a-1:a];
    });
    return {version, consent, group:'II', id:r.id, agreed:r.agreed,start:r.start,end:r.end,
      responses,...Object.fromEntries(fields.map(([name])=>[name,person[name]]))};
  }
  async function submit(r,person){
    if(!url)throw Error('Reporting disabled');
    if(await fingerprint(r.id,person)!==r.owner)throw Error('Participant mismatch');
    const ctrl=new AbortController();
    const timeout=setTimeout(()=>ctrl.abort(),30000);
    try {
      const response=await fetch(url,{method:'POST',credentials:'omit',cache:'no-store',
        referrerPolicy:'no-referrer',signal:ctrl.signal,headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify(payload(r,person))});
      if(!response.ok)throw Error('Network');
      const ack=await response.json();
      if(ack.status!=='success'||ack.id!==r.id||ack.score!==ebProgress.score(r))throw Error('Receipt');
    } finally {clearTimeout(timeout);}
  }
  return {fields,date,id,fingerprint,submit,payload};
})();
