// Maison Edit — Real SEP-1865 JSON-RPC 2.0 MCP Apps Host Bridge
// Runs under pure `style-src 'self'; script-src 'self'` (ZERO inline styles or inline scripts).

const SVG_NS = 'http://www.w3.org/2000/svg'

const frameEl = document.getElementById('mcp-frame')
const frameShellEl = document.getElementById('iframe-shell')
const pillProtocolEl = document.getElementById('pill-protocol')
const pillCspEl = document.getElementById('pill-csp')
const metricHeightEl = document.getElementById('metric-height')
const metricWidthEl = document.getElementById('metric-width')
const metricMarginEl = document.getElementById('metric-margin')
const metricVEl = document.getElementById('metric-v')
const metricRevEl = document.getElementById('metric-rev')
const statCurrentEl = document.getElementById('stat-current')
const statPeakEl = document.getElementById('stat-peak')
const statDeltaEl = document.getElementById('stat-delta')
const heightEventCountEl = document.getElementById('height-event-count')
const heightChartEl = document.getElementById('height-chart')
const ledgerSubtotalEl = document.getElementById('ledger-subtotal')
const ledgerItemsEl = document.getElementById('ledger-items')
const reservationBoxEl = document.getElementById('reservation-box')
const reservationTextEl = document.getElementById('reservation-text')
const dossierPanelEl = document.getElementById('dossier-panel')
const dossierHrefEl = document.getElementById('dossier-href')
const dossierBodyEl = document.getElementById('dossier-body')
const rpcLogEl = document.getElementById('rpc-log')
const rpcCountEl = document.getElementById('rpc-count')

// Constructable stylesheet for dynamic iframe height under pure `style-src 'self'` (0 inline style attrs)
const dynamicSheet = new CSSStyleSheet()
document.adoptedStyleSheets = [...document.adoptedStyleSheets, dynamicSheet]

const state = {
  initialized: false,
  tornDown: false,
  appInfo: null,
  protocolVersion: null,
  activeStage: 'starter2',
  activeLayout: 'desktop',
  sizes: [],
  peakHeight: 0,
  lastHeight: 0,
  lastWidth: 0,
  rpcMessages: [],
  toolCalls: [],
  cspViolations: [],
  pendingRequests: new Map(),
  nextHostReqId: 1,
  atelier: null,
  resourceMeta: null,
}

// Track any CSP violation on the host document
document.addEventListener('securitypolicyviolation', ev => {
  state.cspViolations.push({
    source: 'host',
    violatedDirective: ev.violatedDirective,
    effectiveDirective: ev.effectiveDirective,
    blockedURI: ev.blockedURI,
  })
  updateCspPill()
})

function updateCspPill() {
  const n = state.cspViolations.length
  pillCspEl.textContent = `CSP: style-src 'self' · ${n} violation${n === 1 ? '' : 's'}`
}

function setFrameHeight(heightPx) {
  const clamped = Math.max(140, Math.round(heightPx))
  dynamicSheet.replaceSync(`#mcp-frame { height: ${clamped}px; }`)
}

function readFrameBodyMargin() {
  try {
    const doc = frameEl.contentDocument
    if (!doc?.body) return null
    return frameEl.contentWindow.getComputedStyle(doc.body).margin
  } catch {
    return null
  }
}

function attachFrameCspListener() {
  try {
    const doc = frameEl.contentDocument
    if (!doc || doc.__maisonCspBound) return
    doc.__maisonCspBound = true
    doc.addEventListener('securitypolicyviolation', ev => {
      state.cspViolations.push({
        source: 'iframe',
        violatedDirective: ev.violatedDirective,
        effectiveDirective: ev.effectiveDirective,
        blockedURI: ev.blockedURI,
      })
      updateCspPill()
    })
  } catch {
    // cross-origin fallback
  }
}

