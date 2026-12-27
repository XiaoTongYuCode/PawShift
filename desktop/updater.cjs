// Only the main process chooses a release, a download URL or a file on disk.
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { pipeline } = require('node:stream/promises')

const manifestURL = 'https://www.xiaotongyu.com/pawshift/release.json'
const repo = 'XiaoTongYuCode/PawShift'
const releaseURL = 'https://api.github.com/repos/' + repo + '/releases/latest'
const stable = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/

function newer(version, local) {
  if (![version, local].every(v => typeof v === 'string' && stable.test(v))) return false
  const parts = local.split('.')
  for (const [i, part] of version.split('.').entries()) {
    if (part !== parts[i]) return Number(part) > Number(parts[i])
  }
  return false
}

function candidate(feed, { version: local, platform, arch, osMajor }) {
  if (feed?.name !== 'PawShift' || !Array.isArray(feed.packages)) throw Error('Invalid feed')
  const { version } = feed
  if (!newer(version, local)) return null
  const mac = platform === 'darwin'
  if (mac ? !['x64', 'arm64'].includes(arch) : platform !== 'win32' || arch !== 'x64') return null
  const os = mac ? 'macOS' : 'Windows'
  const pkg = feed.packages.find(p => p?.os === os && p.arch === arch)
  if (!pkg) return null
  if (mac && (pkg.teamId !== '2HLNAHGU24' || pkg.bundleId !== 'studio.pawshift.companion' ||
    pkg.notarized !== true || !pkg.minimumOSVersion || !(Number(pkg.minimumOSVersion) <= osMajor))) return null
  if (!mac && (!Array.isArray(pkg.supportedOSVersions) || !pkg.supportedOSVersions.includes(String(osMajor)))) return null
  const name = 'PawShift-' + version + '-' + os + '-' + arch + (mac ? '.dmg' : '-setup.exe')
  const url = 'https://github.com/' + repo + '/releases/download/v' + version + '/' + name
  const { sha256, bytes } = pkg
  if (pkg.url !== url || !Number.isSafeInteger(bytes) || bytes <= 0 || bytes > 512 * 1024 ** 2 ||
    typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256)) throw Error('Invalid package')
  return { name, url, sha256, bytes, version }
}

function confirmRelease(release, pkg) {
  const asset = release?.assets?.find(a => a.name === pkg.name)
  if (release?.draft !== false || release.prerelease !== false ||
    release.tag_name !== 'v' + pkg.version || asset?.state !== 'uploaded' ||
    asset.browser_download_url !== pkg.url || asset.size !== pkg.bytes ||
    asset.digest !== 'sha256:' + pkg.sha256) throw Error('Release no longer matches')
}

// Use Chromium's system proxy settings, without cookies or authentication prompts.
// Only an exact GitHub asset URL can redirect, and only to GitHub's asset CDN.
function request(url, signal, asset, offset = 0) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted()
    const req = require('electron').net.request({
      url, credentials: 'omit', redirect: asset ? 'manual' : 'error',
      cache: asset ? 'no-store' : 'no-cache'
    })
    if (offset) req.setHeader('Range', 'bytes=' + offset + '-')
    let redirected = false
    const abort = () => { reject(signal.reason); req.abort() }
    signal.addEventListener('abort', abort, { once: true })
    req.once('close', () => signal.removeEventListener('abort', abort))
    req.on('error', reject)
    req.on('login', (_info, callback) => callback())
    req.on('redirect', (_status, method, location) => {
      if (!redirected && method === 'GET' && /^https:\/\/release-assets\.githubusercontent\.com\//.test(location)) {
        redirected = true
        req.followRedirect()
      } else {
        reject(Error('Unexpected redirect'))
        req.abort()
      }
    })
    req.once('response', res => {
      const valid = offset
        ? res.statusCode === 206 && String(res.headers['content-range']) ===
          `bytes ${offset}-${asset.bytes - 1}/${asset.bytes}`
        : res.statusCode === 200
      if (valid) resolve(res)
      else { reject(Error('Unexpected HTTP status or range')); req.abort() }
    })
    req.end()
  })
}

