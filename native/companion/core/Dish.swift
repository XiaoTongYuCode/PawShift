import Foundation
import CoreGraphics

struct Dish:Decodable {
    var x:Double,y:Double,level:Double
    var pouring:Double?
    func paint(_ c:CGContext,_ scale:Double,_ water:Bool,_ wave:Double,_ dog:Bool,_ lip:Bool=false) {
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
        oval(1,2.5,20,6,rgb(0x65462D,0.11))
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
                    oval(x,y,3.05,2.4,rgb(0x823D25))
                    oval(x,y-0.76,2.84,2.12,rgb([0xBE6131,0xE7974F,0xCE7339][n%3]))
                    oval(x-0.67,y-1.52,1.02,0.45,rgb(0xFFE2A1,0.8))
                }
            }
        }
        c.restoreGState()
        if let a = pouring, a>0 && a<1 {
            for n in 0..<7 {
                let f = a*2-Double(n)*0.155
                if f<0 || f>1 {continue}
                let x = 15*(1-f)+sin(Double(n)*3.6)*4
                oval(x,-46+35*f*f,water ? 1.48:2.3,water ? 3:1.95,rgb(water ? 0x51BAED:0xC77239))
            }
        }
        if wave>=0 && water {
            for sign in [-1.0,1] {
                let u = wave, z = (dog ? 13.5:6.8)*4*u*(1-u)
                oval(sign*(9+u*8),-11-z,1.35*(1-u),2.18*(1-u),rgb(0x50B9EA))
            }
        }
    }
}
