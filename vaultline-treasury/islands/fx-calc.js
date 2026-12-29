/**
 * Vaultline Institutional FX & Sovereign Yield Spread Calculator
 *
 * Keeps its fallback markup, reads the rates from the site itself and answers
 * the acts its JSON file declares.
 */

const FALLBACK_RATES = {
  asOf: '2026-12-10T16:00:00Z',
  desk: 'Fallback Snapshot',
  treasuryYields: {
    USD: { overnight: 5.18, d30: 5.21, d90: 5.14, d180: 4.96, d365: 4.78 },
    EUR: { overnight: 3.42, d30: 3.45, d90: 3.38, d180: 3.24, d365: 3.09 },
    GBP: { overnight: 4.74, d30: 4.76, d90: 4.68, d180: 4.52, d365: 4.35 },
    CHF: { overnight: 1.25, d30: 1.28, d90: 1.22, d180: 1.15, d365: 1.08 },
    SGD: { overnight: 3.55, d30: 3.60, d90: 3.54, d180: 3.41, d365: 3.29 },
  },
  corridors: {
    'USD-EUR': { mid: 0.9214, vaultlineBps: 2.5, tierOneBankBps: 38.0, rail: 'SEPA Instant / Fedwire', settlement: 'T+0 (4 min)' },
    'USD-GBP': { mid: 0.7862, vaultlineBps: 2.8, tierOneBankBps: 42.0, rail: 'CHAPS / FPS / Fedwire', settlement: 'T+0 (3 min)' },
    'USD-CHF': { mid: 0.8745, vaultlineBps: 3.0, tierOneBankBps: 44.0, rail: 'SIC / Fedwire', settlement: 'T+0 (6 min)' },
    'USD-SGD': { mid: 1.3340, vaultlineBps: 3.5, tierOneBankBps: 48.0, rail: 'MEPS+ / FAST', settlement: 'T+0 (5 min)' },
    'EUR-GBP': { mid: 0.8533, vaultlineBps: 2.2, tierOneBankBps: 35.0, rail: 'TARGET2 / CHAPS', settlement: 'T+0 (2 min)' },
    'GBP-CHF': { mid: 1.1123, vaultlineBps: 3.2, tierOneBankBps: 46.0, rail: 'CHAPS / SIC', settlement: 'T+0 (6 min)' },
  },
}

const HORIZON_OPTIONS = [
  { key: 'd30', label: '30 Days', days: 30 },
  { key: 'd90', label: '90 Days', days: 90 },
  { key: 'd180', label: '180 Days', days: 180 },
  { key: 'd365', label: '365 Days', days: 365 },
]

const PRESET_NOTIONALS = [1_000_000, 5_000_000, 25_000_000, 100_000_000]

/**
 * Computes institutional conversion pricing, FX spread savings against a Tier-1 bank desk,
 * and sovereign T-bill carry on the target settlement currency.
 */
function calculateQuote(dataset, corridorKey, notional, horizonKey) {
  const corridor = dataset.corridors[corridorKey] || dataset.corridors['USD-EUR']
  const [baseCode, quoteCode] = corridorKey.split('-')
  const horizon = HORIZON_OPTIONS.find(item => item.key === horizonKey) || HORIZON_OPTIONS[1]

  const allInRate = corridor.mid * (1 - corridor.vaultlineBps / 10_000)
  const bankRate = corridor.mid * (1 - corridor.tierOneBankBps / 10_000)
  const convertedProceeds = notional * allInRate
  const bankProceeds = notional * bankRate
  const spreadSavingsQuote = Math.max(0, convertedProceeds - bankProceeds)
  const spreadSavingsBase = spreadSavingsQuote / corridor.mid
  const bpsSaved = Math.max(0, corridor.tierOneBankBps - corridor.vaultlineBps)

  const quoteCurve = dataset.treasuryYields[quoteCode] || dataset.treasuryYields.USD
  const targetApy = quoteCurve[horizon.key] ?? quoteCurve.d90 ?? 3.5
  const horizonYieldQuote = convertedProceeds * (targetApy / 100) * (horizon.days / 365)

  return {
    corridorKey,
    baseCode,
    quoteCode,
    notional,
    horizon,
    midRate: corridor.mid,
    allInRate,
    convertedProceeds,
    spreadSavingsBase,
    bpsSaved,
    vaultlineBps: corridor.vaultlineBps,
    targetApy,
    horizonYieldQuote,
    rail: corridor.rail,
    settlement: corridor.settlement,
  }
}

function formatCurrency(code, value) {
  const symbols = { USD: '$', EUR: '€', GBP: '£', CHF: 'CHF ', SGD: 'S$' }
  const prefix = symbols[code] ?? `${code} `
  return `${prefix}${Math.round(value).toLocaleString('en-US')}`
}

