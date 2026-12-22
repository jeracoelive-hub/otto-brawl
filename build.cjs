const fs = require('node:fs')
const data = Buffer.concat(fs.readdirSync('client').filter(n=>/^arena-\d+$/.test(n)).sort().map(n=>fs.readFileSync('client/'+n)))
if(require('node:crypto').createHash('sha256').update(data).digest('hex')!=='5d2d61285c7b5244411ece928f388c165b85aeb159db6d790810bfda40240bef') throw Error('Game client is incomplete')
fs.writeFileSync('OTTO_BRAWL_ARENA.html',data.toString().replace('This beta has no password reset.', 'Free beta • Accounts and ratings may reset on restart. No password recovery.'))
