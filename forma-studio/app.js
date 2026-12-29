import { FORMA_PIECES, PIECE_META } from './pieces.js'
import {
  LOOKS,
  LOOK_ORDER,
  STREAM_PRESETS,
  buildSeededDocument,
  makeProfile,
} from './presets.js'

const cspViolations = []
window.addEventListener('securitypolicyviolation', e => {
  cspViolations.push({
    effectiveDirective: e.effectiveDirective,
    violatedDirective: e.violatedDirective,
    blockedURI: e.blockedURI,
    disposition: e.disposition,
  })
  updateCspPill()
})

const $ = id => document.getElementById(id)

const PIECE_BY_ID = new Map(FORMA_PIECES.map(p => [p.id, p]))
const PIECE_IDS = FORMA_PIECES.map(p => p.id)

const LAYOUT_WIDTHS = { desktop: 1200, tablet: 800, phone: 390 }

const state = {
  client: null,
  registry: null,
  surface: null,
  view: null,
  layout: 'desktop',
  lookKey: 'saas',
  fitWidth: true,
  selectedId: 'hero1',
  savedSnapshot: null,
  clientLoadMs: 0,
  lastCompileMs: 0,
  lastSnapshot: null,
  events: [],
  idCounter: 10,
}

// ---- rAF patch queue (mirrors packages/surface/README.md) ----
const patchQueue = []
let rafScheduled = false
let askedSnapshot = false

function enqueuePatches(patches) {
  patchQueue.push(...patches)
  if (rafScheduled) return
  rafScheduled = true
  requestAnimationFrame(() => {
    rafScheduled = false
    for (const patch of patchQueue.splice(0)) {
      if (state.view.patch(patch)) {
        askedSnapshot = false
      } else if (!askedSnapshot) {
        askedSnapshot = true
        enqueuePatches([state.surface.snapshot()])
      }
    }
    refreshAfterDraw()
  })
}

function applyPatchNow(patch) {
  const ok = state.view.patch(patch)
  if (!ok) {
    state.view.patch(state.surface.snapshot())
  }
  refreshAfterDraw()
}

// ---- Helpers ----
function countPatchElements(snapshot) {
  if (!snapshot?.nodes) return 0
  let total = 0
  const walkInner = item => {
    if (item && typeof item === 'object' && 'tag' in item) {
      total++
      if (Array.isArray(item.content)) item.content.forEach(walkInner)
    }
  }
  for (const el of Object.values(snapshot.nodes)) {
    total++
    if (Array.isArray(el.content)) el.content.forEach(walkInner)
  }
  return total
}

function countSatClasses(css) {
  if (!css) return 0
  return new Set(css.match(/\.s-at\d+/g) ?? []).size
}

function shadowInlineStyleCount() {
  const host = $('surface-host')
  return host?.shadowRoot?.querySelectorAll('[style]').length ?? 0
}

let toastTimer = null
function showToast(text, kind = 'info') {
  const tray = $('toast-tray')
  const el = document.createElement('div')
  el.className = `toast ${kind === 'ok' ? 'is-ok' : kind === 'err' ? 'is-err' : ''}`
  const dot = document.createElement('span')
  dot.className = `status-dot ${kind === 'err' ? 'dot-err' : 'dot-ok'}`
  const msg = document.createElement('span')
  msg.textContent = text
  el.append(dot, msg)
  tray.replaceChildren(el)
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    el.remove()
    toastTimer = null
  }, 2600)
}

function updateCspPill() {
  const pill = $('csp-pill')
  const dot = $('csp-dot')
  const label = $('csp-label')
  const n = cspViolations.length
  if (n === 0) {
    pill.classList.remove('is-error')
    dot.className = 'status-dot dot-ok'
    label.textContent = "style-src 'self' · 0 CSP"
  } else {
    pill.classList.add('is-error')
    dot.className = 'status-dot dot-err'
    label.textContent = `${n} CSP violation${n === 1 ? '' : 's'}`
  }
}

function nextNodeId(prefix) {
  const clean = prefix.replace(/[^a-z0-9]/g, '').slice(0, 8) || 'sec'
  const existing = new Set()
  const doc = state.surface.state().document
  const walkNode = n => {
    if (!n) return
    existing.add(n.id)
    if (Array.isArray(n.children)) n.children.forEach(walkNode)
  }
  walkNode(doc.pages[0].root)
  while (existing.has(`${clean}${state.idCounter}`)) state.idCounter++
  return `${clean}${state.idCounter++}`
}

function currentChildren() {
  return state.surface.state().document.pages[0].root.children ?? []
}

function findTopNode(id) {
  return currentChildren().find(n => n.id === id) ?? null
}

