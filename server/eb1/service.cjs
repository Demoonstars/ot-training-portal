'use strict';
// Выполняется только в Яндекс Облаке. В браузер не передаются ключи и таблица ответов.
const {randomUUID,createHash,createHmac,timingSafeEqual}=require('node:crypto');
const origin='https://demoonstars.github.io';
const version='EB1-20-v1';
const digest=s=>createHash('sha256').update(s).digest('hex');
const outHeaders={
  'Access-Control-Allow-Origin':origin,'Vary':'Origin',
  'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Access-Control-Allow-Headers':'Content-Type',
  'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private',
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'
};
function response(statusCode,data){
  return {statusCode,headers:outHeaders,isBase64Encoded:false,body:data?JSON.stringify(data):''};
}
function variant(bank,id,sign){
  // Случайный идентификатор попытки и серверный ключ определяют одну перестановку.
  // В токене нет ключа ответа. Повторный расчёт получится тем же при приёме бланка.
  function shuffle(items,label){
    return items.map((item,k)=>({item,rank:sign(['draw',id,label,k].join(':'))}))
      .sort((a,b)=>a.rank<b.rank?-1:a.rank>b.rank?1:0).map(e=>e.item);
  }
  const topics=shuffle([0,1,2,3,4,5,6,7],'topics');
  const questions=topics.flatMap((t,i)=>shuffle(bank.filter(q=>q.topic===t),'topic'+t).slice(0,i<4?3:2));
  if(questions.length!==20)throw Error('Bank');
  return shuffle(questions,'questions').map(q=>[q.id,...shuffle([0,1,2],'choices'+q.id)]);
}
function csv(rows){
  const cell=v=>'"'+String(v).replace(/^[\s\uFEFF]*[=+@-]/u,s=>"'"+s).replaceAll('"','""')+'"';
  return '\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n')+'\r\n';
}
function field(s,max,pattern){
  return typeof s==='string'&&s.length<=max&&s.trim().length>1&&pattern.test(s.trim())?s.trim().replace(/ +/g,' '):null;
}
function service(config,bank,request=fetch,now=Date.now){
  const sign=value=>createHmac('sha256',config.sign).update(value).digest('hex');
  const recent=new Map();
  const consent='Даю согласие на обработку моих ФИО, должности, организации, номера приглашения, времени согласия и попытки, вопросов, выбранных ответов и результата в целях учёта именной тренировки по электробезопасности I группы и разбора ошибок. Разрешаю сбор, запись, систематизацию, хранение, уточнение, использование, извлечение, блокирование и уничтожение этих данных с применением средств автоматизации. Согласен с обработкой по поручению оператора в Яндекс Облаке на территории России. Согласие действует до завершения учёта тренировки и разбора ошибок либо до отзыва. Могу отозвать его письменным обращением оператору по указанному адресу. Публикацию моих результатов это согласие не разрешает.';
  const terms={operator:config.operator,contact:config.contact,consent,version};
  const policy=digest(JSON.stringify(terms));
  return async function handler(event,context){
    let checkpoint='request',diagnose=false;
    try{
      const headers=Object.fromEntries(Object.entries(event?.headers||{}).map(([k,v])=>[k.toLowerCase(),v]));
      if(headers.origin!==origin)return response(403);
      if(event.httpMethod==='OPTIONS')return response(204);
      if(event.httpMethod!=='POST'||!/^application\/json(?:;|$)/i.test(headers['content-type']))return response(415);
      if(typeof event.body!=='string'||event.body.length>12288)return response(400);
      let data;
      try{data=JSON.parse(event.isBase64Encoded?Buffer.from(event.body,'base64').toString('utf8'):event.body);}catch{return response(400);}
      if(typeof data?.code!=='string'||!/^[a-f0-9]{32}$/.test(data.code))return response(403);
      const invite=digest(data.code),index=config.codes.indexOf(invite);
      if(index<0||now()>config.expires)return response(403);
      diagnose=index===0&&data.diagnostics===true;
      const ticket='I-'+config.batch+'-'+String(index+1).padStart(3,'0');
      if(data.action==='policy')return response(200,{...terms,policy,ticket});
      if(data.accept!==true||data.policy!==policy)return response(400);
      if(data.action==='begin'){
        const session={id:randomUUID(),started:now(),invite,policy};
        const payload=Buffer.from(JSON.stringify(session)).toString('base64url');
        return response(200,{token:payload+'.'+sign(payload),questions:variant(bank,session.id,sign).map(([id,...positions])=>({
          text:bank[id].ask,options:positions.map(j=>bank[id].options[j])
        }))});
      }
      if(data.action!=='finish'||typeof data.token!=='string'||!/^[-_a-zA-Z0-9]{150,800}\.[0-9a-f]{64}$/.test(data.token))return response(400);
      const [payload,mac]=data.token.split('.');
      if(!timingSafeEqual(Buffer.from(mac),Buffer.from(sign(payload))))return response(403);
      const run=JSON.parse(Buffer.from(payload,'base64url').toString('utf8')),finished=now();
      if(run.invite!==invite||run.policy!==policy||run.started>finished||finished-run.started>4*3600000)return response(410);
      const name=field(data.name,120,/^\p{L}[\p{L}\p{M} '.’-]+$/u);
      const job=field(data.job,100,/^[\p{L}\p{N}][\p{L}\p{N}\p{M} №,.()«»'"’/&—–-]+$/u);
      const company=field(data.company,150,/^[\p{L}\p{N}«"][\p{L}\p{N}\p{M} №,.()«»'"’/&—–-]+$/u);
      const {answers}=data;
      if(!name||!job||!company||!Array.isArray(answers)||answers.length!==20||
        answers.some(n=>!Number.isInteger(n)||n<0||n>2))return response(422);
      const rows=variant(bank,run.id,sign).map(([id,...positions],i)=>{
        const q=bank[id],v=positions[answers[i]];
        return {id,v,lesson:q.topic+1,topic:q.title,text:q.ask,selected:q.options[v],correct:q.options[0],rule:q.why};
      });
      const score=rows.filter(q=>!q.v).length,passed=score>=17;
      // Повторная отправка того же заполненного бланка адресована тому же объекту.
      // Другое содержимое не может затереть его.
      const ref=run.id+'-'+sign(JSON.stringify([run.id,name,job,company,answers])).slice(0,20);
      const result={recorded:true,ref,score,passed,missed:rows.filter(r=>r.v).map(({lesson,text,correct,selected,rule})=>({lesson,text,correct,selected,rule}))};
      if(recent.has(ref))return response(200,result);
      checkpoint='iam';
      const token=context?.token?.access_token||context?.token?.accessToken;
      if(!token)return response(503,diagnose?{checkpoint}:null);
      checkpoint='compose';
      const from=new Date(run.started).toISOString(),to=new Date(finished).toISOString();
      const file=csv([
        ['Код записи','Приглашение','Группа','ФИО','Должность','Организация','Согласие и старт UTC','Завершение UTC','Верных','Всего','Ошибок','Допуск ошибок','Результат тренировки','Версия'],
        [ref,ticket,'I',name,job,company,from,to,score,20,20-score,3,passed?'Зачёт':'Не зачтено',version],
        [],['№','№ задания','Тема','Вопрос','Ответ участника','Верный ответ','Оценка'],
        ...rows.map((r,i)=>[i+1,r.id+1,r.topic,r.text,r.selected,r.correct,r.v?'Ошибка':'Верно']),
        [],['Оператор',config.operator],['Согласие принято',terms.consent],['Версия условий',policy],
        ['Учебный результат не присваивает группу и не заменяет журнал инструктажей.']
      ]);
      const url='https://storage.yandexcloud.net/'+config.bucket+'/eb1/'+from.slice(0,10)+'/'+ticket+'-'+ref+'.csv';
      checkpoint='upload';
      const saved=await request(url,{method:'PUT',headers:{Authorization:'Bearer '+token,
        Date:new Date(finished).toUTCString(),'Content-Type':'text/csv; charset=utf-8',
        'Content-Disposition':'attachment','Cache-Control':'private, no-store'},
        body:Buffer.from(file),redirect:'error',signal:AbortSignal.timeout(8500)});
      if(saved.status!==200){
        if(!diagnose)return response(503);
        const reason=/<Code>([A-Za-z0-9]{1,48})<\/Code>/.exec(await saved.text())?.[1];
        return response(503,{checkpoint,http:saved.status,reason});
      }
      if(recent.size>=256)recent.clear();
      recent.set(ref,true);
      return response(200,result);
    }catch(e){
      const reason=['ETIMEDOUT','ENETUNREACH','EAI_AGAIN','ECONNRESET','ENOTFOUND','ECONNREFUSED'].includes(e.cause?.code)?e.cause.code:undefined;
      return response(503,diagnose?{checkpoint,reason}:null);
    }
  };
}
module.exports={service};
