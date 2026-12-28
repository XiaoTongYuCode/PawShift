import AppKit
import QuartzCore
func fresh(_ f:Double=1)->Brain{
    let b=Brain(x:685,y:390,scale:f,calm:false)
    b.setBounds(1380,910);return b
}
// Use the same path with sparse events, coalesced events and fast sweeps.
// Position stays continuous even when the last event was less than 70 ms ago.
for hz in [30, 60, 120] {
    for scale in [0.6, 1.16, 2.03] {
        let dt = 1 / Double(hz)
        for jump in [false, true] {
            let b = Brain(x: 150, y: 380, scale: scale, calm: false)
            b.setBounds(1500, 950)
            b.pointerMove(150, 380, 0)
            var last = b.update(dt, 0)
            var running = 0, caught = false
            for i in 1...hz*4 {
                let ms = Double(i) * dt * 1000
                if i == 1 { b.pointerMove(152, 380, ms) }
                let start = jump ? hz/3 : 2
                if i == start { b.pointerMove(1380, 380, ms) }
                if i == start + hz/3 { b.pointerMove(110, 790, ms) }
                let pos = b.update(dt, ms)
                let travel = hypot(pos.x - last.x, pos.y - last.y)
                precondition(travel <= 1400 * dt, "jump at \(hz) Hz: \(travel)")
                if i == start + hz/5 { precondition(pos.x > 190 && pos.x < 650) }
                if b.state == .run { running += 1 }
                if i > start + hz/3 && pos.away < 3 { caught = true }
                last = pos
            }
            precondition(caught && running >= hz/8)
        }
        let b = Brain(x: 100, y: 500, scale: scale, calm: false)
        var landed = false
        b.onHit = { _, _, _ in
            precondition((b.out?.away ?? .infinity) < 20)
            landed = true
        }
        b.pointerMove(100, 500, 0)
        for i in 0..<hz*4 {
            let ms = Double(i) * dt * 1000
            if i == 1 { b.press(.left, 1330, 500, ms) }
            _ = b.update(dt, ms)
            if i < hz/2 { precondition(!landed) }
        }
        precondition(landed)
    }
    print("PASS bounded pursuit, reversal, catch-up and deferred click at", hz, "Hz")
}
for hz in [60,120] {
    let dt=1.0/Double(hz)
    let b=fresh()
    var events=[Clip]()
    var breath=[Double](), tail=[Double](), ear=[Double]()
    var hits=[Side]()
    b.onHit={side,_,_ in hits.append(side)}
    for i in 0..<(hz*89) {
        let t=Double(i)*dt, m=t*1000
        if i<=hz/2{b.pointerMove(685-430*t,390,m)}
        if i==hz*85{b.pointerMove(490,390,m)}
        if i==hz*87+hz/4{b.press(.left,490,390,m)}
        if i==hz*87+hz*3/4{b.press(.right,490,390,m)}
        if i==hz*88+hz/4{b.press(.both,490,390,m)}
        let old=b.state, out=b.update(dt,m)
        precondition(out.x.isFinite && out.y.isFinite && out.pose.root.yaw.isFinite)
        if b.state != old {
            events.append(b.state)
            print(String(format:"%d Hz  %+7.3f   %@",hz,t-0.5,b.state.rawValue))
        }
        if t>5 && t<8 {precondition(b.state == .sit)}
        if t>22 && t<85 {precondition(b.state == .sleep)}
        if t>78 && t<85 {
            breath.append(out.pose.chest.y)
            tail.append(out.pose.tail.curlSide)
            ear.append(out.pose.earL.splay)
        }
    }
    for channel in [breath,tail,ear] {
        precondition(channel.max()! - channel.min()! > 0.025)
        let changing=zip(channel,channel.dropFirst()).filter{abs($0-$1)>0.0000001}.count
        precondition(changing > hz/4)
    }
    print("PASS breathing, tail and ear movement after 78 seconds at",hz,"Hz")
    precondition([Clip.sit,.lieDown,.sleep,.wake].allSatisfy{events.contains($0)})
    precondition(hits == [.left,.right,.both])
    for side in [Side.left,.right,.both] {
        let cat=fresh()
        cat.trigger(.lieDown) // Explicit Rest is immediate even with a long idle clock.
        var landed=false
        cat.onHit={key,_,_ in landed=key==side}
        for i in 0..<(6*hz) {
            if i==5*hz{precondition(cat.state == .sleep);cat.press(side,685,390,5000)}
            _=cat.update(dt,Double(i)*dt*1000)
        }
        precondition(landed)
    }
    for (radius,frames,expected) in [(23,5,Clip.purr360),(36,4,.idle),(55,7,.idle),(54,4,.idle),(195,4,.idle)] {
        let cat=fresh()
        var actual=Clip.idle
        let samples=frames*hz/60
        for i in 0..<(10*samples){
            let x=685+Double(radius)*(1-2*abs(Double(i%(2*samples))/Double(samples)-1))
            let ms=Double(i)*dt*1000+5000
            cat.pointerMove(x,390,ms)
            _=cat.update(dt,ms)
            if cat.state == .spinFall || cat.state == .purr360 {actual=cat.state;break}
        }
        print(hz,"±",radius,frames,"/60 s",actual.rawValue,"expected",expected.rawValue)
        precondition(actual==expected)
    }
    for direction in [-1.0,1.0] {
        let cat=fresh()
        cat.scroll(0,120*direction,0)
        var active=false
        for i in 0..<hz{_=cat.update(dt,Double(i)*dt*1000);active=active || cat.state == .roll}
        precondition(active)
    }
    let cat=fresh()
    var grip=0.0, loud=false
    cat.onMeow={_ in loud=true}
    for i in 0..<hz*4 {
        if i==hz {cat.grab(height:12,dy:4)}
        if i==hz*2 {cat.drop()}
        if i==hz*3 {cat.meow(1)}
        let pose=cat.update(dt,Double(i)*dt*1000)
        grip=max(grip,pose.grip?.g ?? 0)
        if i==hz*3 {precondition((pose.grip?.g ?? 0)<0.05)}
    }
    precondition(grip>0.90 && loud)
    print("PASS \(hz) Hz sleep, wake, L/R/M, click from sleep, both wheel directions, grip, release, meow")
}

