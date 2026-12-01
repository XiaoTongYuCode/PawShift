const fs = require('node:fs'),
  path = require('node:path')
const { execFileSync } = require('node:child_process')
async function main() {
  const platform = process.argv[2] || process.platform,
    arch = process.argv[3] || process.arch
  if (platform === 'darwin') require('./native.cjs')
  if (platform === 'win32') require('./windows.cjs')
  const { packager } = await import('@electron/packager')
  const [dir] = await packager({
    dir: '.',
    out: 'dist',
    name: 'PawShift',
    platform,
    arch,
    appBundleId: 'studio.pawshift.companion',
    appCategoryType: 'public.app-category.entertainment',
    icon: path.resolve(
      'assets',
      platform === 'win32' ? 'icon.ico' : 'icon.icns'
    ),
    overwrite: true,
    asar: { unpack: '**/*.{node,exe}' },
    prune: true,
    osxSign: false,
    ignore: [
      /^\/(?:\.git|dist|scripts|tests|docs|\.github)(?:\/|$)/,
      /^\/native\/.*\.(m|go)$/,
      /^\/assets\/(?:icon\.icns|icon\.ico)$/
    ],
    extendInfo: {
      LSUIElement: true,
      NSInputMonitoringUsageDescription:
        'PawShift uses keyboard and mouse activity to animate your desktop cat.'
    }
  })
  if (platform === 'darwin') {
    const bundle = path.join(dir, 'PawShift.app')
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', bundle], {
      stdio: 'inherit'
    })
    execFileSync('codesign', ['--verify', '--deep', '--strict', bundle])
  }
  console.log(dir)
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
