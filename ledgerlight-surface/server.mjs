// Ledgerlight: a small HTTP server that owns every surface. One event stream per visitor carries patches in order.
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hire, hireData, money, openBooks, ring, rowsOf } from './lib/books.mjs'
import { hireChart, topicOf } from './lib/agent.mjs'
import { converse } from './lib/copilot.mjs'
import { openSurface, restyle } from './lib/desk.mjs'

const PORT = Number(process.env.PORT ?? 4790)
const PACE = Number(process.env.PACE_MS ?? 28)
const TICK = Number(process.env.TICK_MS ?? 700)
const SALES = Number(process.env.SALES ?? 60)
const here = fileURLToPath(new URL('.', import.meta.url))
const mount = fileURLToPath(import.meta.resolve('@culmjs/surface/mount'))

const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self'",
  "connect-src 'self'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ')
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

/** shortcut: sessions live in memory, 200 at most, oldest dropped first; save `surface.state()` when they must survive a restart. */
const sessions = new Map()
const session = (req, res) => {
  const id = /(?:^|; )desk=([\w-]{36})/.exec(req.headers.cookie ?? '')?.[1]
  const found = id && sessions.get(id)
  if (found) return found
  const s = { books: openBooks(), scheme: 'auto', layout: 'tablet', entries: [], outs: new Set(), busy: false }
  const key = randomUUID()
  sessions.set(key, s)
  if (sessions.size > 200) {
    const [old, gone] = sessions.entries().next().value
    clearInterval(gone.till)
    for (const out of gone.outs) out.end()
    sessions.delete(old)
  }
  res.setHeader('set-cookie', `desk=${key}; Path=/; HttpOnly; SameSite=Strict`)
  return s
}
const send = (s, message) => {
  const text = `data: ${JSON.stringify(message)}\n\n`
  for (const out of s.outs) out.write(text)
}
const face = e => ({
  id: e.id,
  question: e.question,
  topic: e.topic,
  proof: e.proof,
  done: e.done,
  patch: e.surface.snapshot(),
  revision: e.surface.state().revision,
})

/** Hands a result to the visitor, or says why nothing changed. */
const show = (s, entry, result, say) => {
  if (result.ok) send(s, { type: 'patch', entry: entry.id, patch: result.patch, revision: result.revision })
  else
    say =
      result.problems[0].code === 'REVISION_CONFLICT'
        ? 'This answer changed while you were working. Look again, then press once more.'
        : 'That could not be written on the page.'
  if (say) send(s, { type: 'say', text: say })
  return result.ok
}
/** Rows changed: every surface that shows them follows. */
const refresh = s => {
  const data = rowsOf(s.books)
  for (const e of s.entries) {
    const r = e.surface.setData(data)
    if (r.ok && r.patch.v !== r.patch.from) send(s, { type: 'patch', entry: e.id, patch: r.patch })
  }
}

async function ask(s, question) {
  const topic = topicOf(question)
  const entry = {
    id: s.entries.length + 1,
    question,
    topic,
    proof: [],
    done: false,
    surface: openSurface({ scheme: s.scheme, layout: s.layout, data: rowsOf(s.books) }),
  }
  s.entries.push(entry)
  s.busy = true
  send(s, { type: 'entry', ...face(entry) })
  try {
    const result = await converse(entry.surface, topic, { pace: PACE, layout: s.layout }, e => {
      if (e.type === 'refused' || e.type === 'cut') entry.proof.push(e)
      // a stream's patches carry no revision, so it is read from the surface
      if (e.type === 'patch') e.revision = entry.surface.state().revision
      send(s, { ...e, entry: entry.id })
    })
    entry.proof.push({ type: 'sum', ...result })
    entry.done = true
    send(s, { type: 'done', entry: entry.id, ...result, question })
    if (topic === 'till') follow(s, entry)
  } finally {
    s.busy = false
    if (s.next) settle(s)
  }
}

function follow(s, entry) {
  clearInterval(s.till)
  let left = SALES
  s.till = setInterval(() => {
    if (!left--) return clearInterval(s.till)
    ring(s.books, s.books.sales.length)
    refresh(s)
    let sum = 0
    const values = s.books.sales.map(x => (sum += x.pence) / 100)
    show(
      s,
      entry,
      entry.surface.apply([
        {
          op: 'setProps',
          tree,
          id: 'trace',
          props: {
            geometry: {
              type: 'chart',
              chart: 'spark',
              view: s.layout === 'phone' ? [358, 90] : [720, 120],
              series: [{ values: [0, ...values], color: 'brand' }],
            },
          },
        },
      ]),
    )
  }, TICK)
}

/** A new scheme waits for the answer being written: moving a surface would cut its stream off. */
function settle(s) {
  s.scheme = s.next
  s.next = undefined
  const data = rowsOf(s.books)
  for (const e of s.entries) {
    e.surface = restyle(e.surface, { scheme: s.scheme, layout: s.layout, data })
    send(s, { type: 'patch', entry: e.id, patch: e.surface.snapshot() })
  }
}

const number = (v, min, max) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').trim() || NaN)
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined
}

// a stream fills `tree` in; `apply` refuses an op without it
const tree = { page: 'home' }

