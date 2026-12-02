;(() => {
  const cats = {
    cinder: {
      pattern: 'solid',
      tufts: false,
      build: 0.96,
      headRoundness: 1.035,
      rumpWidth: 1.035,
      en: 'Cinder',
      zh: '墨团',
      breed: ['Black cat', '黑猫'],
      fur: '#19171b',
      shadow: '#211f23',
      light: '#1a171b',
      bib: '#302e30',
      ear: '#cf9e9c',
      eye: '#e5f672',
      nose: '#19171b'
    },
    miso: {
      pattern: 'point',
      tufts: false,
      build: 0.96,
      headRoundness: 1.045,
      rumpWidth: 1.045,
      en: 'Miso',
      zh: '米酥',
      breed: ['Siamese', '暹罗猫'],
      fur: '#eee2cf',
      shadow: '#3d2c22',
      light: '#eee2d1',
      bib: '#f7edda',
      ear: '#c58f87',
      eye: '#69d1ff',
      nose: '#eee1d2'
    },
    maple: {
      pattern: 'tabby',
      tufts: false,
      build: 0.96,
      headRoundness: 1.035,
      rumpWidth: 1.04,
      en: 'Maple',
      zh: '糖枫',
      breed: ['Tabby', '橘白虎斑'],
      fur: '#d79754',
      shadow: '#aa632f',
      light: '#efc394',
      backStripe: '#bf8046',
      bib: '#fff4df',
      ear: '#e9ac83',
      eye: '#b7be73',
      nose: '#bd8068'
    },
    atlas: {
      pattern: 'tabby',
      tufts: true,
      build: 1.08,
      headRoundness: 1.055,
      rumpWidth: 1.06,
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
    for (const value of [p.headRoundness, p.rumpWidth]) {
      if (
        value !== undefined &&
        (!Number.isFinite(value) || value < 0.85 || value > 1.15)
      )
        throw Error('shape')
    }
    for (const key of fields)
      if (typeof p[key] !== 'string' || !/^#[a-f0-9]{6}$/i.test(p[key]))
        throw Error('color')
    if (
      p.backStripe !== undefined &&
      (typeof p.backStripe !== 'string' ||
        !/^#[a-f0-9]{6}$/i.test(p.backStripe))
    ) {
      throw Error('color')
    }
    const name = (v) =>
      typeof v === 'string' &&
      v.trim() &&
      [...v].length <= 35 &&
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
      ...(p.backStripe ? { backStripe: p.backStripe } : {}),
      tufts: p.tufts,
      build: p.build,
      headRoundness: p.headRoundness ?? 1,
      rumpWidth: p.rumpWidth ?? 1,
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
