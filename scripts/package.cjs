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
    asar: { unpack: '**/{*.node,*.exe,pawphoto}' },
    prune: true,
    osxSign: false,
    ignore: [
      /^\/(?:\.git|dist|scripts|tests|docs|\.github)(?:\/|$)/,
      /^\/native\/companion(?:\/|$)/,
      /^\/native\/.*\.(m|go)$/,
      /^\/assets\/(?:icon\.icns|icon\.ico)$/
    ],
    extendInfo: {
      LSUIElement: true,
      CFBundleDisplayName: 'PawShift',
      NSInputMonitoringUsageDescription:
        'PawShift uses keyboard and mouse activity to animate your desktop cat.'
    }
  })
  // Keep the notice readable outside app.asar and include it before signing.
  const resources = platform === 'darwin'
    ? path.join(dir, 'PawShift.app', 'Contents', 'Resources')
    : path.join(dir, 'resources')
  fs.copyFileSync(path.resolve('LICENSE'), path.join(resources, 'PawShift-LICENSE.txt'))
  if (platform === 'darwin') {
    const bundle = path.join(dir, 'PawShift.app')
    execFileSync('xcrun', ['clang', '-O2', '-arch', arch === 'arm64' ? 'arm64' : 'x86_64',
      '-mmacosx-version-min=13.0', '-fobjc-arc', '-framework', 'Foundation',
      'native/update.m', '-o', path.join(resources, 'PawUpdate')], { stdio: 'inherit' })
    fs.copyFileSync(path.resolve('desktop/import-pet.sh'),path.join(resources,'import-pet.sh'))
    execFileSync('/bin/bash', ['scripts/companion.sh', arch, resources], { stdio: 'inherit' })
    for (const [locale, usage] of [
      [
        'en',
        'PawShift uses keyboard and mouse activity to animate your desktop cat.'
      ],
      ['zh_CN', 'PawShift 使用键盘和鼠标动作驱动桌面猫咪动画。'],
      ['zh_TW', 'PawShift 使用鍵盤和滑鼠動作驅動桌面貓咪動畫。']
    ]) {
      const dir = path.join(bundle, 'Contents', 'Resources', locale + '.lproj')
      fs.mkdirSync(dir, { recursive: true })
      fs.writeFileSync(
        path.join(dir, 'InfoPlist.strings'),
        '"NSInputMonitoringUsageDescription" = "' + usage + '";\n'
      )
    }
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', bundle], {
      stdio: 'inherit'
    })
    execFileSync('codesign', ['--verify', '--deep', '--strict', bundle])
  }
  if (platform === 'win32') {
    execFileSync('go', ['build', '-trimpath', '-ldflags', '-s -w -H windowsgui',
      '-o', path.join(resources, 'PawUpdate.exe'), 'native/update_windows.go'], {
      env: { ...process.env, GOOS: 'windows', GOARCH: 'amd64', CGO_ENABLED: '0' },
      stdio: 'inherit'
    })
    const version = require('../package.json').version
    fs.writeFileSync(path.join(dir, '..', 'version.iss'), '#define PawVersion "' + version + '"\n')
  }
  console.log(dir)
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
