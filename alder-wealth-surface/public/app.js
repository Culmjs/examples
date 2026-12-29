import { mountSurface } from '/vendor/mount.js'

const state = {
  sessionId: null,
  scenarioId: 'tax-harvest',
  layout: 'desktop',
  look: 'day',
  spelling: 'outline',
  revision: 0,
  v: 0,
  cspViolations: [],
  streaming: false,
}

// Track any CSP violation in real time (zero unsafe-inline proof)
document.addEventListener('securitypolicyviolation', ev => {
  state.cspViolations.push({
    directive: ev.violatedDirective,
    effectiveDirective: ev.effectiveDirective,
    blockedURI: ev.blockedURI,
    sourceFile: ev.sourceFile,
    lineNumber: ev.lineNumber,
    sample: ev.sample,
  })
  renderCspBadge()
})

const hostEl = document.getElementById('surface-host')
const frameEl = document.getElementById('surface-frame')
const wellEl = document.getElementById('canvas-well')
const stageTitleEl = document.getElementById('stage-title')
const stageMetaEl = document.getElementById('stage-meta')
const wirePillEl = document.getElementById('wire-pill')
const actionBannerEl = document.getElementById('action-banner')
const actionBannerTextEl = document.getElementById('action-banner-text')
const drawerEl = document.getElementById('inspect-drawer')
const drawerTitleEl = document.getElementById('inspect-title')
const drawerContentEl = document.getElementById('inspect-content')

const statRevEl = document.getElementById('stat-rev')
const statVEl = document.getElementById('stat-v')
const statDepthEl = document.getElementById('stat-depth')
const statElemsEl = document.getElementById('stat-elems')
const statSatEl = document.getElementById('stat-sat')
const statWireEl = document.getElementById('stat-wire')
const cspBadgeEl = document.getElementById('csp-badge')

// Frame-batched patch drain per @culmjs/surface README
const patchQueue = []
let drainScheduled = false
let snapshotRequested = false

const view = mountSurface(hostEl, {
  onAction: event => {
    void handleSurfaceAction(event)
  },
})

function inspectShadowDom() {
  const sr = hostEl.shadowRoot
  if (!sr) return { sAtRules: [], inlineStyleAttrs: 0, sheets: 0 }
  const sAtRules = []
  for (const sheet of sr.adoptedStyleSheets ?? []) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.selectorText && /^\.s-at\d+$/.test(rule.selectorText)) {
          sAtRules.push(rule.cssText)
        }
      }
    } catch {}
  }
  const inlineStyleAttrs = sr.querySelectorAll('[style]').length
  return {
    sAtRules,
    inlineStyleAttrs,
    sheets: (sr.adoptedStyleSheets ?? []).length,
  }
}

function renderCspBadge() {
  const n = state.cspViolations.length
  cspBadgeEl.textContent = `CSP ${n}`
  cspBadgeEl.classList.toggle('has-error', n > 0)
}

function updateStats({ revision, v, depth, elements, wireBytes } = {}) {
  if (revision !== undefined) {
    state.revision = revision
    statRevEl.textContent = String(revision)
  }
  if (v !== undefined) {
    state.v = v
    statVEl.textContent = String(v)
  }
  if (depth !== undefined) statDepthEl.textContent = `${depth} / 16`
  if (elements !== undefined) statElemsEl.textContent = `${elements} / 160`
  if (wireBytes !== undefined) {
    statWireEl.textContent = `${(wireBytes / 1024).toFixed(1)} KB`
  }
  const domInfo = inspectShadowDom()
  statSatEl.textContent = String(domInfo.sAtRules.length)
}

function showBanner(msg) {
  actionBannerTextEl.textContent = msg
  actionBannerEl.classList.remove('is-hidden')
}