/** Everything a surface reports is checked here again: the browser is not trusted. */
function event(s, entry, e, seen) {
  const act = `${e?.kind}:${e?.action}`
  if (act === 'press:remind' || act === 'press:paid') {
    const i = s.books.invoices.find(x => x.no === e.row)
    if (!i) return send(s, { type: 'say', text: 'That invoice is no longer on the list.' })
    if (act === 'press:remind') {
      if (i.reminded) return send(s, { type: 'say', text: `${i.client} already had a reminder today.` })
      i.reminded = true
    } else s.books.invoices.splice(s.books.invoices.indexOf(i), 1)
    refresh(s)
    return send(s, {
      type: 'say',
      text: act === 'press:remind' ? `Reminder sent to ${i.client}.` : `Invoice ${i.no} marked paid, ${money(i.pence)}.`,
    })
  }
  if (act === 'press:tick') {
    const c = s.books.checks.find(x => x.key === e.row)
    if (!c) return send(s, { type: 'say', text: 'That job is no longer on the list.' })
    c.done = !c.done
    refresh(s)
    return send(s, { type: 'say', text: `${c.task}: ${c.done ? 'done' : 'not done'}.` })
  }
  if (act === 'press:stop') {
    clearInterval(s.till)
    return send(s, { type: 'say', text: 'Stopped following the till.' })
  }
  if (act === 'submit:memo') {
    const memo = String(e.input?.memo ?? '').trim().slice(0, 500)
    return send(s, { type: 'say', text: memo ? 'Note kept for your accountant.' : 'Write a note first.' })
  }
  if (act === 'submit:hire') {
    const hours = number(e.input?.hours, 1, 40)
    const rate = number(e.input?.rate, 1, 100)
    const sales = number(e.input?.sales, 0, 20000)
    if (hours === undefined || rate === undefined || sales === undefined)
      return send(s, { type: 'say', text: 'Use 1 to 40 hours, £1 to £100 an hour, and sales up to £20,000 a week.' })
    const plan = hire({ hours, rate, sales })
    const words = hireData(plan)
    show(
      s,
      entry,
      entry.surface.apply(
        [
          { op: 'setText', tree, id: 'end', text: words.end },
          { op: 'setText', tree, id: 'why', text: words.why },
          { op: 'setText', tree, id: 'even', text: words.even },
          { op: 'setProps', tree, id: 'line', props: { geometry: JSON.parse(hireChart(plan, s.layout)) } },
        ],
        { baseRevision: seen },
      ),
      `Worked out again: ${words.end} after 13 weeks.`,
    )
    return
  }
  send(s, { type: 'say', text: 'That button does nothing here.' })
}

const read = async req => {
  let text = ''
  for await (const chunk of req.setEncoding('utf8'))
    if ((text += chunk).length > 20_000) throw Object.assign(new Error('Too long.'), { status: 413 })
  try {
    return JSON.parse(text)
  } catch {
    throw Object.assign(new Error('Not JSON.'), { status: 400 })
  }
}

const post = {
  ask(s, { question }) {
    const q = String(question ?? '').trim().slice(0, 200)
    if (!q) return 400
    if (s.busy) return 409
    if (s.entries.length >= 40) return 429
    ask(s, q).catch(e => {
      console.error(e)
      send(s, { type: 'say', text: 'That answer could not be drawn. Ask again.' })
    })
  },
  event(s, { entry, event: e, revision }) {
    const found = s.entries.find(x => x.id === entry)
    if (!found) return 404
    event(s, found, e, Number.isInteger(revision) ? revision : undefined)
  },
  view(s, { scheme, layout }) {
    if (['tablet', 'phone'].includes(layout) && layout !== s.layout) {
      s.layout = layout
      for (const e of s.entries) show(s, e, e.surface.setLayout(layout))
    }
    if (['auto', 'light', 'dark'].includes(scheme) && scheme !== s.scheme) {
      s.next = scheme
      if (!s.busy) settle(s)
    }
  },
}

const FILES = {
  '/': 'public/index.html',
  '/app.js': 'public/app.js',
  '/app.css': 'public/app.css',
  '/mark.svg': 'public/mark.svg',
}
const file = async (res, path) => {
  try {
    const { size } = await stat(path)
    res.writeHead(200, {
      'content-type': TYPES[extname(path)] ?? 'application/octet-stream',
      'content-length': size,
      'cache-control': path.endsWith('.woff2') ? 'max-age=86400' : 'no-cache',
    })
    createReadStream(path).pipe(res)
  } catch {
    res.writeHead(404).end('Not found')
  }
}

export const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://desk')
  res.setHeader('content-security-policy', CSP)
  res.setHeader('x-content-type-options', 'nosniff')
  res.setHeader('referrer-policy', 'no-referrer')
  try {
    if (req.method === 'GET' && pathname === '/events') {
      const s = session(req, res)
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' })
      s.outs.add(res)
      res.on('close', () => s.outs.delete(res))
      res.write(`data: ${JSON.stringify({ type: 'hello', scheme: s.scheme, entries: s.entries.map(face) })}\n\n`)
      return
    }
    if (req.method === 'GET' && FILES[pathname]) return await file(res, join(here, FILES[pathname]))
    if (req.method === 'GET' && pathname === '/mount.js') return await file(res, mount)
    if (req.method === 'GET' && pathname.startsWith('/fonts/') && pathname.endsWith('.woff2'))
      return await file(res, join(here, 'public', normalize(pathname)))
    const act = req.method === 'POST' && Object.hasOwn(post, pathname.slice(1)) && post[pathname.slice(1)]
    if (!act) return void res.writeHead(404).end('Not found')
    // a JSON body cannot be sent from another site without a preflight, which this server never answers
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return void res.writeHead(415).end()
    const body = await read(req)
    const status = act(session(req, res), body && typeof body === 'object' ? body : {}) ?? 202
    res.writeHead(status).end()
  } catch (e) {
    if (!e.status) console.error(e)
    if (!res.headersSent) res.writeHead(e.status ?? 500)
    res.end()
  }
})
server.listen(PORT, '127.0.0.1', () => console.log(`Ledgerlight is open at http://127.0.0.1:${server.address().port}`))
