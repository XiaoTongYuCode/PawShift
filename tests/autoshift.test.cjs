const test = require('node:test'),
  assert = require('node:assert/strict')
const {
  isSelfApp,
  isTerminalApp,
  matchFrontmostApp,
  matchCliCommand,
  matchTerminalProcesses,
  createWindowsBridge,
  watch
} = require('../desktop/autoshift.cjs')

test('frontmost AI applications map to their corresponding AI cats', () => {
  assert.equal(
    matchFrontmostApp({ bundleId: 'com.openai.codex', name: 'ChatGPT', path: '/Applications/ChatGPT.app' }),
    'sam'
  )
  assert.equal(
    matchFrontmostApp({ bundleId: 'com.openai.codex.desktop', name: 'Codex', path: '/Applications/Codex.app' }),
    'sam'
  )
  assert.equal(
    matchFrontmostApp({ bundleId: 'com.google.antigravity', name: 'Antigravity', path: '/Applications/Antigravity.app' }),
    'demis'
  )
  assert.equal(
    matchFrontmostApp({ bundleId: 'com.google.antigravity-ide', name: 'Antigravity IDE', path: '/Applications/Antigravity IDE.app' }),
    'demis'
  )
  assert.equal(
    matchFrontmostApp({ bundleId: 'com.xai.grokbot', name: 'Grok Bot', path: '/Applications/Grok Bot.app' }),
    'elon'
  )
  assert.equal(
    matchFrontmostApp({ bundleId: 'com.anthropic.claudefordesktop', name: 'Claude', path: '/Applications/Claude.app' }),
    'dario'
  )
  assert.equal(
    matchFrontmostApp({ bundleId: 'com.apple.finder', name: 'Finder', path: '/System/Library/CoreServices/Finder.app' }),
    null
  )
})

test('Windows frontmost AI applications and self app detection work with .exe paths', () => {
  assert.equal(
    isSelfApp({ name: 'PawShift', path: 'C:\\Program Files\\PawShift\\PawShift.exe', pid: 999 }, 1),
    true
  )
  assert.equal(
    isSelfApp({ name: 'PawShift.exe', path: 'C:\\Program Files\\PawShift\\PawShift.exe', pid: 999 }, 1),
    true
  )
  assert.equal(
    matchFrontmostApp({
      name: 'Claude',
      path: 'C:\\Users\\alice\\AppData\\Local\\AnthropicClaude\\app-0.9.1\\Claude.exe'
    }),
    'dario'
  )
  assert.equal(
    matchFrontmostApp({
      name: 'app',
      path: 'C:\\Users\\alice\\AppData\\Local\\AnthropicClaude\\app-0.9.1\\app.exe'
    }),
    'dario'
  )
  assert.equal(
    matchFrontmostApp({
      name: 'Antigravity',
      path: 'C:\\Users\\alice\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe'
    }),
    'demis'
  )
  assert.equal(
    matchFrontmostApp({
      name: 'Codex',
      path: 'C:\\Users\\alice\\AppData\\Local\\Programs\\Codex\\Codex.exe'
    }),
    'sam'
  )
  assert.equal(
    matchFrontmostApp({
      name: 'Grok Bot',
      path: 'C:\\Program Files\\Grok\\Grok Bot.exe'
    }),
    'elon'
  )
  assert.equal(
    matchFrontmostApp({
      name: 'explorer',
      path: 'C:\\Windows\\explorer.exe'
    }),
    null
  )
  assert.equal(
    matchFrontmostApp({
      name: 'notepad',
      path: 'C:\\Users\\claude\\Documents\\notepad.exe'
    }),
    null
  )
})

