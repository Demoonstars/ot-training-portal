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
uniform float time;
uniform float sway;
out vec3 local;
flat out int bone;
flat out int material;
out vec3 point;
out vec3 N;
out vec3 cloth;
out vec3 portrait;
void main(){
  int id=int(surface.w*255.+.5),actor=id/8;
  mat3x4 body=joints[id];
  bone=id%8;
  material=int(surface.z*255.+.5);
  local=position;
  portrait=vec3(0.);
  if(bone==1){
    uint packedFace=expressions[actor/4][actor%4];
    vec4 move=vec4(uvec4(packedFace)>>uvec4(0,8,16,24)&uvec4(255))/255.;
    float say=(move.z-.251)*1.34;
    float smile=move.w-.35;
    if(material==10||material==17||material==16){
      float z=abs(local.z),y=local.y;
      float blink=local.z>0.?move.x:move.y;
      float muscle=smoothstep(.22,1.14,z)*(1.-smoothstep(1.37,2.4,z));
      float skin=smoothstep(.28,2.25,local.x);
      float cheek=muscle*(1.-smoothstep(1.,2.,abs(y-1.6)));
      float lips=1.-smoothstep(.42,1.16,z);
      float jaw=material==17?1.:normal.w;
      float mouth=smoothstep(.19,1.26,y);
      float ex=jaw*say*skin*mouth*lips;
      local.y+=blink*(surface.y*255.-128.)/380.;
      local.x+=blink*.032*muscle*(1.-smoothstep(.2,.45,abs(y-3.52)))*skin;
      local.y+=skin*smile*(.19*cheek+.146*muscle*(1.-smoothstep(.12,.58,abs(y-4.))));
      local.y-=ex*.275;
      local.z+=local.z*smile*skin*cheek*.068;
      local.x+=skin*smile*cheek*.072-ex*.065;
      // Половина текселя по краю защищает от смешения соседнего лица.
#ifdef AIR
      const float columns=2.;
#else
      const float columns=5.;
#endif
      vec2 tile=vec2(mod(float(actor),columns),floor(float(actor)/columns));
      portrait.xy=(tile+vec2(paint.w,surface.x))/vec2(columns,2.);
      portrait.z=skin;
    }
#ifndef AIR
    if(actor==9&&material==11){
      float tail=smoothstep(.23,6.6,-local.y);
      local.z+=tail*(.14*sin(time*3.1+local.y*.47)+.08*sin(time*5.2+local.z));
      local.x+=tail*.18*cos(time*2.7+.61*local.y);
      local.y-=.11*say*tail;
    }
#endif
  }
  vec3 p=vec4(local,1.)*body;
  N=normalize(vec4((normal.xyz*255.-128.)/127.,0.)*body);
  cloth=paint.rgb;
  point=p+vec3(0.,p.x<200.?sway:-.81*sway,0.);
  gl_Position=project(point);
}`;
  const salonPixel=header+`
in vec3 local;
flat in int bone;
flat in int material;
uniform sampler2D grain;
uniform sampler2D faces;
in vec3 point;
in vec3 N;
in vec3 cloth;
in vec3 portrait;
uniform float time;
out vec4 pixel;
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(transpose(eye)*vec3(0.,0.,lens)+subject-point);
#ifdef AIR
  float forward=point.x<790.?1.:-1.;
  float table=smoothstep(182.,227.,point.y);
#else
  float forward=sign(29.-mod(point.x-591.,58.));
  float table=smoothstep(89.,111.,point.y);
