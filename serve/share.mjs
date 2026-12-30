// Gives the pages of a built example a share picture, a title and a line of text for links in social networks. A page that names a picture of its own keeps its tags.
// build.mjs runs it on what it writes. Run it alone on a folder build.mjs wrote before:  node serve/share.mjs <out> [https://culmjs.github.io/examples]
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

// | [`name`](./name) | **Title**. What it is. | … in the README
const LIST = Object.fromEntries([...readFileSync(join(import.meta.dirname, '../README.md'), 'utf8').matchAll(/^\| \[`([\w-]+)`\]\([^)]*\) \| \*\*(.+?)\*\*\.? ([^|]+?) \|/gm)].map(([, name, title, text]) => [name, { title, text }]))
const attr = text => text.replace(/&(?!#?\w+;)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function share(dir, name, address) {
  const picture = join(import.meta.dirname, 'social', name + '.jpg'), about = LIST[name]
  if (!existsSync(picture) || !about) throw Error(`${name}: it needs serve/social/${name}.jpg (serve/social.mjs makes it) and a row in README.md`)
  let used = false
  for (const f of readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.html'))) {
    const page = readFileSync(join(dir, f), 'utf8'), head = page.slice(0, page.indexOf('</head>')), has = key => head.includes(`"${key}"`)
    if (has('og:image') || !page.includes('</head>')) continue
    const title = /<title>([^<]*)/.exec(head)?.[1] || about.title, own = /<meta name="description" content="([^"]*)"/.exec(head)?.[1]
    const tags = { 'og:type': 'website', 'og:title': title, 'og:description': own ?? about.text + ' An example built with Culm.', 'og:image': `${address}/share.jpg`, 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': `The first screen of ${about.title}, an example built with Culm` }
    const text = Object.entries(tags).filter(([key]) => !has(key)).map(([key, value]) => `<meta property="${key}" content="${attr(value)}">`).join('') + (has('twitter:card') ? '' : '<meta name="twitter:card" content="summary_large_image">')
    writeFileSync(join(dir, f), page.replace('</head>', () => text + '</head>'))
    used = true
  }
  if (used) cpSync(picture, join(dir, 'share.jpg'))
}

if (import.meta.main) {
  const out = resolve(process.argv[2]), root = process.argv[3] ?? 'https://culmjs.github.io/examples'
  for (const name of readdirSync(out).filter(n => existsSync(join(out, n, 'index.html')))) share(join(out, name), name, `${root}/${name}`)
}
