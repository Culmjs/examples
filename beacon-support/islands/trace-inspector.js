/**
 * Beacon Cloud — Live Trace & Latency Inspector Island
 *
 * Mounts over CulmJS `keep: true` fallback nodes using stable `#w-<node id>` hooks,
 * fetches live trace telemetry from `/api/incidents` under `fetch: "self"`,
 * and answers WebMCP `culm-act` events (`analyze_traces`, `inspect_trace_id`).
 */

const REGIONS = [
  { value: 'all', label: 'All regions' },
  { value: 'us-east-1', label: 'us-east-1 · N. Virginia' },
  { value: 'us-west-2', label: 'us-west-2 · Oregon' },
  { value: 'eu-west-1', label: 'eu-west-1 · Dublin' },
  { value: 'ap-northeast-1', label: 'ap-northeast-1 · Tokyo' },
]

/**
 * Formats a selected trace and its child spans into a crisp monospace waterfall report.
 * @param {object} trace
 * @returns {string}
 */
function formatWaterfall(trace) {
  if (!trace) {
    return 'No trace selected. Click any row above or invoke inspect_trace_id.'
  }
  const header = [
    `TRACE ${trace.id}  |  ${trace.region}  |  ${trace.service}  |  HTTP ${trace.status}  |  ${trace.latencyMs} ms`,
    `PATH  ${trace.method} ${trace.path}`,
    `NOTE  ${trace.message}`,
    '------------------------------------------------------------------------',
    'SPAN NAME                  OFFSET      DURATION    BAR',
  ]
  const total = Math.max(trace.latencyMs, 1)
  const lines = (trace.spans || []).map(span => {
    const label = String(span.name).padEnd(26, ' ')
    const offset = `${span.offsetMs}ms`.padStart(6, ' ')
    const dur = `${span.durationMs}ms`.padStart(9, ' ')
    const width = Math.max(1, Math.round((span.durationMs / total) * 24))
    const bar = '#'.repeat(width)
    return `${label} ${offset}   ${dur}    ${bar}`
  })
  return [...header, ...lines].join('\n')
}

/**
 * Helper to create a DOM element with attributes and text content safely (no innerHTML).
 */
function node(tag, props, text) {
  const element = document.createElement(tag)
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (key === 'style') {
        Object.assign(element.style, value)
      } else if (key === 'className') {
        element.className = value
      } else {
        element.setAttribute(key, String(value))
      }
    }
  }
  if (text !== undefined) {
    element.textContent = String(text)
  }
  return element
}