// ---- Surface lifecycle ----
function createAndMountSurface({ document, revision = 0, lookKey = state.lookKey, layout = state.layout }) {
  const t0 = performance.now()
  const profile = makeProfile(layout, PIECE_IDS)
  const made = state.client.createSurface({
    registry: state.registry,
    profile,
    document,
    revision,
    pieces: FORMA_PIECES,
    icons: state.icons,
  })
  state.lastCompileMs = performance.now() - t0
  if (!made.ok) {
    showToast(made.problems[0]?.message ?? 'Failed to create surface', 'err')
    return made
  }
  state.surface = made.surface
  state.layout = layout
  state.lookKey = lookKey
  const snap = state.surface.snapshot()
  state.lastSnapshot = snap
  applyPatchNow(snap)
  return made
}

function refreshAfterDraw() {
  const snap = state.surface.snapshot()
  state.lastSnapshot = snap
  const st = state.surface.state()
  const els = countPatchElements(snap)
  const sat = countSatClasses(snap.css)
  const inlineCount = shadowInlineStyleCount()
  const look = LOOKS[state.lookKey]
  const width = LAYOUT_WIDTHS[state.layout]

  $('stat-rev').textContent = String(st.revision)
  $('stat-v').textContent = String(snap.v)
  $('stat-els').textContent = `${els}/160`
  $('stat-sat').textContent = String(sat)

  $('meta-surface-id').textContent = `surface: ${snap.surface}`
  $('meta-schema').textContent = `SCHEMA_VERSION: ${state.client.SCHEMA_VERSION}`
  $('meta-vw').textContent = `${state.layout} · ${width}px · 1vw = ${(width / 100).toFixed(1)}px`

  const frame = $('artboard-frame')
  frame.dataset.layout = state.layout
  frame.dataset.fit = String(state.fitWidth)
  $('artboard-caption').textContent = `${look.name} · ${state.layout} (${width}px) · ShadowRoot adoptedStyleSheets`
  $('artboard-compile-ms').textContent = `${state.lastCompileMs.toFixed(1)} ms`

  $('foot-inline-count').textContent = String(inlineCount)
  $('foot-css-bytes').textContent = `${(snap.css.length / 1024).toFixed(1)} KB`
  $('foot-load-ms').textContent = `${state.clientLoadMs.toFixed(1)} ms`
  $('foot-look-name').textContent = look.name

  for (const btn of document.querySelectorAll('button[data-layout]')) {
    const active = btn.dataset.layout === state.layout
    btn.classList.toggle('is-active', active)
    btn.setAttribute('aria-pressed', String(active))
  }
  for (const btn of document.querySelectorAll('button[data-look]')) {
    const active = btn.dataset.look === state.lookKey
    btn.classList.toggle('is-active', active)
    btn.setAttribute('aria-pressed', String(active))
  }

  renderLayers()
  renderInspector()
  updateCspPill()
}

// ---- Actions & Surface Ops ----
function setLayout(nextLayout) {
  const t0 = performance.now()
  const res = state.surface.setLayout(nextLayout)
  state.lastCompileMs = performance.now() - t0
  if (!res.ok) {
    showToast(`setLayout refused: ${res.problems[0]?.message}`, 'err')
    return res
  }
  state.layout = nextLayout
  applyPatchNow(res.patch)
  showToast(
    `setLayout('${nextLayout}') · rev ${res.revision} kept · v=${res.patch.v}`,
    'ok',
  )
  return res
}

function setLook(nextLookKey) {
  if (!LOOKS[nextLookKey]) return
  const st = state.surface.state()
  const nextDoc = structuredClone(st.document)
  const look = structuredClone(LOOKS[nextLookKey])
  nextDoc.look = look
  nextDoc.fonts = [
    ...new Set([
      look.headingFont,
      look.bodyFont,
      ...(look.labelFont ? [look.labelFont] : []),
    ]),
  ]
  const made = createAndMountSurface({
    document: nextDoc,
    revision: st.revision,
    lookKey: nextLookKey,
    layout: state.layout,
  })
  if (made.ok) {
    showToast(`Look switched to ${look.name} (rebuilt from state() + pieces)`, 'ok')
  }
  return made
}

