import { createHash } from 'node:crypto'
import { API_VERSION, createRegistry, emptySite, find } from '@culmjs/core'
import {
  DESCRIBE_VERSION,
  OUTLINE_VERSION,
  createSurface,
} from '@culmjs/surface'
import {
  MCP_APPS_ACTION_TOOL,
  mcpAppsActionTool,
  mcpAppsResource,
} from '@culmjs/surface/mcp-apps'
import { CAPSULE_PIECES, PIECE_BY_SKU, formatEur } from './catalogue.mjs'

export const MAISON_ORIGIN = 'https://maison-edit.example'

export const MAISON_FONTS = {
  'cormorant-garamond': {
    family: 'Cormorant Garamond',
    kind: 'serif',
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Cormorant+Garamond',
    files: [
      { weight: [300, 600], style: 'normal', file: '300-600.woff2' },
      { weight: [300, 600], style: 'italic', file: '300-600-italic.woff2' },
    ],
  },
  inter: {
    family: 'Inter',
    kind: 'sans',
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Inter',
    files: [{ weight: [300, 600], style: 'normal', file: '300-600.woff2' }],
  },
  'ibm-plex-mono': {
    family: 'IBM Plex Mono',
    kind: 'mono',
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/IBM+Plex+Mono',
    files: [
      { weight: 400, style: 'normal', file: '400.woff2' },
      { weight: 500, style: 'normal', file: '500.woff2' },
    ],
  },
}

export const MAISON_LOOK = {
  id: 'maison-edit-paris',
  name: 'Maison Edit Paris',
  family: 'Editorial',
  brand: '#121212',
  ink: '#121212',
  bg: '#FAF8F5',
  accent: '#9F1239',
  darkBg: '#121212',
  darkInk: '#FAF8F5',
  darkBrand: '#FAF8F5',
  headingFont: 'up:cormorant-garamond',
  bodyFont: 'up:inter',
  labelFont: 'up:ibm-plex-mono',
  corners: 2,
  dark: 'light',
  edge: { width: 1, color: '#E2DDD4' },
  headingWeight: 500,
  headingTracking: -0.02,
  typeScale: 'compact',
  custom: true,
}

export const MAISON_STYLES = {
  colors: [
    { id: 'paper', name: 'Alabaster Paper', value: '#FFFFFF' },
    { id: 'vellum', name: 'Warm Vellum', value: '#F3EFE8' },
    { id: 'carmine', name: 'Deep Carmine Rose', value: '#9F1239' },
    { id: 'carmine-soft', name: 'Carmine Wash', value: '#FBF1F3' },
    { id: 'obsidian', name: 'Jet Obsidian', value: '#121212' },
    { id: 'slate', name: 'Parisian Slate', value: '#57524A' },
    { id: 'hairline', name: 'Atelier Hairline', value: '#DFD9CE' },
    { id: 'on-dark', name: 'Alabaster On Dark', value: '#FAF8F5' },
  ],
  text: [
    {
      id: 'mono-meta',
      name: 'Atelier Metadata',
      decl: { font: 'up:ibm-plex-mono', size: 11, weight: 500, letterSpacing: 0.04 },
    },
    {
      id: 'garment-title',
      name: 'Garment Title',
      decl: { font: 'up:cormorant-garamond', size: 20, weight: 600, letterSpacing: -0.01 },
    },
  ],
  space: { xs: 4, s: 8, m: 14, l: 20, xl: 28, '2xl': 40 },
  shadows: [],
}

export const MAISON_PROFILE = {
  kinds: [
    'column',
    'row',
    'text',
    'button',
    'image',
    'form',
    'field',
    'list',
    'details',
    'divider',
  ],
  blocks: [],
  layout: 'desktop',
  elements: 160,
  depth: 8,
}

const MAISON_PLUGIN = {
  name: 'maison-edit-sources',
  version: 1,
  api: [API_VERSION],
  runs: ['build'],
  trust: 'declarative',
  sources: [
    {
      name: 'bag',
      key: 'sku',
      fields: {
        sku: 'text',
        summary: 'text',
        priceFormatted: 'text',
      },
    },
  ],
}

