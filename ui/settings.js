const $ = (id) => document.getElementById(id)
let state,
  scene,
  tab = 'cat',
  lang = 'en',
  rendered = '',
  lastView = '',
  rosterOffset = 0
const scrollPositions = new Map()
const rosterObserver = new ResizeObserver(updateRosterButtons)
const tx = (zh, en) => (lang === 'zh' ? zh : en)
function node(tag, props = {}) {
  const el = document.createElement(tag)
  Object.assign(el, props)
  return el
}
function title(zh, en) {
  const heading = node('h2', { textContent: tx(zh, en) })
  $('panel').append(heading)
  return heading
}
function note(zh, en) {
  $('panel').append(node('p', { className: 'note', textContent: tx(zh, en) }))
}
function action(zh, en, fn, primary = false) {
  const b = node('button', {
    className: 'act' + (primary ? ' primary' : ''),
    textContent: tx(zh, en),
    onclick: fn
  })
  b.dataset.focus = en
  $('panel').append(b)
  return b
}
function row(zh, en, key, choices) {
  const p = state.prefs,
    wrap = node('label', { className: 'row' }),
    label = node('span', { textContent: tx(zh, en) })
  let input
  if (choices) {
    label.id = key + '-label'
    input = node('select')
    input.setAttribute('aria-labelledby', label.id)
    for (const [v, z, e] of choices)
      input.append(node('option', { value: v, textContent: tx(z, e) }))
    input.value = p[key]
    input.onchange = () => desk.set(key, input.value)
  } else if (typeof p[key] === 'number') {
    const r = node('span', { className: 'range' }),
      out = node('output', { textContent: p[key] + '%' })
    input = node('input', {
      type: 'range',
      min: key === 'scale' ? 40 : 0,
      max: key === 'scale' ? 140 : 100,
      value: p[key]
    })
    input.dataset.focus = key
    label.id = key + '-label'
    input.setAttribute('aria-labelledby', label.id)
    input.oninput = () => (out.textContent = input.value + '%')
    input.onchange = () => desk.set(key, Number(input.value))
    r.append(input, out)
    wrap.append(label, r)
    $('panel').append(wrap)
    return
  } else {
    input = node('input', { type: 'checkbox', checked: p[key] })
    input.onchange = () => desk.set(key, input.checked)
  }
  input.dataset.focus = key
  wrap.append(label, input)
  $('panel').append(wrap)
}
function drawRoster() {
  const wrap = node('div', { className: 'roster' })
  const heading = $('panel').querySelector('h2')
  const tools = node('span', { className: 'roster-tools' })
  const count = Object.keys(PawArt.cats).length
  tools.append(
    node('span', {
      className: 'count',
      textContent: tx(count + ' 只', String(count))
    })
  )
  for (const [step, symbol, label] of [
    [-1, '‹', tx('上一组猫咪', 'Previous companions')],
    [1, '›', tx('下一组猫咪', 'Next companions')]
  ]) {
    const b = node('button', { className: 'roster-arrow', textContent: symbol })
    b.type = 'button'
    b.dataset.step = String(step)
    b.dataset.focus = 'page-' + step
    b.setAttribute('aria-label', label)
    b.onclick = () => wrap.scrollBy({ left: step * wrap.clientWidth })
    tools.append(b)
  }
  const head = node('div', { className: 'roster-head' })
  heading.replaceWith(head)
  head.append(heading, tools)
  for (const [id, p] of Object.entries(PawArt.cats)) {
    const selected = id === state.prefs.cat
    const b = node('button', {
      className: 'cat' + (selected ? ' selected' : ''),
      onclick: () => desk.set('cat', id)
    })
    b.dataset.focus = id
    b.title = p[lang]
    b.setAttribute('aria-pressed', String(selected))
    const portrait = node('canvas', { width: 100, height: 100 }),
      c = portrait.getContext('2d')
    c.translate(50, 56)
    c.scale(0.62, 0.62)
    PawArt.head(c, id)
    b.append(portrait, node('span', { textContent: p[lang] }))
    wrap.append(b)
  }
  wrap.onscroll = () => {
    rosterOffset = wrap.scrollLeft
    updateRosterButtons()
  }
  $('panel').append(wrap)
  wrap.scrollLeft = rosterOffset
  if (!lastView) {
    const selected = wrap.querySelector('.selected')
    if (selected && selected.offsetLeft - wrap.offsetLeft >= wrap.clientWidth)
      wrap.scrollLeft =
        selected.offsetLeft -
        wrap.offsetLeft -
        (wrap.clientWidth - selected.offsetWidth) / 2
  }
  rosterObserver.observe(wrap)
  updateRosterButtons()
}
function updateRosterButtons() {
  const list = document.querySelector('.roster')
  if (!list) return
  const end = list.scrollWidth - list.clientWidth
  for (const b of document.querySelectorAll('.roster-arrow')) {
    b.hidden = end < 2
    b.setAttribute(
      'aria-disabled',
      String(
        b.dataset.step === '-1'
          ? list.scrollLeft <= 3
          : list.scrollLeft >= end - 3
      )
    )
  }
}
const views = [
  ['cat', '伙伴', 'Companion'],
  ['input', '键鼠', 'Input'],
  ['desk', '桌面', 'Desktop']
]
const navButtons = Array.from($('tabs').querySelectorAll('[role="tab"]'))
function placeIndicator(animate) {
  const b = $('tab-' + tab)
  const pill = $('tabs').firstElementChild
  if (!animate) pill.style.transition = 'none'
  pill.style.width = b.offsetWidth + 'px'
  pill.style.transform = 'translateX(' + b.offsetLeft + 'px)'
  if (!animate) {
    void pill.offsetWidth
    pill.style.removeProperty('transition')
  }
}
function switchView(id, focus = false) {
  if (!state) return
  tab = id
  render(state)
  if (focus) $('tab-' + id).focus()
}
for (const [i, b] of navButtons.entries()) {
  b.onclick = () => switchView(b.dataset.view)
  b.onkeydown = (event) => {
    const next = {
      ArrowLeft: (i + 2) % 3,
      ArrowRight: (i + 1) % 3,
      Home: 0,
      End: 2
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    switchView(views[next][0], true)
  }
}
new ResizeObserver(() => placeIndicator(false)).observe($('tabs'))

function render(s) {
  Object.assign(PawArt.cats, s.skins)
  state = s
  lang = s.lang
  PawSkinMaker.setLanguage(lang)
  document.documentElement.lang = lang
  if (!scene)
    scene = new PawScene($('preview'), {
      ...s.prefs,
      initialCaps: s.caps,
      listening: s.active,
      platform: s.platform,
      lang: s.lang
    })
  else scene.configure({ ...s.prefs, lang: s.lang, listening: s.active })
  if (s.active) scene.setCaps(s.caps, performance.now(), true)
  const key = JSON.stringify([
    s.prefs,
    s.active,
    s.allowed,
    s.hidden,
    s.quiet,
    s.skins,
    tab,
    lang
  ])
  if (key === rendered) return
  rendered = key
  const cat = PawArt.cats[s.prefs.cat]
  $('preview').setAttribute(
    'aria-label',
    tx('桌宠动画预览', 'Cat animation preview')
  )
  $('catname').textContent = cat[lang]
  $('breed').textContent = cat.breed[lang === 'zh' ? 1 : 0]
  $('preview-label').textContent = tx('实时预览', 'Live preview')
  $('tabs').setAttribute('aria-label', tx('工作台设置', 'Studio settings'))
  document
    .querySelector('.audition')
    .setAttribute('aria-label', tx('动作试演', 'Try an action'))
  document.body.classList.toggle('native-titlebar', Boolean(s.nativeTitlebar))
  document.body.classList.toggle('reduce-motion', s.prefs.reducedMotion)
  for (const [id, short, full] of [
    ['typeDemo', tx('敲键', 'Type'), tx('试敲键盘', 'Try typing')],
    ['holdDemo', tx('长按', 'Hold'), tx('组合长按', 'Hold keys')],
    ['mouseDemo', tx('推鼠标', 'Mouse'), tx('试推鼠标', 'Try mouse')],
    ['pettingDemo', tx('摸头', 'Pet'), tx('摸摸脑袋', 'Pet the cat')]
  ]) {
    const b = $(id)
    b.lastElementChild.textContent = short
    b.setAttribute('aria-label', full)
    b.title = full
  }
  const status = s.quiet
    ? tx('全屏时已收起', 'Hidden for fullscreen')
    : s.hidden
      ? tx('桌宠已隐藏', 'Cat hidden')
      : s.prefs.paused
        ? tx('同步已暂停', 'Sync paused')
        : s.active
          ? tx('键鼠已连接', 'Input connected')
          : tx('连接键鼠', 'Connect input')
  $('status').textContent = status
  $('status').className =
    s.active && !s.quiet && !s.hidden && !s.prefs.paused ? 'live' : ''
  $('status').onclick = () => {
    if (s.hidden) desk.act('show')
    else if (s.prefs.paused) desk.set('paused', false)
    else if (!s.active) desk.act('connect')
    else {
      tab = 'input'
      render(s)
    }
  }
  const scroller = document.querySelector('.controls')
  const changedView = lastView !== tab
  const focusKey = document.activeElement?.dataset.focus
  if (lastView) scrollPositions.set(lastView, scroller.scrollTop)
  rosterObserver.disconnect()
  const roster = document.querySelector('.roster')
  if (roster) rosterOffset = roster.scrollLeft
  for (const [id, zh, en] of views) {
    const b = $('tab-' + id)
    b.lastElementChild.textContent = tx(zh, en)
    b.setAttribute('aria-selected', String(id === tab))
    b.tabIndex = id === tab ? 0 : -1
  }
  placeIndicator(Boolean(lastView) && changedView)
  $('panel').setAttribute('aria-labelledby', 'tab-' + tab)
  $('panel').replaceChildren()
  if (tab === 'cat') {
    title('我的猫咪', 'My companions')
    drawRoster()
    row('桌宠大小', 'Cat size', 'scale')
    title('皮肤', 'Skins')
    const actions = node('div', { className: 'skin-actions' })
    actions.append(
      action('制作皮肤', 'Create skin', () => PawSkinMaker.open(lang), true),
      action('导入皮肤', 'Import skin', () => desk.act('importSkin')),
      action('导出皮肤', 'Export skin', () => desk.act('exportSkin'))
    )
    $('panel').append(actions)
    title('换班', 'Shift change')
    row('减少动态效果', 'Reduce motion', 'reducedMotion')
    row('播放换班动画', 'Animate the handover', 'exchange')
    row('换班叫声', 'Handover chirp', 'exchangeSound')
  } else if (tab === 'input') {
    title('键鼠同步', 'Input sync')
    if (!s.active && !s.prefs.paused) {
      note(
        '点击右上角的「连接键鼠」，让猫咪跟随其他应用里的键鼠动作。',
        'Choose Connect input in the toolbar to follow keyboard and mouse activity in other apps.'
      )
    }
    if (s.platform === 'darwin')
      action('输入监控权限指南', 'Input Monitoring guide', () =>
        desk.act('permission')
      )
    row('隐私模式', 'Privacy mode', 'privacy')
    row('暂停同步', 'Pause sync', 'paused')
    row('显示键帽字符', 'Keycap legends', 'keyLegends')
    row('显示键名气泡', 'Key bubbles', 'labels')
    row('键盘布局', 'Key layout', 'layout', [
      ['us', '美式 QWERTY', 'US · QWERTY'],
      ['de', '德式 QWERTZ', 'DE · QWERTZ']
    ])
    title('声音', 'Sound')
    row('键盘音色', 'Key sound', 'keySound', [
      ['off', '静音', 'Off'],
      ['felt', 'MX Clear 段落轴', 'MX Clear'],
      ['switch', 'MX Blue 青轴', 'MX Blue'],
      ['ceramic', '陶瓷', 'Ceramic']
    ])
    row('键盘音量', 'Key volume', 'keyVolume')
    row('鼠标音色', 'Mouse sound', 'mouseSound', [
      ['off', '静音', 'Off'],
      ['soft', '轻点', 'Soft'],
      ['snap', 'G502 点击', 'G502 click']
    ])
    row('鼠标音量', 'Mouse volume', 'mouseVolume')
    if (s.prefs.sync)
      action('断开键鼠', 'Disconnect input', () => desk.set('sync', false))
  } else {
    title('窗口', 'Window')
    row('始终置顶', 'Always on top', 'top')
    if (s.platform === 'darwin')
      row('在所有桌面显示', 'Across all Spaces', 'spaces')
    row('鼠标穿透', 'Click through', 'passThrough')
    row('登录时启动', 'Launch at login', 'launchAtLogin')
    row('语言', 'Language', 'language', [
      ['auto', '跟随系统', 'System default'],
      ['zh', '简体中文', '简体中文'],
      ['en', 'English', 'English']
    ])
    action('移回屏幕角落', 'Reset position', () => desk.act('reset'))
    action(
      s.hidden ? '显示桌宠' : '隐藏桌宠',
      s.hidden ? 'Show cat' : 'Hide cat',
      () => desk.act(s.hidden ? 'show' : 'hide')
    )
    title('全屏时收起', 'Hide during fullscreen')
    for (const target of s.prefs.quietApps) {
      const item = node('div', { className: 'row' })
      item.append(
        node('span', { textContent: target.split(/[/\\]/).pop() }),
        node('button', {
          textContent: tx('移除', 'Remove'),
          onclick: () =>
            desk.set(
              'quietApps',
              state.prefs.quietApps.filter((p) => p !== target)
            )
        })
      )
      $('panel').append(item)
    }
    action('选择应用', 'Choose application', () => desk.act('addQuietApp'))
    action('版本与下载', 'Releases', () => desk.act('releases'))
    note(
      '拖动猫咪可贴到桌面边缘，拖动键盘右下角的箭头可调整大小。右键猫咪或点击菜单栏图标可打开菜单。',
      'Drag the cat to the desktop edge or drag the arrow at the keyboard’s lower right to resize it. Right-click it or open its tray icon for more controls.'
    )
  }
  if (!changedView && focusKey) {
    const control = Array.from(
      $('panel').querySelectorAll('[data-focus]')
    ).find((el) => el.dataset.focus === focusKey)
    control?.focus({ preventScroll: true })
  }
  scroller.scrollTop = scrollPositions.get(tab) || 0
  lastView = tab
}
$('typeDemo').onclick = () => desk.act('demoKey')
$('mouseDemo').onclick = () => desk.act('demoMouse')
$('holdDemo').onclick = () => desk.act('demoHold')
$('pettingDemo').onclick = () => desk.act('demoPetting')
window.addEventListener('keydown', (e) => {
  if (!e.repeat && e.target === document.body && !state?.active)
    scene?.input(
      {
        type: 'key',
        code: e.code,
        held: e.code !== 'CapsLock',
        caps: e.getModifierState('CapsLock')
      },
      performance.now(),
      true
    )
})
window.addEventListener('keyup', (e) => {
  if (!state?.active)
    scene?.input({ type: 'keyUp', code: e.code }, performance.now(), true)
})
window.addEventListener('blur', () =>
  scene?.input({ type: 'demoEnd' }, performance.now(), true)
)
desk.on('demo', (e) => scene?.input(e, performance.now(), true))
desk.on('state', render)
desk.on('gesture', (e) => scene?.input(e))
desk.state().then(render)

document.addEventListener('visibilitychange', () =>
  scene?.setVisible(!document.hidden)
)
