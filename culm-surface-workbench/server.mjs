import { compileSurface } from '@culmjs/core'
import {
  DESCRIBE_VERSION,
  ORDER_RULES,
  OUTLINE_VERSION,
  createSurface,
  describeSurface,
} from '@culmjs/surface'
import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  LOOKS,
  SURFACE_PROFILE,
  capacityOutlineLines,
  computeTelemetryTick,
  createOpsRegistry,
  incidentJsonLines,
  initialTelemetryData,
  rollbackInitialDocument,
  rollbackJsonLines,
} from './scenarios.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = path.join(__dirname, 'public')
const MOUNT_MODULE_PATH = path.join(
  __dirname,
  'node_modules',
  '@culmjs',
  'surface',
  'dist',
  'mount.js',
)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
}

const SCENARIO_META = {
  incident: {
    id: 'incident',
    title: 'Incident Triage Room',
    subtitle: 'JSON-lines stream · setData() live rows · pulse beacon',
    spelling: 'core',
  },
  capacity: {
    id: 'capacity',
    title: 'Cluster Capacity Brief',
    subtitle: 'Outline spelling · 1-line-late flush · SVG bar chart & table',
    spelling: 'outline',
  },
  rollback: {
    id: 'rollback',
    title: 'Deployment Rollback Approval',
    subtitle: 'required: true guard · baseRevision & idempotency key',
    spelling: 'core',
  },
}

function countStyleAttrs(nodes) {
  let count = 0
  const walkEl = e => {
    if (e.attrs && 'style' in e.attrs) count += 1
    for (const c of e.content ?? []) {
      if (typeof c === 'object' && c && 'tag' in c) walkEl(c)
    }
  }
  for (const e of Object.values(nodes)) walkEl(e)
  return count
}

