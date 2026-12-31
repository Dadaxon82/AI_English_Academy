/**
 * A0.1 «Alifbo», undoş harflar uçtadan: hozirça B C D.
 *
 * Yöli A darsiniki bilan bir xil, farqi ikkita. Söz boşidagi tovuş uçun javob —
 * harfning özi: yakka undoş yozuvi yöq, tovuş doim söz içida eşitiladi. «Ikki xil
 * eşitiliş» har uçlikda bitta harfga tegişli (bu yerda C: «k» yoki «s»).
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit özgarmaydi: natijalar şu ID lar bilan saqlanadi.
 */
import type { LetterItem, LetterLesson, LetterSkill } from './types'
import { au, sound, text, word, type Opt, type W } from './vowels'

interface Consonant {
  upper: string
  lower: string
  nameIpa: string
  nameN: number
  phraseN: number
  /** Kartadagi rasmli söz. */
  word: W
  noteUz: string
  imageAltUz: string
}

const B: Consonant = {
  upper: 'B',
  lower: 'b',
  nameIpa: 'biː',
  nameN: 2,
  phraseN: 73,
  word: { en: 'bus', n: 59, uz: 'avtobus' },
  noteUz: 'Özbekça «b» bilan deyarli bir xil. Söz oxirida ham «p»ga aylanmaydi, jarangli qoladi.',
  imageAltUz: 'Sariq avtobus rasmi',
}
const C: Consonant = {
  upper: 'C',
  lower: 'c',
  nameIpa: 'siː',
  nameN: 63,
  phraseN: 74,
  word: { en: 'cat', n: 65, uz: 'muşuk' },
  noteUz: 'Cat sözida c harfi «k»dek eşitiladi. Undan keyin e, i yoki y kelsa, «s»dek eşitiladi: city (şahar).',
  imageAltUz: 'Muşuk rasmi',
}
const D: Consonant = {
  upper: 'D',
  lower: 'd',
  nameIpa: 'diː',
  nameN: 64,
  phraseN: 75,
  word: { en: 'dog', n: 66, uz: 'it' },
  noteUz: 'Özbekça «d»ga yaqin, lekin til uçi tişga emas, tiş ortidagi milkka tegadi.',
  imageAltUz: 'It rasmi',
}

const LETTERS = [B, C, D]
const HARD: W[] = [C.word, { en: 'cake', n: 8, uz: 'tort' }, { en: 'cup', n: 60, uz: 'piyola' }]
const SOFT: W[] = [{ en: 'city', n: 70, uz: 'şahar' }, { en: 'rice', n: 71, uz: 'guruç' }, { en: 'face', n: 72, uz: 'yuz' }]

const HINT: Record<LetterSkill, string> = {
  case: 'Şaklini eslang: b ning halqasi öngda, d niki çapda, c esa oçiq yoy.',
  name: 'Yana bir marta tinglang. Uç nomning oxiri bir xil, farqi faqat birinçi tovuşda.',
  sound: 'Sözni yana tinglang va faqat birinçi tovuşiga e’tibor bering. Keyin uni bus, cat va dog bilan soliştiring.',
  contrast: 'c dan keyingi harfga qarang: e, i yoki y bölsa, u boşqaça eşitiladi.',
}

const whyCase = (x: Consonant) => `${x.upper} va ${x.lower} — bir harfning katta va kiçik şakllari.`
const whyName = (x: Consonant) => `Bu harfning nomi — /${x.nameIpa}/. Yozilişi: ${x.upper} ${x.lower}.`
const whyStart = (x: Consonant, w: W) => `${w.en} (${w.uz}) sözi ${x.lower} harfi bilan boşlanadi, xuddi ${x.word.en} (${x.word.uz}) kabi.`
const whyPair = (soft: W, hard: W) => `${soft.en} (${soft.uz}) sözida c «s»dek eşitiladi, çunki undan keyin ${/c([eiy])/.exec(soft.en)![1]} kelgan. ${hard.en} (${hard.uz}) sözida esa «k»dek.`

const item = (no: string, skill: LetterSkill, promptUz: string, options: Opt[], key: number, whyUz: string, audio?: number): LetterItem => ({
  id: `a0-ex-p1-bcd-${no}`,
  skill,
  promptUz,
  ...(audio ? { audioId: au(audio) } : {}),
  options: options.map((o, i) => ({ id: `o${i + 1}`, ...o })),
  answerId: `o${key}`,
  hintUz: HINT[skill],
  whyUz,
})
const practice = (i: LetterItem, canvas?: string) => ({ kind: 'item' as const, mode: 'practice' as const, item: i, ...(canvas ? { canvas } : {}) })

