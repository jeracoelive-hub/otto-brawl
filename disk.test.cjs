const assert=require('node:assert/strict'),fs=require('node:fs'),storage=require('./storage.cjs')
const dir=fs.mkdtempSync(__dirname+'/otto-disk-')
try{
 process.env.REQUIRE_DISK='1'
 for(const path of ['relative.db','/tmp/arena.sqlite',dir+'/test']){
  process.env.DB_PATH=path
  assert.throws(()=>storage.open())
 }
 fs.writeFileSync(dir+'/.otto-volume','')
 const db=storage.open(),settle=require('./settlement.cjs')
 db.exec('CREATE TABLE settled(id TEXT PRIMARY KEY, ended INTEGER);CREATE TABLE rewards(x INTEGER)')
 const grant=()=>db.exec('INSERT INTO rewards VALUES(35)')
 assert.throws(()=>settle(db,'test',()=>{grant();throw Error('interrupted')}))
 assert.equal(db.isTransaction,false)
 assert(settle(db,'test',grant))
 for(let n=0;n<50;n++)assert.equal(settle(db,'test',grant),false)
 db.close()
 const replacement=storage.open()
 assert.equal(replacement.prepare('SELECT sum(x) x FROM rewards').get().x,35)
 replacement.close()
 console.log('Disk guards, failed settlement rollback, exactly-once retry and 50 duplicates passed')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