function logRpc(direction, payload) {
  const entry = {
    seq: state.rpcMessages.length + 1,
    direction,
    ts: new Date().toISOString().slice(11, 23),
    payload,
  }
  state.rpcMessages.push(entry)
  rpcCountEl.textContent = `${state.rpcMessages.length} frame${state.rpcMessages.length === 1 ? '' : 's'}`

  const li = document.createElement('li')
  li.className = `rpc-entry ${direction === 'in' ? 'rpc-entry-in' : 'rpc-entry-out'}`

  const head = document.createElement('div')
  head.className = 'rpc-head'

  const methodSpan = document.createElement('span')
  methodSpan.className = direction === 'out' ? 'rpc-method rpc-dir-out' : 'rpc-method'
  const arrow = direction === 'in' ? '← VIEW' : '→ HOST'
  const label =
    payload.method ??
    (payload.error
      ? `error ${payload.error.code} (#${payload.id})`
      : `result (#${payload.id})`)
  methodSpan.textContent = `${arrow} · ${label}`

  const tsSpan = document.createElement('span')
  tsSpan.className = 'mono-tag'
  tsSpan.textContent = entry.ts

  head.append(methodSpan, tsSpan)

  const detail = document.createElement('div')
  detail.className = 'rpc-detail'
  detail.textContent = summarizePayload(payload)

  li.append(head, detail)
  rpcLogEl.prepend(li)
  while (rpcLogEl.children.length > 40) {
    rpcLogEl.lastElementChild?.remove()
  }
}

function summarizePayload(msg) {
  if (msg.method === 'ui/notifications/size-changed') {
    return `width=${msg.params?.width}px height=${msg.params?.height}px`
  }
  if (msg.method === 'ui/initialize') {
    return `app=${msg.params?.appInfo?.name}@${msg.params?.appInfo?.version} proto=${msg.params?.protocolVersion}`
  }
  if (msg.method === 'tools/call') {
    const ev = msg.params?.arguments?.event
    return `${msg.params?.name} · ${ev?.kind ?? '?'}${ev?.action ? ':' + ev.action : ''}${ev?.row ? ' row=' + ev.row : ''}${ev?.href ? ' ' + ev.href : ''}`
  }
  if (msg.method === 'ui/notifications/tool-result') {
    const sc = msg.params?.structuredContent
    return `patch v=${sc?.v ?? '?'} from=${sc?.from ?? '?'} nodes=${sc?.nodes ? Object.keys(sc.nodes).length : 0}`
  }
  if (msg.result?.structuredContent) {
    const sc = msg.result.structuredContent
    return `structuredContent v=${sc.v} from=${sc.from} nodes=${Object.keys(sc.nodes ?? {}).length}`
  }
  if (msg.error) {
    return `${msg.error.code}: ${msg.error.message}`
  }
  return JSON.stringify(msg.params ?? msg.result ?? {}).slice(0, 110)
}

function postToView(message) {
  if (!frameEl.contentWindow) return
  const envelope = { jsonrpc: '2.0', ...message }
  logRpc('out', envelope)
  frameEl.contentWindow.postMessage(envelope, '*')
}

function requestView(method, params = {}) {
  const id = `host-${state.nextHostReqId++}`
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      state.pendingRequests.delete(id)
      reject(new Error(`Timeout waiting for ${method} reply`))
    }, 4000)
    state.pendingRequests.set(id, {
      resolve: val => {
        clearTimeout(timer)
        resolve(val)
      },
      reject: err => {
        clearTimeout(timer)
        reject(err)
      },
    })
    postToView({ id, method, params })
  })
}

