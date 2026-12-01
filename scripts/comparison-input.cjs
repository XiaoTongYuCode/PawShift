// Reconstruct the visible events in the public 0.2.37 demonstration. These
// inputs are solely for the comparison tool. The desktop app reads live events.
// Estimate onset within the capture frames from the first warm cap and the
// label’s subsequent vertical displacement at the measured rise speed.
const typingEvents = [
  [0.431, 'KeyC'],
  [0.648, 'KeyL'],
  [0.883, 'KeyA'],
  [1.118, 'KeyC'],
  [1.349, 'KeyK'],
  [1.58, 'Space'],
  [1.799, 'KeyC'],
  [2.032, 'KeyL'],
  [2.268, 'KeyA'],
  [2.497, 'KeyC'],
  [2.732, 'KeyK']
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
    [3.9, 87, 351]
  ]
  // The GIF omits the cursor. Estimate its direction from the dark pupil's
  // offset inside the blue iris at turns. Physical motion and cursor gaze
  // enter the desktop scene independently, just as they do on screen.
  const gaze = [
    [0, -0.13, 0.1],
    [0.16, -0.75, 0.58],
    [0.5, -0.76, 0.61],
    [0.76, -0.62, 0.84],
    [0.97, -0.06, 0.91],
    [1.22, 0.34, 0.79],
    [1.46, 0.31, 0.13],
    [1.73, -0.16, -0.5],
    [1.99, -0.7, -0.1],
    [2.23, -0.78, 0.65],
    [2.68, -0.75, 0.82],
    [2.96, -0.69, 0.69],
    [3.23, -0.74, 0.02],
    [3.46, -0.89, -0.36],
    [3.72, -0.91, 0.1],
    [3.97, -0.89, 0.61]
  ]
  let gazeSegment = 0
  const origin = 1000
  let nextKey = 0,
    tick = 0,
    segment = 0,
    last = [76, 334]
  return function advance(time) {
    while (tick / 60 <= time + 1e-7) {
      const seconds = tick / 60,
        at = origin + seconds * 1000
      // The breed selection in the recording follows about 360 ms of pre-roll.
      if (name === 'handover' && tick === 22) scene.change('miso', at)
      if (name === 'typing') {
        while (nextKey < keys.length && keys[nextKey][0] <= seconds) {
          const [stamp, code] = keys[nextKey++]
          scene.input({ type: 'key', code }, origin + stamp * 1000)
        }
      } else if (name === 'mouse') {
        const observed = seconds + 0.045
        while (
          gazeSegment + 2 < gaze.length &&
          gaze[gazeSegment + 1][0] < observed
        )
          gazeSegment++
        const [ta, ax, ay] = gaze[gazeSegment]
        const [tb, bx, by] = gaze[gazeSegment + 1]
        const weight = Math.min(1, (observed - ta) / (tb - ta))
        scene.input(
          {
            type: 'gaze',
            x: ax + (bx - ax) * weight,
            y: ay + (by - ay) * weight
          },
          at
        )
        if (
          seconds >= wheel[0][0] &&
          seconds <= wheel.at(-1)[0] - 0.05 &&
          tick % 2 === 0
        ) {
          while (segment + 2 < wheel.length && wheel[segment + 1][0] < observed)
            segment++
          const a = wheel[segment],
            b = wheel[segment + 1],
            u = Math.max(0, Math.min(1, (observed - a[0]) / (b[0] - a[0])))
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
