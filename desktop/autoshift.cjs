const { execFile } = require('node:child_process')

const AI_CEO_CATS = Object.freeze(['sam', 'dario', 'elon', 'demis'])
const AI_CEO_SET = new Set(AI_CEO_CATS)

const TERMINAL_BUNDLES = new Set([
  'com.apple.terminal',
  'com.googlecode.iterm2',
  'dev.warp.warp-stable',
  'dev.warp.warp-preview',
  'com.mitchellh.ghostty',
  'net.kovidgoyal.kitty',
  'org.alacritty',
  'com.github.wez.wezterm',
  'co.zeit.hyper',
  'com.panic.prompt'
])

function isSelfApp(info, selfPid = process.pid) {
  if (!info) return false
  if (Number.isInteger(info.pid) && info.pid === selfPid) return true
  const bid = String(info.bundleId || '').toLowerCase()
  const name = String(info.name || '').toLowerCase()
  return bid.includes('pawshift') || name === 'pawshift'
}

function isTerminalApp(info) {
  if (!info) return false
  const bid = String(info.bundleId || '').toLowerCase()
  const name = String(info.name || '').toLowerCase()
  if (TERMINAL_BUNDLES.has(bid)) return true
  return /\b(terminal|iterm2?|ghostty|warp|kitty|alacritty|wezterm|hyper)\b/i.test(name)
}

function matchFrontmostApp(info) {
  if (!info) return null
  const bid = String(info.bundleId || '').toLowerCase()
  const name = String(info.name || '')
  const appPath = String(info.path || '')
  const joined = `${bid} ${name} ${appPath}`

  // Antigravity -> Demis
  if (bid.includes('antigravity') || /\bantigravity\b/i.test(joined)) return 'demis'

  // Grok Bot / Grok app -> Elon
  if (bid.includes('grok') || bid.includes('xai') || /\bgrok\b/i.test(joined)) return 'elon'

  // Claude / Claude Code desktop -> Dario
  if (bid.includes('anthropic.claude') || /\bclaude\b/i.test(name) || /\/claude(\s+code)?\.app/i.test(appPath))
    return 'dario'

  // Codex / OpenAI Codex app -> Sam
  if (bid.includes('openai.codex') || /\bcodex\b/i.test(joined)) return 'sam'

  return null
}

function matchCliCommand(args) {
  const text = String(args || '')
  if (!text) return null
  // Match executable basenames or node/cli invocations cleanly while avoiding false positives.
  if (/(?:^|[\s/])claude(?:\s|$|-code\b)/i.test(text) || /@anthropic-ai\/claude-code/i.test(text))
    return 'dario'
  if (/(?:^|[\s/])codex(?:\s|$)/i.test(text) || /@openai\/codex/i.test(text))
    return 'sam'
  if (/(?:^|[\s/])grok(?:\s|$|-bot\b)/i.test(text))
    return 'elon'
  if (/(?:^|[\s/])(?:agy|antigravity)(?:\s|$)/i.test(text))
    return 'demis'
  return null
}

function matchTerminalProcesses(psOutput, rootPid) {
  if (!psOutput) return null
  const rows = []
  for (const raw of String(psOutput).split('\n')) {
    const m = raw.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s+(.+)$/)
    if (!m) continue
    rows.push({
      pid: Number(m[1]),
      ppid: Number(m[2]),
      stat: m[3],
      args: m[4]
    })
  }
  const byParent = new Map()
  for (const row of rows) {
    let list = byParent.get(row.ppid)
    if (!list) byParent.set(row.ppid, (list = []))
    list.push(row)
  }
  const collectDescendants = (startPid) => {
    const out = []
    const queue = [startPid]
    const seen = new Set(queue)
    while (queue.length) {
      const cur = queue.shift()
      for (const child of byParent.get(cur) || []) {
        if (seen.has(child.pid)) continue
        seen.add(child.pid)
        out.push(child)
        queue.push(child.pid)
      }
    }
    return out
  }
  const candidates = Number.isInteger(rootPid) && rootPid > 0
    ? collectDescendants(rootPid)
    : rows
  // Prefer foreground process-group processes (stat includes '+') first.
  const ordered = [
    ...candidates.filter((r) => r.stat.includes('+')),
    ...candidates.filter((r) => !r.stat.includes('+'))
  ]
  for (const proc of ordered) {
    const match = matchCliCommand(proc.args)
    if (match) return match
  }
  return null
}

function readDarwinProcesses() {
  return new Promise((resolve) => {
    execFile('ps', ['-axo', 'pid=,ppid=,stat=,args='], { timeout: 900, maxBuffer: 2 * 1024 * 1024 }, (err, stdout) => {
      resolve(err ? '' : String(stdout || ''))
    })
  })
}

function defaultFrontmostReader() {
  if (process.platform === 'darwin') {
    try {
      const native = require('../native/pawinput.node')
      if (typeof native.frontmostApp === 'function')
        return () => native.frontmostApp()
    } catch {}
  }
  return () => null
}

function watch({
  onMatch,
  readFrontmost = defaultFrontmostReader(),
  readProcesses = process.platform === 'darwin' ? readDarwinProcesses : async () => '',
  selfPid = process.pid,
  intervalMs = 900,
  debounceMs = 600
}) {
  let stopped = false
  let checking = false
  let pendingTarget
  let pendingTimer = null
  let emittedTarget

  function schedule(target) {
    if (stopped) return
    if (target === emittedTarget) {
      if (pendingTimer) {
        clearTimeout(pendingTimer)
        pendingTimer = null
        pendingTarget = undefined
      }
      return
    }
    if (target === pendingTarget && pendingTimer) return
    if (pendingTimer) clearTimeout(pendingTimer)
    pendingTarget = target
    pendingTimer = setTimeout(() => {
      pendingTimer = null
      pendingTarget = undefined
      if (stopped || target === emittedTarget) return
      emittedTarget = target
      onMatch(target)
    }, debounceMs)
  }

  async function poll() {
    if (stopped || checking) return
    checking = true
    try {
      const info = await readFrontmost()
      if (stopped || !info || isSelfApp(info, selfPid)) return
      let target = matchFrontmostApp(info)
      if (!target && isTerminalApp(info)) {
        const psOut = await readProcesses()
        if (stopped) return
        target = matchTerminalProcesses(psOut, info.pid)
      }
      schedule(target)
    } catch {
      // Ignore transient OS polling errors.
    } finally {
      checking = false
    }
  }

  const timer = setInterval(poll, intervalMs)
  poll()

  return () => {
    stopped = true
    clearInterval(timer)
    if (pendingTimer) clearTimeout(pendingTimer)
  }
}

module.exports = {
  AI_CEO_CATS,
  AI_CEO_SET,
  isSelfApp,
  isTerminalApp,
  matchFrontmostApp,
  matchCliCommand,
  matchTerminalProcesses,
  watch
}