function renderHeightChart() {
  while (heightChartEl.firstChild) heightChartEl.firstChild.remove()

  const W = 420
  const H = 176
  const padL = 42
  const padR = 18
  const padT = 18
  const padB = 26
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const samples = state.sizes.slice(-16)
  const maxVal = Math.max(400, ...samples.map(s => s.height), state.peakHeight)
  const ceilVal = Math.ceil(maxVal / 200) * 200

  // Horizontal gridlines
  for (let i = 0; i <= 4; i++) {
    const frac = i / 4
    const y = padT + plotH * (1 - frac)
    const val = Math.round(ceilVal * frac)
    const line = document.createElementNS(SVG_NS, 'line')
    line.setAttribute('x1', String(padL))
    line.setAttribute('x2', String(W - padR))
    line.setAttribute('y1', y.toFixed(1))
    line.setAttribute('y2', y.toFixed(1))
    line.setAttribute('class', 'chart-grid')
    heightChartEl.append(line)

    const lbl = document.createElementNS(SVG_NS, 'text')
    lbl.setAttribute('x', String(padL - 6))
    lbl.setAttribute('y', (y + 3).toFixed(1))
    lbl.setAttribute('text-anchor', 'end')
    lbl.setAttribute('class', 'chart-axis-text')
    lbl.textContent = `${val}`
    heightChartEl.append(lbl)
  }

  if (samples.length === 0) return

  const coords = samples.map((s, idx) => {
    const x =
      samples.length === 1
        ? padL + plotW / 2
        : padL + (idx / (samples.length - 1)) * plotW
    const y = padT + plotH * (1 - s.height / ceilVal)
    return { x, y, ...s }
  })

  // Area polygon under the height curve
  if (coords.length > 1) {
    const areaPts = [
      `${coords[0].x.toFixed(1)},${(padT + plotH).toFixed(1)}`,
      ...coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`),
      `${coords.at(-1).x.toFixed(1)},${(padT + plotH).toFixed(1)}`,
    ].join(' ')
    const area = document.createElementNS(SVG_NS, 'polygon')
    area.setAttribute('points', areaPts)
    area.setAttribute('class', 'chart-area')
    heightChartEl.append(area)

    const line = document.createElementNS(SVG_NS, 'polyline')
    line.setAttribute(
      'points',
      coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' '),
    )
    line.setAttribute('class', 'chart-line')
    heightChartEl.append(line)
  }

  const peakIdx = coords.findIndex(p => p.height === state.peakHeight)
  let lastLabelX = -100

  coords.forEach((c, idx) => {
    const prev = idx > 0 ? coords[idx - 1] : null
    const shrunk = prev !== null && c.height < prev.height

    const circle = document.createElementNS(SVG_NS, 'circle')
    circle.setAttribute('cx', c.x.toFixed(1))
    circle.setAttribute('cy', c.y.toFixed(1))
    circle.setAttribute('r', shrunk ? '4' : '3.2')
    circle.setAttribute('class', shrunk ? 'chart-point-shrink' : 'chart-point')
    heightChartEl.append(circle)

    // Label key transition points with guaranteed spacing so numbers never collide
    const isFirst = idx === 0
    const isLast = idx === coords.length - 1
    const isPeak = idx === peakIdx
    const isMajorShrink = shrunk && prev && prev.height - c.height >= 100
    const wantLabel = isFirst || isLast || isPeak || isMajorShrink
    const farEnough = c.x - lastLabelX >= 48 || isLast
    if (wantLabel && farEnough) {
      lastLabelX = c.x
      const valTxt = document.createElementNS(SVG_NS, 'text')
      const placeBelow = isFirst && coords.length > 1 && coords[1].y < c.y - 16
      const ly = placeBelow ? Math.min(padT + plotH - 4, c.y + 15) : Math.max(13, c.y - 8)
      valTxt.setAttribute('x', c.x.toFixed(1))
      valTxt.setAttribute('y', ly.toFixed(1))
      valTxt.setAttribute(
        'text-anchor',
        isFirst ? 'start' : isLast ? 'end' : 'middle',
      )
      valTxt.setAttribute(
        'class',
        shrunk ? 'chart-val-label chart-val-shrink' : 'chart-val-label',
      )
      valTxt.textContent = `${c.height}px`
      heightChartEl.append(valTxt)
    }

    if (idx === 0 || idx === coords.length - 1 || idx === Math.floor(coords.length / 2)) {
      const stepLbl = document.createElementNS(SVG_NS, 'text')
      stepLbl.setAttribute('x', c.x.toFixed(1))
      stepLbl.setAttribute('y', String(H - 6))
      stepLbl.setAttribute('text-anchor', 'middle')
      stepLbl.setAttribute('class', 'chart-axis-text')
      stepLbl.textContent = `#${c.seq}`
      heightChartEl.append(stepLbl)
    }
  })
}

