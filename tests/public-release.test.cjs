'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),test=require('node:test');
const dir=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(dir,name),'utf8');
test('Pages · исключение материалов для внутреннего использования',()=>{
 const list=read('_config.yml').split(/\r?\n/).filter(l=>l.trim().startsWith('- ')).map(l=>l.trim().slice(2));
 for(const name of ['tests','server','notes','assets/eb/report.js','assets/eb/record.js'])assert.ok(list.includes(name));
 for(const pdf of fs.readdirSync(path.join(dir,'assets')).filter(n=>n.startsWith('СОУТ_')&&n.endsWith('.pdf')))assert.ok(list.includes('assets/'+pdf));
 assert.doesNotMatch(read('sofrino.html'),/openViewer\('assets\/СОУТ_/);
});
test('Pages · старый адрес именного режима не принимает данные',()=>{
 const s=read('el-group-1-record.html');
 assert.match(s,/connect-src 'none'/);assert.match(s,/form-action 'none'/);
 assert.match(s,/href="el-group-1.html#test"/);
 assert.doesNotMatch(s,/<(?:form|script|input|textarea)\b|https?:\/\//i);
});
test('Pages · тестовые маршруты не используют внешние формы и старый обработчик',()=>{
 const html=fs.readdirSync(dir).filter(n=>n.endsWith('.html')).map(read).join('\n');
 assert.doesNotMatch(html,/https:\/\/demoonstars.github.io\/(?:Test_|GO_ChS_Test|UAV_Threat_Test|hygiene-training|mentoring-quiz|conflict-management)|functions\.yandexcloud\.net|script\.google\.com|assets\/eb\/(?:record|report)\.js/);
 const courses=new Set(Array.from(html.matchAll(/academy\.html\?course=([a-z-]+)#test/g),m=>m[1]));
 for(const course of courses)assert.ok(fs.existsSync(path.join(dir,'assets','academy',course+'.js')),course);
 assert.ok(courses.has('fire-in')&&courses.has('fire-place')&&courses.has('ot-intro')&&courses.has('ot-program-a'));
 for(const f of fs.readdirSync(path.join(dir,'assets','academy')).filter(f=>f.endsWith('.js'))){
   assert.doesNotMatch(read('assets/academy/'+f),/\bfetch\s*\(|XMLHttpRequest|sendBeacon|new WebSocket|functions\.yandexcloud\.net|script\.google\.com/);
 }
});
test('Самоподготовка · приоритет реальной экстренной помощи и границы очной практики',()=>{
 const aid=read('assets/aid/lessons.js');
 assert.match(aid,/Если нормального дыхания нет, вызовите 112/);
 assert.match(aid,/При настоящих признаках инсульта немедленно вызовите/);
 assert.match(aid,/Не давите на повреждённый глаз, выпавшие органы/);
 assert.match(read('assets/academy/go.js'),/место пожара и свою фамилию/);
 assert.match(read('assets/academy/guide.js'),/практические навыки отрабатывают очно/);
});
