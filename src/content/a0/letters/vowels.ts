/**
 * A0.1 «Alifbo», 2–5-darslar: E e, I i, O o, U u.
 *
 * To'rttala dars A a darsining yo'lidan boradi: katta va kichik shakl, harf nomi,
 * so'z boshidagi tovush, bitta harfning ikki xil eshitilishi. Yo'l bitta joyda
 * (`vowelLesson`), har harfning vaziyati, so'zlari va xatosi alohida yozilgan.
 * Manba: loyiha uchun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit o'zgarmaydi: natijalar shu ID lar bilan
 * saqlanadi. Yangi savol kerak bo'lsa yangi ID bilan qo'shiladi.
 */
import type { LetterItem, LetterLesson, LetterOption, LetterSkill } from './types'

/** Reyestr raqami → audio ID. */
export const au = (n: number) => `a0-p1-${String(n).padStart(2, '0')}`

const A_NAME = 1
const B_NAME = 2
const E_NAME = 3
const I_NAME = 16
const O_NAME = 17
const U_NAME = 18

/** So'z: yozuvi, audiosi, tarjimasi. */
export interface W {
  en: string
  n: number
  uz: string
}

interface VowelSpec {
  no: number
  upper: string
  lower: string
  nameIpa: string
  nameN: number
  soundIpa: string
  soundN: number
  /** Tovush savolidagi uchinchi variant: boshqa harf nomi. */
  otherN: number
  phraseN: number
  goalUz: string
  /** Shakl: chalg'ituvchi kichik va katta harflar. */
  lowers: [string, string, string]
  uppers: [string, string]
  /** Nomi chalkashadigan ikki harf. */
  rivals: [{ letter: string; n: number }, { letter: string; n: number }]
  shapeUz: string
  shapeHintUz: string
  nameNoteUz: string
  soundNoteUz: string
  mistakeUz: string
  imageAltUz: string
  /** `starts[0]` — dars so'zi, qolganlari ham shu tovush bilan boshlanadi. */
  starts: [W, W, W, W]
  /** Harf o'z nomidek eshitiladigan so'zlar. */
  long: [W, W, W]
  /** Harf qisqa tovush beradigan so'zlar. */
  short: [W, W]
}

export type Opt = Omit<LetterOption, 'id'>
export const text = (...t: string[]): Opt[] => t.map((x) => ({ text: x }))
export const sound = (...n: number[]): Opt[] => n.map((x) => ({ audioId: au(x) }))
export const word = (...w: W[]): Opt[] => w.map((x) => ({ text: x.en, audioId: au(x.n) }))
export const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1)

