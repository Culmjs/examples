const NS = 'http://www.w3.org/2000/svg'

function svgEl(tag, attrs = {}, text) {
  const node = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v))
  }
  if (text !== undefined) node.textContent = text
  return node
}

export default async function mount(el) {
  const res = await fetch('/assets/workshops.json')
  if (!res.ok) throw new Error(`workshops.json failed (${res.status})`)
  const data = await res.json()
  const workshops = Array.isArray(data.workshops) ? data.workshops : []
  if (!workshops.length) throw new Error('Empty workshops matrix')

  let activeId = workshops[0].id
  let activeSeats = 1
  let hardwareLoan = false
  let filterTrack = 'all'
  let minOpen = 0
  let actCount = 0

  const stage = el.querySelector('#w-matrixstage')
  const pickedEl = el.querySelector('#w-selectedlab')
  const capEl = el.querySelector('#w-labcapacity')
  const prereqEl = el.querySelector('#w-labprereq')
  const roomEl = el.querySelector('#w-labroom')

  function renderMatrix() {
    if (!stage) return
    stage.textContent = ''
    const rowH = 66
    const pad = 12
    const w = 640
    const h = pad * 2 + workshops.length * rowH + 26
    const svg = svgEl('svg', {
      viewBox: `0 0 ${w} ${h}`,
      role: 'img',
      'aria-label': 'Interactive Systems Summit 27 workshop seat availability matrix',
      style: 'width:100%;height:auto;display:block;border-radius:4px',
    })

    svg.appendChild(
      svgEl('rect', {
        x: 0,
        y: 0,
        width: w,
        height: h,
        rx: 6,
        fill: 'var(--s-bg)',
        stroke: 'var(--s-line)',
        'stroke-width': 1,
      }),
    )

    // Legend row
    svg.appendChild(svgEl('rect', { x: 16, y: 12, width: 10, height: 10, rx: 2, fill: 'var(--s-brand)' }))
    svg.appendChild(
      svgEl(
        'text',
        { x: 32, y: 21, fill: 'var(--s-muted)', 'font-size': 11, 'font-family': 'var(--s-label)' },
        'Reserved seat',
      ),
    )
    svg.appendChild(svgEl('rect', { x: 148, y: 12, width: 10, height: 10, rx: 2, fill: 'var(--s-c-emeraldtext)' }))
    svg.appendChild(
      svgEl(
        'text',
        { x: 164, y: 21, fill: 'var(--s-muted)', 'font-size': 11, 'font-family': 'var(--s-label)' },
        'Open seat',
      ),
    )
    svg.appendChild(
      svgEl(
        'text',
        {
          x: w - 16,
          y: 21,
          'text-anchor': 'end',
          fill: 'var(--s-muted)',
          'font-size': 11,
          'font-family': 'var(--s-label)',
        },
        'Click any lab row to inspect seats',
      ),
    )

    workshops.forEach((ws, idx) => {
      const y = 32 + idx * rowH
      const selected = ws.id === activeId
      const matched =
        (filterTrack === 'all' || ws.track === filterTrack) && ws.openSeats >= minOpen
      const g = svgEl('g', {
        'data-workshop': ws.id,
        'data-track': ws.track,
        'data-selected': selected ? 'true' : 'false',
        'data-matched': matched ? 'true' : 'false',
        tabindex: '0',
        role: 'button',
        'aria-label': `${ws.code} ${ws.title}: ${ws.openSeats} of ${ws.capacity} seats open`,
        style: `cursor:pointer;opacity:${selected || matched ? '1' : '0.35'}`,
      })

      g.appendChild(
        svgEl('rect', {
          x: 12,
          y,
          width: w - 24,
          height: rowH - 8,
          rx: 5,
          fill: selected ? 'var(--s-c-indigosoft)' : 'var(--s-c-surface)',
          stroke: selected ? 'var(--s-brand)' : 'var(--s-line)',
          'stroke-width': selected ? 2 : 1,
        }),
      )

      g.appendChild(
        svgEl(
          'text',
          {
            x: 24,
            y: y + 22,
            fill: 'var(--s-brand)',
            'font-size': 11,
            'font-weight': 700,
            'font-family': 'var(--s-label)',
          },
          `${ws.code} · ${ws.trackLabel}`,
        ),
      )

      g.appendChild(
        svgEl(
          'text',
          {
            x: 24,
            y: y + 42,
            fill: 'var(--s-ink)',
            'font-size': 13,
            'font-weight': 700,
            'font-family': 'var(--s-head)',
          },
          ws.title,
        ),
      )

      // Seat grid (up to 36 blocks, 12 per row x 3 rows)
      const gridX = 368
      const cellW = 10
      const cellH = 8
      const gap = 3
      for (let i = 0; i < ws.capacity; i++) {
        const col = i % 18
        const row = Math.floor(i / 18)
        const isTaken = i < ws.taken
        g.appendChild(
          svgEl('rect', {
            x: gridX + col * (cellW + gap),
            y: y + 14 + row * (cellH + 4),
            width: cellW,
            height: cellH,
            rx: 2,
            fill: isTaken ? 'var(--s-brand)' : 'var(--s-c-emeraldtext)',
            opacity: isTaken ? '0.82' : '1',
          }),
        )
      }

      g.appendChild(
        svgEl(
          'text',
          {
            x: w - 24,
            y: y + 48,
            'text-anchor': 'end',
            fill: 'var(--s-c-emeraldtext)',
            'font-size': 11,
            'font-weight': 700,
            'font-family': 'var(--s-label)',
          },
          `${ws.openSeats}/${ws.capacity} open · EUR ${ws.feeEur}`,
        ),
      )

      const choose = () => {
        activeId = ws.id
        updateReadout()
        renderMatrix()
      }
      g.addEventListener('click', choose)
      g.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault()
          choose()
        }
      })
      svg.appendChild(g)
    })

    stage.appendChild(svg)
  }

  function updateReadout() {
    const ws = workshops.find(x => x.id === activeId) || workshops[0]
    const totalEur = ws.feeEur * activeSeats + (hardwareLoan ? 45 * activeSeats : 0)
    const fits = activeSeats <= ws.openSeats
    if (pickedEl) {
      pickedEl.textContent = `${ws.code}: ${ws.title} (${activeSeats} seat${activeSeats > 1 ? 's' : ''}${hardwareLoan ? ' + Hardware Loaner' : ''})`
    }
    if (capEl) {
      capEl.textContent = fits
        ? `EUR ${totalEur} lab total (EUR ${ws.feeEur}/seat · ${ws.openSeats} of ${ws.capacity} seats open)`
        : `Waitlist required: requested ${activeSeats} seats, only ${ws.openSeats} currently open`
    }
    if (prereqEl) {
      prereqEl.textContent = `Prerequisites: ${ws.prereq}`
    }
    if (roomEl) {
      roomEl.textContent = `${ws.schedule} · ${ws.room} · ${ws.instructor}`
    }
  }

  function onAct(ev) {
    const { name, input = {}, reply } = ev.detail || {}
    if (name !== 'selectWorkshop' && name !== 'queryWorkshopMatrix') return
    ev.preventDefault()
    actCount += 1
    el.dataset.actCount = String(actCount)

    if (name === 'selectWorkshop') {
      const found = workshops.find(w => w.id === (input.workshop || activeId)) || workshops[0]
      activeId = found.id
      if (typeof input.seats === 'number') activeSeats = Math.round(input.seats)
      if (typeof input.hardwareLoan === 'boolean') hardwareLoan = input.hardwareLoan
      updateReadout()
      renderMatrix()
      const totalEur = found.feeEur * activeSeats + (hardwareLoan ? 45 * activeSeats : 0)
      reply({
        ok: true,
        workshop: found.id,
        code: found.code,
        title: found.title,
        track: found.track,
        seats: activeSeats,
        openSeats: found.openSeats,
        available: activeSeats <= found.openSeats,
        hardwareLoan,
        totalEur,
        room: found.room,
      })
      return
    }

    if (name === 'queryWorkshopMatrix') {
      filterTrack = typeof input.track === 'string' ? input.track : 'all'
      minOpen = typeof input.minOpenSeats === 'number' ? input.minOpenSeats : 0
      const matching = workshops.filter(
        w => (filterTrack === 'all' || w.track === filterTrack) && w.openSeats >= minOpen,
      )
      if (matching.length && !matching.some(m => m.id === activeId)) {
        activeId = matching[0].id
      }
      updateReadout()
      renderMatrix()
      reply({
        ok: true,
        track: filterTrack,
        minOpenSeats: minOpen,
        count: matching.length,
        workshops: matching.map(w => ({
          id: w.id,
          code: w.code,
          title: w.title,
          track: w.track,
          openSeats: w.openSeats,
          capacity: w.capacity,
          feeEur: w.feeEur,
        })),
      })
    }
  }

  el.dataset.actCount = '0'
  updateReadout()
  renderMatrix()
  el.addEventListener('culm-act', onAct)
  el.dataset.matrixReady = 'true'

  return () => {
    el.removeEventListener('culm-act', onAct)
  }
}
