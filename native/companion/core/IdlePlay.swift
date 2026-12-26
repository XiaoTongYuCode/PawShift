import Foundation

// Seconds of visible animation. Both playgrounds share the desktop cadence.
enum RestTiming {
    static let seated = 8.0...16.0
    static let asleep = 90.0...240.0
}

/// One outing per nap. All timers advance with the visible Stage, never on
/// wall-clock timers. A real pointer event can interrupt any phase.
final class IdlePlay {
    enum Phase: String { case nap, wake, wander, look, seek, push, bat, watch, approach, meal, home }
    let meals = Meals()
    private(set) var phase = Phase.nap
    private(set) var elapsed = 0.0
    var active: Bool { phase != .nap }
    var pushing: Bool { phase == .push }
    var sample: () -> Double = { Double.random(in: 0..<1) }
    private var deadline = 0.0, duration = 0.0, budget = 0.0
    private var visits = 0, touches = 0
    private var target = CGPoint.zero, start = CGPoint.zero, home = CGPoint.zero
    private var pace = 0.0, heading = 0.0, curve = 0.0
    private var pushed = false
    private var speedScale = 1.0
    private(set) var playArea = CGRect.zero
    func reframe(_ transform: CGAffineTransform) {
        home = home.applying(transform)
        target = target.applying(transform)
        start = start.applying(transform)
        playArea = playArea.applying(transform)
    }
    private func pick(_ lo: Double, _ hi: Double) -> Double { mix(lo, hi, sample()) }
    private func enter(_ next: Phase, _ seconds: Double = 0) {
        phase = next
        elapsed = 0
        duration = seconds
    }
    func interrupt(_ cat: Brain, _ ball: Yarn, at pointer: CGPoint) {
        deadline = 0
        requestedNap = nil
        meals.resetWait()
        if phase == .meal { meals.stop() }
        if active {
            if pushing { ball.release() }
            cat.resumeFollowing(pointer)
            enter(.nap)
        }
        elapsed = 0
    }

    // The ground is foreshortened vertically. Steering, contact and stride
    // lengths all use floor distance, while waypoints stay in screen points.
    private func distance(_ a: CGPoint, _ b: CGPoint) -> Double {
        hypot(a.x - b.x, (a.y - b.y) / SE)
    }
    private func offset(_ p: CGPoint, _ angle: Double, _ length: Double) -> CGPoint {
        CGPoint(x: p.x + sin(angle) * length, y: p.y + cos(angle) * length * SE)
    }
    private func wander(_ from: CGPoint, in room: CGRect, scale: Double) {
        visits -= 1
        // Prefer a fresh direction with enough space for several full strides.
        var best = -1.0
        for _ in 0..<7 {
            let q = offset(from, pick(0, TAU), pick(105, 265) * scale)
            let p = CGPoint(x: clamp(q.x, room.minX, room.maxX), y: clamp(q.y, room.minY, room.maxY))
            let score = distance(p, from) * pick(0.65, 1.2)
            if score > best { best = score; target = p }
        }
        pace = sample() < 0.76 ? pick(88, 153) : pick(208, 298)
        enter(.wander, 3.7)
    }
    private func seek(distance: Double) {
        pace = max(pick(200, 330) * speedScale, distance / 4.6)
        enter(.seek, 6.5)
    }
    private func returnHome() {
        pace = pick(138, 200) * speedScale
        enter(.home)
    }

