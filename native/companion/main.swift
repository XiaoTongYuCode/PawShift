import AppKit
import QuartzCore

let flags = CommandLine.arguments
let bench = flags.contains("--bench")
let desktop = flags.contains("--overlay")
let testing = flags.contains("--check")
let auditing = flags.contains("--audit")
func clockTime() -> Double { ProcessInfo.processInfo.systemUptime }

final class Surface: NSView {
    let stage = Stage(), sheet = Patch(), rig = Rig()
    var overlaySkin="black"
    var live = true, orange = false, audio = false, bones = false
    var index = 1, direction = 7, u = 0.0, speed = 1.0, playing = true, dirty = true
    var catSize = 1.0
    var feedback = true, yarnEnabled = !desktop
    var previous: CGPoint?, lastDraw = 0.0, motionTime = 0.0
    var frameNumber: Int {
        let count = frameCounts[index]
        return min(count - 1, Int((u*Double(Clip.allCases[index].loop ? count : count-1)).rounded()))
    }
    override init(frame: NSRect) {
        super.init(frame:frame)
        layer = CALayer()
        wantsLayer = true
        layer!.masksToBounds = true
        layer!.addSublayer(stage.root)
        layer!.addSublayer(sheet.layer)
    }
    required init?(coder: NSCoder) { fatalError() }
    func configure() {
        let w = bounds.width, h = bounds.height
        stage.root.frame = bounds
        stage.layout(w,h,Double(window?.backingScaleFactor ?? 2))
        stage.config(.init(size:catSize,coat:desktop ? overlaySkin:(orange ? "orange":"black"),yarn:yarnEnabled,sound:audio && live,smooth:true,spot:false))
        if !desktop {stage.root.isHidden = !live}
        sheet.layer.isHidden = live
        rig.coat = orange ? .orange:.black
        if live && (!desktop || bench) && !stage.here {
            stage.move(currentPoint() ?? CGPoint(x:w*0.4,y:h*0.65),clockTime())
            stage.appear(true)
        }
        dirty = true
    }
    func currentPoint() -> CGPoint? {
        guard let w = window else {return nil}
        let p = convert(w.convertPoint(fromScreen:NSEvent.mouseLocation),from:nil)
        return NSPointInRect(p,bounds) ? CGPoint(x:p.x,y:bounds.height-p.y) : nil
    }
    func push(_ p:CGPoint, _ t:Double) {
        guard previous != p else {return}
        previous = p
        motionTime = max(motionTime,t)
        stage.move(p,motionTime)
        dirty = true
    }
    func displayFrame(_ now:Double, _ point:CGPoint? = nil) {
        let dt = max(0.001,min(0.05,now-lastDraw))
        if live {
            // Feed event times directly. Fall back to polling only if AppKit stops sending motion.
            if let p = point { push(p,now) }
            else if !desktop && now-motionTime > 0.023,let p = currentPoint() { push(p,now) }
            stage.frame(dt)
        } else {
            guard dirty || playing else {lastDraw = now; return}
            if playing && !dirty { u = (u + dt*speed/Clip.allCases[index].duration).truncatingRemainder(dividingBy:1) }
            let pose = motionPose(index,u,direction)
            let density = Double(window?.backingScaleFactor ?? 2)
            let x = bounds.midX, y = bounds.height*0.60, size = min(bounds.width/184,bounds.height/192.5)
            sheet.paint(bounds,density,bounds.height,anchor:.zero){ctx in
                rig.draw(ctx,pose,x:x,y:y,scale:size,density:density,view:bounds)
                if bones { markJoints(ctx,rig.solve(pose),x:x,y:y,scale:size) }
            }
        }
        dirty = false
        lastDraw = now
    }
    func receive(_ e:NSEvent, at p:CGPoint) {
        guard live else {return}
        let now = clockTime()
        let t = e.timestamp > 0 ? min(now,e.timestamp) : now
        switch e.type {
        case .mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged:
            push(p,t)
        case .leftMouseDown,.rightMouseDown,.otherMouseDown:
            guard feedback, e.buttonNumber<=2 else{return}
            let side:Side = e.type == .rightMouseDown || e.modifierFlags.contains(.control) ? .right : e.type == .otherMouseDown ? .both : .left
            previous=p
            motionTime=max(motionTime,t)
            stage.down(p,side,t)
            dirty=true
        case .leftMouseUp:
            if feedback {stage.up(t); dirty=true}
        case .scrollWheel:
            if feedback {
                let k = e.hasPreciseScrollingDeltas ? 1.0 : 12.0
                stage.scroll(-e.scrollingDeltaX*k,-e.scrollingDeltaY*k,t)
                dirty=true
            }
        default:break
        }
    }
    func local(_ e:NSEvent) {
        let p=convert(e.locationInWindow,from:nil)
        receive(e,at:CGPoint(x:p.x,y:bounds.height-p.y))
    }
    override func acceptsFirstMouse(for event:NSEvent?) -> Bool { true }
    override func mouseMoved(with e:NSEvent){local(e)}
    override func mouseDragged(with e:NSEvent){local(e)}
    override func otherMouseDragged(with e:NSEvent){local(e)}
    override func rightMouseDragged(with e:NSEvent){local(e)}
    override func mouseDown(with e:NSEvent){local(e)}
    override func rightMouseDown(with e:NSEvent){local(e)}
    override func otherMouseDown(with e:NSEvent){local(e)}
    override func mouseUp(with e:NSEvent){local(e)}
    override func scrollWheel(with e:NSEvent){local(e)}
}

