// Itinera's look, limits and data sources: everything a surface is made with.
import { createRegistry, emptySite } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'

export const registry = createRegistry()
registry.use({
  name: 'itinera',
  version: 1,
  api: [2],
  runs: ['build'],
  trust: 'declarative',
  sources: [
    {
      name: 'costs',
      key: 'line',
      guide: 'The trip budget, one row per kind of cost, in euros.',
      fields: { line: 'text', note: 'text', each: 'text', total: 'text', over: 'boolean' },
      sample: [],
    },
    {
      name: 'stays',
      key: 'id',
      guide: 'Rooms that are free on the dates asked for.',
      fields: { id: 'text', name: 'text', where: 'text', price: 'text', button: 'text' },
      sample: [],
    },
  ],
})

export const profile = {
  kinds: ['column', 'row', 'box', 'grid', 'list', 'table', 'table-row', 'table-cell', 'text', 'icon', 'button', 'divider', 'form', 'field', 'details', 'shape'],
  blocks: [],
  layout: 'desktop',
  elements: 160,
  depth: 8,
}

const font = (family, weight, file) => ({
  family,
  kind: 'sans',
  licence: 'OFL-1.1',
  source: 'https://fontsource.org',
  files: [{ weight, style: 'normal', file }],
})
export const fonts = {
  'familjen-grotesk': font('Familjen Grotesk', [400, 700], '400-700.woff2'),
  figtree: font('Figtree', [300, 900], '300-900.woff2'),
}

export const look = (dark = 'auto') => ({
  id: 'itinera',
  name: 'Itinera',
  family: 'Classic',
  brand: '#17335c',
  ink: '#14243d',
  bg: '#f6fafd',
  accent: '#c8412f',
  darkBg: '#0c1626',
  darkInk: '#e8f0fa',
  darkBrand: '#a9cdf5',
  headingFont: 'up:familjen-grotesk',
  bodyFont: 'up:figtree',
  corners: 18,
  dark,
})

export const styles = {
  colors: [
    { id: 'card', name: 'Card', value: '#ffffff', darkValue: '#15233a' },
    { id: 'wall', name: 'Painted wall', value: '#ffffff', darkValue: '#486690' },
    { id: 'sky', name: 'Sky', value: '#dcecf9', darkValue: '#1c3354' },
    { id: 'navy', name: 'Navy', value: '#17335c', darkValue: '#a9cdf5' },
    { id: 'onnavy', name: 'On navy', value: '#ffffff', darkValue: '#0c1626' },
    { id: 'coral', name: 'Coral', value: '#c8412f', darkValue: '#ff9c89' },
    { id: 'sun', name: 'Late sun', value: '#e5a13a', darkValue: '#f2bd68' },
    { id: 'sea', name: 'Sea', value: '#3b82a8', darkValue: '#6fb6da' },
    { id: 'slate', name: 'Slate', value: '#52647d', darkValue: '#a6b6cc' },
    { id: 'hair', name: 'Hairline', value: '#d3e0ec', darkValue: '#2b3d59' },
  ],
  text: [
    { id: 'title', name: 'Title', decl: { font: 'up:familjen-grotesk', size: 34, weight: 600, lineHeight: 1.12, letterSpacing: -0.02 } },
    { id: 'head', name: 'Card head', decl: { font: 'up:familjen-grotesk', size: 21, weight: 600, lineHeight: 1.25 } },
    { id: 'body', name: 'Body', decl: { font: 'up:figtree', size: 16, lineHeight: 1.5 } },
    { id: 'note', name: 'Note', decl: { font: 'up:figtree', size: 14, lineHeight: 1.45, color: { style: 'slate' } } },
    { id: 'sum', name: 'Sum', decl: { font: 'up:familjen-grotesk', size: 17, weight: 600, lineHeight: 1.4 } },
  ],
  space: { xs: 4, s: 8, m: 16, l: 24, xl: 40, '2xl': 64 },
  shadows: [{ id: 'lift', name: 'Lift', value: { x: 0, y: 10, blur: 30, spread: -14, color: '#17335c40' } }],
}

/** A surface in the house look: empty, or the saved `document` in another scheme. `centreMaxWidth` stops the root stretching its children, so `align` works. */
export const open = ({ layout = 'desktop', dark, data = { rows: {} }, id, document: saved, revision, pad = 0, profile: p } = {}) => {
  const document = saved ? { ...saved, look: look(dark) } : { ...emptySite('Itinera', look(dark)), styles, centreMaxWidth: true }
  if (!saved) document.pages[0].root.style = { base: { gap: 22, padding: pad } }
  const made = createSurface({ registry, fonts, fontBase: '/fonts', profile: { ...profile, layout, ...p }, document, revision, data, ...(id && { id }) })
  if (!made.ok) throw new Error(made.problems.map(x => `${x.code} ${x.rule ?? ''} ${x.path ?? ''} ${x.message}`).join('\n'))
  return made.surface
}
