const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const path = require('node:path')
const helper = () =>
  path
    .join(__dirname, '../native/window.exe')
    .replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep)
function watch(paths, update) {
  if (!paths.length) return () => {}
  if (process.platform === 'darwin') {
    const native = require('../native/pawinput.node')
    const check = () => update(paths.includes(native.fullscreenApp()))
    const timer = setInterval(check, 1100)
    check()
    return () => clearInterval(timer)
  }
  const child = spawn(helper(), paths, {
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'ignore']
  })
  const lines = createInterface({ input: child.stdout })
  let watching = true
  lines.on('line', (v) => {
    if (watching) update(v.trim() === '1')
  })
  child.on('error', () => {
    if (watching) update(false)
  })
  child.on('exit', () => {
    if (watching) update(false)
  })
  return () => {
    watching = false
    lines.close()
    child.stdin.end()
    child.kill()
  }
}
module.exports = { watch, helper }
