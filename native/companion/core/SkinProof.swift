import Foundation
import CoreGraphics
import ImageIO

enum SkinProof {
    static let poses:[(String,Int,Double,Int)] = [
        ("move",1,0.12,1),("left",8,0.38,1),("right",9,0.38,7),
        ("both",10,0.42,0),("drag",13,0.54,1),("load",4,0.32,7),("scroll",15,0.5,7),
        ("meow",14,0.42,7),("gentle",12,0.1,0),("hard",11,0.63,7),("rest",6,0.2,7)]
    static func canvas(_ w:Int,_ h:Int,_ opaque:Bool=false)->CGContext {
        let c=CGContext(data:nil,width:w,height:h,bitsPerComponent:8,bytesPerRow:w*4,
            space:CGColorSpace(name:CGColorSpace.sRGB)!,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
        c.translateBy(x:0,y:Double(h));c.scaleBy(x:1,y:-1)
        if opaque {c.setFillColor(rgb(0xF1F1EF));c.fill(CGRect(x:0,y:0,width:w,height:h))}
        return c
    }
    static func png(_ ctx:CGContext)->Data {
        let out=NSMutableData()
        let f=CGImageDestinationCreateWithData(out,"public.png" as CFString,1,nil)!
        CGImageDestinationAddImage(f,ctx.makeImage()!,nil)
        CGImageDestinationFinalize(f)
        return out as Data
    }
    static func pose(_ i:Int,_ u:Double,_ d:Int)->Pose {
        let yaw=Double(d>4 ? d-8:d)*Double.pi/4
        var p=Clip.allCases[i].pose(u,yaw)
        p.root.yaw += yaw
        return p
    }
    // Portraits share the same skeleton, coat and face as the live companion.
    // The crop is independent of the action thumbnails and of the desktop pose.
    static func portrait(_ rig: Rig, _ style: String) -> String {
        let bust = style == "bust"
        var p = pose(bust ? 3 : 0, 0.1, 0)
        p.root.yaw = style == "front" ? 0 : -45 * DEG
        p.head.yaw = style == "front" ? 0 : 3 * DEG
        p.head.pitch = -4 * DEG
        p.head.roll = 0
        p.eyes = Eyes(open:1, lookX:0, lookY:-0.36)
        let c = canvas(168,168)
        rig.portrait = bust ? .bust : .head
        defer { rig.portrait = nil }
        let face = project(rig.solve(p).head)
        let ears = rig.coat.ears
        let zoom = [2.52,2.68,2.80,2.45,2.96,2.18,2.52][ears] * (bust ? 0.89 : (style == "front" && ears != 0 ? 0.92 : 1))
        let cy = [102.0,83,86,79,86,106,83][ears] * (bust ? 0.89 : (style == "front" && ears != 0 ? 0.92 : 1))
        if bust {
            c.addEllipse(in: CGRect(x:9,y:1,width:150,height:155))
            c.clip()
        }
        rig.draw(c,p,x:(bust ? 79:82)-face.x*zoom,y:cy-face.y*zoom,scale:zoom,density:1)
        return "data:image/png;base64," + png(c).base64EncodedString()
    }
    static func icons(_ style:String)->[String:String] {
        let rig=Rig()
        rig.coat = .from(style)
        var result=[String:String]()
        for style in ["head","bust","front"] {
            result[style] = portrait(rig,style)
        }
        for (name,i,u,d) in poses {
            let c=canvas(168,168)
            let p=pose(i,u,d)
            // Keep the speech bubble, spinning ears and high tail in the tile.
            let longEars = rig.coat.ears == 5
            let actionZoom:Double
            switch name {
            case "meow": actionZoom = 1.01
            case "hard": actionZoom = longEars ? 1.02:1.12
            case "load" where longEars: actionZoom = 1.13
            case "drag": actionZoom = 1.16
            case "both" where longEars: actionZoom = 1.13
            default: actionZoom = 1.21
            }
            let centerX:Double
            switch name {
            case "meow": centerX=93
            case "hard" where longEars: centerX=94
            case "right" where rig.coat.tail==6: centerX=74
            default: centerX=84
            }
            let bounds = name=="meow" ? CGRect(x:3,y:4,width:162,height:160):nil
            rig.draw(c,p,x:centerX,y:122,scale:actionZoom,density:1,view:bounds)
            result[name]="data:image/png;base64,"+png(c).base64EncodedString()
        }
        let dog = (1...3).contains(rig.coat.muzzle)
        let yaw = -Double.pi/4
        for (i,name) in Study.names.enumerated() {
            let c = canvas(168,168)
            let m = Study.sample(i,Study.highlights[i],yaw,dog)
            let s = [1.22,1.22,1.18,1.18,1.14,1.14,1.10,0.89][i]
            let x = 84.0, y = i<4 ? 120.0 : (i==7 ? 117.0:109.0)
            let bowl = Dish(x:x+s*Study.reach*sin(yaw),y:y+s*Study.reach*SE*cos(yaw),level:i==7 ? 0:0.9)
            if i>=4 {
                bowl.paint(c,s,i==4,m.ripple,dog)
                bowl.paint(c,s,i==4,-1,dog,true)
            }
            rig.draw(c,m.pose,x:x,y:y,scale:s,density:1,view:CGRect(x:2,y:3,width:164,height:162))
            if i>=4 {
                bowl.overlap(c,rig,m.pose,x,y,s,s,water:i==4,wave:m.ripple,dog:dog,tongue:m.tongue)
            }
            result[name]="data:image/png;base64,"+png(c).base64EncodedString()
        }
        return result
    }
    static func run(_ args:[String]) {
        guard args.count>=3 else{return}
        if args[1]=="--skin-icons" {
            FileHandle.standardOutput.write(try! JSONEncoder().encode(icons(args[2])))
            exit(0)
        }
        guard args[1]=="--skin-sheet" || args[1]=="--skin-check" else{return}
        let rig=Rig(), cols=args[1]=="--skin-check" ? 8:7
        let styles=Array(args.dropFirst(2).prefix(12)), unit=222
        let rows=cols==8 ? 16:styles.count
        let c=canvas(cols*unit,rows*unit,true)
        for y in 0..<rows {
            rig.coat = .from(styles[y%styles.count])
            for x in 0..<cols {
                let indices=[0,1,3,10,13,6,2], phases=[0.05,0.25,0.21,0.45,0.57,0.2,0.32]
                let i=cols==8 ? y:indices[x],dir=cols==8 ? x:[0,7,6,0,1,7,3][x]
                let p=pose(i,cols==8 ? (i==11 ? 0.65:0.4):phases[x],dir)
                rig.draw(c,p,x:Double(x*unit+111),y:Double(y*unit+166),scale:1.68,density:2)
            }
        }
        FileHandle.standardOutput.write(png(c))
        exit(0)
    }
}
