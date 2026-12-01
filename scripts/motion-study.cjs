// Runs in Chromium. Decode every GIF frame with its actual display time.
async function compareMotion({ encoded, times, name, includeSprites }) {
  const source = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0))
  const decoder = new ImageDecoder({ data: source, type: 'image/gif' })
  const pet = document.querySelector('canvas')
  const scene = new PawScene(pet, {
    cat: name === 'handover' ? 'cinder' : 'miso',
    exchange: true,
    sync: true,
    labels: true,
    lang: 'zh'
  })
  scene.setVisible(false)
  scene.started = 1000
  if (name === 'handover') scene.change('miso', 1000)
  const advance = PawCreateReplay(scene, name)
  const make = (width, height) => {
    const c = document.createElement('canvas')
    c.width = width
    c.height = height
    return c.getContext('2d', { willReadFrequently: true })
  }
  const rgb = (c) => c.getImageData(0, 0, c.canvas.width, c.canvas.height)
  const replica = make(pet.clientWidth, pet.clientHeight)
  const sprites = []
  let sheet
  let art,
    aligned,
    baseline,
    between = 0,
    either = 0
  const distances = [[], []],
    frames = []
  function maskAndEyes(data, bg, top, margin, width) {
    const mask = new Uint8Array(top * width),
      eyes = [
        [0, 0, 0],
        [0, 0, 0]
      ]
    for (let y = 0; y < top; y++)
      for (let x = margin; x < width - margin; x++) {
        const j = y * width + x,
          i = j * 4,
          r = data[i],
          g = data[i + 1],
          b = data[i + 2]
        if (
          Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]) <=
          21
        )
          continue
        mask[j] = 1
        const eye =
          b - r > 60 && g - r > 45
            ? eyes[0]
            : r - b > 70 && g - b > 70
              ? eyes[1]
              : null
        if (eye) {
          eye[0] += x
          eye[1] += y
          eye[2]++
        }
      }
    return {
      mask,
      blueArea: eyes[0][2],
      eyes: eyes.map(([x, y, n]) => (n > 12 ? [x / n, y / n] : null))
    }
  }
  try {
    await decoder.tracks.ready
    if (decoder.tracks.selectedTrack.frameCount !== times.length)
      throw Error('GIF frame count changed')
    for (const [i, t] of times.entries()) {
      const { image } = await decoder.decode({ frameIndex: i })
      if (!art) {
        art = make(image.displayWidth, image.displayHeight)
        aligned = make(image.displayWidth, image.displayHeight)
      }
      art.drawImage(image, 0, 0)
      image.close()
      advance(t)
      replica.fillStyle = '#e6e6df'
      replica.fillRect(0, 0, replica.canvas.width, replica.canvas.height)
      replica.drawImage(pet, 0, 0)
      if (!baseline) {
        const original = PawKeyboardBounds(rgb(art)),
          own = PawKeyboardBounds(rgb(replica))
        const scale = original.width / own.width
        baseline = {
          original,
          scale,
          x: original.center - own.center * scale,
          y: original.bottom - own.bottom * scale
        }
      }
      const { original, scale, x, y } = baseline,
        w = art.canvas.width
      aligned.fillStyle = '#e6e6df'
      aligned.fillRect(0, 0, w, art.canvas.height)
      aligned.drawImage(
        replica.canvas,
        x,
        y,
        replica.canvas.width * scale,
        replica.canvas.height * scale
      )
      if (includeSprites) {
        const slot = i % 8
        if (!slot)
          sheet = make(w * 2, art.canvas.height * Math.min(8, times.length - i))
        const top = slot * art.canvas.height
        sheet.drawImage(art.canvas, 0, top)
        sheet.drawImage(aligned.canvas, w, top)
        if (slot === 7 || i === times.length - 1)
          sprites.push(sheet.canvas.toDataURL('image/png'))
      }
      // The published clip has side margins. Keep the same aperture for both cats.
      const top = original.top - Math.round(original.width * 0.015),
        margin = Math.round(w * 0.023)
      const pixels = rgb(art).data
      const ref = maskAndEyes(pixels, pixels.slice(0, 3), top, margin, w)
      const replicaPixels = rgb(aligned).data
      const own = maskAndEyes(replicaPixels, [230, 230, 223], top, margin, w)
      let intersection = 0,
        union = 0
      for (let n = 0; n < own.mask.length; n++) {
        intersection += own.mask[n] & ref.mask[n]
        union += own.mask[n] | ref.mask[n]
      }
      between += intersection
      either += union
      const errors = ref.eyes.map((v, j) => {
        const q = own.eyes[j]
        if (!v || !q) return null
        const error = Math.hypot(v[0] - q[0], v[1] - q[1])
        distances[j].push(error)
        return +error.toFixed(2)
      })
      let detail = {}
      if (name === 'handover') {
        detail.handover = PawHandoverDetail(
          t,
          original,
          w,
          top,
          margin,
          pixels,
          replicaPixels,
          [ref.mask, own.mask]
        )
      } else {
        // Center lines were read from the idle reference keyboard. The image
        // search spans either side of each cap and follows the colored toe tip.
        const columns = {
          KeyC: 0.665,
          KeyL: 0.333,
          KeyA: 0.816,
          KeyK: 0.394,
          Space: 0.573
        }
        // Top of each visible key face, measured from the bottom case edge.
        const surface = (code) =>
          code === 'Space' ? 58 / 303 : code === 'KeyC' ? 51 / 303 : 42 / 303
        const index =
          name === 'typing'
            ? PawTypingEvents.findLastIndex(([start]) => start <= t)
            : -1
        const event = PawTypingEvents[index]
        const code = event && t < event[0] + 0.196 ? event[1] : null
        const pair = [pixels, replicaPixels].map((p) =>
          PawLandmarks(p, w, original, columns[code], surface(code))
        )
        detail.tail = pair.map((p) => p.tail)
        if (code)
          detail.strike = { index, code, contacts: pair.map((p) => p.contact) }
      }
      frames.push({
        ...detail,
        time: t,
        silhouetteIoU: +(intersection / union).toFixed(4),
        irisErrorPx: errors,
        blueArea: [ref.blueArea, own.blueArea]
      })
    }
    return {
      summary: {
        ...(name === 'handover'
          ? { phases: PawHandoverSummary(frames) }
          : PawLandmarkSummary(frames)),
        frames: frames.length,
        keyboardWidth: baseline.original.width,
        weightedSilhouetteIoU: +(between / either).toFixed(4),
        meanVisibleIrisErrorPx: distances.map((v) =>
          v.length
            ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)
            : null
        ),
        pairedIrisFrames: distances.map((v) => v.length)
      },
      frames,
      ...(includeSprites ? { sprites } : {})
    }
  } finally {
    decoder.close()
    scene.observer.disconnect()
  }
}
module.exports = { compareMotion }
