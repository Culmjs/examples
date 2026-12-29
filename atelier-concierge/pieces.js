// Bespoke Culm package pieces, look tokens, registry plugin, and seed document for Voya.

export const VOYA_LOOK = {
  id: 'voya-mediterranean',
  name: 'Voya Sun-Warmed Limestone',
  family: 'Editorial',
  brand: '#1B4D89',
  ink: '#1E2421',
  bg: '#FBF8F2',
  accent: '#C66B3D',
  headingFont: 'cat:newsreader',
  bodyFont: 'cat:dm-sans',
  labelFont: 'cat:dm-sans',
  corners: 12,
  dark: 'light',
  edge: { width: 1, color: '#E2D8C7' },
  shadow: 'soft',
  headingWeight: 500,
  headingTracking: -0.02,
}

export const VOYA_STYLES = {
  colors: [
    { id: 'card', name: 'Alabaster Card', value: '#FFFDFA' },
    { id: 'sand', name: 'Warm Limestone', value: '#F3EDE1' },
    { id: 'cobalt-tint', name: 'Aegean Tint', value: '#EDF3FA' },
    { id: 'terra-tint', name: 'Terracotta Tint', value: '#F9EFE9' },
    { id: 'olive-muted', name: 'Olive Slate Muted', value: '#525C56' },
    { id: 'cobalt-dark', name: 'Deep Aegean', value: '#133866' },
    { id: 'border-warm', name: 'Limestone Hairline', value: '#E4DAC9' },
    { id: 'terracotta-dark', name: 'Burnt Ochre', value: '#9F4E26' },
    { id: 'sage-bg', name: 'Olive Leaf Tint', value: '#EAF2EC' },
    { id: 'sage-ink', name: 'Olive Leaf Ink', value: '#255236' },
  ],
  text: [],
  space: { xs: 6, s: 12, m: 20, l: 32, xl: 48, '2xl': 64 },
  shadows: [
    {
      id: 'limestone',
      name: 'Limestone Lift',
      value: { x: 0, y: 6, blur: 20, spread: -4, color: '#1E242114' },
    },
  ],
}

export const SURFACE_KINDS = [
  'column',
  'row',
  'box',
  'grid',
  'text',
  'button',
  'form',
  'field',
  'list',
  'details',
  'image',
  'divider',
  'shape',
  'icon',
]

export const VOYA_LINKS = {
  page: slug => (slug.startsWith('/') ? slug : `/${slug}`),
  file: id => `/examples/atelier-concierge/assets/${id}.jpg`,
}

/**
 * Registers the keyed `stops` data source for interactive itinerary rows
 * and the `conciergenote` block.
 */
export function createVoyaPlugin(apiVersion) {
  return {
    name: 'voya-concierge',
    version: 1,
    api: [apiVersion],
    runs: ['build'],
    trust: 'declarative',
    sources: [
      {
        name: 'stops',
        key: 'id',
        fields: {
          id: 'text',
          day: 'text',
          timing: 'text',
          title: 'text',
          place: 'text',
          detail: 'text',
          status: 'text',
          ctaLabel: 'text',
        },
        sample: [],
      },
    ],
    blocks: [
      {
        id: 'conciergenote',
        version: 1,
        name: 'Concierge Note',
        category: 'utility',
        looks: [
          {
            id: 'default',
            name: 'Default',
            tree: {
              id: 'root',
              kind: 'column',
              name: 'Note',
              slot: {},
              style: {
                base: {
                  bg: { style: 'terra-tint' },
                  border: { width: 1, color: { style: 'border-warm' } },
                  radius: 12,
                  padding: [16, 20, 16, 20],
                  gap: 6,
                },
              },
              children: [
                {
                  id: 'heading',
                  kind: 'text',
                  name: 'Heading',
                  slot: {},
                  props: { level: 'h3', runs: [{ text: 'Seasonal Harbor Note' }] },
                  style: { base: { size: 17, weight: 600, color: 'ink' } },
                },
                {
                  id: 'body',
                  kind: 'text',
                  name: 'Body',
                  slot: {},
                  props: { runs: [{ text: 'Write a concierge tip.' }], sample: true },
                  style: { base: { size: 14, color: { style: 'olive-muted' } } },
                },
              ],
            },
          },
        ],
        settings: [
          {
            key: 'heading',
            label: 'Heading',
            type: 'text',
            actions: [{ do: 'set', path: 'heading.props.runs.0.text' }],
          },
        ],
      },
    ],
  }
}

