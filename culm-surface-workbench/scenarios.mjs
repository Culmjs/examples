import { API_VERSION, createRegistry, emptySite } from '@culmjs/core'

const UNIFIED_BASE_LOOK = {
  family: 'Instrument',
  brand: '#0369a1',
  ink: '#0f172a',
  bg: '#f8fafc',
  accent: '#d97706',
  // explicit dark-scheme look tokens!
  darkBg: '#0e1525',
  darkInk: '#edf2f7',
  darkBrand: '#38bdf8',
  headingFont: 'sys:sans',
  bodyFont: 'sys:sans',
  labelFont: 'sys:mono',
  corners: 8,
  headingWeight: 700,
  headingTracking: -0.02,
}

export const LOOKS = {
  dark: {
    ...UNIFIED_BASE_LOOK,
    id: 'pulsedesk-obsidian',
    name: 'Obsidian Ops',
    accent: '#f59e0b',
    dark: 'dark',
    texture: 'dots',
    textureStrength: 5,
  },
  light: {
    ...UNIFIED_BASE_LOOK,
    id: 'pulsedesk-daylight',
    name: 'Daylight Brief',
    dark: 'light',
    texture: 'grid',
    textureStrength: 4,
  },
}

export const SURFACE_PROFILE = {
  kinds: [
    'column',
    'row',
    'box',
    'grid',
    'list',
    'table',
    'table-row',
    'table-cell',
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
  depth: 8,
}

export function createOpsRegistry(limits) {
  const registry = limits ? createRegistry({ limits }) : createRegistry()
  registry.use({
    name: 'pulsedesk-telemetry',
    version: 1,
    api: [API_VERSION],
    runs: ['build'],
    trust: 'declarative',
    sources: [
      {
        name: 'services',
        key: 'id',
        guide: 'Live affected microservices during an active incident, keyed by service id.',
        fields: {
          id: 'text',
          name: 'text',
          region: 'text',
          status: 'text',
          latency: 'text',
          errorRate: 'text',
          owner: 'text',
        },
        sample: [
          {
            id: 'svc-edge-us',
            name: 'edge-ingress-us',
            region: 'us-east-1',
            status: 'CRITICAL',
            latency: '1,240 ms',
            errorRate: '18.4%',
            owner: 'SRE-Core',
          },
        ],
      },
    ],
  })
  return registry
}

export function initialTelemetryData() {
  return {
    values: {
      incidentId: 'INC-4821',
      incidentTitle: 'Regional Edge Saturation & Payment Gateway Backpressure',
      severity: 'SEV-1 · ACTIVE',
      p99Latency: '1,240 ms',
      errorRate: '14.8%',
      impactedRps: '42.6k req/s',
      errorBudget: '11.2% rem',
      lastUpdated: 'Tick #0 · 00:58:04 UTC',
      commanderNote: 'Awaiting regional traffic drain confirmation.',
    },
    rows: {
      services: [
        {
          id: 'svc-edge-us',
          name: 'edge-ingress-us',
          region: 'us-east-1',
          status: 'CRITICAL',
          latency: '1,240 ms',
          errorRate: '18.4%',
          owner: 'SRE-Core',
        },
        {
          id: 'svc-pay-eu',
          name: 'payments-ledger-eu',
          region: 'eu-west-1',
          status: 'DEGRADED',
          latency: '640 ms',
          errorRate: '7.1%',
          owner: 'Payments-Platform',
        },
        {
          id: 'svc-auth-ap',
          name: 'token-broker-ap',
          region: 'ap-northeast-1',
          status: 'ELEVATED',
          latency: '310 ms',
          errorRate: '2.3%',
          owner: 'Identity-Edge',
        },
      ],
    },
  }
}

export function computeTelemetryTick(prev, tick) {
  const wave = Math.sin(tick * 0.9)
  const p99 = Math.max(185, Math.round(1240 - tick * 65 + wave * 42))
  const err = Math.max(0.4, +(14.8 - tick * 1.15 + wave * 0.6).toFixed(1))
  const rps = +(42.6 - tick * 1.4 + wave * 1.1).toFixed(1)
  const budget = Math.max(4.5, +(11.2 - tick * 0.35).toFixed(1))
  const now = new Date().toISOString().slice(11, 19)

  const services = prev.rows.services.map((svc, idx) => {
    if (svc.status === 'ACKNOWLEDGED' || svc.status === 'ISOLATED') {
      const cooled = Math.max(62, 110 - tick * 5 + idx * 14)
      return {
        ...svc,
        latency: `${cooled} ms`,
        errorRate: '0.2%',
      }
    }
    const baseMs = idx === 0 ? p99 : idx === 1 ? Math.round(p99 * 0.54) : Math.round(p99 * 0.27)
    const baseErr =
      idx === 0
        ? err
        : idx === 1
          ? Math.max(0.3, +(err * 0.48).toFixed(1))
          : Math.max(0.1, +(err * 0.16).toFixed(1))
    return {
      ...svc,
      latency: `${baseMs.toLocaleString('en-US')} ms`,
      errorRate: `${baseErr}%`,
    }
  })

  return {
    values: {
      ...prev.values,
      p99Latency: `${p99.toLocaleString('en-US')} ms`,
      errorRate: `${err}%`,
      impactedRps: `${rps}k req/s`,
      errorBudget: `${budget}% rem`,
      lastUpdated: `Tick #${tick} · ${now} UTC`,
    },
    rows: { services },
  }
}

const CARD_BG = {
  angle: 180,
  stops: [
    { color: 'ink', at: 0, alpha: 0.045 },
    { color: 'ink', at: 100, alpha: 0.02 },
  ],
}

const CARD_STYLE = {
  padding: 16,
  radius: 10,
  border: { width: 1, color: 'line' },
  gradient: CARD_BG,
  gap: 10,
}

const BTN_PRIMARY = {
  padding: [7, 13, 7, 13],
  bg: 'brand',
  color: 'bg',
  radius: 6,
  weight: 600,
  size: 12.5,
}

const BTN_AMBER = {
  padding: [7, 13, 7, 13],
  bg: 'accent',
  color: 'on-accent',
  radius: 6,
  weight: 600,
  size: 12.5,
}

const BTN_GHOST = {
  padding: [7, 13, 7, 13],
  border: { width: 1, color: 'line' },
  color: 'ink',
  radius: 6,
  weight: 500,
  size: 12.5,
}

// Decl.input styling for form fields (border takes a Color token!)
const FIELD_STYLE = {
  base: {
    input: {
      bg: 'bg',
      color: 'ink',
      border: 'line',
      radius: 6,
    },
  },
}

// Scenario 1: Incident Triage Room (JSON-lines via surface.stream())
export function incidentJsonLines() {
  const ops = [
    // Root padding & spacing on homeroot
    {
      op: 'setStyle',
      id: 'homeroot',
      layer: 'base',
      decl: { padding: 20, gap: 14 },
    },
    // 1. Severity Header Banner with CSS-only pulse beacon
    {
      op: 'add',
      parent: 'homeroot',
      index: 0,
      node: {
        id: 'banner',
        kind: 'row',
        style: {
          base: {
            padding: [14, 18, 14, 18],
            radius: 10,
            bg: 'accentSoft',
            border: { width: 1, color: 'accent' },
            justify: 'between',
            align: 'center',
            gap: 14,
            wrap: true,
          },
        },
        children: [
          {
            id: 'bannerleft',
            kind: 'row',
            style: { base: { align: 'center', gap: 12 } },
            children: [
              {
                id: 'beacon',
                kind: 'box',
                style: {
                  base: {
                    width: { n: 10, unit: 'px' },
                    height: { n: 10, unit: 'px' },
                    radius: 99,
                    bg: 'accent',
                    color: 'accent',
                    pulse: { kind: 'ping', ms: 1600 },
                  },
                },
              },
              {
                id: 'bannertitles',
                kind: 'column',
                style: { base: { gap: 2 } },
                children: [
                  {
                    id: 'incbadge',
                    kind: 'text',
                    style: { base: { font: 'sys:mono', size: 11, color: 'muted' } },
                    props: {
                      runs: [
                        {
                          text: 'SEV-1',
                          bind: { from: 'site', field: 'severity' },
                          style: { weight: 700, color: 'accent', letterSpacing: 0.08 },
                        },
                        { text: '  ·  ' },
                        {
                          text: 'INC-4821',
                          bind: { from: 'site', field: 'incidentId' },
                          style: { weight: 600, color: 'brand' },
                        },
                        { text: '  ·  ' },
                        {
                          text: 'Tick #0',
                          bind: { from: 'site', field: 'lastUpdated' },
                        },
                      ],
                    },
                  },
                  {
                    id: 'inctitle',
                    kind: 'text',
                    props: {
                      level: 'h1',
                      runs: [
                        {
                          text: 'Regional Edge Saturation',
                          bind: { from: 'site', field: 'incidentTitle' },
                        },
                      ],
                    },
                    style: { base: { size: 20, lineHeight: 1.25 } },
                  },
                ],
              },
            ],
          },
          {
            id: 'banneracts',
            kind: 'row',
            style: { base: { gap: 8, align: 'center' } },
            children: [
              {
                id: 'runbooklink',
                kind: 'button',
                props: {
                  label: 'Open Runbook ↗',
                  link: { url: 'https://runbooks.pulsedesk.internal/inc-4821' },
                },
                style: { base: BTN_GHOST },
              },
              {
                id: 'pageoncall',
                kind: 'button',
                props: { label: 'Page Secondary' },
                action: { name: 'page_secondary', description: 'Page secondary incident commander' },
                style: { base: BTN_AMBER },
              },
            ],
          },
        ],
      },
    },
    // 2. Four live KPI tiles bound to setData() values
    {
      op: 'add',
      parent: 'homeroot',
      index: 1,
      node: {
        id: 'kpigrid',
        kind: 'grid',
        props: { cols: 4, tabletCols: 2, phoneCols: 2 },
        style: { base: { gap: 12 } },
        children: [
          {
            id: 'kpi1',
            kind: 'column',
            style: { base: CARD_STYLE },
            children: [
              { id: 'kpi1lbl', kind: 'text', props: { runs: [{ text: 'P99 EDGE LATENCY', style: { font: 'sys:mono', size: 11, color: 'muted', letterSpacing: 0.06 } }] } },
              { id: 'kpi1val', kind: 'text', props: { runs: [{ text: '1,240 ms', bind: { from: 'site', field: 'p99Latency' }, style: { font: 'sys:mono', size: 24, weight: 700, color: 'accent' } }] } },
            ],
          },
          {
            id: 'kpi2',
            kind: 'column',
            style: { base: CARD_STYLE },
            children: [
              { id: 'kpi2lbl', kind: 'text', props: { runs: [{ text: '5XX ERROR RATE', style: { font: 'sys:mono', size: 11, color: 'muted', letterSpacing: 0.06 } }] } },
              { id: 'kpi2val', kind: 'text', props: { runs: [{ text: '14.8%', bind: { from: 'site', field: 'errorRate' }, style: { font: 'sys:mono', size: 24, weight: 700, color: 'brand' } }] } },
            ],
          },
          {
            id: 'kpi3',
            kind: 'column',
            style: { base: CARD_STYLE },
            children: [
              { id: 'kpi3lbl', kind: 'text', props: { runs: [{ text: 'IMPACTED TRAFFIC', style: { font: 'sys:mono', size: 11, color: 'muted', letterSpacing: 0.06 } }] } },
              { id: 'kpi3val', kind: 'text', props: { runs: [{ text: '42.6k req/s', bind: { from: 'site', field: 'impactedRps' }, style: { font: 'sys:mono', size: 24, weight: 700, color: 'ink' } }] } },
            ],
          },
          {
            id: 'kpi4',
            kind: 'column',
            style: { base: CARD_STYLE },
            children: [
              { id: 'kpi4lbl', kind: 'text', props: { runs: [{ text: '30D ERROR BUDGET', style: { font: 'sys:mono', size: 11, color: 'muted', letterSpacing: 0.06 } }] } },
              { id: 'kpi4val', kind: 'text', props: { runs: [{ text: '11.2% rem', bind: { from: 'site', field: 'errorBudget' }, style: { font: 'sys:mono', size: 24, weight: 700, color: 'brand' } }] } },
            ],
          },
        ],
      },
    },
    // 3. Telemetry Chart Panel (Culm native SVG shape chart!)
    {
      op: 'add',
      parent: 'homeroot',
      index: 2,
      node: {
        id: 'chartcard',
        kind: 'column',
        style: { base: CARD_STYLE },
        children: [
          {
            id: 'charthdr',
            kind: 'row',
            style: { base: { justify: 'between', align: 'center' } },
            children: [
              { id: 'charttitle', kind: 'text', props: { level: 'h2', runs: [{ text: 'Edge Ingress p99 Latency vs Baseline (ms)' }] }, style: { base: { size: 15 } } },
              { id: 'chartsub', kind: 'text', props: { runs: [{ text: '30m window · 5m buckets', style: { font: 'sys:mono', size: 11, color: 'muted' } }] } },
            ],
          },
          {
            id: 'latchart',
            kind: 'shape',
            props: {
              label: 'Edge ingress p99 latency trend over 30 minutes',
              geometry: {
                type: 'chart',
                chart: 'area',
                view: [720, 118],
                grid: true,
                legend: true,
                labels: ['00:35', '00:40', '00:45', '00:50', '00:58'],
                series: [
                  { name: 'us-east-1', values: [134, 240, 520, 890, 1240], color: 'accent' },
                  { name: 'eu-west-1', values: [102, 135, 210, 390, 640], color: 'brand' },
                ],
              },
            },
            style: { base: { width: 'fill' } },
          },
        ],
      },
    },
    // 4. Affected Services Keyed Repeat List with Acknowledge / Escalate Actions
    {
      op: 'add',
      parent: 'homeroot',
      index: 3,
      node: {
        id: 'svcsbox',
        kind: 'column',
        style: { base: CARD_STYLE },
        children: [
          {
            id: 'svcshdr',
            kind: 'row',
            style: { base: { justify: 'between', align: 'center' } },
            children: [
              { id: 'svcstitle', kind: 'text', props: { level: 'h2', runs: [{ text: 'Affected Services (Keyed Repeat · Live setData)' }] }, style: { base: { size: 15 } } },
              { id: 'svcssub', kind: 'text', props: { runs: [{ text: 'rowKey: id · actions report row id', style: { font: 'sys:mono', size: 11, color: 'muted' } }] } },
            ],
          },
          {
            id: 'svclist',
            kind: 'list',
            props: { marker: 'none' },
            repeat: { source: 'services' },
            style: { base: { gap: 10, padding: 0, margin: 0 } },
            children: [
              {
                id: 'svcrow',
                kind: 'row',
                style: {
                  base: {
                    padding: [12, 14, 12, 14],
                    radius: 8,
                    border: { width: 1, color: 'line' },
                    justify: 'between',
                    align: 'center',
                    gap: 12,
                    wrap: true,
                  },
                },
                children: [
                  {
                    id: 'svcmeta',
                    kind: 'column',
                    style: { base: { gap: 3 } },
                    children: [
                      {
                        id: 'svcnameline',
                        kind: 'text',
                        style: { base: { font: 'sys:mono', size: 13, color: 'muted' } },
                        props: {
                          runs: [
                            { text: 'service', bind: { from: 'item', field: 'name' }, style: { weight: 700, color: 'ink' } },
                            { text: '  ·  ' },
                            { text: 'region', bind: { from: 'item', field: 'region' } },
                            { text: '  ·  ' },
                            { text: 'STATUS', bind: { from: 'item', field: 'status' }, style: { size: 11, weight: 700, color: 'accent' } },
                          ],
                        },
                      },
                      {
                        id: 'svcmetrics',
                        kind: 'text',
                        style: { base: { font: 'sys:mono', size: 12, color: 'muted' } },
                        props: {
                          runs: [
                            { text: 'p99 ' },
                            { text: '0 ms', bind: { from: 'item', field: 'latency' }, style: { weight: 600, color: 'brand' } },
                            { text: '  ·  err ' },
                            { text: '0%', bind: { from: 'item', field: 'errorRate' }, style: { weight: 600, color: 'ink' } },
                            { text: '  ·  ' },
                            { text: 'SRE', bind: { from: 'item', field: 'owner' } },
                          ],
                        },
                      },
                    ],
                  },
                  {
                    id: 'svcbtns',
                    kind: 'row',
                    style: { base: { gap: 8, align: 'center' } },
                    children: [
                      {
                        id: 'ackbtn',
                        kind: 'button',
                        props: { label: 'Acknowledge' },
                        action: { name: 'acknowledge_service', description: 'Acknowledge service alert and shift canary weight' },
                        style: { base: BTN_PRIMARY },
                      },
                      {
                        id: 'escbtn',
                        kind: 'button',
                        props: { label: 'Escalate' },
                        action: { name: 'escalate_service', description: 'Escalate service owner to war room' },
                        style: { base: BTN_GHOST },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
    // 5. Interactive Postmortem & Mitigation Update Form (must arrive with submit button in same add!)
    {
      op: 'add',
      parent: 'homeroot',
      index: 4,
      node: {
        id: 'pmcard',
        kind: 'column',
        style: { base: CARD_STYLE },
        children: [
          {
            id: 'pmhdr',
            kind: 'row',
            style: { base: { justify: 'between', align: 'center' } },
            children: [
              { id: 'pmtitle', kind: 'text', props: { level: 'h2', runs: [{ text: 'Postmortem & Mitigation Log' }] }, style: { base: { size: 15 } } },
              {
                id: 'pmstatus',
                kind: 'text',
                props: {
                  runs: [
                    { text: 'Latest: ', style: { font: 'sys:mono', size: 11, color: 'muted' } },
                    { text: 'Awaiting update', bind: { from: 'site', field: 'commanderNote' }, style: { font: 'sys:mono', size: 11, color: 'brand' } },
                  ],
                },
              },
            ],
          },
          {
            id: 'pmform',
            kind: 'form',
            action: { name: 'log_postmortem', description: 'Record incident commander mitigation note and ETA' },
            style: { base: { gap: 12 } },
            children: [
              {
                id: 'pmrow',
                kind: 'grid',
                props: { cols: 2, phoneCols: 1 },
                style: { base: { gap: 12 } },
                children: [
                  {
                    id: 'fldcmd',
                    kind: 'field',
                    style: FIELD_STYLE,
                    props: {
                      name: 'name',
                      key: 'commander',
                      label: 'Incident Commander',
                      placeholder: 'e.g. Elena Rostova (SRE)',
                      required: true,
                    },
                  },
                  {
                    id: 'fldeta',
                    kind: 'field',
                    style: FIELD_STYLE,
                    props: {
                      name: 'subject',
                      key: 'etaMinutes',
                      input: 'number',
                      label: 'Estimated Mitigation (minutes)',
                      placeholder: '15',
                    },
                  },
                ],
              },
              {
                id: 'fldnote',
                kind: 'field',
                style: FIELD_STYLE,
                props: {
                  name: 'message',
                  key: 'mitigationNote',
                  label: 'Root Cause Hypothesis & Mitigation Steps',
                  placeholder: 'Type here while telemetry ticks (input is preserved)...',
                  required: true,
                },
              },
              {
                id: 'pmfoot',
                kind: 'row',
                style: { base: { justify: 'between', align: 'center', gap: 12 } },
                children: [
                  { id: 'pmhint', kind: 'text', props: { runs: [{ text: 'Form submits via onAction without native navigation', style: { font: 'sys:mono', size: 11, color: 'muted' } }] } },
                  {
                    id: 'pmsubmit',
                    kind: 'button',
                    props: { label: 'Publish Status Update' },
                    style: { base: BTN_PRIMARY },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ]

  return ops.map(o => JSON.stringify(o))
}

// Scenario 2: Cluster Capacity Brief (Outline spelling via surface.stream({ spelling: 'outline' }))
// Demonstrates indentation parsing, one-line-late section flush, | styles, !actions, tables, details, and SVG bar chart!
export function capacityOutlineLines() {
  return [
    '*homeroot padding=24 gap=18',
    'row.caphdr | justify=between align=center gap=12 wrap=true',
    ' column.captitlecol | gap=4',
    '  text.capkicker | font="sys:mono" size=11 color=brand letterSpacing=0.08 "OUTLINE SPELLING STREAM · K8S MULTI-REGION FLEET"',
    '  # Cluster Capacity Brief',
    ' row.capacts | gap=8 align=center',
    '  button.rebal !rebalance_shard="Trigger cross-AZ shard rebalance" | padding=[8,14,8,14] bg=brand color=bg radius=6 weight=600 size=13 Rebalance Shards',
    '  button.drain !drain_canary="Drain canary node pool in us-east-1" | padding=[8,14,8,14] border={"width":1,"color":"line"} color=ink radius=6 weight=500 size=13 Drain Canary Pool',
    'grid.capkpis cols=3 tabletCols=3 phoneCols=1 | gap=12',
    ' column.ck1 | padding=16 radius=10 border={"width":1,"color":"line"} gap=6',
    '  text.ck1l | font="sys:mono" size=11 color=muted "FLEET CPU HEADROOM"',
    '  text.ck1v | font="sys:mono" size=24 weight=700 color=brand 28.4%',
    '  text.ck1s | size=12 color=muted "142 / 198 nodes scheduled"',
    ' column.ck2 | padding=16 radius=10 border={"width":1,"color":"line"} gap=6',
    '  text.ck2l | font="sys:mono" size=11 color=muted "GPU INFERENCE QUEUE"',
    '  text.ck2v | font="sys:mono" size=24 weight=700 color=accent 84.1%',
    '  text.ck2s | size=12 color=muted "us-east-1 H100 pool near cap"',
    ' column.ck3 | padding=16 radius=10 border={"width":1,"color":"line"} gap=6',
    '  text.ck3l | font="sys:mono" size=11 color=muted "AUTOSCALER WARM POOL"',
    '  text.ck3v | font="sys:mono" size=24 weight=700 color=ink "18 nodes"',
    '  text.ck3s | size=12 color=muted "Cold start p95: 38 sec"',
    'column.capchartbox | padding=16 radius=10 border={"width":1,"color":"line"} gap=10',
    ' ## Regional Compute Utilization (%)',
    ' shape.capchart label="Regional compute saturation" geometry={"type":"chart","chart":"bar","view":[720,150],"grid":true,"legend":true,"labels":["us-east-1","us-west-2","eu-west-1","eu-central-1","ap-ne-1"],"series":[{"name":"CPU %","values":[76,58,64,49,61],"color":"brand"},{"name":"Memory %","values":[84,62,71,53,68],"color":"accent"}]} | width=fill',
    'column.poolcard | padding=16 radius=10 border={"width":1,"color":"line"} gap=10',
    ' ## Node Pool Allocation Matrix',
    ' table.pooltbl header=true | width=fill',
    '  table-row.pr0',
    '   table-cell.pc01',
    '    text.pt01 | font="sys:mono" size=12 weight=700 color=muted Pool',
    '   table-cell.pc02',
    '    text.pt02 | font="sys:mono" size=12 weight=700 color=muted Region',
    '   table-cell.pc03',
    '    text.pt03 | font="sys:mono" size=12 weight=700 color=muted Nodes',
    '   table-cell.pc04',
    '    text.pt04 | font="sys:mono" size=12 weight=700 color=muted Saturation',
    '  table-row.pr1',
    '   table-cell.pc11',
    '    text.pt11 | font="sys:mono" size=13 "c7g-ingress"',
    '   table-cell.pc12',
    '    text.pt12 | size=13 "us-east-1"',
    '   table-cell.pc13',
    '    text.pt13 | font="sys:mono" size=13 "64 / 72"',
    '   table-cell.pc14',
    '    text.pt14 | font="sys:mono" size=13 weight=700 color=accent 88.9%',
    '  table-row.pr2',
    '   table-cell.pc21',
    '    text.pt21 | font="sys:mono" size=13 "m7i-ledger"',
    '   table-cell.pc22',
    '    text.pt22 | size=13 "eu-west-1"',
    '   table-cell.pc23',
    '    text.pt23 | font="sys:mono" size=13 "46 / 64"',
    '   table-cell.pc24',
    '    text.pt24 | font="sys:mono" size=13 weight=700 color=brand 71.8%',
    '  table-row.pr3',
    '   table-cell.pc31',
    '    text.pt31 | font="sys:mono" size=13 "g6-inference"',
    '   table-cell.pc32',
    '    text.pt32 | size=13 "ap-northeast-1"',
    '   table-cell.pc33',
    '    text.pt33 | font="sys:mono" size=13 "32 / 62"',
    '   table-cell.pc34',
    '    text.pt34 | font="sys:mono" size=13 weight=700 color=ink 51.6%',
    'details.capdiag marker=chevron-end open | padding=14 radius=10 border={"width":1,"color":"line"} "Autoscaler Recommendation & Shard Plan"',
    ' text.diagnote | size=13 color=muted "Shifting 12% of us-east-1 stateless edge traffic to eu-west-1 reduces peak c7g saturation below 74% within 90 seconds with zero cold-start penalty."',
  ]
}

// Scenario 3: Deployment Rollback Approval
// Initial document pre-seeded with a `required: true` compliance audit notice that refuses removal or hiding!
export function rollbackInitialDocument(look) {
  const doc = emptySite('surface', look)
  doc.pages[0].root.style = { base: { padding: 24, gap: 18 } }
  doc.pages[0].root.children = [
    {
      id: 'auditnotice',
      kind: 'box',
      name: 'Required SOC-2 Compliance Notice',
      slot: {},
      required: true,
      style: {
        base: {
          padding: [12, 16, 12, 16],
          radius: 8,
          bg: 'accentSoft',
          border: { width: 1, color: 'accent' },
        },
      },
      children: [
        {
          id: 'auditcopy',
          kind: 'text',
          name: 'Audit Copy',
          slot: {},
          props: {
            runs: [
              { text: 'LOCKED · required: true  —  ', style: { font: 'sys:mono', size: 11, weight: 700, color: 'accent' } },
              {
                text: 'SOC-2 Production Change Control: Every rollback decision is cryptographically logged with approver identity, target release digest, and revision stamp. This disclosure cannot be removed or hidden by any generated operation.',
                style: { size: 13 },
              },
            ],
          },
        },
      ],
    },
  ]
  return doc
}

export function rollbackJsonLines() {
  const ops = [
    {
      op: 'add',
      parent: 'homeroot',
      index: 1,
      node: {
        id: 'rbheader',
        kind: 'row',
        style: { base: { justify: 'between', align: 'center', wrap: true, gap: 12 } },
        children: [
          {
            id: 'rbtitlecol',
            kind: 'column',
            style: { base: { gap: 4 } },
            children: [
              { id: 'rbkicker', kind: 'text', props: { runs: [{ text: 'CHANGE GATE · BASE REVISION & IDEMPOTENCY KEY', style: { font: 'sys:mono', size: 11, color: 'brand', letterSpacing: 0.06 } }] } },
              { id: 'rbtitle', kind: 'text', props: { level: 'h1', runs: [{ text: 'Deployment Rollback Approval · v2026.12.09-rc4 → rc3' }] }, style: { base: { size: 20 } } },
            ],
          },
          {
            id: 'rbdiffbtn',
            kind: 'button',
            props: { label: 'Inspect Diff ↗', link: { url: 'https://git.pulsedesk.internal/edge/compare/rc3...rc4' } },
            style: { base: BTN_GHOST },
          },
        ],
      },
    },
    {
      op: 'add',
      parent: 'homeroot',
      index: 2,
      node: {
        id: 'rbmetrics',
        kind: 'grid',
        props: { cols: 3, phoneCols: 1 },
        style: { base: { gap: 12 } },
        children: [
          {
            id: 'rbm1',
            kind: 'column',
            style: { base: CARD_STYLE },
            children: [
              { id: 'rbm1l', kind: 'text', props: { runs: [{ text: 'CANDIDATE DIGEST', style: { font: 'sys:mono', size: 11, color: 'muted' } }] } },
              { id: 'rbm1v', kind: 'text', props: { runs: [{ text: 'sha256:9f4c…e81a', style: { font: 'sys:mono', size: 17, weight: 700, color: 'accent' } }] } },
            ],
          },
          {
            id: 'rbm2',
            kind: 'column',
            style: { base: CARD_STYLE },
            children: [
              { id: 'rbm2l', kind: 'text', props: { runs: [{ text: 'ROLLBACK TARGET', style: { font: 'sys:mono', size: 11, color: 'muted' } }] } },
              { id: 'rbm2v', kind: 'text', props: { runs: [{ text: 'v2026.12.08-rc3', style: { font: 'sys:mono', size: 17, weight: 700, color: 'brand' } }] } },
            ],
          },
          {
            id: 'rbm3',
            kind: 'column',
            style: { base: CARD_STYLE },
            children: [
              { id: 'rbm3l', kind: 'text', props: { runs: [{ text: 'CANARY REGRESSION', style: { font: 'sys:mono', size: 11, color: 'muted' } }] } },
              { id: 'rbm3v', kind: 'text', props: { runs: [{ text: '+16.2% 5xx', style: { font: 'sys:mono', size: 17, weight: 700, color: 'accent' } }] } },
            ],
          },
        ],
      },
    },
    {
      op: 'add',
      parent: 'homeroot',
      index: 3,
      node: {
        id: 'rbchartbox',
        kind: 'column',
        style: { base: CARD_STYLE },
        children: [
          { id: 'rbchartlbl', kind: 'text', props: { level: 'h2', runs: [{ text: 'Canary vs Stable Error Rate (%) Since Rollout' }] }, style: { base: { size: 15 } } },
          {
            id: 'rbchart',
            kind: 'shape',
            props: {
              label: 'Canary error rate spike compared to stable release',
              geometry: {
                type: 'chart',
                chart: 'line',
                view: [720, 140],
                grid: true,
                legend: true,
                labels: ['T+0m', 'T+2m', 'T+4m', 'T+6m', 'T+8m', 'T+10m'],
                series: [
                  { name: 'rc4 canary', values: [0.3, 1.4, 5.8, 11.2, 16.5, 18.4], color: 'accent' },
                  { name: 'rc3 stable', values: [0.2, 0.2, 0.3, 0.2, 0.2, 0.3], color: 'brand' },
                ],
              },
            },
            style: { base: { width: 'fill' } },
          },
        ],
      },
    },
    {
      op: 'add',
      parent: 'homeroot',
      index: 4,
      node: {
        id: 'rbformbox',
        kind: 'column',
        style: { base: CARD_STYLE },
        children: [
          { id: 'rbformtitle', kind: 'text', props: { level: 'h2', runs: [{ text: 'Authorize Production Rollback' }] }, style: { base: { size: 15 } } },
          {
            id: 'rbform',
            kind: 'form',
            action: { name: 'approve_rollback', description: 'Authorize automated rollback to previous stable digest' },
            style: { base: { gap: 12 } },
            children: [
              {
                id: 'rbgrid',
                kind: 'grid',
                props: { cols: 3, tabletCols: 2, phoneCols: 1 },
                style: { base: { gap: 12 } },
                children: [
                  {
                    id: 'rbfldapprover',
                    kind: 'field',
                    style: FIELD_STYLE,
                    props: {
                      name: 'email',
                      key: 'approverEmail',
                      input: 'email',
                      label: 'Approver Corporate Email',
                      placeholder: 'oncall-lead@pulsedesk.example',
                      required: true,
                    },
                  },
                  {
                    id: 'rbfldpct',
                    kind: 'field',
                    style: FIELD_STYLE,
                    props: {
                      name: 'subject',
                      key: 'drainPercent',
                      input: 'number',
                      label: 'Immediate Traffic Shift (%)',
                      placeholder: '100',
                      required: true,
                    },
                  },
                  {
                    id: 'rbflddate',
                    kind: 'field',
                    style: FIELD_STYLE,
                    props: {
                      name: 'subject',
                      key: 'freezeUntil',
                      input: 'date',
                      label: 'Change Freeze Until (date)',
                    },
                  },
                ],
              },
              {
                id: 'rbfldreason',
                kind: 'field',
                style: FIELD_STYLE,
                props: {
                  name: 'message',
                  key: 'justification',
                  label: 'Rollback Audit Justification',
                  placeholder: 'Blast radius & verification plan for rc3...',
                  required: true,
                },
              },
              {
                id: 'rbfoot',
                kind: 'row',
                style: { base: { justify: 'between', align: 'center', gap: 12 } },
                children: [
                  { id: 'rbhint', kind: 'text', props: { runs: [{ text: 'Signed with baseRevision & server-verified input', style: { font: 'sys:mono', size: 11, color: 'muted' } }] } },
                  {
                    id: 'rbsubmit',
                    kind: 'button',
                    props: { label: 'Execute Rollback to rc3' },
                    style: { base: BTN_AMBER },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ]

  return ops.map(o => JSON.stringify(o))
}
