// The trip the assistant plans: invented places' notes, times and prices for five days in Lisbon.
export const stop = (time, name, note, way) => ({ time, name, note, way })
export const days = [
  {
    title: 'Alfama on foot', date: 'Fri 14 May', blurb: 'Drop your bags, then climb slowly to the castle walls for the last light.', scene: 'roofs',
    parts: {
      morning: [stop('09:40', 'Land and drop bags', 'The guesthouse keeps luggage from nine.', 'Metro, red then blue line, 35 minutes.'), stop('11:30', 'Coffee on Rua dos Remédios', 'Sit outside. Order the almond tart.', 'A four minute walk downhill.')],
      afternoon: [stop('13:15', 'Grilled sardines at a tasca', 'No bookings, so arrive before the one thirty rush.', 'Six minutes on foot.'), stop('15:30', 'Tile museum', 'The long blue panorama is on the top floor.', 'Bus 794 from the river, 12 minutes.')],
      evening: [stop('19:20', 'Sunset at the castle walls', 'Go up at seven. The sun sets at 20:41.', 'Tram 28, or 15 minutes uphill.'), stop('21:30', 'Fado in a small room', 'Eleven tables. Nobody talks while someone sings.', 'Five minutes back down the steps.')],
    },
  },
  {
    title: 'Belém and the river', date: 'Sat 15 May', blurb: 'Cloisters early, custard tarts warm, then the river path back at an easy pace.', scene: 'river',
    parts: {
      morning: [stop('09:00', 'Jerónimos cloister', 'The first half hour is the quiet one.', 'Tram 15 from Cais do Sodré, 25 minutes.'), stop('10:45', 'Tarts, still warm', 'The sit-down rooms at the back move faster than the queue.', 'Three minutes on foot.')],
      afternoon: [stop('13:00', 'Lunch by the marina', 'Ask for the clams with coriander.', 'Eight minutes along the water.'), stop('14:45', 'Cycle back along the river', 'Flat the whole way, wind behind you.', 'Bikes from the dock by the tower, 40 minutes.')],
      evening: [stop('18:30', 'Rest', 'Nothing planned. You will want it.', 'You are already home.'), stop('20:30', 'Dinner in Campo de Ourique', 'Market hall, many counters, one long table.', 'Tram 28 to the last stop.')],
    },
  },
  {
    title: 'Sintra, uphill', date: 'Sun 16 May', blurb: 'Palaces in the mist. Take the early train and you will have the gardens nearly alone.', scene: 'hills',
    parts: {
      morning: [stop('08:10', 'Train from Rossio', 'Sit on the left for the aqueduct.', '40 minutes, every half hour.'), stop('09:30', 'Pena palace terraces', 'Terraces first, rooms after.', 'Bus 434 from the station.')],
      afternoon: [stop('13:00', 'Lunch in the old town', 'Soup and bread, then onwards.', '20 minutes downhill through the park.'), stop('14:30', 'The well at Regaleira', 'Walk down it, not up. The tunnels are lit.', 'Ten minutes on foot.')],
      evening: [stop('18:05', 'Train home', 'Buy the return in the morning.', '40 minutes to Rossio.'), stop('20:00', 'Something simple', 'The bar under the guesthouse does good toast.', 'Down one flight of stairs.')],
    },
  },
  {
    title: 'Sea day in Cascais', date: 'Mon 17 May', blurb: 'A short train, a cold swim, and the cliff path to the mouth of hell if you feel brave.', scene: 'beach',
    parts: {
      morning: [stop('09:30', 'Coast train', 'The right-hand side has the sea.', '33 minutes from Cais do Sodré.'), stop('10:30', 'Swim at Praia da Rainha', 'Small, sheltered and 16 degrees.', 'Four minutes from the station.')],
      afternoon: [stop('13:00', 'Fried fish in paper', 'Eat it on the wall.', 'Two streets back from the sand.'), stop('15:00', 'Cliff path', 'Paved, windy, one and a half kilometres.', 'Start at the marina.')],
      evening: [stop('17:40', 'Train back', 'Sun on the water the whole way.', '33 minutes.'), stop('20:00', 'Dinner at the counter', 'Six seats, booked in your name.', 'Nine minutes from the guesthouse.')],
    },
  },
  {
    title: 'Market and goodbye', date: 'Tue 18 May', blurb: 'One last wander through the flea market before the afternoon flight.', scene: 'tram',
    parts: {
      morning: [stop('09:00', 'Feira da Ladra', 'Tiles, records and old maps. Bargain kindly.', 'Seven minutes uphill.'), stop('11:00', 'Pack and settle up', 'Checkout is at noon.', 'You are already there.')],
      afternoon: [stop('13:10', 'Leave for the airport', 'Lunch after security is better than before it.', 'Metro, 35 minutes.'), stop('15:55', 'Fly home', 'Window seat on the right for the bridge.', 'Gate opens 15:10.')],
      evening: [stop('', '', '', ''), stop('', '', '', '')],
    },
  },
]

export const euro = n => `€${n.toLocaleString('en-IE')}`
const costs = [
  { line: 'Flights', note: 'Return, one cabin bag', each: 148, shared: false },
  { line: 'Guesthouse', note: '4 nights, one double per pair', each: 392, shared: true },
  { line: 'Food and drink', note: 'One good dinner, the rest easy', each: 210, shared: false, over: true },
  { line: 'Trains and trams', note: 'Day passes, Sintra and Cascais', each: 46, shared: false },
  { line: 'Tickets', note: 'Cloister, Pena, tile museum', each: 58, shared: false },
]
export const budget = people => {
  const rows = costs.map(c => {
    const total = c.shared ? c.each * Math.ceil(people / 2) : c.each * people
    return { line: c.line, note: c.note, each: euro(Math.round(total / people)), total: euro(total), over: !!c.over, sum: total }
  })
  const total = rows.reduce((n, r) => n + r.sum, 0)
  return { people, total, each: Math.round(total / people), rows }
}
/** The rows of the `costs` source: only the fields it declares. */
export const costRows = b => ({ rows: { costs: b.rows.map(({ sum, ...row }) => row) } })

export const areas = [
  { id: 'alfama', name: 'Alfama', tag: 'Old and steep', price: 98, facts: ['Steps everywhere, few lifts', 'Fado drifts up at night', '12 minutes to the river'], score: [9, 4, 6] },
  { id: 'principe', name: 'Príncipe Real', tag: 'Leafy and central', price: 126, facts: ['Flat streets, big trees', 'Best for long dinners', '18 minutes to the river'], score: [7, 8, 7] },
  { id: 'belem', name: 'Belém', tag: 'Wide and calm', price: 89, facts: ['Parks and open water', 'Quiet after nine', 'On the river, 25 minutes out'], score: [6, 9, 9] },
]
export const pins = [
  { id: 'castle', name: 'Castle walls', at: [58, 40], note: 'Day 1, 19:20. The climb is worth it for the light.' },
  { id: 'tiles', name: 'Tile museum', at: [82, 17], note: 'Day 1, 15:30. Bus 794 stops outside.' },
  { id: 'sodre', name: 'Cais do Sodré', at: [45, 62], note: 'Days 2 and 4. Trams west and the coast train.' },
  { id: 'belem', name: 'Belém', at: [11, 74], note: 'Day 2, 09:00. Cloister first, tarts second.' },
]
