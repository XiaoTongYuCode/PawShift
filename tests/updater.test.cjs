const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const os = require('node:os')
const { createHash } = require('node:crypto')
const { Readable } = require('node:stream')
const { candidate, createUpdater, manifestURL, releaseURL } = require('../desktop/updater.cjs')
const { clean } = require('../desktop/update-install.cjs')

const client = { version: '1.1.9', platform: 'darwin', arch: 'arm64', osMajor: 14 }
const bytes = Buffer.from('test package')
const sha256 = createHash('sha256').update(bytes).digest('hex')
function feed(version = '1.1.10') {
  const packages = ['macOS-arm64.dmg', 'macOS-x64.dmg', 'Windows-x64-setup.exe'].map(suffix => ({
    os: suffix.split('-')[0], arch: suffix.includes('arm64') ? 'arm64' : 'x64',
    teamId: '2HLNAHGU24', bundleId: 'studio.pawshift.companion', notarized: true,
    minimumOSVersion: '13', supportedOSVersions: ['10', '11'],
    url: 'https://github.com/XiaoTongYuCode/PawShift/releases/download/v' + version + '/PawShift-' + version + '-' + suffix,
    bytes: bytes.length, sha256
  }))
  return { name: 'PawShift', version, packages }
}
function release() {
  const pkg = candidate(feed(), client)
  return { draft: false, prerelease: false, tag_name: 'v' + pkg.version,
    assets: [{ state: 'uploaded', name: pkg.name, size: pkg.bytes, browser_download_url: pkg.url,
      digest: 'sha256:' + sha256 }] }
}
async function fixture(t, options = {}) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'pawshift-updates-'))
  const urls = [], states = [], installs = []
  const data = { feed: feed(), release: release(), chunks: [bytes.subarray(0, 6), bytes.subarray(6)] }
  const updater = createUpdater({
    directory, client,
    get: async (url, signal, asset, offset) => {
      urls.push(url)
      signal.throwIfAborted()
      if (asset) {
        const body = typeof data.chunks === 'function' ? data.chunks(offset) : data.chunks
        return body instanceof Readable ? body : Readable.from(body)
      }
      return Readable.from([Buffer.from(JSON.stringify(url === manifestURL ? data.feed : data.release))])
    },
    notify: state => states.push(state),
    install: async (file, pkg) => installs.push([pkg.name, await fs.readFile(file)]),
    quit: () => installs.push('quit'), ...options
  })
  t.after(async () => { updater.stop(); await fs.rm(directory, { recursive: true, force: true }) })
  return { updater, data, urls, states, installs, directory }
}

test('select only a newer stable build for the running OS and architecture', () => {
  assert.equal(candidate(feed(), client).name, 'PawShift-1.1.10-macOS-arm64.dmg')
  assert.equal(candidate(feed('1.2.0'), { ...client, arch: 'x64' }).name, 'PawShift-1.2.0-macOS-x64.dmg')
  assert.equal(candidate(feed('2.0.0'), { ...client, platform: 'win32', osMajor: 10, arch: 'x64' }).name,
    'PawShift-2.0.0-Windows-x64-setup.exe')
  for (const v of ['1.1.9', '1.1.8', '1.0.99', '1.2.0-beta', 'v9', '2.0.0/..', '1.02.0'])
    assert.equal(candidate(feed(v), client), null)
  for (const spec of [{ osMajor: 12 }, { platform: 'linux' }, { platform: 'win32' }])
    assert.equal(candidate(feed(), { ...client, ...spec }), null)
  for (const patch of [{ notarized: false }, { teamId: 'foreign' }, { bundleId: 'other' }]) {
    const doc = feed()
    Object.assign(doc.packages[0], patch)
    assert.equal(candidate(doc, client), null)
  }
  for (const patch of [{ bytes: -1 }, { bytes: 2 ** 30 }, { sha256: 'bad' }, { url: 'https://example.com/x' }]) {
    const doc = feed()
    Object.assign(doc.packages[0], patch)
    assert.throws(() => candidate(doc, client))
  }
})

test('startup and 15-minute checks are metadata only, skip offline, stop on quit', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let online = true
  const { updater, urls } = await fixture(t, { online: () => online })
  await updater.watch()
  updater.watch()
  assert.equal(updater.state().phase, 'available')
  t.mock.timers.tick(899999)
  assert.deepEqual(urls, [manifestURL])
  t.mock.timers.tick(1)
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(urls, [manifestURL, manifestURL])
  online = false
  t.mock.timers.tick(900000)
  online = true
  updater.stop()
  t.mock.timers.tick(900000)
  assert.equal(urls.length, 2)
})

test('one click streams real progress, verifies, hands off once and quits', async t => {
  const { updater, urls, states, installs } = await fixture(t)
  await updater.start()
  await updater.check()
  assert.deepEqual(urls, [manifestURL])
  await Promise.all([updater.start(), updater.start(), updater.check()])
  assert.deepEqual(urls, [manifestURL, manifestURL, releaseURL, feed().packages[0].url])
  assert.deepEqual(installs, [['PawShift-1.1.10-macOS-arm64.dmg', bytes], 'quit'])
  assert.deepEqual(states.map(s => [s.phase, s.percent]), [
    ['available', 0], ['downloading', 0], ['downloading', 50], ['downloading', 99], ['installing', 100]
  ])
})

