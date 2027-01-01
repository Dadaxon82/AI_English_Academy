/**
 * A0.1 «Alifbo», undoş harflar uçtadan: B C D, F G H, J K L, M N P, Q R S, T V W, X Y Z.
 *
 * Yöli A darsiniki bilan bir xil, farqi ikkita. Söz boşidagi tovuş uçun javob —
 * harfning özi: yakka undoş yozuvi yöq, tovuş doim söz içida eşitiladi. Törtinçi
 * könikma (`contrast`) har uçlikda bitta talaffuz tuzoği: c ning ikki tovuşi,
 * öqilmaydigan k, v va w farqi. Yöl bitta joyda (`consonantLesson`), har uçlikning
 * sözlari, öxşaş şakllari va izohi alohida yozilgan.
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit özgarmaydi: natijalar şu ID lar bilan saqlanadi.
 */
import { LETTER_AUDIO } from './audio'
import type { LetterItem, LetterLesson, LetterSkill } from './types'
import { cap, text, type Opt } from './vowels'

/** Yozuv transkript böyiça topiladi: raqam qölda yozilmaydi. */
export function clip(transcript: string): string {
  const found = LETTER_AUDIO.find((a) => a.transcript === transcript)
  if (!found) throw new Error(`Yozuv reyestrda yöq: ${transcript}`)
  return found.id
}

interface W {
  en: string
  uz: string
}
const w = (en: string, uz: string): W => ({ en, uz })

interface Consonant {
  upper: string
  lower: string
  nameIpa: string
  /** Kartadagi rasmli söz. */
  word: W
  noteUz: string
  imageAltUz: string
  /** Şakli öxşaş kiçik va katta harflar. */
  lows: [string, string]
  ups: [string, string]
  /** Şu harf bilan boşlanadigan (X da: tugaydigan) boşqa sözlar. */
  more: W[]
  atEnd?: true
}

interface SetSpec {
  no: number
  letters: [Consonant, Consonant, Consonant]
  goalUz: string
  shapeGoalUz: string
  /** b va d kabi çalkaşadigan şakl haqida: birinçi yordam va misol. */
  shapeUz: string
  namesNoteUz: string
  nameHintUz: string
  contrast: {
    skillUz: string
    goalUz: string
    exampleUz: string
    hintUz: string
    listenTitleUz: string
    listenUz: string
    whichUz: string
    askUz: string
    /** [oddiy, maxsus] javob yozuvi. */
    labels: [string, string]
    plain: [W, W, W]
    special: [W, W, W]
    whyUz: (special: W, plain: W) => string
    /** Sözning yozilişi javobni oçib qöysa, variant faqat yozuv böladi. */
    hidden?: true
  }
  mistakeUz: string
  pointsUz: string[]
}

export const phraseOf = (x: Pick<Consonant, 'upper' | 'word'>) => `${x.upper}, as in ${x.word.en}.`

