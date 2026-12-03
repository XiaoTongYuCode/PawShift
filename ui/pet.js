const canvas = document.querySelector('canvas')
const notice = document.querySelector('#disconnected')
const connect = document.querySelector('#connect')
const dismiss = document.querySelector('#dismiss')
const resize = document.querySelector('#resize')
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
}
let dismissed = false
connect.onclick = () => desk.act('connect')
dismiss.onclick = () => {
  dismissed = true
  notice.hidden = true
}
let pet
function sync(s) {
  setGeometry(s.geometry)
  resize.title = s.lang === 'zh' ? '拖动调整大小' : 'Drag to resize'
  resize.setAttribute('aria-label', resize.title)
  resize.hidden = s.prefs.passThrough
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
  if (!pet) {
    pet = new PawScene(canvas, {
      ...s.prefs,
      framing: 'desktop',
      initialCaps: s.caps,
      listening: s.active,
      platform: s.platform,
      lang: s.lang
    })
    pet.audio = true
  } else pet.configure({ ...s.prefs, lang: s.lang, listening: s.active })
  if (!s.hidden && !s.quiet && !s.prefs.privacy && !s.prefs.paused) {
    if (s.prefs.exchange && s.prefs.exchangeSound && !s.prefs.reducedMotion) PawSound.prepare('exchange')
    if (s.prefs.keyVolume) PawSound.prepare(s.prefs.keySound)
    if (s.prefs.mouseVolume) PawSound.prepare(s.prefs.mouseSound)
  }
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
  pet?.setVisible(!document.hidden)
)
