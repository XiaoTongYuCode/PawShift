(() => {
let audio
function voice(type,start,end,duration,gain,delay=0) {
  const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime+delay
  osc.type=type;osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration)
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(Math.max(.001,gain),t+.003);amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
  osc.connect(amp);amp.connect(audio.destination);osc.start(t);osc.stop(t+duration+.01)
  osc.onended=()=>{osc.disconnect();amp.disconnect()}
}
function play(style,volume=45,pitch=0) {
  if(!style || style==='off'||!volume)return
  try { audio ||= new AudioContext(); if(audio.state==='suspended')void audio.resume().catch(()=>{}) }catch{return}
  const v=volume/100*.34, f=1+(pitch%9)*.024
  if(style==='exchange'){
    voice('triangle',470,710,.15,v*.55);voice('sine',690,480,.25,v,.12);voice('triangle',570,355,.18,v*.5,.36);return
  }
  const [hz,harm,tail]=({felt:[290,900,.055],switch:[680,2190,.065],ceramic:[1030,1780,.11],soft:[530,1200,.04],snap:[890,2700,.055]})[style]||[520,1400,.05]
  voice('triangle',hz*f,hz*.32,tail,v);voice('sine',harm*f,harm*.55,tail*.55,v*.55,.004)
}
globalThis.PawSound={play}
})()

