import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  API_VERSION,
  checkSiteFont,
  coversScript,
  createRegistry,
  emptySite,
  scriptsIn,
  textOf,
  walk,
} from '@culmjs/core'

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)))
const FONTS_MANIFEST_PATH = join(ROOT, 'public/fonts/manifest.json')

const RAW_FONTS = JSON.parse(readFileSync(FONTS_MANIFEST_PATH, 'utf8'))

/** All self-hosted multi-script fonts validated through checkSiteFont(). */
export const TUTOR_FONTS = Object.fromEntries(
  Object.entries(RAW_FONTS).map(([slug, raw]) => {
    const checked = checkSiteFont(raw)
    if (!checked) {
      throw new Error(`checkSiteFont() rejected font "${slug}" in public/fonts/manifest.json`)
    }
    return [slug, checked]
  }),
)

/** Warm editorial study notebook Look (cream paper, deep ink slate, study teal, rose annotation). */
export const STUDY_LOOK = {
  id: 'lingodeck-folio',
  name: 'LingoDeck Editorial Folio',
  family: 'Editorial',
  brand: '#0F766E',
  ink: '#1E293B',
  bg: '#FDFBF7',
  accent: '#E11D48',
  darkBg: '#111827',
  darkInk: '#F8FAFC',
  darkBrand: '#2DD4BF',
  headingFont: 'up:noto-serif',
  bodyFont: 'up:dm-sans',
  labelFont: 'up:jetbrains-mono',
  corners: 12,
  dark: 'light',
  edge: { width: 1, color: '#E2DACB' },
  headingWeight: 600,
  headingTracking: -0.02,
  typeScale: 'compact',
  custom: true,
}

export const STUDY_STYLES = {
  colors: [
    { id: 'card', name: 'Warm Folio Sheet', value: '#FFFFFF', darkValue: '#1E293B' },
    { id: 'parchment', name: 'Margin Parchment', value: '#F6F1E7', darkValue: '#182234' },
    { id: 'teal-deep', name: 'Study Teal Ink', value: '#0F766E', darkValue: '#2DD4BF' },
    { id: 'teal-wash', name: 'Study Teal Wash', value: '#ECFDF5', darkValue: '#134E4A' },
    { id: 'rose-ink', name: 'Annotation Rose', value: '#BE123C', darkValue: '#FDA4AF' },
    { id: 'rose-wash', name: 'Annotation Rose Wash', value: '#FFF1F2', darkValue: '#4C0519' },
    { id: 'slate-muted', name: 'Ink Graphite', value: '#475569', darkValue: '#CBD5E1' },
    { id: 'rule-warm', name: 'Notebook Rule', value: '#DDD4C3', darkValue: '#334155' },
  ],
  text: [
    {
      id: 'headword',
      name: 'Polyglot Headword',
      decl: { font: 'up:noto-serif', size: 28, weight: 700, lineHeight: 1.25 },
    },
    {
      id: 'ipa',
      name: 'IPA Phonology',
      decl: { font: 'up:jetbrains-mono', size: 13, weight: 500, letterSpacing: 0.01 },
    },
  ],
  space: { xs: 4, s: 8, m: 16, l: 24, xl: 36, '2xl': 48 },
  shadows: [
    {
      id: 'folio',
      name: 'Folio Soft Elevation',
      value: { x: 0, y: 4, blur: 16, spread: -4, color: '#1E293B18' },
    },
  ],
}

export const SURFACE_PROFILE = {
  kinds: [
    'column',
    'row',
    'grid',
    'box',
    'text',
    'button',
    'divider',
    'details',
    'form',
    'field',
    'shape',
    'list',
  ],
  blocks: [],
  layout: 'desktop',
  elements: 160,
  depth: 12,
}

export const LINGODECK_PLUGIN = {
  name: 'lingodeck-study-sources',
  version: 1,
  api: [API_VERSION],
  runs: ['build'],
  trust: 'declarative',
  sources: [
    {
      name: 'studyNotes',
      key: 'noteId',
      guide: 'Learner marginalia & mnemonic notes captured across scripts.',
      fields: {
        noteId: 'text',
        term: 'text',
        detectedScripts: 'text',
        body: 'text',
        savedAt: 'text',
      },
      sample: [
        {
          noteId: 'n-init-1',
          term: 'φιλοσοφία ↔ هندسة',
          detectedScripts: 'greek, arabic',
          body: 'Both roots traveled through Baghdad (Bayt al-Hikma) into medieval Latin scholarship.',
          savedAt: 'Seeded note',
        },
      ],
    },
  ],
}

