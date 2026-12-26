import Foundation

/// Turns raw pointer input into a living cat. Adapted from the Cat cursor controller.
let ELEV = 22 * Double.pi / 180, SE = sin(ELEV), CE = cos(ELEV)
private let DEPTH = pow(SE, 0.62), HERO = -Double.pi / 4

enum Side { case left, right, both
    var clip: Clip { switch self { case .left: .pawLeft; case .right: .pawRight; case .both: .pawBoth } }
    var legs: [Int] { switch self { case .left: [0]; case .right: [1]; case .both: [0, 1] } }
}

/// Recognises the pointer being shaken, from straight strokes back and forth.
final class Shake {
    struct Stroke { var len, dur, path, ux, uy, t0, t, mx, my: Double }
    struct Info { var hard = false, soft = false, n = 0, x = 0.0, y = 0.0, len = 0.0 }
    private struct K { var px, py, pt, ex, ey, et, path, pathE: Double }
    private var S: [Stroke] = [], L: (x: Double, y: Double, t: Double)?, k: K?
    func reset() { S = []; L = nil; k = nil }
    func add(_ x: Double, _ y: Double, _ t: Double) -> Bool {
        guard let L, var k else { self.L = (x, y, t); self.k = K(px: x, py: y, pt: t, ex: x, ey: y, et: t, path: 0, pathE: 0); return false }
        defer { self.k = k }
        let d = hypot(x - L.x, y - L.y); if d < 2.5 { if hypot(k.ex - k.px, k.ey - k.py) < 4 { k.pt = t }; return false }
        self.L = (x, y, t); k.path += d; let cx = k.ex - k.px, cy = k.ey - k.py, len = hypot(cx, cy)
        if len < 4 { k.ex = x; k.ey = y; k.et = t; k.pathE = k.path; return false }
        let pr = ((x - k.ex) * cx + (y - k.ey) * cy) / len; if pr >= 0 { k.ex = x; k.ey = y; k.et = t; k.pathE = k.path; return false }
        if -pr < max(5, 0.1 * len) { return false }
        S.append(Stroke(len: len, dur: max(0.004, (k.et - k.pt) / 1000), path: k.pathE, ux: cx / len, uy: cy / len, t0: k.pt, t: k.et, mx: (k.ex + k.px) / 2, my: (k.ey + k.py) / 2)); if S.count > 24 { S.removeFirst() }
        let r = hypot(x - k.ex, y - k.ey); k = K(px: k.ex, py: k.ey, pt: k.et, ex: x, ey: y, et: t, path: r, pathE: r)
        return true
    }
    func read(_ t: Double) -> Info {
        var C: [Stroke] = []
        for s in S.reversed() {
            // Broad sweeps across the desktop are travel, even on repeated reversals.
            if s.len < 7 || s.len > 480 || s.dur > 0.6 || s.path / s.len > 1.27 + (s.len < 32 ? 4.5 : 1.5) / s.len { break }
            if let q = C.last, s.ux * q.ux + s.uy * q.uy > -0.78 || q.t0 - s.t > 60 { break }
            C.append(s)
        }
        let live = !C.isEmpty && t - C[0].t < 420 ? C : []; var r = Info(); r.n = live.count; guard !live.isEmpty, let k else { return r }
        let two = live.prefix(2); for s in two { r.x += s.mx / Double(two.count); r.y += s.my / Double(two.count); r.len = max(r.len, s.len) }
        func sum(_ a: ArraySlice<Stroke>, _ f: (Stroke) -> Double) -> Double { a.reduce(0) { $0 + f($1) } }
        func even(_ a: ArraySlice<Stroke>) -> Double { a.map(\.len).min()! / a.map(\.len).max()! }
        if live.count >= 4 {
            let a = live.prefix(4), len = sum(a) { $0.len }, dur = sum(a) { $0.dur }
            if dur <= 1, len / 4 >= 55, len / dur >= 1100, a.allSatisfy({ $0.len / $0.dur >= 420 }), even(a) >= 0.25 { r.hard = true; return r }
        }
        let a = live.filter { t - $0.t0 < 2600 && $0.len <= 200 && $0.dur >= 0.06 }[...]
        if a.count >= 3, a.last!.t0 == live[a.count - 1].t0 {
            func sp(_ b: ArraySlice<Stroke>) -> Double { sum(b) { $0.len } / sum(b) { $0.dur } }
            let len = sum(a) { $0.len }, dur = sum(a) { $0.dur }, n = Double(a.count), three = a.prefix(3), drift = hypot(three[0].mx - three[2].mx, three[0].my - three[2].my)
            let now = max(0.03, (k.et - k.pt) / 1000), cur = hypot(k.ex - k.px, k.ey - k.py)
            let growing = sp(a.prefix(2)) > 1.5 * sp(a.dropFirst(2)) || cur > 0.6 * a[0].len && cur / now > 1.5 * 1.25 * len / dur
            if (t - a.last!.t0) / 1000 >= 0.45, dur / n <= 0.36, len / dur >= 40, len / dur < 1100, sp(a.prefix(2)) < 1100, even(three) >= 0.3, drift < 1.1 * len / n, !growing { r.soft = true }
        }
        return r
    }
}

final class Brain {
    struct V2 { var x = 0.0, z = 0.0 }
    struct Out { var pose = Pose(), x = 0.0, y = 0.0, scale = 1.0, hx = 0.0, hy = 0.0, grip: (x: Double, y: Double, g: Double)?, away = 0.0 }
    private final class Main { let name: Clip; var t: Double, full = false, v = 0.0, sum = 0.0, hx = 0.0, hz = 0.0, far = 0.0, len = 40.0; init(_ n: Clip, _ t: Double) { name = n; self.t = t } }
    private final class Paw { let side: Side; var t: Double, hit = false, now = false, hx = 0.0, hz = 0.0, mv: Double?, chained: Bool; init(_ s: Side, _ t: Double = 0, _ c: Bool = false) { side = s; self.t = t; chained = c } }
    private struct Step { var u, dur, x, z, h: Double, tx: Double? = nil, tz = 0.0 }
    private struct Foot { var x, z, y: Double, rx = 0.0, rz = 0.0, h = 0.0, step: Step? = nil, down = true, bx = 0.0, bz = 0.0, by = 0.0, curl = 0.0 }
    private struct Grip { var on = true, g = 0.0, h = 0.0, dy = 0.0, off = 0.0, t = 0.0, until = Double.infinity, x = 0.0, z = 0.0 }
    private struct Gait { var stride: Double, mid = [0.0, 0, 0, 0], air: [Double] = []; func airAt(_ p: Double) -> Double { air[Int(frac(p) * 72) % 72] } }

