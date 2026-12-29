// The tutor: turns where a pupil is into a page of a surface. A scripted stand-in for a model; it writes the same operations a model would.
import { drawing } from 'starling-plot'

const text = (id, words, textStyle = 'body', more = {}) => ({ id, kind: 'text', props: { level: textStyle === 'h3' ? 'h3' : 'p', textStyle, runs: [{ text: words }] }, ...more })
const button = (id, label, description, main) => ({
  id: id.replace('_', ''),
  kind: 'button',
  action: { name: id, description },
  props: { label },
  style: {
    base: { bg: main ? 'brand' : '#00000000', color: main ? { style: 'canvas' } : 'ink', border: { width: 1, color: main ? 'brand' : 'muted' }, radius: 3, padding: [12, 18, 12, 18], size: 17 },
    hover: main ? { bg: 'ink' } : { borderColor: 'brand', color: 'brand' },
  },
})
const row = (id, children) => ({ id, kind: 'row', style: { base: { gap: 12, wrap: true, align: 'center' } }, children })
const column = (id, children, base = {}) => ({ id, kind: 'column', style: { base: { gap: 18, ...base } }, children })
// the panel follows its own width, not the window's: beside each other from 780 px, stacked below that
const beside = (id, big, rest, share = 62) => ({ id, kind: 'column', style: { base: { gap: 22 }, atWidth: [{ min: 780, decl: { direction: 'row', gap: 36 } }] }, children: [
  { ...big, style: { ...big.style, atWidth: [{ min: 780, decl: { width: { n: share, unit: '%' } } }] } },
  { ...column(`${id}rest`, rest, { width: 'fill' }), style: { base: { gap: 18, width: 'fill' }, atWidth: [{ min: 780, decl: { width: { n: 96 - share, unit: '%' } } }] } },
] })
const plate = (id, view, draw, label) => column(`${id}box`, [{ id, kind: 'shape', props: drawing(draw, view, label), style: { base: { width: 'fill' } } }], { bg: { style: 'starling-plate' }, width: 'fill' })

// --- the sky facing north, 15 January, 52 degrees north
const RAD = Math.PI / 180
const SKY = { Dubhe: [11.062, 61.75, 6], Merak: [11.031, 56.38, 5.4], Phecda: [11.897, 53.69, 5.2], Megrez: [12.257, 57.03, 4.2], Alioth: [12.9, 55.96, 6], Mizar: [13.399, 54.93, 5.6], Alkaid: [13.792, 49.31, 5.8], Caph: [0.153, 59.15, 5], Schedar: [0.675, 56.54, 5.2], Cih: [0.945, 60.72, 5], Ruchbah: [1.43, 60.24, 4.6], Segin: [1.907, 63.67, 4] }
const LINES = 'Dubhe Merak,Merak Phecda,Phecda Megrez,Megrez Dubhe,Megrez Alioth,Alioth Mizar,Mizar Alkaid,Caph Schedar,Schedar Cih,Cih Ruchbah,Ruchbah Segin'
const HOURS = { 18: '18:00', 21: '21:00', 24: 'midnight', 27: '03:00' }
export const place = (name, hour, [cx, cy] = [270, 236]) => {
  const [ra, dec] = SKY[name]
  const siderealAt0 = 7.63 // local sidereal time at midnight on 15 January
  const turn = (siderealAt0 + (hour - 24) * 1.0027 - ra) * 15 * RAD
  const r = (90 - dec) * 5.2
  return [Math.round(cx - r * Math.sin(turn)), Math.round(cy - r * Math.cos(turn))]
}
const skyDraw = s => {
  const stars = Object.entries(SKY).map(([n, [, , size]]) => `star .${n} ${place(n, s.hour).join(' ')} ${(size * 0.8).toFixed(1)}`)
  const a = place('Alkaid', s.hour)
  const c = place('Schedar', s.hour)
  const tag = ([x, y], l) => `note ${x + 12} ${y - 12} 36 hot ${l}`
  const end = s.found
    ? [`star Polaris 270 236 8 hot`, `arrow ${place('Dubhe', s.hour).join(' ')} 270 236`]
    : ['star .P 270 236 6', tag([270, 236], 'B')]
  return [...stars, ...LINES.split(',').map(l => `join ${l.split(' ').map(n => `.${n}`).join(' ')}`), 'line 0 486 540 480', 'note 236 524 36 north', tag(a, 'A'), ...end, tag(c, 'C')].join('; ')
}

