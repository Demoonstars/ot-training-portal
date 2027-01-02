// Наблюдение из кресла. Для перемотки на любой кадр нужны только время,
// положения людей и матрица дисплея. Углы указаны в радианах, расстояния в метрах.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function ease(t,a,b){
 const s=clamp((t-a)/(b-a),0,1);
 return s*s*s*(10+s*(6*s-15));
}
// Время перевода взгляда, длительность движения глаз и длительность доворота головы.
// Горизонтальные смещения внутри окна нужны, чтобы сопровождать движущийся объект.
const marks=[
 [0,0,0,'gate'],
 [1.01,.158,.57,'walker'],
 [3.58,.132,.52,'gate'],
 [5.06,.139,.43,'walker'],
 [6.02,.148,.49,'gate'],
 [6.59,.131,.48,'road'],
 [7.13,.53,.85,'side'],
 [7.99,.48,.86,'driver'],
 [9.49,.34,.52,'button'],
 [10.47,.36,.68,'driver'],
 [15.85,.32,.6,'crossing'],
 [16.66,.47,.77,'zebra'],
 [17.63,.133,.41,'gate']
];
export function observer(T,head,chest,heads,display){
 const V=()=>new T.Vector3(),origin=V(),eye=V(),delta=V(),target=V(),local=V();
 const aim=new T.Euler(0,0,0,'YXZ'),spin=new T.Quaternion(),inverse=new T.Quaternion();
 const sight={head,eye,point:target,yaw:0,pitch:0};
 // Середина глаз собеседника вычисляется после его собственной анимации.
 // Центры окон взяты на плоскости экрана, уже с учётом наклона стойки.
 function position(key,t,out){
   if(key==='walker'&&heads.walker)return heads.walker.localToWorld(out.set(0,.068,-.084));
   if(key==='driver'&&heads.driver)return heads.driver.localToWorld(out.set(0,0,.084));
   if(key==='button')return out.set(-.783,1.278,-.602);
   if(key==='side')return out.set(.176,1.468,-.445);
   if(key==='crossing')return out.set(1.34,.235,1.41);
   const x=key==='road'?.15:key==='zebra'?-.145:-.147;
   const y=key==='road'?.132-.081*ease(t,6.53,7.88):key==='zebra'?-.074:.095-.043*ease(t,3.54,4.76);
   if(display)return display.localToWorld(out.set(x,y,0));
   return out.set(-1.778-x,1.398+y,-.434);
 }
 const first={},second={};
 function direction(p,result){
   delta.subVectors(p,origin);
   result.yaw=Math.atan2(delta.x,delta.z);
   result.pitch=Math.atan2(-delta.y,Math.hypot(delta.x,delta.z));
   result.range=delta.length();
 }
 function track(t,expression,nod,roll){
   let i=0;
   // Начинаем выборку следующей пары, когда предыдущий переход завершён.
   while(i+1<marks.length&&t>=marks[i+1][0])i++;
   const [start,saccade,delay,key]=marks[i];
   const lead=i?ease(t,start,start+saccade):1;
   const follow=i?ease(t,start+.074,start+delay):1;
   origin.set(0,.717,.07);chest.localToWorld(origin);
   position(key,t,target);direction(target,second);
   if(i&&follow<1){
     position(marks[i-1][3],t,local);direction(local,first);
   }else{
     first.yaw=second.yaw;first.pitch=second.pitch;first.range=second.range;
   }
   const turn=first.yaw+(second.yaw-first.yaw)*follow;
   const tilt=first.pitch+(second.pitch-first.pitch)*follow;
   const yaw=first.yaw+(second.yaw-first.yaw)*lead;
   const pitch=first.pitch+(second.pitch-first.pitch)*lead;
   // Часть угла оставляем глазам. Подбородок при кивке опускается,
   // а взгляд удерживает точку. Плечи уже повёрнуты отдельным суставом.
   const neck=clamp((turn-chest.rotation.y)*.803,-1.16,1.23);
   const a=chest.rotation.y+neck+.009*Math.sin(4.3*t)+.014*Math.sin(1.74*t);
   const b=.026+.727*tilt+.142*nod+.006*Math.cos(t*2.03);
   aim.set(b,a,roll);
   head.quaternion.copy(inverse.copy(chest.quaternion).invert()).multiply(spin.setFromEuler(aim));
   head.localToWorld(eye.set(0,67,72.35));
   if(lead<1){
     const reach=first.range+(second.range-first.range)*lead;
     target.set(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
       .multiplyScalar(reach).add(origin);
   }
   local.subVectors(target,eye).applyQuaternion(inverse.copy(spin).invert());
   const dx=Math.atan2(local.x,local.z),dy=Math.atan2(local.y,Math.hypot(local.x,local.z));
   expression.lookX=clamp(dx/.43,-1,1);
   expression.lookY=clamp(dy/.265,-1,1);
   expression.distance=local.length();
   // Стабилизированный ракурс сохраняет горизонт. Быстрые движения зрачков
   // не дёргают камеру, покачивание головы не передаётся в объектив целиком.
   sight.yaw=a+.69*clamp(dx,-.39,.39);
   sight.pitch=b-.64*clamp(dy,-.25,.25);
   sight.focus=key;
 }
 return {track,sight};
}
