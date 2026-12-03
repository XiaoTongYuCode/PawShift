const path = require('node:path')
const settingsURL =
  'x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent'
const size = { width: 272, height: 240 }

function guideBounds(anchor, area, attached) {
  const gap = 10
  const width = Math.min(size.width, area.width),
    height = Math.min(size.height, area.height)
  const fit = (v, origin, span, extent) =>
    Math.round(Math.max(origin, Math.min(v, origin + span - extent)))
  let x = anchor.x + (anchor.width - width) / 2
  let y = anchor.y + (anchor.height - height) / 2
  if (attached) {
    const right = anchor.x + anchor.width + gap,
      left = anchor.x - width - gap
    // On compact displays keep the switches in the right column reachable.
    x =
      right + width <= area.x + area.width
        ? right
        : left >= area.x
          ? left
          : area.x
    y = anchor.y + Math.min(58, Math.max(0, (anchor.height - height) / 2))
  }
  return {
    x: fit(x, area.x, area.width, width),
    y: fit(y, area.y, area.height, height),
    width,
    height
  }
}

function permissionListSide(anchor, card) {
  // Input Monitoring lists applications in the right pane of System Settings.
  return anchor.x + anchor.width * 0.7 < card.x + card.width / 2
    ? 'left'
    : 'right'
}

