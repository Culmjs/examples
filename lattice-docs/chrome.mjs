// Every Culm node the site is made of: the shared pieces, the page shells, and one function per Markdown block.
import { inline, highlight } from './md.mjs'

const px = n => ({ n, unit: 'px' })
const c = style => ({ style })
const SANS = 'up:ibm-plex-sans', MONO = 'up:ibm-plex-mono'
const line = { width: 1, color: c('line') }
const node = (kind, base, props, children, { props: more, ...rest } = {}) => ({ kind, ...((props || more) && { props: { ...props, ...more } }), ...rest, style: { base, ...rest.style }, ...(children && { children }) })
const col = (base, children, rest) => node('column', base, undefined, children, rest)
const row = (base, children, rest) => node('row', base, undefined, children, rest)
const text = (level, runs, base = {}, rest) => node('text', base, { level, runs: typeof runs === 'string' ? [{ text: runs }] : runs }, undefined, rest)
const clean = o => JSON.parse(JSON.stringify(o))

const runs = (s, L) => inline(s).map(t => ({
  text: t.text,
  ...(t.href && { link: L(t.href) }),
  ...((t.code || t.bold || t.italic) && { style: { ...(t.code && { font: MONO, size: 14, bg: c('soft'), radius: 4 }), ...(t.bold && { weight: 600 }), ...(t.italic && { italic: true }) } }),
}))
// a code run takes only #rrggbb and its dark twin: a site colour is dropped without a word
const hex = (color, dark) => ({ style: { color }, dark })
const TOKEN = { key: hex('#1d4ed8', '#86a8ff'), str: hex('#0b6352', '#7fd0b8'), com: hex('#535d6e', '#a0a9b8'), num: hex('#0b6352', '#7fd0b8') }
const codeRuns = (code, lang) => highlight(code, lang).map(t => ({ text: t.text, ...TOKEN[t.k] }))
const pre = (code, lang) => text('code', codeRuns(code, lang), { font: MONO, size: 14, lineHeight: 1.65, padding: [14, 16, 14, 16], bg: c('soft'), radius: 0, overflow: 'scroll-x' })
const LANG = { ts: 'TypeScript', bash: 'Terminal', json: 'JSON' }
const codeBlock = b => ({ use: '../pieces/code-block.json', file: b.title || LANG[b.lang] || 'Code', children: [pre(b.code, b.lang)] })

/** One Markdown block as nodes. */
export function block(b, { L, headId, id }) {
  if (b.type === 'p') return text('p', runs(b.text, L), {}, { props: { textStyle: 'body' } })
  if (b.type === 'code') return codeBlock(b)
  if (b.type === 'heading') return {
    ...text(b.level === 2 ? 'h2' : 'h3', b.text, { margin: [b.level === 2 ? 28 : 12, 0, 0, 0] }, { props: { textStyle: b.level === 2 ? 'h2' : 'h3' } }),
    id: headId(b),
  }
  if (b.type === 'list') return node('list', { gap: 8, padding: [0, 0, 0, 22], size: 17, lineHeight: 1.65 }, { marker: b.ordered ? 'decimal' : 'disc' }, b.items.map(t => node('box', {}, undefined, [text('p', runs(t, L), {}, { props: { textStyle: 'body' } })])))
  if (b.type === 'callout') return { use: '../pieces/callout.json', tone: b.tone, title: b.title, children: [text('p', runs(b.text, L), {}, { props: { textStyle: 'body' } })] }
  if (b.type === 'table') {
    const cell = (s, head) => node('table-cell', { padding: [10, 16, 10, 0], borderBottom: line }, undefined, [text('p', runs(s, L), head ? { size: 13, weight: 600, color: c('muted'), textAlign: 'start' } : { size: 15, lineHeight: 1.5 })])
    return col({ overflow: 'scroll-x', width: 'fill' }, [node('table', { width: 'fill', minWidth: px(b.head.length > 3 ? 620 : 480) }, { header: true }, [b.head, ...b.rows].map((r, i) => node('table-row', {}, undefined, r.map(s => cell(s, !i)))))])
  }
  if (b.type === 'tabs') {
    const s = `${id}pm`
    return {
      ...col({ border: line, radius: 8, overflow: 'clip' }, [
        row({ gap: 4, padding: [6, 8, 6, 8], borderBottom: line }, b.tabs.map(t => ({
          ...node('button', { ...QUIET, size: 13, padding: [6, 12, 6, 12], minHeight: px(32) }, { label: t.title, tabs: 'tab' }, undefined, { style: { phone: { minHeight: px(44) }, when: [{ state: 'pm', is: t.title, decl: { color: 'brand', bg: c('brandsoft') } }] } }),
          on: [{ on: 'click', do: { set: 'pm', to: t.title } }],
        })), { props: { tabs: 'list' } }),
        ...b.tabs.map(t => col({ hidden: true }, [pre(t.code, t.lang)], { props: { tabs: 'panel' }, style: { when: [{ state: 'pm', is: t.title, decl: { hidden: false } }] } })),
      ]),
      id: s, state: [{ name: 'pm', values: b.tabs.map(t => t.title), initial: b.tabs[0].title }],
    }
  }
  throw new Error(`no node for ${b.type}`)
}

