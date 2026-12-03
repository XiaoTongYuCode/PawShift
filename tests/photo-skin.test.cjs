const { test } = require('node:test')
const assert = require('node:assert/strict')
const { template, templateCount, fromPhoto } = require('../ui/photo-skin.js')
const { validate } = require('../ui/skins.js')
const pack = (skin) => ({ version: 1, id: 'photo', skin })
const anchors = { left: [0.37, 0.4], right: [0.62, 0.4] }
function imageOf(r, g, b, a = 255) {
  const data = new Uint8ClampedArray(128 * 128 * 4)
  for (let i = 0; i < data.length; i += 4) data.set([r, g, b, a], i)
  return { width: 128, height: 128, data }
}
test('breed templates span the four underlying coat patterns and are independently editable', () => {
  const skins = Array.from(
    { length: templateCount },
    (_, i) => validate(pack(template(i))).skin
  )
  assert.equal(new Set(skins.map((s) => s.breed[0])).size, templateCount)
  const peanut = skins.find((skin) => skin.breed[0] === 'Chinese domestic shorthair')
  assert.equal(peanut.zh, '花生')
  assert.equal(peanut.marking, 'calico')
  assert.equal(peanut.accent, '#d39457')
  assert.equal(new Set(skins.map((s) => s.pattern)).size, 4)
  const a = template(0)
  a.breed[0] = 'changed'
  assert.notEqual(template(0).breed[0], a.breed[0])
})
test('sampling follows both eyes in either order and distinguishes local coat colors', () => {
  const beige = imageOf(199, 169, 129)
  const read = (image, points = anchors) =>
    validate(pack(fromPhoto(image, points, '豆豆'))).skin
  const skin = read(beige)
  assert.equal(skin.pattern, 'solid')
  assert.equal(skin.fur, '#c7a981')
  assert.deepEqual(
    read(beige, { left: anchors.right, right: anchors.left }),
    skin
  )
  assert.equal(read(imageOf(90, 94, 99)).fur, '#5a5e63')
  assert.throws(
    () => read(beige, { left: [0.5, 0.5], right: [0.5, 0.5] }),
    /eyes/
  )
  assert.throws(
    () => read(beige, { left: [NaN, 0], right: anchors.right }),
    /eyes/
  )
  assert.throws(() => read(imageOf(0, 0, 0, 0)), /crop/)
})
test('photo recoloring only changes coat colors and labels on the source rig', () => {
  const { cats } = require('../ui/skins.js')
  const image = imageOf(203, 164, 113)
  // The lighter chest and forehead markings put this fixture in the tabby family.
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      let color
      if (y >= 65) color = [238, 224, 196]
      else if (y > 23 && y < 48 && x % 6 < 3) color = [153, 109, 68]
      if (color) image.data.set(color, (y * 128 + x) * 4)
    }
  const skin = fromPhoto(image, anchors, '金栗')
  assert.equal(skin.pattern, 'tabby')
  const allowed = new Set([
    'zh',
    'en',
    'breed',
    'shadow',
    'bib',
    'light',
    'backStripe',
    'fur'
  ])
  for (const [key, value] of Object.entries(cats.maple))
    if (!allowed.has(key)) assert.deepEqual(skin[key], value, key)
  assert.deepEqual(Object.keys(skin).sort(), Object.keys(cats.maple).sort())
})
