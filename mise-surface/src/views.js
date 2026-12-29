// Each view is a plain function from the app's state to one Culm node. app.js swaps it in; the mount keeps what did not change.
import { AISLES, DAYS, MEALS, RECIPES, amount, byId, servingsOf, shopping } from './data.js'

const c = style => ({ style })
const px = n => ({ n, unit: 'px' })
const text = (id, t, base = {}, props = {}, more = {}) => ({ id, kind: 'text', props: { runs: typeof t === 'string' ? [{ text: t }] : t, ...props }, style: { base, ...more } })
const box = (kind, id, base, children, props, more) => ({ id, kind, ...(props && { props }), style: { base, ...more }, children })
const col = (...a) => box('column', ...a)
const row = (...a) => box('row', ...a)
const act = (name, description = name) => ({ name, description })
const h1 = (id, t, base) => text(id, t, { size: 40, lineHeight: 1.1, balance: true, ...base }, { level: 'h1' }, { phone: { size: 32 } })
const small = (id, t, base, props) => text(id, t, { size: 15, color: c('faded'), ...base }, props)
const line = color => ({ width: 1, color })
const fade = { what: 'colour', ms: 160, ease: 'out' }
const ring = { outline: { color: 'brand', width: 2, offset: 2 } }

const button = (id, label, name, { props, base, ...layers } = {}) => ({
  id, kind: 'button', props: { label, ...props }, ...(name && { action: act(name) }),
  style: {
    base: { padding: [9, 16, 9, 16], minHeight: px(44), radius: 6, size: 16, border: line(c('rule')), bg: c('paper'), color: c('inkc'), transition: fade, justify: 'center', align: 'center', ...base },
    hover: { borderColor: c('tomato') }, focus: ring, disabled: { opacity: 0.45 }, ...layers,
  },
})
const solid = { base: { bg: c('tomato'), color: c('ontomato'), border: line(c('tomato')), weight: 600 }, hover: { bg: { mix: [c('tomato'), c('inkc'), 18] } } }
const card = { bg: c('paper'), border: line(c('rule')), radius: 6, shadow: { x: 0, y: 2, blur: 0, spread: 0, color: { style: 'inkc', alpha: 0.08 } } }
const phone = s => s.layout === 'phone'

export function masthead(s) {
  const nav = [['plan', 'Week', '#/'], ['cook', 'Recipes', '#/recipe/shakshuka'], ['shop', 'Shopping', '#/shopping'], ['store', 'Pantry', '#/pantry']]
  const left = shopping(s).filter(g => !g.done).length
  const undo = button('undo', 'Undo', 'undo', { props: { disabled: !s.undo } })
  return row('v', { justify: 'between', align: 'center', gap: 16, wrap: true, padding: [18, 48, 18, 48], borderBottom: { width: 3, style: 'double', color: c('tomato') } }, [
    row('brand', { gap: 10, align: 'baseline' }, [
      text('mark', 'Mise', { size: 30, weight: 700, color: 'brand', font: 'up:literata', italic: true, lineHeight: 1 }, { level: 'span' }),
      ...(s.layout === 'desktop' ? [small('tag', 'the week, laid out', { italic: true })] : []),
      ...(phone(s) ? [undo] : []),
    ], undefined, { phone: { direction: 'row', width: 'fill', justify: 'between', align: 'center' } }),
    row('nav', { gap: 4, align: 'center', wrap: true }, [
      ...nav.map(([id, label, url]) => ({
        id: 'n' + id, kind: 'button', props: { label: id === 'shop' && left ? `${label} (${left})` : label, link: { url }, ...(s.view === id && { current: true }) },
        style: {
          base: { padding: [10, 12, 10, 12], minHeight: px(44), size: 16, radius: 6, color: c('inkc'), align: 'center', transition: fade },
          hover: { bg: { style: 'tomato', alpha: 0.1 } }, focus: ring,
          current: { color: c('tomato'), weight: 700, bg: { style: 'tomato', alpha: 0.12 } },
          phone: { padding: [10, 8, 10, 8] },
        },
      })),
      ...(phone(s) ? [] : [undo]),
    ], { as: 'nav' }, { phone: { direction: 'row' } }),
  ], undefined, { tablet: { padding: [16, 28, 16, 28] }, phone: { direction: 'row', padding: [14, 16, 10, 16], gap: 4 } })
}

