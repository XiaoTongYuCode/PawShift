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
  const chinese = { Space: '空格', Backspace: '退格', Enter: '回车' }
  const english = { Space: 'Space', Backspace: 'Backspace', Enter: 'Enter' }

  function paintCase(c) {
    const { path, ellipse } = PawArt
    ellipse(c, 290, 395, 198, 8, 'rgba(47,51,47,.12)')
    c.save()
    c.translate(42, 50)
    path(
      c,
      'M96 284 Q98 280 106 280 L417 280 Q424 280 426 285 L446 343 Q448 355 438 355 L83 355 Q74 355 76 343Z',
      '#232226'
    )
    path(
      c,
      'M97 284 Q98 280 105 280 L417 280 Q424 280 426 285 L445 339 Q447 345 438 345 L83 345 Q75 345 78 338Z',
      '#39373b'
    )
    path(
      c,
      'M103 282.5 L419 282.5 Q421 282.5 422 286 L435 337 Q435 339.5 432 339.5 L91 339.5 Q88 339.5 89 336 L101 286Z',
      '#aba69d'
    )
    c.restore()
  }

  function paintCap(c, k, hit, legends, lang) {
    const { path, round } = PawArt
    const accent = k.code === 'Escape' || k.code === 'Enter'
    const fill = hit ? '#cbb394' : accent ? '#f6bf60' : '#faf8f1'
    const sections = k.arm ? [k.arm, k] : [k]
    for (const cap of sections) {
      const cx = cap.x + cap.w / 2,
        cy = cap.y + cap.h / 2
      const narrow = cap.h < 4
      const depth = narrow ? 1 : cap.h * 0.76
      const pressed = hit ? Math.min(1.5, depth) : 0
      c.save()
      c.translate(cx, cy)
      c.transform(1, 0, (cx - 303.5) / 370, 1, 0, 0)
      const l = -cap.w / 2,
        r = cap.w / 2,
        top = -cap.h / 2 + pressed,
        lip = cap.h / 2 + pressed,
        foot = cap.h / 2 + depth,
        flare = narrow ? 0.6 : 1.8
      // The sides splay towards the base. Pressing a key lowers its
      // upper face and shortens the exposed bevel against the fixed deck.
      path(
        c,
        `M${l} ${top} L${r} ${top} L${r + flare} ${top + depth * 0.62} L${r + flare} ${foot} L${l - flare} ${foot} L${l - flare} ${top + depth * 0.62}Z`,
        accent ? '#cb9e5c' : '#d3cdbf'
      )
      path(
        c,
        `M${l} ${lip - 0.5} L${r} ${lip - 0.5} L${r + flare} ${foot} L${l - flare} ${foot}Z`,
        accent ? '#b88948' : '#b7b0a4'
      )
      round(c, l, top, cap.w, cap.h, narrow ? 0.7 : 1.25, fill)
      c.restore()
    }
    if (k.arm) {
      const a = k.arm,
        l = Math.max(a.x, k.x),
        r = Math.min(a.x + a.w, k.x + k.w)
      c.fillStyle = fill
      c.fillRect(l + 0.6, k.y + k.h - 1, r - l - 1.2, a.y - k.y - k.h + 2)
    }
    if (!legends) return
    const legend = (lang === 'zh' ? chinese : english)[k.code] || k.label
    c.save()
    c.translate(k.x + k.w / 2, k.y + k.h / 2 + (hit ? 1.5 : 0))
    c.rotate(Math.PI)
    c.scale(1, 0.71)
    c.fillStyle = '#5c5752'
    c.font = '550 ' + (k.h < 4 ? 5.6 : 8.3) + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(legend, 0, 0.5, k.w - 1)
    c.restore()
  }

  // Each key has two rasterized poses. Keep their pixel origins aligned to the
  // board, including the sloped bevels and both parts of the ISO Return key.
  function capTile(key, m) {
    const parts = key.arm ? [key, key.arm] : [key]
    const left = Math.min(...parts.map(p => p.x)) - 10
    const right = Math.max(...parts.map(p => p.x + p.w)) + 10
    const top = Math.min(...parts.map(p => p.y)) - 3
    const bottom = Math.max(...parts.map(p => p.y + 2 * p.h)) + 3
    const x = Math.floor(m.e + left * m.a), y = Math.floor(m.f + top * m.d)
    return { key, x, y, w: Math.ceil(m.e + right * m.a) - x,
      h: Math.ceil(m.f + bottom * m.d) - y }
  }
  class KeyboardLayer {
    prepare(keys, config, m) {
      this.keys = keys
      this.x = Math.floor(m.e + 82 * m.a)
      this.y = Math.floor(m.f + 322 * m.d)
      this.width = Math.ceil(m.e + 505 * m.a) - this.x
      this.height = Math.ceil(m.f + 410 * m.d) - this.y
      this.surface = new OffscreenCanvas(this.width, this.height)
      this.case = new OffscreenCanvas(this.width, this.height)
      const deck = this.case.getContext('2d')
      deck.setTransform(m.a, 0, 0, m.d, m.e - this.x, m.f - this.y)
      paintCase(deck)
      this.tiles = keys.map(key => capTile(key, m)).reverse()
      // Pack sprites in rows instead of allocating a canvas for every key.
      const columns = 8, cellW = Math.max(...this.tiles.map(t => t.w))
      const cellH = Math.max(...this.tiles.map(t => t.h))
      this.atlas = new OffscreenCanvas(columns * cellW, 2 * cellH * Math.ceil(keys.length / columns))
      const atlas = this.atlas.getContext('2d')
      this.tiles.forEach((t, i) => {
        t.u = (i % columns) * cellW
        t.v = Math.floor(i / columns) * 2 * cellH
        t.pressedV = t.v + cellH
        for (const pressed of [false, true]) {
          const v = pressed ? t.pressedV : t.v
          atlas.setTransform(m.a, 0, 0, m.d, m.e - t.x + t.u, m.f - t.y + v)
          paintCap(atlas, t.key, pressed, config.keyLegends !== false, config.lang)
        }
      })
      this.pressed = null
    }
    draw(c, keys, config, held, paws, time, basis) {
      const current = c.getTransform()
      const m = basis || current
      const signature = [m.a, m.d, m.e, m.f, config.lang, config.keyLegends].join('|')
      if (keys !== this.keys || signature !== this.signature) {
        this.prepare(keys, config, m)
        this.signature = signature
      }
      const pressed = new Set(held.keys())
      for (const paw of paws) {
        if (paw?.code && time - paw.t < 132) pressed.add(paw.code)
      }
      const previous = this.pressed
      const dirty = previous && this.tiles.filter(t => pressed.has(t.key.code) !== previous.has(t.key.code))
      if (!previous || dirty.length) {
        const layer = this.surface.getContext('2d')
        layer.save()
        if (dirty) {
          layer.beginPath()
          for (const t of dirty) layer.rect(t.x - this.x, t.y - this.y, t.w, t.h)
          layer.clip()
        }
        layer.clearRect(0, 0, this.width, this.height)
        layer.drawImage(this.case, 0, 0)
        // A lowered bevel may expose its neighbour. Composite nearby keys in
        // their original back-to-front order, including the ISO return arm.
        for (const t of this.tiles) {
          if (dirty && !dirty.some(r => t.x < r.x + r.w && r.x < t.x + t.w &&
              t.y < r.y + r.h && r.y < t.y + t.h)) continue
          const v = pressed.has(t.key.code) ? t.pressedV : t.v
          layer.drawImage(this.atlas, t.u, v, t.w, t.h, t.x - this.x, t.y - this.y, t.w, t.h)
        }
        layer.restore()
        this.pressed = pressed
      }
      c.save()
      const scale = current.a / m.a
      c.setTransform(scale, 0, 0, scale, current.e - scale * m.e, current.f - scale * m.f)
      c.drawImage(this.surface, this.x, this.y)
      c.restore()
    }
  }
  globalThis.PawKeys = { layout, KeyboardLayer }
})()
