const $ = (id) => document.getElementById(id)
const api = window.permissionGuide
let current,
  helpOpen = false

function button(id, label, action) {
  const el = $(id)
  el.hidden = !label
  el.textContent = label || ''
  el.onclick = label ? () => api.act(action) : null
}

function render(s) {
  if (!s) return
  if (s.stage !== current?.stage) helpOpen = false
  current = s
  const tx = (zh, en) => (s.lang === 'zh' ? zh : en)
  const settings = s.stage === 'settings'
  const dragging = settings && !helpOpen
  const name = s.appName + '.app'
  document.documentElement.lang = s.lang
  document.body.classList.toggle('still', !!s.reducedMotion)
  document.body.dataset.side = dragging ? s.listSide || '' : ''
  $('help').hidden = !settings
  $('help').textContent = helpOpen ? '‹' : '?'
  $('help').setAttribute('aria-expanded', String(helpOpen))
  $('help').setAttribute(
    'aria-label',
    helpOpen ? tx('返回', 'Back') : tx('帮助', 'Help')
  )
  $('close').setAttribute('aria-label', tx('关闭', 'Close'))
  $('smallIcon').hidden = settings
  $('dragArea').hidden = !dragging
  $('hint').hidden = !dragging
  $('hint').textContent = s.allowed
    ? tx('输入监控已开启', 'Input Monitoring is on')
    : tx('列表中已有？打开开关即可。', 'Already listed? Turn on its switch.')
  $('appname').textContent = name
  $('tile').setAttribute(
    'aria-label',
    tx(
      '拖动 ' + name + '，或按回车在访达中显示',
      'Drag ' + name + ', or press Return to show it in Finder'
    )
  )
  let title, copy, primary, secondary
  if (dragging) {
    const side = s.listSide
    title =
      side === 'left'
        ? tx(
            '把下方图标拖入左侧列表',
            'Drag the icon into the list on the left'
          )
        : side === 'right'
          ? tx(
              '把下方图标拖入右侧列表',
              'Drag the icon into the list on the right'
            )
          : tx(
              '把下方图标拖入权限列表',
              'Drag the icon into the permissions list'
            )
  } else if (settings) {
    title = tx('手动添加 PawShift', 'Add PawShift manually')
    copy = tx(
      '点列表下方的「＋」，选择「应用程序」里的 ' + name + '。',
      'Click + below the list and choose ' + name + ' from Applications.'
    )
    if (s.connecting && s.checked && !s.allowed) {
      copy = tx(
        '如果开关已打开，请重新打开 PawShift。',
        'If the switch is on, reopen PawShift.'
      )
      primary = [tx('重新打开应用', 'Reopen app'), 'restart']
    } else {
      primary = [tx('在访达中显示', 'Show in Finder'), 'reveal']
    }
    if (!s.allowed) secondary = [tx('检查权限', 'Check permission'), 'check']
  } else if (s.stage === 'granted') {
    title = tx('输入监控已开启', 'Input Monitoring is on')
    primary = [tx('完成', 'Done'), 'close']
    if (!s.connecting)
      secondary = [tx('查看添加方法', 'View setup guide'), 'settings']
  } else if (s.stage === 'restart') {
    title = tx('重新打开 PawShift', 'Reopen PawShift')
    copy = tx(
      '重新打开后，键鼠同步就会生效。',
      'Reopen the app to start input sync.'
    )
    primary = [tx('重新打开应用', 'Reopen app'), 'restart']
  } else {
    title = tx('让猫咪跟着你敲键', 'Let your cat type along')
    copy = s.failed
      ? tx(
          '在系统设置的「隐私与安全性」中打开「输入监控」。',
          'Open Privacy & Security → Input Monitoring in System Settings.'
        )
      : tx(
          '在系统设置中允许「输入监控」。',
          'Allow Input Monitoring in System Settings.'
        )
    primary = [tx('打开系统设置', 'Open System Settings'), 'settings']
  }
  $('heading').textContent = title
  $('copy').hidden = !copy
  $('copy').textContent = copy || ''
  button('primary', ...(primary || []))
  button('secondary', ...(secondary || []))
}

$('tile').addEventListener('dragstart', (e) => {
  e.preventDefault()
  api.drag()
})
$('tile').addEventListener('click', (e) => {
  if (e.detail === 0) api.act('reveal')
})
$('help').onclick = () => {
  helpOpen = !helpOpen
  render(current)
}
$('close').onclick = () => api.act('close')
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  if (helpOpen) {
    helpOpen = false
    render(current)
    $('help').focus()
  } else api.act('close')
})
api.onChange(render)
api.read().then(render)