function renderAtelierState(atelier) {
  if (!atelier) return
  state.atelier = atelier
  metricVEl.textContent = String(atelier.v ?? 0)
  metricRevEl.textContent = String(atelier.revision ?? 0)
  ledgerSubtotalEl.textContent = atelier.subtotalFormatted ?? '€0'

  // Render Atelier Bag items
  while (ledgerItemsEl.firstChild) ledgerItemsEl.firstChild.remove()
  if (!atelier.bagItems || atelier.bagItems.length === 0) {
    const li = document.createElement('li')
    li.className = 'ledger-empty'
    li.textContent = 'No garments currently in the Atelier Bag.'
    ledgerItemsEl.append(li)
  } else {
    for (const item of atelier.bagItems) {
      const li = document.createElement('li')
      li.className = 'ledger-item'

      const left = document.createElement('span')
      const sku = document.createElement('span')
      sku.className = 'ledger-sku'
      sku.textContent = item.sku
      left.append(sku, document.createTextNode(item.name))

      const price = document.createElement('span')
      price.className = 'ledger-price'
      price.textContent = item.priceFormatted

      li.append(left, price)
      ledgerItemsEl.append(li)
    }
  }

  // Render reservation receipt
  if (atelier.lastReservation) {
    const r = atelier.lastReservation
    reservationBoxEl.classList.add('is-confirmed')
    reservationTextEl.textContent =
      `${r.refCode} · ${r.clientName} (${r.clientEmail}) · Delivery ${r.deliveryDate} · ${r.garmentCount} garment bag${r.garmentCount === 1 ? '' : 's'} · ${r.subtotalFormatted}` +
      (r.courierNote ? ` · "${r.courierNote}"` : '')
  } else {
    reservationBoxEl.classList.remove('is-confirmed')
    reservationTextEl.textContent =
      'No delivery slot reserved yet. Submit the date-enabled checkout form inside the live MCP Apps frame.'
  }

  // Render intercepted goTo dossier
  if (atelier.lastDossier) {
    dossierPanelEl.classList.add('is-highlighted')
    dossierHrefEl.textContent = atelier.lastDossier.href
    dossierBodyEl.textContent = `${atelier.lastDossier.title} (${atelier.lastDossier.subtitle}) — ${atelier.lastDossier.body}`
  }
}

function recordSizeChange(width, height) {
  const seq = state.sizes.length + 1
  const entry = {
    seq,
    width,
    height,
    stage: state.activeStage,
    layout: state.activeLayout,
    ts: Date.now(),
  }
  state.sizes.push(entry)
  state.lastWidth = width
  state.lastHeight = height
  if (height > state.peakHeight) state.peakHeight = height

  // Host resizes the sandboxed iframe cleanly to match reported height (grow AND shrink!)
  setFrameHeight(height)

  const margin = readFrameBodyMargin()
  metricHeightEl.textContent = `${height}px`
  metricWidthEl.textContent = `${width}px`
  metricMarginEl.textContent = margin ?? '—'
  statCurrentEl.textContent = `${height} px`
  statPeakEl.textContent = `${state.peakHeight} px`
  const delta = height - state.peakHeight
  statDeltaEl.textContent = `${delta > 0 ? '+' : ''}${delta} px`
  heightEventCountEl.textContent = `${state.sizes.length} size-changed event${state.sizes.length === 1 ? '' : 's'}`

  renderHeightChart()
}

