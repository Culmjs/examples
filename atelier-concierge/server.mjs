import http from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { createReadStream, readFileSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)))
const PUBLIC_DIR = join(ROOT, 'public')
const SURFACE_DIST_DIR = join(ROOT, 'node_modules', '@culmjs', 'surface', 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

/** The host page's policy: `style-src 'self'` with no 'unsafe-inline', since a surface writes no inline styles. */
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join('; ')

function measureFile(filePath) {
  const raw = readFileSync(filePath)
  return {
    raw: raw.length,
    gzip: gzipSync(raw, { level: 9 }).length,
    brotli: brotliCompressSync(raw).length,
  }
}

const BUNDLE_METRICS = {
  client: measureFile(join(SURFACE_DIST_DIR, 'client.js')),
  mount: measureFile(join(SURFACE_DIST_DIR, 'mount.js')),
}

function safeResolve(baseDir, relPath) {
  const clean = normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '')
  const full = resolve(baseDir, clean)
  if (!full.startsWith(baseDir)) return null
  return full
}

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1')
      const pathname = decodeURIComponent(url.pathname)

      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Referrer-Policy', 'no-referrer')

      if (pathname === '/api/meta') {
        res.writeHead(200, {
          'Content-Type': MIME['.json'],
          'Cache-Control': 'no-store',
        })
        res.end(
          JSON.stringify({
            csp: CSP,
            bundles: BUNDLE_METRICS,
          }),
        )
        return
      }

      let filePath = null
      if (pathname === '/' || pathname === '/index.html') {
        filePath = join(PUBLIC_DIR, 'index.html')
        res.setHeader('Content-Security-Policy', CSP)
      } else if (pathname.startsWith('/vendor/culm-surface/')) {
        const sub = pathname.slice('/vendor/culm-surface/'.length)
        filePath = safeResolve(SURFACE_DIST_DIR, sub)
      } else {
        filePath = safeResolve(PUBLIC_DIR, pathname.slice(1))
      }

      if (!filePath) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Forbidden')
        return
      }

      const info = await stat(filePath).catch(() => null)
      if (!info || !info.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Not found')
        return
      }

      const ext = extname(filePath).toLowerCase()
      const headers = {
        'Content-Type': MIME[ext] ?? 'application/octet-stream',
        'Cache-Control': ext === '.woff2' || ext === '.jpg' ? 'public, max-age=3600' : 'no-store',
      }
      if (ext === '.html') {
        headers['Content-Security-Policy'] = CSP
      }
      if (req.method === 'HEAD') {
        res.writeHead(200, headers)
        res.end()
        return
      }

      res.writeHead(200, headers)
      createReadStream(filePath).pipe(res)
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end(err instanceof Error ? err.message : 'Internal server error')
    }
  })
}

const isMain = fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '')
if (isMain) {
  const port = Number(process.env.PORT ?? 4173)
  const host = process.env.HOST ?? '127.0.0.1'
  const server = createServer()
  server.listen(port, host, () => {
    const addr = server.address()
    const actualPort = typeof addr === 'object' && addr ? addr.port : port
    console.log(`Voya Concierge listening on http://${host}:${actualPort}`)
  })
  const shutdown = () => {
    server.close(() => process.exit(0))
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}
