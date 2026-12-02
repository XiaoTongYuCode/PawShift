const $ = (id) => document.getElementById(id)
let current,
  frame,
  last = 0,
  blinkAt = 2300,
  glance = 0
const api = window.permissionGuide
function paint(t) {
  const c = $('cat').getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 320, 82)
  const still =
    current.reducedMotion ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  if (t > blinkAt + 190) blinkAt = t + 3100 + Math.random() * 3000
  const eyelid = still
    ? 1
    : 1 - Math.max(0, 1 - Math.abs(t - blinkAt - 90) / 90)
  const breath = still ? 0 : Math.sin(t / 950) * 0.8
  // The cat leans over the ledge and watches the key on its way down.
  c.fillStyle = '#f5f4dc'
  c.beginPath()
  c.ellipse(176, 63, 69, 61, 0, 0, Math.PI * 2)
  c.fill()
  c.save()
  c.translate(180, 53 + breath)
  c.scale(0.62, 0.62)
  PawArt.head(c, current.cat, glance || -0.3, 0.18, eyelid, -0.035, -0.1)
  c.restore()
  c.fillStyle = '#d4dfcc'
  c.fillRect(0, 75, 320, 7)
  c.fillStyle = '#bdcbb7'
  c.fillRect(0, 75, 320, 1)
  const coat = PawArt.cats[current.cat]
  for (const x of [156, 201])
    PawArt.ellipse(c, x, 75 + breath * 0.2, 8, 4.1, coat.bib, coat.shadow, 0.6)
  function key(x, y, turn, label) {
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    PawArt.round(c, -15, -11, 30, 23, 5, '#d7d9bf', '#98a88e', 0.9)
    PawArt.round(c, -14, -13, 28, 21, 4, '#fcfae9', '#98a88e', 0.9)
    c.fillStyle = '#687b63'
    c.font = '600 13px -apple-system,sans-serif'
    c.textAlign = 'center'
    c.fillText(label, 0, 1)
    c.restore()
  }
  key(72, 50, -0.17, '⇧')
  key(104, 64, 0.08, 'A')
  if (!still && !document.hidden) frame = requestAnimationFrame(animate)
}
function animate(t) {
  if (t - last < 45) {
    frame = requestAnimationFrame(animate)
    return
  }
  last = t
  paint(t)
}
function redraw() {
  cancelAnimationFrame(frame)
  if (current && !document.hidden) paint(performance.now())
}
function button(id, label, action) {
  const b = $(id)
  b.hidden = !label
  b.textContent = label || ''
  b.onclick = label ? () => api.act(action) : null
}
function render(s) {
  if (!s) return
  current = s
  const zh = s.lang === 'zh',
    tx = (z, e) => (zh ? z : e)
  document.documentElement.lang = s.lang
  if (s.skin) PawArt.cats[s.cat] = s.skin
  const name = s.appName,
    settings = s.stage === 'settings',
    granted = s.stage === 'granted',
    restart = s.stage === 'restart'
  $('close').setAttribute('aria-label', tx('关闭', 'Close'))
  $('heading').textContent = settings
    ? s.allowed
      ? tx('系统中的输入监控', 'Input Monitoring settings')
      : tx('打开输入监控开关', 'Turn on Input Monitoring')
    : granted
      ? tx('输入监控已开启', 'Input Monitoring is on')
      : restart
        ? tx('重新打开 PawShift', 'Reopen PawShift')
        : tx('让猫咪跟着你敲键', 'Let your cat type along')
  $('copy').textContent = s.failed
    ? tx(
        '请打开「系统设置」→「隐私与安全性」→「输入监控」。',
        'Open System Settings → Privacy & Security → Input Monitoring.'
      )
    : settings && s.allowed
      ? tx(
          '系统已允许 ' + name + ' 接收键鼠动作。你可以在这里查看它的开关。',
          name +
            ' already has permission. You can review its switch in the list.'
        )
      : settings && s.checked
        ? tx(
            '暂未检测到授权。打开应用旁的开关后，按系统提示重新打开应用。',
            'Permission is still pending. Turn on the switch and reopen the app if macOS asks.'
          )
        : settings
          ? tx(
              '在列表中打开 ' +
                name +
                ' 的开关。如果没有看到它，把下面的图标拖进列表。',
              'Enable ' +
                name +
                ' in the list. If it’s missing, drag the app below into the list.'
            )
          : granted
            ? s.connecting && s.active
              ? tx(
                  '键鼠已经连上，小猫准备好陪你工作了。',
                  'Your cat is connected and ready to type along.'
                )
              : tx(
                  '系统已允许 PawShift 感知键鼠动作。你可以在工作台控制同步。',
                  'PawShift has permission to follow input. You control sync in the studio.'
                )
            : restart
              ? tx(
                  '系统已允许输入监控。重新打开应用，小猫就能接收键鼠动作。',
                  'Permission is on. Reopen the app to start receiving input.'
                )
              : tx(
                  '开启 macOS 的「输入监控」，小猫就能在你打字、推鼠标时伸出爪子。',
                  'Allow Input Monitoring so your cat can follow your typing and mouse movements.'
                )
  $('tile').hidden = !settings
  $('appname').textContent = name + '.app'
  $('icon').src = s.icon
  $('dragLabel').textContent = tx(
    '拖入系统权限列表',
    'Drag into the permissions list'
  )
  $('privacy').hidden = settings || restart
  $('privacyCopy').textContent = tx(
    '键鼠动作仅在本机驱动动画，按键历史不会保存。',
    'Input animates your cat locally. Keystroke history is never stored.'
  )
  button(
    'primary',
    settings
      ? tx('检查权限', 'Check permission')
      : granted
        ? tx('完成', 'Done')
        : restart
          ? tx('重新打开应用', 'Reopen app')
          : tx('打开输入监控设置', 'Open Input Monitoring'),
    settings ? 'check' : granted ? 'close' : restart ? 'restart' : 'settings'
  )
  button(
    'secondary',
    settings
      ? tx('在访达中显示', 'Show in Finder')
      : granted && !s.connecting
        ? tx('查看系统设置', 'View System Settings')
        : granted
          ? null
          : tx('稍后', 'Later'),
    settings ? 'reveal' : granted ? 'settings' : 'close'
  )
  const reopen = settings && s.connecting && s.checked && !s.allowed
  button(
    'extra',
    settings
      ? reopen
        ? tx('重新打开应用', 'Reopen app')
        : tx('再打开设置', 'Reopen settings')
      : null,
    reopen ? 'restart' : 'settings'
  )
  redraw()
}
$('tile').addEventListener('dragstart', (e) => {
  e.preventDefault()
  api.drag()
})
$('close').onclick = () => api.act('close')
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') api.act('close')
})
window.addEventListener('pointermove', (e) => {
  glance = (e.clientX / window.innerWidth - 0.5) * 0.8
})
document.addEventListener('visibilitychange', redraw)
matchMedia('(prefers-reduced-motion: reduce)').addEventListener(
  'change',
  redraw
)
api.onChange(render)
api.read().then(render)