const QUIET = { bg: c('clear'), color: c('muted'), border: { width: 0, color: c('line') }, radius: 6, font: SANS, weight: 500, shadow: undefined }
const iconButton = (icon, label, rest) => node('button', { ...QUIET, padding: 0, width: px(40), height: px(40), justify: 'center', iconSize: 18 }, { label, icon, iconOnly: true }, undefined, { ...rest, style: { hover: { bg: c('soft'), color: 'ink' }, phone: { width: px(44), height: px(44) } } })

const SHELL = { width: 'fill', maxWidth: px(1240), padding: [0, 24, 0, 24] }

/** A documentation page: sidebar, content, on-this-page list. */
export function doc({ d, body, nav, kicker, headId, prev, next }) {
  const group = d.section && `g${d.section.id}`
  const toc = d.headings.filter(h => h.level === 2)
  const pager = (prev || next) && {
    use: '../pieces/pager.json', ends: prev && next ? 'both' : prev ? 'last' : 'first',
    ...(prev && { prevlabel: prev.meta.title, prevto: { page: prev.slug } }), ...(next && { nextlabel: next.meta.title, nextto: { page: next.slug } }),
  }
  return clean(col({ align: 'center' }, [
    row({ ...SHELL, gap: 48, align: 'start' }, [
      { use: '../pieces/sidebar.json', slot: {}, overrides: { ...(d.section && { [`i${d.id}.t`]: { props: { current: true } }, [group]: { props: { open: true } } }) } },
      col({ gap: 40, padding: [40, 0, 72, 0], maxWidth: px(720), minWidth: px(0) }, [
        { use: '../pieces/page-head.json', kicker, title: d.meta.title, summary: d.meta.summary },
        col({ gap: 18 }, body),
        ...(pager ? [pager] : []),
      ], { slot: { grow: 1, basis: px(0) } , style: { tablet: { maxWidth: 'none' }, phone: { padding: [20, 0, 56, 0], width: 'fill' } } }),
      {
        use: '../pieces/toc.json', overrides: { t: { hide: { tablet: true, phone: true } } },
        children: toc.map(h => node('button', { ...QUIET, size: 14, justify: 'start', textAlign: 'start', padding: [5, 12, 5, 12], minHeight: px(28), radius: 0, borderLeft: { width: 2, color: c('line') } }, { label: h.text, link: { url: `#${headId(h)}` } }, undefined, { style: { hover: { color: 'ink', borderLeft: { width: 2, color: 'brand' } } } })),
      },
    ], { style: { tablet: { gap: 36 }, md: { gap: 24, padding: [0, 16, 0, 16] }, phone: { direction: 'column', gap: 0 } } }),
  ]))
}