function vowelLesson(v: VowelSpec): LetterLesson {
  const { upper: U, lower: l } = v
  const name = `/${v.nameIpa}/`
  const short = `/${v.soundIpa}/`
  const [first, ...more] = v.starts
  const [r1, r2] = v.rivals
  const [x1, x2, x3] = v.lowers

  const hint: Record<LetterSkill, string> = {
    case: v.shapeHintUz,
    name: 'Yana bir marta tinglang, keyin variantlarni içingizda inglizça aytib soliştiring.',
    sound: 'Avval sözning özini, keyin har bir tovuşni alohida tinglang. Söz boşi bilan soliştiring.',
    contrast: `Harf nomini tinglang: ${name}. Endi uni sözdagi ${l} bilan soliştiring.`,
  }
  const whyCase = `${U} va ${l} — bir harfning katta va kiçik şakllari.`
  const whyName = `Bu harfning nomi — ${name}. Yozilişi: ${U} ${l}.`
  const whyStart = (w: W) => `${cap(w.en)} (${w.uz}) sözi ${short} bilan boşlanadi.`
  const whyPair = (a: W, b: W) => `${cap(a.en)} (${a.uz}) sözida ${l} harfi öz nomidek eşitiladi: ${name}. ${cap(b.en)} (${b.uz}) sözida esa ${short}.`

  /** Variant ID lari yozilgan tartibda o1, o2, o3. `key` — to'g'ri variant raqami. */
  const item = (no: string, skill: LetterSkill, promptUz: string, options: Opt[], key: number, whyUz: string, audio?: number): LetterItem => ({
    id: `a0-ex-p1-${l}-${no}`,
    skill,
    promptUz,
    ...(audio ? { audioId: au(audio) } : {}),
    options: options.map((o, i) => ({ id: `o${i + 1}`, ...o })),
    answerId: `o${key}`,
    hintUz: hint[skill],
    whyUz,
  })
  const practice = (i: LetterItem, canvas?: string) => ({ kind: 'item' as const, mode: 'practice' as const, item: i, ...(canvas ? { canvas } : {}) })
  const ownName = `Qaysi sözda ${l} harfi öz nomidek eşitiladi?`

  return {
    id: `a0-p1-letter-${l}`,
    level: 'A0',
    moduleUz: 'A0.1 Alifbo',
    titleUz: `${U} ${l} harfi`,
    headingUz: `${v.no}-dars`,
    upper: U,
    lower: l,
    minutesUz: '7–9 daqiqa',
    goalsUz: {
      case: `Katta ${U} va kiçik ${l} ni taniy olaman.`,
      name: `Harf nomini eşitib, uni ${r1.letter} va ${r2.letter} dan ajrata olaman.`,
      sound: `${cap(first.en)} sözi qaysi tovuş bilan boşlanişini topa olaman.`,
      contrast: `${l} harfi ikki xil eşitilişini farqlay olaman.`,
    },
    skillsUz: { case: 'Katta va kiçik şakl', name: 'Harf nomi', sound: 'Söz boşidagi tovuş', contrast: 'Ikki xil eşitiliş' },
    examples: {
      case: { textUz: v.shapeUz, clips: [] },
      name: { textUz: 'Ikki harf nomini soliştiring.', clips: [{ audioId: au(v.nameN), labelUz: U }, { audioId: au(r1.n), labelUz: r1.letter }] },
      sound: { textUz: 'Avval tovuşning özini, keyin şu tovuş bilan boşlanadigan sözni tinglang.', clips: [{ audioId: au(v.soundN), labelUz: short }, { audioId: au(first.n), labelUz: first.en }] },
      contrast: { textUz: `Harf nomini va ${v.long[0].en} sözini ketma-ket tinglang: ${name} ikkalasida ham bor.`, clips: [{ audioId: au(v.nameN), labelUz: name }, { audioId: au(v.long[0].n), labelUz: v.long[0].en }] },
    },
    book: [
      { kind: 'goal', titleUz: 'Bu harf qayerda kerak böladi?', textUz: v.goalUz, audioId: au(v.phraseN), phraseEn: `${U}, as in ${first.en}.`, phraseUz: `${U}, ${first.en} sözidagi ${U}.` },
      { kind: 'letter', titleUz: `${U} ${l} harfi`, textUz: `Bu bir harfning katta va kiçik şakllari. Harfning nomi ${name}.`, noteUz: v.nameNoteUz, letters: [{ upper: U, lower: l, audioId: au(v.nameN) }] },
      {
        kind: 'word',
        titleUz: `${first.en} — ${first.uz}`,
        textUz: `${cap(first.en)} sözi ${short} tovuşi bilan boşlanadi.`,
        noteUz: v.soundNoteUz,
        wordAudioId: au(first.n),
        soundAudioId: au(v.soundN),
        nameAudioId: au(v.nameN),
        wordEn: first.en,
        wordUz: first.uz,
        imageAltUz: v.imageAltUz,
      },
      { kind: 'summary', titleUz: 'Esda tuting', mistakeUz: v.mistakeUz, pointsUz: [`${U} va ${l} — bitta harf.`, `Harf nomi: ${name}.`, `${cap(first.en)} sözining boşida: ${short}.`] },
    ],
    practice: [
      { kind: 'item', mode: 'sample', item: item('w1', 'case', `Katta ${U} ga mos kiçik harfni tanlang.`, text(x1, l, x2), 2, whyCase) },
      practice(item('w2', 'name', 'Tinglang va eşitgan harfingizni tanlang.', text(U, r1.letter, r2.letter), 1, whyName, v.nameN)),
      practice(item('w3', 'case', `Harflar orasidan kiçik ${l} ni tanlang.`, text(x2, x3, l, x1), 3, `Tanlaganingiz — kiçik ${l}. Uning katta şakli — ${U}.`), l),
      {
        kind: 'listen',
        id: 'two-sounds',
        titleUz: 'Bitta harf, ikki xil tovuş',
        textUz: `Ikki sözni tinglang. Ikkalasida ham ${l} bor, lekin u har xil eşitiladi. Söng tovuşlarni alohida soliştiring.`,
        audioIds: [au(first.n), au(v.long[0].n), au(v.soundN), au(v.nameN)],
      },
      practice(item('w4', 'contrast', `Sözni tinglang. Undagi ${l} harfi qaysi tovuşni beradi?`, sound(v.soundN, v.nameN), 2, whyPair(v.long[0], first), v.long[0].n)),
      practice(item('w5', 'sound', 'Sözni tinglang. U qaysi tovuş bilan boşlanadi?', sound(v.otherN, v.nameN, v.soundN), 3, whyStart(more[0]), more[0].n)),
      { kind: 'recall', id: 'say-aloud', titleUz: 'Eslab ayting', textUz: `Ekranga qaramasdan ovoz çiqarib ayting: harf nomi, keyin «${first.en}». Söng namunani tinglab, özingiznikini soliştiring.`, audioIds: [au(v.nameN), au(first.n)] },
      practice(item('w6', 'name', 'Telefondagi odam sözni harflab aytyapti. Birinçi harf qaysi?', text(r1.letter, U, r2.letter), 2, `«${U}, as in ${first.en}» — «${U}, ${first.en} sözidagi ${U}». Telefonda harfni şunday aniqlaştiriş odat.`, v.phraseN)),
    ],
    test: [
      {
        skill: 'case',
        items: [
          item('t1', 'case', `Katta ${U} ning kiçik şaklini toping.`, text(x1, l, x2), 2, whyCase),
          item('t1b', 'case', `Kiçik ${l} ning katta şaklini toping.`, text(v.uppers[0], v.uppers[1], U), 3, whyCase),
          item('t1c', 'case', 'Qaysi juftlikda bitta harfning ikki şakli bor?', text(`${U} ${l}`, `${U} ${x1}`, `${v.uppers[0]} ${l}`), 1, whyCase),
        ],
      },
      {
        skill: 'name',
        items: [
          item('t2', 'name', 'Qaysi harfni eşitdingiz?', text(r1.letter, r2.letter, U), 3, whyName, v.nameN),
          item('t2b', 'name', `Uç yozuvni tinglang. Qaysi birida ${U} harfining nomi aytiladi?`, sound(r1.n, v.nameN, r2.n), 2, whyName),
          item('t2c', 'name', 'Tinglang va harfni tanlang.', text(r2.letter, U, r1.letter), 2, whyName, v.nameN),
        ],
      },
      {
        skill: 'sound',
        items: [
          item('t3', 'sound', 'Söz qaysi tovuş bilan boşlanadi?', sound(v.soundN, v.nameN, v.otherN), 1, `${whyStart(first)} ${name} — harfning nomi.`, first.n),
          item('t3b', 'sound', 'Sözni tinglang. Birinçi tovuş qaysi?', sound(v.nameN, v.otherN, v.soundN), 3, whyStart(more[1]), more[1].n),
          item('t3c', 'sound', 'Sözni tinglang. Birinçi tovuş qaysi?', sound(v.otherN, v.soundN, v.nameN), 2, whyStart(more[2]), more[2].n),
        ],
      },
      {
        skill: 'contrast',
        items: [
          item('t4', 'contrast', ownName, word(first, v.long[0]), 2, whyPair(v.long[0], first)),
          item('t4b', 'contrast', ownName, word(v.long[1], v.short[0]), 1, whyPair(v.long[1], v.short[0])),
          item('t4c', 'contrast', ownName, word(v.short[1], v.long[2]), 2, whyPair(v.long[2], v.short[1])),
        ],
      },
    ],
    recovery: [
      item('r1', 'case', `Katta ${U} ning kiçik şaklini tanlang.`, text(l, x1), 1, whyCase),
      item('r2', 'name', 'Harf nomini tinglang va harfni tanlang.', text(r1.letter, U), 2, whyName, v.nameN),
      item('r3', 'sound', 'Sözni tinglang. U qaysi tovuş bilan boşlanadi?', sound(v.soundN, v.otherN), 1, whyStart(first), first.n),
      item('r4', 'contrast', `Sözni tinglang. Undagi ${l} harfi qaysi tovuşni beradi?`, sound(v.nameN, v.soundN), 1, whyPair(v.long[0], first), v.long[0].n),
    ],
    sourceUz: 'Matn va savollar loyiha uçun yozilgan. Ovoz: sintezlangan (Kokoro-82M). Til mutaxassisi körigi: kutilmoqda.',
  }
}

