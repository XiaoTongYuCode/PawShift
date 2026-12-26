import AppKit
let frameCounts = [32,16,12,32,32,32,32,42,16,16,20,48,40,24,28,24]
let labels = ["站立","散步","小跑","坐下","加载","趴下","睡觉","醒来","左爪","右爪","双爪","转圈摔倒","蹭蹭转身","伸懒腰","喵一声","打滚"]
let compass = ["↓","↘","→","↗","↑","↖","←","↙"]
func samplePhase(_ index:Int, _ frame:Int)->Double {
    let divisor = frameCounts[index] - (Clip.allCases[index].loop ? 0:1)
    return Double(frame)/Double(divisor)
}
func motionPose(_ index:Int, _ u:Double, _ direction:Int)->Pose {
    let angle=Double(direction > 4 ? direction-8 : direction)*Double.pi/4
    var pose=Clip.allCases[index].pose(u,angle)
    pose.root.yaw += angle
    return pose
}
func markJoints(_ ctx:CGContext,_ body:Skeleton,x:Double,y:Double,scale:Double){
    ctx.saveGState()
    ctx.translateBy(x:x,y:y); ctx.scaleBy(x:scale,y:scale)
    ctx.setLineJoin(.round); ctx.setLineCap(.round)
    func chain(_ path:[V], _ tint: UInt32) {
        let p=path.map {project($0).cg}
        ctx.setLineWidth(1.06);ctx.setStrokeColor(rgb(tint))
        ctx.beginPath();ctx.addLines(between:p);ctx.strokePath()
        ctx.setLineWidth(0.59);ctx.setFillColor(rgb(0xf8f8f8))
        for k in p {
            let box=CGRect(x:k.x-1.12,y:k.y-1.12,width:2.24,height:2.24)
            ctx.fillEllipse(in:box);ctx.strokeEllipse(in:box)
        }
    }
    chain(body.tail,0x924ffe)
    chain([body.pelvis,body.mid,body.chest,body.neckCtl,body.head],0xffbd35)
    chain([body.tipL,body.head,body.tipR],0x40ee89)
    for limb in body.legs {
        chain([limb.hip,limb.knee,limb.paw,limb.foot],limb.side>0 ? 0x13acf9 : 0xff3764)
    }
    ctx.restoreGState()
}
