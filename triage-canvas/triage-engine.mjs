import crypto from 'node:crypto'
import { API_VERSION, createRegistry, emptySite } from '@culmjs/core'
import {
  createSurface,
  DESCRIBE_VERSION,
  describeSurface,
  ORDER_RULES,
  OUTLINE_VERSION,
} from '@culmjs/surface'
import {
  MCP_APPS_ACTION_TOOL,
  mcpAppsActionTool,
  mcpAppsResource,
} from '@culmjs/surface/mcp-apps'

export const CAREFLOW_LOOK = {
  id: 'careflow-clinical',
  name: 'CareFlow Clinical',
  family: 'Minimal',
  brand: '#0F4C5C',
  ink: '#14242B',
  bg: '#FFFFFF',
  accent: '#D95D39',
  headingFont: 'cat:newsreader',
  bodyFont: 'cat:ibm-plex-sans',
  corners: 12,
  dark: 'light',
}

export const CAREFLOW_PROFILE = {
  kinds: [
    'column',
    'row',
    'box',
    'grid',
    'list',
    'text',
    'icon',
    'button',
    'divider',
    'form',
    'field',
    'details',
    'shape',
  ],
  blocks: [],
  layout: 'desktop',
  elements: 155,
  depth: 8,
}

export const MCP_APPS_PROFILE = {
  kinds: [
    'column',
    'row',
    'box',
    'grid',
    'list',
    'text',
    'icon',
    'button',
    'divider',
    'form',
    'field',
    'details',
    'shape',
  ],
  blocks: [],
  layout: 'tablet',
  elements: 120,
  depth: 8,
}

