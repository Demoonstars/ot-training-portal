// Проходная. Локальная ось +Z направлена по ходу фургона. Время в секундах,
// все положения вычисляются от начала записи, в том числе при перемотке.
const unit=x=>Math.max(0,Math.min(1,x));
function ease(x){x=unit(x);return x*x*(3-2*x);}
function travel(x,r=.14){
 x=unit(x);
 return (x<r?x*x/(2*r):x>1-r?1-r-(1-x)**2/(2*r):x-r/2)/(1-r);
}
function moving(k,parent,...xyz){
 const g=k.group(parent,...xyz);g.userData.dynamic=true;return g;
}

function van(k,stage){
 const {T,box,cyl,ball,mat,mesh,shadow,lamp,winter,lite}=k;
 const black=0x17202b,chrome=mat(0xa6b8bf,.64,.34),paint=mat(0x075a89,.38,.27);
 const white=0xe0e8e8,amber=0xf58a14,snow=0xf2f9ff;
 const glass=mat(0x3c6175,.32,.13,{transparent:true,opacity:.43,depthWrite:false});
 const light=mat(0xffefd7,.12,.17,{emissive:0xffe6aa,emissiveIntensity:2});
 // Продолжение подъездного пути за пределами исходного основания.
 box(stage,black,1.30,-.138,-4.88,2.52,.245,3.16);
 box(stage,0x434b54,1.30,.001,-4.88,2.52,.033,3.16);
 const van=moving(k,stage,1.345,.0175,0),body=moving(k,van);
 shadow(van,0,0,-1.748,2.68,5.68,.78);
 box(van,black,0,.39,-1.81,1.198,.25,3.374);
 const wheels=[];
 for(const side of [-1,1]){
   box(stage,0xfff0cc,1.30+side*1.14,.02,-4.88,.047,.004,3.16);
   box(stage,winter?snow:chrome,1.30+side*1.232,.057,-4.88,.072,.089,3.16);
   box(van,chrome,.687*side,.415,-1.668,.072,.147,1.21);
   for(const z of [-.61,-2.769]){
     const w=moving(k,van,side*.664,.306,z);wheels.push(w);
     const disc=(m,x,r,width,n=24)=>cyl(w,m,x*side,0,0,r,width,r,n).rotation.z=Math.PI/2;
     disc(black,0,.306,.193);disc(chrome,.099,.185,.021);disc(black,.112,.128,.018);
     disc(chrome,.132,.076,.058,8);
     for(let i=0;i<6;i++)box(w,chrome,.121*side,.107*Math.sin(i*Math.PI/3),.107*Math.cos(i*Math.PI/3),.025,.049,.093).rotation.x=-i*Math.PI/3;
     shadow(van,side*.666,0,z,.62,.86,.69);
   }
 }
 // Изотермическая будка с окантовкой, габаритными фонарями и фальцами.
 box(body,white,0,1.444,-2.372,1.58,1.589,2.244,.031);
 box(body,winter?snow:chrome,0,2.257,-2.372,1.59,.05,2.25,.021);
 for(const side of [-1,1]){
   for(const y of [.683,2.209])box(body,chrome,.794*side,y,-2.369,.025,.048,2.217);
   box(body,paint,.793*side,1.128,-2.372,.013,.225,2.228);
   if(!lite)for(let i=0;i<16;i++)box(body,white,.794*side,1.679,-1.378-i*.134,.014,.865,.022);
   for(const z of [-1.283,-3.465]){
     box(body,chrome,.788*side,1.433,z,.046,1.59,.063);
     box(body,amber,.814*side,.759,z,.023,.064,.071);
   }
   box(body,0xb72014,.62*side,.516,-3.502,.25,.123,.052);
 }
 // Кабина с углублёнными окнами. Верх стекла отнесён к стойкам крыши.
 box(body,paint,0,.856,-.606,1.557,.472,1.153,.076);
 box(body,paint,0,1.451,-1.124,1.522,.898,.128,.06);
 box(body,paint,0,1.94,-.682,1.556,.138,1.035,.059);
 if(winter)box(body,snow,0,2.012,-.68,1.454,.045,.93,.022);
 box(body,black,0,1.126,-.345,1.498,.121,.489,.048);
 box(body,glass,0,1.501,-.149,1.424,.784,.018).rotation.x=-.176;
 box(body,black,0,.815,-.017,.947,.362,.063,.029);
 for(let i=0;i<4;i++)box(body,chrome,0,.71+i*.062,.023,.85,.017,.024);
 box(body,black,0,.447,-.088,1.591,.264,.217,.062);
 box(body,chrome,0,.488,.029,.603,.127,.014);
 box(body,black,0,.454,.034,.341,.036,.014);
 // Приборная панель скрывает ноги, руки лежат на ободе руля.
 const fabric=0x284058,skin=0xc18463;
 for(const x of [-.365,.365]){
   box(body,black,x,1.3,-.933,.437,.54,.144,.048);
   box(body,black,x,1.594,-.933,.266,.189,.128,.045);
 }
 box(body,black,.365,1.17,-.41,.481,.173,.317,.082);
 box(body,fabric,.365,1.271,-.783,.365,.346,.225,.079);
 cyl(body,skin,.365,1.449,-.732,.064,.142,.072,12);
 cyl(body,black,.365,1.425,-.732,.112,.067,.137,12);
 const driver=moving(k,body,.365,1.557,-.711);
 ball(driver,skin,0,0,0,.099,.128,.108);
 ball(driver,skin,0,-.045,.041,.082,.084,.077);
 ball(driver,skin,0,-.022,.111,.019,.027,.02);
 ball(driver,black,0,.071,-.023,.108,.073,.118);
 for(const x of [-.037,.037]){
   ball(driver,black,x,.009,.101,.013,.008,.009);
   box(driver,black,x,.026,.1,.047,.006,.009);
 }
 box(driver,0x823933,0,-.069,.115,.049,.008,.006);
 const ring=k.group(body,.365,1.316,-.48);ring.rotation.x=-.42;
 mesh(ring,new T.TorusGeometry(.164,.019,5,20),black);
 box(ring,black,0,0,0,.316,.025,.023);
 box(ring,black,0,-.078,0,.026,.158,.024);
 ball(ring,chrome,0,0,0,.046);
 for(const s of [-1,1]){
   const x=.365+.186*s;
   box(body,amber,.365+.113*s,1.284,-.658,.067,.289,.016);
   ball(body,fabric,x,1.334,-.747,.077,.098,.081);
   cyl(body,fabric,x,1.263,-.705,.074,.189,.066,10).rotation.x=-.49;
   cyl(body,fabric,x,1.274,-.574,.061,.266,.044,10).rotation.x=.873;
   ball(body,skin,.365+.148*s,1.372,-.501,.044,.058,.044);
 }
 const beam=new T.MeshBasicMaterial({map:k.dot,transparent:true,color:0xffdb94,opacity:winter?.45:.27,blending:T.AdditiveBlending,depthWrite:false});
 for(const s of [-1,1]){
   box(body,black,.731*s,1.494,-.148,.082,.83,.08,.019).rotation.x=-.176;
   box(body,paint,.743*s,1.495,-.984,.061,.803,.096);
   box(body,glass,.745*s,1.509,-.591,.016,.721,.696);
   box(body,black,.771*s,1.141,-.582,.036,.047,.895);
   box(body,black,.779*s,.974,-.907,.023,.043,.167);
   box(body,black,.837*s,1.389,-.274,.247,.037,.048);
   box(body,black,.939*s,1.505,-.269,.107,.296,.147,.05);
   box(body,chrome,.94*s,1.5,-.35,.082,.253,.023);
   box(body,black,.615*s,.799,-.036,.259,.202,.078,.035);
   box(body,light,.596*s,.805,.01,.17,.109,.024,.012);
   box(body,amber,.708*s,.805,.009,.041,.117,.023);
   lamp(body,.594*s,.805,.069,0xffdea6,.458);
   const patch=mesh(van,new T.PlaneGeometry(1.09,2.13),beam,.566*s,.013,1.048);
   patch.rotation.x=-Math.PI*.5;
   if(!lite){
     box(body,black,.346*s,1.238,-.074,.588,.019,.021).rotation.z=.085;
     box(body,chrome,.332*s,1.923,-.157,.143,.044,.037);
     box(body,amber,.664*s,1.928,-.157,.124,.046,.039);
   }
 }
 return t=>{
   // Между первым торможением и началом проезда стрела успевает подняться.
   const approach=travel((t-2.92)/3.48,.24),pass=travel((t-7.31)/5.04,.21);
   const run=1.48*approach+1.91*pass;
   van.position.z=-2.612+run;
   for(const wheel of wheels)wheel.rotation.x=run/.306;
   body.rotation.x=.013*(Math.sin(Math.PI*unit((t-5.69)/.97))+Math.sin(Math.PI*unit((t-11.31)/1.28)))-.004*Math.sin(pass*Math.PI);
   driver.rotation.y=-.83*ease((t-9.08)/2.16);
   driver.rotation.x=.033*Math.sin(t*1.52)+4*body.rotation.x;
 };
}

