import {random,texture} from './volume-kit.js?v=3';

// Сменные кассеты фасада, рабочее место дежурного и наружный блок.
// Все размеры в метрах. Узлы опираются на каркас павильона в volume-entry.
export function post(k,p){
 const {T,box,cyl,mesh,group,root,mat,winter,lite,animate}=k;
 const {steel,iron,light,zinc,white,paint,glow,rubber,snow,clock,x0,z0,brushed}=p;
 const rand=random(25649),pi=Math.PI;
 const brass=mat(0xe4ac67,lite?.37:.69,.29,{map:brushed});
 const teal=mat(0x125559,.32,.4,{map:brushed});
 const pane=mat(0x325162,.34,.15,{map:brushed});
 const disc=(host,m,x,y,z,r,h,n=12)=>{
   const cap=cyl(host,m,x,y,z,r,h,r,n);cap.rotation.x=pi/2;return cap;
 };
 // Дистанционная шайба, шляпка и гнездо под шестигранник.
 const screw=(h,x,y,z,r=.012)=>{
   if(lite)return;
   disc(h,iron,x,y,z,r*1.32,.004,10);
   disc(h,steel,x,y,z+.004,r,.005,8);
   disc(h,rubber,x,y,z+.0065,r*.41,.001,6);
 };
 const side=(x,z,a)=>{
   const g=group(root,x,0,z);g.rotation.y=a;return g;
 };
 const front=side(x0,.121,0),rear=side(x0,-2.601,pi);
 const east=side(x0+1.2245,z0,pi/2),west=side(x0-1.2245,z0,-pi/2);
 // Один атлас: окисленный порошковый лак, табличка, переговорное устройство,
 // бирка кондиционера. Крепёж, отливы и выступающие рёбра объёмные.
 const size=lite?256:512;
 const atlas=texture(size,size,(c,w)=>{
   c.scale(w/512,w/512);
   const fill=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
   const text=(s,x,y,px,color='#effcff')=>{
     c.fillStyle=color;c.font='bold '+px+'px Arial';c.fillText(s,x,y);
   };
   const wash=c.createLinearGradient(0,0,0,332);
   for(const [at,color] of [[0,'#27424c'],[.11,'#5b7d83'],[.47,'#3f666e'],[.92,'#234950'],[1,'#172a33']])wash.addColorStop(at,color);
   fill(wash,0,0,256,336);
   for(let j=0;j<90;j++){
     const x=rand()*256,y=rand()*42;
     fill('#0c243710',x,y,rand()*4,rand()*100+28);
     fill('#e7fffc1c',x+2,310-rand()*45,rand()*2,22);
   }
   for(let y=0;y<336;y+=19){
     fill('#071d3150',0,y,256,2);fill('#c8f1fa48',0,y+2,256,1);
   }
   for(let n=0;n<3700;n++)fill(n%2?'#fff5ce2a':'#12232833',rand()*256,rand()*336,rand()*2,rand()*1.7);
   fill('#0e2630',256,0,256,100);
   fill('#ebba72',264,9,83,82);text('01',270,74,63,'#173440');text('КПП',360,73,62);
   fill('#253244',256,100,124,236);
   for(let j=0;j<11;j++)for(let i=0;i<10;i++){
     const x=273+10*i+(j%2?4:0),y=118+8*j;
     if((x-318)**2+(y-158)**2<2060){
       fill('#99b6c8',x-3,y-1,6,6);fill('#04101b',x-3,y-3,6,7);
     }
   }
   text('ВЫЗОВ',274,232,24,'#fee2a4');
   fill('#e0e5e3',380,100,132,236);text('AC',394,147,32,'#194956');
   fill('#295b61',394,159,102,4);
   for(let i=0;i<11;i++)fill('#445660',394,178+8*i,97-rand()*53,3);
   for(let i=0;i<38;i++)fill('#19252d',395+2.6*i,286,rand()*2,26);
 });
 const print=mat(0xffffff,.18,.51,{map:atlas});
 function plate(h,x,y,z,w,d,u,v,a,b){
   const plane=new T.PlaneGeometry(w,d),uv=plane.attributes.uv;
   for(let i=0;i<4;i++)uv.setXY(i,(u+uv.getX(i)*a)/512,1-(v+(1-uv.getY(i))*b)/512);
   return mesh(h,plane,print,x,y,z);
 }
 // Привязка к реальным швам существующих панелей. Цоколь и карниз обходят
 // четыре стороны. Кромки стекла утоплены под прижимными планками.
 for(const h of [front,east,west,rear]){
   const flank=h===east||h===west,width=flank?2.708:2.398;
   const d=flank?.88:.79,frame=flank?-.023:-.037;
   for(const j of [-1,0,1]){
     const x=j*d;
     plate(h,x,.647,.002,d-.064,.794,4,4,248,327);
     if(!lite)for(const s of [-1,1]){
       const edge=x+s*(d/2-.039);
       box(h,zinc,edge,.647,.005,.014,.819,.013);
       for(const y of [.274,1.016])screw(h,edge,y,.013,.008);
     }
   }
   box(h,iron,0,.184,.008,width,.134,.045);
   box(h,steel,0,.244,.034,width-.009,.021,.012);
   box(h,teal,0,1.096,.013,width,.101,.042);
   box(h,brass,0,1.082,.036,width-.012,.019,.01);
   box(h,zinc,0,1.156,.009,width,.028,.074).rotation.x=.12;
   const clear=flank?2.38:2.065;
   box(h,steel,0,1.274,frame-.017,clear,.017,.041);
   box(h,iron,0,2.426,frame-.023,clear,.061,.061);
   box(h,brass,0,2.411,frame+.011,clear,.012,.012);
   box(h,zinc,0,1.858,frame,.024,1.156,.028);
   if(!lite)for(const s of [-1,1]){
     box(h,rubber,s*.036,1.843,frame-.043,.014,1.147,.038);
     box(h,steel,s*(clear/2-.01),1.859,frame-.028,.019,1.169,.049);
     for(const y of [1.341,1.92,2.365])screw(h,0,y,frame+.015,.006);
   }
   const roof=flank?.0605:.074;
   box(h,iron,0,2.582,roof,width+.176,.055,.034);
   box(h,brass,0,2.613,roof+.017,width+.176,.011,.012);
   box(h,glow,0,2.567,roof+.018,width-.034,.009,.009);
   if(flank){
     box(h,steel,0,2.845,roof,width+.139,.04,.034);
     for(const s of [-1,1]){
       box(h,teal,s*.863,2.726,roof+.003,.835,.118,.023);
       box(h,brass,s*.882,2.725,roof+.019,.796,.014,.012);
       if(!lite)for(const x of [.491,1.224])screw(h,s*x,2.725,roof+.027);
     }
   }
   if(h!==front){
     box(h,iron,0,2.725,roof+.014,.749,.197,.041);
     plate(h,0,2.725,roof+.036,.533,.19,260,5,246,89);
     for(const s of [-1,1])screw(h,s*.319,2.725,roof+.035,.017);
   }
 }
 // Лоток для пропуска с загнутым краем и переговорным пультом.
 const tray=group(front,.526,1.203,.082);
 box(tray,steel,0,0,0,.647,.029,.274);
 box(tray,rubber,0,.016,.009,.591,.006,.215);
 for(const s of [-1,1]){
   box(tray,zinc,.31*s,.019,0,.026,.027,.275);
   box(tray,iron,.232*s,-.087,.002,.025,.029,.194).rotation.x=-.799;
   if(!lite)for(let i=0;i<8;i++)box(tray,paint,s*(.015+.035*i),.02,.024,.016,.004,.176);
   screw(tray,s*.28,0,.138,.009);
 }
 const call=group(front,0,1.56,-.012);
 box(call,steel,0,0,0,.2,.39,.09);
 plate(call,0,0,.046,.183,.365,260,105,116,226);
 for(const s of [-1,1])for(const x of [-.076,.076])screw(call,x,s*.162,.047,.006);
 disc(call,glow,0,-.091,.052,.045,.009,18);
 disc(call,steel,0,-.091,.061,.036,.012,16);
 if(!lite){
   box(call,paint,0,.202,.045,.22,.022,.184).rotation.x=.1;
   box(call,glow,0,.184,.1,.135,.004,.027);
   // Направляющая и ручка узкой сдвижной створки над лотком.
   box(front,iron,.522,1.314,-.065,.822,.026,.067);
   box(front,zinc,.522,1.324,-.03,.82,.008,.01);
   box(front,paint,.971,1.861,-.066,.037,1.105,.056);
   box(front,brass,.967,1.856,-.037,.008,1.066,.006);
   for(const y of [1.676,1.905])box(front,steel,.936,y,-.022,.088,.024,.021);
   box(front,zinc,.902,1.791,-.006,.026,.257,.027);
   for(let i=0;i<3;i++)box(front,brass,0,.822-i*.096,.027,.542-i*.14,.009,.017);
 }
 // Служебная дверь со стороны двора. Справа от неё остаётся вентиляция.
 const door=group(rear,-.496,.136,.04);
 box(door,iron,0,1.091,0,1.008,2.182,.135);
 box(door,teal,0,1.055,.069,.891,2.053,.035);
 box(door,steel,0,.131,.088,.847,.175,.012);
 box(door,zinc,0,1.536,.087,.646,.719,.049);
 box(door,rubber,0,1.536,.109,.578,.664,.013);
 box(door,pane,0,1.536,.114,.555,.643,.009);
 box(door,steel,0,.01,.054,1.03,.024,.222);
 box(door,zinc,-.349,1.01,.094,.069,.213,.019);
 box(door,steel,-.276,1.049,.149,.174,.031,.039);
 disc(door,steel,-.349,1.049,.126,.024,.052);
 if(!lite){
   for(const y of [.254,1.04,1.837]){
     cyl(door,steel,.441,y,.109,.022,.133,.022,10);
     box(door,zinc,.433,y,.092,.078,.099,.009);
     screw(door,.411,y,.099,.007);
   }
   disc(door,brass,-.349,.97,.107,.018,.012);
   box(door,rubber,-.349,.97,.114,.018,.005,.003);
   for(let i=0;i<5;i++)box(door,paint,0,1.272+i*.13,.126,.578,.013,.018);
   box(door,iron,.23,2.007,.115,.316,.079,.062);
   box(door,steel,.29,2.078,.155,.31,.015,.022).rotation.z=.34;
 }
 // Конденсатор с защитной решёткой. Вращается только крыльчатка, без
 // пересчёта освещения и геометрии. На слабом устройстве блок неподвижен.
 const hvac=group(rear,.594,.716,.185);
 box(hvac,zinc,0,0,0,.858,.589,.317);
 box(hvac,steel,0,.302,.001,.885,.027,.339);
 box(hvac,iron,.293,-.004,.159,.219,.532,.013);
 plate(hvac,.287,.093,.167,.137,.214,385,106,119,224);
 disc(hvac,rubber,-.122,0,.161,.255,.013,lite?16:36);
 const fan=group(hvac,-.122,0,.187);
 if(!lite)fan.userData.dynamic=true;
 for(let i=0;i<6;i++){
   const arm=group(fan);arm.rotation.z=i*pi/3;
   const blade=box(arm,light,.122,.018,0,.181,.074,.009);blade.rotation.z=.24;blade.rotation.x=.355;
   blade.castShadow=false;
 }
 disc(fan,iron,0,0,0,.059,.04);
 for(let i=-6;i<=6;i++){
   const y=i*.038;
   box(hvac,steel,-.122,y,.216,2*Math.sqrt(.248**2-y*y),.01,.008);
 }
 if(!lite){
   for(let i=-5;i<=5;i++){
     const x=i*.042;
     box(hvac,zinc,x-.122,0,.224,.008,2*Math.sqrt(.248**2-x*x),.008);
   }
   for(let i=0;i<6;i++)box(hvac,zinc,.291,-.229+i*.028,.17,.176,.01,.014).rotation.x=.3;
   animate(t=>{fan.rotation.z=-3.37*t+.21*Math.sin(t*.83);});
 }
 for(const s of [-1,1]){
   box(hvac,iron,s*.32,-.318,0,.041,.046,.388);
   box(hvac,zinc,s*.32,-.401,-.057,.029,.024,.319).rotation.x=-.66;
   screw(hvac,s*.32,-.319,.193,.015);
 }
 if(winter)box(hvac,snow,0,.334,0,.864,.044,.33);
 // Замыкание каркаса часов на кровлю и сервисная крышка с тыльной стороны.
 disc(clock,steel,0,0,-.113,.414,.027,lite?20:52);
 disc(clock,iron,0,0,-.132,.341,.015,lite?18:48);
 for(let i=-3;i<=3;i++){
   const span=.416-i*i*.021;
   box(clock,paint,0,i*.056,-.144,span,.021,.022).rotation.x=.32;
 }
 for(const s of [-1,1]){
   box(clock,iron,s*.764,-.538,-.236,.107,.042,.599);
   box(clock,brass,s*.764,-.399,-.26,.051,.041,.507).rotation.x=-.613;
   box(clock,zinc,s*.764,-.566,-.468,.237,.051,.153);
   if(!lite){
     for(let j=0;j<6;j++){
       const a=s*(j+.5)*pi/6;
       const stud=group(clock,.378*Math.sin(a),.378*Math.cos(a),-.13);
       stud.rotation.y=pi;screw(stud,0,0,0,.015);
     }
     for(let j=0;j<3;j++)box(clock,brass,s*(1.106-.165*j),-.388+.091*j,0,.024,.081,.164);
   }
 }
 // На крыше снег слежался в валик вдоль края. Форму задаёт одна неподвижная
 // сетка; вокруг трубы и мачты оставлены открытые участки.
 if(winter&&!lite){
   const nx=32,nz=32,g=new T.PlaneGeometry(2.51,2.816,nx,nz),pos=g.attributes.position;
   g.rotateX(-pi/2);
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=pos.getZ(i),edge=Math.min(1.255-Math.abs(x),1.408-Math.abs(z));
     const drift=Math.exp(-((edge-.145)**2)/.022)*(.042+.018*Math.cos(8*x+3*z));
     const cut=Math.min(1,Math.hypot(x+.783,z+.625)*2.8,Math.hypot(x-.699,z+.711)*3.1);
     pos.setY(i,Math.min(1,edge*11)*(drift+.014*rand()+.015+.01*Math.sin(6*x-z*4))*cut-.012);
   }
   g.computeVertexNormals();mesh(root,g,snow,x0,2.995,z0);
 }
 if(!lite){
 // Отвод воды по задней кромке и муфты стояка.
 box(rear,iron,0,2.829,.111,2.532,.07,.111);
 box(rear,zinc,0,2.866,.163,2.56,.017,.026);
 cyl(rear,zinc,1.142,1.552,.108,.042,2.541,.042,12);
 for(const h of [.327,1.047,2.511,2.763]){
   cyl(rear,steel,1.142,h,.108,.051,.034,.051,12);
   box(rear,paint,1.142,h,.041,.118,.046,.083);screw(rear,1.203,h,.081,.011);
 }
 }
 // Рабочее место. Дисплей обращён к креслу, а не наружу.
 const station=p.station;
 const display=p.displayMount||group(station,-1.79,1.678,-.405);
 if(!p.displayMount)display.rotation.y=pi-.18;
 // Резервный режим для старого кэша и осмотра в расследовании.
 const screen=texture(lite?768:1280,lite?442:736,(c,w,h)=>{
   c.scale(w/256,h/144);
   c.fillStyle='#0a2939';c.fillRect(0,0,256,144);
   c.font='bold 47px Arial';c.fillStyle='#a5ffe9';c.fillText('КПП  01',34,88);
 });
 screen.anisotropy=lite?2:6;
 const panel=mesh(display,new T.PlaneGeometry(.631,.358),new T.MeshBasicMaterial({map:screen,toneMapped:false}),0,.007,.032);
 panel.castShadow=false;panel.userData.dynamic=true;
 const still=new Image();
 still.decoding='async';
 const detach=()=>{still.onload=null;screen.removeEventListener('dispose',detach);};
 screen.addEventListener('dispose',detach);
 still.onload=()=>{
   detach();
   const ctx=screen.image.getContext('2d');
   ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(still,0,0);
   screen.needsUpdate=true;k.invalidate?.();
 };
 still.src=new URL('./art/post-stills-'+(winter?'w':'s')+(lite?'-lite':'')+'.webp',import.meta.url).href;
 box(display,glow,-.278,-.18,.032,.021,.005,.003);
 box(station,iron,-1.78,1.309,-.578,.506,.031,.133);
 if(!lite)for(let j=0;j<3;j++)for(let i=0;i<12;i++)
   box(station,light,-2+j*.009+i*.038,1.329,-.609+j*.032,.031,.009,.023);
 const mug=group(station,-.541,1.288,-.523);
 const glaze=mat(winter?0x064951:0xe9ebdd,.075,.246);
 const nMug=lite?16:42;
 cyl(mug,glaze,0,.063,0,.054,.126,.046,nMug);
 cyl(mug,mat(0x371c12,0,.245),0,.126,0,.048,.0006,.048,nMug);
 mesh(mug,new T.TorusGeometry(.051,.0035,lite?4:8,nMug),white,0,.126,0).rotation.x=pi*.5;
 mesh(mug,new T.TorusGeometry(.034,.009,6,lite?12:26),glaze,.058,.07,0);
 if(!lite){
   for(const y of [.023,.028,.105])cyl(mug,brass,0,y,0,.0465+.064*y,.0025,.0465+.064*y,nMug);
   if(winter){
     const motif=group(mug,-.032,.065,.038);motif.rotation.y=-.693;
     for(let i=0;i<3;i++)box(motif,white,0,0,.001,.046,.002,.001).rotation.z=i*pi/3;
     for(let i=0;i<6;i++)for(const d of [-1,1]){
       const a=i*pi/3+d*.23;
       box(motif,white,.016*Math.cos(a),.016*Math.sin(a),.0014,.01,.0016,.001).rotation.z=a+d*.68;
     }
   }
 }
 box(root,paint,-1.359,2.504,-1.569,1.447,.101,.281);
 box(root,glow,-1.359,2.447,-1.569,1.377,.021,.231);
 for(const x of [-2.204,-.472]){
   box(station,iron,x,1.193,-.447,.052,.072,.401);
   box(station,zinc,x,1.189,-.325,.044,.034,.547).rotation.x=-.156;
 }
 return panel;
}