    private func begin(_ cat: Brain, _ toys: Bool, _ bounds: CGRect, _ pointer: CGPoint, _ s: Double, invited: Bool) {
        // Larger screens and smaller skins may need a longer run to the toy.
        speedScale = clamp(max(bounds.width, bounds.height / SE) / (1800 * s), 1, 3.5)
        let margin = min(bounds.width * 0.16, 42 * s)
        let ceiling = min(bounds.height * 0.53, 105 * s)
        let bottom = min(bounds.height * 0.18, 28 * s)
        playArea = CGRect(x: bounds.minX + margin, y: bounds.minY + ceiling,
                          width: bounds.width - 2 * margin, height: bounds.height - ceiling - bottom)
        home = pointer
        visits = toys ? (sample() < 0.5 ? 1 : 0) : 2 + Int(pick(0, 3))
        touches = toys ? 2 + Int(pick(0, 3)) : 0
        pushed = false
        budget = invited ? 0 : pick(10, 17)
        cat.wakeForPlay()
        enter(.wake)
    }
    // On pointer exit, take a short outing or settle down. Later outings
    // follow the desktop sleep timer. A demo goes directly to its chosen bowl.
    private var requestedNap: Int?
    func explore(_ cat: Brain, _ bounds: CGRect, home: CGPoint, scale: Double, clip: Int? = nil) {
        begin(cat, true, bounds, home, scale, invited: false)
        if let clip, clip < 4 {
            requestedNap = clip
            returnHome()
        } else if let clip {
            meals.preview(clip)
            pace = 212
            enter(.approach, 7)
        } else {
            let choice = sample()
            visits = choice < 0.35 ? 1 : 0
            touches = choice >= 0.35 && choice < 0.65 ? 1 : 0
            budget = pick(4, 7)
            if choice > 0.83 { returnHome() }
        }
    }

