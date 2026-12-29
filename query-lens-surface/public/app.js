/**
 * QueryLens browser host runtime.
 * Loads @culmjs/surface/mount from /vendor/mount.js under strict style-src 'self' CSP,
 * queues patches on requestAnimationFrame, handles live SSE Outline v2 streams,
 * and dispatches onAction events back to the server.
 */
import { mountSurface } from '/vendor/mount.js';

const elSurfaceHost = document.getElementById('surface-host');
const elSurfaceFrame = document.getElementById('surface-frame');
const elPresetList = document.getElementById('preset-list');
const elSchemaTree = document.getElementById('schema-tree');
const elSqlEditor = document.getElementById('sql-editor');
const elSqlEngine = document.getElementById('sql-engine-badge');
const elTopTitle = document.getElementById('topbar-title');
const elMetaRev = document.getElementById('meta-rev');
const elMetaEls = document.getElementById('meta-els');
const elMetaHalo = document.getElementById('meta-halo');
const elMetaCsp = document.getElementById('meta-csp');
const elOutlineBadge = document.getElementById('badge-outline');
const elStreamSummary = document.getElementById('stream-summary');
const elStreamIndicator = document.getElementById('stream-indicator');
const elOutlineLog = document.getElementById('outline-log');
const elActionLog = document.getElementById('action-log');
const elShadowStyleCount = document.getElementById('shadow-style-count');
const elBtnRunStream = document.getElementById('btn-run-stream');
const elBtnFaultStream = document.getElementById('btn-fault-stream');
const elBtnToggleDrawer = document.getElementById('btn-toggle-drawer');

let presets = [];
let activePresetId = 'revenue';
let activeSource = null;
let cspViolations = 0;

// Track any CSP violation in real time (should always remain 0!)
document.addEventListener('securitypolicyviolation', (ev) => {
  cspViolations++;
  elMetaCsp.textContent = `CSP ${cspViolations} viol (${ev.violatedDirective})`;
  elMetaCsp.classList.remove('meta-chip-emerald');
  elMetaCsp.classList.add('meta-chip-danger');
});

// rAF-batched patch queue as recommended by @culmjs/surface docs
const patchQueue = [];
let rafPending = false;
let snapshotRequested = false;

const view = mountSurface(elSurfaceHost, {
  onAction(event) {
    dispatchAction(event);
  },
});

function receivePatches(patches) {
  if (!Array.isArray(patches) || !patches.length) return;
  patchQueue.push(...patches);
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(drainPatches);
}

function drainPatches() {
  rafPending = false;
  for (const patch of patchQueue.splice(0)) {
    try {
      if (view.patch(patch)) {
        snapshotRequested = false;
      } else if (!snapshotRequested) {
        snapshotRequested = true;
        recoverSnapshot();
      }
    } catch (err) {
      appendActionEntry({
        timestamp: nowTime(),
        summary: `Patch error: ${err instanceof Error ? err.message : String(err)}`,
        status: 'refused',
      });
    }
  }
  updateShadowAudit();
}

async function recoverSnapshot() {
  const res = await fetch('/api/snapshot');
  const data = await res.json();
  if (data.ok && data.snapshot) {
    receivePatches([data.snapshot]);
    updateMetrics(data.metrics);
  }
}

function updateShadowAudit() {
  const root = elSurfaceHost.shadowRoot;
  const count = root ? root.querySelectorAll('[style]').length : 0;
  elShadowStyleCount.textContent = `${count} [style] in Shadow DOM`;
}

function nowTime() {
  return new Date().toISOString().slice(11, 19);
}

function updateMetrics(metrics) {
  if (!metrics) return;
  elMetaRev.textContent = `rev ${metrics.revision} · v${metrics.v}`;
  elMetaEls.textContent = `${metrics.elements} / ${metrics.elementsCeiling} els`;
  elMetaHalo.textContent = metrics.hasPaintOrderStroke ? 'halo paint-order' : 'no halo';
  elSurfaceFrame.dataset.layout = metrics.layout;

  document.querySelectorAll('[data-layout]').forEach((btn) => {
    if (btn.classList.contains('seg-btn')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.layout === metrics.layout));
    }
  });
  document.querySelectorAll('[data-look]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.look === metrics.lookMode));
  });
  document.body.dataset.canvasTheme = metrics.lookMode;
}