const page = (children, base) => col('v', { gap: 28, padding: [36, 48, 72, 48], queryWidth: true, ...base }, children, undefined, { tablet: { padding: [28, 28, 56, 28] }, phone: { padding: [22, 16, 48, 16], gap: 20 } })

export function planView(s) {
  const pick = s.pick
  const tray = pick && col('tray', { ...card, padding: 18, gap: 12, border: { width: 1, style: 'dashed', color: c('tomato') } }, [
    text('traytitle', `What is for ${MEALS[pick.split('-')[1]].toLowerCase()} on ${DAYS[pick.split('-')[0]]}?`, { size: 22 }, { level: 'h2' }),
    row('choices', { gap: 8, wrap: true }, [
      ...RECIPES.map(r => button('c' + r.id, r.name, `choose-${r.id}`, s.plan[pick] === r.id ? solid : {})),
    ], undefined, { phone: { direction: 'row' } }),
    row('trayend', { gap: 8, wrap: true }, [
      button('clear', 'Leave it empty', 'clear-slot', { props: { disabled: !s.plan[pick] } }),
      button('close', 'Close', 'close-tray'),
    ], undefined, { phone: { direction: 'row' } }),
  ])
  const n = Object.keys(s.plan).length
  return page([
    row('head', { justify: 'between', align: 'end', gap: 16, wrap: true }, [
      col('ht', { gap: 6 }, [h1('title', 'This week'), small('sub', n ? `${n} ${n === 1 ? 'meal' : 'meals'} planned. Press a meal to change it.` : 'Nothing planned yet. Press a meal to begin.')]),
      button('toshop', 'See the shopping list', null, { ...solid, props: { link: { url: '#/shopping' } } }),
    ], undefined, { phone: { align: 'start' } }),
    ...(tray && !phone(s) ? [tray] : []),
    { id: 'week', kind: 'grid', props: { cols: 7, tabletCols: 2, phoneCols: 1 }, style: { base: { gap: 12 }, tablet: { gap: 14 } }, children: DAYS.map((d, i) => {
      const today = i === s.today
      return col('d' + i, { ...card, padding: 12, gap: 10, borderTop: { width: 4, color: today ? c('tomato') : c('rule') } }, [
        row('dh' + i, { gap: 8, align: 'center', justify: 'between' }, [
          text('dn' + i, phone(s) || s.layout === 'tablet' ? d : d.slice(0, 3), { size: 20, color: today ? c('tomato') : c('inkc') }, { level: 'h2' }),
          ...(today ? [text('now', 'Today', { size: 13, color: c('tomato'), animate: 'pulse' }, { level: 'span' })] : []),
        ], undefined, { phone: { direction: 'row' } }),
        ...MEALS.flatMap((m, j) => {
          const key = `${i}-${j}`, id = s.plan[key]
          return [col(`s${i}x${j}`, { gap: 2 }, [
            small(`m${i}x${j}`, m, { size: 13 }, { level: 'span' }),
            button(`p${i}x${j}`, id ? byId[id].name : 'Add', `pick-${key}`, {
              base: { width: 'fill', textAlign: 'start', justify: 'start', padding: [8, 10, 8, 10], size: 15, lineHeight: 1.25, ...(id
                ? { bg: { style: byId[id].tint === 'herb' ? 'herb' : 'tomato', alpha: 0.1 }, border: line({ style: byId[id].tint === 'herb' ? 'herb' : 'tomato', alpha: 0.35 }) }
                : { bg: { style: 'paper', alpha: 0 }, color: c('faded'), border: { width: 1, style: 'dashed', color: c('rule') } }),
                ...(pick === key && { border: { width: 2, color: c('tomato') } }) },
            }),
          ]), ...(tray && phone(s) && pick === key ? [tray] : [])]
        }),
      ])
    }) },
  ])
}

