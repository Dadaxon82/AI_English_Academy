/**
 * A0.1 «Alifbo»: uçta aralaş takror va yakuniy test.
 *
 * Yangi harf yöq: ötilgan harflar aralaş tartibda qaytadi. Törtinçi könikma
 * (`contrast`) — harflab aytilgan ism yoki sözni taniş: variantlar bir-ikki harfga
 * farq qiladi, şuning uçun har harfni eşitiş kerak. Yakuniy testning mashq qismida
 * 26 harfning har biriga bittadan savol bor.
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit özgarmaydi: natijalar şu ID lar bilan saqlanadi.
 */
import { clip } from './consonants'
import type { BookCard, LetterItem, LetterLesson, LetterSkill, PracticeStep } from './types'
import { cap, text } from './vowels'

/** Savol: [tekşiriladigan harf yoki söz, variantlar bitta qatorda]. Kalit variantlar içidan topiladi. */
type Q = [key: string, options: string]
type Word = [en: string, uz: string, options: string]

const HINT: Record<LetterSkill, string> = {
  case: 'Harfning halqasi, dumi va balandligiga qarang: ular qaysi tomonda?',
  name: 'Yana bir marta tinglang. Nomning boşi va oxirini alohida eşitib köring.',
  sound: 'Sözni yana tinglang va özingiz sekin takrorlang. Birinçi tovuşda töxtang.',
  contrast: 'Yana tinglang va har harfni qoğozga yozib boring. Keyin yozganingizni variantlar bilan soliştiring.',
}

const spelled = (word: string) => [...word.toUpperCase()].join(', ')

function kit(code: string) {
  const item = (no: string, skill: LetterSkill, promptUz: string, options: string, key: string, whyUz: string, audioId?: string): LetterItem => {
    const list = text(...options.split(' '))
    return {
      id: `a0-ex-p1-${code}-${no}`,
      skill,
      promptUz,
      ...(audioId ? { audioId } : {}),
      options: list.map((o, i) => ({ id: `o${i + 1}`, ...o })),
      answerId: `o${list.findIndex((o) => o.text === key) + 1}`,
      hintUz: HINT[skill],
      whyUz,
    }
  }
  const pair = (l: string) => `${l.toUpperCase()} va ${l.toLowerCase()} — bir harfning katta va kiçik şakllari.`
  const name = (l: string) => `Bu ${l} harfining nomi. Yozilişi: ${l} ${l.toLowerCase()}.`
  return {
    toLower: (no: string, [l, o]: Q) => item(no, 'case', `Katta ${l} ning kiçik şaklini toping.`, o, l.toLowerCase(), pair(l)),
    toUpper: (no: string, [l, o]: Q) => item(no, 'case', `Kiçik ${l} ning katta şaklini toping.`, o, l.toUpperCase(), pair(l)),
    find: (no: string, [l, o]: Q) => item(no, 'case', `Harflar orasidan kiçik ${l} ni tanlang.`, o, l, pair(l)),
    /** Variantlar «Dd,Db» körinişida: ekranda «D d» va «D b». */
    pairs: (no: string, l: string, o: string): LetterItem => {
      const i = item(no, 'case', 'Qaysi juftlikda bitta harfning ikki şakli bor?', o, `${l}${l.toLowerCase()}`, pair(l))
      return { ...i, options: i.options.map((x) => ({ ...x, text: [...x.text!].join(' ') })) }
    },
    name: (no: string, [l, o]: Q) => item(no, 'name', 'Qaysi harfni eşitdingiz?', o, l, name(l), clip(l)),
    phone: (no: string, [l, o]: Q, word: string, uz: string) =>
      item(no, 'name', 'Telefondagi odam harfni söz bilan aniqlaştirdi. Qaysi harf?', o, l, `«${l}, as in ${word}» — «${l}, ${word} (${uz}) sözidagi ${l}».`, clip(`${l}, as in ${word}.`)),
    /** Variantlar — uçta yozuv. */
    which: (no: string, [l, o]: Q): LetterItem => {
      const i = item(no, 'name', `Uç yozuvni tinglang. Qaysi birida ${l} harfining nomi aytiladi?`, o, l, name(l))
      return { ...i, options: i.options.map((x) => ({ id: x.id, audioId: clip(x.text!) })) }
    },
    start: (no: string, [en, uz, o]: Word) =>
      item(no, 'sound', 'Sözni tinglang. U qaysi harf bilan boşlanadi?', o, en[0]!.toUpperCase(), `${cap(en)} (${uz}) sözi ${en[0]} harfi bilan boşlanadi.`, clip(en)),
    end: (no: string, [en, uz, o]: Word) =>
      item(no, 'sound', 'Sözni tinglang. U qaysi harf bilan tugaydi?', o, en.at(-1)!.toUpperCase(), `${cap(en)} (${uz}) sözi ${en.at(-1)} harfi bilan tugaydi.`, clip(en)),
    /** Katta harf bilan yozilgani — ism, qolgani — inglizça söz (tarjimasi bilan). */
    spell: (no: string, [en, uz, o]: Word) =>
      item(no, 'contrast', uz ? 'Söz harflab aytildi. Qaysi söz?' : 'Mijoz ismini harflab aytdi. Qaysi ism?', o, en, `Harflar: ${spelled(en)}. Demak, ${en}${uz ? ` (${uz})` : ''}.`, clip(spelled(en))),
  }
}

