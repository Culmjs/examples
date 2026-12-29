// A stand-in for a language model. It is deterministic, answers in outline lines, and makes the mistakes models make:
// a kind that does not exist, a wrong style key, a wrong field, a select, a used id, a form without its button, an answer cut off.
import { cash, column, hire, hireData, money, VAT } from './books.mjs'

const thousands = p => Math.round(p / 1000) / 100
const item = field => `runs=[{"text":"","bind":{"from":"item","field":"${field}"}}]`
const site = field => `runs=[{"text":"","bind":{"from":"site","field":"${field}"}}]`
const label = field => `$bind={"label":{"from":"item","field":"${field}"}}`
const FADED = 'color={"style":"faded"}'
const PENCIL = 'color={"style":"pencil"}'
const RULE = 'borderTop={"width":1,"color":{"style":"rule"}}'
const GROW = '$slot={"grow":1}'
const PLAIN = `border={"width":1,"color":{"style":"rule"}} radius=2 padding=[8,14,8,14] weight=600 size=14`

// a chart is one picture that shrinks with its column, so a phone gets a small one with fewer labels
const chart = (layout, kind, name, labels, series, height = 250) =>
  `label="${name}" geometry=${JSON.stringify({
    type: 'chart',
    chart: kind,
    view: [layout === 'phone' ? 358 : 720, height],
    legend: series.length > 1,
    labels,
    series,
  })} | width=fill`

const flow = layout => {
  const { months } = cash()
  return chart(
    layout,
    'bar',
    'Money in and money out by month, July to December, in thousands of pounds',
    months.map(m => m.name),
    [
      { name: 'Money in', values: months.map(m => thousands(m.into)), color: 'brand' },
      { name: 'Money out', values: months.map(m => thousands(m.out)), color: { style: 'pencil' } },
    ],
  )
}

/** Change against today: a chart's axis always holds 0, so a balance near £21,000 would draw as a flat line. */
export const hireChart = (plan, layout) =>
  JSON.stringify({
    type: 'chart',
    chart: 'bar',
    view: [layout === 'phone' ? 358 : 720, 200],
    labels: plan.weeks.slice(1).map((_, i) => layout === 'phone' ? (i % 3 ? '' : `${i + 1}`) : `wk ${i + 1}`),
    series: [
      {
        name: 'Change',
        values: plan.weeks.slice(1).map(w => Math.round((w - plan.weeks[0]) / 100)),
        color: plan.weekly < 0 ? { style: 'pencil' } : 'brand',
      },
    ],
  })

const c = cash()
const plan = hire({ hours: 12, rate: 12.6, sales: 300 })
const words = hireData(plan)

