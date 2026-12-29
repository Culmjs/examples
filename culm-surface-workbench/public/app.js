import { mountSurface } from '/vendor/culm-surface-mount.js'

const $ = id => document.getElementById(id)

const surfaceHost = $('surface-host')
const streamFeed = $('stream-feed')
const streamSummary = $('stream-summary')
const streamStateBadge = $('stream-state-badge')
const actionLogEl = $('action-log')
const actionCountEl = $('action-count')
const stageTitle = $('stage-title')
const stageSpelling = $('stage-spelling')
const stageLook = $('stage-look')
const stageFrameStats = $('stage-frame-stats')
const toastStack = $('toast-stack')

let currentScenario = 'incident'
let currentLook = 'dark'
let currentLayout = 'desktop'
let activeEventSource = null
let autoTelemetryTimer = null
let describeCache = null
let activeDescribeSpelling = 'core'
let appliedFrames = 0
let actionCount = 0

// Recommended rAF patch queue + automatic missed-patch snapshot() recovery
const patchQueue = []
let waitingFrame = false
let askedSnapshot = false

let toastTimer = null
function toast(message, tone = 'info') {
  toastStack.textContent = ''
  if (toastTimer) clearTimeout(toastTimer)
  const el = document.createElement('div')
  el.className = `toast ${tone}`
  el.textContent = message
  toastStack.appendChild(el)
  toastTimer = setTimeout(() => {
    el.remove()
    toastTimer = null
  }, 3600)
}

function addStreamRow({ seq, badge, badgeTone, code, detail, rowClass = '' }) {
  const row = document.createElement('div')
  row.className = `stream-row ${rowClass}`.trim()

  const seqEl = document.createElement('span')
  seqEl.className = 'stream-seq'
  seqEl.textContent = seq

  const pillEl = document.createElement('span')
  pillEl.className = `pill ${badgeTone}`
  pillEl.textContent = badge

  const codeEl = document.createElement('span')
  codeEl.className = 'stream-code'
  codeEl.textContent = code

  row.append(seqEl, pillEl, codeEl)

  if (detail) {
    const det = document.createElement('div')
    det.className = 'stream-detail'
    det.textContent = detail
    row.append(det)
  }

  streamFeed.appendChild(row)
  streamFeed.scrollTop = streamFeed.scrollHeight
}

function addActionLogEntry({ ts, event, summary, revision, isError = false }) {
  if (actionCount === 0) actionLogEl.textContent = ''
  actionCount += 1
  actionCountEl.textContent = String(actionCount)

  const item = document.createElement('div')
  item.className = 'action-item'

  const tsEl = document.createElement('span')
  tsEl.className = 'mono muted'
  tsEl.textContent = ts

  const kindTone =
    event.kind === 'submit'
      ? 'emerald'
      : event.kind === 'goTo'
        ? 'amber'
        : 'cyan'
  const kindEl = document.createElement('span')
  kindEl.className = `pill ${isError ? 'rose' : kindTone}`
  kindEl.textContent = event.kind

  const body = document.createElement('div')
  const sumEl = document.createElement('div')
  sumEl.textContent = summary
  const payEl = document.createElement('div')
  payEl.className = 'action-payload'
  payEl.textContent = JSON.stringify(event)
  body.append(sumEl, payEl)

  const revEl = document.createElement('span')
  revEl.className = 'mono muted'
  revEl.textContent = revision !== undefined ? `rev ${revision}` : ''

  item.append(tsEl, kindEl, body, revEl)
  actionLogEl.prepend(item)
}

