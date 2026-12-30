// Реконструкция учебной ситуации. Объекты живут в координатах макета и
// освобождаются вместе с ним. Своя карта надписей только у открытого дела.
function decals(k){
 const {T,mesh,mat,lite}=k;
 const board=document.createElement('canvas'),s=lite?.625:1;
 board.width=board.height=768*s;
 const c=board.getContext('2d'),slots=new Map(),map=new T.CanvasTexture(board);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=lite?1:4;
 const print=mat(0xffffff,.07,.63,{map});
 let seed=812;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function face(p,x,y,z,w,h,id,draw){
   if(!slots.has(id)){
     const n=slots.size;
     slots.set(id,n);
     c.save();c.scale(s,s);c.translate(n%2*384,Math.floor(n/2)*192);
     c.beginPath();c.rect(0,0,384,192);c.clip();draw(c);
     for(let j=0;j<320;j++){
       c.fillStyle=j%3?'#131a2222':'#fff9e42b';
       c.fillRect(random()*384,random()*192,.3+random()*1.8,.85);
     }
     c.restore();
   }
   const n=slots.get(id),g=new T.PlaneGeometry(w,h),a=g.getAttribute('uv');
   for(let j=0;j<a.count;j++){
     a.setXY(j,(n%2*384+4+376*a.getX(j))/768,
       1-(Math.floor(n/2)*192+188-184*a.getY(j))/768);
   }
   return mesh(p,g,print,x,y,z);
 }
 // Световозвращающие полосы не расплываются по длинной оси даже при косом взгляде.
 const pigment=mat(0xffffff,.16,.41,{vertexColors:true});
 function stripe(p,x,y,z,w,h,red){
   const pos=[],rgb=[],g=new T.BufferGeometry();
   const n=Math.max(3,Math.floor(w/.165)),u=w/n;
   const light=new T.Color(red?0xfff8ea:0xffbc22),dark=new T.Color(red?0xb92116:0x1b2029);
   for(let j=-1;j<2*n;j++){
     const a=j*u*.5-w*.5,b=a+.5*u;
     const x1=Math.max(-w*.5,a),x2=Math.min(w*.5,b);
     const x3=Math.max(-w*.5,a+.5*u),x4=Math.min(w*.5,b+.5*u);
     pos.push(x1,-h/2,0,x2,-h/2,0,x4,h/2,0, x4,h/2,0,x3,h/2,0,x1,-h/2,0);
     const color=j%2?light:dark;
     for(let v=0;v<6;v++)rgb.push(color.r,color.g,color.b);
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
   return mesh(p,g,pigment,x,y,z);
 }
 function notice(p,x,y,z,w,h,color,line,sub,symbol='stop'){
   return face(p,x,y,z,w,h,line+sub,c=>{
     c.fillStyle=color;c.fillRect(0,0,384,192);
     c.strokeStyle=c.fillStyle='#fffcf1';c.lineWidth=3;c.strokeRect(12,12,360,168);
     c.lineCap=c.lineJoin='round';
     c.lineWidth=10;c.beginPath();
     if(symbol==='arrow'){
       c.moveTo(67,140);c.lineTo(67,59);c.moveTo(37,89);c.lineTo(67,59);c.lineTo(97,89);
     }else if(symbol==='card'){
       c.rect(35,47,63,94);for(let y=72;y<=119;y+=23){c.moveTo(53,y);c.lineTo(80,y);}
     }else if(symbol==='check'){
       c.moveTo(34,97);c.lineTo(57,122);c.lineTo(100,67);
     }else{
       c.arc(69,96,39,0,Math.PI*2);c.moveTo(42,69);c.lineTo(96,123);
     }
     c.stroke();c.textAlign='left';c.textBaseline='middle';
     c.font='900 48px Arial';c.fillText(line,129,73,222);
     c.font='bold 30px Arial';c.fillText(sub,129,126,222);
   });
 }
 return {face,stripe,notice};
}

export function buildIncident(k,id,preset){
 const {root,group,cyl,box,ball,tube,shadow,winter,lite,mat,T}=k;
 const {face,stripe,notice}=decals(k);
 const half=Math.PI/2,steel=mat(0xb2bdc7,.68,.33),dark=mat(0x243243,.35,.53);
 const rubber=mat(0x151b20,.02,.78),orange=mat(0xef6618,.13,.5),cream=mat(0xf8eee0,.08,.54);
 const alert='#9e211c',ink='#153b55',safe='#006453';
 const before=group(root),after=group(root);
 // batch() объединяет детали в пределах каждой версии, не смешивая состояния.
 before.userData.dynamic=after.userData.dynamic=true;
 function resolve(done){
   before.visible=!done;after.visible=!!done;
   // Стоп-кадр из записи до и после ограничения проезда. В цеху
   // сетка цела, а неисправность системы защиты скрыта от осмотра.
   if(id==='entry')preset.cycle.sample(done?0:5);
   if(id==='workshop')preset.cycle.sample(0);
 }
 let alarm;
 const views=[],targets=[];
 function angle(target,distance,azimuth,elevation,mark=target){
   targets.push(mark);views.push({target,distance,azimuth,elevation});
 }
 const overview={center:preset.center.slice(),azimuth:preset.azimuth,elevation:preset.elevation};
 function snow(p,x,y,z,w,d){
   if(!winter||id!=='entry')return;
   box(p,cream,x,y+.015,z,w,.031,d,.015);
   if(!lite)for(let j=0;j<9;j++){
     const a=j*.115-.46;
     ball(p,cream,x+w*a,y+.022,z-.002,w*.076,.021+Math.sin(j*3.1)*.008,d*.52);
   }
 }
 function screw(p,x,y,z,r){
   cyl(p,steel,x,y,z,r,r*.79,r,6).rotation.x=half;
   if(!lite)box(p,rubber,x,y,z+.426*r,r,.18*r,.088*r).rotation.z=x+y*2;
 }
 function sign(p,x,y,z,w,h,...title){
   const b=group(p,x,y,z);
   box(b,dark,0,0,-.017,w+.022,h+.022,.045,.009);
   notice(b,0,0,.007,w,h,...title);
   for(const a of [-1,1])for(const d of [-1,1])screw(b,a*w*.478,d*h*.452,.009,Math.min(.011,h*.018));
   snow(b,0,h*.5+.011,-.017,w+.024,.052);
   return b;
 }
 function rail(parent,x,y,z,heading,width,red=false){
   const r=group(parent,x,y,z);r.rotation.y=heading;
   const body=red?cream:orange;
   for(const end of [-1,1]){
     const u=end*(width/2-.078);
     box(r,rubber,u,.045,0,.172,.09,.38,.018);
     box(r,steel,u,.093,0,.119,.052,.203);
     box(r,body,u,.577,0,.061,.981,.06);
     box(r,dark,u,1.076,0,.071,.032,.069);
     shadow(r,u,0,0,.51,.708,.65);
     if(!lite)for(const d of [-1,1])cyl(r,steel,u,.13,.08*d,.013,.028,.013,6);
   }
   for(const end of [-1,1])box(r,steel,end*width*.134,.61,0,.048,.602,.044);
   for(const h of [.333,.895]){
     box(r,body,0,h,0,width,.142,.094,.008);
     stripe(r,0,h,.048,width-.02,.117,red);
     stripe(r,0,h,-.048,width-.02,.117,red).rotation.y=Math.PI;
     for(const a of [-1,1])screw(r,a*(width/2-.078),h,.048,.017);
     if(h>.4)snow(r,0,h+.071,0,width,.101);
   }
   return r;
 }
 if(id==='entry'){
   // У кромки пешеходной дорожки перекрыт вход на переход.
   const fence=rail(root,-.197,.115,1.874,-half,1.312,true);
   sign(fence,0,.615,.054,.851,.331,alert,'РЕМОНТ','ПРОХОД ЗАКРЫТ');
   for(const x of [.89,1.89]){
     const cone=group(root,x,.026,1.854);
     box(cone,rubber,0,.021,0,.322,.042,.322,.02);
     cyl(cone,orange,0,.277,0,.04,.48,.133,16);
     for(const j of [0,1])cyl(cone,cream,0,.199+j*.145,0,.097-.028*j,.073,.112-.028*j,16);
     cyl(cone,dark,0,.521,0,.033,.011);
     shadow(cone,0,0,0,.64,.59);
   }
   // Путь срезают в просвете перед приводом. Следы заканчиваются у бордюра.
   for(let j=0;j<5;j++){
     const boot=group(before,-1.525+.28*j,.118,.925-.13*j+.044*(j%2));
     boot.rotation.y=-1.145;
     box(boot,0x4e5659,0,0,-.052,.085,.005,.054);
     for(let i=0;i<5;i++)box(boot,0x4e5659,0,0,.014+i*.022,.095-.003*i,.006,.014);
   }
   const closed=rail(after,-.129,.116,.681,-half,1.023,true);
   sign(closed,0,.621,.054,.693,.297,alert,'ПРОЕЗД','ПРОХОДА НЕТ');
   const stand=group(root,-2.631,.114,.875);stand.rotation.y=.23;
   box(stand,dark,0,.042,0,.359,.083,.32,.021);
   cyl(stand,steel,0,.735,0,.042,1.36);
   shadow(stand,0,0,0,.64,.63);
   for(const [p,red] of [[before,true],[after,false]]){
     const n=sign(p,-2.62,1.444,.933,1.139,.518,...(red?[ink,'КПП','СХЕМА ПРОХОДА','card']:[safe,'ОБХОД','ПО НОВОЙ СХЕМЕ','card']));
     n.rotation.y=.23;
   }
   angle([.337,.506,1.866],3.92,-.97,.59,[-.27,.735,1.99]);
   angle([.824,1.561,-.192],6.822,-.394,.395,[.307,1.469,-.414]);
   angle([-2.896,1.32,.619],3.954,.28,.176,[-2.652,1.592,1.005]);
   Object.assign(overview,{azimuth:-.452,elevation:.598});
 }
 if(id==='office'){
   // У кромки разметки три короба на паллете. Шов скотча, маркировка и
   // наклейки нарисованы на одной карте и не создают отдельных загрузок.
   const load=group(before,-.183,.027,.169);
   load.rotation.y=-.062;
   const wood=mat(0xb17040,.02,.79),paper=mat(0xc78649,.04,.78),tape=mat(0xe4b470,.18,.37);
   shadow(load,0,0,0,1.96,1.96,.89);
   for(const a of [-1,0,1]){
     box(load,wood,.367*a,.021,0,.131,.042,.965);
     for(const b of [-1,0,1])box(load,wood,.367*a,.079,b*.381,.132,.099,.149);
   }
   for(let j=0;j<7;j++)box(load,wood,0,.143,j*.141-.423,.977,.032,.115);
   for(let j=0;j<3;j++){
     const carton=group(load,0,.414+j*.512,0);
     carton.rotation.y=(j-1)*.025;
     box(carton,paper,0,0,0,.914,.509,.859,.009);
     box(carton,tape,0,.255,0,.119,.004,.849);
     box(carton,tape,0,.119,.43,.119,.271,.004);
     box(carton,wood,0,.258,0,.004,.004,.849);
     for(const i of [-1,1]){
       const f=group(carton,i*.458,0,0);
       f.rotation.y=half*i;
       face(f,0,.034,0,.521,.26,'cargo',c=>{
         c.fillStyle='#eee6cf';c.fillRect(0,0,384,192);
         c.fillStyle='#17293b';c.font='bold 34px Arial';c.fillText('СКЛАД • А03',18,45);
         c.font='27px monospace';c.fillText('2411 / 067',18,82);
         for(let q=21;q<362;q+=9)c.fillRect(q,98,1+q%8,72);
         for(let a=0;a<2;a++){
           const x=296+a*31;c.fillRect(x-4,38,8,36);
           c.beginPath();c.moveTo(x-13,44);c.lineTo(x,20);c.lineTo(x+13,44);c.fill();
         }
       });
     }
     if(!lite)for(const edge of [-1,1]){
       box(carton,wood,edge*.448,0,.425,.006,.491,.01);
       box(carton,tape,edge*.405,.25,0,.037,.006,.849);
     }
   }
   // Торец перехода уже упирается в штатный поручень. Отдельная
   // поперечина запрещает вход со стороны бывшего маршрута.
   const r=rail(after,-1.993,.027,1.573,-half,1.652);
   sign(r,0,.631,.054,.918,.396,alert,'ПЕРЕХОД','ЗАКРЫТ');
   for(let j=0;j<3;j++){
     const arrow=group(after,1.554,.033,[2.844,1.042,.658][j]);
     for(const d of [-1,1])box(arrow,cream,.121*d,0,0,.337,.006,.071).rotation.y=-.688*d;
   }
   const board=sign(after,2.219,1.761,.261,.854,.379,safe,'ПОСТ','УПАКОВКИ','arrow');
   board.rotation.y=-.36;
   box(after,steel,2.244,.883,.196,.051,1.754,.052);
   box(after,dark,2.244,.083,.196,.229,.115,.226,.017);
   angle([-.312,.931,.169],3.776,-.629,.36,[-.42,1.453,.581]);
   angle([-.608,.44,1.653],6.132,-.807,.869,[-1.631,.72,1.97]);
   angle([2.906,1.039,.247],5.148,-.294,.381,[3.027,1.836,.303]);
   Object.assign(overview,{azimuth:-.153,elevation:.629});
 }
 if(id==='workshop'){
   // На изолированном макете между шкафами остаётся закрытая калитка.
   // Индикация отдельно от аварийного останова и не заслоняет его.
   const x=.804,z=2.537;
   const signal=mat(0xff431d,.07,.29,{emissive:0xff2807,emissiveIntensity:1.04});
   const interlock=group(root,x,1.562,z+.049);
   box(interlock,dark,-.113,0,0,.194,.253,.123,.02);
   box(interlock,orange,.079,0,0,.132,.26,.112,.014);
   for(const i of [-1,1])for(const j of [-.117,.076])screw(interlock,j,.086*i,.063,.012);
   box(interlock,rubber,-.109,0,.064,.148,.085,.011,.005);
   box(interlock,signal,-.109,0,.073,.103,.039,.013,.004);
   tube(interlock,rubber,[[-.202,0,0],[-.316,.012,.036],[-.424,.062,.032],[-.54,.103,.026],[-.791,.133,-.022]],.016);
   const fault=group(interlock);
   fault.userData.dynamic=true;
   sign(fault,.162,.213,.072,.647,.217,alert,'БЛОКИРОВКА','ОШИБКА');
   box(fault,steel,.078,.147,.05,.052,.125,.032);
   // Окантовка дисплея со световым окном, отдельная бирка на стойке.
   const desk=group(root,4.355,0,1.676);desk.rotation.y=.076;
   box(desk,dark,0,2.24,-.361,.07,.666,.061);
   box(desk,steel,0,2.529,-.303,.195,.114,.104,.014);
   const warning=group(desk);
   warning.userData.dynamic=true;
   alarm=(level)=>{
     signal.color.setHex(0x342f2b).lerp(new T.Color(0xff431d),level);
     signal.emissiveIntensity=level*1.04;
     fault.visible=warning.visible=level>.65;
   };
   sign(warning,0,2.53,-.214,1.051,.419,ink,'СОБЫТИЕ','ОТКАЗ ДАТЧИКА','card');
   const block=rail(after,x,.003,3.051,0,1.91,true);
   sign(block,0,.615,.058,1.064,.365,alert,'ВХОД ЗАКРЫТ','ИДЁТ ПРОВЕРКА');
   // На стойке видна бирка. В учебной сцене она не означает
   // физической изоляции энергии и не отменяет проверку специалистами.
   const tag=group(after,4.377,1.166,1.957);tag.rotation.z=-.106;
   tube(tag,rubber,[[-.128,-.149,.013],[-.166,.021,-.131],[0,.099,-.209],[.144,.017,-.142],[.112,-.148,.015]],.012);
   sign(tag,0,-.243,.025,.851,.322,alert,'НЕ ВКЛЮЧАТЬ','ДО ПРОВЕРКИ');
   angle([x,1.174,z],4.65,-.273,.238,[x+.705,.653,z+.098]);
   angle([x+.032,1.592,z+.161],1.51,.222,.187,[x-.113,1.701,z+.169]);
   angle([4.266,1.763,1.793],3.821,.065,.185,[4.355,2.441,1.572]);
   Object.assign(overview,{azimuth:.277,elevation:.326});
 }
 if(id==='locker'){
   // У этой пары очков более широкий профиль дужек. Для сравнения
   // используется второе, штатное исполнение из учебной витрины.
   const goggles=group(before,.012,-.003,1.688);goggles.rotation.y=-.235;
   const graphite=mat(0x263e48,.16,.41),aqua=mat(0x1d7f88,.14,.56);
   for(const a of [-1,1]){
     const arm=group(goggles);
     const path=[[1.595,.864,.128],[1.624,.862,.104],[1.63,.842,-.12],[1.614,.829,-.268],[1.533,.77,-.514],[1.411,.697,-.764]];
     // Продольные рёбра и фаски идут по кривизне шарнира.
     tube(arm,graphite,path.map(([x,y,z])=>[a*x,y,z]),.132);
     for(const h of [-.058,.058])tube(arm,aqua,path.map(([x,y,z])=>[a*(x+.117),y+h,z]),.012);
     for(const [x,y,z] of [path[0],path[path.length-1]])ball(arm,graphite,a*x,y,z,.135,.134,.061);
   }
   // Чашка в координатах модели. Два рваных края, открытый пористый
   // наполнитель и тень между кромками. Видно и при увеличении без WebGL-текстур.
   const pair=group(before,.48,.008,-1.69);pair.rotation.y=.27;
   const cup=group(pair,-.815,.958,0);cup.rotation.set(0,.21,-.16,'YXZ');
   const line=[],positions=[],colors=[],indices=[],cols=17,rows=lite?32:59;
   const tones=[0x101012,0x151519,0x494447,0x2d2926,0x080704,0x604f37,0x9f8961,
     0xc3b493,0xc0ad83,0x9c835e,0x7d6948,0x504630,0x090708,0x1d1b1b,0x3e3a34,0x292a2b,0x121215].map(n=>new T.Color(n));
   const bulge=[0,.029,.056,.049,.015,.029,.036,.038,.038,.036,.031,.023,.019,.053,.063,.029,0];
   for(let j=0;j<=rows;j++){
     const t=j/rows,a=(t-.5)*.687+.346;
     const x=.407+.039*Math.sin(t*7.9)+.012*Math.sin(t*33)+.008*Math.sin(t*44);
     const width=Math.pow(Math.sin(Math.PI*t),.78)*(.88+.21*Math.sin(t*19));
     line.push([x,.938*Math.sin(a),.938*.809*Math.cos(a)]);
     for(let q=0;q<cols;q++){
       const noise=Math.sin(j*3.31+q*7.18)*Math.cos(j*11.83+q*1.13),tone=tones[q];
       const radius=.918+width*(bulge[q]+noise*.011);
       const b=(.864+.38*noise)*(.79+.22*Math.sin(q*7.54+j*12));
       positions.push(x+width*((q-8)*.008+.006*noise),radius*Math.sin(a),radius*.809*Math.cos(a));
       colors.push(tone.r*b,tone.g*b,tone.b*b);
       const i=j*cols+q;
       if(j&&q)indices.push(i-cols-1,i-cols,i,i,i-1,i-cols-1);
     }
   }
   const torn=new T.BufferGeometry();
   torn.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   torn.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   torn.setIndex(indices);torn.computeVertexNormals();
   k.mesh(cup,torn,mat(0xffffff,.01,.84,{vertexColors:true,side:T.DoubleSide}));
   // Карточка комплекта закреплена на наклонной подставке.
   for(const [parent,issue] of [[before,true],[after,false]]){
     const clip=group(parent,-2.841,.324,2.214);
     clip.rotation.set(-1.108,.202,0,'YXZ');
     box(clip,dark,0,0,0,2.041,1.341,.069,.032);
     box(clip,cream,0,0,.044,1.913,1.248,.021);
     notice(clip,0,.215,.056,1.803,.569,...(issue?[ink,'ПРИМЕРКА','ОЧКИ + НАУШНИКИ','card']:[safe,'ЗАМЕНА','ПРИМЕРКА ВМЕСТЕ','check']));
     for(const y of [-.174,-.337,-.489])box(clip,steel,-.179,y,.056,1.378,.015,.005);
     box(clip,steel,0,.564,.066,.551,.132,.093,.027);
     for(const d of [-1,1]){
       screw(clip,d*.238,.566,.117,.027);
       box(clip,issue?orange:aqua,.734,-.328,.057,.301,.402,.022,.01);
     }
   }
   box(root,dark,-2.918,.269,1.878,1.438,.538,.097,.022).rotation.y=.202;
   shadow(root,-2.841,0,2.214,2.58,2.29,.57);
   const idTag=group(after,.109,.024,-.444);
   idTag.rotation.x=-half;
   box(idTag,dark,0,0,0,1.308,.45,.036,.014);
   notice(idTag,0,0,.02,1.281,.423,safe,'ЗАМЕНА','НОВАЯ ПАРА','check');
   root.updateMatrixWorld(true);
   const seam=cup.localToWorld(new T.Vector3(...line[Math.floor(rows/2)])).toArray();
   angle([1.547,.773,1.714],2.652,1.175,.371,[1.769,.981,1.811]);
   angle(seam,1.674,.534,.417,[seam[0]+.064,seam[1]+.135,seam[2]+.057]);
   angle([-2.811,.394,2.234],3.496,.202,1.014,[-2.08,.647,2.003]);
   Object.assign(overview,{azimuth:.188,elevation:.768});
 }
 resolve(false);
 return {views,targets,overview,resolve,alarm};
}