/** `text` is what the model writes; `cut` says it hit its length limit part-way through. */
const replies = layout => ({
  cash: {
    text: `column.head | gap=6
 text.bal textStyle=figure "${money(c.balance)}"
 text.sub textStyle=body In the bank on 30 December, ${money(c.balance - c.opening)} more than on 1 July.
chart.flow type=bar ${c.months.map(m => m.name).join(' ')}
text.cap textStyle=note | fontSize=13 In thousands of pounds, by month.
details.figures marker=chevron summary="See the figures" | size=14
${c.months.map(m => ` row | justify=between gap=16 padding=[8,0,8,0] ${RULE}
  text $slot={"grow":1} ${m.name}
  text textStyle=sum "${column(m.into)}"
  text textStyle=sum "${column(m.out)}"`).join('\n')}
column.notes | gap=10 ${RULE} padding=[18,0,0,0]
 text textStyle=title August is the only month you spent more than you took.
 text textStyle=body You were ${money(-(c.months[1].into - c.months[1].out))} short, because the autumn seed order was paid early.
 text textStyle=body December took ${money(c.months[5].into)}, your best month of the six.
button.more link={"url":"#ask-owed"} $slot={"align":"start"} | ${PLAIN} Who still owes me?
`,
    repair: {
      flow: `shape.flow ^homeroot:1 ${flow(layout)}\n`,
      cap: `text.cap ^homeroot:2 textStyle=note In thousands of pounds, by month.\n`,
    },
  },
  owed: {
    text: `column.head | gap=6
 text.total textStyle=figure ${site('owed.total')}
 text.count textStyle=body ${site('owed.count')}
list.owing $repeat={"source":"invoices"} | gap=0
 row.r | gap=16 justify=between align=center padding=[14,0,14,0] ${RULE}
  column ${GROW} | gap=2
   text ${item('customer')} | weight=600
   text textStyle=note ${item('detail')}
  text.late textStyle=note ${item('late')} | ${PENCIL}
  text.amount textStyle=sum ${item('amount')} | textAlign=right
text.tip textStyle=note "Reminders go out under your shop’s name. Nothing is sent until you press."
`,
    repair: {
      owing: `list.owing ^homeroot:1 $repeat={"source":"invoices"} | gap=0
 column.r | gap=8 padding=[14,0,14,0] ${RULE}
  row | gap=16 justify=between align=start
   column | gap=2
    text ${item('client')} | weight=600
    text textStyle=note ${item('detail')}
   column | gap=2 align=end
    text.amount textStyle=sum ${item('amount')}
    text.late textStyle=note ${item('late')} | ${PENCIL}
  row | gap=8
   button.remind !remind="Send this customer a reminder" ${label('remind')} | ${PLAIN}
   button.paid !paid="Mark this invoice paid" ${label('paid')} | ${PLAIN}
`,
    },
  },
  hire: {
    text: `column.head | gap=6
 text.lead textStyle=title What a part-timer would do to your cash
 text.hint textStyle=note Change the figures and work it out again. Your books are not touched.
form.plan !hire="Work out the cost of a new person" | gap=14
 field.hours key=hours input=select options=["8","12","16"] required Hours a week
 field.rate key=rate input=number value=12.6 required Pay an hour, in pounds
 field.sales key=sales input=number value=300 required Extra sales a week, in pounds
 button.go $slot={"align":"start"} Work it out
column.result | gap=6 ${RULE} padding=[18,0,0,0]
 text.end textStyle=figure "${words.end}"
 text.why textStyle=body ${words.why}
 text.even textStyle=body ${words.even}
shape.line label="Change in the bank balance over 13 weeks, in pounds" geometry=${hireChart(plan, layout)} | width=fill
text.axis textStyle=note Change in your bank balance from today, in pounds, week by week.
`,
    repair: {
      plan: `form.plan ^homeroot:1 !hire="Work out the cost of a new person" | gap=14
 field.hours key=hours input=number value="12" required Hours a week
 field.rate key=rate input=text value="12.60" required Pay an hour, in pounds
 field.sales key=sales input=number value="300" required Extra sales a week, in pounds
 button.go $slot={"align":"start"} Work it out
`,
    },
  },
  close: {
    text: `column.head | gap=6
 text.lead textStyle=title Closing December
 text.left textStyle=body ${site('close.left')}
list.jobs $repeat={"source":"checks"} | gap=0
 row.job | gap=16 justify=between align=center padding=[14,0,14,0] ${RULE}
  column | gap=2
   text ${item('task')} | weight=600
   text textStyle=note ${item('note')}
  button.tick !tick="Tick this job on or off" ${label('button')} | ${PLAIN} minWidth={"n":104,"unit":"px"}
form.memo !memo="Keep a note for the accountant"
 field.words key=memo name=message Note for your accountant
text.left textStyle=note Closing locks the month. You can reopen it from Settings.
`,
    repair: {
      memo: `form.memo !memo="Keep a note for the accountant" | gap=12
 field.words key=memo name=message Note for your accountant
 button.keep $slot={"align":"start"} Keep note
`,
      left: `text.lock textStyle=note Closing locks the month. You can reopen it from Settings.\n`,
    },
  },
  vat: {
    text: `column.head | gap=6
 text.due textStyle=figure "${money(VAT.sales - VAT.purchases)}"
 text.when textStyle=body To pay by ${VAT.due}, for October to December.
column.sums | gap=0
 row | justify=between padding=[10,0,10,0] ${RULE}
  text VAT on your sales
  text textStyle=sum "${money(VAT.sales)}"
 row | justify=between padding=[10,0,10,0] ${RULE}
  text VAT you can claim back
  text textStyle=sum "−${money(VAT.purchases)}"
text.set textStyle=body You hold enough to pay it. After VAT and January’s rent you would have £14,5`,
    cut: true,
    resume: `text.set textStyle=body You hold enough to pay it. After VAT and January’s rent you would have ${money(c.balance - (VAT.sales - VAT.purchases) - 185000)} left.
`,
  },
  till: {
    text: `column.head | gap=6
 text.total textStyle=figure ${site('till.total')}
 text.count textStyle=body ${site('till.count')}
shape.trace ${chart(layout, 'spark', 'Sales so far today', [], [{ values: [0, 0], color: 'brand' }], 120)}
list.sales $repeat={"source":"sales"} | gap=0
 row | gap=16 padding=[9,0,9,0] ${RULE}
  text textStyle=sum ${item('time')} | color={"style":"faded"}
  text ${item('item')} ${GROW}
  text textStyle=sum ${item('amount')}
button.stop !stop="Stop following the till" $slot={"align":"start"} | ${PLAIN} Stop following
`,
  },
  unknown: {
    text: `text textStyle=title I can’t answer that from these books.
text textStyle=body This demonstration follows a script. It knows your cash, what you are owed, a new hire, the month end, VAT and today’s till.
`,
  },
})

const ASK = [
  ['owed', /owe|invoice|overdue|chase|paid/i],
  ['hire', /hire|take on|part.?time|staff|wage|what if/i],
  ['close', /close|month.?end|checklist|december/i],
  ['vat', /vat|tax/i],
  ['till', /till|today|sales/i],
  ['cash', /cash|bank|money|doing/i],
]
export const topicOf = question => ASK.find(([, re]) => re.test(question))?.[0] ?? 'unknown'

/** Cuts bytes, not characters, so a piece may end inside a £, a word, a number or an indent. */
async function* drip(text, pace) {
  const bytes = new TextEncoder().encode(text)
  let seed = bytes.length
  for (let i = 0; i < bytes.length;) {
    seed = (seed * 48271) % 2147483647
    const n = 1 + (seed % 37)
    if (pace) await new Promise(r => setTimeout(r, pace))
    yield bytes.subarray(i, (i += n))
  }
}

export const answer = (topic, { pace, layout }) => {
  const { text, cut = false } = replies(layout)[topic]
  return { bytes: drip(text, pace), cut }
}

/** The second turn: it is given each refusal, and writes the refused sections again. */
export const repair = (topic, refusals, cut, { pace, layout }) => {
  const { repair = {}, resume = '' } = replies(layout)[topic]
  const again = refusals.map(r => repair[/^\w+\.(\w+)/.exec(r.wrote)?.[1]] ?? '')
  return { bytes: drip(again.join('') + (cut ? resume : ''), pace), cut: false }
}
