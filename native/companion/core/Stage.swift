import AppKit
import IOSurface

/// A picture on screen that is painted straight into memory the screen reads from.
final class Patch {
    let layer = CALayer(); private var pool: [(IOSurface, CGContext)] = [], w = 0, h = 0
    init() { layer.actions = ["contents": NSNull(), "position": NSNull(), "bounds": NSNull(), "transform": NSNull(), "opacity": NSNull(), "hidden": NSNull(), "zPosition": NSNull()]; layer.isHidden = true }
    /// Paints `box` (points, y down); `at` is the spot in the box the layer hangs from, 0…1.
    func paint(_ box: CGRect, _ density: Double, _ H: Double, anchor: CGPoint, _ draw: (CGContext) -> Void) {
        let pw = Int(box.width * density), ph = Int(box.height * density); guard pw > 0, ph > 0 else { return }
        if pw != w || ph != h { w = pw; h = ph; pool = [] }
        var at = pool.firstIndex { !$0.0.isInUse }
        if at == nil, pool.count < 4 {
            guard let s = IOSurface(properties: [.width: w, .height: h, .bytesPerElement: 4, .pixelFormat: 0x42475241]), let cs = CGColorSpace(name: CGColorSpace.sRGB) else { return }
            IOSurfaceSetValue(s, kIOSurfaceColorSpace, cs.name! as CFString)
            guard let c = CGContext(data: s.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: s.bytesPerRow, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue) else { return }
            pool.append((s, c)); at = pool.count - 1
        }
        guard let at else { return }; let (s, c) = pool[at]; s.lock(options: [], seed: nil); memset(s.baseAddress, 0, s.bytesPerRow * h)
        c.saveGState(); c.translateBy(x: 0, y: Double(h)); c.scaleBy(x: density, y: -density); c.translateBy(x: -box.minX, y: -box.minY); draw(c); c.restoreGState(); c.flush(); s.unlock(options: [], seed: nil)
        layer.contents = s; layer.contentsScale = density; layer.anchorPoint = CGPoint(x: anchor.x, y: 1 - anchor.y); layer.bounds = CGRect(origin: .zero, size: box.size); layer.position = CGPoint(x: box.minX + anchor.x * box.width, y: H - box.minY - anchor.y * box.height)
    }
    func free() { layer.isHidden = true; layer.contents = nil; pool = []; w = 0 }
}

/// Runs the cat, the ball and the click spot in one screen-sized, see-through layer. Points are measured from the top left.
final class Stage {
    let idlePlay = IdlePlay()
    // Input precedes Brain.update. Disarm the old sleep immediately so the
    // wake-up frame cannot choose a deadline on behalf of the next nap.
    private var sleepingUndisturbed = false
    private func interruptPlay(at point: CGPoint? = nil) {
        sleepingUndisturbed = false
        if idlePlay.active { bumpAt = nil }
        idlePlay.interrupt(cat, yarn, at: point ?? pointer)
    }
    var fixedDirection: Int = -1
    var calmOverride = false
    var ballCenter: CGPoint { yarn.center }
    var ballRadius: Double { yarn.r }
    var carriesBall: Bool { held?.yarn == true }
    var holdingDish: Bool { idlePlay.meals.hasPress }
    var hasPress: Bool { held != nil || holdingDish }
    var hasManualPress: Bool { held?.demo == false || holdingDish }
    var pushing: Bool { held?.on == true }
    func suspend() {
        cancelDrag()
        appear(false)
        there=0
        puff=1
        popStart=nil
        puffs.forEach { $0.isHidden = true }
        ripples.forEach { $0.l.removeFromSuperlayer() }
        ripples.removeAll(keepingCapacity:true)
        catP.layer.isHidden=true
        root.isHidden=true
    }
    func touchesYarn(_ p: CGPoint) -> Bool { onYarn(p) }
    func cancelDrag() { idlePlay.meals.cancelPress(); interruptPlay(); endDemo(); if held != nil { letGo(now) } }
    func resetTarget(_ p: CGPoint) {
        cancelDrag()
        pointer = p
        there = 0
        here = false
        appear(true)
    }
    func demo(_ index: Int) {
        interruptPlay()
        endDemo()
        if held != nil { letGo(now) }
        load = 0
        cat.setLoading(false)
        cat.trigger(Clip.allCases[index])
    }
    func reduce(_ on: Bool) { calmOverride = on; if calm { interruptPlay() }; cat.setCalm(calm) }

