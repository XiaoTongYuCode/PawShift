// Local gestures for the workbench and the desktop pet use the same timeline.
function demoSequence(kind) {
  if (kind === 'hold') {
    const keys = ['ShiftLeft', 'KeyA', 'KeyL']
    return [
      ...keys.map((code) => [0, { type: 'key', code, held: true }]),
      ...keys.map((code) => [4000, { type: 'keyUp', code }])
    ]
  }
  if (kind === 'petting') return [[0, { type: 'petHead' }]]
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
