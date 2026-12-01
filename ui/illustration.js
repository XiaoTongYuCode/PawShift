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
      profile = Math.min(1, Math.max(0, (s - 0.4) / 0.6)),
      sideEar = profile * profile * (3 - 2 * profile),
      edge =
        p.pattern === 'solid'
          ? blend(p.fur, '#746e68', 0.04 + sideEar * 0.31)
          : blend(p.fur, '#302820', 0.28 + sideEar * 0.42)
    const baseTransform = c.getTransform()
    c.save()
    c.rotate(tilt)
    c.scale(dir, 1)
    const localLook = lookX * dir,
      wide = p.tufts ? 1.065 : 1
    c.scale(wide, 1)
    const near = -42 + s * 18,
      far = 43 - s * 26
    // Each ear has one contour. Project its landmarks from the front onto the
    // profile, then expose the near ear over the cheek as the skull turns.
    function ear(x, nearSide) {
      const tuft = p.tufts ? 9 : 0
      const skew = s * (nearSide ? -6 : -2)
      const w = 18 + s * (nearSide ? 9 : 4)
      const base = w - s * (nearSide ? 18 : 5)
      const angle =
        (nearSide ? -0.12 : 0.15) + s * (nearSide ? 0.02 : -0.28) + 0.14 * brace
      const sin = Math.sin(angle),
        cos = Math.cos(angle)
      const y = -34 + s * (nearSide ? 3 : -7)
      const back = [-base, 6 + s * 14],
        outer = [w + 3, 1 + s * 7],
        curve = [w * 0.15, 5 - s * 10]
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const left = mid(outer, curve),
        right = mid(curve, back)
      const front = [
        back,
        [-base - 2 * s + 1, -18],
        [skew - 4, -35 - tuft],
        [skew, -43 - tuft],
        [skew + 4, -34 - tuft],
        [w, -12],
        outer,
        left,
        mid(left, right),
        right,
        back
      ]
      const profile = nearSide
        ? [
            [-23, -22],
            [-28, -51],
            [-25, -69 - tuft],
            [-25, -80 - tuft],
            [-19, -77 - tuft],
            [1, -70],
            [20, -51],
            [-9, -62],
            [-22, -43],
            [-24, -34],
            [-23, -22]
          ]
        : [
            [8, -56],
            [16, -84 - tuft],
            [20, -85 - tuft],
            [23, -89 - tuft],
            [27, -84 - tuft],
            [36, -79],
            [51, -53],
            [34, -57],
            [22, -57],
            [15, -57],
            [8, -56]
          ]
      function point([u, v], [px, py]) {
        const fx = x + u * cos - v * sin,
          fy = y + u * sin + v * cos
        return (
          fx +
          (px - brace * 8 - fx) * sideEar +
          ' ' +
          (fy + (py + brace * (nearSide ? 5 : 3) - fy) * sideEar)
        )
      }
      const pts = front.map((v, i) => point(v, profile[i]))
      path(
        c,
        `M${pts[0]} Q${pts[1]} ${pts[2]} Q${pts[3]} ${pts[4]} Q${pts[5]} ${pts[6]} Q${pts[7]} ${pts[8]} Q${pts[9]} ${pts[10]}Z`,
        p.pattern === 'point' ? p.shadow : p.fur,
        edge,
        1 + sideEar * 0.4
      )
      if (p.pattern !== 'point' && p.pattern !== 'solid') {
        const inner = nearSide
          ? [
              [-21, -48],
              [-21, -71],
              [8, -55]
            ]
          : [
              [16, -59],
              [24, -79],
              [40, -60]
            ]
        path(
          c,
          `M${point([-w + 5, -1], inner[0])} L${point([skew, -30 - tuft], inner[1])} L${point([w - 1, -1], inner[2])}Z`,
          p.ear
        )
      }
      if (p.tufts) {
        const tip = point([skew - 4, -41], nearSide ? [-23, -79] : [21, -87])
        path(c, `M${tip} l3 -12 2 9 4 -8 -4 13Z`, p.shadow)
      }
    }
    ear(far, false)
    ear(near, true)
    const interp = (a, b) => a + (b - a) * s
    const pt = (ax, ay, bx, by) => interp(ax, bx) + ' ' + interp(ay, by)
    const face = `M${pt(-61, -29, -23, -24)} C${pt(-54, -42, -26, -48)} ${pt(-29, -48, -6, -66)} ${pt(0, -44, 13, -61)} Q${pt(47, -47, 48 - brace * 7, -57 + brace * 2)} ${pt(58, -29, 59 - brace * 9, -36 + brace * 4)} Q${pt(65, -8, 66 - brace * 7, -25)} ${pt(66, 6, 65 - 8 * brace, -8)} Q${pt(69, 31, 65 - 11 * brace, 16)} ${pt(56, 45, 44 + brace * 3, 29)} Q${pt(45, 58, 44, 44 - brace * 10)} ${pt(14, 60, 26 - brace * 4, 52 - brace * 12)} Q${pt(-31, 64, 11, 58 - brace * 14)} ${pt(-53, 49, -7, 46 - brace * 5)} Q${pt(-75, 32, -26, 34)} ${pt(-61, -29, -23, -24)}Z`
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
    // The visible ear covers the upper cheek. Keep the skull outline
    // underneath the ear instead of drawing a second line across its root.
    if (sideEar > 0) {
      const exposed = new Path2D()
      exposed.rect(-900, -900, 1800, 1800)
      const offset = -brace * 8
      exposed.moveTo(-25 + offset, -71 + brace * 5)
      exposed.quadraticCurveTo(-28 + offset, -53, -23 + offset, -22 + brace * 5)
      exposed.quadraticCurveTo(-19 + offset, -55, 20 + offset, -51 + brace * 5)
      exposed.lineTo(6 + offset, -68 + brace * 5)
      exposed.closePath()
      c.clip(exposed, 'evenodd')
    }
    path(c, face, null, edge, 1.3)
    c.restore()
    c.save()
    c.clip(new Path2D(face))
    const center = s * (50 + 8 * sideEar)
    if (p.pattern === 'point') {
      c.save()
      if (sideEar) {
        const lower = 61 - sideEar * (34 - brace * 2)
        const boundary = new Path2D(
          `M-90 -110 H100 V${lower - 18} Q65 ${lower + 4} 40 ${lower + 4} Q-1 ${lower + 5} -25 ${lower - 10} L-90 ${lower - 10}Z`
        )
        c.clip(boundary)
      }
      const mask = c.createRadialGradient(center, -1, 9, center, -1, 60)
      mask.addColorStop(0, p.shadow)
      mask.addColorStop(0.42, blend(p.shadow, p.fur, 0.1))
      mask.addColorStop(0.77, blend(p.shadow, p.fur, 0.62))
      mask.addColorStop(1, p.fur)
      c.save()
      c.translate(0, 4 + sideEar * (2 - brace))
      c.scale(1, 0.79 - sideEar * 0.11)
      ellipse(c, center, 0, 65, 54, mask)
      c.restore()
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
    if (sideEar) {
      c.save()
      c.globalAlpha *= sideEar
      ear(near, true)
      c.restore()
    }
    const eyeY = -2 - s * 3 + brace * 10,
      eyeX = [
        -27.4 * (1 - s) + (34 - brace * 8.5) * s,
        27.4 * (1 - s) + (54 - brace * 1.8) * s
      ]
    for (const [i, x] of eyeX.entries()) {
      const farEye = i === 1,
        f = farEye
          ? Math.max(0.24, 1 - s * 0.76)
          : 1 - 0.25 * s + 0.13 * sideEar + 0.12 * brace
      if (f < 0.015) continue
      const ry = 17 * (farEye ? 1 - s * 0.1 : 1),
        rx = 19.8 * f
      c.save()
      c.translate(x, eyeY - (farEye ? s * 3 : 0))
      c.rotate((farEye ? -1 : 1) * (0.095 - 0.05 * s))
      if (blink < 0.065) path(c, `M${-rx} 1 Q0 5 ${rx} 0`, null, p.eye, 1.7)
      else {
        c.scale(1, blink)
        if (brace > 0.005) {
          const top = -ry + brace * ry * 0.52
          c.beginPath()
          c.moveTo(-rx - 2, -ry - 3)
          c.lineTo(rx + 2, top + brace * ry * 0.91)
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
          (localLook * 11.5 + 2 * s) * f,
          lookY * 7.2 + brace * 1.7,
          Math.max(1.5, 6.3 * f),
          12.1 - brace * 1.2,
          '#1d1c1e'
        )
        c.restore()
      }
      c.restore()
    }
    const noseX = 1 + (51 - 6 * brace) * s,
      noseY = 15 + s * (5 + brace * 2)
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
      c.globalAlpha *= opacity
      const start = noseX + k * (34 - 11 * s),
        end = noseX + k * (58 - 2 * s),
        rootY = 28 + s * (-14 + brace * 18)
      for (let j = 0; j < 3; j++) {
        const root = rootY + j * (5 - s * 2.6)
        const tip = rootY + j * (10 - s * 1.4) - s * 7
        path(
          c,
          `M${start} ${root} Q${(start + end) / 2} ${(root + tip) / 2} ${end} ${tip}`,
          null,
          whisker,
          2 - s * 0.25
        )
      }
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
