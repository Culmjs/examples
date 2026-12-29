import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileSurface } from '@culmjs/core'
import {
  createSurface,
  describeSurface,
  DESCRIBE_VERSION,
  OUTLINE_VERSION,
} from '@culmjs/surface'
import {
  ALDER_FONTS,
  SURFACE_PROFILE,
  createAlderRegistry,
  createSeededDocument,
} from './looks.mjs'
import {
  INITIAL_DATA,
  SCENARIOS,
  buildTaxHarvestJsonl,
} from './scenarios.mjs'

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)))
const PUBLIC_DIR = join(ROOT, 'public')
const MOUNT_FILE = join(ROOT, 'node_modules/@culmjs/surface/dist/mount.js')

export const STRICT_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'"

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
}

const LOT_LOSS_NUMERIC = {
  'lot-vxus': 64200,
  'lot-mub': 48900,
  'lot-avdv': 41300,
  'lot-schd': 30200,
}

const fmtDollars = n => `$${Math.round(n).toLocaleString('en-US')}`

function readJsonBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let bytes = 0
    req.on('data', chunk => {
      bytes += chunk.length
      if (bytes > 262_144) {
        rejectBody(new Error('Body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!chunks.length) return resolveBody({})
      try {
        resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        rejectBody(new Error('Invalid JSON'))
      }
    })
    req.on('error', rejectBody)
  })
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(body)
}

function measureCompiled(registry, surface, layout, data) {
  const comp = compileSurface(surface.state().document, {
    registry,
    profile: { ...SURFACE_PROFILE, layout },
    data,
    fonts: ALDER_FONTS,
    fontBase: '/fonts',
  })
  if (!comp.ok) return { elements: 0, depth: 0, sAtCount: 0, cssBytes: 0, fontBytes: 0 }
  const sat = [...comp.css.matchAll(/\.s-at\d+\{[^}]+\}/g)]
  return {
    elements: comp.elements,
    depth: comp.depth,
    sAtCount: sat.length,
    cssBytes: comp.css.length,
    fontBytes: comp.fonts.length,
  }
}

function recalcTaxLots(session, marginalRatePct = session.marginalRate) {
  const rate = marginalRatePct / 100
  let totalLoss = 0
  let queuedCount = 0
  for (const row of session.data.rows.taxLots) {
    const loss = LOT_LOSS_NUMERIC[row.lotId] ?? 0
    const shield = Math.round(loss * rate)
    row.taxImpact = `+${fmtDollars(shield)} shield`
    if (row.status === 'Queued for Harvest') {
      totalLoss += loss
      queuedCount++
    }
  }
  const totalShield = Math.round(totalLoss * rate)
  const driftAfter = Math.max(0.22, 1.42 - queuedCount * 0.26).toFixed(2)
  return { totalLoss, totalShield, queuedCount, driftAfter }
}

function makeSession(registry, { look = 'day', layout = 'desktop' } = {}) {
  const id = randomBytes(6).toString('hex')
  const data = structuredClone(INITIAL_DATA)
  const made = createSurface({
    registry,
    profile: { ...SURFACE_PROFILE, layout },
    document: createSeededDocument(look),
    data,
    fonts: ALDER_FONTS,
    fontBase: '/fonts',
  })
  if (!made.ok) throw new Error(made.problems[0]?.message ?? 'createSurface failed')
  return {
    id,
    look,
    layout,
    scenarioId: 'tax-harvest',
    spelling: 'outline',
    marginalRate: 37.1,
    settlementDate: '2026-12-18',
    data,
    surface: made.surface,
  }
}

function applyScenarioSync(registry, session, scenarioId, spelling = 'outline') {
  const sc = SCENARIOS[scenarioId] ?? SCENARIOS['tax-harvest']
  session.scenarioId = sc.id
  session.spelling = spelling
  const made = createSurface({
    registry,
    profile: { ...SURFACE_PROFILE, layout: session.layout },
    document: createSeededDocument(session.look),
    data: session.data,
    fonts: ALDER_FONTS,
    fontBase: '/fonts',
  })
  if (!made.ok) throw new Error(made.problems[0]?.message ?? 'reset failed')
  session.surface = made.surface

  const useCore = spelling === 'core' && sc.id === 'tax-harvest'
  const payload = useCore ? buildTaxHarvestJsonl() : sc.getOutline()
  const st = session.surface.stream({ spelling: useCore ? 'core' : 'outline' })
  const a = st.write(payload + '\n')
  const b = st.close()
  const patches = [...a.patches, ...b.patches]
  return {
    applied: b.applied,
    refused: b.refused,
    patches,
    wireBytes: patches.reduce((n, p) => n + JSON.stringify(p).length, 0),
    inputChars: payload.length,
    metrics: measureCompiled(registry, session.surface, session.layout, session.data),
  }
}

