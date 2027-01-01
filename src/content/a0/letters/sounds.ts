/**
 * A0.2 «Tovuşlar»: qisqa unlilar, tovuşlarni birlaştiriş, sh va ch, th, yakuniy test.
 *
 * Dars mexanizmi harf darslariniki. Undagi tört könikma kaliti (`case`, `name`,
 * `sound`, `contrast`) şu yerda faqat örin: nomi va maqsadi har darsda özining
 * (`skillsUz`, `goalsUz`). Kalitlar özgarmaydi: takrorlaş jadvali şular bilan saqlanadi.
 * `name` hamma darsda «yozilgan sözni öqib, yozuvini topiş».
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit özgarmaydi: natijalar şu ID lar bilan saqlanadi.
 */
import { clip } from './consonants'
import type { BookCard, LetterItem, LetterLesson, LetterSkill, PracticeStep } from './types'
import { cap } from './vowels'

/** Şu darslardagi hamma sözning tarjimasi. */
const UZ: Record<string, string> = {
  bad: 'yomon', bag: 'sumka', bath: 'vanna', bed: 'karavot', big: 'katta', bug: 'haşarot', bus: 'avtobus', cap: 'kepka', cash: 'naqd pul', cat: 'muşuk',
  catch: 'tutib olmoq', chair: 'stul', cheap: 'arzon', chess: 'şaxmat', chin: 'iyak', chip: 'çip', chop: 'töğramoq', cup: 'piyola', cut: 'kesmoq', day: 'kun',
  den: 'in, uya', fan: 'ventilyator', fish: 'baliq', fix: 'tuzatmoq', fox: 'tulki', fun: 'maroqli', hand: 'qöl', hat: 'şlyapa', hen: 'tovuq', hot: 'issiq',
  hut: 'kulba', jam: 'murabbo', leg: 'oyoq', lunch: 'tuşlik', man: 'erkak kişi', map: 'xarita', math: 'matematika', men: 'erkaklar', milk: 'sut', mud: 'loy',
  net: 'tör', not: 'emas', nut: 'yonğoq', pan: 'tova', pen: 'ruçka', pin: 'töğnoğiç', pot: 'qozon', red: 'qizil', run: 'yugurmoq', she: 'u, ayol kişi',
  sheep: 'qöy', shelf: 'tokça', ship: 'kema', shut: 'yopmoq', shop: 'döqon', sing: 'kuylamoq', sink: 'rakovina', sit: 'ötirmoq', six: 'olti', sun: 'quyoş',
  ten: 'ön', thank: 'raxmat aytmoq', that: 'ana u', then: 'keyin', they: 'ular', thin: 'ingiçka', thing: 'narsa', think: 'öylamoq', this: 'bu', three: 'uç',
  tin: 'qalay', top: 'tepa', tree: 'daraxt', up: 'yuqoriga', vest: 'jilet', wash: 'yuvmoq', watch: 'qöl soati', west: 'ğarb', wet: 'höl',
}
const meaning = (en: string) => `${cap(en)} (${UZ[en]})`

interface Frame {
  code: string
  no: string
  titleUz: string
  badge: string
  minutesUz: string
  skillsUz: Record<LetterSkill, string>
  goalsUz: Record<LetterSkill, string>
  hints: Record<LetterSkill, string>
  /** Yengil misol: matni va sözlari. */
  examples: Record<LetterSkill, [textUz: string, words: string]>
  goal: { titleUz: string; textUz: string; word: string }
  cards: BookCard[]
  practice: (k: Kit) => PracticeStep[]
  test: (k: Kit) => Record<LetterSkill, LetterItem[]>
  recovery: (k: Kit) => LetterItem[]
}

type Kit = ReturnType<typeof kit>

