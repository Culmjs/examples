import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import http from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileSurface, scriptsIn } from '@culmjs/core'
import {
  DESCRIBE_VERSION,
  OUTLINE_VERSION,
  createSurface,
  describeSurface,
} from '@culmjs/surface'
import {
  STUDY_LOOK,
  SURFACE_PROFILE,
  TUTOR_FONTS,
  analyzeDocumentScripts,
  createSeededDocument,
  createTutorRegistry,
} from './looks.mjs'
import {
  DECKS,
  DECK_ORDER,
  INITIAL_NOTES,
  buildDeckOutline,
  buildQuizActionOps,
} from './decks.mjs'

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)))
const PUBLIC_DIR = join(ROOT, 'public')
const MOUNT_FILE = join(ROOT, 'node_modules/@culmjs/surface/dist/mount.js')

export const STRICT_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
}

function readJsonBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let bytes = 0
    req.on('data', chunk => {
      bytes += chunk.length
      if (bytes > 131_072) {
        rejectBody(new Error('Request body too large'))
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
        rejectBody(new Error('Invalid JSON body'))
      }
    })
    req.on('error', rejectBody)
  })
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Security-Policy': STRICT_CSP,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(JSON.stringify(data))
}

function sendFile(res, filePath) {
  if (!existsSync(filePath)) {
    res.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Security-Policy': STRICT_CSP,
    })
    res.end('Not found')
    return
  }
  const ext = extname(filePath)
  const buf = readFileSync(filePath)
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Content-Length': buf.length,
    'Content-Security-Policy': STRICT_CSP,
    'Cache-Control': ext === '.woff2' ? 'public, max-age=3600' : 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(buf)
}

function measureCompiled(registry, surface, layout, data) {
  const comp = compileSurface(surface.state().document, {
    registry,
    profile: { ...SURFACE_PROFILE, layout },
    data,
    fonts: TUTOR_FONTS,
    fontBase: '/fonts',
  })
  if (!comp.ok) {
    return {
      elements: 0,
      depth: 0,
      sAtCount: 0,
      cssBytes: 0,
      fontBytes: 0,
      fontFaceCount: 0,
      hasHalo: false,
      hasFourDigitWeight: false,
    }
  }
  const sat = [...comp.css.matchAll(/\.s-at\d+\{[^}]+\}/g)]
  const faces = comp.fonts.match(/@font-face/g) ?? []
  return {
    elements: comp.elements,
    depth: comp.depth,
    sAtCount: sat.length,
    cssBytes: comp.css.length,
    fontBytes: comp.fonts.length,
    fontFaceCount: faces.length,
    hasHalo: comp.css.includes('paint-order:stroke'),
    hasFourDigitWeight: comp.fonts.includes('100-1000.woff2'),
  }
}

function deckCatalog() {
  return DECK_ORDER.map(id => {
    const d = DECKS[id]
    return {
      id: d.id,
      title: d.title,
      subtitle: d.subtitle,
      scriptsLabel: d.scriptsLabel,
      cardCount: d.cards.length,
    }
  })
}

function streamDeckOntoSurface(registry, deckId, layout, quizState, notes) {
  const data = { rows: { studyNotes: notes } }
  const made = createSurface({
    registry,
    profile: { ...SURFACE_PROFILE, layout },
    document: createSeededDocument(),
    fonts: TUTOR_FONTS,
    fontBase: '/fonts',
    data,
  })
  if (!made.ok) {
    throw new Error(`createSurface failed: ${JSON.stringify(made.problems)}`)
  }
  const surface = made.surface
  const initialSnapshot = surface.snapshot()
  const outline = buildDeckOutline(deckId, quizState)
  const stream = surface.stream({ spelling: 'outline' })

  // Stream line by line so the browser receives incremental Outline v2 patches
  const patches = []
  const lineResults = []
  for (const line of outline.split('\n')) {
    if (!line) continue
    const step = stream.write(`${line}\n`)
    patches.push(...step.patches)
    lineResults.push(...step.lines)
  }
  const closed = stream.close()
  patches.push(...closed.patches)
  lineResults.push(...closed.lines)

  return {
    surface,
    data,
    initialSnapshot,
    snapshot: surface.snapshot(),
    patches,
    outline,
    streamReport: {
      outlineVersion: OUTLINE_VERSION,
      describeVersion: DESCRIBE_VERSION,
      totalOutlineLines: outline.trim().split('\n').length,
      applied: closed.applied,
      refused: closed.refused,
      patchCount: patches.length,
      lines: lineResults,
    },
  }
}