    struct Set { var size = 1.0, coat = "black", yarn = false, sound = false, smooth = false, spot = true, top = 0.0 }
    static let base = 1.16
    let root = CALayer(), sound = Sound(); var over: ((Bool) -> Void)?
    private let catP = Patch(), yarnP = Patch(), spot = CAShapeLayer(), puffs = (0..<6).map { _ in CAShapeLayer() }
    private let rig = Rig(), yarn = Yarn(); private var cat: Brain, set = Set(), W = 100.0, H = 100.0, density = 2.0
    private(set) var state = Clip.idle, frames = 0, pointer = CGPoint(x: 50, y: 50), last: Brain.Out?, isOver = false
    private struct Held { var yarn: Bool, x = 0.0, y = 0.0, on = false, t = 0.0, demo = false, due = Double.infinity }
    private struct Demo { var t = 0.0, wait = 0.0, x, y, dir, w, h: Double }
    private var held: Held?, demo: Demo?, load = 0.0, under = false, ripples: [(x: Double, y: Double, t: Double, s: Double, l: CAShapeLayer)] = [], bumpAt: (x: Double, z: Double)?, dirty = true, yarnKey = (0.0, 0.0, 0.0)
    private var calm: Bool { calmOverride || NSWorkspace.shared.accessibilityDisplayShouldReduceMotion }
    private var scale: Double { Stage.base * set.size }
    private var now: Double { ProcessInfo.processInfo.systemUptime }

    init() {
        cat = Brain(x: 50, y: 50, scale: Stage.base, calm: false); let none: [String: CAAction] = ["position": NSNull(), "hidden": NSNull(), "opacity": NSNull(), "path": NSNull(), "contents": NSNull(), "sublayers": NSNull()]; root.actions = none
        rig.transparentSurface=true
        idlePlay.meals.attach(root)
        root.addSublayer(yarnP.layer); root.addSublayer(catP.layer); catP.layer.zPosition = 2
        for p in puffs { p.actions = none; p.isHidden = true; p.fillColor = rgb(0xF6F6F3); p.strokeColor = rgb(0x050505, 0.35); p.lineWidth = 0.75; p.zPosition = 4; root.addSublayer(p) }
        // the click spot: the same size whatever the cat's size, and easy to see on light and dark
        spot.actions = none; spot.path = CGPath(ellipseIn: CGRect(x: -3, y: -3, width: 6, height: 6), transform: nil); spot.fillColor = rgb(0xEAB73C); spot.strokeColor = rgb(0xFFFFFF); spot.lineWidth = 1.5; spot.zPosition = 5; spot.isHidden = true
        spot.shadowPath = CGPath(ellipseIn: CGRect(x: -4.5, y: -4.5, width: 9, height: 9), transform: nil); spot.shadowColor = rgb(0); spot.shadowOpacity = 0.55; spot.shadowRadius = 0.8; spot.shadowOffset = .zero; root.addSublayer(spot); wire()
    }
    private func wire() {
        cat.onState = { [unowned self] s, p in state = s; sound.change(s, p) }; cat.onMeow = { [unowned self] in sound.meow($0) }; cat.onHit = { [unowned self] in hit($0, $1, $2) }
    }
    func layout(_ w: Double, _ h: Double, _ d: Double) {
        guard w != W || h != H || d != density else { return }
        let keepingScene = idlePlay.meals.isPreview && here && W > 0 && H > 0
        if keepingScene {
            // Resize the floor, keeping the same skeleton, play clock and props.
            let x = w/W, y = h/H, transform = CGAffineTransform(scaleX:w/W,y:h/H)
            pointer = pointer.applying(transform)
            puffAt = puffAt.applying(transform)
            cat.reframe(x,y)
            idlePlay.reframe(transform)
            yarn.reframe(x,y)
            demo?.x *= x; demo?.w *= x; demo?.y *= y; demo?.h *= y
        } else { interruptPlay() }
        W = w; H = h; density = d
        cat.setBounds(w,h)
        yarn.bounds(w,set.top,h,scale,again:!keepingScene)
        bumpAt = nil; dirty = true; spot.contentsScale = d
        puffs.forEach { $0.contentsScale = d }
    }
    func config(_ n: Set) {
        let o = set; set = n; set.size = clamp(n.size, 0.3, 3);
        if n.coat != o.coat || (o.size != set.size && !idlePlay.meals.isPreview) || n.yarn != o.yarn || n.top != o.top { interruptPlay() }
        if n.coat != o.coat {
            let keys=n.coat.split(separator:":",maxSplits:2)
            let base=String(keys.first ?? "black")
            rig.coat = .from(base)
            yarn.kind=Yarn.Kind(rawValue:keys.count>=2 ? Int(keys[1]) ?? 0:0) ?? .yarn
            yarn.setPalette(keys.count==3 ? keys[2] : "")
            sound.orange = base=="orange" || base=="v100001EE8E35B4520FFFF3D61D0D04EE8E35FFBE87FFF4DC612F18C55F14"
        }
        sound.on=n.sound
        if o.size != set.size { cat.setScale(scale) }; if o.size != set.size || o.top != n.top { yarn.bounds(W, n.top, H, scale, again: false) }
        if !n.yarn { if held?.yarn == true { letGo(now) }; yarnP.free(); if isOver { isOver = false; over?(false) } }; dirty = true
    }

