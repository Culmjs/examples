// A static file server and nothing else: no page is rendered here. The policy is the strict one the app must live under.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const root = join(import.meta.dirname, 'public')
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain' }
export const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'"
export const serve = port => new Promise(done => {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))
    const file = join(root, path === '/' ? 'index.html' : path)
    try {
      if (!file.startsWith(root + '/')) throw 0
      const body = await readFile(file)
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-security-policy': CSP, 'cache-control': 'no-cache' }).end(body)
    } catch { res.writeHead(404).end('Not found') }
  }).listen(port, '127.0.0.1', () => done(server))
})
if (import.meta.main) { const port = Number(process.env.PORT ?? 6200); await serve(port); console.log(`Mise on http://127.0.0.1:${port}`) }