export const PATIENT_CASES = {
  'elena-vance': {
    id: 'elena-vance',
    name: 'Elena Vance',
    demographics: '54F · MRN-48291 · Cardiology Intake',
    acuityCode: 'ESI-2 Urgent',
    acuityTone: 'accent',
    pulseKind: 'ping',
    pulseMs: 1600,
    chiefComplaint:
      'Intermittent substernal chest pressure with exertional dyspnea beginning 4 hours ago.',
    recommendedPathway:
      'Priority same-day ECG, serial high-sensitivity troponin, and cardiopulmonary consult.',
    defaultDate: '2026-12-11',
    defaultEmail: 'elena.vance@patient.careflow.example',
    defaultPain: 7,
    vitals: {
      hr: '104 bpm',
      bp: '156/94 mmHg',
      spo2: '94% RA',
      temp: '37.1 °C',
    },
    vitalsSeries: [
      { name: 'Heart Rate (bpm)', values: [78, 86, 93, 100, 104], color: '#D95D39' },
      { name: 'Pain Score (×10)', values: [30, 42, 55, 65, 70], color: '#0F4C5C' },
    ],
    vitalsLabels: ['-4h', '-3h', '-2h', '-1h', 'Now'],
    protocolUrl: 'https://careflow.example/protocols/esi-2-chest-pressure',
    symptoms: [
      {
        id: 'sym-chest',
        title: 'Substernal chest tightness on exertion',
        severity: 'High · Flagged',
        onset: '4h ago · radiating to left shoulder',
        actionLabel: 'Clear Flag',
        flagged: true,
        guidance:
          'Obtain 12-lead ECG within 10 minutes of arrival; monitor continuous telemetry.',
      },
      {
        id: 'sym-dyspnea',
        title: 'Shortness of breath climbing 1 flight',
        severity: 'Moderate · Active',
        onset: '3h ago · improves at rest',
        actionLabel: 'Flag Priority',
        flagged: false,
        guidance:
          'Assess resting vs ambulatory SpO2 and evaluate for orthopnea or bibasilar crackles.',
      },
      {
        id: 'sym-diaphoresis',
        title: 'Mild diaphoresis & lightheadedness',
        severity: 'High · Flagged',
        onset: '90m ago · brief episode',
        actionLabel: 'Clear Flag',
        flagged: true,
        guidance:
          'Check orthostatic vitals and bedside glucose; prioritize immediate clinician review.',
      },
      {
        id: 'sym-meds',
        title: 'Missed morning lisinopril 10 mg dose',
        severity: 'Context · Active',
        onset: 'Today 08:00',
        actionLabel: 'Flag Priority',
        flagged: false,
        guidance:
          'Reconcile home antihypertensives and confirm last aspirin or nitrate intake.',
      },
    ],
  },
  'marcus-chen': {
    id: 'marcus-chen',
    name: 'Marcus Chen',
    demographics: '31M · MRN-71904 · Neurology Triage',
    acuityCode: 'ESI-3 Semi-Urgent',
    acuityTone: 'brand',
    pulseKind: 'beat',
    pulseMs: 2200,
    chiefComplaint:
      'Unilateral throbbing temporal headache with visual aura and photophobia lasting 36 hours.',
    recommendedPathway:
      'Same-week neurology rapid clinic, focused cranial nerve exam, and acute abortive review.',
    defaultDate: '2026-12-13',
    defaultEmail: 'marcus.chen@patient.careflow.example',
    defaultPain: 6,
    vitals: {
      hr: '78 bpm',
      bp: '124/78 mmHg',
      spo2: '99% RA',
      temp: '36.8 °C',
    },
    vitalsSeries: [
      { name: 'Heart Rate (bpm)', values: [70, 74, 79, 81, 78], color: '#0F4C5C' },
      { name: 'Pain Score (×10)', values: [25, 45, 60, 62, 60], color: '#D95D39' },
    ],
    vitalsLabels: ['-24h', '-18h', '-12h', '-6h', 'Now'],
    protocolUrl: 'https://careflow.example/protocols/esi-3-migraine-aura',
    symptoms: [
      {
        id: 'sym-aura',
        title: 'Scintillating visual scotoma (right field)',
        severity: 'Moderate · Flagged',
        onset: '36h ago · 25m duration',
        actionLabel: 'Clear Flag',
        flagged: true,
        guidance:
          'Verify visual fields are intact and confirm absence of focal motor weakness or aphasia.',
      },
      {
        id: 'sym-photo',
        title: 'Photophobia and mild nausea without emesis',
        severity: 'Moderate · Active',
        onset: '30h ago · persistent',
        actionLabel: 'Flag Priority',
        flagged: false,
        guidance:
          'Offer dim intake room; assess oral hydration and prior triptan response.',
      },
      {
        id: 'sym-neck',
        title: 'No nuchal rigidity or fever reported',
        severity: 'Reassuring · Active',
        onset: 'Screened today',
        actionLabel: 'Flag Priority',
        flagged: false,
        guidance:
          'Negative meningeal red flags; re-verify abrupt thunderclap onset absence at exam.',
      },
    ],
  },
  'priya-patel': {
    id: 'priya-patel',
    name: 'Priya Patel',
    demographics: '42F · MRN-55312 · Preventive Endocrinology',
    acuityCode: 'ESI-4 Routine',
    acuityTone: 'brand',
    pulseKind: 'beat',
    pulseMs: 2800,
    chiefComplaint:
      'Quarterly levothyroxine dose check, mild afternoon fatigue, and routine metabolic lab review.',
    recommendedPathway:
      'Scheduled outpatient primary/endocrine visit with fasting TSH, free T4, and lipid panel.',
    defaultDate: '2026-12-18',
    defaultEmail: 'priya.patel@patient.careflow.example',
    defaultPain: 1,
    vitals: {
      hr: '68 bpm',
      bp: '116/72 mmHg',
      spo2: '99% RA',
      temp: '36.6 °C',
    },
    vitalsSeries: [
      { name: 'Heart Rate (bpm)', values: [66, 67, 70, 69, 68], color: '#0F4C5C' },
      { name: 'Fatigue Index', values: [24, 28, 32, 30, 26], color: '#2A7F8E' },
    ],
    vitalsLabels: ['Aug', 'Sep', 'Oct', 'Nov', 'Now'],
    protocolUrl: 'https://careflow.example/protocols/esi-4-thyroid-review',
    symptoms: [
      {
        id: 'sym-fatigue',
        title: 'Mild late-afternoon fatigue over 3 weeks',
        severity: 'Low · Active',
        onset: '3 weeks · stable',
        actionLabel: 'Flag Priority',
        flagged: false,
        guidance:
          'Confirm morning levothyroxine timing relative to coffee and iron supplements.',
      },
      {
        id: 'sym-labs',
        title: 'Fasting TSH & Free T4 order ready',
        severity: 'Planned · Active',
        onset: 'Due this week',
        actionLabel: 'Flag Priority',
        flagged: false,
        guidance:
          'Collect morning fasting specimen 24-48 hours prior to scheduled follow-up.',
      },
    ],
  },
}

export function createCareFlowRegistry(limits) {
  const reg = createRegistry(limits ? { limits } : undefined)
  reg.use({
    name: 'careflow-clinical',
    version: 1,
    api: [API_VERSION],
    runs: ['build'],
    trust: 'declarative',
    sources: [
      {
        name: 'symptoms',
        key: 'id',
        guide: 'Keyed patient triage symptoms for interactive priority flagging.',
        fields: {
          id: 'text',
          title: 'text',
          severity: 'text',
          onset: 'text',
          actionLabel: 'text',
          flagged: 'boolean',
          guidance: 'text',
        },
        sample: PATIENT_CASES['elena-vance'].symptoms,
      },
    ],
  })
  return reg
}

/**
 * Build a server-seeded SiteDocument holding an explicit `required: true` HIPAA Privacy & Clinical Consent notice.
 * Because `required: true` is placed on the initial document before calling `createSurface`, no generative stream
 * or batch can remove, hide, or alter its `required` flag (`surface.required` / `required`).
 */