    func step(_ dt: Double, cat: Brain, ball: Yarn, toys: Bool, bounds: CGRect, pointer: CGPoint) {
        guard let c = cat.out else { return }
        let s = c.scale
        if !active {
            let invited = meals.waiting(dt, still: cat.state == .idle || cat.state == .sit)
            guard invited || cat.state == .sleep else { elapsed = 0; deadline = 0; return }
            if deadline == 0 {
                deadline = pick(RestTiming.asleep.lowerBound, RestTiming.asleep.upperBound)
            }
            elapsed += dt
            if !invited && elapsed < deadline { return }
            deadline = 0
            begin(cat, toys, bounds, pointer, s, invited: invited)
            return
        }
        elapsed += dt
        let insetX = min(bounds.width * 0.39, 83 * s)
        let top = min(bounds.height * 0.65, 113 * s)
        let foot = min(bounds.height * 0.21, 38 * s)
        let room = CGRect(x: bounds.minX + insetX, y: bounds.minY + top,
                          width: bounds.width - 2 * insetX, height: bounds.height - top - foot)
        let origin = CGPoint(x: c.x, y: c.y)
        let floor = CGPoint(x: ball.x, y: ball.z * SE)
        let yaw = c.pose.root.yaw
        let reach = offset(origin, yaw, (Clips.reachZ + 1.8) * s)
        let pad = ball.r * 0.85
        func visitOrHome() {
            if meals.choose(sample) {
                pace = max(148 * speedScale, distance(origin, meals.target) / (4.8*s))
                enter(.approach, 7)
            } else { returnHome() }
        }
        func choose() {
            if budget <= 0 { visitOrHome() }
            else if visits > 0 { wander(origin, in: room, scale: s) }
            else if touches > 0 { seek(distance: distance(origin, floor) / s) }
            else { visitOrHome() }
        }
        if phase != .wake && phase != .home { budget -= dt }
        switch phase {
        case .nap: break
        case .wake:
            if cat.state != .wake && elapsed > 0.1 { choose() }
        case .wander:
            cat.guide(to: target, pace: pace)
            if distance(reach, target) < 3*s || elapsed > duration {
                cat.lookAt(toys ? floor : offset(reach, yaw + pick(-1.5, 1.5), 87*s))
                enter(.look, pick(0.28, 0.82))
            }
        case .look:
            if elapsed >= duration { choose() }
        case .seek:
            // Pursue the moving ball on the floor. Match its near surface
            // with the paws before starting a push, even after a rebound.
            let a = atan2(floor.x - origin.x, (floor.y - origin.y) / SE)
            let near = distance(origin, floor) < pad + s
                ? offset(floor, yaw, -pad) : offset(floor, a, -pad)
            cat.guide(to: near, pace: pace)
            if elapsed > duration { returnHome(); return }
            guard distance(reach, near) < 4*s, ball.y < ball.r * 0.22,
                  hypot(ball.vx,ball.vz) < 118*s else { return }
            touches -= 1
            let ahead = offset(floor, a, 112*s)
            let roomAhead = room.contains(ahead)
            // A rested companion sometimes tries a tap first. Reserve one
            // encounter for a full push before the trip home.
            let tapFirst = !pushed && touches > 0 && budget > 5 && sample() < 0.27
            if !tapFirst && (!pushed || (roomAhead && sample() < 0.48)) {
                pushed = true
                heading = a
                curve = pick(-0.42, 0.42)
                // Start at the near surface. Turn toward the play area when
                // close to an edge instead of shoving the toy off the screen.
                if !roomAhead {
                    let inward = atan2(room.midX - floor.x, (room.midY - floor.y) / SE)
                    curve = clamp(wrap(inward - a), -1.25, 1.25)
                }
                start = near
                pace = pick(90, 151)
                if cat.grab(height: ball.r * 1.45 / s, dy: 0) {
                    enter(.push, pick(0.87, 1.56))
                } else { returnHome() }
            } else {
                cat.trigger(sample() < 0.5 ? .pawLeft : .pawRight)
                enter(.bat, 0.51)
            }
        case .push:
            let progress = clamp((elapsed - 0.14) / (duration - 0.14))
            let angle = heading + curve * progress
            let p = offset(start, angle, pace * s * (duration - 0.14) * progress * progress)
            let safe = CGPoint(x: clamp(p.x, min(playArea.minX, start.x), max(playArea.maxX, start.x)),
                               y: clamp(p.y, min(playArea.minY, start.y), max(playArea.maxY, start.y)))
            cat.guide(to: safe, pace: pace * 1.55)
            if elapsed >= duration {
                cat.drop()
                ball.release()
                ball.push(sin(yaw) * s * 65, cos(yaw) * s * 65, pick(18, 90))
                enter(.watch, pick(0.42, 1.22))
            }
        case .bat:
            if elapsed >= duration { enter(.watch, pick(0.24, 0.88)) }
        case .watch:
            cat.lookAt(ball.center)
            if elapsed >= duration {
                if pushed && sample() < 0.31 && budget > 3 { visits = 1 }
                choose()
            }
        case .approach:
            guard meals.valid && elapsed < duration else { returnHome(); return }
            let dish = meals.target
            // Keep the face visible from the workbench camera. On the
            // desktop approach from the current position in any direction.
            let angle = meals.isPreview ? (dish.x < bounds.midX ? -0.80 : 0.68)
                : atan2(dish.x-origin.x,(dish.y-origin.y)/SE)
            let contact = offset(dish, angle, -(Study.reach - Clips.reachZ - 1.8) * s)
            let arrived = distance(reach,contact) < 4*s
            if arrived && meals.isPreview && abs(wrap(yaw-angle)) > 0.05 {
                cat.faceDish(angle)
            } else if arrived {
                cat.settleHere()
                enter(.meal, Study.durations[meals.action])
            } else {
                cat.guide(to: contact, pace: pace)
            }
        case .meal:
            cat.settleHere()
            if !meals.valid || elapsed >= duration {
                meals.stop()
                returnHome()
            }
        case .home:
            // End with the normal braking turn, sit and curl at the last
            // pointer location. Leave the ball wherever its own momentum ends.
            let d = distance(reach, home) / s
            cat.guide(to: home, pace: max(pace, d / 3.2))
            if elapsed > 9 {
                // Let the regular pursuit finish if the bounds changed mid-run.
                cat.resumeFollowing(home)
                enter(.nap)
            } else if d < 2 {
                cat.settleHere()
                if let style = requestedNap {
                    requestedNap = nil
                    cat.trigger(.lieDown, rest:style)
                }
                enter(.nap)
            }
        }
    }
}
