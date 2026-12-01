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
    tipLength = 12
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
      r = width * 0.78
    let d = `M${sx + nx * width} ${sy + ny * width} Q${mx + nx * width} ${my + ny * width} ${ex + nx * r} ${ey + ny * r} Q${ex + (dx / len) * tipLength} ${ey + (dy / len) * tipLength} ${ex - nx * r} ${ey - ny * r} Q${mx - nx * width * 0.8} ${my - ny * width * 0.8} ${sx - nx * width} ${sy - ny * width}Z`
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
      d = `M${point(a, sx + k * width, sy)}
       Q${point(mid(a, b), sx + k * 23, sy + 12)} ${point(mid(mid(a, b), mid(b, e)), ex + k * 32, ey)}
       Q${point(mid(b, e), ex + k * 31, ey + 19)} ${point(e, ex + k * 10, ey + 16)}
       Q${point([ex + (dx / len) * tipLength, ey + (dy / len) * tipLength], ex - k * 15, ey + 13)} ${point(f, ex - k * 11, ey - 4)}
       Q${point(mid(f, g), ex - k * 10, ey - 16)} ${point(mid(mid(f, g), mid(g, h)), ex + k * 8, ey - 10)}
       Q${point(mid(g, h), sx - k * width, sy + 24)} ${point(h, sx - k * width, sy)}Z`
    }
    const skin = blend(p.fur, p.shadow, far ? 0.3 : 0)
    const transparent = (color) =>
      color.replace('rgb(', 'rgba(').replace(')', ',0)')
    const fill = gradient(c, sx, sy, ex, ey, [
      [0, stand > 0.85 ? skin : transparent(skin)],
      [0.15, skin],
      [
        1,
        p.pattern === 'solid' || (far && p.pattern === 'point')
          ? far && p.pattern === 'point'
            ? blend(p.shadow, p.fur, stand * 0.16)
            : p.shadow
          : skin
      ]
    ])
    path(c, d, fill)
    const contour = d.slice(0, -1),
      edge =
        p.pattern === 'solid'
          ? blend(p.fur, '#eeeae2', 0.93 - stand * 0.62)
          : blend(p.fur, p.shadow, 0.42)
    path(
      c,
      contour,
      null,
      gradient(c, sx, sy, ex, ey, [
        [0, transparent(edge)],
        [0.22, transparent(edge)],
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
        const tip = gradient(c, sx, sy, ex, ey, [
          [0, transparent(blend(p.shadow, p.shadow, 0))],
          [0.14, transparent(blend(p.shadow, p.shadow, 0))],
          [0.89, p.shadow],
          [1, p.shadow]
        ])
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
      if (!(p.pattern === 'point' && !far))
        ellipse(
          c,
          ex,
          ey + 2,
          width * 1.3,
          10,
          far ? blend(sock, p.shadow, 0.35) : sock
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
          ? blend(p.shadow, p.fur, 0.28)
          : blend(p.fur, p.shadow, 0.47),
        0.85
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
        reach * 12 -
        (q.turnHead !== undefined
          ? (headYaw - yaw) * 32 * (q.turnInfluence ?? 1)
          : 0),
      headY =
        neckY +
        mix(-60.8, -24, stand) +
        arch * 37 +
        stand * (2.5 + arch * 2.7 + 10 * (q.pivot || 0)) +
        (q.neckDip || 0) +
        typing * 31 +
        (q.look?.[1] || 0) * (q.headYaw !== undefined ? 3.2 : 0) -
        (q.capsLift || 0) * 12 +
        (q.settle || 0) * 6
    const breadth = build * (mix(83, 48, stand) + side * 6)
    c.save()
    c.translate(x, ground - stand * 20)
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
    const tailSide = stand * side,
      tailDir = -yaw,
      tx = mix(54, hipX - yaw * 30, tailSide),
      ty = mix(hipY - 10, -80 - arch * 16, tailSide)
    const tailTime = q.tailTime ?? t,
      seatedSwing =
        Math.sin(tailTime * 2.355 - 1.47) * 4.23 * ease(tailTime / 1.32),
      standingSwing = Math.sin(t * 2.28 - 0.98) * 4.1 + Math.sin(t * 1.04) * 0.4
    const sway = Math.sin(t * 1.28 + 0.16 * Math.sin(t * 0.72)),
      endX = mix(151, hipX + tailDir * 34 + sway * 1.5 + arch * 3.5, tailSide),
      endY = mix(
        -91.2 + seatedSwing,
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
        ? neckX * (i === 3 ? 0.75 - reach * 0.57 : 0.75) +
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
              -111 - typing * 9 - (i === 2 ? reach * 59 : reach * 3),
              neckY + 18,
              stand
            )
          : hipY - stand * 20
      ])
      let legX = mix(
        z,
        projectedZ + long * yaw + Math.sin(a) * 14 * stepWeight * yaw,
        stand
      )
      let legY =
        mix(fore ? -2 : -10, behind ? -7 : 0, stand) -
        Math.max(0, Math.cos(a)) * 12 * stepWeight
      if (fore && q.paws) {
        const xy = q.paws[i - 2]
        legX += (xy[0] / magnify - z) * (1 - stand)
        legY += (xy[1] / magnify + 2) * (1 - stand)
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
          : mix((i % 2 ? -1 : 1) * (4 + typing * 18), yaw * 6, stand),
        i < 2 ? 12 : 15,
        far,
        stand,
        i >= 2 ? typing * phase(-feet[i][1], 16, 67) * (1 - stand) : 0,
        i % 2 ? 1 : -1,
        i >= 2 ? 12 + 10 * typing * (1 - stand) : 12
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
    const left = Math.min(hipX - breadth, neckX - breadth * 0.62),
      right = Math.max(hipX + breadth, neckX + breadth * 0.62)
    const bottom = hipY + mix(25 - typing * 1.5, 20, stand),
      top = Math.min(neckY - 14, hipY - 30 - arch * 34)
    const faceDir = yaw < 0 ? -1 : 1,
      blendPose = stand * side
    const P = (x0, y0, x1, y1) =>
      mix(x0, x1 * faceDir, blendPose) + ' ' + mix(y0, y1, blendPose)
    // Preserve the order of the front, belly, rump and back landmarks throughout the turn.
    const rightX = faceDir > 0 ? right : left,
      leftX = faceDir > 0 ? left : right
    const [frontX, frontY] = feet[2 + nearIndex],
      [rearX, rearY] = feet[nearIndex]
    const fore = frontX * faceDir,
      rear = rearX * faceDir
    const d = `M${P(neckX, neckY - 40, 45, -106)}
 C${P(neckX + faceDir * 49, neckY - 40, 71, -108)} ${P(neckX + faceDir * 47, neckY - 5, 72, -70)} ${P(rightX - 3 * faceDir, hipY - 43, 61, -78)}
 Q${P(rightX + faceDir * 5, hipY - 5, 72 - arch * 14, -60)} ${P(rightX - 4 * faceDir, hipY + 5, fore + 11, frontY - 10)}
 Q${P(rightX - 8 * faceDir, bottom - 1, fore + 20, frontY + 8)} ${P(hipX + faceDir * 50, bottom + 4, fore, frontY + 8)}
 Q${P(hipX + faceDir * 39, bottom + 6, fore - 18, frontY + 8)} ${P(hipX + faceDir * 25, bottom + 5, fore - 12, frontY - 5)}
 Q${P(hipX + faceDir * 8, bottom + 7, 18 + arch * 12, -45)} ${P(hipX, bottom + 6, 19 - arch * 3, -64 + arch * 5)}
 Q${P(hipX - 22 * faceDir, bottom + 4, 2 - arch * 17, -64 - arch * 11)} ${P(hipX - 35 * faceDir, bottom + 4, -18 - arch * 10, -70)}
 Q${P(hipX - 40 * faceDir, bottom + 4, -46 - arch * 11, -39)} ${P(hipX - 45 * faceDir, bottom + 3, rear + 11, rearY - 7)}
 Q${P(hipX - 49 * faceDir, bottom + 2, rear + 21, rearY + 8)} ${P(leftX + 12 * faceDir, bottom + 1, rear, rearY + 8)}
 Q${P(leftX + 9 * faceDir, bottom, rear - 20, rearY + 8)} ${P(leftX + 7 * faceDir, bottom - 5, rear - 12, rearY - 6)}
 Q${P(leftX - 3 * faceDir, hipY + 4, -71 - arch * 9, -54)} ${P(leftX, hipY - 24, -71 - arch * 8, -93 + arch * 3)}
 C${P(leftX + 2 * faceDir, hipY - 55, -63 - arch * 9, -170 - arch * 6)} ${P(neckX - 49 * faceDir, neckY - 6, 18 - arch * 15, -137 - arch * 53)} ${P(neckX - 46 * faceDir, neckY - 32, 36 + arch * 3, -136 - arch * 13)}
 Q${P(neckX - 24 * faceDir, neckY - 42, 41, -132 - arch * 12)} ${P(neckX, neckY - 40, 45, -106)}Z`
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
        const color =
          p.pattern === 'point' ? blend(p.shadow, p.fur, 0.33) : p.bib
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
    c.save()
    if (q.pivot) {
      c.save()
      c.globalAlpha *= ease(q.pivot) * (1 - ease((side - 0.45) / 0.4))
      leg(nearIndex, false)
      leg(2 + nearIndex, false)
      c.restore()
    }
    c.globalAlpha *= 1 - ease((stand - 0.15) / 0.75)
    // Only the rounded toes of the rear paws project beyond the seated haunches.
    c.save()
    c.beginPath()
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
        11.4,
        8.5,
        gradient(c, fx, fy - 8, fx, fy + 5, [
          [0, blend(p.fur, p.shadow, 0.22)],
          [
            0.38,
            blend(
              p.fur,
              p.pattern === 'point' ? p.shadow : p.bib,
              p.pattern === 'point' ? 0.13 : 0.38
            )
          ],
          [1, color]
        ]),
        blend(p.fur, p.shadow, 0.45),
        0.65
      )
    }
    c.restore()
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
