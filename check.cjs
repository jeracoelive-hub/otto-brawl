const assert=require('node:assert/strict')
const fs=require('node:fs')
global.CLIPS=require('./clips.json')
const html=fs.readFileSync('OTTO_BRAWL_ARENA.html','utf8')
for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(match[1])
for(const n of [4,5,6]){
 require('./'+n+'.js')
 assert(html.includes(fs.readFileSync(n+'.js','utf8').trim()))
}
for(const id of Object.keys(CFG.fighters)){
 const m=Match.create([id,id]),f=m.fighters[0]
 m.phase='fight';m.hitstop=2
 const step=input=>Match.step(m,[input,{}],[])
 step({dashP:true});step({});step({})
 assert.equal(f.state,'dash')
 for(let i=0;i<4;i++)step({upP:i===1,up:true})
 assert.equal(f.state,'air');assert(f.vy<0)
 const x=Match.create([id,id]);x.phase='fight';x.hitstop=1
 Match.step(x,[{lightP:true},{}],[]);Match.step(x,[{},{}],[])
 assert.equal(x.fighters[0].state,'attack')
}
console.log('Client scripts, simulation parity, dash jump and attack buffer passed')
