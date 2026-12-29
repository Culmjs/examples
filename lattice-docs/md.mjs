// The Markdown this site uses, as blocks. Run it directly for its self-check.
// shortcut: no nested lists, reference links, HTML or setext headings; add them when a page needs one
import assert from 'node:assert'
import { pathToFileURL } from 'node:url'

const slugOf = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Inline text as tokens: { text, code?, bold?, italic?, href? } */
export function inline(s) {
  const out = []
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)]+)\)/g
  let at = 0
  for (const m of s.matchAll(re)) {
    if (m.index > at) out.push({ text: s.slice(at, m.index) })
    if (m[1]) out.push({ text: m[1], code: true })
    else if (m[2]) out.push({ text: m[2], bold: true })
    else if (m[3]) out.push({ text: m[3], italic: true })
    else out.push({ text: m[4], href: m[5] })
    at = m.index + m[0].length
  }
  if (at < s.length) out.push({ text: s.slice(at) })
  return out
}
export const plain = s => inline(s).map(t => t.text).join('')

const KEYWORDS = /^(import|from|export|const|let|function|return|if|else|await|async|new|interface|extends|type|null|true|false|void)$/
/** A code line's text as tokens: { text, k?: 'key' | 'str' | 'com' | 'num' } */
export function highlight(code, lang) {
  const re = lang === 'bash'
    ? /(#.*$)|("[^"]*"|'[^']*')|(^\w+)|(\b\d+\b)/gm
    : /(\/\/.*$|\/\*[\s\S]*?\*\/)|('[^'\n]*'|"[^"\n]*"|`[^`]*`)|([A-Za-z_$][\w$]*)|(\b\d[\d_]*\b)/gm
  const out = []
  let at = 0
  const push = (text, k) => {
    const last = out.at(-1)
    if (last && last.k === k) last.text += text
    else if (text) out.push(k ? { text, k } : { text })
  }
  for (const m of code.matchAll(re)) {
    push(code.slice(at, m.index))
    push(m[0], m[1] ? 'com' : m[2] ? 'str' : m[3] ? (lang === 'bash' || KEYWORDS.test(m[3]) ? 'key' : undefined) : 'num')
    at = m.index + m[0].length
  }
  push(code.slice(at))
  return out
}

export function parse(src, errors = {}) {
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(src)
  const meta = Object.fromEntries(fm[1].split('\n').map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]))
  const lines = src.slice(fm[0].length).split('\n')
  const blocks = [], headings = []
  let i = 0
  const fence = () => {
    const [, lang, rest] = /^```(\w*)\s*(.*)$/.exec(lines[i++])
    const code = []
    while (!lines[i].startsWith('```')) code.push(lines[i++])
    i++
    return { type: 'code', lang, title: /title="([^"]+)"/.exec(rest)?.[1] ?? rest, code: code.join('\n') }
  }
  const cells = l => l.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'))
  while (i < lines.length) {
    const l = lines[i]
    let m
    if (!l.trim()) i++
    else if ((m = /^(#{2,3}) (.+)$/.exec(l))) {
      const text = plain(m[2])
      const h = { type: 'heading', level: m[1].length, text, slug: slugOf(text), n: headings.length + 1, lead: '' }
      headings.push(h); blocks.push(h); i++
    } else if (l.startsWith('```')) blocks.push(fence())
    else if (l === ':::tabs') {
      const tabs = []
      for (i++; lines[i] !== ':::'; ) lines[i].startsWith('```') ? tabs.push(fence()) : i++
      i++
      blocks.push({ type: 'tabs', tabs })
    } else if ((m = /^> \[!(\w+)\] (.+)$/.exec(l))) {
      const body = []
      for (i++; lines[i]?.startsWith('> '); i++) body.push(lines[i].slice(2))
      blocks.push({ type: 'callout', tone: m[1].toLowerCase(), title: m[2], text: body.join(' ') })
    } else if (l.startsWith('|')) {
      const rows = []
      for (; lines[i]?.startsWith('|'); i++) rows.push(cells(lines[i]))
      blocks.push({ type: 'table', head: rows[0], rows: rows.slice(2) })
    } else if ((m = /^(-|\d+\.) /.exec(l))) {
      const items = []
      for (; /^(-|\d+\.) /.test(lines[i] ?? ''); i++) items.push(lines[i].replace(/^(-|\d+\.) /, ''))
      blocks.push({ type: 'list', ordered: m[1] !== '-', items })
    } else if ((m = /^@errors (\w+)$/.exec(l))) {
      assert(errors[m[1]], `no table ${m[1]} in errors.json`)
      blocks.push({ type: 'table', ...errors[m[1]] }); i++
    } else {
      const text = []
      for (; lines[i]?.trim() && !/^(#|```|\||> |- |:::|@)/.test(lines[i]); i++) text.push(lines[i])
      assert(text.length, `cannot read the line: ${l}`)
      blocks.push({ type: 'p', text: text.join(' ') })
      const h = headings.at(-1)
      if (h && !h.lead) h.lead = plain(text.join(' '))
    }
  }
  return { meta, blocks, headings }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const r = parse('---\ntitle: A: b\n---\nHi `x|y` and [z](/q#r).\n\n## One two\nLead.\n\n| a | b |\n| --- | --- |\n| `c\\|d` | e |\n\n1. x\n2. y\n\n> [!NOTE] T\n> one\n> two\n\n```ts title="f.ts"\nconst a = 1 // c\n```\n')
  assert.equal(r.meta.title, 'A: b')
  assert.deepEqual(r.blocks.map(b => b.type), ['p', 'heading', 'p', 'table', 'list', 'callout', 'code'])
  assert.deepEqual(r.blocks[3].rows, [['`c|d`', 'e']])
  assert.equal(r.headings[0].slug, 'one-two'); assert.equal(r.headings[0].lead, 'Lead.')
  assert.equal(r.blocks[5].text, 'one two')
  assert.deepEqual(highlight(r.blocks[6].code, 'ts').map(t => t.k), ['key', undefined, 'num', undefined, 'com'])
  console.log('md ok')
}