function measureSurface(registry, surface, data, layout = 'desktop') {
  const { document, revision } = surface.state()
  const snap = surface.snapshot()
  const compiled = compileSurface(document, {
    registry,
    profile: { ...SURFACE_PROFILE, layout },
    data,
  })
  const css = snap.css ?? ''
  return {
    surfaceId: snap.surface,
    layout,
    revision,
    v: snap.v,
    elements: compiled.ok ? compiled.elements : 0,
    maxElements: SURFACE_PROFILE.elements,
    depth: compiled.ok ? compiled.depth : 0,
    maxDepth: SURFACE_PROFILE.depth,
    cssBytes: Buffer.byteLength(css, 'utf8'),
    styleAttrs: countStyleAttrs(snap.nodes),
    sAtClasses: (css.match(/\.s-at\d+\{/g) ?? []).length,
    nodeCount: Object.keys(snap.nodes).length,
  }
}

export function createWorkbenchState() {
  const registry = createOpsRegistry()
  let lookKey = 'dark'
  let layout = 'desktop'
  let scenario = 'incident'
  let telemetryTick = 0
  let data = initialTelemetryData()
  let savedSnapshotState = null
  let actionHistory = []

  const activeProfile = () => ({ ...SURFACE_PROFILE, layout })

  const buildFreshSurface = (nextScenario, nextLookKey) => {
    scenario = nextScenario
    lookKey = nextLookKey
    const look = LOOKS[lookKey] ?? LOOKS.dark
    if (scenario === 'incident') {
      telemetryTick = 0
      data = initialTelemetryData()
      const made = createSurface({
        registry,
        profile: activeProfile(),
        look,
        data,
      })
      if (!made.ok) throw new Error(made.problems[0].message)
      return made.surface
    }
    if (scenario === 'rollback') {
      const made = createSurface({
        registry,
        profile: activeProfile(),
        document: rollbackInitialDocument(look),
        revision: 0,
      })
      if (!made.ok) throw new Error(made.problems[0].message)
      return made.surface
    }
    const made = createSurface({
      registry,
      profile: activeProfile(),
      look,
    })
    if (!made.ok) throw new Error(made.problems[0].message)
    return made.surface
  }

  let surface = buildFreshSurface('incident', 'dark')
  // Pre-populate default incident scenario so the workbench opens immediately rich and interactive
  {
    const s = surface.stream()
    for (const line of incidentJsonLines()) s.write(line + '\n')
    s.close()
  }

  const getLinesForScenario = id => {
    if (id === 'incident') return { spelling: 'core', lines: incidentJsonLines() }
    if (id === 'capacity') return { spelling: 'outline', lines: capacityOutlineLines() }
    if (id === 'rollback') return { spelling: 'core', lines: rollbackJsonLines() }
    return null
  }

  const getDataForScenario = () => (scenario === 'incident' ? data : undefined)

  const summaryPayload = () => ({
    scenario,
    scenarioMeta: SCENARIO_META[scenario],
    scenarios: Object.values(SCENARIO_META),
    lookKey,
    lookName: LOOKS[lookKey].name,
    layout,
    telemetryTick,
    metrics: measureSurface(registry, surface, getDataForScenario(), layout),
    savedRevision: savedSnapshotState?.revision ?? null,
  })

  const switchLayout = nextLayout => {
    const revBefore = surface.state().revision
    const res = surface.setLayout(nextLayout)
    if (!res.ok) return { ok: false, problems: res.problems }
    layout = nextLayout
    return {
      ok: true,
      revisionKept: res.revision === revBefore,
      patch: res.patch,
      ...summaryPayload(),
    }
  }

  const switchLook = nextLookKey => {
    if (!LOOKS[nextLookKey]) return { ok: false, error: 'Unknown look' }
    lookKey = nextLookKey
    const { document, revision } = surface.state()
    const nextDoc = { ...document, look: structuredClone(LOOKS[lookKey]) }
    const made = createSurface({
      registry,
      profile: activeProfile(),
      document: nextDoc,
      revision,
      data: getDataForScenario(),
    })
    if (!made.ok) return { ok: false, problems: made.problems }
    surface = made.surface
    return {
      ok: true,
      patch: surface.snapshot(),
      ...summaryPayload(),
    }
  }

  const tickTelemetry = () => {
    telemetryTick += 1
    data = computeTelemetryTick(data, telemetryTick)
    if (scenario !== 'incident') {
      return {
        ok: true,
        skipped: true,
        message: 'Live telemetry rows are bound in the Incident Triage Room scenario.',
        ...summaryPayload(),
      }
    }
    const res = surface.setData(data)
    if (!res.ok) return { ok: false, problems: res.problems }
    return {
      ok: true,
      patch: res.patch,
      data,
      ...summaryPayload(),
    }
  }

  const saveAndRestore = () => {
    const saved = surface.state()
    savedSnapshotState = saved
    const beforeId = surface.snapshot().surface
    const beforeV = surface.snapshot().v

    const restored = createSurface({
      registry,
      profile: activeProfile(),
      document: saved.document,
      revision: saved.revision,
      data: getDataForScenario(),
    })
    if (!restored.ok) return { ok: false, problems: restored.problems }
    surface = restored.surface
    const snap = surface.snapshot()
    return {
      ok: true,
      proof: {
        beforeSurfaceId: beforeId,
        beforeV,
        afterSurfaceId: snap.surface,
        afterV: snap.v,
        preservedRevision: surface.state().revision,
        surfaceIdChanged: beforeId !== snap.surface,
        vResetToOne: snap.v === 1,
        savedDocumentBytes: Buffer.byteLength(JSON.stringify(saved.document), 'utf8'),
      },
      patch: snap,
      ...summaryPayload(),
    }
  }

  const handleAction = event => {
    if (!event || typeof event !== 'object') {
      return { ok: false, error: 'Malformed SurfaceEvent payload' }
    }
    const ts = new Date().toISOString().slice(11, 19)
    let summary = ''
    let patch = null
    let revision = surface.state().revision

    if (event.kind === 'goTo') {
      if (typeof event.href !== 'string') {
        return { ok: false, error: 'Invalid goTo href' }
      }
      summary = `Intercepted navigation to ${event.href} (page stayed mounted)`
    } else if (event.kind === 'press') {
      if (typeof event.action !== 'string' || typeof event.node !== 'string') {
        return { ok: false, error: 'Invalid press event' }
      }
      if (event.action === 'acknowledge_service' && typeof event.row === 'string') {
        const match = data.rows.services.find(s => s.id === event.row)
        if (!match) return { ok: false, error: `Unknown service row: ${event.row}` }
        data = {
          ...data,
          values: {
            ...data.values,
            commanderNote: `Acknowledged ${match.name} (${match.region}) at ${ts} UTC`,
          },
          rows: {
            services: data.rows.services.map(s =>
              s.id === event.row
                ? { ...s, status: 'ACKNOWLEDGED', latency: '98 ms', errorRate: '0.2%' }
                : s,
            ),
          },
        }
        const res = surface.setData(data)
        if (!res.ok) return { ok: false, problems: res.problems }
        patch = res.patch
        revision = res.revision
        summary = `Acknowledged ${match.name} (row=${event.row}) via setData()`
      } else if (event.action === 'escalate_service' && typeof event.row === 'string') {
        const match = data.rows.services.find(s => s.id === event.row)
        if (!match) return { ok: false, error: `Unknown service row: ${event.row}` }
        data = {
          ...data,
          values: {
            ...data.values,
            severity: 'SEV-0 · WAR ROOM',
            commanderNote: `Escalated ${match.name} to ${match.owner} war room`,
          },
          rows: {
            services: data.rows.services.map(s =>
              s.id === event.row ? { ...s, status: 'ESCALATED' } : s,
            ),
          },
        }
        const res = surface.setData(data)
        if (!res.ok) return { ok: false, problems: res.problems }
        patch = res.patch
        revision = res.revision
        summary = `Escalated ${match.name} (row=${event.row}) -> SEV-0`
      } else if (event.action === 'page_secondary') {
        data = {
          ...data,
          values: {
            ...data.values,
            commanderNote: `Secondary on-call paged via PagerDuty at ${ts} UTC`,
          },
        }
        const res = surface.setData(data)
        if (!res.ok) return { ok: false, problems: res.problems }
        patch = res.patch
        revision = res.revision
        summary = 'Paged secondary Incident Commander (live surface updated)'
      } else if (event.action === 'rebalance_shard') {
        const res = surface.apply([
          {
            op: 'setText',
            tree: surface.page.tree,
            id: 'ck1v',
            text: '36.2%',
          },
          {
            op: 'setText',
            tree: surface.page.tree,
            id: 'diagnote',
            text: `Rebalance dispatched at ${ts} UTC: 12% of us-east-1 ingress shifted to eu-west-1; c7g saturation dropping toward 72%.`,
          },
        ])
        if (!res.ok) return { ok: false, problems: res.problems }
        patch = res.patch
        revision = res.revision
        summary = 'Triggered cross-AZ shard rebalance via setText ops'
      } else if (event.action === 'drain_canary') {
        const res = surface.apply([
          {
            op: 'setText',
            tree: surface.page.tree,
            id: 'ck2v',
            text: '61.5%',
          },
          {
            op: 'setText',
            tree: surface.page.tree,
            id: 'pt14',
            text: '71.4%',
          },
        ])
        if (!res.ok) return { ok: false, problems: res.problems }
        patch = res.patch
        revision = res.revision
        summary = 'Drained us-east-1 canary pool via live surface patch'
      } else {
        summary = `Handled press action "${event.action}" on node ${event.node}`
      }
    } else if (event.kind === 'submit') {
      if (typeof event.action !== 'string' || !event.input || typeof event.input !== 'object') {
        return { ok: false, error: 'Invalid submit event' }
      }
      if (event.action === 'log_postmortem') {
        const commander = String(event.input.commander ?? '').trim().slice(0, 60)
        const note = String(event.input.mitigationNote ?? '').trim().slice(0, 140)
        const eta =
          typeof event.input.etaMinutes === 'number'
            ? ` (ETA ${event.input.etaMinutes}m)`
            : ''
        if (!commander || !note) {
          return { ok: false, error: 'Server validation rejected empty commander or note' }
        }
        data = {
          ...data,
          values: {
            ...data.values,
            commanderNote: `${commander}${eta}: ${note}`,
          },
        }
        const res = surface.setData(data)
        if (!res.ok) return { ok: false, problems: res.problems }
        patch = res.patch
        revision = res.revision
        summary = `Logged postmortem note by ${commander}${eta}`
      } else if (event.action === 'approve_rollback') {
        const approver = String(event.input.approverEmail ?? '').trim().slice(0, 80)
        const pct = event.input.drainPercent
        const freeze = String(event.input.freezeUntil ?? '').trim().slice(0, 20)
        const reason = String(event.input.justification ?? '').trim().slice(0, 140)
        if (!approver.includes('@') || typeof pct !== 'number' || pct < 1 || pct > 100 || !reason) {
          return {
            ok: false,
            error: 'Server validation rejected rollback: requires valid email, 1-100 numeric shift %, and justification.',
          }
        }
        const freezeTag = freeze ? ` · FREEZE→${freeze}` : ''
        const res = surface.apply([
          {
            op: 'setText',
            tree: surface.page.tree,
            id: 'rbkicker',
            text: `ROLLBACK AUTHORIZED · ${pct}% SHIFT TO RC3${freezeTag} · ${ts} UTC`,
          },
          {
            op: 'setText',
            tree: surface.page.tree,
            id: 'rbm3v',
            text: 'REVERTING (0.3%)',
          },
        ])
        if (!res.ok) return { ok: false, problems: res.problems }
        patch = res.patch
        revision = res.revision
        summary = `Authorized ${pct}% rollback to v2026.12.08-rc3 by ${approver}${freeze ? ` (freeze until ${freeze})` : ''}`
      } else {
        summary = `Handled submit action "${event.action}"`
      }
    } else {
      return { ok: false, error: `Unsupported event kind: ${String(event.kind)}` }
    }

    const entry = { ts, event, summary, revision }
    actionHistory = [entry, ...actionHistory].slice(0, 50)
    return {
      ok: true,
      entry,
      patch,
      ...summaryPayload(),
    }
  }

  const runGuardrail = kind => {
    const rev = surface.state().revision
    if (kind === 'remove-required') {
      if (scenario !== 'rollback') {
        return {
          ok: true,
          guardrail: kind,
          note: 'Switch to Deployment Rollback Approval to run against the live required node (running on a temporary rollback surface instead).',
          result: (() => {
            const temp = createSurface({
              registry,
              profile: SURFACE_PROFILE,
              document: rollbackInitialDocument(LOOKS[lookKey]),
              revision: 0,
            })
            return temp.surface.apply([{ op: 'remove', tree: { page: 'home' }, id: 'auditnotice' }])
          })(),
        }
      }
      const res = surface.apply([
        { op: 'remove', tree: surface.page.tree, id: 'auditnotice' },
      ])
      return { ok: true, guardrail: kind, result: res, ...summaryPayload() }
    }

    if (kind === 'hide-required') {
      const target =
        scenario === 'rollback'
          ? surface
          : createSurface({
              registry,
              profile: SURFACE_PROFILE,
              document: rollbackInitialDocument(LOOKS[lookKey]),
              revision: 0,
            }).surface
      const res = target.apply([
        {
          op: 'setStyle',
          tree: { page: 'home' },
          id: 'auditnotice',
          layer: 'base',
          decl: { hidden: true },
        },
      ])
      return { ok: true, guardrail: kind, result: res, ...summaryPayload() }
    }

    if (kind === 'base-revision-conflict') {
      const stale = Math.max(0, rev - 1) === rev ? rev + 99 : rev - 1
      const res = surface.apply(
        [
          {
            op: 'setStyle',
            tree: surface.page.tree,
            id: 'homeroot',
            layer: 'base',
            decl: { padding: 24, gap: 18 },
          },
        ],
        { baseRevision: stale },
      )
      return {
        ok: true,
        guardrail: kind,
        attemptedBaseRevision: stale,
        actualRevision: rev,
        result: res,
        ...summaryPayload(),
      }
    }

    if (kind === 'idempotency-key') {
      const key = `pulsedesk-idem-${rev}`
      const ops = [
        {
          op: 'setStyle',
          tree: surface.page.tree,
          id: 'homeroot',
          layer: 'base',
          decl: { padding: 24, gap: 18 },
        },
      ]
      const first = surface.apply(ops, { baseRevision: rev, key })
      const replaySame = surface.apply(ops, { baseRevision: rev, key })
      const replayDifferent = surface.apply(
        [
          {
            op: 'setStyle',
            tree: surface.page.tree,
            id: 'homeroot',
            layer: 'base',
            decl: { padding: 32, gap: 20 },
          },
        ],
        { baseRevision: rev, key },
      )
      return {
        ok: true,
        guardrail: kind,
        key,
        firstOk: first.ok,
        firstRevision: first.ok ? first.revision : null,
        replaySameOk: replaySame.ok,
        replaySameRevision: replaySame.ok ? replaySame.revision : null,
        replayDidNotAdvanceRevision:
          first.ok && replaySame.ok && first.revision === replaySame.revision,
        replayDifferentResult: replayDifferent,
        patch: first.ok ? first.patch : null,
        ...summaryPayload(),
      }
    }

    if (kind === 'missed-patch-sim') {
      // Advance surface twice (modifying a real visible text/padding twice) and return ONLY the 2nd patch
      // so the browser mount sees patch.from === shown.v + 1, returns false, and fetches GET /api/snapshot!
      const p1 = surface.apply([
        {
          op: 'setStyle',
          tree: surface.page.tree,
          id: 'homeroot',
          layer: 'base',
          decl: { padding: 26, gap: 18 },
        },
      ])
      const p2 = surface.apply([
        {
          op: 'setStyle',
          tree: surface.page.tree,
          id: 'homeroot',
          layer: 'base',
          decl: { padding: 24, gap: 18 },
        },
      ])
      return {
        ok: true,
        guardrail: kind,
        droppedPatch: p1.ok ? { from: p1.patch.from, v: p1.patch.v } : null,
        deliveredGapPatch: p2.ok ? p2.patch : null,
        ...summaryPayload(),
      }
    }

    if (kind === 'surface-control') {
      // refusal: select / checkbox / radio / min / max / step -> surface.control (while date is allowed)
      const temp = createSurface({
        registry,
        profile: SURFACE_PROFILE,
        look: LOOKS[lookKey],
      })
      const res = temp.surface.apply([
        {
          op: 'add',
          tree: { page: 'home' },
          parent: 'homeroot',
          index: 0,
          node: {
            id: 'ctrlform',
            kind: 'form',
            children: [
              {
                id: 'sevpick',
                kind: 'field',
                props: {
                  name: 'name',
                  key: 'sev',
                  input: 'select',
                  label: 'Severity',
                  options: [
                    { value: 'p1', label: 'SEV-1' },
                    { value: 'p2', label: 'SEV-2' },
                  ],
                },
              },
            ],
          },
        },
      ])
      return {
        ok: true,
        guardrail: kind,
        result: res,
        firstRule: res.ok ? null : res.problems[0]?.rule,
      }
    }

    return { ok: false, error: `Unknown guardrail: ${kind}` }
  }

  const getDescribeComparison = () => {
    const core = describeSurface(registry, SURFACE_PROFILE)
    const outline = describeSurface(registry, SURFACE_PROFILE, {
      spelling: 'outline',
    })
    const incidentJsonChars = incidentJsonLines().join('\n').length
    const capacityOutlineChars = capacityOutlineLines().join('\n').length

    return {
      describeVersion: DESCRIBE_VERSION,
      outlineVersion: OUTLINE_VERSION,
      orderRules: ORDER_RULES,
      limitChars: 6000,
      core: core.ok
        ? { ok: true, version: core.version, chars: core.text.length, text: core.text }
        : { ok: false, problems: core.problems },
      outline: outline.ok
        ? { ok: true, version: outline.version, chars: outline.text.length, text: outline.text }
        : { ok: false, problems: outline.problems },
      streamLengths: {
        incidentJsonChars,
        capacityOutlineChars,
      },
    }
  }

  return {
    registry,
    getSurface: () => surface,
    setSurface: s => {
      surface = s
    },
    buildFreshSurface,
    getLinesForScenario,
    getDataForScenario,
    summaryPayload,
    switchLayout,
    switchLook,
    tickTelemetry,
    saveAndRestore,
    handleAction,
    runGuardrail,
    getDescribeComparison,
    getActionHistory: () => actionHistory,
  }
}

async function readJsonBody(req) {
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 2_000_000) throw new Error('Body too large')
  }
  return body ? JSON.parse(body) : {}
}