function formatCompactPreset(amount) {
  return `$${amount / 1_000_000}M`
}

/**
 * Progressive enhancement mount over the kept server-rendered fallback markup.
 * Locates server nodes deterministically via `id="w-<node id>"` attributes.
 */
export default async function mount(el, settings) {
  const controller = new AbortController()
  let dataset = FALLBACK_RATES
  let feedStatusText = 'Indicative fallback rates'

  const state = {
    corridor:
      typeof settings?.defaultCorridor === 'string' && FALLBACK_RATES.corridors[settings.defaultCorridor]
        ? settings.defaultCorridor
        : 'USD-EUR',
    notional:
      typeof settings?.defaultNotional === 'number' && Number.isFinite(settings.defaultNotional)
        ? Math.min(250_000_000, Math.max(100_000, Math.round(settings.defaultNotional)))
        : 5_000_000,
    horizon: 'd90',
  }

  // Locate server-rendered fallback elements using `id="w-<node id>"` hooks
  const pairSlot = el.querySelector('#w-fxpair')
  const amountSlot = el.querySelector('#w-fxamount')
  const horizonSlot = el.querySelector('#w-fxhorizon')
  const rateOutput = el.querySelector('#w-fxrate')
  const convertedOutput = el.querySelector('#w-fxconverted')
  const savingsOutput = el.querySelector('#w-fxsavings')
  const yieldOutput = el.querySelector('#w-fxyield')
  const railOutput = el.querySelector('#w-fxrail')
  const statusOutput = el.querySelector('#w-fxstatus')

  if (!pairSlot || !amountSlot || !rateOutput || !convertedOutput) {
    return
  }

  // Build interactive controls inside the kept slots while preserving surrounding server layout & CSS variables
  const selectStyle =
    'width:100%;min-height:42px;padding:8px 12px;border:1px solid var(--s-c-line,var(--s-line));border-radius:4px;background:var(--s-c-surface,var(--s-bg));color:var(--s-ink);font:500 14px/1.3 var(--s-label,monospace);'
  const inputStyle =
    'width:100%;box-sizing:border-box;min-height:42px;padding:8px 12px;border:1px solid var(--s-c-line,var(--s-line));border-radius:4px;background:var(--s-c-surface,var(--s-bg));color:var(--s-ink);font:600 15px/1.3 var(--s-label,monospace);font-variant-numeric:tabular-nums;'

  const pairSelect = document.createElement('select')
  pairSelect.setAttribute('aria-label', 'Select FX settlement corridor')
  pairSelect.style.cssText = selectStyle

  const populateCorridorOptions = () => {
    pairSelect.innerHTML = ''
    for (const key of Object.keys(dataset.corridors)) {
      const option = document.createElement('option')
      option.value = key
      option.textContent = key.replace('-', ' -> ')
      if (key === state.corridor) option.selected = true
      pairSelect.append(option)
    }
  }
  populateCorridorOptions()

  pairSlot.innerHTML = ''
  pairSlot.append(pairSelect)

  const amountInput = document.createElement('input')
  amountInput.type = 'number'
  amountInput.min = '100000'
  amountInput.max = '250000000'
  amountInput.step = '100000'
  amountInput.value = String(state.notional)
  amountInput.setAttribute('aria-label', 'Notional conversion amount')
  amountInput.style.cssText = inputStyle

  const presetRow = document.createElement('div')
  presetRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;'
  const presetButtons = PRESET_NOTIONALS.map(amount => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = formatCompactPreset(amount)
    button.dataset.amount = String(amount)
    button.style.cssText =
      'padding:4px 9px;border-radius:3px;border:1px solid var(--s-c-line,var(--s-line));background:var(--s-c-surface-alt,var(--s-bg));color:var(--s-ink);font:500 12px/1.2 var(--s-label,monospace);cursor:pointer;'
    button.addEventListener('click', () => {
      state.notional = amount
      amountInput.value = String(amount)
      updateView()
    })
    presetRow.append(button)
    return button
  })

  amountSlot.innerHTML = ''
  amountSlot.append(amountInput, presetRow)

  const horizonButtons = []
  if (horizonSlot) {
    const horizonWrap = document.createElement('div')
    horizonWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;'
    for (const item of HORIZON_OPTIONS) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = item.label
      button.dataset.horizon = item.key
      button.style.cssText =
        'padding:7px 11px;border-radius:3px;border:1px solid var(--s-c-line,var(--s-line));background:var(--s-c-surface,var(--s-bg));color:var(--s-ink);font:500 12px/1.2 var(--s-label,monospace);cursor:pointer;'
      button.addEventListener('click', () => {
        state.horizon = item.key
        updateView()
      })
      horizonWrap.append(button)
      horizonButtons.push(button)
    }
    horizonSlot.innerHTML = ''
    horizonSlot.append(horizonWrap)
  }

  const updateView = () => {
    const quote = calculateQuote(dataset, state.corridor, state.notional, state.horizon)

    rateOutput.textContent = `${quote.allInRate.toFixed(4)} ${quote.quoteCode} (mid ${quote.midRate.toFixed(4)} · ${quote.vaultlineBps} bps)`
    convertedOutput.textContent = formatCurrency(quote.quoteCode, quote.convertedProceeds)
    if (savingsOutput) {
      savingsOutput.textContent = `+${formatCurrency(quote.baseCode, quote.spreadSavingsBase)} saved (${quote.bpsSaved.toFixed(1)} bps tighter than Tier-1 desk)`
    }
    if (yieldOutput) {
      yieldOutput.textContent = `+${formatCurrency(quote.quoteCode, quote.horizonYieldQuote)} over ${quote.horizon.label} at ${quote.targetApy.toFixed(2)}% ${quote.quoteCode} sovereign APY`
    }
    if (railOutput) {
      railOutput.textContent = `${quote.rail} · ${quote.settlement}`
    }
    if (statusOutput) {
      statusOutput.textContent = feedStatusText
    }

    for (const btn of presetButtons) {
      const active = Number(btn.dataset.amount) === state.notional
      btn.setAttribute('aria-pressed', active ? 'true' : 'false')
      btn.style.background = active ? 'var(--s-brand)' : 'var(--s-c-surface-alt,var(--s-bg))'
      btn.style.color = active ? 'var(--s-bg)' : 'var(--s-ink)'
      btn.style.borderColor = active ? 'var(--s-brand)' : 'var(--s-c-line,var(--s-line))'
    }

    for (const btn of horizonButtons) {
      const active = btn.dataset.horizon === state.horizon
      btn.setAttribute('aria-pressed', active ? 'true' : 'false')
      btn.style.background = active ? 'var(--s-brand)' : 'var(--s-c-surface,var(--s-bg))'
      btn.style.color = active ? 'var(--s-bg)' : 'var(--s-ink)'
      btn.style.borderColor = active ? 'var(--s-brand)' : 'var(--s-c-line,var(--s-line))'
    }
  }

  pairSelect.addEventListener('change', () => {
    state.corridor = pairSelect.value
    updateView()
  })

  amountInput.addEventListener('input', () => {
    const parsed = Number(amountInput.value)
    if (Number.isFinite(parsed) && parsed >= 100_000 && parsed <= 250_000_000) {
      state.notional = parsed
      updateView()
    }
  })

  // Render immediately from fallback data so there is zero layout shift or blank state
  updateView()

  // Register CulmJS island act listener for programmatic quoting
  const onAct = event => {
    const { name, input, reply } = event.detail || {}
    if (name !== 'quoteCorridor') return
    event.preventDefault()
    const targetCorridor =
      typeof input?.corridor === 'string' && dataset.corridors[input.corridor]
        ? input.corridor
        : state.corridor
    const targetNotional =
      typeof input?.notional === 'number' && Number.isFinite(input.notional)
        ? Math.min(250_000_000, Math.max(100_000, input.notional))
        : state.notional
    state.corridor = targetCorridor
    state.notional = targetNotional
    pairSelect.value = targetCorridor
    amountInput.value = String(targetNotional)
    updateView()
    const quote = calculateQuote(dataset, state.corridor, state.notional, state.horizon)
    reply({
      corridor: quote.corridorKey,
      allInRate: Number(quote.allInRate.toFixed(4)),
      convertedProceeds: Math.round(quote.convertedProceeds),
      spreadSavingsBase: Math.round(quote.spreadSavingsBase),
      settlement: quote.settlement,
    })
  }
  el.addEventListener('culm-act', onAct)

  // Fetch same-origin live rates JSON using `fetch: "self"` under strict CSP
  try {
    const response = await fetch('/assets/rates.json', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    if (response.ok) {
      const liveData = await response.json()
      if (liveData && liveData.corridors && liveData.treasuryYields) {
        dataset = liveData
        const timestamp = typeof liveData.asOf === 'string' ? liveData.asOf.replace('T', ' ').replace('Z', ' UTC') : 'Live'
        feedStatusText = `Live rates loaded from /assets/rates.json · ${timestamp}`
        populateCorridorOptions()
        updateView()
      }
    }
  } catch {
    feedStatusText = 'Offline fallback rates active'
    updateView()
  }

  return () => {
    controller.abort()
    el.removeEventListener('culm-act', onAct)
  }
}