const ask = (item: LetterItem, canvas?: string): PracticeStep => ({ kind: 'item', mode: 'practice', item, ...(canvas ? { canvas } : {}) })
const letters = (all: string) => [...all].map((l) => ({ upper: l, lower: l.toLowerCase(), audioId: clip(l) }))

interface Frame {
  code: string
  titleUz: string
  headingUz: string
  badge: string
  minutesUz: string
  /** Kim, qayerda harflab aytyapti. */
  goalUz: string
  goalName: string
  caseGoalUz: string
  soundGoalUz: string
  cards: BookCard[]
  /** Yengil misollar: [şakl izohi, nomlari soliştiriladigan harflar, sözlar, harflab aytilgan söz]. */
  help: { shapeUz: string; names: string; words: string[]; spelled: string }
  practice: PracticeStep[]
  test: Record<LetterSkill, LetterItem[]>
  recovery: LetterItem[]
}

function mixLesson(f: Frame): LetterLesson {
  return {
    id: `a0-p1-${f.code}`,
    level: 'A0',
    moduleUz: 'A0.1 Alifbo',
    titleUz: f.titleUz,
    headingUz: f.headingUz,
    upper: f.badge,
    lower: f.badge.toLowerCase(),
    minutesUz: f.minutesUz,
    goalsUz: {
      case: f.caseGoalUz,
      name: 'Harflarni aralaş tartibda nomidan taniy olaman.',
      sound: f.soundGoalUz,
      contrast: 'Harflab aytilgan ism yoki sözni topa olaman.',
    },
    skillsUz: { case: 'Katta va kiçik şakl', name: 'Harf nomi', sound: 'Sözdagi harf', contrast: 'Harflab aytilgan söz' },
    examples: {
      case: { textUz: f.help.shapeUz, clips: [] },
      name: { textUz: 'Nomlarni ketma-ket tinglang va soliştiring.', clips: [...f.help.names].map((l) => ({ audioId: clip(l), labelUz: l })) },
      sound: { textUz: 'Sözlarni tinglang va birinçi harfini soliştiring.', clips: f.help.words.map((v) => ({ audioId: clip(v), labelUz: v })) },
      contrast: { textUz: `Tinglang: ${f.help.spelled} sözi harflab aytiladi. Har harf alohida, orada qisqa tanaffus bor.`, clips: [{ audioId: clip(spelled(f.help.spelled)), labelUz: spelled(f.help.spelled) }] },
    },
    book: [
      { kind: 'goal', titleUz: 'Bugun nima qilasiz?', textUz: f.goalUz, audioId: clip(spelled(f.goalName)), phraseEn: spelled(f.goalName), phraseUz: `${f.goalName} ismi harflab aytildi.` },
      ...f.cards,
    ],
    practice: f.practice,
    test: (['case', 'name', 'sound', 'contrast'] as const).map((skill) => ({ skill, items: f.test[skill] })),
    recovery: f.recovery,
    sourceUz: 'Matn va savollar loyiha uçun yozilgan. Ovoz: sintezlangan (Kokoro-82M). Til mutaxassisi körigi: kutilmoqda.',
  }
}

const recall = (textUz: string, all: string): PracticeStep => ({ kind: 'recall', id: 'say-aloud', titleUz: 'Eslab ayting', textUz, audioIds: [...all].map(clip) })

