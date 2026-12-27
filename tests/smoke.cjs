const assert = require('node:assert/strict')
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const { _electron } = require('playwright-core')
const root = path.resolve(__dirname, '..'),
  packaged = process.argv.includes('--packaged')
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pawshift-smoke-'))
const artifacts = process.env.PAWSHIFT_SNAPSHOTS
async function launch() {
  const exe =
    process.platform === 'darwin'
      ? path.join(
          root,
          'dist',
          'PawShift-darwin-' + (process.env.PAWSHIFT_TEST_ARCH || process.arch),
          'PawShift.app/Contents/MacOS/PawShift'
        )
      : path.join(
          root,
          'dist',
          'PawShift-win32-' + process.arch,
          'PawShift.exe'
        )
  return _electron.launch({
    executablePath: packaged ? exe : require('electron'),
    args: packaged ? [] : [root],
    env: { ...process.env, PAWSHIFT_TEST_PROFILE: profile },
    timeout: 35000
  })
}
async function windowBy(app, name) {
  const end = Date.now() + 20000
  while (Date.now() < end) {
    const page = app.windows().find((p) => p.url().endsWith(name + '.html'))
    if (page) {
      await page.waitForLoadState('load')
      return page
    }
    await new Promise((r) => setTimeout(r, 100))
  }
  throw Error(name + ' window did not open')
}
async function main() {
  let app
  try {
    app = await launch()
    if (process.env.PAWSHIFT_TEST_ARCH)
      assert.equal(
        await app.evaluate(() => process.arch),
        process.env.PAWSHIFT_TEST_ARCH
      )
    const errors = []
    app.on('window', (w) => w.on('pageerror', (e) => errors.push(String(e))))
    const studio = await windowBy(app, 'settings'),
      pet = await windowBy(app, 'pet')
    // Allow a translated Intel renderer to finish layout and the first draw.
    if (process.platform === 'darwin' && process.env.PAWSHIFT_TEST_ARCH === 'x64') {
      studio.setDefaultTimeout(90000)
      pet.setDefaultTimeout(90000)
    }
    await studio.waitForFunction(() => typeof desk !== 'undefined' && state?.prefs)
    const first = await studio.evaluate(() => desk.state())
    if (packaged) {
      const helper = process.platform === 'win32' ? 'PawUpdate.exe' : 'PawUpdate'
      const resources = await app.evaluate(() => process.resourcesPath)
      assert.ok(fs.existsSync(path.join(resources, helper)))
    }
    // Test profiles never fetch or install real releases. Exercise the main-to-
    // renderer event on the actual title bar, including its non-draggable hit area.
    const update = studio.locator('#update')
    const reportUpdate = (phase, percent = 0) => app.evaluate(({ BrowserWindow }, value) => {
      BrowserWindow.getAllWindows().find(w => w.webContents.getURL().endsWith('settings.html'))
        .webContents.send('update', value)
    }, { phase, percent, version: '9.0.0' })
    assert.equal(await update.isVisible(), false)
    const tabs = await studio.locator('#tabs').boundingBox()
    await reportUpdate('available')
    await update.waitFor()
    assert.deepEqual(await studio.locator('#tabs').boundingBox(), tabs)
    assert.equal(await update.evaluate(b => getComputedStyle(b).webkitAppRegion), 'no-drag')
    await update.click()
    await reportUpdate('downloading', 63)
    await studio.waitForSelector('#update:disabled #updateProgress[stroke-dashoffset="37"]')
    assert.match(await update.getAttribute('aria-label'), /63%/)
    await reportUpdate('failed')
    await studio.waitForSelector('#update:enabled .download-symbol')
    await reportUpdate('hidden')
    await update.waitFor({ state: 'hidden' })
    const cursorAvailable = packaged && process.platform === 'darwin' &&
      parseInt(os.release(), 10) >= 23
    assert.equal(first.hasPlayground, cursorAvailable)
    assert.equal(first.prefs.cursorEffect, cursorAvailable)
    assert.equal(first.prefs.typingCat, !cursorAvailable)
    assert.equal(first.prefs.sync, false)
    assert.equal(first.active, false)
    if (cursorAvailable) {
      const cursor = studio.locator('[data-focus="cursorEffect"]')
      await cursor.waitFor()
      assert.ok(await cursor.isChecked())
      assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()
        .find(w => w.webContents.getURL().endsWith('pet.html')).isVisible()), false)
      assert.ok(!app.windows().some(w => w.url().endsWith('permission.html')))
    }
    await studio.locator('#tab-cat').click()
    await studio.locator('.cat[data-focus="sesame-milk"]').waitFor()
    await studio.waitForFunction(
      () => document.querySelectorAll('.cat').length === 9
    )
    if (cursorAvailable) {
      // The rest of this test exercises the typing cat after explicit opt-in.
      const typing = studio.locator('[data-focus="typingCat"]')
      assert.equal(await typing.isChecked(), false)
      await typing.check()
      await studio.waitForFunction(() => state?.prefs.typingCat)
      assert.equal((await studio.evaluate(() => desk.state())).prefs.cursorEffect, true)
    } else if (process.platform === 'darwin') {
      if (!first.allowed) {
        const guide = await windowBy(app, 'permission')
        await guide.locator('#smallIcon img').waitFor()
        assert.equal(await guide.evaluate(() => document.querySelector('#smallIcon img').naturalWidth), 1024)
        assert.equal(await guide.locator('#dragArea').isVisible(), false)
        await Promise.all([
          guide.waitForEvent('close', { timeout: 5000 }),
          guide.evaluate(() => { setTimeout(() => document.getElementById('close').click(), 50) })
        ])
      } else {
        assert.ok(!app.windows().some(w => w.url().endsWith('permission.html')))
      }
    }
    await studio.evaluate(() => desk.set('language', 'zh'))
    // Language changes replace the whole settings panel.
    await studio.waitForFunction(() => state?.prefs.language === 'zh' && tab === 'cat')
    await studio.getByRole('button', { name: '制作皮肤', exact: true }).click()
    assert.equal(await studio.locator('#skin-name').inputValue(), '花生')
    assert.equal(await studio.locator('#skin-pattern').inputValue(), 'calico')
    assert.equal(await studio.locator('#skin-breed option:checked').textContent(), '中华田园猫')
    assert.equal(await studio.locator('#skin-palette option:checked').textContent(), '黑橘白')
    // Expanded controls scroll independently of the native title bar and actions.
    await studio.locator('#maker summary').first().click()
    await studio.locator('.maker-options').evaluate(el => { el.scrollTop = el.scrollHeight })
    assert.ok(await studio.evaluate(() => {
      const dialog = document.querySelector('#maker')
      const options = dialog.querySelector('.maker-options')
      return getComputedStyle(document.querySelector('.toolbar')).webkitAppRegion === 'no-drag' &&
        getComputedStyle(options).scrollbarWidth === 'none' &&
        dialog.scrollHeight <= dialog.clientHeight &&
        ['#maker-close', '#save-skin'].every(selector => {
          const button = dialog.querySelector(selector)
          const rect = button.getBoundingClientRect()
          return button.contains(document.elementFromPoint(rect.right - 4, rect.top + rect.height / 2))
        })
    }), 'Dialog actions stay clickable while editing the last field')
    await studio.locator('#maker-close').click({ position: { x: 27, y: 14 } })
    assert.equal(await studio.locator('#maker').isVisible(), false)
    await studio.getByRole('button', { name: '制作皮肤', exact: true }).click()
    assert.equal(await studio.locator('.maker-options').evaluate(el => el.scrollTop), 0)
    await studio.keyboard.press('Escape')
    await studio.locator('#maker').waitFor({ state: 'hidden' })
    if (process.platform === 'darwin') {
      const brandLeft = await studio.locator('.toolbar .mark').evaluate(el => el.getBoundingClientRect().left)
      assert.ok(brandLeft >= 75, 'The brand clears the macOS window controls')
    }
    await studio.locator('#general').click()
    await studio.getByLabel('语言', { exact: true }).selectOption('en')
    await studio.getByLabel('Language', { exact: true }).waitFor()
    await pet.getByRole('button', { name: 'Dismiss for this session' }).waitFor()
    // The stage has room for a second cat. Its empty margins and interior
    // gaps should pass clicks through even when the scene is offset at an edge.
    const hits = await pet.evaluate(() => {
      // A long run (particularly under Rosetta) can coincide with grooming.
      // This fixed opaque sample belongs to the standing pose. Test it on the
      // same frame as the two transparent samples, before idle actions resume.
      const now = performance.now()
      pet.resetActions(now)
      pet.paint(now)
      const box = canvas.getBoundingClientRect()
      const at = (x, y) => hitsContent(box.x + box.width * x, box.y + box.height * y)
      const center = (element) => {
        const r = element.getBoundingClientRect()
        return hitsContent(r.x + r.width / 2, r.y + r.height / 2)
      }
      return [hitsContent(1, 1), at(.19, .4), at(.39, .38), center(resize), center(connect)]
    })
    assert.deepEqual(hits, [false, false, true, true, true])
    await studio.getByLabel('Language', { exact: true }).selectOption('zh')
    await studio.getByRole('tab', { name: '打字猫', exact: true }).click()
    await pet.getByRole('button', { name: '本次关闭提示' }).click()
    assert.equal(await pet.locator('#disconnected').isVisible(), false)
    // A translated Intel run may finish the handover before click() returns.
    await pet.evaluate(() => {
      const change = pet.change
      pet.change = function (...args) {
        change.apply(this, args)
        if (this.shift?.to === 'miso') {
          window.sawHandover = true
          this.change = change
        }
      }
    })
    await studio.getByRole('button', { name: '白米酥', exact: true }).click()
    await pet.waitForFunction(() => window.sawHandover, null, { polling: 100 })
    await pet.evaluate(() => {
      if (pet.shift) pet.shift.at = performance.now() - 12000
      pet.paint(performance.now())
    })
    await studio.evaluate(() => {
      if (scene.shift) scene.shift.at = performance.now() - 12000
      scene.paint(performance.now())
    })
    if (artifacts) {
      fs.mkdirSync(artifacts, { recursive: true })
      await studio.screenshot({ path: path.join(artifacts, 'studio.png') })
      await pet.screenshot({
        path: path.join(artifacts, 'pet.png'),
        omitBackground: true
      })
    }
    if (process.platform === 'darwin') {
      await studio.getByRole('button', { name: '键鼠与声音', exact: true }).click()
      const allowed = await studio.evaluate(async () => (await desk.state()).allowed)
      if (allowed) {
        await studio.getByRole('button', { name: '检查权限' }).click()
        await studio.getByRole('status').filter({hasText:'输入监控权限'}).waitFor()
      }
      // The native permission guide also has an independent entry from the app menu.
      await studio.evaluate(() => desk.act('permission'))
      const guide = await windowBy(app, 'permission')
      const state = await studio.evaluate(() => desk.state())
      await guide
        .getByRole('heading', {
          name: state.allowed ? '输入监控已开启' : '让猫咪跟着你敲键'
        })
        .waitFor()
      await Promise.all([
        guide.waitForEvent('close', { timeout: 5000 }),
        // Let the evaluation return before AppKit destroys the renderer.
        guide.getByRole('button', { name: '关闭', exact: true }).evaluate((el) => {
          setTimeout(() => el.click(), 100)
        })
      ])
      assert.equal(
        (await studio.evaluate(() => desk.state())).prefs.sync,
        false
      )
      await studio.getByRole('tab', { name: '打字猫', exact: true }).click()
    }
    // Observe the first rendered key label as its demo event is delivered.
    // The studio click may return after that short-lived label has faded.
    await pet.evaluate(() => {
      window.sawDemoLabel = false
      desk.on('demo', () => {
        if (pet.particles.some((p) => p.label === 'M' || p.label === 'O'))
          window.sawDemoLabel = true
      })
    })
    await studio.getByRole('button', { name: '试敲键盘' }).click()
    await pet.waitForFunction(() => window.sawDemoLabel)
    await studio.getByRole('button', { name: '组合长按' }).click()
    await pet.waitForFunction(() => pet.heldKeys.size === 3)
    await studio.waitForFunction(() => scene.heldKeys.size === 3)
    const mouseDemoStart = await pet.evaluate(() => performance.now())
    await studio.getByRole('button', { name: '试推鼠标' }).click()
    await pet.waitForFunction(() => pet.heldKeys.size === 0)
    await pet.waitForFunction((start) => pet.mouse.t >= start, mouseDemoStart, { timeout: 8000 })
    // The dialog is replaced only in this process. The normal import/export
    // handlers still read, validate, save and render the real JSON file.
    const exported = path.join(profile, 'skin.json')
    await app.evaluate(({ dialog }, f) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: f })
      dialog.showOpenDialog = async (_, opts) => ({
        canceled: false,
        filePaths: [opts.properties.includes('openDirectory') ? f + '.batch' : f]
      })
    }, exported)
    fs.mkdirSync(exported + '.batch')
    const openExport = studio.getByRole('button', { name: '导出皮肤' })
    await openExport.click()
    const picker = studio.locator('#exporter')
    const active = await picker.locator('[aria-pressed=true]').getAttribute('data-id')
    const extra = active === 'sesame-milk' ? 'cinder' : 'sesame-milk'
    await picker.locator('input').fill(extra === 'cinder' ? '黑猫' : '芝麻奶')
    await picker.locator(`[data-id="${extra}"]`).click()
    await picker.locator('.save').evaluate(b => b.onclick())
    assert.equal(fs.readdirSync(exported + '.batch').length, 2)
    const sesame = path.join(exported + '.batch', 'sesame-milk.pawshift.json')
    assert.equal(JSON.parse(fs.readFileSync(sesame, 'utf8')).skin.zh, '芝麻奶')
    await picker.waitFor({ state: 'detached' })
    await studio.getByRole('button', { name: '导出皮肤' }).evaluate((button) =>
      button.onclick()
    )
    await picker.locator('.save').evaluate(b => b.onclick())
    const custom = JSON.parse(fs.readFileSync(exported, 'utf8'))
    custom.id = 'test-lynx'
    custom.skin.zh = '雪爪'
    assert.equal(typeof custom.skin.headRoundness, 'number')
    assert.equal(typeof custom.skin.rumpWidth, 'number')
    custom.skin.tufts = true
    custom.skin.headRoundness = 1.12
    custom.skin.rumpWidth = 0.91
    fs.writeFileSync(exported, JSON.stringify(custom))
    await studio.getByRole('button', { name: '导入皮肤' }).click()
    await pet.waitForFunction(
      () =>
        pet.conf.cat === 'skin-test-lynx' &&
        PawArt.cats['skin-test-lynx'].tufts &&
        PawArt.cats['skin-test-lynx'].headRoundness === 1.12 &&
        PawArt.cats['skin-test-lynx'].rumpWidth === 0.91
    )
    const manager = studio.locator('#manager')
    await studio.locator('.manage-gear').click()
    {
      const field = manager.locator('input')
      await field.focus()
      assert.equal(await field.evaluate(input =>
        getComputedStyle(input).outlineStyle === 'none' &&
        getComputedStyle(input).borderTopWidth === '0px' &&
        getComputedStyle(input.parentElement).boxShadow !== 'none'
      ), true)
    }
    const lynx = manager.locator('[data-id=skin-test-lynx]')
    await lynx.click()
    assert.equal(await manager.locator('.summary strong').innerText(), '驱逐 「雪爪」嘛？')
    assert.match(await manager.innerText(), /此猫咪移除后将无法找回/)
    await manager.locator('.cancel').click()
    await lynx.click()
    await manager.locator('.danger').click()
    await manager.locator('.manage-tabs').waitFor()
    await pet.waitForFunction(() => pet.conf.cat !== 'skin-test-lynx')
    assert.equal((await studio.evaluate(() => desk.state())).skins['skin-test-lynx'], undefined)
    await manager.locator('.dismiss').click()
    await openExport.click()
    assert.equal(await picker.locator('[data-id=skin-test-lynx]').count(), 0)
    await picker.locator('.dismiss').click()
    await studio.getByRole('button', { name: '导入皮肤' }).click()
    await pet.waitForFunction(() => pet.conf.cat === 'skin-test-lynx')
    await studio.getByRole('button', { name: '黄菠菜', exact: true }).click()
    await studio.getByRole('button', { name: '山姆', exact: true }).click()
    await studio.getByLabel('随 AI 工具自动换班').check()
    assert.equal((await studio.evaluate(() => desk.state())).prefs.autoShift, true)
    await studio.getByLabel('随 AI 工具自动换班').uncheck()
    assert.equal((await studio.evaluate(() => desk.state())).prefs.autoShift, false)
    await studio.getByRole('button', { name: '白米酥', exact: true }).click()
    const checked = await pet.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 580
      canvas.height = 435
      const c = canvas.getContext('2d')
      let count = 0,
        seen = true
      for (const id of Object.keys(PawArt.cats)) {
        for (let t = 0; t < 12; t += 0.17) {
          const pose = PawRig.handover(t, 270)
          for (const q of Object.values(pose)) {
            PawRig.draw(c, id, q.x, 329, q)
            count++
            if (!c.getTransform().isIdentity) seen = false
          }
        }
      }
      return { count, balanced: seen }
    })
    assert.ok(checked.count > 600 && checked.balanced)
    await studio.getByRole('button', { name: '键鼠与声音', exact: true }).click()
    if (process.platform === 'win32' && process.env.GITHUB_ACTIONS === 'true') {
      await studio
        .getByRole('button', { name: '连接键鼠', exact: true })
        .click()
      assert.ok((await studio.evaluate(() => desk.state())).active)
      await app.evaluate(({ BrowserWindow }) => {
        const w = BrowserWindow.getAllWindows().find((w) =>
          w.webContents.getURL().endsWith('settings.html')
        )
        w.show()
        w.focus()
      })
      await pet.evaluate(() => {
        const previous = pet.input.bind(pet)
        window.f8Seen = false
        pet.input = (e, ...args) => {
          if (e.type === 'key' && e.code === 'F8') window.f8Seen = true
          if (e.type === 'keyUp' && e.code === 'F8') window.f8Released = true
          return previous(e, ...args)
        }
      })
      require('node:child_process').execFileSync('powershell.exe', [
        '-NoProfile',
        '-Command',
        "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('{F8}')"
      ])
      await pet.waitForFunction(() => window.f8Seen, true, { timeout: 7000 })
      await pet.waitForFunction(
        () => window.f8Released && !pet.heldKeys.has('F8'),
        true,
        { timeout: 7000 }
      )
      console.log(
        'PASS: Windows native F8 down and up reached the desktop cat.'
      )
      const { execFileSync } = require('node:child_process')
      const getCaps = () =>
        execFileSync(
          require('../desktop/fullscreen.cjs').helper(),
          ['--caps'],
          {
            encoding: 'utf8',
            windowsHide: true
          }
        ).trim() === '1'
      const initialCaps = getCaps()
      assert.equal(await pet.evaluate(() => pet.caps), initialCaps)
      // Send one physical down/up pair. Forms.SendKeys restores toggle keys
      // after dispatch, which would create a second transition during this check.
      const pressCaps = [
        'Add-Type -Name Keyboard -Namespace PawTest -MemberDefinition \'[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, System.UIntPtr extra);\'',
        '[PawTest.Keyboard]::keybd_event(0x14,0x3a,0,[UIntPtr]::Zero)',
        'Start-Sleep -Milliseconds 75',
        '[PawTest.Keyboard]::keybd_event(0x14,0x3a,2,[UIntPtr]::Zero)'
      ].join('\n')
      for (const expected of [!initialCaps, initialCaps]) {
        execFileSync('powershell.exe', ['-NoProfile', '-Command', pressCaps])
        assert.equal(
          getCaps(),
          expected,
          'Windows Caps Lock state after the press'
        )
        await pet.waitForFunction((value) => pet.caps === value, expected, {
          timeout: 7000
        })
      }
      console.log(
        'PASS: Windows native Caps Lock toggled the cat indicator twice.'
      )
    }
    await studio.getByLabel('键盘布局').selectOption('de')
    await studio.getByLabel('隐私模式').check()
    await studio.getByRole('button', { name: '试敲键盘' }).click()
    await pet.waitForFunction(() => pet.conf.privacy && pet.paws.some(Boolean))
    assert.equal(await pet.evaluate(() => pet.particles.length), 0)
    assert.equal(
      await pet.evaluate(
        () => PawKeys.layout('de').find((k) => k.code === 'KeyY').label
      ),
      'Z'
    )
    await studio.getByLabel('隐私模式').uncheck()
    await studio.getByLabel('暂停同步').check()
    assert.equal((await studio.evaluate(() => desk.state())).active, false)
    await studio.getByLabel('暂停同步').uncheck()
    if ((await studio.evaluate(() => desk.state())).prefs.sync)
      await studio
        .getByRole('button', { name: '断开键鼠', exact: true })
        .click()
    await studio.locator('#general').click()
    await studio.getByRole('button', { name: '隐藏桌宠', exact: true }).click()
    assert.equal((await studio.evaluate(() => desk.state())).hidden, true)
    await studio
      .getByRole('button', { name: '显示桌宠', exact: true })
      .last()
      .click()
    await studio.getByLabel('鼠标穿透').check()
    await studio.getByLabel('鼠标穿透').uncheck()
    await studio.getByRole('button', { name: '移回屏幕角落' }).click()
    await studio.getByRole('tab', { name: '打字猫', exact: true }).click()
    await studio.getByRole('button', { name: '芝麻奶', exact: true }).click()
    await pet.waitForFunction(() => pet.conf.cat === 'sesame-milk')
    await studio.getByLabel('打字猫大小').fill('120')
    await pet.waitForFunction(() => pet.conf.scale === 120)
    const data = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .find((w) => w.webContents.getURL().endsWith('pet.html'))
        .getBounds()
    )
    assert.equal(data.width, 677)
    await studio.locator('.manage-gear').click()
    const atlas = manager.locator('[data-id=atlas]')
    await atlas.click()
    await manager.locator('.danger').click()
    await manager.getByText('被逐出 1').click()
    assert.doesNotMatch(await atlas.innerText(), /内置/)
    await atlas.click()
    await manager.getByText('被逐出 0').waitFor()
    await manager.locator('.manage-tabs button').first().click()
    await atlas.click()
    await manager.locator('.danger').click()
    await manager.getByText('被逐出 1').waitFor()
    await manager.locator('.dismiss').click()
    await openExport.click()
    await picker.locator('input').focus()
    assert.equal(await picker.locator('input').evaluate(i => getComputedStyle(i).outlineStyle), 'none')
    assert.equal(await picker.locator('[data-id=atlas]').count(), 0)
    await picker.locator('.dismiss').click()
    await app.close()
    app = await launch()
    const resumed = await windowBy(app, 'pet')
    assert.ok(!app.windows().some(w => w.url().endsWith('permission.html')))
    const s = await resumed.evaluate(() => desk.state())
    assert.equal(s.prefs.typingCat, true)
    assert.equal(s.prefs.cursorEffect, cursorAvailable)
    assert.deepEqual(s.expelled, ['atlas'])
    assert.equal(s.prefs.cat, 'sesame-milk')
    assert.equal(s.prefs.scale, 120)
    await resumed.getByRole('button', { name: '本次关闭提示' }).waitFor()
    assert.ok(s.skins['skin-test-lynx'].tufts)
    assert.equal(s.prefs.layout, 'de')
    assert.deepEqual(errors, [])
    console.log(
      'PASS: native windows, cat exchange, keyboard/mouse demo, privacy, layouts, pause, visibility, click-through, scaling and persistence.'
    )
  } finally {
    if (app) await app.close()
    fs.rmSync(profile, { recursive: true, force: true })
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
