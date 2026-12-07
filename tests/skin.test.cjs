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
    { rumpWidth: 1.151 },
    { headRoundness: 0.84 },
    { rumpWidth: null },
    { headRoundness: '1.0' },
    { backStripe: 'transparent' },
    { pawMarking: 'unknown' },
    { hairStyle: 'mohawk' },
    { charm: 'unknown' },
    { glasses: 'monocle' },
    { eyeStyle: 'laser' },
    { eyelid: 'yes' },
    { faceFur: 'white' },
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

test('version 1 skins retain neutral proportions when the new fields are omitted', () => {
  const { headRoundness, rumpWidth, ...legacy } = cats.miso
  const { skin } = validate({ version: 1, id: 'legacy', skin: legacy })
  assert.deepEqual(skin, { ...legacy, headRoundness: 1, rumpWidth: 1 })
})

test('built-in AI leader cat skins preserve caricature and logo metadata', () => {
  for (const [id, charm] of [
    ['sam', 'openai'],
    ['dario', 'claude'],
    ['elon', 'grok'],
    ['demis', 'gemini']
  ]) {
    assert.equal(cats[id].charm, charm)
    const { skin } = validate({ version: 1, id, skin: cats[id] })
    assert.deepEqual(skin, cats[id])
  }
})