export const letterE = vowelLesson({
  no: 2,
  upper: 'E',
  lower: 'e',
  nameIpa: 'iː',
  nameN: E_NAME,
  soundIpa: 'ɛ',
  soundN: 19,
  otherN: I_NAME,
  phraseN: 32,
  goalUz: 'Elyor poliklinikada röyxatdan ötyapti. Hamşira ismini harflab aytişini söradi. Elyor birinçi harfni şunday aytdi:',
  lowers: ['a', 'c', 'o'],
  uppers: ['F', 'A'],
  rivals: [{ letter: 'I', n: I_NAME }, { letter: 'A', n: A_NAME }],
  shapeUz: 'Katta E da bitta tik va uçta yotiq çiziq bor. Kiçik e yumaloq, ortasida bitta yotiq çiziği bor.',
  shapeHintUz: 'Şaklini eslang: kattasida uçta yotiq çiziq bor, kiçigi yumaloq va ortasida bitta yotiq çiziq bor.',
  nameNoteUz: '/iː/ — xalqaro fonetik belgi, ikki nuqta tovuş çözilişini bildiradi. U özbekça «i»ga yaqin, lekin çöziqroq. Aniq talaffuzni audiodan örganing.',
  soundNoteUz: '/ɛ/ «ekin» sözidagi «e»ga yaqin, lekin oğiz sal kengroq oçiladi. Harf nomi bilan söz boşidagi tovuş har xil: ikkalasini alohida tinglab köring.',
  mistakeUz: 'Köp uçraydigan xato: ismni harflab aytganda bu harfni özbekça «e» deb aytiş. Tinglovçi uni A deb tuşunişi mumkin. Inglizça harf nomi — /iː/.',
  imageAltUz: 'Tuxum rasmi',
  starts: [{ en: 'egg', n: 23, uz: 'tuxum' }, { en: 'elbow', n: 25, uz: 'tirsak' }, { en: 'exit', n: 26, uz: 'çiqiş' }, { en: 'elephant', n: 27, uz: 'fil' }],
  long: [{ en: 'he', n: 24, uz: 'u, erkak kişi' }, { en: 'me', n: 28, uz: 'meni, menga' }, { en: 'we', n: 30, uz: 'biz' }],
  short: [{ en: 'bed', n: 29, uz: 'karavot' }, { en: 'pen', n: 31, uz: 'ruçka' }],
})