    // facts measured from the clips
    private static let sitAt: Double = { let target = Clip.sit.pose(0); var best = 0.0, bd = 1e9
        for i in 0...80 { let t = mix(0, 0.6, Double(i) / 80), p = Clip.lieDown.pose(t); var d = 0.0; func a(_ x: Double, _ y: Double) { d += (x - y) * (x - y) }
            a(p.pelvis.x, target.pelvis.x); a(p.pelvis.y, target.pelvis.y); a(p.pelvis.z, target.pelvis.z); a(p.chest.x, target.chest.x); a(p.chest.y, target.chest.y); a(p.chest.z, target.chest.z); a(p.head.x, target.head.x); a(p.head.y, target.head.y); a(p.head.z, target.head.z)
            if d < bd { bd = d; best = t } }
        return best }()
    private static let riseAt: Double = { for i in 0...100 where Clip.wake.pose(Double(i) / 100).pelvis.y > 0.8 * Clips.idle0.pelvis.y { return Double(i) / 100 }; return 0.35 }()
    private static func gaitFacts(_ c: Clip, _ stride: Double) -> Gait {
        var q = Gait(stride: stride), lo = [Double](repeating: 1e9, count: 4), hi = lo.map { -$0 }, up: [Bool] = []; let M = 72
        for i in 0..<M { let p = c.pose(Double(i) / Double(M)); var low = 1e9; for l in 0..<4 { low = min(low, p[leg: l].y); lo[l] = min(lo[l], p[leg: l].z); hi[l] = max(hi[l], p[leg: l].z) }; up.append(low > 0.4) }
        q.mid = (0..<4).map { (lo[$0] + hi[$0]) / 2 }
        for i in 0..<M { if !up[i] { q.air.append(-1); continue }; var a = 0, b = 0; while a < M && up[(i - a - 1 + 2 * M) % M] { a += 1 }; while b < M && up[(i + b + 1) % M] { b += 1 }; q.air.append((Double(a) + 0.5) / Double(a + b + 1)) }
        return q
    }
    private static let walkG = gaitFacts(.walk, Clips.strideWalk), runG = gaitFacts(.run, Clips.strideRun)
    private static let spin = (Clip.loading.pose(0.02).spinner.phase - Clip.loading.pose(0).spinner.phase + 1).truncatingRemainder(dividingBy: 1) / 0.02 / Clip.loading.duration, spin0 = Clip.loading.pose(0).spinner.phase
    private let HIT = Clips.HIT, D = Clips.reachZ + 1.8

    var onState: ((Clip, Clip) -> Void)?, onHit: ((Side, Double, Double) -> Void)?, onMeow: ((Double) -> Void)?
    private var scale: Double, calm: Bool, W = Double.infinity, Hh = Double.infinity
    private var px0: Double, py0: Double, pt: Double?, hist: [(x: Double, y: Double, t: Double)] = [], seen = false
    private let shake = Shake()
    private var now = 0.0, hold = 0.0, holdX = 0.0, holdZ = 0.0, info = Shake.Info(), armed = true, lastShakeT = -1e9, coolUntil = -1e9, coolSoft = -1e9, fired: Clip?, blockSoft = false
    private var R = V2(), V = V2(), yaw = -1.12, yawV = 0.0, turnSign = 0.0, want = -1.12, Hp = V2(), dash: Double?, pushed = 0.0, about = false, pushSide = 0.0, stroll: (to: Double, w: Double)?
    private var auto: (t: Double, dur: Double, r: Double, s: Double, yaw: Double, x: Double, z: Double, px: Double, py: Double)?, restNext: (clip: Clip, style: Int?)?
    private var rapidStop = false
    private var speed = 0.0, gait = Clip.idle, phase = 0.0, idleT = 0.0, slowT = 0.0, fastT = 0.0, satur = 0.0, hop = 0.0, leap = 0.0, still = 0.0, ax0 = 0.0, ay0 = 0.0, grace = 0.0
    private var sitDuration = 0.0
    private var main = Main(.idle, 0), loading = false, loadUntil = 0.0, spinT = 0.0, spinA = 0.0, paw: Paw?, pawQ: [Side] = [], waiting: [Side]?, grip: Grip?
    private var cry: (t: Double, clock: Double, loud: Double, to: Double)?, wheel = (d: 0.0, dir: 1.0, rate: 0.0, until: -1e9, demo: -1e9)
    private var cur = [Double](repeating: 0, count: Pose.count), prv = [Double](repeating: 0, count: Pose.count), raw = [Double](repeating: 0, count: Pose.count), off = [Double](repeating: 0, count: Pose.count), vel = [Double](repeating: 0, count: Pose.count)
    private var bl: (dur: Double, t: Double, fresh: Bool)?, lastDt = 1.0 / 60, fxPhase = 0.0, eyesPhase = 0.0
    private var lag = (vx: 0.0, vz: 0.0, tx: 0.0, tz: 0.0, ax: 0.0, az: 0.0), tail = (x: 0.0, v: 0.0), look = (yaw: 0.0, ex: 0.0, ey: 0.0, w: 1.0), feet: [Foot]?
    private(set) var state = Clip.idle, out: Out?

    init(x: Double, y: Double, scale: Double, calm: Bool) {
        self.scale = scale; self.calm = calm; px0 = x; py0 = y; ax0 = x; ay0 = y
        R.x = fx(x) - D * sin(yaw); R.z = fz(y) - D * cos(yaw); Hp = V2(x: fx(x), z: fz(y)); Clips.idle0.read { p in for i in 0..<Pose.count { cur[i] = p[i] } }; prv = cur
    }
    private func fx(_ p: Double) -> Double { p / scale }
    private func fz(_ p: Double) -> Double { p / (scale * SE) }
    private func sx(_ x: Double) -> Double { x * scale }
    private func sy(_ z: Double) -> Double { z * scale * SE }
    private func stationary(_ n: Clip) -> Bool { n == .spinFall || n == .purr360 }
    private func isRest(_ n: Clip) -> Bool { n == .sit || n == .lieDown || n == .sleep }
    private func anchorHere() { ax0 = px0; ay0 = py0 }
    private func blend(_ d: Double) { bl = (d, 0, true) }
    private(set) var restStyle = Int.random(in: 0..<4)
    private func go(_ n: Clip, _ d: Double, _ t0: Double = 0) {
        if n == .lieDown { restStyle = (restStyle + Int.random(in: 1...3)) % 4 }
        if stationary(n) || stationary(main.name) || n == .wake { rapidStop = false }
        if stationary(main.name) { let y = cur[At.yaw]; yaw = wrap(yaw + y); want = wrap(want + y); prv[At.yaw] -= y; cur[At.yaw] = 0; yawV = 0 }
        if n == .sit {
            // Count only time actually seated, including after loading or a long turn.
            still = 0
            sitDuration = Double.random(in: RestTiming.seated)
        }
        main = Main(n, t0); blend(d)
    }