function enqueuePatches(patches) {
  patchQueue.push(...patches)
  if (drainScheduled) return
  drainScheduled = true
  requestAnimationFrame(() => {
    drainScheduled = false
    for (const patch of patchQueue.splice(0)) {
      const ok = view.patch(patch)
      if (ok) {
        snapshotRequested = false
        state.v = patch.v
        statVEl.textContent = String(patch.v)
      } else if (!snapshotRequested) {
        snapshotRequested = true
        void fetchSnapshot()
      }
    }
    const domInfo = inspectShadowDom()
    statSatEl.textContent = String(domInfo.sAtRules.length)
  })
}

async function fetchSnapshot() {
  if (!state.sessionId) return
  const res = await fetch(`/api/session/${state.sessionId}/snapshot`)
  const data = await res.json()
  if (data.ok && data.snapshot) {
    enqueuePatches([data.snapshot])
    updateStats({ revision: data.revision, v: data.snapshot.v })
  }
}

async function handleSurfaceAction(event) {
  if (!state.sessionId) return
  const res = await fetch(`/api/session/${state.sessionId}/action`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
  })
  const data = await res.json()
  if (!data.ok) {
    showBanner(`Server validation refused action: ${data.error ?? 'Unknown error'}`)
    return
  }
  if (Array.isArray(data.patches) && data.patches.length) {
    enqueuePatches(data.patches)
  }
  updateStats({ revision: data.revision, v: data.v })
  showBanner(data.summary)
}

async function streamScenario(scenarioId, spelling = state.spelling, delayMs = 20) {
  if (!state.sessionId) return
  state.scenarioId = scenarioId
  state.spelling = spelling
  state.streaming = true
  syncButtons('[data-scenario]', 'scenario', scenarioId)
  syncButtons('button[data-spelling]', 'spelling', spelling)
  actionBannerEl.classList.add('is-hidden')
  wirePillEl.textContent = `Streaming (${spelling === 'core' ? 'JSONL' : 'Outline v2'})…`

  const res = await fetch(`/api/session/${state.sessionId}/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenarioId, spelling, delayMs }),
  })
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  let donePayload = null

  const processBlock = block => {
    let evName = 'message'
    let dataLine = ''
    for (const line of block.split('\n')) {
      if (line.startsWith('event: ')) evName = line.slice(7).trim()
      else if (line.startsWith('data: ')) dataLine += line.slice(6)
    }
    if (!dataLine) return
    const payload = JSON.parse(dataLine)
    if (evName === 'snapshot') {
      enqueuePatches([payload.snapshot])
      updateStats({ revision: payload.revision, v: payload.snapshot.v })
    } else if (evName === 'patch') {
      enqueuePatches([payload.patch])
      updateStats({ revision: payload.revision, v: payload.v })
    } else if (evName === 'done') {
      donePayload = payload
    }
  }

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    let idx
    while ((idx = buf.indexOf('\n\n')) >= 0) {
      const block = buf.slice(0, idx)
      buf = buf.slice(idx + 2)
      if (block.trim()) processBlock(block)
    }
  }
  if (buf.trim()) processBlock(buf)

  // Flush final animation frame before returning telemetry
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  state.streaming = false

  if (donePayload) {
    stageTitleEl.textContent = donePayload.scenarioName
    const spellLabel = donePayload.spelling === 'core' ? 'JSON-lines' : 'Outline v2'
    stageMetaEl.textContent = `Server Mode · ${spellLabel} · Depth ${donePayload.depth}/16 · strict style-src 'self'`
    wirePillEl.textContent = `${donePayload.patches} patches · ${(donePayload.wireBytes / 1024).toFixed(1)} KB · ${donePayload.durationMs} ms`
    updateStats({
      revision: donePayload.revision,
      v: donePayload.v,
      depth: donePayload.depth,
      elements: donePayload.elements,
      wireBytes: donePayload.wireBytes,
    })
  }
  return donePayload
}

async function switchLayout(layout) {
  if (!state.sessionId) return null
  const res = await fetch(`/api/session/${state.sessionId}/layout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ layout }),
  })
  const data = await res.json()
  if (!data.ok) {
    showBanner(`setLayout("${layout}") refused: ${data.problems?.[0]?.message ?? 'error'}`)
    return data
  }
  state.layout = layout
  frameEl.dataset.layout = layout
  syncButtons('button[data-layout]', 'layout', layout)
  enqueuePatches([data.patch])
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  updateStats({ revision: data.revision, v: data.v })
  showBanner(
    `surface.setLayout("${layout}") applied in-place · revision held at ${data.revision} · patch v${data.v} (${data.vwPxMatches.join(', ')})`,
  )
  return data
}

