const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync, statSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const dir = join(__dirname, '..', 'assets', 'eb');
const source = name => readFileSync(join(dir, name), 'utf8');

test('Электробезопасность · оформление работает без внешних шрифтов и картинок', () => {
  for (const file of ['polar.css', 'inside.css', 'programs.css']) {
    const css = source(file);
    assert.doesNotMatch(css, /@import/i);
    for (const [,url] of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
      if (url==='pendant.svg') {
        // Все отсылки декоративной подвески ведут к элементам того же рисунка.
        assert.doesNotMatch(source(url), /<script|<image|<foreignObject|\shref="(?!#)|xlink:href="(?!#)|url\((?!#)/i);
      } else assert.match(url, /^[\w-]+\.(webp|woff2)$/);
      assert.ok(statSync(join(dir, url)).size > 0, url);
    }
  }
  for (const bundle of [
    ['horizon-900.webp','gear-900.webp'],
    ['globe-896.webp','pins-243.webp','steps-378.webp','pendant.svg']
  ]) {
    const bytes = bundle.reduce((total,file) => total + statSync(join(dir,file)).size, 0);
    assert.ok(bytes <= 60*1024, 'Графика первого экрана на телефоне ' + bytes + ' байт');
  }
});

test('Электробезопасность · календарь, ручной выбор и смена темы в другой вкладке', () => {
  const handlers = {}, classes = new Set();
  const classList = {
    add(name) { classes.add(name); },
    contains(name) { return classes.has(name); },
    toggle(name, on) { if (on) classes.add(name); else classes.delete(name); }
  };
  let saved = null, day = 1219, pressed;
  const on = (name, fn) => { handlers[name] = fn; };
  const button = {
    addEventListener:on,
    setAttribute(name, val) { if (name==='aria-pressed') pressed = val; }
  };
  vm.runInNewContext(source('polar.js'), {
    Date: class { getMonth(){return Math.floor(day/100)-1;} getDate(){return day%100;} },
    document:{documentElement:{classList},querySelector:()=>button,addEventListener:on},
    addEventListener:on,
    navigator:{connection:{saveData:true}},
    localStorage:{getItem:()=>saved, setItem:(_, val)=>{saved=val;}}
  });
  handlers.DOMContentLoaded();
  assert.ok(classes.has('light-device') && classes.has('save-data'));
  assert.equal(pressed, 'false');
  for (const [date,expected] of [[1220,true],[1231,true],[101,true],[115,true],[116,false]]) {
    day=date;
    handlers.pageshow();
    assert.equal(classes.has('winter'), expected);
    assert.equal(pressed,String(expected));
  }
  handlers.click();
  assert.equal(saved,'1');
  handlers.pageshow();
  assert.equal(pressed,'true');
  day=1228;
  saved='0';
  handlers.storage({key:'ot-training:eb:2:winter'});
  assert.equal(pressed,'false');
  saved=null;
  handlers.storage({key:null});
  assert.equal(pressed,'true');
});
