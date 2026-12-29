import { mountSurface } from '/assets/mount.js'

const state = {
  cspViolations: [],
  rpcFrames: [],
  mcpInitialized: false,
  mcpAppInfo: null,
  mcpLastSize: null,
  mcpPendingSnapshot: null,
  mcpReqId: 100,
  mcpPendingReplies: new Map(),
  currentCaseId: 'elena-vance',
  currentLayout: 'desktop',
}

// Track every CSP violation under pure style-src 'self'
document.addEventListener('securitypolicyviolation', e => {
  state.cspViolations.push({
    effectiveDirective: e.effectiveDirective,
    blockedURI: e.blockedURI,
    violatedDirective: e.violatedDirective,
  })
  renderCspPill()
})

const elCaseTabs = document.getElementById('case-tabs')
const elRevPill = document.getElementById('rev-pill')
const elCspPill = document.getElementById('csp-pill')
const elCspDot = document.getElementById('csp-dot')
const elCspLabel = document.getElementById('csp-label')
const elStreamSummary = document.getElementById('stream-summary')
const elSurfaceStage = document.getElementById('surface-stage')
const elPrimaryMount = document.getElementById('primary-surface-mount')
const elMcpFrame = document.getElementById('mcp-apps-frame')
const elMcpDot = document.getElementById('mcp-status-dot')
const elMcpStatus = document.getElementById('mcp-status-text')
const elMcpUri = document.getElementById('mcp-uri')
const elMcpSize = document.getElementById('mcp-size-text')
const elRpcCount = document.getElementById('rpc-count')
const elEventFeed = document.getElementById('event-feed')

function renderCspPill() {
  const n = state.cspViolations.length
  elCspLabel.textContent = `style-src 'self' · ${n} CSP`
  elCspPill.classList.toggle('is-alert', n > 0)
  elCspDot.classList.toggle('is-ok', n === 0)
  elCspDot.classList.toggle('is-alert', n > 0)
}

function recordLocalFeed(tag, text, isAlert = false) {
  state.rpcFrames.unshift({
    time: new Date().toISOString().slice(11, 19),
    tag,
    text,
    isAlert,
  })
  if (state.rpcFrames.length > 40) state.rpcFrames.length = 40
  renderFeed()
}

function renderFeed(serverLog) {
  if (Array.isArray(serverLog)) {
    state.serverLog = serverLog
  }
  const combined = [
    ...state.rpcFrames.slice(0, 12).map(x => ({
      tag: x.tag,
      time: x.time,
      text: x.text,
      cls: x.isAlert ? 'is-alert' : 'is-rpc',
    })),
    ...(state.serverLog ?? []).slice(0, 10).map(x => ({
      tag: x.source,
      time: x.time,
      text: x.summary,
      cls: x.summary.includes('blocked') || x.summary.includes('rejected') ? 'is-alert' : '',
    })),
  ]
  elRpcCount.textContent = `${state.rpcFrames.length} RPC frames`
  elEventFeed.replaceChildren()
  for (const item of combined.slice(0, 16)) {
    const li = document.createElement('li')
    li.className = 'event-item'
    const head = document.createElement('div')
    head.className = 'event-item-head'
    const tagEl = document.createElement('span')
    tagEl.className = `event-tag ${item.cls}`.trim()
    tagEl.textContent = item.tag
    const timeEl = document.createElement('span')
    timeEl.className = 'event-time'
    timeEl.textContent = item.time
    head.append(tagEl, timeEl)
    const msgEl = document.createElement('div')
    msgEl.className = 'event-msg'
    msgEl.textContent = item.text
    li.append(head, msgEl)
    elEventFeed.append(li)
  }
}

// Mount the Primary Clinical Triage Surface via @culmjs/surface/mount
const primaryView = mountSurface(elPrimaryMount, {
  async onAction(event) {
    const resp = await fetch('/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }),
    })
    const data = await resp.json()
    if (data.patch) {
      const ok = primaryView.patch(data.patch)
      if (!ok) {
        await refreshFullState()
        return
      }
      elRevPill.textContent = `rev ${data.revision} · v ${data.patch.v}`
    }
    renderFeed(data.eventLog)
  },
})

function sendToMcpFrame(message) {
  if (!elMcpFrame.contentWindow) return
  elMcpFrame.contentWindow.postMessage({ jsonrpc: '2.0', ...message }, '*')
}

