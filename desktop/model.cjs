const CursorSkins = require('../ui/cursor-skins.js')
const { cats } = require('../ui/skins.js')

const defaults = Object.freeze({
  cat: 'maple',
  language: 'auto',
  layout: 'us',
  scale: 80,
  privacy: false,
  typingCat: false,
  cursorEffect: true,
  cursorCoat: 'cloud',
  cursorToys: {},
  cursorAvatars: {},
  cursorSkins: [],
  cursorAvoid: true,
  cursorYarn: false,
  cursorFeedback: true,
  cursorSize: 100,
  cursorApps: [],
  // 0 removed, 1 placed empty, 2..100 new serving sequence number.
  cursorMeals: false,
  cursorWater: 0,
  cursorFood: 0,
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
  autoShift: false,
  quietApps: []
})
const lists = {
  cat: Object.keys(cats),
  cursorCoat: CursorSkins.presets.map(it=>it.id),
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
  if (key==='cursorAvatars') return CursorSkins.avatarMap(value)
  if (key==='cursorToys') return CursorSkins.toyMap(value)
  if (key==='cursorSkins') return CursorSkins.collection(value).map(it=>it.skin)
  if (key==='cursorCoat' && typeof value==='string' && /^user-v1[0-6][0-6][0-3][0-4][0-9][0-9A-F]{54}$/.test(value))return value
  if (key === 'quietApps' || key === 'cursorApps')
    return Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (v) => typeof v === 'string' && v.length > 0 && v.length < 1024 &&
                (key !== 'cursorApps' || (v.startsWith('/') && v.toLowerCase().endsWith('.app')))
            )
          )
        ].slice(0, 32)
      : undefined
  if (lists[key]) return lists[key].includes(value) ? value : undefined
  if (typeof defaults[key] === 'boolean')
    return typeof value === 'boolean' ? value : undefined
  if (!Number.isFinite(value)) return undefined
  const [min, max] = key === 'scale' ? [40, 140] : key === 'cursorSize' ? [50, 160] : [0, 100]
  return Math.round(Math.max(min, Math.min(max, value)))
}
function systemLanguage(preferred) {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split(/[-_]/)[0]
    if (base === 'zh' || base === 'en') return base
  }
  return 'en'
}
function preferences(input, { hasPlayground = true } = {}) {
  const out = { ...defaults }
  // Only a new, cursor-capable installation starts with the cursor companion.
  // Restore pre-switch profiles as typing-only, or cursor-only for Lab users
  // who had enabled it. Explicit saved switches below always win.
  if (!hasPlayground || (input && Object.keys(input).length)) {
    out.cursorEffect = false
    out.typingCat = input?.cursorEffect !== true
  }
  for (const [k, v] of Object.entries(input || {})) {
    const value = normalize(k, v)
    if (value !== undefined) out[k] = value
  }
  // Keep bowls already placed by an earlier version.
  if (!Object.hasOwn(input || {}, 'cursorMeals'))
    out.cursorMeals = !!(out.cursorWater || out.cursorFood)
  if (out.cursorMeals) {
    out.cursorWater ||= 2
    out.cursorFood ||= 2
  }
  // Older profiles derived the cursor's coat from the cat on duty.
  if (input && !Object.hasOwn(input, 'cursorCoat') && Object.hasOwn(input,'cat'))
    out.cursorCoat = out.cat==='maple' ? 'orange':'black'
  out.cursorCoat=CursorSkins.get(out.cursorCoat,out.cursorSkins).id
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
// Bounds of the seated cat, mouse and keyboard in the desktop scene (888 × 756).
// The canvas keeps its extra room for cats walking in and out during a handover.
function petFrame(scale, skin) {
  const width = Math.round((564 * scale) / 100)
  const height = Math.round((480 * scale) / 100)
  const k = Math.min(width / 888, height / 756)
  const x = (p) => Math.round((width - 888 * k) / 2 + p * k)
  const y = (p) => Math.round((height - 756 * k) / 2 + p * k)
  const left = x(146),
    top = y(skin?.tufts || skin?.hairStyle === 'highCurls' ? 158 : 179)
  return {
    width,
    height,
    ink: { x: left, y: top, width: x(576) - left, height: y(615) - top }
  }
}

function positionPet(frame, requested, area) {
  const ink = place({ ...frame.ink, ...requested }, area)
  const scene = {
    x: ink.x - frame.ink.x,
    y: ink.y - frame.ink.y,
    width: frame.width,
    height: frame.height
  }
  // macOS constrains a panel to its work area. Scroll the transparent margins
  // inside that panel so the artwork can still reach every edge.
  const window = place(scene, area)
  window.width = Math.min(window.width, area.width)
  window.height = Math.min(window.height, area.height)
  return { ink, scene, window }
}
module.exports = {
  defaults,
  normalize,
  preferences,
  place,
  petFrame,
  positionPet,
  systemLanguage
}
