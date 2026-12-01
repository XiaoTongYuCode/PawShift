const { execFileSync } = require('node:child_process')
execFileSync(
  'go',
  [
    'build',
    '-trimpath',
    '-ldflags',
    '-s -w',
    '-o',
    'native/window.exe',
    'native/window_windows.go'
  ],
  {
    env: { ...process.env, GOOS: 'windows', GOARCH: 'amd64', CGO_ENABLED: '0' },
    stdio: 'inherit'
  }
)
