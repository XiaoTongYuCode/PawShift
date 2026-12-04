const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os')
const { cats, validate } = require('../ui/skins')
const files = require('../ui/skin-files')
const save = require('../desktop/export-skins.cjs')
test('all built-ins round trip and imported copies get unique IDs', () => {
  const catalog = {
    ...cats,
    'skin-cinder': cats.miso,
    'skin-cinder-2': cats.maple
  }
  const packs = files(Object.keys(catalog), catalog, validate).map((f) =>
    validate(JSON.parse(f.text))
  )
  assert.equal(new Set(packs.map((p) => p.id)).size, packs.length)
  assert.deepEqual(
    packs.find((pack) => pack.id === 'sesame-milk'),
    validate({ version: 1, id: 'sesame-milk', skin: cats['sesame-milk'] })
  )
  for (const ids of [[], ['missing'], ['cinder', 'cinder']])
    assert.throws(() => files(ids, catalog, validate))
})
test('batch cancellation and existing files are preserved', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'paw-export-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const ids = ['cinder', 'sesame-milk'],
    write = (canceled) =>
      save(
        {
          showOpenDialog: async () => ({ canceled, filePaths: [dir] }),
          showErrorBox: assert.fail
        },
        null,
        ids,
        cats,
        (z) => z
      )
  assert.equal(await write(true), false)
  assert.deepEqual(fs.readdirSync(dir), [])
  const original = path.join(dir, 'cinder.pawshift.json')
  fs.writeFileSync(original, 'original')
  assert.equal(await write(false), true)
  assert.equal(fs.readFileSync(original, 'utf8'), 'original')
  assert.equal(
    validate(
      JSON.parse(fs.readFileSync(path.join(dir, 'cinder (2).pawshift.json')))
    ).id,
    'cinder'
  )
})