const ringOf = (n, r, from) => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * 2 * Math.PI; return [Math.round(100 + r * Math.cos(a)), Math.round(100 + r * Math.sin(a))] })
const plate = ({ id, tint }) => ({
  id: 'plate', kind: 'shape',
  props: { label: 'A plate from above', fit: 'contain', geometry: { type: 'scene', view: [200, 200] }, marks: [
    { circle: [100, 104, 90], fill: { style: 'inkc', alpha: 0.12 } },
    { circle: [100, 100, 90], fill: c('paper'), stroke: { color: c('rule'), width: 2 } },
    { circle: [100, 100, 62], fill: tint === 'accent' ? '#e9c46a' : c(tint), opacity: 0.9 },
    // written out one by one
    ...(id === 'shakshuka'
      ? [...ringOf(5, 32, 0).map(([x, y]) => ({ circle: [x, y, 14], fill: '#fffaf0' })), ...ringOf(5, 32, 0).map(([x, y]) => ({ circle: [x + 1, y - 1, 6], fill: '#e9a92f' }))]
      : [...ringOf(7, 36, 0.2), ...ringOf(4, 16, 0.6)].map(([x, y]) => ({ circle: [x, y, 6.5], fill: '#fff1d2' }))),
    ...ringOf(9, 50, 0.3).map(([x, y]) => ({ circle: [x, y, 3.5], fill: '#6d9147' })),
  ] },
  style: { base: { width: px(168), height: px(168) }, phone: { width: px(112), height: px(112) } },
})

