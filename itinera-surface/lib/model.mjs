// The scripted model: deterministic, writes outline lines (and says a sentence), and once makes a mistake a real model makes.
import { areas, budget, days, euro, pins } from './trip.mjs'
import { RING as INKS, map, ring, scene } from './scenes.mjs'
import { page } from './write.mjs'

const S = (style, alpha) => ({ style, ...(alpha !== undefined && { alpha }) })
const px = n => ({ n, unit: 'px' })
const pct = n => ({ n, unit: '%' })
const HAIR = { width: 1, color: S('hair') }
const EASE = { what: 'all', ms: 180, ease: 'out' }
const CARD = { bg: S('card'), radius: 18, border: HAIR }
const RING = { outline: { color: S('coral'), width: 3, offset: 2 } }

const text = (id, textStyle, words, o = {}) => [id ? `text.${id}` : 'text', { ...o, props: { textStyle, ...o.props }, text: words }]
const pill = (id, label, { primary, action, on, props, layers, slot } = {}) => [
  `button.${id}`,
  {
    action,
    props,
    text: label,
    more: {
      ...(slot && { slot }),
      ...(on && { on }),
      style: {
        hover: primary ? { bg: { mix: [S('navy'), S('coral'), 28] } } : { bg: S('sky') },
        focus: RING,
        disabled: { opacity: 0.45 },
        ...layers,
      },
    },
    base: {
      bg: primary ? S('navy') : S('card'),
      color: primary ? S('onnavy') : S('navy'),
      ...(!primary && { border: HAIR }),
      radius: 999, padding: [10, 18, 10, 18], weight: 600, size: 15, transition: { what: 'colour', ms: 160, ease: 'out' },
    },
  },
]
const head = (title, sub) => ['column.head', { base: { gap: 6 } }, text('title', 'title', title, { props: { level: 'h2' } }), text('sub', 'body', sub, { base: { color: S('slate') } })]

/** What the stage shows while the model thinks: plain CSS loops, removed by one line when the answer starts. */
export const waiting = page(['column.wait', { base: { gap: 14, animate: 'pulse' } }, text('waitword', 'note', 'Drawing your page', { base: { animate: 'shimmer' } }), ...[64, 180, 180].map(h => ['box', { base: { height: px(h), bg: S('sky'), radius: 18 } }])])

// ---- five days
const plan = () =>
  page(
    '-wait',
    head('Five slow days in Lisbon', '14 to 18 May, two people, one good walk a day and nothing before eight.'),
    ['row.likes', { base: { gap: 8, wrap: true, align: 'center' } }, text('', 'note', 'Lean towards'), ...['Food', 'Views', 'Museums', 'Swimming'].map((w, i) => pill(`like${i}`, w, { action: ['like', `Lean the plan towards ${w.toLowerCase()}`], props: { current: i < 2 }, layers: { current: { bg: S('coral', 0.14), color: S('coral'), borderColor: S('coral', 0.5), underline: false } } }))],
    [
      'column.daybox',
      { base: { queryWidth: true } },
      [
        'grid.days',
        { base: { columns: [{ fr: 1 }], gap: 18 }, more: { style: { atWidth: [{ min: 540, decl: { columns: [{ fr: 1 }, { fr: 1 }] } }, { min: 940, decl: { columns: [{ fr: 1 }, { fr: 1 }, { fr: 1 }] } }] } } },
        ...days.map((d, i) => [
          `column.day${i + 1}`,
          {
            props: { link: { url: `#day-${i + 1}` } },
            base: { ...CARD, overflow: 'clip', color: 'ink', transition: EASE },
            more: { style: { hover: { shadow: { style: 'lift' }, move: { x: px(0), y: px(-3) } }, focus: RING } },
          },
          ['shape', { props: scene(d.scene), base: { width: 'fill', aspect: 1.9 } }],
          ['column', { base: { gap: 4, padding: [16, 18, 18, 18] } }, text('', 'note', d.date), text(`dt${i + 1}`, 'head', d.title, { props: { level: 'h3' } }), text('', 'note', d.blurb, { base: { size: 15 } })],
        ]),
        ['column.extra', { base: { bg: S('navy'), radius: 18, padding: 22, gap: 12, justify: 'between' } }, ['column', { base: { gap: 8 } }, text('', 'title', 'Want this priced?', { base: { color: S('onnavy') } }), text('', 'body', 'Flights, the guesthouse and trains, for as many of you as are coming.', { base: { color: S('onnavy', 0.82) } })], pill('price', 'Show the budget', { action: ['ask', 'Ask what the trip costs'], slot: { align: 'start' } })],
      ],
    ],
  )

