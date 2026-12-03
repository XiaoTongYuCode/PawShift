;(() => {
  let audio, exchange
  function exchangeClip() {
    if (!exchange) {
      exchange = new Audio('../assets/handover.wav')
      exchange.preload = 'auto'
    }
    return exchange
  }
  function stopExchange() {
    if (!exchange) return
    exchange.pause()
    exchange.currentTime = 0
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopExchange() })
  const buffers = new Map()
  const preparing = new Set()
  let suspending
  function voice(type, start, end, duration, gain, delay = 0) {
    const osc = audio.createOscillator(),
      amp = audio.createGain(),
      t = audio.currentTime + delay
    osc.type = type
    osc.frequency.setValueAtTime(start, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + 0.003)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(amp)
    amp.connect(audio.destination)
    osc.start(t)
    osc.stop(t + duration + 0.01)
    osc.onended = () => {
      osc.disconnect()
      amp.disconnect()
    }
  }
  function decodeBytes(encoded) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(encoded)
    const binary = atob(encoded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  }
  function loadSample(style, recording) {
    if (!buffers.has(style)) {
      const bytes = decodeBytes(recording),
        pcm = new DataView(bytes.buffer),
        buffer = audio.createBuffer(1, bytes.length / 2, 32000),
        samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++)
        samples[i] = pcm.getInt16(i * 2, true) / 32768
      buffers.set(style, buffer)
    }
  }
  function prepare(style) {
    if (style === 'exchange') { exchangeClip(); return }
    const recording = globalThis.PawSamples?.[style]
    if (!style || style === 'off' || preparing.has(style) ||
        (recording ? buffers.has(style) : audio)) return
    preparing.add(style)
    const warm = () => {
      preparing.delete(style)
      try {
        if (!audio) {
          audio = new AudioContext()
          // Warm the device outside input handling. Leave its clock asleep until a sound is needed.
          suspending = audio.suspend().catch(() => {}).finally(() => { suspending = undefined })
        }
        if (recording) loadSample(style, recording)
      } catch {}
    }
    if (window.requestIdleCallback) window.requestIdleCallback(warm, {timeout: 200})
    else setTimeout(warm, 0)
  }
  function play(style, volume = 45, pitch = 0) {
    if (!style || style === 'off' || !volume) return
    if (style === 'exchange') {
      const clip = exchangeClip()
      if (clip.paused) {
        clip.volume = volume / 100
        void clip.play().catch(() => {})
      }
      return
    }
    try {
      audio ||= new AudioContext()
      if (suspending) {
        void suspending.then(() => play(style, volume, pitch))
        return
      }
      if (audio.state === 'suspended') void audio.resume().catch(() => {})
    } catch {
      return
    }
    if (globalThis.PawSamples?.[style]) {
      loadSample(style, PawSamples[style])
      const src = audio.createBufferSource(),
        gain = audio.createGain()
      src.buffer = buffers.get(style)
      gain.gain.value = (volume / 100) * 0.65
      src.playbackRate.value = 1 + (pitch % 7) * 0.008
      src.connect(gain)
      gain.connect(audio.destination)
      src.start()
      src.onended = () => {
        src.disconnect()
        gain.disconnect()
      }
      return
    }
    const v = (volume / 100) * 0.34,
      f = 1 + (pitch % 9) * 0.024
    const [hz, harm, tail] = {
      felt: [290, 900, 0.055],
      switch: [680, 2190, 0.065],
      ceramic: [1030, 1780, 0.11],
      soft: [530, 1200, 0.04],
      snap: [890, 2700, 0.055]
    }[style] || [520, 1400, 0.05]
    voice('triangle', hz * f, hz * 0.32, tail, v)
    voice('sine', harm * f, harm * 0.55, tail * 0.55, v * 0.55, 0.004)
  }
  globalThis.PawSound = { prepare, play, stopExchange }
})()
