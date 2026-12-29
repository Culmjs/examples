import { mountSurface } from '/surface/mount.js'

const $ = id => document.getElementById(id)

const els = {
  deckList: $('deck-list'),
  scriptBadges: $('script-badges'),
  coveragePill: $('coverage-pill'),
  skippedNotice: $('skipped-notice'),
  metricOutline: $('metric-outline'),
  metricWeight: $('metric-weight'),
  metricFaces: $('metric-faces'),
  metricElements: $('metric-elements'),
  metricRev: $('metric-rev'),
  metricHalo: $('metric-halo'),
  activeDeckName: $('active-deck-name'),
  stage: $('surface-stage'),
  host: $('surface-host'),
  activityLog: $('activity-log'),
  fontsLoadedCount: $('fonts-loaded-count'),
  btnReplay: $('btn-replay'),
  btnDiagnostics: $('btn-diagnostics'),
  drawer: $('diagnostics-drawer'),
  streamSummary: $('stream-summary'),
  streamLog: $('stream-log'),
  describePreview: $('describe-preview'),
}

const state = {
  sessionId: null,
  deckId: 'lexicon',
  layout: 'desktop',
  lastPatchV: 0,
  decks: [],
  describeLoaded: false,
}

const patchQueue = []
let rafScheduled = false
let askedSnapshot = false

const view = mountSurface(els.host, {
  onAction: event => {
    void handleSurfaceAction(event)
  },
})

function enqueuePatches(patches) {
  for (const p of patches) {
    if (p) patchQueue.push(p)
  }
  if (rafScheduled) return
  rafScheduled = true
  requestAnimationFrame(() => {
    rafScheduled = false
    for (const patch of patchQueue.splice(0)) {
      const applied = view.patch(patch)
      if (applied) {
        askedSnapshot = false
        state.lastPatchV = patch.v
      } else if (!askedSnapshot && state.sessionId) {
        askedSnapshot = true
        void recoverSnapshot()
      }
    }
    updateFontLoadedStatus()
  })
}

async function recoverSnapshot() {
  const res = await fetch(`/api/snapshot?sessionId=${encodeURIComponent(state.sessionId)}`)
  const data = await res.json()
  if (data.ok && data.snapshot) enqueuePatches([data.snapshot])
}

async function postJson(url, payload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return res.json()
}

function logActivity(msg) {
  els.activityLog.textContent = msg
}

function updateFontLoadedStatus() {
  if (!document.fonts) return
  const loaded = [...document.fonts].filter(f => f.status === 'loaded')
  const families = [...new Set(loaded.map(f => f.family.replace(/^"|"$/g, '')))]
  els.fontsLoadedCount.textContent = `document.fonts: ${loaded.length} loaded (${families.join(', ') || 'warming'})`
}

function renderDecks(decks, activeId) {
  els.deckList.textContent = ''
  for (const d of decks) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = `deck-btn${d.id === activeId ? ' is-active' : ''}`
    btn.dataset.deckId = d.id

    const top = document.createElement('span')
    top.className = 'deck-btn-title'
    const title = document.createElement('span')
    title.textContent = d.title
    const count = document.createElement('span')
    count.className = 'deck-btn-count'
    count.textContent = `${d.cardCount} cards`
    top.append(title, count)

    const scripts = document.createElement('span')
    scripts.className = 'deck-btn-scripts'
    scripts.textContent = d.scriptsLabel

    btn.append(top, scripts)
    btn.addEventListener('click', () => {
      if (d.id !== state.deckId) void loadDeck(d.id, false)
    })
    els.deckList.append(btn)
  }
}

function renderScriptCoverage(analysis) {
  els.scriptBadges.textContent = ''
  const total = analysis.scripts.length
  const coveredCount = analysis.scripts.filter(s => s.covered).length

  els.coveragePill.textContent = `${coveredCount}/${total} covered`
  els.coveragePill.className = `coverage-pill ${analysis.allCovered ? 'badge-covered' : 'badge-missing'}`

  for (const item of analysis.scripts) {
    const row = document.createElement('div')
    row.className = `script-badge-item${item.covered ? '' : ' is-uncovered'}`
    row.dataset.script = item.script

    const left = document.createElement('div')
    left.className = 'script-badge-left'

    const name = document.createElement('span')
    name.className = 'script-name'
    name.textContent = item.script

    const meta = document.createElement('span')
    meta.className = 'script-font-meta'
    meta.textContent = item.covered
      ? item.coveredBy.map(f => f.family).slice(0, 2).join(', ')
      : 'No held font range covers this script'

    left.append(name, meta)

    const status = document.createElement('span')
    status.className = `script-status-dot ${item.covered ? 'badge-covered' : 'badge-missing'}`
    status.textContent = item.covered ? 'OK' : 'MISS'

    row.append(left, status)
    els.scriptBadges.append(row)
  }

  if (analysis.skippedKinds.length) {
    els.skippedNotice.classList.remove('is-hidden')
    const kinds = analysis.skippedKinds.map(k => `${k.kind} (${k.scripts.join(', ')})`).join('; ')
    els.skippedNotice.textContent = `Also found in: ${kinds}`
  } else {
    els.skippedNotice.classList.add('is-hidden')
  }
}