function insertPiece(componentId, afterIndex = null) {
  const comp = PIECE_BY_ID.get(componentId)
  if (!comp) return { ok: false }
  const id = nextNodeId(componentId.slice(0, 4))
  const kids = currentChildren()
  // Insert above the bottom form + legal guardrail by default
  const defaultIdx = Math.max(0, kids.length - 2)
  const index = afterIndex === null ? defaultIdx : Math.min(afterIndex, kids.length)

  const defaults = {}
  for (const p of comp.props) {
    if (p.default !== undefined) defaults[p.key] = p.default
  }

  const t0 = performance.now()
  const res = state.surface.apply([
    {
      op: 'add',
      tree: state.surface.page.tree,
      parent: state.surface.page.root,
      index,
      node: {
        id,
        kind: 'instance',
        name: comp.name,
        component: componentId,
        set: defaults,
      },
    },
  ])
  state.lastCompileMs = performance.now() - t0
  if (!res.ok) {
    const p = res.problems[0]
    showToast(
      `Refused (${p.code}${p.measured !== undefined ? ` ${p.measured}/${p.limit}` : ''}): ${p.message}`,
      'err',
    )
    return res
  }
  state.selectedId = id
  applyPatchNow(res.patch)
  showToast(`Inserted ${comp.name} (#${id}) · rev ${res.revision}`, 'ok')
  return res
}

function duplicateTopNode(nodeId) {
  const kids = currentChildren()
  const idx = kids.findIndex(k => k.id === nodeId)
  if (idx < 0) return { ok: false }
  const orig = kids[idx]
  if (orig.required) {
    showToast('Cannot duplicate required guardrail node.', 'err')
    return { ok: false }
  }
  const clone = structuredClone(orig)
  const freshId = nextNodeId(orig.component ? orig.component.slice(0, 4) : orig.kind)
  clone.id = freshId
  if (clone.kind !== 'instance' && Array.isArray(clone.children)) {
    const remap = n => {
      n.id = nextNodeId(n.kind.slice(0, 4))
      if (Array.isArray(n.children)) n.children.forEach(remap)
    }
    clone.children.forEach(remap)
  }

  const t0 = performance.now()
  const res = state.surface.apply([
    {
      op: 'add',
      tree: state.surface.page.tree,
      parent: state.surface.page.root,
      index: idx + 1,
      node: clone,
    },
  ])
  state.lastCompileMs = performance.now() - t0
  if (!res.ok) {
    const p = res.problems[0]
    showToast(
      `Duplicate refused (${p.code}${p.measured !== undefined ? ` ${p.measured}/${p.limit}` : ''}): ${p.message}`,
      'err',
    )
    return res
  }
  state.selectedId = freshId
  applyPatchNow(res.patch)
  showToast(`Duplicated #${nodeId} -> #${freshId} · rev ${res.revision}`, 'ok')
  return res
}

function moveTopNode(nodeId, delta) {
  const kids = currentChildren()
  const idx = kids.findIndex(k => k.id === nodeId)
  const target = idx + delta
  if (idx < 0 || target < 0 || target >= kids.length) return { ok: false }
  const t0 = performance.now()
  const res = state.surface.apply([
    {
      op: 'move',
      tree: state.surface.page.tree,
      id: nodeId,
      parent: state.surface.page.root,
      index: target,
    },
  ])
  state.lastCompileMs = performance.now() - t0
  if (!res.ok) {
    showToast(res.problems[0]?.message ?? 'Move failed', 'err')
    return res
  }
  applyPatchNow(res.patch)
  return res
}

function removeTopNode(nodeId) {
  const t0 = performance.now()
  const res = state.surface.apply([
    {
      op: 'remove',
      tree: state.surface.page.tree,
      id: nodeId,
    },
  ])
  state.lastCompileMs = performance.now() - t0
  if (!res.ok) {
    const p = res.problems[0]
    showToast(
      `Blocked (${p.rule ?? p.code}): ${p.message}`,
      'err',
    )
    return res
  }
  if (state.selectedId === nodeId) {
    const remaining = currentChildren()
    state.selectedId = remaining[0]?.id ?? null
  }
  applyPatchNow(res.patch)
  showToast(`Removed #${nodeId} · rev ${res.revision}`, 'ok')
  return res
}

/**
 * Updates an existing piece instance's `set` or `overrides`.
 * Because `setInstance` is not in `SURFACE_TABLE`, Forma executes an atomic
 * `remove` + `add` batch keeping the exact same `id` and index so `mountSurface`
 * reconciles the shadow DOM in place.
 */
function updateInstanceNode(nodeId, mutator) {
  const kids = currentChildren()
  const idx = kids.findIndex(k => k.id === nodeId)
  if (idx < 0) return { ok: false }
  const updated = structuredClone(kids[idx])
  mutator(updated)
  delete updated.slot

  const t0 = performance.now()
  const res = state.surface.apply([
    { op: 'remove', tree: state.surface.page.tree, id: nodeId },
    {
      op: 'add',
      tree: state.surface.page.tree,
      parent: state.surface.page.root,
      index: idx,
      node: updated,
    },
  ])
  state.lastCompileMs = performance.now() - t0
  if (!res.ok) {
    showToast(`Update refused: ${res.problems[0]?.message}`, 'err')
    return res
  }
  applyPatchNow(res.patch)
  return res
}

