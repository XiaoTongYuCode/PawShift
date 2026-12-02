;(() => {
  const el = (id) => document.getElementById(id)
  const dialog = el('maker'),
    source = el('photo-source')
  const colors = {
    fur: ['毛色', 'Fur'],
    shadow: ['花纹色', 'Markings'],
    bib: ['胸毛', 'Chest'],
    eye: ['眼睛', 'Eyes'],
    nose: ['鼻尖', 'Nose']
  }
  const shapes = {
    headRoundness: ['圆脸', 'Cheeks', 0.85, 1.15],
    rumpWidth: ['后胯', 'Haunches', 0.85, 1.15],
    build: ['骨架', 'Frame', 0.85, 1.15]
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
  function paintCat() {
    const c = el('skin-preview').getContext('2d')
    c.reset()
    c.translate(225, 314)
    c.scale(0.84, 0.84)
    const key = '_maker-preview'
    PawArt.cats[key] = draft
    try {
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
    el('skin-pattern').value = draft.pattern
    for (const k of Object.keys(colors)) el('color-' + k).value = draft[k]
    for (const k of Object.keys(shapes)) el('shape-' + k).value = draft[k] ?? 1
    paintCat()
    saveReady()
  }
  function initializeControls() {
    const patterns = el('skin-pattern')
    patterns.replaceChildren()
    for (const [pattern, names] of Object.entries(PawPhoto.labels))
      patterns.add(new Option(names[lang === 'zh' ? 1 : 0], pattern))
    for (const [parent, fields] of [
      ['skin-colors', colors],
      ['skin-proportions', shapes]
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
          input.step = 0.01
        }
        label.append(document.createTextNode(tx(zh, en)), input)
        holder.append(label)
        input.oninput = () => {
          draft[key] =
            input.type === 'color' ? input.value : Number(input.value)
          if (key === 'shadow') delete draft.backStripe
          paintCat()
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
    el('new-template').hidden = !!photo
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
    draft = PawPhoto.template(sample)
    el('skin-details').open = false
    translate()
    status()
    controls()
    refreshPhoto()
    dialog.showModal()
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
  el('new-template').onclick = () => {
    sample = (sample + 1) % PawPhoto.templateCount
    draft = PawPhoto.template(sample)
    savedName = false
    controls()
  }
  el('skin-pattern').onchange = (e) => {
    draft.pattern = e.target.value
    draft.breed = PawPhoto.labels[draft.pattern].slice()
    paintCat()
  }
  el('skin-name').oninput = (e) => {
    savedName = true
    draft.zh = draft.en = e.target.value
    saveReady()
  }
  el('maker-close').onclick = () => dialog.close()
  dialog.onclose = () => {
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