function walker(k,stage,lead){
 const {cyl,box,ball,winter,lite,shadow}=k;
 const root=moving(k,stage,0,.115,0);
 const hi=lead?0xff6812:0xb8dc25,dark=lead?0x183048:0x264457;
 const reflect=0xe5efeb,shoe=0x171f29,skin=lead?0xc68a62:0xd9a07c;
 const hair=lead?0x422c23:0x755548,helmet=lead?0xffbf22:0xf5f3e7;
 const hips=moving(k,root),torso=moving(k,hips),head=moving(k,torso,0,.736,.017);
 const height=lead?1:.956,bulk=winter?1.086:1;
 root.scale.setScalar(height);torso.scale.set(bulk,1,bulk);
 shadow(root,0,.002,0,.927,1.04,.61);
 // Радиусы на уровне талии, плеч и шеи различны. Полосы огибают ткань.
 function jacket(m,y,h,top,bottom){
   const ring=cyl(torso,m,0,y,0,top,h,bottom,14);ring.scale.z*=.65;
 }
 jacket(dark,.036,.24,.188,.201);
 jacket(hi,.287,.444,.228,.186);
 jacket(reflect,.171,.043,.203,.198);
 jacket(reflect,.365,.047,.221,.216);
 jacket(hi,.545,.091,.13,.226);
 jacket(dark,.592,.073,.109,.128);
 box(torso,dark,0,.289,.144,.012,.445,.012).rotation.x=.057;
 if(!lite){
   for(const s of [-1,1]){
     box(torso,reflect,s*.113,.442,.129,.039,.159,.014).rotation.y=s*.37;
     box(torso,reflect,s*.113,.442,-.129,.039,.159,.014).rotation.y=-s*.37;
   }
   box(torso,dark,.089,.286,.136,.075,.084,.013).rotation.y=.24;
   box(torso,reflect,.09,.289,.145,.055,.048,.009).rotation.y=.24;
 }
 cyl(torso,skin,0,.644,0,.064,.156,.068,10);
 ball(head,skin,0,.008,0,.092,.128,.099);
 ball(head,skin,0,-.041,.033,.076,.085,.077);
 ball(head,hair,0,.025,-.042,.098,.112,.077);
 if(lead)ball(head,hair,0,-.082,.041,.074,.052,.074);
 ball(head,skin,0,-.018,.102,.016,.026,.023);
 for(const s of [-1,1]){
   ball(head,skin,.091*s,-.013,-.012,.018,.032,.019);
   ball(head,shoe,.033*s,.01,.093,.012,.007,.008);
   if(!lite)box(head,hair,.036*s,.029,.094,.038,.007,.009).rotation.z=s*.103;
 }
 if(winter)ball(head,dark,0,.049,-.032,.103,.101,.099);
 ball(head,helmet,0,.093,-.012,.117,.086,.128);
 ball(head,helmet,0,.063,.022,.126,.016,.153);
 box(head,helmet,0,.169,-.018,.035,.021,.131,.009);
 const limbs=[];
 for(const side of [-1,1]){
   const thigh=moving(k,hips,.106*side,0,0),shin=moving(k,thigh,0,-.424,0);
   const foot=moving(k,shin,0,-.424,0);
   cyl(thigh,dark,0,-.193,0,.101,.436,.079,10);
   ball(thigh,dark,0,-.399,0,.08,.105,.084);
   cyl(shin,dark,0,-.205,0,.079,.423,.064,10);
   cyl(shin,reflect,0,-.279,0,.072,.036,.071,10);
   box(foot,shoe,0,-.044,.056,.145,.104,.272,.038);
   cyl(foot,shoe,0,.018,0,.069,.129,.072,10);
   if(!lite)box(foot,0x35383b,0,-.088,.058,.146,.018,.266);
   const arm=moving(k,torso,side*.222,.497,0),elbow=moving(k,arm,0,-.293,0);
   ball(arm,hi,0,0,0,.075,.078,.083);
   cyl(arm,hi,0,-.139,0,.077,.29,.059,10);
   cyl(arm,reflect,0,-.181,0,.069,.041,.066,10);
   ball(arm,dark,0,-.29,0,.06,.062,.062);
   cyl(elbow,dark,0,-.119,0,.062,.251,.041,10);
   cyl(elbow,hi,0,-.203,0,.052,.044,.048,10);
   ball(elbow,winter?shoe:skin,0,-.295,.009,.038,.079,.053);
   ball(elbow,winter?shoe:skin,-side*.031,-.283,.048,.025,.039,.02);
   limbs.push({side,thigh,shin,foot,arm,elbow});
 }
 const [ax,az,bx,bz,cx,cz]=lead?[-3.72,1.535,-1.215,1.864,-.787,.842]:[-4.524,2.079,-1.984,2.057,-1.777,1.171];
 const aYaw=Math.atan2(bx-ax,bz-az),bYaw=Math.atan2(cx-bx,cz-bz);
 return t=>{
   const u=t-(lead?0:.311),s=travel((u-.176)/3.656),v=travel((u-8.173)/3.37);
   const turn=ease((u-7.351)/1.253),look=ease((u-10.56)/1.359);
   root.position.x=ax+(bx-ax)*s+(cx-bx)*v;
   root.position.z=az+(bz-az)*s+(cz-bz)*v;
   root.rotation.y=aYaw+(bYaw-aYaw)*turn-(lead?.384:.479)*look;
   const steps=v>0?5:8,path=v>0?v:s;
   const stride=(v>0?Math.hypot(cx-bx,cz-bz):Math.hypot(bx-ax,bz-az))/(steps-1)/height;
   const phase=path*steps,i=Math.min(steps-1,Math.floor(phase)),f=phase-i;
   const swing=Math.sin(Math.PI*f)**2,active=ease(phase*2)*ease((steps-phase)*2);
   // Высота таза следует за опорной ногой, в покое колени почти распрямлены.
   const from=Math.max(0,i-1),to=Math.min(steps-1,i+1);
   const planted=(i-path*(steps-1))*stride;
   const raised=(from+(to-from)*ease(f)-path*(steps-1))*stride;
   hips.position.y=.097+Math.min(Math.sqrt(.843**2-planted**2),Math.sqrt(.843**2-raised**2)+.084*swing);
   hips.position.x=.019*active*Math.sin(phase*Math.PI);
   torso.rotation.x=.066*active-.046*look+.006*Math.sin(u*2.7);
   torso.rotation.y=.108*Math.sin(phase*Math.PI)*active+(lead?.079:-.184)*look;
   head.rotation.y=.409*(ease((u-2.612)/.684)-ease((u-3.953)/.864))+.476*(ease((u-6.64)/1.02)-turn)-(lead?.55:.27)*look+.061*Math.sin(u*2.24);
   head.rotation.x=.127*(ease((u-3.351)/.7)-ease((u-5.73)/.716))-.058*look;
   for(const {side,thigh,shin,foot,arm,elbow} of limbs){
     // Чередуем неподвижную опорную стопу и маховую. Колено решаем от
     // текущего положения пятки, включая укороченные первый и последний шаг.
     const lifts=(i%2===0)===(side>0);
     const z=lifts?raised:planted;
     const dy=hips.position.y-.097-(lifts?.084*swing:0);
     const bend=Math.acos(unit(Math.hypot(dy,z)/.848));
     thigh.rotation.x=-Math.atan2(z,dy)-bend;
     shin.rotation.x=2*bend;
     foot.rotation.x=-thigh.rotation.x-shin.rotation.x+(lifts?.119*Math.sin(2*Math.PI*f):0);
     const signal=lead&&side===1?ease((u-10.574)/1.066)-.124*ease((u-14.51)/1.35):0;
     const wave=lead&&side===-1?ease((u-5.67)/.79)-ease((u-6.64)/.85):0;
     arm.rotation.z=side*(.099+1.146*signal+.68*wave);
     arm.rotation.x=.172+1.23*z-1.16*wave;
     elbow.rotation.z=side*.516*signal;
     elbow.rotation.x=-.387-.146*active-.186*signal-1.01*wave;
   }
 };
}