const m1 = kit('mix1')
export const mix1 = mixLesson({
  code: 'mix-1',
  titleUz: '1-takror: ilk 11 harf',
  headingUz: '1-takror',
  badge: 'A–H',
  minutesUz: '8–10 daqiqa',
  goalUz: 'Habib bankka qönğiroq qildi. Xodim ismini harflab aytişni söradi. Siz ham bugun harflab aytilgan sözlarni topasiz:',
  goalName: 'Habib',
  caseGoalUz: 'Unlilar va B–H harflarining katta-kiçik şaklini topa olaman.',
  soundGoalUz: 'Eşitgan sözim qaysi harf bilan boşlanişini topa olaman.',
  cards: [
    { kind: 'letter', titleUz: 'A, E va I nomlari', textUz: 'A /eɪ/, E /iː/, I /aɪ/.', noteUz: 'Inglizça E nomi özbekça «i»ga öxşaydi, I nomi esa «ay»ga. Harflab aytganda eng köp şu uçtasi çalkaşadi.', letters: letters('AEI') },
    { kind: 'letter', titleUz: 'B, D va G nomlari', textUz: 'B /biː/, D /diː/, G /dʒiː/.', noteUz: 'Uçalasi /iː/ bilan tugaydi. Farqi faqat birinçi tovuşda.', letters: letters('BDG') },
    { kind: 'summary', titleUz: 'Esda tuting', mistakeUz: 'Köp uçraydigan xato: E ni eşitib, i deb yoziş. E nomi — /iː/, I nomi — /aɪ/.', pointsUz: ['A /eɪ/, E /iː/, I /aɪ/.', 'Harflab aytilganda har harfni eşitgan zahoti yozib boring.', 'Bitta harf sözni özgartiradi: bag (sumka), big (katta).'] },
  ],
  help: { shapeUz: 'b ning halqasi tik çiziqning öng tomonida, d niki çap tomonida.', names: 'AEI', words: ['apple', 'egg', 'insect'], spelled: 'bag' },
  practice: [
    { kind: 'item', mode: 'sample', item: m1.toLower('w1', ['A', 'o a e']) },
    ask(m1.name('w2', ['E', 'A E I'])),
    ask(m1.find('w3', ['g', 'b d g h']), 'g'),
    ask(m1.start('w4', ['elephant', 'fil', 'I E A'])),
    { kind: 'listen', id: 'spelled-pair', titleUz: 'Bitta harf — boşqa söz', textUz: 'Ikki sözni tinglang: bag (sumka) va big (katta). Harflab aytganda farqi faqat örtadagi harfda.', audioIds: [clip('B, A, G'), clip('B, I, G')] },
    ask(m1.spell('w5', ['bed', 'karavot', 'bad bed dad'])),
    ask(m1.start('w6', ['garden', 'boğ', 'D G B'])),
    recall('Ekranga qaramasdan A, E, I nomlarini ovoz çiqarib ayting. Söng namunani tinglab soliştiring.', 'AEI'),
    ask(m1.phone('w7', ['B', 'D G B'], 'bus', 'avtobus')),
    ask(m1.spell('w8', ['bag', 'sumka', 'big bag bug'])),
  ],
  test: {
    case: [m1.toLower('t1', ['B', 'd b h']), m1.toUpper('t1b', ['e', 'F E G']), m1.pairs('t1c', 'D', 'Db Dd Bd')],
    name: [m1.name('t2', ['A', 'I A E']), m1.which('t2b', ['G', 'B D G']), m1.name('t2c', ['D', 'B D G'])],
    sound: [m1.start('t3', ['animal', 'hayvon', 'A O E']), m1.start('t3b', ['family', 'oila', 'H F B']), m1.start('t3c', ['insect', 'haşarot', 'I E A'])],
    contrast: [m1.spell('t4', ['Adiba', '', 'Abida Adiba Habiba']), m1.spell('t4b', ['big', 'katta', 'bag bug big']), m1.spell('t4c', ['dad', 'dada', 'bad dad bed'])],
  },
  recovery: [m1.toLower('r1', ['H', 'b h']), m1.name('r2', ['H', 'A H']), m1.start('r3', ['hand', 'qöl', 'H F']), m1.spell('r4', ['Habib', '', 'Habiba Habib'])],
})

