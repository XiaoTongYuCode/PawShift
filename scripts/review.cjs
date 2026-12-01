const fs = require('node:fs')
const path = require('node:path')
function saveReview(destination, clips) {
  const root = path.resolve(__dirname, '..')
  const renderer = ['skins', 'illustration', 'keyboard', 'rig', 'scene']
    .map((name) => fs.readFileSync(path.join(root, 'ui', name + '.js'), 'utf8'))
    .join('\n')
  const version = require('../package.json').version
  const template = fs.readFileSync(path.join(__dirname, 'review.html'), 'utf8')
  const html = template
    .replace('__VERSION__', version)
    .replaceAll(
      '__METRIC_LABEL__',
      clips.typing.previous ? '上轮 → 本轮' : '本轮'
    )
    .replace('__PAW_SCENE__', () => renderer)
    .replace('__MOTION_DATA__', () =>
      JSON.stringify(clips).replace(/</g, '\\u003c')
    )
  const tmp = destination + '.' + process.pid + '.tmp'
  try {
    fs.writeFileSync(tmp, html)
    fs.renameSync(tmp, destination)
  } finally {
    fs.rmSync(tmp, { force: true })
  }
}
module.exports = { saveReview }
