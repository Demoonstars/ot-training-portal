'use strict';
// Подключается только в теме 15. Самопроверка не участвует в оценке тренировки.
const ebCable=(()=>{
  const pins=[[157,71],[433,366],[755,299]];
  const parts=[
    ['Наружная оболочка','Покрывает кабель снаружи и защищает внутренние слои от внешних воздействий.'],
    ['Изоляция жилы','Плотно окружает медь и отделяет её от наружной оболочки. На рисунке этот слой бирюзовый.'],
    ['Медная жила','По ней проходит ток. Здесь несколько медных проволок образуют одну жилу.']
  ];
  const checks=[
    ['Какой слой непосредственно окружает медь?',1,'Изоляция прилегает к жиле. Оболочка находится поверх изоляции.','Найдите слой между медью и оболочкой.'],
    ['На срезе видно много проволок. Что они образуют вместе?',2,'В этом кабеле одна многопроволочная жила. Цифра 1 в обозначении 1 × 50 указывает на одну жилу.','Посмотрите на торец кабеля и найдите весь пучок меди.'],
    ['Какой слой вы увидите первым, если посмотрите на целый кабель снаружи?',0,'Оболочка покрывает кабель снаружи. Два видимых слоя ещё не доказывают двойную изоляцию.','Жила и её изоляция скрыты под верхним слоем.']
  ];
  function renderer(g,slider){
    const light=document.documentElement.classList.contains('light-device');
    const canvas=g.canvas;
    const tile=document.createElement('canvas');
    tile.width=tile.height=120;
    const t=tile.getContext('2d'),texture=t.createImageData(120,120);
    for(let i=0;i<texture.data.length;i+=4){
      const v=Math.floor(Math.random()*256);
      texture.data.set([v,v,v,255],i);
    }
    t.putImageData(texture,0,0);

    const noise=g.createPattern(tile,'repeat');
    const {cos,sin,PI}=Math,angle=-.21;

    function gradient(x1,y1,x2,y2,colors){
      const fill=g.createLinearGradient(x1,y1,x2,y2);
      colors.forEach(([p,c])=>fill.addColorStop(p,c));
      return fill;
    }
    function ellipse(x,y,rx,r){
      g.beginPath();g.ellipse(x,y,rx,r,0,0,PI*2);
    }
    function profile(a,b,r){
      g.beginPath();g.ellipse(a,0,r*.41,r,0,-PI/2,-1.5*PI,true);
      g.lineTo(b,r);g.ellipse(b,0,r*.41,r,0,PI/2,-PI/2,true);g.closePath();
    }
    function specks(opacity){
      g.save();g.clip();g.globalAlpha=opacity;g.fillStyle=noise;g.fillRect(-190,-120,1050,240);g.restore();
    }
    function sleeve(a,b,r,colors,face,rim){
      g.save();
      profile(a,b,r);
      g.fillStyle=gradient(0,-r,0,r,colors);g.fill();
      g.strokeStyle=rim;g.lineWidth=1.1;g.stroke();
      specks(.115);g.clip();
      for(let i=0;i<(light?34:88);i++){
        const y=((i*1.217)%1.99-1)*r;
        g.fillStyle=i%3?'#d7ffff09':'#02091410';g.fillRect(a-55,y,b-a+70,.35+i%7*.06);
      }
      g.fillStyle=gradient(a-34,0,a+66,0,[[0,'#000915de'],[.46,'#02152648'],[1,'#02152600']]);
      g.fillRect(a-42,-r,110,2*r);
      if(a<0){
        g.save();g.scale(1,.87);g.fillStyle='#cedbe697';g.font='600 17px Onest, sans-serif';
        g.fillText('В В Г    1 × 50',49,-14);g.restore();
      }
      g.restore();
      ellipse(b,0,r*.41,r);g.fillStyle=gradient(b-18,-r,b+13,r,face);g.fill();
      g.strokeStyle=rim;g.lineWidth=1.8;g.stroke();specks(.16);
    }
    const strands=[[0,0]];
    for(const n of [6,12]){
      for(let i=0;i<n;i++){
        const a=(i+.13)*2*PI/n;
        strands.push([n*3.65*cos(a),n*3.65*sin(a)]);
      }
    }
    strands.sort((a,b)=>a[0]-b[0]);
    // Медь не меняет форму при раздвижении слоёв. Отрисовываем проволоки один раз.
    let bundle;
    function copper(a,b){
      if(!bundle){
        bundle=document.createElement('canvas');
        const res=light?1:1.5;
        bundle.width=360*res;bundle.height=120*res;
        const dest=g;
        g=bundle.getContext('2d');
        g.scale(res,res);g.translate(-430,60);
        strandsImage(448,b);
        g=dest;
      }
      g.save();
      profile(a,b,55);g.clip();
      g.drawImage(bundle,430,-60,360,120);
      g.fillStyle=gradient(a-22,0,a+56,0,[[0,'#2b0d05ae'],[1,'#370e0000']]);
      g.fillRect(a-24,-55,82,110);
      g.restore();
    }
    function strandsImage(a,b){
      g.save();
      profile(a,b,55);g.fillStyle='#662d1a';g.fill();g.clip();
      for(const [z,y] of strands){
        g.save();
        g.transform(1,-z*.00142,0,1,b-z*.41,y);
        g.fillStyle=gradient(0,-11,0,11,[[0,'#6b2e14'],[.07,'#b15521'],[.17,'#ed9352'],[.26,'#ffecbb'],[.37,'#ffbb77'],[.5,'#dc7a3d'],[.71,'#a44017'],[.94,'#471c10'],[1,'#a14b29']]);
        g.fillRect(-482,-11,482,22);
        for(let i=0;i<(light?4:13);i++){
          g.fillStyle=i%2?'#ffcf933d':'#601b0b38';g.fillRect(-482,i*1.33-10,482,.33);
        }
        g.restore();
      }
      g.fillStyle=gradient(a-21,0,b,0,[[0,'#1c0c06c7'],[.2,'#60200838'],[.56,'#ffa66012'],[.76,'#fff2c63b'],[1,'#af4b0d1f']]);
      g.fillRect(a-25,-55,b-a+51,110);
      g.fillStyle=gradient(0,-55,0,55,[[0,'#ef995455'],[.16,'#fff8cb80'],[.43,'#ffcd8120'],[.77,'#531f0b5f'],[1,'#280f09cc']]);g.fillRect(a-25,-55,b-a+51,110);
      specks(.075);g.restore();
      ellipse(b,0,22.7,55);g.fillStyle='#43170b';g.fill();
      for(const [z,y] of strands){
        const x=b-z*.41;
        ellipse(x,y,4.52,10.7);
        g.fillStyle=gradient(x-3,y-11,x+4,y+11,[[0,'#ffdf97'],[.3,'#ea8e53'],[.86,'#ab451c'],[1,'#f99e5d']]);
        g.fill();g.strokeStyle='#60250f';g.lineWidth=.85;g.stroke();specks(.27);
        g.beginPath();g.ellipse(x,y,4.05,10,0,PI*1.02,PI*1.7);g.strokeStyle='#ffe1a3';g.stroke();
      }
    }
    return function draw(selected){

      const depth=slider.value/100,A=630-408*depth,B=687-226*depth;
      const w=canvas.clientWidth;
      if(!w)return;
      const scale=Math.min(light?1:1.5,Math.ceil(w*2/90)/10);
      if(canvas.width!==Math.round(900*scale)){
        canvas.width=Math.round(900*scale);canvas.height=Math.round(420*scale);
      }
      g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,900,420);
      g.save();g.translate(450,210);g.rotate(angle);g.translate(-450,0);
      sleeve(-140,A,109,[[0,'#162638'],[.012,'#8da8b9'],[.04,'#344e5f'],[.16,'#455c6e'],[.24,'#647884'],[.33,'#465d6e'],[.52,'#172433'],[.8,'#05080d'],[.93,'#0e1c2a'],[1,'#28435a']],[[0,'#79858e'],[.4,'#384149'],[1,'#090d16']],'#93a9b866');
      sleeve(A,B,81,[[0,'#06354e'],[.014,'#9bfff9'],[.033,'#0b8d99'],[.145,'#16b6bf'],[.22,'#6be3e5'],[.32,'#2cbfc9'],[.54,'#047688'],[.8,'#003b4f'],[.92,'#035167'],[1,'#148596']],[[0,'#6adbdf'],[.44,'#1a8da4'],[1,'#07435d']],'#94fdff8c');
      copper(B,760);g.restore();
      const targets=[[Math.min(A*.64,209),-59],[(A+B)/2,42],[(B+760)/2,24]];
      pins.forEach(([px,py],i)=>{
          const [x,y]=targets[i],tx=450+(x-450)*cos(angle)-y*sin(angle),ty=210+(x-450)*sin(angle)+y*cos(angle);
          const on=i===selected, color=on?'#ffd36a':'#d5eafd';
          g.lineJoin='round';g.beginPath();g.moveTo(px,py);g.lineTo(tx,ty+(py-ty)*.42);g.lineTo(tx,ty);
          g.strokeStyle='#04243777';g.lineWidth=5;g.stroke();g.strokeStyle=color;g.lineWidth=2;g.stroke();
          ellipse(tx,ty,on?8:6,on?8:6);g.fillStyle='#072438';g.fill();g.stroke();ellipse(tx,ty,3,3);g.fillStyle=color;g.fill();
      });
    }
  }

  return function mount(host){
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    if(!g)return;
    const find=selector=>host.querySelector(selector);
    host.innerHTML=`
      <div class="cable-lab">
        <div class="cable-desk">
          <div class="cable-strip"><span>ВВГ · 1 × 50 мм²</span>
            <button type="button" class="cable-mode" title="Тёмная тема модели" aria-label="Тёмная тема модели" aria-pressed="false">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
                <path d="M20 14A9 9 0 0110 3 9 9 0 1020 14Z"/>
                <g><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></g>
              </svg>
            </button>
          </div>
          <div class="cable-model">
            ${parts.map(([name],i)=>`<button type="button" class="cable-pin" data-layer="${i}" aria-label="${i+1}. ${name}">${i+1}</button>`).join('')}
          </div>
          <div class="cable-slider">
            <label for="depth">Раздвинуть слои <output for="depth">88%</output></label>
            <input id="depth" type="range" min="0" max="100" value="88">
          </div>
        </div>
        <div class="cable-guide">
          <h3 tabindex="-1">Как устроен кабель</h3>
          <div class="cable-help">Выберите номер на рисунке или название слоя.</div>
          <div class="cable-list">
            ${parts.map(([name,desc],i)=>`<button type="button" data-layer="${i}"><b><i>${i+1}</i>${name}</b><span>${desc}</span></button>`).join('')}
          </div>
          <div class="cable-feedback" role="status"></div>
          <button type="button" class="btn cable-quiz">Проверить себя →</button>
        </div>
      </div>`;
    const model=find('.cable-model'),slider=find('input'),percent=find('output');
    canvas.setAttribute('aria-hidden','true');
    model.prepend(canvas);
    const paint=renderer(g,slider);
    const buttons=host.querySelectorAll('[data-layer]'),quiz=find('.cable-quiz');
    const heading=find('h3'),help=find('.cable-help'),feedback=find('.cable-feedback');
    const title=heading.textContent,instruction=help.textContent;
    let selected=1,index=-1,solved=false,frame=0,drag=null;
    function redraw(){
      if(!frame)frame=requestAnimationFrame(()=>{
        frame=0;
        if(!host.isConnected)return;
        slider.style.setProperty('--value',slider.value+'%');
        percent.textContent=slider.value+'%';
        paint(selected);
      });
    }
    function select(i){
      selected=i;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.layer===i)));
      redraw();
    }
    function ask(i){
      index=i;solved=false;
      const active=i>=0;
      host.classList.toggle('checking',active);
      buttons.forEach(b=>b.removeAttribute('aria-disabled'));
      heading.textContent=active?'Вопрос '+(i+1)+' из '+checks.length:title;
      help.textContent=active?checks[i][0]:instruction;
      feedback.textContent='';
      host.classList.remove('miss');
      quiz.textContent=active?'К модели':'Проверить себя →';
      select(active?-1:1);
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'nearest'});
    }
    quiz.onclick=()=>ask(index<0?0:solved&&index+1<checks.length?index+1:-1);
    for(const button of buttons){
      const i=+button.dataset.layer;
      if(button.classList.contains('cable-pin')){
        button.style.left=pins[i][0]/9+'%';
        button.style.top=pins[i][1]/4.2+'%';
      }
      button.onclick=()=>{
        if(index>=0&&solved)return;
        select(i);
        if(index<0)return;
        const [,correct,why,hint]=checks[index];
        solved=i===correct;
        host.classList.toggle('miss',!solved);
        feedback.textContent=solved?(index===checks.length-1?'Готово! ':'Верно! ')+why:'Попробуйте ещё раз. '+hint;
        if(solved)buttons.forEach(b=>b.setAttribute('aria-disabled','true'));
        if(solved&&index+1<checks.length)quiz.textContent='Дальше →';
        if(feedback.getBoundingClientRect().bottom>innerHeight)feedback.scrollIntoView({block:'nearest'});
      };
    }
    slider.oninput=redraw;
    model.onpointerdown=e=>{
      if(e.target!==canvas||!e.isPrimary)return;
      drag=[e.clientX,+slider.value,model.clientWidth,e.pointerId];
      model.setPointerCapture(e.pointerId);
    };
    model.onpointermove=e=>{
      if(!drag||drag[3]!==e.pointerId)return;
      slider.value=drag[1]-(e.clientX-drag[0])*180/drag[2];redraw();
    };
    model.onlostpointercapture=()=>{drag=null;};
    find('.cable-mode').onclick=e=>{
      e.currentTarget.setAttribute('aria-pressed',String(host.classList.toggle('night')));
    };
    select(1);
    const observer=window.ResizeObserver&&new ResizeObserver(redraw);
    observer?.observe(model);
    return ()=>{observer?.disconnect();cancelAnimationFrame(frame);};
  };
})();
