// Pure ESM Cadence Surface definition (browser + Node safe, zero DOM dependency).

export const WORKFLOW_STAGES = ['Todo', 'In Progress', 'In Review', 'Done']

export function nextStage(stage) {
  const idx = WORKFLOW_STAGES.indexOf(stage)
  return WORKFLOW_STAGES[(idx + 1) % WORKFLOW_STAGES.length]
}

export const INITIAL_TASKS = [
  {
    id: 'CAD-401',
    title: 'Rotate edge JWT signing keys with zero downtime',
    owner: 'Maya Lin',
    points: 8,
    status: 'Done',
    riskTag: 'Clear',
    atRisk: false,
    meta: 'CAD-401 · Maya Lin · 8 pts · Done',
    actionNote: 'Verified in staging',
  },
  {
    id: 'CAD-402',
    title: 'Backpressure cap on multi-region sync queue',
    owner: 'Devon Park',
    points: 13,
    status: 'In Review',
    riskTag: 'Amber Risk',
    atRisk: true,
    meta: 'CAD-402 · Devon Park · 13 pts · In Review',
    actionNote: 'Watch p99 tail',
  },
  {
    id: 'CAD-403',
    title: 'Optimistic local board hydration under offline queue',
    owner: 'Nadia Okafor',
    points: 8,
    status: 'In Progress',
    riskTag: 'Clear',
    atRisk: false,
    meta: 'CAD-403 · Nadia Okafor · 8 pts · In Progress',
    actionNote: 'Sync tests active',
  },
  {
    id: 'CAD-404',
    title: 'Deterministic snapshot diffing for sprint checkpoints',
    owner: 'Tomas Novak',
    points: 5,
    status: 'Done',
    riskTag: '',
    atRisk: false,
    meta: 'CAD-404 · Tomas Novak · 5 pts · Done',
    actionNote: 'Shipped',
  },
  {
    id: 'CAD-405',
    title: 'Release 2.4 freeze verification and canary smoke gate',
    owner: 'Priya Nair',
    points: 8,
    status: 'Todo',
    riskTag: 'Amber Risk',
    atRisk: true,
    meta: 'CAD-405 · Priya Nair · 8 pts · Todo',
    actionNote: 'Blocked on CAD-402',
  },
]

export function formatTaskRow(task) {
  return {
    ...task,
    // An empty string hides the tag.
    riskTag: task.atRisk ? 'AT RISK' : '',
    meta: `${task.id} · ${task.owner} · ${task.points} pts · ${task.status}`,
    actionNote: task.atRisk ? 'Escalated' : task.status,
  }
}

export function computeSprintMetrics(tasks, release) {
  const totalPts = tasks.reduce((s, t) => s + t.points, 0)
  const donePts = tasks.filter(t => t.status === 'Done').reduce((s, t) => s + t.points, 0)
  const reviewPts = tasks.filter(t => t.status === 'In Review').reduce((s, t) => s + t.points, 0)
  const activePts = tasks.filter(t => t.status === 'In Progress').reduce((s, t) => s + t.points, 0)
  const remainingPts = Math.max(0, totalPts - donePts)
  const atRiskTasks = tasks.filter(t => t.atRisk)
  // Realistic interpolated burndown trajectory from total committed pts down to current remaining pts
  const drop = totalPts - remainingPts
  const d2 = totalPts
  const d4 = Math.max(remainingPts, Math.round(totalPts - drop * 0.25))
  const d6 = Math.max(remainingPts, Math.round(totalPts - drop * 0.54))
  const d8 = Math.max(remainingPts, Math.round(totalPts - drop * 0.78))
  const d10 = remainingPts
  const pct = totalPts > 0 ? Math.round((donePts / totalPts) * 100) : 0
  return {
    totalPts,
    donePts,
    reviewPts,
    activePts,
    remainingPts,
    pct,
    atRiskCount: atRiskTasks.length,
    atRiskIds: atRiskTasks.map(t => t.id),
    burndownValues: [d2, d4, d6, d8, d10],
    summaryLine: `${donePts}/${totalPts} pts shipped (${pct}%) · ${remainingPts} pts open · ${atRiskTasks.length} risk flag${atRiskTasks.length === 1 ? '' : 's'} · Target ${release.targetDate}`,
  }
}

