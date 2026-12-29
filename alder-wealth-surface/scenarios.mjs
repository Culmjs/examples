// Curated wealth & tax planning scenarios for Alder Wealth Studio.
// Outline sections, SVG shapes, a deep estate breakdown (`limits.depth: 20` lets the profile ask for 16),
// keyed lists (`rowKey`), date fields, and layouts that `setLayout` switches in place.

export const INITIAL_DATA = {
  rows: {
    taxLots: [
      {
        lotId: 'lot-vxus',
        ticker: 'VXUS · Intl Developed',
        account: 'Taxable Direct Index #8841',
        marketValue: '$1,420,000',
        unrealizedGain: '-$64,200',
        taxImpact: '+$23,818 shield',
        status: 'Queued for Harvest',
      },
      {
        lotId: 'lot-mub',
        ticker: 'MUB · National Muni',
        account: 'Vance Revocable Trust',
        marketValue: '$1,890,000',
        unrealizedGain: '-$48,900',
        taxImpact: '+$18,142 shield',
        status: 'Queued for Harvest',
      },
      {
        lotId: 'lot-avdv',
        ticker: 'AVDV · Intl Small Value',
        account: 'Taxable Direct Index #8841',
        marketValue: '$915,000',
        unrealizedGain: '-$41,300',
        taxImpact: '+$15,322 shield',
        status: 'Queued for Harvest',
      },
      {
        lotId: 'lot-schd',
        ticker: 'SCHD · US Dividend Equity',
        account: 'Dynasty Sub-Trust A',
        marketValue: '$1,140,000',
        unrealizedGain: '-$30,200',
        taxImpact: '+$11,205 shield',
        status: 'Hold (30d Watch)',
      },
    ],
    brackets: [
      {
        tierId: 'tier-24',
        bracket: '24% Federal Bracket',
        headroom: '$82,400 remaining',
        conversion: '$82,400',
        effectiveRate: '24.0% marginal',
        status: 'Recommended Fill',
      },
      {
        tierId: 'tier-32',
        bracket: '32% Federal Bracket',
        headroom: '$104,800 remaining',
        conversion: '$65,000',
        effectiveRate: '28.3% blended',
        status: 'Optional Tranche',
      },
      {
        tierId: 'tier-35',
        bracket: '35% Federal / NIIT',
        headroom: '$246,150 remaining',
        conversion: '$0',
        effectiveRate: '38.8% incl. NIIT',
        status: 'Avoid (IRMAA Cliff)',
      },
    ],
    collarLegs: [
      {
        legId: 'leg-put',
        instrument: 'Long Jan 2028 Put Floor (90%)',
        strike: '$118.50',
        expiry: '2028-01-21',
        premium: '-$192,400 debit',
        status: 'Active Hedge',
      },
      {
        legId: 'leg-call',
        instrument: 'Short Jan 2028 Call Cap (124%)',
        strike: '$163.25',
        expiry: '2028-01-21',
        premium: '+$196,800 credit',
        status: 'Active Hedge',
      },
      {
        legId: 'leg-net',
        instrument: 'Net Zero-Cost Equity Collar',
        strike: '90% – 124%',
        expiry: '18 mo term',
        premium: '+$4,400 net credit',
        status: 'Constructive Sale Safe',
      },
    ],
  },
}

