const fs = require('node:fs/promises')
const path = require('node:path')
const { execFile, spawn } = require('node:child_process')
const exec = require('node:util').promisify(execFile)
const run = (tool, args) => exec(tool, args, { timeout: 120_000 })
const developer = 'anchor apple generic and certificate leaf[subject.OU] = "2HLNAHGU24" and certificate leaf[field.1.2.840.113635.100.6.1.13] exists'
const bundle = 'studio.pawshift.companion'

// The Windows helper cannot delete itself. Also remove interrupted downloads
// on the next launch, never while a download is in progress.
async function clean(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true }).catch(() => [])
  for (const entry of entries) {
    if (entry.isDirectory() && /^update-[a-zA-Z0-9]{6}$/.test(entry.name))
      await fs.rm(path.join(directory, entry.name), { recursive: true, force: true }).catch(() => {})
  }
}

// Wait for the helper to open the parent process and confirm readiness before
// quitting. It has no inherited terminal, app files or pipes to keep us alive.
function handoff(executable, args, signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted()
    const child = spawn(executable, [String(process.pid), ...args], {
      detached: true, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
      cwd: path.dirname(args[0])
    })
    const timeout = setTimeout(fail, 20_000)
    function done() {
      clearTimeout(timeout)
      signal.removeEventListener('abort', fail)
      child.off('exit', fail)
      child.stdout.destroy()
    }
    function fail() {
      done()
      child.kill()
      reject(Error('Update helper did not start'))
    }
    signal.addEventListener('abort', fail, { once: true })
    child.once('error', fail)
    child.once('exit', fail)
    child.stdout.once('data', data => {
      if (data[0] !== 1) return fail()
      done()
      child.unref()
      resolve()
    })
  })
}

async function verifyApp(app, version, arch) {
  await run('/usr/bin/codesign', [
    '--verify', '--deep', '--strict', '-R=' + developer + ' and identifier "' + bundle + '"', app
  ])
  await run('/usr/sbin/spctl', ['-a', '-t', 'execute', app])
  const info = path.join(app, 'Contents/Info.plist')
  const { stdout } = await run('/usr/bin/plutil', ['-extract', 'CFBundleShortVersionString', 'raw', info])
  if (stdout.trim() !== version) throw Error('Unexpected app version')
  // Release apps are thin Mach-O executables. No Xcode tools are needed.
  const file = await fs.open(path.join(app, 'Contents/MacOS/PawShift'))
  try {
    const header = Buffer.alloc(8)
    await file.read(header)
    if (header.readUInt32LE() !== 0xfeedfacf ||
        header.readUInt32LE(4) !== (arch === 'arm64' ? 0x0100000c : 0x01000007))
      throw Error('Unexpected app architecture')
  } finally {
    await file.close()
  }
}

async function installMac(target, pkg, signal) {
  const installed = path.resolve(process.execPath, '../../..')
  if (path.basename(installed) !== 'PawShift.app' || installed.startsWith('/Volumes/') ||
      installed.includes('/AppTranslocation/') || (await fs.lstat(installed)).isSymbolicLink())
    throw Error('An installed copy is required')
  await run('/usr/bin/codesign', ['--verify', '--strict', '-R=' + developer, target])
  await run('/usr/sbin/spctl', ['-a', '-t', 'open', '--context', 'context:primary-signature', target])
  const mount = path.join(path.dirname(target), 'mount')
  await fs.mkdir(mount)
  const stage = await fs.mkdtemp(path.join(path.dirname(installed), '.pawshift-'))
  const replacement = path.join(stage, 'PawShift.app')
  try {
    signal.throwIfAborted()
    await run('/usr/bin/hdiutil', ['attach', '-readonly', '-nobrowse', '-noautoopen',
      '-quiet', '-mountpoint', mount, target])
    try {
      const source = path.join(mount, 'PawShift.app')
      if (!(await fs.lstat(source)).isDirectory()) throw Error('Missing app')
      await run('/usr/bin/ditto', [source, replacement])
    } finally {
      await run('/usr/bin/hdiutil', ['detach', '-quiet', mount])
    }
    await verifyApp(replacement, pkg.version, process.arch)
    await fs.unlink(target)
    await fs.rmdir(mount)
    await fs.rmdir(path.dirname(target))
    await handoff(path.join(process.resourcesPath, 'PawUpdate'), [installed, replacement], signal)
  } catch (error) {
    await fs.rm(stage, { recursive: true, force: true })
    throw error
  }
}

async function install(target, pkg, signal) {
  if (process.platform === 'darwin') return installMac(target, pkg, signal)
  if (process.platform !== 'win32' || path.basename(process.execPath) !== 'PawShift.exe')
    throw Error('Unsupported installation')
  const helper = path.join(path.dirname(target), 'PawUpdate.exe')
  await fs.copyFile(path.join(process.resourcesPath, 'PawUpdate.exe'), helper, fs.constants.COPYFILE_EXCL)
  await handoff(helper, [target, pkg.sha256, process.execPath], signal)
}

module.exports = { install, clean, verifyApp, handoff }
