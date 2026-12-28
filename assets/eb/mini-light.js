'use strict';
// Небольшой рендерер для трёх музейных миниатюр. Одна сцена повторно используется
// на маршруте и при осмотре. Матрицы света не зависят от положения камеры.
(()=>{
  const {sin,cos,min,max}=Math;
  const header=`#version 300 es
precision highp float;
uniform mat3 eye;
uniform vec3 subject;
uniform vec2 size;
uniform float lens;
vec4 project(vec3 position){
  vec3 q=eye*(position-subject);
  float k=1.-q.z/lens;
  return vec4(2.*q.xy/size,-q.z/2300.,k);
}
`;
  const breeze=`#ifdef SPRUCE
uniform float wind;
uniform float surge;
vec3 swayBranch(vec3 a,float t){
  float flex=smoothstep(58.,308.,length(a.xz))*smoothstep(134.,200.,a.y);
  float phase=t*1.78-a.z*.009+a.y*.009;
  float gust=surge*flex;
  // Порыв пробегает по дереву снизу вверх. Нити закреплены на тех же концах веток.
  return vec3(flex*(3.92*sin(phase)+wind)+gust*sin(a.y*.012-t*8.6),
              flex*1.81*cos(phase+a.x*.013)+gust*.39*cos(a.y*.013-t*9.),
              flex*1.57*sin(phase+.98));
}
#endif`;
  const vertex=header+breeze+`
layout(location=0) in vec3 position;
layout(location=1) in vec4 normal;
layout(location=2) in vec4 paint;
layout(location=3) in vec4 surface;
uniform vec3 move;
uniform vec3 pivot;
uniform float sleepers;
uniform mat3 spin;
out vec4 rest;
out vec3 anchor;
uniform float pinned;
out vec3 p;
out vec3 n;
out vec4 pigment;
out vec3 finish;
#ifdef SPRUCE
uniform float clock;
#endif
void main(){
  p=spin*(position-pivot)+pivot+move;
  if(sleepers>0.){
    float index=floor((p.x+47.)/36.);
    p.x+=sleepers-1080.*floor((36.*index+sleepers+18.)/1080.);
  }
#ifdef SPRUCE
  if(position.y>134.)p+=swayBranch(pivot.y>1.?pivot:position,clock);
#endif
  rest=vec4(position,normal.w);
  anchor=mix(p,position,pinned);
  n=spin*(normal.xyz*255.-128.)/127.;
  pigment=paint;finish=surface.xyz;
  gl_Position=project(p);
}`;
  const fragment=header+`
precision highp sampler2DShadow;
in vec3 p;
in vec3 n;
in vec4 pigment;
in vec3 finish;
uniform sampler2D grain;
uniform sampler2DShadow shades;
uniform sampler2DShadow lampDepth;
uniform float useLampDepth;
uniform sampler2D backdrop;
uniform highp sampler3D glowField;
uniform vec3 volume;
uniform float travel;
uniform mat3 light;
uniform mat3 behind;
uniform mat3 west;
uniform mat3 east;
uniform vec3 origin;
uniform float scale;
uniform float clock;
uniform float exposure;
uniform sampler2D nextView;
uniform float passage;
uniform float blueHour;
uniform float platform;
uniform vec4 lantern;
uniform float panes;
uniform float shutter;
in vec4 rest;
in vec3 anchor;

out vec4 pixel;
float power5(float x){return x*x*x*x*x;}
vec3 lacquer(vec3 v){
  // Плавное сжатие бликов перед переводом в sRGB.
  return pow(clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.),vec3(.4545));
}
// Пейзаж и ближние огни движутся за окном с разным параллаксом.
vec3 landscape(vec3 r,float lod){
#ifdef COMPACT
  return mix(vec3(.015,.055,.14),vec3(.34,.48,.69),1.-smoothstep(-.25,.2,r.y));
#else
  float a=atan(r.x,r.z)*.15915494;
  vec2 uv=vec2(.5+2.*a+anchor.x*.00081-travel,.78-r.y*.86-anchor.y*.0026);
#ifdef AIR
  uv=vec2(.62+a*1.6+anchor.x*.00018-travel*.57,.66-.56*r.y);
#endif
  vec3 radiance=textureLod(backdrop,uv,lod).rgb;
#ifndef AIR
  if(passage>0.)radiance=mix(radiance,textureLod(nextView,uv,lod).rgb,passage);
#endif
  return radiance*radiance*(.62+3.2*radiance*radiance);
#endif
}
// Распределение видимых микрограней. Свет не пробивает тыльную сторону металла.
float shine(vec3 n,vec3 v,vec3 l,float r){
  float nl=max(0.,dot(n,l));
  vec3 h=normalize(l+v);
  float t=max(0.,dot(n,h));
  float a=r*r+.032;
  float k=1.-t*t*(1.-a*a);
  float visibility=nl/(nl*(1.-a)+a);
  return min(70.,a*a/(k*k+.00005))*visibility*.118;
}
vec3 environment(vec3 r,float rough){
  vec3 sky=mix(vec3(.17,.21,.31),vec3(.055,.122,.292),smoothstep(-.28,.6,r.y));
  // Свет от сугробов внизу, сияние над горами и контровая лунная дуга.
  float ridge=exp2(-abs(r.y+.31)*(7.-rough*4.));
  sky+=ridge*vec3(.52,.61,.8);
  float arc=r.y-.36-r.x*.26;
#ifndef COMPACT
  // Волна северного сияния отражается в выгнутых деталях вместе с горным хребтом.
  float wave=sin(5.*r.x+2.6*r.z+clock*.33);
  arc-=blueHour*(wave*.073+.046*sin(8.7*r.x-.47*clock));
  sky+=vec3(.025,.69,.52)*blueHour*exp2(-abs(arc-.08)*(9.-rough*5.))*(.63+.37*wave);
#endif
  sky+=vec3(.29,1.08,1.65)*exp2(-arc*arc/(.003+rough*rough*.12))*(.55+blueHour);
  float moon=max(0.,dot(r,normalize(vec3(.52,.65,-.66))));
  sky+=vec3(.67,.87,1.34)*exp2((moon-1.)*48.)*5.7;
  float canopy=r.y-.72+.16*r.x;
  sky+=vec3(.81,1.,1.27)*exp2(-canopy*canopy/(.002+rough*rough*.12))*.92;
  // Протяжённые огни вдоль улицы. Блик проходит по латуни и подножкам.
  float glint=cos(6.283185*(travel*3.+r.x*1.05-anchor.x*.00243));
  float strip=exp2(-abs(r.y+.08)*(11.-6.*rough));
  sky+=vec3(1.,.51,.157)*strip*(.13+platform*.35+power5(glint*.5+.5)*2.1);
  return sky*.66+landscape(r,.55+rough*5.8)*(.74+.32*platform);
}
vec3 coord(mat3 axes,vec3 normal,vec2 offset){
  vec3 clip=axes*(anchor+normal*scale*.00146-origin);
  return vec3(.25+.25*clip.xy/scale+offset,.49986-clip.z/4600.);
}
float shadow(vec3 normal){
  vec3 at=coord(light,normal,vec2(0));
#ifdef COMPACT
  return texture(shades,at);
#else
  vec2 d=vec2(1./float(textureSize(shades,0).x),0.);
  return .25*(texture(shades,at+d.xyy)+texture(shades,at-d.xyy)+texture(shades,at+d.yxy)+texture(shades,at-d.yxy));
#endif
}
#ifndef COMPACT
// Перспективная карта глубины с точки зрения фонаря. Проекция такая же,
// как у project() при eye = I. С ростом расстояния расширяется полутень.
float lampVisibility(vec3 normal,vec3 toward){
  if(useLampDepth<.5)return 1.;
  vec3 q=p+normal*(.36+.63*(1.-max(0.,dot(normal,toward))));
  float w=lantern.z-q.z;
  vec3 at=vec3(.5+(q.xy-lantern.xy)/(w*3.6),.49991-q.z*lantern.z/(w*4600.));
  float d=max(abs(at.x-.5),abs(at.y-.5));
  if(d>.496)return 1.;
  float penumbra=mix(.62,1.56,smoothstep(80.,600.,w))/float(textureSize(lampDepth,0).x);
  vec2 a=vec2(.88,.41)*penumbra;
  vec2 b=vec2(-a.y,a.x);
  float cover=.25*(texture(lampDepth,at+vec3(a,0))+texture(lampDepth,at-vec3(a,0))+
                   texture(lampDepth,at+vec3(b,0))+texture(lampDepth,at-vec3(b,0)));
  return mix(cover,1.,smoothstep(.425,.495,d));
}
#endif
void main(){
  vec3 V=normalize(transpose(eye)*vec3(0.,0.,lens)+subject-p);
  vec3 N=normalize(n);
  if(dot(N,V)<0.)N=-N;
#ifdef SPRUCE
  // Хвоя проводит свет сквозь тонкую кромку. У неё нет полированной
  // поверхности, поэтому пропускаем карты лака, металла и панораму.
  if(abs(finish.z*255.-6.)<.45){
    vec3 pine=pigment.rgb*pigment.rgb;
    vec3 sun=vec3(light[0].z,light[1].z,light[2].z);
    vec3 rimLight=vec3(behind[0].z,behind[1].z,behind[2].z);
    float lit=texture(shades,coord(light,N,vec2(0)));
    float wrap=texture(shades,coord(behind,N,vec2(.5,0.)));
    float through=abs(dot(N,sun)),silhouette=1.-abs(dot(N,V));
    float edgeLight=power5(silhouette);
    float facing=max(0.,dot(N,rimLight));
    float wide=dot(anchor.xz,anchor.xz);
    float deep=.53+.47*smoothstep(42.,210.,sqrt(wide)+.23*anchor.y);
    vec3 core=pine*(vec3(.39,.55,.49)+vec3(.43,.66,.97)*(.6+through)*lit+
      vec3(.23,.52,.76)*(.5+facing)*wrap);
    vec3 local=texture(glowField,(anchor-origin)/volume+.5).rgb;
    core+=(pine*.91+vec3(.31,.18,.062))*local*garland(clock,anchor);
    core+=vec3(.035,.081,.099)*edgeLight*(.3+wrap);
#ifndef COMPACT
    vec3 ray=lantern.xyz-p;
    float broad=clamp(dot(N,normalize(ray))+.25,0.,1.);
    core+=pine*vec3(1.,.51,.21)*(broad*lantern.w)/(1.+dot(ray,ray)*.000041);
    float dew=dot(N,normalize(sun+V));
    core+=vec3(.43,.73,.82)*lit*pow(max(0.,dew),37.)*(.09+pine.g*.42);
#endif
    pixel=vec4(lacquer((core*deep+vec3(.002,.003,.006))*exposure*.68),1.);
    return;
  }
#endif
  // Текстуры закреплены на деталях до поворота оси и до сдвига шпал.
  vec2 uv=vec2(rest.x+.713*rest.z,rest.y-.516*rest.z)*540./scale;
  vec3 noise=texture(grain,uv*.011).rgb-.5;
  float m=finish.x;
  float e=finish.y*3.;
  float kind=finish.z*255.;
  float brushed=1.-step(.4,abs(kind-2.));
  float varnish=1.-step(.4,abs(kind-1.));
  float frost=1.-step(.4,abs(kind-4.));
  float wood=1.-step(.4,abs(kind-5.));

  vec3 base=pow(pigment.rgb,vec3(2.2));
  float swath=texture(grain,uv*.00054).g-.5;
  float water=0.;
  float scratch=texture(grain,uv*vec2(.003,.051)).r-.5;
  float ring=texture(grain,vec2(rest.x*.065,rest.z*.0019)).r;
  float micro=0.;
#ifndef COMPACT
  // Удалённый план использует усреднённые mip-уровни, чтобы избежать ряби.
  vec3 flake=texture(grain,uv*.028).rgb-.5;
  micro=flake.z;
  // Неглубокие дорожки талой воды и разница в полировке эмали.
  vec2 streak=texture(grain,uv*vec2(.0046,.00022)).rg;
  water=smoothstep(.61,.93,streak.x)*streak.y*varnish;
  base*=1.+varnish*(swath*.092-water*.15);
  N+=vec3(swath,swath*.7+noise.g*.18,swath)*(.013*varnish+.013*brushed)+
     vec3(flake.x,scratch,flake.y)*vec3(.015,.063,.017)*brushed;
#ifdef AIR
  // Прогиб ткани между стрингерами. Убираем рельеф на торцах и на дальнем плане.
  vec2 section=rest.yz-vec2(586.,0.);
  float radius=length(section);
  float span=smoothstep(144.,220.,rest.x)*(1.-smoothstep(1380.,1470.,rest.x));
  if(radius>95.&&varnish>.5&&span>0.){
    vec2 radial=section/radius;
    float phase=12.*(atan(radial.x,radial.y)-.095);
    float seam=power5(.5+.5*cos(phase));
    float cloth=span*smoothstep(95.,155.,radius);
    vec3 tangent=vec3(0.,radial.y,-radial.x);
    N+=tangent*cloth*(.044*sin(phase)+.039*seam*sin(phase*2.)+.032*micro);
    base*=1.-cloth*(seam*.104+.027*scratch);
  }
#else
  // Отблеск вдоль катаной стали и неровности полировки под слоем лака.
  N.y+=brushed*scratch*.047+varnish*swath*.016;
#endif
  if(frost>.5){
    vec3 crust=texture(grain,uv*.0029).rgb-.5;
    N+=crust*.205+noise*.154+flake*.16;
    base*=1.+.22*crust.r+.15*swath;
  }
#endif
#ifdef SPRUCE
  if(kind>6.5){
    // Роспись по широте и долготе стекла. Толщина линии учитывает размер пикселя.
    vec3 sph=normalize(n);
    float u=atan(sph.x,sph.z),y=sph.y;
    float wave=.195*cos(u*10.);
    float pattern=abs(abs(y)-.54);
    if(kind<7.5)pattern=min(pattern,abs(abs(y)-.25-wave));
    else if(kind<8.5)pattern=min(pattern,abs(abs(sin(u*8.))*.39+abs(y)-.35));
    else pattern=min(pattern,abs(y-.14*sin(u*16.)));
    float aa=clamp(fwidth(y),.009,.12);
    float gilt=1.-smoothstep(.021,.021+aa,pattern);
    base=mix(base,vec3(1.,.57,.14),gilt);
    m=mix(m,.86,gilt);varnish=1.;
    if(kind<8.5)base*=1.+.066*cos(46.*u);
  }
#endif
  if(panes>.5){
    float edge=rest.w*rest.w;
    float ice=clamp(edge*(.69+noise.r*.42+swath*.48+scratch*.32),0.,1.);
    vec3 sheet=normalize(N+noise*(.003+ice*.081)+vec3(0.,swath*.009,0.));
    float f=power5(1.-abs(dot(sheet,V)));
    vec3 r=reflect(-V,sheet);
    vec3 view=landscape(r,1.52+ice*2.7);
    float sweep=exp2(-abs(.55-r.y-.52*r.x)*10.);
    vec3 sky=vec3(.19,.38,.65)*(.13+sweep*.55+blueHour*.22);
#ifndef COMPACT
    // Отражение источника сначала появляется на ближнем окне и уходит вдоль борта.
    vec3 delta=r-normalize(lantern.xyz-p);
    float line=exp2(-130.*delta.x*delta.x-5.5*delta.y*delta.y-4.*delta.z*delta.z);
    float glare=line*(.38+1.62*exp2(-36.*delta.x*delta.x-8.*delta.y*delta.y));
    sky+=mix(vec3(1.,.51,.22),vec3(.36,.75,1.),blueHour)*glare*lantern.w;
#endif
    vec3 cold=vec3(.66,.83,1.)*ice*(.6+.4*micro);
    float opacity=clamp(.11+.65*f+.29*ice+.033*view.r,0.,.9);
    vec3 reflected=lacquer((view+sky)*(.092+.31*f)+cold*.47);
#if !defined(AIR) && !defined(COMPACT)
    // Тонкая струя над чашкой. Пересечение луча с плоскостью столика
    // сохраняет положение пара относительно посуды при повороте камеры.
    if(abs(V.z)>.22&&rest.x>653.&&rest.x<875.){
      float z=sign(rest.z),dir=rest.x>826.?1.:-1.;
      vec3 cup=rest.xyz-V*((rest.z-z*(37.+dir*3.))/V.z);
      float dx=cup.x-736.;
      float mid=736.+58.*floor(dx/58.+.5);
      float y=cup.y-99.5;
      float u=cup.x-mid;
      if(abs(u)<12.&&abs(mid-794.)>.1&&y>0.&&y<13.){
        float flow=clock*2.7+.61*mid-y*.59;
        float mist=u-dir*(4.+.61*sin(mid*dir))+sin(flow)*(.23+.07*y);
        float plume=exp2(-mist*mist/(.42+.061*y))*(1.-y/13.)*smoothstep(0.,1.4,y);
        reflected+=vec3(.9,.77,.61)*plume*(.47+.28*sin(flow+clock));
      }
    }
#endif
    pixel=vec4(reflected*(opacity+.065),opacity);
    return;
  }
  float rough=clamp(pigment.a-water*.053+noise.r*.065+swath*.066+brushed*scratch*.14+frost*micro*.3,.1,.91);
  base*=1.+noise.g*(.084+frost*.14)+scratch*brushed*.117+wood*(ring-.5)*.8;
  N=normalize(N+noise*(.004+brushed*.018+wood*.087));
  float nv=max(0.,dot(N,V));

  vec3 L=vec3(light[0].z,light[1].z,light[2].z);
  vec3 rim=vec3(behind[0].z,behind[1].z,behind[2].z);
  vec3 fill=vec3(east[0].z,east[1].z,east[2].z);
  float direct=max(0.,dot(N,L)),back=max(0.,dot(N,rim)),foot=max(0.,dot(N,fill));
  float occlusion=shadow(N);
  vec3 other=vec3(texture(shades,coord(behind,N,vec2(.5,0.))),
    texture(shades,coord(west,N,vec2(.5))),
    texture(shades,coord(east,N,vec2(0.,.5))));
  float ao=.2+.2*other.x+.18*other.y+.24*other.z+.18*occlusion;
  vec3 diffuse=base*(1.-m*.9);
  vec3 bounce=mix(vec3(.18,.16,.17),vec3(.38,.57,.97),N.y*.5+.5);
  vec3 air=mix(vec3(.94,1.05,1.28),vec3(.49,.76,1.12),blueHour);
  vec3 side=vec3(.56,1.16,2.1)+vec3(.01,.65,.25)*blueHour;
  vec3 lamp=vec3(1.,.485,.17);
  float band=cos(6.283185*(travel*3.-anchor.x*.00243)+.83)*.5+.5;
  float pool=band*band*band*(.31+.46*platform-.22*blueHour);
  float warmth=.18+pool;
#ifdef SPRUCE
  warmth=.54;
  air*=1.24;
  side*=1.52;
  ao*=.53+.47*smoothstep(18.,245.,length(anchor.xz)+.26*anchor.y);
#elif defined(AIR)
  warmth=.31;
  side*=1.33;
#else
  // Глубина у нижнего края металла и под снежным свесом.
  float roof=mix(144.,138.,step(475.,anchor.x));
  float overhang=max(0.,roof-anchor.y);
  float eaves=exp2(-overhang*.145)*step(anchor.y,roof)*smoothstep(41.,55.,abs(anchor.z));
  ao*=1.-eaves*.51;
  // Колёсные арки затеняют верх тележек, свет платформы переходит на снег.
  float under=smoothstep(8.,34.,anchor.y)*(1.-smoothstep(33.,46.,anchor.y));
  ao*=1.-under*.48;
  warmth*=smoothstep(-28.,14.,anchor.y);
#endif
  vec3 cool=air*direct*occlusion+side*back*.82*other.x+lamp*warmth*foot*other.z;
  vec3 color=diffuse*(bounce*ao*.73+cool)*.62;
  vec3 F=mix(vec3(.037),base,m);
  vec3 fresnel=mix(F,vec3(1.-rough*.54),power5(1.-nv));
  vec3 R=reflect(-V,N);
  color+=environment(R,rough)*fresnel*(1.-.81*rough)*(.66+.34*occlusion)*ao*1.24;
  color+=F*(air*shine(N,V,L,rough)*occlusion+side*shine(N,V,rim,rough)*other.x+
      lamp*warmth*shine(N,V,fill,rough)*other.z);
#ifndef COMPACT
  // Единый источник движется от носа к хвосту в координатах модели.
  // Освещение рассеянное на снегу, на лаке остаётся узкий след.
  vec3 ray=lantern.xyz-p;
  vec3 toward=normalize(ray);
  float distance2=dot(ray,ray);
  float strength=lantern.w/(1.+distance2*.000041);
  float facing=max(0.,dot(N,toward));
  vec3 lit=mix(lamp,vec3(.39,.8,1.),blueHour);
  if(facing>0.){
    float visible=lampVisibility(N,toward);
    color+=strength*lit*visible*(diffuse*facing+F*shine(N,V,toward,rough))*(.25+.75*ao);
    color+=strength*visible*varnish*lit*shine(N,V,toward,.16)*.078;
  }
#ifdef SPRUCE
  color+=varnish*vec3(.035,.041,.067)*ao;
#elif defined(AIR)
  // Лунная кайма на верхнем шве и свет неба на нижней дуге оболочки.
  color+=vec3(.38,.72,1.)*pow(1.-nv,3.)*max(0.,dot(N,rim))*.67*other.x;
#else
  // Свет неба отражается в лаке у молдингов.
  float reveal=exp2(-abs(anchor.y-75.)*.075)+.34*exp2(-abs(anchor.y-129.)*.11);
  color+=varnish*ao*reveal*(vec3(.022,.031,.063)+pool*vec3(.085,.044,.023));
#endif
#endif
  color+=varnish*(.064*shine(N,V,fill,.13)*other.z+.053*shine(N,V,L,.19)*occlusion)*vec3(1.,.89,.8);
  vec3 local=texture(glowField,(anchor-origin)/volume+.5).rgb;
  color+=local*(.44*base+.18*vec3(1.,.49,.17))*garland(clock,anchor);
#ifdef SPRUCE
  color+=local*(.35*base+vec3(.18,.074,.009))*garland(clock,anchor);

  if(kind>6.5){
    color+=base*.41;
    float flash=pow(max(0.,dot(R,normalize(vec3(.43,.62,.74)))),80.);
    color+=vec3(1.05,.81,.56)*flash;
    // Отражение переплёта яркого окна и цепочки лампочек на выдувном стекле.
    vec2 win=R.xy-vec2(-.52,.47);
    vec2 edge=abs(win);
    float paneLight=(1.-smoothstep(.162,.181,edge.x))*(1.-smoothstep(.177,.19,edge.y))*
      smoothstep(.007,.023,min(edge.x,edge.y))*smoothstep(.19,.42,R.z);
    color+=vec3(1.64,1.8,1.9)*paneLight;
    float strand=atan(R.x,R.z)*3.35+.14*sin(clock*.81);
    vec2 dots=vec2(fract(strand)-.5,R.y+.21+.18*sin(strand*1.31));
    float beads=dot(dots*vec2(.51,1.),dots*vec2(.51,1.));
    color+=vec3(1.35,.61,.145)*(.42*exp2(-104.*beads)+2.05*exp2(-1240.*beads));
  }
#elif defined(AIR)
  // Тёплое рассеяние внутри рубки, ограниченное стенами и высотой окон.
  vec3 compartment=abs(anchor-vec3(790.,226.,0.));
  float indoor=(1.-smoothstep(193.,214.,compartment.x))*(1.-smoothstep(88.,99.,compartment.z))*
    (1.-smoothstep(34.,62.,compartment.y));
  color+=lamp*indoor*(base*1.52+.037);
#else
  // Тёплый свет абажуров падает на шторы и столики. Шаг соответствует купе.
  float inside=(1.-smoothstep(50.,55.,abs(anchor.z)))*smoothstep(584.,614.,anchor.x)*
    (1.-smoothstep(857.,892.,anchor.x))*smoothstep(70.,92.,anchor.y);
  vec2 nearest=vec2(mod(anchor.x-591.,58.)-29.,anchor.y-119.);
  float poolLight=inside*exp2(-dot(nearest,nearest)*.00125);
  color+=lamp*poolLight*(base*1.03+.032);
#endif
  color+=base*e*(1.39+.061*sin(clock*2.+anchor.x*.12));
  color+=vec3(.5,.71,1.)*pow(1.-nv,4.)*max(0.,N.y)*.25;
  if(frost>.5){
    // Рассеянный свет в толще снега и отдельные грани ледяных кристаллов.
    float fleck=smoothstep(.341,.49,micro)*smoothstep(.21,.89,dot(N,normalize(L+V)));
    color*=vec3(.87,.95,1.05);
    color+=vec3(.04,.087,.164)*(1.-occlusion)+occlusion*fleck*vec3(1.4,1.65,1.83);
    color+=lamp*local*.82+vec3(.37,.49,.59)*power5(1.-nv)*other.x;
  }
  pixel=vec4(lacquer(color*exposure*.57),1.);
  if(shutter>0.)pixel*=shutter;
}`;
  // Все люди укладываются в один вызов. Вершины остаются в статической
  // сетке, раз за кадр передаём только набор матриц 3 × 4 (до 3,75 КБ).
  const salonVertex=header+`
layout(location=0) in vec3 position;
layout(location=1) in vec4 normal;
layout(location=2) in vec4 paint;
layout(location=3) in vec4 surface;
uniform mat3x4 joints[80];
uniform highp uvec4 expressions[3];
uniform highp uvec4 intents[3];
uniform float time;
uniform float sway;
out vec3 local;
flat out int bone;
flat out int material;
out vec3 point;
out vec3 N;
out vec3 cloth;
out vec4 detail;
out vec3 portrait;
vec4 channels(uint x){
  return vec4((uvec4(x)>>uvec4(0,8,16,24))&uvec4(255));
}
void main(){
  int id=int(surface.w*255.+.5),actor=id/8;
  mat3x4 body=joints[id];
  bone=id%8;
  material=int(surface.z*255.+.5);
  local=position;
  portrait=vec3(0.);
  detail=vec4(paint.w,surface.xy,normal.w);
  vec3 nativeN=(normal.xyz*255.-128.)/127.;
  if(bone==1){
    vec4 move=channels(expressions[actor/4][actor%4])/255.;
    vec4 intent=channels(intents[actor/4][actor%4])-128.;
    float say=(move.z-.251)*1.34;
    float smile=move.w-.35;
    if(material==10||material==17||material==16||material==19){
      float z=abs(local.z),y=local.y;
      float blink=local.z>0.?move.x:move.y;
      float muscle=smoothstep(.22,1.14,z)*(1.-smoothstep(1.37,2.4,z));
      float skin=smoothstep(.28,2.25,local.x);
      float cheek=muscle*(1.-smoothstep(1.,2.,abs(y-1.6)));
      float lips=1.-smoothstep(.42,1.16,z);
      float jaw=material==17?1.:normal.w;
      float mouth=smoothstep(.19,1.26,y);
      float ex=jaw*say*skin*mouth*lips;
      float lid=blink*(surface.y*255.-128.)/380.;
      local.y+=lid;
      local.x+=blink*.032*muscle*(1.-smoothstep(.2,.45,abs(y-3.52)))*skin;
      local.y+=skin*smile*(.19*cheek+.146*muscle*(1.-smoothstep(.12,.58,abs(y-4.))));
      local.y-=ex*.275;
      local.z+=local.z*smile*skin*cheek*.068;
      local.x+=skin*smile*cheek*.072-ex*.065;
#ifdef AIR
      const float columns=2.;
#else
      const float columns=5.;
#endif
      vec2 tile=vec2(mod(float(actor),columns),floor(float(actor)/columns));
      if(material==19){
        // На своде глаза смещаем радужку внутри неподвижного контура век.
        vec2 d=(detail.xy*255.-128.)/vec2(204.,344.);
        vec2 shift=vec2(0.,lid)-intent.xy*.00096;
        portrait.xy=d+shift;
        portrait.z=blink;
        detail.xy=d;
        detail.zw=(tile+paint.rg+vec2(.153,-.18)*shift)/vec2(columns,2.);
      }else{
        nativeN.y+=lid*.66;
        portrait.xy=(tile+detail.xy)/vec2(columns,2.);
        portrait.z=skin;
      }
    }else if(material==11){
      // Параметр длины пряди равен нулю у корня. Вся ширина одного
      // волоска реагирует согласованно, без дрожания между кадрами.
      bool strand=normal.w>.79&&normal.w<.98;
      float tip=strand?surface.x*surface.x:0.;
      float phase=normal.w*255.*2.39996;
      float loose=tip*(normal.w>.885?1.:.48);
#ifndef AIR
      if(actor==9){
        float z=abs(local.z),y=local.y;
        float brow=smoothstep(1.34,1.96,local.x)*(1.-smoothstep(1.87,2.29,z))*
          (1.-smoothstep(.247,.59,abs(y-4.1)));
        local.y+=brow*(.114*smile-.074*(local.z>0.?move.x:move.y));
        float tail=smoothstep(-.51,6.56,-y);
        float side=smoothstep(1.54,2.82,z)*(1.-smoothstep(1.06,5.08,y));
        float gust=sin(1.53*time+.45*y+.33*local.z)+.51*sin(2.88*time+.77*y+.4*local.x);
        float load=tail+.33*side*(1.-tail);
        float freedom=loose*(.12+.88*load);
        // Задержка при кивке и изгиб от набегающего вдоль кабины воздуха.
        // Ветер один для всех прядей, в тонких концах есть вторичная волна.
        float ripple=sin(time*4.67+.94*y+.33*local.z+phase);
        local.z+=load*(.069*gust+intent.z*.0046)+freedom*(.047*ripple+.016*gust);
        local.x+=load*(.076*cos(1.93*time+.58*y+.28*local.z)+intent.w*.0044)+freedom*.039*ripple;
        local.y+=tail*(.022*gust-.091*say)+.014*freedom*ripple;
        float whisker=smoothstep(2.11,2.82,local.x)*(1.-smoothstep(.33,.86,abs(y-1.79)));
        local.y+=whisker*((.024+.093*smoothstep(.22,1.1,z))*smile+.017*say+.021*loose*gust);
        local.z+=whisker*local.z*(.042*smile+.009*say);
        local.x+=whisker*(.046*smile+.018*say);
      }else
#endif
      {
        float cascade=smoothstep(.45,3.8,3.5-local.y)*smoothstep(.4,2.2,-local.x);
        float weight=cascade+.074*loose;
        float drift=sin(time*1.81+.69*local.y+float(actor));
        local.z+=weight*(.049*drift+.0041*intent.z);
        local.x+=weight*(.041*sin(time*1.41+local.z)+.0023*intent.w);
#ifndef COMPACT
        float slip=loose*(.004+.024*cascade)*sin(2.91*time+phase+.53*local.y);
        local.z+=slip;local.y+=.62*slip;
#endif
      }
    }
  }
  if(material==15&&normal.w>.5&&surface.x>0.){
    float curl=.105+.116*sin(time*4.+float(actor)*1.6+surface.y*168.3);
    local.z+=surface.x*surface.x*curl;
    nativeN.y-=surface.x*curl*nativeN.z;
  }
  if(material==12&&normal.w>.79&&normal.w<.98){
    float f=surface.x*surface.x*(normal.w>.885?.043:.021);
    float wave=1.53*time+.45*local.y+.33*local.z;
    float flutter=sin(4.29*time+normal.w*255.*2.39996+.87*local.x);
    local.z+=f*(sin(wave)+.36*flutter);
    local.y+=f*(.36*cos(wave)+.21*flutter);
    local.x+=f*.53*cos(1.8*wave+.63*local.x);
  }
  if(material==15&&bone<2){
    // Цвет шеи и ушей берём рядом со скулой того же героя.
#ifdef AIR
    const float cols=2.;
#else
    const float cols=5.;
#endif
    float u=.516+sign(local.z)*(.263+.047*sin(local.x*1.11+local.y*.47));
    float v=.501+.047*sin(1.71*local.y-.54*local.x);
    portrait.xy=(vec2(mod(float(actor),cols),floor(float(actor)/cols))+vec2(u,v))/vec2(cols,2.);
  }
#if !defined(COMPACT) && !defined(FIGURE_SHADOW)
  if(material==11||material==12){
    if(normal.w>.79&&normal.w<.98){
      // Восстанавливаем касательную и передаём её вдоль всей пряди.
      // На стыке двух треугольников отражение остаётся непрерывным.
      float code=floor(detail.z*255.+.5);
      vec2 oct=vec2(mod(code,16.),floor(code/16.))/7.5-1.;
      vec3 flow=vec3(oct,1.-abs(oct.x)-abs(oct.y));
      flow.xy-=sign(oct)*max(0.,-flow.z);
      portrait=normalize(vec4(flow,0.)*body);
      float bend=detail.x*(1.-detail.x);
      detail.z=normal.w>.885?.928:(159.+144.*bend+52.*min(1.,detail.y*3.))/255.;
    }else{
      vec3 fall=vec3(.11,-1.,-.083);
      portrait=vec4(fall-nativeN*dot(fall,nativeN),0.)*body;
    }
  }
#endif
  vec3 p=vec4(local,1.)*body;
  N=normalize(vec4(nativeN,0.)*body);
  cloth=paint.rgb;
  point=p+vec3(0.,p.x<200.?sway:-.81*sway,0.);
#ifdef FIGURE_SHADOW
  vec3 clip=eye*(point-subject);
  gl_Position=vec4(2.*clip.xy/size,-clip.z/190.,1.);
#else
  gl_Position=project(point);
#endif
}`;
  const salonPixel=header+`
in vec3 local;
flat in int bone;
flat in int material;
uniform sampler2D grain;
uniform sampler2D faces;
uniform sampler2D fibres;
uniform bool portraitLight;
uniform bool hasFibres;
#ifndef COMPACT
uniform bool softEdges;
#endif
in vec3 point;
in vec3 N;
in vec3 cloth;
in vec3 portrait;
in vec4 detail;
uniform float time;
#ifndef COMPACT
uniform highp sampler2DShadow silhouettes;
uniform mat3 beam;
uniform float shadowWidth;
float visible(vec3 n,float cosine){
  if(shadowWidth<=0.)return 1.;
  float size=shadowWidth/512.;
  // Уводим выборку вдоль нормали за край фильтра. Иначе на висках
  // и щеках при косом освещении заметна ступенчатая тень самой сетки.
  float tilt=1.-clamp(cosine,0.,1.);
  vec3 q=beam*(point-subject+n*size*(.87+1.54*tilt));
  vec2 uv=q.xy/shadowWidth+.5;
  float d=max(abs(uv.x-.5),abs(uv.y-.5));
  if(d>.496)return 1.;
  float bias=size*(.68+1.04*tilt);
  float z=.5-(q.z+bias)/380.;
  // Небольшое пятно мягкого света. Наклонённая сетка для тонких прядей.
  vec2 a=vec2(.936,.427)/512.;
  vec2 b=vec2(-a.y,a.x);
  float cover=.25*(texture(silhouettes,vec3(uv+a,z))+texture(silhouettes,vec3(uv-a,z))+
                   texture(silhouettes,vec3(uv+b,z))+texture(silhouettes,vec3(uv-b,z)));
  return mix(smoothstep(.02,.94,cover),1.,smoothstep(.415,.493,d));
}
#endif
out vec4 pixel;
float power3(float x){return x*x*x;}
vec3 finish(vec3 value){
  vec3 c=max(value,vec3(.00065));
  return pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(.4545));
}
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(transpose(eye)*vec3(0.,0.,lens)+subject-point);
  float s=sign(point.z);
#ifdef AIR
  float table=smoothstep(182.,227.,point.y);
  bool frost=false;
#else
  float table=smoothstep(89.,111.,point.y);
  bool frost=point.x<200.;
#endif
  float nv=clamp(abs(dot(n,v)),0.,1.);
  float edge=power3(1.-nv);
  vec3 l=normalize(vec3(-.67*s,.74,.72*s));
  float cover=1.;
#ifndef COMPACT
  if(shadowWidth>0.)l=vec3(beam[0].z,beam[1].z,beam[2].z);
  cover=visible(n,dot(n,l));
#endif
  float cosine=dot(l,n);
  float key=clamp(.17+.83*cosine,0.,1.);
  float back=max(0.,dot(n,normalize(vec3(.71*s,.31,-.68*s))));
  float cool=(.53+.082*sin(time*1.41+point.x*.036))*max(0.,n.z*s);
  float glint=max(0.,dot(n,normalize(l+v)));
  if(material==19){
    // Выпуклая влажная поверхность, тёмный лимб и отражение окна. Тень
    // верхнего века не следует за зрачком при переводе взгляда.
    float r=length(portrait.xy);
    vec3 base=texture(faces,detail.zw).rgb;
    float rim=smoothstep(.15,.55,abs(detail.x));
    float eyelid=1.-.36*smoothstep(-.032,.182,detail.y+.083*rim);
    float aa=clamp(fwidth(r)*.57,.013,.081);
    float center=1.-smoothstep(.107-aa,.107+aa,r);
    vec3 tint=mix(vec3(.386,.245,.144),vec3(.201,.332,.397),smoothstep(.17,.53,cloth.b));
    vec3 wet=mix(tint,vec3(.074,.05,.042),center);
    // Тонкие радиальные волокна, внутреннее кольцо и тёмный ободок.
    // На общем плане они мельче пикселя, там оставляем базовую окраску.
    float show=1.-smoothstep(.012,.036,aa);
#ifndef COMPACT
    if(show>.02){
      float a=atan(portrait.y,portrait.x+.00001)*.15915494;
      vec2 thread=texture(grain,vec2(a*1.41,r*.13)).rb-.5;
      float limbus=smoothstep(.161,.205,r);
      float iris=1.+.62*thread.r+.28*thread.g-.56*limbus;
      vec3 gold=vec3(.17,.117,.037)*(1.-smoothstep(.111,.162,r+.027*thread.g));
      wet=mix((tint*iris+gold)*(.907-.41*portrait.y),vec3(.054,.039,.037),center);
    }
#endif
    float mask=1.-smoothstep(.194-aa,.213+aa,r);
    vec3 rgb=mix(base,wet,(.195+.292*show)*mask);
    rgb*=eyelid*(.87+.13*cover)*(.94+.26*key+.09*cool-.32*portrait.z);
    // Два отражения на влажной поверхности, в том числе свет из окна.
    vec2 delta=portrait.xy-vec2(.061,.039)+.012*v.xy;
    float pin=1.-smoothstep(.008,.025+aa*.52,length(delta*vec2(.95,1.27)));
    float light=pow(glint,161.)*.27+pin*.8+.38*(1.-smoothstep(.0,.032+aa*.47,length(delta+vec2(.11,-.019))));
    rgb+=vec3(.87,.947,1.)*light*(1.-portrait.z)*(.56+.44*cover);
    pixel=vec4(rgb,1.);return;
  }
  if(material==10||material==17){
    vec3 scan=texture(faces,portrait.xy).rgb;
    vec3 base=cloth*vec3(.817,.788,.818);
    // У боковых граней плоская UV-развёртка сильно растягивается.
    // Добавляем проекцию по виску от щеки до линии за ухом.
    float side=1.-smoothstep(.83,2.28,local.x);
    float blend=smoothstep(-1.3,1.94,local.x)*(1.-smoothstep(4.85,5.64,local.y));
#ifdef AIR
    vec2 grid=vec2(2.,2.);
#else
    vec2 grid=vec2(5.,2.);
#endif
    if(portraitLight&&side>.0){
      vec2 patchUV=vec2(.515+sign(local.z)*clamp(.302-.042*local.x+.008*local.y,.215,.349),
                        clamp(.633-.061*local.y-.014*local.x,.488,.615));
      vec2 cheekUV=portrait.xy+(patchUV-detail.xy)/grid;
      vec3 templeScan=texture(faces,cheekUV).rgb;
      scan=mix(scan,mix(templeScan,base,.391),side);
      blend=max(blend,side*.771);
    }
    float relief=0.;
#ifndef COMPACT
    if(portraitLight){
      // Расположение пор закреплено на координатах кожи. Соседние высоты
      // меняют отражение и дают разное освещение на склонах морщин.
      vec2 uv=detail.xy;
      vec2 pore=uv*vec2(5.72,7.85)+vec2(uv.y*.43,uv.x*.773);
      vec3 cell=texture(grain,pore).rgb-.5;
      float poreHeight=.56*cell.r+.25*cell.g+.19*cell.b;
      float band=1.-smoothstep(.004,.012,max(fwidth(uv.x),fwidth(uv.y)));
      vec2 texel=1./vec2(textureSize(faces,0));
      vec2 slope=vec2(texture(faces,portrait.xy+vec2(texel.x,0.)).g,
                      texture(faces,portrait.xy+vec2(0.,texel.y)).g)-scan.g;
      relief=band*blend*clamp(.17*poreHeight-.32*dot(slope,vec2(.54,.91)),-.105,.114);
      // Ограничиваем влияние высоких частот на тёмные участки и брови.
      relief*=smoothstep(.14,.43,scan.g)*(1.-.81*side);
      scan*=1.+relief*.55;
    }
#endif
    if(frost){
      base=mix(vec3(.92,.9,.85),base,smoothstep(.84,1.64,local.y));
      blend*=smoothstep(.68,1.16,local.y);
    }
    vec3 skin=mix(base,scan,blend);
    // Рассеянный свет под кожей мягче прямого. Синеватый контур со стороны
    // окна отличает теневую щёку от тёплой освещённой стороны лица.
    float wrap=clamp(.39+.61*cosine+relief,0.,1.);
    float shade=frost?.966:.613+.387*smoothstep(-.12,1.5,local.y);
    // Рассеянная тень волосяной кромки, от виска к уху.
    float temple=smoothstep(1.93,2.52,abs(local.z))*(1.-smoothstep(.6,1.96,local.x));
    shade*=1.-.19*temple*smoothstep(1.56,3.54,local.y);
    float underHat=1.-.12*smoothstep(3.43,4.76,local.y);
    float eyelid=1.-.1*(1.-smoothstep(.04,.44,abs(local.y-3.57)))*
       (1.-smoothstep(.21,.82,abs(abs(local.z)-1.21)))*blend;
    float lum=wrap*(.26+.74*cover);
    if(frost){
      // Под белой кромкой смягчаем стык кожи и первой линии волос.
      float line=min(2.2,1.188+.152*local.z*local.z);
      float stubble=1.-smoothstep(line-.22,line+.131,local.y);
      skin=mix(skin,vec3(.89,.834,.78),stubble*.82);
      // Мягкая тень вдоль губы и тёплый переход от кожи к основанию усов.
      float lip=abs(local.z);
      float halo=(1.-smoothstep(.151,.365,abs(local.y-1.827+.077*lip*lip)))*
                 (1.-smoothstep(1.42,2.17,lip))*smoothstep(1.21,2.73,local.x);
      skin=mix(skin,vec3(.826,.792,.744),halo*.83);
    }
    float transmit=(1.-cover)*smoothstep(-.31,.53,cosine)+edge*.23;
    skin*=vec3(1.+.091*transmit,1.-.023*transmit,1.-.024*transmit);
    if(frost)underHat*=1.-.118*smoothstep(3.49,4.52,local.y);
    vec3 fill=vec3(.516,.458,.439)+vec3(.29,.434,.59)*cool+vec3(.65,.377,.195)*back;
    vec3 light=vec3(.68,.596,.526)*lum;
    if(frost){
      fill=vec3(.47,.467,.49)+vec3(.26,.32,.4)*cool+vec3(.68,.377,.188)*back;
      light=vec3(.706,.631,.56)*lum;
    }
    vec3 rgb=skin*(fill+light)*shade*underHat*eyelid;
    float gloss=clamp(glint+.65*relief,0.,1.);
    float tZone=1.-smoothstep(.23,1.24,abs(local.z));
    float spec=pow(gloss,33.)*(.041+.043*tZone)+pow(gloss,8.)*.02;
    rgb+=vec3(1.,.886,.735)*spec*cover*eyelid;
    rgb+=edge*vec3(.237,.093,.052)*(.47+back);
#ifndef COMPACT
    rgb+=vec3(.031,.024,.021)*relief;
#endif
    if(frost&&local.y<2.407){
      // Направление подшёрстка совпадает с изгибом наружных прядей.
      float z=abs(local.z),y=local.y;
      float along=z+(.73*(y-1.57)+.092*sin(z*4.+y*4.))*smoothstep(.0,.8,z);
      float w=texture(grain,vec2(.433*along,.023*y)).g-.5;
      float mask=material==10?smoothstep(1.44,1.6,y+.128*z+.047*w)*
        (1.-smoothstep(1.81,2.203,y+.103*z*z+.081*w)):
        1.-smoothstep(1.055,1.232,y-.059*z*z+.115*w);
      float fiber=.142*w;
      if(hasFibres&&portraitLight){
        vec2 uv=vec2(.025+.175*along,.197-.121*(y-1.54));
        fiber+=.58*(texture(fibres,clamp(uv,vec2(.012),vec2(.482))).g-.784);
      }
      vec3 silver=mix(vec3(.798,.79,.78),vec3(.774,.731,.679),smoothstep(1.,1.63,y))*
                  (.856+.144*cover+fiber);
      rgb=mix(rgb,silver,mask*.884*smoothstep(.94,2.07,local.x));
    }
    pixel=vec4(rgb,1.);return;
  }
  if(material==15){
    float ao=detail.w>.5?.41+.59*detail.x:1.;
    float flush=bone==4||bone==7?smoothstep(1.43,3.83,local.y):.17;
    vec3 tint=cloth*mix(vec3(1.,.966,.98),vec3(1.07,.821,.836),flush);
    if(bone<2&&portraitLight){
      vec3 cheek=texture(faces,portrait.xy).rgb;
      tint=mix(tint,cheek*vec3(1.04,.952,.931),bone==1?.59:.77);
    }
    vec3 light=vec3(.44,.375,.336)+vec3(.7,.57,.45)*(.23+.77*key)*(.32+.68*cover)
              +vec3(.23,.36,.484)*cool+vec3(.46,.278,.154)*back;
    vec3 rgb=tint*light*ao+pow(glint,27.)*vec3(.099,.077,.061)*cover;
    rgb+=vec3(.133,.042,.013)*edge;
    if(bone==0){
      float occlusion=.527+.18*smoothstep(18.14,19.24,local.y)-.19*smoothstep(19.24,20.44,local.y);
      rgb*=vec3(.92,.9,.93)*occlusion;
    }else if(bone==1){
      rgb=rgb*vec3(.823,.796,.85)+vec3(.019,.007,.006);
      rgb*=1.-.154*smoothstep(3.,4.75,local.y);
    }
    pixel=vec4(rgb,1.);return;
  }
  vec3 albedo=pow(cloth,vec3(2.2));
  bool hair=material==11,fur=material==12,wool=material==13||material==18;
  float velvet=0.,pile=0.,coverage=1.,sheen=0.;
  float ao=detail.w>.5?detail.z:1.;
  if(hair||fur){
    // Раскладка ворса в локальных координатах остаётся на поверхности,
    // даже когда камера вращается, а голова или варежка меняет направление.
    bool lock=detail.w>.79&&detail.w<.98;
    bool fly=lock&&detail.w>.885;
    float seed=lock?fract(detail.w*255.*.419):.51;
    float y=local.y,z=local.z,x=local.x;
    float across=z+.36*x+.13*sin(y*.87+z*1.53)+.071*sin(2.5*y+z*1.4);
    if(frost&&hair&&!lock){
      float arc=atan(z,.18-x)*3.3+.187*sin(1.76*y+.81*z)+.115*sin(2.33*y-.81*x);
      across=mix(arc,across,smoothstep(.22,2.24,x));
    }
    vec2 weave=vec2(across,-y);
    if(lock){
      float lengthwise=fur?1.03:fly?3.11:5.14;
      weave=vec2(4.6*seed+detail.x*(fur?(fly?.058:.31):fly?.113:.85),detail.y*lengthwise);
    }else if(detail.w>.5){
      vec2 trim=bone==0?vec2(35.,4.6):bone==1?vec2(26.,2.08):vec2(16.,2.4);
      weave=detail.xy*(fur?trim:frost?vec2(12.,5.9):vec2(23.,6.2));
    }else if(!frost&&hair){
      weave.x=atan(z+.26,x+.62)*2.7+.13*sin(y*1.2+z)+.81*clamp(.19*(y-2.),0.,1.);
    }
    float warp=.042*sin(2.4*weave.x+1.6*weave.y)+.018*sin(3.71*weave.y-4.1*weave.x);
    if(fly)warp*=.38;
    vec2 uv=weave+vec2(warp,seed);
    vec2 fibre=texture(grain,uv*vec2(.433,.033)).rg-.5;
    float height=.64*fibre.r+.29*fibre.g;
    if(hasFibres&&portraitLight){
      // Четыре образца волокон. Зеркальное повторение не смешивает
      // соседние прямоугольники, включая уменьшенные уровни текстуры.
      bool grey=frost&&hair;
      vec2 tile=fur?vec2(1.,0.):!grey?vec2(0.,1.):seed<.52?vec2(0.):vec2(1.);
      vec2 density=fur?vec2(.24,.48):grey?vec2(.214,.121):vec2(.25,.135);
      vec2 swatch=1.-abs(mod(uv*density,2.)-1.);
      float tuft=texture(fibres,(tile+.021+.958*swatch)*.5).g;
      float mean=fur?.864:!grey?.456:seed<.52?.785:.866;
      height=height*.4+clamp((tuft-mean)*(fur?3.55:grey?2.77:1.9),-.58,.52);
    }
#ifndef COMPACT
    if(portraitLight){
      vec3 along=portrait*inversesqrt(max(.037,dot(portrait,portrait)));
      float slope=abs(dot(along,normalize(v+l)));
      vec2 whirl=texture(grain,uv*vec2(.092,.014)).rg-.5;
      vec2 single=uv*vec2(1.27,.022)+vec2(.009*whirl.x+.006*fibre.r,seed);
      vec3 strand=texture(grain,single).rgb-.5;
      float crest=slope+.126*whirl.g+.149*strand.r;
      sheen=(exp2(-49.*crest*crest)+.26*exp2(-13.*slope*slope))*
        (.23+.77*key)*(.32+.68*cover)*(lock?.77:.51);
      float width=fwidth(detail.x);
      float resolve=1.-smoothstep(.04,.376,width);
      if(lock){
        // Между тонкими волосками просвечивает нижний слой. На расстоянии
        // сводим их к единой пряди до того, как они начнут мерцать.
        float side=abs(2.*detail.x-1.);
        float ends=abs(2.*detail.y-1.);
        float fray=max(.99*side,ends*ends*ends);
        float density=.749+.91*strand.g+.23*fibre.r+.47*height;
        coverage=mix(fly?.88:1.,smoothstep(-.265,.23,density-fray),resolve);
        coverage*=1.-(fly?.32:.17)*smoothstep(.76,1.,ends);
        height+=.28*strand.r+.17*strand.b;
      }else if(hair&&!frost&&detail.w>.985){
        float fringe=smoothstep(.919,1.,detail.y)*smoothstep(.72,1.9,x)*smoothstep(3.1,4.,y);
        float feather=.57+.65*strand.g+.23*fibre.g;
        coverage=1.-fringe*feather;
        height-=.081*fringe;
      }
      if(softEdges)coverage=clamp(coverage,0.,1.);
      else if(coverage<.41)discard;
      else coverage=1.;
      height+=.163*whirl.r+.121*strand.g;
      glint=clamp(glint+.064*whirl.g+.077*fibre.r,0.,1.);
    }
#else
    // Упрощённое освещение следует гребням, уже содержащимся в карте ворса.
    sheen=.44*glint*glint*max(0.,.56+fibre.r);
    if(hair&&frost&&lock){
      height=.83*height+.32*fibre.g;
      ao=.69+.31*ao;
    }
#endif
    pile=clamp(height,-.55,.61);
    float value=clamp(.806+height,frost?.19:.25,1.48);
    albedo*=value*(.23+.77*ao);
    velvet=(.012+.092*pow(glint,12.)+.061*edge)*value;
  }else if(wool){
    vec2 uv=vec2(local.z-.48*local.x,local.y+local.x*.63);
    if(detail.w>.5)uv=detail.xy*vec2(material==18?21.:bone==0?30.:12.,24.);
    vec2 yarn=texture(grain,uv*.22).rg-.5;
    float fleck=.47*yarn.x+.27*yarn.y;
#ifndef COMPACT
    bool knit=material==18;
    vec2 loop=knit?uv*vec2(15.,18.):uv*vec2(49.,39.);
    float aa=1.-smoothstep(.92,3.14,max(fwidth(loop.x),fwidth(loop.y)));
    float yarnHeight=knit?cos(loop.y+2.08*cos(loop.x)):sin(loop.y+.42*sin(loop.x))*cos(loop.x);
    fleck+=aa*yarnHeight*(knit?.284:.145);
    float nap=texture(grain,uv*vec2(.073,.017)).b-.5;
    fleck+=nap*.173;
#endif
    albedo*=ao*ao*(.93+fleck);
    velvet=(.018+.12*edge)*(.8+fleck);
    if(bone==0)albedo*=1.-.35*smoothstep(13.,18.7,local.y);
  }
  vec3 lit=vec3(.131,.102,.107)+vec3(1.,.68,.464)*((.23+.77*cover)*1.47*key+.72*back);
  lit+=vec3(.37,.71,1.02)*cool;
  if(frost){
    lit=vec3(.154,.161,.204)+vec3(.89,.82,.78)*key*(.16+.84*cover)+
        vec3(.263,.41,.741)*cool+vec3(1.04,.49,.172)*back;
    lit*=.43+.57*smoothstep(98.4,102.7,point.y+abs(point.z-56.)*.38);
  }
  float depth=.51+.49*table;
  vec3 rgb=albedo*lit*depth;
  rgb+=vec3(.96,.49,.177)*edge*(.011+.33*back+.118*key*cover)*depth;
  if(material==20){
    // Кабошон. Внутренние грани подхватывают холодный свет неба,
    // снаружи отражаются окно и тёплая лампа.
    vec3 ray=reflect(-v,n);
    float core=pow(max(0.,dot(ray,normalize(vec3(.64,-.57,.51)))),6.);
    float reflection=smoothstep(.88,.96,ray.y);
    rgb=albedo*(.34+.42*key+1.73*core)+vec3(.023,.16,.241)*edge;
    rgb+=vec3(.612,.878,1.)*(pow(glint,104.)*3.1+reflection*.63)*cover;
  }else if(material==14){
    rgb+=vec3(1.,.747,.26)*pow(glint,36.)*1.91*cover;
  }else{
    rgb+=velvet*vec3(.88,.762,.672)*(.28+.72*cover)*ao;
    rgb+=albedo*pow(glint,9.)*(wool?.16:.26)*cover;
  }
  if(frost&&(hair||fur)){
    // Многократное рассеяние в белом ворсе. Лента удерживает форму
    // пряди, а цвет и блик непрерывно переходят между волокнами.
    float warm=smoothstep(-3.,3.,local.z);
    vec3 tone=mix(vec3(.942,.962,1.),vec3(1.,.962,.913),warm);
    float root=(1.-ao)*.167;
    float contour=smoothstep(.03,.93,key);
    float falloff=.674+.147*contour+.062*back+.039*edge+.049*cool-root;
    if(fur){
      falloff+=.027+.046*smoothstep(4.49,5.23,local.y);
      if(bone==1)falloff-=.104*smoothstep(5.96,6.45,local.y);
    }else{
      falloff-=.091*smoothstep(.35,2.1,local.y)*(1.-smoothstep(2.42,3.51,local.x));
      falloff-=.093*smoothstep(3.49,5.5,local.y);
      falloff-=.082*(1.-smoothstep(-5.83,-2.61,local.y));
    }
    if(hair){
      bool brows=local.y>3.74&&local.x>1.3&&abs(local.z)<2.21;
      if(brows)falloff*=.708;
      else falloff*=.98-.086*smoothstep(.2,1.23,local.y);
    }
    float shade=falloff*(.848+.152*cover)+pile*(fur?.323:.28);
#ifdef COMPACT
    if(hair)shade=.41*shade+.59*(.681+.089*contour+.286*pile);
#endif
    if(hair&&local.y>.95&&local.y<2.49){
      float lip=(1.-smoothstep(1.23,1.83,abs(local.z)))*smoothstep(1.93,2.71,local.x)*
        (1.-smoothstep(.338,.771,abs(local.y-1.72)));
      float end=detail.y;
      shade*=1.-lip*(.214-.239*smoothstep(.04,.75,end));
      tone*=mix(vec3(1.),mix(vec3(1.077,.952,.84),vec3(1.018,.988,.958),end),lip);
    }
    vec3 silk=(.41*pow(glint,18.)*cover+sheen*(.91+.79*pile))*vec3(.115,.111,.098);
    rgb=mix(finish(rgb),tone*shade+silk,fur?.93:.865);
    pixel=vec4(rgb,coverage);return;
  }
  if(hair)rgb+=sheen*(.086+.113*pile)*mix(cloth,vec3(.836,.743,.64),.33);
  pixel=vec4(finish(rgb+vec3(.002,.001,.004)),coverage);
}`;
  const lightVertex=header+breeze+`
layout(location=0) in vec4 dotSize;
layout(location=1) in vec4 tint;
layout(location=2) in float shift;
uniform float sway;
uniform float pixels;
uniform float clock;
out vec3 color;
void main(){
  vec3 source=dotSize.xyz+vec3(0.,shift*sway,0.);
#ifdef SPRUCE
  source+=swayBranch(source,clock);
#endif
  vec4 q=project(source);
  q.z-=min(.012,dotSize.w*.00013);
  gl_Position=q;
  gl_PointSize=clamp(dotSize.w*2.*pixels/q.w,2.,220.);
  float shimmer=tint.w==0.?1.:garland(clock,dotSize.xyz)*(.94+.06*cos(clock*3.1+tint.w));
  color=tint.rgb*shimmer;
}`;
  const lightPixel=`#version 300 es
precision highp float;
in vec3 color;
out vec4 pixel;
void main(){
  vec2 uv=gl_PointCoord*2.-1.;
  float r=dot(uv,uv);
  float a=.97*exp(-r*115.)+.34*exp(-r*13.)+.134*exp(-r*4.2);
  a+=.125*exp(-abs(uv.y)*95.-abs(uv.x)*3.2);
  pixel=vec4(color*a,min(1.,a*.81));
}`;
  // Снег живёт в координатах модели. Ближние кристаллы закрывают ветки,
  // дальние отсекаются буфером глубины. Буфер частиц пересылать не требуется.
  const flakeVertex=header+`
uniform float clock;
uniform float surge;
uniform float pixels;
out vec3 detail;
float randomN(float x){
  vec3 p=fract(vec3(x)*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
void main(){
  float i=float(gl_VertexID)+1.;
  float a=randomN(i),b=randomN(i+694.),c=randomN(i+345.),seed=randomN(i+84.);
  float phi=a*6.2831853;
  float t=clock*(.7+seed*.5)+a*12.;
  float h=fract(c-clock*(.047+.056*seed));
  float radius=sqrt(b)*832.;
  float y=h*1220.-60.,fade=smoothstep(.04,.18,h)*(1.-smoothstep(.88,1.,h));
  float drift=16.*sin(t)+5.*sin(t*1.7);
  float tail=0.;
  if(i>160.){
    float age=surge-b*1.17;
    float start=258.+550.*c;
    float speed=77.+110.*seed;
    float elapsed=max(0.,age);
    radius=(879.-start)*.386+4.+speed*(1.-exp(-elapsed*1.37));
    phi+=.15*elapsed+.04*sin(elapsed*6.+a*7.);
    y=start+elapsed*(58.+seed*21.-(111.+61.*b)*elapsed);
    fade=smoothstep(0.,.11,age)*(1.-smoothstep(1.34,2.4,age))*smoothstep(42.,124.,y);
    tail=.52;
  }
  vec3 p=vec3(radius*cos(phi)+drift,y,radius*sin(phi)+11.*cos(t*.86));
  vec4 q=project(p);gl_Position=q;
  float w=clamp((2.3+seed*6.2)*pixels/max(.4,q.w),2.,24.);
  gl_PointSize=w;
  detail=vec3(fade*(.25+.21*seed+tail)*(.86+.14*cos(t*3.1)),t*.51,w);
}`;
  const flakePixel=`#version 300 es
precision highp float;
in vec3 detail;
out vec4 pixel;
void main(){
  vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);
  float a=exp2(-r*4.86);
  if(detail.z>7.){
    float ray=cos((atan(p.y,p.x)+detail.y)*6.);
    a+=smoothstep(.6,.95,ray)*.59*(1.-smoothstep(.29,.83,r));
  }
  a*=detail.x;
  pixel=vec4(vec3(.79,.92,1.)*a,a);
}`;
  function basis(yaw,pitch){
    const u=sin(yaw),v=cos(yaw),t=sin(pitch),s=cos(pitch);
    return [v,-u*t,u*s,0,s,t,-u,-v*t,v*s];
  }
  const I=basis(0,0),empty=[0,0,0];
  const colors={gold:[1,.5,.09],red:[1,.08,.02],ice:[.31,.72,1],white:[1,.89,.58]};
  globalThis.ebMiniLight=(canvas,air,fine,tree=false)=>{
    const g=canvas.getContext('webgl2',{alpha:true,antialias:fine,stencil:false,powerPreference:'low-power',premultipliedAlpha:true});
    if(!g)return null;
    const multisample=fine&&!tree&&g.getParameter(g.SAMPLES)>1;
    const items=[],allocated=[],parallel=g.getExtension('KHR_parallel_shader_compile');
    function own(type){
      const o=g['create'+type]();allocated.push(()=>g['delete'+type](o));return o;
    }
    function program(vs,fs){
      const p=own('Program');
      for(const [text,type] of [[vs,g.VERTEX_SHADER],[fs,g.FRAGMENT_SHADER]]){
        const s=g.createShader(type);
        g.shaderSource(s,text);g.compileShader(s);g.attachShader(p,s);g.deleteShader(s);
      }
      g.linkProgram(p);
      return {p};
    }
    function link(loc){
      const {p}=loc;
      if(!g.getProgramParameter(p,g.LINK_STATUS)){
        throw Error(g.getAttachedShaders(p).map(s=>g.getShaderInfoLog(s)).join(' ')+g.getProgramInfoLog(p));
      }
      const total=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);
      for(let j=0;j<total;j++){
        const name=g.getActiveUniform(p,j).name;
        loc[name]=g.getUniformLocation(p,name);
      }

    }
    const modes=(fine?'':'#define COMPACT\n')+(air?'#define AIR\n':'')+(tree?'#define SPRUCE\n':'');
    // Одинаковая волна на лампочках и освещённой ими поверхности. Фары горят ровно.
    const garland=header+modes+`
#ifdef SPRUCE
uniform float joy;
#endif
float garland(float t,vec3 p){
#ifdef SPRUCE
  float wave=.5+.5*cos(p.y*.026-t*1.93+p.x*.0046);
  float rise=joy*477.-p.y;
  float gild=smoothstep(-60.,115.,rise);
  float sweep=1.-smoothstep(0.,222.,abs(rise-58.));
  return .57+.86*wave*wave+.19*sin(p.x*.08+t*2.7)+gild*.59+sweep*1.72;
#elif defined(COMPACT)
  return .96+.04*sin(t*3.1+p.x*.018);
#else
#ifdef AIR
  float belt=smoothstep(474.,531.,p.y)*(1.-smoothstep(623.,677.,p.y));
  float wave=cos(p.x*.011-t*1.52);
#else
  float belt=smoothstep(122.,134.,p.y)*(1.-smoothstep(142.,152.,p.y));
  float wave=cos(p.x*.027+t*1.88);
#endif
  float u=.5+.5*wave;
  return mix(.99+.01*wave,.79+.68*u*u*u,belt);
#endif
}
`;
    const solid=program(vertex.replace(header,header+modes),fragment.replace(header,()=>garland));
    const bulbs=program(lightVertex.replace(header,()=>garland),lightPixel);
    const depth=program(vertex,`#version 300 es
precision highp float;
void main(){}`);
    const center=tree?[0,503,0]:air?[768,512,0]:[494,116,0],extent=tree?605:air?842:572;
    const key=basis(-.73,.91),behind=basis(2.51,.75),east=basis(.66,.32),west=basis(-1.06,-.2);
    const volume=tree?[864,1160,864]:air?[1640,1010,690]:[1100,310,210],field=own('Texture');
    // Пейзажи берём из уже загруженных кадров маршрута. Один раз при первой
    // встрече подготавливаем отражение. Смена качества не держит в GPU два фона.
    const scenery=[],env=new Image();
    let route=tree?2:air?4:1;
    function reflectionAt(index,img){
      g.activeTexture(g.TEXTURE2);
      if(!scenery[index]){
        const map=scenery[index]=own('Texture');
        g.bindTexture(g.TEXTURE_2D,map);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.MIRRORED_REPEAT);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
        g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([75,92,127,255]));
      }
      if(img?.naturalWidth){
        g.bindTexture(g.TEXTURE_2D,scenery[index]);
        g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
        g.generateMipmap(g.TEXTURE_2D);
      }
      return scenery[index];
    }
    const reflected=new Set();
    function bindSky(scene,plates){
      if(scene)route=scene;
      const s=air?4:route;
      g.uniform1f(solid.blueHour,air ? .71 : max(0,1-Math.abs(2-s)));
      g.uniform1f(solid.platform,air?0:max(0,1-Math.abs(3-s)));
      if(!fine)return;
      // Относительное положение фонарей вычисляется из того же пути, что
      // и координата поезда. Интенсивность источника падает на стыках.
      const index=(Math.floor(s)-1)%3,after=(index+1)%3,t=s-Math.floor(s);
      function get(i){
        const source=air||tree?env:plates?.[i];
        if(!reflected.has(i)&&source?.naturalWidth){
          reflected.add(i);return reflectionAt(i,source);
        }
        return scenery[i]||reflectionAt(i);
      }
      const a=get(index),b=t>0?get(after):a;
      g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,a);g.uniform1i(solid.backdrop,2);
      if(!air){
        g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,b);g.uniform1i(solid.nextView,4);
        g.uniform1f(solid.passage,t);
      }
    }
    if(fine&&tree)env.src='assets/eb/line-3-576.webp';
    if(fine&&air){
      const large=document.querySelector('.panorama')&&getComputedStyle(document.querySelector('.panorama')).getPropertyValue('--art').includes('1680');
      env.src='assets/eb/horizon-'+(large?'1680':'900')+'.webp';
    }
    const grain=own('Texture'),atlas=own('Texture'),shadow=own('Framebuffer');
    const noise=new Uint8Array(128*128*4);
    let seed=4130;
    for(let i=0;i<noise.length;i++)noise[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24;
    g.bindTexture(g.TEXTURE_2D,grain);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,128,128,0,g.RGBA,g.UNSIGNED_BYTE,noise);
    g.generateMipmap(g.TEXTURE_2D);
    const resolution=fine?2048:1024;
    g.bindTexture(g.TEXTURE_2D,atlas);
    g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT16,resolution,resolution,0,g.DEPTH_COMPONENT,g.UNSIGNED_SHORT,null);
    for(const [param,value] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],
      [g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])
      g.texParameteri(g.TEXTURE_2D,param,value);
    g.bindFramebuffer(g.FRAMEBUFFER,shadow);
    g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,atlas,0);
    g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
    g.bindFramebuffer(g.FRAMEBUFFER,null);
    // На слабых устройствах ограничиваемся статическим атласом. В полной
    // версии для подвижного источника выделено ещё 640² × 2 байта глубины.
    const lampSize=640;
    const lampMap=tree?atlas:fine?own('Texture'):null,lampFrame=fine&&!tree?own('Framebuffer'):null;
    let dynamic=false;
    if(fine&&!tree){
      g.bindTexture(g.TEXTURE_2D,lampMap);
      g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT16,lampSize,lampSize,0,g.DEPTH_COMPONENT,g.UNSIGNED_SHORT,null);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);
      g.bindFramebuffer(g.FRAMEBUFFER,lampFrame);
      g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,lampMap,0);
      g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
      dynamic=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;
      g.bindFramebuffer(g.FRAMEBUFFER,null);
    }
    const vao=own('VertexArray'),vbo=own('Buffer');
    g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vbo);
    function attrib(id,n,type,norm,stride,at){
      g.enableVertexAttribArray(id);g.vertexAttribPointer(id,n,type,norm,stride,at);
    }
    function vertexLayout(){
      attrib(0,3,g.FLOAT,false,24,0);
      for(let i=1;i<=3;i++)attrib(i,4,g.UNSIGNED_BYTE,true,24,8+i*4);
    }
    vertexLayout();
    const stars=own('VertexArray'),lampBuffer=own('Buffer');
    g.bindVertexArray(stars);g.bindBuffer(g.ARRAY_BUFFER,lampBuffer);
    attrib(0,4,g.FLOAT,false,36,0);attrib(1,4,g.FLOAT,false,36,16);attrib(2,1,g.FLOAT,false,36,32);
    let count=0;
    function project(s,eye,target,w,h,lens){
      g.useProgram(s.p);
      g.uniformMatrix3fv(s.eye,false,eye);
      g.uniform3fv(s.subject,target);
      g.uniform2f(s.size,w,h);g.uniform1f(s.lens,lens);
    }
    // Разделяем только то, что не умещается в кадре. Смежные видимые
    // фрагменты снова образуют один вызов GPU. Матрица та же, что у project().
    let clipEye,clipTarget,halfW,halfH,invLens,compactIndex=false;
    function outside(b,k){
      const e=clipEye,t=clipTarget;
      const x=b[k]-t[0],y=b[k+1]-t[1],z=b[k+2]-t[2],a=b[k+3],c=b[k+4],d=b[k+5];
      const far=e[2]*x+e[5]*y+e[8]*z-Math.abs(e[2])*a-Math.abs(e[5])*c-Math.abs(e[8])*d;
      const w=1-far*invLens;
      return Math.abs(e[0]*x+e[3]*y+e[6]*z)>halfW*w+Math.abs(e[0])*a+Math.abs(e[3])*c+Math.abs(e[6])*d||
        Math.abs(e[1]*x+e[4]*y+e[7]*z)>halfH*w+Math.abs(e[1])*a+Math.abs(e[4])*c+Math.abs(e[7])*d;
    }
    function submit(indexed,offset,count,small=compactIndex){
      if(indexed)g.drawElements(g.TRIANGLES,count,small?g.UNSIGNED_SHORT:g.UNSIGNED_INT,offset*(small?2:4));
      else g.drawArrays(g.TRIANGLES,offset,count);
    }
    function submitParts(b,indexed,offset,count){
      let from=0;
      for(let k=0,i=0;k<b.length;k+=6,i+=2304){
        if(!outside(b,k))continue;
        if(i>from)submit(indexed,offset+from,i-from);
        from=i+2304;
      }
      if(from<count)submit(indexed,offset+from,count-from);
    }
    let wheelTime=0,impulse=0;
    const carriage=id=>id==='cab'||id==='pane-cab'?1:id==='coach'||id==='pane-coach'?-.81:0;
    function draw(s,angle,d,track,pass='opaque'){
      g.bindVertexArray(vao);
      const c=cos(angle),v=sin(angle);
      const wheels=[c,v,0,-v,c,0,0,0,1],prop=[1,0,0,0,c,v,0,-v,c];
      for(const {id,pivot,offset,count,bounds,indexed} of items){
        if((pass==='glass')!==id.startsWith('pane-'))continue;
        if(pass==='blur'&&id!=='propeller')continue;
        // На карту стационарных теней не должны попадать вращающиеся лопасти
        // и шатуны. Сплошной бандаж остаётся опорой контактной тени колеса.
        if(s===depth&&pass==='opaque'&&(id==='propeller'||id==='sleepers'||id.startsWith('link')))continue;
        if(!track&&(id==='track'||id==='sleepers'))continue;
        const clip=s!==depth&&clipEye&&bounds;
        if(clip&&bounds.length===6&&outside(bounds,0))continue;
        g.uniform1f(s.sleepers,id==='sleepers'?((angle*15%1080)+1080)%1080:0);
        let move=empty,rot=I;
        if(id.startsWith('wheel'))rot=wheels;
        if(id==='propeller')rot=prop;
        if(tree&&id.startsWith('bauble')){
          const a=.072*sin(wheelTime*1.86+pivot[1]*.015)+.032*sin(wheelTime*2.45+pivot[0]*.05)
            +impulse*.23*sin(wheelTime*6.2+pivot[1]*.018);
          rot=[cos(a),sin(a),0,-sin(a),cos(a),0,0,0,1];
        }
        if(id.startsWith('helm-')){
          const a=globalThis.ebMiniHelm(wheelTime,id==='helm-near'?1:-1);
          const x=cos(a),y=sin(a);
          rot=[x,y,0,-y,x,0,0,0,1];
        }
        const shift=carriage(id);
        if(shift)move=[0,d*shift,0];
        if(s!==depth)g.uniform1f(s.pinned,shift?1:0);
        if(id==='link0')move=[6.5*c,6.5*v,0];
        if(id==='link1')move=[-6.5*v,6.5*c,0];
        g.uniform3fv(s.move,move);g.uniform3fv(s.pivot,pivot);g.uniformMatrix3fv(s.spin,false,rot);
        if(clip&&bounds.length>6)submitParts(bounds,indexed,offset,count);
        else submit(indexed,offset,count);
      }
    }
    // Затухание отдельных ламп в пространстве. Стоимость выборки в кадре
    // остаётся постоянной и не зависит от числа огней.
    function illuminate(lights){
      const step=(tree?12:air?12:5)*(fine?1:1.6);
      const [w,h,d]=volume.map(n=>Math.ceil(n/step));
      const grid=new Uint8Array(w*h*d*4);
      for(const {p,r,hue} of lights){
        const [a,b,c]=p.map((v,i)=>(.5+(v-center[i])/volume[i])*[w,h,d][i]-.5);
        const radius=max(2.2,r*1.6/step),tint=colors[hue]||colors.gold;
        for(let z=max(0,Math.floor(c-radius));z<=min(d-1,c+radius);z++)
          for(let y=max(0,Math.floor(b-radius));y<=min(h-1,b+radius);y++)
            for(let x=max(0,Math.floor(a-radius));x<=min(w-1,a+radius);x++){
              const f=max(0,1-((x-a)**2+(y-b)**2+(z-c)**2)/(radius*radius));
              const at=4*((z*h+y)*w+x),value=f**5*310;
              for(let k=0;k<3;k++)grid[at+k]=min(255,grid[at+k]+value*tint[k]);
            }
      }
      g.bindTexture(g.TEXTURE_3D,field);
      g.texImage3D(g.TEXTURE_3D,0,g.RGBA8,w,h,d,0,g.RGBA,g.UNSIGNED_BYTE,grid);
      for(const axis of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T,g.TEXTURE_WRAP_R])g.texParameteri(g.TEXTURE_3D,axis,g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_3D,g.TEXTURE_MIN_FILTER,g.LINEAR);
    }
    // Сборка сетки и компиляция трёх программ идут параллельно. Если драйвер
    // поддерживает опрос, ждём готовности, не блокируя интерфейс через LINK_STATUS.
    const salon=tree?null:program(salonVertex.replace(header,header+modes),salonPixel.replace(header,header+modes));
    const flakes=tree?program(flakeVertex,flakePixel):null;
    // Карту самозатенения строим только при осмотре с близкого расстояния.
    // Дальний план и экономный режим не содержат дополнительного прохода.
    const contour=fine&&!tree?program(salonVertex.replace(header,header+modes+'#define FIGURE_SHADOW\n'),`#version 300 es
precision highp float;
void main(){}`):null;
    const programs=[solid,bulbs,depth,salon,flakes,contour].filter(Boolean);
    let pose,cast,distantCast,portraits;
    // Вторая сетка живёт в самостоятельном буфере, без копии кузова или
    // текстуры лиц. Создаём её только при явном открытии режима осмотра.
    function uploadPortraits(mesh){
      if(portraits||!distantCast)return;
      if(!mesh.indices)globalThis.ebMiniPack(mesh);
      const {chunks,starts,count}=mesh.groups.get('salon');
      const array=own('VertexArray');
      g.bindVertexArray(array);g.bindBuffer(g.ARRAY_BUFFER,own('Buffer'));
      vertexLayout();
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,own('Buffer'));
      g.bufferData(g.ELEMENT_ARRAY_BUFFER,mesh.indices,g.STATIC_DRAW);
      g.bufferData(g.ARRAY_BUFFER,mesh.vertices*24,g.STATIC_DRAW);
      let offset=0;
      for(const chunk of chunks){
        g.bufferSubData(g.ARRAY_BUFFER,offset,chunk);
        offset+=chunk.byteLength;
      }
      portraits={offset:0,count,starts,zones:distantCast.zones,array,small:mesh.indices.BYTES_PER_ELEMENT===2};
    }
    // Для панорамы хватает 88 пикселей на портрет. После открытия 3D
    // переиспользуем тот же слот, без двух копий лиц в видеопамяти.
    const faces=tree?null:own('Texture'),transport=air?'air':'train';
    const film=tree?null:new Image();
    if(film)film.src='assets/eb/mini-faces-'+transport+'-lite.webp?v=261230a';
    let strands,disposed=false,loadingDetails;
    function textile(unit,tex,image,levels){
      g.activeTexture(unit);g.bindTexture(g.TEXTURE_2D,tex);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LEVEL,levels);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);
      g.generateMipmap(g.TEXTURE_2D);
    }
    function prepareDetails(){
      if(tree||document.documentElement.classList.contains('save-data'))return;
      if(loadingDetails)return loadingDetails;
      async function layer(file,fur){
        const image=new Image();
        image.src='assets/eb/mini-'+file+'.webp?v=261230c';
        try{await image.decode();}catch{return;}
        if(disposed||g.isContextLost())return;
        if(fur){
          strands=own('Texture');
          textile(g.TEXTURE8,strands,image,fine?6:4);
        }else textile(g.TEXTURE6,faces,image,4);
      }
      // Отсутствие любой из двух карт не мешает осмотру и анимации.
      loadingDetails=Promise.all([layer((fine?'portrait-':'faces-')+transport,false),
        layer(fine?'fibres':'fibres-lite',true)]);
      return loadingDetails;
    }
    async function ready(){
      if(film)await film.decode();
      if(!parallel)return;
      const deadline=performance.now()+4000;
      while(performance.now()<deadline&&!g.isContextLost()&&
          programs.some(({p})=>!g.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR))){
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
    }
    function upload(mesh){
      for(const program of programs)link(program);
      illuminate(mesh.lights);
      if(film)textile(g.TEXTURE6,faces,film,2);
      items.length=0;
      g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vbo);
      if(!mesh.indices)globalThis.ebMiniPack(mesh);
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,own('Buffer'));
      compactIndex=mesh.indices.BYTES_PER_ELEMENT===2;
      g.bufferData(g.ELEMENT_ARRAY_BUFFER,mesh.indices,g.STATIC_DRAW);
      g.bufferData(g.ARRAY_BUFFER,mesh.vertices*24,g.STATIC_DRAW);
      let offset=0;
      for(const {id,pivot,chunks,count,start,indexed,bounds,starts} of mesh.groups.values()){
        if(id==='salon'){
          // Консервативная граница с учётом рук и качания, для каждого места.
          const zones=new Float32Array(mesh.actors.length*6);
          mesh.actors.forEach(({origin:[x,y,z],k},i)=>zones.set([x,y+14*k,z,21*k,21*k,20*k],6*i));
          distantCast={offset:start,count,starts,zones,array:vao,small:compactIndex};
          pose=globalThis.ebMiniPose(mesh.actors);
        }else items.push({id,pivot,offset:start,count,bounds,indexed});
        for(const chunk of chunks){
          g.bufferSubData(g.ARRAY_BUFFER,offset*24,chunk);offset+=chunk.length/6;
        }
      }
      count=mesh.lights.length;
      const lights=new Float32Array(mesh.lights.flatMap(({p,r,hue,phase,id})=>[...p,r,...(colors[hue]||colors.gold),phase,carriage(id)]));
      g.bindVertexArray(stars);g.bindBuffer(g.ARRAY_BUFFER,lampBuffer);g.bufferData(g.ARRAY_BUFFER,lights,g.STATIC_DRAW);
      // Карта теней неподвижных деталей нужна только при сборке сцены.
      g.enable(g.DEPTH_TEST);
      g.bindFramebuffer(g.FRAMEBUFFER,shadow);
      g.viewport(0,0,resolution,resolution);
      g.clear(g.DEPTH_BUFFER_BIT);
      const half=resolution/2;
      for(const [x,y,dir] of [[0,0,key],[1,0,behind],[1,1,west],[0,1,east]]){
        g.viewport(x*half,y*half,half,half);
        project(depth,dir,center,extent*2,extent*2,1e7);
        draw(depth,0,0,true);
      }
      g.bindFramebuffer(g.FRAMEBUFFER,null);
    }
    // Для панорамы фонарь передаётся из winter-line, для свободного осмотра
    // источник движется по дуге, позволяя рассмотреть рельеф на паузе вращения.
    function lampAt(time,travel,scene){
      if(tree)return [310*sin(time*.45),558+240*cos(time*.37),544,5.7];
      if(air){
        const x=scene?1120-travel*1320:810+462*sin(time*.45);
        return [x,706+42*cos(time*.64),454,4.2];
      }
      return [494+sin(time*.56)*534,193,241,1.52];
    }
    let studio,depthCast;
    function bindPose(shader,time,sway){
      g.uniformMatrix3x4fv(shader['joints[0]'],false,bones);
      g.uniform1f(shader.time,time);g.uniform1f(shader.sway,air?0:sway);
      g.uniform4uiv(shader['expressions[0]'],pose.expression);
      g.uniform4uiv(shader['intents[0]'],pose.intent);
    }
    function drawCast(){
      g.bindVertexArray(cast.array);
      if(clipEye){
        let start=0;
        for(let j=0;j<cast.starts.length-1;j++){
          if(!outside(cast.zones,j*6))continue;
          if(cast.starts[j]>start)submit(true,cast.offset+start,cast.starts[j]-start,cast.small);
          start=cast.starts[j+1];
        }
        if(start<cast.count)submit(true,cast.offset+start,cast.count-start,cast.small);
      }else submit(true,cast.offset,cast.count,cast.small);
    }
    let bones,beam;
    function contact(target,span,time,sway){
      if(!contour||!dynamic||span>(air?260:142)||span<.1)return 0;
      if(!studio){
        studio=own('Framebuffer');depthCast=own('Texture');
        g.activeTexture(g.TEXTURE7);
        g.bindTexture(g.TEXTURE_2D,depthCast);
        g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT16,512,512,0,g.DEPTH_COMPONENT,g.UNSIGNED_SHORT,null);
        for(const [p,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],
          [g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],
          [g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL]]){
          g.texParameteri(g.TEXTURE_2D,p,v);
        }
        g.bindFramebuffer(g.FRAMEBUFFER,studio);
        g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,depthCast,0);
        g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
        if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){
          g.bindFramebuffer(g.FRAMEBUFFER,null);dynamic=false;return 0;
        }
      }
      const width=max(air?57:29,min(air?180:103,span*.96));
      beam=basis((target[2]<0?Math.PI:0)-.791+.115*sin(time*.78),.63+.04*cos(time*.84));
      g.bindFramebuffer(g.FRAMEBUFFER,studio);g.viewport(0,0,512,512);g.clear(g.DEPTH_BUFFER_BIT);
      project(contour,beam,target,width,width,1e7);bindPose(contour,time,sway);
      drawCast();
      g.bindFramebuffer(g.FRAMEBUFFER,null);
      return width;
    }
    let previousTime=0,pressure=0,oldAngle,oldSway,oldTrack,oldLamp;
    function trace(lamp,time,angle,sway,track){
      const dt=time-previousTime;
      previousTime=time;
      if(dt>0&&dt<.2)pressure=max(0,pressure+(dt>.064?1:-.34));
      if(pressure>=5)dynamic=false;
      if(!dynamic||lamp[3]<.07)return false;
      const [x,y,z]=lamp;
      if(angle===oldAngle&&sway===oldSway&&track===oldTrack&&
         oldLamp&&oldLamp[0]===x&&oldLamp[1]===y&&oldLamp[2]===z)return true;
      oldAngle=angle;oldSway=sway;oldTrack=track;oldLamp=lamp;
      g.bindFramebuffer(g.FRAMEBUFFER,lampFrame);
      g.viewport(0,0,lampSize,lampSize);g.clear(g.DEPTH_BUFFER_BIT);
      project(depth,I,[x,y,0],3.6*z,3.6*z,z);
      draw(depth,angle,sway,track,'moving');
      g.bindFramebuffer(g.FRAMEBUFFER,null);
      return true;
    }
    function render({snow=true,flurry=9,joy=-1,yaw=0,pitch=0,target=center,face=-1,zoom=1,span,angle=0,time=0,lens=5e4,sway=0,track=false,exposure=1,travel=0,rail=false,scene=0,plates,lamp:fixture}){
      const eye=basis(yaw,pitch),height=span*canvas.height/canvas.width;
      // Косоугольная проекция сохраняет линию касания обеих тележек на плоском фоне.
      if(rail){eye[0]=1;eye[1]=0;eye[4]=1;}
      clipEye=!rail&&min(height,span)<extent*1.52?eye:null;
      halfW=span*.5;halfH=height*.5;invLens=1/lens;
      wheelTime=time;
      impulse=tree&&flurry<4?min(1,flurry*6)*Math.exp(-1.28*flurry):0;
      const wind=tree?1.67*sin(time*.78)*cos(time*.37):0;
      const s=solid,lamp=fine?(fixture||lampAt(time,travel,scene)):null;
      const traced=fine&&!tree&&trace(lamp,time,angle,sway,track);
      // Когда лицо меньше нескольких пикселей, достаточно простого силуэта.
      cast=portraits&&span<(air?702:318)?portraits:distantCast;
      if(cast)bones=pose(time);
      // В сильном приближении опираемся на текущую матрицу головы, чтобы
      // лицо не выходило из кадра при кивке или наклоне к книге.
      if(cast&&face>=0&&zoom>1&&target!==center){
        const driver=!air&&face===9;
        const t=min(1,(zoom-1)/1.32),weight=t*t*(3-2*t);
        for(let j=0;j<3;j++){
          const i=(8*face+1)*12+j*4;
          const head=bones[i+3]+(driver?2.16:1.55)*bones[i]+(driver?2.81:2.94)*bones[i+1];
          const rise=j===1&&!air?sway*(driver?1:-.81):0;
          target[j]+=weight*(head+rise-target[j]);
        }
      }
      clipTarget=target;
      const width=cast?contact(target,span,time,sway):0;
      g.viewport(0,0,canvas.width,canvas.height);
      g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      project(s,eye,target,span,height,lens);
      g.uniformMatrix3fv(s.light,false,key);
      g.uniformMatrix3fv(s.behind,false,behind);g.uniformMatrix3fv(s.west,false,west);g.uniformMatrix3fv(s.east,false,east);
      g.uniform3fv(s.volume,volume);g.uniform1f(s.travel,air?travel:travel*(2/3));
      bindSky(scene,plates);
      if(fine){
        g.uniform4fv(s.lantern,lamp);
        g.uniform1f(s.useLampDepth,traced?1:0);
        g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,lampMap);
        g.uniform1i(s.lampDepth,5);
      }
      g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_3D,field);g.uniform1i(s.glowField,3);
      g.uniform3fv(s.origin,center);g.uniform1f(s.scale,extent);
      if(tree){
        g.uniform1f(s.wind,wind);g.uniform1f(s.surge,impulse*9);
        g.uniform1f(s.joy,joy);
      }
      g.uniform1f(s.clock,time);g.uniform1f(s.exposure,exposure);
      g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,grain);g.uniform1i(s.grain,0);
      g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,atlas);g.uniform1i(s.shades,1);
      g.uniform1f(s.panes,0);
      g.uniform1f(s.shutter,0);
      draw(s,angle,sway,track);
      if(cast){
        // Переплёт уже записан в глубину. Блики стекла накрывают пассажиров последними.
        project(salon,eye,target,span,height,lens);
        g.uniform1i(salon.grain,0);
        bindPose(salon,time,sway);
        g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,faces);g.uniform1i(salon.faces,6);
        const closeUp=cast===portraits||(!portraits&&span<(air?702:318));
        g.uniform1i(salon.portraitLight,closeUp?1:0);
        g.uniform1i(salon.hasFibres,strands?1:0);
        if(strands){
          g.activeTexture(g.TEXTURE8);g.bindTexture(g.TEXTURE_2D,strands);
        }
        g.uniform1i(salon.fibres,strands?8:0);
        if(contour){
          g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,width?depthCast:atlas);
          g.uniform1i(salon.silhouettes,7);g.uniform1f(salon.shadowWidth,width);
          if(width)g.uniformMatrix3fv(salon.beam,false,beam);
        }
        const feather=multisample&&closeUp;
        if(fine)g.uniform1i(salon.softEdges,feather?1:0);
        if(feather){
          // Полупрозрачные края в том же проходе и с той же глубиной.
          // Сохраняем непрозрачность уже нарисованных участков под волосками.
          g.enable(g.SAMPLE_ALPHA_TO_COVERAGE);g.enable(g.BLEND);
          g.blendFuncSeparate(g.ONE,g.ZERO,g.ONE,g.ONE_MINUS_SRC_ALPHA);
        }
        drawCast();
        if(feather){g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);g.disable(g.BLEND);}
        g.useProgram(s.p);
      }
      if(!tree&&(!air||fine)){
        g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
        g.enable(g.CULL_FACE);g.depthMask(false);
        g.uniform1f(s.panes,1);
        draw(s,angle,sway,track,'glass');
        g.uniform1f(s.panes,0);
        if(air&&scene===4){
          // Короткая выдержка по дуге. Дублируются только лопасти во время полёта.
          for(const k of [-2,2,-1,1]){
            g.uniform1f(s.shutter,Math.abs(k)===1 ? .135 : .071);
            draw(s,angle+k*.088,0,false,'blur');
          }
        }
        g.disable(g.CULL_FACE);g.disable(g.BLEND);g.depthMask(true);
      }
      if(count){
        project(bulbs,eye,target,span,height,lens);
        g.uniform1f(bulbs.sway,sway);
        if(tree){
          g.uniform1f(bulbs.wind,wind);g.uniform1f(bulbs.surge,impulse*9);
          g.uniform1f(bulbs.joy,joy);
        }
        g.uniform1f(bulbs.clock,time);g.uniform1f(bulbs.pixels,canvas.width/span);
        g.bindVertexArray(stars);
        g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);
        g.drawArrays(g.POINTS,0,count);
        g.disable(g.BLEND);g.depthMask(true);
      }
      if(flakes&&snow){
        project(flakes,eye,target,span,height,lens);
        g.uniform1f(flakes.clock,time);
        g.uniform1f(flakes.pixels,canvas.width/span);
        g.uniform1f(flakes.surge,flurry);
        g.bindVertexArray(null);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);
        g.drawArrays(g.POINTS,0,flurry<3.65?(fine?1250:446):fine?160:60);
        g.disable(g.BLEND);g.depthMask(true);
      }
      return canvas;
    }
    return {ready,upload,uploadPortraits,prepareDetails,render,destroy(){disposed=true;env.onload=null;for(const release of allocated)release();},lost:()=>g.isContextLost()};
  };
})();
