// starling-plot: one block, `starling.plot`, whose `draw` setting is a tiny drawing language. Nothing here runs in the browser.
//
//   star NAME X Y SIZE [hot|open|quiet] [left|above|below]   a star and its name ("_" is a space, a leading "." hides the name)
//   join NAME NAME            a pencilled constellation line
//   line X1 Y1 X2 Y2 [dash]   a ruled line        arrow X1 Y1 X2 Y2   a red pointer
//   curve X,Y X,Y ...         a drawn curve       ring X Y R          a red loop round something
//   arc CX CY R FROM TO       part of a circle    grid COLS ROWS      squared paper
//   note X Y SIZE [hot] words a handwritten note  tick X Y words      a small printed label
const VERBS = ['star', 'join', 'line', 'arrow', 'curve', 'ring', 'arc', 'grid', 'note', 'tick']
const HAND = 'up:reenie-beanie'
const C = { chalk: { style: 'starling-chalk' }, faint: { style: 'starling-faint' }, torch: { style: 'starling-torch' } }

// the same words always wobble the same way, so a build is repeatable
const wobbler = seed => {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0
  return amount => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0
    return (a / 4294967296 - 0.5) * 2 * amount
  }
}
const spline = (pts, closed) => {
  const at = i => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))])
  let d = `M${pts[0].join(' ')}`
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c].map(r1).join(' ')}`
  }
  return closed ? `${d}Z` : d
}
const r1 = n => Math.round(n * 10) / 10

/** Turns the drawing language into the `marks` of a Culm shape. Throws an Error that names the bad line. */
export function plot(text, { ink = C.chalk, faint = C.faint, hot = C.torch, font = HAND } = {}) {
  const w = wobbler(text)
  const stars = new Map()
  const under = []
  const over = []
  const lines = text.split(/[;\n]/).map(l => l.trim()).filter(Boolean)
  const pencil = (x1, y1, x2, y2, stroke) => {
    const len = Math.hypot(x2 - x1, y2 - y1)
    const amt = Math.min(2.2, len / 60)
    const at = t => [r1(x1 + (x2 - x1) * t + w(amt)), r1(y1 + (y2 - y1) * t + w(amt))]
    return { curve: { points: [[r1(x1), r1(y1)], at(0.35), at(0.7), [r1(x2), r1(y2)]] }, stroke }
  }
  const loop = (x, y, r, stroke) => {
    const points = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 - 1.1
      const q = r * (1 + w(0.07) + i * 0.012)
      return [r1(x + Math.cos(a) * q * 1.08), r1(y + Math.sin(a) * q * 0.94)]
    })
    return { curve: { points }, stroke }
  }
  lines.forEach((line, i) => {
    const [verb, ...args] = line.split(/\s+/)
    const bad = why => {
      throw new Error(`draw, line ${i + 1} ("${line}"): ${why}`)
    }
    const nums = n => {
      const v = args.slice(0, n).map(Number)
      if (v.length < n || !v.every(Number.isFinite)) bad(`${verb} needs ${n} numbers.`)
      return v
    }
    const find = name => stars.get(name) ?? bad(`no star "${name}" above it. Put stars before the lines that join them.`)
    if (verb === 'star') {
      const [name, ...rest] = args
      const [x, y, size] = rest.slice(0, 3).map(Number)
      if (![x, y, size].every(Number.isFinite)) bad('star needs a name, x, y and a size.')
      stars.set(name, [x, y, size])
      const isHot = rest.includes('hot')
      const paint = rest.includes('open')
        ? { fill: 'none', stroke: { color: ink, width: 1.6 } }
        : { fill: isHot ? hot : rest.includes('quiet') ? faint : ink }
      const blob = Array.from({ length: 7 }, (_, k) => {
        const a = (k / 7) * Math.PI * 2
        const q = size * (1 + w(0.16))
        return [r1(x + Math.cos(a) * q), r1(y + Math.sin(a) * q)]
      })
      over.push({ curve: { points: blob, closed: true }, ...paint })
      if (size >= 7)
        over.push(
          pencil(x - size * 1.8, y, x + size * 1.8, y, { color: isHot ? hot : ink, width: 1 }),
          pencil(x, y - size * 2, x, y + size * 2, { color: isHot ? hot : ink, width: 1 }),
        )
      if (!name.startsWith('.')) {
        const [dx, dy, anchor] = rest.includes('left')
          ? [-size * 1.8 - 6, 7, 'end']
          : rest.includes('above')
            ? [0, -size * 1.8 - 18, 'middle']
            : rest.includes('below')
              ? [0, size * 1.8 + 36, 'middle']
              : [size * 1.8 + 6, 7, 'start']
        over.push({ label: name.replaceAll('_', ' '), at: [r1(x + dx), r1(y + dy)], anchor, size: 34, font, fill: isHot ? hot : ink })
      }
    } else if (verb === 'join') {
      const [a, b] = [find(args[0]), find(args[1])]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const cut = s => Math.min(0.24, (s[2] + 6) / len)
      const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      under.push(pencil(...p(cut(a)), ...p(1 - cut(b)), { color: faint, width: 1.4 }))
    } else if (verb === 'line')
      under.push(pencil(...nums(4), { color: ink, width: 1.4, ...(args[4] === 'dash' && { dash: [5, 6] }) }))
    else if (verb === 'arrow') {
      const [x1, y1, x2, y2] = nums(4)
      const a = Math.atan2(y2 - y1, x2 - x1)
      const s = { color: hot, width: 2 }
      over.push(pencil(x1, y1, x2, y2, s))
      for (const d of [2.6, -2.6]) over.push(pencil(x2, y2, x2 + Math.cos(a + d) * 13, y2 + Math.sin(a + d) * 13, s))
    } else if (verb === 'curve') {
      const points = args.map(p => p.split(',').map(Number))
      if (points.length < 2 || !points.every(p => p.length === 2 && p.every(Number.isFinite))) bad('curve needs two or more x,y points.')
      under.push({ curve: { points }, stroke: { color: ink, width: 1.8 } })
    } else if (verb === 'ring') over.push(loop(...nums(3), { color: hot, width: 2 }))
    else if (verb === 'arc') {
      const [cx, cy, r, from, to] = nums(5)
      const n = Math.max(3, Math.ceil(Math.abs(to - from) / 24))
      const points = Array.from({ length: n + 1 }, (_, k) => {
        const a = ((from + ((to - from) * k) / n) * Math.PI) / 180
        return [r1(cx + Math.cos(a) * (r + w(1))), r1(cy + Math.sin(a) * (r + w(1)))]
      })
      under.push({ curve: { points }, stroke: { color: faint, width: 1.2, dash: [4, 6] } })
    } else if (verb === 'grid') {
      const [cols, rows] = nums(2)
      under.unshift({ grid: { cols, rows }, stroke: { color: faint, width: 0.6 }, opacity: 0.45 })
    } else if (verb === 'note' || verb === 'tick') {
      const [x, y] = nums(2)
      const size = verb === 'note' ? nums(3)[2] : 17
      let words = args.slice(verb === 'note' ? 3 : 2)
      const isHot = words[0] === 'hot' && words.length > 1
      if (isHot) words = words.slice(1)
      if (!words.length) bad(`${verb} needs some words.`)
      over.push({ label: words.join(' '), at: [x, y], size, ...(verb === 'note' && { font }), fill: isHot ? hot : ink })
    } else bad(`"${verb}" is not something it can draw. Use one of: ${VERBS.join(', ')}.`)
  })
  // a shape takes 64 marks, so strokes of one pen are written as one path
  const marks = []
  const pens = new Map()
  for (const m of [...under, ...over.filter(m => !m.label)]) {
    if (!m.curve) {
      marks.push(m)
      continue
    }
    const { curve, ...paint } = m
    const pen = JSON.stringify(paint)
    if (!pens.has(pen)) {
      const mark = { path: '', fill: 'none', ...paint }
      pens.set(pen, mark)
      marks.push(mark)
    }
    pens.get(pen).path += spline(curve.points, curve.closed)
  }
  return [...marks, ...over.filter(m => m.label)]
}

/** The shape node's props for one drawing. */
export const drawing = (text, view, label, paints) => ({
  geometry: { type: 'scene', view },
  marks: plot(text, paints),
  label,
})

const chart = {
  id: 'chart',
  kind: 'shape',
  slot: {},
  name: 'Chart',
  props: { geometry: { type: 'scene', view: [800, 500] }, label: 'A hand plotted chart', marks: plot('star Polaris 400 250 7 hot') },
  style: { base: { width: 'fill' } },
}
const caption = (color) => ({
  id: 'caption',
  slot: {},
  kind: 'text',
  name: 'Caption',
  props: { level: 'p', runs: [{ text: 'What the chart shows.' }] },
  style: { base: { size: 15, lineHeight: 1.5, color } },
})
const frame = (base, color) => ({
  id: 'root',
  slot: {},
  kind: 'column',
  name: 'Plot',
  style: { base: { width: 'fill', gap: 12, ...base } },
  children: [chart, caption(color)],
})

export default {
  name: 'starling-plot',
  version: 1,
  api: [2],
  runs: ['load', 'edit', 'build'],
  trust: 'declarative',
  styles: {
    namespace: 'starling',
    colors: [
      { id: 'starling-plate', name: 'Chart plate', value: '#12294f', darkValue: '#142850' },
      { id: 'starling-chalk', name: 'Chart chalk', value: '#e4ecf8', darkValue: '#d5e0f2' },
      { id: 'starling-faint', name: 'Chart faint line', value: '#8da6cf', darkValue: '#6f8abb' },
      { id: 'starling-torch', name: 'Red torch', value: '#ff7a59', darkValue: '#ff7a59' },
    ],
  },
  settingFns: {
    'starling.draw': {
      // the marks do not hold the words they were drawn from
      read: () => undefined,
      apply: (root, value) => {
        const shape = root.children.find(c => c.kind === 'shape')
        shape.props.marks = plot(value)
        return root
      },
    },
    'starling.size': {
      read: root => root.children.find(c => c.kind === 'shape')?.props.geometry.view.join(' '),
      apply: (root, value) => {
        const view = value.split(/\s+/).map(Number)
        if (view.length !== 2 || !view.every(n => n > 0)) throw new Error('size is two numbers, "800 500".')
        root.children.find(c => c.kind === 'shape').props.geometry.view = view
        return root
      },
    },
  },
  blocks: [
    {
      id: 'starling.plot',
      version: 1,
      name: 'Hand-plotted chart',
      category: 'content',
      guide: 'A star chart or graph drawn as if by hand. `draw` is one statement per line or semicolon: star, join, line, arrow, curve, ring, arc, grid, note, tick. Say what it shows in `label`.',
      looks: [
        { id: 'plate', name: 'Night plate', tree: frame({ bg: { style: 'starling-plate' }, padding: 24, radius: 3 }, { style: 'starling-chalk' }) },
        { id: 'bare', name: 'Drawing only', tree: { ...frame({ bg: { style: 'starling-plate' } }, { style: 'starling-chalk' }), children: [chart] } },
      ],
      settings: [
        { key: 'size', label: 'Width and height of the drawing', type: 'text', fn: 'starling.size' },
        { key: 'draw', label: 'What to draw', type: 'text', fn: 'starling.draw' },
        { key: 'label', label: 'What it shows, for screen readers', type: 'text', actions: [{ do: 'set', path: 'chart.props.label' }] },
        { key: 'caption', label: 'Caption', type: 'text', actions: [{ do: 'set', path: 'caption.props.runs' }] },
      ],
    },
  ],
}