    // MARK: input
    func pointerMove(_ x0: Double, _ y0: Double, _ t0: Double) {
        guard x0.isFinite, y0.isFinite else { return }
        var t = t0; let x = clamp(x0, 0, W), y = clamp(y0, 0, Hh), d = hypot(x - px0, y - py0), gap = pt.map { t - $0 } ?? 1e9; if gap < 0 { t = pt! }
        let jump = d > 150 && (gap > 70 || !seen); px0 = x; py0 = y; pt = t; seen = true
        if jump { startDash(); shake.reset(); info = .init(); hist.removeAll(keepingCapacity: true) }
        hist.append((x, y, t)); if hist.count > 400 { hist.removeFirst(200) }
        if let a = auto, hypot(x - a.px, y - a.py) > 18 { auto = nil }
        if jump || auto != nil { return }
        if shake.add(x, y, t) { judge(t) }
    }
    private func judge(_ t: Double) {
        let r = shake.read(t); info = r; if r.n >= 2 { lastShakeT = t }
        if !r.hard && !r.soft { return }
        if main.name == .spinFall || grip != nil || !armed || t < coolUntil { return }
        if r.soft && (blockSoft || t < coolSoft || main.name == .purr360) { return }
        fired = r.hard ? .spinFall : .purr360; armed = false
    }
    // Ground speed at the current scale. Keep large skins readable and let
    // small ones cross a desktop without taking several seconds per screen.
    private var sprint: Double { clamp(970 * sqrt(scale), 760, 1380) / scale }
    private func startDash() {
        if dash == nil { dash = 0 }
    }
    func scroll(_ dx: Double, _ dy: Double, _ t: Double) {
        let d = abs(dy) >= abs(dx) ? dy : dx; if d == 0 || !d.isFinite { return }
        wheel.d += clamp(d, -600, 600); wheel.dir = sgn(d); wheel.until = max(wheel.until, (now == 0 ? t : min(t, now + 100)) + 160)
    }
    func press(_ side: Side, _ x: Double, _ y: Double, _ t: Double) {
        pointerMove(x, y, t); auto = nil; restNext = nil; still = 0; anchorHere(); grace = 0
        if main.name == .spinFall || grip?.on == true { return }
        if waiting != nil { waiting!.append(side); if waiting!.count > 3 { waiting!.removeFirst() }; return }
        // A click can arrive before the first frame of a long sweep.
        if hypot(fx(px0) - R.x, fz(py0) - R.z) > D + 24 { startDash() }
        if dash != nil { rouse(true); waiting = [side]; return }
        strike(side)
    }
    private func rouse(_ quick: Bool) {
        let n = main.name; func up(_ d: Double) { go(.idle, d); gait = .idle; idleT = 0 }
        if n == .sit || n == .loading || n == .roll || n == .lieDown && main.t < Brain.sitAt + 0.12 { up(0.17) }
        else if n == .purr360 { up(0.14) }
        else if n == .lieDown || n == .sleep { go(.wake, n == .sleep ? 0.05 : 0.12); main.full = !quick; if quick && !calm { hop = 1 } }
        else if n == .wake && quick && main.full { if main.t > Brain.riseAt { up(0.16) } else { main.full = false } }
    }
    private func strike(_ side: Side) {
        if main.name == .purr360 { go(.idle, 0.12) }
        if isRest(main.name) || main.name == .wake || main.name == .loading || main.name == .roll { go(.idle, 0.13); idleT = 0; gait = .idle }
        if paw == nil { paw = Paw(side); pawQ = []; return }
        if pawQ.count < 3 { pawQ.append(side) } else { pawQ[2] = side }
    }
    func meow(_ l: Double) {
        if main.name == .spinFall { return }
        let loud = clamp(l); still = 0; grace = 0; anchorHere(); onMeow?(loud)
        if main.name == .lieDown || main.name == .sleep || main.name == .wake { go(.idle, 0.16); idleT = 0; gait = .idle }
        guard var c = cry else { cry = (0, 0, loud, loud); return }
        c.to = loud
        if c.t > Clips.meowDown { let v = Clips.meowAt(c.t); var a = 0.05, b = Clips.meowUp; for _ in 0..<12 { let m = (a + b) / 2; if Clips.meowAt(m) < v { a = m } else { b = m } }; c.t = a } else if c.t > Clips.meowUp { c.t = Clips.meowUp }
        cry = c
    }
    @discardableResult func grab(height: Double, dy: Double, until: Double = .infinity) -> Bool {
        if main.name == .spinFall { return false }
        auto = nil; stroll = nil; restNext = nil; waiting = nil; paw = nil; pawQ = []; grace = 0
        if main.name != .idle { go(.idle, 0.16); idleT = 0; gait = .idle }
        grip = Grip(g: grip?.g ?? 0, h: height, dy: dy, off: grip?.off ?? 0, t: grip?.t ?? 0, until: until); return true
    }
    func drop() { grip?.on = false }
    func trigger(_ name: Clip, rest style: Int? = nil) {
        if let g = grip, g.until < .infinity { drop() }
        auto = nil; dash = nil; stroll = nil; restNext = nil
        func rest() { still = 0; anchorHere(); grace = 24 }
        if let side: Side = name == .pawLeft ? .left : name == .pawRight ? .right : name == .pawBoth ? .both : nil { if main.name != .spinFall { strike(side); still = 0 }; return }
        paw = nil; pawQ = []; waiting = nil
        if stationary(name) { fired = name; armed = false; rest(); return }
        if name == .meow { meow(1); return }
        if name == .stretch { rest(); grab(height: 0, dy: 0, until: now + 2400); return }
        if name == .roll { wheel.dir = 1; wheel.rate = 1800; wheel.demo = now + 1600; wheel.until = wheel.demo; rest(); return }
        if name == .loading { loadUntil = now + 4000; rest(); return }
        if name == .walk || name == .run {
            let run = name == .run && !calm, r = run ? 135.0 : 46, v = run ? 340.0 : 105, cxs = W.isFinite ? fx(W / 2) - R.x : 1, czs = Hh.isFinite ? fz(Hh / 2) - R.z : 0, s = cxs * cos(yaw) - czs * sin(yaw) >= 0 ? 1.0 : -1
            rouse(true); if main.name == .spinFall { return }
            auto = (0, TAU * r / v, r, s, yaw, fx(px0), fz(py0), px0, py0); rest(); return
        }
        rest()
        if isRest(name) {
            if abs(wrap(restYaw() - yaw)) > 0.05 || main.name == .spinFall { if main.name != .idle { go(.idle, 0.16); idleT = 0 }; gait = .idle; restNext = (name, style); return }
            settleInto(name, style)
        } else if name == .idle { go(.idle, 0.16); idleT = 0; gait = .idle } else { go(name, 0.32); main.full = true }
    }
    private func settleInto(_ n: Clip, _ style: Int?) {
        restNext = nil
        still = 0
        go(n, n == .lieDown ? 0.16 : 0.32)
        // Only an explicit preview can pin a pose, for this single nap.
        if n == .lieDown, let style, (0...3).contains(style) { restStyle = style }
    }
    private func pointerVel() -> (x: Double, y: Double) {
        guard hist.count >= 2, let l = hist.last else { return (0, 0) }
        let t0 = max(now, l.t) - 50; var i = hist.count - 1; while i > 0 && hist[i].t > t0 { i -= 1 }
        var a = hist[i]; if a.t < t0 && i + 1 < hist.count { let b = hist[i + 1], u = clamp((t0 - a.t) / max(1, b.t - a.t)); a = b.t - a.t > 120 ? b : (mix(a.x, b.x, u), mix(a.y, b.y, u), 0) }
        return ((l.x - a.x) / 0.05, (l.y - a.y) / 0.05)
    }
    private func restYaw() -> Double {
        let y0 = wrap(yaw), lo = -1.35, hi = -0.5
        func off(_ a: Double) -> Double { let x = sx(fx(px0) - D * sin(a)), y = sy(fz(py0) - D * cos(a)); return 0.06 * max(0, 20 - x / scale, x / scale - (W / scale - 20)) + (y > 60 * scale && y < Hh ? 0 : 50) }
        if y0 > lo && y0 < hi && off(y0) == 0 { return y0 }
        var best = 0.0, bd = 1e9; for i in -20...20 { let a = Double(i) * .pi / 20, d = abs(wrap(a - y0)) + 3 * abs(wrap(a - clamp(a, lo + 0.25, hi - 0.25))) + off(a); if d < bd { bd = d; best = a } }
        return best
    }

    // The partner can choose its own reach point on the same projected floor.
    // Only physical input belongs in the velocity and shake histories.
    private var guidedPace: Double?
    private var attention: CGPoint?
    private var handingOff = false
    private var curiosity = 0.0, focusTime = 0.0
    func lookAt(_ point: CGPoint) {
        if attention == nil { focusTime = 0 }
        attention = point
    }
    func wakeForPlay() {
        hist.removeAll(keepingCapacity: true)
        shake.reset()
        info = .init()
        hold = 0
        pt = nil
        seen = false
        still = 0
        grace = 0
        anchorHere()
        rouse(false)
    }
    func guide(to point: CGPoint, pace: Double) {
        px0 = point.x
        py0 = point.y
        attention = nil
        guidedPace = pace
        still = 0
        anchorHere()
    }
    // Turn about the forepaws, using the same stepping turn as a seated rest.
    func faceDish(_ angle: Double) {
        settleHere()
        if stroll == nil { stroll = (angle, 138 / D) }
    }
    func settleHere() {
        attention = nil
        guidedPace = nil
        still = 0
        anchorHere()
    }
    func resumeFollowing(_ point: CGPoint) {
        attention = nil
        guidedPace = nil
        if paw != nil { paw = nil; pawQ = []; blend(0.14) }
        if grip != nil { grip = nil; blend(0.16) }
        rouse(true)
        px0 = point.x
        py0 = point.y
        still = 0
        grace = 0
        anchorHere()
        handingOff = true
        // Queue a press until the paws can reach the mouse.
        if hypot(fx(px0) - R.x, fz(py0) - R.z) > D + 5 { startDash() }
    }