function updateStats(payload) {
  if (!payload) return
  if (payload.scenario) currentScenario = payload.scenario
  if (payload.lookKey) currentLook = payload.lookKey
  if (payload.layout) currentLayout = payload.layout

  if (payload.metrics) {
    const m = payload.metrics
    $('stat-surface').textContent = m.surfaceId.slice(0, 8)
    $('stat-rev').textContent = String(m.revision)
    $('stat-v').textContent = `v${m.v}`
    $('stat-el').textContent = `${m.elements}/${m.maxElements}`
    $('stat-depth').textContent = `${m.depth}/${m.maxDepth}`
    if (typeof m.styleAttrs === 'number') {
      $('stage-csp').textContent = `style-src 'self' · ${m.styleAttrs} inline`
      $('stage-csp').title = `Pure strict CSP: ${m.sAtClasses} generated s-at<n> classes, ${m.styleAttrs} inline style attributes`
    }
  }

  if (payload.scenarioMeta) {
    stageTitle.textContent = payload.scenarioMeta.title
    stageSpelling.textContent =
      payload.scenarioMeta.spelling === 'outline' ? 'outline v2' : 'JSON-lines'
  }

  if (payload.lookName) {
    stageLook.textContent = payload.lookName
  }

  surfaceHost.classList.toggle('layout-tablet', currentLayout === 'tablet')
  surfaceHost.classList.toggle('layout-phone', currentLayout === 'phone')

  document.querySelectorAll('.scenario-card').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.scenario === currentScenario)
  })
  document.querySelectorAll('[data-look]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.look === currentLook)
  })
  document.querySelectorAll('[data-layout]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.layout === currentLayout)
  })
}

async function fetchSnapshotForRecovery(reason) {
  addStreamRow({
    seq: '↺',
    badge: 'RECOVER',
    badgeTone: 'amber',
    code: 'view.patch() returned false -> GET /api/snapshot',
    detail: reason,
    rowClass: 'deferred',
  })
  const res = await fetch('/api/snapshot')
  const json = await res.json()
  if (json.ok && json.snapshot) {
    updateStats(json)
    enqueuePatches([json.snapshot], true)
    toast(
      `Recovered cleanly from missed patch via snapshot() (from: 0, v: ${json.snapshot.v})`,
      'info',
    )
  }
}

const view = mountSurface(surfaceHost, {
  onAction: async event => {
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event }),
      })
      const json = await res.json()
      if (!json.ok) {
        addActionLogEntry({
          ts: new Date().toISOString().slice(11, 19),
          event,
          summary: `Server rejected: ${json.error ?? json.problems?.[0]?.message ?? 'unknown'}`,
          isError: true,
        })
        toast(json.error ?? 'Action rejected by server', 'err')
        return
      }
      addActionLogEntry(json.entry)
      updateStats(json)
      if (json.patch) enqueuePatches([json.patch])
      toast(json.entry.summary, 'info')
    } catch (err) {
      toast(`Action failed: ${err.message}`, 'err')
    }
  },
})

function enqueuePatches(patches, immediate = false) {
  if (!patches?.length) return
  patchQueue.push(...patches)
  stageFrameStats.textContent = `rAF: ${appliedFrames}f`

  const drain = () => {
    waitingFrame = false
    const batch = patchQueue.splice(0)
    if (!batch.length) return
    appliedFrames += 1
    for (const patch of batch) {
      let ok = false
      try {
        ok = view.patch(patch)
      } catch (err) {
        toast(`Mount refused patch: ${err.message}`, 'err')
        addStreamRow({
          seq: '!',
          badge: 'THROW',
          badgeTone: 'rose',
          code: err.message,
          rowClass: 'refused',
        })
        continue
      }
      if (ok) {
        askedSnapshot = false
      } else if (!askedSnapshot) {
        askedSnapshot = true
        fetchSnapshotForRecovery(
          `Expected continuous v, received gap patch (from: ${patch.from}, v: ${patch.v})`,
        )
      }
    }
    stageFrameStats.textContent = `rAF: ${appliedFrames}f`
  }

  if (immediate) {
    drain()
    return
  }
  if (waitingFrame) return
  waitingFrame = true
  requestAnimationFrame(drain)
}

