;(() => {
  const { cats, coats, palettes, breeds, shapesByBreed } = typeof module === 'object' ? require('./skins.js') : PawSkins
  const labels = {
    solid: ['Solid coat', '纯色'],
    tabby: ['Tabby', '虎斑'],
    tuxedo: ['Bicolor', '双色'],
    point: ['Colorpoint', '重点色']
  }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const lum = ([r, g, b]) => r * 0.299 + g * 0.587 + b * 0.114
  const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f)
  const hex = (rgb) =>
    '#' +
    rgb
      .map((v) =>
        Math.round(clamp(v, 0, 255))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
  function baseCoat(pattern) {
    if (pattern === 'point') return cats.miso
    if (pattern === 'solid') return cats.cinder
    return cats.maple
  }
  const longhair = new Set(['Maine Coon','Ragdoll','Persian','Norwegian Forest Cat','Siberian','Birman',
    'Chinchilla Persian','British Longhair','Himalayan','Neva Masquerade','Turkish Van','Turkish Angora',
    'Somali','Balinese','Ragamuffin','Domestic Longhair','Cymric','Shandong Lion Cat'])
  function colorsFor(id) {
    const [, , fur, shadow, bib, accent, eye, nose] = palettes[id]
    return {fur:'#'+fur,shadow:'#'+shadow,bib:'#'+bib,accent:'#'+accent,eye:'#'+eye,nose:'#'+nose,
      light:hex(mix(rgb('#'+fur),rgb('#'+bib),.42)),ear:hex(mix(rgb('#'+nose),[248,203,187],.55))}
  }
  function template(i) {
    const [breedZh,breedEn,profile,marking,palette,zh,en] = breeds[i % breeds.length]
    return {zh,en,breed:[breedEn,breedZh],profile,marking,pattern:coats[marking][2],
      longhair:longhair.has(breedEn),build:1,headRoundness:1,rumpWidth:1,tufts:false,...shapesByBreed[profile],...colorsFor(palette)}
  }
  // All sampling regions are measured in eye separations, so a crop or a tilted
  // photograph has the same coordinates. Each palette color comes from a patch.
  function fromPhoto(image, points, name) {
    const { width, height, data } = image
    const validPoint = (point) =>
      Array.isArray(point) &&
      point.length === 2 &&
      point.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
    if (!validPoint(points?.left) || !validPoint(points?.right))
      throw Error('eyes')
    const coords = (p) => [p[0] * width, p[1] * height]
    const [left, right] = [coords(points.left), coords(points.right)].sort(
      (a, b) => a[0] - b[0]
    )
    const dx = right[0] - left[0],
      dy = right[1] - left[1],
      span = Math.hypot(dx, dy)
    if (span < 8 || span > Math.hypot(width, height) * 0.72) throw Error('eyes')
    const x0 = (left[0] + right[0]) / 2,
      y0 = (left[1] + right[1]) / 2
    function local(x, y) {
      return [x0 + x * dx - y * dy, y0 + x * dy + y * dx]
    }
    function pixel(x, y) {
      x = Math.round(x)
      y = Math.round(y)
      if (x < 0 || x >= width || y < 0 || y >= height) return null
      const i = (y * width + x) * 4
      return data[i + 3] > 200 ? [data[i], data[i + 1], data[i + 2]] : null
    }
    function patch(center, rx, ry = rx) {
      const out = []
      for (let j = -7; j <= 7; j++)
        for (let i = -7; i <= 7; i++) {
          if (i * i + j * j > 49) continue
          const c = pixel(
            center[0] + (span * rx * i) / 7,
            center[1] + (span * ry * j) / 7
          )
          if (c) out.push(c)
        }
      return out
    }
    function tone(colors, percent, fallback) {
      if (!colors.length) return fallback
      const sorted = colors.slice().sort((a, b) => lum(a) - lum(b))
      const index = Math.round((sorted.length - 1) * percent)
      const samples = sorted.slice(Math.max(0, index - 4), index + 5)
      return [0, 1, 2].map(
        (k) => samples.reduce((sum, c) => sum + c[k], 0) / samples.length
      )
    }
    const brow = patch(local(0, -0.46), 0.53, 0.25)
    const cheeks = [
      ...patch(local(-0.77, 0.24), 0.19),
      ...patch(local(0.77, 0.24), 0.19)
    ]
    const coat = [...brow, ...cheeks]
    if (coat.length < 40) throw Error('crop')
    const muzzle = [
      ...patch(local(-0.27, 0.64), 0.19),
      ...patch(local(0.27, 0.64), 0.19)
    ]
    const breast = patch(local(0, 1.23), 0.35, 0.24)
    const base = tone(coat, 0.63, [174, 158, 139]),
      dark = tone(brow, 0.12, mix(base, [45, 37, 35], 0.37))
    const cream = tone(
      [...muzzle, ...breast],
      0.9,
      mix(base, [249, 240, 226], 0.65)
    )
    const light = lum(cream) - lum(base),
      face = lum(tone(muzzle, 0.35, cream))
    const broadContrast = lum(tone(brow, 0.82, base)) - lum(dark)
    // Compare nearby patches across the forehead; a broad lighting gradient
    // alone does not give the recurring dark/light reversals of tabby markings.
    let texture = 0
    for (const row of [-0.3, -0.44, -0.58]) {
      const line = Array.from({ length: 13 }, (_, i) =>
        lum(tone(patch(local(-0.48 + i * 0.08, row), 0.024), 0.5, base))
      )
      for (let i = 1; i < line.length - 1; i++)
        texture += Math.abs(line[i] - (line[i - 1] + line[i + 1]) / 2)
    }
    texture /= 33
    let pattern = 'solid'
    if (lum(base) < 110 && light > 63) pattern = 'tuxedo'
    else if (face < lum(base) - 35 && lum(dark) > face + 13) pattern = 'point'
    else if (texture > 3.2 && broadContrast > 23) pattern = 'tabby'
    else if (light > 43) pattern = 'tuxedo'
    // Keep the golden guard hairs in a pale tabby instead of letting the white
    // cheeks desaturate its whole coat. Neutral and cool coats retain their tint.
    const warmFur =
      base[0] - base[2] > 24 && pattern === 'tabby'
        ? coat.filter((c) => c[0] - c[2] > (base[0] - base[2]) * 1.08)
        : []
    const fur =
      warmFur.length > 35 ? mix(base, tone(warmFur, 0.67, base), 0.72) : base
    const shadow =
      pattern === 'point'
        ? tone(muzzle, 0.2, dark)
        : mix(dark, base, pattern === 'tabby' ? 0.22 : 0.1)
    // Borrow the photographed coat while retaining the illustrated eye,
    // silhouettes, light direction, and markings of the original drawing.
    const model = baseCoat(pattern)
    const paleGold =
      pattern === 'tabby' && base[0] - base[2] > 24 && lum(base) > 145
    const coatColor = paleGold ? mix(fur, [251, 190, 100], 0.37) : fur
    const stripeColor =
      pattern === 'tabby'
        ? mix(
            shadow,
            coatColor.map((v, i) => v * [0.72, 0.6, 0.47][i]),
            0.42
          )
        : shadow
    const chest =
      lum(cream) > lum(base) + 10 ? mix(cream, [255, 247, 226], 0.63) : cream
    return {
      ...model,
      zh: name,
      en: name,
      pattern,
      breed: labels[pattern].slice(),
      fur: hex(coatColor),
      shadow: hex(stripeColor),
      light: hex(mix(coatColor, chest, 0.45)),
      bib: hex(chest),
      ...(pattern === 'tabby'
        ? { backStripe: hex(mix(coatColor, stripeColor, 0.58)) }
        : {})
    }
  }
  const api = { template, templateCount: breeds.length, labels, fromPhoto, colorsFor }
  if (typeof module === 'object' && module.exports) module.exports = api
  else globalThis.PawPhoto = api
})()