// Scenario 1: Tax-Loss Harvest & 2026 Rebalance (OUTLINE_VERSION: 2)
// Placed at ^homeroot:0..3 so the required:true fiduciary notice remains at the bottom.
export const TAX_HARVEST_OUTLINE = [
  'column.mandate ^homeroot:0 pattern={"tile":"diagonal","color":"brand","strength":7,"size":24,"drift":"x","driftMs":42000} | bg=deep color=on-deep radius=12 padding=24 gap=14 width=fill',
  ' row.hdr | justify=between align=center gap=12 width=fill wrap=true',
  '  text.title h1 | color=on-deep size=28 weight=500 2026 Tax-Loss Harvest & Rebalance Mandate',
  '  row.livepill $slot={"align":"center"} | bg=accent radius=999 padding=[6,14,6,14] align=center justify=center width=fit height=fit pulse={"kind":"beat","ms":2800}',
  '   text.livetxt | color=on-accent size=11 weight=600 font=up:jetbrains-mono lineHeight=1.1 Q4 WINDOW OPEN',
  ' text.subtitle | color=on-deep opacity=0.85 size=14 lineHeight=1.5 Vance Family Office · $14.82M Combined Taxable & Irrevocable Trust Mandate · IRC §1091 Wash-Sale Cleared',
  ' grid.kpigrid cols=3 tabletCols=2 phoneCols=1 | gap=12 width=fill',
  '  column.kpi1 | bg=#1B312B border={"width":1,"color":"#315249"} radius=8 padding=14 gap=4',
  '   text.k1l | color=on-deep opacity=0.75 size=11 font=up:jetbrains-mono TOTAL ADVISORY ASSETS',
  '   text.k1v | color=on-deep size=24 weight=600 font=up:jetbrains-mono $14,820,000',
  '   text.k1s | color=#D8B77C size=12 "+6.4% net after-tax YTD"',
  '  column.kpi2 | bg=#1B312B border={"width":1,"color":"#315249"} radius=8 padding=14 gap=4',
  '   text.k2l | color=on-deep opacity=0.75 size=11 font=up:jetbrains-mono HARVESTABLE LOSSES',
  '   text.k2v | color=on-deep size=24 weight=600 font=up:jetbrains-mono "-$184,600"',
  '   text.k2s | color=#8ED4B5 size=12 Est. federal + state shield $68,487',
  '  column.kpi3 | bg=#1B312B border={"width":1,"color":"#315249"} radius=8 padding=14 gap=4',
  '   text.k3l | color=on-deep opacity=0.75 size=11 font=up:jetbrains-mono PORTFOLIO DRIFT',
  '   text.k3v | color=on-deep size=24 weight=600 font=up:jetbrains-mono 1.42%',
  '   text.k3s | color=on-deep opacity=0.8 size=12 Post-rebalance target 0.38%',
  '',
  'grid.chartssec ^homeroot:1 cols=2 tabletCols=2 phoneCols=1 | gap=16 width=fill',
  ' column.donutcard | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=18 gap=10 width=fill',
  '  text.donutttl h2 | size=18 weight=500 Post-Harvest Sleeve Allocation',
  '  shape.allocdonut label="Target portfolio allocation across four asset sleeves" geometry={"type":"chart","chart":"donut","view":[400,196],"legend":true,"labels":["US Core","Muni Bonds","Intl Dev","Priv Credit"],"series":[{"name":"Allocation","values":[46,23,21,10]}]} | width=fill',
  '  text.donutcap | size=12 color=muted lineHeight=1.45 Harvest proceeds rotate +320 bps into tax-exempt national municipals and parallel direct-index ETFs.',
  ' column.barcard | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=18 gap=10 width=fill',
  '  text.barttl h2 | size=18 weight=500 Quarterly Tax Shield Realization ($K)',
  '  shape.taxbars label="Quarterly realized tax shield versus capital loss carryforward" geometry={"type":"chart","chart":"bar","view":[340,196],"grid":true,"labels":["Q1","Q2","Q3","Q4 Est"],"series":[{"name":"Shield","values":[14,22,19,68],"color":"brand"},{"name":"Carry","values":[8,11,15,29],"color":"accent"}]} | width=fill',
  '  text.barcap | size=12 color=muted lineHeight=1.45 Year-end Q4 realization captures $68.5K immediate tax alpha with $29K carryforward reserve.',
  '',
  'column.lotssec ^homeroot:2 | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=20 gap=14 width=fill',
  ' row.lotshdr | justify=between align=center gap=12 width=fill wrap=true',
  '  column.lotsttlgrp | gap=2',
  '   text.lotsttl h2 | size=19 weight=500 Candidate Tax-Loss Lots',
  '   text.lotssub | size=12 color=muted Keyed rows preserve selection state across live setData() recalculations.',
  '  row.lotsacts | gap=8 align=center',
  '   button.harvestall !harvestAll="Queue every eligible tax lot for Q4 harvest" | bg=brand color={"style":"on-brand"} padding=[8,14,8,14] radius=6 size=12 weight=600 Queue All Lots',
  '   button.resetlots !resetLots="Restore baseline tax-lot harvest selections" | bg={"style":"subtle"} color=ink border={"width":1,"color":"line"} padding=[8,12,8,12] radius=6 size=12 weight=500 Reset Baseline',
  ' list.lotslist $repeat={"source":"taxLots"} | gap=10 width=fill',
  '  row.lotrow | bg={"style":"subtle"} border={"width":1,"color":"line"} radius=8 padding=[12,14,12,14] justify=between align=center gap=12 width=fill wrap=true',
  '   column.lotinfo | gap=2',
  '    text.lotticker runs=[{"text":"","bind":{"from":"item","field":"ticker"}}] | size=14 weight=600 color=ink',
  '    text.lotacct runs=[{"text":"","bind":{"from":"item","field":"account"}}] | size=12 color=muted',
  '   row.lotnums | gap=16 align=center wrap=true',
  '    text.lotval runs=[{"text":"","bind":{"from":"item","field":"marketValue"}}] | size=13 font=up:jetbrains-mono color=ink',
  '    text.lotloss runs=[{"text":"","bind":{"from":"item","field":"unrealizedGain"}}] | size=13 weight=600 font=up:jetbrains-mono color={"style":"alert"}',
  '    text.lotshield runs=[{"text":"","bind":{"from":"item","field":"taxImpact"}}] | size=13 weight=600 font=up:jetbrains-mono color={"style":"emerald"}',
  '    text.lotstatus runs=[{"text":"","bind":{"from":"item","field":"status"}}] | size=12 font=up:jetbrains-mono color=muted',
  '    button.lotbtn !harvestLot="Toggle harvest status for this specific tax lot" | bg={"style":"card"} color=brand border={"width":1,"color":"line"} padding=[6,12,6,12] radius=6 size=12 weight=600 Toggle',
  '',
  'column.paramsec ^homeroot:3 | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=20 gap=14 width=fill',
  ' text.paramttl h2 | size=19 weight=500 Rebalance & Settlement Parameters',
  ' form.rebalform !applyRebalance="Recalculate tax-loss harvest model with custom rate and settlement date" | gap=14 width=fill',
  '  grid.formgrid cols=3 tabletCols=2 phoneCols=1 | gap=14 width=fill',
  '   field.fdate key=settlementDate name=subject input=date required | width=fill Settlement Date',
  '   field.fthresh key=minLoss name=name input=number required placeholder="25000" | width=fill Min Lot Loss ($)',
  '   field.ftax key=marginalRate name=name input=number required placeholder="37" | width=fill Combined Tax Rate (%)',
  '  field.fmemo key=advisorMemo name=message input=text placeholder="Wash-sale exclusion or CPA sign-off memo..." | width=fill Advisor Execution Memo',
  '  row.formfoot | justify=between align=center gap=12 width=fill wrap=true',
  '   text.formhint | size=12 color=muted What you type stays when the layout changes.',
  '   button.rebalbtn | bg=brand color={"style":"on-brand"} padding=[10,18,10,18] radius=6 size=13 weight=600 Recalculate Scenario',
].join('\n')

