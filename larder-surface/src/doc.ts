// The planner as Culm documents. Pure: a state goes in, a node tree comes out, and the browser app and the MCP server draw the same trees.
import type { Color, Decl, Look, Node, Props, SiteDocument, Style, SurfaceProfile } from '@culmjs/core'
import type { Surface, SurfaceEvent, SurfaceOptions } from '@culmjs/surface/client'
import { ICONS as CULM } from '@culmjs/surface/client-icons'
import { DISHES, act, dishOf, left, needs, shopping, type Act, type Dish, type Item, type Staple, type State } from './larder.ts'

/** The browser gets these from `@culmjs/surface/client`; Node gets them from `@culmjs/surface` and `@culmjs/core`. */
export type Lib = Pick<typeof import('@culmjs/surface/client'), 'createSurface' | 'createRegistry' | 'emptySite'>
/** `app`: the browser app, with its own tab bar and clock. `frame`: everything in one MCP Apps view, which gets no clock. */
export type Env = { host: 'app' | 'frame'; asset(id: string): string; fontBase: string; now: number; day: number; /** the list has a page of its own beside this one, so it needs no tab */ spread?: boolean }
export type Part = 'tabs' | 'page' | 'list'

const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
const c = (style: string): Color => ({ style })
const DISPLAY = 'up:caprasimo' as const

const el = (kind: string, id: string, props: Props = {}, base: Decl = {}, children?: Node[], more: Partial<Node> & { styles?: Style } = {}): Node => {
  const { styles, ...rest } = more
  return { id, kind, name: id, slot: {}, props, style: { base, ...styles }, ...(children && { children }), ...rest }
}
const col = (id: string, base: Decl, children: Node[], more?: Parameters<typeof el>[5], props: Props = {}) =>
  el('column', id, props, base, children, more)
const row = (id: string, base: Decl, children: Node[], more?: Parameters<typeof el>[5]) =>
  // without the `phone` layer a surface with the phone layout stacks a row into a column
  el('row', id, {}, { direction: 'row', ...base }, children, { ...more, styles: { phone: { direction: 'row' }, ...more?.styles } })
const text = (id: string, words: string, base: Decl, props: Props = {}, more?: Parameters<typeof el>[5]) =>
  el('text', id, { runs: [{ text: words }], ...props }, base, undefined, more)
/** Headings and titles, in the cookbook face. */
const big = (id: string, words: string, size: number, wide: number, level = 'h2', base: Decl = {}) =>
  text(id, words, { font: DISPLAY, weight: 400, size, lineHeight: 0.98, letterSpacing: -0.01, balance: true, margin: 0, ...base }, { level }, {
    styles: { atWidth: [{ min: 560, decl: { size: wide } }] },
  })

const FOCUS: Style = {
  focus: { outline: { color: 'ink', width: 3, offset: 2 } },
  pressed: { scale: 0.97 },
}
const press = (id: string, name: string, description: string, props: Props, base: Decl, styles: Style = {}): Node =>
  el('button', id, props, { cursor: 'pointer', align: 'center', transition: { what: 'all', ms: 160, ease: 'out' }, ...base }, undefined, {
    action: { name, description },
    styles: { ...FOCUS, ...styles },
  })
const round = (id: string, name: string, icon: string, label: string, color: Color, disabled = false) =>
  press(id, name, label, { icon, iconOnly: true, label, ...(disabled && { disabled }) }, {
    width: px(44), height: px(44), justify: 'center', radius: 999, border: { width: 2, color }, color, iconSize: 20,
  }, { focus: { outline: { color, width: 3, offset: 2 } }, disabled: { opacity: 0.35 } })
const pill = (id: string, name: string, description: string, label: string, bg: Color, color: Color, icon?: string) =>
  press(id, name, description, { label, ...(icon && { icon }) }, {
    padding: [12, 20, 12, 20], minHeight: px(48), justify: 'center', gap: 8, radius: 999, bg, color, weight: 700, size: 16,
  }, { focus: { outline: { color: bg, width: 3, offset: 3 } } })

