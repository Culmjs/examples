import { mountSurface } from '/examples/atelier-concierge/vendor/culm-surface/mount.js'
import { ICONS } from '/examples/atelier-concierge/vendor/culm-surface/clientIcons.js'
import {
  VOYA_PIECES,
  VOYA_LINKS,
  createVoyaPlugin,
  createSeedDocument,
  createSurfaceProfile,
} from './pieces.js'
import {
  DESTINATIONS,
  buildItineraryStreamOps,
  makeStopRows,
} from './itineraries.js'

const LAYOUT_WIDTHS = { desktop: 1200, tablet: 800, phone: 390 }
const LAYOUT_LABELS = {
  desktop: 'Desktop Profile (1200px)',
  tablet: 'Tablet Profile (800px)',
  phone: 'Phone Profile (390px)',
}

// Track any CSP security policy violations on the host document
const cspViolations = []
document.addEventListener('securitypolicyviolation', ev => {
  cspViolations.push({
    effectiveDirective: ev.effectiveDirective,
    violatedDirective: ev.violatedDirective,
    blockedURI: ev.blockedURI,
    sourceFile: ev.sourceFile,
    lineNumber: ev.lineNumber,
    sample: ev.sample,
  })
  renderEventsTab()
})

const state = {
  destId: 'cyclades',
  vibeId: 'slow',
  nights: 6,
  guests: 2,
  layout: 'desktop',
  selectedStayId: 'kyanthi',
  pinnedMomentIds: ['kaiki'],
  stops: structuredClone(DESTINATIONS.cyclades.stopsByVibe.slow),
  booking: null,
  events: [],
  metrics: {
    clientImportMs: 0,
    streamMs: 0,
    streamLines: 0,
    streamApplied: 0,
    streamRefused: 0,
    streamChunks: 0,
    rafDrains: 0,
    patchesDelivered: 0,
    snapshotRecoveries: 0,
    bundles: null,
    cspHeader: '',
    vwSamples: {},
  },
}

let clientApi = null
let registry = null
let surface = null
let view = null
let activeStreamToken = 0

// rAF patch queue following @culmjs/surface README pattern
const patchQueue = []
let rafWaiting = false
let snapshotAsked = false

function receivePatches(patches) {
  patchQueue.push(...patches)
  if (rafWaiting) return
  rafWaiting = true
  requestAnimationFrame(() => {
    rafWaiting = false
    state.metrics.rafDrains++
    for (const patch of patchQueue.splice(0)) {
      if (!view) return
      const applied = view.patch(patch)
      state.metrics.patchesDelivered++
      if (applied) {
        snapshotAsked = false
      } else if (!snapshotAsked && surface) {
        snapshotAsked = true
        state.metrics.snapshotRecoveries++
        receivePatches([surface.snapshot()])
      }
    }
    syncChromeAfterRender()
  })
}

function flushPendingPatchesSync() {
  if (!view || !patchQueue.length) return
  rafWaiting = false
  for (const patch of patchQueue.splice(0)) {
    const applied = view.patch(patch)
    state.metrics.patchesDelivered++
    if (!applied && surface) {
      state.metrics.snapshotRecoveries++
      view.patch(surface.snapshot())
    }
  }
  syncChromeAfterRender()
}

function logEvent(kind, detail) {
  const ts = new Date().toTimeString().slice(0, 8)
  state.events.unshift({ ts, kind, detail })
  if (state.events.length > 40) state.events.pop()
  renderEventsTab()
}

function showBanner(msg) {
  const el = document.getElementById('action-banner')
  el.textContent = msg
  el.hidden = false
}

function measureRenderedSurface() {
  const host = document.getElementById('surface-host')
  const shadow = host?.shadowRoot
  if (!shadow) return { elements: 0, barPx: null, titlePx: null }
  const elements = shadow.querySelectorAll('*').length
  const bar = shadow.querySelector('[data-id="herobar"]')
  const title = shadow.querySelector('[data-id="herotitle"]')
  const barPx = bar ? getComputedStyle(bar).width : null
  const titlePx = title ? getComputedStyle(title).fontSize : null
  return { elements, barPx, titlePx }
}

