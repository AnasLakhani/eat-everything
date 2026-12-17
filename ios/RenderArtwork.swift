// Run with "swift RenderArtwork.swift" from ios/ to regenerate the icon and launch art.
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let rgb = CGColorSpace(name: CGColorSpace.sRGB)!
let assets = URL(fileURLWithPath: "EatEverything/Assets.xcassets")
func color(_ hex: Int, alpha: CGFloat = 1) -> CGColor {
    CGColor(srgbRed: CGFloat(hex >> 16) / 255, green: CGFloat((hex >> 8) & 255) / 255,
            blue: CGFloat(hex & 255) / 255, alpha: alpha)
}
func render(_ size: Int, file: String, icon: Bool) {
    let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8,
                        bytesPerRow: size * 4, space: rgb,
                        bitmapInfo: (icon ? CGImageAlphaInfo.noneSkipLast : .premultipliedLast).rawValue)!
    let scale = CGFloat(size) / 1024
    ctx.translateBy(x: 0, y: CGFloat(size))
    ctx.scaleBy(x: scale, y: -scale)
    func fill(_ p: CGPath, _ hex: Int, _ alpha: CGFloat = 1) {
        ctx.addPath(p)
        ctx.setFillColor(color(hex, alpha: alpha))
        ctx.fillPath()
    }
    func oval(_ x: CGFloat, _ y: CGFloat, _ radius: CGFloat, _ halfHeight: CGFloat) -> CGPath {
        CGPath(ellipseIn: CGRect(x: x - radius, y: y - halfHeight, width: 2*radius, height: 2*halfHeight), transform: nil)
    }
    func shade(_ p: CGPath, _ colors: [Int], _ center: CGPoint? = nil, _ radius: CGFloat = 0) {
        ctx.saveGState()
        ctx.addPath(p)
        ctx.clip()
        let g = CGGradient(colorsSpace: rgb, colors: colors.map { color($0) } as CFArray, locations: nil)!
        if let c = center {
            ctx.drawRadialGradient(g, startCenter: c, startRadius: 0, endCenter: c, endRadius: radius, options: .drawsAfterEndLocation)
        } else {
            let r = p.boundingBoxOfPath
            ctx.drawLinearGradient(g, start: r.origin, end: CGPoint(x:r.minX,y:r.maxY), options: [])
        }
        ctx.restoreGState()
    }
    func star(_ x: CGFloat, _ y: CGFloat, _ s: CGFloat) {
        ctx.saveGState()
        ctx.translateBy(x:x,y:y)
        ctx.rotate(by:.pi/13)
        let p = CGMutablePath()
        p.move(to: CGPoint(x:0,y:-s))
        for i in 1...4 {
            let a = CGFloat(i) * .pi/2
            p.addQuadCurve(to: CGPoint(x:sin(a)*s,y:-cos(a)*s),control: .zero)
        }
        fill(p, 0xfffa8c)
        ctx.restoreGState()
    }

    if icon {
        let square = CGPath(rect: CGRect(x:0,y:0,width:1024,height:1024),transform:nil)
        shade(square,[0xfffdac,0xffe52d,0xffac0e],CGPoint(x:472,y:364),760)
        for i in 0..<18 {
            ctx.saveGState()
            ctx.translateBy(x:512,y:512)
            ctx.rotate(by:CGFloat(i) * .pi/9)
            let p = CGMutablePath()
            p.move(to:.zero)
            p.addLine(to: CGPoint(x:-45,y:-800))
            p.addLine(to: CGPoint(x:70,y:-800))
            fill(p,0xfffef0,0.3)
            ctx.restoreGState()
        }
    }
    star(105,241,61)
    star(904,142,77)
    star(846,179,30)
    ctx.saveGState()
    ctx.translateBy(x:512, y:535)
    ctx.rotate(by: -0.099)
    if !icon {ctx.scaleBy(x:0.81,y:0.81)}
    ctx.translateBy(x:-512, y:-535)
    // Munch leans toward the viewer, with the eyes just touching above the upper lip.
    let body = oval(512,644,490,455)
    fill(oval(521,668,502,464),0xd24e05,0.44)
    shade(body,[0xff91ab,0xff4777,0xff205c,0xb5094c],CGPoint(x:388,y:327),754)
    for side: CGFloat in [-1,1] {
        for (dx,dy) in [(373.0,441.0),(399,478),(353,479)] {
            fill(oval(512+side*dx,dy,11,12),0xb40047,0.51)
        }
    }
    let eyeColors = [0xffffff,0xffffff,0xf8f6ff,0xceceee]
    for side: CGFloat in [-1,1] {
        let x = 512 + side*177
        let y = 283 + side*12
        fill(oval(x+4,y+22,184,190),0x950541,0.35)
        shade(oval(x,y,183,193),eyeColors,CGPoint(x:x-54,y:y-70),262)
        let pupil = x-side*42
        shade(oval(pupil,y+20,100,126),[0x291959,0x140d2b,0x3b2467])
        fill(oval(pupil-30,y-31,32,38),0xffffff)
        fill(oval(pupil+44,y+57,15,17),0xfff9ff)
    }
    let mouth = oval(510,713,388,250)
    fill(oval(510,718,409,268),0xff83a6)
    fill(oval(510,705,409,265),0xbe0d44)
    shade(mouth,[0x130b2c,0x220c32,0x731032])
    ctx.saveGState()
    ctx.addPath(mouth)
    ctx.clip()
    shade(oval(510,963,265,145),[0xff8b8e,0xff4365,0xdb1043])
    fill(oval(452,852,60,11),0xffbabf,0.82)
    ctx.restoreGState()
    func tooth(_ x: CGFloat,_ y: CGFloat,_ w: CGFloat,_ angle: CGFloat) {
        ctx.saveGState()
        ctx.translateBy(x:x,y:y)
        ctx.rotate(by:angle)
        let p = CGPath(roundedRect:CGRect(x:-w/2,y:-52,width:w,height:104),cornerWidth:27,cornerHeight:27,transform:nil)
        ctx.setShadow(offset:CGSize(width:0,height:-12),blur:11,color:color(0x230020,alpha:0.45))
        fill(p,0xffffff)
        ctx.setShadow(offset:.zero,blur:0,color:nil)
        shade(p,[0xfffdf0,0xfffdf9,0xe6e1fa,0xb1b3dd])
        ctx.restoreGState()
    }
    for s: CGFloat in [-1,1] {
        tooth(512+s*62,500,116,s*0.06)
        tooth(512+s*184,529,113,s*0.32)
        tooth(512+s*293,590,97,s*0.69)
        tooth(512+s*214,884,102,-s*0.46)
        tooth(512+s*302,822,92,-s*0.81)
    }
    ctx.restoreGState()
    let destination = CGImageDestinationCreateWithURL(assets.appendingPathComponent(file) as CFURL,
                                                      UTType.png.identifier as CFString,1,nil)!
    CGImageDestinationAddImage(destination,ctx.makeImage()!,nil)
    precondition(CGImageDestinationFinalize(destination))
}
render(1024,file:"AppIcon.appiconset/AppIcon.png",icon:true)
for n in 1...3 {render(156*n,file:"LaunchArt.imageset/LaunchArt@\(n)x.png",icon:false)}
