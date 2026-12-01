// Original artwork. All poses are drawn in local coordinates so fur patterns,
// gaze, scarf and paw placement stay attached through each movement.
(() => {
const cats = {
  cinder:{en:'Cinder',zh:'墨团',breed:['Tuxedo','燕尾服黑猫'],fur:'#424555',shadow:'#292c39',light:'#626677',bib:'#f2e6d4',ear:'#cf9e9c',eye:'#abc77e',scarf:'#ed945b',nose:'#c68482'},
  miso:{en:'Miso',zh:'米酥',breed:['Siamese','暹罗猫'],fur:'#ead8b8',shadow:'#826b65',light:'#f6e8ce',bib:'#f7edda',ear:'#c58f87',eye:'#8dd0d7',scarf:'#669e91',nose:'#8c625e'},
  maple:{en:'Maple',zh:'糖枫',breed:['Tabby','橘白虎斑'],fur:'#e2a36e',shadow:'#ac6748',light:'#f3c399',bib:'#fbefda',ear:'#db9e8d',eye:'#a8bf8c',scarf:'#699d9a',nose:'#b57571'},
  atlas:{en:'Atlas',zh:'云杉',breed:['Maine Coon','缅因猫'],fur:'#9d9a96',shadow:'#676970',light:'#c6c2b7',bib:'#e8dfcf',ear:'#c99c99',eye:'#dab978',scarf:'#c77365',nose:'#a87977'}
}
const ink='#383b41'
function path(c,d,fill,stroke=ink,width=2.4) {
  const p=new Path2D(d); if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(p)}
}
function ellipse(c,x,y,rx,ry,fill,stroke=null,width=2) {
  c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,2*Math.PI);c.fillStyle=fill;c.fill()
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function round(c,x,y,w,h,r,fill,stroke=null,sw=1.5) {
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
  if(stroke){c.lineWidth=sw;c.strokeStyle=stroke;c.stroke()}
}
function head(c,id,lookX=0,lookY=0,blink=1,tilt=0) {
  const p=cats[id];c.save();c.rotate(tilt)
  const outline='M-63 -22 Q-69 -51 -62 -69 Q-59 -76 -51 -70 L-29 -56 Q-7 -66 22 -59 L50 -76 Q57 -80 60 -69 Q64 -53 58 -29 Q72 -9 65 11 L72 19 L62 22 L67 28 Q50 52 10 56 Q-31 60 -57 41 L-69 31 L-62 27 L-72 22 L-65 15 Q-75 -1 -63 -22Z'
  path(c,outline,p.fur)
  c.save();c.clip(new Path2D(outline))
  path(c,'M-74 20 Q-56 29 -42 30 Q-25 49 0 47 Q34 50 55 30 L77 9 L82 66 L-80 69Z',p.light,null)
  if(id==='miso')path(c,'M-58 -35 Q-34 -49 -12 -27 Q0 -18 15 -29 Q38 -48 55 -32 Q70 -11 42 15 Q23 32 7 38 Q-13 34 -33 20 Q-61 10 -58 -35Z',p.shadow,null)
  if(id==='cinder')path(c,'M-2 -41 Q0 -20 9 -8 Q25 5 18 23 Q7 31 -9 25 Q-25 10 -13 -6Z',p.bib,null)
  if(id==='maple'||id==='atlas'){
    for(const [x,y,ang] of [[-23,-53,-.27],[0,-57,0],[23,-55,.27]]){c.save();c.translate(x,y);c.rotate(ang);path(c,'M-6 -5 Q-9 10 1 27 Q8 13 6 -5Z',p.shadow,null);c.restore()}
    for(const sign of [-1,1]){c.save();c.scale(sign,1);path(c,'M66 -5 Q50 -4 43 5 Q56 7 67 2Z M66 9 Q56 9 48 17 Q61 17 67 13Z',p.shadow,null);c.restore()}
  }
  c.restore()
  for(const k of [-1,1]){
    c.save();c.scale(k,1)
    path(c,'M33 -54 L53 -70 Q57 -61 54 -39 Q45 -47 33 -54Z',id==='miso'?p.shadow:p.ear,null)
    path(c,'M41 -55 L52 -65 L51 -48Z',p.ear,null)
    if(id==='atlas')path(c,'M49 -72 L54 -88 L56 -77 L61 -84 L58 -67Z',p.shadow,null)
    c.restore()
  }
  for(const k of [-1,1]){
    c.save();c.translate(k*28,-3)
    if(blink<.2)path(c,'M-13 2 Q0 9 13 1',null,ink,3.3)
    else {c.scale(1,blink);ellipse(c,0,0,16,18,'#38383d');ellipse(c,0,1,13.4,15.3,p.eye)
      ellipse(c,lookX*3,lookY*2,6.4,12,'#30313a');ellipse(c,-4+lookX*2,-6+lookY,3.4,3.4,'#fff8e9');ellipse(c,4,7,1.6,1.6,'#f9f6d8')}
    c.restore()
  }
  ellipse(c,-9,21,14,9,p.bib);ellipse(c,10,21,14,9,p.bib)
  path(c,'M-6 15 Q0 12 7 15 Q6 20 1 22 Q-3 21 -6 15Z',p.nose,ink,1.4)
  path(c,'M1 22 Q0 29 -6 26 M1 22 Q4 29 10 25',null,ink,1.7)
  for(const k of [-1,1]){c.save();c.scale(k,1);path(c,'M35 19 Q54 13 75 13 M36 25 Q56 23 74 28',null,id==='cinder'?'#c1b6a8':'#7c726c',1.35);c.restore()}
  c.restore()
}
function seated(c,id,x,y,opts={}) {
  const p=cats[id],t=opts.t||0,breath=Math.sin(t*1.5)*1.4,look=opts.look||[0,0]
  c.save();c.translate(x,y);c.scale(opts.scale||1,opts.scale||1)
  c.save();c.translate(-43,-15);c.rotate(Math.sin(t*1.2)*.07)
  path(c,'M9 1 Q-22 11 -43 -10 Q-57 -23 -54 -46 Q-50 -66 -59 -69 Q-70 -72 -72 -57 Q-79 -26 -61 -2 Q-35 28 9 18Z',p.fur)
  path(c,'M-73 -53 Q-60 -48 -54 -52 Q-50 -62 -57 -69 Q-69 -77 -73 -53Z',p.shadow,null);c.restore()
  c.save();c.translate(0,breath)
  path(c,'M-44 -122 Q-59 -110 -61 -74 Q-82 -47 -70 -18 Q-62 -4 -41 -4 L48 -5 Q84 -5 72 -43 Q67 -59 58 -68 Q62 -103 43 -123Z',p.fur)
  path(c,id==='atlas'?'M-40 -123 Q0 -140 42 -120 L49 -93 L39 -95 L43 -76 L29 -84 L30 -59 L17 -67 L4 -47 L-9 -64 L-26 -53 L-22 -76 L-41 -69 L-34 -91 L-47 -87Z':'M-34 -117 Q0 -136 38 -118 Q47 -81 28 -57 Q19 -49 10 -44 Q-8 -49 -27 -62 Q-42 -83 -34 -117Z',p.bib,null)
  path(c,'M-45 -127 Q-8 -108 45 -124 L42 -114 Q4 -97 -39 -115Z',p.scarf)
  path(c,'M10 -113 L35 -113 L18 -88 L7 -95Z',p.scarf,ink,1.7)
  ellipse(c,-3,-109,5,5,'#d5ad65',ink,1.5)
  c.save();c.translate(look[0]*3,-158+look[1]*2-(opts.caps?4:0));head(c,id,look[0],look[1],opts.blink??1,look[0]*.042);c.restore()
  c.restore()
  for(const [i,k] of [-1,1].entries()) {
    const end=opts.paws?.[i]||[k*39,-5];const [ex,ey]=end
    const sx=k*36,sy=-77+breath
    path(c,`M${sx-13} ${sy} Q${sx-20} ${sy+26} ${ex-13} ${ey-5} Q${ex-14} ${ey+10} ${ex+2} ${ey+10} Q${ex+16} ${ey+10} ${ex+14} ${ey-3} Q${sx+18} ${sy+5} ${sx+12} ${sy-3}`,p.fur)
    ellipse(c,ex,ey,13.5,9,id==='miso'?p.shadow:p.bib)
    path(c,`M${ex-5} ${ey+3} l0 4 M${ex+2} ${ey+3} l0 5`,null,p.shadow,1.2)
  }
  c.restore()
}
function walking(c,id,x,y,dir,stride,arch) {
  const p=cats[id];c.save();c.translate(x,y);c.scale(dir,1)
  c.translate(0,Math.cos(stride*2)*2);const lift=arch*12
  c.save();c.translate(-43,-57);c.rotate(.12*Math.sin(stride/2))
  path(c,'M7 13 Q-20 9 -30 -14 Q-39 -40 -25 -63 Q-21 -72 -17 -70 Q-11 -67 -15 -56 Q-23 -34 -10 -17 Q0 -6 10 -9Z',p.fur);c.restore()
  for(const [i,l] of [-42,36,-31,25].entries()){
    const s=Math.sin(stride+(i===0||i===3?0:Math.PI))*(1-arch*.85)
    c.save();c.translate(l,-35);c.rotate(s*.25)
    path(c,'M-9 -8 Q-12 5 -7 22 L-8 32 Q-6 38 8 36 Q15 34 8 28 L7 1 L12 -6Z',i<2?p.shadow:p.fur);c.restore()
    if(i===1)path(c,`M-55 -47 Q-65 -80 -33 ${-93-lift} Q3 ${-115-lift} 37 -79 Q53 -62 46 -39 Q32 -16 0 -24 Q-28 -13 -55 -34Z`,p.fur)
  }
  c.translate(47,-84+arch*4)
  path(c,'M-30 -25 L-31 -55 Q-27 -60 -12 -38 L8 -43 L19 -54 L22 -32 Q42 -25 43 -9 L55 0 Q57 7 47 11 Q43 26 20 25 Q-2 28 -24 14 L-35 17 L-31 7 L-40 7 Q-40 -11 -30 -25Z',p.fur)
  path(c,'M-27 -48 L-17 -35 L-24 -29Z',p.ear,null)
  if(id==='miso')path(c,'M17 -28 Q36 -28 42 -9 L54 0 Q52 13 32 15 Q10 10 17 -28Z',p.shadow,null)
  if(id==='maple'||id==='atlas')path(c,'M-18 -34 l12 5 -6 7Z M-13 -24 l12 4 -8 7Z',p.shadow,null)
  ellipse(c,27,-10,8,10,p.eye,ink,1.8);ellipse(c,30,-10,3.5,7,ink);ellipse(c,27,-14,2,2,'#fff')
  ellipse(c,43,7,9,6,p.bib);path(c,'M49 -2 L56 0 L53 5 L49 4Z',p.nose,ink,1)
  path(c,'M35 10 L56 13 M34 14 L53 20',null,ink,1)
  path(c,'M-25 12 Q-3 25 18 22 L11 29 Q-5 35 -26 20Z',p.scarf)
  c.restore()
}
globalThis.PawArt={cats,ink,path,ellipse,round,head,seated,walking}
})()

