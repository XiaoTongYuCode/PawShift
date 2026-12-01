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
      const t = i * 33
      const x = 47 * Math.sin(t / 84),
        y = 10 * Math.cos(t / 111)
      events.push([
        145 + i * 34,
        {
          type: 'move',
          x: x - prevX,
          y: y - prevY,
          gx: Math.tanh((x - 1) / 106),
          gy: Math.tanh((y - 15) / 98)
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
