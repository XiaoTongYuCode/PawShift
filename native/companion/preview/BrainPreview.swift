
// Compiled with Brain only for the two playgrounds. Keep the displayed pose,
// foot contacts, tail velocity and heading while taking over from a demo.
extension Brain {
    func preparePreview(_ id:String) -> CGPoint {
        handingOff = false
        let chain = (id=="left" || id=="right" || id=="both") && paw != nil
        if main.name != .idle {
            go(.idle, main.name == .roll || main.name == .spinFall ? 0.24 : 0.16)
            gait = .idle
            idleT = 0
        } else if !chain && (paw != nil || cry != nil || auto != nil) { blend(0.15) }
        if !chain { paw=nil; pawQ=[] }
        if id != "meow" { cry=nil }
        waiting=nil
        wheel=(0,1,0,-1e9,-1e9)
        shake.reset()
        info = .init()
        hold=0
        fired=nil
        loadUntil=0
        still=0
        auto=nil
        dash=nil
        stroll=nil
        restNext=nil
        // A toolbar click may arrive hundreds of points from the previous
        // synthetic target. Anchor the next action at the cat's current reach.
        Hp=V2(x:R.x+D*sin(yaw),z:R.z+D*cos(yaw))
        px0=sx(Hp.x)
        py0=sy(Hp.z)
        hist.removeAll(keepingCapacity:true)
        pt=nil
        seen=false
        anchorHere()
        return CGPoint(x:px0,y:py0)
    }
    // A discontinuous target is not a sweep through the cat's body.
    // Begin a real dash from the current root, with the normal acceleration.
    // Interpolating the first substep through the reach circle cancels the dash.
    func beginPreviewDash() {
        guard dash?.v == 0 else { return }
        Hp = V2(x: fx(px0), z: fz(py0))
    }
    // On first entry (or after a pause), even a short vertical cursor jump
    // can span multiple strides on the projected floor.
    func needsEntryDash(_ p: CGPoint, _ t: Double) -> Bool {
        guard pt.map({ t * 1000 - $0 > 70 }) ?? true else {return false}
        return hypot(fx(p.x - px0), fz(p.y - py0)) > D
    }
    func easePreviewTravel(){
        if hypot(fx(px0)-R.x,fz(py0)-R.z)>D+10 { startDash() }
    }
}
