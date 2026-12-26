import Foundation

// The cat's pose. All positions are cat units (a standing cat is about 100 tall), angles are radians.
// +Z = forward, +X = the cat's left, +Y = up, the floor is y = 0. Every member is a Double, so a pose can also be read as one flat list.
let TAU = Double.pi * 2, DEG = Double.pi / 180
struct Root { var x = 0.0, y = 0.0, z = 0.0, yaw = 0.0, pitch = 0.0, roll = 0.0, pivotY = 0.0, squash = 1.0 }
struct Torso { var x = 0.0, y = 0.0, z = 0.0, roll = 0.0 }
struct Head { var x = 0.0, y = 50.0, z = 22.0, yaw = 0.0, pitch = 0.0, roll = 0.0 }
struct Ear { var pitch = 0.0, splay = 0.0 }
struct Leg { var x = 0.0, y = 0.0, z = 0.0, curl = 0.0 }
struct Tail { var lift = 35 * DEG, side = 0.0, curlUp = 40 * DEG, curlSide = 0.0, wave = 0.0, phase = 0.0, ground = 1.0 }
struct Eyes { var open = 1.0, lookX = 0.0, lookY = 0.0, happy = 0.0, dizzy = 0.0, phase = 0.0 }
struct Mouth { var open = 0.0 }
struct Spinner { var alpha = 0.0, phase = 0.0 }
struct Shade { var alpha = 1.0, scale = 1.0 }
struct Fx { var zzz = 0.0, hearts = 0.0, stars = 0.0, impactL = 0.0, impactR = 0.0, purr = 0.0, meow = 0.0, loud = 1.0, boil = 0.0, phase = 0.0 }

struct Pose {
    var root = Root(), pelvis = Torso(x: 0, y: 25, z: -15), chest = Torso(x: 0, y: 27, z: 13), head = Head(), earL = Ear(), earR = Ear()
    var legFL = Leg(x: 10, z: 17), legFR = Leg(x: -10, z: 17), legBL = Leg(x: 10, z: -17), legBR = Leg(x: -10, z: -17)
    var tail = Tail(), eyes = Eyes(), mouth = Mouth(), spinner = Spinner(), shadow = Shade(), fx = Fx()

    subscript(leg i: Int) -> Leg {
        get { switch i { case 0: legFL; case 1: legFR; case 2: legBL; default: legBR } }
        set { switch i { case 0: legFL = newValue; case 1: legFR = newValue; case 2: legBL = newValue; default: legBR = newValue } }
    }
    static let count = MemoryLayout<Pose>.size / 8
    mutating func flat<T>(_ f: (UnsafeMutableBufferPointer<Double>) -> T) -> T { withUnsafeMutableBytes(of: &self) { f($0.bindMemory(to: Double.self)) } }
    func read(_ f: (UnsafeBufferPointer<Double>) -> Void) { withUnsafeBytes(of: self) { f($0.bindMemory(to: Double.self)) } }
    func with(_ f: (inout Pose) -> Void) -> Pose { var p = self; f(&p); return p }
}
enum Group { static let root = 0, pelvis = 1, chest = 2, head = 3, earL = 4, earR = 5, leg = 6, tail = 10, eyes = 11, mouth = 12, spinner = 13, shadow = 14, fx = 15 }
let groupOf: [Int] = zip(0..., [8, 4, 4, 6, 2, 2, 4, 4, 4, 4, 7, 6, 1, 2, 2, 10]).flatMap { Array(repeating: $0, count: $1) }
enum At { static let yaw = 3, eyesPhase = 54, spinA = 56, spinPhase = 57, fxPhase = 69 }
let angular: [Bool] = (0..<Pose.count).map { [3, 4, 5, 19, 47].contains($0) } // root yaw, pitch, roll; head yaw; tail phase
let unblended: [Bool] = (0..<Pose.count).map { [At.eyesPhase, At.spinA, At.spinPhase, At.fxPhase].contains($0) }

@inline(__always) func clamp(_ v: Double, _ a: Double = 0, _ b: Double = 1) -> Double { v < a ? a : v > b ? b : v }
@inline(__always) func mix(_ a: Double, _ b: Double, _ t: Double) -> Double { a + (b - a) * t }
@inline(__always) func ss(_ a: Double, _ b: Double, _ x: Double) -> Double { let t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
@inline(__always) func frac(_ x: Double) -> Double { x - x.rounded(.down) }
@inline(__always) func wrap(_ a: Double) -> Double { atan2(sin(a), cos(a)) }
@inline(__always) func sgn(_ x: Double) -> Double { x > 0 ? 1 : x < 0 ? -1 : 0 }
func blend(_ a: Pose, _ b: Pose, _ t: Double) -> Pose {
    var o = a; o.flat { o in b.read { b in for i in 0..<Pose.count { o[i] = angular[i] ? o[i] + wrap(b[i] - o[i]) * t : o[i] + (b[i] - o[i]) * t } } }; return o
}
