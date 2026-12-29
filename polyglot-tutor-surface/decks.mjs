/**
 * Multi-script study decks authored in CulmJS Surface Outline v2 spelling.
 * Every deck streams through `surface.stream({ spelling: 'outline' })` and
 * uses multi-script fonts, diagram edge halos, press quiz actions,
 * and submit study-note forms bound to the `studyNotes` keyed data source.
 */

export const INITIAL_NOTES = [
  {
    noteId: 'note-1',
    term: 'φιλοσοφία ↔ هندسة',
    detectedScripts: 'greek, arabic',
    body: 'Greek philosophy (φιλοσοφία) and Persian-Arabic geometry (هندسة) met in 9th-century Baghdad.',
    savedAt: 'Desk seed',
  },
]

export const DECKS = {
  lexicon: {
    id: 'lexicon',
    title: 'Six-Script Lexicon',
    subtitle: 'Comparative terms for wisdom, speech, and structure across six scripts',
    scriptsLabel: 'Greek · Cyrillic · Arabic · Devanagari · Vietnamese · Latin-Ext',
    tipSummary: 'Script note: φιλοσοφία · هندسة · भाषा · język',
    tipBody:
      'Notice how Noto Serif covers Greek, Cyrillic, Vietnamese, and Latin-Ext while Noto Sans Arabic and Noto Sans Devanagari load dynamically via Shadow DOM unicode-range.',
    cards: [
      {
        id: 'greek',
        scriptTag: 'GREEK · EL',
        font: 'up:noto-serif',
        word: 'φιλοσοφία',
        translit: 'philosophía',
        ipa: '/fi.lo.soˈfi.a/',
        prompt: 'Compound noun from φίλος + σοφία — tap to check gloss',
        gloss: 'Love of wisdom — φίλος (phílos, dear) + σοφία (sophía, wisdom).',
      },
      {
        id: 'cyrillic',
        scriptTag: 'CYRILLIC · RU',
        font: 'up:noto-serif',
        word: 'литература',
        translit: 'literatúra',
        ipa: '/lʲɪtʲɪrɐˈturə/',
        prompt: 'Borrowed through European scholarly Latin — tap to check gloss',
        gloss: 'Literature, letters — via Latin litterātūra (from littera, alphabetic letter).',
      },
      {
        id: 'arabic',
        scriptTag: 'ARABIC · AR',
        font: 'up:noto-sans-arabic',
        word: 'هندسة',
        translit: 'handasa',
        ipa: '/han.da.sa/',
        prompt: 'Classical mathematical & architectural discipline — tap to check gloss',
        gloss: 'Geometry & engineering — from Middle Persian handāzag ("measure, proportion").',
      },
      {
        id: 'devanagari',
        scriptTag: 'DEVANAGARI · SA/HI',
        font: 'up:noto-sans-devanagari',
        word: 'भाषा',
        translit: 'bhāṣā',
        ipa: '/ˈbʱɑː.ʂɑː/',
        prompt: 'Derived from Sanskrit verbal root √bhāṣ — tap to check gloss',
        gloss: 'Speech, language — from Sanskrit √bhāṣ ("to speak, declare, articulate").',
      },
      {
        id: 'vietnamese',
        scriptTag: 'VIETNAMESE · VI',
        font: 'up:noto-serif',
        word: 'ngôn ngữ',
        translit: 'ngôn ngữ',
        ipa: '/ŋon˧˧ ŋɨ˦ˀ˥/',
        prompt: 'Sino-Vietnamese disyllabic compound — tap to check gloss',
        gloss: 'Language, speech — Sino-Vietnamese 言 (ngôn, word) + 語 (ngữ, tongue).',
      },
      {
        id: 'latinext',
        scriptTag: 'LATIN-EXT · PL',
        font: 'up:noto-serif',
        word: 'język',
        translit: 'język',
        ipa: '/ˈjɛw̃.zɨk/',
        prompt: 'Retains nasal vowel ogonek (ę) from Proto-Slavic — tap to check gloss',
        gloss: 'Tongue, language — Proto-Slavic *językъ, cognate with Latin lingua.',
      },
    ],
    diagramTitle: 'Cross-Script Etymology & Transmission Tree',
    diagramCaption:
      'SVG diagram with edge-label halos (paint-order:stroke) tracing lexical and script lineages.',
    diagram: {
      type: 'diagram',
      dir: 'LR',
      view: [700, 270],
      nodes: [
        { id: 'roots', label: 'Classical Roots', sub: 'PIE / Middle Pers.', fill: 'brand', col: 0, row: 1 },
        { id: 'grk', label: 'φιλοσοφία', sub: 'Greek', fill: 'bg', col: 1, row: 0 },
        { id: 'skt', label: 'भाषा', sub: 'Devanagari', fill: 'bg', col: 1, row: 1 },
        { id: 'lat', label: 'littera · *językъ', sub: 'Latin / Proto-Slav.', fill: 'bg', col: 1, row: 2 },
        { id: 'ara', label: 'هندسة', sub: 'Arabic', fill: 'bg', col: 2, row: 0 },
        { id: 'vie', label: 'ngôn ngữ', sub: 'Vietnamese', fill: 'bg', col: 2, row: 1 },
        { id: 'slv', label: 'język · литература', sub: 'Polish + Russian', fill: 'accent', col: 2, row: 2 },
      ],
      edges: [
        ['roots', 'grk', 'phílos'],
        ['roots', 'skt', '√bhāṣ'],
        ['roots', 'lat', 'root'],
        ['grk', 'ara', 'Baghdad'],
        ['skt', 'vie', 'lexicon'],
        ['lat', 'slv', 'script'],
      ],
    },
  },

  hellenic: {
    id: 'hellenic',
    title: 'Hellenic & Slavic Roots',
    subtitle: 'Greek polytonic forms and Cyrillic scholarly vocabulary',
    scriptsLabel: 'Greek · Cyrillic · Latin-Ext',
    tipSummary: 'Polytonic Greek: ἐτυμολογία (U+1F10) & φιλοσοφία',
    tipBody:
      'Greek Extended breathing marks like ἐ (U+1F10) fall outside U+0370–03FF; scriptsIn() detects Greek via the companion monotonic letters.',
    cards: [
      {
        id: 'philo',
        scriptTag: 'GREEK · EL',
        font: 'up:noto-serif',
        word: 'φιλοσοφία',
        translit: 'philosophía',
        ipa: '/fi.lo.soˈfi.a/',
        prompt: 'Classical Attic compound — tap to check gloss',
        gloss: 'Philosophy, love of wisdom — attested in Herodotus and Plato.',
      },
      {
        id: 'etymo',
        scriptTag: 'POLYTONIC GREEK',
        font: 'up:noto-serif',
        word: 'ἐτυμολογία',
        translit: 'etymología',
        ipa: '/e.ty.mo.loˈɡi.a/',
        prompt: 'Starts with U+1F10 Greek Extended smooth breathing — tap to check gloss',
        gloss: 'Study of true sense — ἔτυμον (étymon, true sense) + -λογία (-logía).',
      },
      {
        id: 'litera',
        scriptTag: 'CYRILLIC · RU',
        font: 'up:noto-serif',
        word: 'литература',
        translit: 'literatúra',
        ipa: '/lʲɪtʲɪrɐˈturə/',
        prompt: '18th-century Russian scholarly loan — tap to check gloss',
        gloss: 'Literature, written letters — adopted via French/German from Latin litterātūra.',
      },
      {
        id: 'yazyk',
        scriptTag: 'CYRILLIC · SLAVIC',
        font: 'up:noto-serif',
        word: 'язык и письмо',
        translit: 'yazýk i pisʹmó',
        ipa: '/jɪˈzɨk i pʲɪsʲˈmo/',
        prompt: 'Cognate with Polish język — tap to check gloss',
        gloss: 'Language and writing — Old Church Slavonic ѩзыкъ + писмо.',
      },
    ],
    diagramTitle: 'Alphabet Descent: Greek Uncial → Cyrillic',
    diagramCaption:
      '9th-century Preslav Literary School adapted Greek uncial glyphs alongside Glagolitic letters.',
    diagram: {
      type: 'diagram',
      dir: 'LR',
      view: [640, 220],
      nodes: [
        { id: 'grk', label: 'Greek Uncial', sub: 'φιλοσοφία', fill: 'brand', col: 0, row: 0 },
        { id: 'glg', label: 'Glagolitic', sub: '863 CE', fill: 'bg', col: 0, row: 1 },
        { id: 'ocs', label: 'Early Cyrillic', sub: 'Preslav', fill: 'bg', col: 1, row: 0 },
        { id: 'mod', label: 'литература', sub: 'Civil script', fill: 'accent', col: 2, row: 0 },
      ],
      edges: [
        ['grk', 'ocs', 'uncial'],
        ['glg', 'ocs', 'sibilants'],
        ['ocs', 'mod', '1708 reform'],
      ],
    },
  },

  semitic: {
    id: 'semitic',
    title: 'Arabic & Devanagari Script Lab',
    subtitle: 'Cursive abjad ligatures beside Brahmic abugida conjuncts',
    scriptsLabel: 'Arabic · Devanagari · Latin-Ext',
    tipSummary: 'Abjad & Abugida: هندسة · भाषा · व्याकरण',
    tipBody:
      'Arabic connects letters contextually right-to-left (Noto Sans Arabic); Devanagari hangs consonants from the top śirorekhā headline (Noto Sans Devanagari).',
    cards: [
      {
        id: 'handasa',
        scriptTag: 'ARABIC · ABJAD',
        font: 'up:noto-sans-arabic',
        word: 'هندسة',
        translit: 'handasa',
        ipa: '/han.da.sa/',
        prompt: 'Loanword from Middle Persian handāzag — tap to check gloss',
        gloss: 'Geometry, architecture, engineering — central to classical Islamic mathematics.',
      },
      {
        id: 'falsafa',
        scriptTag: 'ARABIC · SCHOLARSHIP',
        font: 'up:noto-sans-arabic',
        word: 'فلسفة ومعرفة',
        translit: 'falsafa wa-maʿrifa',
        ipa: '/fal.sa.fa wa maʕ.ri.fa/',
        prompt: 'Greek loan paired with triliteral root ʿ-r-f — tap to check gloss',
        gloss: 'Philosophy and knowledge — فلسفة (from φιλοσοφία) + معرفة (root ع-ر-ف).',
      },
      {
        id: 'bhasha',
        scriptTag: 'DEVANAGARI · ABUGIDA',
        font: 'up:noto-sans-devanagari',
        word: 'भाषा',
        translit: 'bhāṣā',
        ipa: '/ˈbʱɑː.ʂɑː/',
        prompt: 'Inherent /a/ vowel lengthened by ā-mātrā (ा) — tap to check gloss',
        gloss: 'Language, vernacular speech — distinguished by Pāṇini from Vedic chandas.',
      },
      {
        id: 'vyakarana',
        scriptTag: 'DEVANAGARI · GRAMMAR',
        font: 'up:noto-sans-devanagari',
        word: 'व्याकरण',
        translit: 'vyākaraṇa',
        ipa: '/ʋjɑː.kɐ.rɐ.ɳɐ/',
        prompt: 'Half-form conjunct व्या (v + y + ā) — tap to check gloss',
        gloss: 'Grammar, linguistic analysis — literally "separating apart" (vi-ā-√kṛ).',
      },
    ],
    diagramTitle: 'Writing System Mechanics: Abjad vs. Abugida',
    diagramCaption:
      'Comparing consonant-led Arabic shaping with syllable-anchored Devanagari vowel diacritics.',
    diagram: {
      type: 'diagram',
      dir: 'LR',
      view: [640, 220],
      nodes: [
        { id: 'phn', label: 'Aramaic', sub: 'Consonantal', fill: 'brand', col: 0, row: 0 },
        { id: 'nab', label: 'Nabataean', sub: 'Cursive join', fill: 'bg', col: 1, row: 0 },
        { id: 'bra', label: 'Brāhmī', sub: 'Vowel mātrā', fill: 'bg', col: 1, row: 1 },
        { id: 'ara', label: 'هندسة', sub: 'Arabic', fill: 'accent', col: 2, row: 0 },
        { id: 'dev', label: 'भाषा', sub: 'Devanagari', fill: 'bg', col: 2, row: 1 },
      ],
      edges: [
        ['phn', 'nab', 'West'],
        ['phn', 'bra', 'South Asia'],
        ['nab', 'ara', 'abjad'],
        ['bra', 'dev', 'abugida'],
      ],
    },
  },

  diacritics: {
    id: 'diacritics',
    title: 'Diacritics & Tone Atelier',
    subtitle: 'Vietnamese stacked tone marks and Polish nasal Latin-Ext orthography',
    scriptsLabel: 'Vietnamese · Latin-Ext',
    tipSummary: 'Stacked marks: ngôn ngữ · chữ quốc ngữ · język · źródło',
    tipBody:
      'Notice how Vietnamese letters like đ (U+0111) and ư (U+01B0) sit in both latin-ext and vietnamese ranges, triggering both script badges in scriptsIn().',
    cards: [
      {
        id: 'ngonngu',
        scriptTag: 'VIETNAMESE · TONE',
        font: 'up:noto-serif',
        word: 'ngôn ngữ',
        translit: 'ngôn ngữ',
        ipa: '/ŋon˧˧ ŋɨ˦ˀ˥/',
        prompt: 'Horn + tilde (ữ, U+1EEF) marks glottalized rising tone — tap to check gloss',
        gloss: 'Language — combines circumflex ô (level tone) and horned ữ (ngã tone).',
      },
      {
        id: 'quocngu',
        scriptTag: 'VIETNAMESE · SCRIPT',
        font: 'up:noto-serif',
        word: 'chữ quốc ngữ',
        translit: 'chữ quốc ngữ',
        ipa: '/tɕɨ˦ˀ˥ kwok˧˥ ŋɨ˦ˀ˥/',
        prompt: '17th-century Romanized Vietnamese orthography — tap to check gloss',
        gloss: 'National script — Latin alphabet extended with vowel-quality + tone diacritics.',
      },
      {
        id: 'jezyk',
        scriptTag: 'LATIN-EXT · POLISH',
        font: 'up:noto-serif',
        word: 'język',
        translit: 'język',
        ipa: '/ˈjɛw̃.zɨk/',
        prompt: 'Ogonek (ę, U+0119) preserves Slavic nasalization — tap to check gloss',
        gloss: 'Tongue, language — Polish is the only major Slavic language keeping nasal ą/ę.',
      },
      {
        id: 'zrodlo',
        scriptTag: 'LATIN-EXT · POLISH',
        font: 'up:noto-serif',
        word: 'źródło słowa',
        translit: 'źródło słowa',
        ipa: '/ˈʑrud.wɔ ˈswɔ.va/',
        prompt: 'Acute ź (U+017A) + barred ł (U+0142) — tap to check gloss',
        gloss: 'Source of a word — Polish etymological phrase using Latin-Ext acute & stroke.',
      },
    ],
    diagramTitle: 'Latin-Script Extensions: Quality + Tone Layers',
    diagramCaption:
      'How Latin-Ext (U+0100–024F) and Vietnamese (U+1EA0–1EF9) partition diacritic Unicode ranges.',
    diagram: {
      type: 'diagram',
      dir: 'LR',
      view: [640, 220],
      nodes: [
        { id: 'lat', label: 'Basic Latin', sub: 'U+0000-00FF', fill: 'brand', col: 0, row: 0 },
        { id: 'ext', label: 'język · źródło', sub: 'Latin-Ext', fill: 'bg', col: 1, row: 0 },
        { id: 'vie', label: 'ngôn ngữ', sub: 'Vietnamese', fill: 'accent', col: 1, row: 1 },
      ],
      edges: [
        ['lat', 'ext', 'ogonek / ł'],
        ['lat', 'vie', 'horn + tone'],
        ['ext', 'vie', 'đ / ư overlap'],
      ],
    },
  },
}

