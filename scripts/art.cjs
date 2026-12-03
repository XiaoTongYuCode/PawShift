const { chromium } = require('playwright-core')
const fs = require('node:fs'),
  path = require('node:path')
async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage()
    for (const name of ['skins', 'illustration', 'rig', 'keyboard', 'scene'])
      await page.addScriptTag({ path: path.resolve('ui', name + '.js') })
    fs.mkdirSync('assets', { recursive: true })
    // The four-cat brand artwork lives in assets/icon.icns and assets/icon.png.
    // The monochrome menu bar template follows the pet silhouette.
    const url = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 128
      const c = canvas.getContext('2d')
      c.scale(0.5, 0.5)
      c.translate(130, 139)
      c.scale(1.53, 1.53)
      PawArt.path(
        c,
        'M-61 -25 L-58 -74 L-25 -55 Q0 -64 24 -54 L56 -76 L61 -28 Q84 11 55 39 Q13 69 -37 48 Q-79 35 -69 0Z',
        '#000',
        null
      )
      c.globalCompositeOperation = 'destination-out'
      PawArt.ellipse(c, -26, -1, 11, 16, 'black')
      PawArt.ellipse(c, 26, -1, 11, 16, 'black')
      PawArt.ellipse(c, 0, 24, 7, 4, 'black')
      return canvas.toDataURL()
    })
    fs.writeFileSync(
      'assets/trayTemplate.png',
      Buffer.from(url.split(',')[1], 'base64')
    )
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
