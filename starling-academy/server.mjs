// Serves dist/ with the policy Culm wrote, and answers the practice panels. `PORT=4810 node server.mjs`
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { answer } from './src/desk.mjs'

const dist = new URL('dist', import.meta.url).pathname
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8' }
const headers = Object.fromEntries(
  (await readFile(join(dist, '_headers'), 'utf8')).split('\n').filter(l => /^\s+\S+:/.test(l)).map(l => l.trim().split(/:\s(.*)/s).slice(0, 2)),
)
const body = async req => {
  let text = ''
  for await (const chunk of req) {
    text += chunk
    if (text.length > 4000) throw new Error('too long')
  }
  return JSON.parse(text)
}

createServer(async (req, res) => {
  const send = (code, type, data) => res.writeHead(code, { ...headers, 'content-type': type }).end(data)
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    if (req.method === 'POST' && path === '/api/practice') {
      return send(200, 'application/json', JSON.stringify(await answer(await body(req))))
    }
    const file = normalize(join(dist, path))
    if (!file.startsWith(dist)) return send(404, 'text/plain', 'Not found')
    const real = extname(file) ? file : join(file, 'index.html')
    send(200, TYPES[extname(real)] ?? 'application/octet-stream', await readFile(real))
  } catch (e) {
    if (e instanceof TypeError || e instanceof SyntaxError) return send(400, 'application/json', '{}')
    send(e.code === 'ENOENT' ? 404 : 500, 'text/plain', e.code === 'ENOENT' ? 'Not found' : 'Something went wrong')
    if (e.code !== 'ENOENT') console.error(e)
  }
}).listen(process.env.PORT ?? 4810, '127.0.0.1')