export function recipeView(s) {
  const r = byId[s.recipe], n = servingsOf(s, r.id), k = n / r.serves
  const tab = (id, label) => ({ id: 't' + id, kind: 'button', props: { label, tabs: 'tab' }, on: [{ on: 'click', do: { set: 'leaf', to: id } }],
    style: { base: { padding: [10, 16, 10, 16], minHeight: px(44), size: 17, color: c('faded'), borderBottom: { width: 3, color: { style: 'tomato', alpha: 0 } }, transition: fade }, hover: { color: c('tomato') }, focus: ring, when: [{ state: 'leaf', is: id, decl: { color: c('tomato'), weight: 700, borderBottom: { width: 3, color: c('tomato') } } }] } })
  const panel = (id, children) => ({ id: 'l' + id, kind: 'column', props: { tabs: 'panel' }, style: { base: { gap: 0, hidden: true, opacity: 0, transition: { what: 'opacity', ms: 220, ease: 'out', opening: true } }, when: [{ state: 'leaf', is: id, decl: { hidden: false, opacity: 1 } }] }, children })
  const shut = (id, name, label, children) => col(id, { gap: 8 }, [
    { ...button(id + 'b', label, null, { base: { width: 'fill', textAlign: 'start' } }), on: [{ on: 'click', do: { toggle: name } }] },
    col(id + 'p', { hidden: true, gap: 6, padding: 14, bg: { style: 'herb', alpha: 0.12 }, radius: 6 }, children, undefined, { when: [{ state: name, is: 'on', decl: { hidden: false } }] }),
  ])
  const shelf = col('shelf', { gap: 6, width: px(250) }, [
    text('sh', 'The notebook', { size: 20 }, { level: 'h2' }),
    ...RECIPES.map(x => row('r' + x.id, { justify: 'between', align: 'baseline', gap: 8, padding: [10, 12, 10, 12], radius: 6, transition: fade, ...(x === r ? { bg: { style: 'tomato', alpha: 0.12 } } : {}), borderBottom: { width: 1, color: c('rule') } }, [
      text('rn' + x.id, x.name, { size: 16, weight: x === r ? 700 : 400 }, { level: 'span', ...(x === r && { current: true }) }),
      small('rm' + x.id, `${x.minutes} min`, { size: 14, nowrap: true }, { level: 'span' }),
    ], { link: { url: `#/recipe/${x.id}` } }, { hover: { bg: { style: 'tomato', alpha: 0.08 } }, focus: { outline: { color: 'brand', width: 2, offset: -2 } }, phone: { direction: 'row' } })),
  ], { as: 'aside' }, { tablet: { width: 'fill' } })
  const scaler = col('scaler', { ...card, padding: 18, gap: 12 }, [
    text('sct', 'How many at the table?', { size: 20 }, { level: 'h2' }),
    row('step', { gap: 12, align: 'center', wrap: true }, [
      button('less', 'One serving less', 'less', { props: { disabled: n <= 1, icon: 'minus', iconOnly: true } }),
      text('count', `${n} ${n === 1 ? 'serving' : 'servings'}`, { size: 24, weight: 700, color: c('tomato'), minWidth: px(130), textAlign: 'center' }),
      button('more', 'One serving more', 'more', { props: { disabled: n >= 24, icon: 'plus', iconOnly: true } }),
      ...[2, 4, 8, 12].map(x => button('x' + x, String(x), `set-${x}`, { ...(x === n ? solid : {}), base: { ...(x === n ? solid.base : {}), minWidth: px(44), padding: [9, 10, 9, 10] } })),
    ], undefined, { phone: { direction: 'row' } }),
    // a new id for each new number: a field someone typed in keeps its text, whatever `value` a patch sets
    { id: 'exact', kind: 'form', action: act('servings', 'Set the servings'), style: { base: { direction: 'row', gap: 10, align: 'end' }, phone: { direction: 'row' } }, children: [
      { id: `sv${n}`, kind: 'field', props: { label: 'Or type a number, 1 to 24', key: 'servings', input: 'number', required: true, value: String(n) }, style: { base: { size: 15, width: px(210), color: c('faded') } } },
      button('setn', 'Scale', null),
    ] },
  ], { as: 'section' })
  return page([
    { id: 'spread', kind: 'row', style: { base: { gap: 36, align: 'start' }, tablet: { direction: 'column', gap: 28 } }, children: [
      ...(s.layout === 'desktop' ? [shelf] : []),
      { ...col('leaf', { gap: 24 }, [
        row('rh', { gap: 24, align: 'center', justify: 'between' }, [
          col('rt', { gap: 8 }, [h1('title', r.name), small('meta', `${r.minutes} minutes. Written for ${r.serves}.`), text('note', r.note, { italic: true, size: 18, color: c('herb') })]),
          plate(r),
        ], undefined, { phone: { direction: 'row', gap: 12 } }),
        scaler,
        { id: 'book', kind: 'column', state: [{ name: 'leaf', values: ['need', 'do'], initial: 'need' }], style: { base: { gap: 12 } }, children: [
          row('tabs', { gap: 4, borderBottom: line(c('rule')) }, [tab('need', 'Ingredients'), tab('do', 'Method')], { tabs: 'list' }, { phone: { direction: 'row' } }),
          panel('need', r.ingredients.map(g => row('g' + g.id, { justify: 'between', gap: 16, padding: [9, 4, 9, 4], borderBottom: { width: 1, style: 'dotted', color: c('rule') } }, [
            text('gn' + g.id, g.name, { size: 17 }), text('gq' + g.id, amount(g.qty * k, g.unit), { size: 17, weight: 700, nowrap: true }),
          ], undefined, { phone: { direction: 'row' } }))),
          panel('do', [{ id: 'steps', kind: 'list', props: { marker: 'decimal' }, style: { base: { gap: 12, padding: [6, 0, 6, 26] } }, children: r.steps.map((t, i) => box('box', 'st' + i, {}, [text('sx' + i, t, { size: 17, lineHeight: 1.55 })])) }]),
        ] },
        { id: 'keep', kind: 'details', props: { summary: 'Keeping and freezing', marker: 'none', markerMs: 220, foldOn: 'always', summaryIcon: { name: 'chevron-down', size: 18, turn: true, color: c('tomato') } },
          style: { base: { ...card, padding: 16, transition: { what: 'size', ms: 220, ease: 'out', opening: true }, summary: { gap: 8, transition: fade } }, hover: { summary: { color: c('tomato') } } }, children: [small('keept', r.keep, { size: 16, margin: [10, 0, 0, 0] })] },
        // two open notes: one Escape should close one of them
        { id: 'notes', kind: 'column', state: [{ name: 'spoons', values: 'on-off', initial: 'off' }, { name: 'ovens', values: 'on-off', initial: 'off' }],
          style: { base: { gap: 12 }, atWidth: [{ min: 640, decl: { direction: 'row' } }] }, children: [
            { ...shut('sp', 'spoons', 'Spoons and cups', [small('sp1', '1 tbsp is 15 ml, 1 tsp is 5 ml.'), small('sp2', 'A cup of flour is about 125 g, of sugar 200 g.')]), slot: { grow: 1, basis: { n: 0, unit: 'px' } } },
            { ...shut('ov', 'ovens', 'Oven marks', [small('ov1', '180 °C is 350 °F, or gas mark 4.'), small('ov2', 'Drop 20 °C for a fan oven.')]), slot: { grow: 1, basis: { n: 0, unit: 'px' } } },
          ] },
      ]), slot: { grow: 1, basis: { n: 0, unit: 'px' } } },
      ...(s.layout !== 'desktop' ? [shelf] : []),
    ] },
  ])
}

