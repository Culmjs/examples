// The pictures: each is one `shape` of kind scene, drawn from house colours so it follows the dark scheme.
const c = (style, alpha) => ({ style, ...(alpha !== undefined && { alpha }) })
const sky = (from, to) => ({ rect: [0, 0, 400, 240], fill: { from, to, angle: 180 } })
const sun = (x, y, r = 24) => ({ circle: [x, y, r], fill: c('sun') })
const land = (y, amp, freq, fill, phase = 0) => ({ wave: { y, amp, freq, phase, closeBottom: true }, fill })
const house = (x, y, w, fill) => ({ path: `M${x} 240V${y}L${x + w / 2} ${y - w * 0.32}L${x + w} ${y}V240Z`, fill })

// written out one by one
const times = (n, step, mark) => Array.from({ length: n }, (_, i) => mark(i * step))

const marks = {
  roofs: [sky(c('sky'), c('card')), sun(312, 62), land(150, 16, 1.2, c('sea', 0.35)), house(20, 146, 78, c('wall')), house(92, 122, 70, c('coral')), house(158, 150, 84, c('wall')), house(236, 128, 66, c('navy')), house(298, 156, 88, c('coral', 0.75)), ...times(2, 20, x => ({ rect: [112 + x, 142, 12, 18, 6], fill: c('card') })), ...times(2, 22, x => ({ rect: [184 + x, 170, 12, 18, 6], fill: c('sea') }))],
  river: [sky(c('sky'), c('card')), sun(86, 74), land(142, 5, 1, c('sea', 0.4), 3), { path: 'M264 158V84h10v-12h10v12h12v-12h10v12h10v74Z', fill: c('wall') }, { path: 'M256 158h70v10h-70Z', fill: c('navy') }, land(166, 5, 3, c('sea')), land(196, 5, 2.4, c('navy'), 1.6), { path: 'M112 172l54 0-10 14h-34Z M138 168V118l28 46Z', fill: c('coral') }],
  hills: [sky(c('sky'), c('card')), sun(330, 58, 18), land(150, 26, 1, c('sea', 0.45)), { path: 'M168 126V78h16v-14l10-14 10 14v14h26v-22l10-14 10 14v22h14v48Z', fill: c('coral') }, ...times(2, 24, x => ({ rect: [204 + x, 92, 12, 18, 6], fill: c('sun') })), land(156, 30, 1.1, c('sea'), 2), land(196, 16, 1.6, c('navy'), 1)],
  beach: [sky(c('sky'), c('card')), sun(200, 96, 34), { rect: [0, 124, 400, 60], fill: c('sea') }, land(142, 4, 4, c('sky', 0.5)), land(170, 8, 1.2, c('sun', 0.55), 4), { path: 'M286 196V136 M252 142q34-34 68 0Z', fill: c('coral'), stroke: { color: c('navy'), width: 3 } }, { rect: [228, 194, 40, 7, 3], fill: c('coral', 0.7) }],
  tram: [sky(c('sky'), c('card')), sun(58, 60, 20), house(12, 120, 90, c('wall')), house(302, 108, 86, c('coral', 0.7)), { rect: [0, 206, 400, 34], fill: c('navy') }, { rect: [122, 98, 164, 92, 14], fill: c('sun') }, ...times(4, 35, x => ({ rect: [138 + x, 112, 26, 34, 5], fill: c('card') })), { rect: [122, 158, 164, 10], fill: c('coral') }, ...times(2, 92, x => ({ circle: [158 + x, 196, 13], fill: c('slate') }))],
}
export const scene = (name, label) => ({ ...(label && { label }), geometry: { type: 'scene', view: [400, 240] }, fit: 'cover', marks: marks[name] })

// a map is a drawing: no kind of a surface shows a real one
const at = p => [(p[0] / 100) * 400, (p[1] / 100) * 240]
export const map = pins => ({
  label: 'A sketch map of Lisbon and the river, with four places on the route',
  geometry: { type: 'scene', view: [400, 240] },
  fit: 'cover',
  marks: [
    { rect: [0, 0, 400, 240], fill: c('sky', 0.55) },
    { curve: { points: [[-10, 206], [70, 190], [150, 172], [230, 158], [300, 120], [410, 84], [410, 260], [-10, 260]], closed: true, tension: 0.4 }, fill: c('sea', 0.55) },
    { curve: { points: [[180, -10], [176, 60], [184, 110], [196, 162]], tension: 0.5 }, fill: 'none', stroke: { color: c('wall'), width: 7 } },
    { curve: { points: [[-10, 90], [90, 104], [180, 96], [290, 60], [410, 20]], tension: 0.5 }, fill: 'none', stroke: { color: c('wall'), width: 6 } },
    { curve: { points: [[-10, 170], [90, 160], [190, 140], [270, 112], [350, 74], [410, 50]], tension: 0.5 }, fill: 'none', stroke: { color: c('wall'), width: 6 } },
    { circle: [96, 58, 26], fill: c('sea', 0.25) },
    { curve: { points: [at(pins[1].at), at(pins[0].at), at(pins[2].at), at(pins[3].at)], tension: 0.5 }, fill: 'none', stroke: { color: c('coral'), width: 3, dash: [2, 7] } },
    { label: 'Rio Tejo', at: [292, 192], size: 13, weight: 600, fill: c('navy') },
  ],
})

/** The ring of the budget. Drawn as arcs, so each slice has its own colour. */
export const RING = ['navy', 'coral', 'sun', 'sea', 'slate']
export const ring = (parts, label) => {
  const all = parts.reduce((n, v) => n + v, 0)
  let from = 0
  const arcs = parts.map((v, i) => {
    const end = from + (v / all) * 360
    const mark = { arc: { cx: 120, cy: 120, r: 112, inner: 70, start: from + 1, end: end - 1 }, fill: c(RING[i]) }
    from = end
    return mark
  })
  return { label, geometry: { type: 'scene', view: [240, 240] }, marks: arcs }
}
