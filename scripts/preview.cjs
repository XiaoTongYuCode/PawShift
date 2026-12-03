// Render the same poses and timings as the desktop companion, side by side.
const { chromium } = require('playwright-core')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const root = path.resolve(__dirname, '..')
async function main() {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'paw-preview-'))
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' })
    for (const id of ['skins', 'illustration', 'keyboard', 'rig', 'scene'])
      await page.addScriptTag({ path: path.join(root, 'ui', id + '.js') })
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0
      window.strip = document.createElement('canvas')
      strip.width = 960
      strip.height = 300
      window.cats = [['atlas','scratch'], ['maple','groom'], ['miso','rub']].map(([cat, action]) => {
        const scene = new PawScene(document.createElement('canvas'), { cat })
        scene.observer.disconnect()
        scene.size = { width: 640, height: 600 }
        scene.started = scene.lastActivity = 0
        scene.startAction(action, 0)
        return scene
      })
    })
    for (let i = 0; i < 160; i++) {
      const frame = await page.evaluate(t => {
        const ctx = strip.getContext('2d')
        ctx.fillStyle = '#fffaf1'
        ctx.fillRect(0, 0, strip.width, strip.height)
        cats.forEach((scene, index) => {
          if (t === 4000 && index !== 1) scene.startAction(index ? 'rub' : 'scratch', t, -1)
          scene.paint(t)
          ctx.drawImage(scene.canvas, index * 320, 0, 320, 300)
        })
        return strip.toDataURL().split(',')[1]
      }, i * 50)
      fs.writeFileSync(path.join(dir, i + '.png'), Buffer.from(frame, 'base64'))
    }
    execFileSync('ffmpeg', ['-loglevel','error','-y','-framerate','20','-i',path.join(dir,'%d.png'),
      '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
      '-loop','0',path.join(root,'docs/preview/actions.gif')])
  } finally {
    await browser.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
main().catch(e => { console.error(e); process.exitCode = 1 })
