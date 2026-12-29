// Curated Parisian Autumn-Winter Capsule Catalogue for Maison Edit (Rue Saint-Honoré)

export const CAPSULE_PIECES = [
  {
    sku: 'ME-01',
    assetId: 'coatcamel',
    name: 'Manteau Saint-Honoré',
    category: 'Outerwear',
    fabric: 'Double-faced camel virgin wool, 580 g/m²',
    atelier: 'Tailored in Paris · 2e Arrondissement',
    price: 1480,
    priceFormatted: '€1,480',
    silhouette: 'Unlined hand-felled wrap coat with dropped shoulder seam and horn closure.',
    sizes: 'FR 34 – 42',
    dossierUrl: 'https://maison-edit.example/dossier/ME-01',
    stage: 'starter',
  },
  {
    sku: 'ME-02',
    assetId: 'blazerobsidian',
    name: 'Veste Smoking Noir',
    category: 'Tailoring',
    fabric: 'Barathea grain-de-poudre wool, silk satin lapel',
    atelier: 'Canvassed in Paris · Rue de la Paix',
    price: 960,
    priceFormatted: '€960',
    silhouette: 'Single-breasted peak-lapel smoking jacket with full floating horsehair canvas.',
    sizes: 'FR 34 – 44',
    dossierUrl: 'https://maison-edit.example/dossier/ME-02',
    stage: 'starter',
  },
  {
    sku: 'ME-03',
    assetId: 'slipcarmine',
    name: 'Robe Nuance Carmin',
    category: 'Evening',
    fabric: 'Heavyweight 30-momme Lyon silk charmeuse',
    atelier: 'Bias-cut in Lyon & finished in Paris',
    price: 720,
    priceFormatted: '€720',
    silhouette: 'Fluid 45-degree bias slip dress in deep carmine rose with French-seamed hem.',
    sizes: 'FR 34 – 42',
    dossierUrl: 'https://maison-edit.example/dossier/ME-03',
    stage: 'streamed',
  },
  {
    sku: 'ME-04',
    assetId: 'trouserchalk',
    name: 'Pantalon Pli Craie',
    category: 'Tailoring',
    fabric: 'High-twist Biella virgin wool twill, chalk alabaster',
    atelier: 'Tailored in Paris · 8e Arrondissement',
    price: 540,
    priceFormatted: '€540',
    silhouette: 'Deep double-pleat wide trouser with extended sartorial waist tab and blind cuff.',
    sizes: 'FR 34 – 44',
    dossierUrl: 'https://maison-edit.example/dossier/ME-04',
    stage: 'streamed',
  },
  {
    sku: 'ME-05',
    assetId: 'knitcashmere',
    name: 'Pull Cachemire Deux-Fils',
    category: 'Knitwear',
    fabric: '4-ply Hawick combed cashmere, obsidian dye',
    atelier: 'Linked in Scotland · Pressed in Paris',
    price: 610,
    priceFormatted: '€610',
    silhouette: 'Architectural saddle-shoulder funnel knit with doubled rib placket and cuffs.',
    sizes: 'XS – L',
    dossierUrl: 'https://maison-edit.example/dossier/ME-05',
    stage: 'streamed',
  },
  {
    sku: 'ME-06',
    assetId: 'trenchstone',
    name: 'Trench Gabardine Galet',
    category: 'Outerwear',
    fabric: '3-ply water-repellent Egyptian cotton gabardine',
    atelier: 'Constructed in Paris · Faubourg',
    price: 1290,
    priceFormatted: '€1,290',
    silhouette: 'Raglan storm-flap macintosh with tonal buffalo horn buckles and deep back vent.',
    sizes: 'FR 34 – 44',
    dossierUrl: 'https://maison-edit.example/dossier/ME-06',
    stage: 'streamed',
  },
  {
    sku: 'ME-07',
    assetId: 'capeboucle',
    name: 'Cape Bouclé Vendôme',
    category: 'Outerwear',
    fabric: 'Structured ivory wool-silk bouclé weave',
    atelier: 'Hand-finished in Paris · Place Vendôme',
    price: 1150,
    priceFormatted: '€1,150',
    silhouette: 'Sculpted architectural cape with concealed welt arm slits and silk-twill yoke.',
    sizes: 'One Size (Atelier Fit)',
    dossierUrl: 'https://maison-edit.example/dossier/ME-07',
    stage: 'streamed',
  },
  {
    sku: 'ME-08',
    assetId: 'bagcalfskin',
    name: 'Sac Atelier Box',
    category: 'Leather Goods',
    fabric: 'Vegetable-tanned Puy box calfskin, lambskin lining',
    atelier: 'Saddle-stitched in Paris · Marais',
    price: 890,
    priceFormatted: '€890',
    silhouette: 'Structured architectural evening box clutch with brushed palladium bar clasp.',
    sizes: '24 × 13 × 6 cm',
    dossierUrl: 'https://maison-edit.example/dossier/ME-08',
    stage: 'streamed',
  },
]

