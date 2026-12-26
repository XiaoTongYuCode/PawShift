// Render built-ins with the same native pipeline used for imported JSON skins.
const {execFileSync} = require('node:child_process')
const {writeFileSync} = require('node:fs')
const path = require('node:path')
const skins = require('../ui/cursor-skins.js')
const exe = process.argv[2] || 'dist/PawShift-darwin-arm64/PawShift.app/Contents/Resources/PawMotion'
for (const {id,skin} of skins.presets) {
  const icons = JSON.parse(execFileSync(exe,['--skin-icons',skins.token(skin)],{maxBuffer:2097152}))
  for (const [name,data] of Object.entries(icons)) {
    const key = name === 'head' ? id+'-head' : id+'-icon-'+name
    writeFileSync(path.join(__dirname,'../ui/poses',key+'.png'),Buffer.from(data.split(',')[1],'base64'))
  }
}
