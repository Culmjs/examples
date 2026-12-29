// Builds the Persian site (this folder) and its English twin (en/, written from i18n/en.json), then joins them in dist/.
// Each language is a Culm project of its own.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const en = join(root, 'en')
const ORIGIN = 'https://khaneh.example'
const at = (...p) => join(root, ...p)
const json = f => JSON.parse(readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, ''))
const put = (f, v) => (mkdirSync(dirname(f), { recursive: true }), writeFileSync(f, JSON.stringify(v, null, 2) + '\n'))
const { words } = json(at('i18n/en.json'))
const latin = s => s.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
const missing = new Set()

function say(s) {
  if (!/[\u0600-\u06ff]/.test(s)) return s
  if (Object.hasOwn(words, s)) return words[s]
  if (/^[۰-۹]+$/.test(s)) return latin(s)
  missing.add(s)
  return s
}
const TURN = { 'chevron-left': 'chevron-right', 'chevron-right': 'chevron-left' }
const enPath = p => (p === '/' ? '/en' : `/en${p}`)
/** Persian node to English node: words, page links, and the two things Culm leaves physical (chevrons and `move`). */
function turn(v, key) {
  if (typeof v === 'string') return key === 'page' || key === 'slug' ? enPath(v) : key === 'icon' ? (TURN[v] ?? v) : say(v)
  if (Array.isArray(v)) return v.map(x => turn(x, key))
  if (!v || typeof v !== 'object') return v
  // the Persian chart is written last month first, because Culm draws charts left to right on every page
  if (key === 'geometry' && v.type === 'chart') return { ...v, labels: v.labels.map(say).reverse(), series: v.series.map(s => ({ ...s, name: say(s.name), values: s.values.toReversed() })) }
  if (key === 'move') return { ...v, x: { ...v.x, n: v.x.n ? -v.x.n : 0 } }
  // a left-to-right run pulled to the right edge on the Persian page rests at the start on the English one
  if (v.props?.dir === 'ltr' && v.style?.base?.textAlign) v = { ...v, style: { ...v.style, base: { ...v.style.base, textAlign: 'start' } } }
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, turn(x, k)]))
}

const site = json(at('site.json'))
const pages = Object.fromEntries(site.pages.map(f => [f, json(at('pages', f))]))
rmSync(en, { recursive: true, force: true })
const e = turn({ header: site.header, footer: site.footer, labels: site.languages[0].labels })
const language = JSON.stringify(e.header).replace('"label":"English","link":{"url":"/en"}', '"label":"فارسی","link":{"url":"/"}')
// Latin needs less leading than Persian, whose dots and tails reach further
const tight = { display: 0.86, h1: 0.92, h2: 0.96, h3: 1.05, lead: 1.65, body: 1.7, small: 1.55 }
put(join(en, 'site.json'), {
  ...site,
  name: 'Khaneh',
  languages: [{ code: 'en', labels: e.labels }],
  styles: { ...site.styles, text: site.styles.text.map(t => ({ ...t, decl: { ...t.decl, lineHeight: tight[t.id] } })) },
  // the twin needs a page at "/"; this stub is not copied
  pages: [...site.pages, 'stub.json'],
  header: JSON.parse(language),
  footer: e.footer,
})
for (const [f, p] of Object.entries(pages)) put(join(en, 'pages', f), turn(p))
put(join(en, 'pages/stub.json'), { id: 'stub', title: 'Khaneh', slug: '/', on: true, inMenu: false, inFooter: false, icon: '', root: { id: 'stubroot', kind: 'column', children: [{ id: 'stubh', kind: 'text', props: { level: 'h1', runs: [{ text: 'Khaneh' }] } }] } })
for (const d of ['pieces', 'data']) for (const f of readdirSync(at(d))) put(join(en, d, f), turn(json(at(d, f))))
if (missing.size) {
  console.error(`i18n/en.json has no English for:\n${[...missing].join('\n')}`)
  process.exit(1)
}
for (const f of ['culm.json', 'culm.schema.json', 'assets', 'fonts']) cpSync(at(f), join(en, f), { recursive: true })

const culm = at('node_modules/.bin/culm')
for (const cwd of [root, en]) execFileSync(culm, ['build'], { cwd, stdio: 'inherit' })

cpSync(join(en, 'dist/en'), at('dist/en'), { recursive: true })
cpSync(join(en, 'dist/llms.txt'), at('dist/en/llms.txt'))
for (const f of existsSync(join(en, 'dist/_culm')) ? readdirSync(join(en, 'dist/_culm')) : [])
  if (!existsSync(at('dist/_culm', f))) cpSync(join(en, 'dist/_culm', f), at('dist/_culm', f))
  else if (readFileSync(at('dist/_culm', f), 'utf8') !== readFileSync(join(en, 'dist/_culm', f), 'utf8')) throw new Error(`_culm/${f} differs between the two languages`)
// one policy for both halves: every script hash of either
const headers = d => readFileSync(join(d, '_headers'), 'utf8')
const src = h => h.match(/script-src ([^;]*)/)[1].split(' ')
const all = [...new Set([...src(headers(at('dist'))), ...src(headers(join(en, 'dist')))])].join(' ')
writeFileSync(at('dist/_headers'), headers(at('dist')).replace(/script-src [^;]*/g, `script-src ${all}`))

// each page names its twin, and its language link goes there
for (const p of Object.values(pages)) {
  const there = { fa: p.slug, en: enPath(p.slug) }
  for (const [code, path] of Object.entries(there)) {
    const file = at('dist', path, 'index.html')
    const other = code === 'fa' ? 'en' : 'fa'
    const links = [['alternate" hreflang="fa', there.fa], ['alternate" hreflang="en', there.en], ['alternate" hreflang="x-default', there.fa], ['canonical', path]]
    let hits = 0
    const html = readFileSync(file, 'utf8')
      .replace('</title>', `</title>${links.map(([rel, h]) => `<link rel="${rel}" href="${ORIGIN}${h}">`).join('')}`)
      .replace(code === 'fa' ? / href="\/en">English</ : / href="\/">فارسی</, m => (hits++, ` href="${there[other]}" hreflang="${other}" lang="${other}"${m.slice(m.indexOf('>'))}`))
    if (hits !== 1) throw new Error(`${path}: no language link to turn`)
    writeFileSync(file, html)
  }
}
console.log(`Joined ${Object.keys(pages).length * 2} pages in dist/`)