function startScenarioStream(scenarioId, delay = 28) {
  if (activeEventSource) {
    activeEventSource.close()
    activeEventSource = null
  }
  currentScenario = scenarioId
  streamFeed.textContent = ''
  streamStateBadge.textContent = 'STREAMING'
  streamStateBadge.className = 'badge amber'
  streamSummary.textContent = 'connecting...'

  const es = new EventSource(
    `/api/stream?scenario=${encodeURIComponent(scenarioId)}&look=${encodeURIComponent(currentLook)}&delay=${delay}`,
  )
  activeEventSource = es

  es.addEventListener('init', e => {
    const payload = JSON.parse(e.data)
    updateStats(payload)
    enqueuePatches([payload.snapshot], true)
    streamSummary.textContent = `0 / ${payload.totalLines} lines`
    addStreamRow({
      seq: '0',
      badge: 'INIT',
      badgeTone: 'cyan',
      code: `surface=${payload.metrics.surfaceId.slice(0, 8)} spelling=${payload.spelling} (${payload.totalLines} lines)`,
    })
  })

  es.addEventListener('line', e => {
    const payload = JSON.parse(e.data)
    if (payload.metrics) updateStats({ metrics: payload.metrics })
    if (payload.patches?.length) enqueuePatches(payload.patches)

    if (payload.deferred) {
      addStreamRow({
        seq: String(payload.seq),
        badge: '1-LATE',
        badgeTone: 'amber',
        code: payload.raw,
        rowClass: 'deferred',
      })
    } else if (payload.lines.length) {
      const okCount = payload.lines.filter(l => l.ok).length
      const badCount = payload.lines.length - okCount
      const ops = payload.lines
        .filter(l => l.ok)
        .map(l => l.op.op)
        .join(',')
      addStreamRow({
        seq: String(payload.seq),
        badge: badCount ? 'REFUSED' : `OK×${okCount}`,
        badgeTone: badCount ? 'rose' : 'emerald',
        code: payload.raw,
        detail: badCount
          ? payload.lines.find(l => !l.ok)?.problems?.[0]?.message
          : `${ops} · ${(payload.patchBytes / 1024).toFixed(1)} KB patch`,
        rowClass: badCount ? 'refused' : '',
      })
    }
    streamSummary.textContent = `line ${payload.seq}`
  })

  es.addEventListener('complete', e => {
    const payload = JSON.parse(e.data)
    updateStats(payload)
    if (payload.patches?.length) enqueuePatches(payload.patches)
    streamStateBadge.textContent = 'LIVE'
    streamStateBadge.className = 'badge emerald'
    streamSummary.textContent = `${payload.applied} ops · ${(payload.totalPatchBytes / 1024).toFixed(1)} KB`
    addStreamRow({
      seq: '✓',
      badge: 'CLOSE',
      badgeTone: 'emerald',
      code: `applied=${payload.applied} refused=${payload.refused} raw=${payload.rawChars} chars`,
      detail: `Final flush emitted ${payload.patches.length} patch(es); total wire ${(payload.totalPatchBytes / 1024).toFixed(1)} KB`,
    })
    es.close()
    activeEventSource = null
  })

  es.onerror = () => {
    if (es.readyState === EventSource.CLOSED) return
    streamStateBadge.textContent = 'ERROR'
    streamStateBadge.className = 'badge rose'
    es.close()
    activeEventSource = null
  }
}

async function renderDescribeTab() {
  if (!describeCache) {
    const res = await fetch('/api/describe')
    describeCache = await res.json()
  }
  const entry =
    activeDescribeSpelling === 'outline'
      ? describeCache.outline
      : describeCache.core
  $('desc-stats').textContent = entry.ok
    ? `${entry.chars.toLocaleString()} / ${describeCache.limitChars.toLocaleString()} chars · v${entry.version} · Incident JSON=${describeCache.streamLengths.incidentJsonChars}c · Capacity Outline=${describeCache.streamLengths.capacityOutlineChars}c`
    : `Refused: ${entry.problems?.[0]?.message}`

  $('desc-output').textContent = entry.ok
    ? entry.text
    : JSON.stringify(entry.problems, null, 2)
}

async function triggerTelemetryTick() {
  const res = await fetch('/api/telemetry', { method: 'POST' })
  const json = await res.json()
  updateStats(json)
  if (json.skipped) {
    toast(json.message, 'warn')
    return
  }
  if (json.patch) {
    enqueuePatches([json.patch])
    addStreamRow({
      seq: `T${json.telemetryTick}`,
      badge: 'setData',
      badgeTone: 'cyan',
      code: `p99=${json.data.values.p99Latency} err=${json.data.values.errorRate} · patch v${json.patch.v}`,
      detail: `Updated ${Object.keys(json.patch.nodes).length} changed node(s) without rebuilding form DOM`,
    })
  }
}

