;(() => {
  // Physical rows start at the cat's left. The viewer sees a keyboard rotated
  // 180 degrees, with the space bar nearest the cat and Escape nearest the viewer.
  const rows = [
    'Escape:Esc Digit1:1 Digit2:2 Digit3:3 Digit4:4 Digit5:5 Digit6:6 Digit7:7 Digit8:8 Digit9:9 Digit0:0 Minus:- Equal:+ Backspace:⌫:1.8',
    'Tab:Tab:1.35 KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft:[ BracketRight:] Backslash:\\:1.45',
    "CapsLock:Caps:1.7 KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon:; Quote:' Enter:↵:2.1",
    'ShiftLeft:⇧:2.15 KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma:, Period:. Slash:/ ShiftRight:⇧:2.65',
    'ControlLeft:ctrl:1.3 AltLeft:⌥:1.2 MetaLeft:⌘:1.3 Space:␣:5.5 MetaRight:⌘:1.3 AltRight:⌥:1.2 ControlRight:ctrl ArrowLeft:← ArrowDown:↓ ArrowRight:→'
  ]
  const de = {
    KeyY: 'Z',
    KeyZ: 'Y',
    Minus: 'ß',
    Equal: '´',
    BracketLeft: 'Ü',
    BracketRight: '+',
    Semicolon: 'Ö',
    Quote: 'Ä',
    Backslash: '#',
    Slash: '-',
    AltRight: 'AltGr',
    IntlBackslash: '<'
  }
  const cache = {}
  function layout(lang, platform = 'darwin') {
    const id = lang + platform
    if (cache[id]) return cache[id]
    const caps = []
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r].split(' ')
      if (lang === 'de') {
        if (r === 0) row.splice(1, 0, 'Backquote:^')
        if (r === 1) row.splice(row.length - 1, 1, 'Enter:↵:1.3')
        if (r === 2) row.splice(row.length - 1, 1, 'Backslash:#', 'Enter:↵:1.4')
        if (r === 3) row.splice(0, 1, 'ShiftLeft:⇧', 'IntlBackslash:<')
      }
      const stripe = 4 - r,
        width = 318 + 7.2 * stripe
      const items = row.map((t) => {
        const [code, label, span] = t.split(':')
        return {
          code,
          label: (lang === 'de' && de[code]) || label || code.slice(3),
          span: Number(span) || 1
        }
      })
      const unit = width / items.reduce((s, k) => s + k.span, 0)
      let right = 303.5 + width / 2
      for (const item of items) {
        const gap = 5.5,
          w = unit * item.span - gap,
          x = right - unit * item.span + gap / 2,
          y = 332.55 + stripe * 9.42 + stripe * stripe * 0.25
        let label = item.label
        if (platform === 'win32' && item.code.startsWith('Meta')) label = '⊞'
        if (platform === 'win32' && item.code.startsWith('Alt')) label = 'alt'
        const key = {
          code: item.code,
          label,
          x,
          y,
          w,
          h: 6.4 + stripe * 0.43,
          arm: undefined
        }
        if (item.code === 'ArrowDown') {
          key.h = 2.9
          key.y = y
          caps.push({ ...key, code: 'ArrowUp', label: '↑', y: y + 3.9 })
        }
        caps.push(key)
        right -= unit * item.span
      }
    }
    // Join the two ISO Enter rectangles down the right edge as viewed by the cat.
    if (lang === 'de') {
      const halves = caps.filter((k) => k.code === 'Enter')
      halves[1].arm = halves[0]
      caps.splice(caps.indexOf(halves[0]), 1)
    }
    cache[id] = caps
    return caps
  }
  globalThis.PawKeys = { layout }
})()
