const test = require('node:test')
const assert = require('node:assert/strict')
const { guideBounds } = require('../desktop/permission.cjs')

test('guide follows Settings on the same display and switches sides at its edge', () => {
  const area = { x: -1512, y: 491, width: 1512, height: 949 }
  const anchor = { x: -1214, y: 536, width: 723, height: 830 }
  assert.deepEqual(guideBounds(anchor, area, true), {
    x: -481,
    y: 594,
    width: 320,
    height: 370
  })
  assert.deepEqual(guideBounds({ ...anchor, x: -760 }, area, true), {
    x: -1090,
    y: 594,
    width: 320,
    height: 370
  })
})

test('on compact screens the guide leaves the permission switches accessible', () => {
  const area = { x: 0, y: 32, width: 930, height: 568 }
  const anchor = { x: 110, y: 300, width: 720, height: 500 }
  assert.deepEqual(guideBounds(anchor, area, true), {
    x: 0,
    y: 230,
    width: 320,
    height: 370
  })
})

test('the initial guide is centered on the studio window', () => {
  const studio = { x: 100, y: 50, width: 800, height: 600 }
  assert.deepEqual(guideBounds(studio, studio, false), {
    x: 340,
    y: 165,
    width: 320,
    height: 370
  })
})