    // MARK: following
    private func moveRoot(_ h: Double, _ H: V2, _ vp: V2) {
        var dx = H.x - R.x, dz = H.z - R.z, d = max(hypot(dx, dz), 1e-300); if d == 1e-300 { d = 1e-6 }
        if guidedPace != nil && d < 0.01 {
            dx = sin(yaw) * 0.01; dz = cos(yaw) * 0.01; d = 0.01
        }
        let ps = hypot(vp.x, vp.z * DEPTH)
        if !about && pushed > 7 && ps > 110 && hold == 0 && stroll == nil { about = true }
        if about && (ps < 70 || hold != 0 || dx * vp.x + dz * vp.z > 0.3 * D * hypot(vp.x, vp.z)) { about = false }
        let lead = mix(0.045, 0.115, ss(150, 420, ps)) * (1 - hold); var lx = vp.x * lead, lz = vp.z * lead; let ll = hypot(lx, lz), lm = 1.6 * D; if ll > lm { lx *= lm / ll; lz *= lm / ll }
        let ax = dx + lx, az = dz + lz
        if let s = stroll { want = wrap(want + clamp(wrap(s.to - want), -s.w * h, s.w * h)) } else if guidedPace != nil && d > 1 { want = atan2(dx, dz) } else if about { want = atan2(vp.x, vp.z) } else if hold < 0.3 && hypot(ax, az) > mix(0.45, 0.2, ss(150, 420, ps)) * D { want = atan2(ax, az) }
        var e = wrap(want - yaw); if abs(e) > 2.6 && turnSign == 0 { turnSign = sin(yaw) > 0 ? -1 : 1 }
        if abs(e) > 2.4 && turnSign != 0 && sgn(e) != turnSign { e += TAU * turnSign } else { turnSign = abs(e) > 0.6 ? sgn(e) : 0 }
        let a = 21 * 21 * e - 2 * 21 * yawV; yawV = clamp(yawV + a * h, -17, 17); yaw = wrap(yaw + yawV * h)
        let ox = R.x, oz = R.z
        if let pace = guidedPace {
            // Turn first, then accelerate. Use the existing gait/feet solver for
            // each substep, including braking and small backward adjustments.
            let facing = max(0, cos(want - yaw))
            let travel = d - D
            let desired = clamp(travel * 9, -65, pace) * facing * facing
            let along = (V.x * dx + V.z * dz) / d
            let step = (along + (desired - along) * (1 - exp(-h / 0.064))) * h
            R.x += dx / d * step
            R.z += dz / d * step
            V.x = (R.x - ox) / h
            V.z = (R.z - oz) / h
            return
        }
        if stroll != nil { let gx = H.x - D * sin(yaw) - R.x, gz = H.z - D * cos(yaw) - R.z, l = hypot(gx, gz), k = min(1, 700 * h / (l == 0 ? 1 : l)); R.x += gx * k; R.z += gz * k }
        else if d > D {
            // A stream of fast events can outrun the cat just like a single
            // jump. Limit travel per second, never the remaining separation.
            let gap = d - D
            let ux = dx / d, uz = dz / d
            let limit = sprint / hypot(ux, uz * DEPTH)
            let step: Double
            if dash != nil || gap > 24 {
                // Carry forward momentum through retargets. On a reversal,
                // turn into the new heading before accelerating again.
                let along = max(0, V.x * ux + V.z * uz)
                let facing = ux * sin(yaw) + uz * cos(yaw)
                let throttle = mix(0.18, 1, ss(-0.4, 0.92, facing))
                let speed = min(along + limit * h / 0.095, limit * throttle, gap / 0.060 + 35)
                step = min(gap, speed * h)
                dash = gap - step > 5 ? speed : nil
            } else {
                step = min(limit * h, gap * (1 - exp(-h / 0.026)))
            }
            R.x += ux * step
            R.z += uz * step
        } else { dash = nil }
        if stroll == nil && dash == nil {
            dx = H.x - R.x; dz = H.z - R.z; d = hypot(dx, dz); if d == 0 { d = 1e-6 }
            let sY = sin(yaw), cY = cos(yaw), al = d < 0.45 * D ? 1 : ss(-0.1, 0.7, (dx * sY + dz * cY) / d), gx = dx - D * sY, gz = dz - D * cY, gl = hypot(gx, gz), gd = hypot(gx, gz * DEPTH)
            let cap = 200 * (gl / (gd == 0 ? 1 : gd)) * al * (1 - 0.92 * ss(260, 700, ps)) * (d < D + 0.5 ? 1 : 0.4) * (about ? 0.15 : 1)
            let skip = ss(4, 13, pushed) * (1 - ss(95, 125, ps)), f = vp.x * sY + vp.z * cY, st = (1 - 0.85 * skip * ss(4, 25, -f)) * min(gl * (1 - exp(-h / 0.06)), cap * h)
            if gl > 1e-6 { R.x += gx / gl * st; R.z += gz / gl * st }
            if f < -4 {
                pushed = min(60, pushed - f * h * hypot(sY, cY * DEPTH)); let sd = vp.x * cY - vp.z * sY, big = abs(sd) > 0.3 * ps
                if big ? pushed < 10 : pushSide == 0 { pushSide = big ? (sd > 0 ? -1 : 1) : sY > 0 ? 1 : -1 }
                let k = min(5.5 * skip * -f, 430) * h; R.x += cY * k * pushSide; R.z -= sY * k * pushSide
            } else { pushed = max(0, pushed - 40 * h - max(0, f) * h); if pushed == 0 { pushSide = 0 } }
        }
        V.x = (R.x - ox) / h; V.z = (R.z - oz) / h
    }
    private func matchPhase(_ n: Clip) -> Double {
        guard let feet else { return 0 }; var best = 0.0, bd = 1e9; let c = cos(yaw), s = sin(yaw)
        for i in 0..<24 { let p = n.pose(Double(i) / 24); var d = 0.0; for l in 0..<4 { let f = feet[l], lz = (f.x - R.x) * s + (f.z - R.z) * c; d += (lz - p[leg: l].z) * (lz - p[leg: l].z) + 2 * (f.y - p[leg: l].y) * (f.y - p[leg: l].y) }; if d < bd { bd = d; best = Double(i) / 24 } }
        return best
    }

