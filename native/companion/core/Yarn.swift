import CoreGraphics
import Foundation

/// A single rolling body shared by all toy styles.
final class Yarn {
    struct Q { var x, z: Double }
    enum Kind:Int {case yarn, bounce, tennis, beach}
    // Optional RGB pair shared across toy types. Restoring a stock skin resets both.
    private var pigment: UInt32?, detail: UInt32?
    func setPalette(_ value: Substring) {
        guard value.utf8.count == 12,
              let a=UInt32(value.prefix(6),radix:16), let b=UInt32(value.suffix(6),radix:16)
        else {pigment=nil;detail=nil;return}
        pigment=a;detail=b
    }
    var kind=Kind.yarn {
        didSet {
            guard kind != oldValue else {return}
            seedThread()
        }
    }
    private func seedThread() {
        tail.removeAll(keepingCapacity:true)
        guard kind == .yarn && placed else {return}
        for i in 0..<15 {tail.append(Q(x:x+r*0.2+Double(i)*r*0.2,z:z+r*0.5+sin(Double(i)*0.62)*r*0.42))}
    }
    var moving:Bool {y>0 || vy>0 || hypot(vx,vz)>0}
    private var spin=0.0
    private var restitution:Double {
        switch kind {case .yarn:return 0.42;case .bounce:return 0.79;case .tennis:return 0.64;case .beach:return 0.51}
    }
    func release() {
        let v=hypot(vx,vz),k = v<60 ? 0:min(1,1100/v)
        vx *= k;vz *= k
        if kind != .yarn && v>90 {vy=max(vy,min(410,v*0.55)*restitution)}
    }
    var x = 0.0, z = 0.0, y = 0.0, vx = 0.0, vz = 0.0, vy = 0.0, r = 20.0, tail: [Q] = []
    private var m = [0.8, 0.36, 0.48, -0.6, 0.48, 0.64, 0, -0.8, 0.6], x0 = 0.0, x1 = 1.0, z0 = 0.0, z1 = 1.0, placed = false
    private let strands: [[V]] = { // six patches, each wound its own way
        var out: [[V]] = []
        for f in 0..<3 { for side in [1.0, -1] { for k in -2...2 {
            let axis = (f + 1) % 3, d = Double(k) * 0.27, q = (1 - d * d).squareRoot(); var line: [V] = []
            for i in -9...9 { let a = Double(i) / 9 * 0.86; var p = V(); p[axis] = d; p[f] = side * q * cos(a); p[3 - f - axis] = q * sin(a); if abs(p[f]) >= max(abs(p[axis]), abs(p[3 - f - axis])) - 0.03 { line.append(p) } }
            if line.count > 1 { out.append(line) }
        } } }
        return out
    }()
    func reframe(_ width: Double, _ height: Double) {
        let dx = x * (width-1), dz = z * (height-1)
        x += dx; z += dz
        for i in tail.indices { tail[i].x += dx; tail[i].z += dz }
    }
    func placeInPreview(_ w: Double, _ h: Double) {
        x = w*0.76
        z = h*0.245/SE
        seedThread()
    }
    func bounds(_ w: Double, _ top: Double, _ bottom: Double, _ scale: Double, again: Bool) {
        r = 17 * scale; if again { placed = false; tail = []; vx = 0; vz = 0; vy = 0; y = 0 }; let e = r + 8; x0 = e; x1 = w - e - r * 0.4; z0 = (top + e * 1.2) / SE; z1 = (bottom - r * 0.6) / SE
        if !placed { placed = true; x = w * 0.74; z = (top + (bottom - top) * 0.662) / SE; seedThread() }
        x = clamp(x, x0, x1); z = clamp(z, z0, z1)
    }
    private func roll(_ dx: Double, _ dz: Double) {
        let l = hypot(dx, dz); if l < 1e-4 { return }; spin=(spin+(dx+dz*0.47)/r).truncatingRemainder(dividingBy:TAU); if kind != .yarn { return }; let a = l / r, ux = dz / l, uz = -dx / l, c = cos(a), s = sin(a), t = 1 - c, R = [t * ux * ux + c, -s * uz, t * ux * uz, s * uz, c, -s * ux, t * ux * uz, s * ux, t * uz * uz + c]
        var o = m; for i in 0..<3 { for j in 0..<3 { let p = R[i * 3] * m[j], q = R[i * 3 + 1] * m[3 + j], w = R[i * 3 + 2] * m[6 + j]; o[i * 3 + j] = p + q + w } }; m = o
    }
    func push(_ ax: Double, _ az: Double, _ up: Double) { vx += ax; vz += az; vy = max(vy, up * (kind == .bounce ? 1.65:kind == .tennis ? 1.22:1)); let v = hypot(vx, vz); if v > 1500 { vx *= 1500 / v; vz *= 1500 / v } }
    func carry(_ nx: Double, _ nz: Double, _ dt: Double) { let dx = nx - x, dz = nz - z, q = 1 - exp(-dt / 0.06), k = 1 / max(dt, 0.004); x = nx; z = nz; y = 0; vy = 0; roll(dx, dz); vx += (dx * k - vx) * q; vz += (dz * k - vz) * q }
    func step(_ dt: Double, _ held: Bool, playArea: CGRect? = nil) {
        let v = held ? 0 : hypot(vx, vz), home = 1 - exp(-dt / 0.09)
        if !held { func back(_ p: inout Double, _ v: inout Double, _ lo: Double, _ hi: Double) { let o = p < lo ? lo - p : p > hi ? hi - p : 0; if o != 0 { p += abs(o) < 0.5 ? o : o * home; v = 0 } }; back(&x, &vx, x0, x1); back(&z, &vz, z0, z1) }
        if v > 0 {
            let drag:Double = kind == .bounce ? 0.75 : kind == .beach ? 1.4 : 1.05
            let oldX = x, oldZ = z
            let k = max(0,v*exp(-drag*dt)-46*dt)/v; vx *= k; vz *= k; let dx = vx * dt, dz = vz * dt; x += dx; z += dz; roll(dx, dz)
            let wall:Double = kind == .bounce ? 0.88 : 0.72
            // A soft border for autonomous play keeps the toy in view. A ball
            // already outside it from a manual drag can roll back in freely.
            if let area = playArea {
                if oldX >= area.minX && x < area.minX { x = area.minX; vx = abs(vx) * wall }
                if oldX <= area.maxX && x > area.maxX { x = area.maxX; vx = -abs(vx) * wall }
                if oldZ >= area.minY/SE && z < area.minY/SE { z = area.minY/SE; vz = abs(vz) * wall }
                if oldZ <= area.maxY/SE && z > area.maxY/SE { z = area.maxY/SE; vz = -abs(vz) * wall }
            }
            if x < x0 && vx < 0 { x = x0; vx = abs(vx) * wall }; if x > x1 && vx > 0 { x = x1; vx = -abs(vx) * wall }; if z < z0 && vz < 0 { z = z0; vz = abs(vz) * wall }; if z > z1 && vz > 0 { z = z1; vz = -abs(vz) * wall }
        }
        if y > 0 || vy > 0 { let g:Double = kind == .beach ? 960:1500
            y += (vy-0.5*g*dt)*dt; vy -= g*dt
            if y<=0 {let speed=sqrt(max(0,vy*vy+2*g*y)); y=0; vy=speed>90 ? speed*restitution:0} }
        var px = x, pz = z, gap = r * 0.55
        for i in tail.indices { let dx = tail[i].x - px, dz = tail[i].z - pz; var l = hypot(dx, dz); if l == 0 { l = 1 }; if l > gap { let nx = dx / l, nz = dz / l, k = min(l - gap, gap) * 0.5 * sin(Double(i) * 0.75); tail[i] = Q(x: px + nx * gap - nz * k, z: pz + nz * gap + nx * k) }; px = tail[i].x; pz = tail[i].z; gap = r * 0.24 }
    }
    var center: CGPoint { CGPoint(x: x, y: z * SE - (y + r) * CE) }
    func draw(_ c: CGContext) {
        let o = center, white = rgb(0xF6F6F3), gold = rgb(pigment ?? 0xE9B53A); c.saveGState(); c.setLineCap(.round); c.setLineJoin(.round); c.setFillColor(rgb(0, 0.03))
        let sx = x + r * 0.5 + y * 0.34, sy = z * SE + r * 0.1 + y * 0.08; for i in 0..<6 { let q = r * (1.22 - Double(i) * 0.12); c.fillEllipse(in: CGRect(x: sx - q, y: sy - q * SE, width: 2 * q, height: 2 * q * SE)) }
        if kind != .yarn { drawBall(c,o);c.restoreGState();return }
        let pts = [CGPoint(x: x, y: z * SE - 2)] + tail.map { CGPoint(x: $0.x, y: $0.z * SE - 1.5) }, p = CGMutablePath(); p.move(to: pts[0]); for i in 1..<pts.count - 1 { p.addQuadCurve(to: CGPoint(x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2), control: pts[i]) }; p.addLine(to: pts[pts.count - 1])
        func disc(_ q: Double) -> CGRect { CGRect(x: o.x - q, y: o.y - q, width: 2 * q, height: 2 * q) }
        c.addPath(p); c.setStrokeColor(white); c.setLineWidth(r * 0.135 + 5); c.strokePath(); c.setFillColor(white); c.fillEllipse(in: disc(r + 3.4)); c.addPath(p); c.setStrokeColor(gold); c.setLineWidth(r * 0.135); c.strokePath(); c.setFillColor(gold); c.fillEllipse(in: disc(r)); c.addEllipse(in: disc(r)); c.clip()
        c.setStrokeColor(rgb(detail ?? 0xB98717)); c.setLineWidth(max(1.3, r * 0.085))
        for l in strands { var on = false; for p in l { let a = m[0] * p.x + m[1] * p.y + m[2] * p.z, b = m[3] * p.x + m[4] * p.y + m[5] * p.z, d = m[6] * p.x + m[7] * p.y + m[8] * p.z; if d * CE + b * SE < 0 { on = false; continue }; let q = CGPoint(x: o.x + a * r, y: o.y + (d * SE - b * CE) * r); on ? c.addLine(to: q) : c.move(to: q); on = true } }
        c.strokePath(); c.restoreGState()
    }
    private func drawBall(_ c:CGContext,_ o:CGPoint) {
        c.translateBy(x:o.x,y:o.y);c.scaleBy(x:r,y:r)
        let rim=3.4/r,unit=CGRect(x:-1,y:-1,width:2,height:2)
        c.setFillColor(rgb(0xF6F6F3));c.fillEllipse(in:unit.insetBy(dx:-rim,dy:-rim))
        c.addEllipse(in:unit);c.clip();c.saveGState();c.rotate(by:spin)
        let ivory=rgb(0xFFF8E3)
        switch kind {
        case .bounce:
            c.setFillColor(rgb(pigment ?? 0xF45D4D));c.fill(unit)
            c.rotate(by:-0.55)
            for s in [-1.0,1] {
                let y=s*0.55
                c.setStrokeColor(ivory);c.setLineWidth(0.135)
                c.move(to:CGPoint(x:-1.12,y:y));c.addQuadCurve(to:CGPoint(x:1.12,y:y),control:CGPoint(x:0,y:y-0.38));c.strokePath()
            }
            c.setFillColor(rgb(detail ?? 0xFFD962))
            for i in 0..<10 {
                let a=Double(i)*Double.pi/5-1.57,r=i%2==0 ? 0.38:0.181
                let p=CGPoint(x:cos(a)*r,y:sin(a)*r-0.16)
                if i==0 {c.move(to:p)} else {c.addLine(to:p)}
            }
            c.fillPath()
        case .tennis:
            c.setFillColor(rgb(pigment ?? 0xB8CF40));c.fill(unit)
            c.rotate(by:0.64)
            for s in [-1.0,1] {
                c.setStrokeColor(rgb(detail ?? 0xFFF8E3));c.setLineWidth(0.141)
                c.move(to:CGPoint(x:-0.92,y:s));c.addCurve(to:CGPoint(x:0.92,y:s),control1:CGPoint(x:-0.51,y:s*0.07),control2:CGPoint(x:0.51,y:s*0.07));c.strokePath()
            }
        case .beach:
            c.setFillColor(ivory);c.fill(unit)
            let center=CGPoint(x:-0.28,y:-0.35)
            let colors: [UInt32] = [pigment ?? 0xFD7B67, detail ?? 0xFDC442, pigment ?? 0x4DB4EB]
            for (i,n) in colors.enumerated() {
                let a=Double(i)*TAU/3-0.86
                c.move(to:center)
                c.addQuadCurve(to:CGPoint(x:cos(a)*1.3,y:sin(a)*1.3),control:CGPoint(x:cos(a-0.42)*0.72,y:sin(a-0.42)*0.72))
                c.addArc(center:.zero,radius:1.3,startAngle:a,endAngle:a+1.1,clockwise:false)
                c.addQuadCurve(to:center,control:CGPoint(x:cos(a+0.68)*0.72,y:sin(a+0.68)*0.72));c.setFillColor(rgb(n));c.fillPath()
            }
            c.setFillColor(ivory);c.fillEllipse(in:CGRect(x:center.x-0.16,y:center.y-0.16,width:0.32,height:0.32))
        case .yarn: break
        }
        c.restoreGState()
        c.setStrokeColor(rgb(0x46250F,0.14));c.setLineWidth(0.19)
        c.strokeEllipse(in:CGRect(x:-1.06,y:-1.105,width:2,height:2))
        c.setFillColor(rgb(0xffffff,0.62));c.rotate(by:-0.68)
        c.fillEllipse(in:CGRect(x:-0.31,y:-0.81,width:0.45,height:0.167))
    }
    var box: CGRect { var a = x - r * 1.5, b = x + r * 2 + y * 0.4, c = z * SE - (y + r * 2) * CE - 8, d = z * SE + r * 1.3; for p in tail { a = min(a, p.x); b = max(b, p.x); c = min(c, p.z * SE); d = max(d, p.z * SE) }; return CGRect(x: a - 8, y: c - 8, width: b - a + 16, height: d - c + 16) }
}