function syncChromeAfterRender() {
  if (!surface) return
  const snap = surface.snapshot()
  const st = surface.state()
  const dest = DESTINATIONS[state.destId]
  const stay = dest.stays.find(s => s.id === state.selectedStayId) ?? dest.stays[0]
  const confirmedCount = state.stops.filter(s => s.reserved).length

  document.getElementById('dossier-rev').textContent = `rev ${st.revision} · v${snap.v}`
  document.getElementById('dossier-stay').textContent = stay.title
  document.getElementById('dossier-stops').textContent = `${confirmedCount} of ${state.stops.length} stops`
  document.getElementById('dossier-moments').textContent = `${state.pinnedMomentIds.length} pinned`
  document.getElementById('dossier-booking').textContent = state.booking
    ? `Sent (${state.booking.traveler})`
    : 'Awaiting request'

  const w = LAYOUT_WIDTHS[state.layout]
  const expectedBarPx = Math.round(12 * w * 100) / 1e4
  const measured = measureRenderedSurface()
  document.getElementById('stage-label').textContent = `Active Surface · ${LAYOUT_LABELS[state.layout]}`
  document.getElementById('stage-vw').textContent = `12vw → ${expectedBarPx}px${measured.barPx ? ` (DOM ${measured.barPx})` : ''}`
  document.getElementById('stage-budget').textContent = `${measured.elements} / 160 els · v${snap.v}`

  state.metrics.vwSamples[state.layout] = {
    width: w,
    barCssMatch: snap.css.match(/width:\s*[\d.]+px/g)?.slice(0, 4) ?? [],
    fluidMatch: snap.css.match(/font-size:clamp\([^)]+\)/)?.[0] ?? 'n/a',
    computedBarWidth: measured.barPx,
    computedHeroFontSize: measured.titlePx,
  }
  renderTelemetryTab()
}

function handleSurfaceAction(event) {
  logEvent(`onAction:${event.kind}`, event)
  const dest = DESTINATIONS[state.destId]

  if (event.kind === 'press' && event.action === 'selectStay') {
    const idx = event.node.startsWith('stay2') ? 1 : 0
    const chosen = dest.stays[idx]
    if (chosen) {
      state.selectedStayId = chosen.id
      updateStayPiecesInPlace()
      showBanner(`Shortlisted ${chosen.title} (${chosen.rate}) via StayCard piece action "${event.node}".`)
    }
    return
  }

  if (event.kind === 'press' && event.action === 'pinMoment') {
    const idx = event.node.startsWith('moment2') ? 1 : 0
    const moment = dest.moments[idx]
    if (moment) {
      if (state.pinnedMomentIds.includes(moment.id)) {
        state.pinnedMomentIds = state.pinnedMomentIds.filter(id => id !== moment.id)
        showBanner(`Removed "${moment.title}" from pinned moments (${event.node}).`)
      } else {
        state.pinnedMomentIds = [...state.pinnedMomentIds, moment.id]
        showBanner(`Pinned "${moment.title}" to your Voya dossier (${event.node}).`)
      }
      updateMomentPiecesInPlace()
    }
    return
  }

  if (event.kind === 'press' && event.action === 'toggleStop' && event.row) {
    const target = state.stops.find(s => s.id === event.row)
    if (target) {
      target.reserved = !target.reserved
      const res = surface.setData(makeStopRows(state.stops))
      if (res.ok) {
        receivePatches([res.patch])
        showBanner(
          `${target.reserved ? 'Confirmed' : 'Marked optional'}: ${target.title} (row key "${event.row}" via setData).`,
        )
      }
    }
    return
  }

  if (event.kind === 'submit' && event.action === 'submitBooking') {
    const traveler = String(event.input.traveler ?? '').trim() || 'Guest'
    const email = String(event.input.email ?? '').trim() || '(no email)'
    const arrival = String(event.input.arrival ?? '').trim() || 'Flexible dates'
    const nights = event.input.nights ?? state.nights
    const stay = String(event.input.stay ?? '').trim() ||
      (dest.stays.find(s => s.id === state.selectedStayId)?.title ?? dest.stays[0].title)
    state.booking = { traveler, email, arrival, nights, stay, notes: event.input.notes ?? '' }
    const msg = `Concierge desk received inquiry from ${traveler} (${email}) · arrival ${arrival}, ${nights} nights at ${stay}.`
    showBanner(msg)
    // Also update the booking intro inside the Surface via surface.apply()
    const res = surface.apply([
      {
        op: 'setText',
        tree: surface.page.tree,
        id: 'bookintro',
        text: `Proposal request logged for ${traveler} (${email}) · arrival ${arrival}, ${nights} nights at ${stay}. Your Voya specialist replies within 4 hours.`,
      },
    ])
    if (res.ok) receivePatches([res.patch])
    return
  }

  if (event.kind === 'goTo') {
    showBanner(`Intercepted external surface link safely without navigating host page: ${event.href}`)
  }
}

