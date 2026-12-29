// У всех четырёх экспонатов один масштаб. Пол y=0, лицевая кромка в сторону +Z.
import * as T from './vendor/three-180.js';
export {T};
export function texture(w,h,draw){
 const image=document.createElement('canvas');image.width=w;image.height=h;
 draw(image.getContext('2d'),w,h);
 const map=new T.CanvasTexture(image);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}
export function random(seed=73471){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
function soft(c,w){
 const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);
 for(const [u,a] of [[0,1],[.21,.84],[.52,.46],[.76,.13],[1,0]])g.addColorStop(u,'rgba(255,255,255,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,w,w);
}
export function kit(scene,id,winter,lite){
 const root=new T.Group();scene.add(root);
 const callbacks=[],materials=new Map(),geos=new Map(),flares=new Map();
 const dot=texture(64,64,soft);
 const animate=cb=>callbacks.push(cb);
 function mat(color,metalness=.1,roughness=.55,options={}){
   return new T.MeshStandardMaterial({color,metalness,roughness,...options});
 }
 function material(m){
   if(m?.isMaterial||Array.isArray(m))return m;
   if(!materials.has(m))materials.set(m,mat(m));
   return materials.get(m);
 }
 function add(parent,o,x=0,y=0,z=0){o.position.set(x,y,z);parent.add(o);return o;}
 const group=(parent,...xyz)=>add(parent,new T.Group(),...xyz);
 function mesh(parent,g,m,...xyz){
   const o=add(parent,new T.Mesh(g,material(m)),...xyz);
   o.castShadow=!o.material.transparent&&!o.material.isMeshBasicMaterial;
   o.receiveShadow=!o.material.isMeshBasicMaterial;
   return o;
 }
 function cached(key,make){if(!geos.has(key))geos.set(key,make());return geos.get(key);}
 function box(parent,m,x,y,z,w,h,d,r=0){
   const g=r>0?cached([w,h,d,r].join(),()=>new T.RoundedBoxGeometry(w,h,d,lite?1:2,Math.min(w/2,h/2,d/2,r))):cached('box',()=>new T.BoxGeometry());
   const o=mesh(parent,g,m,x,y,z);if(!r)o.scale.set(w,h,d);return o;
 }
 function cyl(parent,m,x,y,z,r,h,r2=r,n=24){
   const f=r2/r;if(!Number.isFinite(f))return mesh(parent,new T.CylinderGeometry(r,r2,h,n),m,x,y,z);
   const o=mesh(parent,cached('c'+f+';'+n,()=>new T.CylinderGeometry(1,f,1,n)),m,x,y,z);o.scale.set(r,h,r);return o;
 }
 function ball(parent,m,x,y,z,rx,ry=rx,rz=rx){
   const small=Math.max(rx,ry,rz)<.12;
   const o=mesh(parent,cached('sphere'+small,()=>new T.SphereGeometry(1,small?10:lite?18:32,small?6:lite?12:20)),m,x,y,z);
   o.scale.set(rx,ry,rz);return o;
 }
 function tube(parent,m,path,r,closed=false){
   const pts=path.map(p=>p.isVector3?p:new T.Vector3(...p));
   const curve=new T.CatmullRomCurve3(pts,closed);
   return mesh(parent,new T.TubeGeometry(curve,path.length===2?1:(lite?3:6)*path.length,r,lite?6:9,closed),m);
 }
 const shade=new Map();
 function shadow(parent,x,y,z,w,d,a=.55){
   if(!shade.has(a))shade.set(a,new T.MeshBasicMaterial({map:dot,transparent:true,color:0x071120,opacity:a,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
   const o=mesh(parent,cached('plane',()=>new T.PlaneGeometry(1,1)),shade.get(a),x,y+.003,z);
   o.rotation.x=-Math.PI*.5;o.scale.set(w,d,1);o.renderOrder=-2;return o;
 }
 function label(parent,text,x,y,z,w,h,fg='#fff',bg='#122032'){
   const tw=Math.max(64,Math.min(1024,Math.round(w*(lite?226:404)))),th=Math.max(32,Math.round(tw*h/w));
   const map=texture(tw,th,(c,a,b)=>{
     c.fillStyle=bg;c.fillRect(0,0,a,b);c.textAlign='center';c.textBaseline='middle';
     c.font='bold '+Math.floor(b*.63)+'px Arial';c.fillStyle=fg;c.fillText(text,a/2,b*.54,a*.92);
   });
   return mesh(parent,new T.PlaneGeometry(w,h),mat(0xffffff,.07,.45,{map,transparent:true,alphaTest:.1}),x,y,z);
 }
 function lamp(parent,x,y,z,color,size){
   if(!flares.has(color))flares.set(color,new T.SpriteMaterial({map:dot,color,opacity:.59,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}));
   const o=add(parent,new T.Sprite(flares.get(color)),x,y,z);o.scale.setScalar(size);return o;
 }
 return {id,T,root,winter,lite,callbacks,animate,mat,mesh,group,box,cyl,ball,tube,label,shadow,lamp,dot};
}
// Неподвижные детали объединяем в системе координат ближайшего сустава.
 // Меш с собственным флагом dynamic остаётся доступен механизму (например, гибкий шланг).
export function batch(root){
 const bins=new Map(),old=new Set(),keep=new Set();
 root.updateMatrixWorld(true);
 const anchors=new Map();
 function anchor(o){
   let p=o.parent;
   while(p&&p!==root&&!p.userData.dynamic)p=p.parent;
   return p||root;
 }
 root.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh)return;
   const g=o.geometry,m=o.material;
   if(o.userData.dynamic){keep.add(g);return;}
   const owner=anchor(o);
   for(let p=o.parent;p&&p!==owner;p=p.parent)if(!p.visible){keep.add(g);return;}
   if(m.transparent||Array.isArray(m)||Object.keys(g.morphAttributes).length||!g.attributes.normal||
     o.matrixWorld.determinant()<0||!o.visible||o.renderOrder!==0||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender){
     keep.add(g);return;
   }
   const key=[owner.id,m.id,o.castShadow,o.receiveShadow,!!g.attributes.color,!!g.attributes.uv].join();
   if(!bins.has(key))bins.set(key,[]);
   bins.get(key).push(o);
 });
 for(const bin of bins.values()){
   const first=bin[0];if(bin.length<2){keep.add(first.geometry);continue;}
   const owner=anchor(first);
   if(!anchors.has(owner))anchors.set(owner,owner.matrixWorld.clone().invert());
   const inverse=anchors.get(owner);
   const geoms=bin.map(o=>{
     const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
     g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
     return g;
   });
   const g=T.mergeGeometries(geoms);
   if(!g){bin.forEach(o=>keep.add(o.geometry));continue;}
   const out=new T.Mesh(g,first.material);out.castShadow=first.castShadow;out.receiveShadow=first.receiveShadow;
   for(const o of bin){old.add(o.geometry);o.removeFromParent();}
   owner.add(out);
 }
 for(const g of old)if(!keep.has(g))g.dispose();
}
// Студийное окружение с мягким верхним светом, тёплой полосой и холодными отражателями.
export function studio(){
 const tex=texture(1024,512,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   for(const [p,col] of [[0,'#bdd6f0'],[.232,'#5d728f'],[.448,'#17263a'],[.498,'#0a1119'],[.515,'#272421'],[.683,'#77797a'],[1,'#45484f']])g.addColorStop(p,col);
   c.fillStyle=g;c.fillRect(0,0,w,h);
   // В криволинейных поверхностях читаются оконные переплёты, флаги и софтбоксы.
   for(const [x,y,a,b,k] of [[60,94,174,108,'#fff4d8'],[470,108,186,69,'#e0f6ff'],[827,36,81,184,'#fffaf1'],[367,74,14,174,'#efffff'],[706,60,8,186,'#fbfff4'],[255,50,5,188,'#fffff8']]){
     const grad=c.createLinearGradient(0,y,0,y+b);grad.addColorStop(0,k);grad.addColorStop(.61,k);grad.addColorStop(1,'#92b4d2');
     c.fillStyle=grad;c.fillRect(x,y,a,b);
     if(a>70){c.fillStyle='#21334b';for(let j=1;j<4;j++)c.fillRect(x+j*a/4,y,4,b);c.fillRect(x,y+b*.6,a,3);}
     c.fillStyle='#182234';c.fillRect(x+a+9,y-12,7,b+30);
   }
 });
 tex.mapping=T.EquirectangularReflectionMapping;
 return tex;
}
export function release(scene){
 const resources=new Set();
 scene.traverse(o=>{
   if(o.isInstancedMesh)o.dispose();
   if(o.geometry&&!o.isSprite)resources.add(o.geometry);
   if(o.shadow)o.shadow.dispose?.();
   if(o.material)for(const m of [].concat(o.material)){
     resources.add(m);
     for(const value of Object.values(m))if(value?.isTexture)resources.add(value);
   }
 });
 resources.forEach(o=>o.dispose());
 scene.clear();
}
