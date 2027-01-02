// Положение оптики строится из трансформации головы уже после постановки
// ног, кистей и подвески. На сцену хватает одного переиспользуемого объектива.
function ramp(t,start,end){
 const v=Math.max(0,Math.min(1,(t-start)/(end-start)));
 return v*v*(3-2*v);
}
export function viewpoints(T,heads,guard,mirrors){
 const eye=new T.Vector3(),forward=new T.Vector3(),rotation=new T.Quaternion();
 const lens={eye,yaw:0,pitch:0};
 return function from(role,t,quiet,x=0,y=0){
   const mirror=role==='rear'||role==='left'||role==='right';
   if(!mirror&&role!=='walk'&&role!=='drive')return guard;
   const walk=role==='walk',head=walk?heads.walker:heads.driver;
   head.localToWorld(eye.set(0,walk?.068:0,walk?-.084:.084));
   if(mirror&&mirrors.point(role,forward)){
     // При осмотре смещается точка наблюдения. Зеркало остаётся на двери
     // или подвесе, а отражённые лучи перестраиваются для новой позиции.
     const angle=Math.atan2(forward.x-eye.x,forward.z-eye.z);
     eye.x+=Math.cos(angle)*x*.086;eye.z-=Math.sin(angle)*x*.086;
     eye.y+=y*.099;
     forward.sub(eye);
     lens.yaw=Math.atan2(forward.x,forward.z);
     lens.pitch=-Math.atan2(forward.y,Math.hypot(forward.x,forward.z));
     return lens;
   }
   head.getWorldQuaternion(rotation);
   // У пешехода местное направление движения -Z, у машины +Z. Держим
   // горизонт ровно, повороты вокруг ±π считаем в одной системе углов.
   forward.set(0,0,1).applyQuaternion(rotation);
   const yaw=Math.atan2(forward.x,forward.z);
   const pitch=Math.atan2(forward.y,Math.hypot(forward.x,forward.z));
   const hold=(a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d);
   if(walk){
     const read=hold(1.95,3.98,5.24,6.42),pass=hold(5.42,6.77,7.23,8.48);
     const survey=hold(9.89,11.67,12.79,14.1)-hold(13.71,14.84,15.46,17.41);
     const reader=Math.atan2(eye.x+3.813,eye.z-.22);
     const down=Math.atan2(eye.y-1.339,Math.hypot(eye.x+3.813,eye.z-.22));
     const turn=quiet?.52:1;
     lens.yaw=Math.PI+(yaw-.18*survey)*turn*(1-read)+reader*read;
     lens.pitch=(.212+pitch*(quiet?.16:.53)+.19*pass)*(1-read)+(down+.064)*read;
   }else{
     const check=hold(.43,1.04,1.58,2.2),visit=hold(8.92,9.86,12.27,13.43);
     const lift=hold(12.32,13.38,13.81,14.71);
     const booth=Math.atan2(guard.eye.x-eye.x,guard.eye.z-eye.z);
     const level=Math.atan2(eye.y-guard.eye.y,Math.hypot(guard.eye.x-eye.x,guard.eye.z-eye.z));
     const glance=quiet?0:hold(2.81,3.65,4.04,4.84);
     lens.yaw=yaw*(quiet?.35:.88)*(1-visit)+booth*visit+.422*glance;
     lens.pitch=(.275-pitch*(quiet?.13:.61)+.061*check-.194*lift)*(1-visit)+(level+.051)*visit;
   }
   return lens;
 };
}
