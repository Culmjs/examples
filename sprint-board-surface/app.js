import { ICONS } from '/examples/sprint-board-surface/vendor/culm-surface/client-icons.js'
// Cadence — 100% Browser Client-Mode Generative Sprint & Capacity Planner
import {
  buildBurndownGeometry,
  buildCadenceLook,
  buildDependencyDiagram,
  buildInitialDocument,
  buildReleaseStamp,
  CADENCE_PIECES,
  CADENCE_PROFILE,
  computeSprintMetrics,
  createCadencePlugin,
  formatTaskRow,
  INITIAL_TASKS,
  nextStage,
} from './cadence-doc.js'

const $ = id => document.getElementById(id)

const cspViolations = []
document.addEventListener('securitypolicyviolation', ev => {
  cspViolations.push({
    directive: ev.violatedDirective,
    effectiveDirective: ev.effectiveDirective,
    blockedURI: ev.blockedURI,
    sourceFile: ev.sourceFile,
    lineNumber: ev.lineNumber,
  })
  renderCspBadge()
})

function renderCspBadge() {
  const badge = $('csp-badge')
  const text = $('csp-text')
  if (cspViolations.length === 0) {
    badge.classList.remove('is-error')
    text.textContent = "style-src 'self' · 0 CSP"
  } else {
    badge.classList.add('is-error')
    text.textContent = `CSP VIOLATION (${cspViolations.length})`
  }
}

const state = {
  Client: null,
  mountSurface: null,
  registry: null,
  surface: null,
  view: null,
  layout: 'desktop',
  darkMode: false,
  tasks: INITIAL_TASKS.map(t => ({ ...t })),
  release: {
    targetDate: '2026-12-18',
    releaseTag: 'v2.4.0-rc1',
    bufferPts: 6,
  },
  savedSnapshot: null,
  events: [],
  bootMs: 0,
  nextTaskNum: 406,
}

function logEvent(kind, detail) {
  const entry = {
    kind,
    detail,
    time: new Date().toISOString().slice(11, 19),
  }
  state.events.unshift(entry)
  if (state.events.length > 40) state.events.length = 40
  renderEventLog()
}

function renderEventLog() {
  const list = $('event-log')
  $('event-count').textContent = `${state.events.length} event${state.events.length === 1 ? '' : 's'}`
  list.replaceChildren(
    ...state.events.map(ev => {
      const li = document.createElement('li')
      li.className = 'event-item'
      const top = document.createElement('div')
      top.className = 'event-top'
      const k = document.createElement('span')
      k.className = 'event-kind'
      k.textContent = ev.kind
      const t = document.createElement('span')
      t.className = 'event-time'
      t.textContent = ev.time
      top.append(k, t)
      const d = document.createElement('div')
      d.className = 'event-detail'
      d.textContent = ev.detail
      li.append(top, d)
      return li
    }),
  )
}

function countSnapshotElements(snap) {
  let count = 0
  const visit = el => {
    count++
    for (const child of el.content) {
      if (typeof child === 'object' && 'tag' in child) visit(child)
    }
  }
  for (const node of Object.values(snap.nodes)) visit(node)
  return count
}

