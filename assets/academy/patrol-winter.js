// Небольшая еловая ветка рисуется один раз в собственной рамке над макетом.
// У каждого участка своя эмалевая подвеска и геометрия ветвей.
export function branch(canvas,id,light){
 const c=canvas.getContext('2d');if(!c)return;
 const scale=light?1.35:2.5;
 const [seed,enamel,shadow]={
   entry:[73,'#249978','#022f35'],office:[391,'#546bc1','#161b4c'],
   workshop:[421,'#ed8336','#4c1d16'],locker:[606,'#0fa5bc','#102e4c']
 }[id];
 let v=seed;const random=()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296);
 canvas.width=300*scale;canvas.height=96*scale;
 c.scale(scale,scale);c.lineCap='round';
 function stroke(x,y,a,b,w,col){
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke();
 }
 function ellipse(x,y,rx,ry,col,angle=0){
   c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=col;c.fill();
 }
 function glow(x,y,r){
   const halo=c.createRadialGradient(x,y,.1,x,y,r);
   halo.addColorStop(0,'#fffce7');halo.addColorStop(.24,'#ffec9bab');
   halo.addColorStop(.52,'#ffa33c52');halo.addColorStop(1,'#ff9b0400');
   ellipse(x,y,r,r,halo);
 }
 function shoot(x,y,len,rot,depth){
   c.save();c.translate(x,y);c.rotate(rot);
   stroke(0,0,len,0,depth+1,'#60462b');
   const count=light?19:36;
   const dark=['#11362e','#124d45','#205847','#35705c','#578d6f','#89ae94'];
   for(let j=0;j<count;j++){
     const a=len*(j+random())/count;
     if(depth&&j%Math.floor(count/5)===0&&j){
       shoot(a,0,len*(.51-.25*j/count),(.41+random()*.56)*(j%2?1:-1),0);
     }
     for(const side of [-1,1]){
       const h=(.63+random()*.45)*(1-.56*j/count)*(10+depth*4);
       const dx=h*(.5+random()*.62),dy=h*(.31+random()*.52)*side;
       const q=Math.floor(random()*4);
       stroke(a,0,a+dx,dy,1.43,dark[q]);
       stroke(a+.18,-.42,a+dx+.14,dy-.42,.59,dark[q+2]);
       if(side===-1&&random()<.35)stroke(a+dx*.53,dy*.53,a+dx,dy,1.1,'#d7eaf1dd');
     }
   }
   c.restore();
 }
 function bauble(x,y,r,col,shade){
   stroke(x,y-r-23,x,y-r,1,'#986d3b');
   c.fillStyle='#956b39';c.fillRect(x-.29*r,y-r-3,.58*r,5);
   for(let i=-1;i<=1;i++)stroke(x+i*2,y-r-2,x+i*2,y-r+1,.75,'#ffe9b0');
   const g=c.createRadialGradient(x-r*.39,y-r*.56,.12,x,y,r);
   for(const [a,b] of [[0,'#e1f6fc'],[.21,col],[.51,shade],[.73,shade],[.93,col],[1,'#9b8054']])g.addColorStop(a,b);
   ellipse(x,y,r,r,g);
   ellipse(x-r*.27,y-r*.56,r*.42,r*.185,'#dcf7ffe6',-.48);
   ellipse(x+r*.51,y+r*.49,r*.28,r*.074,'#f2dd958c',-.83);
   for(let i=-4;i<=4;i++)ellipse(x+.202*r*i,y+r*(.23-.008*i*i),.76,.94,'#ffe3a2');
   stroke(x-r*.68,y-r*.64,x-r*.28,y-r*.23,.65,'white');
   stroke(x-r*.61,y-r*.21,x-r*.34,y-r*.73,.7,'white');
 }
 const cord=[[39,48],[76,38],[101,43],[133,35],[176,36],[207,45],[241,46],[272,32]];
 shoot(145,26,115,3.015,1);shoot(128,26,139,.02,1);shoot(115,24,71,.52,1);
 for(let i=1;i<cord.length;i++)stroke(...cord[i-1],...cord[i],1.18,'#384935');
 bauble(96,58,12,'#ffc752','#843e1a');bauble(203,60,20,enamel,shadow);
 shoot(175,30,58,-.16,1);shoot(157,27,73,2.77,1);
 for(const [x,y] of cord){
   ellipse(x,y,3.2,3.3,'#b7601b');glow(x,y,13);ellipse(x,y,1.72,1.78,'#ffffe9');
 }
 for(let i=0;i<36;i++){
   const x=34+random()*218,y=11+random()*37;
   ellipse(x,y,random()+.21,random()+.38,'#f4fcffb8');
 }
}
