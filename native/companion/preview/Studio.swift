import AppKit
import QuartzCore

// A view in the workbench window. AppKit owns stacking and window clipping,
// Chromium keeps focus, accessibility, buttons and pointer capture.
private final class Playground: NSView {
    let stage=Stage()
    private var display: CADisplayLink?
    private var previous=0.0, size=1.0
    private var lastPointer: CGPoint?
    private var lastInput=0.0, roamDelay:Double?
    private var lastRate=0
    private func pace(_ link: CADisplayLink, _ time: Double) {
        let hz=window?.screen?.maximumFramesPerSecond ?? 60
        let fast = hz>60 && (time-lastInput<0.45 || stage.state == .run || stage.state == .walk)
        let rate=fast ? min(120,hz):60
        if rate != lastRate {
            link.preferredFrameRateRange=CAFrameRateRange(minimum:60,maximum:Float(rate),preferred:Float(rate))
            lastRate=rate
        }
    }
    override func hitTest(_ p:NSPoint) -> NSView? { nil }
    override init(frame:NSRect) {
        super.init(frame:frame)
        layer=CALayer()
        wantsLayer=true
        layer?.masksToBounds=true
        layer?.addSublayer(stage.root)
    }
    required init?(coder:NSCoder) { nil }
    override func viewWillMove(toWindow next:NSWindow?) {
        if next == nil { stop() }
        super.viewWillMove(toWindow:next)
    }
    func stop() {
        display?.invalidate()
        display=nil
        stage.cancelDrag()
    }
    func layoutIn(_ parent:NSView,_ v:[Double],skin:String?=nil) {
        let y=parent.isFlipped ? v[1] : parent.bounds.height-v[1]-v[3]
        let newBox=CGRect(x:v[0],y:y,width:v[2],height:v[3])
        if superview !== parent {parent.addSubview(self,positioned:.above,relativeTo:nil)}
        frame=newBox
        stage.root.frame=bounds
        let w=bounds.width, h=bounds.height
        let scale=window?.backingScaleFactor ?? 2
        // A larger workbench preview, independent of the desktop scale.
        let zoom=min(1.50,w/350,h/255)
        size=min(min(max(0.5,v[4]/100),1.6)*zoom, w/215, h/178)
        stage.reduce(v[6] != 0)
        stage.config(.init(size:size,coat:skin ?? (v[5]==1 ? "orange":"black"),yarn:true,sound:false,smooth:true,spot:false))
        stage.layout(w,h,scale)
        if !stage.here {
            lastPointer=nil
            stage.setUpPreview()
        }
        if display == nil {
            previous=ProcessInfo.processInfo.systemUptime
            let link=displayLink(target:self,selector:#selector(tick))
            pace(link,previous)
            link.add(to:.main,forMode:.common)
            display=link
        }
    }
    @objc private func tick(_ link:CADisplayLink) {
        guard let win=window else {stop();return}
        let now=ProcessInfo.processInfo.systemUptime
        let dt=max(0.001,min(0.05,now-previous)); previous=now
        guard win.isVisible && win.occlusionState.contains(.visible) else {return}
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        advance(dt)
        pace(link,now)
        CATransaction.commit()
    }
    func advance(_ dt:Double) {
        if let delay = roamDelay {
            if delay > dt { roamDelay = delay-dt }
            else { roamDelay = nil; stage.leavePreview() }
        }
        stage.previewFrame(dt)
    }
    func play(_ id:String){
        lastPointer=nil
        roamDelay=nil
        stage.previewAction(id)
    }
    func handle(_ id:Substring, _ v:[Double], motionMS:Double? = nil) {
        let t=ProcessInfo.processInfo.systemUptime
        lastInput=t
        if let link=display {pace(link,t)}
        if id=="cancel" { stage.idlePlay.meals.cancelPress(); stage.up(t); return }
        if id=="up" {if stage.holdingDish {lastPointer=stage.pointer};stage.up(t);return}
        if id=="roam" {
            if lastPointer != nil { lastPointer=nil; roamDelay=0.65 }
            return
        }
        guard v.count==2 else {return}
        roamDelay=nil
        if id=="scroll" {stage.scroll(v[0],v[1],t);return}
        let raw=CGPoint(x:v[0],y:v[1])
        let p = stage.touchesYarn(raw) || stage.carriesBall ? raw :
            CGPoint(x:max(56*size,min(bounds.width-56*size,raw.x)),
                    y:max(116*size,min(bounds.height-30*size,raw.y)))
        if id=="move" && stage.holdingDish {
            stage.move(raw,t)
            lastPointer = nil
            return
        }
        if id=="left", stage.beginDishPress(raw,t) {
            lastPointer = p
            return
        }
        if id=="move" {
            if raw != lastPointer {stage.previewMove(p,t,raw:raw,motionMS:motionMS)}
        } else {
            stage.down(p,id=="left" ? .left:id=="right" ? .right:.both,t)
        }
        lastPointer=raw
    }
}
private weak var current: Playground?
@_cdecl("pawStudio")
public func pawStudio(_ pointer:UnsafeMutableRawPointer, _ command:UnsafePointer<CChar>) -> UnsafeMutablePointer<CChar>? {
    guard Thread.isMainThread else {return nil}
    let host=Unmanaged<NSView>.fromOpaque(pointer).takeUnretainedValue()
    guard let parent=host.window?.contentView else {return nil}
    let args=String(cString:command).split(separator:" ")
    guard let id=args.first else {return nil}
    let custom=id=="frame" && args.count==8 && args[6].hasPrefix("v1") ? String(args[6]):nil
    var raw=Array(args.dropFirst())
    if custom != nil {raw[5]="0"}
    let values=raw.compactMap{Double($0)}.filter{$0.isFinite && abs($0)<100000}
    CATransaction.begin();CATransaction.setDisableActions(true)
    defer {CATransaction.commit()}
    if id=="frame", values.count==7, values[2]>40,values[3]>40 {
        let view=current ?? Playground(frame:.zero)
        view.layoutIn(parent,values,skin:custom)
        current=view
    } else if id=="info" {
        return strdup(current.map{$0.stage.info + " bowls=" + $0.stage.idlePlay.meals.levels.map { String(Int(($0*100).rounded())) }.joined(separator:",") + " skin=" + $0.stage.skinTag} ?? "off")
    } else if id=="off" {
        current?.stop()
        current?.removeFromSuperview()
        current=nil
    } else if id=="demo",args.count==2 {
        current?.play(String(args[1]))
    } else {
        current?.handle(id,values)
    }
    return nil
}
