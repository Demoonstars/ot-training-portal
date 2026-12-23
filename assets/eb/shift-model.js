'use strict';
const shiftModel=(()=>{
  const documents={O:'№ 903н',W:'№ 796',E:'№ 811',U:'ПУЭ',S:'№ 1070',M:'№ 220н'};
  // Уточнения для III группы. Не меняем общие вопросы II и индексы в сохранённых попытках.
  const wording={
    O27:{why:'Исключение касается специальных действий подготовленного персонала с электрозащитными средствами. Группа сама по себе такого права не даёт. Очевидцу нужно оставаться вдали, предупредить людей и вызвать 112 из безопасного места.'},
    W7:{title:'У какой категории в п. 10 Правил № 796 подготовка по новой должности отсутствует среди обязательных форм, если нет совмещения и прав оперативного персонала?'},
    W10:{title:'Какая категория персонала сама по себе не входит в перечень для стажировки по п. 24 Правил № 796? Работники не совмещают должности и не наделены дополнительными оперативными правами.'},
    U1:{title:'Какая верхняя граница относительной влажности точно соответствует определению сухого помещения в п. 1.1.6 ПУЭ?',
      options:['Не более 60 %','Не более 75 %','Не более 70 %','Не более 65 %']},
    U2:{title:'Какой диапазон относительной влажности соответствует влажному помещению по п. 1.1.7 ПУЭ?',
      options:['Свыше 60 % до 75 % включительно','От 60 % до 75 % без включения 75 %','Свыше 75 % до 90 % включительно','До 60 % включительно']},
    U3:{title:'Какой порог относительной влажности определяет сырое помещение по п. 1.1.8 ПУЭ?',
      options:['Свыше 75 %','Не выше 60 %','От 75 % включительно','Свыше 65 %'],
      why:'Ровно 75 % ещё соответствует влажному помещению. Для сырого нужно превышение 75 %. При влажности, близкой к 100 %, и покрытых влагой поверхностях говорят об особо сыром помещении.'}
  };
  function mix(items){
    const list=items.slice();
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  function compile(rows,shared,base){
    const bank=rows.map(([code,number,...fields],id)=>{
      const doc=documents[code[0]],n=Number(code.slice(1));
      const info={id,topic:number-1,doc,n,code};
      if(fields.length===1){
        const q=shared[fields[0]];
        if(q.number!==n||q.source.split(' · ')[0]!==doc)throw Error('Код вопроса '+code);
        const options=[q.options[q.correct],...q.options.filter((_,i)=>i!==q.correct)];
        if(code==='E39')options[1]='В соответствии с инвентарной таблицей';
        if(code==='U97')options.forEach((s,i)=>{options[i]=s.replace(/м2/g,'м²');});
        return {...info,title:q.title,why:q.explanation,example:q.example,source:q.source,options,...wording[code]};
      }
      const [point,title,a,b,c,why]=fields;
      return {...info,title,why,options:[a,b,c],source:doc+' · '+(/^\d/.test(point)?'п. ':'')+point};
    });
    for(const [topic,lesson] of base.entries()){
      for(const [title,a,b,c,why,source] of lesson.questions){
        const id=bank.length,doc=source.includes('811')?'№ 811':source.includes('796')?'№ 796':
          source.includes('220н')?'№ 220н':source.includes('МЧС')?'МЧС':'№ 903н';
        bank.push({id,topic,title,why,options:[a,b,c],doc,code:'K'+(id-290),
          source:source.includes(doc)?source:doc+' · '+source,applied:true});
      }
    }
    if(bank.length!==341||bank.some(q=>!q.why||!q.title||!q.doc))throw Error('Состав банка');
    return bank;
  }
  function round(items,mode){
    const order=mix(items);
    return {mode,order:order.map(q=>q.id),variants:order.map(q=>mix(q.options.map((_,i)=>i))),answers:[]};
  }
  // Набор портала. В каждой попытке есть допуск, технические меры и оба урока первой помощи.
  function exam(bank,mixed=false,previous=[]){
    const selected=new Set(),recent=new Set(previous);
    function take(pool,count){
      const available=pool.filter(q=>!selected.has(q));
      const first=mix(available.filter(q=>!recent.has(q.id)));
      const spare=mix(available.filter(q=>recent.has(q.id)));
      for(const q of first.concat(spare).slice(0,count))selected.add(q);
    }
    const common=bank.filter(q=>!q.applied);
    for(const [topics,n] of [[[0,1],4],[[2],3],[[3],1],[[4],2],[[5],2],[[6],2],[[7,8,9],4],[[10,11],2],
      [[12,13,14],4],[[15,16,17],3],[[18,19],1]])take(common.filter(q=>topics.includes(q.topic)),n);
    take(common,(mixed?40:50)-selected.size);
    if(mixed)for(let topic=0;topic<5;topic++)take(bank.filter(q=>q.applied&&q.topic===topic),2);
    return round([...selected],mixed?'mixed':'core');
  }
  return {compile,exam,round,mix};
})();