export const letterI = vowelLesson({
  no: 3,
  upper: 'I',
  lower: 'i',
  nameIpa: 'aɪ',
  nameN: I_NAME,
  soundIpa: 'ɪ',
  soundN: 20,
  otherN: O_NAME,
  phraseN: 42,
  goalUz: 'Iroda onlayn kurs operatoriga elektron poçtasini telefonda aytyapti. Birinçi harfni aniqlaştirib dedi:',
  lowers: ['j', 't', 'r'],
  uppers: ['T', 'J'],
  rivals: [{ letter: 'E', n: E_NAME }, { letter: 'A', n: A_NAME }],
  shapeUz: 'Katta I — bitta tik çiziq, ustida nuqta yöq. Kiçik i — kalta tik çiziq, ustida nuqtasi bor.',
  shapeHintUz: 'Şaklini eslang: kattasi bitta tik çiziq, kiçigi kalta va ustida nuqtasi bor, pastida ilmoği yöq.',
  nameNoteUz: '/aɪ/ — xalqaro fonetik belgi. U «may» sözidagi «ay»ga yaqin. «Men» degan I sözi ham xuddi şunday aytiladi va doim katta harf bilan yoziladi.',
  soundNoteUz: '/ɪ/ «bir» sözidagi «i»ga yaqin: qisqa va boş aytiladi. Harf nomi bilan söz boşidagi tovuş har xil: ikkalasini alohida tinglab köring.',
  mistakeUz: 'Köp uçraydigan xato: bu harfni özbekça «i» deb aytiş. Inglizçada /iː/ — E harfining nomi, tinglovçi E deb yozib qöyadi. Bu harfning nomi — /aɪ/.',
  imageAltUz: 'Xonqizi rasmi',
  starts: [{ en: 'insect', n: 33, uz: 'haşarot' }, { en: 'internet', n: 35, uz: 'internet' }, { en: 'ink', n: 36, uz: 'siyoh' }, { en: 'India', n: 37, uz: 'Hindiston' }],
  long: [{ en: 'five', n: 34, uz: 'beş' }, { en: 'nine', n: 38, uz: 'töqqiz' }, { en: 'bike', n: 41, uz: 'velosiped' }],
  short: [{ en: 'six', n: 39, uz: 'olti' }, { en: 'milk', n: 40, uz: 'sut' }],
})