export function buildCadenceLook(darkMode = false) {
  return {
    id: 'cadence-workspace',
    name: 'Cadence Alabaster',
    family: 'Minimal',
    brand: '#4F46E5',
    ink: '#18181B',
    bg: '#FBFBFD',
    accent: '#D97706',
    darkBg: '#0D0E14',
    darkInk: '#F4F4F6',
    darkBrand: '#818CF8',
    headingFont: 'sys:sans',
    bodyFont: 'sys:sans',
    labelFont: 'sys:mono',
    corners: 10,
    dark: darkMode ? 'dark' : 'light',
    headingWeight: 600,
    headingTracking: -0.025,
    typeScale: 'compact',
    custom: true,
  }
}

export const CADENCE_STYLES = {
  colors: [
    { id: 'panel', name: 'Panel Surface', value: '#FFFFFF', darkValue: '#141620' },
    { id: 'subtle', name: 'Subtle Surface', value: '#F3F4F8', darkValue: '#1B1E2C' },
    { id: 'hairline', name: 'Hairline Border', value: '#E4E4EA', darkValue: '#282B3E' },
    { id: 'amberink', name: 'Amber Risk Ink', value: '#92400E', darkValue: '#FCD34D' },
    { id: 'amberbg', name: 'Amber Risk Tint', value: '#FEF3C7', darkValue: '#2B200B' },
    { id: 'amberbd', name: 'Amber Risk Border', value: '#F59E0B', darkValue: '#B45309' },
    { id: 'indigoink', name: 'Indigo Tag Ink', value: '#3730A3', darkValue: '#C7D2FE' },
    { id: 'indigobg', name: 'Indigo Tint', value: '#EEF2FF', darkValue: '#1E1F42' },
    { id: 'okink', name: 'Healthy Ink', value: '#065F46', darkValue: '#6EE7B7' },
    { id: 'okbg', name: 'Healthy Tint', value: '#ECFDF5', darkValue: '#0B271F' },
    { id: 'onbrand', name: 'On Brand Ink', value: '#FFFFFF', darkValue: '#0D0E14' },
  ],
  text: [],
  space: { xs: 4, s: 8, m: 14, l: 20, xl: 28, '2xl': 40 },
  shadows: [
    {
      id: 'card',
      name: 'Subtle Card Lift',
      value: { x: 0, y: 1, blur: 3, spread: 0, color: '#18181B12' },
    },
  ],
}

export function createCadencePlugin(apiVersion) {
  return {
    name: 'cadence-sprint',
    version: 1,
    api: [apiVersion],
    runs: ['build'],
    trust: 'declarative',
    sources: [
      {
        name: 'tasks',
        key: 'id',
        guide: 'Keyed sprint tasks for Sprint 42 with owner, points, stage, and risk flag.',
        fields: {
          id: 'text',
          title: 'text',
          owner: 'text',
          points: 'number',
          status: 'text',
          riskTag: 'text',
          atRisk: 'boolean',
          meta: 'text',
          actionNote: 'text',
        },
        sample: INITIAL_TASKS.map(formatTaskRow),
      },
    ],
  }
}

export const CADENCE_PROFILE = {
  kinds: [
    'column',
    'row',
    'grid',
    'list',
    'box',
    'text',
    'button',
    'icon',
    'shape',
    'form',
    'field',
    'divider',
  ],
  blocks: [],
  pieces: ['sprintcard', 'riskbanner'],
  layout: 'desktop',
  elements: 160,
  depth: 12,
}