// The first scenario once more as JSON lines, one `add` per section, to compare the two spellings.
export function buildTaxHarvestJsonl() {
  const sections = [
    {
      parent: 'homeroot',
      index: 0,
      node: {
        id: 'mandate',
        kind: 'column',
        props: {
          pattern: {
            tile: 'diagonal',
            color: 'brand',
            strength: 7,
            size: 24,
            drift: 'x',
            driftMs: 42000,
          },
        },
        style: {
          base: {
            bg: 'deep',
            color: 'on-deep',
            radius: 12,
            padding: 24,
            gap: 14,
            width: 'fill',
          },
        },
        children: [
          {
            id: 'hdr',
            kind: 'row',
            style: { base: { justify: 'between', align: 'center', gap: 12, width: 'fill', wrap: true } },
            children: [
              {
                id: 'title',
                kind: 'text',
                props: { level: 'h1', runs: [{ text: '2026 Tax-Loss Harvest & Rebalance Mandate' }] },
                style: { base: { color: 'on-deep', size: 28, weight: 500 } },
              },
              {
                id: 'livepill',
                kind: 'row',
                slot: { align: 'center' },
                style: {
                  base: {
                    bg: 'accent',
                    radius: 999,
                    padding: [6, 14, 6, 14],
                    align: 'center',
                    justify: 'center',
                    width: 'fit',
                    height: 'fit',
                    pulse: { kind: 'beat', ms: 2800 },
                  },
                },
                children: [
                  {
                    id: 'livetxt',
                    kind: 'text',
                    props: { runs: [{ text: 'Q4 WINDOW OPEN' }] },
                    style: { base: { color: 'on-accent', size: 11, weight: 600, font: 'up:jetbrains-mono', lineHeight: 1.1 } },
                  },
                ],
              },
            ],
          },
          {
            id: 'subtitle',
            kind: 'text',
            props: {
              runs: [
                {
                  text: 'Vance Family Office · $14.82M Combined Taxable & Irrevocable Trust Mandate · IRC §1091 Wash-Sale Cleared',
                },
              ],
            },
            style: { base: { color: 'on-deep', opacity: 0.85, size: 14, lineHeight: 1.5 } },
          },
          {
            id: 'kpigrid',
            kind: 'grid',
            props: { cols: 3, tabletCols: 2, phoneCols: 1 },
            style: { base: { gap: 12, width: 'fill' } },
            children: [
              {
                id: 'kpi1',
                kind: 'column',
                style: { base: { bg: '#1B312B', border: { width: 1, color: '#315249' }, radius: 8, padding: 14, gap: 4 } },
                children: [
                  { id: 'k1l', kind: 'text', props: { runs: [{ text: 'TOTAL ADVISORY ASSETS' }] }, style: { base: { color: 'on-deep', opacity: 0.75, size: 11, font: 'up:jetbrains-mono' } } },
                  { id: 'k1v', kind: 'text', props: { runs: [{ text: '$14,820,000' }] }, style: { base: { color: 'on-deep', size: 24, weight: 600, font: 'up:jetbrains-mono' } } },
                  { id: 'k1s', kind: 'text', props: { runs: [{ text: '+6.4% net after-tax YTD' }] }, style: { base: { color: '#D8B77C', size: 12 } } },
                ],
              },
              {
                id: 'kpi2',
                kind: 'column',
                style: { base: { bg: '#1B312B', border: { width: 1, color: '#315249' }, radius: 8, padding: 14, gap: 4 } },
                children: [
                  { id: 'k2l', kind: 'text', props: { runs: [{ text: 'HARVESTABLE LOSSES' }] }, style: { base: { color: 'on-deep', opacity: 0.75, size: 11, font: 'up:jetbrains-mono' } } },
                  { id: 'k2v', kind: 'text', props: { runs: [{ text: '-$184,600' }] }, style: { base: { color: 'on-deep', size: 24, weight: 600, font: 'up:jetbrains-mono' } } },
                  { id: 'k2s', kind: 'text', props: { runs: [{ text: 'Est. federal + state shield $68,487' }] }, style: { base: { color: '#8ED4B5', size: 12 } } },
                ],
              },
              {
                id: 'kpi3',
                kind: 'column',
                style: { base: { bg: '#1B312B', border: { width: 1, color: '#315249' }, radius: 8, padding: 14, gap: 4 } },
                children: [
                  { id: 'k3l', kind: 'text', props: { runs: [{ text: 'PORTFOLIO DRIFT' }] }, style: { base: { color: 'on-deep', opacity: 0.75, size: 11, font: 'up:jetbrains-mono' } } },
                  { id: 'k3v', kind: 'text', props: { runs: [{ text: '1.42%' }] }, style: { base: { color: 'on-deep', size: 24, weight: 600, font: 'up:jetbrains-mono' } } },
                  { id: 'k3s', kind: 'text', props: { runs: [{ text: 'Post-rebalance target 0.38%' }] }, style: { base: { color: 'on-deep', opacity: 0.8, size: 12 } } },
                ],
              },
            ],
          },
        ],
      },
    },
    {
      parent: 'homeroot',
      index: 1,
      node: {
        id: 'chartssec',
        kind: 'grid',
        props: { cols: 2, tabletCols: 2, phoneCols: 1 },
        style: { base: { gap: 16, width: 'fill' } },
        children: [
          {
            id: 'donutcard',
            kind: 'column',
            style: { base: { bg: { style: 'card' }, border: { width: 1, color: 'line' }, radius: 10, padding: 18, gap: 10, width: 'fill' } },
            children: [
              { id: 'donutttl', kind: 'text', props: { level: 'h2', runs: [{ text: 'Post-Harvest Sleeve Allocation' }] }, style: { base: { size: 18, weight: 500 } } },
              {
                id: 'allocdonut',
                kind: 'shape',
                props: {
                  label: 'Target portfolio allocation across four asset sleeves',
                  geometry: {
                    type: 'chart',
                    chart: 'donut',
                    view: [400, 196],
                    legend: true,
                    labels: ['US Core', 'Muni Bonds', 'Intl Dev', 'Priv Credit'],
                    series: [{ name: 'Allocation', values: [46, 23, 21, 10] }],
                  },
                },
                style: { base: { width: 'fill' } },
              },
              { id: 'donutcap', kind: 'text', props: { runs: [{ text: 'Harvest proceeds rotate +320 bps into tax-exempt national municipals and parallel direct-index ETFs.' }] }, style: { base: { size: 12, color: 'muted', lineHeight: 1.45 } } },
            ],
          },
          {
            id: 'barcard',
            kind: 'column',
            style: { base: { bg: { style: 'card' }, border: { width: 1, color: 'line' }, radius: 10, padding: 18, gap: 10, width: 'fill' } },
            children: [
              { id: 'barttl', kind: 'text', props: { level: 'h2', runs: [{ text: 'Quarterly Tax Shield Realization ($K)' }] }, style: { base: { size: 18, weight: 500 } } },
              {
                id: 'taxbars',
                kind: 'shape',
                props: {
                  label: 'Quarterly realized tax shield versus capital loss carryforward',
                  geometry: {
                    type: 'chart',
                    chart: 'bar',
                    view: [340, 196],
                    grid: true,
                    labels: ['Q1', 'Q2', 'Q3', 'Q4 Est'],
                    series: [
                      { name: 'Shield', values: [14, 22, 19, 68], color: 'brand' },
                      { name: 'Carry', values: [8, 11, 15, 29], color: 'accent' },
                    ],
                  },
                },
                style: { base: { width: 'fill' } },
              },
              { id: 'barcap', kind: 'text', props: { runs: [{ text: 'Year-end Q4 realization captures $68.5K immediate tax alpha with $29K carryforward reserve.' }] }, style: { base: { size: 12, color: 'muted', lineHeight: 1.45 } } },
            ],
          },
        ],
      },
    },
    {
      parent: 'homeroot',
      index: 2,
      node: {
        id: 'lotssec',
        kind: 'column',
        style: { base: { bg: { style: 'card' }, border: { width: 1, color: 'line' }, radius: 10, padding: 20, gap: 14, width: 'fill' } },
        children: [
          {
            id: 'lotshdr',
            kind: 'row',
            style: { base: { justify: 'between', align: 'center', gap: 12, width: 'fill', wrap: true } },
            children: [
              {
                id: 'lotsttlgrp',
                kind: 'column',
                style: { base: { gap: 2 } },
                children: [
                  { id: 'lotsttl', kind: 'text', props: { level: 'h2', runs: [{ text: 'Candidate Tax-Loss Lots' }] }, style: { base: { size: 19, weight: 500 } } },
                  { id: 'lotssub', kind: 'text', props: { runs: [{ text: 'Keyed rows preserve selection state across live setData() recalculations.' }] }, style: { base: { size: 12, color: 'muted' } } },
                ],
              },
              {
                id: 'lotsacts',
                kind: 'row',
                style: { base: { gap: 8, align: 'center' } },
                children: [
                  { id: 'harvestall', kind: 'button', props: { label: 'Queue All Lots' }, action: { name: 'harvestAll', description: 'Queue every eligible tax lot for Q4 harvest' }, style: { base: { bg: 'brand', color: { style: 'on-brand' }, padding: [8, 14, 8, 14], radius: 6, size: 12, weight: 600 } } },
                  { id: 'resetlots', kind: 'button', props: { label: 'Reset Baseline' }, action: { name: 'resetLots', description: 'Restore baseline tax-lot harvest selections' }, style: { base: { bg: { style: 'subtle' }, color: 'ink', border: { width: 1, color: 'line' }, padding: [8, 12, 8, 12], radius: 6, size: 12, weight: 500 } } },
                ],
              },
            ],
          },
          {
            id: 'lotslist',
            kind: 'list',
            repeat: { source: 'taxLots' },
            style: { base: { gap: 10, width: 'fill' } },
            children: [
              {
                id: 'lotrow',
                kind: 'row',
                style: { base: { bg: { style: 'subtle' }, border: { width: 1, color: 'line' }, radius: 8, padding: [12, 14, 12, 14], justify: 'between', align: 'center', gap: 12, width: 'fill', wrap: true } },
                children: [
                  {
                    id: 'lotinfo',
                    kind: 'column',
                    style: { base: { gap: 2 } },
                    children: [
                      { id: 'lotticker', kind: 'text', props: { runs: [{ text: '', bind: { from: 'item', field: 'ticker' } }] }, style: { base: { size: 14, weight: 600, color: 'ink' } } },
                      { id: 'lotacct', kind: 'text', props: { runs: [{ text: '', bind: { from: 'item', field: 'account' } }] }, style: { base: { size: 12, color: 'muted' } } },
                    ],
                  },
                  {
                    id: 'lotnums',
                    kind: 'row',
                    style: { base: { gap: 16, align: 'center', wrap: true } },
                    children: [
                      { id: 'lotval', kind: 'text', props: { runs: [{ text: '', bind: { from: 'item', field: 'marketValue' } }] }, style: { base: { size: 13, font: 'up:jetbrains-mono', color: 'ink' } } },
                      { id: 'lotloss', kind: 'text', props: { runs: [{ text: '', bind: { from: 'item', field: 'unrealizedGain' } }] }, style: { base: { size: 13, weight: 600, font: 'up:jetbrains-mono', color: { style: 'alert' } } } },
                      { id: 'lotshield', kind: 'text', props: { runs: [{ text: '', bind: { from: 'item', field: 'taxImpact' } }] }, style: { base: { size: 13, weight: 600, font: 'up:jetbrains-mono', color: { style: 'emerald' } } } },
                      { id: 'lotstatus', kind: 'text', props: { runs: [{ text: '', bind: { from: 'item', field: 'status' } }] }, style: { base: { size: 12, font: 'up:jetbrains-mono', color: 'muted' } } },
                      { id: 'lotbtn', kind: 'button', props: { label: 'Toggle' }, action: { name: 'harvestLot', description: 'Toggle harvest status for this specific tax lot' }, style: { base: { bg: { style: 'card' }, color: 'brand', border: { width: 1, color: 'line' }, padding: [6, 12, 6, 12], radius: 6, size: 12, weight: 600 } } },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
    {
      parent: 'homeroot',
      index: 3,
      node: {
        id: 'paramsec',
        kind: 'column',
        style: { base: { bg: { style: 'card' }, border: { width: 1, color: 'line' }, radius: 10, padding: 20, gap: 14, width: 'fill' } },
        children: [
          { id: 'paramttl', kind: 'text', props: { level: 'h2', runs: [{ text: 'Rebalance & Settlement Parameters' }] }, style: { base: { size: 19, weight: 500 } } },
          {
            id: 'rebalform',
            kind: 'form',
            action: { name: 'applyRebalance', description: 'Recalculate tax-loss harvest model with custom rate and settlement date' },
            style: { base: { gap: 14, width: 'fill' } },
            children: [
              {
                id: 'formgrid',
                kind: 'grid',
                props: { cols: 3, tabletCols: 2, phoneCols: 1 },
                style: { base: { gap: 14, width: 'fill' } },
                children: [
                  { id: 'fdate', kind: 'field', props: { key: 'settlementDate', name: 'subject', input: 'date', required: true, label: 'Settlement Date' }, style: { base: { width: 'fill' } } },
                  { id: 'fthresh', kind: 'field', props: { key: 'minLoss', name: 'name', input: 'number', required: true, placeholder: '25000', label: 'Min Lot Loss ($)' }, style: { base: { width: 'fill' } } },
                  { id: 'ftax', kind: 'field', props: { key: 'marginalRate', name: 'name', input: 'number', required: true, placeholder: '37', label: 'Combined Tax Rate (%)' }, style: { base: { width: 'fill' } } },
                ],
              },
              { id: 'fmemo', kind: 'field', props: { key: 'advisorMemo', name: 'message', input: 'text', placeholder: 'Wash-sale exclusion or CPA sign-off memo...', label: 'Advisor Execution Memo' }, style: { base: { width: 'fill' } } },
              {
                id: 'formfoot',
                kind: 'row',
                style: { base: { justify: 'between', align: 'center', gap: 12, width: 'fill', wrap: true } },
                children: [
                  { id: 'formhint', kind: 'text', props: { runs: [{ text: 'What you type stays when the layout changes.' }] }, style: { base: { size: 12, color: 'muted' } } },
                  { id: 'rebalbtn', kind: 'button', props: { label: 'Recalculate Scenario' }, style: { base: { bg: 'brand', color: { style: 'on-brand' }, padding: [10, 18, 10, 18], radius: 6, size: 13, weight: 600 } } },
                ],
              },
            ],
          },
        ],
      },
    },
  ]

  return sections.map(s => JSON.stringify({ op: 'add', parent: s.parent, index: s.index, node: s.node })).join('\n')
}

// Scenario 2: Multi-Entity Estate & Tax Waterfall, a tree 15 levels deep.
// It needs createRegistry({ limits: { depth: 20 } }) and profile.depth: 16.
// Depth count in compileSurface:
//   homeroot (1) -> wfroot (2) -> tier1 (3) -> tier2 (4) -> ... -> tier12 (14) -> leaf row/text (15)!
const WATERFALL_TIERS = [
  { id: 't1', label: 'Tier 01 · Master Household Estate', detail: 'Vance Family Office · $14.82M Gross Valuation · Consolidated Basis' },
  { id: 't2', label: 'Tier 02 · Delaware Revocable Living Trust', detail: 'Grantor Trust · TIN **-***4418 · Pour-Over Marital Formula' },
  { id: 't3', label: 'Tier 03 · Irrevocable Dynasty Trust', detail: 'GST-Exempt Corpus $8.40M · Directed Trustee: Alder Trust Co.' },
  { id: 't4', label: 'Tier 04 · Spousal Lifetime Access Sub-Trust (SLAT)', detail: '2021 Exemption Tranche · Non-Reciprocal Distribution Standard' },
  { id: 't5', label: 'Tier 05 · Alder Family HoldCo LP', detail: '98% Limited Partner Interest · 18% Minority & Marketability Discount' },
  { id: 't6', label: 'Tier 06 · Institutional Direct-Indexing Sleeve', detail: 'Custodian: Schwab Private Wealth · Daily Tax-Loss Sweeps' },
  { id: 't7', label: 'Tier 07 · US Large-Cap Growth Carve-Out', detail: 'Account #8841-2904 · Benchmark: Russell 1000 Tax-Managed' },
  { id: 't8', label: 'Tier 08 · Semiconductor & Cloud Infrastructure Cluster', detail: '32.4% Sector Exposure · Active Tracking Error 1.15%' },
  { id: 't9', label: 'Tier 09 · Low-Basis Founder Legacy Pool', detail: 'Unrealized Appreciation $2.18M · 100% Covered Long-Term' },
  { id: 't10', label: 'Tier 10 · Charitable Remainder Unitrust (CRUT) Earmark', detail: '5.0% Annual Unitrust Payout · Sec. 664 Tier-1 Income Shield' },
  { id: 't11', label: 'Tier 11 · Long-Term Covered Lot Schedule (2022 Vintage)', detail: 'IRC §1222 Holding Period > 365 Days · 23.8% Federal LTCG + NIIT' },
  { id: 't12', label: 'Tier 12 · Specific Tax Lot #2022-0418-A (Depth 14 Container)', detail: 'CUSIP 594918104 · 4,200 Shares · Cost Basis $248.10 / Fair Value $426.40' },
]

export function buildEstateWaterfallOutline() {
  const lines = [
    'column.wfhead ^homeroot:0 pattern={"tile":"grid","color":"brand","strength":6,"size":20} | bg=deep color=on-deep radius=12 padding=22 gap=8 width=fill',
    ' row.wfhdr | justify=between align=center gap=12 width=fill wrap=true',
    '  text.wfttl h1 | color=on-deep size=26 weight=500 Multi-Entity Estate & Tax Waterfall',
    '  row.wfbadge $slot={"align":"center"} | bg=accent radius=999 padding=[6,14,6,14] align=center justify=center width=fit height=fit',
    '   text.wfbdgtxt | color=on-accent size=11 weight=600 font=up:jetbrains-mono lineHeight=1.1 NESTED DEPTH 15 / LIMIT 16',
    ' text.wfsub | color=on-deep opacity=0.85 size=13 lineHeight=1.5 Powered by createRegistry({ limits: { depth: 20 } }) unlocking profile.depth: 16 (vs default depth 8). Every legal wrapper from Household down to Specific CUSIP Tax Lot renders cleanly in one live Surface.',
    '',
    'column.wfroot ^homeroot:1 | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=18 gap=10 width=fill',
  ]

  WATERFALL_TIERS.forEach((tier, idx) => {
    const indent = ' '.repeat(idx + 1)
    const isEven = idx % 2 === 0
    const bgStyle = isEven ? '{"style":"subtle"}' : '{"style":"card"}'
    lines.push(
      `${indent}column.${tier.id} | bg=${bgStyle} border={"width":1,"color":"line"} radius=8 padding=[8,10,8,12] gap=4 width=fill`,
    )
    lines.push(
      `${indent} text.${tier.id}h | size=13 weight=600 color=ink ${tier.label}`,
    )
    lines.push(
      `${indent} text.${tier.id}d | size=11 color=muted ${tier.detail}`,
    )
  })

  // Depth 15 leaf inside t12 (homeroot=1, wfroot=2, t1=3 .. t12=14, leaf=15!)
  const leafIndent = ' '.repeat(WATERFALL_TIERS.length + 1)
  lines.push(
    `${leafIndent}button.auditbasis !auditBasis="Export IRS Form 709 and step-up basis memo for Lot #2022-0418-A" | bg=brand color={"style":"on-brand"} padding=[8,14,8,14] radius=6 size=12 weight=600 Verify Depth-15 Lot Step-Up Basis`,
  )

  return lines.join('\n')
}

// Scenario 3: Roth Conversion & AMT Projection (OUTLINE_VERSION: 2)
export const ROTH_PROJECTION_OUTLINE = [
  'column.rothhead ^homeroot:0 pattern={"tile":"dots","color":"brand","strength":8,"size":18} | bg=deep color=on-deep radius=12 padding=24 gap=12 width=fill',
  ' row.rothhdr | justify=between align=center gap=12 width=fill wrap=true',
  '  text.rothttl h1 | color=on-deep size=28 weight=500 10-Year Roth Conversion & AMT Projection',
  '  row.rothpill $slot={"align":"center"} | bg=accent radius=999 padding=[6,14,6,14] align=center justify=center width=fit height=fit',
  '   text.rothptxt | color=on-accent size=11 weight=600 font=up:jetbrains-mono lineHeight=1.1 BRACKET-FILL MODEL',
  ' text.rothsub | color=on-deep opacity=0.85 size=14 lineHeight=1.5 Partial IRA-to-Roth conversions sized to the top of the 24% and 32% marginal brackets ahead of RMD onset at age 73.',
  ' grid.rothkpi cols=3 tabletCols=2 phoneCols=1 | gap=12 width=fill',
  '  column.rk1 | bg=#1B312B border={"width":1,"color":"#315249"} radius=8 padding=14 gap=4',
  '   text.rk1l | color=on-deep opacity=0.75 size=11 font=up:jetbrains-mono 2026 CONVERSION TARGET',
  '   text.rk1v | color=on-deep size=22 weight=600 font=up:jetbrains-mono $147,400',
  '   text.rk1s | color=#D8B77C size=12 Keeps MAGI below IRMAA Tier 2',
  '  column.rk2 | bg=#1B312B border={"width":1,"color":"#315249"} radius=8 padding=14 gap=4',
  '   text.rk2l | color=on-deep opacity=0.75 size=11 font=up:jetbrains-mono 10-YR ESTATE TAX SAVINGS',
  '   text.rk2v | color=on-deep size=22 weight=600 font=up:jetbrains-mono "+$412,900"',
  '   text.rk2s | color=#8ED4B5 size=12 Compounding tax-free growth',
  '  column.rk3 | bg=#1B312B border={"width":1,"color":"#315249"} radius=8 padding=14 gap=4',
  '   text.rk3l | color=on-deep opacity=0.75 size=11 font=up:jetbrains-mono BLENDED EFFECTIVE RATE',
  '   text.rk3v | color=on-deep size=22 weight=600 font=up:jetbrains-mono 26.4%',
  '   text.rk3s | color=on-deep opacity=0.8 size=12 "vs 37.0% projected RMD rate"',
  '',
  'column.rothchart ^homeroot:1 | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=20 gap=10 width=fill',
  ' text.rcttl h2 | size=19 weight=500 Cumulative After-Tax Legacy Wealth ($M)',
  ' shape.areachart label="10-year Roth conversion wealth projection versus baseline" geometry={"type":"chart","chart":"area","view":[680,210],"grid":true,"legend":true,"labels":["2026","2028","2030","2032","2034","2036"],"series":[{"name":"Roth Bracket-Fill","values":[14.8,16.7,18.9,21.5,24.4,27.8],"color":"brand"},{"name":"Baseline Deferred","values":[14.8,16.5,18.5,20.8,23.4,26.3],"color":"accent"}]} | width=fill',
  ' text.rccap | size=12 color=muted Assumes 6.2% nominal balanced return and tax payment sourced from outside taxable liquidity.',
  '',
  'column.brsec ^homeroot:2 | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=20 gap=12 width=fill',
  ' text.brttl h2 | size=19 weight=500 Federal Marginal Bracket Headroom',
  ' list.brlist $repeat={"source":"brackets"} | gap=10 width=fill',
  '  row.brrow | bg={"style":"subtle"} border={"width":1,"color":"line"} radius=8 padding=[12,14,12,14] justify=between align=center gap=12 width=fill wrap=true',
  '   column.brinfo | gap=2',
  '    text.brname runs=[{"text":"","bind":{"from":"item","field":"bracket"}}] | size=14 weight=600 color=ink',
  '    text.brhead runs=[{"text":"","bind":{"from":"item","field":"headroom"}}] | size=12 color=muted',
  '   row.brnums | gap=14 align=center wrap=true',
  '    text.brconv runs=[{"text":"","bind":{"from":"item","field":"conversion"}}] | size=13 weight=600 font=up:jetbrains-mono color=brand',
  '    text.brrate runs=[{"text":"","bind":{"from":"item","field":"effectiveRate"}}] | size=12 font=up:jetbrains-mono color=muted',
  '    text.brstat runs=[{"text":"","bind":{"from":"item","field":"status"}}] | size=12 color={"style":"emerald"}',
  '    button.brbtn !fillBracket="Target this marginal tax bracket ceiling for conversion" | bg={"style":"card"} color=brand border={"width":1,"color":"line"} padding=[6,12,6,12] radius=6 size=12 weight=600 Select Tier',
  '',
  'column.rothformsec ^homeroot:3 | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=20 gap=12 width=fill',
  ' text.rfttl h2 | size=19 weight=500 Schedule Roth Conversion Tranche',
  ' form.rothform !scheduleRoth="Update Roth conversion date and dollar tranche" | gap=12 width=fill',
  '  grid.rfgrid cols=2 tabletCols=2 phoneCols=1 | gap=12 width=fill',
  '   field.rfdate key=conversionDate name=subject input=date required | width=fill Target Conversion Date',
  '   field.rfamt key=conversionAmount name=name input=number required placeholder="147400" | width=fill Conversion Tranche ($)',
  '  row.rffoot | justify=between align=center gap=12 width=fill wrap=true',
  '   text.rfhint | size=12 color=muted Withholding defaults to 0% inside IRA; taxes funded from taxable cash.',
  '   button.rfbtn | bg=brand color={"style":"on-brand"} padding=[10,18,10,18] radius=6 size=13 weight=600 Update Projection',
].join('\n')

// Scenario 4: Concentrated Equity Collar & Direct Indexing (OUTLINE_VERSION: 2)
// Two SVG shapes: a `diagram` and a `stamp`.
export const EQUITY_COLLAR_OUTLINE = [
  'column.colhead ^homeroot:0 pattern={"tile":"lines","color":"brand","strength":7,"size":22} | bg=deep color=on-deep radius=12 padding=24 gap=12 width=fill',
  ' row.colhdr | justify=between align=center gap=16 width=fill wrap=true',
  '  column.coltxtgrp | gap=6',
  '   text.colttl h1 | color=on-deep size=28 weight=500 Concentrated Equity Collar & Risk Corridor',
  '   text.colsub | color=on-deep opacity=0.85 size=14 lineHeight=1.5 Zero-cost 18-month OTC collar protecting $3.40M low-basis founder equity without triggering an IRC §1259 constructive sale.',
  '  shape.colstamp label="Alder Fiduciary Risk Committee Stamp" stroke={"color":"#D8B77C","width":1.5} fill=#D8B77C geometry={"type":"stamp","text":"ALDER FIDUCIARY · 2026 · ","center":"CLEARED","rings":2,"view":[150,150]} | width={"n":116,"unit":"px"} height={"n":116,"unit":"px"}',
  '',
  'column.diagsec ^homeroot:1 | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=20 gap=10 width=fill',
  ' text.diagttl h2 | size=19 weight=500 Collar Settlement & Tax-Deferral Architecture',
  ' shape.coldiag label="Zero-cost equity collar custody and option flow diagram" geometry={"type":"diagram","dir":"LR","view":[780,155],"nodes":[{"id":"pos","label":"Founder Stock","sub":"$3.40M Basis","fill":"deep"},{"id":"col","label":"OTC Collar","sub":"90% Put / 124% Cap","fill":"accent"},{"id":"liq","label":"Credit Line","sub":"50% Non-Purpose","fill":"brand"},{"id":"idx","label":"Direct Index","sub":"Tax-Alpha Core","fill":"deep"}],"edges":[["pos","col","Pledge"],["col","liq","Borrow"],["liq","idx","Index"]]} | width=fill',
  ' text.diagcap | size=12 color=muted Pledged shares back the collar; the credit line funds the direct index.',
  '',
  'column.legsec ^homeroot:2 | bg={"style":"card"} border={"width":1,"color":"line"} radius=10 padding=20 gap=12 width=fill',
  ' text.legttl h2 | size=19 weight=500 Structured Option Legs',
  ' list.leglist $repeat={"source":"collarLegs"} | gap=10 width=fill',
  '  row.legrow | bg={"style":"subtle"} border={"width":1,"color":"line"} radius=8 padding=[12,14,12,14] justify=between align=center gap=12 width=fill wrap=true',
  '   column.leginfo | gap=2',
  '    text.leginst runs=[{"text":"","bind":{"from":"item","field":"instrument"}}] | size=14 weight=600 color=ink',
  '    text.legexp runs=[{"text":"","bind":{"from":"item","field":"expiry"}}] | size=12 font=up:jetbrains-mono color=muted',
  '   row.legnums | gap=14 align=center wrap=true',
  '    text.legstr runs=[{"text":"","bind":{"from":"item","field":"strike"}}] | size=13 weight=600 font=up:jetbrains-mono color=ink',
  '    text.legprem runs=[{"text":"","bind":{"from":"item","field":"premium"}}] | size=13 font=up:jetbrains-mono color=brand',
  '    text.legstat runs=[{"text":"","bind":{"from":"item","field":"status"}}] | size=12 color={"style":"emerald"}',
  '    button.legbtn !toggleLeg="Simulate repricing this option collar leg" | bg={"style":"card"} color=brand border={"width":1,"color":"line"} padding=[6,12,6,12] radius=6 size=12 weight=600 Reprice',
].join('\n')

export const SCENARIOS = {
  'tax-harvest': {
    id: 'tax-harvest',
    name: 'Tax-Loss Harvest & Rebalance',
    shortDesc: 'SVG donut & bar charts, keyed lots, date form',
    badge: 'Outline v2',
    getOutline: () => TAX_HARVEST_OUTLINE,
  },
  'estate-waterfall': {
    id: 'estate-waterfall',
    name: 'Estate & Tax Waterfall (Depth 15)',
    shortDesc: '15-level family-office trust chain via limits.depth: 20',
    badge: 'Depth 15',
    getOutline: () => buildEstateWaterfallOutline(),
  },
  'roth-projection': {
    id: 'roth-projection',
    name: 'Roth Conversion & AMT Model',
    shortDesc: '10-yr area projection, keyed federal brackets, date form',
    badge: 'Area Chart',
    getOutline: () => ROTH_PROJECTION_OUTLINE,
  },
  'equity-collar': {
    id: 'equity-collar',
    name: 'Concentrated Equity Collar',
    shortDesc: 'diagram contrast & stamp paint under strict CSP',
    badge: 'Diagram + Stamp',
    getOutline: () => EQUITY_COLLAR_OUTLINE,
  },
}
