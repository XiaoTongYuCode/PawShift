;(() => {
  const cats = {
    cinder: {
      pattern: 'solid',
      tufts: false,
      build: 1,
      en: 'Cinder',
      zh: '墨团',
      breed: ['Black cat', '黑猫'],
      fur: '#242326',
      shadow: '#161618',
      light: '#2d2b2e',
      bib: '#302e30',
      ear: '#cf9e9c',
      eye: '#e8d384',
      nose: '#c68482'
    },
    miso: {
      pattern: 'point',
      tufts: false,
      build: 0.93,
      en: 'Miso',
      zh: '米酥',
      breed: ['Siamese', '暹罗猫'],
      fur: '#e7d4b4',
      shadow: '#483629',
      light: '#edddc3',
      bib: '#f7edda',
      ear: '#c58f87',
      eye: '#6acdf2',
      nose: '#8c625e'
    },
    maple: {
      pattern: 'tabby',
      tufts: false,
      build: 1.02,
      en: 'Maple',
      zh: '糖枫',
      breed: ['Tabby', '橘白虎斑'],
      fur: '#d79b57',
      shadow: '#aa6a37',
      light: '#e0a665',
      bib: '#fff2dd',
      ear: '#db9e8d',
      eye: '#c6c779',
      nose: '#b57571'
    },
    atlas: {
      pattern: 'tabby',
      tufts: true,
      build: 1.08,
      en: 'Atlas',
      zh: '云杉',
      breed: ['Maine Coon', '缅因猫'],
      fur: '#9d9a96',
      shadow: '#676970',
      light: '#c6c2b7',
      bib: '#e8dfcf',
      ear: '#c99c99',
      eye: '#dab978',
      nose: '#a87977'
    }
  }
  const fields = ['fur', 'shadow', 'light', 'bib', 'ear', 'eye', 'nose']
  function validate(obj) {
    if (
      !obj ||
      obj.version !== 1 ||
      typeof obj.id !== 'string' ||
      !/^[a-z][a-z0-9-]{0,31}$/.test(obj.id)
    )
      throw Error('id')
    const p = obj.skin
    if (
      !p ||
      !['solid', 'tuxedo', 'point', 'tabby'].includes(p.pattern) ||
      typeof p.tufts !== 'boolean' ||
      !Number.isFinite(p.build) ||
      p.build < 0.85 ||
      p.build > 1.15
    )
      throw Error('shape')
    for (const key of fields)
      if (typeof p[key] !== 'string' || !/^#[a-f0-9]{6}$/i.test(p[key]))
        throw Error('color')
    const name = (v) =>
      typeof v === 'string' &&
      v.trim() &&
      v.length <= 35 &&
      !/[\x00-\x1f]/.test(v)
    if (
      !name(p.zh) ||
      !name(p.en) ||
      !Array.isArray(p.breed) ||
      p.breed.length !== 2 ||
      !p.breed.every(name)
    )
      throw Error('name')
    const skin = {
      pattern: p.pattern,
      tufts: p.tufts,
      build: p.build,
      zh: p.zh,
      en: p.en,
      breed: p.breed.slice()
    }
    for (const k of fields) skin[k] = p[k]
    return { version: 1, id: obj.id, skin }
  }
  const api = { cats, validate }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else globalThis.PawSkins = api
})()
