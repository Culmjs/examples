/**
 * Bespoke CulmJS Package Pieces for Forma Studio.
 * Each entry is a valid Culm `Component` passed to `createSurface({ pieces, profile: { pieces } })`.
 * Every component uses settings (`props`), `variants`, instance `overrides`,
 * SVG `shape` graphics,
 * `pulse`, drifting `pattern`, Lucide button icons, and `action` events.
 */

export const PIECE_HERO_BANNER = {
  id: 'herobanner',
  name: 'HeroBanner',
  props: [
    {
      key: 'tone',
      label: 'Surface Tone',
      type: 'choice',
      options: ['surface', 'deep', 'accent'],
      default: 'surface',
    },
    {
      key: 'align',
      label: 'Alignment',
      type: 'choice',
      options: ['left', 'centered'],
      default: 'left',
    },
    {
      key: 'badge',
      label: 'Status Badge',
      type: 'text',
      part: 'badgetext',
      field: 'text',
      default: 'CLIENT-MODE SURFACE ENGINE',
    },
    {
      key: 'headline',
      label: 'Headline',
      type: 'text',
      part: 'headline',
      field: 'text',
      default: 'Compose strict-CSP interfaces live in the browser.',
    },
    {
      key: 'subhead',
      label: 'Subheadline',
      type: 'text',
      part: 'subhead',
      field: 'text',
      default:
        'Every piece unrolls deterministically into constructable shadow stylesheets with zero inline style attributes and instant responsive layout redraws.',
    },
    {
      key: 'cta',
      label: 'Primary CTA',
      type: 'text',
      part: 'ctabtn',
      field: 'label',
      default: 'Inspect Piece',
    },
    {
      key: 'show-emblem',
      label: 'Show Vector Emblem',
      type: 'toggle',
      part: 'emblem',
      field: 'hidden',
      default: true,
    },
  ],
  variants: [
    {
      when: { tone: 'deep' },
      patch: {
        root: {
          style: {
            base: { bg: 'deep', color: 'on-deep', borderColor: 'brand' },
          },
        },
        subhead: { style: { base: { color: 'on-deep', opacity: 0.8 } } },
        themebtn: {
          style: {
            base: { bg: 'deep', color: 'on-deep', borderColor: 'on-deep' },
          },
        },
      },
    },
    {
      when: { tone: 'accent' },
      patch: {
        root: {
          style: {
            base: { bg: 'accentSoft', color: 'ink', borderColor: 'brand' },
          },
        },
      },
    },
    {
      when: { align: 'centered' },
      patch: {
        root: { style: { base: { align: 'center' } } },
        headline: { style: { base: { textAlign: 'center' } } },
        subhead: { style: { base: { textAlign: 'center' } } },
        actions: { style: { base: { justify: 'center' } } },
      },
    },
  ],
  root: {
    id: 'root',
    kind: 'column',
    name: 'HeroBanner',
    slot: {},
    props: {
      pattern: {
        tile: 'dots',
        color: 'brand',
        strength: 18,
        size: 22,
        fade: 'bottom',
        drift: 'x',
        driftMs: 26000,
      },
    },
    style: {
      base: {
        bg: 'bg',
        color: 'ink',
        border: { width: 1, color: 'line' },
        radius: 16,
        padding: [36, 36, 36, 36],
        gap: 18,
        width: { n: 100, unit: '%' },
      },
      tablet: {
        padding: [28, 26, 28, 26],
        gap: 14,
      },
      phone: {
        padding: [22, 18, 22, 18],
        gap: 12,
      },
    },
    children: [
      {
        id: 'topbar',
        kind: 'row',
        name: 'Hero Header',
        slot: {},
        style: {
          base: {
            justify: 'between',
            align: 'center',
            wrap: true,
            gap: 12,
            width: { n: 100, unit: '%' },
          },
        },
        children: [
          {
            id: 'badgepill',
            kind: 'row',
            name: 'Live Badge',
            slot: {},
            style: {
              base: {
                bg: 'accentSoft',
                color: 'brand',
                radius: 999,
                padding: [6, 12, 6, 12],
                gap: 8,
                align: 'center',
                border: { width: 1, color: 'brand' },
              },
            },
            children: [
              {
                id: 'pulsedot',
                kind: 'box',
                name: 'Pulse Halo',
                slot: {},
                style: {
                  base: {
                    width: { n: 8, unit: 'px' },
                    height: { n: 8, unit: 'px' },
                    radius: 999,
                    bg: 'brand',
                    color: 'brand',
                    pulse: { kind: 'ping', ms: 1800 },
                  },
                },
              },
              {
                id: 'badgetext',
                kind: 'text',
                name: 'Badge Text',
                slot: {},
                props: {
                  level: 'span',
                  runs: [{ text: 'CLIENT-MODE SURFACE ENGINE' }],
                },
                style: {
                  base: {
                    size: 11,
                    weight: 700,
                    letterSpacing: 0.08,
                    color: 'brand',
                    upper: true,
                  },
                },
              },
            ],
          },
          {
            id: 'emblem',
            kind: 'shape',
            name: 'Geometric Emblem',
            slot: {},
            props: {
              geometry: {
                type: 'path',
                d: 'M12 32C12 18 22 10 32 10C42 10 52 18 52 32C52 46 42 54 32 54C22 54 12 46 12 32ZM22 32L32 20L42 32L32 44Z',
                view: [64, 64],
              },
              fill: { from: 'brand', to: 'accent', angle: 135 },
              stroke: { color: 'ink', width: 1.5 },
              label: 'Forma geometric mark',
            },
            style: {
              base: {
                width: { n: 48, unit: 'px' },
                height: { n: 48, unit: 'px' },
              },
            },
          },
        ],
      },
      {
        id: 'headline',
        kind: 'text',
        name: 'Headline',
        slot: {},
        props: {
          level: 'h1',
          runs: [{ text: 'Compose strict-CSP interfaces live in the browser.' }],
        },
        style: {
          base: {
            size: 38,
            fluidSize: { min: 26, max: 42, vw: 3.4 },
            weight: 700,
            lineHeight: 1.12,
            letterSpacing: -0.03,
            balance: true,
            maxWidth: { n: 24, unit: 'ch' },
          },
          tablet: { size: 32 },
          phone: { size: 26 },
        },
      },
      {
        id: 'subhead',
        kind: 'text',
        name: 'Subheadline',
        slot: {},
        props: {
          level: 'p',
          runs: [
            {
              text: 'Every piece unrolls deterministically into constructable shadow stylesheets with zero inline style attributes and instant responsive layout redraws.',
            },
          ],
        },
        style: {
          base: {
            size: 15,
            lineHeight: 1.6,
            color: 'muted',
            maxWidth: { n: 60, unit: 'ch' },
          },
        },
      },
      {
        id: 'actions',
        kind: 'row',
        name: 'Hero Actions',
        slot: {},
        style: {
          base: {
            gap: 10,
            wrap: true,
            align: 'center',
            padding: [6, 0, 0, 0],
          },
        },
        children: [
          {
            id: 'ctabtn',
            kind: 'button',
            name: 'Inspect Button',
            slot: {},
            props: { label: 'Inspect Piece', icon: 'sparkles' },
            action: {
              name: 'selectPiece',
              description: 'Select this piece in the Forma studio inspector',
            },
            style: {
              base: {
                bg: 'brand',
                color: 'on-accent',
                padding: [10, 18, 10, 18],
                radius: 10,
                size: 14,
                weight: 600,
                cursor: 'pointer',
                transition: { what: 'all', ms: 160, ease: 'out' },
              },
              hover: { opacity: 0.9 },
            },
          },
          {
            id: 'themebtn',
            kind: 'button',
            name: 'Cycle Theme',
            slot: {},
            props: { label: 'Cycle Look', icon: 'eye' },
            action: {
              name: 'applyTheme',
              description: 'Cycle to the next curated Culm Surface Look',
            },
            style: {
              base: {
                bg: 'bg',
                color: 'ink',
                border: { width: 1, color: 'line' },
                padding: [10, 16, 10, 16],
                radius: 10,
                size: 14,
                weight: 500,
                cursor: 'pointer',
                transition: { what: 'colour', ms: 160, ease: 'out' },
              },
              hover: { borderColor: 'brand' },
            },
          },
          {
            id: 'dupbtn',
            kind: 'button',
            name: 'Duplicate Section',
            slot: {},
            props: { label: 'Duplicate', icon: 'copy' },
            action: {
              name: 'duplicateSection',
              description: 'Duplicate this section right below on the artboard',
            },
            style: {
              base: {
                bg: 'accentSoft',
                color: 'brand',
                padding: [10, 14, 10, 14],
                radius: 10,
                size: 13,
                weight: 600,
                cursor: 'pointer',
              },
              hover: { opacity: 0.85 },
            },
          },
        ],
      },
    ],
  },
}

