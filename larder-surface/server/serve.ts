// Port 4800: the app, its files, the MCP endpoint and the test host. Port 4801: the view, alone on its own origin as a host would keep it.
import { createHash } from 'node:crypto'
import { createServer, type IncomingMessage } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, normalize } from 'node:path'
import { brotliCompressSync } from 'node:zlib'
import { larderMcp } from './mcp.ts'

const PORT = Number(process.env.PORT ?? 4800)
const FRAME_PORT = Number(process.env.FRAME_PORT ?? PORT + 1)
const APP = `http://localhost:${PORT}`
const FRAME = `http://localhost:${FRAME_PORT}`
const dist = new URL('../dist/', import.meta.url).pathname
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
}
const CSP = `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-src ${FRAME}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
const mcp = larderMcp(APP)
const packed = new Map<string, Buffer>()
const pack = (file: string, data: Buffer) => packed.get(file) ?? (packed.set(file, brotliCompressSync(data)), packed.get(file)!)

const body = async (req: IncomingMessage) => {
  let text = ''
  for await (const chunk of req.setEncoding('utf8')) if ((text += chunk).length > 100_000) throw new Error('too long')
  return JSON.parse(text)
}

createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', APP).pathname
  if (path === '/mcp') {
    // a page of another site must not reach the household's planner
    const origin = req.headers.origin
    if (req.method !== 'POST' || (origin !== undefined && origin !== APP)) return void res.writeHead(req.method === 'POST' ? 403 : 405).end()
    let m: unknown
    try {
      m = await body(req)
    } catch {
      return void res.writeHead(400).end()
    }
    let r
    try {
      r = mcp(req.headers['mcp-session-id'] as string | undefined, m)
    } catch (e) {
      console.error(e)
      return void res.writeHead(500).end()
    }
    res.writeHead(r.status, { 'content-type': 'application/json', ...(r.session && { 'mcp-session-id': r.session }) })
    return void res.end(r.body && JSON.stringify(r.body))
  }
  const file = normalize(path.endsWith('/') ? `${path}index.html` : path)
  try {
    const data = await readFile(dist + file)
    const ext = extname(file)
    const small = /\.(html|js|css|json|svg)$/.test(ext) && /\bbr\b/.test(String(req.headers['accept-encoding']))
    res.writeHead(200, {
      'content-type': TYPES[ext] ?? 'application/octet-stream', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff',
      'cache-control': /-[A-Z0-9]{8}\.js$/.test(file) ? 'public, max-age=31536000, immutable' : 'no-cache',
      // the view's frame has an opaque origin, and a browser asks for fonts with CORS
      ...(/^\/(fonts|plates)\//.test(file) && { 'access-control-allow-origin': '*' }),
      ...(small && { 'content-encoding': 'br' }),
    })
    res.end(small ? pack(file, data) : data)
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found')
  }
}).listen(PORT)

// what a host does with the resource: its own origin, and a policy made from `_meta.ui.csp`
const start = mcp(undefined, { jsonrpc: '2.0', id: 1, method: 'initialize' })
const got = mcp(start.session, { jsonrpc: '2.0', id: 2, method: 'resources/read', params: { uri: 'ui://culm/surface' } }).body as any
const { text, _meta } = got.result.contents[0]
const script = /<script type=module>([\s\S]*?)<\/script>/.exec(text)![1]!
const from = _meta.ui.csp.resourceDomains.join(' ')
const FRAME_CSP = `default-src 'none'; script-src 'sha256-${createHash('sha256').update(script).digest('base64')}'; style-src 'self'; img-src ${from}; font-src ${from}; frame-ancestors ${APP}`
createServer((_, res) => {
  res.writeHead(200, { 'content-type': TYPES['.html'], 'content-security-policy': FRAME_CSP, 'cache-control': 'no-store' }).end(text)
}).listen(FRAME_PORT)
console.log(`Larder ${APP}\nMCP Apps host ${APP}/host/`)
