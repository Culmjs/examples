/**
 * Curated CulmJS Surface Looks, seeded `emptySite` builder, and JSONL stream presets.
 */

export const LOOKS = {
  saas: {
    id: 'forma-saas',
    name: 'SaaS Slate',
    family: 'Startup',
    brand: '#4F46E5',
    accent: '#0EA5E9',
    ink: '#111827',
    bg: '#F8FAFC',
    darkBg: '#12131A',
    darkInk: '#F1F5F9',
    darkBrand: '#818CF8',
    headingFont: 'sys:sans',
    bodyFont: 'sys:sans',
    labelFont: 'sys:mono',
    corners: 12,
    dark: 'light',
    shadow: 'soft',
    headingWeight: 700,
    headingTracking: -0.02,
  },
  editorial: {
    id: 'forma-editorial',
    name: 'Editorial Paper',
    family: 'Editorial',
    brand: '#9A3412',
    accent: '#B45309',
    ink: '#1C1917',
    bg: '#FAF7F2',
    darkBg: '#1C1917',
    darkInk: '#F5F5F4',
    darkBrand: '#FB923C',
    headingFont: 'sys:serif',
    bodyFont: 'sys:serif',
    labelFont: 'sys:mono',
    corners: 4,
    dark: 'light',
    texture: 'linen',
    textureStrength: 8,
    headingWeight: 700,
    headingTracking: -0.01,
  },
  brutalist: {
    id: 'forma-brutalist',
    name: 'Brutalist Signal',
    family: 'Industrial',
    brand: '#B91C1C',
    accent: '#18181B',
    ink: '#09090B',
    bg: '#FEFCE8',
    darkBg: '#09090B',
    darkInk: '#FEFCE8',
    darkBrand: '#F87171',
    headingFont: 'sys:mono',
    bodyFont: 'sys:sans',
    labelFont: 'sys:mono',
    corners: 0,
    dark: 'light',
    edge: { width: 2, color: '#09090B' },
    shadow: 'hard',
    headingCase: 'caps',
    headingWeight: 800,
    headingTracking: 0.02,
  },
}

export const LOOK_ORDER = ['saas', 'editorial', 'brutalist']

export const SURFACE_KINDS = [
  'column',
  'row',
  'box',
  'grid',
  'text',
  'button',
  'icon',
  'divider',
  'shape',
  'form',
  'field',
  'details',
  'list',
]

export function makeProfile(layout = 'desktop', pieceIds = []) {
  return {
    kinds: [...SURFACE_KINDS],
    blocks: [],
    layout,
    elements: 160,
    depth: 8,
    pieces: [...pieceIds],
  }
}

/**
 * Seeds the initial Surface document directly in the browser using
 * exported `emptySite` and `SCHEMA_VERSION` from `@culmjs/surface/client`.
 * Includes:
 *   - All 4 package piece instances (with overrides on HeroBanner)
 *   - An interactive live Surface form (what you type survives `setLayout()`)
 *   - A `required: true` Legal & Brand Guardrail node (cannot be removed or hidden by ops)
 */
