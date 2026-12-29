import { API_VERSION, createRegistry, emptySite } from '@culmjs/core'

export const ALDER_FONTS = {
  newsreader: {
    family: 'Newsreader',
    kind: 'serif',
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Newsreader',
    files: [
      { weight: [200, 800], style: 'normal', file: '200-800.woff2' },
      { weight: [200, 800], style: 'italic', file: '200-800-italic.woff2' },
    ],
  },
  'dm-sans': {
    family: 'DM Sans',
    kind: 'sans',
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/DM+Sans',
    files: [{ weight: [100, 1000], style: 'normal', file: '100-1000.woff2' }],
  },
  'jetbrains-mono': {
    family: 'JetBrains Mono',
    kind: 'mono',
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/JetBrains+Mono',
    files: [{ weight: [100, 800], style: 'normal', file: '100-800.woff2' }],
  },
}

export const DAY_LOOK = {
  id: 'alder-editorial-day',
  name: 'Alder Editorial Day',
  family: 'Editorial',
  brand: '#1B4D3E',
  ink: '#15231F',
  bg: '#F9F7F2',
  accent: '#B08D57',
  darkBg: '#101B18',
  darkInk: '#F2EFE8',
  darkBrand: '#C8A569',
  headingFont: 'up:newsreader',
  bodyFont: 'up:dm-sans',
  labelFont: 'up:jetbrains-mono',
  corners: 8,
  dark: 'light',
  edge: { width: 1, color: '#DDD6C7' },
  headingWeight: 500,
  headingTracking: -0.02,
  typeScale: 'compact',
  custom: true,
}

export const EVENING_LOOK = {
  id: 'alder-vault-evening',
  name: 'Alder Vault Evening',
  family: 'Editorial',
  brand: '#C8A569',
  ink: '#F2EFE8',
  bg: '#101B18',
  accent: '#3F8F73',
  darkBg: '#101B18',
  darkInk: '#F2EFE8',
  darkBrand: '#C8A569',
  headingFont: 'up:newsreader',
  bodyFont: 'up:dm-sans',
  labelFont: 'up:jetbrains-mono',
  corners: 8,
  dark: 'dark',
  edge: { width: 1, color: '#263933' },
  headingWeight: 500,
  headingTracking: -0.02,
  typeScale: 'compact',
  custom: true,
}

export const DAY_STYLES = {
  colors: [
    { id: 'card', name: 'Porcelain Card', value: '#FFFFFF', darkValue: '#172621' },
    { id: 'subtle', name: 'Stone Panel', value: '#F2EDE2', darkValue: '#1C2E28' },
    { id: 'gold-tint', name: 'Burnished Tint', value: '#F5EFE2', darkValue: '#28231A' },
    { id: 'emerald', name: 'Forest Emerald', value: '#1B4D3E', darkValue: '#4FA886' },
    { id: 'brass', name: 'Burnished Gold', value: '#8E6D3B', darkValue: '#D4B275' },
    { id: 'alert', name: 'Tax Liability Rust', value: '#9A3B26', darkValue: '#E07A5F' },
    { id: 'on-brand', name: 'On Brand Foreground', value: '#F9F7F2', darkValue: '#101B18' },
  ],
  text: [
    {
      id: 'mono-metric',
      name: 'Tabular Figure',
      decl: { font: 'up:jetbrains-mono', weight: 600, letterSpacing: -0.02 },
    },
  ],
  space: { xs: 4, s: 8, m: 16, l: 24, xl: 36, '2xl': 52 },
  shadows: [
    {
      id: 'vellum',
      name: 'Vellum Elevation',
      value: { x: 0, y: 6, blur: 20, spread: -4, color: '#15231F22' },
    },
  ],
}