function consonantLesson(s: SetSpec): LetterLesson {
  const [x, y, z] = s.letters
  const code = s.letters.map((l) => l.lower).join('')
  const list = s.letters.map((l) => l.upper).join(', ')
  const c = s.contrast
  const place = (l: Consonant) => (l.atEnd ? 'tugaydi' : 'boşlanadi')

  const hint: Record<LetterSkill, string> = {
    case: `Şaklini eslang. ${s.shapeUz}`,
    name: s.nameHintUz,
    sound: `Sözni yana tinglang va ${x.atEnd ? 'boşi bilan oxirgi' : 'birinçi'} tovuşiga e’tibor bering. Keyin uni ${s.letters.map((l) => l.word.en).join(', ')} sözlari bilan soliştiring.`,
    contrast: c.hintUz,
  }
  const whyCase = (l: Consonant) => `${l.upper} va ${l.lower} — bir harfning katta va kiçik şakllari.`
  const whyName = (l: Consonant) => `Bu harfning nomi — /${l.nameIpa}/. Yozilişi: ${l.upper} ${l.lower}.`
  const whyStart = (l: Consonant, v: W) => `${cap(v.en)} (${v.uz}) sözi ${l.lower} harfi bilan ${place(l)}, xuddi ${l.word.en} (${l.word.uz}) kabi.`

  const item = (no: string, skill: LetterSkill, promptUz: string, options: Opt[], key: number, whyUz: string, audioId?: string): LetterItem => ({
    id: `a0-ex-p1-${code}-${no}`,
    skill,
    promptUz,
    ...(audioId ? { audioId } : {}),
    options: options.map((o, i) => ({ id: `o${i + 1}`, ...o })),
    answerId: `o${key}`,
    hintUz: hint[skill],
    whyUz,
  })
  const practice = (i: LetterItem, canvas?: string) => ({ kind: 'item' as const, mode: 'practice' as const, item: i, ...(canvas ? { canvas } : {}) })
  /** Söz -> harf: `order` — variantlar tartibi. */
  const start = (no: string, l: Consonant, v: W, order: Consonant[]) =>
    item(no, 'sound', `Sözni tinglang. U qaysi harf bilan ${place(l)}?`, text(...order.map((o) => o.upper)), order.indexOf(l) + 1, whyStart(l, v), clip(v.en))
  /** Ikki söz -> qaysi biri maxsus. */
  const which = (no: string, n: number, specialFirst: boolean) => {
    const pair = specialFirst ? [c.special[n]!, c.plain[n]!] : [c.plain[n]!, c.special[n]!]
    const options = pair.map((v): Opt => ({ ...(c.hidden ? {} : { text: v.en }), audioId: clip(v.en) }))
    return item(no, 'contrast', c.whichUz, options, specialFirst ? 1 : 2, c.whyUz(c.special[n]!, c.plain[n]!))
  }

  return {
    id: `a0-p1-set-${code}`,
    level: 'A0',
    moduleUz: 'A0.1 Alifbo',
    titleUz: `${list} harflari`,
    headingUz: `${s.no}-dars`,
    upper: s.letters.map((l) => l.upper).join(''),
    lower: code,
    minutesUz: '8–10 daqiqa',
    goalsUz: {
      case: s.shapeGoalUz,
      name: `${list} nomlarini eşitib ajrata olaman.`,
      sound: `Eşitgan sözim qaysi harf bilan ${x.atEnd ? 'boşlaniş yoki tugaşini' : 'boşlanişini'} topa olaman.`,
      contrast: c.goalUz,
    },
    skillsUz: { case: 'Katta va kiçik şakl', name: 'Harf nomi', sound: x.atEnd ? 'Sözdagi harf' : 'Söz boşidagi harf', contrast: c.skillUz },
    examples: {
      case: { textUz: s.shapeUz, clips: [] },
      name: { textUz: 'Uç nomni ketma-ket tinglang va soliştiring.', clips: s.letters.map((l) => ({ audioId: clip(l.upper), labelUz: l.upper })) },
      sound: { textUz: 'Uç sözni tinglang va harflarini soliştiring.', clips: s.letters.map((l) => ({ audioId: clip(l.word.en), labelUz: l.word.en })) },
      contrast: { textUz: c.exampleUz, clips: [c.plain[0], c.special[0]].map((v) => ({ audioId: clip(v.en), labelUz: v.en })) },
    },
    book: [
      { kind: 'goal', titleUz: 'Bu harflar qayerda kerak böladi?', textUz: s.goalUz, audioId: clip(phraseOf(z)), phraseEn: phraseOf(z), phraseUz: `${z.upper}, ${z.word.en} sözidagi ${z.upper}.` },
      {
        kind: 'letter',
        titleUz: `${list} harflari`,
        textUz: `Harf nomlari: ${s.letters.map((l) => `${l.upper} /${l.nameIpa}/`).join(', ')}.`,
        noteUz: s.namesNoteUz,
        letters: s.letters.map((l) => ({ upper: l.upper, lower: l.lower, audioId: clip(l.upper) })),
      },
      ...s.letters.map((l) => ({
        kind: 'word' as const,
        titleUz: `${l.word.en} — ${l.word.uz}`,
        textUz: `${cap(l.word.en)} sözi ${l.lower} harfi bilan ${place(l)}.`,
        noteUz: l.noteUz,
        wordAudioId: clip(l.word.en),
        nameAudioId: clip(l.upper),
        wordEn: l.word.en,
        wordUz: l.word.uz,
        imageAltUz: l.imageAltUz,
      })),
      { kind: 'summary', titleUz: 'Esda tuting', mistakeUz: s.mistakeUz, pointsUz: s.pointsUz },
    ],
    practice: [
      { kind: 'item', mode: 'sample', item: item('w1', 'case', `Katta ${x.upper} ga mos kiçik harfni tanlang.`, text(x.lows[0], x.lower, x.lows[1]), 2, whyCase(x)) },
      practice(item('w2', 'name', 'Tinglang va eşitgan harfingizni tanlang.', text(x.upper, y.upper, z.upper), 2, whyName(y), clip(y.upper))),
      practice(item('w3', 'case', `Harflar orasidan kiçik ${z.lower} ni tanlang.`, text(z.lows[0], z.lows[1], z.lower, y.lower), 3, `Tanlaganingiz — kiçik ${z.lower}. Uning katta şakli — ${z.upper}.`), z.lower),
      practice(start('w4', z, z.more[0]!, [x, y, z])),
      { kind: 'listen', id: 'two-sounds', titleUz: c.listenTitleUz, textUz: c.listenUz, audioIds: [clip(c.plain[0].en), clip(c.special[0].en)] },
      practice(item('w5', 'contrast', c.askUz, text(...c.labels), 2, c.whyUz(c.special[0], c.plain[0]), clip(c.special[0].en))),
      practice(start('w6', x, x.more[0]!, [z, x, y])),
      { kind: 'recall', id: 'say-aloud', titleUz: 'Eslab ayting', textUz: 'Ekranga qaramasdan uç harf nomini ovoz çiqarib ayting. Söng namunani tinglab soliştiring.', audioIds: s.letters.map((l) => clip(l.upper)) },
      practice(
        item('w7', 'name', 'Telefondagi odam sözni harflab aytyapti. Birinçi harf qaysi?', text(z.upper, y.upper, x.upper), 3, `«${phraseOf(x).slice(0, -1)}» — «${x.upper}, ${x.word.en} sözidagi ${x.upper}». Telefonda harfni şunday aniqlaştiriş odat.`, clip(phraseOf(x))),
      ),
    ],
    test: [
      {
        skill: 'case',
        items: [
          item('t1', 'case', `Katta ${z.upper} ning kiçik şaklini toping.`, text(z.lows[0], z.lower, z.lows[1]), 2, whyCase(z)),
          item('t1b', 'case', `Kiçik ${x.lower} ning katta şaklini toping.`, text(x.ups[0], x.ups[1], x.upper), 3, whyCase(x)),
          item('t1c', 'case', 'Qaysi juftlikda bitta harfning ikki şakli bor?', text(`${z.upper} ${z.lower}`, `${x.upper} ${z.lower}`, `${z.upper} ${x.lower}`), 1, whyCase(z)),
        ],
      },
      {
        skill: 'name',
        items: [
          item('t2', 'name', 'Qaysi harfni eşitdingiz?', text(y.upper, x.upper, z.upper), 3, whyName(z), clip(z.upper)),
          item('t2b', 'name', `Uç yozuvni tinglang. Qaysi birida ${y.upper} harfining nomi aytiladi?`, s.letters.map((l) => ({ audioId: clip(l.upper) })), 2, whyName(y)),
          item('t2c', 'name', 'Tinglang va harfni tanlang.', text(x.upper, z.upper, y.upper), 1, whyName(x), clip(x.upper)),
        ],
      },
      { skill: 'sound', items: [start('t3', y, y.more[0]!, [z, y, x]), start('t3b', z, z.more[1]!, [y, z, x]), start('t3c', x, x.more[1]!, [x, z, y])] },
      { skill: 'contrast', items: [which('t4', 0, false), which('t4b', 1, true), which('t4c', 2, false)] },
    ],
    recovery: [
      item('r1', 'case', `Katta ${x.upper} ning kiçik şaklini tanlang.`, text(x.lows[0], x.lower), 2, whyCase(x)),
      item('r2', 'name', 'Harf nomini tinglang va harfni tanlang.', text(z.upper, x.upper), 1, whyName(z), clip(z.upper)),
      start('r3', z, z.word, [y, z]),
      item('r4', 'contrast', c.askUz, text(c.labels[1], c.labels[0]), 1, c.whyUz(c.special[2], c.plain[0]), clip(c.special[2].en)),
    ],
    sourceUz: 'Matn va savollar loyiha uçun yozilgan. Ovoz: sintezlangan (Kokoro-82M). Til mutaxassisi körigi: kutilmoqda.',
  }
}