// ---- one day, hour by hour
export const PARTS = ['morning', 'afternoon', 'evening']
const dayNav = n => ['row.nav', { base: { gap: 8, wrap: true }, props: { as: 'nav' } }, ...days.map((d, i) => pill(`go${i + 1}`, `Day ${i + 1}`, { action: ['day', `Show day ${i + 1}`], props: { current: i === n }, layers: { current: { bg: S('navy'), color: S('onnavy'), underline: false } } }))]
const toggle = (state, label) => pill(`t${state}`, label, { on: [{ on: 'click', do: { toggle: state } }] })
const shownBy = (state, is, extra = {}) => ({ base: { hidden: true, ...extra.base }, when: [{ state, is, decl: { hidden: false, ...extra.when } }] })
const day = n => {
  const d = days[n]
  return page(
    '-wait',
    head(d.title, `${d.date}. ${d.blurb}`),
    dayNav(n),
    [
      'column.hours',
      { base: { ...CARD, padding: 22, gap: 18 }, more: { state: [{ name: 'part', values: PARTS, initial: 'morning' }] } },
      ['row.tabs', { props: { tabs: 'list' }, base: { gap: 4, padding: 4, bg: S('sky', 0.7), radius: 999 }, more: { slot: { align: 'start' } } }, ...PARTS.map(p => [`button.${p}`, { props: { tabs: 'tab', disabled: !d.parts[p][0].time }, text: p[0].toUpperCase() + p.slice(1), more: { on: [{ on: 'click', do: { set: 'part', to: p } }], style: { when: [{ state: 'part', is: p, decl: { bg: S('card'), color: S('navy'), shadow: 'soft' } }], focus: RING, disabled: { opacity: 0.4 } } }, base: { padding: [8, 16, 8, 16], radius: 999, weight: 600, size: 15, color: S('slate') } }])],
      ...PARTS.map(p => [
        `column.p${p}`,
        { props: { tabs: 'panel' }, more: { style: shownBy('part', p) } },
        ...d.parts[p].map((s, i) => [
          `row.${p[0]}${i}`,
          { base: { gap: 16, padding: [0, 0, i ? 0 : 20, 0] } },
          text(`${p[0]}${i}time`, 'sum', s.time, { base: { width: px(58), color: S('coral') } }),
          ['box', { base: { width: px(2), bg: S('hair') } }],
          ['column', { base: { gap: 4 }, more: { slot: { grow: 1 } } }, text(`${p[0]}${i}name`, 'head', s.name, { props: { level: 'h3' } }), text(`${p[0]}${i}note`, 'body', s.note), ['details', { props: { summary: 'Getting there', marker: 'none', markerMs: 200, summaryIcon: { name: 'chevron-down', size: 16, turn: true } }, base: { size: 14, color: S('slate'), transition: { what: 'all', ms: 240, ease: 'out', opening: true }, summary: { gap: 6 } } }, text(`${p[0]}${i}way`, 'note', s.way, { base: { padding: [6, 0, 0, 0] } })]],
        ]),
      ]),
    ],
    [
      'column.more',
      { base: { gap: 12 }, more: { state: [{ name: 'rain', values: 'on-off', initial: 'off' }, { name: 'bring', values: 'on-off', initial: 'off' }] } },
      ['row', { base: { gap: 8, wrap: true } }, toggle('rain', 'If it rains'), toggle('bring', 'What to bring')],
      ...[['rain', 'Swap the walk for the tile museum and a long lunch. Trams run in any weather.'], ['bring', 'Shoes with grip, a layer for the evening wind, and coins for the lift.']].map(([k, w]) => ['box', { base: { bg: S('sun', 0.18), radius: 14, padding: 16 }, more: { style: { ...shownBy(k, 'on', { base: { opacity: 0, transition: { what: 'opacity', ms: 200, ease: 'out', opening: true } }, when: { opacity: 1 } }) } } }, text('', 'body', w)]),
    ],
  )
}
/** Day 3 instead of day 2: the page stays, only its words, the marked button and the open tabs change. */
export const dayPatch = n => {
  const d = days[n]
  const set = (id, value) => `=${id} ${JSON.stringify(value)}`
  return [
    set('title', d.title),
    set('sub', `${d.date}. ${d.blurb}`),
    ...days.map((_, i) => `~go${i + 1} current=${i === n}`),
    ...PARTS.flatMap(p => [`~${p} disabled=${!d.parts[p][0].time}`, ...d.parts[p].flatMap((s, i) => s.time ? ['time', 'name', 'note', 'way'].map(k => set(`${p[0]}${i}${k}`, s[k])) : [])]),
  ].join('\n') + '\n'
}

