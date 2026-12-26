import AppKit

// Two optional bowls. A new serving token changes only that bowl, never the
// other bowl or its remaining contents. Time follows the visible stage.
final class Meals {
    private final class Bowl {
        var token = 0, dish = Dish(x: 0, y: 0, level: 0)
        var urge = 0.6, dirty = true, wave = -1.0
        let patch = Patch()
        var location: CGPoint? // Fraction of the available surface, shared across resizes.
        var lift = 0.0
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
        bowls[1].dish.fillMix()
        for b in bowls {
            b.token = 2
            b.dish.level = 1
            b.dirty = true
        }
    }
    private struct Press {
        let index: Int, down: CGPoint, origin: CGPoint, time: Double
        var movedTooSoon = false
        var lifted = false
    }
    private var press: Press?
    private var area = CGRect.zero
    private static let holdTime = 0.35
    var needsFrames: Bool { hasPress || bowls.contains { $0.dish.pouring != nil || $0.lift > 0 } }
    var hasPress: Bool { press != nil }
    var dragging: Bool { press?.lifted == true }
    func point(_ i: Int) -> CGPoint { bowls[i].point }
    func hitBox(_ i: Int) -> CGRect? {
        let b = bowls[i]
        guard size > 0, b.token != 0 else { return nil }
        return CGRect(x:b.dish.x-21*size,y:b.dish.y-20*size,width:42*size,height:26*size)
    }
    private func hit(_ p: CGPoint) -> Int? {
        bowls.indices.first { bowls[$0].token != 0 && bowls[$0].dish.contains(p, scale:size) }
    }
    func beginPress(_ p: CGPoint, at t: Double) -> Bool {
        guard let i = hit(p) else { return false }
        press = Press(index:i, down:p, origin:bowls[i].point, time:t)
        return true
    }
    func advancePress(_ t: Double) {
        if let p = press, !p.movedTooSoon, !p.lifted, t-p.time >= Self.holdTime {
            press?.lifted = true
        }
    }
    func drag(_ p: CGPoint, at t: Double) {
        advancePress(t)
        guard let hold = press else { return }
        let x = p.x-hold.down.x, y = p.y-hold.down.y
        guard hold.lifted else {
            if hypot(x,y) > 9 { press?.movedTooSoon = true }
            return
        }
        let i = hold.index
        let next = placed(CGPoint(x:hold.origin.x+x,y:hold.origin.y+y), i, area, size)
        bowls[i].location = CGPoint(x:(next.x-area.minX)/area.width,y:(next.y-area.minY)/area.height)
        position(i,next)
    }
    func release(_ t: Double) {
        advancePress(t)
        defer { press = nil }
        guard let hold = press, !hold.lifted, !hold.movedTooSoon else { return }
        let b = bowls[hold.index]
        guard b.dish.level <= 0, b.dish.pouring == nil, b.token > 0 else { return }
        // Desktop tokens belong to the settings process. Keep the next command distinct.
        serve(hold.index, b.token, refill:true)
    }
    func cancelPress() { press = nil }