function createPermissionGuide({
  parent,
  getState,
  refresh,
  request,
  settingsWindow,
  guard,
  restart
}) {
  const {
    app,
    BrowserWindow,
    ipcMain,
    nativeImage,
    screen,
    shell
  } = require('electron')
  const base = path.resolve(__dirname, '..')
  const bundle = path.resolve(app.getPath('exe'), '../../..')
  const appName = path.basename(bundle, '.app')
  let win,
    timer,
    dismiss,
    stage,
    connecting,
    startOnClick,
    attached,
    loaded,
    lastGranted,
    opening,
    failed,
    checked,
    listSide,
    asked = false
  const icon = nativeImage
    .createFromPath(path.join(base, 'assets/icon.png'))
    .resize({ width: 64, height: 64 })
  function state() {
    const s = getState()
    return {
      stage,
      failed,
      connecting,
      checked,
      listSide,
      allowed: s.allowed,
      active: s.active,
      lang: s.lang,
      reducedMotion: s.prefs.reducedMotion,
      appName
    }
  }
  function notify() {
    if (loaded && win) win.webContents.send('permission:changed', state())
  }
  function position(anchor, dock) {
    const area = screen.getDisplayMatching(anchor).workArea
    const next = guideBounds(anchor, area, dock),
      old = win.getBounds()
    const side = dock ? permissionListSide(anchor, next) : null
    if (side !== listSide) {
      listSide = side
      notify()
    }
    if (Object.keys(next).some((k) => next[k] !== old[k])) win.setBounds(next)
  }
  function center() {
    position(
      parent()?.getBounds() ||
        screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea,
      false
    )
  }
  function granted() {
    const s = getState()
    stage =
      connecting &&
      !s.active &&
      s.prefs.sync &&
      !s.prefs.paused &&
      !s.hidden &&
      !s.quiet
        ? 'restart'
        : 'granted'
    failed = false
    clearTimeout(dismiss)
    if (loaded) {
      win.showInactive()
      notify()
    }
    if (connecting && stage === 'granted')
      dismiss = setTimeout(() => win?.close(), 2200)
  }
  function tick() {
    if (!win || !loaded) return
    const s = getState()
    if (s.allowed !== lastGranted) {
      lastGranted = s.allowed
      refresh()
      if (s.allowed && (connecting || stage === 'intro')) {
        granted()
        return
      }
      if (!s.allowed && ['restart', 'granted'].includes(stage)) {
        clearTimeout(dismiss)
        stage = 'intro'
      }
      notify()
    }
    if (stage !== 'settings') return
    const system = settingsWindow()
    if (
      system.bounds &&
      (system.front === 'settings' ||
        (system.front === 'self' && win.isFocused()))
    ) {
      position(system.bounds, true)
      attached = true
      if (!win.isVisible()) win.showInactive()
    } else if ((attached || system.front === 'other') && win.isVisible()) {
      win.hide()
    }
  }
  function show(wantsConnection, openSettings = false) {
    startOnClick = null
    clearTimeout(dismiss)
    connecting = wantsConnection
    lastGranted = getState().allowed
    stage = lastGranted ? (connecting ? 'restart' : 'granted') : 'intro'
    failed = false
    checked = false
    attached = false
    if (win) {
      win.setAlwaysOnTop(false)
      win.setVisibleOnAllWorkspaces(false)
      center()
      win.show()
      notify()
      if (openSettings) void openSystemSettings()
      return
    }
    win = new BrowserWindow({
      ...size,
      title: 'PawShift',
      type: 'panel',
      frame: false,
      transparent: true,
      vibrancy: 'under-window',
      visualEffectState: 'active',
      show: false,
      resizable: false,
      acceptFirstMouse: true,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: false,
      backgroundColor: '#00000000',
      roundedCorners: true,
      webPreferences: {
        preload: path.join(__dirname, 'permission-preload.cjs'),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        spellcheck: false
      }
    })
    guard(win)
    center()
    const current = win
    win.once('ready-to-show', () => {
      if (win === current) {
        loaded = true
        notify()
        win.show()
        if (openSettings) void openSystemSettings()
      }
    })
    win.on('closed', () => {
      clearInterval(timer)
      clearTimeout(dismiss)
      win = null
      loaded = false
      opening = false
    })
    win.loadFile(path.join(base, 'ui/permission.html'))
    timer = setInterval(tick, 240)
    timer.unref()
  }
  function trusted(e) {
    return (
      win &&
      !win.isDestroyed() &&
      e.sender === win.webContents &&
      e.senderFrame === win.webContents.mainFrame
    )
  }
  ipcMain.handle('permission:read', (e) => (trusted(e) ? state() : null))
  ipcMain.handle('permission:action', async (e, action) => {
    if (!trusted(e)) return
    if (action === 'close') {
      win.close()
      return
    }
    if (action === 'check' && stage === 'settings') {
      checked = true
      refresh()
      lastGranted = getState().allowed
      if (lastGranted) granted()
      else notify()
      return
    }
    if (action === 'reveal') {
      shell.showItemInFolder(bundle)
      return
    }
    if (
      action === 'restart' &&
      ['settings', 'restart'].includes(stage) &&
      connecting
    ) {
      restart()
      return
    }
    if (action === 'settings') {
      if (startOnClick && stage === 'intro') {
        startOnClick()
        startOnClick = null
        connecting = true
      }
      return openSystemSettings()
    }
  })
  async function openSystemSettings() {
    if (opening || !win) return
    opening = true
    const current = win
    try {
      clearTimeout(dismiss)
      stage = 'settings'
      failed = false
      notify()
      win.setAlwaysOnTop(true, 'floating')
      win.setVisibleOnAllWorkspaces(true, {
        visibleOnFullScreen: true,
        skipTransformProcessType: true
      })
      if (connecting && !asked && !getState().allowed) {
        asked = true
        request()
      }
      if (win !== current) return
      await shell.openExternal(settingsURL)
      if (win === current) tick()
    } catch {
      if (win === current) {
        failed = true
        stage = 'intro'
        attached = false
        win.setAlwaysOnTop(false)
        win.setVisibleOnAllWorkspaces(false)
        center()
        notify()
        win.show()
      }
    } finally {
      if (win === current) opening = false
    }
  }
  ipcMain.on('permission:drag', (e) => {
    if (trusted(e) && stage === 'settings')
      e.sender.startDrag({
        file: bundle,
        icon
      })
  })
  function offerSetup(onConnect) {
    if (win || getState().allowed) return
    show(false)
    startOnClick = onConnect
  }
  return { show, offerSetup, refreshLanguage: notify, close: () => win?.close() }
}
module.exports = { createPermissionGuide, guideBounds, permissionListSide }
