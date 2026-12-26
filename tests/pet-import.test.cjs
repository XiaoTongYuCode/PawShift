const test=require('node:test'), assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {randomUUID}=require('node:crypto')
const sk=require('../ui/cursor-skins.js')
const creator=require('../ui/pet-creator.js')
const inbox=require('../desktop/pet-inbox.cjs')
const pal={format:sk.format,name:'杏子',base:'golden',toy:'tennis',toyColors:['#39bba6','#FFF1CB']}
test('two toy colors travel with the pet without changing its rig identifier',()=>{
 const {id,list}=sk.add([],pal)
 assert.equal(id,'user-'+sk.token({...pal,toy:'beach'}))
 assert.deepEqual(list[0].toyColors,['#39BBA6','#FFF1CB'])
 for(const [n,toy] of sk.toys.entries()){
   const next=sk.changeToy(id,list,{},toy)
   assert.equal(sk.renderKey(id,next.list),sk.token(pal)+':'+n+':39BBA6FFF1CB')
   assert.deepEqual(sk.effective(id,next.list).toyColors,list[0].toyColors)
 }
 for(const toyColors of [[],null,'red',['#aaaaaa'],['#111111','red'],['#eeeeee',3],['#112233','#445566','#778899'],['#000000','url(xx)']])
   assert.throws(()=>sk.normalize({...pal,toyColors}),/toyColors/)
})
test('bilingual prompt includes each supported enum and sanitized current style, plus a single helper call',()=>{
 for(const lang of ['en','zh']){
   const prompt=creator.prompt({...pal,name:'UNTRUSTED $()'},lang,'/Users/user/My $Lab/import-pet.sh','/Users/user')
   assert(!prompt.includes('UNTRUSTED')&&!prompt.includes('/Users/user'))
   for(const value of [...sk.fields,...Object.values(sk.options).flat(),...sk.toys,...sk.avatars,...sk.templates.map(it=>it.id)])assert(prompt.includes(value))
   const example=JSON.parse(prompt.split('\n').find(l=>l.startsWith('{')))
   assert.deepEqual(sk.normalize(example),{...sk.normalize(pal),name:example.name})
   assert.deepEqual(prompt.split('\n').filter(l=>l.startsWith('/bin/sh')),['/bin/sh "$HOME/My \\$Lab/import-pet.sh" "./pet.pawcursor.json"'])
 }
})
test('cold start and live receipt handling, strict size, UTF-8 and data-only validation',{skip:process.platform!=='darwin'},async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'pawshift-jobs-'))
 const dir=path.join(root,'PetInbox')
 fs.mkdirSync(dir)
 function queue(text){
   const key=path.join(dir,randomUUID())
   fs.writeFileSync(key+'.tmp',text)
   fs.renameSync(key+'.tmp',key+'.pawcursor.json')
   return key+'.result.json'
 }
 const queued=queue(JSON.stringify(pal))
 const target=path.join(dir,'other.json')
 fs.writeFileSync(target,JSON.stringify({...pal,name:'Other'}))
 const link=path.join(dir,randomUUID()+'.pawcursor.json')
 fs.symlinkSync(target,link)
 const imported=[]
 const stop=inbox.watch(root,v=>{const skin=sk.normalize(v);imported.push(skin);return skin})
 t.after(()=>{stop();fs.rmSync(root,{recursive:true,force:true})})
 const result=file=>JSON.parse(fs.readFileSync(file))
 assert.deepEqual(result(queued),{ok:true,skin:sk.normalize(pal)})
 const invalid=[queue('no JSON'),queue(' '.repeat(8193)),queue(Buffer.from([0xff])),queue(JSON.stringify({...pal,script:'foo'}))]
 const valid=queue('\ufeff'+JSON.stringify({...pal,name:'榛子'}))
 for(let n=0;n<100&&!fs.existsSync(valid);n++)await new Promise(r=>setTimeout(r,30))
 for(const file of invalid)assert.equal(result(file).ok,false)
 assert.equal(result(valid).ok,true)
 assert.deepEqual(imported.map(v=>v.name),['杏子','榛子'])
 assert(fs.existsSync(link)&&fs.existsSync(target))
})