function kit(f: Pick<Frame, 'code' | 'hints'>) {
  const item = (no: string, skill: LetterSkill, promptUz: string, options: { text?: string; audioId?: string }[], key: number, whyUz: string, audioId?: string): LetterItem => ({
    id: `a0-ex-p2-${f.code}-${no}`,
    skill,
    promptUz,
    ...(audioId ? { audioId } : {}),
    options: options.map((o, i) => ({ id: `o${i + 1}`, ...o })),
    answerId: `o${key + 1}`,
    hintUz: f.hints[skill],
    whyUz,
  })
  const texts = (all: string) => all.split(' ').map((text) => ({ text }))
  const at = (all: string, one: string) => all.split(' ').indexOf(one)
  const place = { start: 'boşlanadi', end: 'tugaydi' }
  return {
    /** Yozilgan söz -> uning yozuvi. `parts` berilsa harflar ajratib körsatiladi. */
    read: (no: string, word: string, options: string, parts?: string) =>
      item(
        no,
        'name',
        parts ? `Tovuşlarni birlaştiring: ${parts}. Qaysi yozuvda şu söz aytildi?` : `«${word}» sözini öqing. Qaysi yozuvda u aytildi?`,
        options.split(' ').map((o) => ({ audioId: clip(o) })),
        at(options, word),
        `Bu — ${word} (${UZ[word]}). Qolgan yozuvlarda: ${options.split(' ').filter((o) => o !== word).join(', ')}.`,
      ),
    /** Eşitilgan söz -> yozilişi. */
    pick: (no: string, word: string, options: string) => item(no, 'contrast', 'Tinglang. Qaysi sözni eşitdingiz?', texts(options), at(options, word), `Yozuvda ${word} (${UZ[word]}) aytildi.`, clip(word)),
    /** Bitta harf yoki birikma almaşadi: kalit hisoblab topiladi. */
    swap: (no: string, word: string, from: string, to: string, options: string) =>
      item(no, 'contrast', `${cap(word)} sözida ${from} örniga ${to} qöyilsa, qaysi söz çiqadi?`, options.split(' ').map((o) => ({ text: o, audioId: clip(o) })), at(options, word.replace(from, to)), `${cap(word)} → ${word.replace(from, to)} (${UZ[word.replace(from, to)]}). Qolgan harflar joyida qoladi.`),
    vowel: (no: string, word: string, key: string, options: string) =>
      item(no, 'sound', 'Sözni tinglang. Örtasida qaysi unli harf yoziladi?', texts(options), at(options, key), `${meaning(word)} sözining örtasida ${key} bor.`, clip(word)),
    edge: (no: string, word: string, where: 'start' | 'end', key: string, options: string) =>
      item(no, 'sound', `Sözni tinglang. U qanday yoziladi: nima bilan ${place[where]}?`, texts(options), at(options, key), `${meaning(word)} sözi ${key} bilan ${place[where]}.`, clip(word)),
    /** Unlisi bir xil söz. */
    same: (no: string, word: string, key: string, options: string) =>
      item(no, 'case', 'Sözni tinglang. Qaysi sözda unli tovuş xuddi şunday?', options.split(' ').map((o) => ({ text: o, audioId: clip(o) })), at(options, key), `${meaning(word)} va ${key} (${UZ[key]}) sözlarida unli bir xil.`, clip(word)),
    count: (no: string, word: string, options: string) => {
      const sounds = [...word]
      const list = options.split(' ')
      return item(no, 'case', 'Sözni tinglang. Unda neçta tovuş bor?', list.map((n) => ({ text: `${n} ta` })), list.indexOf(String(sounds.length)), `${meaning(word)}: ${sounds.join(' – ')}. Demak, ${sounds.length} ta tovuş.`, clip(word))
    },
    /** Tayyor variantli savol: `key` — töğri variantning özi. */
    choose: (no: string, word: string, promptUz: string, options: string[], key: string, whyUz: string) =>
      item(no, 'case', promptUz, options.map((text) => ({ text })), options.indexOf(key), `${meaning(word)}: ${whyUz}`, clip(word)),
  }
}

const sample = (item: LetterItem): PracticeStep => ({ kind: 'item', mode: 'sample', item })
const ask = (item: LetterItem): PracticeStep => ({ kind: 'item', mode: 'practice', item })
const listen = (titleUz: string, textUz: string, words: string): PracticeStep => ({ kind: 'listen', id: 'compare', titleUz, textUz, audioIds: words.split(' ').map(clip) })
const recall = (words: string): PracticeStep => ({
  kind: 'recall',
  id: 'say-aloud',
  titleUz: 'Özingiz ayting',
  textUz: `Avval ovoz çiqarib öqing: ${words.split(' ').join(', ')}. Söng namunani tinglab soliştiring.`,
  audioIds: words.split(' ').map(clip),
})
const sounds = (titleUz: string, textUz: string, noteUz: string, rows: [mark: string, word: string][]): BookCard => ({
  kind: 'sounds',
  titleUz,
  textUz,
  noteUz,
  rows: rows.map(([mark, word]) => ({ mark, wordEn: word, wordUz: UZ[word]!, audioId: clip(word) })),
})

