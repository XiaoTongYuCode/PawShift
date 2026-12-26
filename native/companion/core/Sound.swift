import AVFoundation

/// The page's recordings, at its levels and speeds. The audio system runs only while something is heard.
final class Sound {
    private final class Voice { let node = AVAudioPlayerNode(), rate = AVAudioUnitVarispeed(); var target: Float = 1, speed: Float = 100, end = Double.infinity }
    var on = false { didSet { if on != oldValue { on ? load() : hush() } } }
    var orange = false
    private(set) var plays = 0
    private let engine = AVAudioEngine(); private var buf: [String: AVAudioPCMBuffer] = [:], voices: [Voice] = [], loops: [String: Voice] = [:], last: [String: Double] = [:], used = 0.0, fall: Voice?, turn = 0, sleepAt = -1e9, idle: Timer?
    private var now: Double { ProcessInfo.processInfo.systemUptime }
    private var pitch: Float { orange ? 0.88 : 1.06 }
    private static let region = ["roll": (0.1, 0.46), "purr": (0.1, 8.03263), "sleep": (0.1, 5.37363)]
    init() { NotificationCenter.default.addObserver(forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main) { [weak self] _ in self?.hush() } } // other headphones, say
    private func load() {
        guard buf.isEmpty, let d = Bundle.main.resourceURL?.appendingPathComponent("Sounds"), let l = try? FileManager.default.contentsOfDirectory(at: d, includingPropertiesForKeys: nil) else { return }
        for u in l where u.pathExtension == "mp3" {
            guard let f = try? AVAudioFile(forReading: u), let b = AVAudioPCMBuffer(pcmFormat: f.processingFormat, frameCapacity: AVAudioFrameCount(f.length)), (try? f.read(into: b)) != nil else { continue }
            let n = u.deletingPathExtension().lastPathComponent; buf[n] = Sound.region[n].map { cut(b, $0.0, $0.1) } ?? b
        }
    }
    private func cut(_ b: AVAudioPCMBuffer, _ from: Double, _ len: Double) -> AVAudioPCMBuffer {
        let r = b.format.sampleRate, a = Int(from * r), n = min(Int(len * r), Int(b.frameLength) - a); guard n > 0, let o = AVAudioPCMBuffer(pcmFormat: b.format, frameCapacity: AVAudioFrameCount(n)), let s = b.floatChannelData, let t = o.floatChannelData else { return b }
        for c in 0..<Int(b.format.channelCount) { t[c].update(from: s[c] + a, count: n) }; o.frameLength = AVAudioFrameCount(n); return o
    }
    private func start(_ n: String, _ rate: Float, _ volume: Float, _ loop: Bool) -> Voice? {
        guard on, let b = buf[n] else { return nil }; let v = Voice(); engine.attach(v.node); engine.attach(v.rate); engine.connect(v.node, to: v.rate, format: b.format); engine.connect(v.rate, to: engine.mainMixerNode, format: b.format); v.rate.rate = rate; v.node.volume = volume
        if !engine.isRunning { engine.prepare(); do { try engine.start() } catch { drop(v); return nil } }
        v.node.scheduleBuffer(b, at: nil, options: loop ? .loops : []); v.node.play(); if !loop { v.end = now + Double(b.frameLength) / b.format.sampleRate / Double(rate) + 0.3 }; voices.append(v); used = now; plays += 1
        if idle == nil { idle = Timer(timeInterval: 2, repeats: true) { [weak self] _ in self?.sweep() }; idle!.tolerance = 1; RunLoop.main.add(idle!, forMode: .common) }
        return v
    }
    private func drop(_ v: Voice) { v.node.stop(); engine.detach(v.node); engine.detach(v.rate); voices.removeAll { $0 === v } }
    private func sweep() { for v in voices where now > v.end { drop(v) }; if !loops.isEmpty || voices.contains(where: { $0.end < .infinity }) { used = now } else if now - used > 6 { rest() } }
    func rest() { hush(); engine.stop(); idle?.invalidate(); idle = nil }
    func hush() { for v in voices { drop(v) }; loops = [:]; fall = nil }
    @discardableResult private func play(_ n: String, rate: Float = 1, gap: Double = 0.04, group: String? = nil, vary: Double = 0.1) -> Voice? {
        guard on else { return nil }; let k = group ?? n; if now - (last[k] ?? -9) < gap { return nil }; last[k] = now; return start(n, rate * Float(1 + Double.random(in: -0.5...0.5) * vary), 1, false)
    }
    private func loop(_ n: String, _ want: Bool, _ rate: Float, _ fade: Double, _ out: Double, _ dt: Double) {
        if want, loops[n] == nil { loops[n] = start(n, rate, 0, true) } else if !want, let v = loops.removeValue(forKey: n) { v.target = 0; v.speed = Float(1 / out); v.end = now + out + 0.1 }
        if let v = loops[n] { v.node.volume = min(1, v.node.volume + Float(dt / fade)) }
    }
    func meow(_ loud: Double) { if loud > 0.5 { turn = (turn + 1 + Int.random(in: 0...1)) % 4 }; play(loud > 0.5 ? "meow\(1 + turn)" : "mew\(Int.random(in: 1...2))", rate: pitch, gap: loud > 0.5 ? 0.7 : 0.35, group: "meow") }
    func paw(_ s: Side) { play(s == .both ? "pats" : "pat", vary: 0.16) }
    func change(_ s: Clip, _ prev: Clip) {
        if s == .stretch { play("rub") } else if prev == .stretch && s != .spinFall { play("drop") }
        if s == .spinFall { fall = play("fall", vary: 0) } else if prev == .spinFall { fall = nil }
        if s == .sleep { sleepAt = now }
    }
    func frame(_ s: Clip, _ dt: Double) {
        guard on || !voices.isEmpty else { return }
        for v in voices where v.target == 0 { v.node.volume = max(0, v.node.volume - v.speed * Float(dt)); if v.node.volume == 0 { drop(v) } }
        loop("purr", s == .purr360, pitch, 0.35, 0.6, dt); loop("roll", s == .roll, 1, 0.08, 0.12, dt); loop("sleep", s == .sleep && now - sleepAt < 14, pitch, 1.2, 1.6, dt)
    }
    func quiet() { if let f = fall { drop(f); fall = nil }; for n in loops.keys { loops[n].map(drop); loops[n] = nil } } // the cat has left
}