const m2 = kit('mix2')
export const mix2 = mixLesson({
  code: 'mix-2',
  titleUz: '2-takror: A dan P gaça',
  headingUz: '2-takror',
  badge: 'A–P',
  minutesUz: '8–10 daqiqa',
  goalUz: 'Alim şifokor qabuliga yozilyapti. Qabulxonada Olim deb yozib qöyişmasin deb, u ismini harflab aytdi:',
  goalName: 'Alim',
  caseGoalUz: 'A dan P gaça harflarning katta-kiçik şaklini topa olaman.',
  soundGoalUz: 'Eşitgan sözim qaysi harf bilan boşlanişini topa olaman.',
  cards: [
    { kind: 'letter', titleUz: 'J, G va K nomlari', textUz: 'J /dʒeɪ/, G /dʒiː/, K /keɪ/.', noteUz: 'J va G bir xil boşlanadi, J va K bir xil tugaydi. Şuning uçun J ni boşidan oxirigaça eşitiş kerak.', letters: letters('JGK') },
    { kind: 'letter', titleUz: 'L, M va N nomlari', textUz: 'L /ɛl/, M /ɛm/, N /ɛn/.', noteUz: 'Uçalasi bir xil boşlanadi. Farqi oxirgi tovuşda: M da lab yopiladi.', letters: letters('LMN') },
    { kind: 'summary', titleUz: 'Esda tuting', mistakeUz: 'Köp uçraydigan xato: G ni eşitib, J deb yoziş. G /dʒiː/ — oxiri «i», J /dʒeɪ/ — oxiri «ey».', pointsUz: ['J /dʒeɪ/, G /dʒiː/, K /keɪ/.', 'M va N ni söz bilan aniqlaştiring: «M, as in moon».', 'O nomi — /oʊ/, A nomi — /eɪ/: Olim va Alim şu bilan farq qiladi.'] },
  ],
  help: { shapeUz: 'm da ikkita yoy bor, n da bitta. p ning çiziği pastga tuşadi, b niki yuqoriga çiqadi.', names: 'JGK', words: ['juice', 'key', 'lemon'], spelled: 'Olim' },
  practice: [
    { kind: 'item', mode: 'sample', item: m2.toLower('w1', ['M', 'n m h']) },
    ask(m2.name('w2', ['J', 'G J K'])),
    ask(m2.find('w3', ['p', 'b p d g']), 'p'),
    ask(m2.start('w4', ['kitchen', 'oşxona', 'G K P'])),
    { kind: 'listen', id: 'spelled-pair', titleUz: 'Birinçi harfga e’tibor bering', textUz: 'Ikki ismni tinglang: Olim va Alim. Farqi faqat birinçi harfda.', audioIds: [clip('O, L, I, M'), clip('A, L, I, M')] },
    ask(m2.spell('w5', ['Kamila', '', 'Jamila Kamila Malika'])),
    ask(m2.start('w6', ['lamp', 'çiroq', 'N L M'])),
    recall('Ekranga qaramasdan J, G, K nomlarini ovoz çiqarib ayting. Söng namunani tinglab soliştiring.', 'JGK'),
    ask(m2.phone('w7', ['M', 'N M L'], 'moon', 'oy')),
    ask(m2.spell('w8', ['Olim', '', 'Alim Halim Olim'])),
  ],
  test: {
    case: [m2.toLower('t1', ['L', 'i l j']), m2.toUpper('t1b', ['n', 'M N H']), m2.pairs('t1c', 'P', 'Pb Pp Bp')],
    name: [m2.name('t2', ['G', 'J G P']), m2.which('t2b', ['N', 'M N L']), m2.name('t2c', ['P', 'B P D'])],
    sound: [m2.start('t3', ['nine', 'töqqiz', 'M N L']), m2.start('t3b', ['job', 'iş', 'J K P']), m2.start('t3c', ['mother', 'ona', 'N M P'])],
    contrast: [m2.spell('t4', ['Komil', '', 'Kamol Komil Jamil']), m2.spell('t4b', ['Jamol', '', 'Jamol Kamol Jamil']), m2.spell('t4c', ['Malika', '', 'Kamila Jamila Malika'])],
  },
  recovery: [m2.toLower('r1', ['K', 'h k']), m2.name('r2', ['K', 'J K']), m2.start('r3', ['paper', 'qoğoz', 'B P']), m2.spell('r4', ['Alim', '', 'Olim Alim'])],
})

