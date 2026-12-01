/* One articulated silhouette for all skins. Coordinates are in illustration
   space. Yaw projects lateral and longitudinal offsets onto the drawing plane. */
;(() => {
  const { cats, ink, path, ellipse, head, blend, gradient } = PawArt
  const mix = (a, b, t) => a + (b - a) * t
  const ease = (n) => ((n = Math.max(0, Math.min(1, n))), n * n * (3 - 2 * n))
  const phase = (t, a, b) => ease((t - a) / (b - a))
  function handover(time, center) {
    const enter = phase(time, 0.18, 2.18),
      rise = phase(time, 2.03, 2.66)
    const exit = phase(time, 6.32, 8.08),
      arrive = phase(time, 8.43, 9.64),
      sit = phase(time, 9.49, 10.1)
    const brace = phase(time, 2.36, 2.86) * (1 - phase(time, 5.96, 6.23))
    const left = center - 158,
      right = center + 158
    return {
      outgoing: {
        x: mix(mix(center, right, rise), 880, exit),
        stand: rise,
        yaw: mix(-rise, 1, phase(time, 5.98, 6.4)),
        stride: (rise * 2.5 + exit * 6) * Math.PI,
        arch: brace,
        weight: Math.sin(rise * Math.PI) + Math.sin(exit * Math.PI)
      },
      incoming: {
        x: mix(mix(-264, left, enter), center, arrive),
        stand: 1 - sit,
        yaw: 1 - sit,
        stride: (enter * 6 + arrive * 2.6) * Math.PI,
        arch: brace,
        weight: Math.sin(enter * Math.PI) + Math.sin(arrive * Math.PI)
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
  function limb(c, p, start, end, bend, width, far, stand) {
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
    const d = `M${sx + nx * width} ${sy + ny * width} Q${mx + nx * width} ${my + ny * width} ${ex + nx * r} ${ey + ny * r} Q${ex + (dx / len) * 12} ${ey + (dy / len) * 12} ${ex - nx * r} ${ey - ny * r} Q${mx - nx * width * 0.8} ${my - ny * width * 0.8} ${sx - nx * width} ${sy - ny * width}Z`
    const skin = blend(p.fur, p.shadow, far ? 0.3 : 0)
    const transparent = (color) =>
      color.replace('rgb(', 'rgba(').replace(')', ',0)')
    const fill = gradient(c, sx, sy, ex, ey, [
      [0, stand > 0.85 ? skin : transparent(skin)],
      [0.15, skin],
      [
        1,
        p.pattern === 'solid' || (far && p.pattern === 'point')
          ? p.shadow
          : skin
      ]
    ])
    path(c, d, fill)
    const contour = d.slice(0, -1),
      edge =
        p.pattern === 'solid'
          ? blend(p.fur, '#b4a9a1', 0.32)
          : blend(p.fur, p.shadow, 0.42)
    path(
      c,
      contour,
      null,
      gradient(c, sx, sy, ex, ey, [
        [0, transparent(edge)],
        [0.26, transparent(edge)],
        [0.52, edge],
        [1, edge]
      ]),
      1.25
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
        ? blend(p.pattern === 'point' ? p.shadow : p.fur, p.shadow, 0.2)
        : foot
      PawArt.round(
        c,
        ex - width * 0.86,
        ey - 4,
        width * 1.72,
        12,
        5.5,
        pad,
        blend(p.fur, p.shadow, 0.47),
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
    const hipX = -yaw * 26 - reach * 9,
      neckX = yaw * (43 + arch * 6) - reach * 52,
      hipY = mix(-38, -57, stand) + bounce,
      neckY = mix(-175, -96, stand) + breathe + bounce - arch * 7 + typing * 6
    const headX = neckX + yaw * (10 + 7 * arch) - reach * 12,
      headY =
        neckY +
        mix(-60.8, -24, stand) +
        arch * 19 +
        typing * 16 -
        (q.caps ? 7 : 0)
    const breadth = build * (mix(83, 48, stand) + side * 6)
    c.save()
    c.translate(x, ground - stand * 18)
    const magnify = mix(1.18, 1.46, stand)
    c.scale(magnify, magnify)
    // Tail originates at the rump in every pose; its raised tip leads the arch.
    const tailDir = -yaw,
      tx = mix(54, hipX - yaw * 30, stand),
      ty = mix(hipY + 8, -80 - arch * 16, stand)
    const sway = Math.sin(t * 1.28 + 0.16 * Math.sin(t * 0.72)),
      endX = mix(144, hipX + tailDir * 48, stand) + sway * 4.8,
      endY =
        mix(-98, -176 - arch * 25, stand) +
        (Math.sin(t * 1.28 + 0.44) * 4.8 + Math.sin(t * 2.35 + 0.9) * 1.7)
    const t1x =
        mix(tx + 68, tx + tailDir * 43, stand) + Math.sin(t * 1.28 - 0.8) * 2.8,
      t1y = mix(ty + 19, ty - 29, stand)
    const t2x = mix(endX - 43, endX + tailDir * 48, stand),
      t2y = mix(endY - 2, endY + 12, stand)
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
    const feet = [],
      shoulders = []
    for (let i = 0; i < 4; i++) {
      const fore = i >= 2,
        k = i % 2 ? 1 : -1,
        depth = fore ? 1 : -1,
        z = k * (fore ? 39 : 54) * build
      const a = stride + (i === 1 || i === 2 ? Math.PI : 0)
      const behind = yaw >= 0 ? k === 1 : k === -1,
        long = fore ? (behind ? 55 : 38) : behind ? -39 : -67
      const top = fore
        ? neckX * 0.75 + z * front * 0.87 + yaw * (5 + stand * 13)
        : hipX + z * front
      shoulders.push([
        mix(
          top,
          (fore ? (behind ? 50 : 34) : behind ? -35 : -61) * yaw,
          side * stand
        ),
        fore ? mix(-97, neckY + 18, stand) : hipY - stand * 19
      ])
      let legX = mix(
        z,
        z * front + long * yaw + Math.sin(a) * 14 * weight * yaw,
        stand
      )
      let legY =
        mix(fore ? -2 : -10, behind ? -7 : 0, stand) -
        Math.max(0, Math.cos(a)) * 12 * weight
      if (fore && q.paws) {
        const xy = q.paws[i - 2]
        legX = mix(legX, xy[0] / magnify, 1 - stand)
        legY = mix(legY, xy[1] / magnify, 1 - stand)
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
          ? mix(4, -yaw * 19, stand)
          : mix((i % 2 ? -1 : 1) * (4 + typing * 18), yaw * 6, stand),
        i < 2 ? 12 : 15,
        far,
        stand
      )
    }
    leg(farIndex, true)
    leg(2 + farIndex, side > 0.6)
    if (stand > 0.12) {
      c.save()
      c.globalAlpha *= 1 - ease((side * stand - 0.55) / 0.4)
      leg(nearIndex, false)
      leg(2 + nearIndex, false)
      c.restore()
    }
    const left = Math.min(hipX - breadth, neckX - breadth * 0.62),
      right = Math.max(hipX + breadth, neckX + breadth * 0.62)
    const bottom = hipY + mix(32, 20, stand),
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
 C${P(neckX + faceDir * 49, neckY - 40, 71, -108)} ${P(neckX + faceDir * 47, neckY - 5, 72, -70)} ${P(rightX - 3 * faceDir, hipY - 43, 51, -70)}
 Q${P(rightX + faceDir * 5, hipY - 5, 48, -45)} ${P(rightX - 4 * faceDir, hipY + 5, fore + 12, frontY - 7)}
 Q${P(rightX - 8 * faceDir, bottom - 1, fore + 16, frontY + 8)} ${P(hipX + faceDir * 50, bottom + 4, fore, frontY + 8)}
 Q${P(hipX + faceDir * 39, bottom + 6, fore - 14, frontY + 8)} ${P(hipX + faceDir * 25, bottom + 5, fore - 12, frontY - 5)}
 Q${P(hipX + faceDir * 8, bottom + 7, 19, -31)} ${P(hipX, bottom + 6, 11, -50)}
 Q${P(hipX - 22 * faceDir, bottom + 4, -15, -65)} ${P(hipX - 35 * faceDir, bottom + 4, -33, -61)}
 Q${P(hipX - 40 * faceDir, bottom + 4, -54, -45)} ${P(hipX - 45 * faceDir, bottom + 3, rear + 11, rearY - 7)}
 Q${P(hipX - 49 * faceDir, bottom + 2, rear + 17, rearY + 8)} ${P(leftX + 12 * faceDir, bottom + 1, rear, rearY + 8)}
 Q${P(leftX + 9 * faceDir, bottom, rear - 17, rearY + 8)} ${P(leftX + 7 * faceDir, bottom - 5, rear - 12, rearY - 6)}
 Q${P(leftX - 3 * faceDir, hipY + 4, -74, -46)} ${P(leftX, hipY - 24, -75, -76)}
 C${P(leftX + 2 * faceDir, hipY - 55, -74, -117 - arch * 48)} ${P(neckX - 49 * faceDir, neckY - 6, -45, -120 - arch * 61)} ${P(neckX - 46 * faceDir, neckY - 32, -12, -118 - arch * 42)}
 Q${P(neckX - 24 * faceDir, neckY - 42, 18, -119 - arch * 20)} ${P(neckX, neckY - 40, 45, -106)}Z`
    shape(c, d, coat(c, p, top, bottom), blend(p.fur, p.shadow, 0.61))
    clipped(c, d, () => {
      if (blendPose && p.pattern !== 'solid') {
        c.save()
        c.globalAlpha *= blendPose
        const color = p.pattern === 'point' ? p.shadow : p.bib
        c.fillStyle = gradient(c, 0, -58, 0, 5, [
          [
            0,
            blend(p.fur, p.fur, 0).replace('rgb(', 'rgba(').replace(')', ',0)')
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
    const look = q.look || [0, 0]
    head(
      c,
      id,
      look[0],
      look[1],
      q.blink ?? 1,
      reach * -0.085 + yaw * arch * 0.24,
      yaw,
      arch,
      {
        path: new Path2D(d),
        fromHead: new DOMMatrix().scale(1 / hs).translate(-headX, -headY)
      }
    )
    c.restore()
    c.restore()
  }
  globalThis.PawRig = { draw, handover }
})()
