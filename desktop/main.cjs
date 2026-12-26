const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  nativeImage,
  ipcMain,
  screen,
  shell,
  dialog,
  powerMonitor,
  session
} = require('electron')
const CursorSkins = require('../ui/cursor-skins.js')
const PetCreator = require('../ui/pet-creator.js')
const fs = require('node:fs'),
  path = require('node:path')
const {
  normalize,
  preferences,
  petFrame,
  positionPet,
  systemLanguage
} = require('./model.cjs')
const { createInput } = require('./input.cjs')
const autoshift = require('./autoshift.cjs')
const skins = require('../ui/skins.js')
const base = path.join(__dirname, '..')
app.setName('PawShift')
// On macOS the first animated vector clips can stall accelerated 2D raster.
// Keep window compositing accelerated while rasterizing these small canvases in software.
if (process.platform === 'darwin')
  app.commandLine.appendSwitch('disable-accelerated-2d-canvas')
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')
if (process.env.PAWSHIFT_TEST_PROFILE)
  app.setPath('userData', path.resolve(process.env.PAWSHIFT_TEST_PROFILE))
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  run()
}
function run() {
  let pet,
    panel,
    permission,
    tray,
    input,
    config,
    filename,
    location,
    placement,
    hidden = false,
    locked = false,
    closing = false,
    drag,
    persistTimer,
    menu,
    ready = false
  const pending = new Set(),
    extras = Object.create(null)
  const expelled = new Set()
  const roster = () => skins.roster({ skins: extras, expelled: [...expelled] })
  let stopPetImports = () => {},
    stopWatching = () => {},
    stopAutoShift = () => {},
    normalCat = 'maple',
    autoShiftPending = false,
    quiet = false
  function watchApps() {
    stopWatching()
    quiet = false
    stopWatching = require('./fullscreen.cjs').watch(
      config.quietApps,
      (value) => {
        if (value === quiet) return
        quiet = value
        visibility()
      }
    )
    visibility()
  }
  function watchAutoShift() {
    stopAutoShift()
    stopAutoShift = () => {}
    if (!config.typingCat || !config.autoShift) return
    stopAutoShift = autoshift.watch({
      onMatch: (target) => {
        if (closing || !ready || !config.typingCat || !config.autoShift) return
        if (target) {
          if (!Object.hasOwn(roster(), target)) return
          if (!autoshift.AI_CEO_SET.has(config.cat)) normalCat = config.cat
          if (config.cat === target) return
          autoShiftPending = true
          try {
            setPref('cat', target)
          } finally {
            autoShiftPending = false
          }
        } else if (autoshift.AI_CEO_SET.has(config.cat)) {
          const activeRoster = roster()
          const back = Object.hasOwn(activeRoster, normalCat)
            ? normalCat
            : Object.keys(activeRoster).find(
                (id) => !autoshift.AI_CEO_SET.has(id)
              ) || Object.keys(activeRoster)[0]
          if (!back || config.cat === back) return
          autoShiftPending = true
          try {
            setPref('cat', back)
          } finally {
            autoShiftPending = false
          }
        }
      }
    })
  }
  const isMac = process.platform === 'darwin'
  const preferredLanguage = () =>
    systemLanguage(app.getPreferredSystemLanguages())
  let systemLang
  const language = () =>
    config.language === 'auto' ? systemLang : config.language
  const tr = (zh, en) => (language() === 'zh' ? zh : en)
  const state = () => ({
    prefs: config,
    lang: language(),
    active: !!input?.active,
    caps: Boolean(input?.active && !config.privacy && input.caps),
    allowed: input?.allowed() ?? false,
    platform: process.platform,
    nativeTitlebar: isMac,
    hasPlayground: Boolean(studio),
    hidden,
    quiet,
    skins: extras,
    expelled: [...expelled],
    geometry: placement && viewGeometry(placement)
  })
  function send(win, topic, value) {
    if (win && !win.isDestroyed() && !win.webContents.isDestroyed())
      win.webContents.send(topic, value)
  }
  // Keep the animation stage intact. Forward motion across transparent pixels
  // so the next visible part can accept clicks without global input permission.
  let overInk = false, mouseMode
  function updateMouseMode() {
    if (!pet || pet.isDestroyed()) return
    const mode = config.passThrough ? 'off' : drag || overInk ? 'accept' : 'forward'
    if (mode === mouseMode) return
    pet.setIgnoreMouseEvents(mode !== 'accept', { forward: mode === 'forward' })
    mouseMode = mode
  }
  function locatePointer() {
    if (closing || !config.typingCat || !pet || pet.isDestroyed() || config.passThrough || drag) return
    const point = screen.getCursorScreenPoint()
    const bounds = pet.getContentBounds()
    send(pet, 'pointer-location', { x: point.x - bounds.x, y: point.y - bounds.y })
  }
  ipcMain.on('pet-hit', (event, hit) => {
    if (!authorize(event) || event.sender !== pet.webContents || typeof hit !== 'boolean') return
    overInk = hit
    updateMouseMode()
  })
  let gestureQueue = [], gestureFlush
  function discardGestures() {
    clearImmediate(gestureFlush)
    gestureFlush = undefined
    gestureQueue = []
  }
  function flushGestures() {
    const events = gestureQueue
    discardGestures()
    if (!events.length || closing) return
    const now = performance.now()
    for (const event of events) event.age = now - event.age
    send(pet, 'gestures', events)
    if (panel?.isVisible()) send(panel, 'gestures', events)
  }
  const cursor = require('./cursor.cjs').createCursor({BrowserWindow,screen,guard})
  const studioPath=path.join(process.resourcesPath,'PawStudio.node')
  const studio=isMac && parseInt(require('node:os').release(),10)>=23 && fs.existsSync(studioPath) ? require(studioPath) : null
  let overStudio=false
  function syncStudio() {
    const visible=panel && !panel.isDestroyed() && panel.isVisible() && !panel.isMinimized()
    cursor.studio(visible && (panel.isFocused() || overStudio) ? panel.getBounds() : null)
  }
  ipcMain.on('playground',(e,cmd)=>{
    if (!authorize(e) || e.sender!==panel?.webContents || typeof cmd!=='string' || cmd.length>150) return
    if (cmd==='enter' || cmd==='leave') {
      overStudio=cmd==='enter'
      syncStudio()
      return
    }
    if (!studio || !/^(?:off|up|cancel|roam|frame(?: -?\d+){5} v1[0-6][0-6][0-3][0-4][0-9][0-9A-F]{54}(?::(?:[1-3]|[0-3]:[0-9A-F]{12}))? [01]|demo (?:move|left|right|both|drag|load|scroll|meow|gentle|hard|rest|curl|loaf|side|belly|drink|eat|sniff|beg)|(?:frame|move|left|right|both|scroll)(?: -?\d+(?:\.\d+)?){2,7})$/.test(cmd)) return
    studio.play(panel.getNativeWindowHandle(),cmd)
  })
  function queueGesture(event) {
    if (!config.privacy && config.sync) cursor.input(event)
    event.age = performance.now()
    gestureQueue.push(event)
    // Drain bursts together on the next turn; keep every press and release in order.
    if (gestureQueue.length >= 64) flushGestures()
    else if (!gestureFlush) gestureFlush = setImmediate(flushGestures)
  }
  function broadcast() {
    if (closing) return
    const s = state()
    send(pet, 'state', s)
    send(panel, 'state', s)
    buildMenu()
  }
  function save() {
    clearTimeout(persistTimer)
    persistTimer = setTimeout(flush, 130)
  }
  function flush() {
    if (!filename) return
    const temp = filename + '.tmp'
    fs.mkdirSync(path.dirname(filename), { recursive: true })
    fs.writeFileSync(
      temp,
      JSON.stringify({ prefs: config, location, skins: extras, expelled: [...expelled] })
    )
    fs.renameSync(temp, filename)
  }
  function reconcile() {
    if (!input) return
    cursor.update(config, !studio || hidden || quiet || locked || closing)
    const enabled =
      config.typingCat &&
      config.sync &&
      !config.paused &&
      !hidden &&
      !quiet &&
      !locked &&
      !closing &&
      input.allowed()
    if (!enabled && input.active) {
      discardGestures()
      input.stop()
    }
    if (enabled && !input.active) input.start()
  }
  const currentFrame = () =>
    petFrame(config.scale, extras[config.cat] || skins.cats[config.cat])
  function viewGeometry({ scene, window, ink }) {
    const right = ink.x + ink.width - window.x
    const bottom = ink.y + ink.height - window.y
    const halfTarget = 12
    return {
      x: scene.x - window.x,
      y: scene.y - window.y,
      width: scene.width,
      height: scene.height,
      bottom,
      gripX: Math.max(
        halfTarget,
        Math.min(window.width - halfTarget, right + 2 + halfTarget)
      ),
      gripY: Math.max(
        halfTarget,
        Math.min(window.height - halfTarget, bottom - halfTarget)
      ),
      glassSize: 18
    }
  }
  function updateGripMaterial(geometry) {
    if (!isMac) return
    const { gripX, gripY, glassSize } = geometry
    require('../native/pawinput.node').resizeGlass(
      pet.getNativeWindowHandle(),
      gripX,
      gripY,
      config.passThrough ? 0 : glassSize
    )
  }
  function applyPlacement(frame, requested, area) {
    const next = positionPet(frame, requested, area)
    const prev = placement
    if (
      prev &&
      ['x', 'y', 'width', 'height'].every(
        (k) =>
          next.scene[k] === prev.scene[k] &&
          next.window[k] === prev.window[k] &&
          next.ink[k] === prev.ink[k]
      )
    )
      return
    placement = next
    location = { x: next.scene.x, y: next.scene.y }
    if (
      !prev ||
      ['x', 'y', 'width', 'height'].some(
        (k) => next.window[k] !== prev.window[k]
      )
    )
      pet.setBounds(next.window)
    const geometry = viewGeometry(next)
    updateGripMaterial(geometry)
    send(pet, 'geometry', geometry)
  }
  function dragArea(display) {
    if (!isMac) return display.workArea
    // Corners next to the Dock are usable. macOS reserves the menu bar at the top.
    const { x, width, y, height } = display.bounds
    const top = display.workArea.y
    return { x, y: top, width, height: y + height - top }
  }
  function layout(reset = false) {
    const frame = currentFrame()
    const ink = location && {
      ...frame.ink,
      x: location.x + frame.ink.x,
      y: location.y + frame.ink.y
    }
    const current = placement?.ink || ink
    const display =
      !reset && current
        ? screen.getDisplayMatching(current)
        : screen.getPrimaryDisplay()
    const area = display.workArea
    const requested = (!reset && current) || {
      x: area.x + area.width - frame.ink.width - 20,
      y: area.y + area.height - frame.ink.height - 22
    }
    applyPlacement(frame, { x: requested.x, y: requested.y }, dragArea(display))
  }
  function setPref(key, incoming) {
    if (key==='cursorSkins' || key==='cursorAvatars' || key==='cursorToys' || (key==='cursorCoat' && CursorSkins.get(incoming,config.cursorSkins).id!==incoming))return
    const value = normalize(key, incoming)
    if (value === undefined || config[key] === value) return
    if (key === 'cat' && !Object.hasOwn(roster(), value)) return
    if (key === 'launchAtLogin')
      app.setLoginItemSettings({ openAtLogin: value })
    if (key === 'privacy') {
      discardGestures()
      input?.clearMotion()
    }
    config[key] = value
    if (key === 'cursorMeals' && value) {
      config.cursorWater ||= 2
      config.cursorFood ||= 2
    }
    if (key === 'cat') {
      if (!autoShiftPending && !autoshift.AI_CEO_SET.has(value))
        normalCat = value
      permission?.refreshLanguage()
    }
    if (key === 'autoShift') watchAutoShift()
    if (key === 'language') {
      if (value === 'auto') systemLang = preferredLanguage()
      permission?.refreshLanguage()
    }
    if (key === 'sync' && !value) permission?.close()
    if (key === 'scale' || key === 'cat') layout()
    if (key === 'quietApps') watchApps()
    if (key === 'top') pet.setAlwaysOnTop(value, 'floating')
    if (key === 'spaces' && isMac)
      pet.setVisibleOnAllWorkspaces(value, {
        visibleOnFullScreen: value,
        skipTransformProcessType: true
      })
    if (key === 'passThrough') {
      endDrag()
      updateMouseMode()
      locatePointer()
      updateGripMaterial(viewGeometry(placement))
    }
    if (key === 'paused' || key === 'sync' || key === 'privacy') cancelDemo()
    if (key === 'typingCat') {
      if (!value) permission?.close()
      watchAutoShift()
      visibility()
      save()
      return
    }
    reconcile()
    save()
    broadcast()
  }
  function enableSync() {
    config.sync = true
    config.paused = false
    reconcile()
    broadcast()
    save()
  }
  function showSettings() {
    if (!ready) return
    if (panel && !panel.isDestroyed()) {
      panel.show()
      panel.focus()
      broadcast()
      return
    }
    panel = new BrowserWindow({
      width: 960,
      height: 630,
      minWidth: 670,
      minHeight: 495,
      title: 'PawShift',
      show: false,
      autoHideMenuBar: true,
      backgroundColor: '#f8f9fb',
      ...(isMac && {
        titleBarStyle: 'hiddenInset',
        trafficLightPosition: { x: 15, y: 22 },
        vibrancy: 'under-window',
        visualEffectState: 'active',
        backgroundColor: '#00000000'
      }),
      icon: path.join(base, 'assets/icon.png'),
      webPreferences: securePrefs()
    })
    guard(panel)
    for(const event of ['show','hide','focus','blur','move','resize','minimize','restore','enter-full-screen','leave-full-screen'])
      panel.on(event,syncStudio)
    panel.on('close',()=>studio?.play(panel.getNativeWindowHandle(),'off'))
    panel.loadFile(path.join(base, 'ui/settings.html'))
    panel.once('ready-to-show', () => {
      if (panel) {
        panel.show()
        panel.focus()
      }
    })
    panel.on('closed', () => {
      overStudio=false
      cursor.studio(null)
      panel = null
    })
  }
  function securePrefs() {
    return {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  }
  function guard(win) {
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.webContents.on('will-navigate', (e) => e.preventDefault())
    win.webContents.on('will-attach-webview', (e) => e.preventDefault())
  }
  function setHidden(h) {
    hidden = h
    visibility()
  }
  function showPet() {
    if (!config.typingCat) return
    pet.showInactive()
    // AppKit can move a newly shown panel above the Dock. Restore the user's
    // placement after the panel is on screen.
    if (isMac && placement) pet.setBounds(placement.window)
    locatePointer()
  }
  function visibility() {
    const h = hidden || quiet || !config.typingCat
    if (h) {
      endDrag()
      cancelDemo()
      pet.hide()
    } else showPet()
    send(pet, 'visible', !h)
    reconcile()
    broadcast()
  }
  function buildMenu() {
    if (!tray) return
    const allCompanions = Object.entries(roster())
    const menuItem = ([id, skin]) => ({
      label: skin[language()],
      type: 'radio',
      checked: config.cat === id,
      click: () => setPref('cat', id)
    })
    const isAiCeoSkin = (id) => autoshift.AI_CEO_SET.has(id)
    const catItems = allCompanions
      .filter(([id]) => !id.startsWith('skin-') && !isAiCeoSkin(id))
      .map(menuItem)
    const aiItems = allCompanions
      .filter(([id]) => !id.startsWith('skin-') && isAiCeoSkin(id))
      .map(menuItem)
    const customItems = allCompanions
      .filter(([id]) => id.startsWith('skin-'))
      .map(menuItem)
    const submenu = [
      ...catItems,
      ...(aiItems.length ? [{ type: 'separator' }, ...aiItems] : []),
      ...(customItems.length ? [{ type: 'separator' }, ...customItems] : [])
    ]
    menu = Menu.buildFromTemplate([
      { label: tr('打开工作台', 'Open studio'), click: showSettings },
      {
        label: tr('打字猫换班', 'Change typing cat'),
        submenu
      },
      {
        label: tr('随 AI 工具自动换班', 'Auto-switch for AI apps'),
        type: 'checkbox',
        checked: config.autoShift,
        click: () => setPref('autoShift', !config.autoShift)
      },
      { type: 'separator' },
      ...(studio ? [{
        label: tr('鼠标伙伴', 'Cursor companion'),
        type: 'checkbox',
        checked: config.cursorEffect,
        click: () => setPref('cursorEffect', !config.cursorEffect)
      }] : []),
      {
        label: tr('打字猫', 'Typing cat'),
        type: 'checkbox',
        checked: config.typingCat,
        click: () => setPref('typingCat', !config.typingCat)
      },
      ...(studio ? [{
        label: tr('鼠标伙伴外观', 'Cursor appearance'),
        submenu: CursorSkins.items(config.cursorSkins).map(it=>[it.id,tr(it.zh,it.en)])
          .map(([coat, label]) => ({
            label, type: 'radio', checked: config.cursorCoat === coat,
            click: () => setPref('cursorCoat', coat)
          }))
      },
      {
        label: tr('鼠标伙伴大小','Cursor companion size'),
        submenu:[50,75,100,125,150,160].map(value=>({
          label:value+'%',type:'radio',checked:config.cursorSize===value,
          click:()=>setPref('cursorSize',value)
        }))
      },
      {
        label: tr('自动避让文本、链接和菜单', 'Hide over text, links and menus'),
        type: 'checkbox',
        checked: config.cursorAvoid,
        click: () => setPref('cursorAvoid', !config.cursorAvoid)
      }] : []),
      ...(studio && config.cursorEffect && !config.privacy && !config.paused ? cursor.menu(tr,buildMenu,setPref) : []),
      {
        label: tr('隐私模式', 'Privacy mode'),
        type: 'checkbox',
        checked: config.privacy,
        click: () => setPref('privacy', !config.privacy)
      },
      {
        label: tr('暂停同步', 'Pause input'),
        type: 'checkbox',
        checked: config.paused,
        click: () => setPref('paused', !config.paused)
      },
      {
        label: tr('鼠标穿透', 'Click through'),
        type: 'checkbox',
        checked: config.passThrough,
        click: () => setPref('passThrough', !config.passThrough)
      },
      {
        label: hidden ? tr('显示已开启的猫', 'Show enabled cats') : tr('暂时隐藏全部', 'Temporarily hide all'),
        click: () => setHidden(!hidden)
      },
      { type: 'separator' },
      {
        label: tr('语言 / Language', 'Language / 语言'),
        submenu: [
          ['auto', tr('跟随系统', 'System default')],
          ['zh', '简体中文'],
          ['en', 'English']
        ].map(([id, label]) => ({
          label,
          type: 'radio',
          checked: config.language === id,
          click: () => setPref('language', id)
        }))
      },
      { label: tr('退出 PawShift', 'Quit PawShift'), click: () => app.quit() }
    ])
    tray.setContextMenu(menu)
  }
  function endDrag(sample = false) {
    if (!drag) return
    if (sample) drag.update()
    clearInterval(drag.timer)
    const resized = drag.startScale !== config.scale
    drag = null
    updateMouseMode()
    locatePointer()
    save()
    if (resized) broadcast()
  }
  function startDrag(resize = false) {
    endDrag()
    if (config.passThrough) return
    const anchor = screen.getCursorScreenPoint()
    const start = placement.ink
    const startScale = config.scale
    const display = screen.getDisplayMatching(start)
    function update() {
      const p = screen.getCursorScreenPoint()
      const dx = p.x - anchor.x,
        dy = p.y - anchor.y
      if (resize) {
        // Project the diagonal drag onto the artwork's original diagonal.
        const delta =
          (dx * start.width + dy * start.height) /
          (start.width ** 2 + start.height ** 2)
        config.scale = normalize('scale', startScale * (1 + delta))
        applyPlacement(
          currentFrame(),
          { x: start.x, y: start.y },
          dragArea(display)
        )
      } else {
        applyPlacement(
          currentFrame(),
          { x: start.x + dx, y: start.y + dy },
          dragArea(screen.getDisplayNearestPoint(p))
        )
      }
    }
    drag = { startScale, update, timer: setInterval(update, 16) }
    updateMouseMode()
  }
  function demoEvent(e) {
    if (config.typingCat) send(pet, 'demo', e)
    send(panel, 'demo', e)
  }
  function cancelDemo() {
    for (const t of pending) clearTimeout(t)
    pending.clear()
    demoEvent({ type: 'demoEnd' })
  }
  function demo(kind) {
    cancelDemo()
    for (const [after, event] of require('../ui/demos.js').demoSequence(kind)) {
      const id = setTimeout(() => {
        pending.delete(id)
        demoEvent(event)
      }, after)
      pending.add(id)
    }
  }
  function authorize(event) {
    return [pet, panel].some(
      (w) =>
        w &&
        !w.isDestroyed() &&
        w.webContents === event.sender &&
        event.senderFrame === w.webContents.mainFrame
    )
  }
  function adoptSkin(pack) {
    const id = 'skin-' + pack.id
    extras[id] = pack.skin
    config.cat = id
    layout()
    save()
    broadcast()
    return id
  }
  ipcMain.handle('create-skin', (e, skin) => {
    if (!authorize(e) || e.sender !== panel?.webContents) return null
    const id =
      'cat-' +
      require('node:crypto').randomUUID().replaceAll('-', '').slice(0, 24)
    return adoptSkin(skins.validate({ version: 1, id, skin }))
  })
  ipcMain.handle('photo-landmarks', (e, bytes) => {
    if (
      !isMac ||
      !authorize(e) ||
      e.sender !== panel?.webContents ||
      !(bytes instanceof Uint8Array) ||
      bytes.byteLength > 1024 * 1024
    )
      return null
    const helper = path.join(
      app.getAppPath().replace(/\.asar$/, '.asar.unpacked'),
      'native',
      'pawphoto'
    )
    return new Promise((resolve) => {
      const child = require('node:child_process').execFile(
        helper,
        [],
        { timeout: 9000, maxBuffer: 16384 },
        (error, text) => {
          try {
            resolve(error || !text ? null : JSON.parse(text))
          } catch {
            resolve(null)
          }
        }
      )
      child.stdin.on('error', () => {})
      child.stdin.end(Buffer.from(bytes))
    })
  })
  ipcMain.handle('manage-cat', (event, action, id) => {
    if (!authorize(event) || event.sender !== panel?.webContents || typeof id !== 'string')
      return false
    const previous = config.cat
    const custom = extras[id]
    if (action === 'restore') {
      if (!expelled.delete(id)) return false
    } else if (action === 'expel') {
      const available = Object.keys(roster())
      if (!available.includes(id) || available.length < 2) return false
      if (custom) delete extras[id]
      else expelled.add(id)
      if (previous === id) config.cat = available.find(key => key !== id)
    } else return false
    try {
      flush()
    } catch {
      config.cat = previous
      if (custom) extras[id] = custom
      else if (action === 'restore') expelled.add(id)
      else expelled.delete(id)
      return false
    }
    if (previous !== config.cat) {
      permission?.refreshLanguage()
      layout()
    }
    broadcast()
    return true
  })
  ipcMain.handle('export-skins', (event, ids) => {
    if (!authorize(event) || event.sender !== panel?.webContents) return false
    return require('./export-skins.cjs')(dialog, panel, ids, roster(), tr)
  })
  ipcMain.handle('cursor-icons',async(e,token)=>{
    if(!authorize(e)||e.sender!==panel?.webContents||typeof token!=='string'||!/^v1[0-6][0-6][0-3][0-4][0-9][0-9A-F]{54}$/.test(token))return null
    if(!CursorSkins.collection(config.cursorSkins).some(it=>it.id==='user-'+token))return null
    const run=require('node:util').promisify(require('node:child_process').execFile)
    const result=await run(path.join(process.resourcesPath,'PawMotion'),['--skin-icons',token],{timeout:5000,maxBuffer:2097152})
    return JSON.parse(result.stdout)
  })
  function importCompanion(value) {
    const {id,list}=CursorSkins.add(config.cursorSkins,value)
    const prior=config
    config={...config,cursorSkins:list,cursorCoat:id}
    try{flush()}catch(e){config=prior;throw e}
    reconcile()
    broadcast()
    return list[0]
  }
  ipcMain.handle('copy-pet-prompt',e=>{
    if(!authorize(e)||e.sender!==panel?.webContents)return false
    const skin=CursorSkins.effective(config.cursorCoat,config.cursorSkins,config.cursorToys,config.cursorAvatars)
    const helper=path.join(app.isPackaged?process.resourcesPath:__dirname,'import-pet.sh')
    const prompt=PetCreator.prompt(skin,language(),helper,app.getPath('home'))
    require('electron').clipboard.writeText(prompt)
    return true
  })
  ipcMain.handle('cursor-skin',async(e,action,v)=>{
    if(!authorize(e)||e.sender!==panel?.webContents)return false
    if(action==='export'){
      const it=CursorSkins.get(v,config.cursorSkins)
      if(v!==it.id)return false
      const {canceled,filePath}=await dialog.showSaveDialog(panel,{
        defaultPath:'PawShift-'+it.skin.base+'.pawcursor.json',filters:[{name:'PawShift cursor',extensions:['json']}]})
      if(canceled||!filePath)return false
      await fs.promises.writeFile(filePath,JSON.stringify(CursorSkins.effective(v,config.cursorSkins,config.cursorToys,config.cursorAvatars),null,2)+'\n')
      return true
    }
    if(action==='avatar'){
      if(v?.id!==config.cursorCoat || !CursorSkins.avatars.includes(v.avatar))return false
      const next=CursorSkins.changeAvatar(v.id,config.cursorSkins,config.cursorAvatars,v.avatar)
      config.cursorSkins=next.list
      config.cursorAvatars=next.avatars
      save();broadcast()
      return true
    }
    if(action==='toy'){
      if(v?.id!==config.cursorCoat || !CursorSkins.toys.includes(v.toy))return false
      const next=CursorSkins.changeToy(v.id,config.cursorSkins,config.cursorToys,v.toy)
      config.cursorSkins=next.list
      config.cursorToys=next.toys
    }else if(action==='add'){
      importCompanion(v)
      return true
    }else if(action==='remove'){
      const items=CursorSkins.collection(config.cursorSkins)
      if(!items.some(it=>it.id===v))return false
      const base=CursorSkins.get(v,config.cursorSkins).skin.base
      config.cursorSkins=items.filter(it=>it.id!==v).map(it=>it.skin)
      if(config.cursorCoat===v)config.cursorCoat=CursorSkins.get(base).id
    }else return false
    reconcile();save();broadcast()
    return true
  })
  ipcMain.handle('state', (e) => (authorize(e) ? state() : null))
  ipcMain.handle('set', (e, key, v) => {
    if (authorize(e) && e.sender === panel?.webContents) setPref(key, v)
  })
  ipcMain.handle('act', async (e, act) => {
    if (!authorize(e)) return
    if (e.sender === pet.webContents && act !== 'connect') {
      if (act === 'menu') menu.popup({ window: pet })
      if (act === 'settings') showSettings()
      if (act === 'dragStart') startDrag()
      if (act === 'resizeStart') startDrag(true)
      if (act === 'dragStop') endDrag(true)
      return
    }
    switch (act) {
      case 'requestInput':
      case 'connect':
        enableSync()
        if (
          isMac &&
          (!input.allowed() || (config.typingCat && !input.active && !locked && !quiet && !hidden))
        )
          permission.show(true, !input.allowed())
        break
      case 'permission':
        if (isMac)
          permission.show(config.typingCat && config.sync && !input.active && !config.paused)
        break
      case 'addCursorApp': {
        if (!isMac || e.sender!==panel?.webContents) return
        const file=await dialog.showOpenDialog(panel,{
          title:tr('选择需要隐藏鼠标伙伴的应用','Hide cursor companion in these apps'),
          defaultPath:'/Applications',
          properties:['openFile','multiSelections'],
          buttonLabel:tr('添加','Add'),
          filters:[{name:tr('应用程序','Applications'),extensions:['app']}]
        })
        if (!file.canceled) setPref('cursorApps',[...config.cursorApps,...file.filePaths])
        break
      }
      case 'addQuietApp': {
        const file = await dialog.showOpenDialog(panel, {
          title: tr('选择全屏应用', 'Choose a fullscreen application'),
          buttonLabel: tr('选择', 'Choose'),
          properties: ['openFile'],
          filters: [
            {
              name: tr('应用程序', 'Application'),
              extensions: [isMac ? 'app' : 'exe']
            }
          ]
        })
        if (!file.canceled)
          setPref('quietApps', [...config.quietApps, file.filePaths[0]])
        break
      }
      case 'importSkin': {
        const chosen = await dialog.showOpenDialog(panel, {
          title: tr('导入皮肤', 'Import skin'),
          buttonLabel: tr('导入', 'Import'),
          properties: ['openFile'],
          filters: [
            { name: tr('PawShift 皮肤', 'PawShift skin'), extensions: ['json'] }
          ]
        })
        if (chosen.canceled) break
        try {
          const file = chosen.filePaths[0]
          if (fs.statSync(file).size > 32768) throw Error('size')
          const pack = skins.validate(
            JSON.parse(await fs.promises.readFile(file, 'utf8'))
          )
          adoptSkin(pack)
        } catch {
          dialog.showMessageBox(panel, {
            type: 'warning',
            message: tr(
              '皮肤文件格式有误。请先导出当前皮肤作为模板。',
              'Invalid skin file. Export the current skin for a template.'
            )
          })
        }
        break
      }
      case 'releases':
        await shell.openExternal(
          'https://github.com/XiaoTongYuCode/PawShift/releases'
        )
        break
      case 'reset':
        layout(true)
        save()
        break
      case 'hide':
        setHidden(true)
        break
      case 'show':
        setHidden(false)
        break
      case 'demoKey':
        demo('key')
        break
      case 'demoHold':
        demo('hold')
        break
      case 'demoPetting':
        demo('petting')
        break
      case 'demoMouse':
        demo('mouse')
        break
    }
  })
  app.on('second-instance', () => {
    if (ready) {
      setHidden(false)
      showSettings()
    }
  })
  app.on('activate', () => {
    if (ready) {
      setHidden(false)
      showSettings()
    }
  })
  app.on('window-all-closed', () => {})
  app.on('before-quit', () => {
    closing = true
    stopPetImports()
    cursor.stop()
    permission?.close()
    stopWatching()
    stopAutoShift()
    endDrag()
    cancelDemo()
    discardGestures()
    input?.stop()
    clearTimeout(persistTimer)
    flush()
  })
  app.whenReady().then(() => {
    filename = path.join(app.getPath('userData'), 'preferences.json')
    const firstLaunch = !fs.existsSync(filename)
    let stored = {}
    try {
      stored = JSON.parse(fs.readFileSync(filename, 'utf8'))
    } catch {}
    for (const [id, skin] of Object.entries(stored?.skins || {})) {
      try {
        if (!id.startsWith('skin-')) continue
        const p = skins.validate({ version: 1, id: id.slice(5), skin })
        extras[id] = p.skin
      } catch {}
    }
    systemLang = preferredLanguage()
    config = preferences(stored?.prefs)
    // Old Lab profiles started in cursor-only mode whenever the cursor was enabled.
    const migrating = stored?.prefs && !Object.hasOwn(stored.prefs, 'typingCat')
    if (migrating) config.typingCat = !config.cursorEffect
    app.on('browser-window-focus', () => {
      if (config.language !== 'auto') return
      const next = preferredLanguage()
      if (systemLang === next) return
      systemLang = next
      permission?.refreshLanguage()
      broadcast()
    })
    if (Array.isArray(stored?.expelled))
      for (const id of stored.expelled)
        if (typeof id === 'string' && Object.hasOwn(skins.cats, id)) expelled.add(id)
    if (!Object.keys(roster()).length) expelled.delete('cinder')
    if (!Object.hasOwn(roster(), config.cat)) config.cat = Object.keys(roster())[0]
    normalCat = autoshift.AI_CEO_SET.has(config.cat)
      ? Object.keys(roster()).find((id) => !autoshift.AI_CEO_SET.has(id)) || config.cat
      : config.cat
    if (
      Number.isFinite(stored?.location?.x) &&
      Number.isFinite(stored?.location?.y)
    )
      location = stored.location
    if (migrating) save()
    if (isMac) app.dock.hide()
    Menu.setApplicationMenu(null)
    session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) =>
      cb(false)
    )
    pet = new BrowserWindow({
      width: 370,
      height: 246,
      frame: false,
      transparent: true,
      hasShadow: false,
      resizable: false,
      skipTaskbar: true,
      focusable: false,
      show: false,
      alwaysOnTop: config.top,
      ...(isMac ? { type: 'panel' } : {}),
      webPreferences: securePrefs()
    })
    guard(pet)
    updateMouseMode()
    pet.on('move', locatePointer)
    pet.on('resize', locatePointer)
    pet.webContents.on('did-finish-load', locatePointer)
    if (isMac)
      pet.setVisibleOnAllWorkspaces(config.spaces, {
        visibleOnFullScreen: config.spaces,
        skipTransformProcessType: true
      })
    layout()
    pet.loadFile(path.join(base, 'ui/pet.html'))
    pet.once('ready-to-show', () => {
      if (!hidden && !quiet) showPet()
    })
    screen.on('display-removed', () => {
      endDrag()
      layout()
      save()
    })
    screen.on('display-metrics-changed', () => {
      layout()
      save()
    })
    powerMonitor.on('lock-screen', () => {
      locked = true
      reconcile()
      broadcast()
    })
    powerMonitor.on('unlock-screen', () => {
      locked = false
      reconcile()
      broadcast()
    })
    powerMonitor.on('suspend', () => {
      locked = true
      reconcile()
    })
    powerMonitor.on('resume', () => {
      locked = false
      reconcile()
      broadcast()
    })
    // Gaze is relative to the cat's eyes; moving the pet also changes its gaze
    // while the desktop pointer remains still. The renderer receives direction only.
    let prevGaze = ''
    setInterval(() => {
      if (
        closing ||
        locked ||
        !config.typingCat ||
        hidden ||
        quiet ||
        config.paused ||
        config.privacy
      )
        return
      const p = screen.getCursorScreenPoint(),
        b = placement.scene,
        factor = b.width / 888
      const dx = p.x - b.x - (88 + 270) * factor,
        dy = p.y - b.y - (210 + 329 - 250) * factor
      const x = Math.round(Math.tanh(dx / (165 * factor)) * 100) / 100,
        y = Math.round(Math.tanh(dy / (155 * factor)) * 100) / 100,
        id = x + ',' + y
      if (prevGaze === id) return
      prevGaze = id
      queueGesture({ type: 'gaze', x, y })
    }, 75).unref()
    input = createInput(queueGesture, () => config)
    if (isMac) {
      permission = require('./permission.cjs').createPermissionGuide({
        parent: () => panel,
        getState: state,
        guard,
        refresh: () => {
          reconcile()
          broadcast()
        },
        request: () => {
          flush()
          input.request()
        },
        settingsWindow: require('../native/pawinput.node').settingsWindow,
        restart: () => {
          flush()
          app.relaunch()
          app.quit()
        }
      })
    }
    const logo = nativeImage.createFromPath(path.join(base, 'assets/icon.png'))
    // The app artwork includes transparent margins. At 22 pt the faces fill
    // about 18 pt. Supply Retina pixels separately and preserve the coat colors.
    const icon = logo.resize({ width: isMac ? 22 : 32, quality: 'best' })
    if (isMac) {
      icon.addRepresentation({
        scaleFactor: 2,
        buffer: logo.resize({ width: 44, quality: 'best' }).toPNG()
      })
      icon.setTemplateImage(false)
    }
    tray = new Tray(icon)
    tray.setToolTip('PawShift')
    if (!isMac) tray.on('click', showSettings)
    ready = true
    if(studio){
      try{stopPetImports=require('./pet-inbox.cjs').watch(app.getPath('userData'),importCompanion)}
      catch(e){console.warn('PetInbox unavailable',e.code)}
    }
    if (config.quietApps.length) watchApps()
    if (config.autoShift) watchAutoShift()
    reconcile()
    broadcast()
    if (stored?.prefs && process.argv.includes('--workbench')) showSettings()
    if (!stored?.prefs) {
      showSettings()
      if (firstLaunch && isMac) {
        // Persist the first visit even if the user dismisses the guide immediately.
        flush()
        panel.once('ready-to-show', () => {
          if (!closing && config.typingCat && !input.allowed()) permission.offerSetup(enableSync)
        })
      }
    }
    let last = state().allowed
    setInterval(() => {
      if (!config.typingCat || !config.sync || closing) return
      const allowed = input.allowed()
      if (allowed !== last) {
        last = allowed
        reconcile()
        broadcast()
      }
    }, 1800).unref()
  })
}