// ---- the budget
const donut = b => ring(b.rows.map(r => r.sum), `Where ${euro(b.total)} goes: ${b.rows.map(r => `${r.line} ${r.total}`).join(', ')}`)
const share = (b, r) => `${Math.round((r.sum / b.total) * 100)}%`
const cell = (field, style, base) => ['table-cell', { base: { padding: [12, 0, 12, 12], textAlign: 'end', ...base } }, ['text', { props: { textStyle: style, runs: [{ text: '', bind: { from: 'item', field } }] } }]]
export const budgetWords = b => [`${euro(b.total)} for ${b.people === 1 ? 'one person' : `${['', '', 'two', 'three', 'four', 'five', 'six'][b.people]} people`}`, `${euro(b.each)} each, flights and four nights included.`]
const cost = (people) => {
  const b = budget(people)
  return page(
    '-wait',
    head(...budgetWords(b)),
    ['row.people', { base: { gap: 10, align: 'center' } }, text('', 'note', 'Travelling'), pill('less', 'One fewer', { action: ['people', 'One traveller fewer'], props: { disabled: people <= 1 } }), text('count', 'sum', String(people)), pill('extra', 'One more', { action: ['people', 'One traveller more'], props: { disabled: people >= 6 } })],
    [
      'column.money',
      { base: { queryWidth: true } },
      [
        'column.split',
        { base: { gap: 18 }, more: { style: { atWidth: [{ min: 700, decl: { direction: 'row' } }] } } },
        ['box', { base: { ...CARD, padding: [8, 20, 8, 20] }, more: { slot: { grow: 3 } } },
          ['table', { props: { header: true }, base: { width: 'fill' }, more: { repeat: { source: 'costs' } } },
            ['table-row', {}, ...['Cost', 'Each', 'Total'].map((w, i) => ['table-cell', { base: { padding: [12, 0, 8, 0], textAlign: i ? 'end' : 'start' } }, text('', 'note', w)])],
            ['table-row.cost', { base: { borderTop: HAIR, transition: { what: 'colour', ms: 140, ease: 'out' } } },
              ['table-cell', { base: { padding: [12, 10, 12, 0] } }, ['text', { props: { runs: [{ text: '', bind: { from: 'item', field: 'line' } }] }, base: { weight: 600 } }], ['text', { props: { textStyle: 'note', runs: [{ text: '', bind: { from: 'item', field: 'note' } }] } }], ['text', { more: { showIf: { from: 'item', field: 'over' } }, base: { size: 13, weight: 600, color: S('coral') }, text: 'A little over what you said' }]],
              cell('each', 'body'), cell('total', 'sum')]]],
        ['column', { base: { ...CARD, padding: 22, gap: 18, justify: 'center', align: 'center' }, more: { slot: { grow: 2 } } },
          ['shape.donut', { props: donut(b), base: { width: px(190), height: px(190) } }],
          ['column', { base: { gap: 7, width: 'fill' } }, ...b.rows.map((r, i) => ['row', { base: { gap: 9, align: 'center' } }, ['box', { base: { width: px(11), height: px(11), radius: 9, bg: S(INKS[i]) } }], text('', 'note', r.line, { more: { slot: { grow: 1 } } }), text(`share${i}`, 'note', share(b, r))])]],
      ],
    ],
    text('small', 'note', 'Prices are examples and nothing is booked.'),
  )
}
export const budgetPatch = (people) => {
  const b = budget(people)
  const [title, sub] = budgetWords(b)
  return [`=title ${JSON.stringify(title)}`, `=sub ${JSON.stringify(sub)}`, `=count "${people}"`, `~less disabled=${people <= 1}`, `~extra disabled=${people >= 6}`, `~donut marks=${JSON.stringify(donut(b).marks)} label=${JSON.stringify(donut(b).label)}`, ...b.rows.map((r, i) => `=share${i} "${share(b, r)}"`)].join('\n') + '\n'
}

