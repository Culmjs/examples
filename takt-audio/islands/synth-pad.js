/*! TAKT-8 WebAudio Patch Audition Engine — TAKT Instruments Stockholm */

/**
 * TAKT-8 polyphonic analog-modeled WebAudio synthesizer island.
 * Progressively enhances server-rendered fallback nodes via `keep: true`
 * (`#w-<node id>` hooks) and fetches factory presets via `fetch: "self"`.
 */

const NOTES = 'C,C#,D,D#,E,F,F#,G,G#,A,A#,B'.split(',');
const KEYS = [
  [60, 'C4', 'a', 0], [61, 'C#', 'w', 1], [62, 'D4', 's', 0], [63, 'D#', 'e', 1],
  [64, 'E4', 'd', 0], [65, 'F4', 'f', 0], [66, 'F#', 't', 1], [67, 'G4', 'g', 0],
  [68, 'G#', 'y', 1], [69, 'A4', 'h', 0], [70, 'A#', 'u', 1], [71, 'B4', 'j', 0],
  [72, 'C5', 'k', 0]
];
const KEY_MAP = new Map(KEYS.map(k => [k[2], k[0]]));

const SLIDERS = [
  ['cutoff', 'VCF CUTOFF', 120, 8000, 10, v => Math.round(v) + ' Hz'],
  ['resonance', 'RESONANCE Q', 0.5, 16, 0.1, v => Number(v).toFixed(1)],
  ['detune', 'VCO DETUNE', 0, 40, 1, v => '±' + Math.round(v) + ' ct'],
  ['attack', 'ENV ATTACK', 0.004, 0.8, 0.004, v => Math.round(v * 1000) + ' ms'],
  ['release', 'ENV RELEASE', 0.04, 1.8, 0.02, v => Math.round(v * 1000) + ' ms'],
  ['gain', 'MASTER OUT', 0.05, 0.8, 0.01, v => Math.round(v * 100) + '%']
];

const LINE = 'var(--s-c-hairline,#C3C2BA)';
const PANEL = 'var(--s-c-panel,#F2F1ED)';
const WELL = 'var(--s-c-well,#DCDBD5)';
const INK = 'var(--s-ink,#1B1C1E)';
const MONO = 'var(--s-label,monospace)';
const BTN = `border:1px solid ${LINE};border-radius:4px;font:600 12px/1.2 ${MONO};letter-spacing:.05em;cursor:pointer;min-height:44px;padding:8px 12px;`;

const m2f = m => 440 * Math.pow(2, (m - 69) / 12);
const m2n = m => NOTES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function mk(tag, css, text) {
  const n = document.createElement(tag);
  if (css) n.style.cssText = css;
  if (text !== undefined) n.textContent = text;
  return n;
}