    // MARK: one frame
    func update(_ dt0: Double, _ t: Double) -> Out {
        var dt = clamp(dt0, 0, 0.05)
        let frameStart=now
        if let last=hist.last, last.t>frameStart, last.t<=t,
           t-frameStart<22, t-frameStart>4, hist.count==1 || hist[hist.count-2].t<=frameStart {
            hist[hist.count-1].t = min(last.t,frameStart+0.5)
        }
        now = t; if dt < 1e-4 { if let out { return out }; dt = 1e-4 }
        // Down, drag and demo events can share a display tick. Pursue the
        // final destination from the live pose after all events have landed.
        if handingOff {
            handingOff = false
            Hp = V2(x: fx(px0), z: fz(py0))
            if hypot(Hp.x - R.x, Hp.z - R.z) > D + 5 { startDash() }
        }
        let pv = pointerVel(), ps = hypot(pv.x, pv.y), moved = hypot(px0 - ax0, py0 - ay0); still += dt
        let need = max(grace, main.name == .sleep || main.name == .lieDown ? 5 : isRest(main.name) ? 3.5 : 2.5), stirred = moved > need
        if info.n != 0 && now - lastShakeT >= 349 { info = .init() }
        if now - lastShakeT >= 349 && now > coolUntil && !stationary(main.name) { armed = true; blockSoft = false }
        if guidedPace != nil { still = 0 }
        if let g = grip { still = 0; if now > g.until { drop() } }
        if let n = fired {
            fired = nil
            if !(n == .purr360 && main.name == .spinFall) {
                paw = nil; pawQ = []; waiting = nil; stroll = nil; auto = nil; dash = nil; go(n, 0.1); main.hx = hold > 0 ? holdX : Hp.x; main.hz = hold > 0 ? holdZ : Hp.z; main.len = fx(info.len == 0 ? 40 : info.len)
                if n == .purr360 { armed = true; main.far = 0 }; blockSoft = true
            }
        }
        wheel.rate += ((now < wheel.demo ? 1800 : abs(wheel.d) / dt) - wheel.rate) * (1 - exp(-dt / 0.14)); wheel.d = 0; let rolling = now < wheel.until
        if rolling && main.name != .roll && main.name != .spinFall && paw == nil && waiting == nil && grip == nil {
            auto = nil; stroll = nil; restNext = nil; go(.roll, 0.15); if dash == nil && speed < 20 { stroll = (65 * DEG * (sin(yaw) > 0 ? 1 : -1), 260 / D) }
        }
        let m = main, dur = m.name.duration, alt = calm && stationary(m.name) ? 1.5 : dur
        if m.name == .spinFall {
            m.t += dt / alt; still = 0; anchorHere(); if m.t >= 1 { go(.idle, 0.12); gait = .idle; idleT = 0; coolUntil = now + 1200; armed = false; if hypot(fx(px0) - R.x, fz(py0) - R.z) > D + 30 { startDash() } }
        } else if m.name == .purr360 {
            m.t += dt / alt; still = 0; anchorHere(); m.far = hypot(fx(px0) - m.hx, fz(py0) - m.hz) > max(80, m.len * 1.2) ? m.far + dt : 0; let gone = m.far > 0.14
            if m.t >= 1 || gone { go(.idle, gone ? 0.14 : 0.1); gait = .idle; idleT = 0; coolSoft = now + 1200 }
        } else if m.name == .wake {
            let fast = !m.full; m.t += dt / (fast ? 0.26 / Brain.riseAt : dur); if m.full && (moved > max(26, grace) || ps > 260 && moved > grace + 8) { rouse(true) }
            if fast ? m.t >= Brain.riseAt : m.t >= 1 { go(.idle, fast ? 0.18 : 0.05); gait = .idle; idleT = 0; still = 0; anchorHere(); grace = 0 }
        } else if isRest(m.name) {
            m.t += dt / dur
            if stirred || loading && paw == nil { rouse(moved > 26 || ps > 260 || loading) } else if m.name == .lieDown && m.t >= 1 { go(.sleep, 0.05) } else if m.name == .sit && still >= sitDuration { go(.lieDown, 0.12, Brain.sitAt) }
        } else if m.name == .loading { m.t += dt / dur }
        else if m.name == .roll {
            still = 0; let v = rolling ? wheel.dir * mix(1.15, 3, ss(250, 4500, wheel.rate)) : (sgn(m.v) == 0 ? 1 : sgn(m.v)) * max(abs(m.v), 3.3); m.v += (v - m.v) * (1 - exp(-dt / 0.07))
            let p0 = m.t - 0.9; m.t += m.v * dt; m.sum += abs(m.v) * dt; let p1 = m.t - 0.9, landed = p0.rounded(.down) != p1.rounded(.down) || calm
            if !rolling && landed && (m.sum > 0.6 || calm) { m.t = calm ? m.t : 0.9; go(.idle, 0.26); gait = .idle; idleT = 0; anchorHere(); grace = 0 }
        }
        if stirred && main.name != .wake {
            // A fast vertical pass spans more ground because of the tilted camera.
            // Compare dominant-axis speed with reach over a nominal 60 Hz tick.
            let depthRun = abs(pv.y) > abs(pv.x)
            var advance = depthRun ? abs(pv.y)/SE : abs(pv.x)
            if hist.count >= 2 {
                let a=hist[hist.count-2], b=hist[hist.count-1], ms=b.t-a.t
                if ms>3 && ms<32 && t-b.t<32 {
                    let step = depthRun ? abs(b.y-a.y)/SE : abs(b.x-a.x)
                    advance = max(advance,step*1000/ms)
                }
            }
            rapidStop = advance > 60 * D * scale
            still = 0; anchorHere(); grace = 0; if stroll != nil && moved > 0 { stroll = nil } }
        if paw != nil || dash != nil || auto != nil { still = min(still, 0.05) }

        let isLoad = loading || now < loadUntil, shaking = grip == nil && info.n >= 2 && !stationary(main.name) && auto == nil
        if var g = grip { g.off += ((g.on ? g.dy : 0) - g.off) * (1 - exp(-dt / 0.06)); grip = g }
        let px = fx(px0), pz = fz(py0 + (grip?.off ?? 0)); var vp = V2(x: pv.x / scale, z: pv.y / (scale * SE)), T = V2(x: px, z: pz)
        if shaking {
            let hx = fx(info.x), hz = fz(info.y); if hold < 0.02 { holdX = hx; holdZ = hz }; holdX += (hx - holdX) * (1 - exp(-dt / 0.1)); holdZ += (hz - holdZ) * (1 - exp(-dt / 0.1))
            if hypot(px - holdX, pz - holdZ) > fx(info.len) * 1.25 + 40 { info = .init() }
        }
        hold += ((shaking ? 1 : 0) - hold) * (1 - exp(-dt / 0.05)); if hold < 0.003 { hold = 0 }
        if hold != 0 { T.x = mix(T.x, holdX, hold); T.z = mix(T.z, holdZ, hold); vp.x *= 1 - hold; vp.z *= 1 - hold }
        if main.name == .purr360 { T = V2(x: main.hx, z: main.hz); vp = V2() }
        if var A = auto {
            A.t += dt; let u = min(1, A.t / A.dur), k = (u - sin(TAU * u) / TAU * 0.35) * TAU, cx = A.x + A.s * A.r * cos(A.yaw), cz = A.z - A.s * A.r * sin(A.yaw), a = A.yaw - A.s * .pi / 2 + A.s * k
            let q = V2(x: cx + A.r * sin(a), z: cz + A.r * cos(a)); vp = V2(x: (q.x - Hp.x) / dt, z: (q.z - Hp.z) / dt); T = q; auto = u >= 1 ? nil : A
        }
        if restNext != nil && (stirred || main.name != .idle) { restNext = nil }
        if let r = restNext, stroll == nil, hypot(px - R.x - D * sin(yaw), pz - R.z - D * cos(yaw)) < 6 { let y = restYaw(); if abs(wrap(y - yaw)) > 0.05 { stroll = (y, 150 / D) } else { settleInto(r.clip, r.style) } }
        let resting = main.name == .idle && grip == nil && paw == nil && dash == nil && hold == 0 && gait == .idle && restNext == nil
        if resting && stroll == nil && (isLoad ? still > 0.2 : rapidStop ? still >= 0.5 - 1e-6 : still > 0.5 + 1e-6) { let y = restYaw(); if abs(wrap(y - yaw)) > 0.25 { stroll = (y, 95 / D) } }
        if resting && stroll == nil, let c = cry, c.t < 0.5, cos(yaw) < 0.45 { stroll = (restYaw(), 330 / D) }
        if let s = stroll, abs(wrap(s.to - yaw)) < 0.03 || paw != nil { stroll = nil }
        if main.name == .spinFall && main.t > 0.05 && main.t < 0.4 { yaw = wrap(yaw + wrap(HERO - yaw) * min(1, dt / (0.4 - main.t) / 3.6)); want = yaw }
        if main.name != .spinFall && !isRest(main.name) && !(main.name == .wake && main.full) {
            let n = max(1, Int((dt / 0.006).rounded(.up))), h = dt / Double(n); var vx = 0.0, vz = 0.0
            for i in 1...n { let u = Double(i) / Double(n); moveRoot(h, V2(x: mix(Hp.x, T.x, u), z: mix(Hp.z, T.z, u)), vp); vx += V.x / Double(n); vz += V.z / Double(n) }
            V = V2(x: vx, z: vz)
        } else { V = V2(); yawV *= exp(-dt / 0.05) }
        Hp = T; let cy = cos(yaw), syw = sin(yaw), deep = hypot(syw, cy * 0.72), fwd = V.x * syw + V.z * cy, vNow = hypot(V.x, V.z)
        speed += (hypot(fwd, 0.45 * (V.x * cy - V.z * syw)) - speed) * (1 - exp(-dt / 0.045))
        if let q = waiting { let ex = hypot(px - R.x, pz - R.z) - D, eta = dash.map { ex / max($0, 1) } ?? 0; if dash == nil || eta < 0.07 { waiting = nil; for s in q { strike(s) } } }

        // gait
        let pace = speed * deep
        if main.name == .idle {
            let was = gait; if grip != nil && gait == .run { gait = .walk }; slowT = pace < 9 ? slowT + dt : 0
            if calm { gait = pace > 20 ? .walk : slowT > 0.050001 ? .idle : gait }
            else if gait == .run { if pace < 130 { gait = pace < 20 ? .idle : .walk } }
            else if pace > 185 && grip == nil && { fastT += dt; return fastT > 0.07 * (1 - ss(190, 290, pace)) }() { gait = .run }
            else if gait == .walk { if slowT > 0.050001 { gait = .idle } }
            else if pace > 20 && stroll == nil { gait = .walk }
            if pace <= 185 { fastT = 0 }
            if gait != was { if gait == .idle { idleT = 0; blend(0.17) } else { phase = matchPhase(gait); blend(was == .idle ? 0.13 : 0.11) } }
            if gait == .idle { idleT += dt / Clip.idle.duration }
        }
        var stretchK = 1.0, lp = 0.0; satur = 0
        if main.name == .idle && gait != .idle {
            let run = gait == .run, G = run ? Brain.runG : Brain.walkG; stretchK = clamp(speed / (G.stride * (run ? 2.9 : 2.4)), 1, mix(1.32, 1.8, pow(cy, 4)))
            var rate = (abs(fwd) > 0.4 * vNow ? fwd : 0) / (G.stride * stretchK); let top = (run ? 4.6 : 3.5) * 1.02; satur = run || calm ? ss(1, 1.25, abs(rate) / top) : 0
            if run && satur > 0 { let over = clamp(abs(rate) / top, 1, 4), air = G.airAt(phase); rate = sgn(rate) * (air >= 0 ? mix(top, 2.7, ss(1, 2, over)) : top * mix(1, 1.45, ss(1, 2, over))); lp = air >= 0 ? sin(.pi * air) * 9 * ss(1, 2.4, over) : 0 } else { rate = clamp(rate, -top, top) }
            if run && abs(rate) < 1.6 { rate = rate < -0.3 ? rate : 1.6 }; phase = frac(phase + rate * dt)
        }
        leap += (lp - leap) * (1 - exp(-dt / 0.03))
        if main.name == .idle && paw == nil && waiting == nil && dash == nil && auto == nil && stroll == nil && hold == 0 && gait == .idle && restNext == nil && (resting || calm) { if isLoad { if still > 0.22 { go(.loading, 0.3) } } else if (rapidStop ? still >= 1 - 1e-6 : still > 1.000001) { go(.sit, 0.34) } }
        if main.name == .loading { if stirred { go(.idle, 0.16); gait = .idle; idleT = 0 } else if !isLoad { go(.sit, 0.2, main.t.truncatingRemainder(dividingBy: 1)) } }

        // pose
        var P: Pose; let n = main.name
        if n == .idle {
            if gait == .idle { P = Clips.idle(calm ? 0 : frac(idleT)) } else if calm && satur > 0 { P = Clips.idle0 }
            else { P = gait.pose(phase); if stretchK > 1 { let mid = (gait == .run ? Brain.runG : Brain.walkG).mid; for l in 0..<4 { P[leg: l].z = mid[l] + (P[leg: l].z - mid[l]) * stretchK } } }
        } else if n == .sleep || (!calm && (n == .lieDown || n == .wake)) {
            let time = n == .sleep ? 2.1 + 3.6 * frac(main.t)
                : n == .wake ? 5.7 + 2.8 * clamp(main.t) : 2.1 * clamp(main.t)
            P = Study.rest(restStyle, calm ? 2.1 : time)
        } else if calm && n == .roll { P = Clips.roll(0.86) } else if calm && stationary(n) { P = n.pose(n == .spinFall ? 0.74 : 0.5); if n == .purr360 { P.root.yaw = 0 } } else { P = n.pose(n.loop ? frac(main.t) : min(1, main.t), yaw) }
        if paw != nil { pawLayer(&P, dt) }
        if var g = grip {
            let near = dash == nil && hypot(px - R.x, pz - R.z) < D + 34; g.t += dt; g.g += ((g.on && near && n == .idle ? 1 : 0) - g.g) * (1 - exp(-dt / 0.075)); grip = g
            if n == .spinFall || !g.on && g.g < 0.01 { grip = nil } else {
                let S = Clips.stretchAt(calm ? 0 : frac(g.t / 2.8), g.h), k = g.g
                P.flat { p in S.read { s in for i in 0..<Pose.count { let q = groupOf[i]; let w = q == Group.pelvis ? 0.85 : q == Group.chest || q == Group.head || q == Group.tail ? 0.9 : q == Group.earL || q == Group.earR || q == Group.leg || q == Group.leg + 1 ? 1 : 0; if w > 0 { p[i] = mix(p[i], s[i], k * w) } } } }
                P.legBL.z -= 5 * k; P.legBR.z -= 5 * k
            }
        }
        if var c = cry { c.t += dt / 1.1; c.clock += dt; c.loud += (c.to - c.loud) * (1 - exp(-dt / 0.05)); still = min(still, 0.1); if c.t >= 1 || n == .spinFall { cry = nil } else { cry = c; Clips.scream(&P, Clips.meowAt(c.t), c.loud, calm ? 0 : c.clock) } }
        let legHit = paw?.side.legs ?? ((grip?.g ?? 0) > 0.02 ? [0, 1] : [])

        // blend from what was on screen
        let NN = Pose.count; P.read { p in for i in 0..<NN { raw[i] = p[i] } }
        if var b = bl {
            if b.fresh { b.fresh = false; for i in 0..<NN { var x = cur[i] - raw[i], v = cur[i] - prv[i]; if angular[i] { x = wrap(x); v = wrap(v) }; v /= lastDt; let lim = 3 * abs(x) / b.dur; off[i] = x; vel[i] = v * x > 0 ? sgn(v) * min(abs(v), lim * 0.5) : sgn(v) * min(abs(v), lim) } }
            b.t += dt; func q(_ T: Double) -> (Double, Double) { let u = min(1, b.t / T), u3 = u * u * u, u4 = u3 * u, u5 = u4 * u; return (1 - 10 * u3 + 15 * u4 - 6 * u5, (u - 6 * u3 + 8 * u4 - 3 * u5) * T) }
            let a = q(b.dur), z = q(b.dur * 1.6); for i in 0..<NN where !unblended[i] { let k = groupOf[i] == Group.tail ? z : a; raw[i] += off[i] * k.0 + vel[i] * k.1 }
            P.flat { p in for i in 0..<NN where !unblended[i] { p[i] = raw[i] } }
            P.fx.zzz = clamp(P.fx.zzz); P.fx.hearts = clamp(P.fx.hearts); P.fx.stars = clamp(P.fx.stars); P.fx.impactL = clamp(P.fx.impactL); P.fx.impactR = clamp(P.fx.impactR); P.fx.purr = clamp(P.fx.purr); P.fx.meow = clamp(P.fx.meow); P.fx.loud = clamp(P.fx.loud)
            P.eyes.open = clamp(P.eyes.open); P.eyes.happy = clamp(P.eyes.happy); P.eyes.dizzy = clamp(P.eyes.dizzy); for l in 0..<4 { P[leg: l].curl = clamp(P[leg: l].curl); if P.root.roll == 0 { P[leg: l].y = max(P[leg: l].y, 0) } }
            bl = b.t >= b.dur * 1.6 ? nil : b
        }
        swap(&prv, &cur); for i in 0..<NN { cur[i] = raw[i] }; lastDt = dt
        fxPhase = n == .sleep || n == .spinFall || n == .purr360 ? P.fx.phase : frac(fxPhase + dt * 0.35); P.fx.phase = fxPhase; if n == .spinFall { eyesPhase = P.eyes.phase } else { P.eyes.phase = eyesPhase }
        spinA += ((isLoad ? 1 : 0) - spinA) * (1 - exp(-dt / 0.06)); if spinA < 0.004 { spinA = 0; spinT = 0 } else { spinT += dt * Brain.spin }; P.spinner.alpha = min(1, spinA * 1.02); P.spinner.phase = frac(Brain.spin0 + spinT)
        secondary(&P, dt, vp, attention.map { fx($0.x) } ?? px, attention.map { fz($0.y) } ?? pz); hop = max(0, hop - dt / 0.3)
        let lift = calm ? 0 : leap + 11 * sin(.pi * hop) + 4.5 * ss(9, 15, abs(yawV)) * (n == .idle ? 1 : 0); if lift > 0 { P.root.y += lift; P.shadow.scale *= 1 - 0.012 * lift; P.shadow.alpha *= 1 - 0.015 * lift }
        placeFeet(&P, dt, n, legHit, lift); P.root.yaw += yaw
        let s: Clip = n == .spinFall ? n : paw != nil ? paw!.side.clip : grip?.on == true ? .stretch : cry != nil ? .meow : n == .purr360 || n == .roll ? n : isLoad ? .loading : n == .idle ? (stroll != nil ? .walk : gait) : n
        let o = Out(pose: P, x: sx(R.x), y: sy(R.z), scale: scale, hx: px0, hy: py0, grip: grip.flatMap { $0.g > 0.02 ? (sx($0.x), sy($0.z), $0.g) : nil }, away: hypot(sx(R.x + D * sin(yaw)) - px0, sy(R.z + D * cos(yaw)) - py0)); out = o
        if s != state { let prev = state; state = s; onState?(s, prev) }
        if let p = paw, p.now { p.now = false; onHit?(p.side, px0, py0) }
        return o
    }

