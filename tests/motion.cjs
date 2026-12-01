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
          if (data[i] === 29 && data[i + 1] === 28 && data[i + 2] === 30) {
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
        tails.push(right)
        open.push(pupils().n)
      }
      let targets = 0,
        maxError = 0
      for (const layout of ['us', 'de']) {
        s.configure({ layout }, t)
        for (const k of PawKeys.layout(layout)) {
          for (let i = 0; i < 2; i++) {
            s.input({ type: 'key', code: k.code }, t)
            const contact = s.pawAt((s.turn - 1) % 2, t + 72)
            maxError = Math.max(
              maxError,
              Math.hypot(
                center + contact[0] - (k.x + k.w / 2),
                base + contact[1] - (k.y + k.h / 2)
              )
            )
            targets++
            t += 150
          }
        }
      }
      s.configure({ privacy: true }, t)
      s.input({ type: 'tap' }, t)
      const privacy =
        s.particles.length === 0 && s.paws.every((p) => p && !p.code)
      let maxStep = 0,
        maxYaw = 0,
        last
      for (let i = 0; i <= 612; i++) {
        const q = PawRig.handover(i / 60, center)
        if (last)
          for (const name of ['incoming', 'outgoing']) {
            maxStep = Math.max(maxStep, Math.abs(q[name].x - last[name].x))
            maxYaw = Math.max(maxYaw, Math.abs(q[name].yaw - last[name].yaw))
          }
        last = q
      }
      const sample = PawRig.handover(4, center)
      s.configure({ privacy: false, cat: 'cinder' }, t)
      s.change('atlas', t + 400)
      s.change('miso', t + 700)
      s.paint(t + 10150)
      s.paint(t + 20300)
      const queued = s.cat === 'miso' && !s.shift
      return {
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
    assert.ok(metrics.testedContacts >= 240 && metrics.maxContactError < 0.01)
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
    assert.ok(metrics.privacy && metrics.queued)
  } finally {
    await browser.close()
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
