/**
 * Server-mode @culmjs/surface engine for QueryLens.
 * Owns the registry, light/dark Look definitions, Outline v2 streaming,
 * keyed DataSource updates, responsive setLayout, and onAction dispatch.
 */
import { API_VERSION, compileSurface, createRegistry } from '@culmjs/core';
import {
  DESCRIBE_VERSION,
  OUTLINE_VERSION,
  createSurface,
  describeSurface,
} from '@culmjs/surface';
import {
  PRESETS,
  buildOutlineSections,
  filterPresetRows,
  rowsToSurfaceData,
} from './warehouse.mjs';

export const LOOKS = {
  light: {
    id: 'querylens-light',
    name: 'QueryLens Crisp Canvas',
    family: 'Editorial',
    brand: '#0369A1',
    accent: '#047857',
    ink: '#0F172A',
    bg: '#FFFFFF',
    headingFont: 'sys:sans',
    bodyFont: 'sys:sans',
    labelFont: 'sys:mono',
    corners: 10,
    dark: 'light',
    edge: { width: 1, color: '#E2E8F0' },
  },
  dark: {
    id: 'querylens-dark',
    name: 'QueryLens Obsidian Slate',
    family: 'Minimal',
    brand: '#38BDF8',
    accent: '#34D399',
    ink: '#F1F5F9',
    bg: '#0F172A',
    darkBg: '#0F172A',
    darkInk: '#F1F5F9',
    darkBrand: '#38BDF8',
    headingFont: 'sys:sans',
    bodyFont: 'sys:sans',
    labelFont: 'sys:mono',
    corners: 10,
    dark: 'dark',
    edge: { width: 1, color: '#1E293B' },
  },
};

export const SURFACE_KINDS = [
  'column',
  'row',
  'grid',
  'box',
  'text',
  'button',
  'divider',
  'shape',
  'table',
  'table-row',
  'table-cell',
  'form',
  'field',
  'details',
];

export function createQueryLensRegistry() {
  const registry = createRegistry();
  registry.use({
    name: 'query-lens-warehouse',
    version: 1,
    api: [API_VERSION],
    runs: ['build'],
    trust: 'declarative',
    sources: [
      {
        name: 'query_results',
        key: 'id',
        guide: 'Warehouse query runs keyed by stable row id',
        fields: {
          id: 'text',
          tenant: 'text',
          warehouse: 'text',
          metrics: 'text',
          runDate: 'text',
        },
        sample: rowsToSurfaceData(PRESETS.revenue.rows).rows.query_results,
      },
    ],
  });
  return registry;
}

export function makeProfile(layout = 'desktop') {
  return {
    kinds: SURFACE_KINDS,
    blocks: [],
    layout,
    elements: 160,
    depth: 8,
  };
}

export class QueryLensSession {
  constructor() {
    this.registry = createQueryLensRegistry();
    this.presetId = 'revenue';
    this.lookMode = 'light';
    this.layout = 'desktop';
    this.chartMode = PRESETS.revenue.chart.chart;
    this.filters = {
      fromDate: PRESETS.revenue.windowDefault.from,
      toDate: PRESETS.revenue.windowDefault.to,
      tenantFilter: '',
    };
    this.selectedRowId = PRESETS.revenue.rows[0].id;
    this.lastStreamLog = [];
    this.lastActionLog = [];
    this.surface = null;

    const desc = describeSurface(this.registry, makeProfile('desktop'), {
      spelling: 'outline',
    });
    this.outlineDescription = desc.ok ? desc : { ok: false, problems: desc.problems };

    // Initialize with a clean compiled surface for the default preset.
    this.rebuildSync({ includeFaultSection: false });
  }

  get preset() {
    return PRESETS[this.presetId] ?? PRESETS.revenue;
  }

  filteredRows() {
    return filterPresetRows(this.preset, this.filters);
  }

  selectedRow(rows = this.filteredRows()) {
    return rows.find((r) => r.id === this.selectedRowId) ?? rows[0] ?? null;
  }