/**
 * A stay card takes new settings by being removed and added again in one batch.
 */
function updateStayPiecesInPlace() {
  if (!surface) return
  const dest = DESTINATIONS[state.destId]
  const selectedStay = dest.stays.find(s => s.id === state.selectedStayId) ?? dest.stays[0]
  const ops = [
    { op: 'remove', tree: surface.page.tree, id: 'stay1' },
    { op: 'remove', tree: surface.page.tree, id: 'stay2' },
    ...dest.stays.map((stay, idx) => {
      const isSelected = stay.id === selectedStay.id
      return {
        op: 'add',
        tree: surface.page.tree,
        parent: 'staysgrid',
        index: idx,
        node: {
          id: `stay${idx + 1}`,
          kind: 'instance',
          name: stay.title,
          slot: {},
          component: 'staycard',
          set: {
            photo: stay.photo,
            region: stay.region,
            title: stay.title,
            summary: stay.summary,
            rate: stay.rate,
            cta: isSelected ? 'Shortlisted ✓' : 'Select stay',
            tone: isSelected ? 'featured' : 'warm',
          },
          overrides: {
            photo: { props: { alt: stay.alt } },
            region: { style: { base: { color: isSelected ? 'brand' : 'accent' } } },
          },
        },
      }
    }),
    {
      op: 'setText',
      tree: surface.page.tree,
      id: 'harbornote.body',
      text: `For ${dest.region}, we recommend locking your ${selectedStay.title} suite at least six weeks ahead so our local harbor captain can reserve morning moorings.`,
    },
    {
      op: 'setText',
      tree: surface.page.tree,
      id: 'bookintro',
      text: `Send your shortlist featuring ${selectedStay.title} (${state.nights} nights, ${state.guests} guests) to our Mediterranean desk.`,
    },
  ]
  const res = surface.apply(ops)
  if (res.ok) receivePatches([res.patch])
  else logEvent('apply:error', res.problems)
}

function updateMomentPiecesInPlace() {
  if (!surface) return
  const dest = DESTINATIONS[state.destId]
  const ops = [
    { op: 'remove', tree: surface.page.tree, id: 'moment1' },
    { op: 'remove', tree: surface.page.tree, id: 'moment2' },
    ...dest.moments.map((m, idx) => {
      const pinned = state.pinnedMomentIds.includes(m.id)
      return {
        op: 'add',
        tree: surface.page.tree,
        parent: 'momgrid',
        index: idx,
        node: {
          id: `moment${idx + 1}`,
          kind: 'instance',
          name: m.title,
          slot: {},
          component: 'daystop',
          set: {
            window: m.window,
            title: m.title,
            note: m.note,
            cta: pinned ? 'Pinned to dossier ✓' : 'Pin to dossier',
            pinned: pinned ? 'pinned' : 'open',
          },
          overrides: {
            window: {
              style: { base: { color: pinned ? { style: 'sage-ink' } : 'brand' } },
            },
          },
        },
      }
    }),
  ]
  const res = surface.apply(ops)
  if (res.ok) receivePatches([res.patch])
  else logEvent('apply:error', res.problems)
}

/**
 * Creates a fresh client-mode Culm Surface pre-seeded with `required: true` booking terms,
 * and streams all itinerary sections chunk-by-chunk via `surface.stream()` through the rAF queue.
 */
