// A disposable packaged app and a stubbed file picker. No system pointer injection.
const {_electron}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const base=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'paw-play-'))
const filename=path.join(base,'preferences.json')
const executablePath=process.env.CURSOR_EXE || path.resolve('dist/PawShift-darwin-arm64/PawShift.app/Contents/MacOS/PawShift')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const errors=[]
let app,panel
async function start(){
  app=await _electron.launch({executablePath,env:{...process.env,PAWSHIFT_TEST_PROFILE:base},timeout:18000})
  app.on('window',w=>w.on('pageerror',e=>errors.push(e.message)))
  const page=async suffix=>{
    for(let n=0;n<85;n++){
      const w=app.windows().find(p=>p.url().endsWith(suffix))
      if(w){await w.waitForLoadState('load');return w}
      await wait(100)
    }
    throw Error('missing '+suffix)
  }
  const pet=await page('pet.html')
  await pet.evaluate(()=>desk.act('settings'))
  panel=await page('settings.html')
  panel.setDefaultTimeout(4500)
  await panel.locator('#playground').waitFor()
  await wait(400)
}
const prefs=()=>panel.evaluate(async()=>(await desk.state()).prefs)
const info=()=>app.evaluate(({BrowserWindow})=>{
  const win=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('settings.html'))
  const load=process.getBuiltinModule('node:module').createRequire(process.resourcesPath+'/test.cjs')
  return load(process.resourcesPath+'/PawStudio.node').play(win.getNativeWindowHandle(),'info')
})
async function capture(name) {
  if(!process.env.STUDIO_SHOT)return
  await panel.screenshot({path:path.join(process.env.STUDIO_SHOT,name+'-page.png')})
  const id=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('settings.html')).getMediaSourceId())
  require('node:child_process').spawnSync('/usr/sbin/screencapture',['-x','-o','-l',id.split(':')[1],path.join(process.env.STUDIO_SHOT,name+'.png')])
}
const field=k=>panel.locator('[data-focus="'+k+'"]')
;(async()=>{
  fs.writeFileSync(filename,JSON.stringify({prefs:{cursorEffect:false,typingCat:false,sync:false,language:'zh',cursorCoat:'orange',cat:'cinder'}}))
  try {
    await start()
    const rail=panel.locator('.gesture-strip')
    const b=await panel.locator('#playground').boundingBox()
    assert.match(await rail.locator('[data-play="gentle"]').getAttribute('title'), /两下/)
    assert.match(await rail.locator('[data-play="hard"]').getAttribute('title'), /2 秒.*1080°/)
    const cx=b.x+b.width/2,cy=b.y+b.height/2
    // Cross the play area repeatedly before starting the small, timed strokes.
    // The first entry can incur window-activation latency.
    await panel.mouse.move(cx,cy)
    for(const dx of [90,-90,90,-90,90]){
      await panel.mouse.move(cx+dx,cy,{steps:8})
      await wait(30)
      assert.doesNotMatch(await info(),/state=(purr360|spinFall)/)
    }
    await wait(420)
    for(const dx of [0,18,-18,18,0]){
      await panel.mouse.move(cx+dx,cy)
      await wait(75)
    }
    assert.match(await info(),/state=purr360/)
    // Drive a steady turn even when event delivery is delayed.
    const turnStart=performance.now()
    while(performance.now()-turnStart<3200){
      const angle=(performance.now()-turnStart)*Math.PI/273
      await panel.mouse.move(cx+158*Math.cos(angle),cy+85*Math.sin(angle))
      await wait(15)
    }
    await wait(90)
    assert.match(await info(),/state=spinFall/)
    console.log('PASS broad swipes ignored, small wiggle and circle via playground pointer events')
    const frames=s=>Number(s.match(/frames=(\d+)/)[1])
    const startFrame=frames(await info()),startTime=performance.now()
    for(let n=0;n<125;n++){
      await panel.mouse.move(b.x+b.width*(.46+.33*Math.sin(n*.14)),b.y+b.height*(.54+.21*Math.cos(n*.29)))
      await wait(13)
    }
    const progress=frames(await info())-startFrame,ms=performance.now()-startTime
    console.log('Changing direction, '+progress+' native updates in '+Math.round(ms)+' ms, '+(progress*1000/ms).toFixed(1)+'/s')
    await wait(450)
    const clips={move:'walk',left:'pawLeft',right:'pawRight',both:'pawBoth',drag:'stretch',load:'loading',scroll:'roll',meow:'meow',gentle:'purr360',hard:'spinFall',curl:'lieDown'}
    const failures=[]
    for(const [id,expected] of Object.entries(clips)){
      const item=rail.locator('[data-play="'+id+'"]')
      await item.click()
      let seen=new Set()
      // A nap first walks home from wherever the pointer left the partner.
      const started=performance.now()
      const deadline=started+(id==='curl'?5200:1900)
      while(performance.now()<deadline) {
        await wait(50)
        const state=(await info()).match(/state=(\w+)/)?.[1]
        seen.add(state)
        if(id==='curl' ? state==='sleep' : state===expected) break
      }
      console.log(id,Array.from(seen),Math.round(performance.now()-started)+' ms')
      if(id==='curl')assert.ok(seen.has('sleep'),'the partner should fall asleep after walking home')
      if(!seen.has(expected))failures.push(id)
      if(id==='drag'||id==='hard'||id==='gentle'){
        await wait(id==='hard'?1640:410)
        await capture('clip-'+id)
      }
      await wait(({move:520,left:470,right:470,both:560,drag:1680,load:600,scroll:1680,meow:1160,gentle:2160,hard:2020,curl:0})[id])
    }
    assert.equal((await prefs()).cursorEffect,false)
    assert.deepEqual(errors,[])
    assert.deepEqual(failures,[])
    console.log('PASS all eleven gestures via real buttons, desktop stays off')
  } finally {if(errors.length)console.log(errors);if(app)await app.close().catch(()=>{});fs.rmSync(base,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
