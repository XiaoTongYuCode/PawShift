import Foundation
import CoreAudio
import AudioToolbox
final class Volume {
    var changed: ((Bool) -> Void)?
    private var device = AudioObjectID(0), last: Float = -1
    private func address(_ s: AudioObjectPropertySelector, _ scope: AudioObjectPropertyScope) -> AudioObjectPropertyAddress { .init(mSelector: s, mScope: scope, mElement: kAudioObjectPropertyElementMain) }
    private lazy var onLevel: AudioObjectPropertyListenerBlock = { [weak self] _, _ in self?.check() }
    private let level = kAudioHardwareServiceDeviceProperty_VirtualMainVolume
    init() {
        var a = address(kAudioHardwarePropertyDefaultOutputDevice, kAudioObjectPropertyScopeGlobal)
        AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &a, .main) { [weak self] _, _ in self?.follow() }
        follow()
    }
    private func read() -> Float {
        var v: Float = 0, n = UInt32(4), a = address(level, kAudioDevicePropertyScopeOutput)
        if AudioObjectGetPropertyData(device, &a, 0, nil, &n, &v) != noErr { return -1 }
        var m: UInt32 = 0; n = 4; a = address(kAudioDevicePropertyMute, kAudioDevicePropertyScopeOutput)
        return AudioObjectGetPropertyData(device, &a, 0, nil, &n, &m) == noErr && m != 0 ? 0 : v
    }
    private func follow() {
        for on in [false, true] {
            if on { var n = UInt32(4), a = address(kAudioHardwarePropertyDefaultOutputDevice, kAudioObjectPropertyScopeGlobal); AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &a, 0, nil, &n, &device) }
            guard device != 0 else { continue }
            for s in [level, kAudioDevicePropertyMute] {
                var a = address(s, kAudioDevicePropertyScopeOutput)
                if on { AudioObjectAddPropertyListenerBlock(device, &a, .main, onLevel) } else { AudioObjectRemovePropertyListenerBlock(device, &a, .main, onLevel) }
            }
        }
        last = read()
    }
    private func check() { let v = read(); if v >= 0, last >= 0, abs(v - last) > 0.001 { changed?(v > last) }; last = v }
}
