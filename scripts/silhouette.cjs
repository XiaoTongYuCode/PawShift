function keyboardBounds({ data, width: w, height: h }) {
  const mask = new Uint8Array(w * h),
    queue = new Int32Array(w * h),
    threshold = Math.floor(h * 0.58) * w
  for (let at = threshold; at < w * h; at++)
    if (Math.max(data[at * 4], data[at * 4 + 1], data[at * 4 + 2]) < 140)
      mask[at] = 1
  let best = null
  for (let at = threshold; at < mask.length; at++)
    if (mask[at]) {
      let size = 1,
        head = 0,
        left = w,
        right = 0
      queue[0] = at
      mask[at] = 0
      const lo = new Int32Array(h).fill(w),
        hi = new Int32Array(h).fill(-1)
      while (head < size) {
        const i = queue[head++],
          x = i % w,
          y = Math.floor(i / w)
        left = Math.min(left, x)
        right = Math.max(right, x)
        lo[y] = Math.min(lo[y], x)
        hi[y] = Math.max(hi[y], x)
        for (const j of [x ? i - 1 : -1, x + 1 < w ? i + 1 : -1, i - w, i + w])
          if (j >= threshold && j < mask.length && mask[j]) {
            mask[j] = 0
            queue[size++] = j
          }
      }
      if (!best || right - left > best.right - best.left)
        best = { left, right, lo, hi }
    }
  const { left, right, lo, hi } = best,
    k = right - left + 1,
    topKey = hi.findIndex((v, y) => v - lo[y] > 0.75 * k)
  return {
    left,
    right,
    width: k,
    center: (left + right) / 2,
    top: topKey,
    bottom: hi.findLastIndex((v) => v >= 0)
  }
}

// Runs inside Chromium on a recorded frame. All lengths are normalized to the
// detected keyboard width so the recording crop and desktop scale cancel out.
async function measure(encoded) {
  const image = new Image()
  image.src = 'data:image/png;base64,' + encoded
  await image.decode()
  const c = document.createElement('canvas')
  c.width = image.width
  c.height = image.height
  const ctx = c.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const { data } = ctx.getImageData(0, 0, c.width, c.height),
    w = c.width,
    h = c.height
  const {
    left,
    right,
    width: k,
    top: topKey
  } = PawKeyboardBounds({ data, width: w, height: h })
  let top = h,
    eyeLeft = w,
    eyeRight = -1,
    irisY = 0,
    irisN = 0
  const subject = (i) =>
    Math.max(...[0, 1, 2].map((n) => Math.abs(data[i + n] - data[n]))) > 28
  for (let y = 0; y < topKey; y++)
    for (let x = left; x <= right; x++) {
      const i = (y * w + x) * 4
      if (subject(i)) top = Math.min(top, y)
      if (data[i + 2] - data[i] > 55 && data[i + 1] - data[i] > 45) {
        eyeLeft = Math.min(eyeLeft, x)
        eyeRight = Math.max(eyeRight, x)
        irisY += y
        irisN++
      }
    }
  if (!irisN || topKey < 1)
    throw Error('Siamese eyes or keyboard could not be measured')
  const y = Math.round(irisY / irisN),
    xs = []
  for (let x = left; x <= right; x++) if (subject((y * w + x) * 4)) xs.push(x)
  const ratio = (v) => Number((v / k).toFixed(3))
  return {
    catHeight: ratio(topKey - top),
    headWidth: ratio(xs.at(-1) - xs[0] + 1),
    eyeSpan: ratio(eyeRight - eyeLeft + 1),
    eyeHeight: ratio(topKey - irisY / irisN)
  }
}
module.exports = { measure, keyboardBounds }