  createBlankSurface(rows) {
    const made = createSurface({
      registry: this.registry,
      profile: makeProfile(this.layout),
      look: LOOKS[this.lookMode],
      data: rowsToSurfaceData(rows),
    });
    if (!made.ok) {
      throw new Error(`createSurface failed: ${JSON.stringify(made.problems)}`);
    }
    // Style homeroot as a clean, breathable vertical canvas stack
    const styled = made.surface.apply([
      {
        op: 'setStyle',
        tree: made.surface.page.tree,
        id: made.surface.page.root,
        layer: 'base',
        decl: {
          padding: [18, 22, 22, 22],
          gap: 14,
          bg: this.lookMode === 'dark' ? '#0B1120' : '#F8FAFC',
        },
      },
    ]);
    if (!styled.ok) {
      throw new Error(`homeroot style failed: ${JSON.stringify(styled.problems)}`);
    }
    return made.surface;
  }

  buildSections({ includeFaultSection = false } = {}) {
    const rows = this.filteredRows();
    const sel = this.selectedRow(rows);
    return {
      rows,
      sections: buildOutlineSections(this.preset, {
        chartMode: this.chartMode,
        selectedRow: sel,
        windowFrom: this.filters.fromDate || this.preset.windowDefault.from,
        windowTo: this.filters.toDate || this.preset.windowDefault.to,
        filteredCount: rows.length,
        includeFaultSection,
      }),
    };
  }

  /**
   * Synchronously rebuilds the surface via Outline v2 stream (used on startup or Look toggle).
   */
  rebuildSync({ includeFaultSection = false } = {}) {
    const { rows, sections } = this.buildSections({ includeFaultSection });
    const surface = this.createBlankSurface(rows);
    const stream = surface.stream({ spelling: 'outline' });
    const log = [];

    for (let si = 0; si < sections.length; si++) {
      const sec = sections[si];
      const text = sec.join('\n') + '\n';
      const step = stream.write(text);
      for (const l of step.lines) {
        log.push(this.formatLineResult(l));
      }
    }
    const done = stream.close();
    for (const l of done.lines) {
      log.push(this.formatLineResult(l));
    }

    this.surface = surface;
    this.lastStreamLog = log;
    return {
      snapshot: surface.snapshot(),
      applied: done.applied,
      refused: done.refused,
      log,
      metrics: this.measureMetrics(),
    };
  }

  /**
   * Generator yielding SSE events section-by-section (or line-by-line) for the live UI panel.
   */
  *streamOutlineEvents({ presetId, includeFaultSection = false } = {}) {
    if (presetId && PRESETS[presetId]) {
      this.presetId = presetId;
      this.chartMode = this.preset.chart.chart;
      this.filters = {
        fromDate: this.preset.windowDefault.from,
        toDate: this.preset.windowDefault.to,
        tenantFilter: '',
      };
      this.selectedRowId = this.preset.rows[0].id;
    }

    const { rows, sections } = this.buildSections({ includeFaultSection });
    const surface = this.createBlankSurface(rows);
    this.surface = surface;
    this.lastStreamLog = [];

    // Emit initial blank styled snapshot so mountSurface resets cleanly to the new surface id.
    yield {
      event: 'init',
      data: {
        presetId: this.presetId,
        lookMode: this.lookMode,
        layout: this.layout,
        includeFaultSection,
        outlineVersion: OUTLINE_VERSION,
        snapshot: surface.snapshot(),
      },
    };

    const stream = surface.stream({ spelling: 'outline' });
    let lineNo = 0;

    for (let si = 0; si < sections.length; si++) {
      const sec = sections[si];
      for (const rawLine of sec) {
        lineNo++;
        const preview =
          rawLine.length > 140
            ? `${rawLine.slice(0, 72)} … [${rawLine.length.toLocaleString('en-US')} chars] … ${rawLine.slice(-24)}`
            : rawLine;
        const step = stream.write(rawLine + '\n');
        const results = step.lines.map((l) => this.formatLineResult(l));
        this.lastStreamLog.push(...results);

        yield {
          event: 'chunk',
          data: {
            seqLine: lineNo,
            sectionIndex: si + 1,
            preview,
            charCount: rawLine.length,
            results,
            patches: step.patches,
          },
        };
      }
    }

    const done = stream.close();
    const finalResults = done.lines.map((l) => this.formatLineResult(l));
    this.lastStreamLog.push(...finalResults);

    yield {
      event: 'done',
      data: {
        applied: done.applied,
        refused: done.refused,
        results: finalResults,
        patches: done.patches,
        metrics: this.measureMetrics(),
      },
    };
  }

