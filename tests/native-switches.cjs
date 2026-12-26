// Validate independent desktop cats and migration in a disposable Lab profile.
const { _electron } = require('playwright-core')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs'), path = require('node:path')
const base = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'paw-switches-'))
const prefs = path.join(base, 'preferences.json')
const wait = ms => new Promise(r => setTimeout(r, ms))
const executablePath = process.env.CURSOR_EXE ||
  path.resolve('dist/PawShift-darwin-arm64/PawShift.app/Contents/MacOS/PawShift')
const errors = []
let app, panel, pet
async function openLab() {
  app = await _electron.launch({
    executablePath, env: {...process.env, PAWSHIFT_TEST_PROFILE: base}, timeout: 18000
  })
  app.on('window', w => w.on('pageerror', e => errors.push(e.message)))
  async function page(s) {
    for (let i=0; i<90; i++) {
      const w = app.windows().find(p => p.url().endsWith(s))
      if (w) { await w.waitForLoadState('load'); return w }
      await wait(100)
    }
    throw Error('Missing ' + s)
  }
  pet = await page('pet.html')
  await pet.evaluate(() => desk.act('settings'))
  panel = await page('settings.html')
  panel.setDefaultTimeout(5000)
  await panel.locator('[data-focus="cursorEffect"]').waitFor()
}
function helpers() {
  return execFileSync('ps', ['-axo','ppid=,pid=,command='], {encoding:'utf8'}).split('\n')
    .map(s=>s.trim().match(/^(\d+)\s+(\d+)\s+.*\/Resources\/PawMotion --overlay$/))
    .filter(m=>m && Number(m[1])===app.process().pid).map(m=>Number(m[2]))
}
const option = k => ({
  async show(){
    await panel.locator(k==='typingCat'?'#tab-cat':'#tab-mouse').click()
    return panel.locator('[data-focus="'+k+'"]')
  },
  async check(){await (await this.show()).check()},
  async uncheck(){await (await this.show()).uncheck()},
  async isChecked(){return (await this.show()).isChecked()},
  async inputValue(){await this.show();return panel.locator('#cursorPicker .skin-tile[aria-pressed=true]').getAttribute('data-focus').then(x=>x.slice(5))},
  async selectOption(coat){await this.show();await panel.click('[data-focus=coat-'+coat+']')}
})
async function check(cursor, typing, hidden=false) {
  let actual
  const expected = {cursor, typing, hidden, sync:false, active:false, cursorProcesses:+(cursor&&!hidden),
    typingWindow: typing&&!hidden, typingScene: typing&&!hidden, cursorBox:cursor, typingBox:typing}
  for (let n=0; n<35; n++) {
    const state = await panel.evaluate(() => desk.state())
    actual = {cursor:state.prefs.cursorEffect, typing:state.prefs.typingCat, hidden:state.hidden,
      sync:state.prefs.sync, active:state.active, cursorProcesses:helpers().length,
      typingWindow:await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()
        .find(w=>w.webContents.getURL().endsWith('pet.html')).isVisible()),
      typingScene:await pet.evaluate(()=>pet?.visible),
      cursorBox:await option('cursorEffect').isChecked(), typingBox:await option('typingCat').isChecked()}
    if (JSON.stringify(expected)===JSON.stringify(actual)) break
    await wait(80)
  }
  assert.deepEqual(actual, expected)
  assert.ok(!app.windows().some(p => p.url().endsWith('permission.html')))
  console.log('PASS', JSON.stringify(actual))
}
async function restart(cursor, typing) {
  await app.close()
  const saved = JSON.parse(fs.readFileSync(prefs,'utf8')).prefs
  assert.equal(saved.cursorEffect,cursor)
  assert.equal(saved.typingCat,typing)
  assert.equal(saved.cursorCoat,'orange')
  await openLab()
  await check(cursor,typing)
  assert.equal(await option('cursorCoat').inputValue(),'orange')
  console.log('PASS relaunch and persisted coat')
}
;(async()=>{
  try {
    await openLab()
    await check(true,false)
    await app.close()
    app = null
    const fresh = JSON.parse(fs.readFileSync(prefs,'utf8')).prefs
    assert.deepEqual([fresh.cursorEffect,fresh.typingCat,fresh.sync],[true,false,false])
    console.log('PASS first launch runs a single overlay without a typing window or input guide')
    fs.writeFileSync(prefs, JSON.stringify({prefs:{cat:'cinder',cursorEffect:true,language:'zh',sync:false}}))
    await openLab()
    await check(true,false)
    const pid = helpers()[0]
    assert.equal(await option('cursorAvoid').isChecked(),true)
    await option('cursorAvoid').uncheck()
    assert.deepEqual(helpers(),[pid])
    if (process.env.SWITCH_VIEW) await panel.screenshot({path:process.env.SWITCH_VIEW})
    assert.equal(await option('cursorCoat').inputValue(),'black')
    await option('typingCat').check()
    await check(true,true)
    await option('cursorCoat').selectOption('orange')
    for (const id of ['maple','cinder']) {
      await panel.evaluate(id=>desk.set('cat',id),id)
      assert.equal(await option('cursorCoat').inputValue(),'orange')
    }
    assert.equal((await panel.evaluate(()=>desk.state())).prefs.cat,'cinder')
    await option('typingCat').uncheck()
    await check(true,false)
    assert.deepEqual(helpers(),[pid])
    console.log('PASS typing toggle & coat changes preserve cursor PID')
    await restart(true,false)
    assert.equal(await option('cursorAvoid').isChecked(),false)
    await option('cursorAvoid').check()
    console.log('PASS independent pointer avoidance persists and toggles without process restart')
    await option('cursorEffect').uncheck()
    await check(false,false)
    await restart(false,false)
    await option('typingCat').check()
    await check(false,true)
    await restart(false,true)
    await option('cursorEffect').check()
    await check(true,true)
    await restart(true,true)
    await panel.evaluate(()=>desk.act('hide'))
    await check(true,true,true)
    await panel.evaluate(()=>desk.act('show'))
    await check(true,true)
    await option('cursorEffect').uncheck()
    await check(false,true)
    assert.deepEqual(errors,[])
    console.log('PASS all four states, persistence, temporary hide, no permission guide')
  } finally {
    if (app) await app.close()
    fs.rmSync(base,{recursive:true,force:true})
  }
})()
