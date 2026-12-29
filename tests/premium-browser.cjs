'use strict';
// Запуск: node tests/premium-browser.cjs. Все ответы локальные, без HTTP-сервера и внешнего трафика.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require('playwright');
const channel = process.env.BROWSER_CHANNEL || 'msedge';
const base = 'http://localhost/ot-training-portal/';
const root = path.resolve(__dirname, '..');
const mobile = ['chrome', 'webkit'].includes(channel);
const failures = [], external = [];
const stats = {
  courses:0, lessons:0, branches:0, checklists:0, warmups:0, questions:0, searches:0,
  offline:0, noCases:0, noImages:0, noJS:0
};
// Слова добавлены в tags практикума. Один и тот же урок должен открыться с опечаткой и без неё.
const terms = {
  'ot-intro':['раздевалка',2], 'ot-program-a':['планировка',1],
  'ot-program-b':['идентификация',3], 'ot-ppe':['полумаска',1],
  'fire-in':['заселение',1], 'fire-place':['тележка',2], go:['совместить',2],
  drone:['резервный',2], aid:['погрузка',1], hotel:['паркинг',1],
  mentor:['переговорная',4], talk:['нападение',1]
};
let stage = 'каталог';
async function setup(browser, javaScriptEnabled) {
  const context = await browser.newContext({
    locale:'ru-RU', serviceWorkers:'block', javaScriptEnabled, reducedMotion:'reduce',
    viewport: mobile ? {width:390,height:844} : {width:1366,height:850}, hasTouch:mobile, isMobile:mobile
  });
  const blocked = new Set();
  const state = {fault:'', blocked};
  await context.route('**/*', route => {
    const request = route.request(), url = request.url();
    if (request.method() !== 'GET' || !url.startsWith(base)) {
      external.push(request.method() + ' ' + url);
      return route.abort();
    }
    const name = decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]);
    const file = path.resolve(root, name);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      failures.push('Нет локального ресурса ' + name);
      return route.fulfill({status:404});
    }
    if (state.fault === 'offline' ||
        (state.fault === 'cases' && name.startsWith('assets/academy/cases/')) ||
        (state.fault === 'images' && name.startsWith('assets/academy/art/'))) {
      blocked.add(name);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  context.setDefaultTimeout(7500);
  if (javaScriptEnabled) await context.addInitScript(() => Object.defineProperty(navigator,'hardwareConcurrency',{value:2}));
  const page = await context.newPage();
  page.on('pageerror', err => failures.push(stage + ' ' + err));
  return {context, page, state};
}

// Вызывается в DOM активного урока. Каждую ветку выбираем кнопкой, после последней возвращаемся к первой.
function checkLesson(i) {
  const lesson = coursePack.lessons[i], item = studyCases.items[i];
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const verify = (condition, name) => {if (!condition) throw Error(coursePack.id + ' ' + lesson.title + ' / ' + name);};
  verify($('#decision h2').textContent === item.title && $('#decision > p').textContent === item.base, 'сюжет');
  verify($('.rungs [aria-current=step]').hash === location.hash, 'шаг');
  const buttons = all('#decision [data-do=vary]');
  verify(buttons.length === item.choices.length && buttons[0].getAttribute('aria-pressed') === 'true','исходное условие');
  for (let j=1; j<=buttons.length; ++j) {
    const k = j % buttons.length;
    const [label, change, action, why, point, ref] = item.choices[k];
    verify(buttons[k].textContent === label && !buttons[k].disabled && buttons[k].getClientRects().length, 'кнопка ' + k);
    buttons[k].click();
    verify(buttons.every((b,n) => b.getAttribute('aria-pressed') === String(n===k)), 'выбор ' + k);
    const rows = all('#outcome .branch p');
    verify(rows.length === 3 && [change,action,why].every((t,n) => rows[n].textContent === t), 'изменение, решение и причина ' + k);
    const [name, url] = coursePack.sources[ref || lesson.ref], link = $('#outcome .refs a');
    verify(link?.getAttribute('href') === url && link.textContent.includes(name) &&
      link.textContent.includes(point || lesson.point) && link.relList.contains('noopener'), 'ссылка ' + k);
  }
  const checks = all('#checklist .verify');
  verify(checks.length === item.check.length && checks.every((el,n) => el.textContent === item.check[n]), 'самопроверка');
  verify(!$('#checklist :checked'), 'пустые отметки');
  checks.forEach((label,k) => {
    label.click();
    verify(all('#checklist :checked').length === k+1, 'галочка ' + k);
  });
  verify($('#checks').textContent.includes('Готово'), 'завершение проверки');
  checks[0].click();
  verify($('#checks').textContent.includes('1 из 2') && !checks[0].querySelector('input').checked, 'снятие отметки');
  return buttons.length;
}