// ---- Surface onAction Handler ----
function handleSurfaceAction(event) {
  const stamp = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  state.events.unshift({ ...event, stamp })
  if (state.events.length > 25) state.events.pop()
  renderEventLog()

  if (event.kind === 'press') {
    const rootId = event.node.split('.')[0]
    if (event.action === 'selectPiece') {
      state.selectedId = rootId
      activateTab('inspector')
      renderLayers()
      renderInspector()
      showToast(`Selected #${rootId} via surface action`, 'ok')
    } else if (event.action === 'duplicateSection') {
      duplicateTopNode(rootId)
    } else if (event.action === 'applyTheme') {
      const nextIdx = (LOOK_ORDER.indexOf(state.lookKey) + 1) % LOOK_ORDER.length
      setLook(LOOK_ORDER[nextIdx])
    }
  } else if (event.kind === 'submit') {
    showToast(
      `Form '${event.action}' submitted: ${JSON.stringify(event.input)}`,
      'ok',
    )
  } else if (event.kind === 'goTo') {
    showToast(`Link intercepted by mountSurface: ${event.href}`, 'info')
  }
}

// ---- JSONL Live Streamer ----
async function runJsonlStream(text, { live = true } = {}) {
  const lines = text.split('\n').filter(l => l.trim().length > 0)
  const logEl = $('stream-log')
  logEl.replaceChildren()
  $('stream-summary').textContent = 'streaming…'

  const stream = state.surface.stream()
  const recorded = []

  const recordStep = step => {
    if (step.patches.length) {
      enqueuePatches(step.patches)
    }
    for (const entry of step.lines) {
      recorded.push(entry)
      const li = document.createElement('li')
      li.className = `stream-item ${entry.ok ? 'is-ok' : 'is-refused'}`
      const head = document.createElement('div')
      head.className = 'event-head'
      const k = document.createElement('span')
      k.className = 'event-kind'
      k.textContent = entry.ok
        ? `line ${entry.line} · OK (${entry.op.op})`
        : `line ${entry.line} · REFUSED`
      const m = document.createElement('span')
      m.className = 'event-meta'
      m.textContent = entry.ok
        ? entry.op.node?.id ?? entry.op.id ?? ''
        : entry.problems[0]?.rule ?? entry.problems[0]?.code ?? ''
      head.append(k, m)
      li.append(head)
      if (!entry.ok) {
        const body = document.createElement('div')
        body.className = 'event-body'
        body.textContent = entry.problems[0]?.message ?? 'Refused'
        li.append(body)
      }
      logEl.append(li)
    }
  }

  for (const line of lines) {
    const step = stream.write(line + '\n')
    recordStep(step)
    if (live) {
      await new Promise(r => setTimeout(r, 180))
    }
  }

  const closed = stream.close()
  recordStep(closed)
  $('stream-summary').textContent = `${closed.applied} ok · ${closed.refused} refused`
  showToast(
    `Stream complete: ${closed.applied} applied, ${closed.refused} refused`,
    closed.refused > 0 ? 'info' : 'ok',
  )
  return { applied: closed.applied, refused: closed.refused, lines: recorded }
}

function trimCanvasForStream() {
  const kids = currentChildren()
  const removable = kids.filter(k => !k.required && k.id !== 'briefform')
  if (!removable.length) {
    showToast('Canvas already trimmed to form + required guardrail.', 'info')
    return { ok: true }
  }
  const ops = removable.map(k => ({
    op: 'remove',
    tree: state.surface.page.tree,
    id: k.id,
  }))
  const res = state.surface.apply(ops)
  if (!res.ok) {
    showToast(res.problems[0]?.message ?? 'Trim failed', 'err')
    return res
  }
  state.selectedId = currentChildren()[0]?.id ?? null
  applyPatchNow(res.patch)
  showToast(`Trimmed ${removable.length} pieces (kept form + required guardrail)`, 'ok')
  return res
}

// ---- Save & Restore ----
function saveSurfaceState() {
  const saved = state.surface.state()
  state.savedSnapshot = {
    document: saved.document,
    revision: saved.revision,
    layout: state.layout,
    lookKey: state.lookKey,
    savedAt: new Date().toLocaleTimeString(),
  }
  $('btn-restore-state').disabled = false
  $('btn-drawer-restore').disabled = false
  $('saved-state-badge').textContent = `rev ${saved.revision}`
  $('saved-state-preview').textContent = JSON.stringify(
    {
      revision: saved.revision,
      schemaVersion: saved.document.schemaVersion,
      look: saved.document.look.id,
      components: saved.document.components,
      sections: saved.document.pages[0].root.children.map(c => ({
        id: c.id,
        kind: c.kind,
        component: c.component,
        required: c.required,
      })),
    },
    null,
    2,
  )
  showToast(
    `Saved state() at rev ${saved.revision} (components: ${saved.document.components.length})`,
    'ok',
  )
  return state.savedSnapshot
}