export const setBcd = consonantLesson({
  no: 6,
  letters: [
    { upper: 'B', lower: 'b', nameIpa: 'biː', word: w('bus', 'avtobus'), noteUz: 'Özbekça «b» bilan deyarli bir xil. Söz oxirida ham «p»ga aylanmaydi, jarangli qoladi.', imageAltUz: 'Sariq avtobus rasmi', lows: ['d', 'p'], ups: ['D', 'P'], more: [w('bed', 'karavot'), w('bag', 'sumka')] },
    { upper: 'C', lower: 'c', nameIpa: 'siː', word: w('cat', 'muşuk'), noteUz: 'Cat sözida c harfi «k»dek eşitiladi. Undan keyin e, i yoki y kelsa, «s»dek eşitiladi: city (şahar).', imageAltUz: 'Muşuk rasmi', lows: ['e', 'o'], ups: ['G', 'O'], more: [w('clock', 'devor soati')] },
    { upper: 'D', lower: 'd', nameIpa: 'diː', word: w('dog', 'it'), noteUz: 'Özbekça «d»ga yaqin, lekin til uçi tişga emas, tiş ortidagi milkka tegadi.', imageAltUz: 'It rasmi', lows: ['b', 'p'], ups: ['B', 'O'], more: [w('desk', 'parta, iş stoli'), w('door', 'eşik')] },
  ],
  goalUz: 'Dilnoza mehmonxonaga qönğiroq qildi. Telefonda B, C va D nomlari öxşaş eşitiladi, şuning uçun u ismining birinçi harfini söz bilan aniqlaştirdi:',
  shapeGoalUz: 'b va d ni almaştirmay taniy olaman.',
  shapeUz: 'b ning halqasi tik çiziqning öng tomonida, d niki çap tomonida.',
  namesNoteUz: 'Uçala nomning oxiri bir xil: çöziq /iː/. Farqi birinçi tovuşda, şuning uçun uni aniq ayting.',
  nameHintUz: 'Yana bir marta tinglang. Uç nomning oxiri bir xil, farqi faqat birinçi tovuşda.',
  contrast: {
    skillUz: 'c ning ikki tovuşi',
    goalUz: 'c harfi «k» yoki «s»dek eşitilişini ajrata olaman.',
    exampleUz: 'Cat sözida c «k»dek, city sözida «s»dek eşitiladi.',
    hintUz: 'c dan keyingi harfga qarang: e, i yoki y bölsa, u boşqaça eşitiladi.',
    listenTitleUz: 'Bitta harf, ikki xil tovuş',
    listenUz: 'Ikki sözni tinglang. Ikkalasi ham c bilan boşlanadi, lekin birinçisi «k»dek, ikkinçisi «s»dek eşitiladi.',
    whichUz: 'Qaysi sözda c harfi «s»dek eşitiladi?',
    askUz: 'Sözni tinglang. Undagi c harfi qanday eşitiladi?',
    labels: ['«k»dek', '«s»dek'],
    plain: [w('cat', 'muşuk'), w('cake', 'tort'), w('cup', 'piyola')],
    special: [w('city', 'şahar'), w('rice', 'guruç'), w('ice', 'muz')],
    whyUz: (a, b) => `${cap(a.en)} (${a.uz}) sözida c «s»dek eşitiladi, çunki undan keyin ${/c([eiy])/.exec(a.en)![1]} kelgan. ${cap(b.en)} (${b.uz}) sözida esa «k»dek.`,
  },
  mistakeUz: 'Köp uçraydigan xato: b va d ni almaştiriş. b ning halqasi öngda, d niki çapda.',
  pointsUz: ['B /biː/, C /siː/, D /diː/: farqi birinçi tovuşda.', 'c odatda «k»dek eşitiladi: cat, cup.', 'c dan keyin e, i yoki y kelsa, «s»dek: ice, city.'],
})

