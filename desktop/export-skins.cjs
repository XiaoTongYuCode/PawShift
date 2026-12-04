const fs = require('node:fs/promises')
const path = require('node:path')
const skins = require('../ui/skins.js')
const files = require('../ui/skin-files.js')

async function writeNew(folder, file) {
  const suffix = '.pawshift.json'
  const base = file.name.slice(0, -suffix.length)
  for (let i = 1; ; i++) {
    const name = base + (i === 1 ? '' : ' (' + i + ')') + suffix
    try {
      await fs.writeFile(path.join(folder, name), file.text, { flag: 'wx' })
      return
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
  }
}
module.exports = async function exportSkins(dialog, panel, ids, catalog, tr) {
  let saved = 0
  try {
    const selected = files(ids, catalog, skins.validate)
    if (selected.length === 1) {
      const picked = await dialog.showSaveDialog(panel, {
        title: tr('导出皮肤', 'Export skin'),
        buttonLabel: tr('保存', 'Save'),
        defaultPath: selected[0].name,
        filters: [
          { name: tr('PawShift 皮肤', 'PawShift skin'), extensions: ['json'] }
        ]
      })
      if (picked.canceled || !picked.filePath) return false
      await fs.writeFile(picked.filePath, selected[0].text)
    } else {
      const picked = await dialog.showOpenDialog(panel, {
        title: tr('选择导出文件夹', 'Choose export folder'),
        buttonLabel: tr('导出到此处', 'Export here'),
        properties: ['openDirectory', 'createDirectory']
      })
      if (picked.canceled || !picked.filePaths.length) return false
      for (const file of selected) {
        await writeNew(picked.filePaths[0], file)
        saved++
      }
    }
    return true
  } catch {
    dialog.showErrorBox(
      'PawShift',
      tr(
        '导出未完成，已保存 ' + saved + ' 个文件。请检查保存位置。',
        'Export incomplete. Saved ' + saved + ' files. Check the destination.'
      )
    )
    return false
  }
}
