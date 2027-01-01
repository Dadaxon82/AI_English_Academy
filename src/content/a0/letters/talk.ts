/**
 * A0.3 «Birinçi muloqot»: narxni boşqa kişiga aytib beriş va A0 yakuniy testi.
 *
 * Mexanizm harf darslariniki, tört könikma kaliti faqat örin (izohi `sounds.ts` da).
 * Yozma va oğzaki iş bu yerda baholanmaydi: ular 1-kun darsidagi `a0-w1-form-name`
 * va `a0-s1-hello` topşiriqlarida bajariladi.
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit özgarmaydi: natijalar şu ID lar bilan saqlanadi.
 */
import { clip } from './consonants'
import type { LetterItem, LetterLesson, LetterOption, LetterSkill, PracticeStep } from './types'

const SOURCE = 'Matn va savollar loyiha uçun yozilgan. Ovoz: sintezlangan (Kokoro-82M). Til mutaxassisi körigi: kutilmoqda.'

/** Rasm variantlari: söz -> ekrandagi özbekça nomi. */
const PICTURES: Record<string, string> = { tea: 'çoy', coffee: 'qahva', juice: 'şarbat', soup: 'şörva', fish: 'baliq', banana: 'banan', house: 'uy', bus: 'avtobus', cat: 'muşuk', key: 'kalit', tree: 'daraxt', window: 'deraza' }

/** Savol yasovçi; `prefix` — savol ID sining boşi. A1 qisqa darslari ham işlatadi (`../../a1/m2.ts`). */
export const maker =
  (prefix: string, hints: Record<LetterSkill, string>) =>
  (no: string, skill: LetterSkill, promptUz: string, options: (string | Omit<LetterOption, 'id'>)[], key: number, whyUz: string, said?: string): LetterItem => ({
    id: `${prefix}-${no}`,
    skill,
    promptUz,
    ...(said ? { audioId: clip(said) } : {}),
    options: options.map((o, i) => ({ id: `o${i + 1}`, ...(typeof o === 'string' ? { text: o } : o) })),
    answerId: `o${key}`,
    hintUz: hints[skill],
    whyUz,
  })
const pictures = (words: string) => words.split(' ').map((w) => ({ text: PICTURES[w]!, art: w }))
export const sample = (item: LetterItem): PracticeStep => ({ kind: 'item', mode: 'sample', item })
export const ask = (item: LetterItem): PracticeStep => ({ kind: 'item', mode: 'practice', item })

const price = maker('a0-ex-p3-price', {
  case: 'Thousand — «ming». Undan oldingi sonni eşiting: five — 5, ten — 10, twelve — 12.',
  name: 'Avval narsaning nomini, keyin sonni tekşiring. Ikkalasi ham taomnomadagidek böliş kerak.',
  sound: 'Savolning oxirgi sözini tinglang: How much is the …?',
  contrast: 'Gapda ikkita muhim narsa bor: nima va qança. Ikkalasini alohida eşitib oling.',
})
const SAY: Record<number, string> = { 5: 'five', 10: 'ten', 12: 'twelve', 15: 'fifteen', 18: 'eighteen', 20: 'twenty' }
const som = (n: number) => `${n} 000 söm`
/** «It’s ten thousand som.» -> raqam. */
const number = (no: string, n: number, options: number[]) =>
  price(no, 'case', 'Narxni tinglang. Qança ekan?', options.map(som), options.indexOf(n) + 1, `${SAY[n]} — ${n}, thousand — ming. Demak, ${som(n)}.`, `It’s ${SAY[n]} thousand som.`)
const which = (no: string, word: string, options: string) =>
  price(no, 'sound', 'Mehmon nimaning narxini söradi?', pictures(options), options.split(' ').indexOf(word) + 1, `How much is the ${word}? — ${PICTURES[word]} qança turadi?`, `How much is the ${word}?`)
