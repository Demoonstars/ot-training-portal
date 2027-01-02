// Общие часы для колёс, проверки пропуска и привода. Никакой зависимости от числа кадров.
export const duration=18;
export const stages=[
 [0,'Сотрудник подходит к проходной'],
 [2.94,'Сотрудник подносит пропуск'],
 [5.51,'Створка открывается'],
 [6.53,'Сотрудник проходит турникет'],
 [7.84,'Задние колёса на неровности'],
 [8.79,'Остановка у шлагбаума'],
 [9.58,'Охранник проверяет проезд'],
 [11.09,'Стрела поднимается'],
 [13.66,'Автомобиль проезжает под стрелой'],
 [16.12,'Остановка перед переходом']
];
const unit=x=>Math.min(1,Math.max(0,x));
const curve=x=>{const f=unit(x);return f*f*(3-2*f);};
const ramp=(t,start,end)=>curve((t-start)/(end-start));
export function movement(t){
 const a=unit((t-5.29)/4.19),b=unit((t-13.66)/4.05);
 const z=-7.19+4.09*curve(a)+2.02*curve(b);
 const speed=6*(4.09*a*(1-a)/4.19+2.02*b*(1-b)/4.05);
 const braking=ramp(t,7.54,8.55)-ramp(t,13.21,13.68)+ramp(t,15.91,16.9);
 // Подъём из штатного цикла, привод вверху до полного освобождения проезда.
 const motor=unit((t-9.41)/4.2)*4.2;
 const gate=ramp(t,5.51,6.42)-ramp(t,9.23,10.18);
 return {z,speed,braking,motor,gate};
}
const view=(target,distance,azimuth,elevation,width)=>({target,distance,azimuth,elevation,width});
const path=[[0,2.31],[.6,2.31],[1.25,2.07],[1.9,1.54],[2.55,1],[3.2,.78],[6.5,.78],[7.14,.44],[7.79,-.12],[8.43,-.72],[9.07,-1.31],[9.71,-1.9],[10.36,-2.45],[11,-2.67]];
function passage(t){
 for(let j=1;j<path.length;j++){
   const [b,q]=path[j];if(t>b)continue;
   const [a,p]=path[j-1];return p+(q-p)*unit((t-a)/(b-a));
 }
 return -2.67;
}
export function camera(t,key,reduced,aspect){
 const {z}=movement(t),door=passage(t),phone=aspect<.9;
 const wide=view([-.05,.86,-1.69],22.68,.22,.728,1.015);
 if(key==='wide'||key==='story'&&reduced)return wide;
 // Режиссёрская склейка меняет ракурс без пролёта камеры сквозь ограждения.
 const drift=reduced?0:ramp(t,9.4,11.21);
 const post=view([-1.035,1.504,-.958],1.734-.06*drift,.172+.073*drift,.204,.72);
 const card=view([-3.589,1.48,.49],2.08,-2.68,.243,.87);
 const check=view([-3.716,1.375,.307],1.02,-2.72,.59,.79);
 const employee=view([-3.32,1.12,door],3.54,Math.PI+.127,.126,.748);
 const car=view([1.31,.784,z+.19],5.35,phone?.118:.618-.524*ramp(t,6.19,9.25),phone?.35:.36,1.01);
 // Переводим взгляд вдоль борта на вторую ось. У ёлок остаёмся позади линии ограждения.
 const rear=ramp(t,6.81,7.88),retreat=ramp(t,8.35,16.9);
 const wheel=view([2.025,.456,z+1.195-2.39*rear],1.936,1.302+.568*rear+.67*retreat,.229,.899);
 // Крупные планы размещены по разные стороны стекла. При вертикальном
 // экране камера в салоне остаётся перед пассажирским креслом.
 const narrow=1-curve((aspect-.6)/.44);
 const cab=view([1.636,1.171,z+.12-.051*narrow],.689,-.965,.059,Math.min(.674,aspect*1.39));
 if(key==='rear'||key==='left'||key==='right'){
   const horizontal=key==='rear'?.36:key==='left'?.24:.126;
   const fov=2*Math.atan(Math.max(horizontal*.61,horizontal/aspect))*180/Math.PI;
   return {eyes:true,viewer:key,...view([1.65,1.17,z],.93,0,.24,.01),fov};
 }
 const worker=key==='walk'||(key==='story'&&t>=4.2&&t<5.51);
 const driver=key==='drive'||(key==='story'&&t>=12.21&&t<13.66);
 if(worker||driver){
   const focus=reduced?0:ramp(t,2.88,4.52)-ramp(t,5.24,6.52);
   const visit=reduced?0:ramp(t,9.3,10.38)-ramp(t,12.33,13.43);
   const fov=worker?67-17*focus:78-23*visit;
   return {eyes:true,viewer:worker?'walk':'drive',...view(worker?[-3.3,1.4,door]:[1.65,1.17,z],.93,0,.24,.01),
     fov:Math.max(fov,Math.min(104,2*Math.atan((worker?.63-.238*focus:.63-.253*visit)/aspect)*180/Math.PI))};
 }
 if(key==='eyes'||(key==='story'&&t>=8.79&&t<9.58))return {eyes:true,...view([-1.38,1.42,-.45],.93,2.4,.15,.01),fov:Math.max(58,Math.min(96,2*Math.atan(.52/aspect)*180/Math.PI))};
 if(key==='cab')return cab;
 if(key==='driver')return view([1.651,1.168,z+.074],1.28,-.171,.053,.755);
 if(key==='officer'){
   // Предел вылета сохраняет камеру внутри кабины по одну сторону стекла.
   const turn=ramp(t,7.27,8.38)-ramp(t,15.77,17.48);
   const inspect=ramp(t,.91,2.92)-ramp(t,6.51,7.93);
   const shift=-.052-.055*inspect+.134*turn+.015*(ramp(t,9.49,10.36)-ramp(t,10.55,11.44));
   return view([-1.09+shift*narrow*.55+.064*turn,1.609+.014*inspect,-1.052-.054*turn],
     .743-.093*turn,-.27+1.285*turn+.06*drift,.048,Math.min(.785,aspect*1.205));
 }
 if(key==='arrival')return view([-3.309,1.666,door-.046],.817,-2.841,.015,.792);
 // Руки видны в точке контакта. При продолжении показа следим за человеком.
 if(key==='badge')return t<3.25||t>5.85?employee:view([-3.785,1.365,.29],.568,-2.61,.835,.818);
 if(key==='switch')return t<9.31||t>11.32?post:view([-.787,1.323,-.657],.561,-.53,.506,Math.min(.805,aspect*1.24));
 if(key==='grip')return view([1.544,.995,z+.341],.597,-2.085,.33,Math.min(.808,aspect*1.456));
 if(key==='booth')return {...view([-1.287,1.133,-.988],1.558,-2.36,.239,.01),fov:phone?68:74};
 if(key==='monitor'||(key==='story'&&t>=6.53&&t<7.84))return {...view([-1.778,1.398,-.434],.764,Math.PI-.4,.131,.01),fov:2*Math.atan(Math.max(.346,.46/aspect))*180/Math.PI};
 if(key==='guard')return post;
 if(key==='person')return employee;
 if(key==='pass')return check;
 if(key==='car')return car;
 if(key==='axle')return wheel;
 if(t<2.94){
   const f=ramp(t,.38,2.9);
   return view([-3.312,1.619-.32*f,door-.054],1.16+1.69*f,-2.786-.162*f,.049+.072*f,.75);
 }
 if(t<4.2)return card;
 if(t<5.51)return check;
 if(t<7.84)return view([-3.323,1.056,door-.09],3.86,3.376,.197,.846);
 if(t<8.79)return wheel;
 if(t<11.09)return post;
 if(t<12.5)return cab;
 if(t<14.29){
   const f=ramp(t,10.8,13.65);
   return view([1.09,1.233+.29*f,-1.22],6.68,.122-.21*f,.27+.05*f,1.04);
 }
 if(t<16.12)return view([1.31,.758,z+.32],4.87,phone?.11:.508-.375*ramp(t,13.66,16.12),.288,1.024);
 return view([.35,1.08,-.32],phone?10.95:13.05,.39-.217*ramp(t,16.12,18),.45,1.01);
}