export function buildSeededDocument(surfaceName = 'careflow-triage') {
  const doc = emptySite(surfaceName, CAREFLOW_LOOK)
  doc.pages[0].root.children = [
    {
      id: 'hipaa',
      name: 'HIPAA Privacy Notice',
      kind: 'box',
      slot: {},
      required: true,
      props: {},
      style: {
        base: {
          bg: '#EEF6F6',
          border: { width: 1, color: '#C5DCDC' },
          radius: 10,
          padding: 12,
        },
      },
      children: [
        {
          id: 'hipaarow',
          name: 'HIPAA Row',
          kind: 'row',
          slot: {},
          props: {},
          style: { base: { gap: 10, align: 'center' } },
          children: [
            {
              id: 'hipaaicon',
              name: 'HIPAA Lock Icon',
              kind: 'icon',
              slot: {},
              props: { name: 'lock', label: 'HIPAA protected notice' },
              style: {
                base: {
                  color: 'brand',
                  width: { n: 16, unit: 'px' },
                  height: { n: 16, unit: 'px' },
                },
              },
            },
            {
              id: 'hipaatxt',
              name: 'HIPAA Notice Copy',
              kind: 'text',
              slot: {},
              props: {
                runs: [
                  {
                    text: 'HIPAA Protected Intake Notice: ',
                    style: { weight: 700 },
                  },
                  {
                    text: 'This generative triage brief assists clinical scheduling and is not a medical diagnosis. Call 911 immediately for worsening chest pain, fainting, or respiratory distress.',
                  },
                ],
              },
              style: { base: { size: 12, color: 'ink', lineHeight: 1.45 } },
            },
          ],
        },
      ],
    },
  ]
  return doc
}

function q(str) {
  return JSON.stringify(str)
}

/**
 * Generates the CareFlow Primary Clinical Triage Brief in Outline Spelling (`OUTLINE_VERSION: 2`).
 * Uses:
 * - Drifting clinical dot pattern (`pattern.drift: "xy"`)
 * - Pulsing clinical acuity beacon (`style.pulse`)
 * - SVG Vitals Trend Chart (`shape` `chart: "line"`)
 * - Keyed interactive symptom rows (`list` with `repeat` on keyed source `symptoms`, `action` button + `details`)
 * - `input: "date"` field inside an `action` form with `style.input`
 */