export function buildSeededDocument(emptySite, SCHEMA_VERSION, look) {
  const doc = emptySite('forma-studio', structuredClone(look))
  if (doc.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(
      `emptySite schemaVersion (${doc.schemaVersion}) !== exported SCHEMA_VERSION (${SCHEMA_VERSION})`,
    )
  }

  doc.pages[0].root.style = {
    base: {
      padding: [28, 28, 28, 28],
      gap: 20,
      width: { n: 100, unit: '%' },
      align: 'stretch',
    },
    tablet: {
      padding: [22, 20, 22, 20],
      gap: 16,
    },
    phone: {
      padding: [16, 14, 16, 14],
      gap: 14,
    },
  }

  doc.pages[0].root.children = [
    {
      id: 'hero1',
      kind: 'instance',
      name: 'HeroBanner',
      slot: {},
      component: 'herobanner',
      set: {
        tone: 'surface',
        align: 'left',
        badge: '· 100% CLIENT MODE',
        headline: 'Design systems that compile in the browser.',
        subhead:
          'Forma runs @culmjs/surface/client locally under strict style-src self CSP. Edit settings, flip viewports with setLayout(), or stream JSONL live.',
        cta: 'Inspect Hero',
        'show-emblem': true,
      },
      overrides: {
        headline: {
          style: {
            base: { letterSpacing: -0.03 },
          },
        },
      },
    },
    {
      id: 'metrics1',
      kind: 'instance',
      name: 'MetricStrip',
      slot: {},
      component: 'metricstrip',
      set: {
        density: 'cozy',
        tone: 'surface',
        title: 'Live Client-Mode Figures',
        'val-one': '0 CSP',
        'lab-one': 'Zero unsafe-inline violations',
        'val-two': '4',
        'lab-two': 'Reusable pieces',
        'val-three': 'Rev-Safe',
        'lab-three': 'setLayout keeps revision',
      },
    },
    {
      id: 'feat1',
      kind: 'instance',
      name: 'FeatureCard',
      slot: {},
      component: 'featurecard',
      set: {
        emphasis: 'surface',
        title: 'Hoisted s-at<n> Stylesheets & Drifting Patterns',
        body: 'SVG paint, icon margins, and gradient stops compile into deduplicated !important classes inside shadow adoptedStyleSheets—never inline style attributes.',
        cta: 'Inspect Feature',
        'show-graphic': true,
      },
    },
    {
      id: 'tier1',
      kind: 'instance',
      name: 'PricingTier',
      slot: {},
      component: 'pricingtier',
      set: {
        tier: 'studio',
        'plan-name': 'Forma Studio Pro',
        tag: 'VW-SCALED',
        price: '$48',
        cadence: '/ seat / month · desktop 1200 · tablet 800 · phone 390',
        summary:
          'Sized with vw units and fluidScale so switching layouts via surface.setLayout() visibly rewrites pixels in compiled CSS while keeping revision intact.',
        cta: 'Inspect Pricing',
      },
    },
    {
      id: 'briefform',
      kind: 'form',
      name: 'Live Surface Brief Form',
      slot: {},
      action: {
        name: 'submitBrief',
        description: 'Submit design brief notes from the live Surface form',
      },
      style: {
        base: {
          bg: 'bg',
          color: 'ink',
          border: { width: 1, color: 'line' },
          radius: 14,
          padding: [22, 24, 22, 24],
          gap: 14,
          width: { n: 100, unit: '%' },
        },
        phone: { padding: [18, 16, 18, 16] },
      },
      children: [
        {
          id: 'formtitle',
          kind: 'text',
          name: 'Form Heading',
          slot: {},
          props: {
            level: 'h3',
            runs: [{ text: 'State-Preserving Layout Check' }],
          },
          style: { base: { size: 16, weight: 700, letterSpacing: -0.01 } },
        },
        {
          id: 'formhint',
          kind: 'text',
          name: 'Form Hint',
          slot: {},
          props: {
            level: 'p',
            runs: [
              {
                text: 'Type into this field, then switch Desktop / Tablet / Phone in the top bar. Your text and surface revision survive surface.setLayout().',
              },
            ],
          },
          style: { base: { size: 13, color: 'muted', lineHeight: 1.5 } },
        },
        {
          id: 'formrow',
          kind: 'row',
          name: 'Field Row',
          slot: {},
          style: { base: { gap: 12, wrap: true, align: 'end' } },
          children: [
            {
              id: 'briefnote',
              kind: 'field',
              name: 'Design Note Field',
              slot: { grow: 1, basis: { n: 220, unit: 'px' } },
              props: {
                name: 'name',
                key: 'note',
                input: 'text',
                label: 'Design Brief Note',
                placeholder: 'Type here before switching layout...',
                required: true,
              },
              style: {
                base: {
                  input: { bg: 'bg', color: 'ink', border: 'line', radius: 8 },
                },
              },
            },
            {
              id: 'launchdate',
              kind: 'field',
              name: 'Target Launch Date',
              slot: { basis: { n: 170, unit: 'px' } },
              props: {
                name: 'subject',
                key: 'launch',
                input: 'date',
                label: 'Launch Date',
              },
              style: {
                base: {
                  input: { bg: 'bg', color: 'ink', border: 'line', radius: 8 },
                },
              },
            },
            {
              id: 'briefsend',
              kind: 'button',
              name: 'Send Brief',
              slot: {},
              props: { label: 'Send Brief' },
              style: {
                base: {
                  bg: 'brand',
                  color: 'on-accent',
                  padding: [10, 18, 10, 18],
                  radius: 8,
                  size: 13,
                  weight: 600,
                  cursor: 'pointer',
                },
              },
            },
          ],
        },
      ],
    },
    {
      id: 'legalguard',
      kind: 'row',
      name: 'Legal & Brand Guardrail',
      slot: {},
      required: true,
      style: {
        base: {
          bg: 'accentSoft',
          color: 'ink',
          border: { width: 1, color: 'line' },
          radius: 10,
          padding: [12, 16, 12, 16],
          gap: 10,
          align: 'center',
          justify: 'between',
          wrap: true,
          width: { n: 100, unit: '%' },
        },
      },
      children: [
        {
          id: 'guardleft',
          kind: 'row',
          name: 'Guardrail Copy',
          slot: {},
          style: { base: { gap: 8, align: 'center' } },
          children: [
            {
              id: 'guardico',
              kind: 'icon',
              name: 'Lock Icon',
              slot: {},
              props: { name: 'lock' },
              style: { base: { color: 'brand', size: 15 } },
            },
            {
              id: 'guardtext',
              kind: 'text',
              name: 'Guardrail Notice',
              slot: {},
              props: {
                level: 'span',
                runs: [
                  {
                    text: 'Protected Brand & Legal Guardrail (required: true) · Seeded via emptySite() · Schema v' +
                      SCHEMA_VERSION,
                  },
                ],
              },
              style: { base: { size: 12, weight: 600, color: 'ink' } },
            },
          ],
        },
        {
          id: 'guardmeta',
          kind: 'text',
          name: 'Guardrail Policy',
          slot: {},
          props: {
            level: 'span',
            runs: [{ text: 'Cannot be removed or hidden by Surface ops' }],
          },
          style: { base: { size: 11, color: 'muted' } },
        },
      ],
    },
  ]

  return doc
}

