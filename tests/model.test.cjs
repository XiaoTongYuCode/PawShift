const test = require('node:test'),
  assert = require('node:assert/strict')
const { place, preferences } = require('../desktop/model.cjs')
const { cats } = require('../ui/skins.js')
const { macKeys, windowsCode } = require('../desktop/input.cjs')
test('fresh installs start with the cursor alone when available and leave input sync off', () => {
  for (const input of [undefined, {}]) {
    for (const hasPlayground of [true, false]) {
      const p = preferences(input, { hasPlayground })
      assert.equal(p.cursorEffect, hasPlayground)
      assert.equal(p.typingCat, !hasPlayground)
      assert.equal(p.sync, false)
      assert.equal(p.launchAtLogin, false)
    }
  }
})
test('upgrades preserve explicit choices and pre-switch companion behavior', () => {
  for (const [saved, cursor, typing] of [
    [{ cat: 'maple', sync: true }, false, true],
    [{ cursorEffect: true }, true, false],
    [{ cursorEffect: false }, false, true],
    [{ typingCat: false }, false, false],
    [{ typingCat: true }, false, true]
  ]) {
    const p = preferences(saved, { hasPlayground: true })
    assert.deepEqual([p.cursorEffect, p.typingCat], [cursor, typing])
    assert.equal(p.sync, !!saved.sync)
    assert.deepEqual(preferences(p), p)
  }
})
test('old settings migrate and malformed settings use defaults', () => {
  const p = preferences({
    scale: 1,
    cat: 'atlas',
    sync: 'true',
    layout: 'broken',
    paused: true,
    extra: 1
  })
  assert.equal(p.scale, 40)
  assert.equal(p.cat, 'atlas')
  assert.equal(p.sync, false)
  assert.equal(p.layout, 'us')
  assert.equal(p.paused, true)
  assert.equal(p.extra, undefined)
  for (const id of ['sam', 'dario', 'elon', 'demis'])
    assert.equal(preferences({ cat: id }).cat, id)
  assert.equal(preferences({}).autoShift, false)
  assert.equal(preferences({ autoShift: true }).autoShift, true)
  assert.equal(preferences({ autoShift: 'yes' }).autoShift, false)
})
test('secondary displays may have negative coordinates', () => {
  assert.deepEqual(
    place(
      { x: -2000, y: -50, width: 400, height: 300 },
      { x: -1600, y: 0, width: 1600, height: 1000 }
    ),
    { x: -1600, y: 0, width: 400, height: 300 }
  )
})
test('every built-in companion can be restored from preferences', () => {
  for (const cat of Object.keys(cats))
    assert.equal(preferences({ cat }).cat, cat)
})
test('physical keyboard identity stays consistent across OSes', () => {
  assert.equal(macKeys[6], windowsCode('Z'))
  assert.equal(macKeys[36], windowsCode('Enter'))
  assert.equal(macKeys[56], windowsCode('Shift'))
  assert.equal(macKeys[10], 'IntlBackslash')
})

test('auto selects the first supported system language in preference order', () => {
  const { systemLanguage } = require('../desktop/model.cjs')
  assert.equal(preferences({}).language, 'auto')
  assert.equal(systemLanguage(['fr-FR', 'zh-Hant-TW', 'en-US']), 'zh')
  assert.equal(systemLanguage(['en-GB', 'zh_CN']), 'en')
  assert.equal(systemLanguage(['ZH_CN']), 'zh')
  assert.equal(systemLanguage(['ja-JP']), 'en')
  assert.equal(systemLanguage([]), 'en')
})

test('the seated artwork and resize corner can reach every work-area edge', () => {
  const { petFrame, positionPet } = require('../desktop/model.cjs')
  const area = { x: -1440, y: -90, width: 1440, height: 875 }
  for (const scale of [40, 80, 100, 140]) {
    for (const skin of [
      { tufts: false },
      { tufts: true },
      { hairStyle: 'highCurls' }
    ]) {
      const frame = petFrame(scale, skin)
      for (const dx of [-1e4, 1e4]) {
        for (const dy of [-1e4, 1e4]) {
          const { ink, scene, window } = positionPet(
            frame,
            { x: dx, y: dy },
            area
          )
          assert.equal(
            dx < 0 ? ink.x : ink.x + ink.width,
            area.x + (dx < 0 ? 0 : area.width)
          )
          assert.equal(
            dy < 0 ? ink.y : ink.y + ink.height,
            area.y + (dy < 0 ? 0 : area.height)
          )
          assert.deepEqual(window, place(window, area))
          assert.equal(scene.x + frame.ink.x, ink.x)
          assert.equal(scene.y + frame.ink.y, ink.y)
        }
      }
    }
  }
})

test('resizing away from an edge holds the visible upper-left corner still', () => {
  const { petFrame, positionPet } = require('../desktop/model.cjs')
  const area = { x: 0, y: 24, width: 1440, height: 870 }
  for (const scale of [40, 80, 140]) {
    const { ink, scene, window } = positionPet(
      petFrame(scale),
      { x: 390, y: 285 },
      area
    )
    assert.equal(ink.x, 390)
    assert.equal(ink.y, 285)
    assert.deepEqual(scene, window)
  }
})