function renderTelemetry(data) {
  const m = data.metrics
  els.metricOutline.textContent = `OUTLINE v${data.outlineVersion}`
  els.metricWeight.textContent = m.hasFourDigitWeight ? '100-1000.woff2 ✓' : 'missing'
  els.metricFaces.textContent = `${m.fontFaceCount} rules`
  els.metricElements.textContent = `${m.elements}/160 · d${m.depth}`
  els.metricRev.textContent = `r${data.revision} · v${state.lastPatchV || data.snapshot?.v || data.patch?.v || 1}`
  els.metricHalo.textContent = m.hasHalo ? `paint-order ✓ (${m.sAtCount} s-at)` : 'none'

  const active = data.decks.find(d => d.id === data.deckId)
  if (active) els.activeDeckName.textContent = active.title

  if (data.streamReport) {
    const r = data.streamReport
    els.streamSummary.textContent = `${r.applied} sections · ${r.refused} refused · ${r.totalOutlineLines} lines`
    els.streamLog.textContent = ''
    for (const l of r.lines) {
      const lineEl = document.createElement('div')
      const opLabel =
        l.op && typeof l.op === 'object'
          ? `${l.op.op} ${l.op.node?.kind ? `${l.op.node.kind}.${l.op.node.id}` : l.op.id ?? ''}`.trim()
          : String(l.op ?? '')
      lineEl.textContent = `line ${l.line}: ${l.ok ? `OK (${opLabel})` : `REFUSED (${l.problems?.[0]?.message ?? ''})`}`
      els.streamLog.append(lineEl)
    }
  }
}

function setLayoutUi(layout) {
  state.layout = layout
  els.stage.classList.remove('layout-desktop', 'layout-tablet', 'layout-phone')
  els.stage.classList.add(`layout-${layout}`)
  for (const btn of document.querySelectorAll('.seg-btn')) {
    btn.classList.toggle('is-active', btn.dataset.layout === layout)
  }
}

function applyPayload(data, patchesToApply) {
  state.sessionId = data.sessionId
  state.deckId = data.deckId
  state.decks = data.decks
  setLayoutUi(data.layout)
  if (patchesToApply?.length) enqueuePatches(patchesToApply)
  renderDecks(data.decks, data.deckId)
  renderScriptCoverage(data.scriptAnalysis)
  renderTelemetry(data)
}

async function init() {
  const data = await postJson('/api/session', { deckId: 'lexicon', layout: 'desktop' })
  if (!data.ok) {
    logActivity(`Failed to initialize surface: ${data.error ?? 'unknown'}`)
    return
  }
  applyPayload(data, [data.initialSnapshot, ...data.patches])
  logActivity(
    `Streamed "${data.deckId}" via OUTLINE_VERSION ${data.outlineVersion} (${data.streamReport.applied} sections, ${data.metrics.fontFaceCount} @font-face rules)`,
  )
  if (document.fonts?.ready) {
    document.fonts.ready.then(updateFontLoadedStatus)
  }
}

async function loadDeck(deckId, replaySlow = false) {
  logActivity(`Streaming deck "${deckId}" via Outline v2…`)
  const data = await postJson('/api/deck', {
    sessionId: state.sessionId,
    deckId,
    layout: state.layout,
  })
  if (!data.ok) {
    logActivity(`Deck switch failed: ${data.error ?? 'unknown'}`)
    return
  }

  if (replaySlow && data.patches?.length) {
    applyPayload(data, [data.initialSnapshot])
    for (const patch of data.patches) {
      await new Promise(r => setTimeout(r, 70))
      enqueuePatches([patch])
    }
  } else {
    applyPayload(data, [data.initialSnapshot, ...data.patches])
  }
  logActivity(
    `Deck "${deckId}" streamed via Outline v2 (${data.streamReport.applied} sections, 0 refused, ${data.metrics.fontFaceCount} @font-face rules)`,
  )
}

async function switchLayout(layout) {
  if (!state.sessionId || layout === state.layout) return
  const data = await postJson('/api/layout', { sessionId: state.sessionId, layout })
  if (!data.ok) {
    logActivity(`setLayout("${layout}") refused: ${data.problems?.[0]?.message ?? data.error}`)
    return
  }
  applyPayload(data, [data.patch])
  logActivity(`surface.setLayout("${layout}") applied cleanly — revision stayed r${data.revision}`)
}

async function handleSurfaceAction(event) {
  if (!state.sessionId) return
  logActivity(`onAction(${event.kind}: ${event.action ?? event.href ?? ''})…`)
  const data = await postJson('/api/action', { sessionId: state.sessionId, event })
  if (!data.ok) {
    logActivity(`Action refused: ${data.error ?? data.problems?.[0]?.message ?? 'unknown'}`)
    return
  }
  const list = data.patches ?? (data.patch ? [data.patch] : [])
  applyPayload(data, list)
  logActivity(`onAction(${event.kind}: ${event.action}) -> ${data.summary}`)
}

async function loadDiagnostics() {
  if (state.describeLoaded) return
  const res = await fetch('/api/describe')
  const data = await res.json()
  if (!data.ok) return
  state.describeLoaded = true
  els.describePreview.textContent = data.describeText
}

// Event wiring
for (const btn of document.querySelectorAll('.seg-btn')) {
  btn.addEventListener('click', () => void switchLayout(btn.dataset.layout))
}

els.btnReplay.addEventListener('click', () => {
  void loadDeck(state.deckId, true)
})

els.btnDiagnostics.addEventListener('click', () => {
  const willOpen = els.drawer.classList.contains('is-hidden')
  els.drawer.classList.toggle('is-hidden', !willOpen)
  els.btnDiagnostics.classList.toggle('is-open', willOpen)
  els.btnDiagnostics.setAttribute('aria-expanded', String(willOpen))
  if (willOpen) void loadDiagnostics()
})

void init()