// Gesture timings are event times, independent of the drawing rate. Synthetic
// targets, posture changes and tiny pointer jitter must never count as turns.
func checkPhysicalShakes() {
    // Same-direction yaw across the ±π seam. The time threshold applies
    // to the cat's turn, not to the duration or diameter of a pointer loop.
    for hz in [15, 30, 60, 120, 240] {
        for sign in [-1.0, 1.0] {
            for (degrees, ms, expected) in [(360.0,800.0,false),(720,1000,false),(1079,1850,false),(1080,2000,true),(1080,2001,false),(1350,2400,true)] {
                var d = HeadingTurn(), hit = false
                for i in 0...hz {
                    let u = Double(i) / Double(hz)
                    if d.add(wrap(2.9 + sign*u*degrees*DEG),at:u*ms) { hit = true }
                }
                precondition(hit == expected)
            }
            var d = HeadingTurn()
            for i in 0...60 {
                let a = Double(i < 30 ? i : 60-i)*24
                precondition(!d.add(wrap(sign*a*DEG),at:Double(i)*20))
            }
            let cat = fresh()
            for i in 0...(hz*3) {
                let t = Double(i)/Double(hz)
                let a = sign*t*TAU*1.8
                cat.pointerMove(685+180*cos(a),390+100*sin(a),1000*t)
                _ = cat.update(1/Double(hz),1000*t)
            }
            precondition(cat.state == .spinFall, "steering turn at \(hz) \(sign)")
        }
    }
    // A complete mouse trajectory between frames leaves the cat facing
    // the same way, and cannot supply a turn.
    let still = fresh()
    for i in 0...60 {
        let a = Double(i)*TAU/60
        still.pointerMove(685+110*cos(a),390+110*sin(a),Double(i)*15)
    }
    for i in 0...30 {
        _ = still.update(1/60,900+Double(i)*1000/60)
        precondition(still.state != .spinFall)
    }
    for angle in [0.0, .pi/4, .pi/2, -.pi/3] {
        for (positions, interval, shouldPurr) in [
            ([0.0, 18, -17, 20, -1], 140.0, true),
            ([0, 3, -2, 3, -3, 1], 70, false), ([0, 16, -16, 12], 90, false),
            ([0, 70, -20], 90, false), ([0, 66, 82, 150, 320], 90, false),
            ([0, 20, -18, 20, 0], 280, false), ([0, 10, -10, 10, 0], 100, false),
            ([0, 48, -48, 48, -48, 48], 50, false), ([0, 190, -190, 190, -190], 80, false),
            ([0, 610, -500, 550, -500], 90, false)
        ] {
            let b = fresh(0.6)
            for (i,r) in positions.enumerated() {
                let t = interval * Double(i)
                b.pointerMove(685 + r*cos(angle), 390 + r*sin(angle), t)
                _ = b.update(1/60, t)
                precondition(b.state != .spinFall)
                precondition((b.state == .purr360) == (shouldPurr && i == positions.count-1))
            }
        }
    }
    let auto = fresh()
    auto.trigger(.run)
    for i in 0...260 {
        _ = auto.update(1/60, Double(i)*1000/60)
        precondition(auto.state != .spinFall && auto.state != .purr360)
    }
    print("PASS physical loops, small reversals, travel, jitter and scripted turns")
}
checkPhysicalShakes()

func checkShakeInterrupts() {
    for id in ["move","left","right","both","drag","load","scroll","meow","gentle","hard","side","eat","drink"] {
        let v = Stage()
        v.layout(650,460,0.0001)
        v.config(.init(size:1.35,yarn:true,spot:false))
        v.setUpPreview()
        v.previewAction(id)
        if id == "eat" || id == "drink" {
            for _ in 0..<360 where v.idlePlay.phase != .meal { v.previewFrame(1/60) }
            precondition(v.idlePlay.phase == .meal)
        } else {
            for _ in 0..<(id == "side" ? 320 : id == "drag" ? 89 : 7) { v.previewFrame(1/60) }
            if id == "side" { precondition(v.state == .sleep) }
            if id == "drag" { precondition(v.pushing) }
        }
        let t = ProcessInfo.processInfo.systemUptime
        let mild = ["hard","load","drag","scroll","meow","left","eat"].contains(id)
        let samples = mild ? 4 : 175
        for i in 0...samples {
            let a = TAU * Double(i)/32
            let p = mild ? CGPoint(x: 315 + [0.0,18,-18,18,0][i], y: 252) :
                CGPoint(x:315 + 155*cos(a), y:252 + 78*sin(a))
            v.previewMove(p, t + Double(i)*(mild ? 0.12 : 1/60))
            v.previewFrame(1/60)
        }
        for _ in 0..<12 {v.previewFrame(1/60)}
        precondition(v.state == (mild ? .purr360 : .spinFall), id + " failed to hand off: " + v.info)
        precondition(!v.hasPress && !v.idlePlay.active && v.last?.grip == nil)
    }
    // Keep the pointer edge case separate from toolbar demos. Here the user
    // is still holding the primary button and the floor clamps the y target.
    let held = Stage()
    held.layout(650,460,0.0001)
    held.config(.init(size:1.35,yarn:true,spot:false))
    held.setUpPreview()
    let t = ProcessInfo.processInfo.systemUptime
    let center = held.ballCenter
    held.down(center, .left, t)
    held.move(CGPoint(x:center.x+20, y:center.y),t+0.02)
    held.previewFrame(1/60)
    precondition(held.pushing)
    let floor = CGPoint(x:300,y:154)
    for (i,y) in [32.0,50,14,50,32].enumerated() {
        held.previewMove(floor,t+0.75+0.1*Double(i),raw:CGPoint(x:300,y:y))
        held.previewFrame(1/60)
    }
    held.up(t+1.2)
    held.leavePreview()
    for _ in 0..<48 { held.previewFrame(1/60) }
    precondition(!held.hasPress && !held.idlePlay.active && held.state == .purr360)
    print("PASS physical shake takes over running, paws, toy, rolling, sound, sleep, meals and other shakes")
}
checkShakeInterrupts()