async function composeAndStreamItinerary({ instant = false } = {}) {
  const token = ++activeStreamToken
  const made = clientApi.createSurface({
    registry,
    profile: createSurfaceProfile(state.layout),
    document: createSeedDocument(clientApi.emptySite),
    pieces: VOYA_PIECES,
    icons: ICONS,
    data: makeStopRows(state.stops),
    links: VOYA_LINKS,
    fontBase: '/examples/atelier-concierge/fonts',
  })
  if (!made.ok) {
    logEvent('createSurface:error', made.problems)
    return
  }

  surface = made.surface
  receivePatches([surface.snapshot()])

  const ops = buildItineraryStreamOps({
    destId: state.destId,
    vibeId: state.vibeId,
    nights: state.nights,
    guests: state.guests,
    selectedStayId: state.selectedStayId,
    pinnedMomentIds: state.pinnedMomentIds,
  })
  const jsonl = ops.map(o => JSON.stringify(o)).join('\n') + '\n'

  // A model's answer arrives in pieces that end anywhere; the stream joins them into lines
  const chunkSize = 240
  const chunks = []
  for (let i = 0; i < jsonl.length; i += chunkSize) {
    chunks.push(jsonl.slice(i, i + chunkSize))
  }

  const stream = surface.stream()
  const t0 = performance.now()
  let lineCount = 0

  for (const chunk of chunks) {
    if (token !== activeStreamToken) return
    const step = stream.write(chunk)
    lineCount += step.lines.length
    if (step.patches.length) receivePatches(step.patches)
    for (const l of step.lines) {
      if (!l.ok) logEvent('stream:refused', { line: l.line, problems: l.problems })
    }
    if (!instant) {
      await new Promise(r => requestAnimationFrame(r))
    }
  }

  const closed = stream.close()
  if (closed.patches.length) receivePatches(closed.patches)
  lineCount += closed.lines.length

  state.metrics.streamMs = performance.now() - t0
  state.metrics.streamChunks = chunks.length
  state.metrics.streamLines = lineCount
  state.metrics.streamApplied = closed.applied
  state.metrics.streamRefused = closed.refused

  if (instant) {
    flushPendingPatchesSync()
  } else {
    await new Promise(r => requestAnimationFrame(r))
    syncChromeAfterRender()
  }

  logEvent('stream:complete', {
    dest: state.destId,
    vibe: state.vibeId,
    layout: state.layout,
    chunks: chunks.length,
    applied: closed.applied,
    refused: closed.refused,
    ms: Number(state.metrics.streamMs.toFixed(2)),
  })
}

/**
 * Switches the Surface layout profile (`desktop` 1200px / `tablet` 800px / `phone` 390px)
 * in-place using `surface.setLayout(layout)` — preserving surface ID, document
 * revision, and typed form inputs via a single incremental patch!
 */
function switchLayoutProfile(nextLayout) {
  if (!surface || !LAYOUT_WIDTHS[nextLayout]) return
  state.layout = nextLayout
  document.getElementById('stage-wrap').dataset.layout = nextLayout
  for (const btn of document.querySelectorAll('.profile-btn')) {
    const active = btn.dataset.layout === nextLayout
    btn.classList.toggle('is-active', active)
    btn.setAttribute('aria-pressed', String(active))
  }

  const res = surface.setLayout(nextLayout)
  if (!res.ok) {
    logEvent('layoutSwitch:error', res.problems)
    return
  }
  receivePatches([res.patch])
  requestAnimationFrame(() => syncChromeAfterRender())
  logEvent('layout:setLayout', {
    layout: nextLayout,
    widthPx: LAYOUT_WIDTHS[nextLayout],
    surfaceId: res.patch.surface,
    revision: res.revision,
    from: res.patch.from,
    v: res.patch.v,
  })
}