function clearList(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

function appendLogEntry({ tag, badge, text, status }) {
  const li = document.createElement('li');
  li.className = 'log-row';
  li.dataset.status = status;

  const top = document.createElement('div');
  top.className = 'log-top';

  const left = document.createElement('span');
  left.textContent = tag;
  const right = document.createElement('span');
  right.textContent = badge;

  top.append(left, right);

  const body = document.createElement('div');
  body.className = 'log-code';
  body.textContent = text;

  li.append(top, body);
  elOutlineLog.appendChild(li);
  elOutlineLog.scrollTop = elOutlineLog.scrollHeight;
}

function appendActionEntry({ timestamp, summary, detail, status = 'ok' }) {
  const li = document.createElement('li');
  li.className = 'log-row';
  li.dataset.status = status;

  const top = document.createElement('div');
  top.className = 'log-top';

  const left = document.createElement('span');
  left.textContent = timestamp;
  const right = document.createElement('span');
  right.textContent = status === 'ok' ? 'PATCHED' : 'ERROR';

  top.append(left, right);

  const body = document.createElement('div');
  body.className = 'log-code';
  body.textContent = detail ? `${summary} — ${detail}` : summary;

  li.append(top, body);
  elActionLog.prepend(li);
}

function renderPresets() {
  clearList(elPresetList);
  for (const p of presets) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-item';
    btn.dataset.presetId = p.id;
    btn.dataset.active = String(p.id === activePresetId);

    const top = document.createElement('span');
    top.className = 'preset-top';
    const title = document.createElement('span');
    title.className = 'preset-title';
    title.textContent = p.name;
    const badge = document.createElement('span');
    badge.className = 'preset-badge';
    badge.textContent = p.badge.split(' ')[0];
    top.append(title, badge);

    const meta = document.createElement('span');
    meta.className = 'preset-meta';
    meta.textContent = p.table;

    btn.append(top, meta);
    btn.addEventListener('click', () => {
      selectPreset(p.id);
      startOutlineStream({ presetId: p.id, fault: false });
    });
    elPresetList.appendChild(btn);
  }
}

function selectPreset(presetId) {
  activePresetId = presetId;
  const preset = presets.find((p) => p.id === presetId);
  if (preset) {
    elSqlEditor.value = preset.sql;
    elSqlEngine.textContent = preset.badge;
    elTopTitle.textContent = preset.name;
  }
  elPresetList.querySelectorAll('.preset-item').forEach((node) => {
    node.dataset.active = String(node.dataset.presetId === presetId);
  });
}

function renderSchema(schema) {
  clearList(elSchemaTree);
  for (const item of schema) {
    const box = document.createElement('div');
    box.className = 'schema-node';

    const row = document.createElement('div');
    row.className = 'schema-table-row';
    const name = document.createElement('span');
    name.textContent = item.table;
    const rows = document.createElement('span');
    rows.className = 'schema-rows';
    rows.textContent = item.rows;
    row.append(name, rows);

    const cols = document.createElement('div');
    cols.className = 'schema-cols';
    cols.textContent = item.columns.join(', ');

    box.append(row, cols);
    elSchemaTree.appendChild(box);
  }
}

function startOutlineStream({ presetId = activePresetId, fault = false, delay = 10 } = {}) {
  if (activeSource) {
    activeSource.close();
    activeSource = null;
  }

  clearList(elOutlineLog);
  elStreamIndicator.dataset.state = 'streaming';
  elStreamIndicator.textContent = 'STREAMING';
  elStreamSummary.textContent = fault
    ? 'Streaming sections, one of them bad…'
    : 'Streaming Outline v2 sections…';

  const url = `/api/stream?preset=${encodeURIComponent(presetId)}&fault=${fault ? '1' : '0'}&delay=${delay}`;
  const es = new EventSource(url);
  activeSource = es;

  es.addEventListener('init', (ev) => {
    const data = JSON.parse(ev.data);
    receivePatches([data.snapshot]);
    appendLogEntry({
      tag: `INIT · OUTLINE v${data.outlineVersion}`,
      badge: fault ? 'ONE BAD SECTION' : 'CLEAN STREAM',
      text: `surface=${data.snapshot.surface} layout=${data.layout} look=${data.lookMode}`,
      status: 'line',
    });
  });

  es.addEventListener('chunk', (ev) => {
    const data = JSON.parse(ev.data);
    if (data.patches?.length) receivePatches(data.patches);

    // Show section starts, fault lines, and all commit/refusal events cleanly
    if (data.charCount > 1000 || data.preview.includes('-$184,600')) {
      appendLogEntry({
        tag: `L${data.seqLine} · SEC ${data.sectionIndex}`,
        badge: data.charCount > 1000 ? `${data.charCount.toLocaleString('en-US')} chars` : 'BAD LINE',
        text: data.preview,
        status: 'line',
      });
    }

    for (const r of data.results ?? []) {
      if (r.ok) {
        appendLogEntry({
          tag: `LINE ${r.line} · ${r.op.toUpperCase()}`,
          badge: r.nodeId ? `${r.kind ?? 'node'}.${r.nodeId}` : 'APPLIED',
          text: `Committed section root (${r.kind ?? r.op})`,
          status: 'ok',
        });
      } else {
        const p = r.problems?.[0];
        appendLogEntry({
          tag: `LINE ${r.line} · DROPPED`,
          badge: p?.code ?? 'REFUSED',
          text: p?.message ?? 'Refused outline section',
          status: 'refused',
        });
      }
    }
  });

  es.addEventListener('done', (ev) => {
    const data = JSON.parse(ev.data);
    if (data.patches?.length) receivePatches(data.patches);

    for (const r of data.results ?? []) {
      if (r.ok) {
        appendLogEntry({
          tag: `LINE ${r.line} · ${r.op.toUpperCase()}`,
          badge: r.nodeId ? `${r.kind ?? 'node'}.${r.nodeId}` : 'APPLIED',
          text: `Final section committed (${r.kind ?? r.op})`,
          status: 'ok',
        });
      } else {
        const p = r.problems?.[0];
        appendLogEntry({
          tag: `LINE ${r.line} · DROPPED`,
          badge: p?.code ?? 'REFUSED',
          text: p?.message ?? 'Refused outline section',
          status: 'refused',
        });
      }
    }

    elStreamIndicator.dataset.state = 'done';
    elStreamIndicator.textContent = 'LIVE';
    elStreamSummary.textContent = `Done · ${data.applied} applied · ${data.refused} refused`;
    updateMetrics(data.metrics);

    es.close();
    if (activeSource === es) activeSource = null;
  });

  es.addEventListener('error', () => {
    if (es.readyState === EventSource.CLOSED) return;
    elStreamIndicator.dataset.state = 'idle';
    elStreamIndicator.textContent = 'ERR';
    es.close();
    if (activeSource === es) activeSource = null;
  });
}

