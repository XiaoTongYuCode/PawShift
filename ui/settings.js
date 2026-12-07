const root = document.body
const $ = (id) => document.getElementById(id)
let rosterSelection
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
  const entries = Object.entries(PawSkins.roster(state))
  const count = entries.length
  tools.append(
    node('span', {
      className: 'count',
      textContent: tx(count + ' 只', String(count))
    })
  )
  tools.append(PawDialogs.gear(() => state))
  const rail = node('div', {className:'roster-rail'})
  rail.dataset.overflow = String(count > 4)
  wrap.id = 'companion-list'
  rail.append(wrap)
  let pageTarget = null
  const useCurrentOffset = () => { pageTarget = null }
  for (const event of ['wheel', 'pointerdown', 'keydown', 'scrollend'])
    wrap.addEventListener(event, useCurrentOffset, {passive:true})
  for (const [step, label] of [
    [-1, tx('上一组猫咪', 'Previous companions')],
    [1, tx('下一组猫咪', 'Next companions')]
  ]) {
    const button = node('button', {className:'roster-arrow', type:'button'})
    button.dataset.step = String(step)
    button.dataset.focus = 'page-' + step
    button.setAttribute('aria-label', label)
    button.setAttribute('aria-controls', wrap.id)
    button.onclick = () => {
      const stride = wrap.children[1].offsetLeft - wrap.children[0].offsetLeft
      pageTarget = Math.max(0, Math.min(wrap.scrollWidth - wrap.clientWidth,
        (pageTarget ?? wrap.scrollLeft) + step * stride * 3))
      wrap.scrollTo({left:pageTarget, behavior:
        state.prefs.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
    }
    rail.append(button)
  }
  const head = node('div', { className: 'roster-head' })
  heading.replaceWith(head)
  head.append(heading, tools)
  for (const [id, p] of entries) {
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
    const portraitScale =
      p.hairStyle === 'highCurls' ? 0.56 : p.hairStyle ? 0.59 : 0.62
    c.translate(50, p.hairStyle === 'highCurls' ? 59 : 56)
    c.scale(portraitScale, portraitScale)
    PawArt.head(c, id)
    b.append(portrait, node('span', { textContent: p[lang] }))
    wrap.append(b)
  }
  wrap.onscroll = () => {
    rosterOffset = wrap.scrollLeft
    updateRosterButtons()
  }
  $('panel').append(rail)
  wrap.scrollLeft = rosterOffset
  if (rosterSelection !== state.prefs.cat) {
    const selected = wrap.querySelector('.selected')
    if (selected) {
      const box = wrap.getBoundingClientRect(), item = selected.getBoundingClientRect()
      if (item.right > box.right || item.left < box.left)
        wrap.scrollLeft += (item.left + item.right - box.left - box.right) / 2
    }
  }
  rosterSelection = state.prefs.cat
  rosterObserver.observe(wrap)
  updateRosterButtons()
}
function updateRosterButtons() {
  const list = root.querySelector('.roster')
  if (!list) return
  const end = list.scrollWidth - list.clientWidth
  const rail = list.parentElement
  const canBack = list.scrollLeft > 1
  const canForward = list.scrollLeft < end - 1
  rail.dataset.back = String(canBack)
  rail.dataset.forward = String(canForward)
  for (const button of rail.querySelectorAll('.roster-arrow')) {
    button.hidden = end < 2
    button.disabled = button.dataset.step === '-1' ? !canBack : !canForward
  }
  const bounds = list.getBoundingClientRect()
  if (!bounds.width) return
  const center = bounds.left + bounds.width / 2
  for (const item of list.children) {
    const r = item.getBoundingClientRect()
    const distance = Math.min(1, Math.abs(r.left + r.width / 2 - center) / (bounds.width / 2))
    item.style.setProperty('--portrait-scale', (1.023 - distance * .069).toFixed(3))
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
  root.lang = lang
  if (!scene)
    scene = new PawScene($('preview'), {
      ...s.prefs,
      initialCaps: s.caps,
      listening: s.active,
      platform: s.platform,
      lang: s.lang
    })
  else scene.configure({ ...s.prefs, lang: s.lang, listening: s.active })
  scene.audio = s.hidden || s.quiet
  if (s.active) scene.setCaps(s.caps, performance.now(), true)
  const key = JSON.stringify([
    s.prefs,
    s.active,
    s.allowed,
    s.hidden,
    s.quiet,
    s.skins,
    s.expelled,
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
  $('tabs').setAttribute('aria-label', tx('工作台设置', 'Studio settings'))
  document
    .querySelector('.audition')
    .setAttribute('aria-label', tx('动作试演', 'Try an action'))
  root.classList.toggle('native-titlebar', Boolean(s.nativeTitlebar))
  root.classList.toggle('reduce-motion', s.prefs.reducedMotion)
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
  const dot = node('span', {className:'status-dot'})
  dot.setAttribute('aria-hidden','true')
  if (!$('status').firstElementChild || $('status').textContent !== status) $('status').replaceChildren(dot, document.createTextNode(status))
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
  const scroller = root.querySelector('.controls')
  const changedView = lastView !== tab
  const focusKey = document.activeElement?.dataset.focus
  if (lastView) scrollPositions.set(lastView, scroller.scrollTop)
  rosterObserver.disconnect()
  const roster = root.querySelector('.roster')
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
      action('导出皮肤', 'Export skin', () => PawDialogs.exportSkins(state))
    )
    $('panel').append(actions)
    title('换班', 'Shift change')
    row('随 AI 工具自动换班', 'Auto-switch for AI apps', 'autoShift')
    note(
      '使用 Codex、Claude / Claude Code、Grok Bot 或 Antigravity 时自动切换对应猫咪，离开后自动回到普通猫咪。',
      'Switches to Sam for Codex, Dario for Claude / Claude Code, Elon for Grok Bot, and Demis for Antigravity, then returns to your normal cat when you leave.'
    )
    row('减少动态效果', 'Reduce motion', 'reducedMotion')
    row('播放换班动画', 'Animate the handover', 'exchange')
    row('换班叫声', 'Handover chirp', 'exchangeSound')
  } else if (tab === 'input') {
    title('键鼠同步', 'Input sync')
    if (s.platform === 'darwin') {
      note(
        'PawShift 需要「输入监控」权限，才能响应其他应用中的键盘和鼠标操作。',
        'PawShift needs Input Monitoring permission to respond to keyboard and mouse activity in other apps.'
      )
      const check = action('检查权限', 'Check permission', async () => {
        const latest = await desk.state()
        if (!check.isConnected) return
        if (!latest.allowed) {
          desk.act('requestInput')
          return
        }
        let result = $('panel').querySelector('.permission-result')
        if (!result) {
          result = node('div', {className:'permission-result'})
          result.setAttribute('role','status')
          check.after(result)
        }
        result.textContent = tx('已授予输入监控权限。','Input Monitoring is allowed.')
      })
    }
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
    const windowActions = node('div', {className:'desk-actions'})
    windowActions.append(
      action('移回屏幕角落', 'Reset position', () => desk.act('reset')),
      action(s.hidden ? '显示桌宠' : '隐藏桌宠', s.hidden ? 'Show cat' : 'Hide cat',
        () => desk.act(s.hidden ? 'show' : 'hide'))
    )
    $('panel').append(windowActions)
    title('更多', 'More')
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
    const moreActions = node('div', {className:'desk-actions'})
    moreActions.append(action('版本与下载', 'Releases', () => desk.act('releases')))
    $('panel').append(moreActions)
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
  if (!e.repeat && (e.target === root || e.target === document.body) && !state?.active)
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
desk.on('gestures', events => scene?.inputBatch(events))
desk.state().then(render)

document.addEventListener('visibilitychange', () =>
  scene?.setVisible(!document.hidden)
)

function animateWindow(root) {
  const stage = root.querySelector('.stage');
  const mural = stage.querySelector('.room-mural');
  const eventLayer = mural.querySelector('.window-event');
  const preview = stage.querySelector('#preview');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ns = 'http://www.w3.org/2000/svg';
  const between = (lo, hi) => lo + Math.random() * (hi - lo);
  let visible = false, timer, flight, lastEvent;
  // Local clock, with warm light between the daytime and moonlit palettes.
  // Each stop paints the room and the view through the same window.
  const colors = {
    'wall-glow': ['#fff4db', '#ffe4b8', '#45546a'],
    'wall-left': ['#f4dfbc', '#dbb592', '#30384d'],
    'wall-center': ['#f9ebd2', '#edd1b6', '#374559'],
    'wall-right': ['#eddbbb', '#d3aaaa', '#293548'],
    'desk-light': ['#efd1a6', '#dfb490', '#948574'],
    'desk-middle': ['#e7c296', '#cfa182', '#7e7166'],
    'desk-shadow': ['#ddb78b', '#be937d', '#706461'],
    'window-light': ['#fff1c5', '#ffdda8', '#c4cadc'],
    'sky-top': ['#a5cbd0', '#adaccc', '#253954'],
    'sky-middle': ['#d2e3d7', '#f1c9b6', '#455877'],
    'sky-horizon': ['#ecdfb5', '#f4d3a1', '#73778a'],
    'far-hills': ['#adbfac', '#b6a6a2', '#506178'],
    'middle-hills': ['#8fae91', '#a29991', '#414f61'],
    'tree-top': ['#91aa77', '#98916f', '#465551'],
    'tree-base': ['#80996d', '#847f69', '#384844'],
    'cloud': ['#fff9e6', '#ffe4c9', '#708098']
  };
  let clockTimer, period, previousMinute;
  function lightRoom() {
    clearTimeout(clockTimer);
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    if (minutes !== previousMinute) {
      previousMinute = minutes;
      const clamp = n => Math.max(0, Math.min(1, n));
      const twilight = Math.max(clamp((420 - minutes) / 90), clamp((minutes - 1050) / 90));
      const night = twilight * twilight * (3 - 2 * twilight);
      period = night >= .68 ? 'night' : night <= .08 ? 'day' : 'twilight';
      stage.dataset.timeOfDay = period;
      stage.style.setProperty('--night', night.toFixed(4));
      const a = night < .5 ? 0 : 1;
      const f = night < .5 ? night * 2 : (night - .5) * 2;
      let wallLuminance;
      for (const [name, palette] of Object.entries(colors)) {
        const channels = [1,3,5].map(i => {
          const channel = hex => parseInt(hex.slice(i, i+2),16);
          return Math.round(channel(palette[a]) * (1-f) + channel(palette[a+1]) * f);
        });
        if (name === 'wall-left') {
          const [r,g,b] = channels.map(n => ((n/255 + .055)/1.055) ** 2.4);
          wallLuminance = .2126*r + .7152*g + .0722*b;
        }
        const alpha = name === 'wall-glow' ? ' / .70' : '';
        stage.style.setProperty('--'+name, 'rgb('+channels.join(' ')+alpha+')');
      }
      const title = wallLuminance < .19 ? '#fffbf4' : '#261f1b';
      const subtitle = wallLuminance < .12 ? '#e5dcca' : wallLuminance > .40 ? '#5e5048' : title;
      stage.style.setProperty('--room-title',title);
      stage.style.setProperty('--room-subtitle',subtitle);
    }
    if (!document.hidden)
      clockTimer = setTimeout(lightRoom, 60000 - (now.getSeconds()*1000 + now.getMilliseconds()) + 40);
  }
  lightRoom();
  document.addEventListener('visibilitychange',lightRoom);
  window.addEventListener('pageshow',lightRoom);
  window.addEventListener('focus',lightRoom);
  function placeDesk() {
    const frame = stage.getBoundingClientRect();
    if (!frame.height) return;
    const art = preview.getBoundingClientRect();
    const restScale = PawScene.studioRestScale(art.width, art.height);
    const line = art.top - frame.top + art.height / 2 + 141 * restScale;
    mural.style.setProperty('--horizon', Math.max(frame.height * .52, Math.min(frame.height * .76, line)) + 'px');
  }
  const geometry = new ResizeObserver(placeDesk);
  for (const node of [stage, preview, stage.querySelector('.caption')]) geometry.observe(node);
  function canPlay() {
    return visible && !document.hidden && !motion.matches && !root.classList.contains('reduce-motion');
  }
  function queue(delay) {
    clearTimeout(timer);
    if (canPlay()) timer = setTimeout(play, delay);
  }
  function play() {
    if (!canPlay()) return;
    const pool = period === 'night' ? ['firefly','meteor','cloud']
      : period === 'twilight' ? ['firefly','leaf','swallow','cloud']
      : ['butterfly','swallow','leaf','cloud'];
    const choices = pool.filter(kind => kind !== lastEvent);
    const kind = choices[Math.floor(Math.random() * choices.length)];
    lastEvent = kind;
    const sprite = document.createElementNS(ns,'g');
    const shape = document.createElementNS(ns,'path');
    const altitude = between(45,77);
    let poses, duration;
    if (kind === 'swallow') {
      shape.setAttribute('d','M-10-4Q-5-4 0-.5Q3-6 11-7Q6-3 1 1L-1 3Q-4-1-10-4Z');
      shape.setAttribute('fill','#667e79');
      const forward = Math.random() < .5;
      const start = forward ? 14 : 184, end = forward ? 184 : 14;
      poses = [[start,altitude+8,-5],[79,altitude-5,1],[end,altitude+1,-6]].map(([x,y,r])=>({transform:'translate('+x+'px,'+y+'px) scaleX('+(forward?1:-1)+') rotate('+r+'deg)'}));
      duration = between(3300,4500);
    } else if (kind === 'leaf') {
      shape.setAttribute('d','M-5 1Q-2-5 5-3Q5 2-3 4L-6 5L-4 2Z');
      shape.setAttribute('fill','#bb8c50');
      poses = [[144,14,-28],[133,50,33],[104,82,-23],[117,110,45],[83,155,-8],[68,180,36]]
        .map(([x,y,r])=>({transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg)'}));
      duration = between(5400,6800);
    } else if (kind === 'butterfly') {
      shape.setAttribute('d','M0 1C-2-8-9-7-6-1Q-5 2-2 2Q-5 6-2 6Q0 6 0 2Q2 6 4 5Q6 3 3 1C11-5 4-8 0 1Z');
      shape.setAttribute('fill','#ca854a');
      shape.animate([{transform:'scaleX(.55)'},{transform:'scaleX(1)'},{transform:'scaleX(.55)'}],{duration:540,iterations:Infinity});
      poses = [[23,90,-14],[55,74,8],[86,79,12],[118,60,-8],[148,66,10],[183,49,4]]
        .map(([x,y,r])=>({transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg)'}));
      duration = 4900;
    } else if (kind === 'meteor') {
      shape.setAttribute('d','M-14-7Q-6-3 1 0Q-6-1-14-7Z');
      shape.setAttribute('fill','#fff1c9');
      const dot = document.createElementNS(ns,'circle');
      dot.setAttribute('r','1.1'); dot.setAttribute('fill','#fff9e5');
      sprite.append(dot);
      const y = between(39,57);
      poses = [{opacity:0,transform:'translate(65px,'+y+'px)'},{opacity:1,offset:.29,transform:'translate(89px,'+(y+12)+'px)'},{opacity:0,transform:'translate(151px,'+(y+43)+'px)'}];
      duration = 1450;
    } else if (kind === 'firefly') {
      shape.setAttribute('d','M-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0');
      shape.setAttribute('fill','#ffedac');
      const x = between(48,106);
      poses = [[x,140,0],[x+14,127,.85],[x+6,119,.42],[x+21,115,.92],[x+25,103,0]]
        .map(([px,y,opacity])=>({transform:'translate('+px+'px,'+y+'px)',opacity}));
      duration = between(2900,4100);
    } else {
      shape.setAttribute('d','M-18 4Q-18-1-11-2Q-8-12 1-9Q7-9 9-4Q16-5 19 3Q5 5-18 4Z');
      shape.setAttribute('fill','var(--cloud)');
      poses = [{transform:'translate(2px,'+altitude+'px)'},{transform:'translate(196px,'+(altitude-4)+'px)'}];
      duration = between(8100,9900);
    }
    sprite.dataset.event = kind;
    sprite.append(shape);
    eventLayer.replaceChildren(sprite);
    flight = sprite.animate(poses,{duration,easing:'linear',fill:'both'});
    flight.onfinish = () => {
      flight.cancel();
      flight = null;
      eventLayer.replaceChildren();
      queue(between(6500,14000));
    };
  }
  function sync() {
    if (!canPlay()) {
      clearTimeout(timer);
      if (flight) { flight.onfinish=null; flight.cancel(); flight=null; }
      eventLayer.replaceChildren();
    } else if (!flight) queue(between(1800,4000));
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(stage);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  motion.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
}
animateWindow(root);