// Listen for SEP-1865 JSON-RPC 2.0 messages from the sandboxed MCP Apps view
window.addEventListener('message', async event => {
  if (event.source !== frameEl.contentWindow) return
  const msg = event.data
  if (!msg || msg.jsonrpc !== '2.0') return

  attachFrameCspListener()
  logRpc('in', msg)

  // Response to a host-initiated JSON-RPC request (ping, teardown, unknown method)
  if (msg.method === undefined && msg.id !== undefined) {
    const pending = state.pendingRequests.get(msg.id)
    if (pending) {
      state.pendingRequests.delete(msg.id)
      if (msg.error) pending.resolve({ error: msg.error })
      else pending.resolve({ result: msg.result })
    }
    return
  }

  // 1. Handshake: `ui/initialize`
  if (msg.method === 'ui/initialize') {
    state.appInfo = msg.params?.appInfo ?? null
    state.protocolVersion = msg.params?.protocolVersion ?? null
    postToView({
      id: msg.id,
      result: {
        protocolVersion: msg.params?.protocolVersion ?? '2026-01-26',
        hostInfo: { name: 'maison-edit-host', version: '1.0.0' },
        hostCapabilities: { serverTools: {}, openLinks: {} },
        hostContext: { theme: 'light', displayMode: 'inline' },
      },
    })
    return
  }

  // 2. Ready notification: `ui/notifications/initialized` -> push initial surface snapshot
  if (msg.method === 'ui/notifications/initialized') {
    state.initialized = true
    state.tornDown = false
    pillProtocolEl.textContent = `SEP-1865 · ${state.appInfo?.name ?? 'culm-surface'}`
    pillProtocolEl.classList.add('meta-pill-ready')
    const resp = await fetch('/api/state')
    const data = await resp.json()
    renderAtelierState(data.atelier)
    postToView({
      method: 'ui/notifications/tool-result',
      params: {
        content: data.content,
        structuredContent: data.structuredContent,
      },
    })
    return
  }

  // 3. Resize notification: `ui/notifications/size-changed`
  if (msg.method === 'ui/notifications/size-changed') {
    const w = Number(msg.params?.width ?? 0)
    const h = Number(msg.params?.height ?? 0)
    recordSizeChange(w, h)
    return
  }

  // 4. App action tool call: `tools/call` (`culm_surface_event`)
  if (msg.method === 'tools/call') {
    state.toolCalls.push(msg.params)
    try {
      const resp = await fetch('/api/mcp/tool-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(msg.params),
      })
      const data = await resp.json()
      if (data.atelier) renderAtelierState(data.atelier)
      postToView({
        id: msg.id,
        result: {
          isError: Boolean(data.isError),
          content: data.content ?? [],
          ...(data.structuredContent ? { structuredContent: data.structuredContent } : {}),
        },
      })
    } catch (err) {
      postToView({
        id: msg.id,
        result: {
          isError: true,
          content: [{ type: 'text', text: String(err) }],
        },
      })
    }
    return
  }
})

// Stage buttons (`starter2`, `stream6`, `collapse1`)
async function runStage(action) {
  state.activeStage = action
  document.querySelectorAll('[data-stage]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.stage === action)
  })
  const resp = await fetch('/api/stage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  })
  const data = await resp.json()
  if (data.atelier) renderAtelierState(data.atelier)
  if (data.structuredContent) {
    postToView({
      method: 'ui/notifications/tool-result',
      params: {
        content: data.content,
        structuredContent: data.structuredContent,
      },
    })
  }
  return data
}

// Layout buttons (`desktop`, `tablet`, `phone`)
async function runLayout(layout) {
  state.activeLayout = layout
  document.querySelectorAll('[data-layout]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.layout === layout)
  })
  frameShellEl.classList.toggle('is-tablet', layout === 'tablet')
  frameShellEl.classList.toggle('is-phone', layout === 'phone')

  const resp = await fetch('/api/stage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'layout', layout }),
  })
  const data = await resp.json()
  if (data.atelier) renderAtelierState(data.atelier)
  if (data.structuredContent) {
    postToView({
      method: 'ui/notifications/tool-result',
      params: {
        content: data.content,
        structuredContent: data.structuredContent,
      },
    })
  }
  return data
}

document.querySelectorAll('[data-stage]').forEach(btn => {
  btn.addEventListener('click', () => runStage(btn.dataset.stage))
})

document.querySelectorAll('[data-layout]').forEach(btn => {
  btn.addEventListener('click', () => runLayout(btn.dataset.layout))
})

document.getElementById('btn-ping').addEventListener('click', async () => {
  const reply = await requestView('ping', {})
  if (reply.result) {
    pillProtocolEl.textContent = `SEP-1865 · PONG OK`
  }
})

document.getElementById('btn-teardown').addEventListener('click', async () => {
  const reply = await requestView('ui/resource-teardown', { reason: 'host-requested' })
  if (reply.result) {
    state.tornDown = true
    pillProtocolEl.textContent = 'SEP-1865 · TORN DOWN'
    pillProtocolEl.classList.remove('meta-pill-ready')
  }
})

document.getElementById('btn-reload').addEventListener('click', () => {
  state.initialized = false
  state.tornDown = false
  pillProtocolEl.textContent = 'SEP-1865 · RELOADING'
  frameEl.src = '/mcp-app-frame?t=' + Date.now()
})

// Load MCP resource telemetry on boot, then mount the sandboxed MCP Apps frame AFTER the message listener is bound
fetch('/api/mcp/resource')
  .then(r => r.json())
  .then(meta => {
    state.resourceMeta = meta
  })

frameEl.src = '/mcp-app-frame'
