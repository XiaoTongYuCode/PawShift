// JSON is the public interface. Only the five style indices and nine RGB values plus a toy index and optional two-color palette
// enter the rasterizer. Names stay on the UI side.
const CursorSkins=(()=>{
 const format='pawshift.cursor/1'
 const options={
   ears:['point','floppy','fold','long','round','upright','retriever'],
   tail:['cat','brush','curl','whip','nub','puff','feather'],
   body:['classic','stocky','low','round'],
   muzzle:['none','dog','short','long','small'],
   marking:['plain','tabby','blaze','mask','tan','cream','bib','patch','tuxedo','points']
 }
 const fields=['fur','rim','eye','pupil','ear','inner','muzzle','nose','accent']
 const avatars=['head','bust','front']
 const toys=['yarn','bounce','tennis','beach']
 const raw=[
  ['black','黑猫','Black cat','00000','050505 414141 EAB73C 050505 050505 E88894 FFF4DC 41292A 414141'],
  ['orange','橘猫','Tabby','00001','EE8E35 B4520F FFF3D6 1D0D04 EE8E35 FFBE87 FFF4DC 612F18 C55F14'],
  ['cloud','云朵','Cloud','01007','F8EBD7 AC846D 6CC9BC 232537 754439 E88894 FFF4DC 41292A 9B5D40'],
  ['sesame','芝麻奶','Sesame Milk','01008','292930 15151D F0C44F 15141A 292930 7E747E FFF9F1 A57D7E F8F5EF','bust'],
  ['golden','金毛','Golden retriever','66110','EFB460 CA823C FFF5DF 39221A CE7D32 F8B777 FFE5B2 392825 FFE1A3'],
  ['siamese','暹罗猫','Siamese','00009','F1DCC0 C09678 7BCDF4 271B28 533A38 B17D79 FFEFDF 39262A 654543'],
  ['silver','银虎斑','Silver tabby','00001','C8D0D4 727E8A B5E784 243033 C8D0D4 DA9397 F5F4F0 4C3731 566172'],
  ['blue','英短蓝猫','British blue','00100','768598 4E5B71 F5B353 251B29 768598 CD96A2 D7DDE9 3E3545 414B60'],
  ['dog','棕狗','Puppy','11012','B97647 825036 FFF4DB 301F1B 70412F B56A42 FFE2B9 39211B EFD0A1'],
  ['pug','巴哥','Pug','22123','E3C397 AB875F FFF3D8 241B22 473534 935858 493637 201920 75554A'],
  ['dachshund','腊肠犬','Doxie','33234','422B2C 231A20 FFE6C5 231622 291D24 964E38 D58949 1C141B E39951'],
  ['hamster','金丝熊','Hamster','44345','E6A448 B36D36 FFF4DD 371E22 A05830 F3AC99 FFF4DA AC524E FFE5AA'],
  ['rabbit','灰兔','Bunny','55146','8798AC 596B80 FFF8F3 242237 8596AC F4A5AE F5F7FC AC5769 F0F4FA']
 ]
 const templates=raw.map(([id,zh,en,style,hex,avatar='head'])=>({id,zh,en,skin:{format,name:zh,base:id,avatar,toy:['1','2','3'].includes(style[3])?'bounce':'yarn',
   ...Object.fromEntries(Object.entries(options).map(([k,opts],i)=>[k,opts[+style[i]]])),
   colors:Object.fromEntries(hex.split(' ').map((c,i)=>[fields[i],'#'+c]))}}))
 const presets=templates.filter(it=>!['rabbit','hamster','silver','blue'].includes(it.id))
 function keys(v,allowed,place){
   if(!v||typeof v!=='object'||Array.isArray(v))throw Error(place+' · 需要 JSON 对象')
   for(const k of Object.keys(v))if(!allowed.includes(k))throw Error(place+' · 未知字段 '+k.slice(0,32))
 }
 function normalize(v){
   keys(v,['format','name','base','colors','avatar','toy','toyColors',...Object.keys(options)],'skin')
   if(v.format!==format)throw Error('format · 需要 '+format)
   if(typeof v.name!=='string'||!v.name.trim()||[...v.name].length>24||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(v.name))throw Error('name · 使用 1 到 24 个可见字符')
   const base=templates.find(it=>it.id===v.base)
   if(!base)throw Error('base · '+templates.map(x=>x.id).join(', '))
   const out={...base.skin,name:v.name.trim(),colors:{...base.skin.colors}}
   for(const [field,list] of Object.entries(options))if(Object.hasOwn(v,field)){
     if(!list.includes(v[field]))throw Error(field+' · '+list.join(', '))
     out[field]=v[field]
   }
   if(Object.hasOwn(v,'avatar')){
     if(!avatars.includes(v.avatar))throw Error('avatar · '+avatars.join(', '))
     out.avatar=v.avatar
   }
   if(Object.hasOwn(v,'toy')){
     if(!toys.includes(v.toy))throw Error('toy · '+toys.join(', '))
     out.toy=v.toy
   }
   if(Object.hasOwn(v,'toyColors')){
     const pair=v.toyColors
     const color=x=>typeof x==='string'&&/^#[0-9a-fA-F]{6}$/.test(x)
     if(!Array.isArray(pair)||pair.length!==2||!color(pair[0])||!color(pair[1]))
       throw Error('toyColors · ["#RRGGBB", "#RRGGBB"]')
     out.toyColors=pair.map(c=>c.toUpperCase())
   }
   if(Object.hasOwn(v,'colors')){
     keys(v.colors,fields,'colors')
     for(const [field,color] of Object.entries(v.colors)){
       if(typeof color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(color))throw Error('colors.'+field+' · #RRGGBB')
       out.colors[field]=color.toUpperCase()
     }
   }
   return out
 }
 function token(v){
   const s=normalize(v)
   return 'v1'+Object.entries(options).map(([key,list])=>list.indexOf(s[key])).join('')+fields.map(k=>s.colors[k].slice(1)).join('')
 }
 function collection(list=[]){
   const seen=new Set(),out=[]
   for(const item of Array.isArray(list)?list.slice(0,12):[])try{
      const skin=normalize(item),id='user-'+token(skin)
      if(!seen.has(id)){out.push({id,skin,zh:skin.name,en:skin.name});seen.add(id)}
   }catch{}
   return out
 }
 function items(list){return [...presets,...collection(list)]}
 function get(id,list){return items(list).find(it=>it.id===id)||presets.find(it=>it.id==='cloud')}
 function wire(id,list){
    if(id==='black'||id==='orange')return id
    return token(get(id,list).skin)
 }
 function add(list,v){
   const skin=normalize(v),id='user-'+token(skin),others=collection(list).filter(i=>i.id!==id)
   if(others.length>=12)throw Error('最多保存 12 个自制皮肤 · 12 skins maximum')
   return {id,list:[skin,...others.map(it=>it.skin)]}
 }
 // Built-ins keep sparse preferences. User skins carry their own selections.
 // Changing the portrait or toy leaves the rig identifier intact.
 function overrides(field,allowed,map){
   return Object.fromEntries(presets.filter(it=>allowed.includes(map?.[it.id])&&map[it.id]!==it.skin[field]).map(it=>[it.id,map[it.id]]))
 }
 const toyMap=map=>overrides('toy',toys,map)
 const avatarMap=map=>overrides('avatar',avatars,map)
 function effective(id,list,map,portraits){
   const it=get(id,list)
   return {...it.skin,toy:toyMap(map)[it.id]||it.skin.toy,avatar:avatarMap(portraits)[it.id]||it.skin.avatar}
 }
 function changeStyle(id,list,map,field,value,allowed){
   if(!allowed.includes(value)||id!==get(id,list).id)throw Error('Invalid '+field+' or skin')
   const custom=id.startsWith('user-')
   return {
     list:custom?collection(list).map(it=>it.id===id?{...it.skin,[field]:value}:it.skin):list,
     [field+'s']:overrides(field,allowed,custom?map:{...map,[id]:value})
   }
 }
 const changeToy=(id,list,map,toy)=>changeStyle(id,list,map,'toy',toy,toys)
 const changeAvatar=(id,list,map,avatar)=>changeStyle(id,list,map,'avatar',avatar,avatars)
 function renderKey(id,list,map){
   const skin=effective(id,list,map),type=toys.indexOf(skin.toy)
   if(skin.toyColors)return token(skin)+':'+type+':'+skin.toyColors.map(c=>c.slice(1)).join('')
   return type===0 ? wire(id,list) : token(skin)+':'+type
 }
 function layoutKey(id,list,map){
   const key=renderKey(id,list,map)
   return key==='black'?0:key==='orange'?1:key
 }
 return {format,presets,templates,options,fields,normalize,token,collection,items,get,wire,add,avatars,avatarMap,changeAvatar,toys,toyMap,effective,changeToy,renderKey,layoutKey}
})()
if(typeof module!=='undefined')module.exports=CursorSkins