const cta = (label, link, primary) => node('button', { padding: [12, 20, 12, 20], radius: 6, size: 16, weight: 600, font: SANS, bg: primary ? 'brand' : c('clear'), color: primary ? c('onbrand') : 'ink', border: { width: 1, color: primary ? 'brand' : c('edge') } }, { label, link }, undefined, { style: { hover: primary ? { opacity: 0.9 } : { bg: c('soft') } } })

/** The states of a small document, drawn as the lattice the library is named after. */
const latticeShape = () => {
  const nodes = [[200, 40, 'a b c', true], [90, 120, 'a b'], [200, 120, 'a c'], [310, 120, 'b c'], [90, 210, 'a'], [200, 210, 'b'], [310, 210, 'c'], [200, 290, 'empty']]
  const edges = [[7, 4], [7, 5], [7, 6], [4, 1], [4, 2], [5, 1], [5, 3], [6, 2], [6, 3], [1, 0], [2, 0], [3, 0]]
  return {
    kind: 'shape', style: { base: { width: 'fill', maxWidth: px(440) } },
    props: {
      label: 'States a, b and c join in pairs until one state holds all three',
      geometry: { type: 'scene', view: [400, 320] },
      marks: [
        ...edges.map(([a, b]) => ({ line: [nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1]], stroke: b === 0 ? { color: 'brand', width: 2 } : { color: c('edge'), width: 1.5 } })),
        ...nodes.map(([x, y, , on]) => ({ circle: [x, y, on ? 9 : 6], fill: on ? 'brand' : 'bg', stroke: { color: on ? 'brand' : 'ink', width: 2 } })),
        ...nodes.map(([x, y, label, on]) => ({ label, at: [x + 16, y + 5], fill: on ? 'brand' : 'ink' })),
      ],
    },
  }
}

const SAMPLE = `const a = createDoc(notes)
const b = createDoc(notes)

a.change(d => d.tags.add('draft'))
b.change(d => d.tags.add('urgent'))

a.merge(b)
b.merge(a)

a.read().tags // ['draft', 'urgent']
b.read().tags // ['draft', 'urgent']`

const band = (children, base = {}, rest) => col({ width: 'fill', align: 'center', ...base }, [col(SHELL, children, { style: { md: { padding: [0, 16, 0, 16] } } })], rest)

