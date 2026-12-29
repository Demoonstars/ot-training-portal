'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const icons = new Set('route plan shield helmet people stop alert aid eye tools clock book mask ear glove boots fire call'.split(' '));
const run = (context, asset) => {
  const filename = path.resolve(__dirname, '../assets', asset + '.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, {filename});
};

// Сохранённые ссылки #lesson-N и прогресс зависят от порядка. Берём по слову
// из названий урока и соответствующей ситуации, чтобы заметить сдвиг любого списка.
const pairs = {
  'ot-intro': [
    ['день','регистрации'], ['территории','раздевалку'], ['вводный','должность'],
    ['привычный','мастерскую'], ['усталость','упаковочном'], ['царапины','заусенец'],
    ['тревоги','связи'], ['приоритеты','следы'], ['пострадавшим','очевидец'], ['завершают','сменой']
  ],
  'ot-program-a': [
    ['руководитель','упаковки'], ['роли','шумом'], ['бюджет','освещение'],
    ['специальная','окраски'], ['класс','папка'], ['риска','матрица'],
    ['учиться','обучение'], ['знаний','приказе'], ['здоровье','ночной'],
    ['несчастного','пострадавших'], ['суот','жалоб']
  ],
  'ot-program-b': [
    ['опасности','техник'], ['наставнику','наставником'], ['риск','весового'],
    ['погрузчики','разгрузочной'], ['пуску','дверца'], ['вытяжка','покрытия'],
    ['защищает','опасность'], ['старта','каска'], ['перерыва','розлива'],
    ['заказчика','графика'], ['травмы','дыхание']
  ],
  'ot-ppe': [
    ['практике','учебном'], ['выдать','склада'], ['маркировке','очки'],
    ['примерка','витрины'], ['осмотр','перчатки'], ['дежурный','щитка'],
    ['контакта','паспортом'], ['очищать','умывальника'], ['мороз','холодные'],
    ['подрядчик','бригады'], ['испытания','записи'], ['сушка','ночь'], ['изделие','каски']
  ],
  'fire-in': [
    ['пришёл','пропуска'], ['календарь','гостиницу'], ['каждого','выставке'],
    ['задымления','дверью'], ['выходу','уборки'], ['праздник','праздника'],
    ['дым','корпуса'], ['автоматика','сбора'], ['стойкой','ночью'], ['репетиции','результата']
  ],
  'fire-place': [
    ['точка','прачечную'], ['ворот','поставки'], ['загореться','гладильного'],
    ['маркировка','мастерская'], ['шкафа','перестановки'], ['сигнал','панели'],
    ['отрезан','этажа'], ['ожоге','противень'], ['обход','кабинет'], ['практика','репетиция']
  ],
  go: [
    ['месяц','календаре'], ['инструктаж','встреча'], ['сирена','мастерской'],
    ['команды','развилка'], ['112','направить'], ['убежище','поток'],
    ['регистрация','колонны'], ['сопровождение','посадки'], ['состояние','сознания'], ['разговор','информации']
  ],
  drone: [
    ['сирена','наушники'], ['доступный','пробный'], ['внутри','этаже'],
    ['холле','витринами'], ['улице','корпусами'], ['дороге','остановке'],
    ['помогите','помощь'], ['обломок','дворе'], ['112','фотографии'], ['отбой','выход']
  ],
  aid: [
    ['аптечка','тележка'], ['112','бригада'], ['жгут','ноги'], ['ранения','осколок'],
    ['сознание','вдохами'], ['взрослому','слр'], ['дефибриллятор','бассейна'], ['подавился','обедом'],
    ['травмы','лестницы'], ['ожоги','пар'], ['электротравма','мороз'], ['отравления','уборки'],
    ['инсульт','очереди'], ['укусы','ужаления'], ['поддержка','бригаду'], ['перемещение','скорой']
  ],
  hotel: [
    ['заселения','пристройке'], ['отделка','перепланировки'], ['прачечной','простыней'],
    ['пятьдесят','кладовая'], ['календарь','выезд'], ['санузел','санузла'],
    ['раствор','ёмкости'], ['очистки','тележка'], ['отходов','обход'], ['смена','комплект']
  ],
  mentor: [
    ['поручили','учит'], ['оплата','график'], ['план','успеть'],
    ['приёма','пауза'], ['объяснение','принят'], ['прервать','машине'],
    ['данные','утечек'], ['доверие','подсказка'], ['повторение','полночь'], ['передача','итог']
  ],
  talk: [
    ['угроза','возврата'], ['фразы','жалобе'], ['приватности','связи'],
    ['брони','поезд'], ['доплата','счёте'], ['заезд','тарифа'],
    ['полномочий','обещать'], ['грубости','тон'], ['службы','доставки'], ['результата','открытым']
  ]
};

function plain(value, field) {
  assert.equal(typeof value, 'string', field);
  assert.ok(value.trim(), field);
  assert.doesNotMatch(value, /<\/?[a-z!][^>]*>|[\u0000-\u001f\ufffd]/i, field);
  return value.trim().toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ');
}
function distinct(list, field) {
  assert.equal(new Set(list.map(s => plain(s, field))).size, list.length, field);
}
function checkSource(pack, lesson, point, ref) {
  const key = ref || lesson.ref;
  assert.ok(Object.hasOwn(pack.sources, key), 'Источник ' + key);
  const [label, address] = pack.sources[key];
  plain(point || lesson.point, 'Статья, пункт или раздел источника');
  plain(label, 'Название источника');
  const url = new URL(address);
  assert.equal(url.protocol, 'https:');
  assert.equal(url.username + url.password, '');
}

const catalog = vm.createContext({});
run(catalog, 'academy/subjects');
assert.deepEqual(Array.from(catalog.academyTopics, topic => topic.id).sort(), Object.keys(pairs).sort());

for (const {id} of catalog.academyTopics) {
  const context = vm.createContext({});
  if (id === 'aid') run(context, 'aid/lessons');
  run(context, 'academy/' + id);
  run(context, 'academy/cases/' + id);
  const {coursePack: pack, studyCases: cases} = context;
  const {groups, items} = cases;
  const numbers = Array.from(groups).flatMap(([, indexes]) => Array.from(indexes));

  pairs[id].forEach(([topic, scene], i) => {
    test(id + ' #lesson-' + (i + 1) + ' · ' + pack.lessons[i]?.title + ' → ' + items[i]?.title, () => {
      if (i === 0) {
        assert.equal(pack.id, id);
        assert.equal(cases.id, id);
        assert.equal(pack.lessons.length, pairs[id].length);
        assert.equal(items.length, pairs[id].length);
        assert.ok(groups.length >= 3 && groups.length <= 5, 'Число тематических разделов');
        distinct(groups.map(group => group[0]), 'Повторяющийся раздел');
        assert.ok(groups.every(([, indexes]) => Array.isArray(indexes) && indexes.length), 'Пустой раздел');
        assert.deepEqual(numbers, Array.from(pairs[id].keys()), 'Индексы и порядок уроков в разделах');
        distinct(items.map(item => item.title), 'Повторяющееся название ситуации');
        distinct(items.map(item => item.base), 'Повторяющаяся исходная ситуация');
      }
      const lesson = pack.lessons[i];
      const item = items[numbers[i]];
      assert.ok(plain(lesson.title, 'Заголовок').includes(plain(topic, 'Тема')), 'Нарушен порядок уроков');
      assert.ok(plain(item.title, 'Ситуация').includes(plain(scene, 'Сюжет')), 'Ситуация относится к другому уроку');
      assert.ok(icons.has(item.icon), 'Неизвестный значок ' + item.icon);
      plain(item.tags, 'Синонимы для поиска');
      plain(item.base, 'Условия');
      checkSource(pack, lesson);
      assert.ok(Array.isArray(item.choices) && item.choices.length >= 2 && item.choices.length <= 3);
      for (const choice of item.choices) {
        assert.ok(Array.isArray(choice) && choice.length >= 4 && choice.length <= 6);
        checkSource(pack, lesson, choice[4], choice[5]);
        distinct(choice.slice(1, 4), 'Условие, решение и объяснение должны различаться');
      }
      ['Подпись', 'Изменившееся условие', 'Решение', 'Причина'].forEach((field, index) => {
        distinct(item.choices.map(row => row[index]), field + ' должно отличаться между вариантами');
      });
      assert.ok(Array.isArray(item.check) && item.check.length === 2);
      distinct(item.check, 'Самопроверка');
      for (const step of item.check) assert.doesNotMatch(step, /^\s*[✓✔☑✅]/u);
    });
  });
}
