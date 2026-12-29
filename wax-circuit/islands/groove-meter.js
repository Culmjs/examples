// Wax Circuit — Framed Sandboxed Groove & RPM Telemetry Monitor (run: "framed")

function mount(el, settings, ctx) {
  const initialRpm = settings && Number(settings.rpm) === 33 ? 33.33 : 45;
  let rpm = initialRpm;
  let radiusMm = 112;
  let matrixText = (settings && settings.matrix) || 'WC-042-A // HALF-SPEED "DETROIT"';

  const bodyBg = getComputedStyle(document.body).backgroundColor || '#111215';
  const isDark = !/244,\s*244,\s*245|255,\s*255,\s*255/.test(bodyBg);
  const palette = isDark
    ? { bg: '#0c0d11', panel: '#161820', ink: '#f4f4f5', muted: '#a1a1aa', line: '#2a2d37', acid: '#effe00', violet: '#a855f7' }
    : { bg: '#f4f4f5', panel: '#ffffff', ink: '#111215', muted: '#52525b', line: '#d4d4d8', acid: '#effe00', violet: '#6d28d9' };

  el.style.cssText = `margin:0;padding:16px;box-sizing:border-box;background:${palette.bg};color:${palette.ink};font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace`;

  const shell = document.createElement('div');
  shell.style.cssText = `display:grid;gap:14px;border:1px solid ${palette.line};background:${palette.panel};padding:16px;border-radius:2px`;

  const top = document.createElement('div');
  top.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px';

  const heading = document.createElement('div');
  heading.innerHTML = `<div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:${palette.violet};font-weight:700">NEUMANN VMS-70 · SANDBOXED FRAME TELEMETRY</div><div style="font-size:16px;font-weight:700;margin-top:2px">180G Lacquer Groove Velocity &amp; Matrix Monitor</div>`;

  const rpmGroup = document.createElement('div');
  rpmGroup.style.cssText = 'display:flex;gap:8px';
  const btn33 = document.createElement('button');
  const btn45 = document.createElement('button');
  btn33.type = 'button';
  btn45.type = 'button';
  btn33.textContent = '33⅓ RPM';
  btn45.textContent = '45 RPM';

  function styleSpeedBtns() {
    [
      [btn33, rpm < 40],
      [btn45, rpm >= 40],
    ].forEach(([b, active]) => {
      b.style.cssText = `font:700 12px/1 ui-monospace,monospace;padding:8px 12px;border-radius:2px;cursor:pointer;border:1px solid ${active ? palette.acid : palette.line};background:${active ? palette.acid : palette.bg};color:${active ? '#111215' : palette.ink}`;
      b.setAttribute('aria-pressed', String(active));
    });
  }
  btn33.addEventListener('click', () => {
    rpm = 33.33;
    styleSpeedBtns();
    renderStats();
  });
  btn45.addEventListener('click', () => {
    rpm = 45;
    styleSpeedBtns();
    renderStats();
  });
  rpmGroup.append(btn33, btn45);
  top.append(heading, rpmGroup);

  const controls = document.createElement('div');
  controls.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;align-items:end';

  const radWrap = document.createElement('label');
  radWrap.style.cssText = 'display:flex;flex-direction:column;gap:6px';
  const radTitle = document.createElement('span');
  radTitle.style.cssText = `font-size:11px;color:${palette.muted};text-transform:uppercase;letter-spacing:.08em`;
  const radInput = document.createElement('input');
  radInput.type = 'range';
  radInput.min = '60';
  radInput.max = '146';
  radInput.step = '1';
  radInput.value = String(radiusMm);
  radInput.style.cssText = `width:100%;accent-color:${palette.violet};cursor:pointer`;
  radInput.addEventListener('input', () => {
    radiusMm = Number(radInput.value);
    renderStats();
  });
  radWrap.append(radTitle, radInput);

  const matWrap = document.createElement('label');
  matWrap.style.cssText = 'display:flex;flex-direction:column;gap:6px';
  const matTitle = document.createElement('span');
  matTitle.textContent = 'MATRIX RUN-OUT ETCHING';
  matTitle.style.cssText = `font-size:11px;color:${palette.muted};text-transform:uppercase;letter-spacing:.08em`;
  const matInput = document.createElement('input');
  matInput.type = 'text';
  matInput.value = matrixText;
  matInput.style.cssText = `padding:7px 10px;border:1px solid ${palette.line};background:${palette.bg};color:${palette.ink};font:12px/1.3 ui-monospace,monospace;border-radius:2px`;
  matInput.addEventListener('input', () => {
    matrixText = matInput.value;
    renderStats();
  });
  matWrap.append(matTitle, matInput);
  controls.append(radWrap, matWrap);

  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 112;
  canvas.style.cssText = `width:100%;height:112px;display:block;border:1px solid ${palette.line};background:#07080b;border-radius:2px`;
  const g = canvas.getContext('2d');

  const metrics = document.createElement('div');
  metrics.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px';

  function makeCard(label) {
    const box = document.createElement('div');
    box.style.cssText = `padding:10px;border:1px solid ${palette.line};background:${palette.bg};border-radius:2px`;
    const l = document.createElement('div');
    l.textContent = label;
    l.style.cssText = `font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:${palette.muted}`;
    const v = document.createElement('div');
    v.style.cssText = `font-size:15px;font-weight:700;margin-top:4px;color:${palette.ink}`;
    box.append(l, v);
    metrics.append(box);
    return v;
  }

  const velVal = makeCard('LINEAR VELOCITY');
  const waveVal = makeCard('10kHz WAVELENGTH');
  const pinchVal = makeCard('PINCH MARGIN');
  const scanVal = makeCard('MATRIX CHECK');

  const footer = document.createElement('div');
  footer.style.cssText = `display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:11px;color:${palette.muted};border-top:1px solid ${palette.line};padding-top:10px`;

  shell.append(top, controls, canvas, metrics, footer);
  el.append(shell);

  let phase = 0;
  let raf = 0;

  function renderStats() {
    const circCm = (2 * Math.PI * radiusMm) / 10;
    const velCmS = (circCm * rpm) / 60;
    const wave10kUm = (velCmS * 10000) / 10000;
    const pinch = velCmS >= 38 ? 'WIDE · CLUB HOT' : velCmS >= 28 ? 'NOMINAL · CLEAN' : 'TIGHT · DE-ESS';

    radTitle.textContent = `GROOVE RADIUS: ${radiusMm} mm (${radiusMm > 110 ? 'OUTER' : radiusMm > 82 ? 'MID' : 'INNER RUN-OUT'})`;
    velVal.textContent = `${velCmS.toFixed(1)} cm/s`;
    velVal.style.color = palette.acid;
    waveVal.textContent = `${wave10kUm.toFixed(1)} µm`;
    pinchVal.textContent = pinch;
    pinchVal.style.color = velCmS < 28 ? palette.violet : palette.ink;
    scanVal.textContent = /"/.test(matrixText) ? 'QUOTED' : 'PLAIN';
    footer.textContent = `SANDBOX ORIGIN: ${window.location.origin} · LOOK PASS: ${ctx.look.bg}/${ctx.look.brand}`;
  }

  function draw() {
    if (!g) return;
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#07080b';
    g.fillRect(0, 0, w, h);

    const normR = (radiusMm - 60) / (146 - 60);
    const cycles = 4 + (1 - normR) * 8;
    const speedScale = rpm / 33.33;

    // Grid lines
    g.strokeStyle = '#1b1e28';
    g.lineWidth = 1;
    for (let y = 20; y < h; y += 24) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    // Left 45° wall (violet)
    g.strokeStyle = '#a855f7';
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const t = x / w;
      const y = h * 0.34 + Math.sin(t * Math.PI * 2 * cycles + phase * speedScale) * 16;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    // Right 45° wall (acid yellow)
    g.strokeStyle = '#effe00';
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const t = x / w;
      const y = h * 0.66 + Math.cos(t * Math.PI * 2 * cycles * 1.15 - phase * speedScale * 1.2) * 18;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    phase += 0.045;
    raf = requestAnimationFrame(draw);
  }

  styleSpeedBtns();
  renderStats();
  draw();

  const reportHeight = () => {
    const h = Math.ceil(shell.getBoundingClientRect().height + 34);
    ctx.height(Math.max(360, h));
  };
  reportHeight();
  ctx.on('size', reportHeight);

  return () => cancelAnimationFrame(raf);
}

export { mount as default };
