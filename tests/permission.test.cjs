const test = require('node:test')
const assert = require('node:assert/strict')
const { guideBounds, permissionListSide } = require('../desktop/permission.cjs')

test('guide follows Settings on the same display and switches sides at its edge', () => {
  const area = { x: -1512, y: 491, width: 1512, height: 949 }
  const anchor = { x: -1214, y: 536, width: 723, height: 830 }
  assert.deepEqual(guideBounds(anchor, area, true), {
    x: -481,
    y: 594,
    width: 272,
    height: 240
  })
  assert.deepEqual(guideBounds({ ...anchor, x: -760 }, area, true), {
    x: -1042,
    y: 594,
    width: 272,
    height: 240
  })
})

test('on compact screens the guide leaves the permission switches accessible', () => {
  const area = { x: 0, y: 32, width: 930, height: 568 }
  const anchor = { x: 110, y: 300, width: 720, height: 500 }
  assert.deepEqual(guideBounds(anchor, area, true), {
    x: 0,
    y: 358,
    width: 272,
    height: 240
  })
})

test('the initial guide is centered on the studio window', () => {
  const studio = { x: 100, y: 50, width: 800, height: 600 }
  assert.deepEqual(guideBounds(studio, studio, false), {
    x: 364,
    y: 230,
    width: 272,
    height: 240
  })
})

test('the drag instruction points into the Settings list from either edge', () => {
  for (const [width, x, side] of [
    [1512, 130, 'left'],
    [1512, 750, 'right'],
    [930, 110, 'right']
  ]) {
    const area = { x: 0, y: 0, width, height: 800 }
    const anchor = { x, y: 80, width: 720, height: 600 }
    assert.equal(
      permissionListSide(anchor, guideBounds(anchor, area, true)),
      side
    )
  }
})
