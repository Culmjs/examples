import { mountSurface } from '@culmjs/surface/mount'
import { ICONS } from '@culmjs/surface/client-icons'
import { DAYS, MEALS, RECIPES, amount, byId, seed, servingsOf } from './data.js'
import { colors, fonts, look } from './theme.js'
import { masthead, pantryView, planView, recipeView, shopView } from './views.js'

const t0 = performance.now()
const KEY = 'mise.v1'
const $ = id => document.getElementById(id)

// ---- state: ours, in localStorage. A surface has no store of its own.
const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s && s.plan && s.pantry && s.ticked && s.servings) return s
  } catch {}
  return seed()
}
let state = load()
const past = []
const ui = { view: 'plan', recipe: 'shakshuka', pick: null, layout: 'desktop', today: (new Date().getDay() + 6) % 7 }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { say('This browser will not let Mise save. Changes last until you close the tab.') } }
const say = words => { $('said').textContent = words }
const change = (words, next) => {
  past.push(state)
  if (past.length > 50) past.shift()
  state = { ...state, ...next }
  save(); draw(); say(words)
}

// ---- surfaces: one per view and one for the masthead, all on the client entry
const C = await import('@culmjs/surface/client')
const t1 = performance.now()
const registry = C.createRegistry({ limits: { depth: 16 } })
registry.use({
  name: 'mise', version: 1, api: [C.API_VERSION], runs: ['browser'], trust: 'declarative',
  sources: [{ name: 'pantry', key: 'id', fields: { id: 'text', name: 'text', amount: 'text', label: 'text' }, sample: [] }],
})
const layoutNow = () => (innerWidth <= 600 ? 'phone' : innerWidth <= 1024 ? 'tablet' : 'desktop')
ui.layout = layoutNow()
const kinds = ['column', 'row', 'grid', 'box', 'list', 'text', 'button', 'form', 'field', 'details', 'shape']
const TREES = { plan: planView, cook: recipeView, shop: shopView, store: pantryView, masthead }
const surfaces = {}
const rows = () => ({ rows: { pantry: state.pantry.map(p => ({ id: p.id, name: p.name, amount: amount(p.qty, p.unit) , label: `Use up ${p.name.toLowerCase()}` })) } })

const fail = (what, problems) => { throw new Error(`${what}: ${problems.map(p => `${p.code} ${p.path ?? p.nodeId ?? ''} ${p.message}`).join(' | ')}`) }
const facts = () => ({ ...state, ...ui, undo: past.length > 0 })

function surfaceOf(name) {
  if (surfaces[name]) return surfaces[name]
  const document = C.emptySite('Mise', look)
  document.styles = { colors, text: [], space: { xs: 4, s: 8, m: 12, l: 20, xl: 32, '2xl': 48 }, shadows: [] }
  document.pages[0].root.children = [withSlots(TREES[name](facts()))]
  const made = C.createSurface({ registry, document, icons: { minus: ICONS.minus, plus: ICONS.plus, check: ICONS.check }, fonts, fontBase: '/fonts/', data: rows(), profile: { kinds, blocks: [], layout: ui.layout, elements: 160, depth: 12 } })
  if (!made.ok) fail(name, made.problems)
  return (surfaces[name] = { surface: made.surface, layout: ui.layout, tree: JSON.stringify(document.pages[0].root.children[0]) })
}
// a stored document needs the slot and name an `add` may leave out
function withSlots(node) {
  return { name: node.id, slot: {}, ...node, ...(node.children && { children: node.children.map(withSlots) }) }
}

const mounts = { masthead: mountSurface($('masthead'), { onAction }), view: null }
function put(view, patch, surface) { if (!view.patch(patch)) view.patch(surface.snapshot()) }

/** Brings one surface up to the state: rows by setData, everything else by swapping its tree. The mount keeps what is the same. */
function update(name, view) {
  const held = surfaceOf(name), { surface } = held
  if (held.layout !== ui.layout) {
    const r = surface.setLayout(ui.layout)
    if (!r.ok) fail('setLayout', r.problems)
    held.layout = ui.layout
    put(view, r.patch, surface)
  }
  if (name === 'store') {
    const r = surface.setData(rows())
    if (!r.ok) fail('setData', r.problems)
    put(view, r.patch, surface)
    return
  }
  const node = withSlots(TREES[name](facts())), tree = JSON.stringify(node)
  if (tree === held.tree) return
  const at = { tree: surface.page.tree }
  const r = surface.apply([{ op: 'remove', ...at, id: 'v' }, { op: 'add', ...at, parent: surface.page.root, index: 0, node }])
  if (!r.ok) fail(name, r.problems)
  held.tree = tree
  put(view, r.patch, surface)
}

let shown
function draw() {
  const fresh = shown !== ui.view
  if (!mounts.view) { $('view').replaceChildren(); mounts.view = mountSurface($('view'), { onAction }) }
  if (fresh) mounts.view.patch(surfaceOf(ui.view).surface.snapshot())
  update(ui.view, mounts.view)
  if (!mounts.head) { mounts.masthead.patch(surfaceOf('masthead').surface.snapshot()); mounts.head = true }
  update('masthead', mounts.masthead)
  shown = ui.view
}