export const DECK_ORDER = ['lexicon', 'hellenic', 'semitic', 'diacritics']

const q = s => JSON.stringify(String(s))
const cRef = id => JSON.stringify({ style: id })

/**
 * Generates an Outline v2 text script for a given study deck and quiz state.
 * Note: all non-ASCII text is explicitly quoted; the outline
 * takes bare text only when it starts with a capital letter, a digit or `$`.
 */
export function buildDeckOutline(deckId, state = { revealed: {}, mastered: {} }) {
  const deck = DECKS[deckId] ?? DECKS.lexicon
  const masteredCount = deck.cards.filter(c => state.mastered[c.id]).length
  const lines = []

  // Section 1: Deck editorial header band
  lines.push(`column.deckhead | gap=6 width=fill`)
  lines.push(
    ` row.decktop | justify=between align=center gap=12 wrap=true width=fill`,
  )
  lines.push(
    `  text.decktitle h2 | font="up:noto-serif" size=28 weight=700 color=ink ${q(deck.title)}`,
  )
  lines.push(
    `  text.deckprog | font="up:jetbrains-mono" size=12 weight=600 color=brand bg=${cRef('parchment')} border=${JSON.stringify({ width: 1, color: { style: 'rule-warm' } })} padding=[5,12,5,12] radius=999 width=fit height=fit ${q(`${masteredCount}/${deck.cards.length} mastered`)}`,
  )
  lines.push(
    ` text.decksub | size=15 color=${cRef('slate-muted')} ${q(deck.subtitle)}`,
  )

  // Section 2: Study flashcard grid (2 columns on desktop/tablet, 1 column on phone via setLayout!)
  lines.push(`grid.cardgrid cols=2 tabletCols=2 phoneCols=1 | gap=16 width=fill`)
  for (const card of deck.cards) {
    const isRevealed = Boolean(state.revealed[card.id])
    const isMastered = Boolean(state.mastered[card.id])
    const statusText = isMastered ? 'Mastered' : isRevealed ? 'Revealed' : 'Recall'
    const statusColor = isMastered ? cRef('teal-deep') : isRevealed ? cRef('rose-ink') : cRef('slate-muted')
    const statusBg = isMastered ? cRef('teal-wash') : isRevealed ? cRef('rose-wash') : cRef('parchment')
    const borderCol = isMastered ? { style: 'teal-deep' } : { style: 'rule-warm' }

    lines.push(
      ` column.c${card.id} | bg=${cRef('card')} border=${JSON.stringify({ width: 1, color: borderCol })} radius=12 padding=18 gap=10 width=fill`,
    )
    lines.push(`  row.t${card.id} | justify=between align=center gap=8 width=fill`)
    lines.push(
      `   text.k${card.id} | font="up:jetbrains-mono" size=11 weight=600 color=${cRef('teal-deep')} letterSpacing=0.06 ${q(card.scriptTag)}`,
    )
    lines.push(
      `   text.s${card.id} | font="up:jetbrains-mono" size=11 weight=600 color=${statusColor} bg=${statusBg} padding=[3,10,3,10] radius=999 width=fit height=fit ${q(statusText)}`,
    )
    lines.push(
      `  text.w${card.id} | font=${q(card.font)} size=30 weight=700 color=ink lineHeight=1.3 ${q(card.word)}`,
    )
    lines.push(
      `  text.p${card.id} | font="up:jetbrains-mono" size=12 color=${cRef('slate-muted')} ${q(`${card.translit}  ${card.ipa}`)}`,
    )
    lines.push(
      `  text.g${card.id} | size=14 color=${isRevealed ? 'ink' : cRef('slate-muted')} lineHeight=1.5 ${q(isRevealed ? card.gloss : card.prompt)}`,
    )
    lines.push(`  row.a${card.id} | gap=8 align=center wrap=true width=fill`)
    lines.push(
      `   button.r${card.id} !reveal${card.id}=${q(`Toggle gloss for ${card.translit}`)} | bg=${isRevealed ? cRef('parchment') : 'brand'} color=${isRevealed ? 'ink' : 'bg'} radius=8 padding=[7,13,7,13] size=13 weight=600 ${q(isRevealed ? 'Hide Gloss' : 'Reveal Meaning')}`,
    )
    lines.push(
      `   button.m${card.id} !master${card.id}=${q(`Mark ${card.translit} mastered`)} | bg=${isMastered ? cRef('teal-wash') : cRef('parchment')} color=${isMastered ? cRef('teal-deep') : 'ink'} border=${JSON.stringify({ width: 1, color: { style: 'rule-warm' } })} radius=8 padding=[7,13,7,13] size=13 weight=600 ${q(isMastered ? 'Mastered ✓' : 'Mark Mastered')}`,
    )
  }

  // Section 3: Collapsible Script Orthography Tip
  lines.push(
    `details.scripttip summary=${q(deck.tipSummary)} marker=chevron | bg=${cRef('parchment')} border=${JSON.stringify({ width: 1, color: { style: 'rule-warm' } })} radius=10 padding=[12,16,12,16] width=fill`,
  )
  lines.push(` text.tipbody | size=14 color=ink lineHeight=1.55 ${q(deck.tipBody)}`)

  // Section 4: Diagram with Edge Halos (paint-order:stroke)
  lines.push(
    `column.etymsec | bg=${cRef('card')} border=${JSON.stringify({ width: 1, color: { style: 'rule-warm' } })} radius=12 padding=18 gap=8 width=fill`,
  )
  lines.push(
    ` text.etymhead h3 | font="up:noto-serif" size=19 weight=700 color=ink ${q(deck.diagramTitle)}`,
  )
  lines.push(
    ` text.etymcap | size=13 color=${cRef('slate-muted')} ${q(deck.diagramCaption)}`,
  )
  lines.push(
    ` shape.etymtree geometry=${JSON.stringify(deck.diagram)} label=${q(deck.diagramTitle)} fit=contain | width=fill height={"n":250,"unit":"px"}`,
  )

  // Section 5: Interactive Multi-Script Study Note Form + Bound Marginalia List
  lines.push(
    `column.notesec | bg=${cRef('card')} border=${JSON.stringify({ width: 1, color: { style: 'rule-warm' } })} radius=12 padding=18 gap=12 width=fill`,
  )
  lines.push(
    ` text.notehead h3 | font="up:noto-serif" size=19 weight=700 color=ink "Study Marginalia"`,
  )
  lines.push(
    ` text.notesub | size=13 color=${cRef('slate-muted')} "Log a headword in any script (try typing Hebrew or Thai words to trigger live uncovered-script detection via scriptsIn and coversScript)."`,
  )
  lines.push(
    ` form.noteform !savenote="Save a multi-script study note" | gap=10 width=fill`,
  )
  lines.push(
    `  field.noteterm key=term name=name required placeholder="e.g. لغة / शब्द / λόγος / ngôn ngữ" "Headword or Script Sample"`,
  )
  lines.push(
    `  field.notebody key=body name=message required placeholder="Mnemonic, cognate link, or orthography note..." "Study Note"`,
  )
  lines.push(
    `  button.notesubm | bg=accent color=bg radius=8 padding=[9,16,9,16] size=13 weight=600 "Save Study Note"`,
  )
  lines.push(` list.notelist $repeat={"source":"studyNotes"} | gap=8 width=fill`)
  lines.push(
    `  column.noterow | bg=${cRef('parchment')} border=${JSON.stringify({ width: 1, color: { style: 'rule-warm' } })} radius=8 padding=[10,14,10,14] gap=4 width=fill`,
  )
  lines.push(`   row.notetop | justify=between align=center gap=8 width=fill`)
  lines.push(
    `    text.noteword runs=[{"text":"","bind":{"from":"item","field":"term"}}] | font="up:noto-serif" size=15 weight=700 color=ink`,
  )
  lines.push(
    `    text.notescr runs=[{"text":"","bind":{"from":"item","field":"detectedScripts"}}] | font="up:jetbrains-mono" size=11 color=${cRef('teal-deep')}`,
  )
  lines.push(
    `   text.notetxt runs=[{"text":"","bind":{"from":"item","field":"body"}}] | size=13 color=ink lineHeight=1.45`,
  )

  return lines.join('\n') + '\n'
}

