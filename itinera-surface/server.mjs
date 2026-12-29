// Itinera: the host page, one event stream per tab, and a surface on the server for every answer. No model is called.
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { answer, openEntry, react, restyle, systemPrompt, topicOf } from './lib/agent.mjs'
import { prompts } from './lib/model.mjs'
import { mcp, frame } from './lib/mcp.mjs'

const PORT = Number(process.env.PORT ?? 6190)
const PACE = Number(process.env.PACE_MS ?? 22)
const root = fileURLToPath(new URL('./public/', import.meta.url))
const mount = fileURLToPath(import.meta.resolve('@culmjs/surface/mount'))
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; frame-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const LAYOUTS = ['desktop', 'tablet', 'phone']
const SCHEMES = ['auto', 'light', 'dark']

/** shortcut: sessions live in memory and end with their tab; save `surface.state()` when a trip must survive a restart. */
const sessions = new Map()
const push = (s, m) => s.out?.write(`data: ${JSON.stringify(m)}\n\n`)
const patches = (s, entry) => list => push(s, { type: 'patches', entry: entry.id, patches: list })

async function ask(s, topic, question, day) {
  const entry = openEntry(++s.count, topic, s)
  if (day !== undefined) entry.day = day
  s.entries.set(entry.id, entry)
  push(s, { type: 'entry', entry: entry.id, topic, question, say: prompts[topic].say })
  // a new surface is already at v 1: without its snapshot the mount misses every patch that follows
  patches(s, entry)([entry.surface.snapshot()])
  const r = await answer(entry, patches(s, entry), PACE)
  push(s, { type: 'done', entry: entry.id, applied: r.applied, repaired: r.repaired?.flatMap(l => l.problems.map(p => p.message)) })
}

const routes = {
  async ask(s, b) {
    const question = String(b.question ?? '').trim().slice(0, 300)
    const topic = topicOf(question)
    if (!question) return
    if (!topic) return push(s, { type: 'say', question, text: 'I only know this Lisbon trip. Ask about the days, the cost, the room, the neighbourhoods or the map.' })
    if ([...s.entries.values()].some(e => e.busy)) return
    const word = /day (one|two|three|four|five|[1-5])\b/i.exec(question)?.[1].toLowerCase()
    const n = word ? ['one', 'two', 'three', 'four', 'five'].indexOf(word) : -1
    await ask(s, topic, question, topic === 'day' ? (n >= 0 ? n : word ? Number(word) - 1 : 1) : undefined)
  },
  async event(s, b) {
    const entry = s.entries.get(b.entry)
    if (!entry) return
    const r = await react(entry, b.event, patches(s, entry), PACE)
    if (r?.say) push(s, { type: 'say', text: r.say })
    if (r?.ask) await ask(s, r.ask, r.ask === 'day' ? `Open day ${r.day + 1}` : prompts[r.ask].ask, r.day)
  },
  layout(s, b) {
    if (!LAYOUTS.includes(b.layout)) return
    s.layout = b.layout
    for (const e of s.entries.values()) {
      e.layout = b.layout
      const r = e.surface.setLayout(b.layout)
      if (r.ok) patches(s, e)([r.patch])
    }
  },
  scheme(s, b) {
    if (!SCHEMES.includes(b.scheme)) return
    s.scheme = b.scheme
    // an answer still being written keeps its scheme until it is done: its stream holds the old surface
    for (const e of s.entries.values()) if (!e.busy) patches(s, e)([restyle(e, b.scheme)])
  },
  snapshot(s, b) {
    const e = s.entries.get(b.entry)
    if (e) patches(s, e)([e.surface.snapshot()])
  },
}

const body = async req => {
  let text = ''
  for await (const c of req) if ((text += c).length > 20_000) throw Object.assign(new Error('Too long'), { status: 413 })
  return JSON.parse(text)
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const end = (status, text = '', type = 'text/plain; charset=utf-8', more = {}) => res.writeHead(status, { 'content-type': type, 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', ...more }).end(text)
  try {
    if (url.pathname === '/events') {
      const sid = url.searchParams.get('sid')
      if (!/^[\w-]{36}$/.test(sid ?? '')) return end(400, 'No tab id')
      const s = sessions.get(sid) ?? { count: 0, entries: new Map(), layout: 'tablet', scheme: 'auto' }
      sessions.set(sid, s)
      s.out = res
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }).write(': hello\n\n')
      for (const e of s.entries.values()) patches(s, e)([e.surface.snapshot()])
      return req.on('close', () => s.out === res && setTimeout(() => s.out === res && sessions.delete(sid), 30_000).unref())
    }
    if (req.method === 'POST' && url.pathname === '/mcp') return end(200, JSON.stringify(await mcp(await body(req))), 'application/json')
    if (req.method === 'POST') {
      const b = await body(req)
      const s = sessions.get(b.sid)
      const route = Object.hasOwn(routes, url.pathname.slice(1)) && routes[url.pathname.slice(1)]
      if (!s || !route) return end(404, 'Not found')
      end(202)
      return await route(s, b)
    }
    if (url.pathname === '/describe.txt') return end(200, systemPrompt())
    if (url.pathname === '/sandbox.html') return end(200, frame.text, TYPES['.html'], { 'content-security-policy': frame.csp })
    const file = url.pathname === '/mount.js' ? mount : join(root, normalize(url.pathname === '/' ? '/index.html' : url.pathname === '/mcp' ? '/mcp.html' : url.pathname))
    if (file !== mount && !file.startsWith(root)) return end(404, 'Not found')
    if (!(await stat(file)).isFile()) return end(404, 'Not found')
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', ...(url.pathname.startsWith('/fonts/') && { 'access-control-allow-origin': '*' }) })
    createReadStream(file).pipe(res)
  } catch (e) {
    if (res.headersSent) return console.error(e)
    end(e.code === 'ENOENT' ? 404 : (e.status ?? (e instanceof SyntaxError ? 400 : 500)), e.code === 'ENOENT' ? 'Not found' : 'That did not work')
    if (e.code !== 'ENOENT') console.error(e)
  }
})
server.listen(PORT, '127.0.0.1', () => console.log(`Itinera on http://localhost:${PORT} (MCP Apps host page at /mcp)`))
