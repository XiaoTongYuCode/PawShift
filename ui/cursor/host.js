;(() => {
  const cat=new PawMotion.Kitten(0,0), c=document.querySelector('canvas').getContext('2d')
  let skin='cinder',last=0,direction=-1,held=false,travel=0
  const seconds=()=>performance.now()/1000
  cat.born=false;cat.lastInput=cat.now=seconds()
  cursorHost.listen(sample=>{
    const now=seconds()
    if(sample.skin){skin=sample.skin;cat.reduced=sample.reduced;direction=sample.direction;if(sample.sync===false)held=cat.drag=false}
    else if(sample.clip)cat.play(sample.clip,now)
    else if(sample.release){held=cat.drag=false;cat.lastInput=now}
    else if(sample.button){
      if(sample.button===1){held=true;travel=0}
      cat.input({type:'button',button:sample.button},now)
    }else if(Number.isFinite(sample.dx)&&Number.isFinite(sample.dy)){
      if(held){
        travel+=Math.hypot(sample.dx,sample.dy)
        if(travel>=12){
          cat.drag=true;cat.forced=null
          cat.dragAngle=Math.atan2(sample.dx,sample.dy)
        }
      }
      cat.move(cat.tx+sample.dx,cat.ty+sample.dy,now)
    }
    last=-1
  })
  function draw(now){
    requestAnimationFrame(draw)
    const idle=['sit','idle','sleep'].includes(cat.id)
    if(last>=0&&now-last<(idle&&cat.transition===1?55:14))return
    last=now
    cat.step(seconds())
    const side=Math.round(innerWidth*devicePixelRatio)
    if(c.canvas.width!==side)c.canvas.width=c.canvas.height=side
    c.clearRect(0,0,side,side)
    const angle=direction<0?cat.angle:direction*Math.PI/4
    const from=direction<0||!cat.from?cat.from:{...cat.from,angle}
    PawCursorArt.paint(c,{x:side/2,y:side*.55,id:cat.id,progress:cat.progress,angle,roll:cat.roll,
      from,transition:cat.transition,grip:cat.grip},skin,side/196)
    c.canvas.dataset.action=cat.id
    c.canvas.dataset.direction=String(direction)
  }
  requestAnimationFrame(draw)
})()