function restoreSurfaceState() {
  if (!state.savedSnapshot) return { ok: false }
  const { document: doc, revision, lookKey, layout } = state.savedSnapshot
  const res = createAndMountSurface({
    document: structuredClone(doc),
    revision,
    lookKey,
    layout,
  })
  if (res.ok) {
    state.selectedId = currentChildren()[0]?.id ?? null
    refreshAfterDraw()
    showToast(`Restored state() at rev ${revision} with ${FORMA_PIECES.length} pieces`, 'ok')
  }
  return res
}

function tryRestoreWithoutPieces() {
  const st = state.surface.state()
  const attempted = state.client.createSurface({
    registry: state.registry,
    profile: makeProfile(state.layout, []),
    document: structuredClone(st.document),
    revision: st.revision,
  })
  const msg = attempted.ok
    ? 'Restored without pieces'
    : `Refused (${attempted.problems[0]?.rule ?? attempted.problems[0]?.code}): ${attempted.problems[0]?.message}`
  $('saved-state-preview').textContent = JSON.stringify(
    { attempt: 'restore without pieces', ok: attempted.ok, problems: attempted.problems },
    null,
    2,
  )
  showToast(msg, attempted.ok ? 'err' : 'ok')
  return attempted
}

// ---- Renderers ----
function renderPieceLibrary() {
  const container = $('piece-library')
  container.replaceChildren()
  for (const comp of FORMA_PIECES) {
    const meta = PIECE_META[comp.id]
    const card = document.createElement('div')
    card.className = 'piece-card'

    const info = document.createElement('div')
    info.className = 'piece-info'
    const nameRow = document.createElement('div')
    nameRow.className = 'piece-name-row'
    const name = document.createElement('span')
    name.className = 'piece-name'
    name.textContent = meta.label
    const tag = document.createElement('span')
    tag.className = 'piece-tag'
    tag.textContent = meta.tag
    nameRow.append(name, tag)

    const desc = document.createElement('span')
    desc.className = 'piece-desc'
    desc.textContent = meta.summary
    desc.title = meta.summary
    info.append(nameRow, desc)

    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'piece-add-btn'
    btn.dataset.insertPiece = comp.id
    btn.textContent = '+ Add'
    btn.addEventListener('click', () => insertPiece(comp.id))

    card.append(info, btn)
    container.append(card)
  }
}

function makeSvgIcon(pathD, size = 13) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')
  const p = document.createElementNS(ns, 'path')
  p.setAttribute('d', pathD)
  p.setAttribute('stroke', 'currentColor')
  p.setAttribute('stroke-width', '1.8')
  p.setAttribute('stroke-linecap', 'round')
  p.setAttribute('stroke-linejoin', 'round')
  svg.append(p)
  return svg
}

function renderLayers() {
  const list = $('layer-list')
  const kids = currentChildren()
  $('layer-count').textContent = String(kids.length)
  list.replaceChildren()

  kids.forEach((node, idx) => {
    const li = document.createElement('li')
    li.className = `layer-row${node.id === state.selectedId ? ' is-selected' : ''}${node.required ? ' is-locked' : ''}`
    li.dataset.layerId = node.id

    const main = document.createElement('div')
    main.className = 'layer-main'

    const ico = document.createElement('span')
    ico.className = 'layer-icon'
    if (node.required) {
      ico.append(makeSvgIcon('M7 11V7a5 5 0 0 1 10 0v4M5 11h14v9H5z', 13))
    } else if (node.kind === 'instance') {
      ico.append(makeSvgIcon('M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5', 13))
    } else {
      ico.append(makeSvgIcon('M4 6h16M4 12h16M4 18h10', 13))
    }

    const txt = document.createElement('div')
    txt.className = 'layer-text'
    const name = document.createElement('span')
    name.className = 'layer-name'
    name.textContent =
      node.kind === 'instance' && (!node.name || node.name === 'Component')
        ? PIECE_META[node.component]?.label ?? node.component
        : node.name || node.component || node.kind
    const sub = document.createElement('span')
    sub.className = 'layer-id'
    sub.textContent = node.required
      ? `#${node.id} · required`
      : node.component
        ? `#${node.id} · ${node.component}`
        : `#${node.id} · ${node.kind}`
    txt.append(name, sub)
    main.append(ico, txt)

    main.addEventListener('click', () => {
      state.selectedId = node.id
      activateTab('inspector')
      renderLayers()
      renderInspector()
    })

    const ctrls = document.createElement('div')
    ctrls.className = 'layer-controls'

    const up = document.createElement('button')
    up.type = 'button'
    up.className = 'icon-btn'
    up.title = 'Move up'
    up.disabled = idx === 0
    up.append(makeSvgIcon('M18 15l-6-6-6 6', 12))
    up.addEventListener('click', e => {
      e.stopPropagation()
      moveTopNode(node.id, -1)
    })

    const down = document.createElement('button')
    down.type = 'button'
    down.className = 'icon-btn'
    down.title = 'Move down'
    down.disabled = idx === kids.length - 1
    down.append(makeSvgIcon('M6 9l6 6 6-6', 12))
    down.addEventListener('click', e => {
      e.stopPropagation()
      moveTopNode(node.id, 1)
    })

    const del = document.createElement('button')
    del.type = 'button'
    del.className = 'icon-btn is-danger'
    del.title = node.required
      ? 'Try to remove the guardrail (it will be refused)'
      : 'Remove section'
    del.append(makeSvgIcon('M18 6L6 18M6 6l12 12', 12))
    del.addEventListener('click', e => {
      e.stopPropagation()
      removeTopNode(node.id)
    })

    ctrls.append(up, down, del)
    li.append(main, ctrls)
    list.append(li)
  })
}