// Bespoke Piece #1: SprintCard (with props, variants, part overrides & advanceStatus / flagRisk actions)
export const SPRINT_CARD_PIECE = {
  id: 'sprintcard',
  name: 'SprintCard',
  props: [
    { key: 'issue-key', label: 'Issue Key', type: 'text', part: 'scbadge', field: 'text', default: 'CAD-402' },
    { key: 'title', label: 'Title', type: 'text', part: 'sctitle', field: 'text', default: 'Backpressure cap on multi-region sync queue' },
    { key: 'meta', label: 'Meta', type: 'text', part: 'scmeta', field: 'text', default: 'Devon Park · 13 pts · In Review' },
    { key: 'status', label: 'Status', type: 'text', part: 'scstatus', field: 'text', default: 'In Review' },
    { key: 'tone', label: 'Tone', type: 'choice', options: ['indigo', 'amber', 'emerald'], default: 'amber' },
  ],
  variants: [
    {
      when: { tone: 'indigo' },
      patch: {
        scroot: { style: { base: { border: { width: 1, color: { style: 'hairline' } } } } },
        scstatus: { style: { base: { bg: { style: 'indigobg' }, color: { style: 'indigoink' } } } },
      },
    },
    {
      when: { tone: 'amber' },
      patch: {
        scroot: { style: { base: { border: { width: 1, color: { style: 'amberbd' } } } } },
        scstatus: { style: { base: { bg: { style: 'amberbg' }, color: { style: 'amberink' } } } },
      },
    },
    {
      when: { tone: 'emerald' },
      patch: {
        scroot: { style: { base: { border: { width: 1, color: { style: 'hairline' } } } } },
        scstatus: { style: { base: { bg: { style: 'okbg' }, color: { style: 'okink' } } } },
      },
    },
  ],
  root: {
    id: 'scroot',
    kind: 'row',
    name: 'Sprint Card',
    slot: {},
    style: {
      base: {
        width: 'fill',
        bg: { style: 'panel' },
        border: { width: 1, color: { style: 'hairline' } },
        radius: 10,
        padding: [12, 16, 12, 16],
        gap: 12,
        justify: 'between',
        align: 'center',
        wrap: true,
      },
      phone: { direction: 'column', align: 'start' },
    },
    children: [
      {
        id: 'scbody',
        kind: 'column',
        name: 'Card Body',
        slot: { grow: 1 },
        style: { base: { gap: 4 } },
        children: [
          {
            id: 'sctop',
            kind: 'row',
            name: 'Card Top',
            slot: {},
            style: { base: { gap: 8, align: 'center', wrap: true } },
            children: [
              {
                id: 'scbadge',
                kind: 'text',
                name: 'Issue Key',
                slot: {},
                props: { runs: [{ text: 'CAD-402' }], level: 'span' },
                style: {
                  base: {
                    font: 'sys:mono',
                    size: 12,
                    weight: 600,
                    color: 'brand',
                  },
                },
              },
              {
                id: 'scstatus',
                kind: 'text',
                name: 'Status Pill',
                slot: {},
                props: { runs: [{ text: 'In Review' }], level: 'span' },
                style: {
                  base: {
                    font: 'sys:mono',
                    size: 11,
                    weight: 600,
                    bg: { style: 'amberbg' },
                    color: { style: 'amberink' },
                    padding: [2, 8, 2, 8],
                    radius: 999,
                  },
                },
              },
              {
                id: 'scmeta',
                kind: 'text',
                name: 'Meta',
                slot: {},
                props: { runs: [{ text: 'Devon Park · 13 pts · Critical Path' }], level: 'span' },
                style: { base: { size: 12, color: 'muted' } },
              },
            ],
          },
          {
            id: 'sctitle',
            kind: 'text',
            name: 'Task Title',
            slot: {},
            props: { runs: [{ text: 'Backpressure cap on multi-region sync queue' }], level: 'p' },
            style: { base: { size: 14, weight: 600, color: 'ink', lineHeight: 1.35 } },
          },
        ],
      },
      {
        id: 'scacts',
        kind: 'row',
        name: 'Card Actions',
        slot: {},
        style: { base: { gap: 8, align: 'center' } },
        children: [
          {
            id: 'scadv',
            kind: 'button',
            name: 'Advance Focus',
            slot: {},
            props: { label: 'Advance' },
            action: {
              name: 'advanceStatus',
              description: 'Advance the highlighted sprint card to the next workflow stage',
            },
            style: {
              base: {
                bg: 'brand',
                color: { style: 'onbrand' },
                padding: [6, 12, 6, 12],
                radius: 7,
                size: 12,
                weight: 600,
                cursor: 'pointer',
              },
            },
          },
          {
            id: 'scflag',
            kind: 'button',
            name: 'Flag Focus Risk',
            slot: {},
            props: { label: 'Toggle Risk' },
            action: {
              name: 'flagRisk',
              description: 'Toggle warm amber risk flag on the highlighted sprint card',
            },
            style: {
              base: {
                bg: { style: 'amberbg' },
                color: { style: 'amberink' },
                border: { width: 1, color: { style: 'amberbd' } },
                padding: [5, 10, 5, 10],
                radius: 7,
                size: 12,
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

// Bespoke Piece #2: RiskBanner (with props, variants, overrides & flagRisk action)
export const RISK_BANNER_PIECE = {
  id: 'riskbanner',
  name: 'RiskBanner',
  props: [
    { key: 'headline', label: 'Headline', type: 'text', part: 'rbtitle', field: 'text', default: '2 sprint items flagged at amber risk' },
    { key: 'detail', label: 'Detail', type: 'text', part: 'rbdetail', field: 'text', default: 'CAD-402 and CAD-405 sit on the Release 2.4 critical path.' },
    { key: 'state', label: 'Banner State', type: 'choice', options: ['amber', 'clear'], default: 'amber' },
  ],
  variants: [
    {
      when: { state: 'amber' },
      patch: {
        rbroot: {
          style: {
            base: {
              bg: { style: 'amberbg' },
              border: { width: 1, color: { style: 'amberbd' } },
            },
          },
        },
        rbtitle: { style: { base: { color: { style: 'amberink' } } } },
        rbdetail: { style: { base: { color: { style: 'amberink' } } } },
      },
    },
    {
      when: { state: 'clear' },
      patch: {
        rbroot: {
          style: {
            base: {
              bg: { style: 'okbg' },
              border: { width: 1, color: { style: 'okink' } },
            },
          },
        },
        rbtitle: { style: { base: { color: { style: 'okink' } } } },
        rbdetail: { style: { base: { color: { style: 'okink' } } } },
      },
    },
  ],
  root: {
    id: 'rbroot',
    kind: 'row',
    name: 'Risk Banner',
    slot: {},
    style: {
      base: {
        width: 'fill',
        bg: { style: 'amberbg' },
        border: { width: 1, color: { style: 'amberbd' } },
        radius: 10,
        padding: [10, 14, 10, 14],
        gap: 12,
        justify: 'between',
        align: 'center',
        wrap: true,
      },
    },
    children: [
      {
        id: 'rbcopy',
        kind: 'column',
        name: 'Risk Copy',
        slot: { grow: 1 },
        style: { base: { gap: 2 } },
        children: [
          {
            id: 'rbtitle',
            kind: 'text',
            name: 'Risk Title',
            slot: {},
            props: { runs: [{ text: '2 sprint items flagged at amber risk' }], level: 'p' },
            style: { base: { size: 13, weight: 600, color: { style: 'amberink' } } },
          },
          {
            id: 'rbdetail',
            kind: 'text',
            name: 'Risk Detail',
            slot: {},
            props: { runs: [{ text: 'CAD-402 and CAD-405 sit on the Release 2.4 critical path.' }], level: 'p' },
            style: { base: { size: 12, color: { style: 'amberink' } } },
          },
        ],
      },
      {
        id: 'rbact',
        kind: 'button',
        name: 'Risk Action',
        slot: {},
        props: { label: 'Cycle Risk Audit' },
        action: {
          name: 'flagRisk',
          description: 'Review or toggle risk flag escalation from the risk banner',
        },
        style: {
          base: {
            bg: { style: 'panel' },
            color: 'ink',
            border: { width: 1, color: { style: 'hairline' } },
            padding: [5, 11, 5, 11],
            radius: 7,
            size: 12,
            weight: 600,
            cursor: 'pointer',
          },
        },
      },
    ],
  },
}

export const CADENCE_PIECES = [SPRINT_CARD_PIECE, RISK_BANNER_PIECE]

export function buildBurndownGeometry(values) {
  return {
    type: 'chart',
    chart: 'area',
    view: [380, 184],
    grid: true,
    legend: true,
    labels: ['Day 2', 'Day 4', 'Day 6', 'Day 8', 'Day 10 · Freeze'],
    series: [{ name: 'Remaining pts', color: 'brand', values }],
  }
}

export function buildDependencyDiagram(tasks) {
  const byId = Object.fromEntries(tasks.map(t => [t.id, t]))
  const fillFor = (id, fallback) => {
    const t = byId[id]
    if (!t) return fallback
    if (t.status === 'Done') return 'deep'
    if (t.atRisk) return 'accent'
    if (t.status === 'In Review') return 'brand'
    return 'bg'
  }
  return {
    type: 'diagram',
    dir: 'LR',
    nodes: [
      {
        id: 'auth',
        label: 'JWT Rotate',
        sub: `CAD-401 · ${byId['CAD-401']?.status ?? 'Done'}`,
        col: 0,
        row: 0,
        fill: fillFor('CAD-401', 'deep'),
      },
      {
        id: 'queue',
        label: 'Sync Queue',
        sub: `CAD-402 · ${byId['CAD-402']?.status ?? 'In Review'}`,
        col: 1,
        row: 0,
        fill: fillFor('CAD-402', 'accent'),
      },
      {
        id: 'hydrate',
        label: 'Hydration',
        sub: `CAD-403 · ${byId['CAD-403']?.status ?? 'In Progress'}`,
        col: 1,
        row: 1,
        fill: fillFor('CAD-403', 'bg'),
      },
      {
        id: 'freeze',
        label: 'Freeze Gate',
        sub: `CAD-405 · ${byId['CAD-405']?.status ?? 'Todo'}`,
        col: 2,
        row: 0,
        fill: fillFor('CAD-405', 'brand'),
      },
    ],
    edges: [
      ['auth', 'queue', 'schema'],
      ['auth', 'hydrate', 'blocks'],
      ['queue', 'freeze', 'p99 ok'],
      ['hydrate', 'freeze', 'qa gate'],
    ],
  }
}

export function buildReleaseStamp(release) {
  return {
    type: 'stamp',
    text: `RELEASE FREEZE · ${release.releaseTag.toUpperCase()} · TARGET ${release.targetDate} · `,
    center: 'S42',
    rings: 2,
    teeth: 24,
    view: [148, 148],
  }
}

export function buildInitialDocument(
  emptySite,
  schemaVersion,
  { darkMode = false, tasks = INITIAL_TASKS, release = { targetDate: '2026-12-18', releaseTag: 'v2.4.0-rc1', bufferPts: 6 } } = {},
) {
  const doc = emptySite('surface', buildCadenceLook(darkMode))
  doc.schemaVersion = schemaVersion
  doc.styles = CADENCE_STYLES

  const metrics = computeSprintMetrics(tasks, release)
  const focusTask = tasks.find(t => t.id === 'CAD-402') ?? tasks[0]
  const riskHeadline =
    metrics.atRiskCount > 0
      ? `${metrics.atRiskCount} sprint item${metrics.atRiskCount === 1 ? '' : 's'} flagged at amber risk`
      : 'Zero sprint risks — Release 2.4 path clear'
  const riskDetail =
    metrics.atRiskCount > 0
      ? `${metrics.atRiskIds.join(', ')} require mitigation before ${release.targetDate} freeze.`
      : `All critical path issues cleared for ${release.releaseTag} (${release.targetDate}).`

  doc.pages[0].root.style = {
    base: {
      width: 'fill',
      padding: [20, 22, 24, 22],
      gap: 14,
      bg: 'bg',
    },
    tablet: { padding: [16, 16, 20, 16], gap: 12 },
    phone: { padding: [12, 12, 18, 12], gap: 10 },
  }

  doc.pages[0].root.children = [
    // 1. Top Sprint Command Header + Stamp Seal
    {
      id: 'sprinthead',
      kind: 'row',
      name: 'Sprint Header',
      slot: {},
      style: {
        base: {
          width: 'fill',
          justify: 'between',
          align: 'center',
          gap: 14,
          wrap: true,
        },
      },
      children: [
        {
          id: 'headcopy',
          kind: 'column',
          name: 'Sprint Title Stack',
          slot: { grow: 1 },
          style: { base: { gap: 4 } },
          children: [
            {
              id: 'sprinttitle',
              kind: 'text',
              name: 'Sprint Heading',
              slot: {},
              props: { runs: [{ text: 'Sprint 42 — Core Runtime & Local Sync' }], level: 'h1' },
              style: {
                base: {
                  size: 22,
                  weight: 700,
                  color: 'ink',
                  letterSpacing: -0.025,
                  lineHeight: 1.2,
                },
                phone: { size: 18 },
              },
            },
            {
              id: 'sprintmeta',
              kind: 'text',
              name: 'Sprint Summary',
              slot: {},
              props: { runs: [{ text: metrics.summaryLine }], level: 'p' },
              style: { base: { size: 13, color: 'muted', font: 'sys:mono' } },
            },
          ],
        },
        {
          id: 'freezestamp',
          kind: 'shape',
          name: 'Release Stamp Seal',
          slot: {},
          props: {
            geometry: buildReleaseStamp(release),
            stroke: { color: 'brand', width: 2 },
            fill: 'ink',
          },
          style: { base: { width: { n: 92, unit: 'px' }, height: { n: 92, unit: 'px' } } },
        },
      ],
    },

    // 2. Protected required: true Release Freeze Gate (cannot be removed or hidden)
    {
      id: 'freezegate',
      kind: 'row',
      name: 'Release Freeze Gate',
      required: true,
      slot: {},
      style: {
        base: {
          width: 'fill',
          bg: { style: 'indigobg' },
          border: { width: 1, color: 'brand' },
          radius: 10,
          padding: [9, 14, 9, 14],
          gap: 10,
          justify: 'between',
          align: 'center',
          wrap: true,
        },
      },
      children: [
        {
          id: 'gateleft',
          kind: 'row',
          name: 'Gate Label',
          slot: { grow: 1 },
          style: { base: { gap: 8, align: 'center' } },
          children: [
            {
              id: 'gateicon',
              kind: 'icon',
              name: 'Lock Icon',
              slot: {},
              props: { name: 'lock' },
              style: { base: { color: 'brand', size: 14 } },
            },
            {
              id: 'gatetext',
              kind: 'text',
              name: 'Freeze Policy',
              slot: {},
              props: {
                runs: [{ text: `Release Freeze Gate (${release.releaseTag}) · Target ${release.targetDate} · ${release.bufferPts} pts buffer locked` }],
                level: 'p',
              },
              style: { base: { size: 12, weight: 600, color: { style: 'indigoink' } } },
            },
          ],
        },
        {
          id: 'gatebadge',
          kind: 'text',
          name: 'Required Guard Badge',
          slot: {},
          props: { runs: [{ text: 'REQUIRED GATE' }], level: 'span' },
          style: {
            base: {
              font: 'sys:mono',
              size: 11,
              weight: 600,
              color: { style: 'indigoink' },
              bg: { style: 'panel' },
              padding: [2, 8, 2, 8],
              radius: 999,
            },
          },
        },
      ],
    },

    // 3. Bespoke Piece #2: RiskBanner instance (with overrides + interactive flagRisk action)
    {
      id: 'riskalert',
      kind: 'instance',
      name: 'Active Risk Alert',
      component: 'riskbanner',
      slot: {},
      set: {
        headline: riskHeadline,
        detail: riskDetail,
        state: metrics.atRiskCount > 0 ? 'amber' : 'clear',
      },
      overrides: {
        rbact: {
          props: { label: metrics.atRiskCount > 0 ? 'Escalate / Toggle' : 'Flag Audit Check' },
        },
      },
    },

    // 4. Analytics Band: Narrow Burndown Area Chart + Dependency Diagram (with edge halos)
    {
      id: 'analyticsgrid',
      kind: 'grid',
      name: 'Capacity & Dependency Grid',
      slot: {},
      style: {
        base: {
          width: 'fill',
          columns: [{ fr: 1 }, { fr: 1.28 }],
          gap: 12,
        },
        tablet: { columns: [{ fr: 1 }] },
        phone: { columns: [{ fr: 1 }] },
      },
      children: [
        {
          id: 'burndowncard',
          kind: 'column',
          name: 'Burndown Card',
          slot: {},
          style: {
            base: {
              bg: { style: 'panel' },
              border: { width: 1, color: { style: 'hairline' } },
              radius: 12,
              padding: [12, 14, 10, 14],
              gap: 6,
            },
          },
          children: [
            {
              id: 'burndowntitle',
              kind: 'text',
              name: 'Burndown Title',
              slot: {},
              props: { runs: [{ text: 'Capacity Burndown (pts remaining)' }], level: 'h2' },
              style: { base: { size: 13, weight: 600, color: 'ink' } },
            },
            {
              id: 'burndownchart',
              kind: 'shape',
              name: 'Burndown Area Chart',
              slot: {},
              props: {
                geometry: buildBurndownGeometry(metrics.burndownValues),
              },
              style: { base: { width: 'fill' } },
            },
          ],
        },
        {
          id: 'depcard',
          kind: 'column',
          name: 'Dependency Card',
          slot: {},
          style: {
            base: {
              bg: 'bg',
              border: { width: 1, color: { style: 'hairline' } },
              radius: 12,
              padding: [12, 14, 10, 14],
              gap: 6,
            },
          },
          children: [
            {
              id: 'deptitle',
              kind: 'text',
              name: 'Dependency Title',
              slot: {},
              props: { runs: [{ text: 'Release Critical-Path Dependencies' }], level: 'h2' },
              style: { base: { size: 13, weight: 600, color: 'ink' } },
            },
            {
              id: 'depdiagram',
              kind: 'shape',
              name: 'Dependency Diagram',
              slot: {},
              props: {
                geometry: buildDependencyDiagram(tasks),
              },
              style: { base: { width: 'fill' } },
            },
          ],
        },
      ],
    },

    // 5. Bespoke Piece #1: SprintCard instance (P0 Focus Card with overrides + advanceStatus & flagRisk actions)
    {
      id: 'focuswrap',
      kind: 'column',
      name: 'Critical Path Focus',
      slot: {},
      style: { base: { width: 'fill', gap: 6 } },
      children: [
        {
          id: 'focusheading',
          kind: 'text',
          name: 'Focus Heading',
          slot: {},
          props: { runs: [{ text: 'Critical-Path Focus Card' }], level: 'h2' },
          style: { base: { size: 13, weight: 600, color: 'muted' } },
        },
        {
          id: 'focuscard',
          kind: 'instance',
          name: 'Focused Sprint Card',
          component: 'sprintcard',
          slot: {},
          set: {
            'issue-key': focusTask.id,
            title: focusTask.title,
            meta: `${focusTask.owner} · ${focusTask.points} pts · Release Blocker`,
            status: focusTask.status,
            tone: focusTask.status === 'Done' ? 'emerald' : focusTask.atRisk ? 'amber' : 'indigo',
          },
          overrides: {
            scadv: { props: { label: 'Advance Stage' } },
          },
        },
      ],
    },

    // 6. Keyed setData() Sprint Task Board (5 keyed rows with advanceStatus & flagRisk actions)
    {
      id: 'boardwrap',
      kind: 'column',
      name: 'Sprint Queue Section',
      slot: {},
      style: { base: { width: 'fill', gap: 8 } },
      children: [
        {
          id: 'boardhead',
          kind: 'text',
          name: 'Sprint Queue Heading',
          slot: {},
          props: { runs: [{ text: 'Active Sprint Queue (keyed rows)' }], level: 'h2' },
          style: { base: { size: 13, weight: 600, color: 'muted' } },
        },
        {
          id: 'taskboard',
          kind: 'list',
          name: 'Sprint Task Board',
          slot: {},
          repeat: { source: 'tasks', max: 7 },
          style: {
            base: {
              width: 'fill',
              direction: 'column',
              gap: 6,
            },
          },
          children: [
            {
              id: 'taskrow',
              kind: 'row',
              name: 'Sprint Task Row',
              slot: {},
              style: {
                base: {
                  width: 'fill',
                  bg: { style: 'panel' },
                  border: { width: 1, color: { style: 'hairline' } },
                  radius: 10,
                  padding: [9, 13, 9, 13],
                  gap: 10,
                  justify: 'between',
                  align: 'center',
                  wrap: true,
                },
                phone: { direction: 'column', align: 'start', gap: 8 },
              },
              children: [
                {
                  id: 'rowinfo',
                  kind: 'column',
                  name: 'Row Info',
                  slot: { grow: 1 },
                  style: { base: { gap: 2 } },
                  children: [
                    {
                      id: 'rowtitle',
                      kind: 'text',
                      name: 'Row Title',
                      slot: {},
                      props: { runs: [{ text: 'Task title', bind: { from: 'item', field: 'title' } }], level: 'p' },
                      style: { base: { size: 13, weight: 600, color: 'ink', lineHeight: 1.3 } },
                    },
                    {
                      id: 'rowmeta',
                      kind: 'text',
                      name: 'Row Meta',
                      slot: {},
                      props: { runs: [{ text: 'CAD-000 · Owner · 0 pts', bind: { from: 'item', field: 'meta' } }], level: 'p' },
                      style: { base: { size: 12, font: 'sys:mono', color: 'muted' } },
                    },
                  ],
                },
                {
                  id: 'rowacts',
                  kind: 'row',
                  name: 'Row Actions',
                  slot: {},
                  style: { base: { gap: 6, align: 'center', wrap: true } },
                  children: [
                    {
                      id: 'rowrisk',
                      kind: 'text',
                      name: 'Row Risk Tag',
                      slot: {},
                      showIf: { from: 'item', field: 'riskTag' },
                      props: { runs: [{ text: 'AT RISK', bind: { from: 'item', field: 'riskTag' } }], level: 'span' },
                      style: {
                        base: {
                          font: 'sys:mono',
                          size: 11,
                          weight: 600,
                          bg: { style: 'amberbg' },
                          color: { style: 'amberink' },
                          border: { width: 1, color: { style: 'amberbd' } },
                          padding: [2, 8, 2, 8],
                          radius: 999,
                        },
                      },
                    },
                    {
                      id: 'rowadv',
                      kind: 'button',
                      name: 'Advance Row',
                      slot: {},
                      props: { label: 'Advance' },
                      action: {
                        name: 'advanceStatus',
                        description: 'Advance this keyed sprint task to the next stage',
                      },
                      style: {
                        base: {
                          bg: { style: 'indigobg' },
                          color: { style: 'indigoink' },
                          padding: [5, 10, 5, 10],
                          radius: 7,
                          size: 12,
                          weight: 600,
                          cursor: 'pointer',
                        },
                      },
                    },
                    {
                      id: 'rowflag',
                      kind: 'button',
                      name: 'Flag Row Risk',
                      slot: {},
                      props: { label: 'Risk' },
                      action: {
                        name: 'flagRisk',
                        description: 'Toggle amber risk flag on this keyed sprint task',
                      },
                      style: {
                        base: {
                          bg: { style: 'amberbg' },
                          color: { style: 'amberink' },
                          border: { width: 1, color: { style: 'amberbd' } },
                          padding: [4, 9, 4, 9],
                          radius: 7,
                          size: 12,
                          weight: 600,
                          cursor: 'pointer',
                        },
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },

    // 7. Native `date` Release Target Form (updates Release Freeze Gate + stamp)
    {
      id: 'releaseform',
      kind: 'form',
      name: 'Release Target Form',
      slot: {},
      action: {
        name: 'scheduleRelease',
        description: 'Update the Sprint 42 release target date, tag, and point buffer',
      },
      style: {
        base: {
          width: 'fill',
          bg: { style: 'panel' },
          border: { width: 1, color: { style: 'hairline' } },
          radius: 12,
          padding: [14, 16, 14, 16],
          gap: 10,
        },
      },
      children: [
        {
          id: 'formtitle',
          kind: 'text',
          name: 'Form Heading',
          slot: {},
          props: { runs: [{ text: 'Schedule Release Freeze Target' }], level: 'h2' },
          style: { base: { size: 13, weight: 600, color: 'ink' } },
        },
        {
          id: 'formrow',
          kind: 'row',
          name: 'Release Inputs',
          slot: {},
          style: {
            base: { width: 'fill', gap: 10, align: 'end', wrap: true },
            phone: { direction: 'column', align: 'stretch' },
          },
          children: [
            {
              id: 'fdate',
              kind: 'field',
              name: 'Release Target Date',
              slot: { grow: 1 },
              props: {
                key: 'targetDate',
                label: 'Target Freeze Date',
                input: 'date',
                required: true,
              },
              style: {
                base: {
                  size: 12,
                  color: 'muted',
                  input: { bg: 'bg', color: 'ink', border: { style: 'hairline' }, radius: 7 },
                },
              },
            },
            {
              id: 'ftag',
              kind: 'field',
              name: 'Release Tag',
              slot: { grow: 1 },
              props: {
                key: 'releaseTag',
                label: 'Release Tag',
                input: 'text',
                placeholder: 'v2.4.0-rc2',
                required: true,
              },
              style: {
                base: {
                  size: 12,
                  color: 'muted',
                  input: { bg: 'bg', color: 'ink', border: { style: 'hairline' }, radius: 7 },
                },
              },
            },
            {
              id: 'fbuf',
              kind: 'field',
              name: 'Buffer Points',
              slot: { basis: { n: 120, unit: 'px' } },
              props: {
                key: 'bufferPts',
                label: 'Buffer (pts)',
                input: 'number',
                placeholder: '6',
              },
              style: {
                base: {
                  size: 12,
                  color: 'muted',
                  input: { bg: 'bg', color: 'ink', border: { style: 'hairline' }, radius: 7 },
                },
              },
            },
            {
              id: 'fsubmit',
              kind: 'button',
              name: 'Apply Target',
              slot: {},
              props: { label: 'Update Freeze' },
              style: {
                base: {
                  bg: 'brand',
                  color: { style: 'onbrand' },
                  padding: [8, 14, 8, 14],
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
  ]

  return doc
}
