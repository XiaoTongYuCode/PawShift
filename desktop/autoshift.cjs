const { execFile, spawn } = require('node:child_process')
const { createInterface } = require('node:readline')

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

const WINDOWS_SYSTEM_HOSTS = new Set([
  '',
  'system',
  'explorer.exe',
  'services.exe',
  'svchost.exe',
  'csrss.exe',
  'wininit.exe',
  'winlogon.exe',
  'smss.exe'
])

function stripExe(name) {
  return String(name || '').replace(/\.exe$/i, '')
}

function isSelfApp(info, selfPid = process.pid) {
  if (!info) return false
  if (Number.isInteger(info.pid) && info.pid === selfPid) return true
  const bid = String(info.bundleId || '').toLowerCase()
  const name = stripExe(info.name).toLowerCase()
  return bid.includes('pawshift') || name === 'pawshift'
}

function isTerminalApp(info) {
  if (!info) return false
  const bid = String(info.bundleId || '').toLowerCase()
  const name = stripExe(info.name).toLowerCase()
  if (TERMINAL_BUNDLES.has(bid)) return true
  return /\b(terminal|iterm2?|ghostty|warp|kitty|alacritty|wezterm|hyper|windowsterminal|wt|cmd|powershell|pwsh|conhost|openconsole|mintty|tabby|fluentterminal|cmder|conemu64?|rio)\b/i.test(
    name
  )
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
  if (
    bid.includes('anthropic.claude') ||
    /\bclaude\b/i.test(name) ||
    /[\\/]claude(\s+code)?\.(app|exe)\b/i.test(appPath) ||
    /[\\/]anthropicclaude[\\/]/i.test(appPath)
  )
    return 'dario'

  // Codex / OpenAI Codex app -> Sam
  if (bid.includes('openai.codex') || /\bcodex\b/i.test(joined)) return 'sam'

  return null
}

