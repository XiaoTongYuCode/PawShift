const canvas = document.querySelector('canvas')
let pet
function sync(s) {
  Object.assign(PawArt.cats, s.skins)
  if (!pet) {
    pet = new PawScene(canvas, {
      ...s.prefs,
      framing: 'desktop',
      platform: s.platform,
      lang: s.lang
    })
    pet.audio = true
  } else pet.configure({ ...s.prefs, lang: s.lang })
}
desk.on('state', sync)
desk.state().then(sync)
desk.on('gesture', (e) => pet?.input(e))
desk.on('visible', (value) => pet?.setVisible(value))
desk.on('demo', (e) => pet?.input(e, performance.now(), true))
window.addEventListener('contextmenu', (e) => {
  e.preventDefault()
  desk.act('menu')
})
window.addEventListener('dblclick', () => desk.act('settings'))
window.addEventListener('pointerdown', (e) => {
  if (e.button === 0) {
    canvas.setPointerCapture(e.pointerId)
    desk.act('dragStart')
  }
})
window.addEventListener('pointerup', () => desk.act('dragStop'))
window.addEventListener('lostpointercapture', () => desk.act('dragStop'))

document.addEventListener('visibilitychange', () =>
  pet?.setVisible(!document.hidden)
)