    private func pawLayer(_ P: inout Pose, _ dt: Double) {
        guard let w0 = paw else { return }; var paw = w0; let hurry = pawQ.isEmpty ? 1 : 1.7; paw.t += dt / paw.side.clip.duration * (paw.t < HIT ? hurry : hurry * 1.25)
        if paw.t >= HIT && !paw.hit { paw.hit = true; paw.now = true; paw.hx = Hp.x; paw.hz = Hp.z }
        if !pawQ.isEmpty && paw.hit && !paw.now && paw.t > HIT + 0.08 { paw = Paw(pawQ.removeFirst(), 0.1, true); self.paw = paw; blend(0.07) }
        if paw.t >= 1 { self.paw = nil; still = 0; return }
        let A = paw.side.clip.pose(paw.t, yaw), Z = paw.side.clip.pose(0, yaw), legs = paw.side.legs, mv = gait == .idle ? 0.0 : 1; paw.mv = paw.mv.map { $0 + (mv - $0) * (1 - exp(-dt / 0.05)) } ?? mv
        let e = (paw.chained ? 1 : ss(0, 0.1, paw.t)) * (1 - ss(0.76, 1, paw.t)), q = paw.mv!
        P.flat { p in A.read { a in Z.read { z in for i in 0..<Pose.count {
            let j = groupOf[i]; if j == Group.spinner || j == Group.shadow || i == At.fxPhase { continue }
            let leg = j - Group.leg, isLeg = leg >= 0 && leg < 4; if isLeg && legs.contains(leg) { p[i] = mix(p[i], a[i], e); continue }
            p[i] += (a[i] - z[i]) * (j == Group.fx ? 1 : isLeg ? 1 - q : j == Group.pelvis ? 1 - 0.55 * q : j == Group.root ? 1 - 0.6 * q : j == Group.chest ? 1 - 0.3 * q : 1 - 0.15 * q)
        } } } }
    }
    private func secondary(_ P: inout Pose, _ dt: Double, _ vp: V2, _ px: Double, _ pz: Double) {
        let n = main.name, free = n == .idle && !calm; look.w += ((free ? 1 : n == .sit || n == .loading ? 0.25 : 0) - look.w) * (1 - exp(-dt / 0.09)); let h = dt / 4
        for _ in 0..<4 {
            lag.vx += (V.x - lag.vx) * (1 - exp(-h / 0.03)); lag.vz += (V.z - lag.vz) * (1 - exp(-h / 0.03)); lag.ax += ((lag.vx - lag.tx) * 300 - lag.ax * 17) * h; lag.az += ((lag.vz - lag.tz) * 300 - lag.az * 17) * h
            lag.tx += lag.ax * h; lag.tz += lag.az * h; tail.v += ((clamp(yawV, -9, 9) * 0.075 - tail.x) * 210 - tail.v * 13) * h; tail.x += tail.v * h
        }
        if calm { return }
        func soft(_ v: Double, _ m: Double) -> Double { m * tanh(v / m) }
        let c = cos(yaw), s = sin(yaw), ex = lag.tx - lag.vx, ez = lag.tz - lag.vz, w = look.w, f = soft((ex * s + ez * c) * 0.02, 6) * w, sd = soft((ex * c - ez * s) * 0.016, 4) * w
        P.pelvis.z += f * 0.4; P.chest.z += f * 0.8; P.head.z += f * 1.35; P.head.y -= abs(f) * 0.3; P.chest.y -= abs(f) * 0.15; P.head.pitch += f * 0.022; P.pelvis.x += sd * 0.3; P.chest.x += sd * 0.6; P.head.x += sd * 1.1; P.head.roll -= sd * 0.02
        P.earL.pitch += max(0, -f) * 0.02; P.earR.pitch += max(0, -f) * 0.02; let q = soft(tail.x, 0.75) * w; P.tail.side -= q * 0.6; P.tail.curlSide -= q * 1.5; P.tail.curlUp += soft(f * 0.05, 0.3)
        let gx = px + vp.x * 0.12 - R.x, gz = pz + vp.z * 0.12 - R.z, gd = hypot(gx, gz); var ty = 0.0, tx = 0.0, tv = 0.0
        if free && gd > 0.5 * D { let a = wrap(atan2(gx, gz) - yaw); ty = clamp(a, -0.85, 0.85) * (abs(a) > 2.6 ? 0.3 : 1); tx = clamp(a * 1.4, -1, 1); tv = -clamp((D - gd) / D, 0, 0.6) - 0.35 * (paw != nil ? 1 : 0) }
        // A short, soft nose dip and ear flick while inspecting the floor.
        // Let it ease out on movement, including a real pointer interruption.
        if attention != nil || curiosity > 0.001 {
            focusTime += dt
            curiosity += ((attention == nil ? 0 : 1) - curiosity) * (1 - exp(-dt / 0.09))
            let interest = curiosity * w
            let sniff = interest * (0.65 + 0.35 * sin(focusTime * 13))
            P.head.y -= 4 * sniff
            P.head.pitch += 0.14 * sniff
            P.head.roll += 0.10 * interest * sin(5 * focusTime)
            P.earL.pitch += 0.16 * interest * sin(11 * focusTime)
            P.tail.side += 0.24 * interest * sin(6 * focusTime)
        }
        let kq = 1 - exp(-dt / 0.055); look.yaw += (ty * 0.8 - look.yaw) * kq; look.ex += (tx - look.ex) * kq; look.ey += (tv - look.ey) * kq
        P.head.yaw += look.yaw * w; P.head.roll -= look.yaw * 0.12 * w; P.eyes.lookX = clamp(P.eyes.lookX + look.ex * w, -1, 1); P.eyes.lookY = clamp(P.eyes.lookY + look.ey * w, -1, 1)
    }
    private func placeFeet(_ P: inout Pose, _ dt: Double, _ n: Clip, _ legHit: [Int], _ lift: Double) {
        let y = yaw + P.root.yaw, c = cos(y), s = sin(y), ox = R.x + P.root.x, oz = R.z + P.root.z, pinned = n == .idle || n == .sit || n == .loading, airborne = lift > 1.2 || !pinned
        var F = feet ?? (0..<4).map { let b = P[leg: $0]; return Foot(x: ox + b.x * c + b.z * s, z: oz - b.x * s + b.z * c, y: b.y) }
        var count = F.filter { $0.step != nil }.count; let vFoot = hypot(V.x, V.z * DEPTH) + abs(yawV) * 20, dur = clamp(0.17 - vFoot * 0.0002, 0.09, 0.17); var list: [(d: Double, l: Int)] = []
        for l in 0..<4 {
            let b = P[leg: l], bx = ox + b.x * c + b.z * s, bz = oz - b.x * s + b.z * c, hitting = legHit.contains(l); F[l].bx = bx; F[l].bz = bz; F[l].curl = b.curl; F[l].by = b.y
            if airborne || b.y > 0.9 || hitting { F[l].step = nil; F[l].down = false; let k = exp(-dt / (hitting ? 0.03 : airborne ? 0.05 : 0.04)); F[l].rx *= k; F[l].rz *= k; F[l].h *= k }
            else if var q = F[l].step {
                q.u = min(1, q.u + dt / q.dur); let e = ss(0, 1, q.u), k = q.tx == nil ? 1 : 1 - ss(0.35, 0.7, q.u), gx = bx + clamp(V.x * q.dur * 0.6, -14, 14), gz = bz + clamp(V.z * q.dur * 0.6, -14, 14)
                q.tx = k == 1 ? gx : mix(q.tx!, gx, k); q.tz = k == 1 ? gz : mix(q.tz, gz, k); F[l].rx = mix(q.x, q.tx!, e) - bx; F[l].rz = mix(q.z, q.tz, e) - bz; F[l].h = q.h * sin(.pi * q.u); F[l].curl = max(F[l].curl, 0.5 * sin(.pi * q.u)); F[l].step = q
                if q.u >= 1 { F[l].step = nil; F[l].down = true; F[l].h = 0 }
            } else {
                if !F[l].down { F[l].down = true } else { F[l].rx = F[l].x - bx; F[l].rz = F[l].z - bz }
                F[l].h *= exp(-dt / 0.03); if satur > 0 && gait != .idle { let k = exp(-dt / 0.05 * satur); F[l].rx *= k; F[l].rz *= k }
                list.append((hypot(F[l].rx, F[l].rz * DEPTH), l))
            }
        }
        list.sort { $0.d > $1.d }; let thr = speed < 14 && abs(yawV) < 0.6 && gait == .idle ? 2.2 : 9, mx = 17 * (gait == .run ? 1.4 : 1)
        for (d, l) in list where d > mx || d > thr && count < 2 && F[l ^ 1].step == nil { F[l].step = Step(u: 0, dur: d > mx ? dur * 0.75 : dur, x: F[l].x, z: F[l].z, h: clamp(3 + d * 0.35, 3, 9)); count += 1 }
        let cc = cos(yaw), si = sin(yaw)
        for l in 0..<4 {
            var x = F[l].bx + F[l].rx, z = F[l].bz + F[l].rz
            if var g = grip, paw == nil, legHit.contains(l) {
                var ex = Hp.x - (R.x + D * si), ez = Hp.z - (R.z + D * cc); let el = hypot(ex, ez); if el > 26 { ex *= 26 / el; ez *= 26 / el }
                g.x = R.x + D * si + ex; g.z = R.z + D * cc + ez; x += ex * g.g; z += ez * g.g; P.chest.x += (ex * cc - ez * si) * 0.15 * g.g; P.chest.z += (ex * si + ez * cc) * 0.15 * g.g; grip = g
            } else if let paw, legHit.contains(l) {
                let hp = paw.side.clip.pose(HIT, yaw)[leg: l], rx = legHit.count > 1 ? 0 : hp.x, rz = hp.z + 1.8, part = 0.25 / Double(legHit.count), w = ss(0.12, HIT, paw.t) * (1 - ss(0.56, 0.86, paw.t)), hx = paw.hit ? paw.hx : Hp.x, hz = paw.hit ? paw.hz : Hp.z
                var ex = hx - (R.x + rx * cc + rz * si), ez = hz - (R.z - rx * si + rz * cc); let el = hypot(ex, ez); if el > 26 { ex *= 26 / el; ez *= 26 / el }
                ex *= w; ez *= w; x += ex; z += ez; P.chest.x += (ex * cc - ez * si) * part; P.chest.z += (ex * si + ez * cc) * part
            }
            F[l].x = x; F[l].z = z; F[l].y = F[l].by + F[l].h; let dx = x - ox, dz = z - oz; P[leg: l] = Leg(x: dx * c - dz * s, y: F[l].y, z: dx * s + dz * c, curl: F[l].curl)
        }
        feet = F
    }