export default async function mount(el, settings = {}) {
  // Resolve `keep: true` stable `#w-<node id>` hooks inside the island
  const statusEl = el.querySelector('#w-tracestatus')
  const hintEl = el.querySelector('#w-tracefilterhint')
  const controlsEl = el.querySelector('#w-tracecontrols')
  const kpi50El = el.querySelector('#w-kpi50')
  const kpi95El = el.querySelector('#w-kpi95')
  const kpiErrEl = el.querySelector('#w-kpierr')
  const kpiCountEl = el.querySelector('#w-kpicount')
  const listEl = el.querySelector('#w-tracelist')
  const detailEl = el.querySelector('#w-tracedetailtxt')

  if (!statusEl || !controlsEl || !listEl || !detailEl) {
    throw new Error('Kept #w-* fallback hooks are missing from trace-inspector island')
  }

  const state = {
    region: typeof settings.defaultRegion === 'string' ? settings.defaultRegion : 'all',
    minLatencyMs: Number.isFinite(Number(settings.defaultMinLatency))
      ? Number(settings.defaultMinLatency)
      : 0,
    onlyErrors: false,
    traces: [],
    selectedId: null,
  }

  // Build interactive filter toolbar inside `#w-tracecontrols`
  controlsEl.textContent = ''
  const toolbar = node('div', {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '12px',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
  })

  const leftControls = node('div', {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '12px',
      alignItems: 'center',
    },
  })

  const regionWrap = node('label', {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      fontSize: '13px',
      fontWeight: '600',
      color: 'var(--s-ink)',
    },
  }, 'Region')

  const regionSelect = node('select', {
    'aria-label': 'Filter traces by region',
    style: {
      padding: '6px 10px',
      borderRadius: '6px',
      border: '1px solid var(--s-c-hairline, #CBD5E1)',
      background: 'var(--s-c-control-bg, var(--s-bg))',
      color: 'var(--s-ink)',
      fontFamily: 'var(--s-label, monospace)',
      fontSize: '12px',
    },
  })
  for (const opt of REGIONS) {
    const o = node('option', { value: opt.value }, opt.label)
    if (opt.value === state.region) o.selected = true
    regionSelect.append(o)
  }
  regionWrap.append(regionSelect)

  const latencyWrap = node('label', {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      fontSize: '13px',
      fontWeight: '600',
      color: 'var(--s-ink)',
    },
  }, 'Min ms')

  const latencyInput = node('input', {
    type: 'number',
    min: '0',
    max: '5000',
    step: '25',
    value: String(state.minLatencyMs),
    'aria-label': 'Minimum latency in milliseconds',
    style: {
      width: '88px',
      padding: '6px 8px',
      borderRadius: '6px',
      border: '1px solid var(--s-c-hairline, #CBD5E1)',
      background: 'var(--s-c-control-bg, var(--s-bg))',
      color: 'var(--s-ink)',
      fontFamily: 'var(--s-label, monospace)',
      fontSize: '12px',
    },
  })
  latencyWrap.append(latencyInput)

  const errWrap = node('label', {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      fontSize: '13px',
      fontWeight: '600',
      color: 'var(--s-ink)',
      cursor: 'pointer',
    },
  })
  const errCheck = node('input', {
    type: 'checkbox',
    'aria-label': 'Show only 5xx error traces',
  })
  errWrap.append(errCheck, document.createTextNode('Only 5xx errors'))

  leftControls.append(regionWrap, latencyWrap, errWrap)

  const refreshBtn = node('button', {
    type: 'button',
    style: {
      padding: '7px 14px',
      borderRadius: '6px',
      border: 'none',
      background: 'var(--s-brand, #5B21B6)',
      color: 'var(--s-c-on-brand, #FFFFFF)',
      fontSize: '12px',
      fontWeight: '600',
      cursor: 'pointer',
    },
  }, 'Run Query')

  toolbar.append(leftControls, refreshBtn)
  controlsEl.append(toolbar)

  function renderDetail(trace) {
    state.selectedId = trace ? trace.id : null
    const code = detailEl.querySelector('code') || detailEl
    code.textContent = formatWaterfall(trace)
  }

  function renderRows() {
    listEl.textContent = ''
    if (!state.traces.length) {
      listEl.append(
        node(
          'div',
          {
            style: {
              padding: '16px',
              borderRadius: '8px',
              border: '1px solid var(--s-c-hairline, #E2E8F0)',
              background: 'var(--s-bg)',
              color: 'var(--s-c-subtle, #475569)',
              fontSize: '14px',
            },
          },
          'No traces match the current region and latency filters.',
        ),
      )
      renderDetail(null)
      return
    }

    const maxLat = Math.max(...state.traces.map(t => t.latencyMs), 100)
    for (const trace of state.traces) {
      const isSelected = trace.id === state.selectedId
      const isErr = trace.status >= 500
      const isSlow = !isErr && trace.latencyMs >= 200
      const pillBg = isErr
        ? 'var(--s-c-danger-bg, #FEF2F2)'
        : isSlow
          ? 'var(--s-c-warn-bg, #FFFBEB)'
          : 'var(--s-c-teal-bg, #F0FDFA)'
      const pillInk = isErr
        ? 'var(--s-c-danger-ink, #991B1B)'
        : isSlow
          ? 'var(--s-c-warn-ink, #92400E)'
          : 'var(--s-c-teal-ink, #0F766E)'
      const barColor = isErr
        ? 'var(--s-c-danger-ink, #991B1B)'
        : isSlow
          ? 'var(--s-brand, #5B21B6)'
          : 'var(--s-c-teal-dot, #0D9488)'

      const row = node('button', {
        type: 'button',
        'data-trace-id': trace.id,
        'aria-pressed': String(isSelected),
        style: {
          display: 'grid',
          gridTemplateColumns: '110px 108px 1fr 140px 116px',
          gap: '12px',
          alignItems: 'center',
          width: '100%',
          textAlign: 'left',
          padding: '11px 14px',
          borderRadius: '8px',
          border: isSelected
            ? '1px solid var(--s-brand, #5B21B6)'
            : '1px solid var(--s-c-hairline, #E2E8F0)',
          background: isSelected
            ? 'var(--s-c-brand-soft, #F5F3FF)'
            : 'var(--s-bg)',
          color: 'var(--s-ink)',
          cursor: 'pointer',
          fontFamily: 'inherit',
        },
      })

      const idCol = node(
        'span',
        {
          style: {
            fontFamily: 'var(--s-label, monospace)',
            fontSize: '12px',
            fontWeight: '700',
            color: 'var(--s-brand, #5B21B6)',
          },
        },
        trace.id,
      )

      const regionCol = node(
        'span',
        {
          style: {
            fontFamily: 'var(--s-label, monospace)',
            fontSize: '12px',
            color: 'var(--s-c-subtle, #475569)',
          },
        },
        trace.region,
      )

      const pathCol = node(
        'span',
        {
          style: {
            fontSize: '13px',
            fontWeight: '500',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          },
        },
        `${trace.service} · ${trace.method} ${trace.path}`,
      )

      const barTrack = node('span', {
        style: {
          display: 'block',
          width: '100%',
          height: '8px',
          borderRadius: '999px',
          background: 'var(--s-c-surface-alt, #F1F5F9)',
          overflow: 'hidden',
        },
      })
      const barFill = node('span', {
        style: {
          display: 'block',
          height: '100%',
          width: `${Math.max(8, Math.round((trace.latencyMs / maxLat) * 100))}%`,
          borderRadius: '999px',
          background: barColor,
        },
      })
      barTrack.append(barFill)

      const statusCol = node(
        'span',
        {
          style: {
            justifySelf: 'end',
            fontFamily: 'var(--s-label, monospace)',
            fontSize: '11px',
            fontWeight: '700',
            padding: '4px 9px',
            borderRadius: '6px',
            whiteSpace: 'nowrap',
            background: pillBg,
            color: pillInk,
          },
        },
        `${trace.status} · ${trace.latencyMs}ms`,
      )

      row.append(idCol, regionCol, pathCol, barTrack, statusCol)
      row.addEventListener('click', () => {
        renderDetail(trace)
        renderRows()
      })
      listEl.append(row)
    }
  }

  /**
   * Fetches live traces from `/api/incidents` using same-origin `fetch: "self"`.
   */
  async function loadTraces() {
    const params = new URLSearchParams()
    if (state.region && state.region !== 'all') params.set('region', state.region)
    if (state.minLatencyMs > 0) params.set('minLatencyMs', String(state.minLatencyMs))
    if (state.onlyErrors) params.set('onlyErrors', 'true')

    statusEl.textContent = 'QUERYING /API/INCIDENTS TELEMETRY STREAM...'
    if (hintEl) {
      hintEl.textContent = `Region: ${state.region} · Threshold: >= ${state.minLatencyMs} ms${state.onlyErrors ? ' · 5xx only' : ''}`
    }

    try {
      const response = await fetch(`/api/incidents?${params.toString()}`, {
        headers: { accept: 'application/json' },
      })
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      const data = await response.json()
      state.traces = Array.isArray(data.traces) ? data.traces : []
      if (kpi50El) kpi50El.textContent = `${data.p50Ms ?? 0} ms`
      if (kpi95El) kpi95El.textContent = `${data.p95Ms ?? 0} ms`
      if (kpiErrEl) kpiErrEl.textContent = `${data.errorRatePct ?? 0}%`
      if (kpiCountEl) kpiCountEl.textContent = String(state.traces.length)
      statusEl.textContent = `LIVE TELEMETRY CONNECTED · ${state.traces.length} MATCHED SPANS`

      const chosen =
        state.traces.find(t => t.id === state.selectedId) || state.traces[0] || null
      state.selectedId = chosen ? chosen.id : null
      renderRows()
      renderDetail(chosen)

      return {
        region: state.region,
        minLatencyMs: state.minLatencyMs,
        onlyErrors: state.onlyErrors,
        count: state.traces.length,
        p50Ms: data.p50Ms ?? 0,
        p95Ms: data.p95Ms ?? 0,
        errorRatePct: data.errorRatePct ?? 0,
        traces: state.traces.map(t => ({
          id: t.id,
          region: t.region,
          service: t.service,
          status: t.status,
          latencyMs: t.latencyMs,
          path: t.path,
        })),
      }
    } catch (err) {
      statusEl.textContent = 'OFFLINE FALLBACK · START SERVER.MJS FOR LIVE /API/INCIDENTS'
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      }
    }
  }

  regionSelect.addEventListener('change', () => {
    state.region = regionSelect.value
    loadTraces()
  })
  latencyInput.addEventListener('change', () => {
    const parsed = Number(latencyInput.value)
    state.minLatencyMs = Number.isFinite(parsed) ? Math.max(0, Math.min(5000, parsed)) : 0
    latencyInput.value = String(state.minLatencyMs)
    loadTraces()
  })
  errCheck.addEventListener('change', () => {
    state.onlyErrors = errCheck.checked
    loadTraces()
  })
  refreshBtn.addEventListener('click', () => {
    loadTraces()
  })

  await loadTraces()

  // Register WebMCP `culm-act` handler once mounted
  const onAct = event => {
    const { name, input = {}, reply } = event.detail || {}
    if (name === 'analyze_traces') {
      event.preventDefault()
      if (typeof input.region === 'string') {
        state.region = input.region
        regionSelect.value = input.region
      }
      if (typeof input.minLatencyMs === 'number' && Number.isFinite(input.minLatencyMs)) {
        state.minLatencyMs = input.minLatencyMs
        latencyInput.value = String(input.minLatencyMs)
      }
      if (typeof input.onlyErrors === 'boolean') {
        state.onlyErrors = input.onlyErrors
        errCheck.checked = input.onlyErrors
      }
      loadTraces().then(result => reply(result))
      return
    }

    if (name === 'inspect_trace_id') {
      event.preventDefault()
      const targetId = String(input.traceId || '').trim()
      const match = state.traces.find(t => t.id === targetId) || null
      if (match) {
        renderDetail(match)
        renderRows()
      }
      reply({
        found: Boolean(match),
        traceId: targetId,
        trace: match
          ? {
              id: match.id,
              region: match.region,
              service: match.service,
              status: match.status,
              latencyMs: match.latencyMs,
              message: match.message,
              spans: match.spans,
            }
          : null,
      })
    }
  }

  el.addEventListener('culm-act', onAct)
  return () => {
    el.removeEventListener('culm-act', onAct)
  }
}