// ---- the booking
const FIELD = { gap: 6, size: 14, weight: 600, input: { bg: S('card'), border: S('hair'), radius: 12, size: 16 } }
const INK = { focus: RING, disabled: { opacity: 0.5 } }
const ask = (key, label, props, slot, base) => [`field.${key}`, { props: { key, required: true, ...props }, base: { ...FIELD, ...base }, more: { style: INK, ...(slot && { slot }) }, text: label }]
export const ROOMS = ['Garden double', 'Roof room', 'Twin']
/** `wrong` is the first try: a select for the room, the way every form a model has seen does it. */
const form = wrong => [
  'form.book',
  { action: ['book', 'Ask the guesthouse to hold the room'], base: { ...CARD, padding: 24, gap: 16 }, more: { style: { focusWithin: { borderColor: S('coral', 0.6) } } } },
  ['row', { base: { gap: 14 }, more: { style: { phone: { direction: 'column', align: 'stretch' } } } }, ask('name', 'Your name', { value: 'Maya Lindqvist' }, { grow: 1 }), ask('email', 'Email', { input: 'email', placeholder: 'you@example.com' }, { grow: 1 }, { placeholder: S('slate') })],
  ['row', { base: { gap: 14 }, more: { style: { phone: { direction: 'column', align: 'stretch' } } } }, ask('arrive', 'Arrive', { input: 'date', value: '2027-05-14' }, { grow: 1 }), ask('leave', 'Leave', { input: 'date', value: '2027-05-18' }, { grow: 1 })],
  wrong ? ['field.room', { props: { key: 'room', input: 'select', options: ROOMS.map(r => ({ value: r, label: r })) }, text: 'Room' }] : ask('guests', 'Guests', { input: 'number', value: '2' }),
  ['field.wish', { props: { key: 'wish', name: 'message', rows: 3 }, base: { resize: 'vertical', gap: 6, size: 14, weight: 600, input: { bg: S('card'), border: S('hair'), radius: 12, size: 16 } }, more: { style: INK }, text: 'Anything they should know' }],
  ['row', { base: { gap: 12, align: 'center' } }, pill('send', 'Ask for the room', { primary: true }), ['text.state', { props: { textStyle: 'note' }, more: { slot: { grow: 1 } }, text: 'You pay when you arrive.' }]],
]
const roomRow = ['row.rooms', { base: { gap: 8, wrap: true, align: 'center' } }, text('', 'note', 'Room'), ...ROOMS.map((r, i) => pill(`room${i}`, r, { action: ['room', `Choose the ${r.toLowerCase()}`], props: { current: i === 0 }, layers: { current: { bg: S('navy'), color: S('onnavy'), underline: false } } }))]
const book = () => page('-wait', head('Casa da Glicínia', 'A small guesthouse in Alfama with a wisteria courtyard. €98 a night.'), form(true))
export const bookRepair = () => page(roomRow, form(false))