test('terminal CLI detection identifies Claude Code, Codex, Grok, and Antigravity CLIs', () => {
  assert.equal(isTerminalApp({ bundleId: 'com.apple.Terminal', name: 'Terminal' }), true)
  assert.equal(isTerminalApp({ bundleId: 'com.mitchellh.ghostty', name: 'Ghostty' }), true)
  assert.equal(isTerminalApp({ bundleId: 'com.apple.finder', name: 'Finder' }), false)

  assert.equal(matchCliCommand('/usr/local/bin/claude --resume'), 'dario')
  assert.equal(matchCliCommand('node /opt/homebrew/lib/node_modules/@openai/codex/bin/codex.js'), 'sam')
  assert.equal(matchCliCommand('grok-bot --interactive'), 'elon')
  assert.equal(matchCliCommand('/usr/local/bin/agy chat'), 'demis')
  assert.equal(matchCliCommand('vim README.md'), null)

  const psSample = [
    '100 1 S /Applications/iTerm.app/Contents/MacOS/iTerm2',
    '101 100 Ss -zsh',
    '102 101 S+ node /usr/local/bin/claude',
    '200 1 S /usr/bin/other',
    '201 200 S+ codex'
  ].join('\n')
  // Prefers descendant of active terminal PID 100 (claude -> dario), ignoring unrelated PID 200.
  assert.equal(matchTerminalProcesses(psSample, 100), 'dario')
  assert.equal(matchTerminalProcesses(psSample, 200), 'sam')
})

test('Windows terminal and CLI detection handles Windows terminals, quotes, extensions, and conhost', () => {
  for (const name of [
    'WindowsTerminal',
    'WindowsTerminal.exe',
    'pwsh',
    'powershell.exe',
    'cmd.exe',
    'conhost.exe',
    'mintty.exe',
    'wezterm-gui.exe',
    'alacritty.exe'
  ]) {
    assert.equal(isTerminalApp({ name }), true, `expected ${name} to be a terminal`)
  }
  assert.equal(isTerminalApp({ name: 'explorer.exe' }), false)
  assert.equal(isTerminalApp({ name: 'notepad.exe' }), false)

  assert.equal(
    matchCliCommand('"C:\\Users\\alice\\AppData\\Roaming\\npm\\claude.cmd" --resume'),
    'dario'
  )
  assert.equal(
    matchCliCommand(
      '"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\alice\\AppData\\Roaming\\npm\\node_modules\\@anthropic-ai\\claude-code\\cli.js"'
    ),
    'dario'
  )
  assert.equal(
    matchCliCommand(
      '"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\alice\\AppData\\Roaming\\npm\\node_modules\\@openai\\codex\\bin\\codex.js"'
    ),
    'sam'
  )
  assert.equal(matchCliCommand('C:\\tools\\grok-bot.exe --interactive'), 'elon')
  assert.equal(
    matchCliCommand('"C:\\Users\\alice\\AppData\\Local\\Programs\\Antigravity\\bin\\agy.cmd" chat'),
    'demis'
  )
  assert.equal(matchCliCommand('notepad.exe claude.md'), null)
  assert.equal(matchCliCommand('code C:\\Users\\claude\\project'), null)
  assert.equal(matchCliCommand('vim codex.txt'), null)

  const winProcs = [
    { pid: 100, ppid: 50, name: 'WindowsTerminal.exe', args: 'WindowsTerminal.exe' },
    { pid: 101, ppid: 100, name: 'pwsh.exe', args: 'pwsh.exe -NoLogo' },
    {
      pid: 102,
      ppid: 101,
      name: 'node.exe',
      args: '"C:\\Program Files\\nodejs\\node.exe" "C:\\Users\\alice\\AppData\\Roaming\\npm\\node_modules\\@anthropic-ai\\claude-code\\cli.js"'
    },
    { pid: 200, ppid: 50, name: 'cmd.exe', args: 'C:\\Windows\\System32\\cmd.exe' },
    { pid: 205, ppid: 200, name: 'conhost.exe', args: 'conhost.exe 0x4' },
    { pid: 210, ppid: 200, name: 'codex.exe', args: '' }
  ]
  assert.equal(matchTerminalProcesses(winProcs, 100), 'dario')
  // conhost.exe foreground window traverses via parent cmd.exe to find sibling codex.exe.
  assert.equal(matchTerminalProcesses(winProcs, 205), 'sam')
})

