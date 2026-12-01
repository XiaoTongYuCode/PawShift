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
    for (let i = 0; i < 90; i++) {
      const t = i * 0.034
      const ramp = Math.min(1, t / 0.42)
      // The hand strokes across the crown several times while moving slowly
      // to one side. The prop follows the deltas, the eyes follow the cursor.
      const x = (21 * t - 30 * Math.sin(12.05 * (t + 0.145) - 3.07)) * ramp
      const y = (7 * Math.sin(8.8 * t + 2.3) - 8 * Math.sin(3 * t + 0.5)) * ramp
      const gazeX = 47 * Math.sin(t / 0.0865)
      const gazeY = 10 * Math.cos(t / 0.1143)
      events.push([
        145 + i * 34,
        {
          type: 'move',
          x: x - prevX,
          y: y - prevY,
          gx: Math.tanh((gazeX - 1) / 106),
          gy: Math.tanh((gazeY - 15) / 98)
        }
      ])
      prevX = x
      prevY = y
    }
    return events
  }
  const actions =
    kind === 'mouse'
      ? [
          { type: 'move', x: -18, y: -6 },
          { type: 'move', x: 14, y: 9 },
          { type: 'button', button: 1 },
          { type: 'move', x: -20, y: 8 },
          { type: 'button', button: 4 }
        ]
      : [
          'KeyP',
          'KeyA',
          'KeyW',
          'Space',
          'KeyS',
          'KeyH',
          'KeyI',
          'KeyF',
          'KeyT'
        ].map((code) => ({ type: 'key', code }))
  return actions.map((e, i) => [i * 135, e])
}
module.exports = { demoSequence }
