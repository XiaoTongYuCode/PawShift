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
    torso = null,
    crownDrop = 0,
    view = null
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
    if (view) c.transform(1, view.roll, view.skew, 1 + view.depth, 0, 0)
    c.rotate(tilt)
    c.scale(dir, 1)
    const localLook = lookX * dir,
      wide = p.tufts ? 1.065 : 1
    c.scale(wide, 1)
    const near = -42.5 + s * 18.5,
      far = 42.5 - s * 25.5
    // Each ear has one contour. Project its landmarks from the front onto the
    // profile, then expose the near ear over the cheek as the skull turns.
    function ear(x, nearSide) {
      const tuft = p.tufts ? 9 : 0
      const skew = s * (nearSide ? -6 : -2)
      const w = 18 + s * (nearSide ? 9 : 4)
      const angle =
        (nearSide ? -0.135 : 0.135) +
        s * (nearSide ? 0.02 : -0.28) +
        0.14 * brace
      const sin = Math.sin(angle),
        cos = Math.cos(angle)
      const y = -34 + s * (nearSide ? 3 : -7)
      // The outside edge enters the cheek below the temple. The inner
      // base stays inside the skull and is covered by its round crown.
      const k = nearSide ? -1 : 1
      const front = [
        [62, -10],
        [57, -38],
        [53, -73 - tuft],
        [51, -86 - tuft],
        [43, -78 - tuft],
        [33, -66],
        [15, -43],
        [20, -32],
        [31, -22],
        [49, -13],
        [62, -10]
      ].map(([xx, yy]) => [
        k * (xx + (view?.ears || 0) * Math.max(0, -yy / 80)) - 2 * k,
        yy + crownDrop * Math.min(1.35, -yy / 49)
      ])
      const profile = nearSide
        ? [
            [-23, -22],
            [-28, -51],
            [-25, -69 - tuft],
            [-25, -77 - tuft],
            [-19, -75 - tuft],
            [1, -70],
            [20, -51],
            [6, -39],
            [-9, -31],
            [-19, -24],
            [-23, -22]
          ]
        : [
            [8, -56],
            [16, -84 - tuft],
            [20, -82 - tuft],
            [23, -86 - tuft],
            [27, -81 - tuft],
            [36, -79],
            [48, -46],
            [34, -50],
            [22, -53],
            [15, -57],
            [8, -56]
          ]
      function point([u, v], [px, py], crown = false) {
        const fx = crown
            ? u + x - (nearSide ? -42.5 : 42.5)
            : x + u * cos - v * sin,
          fy = crown ? v : y + u * sin + v * cos
        return (
          fx +
          (px - brace * 8 - fx) * sideEar +
          ' ' +
          (fy + (py + brace * (nearSide ? 5 : 3) - fy) * sideEar)
        )
      }
      const pts = front.map((v, i) => point(v, profile[i], true))
      const outside = `M${pts[0]} Q${pts[1]} ${pts[2]} Q${pts[3]} ${pts[4]} Q${pts[5]} ${pts[6]}`
      const earShape = `${outside} Q${pts[7]} ${pts[8]} Q${pts[9]} ${pts[10]}Z`
      path(c, earShape, p.pattern === 'point' ? p.shadow : p.fur)
      path(c, outside, null, edge, 1 + sideEar * 0.4)
      if (!nearSide && sideEar) {
        c.save()
        c.globalAlpha *= sideEar
        path(
          c,
          `M${pts[6]} Q${pts[7]} ${pts[8]} Q${pts[9]} ${pts[10]}`,
          null,
          edge,
          1 + sideEar * 0.4
        )
        c.restore()
      }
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
          `M${point([k * (w - 4), -1], inner[0])} L${point([skew, -30 - tuft], inner[1])} L${point([-k * (w - 4), -1], inner[2])}Z`,
          p.ear
        )
      }
      if (p.tufts) {
        const tip = point(
          [skew + k * 4, -41],
          nearSide ? [-23, -79] : [21, -87]
        )
        path(
          c,
          `M${tip} l${3 * k} -12 ${2 * k} 9 ${4 * k} -8 ${-4 * k} 13Z`,
          p.shadow
        )
      }
      return new Path2D(earShape)
    }
    const farEarShape = ear(far, false)
    ear(near, true)
    const interp = (a, b) => a + (b - a) * s
    // The lower cheek follows the leaning neck. The crown stays over
    // the eye sockets while the jaw overlaps the shoulder below it.
    const jaw = view?.jaw || 0
    const cheek = (y) => jaw * Math.max(0, Math.min(1, y / 41))
    const pt = (ax, ay, bx, by) => {
      const lower = cheek(ay)
      return (
        interp(ax, bx) +
        lower * (ax * 0.044 - dir * 7.4) +
        ' ' +
        (interp(ay, by) + 2.7 * lower)
      )
    }
    // Pair the frontal cheek and crown landmarks across the centerline.
    // Both sides approach the same outline as yaw crosses zero.
    const face = `M${pt(0, -53 + crownDrop, 13, -61)}
      C${pt(30, -53 + crownDrop, 36 - 4 * brace, -59 + brace)} ${pt(58, -34.5 + crownDrop * 0.64, 53 - 8 * brace, -50 + 3 * brace)} ${pt(63, -11.5, 59 - 9 * brace, -36 + 4 * brace)}
      Q${pt(66.5, 0, 66 - 7 * brace, -25)} ${pt(66.5, 13.5, 65 - 8 * brace, -8)}
      Q${pt(67.5, 35, 65 - 11 * brace, 16)} ${pt(54.5, 47, 44 + 3 * brace, 29)}
      Q${pt(39, 61, 41, 47 - 16 * brace)} ${pt(0, 61.5, 23 - 4 * brace, 51 - 12 * brace)}
      Q${pt(-39, 61, 11, 58 - 14 * brace)} ${pt(-54.5, 47, -7, 46 - 5 * brace)}
      Q${pt(-67.5, 35, -16.5, 40 - 2.5 * brace)} ${pt(-66.5, 13.5, -20.5, 22.5 - 1.25 * brace)}
      Q${pt(-66.5, 0, -24.5, 5)} ${pt(-63, -11.5, -23, -24)}
      C${pt(-58, -34.5 + crownDrop * 0.64, -26, -48)} ${pt(-30, -53 + crownDrop, -6, -66)} ${pt(0, -53 + crownDrop, 13, -61)}Z`
    const faceColor =
      p.pattern !== 'tuxedo'
        ? p.fur
        : gradient(c, -60 * dir, -38, 61 * dir, 48, [
            [0, p.light],
            [0.38, p.fur],
            [1, blend(p.fur, p.shadow, 0.09)]
          ])
    path(c, face, faceColor)
    c.save()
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
    if (sideEar > 0.01 && p.pattern !== 'point') {
      const outside = new Path2D()
      outside.rect(-900, -900, 1800, 1800)
      outside.addPath(farEarShape)
      c.clip(outside, 'evenodd')
    }
    if (torso) {
      const silhouette = new Path2D()
      const relative = c
        .getTransform()
        .inverse()
        .multiply(baseTransform)
        .multiply(torso.fromHead)
      silhouette.addPath(torso.path, relative)
      const outside = new Path2D()
      outside.rect(-900, -900, 1800, 1800)
      outside.addPath(silhouette)
      c.save()
      c.clip(outside, 'evenodd')
      path(c, face, null, edge, 1.3)
      c.restore()
      // The rear cheek joins the neck, while the leading side of the
      // muzzle remains visible in front of the shoulder during the turn.
      if (sideEar > 0) {
        c.clip(silhouette)
        c.beginPath()
        c.rect(42 - brace * 4, -76, 58, 118)
        c.rect(18 - 8 * brace, 28, 62, 35)
        c.clip()
        c.globalAlpha *= sideEar
        path(c, face, null, edge, 1.3)
      }
    } else path(c, face, null, edge, 1.3)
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
      c.save()
      c.translate(center, 6 + sideEar * (3 - brace))
      c.scale(1, 0.78 - sideEar * 0.09)
      const mask = c.createRadialGradient(0, 0, 0, 0, 0, 62)
      for (const [at, light] of [
        [0, 0],
        [0.38, 0.012],
        [0.48, 0.04],
        [0.62, 0.24],
        [0.75, 0.48],
        [0.86, 0.78],
        [0.96, 0.98],
        [1, 1]
      ]) {
        mask.addColorStop(at, blend(p.shadow, p.fur, light))
      }
      c.fillStyle = mask
      c.fillRect(-70, -70, 140, 140)
      c.restore()
      c.restore()
    } else if (p.pattern === 'tabby') {
      for (const [i, [x, depth]] of [
        [-20, 21.5],
        [-7, 31.5],
        [7, 31.5],
        [20, 21.5]
      ].entries()) {
        const sx = 22 + i * 7.2
        const tip = sx + 10 - i * 0.9
        path(
          c,
          `M${pt(x - 4, -57, sx - 2.3, -48)} Q${pt(x - 5, -40, sx + 1, -39)} ${pt(x - Math.sign(x) * 0.8, -53 + depth, tip, -23 + 5 * Math.abs(i - 1.5))}
          Q${pt(x + 5, -40, tip + 1, -32)} ${pt(x + 4, -57, sx + 1.6, -48)}Z`,
          p.shadow
        )
      }
      for (const k of [-1, 1]) {
        const cheek = (x, y, u, v) => pt(k * x, y, k === -1 ? u : 118 - u, v)
        for (const [i, y] of [-12, 2].entries()) {
          const dy = i * 12
          path(
            c,
            `M${cheek(77, y - 3, -7, -6 + dy)} Q${cheek(56, y + 11, 8, 4 + dy)} ${cheek(38, y + 13, 23, 8 + dy)}
            Q${cheek(44, y + 21, 13, 12 + dy)} ${cheek(63, y + 12, -7, 3 + dy)} L${cheek(75, y + 6, -7, -1 + dy)}Z`,
            p.shadow
          )
        }
      }
    }
    if (p.pattern === 'tabby' || p.pattern === 'tuxedo') {
      const cx = center * 0.9
      path(
        c,
        p.pattern === 'tabby'
          ? `M${pt(-75, 40, 2 - 8 * brace, 35 - brace)} Q${pt(-48.5, 32.25, 17, 32 - 4 * brace)} ${pt(-30.75, 29, 33, 29 - 2 * brace)} Q${pt(-13, 25.75, 42, 28 - brace)} ${pt(0, 25, 52, 23 - brace)} Q${pt(26, 26.5, 64, 22)} ${pt(75, 40, 76, 18)}
            L${pt(86, 85, 69, 65)} L${pt(-83, 85, 23, 53 - 15 * brace)}
            Q${pt(-83, 59, 20, 47 - 11 * brace)} ${pt(-78, 49, 13, 44 - 9 * brace)}
            L${pt(-75, 46, 13, 39 - 5 * brace)} L${pt(-72, 43, 2 - 8 * brace, 39)}Z`
          : `M-82 47 Q-53 43 ${cx - 21} 41 Q${cx - 7} 39 ${cx} 35 Q${cx + 7} 39 ${cx + 21} 41 Q53 43 82 47 L85 77 L-85 77Z`,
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
        27.4 * (1 - s) + (58 - brace * 9) * s
      ]
    if (view) {
      // The eye sockets sit on the front of a round skull. Their projected
      // separation follows the yaw of the face relative to the mouse.
      const middle = (eyeX[0] + eyeX[1]) / 2
      const half = (eyeX[1] - eyeX[0]) / 2
      const spacing =
        half + (27.4 * Math.cos(view.faceAngle) - half) * view.attention
      eyeX[0] = middle - spacing
      eyeX[1] = middle + spacing
    }
    for (const [i, x] of eyeX.entries()) {
      const farEye = i === 1
      let f = farEye
        ? Math.max(0.29, 1 - s * 0.71)
        : 1 - 0.25 * s + 0.13 * sideEar + 0.12 * brace
      if (view) {
        const normal = farEye ? 0.23 : -0.23
        const projected =
          Math.cos(dir * view.faceAngle + normal) / Math.cos(normal)
        f += (projected - f) * view.attention
      }
      if (f < 0.015) continue
      const ry = 17 * (farEye ? 1 - s * 0.1 : 1) * (1 - brace * 0.06),
        rx = 19.8 * f
      c.save()
      c.translate(x, eyeY - (farEye ? s * (0.65 + 2.35 * brace) : 0))
      // Pitch changes the socket position while an open iris stays round.
      if (view) c.scale(1, 1 / (1 + view.depth))
      c.rotate((farEye ? -1 : 1) * (0.095 - 0.05 * s))
      if (blink < 0.065) path(c, `M${-rx} 1 Q0 5 ${rx} 0`, null, p.eye, 1.7)
      else {
        c.scale(1, blink)
        const lidLeft = -ry - 2 + brace * ry * (farEye ? 1.77 : 0.08),
          lidRight = farEye
            ? -ry - 2 + brace * ry * 0.22
            : lidLeft + brace * rx * 1.22
        if (brace > 0.005) {
          c.beginPath()
          c.moveTo(-rx - 2, lidLeft)
          c.lineTo(rx + 2, lidRight)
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
          '#151518'
        )
        if (brace > 0.005)
          path(
            c,
            `M${-rx - 2} ${lidLeft} L${rx + 2} ${lidRight}`,
            null,
            '#242123',
            2.1 * brace
          )
        c.restore()
      }
      c.restore()
    }
    const tabbySide = p.pattern === 'tabby' ? s : 0
    const noseX = (52 - 6 * brace) * s - 4 * tabbySide - dir * 7.4 * cheek(15),
      noseY = 15 + s * (5 + brace * 2) - (9 - 6 * brace) * tabbySide
    if (brace > 0 && s > 0.3) {
      c.save()
      c.globalAlpha *= brace * s
      path(
        c,
        `M${noseX - 23} ${noseY + 4} Q${noseX - 24} ${noseY + 16} ${noseX - 14} ${noseY + 17} Q${noseX - 5} ${noseY + 19} ${noseX - 3} ${noseY + 11} Q${noseX + 4} ${noseY + 15} ${noseX + 5} ${noseY + 8} Q${noseX + 5} ${noseY} ${noseX} ${noseY - 1} Q${noseX - 15} ${noseY - 4} ${noseX - 23} ${noseY + 4}Z`,
        p.pattern === 'tabby'
          ? blend(p.bib, '#7c746f', 0.25)
          : p.pattern === 'solid'
            ? '#ded3c0'
            : p.fur,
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
      const start = noseX + k * (34 - 11 * s - brace * (24 - 15 * s)),
        end = noseX + k * (58 - 2 * s),
        rootY = 28 + s * (-14 + brace * 9.5) + 2 * tabbySide
      for (let j = 0; j < 3; j++) {
        const root = rootY + j * (5 - s * 2.6 + tabbySide * 3)
        const tip = rootY + j * (10 - s * 1.4) - s * 7 + tabbySide * 2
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