export function buildPrimaryOutline(c) {
  const badgeBg = c.acuityTone === 'accent' ? '#D95D39' : '#0F4C5C'
  const patternProp = JSON.stringify({
    tile: 'dots',
    color: 'brand',
    strength: 12,
    size: 18,
    drift: 'xy',
    driftMs: 42000,
  })
  const pulseProp = JSON.stringify({ kind: c.pulseKind, ms: c.pulseMs })
  const chartGeom = JSON.stringify({
    type: 'chart',
    chart: 'line',
    series: c.vitalsSeries,
    labels: c.vitalsLabels,
    view: [520, 145],
    grid: true,
    legend: true,
  })
  const fieldInputStyle = JSON.stringify({
    bg: '#F8FBFC',
    color: '#14242B',
    border: '#B8D2D4',
    radius: 8,
  })

  return [
    // Section 1: Patient Triage Header Banner with drifting pattern + pulsing acuity beacon
    `box.banner pattern=${patternProp} ^homeroot:0 | bg=#F3F9F9 border={"width":1,"color":"#C7DEDE"} radius=12 padding=[14,16,14,16]`,
    ` column.bancol | gap=8`,
    `  row.banhead | justify=between align=center gap=10 wrap=true`,
    `   row.acuityrow | gap=8 align=center`,
    `    box.pulsebeacon | bg=${q(badgeBg)} color=${q(badgeBg)} width={"n":9,"unit":"px"} height={"n":9,"unit":"px"} radius=999 pulse=${pulseProp}`,
    `    text.acuitybadge | bg=${q(badgeBg)} color=#FFFFFF size=11 weight=700 padding=[3,10,3,10] radius=999 width=fit ${q(c.acuityCode)}`,
    `    text.demo | color=#3A5A63 size=12 weight=500 ${q(c.demographics)}`,
    `   button.protbtn link={"url":${q(c.protocolUrl)}} | bg=#FFFFFF color=brand border={"width":1,"color":"#B8D2D4"} radius=8 padding=[6,12,6,12] size=12 weight=600 Protocol Guide`,
    `  text.ptname h2 | color=ink size=22 weight=600 ${q(c.name + ' — Clinical Triage Brief')}`,
    `  text.cc | color=ink size=13 lineHeight=1.45 ${q(c.chiefComplaint)}`,
    `  text.pathway | color=brand size=12 weight=600 ${q('Recommended pathway: ' + c.recommendedPathway)}`,

    // Section 2: Vitals Strip + Trend Chart
    `column.vitalswrap ^homeroot:1 | gap=10`,
    ` grid.vitalsgrid cols=4 tabletCols=2 phoneCols=2 | gap=8`,
    `  box.vhr | bg=#FFFFFF border={"width":1,"color":"#D5E6E6"} radius=10 padding=[9,12,9,12]`,
    `   text.vhrlbl | color=#4B6971 size=11 weight=600 Heart Rate`,
    `   text.vhrval | color=${q(c.acuityTone === 'accent' ? '#D95D39' : '#0F4C5C')} size=17 weight=700 ${q(c.vitals.hr)}`,
    `  box.vbp | bg=#FFFFFF border={"width":1,"color":"#D5E6E6"} radius=10 padding=[9,12,9,12]`,
    `   text.vbplbl | color=#4B6971 size=11 weight=600 Blood Pressure`,
    `   text.vbpval | color=ink size=17 weight=700 ${q(c.vitals.bp)}`,
    `  box.vspo2 | bg=#FFFFFF border={"width":1,"color":"#D5E6E6"} radius=10 padding=[9,12,9,12]`,
    `   text.vspo2lbl | color=#4B6971 size=11 weight=600 Oxygen Sat`,
    `   text.vspo2val | color=brand size=17 weight=700 ${q(c.vitals.spo2)}`,
    `  box.vtemp | bg=#FFFFFF border={"width":1,"color":"#D5E6E6"} radius=10 padding=[9,12,9,12]`,
    `   text.vtemplbl | color=#4B6971 size=11 weight=600 Temperature`,
    `   text.vtempval | color=ink size=17 weight=700 ${q(c.vitals.temp)}`,
    ` box.chartbox | bg=#FFFFFF border={"width":1,"color":"#D5E6E6"} radius=12 padding=[10,14,10,14]`,
    `  row.charthead | justify=between align=center gap=8`,
    `   text.charttitle | color=ink size=13 weight=600 Vitals Telemetry Trend`,
    `   text.chartsub | color=#4B6971 size=11 SVG rendered via s-at classes`,
    `  shape.vitalschart geometry=${chartGeom} label="Vitals trend chart" | width=fill height={"n":108,"unit":"px"}`,

    // Section 3: Keyed Interactive Symptom Checklist (driven by live setData + rowKey)
    `column.symsec ^homeroot:2 | gap=8`,
    ` row.symhead | justify=between align=center`,
    `  text.symtitle h3 | color=ink size=16 weight=600 Active Symptom Checklist`,
    `  text.symhint | color=#4B6971 size=11 Live keyed rows via setData()`,
    ` list.symlist $repeat={"source":"symptoms"} | gap=6`,
    `  box.symcard | bg=#FFFFFF border={"width":1,"color":"#D5E6E6"} radius=10 padding=[9,12,9,12]`,
    `   column.syminner | gap=4`,
    `    row.symtop | justify=between align=center gap=8 wrap=true`,
    `     column.symmeta | gap=2`,
    `      text.symname runs=[{"text":"","bind":{"from":"item","field":"title"}}] | color=ink size=13 weight=600`,
    `      text.symonset runs=[{"text":"","bind":{"from":"item","field":"severity"}},{"text":" · "},{"text":"","bind":{"from":"item","field":"onset"}}] | color=#4B6971 size=11`,
    `     button.symbtn !toggle_symptom_flag="Toggle priority flag for this symptom row" $bind={"label":{"from":"item","field":"actionLabel"}} | bg=#EEF6F6 color=brand border={"width":1,"color":"#B8D2D4"} radius=8 padding=[5,11,5,11] size=11 weight=600 Flag`,
    `    details.symdet summary="Clinical triage guidance" marker=chevron | color=#3A5A63 size=11`,
    `     text.symguide runs=[{"text":"","bind":{"from":"item","field":"guidance"}}] | color=#3A5A63 size=12 lineHeight=1.4`,

    // Section 4: Appointment Intake Form with `input: "date"` (newly allowed in surfaces!)
    `box.formcard ^homeroot:3 | bg=#FFFFFF border={"width":1,"color":"#C7DEDE"} radius=12 padding=[14,16,14,16]`,
    ` column.formwrap | gap=10`,
    `  row.formhead | justify=between align=center gap=8`,
    `   text.formtitle h3 | color=ink size=16 weight=600 Schedule Triage Intake Visit`,
    `   text.formnote | color=brand size=11 weight=600 "We confirm within one working hour"`,
    `  form.intakeform !schedule_triage_visit="Submit triage intake and preferred visit date"`,
    `   grid.formgrid cols=2 tabletCols=2 phoneCols=1 | gap=10`,
    `    field.fdate key=preferredDate input=date required description="The server checks the date" | input=${fieldInputStyle} Preferred Visit Date`,
    `    field.fname key=patientName name=name input=text required placeholder=${q(c.name)} | input=${fieldInputStyle} Patient Full Name`,
    `    field.femail key=contactEmail name=email input=email required placeholder=${q(c.defaultEmail)} | input=${fieldInputStyle} Portal Email`,
    `    field.fpain key=painLevel input=number placeholder="0 to 10 (no min/max in surfaces)" description="Server validates 0-10 bounds" | input=${fieldInputStyle} Pain Severity (0-10)`,
    `   field.fnotes key=chiefComplaint name=message placeholder="Describe symptom changes, triggers, or current medications..." | input=${fieldInputStyle} Intake Notes & Medications`,
    `   row.submitrow | justify=between align=center gap=10 wrap=true`,
    `    text.formstatus | color=#4B6971 size=12 Ready — submit sends structured event to CareFlow server.`,
    `    button.submitbtn | bg=brand color=#FFFFFF radius=8 padding=[8,14,8,14] size=12 weight=600 Confirm Triage Intake`,
  ].join('\n')
}

