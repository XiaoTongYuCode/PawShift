;(() => {
  const el = (id) => document.getElementById(id)
  const dialog = el('maker'),
    source = el('photo-source')
  const colors = {
    fur: ['毛色', 'Fur'],
    shadow: ['花纹色', 'Markings'],
    bib: ['胸毛', 'Chest'],
    accent: ['副花色','Patch'],
    eye: ['眼睛', 'Eyes'],
    nose: ['鼻尖', 'Nose']
  }
  const face = {
    eyeSize: ['眼睛大小', 'Eye size', 0.85, 1.15],
    eyeSpacing: ['眼距', 'Eye spacing', 0.85, 1.15],
    earHeight: ['耳朵高度', 'Ear height', 0.85, 1.15],
    headRoundness: ['脸颊宽度', 'Cheeks', 0.85, 1.15],
  }
  const body = {
    rumpWidth: ['后胯', 'Haunches', 0.85, 1.15],
    build: ['骨架', 'Frame', 0.85, 1.15]
  }
  const shapes = {...face, ...body}
  const percent = value => Number((value * 100).toFixed(1)) + '%'
  let portrait = true
  function setView(faceView) {
    portrait = faceView
    el('view-face').setAttribute('aria-pressed', String(faceView))
    el('view-body').setAttribute('aria-pressed', String(!faceView))
    invalidatePreview()
  }
  function setMode(photoMode) {
    el('manual-editor').hidden = photoMode
    el('photo-editor').hidden = !photoMode
    el('edit-face').setAttribute('aria-pressed', String(!photoMode))
    el('edit-photo').setAttribute('aria-pressed', String(photoMode))
    el('new-template').hidden = !!photo && photoMode
    if (!photoMode && (picks || busy)) {
      picks = cursor = null
      busy = false
      revision++
      refreshPhoto()
      status()
    }
  }
  el('view-face').onclick = () => setView(true)
  el('view-body').onclick = () => setView(false)
  el('edit-face').onclick = () => setMode(false)
  el('edit-photo').onclick = () => setMode(true)
  el('skin-details').ontoggle = () => {
    if (dialog.open && el('skin-details').open) setView(false)
  }
  let lang,
    draft,
    photo,
    picks,
    sample = 0,
    revision = 0,
    busy = false,
    savedName,
    cursor
  const tx = (zh, en) => (lang === 'zh' ? zh : en)
  let statusText = ['', '']
  const status = (zh = '', en = '') => {
    statusText = [zh, en]
    el('maker-state').textContent = tx(zh, en)
  }
  const saveReady = () => {
    el('save-skin').disabled =
      busy || Boolean(picks) || !el('skin-name').value.trim()
  }
  let previewFrame = 0
  function invalidatePreview() {
    if (previewFrame) return
    previewFrame = requestAnimationFrame(() => {
      previewFrame = 0
      if (dialog.open) paintCat()
    })
  }
  function paintCat() {
    const c = el('skin-preview').getContext('2d')
    c.reset()

    const key = '_maker-preview'
    PawArt.cats[key] = draft
    try {
      if (portrait) {
        c.translate(240, 251)
        c.scale(2.23, 2.23)
        PawArt.head(c, key)
        return
      }
      c.translate(238, 391)
      c.scale(1.06, 1.06)
      PawRig.draw(c, key, 0, 0, {
        t: 0,
        look: [0, 0],
        headYaw: 0,
        blink: 1,
        paws: [
          [-29, -3],
          [24, -3]
        ]
      })
    } finally {
      delete PawArt.cats[key]
    }
  }
  function controls() {
    el('skin-name').value = draft[lang]
    el('skin-chest').value = draft.chest || 'auto'
    el('skin-pattern').value = draft.marking || draft.pattern
    el('skin-breed').value = String(PawSkins.breeds.findIndex(b => b[1] === draft.breed[0]))
    const selected = Object.keys(PawSkins.palettes).find(id => {
      const paint=PawPhoto.colorsFor(id)
      return ['fur','shadow','bib','eye','nose','accent'].every(k=>draft[k]===paint[k])
    })
    el('skin-palette').value = selected || ''
    const accentUsed=['calico','tortie','torbie','rosette'].includes(draft.marking)
    el('color-accent').parentElement.hidden = !accentUsed
    for (const k of Object.keys(colors)) el('color-' + k).value = draft[k] || draft.light
    for (const k of Object.keys(shapes)) {
      const value = draft[k] ?? 1
      el('shape-' + k).value = value
      el('amount-' + k).value = percent(value)
    }
    invalidatePreview()
    saveReady()
  }
  function initializeControls() {
    const patterns = el('skin-pattern')
    function options(select, items) {
      select.replaceChildren(...items.map(([value,zh,en])=>new Option(tx(zh,en),value)))
    }
    options(el('skin-chest'),Object.entries(PawSkins.chestStyles).map(([key,[zh,en]])=>[key,zh,en]))
    options(patterns,Object.entries(PawSkins.coats).map(([k,[zh,en]])=>[k,zh,en]))
    options(el('skin-breed'),[[-1,'自定义','Custom'],...PawSkins.breeds.map(([zh,en],i)=>[i,zh,en])])
    options(el('skin-palette'),[['','自定义','Custom'],...Object.entries(PawSkins.palettes).map(([k,[zh,en]])=>[k,zh,en])])
    el('skin-palette').options[0].disabled = true
    el('skin-breed').options[0].disabled = true
    for (const [parent, fields] of [
      ['skin-colors', colors],
      ['face-shapes', face],
      ['skin-proportions', body]
    ]) {
      const holder = el(parent)
      holder.replaceChildren()
      for (const [key, [zh, en, min, max]] of Object.entries(fields)) {
        const label = document.createElement('label'),
          input = document.createElement('input')
        input.id = (min === undefined ? 'color-' : 'shape-') + key
        input.type = min === undefined ? 'color' : 'range'
        if (min !== undefined) {
          input.min = min
          input.max = max
          input.step = 0.005
        }
        label.append(document.createTextNode(tx(zh, en)), input)
        if (min !== undefined) {
          const amount = document.createElement('output')
          amount.id = 'amount-' + key
          amount.setAttribute('for', input.id)
          label.append(amount)
        }
        holder.append(label)
        input.oninput = () => {
          draft[key] =
            input.type === 'color' ? input.value : Number(input.value)
          if (min !== undefined) el('amount-' + key).value = percent(draft[key])
          if (min === undefined) {
            el('skin-palette').value=''
            if (key === 'fur') draft.light=draft.fur
          }
          if (key === 'shadow') delete draft.backStripe
          invalidatePreview()
        }
      }
    }
  }
  function photoBounds() {
    const k = Math.min(source.width / photo.width, source.height / photo.height)
    return {
      w: photo.width * k,
      h: photo.height * k,
      x: (source.width - photo.width * k) / 2,
      y: (source.height - photo.height * k) / 2
    }
  }
  function paintPhoto() {
    const c = source.getContext('2d')
    c.reset()
    const { x, y, w, h } = photoBounds()
    c.drawImage(photo, x, y, w, h)
    if (!picks) return
    for (const [u, v] of [...picks, ...(cursor ? [cursor] : [])]) {
      c.beginPath()
      c.arc(x + u * w, y + v * h, 6, 0, Math.PI * 2)
      c.lineWidth = 3
      c.strokeStyle = '#33483e'
      c.stroke()
      c.lineWidth = 1.5
      c.strokeStyle = '#fff'
      c.stroke()
    }
  }
  function refreshPhoto() {
    source.hidden = !photo
    el('pick-photo').hidden = !!photo
    el('change-photo').hidden = !photo
    el('mark-eyes').hidden = !photo || busy
    el('new-template').hidden = !!photo && !el('photo-editor').hidden
    source.classList.toggle('marking', Boolean(picks))
    source.tabIndex = picks ? 0 : -1
    if (photo) paintPhoto()
    saveReady()
  }
  function mark() {
    picks = []
    cursor = null
    busy = false
    refreshPhoto()
    source.focus()
    status('点第一只眼睛的中心', 'Click the center of one eye')
  }
  function estimate(anchors) {
    const image = photo
      .getContext('2d', { willReadFrequently: true })
      .getImageData(0, 0, photo.width, photo.height)
    const name = el('skin-name').value.trim()
    try {
      const skin = PawPhoto.fromPhoto(image, anchors, name)
      for (const key of Object.keys(shapes)) skin[key] = draft[key] ?? skin[key] ?? 1
      const breed = PawSkins.breeds.find(row=>row[1]===draft.breed[0])
      if (breed) {skin.breed=draft.breed.slice();skin.profile=draft.profile;skin.tufts=draft.tufts;skin.longhair=draft.longhair}
      if (draft.chest) skin.chest=draft.chest
      skin.marking=skin.pattern
      skin.accent=draft.accent || skin.light
      draft = skin
      picks = null
      cursor = null
      controls()
      status('已从照片取色', 'Colors sampled')
    } catch {
      mark()
      status('请重新标记两只眼睛', 'Mark both eyes again')
    }
  }
  function addPoint(point) {
    if (!picks || !photo) return
    picks.push(point)
    cursor = null
    if (picks.length === 2) estimate({ left: picks[0], right: picks[1] })
    else status('点另一只眼睛的中心', 'Click the other eye')
    refreshPhoto()
  }
  source.onclick = (e) => {
    if (!picks) return
    const rect = source.getBoundingClientRect(),
      b = photoBounds()
    const u =
      (((e.clientX - rect.left) * source.width) / rect.width - b.x) / b.w
    const v =
      (((e.clientY - rect.top) * source.height) / rect.height - b.y) / b.h
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) addPoint([u, v])
  }
  source.onkeydown = (e) => {
    if (!picks) return
    const key = e.key
    if (
      ![
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Enter',
        ' '
      ].includes(key)
    )
      return
    e.preventDefault()
    cursor ??= [picks.length ? 0.63 : 0.37, 0.4]
    if (key === 'Enter' || key === ' ') {
      addPoint(cursor)
      return
    }
    const axis = key === 'ArrowLeft' || key === 'ArrowRight' ? 0 : 1
    cursor[axis] = Math.max(
      0,
      Math.min(
        1,
        cursor[axis] +
          (key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1) *
            (e.shiftKey ? 0.05 : 0.01)
      )
    )
    paintPhoto()
  }
  async function chooseFile(file) {
    if (!file) return
    setMode(true)
    const token = ++revision
    busy = true
    saveReady()
    status('正在读取照片…', 'Reading photo…')
    let bitmap,
      changed = false
    try {
      if (file.size > 32 * 1024 * 1024) throw Error('size')
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      if (token !== revision) return
      const thumb = document.createElement('canvas'),
        scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height))
      thumb.width = Math.max(1, Math.round(bitmap.width * scale))
      thumb.height = Math.max(1, Math.round(bitmap.height * scale))
      if (Math.min(thumb.width, thumb.height) < 24) throw Error('small')
      const c = thumb.getContext('2d', { willReadFrequently: true })
      c.drawImage(bitmap, 0, 0, thumb.width, thumb.height)
      photo = thumb
      changed = true
      picks = null
      cursor = null
      if (!savedName)
        el('skin-name').value =
          file.name.replace(/\.[^.]+$/, '').slice(0, 35) ||
          tx('我的猫', 'My cat')
      refreshPhoto()
      status('正在定位双眼…', 'Locating eyes…')
      const blob = await new Promise((resolve) =>
        thumb.toBlob(resolve, 'image/jpeg', 0.91)
      )
      const anchors = await desk.locateEyes(
        new Uint8Array(await blob.arrayBuffer())
      )
      if (token !== revision) return
      if (anchors?.left && anchors?.right) estimate(anchors)
      else mark()
    } catch (error) {
      if (token !== revision) return
      if (changed) mark()
      else
        status(
          error.message === 'size'
            ? '请选择小于 32 MB 的照片'
            : '请选择可读取的 JPG、PNG 或 WebP 照片',
          error.message === 'size'
            ? 'Choose a photo under 32 MB'
            : 'Choose a readable JPG, PNG or WebP photo'
        )
    } finally {
      bitmap?.close()
      if (token === revision) {
        busy = false
        refreshPhoto()
      }
    }
  }
  function open(language) {
    lang = language
    revision++
    busy = false
    photo = null
    picks = null
    cursor = null
    savedName = false
    sample = PawSkins.breeds.findIndex(([,name]) => name === 'Chinese domestic shorthair')
    draft = PawPhoto.template(sample)
    el('skin-details').open = false
    portrait = true
    setMode(false)
    setView(true)
    translate()
    status()
    controls()
    refreshPhoto()
    dialog.showModal()
    dialog.querySelector('.maker-workspace').scrollTop = 0
    dialog.querySelector('.maker-options').scrollTop = 0
  }
  function translate() {
    for (const n of dialog.querySelectorAll('[data-zh]'))
      n.textContent = n.dataset[lang]
    el('maker-close').setAttribute('aria-label', tx('关闭', 'Close'))
    source.setAttribute(
      'aria-label',
      tx(
        '标记双眼。方向键移动，回车确认',
        'Mark eyes. Move with arrow keys and press Enter'
      )
    )
    el('skin-preview').setAttribute('aria-label', tx('猫咪预览', 'Cat preview'))
    initializeControls()
  }
  function setLanguage(language) {
    if (!dialog.open || language === lang) return
    lang = language
    translate()
    controls()
    status(...statusText)
  }
  el('pick-photo').onclick = el('change-photo').onclick = () =>
    el('photo-file').click()
  el('photo-file').onchange = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    chooseFile(file)
  }
  el('mark-eyes').onclick = mark
  function chooseTemplate(index, keepPhoto = false) {
    revision++
    if (!keepPhoto) photo = null
    picks = cursor = null
    busy = false
    status()
    refreshPhoto()
    sample = index
    const names = savedName ? {zh:draft.zh,en:draft.en} : {}
    draft = {...PawPhoto.template(sample), ...names}
    controls()
  }
  el('new-template').onclick = () => chooseTemplate((sample+1)%PawPhoto.templateCount)
  el('skin-breed').onchange = e => chooseTemplate(Number(e.target.value),true)
  el('skin-palette').onchange = e => {
    Object.assign(draft,PawPhoto.colorsFor(e.target.value))
    delete draft.backStripe
    controls()
  }
  el('skin-chest').onchange = e => {
    if (e.target.value === 'auto') delete draft.chest
    else draft.chest = e.target.value
    setView(false)
  }
  el('skin-pattern').onchange = (e) => {
    draft.marking=e.target.value
    draft.pattern=PawSkins.coats[draft.marking][2]
    if (!draft.accent) draft.accent=draft.light
    controls()
  }
  el('skin-name').oninput = (e) => {
    savedName = true
    draft.zh = draft.en = e.target.value
    saveReady()
  }
  el('maker-close').onclick = () => dialog.close()
  dialog.onclose = () => {
    cancelAnimationFrame(previewFrame)
    previewFrame = 0
    revision++
    photo = null
    picks = null
    cursor = null
    source.getContext('2d').reset()
    el('photo-file').value = ''
  }
  el('maker-form').onsubmit = async (e) => {
    e.preventDefault()
    if (busy || picks) return
    busy = true
    saveReady()
    const token = revision
    try {
      if (
        !(await desk.createSkin({
          ...draft,
          zh: draft.zh.trim(),
          en: draft.en.trim()
        }))
      )
        throw Error('save')
      if (token === revision) dialog.close()
    } catch {
      if (token === revision) {
        status('保存失败，请重试', 'Could not save. Try again')
        busy = false
        saveReady()
      }
    }
  }
  globalThis.PawSkinMaker = { open, setLanguage }
})()
