// Склад. Два самостоятельных пешеходных маршрута и третья траектория
// погрузчика. Все координаты зависят от времени, включая постановку стоп.
const limit=(u,n=1)=>Math.max(0,Math.min(n,u));
function ease(t,a,b){
  const u=limit((t-a)/(b-a));
  return u*u*(3-2*u);
}
// Интеграл разгона от покоя до постоянного хода.
function ramp(t,a,b){
  const u=limit((t-a)/(b-a));
  return (b-a)*u*u*u*(1-.5*u)+Math.max(t-b,0);
}
function moving(o){o.userData.dynamic=true;return o;}

// В локальных координатах человек идёт вдоль +X. Переносимый груз и
// перчатки связаны с плечевым поясом, стопы во время опоры стоят на полу.
function worker(k,parent,parcel){
  const {group,cyl,ball,box,shadow,mat,lite}=k;
  const scale=parcel?.68:.65;
  const actor=moving(group(parent)),torso=moving(group(actor)),head=moving(group(torso,.025,.62,0));
  actor.scale.setScalar(scale);
  const textile=mat(parcel?0x22334b:0x344351,.01,.89),cuff=0x172636;
  const skin=mat(parcel?0xc88963:0xab684c,0,.8),boot=0x171d24,hair=0x33231f;
  const vest=mat(parcel?0xff6419:0xccda25,0,.78);
  const band=mat(0xe4ebe2,.29,.34),hat=mat(parcel?0xffbf22:0xf3eddf,.02,.31);
  const r=lite?0:.016;
  shadow(actor,0,.004,0,.93,.87,.61);
  // Жилет с двумя световозвращающими поясами и плечевыми лентами.
  ball(torso,textile,0,.028,0,.147,.152,.191);
  const chest=cyl(torso,vest,0,.31,0,.227,.486,.198,16);
  chest.scale.x*=.675;
  for(const [y,radius] of [[.155,.207],[.242,.212],[.07,.201]]){
    const trim=cyl(torso,y===.07?cuff:band,0,y,0,radius,y===.07?.024:.036,radius,16);
    trim.scale.x*=.676;
  }
  ball(torso,vest,0,.501,0,.144,.105,.23);
  for(const side of [-1,1]){
    for(const dir of [-1,1]){
      box(torso,band,dir*.131,.402,.084*side,.019,.286,.041).rotation.z=-dir*.056;
    }
    box(torso,band,0,.568,.084*side,.23,.023,.042,r);
  }
  box(torso,cuff,.146,.32,0,.012,.51,.015);
  if(!lite){
    box(torso,cuff,-.15,.42,0,.006,.081,.139,.002);
    for(const side of [-1,1])box(torso,vest,-.155,.42,side*.022,.006,.05,.009);
  }
  cyl(torso,skin,.019,.622,0,.068,.141,.073,12);
  cyl(torso,cuff,0,.58,0,.109,.066,.123,14).scale.x*=.87;
  // Лицо, затылок, окантовка каски и козырёк.
  ball(head,skin,.014,.134,0,.111,.144,.092);
  ball(head,skin,.052,.059,0,.072,.062,.074);
  ball(head,hair,-.029,.146,0,.097,.124,.095);
  ball(head,skin,.123,.114,0,.023,.032,.018);
  ball(head,hair,.121,.067,0,.005,.005,.024);
  for(const s of [-1,1]){
    ball(head,skin,.004,.109,s*.092,.023,.035,.015);
    ball(head,hair,.118,.145,s*.033,.008,.008,.006);
    if(!lite){
      ball(head,hair,.111,.163,s*.034,.007,.005,.024);
      box(head,cuff,.049,.079,s*.079,.012,.162,.006).rotation.z=.28;
    }
  }
  ball(head,hat,0,.21,0,.142,.123,.125);
  ball(head,hat,.024,.201,0,.177,.019,.138);
  ball(head,hat,.014,.245,0,.114,.095,.03);
  ball(head,cuff,-.028,.187,0,.103,.015,.119);
  if(parcel){
    const load=group(torso,.36,.25,0);
    const kraft=mat(0xb97e42,.01,.82),tape=mat(0xe2af68,.09,.38);
    box(load,kraft,0,0,0,.409,.321,.426,.006);
    box(load,tape,0,.161,0,.056,.004,.425);
    box(load,0x68401c,0,.164,0,.004,.002,.421);
    for(const s of [-1,1]){
      box(load,tape,0,.093,.213*s,.056,.135,.004);
      box(load,0xf6edd8,.113,.057,.214*s,.121,.099,.003);
      if(!lite)for(let j=0;j<12;j++){
        box(load,0x292f33,.069+.008*j,.042,.216*s,j%3?.002:.005,.038,.002);
      }
    }
  }
  const arms=[],legs=[];
  for(const s of [-1,1]){
    const arm=parcel?group(torso,0,.499,.22*s):moving(group(torso,0,.499,.22*s));
    arms.push(arm);
    const fore=group(arm,.006,-.317,.026*s);
    fore.rotation.z=parcel?1.56:.38;
    ball(arm,textile,0,0,0,.089,.092,.081);
    cyl(arm,textile,0,-.157,.013*s,.081,.309,.062,12).rotation.x=-s*.082;
    ball(arm,textile,0,-.312,.026*s,.064,.071,.066);
    cyl(fore,textile,0,-.118,0,.067,.235,.047,12);
    cyl(fore,cuff,0,-.244,0,.046,.048,.045,12);
    cyl(fore,band,0,-.186,0,.057,.027,.055,12);
    ball(fore,cuff,0,-.321,0,.064,.091,.042);
    ball(fore,cuff,.046,-.303,-.012*s,.036,.055,.024);
    if(!lite)for(let j=0;j<4;j++)ball(fore,boot,-.049+.024*j,-.386,0,.014,.045,.03);
    const leg=moving(group(actor)),thigh=moving(group(leg)),shin=moving(group(leg)),foot=moving(group(actor));
    cyl(thigh,textile,0,-.211,0,.108,.438,.081,12);
    ball(thigh,textile,0,-.024,0,.098,.098,.101);
    box(thigh,cuff,-.012,-.24,s*.083,.13,.138,.029,r);
    box(thigh,textile,-.012,-.193,s*.103,.137,.04,.019,r);
    ball(shin,textile,0,0,0,.087,.089,.084);
    cyl(shin,textile,0,-.189,0,.081,.393,.065,12);
    cyl(shin,band,0,-.256,0,.074,.036,.073,12);
    cyl(shin,cuff,0,-.357,0,.075,.046,.074,12);
    ball(foot,boot,.053,-.038,0,.147,.064,.07);
    cyl(foot,boot,0,.002,0,.068,.127,.073,12);
    box(foot,boot,.047,-.086,0,.298,.047,.145,.019);
    if(!lite){
      box(foot,0x40464b,.048,-.061,0,.294,.012,.144,.005);
      for(let j=0;j<3;j++)box(foot,0x545e68,.068+j*.021,.024-j*.007,0,.009,.01,.082);
    }
    const contact=moving(group(actor));
    shadow(contact,.052,.003,0,.494,.346,.88);
    legs.push({leg,thigh,shin,foot,contact,s});
  }
  // Одно покрытие в экономном режиме. После batch на каждый сустав
  // приходится один вызов отрисовки, цвет деталей хранится в вершинах.
  if(lite){
    const matte=mat(0xffffff,.07,.63,{vertexColors:true});
    actor.traverse(o=>{
      if(!o.isMesh||o.material.transparent)return;
      const g=o.geometry.clone(),rgb=new Float32Array(3*g.attributes.position.count);
      for(let j=0;j<rgb.length;j+=3)o.material.color.toArray(rgb,j);
      g.setAttribute('color',new k.T.BufferAttribute(rgb,3));o.geometry=g;o.material=matte;
    });
  }
  // q — фаза прохода в шагах, последний такт сводит ноги.
  function walk(t,x,z,yaw,q,n,stride,turn,gaze,tilt,lean,steps=0,shift=0){
    const phase=limit(q,n+1);
    const path=phase<1?.5*phase**2:phase>n?n-.5*(n+1-phase)**2:phase-.5;
    const dx=stride*path;
    actor.position.set(x+dx*Math.cos(yaw),0,z-dx*Math.sin(yaw)-shift);
    actor.rotation.y=yaw+turn;
    const wave=Math.sin(Math.PI*(phase+steps));
    const height=.955-.032*(1-wave*wave)*limit(Math.min(phase,n+1-phase))-.024*Math.abs(lean);
    torso.position.set(0,height,.021*wave);
    torso.rotation.set(-.022*wave,.049*wave,-.042-.009*Math.sin(2.5*t)-.098*lean);
    head.rotation.set(.013*Math.sin(2.51*t),gaze+.025*Math.sin(1.33*t),tilt+.015*Math.cos(2*t),'YXZ');
    for(let i=0;i<2;i++){
      const {leg,thigh,shin,foot,contact,s}=legs[i];
      if(!parcel)arms[i].rotation.z=-.143+s*.59*wave;
      const start=Math.floor((phase-i)/2)*2+i;
      const u=limit(phase-start);
      let lift=Math.sin(Math.PI*u);
      const a=limit(start-1,n),b=limit(start+1,n);
      let toe=(a+(b-a)*ease(u,0,1)-path)*stride/scale,dz=0;
      let swivel=0;
      if(steps>0){
        // На развороте переносим по одной ноге. Положение опорного
        // ботинка рассчитывается до поворота таза в системе пола.
        const from=Math.floor((steps-i)/2)*2+i;
        const f=limit(steps-from);
        const k=from-1+2*ease(f,0,1);
        const r=limit(k,4)/4;
        const count=steps>4?4:steps;
        const diff=r-count/4;
        swivel=Math.PI*diff;
        toe=.112*s*Math.sin(swivel)+Math.sin(turn)*.48*diff/scale;
        dz=.112*s*(Math.cos(swivel)-1)-Math.cos(turn)*.48*diff/scale;
        lift=.78*Math.sin(Math.PI*f);
      }
      const y=.111+lift*lift*.115;
      foot.position.set(toe,y,.112*s+dz);
      foot.rotation.set(0,swivel,-.26*lift*Math.sin(Math.PI*2*u),'YXZ');
      contact.position.x=toe;contact.position.z=.112*s+dz;contact.rotation.y=swivel;
      contact.scale.setScalar(1-.47*lift*lift);
      // Обратная кинематика колена: две равные секции между тазом и ботинком.
      const dy=Math.hypot(height-y,dz),len=Math.hypot(toe,dy);
      const a1=Math.atan2(toe,dy),bend=Math.acos(Math.min(1,len/.855));
      const size=Math.max(.855,len)*.5;
      leg.position.set(0,height,s*.112);leg.rotation.x=-Math.atan2(dz,height-y);
      thigh.rotation.z=a1+bend;
      shin.position.set(size*Math.sin(a1+bend),-size*Math.cos(a1+bend),0);
      shin.rotation.z=a1-bend;
      thigh.scale.y=shin.scale.y=size/.4275;
    }
  }
  return {actor,walk};
}