/**
 * Curated JSONL stream presets for `surface.stream()` live streaming.
 * Each line is a valid Culm Surface operation (with `tree` left out where the
 * home page is meant).
 */
export const STREAM_PRESETS = {
  launch: {
    label: 'Editorial Launch Deck',
    description: 'Streams a deep-tone HeroBanner + MetricStrip + FeatureCard live',
    lines: [
      JSON.stringify({
        op: 'add',
        parent: 'homeroot',
        index: 0,
        node: {
          id: 'shero',
          kind: 'instance',
          component: 'herobanner',
          set: {
            tone: 'deep',
            align: 'left',
            badge: 'STREAMED LIVE VIA JSONL',
            headline: 'Autumn Issue 09: Zero-Runtime Component Architecture.',
            subhead:
              'Streamed line-by-line into surface.stream() inside the browser with zero server round-trips and rAF-batched patch draining.',
            cta: 'Inspect Streamed Hero',
          },
        },
      }),
      JSON.stringify({
        op: 'add',
        parent: 'homeroot',
        index: 1,
        node: {
          id: 'sfeat',
          kind: 'instance',
          component: 'featurecard',
          set: {
            emphasis: 'accent',
            title: 'Atomic Line Validation',
            body: 'Each JSONL line runs through plan() and compileSurface() independently so a single bad line never corrupts the live DOM.',
            cta: 'Inspect Card',
          },
        },
      }),
    ],
  },
  resilient: {
    label: 'Resilient Stream (with Refused Line)',
    description: 'Includes a forbidden `surface.control` line to prove stream recovery',
    lines: [
      JSON.stringify({
        op: 'add',
        parent: 'homeroot',
        index: 0,
        node: {
          id: 'rmetric',
          kind: 'instance',
          component: 'metricstrip',
          set: {
            density: 'compact',
            tone: 'deep',
            title: 'Stream Recovery',
            'val-one': 'Line 1 OK',
            'lab-one': 'Valid piece applied',
            'val-two': 'Line 2 Blocked',
            'lab-two': 'surface.control refused',
            'val-three': 'Line 3 OK',
            'lab-three': 'Stream recovered cleanly',
          },
        },
      }),
      // Deliberately refused line: select field violates `surface.control`
      JSON.stringify({
        op: 'add',
        parent: 'homeroot',
        index: 1,
        node: {
          id: 'badselect',
          kind: 'form',
          children: [
            {
              id: 'badfld',
              kind: 'field',
              props: {
                name: 'name',
                key: 'tier',
                input: 'select',
                label: 'Forbidden Select',
                options: [{ value: 'a', label: 'A' }],
              },
            },
          ],
        },
      }),
      JSON.stringify({
        op: 'add',
        parent: 'homeroot',
        index: 1,
        node: {
          id: 'rtier',
          kind: 'instance',
          component: 'pricingtier',
          set: {
            tier: 'enterprise',
            'plan-name': 'Enterprise Guarded',
            tag: 'RECOVERED',
            price: '$129',
            cadence: '/ seat / month · streamed after refused line',
            summary:
              'Added on line 3 right after line 2 was refused by surface.control, proving non-fatal streaming isolation.',
            cta: 'Inspect Recovered Tier',
          },
        },
      }),
    ],
  },
  brutalist: {
    label: 'Brutalist Spec Sheet',
    description: 'Adds a high-contrast centered HeroBanner + callout note',
    lines: [
      JSON.stringify({
        op: 'add',
        parent: 'homeroot',
        index: 0,
        node: {
          id: 'bhero',
          kind: 'instance',
          component: 'herobanner',
          set: {
            tone: 'accent',
            align: 'centered',
            badge: 'NO INLINE STYLES · NO EVAL',
            headline: 'STRICT CSP IS NOT OPTIONAL.',
            subhead:
              'Compiled client-side in Chrome with style-src self, zero eval, and constructable ShadowRoot CSS.',
            cta: 'Inspect Spec',
          },
        },
      }),
      JSON.stringify({
        op: 'add',
        parent: 'homeroot',
        index: 1,
        node: {
          id: 'bnote',
          kind: 'box',
          style: {
            base: {
              bg: 'deep',
              color: 'on-deep',
              padding: [16, 20, 16, 20],
              radius: 8,
              border: { width: 2, color: 'brand' },
            },
          },
          children: [
            {
              id: 'bnotetxt',
              kind: 'text',
              props: {
                level: 'code',
                runs: [
                  {
                    text: "Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'",
                  },
                ],
              },
              style: { base: { size: 12, color: 'on-deep' } },
            },
          ],
        },
      }),
    ],
  },
}