export function createTutorRegistry(depthLimit = 16) {
  const registry = createRegistry({ limits: { depth: depthLimit } })
  registry.use(LINGODECK_PLUGIN)
  return registry
}

export function createSeededDocument() {
  const doc = emptySite('lingodeck-polyglot-surface', structuredClone(STUDY_LOOK))
  doc.styles = structuredClone(STUDY_STYLES)
  doc.fonts = [
    'up:noto-serif',
    'up:dm-sans',
    'up:jetbrains-mono',
    'up:noto-sans-arabic',
    'up:noto-sans-devanagari',
  ]
  doc.pages[0].root.style = {
    base: {
      padding: [24, 28, 28, 28],
      gap: 20,
      width: 'fill',
    },
    phone: {
      padding: [14, 14, 18, 14],
      gap: 14,
      width: 'fill',
    },
  }
  return doc
}

/**
 * Lists the scripts a document uses, node by node and in its bound rows,
 * and says whether the loaded fonts cover them.
 */
export function analyzeDocumentScripts(doc, fonts = TUTOR_FONTS, data = undefined) {
  const root = doc?.pages?.[0]?.root
  if (!root) {
    return {
      scripts: [],
      byNode: [],
      skippedKinds: [],
      dataRowScripts: [],
      fontsChecked: Object.keys(fonts),
      totalNodes: 0,
      allCovered: true,
    }
  }

  const scriptMap = new Map()
  const byNode = []
  const skippedKinds = []
  let totalNodes = 0

  const addScriptHit = (script, nodeId, kind, sample) => {
    let entry = scriptMap.get(script)
    if (!entry) {
      entry = { script, nodes: [], sample: '' }
      scriptMap.set(script, entry)
    }
    if (!entry.nodes.includes(nodeId)) entry.nodes.push(nodeId)
    if (!entry.sample && sample) entry.sample = sample.slice(0, 64)
  }

  walk(root, node => {
    totalNodes++
    const coreText = textOf(node)
    const detected = scriptsIn(coreText)
    if (detected.length) {
      byNode.push({
        id: node.id,
        kind: node.kind,
        scripts: detected,
        sample: coreText.slice(0, 60),
      })
      for (const s of detected) addScriptHit(s, node.id, node.kind, coreText)
    }

    // Summaries of details and labels of diagrams
    let extraText = ''
    if (node.kind === 'details' && typeof node.props?.summary === 'string') {
      extraText = node.props.summary
    } else if (node.kind === 'shape' && node.props?.geometry?.type === 'diagram') {
      const g = node.props.geometry
      const parts = [
        ...(g.nodes ?? []).flatMap(n => [n.label, n.sub]),
        ...(g.edges ?? []).map(e => e[2]),
      ].filter(v => typeof v === 'string')
      extraText = parts.join(' ')
    }
    if (extraText && !coreText) {
      const missed = scriptsIn(extraText)
      if (missed.length) {
        skippedKinds.push({
          id: node.id,
          kind: node.kind,
          scripts: missed,
          sample: extraText.slice(0, 60),
        })
      }
    }
  })

  // Also scan bound studyNotes rows
  const dataRowScripts = []
  const noteRows = data?.rows?.studyNotes ?? []
  for (const row of noteRows) {
    const rowText = `${row.term ?? ''} ${row.body ?? ''}`
    const detected = scriptsIn(rowText)
    if (detected.length) {
      dataRowScripts.push({
        noteId: row.noteId,
        term: row.term,
        scripts: detected,
      })
      for (const s of detected) addScriptHit(s, `row:${row.noteId}`, 'data-row', rowText)
    }
  }

  const scripts = [...scriptMap.values()].map(entry => {
    const coveredBy = Object.entries(fonts)
      .filter(([, font]) => coversScript(font, entry.script))
      .map(([slug, font]) => ({
        slug,
        family: font.family,
        files: font.files.filter(f => f.range).length,
      }))
    return {
      ...entry,
      covered: coveredBy.length > 0,
      coveredBy,
    }
  })

  return {
    scripts,
    byNode,
    skippedKinds,
    dataRowScripts,
    fontsChecked: Object.keys(fonts),
    totalNodes,
    allCovered: scripts.every(s => s.covered),
  }
}
