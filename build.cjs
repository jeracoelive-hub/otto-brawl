// Legacy numbered archive is read-only. Reuse shell, Phaser, music and textures.
const fs=require('node:fs'),crypto=require('node:crypto'),z=require('node:zlib')
const data=Buffer.concat(fs.readdirSync('client').filter(n=>/^arena-\d+$/.test(n)).sort().map(n=>fs.readFileSync('client/'+n)))
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
if(hash(data)!=='5d2d61285c7b5244411ece928f388c165b85aeb159db6d790810bfda40240bef')throw Error('Incomplete base archive')
const html=data.toString(), scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
if(scripts.length!==14)throw Error('Unexpected archive')
const read=f=>fs.readFileSync(f,'utf8')
const source=name=>read(name+'.js').replace(/\/\*@([a-z]+)\*\//g,(_,n)=>read(n+'.js'))
const assets=JSON.parse(scripts[2].split('window.ASSETS=')[1].split(';window.')[0])
assets.wallArt=scripts[13].match(/'wallArt','([^']+)'/)[1]
const costumes={festival:'festival',piazza:'piazza',joeyRage:'joeyRage',joeyShift:'joeyShift',powers:'powers',cutins:'cutins',modes:'modes',night:'roster',nick:'nick',wallArt:'nick-wall'}
for(const id of ['joey','logan','landon']){
 costumes[id]=id
 costumes[id+'Wall']=id+'-wall'
}
for(const [id,file] of Object.entries(costumes)){
 assets[id]='data:image/webp;base64,'+fs.readFileSync(file+'.webp').toString('base64')
}
assets.menuArt='data:image/png;base64,'+fs.readFileSync('midnight-menu.png').toString('base64')
assets.menuLogo='data:image/png;base64,'+fs.readFileSync('midnight-logo.png').toString('base64')
const stock=JSON.parse(scripts[8].match(/bank=(.*),clips=/)[1])
const bank=JSON.stringify(stock)
const score=scripts[8].match(/const library=(.*)/)[1]
fs.mkdirSync('web',{recursive:true})
function resource(bytes,ext){
 const name=hash(bytes).slice(0,24)+'.'+ext
 fs.writeFileSync('web/'+name,bytes)
 return '/assets/'+name
}
function build(web){
 const images={}
 for(const [id,uri] of Object.entries(assets)){
  images[id]=web?resource(Buffer.from(uri.split(',')[1],'base64'),uri.split(';')[0].split('/')[1]):uri
 }
 const out=scripts.slice()
 out[2]='window.ASSETS='+JSON.stringify(images)+';window.CLIPS='+read('clips.json')+';window.ANCHORS='+scripts[2].split(';window.ANCHORS=')[1]
 for(let i=3;i<=5;i++)out[i]=source(i+1)
 out[5]+='\n;'+source('timeline')+';'+source('prediction')
 out[6]=source('ai');out[12]=source('spectacle')+';'+source('powers')+';'+source('effects')
 out[7]=source('input')
 const media=(name,ext,mime)=>{
  const bytes=fs.readFileSync(name+'.'+ext)
  return web?resource(bytes,ext):'data:'+mime+';base64,'+bytes.toString('base64')
 }
 const sound=name=>media(name,'ogg','audio/ogg')
 const loading=media('loading','mp4','video/mp4')
 out[8]='window.RAGE_WAV='+JSON.stringify('data:audio/wav;base64,'+fs.readFileSync('joey_transformation_audio_mix.wav').toString('base64'))+';window.CALLS='+JSON.stringify(sound('calls'))+';window.ANGEL='+JSON.stringify(media('lobby','wav','audio/wav'))+';window.DISTRICT='+JSON.stringify(sound('fight'))+';window.SOUND_BANK='+(web?'null':bank)+';window.AUDIO_URL='+JSON.stringify(web?resource(bank,'json'):null)+';window.SCORE='+score+';'+source('audio')
 out[10]=source('metrics')+';'+source('drills')+';'+source('lab')+';'+source('menus')
 out[11]=source('stage')
 out[13]=source('rage')+';'+source('fight')
 let i=0
 const shell=web?html.replace('<title>OTTO BRAWL • Arena</title>',`<title>Play Otto Brawl Online – 1v1 Arena</title>
<link rel="canonical" href="https://otto-brawl-midnight.onrender.com/">
<meta name="description" content="Play Otto Brawl in your browser. Pick Joey, Nick, Landon or Logan for casual, ranked or private 1v1 matches.">
<meta property="og:image" content="https://otto-brawl-midnight.onrender.com${images.festival}">
<link rel="icon" href="${images.logo}">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Otto Brawl","url":"https://otto-brawl-midnight.onrender.com/"}</script>`).replace('<body>','<body><noscript>Enable JavaScript to play Otto Brawl. <a href="/home">Meet the fighters and learn how to play Otto Brawl</a>.</noscript>'):html
 const intro='<video class="loading-art" src="'+loading+'" autoplay muted loop playsinline aria-hidden="true"></video>'
 const result=shell.replace('width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover').replace(/(<div id="loadbox">)<img[^>]+>/,(_,box)=>box+intro).replace(/<script>[\s\S]*?<\/script>/g,()=>'<script>'+out[i++]+'</script>').replace('</style><div id="game">',()=>read('polish.css')+read('mobile.css')+'</style><div id="game">')
 if(web){
  fs.writeFileSync('web/index.html',result)
  fs.writeFileSync('web/index.html.gz',z.gzipSync(result))
 }else fs.writeFileSync('OTTO_BRAWL_ARENA.html',result)
}
build(false);build(true)
fs.copyFileSync('sideways.html','web/sideways.html')

// Reuse the game's hashed assets without loading the arena or opening a socket.
const siteArt={logo:resource(Buffer.from(assets.logo.split(',')[1],'base64'),'png')}
for(const file of ['festival','roster','piazza','angel','district']){
 const ext=['angel','district'].includes(file)?'ogg':'webp'
 siteArt[file]=resource(fs.readFileSync(file+'.'+ext),ext)
}
fs.writeFileSync('web/home.html',read('home.html').replace(/@@(\w+)@@/g,(_,id)=>{
 if(!siteArt[id])throw Error('Missing site asset '+id)
 return siteArt[id]
}))