function soundLesson(f: Frame): LetterLesson {
  const k = kit(f)
  const test = f.test(k)
  return {
    id: `a0-p2-${f.code}`,
    level: 'A0',
    moduleUz: 'A0.2 Tovuşlar',
    titleUz: f.titleUz,
    headingUz: f.no,
    upper: f.badge,
    lower: f.badge,
    minutesUz: f.minutesUz,
    goalsUz: f.goalsUz,
    skillsUz: f.skillsUz,
    examples: Object.fromEntries(
      Object.entries(f.examples).map(([skill, [textUz, words]]) => [skill, { textUz, clips: words.split(' ').map((v) => ({ audioId: clip(v), labelUz: v })) }]),
    ) as LetterLesson['examples'],
    book: [{ kind: 'goal', titleUz: f.goal.titleUz, textUz: f.goal.textUz, audioId: clip(f.goal.word), phraseEn: f.goal.word, phraseUz: UZ[f.goal.word]! }, ...f.cards],
    practice: f.practice(k),
    test: (['case', 'name', 'sound', 'contrast'] as const).map((skill) => ({ skill, items: test[skill] })),
    recovery: f.recovery(k),
    sourceUz: 'Matn va savollar loyiha uçun yozilgan. Ovoz: sintezlangan (Kokoro-82M). Til mutaxassisi körigi: kutilmoqda.',
  }
}

const READ_GOAL = 'Yozilgan qisqa sözni öqib, uning talaffuzini topa olaman.'
const READ_HINT = 'Sözni harfma-harf içingizda öqing. Keyin yozuvlarni birma-bir tinglab soliştiring.'

export const shortVowels = soundLesson({
  code: 'short-vowels',
  no: '1-dars',
  titleUz: 'Beşta qisqa unli',
  badge: 'aeiou',
  minutesUz: '10–12 daqiqa',
  skillsUz: { case: 'Bir xil unli', name: 'Sözni öqiş', sound: 'Sözdagi unli harf', contrast: 'Öxşaş sözlar' },
  goalsUz: {
    case: 'Unlisi bir xil bölgan sözlarni topa olaman.',
    name: READ_GOAL,
    sound: 'Eşitgan sözimning örtasiga a, e, i, o yoki u yoza olaman.',
    contrast: 'Man va men, hot va hut kabi sözlarni eşitib ajrata olaman.',
  },
  hints: {
    case: 'Faqat unlini soliştiring, boşidagi va oxiridagi undoşlarga qaramang.',
    name: READ_HINT,
    sound: 'Sözni yana tinglab, unlini çözib takrorlang. Oğiz katta oçilsa, bu köpinça a yoki o.',
    contrast: 'Yana tinglang va oğzingizga e’tibor bering: a da pastki jağ e dagidan köproq tuşadi.',
  },
  examples: {
    case: ['Cat va bag sözlarida unli bir xil.', 'cat bag'],
    name: ['Uç söz faqat unlisi bilan farq qiladi.', 'pan pen pin'],
    sound: ['Beşta unli ketma-ket: a, e, i, o, u.', 'cat pen fish fox sun'],
    contrast: ['Avval a li, keyin e li sözni tinglang.', 'bad bed'],
  },
  goal: { titleUz: 'Bitta unli — boşqa söz', textUz: 'Jamşid inglizça darsda bitta erkak haqida gapirmoqçi edi, lekin «men» deb yubordi. Man — bitta erkak, men — bir neçta. Farqi faqat unlida. Birinçisini tinglang:', word: 'man' },
  cards: [
    sounds('Beşta qisqa unli', 'Qisqa sözning örtasida har harf bitta qisqa tovuş beradi.', 'Cat dagi a — «a» va «e» orasidagi tovuş: oğizni keng oçib ayting. Sun dagi u özbekça «u» emas, qisqa «a»ga yaqin.', [['a', 'cat'], ['e', 'pen'], ['i', 'fish'], ['o', 'fox'], ['u', 'sun']]),
    sounds('a va e ni soliştiring', 'Har juftlikda faqat unli özgaradi.', 'a da jağ pastroq tuşadi va tovuş biroz uzunroq. Juftlikni ketma-ket ayting.', [['a', 'bad'], ['e', 'bed'], ['a', 'pan'], ['e', 'pen']]),
    { kind: 'summary', titleUz: 'Esda tuting', mistakeUz: 'Köp uçraydigan xato: bad ni bed deb aytiş. Birinçisi — «yomon», ikkinçisi — «karavot».', pointsUz: ['Qisqa sözda bitta unli — bitta qisqa tovuş.', 'a da oğiz e dagidan kengroq oçiladi: man, men.', 'o va u ni almaştirmang: hot (issiq), hut (kulba).'] },
  ],
  practice: (k) => [
    sample(k.same('w1', 'sun', 'bug', 'bag bug big')),
    ask(k.vowel('w2', 'sit', 'i', 'a e i')),
    ask(k.read('w3', 'big', 'bag big bug')),
    ask(k.same('w4', 'cat', 'bag', 'bed big bag')),
    listen('o va u', 'Uç sözni tinglang: hat (şlyapa), hot (issiq), hut (kulba). Undoşlari bir xil, unlisi har xil.', 'hat hot hut'),
    ask(k.pick('w5', 'bad', 'bed bad bag')),
    ask(k.vowel('w6', 'cup', 'u', 'o u a')),
    recall('man men pan pen'),
    ask(k.read('w7', 'cut', 'cat cap cut')),
    ask(k.pick('w8', 'nut', 'nut not cut')),
  ],
  test: (k) => ({
    case: [k.same('t1', 'hat', 'pan', 'pen pan pin'), k.same('t1b', 'six', 'pin', 'pin pen pan'), k.same('t1c', 'men', 'pen', 'pan pin pen')],
    name: [k.read('t2', 'pen', 'pan pen pin'), k.read('t2b', 'hut', 'hat hot hut'), k.read('t2c', 'men', 'men man ten')],
    sound: [k.vowel('t3', 'map', 'a', 'e a i'), k.vowel('t3b', 'red', 'e', 'a i e'), k.vowel('t3c', 'hot', 'o', 'o u a')],
    contrast: [k.pick('t4', 'man', 'men man map'), k.pick('t4b', 'hot', 'hot hat hut'), k.pick('t4c', 'pan', 'pen pin pan')],
  }),
  recovery: (k) => [k.same('r1', 'fish', 'big', 'bag big'), k.read('r2', 'red', 'red map'), k.vowel('r3', 'bed', 'e', 'e u'), k.pick('r4', 'not', 'nut not')],
})

