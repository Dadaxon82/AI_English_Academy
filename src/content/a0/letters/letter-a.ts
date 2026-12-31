/**
 * A0.1 «Alifbo», 1-dars: A a.
 *
 * Maqsad: A va a ni tanish, harf nomini eshitib ajratish, apple boshidagi
 * tovushni topish, a harfining ikki xil eshitilishini farqlash.
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit o'zgarmaydi: natijalar shu ID lar bilan
 * saqlanadi. Yangi savol kerak bo'lsa yangi ID bilan qo'shiladi.
 */
import type { LetterItem, LetterLesson, LetterOption, LetterSkill } from './types'

const A_NAME = 'a0-p1-01'
const B_NAME = 'a0-p1-02'
const E_NAME = 'a0-p1-03'
const APPLE = 'a0-p1-04'
const NAME = 'a0-p1-05'
const ANT = 'a0-p1-06'
const HAT = 'a0-p1-07'
const CAKE = 'a0-p1-08'
/** /æ/ tovushi. /eɪ/ tovushi harf nomining o'zi, shuning uchun alohida fayl yo'q. */
const SOUND_AE = 'a0-p1-09'
const SOUND_P = 'a0-p1-10'
const A_AS_IN_APPLE = 'a0-p1-11'
const ANIMAL = 'a0-p1-12'
const BAG = 'a0-p1-13'
const TABLE = 'a0-p1-14'
const ACTOR = 'a0-p1-15'

type Opt = Omit<LetterOption, 'id'>
/** Variant ID lari yozilgan tartibda o1, o2, o3. `key` — to'g'ri variant raqami. */
const item = (no: string, skill: LetterSkill, promptUz: string, options: Opt[], key: number, hintUz: string, whyUz: string, audioId?: string): LetterItem => ({
  id: `a0-ex-p1-${no}`,
  skill,
  promptUz,
  ...(audioId ? { audioId } : {}),
  options: options.map((o, i) => ({ id: `o${i + 1}`, ...o })),
  answerId: `o${key}`,
  hintUz,
  whyUz,
})
const text = (...t: string[]): Opt[] => t.map((x) => ({ text: x }))
const sound = (...a: string[]): Opt[] => a.map((audioId) => ({ audioId }))

const HINT_CASE = 'Şaklini eslang: kiçik a da yumaloq qism va öng tomonida kalta tik çiziq bor.'
const HINT_NAME = 'Yana bir marta tinglang. Endi katta A ni toping.'
const HINT_SOUND = 'Avval sözning özini, keyin har bir tovuşni alohida tinglang. Söz boşi bilan soliştiring.'
const HINT_CONTRAST = 'Harf nomini tinglang: /eɪ/. Endi uni sözdagi a bilan soliştiring.'
const HINT_AS_IN = 'Ibora oxirini yana tinglang: «… as in apple». Apple sözi qaysi harf bilan yoziladi?'

const WHY_CASE = 'A va a — bir harfning katta va kiçik şakllari.'
const WHY_NAME = 'Bu harfning nomi — /eɪ/. Yozilişi: A a.'
const WHY_CONTRAST = 'Name sözida a harfi öz nomidek eşitiladi: /eɪ/. Apple sözida esa /æ/.'