test('withdrawn release or changed asset cannot install under a previous click', async t => {
  const { updater, urls, data, installs } = await fixture(t)
  await updater.check()
  data.feed = feed('1.1.9')
  await updater.start()
  assert.equal(updater.state().phase, 'hidden')
  data.feed = feed()
  await updater.check()
  data.release.assets[0].digest = 'sha256:' + '0'.repeat(64)
  await updater.start()
  assert.equal(updater.state().phase, 'failed')
  assert.equal(urls.some(u => u.endsWith('.dmg')), false)
  assert.equal(installs.length, 0)
})

test('resume from the last byte without resetting progress or hashing twice', async t => {
  const { updater, data, installs, states } = await fixture(t)
  const offsets = []
  data.chunks = async function* (offset) {
    offsets.push(offset)
    yield bytes.subarray(offset, offset + 4)
    if (offset === 0) throw Error('Connection interrupted')
  }
  await updater.watch()
  await updater.start()
  assert.deepEqual(offsets, [0, 4, 8])
  assert.deepEqual(states.map(s => s.percent), [0, 0, 33, 66, 99, 100])
  assert.deepEqual(installs, [['PawShift-1.1.10-macOS-arm64.dmg', bytes], 'quit'])
})

test('an interrupted download retries at most twice and stops on no progress', async t => {
  const { updater, data, installs } = await fixture(t)
  await updater.check()
  for (const size of [0, 1]) {
    const offsets = []
    data.chunks = offset => {
      offsets.push(offset)
      return [bytes.subarray(offset, offset + size)]
    }
    await updater.start()
    assert.deepEqual(offsets, size ? [0, 1, 2] : [0])
    assert.equal(updater.state().phase, 'failed')
    assert.deepEqual(installs, [])
  }
})

test('wrong digest, short and oversized downloads are removed and retry stays manual', async t => {
  const { updater, data, directory, installs } = await fixture(t)
  const chunks = data.chunks
  for (const invalid of [Buffer.alloc(bytes.length), bytes.subarray(1), Buffer.concat([bytes, bytes])]) {
    data.chunks = [invalid]
    await updater.check()
    await updater.start()
    assert.equal(updater.state().phase, 'failed')
    assert.deepEqual(installs, [])
    assert.deepEqual(await fs.readdir(directory), [])
  }
  data.chunks = chunks
  await updater.start()
  assert.equal(installs.at(-1), 'quit')
})

test('failed installer never quits the running app or leaves its download', async t => {
  const { updater, installs, directory } = await fixture(t, { install: async () => { throw Error('Read-only') } })
  await updater.check()
  await updater.start()
  assert.equal(updater.state().phase, 'failed')
  assert.deepEqual(installs, [])
  assert.deepEqual(await fs.readdir(directory), [])
})

test('polling never overlaps and an interrupted check cannot publish after quit', async t => {
  let calls = 0
  const { updater, states } = await fixture(t, {
    get: (_, signal) => new Promise((_, reject) => {
      calls++
      signal.addEventListener('abort', () => reject(signal.reason))
    })
  })
  const check = updater.check()
  await updater.check()
  updater.stop()
  await check
  assert.equal(calls, 1)
  assert.deepEqual(states, [])
})

test('cleanup only removes updater-owned temporary folders', async t => {
  const { directory } = await fixture(t)
  await fs.mkdir(path.join(directory, 'update-abc123'))
  await fs.mkdir(path.join(directory, 'keep'))
  await fs.writeFile(path.join(directory, 'update-a12345'), '')
  await clean(directory)
  assert.deepEqual((await fs.readdir(directory)).sort(), ['keep', 'update-a12345'])
})

test('an offline startup is quiet and reconnecting never auto-downloads', async t => {
  let network = false
  const { updater, states, urls, installs } = await fixture(t, {
    get: async url => {
      urls.push(url)
      if (!network) throw Error('network unavailable')
      return Readable.from([Buffer.from(JSON.stringify(feed()))])
    }
  })
  await updater.check()
  assert.deepEqual(states, [])
  network = true
  await updater.check()
  network = false
  await updater.check()
  assert.equal(updater.state().phase, 'available')
  assert.deepEqual(urls, [manifestURL, manifestURL, manifestURL])
  assert.deepEqual(installs, [])
})

test('quitting during a stalled download cancels the writer and removes partial data', async t => {
  const received = Promise.withResolvers()
  const { updater, data, directory, installs } = await fixture(t, {
    notify: state => { if (state.percent > 0) received.resolve() }
  })
  await updater.check()
  const stalled = new Readable({ read() {} })
  data.chunks = stalled
  const running = updater.start()
  stalled.push(bytes.subarray(0, 4))
  await received.promise
  updater.stop()
  await running
  assert.equal(stalled.destroyed, true)
  assert.deepEqual(installs, [])
  assert.deepEqual(await fs.readdir(directory), [])
})
