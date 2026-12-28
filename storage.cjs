const {DatabaseSync,backup}=require('node:sqlite')
const fs=require('node:fs'),path=require('node:path')
function open(){
 const file=process.env.DB_PATH||'arena.sqlite'
 if(process.env.REQUIRE_DISK==='1'){
  const dir=fs.realpathSync(path.dirname(file))
  const marker=path.join(dir,'.otto-volume')
  if(!path.isAbsolute(file)||/^\/(tmp|var\/tmp|dev\/shm)(\/|$)/.test(dir)||
     !fs.existsSync(marker)||!fs.lstatSync(marker).isFile()||
     fs.lstatSync(file,{throwIfNoEntry:false})?.isSymbolicLink())
   throw Error('Configure DB_PATH and mark the mounted database directory before starting')
  fs.accessSync(dir,fs.constants.W_OK)
 }
 return new DatabaseSync(file)
}
async function copy(src,dest){
 if(!src||!dest)throw Error('Usage: node storage.cjs SOURCE NEW_DESTINATION')
 const db=new DatabaseSync(src,{readOnly:true})
 let created=false
 try{
  db.prepare('SELECT rating FROM profiles LIMIT 1').get()
  fs.closeSync(fs.openSync(dest,'wx',0o600));created=true
  await backup(db,dest)
  const result=new DatabaseSync(dest,{readOnly:true})
  try{
   if(result.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid backup')
  }finally{result.close()}
 }catch(e){if(created)fs.unlinkSync(dest);throw e}
 finally{db.close()}
}
if(require.main===module)copy(...process.argv.slice(2)).then(()=>console.log('Verified SQLite copy')).catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={open,copy}