/** Each dish is one vegetable's colour; `on` is what reads on it. */
const PAINT: Record<string, { bg: string; on: 'night' | 'paper' }> = {
  spaghetti: { bg: '#ff7350', on: 'night' },
  peas: { bg: '#a6d052', on: 'night' },
  squash: { bg: '#ffb726', on: 'night' },
  beets: { bg: '#ff9dbd', on: 'night' },
  chickpeas: { bg: '#ffd9a0', on: 'night' },
  tian: { bg: '#5a1f63', on: 'paper' },
  curry: { bg: '#8ed6cf', on: 'night' },
  greens: { bg: '#1c5b38', on: 'paper' },
  burrata: { bg: '#e2efb0', on: 'night' },
}

export const LOOK: Look = {
  id: 'larder', name: 'Larder', family: 'Playful',
  brand: '#b3261a', ink: '#2b1230', bg: '#fbfaf2',
  darkBrand: '#ff8a6b', darkInk: '#fbf3e4', darkBg: '#1a0b1e',
  headingFont: DISPLAY, bodyFont: 'up:hanken-grotesk', corners: 0, dark: 'auto',
}
const COLORS: [id: string, light: `#${string}`, dark: `#${string}`][] = [
  ['night', '#2b1230', '#2b1230'],
  ['paper', '#fff6e6', '#fff6e6'],
  ['leek', '#cfe88f', '#173a26'],
  ['cellar', '#3a1443', '#2a0e31'],
  ['soft', '#6a5470', '#c9b6cd'],
  ['mist', '#cdb6d3', '#cdb6d3'],
  ['yolk', '#ffc63a', '#ffc63a'],
  ...Object.entries(PAINT).map(([id, p]): [string, `#${string}`, `#${string}`] => [id, p.bg as `#${string}`, p.bg as `#${string}`]),
]
export const FONTS: SurfaceOptions['fonts'] = {
  caprasimo: { family: 'Caprasimo', kind: 'display', licence: 'OFL-1.1', source: 'https://fonts.google.com/specimen/Caprasimo', files: [{ weight: 400, style: 'normal', file: '400.woff2' }] },
  'hanken-grotesk': { family: 'Hanken Grotesk', kind: 'sans', licence: 'OFL-1.1', source: 'https://fonts.google.com/specimen/Hanken+Grotesk', files: [{ weight: [100, 900], style: 'normal', file: '100-900.woff2' }] },
}
// a surface takes built-in icon names only for what core draws; a tick box is not one of them
const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body}</svg>`
const ICONS = {
  'arrow-right': CULM['arrow-right']!, 'chevron-down': CULM['chevron-down']!, 'chevron-left': CULM['chevron-left']!, 'chevron-up': CULM['chevron-up']!, clock: CULM.clock!, close: CULM.close!, minus: CULM.minus!, plus: CULM.plus!,
  'larder:open': svg('<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/>'),
  'larder:done': svg('<path d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21m-1.6 15.6-4.3-4.3 1.8-1.8 2.5 2.5 5.9-5.9 1.8 1.8z" fill="currentColor"/>'),
}

export const PROFILE: SurfaceProfile = {
  kinds: ['column', 'row', 'box', 'text', 'button', 'image', 'form', 'field', 'details'],
  blocks: [], layout: 'phone', elements: 160, depth: 8,
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const dayName = (i: number, env: Env) => (i === 0 ? 'Tonight' : i === 1 ? 'Tomorrow' : DAYS[(env.day + i) % 7]!)
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']

/** The plate runs off the right edge of its band. */
const plate = (id: string, d: Dish, narrow: Decl, wide: Decl) =>
  el('image', id, { assetId: d.id, alt: '', width: 640, height: 640 }, { position: 'absolute', ...narrow }, undefined, {
    styles: { atWidth: [{ min: 560, decl: wide }] },
  })

function night(s: State, d: Dish, i: number, env: Env): Node {
  const on = c(PAINT[d.id]!.on)
  const first = i === 0
  const title = press(`o${d.id}`, 'open', `Open the recipe for ${d.name}`, { label: d.name }, {
    font: DISPLAY, weight: 400, size: first ? 52 : 31, lineHeight: 0.98, letterSpacing: -0.01, color: on, textAlign: 'start', justify: 'start',
    maxWidth: pct(first ? 82 : 64), position: 'relative', z: 1,
  }, {
    atWidth: [{ min: 560, decl: { size: first ? 84 : 46, maxWidth: pct(60) } }],
    hover: { underline: true, underlineOffset: 6 },
    focus: { outline: { color: on, width: 3, offset: 4 } },
  })
  return col(`n${d.id}`, {
    bg: c(d.id), color: on, padding: [16, 20, 16, 20], gap: 8, position: 'relative', overflow: 'clip',
    justify: first ? 'end' : 'between', minHeight: px(first ? 500 : 156),
  }, [
    plate(`p${d.id}`, d, first
      ? { width: px(330), height: px(330), inset: { top: px(-50), right: px(-56) } }
      : { width: px(172), height: px(172), inset: { top: px(-8), right: px(-46) } },
    first
      ? { width: px(520), height: px(520), inset: { top: px(-50), right: px(-110) } }
      : { width: px(270), height: px(270), inset: { top: px(-44), right: px(-40) } }),
    text(`d${d.id}`, `${dayName(i, env)}, ${d.minutes} minutes`, { size: 15, weight: 600, margin: 0, position: 'relative', z: 1 }),
    title,
    row(`m${d.id}`, { gap: 8, align: 'center', position: 'relative', z: 1, margin: [4, 0, 0, 0] }, [
      round(`u${d.id}`, 'earlier', 'chevron-up', `Cook ${d.name} earlier`, on, first),
      round(`w${d.id}`, 'later', 'chevron-down', `Cook ${d.name} later`, on, i === s.week.length - 1),
    ]),
  ], first ? { styles: { atWidth: [{ min: 560, decl: { minHeight: px(560), padding: [28, 32, 28, 32] } }] } } : { styles: { atWidth: [{ min: 560, decl: { minHeight: px(188), padding: [20, 32, 20, 32] } }] } })
}

const people = (s: State, color: Color) =>
  row('people', { gap: 12, align: 'center' }, [
    round('pfewer', 'fewer', 'minus', 'Cook for one fewer', color, s.people === 1),
    text('pcount', `For ${s.people}`, { font: DISPLAY, size: 24, margin: 0, lineHeight: 1, nowrap: true, minWidth: px(74), textAlign: 'center' }),
    round('pmore', 'more', 'plus', 'Cook for one more', color, s.people === 12),
  ])

function week(s: State, env: Env): Node[] {
  const n = left(s)
  const spare = DISHES.filter(d => !s.week.includes(d.id))
  return [
    col('mast', { padding: [28, 20, 28, 20], gap: 22, bg: 'bg' }, [
      big('head', `${COUNT[s.week.length]} ${s.week.length === 1 ? 'dinner' : 'dinners'}, ${n === 0 ? 'nothing left' : n === 1 ? 'one thing' : `${n} things`} to buy.`, 50, 76, 'h1'),
      people(s, 'ink'),
    ], { styles: { atWidth: [{ min: 560, decl: { padding: [44, 32, 40, 32] } }] } }),
    col('nights', { gap: 0 }, s.week.map((id, i) => night(s, dishOf(id)!, i, env))),
    ...(spare.length
      ? [col('box', { padding: [36, 20, 40, 20], gap: 14 }, [
          big('boxh', 'In the recipe box', 32, 44),
          ...spare.map(d => press(`o${d.id}`, 'open', `Open the recipe for ${d.name}`, { label: d.name, icon: 'arrow-right', iconAfter: true }, {
            width: 'fill', justify: 'between', padding: [14, 0, 14, 0], minHeight: px(52), size: 18, weight: 600, color: 'ink', textAlign: 'start',
            borderBottom: { width: 2, color: 'ink' }, iconSize: 20,
          }, { hover: { padding: [14, 8, 14, 0] } })),
        ], { styles: { atWidth: [{ min: 560, decl: { padding: [48, 32, 56, 32] } }] } })]
      : []),
  ]
}

/** A tick box, made of a button: a surface refuses the real one. The state is in the words, since a button here has no pressed state to announce. */
const tick = (i: Item, bare = false) =>
  press(`g${i.key}`, 'got', i.got ? 'Put it back on the list' : 'Tick it off', {
    label: i.got ? `${i.label}, got it` : i.label, ...(!bare && { icon: i.got ? 'larder:done' : 'larder:open' }),
  }, {
    width: 'fill', justify: 'start', textAlign: 'start', gap: 14, padding: [11, 0, 11, 0], minHeight: px(50), size: 19, weight: i.got ? 500 : 600, lineHeight: 1.25,
    color: 'ink', ...(!bare && { iconSize: 26 }), ...(i.got && { strike: true, opacity: 0.7 }),
  })

/** `key` changes after every send in the frame: a new key is a new, empty input, and nothing else can empty one there. */
const sendKey = (s: State, env: Env) => (env.host === 'frame' ? `text${s.seq}` : 'text')
const adder = (key: string, id: string, name: string, label: string, placeholder: string, color: Color, bg: Color) =>
  el('form', id, {}, { direction: 'row', align: 'end', gap: 10, color }, [
    el('field', `${id}f`, { label, key, input: 'text', placeholder, required: true }, { width: 'fill', size: 15, weight: 600, color, input: { bg: '#00000000', color, border: color, radius: 0 }, placeholder: color === 'ink' ? c('soft') : c('mist') }, undefined, { slot: { grow: 1 } }),
    el('button', `${id}b`, { label: 'Add' }, { bg: color, color: bg, weight: 700, size: 16, padding: [12, 20, 12, 20], minHeight: px(48), radius: 999, border: { width: 0, color } }, undefined, { styles: { focus: { outline: { color, width: 3, offset: 3 } } } }),
  ], { action: { name, description: label } })

function list(s: State, env: Env): Node[] {
  const n = left(s)
  const some = s.got.length > 0
  const aisles = shopping(s)
  // shortcut: a box is 3 of the 160 elements a surface may have, so a very long list goes without; split it into a surface per aisle if lists grow
  const bare = aisles.reduce((sum, a) => sum + a.items.length, 0) > 40
  return [
    col('basket', { padding: [28, 20, 28, 20], gap: 0, bg: c('leek') }, [
      text('num', n === 0 ? 'Done' : String(n), { font: DISPLAY, size: n === 0 ? 120 : 190, lineHeight: 0.8, letterSpacing: -0.03, margin: 0, color: 'ink' }, { level: 'h1' }),
      text('numof', n === 0 ? 'Everything is in the basket.' : `${n === 1 ? 'thing' : 'things'} left to buy for ${s.week.length} ${s.week.length === 1 ? 'dinner' : 'dinners'}.`, { size: 19, weight: 600, margin: [18, 0, 0, 0] }),
      ...aisles.map((a, i) => col(`a${i}`, { gap: 0, margin: [30, 0, 0, 0] }, [
        text(`a${i}h`, a.aisle, { font: DISPLAY, weight: 400, size: 27, lineHeight: 1, margin: [0, 0, 8, 0], padding: [0, 0, 12, 0], borderBottom: { width: 3, color: 'ink' } }, { level: 'h2' }),
        ...a.items.map(x => tick(x, bare)),
      ])),
      col('listfoot', { gap: 24, margin: [32, 0, 0, 0] }, [
        adder(sendKey(s, env), 'ai', 'additem', 'Anything else?', 'Birthday candles', 'ink', c('leek')),
        ...(some ? [row('unpackrow', {}, [pill('zunpack', 'unpack', 'Put the shopping away and refill the pantry', 'Put it all away', 'ink', c('leek'), 'home')])] : []),
      ]),
    ], { styles: { atWidth: [{ min: 560, decl: { padding: [44, 32, 56, 32] } }] } }),
  ]
}

const jar = (p: Staple) =>
  press(`j${p.key}`, 'low', p.low ? 'Say there is plenty' : 'Say this is running low', { label: p.low ? `${p.label}, low` : p.label, ...(p.low && { icon: 'larder:done' }) }, {
    font: DISPLAY, weight: 400, size: 27, lineHeight: 1.1, padding: [6, 0, 6, 0], minHeight: px(48), ...(p.low && { gap: 8, iconSize: 24 }), color: c(p.low ? 'yolk' : 'paper'), textAlign: 'start',
  }, { focus: { outline: { color: c('yolk'), width: 3, offset: 4 } } })
function pantry(s: State, env: Env): Node[] {
  const low = s.pantry.filter(p => p.low).length
  return [
    col('cellar', { bg: c('cellar'), color: c('paper'), padding: [28, 20, 40, 20], gap: 26, minHeight: px(700) }, [
      big('pantryh', low ? `Running low on ${low === 1 ? 'one thing' : `${low} things`}.` : 'The shelves are full.', 50, 76, 'h1'),
      text('pantryp', 'Tap whatever is nearly gone. It turns yellow and goes on the shopping list.', { size: 18, lineHeight: 1.45, margin: 0, maxWidth: { n: 34, unit: 'ch' } }),
      row('shelf', { wrap: true, gap: 0 }, s.pantry.map(p => el('box', `b${p.key}`, {}, { margin: [0, 24, 4, 0] }, [jar(p)]))),
      adder(sendKey(s, env), 'as', 'addstaple', 'Something new on the shelf', 'Tahini', c('paper'), c('cellar')),
    ], { styles: { atWidth: [{ min: 560, decl: { padding: [44, 32, 56, 32] } }] } }),
  ]
}

const clock = (ms: number) => {
  const t = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
function recipe(s: State, env: Env): Node[] {
  const d = dishOf(s.dish)!
  const on = c(PAINT[d.id]!.on)
  const planned = s.week.indexOf(d.id)
  const note = s.notes[d.id]
  return [
    col('hero', { bg: c(d.id), color: on, position: 'relative', overflow: 'clip', padding: [16, 20, 28, 20], gap: 200 }, [
      plate('heroimg', d, { width: px(400), height: px(400), inset: { top: px(-90), right: px(-90) } }, { width: px(560), height: px(560), inset: { top: px(-90), right: px(-120) } }),
      row('herotop', { position: 'relative', z: 1 }, [
        press('bweek', 'go', 'Back to the week', { label: 'Week', icon: 'chevron-left' }, { bg: on, color: c(d.id), radius: 999, padding: [10, 18, 10, 12], minHeight: px(44), gap: 6, weight: 700, size: 15, iconSize: 18 }, { focus: { outline: { color: on, width: 3, offset: 3 } } }),
      ]),
      col('herotext', { gap: 14, position: 'relative', z: 1, padding: [60, 0, 0, 0] }, [
        text('when', planned < 0 ? `In the recipe box, ${d.minutes} minutes` : `${dayName(planned, env)}, ${d.minutes} minutes`, { size: 16, weight: 600, margin: 0 }),
        big('dishh', d.name, 58, 92, 'h1'),
        text('blurb', d.blurb, { size: 19, lineHeight: 1.45, margin: 0, maxWidth: { n: 36, unit: 'ch' } }),
      ], { styles: { atWidth: [{ min: 560, decl: { padding: [200, 0, 0, 0] } }] } }),
    ], { styles: { atWidth: [{ min: 560, decl: { padding: [24, 32, 40, 32] } }] } }),
    col('body', { padding: [36, 20, 44, 20], gap: 44 }, [
      col('needs', { gap: 6 }, [
        row('needsh', { justify: 'between', align: 'center', gap: 12, wrap: true, margin: [0, 0, 8, 0] }, [big('needst', 'You need', 34, 44), people(s, 'ink')]),
        ...needs(s, d).map(x => tick(x)),
      ]),
      col('steps', { gap: 28 }, [
        big('stepsh', 'What to do', 34, 44),
        ...d.steps.map((st, i) => {
          const running = env.host === 'app' && s.timer?.dish === d.id && s.timer.step === i
          return row(`s${i}`, { gap: 16, align: 'start' }, [
            text(`s${i}n`, String(i + 1), { font: DISPLAY, size: 64, lineHeight: 0.8, margin: 0, width: px(44), color: 'ink' }, {}, { slot: { basis: px(44) } }),
            col(`s${i}c`, { gap: 12, width: 'fill', align: 'start' }, [
              text(`s${i}t`, st.text, { size: 18, lineHeight: 1.5, margin: 0, maxWidth: { n: 48, unit: 'ch' } }),
              ...(st.minutes && env.host === 'app'
                ? [press(`t${i}`, 'timer', running ? 'Stop this timer' : `Start a ${st.minutes} minute timer`, { label: running ? `${clock(s.timer!.ends - env.now)} left, stop` : `Time ${st.minutes} minutes`, icon: running ? 'close' : 'clock' }, {
                    radius: 999, border: { width: 2, color: 'ink' }, padding: [8, 16, 8, 14], minHeight: px(44), gap: 8, weight: 700, size: 15, iconSize: 18,
                    ...(running ? { bg: c(d.id), color: on } : { color: 'ink' }),
                  })]
                : []),
            ], { slot: { grow: 1 } }),
          ])
        }),
      ]),
      el('details', 'notes', { summary: note ? 'Your note, and ours' : 'Notes from this kitchen', marker: 'plus' }, {
        padding: [16, 0, 16, 0], borderTop: { width: 3, color: 'ink' }, borderBottom: { width: 3, color: 'ink' }, size: 18, transition: { what: 'all', ms: 240, ease: 'out', opening: true },
      }, [
        text('ournote', d.note, { size: 18, lineHeight: 1.5, margin: [12, 0, 16, 0] }),
        ...(note ? [text('yournote', note, { font: DISPLAY, size: 24, lineHeight: 1.2, margin: [0, 0, 16, 0] })] : []),
        el('form', 'an', {}, { gap: 12 }, [
          el('field', 'anf', { label: 'Your note for next time', name: 'message', key: 'text', rows: 3 }, { width: 'fill', size: 15, weight: 600 }),
          el('button', 'anb', { label: 'Save note' }, { bg: 'ink', color: 'bg', weight: 700, size: 16, padding: [12, 20, 12, 20], minHeight: px(48), radius: 999 }),
        ], { action: { name: 'note', description: 'Save a note on this recipe' } }),
      ]),
      row('planrow', {}, [
        planned < 0
          ? pill(`k${d.id}`, 'plan', `Put ${d.name} on the week`, s.week.length < 7 ? 'Cook this next' : 'The week is full', 'ink', 'bg', 'plus')
          : pill(`r${d.id}`, 'unplan', `Take ${d.name} off the week`, 'Take it off the week', 'ink', 'bg', 'minus'),
      ]),
    ], { styles: { atWidth: [{ min: 560, decl: { padding: [48, 32, 64, 32] } }] } }),
  ]
}

function tabs(s: State, env: Env): Node {
  const frame = env.host === 'frame'
  const n = left(s)
  const at = s.view === 'dish' ? 'week' : s.view
  const tab = (view: string, label: string) =>
    press(`v${view}`, 'go', `Show the ${view}`, { label, current: at === view }, {
      font: DISPLAY, weight: 400, size: 19, lineHeight: 1, justify: 'center', padding: [14, 6, 14, 6], minHeight: px(50), radius: 999, color: 'ink', width: 'fill', nowrap: true,
    }, { current: { bg: 'ink', color: 'bg' } })
  return el('row', 'tabs', { as: 'nav' }, { direction: 'row', gap: 4, padding: [8, 12, 8, 12], bg: 'bg', align: 'center' }, [
    tab('week', 'Week'), ...(env.spread ? [] : [tab('list', n ? `List, ${n}` : 'List')]), tab('pantry', 'Pantry'),
  ].map(b => ({ ...b, slot: { grow: 1, basis: px(0) } })), frame ? { styles: { base: { direction: 'row', gap: 4, padding: [8, 12, 8, 12], bg: 'bg', align: 'center', borderBottom: { width: 3, color: 'ink' } } } } : {})
}

/** The tree one surface shows. */
export function view(part: Part, s: State, env: Env): Node {
  const kids =
    part === 'tabs' ? [tabs(s, env)]
    : part === 'list' ? list(s, env)
    : [
        ...(env.host === 'frame' ? [tabs(s, env)] : []),
        ...(s.view === 'week' ? week(s, env) : s.view === 'dish' ? recipe(s, env) : s.view === 'list' ? list(s, env) : pantry(s, env)),
      ]
  return col('view', { gap: 0, queryWidth: true, color: 'ink' }, kids)
}

const site = (lib: Lib, root: Node): SiteDocument => {
  const doc = lib.emptySite('Larder', LOOK)
  doc.styles = {
    colors: COLORS.map(([id, value, darkValue]) => ({ id, name: id, value, darkValue })),
    text: [], shadows: [], space: { xs: 4, s: 8, m: 16, l: 24, xl: 40, '2xl': 64 },
  }
  doc.pages[0]!.root.children = [root]
  return doc
}

const must = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error((r as unknown as { problems: { message: string; path?: string; nodeId?: string }[] }).problems.map(p => `${p.nodeId ?? ''} ${p.path ?? ''} ${p.message}`).join('\n'))
  return r as Extract<T, { ok: true }>
}

/** A live surface for one part. `show` swaps the whole tree in one batch; Culm works out the few elements that differ. */
export function open(lib: Lib, part: Part, s: State, env: Env) {
    const { surface }: { surface: Surface } = must(
    lib.createSurface({
      registry: lib.createRegistry(), profile: PROFILE, document: site(lib, view(part, s, env)), icons: ICONS, fonts: FONTS, fontBase: env.fontBase,
      links: { page: slug => slug, file: env.asset },
    }),
  )
  const { tree, root: parent } = surface.page
  return {
    surface,
    show: (next: State, at: Env) =>
      must(surface.apply([{ op: 'remove', tree, id: 'view' }, { op: 'add', tree, parent, index: 0, node: view(part, next, at) }])).patch,
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
/** An event the mount reported, as an act. The argument is the node id without its first letter. Anything malformed is undefined. */
export function toAct(e: SurfaceEvent | unknown, now: number): Act | undefined {
  if (!isObj(e) || typeof e.action !== 'string' || typeof e.node !== 'string') return undefined
  if (e.kind === 'press') return { name: e.action, arg: e.node.slice(1), now }
  // each form has one field
  const text = e.kind === 'submit' && isObj(e.input) ? Object.values(e.input)[0] : undefined
  if (typeof text === 'string') return { name: e.action, text, now }
  return undefined
}
export { act }
