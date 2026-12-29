/** Vaultline Treasury Simulator, a sandboxed island. */

const SOVEREIGN_CURVES = {
  USD: {
    symbol: '$',
    instrument: 'US Treasury T-Bill Ladder',
    bankCheckingBps: 45,
    custodyFeeBps: 12,
    tenors: {
      ON: { label: 'Overnight', apy: 5.18, days: 1 },
      D30: { label: '30-Day', apy: 5.21, days: 30 },
      D90: { label: '90-Day', apy: 5.14, days: 90 },
      D180: { label: '180-Day', apy: 4.96, days: 180 },
      D365: { label: '365-Day', apy: 4.78, days: 365 },
    },
  },
  EUR: {
    symbol: '€',
    instrument: 'Eurozone AAA Sovereign Bills',
    bankCheckingBps: 20,
    custodyFeeBps: 12,
    tenors: {
      ON: { label: 'Overnight', apy: 3.42, days: 1 },
      D30: { label: '30-Day', apy: 3.45, days: 30 },
      D90: { label: '90-Day', apy: 3.38, days: 90 },
      D180: { label: '180-Day', apy: 3.24, days: 180 },
      D365: { label: '365-Day', apy: 3.09, days: 365 },
    },
  },
  GBP: {
    symbol: '£',
    instrument: 'UK HM Treasury Gilt Bills',
    bankCheckingBps: 35,
    custodyFeeBps: 12,
    tenors: {
      ON: { label: 'Overnight', apy: 4.74, days: 1 },
      D30: { label: '30-Day', apy: 4.76, days: 30 },
      D90: { label: '90-Day', apy: 4.68, days: 90 },
      D180: { label: '180-Day', apy: 4.52, days: 180 },
      D365: { label: '365-Day', apy: 4.35, days: 365 },
    },
  },
  CHF: {
    symbol: 'CHF ',
    instrument: 'Swiss Confederation Money Market',
    bankCheckingBps: 5,
    custodyFeeBps: 10,
    tenors: {
      ON: { label: 'Overnight', apy: 1.25, days: 1 },
      D30: { label: '30-Day', apy: 1.28, days: 30 },
      D90: { label: '90-Day', apy: 1.22, days: 90 },
      D180: { label: '180-Day', apy: 1.15, days: 180 },
      D365: { label: '365-Day', apy: 1.08, days: 365 },
    },
  },
}

function describeCurve(currencyCode) {
  const curve = SOVEREIGN_CURVES[currencyCode] || SOVEREIGN_CURVES.USD
  return `${curve.instrument}`
}

function formatMoney(symbol, amount) {
  const rounded = Math.round(amount)
  return `${symbol}${rounded.toLocaleString('en-US')}`
}

function createElement(tag, attrs, children) {
  const node = document.createElement(tag)
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'style') {
        node.style.cssText = value
      } else if (key === 'className') {
        node.className = value
      } else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value)
      } else if (value !== undefined && value !== null) {
        node.setAttribute(key, String(value))
      }
    }
  }
  if (children) {
    for (const child of Array.isArray(children) ? children : [children]) {
      if (child === null || child === undefined) continue
      node.append(typeof child === 'string' ? document.createTextNode(child) : child)
    }
  }
  return node
}

