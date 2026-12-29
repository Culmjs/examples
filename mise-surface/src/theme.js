// The kitchen notebook: parchment, tomato and herb. Every alpha and mix reads a site colour, so both schemes follow.
export const look = {
  id: 'mise',
  name: 'Mise',
  family: 'Notebook',
  brand: '#a8321c',
  ink: '#33241a',
  bg: '#f4e9d3',
  accent: '#e9c46a',
  darkBg: '#1d1712',
  darkInk: '#f3e6cf',
  darkBrand: '#f0917a',
  headingFont: 'up:literata',
  bodyFont: 'up:literata',
  corners: 6,
  dark: 'auto',
  headingWeight: 600,
}
export const colors = [
  { id: 'paper', name: 'Paper', value: '#fffaf0', darkValue: '#2a211a' },
  { id: 'tomato', name: 'Tomato', value: '#a8321c', darkValue: '#f0917a' },
  { id: 'ontomato', name: 'On tomato', value: '#fffaf0', darkValue: '#2a120b' },
  { id: 'herb', name: 'Herb', value: '#46622f', darkValue: '#b1cc8f' },
  { id: 'inkc', name: 'Ink', value: '#33241a', darkValue: '#f3e6cf' },
  { id: 'faded', name: 'Faded ink', value: '#6b5645', darkValue: '#c3ae95' },
  { id: 'rule', name: 'Ruled line', value: '#dcc9a6', darkValue: '#4a3b2e' },
]
export const fonts = {
  literata: {
    family: 'Literata',
    kind: 'serif',
    licence: 'OFL-1.1',
    source: 'https://github.com/googlefonts/literata',
    // file names: weights, then "italic"
    files: [
      { weight: [200, 900], style: 'normal', file: '200-900.woff2' },
      { weight: [200, 900], style: 'italic', file: '200-900-italic.woff2' },
    ],
  },
}