export const EVENING_STYLES = {
  ...DAY_STYLES,
  colors: [
    { id: 'card', name: 'Vault Card', value: '#172621', darkValue: '#172621' },
    { id: 'subtle', name: 'Deep Slate', value: '#1D302A', darkValue: '#1D302A' },
    { id: 'gold-tint', name: 'Gilded Vault', value: '#27231A', darkValue: '#27231A' },
    { id: 'emerald', name: 'Forest Emerald', value: '#56B591', darkValue: '#56B591' },
    { id: 'brass', name: 'Burnished Gold', value: '#D8B77C', darkValue: '#D8B77C' },
    { id: 'alert', name: 'Tax Liability Rust', value: '#E48970', darkValue: '#E48970' },
    { id: 'on-brand', name: 'On Brand Foreground', value: '#101B18', darkValue: '#101B18' },
  ],
}

export const SURFACE_PROFILE = {
  kinds: [
    'column',
    'row',
    'box',
    'grid',
    'list',
    'text',
    'button',
    'divider',
    'form',
    'field',
    'details',
    'shape',
  ],
  blocks: [],
  layout: 'desktop',
  elements: 160,
  depth: 16,
}

export const ALDER_PLUGIN = {
  name: 'alder-wealth-sources',
  version: 1,
  api: [API_VERSION],
  runs: ['build'],
  trust: 'declarative',
  sources: [
    {
      name: 'taxLots',
      key: 'lotId',
      fields: {
        lotId: 'text',
        ticker: 'text',
        account: 'text',
        marketValue: 'text',
        unrealizedGain: 'text',
        taxImpact: 'text',
        status: 'text',
      },
    },
    {
      name: 'brackets',
      key: 'tierId',
      fields: {
        tierId: 'text',
        bracket: 'text',
        headroom: 'text',
        conversion: 'text',
        effectiveRate: 'text',
        status: 'text',
      },
    },
    {
      name: 'collarLegs',
      key: 'legId',
      fields: {
        legId: 'text',
        instrument: 'text',
        strike: 'text',
        expiry: 'text',
        premium: 'text',
        status: 'text',
      },
    },
  ],
}

export function createAlderRegistry(depthLimit = 20) {
  const registry = createRegistry({ limits: { depth: depthLimit } })
  registry.use(ALDER_PLUGIN)
  return registry
}

export function createSeededDocument(lookMode = 'day') {
  const isEvening = lookMode === 'evening'
  const look = isEvening ? EVENING_LOOK : DAY_LOOK
  const doc = emptySite('alder-wealth-surface', structuredClone(look))
  doc.styles = structuredClone(isEvening ? EVENING_STYLES : DAY_STYLES)
  doc.pages[0].root.style = {
    base: {
      padding: [28, 32, 28, 32],
      gap: 20,
      width: 'fill',
      maxWidth: { n: 96, unit: 'vw' },
    },
    tablet: {
      padding: [22, 24, 22, 24],
      gap: 16,
      maxWidth: { n: 96, unit: 'vw' },
    },
    phone: {
      padding: [16, 16, 16, 16],
      gap: 14,
      maxWidth: { n: 96, unit: 'vw' },
    },
  }
  // Seed a required: true fiduciary disclosure at the bottom so no model batch
  // or outline operation can remove or hide compliance language.
  doc.pages[0].root.children = [
    {
      id: 'fiduciary',
      kind: 'box',
      name: 'Fiduciary Notice',
      required: true,
      slot: {},
      props: {},
      style: {
        base: {
          bg: { style: 'subtle' },
          border: { width: 1, color: 'line' },
          radius: 8,
          padding: [12, 16, 12, 16],
          width: 'fill',
        },
      },
      children: [
        {
          id: 'fidtext',
          kind: 'text',
          name: 'Fiduciary Text',
          required: true,
          slot: {},
          props: {
            runs: [
              {
                text: 'Fiduciary Notice (Protected) · ',
                style: { weight: 600, color: 'brand' },
              },
              {
                text: 'Illustrative tax-lot and estate projections for Vance Family Office. Final execution requires CPA sign-off and wash-sale clearance under IRC §1091.',
              },
            ],
          },
          style: {
            base: {
              size: 12,
              lineHeight: 1.5,
              color: 'muted',
            },
          },
        },
      ],
    },
  ]
  return doc
}
