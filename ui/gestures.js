// One strip per mounted mouse playground. Each gesture is a local demonstration.
const PawGestures = (() => {
  const choices = [
    ['left','左键','Left click',470], ['right','右键','Right click',470],
    ['both','中键','Middle click',560], ['drag','推球','Push ball',3900],
    ['load','加载','Load',4000],
    ['scroll','滚动','Scroll',680], ['meow','音量','Volume',1120],
    ['gentle','轻摇','Gentle shake',2600], ['hard','快摇','Hard shake',3600],
    ['move','移动','Move',1600], ['drink','喝水','Drink',8200],
    ['eat','吃饭','Eat',8600], ['sniff','闻闻','Sniff',6400], ['beg','空碗撒娇','Beg',8300],
    ['curl','蜷成一团','Curl up',6000], ['loaf','揣手睡','Loaf',6000],
    ['side','侧躺睡','Side nap',6000], ['belly','翻肚睡','Belly up',6000]
  ]
  function mount(rail, image, run) {
    let timer, start, pulled=false, color, language
    const items=choices.map(([id,zh,en,ms])=>{
      const b=document.createElement('button')
      b.type='button'
      b.dataset.play=id
      const icon=new Image()
      icon.alt=''
      icon.draggable=false
      b.append(icon,document.createElement('span'))
      rail.append(b)
      b.onclick=e=>{
        if (e.detail && pulled) {pulled=false;return}
        const sameLoad=id==='load'&&b.classList.contains('chosen')
        run(id)
        select(sameLoad ? '' : id,ms)
        if (b.offsetLeft < rail.scrollLeft+12 || b.offsetLeft+b.offsetWidth>rail.scrollLeft+rail.clientWidth-12)
          center(b)
      }
      return b
    })
    function select(id,ms){
      clearTimeout(timer);timer=null
      for(const b of items)b.classList.toggle('chosen',b.dataset.play===id)
      if(ms)timer=setTimeout(()=>select(''),ms)
    }
    function center(b) {
      const calm=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('reduce-motion')
      rail.scrollTo({left:b.offsetLeft+(b.offsetWidth-rail.clientWidth)/2,behavior:calm?'instant':'smooth'})
    }
    function refresh(coat,lang){
      if(language===lang && color===coat)return
      rail.setAttribute('aria-label',lang==='zh'?'鼠标伙伴动作':'Cursor gestures')
      for (const [n,b] of items.entries()) {
        const [id,zh,en]=choices[n]
        b.lastElementChild.textContent=lang==='zh'?zh:en
        if(id==='gentle')b.title=lang==='zh'?'沿同一方向小幅来回晃动两下':'Wiggle twice in short strokes along the same line'
        if(id==='hard')b.title=lang==='zh'?'带伙伴在 2 秒内朝同一方向转满三圈（1080°）':'Lead your companion through three full turns (1080°) in one direction within 2 seconds'
        if(color!==coat)SkinPicker.image(b.firstElementChild,coat,id)
      }
      color=coat
      language=lang
    }
    rail.onwheel=e=>{
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
      e.preventDefault()
      rail.scrollLeft+=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?rail.clientWidth:1)
    }
    rail.onpointerdown=e=>{
      pulled=false
      if(e.pointerType!=='mouse'||e.button!==0)return
      start=[e.clientX,rail.scrollLeft]
    }
    rail.onpointermove=e=>{
      if(!start||!(e.buttons&1))return
      const distance=start[0]-e.clientX
      if(!pulled&&Math.abs(distance)<5)return
      if(!pulled)rail.setPointerCapture(e.pointerId)
      pulled=true
      rail.classList.add('scrubbing')
      rail.scrollLeft=start[1]+distance
    }
    rail.onpointerup=rail.onpointercancel=rail.onlostpointercapture=()=>{
      start=null
      rail.classList.remove('scrubbing')
    }
    rail.onkeydown=e=>{
      const n=items.indexOf(e.target)
      const target={ArrowRight:Math.min(items.length-1,n+1),ArrowLeft:Math.max(0,n-1),Home:0,End:items.length-1}[e.key]
      if(target===undefined)return
      e.preventDefault()
      const b=items[target];b.focus({preventScroll:true});center(b)
    }
    return {refresh,select,get manual(){return !!timer}}
  }
  return {mount}
})()
