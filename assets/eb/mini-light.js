'use strict';
// Небольшой рендерер для двух музейных миниатюр. Одна сцена повторно используется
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
  const vertex=header+`
layout(location=0) in vec3 position;
layout(location=1) in vec4 normal;
layout(location=2) in vec4 paint;
layout(location=3) in vec4 surface;
uniform vec3 move;
uniform vec3 pivot;
uniform float sleepers;
uniform mat3 spin;
out vec3 p;
out vec3 n;
out vec4 pigment;
out vec3 finish;
void main(){
  p=spin*(position-pivot)+pivot+move;
  if(sleepers>0.){
    float index=floor((p.x+47.)/36.);
    p.x+=sleepers-1080.*floor((36.*index+sleepers+18.)/1080.);
  }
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

out vec4 pixel;
float power5(float x){return x*x*x*x*x;}
vec3 lacquer(vec3 v){
  // Плавное сжатие бликов перед переводом в sRGB.
  return pow(clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.),vec3(.4545));
}
float reflection(vec3 r,vec3 axis,float width,float height,float rough){
  vec3 k=normalize(axis);
  vec3 h=normalize(cross(vec3(0,1,0),k));
  float x=dot(r,h)/(width+rough*.36);
  float y=dot(r,cross(k,h))/(height+rough*.26);
  float a=max(x*x,y*y);
  return max(0.,dot(r,k))*exp2(-a*(1.16-rough));
}
float shine(vec3 n,vec3 v,vec3 l,float r){
  float t=max(0.,dot(n,normalize(l+v)));
  float a=r*r+.029;
  float k=t*t*(a*a-1.)+1.;
  return min(22.,a*a/(k*k+.00009))*.13;
}
vec3 environment(vec3 r,float gloss){
  // Снег у горизонта, синяя ночь, высокие светлые окна и тёплые ленты света.
  vec3 sky=mix(vec3(.12,.078,.045),vec3(.16,.27,.54),smoothstep(-.2,.62,r.y));
  sky+=vec3(.41,.44,.49)*exp(-abs(r.y+.29)*9.);
  sky+=vec3(2.4,2.1,1.8)*reflection(r,vec3(-.2,.78,.47),.96,.084,gloss);
  sky+=vec3(.9,1.8,3.)*reflection(r,vec3(.59,.43,-.75),.7,.095,gloss);
  sky+=vec3(.6,.81,1.35)*reflection(r,vec3(.42,.27,.8),.13,.42,gloss);
  sky+=vec3(1.7,.79,.27)*reflection(r,vec3(-.88,-.08,.24),.32,.08,gloss);
  sky+=vec3(2.7,1.8,.85)*reflection(r,vec3(.63,-.23,-.88),.045,.22,gloss);
  vec2 uv=vec2(atan(r.x,r.z)*.15915494+.5+travel,clamp(.53-.64*r.y,0.,1.));
  vec3 radiance=textureLod(backdrop,uv,1.22+gloss*4.8).rgb;
  vec3 bright=pow(radiance,vec3(3.2))*vec3(3.55,2.25,1.77);
  return sky*.65+bright;
}
vec3 coord(mat3 axes,vec3 normal,vec2 offset){
  vec3 clip=axes*(p+normal*scale*.00165-origin);
  return vec3(.25+.25*clip.xy/scale+offset,.49986-clip.z/4600.);
}
float shadow(vec3 normal){
  vec3 at=coord(light,normal,vec2(0));
  vec2 d=vec2(1./float(textureSize(shades,0).x),0.);
  return .25*(texture(shades,at+d.xyy)+texture(shades,at-d.xyy)+texture(shades,at+d.yxy)+texture(shades,at-d.yxy));
}
void main(){
  vec3 V=normalize(transpose(eye)*vec3(0.,0.,lens)+subject-p);
  vec3 N=normalize(n);
  if(dot(N,V)<0.)N=-N;
  vec2 uv=vec2(p.x+.713*p.z,p.y-.516*p.z)*540./scale;
  vec3 noise=texture(grain,uv*.011).rgb-.5;
  float m=finish.x;
  float e=finish.y*3.;
  float kind=finish.z*255.;
  float brushed=1.-step(.4,abs(kind-2.));
  float varnish=1.-step(.4,abs(kind-1.));
  float frost=1.-step(.4,abs(kind-4.));
  float wood=step(4.5,kind);

  vec3 base=pow(pigment.rgb,vec3(2.2));
  float scratch=texture(grain,uv*vec2(.006,.19)).r-.5;
  float rough=clamp(pigment.a+noise.r*(.032+frost*.32)+brushed*scratch*.087,.09,.9);
  float ring=texture(grain,vec2(p.x*.08,p.z*.002)).r;
  base*=1.+noise.g*(.07+frost*.24)+scratch*brushed*.09+wood*(ring-.5)*.8;
  N=normalize(N+noise*(.004+brushed*.005+frost*.09+wood*.087));
  float nv=max(0.,dot(N,V));

  vec3 L=vec3(light[0].z,light[1].z,light[2].z);
  vec3 rim=normalize(vec3(.48,.65,-.69));
  vec3 fill=normalize(vec3(.76,.19,.53));
  float direct=max(0.,dot(N,L)),back=max(0.,dot(N,rim)),foot=max(0.,dot(N,fill));
  float occlusion=shadow(N);
  vec3 other=vec3(texture(shades,coord(behind,N,vec2(.5,0.))),
    texture(shades,coord(west,N,vec2(.5))),
    texture(shades,coord(east,N,vec2(0.,.5))));
  float ao=.29+.21*other.x+.24*other.y+.26*other.z;
  vec3 diffuse=base*(1.-m*.9);
  vec3 bounce=mix(vec3(.17,.135,.13),vec3(.43,.58,.85),N.y*.5+.5);
  vec3 air=vec3(1.18,1.02,.92);
  vec3 side=vec3(.42,.85,1.97);
  vec3 cool=air*direct*occlusion+side*back*.88*other.x+.28*foot*other.z;
  vec3 color=diffuse*(bounce*ao*.74+cool)*.69;
  vec3 F=mix(vec3(.046),base,m);
  vec3 fresnel=mix(F,vec3(1.-rough*.58),power5(1.-nv));
  vec3 R=reflect(-V,N);
  color+=environment(R,rough)*fresnel*(1.-.86*rough)*(.61+.39*occlusion)*ao*1.38;
  color+=F*(air*shine(N,V,L,rough)*occlusion+side*shine(N,V,rim,rough)*.82);
  color+=varnish*(.14*shine(N,V,fill,.13)+.03*shine(N,V,L,.19))*vec3(1.,.89,.8);
  vec3 local=texture(glowField,(p-origin)/volume+.5).rgb;
  color+=local*(.44*base+.18*vec3(1.,.49,.17))*(.91+.09*sin(clock*3.1+p.x*.018));
  color+=base*e*(1.35+.21*sin(clock*2.+p.x*.12));
  color+=vec3(.5,.71,1.)*pow(1.-nv,4.)*max(0.,N.y)*.27;
  color+=frost*step(.435,noise.b)*.42;
  pixel=vec4(lacquer(color*exposure*.57),1.);
}`;
  const lightVertex=header+`
layout(location=0) in vec4 dotSize;
layout(location=1) in vec4 tint;
uniform float pixels;
uniform float clock;
out vec3 color;
void main(){
  vec4 q=project(dotSize.xyz);
  q.z-=min(.012,dotSize.w*.00013);
  gl_Position=q;
  gl_PointSize=clamp(dotSize.w*2.*pixels/q.w,2.,220.);
  color=tint.rgb*(.82+.18*cos(clock*3.1+tint.w));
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
  function basis(yaw,pitch){
    const u=sin(yaw),v=cos(yaw),t=sin(pitch),s=cos(pitch);
    return [v,-u*t,u*s,0,s,t,-u,-v*t,v*s];
  }
  const I=basis(0,0),empty=[0,0,0];
  const colors={gold:[1,.5,.09],red:[1,.08,.02],ice:[.31,.72,1],white:[1,.89,.58]};
  globalThis.ebMiniLight=(canvas,air,fine)=>{
    const g=canvas.getContext('webgl2',{alpha:true,antialias:fine,stencil:false,powerPreference:'low-power',premultipliedAlpha:true});
    if(!g)return null;
    const items=[],allocated=[];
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
      if(!g.getProgramParameter(p,g.LINK_STATUS)){
        throw Error(g.getAttachedShaders(p).map(s=>g.getShaderInfoLog(s)).join(' ')+g.getProgramInfoLog(p));
      }
      const loc={};
      for(let j=0;j<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);j++){
        const name=g.getActiveUniform(p,j).name;
        loc[name]=g.getUniformLocation(p,name);
      }
      return {p,...loc};
    }
    const solid=program(vertex,fragment),bulbs=program(lightVertex,lightPixel);
    const depth=program(vertex,`#version 300 es