// Check pickup and release through the shared desktop and workbench stage.
for (style,name) in ["yarn","bounce","tennis","beach"].enumerated() {
    let stage=Stage(), w=1016.0, h=515.0
    stage.layout(w,h,1)
    let tag="v166110EFB460CA823CFFF5DF39221ACE7D32F8B777FFE5B2392825FFE1A3"
    precondition(Coat.from(tag).ears == 6)
    stage.config(.init(size:1.24,coat:style==0 ? "black" : tag+":"+String(style),yarn:true,smooth:true,spot:false))
    precondition(stage.info.contains("toy="+name))
    let initial=CGPoint(x:w*0.74,y:h*0.662-19)
    let now={ProcessInfo.processInfo.systemUptime}
    stage.move(initial,now());stage.appear(true)
    stage.frame(1/120)
    precondition(stage.isOver)
    stage.down(initial,.left,now())
    var progress=0.0
    for i in 1...100 {
        let p=CGPoint(x:initial.x-2.4*Double(i),y:initial.y-1.5*Double(i))
        stage.move(p,now())
        stage.frame(1/120)
        progress=max(progress,stage.last?.grip?.g ?? 0)
    }
    stage.up(now())
    for _ in 0..<100 {stage.frame(1/120)}
    print(name,"drag peak grip",progress,"released",stage.last?.grip?.g ?? 0)
    precondition(progress>0.95 && (stage.last?.grip?.g ?? 0)<0.05)
    print("PASS Stage",name,"pickup, travel and release")
}
for hz in [60,120] {
    for kind:Yarn.Kind in [.yarn,.bounce,.tennis,.beach] {
        let ball=Yarn()
        ball.bounds(640,0,400,1,again:true)
        ball.kind=kind
        precondition(ball.tail.isEmpty == (kind != .yarn))
        ball.vx = -530;ball.release()
        var peak=0.0,rebound=0
        for _ in 0..<(15*hz) {
            let down=ball.vy<0;ball.step(1.0/Double(hz),false)
            if down && ball.vy>0 {rebound+=1}
            peak=max(peak,ball.y)
        }
        precondition(!ball.moving && ball.y==0)
        if kind == .bounce {precondition(rebound>=3 && peak>16)}
        if kind == .yarn {precondition(peak==0)}
        ball.kind = .yarn
        precondition(ball.tail.count==15)
        print("PASS",hz,kind,"max height",peak,"rebounds",rebound,"at rest")
    }
}

do {
    let stage=Stage()
    stage.layout(1380,910,1)
    stage.config(.init(size:1,yarn:true,smooth:true,spot:false))
    let p=CGPoint(x:245,y:315), t=ProcessInfo.processInfo.systemUptime
    stage.move(p,t); stage.appear(true)
    stage.down(p,.left,t)
    stage.move(CGPoint(x:p.x+10,y:p.y),t+0.015)
    stage.frame(1/60)
    precondition(!stage.pushing && stage.state == .pawLeft)
    for n in 1...75 {
        let dt=Double(n)/60
        stage.move(CGPoint(x:p.x+15+dt*290,y:p.y),t+dt)
        stage.frame(1/60)
        precondition(stage.pushing && !stage.carriesBall)
    }
    precondition((stage.last?.grip?.g ?? 0)>0.95)
    stage.up(t+1.25)
    for _ in 0..<45 { stage.frame(1/60) }
    precondition(!stage.hasPress && (stage.last?.grip?.g ?? 0)<0.05)
    stage.suspend()
    precondition(stage.root.isHidden && stage.gone && stage.wait == .infinity)
    stage.root.isHidden=false
    stage.resetTarget(CGPoint(x:310,y:350))
    stage.frame(1/60)
    precondition(stage.state == .idle && stage.last!.away < 1)
    print("PASS click tolerance, sustained blank drag push, drop, suspension, screen change resets history")
}