export function createMaisonRegistry() {
  const registry = createRegistry()
  registry.use(MAISON_PLUGIN)
  return registry
}

/** Verbatim `@culmjs/surface/mcp-apps` resource + computed SHA-256 CSP hash for strict 0-'unsafe-inline' framing. */
export function getMcpAppArtifact() {
  const resource = mcpAppsResource({ origin: MAISON_ORIGIN })
  const actionTool = mcpAppsActionTool()
  const scriptMatch = resource.text.match(/<script type=module>([\s\S]*?)<\/script>/)
  if (!scriptMatch) {
    throw new Error('Unexpected frame document: missing module script')
  }
  const scriptSha256 = createHash('sha256').update(scriptMatch[1], 'utf8').digest('base64')
  return {
    resource,
    actionTool,
    actionToolName: MCP_APPS_ACTION_TOOL,
    scriptSha256,
    describeVersion: DESCRIBE_VERSION,
    outlineVersion: OUTLINE_VERSION,
  }
}

/** Helper to construct a valid stored Culm node (adds required `name`, `slot`, and `props`). */
function flowNode(node, parentKind = 'column') {
  const isFlex = parentKind === 'column' || parentKind === 'row' || parentKind === 'form'
  return {
    name: node.name ?? node.id,
    slot: isFlex ? { grow: 0, align: 'stretch' } : {},
    props: node.props ?? {},
    ...node,
    ...(node.children
      ? { children: node.children.map(child => flowNode(child, node.kind)) }
      : {}),
  }
}