/**
 * Package Piece 1: `StayCard` (`staycard`)
 * Bespoke boutique property card with image, region label, title, editorial blurb,
 * nightly rate, variant (`warm` | `featured`), and interactive `selectStay` button action.
 * Max internal depth: 3 (root -> footer -> cta), so placed at depth 4 inside staysgrid stays <= 6.
 */
export const STAY_CARD_PIECE = {
  id: 'staycard',
  name: 'StayCard',
  props: [
    { key: 'photo', label: 'Photo', type: 'image', part: 'photo', field: 'asset', default: 'oia_domes' },
    { key: 'region', label: 'Region', type: 'text', part: 'region', field: 'text', default: 'Sifnos · Cliffside' },
    { key: 'title', label: 'Title', type: 'text', part: 'title', field: 'text', default: 'Kyanthi Steps Suites' },
    { key: 'summary', label: 'Summary', type: 'text', part: 'summary', field: 'text', default: 'Whitewashed suites overlooking the Aegean.' },
    { key: 'rate', label: 'Nightly rate', type: 'text', part: 'rate', field: 'text', default: '€540 / night' },
    { key: 'cta', label: 'CTA label', type: 'text', part: 'cta', field: 'label', default: 'Select stay' },
    { key: 'tone', label: 'Tone', type: 'choice', options: ['warm', 'featured'], default: 'warm' },
  ],
  variants: [
    {
      when: { tone: 'featured' },
      patch: {
        card: {
          style: {
            base: {
              bg: { style: 'cobalt-tint' },
              border: { width: 2, color: 'brand' },
            },
          },
        },
        cta: {
          style: {
            base: {
              bg: 'brand',
              color: '#FFFFFF',
              border: { width: 1, color: 'brand' },
            },
          },
        },
      },
    },
  ],
  root: {
    id: 'card',
    kind: 'column',
    name: 'StayCard',
    slot: {},
    style: {
      base: {
        bg: { style: 'card' },
        border: { width: 1, color: { style: 'border-warm' } },
        radius: 14,
        overflow: 'clip',
        gap: 0,
      },
    },
    children: [
      {
        id: 'photo',
        kind: 'image',
        name: 'Stay Photo',
        slot: {},
        props: {
          assetId: 'oia_domes',
          alt: 'Mediterranean coastal boutique stay',
          fit: 'cover',
        },
        style: {
          base: {
            width: 'fill',
            aspect: 1.65,
          },
        },
      },
      {
        id: 'body',
        kind: 'column',
        name: 'Stay Body',
        slot: {},
        style: {
          base: {
            padding: [18, 20, 20, 20],
            gap: 8,
            justify: 'between',
          },
        },
        children: [
          {
            id: 'region',
            kind: 'text',
            name: 'Region',
            slot: {},
            props: { level: 'p', runs: [{ text: 'Sifnos · Cliffside' }] },
            style: {
              base: {
                size: 12,
                weight: 600,
                letterSpacing: 0.06,
                upper: true,
                color: 'accent',
              },
            },
          },
          {
            id: 'title',
            kind: 'text',
            name: 'Stay Title',
            slot: {},
            props: { level: 'h3', runs: [{ text: 'Kyanthi Steps Suites' }] },
            style: {
              base: {
                font: 'cat:newsreader',
                size: 22,
                weight: 500,
                lineHeight: 1.2,
                color: 'ink',
              },
            },
          },
          {
            id: 'summary',
            kind: 'text',
            name: 'Stay Summary',
            slot: {},
            props: { level: 'p', runs: [{ text: 'Whitewashed limestone suites perched above the Aegean cove.' }] },
            style: {
              base: {
                size: 14,
                lineHeight: 1.55,
                color: { style: 'olive-muted' },
              },
            },
          },
          {
            id: 'footer',
            kind: 'row',
            name: 'Stay Footer',
            slot: {},
            style: {
              base: {
                justify: 'between',
                align: 'center',
                gap: 12,
                padding: [12, 0, 0, 0],
                borderTop: { width: 1, color: { style: 'border-warm' } },
                margin: [6, 0, 0, 0],
                wrap: true,
              },
            },
            children: [
              {
                id: 'rate',
                kind: 'text',
                name: 'Nightly Rate',
                slot: {},
                props: { level: 'span', runs: [{ text: '€540 / night' }] },
                style: {
                  base: {
                    size: 15,
                    weight: 600,
                    color: 'ink',
                  },
                },
              },
              {
                id: 'cta',
                kind: 'button',
                name: 'Select Stay',
                slot: {},
                props: { label: 'Select stay' },
                action: {
                  name: 'selectStay',
                  description: 'Shortlist this boutique stay for the itinerary proposal',
                },
                style: {
                  base: {
                    padding: [9, 16, 9, 16],
                    radius: 999,
                    bg: { style: 'sand' },
                    color: 'brand',
                    border: { width: 1, color: 'brand' },
                    size: 13,
                    weight: 600,
                    transition: { what: 'colour', ms: 160, ease: 'out' },
                  },
                  hover: {
                    bg: 'brand',
                    color: '#FFFFFF',
                  },
                },
              },
            ],
          },
        ],
      },
    ],
  },
}