/**
 * Compact surface rendered INSIDE the live `@culmjs/surface/mcp-apps` sandboxed iframe!
 * Demonstrates real MCP Apps SEP-1865 host <-> sandboxed view rendering, `tools/call` (`culm_surface_event`),
 * `input: "date"` form submission inside `allow-forms` sandbox, press button, external link (`goTo`), and pulsing status dot.
 */
export function buildMcpAppsOutline(c) {
  const badgeBg = c.acuityTone === 'accent' ? '#D95D39' : '#0F4C5C'
  const pulseProp = JSON.stringify({ kind: c.pulseKind, ms: c.pulseMs })
  const patternProp = JSON.stringify({
    tile: 'dots',
    color: 'brand',
    strength: 10,
    size: 16,
    drift: 'x',
    driftMs: 48000,
  })
  const fieldInputStyle = JSON.stringify({
    bg: '#F8FBFC',
    color: '#14242B',
    border: '#B8D2D4',
    radius: 8,
  })

  return [
    `box.mcpcard pattern=${patternProp} ^homeroot:0 | bg=#F4F9F9 border={"width":1,"color":"#C7DEDE"} radius=12 padding=[12,14,12,14]`,
    ` column.mcphead | gap=7`,
    `  row.mcptop | justify=between align=center gap=8`,
    `   row.mcpacuity | gap=8 align=center`,
    `    box.mcppulse | bg=${q(badgeBg)} color=${q(badgeBg)} width={"n":9,"unit":"px"} height={"n":9,"unit":"px"} radius=999 pulse=${pulseProp}`,
    `    text.mcpbadge | bg=${q(badgeBg)} color=#FFFFFF size=11 weight=700 padding=[3,10,3,10] radius=999 width=fit ${q(c.acuityCode)}`,
    `   text.mcpmeta | color=#4B6971 size=11 MCP Apps View`,
    `  text.mcpname h3 | color=ink size=17 weight=600 ${q(c.name)}`,
    `  text.mcpvitals | color=brand size=12 weight=600 ${q(`HR ${c.vitals.hr} · BP ${c.vitals.bp} · SpO2 ${c.vitals.spo2}`)}`,
    `  text.mcpcc | color=ink size=12 lineHeight=1.4 ${q(c.chiefComplaint)}`,
    `  row.mcpactions | gap=8 wrap=true`,
    `   button.mcpescalate !escalate_nurse_callback="Request immediate triage nurse callback" | bg=${q(badgeBg)} color=#FFFFFF radius=8 padding=[7,12,7,12] size=12 weight=600 Request Nurse Callback`,
    `   button.mcpguide link={"url":${q(c.protocolUrl)}} | bg=#FFFFFF color=brand border={"width":1,"color":"#B8D2D4"} radius=8 padding=[7,12,7,12] size=12 weight=600 Clinical Protocol`,

    `box.mcpformbox ^homeroot:1 | bg=#FFFFFF border={"width":1,"color":"#D5E6E6"} radius=12 padding=[12,14,12,14]`,
    ` column.mcpfcol | gap=8`,
    `  text.mcpftitle h4 | color=ink size=14 weight=600 Quick Intake Slot (MCP Apps)`,
    `  form.mcpform !mcp_quick_book="Book quick triage follow-up slot from MCP Apps view"`,
    `   grid.mcpfgrid cols=2 tabletCols=2 phoneCols=1 | gap=8`,
    `    field.mcpdate key=preferredDate input=date required | input=${fieldInputStyle} Follow-up Date`,
    `    field.mcppain key=painLevel input=number placeholder="0-10" | input=${fieldInputStyle} Current Pain (0-10)`,
    `   row.mcpfactions | justify=between align=center gap=8 wrap=true`,
    `    text.mcpstatus | color=#4B6971 size=11 Waiting for culm_surface_event.`,
    `    button.mcpsubmit | bg=brand color=#FFFFFF radius=8 padding=[7,13,7,13] size=12 weight=600 Send to Host Tool`,
    `  details.mcpnotes summary="Clinical triage checklist" marker=chevron | color=#3A5A63 size=11`,
    `   column.mcpnotelist | gap=4 padding=[6,0,2,0]`,
    `    text.mcpnote1 | color=#3A5A63 size=11 "1. Verify 12-lead ECG and serial troponin order if chest pressure persists."`,
    `    text.mcpnote2 | color=#3A5A63 size=11 "2. Confirm medication reconciliation and home aspirin/nitrate intake."`,
    `    text.mcpnote3 | color=#3A5A63 size=11 "3. Escalate immediately for syncope, diaphoresis, or SpO2 < 92%."`,
  ].join('\n')
}

