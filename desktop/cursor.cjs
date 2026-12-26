// An optional, non-activating and click-through view. The renderer receives
// relative motion and pointer buttons only. Display coordinates stay in main.
const path = require('node:path')
const SIZE = 184
function position(p,b) {
  const clamp=(n,l,h)=>Math.round(Math.max(l,Math.min(h,n)))
  const r=SIZE/2
  const x=p.x+38
  const y=p.y-48
  return {
    x:clamp(x-r,b.x,b.x+b.width-SIZE),
    y:clamp(y-r,b.y,b.y+b.height-SIZE)
  }
}
function createCursor({BrowserWindow,screen,guard}) {
  const binary=process.platform==='darwin' && process.resourcesPath && path.join(process.resourcesPath,'PawMotion')
  const native=binary && require('node:fs').existsSync(binary) && require('./native-cursor.cjs').createNativeCursor(binary)
  let win, timer, prev, profile, loaded=false, lastMotion=0
  const send=data=>{ if(loaded && win && !win.isDestroyed())win.webContents.send('cursor-frame',data) }
  function stop() {
    clearTimeout(timer)
    const old=win
    win=null; loaded=false; prev=null
    if(old && !old.isDestroyed())old.destroy()
  }
  function tick() {
    if(!loaded || !win || win.isDestroyed())return
    const p=screen.getCursorScreenPoint()
    const now=Date.now()
    if(!prev || p.x!==prev.x || p.y!==prev.y || prev.settling || now-lastMotion>800){
      const b=screen.getDisplayNearestPoint(p).workArea
      const next=position(p,b),tx=next.x,ty=next.y
      // Smooth within a screen. Cross-display changes use the new work area immediately.
      if(prev && !profile.reduced && b.x===prev.bx && b.y===prev.by){
        const w=1-Math.exp(-.024*Math.max(14,Math.min(32,now-prev.time)))
        const approach=(a,z)=>Math.abs(a-z)<2?z:Math.round(a+(z-a)*w)
        next.x=approach(prev.wx,tx);next.y=approach(prev.wy,ty)
      }
      if(!prev || prev.wx!==next.x || prev.wy!==next.y)
        win.setPosition(next.x,next.y,false)
      if(prev && (p.x!==prev.x || p.y!==prev.y)){
        send({dx:p.x-prev.x,dy:p.y-prev.y})
        lastMotion=now
      }
      prev={x:p.x,y:p.y,wx:next.x,wy:next.y,bx:b.x,by:b.y,time:now,settling:next.x!==tx||next.y!==ty}
    }
    timer=setTimeout(tick,now-lastMotion>700?58:16)
    timer.unref()
  }
  function setProfile(){
    if(!loaded)return
    send({skin:profile.skin,reduced:profile.reduced,direction:-1,sync:profile.sync})
    if(process.platform==='darwin')win.setVisibleOnAllWorkspaces(profile.spaces,
      {visibleOnFullScreen:profile.spaces,skipTransformProcessType:true})
  }
  function update(config,blocked) {
    if(blocked||!config.cursorEffect||config.privacy||config.paused) {stop();return}
    const skin=config.cursorCoat==='orange'?'maple':'cinder'
    const next={skin,spaces:config.spaces,reduced:config.reducedMotion,sync:!!config.sync}
    const changed=!profile||Object.keys(next).some(k=>profile[k]!==next[k])
    profile=next
    if(win&&!win.isDestroyed()) {if(changed)setProfile();return}
    const w=win=new BrowserWindow({
      width:SIZE,height:SIZE,show:false,frame:false,transparent:true,hasShadow:false,
      alwaysOnTop:true,skipTaskbar:true,resizable:false,focusable:false,
      ...(process.platform==='darwin'?{type:'panel'}:{}),
      webPreferences:{preload:path.join(__dirname,'cursor-preload.cjs'),sandbox:true,
        contextIsolation:true,nodeIntegration:false,spellcheck:false}
    })
    guard(w)
    w.setIgnoreMouseEvents(true)
    w.once('closed',()=>{if(win===w){win=null;loaded=false;clearTimeout(timer);prev=null}})
    w.webContents.once('did-finish-load',()=>{
      if(w!==win||w.isDestroyed())return
      loaded=true;setProfile();tick();w.showInactive()
    })
    w.loadFile(path.join(__dirname,'../ui/cursor/index.html')).catch(()=>{
      if(w===win)stop()
    })
  }
  function input(e){
    if(e.type==='button'&&[1,2,3,6,7].includes(e.button))send({button:e.button})
    if(e.type==='buttonUp'&&e.button===1)send({release:true})
  }
  if(native)return native
  return {update,input,stop,studio(){}}
}
module.exports={createCursor,position}
