// Только явно запрошенная модель. Загрузка и контекст привязаны к текущей инспекции.
const models={
 entry:()=>import('./volume-entry.js?v=6'),office:()=>import('./volume-office.js?v=7'),
 workshop:()=>import('./volume-workshop.js?v=6'),locker:()=>import('./volume-locker.js?v=6')
};
export async function room({canvas,id,light,views,lost,signal}){
 const [engine,model,props]=await Promise.all([import('./volume-engine.js?v=7'),models[id](),import('./incident-props.js?v=2')]);
 if(signal.aborted)return;
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:!light,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL');
 let camera=0,player,points,source,season;
 const build=(kit,key,preset)=>{
   const exhibit=props.buildIncident(kit,key,preset);
   if(key==='entry'&&kit.winter)tracks(kit);
   points=exhibit.views;source=points.slice();
   return exhibit;
 };
 try{
   canvas.addEventListener('webglcontextlost',lost,{signal});
   player=engine.create({id,canvas,gl,lite:light,build:model.build,incident:{build,project(){}},
     select(){},moving(){},fail:lost});
 }catch(e){gl.getExtension('WEBGL_lose_context')?.loseContext();throw e;}
 signal.addEventListener('abort',()=>player.dispose(),{once:true});
 return {
   frame(n,winter){
     if(signal.aborted)return;
     camera=n;
     if(season!==winter){season=winter;player.season(winter);}
     // Две камеры от лица участников и три крупные детали используют одну сцену.
     // Между точками переносимся сразу, без пролёта сквозь ограждения.
     points[0]=camera===1||camera===2?views[camera-1]:source[camera-3]||source[0];
     player.resolve(camera===6);
     player.focus(camera===0||camera===6?-1:0,true);
   },
   scale:factor=>player.scale(factor),motion:on=>player.motion(on&&!light)
 };
}
// Рельеф мокрого протектора на тротуаре. Один прозрачный слой для всех следов.
function tracks({T,root,mesh,lite}){
 const paper=document.createElement('canvas'),s=lite?1:2;
 paper.width=512*s;paper.height=192*s;
 const c=paper.getContext('2d');if(!c)return;
 c.scale(s,s);
 let seed=8077;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let j=0;j<7;j++){
   c.save();c.translate(55+62*j,93+(j%2?13:-13)+Math.sin(j)*7);c.rotate(.24*(j%2?1:-1)+Math.cos(j)*.22);
   for(const [color,x,y] of [['#f5fcff99',-1,-1],['#18253583',0,0]]){
     c.fillStyle=color;c.strokeStyle=color;c.lineWidth=2.1;
     c.beginPath();c.roundRect(-21+x,y-7,12,14,3);c.fill();
     for(let q=0;q<5;q++){
       const u=x+q*4.4;
       c.beginPath();c.moveTo(u-3,y-7+q*.5);c.lineTo(u+1,y);c.lineTo(u-3,y+7-q*.36);c.stroke();
     }
   }
   for(let j=0;j<58;j++){
     c.fillStyle=j%3?'#ebf3f563':'#43536482';
     c.fillRect(random()*60-30,random()*27-13.5,.9+random()*1.28,1);
   }
   c.restore();
 }
 const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshBasicMaterial({map,transparent:true,opacity:.68,depthWrite:false});
 const decal=mesh(root,new T.PlaneGeometry(4.09,1.53),material,-2.62,.121,2.1);
 decal.rotation.x=-Math.PI*.5;
}
