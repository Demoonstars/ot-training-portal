import {T,kit,batch,studio,release} from './volume-kit.js?v=3';
import {base} from './volume-base.js?v=4';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),PI=Math.PI;
export function create({id,canvas,gl,lite,build,select,moving,fail,lessonView,incident,onCycle=()=>{},onMonitor=()=>{}}){
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:!lite});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 renderer.shadowMap.enabled=!lite;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,110);
 if(!lite){scene.environment=studio();scene.environmentIntensity=1.08;}
 const ambient=new T.HemisphereLight(0xe0ebff,0x79695f,lite?1.98:1.02);
 const sun=new T.DirectionalLight(0xffedcf,2.85),rim=new T.DirectionalLight(0xc0e6ff,2.10);
 sun.position.set(-5.4,8.35,4.9);rim.position.set(4,4,-6);
 const sh=sun.shadow;
 Object.assign(sh.camera,{left:-7,right:7,bottom:-7,top:7,near:.6,far:23});
 sh.camera.updateProjectionMatrix();sh.mapSize.setScalar(Math.min(2048,renderer.capabilities.maxTextureSize));
 sh.normalBias=.018;sh.bias=-.00015;sun.castShadow=!lite;
 scene.add(ambient,sun,rim);
 // Ручной фонарь следует за указателем в экранной плоскости. Не требует пересчёта теней.
 const beam=new T.SpotLight(0xfff2d8,0,0,.147,.91,0),aim=new T.Vector2(),cursor=new T.Vector2();
 let lit=false;
 scene.add(beam,beam.target);
 const controls=new AbortController(),listen=(o,t,fn,opts)=>o.addEventListener(t,fn,{...opts,signal:controls.signal});
 const goal={x:0,y:1,z:0,a:0,e:.6,d:16},pose={...goal};
 const pointers=new Map(),ray=new T.Raycaster();
 let exhibit,changed=false,reconstruction,replayAt=-1,replayFactory=incident?.replay;
 // Отдельный сценарий строим при первом запуске. При перемотке меняется только поза.
 let shiftSpeed=1,shiftFactory,shift,showingShift=false,program,shiftCamera='story',firstPerson=false,viewer='eyes';
 function loadShift(){
   if(!shift){
     const layer=pack.group(pack.root);
     layer.userData.dynamic=true;
     try{
       shift=shiftFactory({...pack,root:layer},preset.shiftSetup);
       batch(layer);
       shift.campus.visible=false;
       // Заранее готовим материалы всех ракурсов. Иначе при первом появлении
       // машины драйвер на долю секунды задерживает кадр у неровности.
       const maps=new Set();
       layer.traverse(o=>{
         if(o.material?.map)maps.add(o.material.map);
       });
       preset.monitor?.prepare?.(renderer,scene,camera);
       renderer.compile(scene,camera);
       for(const map of maps)if(map.image)renderer.initTexture(map);
       layer.visible=false;
     }catch(error){layer.visible=false;shift=null;throw error;}
   }
   preset.cycle=shift;showingShift=true;
   shift.toggle(true);
 }
 function hideShift(){
   if(!showingShift)return;
   shift.toggle(false);showingShift=false;preset.cycle=program;
 }
 let pack,preset,turning=false,tickId=0,time=0,previous=0,next=0,dead=false;
 let macroIndex=0,point=-1,w=0,h=0,quality=lite?1.52:1.65,expensive=0,fps=lite?24:id==='entry'?60:40,interactive=false;
 let activeMotion=!lite,first=true,settling=false;
 // Механика запускается только по команде. Осмотр, пауза и повтор используют один рендерер.
 let closeup=false,portrait=false,clock=-1,playing=false,needsSample=false,track=false,returnTo=-1;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 // От первого лица меняем угол объектива, не перемещая камеру за лицо или за стекло.
 let eyeZoom=1,sideLook=0,verticalLook=0;
 const inSeat=()=>showingShift&&track&&firstPerson;
 function resetEyes(){eyeZoom=1;sideLook=verticalLook=0;}
 function inspect(dx=0,dy=0,scale=1){
   eyeZoom=clamp(eyeZoom/scale,1,3.2);
   sideLook=clamp(sideLook-dx*2.7/(Math.max(400,w)*eyeZoom),-1.08,1.08);
   verticalLook=clamp(verticalLook+dy*1.65/(Math.max(360,h)*eyeZoom),-.63,.63);
   watch(true);later();
 }
 const syncCycle=()=>onCycle(clock,playing,track,closeup,portrait);
 function sample(){
   if(!needsSample||!preset.cycle)return;
   preset.cycle.sample(clock);needsSample=false;
   if(showingShift&&activeMotion)for(const fn of pack.callbacks)fn(clock,0);
   if(!lite)renderer.shadowMap.needsUpdate=true;
 }
 // Для внутренних ракурсов меняем угол объектива, не вынося камеру за стену.
 function lens(fov=36){
   if(camera.fov===fov)return;
   camera.fov=fov;camera.updateProjectionMatrix();
 }
 function watch(snap=false){
   const c=preset.cycle;
   const q=showingShift?c.camera(clock,/^cam[1-4]$/.test(shiftCamera)?'monitor':shiftCamera,reduce.matches,camera.aspect):portrait&&c.driverPortrait?c.driverPortrait(clock,reduce.matches)
     :closeup&&c.driverView?c.driverView(clock,reduce.matches):c.viewAt&&!reduce.matches?c.viewAt(clock):c.view;
   firstPerson=!!q.eyes;viewer=q.viewer||'eyes';
   if(!firstPerson)resetEyes();
   lens(firstPerson&&eyeZoom!==1?360/PI*Math.atan(Math.tan(q.fov*PI/360)/eyeZoom):q.fov);
   const [x,y,z]=q.target;
   // При перемотке не накапливаем округление азимута от предыдущего кадра.
   const a=showingShift||snap||closeup||portrait?q.azimuth
     :pose.a+Math.atan2(Math.sin(q.azimuth-pose.a),Math.cos(q.azimuth-pose.a));
   // В портретной ориентации оставляем место по краям для пальцев и обода каски.
   const framing=showingShift?q.width:portrait?.75:closeup?(id==='office'?.87:id==='locker'?1.35:1.05)
      :id==='office'?1.24:id==='workshop'?1.17:1.37;
   Object.assign(goal,{a,e:q.elevation,x,y,z,d:q.distance*Math.max(1,framing/camera.aspect)});
   if(snap||showingShift||!activeMotion||closeup||portrait)Object.assign(pose,goal);
 }
 function follow(snap=false){
   resetEyes();stop();point=5;track=true;interactive=false;watch(snap);commit();syncCycle();
 }
 function play(){
   if(!preset.cycle)return;
   if(clock<0){
     returnTo=point>=-1?point:(lessonView?4:-1);
     clock=0;select(5);follow();
   }else if(clock>=preset.cycle.duration){
     clock=0;follow();
   }
   playing=needsSample=true;previous=next=0;syncCycle();later();
 }
 function pause(){
   playing=false;previous=next=0;syncCycle();if(preset.monitor)later();
 }
 function seek(t){
   if(clock<0||!Number.isFinite(t))return;
   playing=false;clock=clamp(t,0,preset.cycle.duration);
   if(track)watch(true);
   needsSample=true;previous=next=0;syncCycle();later();
 }
 function endCycle(){
   if(clock<0)return;
   playing=track=closeup=portrait=false;clock=-1;needsSample=true;previous=next=0;hideShift();syncCycle();
 }
 const xyz=new T.Vector3(),v=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
 function viewpoint(){
   // Камера от первого лица строится после sample(). Так поза, изображение
   // на дисплее и направление взгляда относятся к одному моменту смены.
   const mirror=viewer==='rear'||viewer==='left'||viewer==='right';
   const eyes=inSeat()&&shift.from(viewer,clock,reduce.matches,sideLook,verticalLook);
   const near=eyes ? .119 : .05;
   if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix();}
   if(eyes){
     const {eye,yaw,pitch}=eyes;
     const e=clamp(pitch+(mirror?0:verticalLook),-1.34,1.34),a=yaw+PI+(mirror?0:sideLook),d=.93,length=d*Math.cos(e);
     Object.assign(pose,{x:eye.x-length*Math.sin(a),y:eye.y-d*Math.sin(e),
       z:eye.z-length*Math.cos(a),a,e,d});
     Object.assign(goal,pose);
   }
   const p=pose,length=p.d*Math.cos(p.e);
   camera.position.set(p.x+length*Math.sin(p.a),p.y+p.d*Math.sin(p.e),p.z+length*Math.cos(p.a));
   camera.lookAt(xyz.set(p.x,p.y,p.z));camera.updateMatrixWorld();
   if(exhibit&&replayAt<0){
     // Экранная привязка следует за камерой, в том числе при повороте телефона.
     exhibit.targets.forEach((point,i)=>{
       v.set(...point).project(camera);
       incident.project(i,(v.x+1)/2,(1-v.y)/2,v.z,w,h);
     });
   }
   if(lit){
     beam.position.copy(camera.position);
     beam.target.position.set(aim.x,aim.y,.5).unproject(camera);
     beam.target.updateMatrixWorld();
     beam.angle=camera.aspect<.94?.111:.162;
   }
 }
 function paint(){
   viewpoint();
   if(preset.monitor&&!incident){
     preset.monitor.paint(renderer,scene,camera,clock,playing,showingShift,shiftCamera,fps,showingShift?shiftSpeed:1,time);
   }
   if(showingShift)shift.mirrors.update(renderer,scene,camera,clock,playing,shiftSpeed,viewer,shift.campus);
   // Расширенная площадка нужна только при взгляде с уровня земли.
   // Общий план и видеонаблюдение показывают исходный настольный макет.
   if(inSeat()){
     shift.campus.visible=true;
     try{renderer.render(scene,camera);}finally{shift.campus.visible=false;}
   }else renderer.render(scene,camera);
 }
 function draw(){
   sample();if(!showingShift||!activeMotion)for(const fn of pack.callbacks)fn(time,0);
   paint();
 }
 function later(){
   if(!tickId&&!dead&&!document.hidden&&pack)tickId=requestAnimationFrame(frame);
 }
 function stop(){turning=false;moving(false);}
 function gesture(){
   stop();interactive=true;point=-2;
   if(track){track=false;syncCycle();}
   later();
 }
 function commit(){
   goal.x=clamp(goal.x,-5.24,5.24);goal.y=clamp(goal.y,-.15,5.3);goal.z=clamp(goal.z,showingShift?-9.62:-3.47,3.47);
   goal.e=clamp(goal.e,-.035,1.52);goal.d=clamp(goal.d,portrait?.255:closeup?.28:.52,65);
   if(!activeMotion){Object.assign(pose,goal);}
   settling=true;later();
 }
 function frame(now){
   tickId=0;
   if(dead||document.hidden||!pack)return;
   if(now+.8<next&&!interactive){later();return;}
   const start=performance.now(),delta=previous?(now-previous)/1000:0,dt=Math.min(.07,delta||.016);
   previous=now;
   if(playing){
     clock=Math.min(preset.cycle.duration,clock+Math.min(.125,delta)*(showingShift?shiftSpeed:1));
     if(clock>=preset.cycle.duration)playing=false;
     needsSample=true;
     if(track)watch();
     syncCycle();
   }
   const animating=activeMotion&&(!incident||turning)&&(fps>=20||turning)&&(clock<0||playing||turning);
   const maxRate=playing?Math.min(lite?20:id==='entry'?60:30,fps):interactive||settling?Math.max(fps,24):Math.min(id==='entry'&&!lite?30:24,fps);
   next=now+1000/maxRate-clamp(now-next,0,800/maxRate);
   if(turning){goal.a+=.225*dt;pose.a+=.225*dt;}
   const blend=activeMotion?1-Math.exp(-dt*(interactive?27:10)):1;
   settling=false;
   for(const key in goal){
     const gap=goal[key]-pose[key];pose[key]+=gap*blend;
     if(Math.abs(gap)>.00028)settling=true;else pose[key]=goal[key];
   }
   if(lit){
     aim.lerp(cursor,blend);
     if(aim.distanceToSquared(cursor)>.000002)settling=true;
   }
   if(!pointers.size)interactive=false;
   if(animating)time+=dt;
   try{
     sample();if(animating&&!showingShift)for(const fn of pack.callbacks)fn(time,dt);
     paint();
   }catch{fail();return;}
   if((activeMotion||playing)&&delta>0&&delta<.35){
     expensive=clamp(expensive+(performance.now()-start>(id==='entry'&&fps===60?16:23)||delta>(id==='entry'&&fps===60&&playing?.035:.088)?2:-.38),0,26);
     if(expensive>18){
       expensive=0;
       if(fps===60){quality=Math.min(quality,1.15);fps=30;}
       else if(fps>=36||fps===30){quality=Math.min(quality,1);fps=24;}
       else if(fps>18){quality=.78;fps=16;}
       resize(true);
     }
   }
   if(playing||animating||settling||turning)later();else {previous=next=0;}
 }
 // Вычисляем запас под ближний угол основания при наклоне и под панель управления.
 function overview(q,spin){
   const [cx,cy,cz]=q.center,aspect=camera.aspect,s=Math.sin(q.elevation),c=Math.cos(q.elevation);
   let dist=Math.max(14.55,20.6/aspect);
   for(let i=0;i<(spin?24:1);i++){
     const a=q.azimuth+i*PI/12;
     for(const x of [-5.3-cx,5.3-cx])for(const z of [-3.52-cz,3.52-cz]){
       const f=x*Math.sin(a)+z*Math.cos(a),r=x*Math.cos(a)-z*Math.sin(a);
       const y=-.565-cy;
       dist=Math.max(dist,f*c+y*s+Math.max(Math.abs(r)/(.908*aspect),Math.abs(y*c-f*s)/.837)/.3249);
     }
   }
   return dist;
 }
 function focus(n,snap=false){
   stop();point=n;interactive=false;
   if(clock>=0&&n===-1){
     track=closeup=portrait=false;syncCycle();
   }else{endCycle();select(n);}
   lens();
   if(n===-1&&showingShift){
     const q=shift.camera(clock,'wide',true,camera.aspect);
     Object.assign(goal,{a:q.azimuth,e:q.elevation,x:q.target[0],y:q.target[1],z:q.target[2],d:q.distance*Math.max(1,q.width/camera.aspect)});
     Object.assign(pose,goal);commit();return;
   }
   const q=n===4?lessonView:n===3?preset.detail:n<0?preset:preset.points[n];
   const p=q.target||q.center;
   if(q.indoor){
     lens(q.indoor==='display'?2*Math.atan(Math.max(.346,.46/camera.aspect))*180/Math.PI:camera.aspect<.9?68:74);
     snap=true;
   }
   const distance=n<0?overview(q,false):q.indoor?q.distance:q.distance*Math.max(1,(incident?1.12:1.37)/camera.aspect);
   const a=pose.a+Math.atan2(Math.sin(q.azimuth-pose.a),Math.cos(q.azimuth-pose.a));
   Object.assign(goal,{a,e:q.elevation,x:p[0],y:p[1],z:p[2],d:distance});
   if(snap)Object.assign(pose,goal);
   commit();
 }
 function resize(force=false){
   if(dead)return;
   const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H||(!force&&W===w&&H===h))return;
   w=W;h=H;camera.aspect=w/h;camera.updateProjectionMatrix();
   // В статическом режиме экономим на MSAA, но даём сетке ограждения и тонким деталям
   // запас разрешения. Больше 0,52 мегапикселя облегчённый буфер не занимает.
   const ratio=Math.min(lite?quality:(devicePixelRatio||1),quality,Math.sqrt((lite?520000:2150000)/(w*h)));
   renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
   if(preset&&!force&&point!==-2){
     if(track)watch(true);else focus(point,true);
   }
   later();
 }
 function season(winter){
   stop();
   if(pack){release(pack.root);scene.remove(pack.root);pack=null;}
   pack=kit(scene,id,winter,lite);
   pack.invalidate=later;
   if(id==='entry')pack.backdrop=!incident;
   base(pack);
   const start=pack.root.children.length;
   preset=build(pack);
   if(preset.album)preset.detail=preset.album[macroIndex];
   if(incident){
     const parts=replayFactory?pack.root.children.slice(start):null;
     exhibit=incident.build(pack,id,preset);
     reconstruction=replayFactory?.(pack,preset,exhibit,parts);
     reconstruction?.hide();
     replayAt=-1;
     preset={...preset,...exhibit.overview,points:exhibit.views,cycle:null};
     exhibit.resolve(changed);
   }
   batch(pack.root);needsSample=true;
   program=preset.cycle;shift=null;
   if(showingShift){loadShift();if(track)watch(true);}
   if(id==='entry'){
     sun.intensity=winter?2.16:2.81;rim.intensity=winter?1.69:1.92;
     sun.position.set(-5.3,winter?6.7:8.1,4.7);
     ambient.intensity=(lite?1.89:.96)*(winter?.87:1);
     if(!lite)scene.environmentIntensity=winter?.95:1.02;
   }
   sun.color.set(winter?0xffdda9:0xfff1de);rim.color.set(winter?0x9acfff:0xd9edff);
   scene.environmentRotation.y=winter?.27:-.39;
   renderer.shadowMap.needsUpdate=true;
   resize(true);
   if(first){first=false;focus(lessonView?4:-1,true);}
   draw();previous=next=0;later();
 }
 // Единая временная шкала для свободного осмотра, перемотки и видеоверсии.
 // Состояние восстанавливается из времени, без интеграции пропущенных кадров.
 function reconstruct(t){
   if(!reconstruction||dead||!Number.isFinite(t))return false;
   cancelAnimationFrame(tickId);tickId=previous=next=0;
   settling=interactive=turning=false;
   if(t<0){
     replayAt=-1;reconstruction.hide();exhibit.resolve(changed);
     renderer.shadowMap.needsUpdate=true;focus(-1,true);return true;
   }
   if(replayAt<0)exhibit.resolve(false);
   replayAt=clamp(t,0,16);point=-2;
   for(const fn of pack.callbacks)fn(replayAt,0);
   reconstruction.sample(replayAt);
   const q=reconstruction.view(replayAt),[x,y,z]=q.target;
   Object.assign(goal,{x,y,z,a:q.azimuth,e:q.elevation,d:q.distance*Math.max(1,1.35/camera.aspect)});
   Object.assign(pose,goal);
   if(!lite)renderer.shadowMap.needsUpdate=true;
   paint();
   return true;
 }
 function motion(on){
   activeMotion=on;
   if(!on){stop();Object.assign(pose,goal);}
   previous=next=0;later();
 }
 function scale(s){if(inSeat())return inspect(0,0,s);gesture();goal.d*=s;commit();}
 function pan(dx,dy){
   const f=goal.d*.65/h;
   right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);
   v.copy(right).multiplyScalar(-dx*f).addScaledVector(up,dy*f);
   goal.x+=v.x;goal.y+=v.y;goal.z+=v.z;
 }
 function zoomAt(x,y){
   if(inSeat())return eyeZoom>1.1?follow(true):inspect(0,0,.5);
   const r=canvas.getBoundingClientRect();
   ray.setFromCamera({x:(x-r.left)*2/r.width-1,y:1-(y-r.top)*2/r.height},camera);
   const result=ray.intersectObject(pack.root,true).find(hit=>{if(!hit.object.isMesh||hit.object.material.depthWrite===false)return false;for(let p=hit.object;p;p=p.parent)if(!p.visible)return false;return true;});
   if(!result)return;
   gesture();interactive=false;
   goal.x=result.point.x;goal.y=result.point.y;goal.z=result.point.z;goal.d=Math.min(4.5,result.distance*.59);commit();
 }
 let touchAt=0,lastX=0,lastY=0;
 listen(canvas,'pointerdown',e=>{
   if(pointers.size>=2)return;
   canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0,pan:e.button===2||e.shiftKey});
   if(pointers.size===2)for(const p of pointers.values())p.travel=90;
   stop();
 });
 listen(canvas,'pointermove',e=>{
   const p=pointers.get(e.pointerId);
   if(lit&&!p&&e.pointerType==='mouse'){
     const b=canvas.getBoundingClientRect();cursor.set((e.clientX-b.left)/b.width*2-1,1-2*(e.clientY-b.top)/b.height);
     if(!activeMotion)aim.copy(cursor);
     later();
   }
   if(!p)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y;
   p.travel+=Math.abs(dx)+Math.abs(dy);
   if(!dx&&!dy)return;
   if(inSeat()){
     if(pointers.size===2){
       const q=[...pointers.values()].find(pt=>pt!==p);
       const old=Math.hypot(p.x-q.x,p.y-q.y),d=Math.hypot(e.clientX-q.x,e.clientY-q.y);
       if(Math.min(old,d)>9)inspect(0,0,old/d);
     }else inspect(dx,dy);
     p.x=e.clientX;p.y=e.clientY;return;
   }
   gesture();
   if(pointers.size===2){
     const q=[...pointers.values()].find(pt=>pt!==p);
     const old=Math.hypot(p.x-q.x,p.y-q.y),d=Math.hypot(e.clientX-q.x,e.clientY-q.y);
     if(Math.min(old,d)>9)goal.d*=old/d;
     pan(dx*.5,dy*.5);
   }else if(p.pan||e.shiftKey)pan(dx,dy);
   else{goal.a-=dx*5/Math.max(400,w);goal.e+=dy*2.7/Math.max(h,360);}
   p.x=e.clientX;p.y=e.clientY;commit();
 });
 function monitorTap(p){
   if(!showingShift||!track||!preset.monitor||!/^(monitor|cam[1-4])$/.test(shiftCamera))return false;
   const r=canvas.getBoundingClientRect();
   ray.setFromCamera({x:(p.x-r.left)*2/r.width-1,y:1-(p.y-r.top)*2/r.height},camera);
   const hit=ray.intersectObject(preset.monitor.panel,false)[0];
   if(!hit?.uv)return false;
   onMonitor(shiftCamera==='monitor'?preset.monitor.pick(hit.uv):'monitor');
   return true;
 }
 function end(e){
   const p=pointers.get(e.pointerId);
   if(e.type==='pointerup'&&p&&p.travel<6&&!p.pan&&monitorTap(p)){touchAt=0;}
   else if(e.type==='pointerup'&&p&&p.travel<6&&e.pointerType==='touch'){
     if(performance.now()-touchAt<360&&Math.hypot(lastX-p.x,lastY-p.y)<32){zoomAt(p.x,p.y);touchAt=0;}
     else{touchAt=performance.now();lastX=p.x;lastY=p.y;}
   }
   pointers.delete(e.pointerId);
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,end);
 listen(canvas,'pointerleave',()=>{if(lit){cursor.set(0,0);if(!activeMotion)aim.copy(cursor);later();}});
 listen(canvas,'contextmenu',e=>e.preventDefault());
 listen(canvas,'dblclick',e=>{if(!(showingShift&&track&&/^(monitor|cam[1-4])$/.test(shiftCamera))&&!e.sourceCapabilities?.firesTouchEvents)zoomAt(e.clientX,e.clientY);});
 listen(canvas,'wheel',e=>{
   if(e.ctrlKey||e.metaKey)return;
   e.preventDefault();scale(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.00115,-.44,.44)));
 },{passive:false});
 listen(canvas,'keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   const k=e.key;
   if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','+','=','-','_'].includes(k))return;
   e.preventDefault();
   if(k==='Home'&&inSeat())return follow(true);
   if(k==='Home')return replayAt>=0?reconstruct(replayAt):focus(-1);
   if(k.length===1)return scale('=+'.includes(k)?.82:1.22);
   const x=(k==='ArrowRight')-(k==='ArrowLeft'),y=(k==='ArrowUp')-(k==='ArrowDown');
   if(inSeat())return inspect(-x*58,y*48);
   gesture();
   if(e.shiftKey)pan(-x*55,y*55);else{goal.a+=x*.155;goal.e+=y*.109;}
   commit();
 });
 const resizeObserver=new ResizeObserver(()=>resize());resizeObserver.observe(canvas);
 listen(document,'visibilitychange',()=>{
   cancelAnimationFrame(tickId);tickId=previous=next=0;pointers.clear();later();
 });
 return {season,focus,scale,motion,play,pause,seek,follow,reconstruct,
 prepareReplay(factory){
   if(!incident||dead||!pack)return;
   if(!reconstruction){replayFactory=factory;season(pack.winter);}
 },
 resolve(value){
   if(!exhibit||dead)return;
   changed=!!value;exhibit.resolve(changed);
   renderer.shadowMap.needsUpdate=true;later();
 },
 cycleInfo:()=>preset.cycle,
 startShift(factory,start=true){
   if(dead||clock>=0||!preset.shiftSetup)return;
   shiftFactory=factory;shiftCamera='story';shiftSpeed=1;
   loadShift();play();
   if(!start)seek(0);
 },
 speed(value){
   if(showingShift&&[1,.5,.25].includes(value))shiftSpeed=value;
 },
 chooseView(name){
   if(!showingShift)return;
   shiftCamera=name;follow(true);
 },
 changeCamera(face=false){
   if(clock<0||!preset.cycle.driverView||(face&&!preset.cycle.driverPortrait))return;
   portrait=face&&!portrait;
   closeup=!face&&!closeup;
   // Открытый и внутренний ракурсы разделены стойками. В них не летим сквозь металл.
   follow(true);
 },
 leaveCycle:()=>{endCycle();focus(returnTo);},
 detailName:()=>preset.detail.name,
 detailRoom:()=>preset.detail.indoor,
 macroCount:()=>preset.album?.length||1,
 macroStep(step){
   if(!preset.album)return;
   macroIndex=(macroIndex+step+preset.album.length)%preset.album.length;
   preset.detail=preset.album[macroIndex];
   // Соседние детали бывают по разные стороны павильона. Переносим камеру без пролёта сквозь стены.
   focus(3,true);return macroIndex;
 },
 light(on){lit=on;aim.set(0,0);cursor.set(0,0);beam.intensity=on?5.3:0;later();},
 turn(){
   if(!activeMotion||clock>=0)return;
   if(!turning&&point===-1){goal.d=overview(preset,true);commit();}
   turning=!turning;moving(turning);point=-2;later();
 },dispose(){
   if(dead)return;dead=true;cancelAnimationFrame(tickId);controls.abort();resizeObserver.disconnect();pointers.clear();
   release(scene);scene.environment?.dispose();renderer.dispose();renderer.forceContextLoss();
 }};
}
