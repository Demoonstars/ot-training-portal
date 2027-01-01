// Механика проходной. Координаты в метрах, лицевая сторона оборудования смотрит к +Z.
// Все маркировки и многослойная оптика используют один небольшой локальный атлас.
import {texture,random} from './volume-kit.js?v=3';

function graphics(lite){
 const size=lite?256:512,randomValue=random(17063);
 return texture(size,size,c=>{
   c.scale(size/512,size/512);
   c.fillStyle='#13222b';c.fillRect(0,0,512,512);
   const arc=(r,colour,width,a=0,b=2*Math.PI)=>{
     c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=colour;c.lineWidth=width;c.stroke();
   };
   // Лепестки диафрагмы, интерференционные кольца и тёмное поле зрачка.
   c.save();c.translate(120,120);
   const glass=c.createRadialGradient(-7,6,9,0,0,117);
   for(const [d,tint] of [[0,'#00030c'],[.46,'#05081a'],[.62,'#116883'],[.8,'#10344a'],[.91,'#02626c'],[1,'#0c1521']])glass.addColorStop(d,tint);
   c.fillStyle=glass;c.fillRect(-120,-120,240,240);
   for(let i=0;i<9;i++){
     c.rotate(2*Math.PI/9);
     const blade=c.createLinearGradient(22,0,58,18);
     blade.addColorStop(0,'#080f20');blade.addColorStop(.95,'#323d54');blade.addColorStop(1,'#63798c');
     c.beginPath();c.moveTo(27,-10);c.lineTo(27,10);c.lineTo(51,33);c.quadraticCurveTo(68,6,57,-19);
     c.closePath();c.fillStyle=blade;c.fill();
   }
   for(const [r,t,w] of [[29,'#171734',2],[60,'#03232d',3],[66,'#758bc9',1],[68,'#091830',2],
      [71,'#5ff6f078',2],[77,'#0c1432',4],[87,'#0f485e',7],[97,'#0c1620',10],[104,'#35535a',2],[110,'#090d13',3]])arc(r,t,w);
   arc(83,'#b1fdff',2,3.55,4.76);arc(77,'#87d8f6',1,3.78,4.88);arc(64,'#9154d7',2,.52,1.91);
   c.beginPath();c.arc(0,0,90,0,Math.PI*2);c.clip();c.rotate(-.53);
   const sky=c.createLinearGradient(0,-90,0,48);
   sky.addColorStop(0,'#86edf8c9');sky.addColorStop(.55,'#407acf31');sky.addColorStop(1,'#1d103000');
   c.fillStyle=sky;c.fillRect(-100,-100,200,112);
   c.fillStyle='#466bc472';c.beginPath();c.ellipse(32,-19,23,12,-.16,0,2*Math.PI);c.fill();
   c.fillStyle='#b295ff8c';c.beginPath();c.ellipse(-31,34,8,4,-.23,0,2*Math.PI);c.fill();c.restore();

   // Шлифованная металлическая бирка, серийный номер и рельефная кромка.
   const plate=c.createLinearGradient(252,12,479,145);
   for(const [p,col] of [[0,'#728491'],[.41,'#fcfff5'],[.67,'#9babb0'],[1,'#d7e5df']])plate.addColorStop(p,col);
   c.fillStyle=plate;c.fillRect(248,0,264,151);
   for(let i=0;i<200;i++){
     c.fillStyle=i%2?'#ffffff49':'#0b182614';c.fillRect(248+randomValue()*127,randomValue()*149,136,.95);
   }
   c.fillStyle='#142630';c.fillRect(258,10,244,51);
   c.font='bold 42px Arial';c.fillStyle='#f0f3f0';c.fillText('ПР-01',270,51);
   for(let x=416;x<480;x+=18){c.fillStyle='#e3a331';c.fillRect(x,16,10,40);}
   c.font='bold 20px Arial';c.fillStyle='#22303b';c.fillText('ПРИВОД СТРЕЛЫ',260,87);
   for(let x=259;x<494;){
     const w=1+Math.floor(randomValue()*5);c.fillRect(x,100,w,32);x+=w+2+Math.floor(randomValue()*4);
   }
   // Пиктограмма считывателя. Цвет не обозначает разрешение прохода.
   c.save();c.translate(75,328);c.rotate(-.19);
   c.strokeStyle='#e5fffb';c.lineWidth=7;c.strokeRect(-42,-30,84,60);
   c.fillStyle='#c2dfd8';c.fillRect(-40,-17,80,10);c.fillRect(-29,13,22,6);
   for(const r of [69,87,105])arc(r,'#7bead0',7,-.475,.475);
   c.restore();
   // Паспортная зона видеокамеры, мелкая перфорация в задней крышке.
   c.fillStyle='#cedde2';c.fillRect(230,260,282,110);
   c.fillStyle='#112531';c.fillRect(233,263,276,104);
   c.fillStyle='#e2f2ef';c.font='bold 53px Arial';c.fillText('К-01',253,322);
   c.fillStyle='#efaf38';c.fillRect(254,339,226,5);
   for(let i=0;i<7;i++){c.fillStyle='#8ba3ae';c.fillRect(398+13*i,284,7,33);}
   // Входная стрелка — матрица диодов в тёмной рамке.
   c.fillStyle='#081c1b';c.fillRect(252,156,256,99);
   for(let i=0;i<21;i++)for(let j=0;j<13;j++){
     const a=Math.abs(j-6);
     const on=(i>=5&&i<=15&&a===0)||(i>=10&&i<=15&&15-i===a);
     c.fillStyle=on?'#76ffce':'#143331';
     c.beginPath();c.arc(310+7*i,163+6.6*j,on?3.7:1.75,0,Math.PI*2);c.fill();
   }
   c.fillStyle='#546069';c.fillRect(0,393,512,119);
   for(let y=401;y<508;y+=9)for(let x=4+y%2*4;x<509;x+=10){
     c.fillStyle='#a5b2b7';c.fillRect(x,y+1,7,6);
     c.fillStyle='#11191d';c.fillRect(x,y,7,6);
   }
 });
}

