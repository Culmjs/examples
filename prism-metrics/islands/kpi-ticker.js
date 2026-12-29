// Live Edge Telemetry KPI Ticker — keep: true island.
// Progressively enhances the SSR KPI grid in place using stable #w-<node id> hooks.
export default function mount(el, settings) {
  const ids = ['#w-kpival1', '#w-kpival2', '#w-kpival3', '#w-kpival4']
  const values = ids.map(selector => el.querySelector(selector)).filter(Boolean)
  if (values.length < 4) return

  const baselines = [4.82, 0.74, 184.2, 99.998]
  const formatters = [
    v => `${v.toFixed(2)}M/s`,
    v => `${v.toFixed(2)} ms`,
    v => `${v.toFixed(1)}k`,
    v => `${v.toFixed(3)}%`,
  ]

  const createEl = (tag, css, text) => {
    const node = document.createElement(tag)
    if (css) node.style.cssText = css
    if (text != null) node.textContent = text
    return node
  }

  const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  const bar = createEl(
    'div',
    `display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding-top:10px;border-top:1px solid var(--s-c-line,var(--s-line));font:500 12px/1.4 ${mono};color:var(--s-muted)`,
  )
  const left = createEl('span', 'display:inline-flex;align-items:center;gap:8px')
  const dot = createEl(
    'span',
    'width:8px;height:8px;border-radius:99px;background:#059669;display:inline-block',
  )
  const status = createEl('span', '', 'LIVE STREAM · #w-<id> hooks · data-i-keep')
  const toggleBtn = createEl(
    'button',
    `font:600 12px/1 ${mono};color:var(--s-brand);background:transparent;border:1px solid var(--s-c-line,var(--s-line));border-radius:6px;padding:6px 12px;cursor:pointer`,
    'Pause stream',
  )
  toggleBtn.type = 'button'

  left.append(dot, status)
  bar.append(left, toggleBtn)
  el.append(bar)

  let paused = false
  let tick = 0

  const renderTick = () => {
    if (paused) return
    tick += 1
    const deltas = [
      Math.sin(tick * 0.7) * 0.14 + Math.cos(tick * 1.3) * 0.05,
      Math.sin(tick * 0.9) * 0.04,
      Math.cos(tick * 0.6) * 4.8,
      tick % 7 === 0 ? 0.001 : 0,
    ]
    values.forEach((node, index) => {
      node.style.fontVariantNumeric = 'tabular-nums'
      node.textContent = formatters[index](baselines[index] + deltas[index])
    })
    status.textContent = `LIVE STREAM · tick #${tick} · SSR preserved (#w-kpival1..4)`
  }

  toggleBtn.addEventListener('click', () => {
    paused = !paused
    toggleBtn.textContent = paused ? 'Resume stream' : 'Pause stream'
    dot.style.background = paused ? '#d97706' : '#059669'
  })

  const intervalMs = Math.max(400, Number(settings && settings.intervalMs) || 1400)
  const timerId = window.setInterval(renderTick, intervalMs)
  renderTick()

  return () => {
    window.clearInterval(timerId)
    bar.remove()
  }
}
