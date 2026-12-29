'use strict';
// node tests/academy-motion-browser.cjs. Локальные ответы Playwright. BROWSER_CHANNEL по умолчанию msedge.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const pw = require('playwright');
const root = path.resolve(__dirname, '..');
const base = 'http://localhost/ot-training-portal/';
const channel = process.env.BROWSER_CHANNEL || 'msedge';
const issues = [];
const stats = {
  desktop:0, mobile:0, lite:0, moving:0, winterChanges:0, offscreen:0, paused:0,
  lesson:0, persisted:0, reduced:0, rotation:0, keyboard:0, touch:0
};
let stage = 'каталог';

// Считаем работу именно на холстах обложки, включая отсоединённые после перехода.
// События прокрутки, ожидания самого Playwright и нарисованные в памяти образцы не учитываются.
function observe(lite) {
  Object.defineProperty(navigator,'hardwareConcurrency',{value:lite?2:8});
  Object.defineProperty(navigator,'deviceMemory',{value:lite?2:8});
  const counts = window.__draws = {writes:0, rafWrites:0, activeTicks:0};
  const raf = window.requestAnimationFrame.bind(window);
  const animators = new WeakSet();
  window.requestAnimationFrame = fn => raf(t => {
    const before = counts.writes;
    fn(t);
    if(counts.writes!==before){
      counts.rafWrites++;
      animators.add(fn);
    }
    if(animators.has(fn))counts.activeTicks++;
  });
  const proto = CanvasRenderingContext2D.prototype;
  for(const name of ['clearRect','drawImage','fill','stroke','fillRect','putImageData']){
    const draw = proto[name];
    proto[name] = function(...args){
      if(this.canvas.classList?.contains('weather'))counts.writes++;
      return draw.apply(this,args);
    };
  }
}

