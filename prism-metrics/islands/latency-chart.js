// Interactive Edge Latency Explorer — fetch: "self" island.
export default async function mount(el, settings) {
  const url = (settings && settings.url) || '/assets/telemetry.json'
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Telemetry fetch failed: HTTP ${response.status}`)

  const data = await response.json()
  const SVG_NS = 'http://www.w3.org/2000/svg'
  const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

  const createEl = (tag, css, text) => {
    const node = document.createElement(tag)
    if (css) node.style.cssText = css
    if (text != null) node.textContent = text
    return node
  }

  const createSvg = (tag, attrs, text) => {
    const node = document.createElementNS(SVG_NS, tag)
    for (const [key, value] of Object.entries(attrs)) {
      node.setAttribute(key, String(value))
    }
    if (text != null) node.textContent = text
    return node
  }

  let activeRegion =
    data.regions.find(r => r.id === (settings && settings.defaultRegion)) || data.regions[0]
  let activeMode = 'all'
  let hoveredIndex = data.labels.length - 1

  const wrapper = createEl('div', 'display:flex;flex-direction:column;gap:14px;width:100%')
  const toolbar = createEl(
    'div',
    'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px',
  )
  const regionBar = createEl('div', 'display:flex;flex-wrap:wrap;gap:6px')
  const modeBar = createEl('div', 'display:flex;gap:6px')
  toolbar.append(regionBar, modeBar)

  const summaryBar = createEl(
    'div',
    `display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;padding:12px 14px;border:1px solid var(--s-c-line,var(--s-line));border-radius:8px;font:500 12px/1.4 ${MONO}`,
  )

  const svg = createSvg('svg', {
    viewBox: '0 0 760 212',
    width: '100%',
    height: '212',
    role: 'img',
    'aria-label': 'Latency',
  })
  svg.style.cssText = 'display:block;width:100%;height:auto'

  const footer = createEl(
    'div',
    `display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font:500 12px/1.4 ${MONO};color:var(--s-muted)`,
  )

  const buttonStyle = active =>
    `font:600 12px/1 ${MONO};padding:7px 11px;border-radius:6px;cursor:pointer;border:1px solid ${
      active ? 'var(--s-c-brand-btn,var(--s-brand))' : 'var(--s-c-line,var(--s-line))'
    };background:${active ? 'var(--s-c-brand-btn,var(--s-brand))' : 'transparent'};color:${
      active ? '#ffffff' : 'var(--s-ink)'
    }`

  const addButton = (parent, label, onClick) => {
    const button = createEl('button', '', label)
    button.type = 'button'
    button.addEventListener('click', onClick)
    parent.append(button)
    return button
  }

  const regionButtons = data.regions.map(region => [
    region.id,
    addButton(regionBar, region.short, () => {
      activeRegion = region
      draw()
    }),
  ])

  const modeButtons = [
    ['all', 'All'],
    ['p99', 'p99'],
    ['p95', 'p95'],
    ['p50', 'p50'],
  ].map(([key, label]) => [
    key,
    addButton(modeBar, label, () => {
      activeMode = key
      draw()
    }),
  ])

  function draw() {
    regionButtons.forEach(([id, btn]) => {
      btn.style.cssText = buttonStyle(id === activeRegion.id)
      btn.setAttribute('aria-pressed', String(id === activeRegion.id))
    })
    modeButtons.forEach(([key, btn]) => {
      btn.style.cssText = buttonStyle(key === activeMode)
      btn.setAttribute('aria-pressed', String(key === activeMode))
    })

    summaryBar.textContent = ''
    const summaryItems = [
      ['REGION', activeRegion.name],
      [
        `AT ${data.labels[hoveredIndex]}`,
        `p99 ${activeRegion.p99[hoveredIndex].toFixed(2)}ms · p50 ${activeRegion.p50[hoveredIndex].toFixed(2)}ms`,
      ],
      ['THROUGHPUT', `${activeRegion.throughputK}k spans/s`],
      ['90D UPTIME', `${activeRegion.uptime} (${activeRegion.dropPct}% drop)`],
    ]
    summaryItems.forEach(([label, value]) => {
      const cell = createEl('div')
      cell.append(
        createEl('div', 'font-size:10px;letter-spacing:0.08em;color:var(--s-muted)', label),
        createEl('div', `font:700 13px/1.3 ${MONO};color:var(--s-ink);margin-top:2px`, value),
      )
      summaryBar.append(cell)
    })

    svg.textContent = ''
    const width = 760
    const height = 192
    const padLeft = 44
    const padRight = 26
    const padTop = 10
    const padBottom = 24
    const maxY = Math.max(1.2, Math.ceil(Math.max(...activeRegion.p99) * 10) / 10)
    const scaleX = i => padLeft + (i / (data.labels.length - 1)) * (width - padLeft - padRight)
    const scaleY = v => padTop + (1 - v / maxY) * (height - padTop - padBottom)

    const svgText = (x, y, anchor, content) =>
      createSvg(
        'text',
        { x, y, 'text-anchor': anchor, fill: 'var(--s-muted)', 'font-size': 11, 'font-family': MONO },
        content,
      )

    for (let step = 0; step <= 4; step++) {
      const val = (maxY * step) / 4
      const y = scaleY(val)
      svg.append(
        createSvg('line', {
          x1: padLeft,
          y1: y,
          x2: width - padRight,
          y2: y,
          stroke: 'var(--s-c-line,var(--s-line))',
          'stroke-dasharray': step ? '3 4' : '',
        }),
        svgText(padLeft - 8, y + 4, 'end', `${val.toFixed(1)}ms`),
      )
    }

    const series = [
      { key: 'p99', color: '#2563eb', area: true, width: 2.4 },
      { key: 'p95', color: '#6366f1', area: false, width: 1.7 },
      { key: 'p50', color: '#059669', area: false, width: 1.7 },
    ].filter(s => activeMode === 'all' || activeMode === s.key)

    series.forEach(({ key, color, area, width: strokeWidth }) => {
      const pts = activeRegion[key]
        .map((v, i) => `${scaleX(i).toFixed(1)},${scaleY(v).toFixed(1)}`)
        .join(' ')
      if (area) {
        const areaPath =
          `M${scaleX(0).toFixed(1)},${scaleY(0).toFixed(1)} ` +
          `L${pts.replaceAll(' ', ' L')} ` +
          `L${scaleX(activeRegion[key].length - 1).toFixed(1)},${scaleY(0).toFixed(1)} Z`
        svg.append(createSvg('path', { d: areaPath, fill: color, 'fill-opacity': 0.12 }))
      }
      svg.append(
        createSvg('polyline', {
          points: pts,
          fill: 'none',
          stroke: color,
          'stroke-width': strokeWidth,
          'stroke-linejoin': 'round',
        }),
        createSvg('circle', {
          cx: scaleX(hoveredIndex),
          cy: scaleY(activeRegion[key][hoveredIndex]),
          r: 4.5,
          fill: color,
          stroke: 'var(--s-bg)',
          'stroke-width': 2,
        }),
      )
    })

    svg.append(
      createSvg('line', {
        x1: scaleX(hoveredIndex),
        y1: padTop,
        x2: scaleX(hoveredIndex),
        y2: scaleY(0),
        stroke: 'var(--s-brand)',
        'stroke-width': 1,
        'stroke-dasharray': '2 3',
      }),
    )

    data.labels.forEach((label, i) => {
      if (i % 4 === 0 || i === data.labels.length - 1) {
        svg.append(svgText(scaleX(i), height - 4, 'middle', label))
      }
      const hit = createSvg('rect', {
        x: scaleX(i) - 14,
        y: padTop,
        width: 28,
        height: height - padTop - padBottom,
        fill: 'none',
        style: 'cursor:pointer;pointer-events:all',
      })
      const selectBucket = () => {
        hoveredIndex = i
        draw()
      }
      hit.addEventListener('mouseenter', selectBucket)
      hit.addEventListener('click', selectBucket)
      svg.append(hit)
    })

    footer.textContent = ''
    footer.append(
      createEl('span', '', `SOURCE: ${url} (fetch:self · connect-src self)`),
      createEl('span', '', 'p99 Cobalt · p95 Indigo · p50 Emerald · hover chart to scrub'),
    )
  }

  wrapper.append(toolbar, summaryBar, svg, footer)
  el.append(wrapper)
  draw()
}
