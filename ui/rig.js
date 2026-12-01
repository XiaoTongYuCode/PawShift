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
  function shape(c, d, fill, edge) {
    path(c, d, fill, edge, 1.15)
  }
  function clipped(c, d, fn) {
    c.save()
    c.clip(new Path2D(d))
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
  function tabbyFoot(c, p, sx, sy, ex, ey, curl, direction, stand, far) {
    const wristX = mix(ex, ex + 0.68 * (sx - ex) - direction * 8.5, curl)
    const wristY = ey + curl * 11
    const angle =
      Math.atan2(wristX - sx, wristY - sy) * (1 - stand) * (1 - curl)
    const length = Math.max(8, Math.hypot(wristX - sx, wristY - sy))
    const band = blend(p.fur, p.shadow, far ? 0.75 : 0.54)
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
    c.fillStyle = far ? blend(p.bib, '#88735a', 0.16) : p.bib
    c.fillRect(-70, -mix(length * 0.22, far ? 10.5 : 5, stand), 140, 160)
    c.restore()
  }
  function limb(
    c,
    p,
    start,
    end,
    bend,
    width,
    far,
    stand,
    curl = 0,
    direction = 1,
    tipLength = 12,
    planted = 0,
    reaching = 0,
    yaw = 0,
    hind = false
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
      shaft = width - 2.5 * reaching,
      r = (width + 0.45 * reaching) * 0.78
    let d = `M${sx + nx * width} ${sy + ny * width} Q${mx + nx * shaft} ${my + ny * shaft} ${ex + nx * r} ${ey + ny * r} Q${ex + (dx / len) * tipLength} ${ey + (dy / len) * tipLength} ${ex - nx * r} ${ey - ny * r} Q${mx - nx * shaft * 0.8} ${my - ny * shaft * 0.8} ${sx - nx * width} ${sy - ny * width}Z`
    let elbowEdge
    const rounded = 1 - (1 - planted) * (1 - reaching)
    if (rounded > 0) {
      // At the mouse the wrist narrows and ends in a vertical half-circle.
      // Keep its lowest point on the shell while the elbow changes angle.
      const depth = r * (1 + 0.1 * reaching)
      const equator = ey - mix(4, depth - 3.0, reaching)
      const lowerControl = mix(ey + 7.6, equator + (4 / 3) * depth, reaching)
      const left = mix(ex + nx * r, ex - r - 2.0 * reaching, rounded)
      const right = mix(ex - nx * r, ex + r - 2.0 * reaching, rounded)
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
        // Preserve the wrist tangent at the palm. The inside of the arm
        // gradually widens into the shoulder above that narrow section.
        const split = 0.1,
          halfX = mix(right, innerX, split),
          halfY = mix(ry, innerY, split),
          elbowX = mix(innerX, upperX, split),
          elbowY = mix(innerY, upperY, split),
          wristX = mix(halfX, elbowX, split),
          wristY = mix(halfY, elbowY, split),
          elbowCurve = 36 * reaching
        inner = `Q${halfX} ${halfY} ${wristX} ${wristY}
          C${mix(wristX, elbowX, 2 / 3)} ${mix(wristY, elbowY, 2 / 3)}
           ${mix(upperX, elbowX, 2 / 3) + elbowCurve} ${mix(upperY, elbowY, 2 / 3)}
           ${upperX} ${upperY}`
        if (p.pattern === 'solid') elbowEdge = `M${right} ${ry} ${inner}`
      }
      d = `M${sx + nx * width} ${sy + ny * width} Q${mx + nx * shaft} ${my + ny * shaft} ${left} ${ly}
        C${cap(ex + nx * r, cx, ex - r - 2.0 * reaching)} ${cap(ey + ny * r, cy, lowerControl - 2.2 * reaching)} ${cap(ex - nx * r, cx, ex + r - 2.0 * reaching)} ${cap(ey - ny * r, cy, lowerControl + 2.2 * reaching)} ${right} ${ry}
        ${inner}Z`
    }
    if (curl > 0) {
      // Split each quadratic at its midpoint so the extended and folded paws
      // share their contour through the entire lift, including interrupted taps.
      const k = direction,
        side = nx * k >= 0 ? 1 : -1
      const normal = [nx * side, ny * side]
      const offset = (x, y, n) => [x + normal[0] * n, y + normal[1] * n]
      const mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]
      const a = offset(sx, sy, width),
        b = offset(mx, my, width),
        e = offset(ex, ey, r)
      const f = offset(ex, ey, -r),
        g = offset(mx, my, -width * 0.8),
        h = offset(sx, sy, -width)
      const point = (v, x, y) => mix(v[0], x, curl) + ' ' + mix(v[1], y, curl)
      // The lifted palm travels with the shoulder while the toes roll in.
      // At contact the paw still resolves to the absolute key position.
      const wrist = ex + 0.68 * (sx - ex) - k * 8.5
      d = `M${point(a, sx + k * width, sy)}
       Q${point(mid(a, b), sx + k * 20, sy + 11)} ${point(mid(mid(a, b), mid(b, e)), wrist + k * 30, ey - 3)}
       Q${point(mid(b, e), wrist + k * 27, ey + 18)} ${point(e, wrist + k * 8, ey + 14)}
       Q${point([ex + (dx / len) * tipLength, ey + (dy / len) * tipLength], wrist - k * 19, ey + 9)} ${point(f, wrist - k * 13, ey - 6)}
       Q${point(mid(f, g), wrist - k * 9, ey - 20)} ${point(mid(mid(f, g), mid(g, h)), wrist + k * 7, ey - 12)}
       Q${point(mid(g, h), wrist + k * 8, ey - 27)} ${point(h, sx - k * width, sy)}Z`
    }
    // The heel, sole and instep belong to the same contour as the calf.
    // Subdivide the seated quadratics so corresponding points move continuously
    // onto the side-view joints as the leg turns toward the viewer.
    const profile = phase(stand * Math.abs(yaw), 0, 0.9)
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
      far ? 0.3 * (p.pattern === 'solid' ? stand : 1) : 0
    )
    const transparent = (color) =>
      color.replace('rgb(', 'rgba(').replace(')', ',0)')
    const fill = gradient(c, sx, sy, ex, ey, [
      [0, stand > 0.85 ? skin : transparent(skin)],
      [0.15, skin],
      [
        1,
        p.pattern === 'solid' || (far && p.pattern === 'point')
          ? far && p.pattern === 'point'
            ? pointTone(p, 1 - stand * 0.2)
            : blend(p.fur, p.shadow, stand * (far ? 1 : 0.35))
          : skin
      ]
    ])
    path(
      c,
      d,
      p.pattern === 'tabby'
        ? gradient(c, sx, sy, ex, ey, [
            [0, stand > 0.85 ? skin : transparent(skin)],
            [0.18, blend(p.fur, p.shadow, far ? 0.51 : 0)],
            [1, blend(p.fur, p.shadow, far ? 0.51 : 0)]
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
        tabbyFoot(c, p, sx, sy, ex, ey, curl, direction, stand, far)
        return
      }
      const sock =
        p.pattern === 'point' ? p.shadow : p.pattern === 'solid' ? p.fur : p.bib
      if (!far && p.pattern === 'point') {
        const extension = Math.min(1, Math.max(0, (len - 109) / 72))
        const extended = 1 - (1 - extension) ** 2.25
        const straight = (1 - stand) * (1 - curl)
        const warm = 0.3 + 0.225 * extended
        const tip = gradient(
          c,
          sx,
          sy,
          mix(sx - direction * 15 * curl, ex, straight),
          ey + 4 * curl,
          [
            [0, transparent(blend(p.fur, p.fur, 0))],
            [mix(0.2, 0.01 + 0.25 * extended, straight), pointTone(p, 0)],
            [
              mix(0.6, warm, straight),
              pointTone(
                p,
                mix(0.54 - 0.32 * stand - 0.08 * curl, 0.14, straight)
              )
            ],
            [
              mix(0.92, 0.885 + 0.073 * extended, straight),
              pointTone(p, 1 - 0.48 * stand)
            ],
            [1, pointTone(p, 1 - 0.36 * stand)]
          ]
        )
        path(c, d, tip)
      } else if (!far && p.pattern !== 'solid') {
        const f = 0.66,
          cx = mix(sx, ex, f),
          cy = mix(sy, ey, f)
        path(
          c,
          `M${cx + nx * 31} ${cy + ny * 31} Q${cx} ${cy + 2} ${cx - nx * 31} ${cy - ny * 31} L${ex - nx * 35 + dx * 0.4} ${ey - ny * 35 + dy * 0.4} L${ex + nx * 35 + dx * 0.4} ${ey + ny * 35 + dy * 0.4}Z`,
          p.bib
        )
      }
      if (p.pattern !== 'point')
        ellipse(
          c,
          ex,
          ey + 2,
          width * 1.3,
          10,
          far ? blend(sock, p.shadow, 0.35) : solidReach ? skin : sock
        )
    })
    if (stand > 0.55 && profile < 1) {
      c.save()
      c.globalAlpha *= ease((stand - 0.55) / 0.45) * (1 - profile)
      const foot =
        p.pattern === 'point' ? p.shadow : p.pattern === 'tabby' ? p.bib : skin
      const pad = far
        ? p.pattern === 'point'
          ? blend(p.shadow, p.fur, 0.16)
          : p.pattern === 'tabby'
            ? blend(p.bib, p.shadow, 0.16)
            : blend(p.fur, p.shadow, 0.2)
        : foot
      PawArt.round(
        c,
        ex - width * (far ? 1.03 : 0.86),
        ey - 4,
        width * (far ? 2.06 : 1.72),
        12,
        5.5,
        pad,
        p.pattern === 'point' && far
          ? pointTone(p, 0.8)
          : blend(p.fur, p.shadow, 0.47),
        0.85
      )
      c.restore()
    }
    if (p.pattern === 'point' || p.pattern === 'tabby') {
      c.save()
      if (p.pattern === 'tabby' && stand > 0.55 && far && profile < 0.75) {
        c.beginPath()
        c.rect(-400, -520, 800, 520 + ey - 3)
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
        gradient(c, 0, sy, 0, ey, [
          [0, 'rgba(0,0,0,0)'],
          [0.18, 'rgba(0,0,0,0)'],
          [0.66, p.pattern === 'point' ? pointTone(p, 0.63) : outline],
          [1, outline]
        ]),
        1.3
      )
      c.restore()
    }
    if (!far && p.tufts) {
      path(
        c,
        `M${ex - 4} ${ey + 1} l0 3 M${ex + 3} ${ey + 1} l0 3`,
        null,
        p.shadow,
        1
      )
    }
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
      build = p.build || 1,
      breathe = Math.sin(t * 1.55) * 1.3
    const floorDrop = (q.settle || 0) * stand * 7
    const bounce = weight * Math.cos(stride * 2) * 2.3
    const typing = q.typing || 0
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
      const behind = yaw > 0 ? k === 1 : k === -1,
        long = fore
          ? (behind ? 54 : 39) + arch * (behind ? 12 : 11)
          : (behind ? -35 : -67) - arch * (behind ? 4.5 : 6)
      const top = fore
        ? neckX * (i === 3 ? 0.75 - 0.25 * reach : 0.75) +
          (i === 2 ? 15 * reach : 0) +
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
              -111 - typing * 7 - (i === 2 ? reach * 33 : reach * 3),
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
      if (fore && q.paws) {
        const xy = q.paws[i - 2]
        legX += (xy[0] / magnify - z) * (1 - stand)
        legY += (xy[1] / magnify + 2) * (1 - stand)
      }
      if (q.fold > 0) {
        // A planted paw crosses the ground plane as the cat turns to sit.
        // Project both endpoints before interpolation so the far hind foot
        // emerges from behind the belly once, without swinging past its mark.
        const fold = q.fold
        const seatedX =
          fore && q.paws ? q.paws[i - 2][0] : (z + rearOffset) * 1.18
        const seatedY =
          fore && q.paws ? q.paws[i - 2][1] : (fore ? -2 : -12) * 1.18
        const standingX = long + diagonal * swing
        const standingY =
          (behind ? -8.2 : fore ? 0 : -0.5) - Math.max(0, diagonal * lift)
        legX = mix(standingX * 1.46, seatedX, fold) / magnify
        legY =
          (mix(standingY * 1.46 - 20, seatedY, fold) + 20 * stand) / magnify
        const sideShoulder = fore ? (behind ? 68 : 37) : behind ? -16 : -64
        const seatedShoulder = fore ? z * 0.99 : z
        shoulders[i][0] =
          mix(sideShoulder * 1.46, seatedShoulder * 1.18, fold) / magnify
      }
      if (q.unfold !== undefined) {
        // On rising, the two diagonals take their weight at different times.
        // Project from the seated contact to the planted left-facing stance.
        const f = q.unfold,
          contact = fore && q.paws ? q.paws[i - 2][0] : (z + rearOffset) * 1.18,
          standing = fore ? (k < 0 ? -66 : -50) : k < 0 ? 39.5 : 73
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
        shoulders[i][0] =
          mix(z * (fore ? 0.99 : 1) * 1.18, sideShoulder * 1.46, f) / magnify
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
        if (fore) {
          legX += k * 2.4 * middle
          const frontView = 1 - phase(side, 0.22, 0.82)
          shoulders[i][0] = mix(shoulders[i][0], legX + k * 5.6, frontView)
          shoulders[i][1] -= 26 * frontView
        }
        const planted = fore ? 0 : -0.5
        legY =
          mix(k < 0 ? -8.2 : planted, k < 0 ? planted : -8.2, f) +
          (fore ? 5.6 : 1.5) * middle
      }
      feet.push([legX, legY])
    }
    const farIndex = yaw > 0 ? 1 : 0,
      nearIndex = 1 - farIndex
    function leg(i, far) {
      limb(
        c,
        p,
        shoulders[i],
        feet[i],
        i < 2
          ? mix(4, yaw * (i === farIndex ? 22 - arch * 5 : 13), stand)
          : mix(
              (i % 2 ? -1 : 1) * (4 + typing * 9) +
                (i === 2 ? reach * 22.5 : 0),
              yaw * 6,
              stand
            ) -
              (i % 2 ? 1 : -1) * elbowSpread,
        i < 2
          ? 12
          : 15 +
              (i === 2 ? 1.7 * reach : 0) +
              1.55 * (1 - stand) * (1 - typing) * (1 - reach),
        far,
        legStand,
        i >= 2 ? typing * phase(-feet[i][1], 16, 67) * (1 - stand) : 0,
        i % 2 ? 1 : -1,
        i >= 2 ? 12 + 10 * typing * (1 - stand) : 12,
        i >= 2
          ? (1 - stand) *
              (1 - typing) *
              (i === 2 ? 1 - reach : 1) *
              (1 - phase(-feet[i][1], 3, 16))
          : 0,
        i === 2 ? reach : 0,
        yaw,
        i < 2
      )
    }
    leg(farIndex, true)
    leg(2 + farIndex, side > 0.6)
    if (stand > 0.12) {
      c.save()
      c.globalAlpha *= 1 - ease((side * stand - 0.84) / 0.14)
      leg(nearIndex, false)
      leg(2 + nearIndex, false)
      c.restore()
    }
    // Interpolate between the profile and the fully seated torso contours.
    // Projecting an already turning torso a second time would flatten its back.
    const folding = q.fold > 0 || q.unfold !== undefined
    const bodyHipX = folding ? hipX + yaw * 26 : hipX
    const bodyHipY = folding ? hipY + stand * 19 : hipY + 21 * tucked
    const bodyNeckX = folding ? neckX - yaw * (43 + arch * 6) : neckX
    const bodyNeckY = folding ? neckY - stand * 79 : neckY
    const bodyWidth = folding ? build * 83 : breadth + 14 * build * tucked
    const left = Math.min(bodyHipX - bodyWidth, bodyNeckX - bodyWidth * 0.62),
      right =
        Math.max(bodyHipX + bodyWidth, bodyNeckX + bodyWidth * 0.62) -
        8 * reach * (1 - stand)
    const bottom = bodyHipY + mix(25 - typing * 1.5, 20, folding ? 0 : stand),
      top = Math.min(bodyNeckY - 14, bodyHipY - 30 - arch * 34)
    const faceDir = yaw > 0 ? 1 : -1,
      blendPose = q.unfold ?? (q.fold > 0 ? 1 - q.fold : stand * side)
    const backArch = q.backArch ?? arch
    const rearTwist =
      q.turnFeet === undefined
        ? 0
        : Math.sin(Math.PI * phase(q.turnFeet, 0.27, 0.94))
    // The haunch rotates behind the shoulders. It narrows in projection
    // above the planted feet and opens again as the cat reaches profile.
    const project = (x0, y0, x1, y1) => {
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
      const seatX =
        x0 +
        low *
          ((x0 - bodyHipX) * (-0.052 + 0.051 * reach) -
            1 -
            1.6 * reach +
            0.5 * typing) +
        (x0 - axis) * upper * (0.057 - 0.095 * reach)
      const seatY = y0 - (5.6 - 2.7 * reach) * flank - (2.8 - 2 * typing) * low
      const y = mix(seatY, y1, blendPose)
      const x = mix(seatX, x1 * faceDir, blendPose)
      const twist = rearTwist * phase(-y, 20, 88)
      return [x + (5 - 0.205 * x) * twist, y]
    }
    const P = (...coordinates) => project(...coordinates).join(' ')
    // Preserve the order of the front, belly, rump and back landmarks throughout the turn.
    const rightX = faceDir > 0 ? right : left,
      leftX = faceDir > 0 ? left : right
    // When an arm extends to the mouse the shoulder follows it, while the
    // chest curves back to the planted hind paw. Anchor the underside to
    // the hip so the torso cannot cover the space behind the elbow.
    const chestEdge = (offset, hipDistance) =>
      mix(
        rightX + faceDir * offset,
        bodyHipX + (faceDir * hipDistance * build) / 0.96,
        reach * (1 - stand)
      )
    const [frontX, frontY] = feet[2 + nearIndex],
      [rearX, rearY] = feet[nearIndex]
    const fore = frontX * faceDir,
      rear = rearX * faceDir
    // As the cat folds, the near rear toes stay joined to the rump. Move the
    // neighbouring control points with the planted foot to retain a round heel.
    const joined = q.fold ? 1 - phase(q.fold, 0.55, 0.97) : 0
    const heelDx =
      (rearX - mix(leftX + 12 * faceDir, rearX, blendPose)) * joined
    const heelDy = (rearY + 8 - mix(bottom + 1, rearY + 8, blendPose)) * joined
    const heel = (x0, y0, x1, y1, influence = 1) => {
      const [x, y] = project(x0, y0, x1, y1)
      return [x + heelDx * influence, y + heelDy * influence]
    }
    const spine = [
      project(leftX, bodyHipY - 24, -71 - arch * 8, -93 + arch * 3),
      project(
        leftX + (2 + 5 * reach) * faceDir,
        bodyHipY - 55,
        -63 - arch * 9,
        -170 - backArch * 6
      ),
      project(
        bodyNeckX - (49 + 8.5 * reach) * faceDir,
        bodyNeckY - 6 - 3 * reach,
        18 - arch * 15,
        -137 - backArch * 53
      ),
      project(
        bodyNeckX - 46 * faceDir,
        bodyNeckY - 32,
        36 + arch * 3,
        -136 - backArch * 13
      )
    ]
    const d = `M${P(bodyNeckX, bodyNeckY - 40, 45, -106)}
 C${P(bodyNeckX + faceDir * 49, bodyNeckY - 40, 71, -108)} ${P(bodyNeckX + faceDir * (47 + 9 * reach), bodyNeckY - 5, 72, -70)} ${P(chestEdge(-3, 98), bodyHipY - 43, 61, -78)}
 Q${P(chestEdge(5, 85), bodyHipY - 5, 72 - arch * 14, -60)} ${P(chestEdge(-4, 72), bodyHipY + 5, fore + 11, frontY - 10)}
 Q${P(chestEdge(-8, 60), bottom - 1, fore + 20, frontY + 8)} ${P(bodyHipX + faceDir * 50, bottom + 4, fore, frontY + 8)}
 Q${P(bodyHipX + faceDir * 39, bottom + 6, fore - 18, frontY + 8)} ${P(bodyHipX + faceDir * 25, bottom + 5, fore - 12, frontY - 5)}
 Q${P(bodyHipX + faceDir * 8, bottom + 7, 18 + arch * 12, -45)} ${P(bodyHipX, bottom + 6, 19 - arch * 3, -64 + arch * 5)}
 Q${P(bodyHipX - 22 * faceDir, bottom + 4, 2 - arch * 17, -64 - arch * 11)} ${P(bodyHipX - 35 * faceDir, bottom + 4, -18 - arch * 10, -70)}
 Q${P(bodyHipX - 40 * faceDir, bottom + 4, -46 - arch * 11, -39)} ${heel(bodyHipX - 45 * faceDir, bottom + 3, rear + 11, rearY - 7)}
 Q${heel(bodyHipX - 49 * faceDir, bottom + 2, rear + 21, rearY + 8)} ${heel(leftX + 12 * faceDir, bottom + 1, rear, rearY + 8)}
 Q${heel(leftX + 9 * faceDir, bottom, rear - 20, rearY + 8)} ${heel(leftX + 7 * faceDir, bottom - 5, rear - 12, rearY - 6)}
 Q${P(leftX - 3 * faceDir, bodyHipY + 4, -71 - arch * 9, -54)} ${spine[0]}
 C${spine[1]} ${spine[2]} ${spine[3]}
 Q${P(bodyNeckX - 24 * faceDir, bodyNeckY - 42, 41, -132 - arch * 12)} ${P(bodyNeckX, bodyNeckY - 40, 45, -106)}Z`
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
        const sock = p.pattern === 'solid' ? p.fur : p.bib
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
            const limit = 18 + 4 * (1 - down)
            const localX = Math.max(
              -limit,
              Math.min(limit, (x - center) * 0.76)
            )
            const opened = 1 - phase(side, 0.52, 0.91)
            const projectedX = mix(
              (u + arch * 3) * k,
              centered + localX,
              opened
            )
            const projectedY = mix(v + arch * 28, centerY, opened)
            return projectedX + ' ' + projectedY
          }
          if (q.unfold !== undefined) {
            // The breast turns behind the weight-bearing foreleg before
            // the shoulders finish rising. Leave the patch under the jaw.
            const turn = phase(stand, 0, 0.43)
            const visible = 1 - 0.88 * turn * down
            const bx = foreCenter + (chestX - foreCenter) * visible
            return P(
              bx + 10 * turn * down,
              mix(y, headY + 48, turn * down),
              u + arch * 3,
              v + arch * 28
            )
          }
          if (q.fold > 0) {
            const lean = -7.5 * Math.sin(q.fold * Math.PI) * down
            return P(chestX + lean, y, u + arch * 3, v + arch * 28)
          }
          return P(chestX, y, u + arch * 3, v + arch * 28)
        }
        const hx = headX,
          hy = headY
        // The chin moves with the face; the lower bib stays over the belly.
        // The upper chest passes behind the raised shoulder at a mouse reach.
        const midX = mix(hipX + neckX * 0.22, hipX - 27, reach)
        path(
          c,
          `M${throat(hx - 52 * k, hy + 22, 60, -145)}
          Q${throat(hx, hy + 13, 87, -149)} ${throat(hx + 52 * k, hy + 22, 89, -122)}
          Q${throat(hx + 62 * k, hy + 47, 92, -97)} ${throat(hx + 27 * k + reach * 21, hy + 55, 80, -81)}
          C${throat(midX + 5 * k + reach * 3, hy + 85, 79, -75)} ${throat(midX + 24 * k + reach * 3, bottom - 78, 73, -75)} ${throat(hipX + (38 - 27 * reach) * k, bottom + 7, 69, -74)}
          L${throat(hipX - (31 + 5 * reach) * k, bottom + 8, 66, -77)}
          C${throat(midX - 11 * k, bottom - 47, 60, -81)} ${throat(midX - 8 * k, hy + 88, 55, -86)} ${throat(hx - 26 * k + reach * 19, hy + 55, 60, -99)}
          Q${throat(hx - 62 * k, hy + 48, 54, -116)} ${throat(hx - 52 * k, hy + 22, 60, -145)}Z`,
          p.bib
        )
        const stripe = p.backStripe || blend(p.fur, p.shadow, 0.53)
        // Seen head-on the flank stripes wrap off the edge of the body.
        // As the cat turns, their roots travel around the rump.
        for (const k of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            const x =
              mix(neckX, hipX, 0.47 + i * 0.18) + k * (58 + 8 * i) * build
            const y = hipY - 88 + i * 25
            const f = (dx, dy) =>
              P(
                x + k * dx,
                y + dy,
                k === faceDir
                  ? 96 + i * 3 + dx * 0.12
                  : -82 - arch * 8 - i * 3 + dx * 0.12,
                -121 + i * 13 + dy
              )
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
            : phase(side, yaw < 0 ? 0.17 : 0.43, yaw < 0 ? 0.71 : 0.94)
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
          for (const i of [nearIndex, 2 + nearIndex]) {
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
        leg(i, i === 2 + farIndex && exposure > 0.58)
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
    // The face is forward of the ears. A glance down moves the eyes
    // across the skull while the ear tips stay close to the neck pivot.
    const gazeDrop = 1 + 5.7 * lookY + 2.6 * Math.abs(lookX)
    c.translate(
      headX - attention * (1.3 + 1.4 * lookX - 1.65 * reach),
      headY + attention * (gazeDrop + reach * (-2 - 8 * lookY + lookX))
    )
    const hs = mix(0.963, 0.84, stand)
    c.scale(hs, hs)
    const look = q.eyeTarget || q.look || [0, 0]
    head(
      c,
      id,
      look[0],
      mix(look[1], -1, q.capsLift || 0),
      q.blink ?? 1,
      reach * 0.022 + yaw * arch * 0.09 - (q.headYaw || 0) * 0.25,
      headYaw,
      arch,
      {
        path: new Path2D(d),
        fromHead: new DOMMatrix().scale(1 / hs).translate(-headX, -headY)
      },
      (1 - typing) * (1 - stand) * 7,
      {
        // Horizontal and vertical axes project separately when the face
        // turns up or down. Both vanish continuously into the handover pose.
        roll:
          attention *
          (lookX * (0.117 - 0.132 * lookY) + reach * (-0.055 + 0.018 * lookX)),
        skew:
          attention *
          (-0.164 * lookX +
            reach *
              (0.09 -
                0.046 * lookX -
                0.049 * Math.abs(lookX) -
                0.0014 * propX)),
        depth: attention * (0.12 * lookY + 0.035 * Math.abs(lookX)),
        attention,
        faceAngle: lookX * (0.59 - reach * 0.13) - propX * reach * 0.0078,
        jaw: attention * reach,
        ears:
          attention *
          (2.2 + 3.1 * Math.abs(lookX) + reach * (0.9 + 1.2 * Math.abs(lookX)))
      }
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
  }
  globalThis.PawRig = { draw, handover }
})()
