const fs=require('node:fs'),{spawnSync,spawn}=require('node:child_process'),assert=require('node:assert/strict')
process.chdir(__dirname)
function run(file){
 console.log('Running',file)
 const r=spawnSync(process.execPath,[file],{stdio:'inherit',env:{...process.env,RENDER_EXTERNAL_URL:''}})
 assert.equal(r.status,0,file)
}
async function main(){
 run('build.cjs')
 for(const file of ['check.cjs',...fs.readdirSync('.').filter(f=>f.endsWith('.test.cjs')&&f!=='browser.test.cjs'),'integration.cjs'])run(file)
 const tmp=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'otto-smoke-'))
 const child=spawn(process.execPath,['server.cjs'],{env:{...process.env,RENDER_EXTERNAL_URL:'',PORT:8082,DB_PATH:tmp+'/test',REQUIRE_DISK:'0'},stdio:['ignore','pipe','inherit']})
 try{
  await new Promise((ok,fail)=>{child.stdout.once('data',ok);child.once('exit',()=>fail(Error('Server did not start')))})
  run('test.cjs')
 }finally{child.kill();if(child.exitCode===null&&child.signalCode===null)await require('node:events').once(child,'exit');fs.rmSync(tmp,{recursive:true,force:true})}
 console.log('All non-browser checks passed. Run balance.cjs and browser.test.cjs separately.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
