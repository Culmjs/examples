// The permits service: every page is compiled by Culm per request, with the visitor's answers and errors written into the document first.
// No page needs JavaScript. Answers live in memory. shortcut: one process, lost on restart; use a store before real use.
import { createServer } from 'node:http'
import { randomBytes, randomInt } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { compilePage } from '@culmjs/core'
import { openProject } from '@culmjs/tools'
import { enrich, mark } from './a11y.mjs'

const dir = import.meta.dirname
const port = Number(process.env.PORT ?? 4761)
const project = await openProject(dir)
if (!project.loaded.doc || project.loaded.problems.length) {
  console.error(project.loaded.problems)
  process.exit(1)
}
const { doc: base, data } = project.loaded

const day = 86_400_000
const iso = ms => new Date(ms).toISOString().slice(0, 10)
const earliest = () => iso(Date.now() + 10 * day)
const longDate = d => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const walk = (n, f) => (f(n), n.children?.forEach(c => walk(c, f)))
const find = (root, id) => {
  let hit
  walk(root, n => { if (n.id === id) hit = n })
  return hit
}
const fieldsOf = root => {
  const out = []
  walk(root, n => { if (n.kind === 'field') out.push(n) })
  return out
}
const say = (node, text) => { node.props.runs = [{ text }] }
const optionsOf = (pageId, post) => {
  const f = fieldsOf(base.pages.find(p => p.id === pageId).root).find(f => f.props.post === post)
  return Object.fromEntries(f.props.options.map(o => [o.value, o.label]))
}

const kinds = optionsOf('applyparty', 'kind')
const times = optionsOf('applyparty', 'start')
const streets = optionsOf('applystreet', 'street')
const contacts = optionsOf('applyyou', 'contact')
const need = (v, msg, max = 100) => !v ? msg : v.length > max ? `Use ${max} characters or fewer. You have ${v.length}` : undefined
const oneOf = (v, set, msg) => (Object.hasOwn(set, v ?? '') ? undefined : msg)

/** The steps: what each asks, how it is judged, and where it leads. */
const steps = {
  applyparty: {
    path: '/apply/party', next: () => '/apply/street',
    rules: {
      title: a => need(a.title, 'Enter a name for the event', 80),
      kind: a => oneOf(a.kind, kinds, 'Choose what kind of event it is'),
      day: a => !/^\d{4}-\d\d-\d\d$/.test(a.day ?? '') || Number.isNaN(Date.parse(a.day)) ? 'Enter a date' : a.day < earliest() ? `Choose ${longDate(earliest())} or later` : undefined,
      start: a => oneOf(a.start, times, 'Choose a start time'),
      people: a => !/^\d+$/.test(a.people ?? '') ? 'Enter how many people, as a number' : +a.people < 1 || +a.people > 500 ? 'Enter a number from 1 to 500' : undefined,
      loud: a => /^(10|\d)$/.test(a.loud ?? '') ? undefined : 'Choose a number from 0 to 10',
      plan: a => a.plan && need(a.plan, '', 1000),
    },
  },
  applystreet: {
    path: '/apply/street', next: a => (a.closed === 'yes' ? '/apply/closure' : '/apply/you'),
    rules: {
      street: a => oneOf(a.street, streets, 'Choose a street'),
      closed: a => oneOf(a.closed, { yes: 1, no: 1 }, 'Say if you want the street closed to cars'),
    },
  },
  applyclosure: {
    path: '/apply/closure', next: () => '/apply/you', when: a => a.closed === 'yes',
    rules: {
      from: a => oneOf(a.from, times, 'Choose when the street closes'),
      until: a => oneOf(a.until, times, 'Choose when the street opens again') ?? (a.from && a.until <= a.from ? 'Choose a time after the street closes' : undefined),
      houses: a => need(a.houses, 'Say which houses are inside the closed part', 300),
    },
  },
  applyyou: {
    path: '/apply/you', next: () => '/apply/check',
    rules: {
      fullname: a => need(a.fullname, 'Enter your full name'),
      mail: a => need(a.mail, 'Enter your email address', 200) ?? (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a.mail) ? undefined : 'Enter an email address like name@example.org'),
      phone: a => a.phone && (/^[+\d][\d ()-]{5,24}$/.test(a.phone) ? undefined : 'Enter a telephone number like 01632 960 001') || (!a.phone && a.contact === 'phone' ? 'Enter a telephone number, or choose another way to be contacted' : undefined),
      address: a => need(a.address, 'Enter your house number and street'),
      postcode: a => need(a.postcode, 'Enter your postcode', 12),
      contact: a => oneOf(a.contact, contacts, 'Choose how we should contact you'),
    },
  },
}
const judge = (id, a) => {
  const out = {}
  for (const [post, rule] of Object.entries(steps[id].rules)) {
    const msg = rule(a)
    if (msg) out[post] = msg
  }
  return out
}
const active = a => Object.entries(steps).filter(([, s]) => !s.when || s.when(a))
const firstOpen = a => active(a).find(([id]) => Object.keys(judge(id, a)).length)?.[1].path