async function json(get, url, signal) {
  const limit = AbortSignal.any([signal, AbortSignal.timeout(15_000)])
  const response = await get(url, limit)
  const chunks = []
  let length = 0
  for await (const chunk of response) {
    length += chunk.length
    if (length > 256 * 1024) throw Error('Oversized update metadata')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function download(get, pkg, target, signal, progress) {
  const hash = createHash('sha256')
  let received = 0
  // Keep one writer and one digest across reconnects. Never append a server's
  // full response to a partial file, and never retry if no progress was made.
  async function* body({ signal: writer }) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const offset = received
      const idle = new AbortController()
      const limit = AbortSignal.any([signal, writer, idle.signal])
      const timeout = setTimeout(() => idle.abort(), 60_000)
      try {
        const response = await get(pkg.url, limit, pkg, offset)
        for await (const chunk of response) {
          timeout.refresh()
          received += chunk.length
          if (received > pkg.bytes) throw Error('Oversized download')
          hash.update(chunk)
          progress(Math.min(99, Math.floor(received * 100 / pkg.bytes)))
          yield chunk
        }
        if (received === pkg.bytes) return
        throw Error('Incomplete download')
      } catch (error) {
        if (writer.aborted || signal.aborted || received === offset ||
            received >= pkg.bytes || attempt === 2) throw error
      } finally {
        clearTimeout(timeout)
      }
    }
  }
  await pipeline(body, fs.createWriteStream(target, { flags: 'wx', mode: 0o600 }), { signal })
  if (received !== pkg.bytes || hash.digest('hex') !== pkg.sha256)
    throw Error('Update verification failed')
}

function createUpdater({ client, directory, notify, install, quit, get = request, online = () => true }) {
  const lifetime = new AbortController()
  const { signal } = lifetime
  let timer, pending, checking = false, busy = false
  let state = { phase: 'hidden', percent: 0 }
  function show(phase, percent = 0) {
    const version = pending?.version
    if (signal.aborted || (state.phase === phase && state.percent === percent && state.version === version)) return
    state = { phase, percent, version }
    notify(state)
  }
  async function check() {
    if (checking || busy || signal.aborted || !online()) return
    checking = true
    const previous = pending
    try {
      const next = candidate(await json(get, manifestURL, signal), client)
      if (busy || signal.aborted || pending !== previous) return
      pending = next
      if (state.phase === 'failed' && next && state.version === next.version) return
      show(next ? 'available' : 'hidden')
    } catch {
      // Offline checks are silent. Keep an already advertised update actionable.
    } finally {
      checking = false
    }
  }
  async function start() {
    if (!pending || busy || signal.aborted) return
    busy = true
    const pkg = pending
    show('downloading')
    let folder
    try {
      // The web manifest is the rollout switch. Confirm it again on click, then
      // check GitHub independently before fetching any executable bytes.
      const current = candidate(await json(get, manifestURL, signal), client)
      if (!current || current.version !== pkg.version || current.sha256 !== pkg.sha256 || current.bytes !== pkg.bytes) {
        pending = current
        show(current ? 'available' : 'hidden')
        busy = false
        return
      }
      confirmRelease(await json(get, releaseURL, signal), pkg)
      await fs.promises.mkdir(directory, { recursive: true, mode: 0o700 })
      folder = await fs.promises.mkdtemp(path.join(directory, 'update-'))
      const target = path.join(folder, pkg.name)
      await download(get, pkg, target, signal, percent => show('downloading', percent))
      signal.throwIfAborted()
      show('installing', 100)
      await install(target, pkg, signal)
    } catch {
      if (folder) await fs.promises.rm(folder, { recursive: true, force: true }).catch(() => {})
      busy = false
      show('failed')
      return
    }
    // The detached installer now owns its files. Let before-quit flush preferences.
    if (!signal.aborted) quit()
  }
  return {
    state: () => state,
    check, start,
    watch() {
      if (timer || signal.aborted) return
      timer = setInterval(check, 15 * 60_000)
      timer.unref()
      return check()
    },
    stop() {
      clearInterval(timer)
      lifetime.abort()
    }
  }
}

module.exports = { candidate, confirmRelease, createUpdater, request, manifestURL, releaseURL }
