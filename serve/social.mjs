// The share picture of each example that runs live, serve/social/<name>.jpg (1200×630): the Culm logo, the example's name and its first screen.
// The pictures are committed. Run after an example changes its look, on a Mac (it uses `sips`), with a checkout of the culm.dev website, which holds the first screens:
//   CULM_CHROME=<headless Chrome> node serve/social.mjs <culm.dev>
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const site = resolve(process.argv[2] ?? ''), chrome = process.env.CULM_CHROME, to = join(import.meta.dirname, 'social')
if (!process.argv[2] || !chrome) throw Error('usage: CULM_CHROME=<headless Chrome> node serve/social.mjs <culm.dev>')
const at = file => pathToFileURL(join(site, file)).href
const RTL = new Set(['dar-alkhatt', 'khaneh-yazd', 'lev-cinematheque']) // these keep the right side of their first screen

const card = ({ name, title }) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url("${at('fonts/archivo/400-800.woff2')}");font-weight:400 800}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:#262626;color:#FFF9DF;font-family:Archivo}
main{position:absolute;inset:0 760px 0 0;padding:56px 32px 56px 56px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start}
img{width:200px;margin:-9px 0 0 -9px}
h1{font-size:${Math.min(64, Math.floor(620 / Math.max(...title.split(' ').map(w => w.length))))}px;line-height:1;font-weight:800;letter-spacing:-.03em}
h1 b{display:block;margin-top:18px;color:#FF9400;font-size:30px;line-height:1.15;letter-spacing:-.01em;font-weight:700}
p{font:500 22px ui-monospace,Menlo,monospace}
i{position:absolute;right:0;top:0;width:760px;height:630px;border-left:6px solid #FF9400;background:url("${at(`assets/examples/${name}.webp`)}") ${RTL.has(name) ? 'right' : 'left'} top/auto 630px}
</style><main><img src="${at('assets/culm-logo-reverse.svg')}"><h1>${title}<b>An example<br>built with Culm</b></h1><p>culm.dev/examples</p></main><i></i>`

mkdirSync(to, { recursive: true })
const dir = mkdtempSync(join(tmpdir(), 'culm-social-')), live = JSON.parse(readFileSync(join(site, 'scripts/examples.json'))).filter(e => e.live)
for (const e of live) {
  const html = join(dir, e.name + '.html'), png = join(dir, e.name + '.png')
  writeFileSync(html, card(e))
  execFileSync(chrome, ['--allow-file-access-from-files', '--hide-scrollbars', '--window-size=1200,630', '--virtual-time-budget=3000', '--screenshot=' + png, pathToFileURL(html).href], { stdio: 'ignore' })
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', join(to, e.name + '.jpg')], { stdio: 'ignore' })
}
rmSync(dir, { recursive: true })
console.log(`Wrote ${live.length} share pictures to serve/social`)