const textNode = (id, text, style = {}, level = 'p', textStyle = 'body') => ({ id, kind: 'text', props: { level, textStyle, runs: Array.isArray(text) ? text : [{ text }] }, style: { base: style } })
const alarm = { style: 'alarm' }

/** Compiles one page of the site after `change` has edited a copy of its document. */
function render(pageId, { answers = {}, errors = {}, change } = {}) {
  const doc = structuredClone(base)
  const page = doc.pages.find(p => p.id === pageId)
  const texts = {}
  for (const f of fieldsOf(page.root)) {
    const { input, post, name } = f.props
    const v = answers[post]
    if (f.props.disabled || v === undefined || input === 'password') continue
    if (input === 'checkbox' || input === 'switch') f.props.checked = v === 'on'
    else if (input === 'range') { if (/^(10|\d)$/.test(v)) f.props.value = +v }
    else if (input === 'select' || input === 'radio') { if (f.props.options.some(o => o.value === v)) f.props.value = v }
    // keep only what a field of that kind can show
    else if (input === 'number') { if (/^\d+$/.test(v)) f.props.value = v }
    else if (input === 'date') { if (/^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v))) f.props.value = v }
    else { texts[post] = v; f.props.value = mark('value', post) }
    if (name === 'message') texts[post] = v
  }
  change?.(page.root, doc)
  // hints and errors, marked so that `enrich` can tie them to their control
  walk(page.root, n => {
    const f = n.children?.find(c => c.kind === 'field')
    if (!f || n.kind === 'form') return
    const h = n.children.find(c => c.kind === 'text' && c.id.endsWith('hint'))
    if (h) h.props.runs[0].text = mark(n.children.filter(c => c.kind === 'field').length > 1 ? 'hintgroup' : 'hint', f.props.post) + h.props.runs[0].text
    if (n.children.filter(c => c.kind === 'field').length > 1) {
      const head = n.children.find(c => c.kind === 'text')
      head.props.runs[0].text = mark('group', f.props.post) + head.props.runs[0].text
    }
  })
  const list = Object.entries(errors)
  for (const [i, [post, msg]] of list.entries()) {
    walk(page.root, n => {
      const at = n.children?.findIndex(c => c.kind === 'field' && c.props.post === post) ?? -1
      if (at < 0) return
      const field = n.children[at]
      field.style.base.border = { width: 4, color: alarm }
      if (field.props.input === 'radio' || field.props.input === 'checkbox') delete field.style.base.border
      n.children.splice(at, 0, textNode(`err${i}`, `${mark('err', post)}Error: ${msg}`, { color: alarm, weight: 700, size: 19 }))
    })
  }
  if (list.length) {
    const parent = find(page.root, `${pageId}in`)
    const at = parent.children.findIndex(c => c.kind === 'form')
    const target = post => fieldsOf(page.root).find(f => f.props.post === post).id
    parent.children.splice(at, 0, {
      id: 'problems', kind: 'column', slot: { align: 'start' }, style: { base: { border: { width: 5, color: alarm }, padding: [22, 24, 24, 24], gap: 12, width: 'fill', maxWidth: { n: 640, unit: 'px' } } },
      children: [
        textNode('problemsh', mark('summary', 'x') + (list.length === 1 ? 'There is one problem' : `There are ${list.length} problems`), { size: 26 }, 'h2', 'h2'),
        ...list.map(([post, msg], i) => textNode(`problem${i}`, [{ text: msg, link: { url: `#${target(post)}` } }], { size: 19 })),
      ],
    })
  }
  // the folder loader fills these in for a file; a node made here must bring its own
  walk(page.root, n => { n.name ??= n.kind; if (!n.slot && n !== page.root) n.slot = { grow: 0, align: 'stretch' } })
  const r = compilePage(doc, pageId, {
    registry: project.registry, data, links: { ...project.links, form: () => page.slug, passwords: true }, fonts: project.held.fonts, icons: project.held.icons,
    ...(project.config.limits && { limits: project.config.limits }), ...(project.config.favicon && { favicon: project.config.favicon }),
    ...(list.length && { title: `Error: ${page.title} · ${doc.name}` }),
  })
  if (!r.ok) throw new Error(JSON.stringify(r.problems))
  return enrich(r.html, { errors, texts })
}