/** Taomnoma özbekça, aytiş inglizça. */
const toEnglish = (no: string, word: string, uz: string, n: number, options: [string, number][]) => {
  const say = ([w, x]: [string, number]) => `The ${w} is ${SAY[x]} thousand som.`
  return price(no, 'name', `Boşqa kafe taomnomasida: «${uz} — ${som(n)}». Mehmonga inglizça qanday aytasiz?`, options.map(say), options.findIndex(([w, x]) => w === word && x === n) + 1, `${say([word, n])} Avval narsa, keyin is va narx.`)
}
/** Inglizça eşitilgan narx -> dadaga özbekça. */
const toUzbek = (no: string, word: string, n: number, options: [string, number][]) =>
  price(no, 'contrast', 'Ofitsiantni tinglang. Dadangizga qanday aytasiz?', options.map(([w, x]) => `${PICTURES[w]![0]!.toUpperCase()}${PICTURES[w]!.slice(1)} ${som(x)}`), options.findIndex(([w, x]) => w === word && x === n) + 1, `The ${word} — ${PICTURES[word]}, ${SAY[n]} thousand — ${n} ming.`, `The ${word} is ${SAY[n]} thousand som.`)

export const mediatePrice: LetterLesson = {
  id: 'a0-p3-mediate-price',
  level: 'A0',
  moduleUz: 'A0.3 Birinçi muloqot',
  titleUz: 'Narxni aytib beriş',
  headingUz: 'Kafeda',
  upper: 'som',
  lower: 'som',
  minutesUz: '10–12 daqiqa',
  goalsUz: {
    case: 'Inglizça aytilgan narxni raqam bilan yoza olaman.',
    name: 'Özbekça taomnomadagi narxni mehmonga inglizça ayta olaman.',
    sound: 'Nimaning narxi söralganini tuşunaman.',
    contrast: 'Inglizça eşitgan narxni yaqinimga özbekça yetkaza olaman.',
  },
  skillsUz: { case: 'Narxni eşitiş', name: 'Mehmonga inglizça aytiş', sound: 'Savolni tuşuniş', contrast: 'Yaqinlarga özbekça aytiş' },
  examples: {
    case: { textUz: 'Ten thousand — 10 ming, fifteen thousand — 15 ming.', clips: [{ audioId: clip('It’s ten thousand som.'), labelUz: '10 000' }, { audioId: clip('It’s fifteen thousand som.'), labelUz: '15 000' }] },
    name: { textUz: 'Gap qolipi: The + narsa + is + narx. Masalan, şarbat haqida:', clips: [{ audioId: clip('The juice is ten thousand som.'), labelUz: 'The juice is …' }] },
    sound: { textUz: 'Savolda oxirgi söz — narsaning nomi.', clips: [{ audioId: clip('How much is the coffee?'), labelUz: '… the coffee?' }] },
    contrast: { textUz: 'The juice — nima, ten thousand — qança.', clips: [{ audioId: clip('The juice is ten thousand som.'), labelUz: 'The juice is …' }] },
  },
  book: [
    { kind: 'goal', titleUz: 'Ikki kişi orasida tarjimon', textUz: 'Emma Samarqandga mehmon bölib keldi va kafeda özbekça taomnomani öqiy olmayapti. Siz unga yordam berasiz. Emma şunday söraydi:', audioId: clip('How much is the coffee?'), phraseEn: 'How much is the coffee?', phraseUz: 'Qahva qança turadi?' },
    {
      kind: 'sounds',
      titleUz: 'Taomnoma',
      textUz: 'Sözni tinglang va narxiga qarang.',
      noteUz: 'Narx aytilganda son va thousand (ming) birga keladi. Thousand sözidagi th — jarangsiz, til uçi tişlar orasida.',
      rows: (['tea', 'coffee', 'juice', 'soup', 'fish', 'banana'] as const).map((w, i) => ({ mark: som([5, 12, 10, 18, 20, 5][i]!), wordEn: w, wordUz: PICTURES[w]!, audioId: clip(w) })),
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: thousands deyiş. Son bilan kelganda -s qöşilmaydi: ten thousand som.',
      pointsUz: ['Savol: How much is the tea?', 'Javob: The tea is five thousand som. Yoki qisqa: It’s five thousand som.', 'Yetkazayotganda ikki narsani adaştirmang: nima va qança.'],
    },
  ],
  practice: [
    sample(number('w1', 10, [5, 10, 12])),
    ask(which('w2', 'coffee', 'tea coffee juice')),
    ask(toEnglish('w3', 'coffee', 'Qahva', 15, [['coffee', 15], ['coffee', 5], ['tea', 15]])),
    ask(number('w4', 15, [5, 12, 15])),
    { kind: 'listen', id: 'compare', titleUz: 'Savol va javob', textUz: 'Kafedagi qisqa suhbatni tinglang: şörva qança turadi? 15 ming söm.', audioIds: [clip('How much is the soup?'), clip('It’s fifteen thousand som.')] },
    ask(toUzbek('w5', 'juice', 10, [['juice', 12], ['juice', 10], ['tea', 10]])),
    ask(which('w6', 'soup', 'soup fish banana')),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz ayting', textUz: 'Emma söradi: How much is the fish? Taomnomada: «Baliq — 20 000 söm». Javobni ovoz çiqarib ayting, keyin namunani tinglang.', audioIds: [clip('The fish is twenty thousand som.')] },
    ask(toEnglish('w7', 'tea', 'Çoy', 10, [['juice', 10], ['tea', 12], ['tea', 10]])),
    ask(toUzbek('w8', 'fish', 20, [['fish', 20], ['fish', 12], ['soup', 20]])),
  ],
  test: [
    { skill: 'case', items: [number('t1', 12, [20, 12, 10]), number('t1b', 20, [12, 20, 10]), number('t1c', 18, [15, 20, 18])] },
    { skill: 'name', items: [toEnglish('t2', 'fish', 'Baliq', 18, [['fish', 12], ['fish', 18], ['soup', 18]]), toEnglish('t2b', 'banana', 'Banan', 5, [['banana', 5], ['banana', 15], ['juice', 5]]), toEnglish('t2c', 'juice', 'Şarbat', 12, [['juice', 20], ['coffee', 12], ['juice', 12]])] },
    { skill: 'sound', items: [which('t3', 'tea', 'coffee tea soup'), which('t3b', 'banana', 'banana juice fish'), which('t3c', 'fish', 'banana tea fish')] },
    { skill: 'contrast', items: [toUzbek('t4', 'coffee', 12, [['tea', 12], ['coffee', 20], ['coffee', 12]]), toUzbek('t4b', 'soup', 18, [['soup', 18], ['soup', 15], ['fish', 18]]), toUzbek('t4c', 'tea', 5, [['tea', 15], ['tea', 5], ['banana', 5]])] },
  ],
  recovery: [number('r1', 5, [5, 15]), toEnglish('r2', 'soup', 'Şörva', 20, [['soup', 20], ['soup', 10]]), which('r3', 'juice', 'juice tea'), toUzbek('r4', 'banana', 10, [['banana', 20], ['banana', 10]])],
  sourceUz: SOURCE,
}

