// В память учебника попадают только индексы, координаты на плане и этап.
// Правильный вариант в исходных данных имеет индекс 0, показанные позиции перемешаны.
const inRange=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit;
const unique=a=>new Set(a).size===a.length;
const dense=a=>Array.isArray(a)&&Object.keys(a).length===a.length;
const validOrder=a=>dense(a)&&a.length>0&&a.length<=5&&a.every(i=>inRange(i,5))&&unique(a);
export function createRound(mix,missions,priority=[],repeat=null){
 const review=validOrder(repeat);
 const order=mix(review?[...repeat]:[0,1,2,3,4]);
 if(!review&&priority.length){
   // Ошибки в тесте поднимают в начало связанные с ними темы.
   const rank=n=>priority.indexOf(missions[n].lesson-1);
   order.sort((a,b)=>(rank(a)<0?99:rank(a))-(rank(b)<0?99:rank(b)));
 }
 return {order,answers:[[]],marks:[],phase:review?'decide':'scan',review,missed:[],checked:false};
}
export function readRound(row){
 if(!row||!validOrder(row.order)||typeof row.review!=='boolean'||typeof row.checked!=='boolean')return null;
 const {order,answers,marks,phase,review,missed,checked}=row;
 if(!['scan','brief','decide','summary'].includes(phase)||(!review&&order.length!==5))return null;
 if(!dense(marks)||marks.length>3||marks.some(m=>!m||!inRange(m.i,7)||!inRange(m.x,961)||!inRange(m.y,601)))return null;
 if(!unique(marks.map(m=>m.i).filter(i=>i<6)))return null;
 if(!dense(missed)||!unique(missed)||missed.some(i=>!inRange(i,3)))return null;
 if(!dense(answers)||!answers.length||answers.length>order.length)return null;
 for(let j=0;j<answers.length;j++){
   const a=answers[j];
   if(!dense(a)||a.length>3||!unique(a)||a.some(i=>!inRange(i,3)))return null;
   if((a.includes(0)||j<answers.length-1||phase==='summary')&&a.at(-1)!==0)return null;
 }
 if(phase==='summary'&&answers.length!==order.length)return null;
 if((phase==='scan'||phase==='brief')&&(review||answers.length!==1||answers[0].length))return null;
 if(!review&&phase!=='scan'&&(!checked||marks.length!==3||marks.some(m=>m.i>2)))return null;
 if(!checked&&missed.length)return null;
 if(review&&(marks.length||missed.length||checked))return null;
 return {order:order.slice(),answers:answers.map(a=>a.slice()),marks:marks.map(({i,x,y})=>({i,x,y})),phase,review,missed:missed.slice(),checked};
}
export function findSpot(spots,x,y,tolerance){
 let best=Infinity,index=6;
 spots.forEach(({zones},i)=>{
   for(const [x1,y1,x2,y2] of zones){
     const d=Math.hypot(Math.max(0,x1-x,x-x2),Math.max(0,y1-y,y-y2));
     if(d<=tolerance&&d<best){best=d;index=i;}
   }
 });
 return index;
}
export function checkMarks(state){
 if(state.phase!=='scan'||!state.marks.length)return;
 const correct=state.marks.filter(m=>m.i<3);
 if(!state.checked)state.missed=[0,1,2].filter(i=>!correct.some(m=>m.i===i));
 state.checked=true;
 state.marks=correct;
 if(correct.length===3)state.phase='brief';
}
export function choose(state,i){
 const answers=state.answers.at(-1);
 if(state.phase!=='decide'||!inRange(i,3)||answers.includes(0)||answers.includes(i))return false;
 answers.push(i);return true;
}
export function advance(state){
 if(state.phase==='brief')state.phase='decide';
 else if(state.phase==='decide'&&state.answers.at(-1).at(-1)===0){
   if(state.answers.length===state.order.length)state.phase='summary';
   else state.answers.push([]);
 }
}
export function coaching(state,missions){
 const individual=state.order.filter((id,pos)=>state.answers[pos]?.length&&state.answers[pos][0]!==0);
 const review=state.order.filter(i=>state.missed.includes(missions[i].focus-1));
 const redo=[...new Set([...individual,...review])];
 return {redo,individual,lessons:[...new Set(redo.map(i=>missions[i].lesson))]};
}