final class Director: NSObject, NSApplicationDelegate {
    var win:NSWindow!, view:Surface!, link:CADisplayLink!
    var monitor:NSScreen?, start=0.0
    var mouseMonitor:Any?, volume:Volume?
    var primaryTop:CGFloat=0
    private var hitPanels = [NSPanel?](repeating:nil,count:3)
    var draws=[Double](), stamps=[Double]()
    var sheetControls=[NSView](), liveControls=[NSView]()
    let slider=NSSlider(value:0,minValue:0,maxValue:15,target:nil,action:nil)
    let label=NSTextField(labelWithString:""), status=NSTextField(labelWithString:"")
    var pause:NSButton!, clips=[NSButton](), arrows=[NSButton]()
    let actionIDs = ["move","left","right","both","drag","load","scroll","meow","gentle","hard","rest"]
    var lastInfo = "", screenFrame = NSRect.zero
    var auditState=""
    var gate = PointerGate(), coverage = MenuCoverage()
    var avoidance = true, previewUntil = 0.0, nextCheck = 0.0
    var guardTimer: Timer?
    private var excludedIDs = Set<String>(), excludedPaths = Set<String>()
    private var studioBounds: CGRect?
    private var excluded=false, suppressed=false
    private var dragOrigin: CGPoint?
    private var dragging=false

    @objc private func activeChanged(_ note: Notification) {
        guard !excludedPaths.isEmpty else {return}
        refreshExclusion(note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication)
    }
    private func refreshExclusion(_ application: NSRunningApplication? = nil) {
        let front=application ?? NSWorkspace.shared.frontmostApplication
        excluded = excludedIDs.contains(front?.bundleIdentifier ?? "") ||
            excludedPaths.contains(front?.bundleURL?.standardizedFileURL.path ?? "")
        inspect(NSEvent.mouseLocation,clockTime(),force:true)
    }
    private func suppress(_ value:Bool) {
        guard value != suppressed else {return}
        suppressed=value
        gate.suspend()
        nextCheck=0
        coverage.expires=0
        if value {
            previewUntil=0; dragOrigin=nil; dragging=false
            view.stage.suspend()
            hideItems()
            link?.isPaused=true
        } else {
            view.stage.root.isHidden=false
            view.previous=nil
            view.dirty=true
            wake(clockTime())
        }
        if auditing {
            print("suppressed=\(value) excluded=\(excluded)");fflush(stdout)
        }
    }
    var lastEvent = 0.0, displayHz: Float = 60, runningHz: Float = 0
    var overlayLive: Bool { desktop && !bench && !profiling }
    var profileMode = flags.first { $0.hasPrefix("--profile-") }
    var profiling: Bool { profileMode != nil }

