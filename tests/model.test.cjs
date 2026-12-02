const test = require('node:test'),
  assert = require('node:assert/strict')
const { place, preferences } = require('../desktop/model.cjs')
const { macKeys, windowsCode } = require('../desktop/input.cjs')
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