export function getMcpAppsMeta() {
  const origin = 'https://careflow.example'
  const resource = mcpAppsResource({ origin })
  const actionTool = mcpAppsActionTool()
  const scriptMatch = /<script[^>]*>([\s\S]*)<\/script>/i.exec(resource.text)
  const scriptText = scriptMatch ? scriptMatch[1] : ''
  const scriptSha256 = crypto
    .createHash('sha256')
    .update(scriptText, 'utf8')
    .digest('base64')

  return {
    origin,
    resource,
    actionTool,
    actionToolName: MCP_APPS_ACTION_TOOL,
    scriptSha256,
  }
}

export class CareFlowEngine {
  constructor() {
    this.registry = createCareFlowRegistry()
    this.mcpMeta = getMcpAppsMeta()
    this.eventLog = []
    this.loadCase('elena-vance')
  }

  loadCase(caseId) {
    const template = PATIENT_CASES[caseId] ?? PATIENT_CASES['elena-vance']
    this.caseId = template.id
    this.caseData = structuredClone(template)
    this.layout = 'desktop'
    this.mcpLayout = 'tablet'

    // 1. Primary surface (seeded with required: true HIPAA notice)
    const primaryMade = createSurface({
      registry: this.registry,
      profile: { ...CAREFLOW_PROFILE, layout: this.layout },
      document: buildSeededDocument('careflow-primary'),
      data: { rows: { symptoms: this.caseData.symptoms } },
      fontBase: '/fonts',
      id: `cf-${this.caseId}`,
    })
    if (!primaryMade.ok) {
      throw new Error(
        `Primary surface failed: ${JSON.stringify(primaryMade.problems)}`,
      )
    }
    this.primarySurface = primaryMade.surface

    const outlineText = buildPrimaryOutline(this.caseData)
    const stream = this.primarySurface.stream({ spelling: 'outline' })
    const step1 = stream.write(outlineText + '\n')
    const step2 = stream.close()
    const allLines = [...step1.lines, ...step2.lines]
    const allPatches = [...step1.patches, ...step2.patches]
    const refused = allLines.filter(l => !l.ok)
    if (refused.length > 0) {
      throw new Error(
        `Primary outline had refused sections: ${JSON.stringify(refused)}`,
      )
    }

    // Measure equivalent core JSONL length & patch bytes for comparison
    const coreOps = allLines.filter(l => l.ok && l.op).map(l => l.op)
    const coreJsonl = coreOps.map(o => JSON.stringify(o)).join('\n')
    const outlinePatchBytes = allPatches.reduce(
      (sum, p) => sum + Buffer.byteLength(JSON.stringify(p), 'utf8'),
      0,
    )

    // Measure what individual core ops would take (section ops applied individually)
    this.streamMetrics = {
      outlineChars: outlineText.length,
      coreJsonlChars: coreJsonl.length,
      charReductionPct: Number(
        ((1 - outlineText.length / coreJsonl.length) * 100).toFixed(1),
      ),
      outlineOpsApplied: step2.applied,
      outlineOpsRefused: step2.refused,
      outlinePatchCount: allPatches.length,
      outlinePatchBytes,
      snapshotBytes: Buffer.byteLength(
        JSON.stringify(this.primarySurface.snapshot()),
        'utf8',
      ),
    }

    // 2. MCP Apps surface (live sandboxed iframe view)
    const mcpMade = createSurface({
      registry: this.registry,
      profile: { ...MCP_APPS_PROFILE, layout: this.mcpLayout },
      document: buildSeededDocument('careflow-mcp-apps'),
      data: { rows: { symptoms: this.caseData.symptoms } },
      fontBase: '/fonts',
      id: `mcp-${this.caseId}`,
    })
    if (!mcpMade.ok) {
      throw new Error(
        `MCP Apps surface failed: ${JSON.stringify(mcpMade.problems)}`,
      )
    }
    this.mcpSurface = mcpMade.surface
    const mcpOutline = buildMcpAppsOutline(this.caseData)
    const ms = this.mcpSurface.stream({ spelling: 'outline' })
    const ms1 = ms.write(mcpOutline + '\n')
    const ms2 = ms.close()
    const mcpRefused = [...ms1.lines, ...ms2.lines].filter(l => !l.ok)
    if (mcpRefused.length > 0) {
      throw new Error(
        `MCP Apps outline refused: ${JSON.stringify(mcpRefused)}`,
      )
    }

    this.logEvent('system', `Loaded triage case ${this.caseData.name} (${this.caseData.acuityCode})`, {
      outlineOps: step2.applied,
      outlineChars: outlineText.length,
      coreJsonlChars: coreJsonl.length,
    })

    return this.getState()
  }

