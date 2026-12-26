import AppKit

// Two optional bowls. A new serving token changes only that bowl, never the
// other bowl or its remaining contents. Time follows the visible stage.
final class Meals {
    private final class Bowl {
        var token = 0, dish = Dish(x: 0, y: 0, level: 0)
        var urge = 0.6, dirty = true, wave = -1.0
        let patch = Patch()
        var point: CGPoint { CGPoint(x: dish.x, y: dish.y) }
    }
    private let bowls = [Bowl(), Bowl()]
    private var size = 0.0, wait = 0.0, delay = 0.0, preferred: Int?
    private var index = 0, token = 0, original = 0.0
    private(set) var action = 6
    private var motion: Study?
    private var remaining = 0.0, previous: Brain.Out?
    private(set) var isPreview = false
    func preparePreview() {
        guard !isPreview else { return }
        isPreview = true
        for b in bowls {
            b.token = 2
            b.dish.level = 1
            b.dirty = true
        }
    }
    // The preview has its own supplies. A second demo can finish a half serving.
    var levels: [Double] { bowls.map { $0.dish.level } }
    @discardableResult
    func refillPreview(at point: CGPoint) -> Bool {
        guard isPreview, let i = bowls.firstIndex(where: { $0.dish.contains(point, scale:size) }) else { return false }
        let b = bowls[i]
        if b.dish.pouring != nil { return true }
        guard b.dish.level <= 0 else { return false }
        serve(i, b.token+1)
        return true
    }
    func preview(_ clip: Int) {
        preparePreview()
        index = clip == 4 ? 0 : 1
        let b = bowls[index]
        action = clip
        if clip == 7 {
            b.dish.pouring = nil
            b.dish.level = 0
        } else if clip == 4 || clip == 5 {
            if b.dish.pouring != nil || b.dish.level <= 0 { b.dish.level = 1 }
            b.dish.pouring = nil
        }
        original = b.dish.level
        token = b.token
        b.wave = -1
        b.dirty = true
    }
    var pending: Bool { preferred != nil }
    var target: CGPoint { bowls[index].point }
    var valid: Bool { token > 0 && token == bowls[index].token }
    func attach(_ parent: CALayer) {
        for b in bowls { parent.addSublayer(b.patch.layer); b.patch.layer.zPosition = 1 }
    }
    func configure(_ water: Int, _ food: Int) {
        for (i, key) in [water,food].enumerated() {
            let b = bowls[i]
            guard key != b.token else { continue }
            serve(i,key)
        }
    }
    private func serve(_ i:Int, _ key:Int) {
        let b = bowls[i]
        b.token = key
        b.dish.level = 0
        b.dish.pouring = key > 1 ? 0 : nil
        b.wave = -1
        b.dirty = true
        b.patch.layer.isHidden = key == 0
        if key > 0 {
            // Give a fresh bowl a chance before the shortest seated pause ends.
            preferred = i
            delay = Double.random(in: 6...RestTiming.seated.lowerBound)
            wait = 0
        } else if preferred == i { preferred = nil }
    }
    func step(_ dt: Double, _ bounds: CGRect, _ s: Double, playing: Bool) {
        for (i, b) in bowls.enumerated() {
            guard b.token != 0 else { continue }
            let x = bounds.midX + (i == 0 ? -1 : 1) * min(bounds.width * 0.29, max(0, bounds.width / 2 - 36*s))
            let y = isPreview ? bounds.maxY - max(22*s, 0.14*bounds.height) : bounds.minY + min(bounds.height - 18*s, max(min(88*s, bounds.height * 0.47),bounds.height * 0.42))
            if x != b.dish.x || y != b.dish.y || size != s {
                b.dish.x = x; b.dish.y = y; b.dirty = true
            }
            if let t = b.dish.pouring {
                let u = t + dt / 0.86
                b.dish.level = ss(0.22, 0.98, u)
                b.dish.pouring = u < 1 ? u : nil
                b.dirty = true
            }
            b.urge = min(1,b.urge + dt * (playing ? (i == 0 ? 0.019 : 0.008) : 0.0014))
        }
        size = s
    }
    func waiting(_ dt: Double, still: Bool) -> Bool {
        wait = still ? wait + dt : 0
        return pending && wait >= delay
    }
    func resetWait() { wait = 0 }
    func choose(_ random: () -> Double) -> Bool {
        let choices = bowls.indices.filter { bowls[$0].token != 0 && bowls[$0].dish.pouring == nil }
        guard !choices.isEmpty else { return false }
        if let i = preferred, choices.contains(i) {
            index = i
            preferred = nil
        } else {
            guard random() < 0.65 else { return false }
            index = choices.max { bowls[$0].urge < bowls[$1].urge }!
            if choices.count == 2 && random() < 0.32 { index = 1 - index }
        }
        let b = bowls[index]
        original = b.dish.level
        token = b.token
        if original <= 0 { action = random() < b.urge ? 7 : 6 }
        else { action = random() < 0.12 + b.urge * 0.84 ? 4 + index : 6 }
        return true
    }
    func stop() {
        if motion != nil { remaining = 0.19 }
        motion = nil
        let b = bowls[index]
        b.wave = -1; b.dirty = true
    }
    func animate(_ out: inout Brain.Out, _ dt: Double, _ t: Double?, _ dog: Bool) {
        guard let t, valid else {
            if remaining > 0, let old = previous {
                remaining = max(0, remaining-dt)
                let w = ss(0,0.19,remaining)
                out.pose = blend(out.pose,old.pose,w)
                out.x = mix(out.x,old.x,w); out.y = mix(out.y,old.y,w)
            }
            return
        }
        let b = bowls[index]
        let a = atan2(b.dish.x-out.x,(b.dish.y-out.y)/SE)
        let m = Study.sample(action,t,a,dog)
        let weight = ss(0,0.4,t) * ss(0,0.36,Study.durations[action]-t)
        out.pose = blend(out.pose,m.pose,weight)
        out.x = mix(out.x,b.dish.x - sin(a)*Study.reach*out.scale,weight)
        out.y = mix(out.y,b.dish.y - cos(a)*Study.reach*out.scale*SE,weight)
        motion = m; previous = out
        if action == 4 || action == 5 {
            let progress = 0.5 * (ss(1.45,2.7,t) + ss(3.29,4.55,t))
            // An interrupted sip can leave a fraction smaller than one percent.
            // Settle it here so painting, hit testing and the next visit agree.
            let rest = original - progress*0.5
            let next = rest < 0.01 ? 0 : rest
            b.urge = max(0,b.urge - (b.dish.level-next)*1.45)
            b.dirty = b.dirty || b.wave != m.ripple || next != b.dish.level
            b.wave = m.ripple; b.dish.level = next
        }
    }
    func paint(_ density: Double, _ height: Double, dog: Bool, refresh: Bool) {
        for (i,b) in bowls.enumerated() where b.token != 0 {
            guard b.dirty || refresh else { continue }
            let box = CGRect(x: b.dish.x-32*size,y: b.dish.y-54*size,width: 64*size,height: 70*size).integral
            b.patch.paint(box,density,height,anchor:.zero) {
                b.dish.paint($0,self.size,i == 0,b.wave,dog)
                b.dish.paint($0,self.size,i == 0,b.wave,dog,true)
            }
            b.patch.layer.isHidden = false; b.dirty = false
        }
    }
    func foreground(_ c: CGContext, _ out: Brain.Out, _ rig: Rig, _ dog: Bool) {
        for (i,b) in bowls.enumerated() where b.token != 0 {
            let tongue = i == index && valid ? motion?.tongue ?? 0 : 0
            b.dish.overlap(c, rig, out.pose, out.x, out.y, out.scale, size,
                           water: i == 0, wave: b.wave, dog: dog, tongue: tongue)
        }
    }
}