const QUIZ = {
  quiz: [
    ['You are in Oslo, 60 degrees north. How high is Polaris?', ['30 degrees', '60 degrees', 'Straight up'], 1, 'Its height is your latitude. Straight up only happens at the North Pole.'],
    ['Four hours pass. How far has the Plough turned round Polaris?', ['15 degrees', '60 degrees', 'It has not moved'], 1, 'The sky turns 15 degrees an hour, so four hours is 60 degrees: a sixth of a circle.'],
  ],
  colour: [
    ['Which of these stars is hottest?', ['Betelgeuse, orange', 'The Sun, yellow-white', 'Rigel, blue-white'], 2, 'Blue is hot. Rigel is about 12,000 kelvin, twice the Sun.'],
    ['Two stars are the same size. One is red, one is white. Which is brighter?', ['The red one', 'The white one', 'Both the same'], 1, 'Hotter means far more light from every square metre. Twice as hot gives sixteen times the light.'],
    ['Why have you never seen a green star?', ['They are all too far away', 'Your eye mixes the colours to white', 'Nothing glows at that temperature'], 1, 'A star that peaks in green, like the Sun, gives off plenty of red and blue too. Together they look white.'],
    ['Betelgeuse is cool but very bright. What must it be?', ['Very close', 'Very young', 'Very big'], 2, 'It gives little light per square metre, so it must have a lot of square metres.'],
  ],
}

