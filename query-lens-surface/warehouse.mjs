/**
 * Warehouse datasets, SQL presets, lineage DAGs, latency series, and Outline v2
 * builders for QueryLens — Generative Analytics & Schema Surface.
 */

export const WAREHOUSE_SCHEMA = [
  {
    table: 'raw.events_stream',
    rows: '4.2B',
    columns: ['event_id', 'tenant_id', 'ts_utc', 'amount_cents', 'channel'],
  },
  {
    table: 'stg.sessions_enriched',
    rows: '618M',
    columns: ['session_id', 'tenant_id', 'attribution_key', 'region'],
  },
  {
    table: 'dim.accounts_scd2',
    rows: '1.4M',
    columns: ['account_id', 'tenant_id', 'tier', 'mrr_usd'],
  },
  {
    table: 'analytics.fct_revenue_daily',
    rows: '94M',
    columns: ['dt', 'tenant_id', 'warehouse', 'p95_ms', 'scanned_gb', 'cost_usd'],
  },
];

export const PRESETS = {
  revenue: {
    id: 'revenue',
    name: 'Revenue Attribution Rollup',
    badge: 'SNOWFLAKE XL',
    table: 'analytics.fct_revenue_daily',
    windowDefault: { from: '2026-12-06', to: '2026-12-12' },
    sql: `SELECT
  tenant_id,
  warehouse_tier,
  COUNT(*) AS query_runs,
  PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY duration_ms) AS p95_ms,
  ROUND(SUM(bytes_scanned) / 1e9, 1) AS scanned_gb,
  ROUND(SUM(credits_used) * 3.20, 2) AS cost_usd
FROM analytics.fct_revenue_daily
WHERE run_date BETWEEN DATE '2026-12-06' AND DATE '2026-12-12'
GROUP BY 1, 2
ORDER BY p95_ms DESC
LIMIT 4;`,
    kpis: [
      { label: 'P95 LATENCY', value: '148 ms', delta: '-14% vs 7d baseline', tone: 'accent' },
      { label: 'DATA SCANNED', value: '1.84 TB', delta: '92.4% partition pruned', tone: 'brand' },
      { label: 'QUERY COST', value: '$42.60', delta: '4 active clusters', tone: 'ink' },
      { label: 'CACHE HIT RATE', value: '87.3%', delta: '+6.1 pts post-index', tone: 'accent' },
    ],
    diagram: {
      type: 'diagram',
      dir: 'LR',
      nodes: [
        { id: 'raw', label: 'raw.events', sub: '4.2B rows', col: 0, row: 0, fill: 'deep' },
        { id: 'dim', label: 'dim.accounts', sub: '1.4M rows', col: 0, row: 1, fill: 'bg' },
        { id: 'stg', label: 'Hash Join', sub: 'Prune 92%', col: 1, row: 0, fill: 'brand' },
        { id: 'fct', label: 'fct_revenue', sub: '148ms P95', col: 2, row: 0, fill: 'accent' },
      ],
      edges: [
        ['raw', 'stg', '310M'],
        ['dim', 'stg', '18 MB'],
        ['stg', 'fct', '4 rows'],
      ],
    },
    chart: {
      type: 'chart',
      chart: 'line',
      view: [360, 210],
      grid: true,
      legend: true,
      labels: ['05:00', '11:00', '17:00', '2026-12-12 23:00'],
      series: [
        { name: 'P95 ms', color: 'brand', values: [182, 164, 195, 148] },
        { name: 'P50 ms', color: 'accent', values: [68, 62, 74, 54] },
      ],
    },
    rows: [
      {
        id: 'qr-acme-01',
        tenant: 'Acme Commerce',
        warehouse: 'WH_BI_XL',
        p95Ms: '188 ms',
        costUsd: '$14.80',
        scannedGb: '612 GB',
        runDate: '2026-12-12',
        planNote: 'Broadcast join eliminated 1.4 TB shuffle; bloom filter pruned 88% of micro-partitions on dt.',
      },
      {
        id: 'qr-northwind-02',
        tenant: 'Northwind Pay',
        warehouse: 'WH_CORE_L',
        p95Ms: '142 ms',
        costUsd: '$11.20',
        scannedGb: '485 GB',
        runDate: '2026-12-11',
        planNote: 'Clustered key (tenant_id, run_date) hit 94% result-cache reuse across rolling 6h windows.',
      },
      {
        id: 'qr-helios-03',
        tenant: 'Helios Cloud',
        warehouse: 'WH_ML_L',
        p95Ms: '119 ms',
        costUsd: '$9.40',
        scannedGb: '421 GB',
        runDate: '2026-12-09',
        planNote: 'Vectorized parquet reader streamed 421 GB at 3.5 GB/s with zero local SSD spill.',
      },
      {
        id: 'qr-vanguard-04',
        tenant: 'Vanguard Retail',
        warehouse: 'WH_BI_M',
        p95Ms: '96 ms',
        costUsd: '$7.20',
        scannedGb: '322 GB',
        runDate: '2026-12-07',
        planNote: 'Materialized rollup served 100% of daily aggregates from warm columnar memory.',
      },
    ],
  },

  funnel: {
    id: 'funnel',
    name: 'Clickstream Funnel Scan',
    badge: 'ICEBERG V3',
    table: 'warehouse.mart_funnel_hourly',
    windowDefault: { from: '2026-12-08', to: '2026-12-12' },
    sql: `SELECT
  tenant_id,
  partition_bucket,
  APPROX_PERCENTILE(step_latency_ms, 0.95) AS p95_ms,
  ROUND(SUM(parquet_gb), 1) AS scanned_gb,
  ROUND(SUM(compute_usd), 2) AS cost_usd
FROM warehouse.mart_funnel_hourly
WHERE event_day BETWEEN DATE '2026-12-08' AND DATE '2026-12-12'
GROUP BY 1, 2
ORDER BY scanned_gb DESC
LIMIT 4;`,
    kpis: [
      { label: 'P95 LATENCY', value: '214 ms', delta: '+4% peak traffic', tone: 'brand' },
      { label: 'ICEBERG FILES', value: '1,240', delta: 'Z-Order compacted', tone: 'accent' },
      { label: 'QUERY COST', value: '$28.90', delta: 'Spot workers 64%', tone: 'ink' },
      { label: 'FUNNEL CONV.', value: '18.6%', delta: '+1.2% WoW lift', tone: 'accent' },
    ],
    diagram: {
      type: 'diagram',
      dir: 'LR',
      nodes: [
        { id: 'kafka', label: 'kafka.clicks', sub: '88k msg/s', col: 0, row: 0, fill: 'deep' },
        { id: 'ice', label: 'Iceberg Raw', sub: 'Z-Order dt', col: 1, row: 0, fill: 'brand' },
        { id: 'sess', label: 'Sessionize', sub: '30m window', col: 1, row: 1, fill: 'bg' },
        { id: 'mart', label: 'mart_funnel', sub: '214ms P95', col: 2, row: 0, fill: 'accent' },
      ],
      edges: [
        ['kafka', 'ice', '60s'],
        ['ice', 'sess', 'prune'],
        ['ice', 'mart', 'direct'],
        ['sess', 'mart', '4-step'],
      ],
    },
    chart: {
      type: 'chart',
      chart: 'area',
      view: [360, 210],
      grid: true,
      legend: true,
      labels: ['05:00', '11:00', '17:00', '2026-12-12 23:00'],
      series: [
        { name: 'P95 ms', color: 'brand', values: [240, 218, 265, 214] },
        { name: 'Scan GB', color: 'accent', values: [110, 96, 134, 92] },
      ],
    },
    rows: [
      {
        id: 'fn-pulse-01',
        tenant: 'Pulse Media',
        warehouse: 'TRINO_ICE_XL',
        p95Ms: '248 ms',
        costUsd: '$9.80',
        scannedGb: '384 GB',
        runDate: '2026-12-12',
        planNote: 'Iceberg min/max column stats skipped 11,420 cold manifests; session window ran in-memory.',
      },
      {
        id: 'fn-kestrel-02',
        tenant: 'Kestrel Travel',
        warehouse: 'TRINO_ICE_L',
        p95Ms: '214 ms',
        costUsd: '$7.60',
        scannedGb: '295 GB',
        runDate: '2026-12-11',
        planNote: 'Dynamic filtering pushed tenant_id bloom predicate directly into Parquet row groups.',
      },
      {
        id: 'fn-orbit-03',
        tenant: 'Orbit Commerce',
        warehouse: 'TRINO_ICE_M',
        p95Ms: '176 ms',
        costUsd: '$6.10',
        scannedGb: '218 GB',
        runDate: '2026-12-10',
        planNote: 'Compacted 256MB Parquet files kept footer reads under 9ms per worker.',
      },
      {
        id: 'fn-strata-04',
        tenant: 'Strata FinTech',
        warehouse: 'TRINO_ICE_M',
        p95Ms: '132 ms',
        costUsd: '$5.40',
        scannedGb: '164 GB',
        runDate: '2026-12-08',
        planNote: 'Hot partition cache served 91% of checkout step transitions locally.',
      },
    ],
  },

  spill: {
    id: 'spill',
    name: 'Cost Anomaly & Spill Audit',
    badge: 'FINOPS GUARD',
    table: 'finops.v_warehouse_spill',
    windowDefault: { from: '2026-12-05', to: '2026-12-12' },
    sql: `SELECT
  tenant_id,
  warehouse_name,
  MAX(p95_duration_ms) AS p95_ms,
  SUM(remote_spill_gb) AS scanned_gb,
  ROUND(SUM(excess_usd), 2) AS cost_usd
FROM finops.v_warehouse_spill
WHERE audit_date BETWEEN DATE '2026-12-05' AND DATE '2026-12-12'
GROUP BY 1, 2
ORDER BY cost_usd DESC
LIMIT 4;`,
    kpis: [
      { label: 'REMOTE SPILL', value: '412 GB', delta: '-38% after skew fix', tone: 'brand' },
      { label: 'HOT QUERIES', value: '4 flagged', delta: '2 need sort keys', tone: 'ink' },
      { label: 'SAVINGS EST.', value: '$1,840/mo', delta: 'Auto-clustering ready', tone: 'accent' },
      { label: 'P95 SPILL MS', value: '312 ms', delta: 'Down from 690 ms', tone: 'accent' },
    ],
    diagram: {
      type: 'diagram',
      dir: 'LR',
      nodes: [
        { id: 'hist', label: 'query_hist', sub: '14d telemetry', col: 0, row: 0, fill: 'deep' },
        { id: 'det', label: 'Spill Detect', sub: 'Skew > 4x', col: 1, row: 0, fill: 'brand' },
        { id: 'cost', label: 'Cost Attrib', sub: 'Per tenant', col: 1, row: 1, fill: 'bg' },
        { id: 'sink', label: 'FinOps Alert', sub: '$1.8k/mo save', col: 2, row: 0, fill: 'accent' },
      ],
      edges: [
        ['hist', 'det', '1.9M'],
        ['hist', 'cost', 'ledger'],
        ['det', 'sink', '4 joins'],
        ['cost', 'sink', 'guard'],
      ],
    },
    chart: {
      type: 'chart',
      chart: 'line',
      view: [360, 210],
      grid: true,
      legend: true,
      labels: ['05:00', '11:00', '17:00', '2026-12-12 23:00'],
      series: [
        { name: 'Spill ms', color: 'brand', values: [490, 445, 380, 312] },
        { name: 'Baseline', color: 'accent', values: [220, 215, 210, 198] },
      ],
    },
    rows: [
      {
        id: 'sp-meridian-01',
        tenant: 'Meridian Logistics',
        warehouse: 'WH_ETL_2XL',
        p95Ms: '384 ms',
        costUsd: '$38.40',
        scannedGb: '192 GB',
        runDate: '2026-12-12',
        planNote: 'Join skew on NULL carrier_id caused 192 GB remote spill; recommend salted join key.',
      },
      {
        id: 'sp-cobalt-02',
        tenant: 'Cobalt Health',
        warehouse: 'WH_BI_XL',
        p95Ms: '312 ms',
        costUsd: '$24.10',
        scannedGb: '118 GB',
        runDate: '2026-12-11',
        planNote: 'Unbounded ORDER BY over 90d window spilled 118 GB; add clustering key on claim_date.',
      },
      {
        id: 'sp-veridian-03',
        tenant: 'Veridian Energy',
        warehouse: 'WH_ML_L',
        p95Ms: '226 ms',
        costUsd: '$15.90',
        scannedGb: '64 GB',
        runDate: '2026-12-09',
        planNote: 'Wide JSON variant extraction inflated intermediate hash table; project 5 needed keys.',
      },
      {
        id: 'sp-lumen-04',
        tenant: 'Lumen SaaS',
        warehouse: 'WH_CORE_M',
        p95Ms: '164 ms',
        costUsd: '$9.30',
        scannedGb: '38 GB',
        runDate: '2026-12-06',
        planNote: 'Cross-join fallback resolved after updating table statistics on dim_plan_tiers.',
      },
    ],
  },
};

