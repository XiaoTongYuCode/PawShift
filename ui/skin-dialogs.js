;(() => {
  const paths = {
    gear: 'M10 2h4l.7 2.5 1.7.9 2.5-.6 2 3.5-1.8 1.9v3.6l1.8 1.9-2 3.5-2.5-.6-1.7.9L14 22h-4l-.7-2.5-1.7-.9-2.5.6-2-3.5 1.8-1.9v-3.6L3.1 8.3l2-3.5 2.5.6 1.7-.9Z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
    close: 'M6 6l12 12M18 6 6 18',
    check: 'M5 12l4.5 4.5L19 7',
    down: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6'
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag)
    if (cls) e.className = cls
    if (text) e.textContent = text
    return e
  }
  function icon(k) {
    let s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    s.setAttribute('viewBox', '0 0 24 24')
    s.setAttribute('aria-hidden', 'true')
    s.innerHTML = '<path d="' + paths[k] + '"/>'
    return s
  }
  function portrait(id) {
    const pic = el('canvas')
    pic.width = pic.height = 160
    pic.setAttribute('aria-hidden', 'true')
    const g = pic.getContext('2d')
    g.translate(80, 88)
    g.scale(0.9, 0.9)
    PawArt.head(g, id)
    return pic
  }
  function open(state) {
    if (document.querySelector('#exporter')) return
    const en = state.lang === 'en',
      t = (zh, english) => (en ? english : zh)
    const selected = new Set([state.prefs.cat])
    const d = el('dialog', 'skin-dialog')
    d.id = 'exporter'
    d.setAttribute('aria-labelledby', 'export-title')
    const head = el('header'),
      title = el('h2', '', t('导出皮肤', 'Export skins'))
    title.id = 'export-title'
    title.tabIndex = -1
    title.autofocus = true
    const close = el('button', 'dismiss')
    close.setAttribute('aria-label', t('关闭', 'Close'))
    close.append(icon('close'))
    close.onclick = () => d.close()
    head.append(title, close)
    const field = el('label', 'find'),
      q = el('input')
    q.type = 'search'
    q.placeholder = t('搜索名字或猫种', 'Search name or breed')
    q.setAttribute('aria-label', q.placeholder)
    field.append(icon('search'), q)
    const list = el('div', 'results'),
      empty = el('p', 'empty', t('没有匹配的猫咪', 'No matching cats'))
    const foot = el('footer'),
      count = el('span', 'note'),
      all = el('button', 'all'),
      save = el('button', 'save')
    count.setAttribute('aria-live', 'polite')
    save.append(icon('down'), document.createTextNode(t('导出', 'Export')))
    foot.append(count, all, save)
    let busy = false
    const rows = Object.entries(PawSkins.roster(state)).map(([id, skin]) => {
      const b = el('button', 'entry'),
        pic = portrait(id),
        copy = el('span', 'copy')
      const name = skin[state.lang],
        breed = skin.breed[en ? 0 : 1],
        source = id.startsWith('skin-')
          ? t('自定义', 'Custom')
          : t('内置', 'Built-in')
      copy.append(el('strong', '', name), el('small', '', breed))
      b.title = [name, breed, source].join(' · ')
      b.dataset.id = id
      b.append(
        pic,
        copy,
        el(
          'small',
          'source',
          id === state.prefs.cat ? t('使用中', 'Current') : source
        ),
        icon('check')
      )
      b.onclick = () => {
        if (selected.has(id)) selected.delete(id)
        else selected.add(id)
        refresh()
      }
      list.append(b)
      return {
        id,
        b,
        terms: [skin.zh, skin.en, ...skin.breed, source].join(' ').toLowerCase()
      }
    })
    list.append(empty)
    function refresh() {
      const term = q.value.trim().toLowerCase()
      for (const { id, b, terms } of rows) {
        b.hidden = !terms.includes(term)
        b.disabled = busy
        b.setAttribute('aria-pressed', String(selected.has(id)))
      }
      const shown = rows.filter((r) => !r.b.hidden)
      const full = shown.length > 0 && shown.every((r) => selected.has(r.id))
      empty.hidden = shown.length > 0
      count.textContent = t(
        '已选 ' + selected.size + ' 只',
        selected.size + ' selected'
      )
      all.textContent = full
        ? t('取消全选', 'Deselect all')
        : t('全选', 'Select all')
      all.title = term
        ? t('仅操作搜索结果', 'Applies to search results')
        : all.textContent
      all.disabled = busy || !shown.length
      all.onclick = () => {
        for (const { id } of shown)
          full ? selected.delete(id) : selected.add(id)
        refresh()
      }
      save.disabled = busy || !selected.size
      close.disabled = busy
      q.disabled = busy
    }
    q.oninput = () => {
      refresh()
      list.scrollTop = 0
    }
    save.onclick = async () => {
      busy = true
      refresh()
      try {
        if (await desk.exportSkins([...selected])) d.close()
      } catch {
        alert(t('导出失败，请重试。', 'Export failed. Please try again.'))
      } finally {
        busy = false
        refresh()
        if (d.open) save.focus()
      }
    }
    d.oncancel = (e) => {
      if (busy) e.preventDefault()
    }
    d.onclick = (e) => {
      const r = d.getBoundingClientRect()
      if (
        !busy &&
        e.target === d &&
        (e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom)
      )
        d.close()
    }
    d.onclose = () => d.remove()
    d.append(head, field, list, foot)
    document.body.append(d)
    refresh()
    d.showModal()
    list
      .querySelector('[aria-pressed=true]')
      ?.scrollIntoView({ block: 'nearest' })
  }
  function gear(getState) {
    const b = el('button', 'manage-gear')
    b.title = getState().lang === 'en' ? 'Manage cats' : '管理猫咪'
    b.setAttribute('aria-label', b.title)
    b.append(icon('gear'))
    b.onclick = () => manage(getState)
    return b
  }
  function manage(getState) {
    const en = getState().lang === 'en',
      t = (zh, english) => (en ? english : zh)
    const d = el('dialog', 'skin-dialog'),
      head = el('header'),
      title = el('h2'),
      close = el('button', 'dismiss')
    d.id = 'manager'
    title.id = 'manage-title'
    title.tabIndex = -1
    title.autofocus = true
    d.setAttribute('aria-labelledby', title.id)
    close.append(icon('close'))
    close.setAttribute('aria-label', t('关闭', 'Close'))
    close.onclick = () => d.close()
    head.append(title, close)
    const tabs = el('div', 'manage-tabs'),
      field = el('label', 'find'),
      q = el('input'),
      list = el('div', 'results'),
      foot = el('footer'),
      note = el('span', 'note')
    q.type = 'search'
    q.placeholder = t('搜索名字或猫种', 'Search name or breed')
    q.setAttribute('aria-label', q.placeholder)
    field.append(icon('search'), q)
    let removed = false,
      pending = null,
      busy = false,
      offset = 0
    function button(text, cls, fn) {
      const b = el('button', cls, text)
      b.onclick = fn
      return b
    }
    async function change(action, id) {
      if (busy) return
      busy = true
      d.querySelectorAll('button,input').forEach((b) => (b.disabled = true))
      try {
        if (!(await desk.manageCat(action, id))) throw Error()
        pending = null
      } catch {
        alert(
          t(
            '操作未完成，请重试。',
            'Could not update your cats. Please try again.'
          )
        )
      } finally {
        busy = false
        close.disabled = false
        q.disabled = false
        draw()
        title.focus()
      }
    }
    function back() {
      const id = pending
      pending = null
      draw()
      Array.from(list.children)
        .find((b) => b.dataset.id === id)
        ?.focus()
    }
    function confirm(id) {
      pending = id
      offset = list.scrollTop
      const s = getState(),
        custom = Object.hasOwn(s.skins, id),
        cat = PawArt.cats[id]
      title.textContent = t('确认驱逐', 'Remove cat')
      const box = el('div', 'summary')
      box.append(
        el(
          'strong',
          '',
          t('驱逐 「' + cat.zh + '」嘛？', 'Remove ' + cat.en + '?')
        ),
        el(
          'p',
          '',
          custom
            ? t('此猫咪移除后将无法找回', 'This custom cat cannot be restored.')
            : t(
                '可从「被逐出」恢复。',
                'You can restore this cat from Removed.'
              )
        )
      )
      if (id === s.prefs.cat) {
        const next = Object.entries(PawSkins.roster(s)).find(
          ([key]) => key !== id
        )
        if (next)
          box.append(
            el(
              'p',
              '',
              t(
                '桌宠将切换为' + next[1].zh + '。',
                'Your companion will switch to ' + next[1].en + '.'
              )
            )
          )
      }
      const cancel = button(t('取消', 'Cancel'), 'cancel', back)
      foot.replaceChildren(
        cancel,
        button(t('确认驱逐', 'Remove'), 'save danger', () =>
          change('expel', id)
        )
      )
      d.replaceChildren(head, box, foot)
      cancel.focus()
    }
    function draw() {
      const s = getState(),
        active = Object.entries(PawSkins.roster(s)),
        gone = s.expelled || []
      title.textContent = t('管理猫咪', 'Manage cats')
      tabs.replaceChildren()
      for (const [flag, label, n] of [
        [false, t('我的猫咪', 'My cats'), active.length],
        [true, t('被逐出', 'Removed'), gone.length]
      ]) {
        const tab = button(label + ' ' + n, '', () => {
          removed = flag
          q.value = ''
          offset = 0
          draw()
          tabs.children[Number(flag)].focus()
        })
        tab.setAttribute('aria-pressed', String(flag === removed))
        tabs.append(tab)
      }
      const cats = removed ? gone.map((id) => [id, PawArt.cats[id]]) : active,
        last = !removed && cats.length === 1
      const rows = cats.map(([id, c]) => {
        const b = button('', 'entry', () =>
          removed ? change('restore', id) : confirm(id)
        )
        b.dataset.id = id
        b.disabled = last
        const copy = el('span', 'copy'),
          name = c[en ? 'en' : 'zh']
        copy.append(
          el('strong', '', name),
          el('small', '', c.breed[en ? 0 : 1])
        )
        b.append(portrait(id), copy)
        if (id === s.prefs.cat)
          b.append(el('small', '', t('使用中', 'Current')))
        else if (Object.hasOwn(s.skins, id))
          b.append(el('small', '', t('自定义', 'Custom')))
        const action = removed ? t('恢复', 'Restore') : t('驱逐', 'Remove')
        b.append(
          el('span', removed ? 'restore' : 'minus', removed ? action : '−')
        )
        b.setAttribute('aria-label', action + (en ? ' ' : '') + name)
        return { b, terms: [c.zh, c.en, ...c.breed].join(' ').toLowerCase() }
      })
      const empty = el(
        'p',
        'empty',
        cats.length
          ? t('没有匹配的猫咪', 'No matching cats')
          : t(
              '被逐出的内置猫可以在这里恢复。',
              'Removed built-in cats can be restored here.'
            )
      )
      list.replaceChildren(...rows.map((r) => r.b), empty)
      function filter() {
        const term = q.value.trim().toLowerCase()
        for (const r of rows) r.b.hidden = !r.terms.includes(term)
        empty.hidden = rows.some((r) => !r.b.hidden)
      }
      q.oninput = () => {
        filter()
        list.scrollTop = 0
      }
      filter()
      note.textContent = last
        ? t('至少保留一只猫咪', 'Keep at least one cat')
        : removed
          ? t('恢复后会回到我的猫咪', 'Restored cats return to My cats')
          : t(
              '点选要驱逐的猫咪，再确认',
              'Choose a cat to remove, then confirm.'
            )
      foot.replaceChildren(note)
      d.replaceChildren(
        head,
        tabs,
        ...(cats.length ? [field, list, foot] : [empty])
      )
      list.scrollTop = offset
    }
    d.oncancel = (e) => {
      if (busy || pending) e.preventDefault()
      if (!busy && pending) back()
    }
    d.onclick = (e) => {
      const r = d.getBoundingClientRect()
      if (
        !busy &&
        e.target === d &&
        (e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom)
      )
        d.close()
    }
    d.onclose = () => {
      d.remove()
      document.querySelector('.manage-gear')?.focus()
    }
    draw()
    document.body.append(d)
    d.showModal()
  }
  globalThis.PawDialogs = { gear, exportSkins: open }
})()
