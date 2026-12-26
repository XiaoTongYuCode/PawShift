// Both workbenches use the same skin records and the same native pose thumbnails.
const SkinPicker=(()=>{
 const cache=new Map()
 let queue=Promise.resolve()
 function pictures(token){
   if(!cache.has(token)){
     const task=queue.then(async()=>{
       if(window.desk?.skinIcons)return window.desk.skinIcons(token)
       const res=await fetch('/icons/'+token,{headers:{'X-PawShift-Skin':'1'}})
       if(!res.ok)throw Error('Preview unavailable')
       return res.json()
     })
     queue=task.catch(()=>cache.delete(token))
     cache.set(token,task)
     if(cache.size>16)cache.delete(cache.keys().next().value)
   }
   return cache.get(token)
 }
 function image(el,id,pose){
   el.dataset.skin=id
   if(!id.startsWith('user-')){
     const key=id+(pose==='head'?'-head':'-icon-'+pose)
     el.src=window.desk?'poses/'+key+'.png':assets[key]
     return
   }
   pictures(id.slice(5)).then(data=>{
     if(el.dataset.skin===id && data?.[pose])el.src=data[pose]
   }).catch(()=>{if(el.dataset.skin===id)el.removeAttribute('src')})
 }
 let offset=0,lastSelected,observer
 function scrollRail(rail,chosen,id,restoreFocus){
   observer?.disconnect()
   const reveal=lastSelected!==id
   lastSelected=id
   const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('reduce-motion')||document.body.classList.contains('reduce-motion')
   function edges(){
     if(!rail.isConnected)return
     offset=rail.scrollLeft
     rail.classList.toggle('fade-start',offset>1)
     rail.classList.toggle('fade-end',rail.scrollWidth-rail.clientWidth-offset>1)
   }
   function show(item,smooth){
     const dx=item.getBoundingClientRect().left-rail.getBoundingClientRect().left
     const gap=32
     if(dx<gap||dx+item.offsetWidth>rail.clientWidth-gap){
       const left=rail.scrollLeft+dx+(item.offsetWidth-rail.clientWidth)/2
       rail.scrollTo({left,behavior:smooth&&!calm()?'smooth':'instant'})
     }
   }
   rail.scrollLeft=offset
   edges()
   if(reveal)show(chosen,!!offset||id!==CursorSkins.presets[0].id)
   if(restoreFocus)chosen.focus({preventScroll:true})
   let width=rail.clientWidth
   observer=new ResizeObserver(()=>{
     if(width!==rail.clientWidth){width=rail.clientWidth;show(chosen,false)}
     edges()
   })
   observer.observe(rail)
   rail.onscroll=edges
   rail.addEventListener('wheel',e=>{
     if(e.metaKey||e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
     const factor=e.deltaMode===1?20:e.deltaMode===2?rail.clientWidth:1
     if(rail.scrollWidth<=rail.clientWidth)return
     e.preventDefault()
     rail.scrollLeft+=e.deltaY*factor
   },{passive:false})
   let start,pulled=false
   rail.onpointerdown=e=>{
     pulled=false
     if(e.pointerType==='mouse'&&e.button===0)start=[e.clientX,rail.scrollLeft]
   }
   rail.onpointermove=e=>{
     if(!start||!(e.buttons&1))return
     const d=e.clientX-start[0]
     if(!pulled&&Math.abs(d)<5)return
     if(!pulled){rail.setPointerCapture(e.pointerId);rail.classList.add('grabbing')}
     pulled=true;rail.scrollLeft=start[1]-d
   }
   rail.onpointerup=rail.onpointercancel=rail.onlostpointercapture=()=>{start=null;rail.classList.remove('grabbing')}
   rail.addEventListener('click',e=>{
     if(pulled&&e.detail){e.stopImmediatePropagation();e.preventDefault();pulled=false}
   },true)
   rail.onkeydown=e=>{
     const all=Array.from(rail.children)
     let idx=all.indexOf(e.target)
     if(idx<0)return
     if(e.key==='ArrowRight')idx++
     else if(e.key==='ArrowLeft')idx--
     else if(e.key==='Home')idx=0
     else if(e.key==='End')idx=all.length-1
     else return
     e.preventDefault();e.stopPropagation()
     all[Math.max(0,Math.min(idx,all.length-1))].focus({preventScroll:true})
   }
   rail.onfocusin=e=>{if(e.target.matches(':focus-visible'))show(e.target,true)}
 }
 function mount(root,id,list,lang,act,portraits){
   const items=CursorSkins.items(list)
   const overrides=CursorSkins.avatarMap(portraits)
   const portrait=it=>overrides[it.id]||it.skin.avatar
   const key=JSON.stringify([id,lang,items.map(i=>[i.id,i.zh,portrait(i)])])
   if(root.__key===key)return
   root.__key=key
   const tx=(zh,en)=>lang==='zh'?zh:en
   const create=(tag,css,text)=>{
     const el=document.createElement(tag)
     el.className=css
     if(text)el.textContent=text
     return el
   }
   const title=create('div','skin-title'),grid=create('div','skin-grid'),msg=create('div','skin-error')
   const old=root.querySelector('.skin-grid')
   const focus=old?.contains(document.activeElement)
   root.replaceChildren(title,grid,msg)
   root.classList.add('cursor-picker')
   msg.setAttribute('role','alert')
   const fail=e=>msg.textContent=e.message||String(e)
   function button(cls,text,handler){
     const b=create('button',cls,text)
     b.type='button'
     b.onclick=async e=>{
       e.stopPropagation()
       msg.textContent=''
       try{await handler(b)}catch(e){fail(e)}
     }
     return b
   }
   const label=tx('外观','Appearance')
   title.append(create('strong','',label))
   grid.setAttribute('role','group')
   grid.setAttribute('aria-label',label)
   if(id.startsWith('user-')){
     title.append(button('skin-remove',tx('移除','Remove'),b=>{
       if(b.dataset.sure==='1')return act('remove',id)
       b.dataset.sure='1';b.textContent=tx('确认移除','Confirm')
       setTimeout(()=>{b.dataset.sure='';b.textContent=tx('移除','Remove')},3200)
     }))
   }
   function tool(cls,name,d,action){
     const b=button(cls,'',action)
     b.title=name;b.setAttribute('aria-label',name)
     const ns='http://www.w3.org/2000/svg'
     const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
     svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
     path.setAttribute('d',d);svg.append(path);b.append(svg);title.append(b);return b
   }
   const edit=tool('skin-avatar',tx('自定义头像','Customize portrait'),
     'M8 6l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',()=>showPortraits(!choices.hidden))
   edit.dataset.focus='edit-avatar'
   edit.setAttribute('aria-expanded','false')
   const choices=create('div','avatar-options')
   choices.setAttribute('role','group')
   choices.setAttribute('aria-label',edit.title)
   choices.hidden=true
   root.insertBefore(choices,msg)
   function showPortraits(close){
     choices.hidden=close
     grid.hidden=!close
     edit.setAttribute('aria-expanded',String(!close))
     if(close){
       edit.focus({preventScroll:true})
       return
     }
     if(!choices.childElementCount){
       const current=portrait(items.find(it=>it.id===id))
       const names={head:tx('斜侧','Angle'),bust:tx('半身','Bust'),front:tx('正面','Front')}
       for(const avatar of CursorSkins.avatars){
         const b=button('avatar-option','',()=>{
           showPortraits(true)
           if(avatar!==current)return act('avatar',{id,avatar})
         })
         b.dataset.avatar=avatar
         b.setAttribute('aria-pressed',String(avatar===current))
         const face=new Image()
         face.draggable=false;face.alt=''
         image(face,id,avatar)
         b.append(face,create('span','',names[avatar]))
         choices.append(b)
       }
     }
     choices.querySelector('[aria-pressed=true]').focus({preventScroll:true})
   }
   root.onkeydown=e=>{
     if(!choices.hidden&&e.key==='Escape'){e.stopPropagation();e.preventDefault();showPortraits(true)}
   }
   tool('skin-save',tx('导出当前外观为 JSON','Export JSON'),'M12 15V3M7.5 7.5 12 3l4.5 4.5M5 11H4v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8h-1',()=>act('export',id))
   tool('skin-add',tx('导入鼠标伙伴 JSON','Import cursor skin JSON'),'M12 4v16M4 12h16',()=>file.click())
   const file=create('input','skin-file')
   file.type='file';file.accept='.json,application/json';file.hidden=true
   file.onchange=async()=>{
     const f=file.files[0];file.value=''
     if(!f)return
     try{
       if(f.size>8192)throw Error(tx('皮肤文件需在 8 KB 以内','Maximum file size is 8 KB'))
       const skin=CursorSkins.normalize(JSON.parse(await f.text()))
       CursorSkins.add(list,skin)
       await act('add',skin)
     }catch(e){
       fail(e instanceof SyntaxError?Error(tx('请使用有效的 JSON 文件','Choose a valid JSON file')):e)
     }
   }
   root.append(file)
   let selected
   for(const it of items){
     const b=button('skin-tile','',()=>act('choose',it.id))
     b.dataset.focus='coat-'+it.id;b.dataset.type='m';b.dataset.look=it.id
     b.setAttribute('aria-pressed',String(it.id===id))
     if(it.id===id)selected=b
     const face=new Image()
     face.alt='';face.draggable=false
     image(face,it.id,portrait(it))
     b.title=tx(it.zh,it.en)
     b.setAttribute('aria-label',b.title)
     b.append(face)
     grid.append(b)
   }
   scrollRail(grid,selected,id,focus)
 }
 // A custom palette stays with this pet when changing its toy. Draw the same
 // markings in the chooser as on the rolling toy, including the white rim.
 function toyIcon(toy,[base,detail]){
   const ivory='#FFF8E3'
   const patterns={
     yarn:'<path d="M12 3Q31 10 50 35M6 11Q31 20 46 43M2 20Q16 22 40 51M-1 28Q17 32 34 54M35 0Q35 14 49 24M0 37Q15 39 24 55" fill="none" stroke="'+detail+'" stroke-width="3"/>',
     bounce:'<path d="M-3 23Q23 0 52 6M4 51Q35 30 60 35" fill="none" stroke="'+ivory+'" stroke-width="3"/><path d="m28 15 3 7 8 1-6 6 1 8-7-4-7 4 2-9-6-6 9-1z" fill="'+detail+'"/>',
     tennis:'<path d="M8 -1Q24 27 54 21M44 56Q22 29 2 36" fill="none" stroke="'+detail+'" stroke-width="3.5"/>',
     beach:'<path fill="'+base+'" d="M21 18Q33 20 55 9V38Q36 20 21 18M21 18Q17 5 24 -4H-4V4Q10 7 21 18"/><path fill="'+detail+'" d="M21 18Q12 36 18 54H44Q31 35 21 18"/><circle cx="21" cy="18" r="4" fill="'+ivory+'"/>'
   }
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 54"><defs><clipPath id="circle"><circle cx="27" cy="27" r="23"/></clipPath></defs><circle cx="27" cy="27" r="25" fill="#F6F6F3"/><g clip-path="url(#circle)"><path fill="'+(toy==='beach'?ivory:base)+'" d="M0 0H54V54H0Z"/>'+patterns[toy]+'<circle cx="27" cy="24" r="25" fill="none" stroke="#331103" stroke-opacity=".13" stroke-width="6"/><ellipse cx="17" cy="12" rx="5" ry="2.5" fill="white" opacity=".48" transform="rotate(-35,17,12)"/></g></svg>'
   return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 }
 function toyBar(root,id,list,map,lang,act){
   const {toy:current,toyColors}=CursorSkins.effective(id,list,map)
   const key=id+'|'+lang+'|'+(toyColors||[]).join('')
   if(root.dataset.group!==key){
     root.dataset.group=key
     root.className='toy-options'
     root.setAttribute('role','group')
     root.setAttribute('aria-label',lang==='zh'?'当前伙伴的玩具':'Toy for this companion')
     root.replaceChildren()
     const names=lang==='zh'?['毛线球','弹力球','网球','沙滩球']:['Yarn','Bouncy ball','Tennis ball','Beach ball']
     CursorSkins.toys.forEach((toy,i)=>{
       const b=document.createElement('button'),img=new Image()
       b.type='button';b.dataset.toy=toy;b.dataset.focus='toy-'+toy
       b.title=names[i];b.setAttribute('aria-label',b.title)
       img.alt='';img.draggable=false
       img.src=toyColors?toyIcon(toy,toyColors):window.desk?'poses/toy-'+toy+'.png':assets['toy-'+toy]
       b.append(img);root.append(b)
       b.onclick=e=>{
         e.stopPropagation()
         if(b.getAttribute('aria-pressed')!=='true')act('toy',{id,toy})
       }
     })
   }
   for(const b of root.children)b.setAttribute('aria-pressed',String(b.dataset.toy===current))
 }
 return {mount,image,toyBar}
})()