export const letterO = vowelLesson({
  no: 4,
  upper: 'O',
  lower: 'o',
  nameIpa: 'oʊ',
  nameN: O_NAME,
  soundIpa: 'ɑ',
  soundN: 21,
  otherN: E_NAME,
  phraseN: 52,
  goalUz: 'Otabek aviakassaga qönğiroq qildi. Kassir çiptaga yoziş uçun ismini harflab söradi. Otabek birinçi harfni şunday aytdi:',
  lowers: ['a', 'c', 'e'],
  uppers: ['C', 'D'],
  rivals: [{ letter: 'U', n: U_NAME }, { letter: 'A', n: A_NAME }],
  shapeUz: 'O va o ning şakli bir xil: yopiq halqa. Farqi faqat ölçamida.',
  shapeHintUz: 'Şaklini eslang: kattasi ham, kiçigi ham yopiq halqa, içida va yonida çiziq yöq.',
  nameNoteUz: '/oʊ/ — xalqaro fonetik belgi. Lablar yumaloqlaşib, tovuş oxirida «u» tomonga siljiydi. Özbekçada aynan şunday tovuş yöq, şuning uçun audiodan örganing.',
  soundNoteUz: '/ɑ/ «ona» sözidagi «o»ga yaqin, lekin lablar yumaloqlaşmaydi. Bu amerikança talaffuz, britança talaffuzda lablar sal yumaloqlaşadi.',
  mistakeUz: 'Köp uçraydigan xato: harf nomini qisqa «o» deb aytib qöyiş. Inglizça harf nomi — /oʊ/: tovuş oxirida lablar toraya boradi.',
  imageAltUz: 'Sakkizoyoq rasmi',
  starts: [{ en: 'octopus', n: 43, uz: 'sakkizoyoq' }, { en: 'olive', n: 45, uz: 'zaytun' }, { en: 'on', n: 46, uz: 'ustida' }, { en: 'opera', n: 47, uz: 'opera' }],
  long: [{ en: 'no', n: 44, uz: 'yöq' }, { en: 'home', n: 48, uz: 'uy' }, { en: 'phone', n: 51, uz: 'telefon' }],
  short: [{ en: 'box', n: 49, uz: 'quti' }, { en: 'clock', n: 50, uz: 'devor soati' }],
})

export const letterU = vowelLesson({
  no: 5,
  upper: 'U',
  lower: 'u',
  nameIpa: 'juː',
  nameN: U_NAME,
  soundIpa: 'ʌ',
  soundN: 22,
  otherN: I_NAME,
  phraseN: 62,
  goalUz: 'Umida taksi çaqiryapti. Haydovçi ismini yozib oliş uçun harflab aytişini söradi. Umida birinçi harfni şunday aytdi:',
  lowers: ['n', 'v', 'y'],
  uppers: ['V', 'N'],
  rivals: [{ letter: 'O', n: O_NAME }, { letter: 'B', n: B_NAME }],
  shapeUz: 'U va u ning ikkalasi ham tepasi oçiq idişga öxşaydi. Kiçigining öng tomonida kalta tik çiziği bor.',
  shapeHintUz: 'Şaklini eslang: tepasi oçiq, pasti yumaloq. Pasti ötkir bölsa, u boşqa harf.',
  nameNoteUz: '/juː/ — xalqaro fonetik belgi. U «yurt» sözidagi «yu»ga yaqin, lekin çöziqroq. «Siz» degan you sözi ham xuddi şunday eşitiladi.',
  soundNoteUz: '/ʌ/ — qisqa va boş tovuş: oğiz yarim oçiq, lablar tinç. Özbekçada aynan şunday tovuş yöq. «Umbrella»ni «u» bilan boşlamang, avval tinglab köring.',
  mistakeUz: 'Köp uçraydigan xato: bu harfni özbekça «u» deb aytiş. Inglizça harf nomi «y» tovuşi bilan boşlanadi: /juː/.',
  imageAltUz: 'Soyabon rasmi',
  starts: [{ en: 'umbrella', n: 53, uz: 'soyabon' }, { en: 'up', n: 55, uz: 'yuqoriga' }, { en: 'under', n: 56, uz: 'tagida' }, { en: 'uncle', n: 57, uz: 'amaki, toğa' }],
  long: [{ en: 'music', n: 54, uz: 'musiqa' }, { en: 'menu', n: 58, uz: 'taomnoma' }, { en: 'computer', n: 61, uz: 'kompyuter' }],
  short: [{ en: 'bus', n: 59, uz: 'avtobus' }, { en: 'cup', n: 60, uz: 'piyola' }],
})