function sendMcpHostRequest(method, params) {
  return new Promise(resolve => {
    const id = ++state.mcpReqId
    state.mcpPendingReplies.set(id, msg => {
      resolve(msg)
    })
    recordLocalFeed('host→view', `${method} (id=${id})`)
    sendToMcpFrame({ id, method, params })
  })
}

function pushMcpSnapshot(snapshot) {
  state.mcpPendingSnapshot = snapshot
  if (!state.mcpInitialized) return
  recordLocalFeed('host→view', `ui/notifications/tool-result (v=${snapshot.v})`)
  sendToMcpFrame({
    method: 'ui/notifications/tool-result',
    params: { content: [], structuredContent: snapshot },
  })
}

// Real SEP-1865 MCP Apps JSON-RPC 2.0 Host Bridge
window.addEventListener('message', async ev => {
  if (ev.source !== elMcpFrame.contentWindow) return
  const m = ev.data
  if (!m || m.jsonrpc !== '2.0') return

  // Response to a host-initiated request (ping, unknown method, teardown)
  if (m.method === undefined && m.id !== undefined) {
    const cb = state.mcpPendingReplies.get(m.id)
    state.mcpPendingReplies.delete(m.id)
    const detail = m.error
      ? `error ${m.error.code}: ${m.error.message}`
      : `ok ${JSON.stringify(m.result)}`
    recordLocalFeed('view→host', `reply #${m.id}: ${detail}`, Boolean(m.error))
    if (cb) cb(m)
    return
  }

  if (m.method === 'ui/initialize') {
    state.mcpAppInfo = m.params?.appInfo ?? null
    recordLocalFeed(
      'view→host',
      `ui/initialize (${m.params?.appInfo?.name}@${m.params?.appInfo?.version}, proto ${m.params?.protocolVersion})`,
    )
    sendToMcpFrame({
      id: m.id,
      result: {
        protocolVersion: m.params?.protocolVersion ?? '2026-01-26',
        hostInfo: { name: 'CareFlow-Workbench', version: '0.1.0' },
        hostCapabilities: { openLinks: {}, serverTools: {} },
      },
    })
    return
  }

  if (m.method === 'ui/notifications/initialized') {
    state.mcpInitialized = true
    elMcpDot.className = 'status-dot is-ok'
    elMcpStatus.textContent = `Connected · ${state.mcpAppInfo?.name ?? 'culm-surface'} ${state.mcpAppInfo?.version ?? ''}`
    recordLocalFeed('view→host', 'ui/notifications/initialized')
    if (state.mcpPendingSnapshot) {
      pushMcpSnapshot(state.mcpPendingSnapshot)
    }
    return
  }

  if (m.method === 'ui/notifications/size-changed') {
    const w = m.params?.width ?? 0
    const h = m.params?.height ?? 0
    state.mcpLastSize = { width: w, height: h }
    state.mcpSizeHistory = state.mcpSizeHistory ?? []
    state.mcpSizeHistory.push({ width: w, height: h })
    if (h > 0) {
      elMcpFrame.style.height = `${Math.max(340, h + 2)}px`
    }
    elMcpSize.textContent = `size: ${w}×${h}px`
    recordLocalFeed('view→host', `ui/notifications/size-changed (${w}×${h}px)`)
    return
  }

  if (m.method === 'tools/call') {
    const toolName = m.params?.name
    const toolArgs = m.params?.arguments
    recordLocalFeed(
      'view→host',
      `tools/call ${toolName} (${toolArgs?.event?.kind}:${toolArgs?.event?.action ?? toolArgs?.event?.href ?? ''})`,
    )
    const resp = await fetch('/api/mcp-apps/tool-call', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: toolName, arguments: toolArgs }),
    })
    const result = await resp.json()
    sendToMcpFrame({
      id: m.id,
      result: {
        isError: Boolean(result.isError),
        content: result.content ?? [],
        ...(result.structuredContent
          ? { structuredContent: result.structuredContent }
          : {}),
      },
    })
    recordLocalFeed(
      'host→view',
      `tools/call reply → structuredContent v=${result.structuredContent?.v ?? '—'}`,
      Boolean(result.isError),
    )
    if (result.eventLog) renderFeed(result.eventLog)
  }
})

function mountMcpIframe() {
  state.mcpInitialized = false
  elMcpDot.className = 'status-dot'
  elMcpStatus.textContent = 'Handshaking SEP-1865…'
  elMcpFrame.src = `/mcp-apps/view?t=${Date.now()}`
}

