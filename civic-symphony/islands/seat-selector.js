/**
 * Harbor Symphony Hall — Interactive Auditorium Seating-Tier & Hold Island.
 *
 * Uses `keep: true` (enhancing Culm fallback nodes via `#w-<id>`) and
 * `fetch: "self"` (loading `/assets/seating.json` under the site's CSP).
 */
const SVG_NS = 'http://www.w3.org/2000/svg'

function svgEl(tag, attrs = {}, text) {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [key, value] of Object.entries(attrs)) {
    if (value !== undefined && value !== null) {
      node.setAttribute(key, String(value))
    }
  }
  if (text !== undefined) node.textContent = text
  return node
}

export default async function mount(el) {
  const response = await fetch('/assets/seating.json')
  if (!response.ok) {
    throw new Error(`Failed to load seating map: ${response.status}`)
  }
  const data = await response.json()
  const tiers = Array.isArray(data.tiers) ? data.tiers : []
  if (!tiers.length) return

  // Kept Culm fallback elements addressed by `#w-<id>` stable identifiers
  const stageSlot = el.querySelector('#w-seatstage')
  const staticDiagram = el.querySelector('#w-seatdiagram')
  const pickedEl = el.querySelector('#w-seatpicked')
  const priceEl = el.querySelector('#w-seatprice')
  const metaEl = el.querySelector('#w-seatmeta')
  const holdEl = el.querySelector('#w-seatholdnote')

  const state = {
    tierId: tiers[0].id,
    seats: 2,
    accessible: false,
    actCount: 0,
  }

  // Expose act dispatch count for automated verification that agentHost
  // rejects out-of-enum / out-of-range inputs BEFORE dispatching `culm-act`.
  el.dataset.actCount = '0'
  el.dataset.seatReady = 'true'

  const byId = id => tiers.find(t => t.id === id) || tiers[0]

  // Build interactive SVG seating-tier map without inline style attributes (CSP-clean)
  const svg = svgEl('svg', {
    viewBox: '0 0 560 272',
    role: 'img',
    'aria-label': 'Interactive Harbor Symphony Hall seating tier diagram',
    width: '100%',
  })
  svg.style.display = 'block'
  svg.style.maxWidth = '560px'
  svg.style.marginInline = 'auto'

  // Architectural velvet frame & stage canopy arc
  svg.append(
    svgEl('rect', {
      x: '2',
      y: '2',
      width: '556',
      height: '268',
      rx: '8',
      fill: '#181014',
      stroke: '#b68d40',
      'stroke-width': '1.2',
    }),
    svgEl('path', {
      d: 'M 150 56 Q 280 14 410 56 L 392 66 Q 280 32 168 66 Z',
      fill: '#6b1d2f',
      stroke: '#b68d40',
      'stroke-width': '1.5',
    }),
    svgEl(
      'text',
      {
        x: '280',
        y: '46',
        'text-anchor': 'middle',
        fill: '#fbf9f5',
        'font-size': '10.5',
        'font-weight': '700',
        'letter-spacing': '2.2',
      },
      'ORCHESTRA STAGE & ACOUSTIC CANOPY',
    ),
  )

  const tierShapes = new Map()
  const tierLabels = new Map()

  for (const tier of tiers) {
    const group = svgEl('g', {
      role: 'button',
      tabindex: '0',
      'data-tier': tier.id,
      'aria-label': `${tier.label}, ${tier.rows}, $${tier.price} per seat, ${tier.available} seats open`,
    })
    group.style.cursor = 'pointer'

    const path = svgEl('path', {
      d: tier.path,
      'stroke-width': '1.5',
    })
    const labels = []
    if (tier.id === 'mezzanine-box') {
      for (const cx of [74, 486]) {
        const t1 = svgEl(
          'text',
          {
            x: String(cx),
            y: '138',
            'text-anchor': 'middle',
            'font-size': '9.5',
            'font-weight': '700',
          },
          'BOXES',
        )
        const t2 = svgEl(
          'text',
          {
            x: String(cx),
            y: '151',
            'text-anchor': 'middle',
            'font-size': '9.5',
            'font-weight': '600',
          },
          `$${tier.price}`,
        )
        t1.style.pointerEvents = 'none'
        t2.style.pointerEvents = 'none'
        labels.push(t1, t2)
      }
    } else {
      const label = svgEl(
        'text',
        {
          x: '280',
          y: String(tier.labelY),
          'text-anchor': 'middle',
          'font-size': '11.5',
          'font-weight': '600',
        },
        `${tier.label.toUpperCase()} · $${tier.price} (${tier.available} left)`,
      )
      label.style.pointerEvents = 'none'
      labels.push(label)
    }

    const activate = () => {
      state.tierId = tier.id
      render()
      syncForm()
    }
    group.addEventListener('click', activate)
    group.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        activate()
      }
    })

    group.append(path, ...labels)
    svg.append(group)
    tierShapes.set(tier.id, path)
    tierLabels.set(tier.id, labels)
  }

  // Interactive tier & accessibility controls bar
  const bar = document.createElement('div')
  bar.style.display = 'flex'
  bar.style.flexWrap = 'wrap'
  bar.style.gap = '8px'
  bar.style.marginTop = '12px'
  bar.style.alignItems = 'center'

  const tierButtons = new Map()
  for (const tier of tiers) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.textContent = `${tier.label} · $${tier.price}`
    btn.style.padding = '6px 12px'
    btn.style.borderRadius = '4px'
    btn.style.border = '1px solid var(--s-line)'
    btn.style.cursor = 'pointer'
    btn.style.fontSize = '13px'
    btn.style.fontWeight = '600'
    btn.addEventListener('click', () => {
      state.tierId = tier.id
      render()
      syncForm()
    })
    bar.append(btn)
    tierButtons.set(tier.id, btn)
  }

  const accessBtn = document.createElement('button')
  accessBtn.type = 'button'
  accessBtn.style.padding = '6px 12px'
  accessBtn.style.borderRadius = '4px'
  accessBtn.style.border = '1px solid var(--s-brand)'
  accessBtn.style.cursor = 'pointer'
  accessBtn.style.fontSize = '13px'
  accessBtn.style.fontWeight = '600'
  accessBtn.addEventListener('click', () => {
    state.accessible = !state.accessible
    render()
    syncForm()
  })
  bar.append(accessBtn)

  // Replace the static fallback diagram inside the kept stage slot
  if (staticDiagram) {
    staticDiagram.hidden = true
    staticDiagram.style.display = 'none'
  }
  if (stageSlot) {
    stageSlot.append(svg, bar)
  } else {
    el.prepend(svg, bar)
  }

  function syncForm() {
    const sectionSelect = document.querySelector('[data-key="section"]')
    if (sectionSelect && sectionSelect.value !== state.tierId) {
      sectionSelect.value = state.tierId
      sectionSelect.dispatchEvent(new Event('change', { bubbles: true }))
    }
    const qtyInput = document.querySelector('[data-key="quantity"]')
    if (qtyInput && Number(qtyInput.value) !== state.seats) {
      qtyInput.value = String(state.seats)
      qtyInput.dispatchEvent(new Event('input', { bubbles: true }))
      qtyInput.dispatchEvent(new Event('change', { bubbles: true }))
    }
    const accessSelect = document.querySelector('[data-key="accessibility"]')
    if (accessSelect && state.accessible && accessSelect.value !== 'wheelchair') {
      accessSelect.value = 'wheelchair'
      accessSelect.dispatchEvent(new Event('change', { bubbles: true }))
    }
  }

  function render() {
    const active = byId(state.tierId)
    const subtotal = active.price * state.seats

    for (const tier of tiers) {
      const selected = tier.id === active.id
      const path = tierShapes.get(tier.id)
      const label = tierLabels.get(tier.id)
      const btn = tierButtons.get(tier.id)

      if (path) {
        path.setAttribute(
          'fill',
          selected
            ? '#6b1d2f'
            : state.accessible && tier.accessibleSeats >= 8
              ? '#3b2c20'
              : '#2a2226',
        )
        path.setAttribute('stroke', selected ? '#d9b266' : '#8a7456')
        path.setAttribute('stroke-width', selected ? '2.5' : '1.25')
      }
      if (label) {
        for (const t of label) t.setAttribute('fill', selected ? '#fbf9f5' : '#e8dec9')
      }
      if (btn) {
        btn.setAttribute('aria-pressed', String(selected))
        btn.style.background = selected ? 'var(--s-brand)' : 'transparent'
        btn.style.color = selected ? 'var(--s-bg)' : 'var(--s-ink)'
      }
    }

    accessBtn.setAttribute('aria-pressed', String(state.accessible))
    accessBtn.textContent = state.accessible
      ? 'Accessible Rows: Highlighted'
      : 'Highlight Accessible Rows'
    accessBtn.style.background = state.accessible
      ? 'var(--s-brand)'
      : 'transparent'
    accessBtn.style.color = state.accessible ? 'var(--s-bg)' : 'var(--s-ink)'

    if (pickedEl) {
      pickedEl.textContent = `${active.label} (${active.rows}) · ${state.seats} ${state.seats === 1 ? 'seat' : 'seats'}`
    }
    if (priceEl) {
      priceEl.textContent = `$${subtotal} estimated total ($${active.price}/seat · ${active.available} available)`
    }
    if (metaEl) {
      metaEl.textContent = state.accessible
        ? `${active.accessibleRows} (${active.accessibleSeats} wheelchair-accessible spaces)`
        : active.acoustics
    }
    if (holdEl) {
      holdEl.textContent = `Complimentary ${data.holdMinutes}-minute patron hold upon Box Office confirmation.`
    }
  }

  render()

  // Register WebMCP island `culm-act` listener only after mount succeeds
  const onAct = event => {
    const { name, input = {}, reply } = event.detail || {}
    if (name === 'selectSeatingTier') {
      event.preventDefault()
      state.actCount += 1
      el.dataset.actCount = String(state.actCount)
      if (typeof input.tier === 'string') state.tierId = input.tier
      if (typeof input.seats === 'number') state.seats = Math.round(input.seats)
      if (typeof input.accessible === 'boolean') state.accessible = input.accessible
      render()
      syncForm()
      const active = byId(state.tierId)
      reply({
        selectedTier: active.id,
        tierLabel: active.label,
        rows: active.rows,
        seats: state.seats,
        accessible: state.accessible,
        unitPrice: active.price,
        subtotal: active.price * state.seats,
        availableSeats: active.available,
        accessibleSeats: active.accessibleSeats,
        acousticNote: active.acoustics,
      })
      return
    }
    if (name === 'inspectHallAvailability') {
      event.preventDefault()
      state.actCount += 1
      el.dataset.actCount = String(state.actCount)
      const cap = typeof input.maxPrice === 'number' ? input.maxPrice : Infinity
      const matching = tiers
        .filter(t => t.price <= cap)
        .map(t => ({
          id: t.id,
          label: t.label,
          price: t.price,
          available: t.available,
          accessibleSeats: t.accessibleSeats,
        }))
      reply({
        hall: data.hall,
        season: data.season,
        maxPriceApplied: Number.isFinite(cap) ? cap : null,
        tiers: matching,
      })
    }
  }

  el.addEventListener('culm-act', onAct)
  return () => el.removeEventListener('culm-act', onAct)
}
