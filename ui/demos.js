// Local gestures for the workbench and the desktop pet use the same timeline.
function demoSequence(kind) {
  if (kind === 'hold') {
    const keys = ['ShiftLeft', 'KeyA', 'KeyL']
    return [
      ...keys.map((code) => [0, { type: 'key', code, held: true }]),
      ...keys.map((code) => [4000, { type: 'keyUp', code }])
    ]
  }
  if (kind === 'petting') {
    const events = []
    let prevX = 0,
      prevY = 0
    for (let i = 0; i < 86; i++) {
      const t = i * 0.034
      const ramp = Math.min(1, t / 0.42)
      // The hand strokes across the crown several times while moving slowly
      // to one side. The prop follows the deltas, the eyes follow the cursor.
      const x = (21 * t - 30 * Math.sin(12.05 * (t + 0.145) - 3.07)) * ramp
      const y = (7 * Math.sin(8.8 * t + 2.3) - 8 * Math.sin(3 * t + 0.5)) * ramp
      const gx = Math.tanh((26 * Math.sin(12.1 * t + 1.5) - 89 * ramp) / 165)
      const gy = Math.tanh((6 * Math.cos(8.75 * t + 1.1) - 48) / 155)
      events.push([
        145 + i * 34,
        i < 80
          ? { type: 'move', x: x - prevX, y: y - prevY, gx, gy }
          : { type: 'gaze', x: gx, y: gy }
      ])
      prevX = x
      prevY = y
    }
    return events
  }
  if (kind === 'mouse') {
    const events = []
    let lastX = 90,
      lastY = -55
    for (let i = 0; i < 70; i++) {
      const x = 170 * Math.cos(i / 12)
      const y = 120 * Math.sin(i / 10)
      const t = i * 35
      events.push([
        t,
        {
          type: 'move',
          x: x - lastX,
          y: y - lastY,
          gx: 0.68 * Math.tanh(x / 106),
          gy: 0.75 * Math.tanh(y / 98)
        }
      ])
      if (i % 14 === 0) events.push([t, { type: 'button', button: 1 }])
      lastX = x
      lastY = y
    }
    return events
  }
  let at = 0
  return Array.from('MOSSLING ASD', (ch, i) => {
    const code = ch === ' ' ? 'Space' : 'Key' + ch
    const down = at
    at += [185, 155, 140, 170, 145, 200][i % 6]
    return [
      [down, { type: 'key', code, held: true }],
      [down + 52, { type: 'keyUp', code }]
    ]
  }).flat()
}
module.exports = { demoSequence }