const NAMES = [B.nameN, C.nameN, D.nameN]
const WHICH_START = 'Sözni tinglang. U qaysi harf bilan boşlanadi?'
const WHICH_SOFT = 'Qaysi sözda c harfi «s»dek eşitiladi?'
const WHICH_SOUND = 'Sözni tinglang. Undagi c harfi qanday eşitiladi?'

export const setBcd: LetterLesson = {
  id: 'a0-p1-set-bcd',
  level: 'A0',
  moduleUz: 'A0.1 Alifbo',
  titleUz: 'B, C, D harflari',
  headingUz: '6-dars',
  upper: 'BCD',
  lower: 'bcd',
  minutesUz: '8–10 daqiqa',
  goalsUz: {
    case: 'b va d ni almaştirmay taniy olaman.',
    name: 'Telefonda B, C va D nomlarini ajrata olaman.',
    sound: 'Eşitgan sözim qaysi harf bilan boşlanişini topa olaman.',
    contrast: 'c harfi «k» yoki «s»dek eşitilişini ajrata olaman.',
  },
  skillsUz: { case: 'Katta va kiçik şakl', name: 'Harf nomi', sound: 'Söz boşidagi harf', contrast: 'c ning ikki tovuşi' },
  examples: {
    case: { textUz: 'b ning halqasi tik çiziqning öng tomonida, d niki çap tomonida.', clips: [] },
    name: { textUz: 'Uç nomni ketma-ket tinglang: farqi birinçi tovuşda.', clips: LETTERS.map((x) => ({ audioId: au(x.nameN), labelUz: x.upper })) },
    sound: { textUz: 'Uç sözni tinglang va boşidagi tovuşni soliştiring.', clips: LETTERS.map((x) => ({ audioId: au(x.word.n), labelUz: x.word.en })) },
    contrast: { textUz: 'cat sözida c «k»dek, city sözida «s»dek eşitiladi.', clips: [C.word, SOFT[0]!].map((w) => ({ audioId: au(w.n), labelUz: w.en })) },
  },
  book: [
    {
      kind: 'goal',
      titleUz: 'Bu harflar qayerda kerak böladi?',
      textUz: 'Dilnoza mehmonxonaga qönğiroq qildi. Telefonda B, C va D nomlari öxşaş eşitiladi, şuning uçun u ismining birinçi harfini söz bilan aniqlaştirdi:',
      audioId: au(D.phraseN),
      phraseEn: 'D, as in dog.',
      phraseUz: 'D, dog sözidagi D.',
    },
    {
      kind: 'letter',
      titleUz: 'B, C, D harflari',
      textUz: `Harf nomlari: ${LETTERS.map((x) => `${x.upper} /${x.nameIpa}/`).join(', ')}.`,
      noteUz: 'Uçala nomning oxiri bir xil: çöziq /iː/. Farqi birinçi tovuşda, şuning uçun uni aniq ayting.',
      letters: LETTERS.map((x) => ({ upper: x.upper, lower: x.lower, audioId: au(x.nameN) })),
    },
    ...LETTERS.map((x) => ({
      kind: 'word' as const,
      titleUz: `${x.word.en} — ${x.word.uz}`,
      textUz: `${x.word.en} sözi ${x.lower} harfi bilan boşlanadi.`,
      noteUz: x.noteUz,
      wordAudioId: au(x.word.n),
      nameAudioId: au(x.nameN),
      wordEn: x.word.en,
      wordUz: x.word.uz,
      imageAltUz: x.imageAltUz,
    })),
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: b va d ni almaştiriş. b ning halqasi öngda, d niki çapda.',
      pointsUz: ['B /biː/, C /siː/, D /diː/: farqi birinçi tovuşda.', 'c odatda «k»dek eşitiladi: cat, cup.', 'c dan keyin e, i yoki y kelsa, «s»dek: face, city.'],
    },
  ],
  practice: [
    { kind: 'item', mode: 'sample', item: item('w1', 'case', 'Katta B ga mos kiçik harfni tanlang.', text('d', 'b', 'p'), 2, whyCase(B)) },
    practice(item('w2', 'name', 'Tinglang va eşitgan harfingizni tanlang.', text('B', 'C', 'D'), 2, whyName(C), C.nameN)),
    practice(item('w3', 'case', 'Harflar orasidan kiçik d ni tanlang.', text('b', 'p', 'd', 'c'), 3, 'Tanlaganingiz — kiçik d. Uning katta şakli — D.'), 'd'),
    practice(item('w4', 'sound', WHICH_START, text('B', 'C', 'D'), 3, whyStart(D, { en: 'desk', n: 68, uz: 'parta, iş stoli' }), 68)),
    {
      kind: 'listen',
      id: 'two-sounds',
      titleUz: 'Bitta harf, ikki xil tovuş',
      textUz: 'Ikki sözni tinglang. Ikkalasi ham c bilan boşlanadi, lekin birinçisi «k»dek, ikkinçisi «s»dek eşitiladi.',
      audioIds: [au(C.word.n), au(SOFT[0]!.n)],
    },
    practice(item('w5', 'contrast', WHICH_SOUND, text('«k»dek', '«s»dek'), 2, whyPair(SOFT[0]!, HARD[0]!), SOFT[0]!.n)),
    practice(item('w6', 'sound', WHICH_START, text('D', 'B', 'C'), 2, whyStart(B, { en: 'bed', n: 29, uz: 'karavot' }), 29)),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Eslab ayting', textUz: 'Ekranga qaramasdan uç harf nomini ovoz çiqarib ayting. Söng namunani tinglab, birinçi tovuşlarni soliştiring.', audioIds: NAMES.map(au) },
    practice(item('w7', 'name', 'Telefondagi odam sözni harflab aytyapti. Birinçi harf qaysi?', text('D', 'C', 'B'), 3, '«B, as in bus» — «B, bus sözidagi B». Öxşaş harflarni telefonda şunday aniqlaştiriş odat.', B.phraseN)),
  ],
  test: [
    {
      skill: 'case',
      items: [
        item('t1', 'case', 'Katta D ning kiçik şaklini toping.', text('b', 'd', 'p'), 2, whyCase(D)),
        item('t1b', 'case', 'Kiçik b ning katta şaklini toping.', text('D', 'P', 'B'), 3, whyCase(B)),
        item('t1c', 'case', 'Qaysi juftlikda bitta harfning ikki şakli bor?', text('D d', 'B d', 'D b'), 1, whyCase(D)),
      ],
    },
    {
      skill: 'name',
      items: [
        item('t2', 'name', 'Qaysi harfni eşitdingiz?', text('C', 'B', 'D'), 3, whyName(D), D.nameN),
        item('t2b', 'name', 'Uç yozuvni tinglang. Qaysi birida C harfining nomi aytiladi?', sound(...NAMES), 2, whyName(C)),
        item('t2c', 'name', 'Tinglang va harfni tanlang.', text('B', 'D', 'C'), 1, whyName(B), B.nameN),
      ],
    },
    {
      skill: 'sound',
      items: [
        item('t3', 'sound', WHICH_START, text('D', 'C', 'B'), 2, whyStart(C, { en: 'clock', n: 50, uz: 'devor soati' }), 50),
        item('t3b', 'sound', WHICH_START, text('C', 'D', 'B'), 2, whyStart(D, { en: 'door', n: 67, uz: 'eşik' }), 67),
        item('t3c', 'sound', WHICH_START, text('B', 'D', 'C'), 1, whyStart(B, { en: 'bag', n: 13, uz: 'sumka' }), 13),
      ],
    },
    {
      skill: 'contrast',
      items: [
        item('t4', 'contrast', WHICH_SOFT, word(HARD[0]!, SOFT[0]!), 2, whyPair(SOFT[0]!, HARD[0]!)),
        item('t4b', 'contrast', WHICH_SOFT, word(SOFT[1]!, HARD[1]!), 1, whyPair(SOFT[1]!, HARD[1]!)),
        item('t4c', 'contrast', WHICH_SOFT, word(HARD[2]!, SOFT[2]!), 2, whyPair(SOFT[2]!, HARD[2]!)),
      ],
    },
  ],
  recovery: [
    item('r1', 'case', 'Katta B ning kiçik şaklini tanlang.', text('d', 'b'), 2, whyCase(B)),
    item('r2', 'name', 'Harf nomini tinglang va harfni tanlang.', text('D', 'B'), 1, whyName(D), D.nameN),
    item('r3', 'sound', WHICH_START, text('B', 'D'), 2, whyStart(D, { en: 'day', n: 69, uz: 'kun' }), 69),
    item('r4', 'contrast', WHICH_SOUND, text('«s»dek', '«k»dek'), 1, whyPair(SOFT[2]!, HARD[0]!), SOFT[2]!.n),
  ],
  sourceUz: 'Matn va savollar loyiha uçun yozilgan. Ovoz: sintezlangan (Kokoro-82M). Til mutaxassisi körigi: kutilmoqda.',
}
