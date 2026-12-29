// Wax Circuit — Kept In-Page WebAudio Listening Deck (keep: true #w-* + fetch: "self")
export default async function mount(el, settings, ctx) {
  const statusEl = el.querySelector('#w-deckstatus');
  const titleEl = el.querySelector('#w-decktitle');
  const metaEl = el.querySelector('#w-deckmeta');
  const stageEl = el.querySelector('#w-deckstage');
  if (!stageEl) return;

  const url = (settings && settings.endpoint) || '/assets/tracks.json';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Track manifest unavailable: ' + res.status);
  const manifest = await res.json();
  const tracks = Array.isArray(manifest.tracks) ? manifest.tracks : [];
  if (!tracks.length) return;

  let activeIndex = Math.max(
    0,
    tracks.findIndex(t => t.cat === (settings && settings.initialCat))
  );
  let playing = false;
  let step = 0;
  let timer = 0;
  let raf = 0;
  let audioCtx = null;
  let masterFilter = null;
  let analyser = null;
  let masterGain = null;
  let cutoffHz = tracks[activeIndex].cutoff;
  let tapeWarmth = true;

  // Build interactive deck controls inside the kept #w-deckstage container
  stageEl.textContent = '';
  stageEl.style.display = 'flex';
  stageEl.style.flexDirection = 'column';
  stageEl.style.gap = '14px';

  const selectorRow = document.createElement('div');
  selectorRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
  const trackButtons = tracks.map((t, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = `${t.cat} · ${t.title}`;
    btn.style.cssText =
      'font:600 12px/1.2 var(--s-label,monospace);padding:8px 12px;border-radius:2px;cursor:pointer;border:1px solid var(--s-c-line,#2a2d37);transition:background .15s,color .15s,border-color .15s';
    btn.addEventListener('click', () => selectTrack(idx, playing));
    selectorRow.append(btn);
    return btn;
  });

  const transportRow = document.createElement('div');
  transportRow.style.cssText =
    'display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:12px 14px;border:1px solid var(--s-c-line,#2a2d37);background:var(--s-c-bay,#0b0c0f);border-radius:2px';

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.style.cssText =
    'font:700 13px/1 var(--s-label,monospace);letter-spacing:.08em;text-transform:uppercase;padding:10px 18px;border:0;border-radius:2px;cursor:pointer;background:#effe00;color:#111215;min-width:136px';
  playBtn.textContent = 'PLAY CUT';

  const filterWrap = document.createElement('label');
  filterWrap.style.cssText =
    'display:flex;align-items:center;gap:8px;font:500 12px/1 var(--s-label,monospace);color:var(--s-ink)';
  const filterLabel = document.createElement('span');
  const filterRange = document.createElement('input');
  filterRange.type = 'range';
  filterRange.min = '240';
  filterRange.max = '4800';
  filterRange.step = '20';
  filterRange.value = String(cutoffHz);
  filterRange.style.cssText = 'accent-color:#a855f7;width:130px;cursor:pointer';
  filterRange.addEventListener('input', () => {
    cutoffHz = Number(filterRange.value);
    filterLabel.textContent = `LPF ${cutoffHz}Hz`;
    if (masterFilter && audioCtx) {
      masterFilter.frequency.setTargetAtTime(cutoffHz, audioCtx.currentTime, 0.03);
    }
  });
  filterLabel.textContent = `LPF ${cutoffHz}Hz`;
  filterWrap.append(filterLabel, filterRange);

  const warmthBtn = document.createElement('button');
  warmthBtn.type = 'button';
  warmthBtn.style.cssText =
    'font:600 12px/1 var(--s-label,monospace);padding:8px 10px;border-radius:2px;cursor:pointer;border:1px solid var(--s-c-violet,#a855f7);background:transparent;color:var(--s-ink)';
  warmthBtn.textContent = 'TAPE SAT: ON';
  warmthBtn.addEventListener('click', () => {
    tapeWarmth = !tapeWarmth;
    warmthBtn.textContent = tapeWarmth ? 'TAPE SAT: ON' : 'TAPE SAT: BYPASS';
    warmthBtn.style.borderColor = tapeWarmth ? 'var(--s-c-violet,#a855f7)' : 'var(--s-c-line,#2a2d37)';
  });

  const stepReadout = document.createElement('span');
  stepReadout.style.cssText =
    'margin-left:auto;font:600 12px/1 var(--s-label,monospace);color:var(--s-c-muted,#a1a1aa)';
  stepReadout.textContent = 'STEP 01/08 · IDLE';

  transportRow.append(playBtn, filterWrap, warmthBtn, stepReadout);

  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 92;
  canvas.style.cssText =
    'width:100%;height:92px;display:block;border:1px solid var(--s-c-line,#2a2d37);background:#090a0d;border-radius:2px';
  const g = canvas.getContext('2d');

  stageEl.append(selectorRow, transportRow, canvas);

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.value = cutoffHz;
      masterFilter.Q.value = tracks[activeIndex].resonance || 5;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.24;

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;

      masterFilter.connect(masterGain);
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function triggerStep(track, sIdx) {
    if (!audioCtx || !masterFilter) return;
    const now = audioCtx.currentTime;
    const dur = (60 / track.bpm) * 0.45;
    const freq = track.notes[sIdx % track.notes.length];

    // Sub/bass synth voice
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    osc.type = track.wave || 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    if (tapeWarmth) osc.detune.setValueAtTime((sIdx % 2 ? 1 : -1) * 4, now);
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.42, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(env);
    env.connect(masterFilter);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Dub chord stab on step 0 and 4
    if (sIdx % 4 === 0 && Array.isArray(track.chord)) {
      track.chord.forEach(cf => {
        const co = audioCtx.createOscillator();
        const ce = audioCtx.createGain();
        co.type = 'triangle';
        co.frequency.setValueAtTime(cf, now);
        ce.gain.setValueAtTime(0.001, now);
        ce.gain.linearRampToValueAtTime(0.11, now + 0.02);
        ce.gain.exponentialRampToValueAtTime(0.001, now + dur * 1.9);
        co.connect(ce);
        ce.connect(masterFilter);
        co.start(now);
        co.stop(now + dur * 2);
      });
    }

    // Synthesized analog kick
    if (track.kickPattern && track.kickPattern[sIdx % track.kickPattern.length]) {
      const ko = audioCtx.createOscillator();
      const ke = audioCtx.createGain();
      ko.type = 'sine';
      ko.frequency.setValueAtTime(145, now);
      ko.frequency.exponentialRampToValueAtTime(40, now + 0.11);
      ke.gain.setValueAtTime(0.55, now);
      ke.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      ko.connect(ke);
      ke.connect(masterGain);
      ko.start(now);
      ko.stop(now + 0.16);
    }

    // Synthesized noise hi-hat
    if (track.hatPattern && track.hatPattern[sIdx % track.hatPattern.length]) {
      const len = Math.floor(audioCtx.sampleRate * 0.04);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const hp = audioCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const hg = audioCtx.createGain();
      hg.gain.value = 0.14;
      src.connect(hp);
      hp.connect(hg);
      hg.connect(masterGain);
      src.start(now);
    }
  }

  function paintScope(phase) {
    if (!g) return;
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#090a0d';
    g.fillRect(0, 0, w, h);

    // Subtle oscilloscope grid
    g.strokeStyle = '#1e212b';
    g.lineWidth = 1;
    for (let x = 0; x < w; x += 38) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();

    // Waveform trace
    g.lineWidth = 2;
    g.strokeStyle = playing ? '#effe00' : '#a855f7';
    g.beginPath();
    if (playing && analyser) {
      const data = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(data);
      for (let i = 0; i < data.length; i++) {
        const x = (i / (data.length - 1)) * w;
        const y = (data[i] / 255) * h;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
    } else {
      const tr = tracks[activeIndex];
      const freq = (tr.bpm / 60) * 2.2;
      for (let x = 0; x <= w; x += 4) {
        const t = x / w;
        const env = Math.sin(t * Math.PI);
        const y = h / 2 + Math.sin(t * Math.PI * freq * 6 + phase) * env * 22;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
    }
    g.stroke();
  }

  function startLoop() {
    ensureAudio();
    const tr = tracks[activeIndex];
    if (masterFilter) {
      masterFilter.frequency.value = cutoffHz;
      masterFilter.Q.value = tr.resonance || 5;
    }
    playing = true;
    playBtn.textContent = 'STOP CUT';
    playBtn.style.background = '#a855f7';
    playBtn.style.color = '#f4f4f5';
    const intervalMs = Math.round((60 / tr.bpm) * 500);
    window.clearInterval(timer);
    triggerStep(tr, step);
    stepReadout.textContent = `STEP 0${(step % 8) + 1}/08 · ${tr.bpm} BPM`;
    step = (step + 1) % 8;
    timer = window.setInterval(() => {
      const cur = tracks[activeIndex];
      triggerStep(cur, step);
      stepReadout.textContent = `STEP 0${(step % 8) + 1}/08 · ${cur.bpm} BPM`;
      step = (step + 1) % 8;
    }, intervalMs);
    const tick = () => {
      paintScope(performance.now() * 0.002);
      if (playing) raf = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function stopLoop() {
    playing = false;
    window.clearInterval(timer);
    cancelAnimationFrame(raf);
    playBtn.textContent = 'PLAY CUT';
    playBtn.style.background = '#effe00';
    playBtn.style.color = '#111215';
    stepReadout.textContent = `STEP 0${(step % 8) + 1}/08 · STANDBY`;
    paintScope(0.4);
  }

  function selectTrack(idx, resume) {
    activeIndex = idx;
    step = 0;
    const tr = tracks[idx];
    cutoffHz = tr.cutoff;
    filterRange.value = String(cutoffHz);
    filterLabel.textContent = `LPF ${cutoffHz}Hz`;
    if (titleEl) titleEl.textContent = `${tr.cat} — ${tr.artist}: ${tr.title}`;
    if (metaEl) metaEl.textContent = `${tr.genre} · ${tr.bpm} BPM · ${tr.rpm} · WebAudio Synthesis Preview`;
    if (statusEl) statusEl.textContent = `DECK LIVE · ${tracks.length} CUTS LOADED VIA FETCH:SELF`;
    trackButtons.forEach((b, i) => {
      const on = i === idx;
      b.style.background = on ? '#effe00' : 'var(--s-c-panel,#181a20)';
      b.style.color = on ? '#111215' : 'var(--s-ink)';
      b.style.borderColor = on ? '#effe00' : 'var(--s-c-line,#2a2d37)';
      b.setAttribute('aria-pressed', String(on));
    });
    if (resume) startLoop();
    else paintScope(idx * 0.7);
  }

  playBtn.addEventListener('click', () => (playing ? stopLoop() : startLoop()));

  // Answer declarative island acts
  const onAct = e => {
    const { name, input, reply } = e.detail;
    if (name !== 'select_track') return;
    e.preventDefault();
    const cat = String(input && input.cat ? input.cat : '').toUpperCase();
    const found = tracks.findIndex(t => t.cat === cat);
    if (found >= 0) {
      selectTrack(found, false);
      reply({ loaded: true, cat: tracks[found].cat, title: tracks[found].title });
    } else {
      reply({ loaded: false, available: tracks.map(t => t.cat) });
    }
  };
  el.addEventListener('culm-act', onAct);

  selectTrack(activeIndex, false);
  el.dataset.deckReady = '1';

  return () => {
    stopLoop();
    el.removeEventListener('culm-act', onAct);
    if (audioCtx) audioCtx.close().catch(() => {});
  };
}
