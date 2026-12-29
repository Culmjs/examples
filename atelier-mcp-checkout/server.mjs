import http from 'node:http'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GARMENT_PLATES } from './catalogue.mjs'
import {
  MAISON_ORIGIN,
  createMaisonSession,
  getMcpAppArtifact,
} from './surface-engine.mjs'

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)))
const PUBLIC_DIR = join(ROOT, 'public')
const ASSETS_DIR = join(PUBLIC_DIR, 'assets')

// Materialize architectural garment SVG plates to public/assets/*.svg on startup
mkdirSync(ASSETS_DIR, { recursive: true })
for (const [id, svg] of Object.entries(GARMENT_PLATES)) {
  writeFileSync(join(ASSETS_DIR, `${id}.svg`), svg, 'utf8')
}

const ARTIFACT = getMcpAppArtifact()

/** Pure `style-src 'self'` CSP for the editorial host page (zero `'unsafe-inline'`, zero hashes). */
export const HOST_CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ')

/**
 * Strict SHA-256 CSP for the sandboxed `@culmjs/surface/mcp-apps` iframe (ZERO `'unsafe-inline'`).
 * The document holds one inline script and one inline style, so both are allowed by hash.
 */
export const IFRAME_CSP = [
  "default-src 'none'",
  `script-src 'sha256-${ARTIFACT.scriptSha256}'`,
  `style-src 'self'`,
  `img-src 'self' data: ${MAISON_ORIGIN}`,
  `font-src 'self' ${MAISON_ORIGIN}`,
  "media-src 'self' data:",
  "connect-src 'none'",
  "frame-src 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ')

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 262_144) throw new Error('Payload too large')
    chunks.push(chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  return raw ? JSON.parse(raw) : {}
}

export function createMaisonServer() {
  let session = createMaisonSession()

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1')
      const pathname = url.pathname

      // 0. Crisp Maison Edit monogram favicon
      if (req.method === 'GET' && (pathname === '/favicon.ico' || pathname === '/favicon.svg')) {
        const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#121212"/><rect x="3" y="3" width="26" height="26" fill="none" stroke="#FAF8F5" stroke-width="1"/><text x="16" y="21" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#FAF8F5">M</text><circle cx="25" cy="7" r="2.5" fill="#9F1239"/></svg>`
        res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=3600' })
        res.end(icon)
        return
      }

      // 1. Verbatim `@culmjs/surface/mcp-apps` iframe document (strict SHA-256 CSP, 0 'unsafe-inline')
      if (req.method === 'GET' && pathname === '/mcp-app-frame') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Security-Policy': IFRAME_CSP,
          'Cache-Control': 'no-store',
          'X-MCP-App-Uri': ARTIFACT.resource.uri,
          'X-MCP-App-Mime': ARTIFACT.resource.mimeType,
        })
        res.end(ARTIFACT.resource.text)
        return
      }

      // 2. MCP resource metadata & action tool definition
      if (req.method === 'GET' && pathname === '/api/mcp/resource') {
        sendJson(res, 200, {
          resource: {
            uri: ARTIFACT.resource.uri,
            mimeType: ARTIFACT.resource.mimeType,
            _meta: ARTIFACT.resource._meta,
            scriptSha256: ARTIFACT.scriptSha256,
          },
          actionTool: ARTIFACT.actionTool,
          versions: {
            describe: ARTIFACT.describeVersion,
            outline: ARTIFACT.outlineVersion,
          },
          csp: {
            host: HOST_CSP,
            iframe: IFRAME_CSP,
          },
        })
        return
      }

      // 3. Current surface state + snapshot for `ui/notifications/tool-result`
      if (req.method === 'GET' && pathname === '/api/state') {
        const st = session.getState()
        sendJson(res, 200, {
          content: [{ type: 'text', text: `Maison Edit capsule ready (${st.atelier.visibleCount} pieces)` }],
          structuredContent: st.snapshot,
          atelier: st.atelier,
        })
        return
      }

      // 4. SEP-1865 `tools/call` bridge endpoint (`culm_surface_event`)
      if (req.method === 'POST' && pathname === '/api/mcp/tool-call') {
        const body = await readBody(req)
        const { name, arguments: args } = body
        if (name !== ARTIFACT.actionToolName) {
          sendJson(res, 400, {
            isError: true,
            content: [{ type: 'text', text: `Unknown MCP Apps tool: ${String(name)}` }],
          })
          return
        }
        const handled = session.handleMcpEvent(args?.event)
        if (!handled.ok) {
          sendJson(res, 400, {
            isError: true,
            content: [{ type: 'text', text: handled.error }],
          })
          return
        }
        sendJson(res, 200, {
          content: [{ type: 'text', text: handled.summary }],
          structuredContent: handled.snapshot,
          atelier: handled.atelier,
        })
        return
      }

      // 5. Capsule stage & layout controls (`starter2` | `stream6` | `collapse1` | `reset` | `layout`)
      if (req.method === 'POST' && pathname === '/api/stage') {
        const body = await readBody(req)
        const { action, layout } = body
        let result
        if (action === 'stream6') {
          result = session.streamNextSix()
        } else if (action === 'collapse1') {
          result = session.collapseToOne()
        } else if (action === 'starter2') {
          result = session.resetToTwo()
        } else if (action === 'reset') {
          session = createMaisonSession()
          result = session.getState()
        } else if (action === 'layout') {
          const lay = session.changeLayout(layout)
          if (!lay.ok) {
            sendJson(res, 400, { ok: false, problems: lay.problems })
            return
          }
          result = lay
        } else {
          sendJson(res, 400, { ok: false, error: `Unknown stage action: ${String(action)}` })
          return
        }
        sendJson(res, 200, {
          content: [{ type: 'text', text: `Stage updated: ${action}` }],
          structuredContent: result.snapshot,
          atelier: result.atelier,
        })
        return
      }

      // 6. Static host assets (`/`, `/host.css`, `/host.js`, `/assets/*`, `/fonts/*`)
      if (req.method === 'GET') {
        const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
        const abs = resolve(PUBLIC_DIR, normalize(rel))
        if (!abs.startsWith(PUBLIC_DIR) || !existsSync(abs)) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('Not found')
          return
        }
        const ext = extname(abs)
        const headers = {
          'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
          'Cache-Control': ext === '.woff2' ? 'public, max-age=3600' : 'no-store',
        }
        if (rel === 'index.html') {
          headers['Content-Security-Policy'] = HOST_CSP
        }
        res.writeHead(200, headers)
        res.end(readFileSync(abs))
        return
      }

      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Method not allowed')
    } catch (err) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
  })

  return { server, resetSession: () => { session = createMaisonSession() } }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4195)
  const { server } = createMaisonServer()
  server.listen(port, '127.0.0.1', () => {
    console.log(`Maison Edit MCP Apps Host listening at http://127.0.0.1:${port}`)
  })
}