precision highp float;
void main(){}`);
    const center=air?[768,512,0]:[494,116,0],extent=air?842:572;
    const key=basis(-.73,.91),behind=basis(2.51,.75),east=basis(.66,.32),west=basis(-1.06,-.2);
    const panorama=own('Texture'),volume=air?[1640,1010,690]:[1100,310,210],field=own('Texture');
    const env=new Image();
    g.bindTexture(g.TEXTURE_2D,panorama);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    env.onload=()=>{
      g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,panorama);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,env);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
      g.generateMipmap(g.TEXTURE_2D);
    };
    if(fine)env.src='assets/eb/line-1-576.webp';
    else g.generateMipmap(g.TEXTURE_2D);
    const grain=own('Texture'),atlas=own('Texture'),shadow=own('Framebuffer');
    const noise=new Uint8Array(128*128*4);
    let seed=4130;
    for(let i=0;i<noise.length;i++)noise[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24;
    g.bindTexture(g.TEXTURE_2D,grain);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,128,128,0,g.RGBA,g.UNSIGNED_BYTE,noise);
    g.generateMipmap(g.TEXTURE_2D);
    const resolution=fine?2560:1024;
    g.bindTexture(g.TEXTURE_2D,atlas);
    g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT16,resolution,resolution,0,g.DEPTH_COMPONENT,g.UNSIGNED_SHORT,null);
    for(const [param,value] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],
      [g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])
      g.texParameteri(g.TEXTURE_2D,param,value);
    g.bindFramebuffer(g.FRAMEBUFFER,shadow);
    g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,atlas,0);
    g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
    g.bindFramebuffer(g.FRAMEBUFFER,null);
    const vao=own('VertexArray'),vbo=own('Buffer');
    g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vbo);
    function attrib(id,n,type,norm,stride,at){
      g.enableVertexAttribArray(id);g.vertexAttribPointer(id,n,type,norm,stride,at);
    }
    attrib(0,3,g.FLOAT,false,24,0);
    for(let i=1;i<=3;i++)attrib(i,4,g.UNSIGNED_BYTE,true,24,8+i*4);
    const stars=own('VertexArray'),lampBuffer=own('Buffer');
    g.bindVertexArray(stars);g.bindBuffer(g.ARRAY_BUFFER,lampBuffer);
    attrib(0,4,g.FLOAT,false,32,0);attrib(1,4,g.FLOAT,false,32,16);
    let count=0;
    function project(s,eye,target,w,h,lens){
      g.useProgram(s.p);
      g.uniformMatrix3fv(s.eye,false,eye);
      g.uniform3fv(s.subject,target);
      g.uniform2f(s.size,w,h);g.uniform1f(s.lens,lens);
    }
    function draw(s,angle,d,track){
      g.bindVertexArray(vao);
      const c=cos(angle),v=sin(angle);
      const wheels=[c,v,0,-v,c,0,0,0,1],prop=[1,0,0,0,c,v,0,-v,c];
      for(const {id,pivot,offset,count} of items){
        if(!track&&(id==='track'||id==='sleepers'))continue;
        g.uniform1f(s.sleepers,id==='sleepers'?((angle*15%1080)+1080)%1080:0);
        let move=empty,rot=I;
        if(id.startsWith('wheel'))rot=wheels;
        if(id==='propeller')rot=prop;
        if(id==='cab'||id==='coach')move=[0,d*(id==='cab'?1:-.81),0];
        if(id==='link0')move=[6.5*c,6.5*v,0];
        if(id==='link1')move=[-6.5*v,6.5*c,0];
        g.uniform3fv(s.move,move);g.uniform3fv(s.pivot,pivot);g.uniformMatrix3fv(s.spin,false,rot);
        g.drawArrays(g.TRIANGLES,offset,count);
      }
    }
    // Затухание отдельных ламп в пространстве. Стоимость выборки в кадре
    // остаётся постоянной и не зависит от числа огней.
    function illuminate(lights){
      const step=air?12:5;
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
      g.texParameteri(g.TEXTURE_3D,g.TEXTURE_MIN_FILTER,g.LINEAR);
    }
    function upload(mesh){
      illuminate(mesh.lights);
      items.length=0;
      g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vbo);
      g.bufferData(g.ARRAY_BUFFER,mesh.triangles*3*24,g.STATIC_DRAW);
      let offset=0;
      for(const {id,pivot,chunks,count} of mesh.groups.values()){
        items.push({id,pivot,offset,count});
        for(const chunk of chunks){
          g.bufferSubData(g.ARRAY_BUFFER,offset*24,chunk);offset+=chunk.length/6;
        }
      }
      count=mesh.lights.length;
      const lights=new Float32Array(mesh.lights.flatMap(({p,r,hue,phase})=>[...p,r,...(colors[hue]||colors.gold),phase]));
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
    function render({yaw=0,pitch=0,target=center,span,angle=0,time=0,lens=5e4,sway=0,track=false,exposure=1,travel=0,rail=false}){
      const eye=basis(yaw,pitch),height=span*canvas.height/canvas.width;
      // Косоугольная проекция сохраняет линию касания обеих тележек на плоском фоне.
      if(rail){eye[0]=1;eye[1]=0;eye[4]=1;}
      const s=solid;
      g.viewport(0,0,canvas.width,canvas.height);
      g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      project(s,eye,target,span,height,lens);
      g.uniformMatrix3fv(s.light,false,key);
      g.uniformMatrix3fv(s.behind,false,behind);g.uniformMatrix3fv(s.west,false,west);g.uniformMatrix3fv(s.east,false,east);
      g.uniform3fv(s.volume,volume);g.uniform1f(s.travel,travel);
      g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,panorama);g.uniform1i(s.backdrop,2);
      g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_3D,field);g.uniform1i(s.glowField,3);
      g.uniform3fv(s.origin,center);g.uniform1f(s.scale,extent);
      g.uniform1f(s.clock,time);g.uniform1f(s.exposure,exposure);
      g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,grain);g.uniform1i(s.grain,0);
      g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,atlas);g.uniform1i(s.shades,1);
      draw(s,angle,sway,track);
      if(count){
        project(bulbs,eye,target,span,height,lens);
        g.uniform1f(bulbs.clock,time);g.uniform1f(bulbs.pixels,canvas.width/span);
        g.bindVertexArray(stars);
        g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);
        g.drawArrays(g.POINTS,0,count);
        g.disable(g.BLEND);g.depthMask(true);
      }
      return canvas;
    }
    return {upload,render,destroy(){env.onload=null;for(const release of allocated)release();},lost:()=>g.isContextLost()};
  };
})();