function renderTelemetryTab() {
  const cards = document.getElementById('telemetry-cards')
  const m = state.metrics
  const fmtBytes = b => (b ? `${(b / 1024).toFixed(1)} KB (${b.toLocaleString()} B)` : '—')
  const items = [
    {
      label: 'Dynamic import(client.js)',
      value: `${m.clientImportMs.toFixed(1)} ms`,
      note: m.bundles
        ? `Raw ${fmtBytes(m.bundles.client.raw)} · Brotli ${fmtBytes(m.bundles.client.brotli)}`
        : 'Self-contained browser ES module',
    },
    {
      label: 'Mount Runtime (mount.js)',
      value: m.bundles ? `${(m.bundles.mount.raw / 1024).toFixed(2)} KB` : '—',
      note: m.bundles
        ? `Gzip ${fmtBytes(m.bundles.mount.gzip)} · Shadow DOM + adoptedStyleSheets`
        : '',
    },
    {
      label: 'Last Stream Pass',
      value: `${m.streamApplied} ops / ${m.streamMs.toFixed(1)} ms`,
      note: `${m.streamChunks} irregular chunks · ${m.streamRefused} refused · ${m.rafDrains} rAF drains · ${m.snapshotRecoveries} recovery`,
    },
  ]
  cards.replaceChildren()
  for (const item of items) {
    const el = document.createElement('div')
    el.className = 'tel-card'
    const l = document.createElement('div')
    l.className = 'tel-label'
    l.textContent = item.label
    const v = document.createElement('div')
    v.className = 'tel-value'
    v.textContent = item.value
    const n = document.createElement('div')
    n.className = 'tel-note'
    n.textContent = item.note
    el.append(l, v, n)
    cards.append(el)
  }

  const lines = ['Profile vw → px Rewrite Matrix (live compiled CSS from client.js):']
  for (const key of ['desktop', 'tablet', 'phone']) {
    const s = m.vwSamples[key]
    if (s) {
      lines.push(
        `  ${key.padEnd(8)} (${String(s.width).padStart(4)}px)  12vw bar=${String(s.computedBarWidth ?? 'pending').padEnd(8)}  h1=${String(s.computedHeroFontSize ?? 'pending').padEnd(8)}  clamp=${s.fluidMatch}`,
      )
    } else {
      lines.push(`  ${key.padEnd(8)} (${String(LAYOUT_WIDTHS[key]).padStart(4)}px)  switch profile to sample live CSS`)
    }
  }
  document.getElementById('vw-compare').textContent = lines.join('\n')
}

function renderEventsTab() {
  document.getElementById('event-count').textContent = String(state.events.length)
  const cspEl = document.getElementById('csp-report')
  cspEl.textContent =
    `Violations captured: ${cspViolations.length}\n` +
    `Header: ${state.metrics.cspHeader || '(loading)'}` +
    (cspViolations.length ? `\nViolations: ${JSON.stringify(cspViolations)}` : '')

  const list = document.getElementById('event-log')
  list.replaceChildren()
  for (const ev of state.events) {
    const li = document.createElement('li')
    li.className = 'event-item'
    const ts = document.createElement('span')
    ts.className = 'event-time'
    ts.textContent = ev.ts
    const txt = document.createTextNode(`${ev.kind}  ${JSON.stringify(ev.detail)}`)
    li.append(ts, txt)
    list.append(li)
  }
}

