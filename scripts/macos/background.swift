import AppKit

// Points match the Finder icon centres in layout.py.
for scale in [1, 2] {
    let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 486*scale, pixelsHigh: 224*scale, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    bitmap.size = NSSize(width: 486, height: 224)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
    let ctx = NSGraphicsContext.current!.cgContext
    NSColor.white.setFill()
    NSRect(x: 0,y: 0,width: 486,height: 224).fill()
    let text = "将 PawShift 拖到右侧的「应用程序」文件夹" as NSString
    let attrs: [NSAttributedString.Key:Any] = [.font:NSFont.systemFont(ofSize:14),.foregroundColor:NSColor(srgbRed:0.27,green:0.29,blue:0.30,alpha:1)]
    text.draw(at: NSPoint(x:(486-text.size(withAttributes:attrs).width)/2,y:25),withAttributes:attrs)
    ctx.setLineCap(.round); ctx.setLineJoin(.round); ctx.setLineWidth(3.6)
    ctx.setStrokeColor(NSColor(srgbRed:0.54,green:0.58,blue:0.58,alpha:1).cgColor)
    ctx.move(to:CGPoint(x:213,y:140)); ctx.addLine(to:CGPoint(x:273,y:140))
    ctx.move(to:CGPoint(x:259,y:154)); ctx.addLine(to:CGPoint(x:273,y:140)); ctx.addLine(to:CGPoint(x:259,y:126)); ctx.strokePath()
    ctx.translateBy(x:446,y:42); ctx.rotate(by:0.37)
    ctx.setFillColor(NSColor(srgbRed:0.947,green:0.927,blue:0.889,alpha:1).cgColor)
    func toe(_ x:CGFloat,_ y:CGFloat,_ angle:CGFloat,_ w:CGFloat,_ h:CGFloat) {
        ctx.saveGState(); ctx.translateBy(x:x,y:y); ctx.rotate(by:angle)
        ctx.fillEllipse(in:CGRect(x:-w/2,y:-h/2,width:w,height:h)); ctx.restoreGState()
    }
    toe(-18,5,0.43,9,13); toe(-7,16,0.17,10,14)
    toe(6,17,-0.11,10,14); toe(18,7,-0.45,9,12)
    ctx.move(to:CGPoint(x:-15,y:-13))
    func curve(_ a:CGFloat,_ b:CGFloat,_ c:CGFloat,_ d:CGFloat,_ x:CGFloat,_ y:CGFloat) {
        ctx.addCurve(to:CGPoint(x:x,y:y),control1:CGPoint(x:a,y:b),control2:CGPoint(x:c,y:d))
    }
    curve(-16,-6,-10,-5,-7,0); curve(-4,6,4,6,7,0)
    curve(10,-5,17,-6,15,-14); curve(14,-19,9,-20,5,-18)
    curve(1,-21,-3,-21,-6,-18); curve(-11,-20,-15,-18,-15,-13)
    ctx.fillPath()
    NSGraphicsContext.restoreGraphicsState()
    let name = scale == 1 ? "install.png" : "install@2x.png"
    try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:CommandLine.arguments[1]).appendingPathComponent(name))
}