function checkFive(section) {
  const lessons = coursePack.lessons;
  const ids = section ? studyCases.groups[0][1] : lessons.map((_,i) => i);
  const items = ids.flatMap(i => lessons[i].questions.map(q => ({q,i})));
  const seen = new Set(), wrong = new Set();
  const $ = s => document.querySelector(s);
  const verify = (condition, name) => {if (!condition) throw Error(coursePack.id + ' ' + location.hash + ' / ' + name);};
  const attempt = () => localStorage.getItem('sdo:guide:1:' + coursePack.id + ':attempt');
  const previous = attempt();
  for (let j=0; j<5; ++j) {
    const title = $('#task legend').textContent;
    const item = items.find(row => row.q[0] === title);
    verify(item && !seen.has(title), 'тема и уникальность ' + title);
    seen.add(title);
    const choice = !section && j<2 ? j+1 : 0;
    if (choice) wrong.add('#lesson-' + (item.i+1));
    $('#task input[value="' + choice + '"]').click();
    verify($('#task fieldset').disabled, 'повторный выбор');
    const feedback = document.querySelectorAll('#feedback .reason');
    verify(feedback.length === 3 && Array.from(feedback).every((node,n) =>
      node.querySelector('p').textContent === item.q[n+4]), 'разбор');
    verify(feedback[choice].textContent.includes(choice ? 'Ваш выбор' : 'Верно'), 'ответ');
    $('[data-do=forward]').click();
  }
  verify($('main h1').textContent === (section ? 'Верно 5 из 5' : 'Верно 3 из 5'), 'итог разминки');
  const links = Array.from(document.querySelectorAll('main .chips a'), el=>el.hash);
  verify(links.length === wrong.size && links.every(h=>wrong.has(h)), 'ссылки на ошибки');
  verify(attempt() === previous, 'самостоятельный результат');
  $('[data-do=retry]').click();
  verify($('.quick h1')?.textContent.includes('1 из 5') && !$('#task input:checked'), 'повтор разминки');
  return seen.size;
}