    // MARK: here or gone
    private(set) var here = false, there = 0.0; private var puff = 1.0, puffAt = CGPoint.zero, leaving = false
    var gone: Bool { !here && there == 0 && puff >= 1 }
    /// The cat shrinks away with a puff when it is not wanted, and pops up again at the pointer.
    func appear(_ v: Bool) {
        guard v != here else {return}
        interruptPlay()
        let m=catP.layer.transform
        popStart = (there>0 && there<1 && !calm) ? (Double(m.m11),Double(m.m22),0.0):nil
        here=v
        if v {
            if there == 0 { // starts afresh, right under the pointer
                let c = Brain(x: pointer.x, y: pointer.y, scale: scale, calm: calm); c.setBounds(W, H); cat = c; state = .idle; last = nil; bumpAt = nil; wire(); if load > 0 { cat.setLoading(true) }; dirty = true
            }
         } else {
            if held != nil { letGo(now) }
            endDemo()
            load=0
            cat.setLoading(false)
            sound.quiet()
        }
        spot.isHidden = !(v && set.spot); puff = calm ? 1 : 0; leaving = !v; puffAt = CGPoint(x: last?.x ?? pointer.x, y: (last?.y ?? pointer.y) - 32 * scale)
    }
    private var popStart: (x:Double,y:Double,age:Double)?
    private func show(_ dt: Double) {
        if here && there==1 && puff>=1 {return}
        there = clamp(there + (here ? dt / 0.30 : -dt / 0.20)); let l = catP.layer; l.isHidden = there == 0
        if calm { l.transform = CATransform3DIdentity; l.opacity = Float(there) }
        else if there >= 1 { l.transform = CATransform3DIdentity; l.opacity = 1 }
        else {
            let t = there, k = here ? 1 + 2.4 * pow(t - 1, 3) + 1.4 * pow(t - 1, 2) : t * t * (3 - 2 * t) + 0.35 * sin(t * .pi) * t, sq = sin(t * .pi) * (here ? 0.16 : 0.22) // pops a little over its size; squeezes thin as it goes
            var sx=k*(1-sq), sy=k*(1+sq)
            if var a=popStart {
                a.age+=dt
                let u=clamp(a.age/0.080), ease=u*u*(3-2*u)
                sx=mix(a.x,sx,ease)
                sy=mix(a.y,sy,ease)
                popStart=u<1 ? a:nil
            }
            l.transform = CATransform3DMakeScale(max(0.001,sx),max(0.001,sy),1); l.opacity = Float(min(1, t * 4))
        }
        if puff < 1 {
            puff = min(1, puff + dt / 0.34); let e = 1 - pow(1 - puff, 3), s = max(scale, 0.45)
            for (i, p) in puffs.enumerated() { let a = Double(i) / Double(puffs.count) * TAU + 0.4, d = (12 + 26 * e) * s, r = (i % 2 == 0 ? 7.0 : 5) * s * (1 - 0.75 * puff) * (leaving ? 1 : 0.75); p.path = CGPath(ellipseIn: CGRect(x: -r, y: -r, width: 2 * r, height: 2 * r), transform: nil); p.position = CGPoint(x: puffAt.x + cos(a) * d, y: H - puffAt.y + sin(a) * d * 0.8); p.opacity = Float(1 - puff * puff); p.isHidden = puff >= 1 }
        }
    }
    /// Moves the click spot; costs next to nothing, so it can follow at the screen's own pace.
    func point(_ p: CGPoint) { spot.position = CGPoint(x: p.x, y: H - p.y) }