export const blend = soundLesson({
  code: 'blend',
  no: '2-dars',
  titleUz: 'Tovuşlarni birlaştiriş',
  badge: 'c·a·t',
  minutesUz: '10–12 daqiqa',
  skillsUz: { case: 'Tovuşlar soni', name: 'Birlaştirib öqiş', sound: 'Oxirgi tovuş', contrast: 'Harfni almaştiriş' },
  goalsUz: {
    case: 'Qisqa sözda neçta tovuş borligini sanay olaman.',
    name: 'Alohida tovuşlarni birlaştirib, sözni öqiy olaman.',
    sound: 'Söz oxiridagi undoşni eşitib yoza olaman.',
    contrast: 'Bitta harf almaşganda çiqadigan yangi sözni öqiy olaman.',
  },
  hints: {
    case: 'Sözni sekin takrorlang va har tovuşga bitta barmoğingizni buking.',
    name: 'Tovuşlarni töxtamasdan, biridan ikkinçisiga çözib ayting. Keyin yozuvlarni tinglang.',
    sound: 'Sözni yana tinglab, oxirgi tovuşda töxtang. Inglizçada d va g oxirida ham jarangli qoladi.',
    contrast: 'Avval eski sözni ayting, keyin faqat bitta harfni almaştirib yana öqing.',
  },
  examples: {
    case: ['Up sözida ikkita tovuş bor, cat sözida uçta.', 'up cat'],
    name: ['Tovuşlar: s – u – n. Birga aytilsa, şunday çiqadi.', 'sun'],
    sound: ['Oxirgi tovuşlarni soliştiring: t, d, n.', 'cat bed sun'],
    contrast: ['Sun sözida s örniga r qöyildi.', 'sun run'],
  },
  goal: { titleUz: 'Notaniş sözni qanday öqiysiz?', textUz: 'Nodira taomnomada notaniş qisqa sözni kördi. U tovuşlarni birma-bir aytdi: p – o – t. Keyin ularni qöşib yubordi:', word: 'pot' },
  cards: [
    sounds('Uç tovuş — bitta söz', 'Çapdan öngga öqing va orada töxtamang.', 'Tovuşlar orasiga qöşimça unli qöşmang: söz bir nafasda aytiladi.', [['c – a – t', 'cat'], ['s – u – n', 'sun'], ['r – e – d', 'red']]),
    sounds('Bitta harf almaşsa', 'Qolgan tovuşlar joyida qoladi.', 'Oxirgi undoşni yutib yubormang: top va pot faqat tartibi bilan farq qiladi.', [['r – u – n', 'run'], ['f – u – n', 'fun'], ['f – a – n', 'fan'], ['t – o – p', 'top']]),
    { kind: 'summary', titleUz: 'Esda tuting', mistakeUz: 'Köp uçraydigan xato: bed ni «bet», bag ni «bak» deb tugatiş. Inglizçada oxirgi undoş jarangli qoladi.', pointsUz: ['Har tovuşni ayting, keyin töxtamasdan qöşing.', 'Milk va hand sözlarida törttadan tovuş bor.', 'Bitta harf almaşsa, yangi söz çiqadi: sun, run, fun.'] },
  ],
  practice: (k) => [
    sample(k.count('w1', 'cat', '2 3 4')),
    ask(k.read('w2', 'run', 'fun run sun', 'r – u – n')),
    ask(k.edge('w3', 'bag', 'end', 'g', 'd g b')),
    ask(k.count('w4', 'milk', '2 3 4')),
    listen('Birinçi harf almaşdi', 'Uç sözni tinglang: sun (quyoş), run (yugurmoq), fun (maroqli). Faqat birinçi tovuş özgaradi.', 'sun run fun'),
    ask(k.swap('w5', 'cat', 'c', 'h', 'hot cut hat')),
    ask(k.read('w6', 'net', 'ten nut net', 'n – e – t')),
    recall('run fan top net'),
    ask(k.edge('w7', 'cup', 'end', 'p', 'p t b')),
    ask(k.swap('w8', 'pen', 'e', 'i', 'pan pin ten')),
  ],
  test: (k) => ({
    case: [k.count('t1', 'up', '2 3 4'), k.count('t1b', 'hand', '2 3 4'), k.count('t1c', 'bus', '2 3 4')],
    name: [k.read('t2', 'pot', 'top pot not', 'p – o – t'), k.read('t2b', 'fan', 'fan pan fun', 'f – a – n'), k.read('t2c', 'ten', 'net men ten', 't – e – n')],
    sound: [k.edge('t3', 'bed', 'end', 'd', 't d b'), k.edge('t3b', 'cat', 'end', 't', 't p d'), k.edge('t3c', 'man', 'end', 'n', 'm l n')],
    contrast: [k.swap('t4', 'sun', 's', 'f', 'fan fun run'), k.swap('t4b', 'bag', 'a', 'i', 'big bug bad'), k.swap('t4c', 'hot', 'h', 'n', 'nut net not')],
  }),
  recovery: (k) => [k.count('r1', 'leg', '2 3'), k.read('r2', 'top', 'top pot', 't – o – p'), k.edge('r3', 'sun', 'end', 'n', 'n s'), k.swap('r4', 'man', 'a', 'e', 'map men')],
})