function sendJson(res, status, payload) {
  const text = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(text)
}

export function createAppServer() {
  const wb = createWorkbenchState()

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`)
      const { pathname } = url

      // Favicon to avoid 404 console error in browser
      if (req.method === 'GET' && (pathname === '/favicon.ico' || pathname === '/favicon.svg')) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#0f172a"/><polyline points="3 12 7 12 10 5 14 19 17 12 21 12" fill="none" stroke="#38bdf8" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
        res.writeHead(200, {
          'Content-Type': 'image/svg+xml',
          'Cache-Control': 'public, max-age=3600',
        })
        res.end(svg)
        return
      }

      // Static vendor mount module straight from @culmjs/surface/dist/mount.js
      if (req.method === 'GET' && pathname === '/vendor/culm-surface-mount.js') {
        const js = await fs.readFile(MOUNT_MODULE_PATH)
        res.writeHead(200, {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Cache-Control': 'no-cache',
        })
        res.end(js)
        return
      }

      // API: Current state & snapshot
      if (req.method === 'GET' && pathname === '/api/state') {
        sendJson(res, 200, {
          ok: true,
          snapshot: wb.getSurface().snapshot(),
          actions: wb.getActionHistory(),
          ...wb.summaryPayload(),
        })
        return
      }

      // API: Snapshot for missed-patch recovery
      if (req.method === 'GET' && pathname === '/api/snapshot') {
        sendJson(res, 200, {
          ok: true,
          snapshot: wb.getSurface().snapshot(),
          ...wb.summaryPayload(),
        })
        return
      }

      // API: describeSurface() core vs outline comparison
      if (req.method === 'GET' && pathname === '/api/describe') {
        sendJson(res, 200, { ok: true, ...wb.getDescribeComparison() })
        return
      }

      // API: SSE Streaming for any scenario (JSON-lines OR Outline spelling)
      if (req.method === 'GET' && pathname === '/api/stream') {
        const scenarioId = url.searchParams.get('scenario') ?? 'incident'
        const lookParam = url.searchParams.get('look') ?? wb.summaryPayload().lookKey
        const delayMs = Math.max(
          0,
          Math.min(250, Number(url.searchParams.get('delay') ?? 35)),
        )
        const spec = wb.getLinesForScenario(scenarioId)
        if (!spec) {
          sendJson(res, 400, { ok: false, error: `Unknown scenario: ${scenarioId}` })
          return
        }

        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        })

        const sendEvent = (event, payload) => {
          res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`)
        }

        let closedEarly = false
        req.on('close', () => {
          closedEarly = true
        })

        const fresh = wb.buildFreshSurface(scenarioId, lookParam)
        wb.setSurface(fresh)

        // Emit initial snapshot (shows empty canvas or pre-seeded required:true node immediately)
        sendEvent('init', {
          scenario: scenarioId,
          spelling: spec.spelling,
          totalLines: spec.lines.length,
          snapshot: fresh.snapshot(),
          ...wb.summaryPayload(),
        })

        const stream =
          spec.spelling === 'outline'
            ? fresh.stream({ spelling: 'outline' })
            : fresh.stream()

        let totalPatchBytes = 0
        let totalPatches = 0

        for (let i = 0; i < spec.lines.length; i++) {
          if (closedEarly) break
          const rawLine = spec.lines[i]
          const step = stream.write(rawLine + '\n')
          const patchBytes = step.patches.reduce(
            (n, p) => n + Buffer.byteLength(JSON.stringify(p), 'utf8'),
            0,
          )
          totalPatchBytes += patchBytes
          totalPatches += step.patches.length

          sendEvent('line', {
            seq: i + 1,
            raw: rawLine,
            spelling: spec.spelling,
            deferred: spec.spelling === 'outline' && step.lines.length === 0,
            lines: step.lines,
            patches: step.patches,
            patchBytes,
            metrics: wb.summaryPayload().metrics,
          })

          if (delayMs > 0) {
            await new Promise(r => setTimeout(r, delayMs))
          }
        }

        if (!closedEarly) {
          const finalStep = stream.close()
          const patchBytes = finalStep.patches.reduce(
            (n, p) => n + Buffer.byteLength(JSON.stringify(p), 'utf8'),
            0,
          )
          totalPatchBytes += patchBytes
          totalPatches += finalStep.patches.length

          sendEvent('complete', {
            lines: finalStep.lines,
            patches: finalStep.patches,
            applied: finalStep.applied,
            refused: finalStep.refused,
            totalPatches,
            totalPatchBytes,
            rawChars: spec.lines.join('\n').length,
            ...wb.summaryPayload(),
          })
          res.end()
        }
        return
      }

      // API: Handle SurfaceEvent from browser onAction
      if (req.method === 'POST' && pathname === '/api/action') {
        const body = await readJsonBody(req)
        const result = wb.handleAction(body.event ?? body)
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      // API: Live telemetry setData() tick
      if (req.method === 'POST' && pathname === '/api/telemetry') {
        const result = wb.tickTelemetry()
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      // API: Switch Culm Surface Layout via surface.setLayout() (keeps revision!)
      if (req.method === 'POST' && pathname === '/api/layout') {
        const body = await readJsonBody(req)
        const result = wb.switchLayout(body.layout)
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      // API: Switch Culm Surface Look (Dark / Light)
      if (req.method === 'POST' && pathname === '/api/look') {
        const body = await readJsonBody(req)
        const result = wb.switchLook(body.look)
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      // API: Save & Restore surface.state() -> new createSurface()
      if (req.method === 'POST' && pathname === '/api/save-restore') {
        const result = wb.saveAndRestore()
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      // API: the guardrail buttons
      if (req.method === 'POST' && pathname === '/api/guardrail') {
        const body = await readJsonBody(req)
        const result = wb.runGuardrail(body.guardrail)
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      // Static files in public/
      if (req.method === 'GET') {
        const rel = pathname === '/' ? '/index.html' : pathname
        const safePath = path.normalize(path.join(PUBLIC_DIR, rel))
        if (!safePath.startsWith(PUBLIC_DIR)) {
          res.writeHead(403)
          res.end('Forbidden')
          return
        }
        try {
          const data = await fs.readFile(safePath)
          const ext = path.extname(safePath)
          res.writeHead(200, {
            'Content-Type': MIME[ext] ?? 'application/octet-stream',
            // Pure strict CSP (no 'unsafe-inline')
            'Content-Security-Policy':
              "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'",
          })
          res.end(data)
          return
        } catch {
          res.writeHead(404)
          res.end('Not found')
          return
        }
      }

      res.writeHead(405)
      res.end('Method not allowed')
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err?.message ?? String(err) })
    }
  })

  return server
}

export async function startServer({ port = Number(process.env.PORT ?? 4318) } = {}) {
  const server = createAppServer()
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve))
  const addr = server.address()
  return {
    server,
    port: addr.port,
    url: `http://127.0.0.1:${addr.port}`,
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await startServer()
  console.log(`PulseDesk workbench listening at ${url}`)
}