function renderPresets() {
  const box = $('preset-buttons')
  box.replaceChildren()
  for (const [key, preset] of Object.entries(STREAM_PRESETS)) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'preset-btn'
    btn.dataset.preset = key
    const t = document.createElement('span')
    t.className = 'preset-btn-title'
    t.textContent = preset.label
    const s = document.createElement('span')
    s.className = 'preset-btn-sub'
    s.textContent = preset.description
    btn.append(t, s)
    btn.addEventListener('click', () => {
      $('jsonl-input').value = preset.lines.join('\n')
      activateTab('stream')
      trimCanvasForStream()
      runJsonlStream($('jsonl-input').value, { live: true })
    })
    box.append(btn)
  }
  $('jsonl-input').value = STREAM_PRESETS.resilient.lines.join('\n')
}

function renderInspector() {
  const body = $('inspector-body')
  body.replaceChildren()
  const node = state.selectedId ? findTopNode(state.selectedId) : null

  if (!node) {
    const empty = document.createElement('div')
    empty.className = 'empty-note'
    empty.textContent = 'Select any section in Canvas Layers or press an Inspect button on the artboard.'
    body.append(empty)
    return
  }

  const header = document.createElement('div')
  header.className = 'inspector-header'
  const titleRow = document.createElement('div')
  titleRow.className = 'inspector-title-row'
  const h = document.createElement('h3')
  h.className = 'inspector-title'
  h.textContent = node.name || node.component || node.kind
  const idBadge = document.createElement('span')
  idBadge.className = 'panel-count'
  idBadge.textContent = `#${node.id}`
  titleRow.append(h, idBadge)
  const sub = document.createElement('div')
  sub.className = 'inspector-sub'
  sub.textContent =
    node.kind === 'instance'
      ? `kind: instance · piece: ${node.component}`
      : `kind: ${node.kind}${node.required ? ' · required: true' : ''}`
  header.append(titleRow, sub)
  body.append(header)

  if (node.kind === 'instance') {
    const comp = PIECE_BY_ID.get(node.component)
    if (!comp) return

    const currentSet = node.set ?? {}

    // Choice / Variant pickers
    const choices = comp.props.filter(p => p.type === 'choice')
    for (const p of choices) {
      const grp = document.createElement('div')
      grp.className = 'field-group'
      const lbl = document.createElement('span')
      lbl.className = 'field-label'
      lbl.textContent = p.label
      const row = document.createElement('div')
      row.className = 'choice-row'
      const activeVal = currentSet[p.key] ?? p.default ?? p.options[0]
      for (const opt of p.options) {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = `choice-pill${activeVal === opt ? ' is-active' : ''}`
        btn.textContent = opt
        btn.dataset.variantKey = p.key
        btn.dataset.variantVal = opt
        btn.addEventListener('click', () => {
          updateInstanceNode(node.id, n => {
            n.set = { ...(n.set ?? {}), [p.key]: opt }
          })
        })
        row.append(btn)
      }
      grp.append(lbl, row)
      body.append(grp)
    }

    // Text & Toggle settings
    const otherProps = comp.props.filter(p => p.type !== 'choice')
    for (const p of otherProps) {
      if (p.type === 'toggle') {
        const row = document.createElement('label')
        row.className = 'toggle-row'
        const lbl = document.createElement('span')
        lbl.className = 'field-label'
        lbl.textContent = p.label
        const chk = document.createElement('input')
        chk.type = 'checkbox'
        chk.checked = currentSet[p.key] !== undefined ? Boolean(currentSet[p.key]) : Boolean(p.default)
        chk.addEventListener('change', () => {
          updateInstanceNode(node.id, n => {
            n.set = { ...(n.set ?? {}), [p.key]: chk.checked }
          })
        })
        row.append(lbl, chk)
        body.append(row)
      } else if (p.type === 'text') {
        const grp = document.createElement('div')
        grp.className = 'field-group'
        const lbl = document.createElement('label')
        lbl.className = 'field-label'
        const inputId = `prop-${node.id}-${p.key}`
        lbl.setAttribute('for', inputId)
        lbl.textContent = p.label
        const inp = document.createElement('input')
        inp.type = 'text'
        inp.id = inputId
        inp.className = 'text-input'
        inp.value = String(currentSet[p.key] ?? p.default ?? '')
        inp.addEventListener('change', () => {
          updateInstanceNode(node.id, n => {
            n.set = { ...(n.set ?? {}), [p.key]: inp.value }
          })
        })
        grp.append(lbl, inp)
        body.append(grp)
      }
    }

    // Part Overrides section
    const div = document.createElement('div')
    div.className = 'divider-line'
    body.append(div)

    const ovTitle = document.createElement('span')
    ovTitle.className = 'panel-title'
    ovTitle.textContent = 'Part Overrides (instance.overrides)'
    body.append(ovTitle)

    const rootOv = node.overrides?.root?.style?.base ?? {}
    const radiusGrp = document.createElement('div')
    radiusGrp.className = 'field-group'
    const rLbl = document.createElement('span')
    rLbl.className = 'field-label'
    rLbl.textContent = 'Root Corner Radius Override'
    const rRow = document.createElement('div')
    rRow.className = 'choice-row'
    for (const rVal of [0, 8, 16, 24]) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `choice-pill${rootOv.radius === rVal ? ' is-active' : ''}`
      btn.textContent = `${rVal}px`
      btn.addEventListener('click', () => {
        updateInstanceNode(node.id, n => {
          n.overrides = {
            ...(n.overrides ?? {}),
            root: {
              ...(n.overrides?.root ?? {}),
              style: {
                ...(n.overrides?.root?.style ?? {}),
                base: {
                  ...(n.overrides?.root?.style?.base ?? {}),
                  radius: rVal,
                },
              },
            },
          }
        })
      })
      rRow.append(btn)
    }
    radiusGrp.append(rLbl, rRow)
    body.append(radiusGrp)

    // Action buttons for selected instance
    const actionRow = document.createElement('div')
    actionRow.className = 'btn-row'
    const dupBtn = document.createElement('button')
    dupBtn.type = 'button'
    dupBtn.className = 'btn-secondary'
    dupBtn.textContent = 'Duplicate Piece'
    dupBtn.addEventListener('click', () => duplicateTopNode(node.id))
    const rmBtn = document.createElement('button')
    rmBtn.type = 'button'
    rmBtn.className = 'btn-danger-outline'
    rmBtn.textContent = 'Remove'
    rmBtn.addEventListener('click', () => removeTopNode(node.id))
    actionRow.append(dupBtn, rmBtn)
    body.append(actionRow)

    const note = document.createElement('div')
    note.className = 'info-callout'
    note.innerHTML =
      '<strong>How edits work:</strong> the Inspector sends one atomic <code>remove</code> + <code>add</code> batch keeping <code>#' +
      node.id +
      '</code>.'
    body.append(note)
  } else if (node.required) {
    const info = document.createElement('div')
    info.className = 'info-callout'
    info.innerHTML =
      '<strong>Protected Guardrail:</strong> Seeded via <code>emptySite()</code> with <code>required: true</code>. Any batch attempting to remove or hide this node is refused with <code>POLICY_VIOLATION (required)</code>.'
    body.append(info)

    const testBtn = document.createElement('button')
    testBtn.type = 'button'
    testBtn.className = 'btn-danger-outline btn-full'
    testBtn.textContent = 'Try to Remove the Guardrail'
    testBtn.addEventListener('click', () => removeTopNode(node.id))
    body.append(testBtn)
  } else {
    const info = document.createElement('div')
    info.className = 'info-callout'
    info.textContent =
      'Live Surface Form with action "submitBrief" and a date field. Type text in the form, then switch Desktop / Tablet / Phone to see that what you typed stays.'
    body.append(info)
  }
}