// ---- side by side
const compare = () =>
  page(
    '-wait',
    head('Where to sleep', 'Three neighbourhoods, scored out of ten for what you said matters.'),
    [
      'column.sides',
      { base: { queryWidth: true } },
      [
        'column.three',
        { base: { gap: 16 }, more: { style: { atWidth: [{ min: 620, decl: { direction: 'row' } }] } } },
        ...areas.map((a, i) => [
          `column.${a.id}`,
          { props: { as: 'article' }, base: { ...CARD, padding: 20, gap: 14, transition: { what: 'colour', ms: 200, ease: 'out' } }, more: { slot: { grow: 1, basis: pct(0) } } },
          ['column', { base: { gap: 2 } }, text('', 'note', a.tag), text(`${a.id}n`, 'head', a.name, { props: { level: 'h3' }, base: { size: 24 } })],
          text('', 'sum', `${euro(a.price)} a night`),
          ['column', { base: { gap: 8 } }, ...['Food', 'Calm', 'Flat walking'].map((w, k) => ['column', { base: { gap: 4 } }, ['row', { base: { justify: 'between' } }, text('', 'note', w), text('', 'note', String(a.score[k]))], ['box', { base: { bg: S('sky'), radius: 9, height: px(6) } }, ['box', { base: { bg: S(['coral', 'sea', 'sun'][k]), radius: 9, height: px(6), width: pct(a.score[k] * 10) } }]]])],
          ['column', { base: { gap: 6 } }, ...a.facts.map(f => text('', 'body', f, { base: { size: 15 } }))],
          pill(`pick${i}`, `Stay in ${a.name}`, { action: ['pick', `Choose ${a.name}`], slot: { align: 'start' } }),
        ]),
      ],
    ],
    text('verdict', 'body', 'My pick would be Príncipe Real for your knees, Alfama for the evenings.'),
  )
export const comparePatch = n =>
  areas.flatMap((a, i) => [
    `*${a.id} borderColor=${JSON.stringify(i === n ? S('coral') : S('hair'))}`,
    `~pick${i} disabled=${i === n} label=${JSON.stringify(i === n ? 'Chosen' : `Stay in ${a.name}`)}`,
  ]).concat(`=verdict ${JSON.stringify(`${areas[n].name} it is. I moved the evenings closer to home.`)}`).join('\n') + '\n'

// ---- the map
const mapPage = () =>
  page(
    '-wait',
    head('The route on a map', 'A sketch, not to scale. Press a place to see when you are there.'),
    [
      'box.map',
      { base: { position: 'relative', radius: 18, overflow: 'clip', border: HAIR } },
      ['shape.sketch', { props: map(pins), base: { width: 'fill', aspect: 1.667 } }],
      ...pins.map((p, i) => pill(`pin${i}`, p.name, { action: ['pin', `Show ${p.name}`], props: { current: i === 0 }, layers: { current: { bg: S('coral'), color: S('onnavy'), underline: false } } })).map((b, i) => {
        Object.assign(b[1].base, { position: 'absolute', inset: { left: pct(pins[i].at[0]), top: pct(pins[i].at[1]) }, move: { x: pct(-50), y: pct(-50) }, padding: [6, 12, 6, 12], size: 14, shadow: 'soft', nowrap: true })
        return b
      }),
    ],
    ['column.place', { base: { ...CARD, padding: 20, gap: 4 } }, text('pname', 'head', pins[0].name, { props: { level: 'h3' } }), text('pnote', 'body', pins[0].note)],
  )
export const mapPatch = n => [...pins.map((_, i) => `~pin${i} current=${i === n}`), `=pname ${JSON.stringify(pins[n].name)}`, `=pnote ${JSON.stringify(pins[n].note)}`].join('\n') + '\n'

export const prompts = {
  plan: { ask: 'Plan five slow days in Lisbon', say: 'Here are five days with one good walk in each. Open a day to see its hours.', write: plan },
  day: { ask: 'What does day two look like, hour by hour?', say: 'Day two follows the river. Switch days or parts of the day on the page.', write: ({ day: n }) => day(n) },
  cost: { ask: 'What will it cost us?', say: 'This is the whole trip. Change how many of you are going and it adds up again.', write: ({ people, layout }) => cost(people) },
  book: { ask: 'Book the guesthouse for those dates', say: 'I filled in what I know. Check the dates, then send it.', write: book, repair: bookRepair },
  compare: { ask: 'Compare three neighbourhoods', say: 'Side by side, with my pick underneath.', write: compare },
  map: { ask: 'Show me the route on a map', say: 'A sketch of the route. The dotted line is the order you go in.', write: mapPage },
}
export const topicOf = q => Object.keys(prompts).find(k => prompts[k].ask === q) ?? [['map', /map|route/i], ['compare', /compare|neighbourhood|area/i], ['book', /book|room|guesthouse/i], ['cost', /cost|budget|price|money/i], ['day', /day (one|two|three|four|five|\d)|hour/i], ['plan', /plan|days|trip/i]].find(([, re]) => re.test(q))?.[0]