async function triggerLayoutSwitch(nextLayout) {
  const res = await fetch('/api/layout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ layout: nextLayout }),
  })
  const json = await res.json()
  if (!json.ok) {
    toast(json.problems?.[0]?.message ?? 'Layout switch failed', 'err')
    return
  }
  updateStats(json)
  if (json.patch) enqueuePatches([json.patch], true)
  addStreamRow({
    seq: '⊞',
    badge: 'LAYOUT',
    badgeTone: 'cyan',
    code: `surface.setLayout('${nextLayout}') -> patch v${json.patch.v}`,
    detail: `Revision stayed at rev=${json.metrics.revision} (revisionKept=${json.revisionKept}); zero recreate!`,
  })
}

async function triggerLookSwitch(look) {
  const res = await fetch('/api/look', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ look }),
  })
  const json = await res.json()
  if (!json.ok) {
    toast('Look switch failed', 'err')
    return
  }
  updateStats(json)
  enqueuePatches([json.patch], true)
  addStreamRow({
    seq: '◐',
    badge: 'LOOK',
    badgeTone: 'cyan',
    code: `Switched to ${json.lookName} via state() -> createSurface()`,
    detail: `New surface=${json.metrics.surfaceId.slice(0, 8)} v=${json.metrics.v} rev=${json.metrics.revision} (typed input preserved)`,
  })
}

async function triggerSaveRestore() {
  const res = await fetch('/api/save-restore', { method: 'POST' })
  const json = await res.json()
  if (!json.ok) {
    toast('Save/Restore failed', 'err')
    return
  }
  updateStats(json)
  enqueuePatches([json.patch], true)
  const p = json.proof
  addStreamRow({
    seq: '↻',
    badge: 'RESTORE',
    badgeTone: 'emerald',
    code: `${p.beforeSurfaceId.slice(0, 8)} (v${p.beforeV}) -> ${p.afterSurfaceId.slice(0, 8)} (v${p.afterV})`,
    detail: `surface.state() (${p.savedDocumentBytes} B) restored cleanly at rev=${p.preservedRevision}`,
  })
  toast(
    `Saved & restored surface: new id ${p.afterSurfaceId.slice(0, 8)}, v reset to ${p.afterV}, rev ${p.preservedRevision} kept`,
    'info',
  )
}

async function triggerMissedPatchSim() {
  const res = await fetch('/api/guardrail', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ guardrail: 'missed-patch-sim' }),
  })
  const json = await res.json()
  if (!json.ok || !json.deliveredGapPatch) return
  addStreamRow({
    seq: '⚡',
    badge: 'DROP',
    badgeTone: 'amber',
    code: `Dropped patch v${json.droppedPatch.v}, sending gap patch (from: ${json.deliveredGapPatch.from}, v: ${json.deliveredGapPatch.v})`,
    rowClass: 'deferred',
  })
  enqueuePatches([json.deliveredGapPatch], true)
}

async function triggerGuardrail(guardrail) {
  const res = await fetch('/api/guardrail', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ guardrail }),
  })
  const json = await res.json()
  updateStats(json)

  if (guardrail === 'remove-required') {
    const p = json.result?.problems?.[0]
    addStreamRow({
      seq: '⛨',
      badge: p?.code ?? 'OK',
      badgeTone: json.result?.ok ? 'emerald' : 'rose',
      code: `remove auditnotice -> rule: ${p?.rule}`,
      detail: p?.message ?? 'Removed',
      rowClass: json.result?.ok ? '' : 'refused',
    })
    toast(`Refused (${p?.rule}): ${p?.message}`, 'warn')
  } else if (guardrail === 'base-revision-conflict') {
    const p = json.result?.problems?.[0]
    addStreamRow({
      seq: '≠',
      badge: p?.code ?? 'OK',
      badgeTone: 'rose',
      code: `apply(baseRevision=${json.attemptedBaseRevision}) vs actual rev=${json.actualRevision}`,
      detail: p?.message,
      rowClass: 'refused',
    })
    toast(`${p?.code}: ${p?.message}`, 'warn')
  } else if (guardrail === 'idempotency-key') {
    const conflict = json.replayDifferentResult?.problems?.[0]
    if (json.patch) enqueuePatches([json.patch])
    addStreamRow({
      seq: '⚿',
      badge: conflict?.code ?? 'KEY',
      badgeTone: 'emerald',
      code: `key="${json.key}" replaySame=${json.replayDidNotAdvanceRevision} (rev ${json.firstRevision})`,
      detail: `Modified payload with same key refused: ${conflict?.code} (${conflict?.message})`,
    })
    toast(`replay kept rev ${json.firstRevision}; changed payload -> ${conflict?.code}`, 'info')
  } else if (guardrail === 'surface-control') {
    const p = json.result?.problems?.[0]
    addStreamRow({
      seq: '⛨',
      badge: p?.rule ?? 'OK',
      badgeTone: 'rose',
      code: `field input=select -> problems[0].rule=${p?.rule}`,
      detail: p?.message,
      rowClass: 'refused',
    })
    toast(`Refused (${p?.rule}): ${p?.message}`, 'warn')
  }
}

