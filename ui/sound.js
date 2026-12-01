;(() => {
  let audio
  const buffers = new Map()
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
  function play(style, volume = 45, pitch = 0) {
    if (!style || style === 'off' || !volume) return
    try {
      audio ||= new AudioContext()
      if (audio.state === 'suspended') void audio.resume().catch(() => {})
    } catch {
      return
    }
    if (globalThis.PawSamples?.[style]) {
      if (!buffers.has(style)) {
        const bytes = Uint8Array.from(atob(PawSamples[style]), (c) =>
            c.charCodeAt(0)
          ),
          pcm = new DataView(bytes.buffer),
          buffer = audio.createBuffer(1, bytes.length / 2, 32000),
          samples = buffer.getChannelData(0)
        for (let i = 0; i < samples.length; i++)
          samples[i] = pcm.getInt16(i * 2, true) / 32768
        buffers.set(style, buffer)
      }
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
    if (style === 'exchange') {
      voice('triangle', 470, 710, 0.15, v * 0.55)
      voice('sine', 690, 480, 0.25, v, 0.12)
      voice('triangle', 570, 355, 0.18, v * 0.5, 0.36)
      return
    }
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
  globalThis.PawSound = { play }
})()