/** The answers as rows of question, answer and a link back. */
const summary = a => [
  ['Name of the event', a.title, 'applyparty'], ['Kind', kinds[a.kind], 'applyparty'], ['Date', a.day && longDate(a.day), 'applyparty'], ['Start', times[a.start], 'applyparty'],
  ['People', a.people, 'applyparty'], ['Loudness', `${a.loud} out of 10`, 'applyparty'], ['What will happen', a.plan || 'Not given', 'applyparty'],
  ['Street', streets[a.street], 'applystreet'], ['Closed to cars', a.closed === 'yes' ? 'Yes' : 'No', 'applystreet'],
  ['Putting up', [a.stage && 'stage', a.grill && 'barbecues', a.castle && 'bouncy castle', a.power && 'generator'].filter(Boolean).join(', ') || 'Nothing', 'applystreet'],
  ...(a.closed === 'yes' ? [['Closed hours', `${times[a.from]} to ${times[a.until]}`, 'applyclosure'], ['Houses inside', a.houses, 'applyclosure'], ['Residents told', a.told ? 'Yes' : 'Not yet', 'applyclosure']] : []),
  ['Your name', a.fullname, 'applyyou'], ['Email', a.mail, 'applyyou'], ['Telephone', a.phone || 'Not given', 'applyyou'], ['Address', `${a.address}, ${a.postcode}`, 'applyyou'],
  ['Contact by', contacts[a.contact], 'applyyou'], ['Text messages', a.texts ? 'Yes' : 'No', 'applyyou'],
].map(([q, v, id], i) => ({
  id: `ans${i}`, kind: 'grid', props: { cols: 12, phoneCols: 1 }, style: { base: { gap: 16, width: 'fill', padding: [14, 0, 14, 0], border: { width: 1, color: { style: 'edge' }, sides: ['bottom'] } }, phone: { gap: 4 } },
  children: [
    { ...textNode(`ansq${i}`, q, { weight: 700 }), slot: { cols: 4 } },
    { ...textNode(`ansv${i}`, String(v)), slot: { cols: 5 } },
    { ...textNode(`ansc${i}`, [{ text: `Change ${q[0].toLowerCase()}${q.slice(1)}`, link: { page: steps[id].path } }]), slot: { cols: 3 } },
  ],
}))
const checkPage = (a, errors) => render('applycheck', { errors, change: root => { if (!firstOpen(a)) find(root, 'answers').children = summary(a) } })