/** Builds the initial seeded document containing the protected `required: true` Return Policy guardrail. */
function buildSeededDocument() {
  const doc = emptySite('maison-edit', structuredClone(MAISON_LOOK))
  doc.styles = structuredClone(MAISON_STYLES)
  doc.pages[0].root.style = {
    base: {
      bg: '#FAF8F5',
      padding: [20, 22, 20, 22],
      gap: 16,
    },
    tablet: {
      bg: '#FAF8F5',
      padding: [16, 16, 16, 16],
      gap: 14,
    },
    phone: {
      bg: '#FAF8F5',
      padding: [12, 12, 12, 12],
      gap: 12,
    },
  }
  doc.pages[0].root.children = [
    {
      id: 'salonhead',
      kind: 'column',
      style: {
        base: {
          gap: 6,
          padding: [0, 0, 14, 0],
          border: { width: 1, color: '#121212', sides: ['bottom'] },
        },
      },
      children: [
        {
          id: 'salontitle',
          kind: 'text',
          props: {
            level: 'h1',
            runs: [{ text: 'Maison Edit — Private Capsule Salon' }],
          },
          style: {
            base: {
              font: 'up:cormorant-garamond',
              size: 28,
              weight: 600,
              color: '#121212',
              letterSpacing: -0.02,
            },
            phone: {
              size: 22,
            },
          },
        },
        {
          id: 'salonmeta',
          kind: 'text',
          props: {
            runs: [
              {
                text: '2 pieces shown · 1 piece in atelier bag · Subtotal €1,480 · Layout: desktop',
              },
            ],
          },
          style: {
            base: {
              font: 'up:ibm-plex-mono',
              size: 11,
              color: '#57524A',
            },
          },
        },
      ],
    },
    {
      id: 'lookbook',
      kind: 'column',
      style: {
        base: {
          gap: 12,
        },
      },
      children: [],
    },
    {
      id: 'bagsection',
      kind: 'column',
      style: {
        base: {
          bg: '#FFFFFF',
          border: { width: 1, color: '#DFD9CE' },
          padding: 14,
          gap: 10,
        },
      },
      children: [
        {
          id: 'bagheading',
          kind: 'text',
          props: {
            level: 'h2',
            runs: [{ text: 'Atelier Bag Selection — €1,480' }],
          },
          style: {
            base: {
              font: 'up:cormorant-garamond',
              size: 20,
              weight: 600,
              color: '#121212',
            },
          },
        },
        {
          id: 'baglist',
          kind: 'list',
          props: { marker: 'none', divide: true },
          repeat: { source: 'bag' },
          children: [
            {
              id: 'bagrow',
              kind: 'row',
              style: {
                base: {
                  justify: 'between',
                  align: 'center',
                  gap: 10,
                  padding: [6, 0, 6, 0],
                },
              },
              children: [
                {
                  id: 'bagitemtxt',
                  kind: 'text',
                  props: {
                    runs: [
                      { text: '', bind: { from: 'item', field: 'summary' } },
                    ],
                  },
                  style: {
                    base: {
                      size: 13,
                      color: '#121212',
                    },
                  },
                },
                {
                  id: 'bagrm',
                  kind: 'button',
                  props: { label: 'Remove' },
                  action: {
                    name: 'remove_bag_row',
                    description: 'Remove this capsule garment from the atelier bag',
                  },
                  style: {
                    base: {
                      bg: '#FBF1F3',
                      color: '#9F1239',
                      border: { width: 1, color: '#9F1239' },
                      padding: [4, 10, 4, 10],
                      size: 11,
                      weight: 500,
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'provenance',
      kind: 'details',
      props: {
        summary: 'Atelier Provenance, Alterations & Private Fitting Notes',
        marker: 'plus',
      },
      style: {
        base: {
          bg: '#F3EFE8',
          border: { width: 1, color: '#DFD9CE' },
          padding: 12,
        },
      },
      children: [
        {
          id: 'provtext',
          kind: 'text',
          props: {
            runs: [
              {
                text: 'Every garment leaves Rue Saint-Honoré pressed in breathable unbleached cotton, accompanied by an archival lot certificate and complimentary Paris-wide sleeve or hem pinning during your private courier appointment.',
              },
            ],
          },
          style: {
            base: {
              size: 13,
              color: '#3F3A34',
              padding: [8, 0, 0, 0],
            },
          },
        },
      ],
    },
    {
      id: 'checkoutwrap',
      kind: 'column',
      style: {
        base: {
          bg: '#FFFFFF',
          border: { width: 1, color: '#121212' },
          padding: 16,
          gap: 10,
        },
      },
      children: [
        {
          id: 'checkouthead',
          kind: 'text',
          props: {
            level: 'h2',
            runs: [{ text: 'Private Courier Delivery Reservation' }],
          },
          style: {
            base: {
              font: 'up:cormorant-garamond',
              size: 21,
              weight: 600,
              color: '#121212',
            },
          },
        },
        {
          id: 'checkoutstatus',
          kind: 'text',
          props: {
            runs: [
              {
                text: 'Select a delivery date below; white-glove courier slots are confirmed directly through our Rue Saint-Honoré salon.',
              },
            ],
          },
          style: {
            base: {
              size: 12,
              color: '#57524A',
            },
          },
        },
        {
          id: 'checkoutform',
          kind: 'form',
          action: {
            name: 'schedule_delivery',
            description: 'Schedule private Parisian courier delivery for curated capsule',
          },
          style: {
            base: {
              gap: 10,
            },
          },
          children: [
            {
              id: 'fclient',
              kind: 'field',
              props: {
                key: 'clientName',
                name: 'name',
                input: 'text',
                label: 'Client Name',
                placeholder: 'Camille Laurent',
                required: true,
              },
            },
            {
              id: 'femail',
              kind: 'field',
              props: {
                key: 'clientEmail',
                name: 'email',
                input: 'email',
                label: 'Salon Email',
                placeholder: 'camille@maison-paris.example',
                required: true,
              },
            },
            {
              id: 'fdate',
              kind: 'field',
              props: {
                key: 'deliveryDate',
                input: 'date',
                label: 'Preferred Courier Date',
                required: true,
              },
            },
            {
              id: 'fqty',
              kind: 'field',
              props: {
                key: 'garmentCount',
                input: 'number',
                label: 'Garment Bags Requested',
                placeholder: '2',
              },
            },
            {
              id: 'fnote',
              kind: 'field',
              props: {
                key: 'courierNote',
                name: 'message',
                input: 'text',
                label: 'Concierge Note',
                placeholder: 'Afternoon fitting, courtyard entrance',
              },
            },
            {
              id: 'fsubmit',
              kind: 'button',
              props: { label: 'Reserve Private Courier' },
              style: {
                base: {
                  bg: '#121212',
                  color: '#FAF8F5',
                  padding: [11, 18, 11, 18],
                  size: 13,
                  weight: 500,
                  letterSpacing: 0.03,
                },
              },
            },
          ],
        },
      ],
    },
    {
      id: 'returnpolicy',
      kind: 'column',
      required: true,
      style: {
        base: {
          bg: '#FBF1F3',
          border: { width: 1, color: '#9F1239' },
          padding: 12,
          gap: 4,
        },
      },
      children: [
        {
          id: 'policyhead',
          kind: 'text',
          props: {
            level: 'h3',
            runs: [{ text: 'Protected Atelier Return & Authentication Guarantee' }],
          },
          style: {
            base: {
              font: 'up:ibm-plex-mono',
              size: 11,
              weight: 500,
              color: '#9F1239',
            },
          },
        },
        {
          id: 'policybody',
          kind: 'text',
          props: {
            runs: [
              {
                text: 'Complimentary 14-day courier return and atelier authenticity seal on every capsule garment. Review full ',
              },
              {
                text: 'Rue Saint-Honoré Salon Terms',
                link: { url: `${MAISON_ORIGIN}/atelier-terms` },
              },
              { text: '.' },
            ],
          },
          style: {
            base: {
              size: 12,
              color: '#3D1520',
            },
          },
        },
      ],
    },
  ].map(n => flowNode(n, 'column'))
  return doc
}

/** Converts SKU like 'ME-01' into a valid surface node suffix 'me01'. */
function skuSlug(sku) {
  return sku.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * Generates an `@culmjs/surface` outline-spelling section for one lookbook piece.
 * One section is one `add` op (inline `| style` + `!action` travel in one `add` op).
 */
export function buildPieceOutline(piece, inBag) {
  const slug = skuSlug(piece.sku)
  const cardId = `p${slug}`
  const btnId = `btn${slug}`
  const btnLabel = inBag ? 'In Atelier Bag ✓' : 'Add to Bag'
  const btnBg = inBag ? '#9F1239' : '#121212'
  const actionName = `toggle_${slug}`
  const actionDesc = `Add or remove ${piece.name} (${piece.sku}) in atelier bag`

  return [
    `row.${cardId} ^lookbook | bg=#FFFFFF border={"width":1,"color":"#DFD9CE"} padding=12 gap=14 align=center`,
    ` image assetId=${piece.assetId} fit=contain width=144 height=96 "${piece.name} tailoring plate"`,
    ` column | gap=4 width=fill`,
    `  text | font=up:cormorant-garamond size=19 weight=600 color=#121212 "${piece.name} — ${piece.priceFormatted}"`,
    `  text | size=12 color=#57524A "${piece.sku} · ${piece.fabric} · ${piece.sizes}"`,
    `  row | gap=8 align=center padding=[4,0,0,0]`,
    `   button.${btnId} !${actionName}=${JSON.stringify(actionDesc)} | bg=${btnBg} color=#FAF8F5 padding=[5,12,5,12] size=12 weight=500 "${btnLabel}"`,
    `   button link={"url":${JSON.stringify(piece.dossierUrl)}} | bg=#FAF8F5 color=#121212 border={"width":1,"color":"#121212"} padding=[4,10,4,10] size=11 "Dossier →"`,
  ].join('\n')
}

export function createMaisonSession() {
  const registry = createMaisonRegistry()
  const seededDoc = buildSeededDocument()
  let visibleSkus = ['ME-01', 'ME-02']
  let bagSkus = ['ME-01']
  let layout = 'desktop'
  let lastReservation = null
  let lastDossier = null
  let eventCounter = 0

  const bagRows = () =>
    bagSkus.map(sku => {
      const p = PIECE_BY_SKU[sku]
      return {
        sku: p.sku,
        summary: `${p.sku} · ${p.name} (${p.priceFormatted})`,
        priceFormatted: p.priceFormatted,
      }
    })

  const bagSubtotal = () =>
    bagSkus.reduce((sum, sku) => sum + (PIECE_BY_SKU[sku]?.price ?? 0), 0)

  const made = createSurface({
    registry,
    profile: MAISON_PROFILE,
    document: seededDoc,
    revision: 0,
    data: { rows: { bag: bagRows() } },
    links: {
      file: id => `/assets/${id}.svg`,
    },
    fonts: MAISON_FONTS,
    fontBase: '/fonts',
  })
  if (!made.ok) {
    throw new Error(`createSurface failed: ${JSON.stringify(made.problems)}`)
  }
  const { surface } = made

  function syncHeaderAndBag() {
    const sub = formatEur(bagSubtotal())
    const metaText = `${visibleSkus.length} piece${visibleSkus.length === 1 ? '' : 's'} shown · ${bagSkus.length} in atelier bag · Subtotal ${sub} · Layout: ${layout}`
    const bagHeadText =
      bagSkus.length > 0
        ? `Atelier Bag Selection (${bagSkus.length}) — ${sub}`
        : 'Atelier Bag Selection — Empty'
    const r1 = surface.apply([
      { op: 'setText', tree: surface.page.tree, id: 'salonmeta', text: metaText },
      { op: 'setText', tree: surface.page.tree, id: 'bagheading', text: bagHeadText },
    ])
    if (!r1.ok) throw new Error(`syncHeaderAndBag apply failed: ${JSON.stringify(r1.problems)}`)
    const r2 = surface.setData({ rows: { bag: bagRows() } })
    if (!r2.ok) throw new Error(`syncHeaderAndBag setData failed: ${JSON.stringify(r2.problems)}`)
  }

  function streamPieces(skus) {
    const stream = surface.stream({ spelling: 'outline' })
    const lines = []
    for (const sku of skus) {
      const piece = PIECE_BY_SKU[sku]
      if (!piece) continue
      const outline = buildPieceOutline(piece, bagSkus.includes(sku)) + '\n'
      const step = stream.write(outline)
      lines.push(...step.lines)
    }
    const end = stream.close()
    lines.push(...end.lines)
    const refused = lines.filter(l => !l.ok)
    if (refused.length) {
      throw new Error(`Outline stream refused: ${JSON.stringify(refused)}`)
    }
    return { applied: end.applied, refused: end.refused, lines }
  }

  // Initial 2-piece capsule via outline stream
  const initialStream = streamPieces(visibleSkus)
  syncHeaderAndBag()

  function updatePieceButton(sku) {
    const slug = skuSlug(sku)
    const btnId = `btn${slug}`
    const exists = find(surface.state().document.pages[0].root, btnId)
    if (!exists) return
    const inBag = bagSkus.includes(sku)
    const r = surface.apply([
      {
        op: 'setProps',
        tree: surface.page.tree,
        id: btnId,
        props: { label: inBag ? 'In Atelier Bag ✓' : 'Add to Bag' },
      },
      {
        op: 'setStyle',
        tree: surface.page.tree,
        id: btnId,
        layer: 'base',
        decl: { bg: inBag ? '#9F1239' : '#121212' },
      },
    ])
    if (!r.ok) throw new Error(`updatePieceButton failed: ${JSON.stringify(r.problems)}`)
  }

  function snapshotMeta(extra = {}) {
    const snap = surface.snapshot()
    const st = surface.state()
    return {
      snapshot: snap,
      atelier: {
        revision: st.revision,
        v: snap.v,
        layout,
        visibleSkus: [...visibleSkus],
        visibleCount: visibleSkus.length,
        bagSkus: [...bagSkus],
        bagItems: bagSkus.map(s => PIECE_BY_SKU[s]),
        subtotal: bagSubtotal(),
        subtotalFormatted: formatEur(bagSubtotal()),
        lastReservation,
        lastDossier,
        nodeCount: Object.keys(snap.nodes).length,
        ...extra,
      },
    }
  }

  /** Streams the remaining 6 capsule pieces via outline spelling (2 -> 8 pieces). */
  function streamNextSix() {
    const toAdd = CAPSULE_PIECES.map(p => p.sku).filter(sku => !visibleSkus.includes(sku))
    let streamStats = { applied: 0, refused: 0 }
    if (toAdd.length > 0) {
      streamStats = streamPieces(toAdd)
      visibleSkus = [...visibleSkus, ...toAdd]
    }
    syncHeaderAndBag()
    return snapshotMeta({ stage: 'expanded-8', streamStats })
  }

  /** Collapses/removes lookbook down to 1 piece (ME-01) so the MCP Apps frame shrinks cleanly! */
  function collapseToOne() {
    const toRemove = visibleSkus.filter(sku => sku !== 'ME-01')
    if (toRemove.length > 0) {
      const ops = toRemove.map(sku => ({
        op: 'remove',
        tree: surface.page.tree,
        id: `p${skuSlug(sku)}`,
      }))
      const r = surface.apply(ops)
      if (!r.ok) throw new Error(`collapseToOne failed: ${JSON.stringify(r.problems)}`)
      visibleSkus = visibleSkus.includes('ME-01') ? ['ME-01'] : []
    }
    if (visibleSkus.length === 0) {
      streamPieces(['ME-01'])
      visibleSkus = ['ME-01']
    }
    syncHeaderAndBag()
    return snapshotMeta({ stage: 'collapsed-1', removedCount: toRemove.length })
  }

  /** Restores the 2-piece starter capsule (ME-01, ME-02). */
  function resetToTwo() {
    const removeOps = visibleSkus.map(sku => ({
      op: 'remove',
      tree: surface.page.tree,
      id: `p${skuSlug(sku)}`,
    }))
    if (removeOps.length > 0) {
      const r = surface.apply(removeOps)
      if (!r.ok) throw new Error(`resetToTwo remove failed: ${JSON.stringify(r.problems)}`)
    }
    visibleSkus = ['ME-01', 'ME-02']
    const streamStats = streamPieces(visibleSkus)
    syncHeaderAndBag()
    return snapshotMeta({ stage: 'starter-2', streamStats })
  }

  function changeLayout(nextLayout) {
    const res = surface.setLayout(nextLayout)
    if (!res.ok) {
      return { ok: false, problems: res.problems }
    }
    layout = nextLayout
    syncHeaderAndBag()
    return { ok: true, ...snapshotMeta({ stage: `layout-${nextLayout}` }) }
  }

  /**
   * Server-side handler for SEP-1865 `tools/call` (`culm_surface_event`).
   * Strictly validates every field of `event` (never trusts iframe input).
   */
  function handleMcpEvent(event) {
    eventCounter++
    if (!event || typeof event !== 'object') {
      return { ok: false, error: 'Missing event payload' }
    }

    if (event.kind === 'press') {
      if (typeof event.action !== 'string' || typeof event.node !== 'string') {
        return { ok: false, error: 'Invalid press event shape' }
      }
      if (event.action.startsWith('toggle_')) {
        const slug = event.action.slice('toggle_'.length)
        const piece = CAPSULE_PIECES.find(p => skuSlug(p.sku) === slug)
        if (!piece) return { ok: false, error: `Unknown piece action: ${event.action}` }
        if (bagSkus.includes(piece.sku)) {
          bagSkus = bagSkus.filter(s => s !== piece.sku)
        } else {
          bagSkus = [...bagSkus, piece.sku]
        }
        updatePieceButton(piece.sku)
        syncHeaderAndBag()
        return {
          ok: true,
          summary: `${bagSkus.includes(piece.sku) ? 'Added' : 'Removed'} ${piece.name} (${piece.sku})`,
          ...snapshotMeta({ lastEvent: event, eventCounter }),
        }
      }
      if (event.action === 'remove_bag_row') {
        if (typeof event.row !== 'string' || !PIECE_BY_SKU[event.row]) {
          return { ok: false, error: `Invalid bag row key: ${String(event.row)}` }
        }
        const sku = event.row
        bagSkus = bagSkus.filter(s => s !== sku)
        updatePieceButton(sku)
        syncHeaderAndBag()
        return {
          ok: true,
          summary: `Removed ${PIECE_BY_SKU[sku].name} via keyed row press (${sku})`,
          ...snapshotMeta({ lastEvent: event, eventCounter }),
        }
      }
      return { ok: false, error: `Unsupported press action: ${event.action}` }
    }

    if (event.kind === 'submit') {
      if (event.action !== 'schedule_delivery' || !event.input || typeof event.input !== 'object') {
        return { ok: false, error: 'Unsupported submit action' }
      }
      const clientName = String(event.input.clientName ?? '').trim().slice(0, 80)
      const clientEmail = String(event.input.clientEmail ?? '').trim().slice(0, 120)
      const deliveryDate = String(event.input.deliveryDate ?? '').trim()
      const garmentCount =
        typeof event.input.garmentCount === 'number' && Number.isFinite(event.input.garmentCount)
          ? Math.max(1, Math.min(20, Math.round(event.input.garmentCount)))
          : Math.max(1, bagSkus.length)
      const courierNote = String(event.input.courierNote ?? '').trim().slice(0, 160)

      if (!clientName || !clientEmail.includes('@') || !/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) {
        const errMsg = 'Please enter a valid name, salon email, and YYYY-MM-DD delivery date.'
        surface.apply([
          { op: 'setText', tree: surface.page.tree, id: 'checkoutstatus', text: errMsg },
          { op: 'setStyle', tree: surface.page.tree, id: 'checkoutstatus', layer: 'base', decl: { color: '#9F1239' } },
        ])
        return {
          ok: true,
          summary: 'Validation error displayed in surface',
          ...snapshotMeta({ lastEvent: event, eventCounter, validationError: errMsg }),
        }
      }

      const refCode = `ME-${deliveryDate.replace(/-/g, '')}-${String(eventCounter).padStart(2, '0')}`
      lastReservation = {
        refCode,
        clientName,
        clientEmail,
        deliveryDate,
        garmentCount,
        courierNote,
        bagSkus: [...bagSkus],
        subtotalFormatted: formatEur(bagSubtotal()),
      }
      const confirmLine = `Confirmed ${refCode} · ${clientName} · ${deliveryDate} · ${garmentCount} garment bag${garmentCount === 1 ? '' : 's'} (${formatEur(bagSubtotal())})`
      surface.apply([
        { op: 'setText', tree: surface.page.tree, id: 'checkoutstatus', text: confirmLine },
        {
          op: 'setStyle',
          tree: surface.page.tree,
          id: 'checkoutstatus',
          layer: 'base',
          decl: { color: '#9F1239', weight: 600 },
        },
      ])
      return {
        ok: true,
        summary: confirmLine,
        ...snapshotMeta({ lastEvent: event, eventCounter }),
      }
    }

    if (event.kind === 'goTo') {
      if (typeof event.href !== 'string') {
        return { ok: false, error: 'Missing goTo href' }
      }
      const matchedPiece = CAPSULE_PIECES.find(p => p.dossierUrl === event.href)
      lastDossier = matchedPiece
        ? {
            href: event.href,
            title: `${matchedPiece.sku} — ${matchedPiece.name}`,
            subtitle: matchedPiece.atelier,
            body: `${matchedPiece.silhouette} Fabric: ${matchedPiece.fabric}. Sizing: ${matchedPiece.sizes}. Price: ${matchedPiece.priceFormatted}.`,
          }
        : {
            href: event.href,
            title: 'Rue Saint-Honoré Salon Terms & Return Guarantee',
            subtitle: 'Maison Edit Paris · Private Client Charter',
            body: 'All capsule pieces travel via insured Paris white-glove courier with complimentary 14-day return pickup, garment steaming, and atelier alterations.',
          }
      return {
        ok: true,
        summary: `Intercepted goTo link: ${event.href}`,
        ...snapshotMeta({ lastEvent: event, eventCounter }),
      }
    }

    return { ok: false, error: `Unknown event kind: ${String(event.kind)}` }
  }

  return {
    surface,
    initialStream,
    getState: () => snapshotMeta({ stage: visibleSkus.length === 2 ? 'starter-2' : visibleSkus.length === 8 ? 'expanded-8' : 'custom' }),
    streamNextSix,
    collapseToOne,
    resetToTwo,
    changeLayout,
    handleMcpEvent,
  }
}
