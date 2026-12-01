(() => {
const specs=[
  'Escape:esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Delete:del',
  'Backquote:` Digit1:1 Digit2:2 Digit3:3 Digit4:4 Digit5:5 Digit6:6 Digit7:7 Digit8:8 Digit9:9 Digit0:0 Minus:- Equal:= Backspace:⌫:1.65',
  'Tab:⇥:1.4 KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft:[ BracketRight:] Backslash:∖',
  'CapsLock:⇪:1.6 KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon:; Quote:\' Enter:↵:1.9',
  'ShiftLeft:⇧:2 KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma:, Period:. Slash:/ ShiftRight:⇧ ArrowUp:↑',
  'ControlLeft:ctrl AltLeft:alt MetaLeft:◆ Space:␣:5.8 MetaRight:◆ AltRight:alt ArrowLeft:← ArrowDown:↓ ArrowRight:→'
]
const german={KeyY:'Z',KeyZ:'Y',Minus:'ß',Equal:'´',BracketLeft:'Ü',BracketRight:'+',Semicolon:'Ö',Quote:'Ä',Backquote:'^',Backslash:'#',Slash:'-',IntlBackslash:'<'}
const memo={}
function layout(lang) {
  if(memo[lang])return memo[lang]
  const caps=[]
  specs.forEach((row,r)=>{
    let tokens=row.split(' ')
    if(lang==='de' && r===4)tokens.splice(0,1,'ShiftLeft:⇧','IntlBackslash:<')
    if(lang==='de' && r===2)tokens=tokens.filter(v=>!v.startsWith('Backslash'))
    if(lang==='de' && r===3)tokens.splice(tokens.length-1,0,'Backslash:#')
    const items=tokens.map(v=>{const [code,label,w]=v.split(':');return {code,label:(lang==='de'&&german[code])||label||code.replace('Key',''),units:Number(w)||1}})
    const unit=(315+4*r)/items.reduce((s,k)=>s+k.units,0)
    let x=104-2*r
    for(const item of items){const w=unit*item.units-2.1;caps.push({...item,x,y:287+r*10.2,w,h:8.1});x+=unit*item.units}
  })
  return memo[lang]=caps
}
globalThis.PawKeys={layout}
})()