const PLACE = ['Boşida', 'Oxirida', 'Bu sözda yöq']
const WHERE_SH = 'Sözni tinglang. «ş» tovuşi (inglizça yozuvda sh) qayerda?'

export const shCh = soundLesson({
  code: 'sh-ch',
  no: '3-dars',
  titleUz: 'sh va ch',
  badge: 'sh ch',
  minutesUz: '10–12 daqiqa',
  skillsUz: { case: 'sh ning örni', name: 'Sözni öqiş', sound: 'sh, ch yoki s', contrast: 'Öxşaş sözlar' },
  goalsUz: {
    case: 'sh tovuşi sözning qayerida ekanini eşita olaman.',
    name: 'sh va ch bor qisqa sözlarni öqiy olaman.',
    sound: 'Eşitgan sözimni sh, ch yoki s bilan yoza olaman.',
    contrast: 'Ship va chip kabi sözlarni eşitib ajrata olaman.',
  },
  hints: {
    case: 'Sözni yana tinglab, özbekça «ş»ni qidiring: u boşidami, oxiridami yoki umuman yöqmi?',
    name: 'sh ni «ş», ch ni «ç» deb öqing: ikki harf — bitta tovuş. Keyin yozuvlarni tinglang.',
    sound: 'Özbekça yozuvda bu qaysi harf bölardi: ş, ç yoki s?',
    contrast: 'sh ni uzoq çözsa böladi, ch esa qisqa portlaş bilan çiqadi. Yozuvda qaysi biri?',
  },
  examples: {
    case: ['Ship sözida sh boşida, fish sözida oxirida.', 'ship fish'],
    name: ['Ikki sözni tinglang: birinçisi sh bilan, ikkinçisi ch bilan.', 'shop chop'],
    sound: ['Uç boşlanişni soliştiring: sh, ch, s.', 'she chair sun'],
    contrast: ['Avval sh li, keyin ch li sözni tinglang.', 'wash watch'],
  },
  goal: { titleUz: 'Ikki harf — bitta tovuş', textUz: 'Şahnoza telefoniga yangi inglizça söz yozmoqçi: döqon. Inglizçada «ş» uçun bitta harf yöq, u ikki harf bilan yoziladi:', word: 'shop' },
  cards: [
    sounds('sh — özbekça «ş»', 'Ikki harf birga bitta tovuş beradi.', 's va h ni alohida öqimang. Tovuş söz boşida ham, oxirida ham bir xil.', [['sh', 'ship'], ['sh', 'shut'], ['sh', 'fish']]),
    sounds('ch — özbekça «ç»', 'Bu ham bitta tovuş.', 'Söz oxirida köpinça tch yoziladi, tovuşi öşa: watch, catch.', [['ch', 'chair'], ['ch', 'lunch'], ['tch', 'watch']]),
    { kind: 'summary', titleUz: 'Esda tuting', mistakeUz: 'Köp uçraydigan xato: chair ni «sh» bilan aytiş. Ch da til avval tanglayga tegadi, sh da tegmaydi.', pointsUz: ['sh = «ş»: ship, shop, fish.', 'ch va tch = «ç»: chair, lunch, watch.', 'Ship (kema) va sheep (qöy) unlisi bilan farq qiladi: birinçisi qisqa, ikkinçisi çöziq.'] },
  ],
  practice: (k) => [
    sample(k.choose('w1', 'fish', WHERE_SH, PLACE, 'Oxirida', 'sh söz oxirida.')),
    ask(k.edge('w2', 'chair', 'start', 'ch', 'sh ch s')),
    ask(k.read('w3', 'shop', 'chop ship shop')),
    ask(k.choose('w4', 'ship', WHERE_SH, PLACE, 'Boşida', 'sh söz boşida.')),
    listen('sh va ch', 'Ikki sözni tinglang: ship (kema) va chip (çip). Farqi faqat birinçi tovuşda.', 'ship chip'),
    ask(k.pick('w5', 'wash', 'wash watch cash')),
    ask(k.edge('w6', 'lunch', 'end', 'ch', 's sh ch')),
    recall('she chair shop watch'),
    ask(k.read('w7', 'watch', 'wash watch catch')),
    ask(k.pick('w8', 'ship', 'chip shop ship')),
  ],
  test: (k) => ({
    case: [
      k.choose('t1', 'wash', WHERE_SH, PLACE, 'Oxirida', 'sh söz oxirida.'),
      k.choose('t1b', 'chop', WHERE_SH, PLACE, 'Bu sözda yöq', 'bu yerda ch bor, u «ç»dek eşitiladi.'),
      k.choose('t1c', 'she', WHERE_SH, PLACE, 'Boşida', 'sh söz boşida.'),
    ],
    name: [k.read('t2', 'chip', 'ship chip chop'), k.read('t2b', 'cash', 'cash catch wash'), k.read('t2c', 'sheep', 'cheap ship sheep')],
    sound: [k.edge('t3', 'shut', 'start', 'sh', 's sh ch'), k.edge('t3b', 'chess', 'start', 'ch', 'ch s sh'), k.edge('t3c', 'sit', 'start', 's', 'sh ch s')],
    contrast: [k.pick('t4', 'shop', 'chop shop chip'), k.pick('t4b', 'catch', 'cash wash catch'), k.pick('t4c', 'cheap', 'cheap sheep ship')],
  }),
  recovery: (k) => [
    k.choose('r1', 'cash', WHERE_SH, PLACE.slice(0, 2), 'Oxirida', 'sh söz oxirida.'),
    k.read('r2', 'she', 'she chair'),
    k.edge('r3', 'shop', 'start', 'sh', 'sh ch'),
    k.pick('r4', 'chop', 'chop shop'),
  ],
})