export function buildReplay(k,preset,exhibit){
  const scene=moving(k.group(k.root,0,.026,0));
  const packer=worker(k,scene,true),next=worker(k,scene,false);
  const yaw=-1.093,scale=.66;
  scene.visible=false;
  function sample(t){
    if(!scene.visible){exhibit.resolve(false);scene.visible=true;}
    const steps=5*limit((t-5.08)/2.43),turn=limit(steps/4),spot=ease(t,9.25,9.79);
    const surprise=ease(t,9.62,10.06)-ease(t,10.08,10.72);
    const check=ease(t,13.07,14.61);
    const gaze=.54*ease(t,3.54,4.52)+.28*ease(t,4.72,5.46)-.82*ease(t,5.5,6.9)
      -.83*spot+.42*ease(t,10.03,11.38)+.71*check;
    const tilt=-.21*(ease(t,3.01,4.14)-ease(t,5.37,6.84))+.12*spot-.18*check;
    if(t<7.51){
      packer.walk(t,-3.22,1.58,0,t*11/4.55,10,.33,Math.PI*turn,
        gaze,tilt,.47*(ease(t,3.53,4.28)-ease(t,4.29,4.82)),steps,.48*turn);
    }else{
      packer.walk(t,.08,1.1,Math.PI,(t-7.51)*6/2.72,5,.304,-.73*ease(t,10.23,11.6),
        gaze,tilt,.84*surprise);
    }
    next.walk(t,-4.65,1.85,0,(t-11.97)*7/3.94,6,.297,0,
      .35*ease(t,13.34,15.87),.105*ease(t,13.95,15.92),0);
    // Водитель замечает выход из-за штабеля. Замедление начинается после
    // поворота головы и нажатия педали, заканчивается до линии пешехода.
    const drive=.508*(ramp(t,8.13,8.85)-ramp(t,9.8,10.7));
    const brake=ease(t,9.49,9.92);
    const inertia=-.068*(ease(t,9.84,10.34)-ease(t,10.35,10.78))
      +.022*(ease(t,10.64,10.91)-ease(t,10.93,11.24));
    const look=-.162*ease(t,8.85,9.36)+.11*ease(t,9.4,10.09)+.123*check;
    preset.replayRig(t,-2.53+drive*Math.cos(yaw),-1.715-drive*Math.sin(yaw),yaw,scale,drive,
      look,.47*spot,{brake,inertia,vibration:.002*Math.sin(drive*33)});
  }
  function view(t){
    const arrive=ease(t,0,4.41),sight=ease(t,4.25,7.51);
    const stop=ease(t,7.38,9.79),wide=ease(t,11.31,16);
    const pull=ease(t,8.18,9.86);
    return {
      target:[-1.52+1.329*arrive+.124*sight-1.518*stop-.312*wide,
        .816-.152*arrive+.187*sight-.169*stop+.094*wide,
        .617+.818*arrive-.385*sight-.693*pull+.326*wide],
      distance:6.24-3.363*arrive-.628*sight+2.603*pull+1.733*wide,
      azimuth:.12-.833*arrive-1.697*sight+1.235*stop+.648*wide,
      elevation:.503-.21*arrive-.083*sight+.529*stop-.134*wide
    };
  }
  function hide(){
    scene.visible=false;
    preset.cycle.sample(-1);
  }
  return {sample,view,hide};
}