#endif
  float s=sign(point.z);
  vec3 l=normalize(vec3(forward,.87,-.37*s));
  float nv=min(1.,abs(dot(n,v)));
  float key=clamp(.24+.76*dot(n,l),0.,1.);
  float back=max(0.,dot(n,normalize(vec3(-forward,.4,-.54*s))));
  float edge=pow(1.-nv,3.);
  float cool=(.45+.13*sin(time*1.41+point.x*.036))*max(0.,n.z*s);
  if(material==10||material==17){
    // Цвет кожи уже в sRGB. Тёплое отражение от абажура и холодное от стекла
    // добавляем отдельно, не пропускаем светлую кожу через кривую для металла.
    vec3 scan=texture(faces,portrait.xy).rgb;
    float blend=smoothstep(.16,.78,portrait.z);
    blend*=1.-smoothstep(4.85,5.64,local.y);
#ifndef AIR
    if(point.x<200.)blend*=smoothstep(.7,1.19,local.y);
#endif
    vec3 base=cloth*.91;
#ifndef AIR
    if(point.x<200.)base=mix(vec3(.94,.91,.86),base,smoothstep(1.,1.64,local.y));
#endif
    vec3 face=mix(base,scan,blend);
    float day=clamp(dot(n,normalize(vec3(-.44,.55,.73))),0.,1.);
    float shade=.68+.32*smoothstep(-.32,1.52,local.y);
    float brim=1.-.145*smoothstep(3.42,4.76,local.y);
    vec3 skinLight=vec3(.69,.58,.54)+vec3(.46,.395,.26)*key+
      vec3(.24,.38,.53)*cool+.14*back*vec3(1.,.51,.26);
#ifndef AIR
    if(point.x<200.){
      skinLight=vec3(.85,.76,.72)+vec3(.23,.31,.4)*day+vec3(.17,.089,.045)*key;
      shade=.92+.08*smoothstep(.4,1.8,local.y);
    }
#endif
    float eyeLight=(1.-smoothstep(.08,.26,abs(local.y-3.42)))*
      (1.-smoothstep(.19,.62,abs(abs(local.z)-1.2)))*blend;
    vec3 highlight=vec3(1.,.92,.76)*(.024+.087*eyeLight)*
      pow(max(0.,dot(n,normalize(v+l))),15.);
    pixel=vec4(face*skinLight*shade*brim+highlight+edge*vec3(.15,.077,.028)*back,1.);
    return;
  }
  vec3 albedo=pow(cloth,vec3(2.2));
  bool hair=material==11,fur=material==12,wool=material==13||material==18;
  float coolPile=0.,velvet=0.;
  // Мягкий свет на пальцах. Слегка краснеют костяшки и кончики пальцев.
  if(material==15){
    float flush=bone==4||bone==7?smoothstep(1.46,3.89,local.y):.24;
    float ambient=.72+.13*key+.11*max(0.,n.z*s);
    pixel=vec4(cloth*mix(vec3(1.,.96,.97),vec3(1.052,.83,.88),flush)*ambient,1.);
    return;
  }
#ifndef COMPACT
  // У волос направленные блики, у парчи и шерсти собственное плетение.
  vec2 tex=vec2(local.x+.6*local.z,.34*local.z+local.y);
  vec2 flecks=texture(grain,tex*.18).rg-.5;
  float clothLight=flecks.x*.31+flecks.y*.14;
  if(hair||fur){
    bool beard=point.x<200.&&hair;
    // Нити вдоль волны пряди. Две частоты отделяют тонкие волоски от локонов.
    float y=local.y,z=local.z,x=local.x;
    float across=z+.36*x+.13*sin(y*.87+z*1.53)+.071*sin(2.5*y+z*1.4);
    vec2 weave=vec2(across,y);
    if(!beard&&hair){
      // Расчёска идёт по меридианам от макушки. Текстура не складывается
      // углами на широких плоскостях причёски и не плавает при поворотах.
      float rise=clamp(.19*(y-2.),0.,1.);
      float phi=atan(z+.26,x+.62);
      float comb=phi*2.7+.17*sin(y*1.2+phi*2.)+.81*rise;
      weave=vec2(comb,y+rise*sin(phi));
    }
    if(fur)weave=vec2(z+.52*x+.07*sin(y*4.+z),y+.08*cos(z*3.1));
    vec2 fiber=texture(grain,weave*(fur?vec2(.66,.071):vec2(.32,.021))).rg-.5;
    float strand=texture(grain,weave*vec2(.071,.006)).b-.5;
    float lock=clamp(.73+.24*nv+fiber.r*.68+fiber.g*.56+strand*.53,.32,1.44);
    albedo*=lock;
    velvet=(.013+.018*strand)*(.32+.68*key);
    if(beard){
      coolPile=smoothstep(.02,1.2,x)*.045;
      albedo*=.77+.23*smoothstep(-.84,.14,y);
    }
  }else if(wool){
    vec2 uv=vec2(local.z-.48*local.x,local.y+local.x*.63);
    vec2 period=material==18?vec2(21.,15.):vec2(47.,39.);
    vec2 thread=period*uv;
    float aa=1.-smoothstep(.92,3.14,max(fwidth(thread.x),fwidth(thread.y)));
    float knit=sin(thread.x+1.6*cos(thread.y))*cos(thread.y);
    albedo*=.92+clothLight+aa*.132*knit;
    velvet=.067*edge;
  }else albedo*=1.+clothLight*.41;
  if(bone==0)albedo*=1.-.42*smoothstep(13.,18.7,local.y);
#else
  // Один доступ к уже загруженной карте шума вместо нескольких слоёв.
  if(hair||fur||wool){
    vec2 tex=vec2(local.z+.55*local.x,local.y);
    float strand=texture(grain,tex*(wool?vec2(.18):vec2(.26,.021))).r-.5;
    albedo*=.94+strand*(wool?.42:.86);
  }