const VOICE = ['Jarangsiz, thin sözidagidek', 'Jarangli, this sözidagidek']
const HOW_TH = 'Sözni tinglang. Undagi th qanday aytiladi?'
const VOICELESS = 'th jarangsiz, tomoq titramaydi.'
const VOICED = 'th jarangli, tomoq titraydi.'

export const th = soundLesson({
  code: 'th',
  no: '4-dars',
  titleUz: 'th: thin va this',
  badge: 'th',
  minutesUz: '10–12 daqiqa',
  skillsUz: { case: 'th ning ikki tovuşi', name: 'Sözni öqiş', sound: 'th, t, d yoki s', contrast: 'Öxşaş sözlar' },
  goalsUz: {
    case: 'th jarangli yoki jarangsiz aytilganini eşita olaman.',
    name: 'th bor qisqa sözlarni öqiy olaman.',
    sound: 'th ni t, d va s dan ajrata olaman.',
    contrast: 'Three va tree kabi sözlarni eşitib ajrata olaman.',
  },
  hints: {
    case: 'Sözni takrorlang va barmoğingizni tomoğingizga qöying: th da titraş bormi?',
    name: 'th da til uçi tişlar orasida turadi. Sözni şunday öqib, keyin yozuvlarni tinglang.',
    sound: 'Yana tinglang: th da havo sirğalib çiqadi, t va d da esa qisqa portlaş bor.',
    contrast: 'Söz boşini tinglang: yumşoq şovqinmi, aniq portlaşmi yoki ötkir «s»mi?',
  },
  examples: {
    case: ['Birinçisida th jarangsiz, ikkinçisida jarangli.', 'thin this'],
    name: ['Birinçisi th bilan, ikkinçisi t bilan boşlanadi.', 'thin tin'],
    sound: ['Uç boşlanişni soliştiring: th, t, s.', 'thin tin sink'],
    contrast: ['Avval d li, keyin th li sözni tinglang.', 'day they'],
  },
  goal: { titleUz: 'Özbekçada yöq tovuş', textUz: 'Mehmonxonada Farruxdan neça keça qolişini söraşdi. U «three» demoqçi edi, xodim esa «tree» (daraxt) deb eşitdi. Töğri aytilişi şunday:', word: 'three' },
  cards: [
    sounds('th jarangsiz', 'Til uçini tişlar orasiga qöying va havoni çiqaring.', 'Ovoz qatnaşmaydi: barmoğingizni tomoqqa qöysangiz, titramaydi. «s» yoki «t» demang.', [['th', 'three'], ['th', 'thin'], ['th', 'bath']]),
    sounds('th jarangli', 'Til öşa joyda, endi ovoz ham qöşiladi.', 'Tomoq titraydi. «z» yoki «d» demang. Bu tovuş eng köp işlatiladigan sözlarda bor.', [['th', 'this'], ['th', 'that'], ['th', 'they']]),
    { kind: 'summary', titleUz: 'Esda tuting', mistakeUz: 'Köp uçraydigan xato: think (öylamoq) örniga sink (rakovina) deyiş. Farqi til uçida: th da u tişlar orasida.', pointsUz: ['Jarangsiz: three, thin, think, bath.', 'Jarangli: this, that, they, then.', 'th doim ikki harf, bitta tovuş.'] },
  ],
  practice: (k) => [
    sample(k.choose('w1', 'think', HOW_TH, VOICE, VOICE[0]!, VOICELESS)),
    ask(k.edge('w2', 'tin', 'start', 't', 'th t s')),
    ask(k.read('w3', 'three', 'tree three thin')),
    ask(k.choose('w4', 'that', HOW_TH, VOICE, VOICE[1]!, VOICED)),
    listen('th, t va s', 'Uç sözni tinglang: thin (ingiçka), tin (qalay), sink (rakovina). Birinçi tovuşi uç xil.', 'thin tin sink'),
    ask(k.pick('w5', 'think', 'sink think thing')),
    ask(k.edge('w6', 'den', 'start', 'd', 'd th z')),
    recall('three think this they'),
    ask(k.read('w7', 'they', 'day that they')),
    ask(k.pick('w8', 'tree', 'tree three thin')),
  ],
  test: (k) => ({
    case: [k.choose('t1', 'three', HOW_TH, VOICE, VOICE[0]!, VOICELESS), k.choose('t1b', 'they', HOW_TH, VOICE, VOICE[1]!, VOICED), k.choose('t1c', 'thank', HOW_TH, VOICE, VOICE[0]!, VOICELESS)],
    name: [k.read('t2', 'thin', 'tin sink thin'), k.read('t2b', 'then', 'then den ten'), k.read('t2c', 'think', 'sink think thing')],
    sound: [k.edge('t3', 'thing', 'start', 'th', 's th t'), k.edge('t3b', 'day', 'start', 'd', 'd z th'), k.edge('t3c', 'sink', 'start', 's', 'th t s')],
    contrast: [k.pick('t4', 'sing', 'thing sing sink'), k.pick('t4b', 'den', 'then ten den'), k.pick('t4c', 'three', 'three tree thin')],
  }),
  recovery: (k) => [k.choose('r1', 'then', HOW_TH, VOICE, VOICE[1]!, VOICED), k.read('r2', 'bath', 'bath bus'), k.edge('r3', 'they', 'start', 'th', 'th d'), k.pick('r4', 'day', 'they day')],
})

