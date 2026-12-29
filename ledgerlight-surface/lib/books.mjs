// The shop's books, in pence. Every figure the copilot shows is worked out here.
export const SHOP = 'Pell & Daughter'
export const TODAY = '30 December'

const MONTHS = [
  ['Jul', 1842000, 1698000],
  ['Aug', 1726000, 1811000],
  ['Sep', 1988000, 1824000],
  ['Oct', 2134000, 2048000],
  ['Nov', 2491000, 2235000],
  ['Dec', 3127500, 2506000],
]
const OPENING = 940000
export const RENT = { amount: 185000, day: '1 January' }
export const VAT = { sales: 1291750, purchases: 804300, due: '7 February' }

export const money = p =>
  `${p < 0 ? '−' : ''}£${(Math.abs(p) / 100).toLocaleString('en-GB', {
    minimumFractionDigits: p % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`
/** Always two decimals, for columns that are read downwards. */
export const column = p =>
  `${p < 0 ? '−' : ''}${(Math.abs(p) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`

export const cash = () => {
  let balance = OPENING
  const months = MONTHS.map(([name, into, out]) => ({
    name,
    into,
    out,
    balance: (balance += into - out),
  }))
  return { opening: OPENING, months, balance }
}

const INVOICES = [
  ['1041', 'Marlow Road Allotments', 48250, '12 November', 48],
  ['1047', 'The Copper Kettle', 31600, '24 November', 36],
  ['1052', 'St Hilda’s School', 126400, '2 December', 28],
  ['1058', 'Okafor Joinery', 72915, '11 December', 19],
  ['1063', 'Quayside Lettings', 18840, '21 December', 9],
]
const CHECKS = [
  ['bank', 'Match the bank feed', '212 of 214 lines matched', true],
  ['till', 'Count the till float', 'Counted £150.00 on 29 December', true],
  ['bills', 'Enter supplier bills', 'Two bills from Harrow Seeds are missing', false],
  ['stock', 'Value the stock', 'Last valued 30 November', false],
  ['wages', 'Post the wages', 'Payroll for Ada and Joan', false],
]

/** One person's copy, so a press in one session never shows in another. */
export const openBooks = () => ({
  invoices: INVOICES.map(([no, client, pence, due, days]) => ({
    no,
    client,
    pence,
    due,
    days,
    reminded: false,
  })),
  checks: CHECKS.map(([key, task, note, done]) => ({ key, task, note, done })),
  sales: [],
})

export const rowsOf = books => ({
  rows: {
    invoices: books.invoices.map(i => ({
      no: i.no,
      client: i.client,
      amount: column(i.pence),
      detail: `No. ${i.no}, due ${i.due}`,
      late: `${i.days} days`,
      remind: i.reminded ? 'Reminded today' : 'Send reminder',
      paid: 'Mark paid',
    })),
    checks: books.checks.map(c => ({
      key: c.key,
      task: c.task,
      note: c.note,
      button: c.done ? '✓ Done' : 'Tick off',
      done: c.done,
    })),
    sales: books.sales
      .slice(-6)
      .reverse()
      .map(s => ({ no: s.no, time: s.time, item: s.item, amount: column(s.pence) })),
  },
  // one setData carries the rows and the figures above them, so the two never disagree on the page
  values: {
    'owed.total': money(owed(books).total),
    'owed.count': owed(books).count === 1 ? 'One customer still owes you' : `${owed(books).count} customers still owe you`,
    'close.left': left(books) === 0 ? 'Everything is done. December can be closed.' : `${left(books)} of ${books.checks.length} jobs left before December can be closed.`,
    'till.total': money(books.sales.reduce((a, s) => a + s.pence, 0)),
    'till.count': `${books.sales.length} sales since nine o’clock`,
  },
})
const left = books => books.checks.filter(c => !c.done).length

export const owed = books => ({
  total: books.invoices.reduce((a, i) => a + i.pence, 0),
  count: books.invoices.length,
})

/** Thirteen weeks from today: what a new person costs against the sales they bring. */
export const hire = ({ hours, rate, sales }) => {
  const start = cash().balance
  // employer's pension at 3%; no National Insurance is due at these earnings in this sketch
  const cost = Math.round(hours * rate * 100 * 1.03)
  const weekly = Math.round(sales * 100 * 0.42) - cost
  const weeks = Array.from({ length: 14 }, (_, i) => start + weekly * i)
  return { cost, weekly, weeks, end: weeks.at(-1), even: Math.ceil(cost / 42) }
}

/** The three sentences under the form, for the first answer and for every one after it. */
export const hireData = plan => ({
  end: money(plan.end),
  why: `In the bank after 13 weeks. Each week costs ${money(plan.cost)} in pay and changes your cash by ${money(plan.weekly)}.`,
  even: `To break even they need to bring in ${money(plan.even * 100)} of extra sales a week.`,
})

const ITEMS = [
  ['Broad bean seed, 2 packs', 590],
  ['Brass hinge, 75 mm', 845],
  ['Kindling net', 650],
  ['Paraffin, 4 litres', 1495],
  ['Galvanised bucket', 1125],
  ['Key cut', 600],
  ['Masonry drill set', 2250],
  ['Suet blocks, 6', 720],
]
export const ring = (books, n) => {
  const [item, pence] = ITEMS[(n * 5 + 3) % ITEMS.length]
  const t = 9 * 60 + 2 + n * 7
  const time = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
  books.sales.push({ no: String(n + 1), time, item, pence })
}
