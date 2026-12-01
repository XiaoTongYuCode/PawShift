const { test } = require('node:test'),
  assert = require('node:assert/strict')
const { cats, validate } = require('../ui/skins.js')
test('all built-in skins can be round-tripped into the common rig', () => {
  for (const [id, skin] of Object.entries(cats))
    assert.deepEqual(validate({ version: 1, id, skin }), {
      version: 1,
      id,
      skin
    })
})
test('skin files contain bounded appearance data', () => {
  for (const patch of [
    { build: 7 },
    { backStripe: 'transparent' },
    { eye: 'url(https://example.com)' },
    { pattern: 'script' },
    { breed: [] }
  ])
    assert.throws(() =>
      validate({ version: 1, id: 'sample', skin: { ...cats.maple, ...patch } })
    )
  assert.throws(() =>
    validate({ version: 1, id: '../../etc', skin: cats.maple })
  )
})