export function shopView(s) {
  const all = shopping(s), done = all.filter(g => g.done).length
  return page([
    row('head', { justify: 'between', align: 'end', gap: 16, wrap: true }, [
      col('ht', { gap: 6 }, [h1('title', 'Shopping list'), small('sub', all.length ? `${done} of ${all.length} in the basket. The pantry is already taken off.` : 'The pantry covers the whole week.')]),
      button('untick', 'Empty the basket', 'untick', { props: { disabled: !done } }),
    ], undefined, { phone: { align: 'start' } }),
    { id: 'aisles', kind: 'grid', props: { cols: 2, tabletCols: 2, phoneCols: 1 }, style: { base: { gap: 18 } }, children: AISLES.flatMap((a, i) => {
      const items = all.filter(g => g.aisle === a)
      return items.length ? [col('a' + i, { ...card, padding: 18, gap: 4 }, [
        text('an' + i, a, { size: 20, color: c('herb') }, { level: 'h2' }),
        ...items.map(g => ({
          id: 'i' + g.id, kind: 'button', props: { label: `${g.name}, ${amount(g.qty, g.unit)}${g.done ? ' (in the basket)' : ''}`, icon: g.done ? 'check' : 'plus' }, action: act(`tick-${g.id}`, 'Tick off'),
          style: {
            base: { width: 'fill', textAlign: 'start', justify: 'start', align: 'center', gap: 12, minHeight: px(46), padding: [8, 6, 8, 6], size: 17, iconSize: 18, color: g.done ? c('faded') : c('inkc'), strike: g.done, borderBottom: { width: 1, style: 'dotted', color: c('rule') }, transition: fade },
            hover: { bg: { style: 'herb', alpha: 0.12 } }, focus: ring,
          },
        })),
      ], { as: 'section' })] : []
    }) },
  ])
}

// The pantry is the one view drawn from rows: setData changes them, the template stays.
export const pantryView = () => page([
  col('ht', { gap: 6 }, [h1('title', 'Pantry'), small('sub', 'What is on the shelf comes off the shopping list.')]),
  { id: 'two', kind: 'column', style: { base: { gap: 20 }, atWidth: [{ min: 720, decl: { direction: 'row', align: 'start' } }] }, children: [
    { ...col('shelfbox', { ...card, padding: 18 }, [
      { id: 'jars', kind: 'list', props: { marker: 'none' }, repeat: { source: 'pantry', sort: { field: 'name', dir: 'asc' } }, style: { base: { gap: 0 } }, children: [
        row('jar', { gap: 12, align: 'center', justify: 'between', padding: [8, 0, 8, 0], borderBottom: { width: 1, style: 'dotted', color: c('rule') } }, [
          col('jart', { gap: 0 }, [
            text('jarn', [{ text: 'Jar', bind: { from: 'item', field: 'name' } }], { size: 17 }),
            small('jarq', [{ text: '1', bind: { from: 'item', field: 'amount' } }]),
          ]),
          { ...button('gone', 'Used up', 'used-up', { base: { size: 15 } }), bind: { label: { from: 'item', field: 'label' } } },
        ], undefined, { phone: { direction: 'row' } }),
      ] },
    ]), slot: { grow: 1, basis: { n: 0, unit: 'px' } } },
    { ...col('addbox', { ...card, padding: 18, gap: 10, width: px(320) }, [
      text('addt', 'Put something away', { size: 20 }, { level: 'h2' }),
      { id: 'add', kind: 'form', action: act('stock', 'Add to the pantry'), style: { base: { gap: 12 } }, children: [
        { id: 'aname', kind: 'field', props: { label: 'What is it?', key: 'name', required: true, placeholder: 'Red lentils' } },
        { id: 'aqty', kind: 'field', props: { label: 'How much?', key: 'qty', input: 'number', required: true } },
        { id: 'aunit', kind: 'field', props: { label: 'Unit (g, ml, tsp, or leave empty)', key: 'unit' } },
        button('addb', 'Put it on the shelf', null, solid),
      ] },
    ], undefined, { has: [{ child: 'form', decl: { bg: { mix: [c('paper'), c('herb'), 8] } } }], phone: { width: 'fill' } }) },
  ] },
])
