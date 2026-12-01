/* One articulated silhouette for all skins. Coordinates are in illustration
   space. Yaw projects lateral and longitudinal offsets onto the drawing plane. */
;(() => {
  const { cats, ink, path, ellipse, head, blend, gradient } = PawArt
  const mix = (a, b, t) => a + (b - a) * t
  const ease = (n) => ((n = Math.max(0, Math.min(1, n))), n * n * (3 - 2 * n))
  const phase = (t, a, b) => ease((t - a) / (b - a))
  function handover(time, center) {
    const enter = phase(time, 0.29, 1.95)
    const faceOff = phase(time, 1.91, 2.8)
    const rise = phase(time, 1.92, 2.76)
    const arch = phase(time, 2.15, 2.81)
    const turn = phase(time, 5.89, 6.41)
    const headTurn = phase(time, 5.93, 6.15)
    const lookOver = phase(time, 1.26, 1.96) * 0.47
    const exit = phase(time, 6.43, 8.42)
    const arrive = phase(time, 8.55, 9.64)
    const sit = phase(time, 9.58, 10.07)
    const left = center - 164,
      right = center + 156
    const settling = phase(time, 8.55, 9.52) * (1 - phase(time, 10.07, 10.32))
    const incomingX =
      mix(mix(mix(-329, left - 82, enter), left, faceOff), center - 8, arrive) +
      sit * 8
    return {
      outgoing: {
        x: mix(mix(center, right - turn * 9, rise), 900, exit),
        stand: rise,
        pivot: 4 * turn * (1 - turn),
        neckDip:
          phase(time, 0, 0.36) * 3.8 * (1 - rise) +
          8 * Math.sin(rise * Math.PI),
        yaw: mix(-rise, 1, turn),
        turnHead: mix(-mix(lookOver, 1, rise), 1, headTurn),
        stride: (rise * 2.5 + exit * 6) * Math.PI,
        arch: arch * (1 - phase(time, 5.87, 6.09)),
        weight: Math.sin(rise * Math.PI) + Math.sin(exit * Math.PI),
        stepScale: 1 + Math.sin(exit * Math.PI) * 0.95
      },
      incoming: {
        x: incomingX,
        settle: settling,
        fold: phase(time, 9.55, 10.09),
        tailTurn: phase(time, 9.59, 10.07),
        stand: 1 - sit,
        yaw: 1 - sit,
        stride: (1 + enter * 5.25 + faceOff * 1.75 + arrive * 2.275) * Math.PI,
        stepScale: 1.6,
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
    if (p.pattern === 'point' || p.pattern === 'solid') return p.fur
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
    reaching = 0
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
      shaft = width - 2.4 * reaching,
      r = (width + 1.15 * reaching) * 0.78
    let d = `M${sx + nx * width} ${sy + ny * width} Q${mx + nx * shaft} ${my + ny * shaft} ${ex + nx * r} ${ey + ny * r} Q${ex + (dx / len) * tipLength} ${ey + (dy / len) * tipLength} ${ex - nx * r} ${ey - ny * r} Q${mx - nx * shaft * 0.8} ${my - ny * shaft * 0.8} ${sx - nx * width} ${sy - ny * width}Z`
    const rounded = 1 - (1 - planted) * (1 - reaching)
    if (rounded > 0) {
      // At the mouse the wrist narrows and ends in a vertical half-circle.
      // Keep its lowest point on the shell while the elbow changes angle.
      const depth = r * (1 + 0.12 * reaching)
      const equator = ey - mix(4, depth - 5.6, reaching)
      const lowerControl = mix(ey + 11, equator + (4 / 3) * depth, reaching)
      const left = mix(ex + nx * r, ex - r, rounded)
      const right = mix(ex - nx * r, ex + r, rounded)
      const ly = mix(ey + ny * r, equator, rounded)
      const ry = mix(ey - ny * r, equator, rounded)
      const cx = ex + (dx / len) * tipLength
      const cy = ey + (dy / len) * tipLength
      const cap = (from, control, flat) =>
        mix(mix(from, control, 2 / 3), flat, rounded)
      d = `M${sx + nx * width} ${sy + ny * width} Q${mx + nx * shaft} ${my + ny * shaft} ${left} ${ly}
        C${cap(ex + nx * r, cx, ex - r)} ${cap(ey + ny * r, cy, lowerControl)} ${cap(ex - nx * r, cx, ex + r)} ${cap(ey - ny * r, cy, lowerControl)} ${right} ${ry}
        Q${mx - nx * shaft * 0.8} ${my - ny * shaft * 0.8} ${sx - nx * width} ${sy - ny * width}Z`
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
    const solidReach = p.pattern === 'solid' ? reaching : 0
    const skin = blend(p.fur, p.shadow, far ? 0.3 : 0.23 * solidReach)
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
            : blend(p.fur, p.shadow, 1 - 0.77 * solidReach)
          : skin
      ]
    ])
    path(c, d, fill)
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
        [p.pattern === 'solid' ? 0.88 - stand * 0.36 : 0.52, edge],
        [1, edge]
      ]),
      p.pattern === 'solid' ? 1.25 + (1 - stand) * 0.65 : 1.25
    )
    clipped(c, d, () => {
      if (!far && p.pattern === 'tabby')
        for (const f of [0.45, 0.64]) {
          const x = mix(sx, ex, f),
            y = mix(sy, ey, f)
          path(
            c,
            `M${x + nx * 21} ${y + ny * 21} Q${x} ${y + 5} ${x - nx * 12} ${y - ny * 12}`,
            null,
            p.shadow,
            4
          )
        }
      const sock =
        p.pattern === 'point' ? p.shadow : p.pattern === 'solid' ? p.fur : p.bib
      if (!far && p.pattern === 'point') {
        const tip = gradient(
          c,
          sx,
          sy,
          sx - direction * 15 * curl,
          ey + 4 * curl,
          [
            [0, transparent(blend(p.shadow, p.shadow, 0))],
            [0.2, transparent(blend(p.shadow, p.shadow, 0))],
            [0.6, pointTone(p, 0.54 - 0.32 * stand - 0.08 * curl)],
            [0.92, pointTone(p, 1 - 0.48 * stand)],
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
    if (stand > 0.55) {
      c.save()
      c.globalAlpha *= ease((stand - 0.55) / 0.45)
      const foot =
        p.pattern === 'point' ? p.shadow : p.pattern === 'tabby' ? p.bib : skin
      const pad = far
        ? p.pattern === 'point'
          ? blend(p.shadow, p.fur, 0.16)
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
    if (p.pattern === 'point') {
      path(
        c,
        contour,
        null,
        gradient(c, 0, sy, 0, ey, [
          [0, 'rgba(0,0,0,0)'],
          [0.18, 'rgba(0,0,0,0)'],
          [0.66, pointTone(p, 0.63)],
          [1, pointTone(p, 0.97)]
        ]),
        1.3
      )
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
    const tailSide = q.fold > 0 ? 1 - q.tailTurn : stand * side,
      tailDir = q.fold > 0 ? -1 : -yaw,
      tx = mix(54, q.fold > 0 ? -56 : hipX - yaw * 30, tailSide),
      ty = mix(hipY - 10, -80 - arch * 16, tailSide)
    const tailTime = q.tailTime ?? t,
      seatedSwing =
        Math.sin(tailTime * 2.355 - 1.47) * 4.23 * ease(tailTime / 1.32),
      standingSwing = Math.sin(t * 2.28 - 0.98) * 4.1 + Math.sin(t * 1.04) * 0.4
    const sway = Math.sin(t * 1.28 + 0.16 * Math.sin(t * 0.72)),
      endX = mix(
        151,
        (q.fold > 0 ? -26 : hipX) + tailDir * 34 + sway * 1.5 + arch * 3.5,
        tailSide
      ),
      endY = mix(
        -91.2 + seatedSwing + (q.settle || 0) * 9,
        -190 - arch * 25 + standingSwing,
        tailSide
      )
    const t1x =
        mix(tx + 68, tx + tailDir * 43, tailSide) +
        Math.sin(t * 1.28 - 0.8) * 2.8,
      t1y = mix(ty + 12, ty - 34, tailSide)
    const t2x = mix(endX - 58, endX + tailDir * 38, tailSide),
      t2y = mix(endY - 2, endY + 12, tailSide)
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
      const curve = new Path2D(tail)
      c.strokeStyle = p.shadow
      c.lineWidth = p.tufts ? 23 : 18
      c.lineCap = 'butt'
      c.setLineDash([13, 19])
      c.lineDashOffset = 6
      c.stroke(curve)
      c.restore()
    }
    const stepWeight = weight * (q.stepScale || 1)
    const feet = [],
      shoulders = []
    for (let i = 0; i < 4; i++) {
      const fore = i >= 2,
        k = i % 2 ? 1 : -1,
        z = k * (fore ? 39 : 54) * build,
        projectedZ = z * front * (1 - stand * (fore ? 0.55 : 0.42))
      const a = stride + (i === 1 || i === 2 ? Math.PI : 0)
      const behind = yaw >= 0 ? k === 1 : k === -1,
        long = fore
          ? (behind ? 54 : 39) + arch * (behind ? 12 : 11)
          : (behind ? -35 : -67) - arch * (behind ? 4.5 : 6)
      const top = fore
        ? neckX * (i === 3 ? 0.75 - 0.25 * reach : 0.75) +
          (i === 2 ? 18 * reach : 0) +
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
      const rearOffset = fore ? 0 : k * 2.4 - 2.4
      let legX = mix(
        z + rearOffset,
        projectedZ + long * yaw + Math.sin(a) * 14 * stepWeight * yaw,
        stand
      )
      let legY =
        mix(fore ? -2 : -12, behind ? -7 : 0, stand) -
        Math.max(0, Math.cos(a)) * 12 * stepWeight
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
        const standingX = long + Math.sin(a) * 14 * stepWeight
        const standingY =
          (behind ? -7 : 0) - Math.max(0, Math.cos(a)) * 12 * stepWeight
        legX = mix(standingX * 1.46, seatedX, fold) / magnify
        legY =
          (mix(standingY * 1.46 - 20, seatedY, fold) + 20 * stand) / magnify
        const sideShoulder = fore ? (behind ? 68 : 37) : behind ? -16 : -64
        const seatedShoulder = fore ? z * 0.99 : z
        shoulders[i][0] =
          mix(sideShoulder * 1.46, seatedShoulder * 1.18, fold) / magnify
      }
      feet.push([legX, legY])
    }
    const farIndex = yaw >= 0 ? 1 : 0,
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
              (i % 2 ? -1 : 1) * (4 + typing * 9) + (i === 2 ? reach * 28 : 0),
              yaw * 6,
              stand
            ),
        i < 2
          ? 12
          : 15 +
              (i === 2 ? 1.7 * reach : 0) +
              1.55 * (1 - stand) * (1 - typing) * (1 - reach),
        far,
        stand,
        i >= 2 ? typing * phase(-feet[i][1], 16, 67) * (1 - stand) : 0,
        i % 2 ? 1 : -1,
        i >= 2 ? 12 + 10 * typing * (1 - stand) : 12,
        i >= 2
          ? (1 - stand) *
              (1 - typing) *
              (1 - reach) *
              (1 - phase(-feet[i][1], 3, 16))
          : 0,
        i === 2 ? reach : 0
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
    const folding = q.fold > 0
    const bodyHipX = folding ? hipX + yaw * 26 : hipX
    const bodyHipY = folding ? hipY + stand * 19 : hipY
    const bodyNeckX = folding ? neckX - yaw * (43 + arch * 6) : neckX
    const bodyNeckY = folding ? neckY - stand * 79 : neckY
    const bodyWidth = folding ? build * 83 : breadth
    const left = Math.min(bodyHipX - bodyWidth, bodyNeckX - bodyWidth * 0.62),
      right = Math.max(bodyHipX + bodyWidth, bodyNeckX + bodyWidth * 0.62)
    const bottom = bodyHipY + mix(25 - typing * 1.5, 20, folding ? 0 : stand),
      top = Math.min(bodyNeckY - 14, bodyHipY - 30 - arch * 34)
    const faceDir = yaw < 0 ? -1 : 1,
      blendPose = q.fold > 0 ? 1 - q.fold : stand * side
    const P = (x0, y0, x1, y1) =>
      mix(x0, x1 * faceDir, blendPose) + ' ' + mix(y0, y1, blendPose)
    // Preserve the order of the front, belly, rump and back landmarks throughout the turn.
    const rightX = faceDir > 0 ? right : left,
      leftX = faceDir > 0 ? left : right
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
    const heel = (x0, y0, x1, y1, influence = 1) =>
      mix(x0, x1 * faceDir, blendPose) +
      heelDx * influence +
      ' ' +
      (mix(y0, y1, blendPose) + heelDy * influence)
    const d = `M${P(bodyNeckX, bodyNeckY - 40, 45, -106)}
 C${P(bodyNeckX + faceDir * 49, bodyNeckY - 40, 71, -108)} ${P(bodyNeckX + faceDir * 47, bodyNeckY - 5, 72, -70)} ${P(rightX - 3 * faceDir, bodyHipY - 43, 61, -78)}
 Q${P(rightX + faceDir * 5, bodyHipY - 5, 72 - arch * 14, -60)} ${P(rightX - 4 * faceDir, bodyHipY + 5, fore + 11, frontY - 10)}
 Q${P(rightX - 8 * faceDir, bottom - 1, fore + 20, frontY + 8)} ${P(bodyHipX + faceDir * 50, bottom + 4, fore, frontY + 8)}
 Q${P(bodyHipX + faceDir * 39, bottom + 6, fore - 18, frontY + 8)} ${P(bodyHipX + faceDir * 25, bottom + 5, fore - 12, frontY - 5)}
 Q${P(bodyHipX + faceDir * 8, bottom + 7, 18 + arch * 12, -45)} ${P(bodyHipX, bottom + 6, 19 - arch * 3, -64 + arch * 5)}
 Q${P(bodyHipX - 22 * faceDir, bottom + 4, 2 - arch * 17, -64 - arch * 11)} ${P(bodyHipX - 35 * faceDir, bottom + 4, -18 - arch * 10, -70)}
 Q${P(bodyHipX - 40 * faceDir, bottom + 4, -46 - arch * 11, -39)} ${heel(bodyHipX - 45 * faceDir, bottom + 3, rear + 11, rearY - 7)}
 Q${heel(bodyHipX - 49 * faceDir, bottom + 2, rear + 21, rearY + 8)} ${heel(leftX + 12 * faceDir, bottom + 1, rear, rearY + 8)}
 Q${heel(leftX + 9 * faceDir, bottom, rear - 20, rearY + 8)} ${heel(leftX + 7 * faceDir, bottom - 5, rear - 12, rearY - 6)}
 Q${P(leftX - 3 * faceDir, bodyHipY + 4, -71 - arch * 9, -54)} ${P(leftX, bodyHipY - 24, -71 - arch * 8, -93 + arch * 3)}
 C${P(leftX + 2 * faceDir, bodyHipY - 55, -63 - arch * 9, -170 - arch * 6)} ${P(bodyNeckX - 49 * faceDir, bodyNeckY - 6, 18 - arch * 15, -137 - arch * 53)} ${P(bodyNeckX - 46 * faceDir, bodyNeckY - 32, 36 + arch * 3, -136 - arch * 13)}
 Q${P(bodyNeckX - 24 * faceDir, bodyNeckY - 42, 41, -132 - arch * 12)} ${P(bodyNeckX, bodyNeckY - 40, 45, -106)}Z`
    const edge = blend(
      p.fur,
      p.pattern === 'solid' ? '#938b85' : p.shadow,
      p.pattern === 'solid' ? blendPose * 0.29 : 0.61
    )
    shape(c, d, coat(c, p, top, bottom), edge)
    if (arch * side > 0) {
      // The short hairs on the crest rise with the back as the cats square off.
      c.save()
      c.scale(faceDir, 1)
      c.globalAlpha *= arch * side
      const crestY = -144 - arch * 27
      c.translate(-8, crestY + 2)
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
      if (blendPose && p.pattern !== 'solid') {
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
      if (p.pattern !== 'solid' && p.pattern !== 'point') {
        const end = hipX + yaw * 15,
          margin = 33 * p.build
        path(
          c,
          `M${bx - margin - 3} ${neckY - 21} Q${bx + 4} ${neckY - 28} ${bx + margin} ${neckY - 12} C${bx + margin - 6} ${neckY + 18} ${end + 15} ${hipY - 29} ${end + 19} ${bottom + 8} L${end - 22} ${bottom + 9} C${end - 11} ${hipY - 17} ${bx - margin + 9} ${neckY + 25} ${bx - margin - 3} ${neckY - 21}Z`,
          p.bib
        )
      }
      if (p.pattern === 'tabby') {
        for (const k of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const edge = k < 0 ? left : right,
              xx = mix(hipX, edge, mix(0.78 + i * 0.075, 1, stand)),
              yy = hipY - mix(89 - i * 26, 24 - i * 15, stand)
            path(
              c,
              `M${xx - k * 4} ${yy} Q${xx - k * 10} ${yy + 4} ${xx - k * 24} ${yy + 1} Q${xx - k * 15} ${yy + 10} ${xx} ${yy + 10}Z`,
              p.shadow,
              null
            )
          }
      }
    })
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
    c.save()
    if (q.pivot) {
      c.save()
      c.globalAlpha *= ease(q.pivot) * (1 - ease((side - 0.45) / 0.4))
      leg(nearIndex, false)
      leg(2 + nearIndex, false)
      c.restore()
    }
    const seatedLegs = 1 - ease((stand - 0.15) / 0.75)
    // Only the rounded toes of the rear paws project beyond the seated haunches.
    c.save()
    c.beginPath()
    c.globalAlpha *= seatedLegs
    c.rect(-160, -21, 320, 50)
    c.clip()
    for (const i of [nearIndex, farIndex]) {
      const [fx, fy] = feet[i]
      const color =
        p.pattern === 'point' ? p.shadow : p.pattern === 'solid' ? p.fur : p.bib
      ellipse(
        c,
        fx,
        fy,
        12.3,
        8.9,
        gradient(c, fx, fy - 8.7, fx, fy + 4, [
          [0, p.pattern === 'point' ? p.fur : blend(p.fur, p.shadow, 0.22)],
          [
            0.38,
            p.pattern === 'point'
              ? pointTone(p, 0.55)
              : blend(p.fur, p.bib, 0.38)
          ],
          [1, color]
        ]),
        p.pattern === 'point'
          ? gradient(c, fx, fy - 9, fx, fy + 8, [
              [0, 'rgba(0,0,0,0)'],
              [0.45, 'rgba(0,0,0,0)'],
              [1, pointTone(p, 0.95)]
            ])
          : blend(p.fur, p.shadow, 0.45),
        0.65
      )
    }
    c.restore()
    c.globalAlpha *= q.fold ? phase(q.fold, 0, 0.44) : seatedLegs
    if (side < 0.7) {
      c.save()
      c.globalAlpha *= 1 - ease((side - 0.4) / 0.3)
      leg(2 + farIndex, false)
      c.restore()
    }
    leg(2 + nearIndex, false)
    c.restore()
    c.save()
    c.translate(headX, headY)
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
      (1 - typing) * (1 - stand) * 7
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
