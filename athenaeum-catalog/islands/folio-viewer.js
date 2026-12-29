/**
 * Athenaeum Public Library — Rare Manuscript Folio Viewer Island
 * - keep: true with automatic `#w-<node id>` fallback hydration
 * - fetch: "self" reading /assets/manuscripts.json under strict hash-only CSP
 * - WebMCP `culm-act` handling with select enum, number min/max, and switch inputs
 * - Live HTML `inert` subtree toggling on `#w-fvvault`, which also takes its tool away
 */
export default async function mount(el, settings) {
  const statusEl = el.querySelector('#w-fvstatus');
  const controlsEl = el.querySelector('#w-fvcontrols');
  const stageEl = el.querySelector('#w-fvstage');
  const notesEl = el.querySelector('#w-fvnotes');
  const vaultEl = el.querySelector('#w-fvvault');
  const vaultStatusEl = el.querySelector('#w-fvvaultstatus');

  const state = {
    catalog: null,
    codexId: settings?.defaultCodex || 'horae-1472',
    folio: 14,
    lighting: settings?.defaultLighting || 'daylight',
    vaultSealed: false,
  };

  function make(tag, css, text) {
    const node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function currentCodex() {
    if (!state.catalog) return null;
    return (
      state.catalog.codices.find((c) => c.id === state.codexId) ||
      state.catalog.codices[0]
    );
  }

  function activeHighlight(codex) {
    const exact = codex.highlights[String(state.folio)];
    if (exact) return exact;
    const keys = Object.keys(codex.highlights)
      .map(Number)
      .sort((a, b) => Math.abs(a - state.folio) - Math.abs(b - state.folio));
    const nearest = keys[0];
    return `Folio ${state.folio}r — continuous text leaf (nearest cataloged miniature at fol. ${nearest}r: ${codex.highlights[String(nearest)]})`;
  }

  function applyVaultSeal() {
    if (vaultEl) {
      vaultEl.inert = state.vaultSealed;
      vaultEl.style.opacity = state.vaultSealed ? '0.52' : '1';
    }
    if (vaultStatusEl) {
      vaultStatusEl.textContent = state.vaultSealed
        ? 'VAULT SEALED (inert="true") — Tools inside vault are excluded from WebMCP'
        : 'VAULT UNSEALED (active) — Request White Gloves tool is available';
    }
    el.dataset.vaultSealed = String(state.vaultSealed);
  }

  function renderControls() {
    if (!controlsEl || !state.catalog) return;
    controlsEl.replaceChildren();

    const row = make(
      'div',
      'display:flex;flex-wrap:wrap;gap:12px;align-items:center;'
    );
    const inputCss =
      'padding:8px 12px;min-height:44px;border-radius:6px;border:1px solid var(--s-c-line,#ddd4c1);background:var(--s-c-paper,#fdfbf6);color:var(--s-ink);font-family:var(--s-body,sans-serif);font-size:14px;';
    const labelCss =
      'display:flex;flex-direction:column;gap:4px;font-family:var(--s-label,monospace);font-size:11px;letter-spacing:0.06em;text-transform:uppercase;color:var(--s-c-muted,#534f46);';

    // Codex selector
    const codexWrap = make('label', `${labelCss}flex:1 1 240px;`, 'Codex');
    const codexSel = make('select', inputCss);
    for (const c of state.catalog.codices) {
      const opt = make('option', '', `${c.shelfmark} — ${c.title}`);
      opt.value = c.id;
      if (c.id === state.codexId) opt.selected = true;
      codexSel.appendChild(opt);
    }
    codexSel.addEventListener('change', () => {
      state.codexId = codexSel.value;
      const c = currentCodex();
      if (c && state.folio > c.folios) state.folio = 1;
      renderAll();
    });
    codexWrap.appendChild(codexSel);

    // Folio number
    const codex = currentCodex();
    const folioWrap = make('label', `${labelCss}width:110px;`, `Folio (1-${codex.folios})`);
    const folioIn = make('input', inputCss);
    folioIn.type = 'number';
    folioIn.min = '1';
    folioIn.max = String(codex.folios);
    folioIn.value = String(state.folio);
    folioIn.addEventListener('change', () => {
      const n = Math.max(1, Math.min(codex.folios, Math.round(Number(folioIn.value) || 1)));
      state.folio = n;
      renderAll();
    });
    folioWrap.appendChild(folioIn);

    // Lighting selector
    const lightWrap = make('label', `${labelCss}flex:0 1 210px;`, 'Lamp Spectrum');
    const lightSel = make('select', inputCss);
    for (const [key, cfg] of Object.entries(state.catalog.lightingModes)) {
      const opt = make('option', '', cfg.label);
      opt.value = key;
      if (key === state.lighting) opt.selected = true;
      lightSel.appendChild(opt);
    }
    lightSel.addEventListener('change', () => {
      state.lighting = lightSel.value;
      renderAll();
    });
    lightWrap.appendChild(lightSel);

    // Vault seal button
    const sealBtn = make(
      'button',
      'padding:10px 16px;min-height:44px;margin-top:16px;border-radius:6px;border:1px solid var(--s-brand,#1c4532);background:var(--s-brand,#1c4532);color:var(--s-c-onbrand,#f8f5ec);font-family:var(--s-label,monospace);font-size:11px;font-weight:600;cursor:pointer;',
      state.vaultSealed ? 'Unseal Vault' : 'Seal Vault (inert)'
    );
    sealBtn.type = 'button';
    sealBtn.addEventListener('click', () => {
      state.vaultSealed = !state.vaultSealed;
      renderAll();
    });

    row.appendChild(codexWrap);
    row.appendChild(folioWrap);
    row.appendChild(lightWrap);
    row.appendChild(sealBtn);
    controlsEl.appendChild(row);
  }

  function renderStage() {
    if (!stageEl || !state.catalog) return;
    const codex = currentCodex();
    const lamp = state.catalog.lightingModes[state.lighting] || state.catalog.lightingModes.daylight;

    const paletteMap = {
      daylight: { bg: '#183829', leaf: '#f8f3e4', ink: '#1a1917', rim: '#9a7b2c' },
      raking: { bg: '#262018', leaf: '#efe5ce', ink: '#2c2216', rim: '#c79e47' },
      ultraviolet: { bg: '#16142a', leaf: '#232044', ink: '#d6e3ff', rim: '#8fa6ff' },
      multispectral: { bg: '#112529', leaf: '#1b353a', ink: '#e7f6d5', rim: '#79c89c' },
    };
    const pal = paletteMap[state.lighting] || paletteMap.daylight;

    stageEl.replaceChildren();
    const frame = make(
      'div',
      `padding:20px;border-radius:8px;background:${pal.bg};border:1px solid ${pal.rim};display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;`
    );

    const verso = make(
      'div',
      `padding:18px;border-radius:4px;background:${pal.leaf};color:${pal.ink};border:1px solid ${pal.rim};display:flex;flex-direction:column;gap:8px;`
    );
    verso.appendChild(
      make(
        'div',
        `font-family:var(--s-label,monospace);font-size:11px;letter-spacing:0.1em;opacity:0.8;`,
        `${codex.shelfmark} · FOL. ${state.folio}v`
      )
    );
    verso.appendChild(
      make(
        'div',
        `font-family:var(--s-head,Georgia,serif);font-size:21px;font-weight:600;line-height:1.2;`,
        codex.title
      )
    );
    verso.appendChild(
      make(
        'div',
        `font-family:var(--s-body,sans-serif);font-size:14px;line-height:1.5;opacity:0.9;`,
        activeHighlight(codex)
      )
    );

    const recto = make(
      'div',
      `padding:18px;border-radius:4px;background:${pal.leaf};color:${pal.ink};border:1px solid ${pal.rim};display:flex;flex-direction:column;gap:8px;`
    );
    recto.appendChild(
      make(
        'div',
        `font-family:var(--s-label,monospace);font-size:11px;letter-spacing:0.1em;opacity:0.8;`,
        `ILLUMINATION · ${lamp.label.toUpperCase()}`
      )
    );
    recto.appendChild(
      make(
        'div',
        `font-family:var(--s-body,sans-serif);font-size:13px;line-height:1.5;`,
        `Support: ${codex.support}`
      )
    );
    recto.appendChild(
      make(
        'div',
        `font-family:var(--s-body,sans-serif);font-size:13px;line-height:1.5;`,
        `Watermark: ${codex.watermark}`
      )
    );
    recto.appendChild(
      make(
        'div',
        `font-family:var(--s-body,sans-serif);font-size:13px;line-height:1.5;`,
        `Pigments: ${codex.pigments}`
      )
    );

    frame.appendChild(verso);
    frame.appendChild(recto);
    stageEl.appendChild(frame);
  }

  function renderNotes() {
    if (!notesEl || !state.catalog) return;
    const codex = currentCodex();
    const lamp = state.catalog.lightingModes[state.lighting] || state.catalog.lightingModes.daylight;
    notesEl.textContent = `${codex.shelfmark} (${codex.date}) · Folio ${state.folio} of ${codex.folios} · ${lamp.lux} · ${lamp.note}`;
  }

  function renderAll() {
    if (statusEl && state.catalog) {
      const codex = currentCodex();
      statusEl.textContent = `CRADLE ONLINE · ${codex.shelfmark} · FOL. ${state.folio}r · ${state.lighting.toUpperCase()}`;
    }
    renderControls();
    renderStage();
    renderNotes();
    applyVaultSeal();
  }

  function telemetry() {
    const codex = currentCodex();
    const lamp = state.catalog.lightingModes[state.lighting] || state.catalog.lightingModes.daylight;
    return {
      ok: true,
      codex: codex.id,
      shelfmark: codex.shelfmark,
      title: codex.title,
      date: codex.date,
      folio: state.folio,
      totalFolios: codex.folios,
      lighting: state.lighting,
      lux: lamp.lux,
      support: codex.support,
      watermark: codex.watermark,
      pigments: codex.pigments,
      highlight: activeHighlight(codex),
      vaultSealed: state.vaultSealed,
    };
  }

  // Register WebMCP island acts handler
  el.addEventListener('culm-act', (ev) => {
    const { name, input, reply } = ev.detail || {};
    if (typeof reply !== 'function') return;
    if (!state.catalog) {
      ev.preventDefault();
      reply({ ok: false, reason: 'catalog-not-loaded' });
      return;
    }

    if (name === 'select_folio') {
      ev.preventDefault();
      const target = state.catalog.codices.find((c) => c.id === input?.codex);
      if (!target) {
        reply({ ok: false, reason: 'unknown-codex' });
        return;
      }
      const f = Number(input?.folio);
      if (!Number.isFinite(f) || f < 1 || f > target.folios) {
        reply({ ok: false, reason: 'folio-out-of-range', maxFolio: target.folios });
        return;
      }
      state.codexId = target.id;
      state.folio = Math.round(f);
      renderAll();
      reply(telemetry());
      return;
    }

    if (name === 'set_lighting_mode') {
      ev.preventDefault();
      if (!state.catalog.lightingModes[input?.mode]) {
        reply({ ok: false, reason: 'unknown-lighting-mode' });
        return;
      }
      state.lighting = input.mode;
      renderAll();
      reply(telemetry());
      return;
    }

    if (name === 'inspect_watermark') {
      ev.preventDefault();
      reply(telemetry());
      return;
    }

    if (name === 'set_vault_seal') {
      ev.preventDefault();
      state.vaultSealed = Boolean(input?.sealed);
      renderAll();
      reply({
        ok: true,
        vaultSealed: state.vaultSealed,
        inertApplied: Boolean(vaultEl?.inert),
      });
    }
  });

  try {
    const res = await fetch('/assets/manuscripts.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.catalog = await res.json();
    el.dataset.ready = 'true';
    renderAll();
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = `Cradle catalog unavailable (${err.message})`;
    }
  }
}