function updateTelemetry() {
  if (!state.surface) return
  const snap = state.surface.snapshot()
  const st = state.surface.state()
  const els = countSnapshotElements(snap)
  const sat = [...snap.css.matchAll(/\.s-at\d+\{/g)].length
  $('stat-rev').textContent = String(st.revision)
  $('stat-v').textContent = String(snap.v)
  $('stat-els').textContent = `${els}/160`
  $('stat-sat').textContent = String(sat)
  $('chip-scheme').textContent = `look.dark: ${state.darkMode ? 'dark' : 'light'}`
  $('queue-capacity-note').textContent = `${state.tasks.length} of 7 keyed slots used · setData() updates live rows without losing focus.`
}

function makeRegistry() {
  const reg = state.Client.createRegistry({ limits: { depth: 18 } })
  reg.use(createCadencePlugin(state.Client.API_VERSION))
  return reg
}

function buildSurface({ document: existingDoc, revision } = {}) {
  const profile = { ...CADENCE_PROFILE, layout: state.layout }
  const doc =
    existingDoc ??
    buildInitialDocument(state.Client.emptySite, state.Client.SCHEMA_VERSION, {
      darkMode: state.darkMode,
      tasks: state.tasks,
      release: state.release,
    })

  const opts = {
    document: doc,
    registry: state.registry,
    profile,
    pieces: CADENCE_PIECES,
    data: { rows: { tasks: state.tasks.map(formatTaskRow) } },
    ...(revision !== undefined ? { revision } : {}),
  }

  const made = state.Client.createSurface({ icons: ICONS, ...opts })
  if (!made.ok) {
    logEvent('ERROR', JSON.stringify(made.problems))
    throw new Error(`createSurface failed: ${JSON.stringify(made.problems)}`)
  }
  state.surface = made.surface
  const snap = state.surface.snapshot()
  state.view.patch(snap)
  updateTelemetry()
  return made.surface
}

// Re-sync derived surface widgets (summary, burndown area chart, dependency diagram, RiskBanner, SprintCard) after data/release mutations
function syncDerivedWidgets() {
  const metrics = computeSprintMetrics(state.tasks, state.release)
  const focusTask = state.tasks.find(t => t.id === 'CAD-402') ?? state.tasks[0]
  const tree = state.surface.page.tree

  const riskHeadline =
    metrics.atRiskCount > 0
      ? `${metrics.atRiskCount} sprint item${metrics.atRiskCount === 1 ? '' : 's'} flagged at amber risk`
      : 'Zero sprint risks — Release 2.4 path clear'
  const riskDetail =
    metrics.atRiskCount > 0
      ? `${metrics.atRiskIds.join(', ')} require mitigation before ${state.release.targetDate} freeze.`
      : `All critical path issues cleared for ${state.release.releaseTag} (${state.release.targetDate}).`

  // Replace instances atomically (since setInstance is absent from SURFACE_TABLE)
  const riskNode = {
    id: 'riskalert',
    kind: 'instance',
    name: 'Active Risk Alert',
    component: 'riskbanner',
    slot: {},
    set: {
      headline: riskHeadline,
      detail: riskDetail,
      state: metrics.atRiskCount > 0 ? 'amber' : 'clear',
    },
    overrides: {
      rbact: {
        props: { label: metrics.atRiskCount > 0 ? 'Escalate / Toggle' : 'Flag Audit Check' },
      },
    },
  }

  const focusNode = {
    id: 'focuscard',
    kind: 'instance',
    name: 'Focused Sprint Card',
    component: 'sprintcard',
    slot: {},
    set: {
      'issue-key': focusTask.id,
      title: focusTask.title,
      meta: `${focusTask.owner} · ${focusTask.points} pts · Release Blocker`,
      status: focusTask.status,
      tone: focusTask.status === 'Done' ? 'emerald' : focusTask.atRisk ? 'amber' : 'indigo',
    },
    overrides: {
      scadv: { props: { label: 'Advance Stage' } },
    },
  }

  const res = state.surface.apply([
    { op: 'setText', tree, id: 'sprintmeta', text: metrics.summaryLine },
    {
      op: 'setText',
      tree,
      id: 'gatetext',
      text: `Release Freeze Gate (${state.release.releaseTag}) · Target ${state.release.targetDate} · ${state.release.bufferPts} pts buffer locked`,
    },
    { op: 'setProps', tree, id: 'freezestamp', props: { geometry: buildReleaseStamp(state.release) } },
    { op: 'setProps', tree, id: 'burndownchart', props: { geometry: buildBurndownGeometry(metrics.burndownValues) } },
    { op: 'setProps', tree, id: 'depdiagram', props: { geometry: buildDependencyDiagram(state.tasks) } },
    { op: 'remove', tree, id: 'riskalert' },
    { op: 'add', tree, parent: 'homeroot', index: 2, node: riskNode },
    { op: 'remove', tree, id: 'focuscard' },
    { op: 'add', tree, parent: 'focuswrap', index: 1, node: focusNode },
  ])

  if (res.ok) {
    state.view.patch(res.patch)
    updateTelemetry()
  } else {
    logEvent('APPLY_REFUSED', JSON.stringify(res.problems))
  }
}

function handleSurfaceAction(ev) {
  if (ev.kind === 'press') {
    if (ev.action === 'advanceStatus') {
      const targetId = ev.row ?? 'CAD-402'
      const task = state.tasks.find(t => t.id === targetId)
      if (!task) return
      const prev = task.status
      task.status = nextStage(task.status)
      if (task.status === 'Done') task.atRisk = false
      const sd = state.surface.setData({ rows: { tasks: state.tasks.map(formatTaskRow) } })
      if (sd.ok) state.view.patch(sd.patch)
      syncDerivedWidgets()
      logEvent(
        'press:advanceStatus',
        `row=${ev.row ?? 'piece(focuscard)'} ${targetId}: ${prev} -> ${task.status}`,
      )
      return
    }

    if (ev.action === 'flagRisk') {
      const targetId = ev.row ?? (ev.node.startsWith('riskalert') ? 'CAD-403' : 'CAD-402')
      const task = state.tasks.find(t => t.id === targetId)
      if (!task) return
      task.atRisk = !task.atRisk
      const sd = state.surface.setData({ rows: { tasks: state.tasks.map(formatTaskRow) } })
      if (sd.ok) state.view.patch(sd.patch)
      syncDerivedWidgets()
      logEvent(
        'press:flagRisk',
        `row=${ev.row ?? `piece(${ev.node})`} ${targetId}: atRisk=${task.atRisk}`,
      )
      return
    }
  }

  if (ev.kind === 'submit' && ev.action === 'scheduleRelease') {
    const nextDate = String(ev.input.targetDate || state.release.targetDate)
    const nextTag = String(ev.input.releaseTag || state.release.releaseTag).trim() || state.release.releaseTag
    const nextBuf =
      typeof ev.input.bufferPts === 'number' && Number.isFinite(ev.input.bufferPts)
        ? Math.max(0, Math.round(ev.input.bufferPts))
        : state.release.bufferPts
    state.release = { targetDate: nextDate, releaseTag: nextTag, bufferPts: nextBuf }
    syncDerivedWidgets()
    logEvent(
      'submit:scheduleRelease',
      `targetDate=${nextDate}, releaseTag=${nextTag}, bufferPts=${nextBuf}`,
    )
    return
  }

  if (ev.kind === 'goTo') {
    logEvent('goTo', ev.href)
  }
}

function setLayout(nextLayout) {
  if (!state.surface) return
  state.layout = nextLayout
  const frame = $('canvas-frame')
  frame.classList.remove('layout-desktop', 'layout-tablet', 'layout-phone')
  frame.classList.add(`layout-${nextLayout}`)
  document.querySelectorAll('[data-layout]').forEach(btn => {
    const active = btn.dataset.layout === nextLayout
    btn.classList.toggle('is-active', active)
    btn.setAttribute('aria-pressed', String(active))
  })
  const res = state.surface.setLayout(nextLayout)
  if (res.ok) {
    state.view.patch(res.patch)
    updateTelemetry()
    logEvent('setLayout', `${nextLayout} (rev=${res.revision}, v=${res.patch.v})`)
  } else {
    logEvent('setLayout:refused', JSON.stringify(res.problems))
  }
}

function toggleTheme(forceDark) {
  state.darkMode = typeof forceDark === 'boolean' ? forceDark : !state.darkMode
  document.documentElement.dataset.theme = state.darkMode ? 'dark' : 'light'
  const btn = $('btn-theme')
  btn.setAttribute('aria-pressed', String(state.darkMode))
  $('theme-label').textContent = state.darkMode ? 'Light' : 'Dark'

  // Recreate the surface in the other scheme, with the same document and revision
  if (state.surface) {
    const saved = state.surface.state()
    saved.document.look = buildCadenceLook(state.darkMode)
    buildSurface({ document: saved.document, revision: saved.revision })
    logEvent(
      'theme:toggle',
      `scheme=${state.darkMode ? 'dark' : 'light'} (darkBg=#0D0E14 darkInk=#F4F4F6 darkBrand=#818CF8)`,
    )
  }
}

function saveState() {
  if (!state.surface) return
  state.savedSnapshot = {
    surfaceState: state.surface.state(),
    tasks: state.tasks.map(t => ({ ...t })),
    release: { ...state.release },
    darkMode: state.darkMode,
  }
  $('btn-restore').disabled = false
  logEvent(
    'state:save',
    `rev=${state.savedSnapshot.surfaceState.revision}, storedComponents=${state.savedSnapshot.surfaceState.document.components.length}`,
  )
}

function restoreState() {
  if (!state.savedSnapshot) return
  state.tasks = state.savedSnapshot.tasks.map(t => ({ ...t }))
  state.release = { ...state.savedSnapshot.release }
  state.darkMode = state.savedSnapshot.darkMode
  document.documentElement.dataset.theme = state.darkMode ? 'dark' : 'light'
  $('btn-theme').setAttribute('aria-pressed', String(state.darkMode))
  $('theme-label').textContent = state.darkMode ? 'Light' : 'Dark'
  buildSurface({
    document: structuredClone(state.savedSnapshot.surfaceState.document),
    revision: state.savedSnapshot.surfaceState.revision,
  })
  logEvent(
    'state:restore',
    `restored rev=${state.savedSnapshot.surfaceState.revision} with ${CADENCE_PIECES.length} pieces`,
  )
}

async function boot() {
  const t0 = performance.now()
  const [Client, Mount] = await Promise.all([
    import('/examples/sprint-board-surface/vendor/culm-surface/client.js'),
    import('/examples/sprint-board-surface/vendor/culm-surface/mount.js'),
  ])
  state.bootMs = Number((performance.now() - t0).toFixed(1))
  state.Client = Client
  state.mountSurface = Mount.mountSurface
  state.registry = makeRegistry()

  const hostEl = $('surface-host')
  state.view = state.mountSurface(hostEl, { onAction: handleSurfaceAction })

  buildSurface()
  $('boot-timing').textContent = `client.js loaded in ${state.bootMs} ms`
  logEvent('boot', `Dynamic ESM import (${state.bootMs} ms) · SCHEMA_VERSION=${Client.SCHEMA_VERSION}`)

  // Wire toolbar controls
  document.querySelectorAll('[data-layout]').forEach(btn => {
    btn.addEventListener('click', () => setLayout(btn.dataset.layout))
  })
  $('btn-theme').addEventListener('click', () => toggleTheme())
  $('btn-save').addEventListener('click', saveState)
  $('btn-restore').addEventListener('click', restoreState)

  // Add Task composer
  $('add-task-form').addEventListener('submit', ev => {
    ev.preventDefault()
    if (state.tasks.length >= 7) {
      logEvent('queue:cap', 'Queue capped at 7 rows to stay inside the 160-element Surface budget')
      return
    }
    const title = $('new-task-title').value.trim()
    const owner = $('new-task-owner').value.trim() || 'Engineer'
    const points = Math.max(1, Math.min(21, Number($('new-task-pts').value) || 5))
    if (!title) return
    const id = `CAD-${state.nextTaskNum++}`
    state.tasks.push({
      id,
      title,
      owner,
      points,
      status: 'Todo',
      atRisk: false,
    })
    $('new-task-title').value = ''
    const sd = state.surface.setData({ rows: { tasks: state.tasks.map(formatTaskRow) } })
    if (sd.ok) state.view.patch(sd.patch)
    syncDerivedWidgets()
    logEvent('setData:addTask', `Added keyed row ${id} (${points} pts)`)
  })

  $('btn-reset-board').addEventListener('click', () => {
    state.tasks = INITIAL_TASKS.map(t => ({ ...t }))
    state.release = { targetDate: '2026-12-18', releaseTag: 'v2.4.0-rc1', bufferPts: 6 }
    const sd = state.surface.setData({ rows: { tasks: state.tasks.map(formatTaskRow) } })
    if (sd.ok) state.view.patch(sd.patch)
    syncDerivedWidgets()
    logEvent('board:reset', 'Restored initial Sprint 42 tasks & release target')
  })
}

boot().catch(err => {
  console.error(err)
  $('boot-timing').textContent = `Boot error: ${err.message}`
})