const sent = new Map([['PH-2047-KESTREL', { code: 'HARBOR' }]])
const words = ['KESTREL', 'ANCHOR', 'BEACON', 'CAPSTAN', 'DORY', 'FATHOM', 'GANNET', 'HALYARD', 'LANTERN', 'MIZZEN']
const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const send = a => {
  let ref
  do ref = `PH-${randomInt(1000, 9999)}-${words[randomInt(words.length)]}`; while (sent.has(ref))
  const code = Array.from({ length: 6 }, () => letters[randomInt(letters.length)]).join('')
  sent.set(ref, { code, title: a.title, street: streets[a.street], on: iso(Date.now()) })
  return { ref, code }
}
const statusPage = ref => render('statusresult', {
  change: root => {
    const s = sent.get(ref)
    if (!s.title) return
    say(find(root, 'resref'), ref)
    say(find(root, 'resnow'), 'Received. An officer reads it within two working days.')
    say(find(root, 'trkp1'), `${longDate(s.on)}. ${s.title}, ${s.street}.`)
    const two = find(root, 'trkn2'), three = find(root, 'trkn3')
    two.style = structuredClone(three.style)
    find(root, 'trkl2').style = structuredClone(find(root, 'trkl3').style)
    say(two, '2')
    say(find(root, 'trkp2'), 'Next. We write to you if something is missing.')
    say(find(root, 'trkp3'), 'Notices go up on the street for 14 days.')
  },
})

const jobs = { extension: '/permits/home-extension', skip: '/permits/skip', tables: '/permits/pavement-tables', party: '/permits/street-party', desk: '/help' }
const guides = { B1: jobs.extension, S1: jobs.skip, T1: jobs.tables, E1: jobs.party }
const permitsPage = q => render('permits', {
  answers: { q },
  change: root => {
    if (!q) return
    const words = q.toLowerCase()
    let n = 0
    const grid = find(root, 'permitsgrid')
    for (const fam of grid.children) {
      const all = []
      walk(fam.children[0], x => all.push(...(x.props?.runs ?? []).map(r => r.text)))
      fam.children = fam.children.filter((c, i) => {
        if (!i) return true
        let text = all.join(' ')
        walk(c, x => { text += ` ${(x.props?.runs ?? []).map(r => r.text).join(' ')}` })
        const hit = text.toLowerCase().includes(words)
        n += hit
        return hit
      })
    }
    grid.children = grid.children.filter(f => f.children.length > 1)
    say(find(root, 'permitstitle'), n === 1 ? '1 permit found' : `${n} permits found`)
    say(find(root, 'permitslead'), n ? `For “${q}”. Clear the box and search again to see all twelve.` : `Nothing matches “${q}”. Try a shorter word, or ask the permit office.`)
    if (!grid.children.length) { const p = find(root, 'permitsin'); p.children = p.children.filter(c => c !== grid) }
  },
})

