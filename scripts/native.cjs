const { execFileSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')
if (process.platform === 'darwin') {
  const output = path.resolve('native/pawinput.node')
  const source = path.resolve('native/input.m')
  const headers = require('node-api-headers').include_dir
  fs.mkdirSync(path.dirname(output), { recursive: true })
  execFileSync(
    'xcrun',
    [
      'clang',
      '-O2',
      '-arch',
      'arm64',
      '-arch',
      'x86_64',
      '-mmacosx-version-min=12.0',
      '-fobjc-arc',
      '-framework',
      'AppKit',
      '-bundle',
      '-undefined',
      'dynamic_lookup',
      '-framework',
      'ApplicationServices',
      '-I',
      headers,
      source,
      '-o',
      output
    ],
    { stdio: 'inherit' }
  )
  const photo = path.resolve('native/pawphoto')
  execFileSync(
    'xcrun',
    [
      'clang',
      '-O2',
      '-arch',
      'arm64',
      '-arch',
      'x86_64',
      '-mmacosx-version-min=12.0',
      '-fobjc-arc',
      '-framework',
      'Foundation',
      '-framework',
      'Vision',
      path.resolve('native/photo.m'),
      '-o',
      photo
    ],
    { stdio: 'inherit' }
  )
  execFileSync('codesign', ['--force', '--sign', '-', photo])
  execFileSync('codesign', ['--force', '--sign', '-', output], {
    stdio: 'inherit'
  })
}

if (process.platform === 'win32') require('./windows.cjs')