test('Windows helper bridge speaks the line protocol cleanly and recovers on exit', async () => {
  const mockScript = `
    const rl = require('node:readline').createInterface({ input: process.stdin });
    let count = 0;
    rl.on('line', (line) => {
      if (line === 'frontmost') {
        count++;
        if (count === 1) {
          console.log(JSON.stringify({ pid: 300, name: 'WindowsTerminal', path: 'C:\\\\WindowsTerminal.exe' }));
        } else {
          console.log(JSON.stringify({ pid: 400, name: 'Antigravity', path: 'C:\\\\Antigravity.exe' }));
        }
      } else if (line === 'procs 300') {
        console.log(JSON.stringify([
          { pid: 300, ppid: 1, name: 'WindowsTerminal.exe', args: 'WindowsTerminal.exe' },
          { pid: 301, ppid: 300, name: 'pwsh.exe', args: 'pwsh.exe' },
          { pid: 302, ppid: 301, name: 'claude.exe', args: 'C:\\\\Users\\\\a\\\\.local\\\\bin\\\\claude.exe' }
        ]));
      } else {
        console.log('null');
      }
    });
  `
  const bridge = createWindowsBridge({
    command: process.execPath,
    args: ['-e', mockScript],
    timeoutMs: 1000
  })
  try {
    const first = await bridge.frontmost()
    assert.deepEqual(first, {
      pid: 300,
      name: 'WindowsTerminal',
      path: 'C:\\WindowsTerminal.exe'
    })
    const procs = await bridge.processes(300)
    assert.equal(matchTerminalProcesses(procs, 300), 'dario')
    const second = await bridge.frontmost()
    assert.equal(matchFrontmostApp(second), 'demis')
  } finally {
    bridge.close()
  }
  assert.equal(await bridge.frontmost(), null)

  // Missing helper binary falls back gracefully without throwing.
  const broken = createWindowsBridge({
    command: 'nonexistent-pawshift-helper-binary-xyz',
    args: ['--autoshift'],
    timeoutMs: 300
  })
  try {
    assert.equal(await broken.frontmost(), null)
    assert.deepEqual(await broken.processes(100), [])
  } finally {
    broken.close()
  }
})

test('watcher switches into AI apps, ignores PawShift itself, and returns null when leaving', async () => {
  assert.equal(isSelfApp({ bundleId: 'com.pawshift.app', name: 'PawShift', pid: 999 }, 1), true)
  assert.equal(isSelfApp({ bundleId: 'com.apple.finder', name: 'Finder', pid: 1 }, 1), true)

  const frames = [
    { bundleId: 'com.google.antigravity', name: 'Antigravity', pid: 10 },
    { bundleId: 'com.pawshift.app', name: 'PawShift', pid: 1 }, // ignored: must NOT revert!
    { bundleId: 'com.anthropic.claudefordesktop', name: 'Claude', pid: 20 },
    { bundleId: 'com.xai.grok', name: 'Grok Bot', pid: 30 },
    { bundleId: 'com.apple.finder', name: 'Finder', pid: 40 } // left AI apps -> null!
  ]
  let idx = 0
  const events = []
  const stop = watch({
    readFrontmost: () => frames[Math.min(idx, frames.length - 1)],
    readProcesses: async () => '',
    selfPid: 1,
    intervalMs: 20,
    debounceMs: 25,
    onMatch: (t) => events.push(t)
  })
  try {
    await new Promise((r) => setTimeout(r, 70)) // Antigravity -> demis
    idx = 1
    await new Promise((r) => setTimeout(r, 70)) // PawShift -> ignored
    idx = 2
    await new Promise((r) => setTimeout(r, 70)) // Claude -> dario
    idx = 3
    await new Promise((r) => setTimeout(r, 70)) // Grok -> elon
    idx = 4
    await new Promise((r) => setTimeout(r, 70)) // Finder -> null (return to normal cat)
  } finally {
    stop()
  }
  assert.deepEqual(events, ['demis', 'dario', 'elon', null])
})
