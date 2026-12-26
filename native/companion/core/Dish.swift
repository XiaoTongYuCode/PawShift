import Foundation
import CoreGraphics

struct Dish:Decodable {
    var x:Double,y:Double,level:Double
    var pouring:Double?
    // A serving keeps one mix throughout pouring, occlusion redraws and eating.
    // The deterministic fallback is also used for old motion-study documents.
    private static let colors:[UInt32] = [0xBD5E32,0xE99B50,0xD37637,0x332B2B]
    var kibble:[Int]?
    mutating func fillMix() {
        let dark = Int.random(in: 4...10)
        var pieces = Array(repeating:3,count:dark) + (dark..<20).map { _ in Int.random(in:0...2) }
        pieces.shuffle()
        kibble = pieces
    }
    private func flavor(_ i: Int) -> Int {
        if let kibble, kibble.indices.contains(i), Self.colors.indices.contains(kibble[i]) { return kibble[i] }
        return i % 3
    }
    // Rim and tapered base in the same coordinates as paint, with tap slop.
    func contains(_ p: CGPoint, scale: Double) -> Bool {
        guard scale > 0 else { return false }
        let dx = abs(p.x-x)/scale, dy = (p.y-y)/scale
        let pad = max(2, 4/scale)
        let u = dx/(21+pad), v = (dy+11)/(9+pad)
        return u*u+v*v <= 1 || (dy >= -11 && dy <= 5+pad && dx <= 19+pad-(dy+11)*0.18)
    }
    func paint(_ c:CGContext,_ scale:Double,_ water:Bool,_ wave:Double,_ dog:Bool,_ lip:Bool=false, shadow:Bool=true) {
        c.saveGState();defer {c.restoreGState()}
        c.translateBy(x:x,y:y);c.scaleBy(x:scale,y:scale)
        let glaze = rgb(water ? 0x599CCF:0xE57950)
        let inside = rgb(water ? 0x336FA4:0xAB5031)
        let rim = rgb(0xFFF9EF)
        func oval(_ x:Double,_ y:Double,_ w:Double,_ h:Double,_ col:CGColor) {
            c.setFillColor(col);c.fillEllipse(in:CGRect(x:x-w,y:y-h,width:2*w,height:2*h))
        }
        func line(_ ps:[CGPoint],_ col:CGColor,_ width:Double) {
            c.setStrokeColor(col);c.setLineCap(.round);c.setLineWidth(width)
            c.beginPath();c.addLines(between:ps);c.strokePath()
        }
        func arc(_ x:Double,_ y:Double,_ rx:Double,_ ry:Double,_ start:Double,_ end:Double,_ col:CGColor,_ width:Double) {
            line((0...36).map{ j in
                let a = mix(start,end,Double(j)/36)
                return CGPoint(x:x+cos(a)*rx,y:y+sin(a)*ry)
            },col,width)
        }
        let path=CGMutablePath()
        path.move(to:CGPoint(x:-19,y:-11))
        path.addCurve(to:CGPoint(x:19,y:-11),control1:CGPoint(x:-19,y:-1.7),control2:CGPoint(x:19,y:-1.7))
        path.addLine(to:CGPoint(x:16.5,y:0))
        path.addCurve(to:CGPoint(x:-16.5,y:0),control1:CGPoint(x:15.5,y:7.5),control2:CGPoint(x:-15.5,y:7.5))
        path.closeSubpath()
        if lip {
            c.addPath(path);c.setFillColor(glaze);c.fillPath()
            arc(0,-11,19,6.8,0,Double.pi,rim,1.8)
            arc(0,-1.8,16.7,5.8,0.23,1.25,rgb(0xFFFFFF,0.32),1.05)
            line([CGPoint(x:-15,y:-5),CGPoint(x:-14.4,y:-2.7)],rgb(0xFFFFFF,0.52),1.8)
            oval(0,1.05,1.84,1.28,rim)
            for j in -1...1 {oval(2.3*Double(j),-1.12-Double(1-abs(j))*0.72,0.78,0.89,rim)}
            return
        }
        if shadow { oval(1,2.5,20,6,rgb(0x65462D,0.11)) }
        c.addPath(path);c.setStrokeColor(rim);c.setLineJoin(.round);c.setLineWidth(4);c.strokePath()
        oval(0,-11,21,8.9,rim); oval(0,-11,18,6.4,inside)
        c.saveGState();c.addEllipse(in:CGRect(x:-18,y:-17.4,width:36,height:12.8));c.clip()
        if level>0 {
            if water {
                let surface = -7.6-3.8*level
                oval(0,surface,18,6.0,rgb(0x73D6F6))
                arc(0,surface,15,4.7,3.52,4.42,rgb(0xE5FBFF),0.92)
                oval(7,surface+0.6,2.9,0.8,rgb(0xD4F7FF))
                let a = pouring ?? wave
                if a>=0 {arc(0,surface+0.2,2+13*a,0.85+4*a,0,TAU,rgb(0xFFFFFF,1-a),0.95)}
            } else {
                for n in 0..<Int(ceil(20*level)) {
                    let a = Double(n)*2.4, r = 15*sqrt((Double(n)+0.34)/20)
                    let x=r*cos(a),y = -9.3+0.33*r*sin(a)-2*level
                    let kind = flavor(n)
                    oval(x,y,3.05,2.4,rgb(kind == 3 ? 0x1F1616:0x823D25))
                    oval(x,y-0.76,2.84,2.12,rgb(Self.colors[kind]))
                    oval(x-0.67,y-1.52,1.02,0.45,rgb(kind == 3 ? 0xAA9081:0xFFE2A1,0.8))
                }
            }
        }
        c.restoreGState()
        if let a = pouring, a>0 && a<1 {
            for n in 0..<7 {
                let f = a*2-Double(n)*0.155
                if f<0 || f>1 {continue}
                let x = 15*(1-f)+sin(Double(n)*3.6)*4
                oval(x,-46+35*f*f,water ? 1.48:2.3,water ? 3:1.95,rgb(water ? 0x51BAED:Self.colors[flavor(n)]))
            }
        }
        if wave>=0 && water {
            for sign in [-1.0,1] {
                let u = wave, z = (dog ? 13.5:6.8)*4*u*(1-u)
                oval(sign*(9+u*8),-11-z,1.35*(1-u),2.18*(1-u),rgb(0x50B9EA))
            }
        }
    }