export const letterA: LetterLesson = {
  id: 'a0-p1-letter-a',
  level: 'A0',
  moduleUz: 'A0.1 Alifbo',
  titleUz: 'A a harfi',
  headingUz: '1-dars',
  upper: 'A',
  lower: 'a',
  minutesUz: '7–9 daqiqa',
  goalsUz: {
    case: 'Katta A va kiçik a ni taniy olaman.',
    name: 'Harf nomini eşitib, uni B va E dan ajrata olaman.',
    sound: 'Apple sözi qaysi tovuş bilan boşlanişini topa olaman.',
    contrast: 'a harfi ikki xil eşitilişini farqlay olaman.',
  },
  skillsUz: {
    case: 'Katta va kiçik şakl',
    name: 'Harf nomi',
    sound: 'Söz boşidagi tovuş',
    contrast: 'Ikki xil eşitiliş',
  },
  examples: {
    case: { textUz: 'O va o şakli deyarli bir xil. A va a esa har xil: katta A ning uçi ötkir, kiçik a yumaloq.', clips: [] },
    name: {
      textUz: 'Ikki harf nomini soliştiring.',
      clips: [
        { audioId: A_NAME, labelUz: 'A' },
        { audioId: B_NAME, labelUz: 'B' },
      ],
    },
    sound: {
      textUz: 'Avval tovuşning özini, keyin şu tovuş bilan boşlanadigan sözni tinglang.',
      clips: [
        { audioId: SOUND_AE, labelUz: '/æ/' },
        { audioId: APPLE, labelUz: 'apple' },
      ],
    },
    contrast: {
      textUz: 'Harf nomini va name sözini ketma-ket tinglang: /eɪ/ ikkalasida ham bor.',
      clips: [
        { audioId: A_NAME, labelUz: '/eɪ/' },
        { audioId: NAME, labelUz: 'name' },
      ],
    },
  },
  book: [
    {
      kind: 'goal',
      titleUz: 'Bu harf qayerda kerak böladi?',
      textUz: 'Aziza mehmonxonaga qönğiroq qildi. Xodim ismini harflab aytişini söradi. Aziza birinçi harfni şunday aytdi:',
      audioId: A_AS_IN_APPLE,
      phraseEn: 'A, as in apple.',
      phraseUz: 'A, apple sözidagi A.',
    },
    {
      kind: 'letter',
      titleUz: 'A a harfi',
      textUz: 'Bu bir harfning katta va kiçik şakllari. Harfning nomi /eɪ/.',
      noteUz: '/eɪ/ — xalqaro fonetik belgi. U «keyin» sözidagi «ey»ga yaqin, lekin aniq talaffuzni audiodan örganing. Qölda yozganda kiçik harf köpinça ɑ körinişida böladi.',
      letters: [{ upper: 'A', lower: 'a', audioId: A_NAME }],
    },
    {
      kind: 'word',
      titleUz: 'apple — olma',
      textUz: 'Apple sözi /æ/ tovuşi bilan boşlanadi.',
      noteUz: '/æ/ «kam» sözidagi «a»ga yaqin, lekin oğiz kengroq oçiladi. Harf nomi bilan söz boşidagi tovuş har xil: ikkalasini alohida tinglab köring.',
      wordAudioId: APPLE,
      soundAudioId: SOUND_AE,
      nameAudioId: A_NAME,
      wordEn: 'apple',
      wordUz: 'olma',
      imageAltUz: 'Qizil olma rasmi',
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: ismni harflab aytganda bu harfni özbekça «a» deb aytiş. Inglizça harf nomi — /eɪ/.',
      pointsUz: ['A va a — bitta harf.', 'Harf nomi: /eɪ/.', 'Apple sözining boşida: /æ/.'],
    },
  ],
  practice: [
    {
      kind: 'item',
      mode: 'sample',
      item: item('w1', 'case', 'Katta A ga mos kiçik harfni tanlang.', text('e', 'a', 'o'), 2, HINT_CASE, WHY_CASE),
    },
    {
      kind: 'item',
      mode: 'practice',
      item: item('w2', 'name', 'Tinglang va eşitgan harfingizni tanlang.', text('A', 'B', 'E'), 1, HINT_NAME, WHY_NAME, A_NAME),
    },
    {
      kind: 'item',
      mode: 'practice',
      canvas: 'a',
      item: item('w3', 'case', 'Harflar orasidan kiçik a ni tanlang.', text('o', 'd', 'a', 'e'), 3, HINT_CASE, 'Tanlaganingiz — kiçik a. Uning katta şakli — A.'),
    },
    {
      kind: 'listen',
      id: 'two-sounds',
      titleUz: 'Bitta harf, ikki xil tovuş',
      textUz: 'Ikki sözni tinglang. Ikkalasida ham a bor, lekin u har xil eşitiladi. Söng tovuşlarni alohida soliştiring.',
      audioIds: [APPLE, NAME, SOUND_AE, A_NAME],
    },
    {
      kind: 'item',
      mode: 'practice',
      item: item('w4', 'contrast', 'Sözni tinglang. Undagi a harfi qaysi tovuşni beradi?', sound(SOUND_AE, A_NAME), 2, HINT_CONTRAST, WHY_CONTRAST, NAME),
    },
    {
      kind: 'item',
      mode: 'practice',
      item: item('w5', 'sound', 'Sözni tinglang. U qaysi tovuş bilan boşlanadi?', sound(SOUND_P, A_NAME, SOUND_AE), 3, HINT_SOUND, 'Animal (hayvon) sözi /æ/ bilan boşlanadi, xuddi apple kabi.', ANIMAL),
    },
    {
      kind: 'recall',
      id: 'say-aloud',
      titleUz: 'Eslab ayting',
      textUz: 'Ekranga qaramasdan ovoz çiqarib ayting: harf nomi, keyin «apple». Söng namunani tinglab, özingiznikini soliştiring.',
      audioIds: [A_NAME, APPLE],
    },
    {
      kind: 'item',
      mode: 'practice',
      item: item('w6', 'name', 'Mijoz ismini telefonda harflab aytyapti. Birinçi harf qaysi?', text('E', 'A', 'O'), 2, HINT_AS_IN, '«A, as in apple» — «A, apple sözidagi A». Telefonda harfni şunday aniqlaştiriş odat.', A_AS_IN_APPLE),
    },
  ],
  test: [
    {
      skill: 'case',
      items: [
        item('t1', 'case', 'Katta A ning kiçik şaklini toping.', text('e', 'a', 'o'), 2, HINT_CASE, WHY_CASE),
        item('t1b', 'case', 'Kiçik a ning katta şaklini toping.', text('O', 'E', 'A'), 3, HINT_CASE, WHY_CASE),
        item('t1c', 'case', 'Qaysi juftlikda bitta harfning ikki şakli bor?', text('A a', 'A e', 'O a'), 1, HINT_CASE, WHY_CASE),
      ],
    },
    {
      skill: 'name',
      items: [
        item('t2', 'name', 'Qaysi harfni eşitdingiz?', text('E', 'B', 'A'), 3, HINT_NAME, WHY_NAME, A_NAME),
        item('t2b', 'name', 'Uç yozuvni tinglang. Qaysi birida A harfining nomi aytiladi?', sound(E_NAME, A_NAME, B_NAME), 2, HINT_NAME, WHY_NAME),
        item('t2c', 'name', 'Tinglang va harfni tanlang.', text('I', 'A', 'E'), 2, HINT_NAME, WHY_NAME, A_NAME),
      ],
    },
    {
      skill: 'sound',
      items: [
        item('t3', 'sound', 'Söz qaysi tovuş bilan boşlanadi?', sound(SOUND_AE, A_NAME, SOUND_P), 1, HINT_SOUND, 'Apple sözi /æ/ bilan boşlanadi. /eɪ/ — harfning nomi, /p/ esa sözning ortasida.', APPLE),
        item('t3b', 'sound', 'Sözni tinglang. Birinçi tovuş qaysi?', sound(A_NAME, SOUND_P, SOUND_AE), 3, HINT_SOUND, 'Ant (çumoli) sözi /æ/ bilan boşlanadi.', ANT),
        item('t3c', 'sound', 'Sözni tinglang. Birinçi tovuş qaysi?', sound(SOUND_P, SOUND_AE, A_NAME), 2, HINT_SOUND, 'Actor (aktyor) sözi /æ/ bilan boşlanadi.', ACTOR),
      ],
    },
    {
      skill: 'contrast',
      items: [
        item('t4', 'contrast', 'Qaysi sözda a harfi öz nomidek eşitiladi?', [{ text: 'apple', audioId: APPLE }, { text: 'name', audioId: NAME }], 2, HINT_CONTRAST, WHY_CONTRAST),
        item('t4b', 'contrast', 'Qaysi sözda a harfi öz nomidek eşitiladi?', [{ text: 'cake', audioId: CAKE }, { text: 'hat', audioId: HAT }], 1, HINT_CONTRAST, 'Cake (tort) sözida a harfi /eɪ/, hat (şlyapa) sözida /æ/.'),
        item('t4c', 'contrast', 'Qaysi sözda a harfi öz nomidek eşitiladi?', [{ text: 'bag', audioId: BAG }, { text: 'table', audioId: TABLE }], 2, HINT_CONTRAST, 'Table (stol) sözida a harfi /eɪ/, bag (sumka) sözida /æ/.'),
      ],
    },
  ],
  recovery: [
    item('r1', 'case', 'Katta A ning kiçik şaklini tanlang.', text('a', 'o'), 1, HINT_CASE, WHY_CASE),
    item('r2', 'name', 'Harf nomini tinglang va harfni tanlang.', text('B', 'A'), 2, HINT_NAME, WHY_NAME, A_NAME),
    item('r3', 'sound', 'Sözni tinglang. U qaysi tovuş bilan boşlanadi?', sound(SOUND_AE, SOUND_P), 1, HINT_SOUND, 'Apple sözi /æ/ bilan boşlanadi.', APPLE),
    item('r4', 'contrast', 'Sözni tinglang. Undagi a harfi qaysi tovuşni beradi?', sound(A_NAME, SOUND_AE), 1, HINT_CONTRAST, WHY_CONTRAST, NAME),
  ],
  sourceUz: 'Matn va savollar loyiha uçun yozilgan. Ovoz: sintezlangan (Kokoro-82M). Til mutaxassisi körigi: kutilmoqda.',
}
