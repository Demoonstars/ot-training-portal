'use strict';
// node tests/academy-paths-browser.cjs — переходы по программе А, только локальные файлы.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require('playwright');
const channel = process.env.BROWSER_CHANNEL || 'msedge';
const base = 'http://localhost/ot-training-portal/';
const root = path.resolve(__dirname, '..');
const errors = [];
const stats = {skip:0, outline:0, searches:0, filters:0, attempts:0, repeated:0, empty:0};

async function checkSkip(page, hash) {
  const url = page.url();
  assert.equal(new URL(url).hash, hash);
  await page.locator('.skip').focus();
  await page.keyboard.press('Enter');
  assert.equal(page.url(), url, 'Ссылка «К содержанию» изменила маршрут ' + hash);
  assert.ok(await page.evaluate(() => document.querySelector('main').contains(document.activeElement)),
    'Фокус должен перейти к содержанию ' + hash);
  stats.skip++;
}

async function checkLesson(page) {
  await page.locator('.hero a.primary').click();
  await page.waitForSelector('.lesson');
  await checkSkip(page, '#lesson-1');
  await page.locator('[data-do=star]').click();
  await page.locator('.map a[href="#task"]').click();
  await page.locator('#task input[value="0"]').check();
  const initial = await page.textContent('#task legend');
  await page.locator('[data-do=more]').click();
  assert.notEqual(await page.textContent('#task legend'), initial);
  for (const id of ['essence', 'decision', 'task']) {
    await page.locator('.map a[href="#' + id + '"]').click();
    await page.waitForSelector('.map a[href="#' + id + '"][aria-current="location"]');
    assert.equal(await page.locator('.map [aria-current="location"]').count(), 1);
    stats.outline++;
  }
}

async function checkSearch(page) {
  await page.setViewportSize({width:390,height:844});
  await page.locator('.seek').click();
  const search = page.locator('.find input');
  // Эти примеры находятся в описаниях вариантов практикума.
  for (const [term,lesson] of [['светильников',3],['царапина',6],['накладка',6]]) {
    await search.fill(term);
    assert.equal(await page.locator('#list a').first().getAttribute('href'), '#lesson-' + lesson, term);
    stats.searches++;
  }
  await search.press('Enter');
  await page.waitForSelector('.matrix');
  await page.locator('.crumb a').first().click();
  assert.equal(await search.inputValue(), 'накладка');
  await search.fill('');
  const total = await page.locator('[data-topic]').count();
  for (const [key,hash,title,count] of [['saved','#saved','Закладки',1],['all','#topics','Уроки',total]]) {
    await page.locator('[data-key="' + key + '"]').click();
    assert.equal(new URL(page.url()).hash, hash);
    assert.equal(await page.textContent('main h1'), title);
    assert.equal(await page.locator('[data-topic]').count(), count);
    stats.filters++;
  }
  await page.locator('.crumb [href="#home"]').click();
}

async function checkEmpty(page) {
  await page.waitForSelector('.hero');
  await page.goto(page.url().split('#')[0] + '#five-errors');
  await page.waitForSelector('.quick');
  assert.match(await page.textContent('.quick'), /Сохранённых ошибок нет/i);
  assert.ok(await page.locator('.quick legend').isVisible());
  stats.empty++;
}

