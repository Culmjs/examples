// Writes the Culm site (site.json, pages/, pieces/, assets/search.json) from content/.
// usage: node gen.mjs [outDir]
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert'
import { parse } from './md.mjs'
import * as chrome from './chrome.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const out = process.argv[2] ?? here

const SECTIONS = [
  { id: 'start', title: 'Getting started', files: ['installation', 'quickstart', 'concepts'] },
  { id: 'guides', title: 'Guides', files: ['modelling-data', 'offline-first', 'presence', 'conflicts', 'access-control'] },
  { id: 'api', title: 'API reference', files: ['document', 'types', 'sync', 'storage', 'server'] },
]
const HEAD = { guides: 'Guide', start: 'Getting started', api: 'API reference' }
const errors = JSON.parse(readFileSync(join(here, 'content/errors.json'), 'utf8'))

const docs = SECTIONS.flatMap(s => s.files.map(f => ({ section: s, file: f, slug: `/${s.id}/${f}`, id: s.id[0] + f.replace(/-/g, '').slice(0, 15), src: readFileSync(join(here, 'content', s.id, f + '.md'), 'utf8') })))
docs.push({ section: null, file: 'changelog', slug: '/changelog', id: 'changelog', src: readFileSync(join(here, 'content/changelog.md'), 'utf8') })
for (const d of docs) Object.assign(d, parse(d.src, errors))
const bySlug = new Map(docs.map(d => [d.slug, d]))

// every id is site-wide, so a heading's id carries its page's id
const link = from => href => {
  const [path, hash] = href.split('#')
  if (/^https?:/.test(href)) return { url: href }
  const page = path ? bySlug.get(path) : from
  assert(page, `${from.slug}: no page for the link ${href}`)
  if (!hash) return { page: page.slug }
  const h = page.headings.find(h => h.slug === hash)
  assert(h, `${from.slug}: no heading for the link ${href}`)
  return page === from ? { url: `#${headId(page, h)}` } : { url: `${page.slug}#w-${headId(page, h)}` }
}
const headId = (page, h) => `${page.id.slice(0, 11)}${page.copy ? 'v' + page.copy : ''}h${h.n}`

rmSync(join(out, 'pages'), { recursive: true, force: true })
rmSync(join(out, 'pieces'), { recursive: true, force: true })
for (const d of ['pages', 'pieces', 'assets']) mkdirSync(join(out, d), { recursive: true })
if (out !== here) for (const f of ['culm.json', 'islands', 'fonts', 'assets']) cpSync(join(here, f), join(out, f), { recursive: true })
const write = (f, v) => writeFileSync(join(out, f), JSON.stringify(v, null, 2) + '\n')

const nav = [...SECTIONS.map(s => ({ ...s, docs: docs.filter(d => d.section === s) }))]
const pages = []
const page = (file, v) => { pages.push(file); write('pages/' + file, { $schema: '../culm.schema.json', on: true, inFooter: false, icon: '', inMenu: false, ...v }) }

page('home.json', { id: 'home', title: 'Home', slug: '/', root: chrome.home(link({ slug: '/', headings: [] })) })
docs.forEach((d, i) => {
  const L = link(d)
  const body = d.blocks.map(b => chrome.block(b, { L, headId: h => headId(d, h), id: d.id }))
  const seq = docs.filter(x => x.section)
  const at = seq.indexOf(d)
  page(d.slug.slice(1).replace(/\//g, '-') + '.json', {
    id: d.id, title: d.meta.title, slug: d.slug, inMenu: ['/start/quickstart', '/guides/modelling-data', '/api/document', '/changelog'].includes(d.slug),
    ...({ '/start/quickstart': { navLabel: 'Docs' }, '/guides/modelling-data': { navLabel: 'Guides' }, '/api/document': { navLabel: 'API' }, '/changelog': { cache: true } }[d.slug] ?? {}),
    root: chrome.doc({ d, body, nav, kicker: d.section ? HEAD[d.section.id] : 'Releases', headId: h => headId(d, h), prev: seq[at - 1], next: d.section ? seq[at + 1] : undefined }),
  })
})
page('404.json', { id: 'notfound', title: 'Page not found', slug: '/404', root: chrome.notFound() })

for (const [f, v] of Object.entries(chrome.pieces(nav))) write('pieces/' + f, { $schema: '../culm.schema.json', ...v })
write('site.json', chrome.site(pages))
write('assets/search.json', docs.filter(d => !d.copy).flatMap(d => [
  { t: d.meta.title, s: d.section?.title ?? 'Releases', u: d.slug + '/', x: d.meta.summary },
  ...d.headings.map(h => ({ t: h.text, s: d.meta.title, u: `${d.slug}/#w-${headId(d, h)}`, x: h.lead.slice(0, 140) })),
]))
console.log(`${pages.length} pages written to ${out}`)