export const PIECE_METRIC_STRIP = {
  id: 'metricstrip',
  name: 'MetricStrip',
  props: [
    {
      key: 'density',
      label: 'Density',
      type: 'choice',
      options: ['cozy', 'compact'],
      default: 'cozy',
    },
    {
      key: 'tone',
      label: 'Surface Tone',
      type: 'choice',
      options: ['surface', 'deep'],
      default: 'surface',
    },
    {
      key: 'title',
      label: 'Strip Title',
      type: 'text',
      part: 'striptitle',
      field: 'text',
      default: 'Live Runtime Telemetry',
    },
    {
      key: 'val-one',
      label: 'Metric 1 Value',
      type: 'text',
      part: 'v1',
      field: 'text',
      default: '0 violations',
    },
    {
      key: 'lab-one',
      label: 'Metric 1 Label',
      type: 'text',
      part: 'l1',
      field: 'text',
      default: 'Pure style-src self CSP',
    },
    {
      key: 'val-two',
      label: 'Metric 2 Value',
      type: 'text',
      part: 'v2',
      field: 'text',
      default: '139.7 KB',
    },
    {
      key: 'lab-two',
      label: 'Metric 2 Label',
      type: 'text',
      part: 'l2',
      field: 'text',
      default: 'Client bundle, compressed',
    },
    {
      key: 'val-three',
      label: 'Metric 3 Value',
      type: 'text',
      part: 'v3',
      field: 'text',
      default: '3 layouts',
    },
    {
      key: 'lab-three',
      label: 'Metric 3 Label',
      type: 'text',
      part: 'l3',
      field: 'text',
      default: 'Revision-safe setLayout()',
    },
  ],
  variants: [
    {
      when: { density: 'compact' },
      patch: {
        root: { style: { base: { padding: [14, 18, 14, 18], gap: 10 } } },
        v1: { style: { base: { size: 22 } } },
        v2: { style: { base: { size: 22 } } },
        v3: { style: { base: { size: 22 } } },
      },
    },
    {
      when: { tone: 'deep' },
      patch: {
        root: { style: { base: { bg: 'deep', color: 'on-deep' } } },
        l1: { style: { base: { color: 'on-deep', opacity: 0.75 } } },
        l2: { style: { base: { color: 'on-deep', opacity: 0.75 } } },
        l3: { style: { base: { color: 'on-deep', opacity: 0.75 } } },
      },
    },
  ],
  root: {
    id: 'root',
    kind: 'column',
    name: 'MetricStrip',
    slot: {},
    style: {
      base: {
        bg: 'bg',
        color: 'ink',
        border: { width: 1, color: 'line' },
        radius: 14,
        padding: [22, 24, 22, 24],
        gap: 16,
        width: { n: 100, unit: '%' },
      },
      phone: {
        padding: [18, 16, 18, 16],
      },
    },
    children: [
      {
        id: 'head',
        kind: 'row',
        name: 'Strip Header',
        slot: {},
        style: {
          base: {
            justify: 'between',
            align: 'center',
            wrap: true,
            gap: 10,
            width: { n: 100, unit: '%' },
          },
        },
        children: [
          {
            id: 'titlewrap',
            kind: 'row',
            name: 'Title Row',
            slot: {},
            style: { base: { align: 'center', gap: 10 } },
            children: [
              {
                id: 'beatdot',
                kind: 'box',
                name: 'Beat Pulse',
                slot: {},
                style: {
                  base: {
                    width: { n: 10, unit: 'px' },
                    height: { n: 10, unit: 'px' },
                    radius: 999,
                    bg: 'brand',
                    pulse: { kind: 'beat', ms: 2000 },
                  },
                },
              },
              {
                id: 'striptitle',
                kind: 'text',
                name: 'Strip Title',
                slot: {},
                props: {
                  level: 'h3',
                  runs: [{ text: 'Live Runtime Telemetry' }],
                },
                style: { base: { size: 14, weight: 700, letterSpacing: -0.01 } },
              },
            ],
          },
          {
            id: 'tools',
            kind: 'row',
            name: 'Strip Controls',
            slot: {},
            style: { base: { gap: 8 } },
            children: [
              {
                id: 'selbtn',
                kind: 'button',
                name: 'Select Strip',
                slot: {},
                props: { label: 'Inspect', icon: 'eye' },
                action: {
                  name: 'selectPiece',
                  description: 'Select this metric strip in the inspector',
                },
                style: {
                  base: {
                    bg: 'accentSoft',
                    color: 'brand',
                    padding: [6, 10, 6, 10],
                    radius: 8,
                    size: 12,
                    weight: 600,
                    cursor: 'pointer',
                  },
                },
              },
              {
                id: 'dupbtn',
                kind: 'button',
                name: 'Duplicate Strip',
                slot: {},
                props: { label: 'Clone', icon: 'copy' },
                action: {
                  name: 'duplicateSection',
                  description: 'Duplicate this metric strip',
                },
                style: {
                  base: {
                    bg: 'bg',
                    color: 'ink',
                    border: { width: 1, color: 'line' },
                    padding: [6, 10, 6, 10],
                    radius: 8,
                    size: 12,
                    weight: 500,
                    cursor: 'pointer',
                  },
                },
              },
            ],
          },
        ],
      },
      {
        id: 'cells',
        kind: 'grid',
        name: 'Metrics Grid',
        slot: {},
        props: { cols: 3, tabletCols: 3, phoneCols: 1, divide: true },
        style: {
          base: {
            gap: 16,
            width: { n: 100, unit: '%' },
          },
        },
        children: [
          {
            id: 'm1',
            kind: 'column',
            name: 'Metric 1',
            slot: {},
            style: { base: { gap: 4, padding: [6, 10, 6, 2] } },
            children: [
              {
                id: 'v1',
                kind: 'text',
                name: 'Value 1',
                slot: {},
                props: { level: 'p', runs: [{ text: '0 violations' }] },
                style: { base: { size: 26, weight: 700, letterSpacing: -0.02 } },
              },
              {
                id: 'l1',
                kind: 'text',
                name: 'Label 1',
                slot: {},
                props: { level: 'p', runs: [{ text: 'Pure style-src self CSP' }] },
                style: { base: { size: 13, color: 'muted' } },
              },
            ],
          },
          {
            id: 'm2',
            kind: 'column',
            name: 'Metric 2',
            slot: {},
            style: { base: { gap: 4, padding: [6, 10, 6, 10] } },
            children: [
              {
                id: 'v2',
                kind: 'text',
                name: 'Value 2',
                slot: {},
                props: { level: 'p', runs: [{ text: '139.7 KB' }] },
                style: { base: { size: 26, weight: 700, letterSpacing: -0.02 } },
              },
              {
                id: 'l2',
                kind: 'text',
                name: 'Label 2',
                slot: {},
                props: { level: 'p', runs: [{ text: 'Client bundle, compressed' }] },
                style: { base: { size: 13, color: 'muted' } },
              },
            ],
          },
          {
            id: 'm3',
            kind: 'column',
            name: 'Metric 3',
            slot: {},
            style: { base: { gap: 4, padding: [6, 2, 6, 10] } },
            children: [
              {
                id: 'v3',
                kind: 'text',
                name: 'Value 3',
                slot: {},
                props: { level: 'p', runs: [{ text: '3 layouts' }] },
                style: { base: { size: 26, weight: 700, letterSpacing: -0.02 } },
              },
              {
                id: 'l3',
                kind: 'text',
                name: 'Label 3',
                slot: {},
                props: { level: 'p', runs: [{ text: 'Revision-safe setLayout()' }] },
                style: { base: { size: 13, color: 'muted' } },
              },
            ],
          },
        ],
      },
      {
        id: 'spark',
        kind: 'shape',
        name: 'Latency Sparkline',
        slot: {},
        props: {
          geometry: {
            type: 'chart',
            chart: 'spark',
            series: [{ values: [14, 19, 17, 29, 25, 40, 44, 58], color: 'brand' }],
            view: [360, 42],
          },
          label: 'Patch throughput trend',
        },
        style: {
          base: {
            width: { n: 100, unit: '%' },
            height: { n: 42, unit: 'px' },
          },
        },
      },
    ],
  },
}

