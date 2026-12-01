// Reconstruct the visible events in the public 0.2.37 demonstration. These
// inputs are solely for the comparison tool. The desktop app reads live events.
// First warm key face in the GIF, with one 60 Hz tick allowed for capture.
const typingEvents = [
  [0.433, 'KeyC'],
  [0.633, 'KeyL'],
  [0.883, 'KeyA'],
  [1.133, 'KeyC'],
  [1.333, 'KeyK'],
  [1.583, 'Space'],
  [1.783, 'KeyC'],
  [2.033, 'KeyL'],
  [2.283, 'KeyA'],
  [2.483, 'KeyC'],
  [2.733, 'KeyK']
]
function createReplay(
  scene,
  name,
  keys = globalThis.PawTypingEvents || typingEvents
) {
  // Replay the eye event visible in each reference recording. Interactive
  // desktop sessions schedule their own blinks independently of these clips.
  scene.nextBlink = name === 'mouse' ? 2.38 : Infinity
  // Centers of the visible mouse wheel at direction changes, in the GIF's pixels.
  const wheel = [
    [0.45, 76, 334],
    [0.65, 86, 352],
    [0.95, 87, 353],
    [1.2, 87, 342],
    [1.5, 86, 317],
    [1.65, 79, 316],
    [1.8, 63, 317],
    [2.05, 50, 328],
    [2.35, 50, 353],
    [2.7, 50, 353],
    [2.9, 50, 335],
    [3.2, 54, 317],
    [3.36, 68, 316],
    [3.55, 84, 320],
    [3.9, 87, 350],
    [4.12, 87, 351]
  ]
  const origin = 1000
  let nextKey = 0,
    tick = 0,
    segment = 0,
    last = [76, 334]
  return function advance(time) {
    while (tick / 60 <= time + 1e-7) {
      const seconds = tick / 60,
        at = origin + seconds * 1000
      if (name === 'typing') {
        while (nextKey < keys.length && keys[nextKey][0] <= seconds) {
          const [stamp, code] = keys[nextKey++]
          scene.input({ type: 'key', code }, origin + stamp * 1000)
        }
      } else if (name === 'mouse') {
        if (tick === 1) scene.input({ type: 'gaze', x: -0.44, y: 0.6 }, at)
        if (seconds >= wheel[0][0] && seconds <= 4.12 && tick % 2 === 0) {
          while (segment + 2 < wheel.length && wheel[segment + 1][0] < seconds)
            segment++
          const a = wheel[segment],
            b = wheel[segment + 1],
            u = Math.max(0, Math.min(1, (seconds - a[0]) / (b[0] - a[0])))
          const x = a[1] + (b[1] - a[1]) * u,
            y = a[2] + (b[2] - a[2]) * u
          // Approximate physical deltas from normalized prop displacement. The
          // published footage does not expose the hardware stream or screen cursor.
          const units = 370 / 303
          scene.input(
            {
              type: 'move',
              x: ((last[0] - x) * units) / 0.27,
              y: ((last[1] - y) * units) / 0.27
            },
            at
          )
          last = [x, y]
        }
      }
      scene.paint(at)
      tick++
    }
  }
}
module.exports = { createReplay, typingEvents }
