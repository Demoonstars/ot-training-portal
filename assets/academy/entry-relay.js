// Все объективы смотрят на ту же сцену после установки поз и привода.
// Цель одна, формата 16:9. Каждый канал пишет в свой прямоугольник на GPU.
export const views=[
 ['Турникет',[-2.26,3.8,2.1],[-3.642,1.04,.26],50],
 ['Въезд',[1.87,3.69,.49],[1.31,.91,-3.48],48],
 ['Переход',[3.32,4.6,2.47],[1.29,.21,.53],43],
 ['Проходная',[4.96,4.3,1.94],[-1.821,1.24,-.51],46]
];
export function channel(name){
 return /^cam[1-4]$/.test(name)?Number(name[3])-1:-1;
}
export function tile(uv){
 return (uv.y<.5?2:0)+(uv.x>=.5?1:0);
}
// Одна очередь для четырёх видов. При паузе, скачке времени или смене
// раскладки обновляем все квадранты сразу, даже когда цикл уже остановлен.
export function scheduler(){
 let prev=-1,mode=-2,next=0,stamp=-1,wasMoving=false;
 return function schedule(t,focus,moving,rate){
   const jump=mode!==focus||t<prev||t-prev>.165||moving!==wasMoving;
   const refresh=jump||(!moving&&t!==prev);
   prev=t;mode=focus;wasMoving=moving;
   if(refresh){
     stamp=t;next=0;
     return focus<0?[0,1,2,3]:[focus];
   }
   if(!moving||t-stamp+.0005<1/rate)return null;
   stamp=Math.max(t-.5/rate,stamp+1/rate);
   if(focus>=0)return [focus];
   const i=next;next=(i+1)%4;
   return [i];
 };
}
function legend(T,lite){
 // Неподвижные надписи и цифры загружаются один раз. Время и индикатор
 // меняются по uniform, без перерисовки холста и загрузки пикселей с CPU.
 const cv=document.createElement('canvas'),s=lite?1:2;
 cv.width=512*s;cv.height=256*s;
 const c=cv.getContext('2d');c.scale(s,s);
 c.textBaseline='middle';c.font='bold 26px Arial';
 views.forEach(([title],i)=>{
   const y=i*43;
   c.fillStyle='#061d2a';c.fillRect(0,y,512,43);
   c.fillStyle='#66f4d0';c.fillText('0'+(i+1),14,y+23);
   c.fillStyle='#eff9ff';c.fillText(title,62,y+23);
 });
 c.textAlign='center';c.font='bold 23px Arial';
 for(const [i,t] of ['ЭФИР','ПАУЗА','ОСМОТР'].entries()){
   const x=i*136;
   c.fillStyle=i===0?'#84ffda':i===1?'#ffd282':'#d0e2fd';
   c.beginPath();c.arc(x+13,195,5.5,0,Math.PI*2);c.fill();
   c.fillText(t,x+79,196);
 }
 c.fillStyle='#fff';c.font='bold 26px monospace';
 for(let i=0;i<11;i++)c.fillText(i===10?':':String(i),11+i*22,235);
 const m=new T.CanvasTexture(cv);
 m.colorSpace=T.SRGBColorSpace;m.anisotropy=lite?1:4;
 return m;
}
const vertexShader=`
 varying vec2 st;
 void main(){
   st=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader=`
 uniform sampler2D frames;
 uniform sampler2D labels;
 uniform float focus, state, elapsed;
 varying vec2 st;
 vec4 ink(float x,float y){return texture2D(labels,vec2(x/512.,1.-y/256.));}
 void main(){
   vec2 top=vec2(st.x,1.-st.y);
   vec2 q=focus<0.?fract(top*2.):top;
   float n=focus<0.?floor(top.x*2.)+floor(top.y*2.)*2.:focus;
   vec2 pos=q*vec2(512.,288.);
   if(pos.x<2.||pos.x>510.||pos.y<2.||pos.y>286.){
     gl_FragColor=vec4(.001,.005,.009,1.);
   }else if(pos.y<43.){
     vec4 h=ink(pos.x,min(pos.y,41.)+43.*n);
     if(pos.x>248.&&pos.x<384.){
       vec4 v=ink(pos.x-248.+state*136.,174.+pos.y);
       h.rgb=mix(h.rgb,v.rgb,v.a);
     }else if(pos.x>393.&&pos.x<503.){
       float j=floor((pos.x-393.)/22.);
       float num=j==2.?10.:j==3.?floor(elapsed/10.):j==4.?mod(elapsed,10.):0.;
       vec4 v=ink(22.*num+clamp(mod(pos.x-393.,22.),1.8,20.2),214.+clamp(pos.y,5.,37.));
       h.rgb=mix(h.rgb,v.rgb,v.a);
     }
     gl_FragColor=vec4(h.rgb,1.);
   }else{
     vec3 rgb=texture2D(frames,st).rgb;
     #ifndef LITE_DISPLAY
       // Мягкое сглаживание контрастных краёв сетки без MSAA во втором буфере.
       vec2 p=vec2(1./1280.,1./720.);
       vec3 nearColor=(texture2D(frames,st+p.xy*vec2(.65,0.)).rgb+
                       texture2D(frames,st-p.xy*vec2(.65,0.)).rgb+
                       texture2D(frames,st+p.xy*vec2(0.,.65)).rgb+
                       texture2D(frames,st-p.xy*vec2(0.,.65)).rgb)*.25;
       rgb=mix(rgb,nearColor,.59*smoothstep(.04,.32,length(nearColor-rgb)));
     #endif
     vec2 d=q-.5;
     gl_FragColor=vec4(rgb*(1.-.34*dot(d,d)),1.);
     #include <tonemapping_fragment>
   }
   #include <colorspace_fragment>
 }`;
export function relay({T,lite},panel){
 if(!T.WebGLRenderTarget)return null; // Старая сборка библиотеки из кэша.
 const dir=new T.Vector3(),eye=new T.Vector3(),center=new T.Vector3();
 const placeholder=panel.material;
 let hub,broken=false;
 function create(){
   const w=lite?640:1280,h=w*9/16;
   const target=new T.WebGLRenderTarget(w,h,{stencilBuffer:false,generateMipmaps:false});
   target.scissorTest=true;
   const feeds=views.map(([,pos,at,fov])=>{
     const camera=new T.PerspectiveCamera(fov,16/9,.06,110);
     camera.position.set(...pos);camera.lookAt(...at);camera.updateMatrixWorld();
     return camera;
   });
   const labels=legend(T,lite),uniforms={frames:{value:target.texture},labels:{value:labels},
     focus:{value:-1},state:{value:0},elapsed:{value:0}};
   const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:lite?{LITE_DISPLAY:1}:{}});
   panel.material=material;
   // release() освобождает текущий материал панели при смене сезона или выходе.
   const dispose=()=>{
     material.removeEventListener('dispose',dispose);
     labels.dispose();target.dispose();
     if(!broken){placeholder.map.dispose();placeholder.dispose();}
   };
   material.addEventListener('dispose',dispose);
   return {feeds,target,uniforms,schedule:scheduler()};
 }
 function paint(renderer,scene,camera,t,playing,shift,name,fps,speed,idle){
   if(broken)return;
   panel.getWorldPosition(center);panel.getWorldDirection(dir);
   eye.subVectors(camera.position,center);
   const distance=eye.length();
   if(distance>5||eye.dot(dir)<distance*.1)return;
   center.project(camera);
   const pad=.38*camera.projectionMatrix.elements[5]/distance;
   if(center.z>1||center.z< -1||Math.abs(center.x)>1+pad||Math.abs(center.y)>1+pad*camera.aspect)return;
   const focus=shift?channel(name):-1,active=playing&&t>=0;
   const touring=t<0&&idle>0;
   const rate=touring?12:(focus<0?Math.min(fps,lite?20:60):Math.min(fps,lite?12:30))/speed;
   const prev=renderer.getRenderTarget(),auto=scene.matrixWorldAutoUpdate;
   try{
     if(!hub)hub=create();
     const {target,feeds,uniforms,schedule}=hub;
     const due=schedule(t<0?idle:t,focus,active||touring,rate);
     if(!due)return;
     uniforms.state.value=t<0?2:active?0:1;
     uniforms.elapsed.value=Math.max(0,Math.floor(t));
     uniforms.focus.value=focus;
     // Не показываем дисплей самому себе. Матрицы и карты теней общие
     // с основным видом. В смене четыре канала работают от часов сцены.
     panel.visible=false;
     if(auto)scene.updateMatrixWorld();
     scene.matrixWorldAutoUpdate=false;
     const width=focus<0?target.width/2:target.width,height=focus<0?target.height/2:target.height;
     for(const i of due){
       const x=focus<0?width*(i%2):0,y=focus<0&&i<2?height:0;
       target.viewport.set(x,y,width,height);target.scissor.copy(target.viewport);
       renderer.setRenderTarget(target);renderer.render(scene,feeds[i]);
     }
   }catch{
     broken=true;
     if(hub){
       panel.material.dispose();panel.material=placeholder;
     }
   }finally{
     panel.visible=true;scene.matrixWorldAutoUpdate=auto;
     if(renderer.getRenderTarget()!==prev)renderer.setRenderTarget(prev);
   }
 }
 // Внутренние камеры используют другое цветовое пространство WebGL.
 // Отправляем их варианты шейдеров на компиляцию заранее, до запуска
 // часов смены, без дополнительного кадра и второй текстуры экрана.
 function prepare(renderer,scene,camera){
   if(broken)return;
   const prev=renderer.getRenderTarget();
   try{
     if(!hub)hub=create();
     renderer.setRenderTarget(hub.target);
     renderer.compile(scene,camera);
   }catch{
     // При нехватке памяти оставляем обычную попытку запуска в paint().
   }finally{
     if(renderer.getRenderTarget()!==prev)renderer.setRenderTarget(prev);
   }
 }
 return {paint,prepare,panel,pick:uv=>'cam'+(1+tile(uv))};
}
