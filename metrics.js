// Local diagnostics only, enabled with ?metrics=1. No tracking or uploads.
;(function(G){
 if(new URLSearchParams(location.search).get('metrics')!=='1')return
 const badge=document.createElement('output')
 badge.style.cssText='position:fixed;bottom:0;left:0;z-index:99999;background:#080812ed;color:#affcff;font:14px monospace;padding:5px;pointer-events:none'
 ;(document.body||document.documentElement).append(badge)
 let lobby='',start,play='',last,frames=[],lastDraw=0,action,latency=''
 function show(){
  const q=frames.slice().sort((a,b)=>a-b)
  const value=p=>q[Math.ceil(q.length*p)-1]?.toFixed(1)
  badge.textContent=lobby+play+(q.length?' • '+q.length+' frames • p95 '+value(.95)+' / p99 '+value(.99)+' ms • >50ms '+q.filter(x=>x>50).length:'')+latency
 }
 addEventListener('keydown',e=>{if(!e.repeat&&!e.target.closest?.('input'))action=performance.now()})
 document.addEventListener('visibilitychange',()=>{last=null;action=null})
 G.Bench={
  lobby(){
   if(lobby)return
   const bytes=['navigation','resource'].flatMap(k=>performance.getEntriesByType(k)).reduce((s,r)=>s+r.transferSize,0)
   lobby='Lobby '+Math.round(performance.now())+'ms • '+bytes+' B'
   show()
  },
  start(){start=performance.now();last=null;frames=[];action=null;latency='';play=''},
  tick(){if(action!=null){latency=' • key→step '+(performance.now()-action).toFixed(1)+'ms';action=null}},
  draw(){
   if(document.hidden)return
   const t=performance.now()
   if(!play)play=' • start→fight '+Math.round(t-start)+'ms'
   if(last!=null){frames.push(t-last);if(frames.length>1800)frames.shift()}
   last=t
   if(t-lastDraw>500){lastDraw=t;show()}
  }
 }
})(window)