async function dispatchAction(event) {
  const res = await fetch('/api/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
  });
  const data = await res.json();
  if (data.ok) {
    receivePatches(data.patches);
    updateMetrics(data.metrics);
    appendActionEntry({
      timestamp: data.actionEntry?.timestamp ?? nowTime(),
      summary: data.summary,
      detail: `${event.kind}:${event.action}${event.row ? ` row=${event.row}` : ''}`,
      status: 'ok',
    });
  } else {
    appendActionEntry({
      timestamp: nowTime(),
      summary: data.error ?? data.problems?.[0]?.message ?? 'Action refused',
      status: 'refused',
    });
  }
}

async function switchLayout(layout) {
  const res = await fetch('/api/layout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ layout }),
  });
  const data = await res.json();
  if (data.ok) {
    receivePatches([data.patch]);
    updateMetrics(data.metrics);
    appendActionEntry({
      timestamp: nowTime(),
      summary: `surface.setLayout("${layout}") redrew at rev ${data.revision}`,
      status: 'ok',
    });
  }
}

async function switchLook(lookMode) {
  const res = await fetch('/api/look', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lookMode }),
  });
  const data = await res.json();
  if (data.ok) {
    receivePatches([data.snapshot]);
    updateMetrics(data.metrics);
    appendActionEntry({
      timestamp: nowTime(),
      summary: `Switched Surface Look to "${lookMode}"`,
      status: 'ok',
    });
  }
}

// Wire controls
document.querySelectorAll('.seg-btn[data-layout]').forEach((btn) => {
  btn.addEventListener('click', () => switchLayout(btn.dataset.layout));
});

document.querySelectorAll('.seg-btn[data-look]').forEach((btn) => {
  btn.addEventListener('click', () => switchLook(btn.dataset.look));
});

elBtnRunStream.addEventListener('click', () => {
  startOutlineStream({ presetId: activePresetId, fault: false, delay: 8 });
});

elBtnFaultStream.addEventListener('click', () => {
  startOutlineStream({ presetId: activePresetId, fault: true, delay: 8 });
});

elBtnToggleDrawer.addEventListener('click', () => {
  const open = document.body.dataset.drawer !== 'closed';
  document.body.dataset.drawer = open ? 'closed' : 'open';
  elBtnToggleDrawer.setAttribute('aria-expanded', String(!open));
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((t) => {
      t.setAttribute('aria-selected', String(t.dataset.tab === tab));
    });
    document.getElementById('panel-stream').dataset.active = String(tab === 'stream');
    document.getElementById('panel-actions').dataset.active = String(tab === 'actions');
  });
});

// Bootstrap initial state and kick off a live SSE Outline v2 stream on load
async function init() {
  const res = await fetch('/api/bootstrap');
  const data = await res.json();
  presets = data.presets;
  activePresetId = data.presetId;
  elOutlineBadge.textContent = `OUTLINE v${data.outlineVersion}`;
  renderPresets();
  selectPreset(activePresetId);
  renderSchema(data.schema);
  receivePatches([data.snapshot]);
  updateMetrics(data.metrics);

  // Immediately stream the active preset over SSE so the live Outline v2 panel populates
  startOutlineStream({ presetId: activePresetId, fault: false, delay: 6 });
}

init();