/**
 * Package Piece 2: `DayStop` (`daystop`)
 * Bespoke editorial highlight card for a signature coastal moment, supporting `overrides`
 * and a `pinMoment` press action.
 */
export const DAY_STOP_PIECE = {
  id: 'daystop',
  name: 'DayStop',
  props: [
    { key: 'window', label: 'Time window', type: 'text', part: 'window', field: 'text', default: 'Day 02 · Golden Hour' },
    { key: 'title', label: 'Moment title', type: 'text', part: 'title', field: 'text', default: 'Private Wooden Kaiki Charter' },
    { key: 'note', label: 'Editorial note', type: 'text', part: 'note', field: 'text', default: 'Anchor beneath sea caves for chilled Assyrtiko and wild figs.' },
    { key: 'cta', label: 'Pin CTA', type: 'text', part: 'pin', field: 'label', default: 'Pin to dossier' },
    { key: 'pinned', label: 'Pinned state', type: 'choice', options: ['open', 'pinned'], default: 'open' },
  ],
  variants: [
    {
      when: { pinned: 'pinned' },
      patch: {
        stopcard: {
          style: {
            base: {
              bg: { style: 'sage-bg' },
              border: { width: 1, color: { style: 'sage-ink' } },
            },
          },
        },
        pin: {
          style: {
            base: {
              bg: { style: 'sage-ink' },
              color: '#FFFFFF',
              border: { width: 1, color: { style: 'sage-ink' } },
            },
          },
        },
      },
    },
  ],
  root: {
    id: 'stopcard',
    kind: 'column',
    name: 'DayStop',
    slot: {},
    style: {
      base: {
        bg: { style: 'card' },
        border: { width: 1, color: { style: 'border-warm' } },
        radius: 12,
        padding: [18, 20, 18, 20],
        gap: 8,
        justify: 'between',
      },
    },
    children: [
      {
        id: 'window',
        kind: 'text',
        name: 'Time Window',
        slot: {},
        props: { level: 'p', runs: [{ text: 'Day 02 · Golden Hour' }] },
        style: {
          base: {
            font: 'cat:jetbrains-mono',
            size: 11,
            weight: 500,
            letterSpacing: 0.05,
            upper: true,
            color: 'brand',
          },
        },
      },
      {
        id: 'title',
        kind: 'text',
        name: 'Moment Title',
        slot: {},
        props: { level: 'h3', runs: [{ text: 'Private Wooden Kaiki Charter' }] },
        style: {
          base: {
            font: 'cat:newsreader',
            size: 19,
            weight: 500,
            lineHeight: 1.25,
            color: 'ink',
          },
        },
      },
      {
        id: 'note',
        kind: 'text',
        name: 'Moment Note',
        slot: {},
        props: { level: 'p', runs: [{ text: 'Anchor beneath sea caves for chilled Assyrtiko.' }] },
        style: {
          base: {
            size: 14,
            lineHeight: 1.55,
            color: { style: 'olive-muted' },
          },
        },
      },
      {
        id: 'pin',
        kind: 'button',
        name: 'Pin Moment',
        slot: {},
        props: { label: 'Pin to dossier' },
        action: {
          name: 'pinMoment',
          description: 'Pin or unpin this curated moment in the guest dossier',
        },
        style: {
          base: {
            margin: [6, 0, 0, 0],
            padding: [8, 14, 8, 14],
            radius: 999,
            bg: { style: 'terra-tint' },
            color: { style: 'terracotta-dark' },
            border: { width: 1, color: 'accent' },
            size: 12,
            weight: 600,
            width: 'fit',
            transition: { what: 'colour', ms: 160, ease: 'out' },
          },
          hover: {
            bg: 'accent',
            color: '#FFFFFF',
          },
        },
      },
    ],
  },
}

