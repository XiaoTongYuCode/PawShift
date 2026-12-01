// Work in the camera coordinates of the official clip. Only the standing hold
// presents both full backs to the camera at fixed positions.
function handoverDetail(
  time,
  board,
  width,
  top,
  margin,
  reference,
  replica,
  masks
) {
  const intervals = [
    [0.7, 'seated'],
    [1.95, 'enter'],
    [2.85, 'rise'],
    [5.9, 'brace'],
    [6.5, 'pivot'],
    [8.55, 'exit'],
    [9.6, 'arrive'],
    [10.35, 'sit'],
    [Infinity, 'rest']
  ]
  const phase = intervals.find(([end]) => time < end)[1]
  const foot = (data, i) => {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2]
    return (r < 70 && g < 70 && b < 70) || (r < 219 && r - g > 8 && g - b > 6)
  }
  let intersection = 0,
    union = 0
  for (let y = board.top - Math.round(board.width * 0.172); y < top; y++)
    for (let x = margin; x < width - margin; x++) {
      const i = (y * width + x) * 4
      const a = foot(reference, i),
        b = foot(replica, i)
      intersection += a & b
      union += a | b
    }
  let backError = 0,
    backColumns = 0
  if (phase === 'brace') {
    for (const [lo, hi] of [
      [-0.19, 0.05],
      [0.755, 0.99]
    ]) {
      const left = Math.round(board.left + lo * board.width)
      const right = Math.round(board.left + hi * board.width)
      for (let x = left; x <= right; x++) {
        const height = masks.map((mask) => {
          for (let y = 0; y < top; y++) if (mask[y * width + x]) return y
          return null
        })
        if (height.includes(null)) continue
        backError += Math.abs(height[0] - height[1])
        backColumns++
      }
    }
  }
  return { phase, intersection, union, backError, backColumns }
}
function handoverSummary(frames) {
  const phases = {}
  for (const f of frames) {
    const h = f.handover
    const totals = (phases[h.phase] ??= {
      frames: 0,
      intersection: 0,
      union: 0,
      backError: 0,
      backColumns: 0
    })
    totals.frames++
    for (const key of ['intersection', 'union', 'backError', 'backColumns'])
      totals[key] += h[key]
  }
  return Object.fromEntries(
    Object.entries(phases).map(([name, p]) => [
      name,
      {
        frames: p.frames,
        footIoU: p.union ? +(p.intersection / p.union).toFixed(4) : null,
        ...(p.backColumns
          ? { meanBackErrorPx: +(p.backError / p.backColumns).toFixed(2) }
          : {})
      }
    ])
  )
}
module.exports = { handoverDetail, handoverSummary }
