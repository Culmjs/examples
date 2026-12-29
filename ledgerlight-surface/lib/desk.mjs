// The house style and the limits of every surface the copilot may draw.
import { createRegistry, emptySite } from '@culmjs/core'
import { createSurface, describeSurface } from '@culmjs/surface'

export const registry = createRegistry()
const text = 'text'
registry.use({
  name: 'ledger',
  version: 1,
  api: [2],
  runs: ['load', 'build'],
  trust: 'declarative',
  sources: [
    {
      name: 'invoices',
      key: 'no',
      guide: 'Unpaid invoices, oldest first.',
      fields: { no: text, client: text, amount: text, detail: text, late: text, remind: text, paid: text },
      sample: [],
    },
    {
      name: 'checks',
      key: 'key',
      guide: 'The jobs that close a month.',
      fields: { key: text, task: text, note: text, button: text, done: 'boolean' },
      sample: [],
    },
    {
      name: 'sales',
      key: 'no',
      guide: 'The last six sales rung up today, newest first.',
      fields: { no: text, time: text, item: text, amount: text },
      sample: [],
    },
  ],
})

export const profile = {
  kinds: ['column', 'row', 'text', 'button', 'divider', 'list', 'form', 'field', 'details', 'shape', 'icon'],
  blocks: [],
  layout: 'tablet',
  elements: 160,
  depth: 8,
}

const font = (family, kind, files) => ({
  family,
  kind,
  licence: 'OFL-1.1',
  source: 'https://fontsource.org',
  files,
})
const fonts = {
  besley: font('Besley', 'serif', [
    { weight: [400, 900], style: 'normal', file: '400-900.woff2' },
    { weight: [400, 900], style: 'italic', file: '400-900-italic.woff2' },
  ]),
  'instrument-sans': font('Instrument Sans', 'sans', [
    { weight: [400, 700], style: 'normal', file: '400-700.woff2' },
  ]),
  'spline-sans-mono': font('Spline Sans Mono', 'mono', [
    { weight: [300, 700], style: 'normal', file: '300-700.woff2' },
  ]),
}

const look = scheme => ({
  id: 'daybook',
  name: 'Day book',
  family: 'Classic',
  brand: '#1f5a48',
  ink: '#231c13',
  bg: '#f5eddc',
  accent: '#a5341f',
  darkBg: '#171a22',
  darkInk: '#ece4d2',
  darkBrand: '#8cc4ab',
  headingFont: 'up:besley',
  bodyFont: 'up:instrument-sans',
  corners: 2,
  dark: scheme,
})

const styles = {
  colors: [
    { id: 'pencil', name: 'Red pencil', value: '#a5341f', darkValue: '#f09a83' },
    { id: 'faded', name: 'Faded ink', value: '#655a48', darkValue: '#b5ab97' },
    { id: 'rule', name: 'Ruling', value: '#cfc3a9', darkValue: '#3a3f4d' },
  ],
  text: [
    { id: 'figure', name: 'Figure', decl: { font: 'up:besley', size: 46, weight: 500, lineHeight: 1.05, letterSpacing: -0.02 } },
    { id: 'title', name: 'Title', decl: { font: 'up:besley', size: 21, weight: 600, lineHeight: 1.25 } },
    { id: 'body', name: 'Body', decl: { font: 'up:instrument-sans', size: 16, lineHeight: 1.5 } },
    { id: 'note', name: 'Note', decl: { font: 'up:instrument-sans', size: 14, lineHeight: 1.45, color: { style: 'faded' } } },
    { id: 'sum', name: 'Sum', decl: { font: 'up:spline-sans-mono', size: 15, lineHeight: 1.5 } },
  ],
  space: { xs: 4, s: 8, m: 16, l: 24, xl: 40, '2xl': 64 },
  shadows: [],
}

const make = options => {
  const made = createSurface({ registry, fonts, fontBase: '/fonts', ...options })
  if (!made.ok) throw new Error(made.problems.map(p => `${p.path ?? ''} ${p.message}`).join('\n'))
  return made.surface
}

export const openSurface = ({ scheme, layout, data }) => {
  // without centreMaxWidth every added child stretches, and `align` on a row or column does nothing
  const document = { ...emptySite('Ledgerlight', look(scheme)), styles, centreMaxWidth: true }
  document.pages[0].root.style = { base: { gap: 24 } }
  return make({ profile: { ...profile, layout }, document, data })
}

/** A look cannot change on a live surface: the document moves to a new one, and the mount keeps typed text. */
export const restyle = (surface, { scheme, layout, data }) => {
  const { document, revision } = surface.state()
  return make({
    profile: { ...profile, layout },
    document: { ...document, look: look(scheme) },
    revision,
    data,
  })
}

/** What a real model would be given. `describeSurface` knows nothing of text styles, charts or button labels from rows. */
export const prompt = () => {
  const made = describeSurface(registry, profile, { spelling: 'outline' })
  if (!made.ok) throw new Error(made.problems[0].message)
  return `${made.text}

House style:
- textStyle on a text is figure, title, body, note or sum (sum is for money in columns).
- Colours of the house: {"style":"pencil"} for what is late or wrong, {"style":"faded"}, {"style":"rule"}.
- A chart is shape.id label="what it shows" geometry={"type":"chart","chart":"bar","view":[720,260],"legend":true,"labels":["Jan"],"series":[{"name":"In","values":[1.5]}]}; chart is bar, line, area or spark.
- A button takes its label from a row with $bind={"label":{"from":"item","field":"paid"}}.
- Live totals: runs=[{"text":"","bind":{"from":"site","field":"owed.total"}}]. Fields: owed.total, owed.count, close.left, till.total, till.count.`
}