const sessions = new Map()
const session = req => {
  const id = /(?:^|; )sid=([\w-]{32})/.exec(req.headers.cookie ?? '')?.[1]
  const s = id && sessions.get(id)
  if (s && s.until > Date.now()) return (s.until = Date.now() + 7_200_000, s)
  if (sessions.size > 5000) for (const [k, v] of sessions) if (v.until < Date.now()) sessions.delete(k)
  const fresh = { id: randomBytes(24).toString('base64url'), answers: {}, until: Date.now() + 7_200_000, isNew: true }
  sessions.set(fresh.id, fresh)
  return fresh
}
const body = async req => {
  let size = 0
  const parts = []
  for await (const c of req) { if ((size += c.length) > 65_536) throw Object.assign(new Error('too large'), { status: 413 }); parts.push(c) }
  // control characters other than a line break have no place in an answer
  return Object.fromEntries([...new URLSearchParams(Buffer.concat(parts).toString('utf8'))].map(([k, v]) => [k, v.replace(/\r\n?/g, '\n').replace(/[\0-\x09\x0b-\x1f\x7f-\x9f\u2028\u2029\u2063]/g, ' ').trim()]))
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8' }

async function handle(req, res) {
  const url = new URL(req.url, 'http://x')
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/$/, '') : '/'
  const s = session(req)
  const headers = { 'content-type': types['.html'], 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'cache-control': 'no-store' }
  if (s.isNew) { headers['set-cookie'] = `sid=${s.id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=7200`; s.isNew = false }
  const html = (text, status = 200) => { res.writeHead(status, headers); res.end(text) }
  const go = to => { res.writeHead(303, { ...headers, location: to }); res.end() }
  const page = base.pages.find(p => p.on && p.slug === path)
  if (req.method === 'POST') {
    if (req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site'])) return html('Refused.', 403)
    const f = await body(req)
    if (f.website) return go('/')
    if (path === '/permits') return go(f.q ? `/permits?q=${encodeURIComponent(f.q.slice(0, 80))}` : '/permits')
    if (path === '/find') {
      if (f.form === 'name') {
        if (!f.permit) return html(render('find', { errors: { permit: 'Choose a permit from the list' } }), 422)
        return go(guides[f.permit] ?? `/permits?q=${encodeURIComponent(f.permit)}`)
      }
      return Object.hasOwn(jobs, f.job ?? '') ? go(jobs[f.job]) : html(render('find', { errors: { job: 'Choose what you want to do' } }), 422)
    }
    if (path === '/status') {
      const errors = {}
      const ref = (f.ref ?? '').toUpperCase()
      if (!ref) errors.ref = 'Enter your reference'
      if (!f.code) errors.code = 'Enter your access code'
      if (ref && f.code && sent.get(ref)?.code !== f.code.toUpperCase()) errors.ref = 'We cannot find that reference and code together. Check both'
      if (Object.keys(errors).length) return html(render('status', { answers: { ref: f.ref }, errors }), 422)
      s.ref = ref
      return go('/status/result')
    }
    if (page && steps[page.id]) {
      const mine = fieldsOf(page.root).filter(x => !x.props.disabled).map(x => x.props.post)
      for (const k of mine) if (f[k]) s.answers[k] = f[k]; else delete s.answers[k]
      const errors = judge(page.id, s.answers)
      if (Object.keys(errors).length) return html(render(page.id, { answers: s.answers, errors, change: dates }), 422)
      return go(steps[page.id].next(s.answers))
    }
    if (path === '/apply/check') {
      if (firstOpen(s.answers)) return go(firstOpen(s.answers))
      if (f.agree !== 'on') return html(checkPage(s.answers, { agree: 'Tick the box to say that your answers are true' }), 422)
      s.done = send(s.answers)
      s.answers = {}
      return go('/apply/done')
    }
    return html(render('notfound'), 404)
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { allow: 'GET, HEAD, POST' }); return res.end() }
  if (path === '/apply') return go('/apply/party')
  if (page) {
    if (page.id === 'notfound') return html(render('notfound'), 404)
    if (page.id === 'permits') return html(permitsPage((url.searchParams.get('q') ?? '').slice(0, 80).replace(/[\0-\x1f\x7f-\x9f\u2028\u2029\u2063]/g, ' ')))
    if (page.id === 'applycheck') return firstOpen(s.answers) ? go(firstOpen(s.answers)) : html(checkPage(s.answers))
    if (page.id === 'applydone') return s.done ? html(render('applydone', { change: root => { say(find(root, 'doneref'), s.done.ref); say(find(root, 'donecode'), s.done.code) } })) : go('/apply/party')
    if (page.id === 'statusresult') return sent.has(s.ref) ? html(statusPage(s.ref)) : go('/status')
    if (steps[page.id]) return html(render(page.id, { answers: s.answers, change: dates }))
    return html(render(page.id))
  }
  // the files a build wrote: fonts, scripts, pictures
  let name
  try { name = normalize(decodeURIComponent(url.pathname)) } catch { return html(render('notfound'), 404) }
  if (/^\/(_culm|_fonts|assets)\//.test(name)) {
    const file = await readFile(join(dir, project.config.out ?? 'dist', name)).catch(() => undefined)
    if (file) { res.writeHead(200, { 'content-type': types[extname(name)] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': 'max-age=3600' }); return res.end(file) }
  }
  html(render('notfound'), 404)
}
function dates(root) {
  const f = find(root, 'fdate')
  if (!f) return
  f.props.min = earliest()
  say(find(root, 'datehint'), `${longDate(earliest())} or later.`)
}

createServer((req, res) => handle(req, res).catch(e => {
  console.error(e)
  if (!res.headersSent) res.writeHead(e.status ?? 500, { 'content-type': 'text/plain; charset=utf-8' })
  res.end('Something went wrong on our side. Your answers are still here: go back and try again.')
})).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`))