export function filterPresetRows(preset, { fromDate, toDate, tenantFilter } = {}) {
  const q = (tenantFilter ?? '').trim().toLowerCase();
  const from = (fromDate ?? '').trim();
  const to = (toDate ?? '').trim();
  return preset.rows.filter((r) => {
    if (from && r.runDate < from) return false;
    if (to && r.runDate > to) return false;
    if (q && !`${r.tenant} ${r.warehouse} ${r.id}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

/**
 * Generates an Outline v2 document for the active QueryLens analytical surface.
 * Kept intentionally lean (< 148 compiled elements, well within the 160 ceiling)
 * while showcasing diagram halos, narrow line/area charts with long final X labels,
 * a keyed repeating table with interactive row actions, and a date-window filter form.
 */
export function buildOutlineSections(preset, opts = {}) {
  const {
    chartMode = preset.chart.chart,
    selectedRow = preset.rows[0],
    windowFrom = preset.windowDefault.from,
    windowTo = preset.windowDefault.to,
    filteredCount = preset.rows.length,
    includeFaultSection = false,
  } = opts;

  const chartGeometry = { ...preset.chart, chart: chartMode };
  const toggleLabel = chartMode === 'line' ? 'Area View' : 'Line View';
  const inspectText = selectedRow
    ? `${selectedRow.tenant} (${selectedRow.warehouse} · ${selectedRow.runDate}): ${selectedRow.planNote}`
    : 'No rows match the current date/tenant window. Widen the query window above to inspect execution plans.';

  const sections = [
    // Section 1: Header bar with title, status badge, and chart-mode toggle
    [
      'row.hdr | width=fill justify=between align=center gap=12 padding=[2,0,8,0] borderBottom={"width":1,"color":"line"}',
      ' column | gap=2',
      `  text.hdrtitle | size=19 weight=700 color=ink ${JSON.stringify(preset.name)}`,
      `  text.hdrsub | size=11 font=sys:mono color=muted ${JSON.stringify(`${preset.table} · ${preset.badge} · ${windowFrom} → ${windowTo} · ${filteredCount} rows`)}`,
      ` button.chartbtn !toggle_chart_kind="Toggle between narrow line and area latency chart" | bg=accentSoft color=brand padding=[7,14,7,14] radius=8 size=12 weight=600 nowrap=true ${JSON.stringify(toggleLabel)}`,
    ],

    // Section 2: 4 KPI cards in a responsive grid
    [
      'grid.kpis cols=4 tabletCols=2 phoneCols=2 | width=fill gap=10',
      ...preset.kpis.flatMap((kpi, idx) => [
        ` column.kpi${idx} | bg=bg border={"width":1,"color":"line"} radius=10 padding=[10,12,10,12] gap=2 shadow=soft`,
        `  text | size=10 weight=600 letterSpacing=0.06 upper=true color=muted ${JSON.stringify(kpi.label)}`,
        `  text | size=20 weight=700 color=${kpi.tone} ${JSON.stringify(kpi.value)}`,
        `  text | size=11 color=muted ${JSON.stringify(kpi.delta)}`,
      ]),
    ],
  ];

  // Optional section 2b, sent by "Send a Bad Section": an unquoted -$184,600 and an over-long line.
  // The surface refuses the section as a whole and keeps the rest of the stream.
  if (includeFaultSection) {
    sections.push([
      'column.badsec | padding=12 bg=bg border={"width":1,"color":"line"} radius=10',
      ' text Good parent child that must roll back when mid-section line fails',
      ' text -$184,600 unquoted negative currency triggers outline parse refusal',
      ` text ${'X'.repeat(1_000_020)}`,
      ' text Trailing child inside dropped section must not cascade',
    ]);
  }

  // Section 3: Side-by-side SQL Execution Plan Diagram + Narrow Latency Chart
  sections.push([
    'grid.viz cols=2 tabletCols=1 phoneCols=1 | width=fill gap=14',
    ' column.dagcard | bg=bg border={"width":1,"color":"line"} radius=12 padding=14 gap=8 shadow=soft',
    '  text | size=13 weight=700 color=ink "Schema Lineage & Execution DAG"',
    `  shape.dagshape geometry=${JSON.stringify(preset.diagram)} label="SQL schema lineage and execution plan diagram" | width=fill`,
    ' column.chartcard | bg=bg border={"width":1,"color":"line"} radius=12 padding=14 gap=8 shadow=soft',
    `  text.charttitle | size=13 weight=700 color=ink ${JSON.stringify(`Query Latency Telemetry (${chartMode === 'line' ? 'Narrow Line' : 'Area'} · UTC)`)}`,
    `  shape.chartshape geometry=${JSON.stringify(chartGeometry)} label="Warehouse query latency chart with UTC timestamp axis" | width=fill`,
  ]);

  // Section 4: Query Window Date Picker + Tenant Filter Form (Surface Action)
  sections.push([
    'form.winform !apply_window="Filter warehouse query results by date window and tenant" | width=fill bg=bg border={"width":1,"color":"line"} radius=12 padding=[10,14,10,14] gap=8',
    ' row | width=fill wrap=true gap=10 align=end',
    '  field.fstart key=fromDate name=name input=date | width={"n":168,"unit":"px"} size=11 weight=600 color=muted "Window Start (UTC)"',
    '  field.fend key=toDate name=subject input=date | width={"n":168,"unit":"px"} size=11 weight=600 color=muted "Window End (UTC)"',
    '  field.ftenant key=tenantFilter name=name input=search placeholder="Acme, WH_BI_XL" | width={"n":200,"unit":"px"} size=11 weight=600 color=muted "Tenant / Warehouse"',
    '  button.fsubmit | bg=brand color=bg padding=[9,16,9,16] radius=8 size=12 weight=600 nowrap=true "Apply Filter"',
  ]);

  // Section 5: Keyed Query Results Table (bound to keyed DataSource `query_results`)
  sections.push([
    'column.tblwrap | width=fill bg=bg border={"width":1,"color":"line"} radius=12 padding=14 gap=10 shadow=soft',
    ' row | width=fill justify=between align=center',
    '  text | size=13 weight=700 color=ink "Top Warehouse Query Runs (Keyed Rows)"',
    '  text.tblmeta | size=11 font=sys:mono color=muted "key=id · click Inspect to drill into physical plan"',
    ' table.restbl header $repeat={"source":"query_results"} | width=fill size=13',
    '  table-row | bg=accentSoft',
    '   table-cell | padding=[8,10,8,10]',
    '    text | size=11 weight=700 upper=true color=muted Tenant',
    '   table-cell | padding=[8,10,8,10]',
    '    text | size=11 weight=700 upper=true color=muted Warehouse',
    '   table-cell | padding=[8,10,8,10]',
    '    text | size=11 weight=700 upper=true color=muted "P95 · Scan · Cost"',
    '   table-cell | padding=[8,10,8,10]',
    '    text | size=11 weight=700 upper=true color=muted Plan',
    '  table-row',
    '   table-cell | padding=[9,10,9,10] borderTop={"width":1,"color":"line"}',
    '    text runs=[{"text":"","bind":{"from":"item","field":"tenant"}}] | weight=600 color=ink',
    '   table-cell | padding=[9,10,9,10] borderTop={"width":1,"color":"line"}',
    '    text runs=[{"text":"","bind":{"from":"item","field":"warehouse"}}] | size=12 font=sys:mono color=muted',
    '   table-cell | padding=[9,10,9,10] borderTop={"width":1,"color":"line"}',
    '    text runs=[{"text":"","bind":{"from":"item","field":"metrics"}}] | size=12 font=sys:mono color=brand weight=600',
    '   table-cell | padding=[7,10,7,10] borderTop={"width":1,"color":"line"}',
    '    button.inspectbtn !inspect_row="Inspect physical query execution plan for this row" | bg=accentSoft color=brand padding=[4,10,4,10] radius=6 size=12 weight=600 Inspect',
  ]);

  // Section 6: Selected Row Physical Plan Drilldown Callout
  sections.push([
    'column.planbox | width=fill bg=deep color=on-deep radius=12 padding=[12,16,12,16] gap=4',
    ' text | size=11 weight=700 upper=true letterSpacing=0.08 color=accent "SELECTED EXECUTION PLAN INSIGHT"',
    ` text.planbody | size=13 font=sys:mono color=on-deep ${JSON.stringify(inspectText)}`,
  ]);

  return sections;
}

export function rowsToSurfaceData(rows) {
  return {
    rows: {
      query_results: rows.map((r) => ({
        id: r.id,
        tenant: r.tenant,
        warehouse: r.warehouse,
        metrics: `${r.p95Ms} · ${r.scannedGb} · ${r.costUsd}`,
        runDate: r.runDate,
      })),
    },
  };
}
