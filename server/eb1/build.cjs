'use strict';
// node server/eb1/build.cjs <закрытая папка вне репозитория>
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const files=['work','rescue','lessons','shift','exam'].map(n=>fs.readFileSync(path.join(root,'assets/eb/intro-'+n+'.js'),'utf8'));
const bank=vm.runInNewContext(files.join('\n')+'\n;introExam.bank.map(({ask,topic,why,options},id)=>({id,topic,title:introLessons[topic].title,ask,options,why}));',{});
if(bank.length!==96||bank.some(q=>!q.why||!q.ask||q.options.length!==3))throw Error('Проверьте банк');
module.exports=bank;
if(require.main===module){
  const dir=fs.realpathSync(process.argv[2]);
  const relative=path.relative(fs.realpathSync(root),dir);
  if(!path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep)){
    throw Error('Личные настройки храните вне каталога публикации');
  }
  const info=JSON.parse(fs.readFileSync(path.join(dir,'operator.json'),'utf8'));
  const storage=path.join(dir,'private.json');
  if(!info.operator||!info.contact||![30,90].includes(info.inviteDays)||!/^[a-z0-9-]+$/.test(info.bucket))throw Error('Проверьте реквизиты');
  const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
  if(!fs.existsSync(storage)){
    const tokens=Array.from({length:101},()=>crypto.randomBytes(16).toString('hex'));
    fs.writeFileSync(storage,JSON.stringify({sign:crypto.randomBytes(32).toString('hex'),tokens,batch:crypto.randomBytes(3).toString('hex'),expires:Date.now()+info.inviteDays*86400000}),{flag:'wx',mode:0o600});
  }
  const {tokens,sign,batch,expires}=JSON.parse(fs.readFileSync(storage,'utf8'));
  const code=(i)=>'I-'+batch+'-'+String(i+1).padStart(3,'0');
  fs.writeFileSync(path.join(dir,'Приглашения.csv'),'\ufeffНомер;Код доступа;Действует до (UTC);Страница\r\n'+tokens.slice(1).map((token,i)=>[code(i+1),token.match(/.{4}/g).join('-'),new Date(expires).toISOString(),'https://demoonstars.github.io/ot-training-portal/el-group-1-record.html'].join(';')).join('\r\n'),{mode:0o600});
  const payload=path.join(dir,'bundle');
  fs.mkdirSync(payload,{recursive:true});
  fs.writeFileSync(path.join(payload,'settings.json'),JSON.stringify({...info,expires,sign,batch,codes:tokens.map(sha)}));
  fs.writeFileSync(path.join(payload,'items.json'),JSON.stringify(bank));
  fs.copyFileSync(path.join(__dirname,'service.cjs'),path.join(payload,'service.cjs'));
  fs.writeFileSync(path.join(payload,'index.js'),"exports.handler=require('./service.cjs').service(require('./settings.json'),require('./items.json'));\n");
  console.log('Готово 100 приглашений, один внутренний тестовый код. Действуют до',new Date(expires).toISOString());
}
