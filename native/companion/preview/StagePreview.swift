
extension Stage {
    var skinTag:String { String(self.set.coat.prefix(61)) }
    func previewMove(_ p: CGPoint, _ t: Double) {
        let entering = demo == nil && held == nil && cat.needsEntryDash(p, t)
        move(p,t)
        if entering {cat.easePreviewTravel()}
    }
    func previewAction(_ id:String) {
        cancelDrag()
        if id=="load" && load>0 {perform(id);return}
        pointer=cat.preparePreview(id)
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
