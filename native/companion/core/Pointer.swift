import AppKit

// NSCursor.currentSystem creates a fresh cursor object. Compare its AppKit
// geometry, not object identity, and leave the user's pointer untouched.
struct PointerGate {
    private(set) var allowed = false
    private(set) var arrowSince: Double?
    static let reentryDelay=5.0
    private(set) var recovering=false
    var fastCheck:Bool { arrowSince != nil && !recovering }
    mutating func suspend() {
        allowed=false
        recovering=true
        arrowSince=nil
        missingSince=nil
    }
    private var arrow = true
    private var missingSince: Double?
    static func ordinary(_ cursor: NSCursor) -> Bool {
        let a = NSCursor.arrow
        return cursor.hotSpot == a.hotSpot && cursor.image.size == a.image.size
    }
    mutating func sample(_ ordinary: Bool?, blocked: Bool, now: Double, bypass: Bool = false) {
        if let value = ordinary {
            arrow = value
            missingSince = nil
        } else if let since = missingSince {
            // An app can briefly supply no shape when switching windows.
            if now - since > 0.25 { arrow = true }
        } else { missingSince = now }
        if bypass { allowed = true; recovering=false; arrowSince = nil; return }
        // Uncertain cursor geometry cannot end a hiding interval.
        if recovering && ordinary == nil {arrowSince=nil;return}
        if blocked || !arrow {
            suspend()
        } else if !allowed {
            if let start = arrowSince {
                if now - start >= (recovering ? Self.reentryDelay : 0.040) - 1e-7 {
                    allowed=true;recovering=false;arrowSince=nil
                }
            } else { arrowSince = now }
        }
    }
}

// Only bounds of higher-level surfaces are retained briefly. Exclude the
// overlay itself, the system pointer, and transparent full-screen helpers.
struct MenuCoverage {
    var expires = 0.0
    private var boxes = [CGRect]()
    mutating func contains(_ p: CGPoint, above win: NSWindow, top: CGFloat, at now: Double) -> Bool {
        if now >= expires {
            expires = now + 0.20
            boxes.removeAll(keepingCapacity: true)
            let upper = Int(CGWindowLevelForKey(.cursorWindow))
            let lower = win.level.rawValue
            let rows = CGWindowListCopyWindowInfo([.optionOnScreenAboveWindow, .excludeDesktopElements],
                CGWindowID(win.windowNumber)) as? [[String:Any]] ?? []
            for row in rows {
                guard let level = row[kCGWindowLayer as String] as? Int,
                      level > lower, level < upper,
                      (row[kCGWindowOwnerPID as String] as? Int32) != getpid(),
                      (row[kCGWindowAlpha as String] as? Double ?? 1) > 0,
                      let b = row[kCGWindowBounds as String] as? NSDictionary,
                      let r = CGRect(dictionaryRepresentation:b),
                      r.width < win.frame.width || r.height < win.frame.height else { continue }
                boxes.append(r)
            }
        }
        let q = CGPoint(x:p.x,y:top-p.y)
        return boxes.contains { $0.contains(q) }
    }
}