export const PIECE_BY_SKU = Object.fromEntries(CAPSULE_PIECES.map(p => [p.sku, p]))

export function formatEur(amount) {
  return `€${Number(amount).toLocaleString('en-US')}`
}

/**
 * Architectural garment pattern SVG plates (strict geometric tailoring schematics — clean hairline drafting,
 * seam proportion ticks, couture carmine registration crosshairs, zero sketchy strokes).
 */
export const GARMENT_PLATES = {
  coatcamel: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#F4EFE6"/>
  <rect x="8" y="8" width="224" height="144" fill="none" stroke="#121212" stroke-width="0.75" opacity="0.22"/>
  <line x1="120" y1="16" x2="120" y2="144" stroke="#9F1239" stroke-width="0.75" stroke-dasharray="3 3"/>
  <path d="M88 26 L108 20 L120 34 L132 20 L152 26 L168 48 L156 58 L148 44 L152 138 L88 138 L92 44 L84 58 L72 48 Z" fill="#D4B895" stroke="#121212" stroke-width="1.2"/>
  <path d="M108 20 L120 74 L132 20" fill="none" stroke="#121212" stroke-width="1"/>
  <line x1="90" y1="78" x2="150" y2="78" stroke="#121212" stroke-width="1.5"/>
  <rect x="112" y="75" width="16" height="6" fill="#FAF8F5" stroke="#121212" stroke-width="1"/>
  <circle cx="120" cy="78" r="1.5" fill="#9F1239"/>
  <text x="16" y="24" font-family="monospace" font-size="8" fill="#121212" letter-spacing="1.2">ME-01 · 580G</text>
  <text x="16" y="144" font-family="monospace" font-size="7" fill="#5C564D">DOUBLE-FACE WOOL</text>
  <text x="190" y="144" font-family="monospace" font-size="7" fill="#9F1239">PARIS 2E</text>
</svg>`,

  blazerobsidian: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#EAE6DF"/>
  <rect x="8" y="8" width="224" height="144" fill="none" stroke="#121212" stroke-width="0.75" opacity="0.22"/>
  <line x1="120" y1="16" x2="120" y2="144" stroke="#9F1239" stroke-width="0.75" stroke-dasharray="3 3"/>
  <path d="M84 30 L108 22 L120 38 L132 22 L156 30 L166 116 L150 116 L146 62 L144 130 L120 124 L96 130 L94 62 L90 116 L74 116 Z" fill="#161616" stroke="#121212" stroke-width="1.2"/>
  <path d="M108 22 L100 48 L120 76 L140 48 L132 22" fill="#2A2A2A" stroke="#FAF8F5" stroke-width="0.8"/>
  <circle cx="120" cy="86" r="2.2" fill="#FAF8F5" stroke="#9F1239" stroke-width="0.9"/>
  <line x1="100" y1="104" x2="112" y2="104" stroke="#FAF8F5" stroke-width="0.8"/>
  <line x1="128" y1="104" x2="140" y2="104" stroke="#FAF8F5" stroke-width="0.8"/>
  <text x="16" y="24" font-family="monospace" font-size="8" fill="#121212" letter-spacing="1.2">ME-02 · SMOKING</text>
  <text x="16" y="144" font-family="monospace" font-size="7" fill="#5C564D">GRAIN DE POUDRE</text>
  <text x="190" y="144" font-family="monospace" font-size="7" fill="#9F1239">CANVASSED</text>
</svg>`,

  slipcarmine: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#FBF1F3"/>
  <rect x="8" y="8" width="224" height="144" fill="none" stroke="#9F1239" stroke-width="0.75" opacity="0.28"/>
  <line x1="80" y1="20" x2="160" y2="140" stroke="#9F1239" stroke-width="0.6" stroke-dasharray="2 3" opacity="0.5"/>
  <line x1="106" y1="22" x2="106" y2="42" stroke="#121212" stroke-width="1"/>
  <line x1="134" y1="22" x2="134" y2="42" stroke="#121212" stroke-width="1"/>
  <path d="M100 42 L120 48 L140 42 L136 74 L148 138 L92 138 L104 74 Z" fill="#9F1239" stroke="#121212" stroke-width="1.2"/>
  <line x1="96" y1="132" x2="144" y2="132" stroke="#FAF8F5" stroke-width="0.7" opacity="0.65"/>
  <text x="16" y="24" font-family="monospace" font-size="8" fill="#9F1239" letter-spacing="1.2">ME-03 · 45° BIAS</text>
  <text x="16" y="144" font-family="monospace" font-size="7" fill="#5C564D">30-MOMME SILK</text>
  <text x="196" y="144" font-family="monospace" font-size="7" fill="#9F1239">LYON</text>
</svg>`,

  trouserchalk: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#F2EEE7"/>
  <rect x="8" y="8" width="224" height="144" fill="none" stroke="#121212" stroke-width="0.75" opacity="0.22"/>
  <path d="M94 24 L146 24 L152 138 L126 138 L120 66 L114 138 L88 138 Z" fill="#FAF8F5" stroke="#121212" stroke-width="1.2"/>
  <line x1="94" y1="33" x2="146" y2="33" stroke="#121212" stroke-width="1"/>
  <line x1="106" y1="33" x2="103" y2="132" stroke="#121212" stroke-width="0.7" stroke-dasharray="4 2"/>
  <line x1="134" y1="33" x2="137" y2="132" stroke="#121212" stroke-width="0.7" stroke-dasharray="4 2"/>
  <line x1="120" y1="24" x2="120" y2="54" stroke="#9F1239" stroke-width="0.9"/>
  <text x="16" y="24" font-family="monospace" font-size="8" fill="#121212" letter-spacing="1.2">ME-04 · PLEAT</text>
  <text x="16" y="144" font-family="monospace" font-size="7" fill="#5C564D">BIELLA TWILL</text>
  <text x="188" y="144" font-family="monospace" font-size="7" fill="#9F1239">PARIS 8E</text>
</svg>`,

  knitcashmere: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#ECEAE5"/>
  <rect x="8" y="8" width="224" height="144" fill="none" stroke="#121212" stroke-width="0.75" opacity="0.22"/>
  <path d="M108 20 L132 20 L134 34 L158 42 L170 116 L154 118 L146 66 L146 134 L94 134 L94 66 L86 118 L70 116 L82 42 L106 34 Z" fill="#232323" stroke="#121212" stroke-width="1.2"/>
  <line x1="108" y1="27" x2="132" y2="27" stroke="#FAF8F5" stroke-width="0.7" opacity="0.6"/>
  <line x1="94" y1="124" x2="146" y2="124" stroke="#FAF8F5" stroke-width="0.8" opacity="0.6"/>
  <line x1="106" y1="34" x2="134" y2="34" stroke="#9F1239" stroke-width="1.1"/>
  <text x="16" y="24" font-family="monospace" font-size="8" fill="#121212" letter-spacing="1.2">ME-05 · 4-PLY</text>
  <text x="16" y="144" font-family="monospace" font-size="7" fill="#5C564D">HAWICK CASHMERE</text>
  <text x="190" y="144" font-family="monospace" font-size="7" fill="#9F1239">GAUGE 7</text>
</svg>`,

  trenchstone: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#EFECE4"/>
  <rect x="8" y="8" width="224" height="144" fill="none" stroke="#121212" stroke-width="0.75" opacity="0.22"/>
  <path d="M90 26 L120 20 L150 26 L168 54 L156 112 L148 112 L154 138 L86 138 L92 112 L84 112 L72 54 Z" fill="#C9C0AE" stroke="#121212" stroke-width="1.2"/>
  <path d="M90 26 L120 62 L150 26" fill="none" stroke="#121212" stroke-width="1"/>
  <line x1="89" y1="80" x2="151" y2="80" stroke="#121212" stroke-width="2"/>
  <circle cx="111" cy="64" r="2" fill="#121212"/>
  <circle cx="129" cy="64" r="2" fill="#121212"/>
  <circle cx="111" cy="94" r="2" fill="#121212"/>
  <circle cx="129" cy="94" r="2" fill="#121212"/>
  <line x1="120" y1="84" x2="120" y2="138" stroke="#9F1239" stroke-width="0.8" stroke-dasharray="2 2"/>
  <text x="16" y="24" font-family="monospace" font-size="8" fill="#121212" letter-spacing="1.2">ME-06 · MAC</text>
  <text x="16" y="144" font-family="monospace" font-size="7" fill="#5C564D">3-PLY GABARDINE</text>
  <text x="184" y="144" font-family="monospace" font-size="7" fill="#9F1239">FAUBOURG</text>
</svg>`,

  capeboucle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#F5F2EC"/>
  <rect x="8" y="8" width="224" height="144" fill="none" stroke="#121212" stroke-width="0.75" opacity="0.22"/>
  <path d="M104 26 L136 26 L168 128 L72 128 Z" fill="#FAF8F5" stroke="#121212" stroke-width="1.2"/>
  <path d="M104 26 L120 42 L136 26" fill="none" stroke="#121212" stroke-width="1"/>
  <line x1="120" y1="42" x2="120" y2="128" stroke="#121212" stroke-width="0.9"/>
  <line x1="94" y1="74" x2="90" y2="96" stroke="#9F1239" stroke-width="1.5"/>
  <line x1="146" y1="74" x2="150" y2="96" stroke="#9F1239" stroke-width="1.5"/>
  <text x="16" y="24" font-family="monospace" font-size="8" fill="#121212" letter-spacing="1.2">ME-07 · CAPE</text>
  <text x="16" y="144" font-family="monospace" font-size="7" fill="#5C564D">WOOL-SILK BOUCLÉ</text>
  <text x="186" y="144" font-family="monospace" font-size="7" fill="#9F1239">VENDÔME</text>
</svg>`,

  bagcalfskin: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#ECE7DF"/>
  <rect x="8" y="8" width="224" height="144" fill="none" stroke="#121212" stroke-width="0.75" opacity="0.22"/>
  <rect x="64" y="48" width="112" height="72" fill="#121212" stroke="#121212" stroke-width="1.2"/>
  <path d="M64 48 L120 82 L176 48" fill="none" stroke="#FAF8F5" stroke-width="0.9"/>
  <rect x="108" y="76" width="24" height="6" fill="#FAF8F5"/>
  <line x1="112" y1="79" x2="128" y2="79" stroke="#9F1239" stroke-width="1.4"/>
  <line x1="64" y1="38" x2="176" y2="38" stroke="#121212" stroke-width="0.6" stroke-dasharray="2 2"/>
  <text x="16" y="24" font-family="monospace" font-size="8" fill="#121212" letter-spacing="1.2">ME-08 · 24×13CM</text>
  <text x="16" y="144" font-family="monospace" font-size="7" fill="#5C564D">PUY BOX CALFSKIN</text>
  <text x="190" y="144" font-family="monospace" font-size="7" fill="#9F1239">MARAIS</text>
</svg>`,
}