// ---- routes: `goTo` gives the address, the hash holds the view
const TITLES = { plan: 'This week', cook: 'Recipes', shop: 'Shopping list', store: 'Pantry' }
function route(first) {
  const hash = location.hash
  if (hash && !hash.startsWith('#/')) return
  const [, view, id] = hash.split('/')
  ui.pick = null
  ui.view = view === 'recipe' ? 'cook' : view === 'shopping' ? 'shop' : view === 'pantry' ? 'store' : 'plan'
  if (ui.view === 'cook') ui.recipe = byId[id] ? id : 'shakshuka'
  document.title = `${ui.view === 'cook' ? byId[ui.recipe].name : TITLES[ui.view]} | Mise`
  draw()
  if (first !== true) { scrollTo(0, 0); $('view').focus({ preventScroll: true }); say(document.title) }
}

// ---- what the person did
const inView = id => $('view').shadowRoot.querySelector(`[data-id="${CSS.escape(id)}"]`)
function onAction(e) {
  if (e.kind === 'goTo') {
    const to = new URL(e.href)
    if (to.origin === location.origin && to.hash.startsWith('#/')) location.hash = to.hash
    return
  }
  const [verb, ...rest] = e.action.split('-'), arg = rest.join('-')
  const serve = n => change(`${n} ${n === 1 ? 'serving' : 'servings'}`, { servings: { ...state.servings, [ui.recipe]: n } })
  const n = servingsOf(state, ui.recipe)
  if (e.action === 'undo') { if (past.length) { state = past.pop(); save(); draw(); say('Undone') } }
  else if (verb === 'pick') { ui.pick = arg; draw(); keep('c' + (state.plan[arg] ?? RECIPES[0].id)); inView('tray')?.scrollIntoView({ block: 'nearest' }) }
  else if (verb === 'choose' && byId[arg] && ui.pick) { const at = ui.pick; ui.pick = null; const [d, m] = at.split('-'); change(`${byId[arg].name} on ${DAYS[d]}, ${MEALS[m].toLowerCase()}`, { plan: { ...state.plan, [at]: arg } }); keep(slot(at)) }
  else if (e.action === 'clear-slot' && ui.pick) { const at = ui.pick, plan = { ...state.plan }; delete plan[at]; ui.pick = null; change('Meal removed', { plan }); keep(slot(at)) }
  else if (e.action === 'close-tray') { const at = ui.pick; ui.pick = null; draw(); if (at) keep(slot(at)) }
  else if (e.action === 'less' && n > 1) { serve(n - 1); if (n === 2) keep('more') }
  else if (e.action === 'more' && n < 24) { serve(n + 1); if (n === 23) keep('less') }
  else if (verb === 'set') serve(Number(arg))
  else if (e.action === 'servings') { const v = Math.round(e.input.servings); if (v >= 1 && v <= 24) { serve(v); keep('sv' + v) } else say('Servings go from 1 to 24.') }
  else if (verb === 'tick') change(state.ticked[arg] ? 'Back on the list' : 'In the basket', { ticked: { ...state.ticked, [arg]: !state.ticked[arg] } })
  else if (e.action === 'untick') { change('The basket is empty', { ticked: {} }); keep('title') }
  else if (e.action === 'used-up') change('Used up', { pantry: state.pantry.filter(p => p.id !== e.row) })
  else if (e.action === 'stock') stock(e.input)
}
const slot = at => `p${at.replace('-', 'x')}`
/** Focus moves by hand: a patch that disables or removes the focused element drops it. */
const keep = id => { const el = inView(id); (el?.querySelector('input') ?? el)?.focus(); if (el && !$('view').shadowRoot.activeElement) $('view').focus({ preventScroll: true }) }

const KNOWN = Object.fromEntries(RECIPES.flatMap(r => r.ingredients).map(g => [g.name.toLowerCase(), g]))
function stock({ name, qty, unit = '' }) {
  const clean = String(name ?? '').trim().slice(0, 60)
  if (!clean || !(qty > 0)) return say('Give it a name and an amount above zero.')
  const known = KNOWN[clean.toLowerCase()]
  const id = known?.id ?? 'own ' + clean.toLowerCase()
  const u = String(unit).trim().slice(0, 12) || known?.unit || ''
  const had = state.pantry.find(p => p.id === id && p.unit === u)
  change(`${clean} is on the shelf`, { pantry: [...state.pantry.filter(p => p.id !== id), { id, name: known?.name ?? clean, unit: u, qty: (had?.qty ?? 0) + qty }] })
  $('view').shadowRoot.querySelector('form').reset()
  keep('aname')
}

addEventListener('hashchange', route)
addEventListener('resize', () => { const l = layoutNow(); if (l !== ui.layout) { ui.layout = l; draw() } })
addEventListener('storage', e => { if (e.key === KEY) { state = load(); draw() } })
route(true)
const t2 = performance.now()