    // MARK: paw prints and the ball
    private func hit(_ side: Side, _ x: Double, _ y: Double) {
        sound.paw(side); let s = scale, b = yarn, yaw = last?.pose.root.yaw ?? -.pi / 4
        if !calm { let l = CAShapeLayer(); l.actions = ["path": NSNull(), "opacity": NSNull(), "lineWidth": NSNull(), "onOrderOut": NSNull()]; l.fillColor = rgb(0, 0.07); l.strokeColor = rgb(0xF6F6F3); l.contentsScale = density; l.zPosition = 0.5; root.addSublayer(l); ripples.append((x, y, 0, side == .both ? s * 1.4 : s, l)) }
        guard set.yarn else { return }; let dx = b.x - x, dz = b.z - y / SE, d = hypot(dx, dz); if d > b.r + 26 * s { return }
        let a = yaw + (side == .both ? 0 : side == .left ? -0.22 : 0.22), k = d > 4 ? 0.45 / d : 0, vx = sin(a) + dx * k, vz = cos(a) + dz * k, l = max(hypot(vx, vz), 1e-9), power = idlePlay.active ? 250 * s : (760 + 160 * s) * (side == .both ? 1.4 : 1); b.vx *= 0.2; b.vz *= 0.2; b.push(vx / l * power, vz / l * power, 210)
    }
    private func bump(_ c: Brain.Out, _ dt: Double) {
        let s = c.scale, b = yarn, yaw = c.pose.root.yaw, z = c.y / SE, cx = c.x + sin(yaw) * 6 * s, cz = z + cos(yaw) * 6 * s, vx = bumpAt.map { (c.x - $0.x) / dt } ?? 0, vz = bumpAt.map { (z - $0.z) / dt } ?? 0; bumpAt = (c.x, z); if b.y > b.r * 1.5 { return }
        let dx = b.x - cx, dz = b.z - cz, d = max(hypot(dx, dz), 1e-9), gap = 13 * s + b.r; if d >= gap { return }; let nx = dx / d, nz = dz / d, inward = (vx - b.vx) * nx + (vz - b.vz) * nz; b.x += nx * (gap - d); b.z += nz * (gap - d); if inward > 0 { b.push(nx * inward * 1.12, nz * inward * 1.12, inward > 500 ? 90 : 0) }
    }
    private func aim(_ p: CGPoint, _ r: Double) -> Bool { let o = yarn.center; return hypot(p.x - o.x, p.y - o.y) < yarn.r + r }
    private func onYarn(_ p: CGPoint) -> Bool { set.yarn && (aim(p, 14) || yarn.tail.contains { hypot(p.x - $0.x, p.y - $0.z * SE) < 12 }) }