    private func position(_ i: Int, _ p: CGPoint) {
        let b = bowls[i]
        if p != b.point { b.dish.x = p.x; b.dish.y = p.y; b.dirty = true }
    }
    // Leave room above the rim for the stream, and keep the other bowl accessible.
    private func placed(_ p: CGPoint, _ i:Int, _ bounds:CGRect, _ s:Double) -> CGPoint {
        let dx = min(bounds.width*0.24,26*s)
        let top = bounds.minY + min(bounds.height*0.44,92*s)
        let bottom = bounds.maxY - min(bounds.height*0.12,14*s)
        let floor = CGRect(x:bounds.minX+dx,y:top,width:bounds.width-2*dx,height:bottom-top)
        let center = CGPoint(x:clamp(p.x,floor.minX,floor.maxX),y:clamp(p.y,top,bottom))
        let other = bowls[1-i]
        guard other.token > 0 else { return center }
        let c = other.point, w = 47*s, h = 31*s
        guard abs(center.x-c.x)<w && abs(center.y-c.y)<h else { return center }
        let options = [CGPoint(x:c.x-w,y:center.y), CGPoint(x:c.x+w,y:center.y),
                       CGPoint(x:center.x,y:c.y-h), CGPoint(x:center.x,y:c.y+h)]
        func distance(_ a: CGPoint) -> Double { hypot(a.x-center.x,a.y-center.y) }
        return options.filter { $0.x >= floor.minX && $0.x <= floor.maxX && $0.y >= top && $0.y <= bottom }
            .min { distance($0) < distance($1) } ?? center
    }
    private func layout(_ bounds: CGRect, _ s:Double) {
        area = bounds
        size = s
        for (i,b) in bowls.enumerated() {
            let x = bounds.midX + (i == 0 ? -1 : 1) * min(bounds.width * 0.29, max(0, bounds.width / 2 - 36*s))
            let y = isPreview ? bounds.maxY - max(22*s, 0.14*bounds.height) : bounds.minY + min(bounds.height - 18*s, max(min(88*s, bounds.height * 0.47),bounds.height * 0.42))
            let p = b.location.map { CGPoint(x:bounds.minX+$0.x*bounds.width,y:bounds.minY+$0.y*bounds.height) }
            position(i,p ?? CGPoint(x:x,y:y))
            b.dirty = true
        }
        for (i,b) in bowls.enumerated() where b.location != nil {
            position(i,placed(b.point, i, bounds, s))
        }
    }
    // The preview has its own supplies. A second demo can finish a half serving.
    var levels: [Double] { bowls.map { $0.dish.level } }
    func preview(_ clip: Int) {
        preparePreview()
        index = clip == 4 ? 0 : 1
        let b = bowls[index]
        action = clip
        if clip == 7 {
            b.dish.pouring = nil
            b.dish.level = 0
        } else if clip == 4 || clip == 5 {
            if b.dish.pouring != nil || b.dish.level <= 0 {
                if index == 1 && b.dish.pouring == nil { b.dish.fillMix() }
                b.dish.level = 1
            }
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
    private func serve(_ i:Int, _ key:Int, refill:Bool = false) {
        if press?.index == i { cancelPress() }
        let b = bowls[i]
        b.token = key
        b.dish.level = 0
        b.dish.pouring = key > 1 || refill ? 0 : nil
        if i == 1 && b.dish.pouring != nil { b.dish.fillMix() }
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
        if bounds != area || s != size { layout(bounds,s) }
        for (i,b) in bowls.enumerated() {
            guard b.token != 0 else { continue }
            let raised = press?.index == i && dragging
            let lift = raised ? min(1,b.lift+dt*10) : max(0,b.lift-dt*9)
            if lift != b.lift { b.lift = lift; b.dirty = true }
            if let t = b.dish.pouring {
                let u = t + dt / 0.86
                b.dish.level = ss(0.22, 0.98, u)
                b.dish.pouring = u < 1 ? u : nil
                b.dirty = true
            }
            b.urge = min(1,b.urge + dt * (playing ? (i == 0 ? 0.019 : 0.008) : 0.0014))
        }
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
            let shift = 6 * size * ss(0,1,b.lift)
            b.patch.layer.zPosition = b.lift > 0 ? 4 : 1
            let box = CGRect(x: b.dish.x-32*size,y: b.dish.y-shift-54*size,width: 64*size,height: 70*size).integral
            b.patch.paint(box,density,height,anchor:.zero) {
                $0.translateBy(x:0,y:-shift)
                b.dish.paint($0,self.size,i == 0,b.wave,dog)
                b.dish.paint($0,self.size,i == 0,b.wave,dog,true)
            }
            b.patch.layer.isHidden = false; b.dirty = false
        }
    }
    func foreground(_ c: CGContext, _ out: Brain.Out, _ rig: Rig, _ dog: Bool) {
        for (i,b) in bowls.enumerated() where b.token != 0 {
            if b.lift > 0 { continue }
            let tongue = i == index && valid ? motion?.tongue ?? 0 : 0
            b.dish.overlap(c, rig, out.pose, out.x, out.y, out.scale, size,
                           water: i == 0, wave: b.wave, dog: dog, tongue: tongue)
        }
    }
}