async function main() {
  const engine = pw[channel] || pw.chromium;
  const browser = await engine.launch({headless:true, ...(engine===pw.chromium ? {channel} : {})});
  try {
    const {context, page, state} = await setup(browser, true);
    const disabled = await setup(browser, false);
    const goto = async (url, selector) => {
      await page.goto(url);
      await page.waitForSelector(selector, {state:'attached'});
    };
    const jump = async (hash, selector) => {
      await page.evaluate(h => {location.hash=h;}, hash);
      await page.waitForSelector(selector, {state:'attached'});
    };
    await goto(base+'course-ot.html', '.other a');
    const routes = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('.subject a.primary,.other a'));
      return academyTopics.map(({id}) => [id, links.find(a => a.href.includes(id))?.href]);
    });
    assert.equal(routes.length,12);
    for (const [id,url] of routes) {
      stage = id + ' / обложка';
      assert.ok(url?.startsWith(base), stage);
      await goto(url,'.display');
      const count = await page.evaluate(() => studyCases.items.length);
      assert.equal(await page.evaluate(() => coursePack.id), id);
      await page.waitForFunction(() => document.querySelector('.hero img.artwork')?.naturalWidth>0);
      stage = id + ' / поиск';
      await jump('#topics','#list');
      const [term, lesson] = terms[id];
      const field = page.locator('.find input');
      for (const query of [term,term.slice(0,3)+term.slice(4)]) {
        await field.fill(query);
        assert.equal(await page.locator('#list [data-topic]').first().getAttribute('data-topic'),String(lesson-1),id+' '+query);
        stats.searches++;
      }
      await field.press('ArrowDown');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.topic),String(lesson-1));
      await page.keyboard.press('Enter');
      await page.waitForSelector('#decision');
      assert.ok(page.url().endsWith('#lesson-'+lesson),stage);
      for (let i=0; i<count; ++i) {
        stage = id + ' / урок ' + (i+1);
        await page.evaluate(i => {location.hash='#lesson-'+(i+1);},i);
        await page.waitForFunction(i => document.querySelector('.lesson h1')?.textContent===coursePack.lessons[i].title,i);
        stats.branches += await page.evaluate(checkLesson, i);
        stats.lessons++;
        stats.checklists++;
      }
      stage = id + ' / без сети';
      state.fault = 'offline';
      await context.setOffline(true);
      await page.waitForFunction(()=>document.querySelector('#network')?.textContent.includes('Нет сети'));
      await jump('#home','.display');
      await page.locator('a[href="#five"]').first().click();
      await page.waitForSelector('.quick #task');
      stats.questions += await page.evaluate(checkFive,false);
      stats.warmups++;
      await context.setOffline(false);
      state.fault = '';
      await page.waitForFunction(()=>document.querySelector('#network')?.textContent==='');
      stats.offline++;
      stage = id + ' / раздел';
      await jump('#unit-1','#list');
      assert.equal(await field.inputValue(),'',stage+' сохраняет посторонний запрос');
      const current = await page.locator('#list [data-topic]').evaluateAll(nodes=>nodes.map(el=>Number(el.dataset.topic)));
      assert.deepEqual(current,await page.evaluate(()=>studyCases.groups[0][1]),stage);
      await field.fill('урок 1');
      await field.press('Enter');
      await page.waitForSelector('.lesson');
      await page.locator('.crumb a[href="#unit-1"]').click();
      await page.waitForSelector('#list');
      assert.equal(await field.inputValue(),'урок 1',stage+' потерял свой запрос при возврате');
      assert.equal(await page.locator('#list [data-topic]').count(),1);
      await page.locator('a[href="#five-1"]').click();
      await page.waitForSelector('.quick #task');
      stats.questions += await page.evaluate(checkFive,true);
      stats.warmups++;

      stage = id + ' / отсутствует модуль ситуаций';
      state.blocked.clear();
      state.fault = 'cases';
      await goto(url,'.display');
      assert.ok(state.blocked.has('assets/academy/cases/'+id+'.js'));
      assert.match(await page.innerText('main'), /ситуации не загрузились/);
      await jump('#lesson-1','.lesson #task');
      assert.equal(await page.locator('#decision, #checklist').count(),0);
      assert.match(await page.innerText('.lesson'),/ситуации не загрузились/);
      await page.locator('#task input[value="0"]').evaluate(el=>el.click());
      await page.waitForSelector('#feedback .explain');
      await jump('#test','[data-do=start]');
      await page.locator('[data-do=start]').click();
      await page.waitForSelector('.quiz #prompt');
      stats.noCases++;

      stage = id + ' / изображения недоступны';
      state.blocked.clear();
      state.fault = 'images';
      await goto(url,'.display');
      await page.waitForFunction(()=>document.querySelector('.hero img.artwork')?.hidden);
      assert.ok([...state.blocked].some(src=>src.endsWith('-t.webp')),stage);
      await jump('#lesson-1','#decision');
      await page.waitForFunction(()=>document.querySelector('.chapter img.artwork')?.hidden);
      await page.evaluate(checkLesson,0);
      stats.noImages++;
      state.fault = '';

      stage = id + ' / JavaScript отключён';
      await disabled.page.goto(url);
      assert.match(await disabled.page.innerText('main'),/JavaScript/);
      assert.equal(await disabled.page.locator('main a[href="course-ot.html"]').count(),1);
      assert.equal(await disabled.page.locator('main button, main form').count(),0);
      stats.noJS++;
      stats.courses++;
    }
    assert.deepEqual(external,[]);
    assert.deepEqual(failures,[]);
    assert.equal(stats.lessons,131);
    assert.equal(stats.branches,336);
    console.log(channel, browser.version(), JSON.stringify(stats), 'external', external.length, 'pageErrors', failures.length);
  } finally {await browser.close();}
}
main().catch(e=>{console.error(channel,stage,stats,external,failures,e);process.exitCode=1;});