#endif
  vec3 lit=vec3(.213,.142,.118)+vec3(1.,.61,.39)*(1.57*key+.67*back);
  lit+=vec3(.49,.74,1.08)*cool;
  vec3 rgb=albedo*lit*(.51+.49*table);
  rgb+=vec3(.77,.344,.094)*edge*(.025+.28*back+.13*key)*table;
  float glint=max(0.,dot(n,normalize(l+v)));
  if(material==14){
    rgb+=vec3(1.,.75,.28)*pow(glint,26.)*1.47;
  }else{
    rgb+=velvet*vec3(.98,.77,.59);
    rgb+=albedo*pow(glint,9.)*(wool?.16:.26);
  }
#ifndef AIR
  if(point.x<200.){
    float outside=smoothstep(51.,61.,point.z);
    float facing=max(0.,dot(n,normalize(vec3(-.38,.47,.86))));
    float shadow=mix(.37,1.,smoothstep(98.4,102.7,point.y+abs(point.z-56.)*.38));
    vec3 fill=vec3(.47,.67,1.)*(.25+.73*facing);
    rgb=mix(rgb*.76,rgb*.6+albedo*fill,outside)*shadow;
    rgb+=edge*(fur||hair?.57:.24)*vec3(.98,.65,.31)*max(0.,dot(n,vec3(.8,.52,-.4)));
    if(hair||fur){
      rgb*=.53+.25*facing+coolPile;
      rgb+=vec3(.1,.078,.042)*pow(glint,14.);
    }
  }
#endif
  rgb+=vec3(.002,.001,.004);
  pixel=vec4(pow(clamp((rgb*(2.51*rgb+.03))/(rgb*(2.43*rgb+.59)+.14),0.,1.),vec3(.4545)),1.);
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
    attrib(0,3,g.FLOAT,false,24,0);
    for(let i=1;i<=3;i++)attrib(i,4,g.UNSIGNED_BYTE,true,24,8+i*4);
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
    function submit(indexed,offset,count){
      if(indexed)g.drawElements(g.TRIANGLES,count,compactIndex?g.UNSIGNED_SHORT:g.UNSIGNED_INT,offset*(compactIndex?2:4));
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
    const programs=[solid,bulbs,depth,salon,flakes].filter(Boolean);
    let pose,cast;
    const faces=tree?null:own('Texture');
    // Одна карта на транспорт, без внешнего трафика. Загружается параллельно
    // с сеткой и компиляцией. Отказ уходит в обычный показ готовых ракурсов.
    const film=tree?null:new Image();
    if(film)film.src='assets/eb/mini-faces-'+(air?'air':'train')+(fine?'':'-lite')+'.webp?v=261230a';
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
      if(film){
        g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,faces);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LEVEL,fine?3:2);
        g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,film);
        g.generateMipmap(g.TEXTURE_2D);
      }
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
          cast={offset:start,count,starts,zones};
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
    function render({snow=true,flurry=9,joy=-1,yaw=0,pitch=0,target=center,span,angle=0,time=0,lens=5e4,sway=0,track=false,exposure=1,travel=0,rail=false,scene=0,plates,lamp:fixture}){
      const eye=basis(yaw,pitch),height=span*canvas.height/canvas.width;
      // Косоугольная проекция сохраняет линию касания обеих тележек на плоском фоне.
      if(rail){eye[0]=1;eye[1]=0;eye[4]=1;}
      clipEye=!rail&&min(height,span)<extent*1.52?eye:null;
      clipTarget=target;halfW=span*.5;halfH=height*.5;invLens=1/lens;
      wheelTime=time;
      impulse=tree&&flurry<4?min(1,flurry*6)*Math.exp(-1.28*flurry):0;
      const wind=tree?1.67*sin(time*.78)*cos(time*.37):0;
      const s=solid,lamp=fine?(fixture||lampAt(time,travel,scene)):null;
      const traced=fine&&!tree&&trace(lamp,time,angle,sway,track);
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
        g.uniformMatrix3x4fv(salon['joints[0]'],false,pose(time));
        g.uniform1f(salon.time,time);g.uniform1f(salon.sway,air?0:sway);
        g.uniform4uiv(salon['expressions[0]'],pose.expression);
        g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,faces);g.uniform1i(salon.faces,6);
        if(clipEye){
          // При осмотре одного купе не запускаем вершинный шейдер всей труппы.
          let start=0;
          for(let j=0;j<cast.starts.length-1;j++){
            if(!outside(cast.zones,j*6))continue;
            if(cast.starts[j]>start)submit(true,cast.offset+start,cast.starts[j]-start);
            start=cast.starts[j+1];
          }
          if(start<cast.count)submit(true,cast.offset+start,cast.count-start);
        }else submit(true,cast.offset,cast.count);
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
    return {ready,upload,render,destroy(){env.onload=null;for(const release of allocated)release();},lost:()=>g.isContextLost()};
  };
})();