    // Called immediately after Rig.draw. Keep the cached bowl underneath for
    // rear views. Only recompose the portion that can overlap a nearby pet.
    func overlap(_ c: CGContext, _ rig: Rig, _ pose: Pose, _ cx: Double, _ cy: Double,
                 _ petScale: Double, _ s: Double, water: Bool, wave: Double,
                 dog: Bool, tongue: Double) {
        guard s > 0, petScale > 0 else { return }
        let dx = x - cx, dy = y - cy
        guard abs(dx) < 75*petScale + 22*s, abs(dy) < 44*petScale + 21*s else { return }
        let yaw = pose.root.yaw
        // Fade the depth change near a side view when passing the bowl.
        let front = ss(0, 4*s, dy)
        if front > 0 {
            c.saveGState()
            c.setAlpha(front)
            c.beginPath()
            c.addRect(CGRect(x: x-23*s, y: y-53*s, width: 46*s, height: 63*s))
            var transform = CGAffineTransform(a: petScale, b: 0, c: 0, d: petScale, tx: cx, ty: cy)
            if let outline = rig.headOutline().copy(using: &transform) { c.addPath(outline) }
            c.clip(using: .evenOdd)
            paint(c,s,water,wave,dog,shadow:false)
            c.restoreGState()
        }
        if tongue>0.04,cos(yaw) >= -0.20 {
            let k = rig.solve(pose)
            let point = project(k.hp(0,dog ? -10.6:-10,dog ? [0.0,28.4,24.6,34.2][rig.coat.muzzle]:21.4))
            let start = CGPoint(x:cx+petScale*point.x,y:cy+petScale*point.y)
            let dest = CGPoint(x:x+s*1.1*sin(yaw),y:y-s*(7.6+3.8*level-(dog ? 1.7:0)))
            let f=tongue
            let tip=CGPoint(x:mix(start.x,dest.x,f),y:mix(start.y,dest.y,f))
            c.saveGState()
            c.setAlpha(ss(0.04,0.32,f)*ss(-0.20,-0.02,cos(yaw)))
            c.setLineCap(.round);c.beginPath();c.move(to:start)
            c.addQuadCurve(to:tip,control:CGPoint(x:tip.x+sin(yaw)*s*1.8*f,y:mix(tip.y,start.y,0.46)))
            c.setStrokeColor(rgb(0xF68891));c.setLineWidth(s*(dog ? 4.6:2.65));c.strokePath()
            c.restoreGState()
        }
        if front > 0 {
            c.saveGState()
            c.setAlpha(front)
            paint(c,s,water,-1,dog,true)
            c.restoreGState()
        }
    }
}
