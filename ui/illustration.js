;(() => {
  const { cats } = PawSkins
  const ink = '#413b37'
  function path(c, d, fill, stroke = null, width = 1) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.stroke(p)
    }
  }
  function ellipse(c, x, y, rx, ry, fill, stroke = null, width = 1) {
    c.beginPath()
    c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, 2 * Math.PI)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function round(c, x, y, w, h, r, fill, stroke = null, sw = 1.4) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = sw
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function blend(a, b, t) {
    const one = (n) => parseInt(n, 16)
    const chan = (i) =>
      Math.round(one(a.slice(i, i + 2)) * (1 - t) + one(b.slice(i, i + 2)) * t)
    return 'rgb(' + [1, 3, 5].map(chan).join(',') + ')'
  }
  function gradient(c, x1, y1, x2, y2, stops) {
    const g = c.createLinearGradient(x1, y1, x2, y2)
    for (const [f, color] of stops) g.addColorStop(f, color)
    return g
  }
  function head(
    c,
    id,
    lookX = 0,
    lookY = 0,
    blink = 1,
    tilt = 0,
    yaw = 0,
    brace = 0,
    torso = null
  ) {
    const p = cats[id],
      s = Math.abs(yaw),
      dir = yaw < 0 ? -1 : 1,
      edge = blend(p.fur, '#302820', 0.28)
    const baseTransform = c.getTransform()
    c.save()
    c.rotate(tilt)
    c.scale(dir, 1)
    const localLook = lookX * dir,
      wide = p.tufts ? 1.065 : 1
    c.scale(wide, 1)
    const near = -42 + s * 18,
      far = 43 - s * 26
    function ear(x, nearSide) {
      const h = p.tufts ? 9 : 0,
        skew = s * (nearSide ? -6 : -2),
        w = 18 + s * (nearSide ? 9 : 4)
      c.save()
      c.translate(x, -34 + s * (nearSide ? 3 : -7))
      c.rotate(
        (nearSide ? -0.12 : 0.15) + s * (nearSide ? 0.02 : -0.28) + 0.14 * brace
      )
      const baseWidth = w - s * (nearSide ? 18 : 5)
      const d = `M${-baseWidth} ${6 + s * 14} Q${-baseWidth - 2 * s + 1} -18 ${skew - 4} ${-35 - h} Q${skew} ${-43 - h} ${skew + 4} ${-34 - h} Q${w} -12 ${w + 3} ${1 + s * 7} Q${w * 0.15} ${5 - s * 10} ${-baseWidth} ${6 + s * 14}Z`
      path(c, d, p.pattern === 'point' ? p.shadow : p.fur, edge, 1)
      if (p.pattern !== 'point' && p.pattern !== 'solid')
        path(c, `M${-w + 5} -1 L${skew} ${-30 - h} L${w - 1} -1Z`, p.ear)
      if (p.tufts) path(c, `M${skew - 4} -41 l3 -12 2 9 4 -8 -4 13Z`, p.shadow)
      c.restore()
    }
    ear(far, false)
    ear(near, true)
    const interp = (a, b) => a + (b - a) * s
    const pt = (ax, ay, bx, by) => interp(ax, bx) + ' ' + interp(ay, by)
    const face = `M${pt(-61, -29, -48, -27)} C${pt(-54, -49, -37, -53)} ${pt(-29, -54, -11, -59)} ${pt(0, -54, 11, -48)} Q${pt(47, -55, 35, -40)} ${pt(58, -29, 53, -23)} Q${pt(65, -8, 59, -9)} ${pt(66, 6, 61, 0)} Q${pt(69, 31, 58, 13)} ${pt(56, 45, 53, 24)} Q${pt(45, 58, 61, 32)} ${pt(14, 60, 44, 35)} Q${pt(-31, 64, 29, 53)} ${pt(-53, 49, 11, 50)} Q${pt(-75, 32, -59, 51)} ${pt(-61, -29, -48, -27)}Z`
    const faceColor =
      p.pattern === 'point' || p.pattern === 'solid'
        ? p.fur
        : gradient(c, -60, -38, 61, 48, [
            [0, p.light],
            [0.38, p.fur],
            [1, blend(p.fur, p.shadow, 0.09)]
          ])
    path(c, face, faceColor)
    c.save()
    if (torso) {
      const exposed = new Path2D()
      exposed.rect(-900, -900, 1800, 1800)
      const relative = c
        .getTransform()
        .inverse()
        .multiply(baseTransform)
        .multiply(torso.fromHead)
      exposed.addPath(torso.path, relative)
      c.clip(exposed, 'evenodd')
    }
    path(c, face, null, edge, 1.3)
    c.restore()
    c.save()
    c.clip(new Path2D(face))
    const center = s * 50
    if (p.pattern === 'point') {
      const mask = c.createRadialGradient(center, -1, 9, center, -1, 60)
      mask.addColorStop(0, p.shadow)
      mask.addColorStop(0.53, blend(p.shadow, p.fur, 0.1))
      mask.addColorStop(0.8, blend(p.shadow, p.fur, 0.62))
      mask.addColorStop(1, p.fur)
      c.save()
      c.translate(0, -1)
      c.scale(1, 0.85)
      ellipse(c, center, 0, 65, 54, mask)
      c.restore()
    } else if (p.pattern === 'tabby') {
      for (const [offset, len, bend] of [
        [-20, 27, 5],
        [-6, 36, 3],
        [9, 32, -2],
        [23, 22, -4]
      ]) {
        const x = center * 0.7 + offset * (1 - 0.35 * s)
        path(
          c,
          `M${x - 4} -58 Q${x - 6} -43 ${x + bend} ${-54 + len} Q${x + bend + 5} ${-51 + len} ${x + 6} -56Z`,
          p.shadow
        )
      }
      for (const k of [-1, 1]) {
        c.save()
        c.scale(k, 1)
        path(
          c,
          'M70 -6 Q57 6 40 14 Q58 13 70 5Z M70 10 Q57 20 43 22 Q55 25 68 19Z',
          p.shadow
        )
        c.restore()
      }
    }
    if (p.pattern === 'tabby' || p.pattern === 'tuxedo') {
      const cx = center * 0.9
      path(
        c,
        `M-81 52 Q-53 43 ${cx - 21} 42 Q${cx - 4} 40 ${cx + 4} 35 Q${cx + 25} 44 82 40 L84 77 L-85 76Z`,
        p.bib
      )
    }
    c.restore()
    const eyeY = -2 - s * 3 + brace * 13,
      eyeX = [
        -24.3 * (1 - s) + (34 - brace * 11) * s,
        24.3 * (1 - s) + (54 - brace * 5) * s
      ]
    for (const [i, x] of eyeX.entries()) {
      const farEye = i === 1,
        f = farEye ? Math.max(0.24, 1 - s * 0.76) : 1 - 0.25 * s + 0.17 * brace
      if (f < 0.015) continue
      const big = p.pattern === 'point' || p.pattern === 'solid' ? 1.13 : 1
      const ry = 17 * big * (farEye ? 1 - s * 0.1 : 1),
        rx = 20 * big * f
      c.save()
      c.translate(x, eyeY - (farEye ? s * 3 : 0))
      c.rotate((farEye ? 1 : -1) * (0.095 - 0.05 * s))
      if (blink < 0.15) path(c, `M${-rx} 1 Q0 5 ${rx} 0`, null, p.eye, 1.7)
      else {
        c.scale(1, blink)
        if (brace > 0.005) {
          const top = -ry + brace * ry * 0.52
          c.beginPath()
          c.moveTo(-rx - 2, -ry - 3)
          c.lineTo(rx + 2, top + brace * ry * 1.24)
          c.lineTo(rx + 2, ry + 2)
          c.lineTo(-rx - 2, ry + 2)
          c.closePath()
          c.clip()
        }
        ellipse(c, 0, 0, rx, ry, p.eye)
        c.save()
        c.beginPath()
        c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
        c.clip()
        ellipse(
          c,
          (localLook * 4.9 + 2 * s) * f,
          lookY * 2,
          Math.max(1.5, 6.1 * f),
          12.7,
          '#1d1c1e'
        )
        c.restore()
      }
      c.restore()
    }
    const noseX = 1 + (51 - 3 * brace) * s,
      noseY = 20 + s * 2
    if (brace > 0 && s > 0.3) {
      c.save()
      c.globalAlpha *= brace * s
      path(
        c,
        `M${noseX - 23} ${noseY + 4} Q${noseX - 24} ${noseY + 16} ${noseX - 14} ${noseY + 17} Q${noseX - 5} ${noseY + 19} ${noseX - 3} ${noseY + 11} Q${noseX + 4} ${noseY + 15} ${noseX + 5} ${noseY + 8} Q${noseX + 5} ${noseY} ${noseX} ${noseY - 1} Q${noseX - 15} ${noseY - 4} ${noseX - 23} ${noseY + 4}Z`,
        p.pattern === 'solid' ? '#ded3c0' : p.fur,
        edge,
        1.5
      )
      path(
        c,
        `M${noseX - 21} ${noseY + 8} l7 2 M${noseX - 20} ${noseY + 12} l6 -1`,
        null,
        edge,
        1.05
      )
      c.restore()
    }
    path(
      c,
      `M${noseX - 4.8} ${noseY} Q${noseX} ${noseY - 2} ${noseX + 4.5} ${noseY} Q${noseX + 3} ${noseY + 4} ${noseX} ${noseY + 4.8}Z`,
      p.nose
    )
    const whisker =
      p.pattern === 'solid'
        ? '#938c7c'
        : p.pattern === 'point'
          ? '#645144'
          : '#f5ead4'
    for (const k of [-1, 1]) {
      const opacity = k === 1 ? (1 - s) * (1 - s) : 1
      c.save()
      c.globalAlpha = opacity
      const start = noseX + k * (34 - 11 * s),
        end = noseX + k * (58 - 8 * s)
      for (let j = 0; j < 3; j++)
        path(
          c,
          `M${start} ${29 + j * 4 - 9 * s} Q${(start + end) / 2} ${26 + 6 * j - 9 * s} ${end} ${28 + 10 * j - 8 * s}`,
          null,
          whisker,
          2.0
        )
      c.restore()
    }
    if (p.tufts) {
      for (const k of [-1, 1]) {
        c.save()
        c.scale(k, 1)
        path(c, 'M57 15 l11 7 -6 0 8 8 -12 -2 -5 7Z', p.fur)
        c.restore()
      }
    }
    c.restore()
  }
  globalThis.PawArt = { cats, ink, path, ellipse, round, head, blend, gradient }
})()
