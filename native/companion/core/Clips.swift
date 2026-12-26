import Foundation

/// The cat's animations: every clip turns a time 0...1 into a pose. Ported from the Cat cursor page.
enum Clip: String, CaseIterable {
    case idle, walk, run, sit, loading, lieDown, sleep, wake, pawLeft, pawRight, pawBoth, spinFall, purr360, stretch, meow, roll
    var duration: Double {
        switch self { case .idle, .sit: 4; case .walk: 0.72; case .run: 0.44; case .loading: 3.2; case .lieDown: 2.1; case .sleep: 3.6; case .wake, .stretch: 2.8
        case .pawLeft, .pawRight: 0.42; case .pawBoth: 0.52; case .spinFall: 3.6; case .purr360: 2.6; case .meow: 1.1; case .roll: 0.64 }
    }
    var loop: Bool { switch self { case .idle, .walk, .run, .sit, .loading, .sleep, .stretch, .roll: true; default: false } }
    func pose(_ t: Double, _ heading: Double = -Double.pi / 4) -> Pose {
        switch self {
        case .idle: Clips.idle(t); case .walk: Clips.walk(t); case .run: Clips.run(t); case .sit: Clips.sit(t); case .loading: Clips.loading(t)
        case .lieDown: Clips.lieDown(t); case .sleep: Clips.sleep(t); case .wake: Clips.wake(t)
        case .pawLeft: Clips.pawPose(t, Clips.wide(heading, 1), 1); case .pawRight: Clips.pawPose(t, Clips.wide(heading, -1), -1); case .pawBoth: Clips.pawBoth(t, heading)
        case .spinFall: Clips.spinFall(t); case .purr360: Clips.purr360(t); case .stretch: Clips.stretchAt(t, 0)
        case .meow: { var p = Clips.idle0; Clips.scream(&p, Clips.meowAt(t), 1, t * 1.1); return p }(); case .roll: Clips.roll(t)
        }
    }
}

enum Clips {
    static func s1(_ x: Double) -> Double { sin(x * TAU) } // argument in cycles
    static func c1(_ x: Double) -> Double { cos(x * TAU) }
    static func bump(_ t: Double, _ c: Double, _ w: Double) -> Double { let d = abs(t - c) / w; return d >= 1 ? 0 : (1 + cos(d * .pi)) / 2 }
    static func win(_ t: Double, _ a: Double, _ b: Double, _ f: Double) -> Double { ss(a, a + f, t) * (1 - ss(b - f, b, t)) }

