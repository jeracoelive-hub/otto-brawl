const crypto=require('node:crypto')
const derive=require('node:util').promisify(crypto.scrypt)
const random=()=>crypto.randomBytes(24).toString('hex')
const digest=s=>crypto.createHash('sha256').update(s).digest('hex')
module.exports=function(db,send,get){
 db.exec(`CREATE TABLE IF NOT EXISTS members(name TEXT PRIMARY KEY COLLATE NOCASE,token TEXT UNIQUE,salt TEXT,verifier BLOB);
 CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY, token TEXT, expires INTEGER);
 CREATE TABLE IF NOT EXISTS results(token TEXT,rival TEXT,won INTEGER,delta INTEGER,played INTEGER);
 CREATE INDEX IF NOT EXISTS by_player ON results(token,played);`)
 const member=db.prepare('SELECT * FROM members WHERE name=?')
 const lookup=db.prepare('SELECT name FROM members WHERE token=?')
 const resume=db.prepare('SELECT token FROM sessions WHERE key=? AND expires>?')
 const revoke=db.prepare('DELETE FROM sessions WHERE key=?')
 const board=db.prepare('SELECT name,rating,games FROM members JOIN profiles USING(token) WHERE games>0 ORDER BY rating DESC,games DESC,name LIMIT 10')
 const recent=db.prepare('SELECT rival,won,delta FROM results WHERE token=? ORDER BY played DESC LIMIT 5')
 const wins=db.prepare('SELECT count(*) AS wins FROM results WHERE token=? AND won=1')
 function profile(p,session){
   send(p,'hello',{...get.get(p.token),name:p.name,session,token:p.name?undefined:p.token,secure:p.secure})
 }
 function guest(p,token){
   p.name=null;p.session=null
   p.token=typeof token==='string'&&token.length===48&&get.get(token)&&!lookup.get(token)?token:random()
   db.prepare('INSERT OR IGNORE INTO profiles(token) VALUES(?)').run(p.token)
   profile(p,null)
 }
 let active=0
 const limits=new Map()
 setInterval(()=>{limits.clear();db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())},60000).unref()
 return async function account(p,m){
   const fail=reason=>send(p,'notice',{reason})
   if(m.type==='hello'){
     const key=p.secure&&typeof m.session==='string'&&digest(m.session)
     const token=key&&resume.get(key,Date.now())?.token
     if(!token)return guest(p,m.token)
     p.session=key;p.token=token;p.name=lookup.get(token).name
     return profile(p,m.session)
   }
   if(m.type==='stats')return send(p,'stats',{board:board.all(),recent:recent.all(p.token),...wins.get(p.token)})
   if(m.type==='logout'){
     if(p.session)revoke.run(p.session)
     return guest(p,m.token)
   }
   if(!p.secure)return fail('Use HTTPS or localhost to sign in.')
   if(p.name)return fail('Sign out first.')
   const {name,password}=m
   if(typeof name!=='string'||!/^[a-zA-Z0-9_]{3,14}$/.test(name)||typeof password!=='string'||password.length<10||password.length>128)return fail('Use 3–14 letters, digits or underscores and a 10–128 character password.')
   if(active>=4||(limits.get(p.ip)||0)>=18)return fail('Too many attempts. Try again in a minute.')
   limits.set(p.ip,(limits.get(p.ip)||0)+1)
   active++
   try{
     const row=member.get(name),salt=row?.salt||random()
     const key=await derive(password,salt,64,{N:32768,maxmem:67108864})
     if(p.readyState!==1)return
     if(m.type==='register'){
       if(member.get(name))return fail('That name is taken.')
       const id=random()
       db.prepare('INSERT INTO profiles(token) VALUES(?)').run(id)
       db.prepare('INSERT INTO members VALUES(?,?,?,?)').run(name,id,salt,key)
       p.token=id;p.name=name
     }else{
       if(!row||!crypto.timingSafeEqual(key,row.verifier))return fail('Incorrect username or password.')
       p.token=row.token;p.name=row.name
     }
     const session=random()
     p.session=digest(session)
     db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(p.session,p.token,Date.now()+604800000)
     profile(p,session)
   }finally{active--}
 }
}
