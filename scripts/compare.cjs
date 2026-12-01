/* A local visual comparison. The reference media stay in the OS temporary
   directory. Only PawShift artwork is used to build and distribute the app. */
const { chromium } = require('playwright-core')
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const { execFileSync } = require('node:child_process')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pawshift-compare-'))
const root = path.resolve(__dirname, '..')
const { measure, keyboardBounds } = require('./silhouette.cjs')
const { compareMotion } = require('./motion-study.cjs')
const { createReplay, typingEvents } = require('./comparison-input.cjs')
const { landmarks, landmarkSummary } = require('./landmarks.cjs')
const { pathToFileURL } = require('node:url')
const clips = [
  { name: 'typing', times: [0, 0.8, 1.4, 2.5, 3.15, 4.4], frames: 88 },
  { name: 'mouse', times: [0, 0.8, 1.65, 2.85, 3.6, 4.85], frames: 94 },
  {
    name: 'handover',
    times: [0, 1.7, 3.2, 4.8, 6.5, 8.0, 10.0, 11.6],
    frames: 225
  }
]
function ff(args) {
  return execFileSync('ffmpeg', ['-v', 'error', '-y', ...args])
}
async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 700, height: 460 }
    })
    const fixture = path.join(dir, 'canvas.html')
    fs.writeFileSync(
      fixture,
      '<canvas style="width:700px;height:460px"></canvas>'
    )
    await page.goto(pathToFileURL(fixture).href)
    await page.addScriptTag({
      content: 'globalThis.PawKeyboardBounds=' + keyboardBounds.toString()
    })
    await page.addScriptTag({
      content:
        'globalThis.PawTypingEvents=' +
        JSON.stringify(typingEvents) +
        ';globalThis.PawCreateReplay=' +
        createReplay.toString() +
        ';globalThis.PawLandmarks=' +
        landmarks.toString() +
        ';globalThis.PawLandmarkSummary=' +
        landmarkSummary.toString()
    })
    for (const name of ['skins', 'illustration', 'rig', 'keyboard', 'scene'])
      await page.addScriptTag({ path: path.join(root, 'ui', name + '.js') })
    const report = {}
    for (const clip of clips) {
      const ref = path.join(dir, clip.name + '.gif')
      execFileSync('curl', [
        '-fsSL',
        '--retry',
        '2',
        '--max-time',
        '50',
        '-o',
        ref,
        'https://raw.githubusercontent.com/Chingyim/Clack-Clack/v0.2.37/' +
          clip.name +
          '.gif'
      ])
      const source = JSON.parse(
        execFileSync('ffprobe', [
          '-v',
          'error',
          '-select_streams',
          'v',
          '-show_entries',
          'stream=width,height,nb_frames,duration',
          '-of',
          'json',
          ref
        ])
      ).streams[0]
      if (+source.nb_frames !== clip.frames)
        throw Error('Reference frame count changed: ' + clip.name)
      const frames = JSON.parse(
        execFileSync('ffprobe', [
          '-v',
          'error',
          '-select_streams',
          'v',
          '-show_frames',
          '-show_entries',
          'frame=best_effort_timestamp_time',
          '-of',
          'json',
          ref
        ])
      ).frames.map((f) => Number(f.best_effort_timestamp_time))
      const checks = await page.evaluate(({ name, times }) => {
        const el = document.querySelector('canvas'),
          out = []
        const s = new PawScene(el, {
          cat: name === 'handover' ? 'cinder' : 'miso',
          exchange: true,
          labels: true,
          lang: 'zh',
          sync: true
        })
        s.setVisible(false)
        s.started = 1000
        if (name === 'handover') s.change('miso', 1000)
        const advance = PawCreateReplay(s, name)
        let j = 0
        for (let tick = 0; j < times.length; tick++) {
          const at = tick / 60
          advance(at)
          if (at + 1e-6 >= times[j]) {
            const snap = document.createElement('canvas')
            snap.width = 700
            snap.height = 460
            const c = snap.getContext('2d')
            c.fillStyle = '#e6e6df'
            c.fillRect(0, 0, 700, 460)
            c.drawImage(el, 0, 0, 700, 460)
            out.push(snap.toDataURL().split(',')[1])
            j++
          }
        }
        s.observer.disconnect()
        return out
      }, clip)
      const pairs = []
      for (const [i, t] of clip.times.entries()) {
        const target = path.join(dir, clip.name + '-' + i + '-ref.png'),
          own = path.join(dir, clip.name + '-' + i + '-own.png'),
          pair = path.join(
            dir,
            clip.name + '-' + String(i).padStart(2, '0') + '-pair.png'
          )
        const index = frames.findLastIndex((v) => v <= t + 0.00001)
        ff([
          '-i',
          ref,
          '-vf',
          'select=eq(n\\,' + Math.max(0, index) + ')',
          '-frames:v',
          '1',
          target
        ])
        fs.writeFileSync(own, Buffer.from(checks[i], 'base64'))
        const norm =
          'scale=320:220:force_original_aspect_ratio=decrease,pad=320:220:(ow-iw)/2:(oh-ih)/2:color=0xe6e6df'
        ff([
          '-i',
          target,
          '-i',
          own,
          '-filter_complex',
          '[0:v]' + norm + '[r];[1:v]' + norm + '[p];[r][p]vstack',
          '-frames:v',
          '1',
          pair
        ])
        pairs.push(pair)
      }
      ff([
        '-i',
        path.join(dir, clip.name + '-%02d-pair.png'),
        '-vf',
        'tile=' + clip.times.length + 'x1',
        '-frames:v',
        '1',
        path.join(dir, clip.name + '-comparison.jpg')
      ])
      report[clip.name] = { source, seconds: clip.times }
      const study = await page.evaluate(compareMotion, {
        name: clip.name,
        encoded: fs.readFileSync(ref).toString('base64'),
        times: frames
      })
      report[clip.name].fullClip = study.summary
      fs.writeFileSync(
        path.join(dir, clip.name + '-motion.json'),
        JSON.stringify(study, null, 2)
      )
      if (clip.name === 'typing') {
        report.idleSiamese = {}
        for (const kind of ['ref', 'own'])
          report.idleSiamese[kind] = await page.evaluate(
            measure,
            fs
              .readFileSync(path.join(dir, 'typing-0-' + kind + '.png'))
              .toString('base64')
          )
      }
    }
    fs.writeFileSync(
      path.join(dir, 'samples.json'),
      JSON.stringify(report, null, 2)
    )
    console.log(JSON.stringify({ directory: dir, samples: report }, null, 2))
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