export const setFgh = consonantLesson({
  no: 7,
  letters: [
    { upper: 'F', lower: 'f', nameIpa: 'ɛf', word: w('fish', 'baliq'), noteUz: 'Pastki lab yuqori tişga tegadi. Uni «p» bilan almaştirmang.', imageAltUz: 'Baliq rasmi', lows: ['t', 'j'], ups: ['E', 'P'], more: [w('family', 'oila'), w('food', 'ovqat')] },
    { upper: 'G', lower: 'g', nameIpa: 'dʒiː', word: w('goat', 'eçki'), noteUz: 'Harf nomi «j» tovuşi bilan boşlanadi, lekin goat sözida g özbekça «g»dek eşitiladi.', imageAltUz: 'Eçki rasmi', lows: ['q', 'y'], ups: ['C', 'O'], more: [w('garden', 'boğ')] },
    { upper: 'H', lower: 'h', nameIpa: 'eɪtʃ', word: w('house', 'uy, hovli'), noteUz: 'Yengil nafas bilan aytiladi, özbekça «h»ga yaqin. «x»dek qattiq emas.', imageAltUz: 'Uy rasmi', lows: ['n', 'b'], ups: ['N', 'K'], more: [w('hat', 'şlyapa'), w('hand', 'qöl')] },
  ],
  goalUz: 'Hasan onlayn dökondan buyurtma beryapti. Operator ismini harflab söradi, Hasan birinçi harfni şunday aytdi:',
  shapeGoalUz: 'f, g va h ni öxşaş harflardan ajrata olaman.',
  shapeUz: 'g ning dumi çapga burilgan, q niki töğri. h ning çap çiziği n nikidan baland.',
  namesNoteUz: 'F nomi qisqa «e» bilan boşlanadi: /ɛf/. H nomi — /eɪtʃ/: A nomiga «ç» qöşilgandek. G nomi — /dʒiː/.',
  nameHintUz: 'Yana bir marta tinglang. Bittasi «f» bilan, bittasi «ç» bilan tugaydi, bittasi «j» bilan boşlanadi.',
  contrast: {
    skillUz: 'g ning ikki tovuşi',
    goalUz: 'g harfi «g» yoki «j»dek eşitilişini ajrata olaman.',
    exampleUz: 'Goat sözida g özbekça «g»dek, page sözida «j»dek eşitiladi.',
    hintUz: 'g dan keyingi harfga qarang: e, i yoki y bölsa, u köpinça boşqaça eşitiladi.',
    listenTitleUz: 'Bitta harf, ikki xil tovuş',
    listenUz: 'Ikki sözni tinglang. Ikkalasida ham g bor: birinçisida «g»dek, ikkinçisida «j»dek eşitiladi.',
    whichUz: 'Qaysi sözda g harfi «j»dek eşitiladi?',
    askUz: 'Sözni tinglang. Undagi g harfi qanday eşitiladi?',
    labels: ['«g»dek', '«j»dek'],
    plain: [w('goat', 'eçki'), w('bag', 'sumka'), w('game', 'öyin')],
    special: [w('page', 'sahifa'), w('orange', 'apelsin'), w('giraffe', 'jirafa')],
    whyUz: (a, b) => `${cap(a.en)} (${a.uz}) sözida g «j»dek eşitiladi, çunki undan keyin ${/g([eiy])/.exec(a.en)![1]} kelgan. ${cap(b.en)} (${b.uz}) sözida esa «g»dek.`,
  },
  mistakeUz: 'Köp uçraydigan xato: harflab aytganda G ni özbekça «ge» deyiş. Inglizça nomi — /dʒiː/.',
  pointsUz: ['F /ɛf/, G /dʒiː/, H /eɪtʃ/.', 'g odatda «g»dek eşitiladi: goat, bag.', 'g dan keyin e, i yoki y kelsa, köpinça «j»dek: page, giraffe. Istisno ham bor: get (olmoq).'],
})