const PANELS = {
  sky: {
    start: { hour: 21, found: false, wrong: '' },
    next(s, e) {
      const hour = /^show_(\d+)$/.exec(e.action)?.[1]
      if (hour && HOURS[hour]) return { ...s, hour: +hour }
      if (e.action === 'pick_b') return { ...s, found: true, wrong: '' }
      if (e.action === 'pick_a' || e.action === 'pick_c') return { ...s, wrong: e.action.at(-1).toUpperCase() }
    },
    done: s => s.found && 'sky',
    draw: s => [
      beside('split', plate('chart', [540, 545], skyDraw(s), `The northern sky at ${HOURS[s.hour]}: the Plough, Cassiopeia and three stars marked A, B and C.`), [
      text('q', s.found ? 'B is Polaris. Change the time again: it is the only one that stays.' : s.wrong ? `${s.wrong} moves. Change the time and look for the star that stays where it is.` : 'Turn the sky, then say which star is Polaris.', 'h3'),
      row('hours', Object.entries(HOURS).map(([h, l]) => button(`show_${h}`, l, `Show the sky at ${l} on 15 January.`, +h === s.hour))),
      text('where', '15 January, facing north from 52 degrees north. The clock is your only control.', 'small'),
      ...(s.found ? [] : [row('picks', ['A', 'B', 'C'].map(l => button(`pick_${l.toLowerCase()}`, `Star ${l}`, `Say that star ${l} is Polaris.`)))]),
      ], 50),
    ],
  },
  worked: {
    start: { step: 1, p: 0.286, own: false, odd: '' },
    next(s, e) {
      if (e.action === 'next_step' && s.step < 3) return { ...s, step: s.step + 1 }
      if (e.action === 'measure') {
        // a text field: a surface's number field takes no `step`, so the browser refuses every decimal
        const p = Number(String(e.input?.parallax ?? '').replace(',', '.'))
        if (!(p >= 0.001 && p <= 0.77)) return { ...s, odd: 'No star has a parallax above 0.77, and below 0.001 this method needs a spacecraft. Try something between.' }
        return { step: 3, p, own: true, odd: '' }
      }
    },
    done: s => s.own && 'parallax',
    draw: s => {
      const pc = 1 / s.p
      const n = (x, d = 2) => x.toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: x < 100 ? d : 0 })
      const x = Math.round(330 + Math.min(330, Math.log10(pc) * 150))
      return [
        beside('split', plate('chart', [760, 400], `star Sun 120 200 11 below; arc 120 200 100 0 360; star .e1 120 100 6; star .e2 120 300 6; star .s ${x} 200 9 hot; line 130 102 ${x - 12} 196; line 130 298 ${x - 12} 204; note ${Math.min(x - 40, 560)} 150 34 hot p = ${s.p}`, 'Sight lines from both sides of the Earth\'s orbit meet at the star.'), [
        text('q', s.own ? `Your star: a parallax of ${s.p} arcseconds` : 'Worked example: 61 Cygni', 'h3'),
        text('s1', `1. The star shifts by ${n(s.p * 2, 3)} arcseconds between January and July. Half of that is p: ${s.p}.`),
        ...(s.step > 1 ? [text('s2', `2. Divide one by it: 1 ÷ ${s.p} = ${n(pc)} parsecs.`)] : []),
        ...(s.step > 2 ? [text('s3', `3. A parsec is 3.26 light years, so the light you see left the star ${n(pc * 3.2616, 1)} years ago.`)] : []),
        ...(s.step < 3
          ? [row('go', [button('next_step', 'Show the next step', 'Show the next step of the worked example.', true)])]
          : [
              { id: 'measure', kind: 'form', action: { name: 'measure', description: 'Work the example again for a parallax of your own.' }, style: { base: { gap: 14, direction: 'row', align: 'end', wrap: true, margin: [10, 0, 0, 0] } }, children: [
                { id: 'par', kind: 'field', props: { key: 'parallax', input: 'text', label: 'Your star\'s parallax, in arcseconds', placeholder: 'Sirius is 0.379', required: true }, style: { base: { width: 'fill', size: 17, color: 'ink', bg: { style: 'canvas' }, border: { width: 1, color: 'muted' }, radius: 3, padding: [11, 14, 11, 14] } } },
                { ...button('work', 'Work it out', '', true), action: undefined },
              ] },
              ...(s.odd ? [text('odd', s.odd, 'body', { style: { base: { color: 'brand' } } })] : []),
            ]),
        ]),
      ]
    },
  },
}
for (const [name, asks] of Object.entries(QUIZ))
  PANELS[name === 'colour' ? 'test' : name] = {
    start: { at: 0, pick: -1, score: 0 },
    next(s, e) {
      const pick = ['answer_a', 'answer_b', 'answer_c'].indexOf(e.action)
      if (pick >= 0 && s.pick < 0 && s.at < asks.length) return { ...s, pick, score: s.score + (pick === asks[s.at][2]) }
      if (e.action === 'next_question' && s.pick >= 0) return { ...s, at: s.at + 1, pick: -1 }
      if (e.action === 'start_again') return { at: 0, pick: -1, score: 0 }
    },
    done: s => s.at === asks.length && name === 'colour' && 'colour',
    draw(s) {
      if (s.at === asks.length)
        return [text('q', `${s.score} out of ${asks.length}`, 'h2'), text('why', s.score === asks.length ? 'Nothing left to mark. Go outside.' : 'Read the page once more, then have another go.'), row('go', [button('start_again', 'Start again', 'Start the questions again.')])]
      const [q, answers, right, why] = asks[s.at]
      const said = s.pick >= 0
      return [
        text('no', `question ${s.at + 1} of ${asks.length}`, 'hand'),
        text('q', q, 'h3'),
        ...(said
          ? [text('mark', s.pick === right ? 'Yes.' : `Not quite. It is: ${answers[right]}.`, 'lead', { style: { base: { weight: 700 } } }), text('why', why), row('go', [button('next_question', s.at + 1 === asks.length ? 'See your score' : 'Next question', 'Go on.', true)])]
          : [column('answers', answers.map((a, i) => button(`answer_${'abc'[i]}`, a, `Answer: ${a}`)), { gap: 10, align: 'start' })]),
      ]
    },
  }

export const panels = Object.keys(PANELS)
export const start = panel => PANELS[panel].start
/** The next state, or undefined for an event this page does not offer. */
export const next = (panel, state, event) => PANELS[panel].next(state, event)
export const done = (panel, state) => PANELS[panel].done(state) || undefined
/** The heading of a finished lesson has an id that islands/tick.js knows. */
export const page = (panel, state) => column('page', JSON.parse(JSON.stringify(PANELS[panel].draw(state)).replace('"id":"q"', `"id":"${done(panel, state) ? `ticked${done(panel, state)}` : 'q'}"`)), { bg: { style: 'sheet' }, border: { width: 1, color: { style: 'line' } }, padding: [28, 28, 28, 28], queryWidth: true })
