/* One articulated silhouette for all skins. Coordinates are in illustration
   space. Yaw projects lateral and longitudinal offsets onto the drawing plane. */
;(() => {
  const { cats, ink, path, ellipse, head, blend, gradient } = PawArt
  const mix = (a, b, t) => a + (b - a) * t
  const ease = (n) => ((n = Math.max(0, Math.min(1, n))), n * n * (3 - 2 * n))
  const phase = (t, a, b) => ease((t - a) / (b - a))
  function step(progress, offset, sweep, length, falloff) {
    const distance =
      length * Math.pow(Math.max(0, Math.sin(Math.PI * progress)), falloff)
    const angle = offset + sweep * progress
    return [distance * Math.sin(angle), 0.8 * distance * Math.cos(angle)]
  }
  function handover(time, center) {
    const enter = phase(time, 0.29, 1.95)
    const faceOff = phase(time, 1.91, 2.8)
    const rise = phase(time, 1.92, 2.76)
    const arch = phase(time, 2.15, 2.81)
    const turn = phase(time, 5.85, 6.37)
    const headTurn = phase(time, 5.884, 6.091)
    const lookOver = phase(time, 1.26, 1.96) * 0.47
    const exit = phase(time, 6.43, 8.42)
    // After the first step the departing cat crosses the stage at walking speed.
    const walking = Math.max(0, time - 6.42)
    const travel =
      234 * (walking < 0.2 ? (walking * walking) / 0.4 : walking - 0.1)
    const arrive = phase(time, 8.55, 9.64)
    const deskTravel = phase(time, 8.52, 9.605)
    const sit = phase(time, 9.58, 10.07)
    const left = center - 164,
      right = center + 156
    const settling = phase(time, 8.55, 9.52) * (1 - phase(time, 10.07, 10.32))
    const incomingX =
      mix(
        mix(mix(-329, left - 82, enter), left, faceOff),
        center - 8,
        deskTravel
      ) +
      sit * 8
    const approach = step(enter, 1.77, 6 * Math.PI, 22.4, 1.06)
    const squareUp = step(faceOff, 1.27, 1.48 * Math.PI, 11.6, 1.26)
    const lastSteps = step(arrive, -0.11, 2.64 * Math.PI, 22.5, 1.2)
    const leaving = phase(time, 6.37, 6.71)
    const tailLower = phase(time, 5.85, 6.153) ** 2.9
    const tailLift = phase(time, 6.142, 6.354) ** 0.64
    const walkingAngle = 0.13 + (time - 6.36) * 9.28
    return {
      outgoing: {
        x:
          mix(center, right - turn * 9, rise) -
          2.5 * Math.sin(Math.PI * rise) +
          travel,
        stand: rise,
        unfold: rise > 0 && rise < 1 ? rise : undefined,
        tailProfile: phase(time, 1.92, 2.77) * (1 - tailLower + tailLift),
        tailFacing: 1 - 2 * phase(time, 6.138, 6.16),
        tailArc: 29 * tailLift * (1 - tailLift),
        pivot: 4 * turn * (1 - turn),
        turnFeet:
          time >= 5.84 && time <= 6.37 ? phase(time, 5.9, 6.365) : undefined,
        backArch: arch * (1 - phase(time, 5.94, 6.14)),
        neckDip:
          phase(time, 0, 0.36) * 3.8 * (1 - rise) +
          12 * Math.sin(rise * Math.PI) +
          (3 * headTurn - 6.7 * Math.sin(headTurn * Math.PI)) *
            (4 * turn * (1 - turn)),
        yaw: mix(-rise, 1, turn),
        turnHead: mix(-mix(lookOver, 1, rise), 1, headTurn),
        stride: (rise * 2.5 + exit * 6) * Math.PI,
        arch: arch * (1 - phase(time, 5.84, 6.05)),
        weight: Math.sin(rise * Math.PI) + Math.sin(exit * Math.PI),
        ...(time >= 6.37
          ? {
              stepX: 22.4 * leaving * Math.sin(walkingAngle),
              stepY: 17.6 * leaving * Math.cos(walkingAngle)
            }
          : {})
      },
      incoming: {
        x: incomingX,
        settle: settling,
        fold: phase(time, 9.55, 10.09),
        tailTurn: phase(time, 9.56, 10.05),
        stand: 1 - sit,
        yaw: 1 - sit,
        stride: (1 + enter * 5.25 + faceOff * 1.75 + arrive * 2.275) * Math.PI,
        stepX: approach[0] + squareUp[0] + lastSteps[0],
        stepY: approach[1] + squareUp[1] + lastSteps[1],
        arch: arch * (1 - phase(time, 5.92, 6.47)),
        weight:
          Math.sin(enter * Math.PI) +
          Math.sin(faceOff * Math.PI) * 0.28 +
          Math.sin(arrive * Math.PI)
      }
    }
  }
  function between(a, b, t) {
    return [mix(a[0], b[0], t), mix(a[1], b[1], t)]
  }
  function asCubics(start, segments) {
    return segments.map((points) => {
      const end = points.at(-1)
      const curve =
        points.length === 3
          ? [start, ...points]
          : [
              start,
              between(start, points[0], 2 / 3),
              between(end, points[0], 2 / 3),
              end
            ]
      start = end
      return curve
    })
  }
  function splitCubic([a, b, c, d], t) {
    const ab = between(a, b, t),
      bc = between(b, c, t),
      cd = between(c, d, t)
    const left = between(ab, bc, t),
      right = between(bc, cd, t),
      middle = between(left, right, t)
    return [
      [a, ab, left, middle],
      [middle, right, cd, d]
    ]
  }
  function joinNeck(
    flank,
    rim,
    cheekPosition,
    flankPosition,
    weight,
    arm,
    armWeight = 0
  ) {
    // The back of the neck meets the cheek higher than the throat. Both
    // ends of the visible join take their tangent from the adjoining curve.
    const segment = Math.floor(cheekPosition)
    const t = cheekPosition - segment
    const i = segment * 2
    const a = between(rim[i], rim[i + 1], t)
    const b = between(rim[i + 1], rim[i + 2], t)
    const cheek = between(a, b, t)
    const [upper, lower] = splitCubic(flank[1], flankPosition)
    let end = upper[3],
      incoming = upper[2]
    if (arm && armWeight > 0) {
      // Carry the throat into the outside of the reaching foreleg. The
      // remaining chest curve returns behind the arm above the elbow.
      const t = 0.21
      const a = between(arm[0], arm[1], t)
      const b = between(arm[1], arm[2], t)
      const shoulder = between(a, b, t)
      end = between(end, shoulder, armWeight)
      incoming = between(incoming, a, armWeight)
      lower[0] = between(lower[0], end, weight)
      lower[1] = between(
        lower[1],
        between(shoulder, b, 0.28),
        weight * armWeight
      )
    }
    const span = Math.hypot(end[0] - cheek[0], end[1] - cheek[1])
    const tangent = (point, from, to, length) => {
      const dx = to[0] - from[0],
        dy = to[1] - from[1]
      const scale = length / (Math.hypot(dx, dy) || 1)
      return [point[0] + dx * scale, point[1] + dy * scale]
    }
    const join = [
      cheek,
      tangent(cheek, a, b, span * 0.36),
      tangent(end, end, incoming, span * 0.3),
      end
    ]
    const crown = flank[0][0]
    const cap = [
      crown,
      between(crown, cheek, 1 / 3),
      between(crown, cheek, 2 / 3),
      cheek
    ]
    const blendCurve = (original, replacement) =>
      original.map((point, i) => between(point, replacement[i], weight))
    flank.splice(
      0,
      2,
      blendCurve(flank[0], cap),
      blendCurve(upper, join),
      lower
    )
  }
  function outlinePath(sides, crownControl) {
    const path = new Path2D()
    path.moveTo(...sides[0][0][0])
    for (const [, a, b, end] of sides[0]) path.bezierCurveTo(...a, ...b, ...end)
    if (crownControl) path.lineTo(...sides[1].at(-1)[3])
    for (let j = sides[1].length - 1; j >= 0; j--) {
      const [start, a, b] = sides[1][j]
      path.bezierCurveTo(...b, ...a, ...start)
    }
    if (crownControl) path.quadraticCurveTo(...crownControl, ...sides[0][0][0])
    path.closePath()
    return path
  }
  function shape(c, d, fill, edge) {
    path(c, d, fill, edge, 1.15)
  }
  function clipped(c, d, fn) {
    c.save()
    c.clip(typeof d === 'string' ? new Path2D(d) : d)
    fn()
    c.restore()
  }
  function coat(c, p, top, bottom) {
    if (p.pattern !== 'tuxedo') return p.fur
    const g = c.createLinearGradient(-45, top, 43, bottom)
    g.addColorStop(0, p.light)
    g.addColorStop(0.38, p.fur)
    g.addColorStop(1, blend(p.fur, p.shadow, 0.12))
    return g
  }
  // The transition between the cream coat and dark points passes through
  // warm brown. Derive the intermediate tone from the selected skin colors.
  function pointTone(p, depth) {
    const warmth = Math.sin(depth * Math.PI)
    const rgb = [1, 3, 5].map((i, channel) =>
      Math.round(
        mix(
          parseInt(p.fur.slice(i, i + 2), 16),
          parseInt(p.shadow.slice(i, i + 2), 16),
          depth + channel * 0.037 * warmth
        )
      )
    )
    return 'rgb(' + rgb.join(',') + ')'
  }
  // The rings lie across the limb. Rotating the local cross-section with
  // the wrist keeps their width and the cuff boundary continuous on contact.
  function tabbyFoot(c, p, sx, sy, ex, ey, curl, direction, stand, shade) {
    const wristX = mix(ex, ex + 0.68 * (sx - ex) - direction * 8.5, curl)
    const wristY = ey + curl * 11
    const angle =
      Math.atan2(wristX - sx, wristY - sy) * (1 - stand) * (1 - curl)
    const length = Math.max(8, Math.hypot(wristX - sx, wristY - sy))
    const band = blend(p.fur, p.shadow, mix(0.54, 0.75, shade))
    c.save()
    c.translate(wristX, wristY)
    c.rotate(-angle)
    c.fillStyle = band
    for (const [f, offset] of [
      [0.66, 33],
      [0.45, 21]
    ]) {
      const y = -mix(length * f, offset, stand)
      c.fillRect(-70, y - 2, 140, mix(Math.max(2.5, length * 0.063), 4, stand))
    }
    c.fillStyle = blend(p.bib, '#88735a', 0.16 * shade)
    c.fillRect(-70, -mix(length * 0.22, 5 + 5.5 * shade, stand), 140, 160)
    c.restore()
  }
  function limb(
    c,
    p,
    start,
    end,
    bend,
    width,
    shade,
    stand,
    curl = 0,
    direction = 1,
    tipLength = 12,
    planted = 0,
    reaching = 0,
    yaw = 0,
    hind = false,
    keyPaw = 0
  ) {
    const [sx, sy] = start,
      [ex, ey] = end,
      dx = ex - sx,
      dy = ey - sy,
      len = Math.max(1, Math.hypot(dx, dy)),
      nx = -dy / len,
      ny = dx / len
    const mx = (sx + ex) * 0.5 + nx * bend,
      my = (sy + ey) * 0.5 + ny * bend,
      shaft = width - 0.9 * reaching,
      r = (width + 1.1 * reaching) * (0.78 + 0.24 * keyPaw)
    let d = `M${sx + nx * width} ${sy + ny * width} Q${mx + nx * shaft} ${my + ny * shaft} ${ex + nx * r} ${ey + ny * r} Q${ex + (dx / len) * tipLength} ${ey + (dy / len) * tipLength} ${ex - nx * r} ${ey - ny * r} Q${mx - nx * shaft * 0.8} ${my - ny * shaft * 0.8} ${sx - nx * width} ${sy - ny * width}Z`
    let elbowEdge, outerArm, palm
    const rounded = 1 - (1 - planted) * (1 - reaching) * (1 - keyPaw)
    if (rounded > 0) {
      // At the mouse the wrist narrows and ends in a vertical half-circle.
      // Keep its lowest point on the shell while the elbow changes angle.
      const depth = r * (1 + 0.1 * reaching)
      const roundTip = Math.max(reaching, keyPaw)
      const equator = ey - mix(4, depth - 3, roundTip)
      const lowerControl = mix(ey + 7.6, equator + (4 / 3) * depth, roundTip)
      const left = mix(ex + nx * r, ex - r - 0.6 * reaching, rounded)
      const right = mix(ex - nx * r, ex + r - 0.6 * reaching, rounded)
      const ly = mix(ey + ny * r, equator, rounded)
      const ry = mix(ey - ny * r, equator, rounded)
      const cx = ex + (dx / len) * tipLength
      const cy = ey + (dy / len) * tipLength
      const cap = (from, control, flat) =>
        mix(mix(from, control, 2 / 3), flat, rounded)
      const innerX = mx - nx * shaft * 0.8,
        innerY = my - ny * shaft * 0.8,
        upperX = sx - nx * width,
        upperY = sy - ny * width
      let inner = `Q${innerX} ${innerY} ${upperX} ${upperY}`
      if (reaching > 0) {
        outerArm = [
          [sx + nx * width, sy + ny * width],
          [mx + nx * shaft, my + ny * shaft],
          [left, ly]
        ]
        // Preserve the wrist tangent at the palm. The inside of the arm
        // gradually widens into the shoulder above that narrow section.
        const split = 0.1,
          halfX = mix(right, innerX, split),
          halfY = mix(ry, innerY, split),
          elbowX = mix(innerX, upperX, split),
          elbowY = mix(innerY, upperY, split),
          wristX = mix(halfX, elbowX, split),
          wristY = mix(halfY, elbowY, split),
          elbowCurve = 42 * reaching
        inner = `Q${halfX} ${halfY} ${wristX} ${wristY}
          C${mix(wristX, elbowX, 2 / 3)} ${mix(wristY, elbowY, 2 / 3)}
           ${mix(upperX, elbowX, 2 / 3) + elbowCurve} ${mix(upperY, elbowY, 2 / 3)}
           ${upperX} ${upperY}`
        if (p.pattern === 'solid') elbowEdge = `M${right} ${ry} ${inner}`
      }
      const root =
        reaching > 0
          ? `Q${sx - (dx / len) * width * reaching} ${sy - (dy / len) * width * reaching} ${sx + nx * width} ${sy + ny * width}`
          : ''
      palm = [
        [left, ly],
        [
          cap(ex + nx * r, cx, ex - r - 0.6 * reaching),
          cap(ey + ny * r, cy, lowerControl - 3.1 * reaching)
        ],
        [
          cap(ex - nx * r, cx, ex + r - 0.6 * reaching),
          cap(ey - ny * r, cy, lowerControl + 3.1 * reaching)
        ],
        [right, ry]
      ]
      let outer = `Q${mx + nx * shaft} ${my + ny * shaft} ${palm[0]}`
      const pad = keyPaw * phase(ey, -16, 1)
      if (pad > 0) {
        // Narrow the wrist just above the key, then flare into the round
        // pad. Its vertical tangent continues through the semicircular toe.
        function wrist(start, control, tip, side, reverse) {
          const base = Math.max(0.35, Math.min(0.88, 1 - (1.55 * r) / len))
          const t = reverse ? mix(base, 0.9, phase(reaching, 0, 0.12)) : base
          const a = between(start, control, t)
          const b = between(control, tip, t)
          const joint = between(a, b, t)
          joint[0] -= side * r * 0.29 * pad
          const lead = between(joint, a, (-2 * (1 - t)) / (3 * t))
          const toe = between(
            between(tip, b, 2 / 3),
            [tip[0], tip[1] - r * 0.58],
            pad
          )
          if (reverse) {
            const elbow = between(start, a, 2 / 3)
            elbow[0] += 42 * reaching
            return `C${toe} ${lead} ${joint} C${between(joint, a, 2 / 3)} ${elbow} ${start}`
          }
          return `Q${a} ${joint} C${lead} ${toe} ${tip}`
        }
        outer = wrist(
          [sx + nx * width, sy + ny * width],
          [mx + nx * shaft, my + ny * shaft],
          palm[0],
          -1,
          false
        )
        // As the keyboard paw gives way to the mouse, keep the original
        // elbow bend. The key pad vanishes as the reach comes forward.
        inner = wrist([upperX, upperY], [innerX, innerY], palm[3], 1, true)
      }
      d = `M${sx + nx * width} ${sy + ny * width} ${outer}
        C${palm[1]} ${palm[2]} ${palm[3]} ${inner} ${root}Z`
    }
    if (curl > 0) {
      // Split each quadratic at its midpoint so the extended and folded paws
      // share their contour through the entire lift, including interrupted taps.
      const k = direction,
        side = nx * k >= 0 ? 1 : -1
      const normal = [nx * side, ny * side]
      const offset = (x, y, n) => [x + normal[0] * n, y + normal[1] * n]
      const mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]
      const end = palm && (side > 0 ? palm : palm.slice().reverse())
      const a = offset(sx, sy, width),
        b = offset(mx, my, width),
        e = end?.[0] ?? offset(ex, ey, r)
      const f = end?.[3] ?? offset(ex, ey, -r),
        g = offset(mx, my, -width * 0.8),
        h = offset(sx, sy, -width)
      const point = (v, x, y) => mix(v[0], x, curl) + ' ' + mix(v[1], y, curl)
      // The lifted palm travels with the shoulder while the toes roll in.
      // At contact the paw still resolves to the absolute key position.
      const wrist = ex + 0.68 * (sx - ex) - k * 8.5
      const tip = [ex + (dx / len) * tipLength, ey + (dy / len) * tipLength]
      const outerToe = end?.[1] ?? between(e, tip, 2 / 3)
      const innerToe = end?.[2] ?? between(f, tip, 2 / 3)
      d = `M${point(a, sx + k * width, sy)}
       Q${point(mid(a, b), sx + k * 20, sy + 11)} ${point(mid(mid(a, b), mid(b, e)), wrist + k * 24, ey - 4)}
       Q${point(mid(b, e), wrist + k * 24, ey + 9)} ${point(e, wrist + k * 11, ey + 14)}
       C${point(outerToe, wrist - k * 1, ey + 19)} ${point(innerToe, wrist - k * 14, ey + 12)} ${point(f, wrist - k * 14, ey)}
       Q${point(mid(f, g), wrist - k * 14, ey - 13)} ${point(mid(mid(f, g), mid(g, h)), wrist + k * 7, ey - 12)}
       Q${point(mid(g, h), wrist + k * 8, ey - 27)} ${point(h, sx - k * width, sy)}Z`
    }
    // The heel, sole and instep belong to the same contour as the calf.
    // Subdivide the seated quadratics so corresponding points move continuously
    // onto the side-view joints as the leg turns toward the viewer.
    const profile = phase(stand * Math.abs(yaw), 0.15, 0.9)
    if (profile > 0 && !curl) {
      const dir = yaw < 0 ? -1 : 1
      const n = nx * dir < 0 ? 1 : -1
      const offset = (x, y, amount) => [
        x + n * nx * amount,
        y + n * ny * amount
      ]
      const back = offset(sx, sy, width),
        backToe = offset(ex, ey, r)
      const frontToe = offset(ex, ey, -r),
        front = offset(sx, sy, -width)
      const old = [back]
      function split(a, b, d, ends) {
        let from = 0
        for (const t of ends) {
          const mid = a.map(
            (v, i) =>
              v * (1 - from) * (1 - t) +
              b[i] * ((1 - from) * t + from * (1 - t)) +
              d[i] * from * t
          )
          const end = a.map(
            (v, i) =>
              v * (1 - t) * (1 - t) + 2 * (1 - t) * t * b[i] + d[i] * t * t
          )
          old.push(mid, end)
          from = t
        }
      }
      split(
        back,
        offset(mx, my, n > 0 ? shaft : shaft * 0.8),
        backToe,
        [0.65, 0.88, 1]
      )
      split(
        backToe,
        [ex + (dx / len) * tipLength, ey + (dy / len) * tipLength],
        frontToe,
        [0.5, 1]
      )
      split(
        frontToe,
        offset(mx, my, n > 0 ? -shaft * 0.8 : -shaft),
        front,
        [0.12, 0.35, 1]
      )
      const at = (x, y) => [ex + dir * x, ey + y]
      const knee = (sx - ex) * dir * 0.15 - (hind ? 1 : 0)
      const side = [
        back,
        [mix(sx, ex, 0.64) - dir * (width + 5), mix(sy, ey, 0.53)],
        at(knee - 10, -21),
        at(-12, -15),
        at(-11.6, -8),
        at(-11.8, -3),
        at(-11, 1.8),
        at(-10, 7.2),
        at(1, 7.2),
        at(14, 7.4),
        at(12, 0.3),
        at(11, -4),
        at(7.3, -8),
        at(5.6, -14),
        at(knee + 9, -21),
        [mix(sx, ex, 0.62) + dir * (width - 1), mix(sy, ey, 0.52)],
        front
      ]
      const projected = old.map(
        (v, i) =>
          mix(v[0], side[i][0], profile) + ' ' + mix(v[1], side[i][1], profile)
      )
      d = 'M' + projected[0]
      for (let i = 1; i < projected.length; i += 2)
        d += ' Q' + projected[i] + ' ' + projected[i + 1]
      d += 'Z'
    }
    const solidReach = p.pattern === 'solid' ? reaching : 0
    const skin = blend(
      p.fur,
      p.shadow,
      shade * 0.3 * (p.pattern === 'solid' ? stand : 1)
    )
    const transparent = (color) =>
      color.replace('rgb(', 'rgba(').replace(')', ',0)')
    const shoulderTone = skin
      .replace('rgb(', 'rgba(')
      .replace(')', ',' + Math.max(reaching, phase(stand, 0.73, 0.97)) + ')')
    const fill = gradient(c, sx, sy, ex, ey, [
      [0, shoulderTone],
      [0.15, skin],
      [
        1,
        p.pattern === 'solid'
          ? blend(p.fur, p.shadow, stand * mix(0.35, 1, shade))
          : p.pattern === 'point'
            ? pointTone(p, shade * (1 - 0.2 * stand))
            : skin
      ]
    ])
    path(
      c,
      d,
      p.pattern === 'tabby'
        ? gradient(c, sx, sy, ex, ey, [
            [0, shoulderTone],
            [0.18, blend(p.fur, p.shadow, shade * 0.51)],
            [1, blend(p.fur, p.shadow, shade * 0.51)]
          ])
        : fill
    )
    const contour = d.slice(0, -1),
      edge =
        p.pattern === 'solid'
          ? blend(p.fur, '#eeeae2', (0.93 - stand * 0.62) * (1 - solidReach))
          : blend(p.fur, p.shadow, 0.42)
    path(
      c,
      contour,
      null,
      gradient(c, sx, sy, ex, ey, [
        [0, transparent(edge)],
        [0.22 + reaching * 0.32, transparent(edge)],
        [
          p.pattern === 'solid' ? 0.88 - stand * 0.36 : 0.52 + reaching * 0.28,
          edge
        ],
        [1, edge]
      ]),
      p.pattern === 'solid' ? 1.25 + (1 - stand) * 0.65 : 1.25
    )
    if (elbowEdge) {
      // A narrow highlight separates the dark forearm from the chest
      // where their silhouettes meet, and tapers away into the shoulder.
      path(
        c,
        elbowEdge,
        null,
        gradient(c, 0, sy, 0, ey, [
          [0.35, 'rgba(150,145,149,0)'],
          [0.44, `rgba(150,145,149,${0.32 * reaching})`],
          [0.47, `rgba(150,145,149,${0.38 * reaching})`],
          [0.49, 'rgba(150,145,149,0)']
        ]),
        2.1
      )
    }
    clipped(c, d, () => {
      if (p.pattern === 'tabby') {
        tabbyFoot(c, p, sx, sy, ex, ey, curl, direction, stand, shade)
        return
      }
      const sock =
        p.pattern === 'point' ? p.shadow : p.pattern === 'solid' ? p.fur : p.bib
      if (shade < 1 && p.pattern === 'point') {
        const extension = Math.min(1, Math.max(0, (len - 109) / 72))
        const extended = 1 - (1 - extension) ** 2.25
        const straight = (1 - stand) * (1 - curl)
        const warm = 0.44 + 0.065 * extended
        const warmAt = mix(0.6, warm, straight)
        const darkAt = mix(0.92, 0.965, straight)
        const midDepth = mix(0.54 - 0.32 * stand - 0.08 * curl, 0.16, straight)
        const endDepth = 1 - 0.48 * stand
        const tip = gradient(
          c,
          sx,
          sy,
          mix(sx - direction * 15 * curl, ex, straight),
          ey + 4 * curl,
          [
            [0, transparent(blend(p.fur, p.fur, 0))],
            [mix(0.2, 0.12 + 0.08 * extended, straight), pointTone(p, 0)],
            [warmAt, pointTone(p, midDepth)],
            [
              mix(warmAt, darkAt, 0.5),
              pointTone(p, mix(midDepth, endDepth, 0.5))
            ],
            [darkAt, pointTone(p, endDepth)],
            [1, pointTone(p, 1 - 0.36 * stand)]
          ]
        )
        c.globalAlpha *= 1 - shade
        path(c, d, tip)
      } else if (shade < 1 && p.pattern !== 'solid' && p.pattern !== 'point') {
        c.save()
        c.globalAlpha *= 1 - shade
        const f = 0.66,
          cx = mix(sx, ex, f),
          cy = mix(sy, ey, f)
        path(
          c,
          `M${cx + nx * 31} ${cy + ny * 31} Q${cx} ${cy + 2} ${cx - nx * 31} ${cy - ny * 31} L${ex - nx * 35 + dx * 0.4} ${ey - ny * 35 + dy * 0.4} L${ex + nx * 35 + dx * 0.4} ${ey + ny * 35 + dy * 0.4}Z`,
          p.bib
        )
        c.restore()
      }
      if (p.pattern !== 'point')
        ellipse(
          c,
          ex,
          ey + 2,
          width * 1.3,
          10,
          shade ? blend(sock, p.shadow, 0.35 * shade) : solidReach ? skin : sock
        )
    })
    if (stand > 0.55 && profile < 1) {
      c.save()
      c.globalAlpha *= ease((stand - 0.55) / 0.45) * (1 - profile)
      const foot =
        p.pattern === 'point' ? p.shadow : p.pattern === 'tabby' ? p.bib : skin
      const pad = shade
        ? p.pattern === 'point'
          ? blend(p.shadow, p.fur, 0.16 * shade)
          : blend(
              p.pattern === 'tabby' ? p.bib : p.fur,
              p.shadow,
              (p.pattern === 'tabby' ? 0.16 : 0.2) * shade
            )
        : foot
      PawArt.round(
        c,
        ex - width * (0.86 + 0.17 * shade),
        ey - 4,
        width * (1.72 + 0.34 * shade),
        12,
        5.5,
        pad,
        p.pattern === 'point'
          ? pointTone(p, mix(0.47, 0.8, shade))
          : blend(p.fur, p.shadow, 0.47),
        0.85
      )
      c.restore()
    }
    if (p.pattern === 'point' || p.pattern === 'tabby') {
      c.save()
      if (p.pattern === 'tabby' && shade && profile < 0.86) {
        c.beginPath()
        c.rect(
          -400,
          -520,
          800,
          520 +
            ey +
            mix(
              18,
              -3,
              shade * phase(stand, 0.5, 0.65) * (1 - phase(profile, 0.64, 0.86))
            )
        )
        c.clip()
      }
      const outline =
        p.pattern === 'tabby'
          ? blend(p.shadow, '#565b57', 0.36)
          : pointTone(p, 0.97)
      path(
        c,
        contour,
        null,
        gradient(c, sx * reaching, sy, ex * reaching, ey, [
          [0, 'rgba(0,0,0,0)'],
          [0.18 + 0.42 * reaching, 'rgba(0,0,0,0)'],
          [
            0.66 + 0.2 * reaching,
            p.pattern === 'point' ? pointTone(p, 0.63) : outline
          ],
          [1, outline]
        ]),
        1.3
      )
      c.restore()
    }
    if (shade < 1 && p.tufts) {
      c.save()
      c.globalAlpha *= 1 - shade
      path(
        c,
        `M${ex - 4} ${ey + 1} l0 3 M${ex + 3} ${ey + 1} l0 3`,
        null,
        p.shadow,
        1
      )
      c.restore()
    }
    return outerArm
  }
  function draw(c, id, x, ground, q = {}) {
    const p = cats[id],
      t = q.t || 0,
      stand = q.stand || 0,
      arch = q.arch || 0,
      yaw = q.yaw || 0,
      side = Math.abs(yaw),
      front = Math.sqrt(Math.max(0, 1 - yaw * yaw)),
      stride = q.stride || 0,
      weight = q.weight || 0
    const reach = q.reach || 0,
      armReach = q.armReach ?? reach,
      build = p.build || 1,
      breathe = Math.sin(t * 1.55) * 1.3
    const floorDrop = (q.settle || 0) * stand * 7
    const bounce = weight * Math.cos(stride * 2) * 2.3
    const typing = q.typing || 0
    const keyPaws = q.keyPaws ?? typing
    const [propX, propY] = q.propOffset || [0, 0]
    const headYaw = q.turnHead ?? q.headYaw ?? yaw
    const [lookX, lookY] = q.look || [0, 0]
    const attention = (1 - typing) * (1 - stand) * (1 - (q.turnInfluence || 0))
    const hipX = -yaw * 26 - reach * 9,
      neckX =
        yaw * (43 + arch * 6) -
        reach * (58 - propX * 0.71) +
        (q.keyAim || 0) * 17,
      hipY = mix(-38, -57, stand) + bounce,
      neckY =
        mix(-175, -96, stand) +
        breathe * (1 - stand * 0.85) +
        bounce -
        arch * 7 +
        typing * 10 +
        reach *
          (15.5 + 4.5 * ease(((q.look?.[1] || 0) + 0.1) / 0.65) + propY * 0.31)
    const headX =
        neckX +
        yaw * (10 + arch) -
        reach * (14 + propX * 0.3) -
        (q.turnHead !== undefined
          ? (headYaw - yaw) * 32 * (q.turnInfluence ?? 1)
          : 0),
      headY =
        neckY +
        mix(-60.8, -24, stand) +
        arch * 37 +
        stand * (2.5 + arch * 2.7 + 10 * (q.pivot || 0)) +
        // The shoulder follows the mouse on the desk. The face tracks the
        // cursor above it, with its own smaller lateral and vertical travel.
        reach *
          (1 - propY * 0.31 + (q.look?.[1] || 0) * 6 - (q.look?.[0] || 0) * 2) +
        (q.neckDip || 0) +
        typing * 31 +
        (q.look?.[1] || 0) * (q.headYaw !== undefined ? 3.2 : 0) -
        (q.capsLift || 0) * 12 +
        (q.settle || 0) * 6 -
        floorDrop / mix(1.18, 1.46, stand)
    const breadth = build * (mix(83, 48, stand) + side * 6)
    c.save()
    c.translate(x, ground - stand * 20 + floorDrop)
    const magnify = mix(1.18, 1.46, stand)
    c.scale(magnify, magnify)
    // A soft contact shadow follows the feet while the torso rises and pivots.
    c.save()
    c.translate(-yaw * 3, mix(-1, 7, stand))
    c.scale(mix(79, 85, stand), mix(6.8, 6.3, stand))
    const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    shadow.addColorStop(0, 'rgba(50,45,40,0.23)')
    shadow.addColorStop(0.55, 'rgba(50,45,40,0.13)')
    shadow.addColorStop(1, 'rgba(50,45,40,0)')
    ellipse(c, 0, 0, 1, 1, shadow)
    c.restore()
    // Tail originates at the rump in every pose; its raised tip leads the arch.
    const tailSide =
        q.tailProfile ?? (q.fold > 0 ? 1 - q.tailTurn : stand * side),
      tailDir = q.tailFacing ?? (q.fold > 0 ? -1 : -yaw),
      pivot = q.pivot || 0,
      tailArc = q.tailArc || 0,
      tx = mix(54 - pivot * 21, tailDir * (47 + arch * 3), tailSide),
      ty = mix(hipY - 10 + 25 * pivot, -83 - arch * 10, tailSide)
    const tailTime = q.tailTime ?? t,
      seatedSwing =
        Math.sin(tailTime * 2.355 - 1.47) * 4.23 * ease(tailTime / 1.32),
      standingSwing = Math.sin(t * 2.28 - 0.98) * 1.2
    const sway = Math.sin(t * 1.28 + 0.16 * Math.sin(t * 0.72)),
      rising = Math.sin(Math.PI * (q.unfold || 0)),
      endX = mix(151 - 34 * pivot, tailDir * 61 + sway, tailSide) - 6 * rising,
      endY =
        mix(
          mix(-91.2 + seatedSwing + (q.settle || 0) * 9, -72, pivot),
          -196 - arch * 19 + standingSwing,
          tailSide
        ) +
        tailArc +
        4.4 * rising
    // The root and the two tangents follow the haunch through its turn.
    // In the frontal pose the first tangent dips before the tip curls up.
    const t1x =
        mix(tx + 72, tailDir * (99 + arch), tailSide) +
        Math.sin(t * 1.28 - 0.8) * 2.1,
      t1y = mix(ty + 13 + 8 * pivot, -120 - arch * 4, tailSide) + tailArc * 0.35
    const t2x = mix(
        endX - 58 + 18 * pivot,
        endX + tailDir * (38 - arch * 2),
        tailSide
      ),
      t2y = mix(endY + 3.5, endY + 6 + arch * 5, tailSide)
    const tail = `M${tx} ${ty} C${t1x} ${t1y} ${t2x} ${t2y} ${endX} ${endY}`
    path(c, tail, null, blend(p.fur, p.shadow, 0.58), p.tufts ? 25 : 20)
    path(
      c,
      tail,
      null,
      p.pattern === 'point' ? p.shadow : p.fur,
      p.tufts ? 23 : 18
    )
    if (p.pattern === 'tabby') {
      c.save()
      // Split the tail's own Bézier at each marking. The tip and rings
      // follow the same moving control points as its outline.
      const pts = [
        [tx, ty],
        [t1x, t1y],
        [t2x, t2y],
        [endX, endY]
      ]
      const at = (t) =>
        [0, 1].map((i) => {
          const a = mix(pts[0][i], pts[1][i], t)
          const b = mix(pts[1][i], pts[2][i], t)
          const d = mix(pts[2][i], pts[3][i], t)
          return [mix(mix(a, b, t), mix(b, d, t), t), 3 * mix(b - a, d - b, t)]
        })
      c.lineWidth = p.tufts ? 23 : 18
      c.lineCap = 'butt'
      for (const [a, b, color] of [
        [
          mix(0.52 + 0.05 * pivot, 0.62 - arch * 0.012, tailSide),
          mix(0.635 + 0.035 * pivot, 0.695 - arch * 0.014, tailSide),
          p.shadow
        ],
        [
          mix(0.77, 0.782 - arch * 0.012, tailSide),
          mix(0.85, 0.858 - arch * 0.014, tailSide),
          p.shadow
        ],
        [0.93 - 0.01 * tailSide, 1, p.light]
      ]) {
        const u = at(a),
          v = at(b),
          h = (b - a) / 3
        c.beginPath()
        c.moveTo(u[0][0], u[1][0])
        c.bezierCurveTo(
          u[0][0] + h * u[0][1],
          u[1][0] + h * u[1][1],
          v[0][0] - h * v[0][1],
          v[1][0] - h * v[1][1],
          v[0][0],
          v[1][0]
        )
        c.strokeStyle = color
        c.stroke()
      }
      ellipse(c, endX, endY, c.lineWidth / 2, c.lineWidth / 2, p.light)
      c.restore()
    }
    const swing = q.stepX ?? Math.sin(stride) * 14 * weight
    const lift = q.stepY ?? Math.cos(stride) * 12 * weight
    const tucked = (q.pivot || 0) * (1 - phase(side, 0.12, 0.86))
    const legStand = stand * (1 - tucked)
    const chestFront =
      q.turnFeet === undefined
        ? 0
        : phase(q.turnFeet, 0.315, 0.49) * (1 - phase(q.turnFeet, 0.6, 0.755))
    const elbowSpread =
      q.turnFeet === undefined
        ? 0
        : Math.sin(Math.PI * q.turnFeet) * (21 * chestFront - 8)

    const feet = [],
      shoulders = []
    for (let i = 0; i < 4; i++) {
      const fore = i >= 2,
        k = i % 2 ? 1 : -1,
        z = k * (fore ? 39 : 54) * build,
        projectedZ = z * front * (1 - stand * (fore ? 0.55 : 0.42))
      const diagonal = i === 1 || i === 2 ? -1 : 1
      const behind = q.fold > 0 || yaw > 0 ? k === 1 : k === -1,
        long = fore
          ? (behind ? 54 : 39) + arch * (behind ? 12 : 11)
          : (behind ? -35 : -67) - arch * (behind ? 4.5 : 6)
      const top = fore
        ? neckX * (i === 3 ? 0.75 - 0.25 * reach : 0.75) +
          (i === 2 ? (10 - 0.16 * propX) * reach : 0) +
          k * typing * 6 +
          projectedZ * (0.87 + 0.12 * (1 - typing) * (1 - reach)) +
          yaw * (5 + stand * 13)
        : hipX + projectedZ
      shoulders.push([
        mix(
          top,
          (fore
            ? behind
              ? 68 - arch * 35
              : 37
            : behind
              ? -16 - arch * 10
              : -64) * yaw,
          side * stand
        ),
        fore
          ? mix(
              -111 - typing * 7 - (i === 2 ? reach * 26 : reach * 3),
              neckY + 18,
              stand
            )
          : hipY - stand * 20
      ])
      const rearOffset = fore ? 0 : -3.5
      let legX = mix(
        z + rearOffset,
        projectedZ + long * yaw + diagonal * swing * yaw,
        stand
      )
      let legY =
        mix(fore ? -2 : -12, behind ? -8.2 : fore ? 0 : -0.5, stand) -
        Math.max(0, diagonal * lift)
      // As the mouse travels outward the pads roll toward its inner edge,
      // keeping the wrist tangent to the shell throughout the handover.
      const gripRoll =
        i === 2 ? reach * Math.min(4, Math.max(0, -propX * 0.16)) : 0
      if (fore && q.paws) {
        const xy = q.paws[i - 2]
        legX += (xy[0] / magnify - z + gripRoll) * (1 - stand)
        legY += (xy[1] / magnify + 2) * (1 - stand)
      }
      if (q.fold > 0) {
        // A planted paw crosses the ground plane as the cat turns to sit.
        // Project both endpoints before interpolation so the far hind foot
        // emerges from behind the belly once, without swinging past its mark.
        const fold = q.fold
        const seatedX =
          fore && q.paws
            ? q.paws[i - 2][0] + gripRoll * 1.18
            : (z + rearOffset) * 1.18
        const seatedY =
          fore && q.paws ? q.paws[i - 2][1] : (fore ? -2 : -12) * 1.18
        const standingX = long + diagonal * swing
        const standingY =
          (behind ? -8.2 : fore ? 0 : -0.5) - Math.max(0, diagonal * lift)
        const contactPhase =
          fold + (fore ? 0.122 : 0.035) * Math.sin(Math.PI * fold) ** 1.65
        legX = mix(standingX * 1.46, seatedX, contactPhase) / magnify
        legY =
          (mix(standingY * 1.46 - 20, seatedY, fold) + 20 * stand) / magnify
        const sideShoulder = fore ? (k > 0 ? 68 : 37) : k > 0 ? -16 : -64
        const seatedShoulder = top
        shoulders[i][0] =
          mix(sideShoulder * 1.46, seatedShoulder * 1.18, contactPhase) /
          magnify
      }
      if (q.unfold !== undefined) {
        // On rising, the two diagonals take their weight at different times.
        // Project from the seated contact to the planted left-facing stance.
        const f = q.unfold,
          contact =
            fore && q.paws
              ? q.paws[i - 2][0] + gripRoll * 1.18
              : (z + rearOffset) * 1.18,
          standing = -long
        const second = Math.max(0, Math.min(1, (f - 0.35) / 0.54))
        const adjustment =
          k < 0
            ? 8.2 * Math.sin(Math.PI * f) * Math.sin((f - 0.4) * 2.6 * Math.PI)
            : -13.4 * Math.sin(Math.PI * second) ** 2
        legX =
          mix(contact, standing * 1.46, f) / magnify +
          adjustment * (fore ? -1 : 1)
        const sideShoulder = fore
          ? k < 0
            ? -68 + 35 * arch
            : -37
          : k < 0
            ? 16 + 10 * arch
            : 64
        shoulders[i][0] = mix(top * 1.18, sideShoulder * 1.46, f) / magnify
      }
      if (q.turnFeet !== undefined) {
        // A foot remains on its own depth plane as it crosses the other one.
        // Interpolate between the two planted profiles, opening the stance
        // near the frontal view so the far toes pass behind the near ones.
        const f = q.turnFeet,
          middle = Math.sin(Math.PI * f)
        const start = fore ? (k < 0 ? -66 : -50) : k < 0 ? 39.5 : 73
        const end = fore ? (k < 0 ? 39 : 54) : k < 0 ? -67 : -35
        legX =
          mix(start, end, f) +
          ((k * (fore ? 7.6 : 16.7) * build) / 0.96 + 2.2) * middle
        legX += (fore ? 5 : 2.2) * Math.sin(2 * Math.PI * f)
        if (fore) {
          legX += k * 2.4 * middle
          const frontView = 1 - phase(side, 0.22, 0.82)
          shoulders[i][0] = mix(shoulders[i][0], legX + k * 15.5, frontView)
          shoulders[i][1] -= 26 * frontView
        }
        const planted = fore ? 0 : -0.5
        legY =
          mix(k < 0 ? -8.2 : planted, k < 0 ? planted : -8.2, f) +
          (fore ? 5.6 : 1.5) * middle
      }
      feet.push([legX, legY])
    }
    // The right-facing profile is already planted when folding starts. Both
    // rear layers remain visible as their projected depths become equal.
    const rightDepth =
      q.fold > 0
        ? 1 - phase(q.fold, 0.28, 0.88)
        : q.turnFeet !== undefined
          ? phase(q.turnFeet, 0.35, 0.67)
          : Number(yaw > 0)
    const farIndex = rightDepth > 0.5 ? 1 : 0,
      nearIndex = 1 - farIndex
    function leg(i, depth) {
      const profileDepth = Math.max(0, (i % 2 ? 1 : -1) * yaw)
      const shade =
        q.turnFeet !== undefined
          ? profileDepth
          : q.fold > 0
            ? mix(profileDepth, Number(depth), phase(q.fold, 0.78, 1))
            : Number(depth)
      return limb(
        c,
        p,
        shoulders[i],
        feet[i],
        i < 2
          ? mix(4, yaw * (i === farIndex ? 22 - arch * 5 : 13), stand)
          : mix(
              (i % 2 ? -1 : 1) * (4 + typing * 9) +
                (i === 2 ? armReach * 22.5 : 0),
              yaw * 6,
              stand
            ) -
              (i % 2 ? 1 : -1) * elbowSpread,
        i < 2
          ? 12
          : 15 +
              (i === 2 ? 2.5 * armReach : 0) +
              1.55 * (1 - stand) * (1 - typing) * (1 - reach),
        shade,
        legStand,
        i >= 2
          ? keyPaws *
              phase(-feet[i][1], 16, 67) *
              (1 - stand) *
              (i === 2 ? 1 - armReach : 1)
          : 0,
        i % 2 ? 1 : -1,
        i >= 2 ? 12 + 10 * typing * (1 - stand) : 12,
        i >= 2
          ? (1 - stand) *
              (1 - typing) *
              (i === 2 ? 1 - armReach : 1) *
              (1 - phase(-feet[i][1], 3, 16)) *
              (1 - phase(stand * side, 0, 0.15))
          : 0,
        i === 2 ? armReach : 0,
        yaw,
        i < 2,
        i < 2 ? 0 : keyPaws * (1 - stand) * (i === 2 ? 1 - armReach : 1)
      )
    }
    const nearLayer =
      phase(stand, 0, 0.2) * (1 - phase(side * stand, 0.84, 0.98))
    let mouseArm
    for (const i of [farIndex, nearIndex]) {
      const depth = i ? rightDepth : 1 - rightDepth
      const visible = mix(nearLayer, 1, depth)
      if (visible <= 0) continue
      c.save()
      c.globalAlpha *= visible
      leg(i, depth)
      const outer = leg(2 + i, depth * phase(side, 0.46, 0.74))
      if (i === 0) mouseArm = outer
      c.restore()
    }
    // Interpolate between the profile and the fully seated torso contours.
    // Projecting an already turning torso a second time would flatten its back.
    const folding = q.fold > 0 || q.unfold !== undefined
    const stanceYaw = q.fold > 0 ? stand : yaw
    // Desk gestures shift the neck above a planted pelvis. Handovers can turn both.
    const seatedHip = -26 * (yaw + 0.16 * reach)
    const bodyHipX =
      mix(seatedHip, hipX, stand) + (folding ? stanceYaw * 26 : 0)
    const bodyHipY = folding ? hipY + stand * 19 : hipY + 21 * tucked
    const bodyNeckX = folding ? neckX - stanceYaw * (43 + arch * 6) : neckX
    const bodyNeckY = folding ? neckY - stand * 79 : neckY
    const bodyWidth = folding
      ? build * (83 + 6 * Math.abs(yaw - stanceYaw))
      : breadth + 14 * build * tucked
    const hipLeft = bodyHipX - bodyWidth
    const left = mix(
        hipLeft,
        Math.min(hipLeft, bodyNeckX - bodyWidth * 0.62),
        stand
      ),
      right =
        Math.max(bodyHipX + bodyWidth, bodyNeckX + bodyWidth * 0.62) -
        13 * reach * (1 - stand)
    const bottom = bodyHipY + mix(27.8 - typing * 1.5, 20, folding ? 0 : stand),
      top = Math.min(bodyNeckY - 14, bodyHipY - 30 - arch * 34)
    const faceDir = q.fold > 0 || yaw > 0 ? 1 : -1,
      blendPose = q.unfold ?? (q.fold > 0 ? 1 - q.fold : stand * side)
    const backArch = q.backArch ?? arch
    const rearTwist =
      q.turnFeet === undefined
        ? 0
        : Math.sin(Math.PI * phase(q.turnFeet, 0.27, 0.94))
    // The haunch rotates behind the shoulders. It narrows in projection
    // above the planted feet and opens again as the cat reaches profile.
    const turnProgress = q.turnFeet ?? 0
    const nearRib =
      phase(turnProgress, 0.16, 0.42) * (1 - phase(turnProgress, 0.52, 0.73))
    const farRib =
      phase(turnProgress, 0.47, 0.72) * (1 - phase(turnProgress, 0.83, 0.97))
    const bellyDrop =
      28 *
        phase(turnProgress, 0.52, 0.73) *
        (1 - phase(turnProgress, 0.86, 0.99)) +
      (q.fold ? 19 * Math.sin(Math.PI * q.fold) * (1 - q.fold) : 0)
    const rump = (p.rumpWidth ?? 1) - 1
    const project = (x0, y0, x1, y1, pose = blendPose, direction = faceDir) => {
      // A seated cat carries its weight above the heels. The widest part
      // of each flank rises as the shoulders straighten away from the mouse.
      const low = phase(y0, bodyNeckY - 10, bodyNeckY + 80)
      const flank =
        phase(Math.abs(x0 - bodyHipX), 23, 73) *
        phase(y0, bodyNeckY - 20, bodyNeckY + 74)
      const upper =
        phase(y0, bodyNeckY - 70, bodyNeckY + 6) *
        (1 - phase(y0, bodyHipY - 65, bodyHipY + 11))
      const axis = mix(
        bodyHipX,
        bodyNeckX,
        phase(bodyHipY - y0, 0, bodyHipY - bodyNeckY)
      )
      const rumpWeight =
        phase(y0, bodyHipY - 40, bodyHipY - 3) *
        (1 - phase(y0, bodyHipY + 6, bottom + 4))
      const seatX =
        x0 +
        (x0 - bodyHipX) * rump * rumpWeight +
        low *
          ((x0 - bodyHipX) * (-0.052 + 0.051 * reach) -
            1 -
            1.6 * reach +
            0.5 * typing) +
        (x0 - axis) * upper * (0.057 - 0.095 * reach)
      const seatY = y0 - (5.6 - 2.7 * reach) * flank - (2.8 - 2 * typing) * low
      const y = mix(seatY, y1, pose)
      const rearMass =
        phase(-x1, 28, 67) * (1 - phase(-y1, 106, 150)) * phase(-y1, 26, 61)
      const x = mix(seatX, (x1 - 58 * rump * rearMass) * direction, pose)
      const twist = rearTwist * phase(-y, 20, 88)
      // The upper haunch rolls behind the shoulders while the lower belly
      // hangs between the two planted hind feet before opening into profile.
      const rib =
        phase(-y, 52, 110) *
        (8.5 * farRib * phase(-x, 5, 45) - 12 * nearRib * phase(x, 5, 45))
      const underside =
        phase(y0, bodyHipY - 5, bottom - 4) *
        phase(-y1, 18, 44) *
        (1 - phase(-y1, 78, 108))
      return [x + (5 - 0.205 * x) * twist + rib, y + bellyDrop * underside]
    }
    // Preserve the order of the front, belly, rump and back landmarks throughout the turn.
    function bodyContour(direction, pose) {
      const joint = (x, y, u, v) => project(x, y, u, v, pose, direction)
      const rightX = direction > 0 ? right : left,
        leftX = direction > 0 ? left : right
      // When an arm extends to the mouse the shoulder follows it, while the
      // chest curves back to the planted hind paw. Anchor the underside to
      // the hip so the torso cannot cover the space behind the elbow.
      const chestEdge = (offset, hipDistance) =>
        mix(
          rightX + direction * offset,
          bodyHipX + (direction * hipDistance * build) / 0.96,
          reach * (1 - stand)
        )
      const near = direction > 0 ? 0 : 1
      const [frontX, frontY] = feet[2 + near],
        [rearX, rearY] = feet[near]
      const fore = frontX * direction,
        rear = rearX * direction
      // As the cat folds, the near rear toes stay joined to the rump. Move the
      // neighbouring control points with the planted foot to retain a round heel.
      const joined = q.fold ? 1 - phase(q.fold, 0.55, 0.97) : 0
      const heelDx = (rearX - mix(leftX + 12 * direction, rearX, pose)) * joined
      const heelDy = (rearY + 8 - mix(bottom + 1, rearY + 8, pose)) * joined
      const heel = (x0, y0, x1, y1, influence = 1) => {
        const [x, y] = joint(x0, y0, x1, y1)
        return [x + heelDx * influence, y + heelDy * influence]
      }
      const spine = [
        joint(leftX, bodyHipY - 24, -71 - arch * 8, -93 + arch * 3),
        joint(
          leftX + (2 + 5 * reach) * direction,
          bodyHipY - 55,
          -63 - arch * 9,
          -170 - backArch * 6
        ),
        joint(
          bodyNeckX - (49 + 8.5 * reach) * direction,
          bodyNeckY - 6 - 3 * reach,
          18 - arch * 15,
          -137 - backArch * 53
        ),
        joint(
          bodyNeckX - 46 * direction,
          bodyNeckY - 32,
          36 + arch * 3,
          -136 - backArch * 13
        )
      ]
      const crown = joint(bodyNeckX, bodyNeckY - 40, 45, -106)
      // The chest rises behind the short muzzle and curves into the near foreleg.
      const throat = 1 - 0.78 * arch
      const chest = [
        [
          joint(
            bodyNeckX + direction * 49,
            bodyNeckY - 40,
            71 + 20 * throat,
            -108 - 14 * throat
          ),
          joint(
            bodyNeckX + direction * (47 + 9 * reach),
            bodyNeckY - 5,
            72 + 31 * throat,
            -70 - 22 * throat
          ),
          joint(
            chestEdge(-3, 99),
            bodyHipY - 43,
            61 + 18 * throat,
            -78 + 4 * throat
          )
        ],
        [
          joint(
            chestEdge(5, 88),
            bodyHipY - 5,
            72 - arch * 14 - 14 * throat,
            -60 + 4 * throat
          ),
          joint(chestEdge(-4, 74), bodyHipY + 5, fore + 11, frontY - 10)
        ],
        [
          joint(chestEdge(-8, 58), bottom - 1, fore + 20, frontY + 8),
          joint(bodyHipX + direction * 50, bottom + 4, fore, frontY + 8)
        ],
        [
          joint(bodyHipX + direction * 39, bottom + 6, fore - 18, frontY + 8),
          joint(bodyHipX + direction * 25, bottom + 5, fore - 12, frontY - 5)
        ],
        [
          joint(bodyHipX + direction * 8, bottom + 7, 18 + arch * 12, -45),
          joint(bodyHipX, bottom + 6, 19 - arch * 3, -64 + arch * 5)
        ]
      ]
      const haunch = [
        [
          joint(
            bodyHipX - 22 * direction,
            bottom + 4,
            2 - arch * 17,
            -64 - arch * 11
          ),
          joint(bodyHipX - 35 * direction, bottom + 4, -18 - arch * 10, -70)
        ],
        [
          joint(bodyHipX - 40 * direction, bottom + 4, -46 - arch * 11, -39),
          heel(bodyHipX - 45 * direction, bottom + 3, rear + 11, rearY - 7)
        ],
        [
          heel(bodyHipX - 49 * direction, bottom + 2, rear + 21, rearY + 8),
          heel(leftX + 12 * direction, bottom + 1, rear, rearY + 8)
        ],
        [
          heel(leftX + 9 * direction, bottom, rear - 20, rearY + 8),
          heel(leftX + 7 * direction, bottom - 5, rear - 12, rearY - 6)
        ],
        [
          joint(
            leftX - (3 + 4 * reach) * direction,
            bodyHipY + 4,
            -71 - arch * 9,
            -54
          ),
          spine[0]
        ],
        [spine[1], spine[2], spine[3]],
        [
          joint(
            bodyNeckX - 24 * direction,
            bodyNeckY - 42,
            41,
            -132 - arch * 12
          ),
          joint(bodyNeckX, bodyNeckY - 40, 45, -106)
        ]
      ]
      // Both flanks use seven cubics from the neck to the belly. Splitting a
      // Bézier preserves its curve and gives the opposite profile matching joints.
      const breastCurves = asCubics(crown, chest)
      // Keep one tangent through the ribs and belly as the arm uncovers them.
      const lean = reach * (1 - pose)
      if (lean > 0) {
        for (let i = 1; i < 4; i++) {
          const incoming = breastCurves[i - 1],
            outgoing = breastCurves[i]
          const [x, y] = outgoing[0]
          const a = incoming[2],
            b = outgoing[1]
          const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
          const dx = (b[0] - a[0]) / length,
            dy = (b[1] - a[1]) / length
          const back = Math.hypot(x - a[0], y - a[1]),
            ahead = Math.hypot(b[0] - x, b[1] - y)
          incoming[2] = between(a, [x - dx * back, y - dy * back], lean)
          outgoing[1] = between(b, [x + dx * ahead, y + dy * ahead], lean)
        }
      }
      const rearCurves = asCubics(breastCurves.at(-1).at(-1), haunch)
        .reverse()
        .map((curve) => curve.reverse())
      const front = [
        ...splitCubic(breastCurves[0], 0.26),
        breastCurves[1],
        ...splitCubic(breastCurves[2], 0.54),
        breastCurves[3],
        breastCurves[4]
      ]
      return {
        sides: direction === 1 ? [rearCurves, front] : [front, rearCurves],
        spine
      }
    }
    // The face is forward of the ears. A glance down moves the eyes
    // across the skull while the ear tips stay close to the neck pivot.
    const gazeDrop = 1 + 5.7 * lookY + 2.6 * Math.abs(lookX)
    const headPose = new DOMMatrix().translate(
      headX - attention * (1.3 + 1.4 * lookX - 1.65 * reach),
      headY + attention * (gazeDrop + reach * (-2 - 8 * lookY + lookX))
    )
    const hs = mix(0.963, 0.84, stand)
    headPose.scaleSelf(hs, hs)
    const view = {
      // Horizontal and vertical axes project separately when the face
      // turns up or down. Both vanish continuously into the handover pose.
      roll:
        attention *
        (lookX * (0.117 - 0.132 * lookY) + reach * (-0.055 + 0.018 * lookX)),
      skew:
        attention *
        (-0.164 * lookX +
          reach *
            (0.09 - 0.046 * lookX - 0.049 * Math.abs(lookX) - 0.0014 * propX)),
      depth: attention * (0.12 * lookY + 0.035 * Math.abs(lookX)),
      attention,
      pitch: lookY,
      keyBow: typing,
      softEyes: q.softEyes || 0,
      eyeSlope:
        attention *
        (lookX * (0.006 + 0.037 * lookY * (1 + reach)) - reach * lookY * 0.017),
      faceAngle: lookX * (0.59 - reach * 0.13) - propX * reach * 0.0078,
      jaw: attention * reach,
      ears:
        attention *
        (2.2 + 3.1 * Math.abs(lookX) + reach * (0.9 + 1.2 * Math.abs(lookX)))
    }
    const tilt = reach * 0.022 + yaw * arch * 0.09 - (q.headYaw || 0) * 0.25
    const geometry = PawArt.headGeometry(p, tilt, headYaw, arch, view)
    const bodyTransform = c.getTransform()
    const contour = bodyContour(faceDir, blendPose)
    const spine = contour.spine
    // The incoming flank and the outgoing flank arrive at the same frontal
    // silhouette. Match physical left and right before the depth order swaps.
    const frontal = faceDir > 0 ? 1 - phase(blendPose, 0, 0.64) : 0
    const neutral = frontal ? bodyContour(-1, 0).sides : null
    const neckWeight = attention * (1 - (1 - reach) * (1 - Math.abs(lookX)))
    const sides = neutral
      ? contour.sides.map((side, k) =>
          side.map((curve, j) =>
            curve.map((point, i) => between(point, neutral[k][j][i], frontal))
          )
        )
      : contour.sides
    let cheekRims
    if (neckWeight > 0) {
      const toBody = headPose.multiply(geometry.transform)
      const cheeks = geometry.rim.map(([x, y]) => [
        toBody.a * x + toBody.c * y + toBody.e,
        toBody.b * x + toBody.d * y + toBody.f
      ])
      // Each flank runs from the crown to the belly. Orient the face
      // landmarks from the temple towards the chin on the matching side.
      const mirrored = cheeks.slice().reverse()
      cheekRims = toBody.a < 0 ? [cheeks, mirrored] : [mirrored, cheeks]
      joinNeck(
        sides[0],
        cheekRims[0],
        mix(1.28, 2.15, reach),
        mix(0.57, 0.84, reach),
        neckWeight,
        mouseArm,
        phase(reach * armReach, 0.08, 0.9)
      )
      joinNeck(sides[1], cheekRims[1], 1.28, 0.57, neckWeight)
    }
    const d = outlinePath(sides)
    let chestMarking
    const edge = blend(
      p.fur,
      p.pattern === 'solid' ? '#938b85' : p.shadow,
      p.pattern === 'solid' ? blendPose * 0.29 : 0.61
    )
    const seatedLegs = 1 - ease((legStand - 0.15) / 0.75)
    // Draw the weight-bearing hind toes behind the belly. Only their coat
    // marking crosses the haunch; the outline stops at its occluding edge.
    function hindToes(layer) {
      const marking = layer === 'marking'
      if (!seatedLegs || (marking && p.pattern === 'solid')) return
      c.save()
      c.globalAlpha *= seatedLegs
      for (const index of [farIndex, nearIndex]) {
        const [fx, fy] = feet[index]
        c.save()
        c.translate(fx, fy - 1)
        c.scale(index === 0 ? 1 : -1, 1)
        const toeShade =
          q.turnFeet !== undefined
            ? 0.17 + 0.33 * side
            : q.fold > 0
              ? 0.47 * (1 - q.fold)
              : 0
        const sock =
          p.pattern === 'solid'
            ? p.fur
            : p.pattern === 'tabby' && toeShade
              ? blend(p.bib, p.fur, toeShade)
              : p.bib
        const fill =
          p.pattern === 'point'
            ? gradient(c, 0, -8.1, 0, 7.3, [
                [0, p.fur],
                [0.36, pointTone(p, 0.48)],
                [0.72, pointTone(p, 0.81)],
                [1, p.shadow]
              ])
            : sock
        const toe = marking
          ? 'M-2 -11.5 C5.4 -11.5 12.8 -5.4 13.2 0.4 C13.4 7.1 7.3 11.1 0.2 11.1 C-7.7 11.1 -12.6 7.4 -12.6 0.3 C-12.6 -6.3 -8.8 -11.5 -2 -11.5Z'
          : 'M-2 -10.2 C4.6 -10.2 10.1 -6.2 10.1 0.4 C10.1 6.4 6.8 11.2 -0.3 11.2 C-7.6 11.2 -12.6 7.2 -12.6 0.3 C-12.6 -6.1 -8.7 -10.2 -2 -10.2Z'
        path(c, toe, fill, layer === 'outline' ? edge : null, 1.05)
        c.restore()
      }
      c.restore()
    }
    hindToes('outline')
    shape(c, d, coat(c, p, top, bottom), edge)
    if (backArch * side > 0) {
      // Anchor the hairs to the same cubic as the spine as it rolls away.
      const t = 0.56,
        u = 1 - t
      const crest = (axis) =>
        u ** 3 * spine[0][axis] +
        3 * u * u * t * spine[1][axis] +
        3 * u * t * t * spine[2][axis] +
        t ** 3 * spine[3][axis]
      c.save()
      c.translate(crest(0), crest(1) + 1)
      c.scale(faceDir, 1)
      c.globalAlpha *= backArch * side
      path(
        c,
        'M-8 3 Q-11 0 -14 -2 Q-10 -3 -3 1 M0 2 Q-3 -2 -7 -4 Q0 -3 5 1',
        p.fur,
        edge,
        1.3
      )
      c.restore()
    }
    clipped(c, d, () => {
      if (blendPose && p.pattern !== 'solid' && p.pattern !== 'tabby') {
        c.save()
        c.globalAlpha *= blendPose
        const color = p.pattern === 'point' ? pointTone(p, 0.67) : p.bib
        c.fillStyle = gradient(c, 0, -58, 0, 5, [
          [
            0,
            blend(p.fur, p.fur, 0).replace('rgb(', 'rgba(').replace(')', ',0)')
          ],
          [
            0.38,
            blend(
              p.fur,
              p.pattern === 'point' ? p.shadow : p.bib,
              p.pattern === 'point' ? 0.13 : 0.38
            )
          ],
          [1, color]
        ])
        c.fillRect(-140, -58, 280, 73)
        c.restore()
      }
      const bx = neckX + yaw * 18
      if (p.pattern === 'tuxedo') {
        const end = hipX + yaw * 15,
          margin = 33 * p.build
        path(
          c,
          `M${bx - margin - 3} ${neckY - 21} Q${bx + 4} ${neckY - 28} ${bx + margin} ${neckY - 12} C${bx + margin - 6} ${neckY + 18} ${end + 15} ${hipY - 29} ${end + 19} ${bottom + 8} L${end - 22} ${bottom + 9} C${end - 11} ${hipY - 17} ${bx - margin + 9} ${neckY + 25} ${bx - margin - 3} ${neckY - 21}Z`,
          p.bib
        )
      }
      if (p.pattern === 'tabby') {
        const k = faceDir
        const throat = (x, y, u, v) => {
          const down = phase(y, headY + 21, bottom + 6)
          const center = mix(headX, hipX, down)
          const foreCenter = mix(
            (shoulders[2][0] + shoulders[3][0]) / 2,
            (feet[2][0] + feet[3][0]) / 2,
            down
          )
          const chestX = mix(x, foreCenter + (x - center) * 0.6, stand)
          if (q.turnFeet !== undefined) {
            const centered = (feet[2][0] + feet[3][0]) / 2
            const exposed =
              phase(q.turnFeet, 0.336, 0.425) *
              (1 - phase(q.turnFeet, 0.696, 0.75))
            const centerY = mix(headY + 13, mix(-76, -7, exposed), down)
            const limit = 11.5 + 9 * (1 - down)
            const localX = Math.max(
              -limit,
              Math.min(limit, (x - center) * 0.76)
            )
            const opened = 1 - phase(side, 0.52, 0.91)
            const projectedX = mix(
              (u + arch * 3) * k,
              centered + localX + down * 4.4,
              opened
            )
            const projectedY = mix(v + arch * 28, centerY, opened)
            return [projectedX, projectedY]
          }
          if (q.unfold !== undefined) {
            // The breast turns behind the weight-bearing foreleg before
            // the shoulders finish rising. Leave the patch under the jaw.
            const turn = phase(stand, 0, 0.43)
            const visible = 1 - 0.88 * turn * down
            const bx = foreCenter + (chestX - foreCenter) * visible
            return project(
              bx + 10 * turn * down,
              mix(y, headY + 48, turn * down),
              u + arch * 3,
              v + arch * 28
            )
          }
          if (q.fold > 0) {
            const lean = -20 * Math.sin(q.fold * Math.PI) * down
            return project(chestX + lean, y, u + arch * 3, v + arch * 28)
          }
          return project(chestX, y, u + arch * 3, v + arch * 28)
        }
        const hx = headX,
          hy = headY
        // The chin moves with the face; the lower bib stays over the belly.
        // The upper chest passes behind the raised shoulder at a mouse reach.
        const midX = mix(hipX + neckX * 0.22, hipX - 27, reach)
        const frontalBib = k > 0 ? 1 - phase(blendPose, 0, 0.65) : 0
        const bib = (x, otherX, y, otherY, u, v) =>
          throat(mix(x, otherX, frontalBib), mix(y, otherY, frontalBib), u, v)
        const breast = asCubics(throat(hx + 52 * k, hy + 22, 89, -122), [
          [
            bib(hx + 62 * k, hx + 62 * k, hy + 47, hy + 48, 92, -97),
            bib(
              hx + 27 * k + reach * 21,
              hx + 26 * k + reach * 19,
              hy + 55,
              hy + 55,
              80,
              -81
            )
          ],
          [
            bib(
              midX + 5 * k + reach * 3,
              midX + 8 * k,
              hy + 85,
              hy + 88,
              79,
              -75
            ),
            bib(
              midX + 24 * k + reach * 3,
              midX + 11 * k,
              bottom - 78,
              bottom - 47,
              73,
              -75
            ),
            bib(
              hipX + (38 - 27 * reach) * k,
              hipX + (31 + 5 * reach) * k,
              bottom + 7,
              bottom + 8,
              69,
              -74
            )
          ]
        ])
        const back = asCubics(throat(hx - 52 * k, hy + 22, 60, -145), [
          [
            bib(hx - 62 * k, hx - 62 * k, hy + 48, hy + 47, 54, -116),
            bib(
              hx - 26 * k + reach * 19,
              hx - 27 * k + reach * 21,
              hy + 55,
              hy + 55,
              60,
              -99
            )
          ],
          [
            bib(
              midX - 8 * k,
              midX - 5 * k + reach * 3,
              hy + 88,
              hy + 85,
              55,
              -86
            ),
            bib(
              midX - 11 * k,
              midX - 24 * k + reach * 3,
              bottom - 47,
              bottom - 78,
              60,
              -81
            ),
            bib(
              hipX - (31 + 5 * reach) * k,
              hipX - (38 - 27 * reach) * k,
              bottom + 8,
              bottom + 7,
              66,
              -77
            )
          ]
        ])
        if (cheekRims) {
          const frontSide = k < 0 ? 0 : 1
          const [left, right] =
            frontSide === 0 ? [breast, back] : [back, breast]
          joinNeck(left, cheekRims[0], 2.33, 0.31, neckWeight)
          joinNeck(right, cheekRims[1], 2.04, 0.3, neckWeight)
        }
        chestMarking = outlinePath(
          [breast, back],
          throat(hx, hy + 13, 87, -149)
        )
        path(c, chestMarking, p.bib)
        const stripe = p.backStripe || blend(p.fur, p.shadow, 0.53)
        // Seen head-on the flank stripes wrap off the edge of the body.
        // As the cat turns, their roots travel around the rump.
        for (const k of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            const x =
              mix(neckX, hipX, 0.47 + i * 0.18) + k * (58 + 8 * i) * build
            const y = hipY - 88 + i * 25
            const rolling =
              q.turnFeet !== undefined
                ? 1 - phase(side, 0.28, 0.94)
                : q.fold
                  ? Math.sin(Math.PI * q.fold)
                  : 0
            // The flank bands wrap around the haunch. Near the frontal view
            // their narrow tips curve inward above the planted hind paws.
            const f = (dx, dy) => {
              const point = project(
                x + k * dx,
                y + dy,
                k === faceDir
                  ? 96 + i * 3 + dx * 0.12
                  : -82 - arch * 8 - i * 3 + dx * 0.12,
                -121 + i * 13 + dy
              )
              if (!rolling) return point
              const ribX =
                mix(bodyHipX, bodyNeckX, 0.24) +
                k * (bodyWidth - 13 + i * 1.5 + dx * 0.96)
              const ribY = bodyHipY - 47 + i * 15 - dx * 0.34 + dy * 0.57
              return between(point, [ribX, ribY], rolling)
            }
            path(
              c,
              `M${f(28, -5)} Q${f(6, 0)} ${f(-11, 2)} Q${f(-7, 10)} ${f(22, 8)}Z`,
              stripe
            )
          }
        }
        // Two central stripes fork at the spine. Their tips separate on
        // the visible flank and overlap again as the cat rolls away.
        const saddle =
          q.turnFeet === undefined
            ? blendPose
            : phase(side, yaw < 0 ? 0.17 : 0.23, yaw < 0 ? 0.71 : 0.85)
        const spread = phase(saddle, 0.82, 1)
        for (const [center, branch, inner] of [
          [-51, 0, false],
          [-32, -1, true],
          [-32, 1, true],
          [-7, -1, true],
          [-7, 1, true],
          [13, 0, false]
        ]) {
          const tip = center + branch * 6.25 * spread
          const root = center + branch * 5.25 * spread
          const bottomY = -96 + (inner ? 6 : 0) - backArch * (inner ? 13 : 17)
          const lift = 27 * (1 - saddle)
          const point = (x, y) => {
            const sx = mix(bodyNeckX + x * 0.65, x * faceDir, saddle)
            const sy = mix(top - 66, y + lift, saddle)
            return (
              sx + (5 - 0.205 * sx) * rearTwist * phase(-sy, 20, 88) + ' ' + sy
            )
          }
          path(
            c,
            `M${point(root - 7.5, -206)} L${point(root + 7.5, -206)}
             Q${point(root + 5.8, bottomY - 17)} ${point(tip, bottomY)}
             Q${point(root - 7.5, bottomY - 13)} ${point(root - 7.5, -206)}Z`,
            stripe
          )
        }
        if (blendPose > 0) {
          // The near legs share the torso silhouette. Paint inside each leg
          // below the belly so its markings cannot cross onto the other leg.
          c.save()
          c.globalAlpha *= phase(blendPose, 0.25, 0.88)
          const profileNear = faceDir > 0 ? 0 : 1
          for (const i of [profileNear, 2 + profileNear]) {
            const [fx, fy] = feet[i]
            c.save()
            c.beginPath()
            c.rect(fx - 31, fy - 38, 62, 56)
            c.clip()
            tabbyFoot(c, p, ...shoulders[i], fx, fy, 0, 1, 1, false)
            c.restore()
          }
          c.restore()
        }
      }
    })
    if (p.pattern === 'tabby' && blendPose > 0) {
      c.save()
      c.globalAlpha *= blendPose
      path(c, d, null, blend(p.shadow, '#565b57', 0.36), 1.35)
      c.restore()
    }
    if (p.pattern === 'point') {
      path(
        c,
        d,
        null,
        gradient(c, 0, -88, 0, 1, [
          [0, 'rgba(0,0,0,0)'],
          [0.35, pointTone(p, 0.58)],
          [1, pointTone(p, 0.91)]
        ]),
        1.65
      )
    }
    if (seatedLegs) {
      if (p.pattern !== 'solid') clipped(c, d, () => hindToes('marking'))
      hindToes('surface')
    }
    c.save()
    if (stand > 0 && !q.fold) {
      // Reveal an opaque foreleg below the point where it crosses the chest.
      // Its sole remains solid throughout the change in drawing order.
      for (const i of [2 + farIndex, 2 + nearIndex]) {
        const exposure = side * stand
        const concealed = phase(exposure, i === 2 + farIndex ? 0.32 : 0.5, 0.97)
        const y = mix(shoulders[i][1] - 20, feet[i][1] + 14, concealed)
        c.save()
        c.beginPath()
        c.rect(-220, y, 440, Math.max(0, 100 - y))
        c.clip()
        leg(i, (i === 2 + farIndex ? 1 : 0) * phase(exposure, 0.45, 0.72))
        c.restore()
      }
    } else {
      c.globalAlpha *= q.fold ? phase(q.fold, 0, 0.44) : seatedLegs
      if (side < 0.7) {
        c.save()
        c.globalAlpha *= 1 - ease((side - 0.4) / 0.3)
        leg(2 + farIndex, false)
        c.restore()
      }
      leg(2 + nearIndex, false)
    }
    c.restore()
    c.save()
    c.transform(headPose.a, 0, 0, headPose.d, headPose.e, headPose.f)
    const look = q.eyeTarget || q.look || [0, 0]
    head(
      c,
      id,
      look[0],
      mix(look[1], -1, q.capsLift || 0),
      q.blink ?? 1,
      tilt,
      headYaw,
      arch,
      { path: d, transform: bodyTransform, geometry, chestMarking },
      (1 - typing) * (1 - stand) * 7,
      view
    )
    if (q.sleeping > 0.03) {
      c.save()
      // The small letters hover just outside the cheek while the eyelids rest.
      c.fillStyle = '#719176'
      c.font = 'bold 10px Georgia, serif'
      c.textAlign = 'center'
      for (let i = 0; i < 2; i++) {
        const cycle = q.t * 2.1 + i * 1.4
        c.globalAlpha = q.sleeping * (0.55 + 0.19 * Math.sin(cycle))
        c.fillText(
          'z',
          64 + i * 13 + Math.sin(cycle) * 2,
          12 - i * 15 + Math.cos(cycle) * 3
        )
      }
      c.restore()
    }
    if (q.capsAlpha > 0.001) {
      c.globalAlpha *= q.capsAlpha
      c.shadowColor = '#f5d36f'
      c.shadowBlur = 4
      path(c, 'M-7 -75 L0 -84 L7 -75 M0 -83 L0 -64', null, '#ce942b', 4)
      c.shadowBlur = 0
      path(c, 'M-7 -76 L0 -84 L7 -76 M0 -83 L0 -65', null, '#ffe49a', 1.6)
    }
    c.restore()
    c.restore()
    if (q.cursor) {
      // Test the forehead in the local frame of the cat currently on screen.
      const cursor = new DOMPoint(
        (q.cursor[0] - x) / magnify,
        (q.cursor[1] - ground + stand * 20 - floorDrop) / magnify
      )
      const point = headPose
        .multiply(geometry.transform)
        .inverse()
        .transformPoint(cursor)
      return (point.x / 43) ** 2 + ((point.y + 32) / 24) ** 2 <= 1
    }
    return false
  }
  globalThis.PawRig = { draw, handover }
})()