export const setJkl = consonantLesson({
  no: 8,
  letters: [
    { upper: 'J', lower: 'j', nameIpa: 'dʒeɪ', word: w('juice', 'şarbat'), noteUz: 'Özbekça «jöja» sözidagi «j»ga yaqin.', imageAltUz: 'Bir stakan şarbat rasmi', lows: ['i', 'g'], ups: ['I', 'U'], more: [w('job', 'iş'), w('jacket', 'kurtka')] },
    { upper: 'K', lower: 'k', nameIpa: 'keɪ', word: w('key', 'kalit'), noteUz: 'Söz boşida biroz nafas bilan aytiladi. Harf nomi va key sözi öxşaş, lekin bir xil emas: /keɪ/ va /kiː/.', imageAltUz: 'Kalit rasmi', lows: ['h', 'x'], ups: ['X', 'H'], more: [w('kitchen', 'oşxona')] },
    { upper: 'L', lower: 'l', nameIpa: 'ɛl', word: w('lemon', 'limon'), noteUz: 'Til uçi tiş ortidagi milkka tegadi. Özbekça «l»ga yaqin.', imageAltUz: 'Limon rasmi', lows: ['i', 't'], ups: ['I', 'T'], more: [w('lamp', 'çiroq'), w('leg', 'oyoq')] },
  ],
  goalUz: 'Laylo dorixonaga dori buyurtma qilyapti. Dorixonaçi ismini yozib oliş uçun harflab söradi. Laylo birinçi harfni şunday aytdi:',
  shapeGoalUz: 'j, k va l ni i, h va t dan ajrata olaman.',
  shapeUz: 'l — nuqtasiz baland tik çiziq. i kalta va nuqtali, j nuqtali va dumi pastga tuşgan.',
  namesNoteUz: 'J va K nomlari bir xil tugaydi: /dʒeɪ/ va /keɪ/. Farqi birinçi tovuşda.',
  nameHintUz: 'Yana bir marta tinglang: bittasi «j» bilan, bittasi «k» bilan boşlanadi, bittasi «l» bilan tugaydi.',
  contrast: {
    skillUz: 'Öqilmaydigan k',
    goalUz: 'k yoziladigan, lekin eşitilmaydigan sözni topa olaman.',
    exampleUz: 'Key sözida k eşitiladi, knife sözida esa yöq: u «n»dan boşlanadi.',
    hintUz: 'k dan keyingi harfga qarang: söz kn bilan boşlansa, k öqilmaydi.',
    listenTitleUz: 'Yoziladi, lekin eşitilmaydi',
    listenUz: 'Ikki sözni tinglang: key va knife. Ikkalasi ham k bilan yoziladi, lekin ikkinçisida k eşitilmaydi.',
    whichUz: 'Qaysi sözda k yoziladi, lekin eşitilmaydi?',
    askUz: 'Sözni tinglang. U k bilan yoziladi. Şu k eşitiladimi?',
    labels: ['Ha, eşitiladi', 'Yöq, eşitilmaydi'],
    plain: [w('key', 'kalit'), w('milk', 'sut'), w('king', 'şoh')],
    special: [w('knife', 'piçoq'), w('knee', 'tizza'), w('know', 'bilmoq')],
    whyUz: (a, b) => `${cap(a.en)} (${a.uz}) sözi kn bilan boşlanadi: k yoziladi, lekin öqilmaydi. ${cap(b.en)} (${b.uz}) sözida k eşitiladi.`,
  },
  mistakeUz: 'Köp uçraydigan xato: J va G nomlarini almaştiriş. J — /dʒeɪ/, G — /dʒiː/.',
  pointsUz: ['J /dʒeɪ/, K /keɪ/, L /ɛl/.', 'Söz kn bilan boşlansa, k öqilmaydi: knife, know.', 'Kiçik l nuqtasiz: uni i bilan almaştirmang.'],
})