  formatLineResult(l) {
    if (l.ok) {
      return {
        line: l.line,
        ok: true,
        op: l.op.op,
        nodeId: l.op.node?.id ?? l.op.id ?? null,
        kind: l.op.node?.kind ?? null,
      };
    }
    return {
      line: l.line,
      ok: false,
      problems: l.problems.map((p) => ({
        code: p.code,
        path: p.path ?? null,
        rule: p.rule ?? null,
        message: p.message,
      })),
    };
  }

  setLayout(layout) {
    const res = this.surface.setLayout(layout);
    if (!res.ok) return { ok: false, problems: res.problems };
    this.layout = layout;
    return {
      ok: true,
      layout,
      revision: res.revision,
      patch: res.patch,
      metrics: this.measureMetrics(),
    };
  }

  setLook(lookMode) {
    if (!LOOKS[lookMode]) {
      return { ok: false, problems: [{ code: 'INVALID_OPERATION', message: `Unknown look: ${lookMode}` }] };
    }
    this.lookMode = lookMode;
    const rebuilt = this.rebuildSync({ includeFaultSection: false });
    return {
      ok: true,
      lookMode,
      snapshot: rebuilt.snapshot,
      metrics: rebuilt.metrics,
    };
  }

  handleAction(event) {
    const timestamp = new Date().toISOString().slice(11, 19);
    const patches = [];
    let summary = '';

    if (event?.kind === 'press' && event.action === 'inspect_row') {
      const rows = this.filteredRows();
      const row = rows.find((r) => r.id === event.row) ?? this.preset.rows.find((r) => r.id === event.row);
      if (!row) {
        return { ok: false, error: `Unknown row key: ${String(event.row)}` };
      }
      this.selectedRowId = row.id;
      const text = `${row.tenant} (${row.warehouse} · ${row.runDate} · ${row.p95Ms} · ${row.scannedGb}): ${row.planNote}`;
      const res = this.surface.apply([
        {
          op: 'setText',
          tree: this.surface.page.tree,
          id: 'planbody',
          text,
        },
      ]);
      if (!res.ok) return { ok: false, problems: res.problems };
      patches.push(res.patch);
      summary = `Inspected keyed row "${row.id}" (${row.tenant})`;
    } else if (event?.kind === 'press' && event.action === 'toggle_chart_kind') {
      this.chartMode = this.chartMode === 'line' ? 'area' : 'line';
      const nextGeo = { ...this.preset.chart, chart: this.chartMode };
      const nextBtn = this.chartMode === 'line' ? 'Area View' : 'Line View';
      const nextTitle = `Query Latency Telemetry (${this.chartMode === 'line' ? 'Narrow Line' : 'Area'} · UTC)`;
      const res = this.surface.apply([
        {
          op: 'setProps',
          tree: this.surface.page.tree,
          id: 'chartshape',
          props: { geometry: nextGeo },
        },
        {
          op: 'setText',
          tree: this.surface.page.tree,
          id: 'charttitle',
          text: nextTitle,
        },
        {
          op: 'setProps',
          tree: this.surface.page.tree,
          id: 'chartbtn',
          props: { label: nextBtn },
        },
      ]);
      if (!res.ok) return { ok: false, problems: res.problems };
      patches.push(res.patch);
      summary = `Switched chart geometry to "${this.chartMode}"`;
    } else if (event?.kind === 'submit' && event.action === 'apply_window') {
      const input = event.input && typeof event.input === 'object' ? event.input : {};
      const fromDate = typeof input.fromDate === 'string' ? input.fromDate.slice(0, 10) : '';
      const toDate = typeof input.toDate === 'string' ? input.toDate.slice(0, 10) : '';
      const tenantFilter = typeof input.tenantFilter === 'string' ? input.tenantFilter.slice(0, 60) : '';

      this.filters = {
        fromDate: /^\d{4}-\d{2}-\d{2}$/.test(fromDate) ? fromDate : '',
        toDate: /^\d{4}-\d{2}-\d{2}$/.test(toDate) ? toDate : '',
        tenantFilter,
      };
      const rows = this.filteredRows();
      const setDataRes = this.surface.setData(rowsToSurfaceData(rows));
      if (!setDataRes.ok) return { ok: false, problems: setDataRes.problems };
      patches.push(setDataRes.patch);

      const sel = this.selectedRow(rows);
      this.selectedRowId = sel?.id ?? '';
      const wFrom = this.filters.fromDate || this.preset.windowDefault.from;
      const wTo = this.filters.toDate || this.preset.windowDefault.to;
      const subText = `${this.preset.table} · ${this.preset.badge} · ${wFrom} → ${wTo} · ${rows.length} rows${tenantFilter ? ` · filter="${tenantFilter}"` : ''}`;
      const planText = sel
        ? `${sel.tenant} (${sel.warehouse} · ${sel.runDate} · ${sel.p95Ms}): ${sel.planNote}`
        : 'No warehouse query rows matched the submitted date/tenant window.';

      const applyRes = this.surface.apply([
        { op: 'setText', tree: this.surface.page.tree, id: 'hdrsub', text: subText },
        { op: 'setText', tree: this.surface.page.tree, id: 'planbody', text: planText },
      ]);
      if (!applyRes.ok) return { ok: false, problems: applyRes.problems };
      patches.push(applyRes.patch);
      summary = `setData() filtered to ${rows.length} row(s) [from=${wFrom}, to=${wTo}, q=${tenantFilter || '*'}]`;
    } else {
      return { ok: false, error: `Unsupported action: ${JSON.stringify(event)}` };
    }

    const entry = { timestamp, event, summary };
    this.lastActionLog.unshift(entry);
    if (this.lastActionLog.length > 20) this.lastActionLog.pop();

    return {
      ok: true,
      summary,
      patches,
      metrics: this.measureMetrics(),
      actionEntry: entry,
    };
  }