// Event bindings
document.querySelectorAll('.scenario-card').forEach(btn => {
  btn.addEventListener('click', () => startScenarioStream(btn.dataset.scenario))
})

document.querySelectorAll('[data-look]').forEach(btn => {
  btn.addEventListener('click', () => triggerLookSwitch(btn.dataset.look))
})

document.querySelectorAll('[data-layout]').forEach(btn => {
  btn.addEventListener('click', () => triggerLayoutSwitch(btn.dataset.layout))
})

document.querySelectorAll('.guardrail-btn').forEach(btn => {
  btn.addEventListener('click', () => triggerGuardrail(btn.dataset.guardrail))
})

$('btn-replay').addEventListener('click', () => startScenarioStream(currentScenario))
$('btn-telemetry-tick').addEventListener('click', triggerTelemetryTick)
$('btn-save-restore').addEventListener('click', triggerSaveRestore)
$('btn-missed-patch').addEventListener('click', triggerMissedPatchSim)

$('btn-telemetry-auto').addEventListener('click', () => {
  const btn = $('btn-telemetry-auto')
  if (autoTelemetryTimer) {
    clearInterval(autoTelemetryTimer)
    autoTelemetryTimer = null
    btn.textContent = 'Auto: Off'
    btn.classList.remove('active-toggle')
  } else {
    autoTelemetryTimer = setInterval(triggerTelemetryTick, 2500)
    btn.textContent = 'Auto: 2.5s'
    btn.classList.add('active-toggle')
    triggerTelemetryTick()
  }
})

// Drawer tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab
    document.querySelectorAll('.tab-btn').forEach(b => {
      const on = b.dataset.tab === tab
      b.classList.toggle('active', on)
      b.setAttribute('aria-selected', String(on))
    })
    document.querySelectorAll('.tab-pane').forEach(p => {
      p.classList.toggle('active', p.id === `pane-${tab}`)
    })
    if (tab === 'describe') renderDescribeTab()
  })
})

document.querySelectorAll('[data-desc]').forEach(btn => {
  btn.addEventListener('click', () => {
    activeDescribeSpelling = btn.dataset.desc
    document.querySelectorAll('[data-desc]').forEach(b => {
      b.classList.toggle('active', b.dataset.desc === activeDescribeSpelling)
    })
    renderDescribeTab()
  })
})

$('btn-drawer-toggle').addEventListener('click', () => {
  const drawer = $('drawer')
  const expanded = drawer.classList.toggle('expanded')
  $('btn-drawer-toggle').textContent = expanded ? 'Compact' : 'Expand'
})

// Boot: fetch initial surface state & mount immediately
async function boot() {
  const res = await fetch('/api/state')
  const json = await res.json()
  updateStats(json)
  enqueuePatches([json.snapshot], true)
  addStreamRow({
    seq: '✓',
    badge: 'MOUNT',
    badgeTone: 'emerald',
    code: `Mounted surface ${json.metrics.surfaceId.slice(0, 8)} (v${json.metrics.v}, ${json.metrics.elements}/${json.metrics.maxElements} el)`,
    detail: 'Click any scenario on the left to stream live patches over SSE, or interact directly with the Surface.',
  })
  // Preload the describe tab in background
  renderDescribeTab()
}

boot()