function applyFullState(data, reloadFrame = false) {
  state.currentCaseId = data.caseId
  state.currentLayout = data.layout

  // Render case selector pills
  elCaseTabs.replaceChildren()
  for (const c of data.cases) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = `case-btn${c.id === data.caseId ? ' is-active' : ''}`
    btn.dataset.caseId = c.id
    const dot = document.createElement('span')
    dot.className = `case-dot${c.acuityTone === 'accent' ? ' is-urgent' : ''}`
    const name = document.createElement('span')
    name.textContent = c.name
    const ac = document.createElement('span')
    ac.className = 'case-acuity'
    ac.textContent = c.acuityCode.split(' ')[0]
    btn.append(dot, name, ac)
    btn.addEventListener('click', () => switchCase(c.id))
    elCaseTabs.append(btn)
  }

  // Apply layout buttons
  elSurfaceStage.dataset.layout = data.layout
  for (const btn of document.querySelectorAll('[data-layout-btn]')) {
    btn.classList.toggle('is-active', btn.dataset.layoutBtn === data.layout)
  }

  // Patch primary surface
  primaryView.patch(data.primarySnapshot)
  elRevPill.textContent = `rev ${data.primaryRevision} · v ${data.primarySnapshot.v}`

  const m = data.streamMetrics
  elStreamSummary.textContent = `Outline v2 (${m.outlineOpsApplied} sections, ${m.outlineChars.toLocaleString()} chars vs ${m.coreJsonlChars.toLocaleString()} JSONL · −${m.charReductionPct}%) · 0 inline style attrs`

  // Update MCP Apps metadata bar & push snapshot
  const meta = data.mcpAppsMeta
  elMcpUri.textContent = `${meta.uri} · ${meta.actionToolName}`

  if (reloadFrame) {
    state.mcpPendingSnapshot = data.mcpSnapshot
    mountMcpIframe()
  } else {
    pushMcpSnapshot(data.mcpSnapshot)
  }

  renderFeed(data.eventLog)
}

async function refreshFullState(reloadFrame = false) {
  const resp = await fetch('/api/state')
  const data = await resp.json()
  applyFullState(data, reloadFrame)
}

async function switchCase(caseId) {
  const resp = await fetch('/api/case', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ caseId }),
  })
  const data = await resp.json()
  applyFullState(data, false)
}

async function switchLayout(layout) {
  const resp = await fetch('/api/layout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ layout }),
  })
  const data = await resp.json()
  if (!data.ok) return
  state.currentLayout = layout
  elSurfaceStage.dataset.layout = layout
  for (const btn of document.querySelectorAll('[data-layout-btn]')) {
    btn.classList.toggle('is-active', btn.dataset.layoutBtn === layout)
  }
  primaryView.patch(data.patch)
  elRevPill.textContent = `rev ${data.revision} · v ${data.patch.v}`
  renderFeed(data.eventLog)
}

// Wire controls
for (const btn of document.querySelectorAll('[data-layout-btn]')) {
  btn.addEventListener('click', () => switchLayout(btn.dataset.layoutBtn))
}

document.getElementById('add-symptom-btn').addEventListener('click', async () => {
  const samples = [
    ['Intermittent jaw tightness on deep breath', 'Logged 5m ago'],
    ['Resting palpitations lasting 2 minutes', 'Logged 12m ago'],
    ['Mild ankle swelling noted last evening', 'Logged yesterday'],
  ]
  const pick = samples[Math.floor(Math.random() * samples.length)]
  const resp = await fetch('/api/symptom/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: pick[0], onset: pick[1] }),
  })
  const data = await resp.json()
  if (data.ok && data.patch) {
    primaryView.patch(data.patch)
    elRevPill.textContent = `rev ${data.revision} · v ${data.patch.v}`
    renderFeed(data.eventLog)
  }
})

document.getElementById('mcp-ping-btn').addEventListener('click', () => {
  sendMcpHostRequest('ping', {})
})

document.getElementById('mcp-unknown-btn').addEventListener('click', () => {
  sendMcpHostRequest('resources/list', {})
})

document.getElementById('mcp-reload-btn').addEventListener('click', async () => {
  await sendMcpHostRequest('ui/resource-teardown', { reason: 'user-reload' })
  mountMcpIframe()
})

// Boot both primary surface and live MCP Apps iframe
await refreshFullState(true)
renderCspPill()