    // MARK: settings
    func setLoading(_ v: Bool) { loading = v; if !v { loadUntil = 0 } }
    func setCalm(_ v: Bool) { if calm != v { calm = v; blend(0.15) } }
    func setBounds(_ w: Double, _ h: Double) { W = w > 0 ? w : .infinity; Hh = h > 0 ? h : .infinity; let x = clamp(px0, 0, W), y = clamp(py0, 0, Hh); if x != px0 || y != py0 { px0 = x; py0 = y; hist = []; shake.reset(); startDash() } }
    func reframe(_ x: Double, _ y: Double) {
        let dx = px0 * (x-1), dy = py0 * (y-1)
        px0 += dx; py0 += dy
        ax0 += dx; ay0 += dy
        auto?.px += dx; auto?.py += dy
        hist.removeAll(keepingCapacity:true)
        shake.reset()
        shiftPose(fx(dx),fz(dy))
    }
    func setScale(_ v: Double) {
        if !(v > 0) || v == scale { return }
        let ax = fx(px0), az = fz(py0); scale = v; let kx = fx(px0) - ax, kz = fz(py0) - az
        shiftPose(kx,kz)
    }
    private func shiftPose(_ kx: Double, _ kz: Double) {
        R.x += kx; R.z += kz; Hp.x += kx; Hp.z += kz; holdX += kx; holdZ += kz; main.hx += kx; main.hz += kz; grip?.x += kx; grip?.z += kz; auto?.x += kx; auto?.z += kz; paw?.hx += kx; paw?.hz += kz
        if feet != nil { for l in 0..<4 { feet![l].x += kx; feet![l].z += kz; feet![l].step?.x += kx; feet![l].step?.z += kz; if feet![l].step?.tx != nil { feet![l].step!.tx! += kx; feet![l].step!.tz += kz } } }
    }
}
