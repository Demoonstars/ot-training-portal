// Покрытия открытого КПП. Сетка колеи, зерно щебня, загрязнения и поры в одном атласе.
// Ничего не пересчитывается в такте анимации.
import {random,texture} from './volume-kit.js?v=3';
const half=Math.PI*.5;
function surface(lite,winter,kind){
 const asphalt=kind==='road',paint=kind==='paint',grass=kind==='grass';
 const rng=random(115+(paint?71:grass?57:0));
 const W=(lite?128:384)*(paint?.5:1),H=(lite?256:896)*(asphalt?1:paint?.25:.5);
 return texture(W,H,(c,w,h)=>{
   const a=c.createImageData(w,h),pixels=a.data;
   const cols=new Float32Array(w);
   for(let x=0;x<w;x++){
     const lane=Math.abs(Math.abs(x/w-.5)-.285);
     cols[x]=asphalt?Math.max(0,1-lane*12)*(.76+.08*Math.sin(252*lane)+.16*rng()):0;
   }
   for(let y=0;y<h;y++){
     const scuff=13*Math.sin(y*.027)+9*Math.sin(y*.055)+12*rng();
     for(let x=0;x<w;x++){
       const i=(x+y*w)*4,t=rng(),chip=rng(),dust=rng();
       const n=(t+chip+dust-1.5)*(asphalt?46:grass?72:22);
       let level=asphalt?212+n-cols[x]*(27+scuff):paint?236+n:grass?192+n:222+n;
       if(chip<.04)level-=42*dust;
       if(chip>.965)level+=42*t;
       if(paint&&(dust<.025||Math.min(x,w-x)<rng()*5))level*=.36+.44*t;
       pixels[i]=level;pixels[i+1]=level+3*chip;pixels[i+2]=level+5*t;pixels[i+3]=255;
     }
   }
   c.putImageData(a,0,0);
   if(asphalt){
     // Рисунок двух шипованных покрышек. Малые отклонения исключают зеркальные следы.
     c.scale(w/384,h/896);
     for(const mid of [83,301]){
       for(let j=-1;j<106;j++){
         const y=j*8.6,x=mid+1.6*Math.sin(y*.013)+.8*rng();
         for(const d of [-1,1]){
           c.strokeStyle='rgba(20,25,32,'+(.065+.128*rng())+')';
           c.lineWidth=1.6+rng();c.beginPath();c.moveTo(x+d*2,y);c.lineTo(x+d*8,y+3);
           c.lineTo(x+d*16,y+5);c.stroke();
         }
       }
     }
     // Оттенки битума, старые заплаты и вода у кромки бордюрного камня.
     for(let i=0;i<60;i++){
       const x=rng()*384,y=rng()*896,r=rng()*105+22;
       const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%3?'#131a2317':'#fff0c51b');
       g.addColorStop(1,'#85889300');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
     }
     for(const side of [0,384]){
       const d=side? -1:1;
       for(let i=0;i<(lite?450:2600);i++){
         c.fillStyle=winter&&i%4?'#e7edf697':i%3?'#1f252841':'#51433752';
         c.fillRect(side+d*(8+Math.pow(rng(),3)*19),rng()*896,d*(.7+2.6*rng()),1+4*rng());
       }
     }
   }else if(!paint){
     for(let i=0;i<(lite?240:2600);i++){
       c.fillStyle=i%4?'#4b45364b':'#f8ffffb0';
       c.fillRect(rng()*w,rng()*h,1.1*rng(),1+rng()*(grass?8:1));
     }
   }
 });
}
// Световой след движется при обходе макета. Считаем зеркальное направление в точке покрытия,
// без второго прохода рендерера и дополнительных источников света с теневыми картами.
function glints(material,winter){
 material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 yardPos;\n'+s.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\n yardPos=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader=`varying vec3 yardPos;
   float wetSpot(vec3 pos,vec3 ray,vec3 bulb,float width){
     vec3 toBulb=bulb-pos;
     vec3 v=toBulb-ray*max(0.,dot(toBulb,ray));
     return 1./((1.+dot(v,v)*width)*(1.+dot(toBulb,toBulb)*.48));
   }
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 look=normalize(yardPos-cameraPosition);
     vec3 ray=vec3(look.x,-look.y,look.z);
     float pool=wetSpot(yardPos,ray,vec3(-.336,.89,.68),14.)+
       wetSpot(yardPos,ray,vec3(-.336,.89,2.927),14.)+
       wetSpot(yardPos,ray,vec3(2.939,.89,.68),14.)+
       wetSpot(yardPos,ray,vec3(2.939,.89,2.927),14.)+
       wetSpot(yardPos,ray,vec3(.19,1.395,-.71),16.)*.38+
       wetSpot(yardPos,ray,vec3(-3.29,2.27,.1),4.)*.83+
       wetSpot(yardPos,ray,vec3(-4.33,2.27,.1),4.)*.83;
     outgoingLight+=vec3(1.,.51,.155)*pool*clamp(1.02-roughnessFactor,0.,1.)*
       ${winter?'1.15':'.53'}*(.35+.65*abs(look.z));
     #include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>winter?'gate-path-ice':'gate-path-dry';
}
export function paving(k,p){
 const {T,root,box,mat,lite,winter,mesh}=k;
 const {iron,zinc,rubber,steel,stone,gold,snow}=p;
 const rng=random(52071);
 const asphalt=surface(lite,winter,'road'),stripe=surface(lite,winter,'paint');
 const road=mat(0x454954,.085,winter?.69:.91,{map:asphalt,roughnessMap:asphalt,...(lite?{}:{bumpMap:asphalt,bumpScale:.004})});
 const paint=mat(0xfaf8f1,.08,.68,{map:stripe,...(lite?{}:{bumpMap:stripe,bumpScale:.002})});
 const slabMap=surface(lite,winter,'tile');
 const tile=mat(0xc8c0af,.041,winter?.715:.86,{map:slabMap,roughnessMap:slabMap,vertexColors:true,
   ...(lite?{}:{bumpMap:slabMap,bumpScale:.0025})});
 if(!lite){glints(road,winter);glints(tile,winter);}
 p.road=road;
 box(root,road,1.3,.005,0,2.52,.025,6.6);
 // Восемь вершин на ярус с фаской, укороченные боковины, индивидуальные оттенки плит.
 // Светлый скол по краю и тёмный шов запекаются в цвет вершин.
 const positions=[],colors=[],uv=[],indices=[];
 function tileAt(x,z,width,depth,top,bevel,shade){
   const u=width*.5,v=depth*.5;
   const seam=.006+rng()*.002,U=rng()*.57,V=rng()*.57;
   const base=positions.length/3,rows=[[0,.001,.35],[0,top-bevel,.69],[bevel,top,.96]];
   for(const [d,h,light] of rows){
     const a=u-d,b=v-d,c=seam;
     for(const [X,Z] of [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]]){
       positions.push(x+X,h,z+Z);
       const f=light*shade*(.955+.09*rng());
       colors.push(f,f*(1+rng()*.023),f*(.987+rng()*.037));
       uv.push(U+(u+X)*.53,V+(v+Z)*.54);
     }
   }
   for(let i=0;i<8;i++){
     const j=(i+1)%8;
     for(const r of [base,base+8])indices.push(r+i,r+i+8,r+j,r+j,r+i+8,r+j+8);
   }
   positions.push(...positions.slice(-24));colors.push(...colors.slice(-24));uv.push(...uv.slice(-16));
   for(let i=1;i<7;i++)indices.push(base+24,base+25+i,base+24+i);
 }
 for(let i=0;i<8;i++)for(let j=0;j<10;j++){
   if(i>=4&&i<=6&&j>=2&&j<=3)continue;
   const shade=(.85+.22*rng())*(i<4&&j<5?.79:1);
   tileAt(-4.75+i*.635,-2.98+j*.66,.628,.651,.114,.008,shade);
 }
 for(const x of [.04,2.57]){
   for(let i=0;i<11;i++)tileAt(x,-2.99+i*.598,.115,.593,.149,.006,.875);
   for(const z of [-1.57,2.97])box(root,gold,x+Math.sign(1.3-x)*.12,.021,z,.05,.009,z<0?3.29:.61);
 }
 const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 mesh(root,g,tile);
 for(let i=0;i<6;i++)box(root,paint,.37+i*.37,.021,1.87,.197,.008,1.14);
 // Модульный водоотвод. Внутренние кромки темнее, чем верхний торец ребра.
 box(root,rubber,1.31,.019,-2.65,2.24,.006,.228);
 for(const side of [-1,1])box(root,zinc,1.31,.029,-2.65+side*.111,2.266,.019,.012);
 for(let j=0;j<40;j++){
   const x=.216+.056*j;
   box(root,j%5?iron:zinc,x,.028,-2.65,.029,.015,.218);
   if(!lite)box(root,steel,x-.006,.036,-2.65,.009,.002,.215);
 }
 for(let j=0;j<5;j++){
   const x=.216+10*.056*j-.02;
   box(root,zinc,x,.031,-2.65,.024,.016,.218);
   for(const dz of [-.079,.079])p.rivet(root,x,.038,-2.65+dz,.008).rotation.x=-half;
 }
 const grass=winter?null:surface(lite,false,'grass');
 box(root,winter?snow:mat(0x59903b,.015,.92,{map:grass,bumpMap:grass,bumpScale:.017}),3.88,.08,0,2.44,.14,6.49,.045);
 // Запечённое затенение вдоль основания и мокрые следы рядом с краем дорожки.
 const stains=texture(lite?256:640,lite?256:768,(c,w,h)=>{
   c.scale(w/5.1,h/6.6);c.translate(5.1,3.3);
   function pool(x,z,r,d,col){
     c.save();c.translate(x,z);c.scale(r,d);const g=c.createRadialGradient(0,0,0,0,0,1);
     g.addColorStop(0,col);g.addColorStop(1,'#0e1a2700');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
   }
   for(let j=0;j<8;j++)pool(-.08-j*.35,.063,.61,.29,'#14223498');
   for(const x of [-4.84,-3.81,-2.79]){
     pool(x,.03,.43,1.09,'#141921df');
     if(x< -3)pool(x+.498,.69,.45,1.8,'#2b2e314c');
   }
   for(const x of [-3.96,-4.65])pool(x,2.91,.91,.44,'#14191fac');
   for(let i=0;i<21;i++)pool(-5.09,3.1-i*.316,.22,.52,'#17243069');
   for(let i=0;i<12;i++)pool(-.026,3.1-i*.561,.146,.58,'#17243072');
 });
 mesh(root,new T.PlaneGeometry(5.1,6.6),new T.MeshBasicMaterial({map:stains,transparent:true,depthWrite:false}),-2.55,.115,0).rotation.x=-half;
}