    // MARK: pointer. Times are seconds since the Mac started.
    private func hold() { guard var h = held, !h.on else { return }; let r = yarn.r; h.due = .infinity; if h.yarn ? cat.grab(height: r * 1.45 / scale, dy: r * CE) : cat.grab(height: 2, dy: 0) { h.on = true; held = h } else { held = nil } }
    private func letGo(_ t: Double) {
        guard let h = held else { return }; held = nil
        if h.on { cat.drop(); if h.yarn { yarn.release() } } else if h.yarn { cat.press(.left, h.x, h.y, t * 1000) }
    }
    func beginDishPress(_ p: CGPoint, _ t: Double) -> Bool {
        guard here, !carriesBall, !(set.yarn && aim(p,0)),
              idlePlay.meals.beginPress(p, at:t) else { return false }
        interruptPlay()
        endDemo()
        if held != nil { letGo(t) }
        return true
    }
    func move(_ p: CGPoint, _ t: Double, raw: CGPoint? = nil, motionMS: Double? = nil) {
        if holdingDish { idlePlay.meals.drag(p,at:t); return }
        if pointer == p && raw == nil && (idlePlay.active || state == .sleep) { return }
        interruptPlay(at: p)
        pointer = p
        guard here || there > 0 else { return }
        // Preview clamping protects the paws at the edge of the window,
        // but gestures need the original pointer trajectory.
        let input = raw ?? p
        if cat.observeMotion(input.x, input.y, motionMS ?? t * 1000) {
            releaseForShake()
        }
        guard demo == nil else { return }
        cat.pointerMove(p.x, p.y, t * 1000, physical: false)
        if let h = held, !h.on, hypot(p.x - h.x, p.y - h.y) > (h.yarn ? 4 : 14) { hold() }
    }
    private func releaseForShake() {
        endDemo()
        if let h = held, h.yarn && h.on { yarn.release() }
        held = nil
        load = 0
        cat.setLoading(false)
    }
    func down(_ p: CGPoint, _ side: Side, _ t: Double) {
        pointer = p; guard here else { return }; interruptPlay(); endDemo(); if held != nil { letGo(t) }
        if side == .left && onYarn(p) { held = Held(yarn: true, x: p.x, y: p.y, due: now + 0.22); cat.pointerMove(p.x, p.y, t * 1000, physical: false) } else { cat.press(side, p.x, p.y, t * 1000); if side == .left { held = Held(yarn: false, x: p.x, y: p.y) } }
    }
    func up(_ t: Double) {
        if holdingDish { idlePlay.meals.release(t) }
        if held != nil { letGo(t) }
    }
    func scroll(_ dx: Double, _ dy: Double, _ t: Double) { if here { interruptPlay(); cat.scroll(dx, dy, t * 1000) } }
    func volume(_ up: Bool) { if here { interruptPlay(); cat.meow(up ? 1 : 0) } }

    // MARK: the moves in the menu
    func perform(_ id: String) {
        interruptPlay()
        if id == "load" { endDemo(); load = load > 0 ? 0 : 4; cat.setLoading(load > 0); return }; if load > 0 { load = 0; cat.setLoading(false) }; endDemo()
        if id == "drag" { if !set.yarn { cat.trigger(.stretch); return }; let o = yarn.center; demo = Demo(x: o.x, y: o.y, dir: o.x > W / 2 ? -1 : 1, w: min(300, W * 0.5), h: min(110, o.y * 0.4)); cat.pointerMove(o.x, o.y, now * 1000, physical: false); return }
        let c: [String: Clip] = ["move": .walk, "left": .pawLeft, "right": .pawRight, "both": .pawBoth, "gentle": .purr360, "hard": .spinFall, "scroll": .roll, "meow": .meow, "rest": .lieDown]; if let k = c[id] { cat.trigger(k) }
    }
    private func stepDemo(_ c: Brain.Out, _ dt: Double) {
        guard var d = demo else { return }; let o = yarn.center
        if held == nil { d.wait += dt; d.x = o.x; d.y = o.y; demo = d; cat.pointerMove(o.x, o.y, now * 1000, physical: false); if c.away > 40 && d.wait < 2.5 { return }; if !cat.grab(height: yarn.r * 1.45 / scale, dy: yarn.r * CE) { endDemo(); return }; held = Held(yarn: true, on: true, demo: true) }
        d.t += dt; demo = d; let u = clamp((d.t - 0.35) / 2.9), a = u * u * (3 - 2 * u) * TAU; cat.pointerMove(d.x + d.dir * d.w * (1 - cos(a)) / 2, d.y - d.h * (1 - cos(a)) / 2 - d.h * 0.35 * sin(a), now * 1000, physical: false); if d.t > 3.6 { endDemo() }
    }
    private func endDemo() { guard demo != nil else { return }; demo = nil; if held?.demo == true { held = nil; cat.drop(); yarn.vx = 0; yarn.vz = 0 }; cat.pointerMove(pointer.x, pointer.y, now * 1000, physical: false) }

