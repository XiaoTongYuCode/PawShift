// The prompt includes only validated choices and colors. Names are free text and
// intentionally excluded. No photo, profile, or conversation goes to a service.
const PetCreator=(()=>{
  const skins=typeof module==='undefined'?CursorSkins:require('./cursor-skins.js')
  const previewHelper='/Applications/PawShift.app/Contents/Resources/import-pet.sh'
  function prompt(skin,lang,path=previewHelper,home='',ticket=''){
    const zh=lang==='zh'
    const tx=(a,b)=>zh?a:b
    const example={...skins.normalize(skin),name:tx('新伙伴','New pal')}
    const names={
      ears:'尖耳 垂耳 折耳 长垂耳 圆耳 兔耳 金毛耳',
      tail:'长尾 蓬尾 卷尾 细尾 短尾 团尾 羽尾',
      body:'标准 敦实 低腹 圆身',
      muzzle:'猫脸 犬吻 短吻 长吻 小鼻头',
      marking:'纯色 虎斑 额斑 眼罩 眉斑 脸颊 下颌 单眼斑 白胸白爪 重点色',
      avatar:'斜侧头像 半身头像 正面头像',
      toy:'毛线球 弹力球 网球 沙滩球',
      colors:'毛色 轮廓 眼圈 瞳孔 外耳 内耳 吻部 鼻头 花纹'
    }
    const fields={...skins.options,colors:skins.fields,avatar:skins.avatars,toy:skins.toys}
    function values(key,items){
      const labels=names[key].split(' ')
      return key+' · '+items.map((v,i)=>zh?v+'('+labels[i]+')':v).join(', ')
    }
    const local=!!home && path.startsWith(home+'/')
    const escaped=(local?path.slice(home.length):path).replace(/["\\$\x60]/g,c=>'\\'+c)
    const command='/bin/sh "'+(local?'$HOME':'')+escaped+'" "./pet.pawcursor.json"'+(ticket?' '+ticket:'')
    return [
      tx('请帮我在这台 Mac 上为 PawShift 设计并自动导入一只鼠标伙伴。','Design and automatically import a cursor companion into PawShift on this Mac.'),
      tx('如果我还没描述，先问我一句「想养一只什么样的宠物？可以描述或发参考图，也可以说说名字、外形、配色和想给它玩的球。」等我回答再制作。已有描述就直接做，没指定的细节请搭配。','If I have not described it yet, first ask what pet I want. Invite a description or picture, name, shape, colors and favorite toy. Wait for my answer. Otherwise start now and choose any missing details.'),
      '',
      tx('在独立工作目录保存 UTF-8 文件 pet.pawcursor.json，最多 8192 字节。使用下列 JSON 字段，沿用 PawShift 的固定骨骼与动作。用最接近的部件表达创意，并说明取舍。','Save pet.pawcursor.json in a fresh working directory as UTF-8, maximum 8192 bytes. Use the JSON fields below. Keep the fixed skeleton and motion. Choose the closest parts and mention any approximation.'),
      tx('必填 format 为 pawshift.cursor/1，name 为 1 到 24 个可见字符，base 任选一个模板。其余字段可自由组合，省略时继承模板。','Require format pawshift.cursor/1, name of 1–24 visible characters and one base. Mix and match optional overrides. Omitted fields inherit from the base.'),
      'base · '+skins.templates.map(t=>t.id+'('+(zh?t.zh:t.en)+')').join(', '),
      ...Object.entries(fields).map(([k,v])=>values(k,v)),
      tx('colors 是颜色对象，每项为 #RRGGBB。注意眼睛、毛色和花纹的对比。toyColors 可用两个 #RRGGBB 指定球的主色和线纹、星星或拼色，例如 ["#57BEAA","#FFF4D7"]。','colors is an object of #RRGGBB values. Keep the eyes and markings legible. Optional toyColors is a pair of #RRGGBB values for the ball and its yarn lines, star, seams or panels, e.g. ["#57BEAA","#FFF4D7"].'),
      tx('当前外观示例，可按描述更换模板或重配全部字段。相同造型和毛色会更新已有的自制伙伴。','Current appearance as a starting point. Change base or redesign any field. Matching body and color values update an existing custom pet.'),
      JSON.stringify(example),
      '',
      tx('在文件所在目录执行下面的本机导入命令，让 PawShift 校验、保存并选中。','Run this local command in that directory to validate, save and select the pet in PawShift.'),
      command,
      tx('以返回的 ok:true 为成功。字段报错时请修正后重试。若等待中，请查看提示的回执。保留已有伙伴和开关。最后告诉我导入结果并给出 JSON 文件。若当前工具无法执行命令，请交付文件，提示我在「鼠标伙伴 → 外观 → ＋」导入。','Confirm ok:true. Fix field errors and retry. For a queued job check its receipt. Preserve existing pets and switches. Report the verified result and give me the JSON file. If local execution is unavailable, provide the file for Cursor companion → Appearance → +.')
    ].join('\n')
  }
  function row(lang,copy){
    const tx=(a,b)=>lang==='zh'?a:b
    const el=document.createElement('div'),label=document.createElement('span'),detail=document.createElement('small')
    el.className='row pet-creator'
    label.className='key'
    label.textContent=tx('自定义宠物','Custom pet')
    const message=tx('使用你的 AI 来自定义宠物','Design a pet with your AI')
    detail.textContent=message
    detail.setAttribute('role','status')
    label.append(detail)
    const btn=document.createElement('button'),text=document.createElement('span')
    btn.type='button'
    btn.className='copy-pet'
    btn.dataset.focus='copy-pet'
    btn.title=tx('复制提示词，粘贴到 Codex 或 Claude Code 等工具','Copy the prompt for Codex, Claude Code or another AI')
    btn.setAttribute('aria-label',tx('复制自定义宠物提示词','Copy custom pet prompt'))
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),icon=document.createElementNS(ns,'path')
    svg.setAttribute('viewBox','0 0 24 24')
    svg.setAttribute('aria-hidden','true')
    svg.append(icon)
    btn.append(svg,text)
    el.append(label,btn)
    let reset
    function show(ok=false,error=false){
      icon.setAttribute('d',ok?'M5 12.5 9.5 17 19 7':'M15 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h1 M10 7h9a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z')
      btn.classList.toggle('copied',ok)
      text.textContent=ok?tx('已复制','Copied'):tx('复制','Copy')
      detail.textContent=ok?tx('粘贴给你的 AI，描述想要的宠物','Paste into your AI to start'):error?tx('复制失败，请重试或手动复制','Copy failed. Try again or copy manually.'):message
    }
    show()
    btn.onclick=async()=>{
      clearTimeout(reset)
      try{if(!(await copy()))throw Error();show(true)}catch{show(false,true)}
      reset=setTimeout(()=>show(),3200)
    }
    return el
  }
  return {prompt,row}
})()
if(typeof module!=='undefined')module.exports=PetCreator
