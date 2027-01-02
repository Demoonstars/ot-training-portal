// Подгружается только для смены. Отдельная группа исключается из обычного осмотра.
import {reflections} from './entry-mirrors.js?v=1';
import {campus} from './entry-campus.js?v=2';
import {viewpoints} from './entry-first-person.js?v=2';
import {guard} from './entry-guard.js?v=9';
import {walker} from './entry-walker.js?v=9';
import {vehicle} from './entry-car.js?v=9';
import {movement,camera,duration,stages} from './entry-timing.js?v=8';

export {prepareFaces} from './entry-portrait.js?v=6';

function approach(k,p){
 const {root,box,mesh,cyl,T,winter,lite,mat}=k;
 const {iron,rubber,zinc,steel,road,snow,orange,gold}=p;
 const pi=Math.PI;
 // Съёмный участок подхода. Разметка продолжается до кромки покрытия основного макета.
 const base=new T.BoxGeometry(3.21,.43,6.21);
 mesh(root,base,iron,1.30,-.346,-6.593);
 box(root,zinc,1.30,-.205,-6.59,3.239,.049,6.238);
 box(root,rubber,1.30,-.082,-6.59,3.19,.152,6.2);
 box(root,road,1.3,.005,-6.495,2.52,.025,6.39);
 for(const d of [-1,1]){
   const x=1.30+d*1.371;
   box(root,zinc,x,.014,-6.50,.218,.14,6.4);
   box(root,iron,x,.096,-6.50,.169,.04,6.38);
   box(root,gold,x-d*.22,.019,-6.497,.045,.006,6.376);
   if(winter)box(root,snow,x,.137,-6.5,.181,.044,6.37,.018);
   for(let j=0;j<7;j++){
     const z=-3.654-j*.966;
     box(root,rubber,x,.12,z,.114,.122,.15);
     const o=cyl(root,iron,x,.284,z,.039,.293,.051,8);
     o.receiveShadow=!lite;
     cyl(root,steel,x,.416,z,.044,.023,.044,8);
     cyl(root,orange,x,.363,z,.046,.048,.046,8);
     if(winter)cyl(root,snow,x,.436,z,.035,.02,.046,8);
   }
 }
 // Ход обеих осей вычисляется по этому же профилю высоты.
 k.shadow(root,1.3,-.612,-6.075,4.52,10.36,.87);
 const bump=mat(0x26272c,.085,.815,{map:p.rubber.bumpMap||null});
 const geom=new T.PlaneGeometry(2.203,.72,1,lite?14:32);
 const pos=geom.attributes.position;
 for(let i=0;i<pos.count;i++){
   const h=.055*Math.cos(pi*pos.getY(i)/.72)**2;
   pos.setZ(i,h);
 }
 geom.computeVertexNormals();
 const bar=mesh(root,geom,bump,1.31,.018,-5.15);
 bar.rotation.x=-pi*.5;
 for(let j=0;j<10;j++){
   const x=.322+.22*j;
   if(j%2===1){
     const piece=geom.clone();const o=mesh(root,piece,gold,x,.019,-5.15);o.rotation.x=-pi*.5;o.scale.x=.095;
   }
   if(!lite)for(const d of [-1,1])cyl(root,zinc,x,.024,-5.15+d*.295,.016,.005,.016,8);
 }
}

// В занятой полосе используется распашная створка. Вторая полоса остаётся закрытой.
function access(k,p){
 const {T,root,group,cyl,mesh,box,lite,mat}=k;
 const {zinc,steel,iron,rubber}=p;
 const hinge=group(root,-3.597,.836,.029);hinge.userData.dynamic=true;
 const sign=mat(0xffffff,.2,.3,{emissive:0xffae38,emissiveIntensity:1});
 const panel=mat(0x78dedc,.16,.22,{transparent:true,opacity:.43,side:T.DoubleSide,depthWrite:false});
 cyl(root,iron,-3.597,.86,.029,.041,.656,.041,12);
 for(const y of [.618,1.087]){
   cyl(root,zinc,-3.597,y,.029,.057,.127,.057,12);
   box(root,steel,-3.643,y,.029,.094,.084,.085);
   box(hinge,iron,.082,y-.836,0,.148,.064,.047);
   if(!lite)p.rivet(hinge,.11,y-.836,.022,.013);
 }
 mesh(hinge,new T.PlaneGeometry(.59,.578),panel,.333,.016,.0);
 for(const y of [-.273,.305])box(hinge,steel,.335,y,0,.595,.024,.027);
 box(hinge,rubber,.619,.016,0,.027,.598,.034);
 for(const d of [-1,1]){
   box(hinge,sign,.614,.016,d*.019,.016,.548,.008);
   box(hinge,sign,.324,.045,d*.009,.294,.033,.005);
 }
 box(root,sign,-3.813,1.092,.514,.126,.012,.008);
 box(root,sign,-3.813,1.304,.141,.113,.003,.009);
 const wait=new T.Color(0xff9823),ok=new T.Color(0x22ffbd);
 return (time,gate)=>{
   const lit=Math.min(1,Math.max(0,(time-5.01)*6),Math.max(0,(10.12-time)*3));
   sign.emissive.copy(wait).lerp(ok,lit);sign.color.copy(sign.emissive);
   hinge.rotation.y=gate*1.559;
 };
}
export function buildShift(k,setup){
 const p=setup.finishes;
 approach(k,p);
 const heads={},mirrors=reflections(k);
 const actors={...k,mirror:mirrors.add,onHead:(role,node)=>{heads[role]=node;}};
 const door=access(k,p),post=guard({...actors,heads,display:setup.displaySurface,root:k.group(k.root,0,setup.offset,0)},p);
 const pedestrian=walker(actors,p),car=vehicle(actors,p);
 return {shift:true,duration,stages,camera,mirrors,campus:campus(k,p),sight:post.sight,from:viewpoints(k.T,heads,post.sight,mirrors),
   toggle(visible){
     k.root.visible=visible;setup.enter(visible);
   },
   sample(t){
     if(t<0)return;
     const pose=movement(t);
     setup.barrier(pose.motor,true);
     door(t,pose.gate);
     pedestrian(t);car(t,pose.z,pose.speed,pose.braking);post(t);
   }
 };
}
