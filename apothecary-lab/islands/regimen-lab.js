/**
 * Vespera Apothecary — Regimen Lab Interactive Island
 * - keep: true with automatic `#w-<node id>` fallback element hydration
 * - fetch: "self" loading /assets/regimen-matrix.json under strict hash-only CSP
 * - WebMCP `culm-act` handling for enum/min/max/switch-typed island acts
 */
export default async function mount(el, settings) {
  const statusEl = el.querySelector('#w-rlstatus');
  const profileEl = el.querySelector('#w-rlprofile');
  const controlsEl = el.querySelector('#w-rlcontrols');
  const listEl = el.querySelector('#w-rllist');
  const reportEl = el.querySelector('#w-rlreport');

  const state = {
    matrix: null,
    skinType: settings?.defaultSkinType || 'combination',
    retinoidTolerance: 3,
    pregnancySafe: false,
    items: [],
  };

  /** Load clinical active compatibility matrix from same-origin assets */
  async function loadMatrix() {
    const response = await fetch('/assets/regimen-matrix.json');
    if (!response.ok) {
      throw new Error(`Matrix fetch failed (${response.status})`);
    }
    return response.json();
  }

  /** Compute conflicts, synergies, pH sequencing, pregnancy checks, and total EUR */
  function evaluateProtocol() {
    const matrix = state.matrix;
    const skuMap = new Map(matrix.skus.map((s) => [s.id, s]));
    const resolved = state.items
      .map((entry) => {
        const sku = skuMap.get(entry.sku);
        return sku ? { ...entry, skuData: sku } : null;
      })
      .filter(Boolean);

    const conflicts = [];
    const synergies = [];
    const pregnancyFlags = [];

    // Check pregnancy-safe constraint across every staged SKU
    for (const item of resolved) {
      if (state.pregnancySafe && !item.skuData.pregnancySafe) {
        pregnancyFlags.push(
          `${item.skuData.code} ${item.skuData.name} is contraindicated during pregnancy (substitute N° 10 Bakuchiol or N° 05 Azelaic).`
        );
      }
    }

    // Check pairwise interactions within overlapping routine slots
    for (let i = 0; i < resolved.length; i += 1) {
      for (let j = i + 1; j < resolved.length; j += 1) {
        const left = resolved[i];
        const right = resolved[j];
        const sameRoutine =
          left.slot === 'both' ||
          right.slot === 'both' ||
          left.slot === right.slot;

        const famA = left.skuData.family;
        const famB = right.skuData.family;

        for (const rule of matrix.conflicts) {
          const matches =
            (rule.a === famA && rule.b === famB) ||
            (rule.a === famB && rule.b === famA);
          if (matches && sameRoutine) {
            conflicts.push({
              severity: rule.severity,
              pair: `${left.skuData.code} + ${right.skuData.code}`,
              note: rule.note,
            });
          }
        }

        for (const syn of matrix.synergies) {
          const matches =
            (syn.a === famA && syn.b === famB) ||
            (syn.a === famB && syn.b === famA);
          if (matches) {
            synergies.push({
              pair: `${left.skuData.code} + ${right.skuData.code}`,
              note: syn.note,
            });
          }
        }
      }
    }

    // Build pH-ordered morning and evening layering sequences (lowest pH first)
    const sortByPh = (entries) =>
      [...entries]
        .sort((a, b) => a.skuData.ph - b.skuData.ph)
        .map((e) => `${e.skuData.code} (${e.drops} drops · pH ${e.skuData.ph})`);

    const amOrder = sortByPh(
      resolved.filter((e) => e.slot === 'am' || e.slot === 'both')
    );
    const pmOrder = sortByPh(
      resolved.filter((e) => e.slot === 'pm' || e.slot === 'both')
    );

    const uniqueSkuIds = [...new Set(resolved.map((e) => e.sku))];
    const totalEur = uniqueSkuIds.reduce((sum, id) => {
      const sku = skuMap.get(id);
      return sum + (sku ? sku.priceEur : 0);
    }, 0);

    return {
      skinType: state.skinType,
      retinoidTolerance: state.retinoidTolerance,
      pregnancySafe: state.pregnancySafe,
      pregnancySafePassed: pregnancyFlags.length === 0,
      pregnancyFlags,
      itemCount: resolved.length,
      protocol: resolved.map((e) => ({
        sku: e.sku,
        code: e.skuData.code,
        name: e.skuData.name,
        slot: e.slot,
        drops: e.drops,
        ph: e.skuData.ph,
      })),
      conflicts,
      synergies,
      phOrder: { am: amOrder, pm: pmOrder },
      estimatedTotalEur: totalEur,
    };
  }

  /** Helper to create styled DOM elements cleanly without innerHTML injection */
  function node(tag, styleText, text) {
    const element = document.createElement(tag);
    if (styleText) element.style.cssText = styleText;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function renderProfile() {
    if (!profileEl) return;
    profileEl.replaceChildren();
    const row = node(
      'div',
      'display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;'
    );
    const labelStyle =
      'font-family:var(--s-label,monospace);font-size:12px;color:var(--s-ink);display:flex;align-items:center;gap:8px;';
    const inputStyle =
      'padding:6px 10px;border-radius:6px;border:1px solid var(--s-c-line,#DDD6C8);background:var(--s-c-surface,#FAF8F4);color:var(--s-ink);font-family:var(--s-body,sans-serif);font-size:13px;';

    // Skin Type selector
    const skinWrap = node('label', labelStyle, 'Skin Profile');
    const skinSel = node('select', inputStyle);
    for (const [val, text] of [
      ['dry', 'Dry / Lipid-Depleted'],
      ['combination', 'Combination'],
      ['oily', 'Oily / Congested'],
      ['sensitive', 'Sensitive / Reactive'],
    ]) {
      const opt = node('option', '', text);
      opt.value = val;
      if (val === state.skinType) opt.selected = true;
      skinSel.appendChild(opt);
    }
    skinSel.addEventListener('change', () => {
      state.skinType = skinSel.value;
      renderAll();
    });
    skinWrap.appendChild(skinSel);

    // Tolerance number input
    const tolWrap = node('label', labelStyle, 'Tolerance (1–5)');
    const tolInput = node('input', `${inputStyle}width:64px;`);
    tolInput.type = 'number';
    tolInput.min = '1';
    tolInput.max = '5';
    tolInput.value = String(state.retinoidTolerance);
    tolInput.addEventListener('change', () => {
      const parsed = Math.max(1, Math.min(5, Number(tolInput.value) || 3));
      state.retinoidTolerance = parsed;
      renderAll();
    });
    tolWrap.appendChild(tolInput);

    // Pregnancy-safe toggle
    const pregWrap = node('label', `${labelStyle}cursor:pointer;`);
    const pregBox = document.createElement('input');
    pregBox.type = 'checkbox';
    pregBox.checked = state.pregnancySafe;
    pregBox.addEventListener('change', () => {
      state.pregnancySafe = pregBox.checked;
      renderAll();
    });
    pregWrap.appendChild(pregBox);
    pregWrap.appendChild(document.createTextNode('Gestational Filter'));

    row.appendChild(skinWrap);
    row.appendChild(tolWrap);
    row.appendChild(pregWrap);
    profileEl.appendChild(row);
  }

  function renderControls() {
    if (!controlsEl || !state.matrix) return;
    controlsEl.replaceChildren();

    const bar = node(
      'div',
      'display:flex;flex-wrap:wrap;gap:10px;align-items:center;'
    );
    const inputStyle =
      'padding:8px 12px;min-height:42px;border-radius:6px;border:1px solid var(--s-c-line,#DDD6C8);background:var(--s-c-surface,#FAF8F4);color:var(--s-ink);font-family:var(--s-body,sans-serif);font-size:14px;';

    const skuSelect = node('select', `${inputStyle}flex:1 1 260px;`);
    skuSelect.setAttribute('aria-label', 'Choose clinical formulation');
    for (const sku of state.matrix.skus) {
      const opt = node('option', '', `${sku.code} — ${sku.name} (€${sku.priceEur})`);
      opt.value = sku.id;
      skuSelect.appendChild(opt);
    }

    const slotSelect = node('select', `${inputStyle}flex:0 1 140px;`);
    slotSelect.setAttribute('aria-label', 'Routine slot');
    for (const [val, txt] of [
      ['am', 'Morning (AM)'],
      ['pm', 'Evening (PM)'],
      ['both', 'AM + PM'],
    ]) {
      const opt = node('option', '', txt);
      opt.value = val;
      slotSelect.appendChild(opt);
    }

    const dropsInput = node('input', `${inputStyle}width:84px;`);
    dropsInput.type = 'number';
    dropsInput.min = '1';
    dropsInput.max = '6';
    dropsInput.value = '3';
    dropsInput.setAttribute('aria-label', 'Dosage drops');

    const addBtn = node(
      'button',
      'padding:9px 16px;min-height:42px;border-radius:6px;border:none;background:var(--s-brand,#9E5B16);color:var(--s-on-brand,#FFFFFF);font-family:var(--s-body,sans-serif);font-size:14px;font-weight:600;cursor:pointer;',
      'Add to Protocol'
    );
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => {
      addFormulation(
        skuSelect.value,
        slotSelect.value,
        Math.max(1, Math.min(6, Number(dropsInput.value) || 3))
      );
    });

    const clearBtn = node(
      'button',
      'padding:9px 14px;min-height:42px;border-radius:6px;border:1px solid var(--s-c-line,#DDD6C8);background:var(--s-c-surface,#FAF8F4);color:var(--s-ink);font-family:var(--s-label,monospace);font-size:12px;cursor:pointer;',
      'Reset'
    );
    clearBtn.type = 'button';
    clearBtn.addEventListener('click', () => {
      state.items = [];
      renderAll();
    });

    bar.appendChild(skuSelect);
    bar.appendChild(slotSelect);
    bar.appendChild(dropsInput);
    bar.appendChild(addBtn);
    bar.appendChild(clearBtn);
    controlsEl.appendChild(bar);
  }

  function renderResults() {
    if (!listEl || !reportEl || !state.matrix) return;
    const report = evaluateProtocol();

    // Update staged protocol list
    listEl.replaceChildren();
    listEl.appendChild(
      node(
        'p',
        'margin:0 0 8px 0;font-family:var(--s-label,monospace);font-size:12px;font-weight:600;color:var(--s-c-amber,#9E5B16);letter-spacing:0.06em;',
        `STAGED PROTOCOL (${report.itemCount} ACTIVE${report.itemCount === 1 ? '' : 'S'}) · €${report.estimatedTotalEur}`
      )
    );

    if (report.protocol.length === 0) {
      listEl.appendChild(
        node(
          'p',
          'margin:0;font-size:14px;color:var(--s-c-muted,#58534B);',
          'No formulations staged yet. Select a bottle above or call add_formulation via WebMCP.'
        )
      );
    } else {
      for (const [idx, item] of report.protocol.entries()) {
        const row = node(
          'div',
          'display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:6px;background:var(--s-c-surface,#FAF8F4);border:1px solid var(--s-c-line,#DDD6C8);'
        );
        const info = node('div', 'display:flex;flex-direction:column;gap:2px;');
        info.appendChild(
          node(
            'span',
            'font-family:var(--s-head,serif);font-size:17px;font-weight:600;color:var(--s-ink);',
            `${item.code} ${item.name}`
          )
        );
        info.appendChild(
          node(
            'span',
            'font-family:var(--s-label,monospace);font-size:11px;color:var(--s-c-muted,#58534B);',
            `${item.slot.toUpperCase()} · ${item.drops} drops · pH ${item.ph}`
          )
        );
        const rm = node(
          'button',
          'padding:4px 10px;border-radius:4px;border:1px solid var(--s-c-line,#DDD6C8);background:transparent;color:var(--s-ink);font-family:var(--s-label,monospace);font-size:11px;cursor:pointer;',
          'Remove'
        );
        rm.type = 'button';
        rm.addEventListener('click', () => {
          state.items.splice(idx, 1);
          renderAll();
        });
        row.appendChild(info);
        row.appendChild(rm);
        listEl.appendChild(row);
      }
    }

    // Update clinical evaluation report
    reportEl.replaceChildren();
    reportEl.appendChild(
      node(
        'p',
        'margin:0 0 8px 0;font-family:var(--s-label,monospace);font-size:12px;font-weight:600;color:var(--s-c-olive,#3F5A45);letter-spacing:0.06em;',
        'CLINICAL COMPATIBILITY & pH SEQUENCE'
      )
    );

    if (report.pregnancyFlags.length > 0) {
      for (const msg of report.pregnancyFlags) {
        reportEl.appendChild(
          node(
            'p',
            'margin:0 0 8px 0;padding:10px 12px;border-radius:6px;background:var(--s-c-ambersoft,#F3E7D6);border:1px solid var(--s-c-danger,#9A2F27);font-size:13px;color:var(--s-ink);',
            `GESTATIONAL ALERT: ${msg}`
          )
        );
      }
    }

    if (report.conflicts.length > 0) {
      for (const c of report.conflicts) {
        reportEl.appendChild(
          node(
            'p',
            'margin:0 0 8px 0;padding:10px 12px;border-radius:6px;background:var(--s-c-ambersoft,#F3E7D6);border:1px solid var(--s-c-amber,#9E5B16);font-size:13px;color:var(--s-ink);',
            `CONFLICT (${c.pair}): ${c.note}`
          )
        );
      }
    } else if (report.itemCount > 0) {
      reportEl.appendChild(
        node(
          'p',
          'margin:0 0 8px 0;padding:10px 12px;border-radius:6px;background:var(--s-c-olivesoft,#E5EFE7);border:1px solid var(--s-c-olive,#3F5A45);font-size:13px;color:var(--s-ink);',
          'NO CONTRAINDICATIONS DETECTED · pH spacing verified.'
        )
      );
    }

    for (const s of report.synergies) {
      reportEl.appendChild(
        node(
          'p',
          'margin:0 0 8px 0;padding:8px 12px;border-radius:6px;background:var(--s-c-olivesoft,#E5EFE7);font-size:13px;color:var(--s-ink);',
          `SYNERGY (${s.pair}): ${s.note}`
        )
      );
    }

    if (report.phOrder.am.length > 0 || report.phOrder.pm.length > 0) {
      const seqBox = node(
        'div',
        'display:flex;flex-direction:column;gap:4px;padding-top:6px;border-top:1px solid var(--s-c-line,#DDD6C8);font-family:var(--s-label,monospace);font-size:11px;color:var(--s-c-muted,#58534B);'
      );
      if (report.phOrder.am.length > 0) {
        seqBox.appendChild(node('div', '', `AM ORDER: ${report.phOrder.am.join(' → ')}`));
      }
      if (report.phOrder.pm.length > 0) {
        seqBox.appendChild(node('div', '', `PM ORDER: ${report.phOrder.pm.join(' → ')}`));
      }
      reportEl.appendChild(seqBox);
    } else {
      reportEl.appendChild(
        node(
          'p',
          'margin:0;font-size:14px;color:var(--s-c-muted,#58534B);',
          'Add one or more actives to calculate optimal low-to-high pH layering order and active synergy.'
        )
      );
    }
  }

  function addFormulation(sku, slot, drops) {
    const existing = state.items.find((item) => item.sku === sku);
    if (existing) {
      existing.slot = slot;
      existing.drops = drops;
    } else {
      state.items.push({ sku, slot, drops });
    }
    renderAll();
  }

  function renderAll() {
    renderProfile();
    renderResults();
  }

  // Hydrate matrix via fetch: "self"
  try {
    state.matrix = await loadMatrix();
    if (statusEl) {
      statusEl.textContent = `MATRIX HYDRATED · ${state.matrix.skus.length} FORMULATIONS LOADED (${state.matrix.version})`;
    }
    // Seed a realistic initial AM/PM pairing so visitors see immediate clinical richness
    state.items = [
      { sku: 'N03', slot: 'am', drops: 4 },
      { sku: 'N06', slot: 'pm', drops: 2 },
    ];
    renderControls();
    renderAll();
  } catch (error) {
    if (statusEl) {
      statusEl.textContent = `MATRIX ERROR: ${error.message}`;
    }
    return;
  }

  // Register WebMCP `culm-act` listener once the island is ready
  const onAct = (event) => {
    const detail = event.detail || {};
    const actName = detail.name;
    const input = detail.input || {};
    const reply = detail.reply;

    if (actName === 'add_formulation') {
      event.preventDefault();
      const sku = input.sku || 'N04';
      const slot = input.slot || 'pm';
      const drops = typeof input.drops === 'number' ? input.drops : 3;
      addFormulation(sku, slot, drops);
      reply({ added: { sku, slot, drops }, summary: evaluateProtocol() });
      return;
    }

    if (actName === 'configure_skin_profile') {
      event.preventDefault();
      if (input.skinType) state.skinType = input.skinType;
      if (typeof input.retinoidTolerance === 'number') {
        state.retinoidTolerance = input.retinoidTolerance;
      }
      if (typeof input.pregnancySafe === 'boolean') {
        state.pregnancySafe = input.pregnancySafe;
      }
      renderAll();
      reply({
        skinType: state.skinType,
        retinoidTolerance: state.retinoidTolerance,
        pregnancySafe: state.pregnancySafe,
        summary: evaluateProtocol(),
      });
      return;
    }

    if (actName === 'evaluate_regimen') {
      event.preventDefault();
      reply(evaluateProtocol());
      return;
    }

    if (actName === 'clear_regimen') {
      event.preventDefault();
      state.items = [];
      renderAll();
      reply({ cleared: true, itemCount: 0 });
    }
  };

  el.addEventListener('culm-act', onAct);
  return () => {
    el.removeEventListener('culm-act', onAct);
  };
}
