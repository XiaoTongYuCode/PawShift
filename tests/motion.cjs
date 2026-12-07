const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const path = require('node:path')
async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 888, height: 756 }
    })
    await page.setContent('<canvas style="width:888px;height:756px"></canvas>')
    for (const id of ['skins', 'illustration', 'keyboard', 'rig', 'scene'])
      await page.addScriptTag({ path: path.resolve('ui', id + '.js') })
    // Exercise the same idle scheduler and head hit-test as both shipped windows.
    const idle = await page.evaluate(() => {
      const el = document.createElement('canvas')
      el.style.cssText = 'width:400px;height:360px'
      document.body.append(el)
      const scene = new PawScene(el, {cat:'maple'})
      const rng = Math.random
      const picked = []
      try {
        for (const [value, length] of [[.1,3000],[.9,7200]]) {
          Math.random = () => value
          scene.lastActivity = 0
          scene.resetActions(0)
          scene.paint(19999)
          if (scene.action) throw Error('Idle action started early')
          scene.paint(20000)
          picked.push(scene.action.kind)
          scene.paint(20000+length)
          if (scene.action) throw Error('Idle action overran its clip')
        }
        scene.startAction('groom',0)
        scene.paint(4240)
        const upright = scene.actionSample.pose.photoUp
        scene.input({type:'key',code:'KeyJ',held:true},4250)
        scene.paint(4250)
        scene.paint(4550)
        const interrupted = !scene.action
        const sides = []
        for (const side of [-1,1]) {
          scene.petting.reset()
          scene.resetActions(0)
          scene.lastActivity = 0
          scene.paint(5000)
          const head = scene.petting.heads.get(scene.cat), rect = el.getBoundingClientRect()
          for (const x of [42,24,8]) {
            const point = new DOMPoint(side*x*Math.sign(head.transform.a),-24).matrixTransform(head.transform)
            el.dispatchEvent(new PointerEvent('pointermove',{isPrimary:true,
              clientX:rect.left+point.x*rect.width/el.width,clientY:rect.top+point.y*rect.height/el.height}))
          }
          sides.push([scene.action?.kind,scene.action?.side])
        }
        return {picked,upright,interrupted,sides}
      } finally {
        Math.random = rng
        scene.setVisible(false)
        scene.observer.disconnect()
        el.remove()
      }
    })
    assert.deepEqual(idle, {picked:['scratch','groom'],upright:1,interrupted:true,sides:[['rub',-1],['rub',1]]})
    const metrics = await page.evaluate(() => {
      const el = document.querySelector('canvas'),
        s = new PawScene(el, { cat: 'maple', sync: true, framing: 'desktop' })
      s.setVisible(false)
      s.started = 0
      let t = 10000
      const center = 270,
        base = 329,
        xy = (x, y) => [x + 88, y + 210]
      const paint = () => {
        s.paint(t)
        return el.getContext('2d')
      }
      function pupils() {
        const ctx = paint(),
          [x, y] = xy(center - 84, 22),
          w = 170,
          h = 85,
          { data } = ctx.getImageData(x, y, w, h)
        let n = 0,
          xsum = 0,
          ysum = 0
        for (let j = 0; j < w * h; j++) {
          const i = j * 4
          if (data[i] === 21 && data[i + 1] === 21 && data[i + 2] === 24) {
            n++
            xsum += j % w
            ysum += Math.floor(j / w)
          }
        }
        return { n, x: xsum / Math.max(1, n), y: ysum / Math.max(1, n) }
      }
      function gaze(x, y) {
        s.input({ type: 'gaze', x, y }, t)
        for (let i = 0; i < 24; i++) {
          t += 16
          s.paint(t)
        }
        return pupils()
      }
      const eyeL = gaze(-1, -1),
        eyeR = gaze(1, 1)
      s.input({ type: 'gaze', x: -1, y: 1 }, t)
      for (let i = 0; i < 5; i++) {
        t += 16
        s.paint(t)
      }
      const eyesTurnFirst = s.eyeAim[0] < 0 && s.aim[0] > 0
      s.nextBlink = 16
      const open = [],
        tails = []
      for (let i = 0; i < 110; i++) {
        t = 15000 + i * 50
        const c = paint(),
          [x, y] = xy(center + 119, 160),
          w = 95,
          h = 128,
          p = c.getImageData(x, y, w, h).data
        let right = -1
        for (let k = 0; k < w * h; k++)
          if (p[k * 4 + 3] > 180) right = Math.max(right, k % w)
        let ySum = 0,
          count = 0
        for (let y = 0; y < h; y++)
          for (let x = Math.max(0, right - 3); x <= right; x++)
            if (p[(y * w + x) * 4 + 3] > 180) {
              ySum += y
              count++
            }
        if (count) tails.push(ySum / count)
        open.push(pupils().n)
      }
      let targets = 0,
        maxError = 0
      for (const layout of ['us', 'de']) {
        s.configure({ layout }, t)
        for (const k of PawKeys.layout(layout)) {
          for (let i = 0; i < 2; i++) {
            s.input({ type: 'key', code: k.code }, t)
            const contact = s.pawAt(s.lastPaw, t + 118)
            maxError = Math.max(
              maxError,
              Math.hypot(
                center + contact[0] - (k.x + k.w / 2),
                base + contact[1] - (k.y + k.h / 2)
              )
            )
            const heldContact = s.pawAt(s.lastPaw, t + 138)
            if (
              Math.hypot(
                heldContact[0] - contact[0],
                heldContact[1] - contact[1]
              ) > 0.05
            )
              throw Error(
                'Paw lifted before the key contact completed: ' + k.code
              )
            if (
              s.lastPaw !==
              (k.code === 'Space' || k.x + k.w / 2 >= 303.5 ? 1 : 0)
            )
              throw Error('Wrong physical side for ' + k.code)
            targets++
            t += 270
          }
        }
      }
      s.input({ type: 'button', button: 1, held: true }, t)
      for (let i = 0; i < 40; i++) s.paint(t + i * 30)
      const heldDrag = s.buttons.has(1) && s.reach > 0.95
      s.input({ type: 'buttonUp', button: 1 }, t + 1250)
      for (let i = 0; i < 40; i++) s.paint(t + 1250 + i * 30)
      const released = !s.buttons.size && s.reach < 0.02
      t += 2500
      s.input({ type: 'key', code: 'KeyC' }, t)
      const cPaw = s.lastPaw
      s.input({ type: 'key', code: 'KeyA' }, t + 135)
      const aPaw = s.lastPaw
      s.input({ type: 'key', code: 'KeyL' }, t + 275)
      const lPaw = s.lastPaw
      const regionalKeys = cPaw === 1 && aPaw === 1 && lPaw === 0
      const german = PawKeys.layout('de')
      const caret = german.find((k) => k.code === 'Backquote')
      const one = german.find((k) => k.code === 'Digit1')
      const germanKeys =
        caret?.label === '^' &&
        caret.x > one.x &&
        german.find((k) => k.code === 'AltRight')?.label === 'AltGr'
      t += 500
      s.conf.labels = true
      // Sample the text as rendered. A, L and the mouse each float from the
      // keyboard plane, and consecutive labels can drift in opposite directions.
      const badges = new PawScene(el, { cat: 'miso', sync: true, labels: true })
      badges.setVisible(false)
      badges.input({ type: 'key', code: 'KeyA' }, 1000)
      badges.input({ type: 'key', code: 'KeyL' }, 1000)
      const badgePositions = []
      const drawText = badges.ctx.fillText
      badges.ctx.fillText = function (text, x, y, ...args) {
        if (this.textBaseline === 'middle' && this.font.includes('18.75px'))
          badgePositions.push([text, x, y, this.globalAlpha])
        return drawText.call(this, text, x, y, ...args)
      }
      try {
        badges.paint(1200)
        badges.paint(1700)
        badges.paint(2100)
      } finally {
        badges.ctx.fillText = drawText
        badges.observer.disconnect()
      }
      const buttonFeedback = []
      for (let button = 1; button <= 7; button++) {
        s.input({ type: 'button', button, held: button <= 5 }, t)
        const valid =
          s.mouse.button === button &&
          s.particles.at(-1)?.label &&
          (button > 5 || s.buttons.has(button))
        if (valid) buttonFeedback.push(button)
        if (button <= 5) s.input({ type: 'buttonUp', button }, t + 25)
        t += 45
      }
      s.input({ type: 'caps', caps: true }, t)
      const capsOn = s.caps
      s.input({ type: 'caps', caps: false }, t + 20)
      const capsOff = !s.caps
      s.configure({ privacy: true }, t)
      s.input({ type: 'tap' }, t)
      const privacy =
        s.particles.length === 0 && s.paws.every((p) => p && !p.code)
      let maxStep = 0,
        maxYaw = 0,
        last,
        headLeadsTurn = false
      for (let i = 0; i <= 625; i++) {
        const q = PawRig.handover(i / 60, center)
        if (
          q.outgoing.stand === 1 &&
          q.outgoing.turnHead > 0.65 &&
          q.outgoing.yaw < 0
        ) {
          headLeadsTurn = true
        }
        if (last)
          for (const name of ['incoming', 'outgoing']) {
            maxStep = Math.max(maxStep, Math.abs(q[name].x - last[name].x))
            maxYaw = Math.max(maxYaw, Math.abs(q[name].yaw - last[name].yaw))
          }
        last = q
      }
      const turning = new PawScene(el, {
        cat: 'maple',
        sync: true,
        framing: 'desktop',
        exchange: true
      })
      turning.setVisible(false)
      turning.started = 0
      turning.change('cinder', 0)
      let gazeLeadsBody = false
      const drawCat = PawRig.draw
      try {
        PawRig.draw = (ctx, id, x, y, pose) => {
          if (id === 'maple')
            gazeLeadsBody ||=
              pose.yaw < 0 && pose.turnHead > 0 && pose.eyeTarget[0] > 0
          return drawCat(ctx, id, x, y, pose)
        }
        // Observe the turn throughout the departure, including the held face-off.
        for (let ms = 4600; ms <= 6850; ms += 16) turning.paint(ms)
      } finally {
        PawRig.draw = drawCat
        turning.observer.disconnect()
      }
      function blinkFrame(nextBlink, exchange) {
        const cat = new PawScene(el, {
          cat: 'cinder',
          sync: true,
          framing: 'desktop',
          exchange: true
        })
        cat.setVisible(false)
        cat.started = 0
        cat.nextBlink = nextBlink
        if (exchange) cat.change('maple', 50)
        cat.paint(1350)
        cat.observer.disconnect()
        return el.toDataURL()
      }
      const independentBlink =
        blinkFrame(1.21, false) !== blinkFrame(4.2, false)
      const scriptedEyes = blinkFrame(1.21, true) === blinkFrame(4.2, true)
      const sample = PawRig.handover(4, center)
      s.configure({ privacy: false, cat: 'cinder' }, t)
      s.change('atlas', t + 400)
      s.change('miso', t + 700)
      s.paint(t + 10400)
      s.paint(t + 20900)
      const queued = s.cat === 'miso' && !s.shift
      // Read the gold arrow and dark pupils from the actual floating-window
      // renderer. A repeated snapshot must preserve the in-flight fade.
      const capsScene = new PawScene(el, {
        cat: 'miso',
        sync: true,
        framing: 'desktop',
        initialCaps: true
      })
      capsScene.setVisible(false)
      capsScene.started = 0
      function capsFrame(at) {
        capsScene.paint(at)
        const pixels = el.getContext('2d').getImageData(260, 140, 200, 230).data
        let gold = 0,
          eyes = 0,
          eyeY = 0
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i],
            g = pixels[i + 1],
            b = pixels[i + 2]
          if (pixels[i + 3] > 75 && r > 175 && r - g > 12 && g - b > 55) gold++
          if (b - r > 60 && g - r > 45 && pixels[i + 3] > 180) {
            eyes++
            eyeY += Math.floor(i / 4 / 200)
          }
        }
        return { gold, eyeY: eyeY / eyes }
      }
      const extra = new PawScene(el, {
        cat: 'cinder',
        sync: true,
        framing: 'desktop'
      })
      extra.setVisible(false)
      extra.started = 0
      for (let ms = 24800; ms < 25400; ms += 16) extra.paint(ms)
      const longIdle = extra.sleepiness
      const codes = ['ShiftLeft', 'KeyA', 'KeyL']
      for (const code of codes)
        extra.input({ type: 'key', code, held: true }, 25600)
      for (let ms = 25600; ms < 29500; ms += 16) extra.paint(ms)
      // Count the actual iris pixels through a complete blink while both
      // front paws stay down, then repeat with a mouse button held.
      function iris(at) {
        extra.paint(at)
        const pix = el.getContext('2d').getImageData(88, 200, 450, 250).data
        let n = 0
        for (let j = 0; j < pix.length; j += 4)
          if (
            pix[j + 3] > 150 &&
            pix[j] - pix[j + 2] > 65 &&
            pix[j + 1] - pix[j + 2] > 65
          )
            n++
        return n
      }
      function blinkSamples(start) {
        extra.nextBlink = start / 1000
        return [iris(start - 15), iris(start + 140), iris(start + 360)]
      }
      const chordBlink = blinkSamples(29030)
      const wakeAfterInput = extra.sleepiness
      const heldAtContact = [0, 1].every(
        (i) =>
          Math.hypot(
            extra.pawAt(i, 29500)[0] - (extra.paws[i].x - center),
            extra.pawAt(i, 29500)[1] - (extra.paws[i].y - base)
          ) < 0.01
      )
      extra.input({ type: 'keyUp', code: 'KeyA' }, 29501)
      const restoredModifier =
        extra.paws[1].code === 'ShiftLeft' && extra.heldKeys.size === 2
      extra.input({ type: 'key', code: 'KeyL', held: true }, 29520, true)
      extra.input({ type: 'demoEnd' }, 29550, true)
      const physicalHoldSurvives = extra.heldKeys.has('KeyL')
      for (const code of codes) extra.input({ type: 'keyUp', code }, 29600)
      const keysReleased = extra.heldKeys.size === 0
      extra.observer.disconnect()
      capsScene.input({ type: 'gaze', x: -0.65, y: 0.42 }, 500)
      capsScene.change('cinder', 600)
      capsScene.paint(600)
      const switchPreservesInput = capsScene.caps && capsScene.gaze[0] === -0.65
      extra.input({ type: 'button', button: 1, held: true }, 30200)
      for (let ms = 30200; ms < 30800; ms += 16) extra.paint(ms)
      const mousePatch = el.getContext('2d').getImageData(135, 507, 68, 74)
      const sections = []
      for (let y = 0; y < mousePatch.height; y++) {
        const row = []
        for (let x = 0; x < mousePatch.width; x++) {
          const i = 4 * (y * mousePatch.width + x),
            rgba = mousePatch.data
          if (
            rgba[i + 3] > 180 &&
            Math.max(rgba[i], rgba[i + 1], rgba[i + 2]) < 58
          )
            row.push(x)
        }
        if (row.length)
          sections.push({
            width: row.length,
            center: (row[0] + row.at(-1)) / 2
          })
      }
      const pawTip = [1, 5, 9, 15].map((h) => sections.at(-1 - h))
      const mouseBlink = blinkSamples(30900)
      extra.input({ type: 'buttonUp', button: 1 }, 31300)
      capsScene.paint(11000)
      capsScene.configure({ exchange: false, cat: 'miso' }, 11100)
      capsScene.clear()
      capsScene.setCaps(true, 0, true)
      const initiallyOn = capsFrame(1000)
      capsScene.input({ type: 'caps', caps: false }, 1100)
      const duringOff = capsFrame(1200)
      const off = capsFrame(1900)
      capsScene.input({ type: 'caps', caps: true }, 2000)
      const duringOn = capsFrame(2140)
      capsScene.input({ type: 'key', code: 'KeyC' }, 2150)
      capsScene.setCaps(true, 2160, true)
      const typedWhileOn =
        capsScene.caps && capsScene.particles.at(-1)?.label === 'C'
      const reset = capsFrame(3250)
      capsScene.configure({ privacy: true }, 3300)
      const privateFrame = capsFrame(3310)
      const capsVisual = {
        startup: initiallyOn.gold,
        offMid: duringOff.gold,
        off: off.gold,
        onMid: duringOn.gold,
        private: privateFrame.gold,
        liftOn: reset.eyeY - duringOn.eyeY,
        liftOff: off.eyeY - duringOff.eyeY,
        typedWhileOn
      }
      capsScene.observer.disconnect()
      // A zero crossing must not mirror the seated artwork or swap
      // foreground legs. Measure actual painted pixels for both transitions.
      const sampleCanvas = document.createElement('canvas')
      sampleCanvas.width = 336
      sampleCanvas.height = 289
      const sampleCtx = sampleCanvas.getContext('2d', {
        willReadFrequently: true
      })
      // With the striped coat and inner ears set to the same color, the
      // forehead and temples should contain no outline inside the silhouette.
      const fur = PawArt.cats.maple.fur
      PawArt.cats.earProbe = { ...PawArt.cats.maple, shadow: fur, ear: fur }
      let maxEarSeamPixels = 0
      for (const yaw of [-0.38, -0.2, 0, 0.2, 0.38]) {
        sampleCtx.reset()
        sampleCtx.setTransform(2, 0, 0, 2, 168, 185)
        PawArt.head(sampleCtx, 'earProbe', 0, 0, 1, 0, yaw)
        const { data } = sampleCtx.getImageData(0, 0, 336, 289)
        let interiorInk = 0
        const neighbors = [-4, 0, 4].flatMap((dy) =>
          [-4, 0, 4].map((dx) => 4 * (dy * 336 + dx))
        )
        for (let y = 56; y < 135; y++) {
          for (let x = 45; x < 292; x++) {
            const at = (y * 336 + x) * 4
            if (data[at] >= 200) continue
            if (neighbors.every((offset) => data[at + offset + 3] === 255))
              interiorInk++
          }
        }
        maxEarSeamPixels = Math.max(maxEarSeamPixels, interiorInk)
      }
      delete PawArt.cats.earProbe
      PawArt.cats.noseProbe = { ...PawArt.cats.miso, nose: '#ff00ff' }
      const noseVisible = [-1, -0.95, 0, 0.95, 1].map((yaw) => {
        sampleCtx.reset()
        sampleCtx.setTransform(2, 0, 0, 2, 168, 185)
        PawArt.head(sampleCtx, 'noseProbe', 0, 0, 1, 0, yaw)
        const { data } = sampleCtx.getImageData(0, 0, 336, 289)
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 255)
            return true
        }
        return false
      })
      delete PawArt.cats.noseProbe
      function posture(cat, gaze, reach) {
        sampleCtx.reset()
        sampleCtx.setTransform(0.72, 0, 0, 0.72, 183, 278)
        PawRig.draw(sampleCtx, cat, 0, 0, {
          t: 14,
          reach,
          yaw: -0.16 * reach,
          headYaw: gaze * 0.37,
          look: [gaze, 0],
          paws: [
            [-29 - 156 * reach, -3 + 29 * reach],
            [24, -3]
          ]
        })
        return sampleCtx.getImageData(0, 0, 336, 289).data
      }
      function changedPixels(a, b) {
        let count = 0
        for (let i = 0; i < a.length; i += 4)
          if (
            Math.abs(a[i] - b[i]) +
              Math.abs(a[i + 1] - b[i + 1]) +
              Math.abs(a[i + 3] - b[i + 3]) >
            42
          )
            count++
        return count
      }
      // Trace both edges of the neck at the upward mouse reach. A shelf
      // under the jaw rotates the outline by nearly 90° over a few rows.
      function neckBend(id) {
        const canvas = document.createElement('canvas')
        canvas.width = 500
        canvas.height = 440
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.setTransform(1.64, 0, 0, 1.64, 350, 643)
        PawRig.draw(ctx, id, 0, 0, {
          t: 0.92,
          reach: 0.92,
          armReach: 1,
          yaw: -0.16 * 0.92,
          headYaw: -0.37,
          look: [-1, -0.94],
          propOffset: [-5, -7],
          paws: [
            [-158, 22],
            [24, -3]
          ]
        })
        const { data, width, height } = ctx.getImageData(0, 260, 500, 166)
        const edges = []
        for (let y = 0; y < height; y++) {
          let left = width,
            right = -1
          for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] <= 230) continue
            left = Math.min(left, x)
            right = x
          }
          if (left > right) throw Error('Missing neck silhouette')
          edges.push([left, right])
        }
        return Math.max(...[0, 1].map(side => edgeBend(edges.map(row => row[side]))))
      }
      // Follow the stretched side from cheek to shoulder. At peak tilt the
      // old stationary shoulder made the edge jump several pixels in one row.
      function rubNeckBend(id, side, t) {
        const canvas = document.createElement('canvas')
        canvas.width = 400
        canvas.height = 160
        const ctx = canvas.getContext('2d')
        const idle = PawRig.actionPose('rub', t, side)
        // Near upright, pointed cheek fur, wide curls, or low whiskers sit above the neck sample.
        const { tufts, longhair, hairStyle, faceShape } = PawSkins.cats[id]
        const top =
          (tufts || longhair || hairStyle === 'highCurls' || faceShape === 'square') &&
          Math.abs(idle.roll) < 0.15
            ? 460
            : 504
        ctx.setTransform(2, 0, 0, 2, 200, top)
        PawRig.draw(ctx, id, 0, 0, {
          t, idle, turnHead: idle.turn, actionWeight: 1, softEyes: idle.soft
        })
        const { data, width, height } = ctx.getImageData(0, 0, 400, 160)
        const edge = []
        for (let y = 0; y < height; y++) {
          let x = width / 2
          while (x > 0 && x < width && data[4 * (y * width + x) + 3] > 128)
            x -= side
          if (x <= 0 || x >= width || x === width / 2) throw Error('Missing neck edge')
          edge.push(x)
        }
        return edgeBend(edge)
      }
      function edgeBend(edge) {
        let bend = 0
        for (let y = 6; y < edge.length - 6; y++) {
          const before = Math.atan2(edge[y] - edge[y - 6], 6)
          const after = Math.atan2(edge[y + 6] - edge[y], 6)
          bend = Math.max(bend, Math.abs(after - before) * 180 / Math.PI)
        }
        return bend
      }
      for (const id of Object.keys(PawSkins.cats))
        for (const side of [-1, 1])
          for (const t of [0.48, 0.75, 1, 1.6, 2.1, 2.45]) {
            const bend = rubNeckBend(id, side, t)
            if (bend > 35) throw Error(`${id} rub ${side} at ${t}s bends ${bend}° at the neck`)
          }
      const neckBends = ['cinder', 'maple'].map(neckBend)
      const grip = new PawScene(document.createElement('canvas'), {
        cat: 'sesame-milk',
        framing: 'desktop'
      })
      grip.observer.disconnect()
      grip.size = { width: 888, height: 756 }
      grip.started = grip.lastActivity = 0
      grip.nextBlink = 8
      for (let at = 0; at <= 1140; at += 10) {
        if (at >= 350 && at <= 650)
          grip.input({ type: 'move', x: -2.1, y: -0.3, gx: -0.48, gy: 0.63 }, at)
        if (at === 700) grip.input({ type: 'button', button: 1, held: true }, at)
        grip.paint(at)
      }
      const shoulder = Array.from(grip.ctx.getImageData(275, 378, 1, 1).data)
      const mousePaw = Array.from(grip.ctx.getImageData(185, 553, 1, 1).data)
      const busy = new PawScene(el, { cat: 'cinder', sync: true })
      busy.setVisible(false)
      busy.dip = 1
      busy.input({ type: 'key', code: 'KeyJ', held: true }, 1000)
      busy.input({ type: 'keyUp', code: 'KeyJ' }, 1060)
      busy.input({ type: 'key', code: 'KeyJ', held: true }, 1100)
      const strike = busy.paws[0]
      const toe = [strike.x - center, strike.y - base]
      const lift = strike.from[1] - busy.pawAt(0, 1145)[1]
      const contact = busy.pawAt(0, 1198)
      busy.input({ type: 'keyUp', code: 'KeyJ' }, 1160)
      const planted = toe[1] - busy.pawAt(0, 1215)[1]
      const rebound = toe[1] - busy.pawAt(0, 1260)[1]
      busy.input({ type: 'button', button: 1, held: true }, 1600)
      for (let at = 1600; at < 2300; at += 16) busy.paint(at)
      busy.input({ type: 'key', code: 'KeyJ', held: true }, 2300)
      const freePaw = busy.lastPaw === 1 && busy.reach > 0.98
      busy.input({ type: 'keyUp', code: 'KeyJ' }, 2370)
      busy.input({ type: 'buttonUp', button: 1 }, 2400)
      for (let at = 2400; at < 3500; at += 25) {
        busy.input(
          {
            type: 'move',
            x: 0,
            y: 0,
            gx: -0.5 + 0.1 * Math.sin(at / 100),
            gy: -0.34
          },
          at
        )
        busy.paint(at)
      }
      const stroked = busy.softEyes
      busy.input({ type: 'gaze', x: 0.85, y: -0.85 }, 3500)
      for (let at = 3500; at < 4100; at += 20) busy.paint(at)
      const reopened = busy.softEyes
      busy.observer.disconnect()
      const busyInput = {
        lift,
        rebound,
        planted,
        freePaw,
        stroked,
        reopened,
        error: Math.hypot(toe[0] - contact[0], toe[1] - contact[1])
      }
      const crossings = []
      const epsilon = 0.00001
      for (const id of Object.keys(PawSkins.cats)) {
        for (const reach of [0, 1])
          crossings.push(
            changedPixels(
              posture(id, -epsilon, reach),
              posture(id, epsilon, reach)
            )
          )
        crossings.push(
          changedPixels(posture(id, 0.27, 0), posture(id, 0.27, epsilon))
        )
      }
      // Sample on either side of the exact pose boundary. At this scale a
      // true geometric discontinuity moves hundreds of pixels in two microseconds.
      function handoverPixels(id, pose) {
        sampleCtx.reset()
        sampleCtx.setTransform(0.72, 0, 0, 0.72, 164, 267)
        PawRig.draw(sampleCtx, id, 0, 0, pose)
        return sampleCtx.getImageData(0, 0, 336, 289).data
      }
      let maxTurnPixels = 0,
        maxSettledPixels = 0
      for (const id of Object.keys(PawArt.cats)) {
        const rest = {
          t: 14,
          headYaw: 0,
          look: [0.6, 0],
          turnInfluence: 1,
          paws: [
            [-29, -3],
            [24, -3]
          ]
        }
        for (const [role, time] of [
          ['outgoing', 1.92],
          ['outgoing', 2.76],
          ['outgoing', 6.11],
          ['incoming', 10.07]
        ]) {
          const frames = [-0.000001, 0.000001].map((dt) =>
            handoverPixels(id, {
              ...PawRig.handover(time + dt, 0)[role],
              ...rest
            })
          )
          maxTurnPixels = Math.max(maxTurnPixels, changedPixels(...frames))
        }
        for (const reach of [0, 1])
          for (const typing of [0, 1]) {
            const pose = {
              ...rest,
              typing,
              reach,
              turnInfluence: 0,
              yaw: -0.16 * reach,
              headYaw: 0.14 * (1 - typing),
              keyAim: 0.3 * typing,
              propOffset: [-16, 2],
              paws: [
                reach ? [-184, 26] : [-29, -3],
                typing ? [94, 26] : [24, -3]
              ]
            }
            const settled = {
              ...PawRig.handover(10.32, 0).incoming,
              ...pose,
              turnHead: pose.headYaw
            }
            maxSettledPixels = Math.max(
              maxSettledPixels,
              changedPixels(
                handoverPixels(id, settled),
                handoverPixels(id, pose)
              )
            )
          }
      }
      const boardCanvas = document.createElement('canvas')
      boardCanvas.width = 660
      boardCanvas.height = 450
      const board = new PawKeys.KeyboardLayer(),
        bc = boardCanvas.getContext('2d')
      function keyboardImage(lang, layout, held, legends = true) {
        bc.clearRect(0, 0, 660, 450)
        board.draw(
          bc,
          PawKeys.layout(layout),
          { lang, keyLegends: legends },
          new Set(held),
          [],
          t
        )
        return boardCanvas.toDataURL()
      }
      // Pressing and releasing overlapping bevels must restore the same pixels
      // as drawing the final chord from scratch, including the ISO Return key.
      const chords = [[], ['Enter'], ['Enter', 'ShiftRight', 'KeyL'], ['KeyL'], []]
      const freshChord = held => {
        const target = document.createElement('canvas')
        target.width = boardCanvas.width
        target.height = boardCanvas.height
        new PawKeys.KeyboardLayer().draw(target.getContext('2d'), PawKeys.layout('de'),
          {lang:'zh', keyLegends:true}, new Set(held), [], t)
        return target.toDataURL()
      }
      const chordPixels = chords.every(held => keyboardImage('zh', 'de', held) === freshChord(held))
      const burstScene = new PawScene(el, {cat:'miso', sync:true, labels:true})
      burstScene.setVisible(false)
      burstScene.inputBatch([
        {type:'key', code:'KeyA', held:true, age:6},
        {type:'key', code:'KeyS', held:true, age:5},
        {type:'keyUp', code:'KeyA', age:4},
        {type:'button', button:1, held:true, age:3},
        {type:'keyUp', code:'KeyS', age:2},
        {type:'buttonUp', button:1, age:1}
      ])
      const burstReleased = burstScene.heldKeys.size === 0 && burstScene.buttons.size === 0
      burstScene.configure({privacy:true})
      burstScene.inputBatch([{type:'tap', age:2}, {type:'tap', age:1}])
      const privateBurst = !burstScene.particles.length && !burstScene.heldKeys.size
      burstScene.observer.disconnect()
      const englishBoard = keyboardImage('en', 'us', [])
      const keyboardUpdates =
        keyboardImage('zh', 'us', []) !== englishBoard &&
        keyboardImage('en', 'de', []) !== englishBoard &&
        keyboardImage('en', 'us', ['KeyA']) !== englishBoard &&
        keyboardImage('en', 'us', [], false) !== englishBoard &&
        keyboardImage('en', 'us', []) === englishBoard
      const pawsCanvas = document.createElement('canvas')
      pawsCanvas.width = 350
      pawsCanvas.height = 250
      const pawsContext = pawsCanvas.getContext('2d', { willReadFrequently: true })
      pawsContext.setTransform(0.9, 0, 0, 0.9, 159, 239)
      PawRig.draw(pawsContext, 'sesame-milk', 0, 0, {
        ...PawRig.handover(2.95, 0).outgoing, t: 2.95
      })
      const pawMarkings = [
        [60, 213, true], [81, 225, true],   // Both front toes.
        [64, 204, false], [89, 218, false], // Dark fur just above each toe.
        [202, 208, true], [211, 214, true], // Full far hind foot.
        [249, 217, true], [260, 225, true]  // Full near hind foot.
      ].every(([x, y, white]) => {
        const [red, green, blue, alpha] = pawsContext.getImageData(x, y, 1, 1).data
        return alpha > 240 && (white ? Math.min(red, green, blue) > 190 : Math.max(red, green, blue) < 80)
      })
      const aiIds = ['sam', 'dario', 'elon', 'demis']
      const aiCrossings = []
      for (const id of aiIds) {
        for (const reach of [0, 0.2, 1])
          aiCrossings.push(
            changedPixels(posture(id, -0.0001, reach), posture(id, 0.0001, reach))
          )
      }
      const aiScene = new PawScene(el, {
        cat: 'sam',
        sync: true,
        framing: 'desktop',
        exchange: false
      })
      aiScene.setVisible(false)
      aiScene.started = 0
      const aiHeads = new Set()
      for (const id of aiIds) {
        aiScene.configure({ cat: id }, 500)
        aiScene.paint(600)
        aiHeads.add(el.toDataURL())
      }
      aiScene.configure({ cat: 'sam', exchange: false }, 1000)
      aiScene.configure({ exchange: true }, 1000)
      aiScene.change('dario', 1100)
      aiScene.change('elon', 1300)
      aiScene.change('demis', 1500)
      aiScene.paint(4200)
      const aiHandoverActive =
        aiScene.shift?.from === 'sam' &&
        aiScene.shift?.to === 'dario' &&
        aiScene.queued === 'demis'
      aiScene.paint(12000)
      aiScene.paint(24000)
      const aiHandoverDone = aiScene.cat === 'demis' && !aiScene.shift
      aiScene.observer.disconnect()
      const aiCats = {
        maxCrossingPixels: Math.max(...aiCrossings),
        distinctCount: aiHeads.size,
        aiHandoverActive,
        aiHandoverDone
      }
      return {
        aiCats,
        keyboardUpdates, chordPixels, burstReleased, privateBurst, pawMarkings,
        eyesTurnFirst,
        maxEarSeamPixels,
        noseVisible,
        maxTurnPixels,
        maxSettledPixels,
        neckBends,
        shoulder,
        mousePaw,
        busyInput,
        maxCrossingPixels: Math.max(...crossings),
        capsVisual,
        chordBlink,
        mouseBlink,
        pawTip,
        longIdle,
        wakeAfterInput,
        heldAtContact,
        restoredModifier,
        physicalHoldSurvives,
        keysReleased,
        headLeadsTurn,
        gazeLeadsBody,
        independentBlink,
        scriptedEyes,
        switchPreservesInput,
        badgePositions,
        buttonFeedback,
        capsOn,
        capsOff,
        heldDrag,
        released,
        regionalKeys,
        germanKeys,
        testedContacts: targets,
        maxContactError: maxError,
        gazeX: eyeR.x - eyeL.x,
        gazeY: eyeR.y - eyeL.y,
        pupilArea: [Math.min(...open), Math.max(...open)],
        tailTravel: Math.max(...tails) - Math.min(...tails),
        maxStepPerFrame: maxStep,
        maxYawStep: maxYaw,
        fullBrace: sample.incoming.arch === 1 && sample.outgoing.arch === 1,
        privacy,
        queued
      }
    })
    console.log(JSON.stringify(metrics, null, 2))
    for (const [open, closed, reopened] of [
      metrics.chordBlink,
      metrics.mouseBlink
    ]) {
      assert.ok(open > 300 && closed < open * 0.2 && reopened > open * 0.75)
    }
    const [tip, lower, upper, wrist] = metrics.pawTip
    assert.ok(tip.width < lower.width && lower.width < wrist.width)
    assert.ok(Math.abs(tip.center - upper.center) <= 2)
    const [a0, l0, a1, l1, fading] = metrics.badgePositions
    assert.deepEqual([a0[0], l0[0], a1[0], l1[0]], ['A', 'L', 'A', 'L'])
    assert.equal(a0[2], l0[2])
    assert.ok(a1[1] > a0[1] && l1[1] < l0[1])
    assert.ok(Math.abs(a0[2] - a1[2] - 43.5) < 0.05)
    assert.ok(a1[3] === 1 && fading[3] > 0 && fading[3] < 0.2)
    assert.ok(metrics.longIdle > 0.98 && metrics.wakeAfterInput < 0.01)
    assert.ok(
      metrics.heldAtContact &&
        metrics.restoredModifier &&
        metrics.physicalHoldSurvives &&
        metrics.keysReleased
    )
    assert.ok(
      metrics.headLeadsTurn &&
        metrics.gazeLeadsBody &&
        metrics.switchPreservesInput
    )
    assert.ok(metrics.keyboardUpdates)
    assert.ok(metrics.pawMarkings, 'Sesame Milk has white front toes and fully white hind feet in profile')
    assert.ok(metrics.chordPixels && metrics.burstReleased && metrics.privateBurst)
    assert.ok(metrics.eyesTurnFirst)
    assert.equal(metrics.maxEarSeamPixels, 0)
    assert.deepEqual(metrics.noseVisible, [false, false, true, false, false])
    const busy = metrics.busyInput
    assert.ok(busy.lift > 5 && busy.lift < 14)
    assert.ok(
      Math.abs(busy.planted) < 0.01 &&
        busy.rebound > 10 &&
        busy.rebound < 36 &&
        busy.error < 0.01
    )
    assert.ok(busy.freePaw && busy.stroked > 0.92 && busy.reopened < 0.02)
    assert.ok(metrics.neckBends.every((degrees) => degrees < 35))
    assert.ok(metrics.shoulder[0] > 220 && metrics.shoulder[3] === 255,
      'The chest ruff covers the proximal foreleg during a left click')
    assert.ok(metrics.mousePaw[0] < 75 && metrics.mousePaw[3] === 255,
      'The reaching forepaw stays opaque on the mouse')
    assert.ok(metrics.maxCrossingPixels < 90)
    assert.ok(
      metrics.aiCats.maxCrossingPixels < 90 &&
        metrics.aiCats.distinctCount === 4 &&
        metrics.aiCats.aiHandoverActive &&
        metrics.aiCats.aiHandoverDone
    )
    assert.ok(metrics.maxTurnPixels < 65)
    assert.ok(metrics.maxSettledPixels < 20)
    assert.ok(metrics.independentBlink && metrics.scriptedEyes)
    const cv = metrics.capsVisual
    assert.ok(cv.startup > 12 && cv.offMid > 0 && cv.offMid < cv.startup)
    assert.ok(cv.off === 0 && cv.private === 0 && cv.onMid > 0)
    assert.ok(cv.typedWhileOn && cv.liftOn > 5 && cv.liftOff > 5)
    assert.deepEqual(metrics.buttonFeedback, [1, 2, 3, 4, 5, 6, 7])
    assert.ok(metrics.capsOn && metrics.capsOff)
    assert.ok(metrics.testedContacts >= 240 && metrics.maxContactError < 0.01)
    assert.ok(metrics.germanKeys)
    assert.ok(metrics.gazeX > 5 && metrics.gazeY > 1)
    assert.ok(
      metrics.pupilArea[0] < metrics.pupilArea[1] * 0.3 &&
        metrics.pupilArea[1] > 100
    )
    assert.ok(metrics.tailTravel > 4)
    assert.ok(
      metrics.maxStepPerFrame < 12 &&
        metrics.maxYawStep < 0.13 &&
        metrics.fullBrace
    )
    assert.ok(
      metrics.privacy &&
        metrics.queued &&
        metrics.heldDrag &&
        metrics.released &&
        metrics.regionalKeys
    )
  } finally {
    await browser.close()
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