export function home(L) {
  const facts = [['14.2 kB', 'min + gzip, with no dependencies'], ['0', 'merge conflicts to resolve in code'], ['50 ms', 'between presence updates'], ['MIT', 'licensed, client and relay']]
  const cards = [
    ['Edits never wait', 'A change is written to memory and to the device first. The network carries it when it can.', '/guides/offline-first', 'Offline first'],
    ['Every replica agrees', 'Merge is commutative, associative and idempotent, so late and repeated messages do no harm.', '/start/concepts', 'Core concepts'],
    ['You choose the collision', 'Text keeps both edits. A register keeps the last. A counter adds. You pick one for each field.', '/guides/modelling-data', 'Modelling data'],
    ['Losing values stay readable', 'When a register has to choose, the other value is kept and one call returns it.', '/guides/conflicts', 'Working with conflicts'],
    ['People can see each other', 'Names, colours and cursors travel beside the document and are never stored in it.', '/guides/presence', 'Presence and cursors'],
    ['The relay decides who writes', 'Authorize a whole document or single fields, in one function on your own server.', '/guides/access-control', 'Access control'],
  ]
  return clean(col({ gap: 0 }, [
    band([row({ gap: 56, align: 'center', justify: 'between' }, [
      col({ gap: 22, align: 'start', maxWidth: px(600) }, [
        text('h1', 'Two people edit. Both edits survive.', { fluidSize: { min: 38, max: 60 }, lineHeight: 1.05, letterSpacing: -0.03, balance: true }, { props: { textStyle: 'h1' } }),
        text('p', 'Lattice is an open-source sync library for apps that work offline and are edited by more than one person. It keeps a full copy on every device and merges them without asking you to resolve anything.', {}, { props: { textStyle: 'lead' } }),
        row({ gap: 12, wrap: true }, [cta('Start with the quickstart', L('/start/quickstart'), true), cta('Read the API', L('/api/document'))], { style: { sm: { direction: 'column', align: 'stretch' } } }),
      ], { slot: { grow: 1, basis: px(0) } }),
      latticeShape(),
    ], { style: { md: { direction: 'column', gap: 24, align: 'start' } } })], { padding: [72, 0, 72, 0] }, { style: { md: { padding: [40, 0, 40, 0] } } }),
    band([row({ gap: 56, align: 'start' }, [
      col({ gap: 14, maxWidth: px(440) }, [
        text('h2', 'Merge is one line', {}, { props: { textStyle: 'h2' } }),
        text('p', 'Change two copies in any order, on any device, for as long as you like. Merge them once or a hundred times. The result is the same.', {}, { props: { textStyle: 'body' } }),
        text('p', [{ text: 'See how the order is chosen', link: L('/guides/conflicts#how-the-winner-is-chosen') }], {}, { props: { textStyle: 'body' } }),
      ], { slot: { grow: 1, basis: px(0) } }),
      col({ minWidth: px(0) }, [codeBlock({ title: 'merge.ts', lang: 'ts', code: SAMPLE })], { slot: { grow: 1, basis: px(0) }, style: { md: { width: 'fill' } } }),
    ], { style: { md: { direction: 'column', gap: 24 } } })], { padding: [64, 0, 64, 0], borderTop: line }),
    band([
      text('h2', 'Built for the bad connection', {}, { props: { textStyle: 'h2' } }),
      col({ queryWidth: true, margin: [28, 0, 0, 0] }, [node('grid', { columns: [{ fr: 1 }], gap: 0, borderTop: line }, undefined, cards.map(([t, b, href, to]) => col({ gap: 6, padding: [20, 24, 20, 0], borderBottom: line }, [
        text('h3', t, {}, { props: { textStyle: 'h3' } }),
        text('p', b, { color: c('muted') }, { props: { textStyle: 'body' } }),
        text('p', [{ text: to, link: L(href) }], { size: 15 }),
      ])), { style: { atWidth: [{ min: 600, decl: { columns: [{ fr: 1 }, { fr: 1 }] } }, { min: 960, decl: { columns: [{ fr: 1 }, { fr: 1 }, { fr: 1 }] } }] } })]),
    ], { padding: [64, 0, 64, 0], borderTop: line }),
    band([node('grid', { gap: 24 }, { cols: 4, tabletCols: 2, phoneCols: 2 }, facts.map(([n, t]) => col({ gap: 2 }, [text('p', n, { size: 28, weight: 600, letterSpacing: -0.02 }), text('p', t, { size: 15, color: c('muted') })])))], { padding: [48, 0, 48, 0], bg: c('soft'), borderTop: line }),
  ]))
}

export const notFound = () => clean(band([col({ gap: 16 }, [
  text('p', '404', { font: MONO, size: 15, color: 'brand' }),
  text('h1', 'No page at this address', { balance: true }, { props: { textStyle: 'h1' } }),
  text('p', 'The page may have moved between versions. Search the docs from the bar above, or start from one of these.', { maxWidth: px(560) }, { props: { textStyle: 'lead' } }),
  row({ gap: 12, wrap: true, margin: [8, 0, 0, 0] }, [cta('Quickstart', { page: '/start/quickstart' }, true), cta('API reference', { page: '/api/document' }), cta('Changelog', { page: '/changelog' })]),
])], { padding: [96, 0, 120, 0] }))