function matchCliCommand(args) {
  const text = String(args || '')
  if (!text) return null
  // Match executable basenames or node/cli invocations cleanly while avoiding false positives.
  if (
    /(?:^|[\s/\\"'])claude(?:-code)?(?:\.(?:exe|cmd|bat|ps1))?(?=$|[\s"'])/i.test(text) ||
    /@anthropic-ai[/\\]claude-code/i.test(text)
  )
    return 'dario'
  if (
    /(?:^|[\s/\\"'])codex(?:\.(?:exe|cmd|bat|ps1))?(?=$|[\s"'])/i.test(text) ||
    /@openai[/\\]codex/i.test(text)
  )
    return 'sam'
  if (/(?:^|[\s/\\"'])grok(?:-bot)?(?:\.(?:exe|cmd|bat|ps1))?(?=$|[\s"'])/i.test(text))
    return 'elon'
  if (
    /(?:^|[\s/\\"'])(?:agy|antigravity)(?:\.(?:exe|cmd|bat|ps1))?(?=$|[\s"'])/i.test(text)
  )
    return 'demis'
  return null
}

function matchWindowsProcesses(procs, rootPid) {
  if (!Array.isArray(procs) || !procs.length) return null
  const byPid = new Map()
  const byParent = new Map()
  for (const row of procs) {
    if (!row || !Number.isInteger(row.pid)) continue
    byPid.set(row.pid, row)
    if (Number.isInteger(row.ppid) && row.ppid !== row.pid) {
      let list = byParent.get(row.ppid)
      if (!list) byParent.set(row.ppid, (list = []))
      list.push(row)
    }
  }

  let ordered = procs
  if (Number.isInteger(rootPid) && rootPid > 0 && (byPid.has(rootPid) || byParent.has(rootPid))) {
    let startPid = rootPid
    const rootRow = byPid.get(rootPid)
    if (rootRow) {
      const rootName = String(rootRow.name || '').toLowerCase()
      if (rootName === 'conhost.exe' || rootName === 'openconsole.exe') {
        const parent = byPid.get(rootRow.ppid)
        if (parent && !WINDOWS_SYSTEM_HOSTS.has(String(parent.name || '').toLowerCase())) {
          startPid = parent.pid
        }
      }
    }
    const seen = new Set([startPid])
    const queue = [{ pid: startPid, depth: 0 }]
    const collected = []
    while (queue.length) {
      const cur = queue.shift()
      const row = byPid.get(cur.pid)
      if (row) collected.push({ row, depth: cur.depth })
      for (const child of byParent.get(cur.pid) || []) {
        if (seen.has(child.pid)) continue
        seen.add(child.pid)
        queue.push({ pid: child.pid, depth: cur.depth + 1 })
      }
    }
    if (collected.length) {
      collected.sort((a, b) => b.depth - a.depth || b.row.pid - a.row.pid)
      ordered = collected.map((item) => item.row)
    }
  }

  for (const proc of ordered) {
    const match = matchCliCommand(proc?.args) || matchCliCommand(proc?.name)
    if (match) return match
  }
  return null
}

function matchTerminalProcesses(psOutput, rootPid) {
  if (!psOutput) return null
  if (Array.isArray(psOutput)) return matchWindowsProcesses(psOutput, rootPid)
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

function createWindowsBridge({
  command = require('./fullscreen.cjs').helper(),
  args = ['--autoshift'],
  timeoutMs = 1500,
  retryDelayMs = 10000
} = {}) {
  let child = null
  let lines = null
  let closed = false
  let nextSpawnAt = 0
  let inflight = null
  const queue = []

  function teardown(backoff = false) {
    if (inflight) {
      const cur = inflight
      inflight = null
      clearTimeout(cur.timer)
      cur.resolve(cur.fallback)
    }
    while (queue.length) {
      const item = queue.shift()
      item.resolve(item.fallback)
    }
    if (lines) {
      lines.close()
      lines = null
    }
    if (child) {
      const proc = child
      child = null
      try {
        proc.stdin.end()
      } catch {}
      try {
        proc.kill()
      } catch {}
    }
    if (backoff) nextSpawnAt = Date.now() + retryDelayMs
  }

  function ensureStarted() {
    if (closed) return false
    if (child) return true
    if (Date.now() < nextSpawnAt) return false
    try {
      const proc = spawn(command, args, {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'ignore']
      })
      child = proc
      proc.stdin.on('error', () => {
        if (child === proc) teardown(true)
      })
      proc.on('error', () => {
        if (child === proc) teardown(true)
      })
      proc.on('exit', () => {
        if (child === proc) teardown(true)
      })
      lines = createInterface({ input: proc.stdout })
      lines.on('line', (line) => {
        if (!inflight) return
        const cur = inflight
        inflight = null
        clearTimeout(cur.timer)
        try {
          cur.resolve(JSON.parse(line))
        } catch {
          cur.resolve(cur.fallback)
        }
        pump()
      })
      return true
    } catch {
      nextSpawnAt = Date.now() + retryDelayMs
      return false
    }
  }

  function pump() {
    if (closed || inflight || !queue.length) return
    if (!ensureStarted()) {
      while (queue.length) {
        const item = queue.shift()
        item.resolve(item.fallback)
      }
      return
    }
    const item = queue.shift()
    inflight = {
      ...item,
      timer: setTimeout(() => {
        if (inflight?.resolve === item.resolve) {
          teardown(false)
        }
      }, timeoutMs)
    }
    try {
      child.stdin.write(item.request + '\n')
    } catch {
      teardown(true)
    }
  }

  function send(request, fallback) {
    if (closed) return Promise.resolve(fallback)
    return new Promise((resolve) => {
      queue.push({ request, fallback, resolve })
      pump()
    })
  }

  return {
    frontmost: () => send('frontmost', null),
    processes: (pid) =>
      Number.isInteger(pid) && pid > 0
        ? send(`procs ${pid}`, [])
        : Promise.resolve([]),
    close() {
      closed = true
      teardown(false)
    }
  }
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
  readFrontmost,
  readProcesses,
  selfPid = process.pid,
  intervalMs = 900,
  debounceMs = 600
}) {
  const winBridge =
    process.platform === 'win32' && (!readFrontmost || !readProcesses)
      ? createWindowsBridge()
      : null
  const getFrontmost =
    readFrontmost ||
    (winBridge ? () => winBridge.frontmost() : defaultFrontmostReader())
  const getProcesses =
    readProcesses ||
    (winBridge
      ? (pid) => winBridge.processes(pid)
      : process.platform === 'darwin'
        ? readDarwinProcesses
        : async () => '')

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
      const info = await getFrontmost()
      if (stopped || !info || isSelfApp(info, selfPid)) return
      let target = matchFrontmostApp(info)
      if (!target && isTerminalApp(info)) {
        const psOut = await getProcesses(info.pid)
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
    winBridge?.close()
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
  createWindowsBridge,
  watch
}