// Делаем по одной ошибке в уроках 4–6, вне первой подборки. Порядок банка остаётся случайным.
async function complete(page, wrong) {
  await page.locator('.crumb [href="#test"]').click();
  await page.locator('[data-do=start]').click();
  if (wrong > 1) await page.locator('[data-do=replace]').click();
  await page.waitForSelector('.quiz');
  if (wrong === 1) {
    await page.locator('.quiz input[value="1"]').check();
    await checkSkip(page, '#run');
    assert.equal(await page.locator('.quiz input:checked').inputValue(), '1');
  }
  const topics = await page.evaluate(() => Object.fromEntries(coursePack.lessons.flatMap(
    (lesson,i) => lesson.questions.map(q => [q[0],i+1]))));
  const missed = new Map();
  for (let i=0; i<50; i++) {
    const text = await page.textContent('#prompt');
    const lesson = topics[text];
    assert.ok(lesson, text);
    const mistake = lesson >= 4 && lesson < 4 + wrong && !missed.has(lesson);
    if (mistake) missed.set(lesson,text);
    await page.evaluate(mistake => {
      const form = document.querySelector('.quiz form');
      form.querySelector('input[value="' + (mistake ? '1' : '0') + '"]').click();
      form.querySelector('[type=submit]').click();
    },mistake);
    if (i < 49) {
      await page.waitForFunction(n => document.querySelector('.quiz progress')?.value === n, i+1, {polling:10});
    } else await page.locator('[data-do=finish-test]').click();
  }
  assert.equal(missed.size, wrong);
  assert.equal(await page.textContent('.result strong'), (50-wrong) + ' из 50');
  stats.attempts++;
  await page.locator('.sheet [href="#five-errors"]').click();
  await page.waitForSelector('.quick');
  if (wrong === 1) await checkSkip(page, '#five-errors');
  const seen = [];
  for (let i=0; i<5; i++) {
    const text = await page.textContent('.quick legend');
    assert.ok(missed.has(topics[text]), 'Посторонняя тема в разминке ' + text);
    assert.ok(!seen.includes(text), 'Повтор задания ' + text);
    seen.push(text);
    await page.locator('.quick input[value="0"]').check();
    await page.locator('[data-do=forward]').click();
  }
  assert.deepEqual(new Set(seen.slice(0,wrong)), new Set(missed.values()), 'Сначала нужны сами ошибки');
  stats.repeated += wrong;
  assert.equal(await page.textContent('main h1'), 'Верно 5 из 5');
}

async function checkSection(page) {
  await page.locator('.crumb [href="#home"]').click();
  await page.locator('[href="#unit-1"]').click();
  await page.waitForSelector('#matches');
  assert.match(await page.textContent('#matches'), /3 из 3/);
  await page.locator('[data-key=wrong]').click();
  assert.equal(await page.locator('[data-topic]').count(), 0);
  assert.match(await page.textContent('#matches'), /0 из 3/);
  assert.match(await page.textContent('#list'), /раздел|подборк|этой части/i);
  assert.doesNotMatch(await page.textContent('#list'), /тест ещё не пройден/i);
  await page.locator('[href="#topics"].plain').last().click();
  await page.waitForURL(/#topics$/);
  await page.waitForSelector('.library [href="#five-1"]', {state:'detached'});
  await page.locator('[data-key=wrong]').click();
  assert.deepEqual(await page.locator('[data-topic]').evaluateAll(rows => rows.map(a => a.hash)),
    ['#lesson-4','#lesson-5','#lesson-6']);
  stats.filters += 2;
}

async function main() {
  const engine = pw[channel] || pw.chromium;
  const browser = await engine.launch({headless:true, ...(engine === pw.chromium ? {channel} : {})});
  try {
    const context = await browser.newContext({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',
      viewport:{width:1366,height:850}});
    context.setDefaultTimeout(7500);
    await context.route('**/*', route => {
      const req = route.request(), url = req.url();
      if (req.method() !== 'GET' || !url.startsWith(base)) {
        errors.push('Нелокальный запрос или запись');
        return route.abort();
      }
      const file = path.resolve(root,decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]));
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        errors.push('Не найден файл ' + file);
        return route.fulfill({status:404});
      }
      return route.fulfill({path:file});
    });
    const page = await context.newPage();
    page.on('pageerror', err => errors.push(String(err)));
    await page.goto(base + 'course-ot.html');
    await page.locator('.subject [href$="course=ot-program-a"]').click();
    await checkLesson(page);
    await checkSearch(page);
    await checkEmpty(page);
    for (const wrong of [1,2,3]) await complete(page,wrong);
    await checkSection(page);
    assert.deepEqual(errors, []);
    console.log(channel, browser.version(), JSON.stringify(stats));
  } finally {
    await browser.close();
  }
}

main().catch(error => {console.error(channel, stats, errors, error);process.exitCode=1;});