/** The shared pieces, by file name. */
export function pieces(nav) {
  return clean({
    // the button a sidebar entry is; its own piece, so a page marks one entry through a nested override
    'nav-item.json': {
      id: 'navitem', name: 'Sidebar entry',
      settings: [{ key: 'label', label: 'Label', type: 'text', part: 't', field: 'label', default: 'Page' }, { key: 'to', label: 'Page', type: 'link', part: 't', field: 'link', default: { page: '/' } }],
      root: { id: 't', ...node('button', { ...QUIET, size: 15, justify: 'start', textAlign: 'start', padding: [6, 12, 6, 12], width: 'fill', minHeight: px(32) }, { label: 'Page', link: { page: '/' } }, undefined, { style: { hover: { color: 'ink', bg: c('soft') }, current: { color: 'brand', bg: c('brandsoft'), weight: 600 }, phone: { minHeight: px(44) } } }) },
    },
    'sidebar.json': {
      id: 'sidebar', name: 'Sidebar',
      root: {
        id: 'side', ...row({ width: px(232), position: 'sticky', inset: { top: px(57) }, padding: [40, 0, 40, 0], maxHeight: { n: 92, unit: 'vh' }, overflow: 'scroll-y', scrollbar: 'thin' }, [{
          id: 'fold', ...node('details', { width: 'fill', size: 14, color: c('muted'), summary: { padding: [0, 12, 10, 12] } }, { summary: 'Documentation', foldOn: 'phone', marker: 'chevron-end' }, [
            col({ gap: 12 }, nav.map(s => ({
              id: `g${s.id}`, ...node('details', { transition: { what: 'all', ms: 200, ease: 'smooth', opening: true }, summary: { padding: [6, 12, 6, 12], radius: 6 }, size: 15, weight: 600, color: 'ink' }, { summary: s.title, marker: 'none', summaryIcon: { name: 'chevron-down', size: 16, color: c('muted'), turn: true }, markerMs: 200 }, [
                col({ gap: 2, padding: [4, 0, 4, 0] }, s.docs.map(d => ({ use: './nav-item.json', id: `i${d.id}`, label: d.meta.nav || d.meta.title, to: { page: d.slug } }))),
              ], { style: { hover: { summary: { bg: c('soft') } } } }),
            })), { props: { keys: 'arrows' } }),
          ], { style: { phone: { summary: { padding: [12, 0, 12, 0] } } } }),
        }], { props: { as: 'nav' }, style: { md: { width: px(200) }, phone: { width: 'fill', position: 'relative', inset: { top: px(0) }, padding: 0, maxHeight: 'none', overflow: 'visible', borderBottom: line } } }),
      },
    },
    'toc.json': {
      id: 'toc', name: 'On this page',
      settings: [{ key: 'links', label: 'Links', type: 'slot', part: 'links' }],
      root: { id: 't', ...col({ width: px(200), gap: 10, position: 'sticky', inset: { top: px(57) }, padding: [44, 0, 40, 0] }, [
        { id: 'label', ...text('p', 'On this page', { size: 13, weight: 600 }) },
        { id: 'links', ...col({}, []) },
      ]) },
    },
    'page-head.json': {
      id: 'pagehead', name: 'Page heading',
      settings: [
        { key: 'kicker', label: 'Section', type: 'text', part: 'k', field: 'text', default: 'Guide' },
        { key: 'title', label: 'Title', type: 'text', part: 'h', field: 'text', default: 'Title' },
        { key: 'summary', label: 'Summary', type: 'text', part: 's', field: 'text', default: 'Summary' },
      ],
      root: { id: 'box', ...col({ gap: 10 }, [
        { id: 'k', ...text('p', 'Guide', { size: 14, weight: 500, color: 'brand' }) },
        { id: 'h', ...text('h1', 'Title', { balance: true }, { props: { textStyle: 'h1' } }) },
        { id: 's', ...text('p', 'Summary', {}, { props: { textStyle: 'lead' } }) },
      ]) },
    },
    'callout.json': {
      id: 'callout', name: 'Callout',
      settings: [
        { key: 'tone', label: 'Tone', type: 'choice', options: ['note', 'warning', 'tip'], default: 'note' },
        { key: 'title', label: 'Title', type: 'text', part: 'title', field: 'text', default: 'Note' },
        { key: 'body', label: 'Body', type: 'slot', part: 'body' },
      ],
      variants: [
        { when: { tone: 'warning' }, patch: { box: { style: { base: { bg: c('warnsoft') } } }, mark: { props: { name: 'alert-circle' }, style: { base: { color: c('warn') } } } } },
        { when: { tone: 'tip' }, patch: { box: { style: { base: { bg: c('goodsoft') } } }, mark: { props: { name: 'check' }, style: { base: { color: c('good') } } } } },
      ],
      root: { id: 'box', ...row({ gap: 12, align: 'start', padding: [16, 18, 16, 16], radius: 8, bg: c('brandsoft') }, [
        { id: 'mark', ...node('icon', { size: 20, color: 'brand', margin: [2, 0, 0, 0] }, { name: 'info' }) },
        { id: 'words', ...col({ gap: 4, minWidth: px(0) }, [
          { id: 'title', ...text('p', 'Note', { size: 16, weight: 600 }) },
          { id: 'body', ...col({ gap: 8 }, []) },
        ], { slot: { grow: 1, basis: px(0) } }) },
      ]) },
    },
    'code-block.json': {
      id: 'codeblock', name: 'Code block',
      settings: [{ key: 'file', label: 'File name', type: 'text', part: 'file', field: 'text', default: 'Code' }, { key: 'code', label: 'Code', type: 'slot', part: 'code' }],
      root: { id: 'box', ...col({ border: line, radius: 8, overflow: 'clip', width: 'fill' }, [
        { id: 'bar', ...row({ justify: 'between', align: 'center', padding: [4, 6, 4, 16], borderBottom: line }, [
          { id: 'file', ...text('p', 'Code', { font: MONO, size: 13, color: c('muted') }) },
          { id: 'copy', ...node('button', { ...QUIET, size: 13, padding: [6, 10, 6, 10], minHeight: px(32), gap: 6, iconSize: 14 }, { label: 'Copy', done: 'Copied', icon: 'copy' }, undefined, { style: { hover: { color: 'ink', bg: c('soft') }, phone: { minHeight: px(44) } } }), on: [{ on: 'click', do: { copy: 'code' } }] },
        ]) },
        { id: 'code', ...col({}, []) },
      ]) },
    },
    'pager.json': {
      id: 'pager', name: 'Previous and next',
      settings: [
        { key: 'ends', label: 'Which links', type: 'choice', options: ['both', 'first', 'last'], default: 'both' },
        { key: 'prevlabel', label: 'Previous title', type: 'text', part: 'pt', field: 'text', default: 'Previous' },
        { key: 'prevto', label: 'Previous page', type: 'link', part: 'prev', field: 'link', default: { page: '/' } },
        { key: 'nextlabel', label: 'Next title', type: 'text', part: 'nt', field: 'text', default: 'Next' },
        { key: 'nextto', label: 'Next page', type: 'link', part: 'next', field: 'link', default: { page: '/' } },
      ],
      variants: [
        { when: { ends: 'first' }, patch: { prev: { hide: { desktop: true, tablet: true, phone: true } } } },
        { when: { ends: 'last' }, patch: { next: { hide: { desktop: true, tablet: true, phone: true } } } },
      ],
      root: { id: 'box', ...col({ queryWidth: true, borderTop: line, padding: [24, 0, 0, 0] }, [{ id: 'pair', ...col({ gap: 12 }, [['prev', 'pt', 'Previous', 'start'], ['next', 'nt', 'Next', 'end']].map(([id, t, word, align]) => ({
        id, ...col({ gap: 2, align, padding: [14, 16, 14, 16], border: line, radius: 8 }, [text('p', word, { size: 13, color: c('muted') }), { id: t, ...text('p', word, { size: 16, weight: 600, color: 'brand' }) }], { props: { link: { page: '/' } }, slot: { grow: 1, basis: px(0) }, style: { hover: { bg: c('soft') } } }),
      })), { style: { atWidth: [{ min: 480, decl: { direction: 'row' } }] } }) }]) },
    },
  })
}

