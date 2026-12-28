
extension Stage {
    var skinTag:String { String(self.set.coat.prefix(61)) }
    private var previewHome: CGPoint { CGPoint(x: W*0.385, y: H*0.60) }
    func setUpPreview() {
        idlePlay.meals.preparePreview()
        yarn.placeInPreview(W,H)
        resetTarget(previewHome)
    }
    func leavePreview() {
        guard here, !calm, !idlePlay.active, held == nil, demo == nil, load == 0,
              state != .sleep, state != .lieDown, state != .purr360, state != .spinFall else { return }
        pointer = previewHome
        idlePlay.explore(cat, CGRect(x:0,y:0,width:W,height:H), home:pointer, scale:scale)
    }
    func previewMove(_ p: CGPoint, _ t: Double, raw: CGPoint? = nil, motionMS: Double? = nil) {
        let entering = demo == nil && held == nil && cat.needsEntryDash(p, t)
        move(p,t,raw:raw,motionMS:motionMS)
        if entering {cat.easePreviewTravel()}
    }
    func previewAction(_ id:String) {
        cancelDrag()
        if id=="load" && load>0 {perform(id);return}
        pointer=cat.preparePreview(id)
        if let i = Study.names.firstIndex(of:id) {
            load = 0
            cat.setLoading(false)
            pointer = previewHome
            idlePlay.explore(cat, CGRect(x:0,y:0,width:W,height:H), home:pointer, scale:scale, clip:i)
            return
        }
        perform(id)
        if id=="drag" {cat.easePreviewTravel()}
    }
    func previewFrame(_ dt:Double) {
        let pushingDemo = demo != nil
        cat.beginPreviewDash()
        frame(dt)
        if pushingDemo && demo == nil {cat.easePreviewTravel()}
    }
}