function renderEventLog() {
  const list = $('event-log')
  list.replaceChildren()
  if (!state.events.length) {
    const empty = document.createElement('li')
    empty.className = 'event-empty'
    empty.textContent = 'Click any piece button or submit the form to observe live mountSurface events.'
    list.append(empty)
    return
  }
  for (const ev of state.events) {
    const li = document.createElement('li')
    li.className = 'event-item'
    const head = document.createElement('div')
    head.className = 'event-head'
    const k = document.createElement('span')
    k.className = 'event-kind'
    k.textContent = `${ev.kind} · ${ev.action ?? ev.href ?? ''}`
    const t = document.createElement('span')
    t.className = 'event-meta'
    t.textContent = ev.stamp
    head.append(k, t)
    const b = document.createElement('div')
    b.className = 'event-body'
    b.textContent = ev.input
      ? `node=${ev.node} input=${JSON.stringify(ev.input)}`
      : `node=${ev.node ?? '—'}`
    li.append(head, b)
    list.append(li)
  }
}

function activateTab(tabName) {
  for (const btn of document.querySelectorAll('.tab-btn')) {
    const active = btn.dataset.tab === tabName
    btn.classList.toggle('is-active', active)
    btn.setAttribute('aria-selected', String(active))
  }
  for (const panel of document.querySelectorAll('.tab-panel')) {
    const active = panel.id === `panel-${tabName}`
    panel.hidden = !active
    panel.classList.toggle('is-active', active)
  }
}