export const setMnp = consonantLesson({
  no: 9,
  letters: [
    { upper: 'M', lower: 'm', nameIpa: 'ɛm', word: w('moon', 'oy'), noteUz: 'Özbekça «m» bilan bir xil: lablar yopiladi.', imageAltUz: 'Yarim oy rasmi', lows: ['n', 'w'], ups: ['N', 'W'], more: [w('mother', 'ona'), w('man', 'erkak kişi')] },
    { upper: 'N', lower: 'n', nameIpa: 'ɛn', word: w('nose', 'burun'), noteUz: 'Lablar oçiq, til uçi milkda. M bilan farqi şunda.', imageAltUz: 'Burun rasmi', lows: ['m', 'h'], ups: ['M', 'H'], more: [w('nine', 'töqqiz')] },
    { upper: 'P', lower: 'p', nameIpa: 'piː', word: w('pen', 'ruçka'), noteUz: 'Söz boşida nafas bilan aytiladi: kaftingizni oğzingizga tutsangiz, havo sezasiz.', imageAltUz: 'Kök ruçka rasmi', lows: ['b', 'q'], ups: ['B', 'R'], more: [w('park', 'park, istirohat boği'), w('paper', 'qoğoz')] },
  ],
  goalUz: 'Parviz mehmonxonada xona band qilyapti. Aloqa yomon, şuning uçun u ismining birinçi harfini söz bilan aniqlaştirdi:',
  shapeGoalUz: 'm va n ni, p va b ni almaştirmay taniy olaman.',
  shapeUz: 'm da ikkita yoy bor, n da bitta. p ning çiziği pastga tuşadi, b niki yuqoriga çiqadi.',
  namesNoteUz: 'M va N nomlari telefonda juda öxşaş: /ɛm/ va /ɛn/. Aytayotganda M da lab yopiladi, N da oçiq qoladi.',
  nameHintUz: 'Yana bir marta tinglang va oxirgi tovuşga e’tibor bering: lab yopilganmi yoki oçiqmi?',
  contrast: {
    skillUz: 'ph birikmasi',
    goalUz: 'ph birga «f»dek eşitilişini bilaman.',
    exampleUz: 'Pen sözida p oddiy eşitiladi, phone sözida ph birga «f»dek.',
    hintUz: 'p dan keyin h bor-yöqligiga qarang.',
    listenTitleUz: 'p va ph',
    listenUz: 'Ikki sözni tinglang: pen va phone. Ikkalasi ham p bilan boşlanadi, lekin ikkinçisida ph birga «f»dek eşitiladi.',
    whichUz: 'Qaysi sözda p va h birga «f»dek eşitiladi?',
    askUz: 'Sözni tinglang. Uning yozilişida p bor. U qanday eşitiladi?',
    labels: ['«p»dek', '«f»dek'],
    plain: [w('pen', 'ruçka'), w('cup', 'piyola'), w('park', 'park')],
    special: [w('phone', 'telefon'), w('photo', 'surat'), w('elephant', 'fil')],
    whyUz: (a, b) => `${cap(a.en)} (${a.uz}) sözida ph birga «f»dek eşitiladi. ${cap(b.en)} (${b.uz}) sözida h yöq, p oddiy eşitiladi.`,
  },
  mistakeUz: 'Köp uçraydigan xato: telefonda M va N ni çalkaştiriş. Şunday vaqtda söz qöşing: «M, as in moon».',
  pointsUz: ['M /ɛm/, N /ɛn/, P /piː/.', 'm da ikkita yoy, n da bitta.', 'ph birga «f»dek eşitiladi: phone, photo.'],
})

