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
    for (const name of ['icon', 'trayTemplate']) {
      const url = await page.evaluate((name) => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = name === 'icon' ? 1024 : 128
        const c = canvas.getContext('2d')
        c.scale(canvas.width / 256, canvas.height / 256)
        if (name === 'icon') {
          PawArt.round(c, 8, 8, 240, 240, 55, '#31564d')
          PawArt.ellipse(c, 125, 130, 92, 92, '#e2dcb5')
          c.translate(128, 131)
          c.scale(1.19, 1.19)
          PawArt.head(c, 'maple', -0.1, 0, 1, -0.055)
        } else {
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
        }
        return canvas.toDataURL()
      }, name)
      fs.writeFileSync(
        'assets/' + name + '.png',
        Buffer.from(url.split(',')[1], 'base64')
      )
    }
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
