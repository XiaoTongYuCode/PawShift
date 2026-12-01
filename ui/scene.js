;(() => {
  const { path, ellipse, round, ink } = PawArt
  const CX = 270,
    CY = 329
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
  const smooth = (n) => ((n = clamp(n)), n * n * (3 - 2 * n))
  const lerp = (a, b, t) => a + (b - a) * t
  // Resting blinks have an asymmetric lid motion and varying intervals.
  function eyelids(seconds) {
    if (seconds < 2.4) return 1
    const cycle = (seconds - 2.4) % 13.1
    const t = cycle >= 9.8 ? cycle - 9.8 : cycle >= 4.1 ? cycle - 4.1 : cycle
    if (t > 0.29) return 1
    const closed = t < 0.09 ? smooth(t / 0.09) : 1 - smooth((t - 0.09) / 0.2)
    return 1 - 0.965 * closed
  }
  class Scene {
    constructor(canvas, options = {}) {
      this.canvas = canvas
      this.ctx = canvas.getContext('2d')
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
      this.lastPaint = 0
      this.aim = [0, 0]
      this.pointer = [0, 0]
      this.particles = []
      this.paws = [null, null]
      this.lastPaw = 0
      this.keyAim = 0
      this.keyDirection = 0
      this.lastTap = -1e4
      this.dip = 0
      this.buttons = new Set()
      this.mouse = { x: 0, y: 0, t: -1e4, button: 0, click: -1e4 }
      this.caps = false
      this.shift = null
      this.started = performance.now()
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
        (!this.conf.sync && prev.sync)
      )
        this.clear()
      this.wake()
    }
    clear() {
      this.lastTap = -1e4
      this.dip = 0
      this.reach = 0
      this.lean = 0
      this.keyDirection = this.keyAim = 0
      this.mouse.x = this.mouse.y = 0
      this.pointer = [0, 0]
      this.aim = [0, 0]
      this.gaze = [0, 0]
      this.particles = []
      this.paws = [null, null]
      this.buttons.clear()
      this.mouse.t = this.mouse.click = -1e4
      this.caps = false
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
      const previous = this.cat
      this.shift =
        this.conf.exchange && previous !== cat
          ? { from: previous, to: cat, at: now, voiced: false }
          : null
      this.cat = cat
      this.clear()
      this.wake()
    }
    input(e, t = performance.now(), demo = false) {
      if (this.conf.paused && !demo) return
      if (e.type === 'gaze') {
        if (this.conf.privacy) return
        this.gaze = [e.x, e.y]
        this.wake()
        return
      }
      if (e.type === 'caps') {
        this.caps = !this.conf.privacy && e.caps
        this.wake()
        return
      }
      const keys = PawKeys.layout(this.conf.layout, this.conf.platform)
      if (e.type === 'tap' || e.type === 'key') {
        const key =
          !this.conf.privacy && e.type === 'key'
            ? keys.find((k) => k.code === e.code)
            : null
        this.caps = !this.conf.privacy && Boolean(e.caps)
        this.lastTap = t
        const center = key ? key.x + key.w / 2 : CX
        const index = key
          ? key.code === 'Space' || center >= 303.5
            ? 1
            : 0
          : 1 - this.lastPaw
        this.lastPaw = index
        this.keyDirection = key ? clamp((center - CX) / 143, -1, 1) : 0
        const x = key ? center : CX + (index ? 31 : -31),
          y = key ? key.y + key.h / 2 : CY + 12
        const from = this.pawAt(index, t)
        this.paws[index] = { x, y, t, from, code: key?.code }
        if (this.conf.privacy) {
          this.paws = [
            { x: CX - 30, y: CY + 2, t },
            { x: CX + 30, y: CY + 2, t }
          ]
        }
        this.mouse.t = -1e4
        if (this.conf.labels && e.code && !this.conf.privacy)
          this.particles.push({
            x,
            y,
            t,
            label:
              (e.code === 'Space'
                ? this.conf.lang === 'zh'
                  ? '空格'
                  : 'Space'
                : key?.label) || e.code.replace('Numpad', 'Num ')
          })
        if (this.audio && !this.conf.privacy)
          PawSound.play(
            this.conf.keySound,
            this.conf.keyVolume,
            key ? Math.floor(key.x) : 0
          )
      } else if (!this.conf.privacy) {
        if (e.type === 'move') {
          if (Number.isFinite(e.gx)) this.gaze = [e.gx, e.gy]
          const m = this.mouse
          m.x = clamp(m.x - e.x * 0.27, -43, 24)
          m.y = clamp(m.y - e.y * 0.27, -31, 34)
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
            this.particles.push({
              x: 89,
              y: 342,
              t,
              label:
                (this.conf.lang === 'zh'
                  ? ['', '左键', '右键', '中键', '后退', '前进', '上滚', '下滚']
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
            })
          if (this.audio && e.button <= 5)
            PawSound.play(this.conf.mouseSound, this.conf.mouseVolume, e.button)
        }
      }
      this.particles = this.particles.slice(-7)
      this.wake()
    }
    pawAt(i, t) {
      const lift = this.conf.privacy ? 0 : this.dip
      const base = [(i ? 1 : -1) * (30 - lift * 6), -3 - lift * 87],
        p = this.paws[i]
      if (!p) return base
      const age = Math.max(0, t - p.t)
      const key = [p.x - CX, p.y - CY]
      const landing = age <= 68
      const u = landing ? smooth(age / 68) : smooth((age - 111) / 112)
      const from = landing ? p.from || base : key
      const to = landing ? key : base
      const bend = Math.sin(Math.PI * u)
      return [
        lerp(from[0], to[0], u) - (i ? 1 : -1) * bend * (landing ? 2 : 6),
        lerp(from[1], to[1], u) -
          bend * (this.conf.privacy ? 4 : landing ? 8 : 11)
      ]
    }
    setVisible(value) {
      if (!value) this.buttons.clear()
      this.visible = value
      clearTimeout(this.sleep)
      cancelAnimationFrame(this.frame)
      this.frame = 0
      if (value) this.wake()
    }
    wake() {
      if (!this.visible || this.frame) return
      clearTimeout(this.sleep)
      this.frame = requestAnimationFrame((t) => {
        this.frame = 0
        this.paint(t)
        if (!this.visible) return
        const blinkSoon =
          eyelids((t - this.started) / 1000 + 0.05) < 1 ||
          eyelids((t - this.started) / 1000) < 1
        const following =
          Math.abs(this.gaze[0] - this.aim[0]) +
            Math.abs(this.gaze[1] - this.aim[1]) >
          0.025
        const active =
          this.shift ||
          this.particles.length ||
          t - this.lastTap < 1550 ||
          t - this.mouse.t < 700 ||
          following ||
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
      const secs = t / 1000,
        keys = PawKeys.layout(this.conf.layout, this.conf.platform),
        m = this.mouse,
        dt = Math.min(64, Math.max(0, t - this.lastPaint))
      this.lastPaint = t
      const follow = 1 - Math.exp(-dt / 66),
        target = this.buttons.size ? 1 : 1 - smooth((t - m.t - 175) / 195)
      this.reach = lerp(this.reach, target, follow)
      this.lean = lerp(this.lean, this.reach, 1 - Math.exp(-dt / 142))
      for (let i = 0; i < 2; i++) {
        this.pointer[i] = lerp(this.pointer[i], i ? m.y : m.x, follow)
        this.aim[i] = lerp(this.aim[i], this.gaze[i], follow)
      }
      const reach = this.reach,
        mx = 89 + this.pointer[0],
        my = 353 + this.pointer[1]
      ellipse(c, 290, 395, 198, 8, 'rgba(47,51,47,.12)')
      c.save()
      c.translate(42, 50)
      path(
        c,
        'M96 283 Q98 278 106 278 L417 278 Q425 278 428 284 L445 342 Q448 352 437 354 L83 354 Q73 352 77 343Z',
        '#29292c',
        ink,
        1.8
      )
      path(
        c,
        'M98 282 Q101 280 106 280 L416 280 Q422 280 423 284 L438 340 Q440 346 432 346 L88 346 Q81 346 83 341Z',
        '#b6aea4',
        ink,
        1.1
      )
      c.restore()
      for (const k of keys) {
        const hit = this.paws.some((p) => p?.code === k.code && t - p.t < 132)
        const fill = hit
          ? '#ffd081'
          : k.code === 'Escape' || k.code === 'Enter'
            ? '#dfad65'
            : /^(Shift|Control|Alt|Meta|Backspace|Tab|Caps|Arrow)/.test(k.code)
              ? '#e4dfd3'
              : '#faf5e9'
        const sections = k.arm ? [k.arm, k] : [k]
        for (const cap of sections) {
          if (cap.h > 6)
            round(c, cap.x, cap.y + 0.8, cap.w, cap.h + 0.35, 1.8, '#bbaf9e')
          round(
            c,
            cap.x,
            cap.y + (hit ? 1 : 0),
            cap.w,
            cap.h,
            1.6,
            fill,
            '#a49b8c',
            0.65
          )
        }
        if (k.arm) {
          const a = k.arm,
            l = Math.max(a.x, k.x),
            r = Math.min(a.x + a.w, k.x + k.w)
          c.fillStyle = fill
          c.fillRect(l + 0.6, k.y + k.h - 1, r - l - 1.2, a.y - k.y - k.h + 2)
        }
        c.fillStyle = ink
        c.font = '600 ' + (k.h < 6 ? '4' : '6') + 'px sans-serif'
        c.textAlign = 'center'
        c.save()
        c.translate(k.x + k.w / 2, k.y + k.h / 2)
        c.rotate(Math.PI)
        if (this.conf.keyLegends !== false)
          c.fillText(k.label, 0, k.h < 6 ? 1.5 : 2.2, k.w - 1)
        c.restore()
      }
      ellipse(c, mx, my + 16, 19, 5, 'rgba(47,51,47,.12)')
      c.save()
      c.translate(mx, my)
      c.rotate(0.4)
      c.scale(1.22, 1.05)
      const btn = m.button,
        pressed = (code) =>
          this.buttons.has(code) || (t - m.click < 155 && btn === code)
      const shell =
        'M-17 14 Q-22 -2 -15 -16 Q-7 -29 9 -24 Q21 -20 20 1 Q21 18 11 23 Q-8 31 -17 14Z'
      c.save()
      c.translate(0, 3)
      path(c, shell, '#b3aa9e', '#776b5d', 1.25)
      c.restore()
      path(c, shell, '#f6f2e9', '#796954', 1.15)
      if (pressed(1))
        path(c, 'M1 -3 Q10 -6 19 -3 Q21 15 10 22 Q5 25 1 24Z', '#ead4ba')
      if (pressed(2))
        path(c, 'M-17 0 Q-7 -4 1 -3 L1 24 Q-11 25 -16 15Z', '#ead4ba')
      path(c, 'M-17 0 Q-2 -6 19 -3 M1 -3 L1 23', null, '#9e968c', 1)
      round(
        c,
        -2,
        2,
        6,
        11,
        2.8,
        pressed(3) ? '#a98a59' : '#cfad6d',
        '#8c7b60',
        0.8
      )
      if ((btn === 6 || btn === 7) && t - m.click < 220) {
        const spin = ((t - m.click) / 48) % 3
        for (let k = 0; k < 3; k++)
          round(
            c,
            -1,
            3 + ((k * 3 + (btn === 6 ? spin : 3 - spin)) % 8),
            4,
            0.9,
            0.4,
            '#805e35'
          )
      }
      for (let i = 0; i < 2; i++)
        round(
          c,
          17,
          -8 + i * 6,
          2.4,
          4,
          1,
          pressed(4 + i) ? '#e59460' : '#b8b0a6'
        )
      c.restore()
      const blink = this.conf.reducedMotion
        ? 1
        : eyelids((t - this.started) / 1000)
      const strikeAge = t - this.lastTap
      const ready = 1 - smooth((strikeAge - 450) / 565)
      this.dip = lerp(
        this.dip,
        ready,
        1 - Math.exp(-dt / (ready > this.dip ? 112 : 105))
      )
      this.keyAim = lerp(
        this.keyAim,
        this.keyDirection * (1 - smooth((strikeAge - 95) / 320)),
        1 - Math.exp(-dt / 94)
      )
      const paws = [this.pawAt(0, t), this.pawAt(1, t)]
      paws[0] = [
        lerp(paws[0][0], mx - CX, reach),
        lerp(paws[0][1], my - CY - 6, reach)
      ]
      const rest = {
        typing: this.dip,
        t: this.conf.reducedMotion ? 0 : secs,
        reach: this.lean,
        yaw: -0.16 * this.lean,
        headYaw: this.aim[0] * 0.37 * (1 - this.dip),
        keyAim: this.keyAim,
        propOffset: this.pointer,
        look: this.aim,
        paws,
        blink: lerp(blink, 1, this.dip),
        caps: this.caps
      }
      if (this.shift) {
        const h = this.shift,
          u = (t - h.at) / 1000
        if (u >= 10.32) {
          this.shift = null
          PawRig.draw(c, this.cat, CX, CY, rest)
          const next = this.queued
          this.queued = null
          if (next) this.change(next, t)
        } else {
          const poses = PawRig.handover(u, CX)
          for (const [id, q] of [
            [h.from, poses.outgoing],
            [h.to, poses.incoming]
          ]) {
            PawRig.draw(c, id, q.x, CY, {
              ...q,
              t: secs,
              blink: q.arch > 0.4 ? 1 : blink,
              look: [q.yaw * 0.75, 0]
            })
          }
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
      } else PawRig.draw(c, this.cat, CX, CY, rest)
      if (this.caps && !this.conf.privacy && !this.shift) {
        round(c, CX + 60, 28, 32, 25, 10, '#f5c17b', ink)
        c.fillStyle = ink
        c.font = 'bold 16px sans-serif'
        c.textAlign = 'center'
        c.fillText('⇪', CX + 76, 46)
      }
      this.particles = this.particles.filter((v) => t - v.t < 1130)
      if (!this.shift)
        for (const p of this.particles) {
          const a = clamp((t - p.t) / 1130),
            x = clamp(p.x + (p.x - CX) * 0.11 * a, 45, 535),
            y = p.y - 23 - 142 * a
          c.save()
          c.globalAlpha = smooth(a / 0.055) * (1 - smooth((a - 0.64) / 0.36))
          c.font = 'bold 19px sans-serif'
          const w = Math.max(34, c.measureText(p.label).width + 16)
          round(c, x - w / 2, y - 16, w, 28, 9, '#fff9e9', ink, 1.8)
          c.fillStyle = ink
          c.textAlign = 'center'
          c.fillText(p.label, x, y + 3)
          c.restore()
        }
    }
  }
  globalThis.PawScene = Scene
})()
