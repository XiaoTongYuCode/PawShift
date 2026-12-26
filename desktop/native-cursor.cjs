const { spawn } = require('node:child_process')

// AppKit observes mouse events directly. Only preferences and explicit previews cross the pipe.
function createNativeCursor(executable, launch=spawn) {
  let child=null, profile=null, direction=-1, feedback=true, yarn=false
  let retry, failures=0, studioBox='off'
  function studio(box) {
    const next=box ? [box.x,box.y,box.width,box.height].join(' ') : 'off'
    if(studioBox!==next) {studioBox=next; send('studio '+next)}
  }
  function exclusions(){
    send('exclude '+Buffer.from(profile.apps,'utf8').toString('base64'))
  }
  function stop(){
    profile=null
    clearTimeout(retry)
    retry=undefined
    failures=0
    const old=child
    child=null
    if(old){old.stdin.end();old.kill()}
  }
  function send(line){
    if(child && child.stdin.writable)child.stdin.write(line+'\n')
  }
  function setProfile(){
    if(profile)send(['config',profile.cat,profile.calm,+feedback,profile.spaces,+(yarn && feedback),direction].join(' '))
  }
  function start(){
    if(!profile || child || retry)return
    const t=Date.now()
    const proc=child=launch(executable,['--overlay'],{stdio:['pipe','ignore','ignore']})
    function closed(){
      if(child!==proc)return
      child=null
      if(!profile)return
      if(Date.now()-t>8000)failures=0
      const delay=Math.min(4000,250*2**Math.min(4,failures++))
      retry=setTimeout(()=>{retry=undefined;start()},delay)
      retry.unref()
    }
    proc.once('exit',closed)
    proc.once('error',closed)
    proc.stdin.on('error',()=>{if(child===proc){closed();proc.kill()}})
    if(profile.apps!=='[]')exclusions()
    if(studioBox!=='off')send('studio '+studioBox)
    if(profile.size!==100)send('size '+profile.size)
    setProfile()
    if(profile.bowls!=='0 0')send('bowls '+profile.bowls)
    if(!profile.avoid)send('avoid 0')
  }
  function update(config,blocked){
    if(blocked || !config.cursorEffect || config.privacy || config.paused){stop();return}
    const cat=require('../ui/cursor-skins.js').renderKey(config.cursorCoat,config.cursorSkins,config.cursorToys),calm=+!!config.reducedMotion,spaces=+!!config.spaces
    const effectsChanged = yarn !== !!config.cursorYarn || feedback !== (config.cursorFeedback !== false)
    yarn=!!config.cursorYarn
    feedback=config.cursorFeedback!==false
    const changed=effectsChanged || !profile || profile.cat!==cat || profile.calm!==calm || profile.spaces!==spaces
    const avoid=config.cursorAvoid!==false, switchAvoid=profile?.avoid!==avoid
    const size=config.cursorSize??100, apps=JSON.stringify(config.cursorApps||[])
    const sizeChanged=profile?.size!==size, appsChanged=profile?.apps!==apps
    const bowls=config.cursorMeals===false ? '0 0' : [config.cursorWater||0,config.cursorFood||0].join(' ')
    const servingChanged=profile?.bowls!==bowls
    profile={cat,calm,spaces,avoid,size,apps,bowls}
    if(!child)start()
    else {
      if(servingChanged)send('bowls '+bowls)
      if(appsChanged)exclusions()
      if(sizeChanged)send('size '+size)
      if(changed)setProfile()
      if(switchAvoid)send('avoid '+Number(avoid))
    }
  }
  function controls(tr,refresh,setPref){
    const actions=[
      ['移动','Move'],['左键','Left click'],['右键','Right click'],['中键','Middle click'],
      ['推球','Push ball'],['加载','Load'],['滚动','Scroll'],['音量 · 叫声','Volume · Voice'],
      ['轻摇','Shake gently'],['快摇','Shake hard'],['休息','Rest']
    ]
    return [
      {label:tr('按键、滚轮和音量反馈','Mouse buttons, scrolling & volume'),type:'checkbox',checked:feedback,
       click(){if(setPref)return setPref('cursorFeedback',!feedback);feedback=!feedback;setProfile();refresh()}},
      {label:tr('桌面玩具','Desktop toy'),type:'checkbox',checked:yarn && feedback,enabled:feedback,
       click(){if(setPref)return setPref('cursorYarn',!yarn);yarn=!yarn;setProfile();refresh()}},
      {label:tr('互动演示','Try an interaction'),submenu:actions.map(([zh,en],i)=>({
         label:tr(zh,en),enabled:i!==4 || feedback,
         click(){if(i===4 && !yarn){if(setPref)setPref('cursorYarn',true);else{yarn=true;setProfile();refresh()}}send('play '+i)}
      }))}
    ]
  }
  return {update,stop,studio,input(){},controls,preview:index=>send('demo '+index),setDirection:d=>{direction=d;setProfile()}}
}
module.exports={createNativeCursor}