export const VOYA_PIECES = [STAY_CARD_PIECE, DAY_STOP_PIECE]
export const VOYA_PIECE_IDS = VOYA_PIECES.map(p => p.id)

/**
 * Builds a seed SiteDocument using `emptySite` exported directly from
 * `@culmjs/surface/client` with
 * a product-owned `required: true` Booking Terms notice (`termsnotice`).
 */
export function createSeedDocument(emptySite) {
  const doc = emptySite('voya-concierge', structuredClone(VOYA_LOOK))
  doc.styles = structuredClone(VOYA_STYLES)
  doc.fonts = ['cat:newsreader', 'cat:dm-sans', 'cat:jetbrains-mono']
  doc.pages[0].title = 'Voya Itinerary'
  doc.pages[0].inMenu = false
  doc.pages[0].inFooter = false
  doc.pages[0].root.name = 'Surface Root'
  doc.pages[0].root.style = {
    base: {
      padding: [22, 28, 28, 28],
      gap: 26,
      bg: 'bg',
    },
    tablet: {
      padding: [24, 24, 28, 24],
      gap: 26,
    },
    phone: {
      padding: [18, 16, 24, 16],
      gap: 22,
    },
  }
  doc.pages[0].root.children = [
    {
      id: 'termsnotice',
      kind: 'column',
      name: 'Booking Terms Notice',
      slot: {},
      required: true,
      style: {
        base: {
          bg: { style: 'sand' },
          border: { width: 1, color: { style: 'border-warm' } },
          radius: 12,
          padding: [16, 20, 16, 20],
          gap: 6,
        },
      },
      children: [
        {
          id: 'termshead',
          kind: 'text',
          name: 'Terms Heading',
          slot: {},
          props: {
            level: 'p',
            runs: [
              {
                text: 'Voya Courtesy Hold & Coastal Charter Terms',
                style: { weight: 600, color: 'ink' },
              },
              {
                text: '  ·  Protected Notice',
                style: {
                  font: 'cat:jetbrains-mono',
                  size: 11,
                  color: 'brand',
                },
              },
            ],
          },
          style: { base: { size: 13 } },
        },
        {
          id: 'termsbody',
          kind: 'text',
          name: 'Terms Body',
          slot: {},
          props: {
            level: 'p',
            runs: [
              {
                text: 'Every Voya proposal includes a complimentary 48-hour courtesy hold with our local harbor and villa partners. Final suite availability, private transfers, and seasonal berthing fees are confirmed in writing by your dedicated concierge before any deposit is requested.',
              },
            ],
          },
          style: {
            base: {
              size: 13,
              lineHeight: 1.55,
              color: { style: 'olive-muted' },
            },
          },
        },
      ],
    },
  ]
  return doc
}

export function createSurfaceProfile(layout = 'desktop') {
  return {
    kinds: [...SURFACE_KINDS],
    blocks: ['conciergenote'],
    pieces: [...VOYA_PIECE_IDS],
    layout,
    elements: 160,
    depth: 8,
  }
}
