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
  // Keep the paws planted at desk height as the view opens up for two cats.
  function studioRestScale(width, height) {
    return Math.min(width / 610, height / 470)
  }
  function frameStudio(ctx, width, height, elapsed) {
    const close = studioRestScale(width, height)
    const wide = Math.min(width / 1030, height / 510)
    const distance = elapsed === null ? 0 :
      smooth(elapsed / .38) * (1 - smooth((elapsed - (handoverDuration - 1.30)) / 1.30))
    const scale = lerp(close, wide, distance)
    const ground = height / 2 + 153 * close
    ctx.setTransform(scale, 0, 0, scale, width / 2 - CX * scale, ground - CY * scale)
    return {a:close,d:close,e:width / 2 - CX * close,f:ground - CY * close}
  }

  const ramp = (value, start, end) => smooth((value - start) / (end - start))
  const headLowerAt = .24
  const faceOffAt = 2.6
  const faceOffDuration = 2
  const handoverDuration = 6.7 + faceOffDuration

  // Sample each footprint at its own point on the route. A grounded paw
  // keeps its orientation while the chest turns or the hips lower over it.
  function walk(pose, start, end, steps, travel, footPose) {
    const stride = (end - start) / steps
    const distance = clamp(travel / stride, 0, steps)
    const index = Math.min(steps - 1, Math.floor(distance))
    const fraction = distance - index
    const landing = i => i < 0 ? 0 : i >= steps - 2 ? steps : i + 1.5
    const planted = landing(index - 1)
    const from = landing(index - 2), to = landing(index)
    const swingPhase = smooth(fraction)
    const airborne = lerp(from, to, swingPhase)
    const lift = Math.min(15, Math.abs(stride) * .32) * Math.sin(Math.PI * fraction) ** 2
    const stance = [(planted - distance) * stride, 0, footPose(planted * stride)]
    const swing = [(airborne - distance) * stride, -lift,
      lerp(footPose(from * stride), footPose(to * stride), swingPhase)]
    pose.x = start + stride * distance
    pose.groundSteps = index % 2 === 0 ? [swing, stance] : [stance, swing]
    pose.stride = Math.PI * distance
    pose.weight = Math.sin(Math.PI * distance / steps) * .45
  }

  function handoverShot(elapsed, floating) {
    // Stop the route on a shared footfall. Breathing and the tail keep their own time.
    const held = clamp(elapsed - faceOffAt, 0, faceOffDuration)
    const time = elapsed - held
    const chestLift = Math.sin(Math.PI * held / faceOffDuration) ** 2
    const beat = (from, to) => ramp(time, from, to)
    // Retreat and departure share a direction. Carry the same footfalls
    // through the pivot, with the head looking ahead of the shoulders.
    const outLength = floating ? 650 : 316
    const outSteps = floating ? 27 : 13
    const outStop = 4 * (outLength / outSteps)
    const retreat = outStop * beat(.20, faceOffAt) + (160 - outStop) * beat(faceOffAt, 3.63)
    const exit = 156 * beat(2.78, 5.40)
    const travel = retreat + exit + (floating ? 334 * beat(4.23, 6.12) : 0)
    const opening = clamp(travel / (2 * outLength / outSteps))
    const pivotAt = x => clamp((x - 122) / 92)
    const pivot = pivotAt(travel)
    const poseTime = opening < 1 ? lerp(1.92, 2.76, opening) : lerp(5.85, 6.37, pivot)
    const outgoing = PawRig.handover(poseTime, CX).outgoing
    outgoing.turnHead = opening < 1
      ? -.46 * beat(.04, .46) - .54 * beat(.31, 1.12)
      : -1 + 2 * ramp(travel, 123, 192)
    if (opening < 1) outgoing.neckDip = 2 * Math.sin(Math.PI * outgoing.stand)
    // The rig's pivoting shoulders follow the body, the legs follow the
    // footprint sampled below. Keep the back relaxed by the midpoint.
    outgoing.turnFeet = opening < 1 ? undefined : smooth(pivot)
    const release = 1 - ramp(travel, 117, 174)
    const breath = .74 + .26 * beat(.61, 1.42) - .24 * beat(2.22, 3.44)
    outgoing.arch = beat(headLowerAt, 1.17) * breath * release
    outgoing.backArch = beat(.38, 1.42) * breath * release + .033 * chestLift
    outgoing.stepX = outgoing.stepY = outgoing.footArch = 0
    walk(outgoing, CX, CX + outLength, outSteps, travel, x => smooth(pivotAt(x)))

    // Roll through the meeting point as the departing cat looks away.
    // The last two diagonal steps rotate toward the keyboard and take
    // the cat's weight as it sits, ending at the ordinary seated contacts.
    const inLength = floating ? 645 : 329
    const inSteps = floating ? 21 : 11
    const inStop = (floating ? 13 : 3) * (inLength / inSteps)
    const approach = inStop * beat(floating ? .04 : .57, faceOffAt)
    const pastMeeting = (inLength - 225 - inStop) * beat(faceOffAt, 3.75)
    const walked = approach + pastMeeting + 225 * beat(3.25, 6.45)
    const sitAt = x => ramp(x, inLength - 62, inLength)
    const fold = sitAt(walked)
    const incoming = {
      fold, stand: 1 - fold, yaw: 1 - fold,
      turnHead: 1 - ramp(walked, inLength - 74, inLength - 3),
      tailTurn: ramp(walked, inLength - 54, inLength),
      arch: .82 * beat(1.27, 2.23) * (1 - beat(2.88, 3.95)),
      backArch: .82 * beat(1.41, 2.41) * (1 - beat(3.03, 4.08)) - .025 * chestLift,
      stepX: 0, stepY: 0, footArch: 0
    }
    walk(incoming, CX - inLength, CX, inSteps, walked, sitAt)
    return {
      outgoing, incoming,
      arrival: floating ? 1 : beat(.38, .82),
      departure: floating ? 1 : 1 - beat(4.75, 5.40)
    }
  }
  // Cache the same outline and transform used to paint each visible head.
  class HeadPetting {
    constructor(scene) {
      this.scene = scene
      this.canvas = scene.canvas
      this.hitContext = document.createElement('canvas').getContext('2d')
      this.heads = new Map()
      this.eyes = new Map()
      this.reset()
      const move = e => {
        if (!e.isPrimary) return
        const point = {x: e.clientX, y: e.clientY}
        if (this.press && Math.hypot(point.x - this.press.x, point.y - this.press.y) > 6)
          this.press = null
        const now = performance.now()
        const id = this.hit(point)
        const last = this.pointerSample
        if (id && !e.buttons && last?.id === id && now-last.at < 300) {
          this.travel += Math.min(16, Math.hypot(point.x-last.x,point.y-last.y))
          if (this.travel >= 9 && now >= this.nextStroke) this.play(id,now,point,false)
        } else this.travel = 0
        this.pointerSample = {...point,id,at:now}
        if (id && last && (point.x !== last.x || point.y !== last.y))
          this.scene.lastActivity = now
        this.point = point
        this.scene.wake()
      }
      this.canvas.addEventListener('pointermove', move)
      this.canvas.addEventListener('pointerenter', move)
      this.canvas.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return
        move(e)
        const id = this.hit(this.point)
        this.press = id ? {...this.point, id, pointer: e.pointerId} : null
      })
      this.canvas.addEventListener('pointerup', e => {
        if (!e.isPrimary || e.button !== 0) return
        move(e)
        if (this.press?.pointer === e.pointerId && this.hit(this.point) === this.press.id)
          this.play(this.press.id,performance.now(),this.point)
        this.press = null
        if (e.pointerType === 'touch') this.point = null
      })
      const leave = () => { this.point = this.press = this.pointerSample = null; this.travel = 0; this.scene.wake() }
      this.canvas.addEventListener('pointerleave', leave)
      this.canvas.addEventListener('pointercancel', leave)
      window.addEventListener('blur', leave)
    }

    reset() {
      this.point = this.press = this.stroke = this.pointerSample = null
      this.travel = this.nextStroke = 0
      this.eyes.clear()
      this.heads.clear()
      this.canvas.style.removeProperty('cursor')
      this.animating = false
    }

    headPoint(point,head) {
      const rect = this.canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return null
      return new DOMPoint((point.x-rect.left)*this.canvas.width/rect.width,
        (point.y-rect.top)*this.canvas.height/rect.height).matrixTransform(head.inverse)
    }

    hit(point) {
      if (!point || !this.heads.size) return null
      if (this.scene.conf.framing === 'desktop' && this.scene.conf.passThrough) return null
      let match = null
      for (const [id, head] of this.heads) {
        const p = this.headPoint(point,head)
        if (p && p.y < 27 && this.hitContext.isPointInPath(head.outline,p.x,p.y)) match = id
      }
      return match
    }

    play(id, now = performance.now(), point = null, showHand = true) {
      if (!id || this.scene.conf.paused) return
      if (showHand) this.stroke = {id, start: now}
      const head = this.heads.get(id)
      const local = point && head && this.headPoint(point,head)
      const side = local ? Math.sign(local.x * head.transform.a) || 1 : 1
      this.travel = 0
      this.nextStroke = now + PawRig.actionLengths.rub * 1000
      this.scene.lastActivity = now
      if (!this.scene.shift && !this.scene.motionReduced())
        this.scene.startAction('rub',now,side)
      this.scene.wake()
    }

    prepare(t, dt) {
      const hover = this.hit(this.point)
      if (this.stroke && t - this.stroke.start >= 960) this.stroke = null
      if (this.stroke) this.scene.lastActivity = t
      if (hover) this.canvas.style.cursor = 'pointer'
      else if (this.canvas.style.cursor) this.canvas.style.removeProperty('cursor')
      this.animating = !!this.stroke
      for (const id of new Set([...this.eyes.keys(), hover, this.stroke?.id])) {
        if (!id) continue
        const target = Number(id === hover || id === this.stroke?.id)
        const old = this.eyes.get(id) || 0
        const eye = lerp(old, target, 1 - Math.exp(-dt / (target ? 65 : 90)))
        if (Math.abs(target - eye) < .002) {
          if (target) this.eyes.set(id, 1)
          else this.eyes.delete(id)
        } else { this.eyes.set(id, eye); this.animating = true }
      }
      this.heads.clear()
    }

    drawCat(c, id, x, y, pose) {
      const soft = (this.eyes.get(id) || 0) * (1 - (pose.actionWeight || 0))
      return PawRig.draw(c, id, x, y, {
        ...pose,
        blink: (pose.blink ?? 1) * (1 - soft),
        softEyes: Math.max(pose.softEyes || 0, soft),
        onHead: (outline, transform, crownX, crownY) => {
          if (c.globalAlpha < .15) return
          this.heads.set(id, {outline, inverse: transform.inverse(), transform,
            crown: new DOMPoint(crownX, crownY).matrixTransform(transform)})
        }
      })
    }

    drawHand(c, t) {
      if (!this.stroke) return
      const head = this.heads.get(this.stroke.id)
      if (!head) return
      const u = clamp((t - this.stroke.start) / 960)
      const reduced = this.scene.conf.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
      const down = reduced ? 1 : smooth(u / .19) * (1 - smooth((u - .77) / .23))
      const across = reduced ? .5 : smooth((u - .19) / .57)
      const scale = Math.hypot(head.transform.a, head.transform.b)
      c.save()
      c.setTransform(scale, 0, 0, scale, head.crown.x, head.crown.y)
      c.translate(15 - 30 * across, 2 - (1 - down) * 15)
      c.rotate(reduced ? -.08 : -.16 + .17 * across)
      c.globalAlpha = smooth(u / .10) * (1 - smooth((u - .83) / .17))
      c.lineJoin = c.lineCap = 'round'
      // Fingertips meet the crown. The cuff stays above and to the right of the face.
      path(c, 'M32 -30 Q26 -32 21 -29 L7 -23 Q2 -21 -1 -17 L-10 -8 Q-13 -4 -10 -2 Q-8 0 -5 -3 L4 -11 L-3 -2 Q-5 1 -2 3 Q0 4 3 1 L10 -6 L6 0 Q4 4 7 5 Q10 6 12 3 L18 -4 Q23 -4 28 -8 L41 -20 Z',
        '#fff2dc', '#755b4d', 2.4)
      path(c, 'M30 -31 L35 -35 Q37 -36 39 -33 L47 -25 Q49 -23 46 -21 L41 -17 Z',
        '#bdcfc0', '#755b4d', 2.4)
      c.restore()
    }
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
      this.maxDensity = 2
      this.sampleSince = 0
      this.lastBusyFrame = -Infinity
      this.lateFrames = 0
      this.aim = [0, 0]
      this.eyeAim = [0, 0]
      this.pointer = [0, 0]
      this.labelSequence = 0
      this.particles = []
      this.scrollDirection = undefined
      this.paws = [null, null]
      this.lastPaw = 0
      this.keyAim = 0
      this.keyDirection = 0
      this.lastTap = -1e4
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
      this.nextIdleAt = this.started + 20000
      this.action = null
      this.actionSample = null
      this.motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
      this.nextBlink = 2.1 + Math.random() * 2.4
      this.frame = 0
      this.sleep = 0
      this.visible = true
      this.gaze = [0, 0]
      this.audio = false
      this.petting = new HeadPetting(this)
      this.size = null
      this.observer = new ResizeObserver(([entry]) => {
        this.size = entry.contentRect
        this.wake()
      })
      this.observer.observe(canvas)
      this.wake()
    }
    motionReduced() {
      return this.conf.reducedMotion || this.motionPreference.matches
    }
    startAction(kind,t,side=1) {
      this.action = {kind, start:t, side, previous:this.actionSample, stop:null}
      this.nextIdleAt = t + 1000 * PawRig.actionLengths[kind] + 25000 + Math.random()*10000
    }
    resetActions(t) {
      this.action = this.actionSample = null
      this.nextIdleAt = t + 20000
    }
    sampleAction(t) {
      if (!this.visible || this.shift || this.conf.paused || this.motionReduced()) {
        if (this.action) this.resetActions(t)
        return null
      }
      if (!this.action && !this.heldKeys.size && !this.buttons.size &&
          t >= Math.max(this.nextIdleAt,this.lastActivity + 20000)) {
        this.startAction(Math.random() < .5 ? 'scratch' : 'groom',t)
      }
      const a = this.action
      if (!a) return null
      if (a.kind !== 'rub' && this.lastActivity > a.start && a.stop === null)
        a.stop = t
      const age = (t-a.start)/1000
      const left = PawRig.actionLengths[a.kind]-age
      const release = a.stop === null ? 1 : 1-smooth((t-a.stop)/260)
      if (left <= 0 || !release) {
        this.action = this.actionSample = null
        return null
      }
      const pose = PawRig.actionPose(a.kind,age,a.side)
      const enter = smooth(age/.26)
      let weight = enter * smooth(left/.30)
      if (a.previous && enter < 1) {
        for (const key of Object.keys(pose)) pose[key] = lerp(a.previous.pose[key],pose[key],enter)
        weight = lerp(a.previous.weight,1,enter)
      } else a.previous = null
      if (release < 1) for (const key of Object.keys(pose)) pose[key] *= release
      return this.actionSample = {pose, weight:weight*release}
    }
    actionRest(rest,sample,blink) {
      if (!sample) return rest
      const {pose,weight} = sample
      const free = 1-weight
      // Rejoin the live keyboard and mouse pose as each action releases.
      const naturalX = 39*(PawArt.cats[this.cat].build || 1)*1.18
      return {...rest,idle:pose,actionWeight:weight,turnInfluence:0,
        turnHead:lerp(rest.headYaw,pose.turn,weight),headYaw:rest.headYaw*free,
        look:rest.look.map(v=>v*free),eyeTarget:[lerp(rest.eyeTarget[0],pose.eyeX,weight),lerp(rest.eyeTarget[1],pose.eyeY,weight)],
        yaw:rest.yaw*free,typing:rest.typing*free,keyPaws:rest.keyPaws*free,
        reach:rest.reach*free,armReach:rest.armReach*free,keyAim:rest.keyAim*free,
        capsLift:rest.capsLift*free,sleeping:rest.sleeping*free,cursor:null,
        softEyes:lerp(rest.softEyes,pose.soft,weight),blink:lerp(rest.blink,Math.min(blink,1-pose.closed),weight),
        paws:rest.paws.map(([x,y],i)=>[lerp(x,i?naturalX:-naturalX,weight),lerp(y,-2*1.18,weight)])
      }
    }
    configure(next, now = performance.now()) {
      const prev = this.conf
      this.conf = { ...prev, ...next }
      if (!this.conf.exchangeSound || !this.conf.exchange || this.conf.reducedMotion ||
          this.conf.paused || this.conf.privacy) globalThis.PawSound?.stopExchange?.()
      if (this.conf.reducedMotion !== prev.reducedMotion || this.conf.paused !== prev.paused)
        this.resetActions(now)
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
      this.resetActions(performance.now())
      this.lastTap = -1e4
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
      this.scrollDirection = undefined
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
      if (cat !== this.cat) this.resetActions(now)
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
      if (this.audio && this.conf.exchangeSound && !this.conf.privacy && !this.conf.paused)
        globalThis.PawSound?.prepare?.('exchange')
      this.shift =
        this.conf.exchange && previous !== cat
          ? { from: previous, to: cat, at: now, voiced: false }
          : null
      this.cat = cat
      this.particles = []
      this.wake()
    }
    inputBatch(events) {
      const received = performance.now()
      for (const event of events) this.input(event, received - event.age)
    }
    input(e, t = performance.now(), demo = false) {
      if (this.conf.paused && !demo) return
      if (e.type === 'petHead' && demo) {
        const id = this.petting.heads.has(this.cat) ? this.cat : (this.shift?.from || this.cat)
        this.petting.play(id, t)
        return
      }
      if (this.action?.kind === 'rub' && this.action.stop === null &&
          ['key','tap','button'].includes(e.type) &&
          !(e.type === 'button' && e.button === 1 && this.petting.hit(this.petting.point)))
        this.action.stop = t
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
        // Each paw follows its own cadence when the two hands alternate.
        const interval = t - (this.paws[index]?.t ?? -Infinity)
        const quick =
          this.conf.privacy || this.conf.reducedMotion
            ? 0
            : 1 - smooth((interval - 85) / 125)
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
          const wheel = e.button === 6 || e.button === 7
          if (this.conf.labels && (!wheel || this.scrollDirection !== e.button || t - this.scrollLabelAt >= 100)) {
            if (wheel) {
              this.scrollDirection = e.button
              this.scrollLabelAt = t
            }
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
          }
          if (this.audio && e.button <= 5)
            PawSound.play(this.conf.mouseSound, this.conf.mouseVolume, e.button)
        }
      }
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
      if (this.particles.length >= 7) this.particles.shift()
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
      const travel = lerp(116, 94, quick)
      const landing = age <= travel
      const releaseAt = this.heldKeys.has(p.code)
        ? Infinity
        : Math.max(p.t + travel + 24, p.released ?? -Infinity)
      // The paw eases off the key and settles back towards the chest.
      const elapsed = Math.max(0, t - releaseAt) / lerp(60, 52, quick)
      const u = landing
        ? smooth(age / travel)
        : 1 - (1 + elapsed) * Math.exp(-elapsed)
      const from = landing ? p.from || base : key
      const to = landing ? key : base
      // Reach laterally just ahead of pressing down on the cap.
      const across = landing ? smooth(age / (travel * 0.9)) : u
      const bend = Math.sin(Math.PI * u)
      // Two quick strokes on the same side still clear the previous cap.
      // Most of the lift happens before the toe settles onto the new key.
      const clearance = landing
        ? quick *
          11 *
          smooth((from[1] + 65) / 60) *
          Math.sin((Math.PI * age) / travel) ** 2
        : 0
      return [
        lerp(from[0], to[0], across) - (i ? 1 : -1) * bend * (landing ? 2 : 6),
        lerp(from[1], to[1], u) -
          bend * (this.conf.privacy ? 4 : landing ? 6 : 11) -
          clearance
      ]
    }
    setVisible(value) {
      if (value !== this.visible) this.resetActions(performance.now())
      if (!value) {
        this.petting.reset()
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
        // A collapsed review surface wakes again from ResizeObserver.
        if (this.size && (!this.size.width || !this.size.height)) return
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
          this.action ||
          this.petting.animating ||
          this.strokeTime > 0 ||
          this.softEyes > 0.001 ||
          blinkSoon
        if (active) this.wake()
        else if (!this.conf.reducedMotion)
          this.sleep = setTimeout(() => this.wake(), 25)
        else if (this.maxDensity < 2) {
          // Reduced motion may stop the frame loop before the canvas is sharp again.
          const remaining = 1601 - (t - this.lastBusyFrame)
          this.sleep = setTimeout(() => this.wake(), Math.max(1, Math.ceil(remaining)))
        }
      })
    }
    renderDensity(t) {
      const screenDensity = Math.min(devicePixelRatio || 1, 2)
      if (screenDensity <= 1.5) {
        this.maxDensity = 2
        return screenDensity
      }
      const activeInput = t - Math.max(this.lastTap, this.mouse.t) < 180
      if (activeInput) {
        const gap = t - this.lastPaint
        if (this.lastBusyFrame === this.lastPaint && gap > 25 && gap < 90) this.lateFrames++
        this.lastBusyFrame = t
        if (t - this.sampleSince >= 1000) {
          // On a saturated Retina display keep the input clock at display cadence.
          // Only the backing pixels change; poses and pointer coordinates stay in CSS space.
          if (this.lateFrames >= 5) this.maxDensity = 1.5
          this.sampleSince = t
          this.lateFrames = 0
        }
      } else {
        this.sampleSince = t
        this.lateFrames = 0
        if (t - this.lastBusyFrame > 1600) this.maxDensity = 2
      }
      return Math.min(screenDensity, this.maxDensity)
    }
    paint(t) {
      const c = this.ctx,
        el = this.canvas,
        rect = this.size || el.getBoundingClientRect(),
        d = this.renderDensity(t)
      const width = Math.round(rect.width * d),
        height = Math.round(rect.height * d)
      if (!width || !height) return
      if (el.width !== width || el.height !== height) {
        el.width = width
        el.height = height
      }
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, width, height)
      const floating = this.conf.framing === 'desktop'
      let boardFrame
      if (floating) {
        const scale = Math.min(width / 888, height / 756)
        c.setTransform(scale, 0, 0, scale, (width - 888 * scale) / 2, (height - 756 * scale) / 2)
        c.translate(88, 210)
      } else {
        boardFrame = frameStudio(c, width, height, this.shift ? (t - this.shift.at) / 1000 : null)
      }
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
      this.board.draw(c, keys, this.conf, this.heldKeys, this.paws, t, boardFrame)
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
      this.petting.prepare(t, dt)
      const sample = this.sampleAction(t)
      const quietFor = t - Math.max(this.started, this.lastActivity)
      const sleeping =
        quietFor >= 25000 && !sample &&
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
          age = Math.max(0, (t - h.at) / 1000)
        if (age >= handoverDuration) {
          this.shift = null
          this.petting.drawCat(c, this.cat, CX, CY, rest)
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
          const shot = handoverShot(age, floating)
          for (const [id, q, opacity] of [
            [h.from, shot.outgoing, shot.departure],
            [h.to, shot.incoming, shot.arrival]
          ]) {
            if (!opacity || (floating && (q.x < -435 || q.x > 995))) continue
            c.save()
            c.globalAlpha *= opacity
            // Join the live pose at both ends, including a held mouse,
            // cursor gaze and Caps Lock that are already active during the exchange.
            const atRest =
              id === h.from ? 1 - smooth(age / 0.42) : smooth((age - (handoverDuration - .65)) / .65)
            const facingGaze = (q.turnHead ?? q.yaw) * 0.66
            this.petting.drawCat(c, id, q.x, CY, {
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
            c.restore()
          }
          c.restore()
          if (age >= faceOffAt && !h.voiced) {
            h.voiced = true
            if (
              age < faceOffAt + faceOffDuration &&
              this.audio &&
              !document.hidden && !this.canvas.closest('[hidden]') &&
              this.conf.exchangeSound &&
              !this.conf.privacy &&
              !this.conf.paused
            )
              PawSound.play('exchange', 100)
          }
        }
      } else overCrown = this.petting.drawCat(c, this.cat, CX, CY, this.actionRest(rest,sample,blink))
      this.petting.drawHand(c, t)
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
          const w = p.width ??= Math.max(37.5, c.measureText(p.label).width + 22)
          round(c, x - w / 2, y - 12, w, 33.5, 10.7, '#595459')
          round(c, x - w / 2, y - 16, w, 33.5, 10.7, '#fffdf6', '#b0aaab', 1.3)
          c.fillStyle = '#302d32'
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.fillText(p.label, x, y)
          c.restore()
        }
      this.afterPaint?.()
    }
  }
  Scene.studioRestScale = studioRestScale
  globalThis.PawScene = Scene
})()
