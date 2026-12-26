const test=require('node:test'),assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const sk=require('../ui/cursor-skins.js')
const {createNativeCursor}=require('../desktop/native-cursor.cjs')
const {preferences}=require('../desktop/model.cjs')
const demo={name:'云朵',base:'black',format:sk.format,marking:'patch',colors:{fur:'#eaeaea'}}
test('data-only cursor skins, shape indices, partial overrides, persistence and capacity',()=>{
  assert.equal(new Set(sk.presets.map(it=>sk.token(it.skin))).size,9)
  for(const it of sk.presets)assert.deepEqual(sk.normalize(it.skin),it.skin)
  for(const patch of [{base:'missing'},{name:' '},{name:'a'.repeat(25)},{ears:'x'},{bones:[]},{exec:'x'},{texture:'https://example.org'},{colors:{nose:'transparent'}},{colors:{body:'#AABBCC'}},JSON.parse('{"__proto__":{}}')]){
    assert.throws(()=>sk.normalize({...demo,...patch}))
  }
  const {id,list}=sk.add([],demo)
  assert.equal(list[0].colors.fur,'#EAEAEA')
  assert.equal(sk.add(list,demo).list.length,1)
  assert.equal(preferences({cursorCoat:id,cursorSkins:list}).cursorCoat,id)
  assert.equal(preferences({cursorCoat:id,cursorSkins:[]}).cursorCoat,'cloud')
  let many=[]
  for(let n=0;n<12;n++)many=sk.add(many,{...demo,colors:{eye:'#'+String(n).padStart(6,'0')}}).list
  assert.throws(()=>sk.add(many,demo))
})
test('native cursor switches 9 presets and a custom skin in place',()=>{
 const lines=[]
 const c=createNativeCursor('/fixture',()=>Object.assign(new EventEmitter(),{
    stdin:Object.assign(new EventEmitter(),{writable:true,end(){},write(v){lines.push(v.trim())}}),kill(){}
 }))
 const {list}=sk.add([],demo)
 const items=sk.items(list)
 for(const it of items){
    const p={cursorEffect:true,cursorCoat:it.id,cursorSkins:list}
    c.update(p,false); c.update(p,false)
    assert.equal(lines.at(-1),'config '+sk.renderKey(it.id,list)+' 0 1 0 0 -1')
 }
 assert.equal(lines.length,items.length)
 c.stop()
})
test('cloud as default, older templates import, independent toys, legacy settings',()=>{
 assert.deepEqual(sk.presets.slice(0,2).map(s=>s.id),['black','orange'])
 assert.equal(preferences({}).cursorCoat,'cloud')
 assert.equal(preferences({cursorCoat:'dog'}).cursorCoat,'dog')
 for(const base of ['hamster','rabbit','blue','silver']){
   assert.equal(sk.get(base).id,'cloud')
   assert.equal(sk.normalize({...demo,base}).base,base)
 }
 for(const it of sk.presets)assert.equal(it.skin.toy,['dog','golden','pug','dachshund'].includes(it.id)?'bounce':'yarn')
 const a=sk.changeToy('golden',[],{},'tennis')
 const b=sk.changeToy('sesame',[],a.toys,'beach')
 const p=preferences({cursorToys:{...b.toys,cloud:'?',rabbit:'bounce'}})
 assert.deepEqual(p.cursorToys,{golden:'tennis',sesame:'beach'})
 assert.equal(sk.renderKey('golden',[],p.cursorToys),sk.wire('golden')+':2')
 assert.equal(sk.effective('sesame',[],p.cursorToys).toy,'beach')
 assert.deepEqual(sk.changeToy('sesame',[],p.cursorToys,'yarn').toys,{golden:'tennis'})
 assert.throws(()=>sk.normalize({...demo,toy:'bad'}))
 const {id,list}=sk.add([],{...demo,toy:'tennis'})
 const c=sk.changeToy(id,list,b.toys,'bounce')
 assert.equal(sk.add(c.list,sk.effective(id,c.list,c.toys)).id,id)
 assert.equal(sk.effective(id,c.list,c.toys).toy,'bounce')
 assert.equal(sk.layoutKey('orange',[],{orange:'beach'}),sk.token(sk.get('orange').skin)+':3')
})
test('portraits travel with every coat and never change motion or toy identity',()=>{
 const all=sk.add([],{...demo,avatar:'front',toy:'beach'})
 assert.equal(sk.effective('sesame').avatar,'bust')
 assert.equal(sk.effective('black').avatar,'head')
 assert.throws(()=>sk.normalize({...demo,avatar:'https://example.org/image.png'}))
 assert.throws(()=>sk.changeAvatar('missing',[],{},'front'))
 assert.deepEqual(preferences({cursorAvatars:{black:'front',cloud:7,sesame:'bust'}}).cursorAvatars,{black:'front'})
 for(const {id,skin} of sk.items(all.list))for(const avatar of sk.avatars){
   const next=sk.changeAvatar(id,all.list,{},avatar)
   const saved=preferences({cursorCoat:id,cursorSkins:next.list,cursorAvatars:next.avatars})
   const exported=sk.effective(id,saved.cursorSkins,saved.cursorToys,saved.cursorAvatars)
   assert.equal(exported.avatar,avatar)
   assert.equal(exported.toy,skin.toy)
   assert.equal(sk.renderKey(id,saved.cursorSkins),sk.renderKey(id,all.list))
   assert.deepEqual(sk.add([],exported).list[0],exported)
 }
})
