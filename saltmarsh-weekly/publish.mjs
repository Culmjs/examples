// Runs after `culm build` and adds descriptions, canonical links, social cards,
// structured data, lazy and phone-sized pictures, feed.xml, sitemap.xml, robots.txt and 404.html.
import assert from 'node:assert'
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const SITE = process.env.SITE_URL ?? 'https://saltmarsh.example'
const out = new URL('./dist/', import.meta.url)
const read = f => readFileSync(new URL(f, out), 'utf8')
const { rows } = JSON.parse(readFileSync(new URL('./data/articles.json', import.meta.url), 'utf8').replace(/^\/\/.*\n/, ''))
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The pixel width in a JPEG's frame header. */
function widthOf(file) {
  const b = readFileSync(new URL(file, out))
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2))
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return b.readUInt16BE(i + 7)
  throw new Error(`${file} is not a JPEG`)
}

let first
function picture(tag, src) {
  const small = src.replace('/assets/', '/assets/small/')
  const set = existsSync(new URL(small.slice(1), out)) ? ` srcset="${small} 800w, ${src} ${widthOf(src.slice(1))}w" sizes="(max-width: 600px) 100vw, 70vw"` : ''
  const load = first ? ' fetchpriority="high"' : ' loading="lazy"'
  first = false
  return tag.replace('<img', `<img${load}${set}`)
}

const pages = ['', ...readdirSync(out, { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(new URL(`${d.name}/index.html`, out))).map(d => d.name)]
for (const name of pages) {
  const file = name ? `${name}/index.html` : 'index.html'
  const url = `${SITE}/${name && name + '/'}`
  const row = rows.find(r => r.href === `/${name}`)
  let html = read(file)
  assert(!html.includes('rel="canonical"'), 'dist is already published: run culm build first')
  const title = row?.title ?? html.match(/<title>(.*?)<\/title>/)[1]
  const main = html.slice(html.indexOf('<main'))
  const about = row?.dek ?? [...main.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(m => m[1].replace(/<[^>]+>/g, '')).find(t => t.length > 40) ?? ''
  const description = row ? esc(about) : about
  const image = SITE + (row?.img ?? '/assets/wall.jpg')
  const ld = row
    ? { '@context': 'https://schema.org', '@type': row.section === 'Tidewater' ? 'NewsArticle' : 'Article', headline: row.title, description: row.dek, datePublished: row.date, articleSection: row.section, image, mainEntityOfPage: url, author: { '@type': 'Person', name: row.author }, publisher: { '@type': 'Organization', name: 'Saltmarsh' } }
    : name === '' && { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Saltmarsh', url }
  const meta = (key, content, attr = 'property') => `<meta ${attr}="${key}" content="${content}">`
  const head = [
    meta('description', description, 'name'),
    `<link rel="canonical" href="${url}">`,
    `<link rel="alternate" type="application/rss+xml" title="Saltmarsh" href="/feed.xml">`,
    meta('og:type', row ? 'article' : 'website'), meta('og:title', row ? esc(title) : title), meta('og:description', description), meta('og:url', url), meta('og:image', image),
    row && meta('og:image:alt', esc(row.alt)), row && meta('article:published_time', row.date), meta('twitter:card', 'summary_large_image', 'name'),
    ld && `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('')
  first = true
  html = html.replace('</head>', () => head + '</head>').replace(/<img [^>]*src="(\/assets\/[^"]+\.jpg)"[^>]*>/g, picture)
  writeFileSync(new URL(file, out), html)
}

const news = [...rows].sort((a, b) => b.date.localeCompare(a.date))
writeFileSync(new URL('feed.xml', out), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Saltmarsh</title><link>${SITE}/</link><description>A weekly about coasts and the people who live on them</description><language>en-GB</language>
${news.map(r => `<item><title>${esc(r.title)}</title><link>${SITE}${r.href}/</link><guid>${SITE}${r.href}/</guid><category>${r.section}</category><pubDate>${new Date(r.date).toUTCString()}</pubDate><description>${esc(r.dek)}</description></item>`).join('\n')}
</channel></rss>\n`)
writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter(p => p !== 'not-found').map(p => `<url><loc>${SITE}/${p && p + '/'}</loc>${(d => (d ? `<lastmod>${d}</lastmod>` : ''))(rows.find(r => r.href === `/${p}`)?.date)}</url>`).join('\n')}
</urlset>\n`)
writeFileSync(new URL('robots.txt', out), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
writeFileSync(new URL('404.html', out), read('not-found/index.html').replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">'))
rmSync(new URL('not-found/', out), { recursive: true })
for (const r of rows) assert(pages.includes(r.href.slice(1)), `data/articles.json lists ${r.href}, which has no page`)
console.log(`Published ${pages.length} pages, ${rows.length} stories in feed.xml and sitemap.xml`)