async function setup(browser, profile){
  const mobile = profile!=='desktop';
  const ctx = await browser.newContext({
    locale:'ru-RU',serviceWorkers:'block',reducedMotion:'no-preference',deviceScaleFactor:1,
    viewport:mobile?{width:390,height:844}:{width:1366,height:850},
    hasTouch:mobile, isMobile:mobile&&channel!=='firefox'
  });
  ctx.setDefaultTimeout(7500);
  await ctx.route('**/*',route=>{
    const req = route.request(), url = req.url();
    const rel = url.startsWith(base) ? decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]) : '';
    const file = path.resolve(root,rel);
    if(req.method()!=='GET'||!file.startsWith(root+path.sep)||
      !/^(?:assets\/academy\/|assets\/aid\/lessons\.js$|assets\/eb\/onest-[a-z]+\.woff2$|(?:course-ot|ot-ppe|ot-program-b|academy)\.html$)/.test(rel)||
      !fs.existsSync(file)||!fs.statSync(file).isFile()){
      issues.push(stage+' / запрос запрещён '+req.method()+' '+(rel||'внешний адрес'));
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  await ctx.addInitScript(observe,profile==='lite');
  const page = await ctx.newPage();
  page.on('pageerror',err=>issues.push(stage+' '+err.message));
  return {ctx,page,mobile};
}

async function image(page,previous=''){
  await page.waitForFunction(old=>{
    const img = document.querySelector('.hero img.artwork');
    return img?.complete&&img.naturalWidth>0&&img.currentSrc&&img.currentSrc!==old;
  },previous);
  return page.evaluate(async()=>{
    const img = document.querySelector('.hero img.artwork');
    await img.decode();
    const canvas = document.querySelector('.hero canvas.weather');
    const pic = img.getBoundingClientRect(), box = canvas.getBoundingClientRect();
    const doc = document.documentElement;
    if(doc.scrollWidth>doc.clientWidth+1||!pic.width||!pic.height)throw Error('Размер обложки');
    if(!canvas.closest('[hidden]')&&getComputedStyle(canvas).display!=='none'&&
       ['left','right','top','bottom'].some(key=>Math.abs(box[key]-pic[key])>1.5)){
      throw Error('Холст смещён относительно фотографии');
    }
    return img.currentSrc;
  });
}

// Два разных непустых кадра с интервалом. Не фиксируем палитру, точное время кадра или сюжет.
async function moving(page){
  await page.evaluate(()=>{
    const test = document.createElement('canvas');
    test.width=192; test.height=86;
    const c = test.getContext('2d',{willReadFrequently:true});
    const canvas = document.querySelector('.hero canvas.weather');
    const baseTicks = window.__draws.rafWrites;
    let ref, at, ticks;
    window.__changed = ()=>{
      if(!canvas.isConnected||window.__draws.rafWrites<=baseTicks)return false;
      if(ref&&(ticks===window.__draws.rafWrites||performance.now()-at<90))return false;
      c.clearRect(0,0,test.width,test.height);
      c.drawImage(canvas,0,0,test.width,test.height);
      const pixels = c.getImageData(0,0,test.width,test.height).data;
      if(!pixels.some((v,i)=>i%4===3&&v>0))return false;
      if(!ref){ref=pixels; at=performance.now(); ticks=window.__draws.rafWrites;return false;}
      let changed=0;
      for(let i=0;i<ref.length;i+=4){
        if((ref[i]!==pixels[i]||ref[i+1]!==pixels[i+1]||ref[i+2]!==pixels[i+2]||ref[i+3]!==pixels[i+3])&&++changed>=3)return true;
      }
      return false;
    };
  });
  await page.waitForFunction(()=>window.__changed(),null,{polling:42,timeout:4000});
  await page.evaluate(()=>{delete window.__changed;});
  stats.moving++;
}

async function stopped(page,reason){
  // Даём IntersectionObserver и ResizeObserver доставить сообщения перед измерением.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const before = await page.evaluate(()=>({...window.__draws}));
  await page.waitForTimeout(205);
  assert.deepEqual(await page.evaluate(()=>({...window.__draws})),before,stage+' / '+reason);
  stats[reason]++;
}

async function run(browser,profile){
  const {ctx,page,mobile}=await setup(browser,profile);
  try{
    await page.goto(base+'course-ot.html');
    await page.waitForSelector('.subject a.primary');
    const urls = await page.locator('.subject a.primary,.other a').evaluateAll(all=>
      all.filter(a=>/\/(?:academy|ot-ppe|ot-program-b)\.html$/.test(a.pathname)).map(a=>a.href));
    assert.equal(new Set(urls).size,12);
    assert.equal(urls.length,12);
    const hit = async(selector,key='Enter')=>{
      if(mobile){await page.locator(selector).tap(); stats.touch++;}
      else {await page.locator(selector).press(key); stats.keyboard++;}
    };
    const pause = '.hero [data-do=still]';
    const covers = new Set();
    for(const url of urls){
      stage=profile+' / '+url.slice(base.length);
      await page.goto(url);
      await page.waitForSelector('.hero .display');
      const first=await image(page);
      covers.add(first);
      if(profile!=='lite')await moving(page);
      const winter=await page.getAttribute('#winter','aria-pressed');
      assert.ok(['true','false'].includes(winter));
      await hit('#winter');
      assert.equal(await page.getAttribute('#winter','aria-pressed'),String(winter==='false'));
      covers.add(await image(page,first));
      stats.winterChanges++;
      if(profile==='lite'){
        await stopped(page,'lite');
        assert.equal(await page.evaluate(()=>window.__draws.rafWrites),0,stage+' / перерисовка на слабом устройстве');
        continue;
      }
      await moving(page);
      if(profile==='mobile'){
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
        await stopped(page,'reduced');
        await page.emulateMedia({reducedMotion:'no-preference'});
        await moving(page);
        if(!stats.rotation){
          for(const viewport of [{width:844,height:390},{width:390,height:844}]){
            await page.setViewportSize(viewport);
            await image(page); await moving(page); stats.rotation++;
          }
        }
      }else{
        await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
        await page.waitForFunction(()=>document.querySelector('.hero canvas.weather').getBoundingClientRect().bottom<=0);
        await stopped(page,'offscreen');
        await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
        await moving(page);
      }
      // Уходим во время воспроизведения. Пауза заранее замаскировала бы утечку на старом холсте.
      await hit('.hero a.primary');
      await page.waitForSelector('.lesson');
      await stopped(page,'lesson');
      await hit('.crumb a[href="#home"]');
      await page.waitForSelector('.hero .display');
      await image(page);
      await moving(page);
      await hit(pause,'Space');
      assert.equal(await page.getAttribute(pause,'aria-pressed'),'true');
      await stopped(page,'paused');
      await page.reload();
      await page.waitForSelector('.hero .display');
      await image(page);
      assert.equal(await page.getAttribute(pause,'aria-pressed'),'true');
      await stopped(page,'persisted');
      await hit(pause);
      assert.equal(await page.getAttribute(pause,'aria-pressed'),'false');
      await moving(page);
      stats[profile]++;
    }
    assert.equal(covers.size,24,'Ожидались отдельные обычные и зимние обложки 12 курсов');
  }finally{await ctx.close();}
}

(async()=>{
  const engine=pw[channel]||pw.chromium;
  const browser=await engine.launch({headless:true,...(engine===pw.chromium&&channel!=='chromium'?{channel}:{})});
  try{
    for(const profile of ['desktop','mobile','lite'])await run(browser,profile);
    assert.deepEqual(issues,[]);
    console.log(channel,browser.version(),JSON.stringify(stats),'issues',issues.length);
  }finally{await browser.close();}
})().catch(err=>{console.error(channel,stage,stats,issues.slice(0,4),err);process.exitCode=1;});