// Verify the AppKit cursor families used in text fields, links and resize borders.
do {
    let app=NSApplication.shared
    app.setActivationPolicy(.accessory)
    precondition(PointerGate.ordinary(.arrow))
    for cursor in [NSCursor.iBeam,.pointingHand,.resizeLeftRight,.resizeUpDown,.crosshair,.openHand,.closedHand,.iBeamCursorForVerticalLayout] {
        precondition(!PointerGate.ordinary(cursor))
    }
    var gate=PointerGate()
    gate.sample(true,blocked:false,now:1)
    gate.sample(true,blocked:false,now:1.040)
    precondition(gate.allowed)
    gate.sample(false,blocked:false,now:1.1)
    precondition(!gate.allowed)
    for i in 0..<12 {
        let t=2+Double(i)*0.05
        gate.sample(true,blocked:false,now:t)
        gate.sample(true,blocked:false,now:t+0.039)
        precondition(!gate.allowed)
        gate.sample(false,blocked:false,now:t+0.0398)
    }
    for i in 0..<6 {
        let t=3+Double(i)*5
        gate.sample(true,blocked:false,now:t)
        gate.sample(true,blocked:false,now:t+2.95)
        precondition(!gate.allowed && !gate.fastCheck)
        gate.sample(i%2==0,blocked:i%2==0,now:t+2.96)
    }
    gate.sample(true,blocked:false,now:34)
    gate.sample(nil,blocked:false,now:36.9)
    gate.sample(true,blocked:false,now:39)
    gate.sample(true,blocked:false,now:41.999)
    precondition(!gate.allowed)
    gate.sample(true,blocked:false,now:42)
    precondition(gate.allowed)
    gate.sample(true,blocked:true,now:44.1)
    precondition(!gate.allowed)
    gate.sample(false,blocked:true,now:44.2,bypass:true)
    precondition(gate.allowed)
    gate.suspend()
    gate.sample(true,blocked:false,now:45)
    gate.sample(true,blocked:false,now:47.999)
    precondition(!gate.allowed)
    gate.sample(true,blocked:false,now:48)
    precondition(gate.allowed)
    print("PASS 3s continuous safe time, repeated interruptions, missing cursor, suppression and explicit bypass")
    print("PASS AppKit cursor shapes, switching, 12 transient arrows, menu and bypass")
}
for hz in [60,120] {
    let stage=Stage()
    stage.layout(1380,910,2)
    stage.config(.init(yarn:false,smooth:true,spot:false))
    let t=ProcessInfo.processInfo.systemUptime, dt=1/Double(hz)
    stage.move(CGPoint(x:130,y:160),t)
    stage.appear(true)
    for _ in 1...hz {stage.frame(dt)}
    let puff=stage.root.sublayers!.filter{$0.zPosition==4}
    let body=stage.root.sublayers!.first{$0.zPosition==2}!
    precondition(puff.count==6 && stage.there==1)
    stage.appear(false)
    for i in 1...hz/2 {
        stage.frame(dt)
        if i==hz/10 {
            precondition(stage.there>0.49 && stage.there<0.51)
            precondition(puff.allSatisfy{!$0.isHidden && $0.opacity>0 && ($0 as? CAShapeLayer)?.path != nil})
        }
        if i==hz/5+1 {precondition(body.isHidden)}
    }
    precondition(stage.gone && stage.wait == .infinity && puff.allSatisfy{$0.isHidden})
    let pt=CGPoint(x:810,y:500)
    stage.move(pt,t+1.2)
    stage.appear(true)
    var bounce=false
    for i in 1...hz/2 {
        stage.frame(dt)
        if body.transform.m22>1 {bounce=true}
        if i==1 {precondition(stage.last!.away<1)}
        if i==hz*3/10+1 {precondition(stage.there==1 && !body.isHidden)}
    }
    precondition(bounce)
    stage.reduce(true)
    stage.appear(false)
    stage.frame(dt)
    precondition(puff.allSatisfy{$0.isHidden} && CATransform3DIsIdentity(body.transform))
    print("PASS",hz,"Hz, six puffs, 200 ms exit, 300 ms return, bounce, new anchor, reduced motion")
}

do {
    let stage=Stage()
    stage.layout(1280,800,1)
    stage.config(.init(size:1,coat:"black",smooth:true,spot:false))
    let p=CGPoint(x:300,y:340)
    stage.move(p,ProcessInfo.processInfo.systemUptime)
    stage.appear(true)
    let body=stage.root.sublayers!.first{$0.zPosition==2}!
    for _ in 1...60 {stage.frame(1/120)}
    stage.appear(false)
    for _ in 1...12 {stage.frame(1/120)}
    let low=body.transform.m22
    stage.appear(true)
    stage.frame(1/120)
    precondition(abs(body.transform.m22-low)<0.055)
    for i in 0..<15 {
        for _ in 1...7 {stage.frame(1/120)}
        let last=body.transform.m22
        stage.appear(i%2==1)
        stage.frame(1/120)
        precondition(abs(body.transform.m22-last)<0.085)
    }
    for _ in 1...52 {stage.frame(1/120)}
    precondition(stage.gone)
    print("PASS interrupted shrink and spring, 15 rapid reversals, no scale jump at handoff")
}