// ---- Wire Controls ----
function bindUi() {
  for (const btn of document.querySelectorAll('button[data-layout]')) {
    btn.addEventListener('click', () => setLayout(btn.dataset.layout))
  }
  for (const btn of document.querySelectorAll('button[data-look]')) {
    btn.addEventListener('click', () => setLook(btn.dataset.look))
  }
  for (const btn of document.querySelectorAll('.tab-btn')) {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab))
  }
  $('btn-fit-toggle').addEventListener('click', () => {
    state.fitWidth = !state.fitWidth
    $('btn-fit-toggle').setAttribute('aria-pressed', String(state.fitWidth))
    $('btn-fit-toggle').textContent = state.fitWidth ? 'Fit Width' : '1:1 (1200px)'
    $('artboard-frame').dataset.fit = String(state.fitWidth)
  })
  $('btn-save-state').addEventListener('click', saveSurfaceState)
  $('btn-restore-state').addEventListener('click', restoreSurfaceState)
  $('btn-drawer-save').addEventListener('click', saveSurfaceState)
  $('btn-drawer-restore').addEventListener('click', restoreSurfaceState)
  $('btn-test-restore-no-pieces').addEventListener('click', tryRestoreWithoutPieces)
  $('btn-reset-doc').addEventListener('click', () => {
    const doc = buildSeededDocument(
      state.client.emptySite,
      state.client.SCHEMA_VERSION,
      LOOKS[state.lookKey],
    )
    state.selectedId = 'hero1'
    createAndMountSurface({ document: doc, revision: 0, lookKey: state.lookKey, layout: state.layout })
    showToast('Reset canvas from emptySite() + SCHEMA_VERSION', 'ok')
  })
  $('btn-clear-events').addEventListener('click', () => {
    state.events = []
    renderEventLog()
  })
  $('btn-stream-live').addEventListener('click', () => {
    runJsonlStream($('jsonl-input').value, { live: true })
  })
  $('btn-stream-instant').addEventListener('click', () => {
    runJsonlStream($('jsonl-input').value, { live: false })
  })
  $('btn-clear-canvas').addEventListener('click', trimCanvasForStream)
}

// ---- Boot ----
async function boot() {
  bindUi()
  renderPieceLibrary()
  renderPresets()

  // Dynamically import mount.js and self-contained client.js in pure Client Mode
  const { mountSurface } = await import('/examples/forma-studio/vendor/culm-surface/mount.js')
  const tLoad = performance.now()
  const C = await import('/examples/forma-studio/vendor/culm-surface/client.js')
  state.clientLoadMs = performance.now() - tLoad

  state.client = C
  state.icons = (await import('/examples/forma-studio/vendor/culm-surface/client-icons.js')).ICONS
  state.registry = C.createRegistry()
  state.view = mountSurface($('surface-host'), {
    onAction: handleSurfaceAction,
  })

  // Seed document with client exports `emptySite` & `SCHEMA_VERSION`
  const seeded = buildSeededDocument(C.emptySite, C.SCHEMA_VERSION, LOOKS.saas)
  createAndMountSurface({ document: seeded, revision: 0, lookKey: 'saas', layout: 'desktop' })
}

boot().catch(err => {
  console.error('Forma boot error:', err)
  showToast(`Boot error: ${err.message}`, 'err')
})
