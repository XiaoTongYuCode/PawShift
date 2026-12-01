const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {_electron}=require('playwright-core')
const root=path.resolve(__dirname,'..'),packaged=process.argv.includes('--packaged')
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'pawshift-smoke-'))
const artifacts=process.env.PAWSHIFT_SNAPSHOTS
async function launch(){
 const exe=process.platform==='darwin'?path.join(root,'dist','PawShift-darwin-'+process.arch,'PawShift.app/Contents/MacOS/PawShift'):path.join(root,'dist','PawShift-win32-'+process.arch,'PawShift.exe')
 return _electron.launch({executablePath:packaged?exe:require('electron'),args:packaged?[]:[root],env:{...process.env,PAWSHIFT_TEST_PROFILE:profile},timeout:35000})
}
async function windowBy(app,name){
 const end=Date.now()+20000
 while(Date.now()<end){const page=app.windows().find(p=>p.url().endsWith(name+'.html'));if(page){await page.waitForLoadState('load');return page}await new Promise(r=>setTimeout(r,100))}
 throw Error(name+' window did not open')
}
async function main(){
 let app
 try {
   app=await launch();const errors=[];app.on('window',w=>w.on('pageerror',e=>errors.push(String(e))))
   const studio=await windowBy(app,'settings'),pet=await windowBy(app,'pet')
   await studio.waitForFunction(()=>document.querySelectorAll('.cat').length===4)
   await studio.evaluate(()=>desk.set('language','zh'))
   await studio.getByRole('button',{name:'米酥',exact:true}).click()
   await pet.waitForFunction(()=>pet?.shift?.to==='miso')
   await pet.evaluate(()=>{pet.shift.at=performance.now()-12000;pet.paint(performance.now())})
   await studio.evaluate(()=>{scene.shift.at=performance.now()-12000;scene.paint(performance.now())})
   if(artifacts){
     fs.mkdirSync(artifacts,{recursive:true})
     await studio.screenshot({path:path.join(artifacts,'studio.png')})
     await pet.screenshot({path:path.join(artifacts,'pet.png'),omitBackground:true})
   }
   await studio.getByRole('button',{name:'试敲键盘'}).click()
   await pet.waitForFunction(()=>pet.particles.some(p=>p.label==='P'||p.label==='A'))
   await studio.getByRole('button',{name:'试推鼠标'}).click()
   await pet.waitForFunction(()=>performance.now()-pet.mouse.t<300)
   await studio.getByRole('button',{name:'键鼠',exact:true}).click()
   await studio.getByLabel('键盘布局').selectOption('de')
   await studio.getByLabel('隐私模式').check()
   await studio.getByRole('button',{name:'试敲键盘'}).click()
   await pet.waitForFunction(()=>pet.conf.privacy&&pet.paws.some(Boolean))
   assert.equal(await pet.evaluate(()=>pet.particles.length),0)
   assert.equal(await pet.evaluate(()=>PawKeys.layout('de').find(k=>k.code==='KeyY').label),'Z')
   await studio.getByLabel('隐私模式').uncheck()
   await studio.getByLabel('暂停同步').check()
   assert.equal((await studio.evaluate(()=>desk.state())).active,false)
   await studio.getByLabel('暂停同步').uncheck()
   await studio.getByRole('button',{name:'桌面',exact:true}).click()
   await studio.getByRole('button',{name:'隐藏桌宠',exact:true}).click()
   assert.equal((await studio.evaluate(()=>desk.state())).hidden,true)
   await studio.getByRole('button',{name:'显示桌宠',exact:true}).last().click()
   await studio.getByLabel('鼠标穿透').check()
   await studio.getByLabel('鼠标穿透').uncheck()
   await studio.getByRole('button',{name:'移回屏幕角落'}).click()
   await studio.getByRole('button',{name:'伙伴',exact:true}).click()
   await studio.getByLabel('桌宠大小').fill('120')
   await pet.waitForFunction(()=>pet.conf.scale===120)
   const data=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('pet.html')).getBounds())
   assert.equal(data.width,492)
   await app.close();app=await launch()
   const resumed=await windowBy(app,'pet')
   const s=await resumed.evaluate(()=>desk.state())
   assert.equal(s.prefs.cat,'miso');assert.equal(s.prefs.scale,120);assert.equal(s.prefs.layout,'de')
   assert.deepEqual(errors,[])
   console.log('PASS: native windows, cat exchange, keyboard/mouse demo, privacy, layouts, pause, visibility, click-through, scaling and persistence.')
 }finally{if(app)await app.close();fs.rmSync(profile,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})

