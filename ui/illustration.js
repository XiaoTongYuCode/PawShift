;(() => {
  const { cats } = PawSkins
  const ink = '#413b37'
  function path(c, d, fill, stroke = null, width = 1) {
    const p = typeof d === 'string' ? new Path2D(d) : d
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
  const colorValues = new Map()
  function channels(hex) {
    let value = colorValues.get(hex)
    if (value === undefined) {
      value = Number.parseInt(hex.slice(1), 16)
      if (colorValues.size >= 256) colorValues.clear()
      colorValues.set(hex, value)
    }
    return value
  }
  function blend(a, b, t) {
    // Some layered shadows are already CSS rgb() colors. Preserve their existing handling.
    if (a[0] !== '#' || b[0] !== '#') {
      const channel = i => Math.round(parseInt(a.slice(i,i+2),16)*(1-t) + parseInt(b.slice(i,i+2),16)*t)
      return 'rgb(' + [1,3,5].map(channel).join(',') + ')'
    }
    const from = channels(a), to = channels(b), f = 1 - t
    const r = Math.round((from >> 16) * f + (to >> 16) * t)
    const g = Math.round((from >> 8 & 255) * f + (to >> 8 & 255) * t)
    const blue = Math.round((from & 255) * f + (to & 255) * t)
    return 'rgb(' + r + ',' + g + ',' + blue + ')'
  }
  function gradient(c, x1, y1, x2, y2, stops) {
    const g = c.createLinearGradient(x1, y1, x2, y2)
    for (const [f, color] of stops) g.addColorStop(f, color)
    return g
  }
  // Draw in coat coordinates inside the current head or torso silhouette.
  // The same fixed patches move with the cat across portraits and poses.
  function coatDetail(c, p, face) {
    const style = p.marking
    const bib = p.bib, shade = p.shadow, accent = p.accent || p.light
    const colored = p.fur
    const fill = (d, color) => path(c, d, color)
    const line = (d, color, width) => path(c, d, null, color, width)
    const wash = (a, b, f = 1) => {
      const g = gradient(c, -22, -60, 24, 68, [[0,a],[f,b],[1,b]])
      c.fillStyle = g
      c.fillRect(-140,-140,280,280)
    }
    const blaze = 'M-80 42 Q-39 28 -20 12 Q-11 4 -5 -18 Q-2 -31 2 -32 Q7 -30 12 -10 Q18 11 39 24 Q57 33 82 37 L90 84 H-85 Z'
    const cap = 'M-81 -97 H-3 Q8 -64 -5 -44 C-15 -30 -20 -4 -41 0 Q-53 3 -64 -11 Z'
    const saddle = 'M-91 -81 C-65 -70 -12 -74 0 -47 C11 -26 -19 -11 -27 8 C-35 27 -64 29 -85 12Z'
    switch (style) {
      case 'bicolor':
      case 'maskV':
        if (face) fill(blaze, bib)
        else if (!p.chest) fill('M-52 -80 Q-30 -49 -17 -29 Q-5 -9 0 28 Q10 0 18 -22 Q24 -40 41 -65 L42 -100 H-52Z',bib)
        break
      case 'mitted':
        if (face) fill('M-42 33 Q-22 40 -8 31 Q3 24 18 32 Q23 39 39 40 Q25 65 -6 65 Q-33 64 -42 33Z',bib)
        else if (!p.chest) fill('M-35 -80 Q-31 -29 -9 -10 Q6 8 9 37 Q26 0 32 -36 L43 -78Z',bib)
        break
      case 'harlequin':
      case 'van':
        c.fillStyle=bib;c.fillRect(-140,-140,280,280)
        if (face) {
          fill(cap,colored)
          fill('M10 -97 H83 L76 -19 Q56 -10 39 -23 Q25 -30 20 -43 Q15 -57 10 -62Z',colored)
          if (style==='harlequin') fill('M-71 16 Q-48 10 -42 29 Q-39 40 -53 47 L-74 51Z',shade)
        } else if (style==='harlequin') {
          fill(saddle,colored)
          fill('M80 12 Q55 -7 40 4 C22 16 41 27 30 45 Q19 63 36 79 H90Z',colored)
        } else fill('M-88 23 Q-55 19 -54 49 Q-52 63 -71 69 L-91 76Z',colored)
        break
      case 'calico':
      case 'tortie':
      case 'torbie': {
        const white = style==='calico'
        if (white) {c.fillStyle=bib;c.fillRect(-140,-140,280,280)}
        if (face) {
          fill('M-84 -104 L-6 -101 Q6 -58 -3 -35 C-12 -16 -10 -7 -23 3 Q-41 17 -69 5Z',shade)
          fill('M12 -100 H86 V4 Q65 19 49 25 C31 32 16 20 19 5 Q23 -12 10 -30 Q4 -42 12 -60Z',accent)
          fill('M-77 21 Q-53 13 -42 25 Q-34 38 -51 46 Q-64 52 -81 48Z',white?accent:shade)
          if (!white) fill('M-15 -63 Q1 -51 -6 -30 Q-11 -20 -10 -8 Q-22 -21 -21 -36Z',accent)
        } else {
          fill(saddle,shade)
          fill('M24 -90 Q59 -70 57 -49 C55 -26 26 -25 35 -6 Q52 20 75 5 L92 -85 Z',accent)
          fill('M-87 18 Q-67 0 -48 11 C-25 25 -58 29 -48 49 Q-37 67 -61 78 L-87 85Z',accent)
          fill('M87 18 Q57 6 43 32 Q36 60 9 59 Q-4 69 7 83 H91Z',shade)
        }
        if (style==='torbie') for (const k of [-1,1]) for(let i=0;i<3;i++) {
          c.save();c.scale(k,1);fill('M51 '+(-29+i*15)+' q-20 12 -31 9 q11 8 35 -2Z',shade);c.restore()
        }
        break
      }
      case 'classic':
      case 'spotted':
      case 'rosette':
      case 'lynx': {
        if (face) {
          for(const k of [-1,1]){
            c.save();c.scale(k,1)
            fill('M5 -62 Q4 -38 12 -23 Q13 -41 19 -56Z',shade)
            fill('M24 -56 Q22 -45 23 -35 Q28 -41 33 -56Z',shade)
            fill('M71 0 Q56 13 38 12 Q47 21 69 9Z',shade)
            if (style==='rosette') {
              fill('M34 -42 Q37 -40 36 -34 Q35 -29 30 -28 Q33 -34 30 -35 Q29 -41 34 -42Z',shade)
              fill('M43 -32 Q48 -33 49 -27 Q48 -23 45 -23 Q47 -29 41 -28Z',shade)
              line('M19 2 Q17 7 12 10',shade,1.7)
            }
            if(style==='classic'||style==='lynx')fill('M69 16 Q55 25 41 26 Q51 31 68 22Z',shade)
            else for(const [x,y,r] of [[50,24,3],[58,20,2.8],[56,30,2]]) ellipse(c,x,y,r,r*.66,shade)
            c.restore()
          }
        } else if(style==='classic') {
          for(const k of [-1,1]){
            c.save();c.scale(k,1)
            fill('M30 -85 C5 -49 14 -30 34 -22 C61 -12 64 8 49 17 C30 30 19 15 28 4 C33 -3 44 -2 43 5 Q39 13 34 8 Q34 20 46 12 C57 2 46 -5 36 -7 C16 -14 10 10 16 24 C25 42 51 39 65 20 Q76 4 69 -27 C52 -14 36 -36 29 -43 Q16 -53 47 -82Z',shade)
            fill('M62 37 Q52 55 19 55 Q36 69 66 53Z',shade);c.restore()
          }
        } else if(style==='lynx') {
          for(let j=0;j<4;j++)fill('M-82 '+(-58+j*18)+' q19 0 36 13 q-17 -2 -36 -5Z',shade)
        } else {
          for(let row=0;row<6;row++)for(let col=0;col<6;col++){
            const n=row*7+col, x=-74+col*28+(row%2)*12+Math.sin(n*3)*4,y=-63+row*26+Math.cos(n)*5
            c.save();c.translate(x,y);c.rotate(Math.sin(n*2)*.5)
            if(style==='rosette'){
              fill('M-9 1 Q-11 -7 -3 -8 Q4 -9 9 -4 L7 -2 Q1 -6 -3 -3 Q-7 1 -4 5 L-6 8 Q-11 6 -9 1Z',shade)
              ellipse(c,1,0,4.4,3.2,blend(colored,accent,.65))
            } else ellipse(c,0,0,5+n%3,3+n%2,shade)
            c.restore()
          }
        }
        break
      }
      case 'ticked':
      case 'shaded':
      case 'chinchilla':
      case 'smoke': {
        const tips = style==='smoke'?.79:style==='shaded'?.46:style==='chinchilla'?.25:.35
        wash(blend(colored,shade,tips),style==='ticked'?colored:blend(colored,bib,.78),.90)
        for(let row=0;row<5;row++)for(let col=0;col<12;col++){
          const n=row*13+col, x=-79+col*15+(row%2)*6,y=-60+row*12+Math.sin(n)*4
          c.save();c.globalAlpha*=style==='ticked'?.30:.12
          line('M'+x+' '+y+' q2 4 4 5',shade,1.3);c.restore()
        }
        break
      }
      case 'mink':
        if (face) {c.globalAlpha*=.28;wash(colored,shade)}
        else wash(blend(colored,shade,.25),colored)
        break
      case 'sepia':
        if (face) {c.globalAlpha*=.47;wash(colored,shade)}
        else wash(blend(colored,shade,.48),colored)
        break
    }
    if (p.profile==='rex' || p.profile==='bare') {
      c.save();c.globalAlpha*=p.profile==='rex'?.32:.25
      const count=face?3:6
      for(let i=0;i<count;i++) {
        const y=(face?-39:-55)+i*(face?5:16)
        line('M-23 '+y+' q8 -3 14 1 t12 0 t12 0',shade,1.2)
      }
      c.restore()
    }
  }

  function headGeometry(p, tilt, yaw, brace, view) {
    const s = Math.abs(yaw),
      dir = yaw < 0 ? -1 : 1,
      profile = Math.min(1, Math.max(0, (s - 0.4) / 0.6)),
      sideEar = profile * profile * (3 - 2 * profile)
    const transform = new DOMMatrix()
    if (view)
      transform.multiplySelf(
        new DOMMatrix([1, view.roll, view.skew, 1 + view.depth, 0, 0])
      )
    transform
      .rotateSelf((tilt * 180) / Math.PI)
      .scaleSelf(dir * (p.tufts ? 1.065 : 1), 1)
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
    const tracking = view?.attention || 0
    const glance = tracking * s
    const pitch = view?.pitch || 0
    // Change the cheek arc around the fixed eyes, chin and ear tips.
    const fullness = ((p.headRoundness ?? 1) - 1) * (1 - sideEar)
    // The muzzle foreshortens below the eyes as the cat tips its head down.
    const chinLift =
      tracking *
        (1 +
          10.5 * pitch +
          (2.8 * Math.abs(view?.faceAngle || 0)) / 0.59 +
          1.8 * jaw) +
      11 * (view?.keyBow || 0)
    // When the eyes follow the pointer, the temples stay over the cheeks.
    // A full handover turn also exposes the side of the jaw.
    function skull(ax, ay, bx, by, profileX = bx, profileY = by) {
      bx += (profileX - bx) * sideEar
      by += (profileY - by) * sideEar
      const lower = cheek(ay)
      const edgeWeight = Math.min(1, Math.abs(ax) / 54)
      const cheekWidth = glance * (3.1 + 8 * jaw) - 1.3 * jaw
      const sideShift =
        ax < 0 ? -4 : 4 + 23 * Math.min(1, Math.max(0, (ay + 11) / 42))
      const fraction = Math.max(0, Math.min(1, ay / 56))
      const cheekArc = Math.max(0, 1 - ((ay + 1) / 56) ** 2)
      const lift = chinLift * fraction * fraction * (3 - 2 * fraction)
      return [
        interp(ax, bx) +
          lower * (ax * 0.044 - dir * 7.4) +
          glance * edgeWeight * sideShift +
          (ax / 66) * cheekWidth +
          ax * fullness * cheekArc,
        interp(ay, by) + glance * (ay - by) * 0.77 + 2.7 * lower - lift
      ]
    }
    // Quadratic cheek segments run from the far temple through the chin
    // to the near temple. The neck and face use these same landmarks.
    const rim = [
      skull(
        63,
        -11.5,
        59 - 9 * brace,
        -36 + 4 * brace,
        63 - 13 * brace,
        -36 + 4 * brace
      ),
      skull(66.5, 0, 66 - 7 * brace, -25, 71 - 16 * brace, -26),
      skull(66.5, 13.5, 65 - 8 * brace, -8, 67 - 14 * brace, -8),
      skull(67.5, 35, 65 - 11 * brace, 16, 66 - 13 * brace, 12),
      skull(54.5, 47, 44 + 3 * brace, 29, 54 - 12 * brace, 26),
      skull(39, 61, 41, 47 - 16 * brace, 42 - 11 * brace, 36),
      skull(
        0,
        61.5,
        23 - 4 * brace,
        51 - 12 * brace,
        7 - 18 * brace,
        38 + 2 * brace
      ),
      skull(-39, 61, 11, 58 - 14 * brace, -15 - 14 * brace, 41 + brace),
      skull(-54.5, 47, -7, 46 - 5 * brace, -23 - 12 * brace, 29 + 3 * brace),
      skull(-67.5, 35, -16.5, 40 - 2.5 * brace, -30 - 14 * brace, 18),
      skull(-66.5, 13.5, -20.5, 22.5 - 1.25 * brace, -24 - 15 * brace, 1),
      skull(-66.5, 0, -24.5, 5, -21 - 14 * brace, -12),
      skull(-63, -11.5, -23, -24, -17 - 13 * brace, -25)
    ]
    return {
      transform,
      rim,
      s,
      dir,
      sideEar,
      jaw,
      cheek,
      pt,
      tracking,
      glance,
      pitch,
      skull
    }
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
    const p = cats[id]
    const {
      transform,
      rim,
      s,
      dir,
      sideEar,
      jaw,
      cheek,
      pt,
      tracking,
      glance,
      pitch,
      skull
    } = torso?.geometry ?? headGeometry(p, tilt, yaw, brace, view)
    const edge =
      p.pattern === 'solid'
        ? blend(p.fur, '#746e68', 0.04 + sideEar * 0.31)
        : p.pattern === 'tabby'
          ? blend(p.fur, '#28171e', 0.43)
          : blend(p.fur, '#302820', 0.28 + sideEar * 0.42)
    c.save()
    c.transform(transform.a, transform.b, transform.c, transform.d, 0, 0)
    const localLook = lookX * dir
    const skullPoint = (...coordinates) => skull(...coordinates).join(' ')
    const cheeks = rim
      .slice(1)
      .map((point, i) => (i % 2 ? ' ' : ' Q') + point.join(' '))
      .join('')
    // The smooth skull bounds the facial markings; the visible coat includes
    // both ears and the intervening crown in the very same perimeter.
    const crown = skullPoint(0, -53 + crownDrop, 13, -61)
    const face = `M${crown}
      C${skullPoint(30, -53 + crownDrop, 36 - 4 * brace, -59 + brace)} ${skullPoint(58, -34.5 + crownDrop * 0.64, 53 - 8 * brace, -50 + 3 * brace)} ${skullPoint(63, -11.5, 59 - 9 * brace, -36 + 4 * brace, 63 - 13 * brace, -36 + 4 * brace)}
      ${cheeks}
      C${skullPoint(-58, -34.5 + crownDrop * 0.64, -26, -48)} ${skullPoint(-30, -53 + crownDrop, -6, -66)} ${crown}Z`
    const earDepth = view?.depth || 0
    function ear(k) {
      const near = k < 0
      const tuft = p.tufts ? 9 : 0
      const bowed = view?.bow || 0
      const folded = p.profile === 'fold'
      const curled = p.profile === 'curl'
      const rounded = p.profile === 'round' || p.profile === 'flat'
      const foldEar = view?.foldEar?.(k) || 0
      const tipX = 6*bowed + 6*foldEar + (folded ? 58 : curled ? 56 : rounded ? 45 : 49) - s * (near ? 17 : 6)
      const tipY =
        7*bowed + 9*foldEar + (folded ? -52 : curled ? -83 : rounded ? -74 : -81) - 41 * ((p.earHeight ?? 1) - 1) + crownDrop * 1.16 - tuft + s * 4.5 + earDepth * (-14 + k * s * 58)
      const notchX = 20 + s * (near ? -24 : 15)
      const notchY = -49 + crownDrop - earDepth * 27
      // Project the same ear landmarks into the side view. Each patch uses
      // this frame too, so the pink skin follows the rim during a glance.
      function point(x, y, profileX, profileY) {
        return [
          k * x * (1 - sideEar) + (profileX - brace * 8) * sideEar,
          y * (1 - sideEar) + (profileY + brace * (near ? 5 : 3)) * sideEar
        ]
      }
      const templeLocation = near
        ? skull(-63, -11.5, -23, -24, -17 - 13 * brace, -25)
        : skull(
            63,
            -11.5,
            59 - 9 * brace,
            -36 + 4 * brace,
            63 - 13 * brace,
            -36 + 4 * brace
          )
      const temple = templeLocation.join(' ')
      const [templeX, templeY] = templeLocation
      const [cheekX, cheekY] = near
        ? skull(-66.5, 0, -24.5, 5, -21 - 14 * brace, -12)
        : skull(66.5, 0, 66 - 7 * brace, -25, 71 - 16 * brace, -26)
      const tangent = [
        templeX + (templeX - cheekX) * 0.79,
        templeY + (templeY - cheekY) * 0.79
      ].join(' ')
      const wall = point(
        tipX + 3.5,
        tipY + 18,
        near ? -26 : 43,
        near ? -60 : -68
      )
      const outerTip = point(
        tipX + 3,
        tipY + 5,
        near ? -24 : 32,
        (near ? -73 : -82) - tuft
      )
      const cap = point(
        tipX + 2,
        tipY - 2,
        near ? -24 : 28,
        (near ? -78 : -87) - tuft
      )
      const innerTip = point(
        tipX - (folded ? 11 : curled ? 8 : rounded ? 5 : 2.2),
        tipY + 0.7,
        near ? -17 : 21,
        (near ? -75 : -82) - tuft
      )
      const slope = point(
        (tipX + notchX) / 2,
        (tipY + notchY) / 2 - 3,
        near ? -4 : 14,
        near ? -70 : -75
      )
      const notch = point(notchX, notchY, near ? 7 : 10, near ? -62 : -63)
      const up = `C${tangent} ${wall} ${outerTip} Q${cap} ${innerTip} Q${slope} ${notch}`
      const down = `Q${slope} ${innerTip} Q${cap} ${outerTip} C${wall} ${tangent} ${temple}`
      const pinkTop = point(
        tipX + 1.4,
        tipY + 8.5,
        near ? -21 : 30,
        (near ? -67 : -78) - tuft
      )
      const pinkBase = point(
        tipX + 6.8,
        tipY + 35 - earDepth * 17,
        near ? -21 : 42,
        near ? -38 : -60
      )
      const pinkInner = point(
        notchX * 0.67 + tipX * 0.33,
        tipY * 0.35 + notchY * 0.65,
        near ? 7 : 15,
        near ? -56 : -66
      )
      return {
        temple,
        notch,
        cap,
        tip: outerTip.map((n, i) => .25 * n + .50 * cap[i] + .25 * innerTip[i]),
        up,
        down,
        pink: p.marking
          ? `M${pinkTop} Q${pinkBase[0]+k*.8} ${pinkBase[1]-8} ${pinkBase} Q${pinkInner[0]+k*2} ${pinkInner[1]-1} ${pinkInner} Q${pinkTop[0]-k*4} ${pinkTop[1]} ${pinkTop}Z`
          : `M${pinkTop} L${pinkBase} L${pinkInner}Z`
      }
    }
    const nearEar = ear(-1),
      farEar = ear(1)
    const crownX = s * 16 * (1 - sideEar) + (9 - 8 * brace) * sideEar
    const crownY =
      (-53 + crownDrop - earDepth * 27) * (1 - sideEar) +
      (-63 + 4 * brace) * sideEar
    const span = 11 * (1 - sideEar)
    const bridge = `C${crownX - span} ${crownY - 0.7} ${crownX + span} ${crownY - 0.7} ${farEar.notch}`
    const outline = new Path2D(
      `M${nearEar.temple} ${nearEar.up} ${bridge} ${farEar.down} ${cheeks}Z`
    )
    const faceColor = p.marking
      ? gradient(c, -39,-57,36,59,[[0,blend(p.fur,p.light,.38)],[.47,p.fur],[1,blend(p.fur,p.shadow,.13)]])
      : p.pattern !== 'tuxedo'
        ? p.fur
        : gradient(c, -60 * dir, -38, 61 * dir, 48, [
            [0, p.light],
            [0.38, p.fur],
            [1, blend(p.fur, p.shadow, 0.09)]
          ])
    if (p.tufts && p.marking) {
      for (const [k, ear, cheek] of [[-1, nearEar, rim[10]], [1, farEar, rim[2]]]) {
        c.save()
        c.translate(...ear.tip)
        c.scale(k, 1)
        path(c, 'M-2 3L-1-3 1-1 2-8 4-1 5-3 4 4Z', p.shadow)
        c.restore()
        // The fringe grows out of the projected cheek, including in profile.
        c.save()
        c.translate(...cheek)
        c.scale(k * (1 - .55 * sideEar), 1)
        path(c, 'M-6-3Q1 0 7 4L3 4 8 10 2 8 3 12-7 7Z', p.fur)
        c.restore()
      }
    }
    if (p.longhair) {
      for (const [k, side] of [[-1,rim[10]],[1,rim[2]]]) {
        c.save();c.translate(...side);c.scale(k*(1-.45*sideEar),1)
        path(c,'M-6 -11 Q2 -6 8 1 L4 1 Q6 6 11 9 L5 9 Q7 14 9 16 Q0 14 -6 8Z',p.fur)
        c.restore()
      }
    }
    view?.onHead?.(outline, c.getTransform(), crownX, crownY)
    path(c, outline, faceColor)
    if (p.pattern === 'point') {
      // Only the ears carry the dark ground color. The lighter jaw meets
      // the same coat on the neck, including along its antialiased edge.
      const ears = new Path2D(face)
      ears.rect(-145, -155, 290, 155)
      c.save()
      c.clip(outline)
      c.clip(ears, 'evenodd')
      c.fillStyle = p.shadow
      c.fillRect(-145, -155, 290, 155)
      c.restore()
    }
    if (view?.bow) {
      // The forehead passes in front of the arched back. Keep the ear rims legible.
      c.save()
      c.globalAlpha *= .78*view.bow
      c.beginPath()
      c.rect(-100,-130,200,107)
      c.rect(12,-25,90,102)
      c.clip()
      path(c,outline,null,edge,1.35)
      c.restore()
    }
    let relative, silhouette
    c.save()
    if (torso) {
      relative = c.getTransform().inverse().multiply(torso.transform)
      silhouette = new Path2D()
      silhouette.addPath(torso.path, relative)
      const outside = new Path2D()
      outside.rect(-145, -155, 290, 265)
      outside.addPath(silhouette)
      c.save()
      c.clip(outside, 'evenodd')
      path(c, outline, null, edge, 1.3)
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
        path(c, outline, null, edge, 1.3)
      }
    } else path(c, outline, null, edge, 1.3)
    c.restore()
    c.save()
    c.clip(outline)
    if (p.pattern === 'point') c.clip(new Path2D(face))
    const center = s * (50 + 8 * sideEar)
    if (p.pattern === 'point') {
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
    } else if (p.pattern === 'tabby') {
      for (const [i, [stripeX, depth]] of [
        [-20, 21.5],
        [-7, 31.5],
        [7, 31.5],
        [20, 21.5]
      ].entries()) {
        const x = stripeX * (1 - 0.1 * tracking)
        const sx = 22 + i * 7.2
        const tip = sx + 10 - i * 0.9
        path(
          c,
          `M${pt(x - 4, -57, sx - 2.3, -48)} Q${pt(x - 5, -40 + 5 * tracking, sx + 1, -39)} ${pt(x - Math.sign(x) * 0.8, -53 + depth + 13 * tracking, tip, -23 + 5 * Math.abs(i - 1.5))}
          Q${pt(x + 5, -40 + 5 * tracking, tip + 1, -32)} ${pt(x + 4, -57, sx + 1.6, -48)}Z`,
          p.shadow
        )
      }
      for (const k of [-1, 1]) {
        const cheek = (x, y, u, v) => {
          const far = k > 0
          const profileX = far ? 118 - u : u
          const dx = far ? -32 * glance : 0
          const dy = tracking * (8 - (far ? 10 : 16) * s)
          return pt(k * x + dx, y + dy, profileX + dx, v + dy)
        }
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
    if (p.marking) {
      c.save()
      c.translate(center * .83, -s * 4)
      c.scale(1 - .42 * s, 1)
      coatDetail(c,p,true)
      c.restore()
    }
    let chinPatch
    if (p.pattern === 'tabby' || p.pattern === 'tuxedo') {
      const chin = (x, y, px, py) => {
        const drop =
          tracking *
            (10.6 -
              3 * jaw -
              15 * earDepth +
              (7 * s * x) / 75 -
              Math.max(0, pitch) * (4.5 + 11 * Math.min(1, Math.abs(x) / 60))) -
          3 * (view?.keyBow || 0)
        return pt(x, y + drop + 21*(view?.bow||0), px, py + drop + 21*(view?.bow||0))
      }
      const cx = center * 0.9
      chinPatch = new Path2D(
        p.pattern === 'tabby'
          ? `M${chin(-75, 40, 2 - 8 * brace, 35 - brace)} Q${chin(-50.5, 33.25 + tracking * 3.75, 17, 32 - 4 * brace)} ${chin(-31.75, 29.5 + tracking * 3.75, 33, 29 - 2 * brace)} Q${chin(-13, 25.75 + tracking * 3.75, 42, 28 - brace)} ${chin(0, 25, 52, 23 - brace)} Q${chin(26, 26.5 + tracking * 7.5, 64, 22)} ${chin(75, 40, 76, 18)}
            L${pt(86, 85, 69, 65)} L${pt(-83, 85, 23, 53 - 15 * brace)}
            Q${pt(-83, 59, 20, 47 - 11 * brace)} ${pt(-78, 49, 13, 44 - 9 * brace)}
            L${pt(-75, 46, 13, 39 - 5 * brace)} L${pt(-72, 43, 2 - 8 * brace, 39)}Z`
          : `M-82 47 Q-53 43 ${cx - 21} 41 Q${cx - 7} 39 ${cx} 35 Q${cx + 7} 39 ${cx + 21} 41 Q53 43 82 47 L85 77 L-85 77Z`
      )
      path(c, chinPatch, p.bib)
    }
    c.restore()
    if (torso?.chestMarking && chinPatch) {
      // Across the shared cream patch the antialiased jaw edge is also
      // cream. Keep the coat outline wherever it borders the background.
      const chest = new Path2D()
      chest.addPath(torso.chestMarking, relative)
      c.save()
      c.clip(silhouette)
      c.clip(chest)
      c.clip(chinPatch)
      path(c, outline, null, p.bib, 1.6)
      c.restore()
    }
    c.save()
    c.clip(outline)
    if (sideEar) {
      c.save()
      c.globalAlpha *= sideEar
      const end = [20 - brace * 8, -49 + brace * 5].join(' ')
      const edgeOfEar = `Q${12 - brace * 8} ${-56 + brace * 5} ${end}`
      path(
        c,
        `M${nearEar.temple} ${nearEar.up} ${edgeOfEar} C${6 - brace * 8} ${-51 + brace * 5} ${-14 - brace * 10} ${-50 + brace * 6} ${nearEar.temple}Z`,
        p.pattern === 'point' ? p.shadow : faceColor
      )
      path(c, `M${nearEar.temple} ${nearEar.up} ${edgeOfEar}`, null, edge, 2.4)
      c.restore()
    }
    if (p.marking || (p.pattern !== 'solid' && p.pattern !== 'point')) {
      c.save()
      if (p.marking && p.pattern === 'point') c.globalAlpha *= .48
      path(c, farEar.pink, p.ear)
      path(c, nearEar.pink, p.ear)
      c.restore()
    }
    c.restore()
    if (p.tufts && !p.marking) {
      for (const [k, ear] of [
        [-1, nearEar],
        [1, farEar]
      ])
        path(
          c,
          `M${p.longhair ? ear.tip : ear.cap} l${3 * k} -9 ${2 * k} 7 ${3 * k} -6 ${-4 * k} 10Z`,
          p.shadow
        )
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
    const centerX = (eyeX[0] + eyeX[1]) / 2
    const eyeSpacing = p.eyeSpacing ?? 1
    for (const [i, originalX] of eyeX.entries()) {
      const x = centerX + (originalX - centerX) * eyeSpacing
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
      if (farEye && view?.groomTurn) f *= 1 - view.groomTurn
      if (f < 0.015) continue
      const ry = 17 * (farEye ? 1 - s * 0.1 : 1) * (1 - brace * 0.06),
        rx = 19.8 * f
      c.save()
      const socketY =
        (x - (eyeX[0] + eyeX[1]) / 2) * dir * (view?.eyeSlope || 0)
      c.translate(x, eyeY + socketY - (farEye ? s * (0.65 + 2.35 * brace) : 0))
      const bow = view?.bow || 0
      if (bow) {
        c.translate(0,20*bow)
        c.scale(1-.12*bow,1-.24*bow)
      }
      const eyeSize = p.eyeSize ?? 1
      c.scale(eyeSize, eyeSize)
      // Pitch changes the socket position while an open iris stays round.
      if (view) c.scale(1, 1 / (1 + view.depth))
      c.rotate((farEye ? -1 : 1) * (0.095 - 0.05 * s))
      if (blink < 0.065) {
        const soft = view?.softEyes || 0
        const ink = view?.rest ? blend(p.eye, p.pattern === 'solid' ? '#a9a184' : '#59413c', .90*view.rest) : p.eye
        path(c, `M${-rx} 1 Q0 5 ${rx} 0`, null, ink, 1.7)
        if (soft > 0) {
          // A stroked cat holds a broad, tapered crescent between the tips.
          path(
            c,
            `M${-rx} 1 Q0 ${5 - 3 * soft} ${rx} 0 Q0 ${5 + 5 * soft} ${-rx} 1Z`,
            p.eye
          )
        }
      } else {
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
        const iris = p.marking
          ? gradient(c,0,-ry,0,ry,[[0,blend(p.eye,'#4d423a',.32)],[.56,p.eye],[1,blend(p.eye,'#fff1c5',.40)]])
          : p.eye
        ellipse(c, 0, 0, rx, ry, iris)
        c.save()
        c.beginPath()
        c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
        c.clip()
        ellipse(
          c,
          (localLook * (11.5 - 3.8 * tracking) + 2 * s) * f,
          lookY * 7.2 + brace * 1.7,
          Math.max(1.5, (p.marking ? 8.1 : 6.3) * f),
          12.1 - brace * 1.2,
          '#151518'
        )
        if (!p.marking && view?.acting && blink>.4) {
          c.save()
          c.globalAlpha *= view.acting * Math.min(1, (blink-.4)*2)
          ellipse(c,(localLook*(11.5-3.8*tracking)+2*s)*f-1.8*f,lookY*7.2-4,1.8*f,1.7,'#fff7e8')
          c.restore()
        }
        if (p.marking) {
          const pupilX=(localLook * (11.5 - 3.8 * tracking) + 2 * s) * f
          ellipse(c,pupilX-2.5*f,lookY*7.2-5,2.5*f,2.4,'#fff8ed')
          ellipse(c,pupilX+2.7*f,lookY*7.2+5.2,1.1*f,1.05,'#c8d3cf')
        }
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
    const noseX =
        (52 - 6 * brace) * s -
        4 * tabbySide -
        dir * 7.4 * cheek(15) +
        glance * (15 - 8 * jaw) +
        dir * jaw * 3.7,
      noseY =
        15 +
        s * (5 + brace * 2) -
        (9 - 6 * brace) * tabbySide +
        tracking * (3.4 - 13 * earDepth)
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
    const occlusion = Math.min(1, Math.max(0, (s - 0.64) / 0.29)) * (1 - (view?.groomTurn || 0))
    const tuck = view?.bow || 0
    c.save()
    if (tuck) {
      c.translate(0,26*tuck)
      c.scale(1,1-.22*tuck)
      c.globalAlpha *= 1-.39*tuck
    }
    if (occlusion < 1) {
      c.save()
      c.globalAlpha *= 1 - occlusion * occlusion * (3 - 2 * occlusion)
      path(
        c,
        `M${noseX - 4.8} ${noseY} Q${noseX} ${noseY - 2} ${noseX + 4.5} ${noseY} Q${noseX + 3} ${noseY + 4} ${noseX} ${noseY + 4.8}Z`,
        p.nose
      )
      c.restore()
    }
    if (view?.acting > 0) {
      c.save()
      c.globalAlpha *= view.acting * .68
      const mouthInk=blend(p.nose,p.pattern==='solid'?'#a99a8f':'#705349',.57)
      path(c,`M${noseX} ${noseY+4} q.7 4 -1.4 6.1 q-3.8 2.7 -7 .8 M${noseX-1.4} ${noseY+10.1} q3.7 1.8 6.8 -.5`,null,mouthInk,1.12)
      c.restore()
    }
    if(view?.lick > .001) {
      const ext=view.lick * (1-(view.wash ? .22 : .75)*tuck)
      c.save()
      c.translate(noseX-2,noseY+8);c.rotate(-.17)
      path(c,`M-4 1 Q-1 3 3 1 Q${4+5*ext} ${4+12*ext} ${2+3*ext} ${4+13*ext} Q-2 ${5+12*ext} -4 1Z`,blend(p.nose,'#e9999b',.74))
      c.restore()
    }
    const whisker = p.marking
      ? blend(p.shadow,p.bib,.52)
      : p.pattern === 'solid'
        ? '#938c7c'
        : p.pattern === 'point'
          ? '#645144'
          : p.bib
    for (const k of [-1, 1]) {
      const opacity = k === 1 ? 1 - (2 * s - s * s) * (1 - 0.94 * tracking) : 1
      c.save()
      c.globalAlpha *= opacity * (p.marking ? .80 : 1)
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
          (p.marking ? 1.1 : 2) - s * 0.25
        )
      }
      c.restore()
    }
    if (p.tufts && !p.marking) {
      for (const k of [-1, 1]) {
        c.save()
        c.scale(k, 1)
        path(c, 'M57 15 l11 7 -6 0 8 8 -12 -2 -5 7Z', p.fur)
        c.restore()
      }
    }

    c.restore()
    c.restore()
  }
  globalThis.PawArt = {
    cats,
    ink,
    path,
    ellipse,
    round,
    head,
    headGeometry, coatDetail,
    blend,
    gradient
  }
})()