export function createServer() {
  const registry = createTutorRegistry()
  const sessions = new Map()

  const getOrCreateSession = (sessionId, preferredDeck = 'lexicon', preferredLayout = 'desktop') => {
    if (sessionId && sessions.has(sessionId)) return sessions.get(sessionId)
    const id = randomBytes(8).toString('hex')
    const deckId = DECKS[preferredDeck] ? preferredDeck : 'lexicon'
    const layout = ['desktop', 'tablet', 'phone'].includes(preferredLayout)
      ? preferredLayout
      : 'desktop'
    const quizState = { revealed: {}, mastered: {} }
    const notes = structuredClone(INITIAL_NOTES)
    const built = streamDeckOntoSurface(registry, deckId, layout, quizState, notes)
    const session = {
      id,
      deckId,
      layout,
      quizState,
      notes,
      surface: built.surface,
      data: built.data,
      lastStream: built.streamReport,
      lastOutline: built.outline,
      lastInitialSnapshot: built.initialSnapshot,
      lastPatches: built.patches,
    }
    sessions.set(id, session)
    return session
  }

  const sessionPayload = (session, extra = {}) => {
    const deck = DECKS[session.deckId]
    const masteredCount = deck.cards.filter(c => session.quizState.mastered[c.id]).length
    const metrics = measureCompiled(registry, session.surface, session.layout, session.data)
    const scriptAnalysis = analyzeDocumentScripts(
      session.surface.state().document,
      TUTOR_FONTS,
      session.data,
    )
    return {
      sessionId: session.id,
      deckId: session.deckId,
      layout: session.layout,
      revision: session.surface.state().revision,
      masteredCount,
      totalCards: deck.cards.length,
      decks: deckCatalog(),
      metrics,
      scriptAnalysis,
      streamReport: session.lastStream,
      outlineVersion: OUTLINE_VERSION,
      describeVersion: DESCRIBE_VERSION,
      ...extra,
    }
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1')
      const path = url.pathname

      // Static routes
      if (req.method === 'GET' && (path === '/' || path === '/index.html')) {
        return sendFile(res, join(PUBLIC_DIR, 'index.html'))
      }
      if (req.method === 'GET' && (path === '/favicon.svg' || path === '/favicon.ico')) {
        return sendFile(res, join(PUBLIC_DIR, 'favicon.svg'))
      }
      if (req.method === 'GET' && path === '/surface/mount.js') {
        return sendFile(res, MOUNT_FILE)
      }
      if (req.method === 'GET' && (path.startsWith('/fonts/') || path === '/app.css' || path === '/app.js')) {
        const safe = normalize(path).replace(/^(\.\.[/\\])+/, '')
        const full = resolve(PUBLIC_DIR, `.${safe}`)
        if (!full.startsWith(PUBLIC_DIR)) {
          return sendJson(res, 403, { ok: false, error: 'Forbidden' })
        }
        return sendFile(res, full)
      }

      // API: initialize session
      if (req.method === 'POST' && path === '/api/session') {
        const body = await readJsonBody(req)
        const session = getOrCreateSession(null, body.deckId, body.layout)
        return sendJson(
          res,
          200,
          sessionPayload(session, {
            ok: true,
            initialSnapshot: session.lastInitialSnapshot,
            patches: session.lastPatches,
            snapshot: session.surface.snapshot(),
          }),
        )
      }

      // API: switch or replay deck via Outline v2 stream
      if (req.method === 'POST' && path === '/api/deck') {
        const body = await readJsonBody(req)
        const session = getOrCreateSession(body.sessionId, body.deckId, body.layout)
        const nextDeck = DECKS[body.deckId] ? body.deckId : session.deckId
        if (nextDeck !== session.deckId || body.resetQuiz) {
          session.quizState = { revealed: {}, mastered: {} }
        }
        session.deckId = nextDeck
        const built = streamDeckOntoSurface(
          registry,
          session.deckId,
          session.layout,
          session.quizState,
          session.notes,
        )
        session.surface = built.surface
        session.data = built.data
        session.lastStream = built.streamReport
        session.lastOutline = built.outline
        session.lastInitialSnapshot = built.initialSnapshot
        session.lastPatches = built.patches
        return sendJson(
          res,
          200,
          sessionPayload(session, {
            ok: true,
            initialSnapshot: built.initialSnapshot,
            patches: built.patches,
            snapshot: built.snapshot,
          }),
        )
      }

      // API: switch layout via surface.setLayout('desktop' | 'tablet' | 'phone')
      if (req.method === 'POST' && path === '/api/layout') {
        const body = await readJsonBody(req)
        const session = sessions.get(body.sessionId)
        if (!session) return sendJson(res, 404, { ok: false, error: 'Unknown session' })
        const result = session.surface.setLayout(body.layout)
        if (!result.ok) {
          return sendJson(res, 400, { ok: false, problems: result.problems })
        }
        session.layout = body.layout
        return sendJson(
          res,
          200,
          sessionPayload(session, {
            ok: true,
            patch: result.patch,
          }),
        )
      }

      // API: handle Shadow DOM onAction events (`press` reveal/grade, `submit` study note)
      if (req.method === 'POST' && path === '/api/action') {
        const body = await readJsonBody(req)
        const session = sessions.get(body.sessionId)
        if (!session) return sendJson(res, 404, { ok: false, error: 'Unknown session' })
        const ev = body.event ?? {}

        if (ev.kind === 'press' && typeof ev.action === 'string') {
          const built = buildQuizActionOps(session.deckId, ev.action, session.quizState)
          if (!built) {
            return sendJson(res, 400, { ok: false, error: `Unknown quiz action: ${ev.action}` })
          }
          const applied = session.surface.apply(built.ops)
          if (!applied.ok) {
            return sendJson(res, 400, { ok: false, problems: applied.problems })
          }
          return sendJson(
            res,
            200,
            sessionPayload(session, {
              ok: true,
              event: ev,
              patch: applied.patch,
              summary: `${built.card.translit}: ${built.isMastered ? 'Mastered' : built.isRevealed ? 'Gloss revealed' : 'Gloss hidden'}`,
            }),
          )
        }

        if (ev.kind === 'submit' && ev.action === 'savenote') {
          const term = String(ev.input?.term ?? '').trim().slice(0, 80)
          const noteBody = String(ev.input?.body ?? '').trim().slice(0, 240)
          if (!term || !noteBody) {
            return sendJson(res, 400, {
              ok: false,
              error: 'Both Headword and Study Note are required.',
            })
          }
          const found = scriptsIn(`${term} ${noteBody}`)
          const note = {
            noteId: `note-${Date.now().toString(36)}`,
            term,
            detectedScripts: found.length ? found.join(', ') : 'latin',
            body: noteBody,
            savedAt: 'Just now',
          }
          session.notes = [note, ...session.notes].slice(0, 6)
          session.data = { rows: { studyNotes: session.notes } }

          // Update the live data and the text node that shows it
          const setDataRes = session.surface.setData(session.data)
          if (!setDataRes.ok) {
            return sendJson(res, 400, { ok: false, problems: setDataRes.problems })
          }
          const applyRes = session.surface.apply([
            {
              op: 'setText',
              tree: session.surface.page.tree,
              id: 'notesub',
              text: `Logged "${term}" (${note.detectedScripts}) — scriptsIn() and coversScript() re-evaluated live.`,
            },
          ])
          if (!applyRes.ok) {
            return sendJson(res, 400, { ok: false, problems: applyRes.problems })
          }
          return sendJson(
            res,
            200,
            sessionPayload(session, {
              ok: true,
              event: ev,
              patches: [setDataRes.patch, applyRes.patch],
              note,
              summary: `Saved note "${term}" (${note.detectedScripts})`,
            }),
          )
        }

        return sendJson(res, 400, { ok: false, error: `Unsupported action: ${ev.kind}/${ev.action}` })
      }

      // API: snapshot recovery
      if (req.method === 'GET' && path === '/api/snapshot') {
        const sessionId = url.searchParams.get('sessionId')
        const session = sessions.get(sessionId)
        if (!session) return sendJson(res, 404, { ok: false, error: 'Unknown session' })
        return sendJson(res, 200, { ok: true, snapshot: session.surface.snapshot() })
      }

      // API: what the model is told about this surface
      if (req.method === 'GET' && path === '/api/describe') {
        const desc = describeSurface(registry, SURFACE_PROFILE, { spelling: 'outline' })
        return sendJson(res, 200, {
          ok: true,
          outlineVersion: OUTLINE_VERSION,
          describeVersion: DESCRIBE_VERSION,
          describeText: desc.ok ? desc.text : '',
        })
      }

      return sendJson(res, 404, { ok: false, error: 'Not found' })
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err?.message ?? String(err) })
    }
  })

  return server
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3471)
  const server = createServer()
  server.listen(port, '127.0.0.1', () => {
    console.log(`LingoDeck polyglot Surface studio listening on http://127.0.0.1:${port}`)
  })
}
