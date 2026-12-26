const canvas = document.querySelector('canvas')
const notice = document.querySelector('#disconnected')
const connect = document.querySelector('#connect')
const dismiss = document.querySelector('#dismiss')
const resize = document.querySelector('#resize')
// CSS coordinates can differ from backing pixels at any scale, and the
// canvas can extend past the window when the cat sits at a screen edge.
function hitsContent(x, y) {
  const target = document.elementFromPoint(x, y)
  if (resize.contains(target) || notice.contains(target)) return true
  if (target !== canvas) return false
  const box = canvas.getBoundingClientRect()
  const px = Math.floor((x - box.left) * canvas.width / box.width)
  const py = Math.floor((y - box.top) * canvas.height / box.height)
  // Ignore faint floor shadows while keeping antialiased edges clickable.
  return canvas.getContext('2d').getImageData(px, py, 1, 1).data[3] >= 48
}
let pointer = null, lastHit, passThrough = false
function refreshHit() {
  const hit = !passThrough && !!pointer && hitsContent(pointer.x, pointer.y)
  if (hit === lastHit) return
  lastHit = hit
  desk.hit(hit)
}
function trackPointer(point) {
  pointer = point
  refreshHit()
}
desk.on('pointer-location', trackPointer)
window.addEventListener('mousemove', e => trackPointer({ x: e.clientX, y: e.clientY }))
document.documentElement.addEventListener('mouseleave', () => trackPointer(null))
window.addEventListener('resize', refreshHit)

function setGeometry(g) {
  if (!g) return
  const style = document.documentElement.style
  for (const [key, value] of Object.entries({
    'scene-x': g.x,
    'scene-y': g.y,
    'scene-width': g.width,
    'scene-height': g.height,
    'grip-x': g.gripX,
    'grip-y': g.gripY,
    'glass-size': g.glassSize,
    'ink-bottom': g.bottom
  }))
    style.setProperty('--' + key, value + 'px')
  refreshHit()
}
let dismissed = false
connect.onclick = () => desk.act('connect')
dismiss.onclick = () => {
  dismissed = true
  notice.hidden = true
  refreshHit()
}
let pet
function sync(s) {
  setGeometry(s.geometry)
  resize.title = s.lang === 'zh' ? '拖动调整大小' : 'Drag to resize'
  resize.setAttribute('aria-label', resize.title)
  passThrough = s.prefs.passThrough
  resize.hidden = passThrough
  notice.hidden = dismissed || s.active || s.prefs.paused || s.quiet || s.hidden
  document.documentElement.lang = s.lang
  canvas.setAttribute(
    'aria-label',
    s.lang === 'zh' ? 'PawShift 桌宠' : 'PawShift desktop cat'
  )
  connect.textContent =
    s.lang === 'zh' ? '键鼠未连接 · 连接' : 'Input disconnected · Connect'
  dismiss.setAttribute(
    'aria-label',
    s.lang === 'zh' ? '本次关闭提示' : 'Dismiss for this session'
  )
  Object.assign(PawArt.cats, s.skins)
  if (!s.prefs.typingCat && pet?.audio) PawSound.stopExchange?.()
  if (!pet) {
    pet = new PawScene(canvas, {
      ...s.prefs,
      framing: 'desktop',
      initialCaps: s.caps,
      listening: s.active,
      platform: s.platform,
      lang: s.lang
    })
    pet.audio = s.prefs.typingCat
    if (!s.prefs.typingCat) pet.setVisible(false)
    // A moving paw can uncover a stationary pointer.
    pet.afterPaint = refreshHit
  } else {
    pet.audio = s.prefs.typingCat
    pet.configure({ ...s.prefs, lang: s.lang, listening: s.active })
  }
  if (s.prefs.typingCat && !s.hidden && !s.quiet && !s.prefs.privacy && !s.prefs.paused) {
    if (s.prefs.exchange && s.prefs.exchangeSound && !s.prefs.reducedMotion) PawSound.prepare('exchange')
    if (s.prefs.keyVolume) PawSound.prepare(s.prefs.keySound)
    if (s.prefs.mouseVolume) PawSound.prepare(s.prefs.mouseSound)
  }
  refreshHit()
  if (s.active) pet.setCaps(s.caps, performance.now(), true)
}
desk.on('geometry', setGeometry)
desk.on('state', sync)
desk.state().then(sync)
desk.on('gestures', events => pet?.inputBatch(events))
desk.on('visible', (value) => pet?.setVisible(value))
desk.on('demo', (e) => pet?.input(e, performance.now(), true))
window.addEventListener('contextmenu', (e) => {
  e.preventDefault()
  desk.act('menu')
})
window.addEventListener('dblclick', (e) => {
  if (e.target === canvas) desk.act('settings')
})
window.addEventListener('pointerdown', (e) => {
  if (e.button === 0 && (e.target === canvas || resize.contains(e.target))) {
    const target = e.target === canvas ? canvas : resize
    target.setPointerCapture(e.pointerId)
    desk.act(target === canvas ? 'dragStart' : 'resizeStart')
  }
})
window.addEventListener('pointerup', () => desk.act('dragStop'))
window.addEventListener('pointercancel', () => desk.act('dragStop'))
window.addEventListener('lostpointercapture', () => desk.act('dragStop'))

document.addEventListener('visibilitychange', () =>
  pet?.setVisible(pet.conf.typingCat && !document.hidden)
)