const m3 = kit('mix3')
export const mix3 = mixLesson({
  code: 'mix-3',
  titleUz: '3-takror: A dan Z gaça',
  headingUz: '3-takror',
  badge: 'A–Z',
  minutesUz: '8–10 daqiqa',
  goalUz: 'Aziza poyezdga çipta olyapti. Kassir Aziz deb yozib qöymasligi uçun u ismini oxirigaça harflab aytdi:',
  goalName: 'Aziza',
  caseGoalUz: '26 harfning katta-kiçik şaklini aralaş tartibda topa olaman.',
  soundGoalUz: 'Eşitgan sözim qaysi harf bilan boşlanişini topa olaman.',
  cards: [
    { kind: 'letter', titleUz: 'U, Q va W nomlari', textUz: 'U /juː/, Q /kjuː/, W /ˈdʌbəljuː/.', noteUz: 'Uçalasi «yu» bilan tugaydi. Q da oldidan «k» eşitiladi, W esa eng uzun nom.', letters: letters('UQW') },
    { kind: 'letter', titleUz: 'S, X va Z nomlari', textUz: 'S /ɛs/, X /ɛks/, Z /ziː/.', noteUz: 'S va X bir xil boşlanib, bir xil tugaydi: X da orada «k» bor. Z nomi esa /iː/ bilan tugaydi.', letters: letters('SXZ') },
    { kind: 'summary', titleUz: 'Esda tuting', mistakeUz: 'Köp uçraydigan xato: Y nomini «i» deyiş. Y — /waɪ/, I — /aɪ/.', pointsUz: ['Q /kjuː/, U /juː/, W /ˈdʌbəljuː/.', 'S /ɛs/, X /ɛks/.', 'Aziz va Aziza oxirgi harf bilan farq qiladi: harflab aytilganda oxirigaça tinglang.'] },
  ],
  help: { shapeUz: 'q ning halqasi çapda, p niki öngda. v da bitta burçak pastda, w da ikkita.', names: 'UQW', words: ['van', 'rain', 'sun'], spelled: 'Zafar' },
  practice: [
    { kind: 'item', mode: 'sample', item: m3.toLower('w1', ['Q', 'p q g']) },
    ask(m3.name('w2', ['X', 'S X Z'])),
    ask(m3.find('w3', ['z', 's x n z']), 'z'),
    ask(m3.start('w4', ['video', 'video', 'W V B'])),
    { kind: 'listen', id: 'spelled-pair', titleUz: 'Oxirgi harfgaça tinglang', textUz: 'Ikki yozuvni tinglang: Aziza ismi va fox (tulki) sözi. Har harf alohida aytiladi.', audioIds: [clip('A, Z, I, Z, A'), clip('F, O, X')] },
    ask(m3.spell('w5', ['Zafar', '', 'Jafar Safar Zafar'])),
    ask(m3.start('w6', ['question', 'savol', 'Q S R'])),
    recall('Ekranga qaramasdan U, Q, W nomlarini ovoz çiqarib ayting. Söng namunani tinglab soliştiring.', 'UQW'),
    ask(m3.phone('w7', ['Z', 'C S Z'], 'zebra', 'zebra')),
    ask(m3.spell('w8', ['fox', 'tulki', 'fix fox box'])),
  ],
  test: {
    case: [m3.toLower('t1', ['R', 'n r t']), m3.toUpper('t1b', ['w', 'V W M']), m3.pairs('t1c', 'Y', 'Vy Yv Yy')],
    name: [m3.name('t2', ['S', 'X S F']), m3.which('t2b', ['V', 'B V T']), m3.name('t2c', ['U', 'Q U W'])],
    sound: [m3.start('t3', ['week', 'hafta', 'V W Y']), m3.start('t3b', ['zero', 'nol', 'S Z R']), m3.start('t3c', ['yellow', 'sariq', 'Y J V'])],
    contrast: [m3.spell('t4', ['Umar', '', 'Omar Umar Anvar']), m3.spell('t4b', ['Zarina', '', 'Karina Marina Zarina']), m3.spell('t4c', ['Yusuf', '', 'Yusuf Yunus Usmon'])],
  },
  recovery: [m3.toLower('r1', ['T', 'f t']), m3.name('r2', ['Y', 'I Y']), m3.start('r3', ['room', 'xona', 'R S']), m3.spell('r4', ['Aziza', '', 'Aziz Aziza'])],
})