export function landscape(k,p,stand){
 const {root,mat,mesh,group,T,winter,lite,box,cyl,shadow,animate}=k;
 const {iron,zinc,rubber,steel,paint,gold,snow,orange,glow}=p;
 const rng=random(914);
 // Литые подпятники, анкерные болты и хомуты секций.
 const anchor=(parent,x,y,z,r)=>{
   cyl(parent,iron,x,y+.002,z,r*1.52,.004,r*1.52,10);
   cyl(parent,steel,x,y+.007,z,r,.011,r,6);
   if(!lite)cyl(parent,zinc,x,y+.015,z,r*.56,.006,r*.56,8);
 };
 for(const x of [-.367,.367]){
   cyl(stand,iron,x,.173,0,.108,.046,.138,12);
   cyl(stand,steel,x,.198,0,.065,.016,.076,12);
   for(const a of [-1,1])anchor(stand,x+.086*a,.196,0,.011);
   for(const y of [1.046,1.165,1.977,2.088])cyl(stand,zinc,x,y,0,.045,.02,.045,10);
 }
 for(const s of [-1,1]){
   const x=s*5.061;
   for(let j=0;j<5;j++){
     const z=-3.194+j*1.596,y=s<0?.114:.15;
     box(root,iron,x,y+.013,z,.192,.026,.186);
     box(root,zinc,x,y+.046,z,.096,.055,.094);
     if(!lite)for(const d of [-1,1])anchor(root,x+.061*d,y+.026,z+.062*d,.012);
     if(winter)box(root,snow,x,2.052,z,.102,.025,.108);
     for(const h of [.31,1.819]){
       box(root,iron,x,h,z,.089,.092,.146);
       if(!lite)for(const b of [-1,1]){
         cyl(root,zinc,x-.048*s,h,z+.051*b,.016,.013,.016,6).rotation.z=half;
       }
     }
   }
   for(const h of [.229,1.879])box(root,paint,x,h,0,.025,.031,6.356);
   if(winter)box(root,snow,x,1.902,0,.034,.014,6.365);
 }
 for(const x of [-4,3.935]){
   for(const z of [2.67,3.234]){
     box(root,steel,x,.251,z,1.82,.016,.021);
     box(root,iron,x,.199,z,1.796,.018,.02);
     if(!lite)for(let j=0;j<7;j++)box(root,zinc,x-.868+j*.289,.191,z,.019,.101,.022);
   }
 }
 // Матированная колба, прожилки алюминиевого рассеивателя, светоотсечка и поясок корпуса.
 const shade=mat(0xffdb94,.24,.28,{emissive:0xffa34f,emissiveIntensity:1.04});
 for(const x of [-.336,2.939])for(const z of [.68,2.927]){
   const h=x<0?.114:.15;
   cyl(root,rubber,x,h+.013,z,.123,.032,.144,16);
   cyl(root,zinc,x,.264,z,.084,.093,.091,14);
   cyl(root,iron,x,.305,z,.091,.012,.091,14);
   cyl(root,orange,x,.678,z,.072,.014,.072,16);
   cyl(root,iron,x,.694,z,.073,.018,.073,16);
   cyl(root,shade,x,.9,z,.069,.094,.069,16);
   cyl(root,zinc,x,.971,z,.092,.009,.092,18);
   if(winter)cyl(root,snow,x,1.013,z,.059,.022,.079,14);
   if(!lite){
     for(let i=0;i<5;i++)cyl(root,glow,x,.852+.022*i,z,.071,.003,.071,20);
     for(const a of [0,2.094,4.189]){
       box(root,iron,x+.067*Math.cos(a),.901,z+.067*Math.sin(a),.009,.143,.009);
       anchor(root,x+.123*Math.cos(a),h+.024,z+.123*Math.sin(a),.009);
     }
   }
 }
 // Рельеф травы и ледяных кромок за пределами разметки.
 const xyz=[],rgb=[],tint=new T.Color();
 function push(x,y,z,c,f){
   xyz.push(x,y,z);tint.set(c);rgb.push(tint.r*f,tint.g*f,tint.b*f);
 }
 if(winter){
   for(const [x,z,width,spread,peak] of [[4.887,-.02,.195,6.15,.211],[3.877,-2.974,.976,.43,.207],
     [2.762,-1.654,.104,2.944,.086],[4.067,2.509,.833,.421,.131],[-4.893,1.757,.152,1.392,.083]]){
     const n=lite?28:73,row=[];
     for(let i=0;i<=n;i++){
       const t=i/n,b=.79+.087*Math.sin(t*21)+.063*Math.cos(t*38)+rng()*.147;
       const h=peak*b*Math.pow(Math.sin(Math.PI*t),.55);
       for(let j=0;j<=6;j++){
         const a=(j-3)/3;
         row.push([x+width*a*(.887+rng()*.095),(x>0?.149:.113)+h*(1-a*a)-.003,z+(t-.5)*spread,0xe6f3ff,.965+.035*rng()-.09*a*a]);
       }
       if(i)for(let j=0;j<6;j++){
         const c=i*7+j;
         for(const v of [c-7,c,c+1,c-7,c+1,c-6])push(...row[v]);
       }
     }
   }
 }else{
   for(let i=0;i<(lite?540:4200);i++){
     const x=2.673+rng()*2.38,z=-3.215+rng()*6.41,w=.004+.012*rng();
     if(Math.abs(x-2.94)<.16&&(Math.abs(z-.68)<.163||Math.abs(z-2.93)<.163))continue;
     const c=rng()<.5?0x688330:0x44692b;
     push(x-w,.149,z,c,.39);push(x+w,.149,z,c,.71);push(x+.012,.174+rng()*.046,z-.02,0xadc458,1);
   }
 }
 const tufts=new T.BufferGeometry();
 tufts.setAttribute('position',new T.Float32BufferAttribute(xyz,3));tufts.setAttribute('color',new T.Float32BufferAttribute(rgb,3));tufts.computeVertexNormals();
 mesh(root,tufts,mat(0xffffff,.01,.92,{side:T.DoubleSide,vertexColors:true})).castShadow=false;
 // Сферические опоры внутри кустов не видны. Форму задают только наружные ветви.
 const heart=new T.SphereGeometry(1,lite?6:9,lite?4:6);
 const conifer=mat(0x1e472e,.05,.92);
 for(const x0 of [-4,3.935])for(let i=0;i<9;i++){
   const x=x0-.776+i*.193,z=2.965+.054*Math.sin(i*1.325);
   mesh(root,heart,conifer,x,.325,z).scale.set(.174,.131+rng()*.055,.206);
   if(winter)mesh(root,heart,snow,x,.456+rng()*.055,z).scale.set(.143,.052,.186);
 }
}