function mount(el, settings, ctx) {
  const state = {
    principalMillions:
      typeof settings?.defaultPrincipal === 'number'
        ? Math.min(250, Math.max(1, Math.round(settings.defaultPrincipal)))
        : 25,
    currency:
      settings?.defaultCurrency && SOVEREIGN_CURVES[settings.defaultCurrency]
        ? settings.defaultCurrency
        : 'USD',
    tenor: 'D90',
  }

  const darkMedia =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null

  const getPalette = () => {
    const isDark = Boolean(darkMedia && darkMedia.matches)
    if (isDark) {
      return {
        bg: '#121C19',
        panel: '#182621',
        ink: '#EDF2EF',
        muted: '#A3B5AE',
        brand: '#52B788',
        brandText: '#0B1210',
        brass: '#DEC089',
        line: '#263A33',
        barTrack: '#0E1714',
      }
    }
    return {
      bg: '#FFFFFF',
      panel: '#F4F7F5',
      ink: ctx?.look?.ink || '#111816',
      muted: '#44544E',
      brand: ctx?.look?.brand || '#0C3B2E',
      brandText: '#F9FAF9',
      brass: '#7A5B25',
      line: '#D8E0DC',
      barTrack: '#E6ECE9',
    }
  }

  const reportHeight = () => {
    const measured = Math.ceil(el.scrollHeight)
    if (ctx && typeof ctx.height === 'function' && measured > 0) {
      ctx.height(measured)
    }
  }

  const render = () => {
    const p = getPalette()
    const curve = SOVEREIGN_CURVES[state.currency]
    const tenor = curve.tenors[state.tenor]
    const principal = state.principalMillions * 1_000_000
    const netApy = Math.max(0, tenor.apy - curve.custodyFeeBps / 100)
    const bankApy = curve.bankCheckingBps / 100
    const annualYield = principal * (netApy / 100)
    const bankAnnualYield = principal * (bankApy / 100)
    const upliftDollars = Math.max(0, annualYield - bankAnnualYield)
    const upliftBps = Math.round((netApy - bankApy) * 100)
    const dailyAccrual = annualYield / 365
    const bankBarPct = Math.max(6, Math.min(100, Math.round((bankApy / Math.max(netApy, 0.1)) * 100)))

    const descriptorText = describeCurve(state.currency)

    el.innerHTML = ''
    document.body.style.background = p.bg
    document.body.style.color = p.ink
    document.body.style.fontFamily = 'system-ui, -apple-system, "Segoe UI", sans-serif'

    const shell = createElement('div', {
      style: `box-sizing:border-box;padding:22px;background:${p.bg};color:${p.ink};border:1px solid ${p.line};border-radius:4px;font-variant-numeric:tabular-nums;`,
      'data-sim-ready': '1',
    })

    // Header row
    const header = createElement(
      'div',
      {
        style: `display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px;padding-bottom:14px;margin-bottom:16px;border-bottom:1px solid ${p.line};`,
      },
      [
        createElement('div', {}, [
          createElement(
            'div',
            {
              style: `font:600 11px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;text-transform:uppercase;letter-spacing:0.12em;color:${p.brass};margin-bottom:4px;`,
            },
            'SANDBOXED TREASURY PROJECTION ENGINE',
          ),
          createElement(
            'div',
            { style: 'font:600 18px/1.25 Georgia,"Times New Roman",serif;' },
            curve.instrument,
          ),
        ]),
        createElement(
          'span',
          {
            title: descriptorText,
            style: `font:500 11px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;padding:4px 8px;border-radius:3px;border:1px solid ${p.line};background:${p.panel};color:${p.muted};`,
          },
          `Net of ${curve.custodyFeeBps} bps custody fee`,
        ),
      ],
    )

    // Controls grid
    const controls = createElement('div', {
      style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-bottom:18px;',
    })

    // Principal slider block
    const sliderLabelRow = createElement(
      'div',
      { style: 'display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;' },
      [
        createElement(
          'label',
          {
            for: 'sim-principal',
            style: `font:600 12px/1.3 system-ui,sans-serif;color:${p.muted};`,
          },
          'Idle Treasury Allocation',
        ),
        createElement(
          'strong',
          {
            style: `font:600 16px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;color:${p.ink};`,
          },
          `${curve.symbol}${state.principalMillions}M`,
        ),
      ],
    )

    const slider = createElement('input', {
      id: 'sim-principal',
      type: 'range',
      min: 1,
      max: 250,
      step: 1,
      value: state.principalMillions,
      style: `width:100%;accent-color:${p.brand};cursor:pointer;margin:4px 0;`,
      onInput: event => {
        state.principalMillions = Number(event.target.value)
        render()
      },
    })

    const sliderScale = createElement(
      'div',
      {
        style: `display:flex;justify-content:space-between;font:500 11px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;color:${p.muted};margin-top:4px;`,
      },
      [
        createElement('span', {}, `${curve.symbol}1M`),
        createElement('span', {}, `${curve.symbol}125M`),
        createElement('span', {}, `${curve.symbol}250M`),
      ],
    )

    const principalBox = createElement(
      'div',
      { style: `padding:12px 14px;background:${p.panel};border:1px solid ${p.line};border-radius:4px;` },
      [sliderLabelRow, slider, sliderScale],
    )

    // Currency & Tenor selectors
    const makePillRow = (labelText, items, activeKey, onSelect) => {
      const btnWrap = createElement('div', {
        style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;',
      })
      for (const [key, text] of items) {
        const active = key === activeKey
        btnWrap.append(
          createElement(
            'button',
            {
              type: 'button',
              'aria-pressed': active ? 'true' : 'false',
              style: `padding:6px 10px;border-radius:3px;border:1px solid ${active ? p.brand : p.line};background:${active ? p.brand : p.bg};color:${active ? p.brandText : p.ink};font:600 12px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;cursor:pointer;`,
              onClick: () => {
                onSelect(key)
                render()
              },
            },
            text,
          ),
        )
      }
      return createElement(
        'div',
        { style: `padding:12px 14px;background:${p.panel};border:1px solid ${p.line};border-radius:4px;` },
        [
          createElement(
            'div',
            { style: `font:600 12px/1.3 system-ui,sans-serif;color:${p.muted};` },
            labelText,
          ),
          btnWrap,
        ],
      )
    }

    const currencyBox = makePillRow(
      'Settlement Currency',
      Object.keys(SOVEREIGN_CURVES).map(code => [code, code]),
      state.currency,
      code => {
        state.currency = code
      },
    )

    const tenorBox = makePillRow(
      'Maturity Tenor',
      Object.entries(curve.tenors).map(([key, item]) => [key, item.label]),
      state.tenor,
      key => {
        state.tenor = key
      },
    )

    controls.append(principalBox, currencyBox, tenorBox)

    // KPI readout grid
    const kpiCard = (label, value, sub, accent) =>
      createElement(
        'div',
        {
          style: `padding:14px;background:${p.panel};border:1px solid ${p.line};border-radius:4px;`,
        },
        [
          createElement(
            'div',
            {
              style: `font:600 11px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;text-transform:uppercase;letter-spacing:0.08em;color:${p.muted};margin-bottom:6px;`,
            },
            label,
          ),
          createElement(
            'div',
            {
              style: `font:700 22px/1.15 ui-monospace,SFMono-Regular,Menlo,monospace;color:${accent ? p.brand : p.ink};margin-bottom:4px;`,
            },
            value,
          ),
          createElement(
            'div',
            { style: `font:400 12px/1.35 system-ui,sans-serif;color:${p.muted};` },
            sub,
          ),
        ],
      )

    const kpis = createElement(
      'div',
      {
        style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:16px;',
      },
      [
        kpiCard(
          'Projected Annual Yield',
          formatMoney(curve.symbol, annualYield),
          `${netApy.toFixed(2)}% net APY (${tenor.apy.toFixed(2)}% gross)`,
          true,
        ),
        kpiCard(
          'Uplift vs. Commercial Bank',
          `+${formatMoney(curve.symbol, upliftDollars)}`,
          `+${upliftBps} bps above ${bankApy.toFixed(2)}% checking`,
          false,
        ),
        kpiCard(
          'Daily Treasury Accrual',
          `+${formatMoney(curve.symbol, dailyAccrual)}`,
          'Credited T+0 into segregated vault',
          false,
        ),
      ],
    )

    // Visual bar comparison
    const makeBar = (label, pct, valueText, color) =>
      createElement('div', { style: 'margin-bottom:8px;' }, [
        createElement(
          'div',
          {
            style: `display:flex;justify-content:space-between;font:500 12px/1.3 system-ui,sans-serif;margin-bottom:4px;color:${p.ink};`,
          },
          [
            createElement('span', {}, label),
            createElement(
              'span',
              { style: 'font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:600;' },
              valueText,
            ),
          ],
        ),
        createElement(
          'div',
          { style: `height:8px;width:100%;background:${p.barTrack};border-radius:2px;overflow:hidden;` },
          createElement('div', {
            style: `height:100%;width:${pct}%;background:${color};border-radius:2px;`,
          }),
        ),
      ])

    const comparison = createElement(
      'div',
      { style: `padding:12px 14px;border:1px solid ${p.line};border-radius:4px;background:${p.bg};` },
      [
        makeBar(
          `Vaultline ${state.currency} ${tenor.label} Sovereign Ladder`,
          100,
          `${netApy.toFixed(2)}% · ${formatMoney(curve.symbol, annualYield)}/yr`,
          p.brand,
        ),
        makeBar(
          `Tier-1 Commercial Operating Account`,
          bankBarPct,
          `${bankApy.toFixed(2)}% · ${formatMoney(curve.symbol, bankAnnualYield)}/yr`,
          p.brass,
        ),
      ],
    )

    // Footer provenance strip
    const foot = createElement(
      'div',
      {
        style: `margin-top:12px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font:500 11px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;color:${p.muted};`,
      },
      [
        createElement('span', {}, 'Isolated sandbox="allow-scripts" · opaque origin'),
        createElement('span', {}, `Indicative · ${state.currency} · ${tenor.label}`),
      ],
    )

    shell.append(header, controls, kpis, comparison, foot)
    el.append(shell)
    reportHeight()
  }

  render()

  const onSchemeChange = () => render()
  if (darkMedia && typeof darkMedia.addEventListener === 'function') {
    darkMedia.addEventListener('change', onSchemeChange)
  }
  const offSize = ctx && typeof ctx.on === 'function' ? ctx.on('size', reportHeight) : null

  return () => {
    if (darkMedia && typeof darkMedia.removeEventListener === 'function') {
      darkMedia.removeEventListener('change', onSchemeChange)
    }
    if (typeof offSize === 'function') offSize()
  }
}

export { mount as default }
