const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const c=vm.createContext({});vm.runInContext(src.slice(src.indexOf('function occurrence('),src.indexOf('function agendaTick(')),c);
const t=(y,m,d)=>new Date(y,m-1,d,12).getTime();
assert.equal(c.occurrence({when:t(2026,1,31),repeat:'monthly'},t(2026,2,1)),t(2026,2,28));
assert.equal(c.occurrence({when:t(2026,1,31),repeat:'monthly'},t(2026,3,1)),t(2026,3,31));
assert.equal(c.occurrence({when:t(2026,1,1),repeat:'weekly'},t(2026,1,2)),t(2026,1,8));
assert.equal(c.occurrence({when:t(2026,1,1),repeat:'daily'},t(2026,1,2)),t(2026,1,2));
console.log('4 verificações de recorrência passaram.');
