import Foundation

// All distances are PawShift rig units. Durations in seconds, rotations in radians.
struct Study {
    var pose: Pose
    var tongue = 0.0, ripple = -1.0
    // Stable names shared by the workbench controls and the icon renderer.
    static let names = ["curl","loaf","side","belly","drink","eat","sniff","beg"]
    static let durations = [8.5,8.5,8.5,8.5,6.0,6.4,4.2,6.1]
    static let highlights = [3.5,3.6,3.3,3.8,1.625,1.7,2.65,5.04]
    // Ground distance to the bowl centre. Leave space for its outer radius
    // (21), the toes and the final stride. Lean from the shoulders to reach it.
    static let reach = 54.0
    static let base = Clips.idle0
    static let sideRoll = 77 * DEG
    static func nap(_ style:Int, _ u:Double) -> Pose {
        if style == 0 { return Clips.sleep(u) }
        let br = 0.5 - 0.5*cos(TAU*u)
        let lag = 0.5 - 0.5*cos(TAU*(u-0.08))
        let twitch = Clips.bump(u,0.72,0.036) + 0.45*Clips.bump(u,0.80,0.026)
        var p = Clips.SLEEP
        p.eyes.open = 0
        p.fx.zzz = 1; p.fx.phase = u
        p.pelvis = Torso(y:12.3+0.8*br,z:-13)
        p.chest = Torso(y:13+1.55*br,z:10)
        p.head = Head(y:28+1.25*lag,z:24,yaw:0.09,pitch:0.22+0.04*lag,roll:0.06)
        p.earL.splay = 0.19 + 0.19*twitch; p.earR.splay = 0.16
        p.legFR = Leg(x:-6.5,y:0,z:12,curl:0.95)
        p.legFL = Leg(x:6.5,y:0,z:14,curl:0.95)
        p.legBL = Leg(x:10,z:-8,curl:0.82); p.legBR = Leg(x:-10,z:-8,curl:0.82)
        p.tail = Tail(lift:-0.5,side:1.05,curlUp:-0.2,curlSide:1.86+0.12*lag)
        if style >= 2 {
            let belly = style==3
            p.root.pivotY = 15
            p.root.roll = (belly ? 152 * DEG : sideRoll) + 0.02*lag
            p.chest = Torso(x:0.5*br,y:15-0.95*br,z:12)
            p.pelvis = Torso(y:15-0.55*br,z:-15)
            p.head = Head(x:1,y:18,z:33,yaw:belly ? -0.32 : -0.08,
                          pitch:belly ? 0.77 : 0.29,roll:belly ? -1.18 : -0.22)
            p.head.roll += lag*0.04
            p.earL.splay += 0.18; p.earR.splay += 0.21
            p.legFL = Leg(x:belly ? 13:11, y:belly ? -7+lag : -10, z:belly ? 16:24, curl:0.58)
            p.legFR = Leg(x:-9,y:belly ? -4 : -9,z:belly ? 9:22,curl:0.56)
            p.legBL = Leg(x:14,y:belly ? -6 : -8,z:-22,curl:0.25)
            p.legBR = Leg(x:-9,y:belly ? -9 : -7,z:-14,curl:0.45)
            p.tail = Tail(lift:0.36,side:belly ? -0.22 : -0.38,curlUp:0.15,curlSide:0.9+0.1*lag)
        }
        return p
    }
    static func tuckLowerPaws(_ p:inout Pose, style: Int) {
        // Fold the floor-side limbs before the shoulder takes the body weight.
        let r=p.root.roll
        // Release the tuck at the resting angle in both directions. The side
        // pose stops short of the belly roll and must already match nap() there.
        let release = ss(0.93, style == 2 ? sideRoll : 1.67, r)
        let amount = ss(0, 0.22, r) * (1 - release)
        for i in [1,3] {
            p[leg:i].x=mix(p[leg:i].x,-6.7,amount)
            p[leg:i].y=mix(p[leg:i].y,4.5,amount)
        }
    }
    static func rest(_ i:Int,_ t:Double) -> Pose {
        if t<2.1 {
            let u = t/2.1
            let a = Clips.lieDown(u)
            if i==0 {return a}
            var b = nap(i,0)
            b.fx.zzz = a.fx.zzz
            b.eyes.open = a.eyes.open
            var p = blend(a,b,ss(0.46,0.95,u))
            if i>=2 {
                // Roll about the floor-supported shoulders only after the elbows are down.
                p.root.roll = b.root.roll*ss(0.60,0.97,u)
                p.root.pivotY = 15
                p.head.roll -= 0.12*Clips.bump(u,0.78,0.18)
                tuckLowerPaws(&p, style: i)
                let fold = 2.5*Clips.win(u,0.51,0.795,0.092)
                p.legBR.y += fold; p.legFR.y += fold
            }
            return p
        }
        if t<5.7 {return nap(i,(t-2.1)/3.6)}
        let u = clamp((t-5.7)/2.8)
        let up = Clips.wake(u)
        if i==0 {return up}
        var p = blend(nap(i,0),up,ss(0,0.32,u))
        p.fx.zzz = up.fx.zzz
        if i>=2 {
            p.root.pivotY = 15*(1-ss(0.3,0.34,u))
            p.root.roll = nap(i,0).root.roll*(1-ss(0.025,0.275,u))
            p.eyes.open = up.eyes.open*ss(0.065,0.22,u)
            tuckLowerPaws(&p, style: i)
        }
        return p
    }
    static func lower(_ dog:Bool) -> Pose {
        base.with {
            $0.chest = Torso(y:20,z:17)
            $0.pelvis.y = 25
            $0.head = Head(y:dog ? 36:33,z:reach - (dog ? 11 : 7),pitch:0.58)
            $0.earR.splay = 0.21; $0.earL.splay = 0.17
            $0.tail = Tail(lift:0.19,side:0.47,curlUp:0.18,curlSide:0.85)
            $0.eyes.open = 0.6; $0.eyes.lookY = -0.6
        }
    }
    static func visit(_ i:Int,_ t:Double,_ dog:Bool) -> Study {
        let end = durations[i]
        let sniff = Clips.bump(t,0.86,0.19)+0.77*Clips.bump(t,1.23,0.18)
        let strength = ss(0,1.1,t)*(1-ss(end-1.5,end,t))
        var p = blend(base,lower(dog),strength)
        p.head.y += (i==6 ? 4.2:0)*strength + 3*sniff; p.head.x += 1.6*sniff
        p.tail.phase = t*3; p.tail.wave = (dog ? 0.32:0.12)*strength
        p.earR.pitch += 0.17*sniff
        var tongue = 0.0, ripple = -1.0
        switch i {
        case 4:
            p.head.pitch -= (dog ? 0.025:0.115)*strength
            p.head.y += (dog ? 0.5:1.5)*strength
            let pause = Clips.bump(t,3.0,0.37)
            p.head.y += 6*pause; p.head.pitch -= 0.13*pause
            let freq = dog ? 3.2:4.0
            for (start,n) in [(1.5,dog ? 4:5),(3.32,dog ? 4:5)] {
                let q = (t-start)*freq
                if q>=0 && q<Double(n) {
                    let f = frac(q)
                    tongue = Clips.bump(f,0.5,0.47)
                    p.head.y -= (dog ? 2.2:1.2)*tongue
                    p.head.pitch += 0.045*tongue
                    p.mouth.open = 0.22*tongue
                    p.eyes.open -= 0.58*Clips.win(q,0,Double(n),0.45)
                }
                if q>=0.5 && q<Double(n)+0.5 {ripple = frac(q-0.5)}
            }
            p.head.pitch -= 0.16*Clips.bump(t,5.23,0.42)
        case 5:
            for a in [1.7,2.98,4.33] {
                let b = Clips.bump(t,a,0.28)
                let chew = Clips.win(t,a+0.08,a+1.06,0.27)
                let jaw = (1-cos((t-a)*TAU*3))*0.5
                p.head.y += -3.5*b+(8.8-1.8*jaw)*chew
                p.head.pitch += 0.07*b - 0.2*chew
                p.head.roll += 0.11*chew
                p.chest.y += 1.4*chew
                p.mouth.open += 0.46*b + 0.44*jaw*chew
                p.eyes.open *= 1-0.92*chew
            }
            p.mouth.open += 0.64*Clips.bump(t,5.87,0.2)
        default:
            p = blend(p,base,ss(1.46,2.53,t))
            let recoil = Clips.win(t,1.37,3.94,0.89)
            p.head.yaw += 0.99*recoil
            p.head.roll += 0.29*recoil; p.head.pitch -= 0.14*recoil
            p.head.z -= 5*recoil; p.earR.splay += 0.3*recoil
            p.eyes.open *= 1-Clips.bump(t,2.04,0.145)
            p.legFR.y += 5*Clips.bump(t,1.94,0.37)
        }
        let swallow = Clips.bump(t,end-0.59,0.34)
        if i != 6 {p.head.y += 2.5*swallow; p.eyes.open *= 1-0.94*swallow}
        return Study(pose:p,tongue:tongue,ripple:ripple)
    }
    static func ask(_ t:Double,_ dog:Bool) -> Pose {
        if t<1.7 {return blend(visit(6,min(t,1.1),dog).pose,base,ss(1.02,1.7,t))}
        if t<4.3 {return Clips.purr360((t-1.7)/2.6)}
        let t=t-0.3
        let a = Clips.win(t,4,5.8,0.37)
        var p = blend(base,Clips.SIT,a)
        p.head.yaw += 0.24*a
        p.head.pitch -= 0.16*a
        p.head.roll += 0.2*sin(6*(t-4))*a
        let paw = Clips.win(t,4.12,5.39,0.38)
        p.legFL.x += 9*paw; p.legFL.y += (21+sin(10*t)*2)*paw
        p.legFL.z += 13*paw; p.legFL.curl += 0.78*paw
        let call = max(0,Clips.meowAt(clamp((t-4.42)/1.1)))
        Clips.scream(&p,call,a,t-4.42)
        p.fx.hearts = 0.72*paw
        return p
    }
    static func sample(_ i:Int, _ t:Double, _ yaw:Double, _ dog:Bool) -> Study {
        var s:Study
        switch i {
        case 0...3: s = Study(pose:rest(i,t))
        case 4...6: s = visit(i,t,dog)
        case 7:
            s = Study(pose:ask(t,dog))
            // Look back towards the viewer when begging at the right bowl.
            if yaw>0 { s.pose.head.yaw -= 0.53 * Clips.win(t,4.3,6.1,0.37) }
        case 8: s = Study(pose:Clips.walk(frac(t/0.72)))
        case 9: s = Study(pose:Clips.sit(frac(t/4)))
        case 10: s = Study(pose:Clip.stretch.pose(frac(t/2.8)))
        case 11: s = Study(pose:Clip.pawLeft.pose(clamp(t/0.42),yaw))
        default: s = Study(pose:Clips.idle(frac(t/4)))
        }
        let x = s.pose.root.x, z = s.pose.root.z
        s.pose.root.x = x*cos(yaw)+z*sin(yaw); s.pose.root.z = z*cos(yaw)-x*sin(yaw)
        s.pose.root.yaw += yaw
        return s
    }
}
