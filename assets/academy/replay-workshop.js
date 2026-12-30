import {texture} from './volume-kit.js?v=3';
// Воспроизводится история сигнала и сменной записи. Приводы ячейки неподвижны.
// Регистратор и распечатка — наглядное представление двух записей учебного дела.
export function buildReplay(k,preset,exhibit){
 const {root,group,mat,box,mesh,cyl,T,lite}=k;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const rig=group(root,2.733,1.556,2.697);
 rig.userData.dynamic=true;
 const dark=mat(0x16212b,.28,.46),steel=mat(0x84959c,.73,.32),rubber=mat(0x101419,.02,.78);
 const stripe=mat(0xe98e21,.18,.43);
 box(rig,dark,0,0,-.076,1.556,1.05,.121,.043);
 box(rig,steel,0,0,-.014,1.516,1.021,.067,.017);
 box(rig,rubber,0,.056,.021,1.352,.797,.034,.014);
 for(const side of [-1,1]){
   for(const y of [-.417,.42]){
     const x=side*.704;
     cyl(rig,dark,x,y,.025,.029,.012,.029,12).rotation.x=Math.PI/2;
     box(rig,steel,x,y,.032,.038,.006,.003).rotation.z=side*.43;
   }
   for(let j=0;j<4;j++)box(rig,rubber,side*.766,.186-j*.102,-.043,.045,.055,.135,.009);
 }
 const map=texture(lite?512:768,lite?288:432,c=>{
   if(lite)c.scale(2/3,2/3);
   c.fillStyle='#061c25';c.fillRect(0,0,768,432);
   c.strokeStyle='#274352';c.lineWidth=2;
   for(let i=33;i<747;i+=36){c.beginPath();c.moveTo(i,86);c.lineTo(i,328);c.stroke();}
   for(let i=86;i<330;i+=30){c.beginPath();c.moveTo(33,i);c.lineTo(735,i);c.stroke();}
   c.fillStyle='#c8e8f4';c.font='bold 34px Arial';c.fillText('ДАТЧИК   /   СИГНАЛ',32,58);
   c.font='bold 32px monospace';c.fillText('13:52',622,58);
   c.strokeStyle='#ffb632';c.lineWidth=7;c.lineJoin='round';
   c.beginPath();c.moveTo(33,147);
   for(const [x,w] of [[198,59],[345,27],[468,110],[617,64]]){
     c.lineTo(x,147);c.lineTo(x,273);c.lineTo(x+w,273);c.lineTo(x+w,147);
   }
   c.lineTo(735,147);c.stroke();
   c.fillStyle='#ffa85b';c.font='bold 36px Arial';c.fillText('СИГНАЛ НЕУСТОЙЧИВ',32,393);
 });
 const screen=mesh(rig,new T.PlaneGeometry(1.288,.7245),new T.MeshBasicMaterial({map,toneMapped:false}),0,.056,.041);
 screen.userData.dynamic=true;
 const led=new T.MeshBasicMaterial({color:0x9fe0eb,toneMapped:false});
 const sweep=box(rig,led,-.58,.066,.044,.006,.405,.003);sweep.userData.dynamic=true;
 const slot=group(rig,0,-.41,.054);
 box(slot,dark,0,0,0,1.239,.138,.092,.028);
 box(slot,rubber,0,0,.043,1.111,.079,.047,.015);
 for(const side of [-1,1])box(slot,stripe,.579*side,0,.048,.045,.086,.01,.004);
 // Лента изгибается на выходе из щели. При прокрутке меняются длина и UV,
 // поэтому шрифт остаётся одного размера и при перемотке назад.
 const receipt=texture(768,512,c=>{
   c.fillStyle='#fffae9';c.fillRect(0,0,768,512);
   c.fillStyle='#23353c';c.font='bold 37px monospace';
   c.fillText('ПЕРЕДАЧА СМЕНЫ',42,94);c.fillText('13:57',595,94);
   c.fillRect(42,120,680,4);c.font='bold 52px Arial';
   c.fillText('Робот остановлен',42,218);
   c.font='bold 34px monospace';c.fillStyle='#32404d';c.fillText('Ограничения на пуск',42,316);
   c.setLineDash([14,11]);c.lineWidth=3;c.strokeStyle='#798a8e';
   c.beginPath();c.moveTo(42,390);c.lineTo(718,390);c.stroke();
 });
 const rows=18,geo=new T.PlaneGeometry(1,.66,1,rows);
 const paper=mesh(slot,geo,mat(0xfaf8f1,0,.88,{map:receipt,side:T.DoubleSide}),0,0,.071);
 paper.userData.dynamic=true;paper.frustumCulled=false;
 const {position,uv}=geo.attributes;
 const lamp=new T.SpotLight(0xffefcf,0,3.8,.29,.88,1.5);
 rig.add(lamp,lamp.target);lamp.position.set(-1.6,.6,1.7);
 function sample(t){
   rig.visible=true;
   const check=smooth((t-.75)/2.82),level=smooth((t-3.51)/.63);
   lamp.intensity=4.7*smooth(t/.55)*(1-smooth((t-3.1)/.72));
   lamp.target.position.set(-2.44+check*.89,-.75+1.11*check,-.133);
   exhibit.alarm(level);
   screen.visible=sweep.visible=t>=4;
   sweep.position.x=-.59+1.18*Math.min(1,Math.max(0,(t-4)/3.7));
   const feed=smooth((t-8.06)/1.69);
   paper.visible=feed>0;
   if(paper.visible){
     for(let i=0;i<=rows;i++){
       const u=i/rows*feed,d=u*.679;
       const ripple=.032*Math.sin(10.2*t-4*u)*u*u*(1-smooth((t-9.2)/1.1));
       for(let j=0;j<=1;j++){
         const idx=i*2+j;
         position.setXYZ(idx,j-.5,-d+.031*Math.sin(u*2.7),.125*(1-Math.exp(-7*d))+.03*u*u+ripple);
         uv.setY(idx,feed-u);
       }
     }
     position.needsUpdate=uv.needsUpdate=true;geo.computeVertexNormals();
   }
 }
 function view(t){
   if(t<4){
     const u=smooth(t/4);
     return {target:[.53+.22*u,1.78-.14*u,2.29+.304*u],distance:8.39-6.57*u,azimuth:-.324+.517*u,elevation:.295-.16*u};
   }
   if(t<8){
     const u=smooth((t-4)/4);
     return {target:[2.68+.053*u,1.597,2.736],distance:2.239-.61*u,azimuth:-.277+.333*u,elevation:.112-.091*u};
   }
   if(t<12){
     const u=smooth((t-8)/2.02);
     return {target:[2.733,1.23-.385*u,2.92],distance:1.886-.309*u,azimuth:.18-.224*u,elevation:.304-.182*u};
   }
   const u=smooth((t-12)/4);
   return {target:[4.35-2.67*u,2.39-.42*u,1.55+.45*u],distance:2.254+8.64*u,azimuth:.095+.293*u,elevation:.159+.132*u};
 }
 function hide(){rig.visible=false;lamp.intensity=0;exhibit.alarm(1);}
 return {sample,view,hide};
}