const last = maker('a0-ex-p3-final', {
  case: 'Gapdagi asosiy sözni toping: u köpinça oxirida keladi.',
  name: 'Yozuvni qismlarga böling va taniş sözni toping. Kim uçun va qayerga osilgan bölişi mumkin?',
  sound: 'Savolning boşini tinglang: What is your name — ism, How old — yoş, What day — kun.',
  contrast: 'First name — ism, surname — familiya, age — yoş, phone — telefon. Qatorning ikki tomonini soliştiring.',
})
const see = (no: string, said: string, word: string, options: string, uz: string) => last(no, 'case', 'Gapni tinglang. Qaysi rasm mos?', pictures(options), options.split(' ').indexOf(word) + 1, `${said} — ${uz}`, said)
const sign = (no: string, en: string, options: string[], key: number, why: string) => last(no, 'name', `Eşikda yozuv bor: «${en}». U nimani bildiradi?`, options, key, why)
const reply = (no: string, said: string, uz: string, options: string[], key: number) => last(no, 'sound', 'Savolni tinglang. Qaysi javob mos?', options, key, `${said} — ${uz} Javob: ${options[key - 1]}`, said)
const form = (no: string, who: string, options: string[], key: number, why: string) => last(no, 'contrast', `Mehmonxona anketasi. Mehmon: ${who}. Qaysi qator töğri töldirilgan?`, options, key, why)

