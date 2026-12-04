// Keep every exported file readable by the existing single-skin importer.
;(() => {
  function files(ids, catalog, validate) {
    if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length)
      throw Error('Invalid skin selection')
    const reserved = new Set(ids.map((key) => key.replace(/^skin-/, '')))
    const used = new Set()
    return ids.map((key) => {
      if (!Object.hasOwn(catalog, key)) throw Error('Unknown skin')
      const base = key.replace(/^skin-/, '')
      let id = base
      // A built-in and its imported copy can have the same portable ID.
      for (let i = 2; used.has(id) || (id !== base && reserved.has(id)); i++) {
        const suffix = '-' + i
        id = base.slice(0, 32 - suffix.length) + suffix
      }
      used.add(id)
      const pack = { version: 1, id, skin: catalog[key] }
      validate(pack)
      const text = JSON.stringify(pack, null, 2) + '\n'
      if (new TextEncoder().encode(text).length > 32768)
        throw Error('Skin too large')
      return { name: id + '.pawshift.json', text }
    })
  }
  if (typeof module !== 'undefined') module.exports = files
  else globalThis.skinFiles = files
})()
