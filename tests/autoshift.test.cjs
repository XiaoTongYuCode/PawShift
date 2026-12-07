const test = require('node:test'),
  assert = require('node:assert/strict')
const {
  isSelfApp,
  isTerminalApp,
  matchFrontmostApp,
  matchCliCommand,
  matchTerminalProcesses,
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
    await new Promise((r) => setTimeout(r, 70)) // Grok Bot -> elon
    idx = 4
    await new Promise((r) => setTimeout(r, 70)) // Finder -> null (return to normal cat)
  } finally {
    stop()
  }
  assert.deepEqual(events, ['demis', 'dario', 'elon', null])
})