export const setQrs = consonantLesson({
  no: 10,
  letters: [
    { upper: 'Q', lower: 'q', nameIpa: 'kjuː', word: w('queen', 'qiroliça'), noteUz: 'Özbekça «q»dek çuqur aytilmaydi. Deyarli doim qu bölib yoziladi va «ku» emas, «kw»dek eşitiladi.', imageAltUz: 'Tojli qiroliça rasmi', lows: ['p', 'g'], ups: ['O', 'G'], more: [w('question', 'savol'), w('quiet', 'tinç')] },
    { upper: 'R', lower: 'r', nameIpa: 'ɑr', word: w('rain', 'yomğir'), noteUz: 'Til titramaydi va tanglayga tegmaydi. Özbekça «r»dan farqi şunda.', imageAltUz: 'Bulut va yomğir rasmi', lows: ['n', 't'], ups: ['P', 'B'], more: [w('room', 'xona')] },
    { upper: 'S', lower: 's', nameIpa: 'ɛs', word: w('sun', 'quyoş'), noteUz: 'Söz boşida özbekça «s»dek eşitiladi.', imageAltUz: 'Quyoş rasmi', lows: ['z', 'c'], ups: ['Z', 'C'], more: [w('six', 'olti'), w('sister', 'opa yoki singil')] },
  ],
  goalUz: 'Sardor yetkazib beriş xizmatiga qönğiroq qildi. Operator ismini harflab söradi. Sardor birinçi harfni şunday aytdi:',
  shapeGoalUz: 'q ni p va g dan, s ni z dan ajrata olaman.',
  shapeUz: 'q ning halqasi çapda, p niki öngda. s egri çiziq, z esa ötkir burçakli.',
  namesNoteUz: 'S nomi — /ɛs/: oldida qisqa «e» bor. R nomi — /ɑr/, uni özbekça «er» demang.',
  nameHintUz: 'Yana bir marta tinglang: bittasi «k» bilan boşlanadi, bittasi «s» bilan tugaydi.',
  contrast: {
    skillUz: 's ning ikki tovuşi',
    goalUz: 's harfi «s» yoki «z»dek eşitilişini ajrata olaman.',
    exampleUz: 'Sun sözida s «s»dek, nose sözida «z»dek eşitiladi.',
    hintUz: 's ning joyiga qarang: ikki unli harf orasida u köpinça boşqaça eşitiladi.',
    listenTitleUz: 'Bitta harf, ikki xil tovuş',
    listenUz: 'Ikki sözni tinglang. Ikkalasida ham s bor: birinçisida «s»dek, ikkinçisida «z»dek eşitiladi.',
    whichUz: 'Qaysi sözda s harfi «z»dek eşitiladi?',
    askUz: 'Sözni tinglang. Undagi s harfi qanday eşitiladi?',
    labels: ['«s»dek', '«z»dek'],
    plain: [w('sun', 'quyoş'), w('bus', 'avtobus'), w('six', 'olti')],
    special: [w('nose', 'burun'), w('music', 'musiqa'), w('rose', 'atirgul')],
    whyUz: (a, b) => `${cap(a.en)} (${a.uz}) sözida s ikki unli harf orasida turadi va «z»dek eşitiladi. ${cap(b.en)} (${b.uz}) sözida esa «s»dek.`,
  },
  mistakeUz: 'Köp uçraydigan xato: queen sözini özbekça «q» bilan boşlaş. Uning boşi /kw/.',
  pointsUz: ['Q /kjuː/, R /ɑr/, S /ɛs/.', 'q dan keyin deyarli doim u keladi: queen, quiet.', 's söz boşida «s»dek, ikki unli harf orasida köpinça «z»dek: nose, music.'],
})

export const setTvw = consonantLesson({
  no: 11,
  letters: [
    { upper: 'T', lower: 't', nameIpa: 'tiː', word: w('tree', 'daraxt'), noteUz: 'Til uçi tişga emas, milkka tegadi va biroz nafas çiqadi.', imageAltUz: 'Daraxt rasmi', lows: ['f', 'l'], ups: ['I', 'L'], more: [w('ten', 'ön'), w('table', 'stol')] },
    { upper: 'V', lower: 'v', nameIpa: 'viː', word: w('van', 'furgon'), noteUz: 'Yuqori tiş pastki labga tegadi va jaranglaydi.', imageAltUz: 'Yuk furgoni rasmi', lows: ['u', 'y'], ups: ['U', 'Y'], more: [w('video', 'video')] },
    { upper: 'W', lower: 'w', nameIpa: 'ˈdʌbəljuː', word: w('window', 'deraza'), noteUz: 'Lablar xuddi «u» deyayotgandek yumaloqlaşadi, tiş labga tegmaydi.', imageAltUz: 'Deraza rasmi', lows: ['m', 'u'], ups: ['M', 'N'], more: [w('week', 'hafta'), w('water', 'suv')] },
  ],
  goalUz: 'Zafar mehmonxonada Wi-Fi parolini söradi. Xodim birinçi harfni adaşmasligi uçun söz bilan aytdi:',
  shapeGoalUz: 'v va w ni, t va f ni ajrata olaman.',
  shapeUz: 'v da bitta burçak pastda, w da ikkita. t ning ilmoği pastda, f niki tepada.',
  namesNoteUz: 'W nomi «ikkita u» degani: /ˈdʌbəljuː/. Alifbodagi eng uzun nom. T va V nomlari bir xil tugaydi: /tiː/, /viː/.',
  nameHintUz: 'Yana bir marta tinglang: bittasi juda uzun, qolgan ikkitasining farqi birinçi tovuşda.',
  contrast: {
    skillUz: 'v va w farqi',
    goalUz: 'v va w bilan boşlanadigan sözlarni eşitib ajrata olaman.',
    exampleUz: 'Van sözida tiş labga tegadi, window sözida lablar yumaloqlaşadi.',
    hintUz: 'Söz boşini tinglang: «u»dan boşlangandek eşitilsa, bu w.',
    listenTitleUz: 'v va w',
    listenUz: 'Ikki sözni tinglang: van va window. Özbekçada ikkalasi bir harf bilan yoziladi, inglizçada esa boşqa-boşqa tovuş.',
    whichUz: 'Ikki yozuvni tinglang. Qaysi söz w bilan boşlanadi?',
    askUz: 'Sözni tinglang. U v bilan boşlanadimi yoki w bilan?',
    labels: ['v bilan', 'w bilan'],
    plain: [w('van', 'furgon'), w('village', 'qişloq'), w('vest', 'jilet')],
    special: [w('window', 'deraza'), w('water', 'suv'), w('west', 'ğarb')],
    whyUz: (a, b) => `${cap(a.en)} (${a.uz}) sözi w bilan boşlanadi: lablar yumaloq, tiş tegmaydi. ${cap(b.en)} (${b.uz}) sözi v bilan: yuqori tiş pastki labga tegadi.`,
    hidden: true,
  },
  mistakeUz: 'Köp uçraydigan xato: w ni v deb aytiş. Vest (jilet) va west (ğarb) — boşqa-boşqa sözlar.',
  pointsUz: ['T /tiː/, V /viː/, W /ˈdʌbəljuː/.', 'v da tiş labga tegadi: van.', 'w da lablar yumaloqlaşadi: window.'],
})

