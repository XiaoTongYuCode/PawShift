;(() => {
  const { path, ellipse, round, ink } = PawArt
  const CX = 270,
    CY = 329
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
  const smooth = (n) => ((n = clamp(n)), n * n * (3 - 2 * n))
  const lerp = (a, b, t) => a + (b - a) * t
  // The lid has its own clock. A tap, a held chord or a mouse gesture
  // changes the gaze direction without resetting the next blink.
  function eyelids(t) {
    if (t < 0 || t > 0.353) return 1
    if (t < 0.135) return lerp(1, 0.075, smooth(t / 0.135))
    return lerp(0.075, 1, smooth((t - 0.145) / 0.208))
  }
  class Scene {
    constructor(canvas, options = {}) {
      this.canvas = canvas
      this.ctx = canvas.getContext('2d')
      this.board = new PawKeys.KeyboardLayer()
      this.conf = {
        cat: 'cinder',
        layout: 'us',
        labels: true,
        exchange: true,
        ...options
      }
      this.cat = this.conf.cat
      this.queued = null
      this.reach = 0
      this.lean = 0
      this.shoulderX = 0
      this.lastPaint = 0
      this.aim = [0, 0]
      this.eyeAim = [0, 0]
      this.pointer = [0, 0]
      this.labelSequence = 0
      this.particles = []
      this.paws = [null, null]
      this.lastPaw = 0
      this.keyAim = 0
      this.keyDirection = 0
      this.lastTap = this.lastPressAt = -1e4
      this.keyEyeAim = 0
      this.lastGazeMove = -Infinity
      this.strokeTime = 0
      this.softEyes = 0
      this.dip = 0
      this.buttons = new Set()
      this.heldKeys = new Map()
      this.lastActivity = -Infinity
      this.sleepiness = 0
      this.mouse = { x: 0, y: 0, t: -1e4, button: 0, click: -1e4 }
      this.caps = Boolean(options.initialCaps)
      this.capsFrom = Number(this.caps)
      this.capsChanged = -Infinity
      this.shift = null
      this.started = performance.now()
      this.nextBlink = 2.1 + Math.random() * 2.4
      this.frame = 0
      this.sleep = 0
      this.visible = true
      this.gaze = [0, 0]
      this.audio = false
      this.observer = new ResizeObserver(() => this.wake())
      this.observer.observe(canvas)
      this.wake()
    }
    configure(next, now = performance.now()) {
      const prev = this.conf
      this.conf = { ...prev, ...next }
      if (next.cat) this.change(next.cat, now)
      if (
        this.conf.privacy ||
        this.conf.paused ||
        (!this.conf.sync && prev.sync) ||
        (prev.listening && this.conf.listening === false)
      )
        this.clear()
      this.wake()
    }
    clear() {
      this.lastTap = this.lastPressAt = -1e4
      this.keyEyeAim = 0
      this.lastGazeMove = -Infinity
      this.strokeTime = 0
      this.softEyes = 0
      this.dip = 0
      this.reach = 0
      this.lean = 0
      this.shoulderX = 0
      this.keyDirection = this.keyAim = 0
      this.mouse.x = this.mouse.y = 0
      this.pointer = [0, 0]
      this.aim = [0, 0]
      this.eyeAim = [0, 0]
      this.gaze = [0, 0]
      this.particles = []
      this.paws = [null, null]
      this.buttons.clear()
      this.heldKeys.clear()
      this.mouse.t = this.mouse.click = -1e4
      this.caps = false
      this.capsFrom = 0
      this.capsChanged = -Infinity
    }
    capsOpacity(t) {
      return lerp(
        this.capsFrom,
        Number(this.caps),
        smooth((t - this.capsChanged) / 210)
      )
    }
    setCaps(enabled, t, initial = false) {
      if (typeof enabled !== 'boolean' || this.conf.privacy || this.conf.paused)
        return
      if (enabled === this.caps) return
      this.capsFrom = initial ? Number(enabled) : this.capsOpacity(t)
      this.capsChanged = initial ? -Infinity : t
      this.caps = enabled
    }
    change(cat, now = performance.now()) {
      if (!PawArt.cats[cat]) return
      if (!this.conf.exchange || this.conf.reducedMotion) {
        this.cat = cat
        this.shift = null
        this.queued = null
        this.wake()
        return
      }
      if (this.shift) {
        this.queued = cat === this.cat ? null : cat
        return
      }
      if (cat === this.cat) return
      this.lastActivity = now
      const previous = this.cat
      this.shift =
        this.conf.exchange && previous !== cat
          ? { from: previous, to: cat, at: now, voiced: false }
          : null
      this.cat = cat
      this.particles = []
      this.wake()
    }
    input(e, t = performance.now(), demo = false) {
      if (this.conf.paused && !demo) return
      if (e.type === 'gaze') {
        if (this.conf.privacy) return
        if (Math.abs(this.gaze[0] - e.x) + Math.abs(this.gaze[1] - e.y) > 0.003)
          this.lastActivity = this.lastGazeMove = t
        this.gaze = [e.x, e.y]
        this.wake()
        return
      }
      if (e.type === 'demoEnd') {
        for (const [code, held] of this.heldKeys)
          if (held.sources.has(true)) this.releaseKey(code, t, true)
        this.wake()
        return
      }
      if (e.type === 'keyUp') {
        if (this.heldKeys.has(e.code)) {
          this.releaseKey(e.code, t, demo)
          this.lastActivity = t
          this.wake()
        }
        return
      }
      if (!e.initial) this.lastActivity = t
      if (e.type === 'caps') {
        this.setCaps(e.caps, t, e.initial === true)
        this.wake()
        return
      }
      const keys = PawKeys.layout(this.conf.layout, this.conf.platform)
      if (e.type === 'tap' || e.type === 'key') {
        const key =
          !this.conf.privacy && e.type === 'key'
            ? keys.find((k) => k.code === e.code)
            : null
        this.setCaps(e.caps, t)
        if (e.held && this.heldKeys.has(e.code)) {
          this.heldKeys.get(e.code).sources.add(demo)
          return
        }
        const quick =
          this.conf.privacy || this.conf.reducedMotion
            ? 0
            : 1 - smooth((t - this.lastPressAt - 85) / 125)
        this.lastPressAt = t
        const usingMouse =
          this.buttons.size > 0 || (this.reach > 0.35 && t - this.mouse.t < 145)
        this.lastTap = t
        const center = key ? key.x + key.w / 2 : CX
        const index = key
          ? usingMouse || key.code === 'Space' || center >= 303.5
            ? 1
            : 0
          : 1 - this.lastPaw
        this.lastPaw = index
        this.keyDirection = key ? clamp((center - CX) / 143, -1, 1) : 0
        const x = key ? center : CX + (index ? 31 : -31),
          y = key ? key.y + key.h / 2 : CY + 12
        const from = this.pawAt(index, t)
        this.paws[index] = { x, y, t, from, code: key?.code, quick }
        if (key && e.held && !this.conf.privacy)
          this.heldKeys.set(key.code, {
            index,
            x,
            y,
            sources: new Set([demo]),
            at: t
          })
        if (this.conf.privacy) {
          this.paws = [
            { x: CX - 30, y: CY + 2, t },
            { x: CX + 30, y: CY + 2, t }
          ]
        }
        if (!usingMouse) this.mouse.t = -1e4
        if (this.conf.labels && e.code && !this.conf.privacy)
          this.floatLabel(
            x,
            Math.min(0, y - 340),
            t,
            (e.code === 'Space'
              ? this.conf.lang === 'zh'
                ? '空格'
                : 'Space'
              : key?.label) || e.code.replace('Numpad', 'Num ')
          )
        if (this.audio && !this.conf.privacy)
          PawSound.play(
            this.conf.keySound,
            this.conf.keyVolume,
            key ? Math.floor(key.x) : 0
          )
      } else if (!this.conf.privacy) {
        if (e.type === 'move') {
          if (Number.isFinite(e.gx) && Number.isFinite(e.gy)) {
            if (
              Math.abs(this.gaze[0] - e.gx) + Math.abs(this.gaze[1] - e.gy) >
              0.003
            )
              this.lastGazeMove = t
            this.gaze = [e.gx, e.gy]
          }
          const m = this.mouse
          m.x = clamp(m.x - e.x * 0.27, -32, 14)
          m.y = clamp(m.y - e.y * 0.27, -22, 24)
          m.t = t
        }
        if (e.type === 'buttonUp') {
          this.buttons.delete(e.button)
          this.mouse.t = t
        }
        if (e.type === 'button') {
          if (e.held && e.button <= 5) this.buttons.add(e.button)
          const m = this.mouse
          m.t = m.click = t
          m.button = e.button
          if (this.conf.labels)
            this.floatLabel(
              89 + this.pointer[0],
              Math.min(0, this.pointer[1]),
              t,
              (this.conf.lang === 'zh'
                ? [
                    '',
                    '左键',
                    '右键',
                    '中键',
                    '后退键',
                    '前进键',
                    '上滚',
                    '下滚'
                  ]
                : [
                    '',
                    'Left',
                    'Right',
                    'Middle',
                    'Back',
                    'Forward',
                    'Scroll ↑',
                    'Scroll ↓'
                  ])[e.button] || '•'
            )
          if (this.audio && e.button <= 5)
            PawSound.play(this.conf.mouseSound, this.conf.mouseVolume, e.button)
        }
      }
      this.particles = this.particles.slice(-7)
      this.wake()
    }
    releaseKey(code, t, demo) {
      const held = this.heldKeys.get(code)
      if (!held) return
      if (
        demo !== undefined &&
        (!held.sources.delete(demo) || held.sources.size)
      )
        return
      if (t - held.at > 185) this.lastTap = t
      this.heldKeys.delete(code)
      const p = this.paws[held.index]
      if (p?.code !== code) return
      p.released = t
      const remaining = [...this.heldKeys].findLast(
        ([, v]) => v.index === held.index
      )
      if (remaining) {
        const [old, v] = remaining
        this.paws[held.index] = {
          x: v.x,
          y: v.y,
          t,
          code: old,
          from: this.pawAt(held.index, t)
        }
      }
    }
    floatLabel(x, rise, t, label) {
      // Each new key or mouse label takes the next direction in the drift
      // cycle, even when a chord launches several labels in the same frame.
      this.labelSequence++
      const drift = 12 * Math.sin(this.labelSequence * 2.4)
      this.particles.push({ x, y: CY - 20 + rise, t, label, drift })
    }
    pawAt(i, t) {
      const lift = this.conf.privacy ? 0 : this.dip
      const base = [lerp(i ? 24 : -29, i ? 24 : -24, lift), -3 - lift * 87],
        p = this.paws[i]
      if (!p) return base
      const age = Math.max(0, t - p.t)
      const key = [p.x - CX, p.y - CY]
      const quick = p.quick || 0
      const travel = lerp(94, 48, quick)
      const landing = age <= travel
      const releaseAt = this.heldKeys.has(p.code)
        ? Infinity
        : Math.max(p.t + lerp(117, 65, quick), p.released ?? -Infinity)
      // Release has a fast middle stroke and a soft settle into the curl.
      const elapsed = Math.max(0, t - releaseAt) / lerp(49, 29, quick)
      const press = (fraction) => 1 - Math.pow(1 - clamp(fraction), 2.85)
      const u = landing
        ? press(age / travel)
        : 1 - (1 + elapsed) * Math.exp(-elapsed)
      const from = landing ? p.from || base : key
      const to = landing ? key : base
      // Reach laterally just ahead of pressing down on the cap.
      const across = landing ? press(age / (travel * 0.9)) : u
      const bend = Math.sin(Math.PI * u)
      // Two quick strokes on the same side still clear the previous cap.
      // Most of the lift happens before the toe settles onto the new key.
      const clearance = landing
        ? quick *
          24 *
          smooth((from[1] + 65) / 60) *
          Math.sin(Math.PI * clamp(age / travel))
        : 0
      return [
        lerp(from[0], to[0], across) - (i ? 1 : -1) * bend * (landing ? 2 : 6),
        lerp(from[1], to[1], u) -
          bend * (this.conf.privacy ? 4 : landing ? 6 : 11) -
          clearance
      ]
    }
    setVisible(value) {
      if (!value) {
        this.buttons.clear()
        for (const code of this.heldKeys.keys())
          this.releaseKey(code, performance.now())
      }
      this.visible = value
      clearTimeout(this.sleep)
      cancelAnimationFrame(this.frame)
      this.frame = 0
      if (value) this.wake()
    }
    blinkAt(elapsed) {
      if (elapsed > this.nextBlink + 0.353) {
        const delay = 3.3 + Math.random() * 2.4
        this.nextBlink += delay
        if (this.nextBlink < elapsed) this.nextBlink = elapsed + delay
      }
      return eyelids(elapsed - this.nextBlink)
    }
    wake() {
      if (!this.visible || this.frame) return
      clearTimeout(this.sleep)
      this.frame = requestAnimationFrame((t) => {
        this.frame = 0
        this.paint(t)
        if (!this.visible) return
        const untilBlink = this.nextBlink - (t - this.started) / 1000
        const blinkSoon = untilBlink <= 0.05 && untilBlink >= -0.353
        const following =
          Math.abs(this.gaze[0] - this.aim[0]) +
            Math.abs(this.gaze[1] - this.aim[1]) >
          0.025
        const active =
          this.shift ||
          this.particles.length ||
          t - this.lastTap < 1550 ||
          t - this.capsChanged < 620 ||
          t - this.mouse.t < 1100 ||
          following ||
          this.strokeTime > 0 ||
          this.softEyes > 0.001 ||
          blinkSoon
        if (active) this.wake()
        else if (!this.conf.reducedMotion)
          this.sleep = setTimeout(() => this.wake(), 25)
      })
    }
    paint(t) {
      const c = this.ctx,
        el = this.canvas,
        rect = el.getBoundingClientRect(),
        d = Math.min(devicePixelRatio || 1, 2)
      const width = Math.round(rect.width * d),
        height = Math.round(rect.height * d)
      if (!width || !height) return
      if (el.width !== width || el.height !== height) {
        el.width = width
        el.height = height
      }
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, width, height)
      const floating = this.conf.framing === 'desktop',
        W = floating ? 888 : 650,
        H = floating ? 756 : 495
      const s = Math.min(width / W, height / H)
      c.setTransform(s, 0, 0, s, (width - W * s) / 2, (height - H * s) / 2)
      c.translate(floating ? 88 : 35, floating ? 210 : 50)
      const elapsed = Math.max(0, (t - this.started) / 1000),
        secs = t / 1000,
        keys = PawKeys.layout(this.conf.layout, this.conf.platform),
        m = this.mouse,
        dt = Math.min(64, Math.max(0, t - this.lastPaint))
      this.lastPaint = t
      const follow = 1 - Math.exp(-dt / 66),
        target = this.buttons.size ? 1 : 1 - smooth((t - m.t - 445) / 220)
      this.reach = lerp(this.reach, target, follow)
      // The paw meets the mouse first. The chest follows the load more
      // slowly on the way out, then straightens as the wrist releases it.
      const leanTime = this.reach > this.lean ? 196 : 103
      this.lean = lerp(this.lean, this.reach, 1 - Math.exp(-dt / leanTime))
      // During a reversal the pupils find the pointer before the face turns.
      const headFollow = 1 - Math.exp(-dt / 152)
      const eyeFollow = 1 - Math.exp(-dt / 91)
      for (let i = 0; i < 2; i++) {
        this.pointer[i] = lerp(this.pointer[i], i ? m.y : m.x, follow)
        this.aim[i] = lerp(this.aim[i], this.gaze[i], headFollow)
        this.eyeAim[i] = lerp(this.eyeAim[i], this.gaze[i], eyeFollow)
      }
      this.shoulderX = lerp(
        this.shoulderX,
        this.pointer[0],
        1 - Math.exp(-dt / 133)
      )
      const reach = this.reach,
        mx = 88.2 + this.pointer[0],
        my = 352.9 + this.pointer[1]
      this.board.draw(c, keys, this.conf, this.heldKeys, this.paws, t)
      ellipse(c, mx, my + 16, 19, 5, 'rgba(47,51,47,.12)')
      c.save()
      c.translate(mx - 7, my + 4.5)
      const btn = m.button,
        pressed = (code) =>
          this.buttons.has(code) || (t - m.click < 155 && btn === code)
      // Ground-plane projection of the mouse. The button split bends towards
      // the wheel and the near rim remains visible beneath the finger buttons.
      const shell =
        'M-21.5 8.4 C-23.6 .5 -20.8 -15.8 -13.1 -24 C-5.4 -32.2 5.8 -34.5 14.6 -34.1 C23.3 -33.8 31.2 -31.7 32.3 -23.8 C33.3 -16 25.9 -.4 20.3 6.2 C14.7 12.7 7.6 15.5 .1 16.3 C-7.3 17.1 -19.4 16.3 -21.5 8.4Z'
      c.save()
      c.translate(0, 3.8)
      path(c, shell, '#a69e96', '#625d5b', 1.45)
      c.restore()
      path(
        c,
        shell,
        PawArt.gradient(c, 0, -30, 9, 19, [
          [0, '#fcfaf1'],
          [0.67, '#f8f6ed'],
          [1, '#ebe7df']
        ]),
        '#7d766e',
        1.25
      )
      if (pressed(1))
        path(c, 'M5 -15 Q16 -12 29 -8 Q21 10 11 14 Q4 18 -5 18Z', '#ead4ba')
      if (pressed(2))
        path(c, 'M-20 -8 Q-8 -11 5 -15 L-5 18 Q-21 19 -22 9Z', '#ead4ba')
      path(
        c,
        'M-20 -8 C-10 -10 0 -15 5 -15 Q13 -14 29 -8 M5 -15 L-5 17',
        null,
        '#b5aa98',
        1.15
      )
      c.save()
      c.rotate(0.31)
      round(
        c,
        -3.35,
        -5.65,
        6.7,
        11.3,
        3.45,
        pressed(3) ? '#ad8a55' : '#e0b56b',
        '#756b60',
        1.05
      )
      path(c, 'M-2.6 -.9 Q0 -.1 2.6 -.9', null, '#998059', 0.95)
      if ((btn === 6 || btn === 7) && t - m.click < 220) {
        const spin = ((t - m.click) / 48) % 3
        for (let k = 0; k < 3; k++)
          round(
            c,
            -2,
            -4 + ((k * 3 + (btn === 6 ? spin : 3 - spin)) % 8),
            4,
            0.9,
            0.4,
            '#805e35'
          )
      }
      c.restore()
      // Both thumb buttons follow the sloping sidewall. Their recesses
      // remain visible once the press animation has faded.
      for (const [i, button] of [
        'M28.1 -18.5 Q28.5 -18.9 31.1 -18.2 L29.5 -12.5 L25.9 -12.9Z',
        'M25.6 -11.8 L29 -11.4 L26.5 -6.1 L23 -6.3Z'
      ].entries()) {
        path(c, button, pressed(4 + i) ? '#cb8b57' : '#e8e2d9', '#b8ada0', 0.9)
      }
      c.restore()
      const quietFor = t - Math.max(this.started, this.lastActivity)
      const sleeping =
        quietFor >= 25000 &&
        !this.shift &&
        !this.heldKeys.size &&
        !this.buttons.size
      this.sleepiness = lerp(
        this.sleepiness,
        Number(sleeping),
        1 - Math.exp(-dt / (sleeping ? 10 : 42))
      )
      const blink = this.conf.reducedMotion ? 1 : this.blinkAt(elapsed)
      const strikeAge = t - this.lastTap
      const ready = this.heldKeys.size ? 1 : 1 - smooth((strikeAge - 450) / 565)
      this.dip = lerp(
        this.dip,
        ready,
        1 - Math.exp(-dt / (ready > this.dip ? 112 : 105))
      )
      let keyFocus = this.keyDirection * (1 - smooth((strikeAge - 95) / 320))
      if (this.heldKeys.size) {
        let total = 0
        for (const key of this.heldKeys.values()) total += (key.x - CX) / 143
        keyFocus = clamp(total / this.heldKeys.size, -1, 1)
      }
      this.keyAim = lerp(this.keyAim, keyFocus, 1 - Math.exp(-dt / 94))
      this.keyEyeAim = lerp(this.keyEyeAim, keyFocus, 1 - Math.exp(-dt / 36))
      const paws = [this.pawAt(0, t), this.pawAt(1, t)]
      // A key held before grabbing the mouse can pass to the free paw.
      if (
        reach &&
        this.heldKeys.has(this.paws[0]?.code) &&
        !this.heldKeys.has(this.paws[1]?.code) &&
        t - (this.paws[1]?.t ?? -Infinity) > 180
      ) {
        paws[1] = paws[1].map((position, axis) =>
          lerp(position, paws[0][axis], reach)
        )
      }
      paws[0] = [
        lerp(paws[0][0], mx - CX, reach),
        lerp(paws[0][1], my - CY - 6, reach)
      ]
      const keyboardFocus = this.dip * (1 - this.lean)
      const movingGaze =
        t - this.lastGazeMove < 140 &&
        !this.shift &&
        !this.conf.privacy &&
        !this.conf.reducedMotion &&
        Math.abs(this.gaze[0]) < 1 &&
        Math.abs(this.gaze[1]) < 1
      const rest = {
        typing: keyboardFocus,
        keyPaws: this.dip,
        softEyes: this.softEyes,
        cursor: movingGaze
          ? [
              CX + 165 * Math.atanh(this.gaze[0]),
              CY - 250 + 155 * Math.atanh(this.gaze[1])
            ]
          : null,
        t: this.conf.reducedMotion ? 0 : secs,
        tailTime: this.conf.reducedMotion ? 0 : elapsed,
        reach: this.lean,
        armReach: reach,
        yaw: -0.16 * this.lean,
        headYaw: this.aim[0] * 0.37 * (1 - keyboardFocus),
        keyAim: this.keyAim,
        propOffset: [this.shoulderX, this.pointer[1]],
        look: this.aim,
        eyeTarget: [
          lerp(this.eyeAim[0], this.keyEyeAim, keyboardFocus),
          lerp(this.eyeAim[1], 0.98, keyboardFocus)
        ],
        paws,
        blink: blink * (1 - this.softEyes) * (1 - this.sleepiness),
        sleeping: this.sleepiness,
        capsAlpha: this.capsOpacity(t),
        capsLift: this.conf.reducedMotion
          ? 0
          : smooth((t - this.capsChanged) / 120) *
            (1 - smooth((t - this.capsChanged - 175) / 370))
      }
      let overCrown = false
      if (this.shift) {
        const h = this.shift,
          age = (t - h.at) / 1000,
          u = age + 0.36
        if (u >= 10.32) {
          this.shift = null
          PawRig.draw(c, this.cat, CX, CY, rest)
          const next = this.queued
          this.queued = null
          if (next) this.change(next, t)
        } else {
          c.save()
          if (floating) {
            // The sprite stage is inset from the transparent desktop window.
            c.beginPath()
            c.rect(-95, -450, 750, 1200)
            c.clip()
          }
          // The bounds allow space for the farthest paw and raised tail.
          const leftEdge = floating ? -95 : -c.getTransform().e / s
          const rightEdge = floating ? 655 : leftEdge + width / s
          const poses = PawRig.handover(u, CX)
          for (const [id, q] of [
            [h.from, poses.outgoing],
            [h.to, poses.incoming]
          ]) {
            if (q.x < leftEdge - 340 || q.x > rightEdge + 340) continue
            // Join the live pose at both ends, including a held mouse,
            // cursor gaze and Caps Lock that are already active during the exchange.
            const atRest =
              id === h.from ? 1 - smooth(age / 0.42) : smooth((u - 9.67) / 0.65)
            const facingGaze = (q.turnHead ?? q.yaw) * 0.66
            PawRig.draw(c, id, q.x, CY, {
              ...q,
              t: secs,
              tailTime: elapsed,
              yaw: lerp(q.yaw, rest.yaw, atRest),
              turnHead: lerp(q.turnHead ?? q.yaw, rest.headYaw, atRest),
              turnInfluence: 1 - atRest,
              headYaw: rest.headYaw * atRest,
              typing: rest.typing * atRest,
              keyPaws: rest.keyPaws * atRest,
              softEyes: rest.softEyes * atRest,
              keyAim: rest.keyAim * atRest,
              reach: rest.reach * atRest,
              armReach: rest.armReach * atRest,
              propOffset: rest.propOffset,
              paws: paws.map(([x, y], i) => [
                lerp(i ? 24 : -29, x, atRest),
                lerp(-3, y, atRest)
              ]),
              sleeping: rest.sleeping * atRest,
              blink: lerp(1, rest.blink, atRest),
              look: [
                lerp(facingGaze, rest.look[0], atRest),
                rest.look[1] * atRest
              ],
              eyeTarget: [
                lerp(facingGaze, rest.eyeTarget[0], atRest),
                rest.eyeTarget[1] * atRest
              ],
              capsAlpha: rest.capsAlpha * atRest,
              capsLift: rest.capsLift * atRest
            })
          }
          c.restore()
          if (u >= 2.84 && !h.voiced) {
            h.voiced = true
            if (
              this.audio &&
              this.conf.exchangeSound &&
              !this.conf.privacy &&
              !this.conf.paused
            )
              PawSound.play('exchange', 48)
          }
        }
      } else overCrown = PawRig.draw(c, this.cat, CX, CY, rest)
      // A stroke continues across multiple gaze samples. A passing or
      // parked pointer lets the independently timed blink resume.
      this.strokeTime = overCrown ? Math.min(410, this.strokeTime + dt) : 0
      const softened = smooth((this.strokeTime - 145) / 185)
      this.softEyes = lerp(
        this.softEyes,
        softened,
        1 - Math.exp(-dt / (softened > this.softEyes ? 62 : 88))
      )
      this.particles = this.particles.filter((v) => t - v.t < 1150)
      if (!this.shift)
        for (const p of this.particles) {
          const age = Math.max(0, (t - p.t) / 1000)
          const x = clamp(p.x + p.drift * age, 45, 535)
          const y = p.y - 87 * age
          c.save()
          c.globalAlpha = clamp(age / 0.1) * clamp((1.15 - age) * 3)
          c.font = '600 18.75px -apple-system, sans-serif'
          const w = Math.max(37.5, c.measureText(p.label).width + 22)
          round(c, x - w / 2, y - 12, w, 33.5, 10.7, '#595459')
          round(c, x - w / 2, y - 16, w, 33.5, 10.7, '#fffdf6', '#b0aaab', 1.3)
          c.fillStyle = '#302d32'
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.fillText(p.label, x, y)
          c.restore()
        }
    }
  }
  globalThis.PawScene = Scene
})()