    func setRate(_ target: Float) {
        guard target != runningHz, let l=link else { return }
        runningHz=target
        l.preferredFrameRateRange = CAFrameRateRange(minimum:min(target,60),maximum:target,preferred:target)
    }
    func wake(_ now:Double) {
        guard !suppressed, let l=link else {return}
        if l.isPaused || now-view.lastDraw>0.055 {view.lastDraw=now-1/Double(displayHz)}
        setRate(displayHz)
        if l.isPaused { l.isPaused=false }
    }
    // Stable non-arrow spans have no rendering work. Mouse notifications and
    // the low-rate guard timer observe re-entry without rendering hidden frames.
    func inspect(_ p:CGPoint, _ now:Double, force:Bool=false) {
        guard overlayLive else {return}
        suppress(excluded || studioBounds?.contains(CGPoint(x:p.x,y:primaryTop-p.y)) == true)
        guard !suppressed, force || now >= nextCheck else {return}
        let local=localPoint(p)
        let bypass = !avoidance || now < previewUntil || (view.stage.here && (view.stage.carriesBall || dragging || view.stage.hasPress))
        let cursor = bypass ? true : NSCursor.currentSystem.map(PointerGate.ordinary)
        let blocked = !bypass && coverage.contains(p,above:win,top:primaryTop,at:now)
        resolve(cursor, blocked:blocked, local:local, time:now, bypass:bypass)
        if auditing {
            let state="arrow=\(cursor ?? false) covered=\(blocked) visible=\(view.stage.here) bypass=\(bypass)"
            if state != auditState {
                auditState=state
                print(String(format:"%.3f",now),state)
                fflush(stdout)
            }
        }
        nextCheck = now + (gate.fastCheck ? 0.007 : now-lastEvent < 0.32 ? 0.019 : 0.10)
    }
    func resolve(_ shape:Bool?, blocked:Bool, local:CGPoint, time:Double, bypass:Bool=false) {
        gate.sample(shape,blocked:blocked,now:time,bypass:bypass)
        if gate.allowed != view.stage.here {
            if gate.allowed {
                view.previous=local
                view.motionTime=time
                view.stage.move(local,time)
            }
            view.stage.appear(gate.allowed)
            view.dirty=true
            wake(time)
        } else if gate.fastCheck && link?.isPaused == true {
            wake(time)
        }
    }
    func event(_ e:NSEvent, _ p:CGPoint, item:Bool=false) {
        let now=clockTime()
        guard !excluded else {return}
        let click = e.type == .leftMouseDown || e.type == .rightMouseDown || e.type == .otherMouseDown
        let firstEvent = now-lastEvent > 0.075
        lastEvent=now
        if !view.stage.carriesBall && !view.stage.holdingDish { followScreen(p) }
        if click { coverage.expires=0 }
        if item && click { previewUntil=now+0.12 }
        if e.type == .leftMouseUp {dragging=false;dragOrigin=nil}
        if e.type == .leftMouseDown {
            dragOrigin=nil;dragging=false
            if view.feedback && !e.modifierFlags.contains(.control) {
                let cursor=NSCursor.currentSystem
                // Leave text selection and resize handles to smart avoidance.
                let eligible = !avoidance || cursor.map(PointerGate.ordinary) != false ||
                    [NSCursor.openHand,.closedHand,.pointingHand].contains(where: {
                        cursor?.hotSpot == $0.hotSpot && cursor?.image.size == $0.image.size
                    })
                if eligible { dragOrigin=p }
            }
        }
        if e.type == .leftMouseDragged, let start=dragOrigin,
           hypot(start.x-p.x,start.y-p.y)>14 {dragging=true}
        inspect(p,now,force:click || firstEvent || (dragging && !view.stage.hasPress))
        if suppressed {dragOrigin=nil;dragging=false;return}
        if dragging, view.stage.here, !view.stage.hasPress, let start=dragOrigin {
            view.stage.down(localPoint(start),.left,now)
            view.previous=nil
        }
        // A host can switch its cursor just after receiving the first event.
        if firstEvent && !view.stage.here && link.isPaused {
            DispatchQueue.main.asyncAfter(deadline:.now()+0.025) { [weak self] in
                self?.guardPointer()
            }
        }
        if !view.stage.here {
            view.previous = localPoint(p)
            return
        }
        if item && e.type == .leftMouseDown && !e.modifierFlags.contains(.control) &&
           view.feedback && view.stage.beginDishPress(localPoint(p),now) {
            dragOrigin=nil
            view.previous=localPoint(p)
        } else {
            let wasHeld = view.stage.hasManualPress
            view.receive(e,at:localPoint(p))
            // A shake has released the grip. The same drag must not pick it up
            // again on the following event, even before the next display tick.
            if dragging && wasHeld && !view.stage.hasManualPress { dragOrigin = nil }
        }
        if e.type == .leftMouseUp {inspect(p,now,force:true)}
        wake(now)
    }
    func guardPointer(){
        guard overlayLive, !excluded, link.isPaused else {return}
        let now=clockTime(), p=NSEvent.mouseLocation
        if !view.stage.carriesBall && !view.stage.holdingDish {followScreen(p)}
        inspect(p,now,force:true)
        if view.stage.here && view.previous != localPoint(p) {
            view.push(localPoint(p),now)
            lastEvent=now
            wake(now)
        }
    }
    func schedule(_ now:Double) {
        let stage=view.stage
        if suppressed || (stage.wait == .infinity && !gate.fastCheck) {
            link.isPaused=true
            return
        }
        let resting = stage.there == 1 && now-lastEvent>0.2 &&
            (stage.state == .sit || stage.state == .sleep || stage.state == .lieDown)
        setRate(resting ? 60 : displayHz)
    }
    func step(_ now:Double) {
        CATransaction.begin(); CATransaction.setDisableActions(true)
        if overlayLive {
            // Finder and some drag sessions consume the up event. Recover once
            // the physical button is released without interrupting demo gestures.
            if (dragOrigin != nil || view.stage.hasManualPress) && now-lastEvent > 0.06 &&
                NSEvent.pressedMouseButtons & 1 == 0 {
                dragging=false; dragOrigin=nil
                view.stage.up(now)
                nextCheck=0
            }
            if now >= nextCheck || now-view.motionTime > 0.023 {
                let p=NSEvent.mouseLocation
                if !view.stage.carriesBall && !view.stage.holdingDish {followScreen(p)}
                if view.stage.here && now-view.motionTime > 0.023 && view.previous != localPoint(p) {
                    view.push(localPoint(p),now)
                    lastEvent=now
                }
                inspect(p,now)
            }
        }
        if suppressed {CATransaction.commit();return}
        view.displayFrame(now)
        if view.feedback {updateItems()}
        CATransaction.commit()
        schedule(now)
    }