export function instruments(k,p){
 const {root,box,mat,mesh,cyl,group,T,winter,lite,animate}=k;
 const {steel,iron,zinc,white,paint,rubber,snow,lens,orange,
   cam,mount,tripods,plate,coat,enamel,socket,heel,edgeGlow}=p;
 const pi=Math.PI;
 const atlas=graphics(lite),ink=mat(0xffffff,.25,.49,{map:atlas,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:lite?.25:.12});
 const clip=(g,u,v,w,h)=>{
   const uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(u+w*uv.getX(i))/512,1-(v+h*(1-uv.getY(i)))/512);
   return g;
 };
 const decal=(parent,x,y,z,w,h,rect)=>mesh(parent,clip(new T.PlaneGeometry(w,h),...rect),ink,x,y,z);
 const disk=(parent,m,x,y,z,r,d,n=12,r2=r)=>{
   const o=cyl(parent,m,x,y,z,r,d,r2,n);o.rotation.x=pi*.5;return o;
 };
 // Штампованные шайбы и оцинкованные головки со шлицем вместо одинаковых точек.
 const ring=new T.CircleGeometry(1,10);
 function screw(parent,x,y,z,r,angle){
   const washer=mesh(parent,ring,rubber,x,y,z+.0005);washer.scale.setScalar(1.37*r);
   disk(parent,steel,x,y,z+r*.28,r*.83,r*.51,6,r);
   box(parent,iron,x,y,z+r*.56,r*1.25,r*.193,r*.09).rotation.z=angle;
 }

 // Объектив. Под выпуклым стеклом — своя линзовая группа и тонкая просветляющая оправа.
 // Вынесенная консоль держит весь сектор панорамирования перед кромкой козырька.
 cam.position.z=.442;
 box(mount,iron,0,.087,.132,.066,.213,.063);
 box(mount,steel,0,.145,.284,.064,.053,.379);
 box(mount,iron,0,.115,.326,.047,.009,.219);
 cyl(mount,iron,0,.077,.442,.029,.132,.031,16);
 cyl(mount,zinc,0,.043,.442,.041,.016,.042,16);
 cyl(mount,iron,0,.178,.442,.027,.014,.028,12);
 cyl(mount,steel,0,.188,.442,.018,.011,.018,6);
 const iris=clip(new T.CircleGeometry(.0425,lite?20:48),3,3,234,234);
 const pos=iris.attributes.position;
 pos.setZ(0,.011);
 iris.computeVertexNormals();
 mesh(cam,iris,ink,0,0,.291);
 const annulus=(r,R,z,m,n=40)=>mesh(cam,new T.RingGeometry(r,R,lite?20:n),m,0,0,z);
 annulus(.042,.049,.289,iron);
 annulus(.049,.066,.2698,rubber);
 annulus(.066,.069,.2699,steel);
 if(!lite){
   annulus(.0422,.0436,.291,zinc);annulus(.0453,.0465,.2902,orange);
   annulus(.0616,.0629,.2707,zinc);
   // Посадочные места восьми ИК-диодов и микрорельеф на вращающейся оправе.
   for(let i=0;i<8;i++){
     const a=i*pi/4,x=.056*Math.cos(a),y=.056*Math.sin(a);
     disk(cam,iron,x,y,.2702,.0073,.0036,12,.0083);
     disk(cam,lens,x,y,.2765,.0039,.0029,10,.0045);
   }
   for(let i=0;i<40;i++){
     const a=(i+.5)*pi/20;
     box(cam,iron,.0488*Math.cos(a),.0488*Math.sin(a),.28,.0018,.0029,.019).rotation.z=a;
   }
   // Блик движется по внешней линзе вместе с поворотом камеры.
   const glint=group(cam);glint.userData.dynamic=true;
   const square=new T.PlaneGeometry(.0039,.0063);
   for(const x of [-.0023,.0023])mesh(glint,square,white,x,0,0);
   glint.rotation.z=-.42;
   animate(()=>{
     const x=-.014-.016*cam.rotation.y,y=.018-.017*cam.rotation.x;
     glint.position.set(x,y,.2915+.016*Math.sqrt(1-(x*x+y*y)/.001849));
   });
 }
 // Бленда, обжимной хомут, подшипник кронштейна, разъёмы и маркировка.
 box(cam,iron,0,.068,.297,.222,.008,.035);
 box(cam,steel,0,.073,.313,.224,.014,.003);
 box(cam,iron,0,-.077,-.004,.135,.009,.315);
 box(cam,rubber,0,0,.216,.148,.143,.013);
 box(cam,paint,0,0,.224,.144,.139,.01);
 for(const side of [-1,1]){
   const flank=group(cam,side*.1,0,0);flank.rotation.y=side*pi/2;
   box(flank,iron,-side*.044,.063,.006,.524,.029,.012);
   box(flank,zinc,-side*.044,.052,.007,.523,.003,.013);
   box(flank,zinc,-side*.143,-.006,.002,.013,.105,.004);
   box(flank,rubber,side*.187,-.006,.001,.012,.102,.003);
   decal(flank,-side*.062,-.007,.002,.123,.048,[235,264,272,99]);
   if(!lite){
     for(const z of [-.196,.035,.272])screw(flank,-side*z,.063,.012,.006,.77+z*2);
     for(const y of [-.054,.054])screw(cam,side*.061,y,.229,.0055,side*y*27);
     for(let j=0;j<6;j++)box(flank,steel,side*(.142-j*.022),-.006,.003,.005,.056,.005).rotation.y=-.37;
     screw(mount,side*.063,-.045,.047,.014,side*1.87);
   }
 }
 if(!lite){
   for(let i=0;i<12;i++)box(cam,zinc,0,-.083,-.132+.023*i,.128,.004,.006);
   disk(cam,iron,0,-.029,-.219,.025,.02);
   disk(cam,zinc,0,-.029,-.232,.017,.012,6);
   cyl(mount,steel,0,.108,.442,.036,.012,.038,18);
   box(mount,rubber,0,.194,.442,.026,.002,.004).rotation.y=.24;
   for(const side of [-1,1]){
     const ends=group(mount,side*.034,.134,.132);ends.rotation.y=side*pi/2;
     screw(ends,0,0,0,.012,.57);
     screw(ends,0,-.089,0,.012,-.24);
   }
 }

 // Стальные фермы под козырьком, торцевые отбортовки и подвесные светильники.
 const canopy=group(root,-3.81,2.405,-.404);
 for(const side of [-1,1]){
   const x=side*1.132;
   box(canopy,zinc,0,.063,.982*side,2.568,.033,.026);
   box(canopy,iron,0,-.056,.983*side,2.566,.03,.021);
   box(canopy,steel,side*1.283,.06,0,.015,.029,1.957);
   box(canopy,iron,x,-.101,.031,.127,.046,1.644);
   box(canopy,steel,x,-.256,.454,.047,.044,.669).rotation.x=-.506;
   box(canopy,steel,x,-.291,-.226,.047,.044,.919).rotation.x=.424;
   box(canopy,zinc,x,-.399,.197,.109,.144,.139);
   if(!lite){
     for(const z of [.575,-1.385]){
       const end=group(root,-3.81,2.405,z);if(z<0)end.rotation.y=pi;
       for(const y of [-.029,.026])screw(end,side*1.18,y,.008,.013,side*(2.5+y*27));
     }
     box(canopy,iron,x,-.477,.197,.106,.017,.138);
     screw(canopy,x,-.393,.267,.021,side*.4);
     for(const s of [-1,1]){
       cyl(canopy,iron,x+.073*s,-2.116,.267,.021,.014,.025,8);
       cyl(canopy,steel,x+.073*s,-2.104,.267,.017,.018,.017,6);
     }
   }
 }
 for(const x of [-4.334,-3.313]){
   box(root,iron,x,2.312,.101,.621,.035,.174);
   box(root,paint,x,2.406,.582,.393,.138,.016);
   decal(root,x,2.406,.591,.166,.126,[8,251,202,134]);
   if(!lite){
     for(const s of [-1,1]){
       box(root,zinc,x+s*.284,2.295,.101,.018,.041,.161);
       box(root,zinc,x,2.29,.101+s*.071,.568,.021,.009);
       screw(root,x+s*.173,2.408,.59,.009,s*.762);
       box(root,zinc,x+s*.407,2.406,.582,.024,.146,.016);
     }
     for(let i=0;i<8;i++)box(root,steel,x-.224+i*.064,2.278,.101,.005,.009,.149);
   }
 }
 if(!lite){
   for(let j=0;j<12;j++)box(canopy,iron,-1.15+j*.209,-.086,0,.013,.012,1.904);
   if(winter){
     // Мягкий край снежного наста с небольшими просветами над гирляндой.
     const edge=new T.PlaneGeometry(1,1,55,4),v=edge.attributes.position;
     const rand=random(824);
     for(let i=0;i<=55;i++){
       const x=2.479*(i/55-.5),f=(.64+.35*Math.sin(16*x)+rand()*.36)*Math.sin(pi*i/55);
       for(let j=0;j<=4;j++){
         const y=[.181,.175,.149,.106,.089][j],z=[.878,.966,.985,.99,.959][j];
         v.setXYZ(i+j*56,x,y+.012*rand()-.036*f*j/4,z+.019*f);
       }
     }
     edge.computeVertexNormals();mesh(canopy,edge,snow);
     for(let i=0;i<=30;i+=2){
       const x=-5.016+2.42*i/30,y=2.313-.082*Math.abs(Math.sin(i*pi/10));
       cyl(root,orange,x,y-.021,.596,.018,.012,.02,8);
     }
   }
 }

 // Считыватели и кожухи турникетов. С обратной стороны есть те же резиновые уплотнения.
 for(let i=0;i<3;i++){
   const x=-4.834+i*1.021;
   box(root,zinc,x,1.216,.073,.249,.016,.781);
   box(root,paint,x,.953,-.352,.176,.262,.011);
   decal(root,x,.959,-.359,.158,.134,[8,251,202,134]).rotation.y=pi;
   if(!lite){
     // Цикл разрешения прохода задаёт сама модель. Здесь сохраняется её индикация.
     decal(root,x,.968,.505,.228,.164,[313,157,133,96]).rotation.z=pi/2;
     for(const side of [-1,1])box(root,zinc,x+side*.083,.968,.504,.004,.224,.003);
     box(root,iron,x,.473,-.353,.16,.152,.009);
     decal(root,x,.473,-.359,.143,.126,[4,398,504,109]).rotation.y=pi;
     box(root,zinc,x,.562,-.358,.161,.017,.029).rotation.x=-.28;
     for(const side of [-1,1]){
       box(root,steel,x+side*.103,1.209,.067,.028,.004,.715);
       box(root,zinc,x+side*.089,1.289,.244,.004,.015,.248);
       box(root,iron,x+side*.116,.712,.318,.016,.949,.009);
       box(root,steel,x+side*.117,.712,.308,.015,.949,.009);
       screw(root,x+side*.057,.803,.501,.008,.54+i);
       for(const z of [-.333,.478]){
         cyl(root,zinc,x+.106*side,.244,z,.022,.01,.024,10);
         cyl(root,steel,x+.106*side,.256,z,.016,.014,.016,6);
       }
     }
     for(let j=0;j<4;j++)box(root,zinc,x,.325+.021*j,.506,.128,.004,.013).rotation.x=.29;
   }
 }
 if(!lite)for(const drum of tripods){
   const cap=group(drum,.045,0,0);cap.rotation.y=pi/2;
   disk(cap,steel,0,0,.002,.064,.008,24,.067);
   disk(cap,iron,0,0,.009,.046,.006,18,.05);
   disk(cap,zinc,0,0,.015,.028,.009,6);
   for(let i=0;i<3;i++){
     const a=i*2*pi/3+.16;
     screw(cap,-.054*Math.cos(a),-.054*Math.sin(a),.006,.005,i*.7);
     // Стальные муфты повторяют ход самого вала, включая покадровую перемотку.
     const spoke=group(drum);spoke.rotation.x=a;
     cyl(spoke,steel,.14,.001,.192,.032,.039,.037,12).rotation.z=pi/2;
     cyl(spoke,iron,.161,.001,.194,.034,.007,.034,12).rotation.z=pi/2;
     cyl(spoke,zinc,.591,0,.202,.024,.007,.024,10).rotation.z=pi/2;
   }
 }

 // Привод со стороны водителя. Сервисная дверца с уплотнением,
 // нержавеющей табличкой, петлями на пальцах и вентиляционной решёткой.
 const rear=group(root,.19,.76,-.906);rear.rotation.y=pi;
 box(rear,rubber,0,0,0,.228,.762,.007);
 box(rear,enamel,0,0,.005,.219,.751,.007);
 box(rear,iron,0,.113,.01,.188,.115,.005);
 decal(rear,0,.113,.013,.174,.098,[251,3,258,145]);
 box(rear,iron,0,-.146,.01,.169,.086,.005);
 decal(rear,0,-.146,.013,.158,.075,[6,396,497,111]);
 if(!lite){
   for(const s of [-1,1]){
     box(rear,orange,.11,s*.219,.011,.036,.122,.009);
     cyl(rear,iron,.118,s*.219,.022,.014,.116,.014,10);
     for(const y of [-.038,.038])cyl(rear,zinc,.118,s*.219+y,.022,.016,.036,.016,10);
     screw(rear,-.091,s*.306,.009,.009,s*1.22);
     box(rear,orange,0,s*.276-.018,.009,.175,.006,.003);
     const cover=group(root,.19+s*.144,.78,-.68);
     cover.rotation.y=s*pi/2;
     disk(cover,rubber,.132,-.068,.011,.028,.012,16);
     disk(cover,zinc,.132,-.068,.02,.023,.012,14,.026);
     box(cover,iron,.132,-.068,.027,.028,.005,.004).rotation.z=.62;
     for(const y of [-.215,.127]){
       cyl(cover,iron,-.164,y,.023,.012,.092,.012,10);
       cyl(cover,steel,-.164,y,.023,.013,.038,.013,10);
     }
     box(cover,orange,-.014,-.29,.007,.226,.003,.004);
   }
   for(let j=0;j<4;j++)box(rear,enamel,0,-.168+.019*j,.018,.168,.006,.017).rotation.x=.318;
   for(let i=0;i<7;i++)box(rear,orange,0,.266+.009*i,.009,.139,.004,.003);
   disk(rear,iron,-.074,-.028,.013,.023,.013,12);
   disk(rear,zinc,-.074,-.028,.021,.017,.009,10);
   box(rear,iron,-.074,-.028,.026,.004,.023,.002);
 }
 // Телескопический стык стрелы и задний канал световода.
 box(plate,iron,1.27,-.054,-.041,2.034,.012,.006);
 box(plate,edgeGlow,1.27,-.054,-.045,2.026,.006,.003);
 box(plate,zinc,1.164,.001,0,.031,.124,.086);
 if(!lite){
   for(const s of [-1,1]){
     box(plate,coat,1.164,0,s*.044,.021,.096,.003);
     for(const y of [-.029,.029]){
       disk(plate,iron,1.164,y,s*.046,.006,.004,6);
       disk(plate,steel,1.164,y,s*.049,.004,.003,6);
     }
     box(plate,zinc,2.305,.003,s*.041,.021,.11,.004);
     cyl(socket,steel,.124,.193,s*.083,.016,.018,.016,6);
     box(heel,zinc,0,-.016,s*.053,.081,.006,.004);
   }
   cyl(heel,iron,0,-.021,0,.04,.008,.04,14);
   box(socket,zinc,.124,.753,0,.092,.018,.119);
 }
}
