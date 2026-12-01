;(() => {
  const { path, ellipse, round, ink } = PawArt
  const CX = 292,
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
      this.lastPaint = 0
      this.aim = [0, 0]
      this.pointer = [0, 0]
      this.particles = []
      this.paws = [null, null]
      this.turn = 0
      this.lastTap = -1e4
      this.dip = 0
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
      this.pointer = [0, 0]
      this.aim = [0, 0]
      this.gaze = [0, 0]
      this.particles = []
      this.paws = [null, null]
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
        const index = this.turn++ % 2
        const x = key ? key.x + key.w / 2 : CX + (index ? 31 : -31),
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
          const fade = t - m.t > 500 ? 0 : 0.65
          m.x = clamp(m.x * fade - e.x * 0.55, -17, 17)
          m.y = clamp(m.y * fade - e.y * 0.35, -10, 10)
          m.t = t
        }
        if (e.type === 'button') {
          const m = this.mouse
          m.t = m.click = t
          m.button = e.button
          if (this.conf.labels)
            this.particles.push({
              x: 89,
              y: 356,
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
      const base = [i ? 30 : -30, -3 - (this.conf.privacy ? 0 : this.dip * 32)],
        p = this.paws[i]
      if (!p) return base
      const age = t - p.t,
        down = age < 72,
        u = down ? smooth(age / 72) : smooth((age - 72) / 220),
        key = [p.x - CX, p.y - CY]
      const from = down ? p.from || base : key,
        to = down ? key : base,
        bend = Math.sin(Math.PI * u)
      return [
        lerp(from[0], to[0], u) + (down ? 0 : (i ? 1 : -1) * bend * 6),
        lerp(from[1], to[1], u) -
          bend * (this.conf.privacy ? 5 : down ? 12 : 24)
      ]
    }
    setVisible(value) {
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
          this.paws.some((a) => a && t - a.t < 360) ||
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
        target = 1 - smooth((t - m.t - 220) / 320)
      this.reach = lerp(this.reach, target, follow)
      for (let i = 0; i < 2; i++) {
        this.pointer[i] = lerp(this.pointer[i], i ? m.y : m.x, follow)
        this.aim[i] = lerp(this.aim[i], this.gaze[i], follow)
      }
      const reach = this.reach,
        mx = 89 + this.pointer[0] * reach,
        my = 367 + this.pointer[1] * reach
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
        const hit = this.paws.some((p) => p?.code === k.code && t - p.t < 190)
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
      c.rotate(0.48)
      const click = t - m.click < 190,
        btn = m.button
      path(
        c,
        'M-14 12 Q-21 -6 -11 -20 Q-1 -30 11 -21 Q23 -10 20 9 Q18 22 5 24 Q-10 26 -14 12Z',
        '#f6f2e9',
        '#796954',
        1.35
      )
      if (click && btn <= 2)
        path(
          c,
          btn === 1
            ? 'M-11 -17 Q-7 -24 1 -22 L3 -4 L-15 0Z'
            : 'M3 -22 Q14 -22 17 -7 L5 -4Z',
          '#ed9c6d',
          null
        )
      path(c, 'M2 -21 L5 -6 M-15 0 Q1 -7 18 -7', null, '#8c8e7d', 1.4)
      round(c, 1, -17, 4, 9, 2, click && btn === 3 ? '#ef9974' : '#c5a362')
      for (let i = 0; i < 2; i++)
        round(
          c,
          -16,
          1 + i * 6,
          3,
          4,
          1,
          click && btn === 4 + i ? '#e98e5d' : '#8b9b8c'
        )
      c.restore()
      const blink = this.conf.reducedMotion
        ? 1
        : eyelids((t - this.started) / 1000)
      const paws = [this.pawAt(0, t), this.pawAt(1, t)]
      paws[0] = [
        lerp(paws[0][0], mx - CX, reach),
        lerp(paws[0][1], my - CY - 6, reach)
      ]
      this.dip = lerp(
        this.dip,
        1 - smooth((t - this.lastTap - 100) / 445),
        follow
      )
      const rest = {
        typing: this.dip,
        t: this.conf.reducedMotion ? 0 : secs,
        reach,
        yaw: -0.34 * reach,
        look: this.aim,
        paws,
        blink,
        caps: this.caps
      }
      if (this.shift) {
        const h = this.shift,
          u = (t - h.at) / 1000
        if (u >= 10.1) {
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
      this.particles = this.particles.filter((v) => t - v.t < 760)
      if (!this.shift)
        for (const p of this.particles) {
          const a = clamp((t - p.t) / 760),
            x = clamp(p.x, 45, 535),
            y = p.y - 34 - 78 * smooth(a)
          c.save()
          c.globalAlpha = 1 - smooth((a - 0.53) / 0.47)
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
