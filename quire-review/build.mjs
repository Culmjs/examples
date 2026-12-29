// node build.mjs: builds the English edition (this folder) and the Persian one (fa/), and joins them in dist/.
// Each edition is a Culm project of its own.
import { execFileSync } from 'node:child_process'
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
process.chdir(import.meta.dirname)
const t = {}
for (const d of ['.', 'fa']) { const s = performance.now(); console.log(execFileSync('node', [`${import.meta.dirname}/node_modules/@culmjs/tools/${JSON.parse(readFileSync('node_modules/@culmjs/tools/package.json')).bin.culm}`, 'build'], { cwd: d, encoding: 'utf8' }).trim()); t[d] = Math.round(performance.now() - s) }
rmSync('dist', { recursive: true, force: true })
cpSync('.out', 'dist', { recursive: true })
// its gateway page at / and its own lists stay behind
for (const d of ['fa', '_fonts', 'assets', '_culm']) cpSync(`fa/.out/${d}`, `dist/${d}`, { recursive: true })
const read = f => readFileSync(f, 'utf8')
// one policy: two `/*` policies on one answer would both apply, so the script hashes of both editions go in one line
const [en, fa] = ['.out/_headers', 'fa/.out/_headers'].map(read)
const hashes = s => new Set(s.match(/'sha256-[^']+'/g))
const all = [...hashes(en).union(hashes(fa))].join(' ')
writeFileSync('dist/_headers', en.replace(/script-src [^;]+/, `script-src ${all}`) + fa.slice(fa.indexOf('\n/fa/') + 1))
writeFileSync('dist/llms.txt', read('.out/llms.txt').trimEnd() + '\n\n## فارسی\n\n' + read('fa/.out/llms.txt').split('\n').filter(l => l.includes('](/fa')).join('\n') + '\n')
// hreflang and the share card: `head` takes neither a link nor a meta property
const pairs = [['/', '/fa'], ['/articles/what-the-margin-knows', '/fa/hashieh'], ['/about', '/fa/darbareh']]
const file = p => `dist${p === '/' ? '' : p}/index.html`
const ORIGIN = 'https://quire.example'
for (const pair of pairs) for (const p of pair) {
  const alt = pair.map((q, i) => `<link rel="alternate" hreflang="${i ? 'fa' : 'en'}" href="${ORIGIN}${q}">`).join('')
  writeFileSync(file(p), read(file(p)).replace('</title>', `</title>${alt}<meta property="og:image" content="${ORIGIN}/assets/og.png">`))
}
console.log(`dist/ joined; build ms: en ${t['.']}, fa ${t.fa}`)