// Drive the shared stage without allocating IOSurfaces for the long timeline.
// The packaged tests exercise painting, input routing and real display ticks.
func quietStage(_ seed: Int, _ toy: Int, _ size: Double, _ preview: Bool) -> Stage {
    let v = Stage()
    let (w,h) = preview ? (525.0,466.0) : (2560.0,1352.0)
    v.layout(w,h,0.0001)
    v.config(.init(size:size,coat:"black:"+String(max(0,toy)),yarn:toy >= 0,spot:false))
    var r = UInt64(seed)
    v.idlePlay.sample = {
        r = r &* 6364136223846793005 &+ 1442695040888963407
        return Double(r >> 11) / 9007199254740992
    }
    let p = CGPoint(x:w*(preview ? 0.385 : 0.105),y:h*(preview ? 0.60 : 0.20))
    v.resetTarget(p)
    return v
}
func checkOutings() {
    setbuf(stdout, nil)
    var paths = Set<String>()
    var seated = [Double](), asleep = [Double]()
    for index in 0..<16 {
        let preview = index % 2 == 0
        let hz = index%4 < 2 ? 60 : 120
        let toy = (index/2) % 4
        let size = preview ? [0.75,1.5,2.4][(index/2)%3] : [0.5,1,1.6][(index/2)%3]
        let s = quietStage(index+1,toy,size,preview), home = s.pointer, ball = s.ballCenter
        var phases = [String](), sleeps = 0, changed = false, woke = false
        var travel = 0.0, roll = 0.0, largest = 0.0
        var sitStart = -1, sleepStart = -1
        for frame in 0..<(hz*410) {
            let old = s.state
            let prev = s.last
            autoreleasepool { s.frame(1.0/Double(hz)) }
            let c = s.last!, phase = s.idlePlay.phase
            if phases.last != phase.rawValue { phases.append(phase.rawValue) }
            precondition(s.pointer == home && !s.hasPress && !s.carriesBall)
            precondition(c.x.isFinite && c.y.isFinite && c.pose.root.yaw.isFinite)
            if let p = prev { largest = max(largest, hypot(p.x-c.x,p.y-c.y)) }
            travel = max(travel,hypot(c.x-home.x,c.y-home.y))
            roll = max(roll,hypot(s.ballCenter.x-ball.x,s.ballCenter.y-ball.y))
            if s.state != old {
                if s.state == .sit { sitStart = frame }
                if s.state == .lieDown {
                    let seconds = Double(frame - sitStart) / Double(hz)
                    precondition(old == .sit && sitStart >= 0 && seconds >= 8 && seconds <= 16 + 1.0/Double(hz))
                    seated.append(seconds)
                }
                if s.state == .sleep { sleepStart = frame }
                if phase == .wake && old == .sleep {
                    let seconds = Double(frame - sleepStart) / Double(hz)
                    precondition(sleepStart >= 0 && seconds >= 90 && seconds <= 240 + 1.0/Double(hz))
                    asleep.append(seconds)
                }
            }
            if s.state == .sleep {
                if !changed { sleeps += 1 }
                changed = true
                if sleeps == 2 { break }
            } else { changed = false }
            if phase == .wake {
                precondition(frame >= hz*110)
                woke = true
            }
        }
        let path = phases.joined(separator:"-")
        print("cycle",index,"Hz",hz,"preview",preview,"size",size,"toy",toy,path,"roll",Int(roll),"travel",Int(travel),"max step",largest,"naps",sleeps)
        paths.insert(path)
        precondition(woke && sleeps == 2 && phases.contains("home") && s.last!.away < 3)
        precondition(phases.contains("push") && roll > 12 && largest < 42)
    }
    precondition(paths.count >= 4)
    precondition(seated.count == 32 && Set(seated).count > 1)
    precondition(asleep.count == 16 && Set(asleep).count > 1)
    print("PASS seated twice per cycle (s)",seated.map{String(format:"%.2f",$0)}.joined(separator:", "))
    print("PASS asleep before play (s)",asleep.map{String(format:"%.2f",$0)}.joined(separator:", "))
    print("PASS 16 completed outings,",paths.count,"different paths, all 4 toys and 2 display rates")
}
checkOutings()
do {
    let v = quietStage(61,-1,1,false)
    var seen = Set<String>()
    let b = v.ballCenter
    for _ in 0..<(60*340) {
        autoreleasepool { v.frame(1/60) }
        seen.insert(v.idlePlay.phase.rawValue)
    }
    precondition(seen.contains("wander") && seen.contains("home") && !seen.contains("seek") && v.ballCenter == b)
    v.reduce(true)
    for _ in 0..<(60*340) {
        autoreleasepool { v.frame(1/60) }
        precondition(!v.idlePlay.active)
    }
    precondition(v.state == .sleep)
    print("PASS toy off, solo walks and reduced motion")
}
for action in ["move","button","wheel","volume","drag","hide","pause","demo","calm","reconfigure"] {
    let v = quietStage(7,0,1.5,true)
    for _ in 0..<(60*330) {
        autoreleasepool { v.frame(1/60) }
        if v.idlePlay.pushing && v.idlePlay.elapsed > 0.35 { break }
    }
    precondition(v.idlePlay.pushing && (v.last?.grip?.g ?? 0) > 0.9)
    let t = ProcessInfo.processInfo.systemUptime
    let p = CGPoint(x:97,y:289)
    let at = v.last!
    switch action {
    case "move": v.move(p,t)
    case "button": v.down(p,.right,t)
    case "wheel": v.scroll(0,80,t)
    case "volume": v.volume(true)
    case "drag": v.down(v.ballCenter,.left,t); v.move(p,t+0.012)
    case "hide": v.appear(false)
    case "pause": v.suspend()
    case "demo": v.perform("left")
    case "calm": v.reduce(true)
    default: v.config(.init(size:1.5,coat:"orange",yarn:false))
    }
    precondition(!v.idlePlay.active)
    v.frame(1/60)
    if action != "drag" { precondition(!v.hasPress && (!v.here || v.last!.grip == nil)) }
    let step = hypot(v.last!.x-at.x, v.last!.y-at.y)
    print("handoff",action,v.state,"first step",step)
    precondition(step < 35)
    if action == "wheel" { precondition(v.state == .roll) }
    if action == "volume" { precondition(v.state == .meow) }
    if action == "drag" { precondition(v.carriesBall && v.pushing) }
    if action == "demo" { precondition(v.state == .pawLeft) }
    var paw = false
    for _ in 0..<60 {
        v.frame(1/60)
        if v.state == .pawRight { paw = true }
    }
    if action == "button" { precondition(paw) }
    if action == "move" { precondition(v.last!.away < 2 && v.pointer == p) }
    if action == "hide" || action == "pause" {
        precondition(v.gone && !v.idlePlay.active)
        v.root.isHidden = false
        v.appear(true); v.frame(1/60)
        precondition(v.last!.grip == nil && v.last!.away < 1)
    }
}
print("PASS all 10 ways to interrupt autonomous push")
do {
    let v = quietStage(29,1,1.5,true)
    var outings = 0, sleepFrames = 0, wakes = [Int]()
    var phase = v.idlePlay.phase
    for _ in 0..<(60*1400) {
        autoreleasepool { v.frame(1/60) }
        if v.state == .sleep { sleepFrames += 1 }
        let next = v.idlePlay.phase
        if next != phase && next == .wake { wakes.append(sleepFrames); sleepFrames = 0 }
        if next != phase && next == .nap { outings += 1; if outings == 4 { break } }
        phase = next
    }
    print("PASS long idle, outings",outings,"nap lengths in frames",wakes)
    precondition(outings >= 4 && Set(wakes).count >= 3)
    precondition(wakes.allSatisfy { $0 >= 90*60 && $0 <= 240*60+1 })
}