    /// A row of key poses joined by monotone cubics. `hit` arrives at full speed and stops dead. `lag` lets tail, ears and head drag behind.
    struct Seq {
        let T: [Double], v: [Double], mi: [Double], mo: [Double], lag: [Double], n: Int
        init(_ keys: [(Double, Pose)], hit: Int = -1, tail: Double = 0, ears: Double = 0, head: Double = 0) {
            let n = keys.count, N = Pose.count, T = keys.map { $0.0 }; var v = [Double](repeating: 0, count: n * N), mi = v, mo = v
            for (i, k) in keys.enumerated() { k.1.read { p in for c in 0..<N { v[i * N + c] = p[c] } } }
            for c in 0..<N {
                let d = (0..<(n - 1)).map { (i: Int) -> Double in
                    let start = i * N + c
                    let delta = v[start + N] - v[start]
                    return delta / (T[i + 1] - T[i])
                }
                for i in 1..<n - 1 {
                    if i == hit { mi[i * N + c] = 2 * d[i - 1]; continue }
                    if d[i - 1] * d[i] > 0 { let h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0, m = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); mi[i * N + c] = m; mo[i * N + c] = m }
                }
            }
            self.T = T; self.v = v; self.mi = mi; self.mo = mo; self.n = n
            lag = groupOf.map { $0 == Group.tail ? tail : $0 == Group.earL || $0 == Group.earR ? ears : $0 == Group.head ? head : 0 }
        }
        func callAsFunction(_ t: Double) -> Pose {
            var o = Pose(); let N = Pose.count; var last = -1.0, i = 0, a = 0.0, b = 0.0, c = 0.0, d = 0.0
            o.flat { o in
                for k in 0..<N {
                    let L = lag[k]
                    if L != last { // the same moment for every channel of a group
                        last = L; let tt = L != 0 ? clamp(t - L * ss(0, 3 * L, t) * (1 - ss(1 - 3 * L, 1, t))) : t
                        i = 0; while i < n - 2 && tt >= T[i + 1] { i += 1 }
                        let h = T[i + 1] - T[i], u = clamp((tt - T[i]) / h), u2 = u * u, u3 = u2 * u; a = 2 * u3 - 3 * u2 + 1; b = (u3 - 2 * u2 + u) * h; c = 3 * u2 - 2 * u3; d = (u3 - u2) * h
                    }
                    let q = i * N + k; o[k] = a * v[q] + b * mo[q] + c * v[q + N] + d * mi[q + N]
                }
            }
            return o
        }
    }

    // MARK: idle, walk, run
    static let stance = Pose().with { $0.pelvis.y = 28; $0.pelvis.z = -16.5; $0.chest.y = 29.5; $0.chest.z = 14; $0.head.y = 53; $0.head.z = 23 }
    static let stand = stance.with { $0.tail.lift = 50 * DEG; $0.tail.curlUp = 55 * DEG }
    static func idle(_ t: Double) -> Pose {
        var p = stand; let br = 0.5 - 0.5 * c1(2 * t)
        p.chest.y += 0.9 * br; p.pelvis.y += 0.5 * br; p.head.y += 1.4 * (0.5 - 0.5 * c1(2 * t - 0.08)); p.head.x += 0.9 * s1(t)
        p.head.yaw += 6 * DEG * bump(t, 0.62, 0.2); p.head.roll += 4 * DEG * bump(t, 0.62, 0.22)
        p.pelvis.x += 0.7 * s1(t); p.chest.x += 0.7 * s1(t)
        p.tail.side += 14 * DEG * s1(t); p.tail.curlSide += 30 * DEG * s1(t - 0.14); p.tail.curlUp += 8 * DEG * s1(2 * t - 0.2)
        p.eyes.open = 1 - bump(t, 0.3, 0.035)
        let fl = bump(t, 0.545, 0.022) + 0.7 * bump(t, 0.6, 0.022); p.earL.splay += 24 * DEG * fl; p.earL.pitch += 14 * DEG * fl
        return p
    }
    static let idle0 = idle(0)
    static let strideWalk = 40.0, strideRun = 100.0
    static func foot(_ x: Double, _ stride: Double, _ duty: Double, _ lift: Double) -> (z: Double, y: Double, curl: Double, swing: Double) {
        let ph = frac(x), half = stride * duty / 2; if ph < duty { return (half - stride * ph, 0, 0, 0) }
        let u = (ph - duty) / (1 - duty), m = -stride * (1 - duty), u2 = u * u, u3 = u2 * u
        let z = (2 * u3 - 3 * u2 + 1) * -half + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * half + (u3 - u2) * m
        return (z, lift * pow(sin(.pi * pow(u, 0.85)), 1.25), pow(sin(.pi * pow(u, 0.7)), 2), sin(.pi * u))
    }
    static func walk(_ t: Double) -> Pose {
        var p = stance; let ph = [0.25, 0.75, 0, 0.5]
        for i in 0..<4 { let f = foot(t - ph[i], strideWalk, 0.62, i < 2 ? 10.5 : 9), s = i % 2 == 0 ? 1.0 : -1.0; p[leg: i].z += f.z; p[leg: i].y = f.y; p[leg: i].curl = 0.8 * f.curl; p[leg: i].x = s * (8.6 - 1.4 * f.swing) }
        p.pelvis.y = 27.4 + 1.3 * c1(2 * t - 0.62); p.chest.y = 29 + 1.3 * c1(2 * t - 0.62 - 0.5)
        p.pelvis.x = 1.6 * c1(t - 0.31); p.chest.x = 1.4 * c1(t - 0.56); p.pelvis.roll = 6 * DEG * c1(t - 0.31); p.chest.roll = 5 * DEG * c1(t - 0.56)
        p.head.y = 52 + 1.2 * c1(2 * t - 1.28); p.head.z = 24.5 + 0.8 * c1(2 * t - 0.3); p.head.x = c1(t - 0.62); p.head.pitch = 3 * DEG + 2.2 * DEG * c1(2 * t - 0.2); p.head.roll = -2 * DEG * c1(t - 0.6)
        p.earL.pitch = 5 * DEG + 3 * DEG * c1(2 * t - 0.45); p.earR.pitch = p.earL.pitch
        p.tail.lift = 48 * DEG + 4 * DEG * c1(2 * t - 0.8); p.tail.curlUp = 62 * DEG + 9 * DEG * c1(2 * t - 1.05); p.tail.side = 12 * DEG * c1(t - 0.45); p.tail.curlSide = 30 * DEG * c1(t - 0.68)
        return p
    }
    static func run(_ t: Double) -> Pose {
        var p = stance; let ext = c1(t - 0.36), air = 0.5 + 0.5 * c1(2 * t - 0.74), ph = [0.51, 0.43, 0, 0.07]
        for i in 0..<4 { let front = i < 2, s = i % 2 == 0 ? 1.0 : -1.0, f = foot(t - ph[i], strideRun, 0.27, front ? 13 : 12); p[leg: i] = Leg(x: s * (front ? 7.5 : 9), y: f.y, z: (front ? 22 : -16) + f.z, curl: 0.9 * f.curl) }
        p.pelvis.y = 26 + 4 * air + 4.5 * c1(t - 0.86); p.chest.y = 27 + 4 * air + 4 * c1(t - 0.3); p.pelvis.z = -16 - 4.5 * ext; p.chest.z = 14 + 5 * ext
        p.head.y = 47 + 4 * air + 2.6 * c1(t - 0.36); p.head.z = 27 + 5 * ext; p.head.pitch = 7 * DEG - 6 * DEG * c1(t - 0.42)
        p.earL.pitch = 18 * DEG + 7 * DEG * c1(t - 0.62); p.earL.splay = 6 * DEG; p.earR = p.earL
        p.tail.lift = 20 * DEG + 13 * DEG * c1(t - 0.16); p.tail.curlUp = 12 * DEG + 28 * DEG * c1(t - 0.42); p.tail.side = 5 * DEG * s1(t); p.tail.curlSide = 10 * DEG * s1(t - 0.15); p.tail.wave = 0.1; p.tail.phase = -TAU * t
        p.shadow.scale = 1 - 0.1 * air; p.shadow.alpha = 1 - 0.15 * air
        return p
    }

    // MARK: sit, sleep and the ways between
    static let SIT = Pose().with {
        $0.pelvis.y = 14; $0.pelvis.z = -6; $0.chest.y = 33; $0.chest.z = 3.5; $0.head = Head(x: 0, y: 62.5, z: 12, yaw: 0.47, pitch: -0.04, roll: 0.15)
        $0.legFL.x = 7.5; $0.legFL.z = 18; $0.legFR.x = -7.5; $0.legFR.z = 18; $0.legBL.x = 16; $0.legBL.z = 8; $0.legBR.x = -16; $0.legBR.z = 8
        $0.tail.lift = 0; $0.tail.side = 2.35; $0.tail.curlUp = 0; $0.tail.curlSide = -2.1
    }
    static func sit(_ t: Double) -> Pose {
        var p = SIT; let br = 0.5 - 0.5 * c1(2 * t)
        p.chest.y += 0.9 * br; p.head.y += 1.3 * (0.5 - 0.5 * c1(2 * t - 0.08)); p.head.x += 0.5 * s1(t); p.head.roll += 3 * DEG * s1(t)
        p.tail.curlSide += 16 * DEG * s1(t - 0.1); p.tail.side += 4 * DEG * s1(t); p.tail.curlUp += 14 * DEG * bump(t, 0.55, 0.13); p.eyes.open = 1 - bump(t, 0.4, 0.035)
        let fl = bump(t, 0.7, 0.025); p.earR.splay += 22 * DEG * fl; p.earR.pitch += 12 * DEG * fl
        return p
    }
    static func loading(_ t: Double) -> Pose {
        var p = SIT; let br = 0.5 - 0.5 * c1(2 * t), a = win(t, 0.12, 0.46, 0.09), b = win(t, 0.58, 0.92, 0.09)
        p.chest.y += 0.8 * br; p.head.y += 1.3 * (0.5 - 0.5 * c1(2 * t - 0.08)); p.head.roll += 9 * DEG * a - 8 * DEG * b; p.head.x += 1.6 * a - 1.4 * b
        p.earL.splay += 5 * DEG * a; p.earR.splay += 5 * DEG * b; p.eyes.open = 1 - bump(t, 0.53, 0.03)
        p.tail.curlSide += 16 * DEG * s1(t - 0.1); p.tail.side += 4 * DEG * s1(t); p.spinner.alpha = 1; p.spinner.phase = frac(0.75 + 4 * t)
        return p
    }
    static let SLEEP = Pose().with {
        $0.pelvis = Torso(x: 6, y: 12, z: -15); $0.chest = Torso(x: -2, y: 12, z: 5); $0.head = Head(x: 4, y: 14, z: 22, yaw: 52 * DEG, pitch: 10 * DEG, roll: 14 * DEG)
        $0.earL = Ear(pitch: 8 * DEG, splay: 6 * DEG); $0.earR = Ear(pitch: 8 * DEG, splay: 4 * DEG)
        $0.legFL = Leg(x: 13, z: 9, curl: 1); $0.legFR = Leg(x: -4, z: 16, curl: 1); $0.legBL = Leg(x: 17, z: 1, curl: 0.6); $0.legBR = Leg(x: -9, z: -10, curl: 0.6)
        $0.tail.lift = -10 * DEG; $0.tail.side = 84 * DEG; $0.tail.curlUp = 0; $0.tail.curlSide = 140 * DEG; $0.eyes.open = 0; $0.shadow.scale = 1.05
    }
    static func sleep(_ t: Double) -> Pose {
        var p = SLEEP; let br = 0.5 - 0.5 * c1(t)
        p.root.squash = 1 + 0.035 * br; p.chest.y += 1.3 * br; p.pelvis.y += br; p.head.y += 0.7 * (0.5 - 0.5 * c1(t - 0.08)); p.tail.curlSide += 5 * DEG * br
        p.earL.splay += 14 * DEG * (bump(t, 0.72, 0.03) + 0.6 * bump(t, 0.79, 0.03)); p.fx.zzz = 1; p.fx.phase = t
        return p
    }
    static let sleep0 = sleep(0)
    static let lieSeq: Seq = {
        let sitP = SIT.with { $0.eyes.open = 1; $0.head.pitch = 3 * DEG }
        let down = SIT.with {
            $0.pelvis.y = 11; $0.pelvis.z = -12; $0.chest.y = 12; $0.chest.z = 6; $0.head.y = 32; $0.head.z = 16; $0.head.pitch = 6 * DEG; $0.head.yaw = 8 * DEG
            $0.legFL.x = 8; $0.legFL.z = 24; $0.legFR.x = -8; $0.legFR.z = 24; $0.legBL.x = 13; $0.legBL.z = -5; $0.legBR.x = -12; $0.legBR.z = -6; $0.tail.side = 112 * DEG; $0.tail.curlSide = 0; $0.eyes.open = 0.78
        }
        let curl = SLEEP.with {
            $0.pelvis.y = 13; $0.head = Head(x: 5, y: 22, z: 21, yaw: 36 * DEG, pitch: 2 * DEG, roll: 5 * DEG); $0.chest.y = 13
            $0.legFL.z = 19; $0.legFL.curl = 0.6; $0.legFR.z = 19; $0.legFR.curl = 0.6; $0.tail.curlSide = 100 * DEG; $0.eyes.open = 0.08
        }
        let settle = sleep0.with { $0.root.squash = 0.95; $0.head.y = 13.2; $0.fx.zzz = 0 }
        return Seq([(0, idle0), (0.26, sitP), (0.36, sitP.with { $0.head.y = 61 }), (0.58, down), (0.78, curl), (0.9, settle), (1, sleep0)], tail: 0.05, ears: 0.03, head: 0.02)
    }()
    static func lieDown(_ t: Double) -> Pose {
        var p = lieSeq(t); p.eyes.open *= 1 - bump(t, 0.33, 0.045)
        p.legBL.y += 3.5 * bump(t, 0.12, 0.07); p.legBR.y += 3.5 * bump(t, 0.19, 0.07); p.legFL.y += 3 * bump(t, 0.43, 0.05); p.legFR.y += 3 * bump(t, 0.5, 0.05)
        p.fx.zzz = ss(0.92, 1, t); p.fx.phase = 0
        return p
    }
    static let wakeSeq: Seq = {
        let peek = SLEEP.with { $0.head.y = 24; $0.head.x = 8; $0.head.yaw = 26 * DEG; $0.head.roll = 4 * DEG; $0.head.pitch = 0; $0.eyes.open = 0.55; $0.fx.zzz = 0 }
        let rise = idle0.with { $0.pelvis.y = 21; $0.pelvis.z = -14; $0.chest.y = 19; $0.chest.z = 7; $0.head.y = 40; $0.head.z = 18; $0.head.pitch = 4 * DEG; $0.legFL.z = 20; $0.legFR.z = 20; $0.tail.lift = 30 * DEG; $0.tail.side = 20 * DEG; $0.tail.curlSide = 30 * DEG; $0.eyes.open = 0.6 }
        let bow = idle0.with {
            $0.pelvis.y = 32; $0.pelvis.z = -18; $0.chest.y = 13; $0.chest.z = 7; $0.head.y = 27; $0.head.z = 21; $0.head.pitch = -8 * DEG
            $0.legFL.x = 11; $0.legFL.z = 38; $0.legFR.x = -11; $0.legFR.z = 38; $0.legBL.x = 11; $0.legBL.z = -18; $0.legBR.x = -11; $0.legBR.z = -18
            $0.earL = Ear(pitch: 13 * DEG, splay: 10 * DEG); $0.earR = $0.earL; $0.tail.lift = 88 * DEG; $0.tail.curlUp = 55 * DEG; $0.eyes.open = 0
        }
        let bow2 = bow.with { $0.pelvis.y = 33.5; $0.pelvis.z = -19; $0.chest.y = 11.5; $0.head.y = 25; $0.head.pitch = -14 * DEG; $0.legFL.z = 40; $0.legFR.z = 40; $0.tail.lift = 96 * DEG; $0.tail.curlUp = 40 * DEG }
        let up = idle0.with { $0.pelvis.y = 27; $0.chest.y = 31; $0.chest.z = 15; $0.head.y = 55; $0.head.z = 24; $0.head.pitch = -3 * DEG; $0.eyes.open = 0.35 }
        return Seq([(0, sleep0), (0.13, peek), (0.2, peek.with { $0.head.y = 24.6 }), (0.34, rise), (0.46, bow), (0.6, bow2), (0.74, up), (0.9, idle0), (1, idle0)], tail: 0.035, ears: 0.025)
    }()
    static func wake(_ t: Double) -> Pose {
        var p = wakeSeq(t); p.fx.zzz = 1 - ss(0, 0.09, t); p.fx.phase = 0
        p.legFL.y += 4 * bump(t, 0.27, 0.05) + 3 * bump(t, 0.4, 0.05) + 5 * bump(t, 0.66, 0.05); p.legFR.y += 4 * bump(t, 0.31, 0.05) + 3 * bump(t, 0.43, 0.05) + 5 * bump(t, 0.7, 0.05)
        p.tail.curlSide += 8 * DEG * win(t, 0.44, 0.62, 0.05) * sin(t * 230); shake(&p, t, 0.76, 0.93, 3.5); p.eyes.open *= 1 - bump(t, 0.17, 0.03)
        return p
    }
    static func shake(_ p: inout Pose, _ t: Double, _ a: Double, _ b: Double, _ n: Double) {
        if t <= a || t >= b { return }
        let u = (t - a) / (b - a), e = pow(sin(.pi * u), 1.2), w = s1(n * u), wl = s1(n * u - 0.16)
        p.head.roll += 15 * DEG * e * w; p.head.yaw += 13 * DEG * e * w; p.earL.splay += 20 * DEG * e * (0.6 - wl); p.earR.splay += 20 * DEG * e * (0.6 + wl)
        p.chest.roll += 4 * DEG * e * s1(n * u - 0.1); p.tail.curlSide -= 14 * DEG * e * s1(n * u - 0.3); p.eyes.open *= 1 - 0.95 * ss(0, 0.2, u) * (1 - ss(0.8, 1, u))
    }

    // MARK: paws
    static let HIT = 0.4, reachX = 5.0, reachZ = 40.0
    static func mirror(_ p: Pose) -> Pose {
        var o = p; o.earL = p.earR; o.earR = p.earL; o.legFL = p.legFR; o.legFR = p.legFL; o.legBL = p.legBR; o.legBR = p.legBL
        o.root.x = -o.root.x; o.root.yaw = -o.root.yaw; o.root.roll = -o.root.roll; o.pelvis.x = -o.pelvis.x; o.pelvis.roll = -o.pelvis.roll; o.chest.x = -o.chest.x; o.chest.roll = -o.chest.roll
        o.head.x = -o.head.x; o.head.yaw = -o.head.yaw; o.head.roll = -o.head.roll; for i in 0..<4 { o[leg: i].x = -o[leg: i].x }
        o.tail.side = -o.tail.side; o.tail.curlSide = -o.tail.curlSide; o.eyes.lookX = -o.eyes.lookX; o.fx.impactL = p.fx.impactR; o.fx.impactR = p.fx.impactL
        return o
    }
    static func pawKeys(_ I0: Pose, _ near: Bool) -> Seq {
        let wind = I0.with {
            if near { $0.root.yaw = 24 * DEG; $0.pelvis.x = 0; $0.pelvis.y = 21; $0.pelvis.z = -13; $0.chest = Torso(x: -4, y: 36, z: 7, roll: 10 * DEG); $0.head = Head(x: -9, y: 57, z: 14, yaw: 2 * DEG, pitch: 2 * DEG, roll: -16 * DEG); $0.legFL = Leg(x: 38, y: 55, z: 10, curl: 0.1) }
            else { $0.root.yaw = 0; $0.pelvis.x = 0; $0.pelvis.y = 21; $0.pelvis.z = -15; $0.chest = Torso(x: -4, y: 36, z: 2, roll: 10 * DEG); $0.head = Head(x: -9, y: 57, z: 6, yaw: 4 * DEG, pitch: 2 * DEG, roll: -14 * DEG); $0.legFL = Leg(x: 27, y: 47, z: 26, curl: 0.15) }
            $0.legFR.z = 16; $0.earL.pitch = 10 * DEG; $0.earR.pitch = 10 * DEG; $0.tail.side = -10 * DEG; $0.tail.curlSide = -24 * DEG
        }
        let hit = I0.with {
            $0.pelvis.x = 0; $0.pelvis.y = 26.5; $0.pelvis.z = -12; $0.chest = Torso(x: 2, y: 20.5, z: 18, roll: 7 * DEG); $0.head = Head(x: 0, y: 39, z: 25, yaw: 6 * DEG, pitch: 14 * DEG, roll: 5 * DEG)
            $0.legFL = Leg(x: reachX, y: 0, z: reachZ, curl: 0); $0.legFR.z = 16; $0.earL = Ear(pitch: 24 * DEG, splay: 6 * DEG); $0.earR = $0.earL; $0.tail.lift = 60 * DEG; $0.tail.side = 4 * DEG; $0.tail.curlSide = 4 * DEG
        }
        let press = hit.with { $0.chest.y = 19.8; $0.head.y = 38; $0.legFL.z = reachZ + 0.6 }
        let lift = I0.with { $0.chest.y = 28; $0.chest.z = 14.5; $0.head.y = 50; $0.head.z = 23.5; $0.head.pitch = 4 * DEG; $0.legFL = Leg(x: 9, y: 7, z: 25, curl: 0.5) }
        return Seq([(0, I0), (0.24, wind), (HIT, hit), (0.55, press), (0.76, lift), (1, I0)], hit: 2, tail: 0.07, ears: 0.03)
    }
    static let pawLN = pawKeys(idle0, true), pawLF = pawKeys(idle0, false), pawRN = pawKeys(mirror(idle0), true), pawRF = pawKeys(mirror(idle0), false)
    static func wide(_ h: Double, _ side: Double) -> Double { max(ss(-0.6, 0.6, -side * sin(h)), ss(-0.1, 0.6, -cos(h))) }
    static func strikeFx(_ t: Double) -> Double { t < HIT ? 0 : pow(clamp(1 - (t - HIT) / 0.36), 1.4) }
    static func pawPose(_ t: Double, _ w: Double, _ side: Double) -> Pose {
        var p = side > 0 ? blend(pawLF(t), pawLN(t), w) : blend(pawRF(t), pawRN(t), w); let c = cos(p.root.yaw), s = sin(p.root.yaw)
        for i in 1..<4 { let L = p[leg: i]; p[leg: i].x = L.x * c - L.z * s; p[leg: i].z = L.z * c + L.x * s }
        p.fx.impactL = strikeFx(t); if t >= HIT { p.fx.phase = t < 1 ? clamp((t - HIT) / 0.36) : 0 }
        return side > 0 ? p : mirror(p)
    }
    static let bothSeq: Seq = {
        func both(_ l: Leg, _ f: (inout Pose) -> Void) -> Pose { idle0.with { f(&$0); $0.legFL = l; $0.legFR = l; $0.legFR.x = -l.x } }
        let crouch = both(Leg(x: 11, y: 4, z: 19, curl: 0.5)) { $0.pelvis.y = 22; $0.pelvis.z = -15; $0.chest.y = 25; $0.chest.z = 9; $0.head.x = 0; $0.head.y = 46; $0.head.z = 19; $0.head.pitch = 6 * DEG; $0.earL.pitch = 8 * DEG; $0.earR.pitch = 8 * DEG }
        let rear = both(Leg(x: 39, y: 58, z: 9, curl: 0.1)) { $0.pelvis.x = 0; $0.pelvis.y = 21; $0.pelvis.z = -13; $0.chest.x = 0; $0.chest.y = 43; $0.chest.z = 0; $0.head = Head(x: 0, y: 65, z: 6, yaw: 0, pitch: -4 * DEG, roll: 0); $0.earL = Ear(pitch: 10 * DEG, splay: 8 * DEG); $0.earR = $0.earL; $0.tail.lift = 25 * DEG; $0.tail.curlUp = 50 * DEG; $0.tail.side = 0; $0.tail.curlSide = 0; $0.eyes.open = 1.12 }
        let hit = both(Leg(x: 7.5, y: 0, z: reachZ, curl: 0)) { $0.pelvis.x = 0; $0.pelvis.y = 28; $0.pelvis.z = -11; $0.chest.x = 0; $0.chest.y = 19.5; $0.chest.z = 18; $0.head = Head(x: 0, y: 37, z: 26, yaw: 0, pitch: 16 * DEG, roll: 0); $0.earL = Ear(pitch: 28 * DEG, splay: 10 * DEG); $0.earR = $0.earL; $0.tail.lift = 72 * DEG; $0.tail.side = 0; $0.tail.curlSide = 0 }
        let press = hit.with { $0.chest.y = 18.6; $0.head.y = 35.5 }
        let lift = both(Leg(x: 9.5, y: 6, z: 25, curl: 0.5)) { $0.chest.y = 28; $0.chest.z = 14.5; $0.head.x = 0; $0.head.y = 50; $0.head.z = 23.5; $0.head.pitch = 4 * DEG }
        return Seq([(0, idle0), (0.07, crouch), (0.27, rear), (HIT, hit), (0.56, press), (0.78, lift), (1, idle0)], hit: 3, tail: 0.07, ears: 0.03)
    }()
    static func pawBoth(_ t: Double, _ heading: Double) -> Pose {
        var p = bothSeq(t); let a = -38 * DEG * sin(heading) * ss(0.04, 0.24, t) * (1 - ss(0.28, HIT, t)); p.root.yaw += a
        for i in 2..<4 { let L = p[leg: i]; p[leg: i].x = L.x * cos(a) - L.z * sin(a); p[leg: i].z = L.z * cos(a) + L.x * sin(a) }
        p.fx.impactL = strikeFx(t); p.fx.impactR = p.fx.impactL; if t >= HIT { p.fx.phase = t < 1 ? clamp((t - HIT) / 0.36) : 0 }
        return p
    }

    // MARK: purr and fall
    static let trot = [0, 0.5, 0.54, 0.04]
    static func turnFeet(_ p: inout Pose, _ yaw: Double, _ per: Double, _ duty: Double, _ lift: Double, _ amp: Double) {
        for i in 0..<4 {
            let ph = frac(yaw / per - trot[i]), L = p[leg: i]; var a = 0.0, y = 0.0, c = 0.0
            if ph < duty { a = per * (duty / 2 - ph) } else { let u = (ph - duty) / (1 - duty); a = per * duty * (ss(0, 1, u) - 0.5); y = sin(.pi * u); c = y * y }
            a *= amp; p[leg: i] = Leg(x: L.x * cos(a) + L.z * sin(a), y: L.y + lift * amp * y, z: L.z * cos(a) - L.x * sin(a), curl: max(L.curl, 0.9 * amp * c))
        }
    }
    static let purrSeq: Seq = {
        let down = idle0.with { $0.chest.y = 27; $0.head.y = 49; $0.head.pitch = 6 * DEG; $0.pelvis.y = 26; $0.tail.lift = 60 * DEG }
        let proud = idle0.with { $0.chest.y = 32; $0.chest.z = 14; $0.pelvis.y = 29.5; $0.head.y = 57; $0.head.z = 22; $0.head.pitch = -7 * DEG; $0.tail.lift = 90 * DEG; $0.tail.curlUp = 6 * DEG }
        return Seq([(0, idle0), (0.07, down), (0.17, proud), (0.84, proud), (0.93, idle0.with { $0.chest.y = 28.5; $0.head.y = 51 }), (1, idle0)], tail: 0.03, ears: 0.02)
    }()
    static func purr360(_ t: Double) -> Pose {
        var p = purrSeq(t); let e = win(t, 0.07, 0.95, 0.1), u = clamp((t - 0.09) / 0.8), s = 0.16
        let yaw = TAU * (u < s ? u * u / (2 * s) : u > 1 - s ? (1 - s) - (1 - u) * (1 - u) / (2 * s) : u - s / 2) / (1 - s)
        p.root.yaw = t >= 0.89 ? TAU : yaw; let ph = p.root.yaw / TAU * 6
        turnFeet(&p, p.root.yaw, TAU / 6, 0.56, 12, win(t, 0.08, 0.92, 0.07))
        p.chest.y += 1.9 * e * (0.5 - 0.5 * c1(2 * ph - 0.05)); p.pelvis.y += 1.6 * e * (0.5 - 0.5 * c1(2 * ph - 0.12)); p.head.y += 2 * e * (0.5 - 0.5 * c1(2 * ph - 0.16))
        p.head.roll += 7 * DEG * e * s1(ph - 0.1); p.head.yaw += 14 * DEG * e; p.chest.roll += 4 * DEG * e * s1(ph); p.pelvis.roll -= 4 * DEG * e * s1(ph)
        p.tail.wave += 0.1 * e; p.tail.phase = -TAU * 9 * t; p.tail.curlSide += 9 * DEG * e * sin(TAU * 17 * t) - 10 * DEG * e * win(t, 0.1, 0.9, 0.15)
        p.eyes.happy = ss(0.09, 0.14, t) * (1 - ss(0.9, 0.95, t)); p.fx.purr = e; p.fx.hearts = win(t, 0.16, 0.97, 0.1); p.fx.phase = t < 1 ? frac(t * 2) : 0
        return p
    }
    static let spinAcc: [Double] = { var a = [0.0]; for i in 0..<200 { let u = (Double(i) + 0.5) / 200; a.append(a[i] + min(1, u / 0.14) * pow(1 - u, 0.75)) }; return a }()
    static func spinYaw(_ t: Double) -> Double { let u = clamp((t - 0.05) / 0.35) * 200, i = min(199, Int(u)); return 3 * TAU * mix(spinAcc[i], spinAcc[i + 1], u - Double(i)) / spinAcc[200] }
    static let fallSeq: Seq = {
        let base = idle0.with { $0.legFL.x = 14; $0.legFL.z = 19; $0.legFR.x = -14; $0.legFR.z = 19; $0.legBL.x = 14; $0.legBL.z = -19; $0.legBR.x = -14; $0.legBR.z = -19 }
        let wind = idle0.with { $0.root.yaw = -26 * DEG; $0.chest.y = 22; $0.pelvis.y = 21; $0.head.y = 42; $0.head.yaw = -14 * DEG; $0.tail.side = 20 * DEG; $0.tail.curlSide = 40 * DEG; $0.earL.pitch = 8 * DEG; $0.earR.pitch = 8 * DEG }
        let spin = base.with { $0.chest.y = 26; $0.pelvis.y = 24; $0.head.y = 48; $0.head.pitch = -2 * DEG; $0.earL = Ear(pitch: 8 * DEG, splay: 14 * DEG); $0.earR = $0.earL; $0.tail.lift = 30 * DEG; $0.tail.curlUp = 10 * DEG; $0.tail.side = -25 * DEG; $0.tail.curlSide = -95 * DEG; $0.eyes.dizzy = 0.7 }
        let teeterA = base.with {
            $0.root.roll = -10 * DEG; $0.chest.x = 6; $0.chest.y = 24; $0.pelvis.x = 3; $0.pelvis.y = 22; $0.head.x = 12; $0.head.y = 44; $0.head.roll = -18 * DEG; $0.head.pitch = 4 * DEG
            $0.tail.lift = 45 * DEG; $0.tail.side = 25 * DEG; $0.tail.curlSide = 60 * DEG; $0.eyes.dizzy = 1; $0.legFR = Leg(x: -14, y: 9, z: 21, curl: 0.3); $0.legBR.y = 4
        }
        let teeterB = base.with {
            $0.root.roll = 13 * DEG; $0.root.yaw = -10 * DEG; $0.chest.x = -6; $0.chest.y = 25; $0.pelvis.x = -4; $0.pelvis.y = 22; $0.head.x = -14; $0.head.y = 45; $0.head.roll = 20 * DEG; $0.head.pitch = -6 * DEG
            $0.tail.lift = 60 * DEG; $0.tail.side = -20 * DEG; $0.tail.curlSide = -50 * DEG; $0.eyes.dizzy = 1; $0.legFL = Leg(x: 18, y: 17, z: 22, curl: 0.2); $0.legBL.y = 9; $0.legBL.x = 17
        }
        let side = idle0.with {
            $0.root.roll = 90 * DEG; $0.root.yaw = -30 * DEG; $0.root.x = 24; $0.root.z = 6; $0.root.y = 7; $0.chest.y = 25; $0.chest.z = 11; $0.pelvis.y = 25
            $0.head.x = -2; $0.head.y = 38; $0.head.z = 27; $0.head.yaw = 8 * DEG; $0.head.pitch = 40 * DEG
            $0.legFL.x = 12; $0.legFL.y = -6; $0.legFL.z = 18; $0.legFR.x = -6; $0.legFR.y = -8; $0.legFR.z = 23; $0.legBL.x = 12; $0.legBL.y = -6; $0.legBL.z = -18; $0.legBR.x = -6; $0.legBR.y = -8; $0.legBR.z = -23
            $0.tail.lift = 25 * DEG; $0.tail.side = -10 * DEG; $0.tail.curlUp = 25 * DEG; $0.tail.curlSide = 0; $0.eyes.dizzy = 1
        }
        let lie = side.with {
            $0.root.roll = 150 * DEG; $0.root.yaw = -35 * DEG; $0.root.x = 12; $0.root.z = 9; $0.root.y = 9; $0.head.y = 34; $0.head.yaw = -25 * DEG; $0.head.pitch = 62 * DEG
            $0.legFL.x = 24; $0.legFL.y = -13; $0.legFL.z = 13; $0.legFR.x = -24; $0.legFR.y = -9; $0.legFR.z = 12; $0.legBL.x = 26; $0.legBL.y = -8; $0.legBL.z = -22; $0.legBR.x = -18; $0.legBR.y = -13; $0.legBR.z = -22
            $0.tail.side = 0; $0.tail.curlUp = -20 * DEG; $0.tail.curlSide = -55 * DEG
        }
        let flop = lie.with {
            $0.root.roll = 162 * DEG; $0.root.y = 13; $0.head.pitch = 50 * DEG; $0.legFL.x = 28; $0.legFL.y = -14; $0.legFL.z = 18; $0.legBL.x = 30; $0.legBL.y = -8; $0.legBL.z = -28
            $0.legFR.x = -23; $0.legFR.y = -10; $0.legBR.x = -21; $0.legBR.y = -14; $0.tail.curlUp = 20 * DEG
        }
        let getup = idle0.with {
            $0.root.roll = 34 * DEG; $0.root.yaw = -14 * DEG; $0.root.x = 8; $0.root.y = 3; $0.chest.y = 18; $0.pelvis.y = 17; $0.head.x = 5; $0.head.y = 37; $0.head.z = 21; $0.head.pitch = 14 * DEG; $0.head.roll = -16 * DEG; $0.eyes.dizzy = 0.5
            $0.legFL.x = 15; $0.legFL.z = 20; $0.legFR.x = -6; $0.legFR.z = 17; $0.legBL.x = 14; $0.legBR.x = -7
        }
        let stood = base.with { $0.chest.y = 25; $0.pelvis.y = 23.5; $0.head.y = 46; $0.head.pitch = 5 * DEG }
        return Seq([(0, idle0), (0.05, wind), (0.13, spin), (0.34, spin), (0.43, teeterA), (0.51, teeterB), (0.57, side), (0.61, flop), (0.65, lie), (0.82, lie), (0.885, getup), (0.925, stood), (1, idle0)], hit: 6, tail: 0.02, ears: 0.012)
    }()
    static func spinFall(_ t: Double) -> Pose {
        var p = fallSeq(t); let dx = p.root.x, dz = p.root.z, c = cos(p.root.roll), s = sin(p.root.roll); p.root.x = 0; p.root.z = 0
        p.pelvis.x += dx * c; p.pelvis.y -= dx * s; p.pelvis.z += dz; p.chest.x += dx * c; p.chest.y -= dx * s; p.chest.z += dz; p.head.x += dx * c; p.head.y -= dx * s; p.head.z += dz
        for i in 0..<4 { p[leg: i].x += dx * c; p[leg: i].y -= dx * s; p[leg: i].z += dz }
        let u = clamp((t - 0.05) / 0.35), whirl = spinYaw(t), e = win(t, 0.07, 0.43, 0.05); p.root.yaw += whirl; turnFeet(&p, whirl, TAU * 0.42, 0.5, 12, e)
        p.root.x += 3.5 * e * s1(whirl / TAU); p.root.z += 3.5 * e * c1(whirl / TAU); p.root.roll += 6 * DEG * e * s1(u * 3); p.head.roll += 9 * DEG * e * s1(u * 3 - 0.12)
        let d = win(t, 0.64, 0.85, 0.05), w = (t - 0.64) / 0.115
        p.legFL.z += 3.5 * d * s1(w); p.legBL.z += 3 * d * s1(w - 0.3); p.legFR.z += 2 * d * s1(w - 0.5); p.legBR.y += 2 * d * s1(w - 0.2); p.head.roll += 7 * DEG * d * s1(w * 0.5); p.tail.curlUp += 40 * DEG * bump(t, 0.745, 0.05)
        p.eyes.dizzy = ss(0.12, 0.2, t) * (1 - ss(0.885, 0.9, t)); shake(&p, t, 0.885, 0.985, 3); p.eyes.phase = t < 0.92 ? 3 * t * TAU : 0
        p.fx.stars = ss(0.52, 0.6, t) * (1 - ss(0.85, 0.9, t)); p.fx.phase = t < 0.95 ? frac(t * 3) : 0
        return p
    }

    // MARK: stretch, meow, roll
    static func stretchAt(_ t: Double, _ h: Double) -> Pose {
        let u = clamp(h / 34), br = 0.5 - 0.5 * c1(2 * t), pull = 0.5 - 0.5 * c1(t); var p = idle0
        p.pelvis.x = 0; p.pelvis.y = 32 - 2 * u; p.pelvis.z = -20 - 1.5 * pull; p.chest.x = 0; p.chest.y = 15.5 + 8 * u + 0.6 * br; p.chest.z = 11 - pull
        p.head = Head(x: 0, y: 32 + 27 * u + 0.8 * br, z: 21 - 9 * u - pull, yaw: 0, pitch: (4 - 2 * u) * DEG, roll: 3 * DEG * s1(t)); p.earL = Ear(pitch: 14 * DEG, splay: 8 * DEG); p.earR = p.earL
        p.tail.lift = 74 * DEG; p.tail.curlUp = 34 * DEG; p.tail.side = 12 * DEG * s1(t); p.tail.curlSide = 34 * DEG * s1(t - 0.14)
        p.legFL = Leg(x: 6.5 - u, y: h, z: reachZ, curl: 0); p.legFR = Leg(x: -(6.5 - u), y: h, z: reachZ, curl: 0); p.legBL.z = -22; p.legBR.z = -22; p.eyes.open = 1 - bump(t, 0.5, 0.05)
        return p
    }
    static let meowUp = 0.17, meowDown = 0.72
    static func meowAt(_ t: Double) -> Double { ss(0.03, meowUp, t) * (1 - ss(meowDown, 0.95, t)) - 0.16 * bump(t, 0.03, 0.05) }
    static func scream(_ p: inout Pose, _ e: Double, _ loud: Double, _ clock: Double) {
        let k = e * (0.6 + 0.4 * loud), o = clamp(e), q = max(0, e) * loud
        p.pelvis.y -= 1.5 * k; p.chest.y += 3 * k; p.chest.z += 1.5 * k; p.head.y += 6 * k; p.head.z += 3 * k; p.head.pitch -= 19 * DEG * k
        p.earL.pitch += 20 * DEG * k; p.earL.splay += 16 * DEG * k; p.earR.pitch += 20 * DEG * k; p.earR.splay += 16 * DEG * k; p.tail.lift += 16 * DEG * k; p.tail.curlUp -= 22 * DEG * k
        p.mouth.open = max(p.mouth.open, o * (0.62 + 0.38 * loud) * (1 + 0.07 * sin(clock * 41))); p.head.x += 0.5 * q * sin(clock * 67); p.head.roll += 1.6 * DEG * q * sin(clock * 53)
        p.eyes.happy = max(p.eyes.happy, ss(0.3, 0.7, e)); p.fx.meow = max(p.fx.meow, o); p.fx.loud = loud; p.fx.boil = (clock * 7).rounded(.down).truncatingRemainder(dividingBy: 3)
    }
    static let BALL = Pose().with {
        $0.root.pivotY = 22; $0.pelvis.y = 18; $0.pelvis.z = -10; $0.chest.y = 26; $0.chest.z = 0; $0.head.y = 21; $0.head.z = 14; $0.head.pitch = 32 * DEG
        $0.legFL = Leg(x: 7, y: 3, z: 6, curl: 1); $0.legFR = Leg(x: -7, y: 3, z: 6, curl: 1); $0.legBL = Leg(x: 9, y: 2, z: -2, curl: 1); $0.legBR = Leg(x: -9, y: 2, z: -2, curl: 1)
        $0.tail.lift = -115 * DEG; $0.tail.curlUp = -120 * DEG; $0.tail.ground = 0
    }
    static func roll(_ t: Double) -> Pose {
        var p = BALL; let a = TAU * t; p.root.pitch = a; let under = pow(0.5 + 0.5 * cos(a - 130 * DEG), 1.5)
        p.earL.pitch = (10 + 85 * under) * DEG; p.earR.pitch = p.earL.pitch; p.root.y = 2 * under; p.shadow.scale = 1 - 0.06 * under
        return p
    }
}
