// Adds search, filters, sorting, columns and the shared detail sheet to the table the page already has.
export default function mount(el) {
  const $ = id => el.querySelector('#w-' + id.replace(/\./g, '\\.'))
  const wrap = $('vwrap')
  const body = $('vt').tBodies[0]
  const head = $('vhr')
  const rows = [...body.rows].slice(1).map(tr => {
    const t = [...tr.cells].map(c => c.textContent.trim())
    const part = name => tr.querySelector('#' + tr.id + '\\.' + name)
    const status = part('sta').textContent
    return { tr, part, bus: part('see').textContent, model: part('mod').textContent, status, soc: parseInt(t[2]), depot: t[3], route: t[4], range: parseInt(t[5]), out: t[6] }
  })
  const names = { road: 'On the road', charge: 'Charging', shop: 'Workshop', issue: 'Fault' }
  const q = $('vq').querySelector('input')
  const dep = $('vdep').querySelector('select')
  const move = $('shrt').querySelector('select')
  let sort = null
  let shown = rows
  let at = 0
  let extra = {}
  let timer
  fetch('/assets/fleet.json').then(r => r.json()).then(d => (extra = d)).catch(() => {})

  const draw = () => {
    const fs = wrap.dataset.sFs
    const words = q.value.trim().toLowerCase()
    shown = rows.filter(r => (fs === 'all' || r.status === names[fs]) && (!dep.value || r.depot === dep.value) && (!words || `${r.bus} ${r.model} ${r.route}`.toLowerCase().includes(words)))
    if (sort) shown.sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : a.bus - b.bus) * sort.dir)
    else shown.sort((a, b) => a.bus - b.bus)
    for (const r of rows) r.tr.hidden = !shown.includes(r)
    body.append(...shown.map(r => r.tr))
    wrap.dataset.sRows = shown.length ? 'some' : 'none'
    for (const b of $('seg').children) b.setAttribute('aria-pressed', b.id === 'w-sg' + fs)
  }
  const toast = text => {
    const box = $('toast')
    box.setAttribute('role', 'status')
    $('tot').textContent = text
    wrap.dataset.sToast = 'on'
    clearTimeout(timer)
    timer = setTimeout(() => (wrap.dataset.sToast = 'off'), 5000)
  }
  const fill = r => {
    at = shown.indexOf(r)
    const x = extra[r.bus] ?? {}
    const put = (id, v) => ($(id).textContent = v ?? 'No data')
    put('shh', 'Bus ' + r.bus)
    put('shs', `${r.model}, ${r.depot}. ${r.status}.`)
    put('shnote', x.note)
    put('fvsoc', r.soc + '%')
    put('fvrng', r.range + ' km')
    put('fvtmp', x.temp && x.temp + '°C')
    put('fvhea', x.health && x.health + '%')
    put('fvodo', x.odo && x.odo.toLocaleString('en-GB') + ' km')
    put('fvsee', x.seen)
    put('shnp', r.route === 'None' ? 'None booked while it is in the workshop' : `Route ${r.route} at ${r.out}`)
    if (x.trace) $('shsvg').querySelector('path').setAttribute('d', 'M' + x.trace.map((v, i) => `${i * 10} ${100 - v}`).join(' L'))
    move.value = r.route === 'None' ? '' : r.route
    $('shprev').disabled = at < 1
    $('shnextb').disabled = at > shown.length - 2
  }

  const keys = { sbus: 'bus', ssta: 'status', ssoc: 'soc', sdep: 'depot', srou: 'route', srng: 'range', sout: 'out' }
  for (const [id, key] of Object.entries(keys))
    $(id).addEventListener('click', () => {
      sort = sort?.key !== key ? { key, dir: 1 } : sort.dir === 1 ? { key, dir: -1 } : null
      for (const th of head.cells) th.removeAttribute('aria-sort')
      if (sort) $(id).closest('th').setAttribute('aria-sort', sort.dir > 0 ? 'ascending' : 'descending')
      draw()
    })
  for (const th of head.cells) th.scope = 'col'
  for (const [i, id] of [[3, 'cdepot'], [4, 'croute'], [5, 'crange'], [6, 'cout']])
    $(id).querySelector('input').addEventListener('change', e => {
      for (const tr of body.rows) tr.cells[i].hidden = !e.target.checked
    })
  q.setAttribute('aria-label', 'Search buses')
  dep.setAttribute('aria-label', 'Depot')
  q.addEventListener('input', draw)
  dep.addEventListener('change', draw)
  new MutationObserver(draw).observe(wrap, { attributes: true, attributeFilter: ['data-s-fs'] })
  $('vclr').addEventListener('click', () => {
    q.value = dep.value = ''
    wrap.dataset.sFs = 'all'
    draw()
    q.focus()
  })
  for (const r of rows) {
    const open = () => {
      fill(r)
      $('vsheet').showModal()
    }
    r.part('see').setAttribute('aria-label', 'Details of bus ' + r.bus)
    r.part('see').addEventListener('click', open)
    r.part('msee').addEventListener('click', () => {
      r.part('menu').hidePopover()
      open()
    })
    r.part('mcopy').addEventListener('click', () => {
      r.part('menu').hidePopover()
      navigator.clipboard?.writeText(r.bus).catch(() => {})
      toast(`Bus number ${r.bus} copied`)
    })
    r.part('mzap').addEventListener('click', () => {
      r.part('menu').hidePopover()
      toast(`Bus ${r.bus} is booked for the next free charger`)
    })
  }
  move.addEventListener('change', () => {
    const r = shown[at]
    if (!move.value) return
    r.route = move.value
    r.part('rou').textContent = r.route
    fill(r)
    toast(`Bus ${r.bus} moved to route ${r.route}`)
  })
  $('shprev').addEventListener('click', () => fill(shown[at - 1]))
  $('shnextb').addEventListener('click', () => fill(shown[at + 1]))
  $('shch2').addEventListener('click', () => {
    $('vsheet').close()
    toast(`Bus ${shown[at].bus} is booked for the next free charger`)
  })
  draw()
}