// Check both endpoints, repeated reports of a stationary pointer, and input
// near each deadline. A fresh stop must get a full dwell of its own.
for hz in [60,120] {
    let dt = 1.0/Double(hz)
    let v = quietStage(12,0,1,true)
    let p = v.pointer
    let t = ProcessInfo.processInfo.systemUptime
    for _ in 0..<(7*hz) { v.frame(dt) }
    precondition(v.state == .sit)
    v.move(CGPoint(x:p.x+85,y:p.y+25),t)
    v.frame(dt)
    precondition(v.state != .sit)
    for _ in 0..<(7*hz) { v.frame(dt) }
    precondition(v.state == .sit)
    v.perform("rest")
    for _ in 0..<(4*hz) where v.state != .sleep { v.frame(dt) }
    precondition(v.state == .sleep)
    var draws = 0
    v.idlePlay.sample = { draws += 1; return 0 }
    for i in 1..<(90*hz) {
        if i % hz == 0 { v.move(v.pointer,t) }
        v.frame(dt)
        precondition(v.state == .sleep && draws == 1)
    }
    v.move(p,t+1)
    v.frame(dt)
    precondition(v.state == .wake && !v.idlePlay.active)
    for _ in 0..<(22*hz) where v.state != .sleep { v.frame(dt) }
    precondition(v.state == .sleep)
    v.idlePlay.sample = { draws += 1; return 1 }
    for _ in 1..<(240*hz) {
        v.frame(dt)
        precondition(v.state == .sleep && draws == 2)
    }
    v.frame(dt)
    v.frame(dt)
    precondition(v.idlePlay.phase == .wake)
    print("PASS",hz,"Hz fresh sit after movement, immediate Rest, stationary reports, single draw per nap, 90s interruption and 240s wake")
}

// Check actual limb positions across the lie-down / breathing / wake seams.
// In a side nap both floor-side paws used to jump at the first breathing frame.
func checkSideNap() {
    let rig = Rig()
    for hz in [60, 120] {
        let dt = 1.0 / Double(hz)
        var peak = 0.0
        for direction in -4..<4 {
            let yaw = Double(direction) * Double.pi / 4
            for seam in [2.1, 5.7] {
                func joints(_ time: Double) -> [V] {
                    let k = rig.solve(Study.sample(2, time, yaw, false).pose)
                    return k.legs.flatMap { [$0.knee, $0.paw, $0.foot] }
                }
                let atSeam = joints(seam)
                for offset in [-dt, dt] {
                    let step = zip(atSeam, joints(seam + offset)).map { len($0 - $1) }.max()!
                    peak = max(peak, step)
                    precondition(step < 0.1, "Discontinuous side nap at \(seam)s, yaw \(yaw)")
                }
            }
        }
        for frame in 0...Int(8.5 * Double(hz)) {
            let legs = rig.solve(Study.rest(2, Double(frame) * dt)).legs
            precondition(legs.allSatisfy { $0.foot.y > 0 })
        }
        print("PASS side nap, eight directions", hz, "Hz, max joint step across seams", peak)
    }
}
checkSideNap()

// Exercise the live grid and contrast edges at workbench zoom, including
// fractional pixel scales. Hold the eyes open so a blink is not a coat change.
func checkCoatStability() {
    let sesame="v10100829293015151DF0C44F15141A2929307E747EFFF9F149404AF8F5EF"
    let siamese="v100009F1DCC0C096787BCDF4271B28533A38B17D79FFEFDF39262A654543"
    let rig=Rig()
    rig.transparentSurface=true
    for (token,scale,angle) in [(sesame,4.1412,-1.12),(sesame,2.32,-0.785),(siamese,4.1412,-1.12)] {
        rig.coat = .from(token)
        let w=Int(136*scale),h=Int(122*scale),x=Double(w)*0.44,y=102*scale
        let ctx=SkinProof.canvas(w,h)
        let span=Int(x-37*scale)..<Int(x+21*scale)
        let rows=Int(y-44*scale)..<Int(y+10*scale)
        var prev=[Int](repeating:0,count:w*h),total=0,peak=0,detail=0
        for frame in 0..<240 {
            autoreleasepool {
                var pose=Clip.sit.pose(Double(frame)/240,angle)
                pose.root.yaw += angle
                pose.eyes=Eyes()
                ctx.clear(CGRect(x:0,y:0,width:w,height:h))
                rig.draw(ctx,pose,x:x,y:y,scale:scale,density:1)
                let pixels=ctx.data!.assumingMemoryBound(to:UInt8.self)
                var jumps=0
                for row in rows {
                    for col in span {
                        let i=row*w+col
                        let red=Int(pixels[4*i])+255-Int(pixels[4*i+3])
                        if frame>0 && abs(red-prev[i])>=100 {jumps+=1}
                        if frame==0 && pixels[4*i+3]==255 && (token==sesame ? red>235 : red<140) {detail+=1}
                        prev[i]=red
                    }
                }
                peak=max(peak,jumps);total+=jumps
            }
        }
        print("coat",rig.coat.pattern,scale,"accent pixels",detail,"large steps",total,"peak",peak)
        precondition(Double(detail)>100*scale*scale && total<120 && peak<16)
    }
    print("PASS tuxedo chin, bib and socks and Siamese points over four seconds at 60 Hz")
}
checkCoatStability()

