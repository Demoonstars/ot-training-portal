'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const test=require('node:test');
const src=path.resolve(__dirname,'../assets/academy');
const read=f=>fs.readFileSync(path.join(src,f),'utf8');
function inspect(bytes){
  const boxes=[];
  for(let i=0;i<bytes.length;){
    const len=bytes.readUInt32BE(i),type=bytes.toString('ascii',i+4,i+8);
    assert.ok(len>=8&&i+len<=bytes.length);
    boxes.push({type,offset:i});
    i+=len;
  }
  const pos=type=>boxes.find(b=>b.type===type)?.offset;
  assert.equal(pos('ftyp'),0);
  assert.ok(pos('moov')<pos('mdat'),'Индекс в начале для загрузки по частям');
  const movie=bytes.subarray(pos('moov'),pos('mdat'));
  const t=movie.indexOf('mvhd')+4;
  assert.ok(t>3);
  assert.equal(movie[t],0);
  assert.equal(movie.readUInt32BE(t+16)/movie.readUInt32BE(t+12),16);
  assert.ok(movie.includes('avc1')&&movie.includes('vide')&&!movie.includes('soun'));
  const track=movie.indexOf('tkhd')+4;
  assert.equal(movie.readUInt32BE(track+76)>>>16,704);
  assert.equal(movie.readUInt32BE(track+80)>>>16,440);
  assert.ok(bytes.length<1800000);
}
for(const id of ['entry','office','workshop','locker']){
  test('Реконструкция '+id+' · две самостоятельные немые видеодорожки по 16 секунд',()=>{
    const [main,snow]=['','-w'].map(s=>fs.readFileSync(path.join(src,'art/replay-'+id+s+'.mp4')));
    inspect(main);inspect(snow);assert.ok(!main.equals(snow));
  });
  test('Реконструкция '+id+' · изоляция от оценок и хранилищ',()=>{
    const source=read('replay-'+id+'.js')+read('replay.js');
    assert.doesNotMatch(source,/\bfetch\s*\(|sendBeacon|XMLHttpRequest|new WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|academyEngine|coursePack/);
    assert.ok(source.includes("import('./replay-"+id+".js?"));
    assert.ok(source.includes('export function buildReplay('));
  });
}
test('Уроки не предзагружают видео, медиаресурсы остаются на своём домене',()=>{
  for(const name of ['academy.html','ot-program-b.html','ot-ppe.html']){
    const page=read('../../'+name);
    assert.match(page,/media-src 'self';/);
    assert.match(page,/connect-src 'none'/);
    assert.doesNotMatch(page,/\.mp4|<video/);
  }
  assert.doesNotMatch(read('guide.js'),/\.mp4/);
});