    // MARK: one frame
    func frame(_ dt: Double) {
        frames += 1; if load > 0 { load = max(0, load - dt); if load == 0 { cat.setLoading(false) } }; if let h = held, now > h.due { hold() }
        let alive = here
        let dog = (1...3).contains(rig.coat.muzzle)
        let meals = idlePlay.meals
        let bounds = CGRect(x: 0, y: set.top, width: W, height: H - set.top)
        if holdingDish { meals.advancePress(now) }
        meals.step(dt, bounds, scale, playing: idlePlay.pushing)
        if alive {
            if idlePlay.active || sleepingUndisturbed || meals.pending {
                if !hasPress && demo == nil && load == 0 && (!calm || meals.isPreview && idlePlay.active) && fixedDirection < 0 && (there == 1 || meals.isPreview) {
                    idlePlay.step(dt, cat: cat, ball: yarn, toys: set.yarn,
                                  bounds: CGRect(x: 0, y: set.top, width: W, height: H - set.top),
                                  pointer: pointer)
                } else { interruptPlay() }
            }
            let n = Int((dt / 0.05).rounded(.up)), t = now * 1000; var c = Brain.Out(); for i in 1...max(1, n) { c = cat.update(dt / Double(max(1, n)), t - Double(n - i) * dt / Double(max(1, n)) * 1000) }
            if state == .spinFall && (held != nil || load > 0 || demo != nil) { releaseForShake() }
            meals.animate(&c, dt, idlePlay.phase == .meal ? idlePlay.elapsed : nil, dog)
            last = c; sound.frame(state, dt); if set.yarn { ball(c, dt) }
            sleepingUndisturbed = state == .sleep
            let s = c.scale, box = CGRect(x: (c.x - 125 * s).rounded(), y: (c.y - 172 * s).rounded(), width: (250 * s).rounded(.up), height: (250 * s).rounded(.up))
            catP.paint(box, density, H, anchor: CGPoint(x: 0.5, y: 0.56)) { var shown = c.pose
                if fixedDirection >= 0 && state != .spinFall && state != .purr360 { shown.root.yaw = Double(fixedDirection > 4 ? fixedDirection - 8 : fixedDirection) * .pi/4 }
                rig.draw($0, shown, x: c.x, y: c.y, scale: s, density: density, view: bounds)
                meals.foreground($0, c, rig, dog)
            }
        } else if set.yarn { yarn.step(dt, false) }
        meals.paint(density, H, dog: dog, refresh: dirty)
        show(min(dt, 0.034))
        if set.yarn { let k = (yarn.x, yarn.z, yarn.y); if dirty || k != yarnKey { yarnKey = k; let b = yarn.box, q = 64.0, w = (b.width / q).rounded(.up) * q, h = (b.height / q).rounded(.up) * q; yarnP.paint(CGRect(x: b.minX.rounded(.down), y: b.minY.rounded(.down), width: w, height: h), density, H, anchor: .zero) { yarn.draw($0) }; yarnP.layer.isHidden = false }; let front = !under && (last.map { yarn.z * SE > $0.y } ?? false); yarnP.layer.zPosition = front ? 3 : 1 }
        for i in ripples.indices.reversed() {
            ripples[i].t += dt; let r = ripples[i]; if r.t >= 0.5 { r.l.removeFromSuperlayer(); ripples.remove(at: i); continue }
            let u = r.t / 0.5, q = r.s * (8 + 34 * (1 - pow(1 - u, 3))); r.l.path = CGPath(ellipseIn: CGRect(x: r.x - q, y: H - r.y - q * SE, width: 2 * q, height: 2 * q * SE), transform: nil); r.l.lineWidth = 2.5 * (1 - u) + 0.5; r.l.opacity = Float(1 - u)
        }
        let o = here && (held.map { $0.yarn && !$0.demo } ?? false || demo == nil && onYarn(pointer)); if o != isOver { isOver = o; over?(o) } // the window then catches the click, so the ball can be picked up
        dirty = false
    }
    private func ball(_ c: Brain.Out, _ dt: Double) {
        if demo != nil { stepDemo(c, dt) }; let mine = held.map { $0.on && $0.yarn } ?? false, b = yarn
        if idlePlay.pushing {
            // Follow the animated contact, not the target of the movement.
            // The ball keeps the momentum of the paws when contact ends.
            if let grip = c.grip {
                let area = idlePlay.playArea
                let reach = b.r * 0.85, yaw = c.pose.root.yaw
                let k = (1 - exp(-dt / 0.032)) * grip.g
                let x = clamp(grip.x + sin(yaw)*reach, min(b.x, area.minX), max(b.x, area.maxX))
                let z = clamp(grip.y / SE + cos(yaw)*reach, min(b.z, area.minY/SE), max(b.z, area.maxY/SE))
                b.carry(mix(b.x, x, k), mix(b.z, z, k), dt)
            }
            bumpAt = nil
        } else if mine {
            held!.t += dt; let g = c.grip?.g ?? 0, yaw = c.pose.root.yaw, hx = c.hx, hy = c.hy + b.r * CE, k = max(1 - exp(-dt / 0.035), min(1, held!.t / 0.3)), gx = c.grip.map { $0.x + sin(yaw) * b.r * 0.85 } ?? 0, gy = c.grip.map { $0.y + cos(yaw) * b.r * 0.85 * SE } ?? 0, tx = hx + (gx - hx) * g, ty = hy + (gy - hy) * g
            b.carry(b.x + (tx - b.x) * k, b.z + (ty / SE - b.z) * k, dt); bumpAt = nil
        } else if idlePlay.phase == .seek || idlePlay.phase == .bat { bumpAt = nil } else if demo != nil || !aim(pointer, 34) { bump(c, dt) } else { bumpAt = nil }
        under = mine && c.grip != nil || under && c.grip != nil || under && hypot(b.x - c.x, b.z - c.y / SE) < 30 * c.scale + b.r; b.step(dt, mine || idlePlay.pushing, playArea: idlePlay.active ? idlePlay.playArea : nil)
    }
    // Keep the display link running for visible breathing, ears and tail.
    var wait: Double {
        if gone && !idlePlay.meals.needsFrames && ripples.isEmpty && !(set.yarn && yarn.moving) { return .infinity }
        return 1.0 / 60
    }
    var info: String { "state=\(state) frames=\(frames) here=\(here) there=\(there) away=\(Int(last?.away ?? 0)) at=\(Int(last?.x ?? 0)),\(Int(last?.y ?? 0)) pointer=\(Int(pointer.x)),\(Int(pointer.y)) over=\(isOver) held=\(held.map { $0.on ? "on" : "wait" } ?? "-") yarn=\(Int(yarn.x)),\(Int(yarn.z * SE)) sounds=\(sound.plays) toy=\(yarn.kind) idle=\(idlePlay.phase.rawValue) rest=\(cat.restStyle) meal=\(idlePlay.meals.action)" }
}