function bindControls() {
  // Destination picker
  document.getElementById('dest-picker').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-dest]')
    if (!btn) return
    const destId = btn.dataset.dest
    if (!DESTINATIONS[destId]) return
    state.destId = destId
    const dest = DESTINATIONS[destId]
    state.selectedStayId = dest.stays[0].id
    state.pinnedMomentIds = [dest.moments[0].id]
    state.stops = structuredClone(dest.stopsByVibe[state.vibeId])
    state.booking = null
    for (const b of document.querySelectorAll('.dest-card')) {
      const sel = b.dataset.dest === destId
      b.classList.toggle('is-selected', sel)
      b.setAttribute('aria-checked', String(sel))
    }
    composeAndStreamItinerary()
  })

  // Vibe picker
  document.getElementById('vibe-picker').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-vibe]')
    if (!btn) return
    const vibeId = btn.dataset.vibe
    state.vibeId = vibeId
    state.stops = structuredClone(DESTINATIONS[state.destId].stopsByVibe[vibeId])
    for (const b of document.querySelectorAll('.vibe-pill')) {
      const sel = b.dataset.vibe === vibeId
      b.classList.toggle('is-selected', sel)
      b.setAttribute('aria-checked', String(sel))
    }
    composeAndStreamItinerary()
  })

  // Steppers
  const updateStepper = () => {
    document.getElementById('nights-val').textContent = String(state.nights)
    document.getElementById('guests-val').textContent = String(state.guests)
    if (surface) {
      const dest = DESTINATIONS[state.destId]
      const vibeLabel =
        { slow: 'Slow Coastal', culinary: 'Culinary & Wine', craft: 'Architecture & Craft' }[
          state.vibeId
        ] ?? 'Slow Coastal'
      const stay = dest.stays.find(s => s.id === state.selectedStayId) ?? dest.stays[0]
      const res = surface.apply([
        {
          op: 'setText',
          tree: surface.page.tree,
          id: 'metaparty',
          text: `${state.nights} nights · ${state.guests} guests · ${vibeLabel}`,
        },
        {
          op: 'setText',
          tree: surface.page.tree,
          id: 'bookintro',
          text: `Send your shortlist featuring ${stay.title} (${state.nights} nights, ${state.guests} guests) to our Mediterranean desk.`,
        },
      ])
      if (res.ok) receivePatches([res.patch])
    }
  }
  document.getElementById('nights-dec').addEventListener('click', () => {
    state.nights = Math.max(2, state.nights - 1)
    updateStepper()
  })
  document.getElementById('nights-inc').addEventListener('click', () => {
    state.nights = Math.min(14, state.nights + 1)
    updateStepper()
  })
  document.getElementById('guests-dec').addEventListener('click', () => {
    state.guests = Math.max(1, state.guests - 1)
    updateStepper()
  })
  document.getElementById('guests-inc').addEventListener('click', () => {
    state.guests = Math.min(8, state.guests + 1)
    updateStepper()
  })

  // Compose stream button
  document.getElementById('btn-compose').addEventListener('click', () => {
    composeAndStreamItinerary()
  })

  // Profile layout buttons
  for (const btn of document.querySelectorAll('.profile-btn')) {
    btn.addEventListener('click', () => switchLayoutProfile(btn.dataset.layout))
  }

  // Lab tabs
  for (const tab of document.querySelectorAll('.lab-tab')) {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab
      for (const t of document.querySelectorAll('.lab-tab')) {
        const active = t.dataset.tab === target
        t.classList.toggle('is-active', active)
        t.setAttribute('aria-selected', String(active))
      }
      for (const pane of document.querySelectorAll('.lab-pane')) {
        pane.hidden = pane.id !== `pane-${target}`
      }
    })
  }

  document.getElementById('btn-jump-lab').addEventListener('click', () => {
    document.getElementById('surface-lab').scrollIntoView({ behavior: 'smooth' })
  })

}

async function boot() {
  bindControls()

  // Fetch server CSP & bundle metadata
  try {
    const metaRes = await fetch('/examples/atelier-concierge/api/meta')
    if (metaRes.ok) {
      const meta = await metaRes.json()
      state.metrics.bundles = meta.bundles
      state.metrics.cspHeader = meta.csp
    }
  } catch {}

  // Dynamically import @culmjs/surface/client right inside the browser!
  const t0 = performance.now()
  clientApi = await import('/examples/atelier-concierge/vendor/culm-surface/client.js')
  state.metrics.clientImportMs = performance.now() - t0

  const enginePill = document.getElementById('pill-engine')
  enginePill.classList.add('is-ready')
  document.getElementById('engine-state').textContent = `Client Mode · ${state.metrics.clientImportMs.toFixed(0)}ms`

  // Create registry from client.js export (so there is one copy of the core)
  registry = clientApi.createRegistry()
  registry.use(createVoyaPlugin(clientApi.API_VERSION))

  // Mount Surface into Shadow DOM host
  const hostEl = document.getElementById('surface-host')
  view = mountSurface(hostEl, {
    onAction: handleSurfaceAction,
  })

  // Initial streamed composition
  await composeAndStreamItinerary({ instant: true })
  if (innerWidth < 600) switchLayoutProfile('phone')

  renderTelemetryTab()
  renderEventsTab()
}

boot().catch(err => {
  console.error('Voya boot error:', err)
  document.getElementById('engine-state').textContent = 'Boot error'
  showBanner(`Boot failed: ${err instanceof Error ? err.message : String(err)}`)
})
