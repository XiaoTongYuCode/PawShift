const defaults = Object.freeze({
  cat: 'maple',
  language: 'auto',
  layout: 'us',
  scale: 100,
  privacy: false,
  sync: false,
  paused: false,
  exchange: true,
  exchangeSound: true,
  labels: true,
  keyLegends: true,
  reducedMotion: false,
  keySound: 'off',
  mouseSound: 'off',
  keyVolume: 100,
  mouseVolume: 100,
  top: true,
  spaces: true,
  passThrough: false,
  launchAtLogin: false,
  quietApps: []
})
const lists = {
  cat: ['cinder', 'miso', 'maple', 'atlas'],
  language: ['auto', 'zh', 'en'],
  layout: ['us', 'de'],
  keySound: ['off', 'felt', 'switch', 'ceramic'],
  mouseSound: ['off', 'soft', 'snap']
}
function normalize(key, value) {
  if (!Object.hasOwn(defaults, key)) return undefined
  if (
    key === 'cat' &&
    typeof value === 'string' &&
    /^skin-[a-z][a-z0-9-]{0,31}$/.test(value)
  )
    return value
  if (key === 'quietApps')
    return Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (v) => typeof v === 'string' && v.length > 0 && v.length < 1024
            )
          )
        ].slice(0, 32)
      : undefined
  if (lists[key]) return lists[key].includes(value) ? value : undefined
  if (typeof defaults[key] === 'boolean')
    return typeof value === 'boolean' ? value : undefined
  if (!Number.isFinite(value)) return undefined
  const [min, max] = key === 'scale' ? [40, 140] : [0, 100]
  return Math.round(Math.max(min, Math.min(max, value)))
}
function systemLanguage(preferred) {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split(/[-_]/)[0]
    if (base === 'zh' || base === 'en') return base
  }
  return 'en'
}
function preferences(input) {
  const out = { ...defaults }
  for (const [k, v] of Object.entries(input || {})) {
    const value = normalize(k, v)
    if (value !== undefined) out[k] = value
  }
  return out
}
function place(rect, area) {
  const limit = (n, lo, hi) =>
    Math.round(Math.min(Math.max(lo, hi), Math.max(lo, n)))
  return {
    x: limit(rect.x, area.x, area.x + area.width - rect.width),
    y: limit(rect.y, area.y, area.y + area.height - rect.height),
    width: rect.width,
    height: rect.height
  }
}
module.exports = { defaults, normalize, preferences, place, systemLanguage }