// Однотонные детали каждого сустава сводим в одну отрисовку при batch().
// Геометрии из общего кэша макета не меняются.
function palette(k,stage){
 const material=k.mat(0xffffff,.1,.55,{vertexColors:true}),geos=new Map();
 stage.traverse(o=>{
   const m=o.material;
   if(!o.isMesh||m?.metalness!==.1||m.roughness!==.55||m.transparent)return;
   const key=o.geometry.id+':'+m.id;
   if(!geos.has(key)){
     const g=o.geometry.clone(),rgb=new Float32Array(g.attributes.position.count*3);
     for(let i=0;i<rgb.length;i+=3)m.color.toArray(rgb,i);
     g.setAttribute('color',new k.T.BufferAttribute(rgb,3));geos.set(key,g);
   }
   o.geometry=geos.get(key);o.material=material;
 });
}

export function buildReplay(k,preset,exhibit){
 const stage=moving(k,k.root);stage.visible=false;
 const truck=van(k,stage),first=walker(k,stage,true),second=walker(k,stage,false);
 palette(k,stage);
 function sample(t){
   if(!stage.visible)exhibit.resolve(false);
   stage.visible=true;
   preset.cycle.sample(Math.max(0,Math.min(5,t-3.41)));
   truck(t);first(t);second(t);
 }
 function hide(){stage.visible=false;preset.cycle.sample(5);}
 function view(t){
   const a=ease(t/4.44),b=ease((t-3.2)/4.99),c=ease((t-7.96)/6.92);
   return {
     target:[-2.351+1.52*a+.988*b-.234*c,1.069+.146*b-.192*c,1.24-.4*a-.812*b+.988*c],
     distance:6.65+.843*a+.756*b-2.246*c,
     azimuth:-.13-.366*a+.266*b-.358*c,elevation:.419+.041*a-.083*b+.146*c
   };
 }
 return {sample,view,hide};
}