export const soundsFinal = soundLesson({
  code: 'final',
  no: 'Yakuniy test',
  titleUz: 'Tovuşlar yakuniy testi',
  badge: 'A0.2',
  minutesUz: '10–12 daqiqa',
  skillsUz: { case: 'Bir xil unli', name: 'Notaniş sözni öqiş', sound: 'Söz boşi va oxiri', contrast: 'Tovuşni almaştiriş' },
  goalsUz: {
    case: 'Unlisi bir xil bölgan sözlarni topa olaman.',
    name: 'Ilgari körmagan qisqa sözimni öqiy olaman.',
    sound: 'Söz boşi va oxiridagi sh, ch, th ni yoza olaman.',
    contrast: 'Bitta tovuş almaşganda çiqadigan sözni öqiy olaman.',
  },
  hints: {
    case: 'Faqat unlini soliştiring, undoşlarga qaramang.',
    name: READ_HINT,
    sound: 'Kerakli joyda töxtang: sh çöziladi, ch portlaydi, th da til tişlar orasida.',
    contrast: 'Avval eski sözni ayting, keyin faqat körsatilgan joyini almaştiring.',
  },
  examples: {
    case: ['Cat va map sözlarida unli bir xil.', 'cat map'],
    name: ['Tovuşlar: r – e – d. Birga aytilsa, şunday çiqadi.', 'red'],
    sound: ['Uç boşlanişni soliştiring: sh, ch, th.', 'ship chip thin'],
    contrast: ['Sun sözida s örniga r qöyildi.', 'sun run'],
  },
  goal: { titleUz: 'Endi yangi sözlarni özingiz öqiysiz', textUz: 'Bu yerda oldingi darslarda bölmagan sözlar bor. Ularni yoddan bilişingiz şart emas: tovuşlarni birlaştirib öqing. Masalan:', word: 'jam' },
  cards: [
    { kind: 'summary', titleUz: 'Öqişdan oldin', mistakeUz: 'Notaniş sözni birinçi harfiga qarab taxmin qilmang, oxirigaça öqing.', pointsUz: ['Avval ikki harfli birikmani qidiring: sh, ch, th.', 'Keyin unlini toping: u qisqa aytiladi.', 'Tovuşlarni töxtamasdan qöşing va oxirgisini yutib yubormang.'] },
  ],
  practice: (k) => [
    ask(k.read('w1', 'wet', 'vest west wet')),
    ask(k.same('w2', 'jam', 'cat', 'cup cat pen')),
    ask(k.edge('w3', 'chin', 'start', 'ch', 'sh th ch')),
    ask(k.swap('w4', 'ship', 'sh', 'ch', 'chip shop chop')),
    ask(k.read('w5', 'math', 'map math bath')),
    ask(k.edge('w6', 'bath', 'end', 'th', 'sh th ch')),
    recall('wet jam math shelf'),
    ask(k.read('w7', 'shelf', 'shelf chess shut')),
    ask(k.swap('w8', 'thin', 'th', 'ch', 'tin ship chin')),
  ],
  test: (k) => ({
    case: [k.same('t1', 'net', 'bed', 'bad bed big'), k.same('t1b', 'mud', 'cup', 'cap pot cup'), k.same('t1c', 'fix', 'ship', 'ship shop sheep')],
    name: [k.read('t2', 'chin', 'thin chin ship'), k.read('t2b', 'hen', 'hand then hen'), k.read('t2c', 'mud', 'mud bad bug')],
    sound: [k.edge('t3', 'shelf', 'start', 'sh', 'ch sh th'), k.edge('t3b', 'math', 'end', 'th', 'th ch sh'), k.edge('t3c', 'catch', 'end', 'tch', 'sh th tch')],
    contrast: [k.swap('t4', 'bad', 'd', 'th', 'bed bath bag'), k.swap('t4b', 'shop', 'sh', 'ch', 'chip top chop'), k.swap('t4c', 'hen', 'h', 'th', 'then den thin')],
  }),
  recovery: (k) => [k.same('r1', 'hot', 'fox', 'fox fun'), k.read('r2', 'fix', 'six fix'), k.edge('r3', 'wet', 'start', 'w', 'w v'), k.swap('r4', 'hat', 'a', 'u', 'hot hut')],
})