export const setXyz = consonantLesson({
  no: 12,
  letters: [
    { upper: 'X', lower: 'x', nameIpa: 'ɛks', word: w('fox', 'tulki'), noteUz: 'Bitta harf, ikki tovuş: «ks». Özbekça «x»dek aytilmaydi. Söz boşida kam uçraydi, köpinça oxirida keladi.', imageAltUz: 'Tulki rasmi', lows: ['k', 'v'], ups: ['K', 'V'], more: [w('box', 'quti'), w('six', 'olti')], atEnd: true },
    { upper: 'Y', lower: 'y', nameIpa: 'waɪ', word: w('yogurt', 'yogurt'), noteUz: 'Söz boşida özbekça «y»dek eşitiladi. Harf nomi esa /waɪ/.', imageAltUz: 'Bir idiş yogurt rasmi', lows: ['v', 'u'], ups: ['V', 'T'], more: [w('yes', 'ha')] },
    { upper: 'Z', lower: 'z', nameIpa: 'ziː', word: w('zebra', 'zebra'), noteUz: 'Özbekça «z» bilan bir xil.', imageAltUz: 'Zebra rasmi', lows: ['s', 'n'], ups: ['S', 'N'], more: [w('zoo', 'hayvonot boği'), w('zero', 'nol')] },
  ],
  goalUz: 'Zuhra aviakassaga familiyasini harflab aytyapti. Z va C nomlari telefonda öxşaş eşitilişi mumkin, şuning uçun u söz qöşdi:',
  shapeGoalUz: 'x, y va z ni öxşaş harflardan ajrata olaman.',
  shapeUz: 'x da ikki çiziq kesişadi. y ning dumi pastga tuşadi, v niki yöq. z ötkir burçakli, s egri.',
  namesNoteUz: 'Z nomi amerikança — /ziː/. Britaniyada uni /zɛd/ deyişadi, ikkalasi ham töğri.',
  nameHintUz: 'Yana bir marta tinglang: bittasi «ks» bilan tugaydi, bittasi «way»ga öxşaydi.',
  contrast: {
    skillUz: 'y ning ikki tovuşi',
    goalUz: 'y harfi «y» yoki «ay»dek eşitilişini ajrata olaman.',
    exampleUz: 'Yes sözida y «y»dek, my sözida «ay»dek eşitiladi.',
    hintUz: 'y ning joyiga qarang: u söz boşidami yoki qisqa sözning oxiridami?',
    listenTitleUz: 'Bitta harf, ikki xil tovuş',
    listenUz: 'Ikki sözni tinglang. Ikkalasida ham y bor: söz boşida «y»dek, qisqa söz oxirida «ay»dek eşitiladi.',
    whichUz: 'Qaysi sözda y harfi «ay»dek eşitiladi?',
    askUz: 'Sözni tinglang. Undagi y harfi qanday eşitiladi?',
    labels: ['«y»dek', '«ay»dek'],
    plain: [w('yes', 'ha'), w('yellow', 'sariq'), w('yogurt', 'yogurt')],
    special: [w('my', 'mening'), w('sky', 'osmon'), w('fly', 'uçmoq')],
    whyUz: (a, b) => `${cap(a.en)} (${a.uz}) qisqa söz, y uning oxirida «ay»dek eşitiladi. ${cap(b.en)} (${b.uz}) sözining boşida esa «y»dek.`,
  },
  mistakeUz: 'Köp uçraydigan xato: fox yoki box sözini özbekça «x» bilan tugatiş. Inglizça x — «ks».',
  pointsUz: ['X /ɛks/, Y /waɪ/, Z /ziː/.', 'x «ks»dek eşitiladi: fox, box, six.', 'y söz boşida «y»dek, my va sky kabi qisqa sözlarda «ay»dek.'],
})