    func applicationDidFinishLaunching(_ note:Notification) {
        NSApp.appearance = NSAppearance(named:.aqua)
        if desktop {
            win=NSPanel(contentRect: NSRect(x:0,y:0,width:400,height:300),styleMask:[.borderless,.nonactivatingPanel],backing:.buffered,defer:false)
            win.isOpaque=false
            win.backgroundColor = .clear
            win.hasShadow=false
            win.level = .statusBar
            win.ignoresMouseEvents=true
            win.hidesOnDeactivate=false
            win.isExcludedFromWindowsMenu=true
            (win as? NSPanel)?.becomesKeyOnlyIfNeeded=true
            view=Surface(frame:win.contentView!.bounds)
            win.contentView=view
            followScreen()
            win.orderFrontRegardless()
            if overlayLive {
                // Passive mouse notifications only. The full display overlay always passes clicks through.
                mouseMonitor=NSEvent.addGlobalMonitorForEvents(matching:[.mouseMoved,.leftMouseDragged,.rightMouseDragged,.otherMouseDragged,.leftMouseDown,.leftMouseUp,.rightMouseDown,.otherMouseDown,.scrollWheel]) { [weak self] e in
                    guard let self, let q=e.cgEvent?.location else{return}
                    let p=CGPoint(x:q.x,y:self.primaryTop-q.y)
                    self.event(e,p)
                }
            }
            DispatchQueue.global(qos:.userInitiated).async {
                while let line = readLine() { DispatchQueue.main.async {self.command(line)} }
                DispatchQueue.main.async {NSApp.terminate(nil)}
            }
        } else {
            setupWindow()
        }
        win.acceptsMouseMovedEvents = true
        if !bench && !testing && !profiling {
            volume=Volume()
            volume?.changed = { [weak self] up in
                guard let self, self.view.live, self.view.feedback, self.view.stage.here else{return}
                if desktop {self.wake(clockTime())}
                self.view.stage.volume(up)
                self.view.dirty=true
            }
        }
        view.configure()
        let hz=Float(max(win.screen?.maximumFramesPerSecond ?? 60,60))
        link=view.displayLink(target:self,selector:#selector(tick))
        displayHz=hz
        setRate(hz)
        link.add(to:.main,forMode:.common)
        if overlayLive {
            NSWorkspace.shared.notificationCenter.addObserver(self,selector:#selector(activeChanged(_:)),
                name:NSWorkspace.didActivateApplicationNotification,object:nil)
            lastEvent=clockTime()
            inspect(NSEvent.mouseLocation,lastEvent,force:true)
            let timer=Timer(timeInterval:0.25,repeats:true){[weak self] _ in self?.guardPointer()}
            timer.tolerance=0.03
            guardTimer=timer
            RunLoop.main.add(timer,forMode:.common)
        }
        if profiling {startProfile()}
        if desktop { print("ready");fflush(stdout) }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ app:NSApplication) -> Bool {!desktop}
    func applicationDidChangeScreenParameters(_ notification:Notification) {
        guard desktop,win != nil else{return}
        screenFrame = .zero
        followScreen()
        if link != nil {wake(clockTime())}
    }
    func localPoint(_ p:CGPoint)->CGPoint {
        CGPoint(x:p.x-screenFrame.minX,y:screenFrame.maxY-p.y)
    }
    func followScreen(_ p:CGPoint = NSEvent.mouseLocation){
        if screenFrame.contains(p) {return}
        let screens = NSScreen.screens
        primaryTop = screens.first?.frame.maxY ?? 0
        guard let s=screens.first(where:{$0.frame.contains(p)}) ?? NSScreen.main else{return}
        if monitor != s || screenFrame != s.frame {
            let switching=monitor != nil
            monitor=s
            screenFrame=s.frame
            win.setFrame(s.frame,display:false)
            view.previous=localPoint(p)
            view.configure()
            if switching && view.stage.here {view.stage.resetTarget(localPoint(p))}
            coverage.expires=0
            view.motionTime=clockTime()
            if link != nil {
                displayHz=Float(max(60,s.maximumFramesPerSecond))
                setRate(displayHz)
            }
        }
    }
    // Only the physical footprint of an enabled object receives clicks.
    // The window covering the display stays click-through.
    private func updateItems() {
        guard overlayLive && !suppressed && view.feedback else { hideItems(); return }
        let c=view.stage.ballCenter, r=view.stage.ballRadius+9
        let ball = CGRect(x:c.x-r,y:c.y-r,width:r*2,height:r*2)
        updateHitPanel(0, view.yarnEnabled ? ball : nil)
        let meals = view.stage.idlePlay.meals
        for i in 0..<2 { updateHitPanel(i+1, meals.hitBox(i)) }
    }
    private func hideItems() {
        for i in hitPanels.indices where hitPanels[i]?.isVisible == true { hitPanels[i]?.orderOut(nil) }
    }
    private func updateHitPanel(_ i: Int, _ rect: CGRect?) {
        guard let rect else {
            if hitPanels[i]?.isVisible == true { hitPanels[i]?.orderOut(nil) }
            return
        }
        let b=CGRect(x:screenFrame.minX+rect.minX,y:screenFrame.maxY-rect.maxY,
                     width:rect.width,height:rect.height).integral
        if hitPanels[i] == nil {
            let panel=NSPanel(contentRect:b,styleMask:[.borderless,.nonactivatingPanel],backing:.buffered,defer:false)
            panel.isOpaque=false
            panel.backgroundColor=NSColor.black.withAlphaComponent(0.002)
            panel.hasShadow=false
            panel.hidesOnDeactivate=false
            panel.level=win.level
            panel.isExcludedFromWindowsMenu=true
            panel.becomesKeyOnlyIfNeeded=true
            panel.acceptsMouseMovedEvents=true
            let hit=ItemInput(frame:panel.contentView!.bounds)
            hit.driver=self
            panel.contentView=hit
            hitPanels[i]=panel
        }
        guard let panel=hitPanels[i] else {return}
        if panel.frame != b {panel.setFrame(b,display:false)}
        if panel.collectionBehavior != win.collectionBehavior {panel.collectionBehavior=win.collectionBehavior}
        if !panel.isVisible {panel.orderFrontRegardless()}
    }
    func command(_ line:String) {
        let args=line.split(separator:" ")
        guard let cmd=args.first else{return}
        let n=Int(args.last!) ?? -2
        let now=clockTime()
        if cmd == "play" || cmd == "demo" {
            previewUntil=now+0.85
            inspect(NSEvent.mouseLocation,now,force:true)
            if suppressed {previewUntil=0;return}
        }
        switch cmd {
        case "exclude" where args.count == 2:
            guard let data=Data(base64Encoded:String(args[1])),
                  let paths=try? JSONDecoder().decode([String].self,from:data) else {return}
            let urls=paths.filter{$0.hasPrefix("/") && $0.lowercased().hasSuffix(".app")}
                .map {URL(fileURLWithPath:$0).standardizedFileURL}
            excludedPaths=Set(urls.map{$0.path})
            excludedIDs=Set(urls.compactMap{Bundle(url:$0)?.bundleIdentifier})
            refreshExclusion()
            return
        case "studio":
            let box=args.dropFirst().compactMap{Double($0)}
            studioBounds=box.count==4 ? CGRect(x:box[0],y:box[1],width:box[2],height:box[3]):nil
            inspect(NSEvent.mouseLocation,now,force:true)
            return
        case "bowls" where args.count == 3:
            guard let water = Int(args[1]), let food = Int(args[2]) else { return }
            view.stage.idlePlay.meals.configure(water,food)
            updateItems()
            view.dirty = true
        case "size" where (50...160).contains(n):
            view.catSize=Double(n)/100
            view.configure()
            updateItems()
        case "avoid" where n==0 || n==1:
            avoidance=n==1
            inspect(NSEvent.mouseLocation,now,force:true)
        case "config" where args.count==7:
            view.orange=args[1]=="orange"; view.overlaySkin=String(args[1])
            view.stage.fixedDirection=(-1...7).contains(n) ? n:-1
            view.stage.reduce(args[2]=="1")
            view.feedback=args[3]=="1"
            view.yarnEnabled=args[5]=="1" && view.feedback
            if !view.feedback {view.stage.cancelDrag();dragOrigin=nil;dragging=false}
            else if !view.yarnEnabled && view.stage.carriesBall {view.stage.cancelDrag()}
            let behavior:NSWindow.CollectionBehavior=args[4]=="1" ? [.canJoinAllSpaces,.fullScreenAuxiliary,.ignoresCycle] : [.ignoresCycle]
            if win.collectionBehavior != behavior {win.collectionBehavior=behavior}
            view.configure()
            updateItems()
        case "play" where actionIDs.indices.contains(n):
            view.stage.perform(actionIDs[n]);view.dirty=true
        case "demo" where labels.indices.contains(n):
            view.stage.demo(n);view.dirty=true
        default:return
        }
        wake(now)
    }
    @objc func tick(_ l:CADisplayLink){
        if !desktop && !bench && !testing && !win.occlusionState.contains(.visible) {
            view.lastDraw=clockTime()
            return
        }
        let now=clockTime()
        if desktop && !bench {step(now);return}
        if start==0 {start=now}
        let t=now-start
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        if desktop && !view.stage.carriesBall && !view.stage.holdingDish {followScreen()}
        if desktop && bench && now >= nextCheck {
            // Include public pointer and coverage sampling cost in the motion run.
            _ = NSCursor.currentSystem.map(PointerGate.ordinary)
            _ = coverage.contains(NSEvent.mouseLocation,above:win,top:primaryTop,at:now)
            nextCheck=now+0.019
        }
        if bench {
            let p=CGPoint(x:view.bounds.midX+190*cos(t*3.4),y:view.bounds.midY+90*sin(t*5))
            if t>=3 && !view.orange {view.orange=true;view.configure()}
            view.displayFrame(now,p)
            if t>=0.5 {draws.append((clockTime()-now)*1000);stamps.append(now)}
            if t>=5.5 && !draws.isEmpty {
                let times=draws.sorted(), steps=zip(stamps.dropFirst(),stamps).map{1000*($0.0-$0.1)}.sorted()
                let fps=Double(steps.count)/(now-stamps[0])
                if !steps.isEmpty {
                    print(String(format:"display link / %d callbacks / %.2f fps / interval p95 %.2f ms, max %.2f ms / draw p95 %.2f ms / screen max %d Hz",times.count,fps,steps[steps.count*95/100],steps.last!,times[times.count*95/100],win.screen?.maximumFramesPerSecond ?? 0))
                }
                l.invalidate();DispatchQueue.main.async {NSApp.terminate(nil)}
            }
        } else {
            if testing {check(t)}
            view.displayFrame(now)
        }
        if desktop {
            updateItems()
        } else {refresh()}
        CATransaction.commit()
    }
    // Deterministic checks run only when requested by the test driver. No
    // system input is posted and this helper never changes the system cursor.
    func startProfile() {
        let p=CGPoint(x:view.bounds.midX,y:view.bounds.midY)
        let idle=profileMode=="--profile-idle"
        view.stage.resetTarget(p)
        view.previous=p
        lastEvent=clockTime()
        var lastCPU=0.0, lastTime=0.0, frames=0
        for seconds in idle ? [0.0,5.0,11.0,16.0] : [0.0,1.0,5.0,9.0,10.1,11.0] {
            DispatchQueue.main.asyncAfter(deadline:.now()+seconds){ [self] in
                let cpu=Double(clock())/Double(CLOCKS_PER_SEC), t=clockTime()
                if lastTime > 0 {
                    print(String(format:"%.0fs: %@ %.2f%% of one core, frames %d, link paused %@",seconds,view.stage.state.rawValue,(cpu-lastCPU)*100/(t-lastTime),view.stage.frames-frames,String(link.isPaused)))
                }
                if !idle && (seconds==5 || seconds==9 || seconds==10.1) {
                    precondition(link.isPaused && view.stage.gone && view.stage.frames==frames)
                    let q=CGPoint(x:p.x-92,y:p.y+41)
                    resolve(true,blocked:false,local:q,time:t)
                    if seconds<10 {precondition(!view.stage.here && link.isPaused)}
                }
                let count=view.stage.frames-frames
                lastCPU=cpu; lastTime=t; frames=view.stage.frames
                if seconds == (idle ? 16 : 11) {
                    if idle {precondition(view.stage.state == .sit && !view.stage.idlePlay.active && !link.isPaused && count > 200)}
                    else {precondition(view.stage.here && view.stage.there==1 && view.stage.last!.away<1)}
                    NSApp.terminate(nil)
                }
            }
        }
        if !idle {
            DispatchQueue.main.asyncAfter(deadline:.now()+0.42){ [self] in
                resolve(false,blocked:false,local:p,time:clockTime())
            }
        }
    }

    func setupWindow(){
        win=NSWindow(contentRect:NSRect(x:0,y:0,width:1056,height:648),styleMask:[.titled,.closable,.miniaturizable],backing:.buffered,defer:false)
        win.title="PawShift  ·  动作实验室"
        win.backgroundColor=NSColor(calibratedWhite:0.985,alpha:1)
        let root=win.contentView!
        view=Surface(frame:NSRect(x:20,y:74,width:1016,height:515))
        view.layer!.backgroundColor=rgb(0xEBEBE9)
        view.layer!.cornerRadius=15
        root.addSubview(view)
        func add(_ v:NSView,_ x:Int,_ y:Int,_ w:Int,_ h:Int,_ group:Int=0){
            v.frame=NSRect(x:x,y:648-y-h,width:w,height:h)
            root.addSubview(v)
            if group==1 {liveControls.append(v)}
            if group==2 {sheetControls.append(v)}
        }
        func text(_ name:String,_ x:Int,_ y:Int,_ width:Int,_ size:Double,_ group:Int=0) {
            let t=NSTextField(labelWithString:name)
            t.font = .systemFont(ofSize:size,weight:.semibold)
            add(t,x,y,width,24,group)
        }
        func segment(_ items:[String],_ x:Int,_ y:Int,_ width:Int,_ tag:Int,_ group:Int=0,_ selected:Int=0){
            let control=NSSegmentedControl(labels:items,trackingMode:.selectOne,target:self,action:#selector(segmentChanged(_:)))
            control.selectedSegment=selected;control.tag=tag;control.segmentDistribution = .fillEqually
            add(control,x,y,width,30,group)
        }
        @discardableResult func button(_ title:String,_ x:Int,_ y:Int,_ width:Int,_ tag:Int,_ group:Int)->NSButton {
            let b=NSButton(title:title,target:self,action:#selector(handle(_:)))
            b.bezelStyle = .regularSquare
            b.tag=tag
            b.setButtonType(.momentaryPushIn)
            b.font = .systemFont(ofSize:13,weight:.medium)
            add(b,x,y,width,32,group)
            return b
        }
        text("PawShift",22,15,160,21)
        segment(["鼠标互动","逐帧检查"],416,13,218,1,0,flags.contains("--sheet") || testing ? 1:0)
        segment(["黑猫","橘猫"],874,13,162,2)
        let sound=NSButton(checkboxWithTitle:"音效",target:self,action:#selector(handle(_:)))
        sound.tag=70;add(sound,789,16,77,24,1)
        for (i,title) in ["移动","左键","右键","中键","拖毛线","加载","滚动","喵叫","轻摇","快摇","休息"].enumerated(){
            button(title,20+i*93,586,86,100+i,1)
        }
        status.font = .systemFont(ofSize:12,weight:.medium)
        status.textColor = .secondaryLabelColor
        add(status,24,624,1012,20,1)
        text("动作",638,74,150,15,2)
        for (i,title) in labels.enumerated(){
            clips.append(button(title,638+i%4*100,109+i/4*41,94,i,2))
        }
        text("朝向",638,292,120,15,2)
        for (i,pos) in [7,8,5,2,1,0,3,6].enumerated(){
            arrows.append(button(compass[i],638+pos%3*56,325+pos/3*41,50,20+i,2))
        }
        text("播放速度",845,292,158,15,2)
        segment(["¼×","½×","1×"],845,326,185,3,2,2)
        let skeleton=NSButton(checkboxWithTitle:"显示骨骼",target:self,action:#selector(handle(_:)))
        skeleton.tag=61;add(skeleton,846,378,160,26,2)
        label.font = .monospacedDigitSystemFont(ofSize:14,weight:.medium)
        add(label,638,473,398,26,2)
        slider.target=self;slider.action = #selector(scrub(_:));slider.isContinuous=true
        add(slider,638,506,398,32,2)
        button("上一帧",638,553,120,51,2)
        pause=button("暂停",769,553,130,52,2)
        button("下一帧",910,553,120,53,2)
        text("拖动滑块逐帧检查，播放时按屏幕刷新节奏连续计算姿态。",23,607,600,13,2)
        switchMode(!flags.contains("--sheet") && !testing)
        win.center()
        if bench || testing {win.orderFrontRegardless()}
        else {win.makeKeyAndOrderFront(nil);NSApp.activate(ignoringOtherApps:true)}
    }
    func switchMode(_ live:Bool){
        view.stage.up(clockTime())
        view.live=live
        for v in sheetControls {v.isHidden=live}
        for v in liveControls {v.isHidden = !live}
        view.frame = NSRect(x:20,y:live ? 74:58,width:live ? 1016:594,height:live ? 515:531)
        view.lastDraw=clockTime()
        view.previous=nil
        view.configure()
        lastInfo=""
        updateButtons()
    }
    @objc func segmentChanged(_ s:NSSegmentedControl){
        if s.tag==1 {switchMode(s.selectedSegment==0)}
        if s.tag==2 {view.orange=s.selectedSegment==1;view.configure()}
        if s.tag==3 {view.speed=[0.25,0.5,1.0][s.selectedSegment]}
    }
    func updateButtons(){
        for (i,b) in clips.enumerated(){ b.bezelColor = i==view.index ? .systemYellow:nil }
        for (i,b) in arrows.enumerated(){ b.bezelColor = i==view.direction ? .systemYellow:nil }
        slider.maxValue=Double(frameCounts[view.index]-1)
        pause.title=view.playing ? "暂停":"播放"
        view.dirty=true
        refresh()
    }
    @objc func handle(_ b:NSButton){
        let tag=b.tag
        switch tag {
        case 0..<16: view.index=tag;view.u=0
        case 20..<28: view.direction=tag-20
        case 51,53: seek(view.frameNumber+(tag-52))
        case 52: view.playing.toggle();if !view.playing {seek(view.frameNumber)}
        case 61: view.bones=b.state == .on
        case 70: view.audio=b.state == .on;view.configure()
        case 100..<111: view.stage.perform(actionIDs[tag-100])
        default:break
        }
        updateButtons()
    }
    func seek(_ frame:Int){
        view.playing=false
        let count=frameCounts[view.index]
        view.u=samplePhase(view.index,(frame+count)%count)
    }
    @objc func scrub(_ s:NSSlider){seek(Int(s.doubleValue.rounded()));updateButtons()}
    func refresh(){
        if view.live {
            let id=Clip.allCases.firstIndex(of:view.stage.state) ?? 0
            let str="当前动作  ·  "+labels[id]+"        在灰色区域内移动、按键、滚动或拖动毛线球。停一下，看看它怎么入睡。"
            if lastInfo != str {status.stringValue=str;lastInfo=str}
        } else {
            let i=view.index, n=view.frameNumber
            let str="\(labels[i])  \(compass[view.direction])     \(n+1) / \(frameCounts[i])     ·     \(Clip.allCases[i].duration) s"
            if str != lastInfo {label.stringValue=str;slider.integerValue=n;lastInfo=str}
        }
    }
    // Exercise the same AppKit adapter as the desktop without posting synthetic
    // events to macOS or moving a user's pointer.
    func checkAdapter(){
        let v=Surface(frame:NSRect(x:0,y:0,width:1380,height:910))
        v.stage.layout(1380,910,1)
        let p=CGPoint(x:550,y:380)
        let t=clockTime()
        for (type,btn,clip) in [(CGEventType.leftMouseDown,CGMouseButton.left,Clip.pawLeft),
                                (.rightMouseDown,.right,.pawRight),(.otherMouseDown,.center,.pawBoth)] {
            v.stage.resetTarget(p)
            let cg=CGEvent(mouseEventSource:nil,mouseType:type,mouseCursorPosition:p,mouseButton:btn)!
            cg.flags=[]
            let e=NSEvent(cgEvent:cg)!
            v.receive(e,at:p)
            v.stage.frame(1/60)
            precondition(v.stage.state==clip)
        }
        for percent in [50,100,160] {
            v.catSize=Double(percent)/100
            v.configure()
            v.stage.resetTarget(p)
            for (type,dx) in [(CGEventType.leftMouseDown,0.0),(.leftMouseDragged,8.0),(.leftMouseDragged,40.0),(.leftMouseUp,40.0)] {
                let q=CGPoint(x:p.x+dx,y:p.y)
                let cg=CGEvent(mouseEventSource:nil,mouseType:type,mouseCursorPosition:q,mouseButton:.left)!
                cg.flags=[]
                v.receive(NSEvent(cgEvent:cg)!,at:q)
                v.stage.frame(1/60)
                precondition(abs(v.stage.last!.scale-Stage.base*v.catSize)<0.001)
                precondition(v.stage.pushing == (type == .leftMouseDragged && dx > 14))
            }
        }
        v.catSize=1;v.configure()
        print("PASS AppKit press / 8 pt / 40 pt drag / release at 50, 100 and 160 percent")
        for d:Int32 in [-90,90] {
            v.stage.resetTarget(p)
            let scroll=CGEvent(scrollWheelEvent2Source:nil,units:.pixel,wheelCount:1,wheel1:d,wheel2:0,wheel3:0)!
            let e=NSEvent(cgEvent:scroll)!
            v.receive(e,at:p)
            v.stage.frame(1/60)
            precondition(v.stage.state == .roll)
        }
        v.stage.resetTarget(p)
        v.stage.volume(true)
        v.stage.frame(1/60)
        precondition(v.stage.state == .meow)
        v.stage.resetTarget(p)
        v.stage.perform("load");v.stage.frame(1/60)
        precondition(v.stage.state == .loading)
        v.stage.perform("load");v.stage.frame(1/60)
        precondition(v.stage.state != .loading)
        v.stage.resetTarget(p)
        v.feedback=false
        let ev=CGEvent(mouseEventSource:nil,mouseType:.leftMouseDown,mouseCursorPosition:p,mouseButton:.left)!
        v.receive(NSEvent(cgEvent:ev)!,at:p)
        v.stage.frame(1/60)
        precondition(v.stage.state == .idle)
        v.stage.up(t)
        print("PASS local AppKit events L/R/M, two wheel directions, output-level callback, load toggle, feedback disabled")
    }
    var steps=0
    func check(_ t:Double){
        if steps<128 {
            view.direction=steps%8
            view.index=steps/8
            view.bones=steps%2==0
            view.orange=steps%3==1
            view.configure()
            seek(frameCounts[view.index]/2)
            updateButtons()
            precondition(!view.live && view.stage.root.isHidden && !view.sheet.layer.isHidden)
            precondition(view.frameNumber == frameCounts[view.index]/2)
            precondition(slider.integerValue==view.frameNumber)
        } else if steps==128 {
            precondition(view.sheet.layer.contents != nil)
            switchMode(true)
        } else if steps<195 {
            if (steps-129)%6==0 {view.stage.perform(actionIDs[(steps-129)/6])}
        } else {
            precondition(view.live && view.stage.frames>60 && view.sheet.layer.isHidden)
            checkAdapter()
            print("PASS 128 sheet combinations, exact seek, visible layer, 11 action controls, live mode")
            link.invalidate();DispatchQueue.main.async{NSApp.terminate(nil)}
        }
        steps+=1
    }
}
final class ItemInput:NSView {
    weak var driver:Director?
    override func acceptsFirstMouse(for event:NSEvent?)->Bool {true}
    func forward(_ e:NSEvent){
        guard let d=driver,let w=window else{return}
        let p=w.convertPoint(toScreen:e.locationInWindow)
        d.event(e,p,item:true)
    }
    override func mouseMoved(with e:NSEvent){forward(e)}
    override func mouseDown(with e:NSEvent){forward(e)}
    override func mouseDragged(with e:NSEvent){forward(e)}
    override func mouseUp(with e:NSEvent){forward(e)}
    override func rightMouseDown(with e:NSEvent){forward(e)}
    override func otherMouseDown(with e:NSEvent){forward(e)}
    override func scrollWheel(with e:NSEvent){forward(e)}
}
SkinProof.run(CommandLine.arguments)
let app=NSApplication.shared
app.setActivationPolicy(desktop || bench || testing ? .accessory:.regular)
let director=Director()
app.delegate=director
app.run()