  logEvent(source, summary, detail = {}) {
    const entry = {
      id: `ev-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      time: new Date().toISOString().slice(11, 19),
      source,
      summary,
      detail,
    }
    this.eventLog.unshift(entry)
    if (this.eventLog.length > 25) this.eventLog.length = 25
    return entry
  }

  setLayout(layout) {
    const beforeRev = this.primarySurface.state().revision
    const res = this.primarySurface.setLayout(layout)
    if (!res.ok) return { ok: false, problems: res.problems }
    this.layout = layout
    const afterRev = res.revision
    this.logEvent(
      'layout',
      `surface.setLayout("${layout}") — revision preserved at ${afterRev}, patch v=${res.patch.v}`,
      { beforeRev, afterRev, v: res.patch.v },
    )
    return {
      ok: true,
      layout,
      beforeRev,
      revision: afterRev,
      patch: res.patch,
      eventLog: this.eventLog,
    }
  }

  addSymptomRow(title, onset) {
    const id = `sym-custom-${this.caseData.symptoms.length + 1}`
    const row = {
      id,
      title: String(title || 'New patient-reported symptom').slice(0, 80),
      severity: 'New · Flagged',
      onset: String(onset || 'Just logged').slice(0, 60),
      actionLabel: 'Clear Flag',
      flagged: true,
      guidance:
        'Added dynamically via surface.setData() with unique rowKey; review at intake.',
    }
    this.caseData.symptoms.push(row)
    const res = this.primarySurface.setData({
      rows: { symptoms: this.caseData.symptoms },
    })
    if (!res.ok) return { ok: false, problems: res.problems }
    this.logEvent(
      'setData',
      `Added keyed symptom row "${row.title}" (key=${id}) via setData()`,
      { rowKey: id, revision: res.revision, v: res.patch.v },
    )
    return {
      ok: true,
      row,
      revision: res.revision,
      patch: res.patch,
      eventLog: this.eventLog,
    }
  }

  handlePrimaryAction(event) {
    if (!event || typeof event !== 'object') {
      return { ok: false, error: 'Invalid SurfaceEvent payload.' }
    }

    if (event.kind === 'press' && event.action === 'toggle_symptom_flag') {
      const target = this.caseData.symptoms.find(s => s.id === event.row)
      if (!target) {
        return { ok: false, error: `Unknown symptom rowKey: ${event.row}` }
      }
      target.flagged = !target.flagged
      target.severity = target.flagged ? 'High · Flagged' : 'Reviewed · Active'
      target.actionLabel = target.flagged ? 'Clear Flag' : 'Flag Priority'
      const res = this.primarySurface.setData({
        rows: { symptoms: this.caseData.symptoms },
      })
      if (!res.ok) return { ok: false, problems: res.problems }
      this.logEvent(
        'primary',
        `Symptom "${target.title}" ${target.flagged ? 'flagged as priority' : 'cleared'} (rowKey=${target.id})`,
        { event, v: res.patch.v, revision: res.revision },
      )
      return {
        ok: true,
        patch: res.patch,
        revision: res.revision,
        eventLog: this.eventLog,
      }
    }

    if (event.kind === 'submit' && event.action === 'schedule_triage_visit') {
      const input = event.input ?? {}
      const preferredDate = String(input.preferredDate ?? '').trim()
      const patientName = String(input.patientName ?? '').trim()
      const contactEmail = String(input.contactEmail ?? '').trim()
      const painLevel = input.painLevel
      const errors = []

      if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
        errors.push('Preferred Visit Date must be YYYY-MM-DD.')
      } else if (preferredDate < '2026-12-10') {
        errors.push(
          `Date ${preferredDate} is in the past (server-validated because surface.control refuses min/max).`,
        )
      }
      if (!patientName) errors.push('Patient Full Name is required.')
      if (!contactEmail.includes('@'))
        errors.push('Valid Portal Email is required.')
      if (
        painLevel !== undefined &&
        (typeof painLevel !== 'number' || painLevel < 0 || painLevel > 10)
      ) {
        errors.push(
          `Pain Severity ${painLevel} is outside 0-10 (server-validated because surface.control refuses min/max).`,
        )
      }

      const statusText =
        errors.length > 0
          ? `Server validation blocked intake: ${errors.join(' ')}`
          : `Confirmed for ${patientName} on ${preferredDate}${painLevel !== undefined ? ` · Pain ${painLevel}/10` : ''} · Confirmation emailed to ${contactEmail}.`
      const statusColor = errors.length > 0 ? '#D95D39' : '#0F4C5C'

      const res = this.primarySurface.apply([
        {
          op: 'setText',
          tree: this.primarySurface.page.tree,
          id: 'formstatus',
          text: statusText,
        },
        {
          op: 'setStyle',
          tree: this.primarySurface.page.tree,
          id: 'formstatus',
          layer: 'base',
          decl: { color: statusColor, weight: 600 },
        },
      ])
      if (!res.ok) return { ok: false, problems: res.problems }
      this.logEvent(
        'primary',
        errors.length > 0
          ? `Intake validation caught out-of-bounds value: ${errors[0]}`
          : `Intake scheduled for ${patientName} on ${preferredDate}`,
        { event, errors, revision: res.revision, v: res.patch.v },
      )
      return {
        ok: true,
        valid: errors.length === 0,
        errors,
        patch: res.patch,
        revision: res.revision,
        eventLog: this.eventLog,
      }
    }

    if (event.kind === 'goTo') {
      this.logEvent(
        'primary',
        `Intercepted link click (navigation blocked by mount): ${event.href}`,
        { event },
      )
      return {
        ok: true,
        interceptedHref: event.href,
        revision: this.primarySurface.state().revision,
        eventLog: this.eventLog,
      }
    }

    this.logEvent('primary', `Received surface event ${event.kind}`, { event })
    return {
      ok: true,
      revision: this.primarySurface.state().revision,
      eventLog: this.eventLog,
    }
  }

  /**
   * Real server handler for `MCP_APPS_ACTION_TOOL` (`culm_surface_event`).
   * Validates event strictly and returns `{ content, structuredContent: mcpSurface.snapshot() }`.
   */
  handleMcpAppsToolCall(name, args) {
    if (name !== MCP_APPS_ACTION_TOOL) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Refused unknown tool ${JSON.stringify(name)}; only ${MCP_APPS_ACTION_TOOL} is accepted.`,
          },
        ],
      }
    }
    const event = args?.event
    if (!event || typeof event !== 'object') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing event argument.' }],
      }
    }

    let statusText = ''
    let statusColor = '#0F4C5C'

    if (event.kind === 'press' && event.action === 'escalate_nurse_callback') {
      statusText = `Nurse callback paged for ${this.caseData.name} via MCP Apps tool (${new Date().toISOString().slice(11, 19)} UTC).`
      statusColor = '#D95D39'
    } else if (event.kind === 'submit' && event.action === 'mcp_quick_book') {
      const dateVal = String(event.input?.preferredDate ?? '').trim()
      const painVal = event.input?.painLevel
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal) || dateVal < '2026-12-10') {
        statusText = `Server rejected date "${dateVal || 'empty'}" (must be >= 2026-12-10; surface.control blocks min/max).`
        statusColor = '#D95D39'
      } else if (
        painVal !== undefined &&
        (typeof painVal !== 'number' || painVal < 0 || painVal > 10)
      ) {
        statusText = `Server rejected pain score ${painVal} (must be 0-10).`
        statusColor = '#D95D39'
      } else {
        statusText = `MCP Apps intake booked for ${dateVal}${painVal !== undefined ? ` (pain ${painVal}/10)` : ''} via ${MCP_APPS_ACTION_TOOL}.`
        statusColor = '#0F4C5C'
      }
    } else if (event.kind === 'goTo') {
      statusText = `Intercepted link ${event.href} via ${MCP_APPS_ACTION_TOOL} (never ui/open-link).`
      statusColor = '#0F4C5C'
    } else {
      statusText = `Processed ${event.kind}:${event.action ?? ''} via ${MCP_APPS_ACTION_TOOL}.`
    }

    const res = this.mcpSurface.apply([
      {
        op: 'setText',
        tree: this.mcpSurface.page.tree,
        id: 'mcpstatus',
        text: statusText,
      },
      {
        op: 'setStyle',
        tree: this.mcpSurface.page.tree,
        id: 'mcpstatus',
        layer: 'base',
        decl: { color: statusColor, weight: 600 },
      },
    ])
    if (!res.ok) {
      return {
        isError: true,
        content: [{ type: 'text', text: JSON.stringify(res.problems) }],
      }
    }

    // Per generative-ui.md: return full snapshot in structuredContent so MCP Apps view stays resilient
    const snapshot = this.mcpSurface.snapshot()
    this.logEvent('mcp-apps', `tools/call ${MCP_APPS_ACTION_TOOL} → ${statusText}`, {
      event,
      v: snapshot.v,
    })

    return {
      isError: false,
      content: [{ type: 'text', text: statusText }],
      structuredContent: snapshot,
      eventLog: this.eventLog,
    }
  }

  getState() {
    const primarySnap = this.primarySurface.snapshot()
    const mcpSnap = this.mcpSurface.snapshot()
    return {
      caseId: this.caseId,
      cases: Object.values(PATIENT_CASES).map(c => ({
        id: c.id,
        name: c.name,
        demographics: c.demographics,
        acuityCode: c.acuityCode,
        acuityTone: c.acuityTone,
      })),
      layout: this.layout,
      primaryRevision: this.primarySurface.state().revision,
      primarySnapshot: primarySnap,
      mcpRevision: this.mcpSurface.state().revision,
      mcpSnapshot: mcpSnap,
      streamMetrics: this.streamMetrics,
      mcpAppsMeta: {
        uri: this.mcpMeta.resource.uri,
        mimeType: this.mcpMeta.resource.mimeType,
        origin: this.mcpMeta.origin,
        csp: this.mcpMeta.resource._meta.ui.csp,
        actionToolName: this.mcpMeta.actionToolName,
        actionToolVisibility: this.mcpMeta.actionTool._meta.ui.visibility,
        scriptSha256: this.mcpMeta.scriptSha256,
      },
      eventLog: this.eventLog,
    }
  }
}
