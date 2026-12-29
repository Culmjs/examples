// Curated Mediterranean destination datasets and Culm Surface JSONL operation generator.

export const DESTINATIONS = {
  cyclades: {
    id: 'cyclades',
    label: 'Cyclades',
    region: 'Sifnos & Santorini, Greece',
    coordinates: '36.97° N · 24.71° E',
    season: 'May – October · Meltemi Calm',
    heroAsset: 'cyclades_vista',
    heroAlt: 'Whitewashed Aegean coastal steps and terracotta pot overlooking deep cobalt sea',
    title: 'Whitewashed Terraces & Aegean Coves',
    deckByVibe: {
      slow: 'Unhurried days between Sifnos pottery trails, cliffside saltwater swims, and twilight ferries gliding across cobalt water.',
      culinary: 'Clay-pot revithada roasted overnight, volcanic Assyrtiko tastings at dusk, and harbor-edge grilled red mullet.',
      craft: 'Cycladic lime-plaster vernacular, sixth-generation ceramic workshops in Vathi, and sunlit stone chapels.',
    },
    stays: [
      {
        id: 'kyanthi',
        title: 'Kyanthi Steps Suites',
        region: 'Poulati · Sifnos',
        photo: 'kastro_steps',
        summary: 'Seven limestone suites carved above a tranquil cove, linked by bougainvillea-draped steps and an infinity horizon pool.',
        rate: '€580 / night',
        alt: 'Whitewashed Cycladic stone staircase with cobalt shuttered doorway and pink bougainvillea',
      },
      {
        id: 'thalorea',
        title: 'Thalorea Cliff House',
        region: 'Oia · Santorini',
        photo: 'oia_domes',
        summary: 'Restored nineteenth-century vaulted cave residences opening directly onto sunlit caldera terraces and private dining.',
        rate: '€790 / night',
        alt: 'Aegean cobalt domes and whitewashed caldera houses overlooking shimmering sea',
      },
    ],
    moments: [
      {
        id: 'kaiki',
        window: 'Day 02 · 17:30 Golden Hour',
        title: 'Private Wooden Kaiki to Poliegos',
        note: 'Sail across uninhabited white-chalk bays with chilled volcanic white wine, caper leaves, and a deck swim before sunset.',
      },
      {
        id: 'vathi',
        window: 'Day 04 · 10:00 Morning Studio',
        title: 'Wood-Fired Kiln Visit in Vathi',
        note: 'Private throwing session with a fourth-generation Sifnian potter followed by slow-baked chickpeas at the jetty.',
      },
    ],
    stopsByVibe: {
      slow: [
        { id: 'cy1', day: 'Day 01', timing: '16:30', title: 'Kastro Clifftop Promenade & Aperitivo', place: 'Kastro · Sifnos', detail: 'Sunset vermouth on a whitewashed stone ledge above the Chapel of the Seven Martyrs.', reserved: true },
        { id: 'cy2', day: 'Day 02', timing: '11:00', title: 'Private Kaiki Anchor at Chrysopigi', place: 'South Coast · Sifnos', detail: 'Long swim off flat marble rocks with onboard olive-oil mezze.', reserved: true },
        { id: 'cy3', day: 'Day 03', timing: '19:30', title: 'Candlelit Harbor Table at Nine Lanterns', place: 'Platis Gialos · Sifnos', detail: 'Sea urchin crudo, charred octopus, and chilled Cycladic rosé by the waterline.', reserved: false },
        { id: 'cy4', day: 'Day 04', timing: '09:30', title: 'Morning Sea Crossing to Oia Caldera', place: 'Ammoudi Bay · Santorini', detail: 'Private rib boat transfer directly below your cliffside suite.', reserved: false },
      ],
      culinary: [
        { id: 'cy1', day: 'Day 01', timing: '18:00', title: 'Volcanic Vineyard Cellar Tasting', place: 'Pyrgos · Santorini', detail: 'Basket-trained ungrafted Assyrtiko vines poured beside aged Cycladic arseniko cheese.', reserved: true },
        { id: 'cy2', day: 'Day 02', timing: '13:00', title: 'Wood-Oven Chickpea Lunch by the Boathouse', place: 'Seralia Cove · Sifnos', detail: 'Zero-waste coastal kitchen built into a stone boathouse.', reserved: true },
        { id: 'cy3', day: 'Day 03', timing: '10:30', title: 'Wild Capers & Honey Foraging Walk', place: 'Artemonas Hills · Sifnos', detail: 'Guided thyme-ridge walk with a local beekeeper and pastry tasting.', reserved: false },
        { id: 'cy4', day: 'Day 04', timing: '20:00', title: 'Fisherman Catch Supper on Ammoudi Pier', place: 'Oia · Santorini', detail: 'Line-caught scorpionfish roasted whole with lemon oil and wild greens.', reserved: false },
      ],
      craft: [
        { id: 'cy1', day: 'Day 01', timing: '10:30', title: 'Ceramics Atelier & Wood Kiln Firing', place: 'Vathi Bay · Sifnos', detail: 'Meet the master potters shaping traditional tsikalia clay vessels on kick-wheels.', reserved: true },
        { id: 'cy2', day: 'Day 02', timing: '16:00', title: 'Lime-Plaster Vernacular Architecture Walk', place: 'Apollonia & Artemonas', detail: 'Explore neoclassical captains’ mansions and hand-painted marble thresholds.', reserved: true },
        { id: 'cy3', day: 'Day 03', timing: '11:30', title: 'Hand-Loomed Linen Studio Visit', place: 'Megalochori · Santorini', detail: 'Natural indigo and olive-leaf dyed coastal textiles.', reserved: false },
        { id: 'cy4', day: 'Day 04', timing: '18:30', title: 'Caldera Sketching & Twilight Aperitivo', place: 'Oia · Santorini', detail: 'Private terrace overlooking the blue domes as the evening bells chime.', reserved: false },
      ],
    },
  },
  italia: {
    id: 'italia',
    label: 'Italian Riviera',
    region: 'Liguria & Venetian Lagoon, Italy',
    coordinates: '44.10° N · 9.72° E',
    season: 'April – October · Citrus Harvest',
    heroAsset: 'liguria_cliff',
    heroAlt: 'Ochre and terracotta cliffside Italian coastal village perched above dark blue sea',
    title: 'Ochre Cliffs, Stone Harbors & Lagoon Palazzi',
    deckByVibe: {
      slow: 'Morning espresso above pastel harbors, private Riva runs between rocky coves, and tranquil twilight canals.',
      culinary: 'Mortar-crushed basil pesto, Sciacchetrà terraced vineyards, and lagoon cicchetti poured straight from the cask.',
      craft: 'Hand-painted trompe-l’oeil facades, wooden Riva boatyards, and Venetian glassblowing ateliers off the tourist map.',
    },
    stays: [
      {
        id: 'palazzo',
        title: 'Palazzo Ca’ di Pietra',
        region: 'Dorsoduro · Venice',
        photo: 'canal_palazzo',
        summary: 'Sixteenth-century terracotta palazzo opening onto a quiet side canal, with private wooden boat arrival and garden courtyard.',
        rate: '€640 / night',
        alt: 'Warm terracotta and ochre Venetian canal palazzi with moored wooden boats',
      },
      {
        id: 'tredici',
        title: 'Villa Tredici Gradini',
        region: 'Portovenere · Liguria',
        photo: 'cliff_pool',
        summary: 'Sea-sculpted stone terraces and cantilevered saltwater pool suspended high above the deep Ligurian horizon.',
        rate: '€720 / night',
        alt: 'Sunlit cliffside infinity pool overlooking deep Mediterranean sea',
      },
    ],
    moments: [
      {
        id: 'riva',
        window: 'Day 02 · 11:00 Coastal Run',
        title: 'Vintage Wooden Launch along Cinque Terre',
        note: 'Glide past vertical terraced vineyards and anchor inside hidden pine-framed grottoes unreachable by road.',
      },
      {
        id: 'lagoon',
        window: 'Day 04 · 18:00 Evening Tide',
        title: 'Private Lagoon Crossing to Mazzorbo',
        note: 'Arrive by mahogany launch for a walled-vineyard dinner celebrating rare golden Dorona grapes.',
      },
    ],
    stopsByVibe: {
      slow: [
        { id: 'it1', day: 'Day 01', timing: '17:00', title: 'Harbor Wall Aperitivo & Focaccia', place: 'Manarola · Liguria', detail: 'Chilled Vermentino poured on sun-warmed slate steps as fishing skiffs return.', reserved: true },
        { id: 'it2', day: 'Day 02', timing: '11:30', title: 'Saltwater Cliff Swim & Pine Shade Lunch', place: 'Portovenere · Liguria', detail: 'Private boat mooring below San Pietro headland with ligurian anchovies and lemon.', reserved: true },
        { id: 'it3', day: 'Day 03', timing: '15:30', title: 'First-Class Scenic Rail to the Lagoon', place: 'Santa Lucia · Venice', detail: 'Direct private water-taxi transfer straight to Palazzo Ca’ di Pietra.', reserved: false },
        { id: 'it4', day: 'Day 04', timing: '08:30', title: 'Dawn Row through Quiet Back Canals', place: 'Dorsoduro · Venice', detail: 'Glide beneath stone footbridges before the city shutters open.', reserved: false },
      ],
      culinary: [
        { id: 'it1', day: 'Day 01', timing: '11:00', title: 'Steep-Slope Sciacchetrà Vineyard Walk', place: 'Volastra · Liguria', detail: 'Taste dry coastal whites and amber passito overlooking the cliffside.', reserved: true },
        { id: 'it2', day: 'Day 02', timing: '13:30', title: 'Marble-Mortar Pesto & Trofie Lunch', place: 'Tellaro · Liguria', detail: 'Hands-on coastal kitchen session with fresh sweet basil and aged Parmigiano.', reserved: true },
        { id: 'it3', day: 'Day 03', timing: '19:00', title: 'Bacaro Cicchetti Crawl in Cannaregio', place: 'Venice', detail: 'Three historic wine bars pouring natural Veneto whites and crisp lagoon sardines.', reserved: false },
        { id: 'it4', day: 'Day 04', timing: '20:30', title: 'Walled Vineyard Tasting Menu', place: 'Mazzorbo · Lagoon', detail: 'Salt-marsh herbs, lagoon crab, and rare estate-grown Dorona.', reserved: false },
      ],
      craft: [
        { id: 'it1', day: 'Day 01', timing: '10:00', title: 'Ligurian Trompe-l’Oeil Facade Study', place: 'Camogli · Liguria', detail: 'Architectural walk exploring painted stone moldings and slate portals.', reserved: true },
        { id: 'it2', day: 'Day 02', timing: '14:30', title: 'Traditional Gozzo Boatbuilder Visit', place: 'Sestri Levante', detail: 'Step inside a cedar-scented shipyard still planking curved coastal hulls by hand.', reserved: true },
        { id: 'it3', day: 'Day 03', timing: '16:00', title: 'Hand-Printed Silk Velvet Looms', place: 'San Polo · Venice', detail: 'Private appointment at an eighteenth-century jacquard weaving house.', reserved: false },
        { id: 'it4', day: 'Day 04', timing: '10:30', title: 'Contemporary Murano Furnace Studio', place: 'Murano · Venice', detail: 'Watch architectural ribbed-glass vessels blown freehand in small editions.', reserved: false },
      ],
    },
  },
  catalonia: {
    id: 'catalonia',
    label: 'Catalan Coast',
    region: 'Barcelona & Costa Brava, Spain',
    coordinates: '41.39° N · 2.17° E',
    season: 'May – November · Warm Terracotta Light',
    heroAsset: 'catalan_aerial',
    heroAlt: 'Golden-hour terracotta roofs and chamfered city blocks of Barcelona from above',
    title: 'Modernisme Courtyards & Pine-Lined Calas',
    deckByVibe: {
      slow: 'Sun-dappled Eixample roof terraces, morning sea swims in Empordà coves, and late vermouth under plane trees.',
      culinary: 'Charcoal-grilled Palamós prawns, Priorat mineral reds, and market counters overflowing with heirloom tomatoes.',
      craft: 'Ceramic trencadís mosaics, Catalan vault brickwork, and coastal potteries nestled in Bisbal d’Empordà.',
    },
    stays: [
      {
        id: 'casa',
        title: 'Casa del Jardí Modernista',
        region: 'Eixample · Barcelona',
        photo: 'modernisme_house',
        summary: 'Restored 1906 residence featuring mosaic loggias, hand-pressed hydraulic tiles, and a quiet citrus courtyard.',
        rate: '€510 / night',
        alt: 'Honey-stone Catalan modernisme architecture with blue ceramic tiles and distant sea',
      },
      {
        id: 'begur',
        title: 'Hotel Garsa Blava',
        region: 'Aiguablava · Costa Brava',
        photo: 'cliff_pool',
        summary: 'Terraced stone sanctuary above turquoise pine-fringed coves with direct footpath access to the coastal Camí de Ronda.',
        rate: '€620 / night',
        alt: 'Cliffside infinity pool overlooking deep Mediterranean sea and umbrellas',
      },
    ],
    moments: [
      {
        id: 'ronda',
        window: 'Day 02 · 09:00 Coastal Path',
        title: 'Private Camí de Ronda Walk & Sea Lunch',
        note: 'Follow stone cliff paths scented with Aleppo pine straight down to a cove-side rice kitchen.',
      },
      {
        id: 'bisbal',
        window: 'Day 04 · 16:00 Empordà Hills',
        title: 'Glazed Terracotta Studio in La Bisbal',
        note: 'Select custom ochre tableware straight from the kiln before sunset aperitifs in Peratallada.',
      },
    ],
    stopsByVibe: {
      slow: [
        { id: 'ca1', day: 'Day 01', timing: '18:00', title: 'Chamfered Courtyard Vermouth & Olives', place: 'Eixample · Barcelona', detail: 'House-infused vermouth served over hand-cut ice beneath terracotta awnings.', reserved: true },
        { id: 'ca2', day: 'Day 02', timing: '10:30', title: 'Morning Swim at Cala Aiguablava', place: 'Begur · Costa Brava', detail: 'Clear shallow cove sheltered by red granite cliffs and umbrella pines.', reserved: true },
        { id: 'ca3', day: 'Day 03', timing: '14:00', title: 'Long Arroz Caldoso Lunch by the Rocks', place: 'Calella de Palafrugell', detail: 'Braised coastal lobster rice enjoyed under canvas shade.', reserved: false },
        { id: 'ca4', day: 'Day 04', timing: '19:00', title: 'Medieval Stone Village Dusk Stroll', place: 'Peratallada · Empordà', detail: 'Honey-colored sandstone alleys glowing in warm evening light.', reserved: false },
      ],
      culinary: [
        { id: 'ca1', day: 'Day 01', timing: '12:00', title: 'Santa Caterina Market Counter Tasting', place: 'Born · Barcelona', detail: 'Jamón Ibérico de bellota, anchovies from L’Escala, and crisp Cava Brut Nature.', reserved: true },
        { id: 'ca2', day: 'Day 02', timing: '14:00', title: 'Palamós Red Prawns over Vine Embers', place: 'Palamós Harbor', detail: 'Straight off the afternoon auction boats, finished with flaky sea salt.', reserved: true },
        { id: 'ca3', day: 'Day 03', timing: '17:30', title: 'Biodynamic Empordà Estate Cellar', place: 'Garriguella · Costa Brava', detail: 'Old-vine Garnatxa Blanca paired with sheep’s milk tupí cheese.', reserved: false },
        { id: 'ca4', day: 'Day 04', timing: '20:30', title: 'Wood-Fired Coastal Kitchen Table', place: 'Palafrugell', detail: 'Seasonal Catalan tasting menu celebrating sea and mountain.', reserved: false },
      ],
      craft: [
        { id: 'ca1', day: 'Day 01', timing: '09:30', title: 'Early-Access Modernisme Courtyard Tour', place: 'Eixample · Barcelona', detail: 'Private architect-led study of Catalan vaults, wrought iron, and stained glass.', reserved: true },
        { id: 'ca2', day: 'Day 02', timing: '15:00', title: 'Hydraulic Mosaic Tile Workshop', place: 'Gràcia · Barcelona', detail: 'See pigmented cement tiles pressed in brass molds using nineteenth-century presses.', reserved: true },
        { id: 'ca3', day: 'Day 03', timing: '11:00', title: 'Empordà Ceramics & Terracotta Kilns', place: 'La Bisbal d’Empordà', detail: 'Tour studio archives of cobalt-and-ochre glazed coastal stoneware.', reserved: false },
        { id: 'ca4', day: 'Day 04', timing: '16:30', title: 'Mediterranean Sculpture Garden Visit', place: 'Cap Roig · Costa Brava', detail: 'Botanical cliff terraces framing coastal stone sculpture.', reserved: false },
      ],
    },
  },
}