export default async function mount(el, settings = {}) {
  const bankUrl = typeof settings.bankUrl === 'string' && settings.bankUrl.startsWith('/')
    ? settings.bankUrl : '/assets/patches.json';

  // Bind to `keep: true` fallback DOM elements via `#w-<node id>`.
  const q = id => el.querySelector('#w-' + id);
  const statusEl = q('synthstatus');
  const bankEl = q('patchbank');
  const scopeEl = q('scopewell');
  const deckEl = q('paramdeck');
  const keybedEl = q('keybed');
  const oled = {
    patch: q('rpatch'),
    osc: q('rosc'),
    cut: q('rcut'),
    res: q('rres'),
    det: q('rdet'),
    note: q('rnote')
  };
  const setStatus = txt => { if (statusEl) statusEl.textContent = txt; };

  setStatus('FETCHING FACTORY PATCH BANK...');

  // Fetch self-hosted factory patch definitions (authorized by `fetch: "self"`).
  let bank;
  try {
    const res = await fetch(bankUrl, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    bank = await res.json();
  } catch (err) {
    return setStatus('BANK FETCH FAILED: ' + (err?.message || err));
  }

  const patches = Array.isArray(bank.patches) ? bank.patches : [];
  if (!patches.length) return setStatus('NO PATCHES IN BANK');

  let active = patches.find(p => p.id === settings.initialPatch) || patches[0];
  let prm = { ...active, gain: 0.42 };
  let oct = 0, lastNote = 'READY';
  let ac = null, master = null, analyser = null;
  let arpId = null, arpIdx = 0, hold = false, raf = 0, dead = false;
  const voices = new Map();

  // Lazily create WebAudio AudioContext on first user gesture.
  function bootAudio() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = prm.gain;
      analyser = ac.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.78;
      master.connect(analyser);
      analyser.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }

  function noteOn(midi) {
    const ctx = bootAudio();
    if (!ctx) return;
    if (voices.has(midi)) noteOff(midi, true);

    const t = ctx.currentTime, hz = m2f(midi);
    const set = (p, v) => p.setValueAtTime(v, t);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), sub = ctx.createOscillator(), lfo = ctx.createOscillator();
    const subG = ctx.createGain(), mix = ctx.createGain(), vcf = ctx.createBiquadFilter(), vca = ctx.createGain(), lfoG = ctx.createGain();

    o1.type = prm.osc1 || 'sawtooth';
    o2.type = prm.osc2 || 'sawtooth';
    sub.type = 'sine';
    set(o1.frequency, hz); set(o2.frequency, hz); set(sub.frequency, hz / 2);
    set(o1.detune, -prm.detune); set(o2.detune, prm.detune);
    set(subG.gain, prm.subOctave ?? 0.25); set(mix.gain, 0.45);

    const cut = clamp(prm.cutoff, 80, 12000), peak = Math.min(16000, cut + (prm.envDepth || 1200));
    const atk = Math.max(0.004, prm.attack), dec = Math.max(0.02, prm.decay), sus = clamp(prm.sustain, 0.05, 1);

    vcf.type = 'lowpass';
    set(vcf.Q, clamp(prm.resonance, 0.5, 18));
    set(vcf.frequency, cut);
    vcf.frequency.linearRampToValueAtTime(peak, t + atk);
    vcf.frequency.exponentialRampToValueAtTime(Math.max(60, cut + (peak - cut) * sus), t + atk + dec);

    set(lfo.frequency, prm.lfoRate || 3.5);
    set(lfoG.gain, prm.lfoDepth || 60);
    lfo.connect(lfoG); lfoG.connect(vcf.frequency);

    set(vca.gain, 0.0001);
    vca.gain.linearRampToValueAtTime(0.85, t + atk);
    vca.gain.exponentialRampToValueAtTime(Math.max(0.001, sus * 0.85), t + atk + dec);

    o1.connect(mix); o2.connect(mix); sub.connect(subG); subG.connect(mix);
    mix.connect(vcf); vcf.connect(vca); vca.connect(master);
    [o1, o2, sub, lfo].forEach(o => o.start(t));

    voices.set(midi, { oscs: [o1, o2, sub, lfo], vcf, vca, o1, o2 });
    lastNote = m2n(midi) + ' · ' + Math.round(hz) + ' HZ';
    paintKey(midi - oct * 12, true);
    updateOled();
  }

  function noteOff(midi, fast) {
    const v = voices.get(midi);
    if (!v || !ac) return;
    voices.delete(midi);
    paintKey(midi - oct * 12, false);
    const t = ac.currentTime, rel = fast ? 0.02 : Math.max(0.03, prm.release);
    v.vca.gain.cancelScheduledValues(t);
    v.vca.gain.setValueAtTime(Math.max(0.0001, v.vca.gain.value), t);
    v.vca.gain.exponentialRampToValueAtTime(0.0001, t + rel);
    v.oscs.forEach(o => { try { o.stop(t + rel + 0.03); } catch {} });
    updateOled();
  }

  const releaseAll = fast => { for (const m of [...voices.keys()]) noteOff(m, fast); };
  function stopArp() { if (arpId) { clearInterval(arpId); arpId = null; } syncTransport(); }

  function toggleArp() {
    if (arpId) { stopArp(); releaseAll(false); return setStatus(active.id + ' ' + active.name + ' · ARP STOPPED'); }
    bootAudio();
    const seq = active.arp?.length ? active.arp : [60, 64, 67, 72];
    const ms = Math.round(30000 / (active.bpm || 116));
    arpIdx = 0;
    const tick = () => {
      const m = seq[arpIdx++ % seq.length] + oct * 12;
      noteOn(m);
      setTimeout(() => { if (!hold) noteOff(m, false); }, Math.max(80, Math.round(ms * 0.72)));
    };
    tick();
    arpId = setInterval(tick, ms);
    syncTransport();
    setStatus(active.id + ' ' + active.name + ' · ARP ' + (active.bpm || 116) + ' BPM');
  }

  function toggleHold() {
    if (hold) { hold = false; releaseAll(false); syncTransport(); return setStatus(active.id + ' ' + active.name + ' · CHORD OFF'); }
    stopArp(); bootAudio(); hold = true;
    const r = 60 + oct * 12;
    [r, r + 4, r + 7, r + 11].forEach(noteOn);
    syncTransport();
    setStatus(active.id + ' ' + active.name + ' · POLY CHORD HELD');
  }

  // Update server-rendered OLED readout nodes in place via `#w-r*`.
  function updateOled() {
    if (oled.patch) oled.patch.textContent = active.id + ' ' + active.name;
    if (oled.osc) oled.osc.textContent = (prm.osc1 || 'saw').slice(0, 3).toUpperCase() + ' + ' + (prm.osc2 || 'saw').slice(0, 3).toUpperCase();
    if (oled.cut) oled.cut.textContent = Math.round(prm.cutoff) + ' HZ';
    if (oled.res) oled.res.textContent = 'Q ' + Number(prm.resonance).toFixed(1);
    if (oled.det) oled.det.textContent = '±' + Math.round(prm.detune) + ' CT · ' + voices.size + '/8V';
    if (oled.note) oled.note.textContent = lastNote;
  }

  function pushParams() {
    if (master && ac) master.gain.setTargetAtTime(prm.gain, ac.currentTime, 0.02);
    if (ac) {
      const t = ac.currentTime;
      for (const v of voices.values()) {
        v.vcf.frequency.setTargetAtTime(prm.cutoff, t, 0.025);
        v.vcf.Q.setTargetAtTime(prm.resonance, t, 0.025);
        v.o1.detune.setTargetAtTime(-prm.detune, t, 0.02);
        v.o2.detune.setTargetAtTime(prm.detune, t, 0.02);
      }
    }
    updateOled();
  }

  // ---- Factory Patch Bank Buttons (#w-patchbank) ----
  const patchBtns = new Map(), sliderMap = new Map();
  function selectPatch(p) {
    active = p;
    prm = { ...p, gain: prm.gain };
    for (const [id, b] of patchBtns) {
      const on = id === p.id;
      b.setAttribute('aria-pressed', String(on));
      b.style.background = on ? '#FF4D00' : PANEL;
      b.style.color = on ? '#111214' : INK;
      b.style.borderColor = on ? '#FF4D00' : LINE;
    }
    for (const [k, s] of sliderMap) { s.inp.value = prm[k]; s.val.textContent = s.fmt(prm[k]); }
    pushParams();
    setStatus(p.id + ' ' + p.name + ' · ' + p.notes);
  }

  if (bankEl) {
    bankEl.textContent = '';
    for (const p of patches) {
      const b = mk('button', BTN + `display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;min-height:50px;background:${PANEL};color:${INK};`);
      b.type = 'button';
      b.append(mk('span', 'font-size:10px;opacity:.75;letter-spacing:.08em;', p.id + ' · ' + p.category), mk('span', '', p.name));
      b.onclick = () => {
        selectPatch(p);
        if (ac && !arpId && !hold) { const m = 60 + oct * 12; noteOn(m); setTimeout(() => noteOff(m, false), 220); }
      };
      patchBtns.set(p.id, b);
      bankEl.appendChild(b);
    }
  }

  // ---- Transport & Parameter Sliders (#w-paramdeck) ----
  let arpBtn = null, holdBtn = null;
  function syncTransport() {
    if (arpBtn) {
      arpBtn.setAttribute('aria-pressed', String(!!arpId));
      arpBtn.style.background = arpId ? '#FF4D00' : '#1B1C1E';
      arpBtn.style.color = arpId ? '#111214' : '#ECEBE6';
      arpBtn.textContent = arpId ? 'STOP ARP' : 'AUDITION ARP';
    }
    if (holdBtn) {
      holdBtn.setAttribute('aria-pressed', String(hold));
      holdBtn.style.background = hold ? '#FF4D00' : WELL;
      holdBtn.style.color = hold ? '#111214' : INK;
      holdBtn.textContent = hold ? 'RELEASE CHORD' : 'HOLD CHORD';
    }
  }

  if (deckEl) {
    deckEl.textContent = '';
    const bar = mk('div', 'display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;');
    const addBtn = (txt, bg, fg, fn) => {
      const b = mk('button', BTN + `background:${bg};color:${fg};`, txt);
      b.type = 'button'; b.onclick = fn; return b;
    };
    arpBtn = addBtn('AUDITION ARP', '#1B1C1E', '#ECEBE6', toggleArp);
    holdBtn = addBtn('HOLD CHORD', WELL, INK, toggleHold);
    bar.append(
      arpBtn, holdBtn,
      addBtn('ALL OFF', PANEL, INK, () => { stopArp(); hold = false; syncTransport(); releaseAll(true); setStatus(active.id + ' · SILENCED'); }),
      addBtn('OCT -', PANEL, INK, () => { oct = Math.max(-2, oct - 1); setStatus('OCTAVE: ' + oct); }),
      addBtn('OCT +', PANEL, INK, () => { oct = Math.min(2, oct + 1); setStatus('OCTAVE: +' + oct); })
    );

    const grid = mk('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:10px;');
    for (const [key, label, min, max, step, fmt] of SLIDERS) {
      const w = mk('label', `display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:1px solid ${LINE};border-radius:4px;background:${PANEL};font-family:${MONO};`);
      const h = mk('div', 'display:flex;justify-content:space-between;font-size:11px;letter-spacing:.05em;');
      const val = mk('span', 'font-weight:600;color:var(--s-c-signal-ink,#B83600);', fmt(prm[key]));
      h.append(mk('span', 'color:var(--s-c-legend,#4E5055);', label), val);
      const inp = document.createElement('input');
      Object.assign(inp, { type: 'range', min, max, step, value: prm[key] });
      inp.style.cssText = 'width:100%;accent-color:#FF4D00;';
      inp.oninput = () => { prm[key] = parseFloat(inp.value); val.textContent = fmt(prm[key]); pushParams(); };
      w.append(h, inp);
      grid.appendChild(w);
      sliderMap.set(key, { inp, val, fmt });
    }
    deckEl.append(bar, grid);
  }

  // ---- Playable 13-Key Tactile Keybed (#w-keybed) ----
  const keyBtns = new Map();
  function paintKey(m, on) {
    const k = keyBtns.get(m);
    if (!k) return;
    k.b.style.background = on ? '#FF4D00' : (k.s ? '#1B1C1E' : '#F6F5F0');
    k.b.style.color = on ? '#111214' : (k.s ? '#ECEBE6' : '#1B1C1E');
  }

  if (keybedEl) {
    keybedEl.textContent = '';
    keybedEl.style.cssText = 'display:grid;grid-template-columns:repeat(13,minmax(0,1fr));gap:4px;width:100%;';
    for (const [m, lbl, ch, sharp] of KEYS) {
      const b = mk('button',
        `display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:8px 2px;border:1px solid ${LINE};border-radius:3px;font:600 10px/1 ${MONO};cursor:pointer;touch-action:none;user-select:none;min-height:` +
        (sharp ? '74px;background:#1B1C1E;color:#ECEBE6;' : '92px;background:#F6F5F0;color:#1B1C1E;')
      );
      b.type = 'button'; b.setAttribute('aria-label', 'Play ' + lbl);
      b.append(mk('span', 'opacity:.65;', ch.toUpperCase()), mk('span', '', lbl));
      b.onpointerdown = e => { e.preventDefault(); noteOn(m + oct * 12); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (!hold) noteOff(m + oct * 12, false); };
      keyBtns.set(m, { b, s: sharp });
      keybedEl.appendChild(b);
    }
  }

  // ---- Live Oscilloscope Canvas (#w-scopewell) ----
  let cv = null, g = null;
  if (scopeEl) {
    scopeEl.textContent = '';
    cv = document.createElement('canvas');
    cv.width = 640; cv.height = 148;
    cv.style.cssText = 'width:100%;height:148px;display:block;border-radius:3px;background:#111315;';
    cv.setAttribute('aria-label', 'Live synthesizer oscilloscope');
    scopeEl.appendChild(cv);
    g = cv.getContext('2d');
  }

  let ph = 0;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function drawScope() {
    if (dead || !g) return;
    const W = cv.width, H = cv.height, M = H / 2;
    g.fillStyle = '#111315'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#24282E'; g.lineWidth = 1;
    for (let i = 1; i < 8; i++) { const x = Math.round(W * i / 8) + .5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let j = 1; j < 4; j++) { const y = Math.round(H * j / 4) + .5; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = voices.size ? '#FF5A14' : '#39D98A';
    g.lineWidth = 2; g.beginPath();
    let liveTrace = false;
    if (analyser && voices.size) {
      const buf = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(buf);
      for (let i = 0; i < buf.length; i++) if (Math.abs(buf[i] - 128) > 1) { liveTrace = true; break; }
      if (liveTrace) {
        for (let i = 0; i < W; i++) {
          const y = M + ((buf[Math.floor(i / W * buf.length)] - 128) / 128) * H * 0.42;
          i ? g.lineTo(i, y) : g.moveTo(i, y);
        }
      }
    }
    if (!liveTrace) {
      const wv = prm.osc1 || 'sawtooth';
      const qBoost = voices.size ? 0.14 * Math.min(1, prm.resonance / 12) : 0;
      for (let i = 0; i < W; i++) {
        const t = (i / W) * (voices.size ? 4.5 : 3.5) + ph, f = t - Math.floor(t);
        let s = wv === 'sawtooth' ? 2 * f - 1 : wv === 'square' ? (f < .5 ? .78 : -.78) : wv === 'triangle' ? 4 * Math.abs(f - .5) - 1 : Math.sin(t * Math.PI * 2);
        if (qBoost) s += Math.sin(t * Math.PI * 6) * qBoost;
        const y = M - s * H * 0.28;
        i ? g.lineTo(i, y) : g.moveTo(i, y);
      }
      if (!reduced) ph = (ph + 0.008) % 1;
    }
    g.stroke();
    if (!reduced) raf = requestAnimationFrame(drawScope);
  }

  // ---- QWERTY Keyboard Listeners ----
  const heldKeys = new Set();
  const onDown = e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
    const k = e.key.toLowerCase();
    if (k === 'z') { oct = Math.max(-2, oct - 1); return setStatus('OCTAVE: ' + oct); }
    if (k === 'x') { oct = Math.min(2, oct + 1); return setStatus('OCTAVE: +' + oct); }
    const m = KEY_MAP.get(k);
    if (m !== undefined && !heldKeys.has(k)) { heldKeys.add(k); noteOn(m + oct * 12); }
  };
  const onUp = e => {
    const k = e.key.toLowerCase(), m = KEY_MAP.get(k);
    if (m !== undefined && heldKeys.has(k)) { heldKeys.delete(k); if (!hold) noteOff(m + oct * 12, false); }
  };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);

  selectPatch(active);
  drawScope();
  el.dataset.synthReady = 'true';

  return () => {
    dead = true;
    stopArp();
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    if (ac) { ac.close().catch(() => {}); ac = null; }
  };
}