async function switchLook(look) {
  if (!state.sessionId) return null
  const res = await fetch(`/api/session/${state.sessionId}/look`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ look }),
  })
  const data = await res.json()
  if (!data.ok) return data
  state.look = look
  wellEl.dataset.look = look
  frameEl.dataset.look = look
  syncButtons('button[data-look]', 'look', look)
  enqueuePatches([data.snapshot])
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  updateStats({
    revision: data.revision,
    v: data.v,
    depth: data.depth,
    elements: data.elements,
  })
  showBanner(`Switched Surface Look to ${look === 'evening' ? 'Alder Vault Evening' : 'Alder Editorial Day'} (inputs preserved).`)
  return data
}

function syncButtons(selector, attr, value) {
  for (const btn of document.querySelectorAll(selector)) {
    btn.classList.toggle('is-active', btn.dataset[attr] === value)
  }
}

async function openDescribeInspector() {
  const res = await fetch('/api/describe')
  const data = await res.json()
  drawerTitleEl.textContent = `describeSurface() · description v${data.DESCRIBE_VERSION}, outline v${data.OUTLINE_VERSION}`
  drawerContentEl.textContent = [
    `=== OUTLINE v${data.outline.version} (${data.outline.text.length} / 6000 chars) ===`,
    data.outline.text,
    ``,
    `=== CORE JSONL v${data.core.version} (${data.core.text.length} / 6000 chars) ===`,
    data.core.text,
  ].join('\n')
  drawerEl.classList.remove('is-hidden')
}

// Wire controls
document.getElementById('scenario-list').addEventListener('click', ev => {
  const btn = ev.target.closest('[data-scenario]')
  if (!btn) return
  const scenarioId = btn.dataset.scenario
  syncButtons('[data-scenario]', 'scenario', scenarioId)
  void streamScenario(scenarioId, state.spelling, 20)
})

for (const btn of document.querySelectorAll('button[data-layout]')) {
  btn.addEventListener('click', () => void switchLayout(btn.dataset.layout))
}

for (const btn of document.querySelectorAll('button[data-look]')) {
  btn.addEventListener('click', () => void switchLook(btn.dataset.look))
}

for (const btn of document.querySelectorAll('button[data-spelling]')) {
  btn.addEventListener('click', () => {
    const spelling = btn.dataset.spelling
    syncButtons('button[data-spelling]', 'spelling', spelling)
    void streamScenario(state.scenarioId, spelling, 20)
  })
}

document.getElementById('btn-restream').addEventListener('click', () => {
  void streamScenario(state.scenarioId, state.spelling, 20)
})
document.getElementById('btn-describe').addEventListener('click', () => {
  void openDescribeInspector()
})
document.getElementById('inspect-close').addEventListener('click', () => {
  drawerEl.classList.add('is-hidden')
})

// Boot session & stream default hero scenario
async function init() {
  const res = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ look: state.look, layout: state.layout }),
  })
  const data = await res.json()
  if (!data.ok) {
    wirePillEl.textContent = 'Session initialization failed'
    return
  }
  state.sessionId = data.sessionId
  enqueuePatches([data.snapshot])
  updateStats({ revision: data.revision, v: data.v })
  await streamScenario('tax-harvest', 'outline', 18)
}

void init()