/**
 * Applies a single interactive quiz action (`reveal<id>` or `master<id>`)
 * directly via incremental `surface.apply()` ops (no full deck rebuild!).
 */
export function buildQuizActionOps(deckId, actionName, state) {
  const deck = DECKS[deckId] ?? DECKS.lexicon
  const isReveal = actionName.startsWith('reveal')
  const isMaster = actionName.startsWith('master')
  if (!isReveal && !isMaster) return null
  const cardId = actionName.slice(6)
  const card = deck.cards.find(c => c.id === cardId)
  if (!card) return null

  if (isReveal) {
    state.revealed[cardId] = !state.revealed[cardId]
  } else {
    state.mastered[cardId] = !state.mastered[cardId]
    if (state.mastered[cardId]) state.revealed[cardId] = true
  }

  const isRevealed = Boolean(state.revealed[cardId])
  const isMastered = Boolean(state.mastered[cardId])
  const statusText = isMastered ? 'Mastered' : isRevealed ? 'Revealed' : 'Recall'
  const statusColor = isMastered
    ? { style: 'teal-deep' }
    : isRevealed
      ? { style: 'rose-ink' }
      : { style: 'slate-muted' }
  const statusBg = isMastered
    ? { style: 'teal-wash' }
    : isRevealed
      ? { style: 'rose-wash' }
      : { style: 'parchment' }
  const borderCol = isMastered ? { style: 'teal-deep' } : { style: 'rule-warm' }
  const masteredCount = deck.cards.filter(c => state.mastered[c.id]).length

  const tree = { page: 'home' }
  return {
    card,
    isRevealed,
    isMastered,
    masteredCount,
    ops: [
      {
        op: 'setText',
        tree,
        id: 'deckprog',
        text: `${masteredCount}/${deck.cards.length} mastered`,
      },
      {
        op: 'setStyle',
        tree,
        id: `c${cardId}`,
        layer: 'base',
        decl: { border: { width: 1, color: borderCol } },
      },
      {
        op: 'setText',
        tree,
        id: `s${cardId}`,
        text: statusText,
      },
      {
        op: 'setStyle',
        tree,
        id: `s${cardId}`,
        layer: 'base',
        decl: { color: statusColor, bg: statusBg },
      },
      {
        op: 'setText',
        tree,
        id: `g${cardId}`,
        text: isRevealed ? card.gloss : card.prompt,
      },
      {
        op: 'setStyle',
        tree,
        id: `g${cardId}`,
        layer: 'base',
        decl: { color: isRevealed ? 'ink' : { style: 'slate-muted' } },
      },
      {
        op: 'setProps',
        tree,
        id: `r${cardId}`,
        props: { label: isRevealed ? 'Hide Gloss' : 'Reveal Meaning' },
      },
      {
        op: 'setStyle',
        tree,
        id: `r${cardId}`,
        layer: 'base',
        decl: {
          bg: isRevealed ? { style: 'parchment' } : 'brand',
          color: isRevealed ? 'ink' : 'bg',
        },
      },
      {
        op: 'setProps',
        tree,
        id: `m${cardId}`,
        props: { label: isMastered ? 'Mastered ✓' : 'Mark Mastered' },
      },
      {
        op: 'setStyle',
        tree,
        id: `m${cardId}`,
        layer: 'base',
        decl: {
          bg: isMastered ? { style: 'teal-wash' } : { style: 'parchment' },
          color: isMastered ? { style: 'teal-deep' } : 'ink',
        },
      },
    ],
  }
}
