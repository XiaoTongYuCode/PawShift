// Run with node tests/first-launch.cjs on a Mac with a desktop session.
// Only this test entry point simulates macOS permission responses.
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')

if (process.versions.electron) {
  const { shell } = require('electron')
  const nativePath = require.resolve('../native/pawinput.node')
  const events = (globalThis.setupEvents = [])
  require.cache[nativePath] = {
    loaded: true,
    exports: {
      allowed: () => process.env.TEST_ALLOWED === 'yes',
      request: () => events.push('request'),
      resizeGlass() {},
      settingsWindow: () => ({ front: 'self' })
    }
  }
  shell.openExternal = async url => events.push(url)
  require('../desktop/main.cjs')
} else if (process.platform === 'darwin') {
  main().catch(error => { console.error(error); process.exitCode = 1 })
}

async function main() {
  const { _electron } = require('playwright-core')
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'paw-setup-'))
  async function run(profile, allowed, expected, accept = false) {
    const app = await _electron.launch({
      executablePath: require('electron'),
      args: [__filename],
      env: { ...process.env, PAWSHIFT_TEST_PROFILE: path.join(root, profile),
        TEST_ALLOWED: allowed ? 'yes' : 'no' }
    })
    try {
      const page = name => app.windows().find(w => w.url().endsWith('/' + name + '.html'))
      const until = Date.now() + 12000
      while ((!page('pet') || (expected && !page('permission'))) && Date.now() < until)
        await new Promise(resolve => setTimeout(resolve, 50))
      const pet = page('pet')
      await pet.waitForFunction(() => typeof desk !== 'undefined')
      const state = () => pet.evaluate(() => desk.state())
      assert.equal((await state()).prefs.sync, false)
      assert.deepEqual(await app.evaluate(() => globalThis.setupEvents), [])
      assert.equal(Boolean(page('permission')), expected)
      if (!expected) return
      const guide = page('permission')
      await guide.locator('#primary').waitFor()
      await guide.locator('#smallIcon img').evaluate(img => img.decode())
      assert.equal((await guide.evaluate(() => permissionGuide.read())).stage, 'intro')
      assert.ok(await guide.evaluate(() => document.documentElement.scrollHeight <= innerHeight))
      if (process.env.PAWSHIFT_SNAPSHOTS)
        await guide.screenshot({ path: path.join(process.env.PAWSHIFT_SNAPSHOTS, 'intro.png') })
      if (!accept) {
        await Promise.all([
          guide.waitForEvent('close', { timeout: 5000 }),
          guide.evaluate(() => { setTimeout(() => document.getElementById('close').click(), 50) })
        ])
        assert.equal((await state()).prefs.sync, false)
        assert.deepEqual(await app.evaluate(() => globalThis.setupEvents), [])
        return
      }
      await guide.locator('#primary').click()
      await guide.locator('#tile img').waitFor()
      assert.ok(await guide.evaluate(() => {
        const logo = document.querySelector('#tile img')
        return logo.src === document.querySelector('#smallIcon img').src &&
          logo.naturalWidth > 0 && !logo.draggable && logo.closest('button').draggable
      }))
      assert.equal((await state()).prefs.sync, true)
      const events = await app.evaluate(() => globalThis.setupEvents)
      assert.equal(events[0], 'request')
      assert.match(events[1], /Privacy_ListenEvent/)
      if (process.env.PAWSHIFT_SNAPSHOTS)
        await guide.screenshot({ path: path.join(process.env.PAWSHIFT_SNAPSHOTS, 'drag.png') })
    } finally { await app.close() }
  }
  try {
    await run('dismiss', false, true)
    await run('dismiss', false, false)
    await run('authorized', true, false)
    await run('authorized', false, false)
    await run('connect', false, true, true)
    console.log('PASS: first launch, dismissal, relaunch, existing permission, revocation and explicit setup')
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
}