const VERSIONS = [['3.2', 'Current', { page: '/' }], ['2.4', 'Security fixes until June 2027', { url: 'https://v2.lattice.example' }], ['4.0 beta', 'Preview', { url: 'https://next.lattice.example' }]]

/** site.json: the look, the header and the footer. */
export function site(pages) {
  const color = (id, name, value, darkValue) => ({ id, name, value, darkValue })
  const style = (id, name, decl) => ({ id, name, decl })
  return clean({
    $schema: './culm.schema.json', schemaVersion: 2, name: 'Lattice', centreMaxWidth: true, navigation: 'swap', cache: 600,
    look: { id: 'lattice', name: 'Lattice', family: 'Reference', brand: '#1d4ed8', ink: '#14171f', bg: '#ffffff', headingFont: SANS, bodyFont: SANS, labelFont: MONO, corners: 6, dark: 'auto', darkBg: '#0f1217', darkInk: '#e7eaf0', darkBrand: '#86a8ff' },
    styles: {
      colors: [
        color('ink', 'Ink', '#14171f', '#e7eaf0'), color('canvas', 'Canvas', '#ffffff', '#0f1217'), color('brand', 'Blue', '#1d4ed8', '#86a8ff'), color('onbrand', 'On blue', '#ffffff', '#0f1217'),
        color('muted', 'Muted', '#535d6e', '#a0a9b8'), color('line', 'Line', '#e1e5ec', '#282e39'), color('edge', 'Edge', '#8a93a3', '#6b7484'), color('soft', 'Soft', '#f5f7fa', '#171b22'), color('clear', 'Clear', '#ffffff00', '#0f121700'),
        color('brandsoft', 'Blue tint', '#edf2ff', '#192340'), color('string', 'Code string', '#0b6352', '#7fd0b8'),
        color('warn', 'Warning', '#945200', '#e7b35c'), color('warnsoft', 'Warning tint', '#fdf4e5', '#2b2214'), color('good', 'Good', '#0b6b45', '#6ed3a1'), color('goodsoft', 'Good tint', '#eaf6f0', '#13281f'),
      ],
      text: [
        style('body', 'Body', { font: SANS, size: 17, color: 'ink', weight: 400, lineHeight: 1.65 }),
        style('lead', 'Lead', { font: SANS, size: 20, color: c('muted'), weight: 400, lineHeight: 1.5 }),
        style('h3', 'H3', { font: SANS, size: 19, color: 'ink', weight: 600, lineHeight: 1.35 }),
        style('h2', 'H2', { font: SANS, size: 26, color: 'ink', weight: 600, lineHeight: 1.25, letterSpacing: -0.015 }),
        style('h1', 'H1', { font: SANS, size: 40, color: 'ink', weight: 600, lineHeight: 1.12, letterSpacing: -0.025 }),
      ],
      space: { xs: 4, s: 8, m: 16, l: 24, xl: 40, '2xl': 64 },
      textRange: { min: 13, max: 60 },
    },
    fonts: [SANS, MONO], languages: [{ code: 'en' }], pages,
    header: { id: 'header', ...col({ bg: 'bg', align: 'center', borderBottom: line }, [
      row({ ...SHELL, height: px(56), align: 'center', gap: 16 }, [
        { id: 'logo', ...row({ gap: 10, align: 'center' }, [
          { kind: 'shape', style: { base: { width: px(22), height: px(22) } }, props: { geometry: { type: 'scene', view: [24, 24] }, marks: [{ path: 'M12 2 L22 12 L12 22 L2 12 Z M7 7 L17 17 M17 7 L7 17', stroke: { color: 'brand', width: 2 } }] } },
          text('p', 'Lattice', { size: 18, weight: 600, letterSpacing: -0.01 }),
        ], { props: { link: { page: '/' } }, style: { phone: { minHeight: px(44) } } }) },
        { id: 'verbtn', ...node('button', { ...QUIET, font: MONO, size: 13, padding: [6, 8, 6, 10], minHeight: px(32), gap: 4, iconSize: 14, border: line }, { label: 'v3.2', icon: 'chevron-down', iconAfter: true, opens: 'versions', command: 'toggle-popover' }, undefined, { style: { hover: { bg: c('soft'), color: 'ink' }, expanded: { bg: c('soft'), color: 'ink' }, phone: { minHeight: px(44) } } }) },
        { id: 'versions', ...col({ anchor: { side: 'bottom', align: 'start', gap: 6 }, width: px(260), padding: 6, gap: 2, bg: 'bg', border: line, radius: 8, shadow: 'soft', opacity: 0, transition: { what: 'opacity', ms: 140, ease: 'out', opening: true } }, VERSIONS.map(([v, note, link], i) => col({ gap: 0, padding: [8, 10, 8, 10], radius: 6 }, [text('p', v, { font: MONO, size: 14, weight: 600, color: i ? 'ink' : 'brand' }), text('p', note, { size: 13, color: c('muted') })], { props: { link }, style: { hover: { bg: c('soft') } } })), { props: { layer: 'popover-auto', keys: 'arrows' }, style: { open: { opacity: 1 } } }) },
        { id: 'topnav', ...node('menu', { gap: 22, size: 15, weight: 500, color: c('muted'), margin: [0, 0, 0, 12] }, { which: 'menu', links: 'inherit' }, undefined, { style: { current: { color: 'ink' }, md: { hidden: true } } }) },
        row({ gap: 4, align: 'center', justify: 'end' }, [
          { id: 'searchbtn', ...node('button', { ...QUIET, size: 14, gap: 8, iconSize: 16, padding: [8, 12, 8, 12], minHeight: px(38), width: px(200), justify: 'start', border: line, bg: c('soft') }, { label: 'Search the docs', icon: 'search', opens: 'search', command: 'show-modal' }, undefined, { hide: { phone: true }, style: { hover: { color: 'ink' } } }) },
          iconButton('search', 'Search the docs', { id: 'searchbtnp', hide: { desktop: true, tablet: true }, props: { opens: 'search', command: 'show-modal' } }),
          iconButton('moon', 'Switch between light and dark', { id: 'scheme', on: [{ on: 'click', do: { scheme: 'toggle' } }] }),
        ], { slot: { grow: 1 } }),
        { id: 'search', ...col({ width: { n: 92, unit: 'vw' }, maxWidth: px(560), padding: 12, bg: 'bg', color: 'ink', border: line, radius: 12, shadow: 'strong', backdrop: '#0f121780', opacity: 0, transition: { what: 'opacity', ms: 140, ease: 'out', opening: true } }, [
          { id: 'searchform', ...node('form', {}, undefined, [node('field', { width: 'fill' }, { input: 'search', label: 'Search the docs', placeholder: 'Try heads, offline or LATTICE_TIMEOUT' })], { required: false }) },
          { id: 'finder', kind: 'island', props: { island: 'search' }, children: [
            { id: 'results', ...col({ padding: [8, 0, 0, 0], minHeight: px(120) }, [text('p', 'Type a word. Use the arrow keys to move through the results and Enter to open one.', { size: 14, color: c('muted'), padding: 12 })]) },
          ] },
        ], { props: { layer: 'dialog', closedBy: 'any', labelledBy: 'searchbtn' }, style: { open: { opacity: 1 } } }) },
      ], { style: { md: { padding: [0, 16, 0, 16], gap: 10 } } }),
    ]) },
    footer: { id: 'footer', ...col({ align: 'center', borderTop: line }, [
      row({ ...SHELL, padding: [28, 24, 28, 24], justify: 'between', gap: 16, wrap: true }, [
        text('p', 'Lattice is open source under the MIT licence.', { size: 14, color: c('muted') }),
        row({ gap: 20 }, [['Quickstart', '/start/quickstart'], ['API', '/api/document'], ['Changelog', '/changelog']].map(([t, p]) => text('p', [{ text: t, link: { page: p } }], { size: 14 }))),
      ], { style: { md: { padding: [24, 16, 24, 16] } } }),
    ]) },
  })
}
