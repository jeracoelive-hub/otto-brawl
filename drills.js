// Timings in 60 Hz ticks. The rival starts on the right.
;(function(G){
 const patterns={
 joey:{label:'Step out of Cyber Grapple, then jab',gap:22,script:t=>({skillP:t===14})},
 nick:{label:'Guard Crimson Dash, then jab',gap:48,script:t=>({driveP:t===14})},
 landon:{label:'Jump over Feedback Wave and strike',gap:67,script:t=>({specialP:t===14})},
 logan:{label:'Avoid the mine and punish Barrier after the glow fades',gap:76,script:t=>({skillP:t===1,liftP:t===39})}
 }
 function setup(m){
  m.phase='fight'
  const gap=patterns[m.ids[1]].gap
  m.fighters.forEach((f,i)=>{f.spawn=0;f.x=186+(i?gap:0);f.y=270;f.ground=true})
 }
 G.Routes={patterns,setup}
})(typeof window==='undefined'?globalThis:window)