  measureMetrics() {
    const state = this.surface.state();
    const snap = this.surface.snapshot();
    const compiled = compileSurface(state.document, {
      registry: this.registry,
      profile: makeProfile(this.layout),
      data: rowsToSurfaceData(this.filteredRows()),
    });
    return {
      revision: state.revision,
      v: snap.v,
      surfaceId: snap.surface,
      layout: this.layout,
      lookMode: this.lookMode,
      presetId: this.presetId,
      elements: compiled.ok ? compiled.elements : -1,
      elementsCeiling: 160,
      depth: compiled.ok ? compiled.depth : -1,
      depthCeiling: 8,
      cssBytes: snap.css ? snap.css.length : 0,
      hasPaintOrderStroke: Boolean(snap.css && snap.css.includes('paint-order:stroke')),
    };
  }

  bootstrapPayload() {
    return {
      outlineVersion: OUTLINE_VERSION,
      describeVersion: DESCRIBE_VERSION,
      presetId: this.presetId,
      lookMode: this.lookMode,
      layout: this.layout,
      presets: Object.values(PRESETS).map((p) => ({
        id: p.id,
        name: p.name,
        badge: p.badge,
        table: p.table,
        sql: p.sql,
        windowDefault: p.windowDefault,
      })),
      snapshot: this.surface.snapshot(),
      metrics: this.measureMetrics(),
      outlineLog: this.lastStreamLog,
      actionLog: this.lastActionLog,
      describeChars: this.outlineDescription.ok ? this.outlineDescription.text.length : 0,
    };
  }
}