export const VIBES = [
  { id: 'slow', label: 'Slow Coastal', subtitle: 'Harbor swims & long lunches' },
  { id: 'culinary', label: 'Culinary & Wine', subtitle: 'Vineyards & coastal tables' },
  { id: 'craft', label: 'Architecture & Craft', subtitle: 'Villas, kilns & studios' },
]

export function makeStopRows(stops) {
  return {
    rows: {
      stops: stops.map(s => ({
        id: s.id,
        day: s.day,
        timing: s.timing,
        title: s.title,
        place: s.place,
        detail: s.detail,
        status: s.reserved ? 'Confirmed' : 'Optional',
        ctaLabel: s.reserved ? 'Confirmed ✓' : 'Add to route',
      })),
    },
  }
}

/**
 * Generates ordered Culm Surface JSONL operations for `surface.stream()`.
 * Every line is one valid SurfaceOp (without `tree` it goes to the home page).
 * Inserts all sections before the pre-seeded `required: true` `termsnotice` node.
 */
export function buildItineraryStreamOps({
  destId,
  vibeId,
  nights,
  guests,
  selectedStayId,
  pinnedMomentIds,
}) {
  const dest = DESTINATIONS[destId]
  const vibe = VIBES.find(v => v.id === vibeId) ?? VIBES[0]
  const deck = dest.deckByVibe[vibeId] ?? dest.deckByVibe.slow
  const selectedStay = dest.stays.find(s => s.id === selectedStayId) ?? dest.stays[0]

  const ops = [
    // 1. Editorial Hero Section (a fluid heading and a `12vw` accent bar, both rewritten to pixels per layout)
    {
      op: 'add',
      parent: 'homeroot',
      index: 0,
      node: {
        id: 'hero',
        kind: 'column',
        name: 'Itinerary Hero',
        slot: {},
        style: {
          base: { gap: 14 },
        },
        children: [
          {
            id: 'herotitle',
            kind: 'text',
            name: 'Destination Title',
            slot: {},
            props: { level: 'h1', runs: [{ text: dest.title }] },
            style: {
              base: {
                font: 'cat:newsreader',
                fluidSize: { min: 26, max: 44, vw: 4 },
                weight: 500,
                lineHeight: 1.06,
                letterSpacing: -0.025,
                color: 'ink',
                balance: true,
              },
            },
          },
          {
            id: 'herobar',
            kind: 'box',
            name: 'Coastal Accent Rule',
            slot: {},
            style: {
              base: {
                width: { n: 12, unit: 'vw' },
                height: { n: 3, unit: 'px' },
                bg: 'accent',
                radius: 999,
              },
            },
          },
          {
            id: 'herosub',
            kind: 'text',
            name: 'Editorial Deck',
            slot: {},
            props: { level: 'p', runs: [{ text: deck }] },
            style: {
              base: {
                size: 16,
                lineHeight: 1.6,
                color: { style: 'olive-muted' },
                maxWidth: { n: 64, unit: 'ch' },
              },
            },
          },
          {
            id: 'herometa',
            kind: 'row',
            name: 'Voyage Metadata Strip',
            slot: {},
            style: {
              base: {
                gap: 18,
                wrap: true,
                align: 'center',
                padding: [6, 0, 4, 0],
              },
              phone: {
                align: 'start',
                gap: 6,
              },
            },
            children: [
              {
                id: 'metaregion',
                kind: 'text',
                name: 'Region',
                slot: {},
                props: { level: 'span', runs: [{ text: dest.region }] },
                style: {
                  base: {
                    font: 'cat:dm-sans',
                    size: 13,
                    weight: 600,
                    color: 'brand',
                  },
                },
              },
              {
                id: 'metaparty',
                kind: 'text',
                name: 'Party',
                slot: {},
                props: {
                  level: 'span',
                  runs: [{ text: `${nights} nights · ${guests} guests · ${vibe.label}` }],
                },
                style: {
                  base: {
                    size: 13,
                    color: 'ink',
                  },
                },
              },
              {
                id: 'metacoord',
                kind: 'text',
                name: 'Coordinates',
                slot: {},
                props: { level: 'span', runs: [{ text: `${dest.coordinates} · ${dest.season}` }] },
                style: {
                  base: {
                    font: 'cat:jetbrains-mono',
                    size: 11,
                    color: { style: 'olive-muted' },
                  },
                },
              },
            ],
          },
          {
            id: 'heroimg',
            kind: 'image',
            name: 'Coastal Hero Picture',
            slot: {},
            props: {
              assetId: dest.heroAsset,
              alt: dest.heroAlt,
              fit: 'cover',
            },
            style: {
              base: {
                width: 'fill',
                aspect: 2.45,
                radius: 14,
              },
              phone: {
                aspect: 1.6,
              },
            },
          },
        ],
      },
    },

    // 2. Curated Boutique Stays (Package Piece `staycard` with `set`, `variants`, and `overrides`)
    {
      op: 'add',
      parent: 'homeroot',
      index: 1,
      node: {
        id: 'stayssec',
        kind: 'column',
        name: 'Curated Boutique Stays',
        slot: {},
        style: { base: { gap: 14 } },
        children: [
          {
            id: 'stayshead',
            kind: 'text',
            name: 'Stays Heading',
            slot: {},
            props: { level: 'h2', runs: [{ text: 'Curated Boutique Stays' }] },
            style: {
              base: {
                font: 'cat:newsreader',
                size: 26,
                weight: 500,
                lineHeight: 1.15,
                color: 'ink',
              },
            },
          },
          {
            id: 'staysgrid',
            kind: 'grid',
            name: 'Stays Grid',
            slot: {},
            props: { cols: 2, tabletCols: 2, phoneCols: 1 },
            style: { base: { gap: 18 } },
            children: dest.stays.map((stay, idx) => {
              const isSelected = stay.id === selectedStay.id
              return {
                id: `stay${idx + 1}`,
                kind: 'instance',
                name: stay.title,
                slot: {},
                component: 'staycard',
                set: {
                  photo: stay.photo,
                  region: stay.region,
                  title: stay.title,
                  summary: stay.summary,
                  rate: stay.rate,
                  cta: isSelected ? 'Shortlisted ✓' : 'Select stay',
                  tone: isSelected ? 'featured' : 'warm',
                },
                overrides: {
                  photo: {
                    props: { alt: stay.alt },
                  },
                  region: {
                    style: {
                      base: {
                        color: isSelected ? 'brand' : 'accent',
                      },
                    },
                  },
                },
              }
            }),
          },
        ],
      },
    },

    // 3. Signature Moments (Package Piece `daystop` with `set`, `variants`, and `overrides`)
    {
      op: 'add',
      parent: 'homeroot',
      index: 2,
      node: {
        id: 'momentssec',
        kind: 'column',
        name: 'Signature Moments',
        slot: {},
        style: { base: { gap: 14 } },
        children: [
          {
            id: 'momhead',
            kind: 'text',
            name: 'Moments Heading',
            slot: {},
            props: { level: 'h2', runs: [{ text: 'Signature Coastal Moments' }] },
            style: {
              base: {
                font: 'cat:newsreader',
                size: 26,
                weight: 500,
                lineHeight: 1.15,
                color: 'ink',
              },
            },
          },
          {
            id: 'momgrid',
            kind: 'grid',
            name: 'Moments Grid',
            slot: {},
            props: { cols: 2, tabletCols: 2, phoneCols: 1 },
            style: { base: { gap: 16 } },
            children: dest.moments.map((m, idx) => {
              const pinned = pinnedMomentIds.includes(m.id)
              return {
                id: `moment${idx + 1}`,
                kind: 'instance',
                name: m.title,
                slot: {},
                component: 'daystop',
                set: {
                  window: m.window,
                  title: m.title,
                  note: m.note,
                  cta: pinned ? 'Pinned to dossier ✓' : 'Pin to dossier',
                  pinned: pinned ? 'pinned' : 'open',
                },
                overrides: {
                  window: {
                    style: {
                      base: {
                        color: pinned ? { style: 'sage-ink' } : 'brand',
                      },
                    },
                  },
                },
              }
            }),
          },
        ],
      },
    },

    // 4. Interactive Row-Keyed Itinerary List (`repeat: { source: 'stops' }` updated live via `setData()`)
    {
      op: 'add',
      parent: 'homeroot',
      index: 3,
      node: {
        id: 'itinsec',
        kind: 'column',
        name: 'Day-by-Day Itinerary',
        slot: {},
        style: { base: { gap: 14 } },
        children: [
          {
            id: 'itinheadrow',
            kind: 'row',
            name: 'Itinerary Header',
            slot: {},
            style: {
              base: {
                justify: 'between',
                align: 'center',
                gap: 12,
                wrap: true,
              },
            },
            children: [
              {
                id: 'itinhead',
                kind: 'text',
                name: 'Itinerary Title',
                slot: {},
                props: { level: 'h2', runs: [{ text: 'Day-by-Day Coastal Route' }] },
                style: {
                  base: {
                    font: 'cat:newsreader',
                    size: 26,
                    weight: 500,
                    lineHeight: 1.15,
                    color: 'ink',
                  },
                },
              },
              {
                id: 'waveornament',
                kind: 'shape',
                name: 'Sea Wave Ornament',
                slot: {},
                props: {
                  geometry: { type: 'wave', amp: 7, freq: 3, view: [120, 22] },
                  fill: 'none',
                  stroke: { color: 'accent', width: 2 },
                  label: 'Mediterranean wave divider',
                },
                style: {
                  base: {
                    width: { n: 96, unit: 'px' },
                    height: { n: 18, unit: 'px' },
                  },
                },
              },
            ],
          },
          {
            id: 'stoplist',
            kind: 'list',
            name: 'Keyed Itinerary Stops',
            slot: {},
            repeat: { source: 'stops' },
            props: { marker: 'none' },
            style: {
              base: {
                direction: 'column',
                gap: 10,
                padding: 0,
                margin: 0,
              },
            },
            children: [
              {
                id: 'stoprow',
                kind: 'row',
                name: 'Stop Row',
                slot: {},
                style: {
                  base: {
                    bg: { style: 'card' },
                    border: { width: 1, color: { style: 'border-warm' } },
                    radius: 12,
                    padding: [16, 18, 16, 18],
                    justify: 'between',
                    align: 'center',
                    gap: 16,
                    wrap: false,
                  },
                  phone: {
                    direction: 'column',
                    align: 'start',
                    gap: 12,
                    padding: [14, 15, 14, 15],
                  },
                },
                children: [
                  {
                    id: 'stopinfo',
                    kind: 'column',
                    name: 'Stop Details',
                    slot: { grow: 1 },
                    style: { base: { gap: 4 } },
                    children: [
                      {
                        id: 'stopmeta',
                        kind: 'text',
                        name: 'Stop Timing & Status',
                        slot: {},
                        props: {
                          level: 'p',
                          runs: [
                            { text: '', bind: { from: 'item', field: 'day' }, style: { weight: 600, color: 'brand' } },
                            { text: '  ·  ' },
                            { text: '', bind: { from: 'item', field: 'timing' } },
                            { text: '  ·  ' },
                            { text: '', bind: { from: 'item', field: 'place' } },
                            { text: '  ·  ' },
                            { text: '', bind: { from: 'item', field: 'status' }, style: { weight: 600, color: 'accent' } },
                          ],
                        },
                        style: {
                          base: {
                            font: 'cat:jetbrains-mono',
                            size: 11,
                            color: { style: 'olive-muted' },
                          },
                        },
                      },
                      {
                        id: 'stoptitle',
                        kind: 'text',
                        name: 'Stop Title',
                        slot: {},
                        props: {
                          level: 'h3',
                          runs: [{ text: '', bind: { from: 'item', field: 'title' } }],
                        },
                        style: {
                          base: {
                            font: 'cat:newsreader',
                            size: 18,
                            weight: 500,
                            color: 'ink',
                          },
                        },
                      },
                      {
                        id: 'stopdetail',
                        kind: 'text',
                        name: 'Stop Narrative',
                        slot: {},
                        props: {
                          level: 'p',
                          runs: [{ text: '', bind: { from: 'item', field: 'detail' } }],
                        },
                        style: {
                          base: {
                            size: 13,
                            lineHeight: 1.5,
                            color: { style: 'olive-muted' },
                          },
                        },
                      },
                    ],
                  },
                  {
                    id: 'stopbtn',
                    kind: 'button',
                    name: 'Toggle Stop Confirmation',
                    slot: {},
                    props: { label: 'Toggle stop' },
                    bind: { label: { from: 'item', field: 'ctaLabel' } },
                    action: {
                      name: 'toggleStop',
                      description: 'Toggle whether this stop is confirmed in the coastal itinerary',
                    },
                    style: {
                      base: {
                        padding: [9, 15, 9, 15],
                        radius: 999,
                        bg: { style: 'cobalt-tint' },
                        color: 'brand',
                        border: { width: 1, color: 'brand' },
                        size: 12,
                        weight: 600,
                        nowrap: true,
                        transition: { what: 'colour', ms: 160, ease: 'out' },
                      },
                      hover: {
                        bg: 'brand',
                        color: '#FFFFFF',
                      },
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    },

    // 5. Concierge Note Block (`insertBlock` + `setBlockSetting`)
    {
      op: 'insertBlock',
      parent: 'homeroot',
      index: 4,
      block: 'conciergenote',
      look: 'default',
      id: 'harbornote',
    },
    {
      op: 'setBlockSetting',
      id: 'harbornote',
      key: 'heading',
      value: `Concierge Harbor Tip · ${dest.label}`,
    },
    {
      op: 'setText',
      id: 'harbornote.body',
      text: `For ${dest.region}, we recommend locking your ${selectedStay.title} suite at least six weeks ahead so our local harbor captain can reserve morning moorings.`,
    },

    // 6. Interactive Trip Inquiry & Booking Request Form (action + keyed fields + submit button + goTo link)
    {
      op: 'add',
      parent: 'homeroot',
      index: 5,
      node: {
        id: 'bookingsec',
        kind: 'column',
        name: 'Booking Request Section',
        slot: {},
        style: {
          base: {
            bg: { style: 'card' },
            border: { width: 1, color: { style: 'border-warm' } },
            radius: 14,
            padding: [24, 24, 24, 24],
            gap: 16,
          },
          phone: {
            padding: [18, 16, 18, 16],
          },
        },
        children: [
          {
            id: 'bookhead',
            kind: 'text',
            name: 'Booking Title',
            slot: {},
            props: { level: 'h2', runs: [{ text: 'Private Concierge Booking Request' }] },
            style: {
              base: {
                font: 'cat:newsreader',
                size: 25,
                weight: 500,
                lineHeight: 1.15,
                color: 'ink',
              },
            },
          },
          {
            id: 'bookintro',
            kind: 'text',
            name: 'Booking Intro',
            slot: {},
            props: {
              level: 'p',
              runs: [
                {
                  text: `Send your shortlist featuring ${selectedStay.title} (${nights} nights, ${guests} guests) to our Mediterranean desk.`,
                },
              ],
            },
            style: {
              base: {
                size: 14,
                color: { style: 'olive-muted' },
              },
            },
          },
          {
            id: 'bookform',
            kind: 'form',
            name: 'Trip Inquiry Form',
            slot: {},
            action: {
              name: 'submitBooking',
              description: 'Submit guest details to request a private Voya coastal itinerary proposal',
            },
            style: {
              base: {
                direction: 'column',
                gap: 14,
              },
            },
            children: [
              {
                id: 'bookgrid',
                kind: 'grid',
                name: 'Booking Fields Grid',
                slot: {},
                props: { cols: 2, tabletCols: 2, phoneCols: 1 },
                style: { base: { gap: 14 } },
                children: [
                  {
                    id: 'fguest',
                    kind: 'field',
                    name: 'Primary Traveler',
                    slot: {},
                    props: {
                      name: 'name',
                      key: 'traveler',
                      label: 'Primary traveler',
                      placeholder: 'Elena Maris',
                      required: true,
                    },
                    style: {
                      base: {
                        size: 13,
                        weight: 500,
                        color: { style: 'olive-muted' },
                        input: {
                          bg: 'bg',
                          color: 'ink',
                          border: { style: 'border-warm' },
                          radius: 8,
                        },
                      },
                      focus: {
                        input: { border: 'brand' },
                      },
                    },
                  },
                  {
                    id: 'femail',
                    kind: 'field',
                    name: 'Email Address',
                    slot: {},
                    props: {
                      name: 'email',
                      key: 'email',
                      input: 'email',
                      label: 'Email address',
                      placeholder: 'elena@atelier.example',
                      required: true,
                    },
                    style: {
                      base: {
                        size: 13,
                        weight: 500,
                        color: { style: 'olive-muted' },
                        input: {
                          bg: 'bg',
                          color: 'ink',
                          border: { style: 'border-warm' },
                          radius: 8,
                        },
                      },
                      focus: {
                        input: { border: 'brand' },
                      },
                    },
                  },
                  {
                    id: 'farrival',
                    kind: 'field',
                    name: 'Preferred Arrival',
                    slot: {},
                    props: {
                      name: 'subject',
                      key: 'arrival',
                      input: 'date',
                      label: 'Preferred arrival',
                    },
                    style: {
                      base: {
                        size: 13,
                        weight: 500,
                        color: { style: 'olive-muted' },
                        input: {
                          bg: 'bg',
                          color: 'ink',
                          border: { style: 'border-warm' },
                          radius: 8,
                        },
                      },
                      focus: {
                        input: { border: 'brand' },
                      },
                    },
                  },
                  {
                    id: 'fnights',
                    kind: 'field',
                    name: 'Preferred Nights',
                    slot: {},
                    props: {
                      name: 'subject',
                      key: 'nights',
                      input: 'number',
                      label: 'Preferred nights',
                      placeholder: String(nights),
                    },
                    style: {
                      base: {
                        size: 13,
                        weight: 500,
                        color: { style: 'olive-muted' },
                        input: {
                          bg: 'bg',
                          color: 'ink',
                          border: { style: 'border-warm' },
                          radius: 8,
                        },
                      },
                      focus: {
                        input: { border: 'brand' },
                      },
                    },
                  },
                ],
              },
              {
                id: 'fstay',
                kind: 'field',
                name: 'Preferred Stay',
                slot: {},
                props: {
                  name: 'subject',
                  key: 'stay',
                  label: 'Preferred stay',
                  placeholder: selectedStay.title,
                },
                style: {
                  base: {
                    size: 13,
                    weight: 500,
                    color: { style: 'olive-muted' },
                    input: {
                      bg: 'bg',
                      color: 'ink',
                      border: { style: 'border-warm' },
                      radius: 8,
                    },
                  },
                  focus: {
                    input: { border: 'brand' },
                  },
                },
              },
              {
                id: 'fnotes',
                kind: 'field',
                name: 'Concierge Notes',
                slot: {},
                props: {
                  name: 'message',
                  key: 'notes',
                  label: 'Dietary preferences, sea transfers & special requests',
                  placeholder: 'Private boat transfer at sunset, coastal wine pairings, quiet terrace suite...',
                },
                style: {
                  base: {
                    size: 13,
                    weight: 500,
                    color: { style: 'olive-muted' },
                    input: {
                      bg: 'bg',
                      color: 'ink',
                      border: { style: 'border-warm' },
                      radius: 8,
                    },
                  },
                  focus: {
                    input: { border: 'brand' },
                  },
                },
              },
              {
                id: 'bookactions',
                kind: 'row',
                name: 'Booking Actions',
                slot: {},
                style: {
                  base: {
                    align: 'center',
                    justify: 'between',
                    gap: 14,
                    wrap: true,
                    padding: [4, 0, 0, 0],
                  },
                },
                children: [
                  {
                    id: 'booksubmit',
                    kind: 'button',
                    name: 'Request Proposal',
                    slot: {},
                    props: { label: 'Request Private Proposal' },
                    style: {
                      base: {
                        bg: 'brand',
                        color: '#FFFFFF',
                        border: { width: 1, color: 'brand' },
                        radius: 999,
                        padding: [11, 22, 11, 22],
                        size: 14,
                        weight: 600,
                        transition: { what: 'colour', ms: 160, ease: 'out' },
                      },
                      hover: {
                        bg: { style: 'cobalt-dark' },
                      },
                    },
                  },
                  {
                    id: 'bookguide',
                    kind: 'button',
                    name: 'Seasonal Guide Link',
                    slot: {},
                    props: {
                      label: 'Read Seasonal Coastal Dossier →',
                      link: { url: 'https://voya.example/dossiers/' + dest.id },
                    },
                    style: {
                      base: {
                        color: 'accent',
                        size: 13,
                        weight: 600,
                        underline: true,
                        underlineOffset: 4,
                      },
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ]

  return ops
}