// A projected overlap is expected in a front view. Check both the physical
// footprint and the composited pixels so a standing paw cannot cover the food.
func checkBowlContact() {
    let rig = Rig()
    let scale = 2.0, cx = 196.0, cy = 211.0
    let golden = "v166110EFB460CA823CFFF5DF39221ACE7D32F8B777FFE5B2392825FFE1A3"
    for dog in [false,true] {
        rig.coat = dog ? .from(golden) : .orange
        for action in 4...7 {
            let water = action == 4
            for direction in -4...3 {
                let yaw = Double(direction) * .pi / 4
                let z = Study.reach * cos(yaw), x = Study.reach * sin(yaw)
                let dish = Dish(x:cx+x*scale, y:cy+z*SE*scale, level:action == 7 ? 0:0.9)
                for frame in 0...Int(Study.durations[action]*60) {
                    let study = Study.sample(action, Double(frame)/60, yaw, dog)
                    for leg in rig.solve(study.pose).legs where leg.foot.y < 16 {
                        // 21 units for the rim, 7 for the longest toe radius.
                        precondition(hypot(leg.foot.x-x, leg.foot.z-z) > 28)
                    }
                }
                guard abs(direction) <= 1 else { continue }
                let alone = SkinProof.canvas(392,300)
                dish.paint(alone,scale,water,-1,dog)
                dish.paint(alone,scale,water,-1,dog,true)
                let source = alone.data!.assumingMemoryBound(to: UInt8.self)
                for time in [0.10, Study.durations[action]-0.10] {
                    let pose = Study.sample(action,time,yaw,dog).pose
                    let frame = SkinProof.canvas(392,300)
                    dish.paint(frame,scale,water,-1,dog)
                    dish.paint(frame,scale,water,-1,dog,true)
                    rig.draw(frame,pose,x:cx,y:cy,scale:scale,density:1)
                    dish.overlap(frame,rig,pose,cx,cy,scale,scale,water:water,wave:-1,dog:dog,tongue:0)
                    let pixels = frame.data!.assumingMemoryBound(to: UInt8.self)
                    for row in -9...9 {
                        for col in -32...32 where hypot(Double(row)/10, Double(col)/33) < 1 {
                            let offset = 4*((Int(dish.y-11*scale)+row)*392 + Int(dish.x)+col)
                            for channel in 0..<3 {
                                let k = offset+channel
                                precondition(abs(Int(pixels[k])-Int(source[k])) < 3)
                            }
                        }
                    }
                }
            }
        }
    }
    print("PASS bowl clearance in eight directions and unobstructed surfaces on approach and exit")
}
checkBowlContact()

// Run against the real stage on simulated frame times, without a physical cursor.
func checkMeals() {
    for (water,food,draw,expected) in [(2,0,0.0,4),(0,2,0.0,5),(1,0,0.0,7),(0,1,0.99,6),(0,2,0.99,6)] {
        for (w,h,scale) in [(520.0,415.0,1.5),(2560.0,1352.0,0.5)] {
            let v = Stage()
            v.layout(w,h,0.0001)
            v.config(.init(size:scale,spot:false))
            v.resetTarget(CGPoint(x:w*0.38,y:h*0.57))
            let trip = v.idlePlay
            trip.sample = { draw }
            trip.meals.configure(water,food)
            var visited = false
            for f in 0..<(60*42) {
                v.frame(1/60)
                guard let out = v.last else {continue}
                precondition(out.x.isFinite && out.y.isFinite)
                if trip.phase == .meal {
                    precondition(f > 60*5 && trip.meals.action == expected)
                    visited = true
                    if expected == 7 && trip.elapsed > 2 {
                        v.move(CGPoint(x:200,y:200),ProcessInfo.processInfo.systemUptime)
                        precondition(!trip.active)
                    }
                    if expected == 5 && trip.elapsed > 2 {
                        trip.meals.configure(0,0)
                        v.frame(1/60)
                        precondition(trip.phase != .meal)
                    }
                }
                if visited && !trip.active {break}
            }
            print("meal",expected,w,visited,trip.phase,v.info)
            precondition(visited && !trip.active)
        }
    }
    let empty = Meals()
    precondition(!empty.choose({ 0.0 }))
    print("PASS meals: water, food, sniff, empty bowl, interruption, removal")
}
checkMeals()

func checkPreviewActions() {
    let actions: [(String,Clip)] = [
        ("move",.walk),("left",.pawLeft),("right",.pawRight),("both",.pawBoth),
        ("drag",.stretch),("load",.loading),("scroll",.roll),("meow",.meow),
        ("gentle",.purr360),("hard",.spinFall),("rest",.lieDown)]
    for hz in [60,120] {
        let dt = 1.0 / Double(hz)
        let stage = Stage()
        stage.layout(520,415,0.0001)
        stage.config(.init(size:1.45,yarn:true,spot:false))
        stage.resetTarget(CGPoint(x:196,y:248))
        for _ in 0..<hz { stage.previewFrame(dt) }
        for (name,clip) in actions {
            stage.previewAction(name)
            var seen = false
            for _ in 0..<(hz*2) {
                stage.previewFrame(dt)
                if stage.state == clip { seen = true }
            }
            precondition(seen,"Missed preview action: "+name)
        }
        print("PASS",hz,"Hz all eleven preview actions, simulated time")
    }
}
checkPreviewActions()