export const a0Final: LetterLesson = {
  id: 'a0-p3-final',
  level: 'A0',
  moduleUz: 'A0.3 Birinçi muloqot',
  titleUz: 'A0 yakuniy testi',
  headingUz: 'Yakuniy test',
  upper: 'A0',
  lower: 'A0',
  minutesUz: '10–12 daqiqa',
  goalsUz: {
    case: 'Qisqa gapda aytilgan narsaning rasmini topa olaman.',
    name: 'Eşikdagi va köçadagi oddiy yozuvni tuşunaman.',
    sound: 'Ism, yoş, kun va rang haqidagi savolga mos javob tanlay olaman.',
    contrast: 'Anketada ism, familiya, yoş va telefon qatorini ajrata olaman.',
  },
  skillsUz: { case: 'Gap va rasm', name: 'Yozuvni tuşuniş', sound: 'Savolga javob', contrast: 'Anketa' },
  examples: {
    case: { textUz: 'Gapda bitta asosiy söz bor, qolgani yordamçi.', clips: [{ audioId: clip('This is my cat.'), labelUz: 'This is my …' }] },
    name: { textUz: 'Open — oçiq, closed — yopiq. Entrance — kiriş, exit — çiqiş.', clips: [] },
    sound: { textUz: 'What is your name? savoliga My name is … deb javob beriladi.', clips: [{ audioId: clip('What is your name?'), labelUz: 'What is your name?' }] },
    contrast: { textUz: 'Malika Rahimova: first name — Malika, surname — Rahimova.', clips: [] },
  },
  book: [
    { kind: 'goal', titleUz: 'A0 dan nimalarni olib çiqasiz?', textUz: 'Test yetti kunlik darslardagi mavzulardan tuzilgan: tanişuv, yoş, rang, oila, ovqat, kun va yozuvlar. Anketani özingiz yoziş va oğzaki tanişuv bu yerda baholanmaydi, ular 1-kun darsida bor. Tanişuv şunday tugaydi:', audioId: clip('Nice to meet you.'), phraseEn: 'Nice to meet you.', phraseUz: 'Tanişganimdan xursandman.' },
    { kind: 'summary', titleUz: 'Testdan oldin', mistakeUz: 'Inglizça anketada first name — ism, surname — familiya. Ularning örnini almaştirib yozmang.', pointsUz: ['Savolning birinçi sözi javobni körsatadi: What day … — kun, How old … — yoş, Who … — kim.', 'Yoş: I am nineteen. «I have» emas.', 'Yozuvda taniş sözni qidiring: open, closed, exit, no.'] },
  ],
  practice: [
    sample(see('w1', 'This is my cat.', 'cat', 'key cat bus', 'Bu mening muşugim.')),
    ask(reply('w2', 'What is your name?', 'Ismingiz nima?', ['I am nineteen.', 'My name is Aziz.', 'It is Monday.'], 2)),
    ask(sign('w3', 'EXIT', ['Kiriş', 'Hojatxona', 'Çiqiş'], 3, 'Exit — çiqiş. Kiriş — entrance, hojatxona — toilet.')),
    ask(see('w4', 'Where is the bus?', 'bus', 'bus house tree', 'Avtobus qayerda?')),
    { kind: 'listen', id: 'compare', titleUz: 'Ikki savol', textUz: 'Birinçisi ismni, ikkinçisi yoşni söraydi. Farqi savolning boşida.', audioIds: [clip('What is your name?'), clip('How old are you?')] },
    ask(form('w5', 'Aziza Karimova, 19 yoş', ['Surname: Aziza', 'Surname: Karimova', 'First name: Karimova'], 2, 'Surname — familiya: Karimova. First name — ism: Aziza.')),
    ask(reply('w6', 'How old are you?', 'Neça yoşdasiz?', ['I am nineteen.', 'I am Aziz.', 'I have a cat.'], 1)),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Tanişing', textUz: 'Özingiz haqingizda uç gap ayting: Hello! My name is … I am … Oxirida esa: Nice to meet you. Namunani tinglab, oxirgi gapni soliştiring.', audioIds: [clip('Nice to meet you.')] },
    ask(sign('w7', 'CLOSED on Sunday', ['Yakşanba kuni yopiq', 'Yakşanba kuni oçiq', 'Şanba kuni yopiq'], 1, 'Closed — yopiq, Sunday — yakşanba.')),
    ask(form('w8', 'Sardor Umarov, 32 yoş', ['Age: Umarov', 'Phone: 32', 'Age: 32'], 3, 'Age — yoş, şuning uçun unga 32 yoziladi.')),
  ],
  test: [
    { skill: 'case', items: [see('t1', 'I like fish.', 'fish', 'banana fish soup', 'Men baliqni yaxşi köraman.'), see('t1b', 'The key is here.', 'key', 'window house key', 'Kalit şu yerda.'), see('t1c', 'This is my house.', 'house', 'house tree bus', 'Bu mening uyim.')] },
    {
      skill: 'name',
      items: [
        sign('t2', 'NO SMOKING', ['Çekiş joyi', 'Çekiş mumkin emas', 'Kiriş mumkin emas'], 2, 'No — mumkin emas, smoking — çekiş.'),
        sign('t2b', 'OPEN: Monday to Friday', ['Duşanbadan jumagaça oçiq', 'Faqat duşanba kuni oçiq', 'Duşanbadan jumagaça yopiq'], 1, 'Open — oçiq, Monday to Friday — duşanbadan jumagaça.'),
        sign('t2c', 'ENTRANCE', ['Çiqiş', 'Kasalxona', 'Kiriş'], 3, 'Entrance — kiriş. Çiqiş — exit, kasalxona — hospital.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        reply('t3', 'What day is it today?', 'Bugun qaysi kun?', ['It is red.', 'It is Friday.', 'It is my bag.'], 2),
        reply('t3b', 'Who is he?', 'U kim?', ['He is my father.', 'It is ten.', 'She is a nurse.'], 1),
        reply('t3c', 'Do you like tea?', 'Çoyni yaxşi körasizmi?', ['Yes, I am.', 'No, it is here.', 'Yes, I do.'], 3),
      ],
    },
    {
      skill: 'contrast',
      items: [
        form('t4', 'Bobur Aliyev, 24 yoş', ['First name: Aliyev', 'First name: Bobur', 'Surname: Bobur'], 2, 'First name — ism: Bobur. Surname — familiya: Aliyev.'),
        form('t4b', 'Madina Yusupova, telefoni 90 515 12 07', ['Phone: 90 515 12 07', 'Age: 90', 'Phone: Madina'], 1, 'Phone — telefon raqami: 90 515 12 07.'),
        form('t4c', 'Nodir Saidov, 41 yoş', ['Age: Saidov', 'First name: 41', 'Surname: Saidov'], 3, 'Surname — familiya: Saidov.'),
      ],
    },
  ],
  recovery: [
    see('r1', 'Coffee, please.', 'coffee', 'tea coffee', 'Qahva, iltimos.'),
    sign('r2', 'OPEN', ['Oçiq', 'Yopiq'], 1, 'Open — oçiq. Yopiq — closed.'),
    reply('r3', 'What colour is it?', 'U qanday rangda?', ['It is Monday.', 'It is red.'], 2),
    form('r4', 'Laylo Rustamova, 27 yoş', ['First name: Laylo', 'First name: Rustamova'], 1, 'First name — ism: Laylo.'),
  ],
  sourceUz: SOURCE,
}
