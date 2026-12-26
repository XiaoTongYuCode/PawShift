const test = require('node:test')
const assert = require('node:assert/strict')
const {EventEmitter} = require('node:events')
const {createNativeCursor} = require('../desktop/native-cursor.cjs')
test('native IPC and effect settings from the studio',()=>{
  const lines=[]
  let stopped=0
  const c=createNativeCursor('/test',()=>Object.assign(new EventEmitter(),{
    stdin:Object.assign(new EventEmitter(),{writable:true,end(){},write(v){lines.push(v.trim())}}),
    kill(){stopped++}
  }))
  const p={cursorEffect:true,cursorCoat:'orange',cat:'maple',spaces:true}
  c.update(p,false);c.update(p,false)
  c.input({type:'button',button:3})
  assert.deepEqual(lines,['config orange 0 1 1 0 -1'])
  c.update({...p,typingCat:true,cat:'cinder'},false)
  c.update({...p,typingCat:false,cat:'miso'},false)
  assert.equal(lines.length,1)
  c.update({...p,sync:true,reducedMotion:true,cursorCoat:'black'},false)
  c.input({type:'key',button:1})
  for (let button of [1,2,3,4,6,7])c.input({type:'button',button})
  c.input({type:'buttonUp',button:1})
  assert.deepEqual(lines.slice(1),['config black 1 1 1 0 -1'])
  c.update({...p,reducedMotion:true,cursorCoat:'black',cursorAvoid:false},false)
  c.update({...p,reducedMotion:true,cursorCoat:'black',cursorAvoid:true},false)
  assert.deepEqual(lines.slice(2),['avoid 0','avoid 1'])
  assert.equal(stopped,0)
  const active={...p,reducedMotion:true,cursorCoat:'black',cursorYarn:true}
  c.update({...active,cursorFeedback:false},false)
  assert.equal(lines.at(-1),'config black 1 0 1 0 -1')
  c.update(active,false)
  assert.equal(lines.at(-1),'config black 1 1 1 1 -1')
  c.update({...active,cursorYarn:false},false)
  assert.equal(lines.at(-1),'config black 1 1 1 0 -1')
  for(const k of ['paused','privacy','blocked','cursorEffect']){
    c.update(p,false);c.update({...p,[k]:k!=='cursorEffect'},k==='blocked')
  }
  assert.equal(stopped,4)
})

test('typing cat and cursor visibility persist independently, including both off', () => {
  const {preferences, normalize} = require('../desktop/model.cjs')
  for (const typingCat of [false,true]) for (const cursorEffect of [false,true]) {
    const p = preferences({typingCat,cursorEffect,cursorCoat:'orange',cat:'cinder'})
    assert.deepEqual([p.typingCat,p.cursorEffect,p.cursorCoat],[typingCat,cursorEffect,'orange'])
    assert.deepEqual(preferences(JSON.parse(JSON.stringify(p))),p)
  }
  assert.equal(preferences({cat:'maple'}).cursorCoat,'orange')
  assert.equal(preferences({cat:'cinder'}).cursorCoat,'black')
  assert.equal(normalize('typingCat','false'),undefined)
  assert.equal(normalize('cursorCoat','custom'),undefined)
})

test('cursor-only scale, foreground apps and studio bounds survive helper restart',()=>{
  const {normalize,preferences}=require('../desktop/model.cjs')
  const p=preferences({cursorEffect:true,typingCat:true,scale:90,cursorSize:147,
    cursorApps:['/Applications/测试 软件.app','/Applications/测试 软件.app','no',false]})
  assert.equal(normalize('cursorSize',0),50)
  assert.equal(normalize('cursorSize',170),160)
  assert.deepEqual([p.cursorSize,p.scale,p.cursorApps,p.quietApps],[147,90,['/Applications/测试 软件.app'],[]])
  const lines=[]
  const c=createNativeCursor('/test',()=>Object.assign(new EventEmitter(),{
    stdin:Object.assign(new EventEmitter(),{writable:true,end(){},write(v){lines.push(v.trim())}}),
    kill(){}
  }))
  c.studio({x:-500,y:-130,width:865,height:600})
  c.update(p,false)
  const decode=s=>JSON.parse(Buffer.from(s.slice(8),'base64').toString('utf8'))
  assert.deepEqual(decode(lines[0]),p.cursorApps)
  assert.deepEqual(lines.slice(1,3),['studio -500 -130 865 600','size 147'])
  const init=lines.slice()
  c.update(p,false)
  assert.deepEqual(lines,init)
  c.stop()
  c.update(p,false)
  assert.deepEqual(lines.slice(init.length),init)
  c.studio(null)
  c.update({...p,cursorSize:100,cursorApps:[]},false)
  assert.equal(lines.at(-3),'studio off')
  assert.deepEqual(decode(lines.at(-2)),[])
  assert.equal(lines.at(-1),'size 100')
  c.stop()
})

test('independent serving tokens survive settings changes without accidental refills',()=>{
  const lines=[]
  const native=createNativeCursor('test',()=>Object.assign(new EventEmitter(),{
    stdin:Object.assign(new EventEmitter(),{writable:true,end(){},write(v){lines.push(v.trim())}}),
    kill(){}
  }))
  const prefs={cursorEffect:true,cursorCoat:'black',cursorWater:2,cursorFood:1}
  native.update(prefs,false)
  native.update({...prefs,cursorSize:110},false)
  native.update({...prefs,cursorFood:2},false)
  native.update({...prefs,cursorFood:3},false)
  native.update({...prefs,cursorFood:0,cursorWater:0},false)
  assert.deepEqual(lines.filter(l=>l.startsWith('bowls ')),['bowls 2 1','bowls 2 2','bowls 2 3','bowls 0 0'])
  native.stop()
})

test('desktop meal switch controls both servings and restores older profiles',()=>{
  const {preferences}=require('../desktop/model.cjs')
  assert.equal(preferences({}).cursorMeals,false)
  const legacy=preferences({cursorWater:1,cursorFood:9})
  assert.equal(legacy.cursorMeals,true)
  const lines=[]
  const native=createNativeCursor('/test',()=>Object.assign(new EventEmitter(),{
    stdin:Object.assign(new EventEmitter(),{writable:true,write(v){lines.push(v.trim())}})
  }))
  const update=cursorMeals=>native.update(preferences({cursorEffect:true,cursorMeals}),false)
  update(false)
  update(true)
  update(false)
  native.update({...legacy,cursorEffect:true},false)
  assert.deepEqual(lines.filter(x=>x.startsWith('bowls ')),['bowls 2 2','bowls 0 0','bowls 1 9'])
})
