// Claim, rewards, history and rating are one unit. No socket effects until commit.
module.exports=function settle(db,id,write){
 try{
  db.exec('BEGIN IMMEDIATE')
  if(!db.prepare('INSERT OR IGNORE INTO settled VALUES(?,?)').run(id,Date.now()).changes){
   db.exec('ROLLBACK');return false
  }
  write()
  db.exec('COMMIT')
  return true
 }catch(error){
  if(db.isTransaction)db.exec('ROLLBACK')
  throw error
 }
}
