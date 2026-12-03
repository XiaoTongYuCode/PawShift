// Render the app's keyboard, mouse and handover at a fixed 30 fps.
const { chromium } = require('playwright-core')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const output = path.join(root, 'docs/preview')
const fps = 30

function gestures() {
  const events = []
  function type(text, start) {
    let t = start
    for (const [i, letter] of [...text].entries()) {
      const code = 'Key' + letter
      events.push([t, { type: 'key', code, held: true }], [t + 88, { type: 'keyUp', code }])
      t += [210, 175, 235, 190][i % 4]
    }
  }
  type('PAWSHIFT', 450)
  let lastX = 0, lastY = 0
  for (let i = 0; i <= 96; i++) {
    const u = i / 96
    const x = 85 * Math.sin(2 * Math.PI * u)
    const y = 62 * Math.sin(3 * Math.PI * u)
    events.push([2650 + i * 1000 / fps, {
      type: 'move', x: x - lastX, y: y - lastY, gx: x / 110, gy: y / 90
    }])
    lastX = x
    lastY = y
  }
  for (const [t, button] of [[3170,1],[3460,1],[4520,3],[5210,7],[5390,7]]) {
    events.push([t,{type:'button',button,held:button < 6}],[t+100,{type:'buttonUp',button}])
  }
  type('HELLO', 6440)
  return events.sort((a, b) => a[0] - b[0])
}

async function main() {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'paw-video-'))
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    for (const [name, seconds] of [['cinder', 8.4], ['handover', 9.8]]) {
      const page = await browser.newPage({ reducedMotion: 'no-preference' })
      for (const id of ['skins','illustration','keyboard','rig','scene'])
        await page.addScriptTag({ path: path.join(root, 'ui', id + '.js') })
      await page.evaluate(({ name, events }) => {
        window.requestAnimationFrame = () => 0
        const scene = new PawScene(document.createElement('canvas'), {
          cat: 'cinder', lang: 'zh', labels: true, exchange: true
        })
        scene.observer.disconnect()
        scene.size = { width: 1280, height: 720 }
        scene.started = scene.lastActivity = 0
        const frame = document.createElement('canvas')
        frame.width = 1280
        frame.height = 720
        const ctx = frame.getContext('2d')
        let changed = false
        window.renderFrame = t => {
          if (name === 'handover') {
            if (!changed && t >= 400) {
              scene.change('maple', t)
              changed = true
            }
          } else {
            while (events.length && events[0][0] <= t) {
              const [at, event] = events.shift()
              scene.input(event, at)
            }
          }
          scene.paint(t)
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, frame.width, frame.height)
          ctx.drawImage(scene.canvas, 0, 0, frame.width, frame.height)
          return frame.toDataURL().split(',')[1]
        }
      }, { name, events: gestures() })
      for (let i = 0; i < Math.round(seconds * fps); i++) {
        const data = await page.evaluate(t => renderFrame(t), i * 1000 / fps)
        fs.writeFileSync(path.join(dir, i + '.png'), Buffer.from(data, 'base64'))
      }
      await page.close()
      const input = ['-loglevel','error','-y','-framerate',String(fps),'-i',path.join(dir,'%d.png')]
      execFileSync('ffmpeg', [...input,'-c:v','libx264','-crf','16','-pix_fmt','yuv420p',
        '-movflags','+faststart',path.join(output,name+'.mp4')])
      execFileSync('ffmpeg', [...input,'-filter_complex',
        'fps=20,scale=720:405:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
        '-loop','0',path.join(output,name+'.gif')])
    }
  } finally {
    await browser.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
