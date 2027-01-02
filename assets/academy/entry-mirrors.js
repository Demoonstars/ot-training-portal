// Плоские зеркала КПП. Одна текстура делится между тремя поверхностями.
// Ось U меняет знак в системе отражённой камеры, V остаётся вертикальной.
const vertexShader=`
 varying vec2 coord;
 void main(){
   coord=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader=`
 uniform sampler2D frames;
 uniform vec4 region;
 uniform vec3 shape;
 uniform float ready;
 varying vec2 coord;
 void main(){
   vec2 r=abs(coord-.5)*shape.xy-.5*shape.xy+shape.z;
   float edge=length(max(r,vec2(0.)))+min(max(r.x,r.y),0.)-shape.z;
   if(edge>0.)discard;
   vec2 point=region.xy+vec2(1.-coord.x,coord.y)*region.zw;
   vec3 reflected=texture2D(frames,point).rgb;
   float rim=smoothstep(-.0022,0.,edge);
   float glass=.012+.016*pow(coord.y,3.);
   vec3 rgb=mix(vec3(.18,.24,.31),reflected*vec3(.91,.954,.985),ready);
   vec3 tint=rgb+vec3(.69,.85,1.)*glass;
   tint+=vec3(.25,.33,.41)*smoothstep(.46,.51,coord.y)*smoothstep(-.0026,-.0012,edge);
   gl_FragColor=vec4(mix(tint,vec3(.036,.054,.072),rim*.91),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

// Строим несимметричную пирамиду по четырём кромкам стекла. Ближняя
// плоскость совпадает с зеркалом и отсекает всё за его корпусом.
export function optics(T){
 const u=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3(),delta=new T.Vector3();
 const basis=new T.Matrix4(),center=new T.Vector3();
 return (out,glass,w,h,observer)=>{
   glass.updateWorldMatrix(true,false);
   const m=glass.matrixWorld;
   center.setFromMatrixPosition(m);
   u.setFromMatrixColumn(m,0).normalize();
   v.setFromMatrixColumn(m,1).normalize();
   n.setFromMatrixColumn(m,2).normalize();
   delta.subVectors(observer,center);
   const d=n.dot(delta);
   if(d<.016)return false;
   const x=u.dot(delta),y=-v.dot(delta);
   out.position.copy(observer).addScaledVector(n,-2*d);
   out.quaternion.setFromRotationMatrix(basis.makeBasis(u.negate(),v,n.negate()));
   out.near=d;out.far=108;
   out.projectionMatrix.makePerspective(x-w/2,x+w/2,y+h/2,y-h/2,d,out.far);
   out.projectionMatrixInverse.copy(out.projectionMatrix).invert();
   out.updateMatrixWorld(true);
   return true;
 };
}

export function reflections(k){
 const {T,lite,mesh}=k,items=[],project=optics(T);
 const center=new T.Vector3(),eye=new T.Vector3(),clip=new T.Vector3();
 const width=lite?384:896,height=lite?224:512;
 let target=null,failed=false;
 const dispose=()=>{target?.dispose();target=null;};
 function add(id,parent,w,h,z,r){
   const rear=id==='rear';
   const rect=rear?[0,height/2,width,height/2]:[id==='left'?0:width/2,0,width/2,height/2];
   const [x,y,a,b]=rect;
   const uniforms={frames:{value:null},ready:{value:0},
     region:{value:new T.Vector4((x+.5)/width,(y+.5)/height,(a-1)/width,(b-1)/height)},
     shape:{value:new T.Vector3(w,h,r)}};
   const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader});
   material.addEventListener('dispose',dispose);
   const glass=mesh(parent,new T.PlaneGeometry(w,h),material,0,0,z);
   glass.rotation.y=Math.PI;
   glass.userData.dynamic=true;glass.castShadow=glass.receiveShadow=false;
   items.push({id,glass,rect,w,h,uniforms,camera:new T.PerspectiveCamera(),stamp:-10,visible:false,due:false});
 }
 function point(id,to){
   const item=items.find(a=>a.id===id);
   if(!item)return false;
   item.glass.getWorldPosition(to);return true;
 }
 function update(renderer,scene,camera,t,playing,speed,view,campus){
   if(failed||!T.WebGLRenderTarget)return;
   eye.setFromMatrixPosition(camera.matrixWorld);
   let count=0;
   for(const a of items){
     a.glass.getWorldPosition(center);
     const distance=eye.distanceTo(center);
     clip.copy(center).project(camera);
     const size=.6*a.w*camera.projectionMatrix.elements[5]/Math.max(distance,.05);
     const seen=distance<9&&clip.z>=-1&&clip.z<=1&&Math.abs(clip.x)<1+size/camera.aspect&&
       Math.abs(clip.y)<1+size&&size>.014&&project(a.camera,a.glass,a.w,a.h,eye);
     // Лёгкий режим реже обновляет периферию. Перемотка, пауза и
     // появление в кадре всегда используют точную позу на шкале сцены.
     const hz=view===a.id||size>.2?(lite?20:30):(lite?8:15);
     const delta=t-a.stamp;
     a.due=seen&&(!a.visible||!playing||delta<0||delta+.0008>=speed/hz||view!==a.view);
     a.visible=seen;a.view=view;
     if(a.due)count++;
   }
   if(!count)return;
   const previous=renderer.getRenderTarget(),auto=scene.matrixWorldAutoUpdate;
   const outer=campus.visible;
   try{
     if(!target){
       target=new T.WebGLRenderTarget(width,height,{generateMipmaps:false,stencilBuffer:false});
       target.scissorTest=true;
       for(const a of items)a.uniforms.frames.value=target.texture;
     }
     // Ни один отражатель не читает текстуру, в которую сейчас идёт запись.
     for(const a of items)a.glass.visible=false;
     campus.visible=true;
     if(auto)scene.updateMatrixWorld();
     scene.matrixWorldAutoUpdate=false;
     // Первая видимая камера строит общую карту теней текущей позы.
     // При перемотке старый кадр не должен остаться даже в зеркале.
     for(const a of items)if(a.due){
       target.viewport.set(...a.rect);target.scissor.copy(target.viewport);
       renderer.setRenderTarget(target);renderer.render(scene,a.camera);
       a.uniforms.ready.value=1;a.stamp=t;
     }
   }catch{
     failed=true;
     for(const a of items){a.uniforms.frames.value=null;a.uniforms.ready.value=0;}
     dispose();
   }finally{
     if(renderer.getRenderTarget()!==previous)renderer.setRenderTarget(previous);
     scene.matrixWorldAutoUpdate=auto;campus.visible=outer;
     for(const a of items)a.glass.visible=true;
   }
 }
 return {add,point,update};
}
