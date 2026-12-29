import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = path.join(__dirname, 'public')
const SURFACE_DIST = path.join(__dirname, 'node_modules', '@culmjs', 'surface', 'dist')
export const STRICT_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'"

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
}

function loadVendorBundle(filename) {
  const fullPath = path.join(SURFACE_DIST, filename)
  const raw = fs.readFileSync(fullPath)
  const brotli = zlib.brotliCompressSync(raw)
  return { raw, brotli }
}

const CLIENT_BUNDLE = loadVendorBundle('client.js')
const MOUNT_BUNDLE = loadVendorBundle('mount.js')
const ICONS_BUNDLE = loadVendorBundle('clientIcons.js')

const VENDOR_MAP = new Map([
  ['/vendor/culm-surface/client.js', CLIENT_BUNDLE],
  ['/vendor/culm-surface/mount.js', MOUNT_BUNDLE],
  ['/vendor/culm-surface/client-icons.js', ICONS_BUNDLE],
])

function sendHeaders(res, status, contentType, extra = {}) {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Content-Security-Policy': STRICT_CSP,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
    ...extra,
  })
}

export function createCadenceServer() {
  return http.createServer((req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1')
      const pathname = decodeURIComponent(url.pathname)

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendHeaders(res, 405, 'text/plain; charset=utf-8')
        res.end('Method Not Allowed')
        return
      }

      if (pathname === '/favicon.ico') {
        sendHeaders(res, 204, 'image/x-icon')
        res.end()
        return
      }

      if (VENDOR_MAP.has(pathname)) {
        const bundle = VENDOR_MAP.get(pathname)
        const accept = String(req.headers['accept-encoding'] ?? '')
        if (accept.includes('br')) {
          sendHeaders(res, 200, 'text/javascript; charset=utf-8', {
            'Content-Encoding': 'br',
            'Content-Length': bundle.brotli.length,
            Vary: 'Accept-Encoding',
          })
          res.end(req.method === 'HEAD' ? undefined : bundle.brotli)
          return
        }
        sendHeaders(res, 200, 'text/javascript; charset=utf-8', {
          'Content-Length': bundle.raw.length,
          Vary: 'Accept-Encoding',
        })
        res.end(req.method === 'HEAD' ? undefined : bundle.raw)
        return
      }

      const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
      const target = path.resolve(PUBLIC_DIR, rel)
      if (!target.startsWith(PUBLIC_DIR + path.sep) && target !== PUBLIC_DIR) {
        sendHeaders(res, 403, 'text/plain; charset=utf-8')
        res.end('Forbidden')
        return
      }

      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
        sendHeaders(res, 404, 'text/plain; charset=utf-8')
        res.end('Not Found')
        return
      }

      const ext = path.extname(target).toLowerCase()
      const data = fs.readFileSync(target)
      sendHeaders(res, 200, MIME[ext] ?? 'application/octet-stream', {
        'Content-Length': data.length,
      })
      res.end(req.method === 'HEAD' ? undefined : data)
    } catch (err) {
      sendHeaders(res, 500, 'text/plain; charset=utf-8')
      res.end(err instanceof Error ? err.message : 'Internal Server Error')
    }
  })
}

export function startServer({ port = Number(process.env.PORT ?? 4175), host = '127.0.0.1' } = {}) {
  const server = createCadenceServer()
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, host, () => {
      const addr = server.address()
      const actualPort = typeof addr === 'object' && addr ? addr.port : port
      resolve({
        server,
        host,
        port: actualPort,
        url: `http://${host}:${actualPort}`,
        close: () => new Promise(r => server.close(() => r())),
      })
    })
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = await startServer()
  console.log(`Cadence Sprint & Capacity Planner running at ${started.url}`)
}