export const PIECE_FEATURE_CARD = {
  id: 'featurecard',
  name: 'FeatureCard',
  props: [
    {
      key: 'emphasis',
      label: 'Emphasis',
      type: 'choice',
      options: ['surface', 'accent', 'deep'],
      default: 'surface',
    },
    {
      key: 'title',
      label: 'Feature Title',
      type: 'text',
      part: 'ftitle',
      field: 'text',
      default: 'Constructable Style Rules & Drift Backdrops',
    },
    {
      key: 'body',
      label: 'Description',
      type: 'text',
      part: 'fbody',
      field: 'text',
      default:
        'Inline SVG paint and icon spacing are hoisted into deduplicated s-at<n> classes inside adoptedStyleSheets, letting patterns drift smoothly with zero CSP exceptions.',
    },
    {
      key: 'cta',
      label: 'Action Label',
      type: 'text',
      part: 'fcta',
      field: 'label',
      default: 'Edit Overrides',
    },
    {
      key: 'show-graphic',
      label: 'Show Vector Curve',
      type: 'toggle',
      part: 'graphic',
      field: 'hidden',
      default: true,
    },
  ],
  variants: [
    {
      when: { emphasis: 'accent' },
      patch: {
        root: {
          style: {
            base: { bg: 'accentSoft', borderColor: 'brand' },
          },
        },
      },
    },
    {
      when: { emphasis: 'deep' },
      patch: {
        root: {
          style: {
            base: { bg: 'deep', color: 'on-deep', borderColor: 'brand' },
          },
        },
        fbody: { style: { base: { color: 'on-deep', opacity: 0.8 } } },
        fdup: {
          style: {
            base: { bg: 'deep', color: 'on-deep', borderColor: 'on-deep' },
          },
        },
      },
    },
  ],
  root: {
    id: 'root',
    kind: 'column',
    name: 'FeatureCard',
    slot: {},
    props: {
      pattern: {
        tile: 'grid',
        color: 'ink',
        strength: 8,
        size: 28,
        fade: 'right',
        drift: 'xy',
        driftMs: 36000,
      },
    },
    style: {
      base: {
        bg: 'bg',
        color: 'ink',
        border: { width: 1, color: 'line' },
        radius: 14,
        padding: [26, 28, 26, 28],
        gap: 16,
        width: { n: 100, unit: '%' },
      },
      phone: {
        padding: [20, 18, 20, 18],
      },
    },
    children: [
      {
        id: 'top',
        kind: 'row',
        name: 'Feature Body Row',
        slot: {},
        style: {
          base: {
            justify: 'between',
            align: 'center',
            wrap: true,
            gap: 20,
            width: { n: 100, unit: '%' },
          },
        },
        children: [
          {
            id: 'copy',
            kind: 'column',
            name: 'Feature Copy',
            slot: { grow: 1, basis: { n: 260, unit: 'px' } },
            style: { base: { gap: 8 } },
            children: [
              {
                id: 'ftitle',
                kind: 'text',
                name: 'Feature Title',
                slot: {},
                props: {
                  level: 'h2',
                  runs: [{ text: 'Constructable Style Rules & Drift Backdrops' }],
                },
                style: {
                  base: {
                    size: 21,
                    weight: 700,
                    letterSpacing: -0.02,
                    lineHeight: 1.25,
                  },
                },
              },
              {
                id: 'fbody',
                kind: 'text',
                name: 'Feature Body',
                slot: {},
                props: {
                  level: 'p',
                  runs: [
                    {
                      text: 'Inline SVG paint and icon spacing are hoisted into deduplicated s-at<n> classes inside adoptedStyleSheets, letting patterns drift smoothly with zero CSP exceptions.',
                    },
                  ],
                },
                style: { base: { size: 14, lineHeight: 1.55, color: 'muted' } },
              },
            ],
          },
          {
            id: 'graphic',
            kind: 'shape',
            name: 'Stroked Vector Curve',
            slot: {},
            props: {
              geometry: {
                type: 'curve',
                points: [
                  [8, 58],
                  [34, 16],
                  [66, 48],
                  [104, 12],
                ],
                closed: false,
                tension: 0.45,
                view: [112, 72],
              },
              fill: 'none',
              stroke: { color: 'brand', width: 3, dash: [6, 3] },
              label: 'Stroked curve graphic',
            },
            style: {
              base: {
                width: { n: 112, unit: 'px' },
                height: { n: 72, unit: 'px' },
              },
            },
          },
        ],
      },
      {
        id: 'bar',
        kind: 'row',
        name: 'Feature Actions',
        slot: {},
        style: { base: { gap: 10, wrap: true, align: 'center' } },
        children: [
          {
            id: 'fcta',
            kind: 'button',
            name: 'Select Feature',
            slot: {},
            props: { label: 'Edit Overrides', icon: 'arrow-right', iconAfter: true },
            action: {
              name: 'selectPiece',
              description: 'Inspect and edit this FeatureCard instance',
            },
            style: {
              base: {
                bg: 'brand',
                color: 'on-accent',
                padding: [9, 15, 9, 15],
                radius: 9,
                size: 13,
                weight: 600,
                cursor: 'pointer',
              },
              hover: { opacity: 0.9 },
            },
          },
          {
            id: 'fdup',
            kind: 'button',
            name: 'Duplicate Feature',
            slot: {},
            props: { label: 'Duplicate', icon: 'copy' },
            action: {
              name: 'duplicateSection',
              description: 'Clone this FeatureCard onto the artboard',
            },
            style: {
              base: {
                bg: 'bg',
                color: 'ink',
                border: { width: 1, color: 'line' },
                padding: [9, 13, 9, 13],
                radius: 9,
                size: 13,
                weight: 500,
                cursor: 'pointer',
              },
            },
          },
          {
            id: 'ftheme',
            kind: 'button',
            name: 'Switch Theme',
            slot: {},
            props: { label: 'Switch Look', icon: 'sparkles' },
            action: {
              name: 'applyTheme',
              description: 'Apply the next Surface Look theme',
            },
            style: {
              base: {
                bg: 'accentSoft',
                color: 'brand',
                padding: [9, 13, 9, 13],
                radius: 9,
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
}

export const PIECE_PRICING_TIER = {
  id: 'pricingtier',
  name: 'PricingTier',
  props: [
    {
      key: 'tier',
      label: 'Tier Style',
      type: 'choice',
      options: ['studio', 'enterprise', 'starter'],
      default: 'studio',
    },
    {
      key: 'plan-name',
      label: 'Plan Name',
      type: 'text',
      part: 'planname',
      field: 'text',
      default: 'Studio Runtime',
    },
    {
      key: 'tag',
      label: 'Badge Label',
      type: 'text',
      part: 'tagtext',
      field: 'text',
      default: 'POPULAR',
    },
    {
      key: 'price',
      label: 'Price',
      type: 'text',
      part: 'priceval',
      field: 'text',
      default: '$48',
    },
    {
      key: 'cadence',
      label: 'Cadence',
      type: 'text',
      part: 'cadence',
      field: 'text',
      default: '/ seat / month · zero server renders',
    },
    {
      key: 'summary',
      label: 'Summary',
      type: 'text',
      part: 'summary',
      field: 'text',
      default:
        'Ship self-contained client-mode surfaces with package pieces, strict CSP compliance, and live viewport switching across desktop, tablet, and phone.',
    },
    {
      key: 'cta',
      label: 'Button Label',
      type: 'text',
      part: 'buybtn',
      field: 'label',
      default: 'Select Tier',
    },
  ],
  variants: [
    {
      when: { tier: 'enterprise' },
      patch: {
        root: {
          style: {
            base: {
              bg: 'deep',
              color: 'on-deep',
              border: { width: 2, color: 'brand' },
            },
          },
        },
        cadence: { style: { base: { color: 'on-deep', opacity: 0.75 } } },
        summary: { style: { base: { color: 'on-deep', opacity: 0.8 } } },
        dupbtn: {
          style: {
            base: { bg: 'deep', color: 'on-deep', borderColor: 'on-deep' },
          },
        },
      },
    },
    {
      when: { tier: 'starter' },
      patch: {
        root: {
          style: {
            base: { bg: 'bg', border: { width: 1, color: 'line' } },
          },
        },
        tagpill: { style: { base: { bg: 'bg', border: { width: 1, color: 'line' } } } },
      },
    },
  ],
  root: {
    id: 'root',
    kind: 'column',
    name: 'PricingTier',
    slot: {},
    style: {
      base: {
        bg: 'bg',
        color: 'ink',
        border: { width: 2, color: 'brand' },
        radius: 16,
        padding: [28, 28, 28, 28],
        gap: 14,
        // Uses vw length so `surface.setLayout()` visibly rewrites vw -> 1200 / 800 / 390 px
        width: { n: 85, unit: 'vw' },
        maxWidth: { n: 100, unit: '%' },
      },
      tablet: {
        width: { n: 92, unit: 'vw' },
        padding: [24, 22, 24, 22],
      },
      phone: {
        width: { n: 96, unit: 'vw' },
        padding: [20, 18, 20, 18],
      },
    },
    children: [
      {
        id: 'head',
        kind: 'row',
        name: 'Tier Header',
        slot: {},
        style: {
          base: {
            justify: 'between',
            align: 'center',
            wrap: true,
            gap: 10,
            width: { n: 100, unit: '%' },
          },
        },
        children: [
          {
            id: 'planname',
            kind: 'text',
            name: 'Plan Name',
            slot: {},
            props: { level: 'h3', runs: [{ text: 'Studio Runtime' }] },
            style: { base: { size: 18, weight: 700, letterSpacing: -0.01 } },
          },
          {
            id: 'tagpill',
            kind: 'row',
            name: 'Popular Badge',
            slot: {},
            style: {
              base: {
                bg: 'accentSoft',
                color: 'brand',
                radius: 999,
                padding: [4, 11, 4, 11],
                align: 'center',
                gap: 6,
                pulse: { kind: 'ping', ms: 2200 },
              },
            },
            children: [
              {
                id: 'tagtext',
                kind: 'text',
                name: 'Tag Text',
                slot: {},
                props: { level: 'span', runs: [{ text: 'POPULAR' }] },
                style: {
                  base: {
                    size: 11,
                    weight: 700,
                    letterSpacing: 0.08,
                    color: 'brand',
                    upper: true,
                  },
                },
              },
            ],
          },
        ],
      },
      {
        id: 'pricerow',
        kind: 'row',
        name: 'Price Row',
        slot: {},
        style: { base: { align: 'baseline', gap: 10, wrap: true } },
        children: [
          {
            id: 'priceval',
            kind: 'text',
            name: 'Price Figure',
            slot: {},
            props: { level: 'p', runs: [{ text: '$48' }] },
            style: {
              base: {
                size: 40,
                fluidSize: { min: 28, max: 44, vw: 4 },
                weight: 800,
                letterSpacing: -0.03,
                lineHeight: 1.05,
              },
            },
          },
          {
            id: 'cadence',
            kind: 'text',
            name: 'Cadence',
            slot: {},
            props: {
              level: 'span',
              runs: [{ text: '/ seat / month · zero server renders' }],
            },
            style: { base: { size: 13, color: 'muted' } },
          },
        ],
      },
      {
        id: 'summary',
        kind: 'text',
        name: 'Tier Summary',
        slot: {},
        props: {
          level: 'p',
          runs: [
            {
              text: 'Ship self-contained client-mode surfaces with package pieces, strict CSP compliance, and live viewport switching across desktop, tablet, and phone.',
            },
          ],
        },
        style: { base: { size: 14, lineHeight: 1.55, color: 'muted' } },
      },
      {
        id: 'rule',
        kind: 'divider',
        name: 'Divider',
        slot: {},
        style: { base: { width: { n: 100, unit: '%' } } },
      },
      {
        id: 'perks',
        kind: 'row',
        name: 'Tier Highlights',
        slot: {},
        style: { base: { gap: 18, wrap: true, align: 'center' } },
        children: [
          {
            id: 'perk1',
            kind: 'row',
            name: 'Perk 1',
            slot: {},
            style: { base: { gap: 6, align: 'center' } },
            children: [
              {
                id: 'chk1',
                kind: 'icon',
                name: 'Check 1',
                slot: {},
                props: { name: 'check' },
                style: { base: { color: 'brand', size: 15 } },
              },
              {
                id: 'ptxt1',
                kind: 'text',
                name: 'Perk Text 1',
                slot: {},
                props: { level: 'span', runs: [{ text: '4 reusable package pieces' }] },
                style: { base: { size: 13, weight: 500 } },
              },
            ],
          },
          {
            id: 'perk2',
            kind: 'row',
            name: 'Perk 2',
            slot: {},
            style: { base: { gap: 6, align: 'center' } },
            children: [
              {
                id: 'chk2',
                kind: 'icon',
                name: 'Check 2',
                slot: {},
                props: { name: 'shield' },
                style: { base: { color: 'brand', size: 15 } },
              },
              {
                id: 'ptxt2',
                kind: 'text',
                name: 'Perk Text 2',
                slot: {},
                props: { level: 'span', runs: [{ text: 'Zero unsafe-inline CSP' }] },
                style: { base: { size: 13, weight: 500 } },
              },
            ],
          },
        ],
      },
      {
        id: 'cta',
        kind: 'row',
        name: 'Tier Actions',
        slot: {},
        style: { base: { gap: 10, wrap: true, padding: [4, 0, 0, 0] } },
        children: [
          {
            id: 'buybtn',
            kind: 'button',
            name: 'Select Tier Button',
            slot: {},
            props: { label: 'Select Tier', icon: 'check' },
            action: {
              name: 'selectPiece',
              description: 'Inspect this PricingTier piece',
            },
            style: {
              base: {
                bg: 'brand',
                color: 'on-accent',
                padding: [10, 18, 10, 18],
                radius: 10,
                size: 14,
                weight: 600,
                cursor: 'pointer',
              },
              hover: { opacity: 0.9 },
            },
          },
          {
            id: 'dupbtn',
            kind: 'button',
            name: 'Duplicate Tier Button',
            slot: {},
            props: { label: 'Duplicate Tier', icon: 'copy' },
            action: {
              name: 'duplicateSection',
              description: 'Duplicate this PricingTier below',
            },
            style: {
              base: {
                bg: 'bg',
                color: 'ink',
                border: { width: 1, color: 'line' },
                padding: [10, 14, 10, 14],
                radius: 10,
                size: 13,
                weight: 500,
                cursor: 'pointer',
              },
            },
          },
          {
            id: 'themebtn',
            kind: 'button',
            name: 'Apply Theme Button',
            slot: {},
            props: { label: 'Cycle Look', icon: 'eye' },
            action: {
              name: 'applyTheme',
              description: 'Switch the Surface Look palette',
            },
            style: {
              base: {
                bg: 'accentSoft',
                color: 'brand',
                padding: [10, 14, 10, 14],
                radius: 10,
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
}

export const FORMA_PIECES = [
  PIECE_HERO_BANNER,
  PIECE_METRIC_STRIP,
  PIECE_FEATURE_CARD,
  PIECE_PRICING_TIER,
]

export const PIECE_META = {
  herobanner: {
    label: 'HeroBanner',
    summary: 'Drifting dot backdrop, ping badge, gradient SVG emblem & CTA row',
    tag: 'Section',
  },
  metricstrip: {
    label: 'MetricStrip',
    summary: 'Responsive 3-col KPI grid, beat pulse indicator & SVG sparkline',
    tag: 'Telemetry',
  },
  featurecard: {
    label: 'FeatureCard',
    summary: 'Drifting xy grid pattern, dashed SVG curve & inspectable overrides',
    tag: 'Spotlight',
  },
  pricingtier: {
    label: 'PricingTier',
    summary: 'vw-responsive tier card with fluid price scale & ping badge',
    tag: 'Commerce',
  },
}