const f = kit('final')
export const alphabetFinal = mixLesson({
  code: 'final',
  titleUz: 'Alifbo yakuniy testi: 26 harf',
  headingUz: 'Yakuniy test',
  badge: '26',
  minutesUz: '12–15 daqiqa',
  goalUz: 'Avval 26 harfning har biriga bittadan savol, keyin törtta test savoli beriladi. Boşlaşdan oldin Laziz ismini harflab eşiting:',
  goalName: 'Laziz',
  caseGoalUz: 'Istalgan harfning katta va kiçik şaklini topa olaman.',
  soundGoalUz: 'Eşitgan sözim qaysi harf bilan boşlaniş yoki tugaşini topa olaman.',
  cards: [
    {
      kind: 'summary',
      titleUz: 'Nomlari öxşaş harflar',
      mistakeUz: 'Harf nomini eşitganda avval guruhini, keyin farq qiladigan tovuşini toping.',
      pointsUz: ['A, H, J, K: nomida /eɪ/ bor.', 'B, C, D, E, G, P, T, V, Z: /iː/ bilan tugaydi.', 'F, L, M, N, S, X: /ɛ/ bilan boşlanadi.', 'I va Y: /aɪ/ bilan tugaydi.', 'Q, U, W: /uː/ bilan tugaydi.', 'O /oʊ/ va R /ɑr/ boşqalariga öxşamaydi.'],
    },
  ],
  help: { shapeUz: 'b va d, p va q — halqasi qaysi tomonda ekaniga qarang. l nuqtasiz, i va j nuqtali.', names: 'EIA', words: ['pen', 'window', 'octopus'], spelled: 'Laziz' },
  practice: [
    ask(f.name('w1', ['E', 'A E I Y'])),
    ask(f.toLower('w2', ['B', 'd p b q'])),
    ask(f.start('w3', ['kitchen', 'oşxona', 'G T K H'])),
    ask(f.name('w4', ['G', 'J G D K'])),
    ask(f.toLower('w5', ['L', 'i j t l'])),
    ask(f.name('w6', ['V', 'B P V T'])),
    ask(f.toLower('w7', ['Q', 'g q p y'])),
    ask(f.name('w8', ['M', 'N M L F'])),
    ask(f.start('w9', ['week', 'hafta', 'V Y W R'])),
    ask(f.name('w10', ['I', 'E Y I A'])),
    ask(f.toLower('w11', ['H', 'n h k b'])),
    ask(f.name('w12', ['C', 'Z S C T'])),
    ask(f.start('w13', ['paper', 'qoğoz', 'B P F D'])),
    ask(f.name('w14', ['S', 'S X F C'])),
    ask(f.toLower('w15', ['D', 'b q d p'])),
    ask(f.name('w16', ['J', 'G K A J'])),
    ask(f.end('w17', ['box', 'quti', 'P X T N'])),
    ask(f.toLower('w18', ['R', 'r n t f'])),
    ask(f.name('w19', ['Y', 'I W Y U'])),
    ask(f.name('w20', ['N', 'M L N S'])),
    ask(f.start('w21', ['olive', 'zaytun', 'E O I L'])),
    ask(f.toLower('w22', ['T', 'f l i t'])),
    ask(f.name('w23', ['U', 'Q U W O'])),
    ask(f.name('w24', ['Z', 'Z C V X'])),
    ask(f.toLower('w25', ['F', 't f j l'])),
    ask(f.name('w26', ['A', 'H E A I'])),
    ask(f.spell('w27', ['Dilnoza', '', 'Dilfuza Dilnoza Dildora'])),
  ],
  test: {
    case: [f.toLower('t1', ['G', 'q g y']), f.toUpper('t1b', ['i', 'L I J']), f.pairs('t1c', 'M', 'Nm Mm Nh')],
    name: [f.name('t2', ['W', 'U W Q']), f.which('t2b', ['E', 'A E I']), f.name('t2c', ['H', 'A H K'])],
    sound: [f.start('t3', ['sister', 'opa yoki singil', 'Z S F']), f.start('t3b', ['octopus', 'sakkizoyoq', 'A O E']), f.start('t3c', ['table', 'stol', 'D T P'])],
    contrast: [f.spell('t4', ['Nigora', '', 'Nigina Nigora Nodira']), f.spell('t4b', ['Bobur', '', 'Babur Botir Bobur']), f.spell('t4c', ['Rustam', '', 'Rustam Rasul Rahim'])],
  },
  recovery: [f.toLower('r1', ['A', 'o a']), f.name('r2', ['K', 'J K']), f.start('r3', ['fish', 'baliq', 'V F']), f.spell('r4', ['Laziz', '', 'Aziz Laziz'])],
})