func checkStudioLife() {
    for hz in [60,120] {
        let dt = 1.0 / Double(hz)
        let v = Stage()
        v.layout(520,415,0.0001)
        v.config(.init(size:1.45,yarn:true,spot:false))
        v.setUpPreview()
        func advance(_ seconds: Double) {
            for _ in 0..<Int(seconds * Double(hz)) { v.previewFrame(dt) }
        }
        advance(1)
        for (i,name) in Study.names.enumerated() {
            v.previewAction(name)
            if i<4 {
                advance(5.2)
                precondition(abs(v.last!.x-260)<70 && v.last!.y<280, "Nap must clear both bowls")
                precondition(v.state == .sleep && v.info.contains("rest=\(i) "), name + " " + v.info)
            } else {
                for _ in 0..<(6*hz) where v.idlePlay.phase != .meal {v.previewFrame(dt)}
                precondition(v.idlePlay.phase == .meal && v.idlePlay.meals.action == i, name + " " + v.info)
                advance(Study.highlights[i])
                let pose = v.last!
                precondition((i == 7 || cos(pose.pose.root.yaw)>0.58) && v.idlePlay.phase == .meal, name + " " + v.info)
                advance(Study.durations[i] - Study.highlights[i] + 3.5)
                precondition(!v.idlePlay.active, name + " " + v.info)
            }
        }
        v.idlePlay.sample = {0.1}
        v.leavePreview()
        advance(0.45)
        precondition(v.idlePlay.active)
        v.previewMove(CGPoint(x:120,y:240),ProcessInfo.processInfo.systemUptime)
        advance(0.3)
        precondition(!v.idlePlay.active)
        v.leavePreview()
        advance(42)
        precondition(v.state == .sleep, v.info)
        print("PASS", hz, "Hz individual naps, bowl contact, pointer return, unattended play and sleep")
    }
}
checkStudioLife()

func checkRefills() {
    for (width, height, scale) in [(305.0,290.0,0.6),(520,415,1.45),(620,465,2.2)] {
        let bounds = CGRect(x:0,y:0,width:width,height:height)
        let meals = Meals()
        func step(_ dt: Double) { meals.step(dt,bounds,scale,playing:false) }
        func tap(_ p:CGPoint) -> Bool {
            guard meals.beginPress(p,at:1) else { return false }
            meals.release(1.12)
            return true
        }
        step(1)
        precondition(!tap(meals.target), "Hidden bowls have no hit region")
        meals.preparePreview()
        step(1)
        let water = meals.target
        precondition(tap(water))
        meals.preview(7)
        let food = meals.target
        precondition(meals.levels == [1,0] && tap(water))
        precondition(!tap(CGPoint(x:food.x-34*scale,y:food.y)))
        precondition(tap(CGPoint(x:food.x,y:food.y-11*scale)))
        step(0.45)
        precondition(meals.levels[1]>0 && meals.levels[1]<1)
        precondition(tap(food))
        step(0.42)
        precondition(meals.levels == [1,1], "Double click must not restart pouring")
        meals.preview(7)
        precondition(tap(food))
        step(0.22)
        meals.preview(7)
        step(1)
        precondition(meals.levels == [1,0], "Empty demo cancels a previous pour")
        let brain = Brain(x:0,y:0,scale:scale,calm:false)
        var out = brain.update(0.016, 1000)
        meals.preview(4)
        meals.animate(&out,0.016,4.44,false)
        precondition(meals.levels[0] > 0.50 && meals.levels[0] < 0.51)
        meals.stop()
        meals.preview(4)
        meals.animate(&out,0.016,4.9,false)
        precondition(meals.levels == [0,0], "A partial last sip should still empty the bowl")
        precondition(tap(water))
        step(1)
        precondition(meals.levels == [1,0])
    }
    print("PASS empty bowl hit regions, separate supplies, refill timing and hidden bowls")
}
checkRefills()

func checkBowlGestures() {
    for preview in [true,false] {
        let m = Meals()
        if preview { m.preparePreview(); m.preview(7) } else { m.configure(2,1) }
        let floor = CGRect(x:0,y:0,width:520,height:416)
        m.step(1,floor,1,playing:false)
        let p = m.point(1), q = CGPoint(x:300,y:224)
        precondition(m.beginPress(p,at:1))
        m.drag(q,at:1.1)
        m.release(1.6)
        precondition(!m.hasPress && p == m.point(1))
        precondition(m.beginPress(p,at:2))
        m.cancelPress()
        m.release(2.1)
        m.step(1,floor,1,playing:false)
        precondition(m.levels == [1,0])
        precondition(m.beginPress(p,at:3))
        m.advancePress(3.32)
        precondition(!m.dragging)
        m.drag(q,at:3.4)
        precondition(m.dragging)
        m.release(3.6)
        m.step(1,floor,1,playing:false)
        precondition(m.point(1)==q && m.levels == [1,0])
        m.step(0.1,CGRect(x:0,y:0,width:780,height:416),1,playing:false)
        precondition(abs(m.point(1).x-450)<0.01 && m.point(1).y==224)
        precondition(m.beginPress(m.point(1),at:4))
        m.release(4.08)
        m.step(1,floor,1,playing:false)
        precondition(m.levels == [1,1])
        precondition(m.beginPress(m.point(0),at:5))
        m.drag(q,at:5.5)
        m.release(5.55)
        precondition(abs(m.point(0).x-q.x)>=47 || abs(m.point(0).y-q.y)>=31)
        precondition(m.point(1)==q)
    }
    var d = Dish(x:0,y:0,level:1)
    for _ in 0..<50 {
        d.fillMix()
        let k = d.kibble!
        precondition(k.count==20 && (4...10).contains(k.filter{$0==3}.count) && k.allSatisfy{ (0...3).contains($0) })
    }
    let v = Stage()
    v.layout(520,415,0.0001)
    v.config(.init(size:1.2,yarn:false,spot:false))
    v.setUpPreview()
    for _ in 0..<80 {v.previewFrame(1/60)}
    v.previewAction(Study.names[2])
    for _ in 0..<330 {v.previewFrame(1/60)}
    for i in 1...16 {
        v.layout(520+Double(i)*24,415,0.0001)
        v.previewFrame(1/60)
        precondition(v.state == .sleep && v.info.contains("rest=2 ") && v.info.contains("there=1.0"),v.info)
    }
    print("PASS holds, tap vs slip, cancellation, resize, separation, dark kibble and uninterrupted side sleep")
}
checkBowlGestures()
