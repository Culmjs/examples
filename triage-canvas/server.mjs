import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CareFlowEngine } from './triage-engine.mjs'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = path.join(ROOT, 'public')
const MOUNT_JS = path.join(
  ROOT,
  'node_modules/@culmjs/surface/dist/mount.js',
)
const CLIENT_JS = path.join(
  ROOT,
  'node_modules/@culmjs/surface/dist/client.js',
)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
}

// Pure style-src 'self' — ZERO 'unsafe-inline' anywhere on the host page!
const HOST_CSP = [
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

export function createCareFlowServer(port = Number(process.env.PORT) || 3456) {
  const engine = new CareFlowEngine()

  // Scripts by hash only, and no inline style
  const MCP_VIEW_CSP = [
    "default-src 'none'",
    `script-src 'sha256-${engine.mcpMeta.scriptSha256}'`,
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join('; ')

  function readJson(req) {
    return new Promise((resolve, reject) => {
      let body = ''
      req.on('data', chunk => {
        body += chunk
        if (body.length > 512_000) reject(new Error('Body too large'))
      })
      req.on('end', () => {
        try {
          resolve(body ? JSON.parse(body) : {})
        } catch (e) {
          reject(e)
        }
      })
      req.on('error', reject)
    })
  }

  function sendJson(res, status, data) {
    const payload = JSON.stringify(data)
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(payload)
  }

  function sendFile(res, filePath, csp = HOST_CSP) {
    if (!fs.existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Not found')
      return
    }
    const ext = path.extname(filePath)
    const headers = {
      'Content-Type': MIME[ext] ?? 'application/octet-stream',
      'Cache-Control': ext === '.woff2' ? 'public, max-age=3600' : 'no-store',
      'X-Content-Type-Options': 'nosniff',
    }
    if (ext === '.html') headers['Content-Security-Policy'] = csp
    res.writeHead(200, headers)
    fs.createReadStream(filePath).pipe(res)
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`)
      const p = url.pathname

      if (req.method === 'GET' && p === '/favicon.ico') {
        res.writeHead(204)
        res.end()
        return
      }
      if (req.method === 'GET' && (p === '/' || p === '/index.html')) {
        return sendFile(res, path.join(PUBLIC_DIR, 'index.html'), HOST_CSP)
      }
      if (req.method === 'GET' && p === '/styles.css') {
        return sendFile(res, path.join(PUBLIC_DIR, 'styles.css'))
      }
      if (req.method === 'GET' && p === '/app.js') {
        return sendFile(res, path.join(PUBLIC_DIR, 'app.js'))
      }
      if (req.method === 'GET' && p === '/assets/mount.js') {
        return sendFile(res, MOUNT_JS)
      }
      if (req.method === 'GET' && p === '/assets/client.js') {
        return sendFile(res, CLIENT_JS)
      }
      if (req.method === 'GET' && p.startsWith('/fonts/')) {
        const fontFile = path.basename(p)
        return sendFile(res, path.join(PUBLIC_DIR, 'fonts', fontFile))
      }

      // Live @culmjs/surface/mcp-apps resource document
      if (req.method === 'GET' && p === '/mcp-apps/view') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Security-Policy': MCP_VIEW_CSP,
          'X-MCP-Apps-Resource-URI': engine.mcpMeta.resource.uri,
          'X-MCP-Apps-MIME': engine.mcpMeta.resource.mimeType,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
        })
        res.end(engine.mcpMeta.resource.text)
        return
      }

      // REST API for primary surface, MCP Apps tool-call bridge, layout and setData
      if (req.method === 'GET' && p === '/api/state') {
        return sendJson(res, 200, engine.getState())
      }
      if (req.method === 'POST' && p === '/api/case') {
        const body = await readJson(req)
        return sendJson(res, 200, engine.loadCase(body.caseId))
      }
      if (req.method === 'POST' && p === '/api/layout') {
        const body = await readJson(req)
        const result = engine.setLayout(body.layout)
        return sendJson(res, result.ok ? 200 : 400, result)
      }
      if (req.method === 'POST' && p === '/api/action') {
        const body = await readJson(req)
        const result = engine.handlePrimaryAction(body.event)
        return sendJson(res, result.ok ? 200 : 400, result)
      }
      if (req.method === 'POST' && p === '/api/symptom/add') {
        const body = await readJson(req)
        const result = engine.addSymptomRow(body.title, body.onset)
        return sendJson(res, result.ok ? 200 : 400, result)
      }
      if (req.method === 'POST' && p === '/api/mcp-apps/tool-call') {
        const body = await readJson(req)
        const result = engine.handleMcpAppsToolCall(body.name, body.arguments)
        return sendJson(res, 200, result)
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Not found')
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err?.message ?? String(err) })
    }
  })

  return {
    server,
    engine,
    start() {
      return new Promise(resolve => {
        server.listen(port, '127.0.0.1', () => {
          const addr = server.address()
          resolve({
            port: typeof addr === 'object' && addr ? addr.port : port,
            url: `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : port}`,
          })
        })
      })
    },
    stop() {
      return new Promise(resolve => server.close(() => resolve()))
    },
  }
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  const app = createCareFlowServer()
  const { url } = await app.start()
  console.log(`CareFlow Triage Surface running at ${url}`)
}
