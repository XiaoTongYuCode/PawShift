const macKeys =
  'KeyA KeyS KeyD KeyF KeyH KeyG KeyZ KeyX KeyC KeyV IntlBackslash KeyB KeyQ KeyW KeyE KeyR KeyY KeyT Digit1 Digit2 Digit3 Digit4 Digit6 Digit5 Equal Digit9 Digit7 Minus Digit8 Digit0 BracketRight KeyO KeyU BracketLeft KeyI KeyP Enter KeyL KeyJ Quote KeyK Semicolon Backslash Comma Slash KeyN KeyM Period Tab Space Backquote Backspace - Escape MetaRight MetaLeft ShiftLeft CapsLock AltLeft ControlLeft ShiftRight AltRight ControlRight Fn'.split(
    ' '
  )
Object.assign(macKeys, {
  65: 'NumpadDecimal',
  67: 'NumpadMultiply',
  69: 'NumpadAdd',
  71: 'NumLock',
  75: 'NumpadDivide',
  76: 'NumpadEnter',
  78: 'NumpadSubtract',
  81: 'NumpadEqual',
  82: 'Numpad0',
  83: 'Numpad1',
  84: 'Numpad2',
  85: 'Numpad3',
  86: 'Numpad4',
  87: 'Numpad5',
  88: 'Numpad6',
  89: 'Numpad7',
  91: 'Numpad8',
  92: 'Numpad9',
  96: 'F5',
  97: 'F6',
  98: 'F7',
  99: 'F3',
  100: 'F8',
  101: 'F9',
  103: 'F11',
  109: 'F10',
  111: 'F12',
  115: 'Home',
  116: 'PageUp',
  117: 'Delete',
  118: 'F4',
  119: 'End',
  120: 'F2',
  121: 'PageDown',
  122: 'F1',
  123: 'ArrowLeft',
  124: 'ArrowRight',
  125: 'ArrowDown',
  126: 'ArrowUp'
})
function windowsCode(name) {
  if (!name) return 'Other'
  if (/^[A-Z]$/.test(name)) return 'Key' + name
  if (/^\d$/.test(name)) return 'Digit' + name
  return (
    {
      Ctrl: 'ControlLeft',
      CtrlRight: 'ControlRight',
      Shift: 'ShiftLeft',
      Alt: 'AltLeft',
      Meta: 'MetaLeft'
    }[name] || name
  )
}
function createInput(emit, current) {
  const mac = process.platform === 'darwin'
  const native = mac ? require('../native/pawinput.node') : null
  let hook,
    running = false,
    dx = 0,
    dy = 0,
    moved = false,
    lastWheel = 0,
    lastWheelAt = -Infinity,
    timer,
    caps = false
  const held = new Set()
  function key(code) {
    emit(
      current().privacy
        ? { type: 'tap' }
        : {
            type: 'key',
            code: code || 'Other',
            held: Boolean(code && code !== 'CapsLock'),
            caps
          }
    )
  }
  function releaseKey(code) {
    if (code && code !== 'CapsLock' && !current().privacy)
      emit({ type: 'keyUp', code })
  }
  function wheel(button) {
    const now = performance.now()
    // High-resolution wheels emit repeated ticks faster than a visible mouse state.
    if (lastWheel === button && now - lastWheelAt < 16) return
    lastWheel = button
    lastWheelAt = now
    mouse(button)
  }
  function mouse(button) {
    if (button <= 5) lastWheel = 0
    emit(
      current().privacy
        ? { type: 'tap' }
        : { type: 'button', button, held: button <= 5 }
    )
  }
  function release(button) {
    if (!current().privacy) emit({ type: 'buttonUp', button })
  }
  function move(x, y) {
    dx += x
    dy += y
    moved = true
  }
  function start() {
    if (running) return true
    if (mac) {
      if (!native.allowed()) return false
      caps = native.caps()
      let lastCapsKeyState = caps
      running = native.start((kind, a, b, flag) => {
        if (kind === 1 && a === 57) {
          if (flag === lastCapsKeyState) return
          lastCapsKeyState = flag
        }
        if (flag !== caps && kind !== 1 && !current().privacy)
          emit({ type: 'caps', caps: flag })
        caps = flag
        if (kind === 1) key(macKeys[a])
        if (kind === 6) releaseKey(macKeys[a])
        if (kind === 3) mouse(a)
        if (kind === 5) release(a)
        if (kind === 4 && a) wheel(a > 0 ? 6 : 7)
      })
    } else {
      const { uIOhook, UiohookKey } = require('uiohook-napi')
      try {
        caps =
          require('node:child_process')
            .execFileSync(require('./fullscreen.cjs').helper(), ['--caps'], {
              encoding: 'utf8',
              windowsHide: true,
              timeout: 1800
            })
            .trim() === '1'
      } catch {
        caps = false
      }
      hook = uIOhook
      const codes = new Map(
        Object.entries(UiohookKey).map(([name, index]) => [
          index,
          windowsCode(name)
        ])
      )
      codes.set(86, 'IntlBackslash')
      let prev
      hook.on('keydown', (e) => {
        if (held.has(e.keycode)) return
        held.add(e.keycode)
        const c = codes.get(e.keycode)
        if (c === 'CapsLock') caps = !caps
        key(c)
      })
      hook.on('keyup', (e) => {
        if (held.delete(e.keycode)) releaseKey(codes.get(e.keycode))
      })
      hook.on('mousemove', (e) => {
        if (prev) move(e.x - prev.x, e.y - prev.y)
        prev = { x: e.x, y: e.y }
      })
      hook.on('mousedown', (e) => mouse(Number(e.button)))
      hook.on('mouseup', (e) => release(Number(e.button)))
      hook.on('wheel', (e) => wheel(e.rotation < 0 ? 6 : 7))
      hook.start()
      running = true
    }
    if (running) {
      if (!current().privacy) emit({ type: 'caps', caps, initial: true })
      timer = setInterval(() => {
        if (mac) {
          const motion = native.takeMotion()
          if (motion) move(motion[0], motion[1])
        }
        if (!moved) return
        if (!current().privacy)
          emit({
            type: 'move',
            x: Math.max(-32, Math.min(32, dx)),
            y: Math.max(-32, Math.min(32, dy))
          })
        dx = 0
        dy = 0
        moved = false
      }, 16)
    }
    return running
  }
  function stop() {
    clearInterval(timer)
    if (running && mac) native.stop()
    if (running && hook) {
      hook.stop()
      hook.removeAllListeners()
    }
    running = false
    held.clear()
    lastWheel = 0
    dx = dy = 0
    moved = false
  }
  return {
    start,
    stop,
    clearMotion() {
      lastWheel = 0
      if (running && mac) native.takeMotion()
      dx = dy = 0
      moved = false
    },
    get caps() {
      return caps
    },
    get active() {
      return running
    },
    allowed: () => !mac || native.allowed(),
    request: () => !mac || native.request()
  }
}
module.exports = { createInput, macKeys, windowsCode }