export function createServer() {
  const registry = createAlderRegistry(20)
  const sessions = new Map()
  const mountJs = readFileSync(MOUNT_FILE)

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost')
      const { pathname } = url

      // 1. Mount ES module (served same-origin under strict script-src 'self')
      if (req.method === 'GET' && pathname === '/vendor/mount.js') {
        res.writeHead(200, {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff',
        })
        res.end(mountJs)
        return
      }

      // 2. API endpoints
      if (req.method === 'POST' && pathname === '/api/session') {
        const body = await readJsonBody(req)
        const look = body.look === 'evening' ? 'evening' : 'day'
        const layout = ['desktop', 'tablet', 'phone'].includes(body.layout)
          ? body.layout
          : 'desktop'
        const session = makeSession(registry, { look, layout })
        sessions.set(session.id, session)
        const snap = session.surface.snapshot()
        return sendJson(res, 200, {
          ok: true,
          sessionId: session.id,
          look: session.look,
          layout: session.layout,
          revision: session.surface.state().revision,
          v: snap.v,
          snapshot: snap,
          scenarios: Object.values(SCENARIOS).map(s => ({
            id: s.id,
            name: s.name,
            shortDesc: s.shortDesc,
            badge: s.badge,
          })),
        })
      }

      const streamMatch = /^\/api\/session\/([a-f0-9]+)\/stream$/.exec(pathname)
      if (req.method === 'POST' && streamMatch) {
        const session = sessions.get(streamMatch[1])
        if (!session) return sendJson(res, 404, { ok: false, error: 'Unknown session' })
        const body = await readJsonBody(req)
        const sc = SCENARIOS[body.scenarioId] ?? SCENARIOS['tax-harvest']
        const requestedSpelling = body.spelling === 'core' ? 'core' : 'outline'
        const effectiveSpelling =
          requestedSpelling === 'core' && sc.id === 'tax-harvest' ? 'core' : 'outline'
        const delayMs = Math.min(80, Math.max(0, Number(body.delayMs ?? 25) || 0))

        // Reset surface to seeded document (keeping active look & layout)
        session.scenarioId = sc.id
        session.spelling = effectiveSpelling
        const made = createSurface({
          registry,
          profile: { ...SURFACE_PROFILE, layout: session.layout },
          document: createSeededDocument(session.look),
          data: session.data,
          fonts: ALDER_FONTS,
          fontBase: '/fonts',
        })
        if (!made.ok) return sendJson(res, 500, { ok: false, problems: made.problems })
        session.surface = made.surface

        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Content-Type-Options': 'nosniff',
        })
        const sendEvent = (name, payload) => {
          res.write(`event: ${name}\ndata: ${JSON.stringify(payload)}\n\n`)
        }

        const initSnap = session.surface.snapshot()
        sendEvent('snapshot', { snapshot: initSnap, revision: session.surface.state().revision })

        const payloadText =
          effectiveSpelling === 'core'
            ? buildTaxHarvestJsonl()
            : sc.getOutline()
        const stream = session.surface.stream({ spelling: effectiveSpelling })
        const rawLines = payloadText.split('\n')

        const t0 = performance.now()
        let totalPatches = 0
        let totalWireBytes = 0
        let totalCssBytes = 0
        const refusedLines = []

        const emitPatches = step => {
          for (const l of step.lines) {
            if (!l.ok) refusedLines.push(l)
          }
          for (const patch of step.patches) {
            totalPatches++
            const serialized = JSON.stringify(patch)
            totalWireBytes += serialized.length
            totalCssBytes += patch.css?.length ?? 0
            sendEvent('patch', {
              patch,
              revision: session.surface.state().revision,
              v: patch.v,
              patchBytes: serialized.length,
            })
          }
        }

        for (let i = 0; i < rawLines.length; i++) {
          const step = stream.write(rawLines[i] + '\n')
          emitPatches(step)
          if (delayMs > 0 && step.patches.length > 0) {
            await new Promise(r => setTimeout(r, delayMs))
          }
        }
        const finalStep = stream.close()
        emitPatches(finalStep)

        const durationMs = Math.round((performance.now() - t0) * 100) / 100
        const metrics = measureCompiled(
          registry,
          session.surface,
          session.layout,
          session.data,
        )
        sendEvent('done', {
          scenarioId: sc.id,
          scenarioName: sc.name,
          spelling: effectiveSpelling,
          applied: finalStep.applied,
          refused: finalStep.refused,
          refusedLines,
          patches: totalPatches,
          wireBytes: totalWireBytes,
          cssBytesInPatches: totalCssBytes,
          inputChars: payloadText.length,
          durationMs,
          revision: session.surface.state().revision,
          v: session.surface.snapshot().v,
          ...metrics,
        })
        res.end()
        return
      }

      const layoutMatch = /^\/api\/session\/([a-f0-9]+)\/layout$/.exec(pathname)
      if (req.method === 'POST' && layoutMatch) {
        const session = sessions.get(layoutMatch[1])
        if (!session) return sendJson(res, 404, { ok: false, error: 'Unknown session' })
        const body = await readJsonBody(req)
        const prevRevision = session.surface.state().revision
        const result = session.surface.setLayout(body.layout)
        if (!result.ok) {
          return sendJson(res, 400, { ok: false, problems: result.problems })
        }
        session.layout = body.layout
        const css = result.patch.css ?? session.surface.snapshot().css
        return sendJson(res, 200, {
          ok: true,
          layout: session.layout,
          prevRevision,
          revision: result.revision,
          revisionUnchanged: result.revision === prevRevision,
          v: result.patch.v,
          patch: result.patch,
          vwPxMatches: [...css.matchAll(/max-width:[\d.]+px/g)].map(m => m[0]),
        })
      }

      const lookMatch = /^\/api\/session\/([a-f0-9]+)\/look$/.exec(pathname)
      if (req.method === 'POST' && lookMatch) {
        const session = sessions.get(lookMatch[1])
        if (!session) return sendJson(res, 404, { ok: false, error: 'Unknown session' })
        const body = await readJsonBody(req)
        const nextLook = body.look === 'evening' ? 'evening' : 'day'
        session.look = nextLook
        const resync = applyScenarioSync(
          registry,
          session,
          session.scenarioId,
          session.spelling,
        )
        const snap = session.surface.snapshot()
        return sendJson(res, 200, {
          ok: true,
          look: session.look,
          layout: session.layout,
          revision: session.surface.state().revision,
          v: snap.v,
          snapshot: snap,
          ...resync.metrics,
        })
      }

      const snapMatch = /^\/api\/session\/([a-f0-9]+)\/snapshot$/.exec(pathname)
      if (req.method === 'GET' && snapMatch) {
        const session = sessions.get(snapMatch[1])
        if (!session) return sendJson(res, 404, { ok: false, error: 'Unknown session' })
        const snap = session.surface.snapshot()
        return sendJson(res, 200, {
          ok: true,
          revision: session.surface.state().revision,
          snapshot: snap,
        })
      }

      const actMatch = /^\/api\/session\/([a-f0-9]+)\/action$/.exec(pathname)
      if (req.method === 'POST' && actMatch) {
        const session = sessions.get(actMatch[1])
        if (!session) return sendJson(res, 404, { ok: false, error: 'Unknown session' })
        const event = await readJsonBody(req)
        if (!event || typeof event.kind !== 'string') {
          return sendJson(res, 400, { ok: false, error: 'Invalid SurfaceEvent' })
        }

        const patches = []
        let summary = 'Action processed.'

        if (event.kind === 'goTo') {
          summary = `Intercepted link navigation to ${String(event.href ?? '')} (host remained in studio).`
          return sendJson(res, 200, {
            ok: true,
            summary,
            revision: session.surface.state().revision,
            patches,
          })
        }

        const tree = session.surface.page.tree

        if (event.kind === 'press' && event.action === 'harvestLot') {
          const lot = session.data.rows.taxLots.find(r => r.lotId === event.row)
          if (!lot) {
            return sendJson(res, 400, { ok: false, error: `Unknown tax lot ${String(event.row)}` })
          }
          lot.status =
            lot.status === 'Queued for Harvest' ? 'Held (Excluded)' : 'Queued for Harvest'
          const calc = recalcTaxLots(session)
          const rData = session.surface.setData(session.data)
          if (rData.ok) patches.push(rData.patch)
          const rOps = session.surface.apply([
            { op: 'setText', tree, id: 'k2v', text: `-${fmtDollars(calc.totalLoss)}` },
            {
              op: 'setText',
              tree,
              id: 'k2s',
              text: `Est. federal + state shield ${fmtDollars(calc.totalShield)} (${session.marginalRate}%)`,
            },
            {
              op: 'setText',
              tree,
              id: 'k3s',
              text: `Post-rebalance target ${calc.driftAfter}% (${calc.queuedCount} lots queued)`,
            },
          ])
          if (rOps.ok) patches.push(rOps.patch)
          summary = `${lot.ticker} set to "${lot.status}" · Active tax shield ${fmtDollars(calc.totalShield)}.`
        } else if (
          event.kind === 'press' &&
          (event.action === 'harvestAll' || event.action === 'resetLots')
        ) {
          if (event.action === 'harvestAll') {
            for (const row of session.data.rows.taxLots) row.status = 'Queued for Harvest'
          } else {
            session.data.rows.taxLots = structuredClone(INITIAL_DATA.rows.taxLots)
            session.marginalRate = 37.1
          }
          const calc = recalcTaxLots(session)
          const rData = session.surface.setData(session.data)
          if (rData.ok) patches.push(rData.patch)
          const rOps = session.surface.apply([
            { op: 'setText', tree, id: 'k2v', text: `-${fmtDollars(calc.totalLoss)}` },
            {
              op: 'setText',
              tree,
              id: 'k2s',
              text: `Est. federal + state shield ${fmtDollars(calc.totalShield)} (${session.marginalRate}%)`,
            },
            {
              op: 'setText',
              tree,
              id: 'k3s',
              text: `Post-rebalance target ${calc.driftAfter}% (${calc.queuedCount} lots queued)`,
            },
          ])
          if (rOps.ok) patches.push(rOps.patch)
          summary =
            event.action === 'harvestAll'
              ? `All 4 lots queued · Total tax shield ${fmtDollars(calc.totalShield)}.`
              : `Baseline tax-lot schedule restored · Shield ${fmtDollars(calc.totalShield)}.`
        } else if (event.kind === 'submit' && event.action === 'applyRebalance') {
          const input = event.input ?? {}
          const dateStr = String(input.settlementDate ?? '').trim()
          const minLoss = Number(input.minLoss)
          const rate = Number(input.marginalRate)
          const memo = String(input.advisorMemo ?? '').trim().slice(0, 140)
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            return sendJson(res, 400, { ok: false, error: 'Valid YYYY-MM-DD settlement date required.' })
          }
          if (!Number.isFinite(minLoss) || minLoss < 0 || minLoss > 500_000) {
            return sendJson(res, 400, { ok: false, error: 'Minimum lot loss must be between 0 and 500,000.' })
          }
          if (!Number.isFinite(rate) || rate < 10 || rate > 60) {
            return sendJson(res, 400, { ok: false, error: 'Combined marginal tax rate must be between 10% and 60%.' })
          }
          session.marginalRate = Math.round(rate * 10) / 10
          session.settlementDate = dateStr
          for (const row of session.data.rows.taxLots) {
            const loss = LOT_LOSS_NUMERIC[row.lotId] ?? 0
            row.status = loss >= minLoss ? 'Queued for Harvest' : `Below ${fmtDollars(minLoss)} Floor`
          }
          const calc = recalcTaxLots(session, session.marginalRate)
          const rData = session.surface.setData(session.data)
          if (rData.ok) patches.push(rData.patch)
          const memoText = memo ? ` · Memo: ${memo}` : ''
          const rOps = session.surface.apply([
            { op: 'setText', tree, id: 'k2v', text: `-${fmtDollars(calc.totalLoss)}` },
            {
              op: 'setText',
              tree,
              id: 'k2s',
              text: `Est. shield ${fmtDollars(calc.totalShield)} at ${session.marginalRate}% rate`,
            },
            {
              op: 'setText',
              tree,
              id: 'subtitle',
              text: `Vance Family Office · Settlement ${dateStr} · Threshold ${fmtDollars(minLoss)} · ${calc.queuedCount} Lots Cleared${memoText}`,
            },
            {
              op: 'setText',
              tree,
              id: 'formhint',
              text: `Validated server-side for ${dateStr}: ${calc.queuedCount} lots queued, shield ${fmtDollars(calc.totalShield)}.`,
            },
          ])
          if (rOps.ok) patches.push(rOps.patch)
          summary = `Rebalance recalculated (${dateStr}, ${session.marginalRate}% rate, ≥${fmtDollars(minLoss)}) · Shield ${fmtDollars(calc.totalShield)}.`
        } else if (event.kind === 'press' && event.action === 'auditBasis') {
          const rOps = session.surface.apply([
            {
              op: 'setText',
              tree,
              id: 't12d',
              text: 'CUSIP 594918104 · 4,200 shs · Cost Basis $248.10 · Form 709 Step-Up Verified (Depth-15 Audit Complete)',
            },
            {
              op: 'setText',
              tree,
              id: 'wfbdgtxt',
              text: 'DEPTH 15 BASIS VERIFIED',
            },
          ])
          if (rOps.ok) patches.push(rOps.patch)
          summary = 'Depth-15 tax lot #2022-0418-A step-up basis verified and logged.'
        } else if (event.kind === 'press' && event.action === 'fillBracket') {
          const target = session.data.rows.brackets.find(b => b.tierId === event.row)
          if (target) {
            for (const b of session.data.rows.brackets) {
              b.status = b.tierId === target.tierId ? 'Active Target Ceiling' : 'Standby Tier'
            }
            const rData = session.surface.setData(session.data)
            if (rData.ok) patches.push(rData.patch)
            const rOps = session.surface.apply([
              { op: 'setText', tree, id: 'rk1v', text: target.conversion === '$0' ? '$82,400' : target.conversion },
              { op: 'setText', tree, id: 'rk1s', text: `Target ceiling: ${target.bracket}` },
            ])
            if (rOps.ok) patches.push(rOps.patch)
            summary = `Roth conversion ceiling updated to ${target.bracket}.`
          }
        } else if (event.kind === 'submit' && event.action === 'scheduleRoth') {
          const input = event.input ?? {}
          const dateStr = String(input.conversionDate ?? '').trim()
          const amt = Number(input.conversionAmount)
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !Number.isFinite(amt) || amt <= 0) {
            return sendJson(res, 400, { ok: false, error: 'Valid conversion date and positive dollar amount required.' })
          }
          const tenYrSavings = Math.round(amt * 2.8)
          const rOps = session.surface.apply([
            { op: 'setText', tree, id: 'rk1v', text: fmtDollars(amt) },
            { op: 'setText', tree, id: 'rk2v', text: `+${fmtDollars(tenYrSavings)}` },
            {
              op: 'setText',
              tree,
              id: 'rfhint',
              text: `Scheduled ${fmtDollars(amt)} conversion on ${dateStr} · Est. 10-yr estate benefit +${fmtDollars(tenYrSavings)}.`,
            },
          ])
          if (rOps.ok) patches.push(rOps.patch)
          summary = `Roth tranche ${fmtDollars(amt)} scheduled for ${dateStr}.`
        } else if (event.kind === 'press' && event.action === 'toggleLeg') {
          const leg = session.data.rows.collarLegs.find(l => l.legId === event.row)
          if (leg) {
            leg.status = leg.status === 'Active Hedge' ? 'Repriced (Vol +1.5%)' : 'Active Hedge'
            const rData = session.surface.setData(session.data)
            if (rData.ok) patches.push(rData.patch)
            summary = `Collar leg "${leg.instrument}" updated to ${leg.status}.`
          }
        }

        return sendJson(res, 200, {
          ok: true,
          summary,
          revision: session.surface.state().revision,
          v: session.surface.snapshot().v,
          patches,
        })
      }

      if (req.method === 'GET' && pathname === '/api/describe') {
        const core = describeSurface(registry, SURFACE_PROFILE)
        const outline = describeSurface(registry, SURFACE_PROFILE, { spelling: 'outline' })
        return sendJson(res, 200, {
          ok: true,
          DESCRIBE_VERSION,
          OUTLINE_VERSION,
          core,
          outline,
        })
      }

      // 3. Static host assets under public/
      if (req.method === 'GET') {
        const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
        const safePath = normalize(rel)
        if (safePath.startsWith('..')) {
          res.writeHead(403)
          res.end('Forbidden')
          return
        }
        const fullPath = join(PUBLIC_DIR, safePath)
        try {
          const content = readFileSync(fullPath)
          const ext = extname(fullPath)
          const headers = {
            'Content-Type': MIME[ext] ?? 'application/octet-stream',
            'Cache-Control': ext === '.woff2' ? 'public, max-age=3600' : 'no-cache',
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'no-referrer',
          }
          if (ext === '.html') {
            headers['Content-Security-Policy'] = STRICT_CSP
          }
          res.writeHead(200, headers)
          res.end(content)
          return
        } catch {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('Not found')
          return
        }
      }

      res.writeHead(405)
      res.end('Method not allowed')
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) })
    }
  })

  return { server, registry }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const port = Number(process.env.PORT ?? 4180)
  const { server } = createServer()
  server.listen(port, '127.0.0.1', () => {
    console.log(`Alder Wealth Surface Studio listening on http://127.0.0.1:${port}`)
  })
}
