// Both images are already projected into the published reference camera.
function landmarks(pixels, width, board, keyFraction, surfaceFraction) {
  const size = board.width
  const row = (fraction) => Math.round(board.bottom - fraction * size)
  const col = (fraction) => Math.round(board.left + fraction * size)
  const isToe = (x, y) => {
    const i = (y * width + x) * 4
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2]
    return r < 115 && r - g > 8 && g - b > 5
  }
  let right = col(0.65) - 1,
    tailY = 0,
    tailN = 0
  for (let x = Math.min(width - 1, col(1.04)); x > col(0.65); x--) {
    for (let y = row(0.7); y < row(0.26); y++) {
      if (!isToe(x, y)) continue
      right = Math.max(x, right)
      tailN++
      tailY += y
    }
    if (tailN && x === right - 3) break
  }
  let contact = null
  if (keyFraction != null) {
    const center = col(keyFraction),
      radius = Math.round(size * 0.088)
    let bottom = 0,
      xsum = 0,
      count = 0
    for (let y = row(0.052); y >= row(0.207); y--) {
      const xs = []
      for (let x = center - radius; x <= center + radius; x++)
        if (isToe(x, y)) xs.push(x)
      if (!bottom && xs.length >= 3) bottom = y
      if (bottom && y < bottom - 2) break
      if (bottom)
        for (const x of xs) {
          xsum += x
          count++
        }
    }
    if (count && bottom >= row(surfaceFraction))
      contact = [+(xsum / count).toFixed(2), bottom]
  }
  return {
    tail: tailN ? [right, +(tailY / tailN).toFixed(2)] : null,
    contact
  }
}
function landmarkSummary(frames) {
  const mean = (v) =>
    v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : null
  const tips = frames.filter((f) => f.tail?.every(Boolean)).map((f) => f.tail)
  const contactFrames = {
    reference: 0,
    replica: 0,
    shared: 0,
    referenceOnly: 0,
    replicaOnly: 0
  }
  const pairedErrors = []
  const contacts = new Map()
  for (const f of frames) {
    if (!f.strike) continue
    const [a, b] = f.strike.contacts
    if (a) contactFrames.reference++
    if (b) contactFrames.replica++
    if (a && b) {
      contactFrames.shared++
      pairedErrors.push(Math.hypot(a[0] - b[0], a[1] - b[1]))
    } else if (a) contactFrames.referenceOnly++
    else if (b) contactFrames.replicaOnly++
    const hit = contacts.get(f.strike.index) ?? {
      code: f.strike.code,
      tips: [null, null]
    }
    f.strike.contacts.forEach((point, i) => {
      if (point && (!hit.tips[i] || point[1] > hit.tips[i].xy[1]))
        hit.tips[i] = { xy: point, time: f.time }
    })
    contacts.set(f.strike.index, hit)
  }
  const strikes = [...contacts.values()].filter((s) => s.tips.every(Boolean))
  return {
    tailMeanAbsYPx: mean(tips.map(([a, b]) => Math.abs(a[1] - b[1]))),
    tailMeanAbsXPx: mean(tips.map(([a, b]) => Math.abs(a[0] - b[0]))),
    meanVisibleToeErrorPx: mean(
      strikes.map(({ tips: [a, b] }) =>
        Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1])
      )
    ),
    ...(contacts.size
      ? { contactFrames, sameFrameContactErrorPx: mean(pairedErrors) }
      : {}),
    strikes
  }
}
module.exports = { landmarks, landmarkSummary }
