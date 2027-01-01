/**
 * A1.M4 «Joy va vaqt»: yöl söraş, jadval va e’lon, qisqa xabar, yetkaziş va yakuniy dars.
 * Mexanizm `m2.ts` dagidek. Erkin yozuv va oğzaki nutq baholanmaydi.
 *
 * E’lon va jadvallar öquv misoli: haqiqiy qatnov vaqti emas.
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit özgarmaydi: natijalar şu ID lar bilan saqlanadi.
 */
import { clip } from '../a0/letters/consonants'
import { ask, maker, sample } from '../a0/letters/talk'
import type { LetterLesson } from '../a0/letters/types'
import { COMMON, example } from './m2'

const M4 = { ...COMMON, moduleUz: 'Joy va vaqt' }

/* ---------- 1. Yöl söraş ---------- */

const wayItem = maker('a1-ex-m4-way', {
  case: 'Left — çap, right — öng, straight ahead — töğri. Keyin joy yoki neçançi köça aytiladi.',
  name: 'Joyni where is bilan, qanday borişni how do I get to bilan sörang.',
  sound: 'Opposite — röparasida, between — ikki narsa orasida, on the corner — muyulişda, near — yaqinida.',
  contrast: 'Avval yönaliş: left yoki right. Keyin qolgan sözlarni özbekçasi bilan soliştiring.',
})
const turn = (no: string, said: string, options: string[], key: number, why: string) => wayItem(no, 'case', 'Yölovçini tinglang. Nima qilasiz?', options, key, why, said)
const askWay = (no: string, uz: string, options: string[], key: number, why: string) => wayItem(no, 'name', `Köçada söramoqçisiz: «${uz}» Qaysi savol töğri?`, options, key, why)
const where = (no: string, said: string, options: string[], key: number, why: string) => wayItem(no, 'sound', 'Yölovçini tinglang. U joy qayerda ekan?', options, key, why, said)
const tellWay = (no: string, uz: string, options: string[], key: number, why: string) => wayItem(no, 'contrast', `Sayyoh sizdan yöl söradi. «${uz}» — inglizça qanday aytasiz?`, options, key, why)

const way: LetterLesson = {
  ...M4,
  id: 'a1-m4-directions',
  titleUz: 'Yöl söraş va körsatiş',
  headingUz: 'Şahar köçasida',
  upper: 'Map',
  lower: 'Map',
  goalsUz: {
    case: 'Çapga, öngga va töğriga degan körsatmani tuşunaman.',
    name: 'Kerakli joyga qanday borişni söray olaman.',
    sound: 'Bino qayerda joylaşganini eşitib tuşunaman.',
    contrast: 'Sayyohga yölni qisqa gap bilan ayta olaman.',
  },
  skillsUz: { case: 'Körsatmani tuşuniş', name: 'Yöl söraş', sound: 'Joylaşuv', contrast: 'Yöl körsatiş' },
  examples: {
    case: example('Turn — burilmoq. Left — çap, right — öng.', 'Turn left.', 'Turn right.'),
    name: example('To get to — yetib bormoq.', 'Excuse me, how do I get to the station?'),
    sound: example('Near the bridge — köprik yaqinida.', 'The market is near the bridge.'),
    contrast: example('Turn + yönaliş + at + joy.', 'Turn right at the market.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Xaritasiz yuramiz', textUz: 'Notaniş şaharda telefoningiz öçib qoldi. Vokzalni topişingiz kerak. Yölovçini töxtatib, şunday söraysiz:', audioId: clip('Excuse me, how do I get to the station?'), phraseEn: 'Excuse me, how do I get to the station?', phraseUz: 'Uzr, vokzalga qanday boraman?' },
    {
      kind: 'sounds',
      titleUz: 'Uçta yönaliş',
      textUz: 'Qölingiz bilan yönalişni körsatib tinglang.',
      noteUz: 'Yönaliş va joy birga kelsa: Turn left at the bank — bank oldida çapga buriling.',
      rows: [
        { mark: 'çap', wordEn: 'Turn left.', wordUz: 'Çapga buriling.', audioId: clip('Turn left.') },
        { mark: 'öng', wordEn: 'Turn right.', wordUz: 'Öngga buriling.', audioId: clip('Turn right.') },
        { mark: 'töğri', wordEn: 'Go straight ahead.', wordUz: 'Töğriga yuring.', audioId: clip('Go straight ahead.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: How I get to the station? Savolda do kerak: How do I get to the station?',
      pointsUz: ['Avval Excuse me deb e’tiborini torting.', 'Köçani sanaş: the first street, the second street.', 'Eşitganingizni qaytarib tekşiring: Left at the bank?'],
    },
  ],
  practice: [
    sample(turn('w1', 'Turn left at the bank.', ['Bank oldida çapga burilaman', 'Bank oldida öngga burilaman', 'Bankdan ötib, töğriga yuraman'], 1, 'Turn left — çapga buriling, at the bank — bank oldida.')),
    ask(where('w2', 'The pharmacy is opposite the bank.', ['Bank orqasida', 'Bank röparasida', 'Bank içida'], 2, 'Opposite — röparasida.')),
    ask(askWay('w3', 'Uzr, bozor qayerda?', ['Excuse me, where the market is?', 'Excuse me, where are the market?', 'Excuse me, where is the market?'], 3, 'Where + is + the market?')),
    ask(turn('w4', 'Go straight ahead.', ['Töğriga yuraman', 'Orqaga qaytaman', 'Çapga burilaman'], 1, 'Straight ahead — töğriga.')),
    { kind: 'listen', id: 'compare', titleUz: 'Köçadagi suhbat', textUz: 'Ayol vokzalga yöl söradi. Unga töğriga yuriş va maktab oldida öngga buriliş kerakligini aytişdi.', audioIds: ['Excuse me, how do I get to the station?', 'Go straight ahead.', 'Turn right at the school.'].map(clip) },
    ask(tellWay('w5', 'Töğriga yuring.', ['Turn right.', 'Go straight ahead.', 'Turn left.'], 2, 'Töğriga — straight ahead. Right — öng, left — çap.')),
    ask(where('w6', 'The café is between the school and the park.', ['Maktab orqasida', 'Boğ içida', 'Maktab va boğ orasida'], 3, 'Between … and … — ikki narsa orasida.')),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz sörang', textUz: 'Ikki gap ayting: vokzalga qanday borişni sörang, keyin u uzoqmi deb aniqlaştiring. Namunani tinglab soliştiring.', audioIds: ['Excuse me, how do I get to the station?', 'Is it far from here?'].map(clip) },
    ask(askWay('w7', 'Vokzalga qanday boraman?', ['How do I get to the station?', 'How I get to the station?', 'How does I get to the station?'], 1, 'How + do + I + get to + joy?')),
    ask(tellWay('w8', 'Öngga buriling.', ['Turn left.', 'Turn right.', 'Go straight ahead.'], 2, 'Öng — right, çap — left.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        turn('t1', 'Turn right at the school.', ['Maktab oldida çapga burilaman', 'Bank oldida öngga burilaman', 'Maktab oldida öngga burilaman'], 3, 'Turn right — öngga, at the school — maktab oldida.'),
        turn('t1b', 'Take the first street on the left.', ['Çapdagi birinçi köçaga kiraman', 'Öngdagi birinçi köçaga kiraman', 'Çapdagi ikkinçi köçaga kiraman'], 1, 'First — birinçi, on the left — çapda.'),
        turn('t1c', 'Take the second street on the right.', ['Çapdagi ikkinçi köçaga kiraman', 'Öngdagi ikkinçi köçaga kiraman', 'Öngdagi birinçi köçaga kiraman'], 2, 'Second — ikkinçi, on the right — öngda.'),
      ],
    },
    {
      skill: 'name',
      items: [
        askWay('t2', 'Bu yerdan uzoqmi?', ['Does it far from here?', 'Is it far from here?', 'It is far here from?'], 2, 'Far — sifat, şuning uçun is: Is it far from here?'),
        askWay('t2b', 'Kasalxonaga qanday boraman?', ['How do I get to the hospital?', 'How do I get the hospital to?', 'How am I get to the hospital?'], 1, 'How + do + I + get to + the hospital?'),
        askWay('t2c', 'Yaqin atrofda bank bormi?', ['Are there a bank near here?', 'Is a bank there near here?', 'Is there a bank near here?'], 3, 'Bitta narsa bormi? — Is there a …?'),
      ],
    },
    {
      skill: 'sound',
      items: [
        where('t3', 'The museum is on the corner.', ['Muyulişda', 'Köprik yaqinida', 'Köçaning oxirida'], 1, 'On the corner — muyulişda, ya’ni burçakda.'),
        where('t3b', 'The hotel is opposite the station.', ['Vokzal orqasida', 'Vokzal yonida', 'Vokzal röparasida'], 3, 'Opposite the station — vokzal röparasida.'),
        where('t3c', 'The bank is between the café and the library.', ['Kafe va maktab orasida', 'Kafe va kutubxona orasida', 'Kutubxona orqasida'], 2, 'Between the café and the library — kafe va kutubxona orasida.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        tellWay('t4', 'Bank oldida çapga buriling.', ['Turn right at the bank.', 'Turn left at the park.', 'Turn left at the bank.'], 3, 'Çapga — left, bank oldida — at the bank.'),
        tellWay('t4b', 'Öngdagi ikkinçi köçaga kiring.', ['Take the second street on the right.', 'Take the first street on the right.', 'Take the second street on the left.'], 1, 'Ikkinçi — second, öngda — on the right.'),
        tellWay('t4c', 'Maktab oldida öngga buriling.', ['Turn left at the school.', 'Turn right at the school.', 'Turn right at the station.'], 2, 'Öngga — right, maktab oldida — at the school.'),
      ],
    },
  ],
  recovery: [
    turn('r1', 'Turn left at the park.', ['Boğ oldida çapga burilaman', 'Boğ oldida öngga burilaman'], 1, 'Left — çap, at the park — boğ oldida.'),
    askWay('r2', 'Muzey qayerda?', ['Where the museum is?', 'Where is the museum?'], 2, 'Where + is + the museum?'),
    where('r3', 'The market is near the bridge.', ['Köprik yaqinida', 'Boğ yaqinida'], 1, 'Near the bridge — köprik yaqinida.'),
    tellWay('r4', 'Çapga buriling.', ['Turn right.', 'Turn left.'], 2, 'Çap — left, öng — right.'),
  ],
}

/* ---------- 2. Jadval va e’lon ---------- */

const timeItem = maker('a1-ex-m4-time', {
  case: 'Vaqt ikki sondan iborat: avval soat, keyin daqiqa. -teen va -ty oxirini farqlang.',
  name: 'Closed — yopiq, open — oçiq. Except — «dan taşqari», every — har.',
  sound: 'Platform sözidan keyingi sonni eşiting.',
  contrast: 'Savol tartibi: What time + does + nima + fe’l. Does bor joyda fe’lga -s qöşilmaydi.',
})
const DIGIT: Record<string, string> = {
  'eight fifteen': '8:15', 'ten thirty': '10:30', 'six forty-five': '6:45', 'seven twenty': '7:20', 'eleven fifty': '11:50', 'nine forty': '9:40',
  'five thirty': '5:30', 'two thirty-five': '2:35', 'eight fifty': '8:50', 'eleven fifteen': '11:15', 'three twenty': '3:20', 'one forty': '1:40',
}
const leaves = (no: string, what: string, t: string, options: string[]) =>
  timeItem(no, 'case', 'E’lonni tinglang. Soat neçada jönaydi?', options, options.indexOf(DIGIT[t]!) + 1, `Leaves at ${t} — ${DIGIT[t]} da jönaydi.`, `The ${what} leaves at ${t}.`)
const table = (no: string, en: string, qUz: string, options: string[], key: number, why: string) => timeItem(no, 'name', `Eşikdagi yozuv: «${en}». ${qUz}`, options, key, why)
const PLATFORM: Record<number, string> = { 3: 'three', 4: 'four', 6: 'six', 8: 'eight', 9: 'nine', 12: 'twelve' }
const platform = (no: string, n: number, options: number[]) =>
  timeItem(no, 'sound', 'E’lonni tinglang. Poyezd qaysi yöldan jönaydi?', options.map((x) => `${x}-yöldan`), options.indexOf(n) + 1, `Platform ${PLATFORM[n]} — ${n}-yöl.`, `The train leaves from platform ${PLATFORM[n]}.`)
const askTime = (no: string, uz: string, options: string[], key: number, why: string) => timeItem(no, 'contrast', `Ma’lumot oynasida söraysiz: «${uz}» Qaysi savol töğri?`, options, key, why)

const timetable: LetterLesson = {
  ...M4,
  id: 'a1-m4-timetable',
  titleUz: 'Jadval va e’lon',
  headingUz: 'Vokzalda',
  upper: '8:15',
  lower: '8:15',
  goalsUz: {
    case: 'E’londan jönaş vaqtini topa olaman.',
    name: 'Işlaş vaqti yozuvidan oçiq va yopiq kunni bilib olaman.',
    sound: 'Poyezd qaysi yöldan jönaşini eşitib tuşunaman.',
    contrast: 'Jönaş, oçiliş va yopiliş vaqtini söray olaman.',
  },
  skillsUz: { case: 'Jönaş vaqti', name: 'Işlaş vaqti', sound: 'Yöl raqami', contrast: 'Vaqtni söraş' },
  examples: {
    case: example('Eight fifteen — 8:15, eight fifty — 8:50.', 'The train to Samarkand leaves at eight fifteen.', 'The train to Tashkent leaves at eight fifty.'),
    name: example('Closed on Monday — duşanba kuni yopiq.', 'The museum is closed on Monday.'),
    sound: example('Platform — poyezd turadigan yöl.', 'The train leaves from platform four.'),
    contrast: example('Does bor, şuning uçun leave qöşimçasiz.', 'What time does the train leave?'),
  },
  book: [
    { kind: 'goal', titleUz: 'Poyezdga keçikmaylik', textUz: 'Siz vokzaldasiz. Tabloda yozuv köp, e’lon esa tez aytiladi. Kerakli ikki narsa: vaqt va yöl raqami. Oynadagi xodimdan şunday söraysiz:', audioId: clip('What time does the train leave?'), phraseEn: 'What time does the train leave?', phraseUz: 'Poyezd soat neçada jönaydi?' },
    {
      kind: 'sounds',
      titleUz: 'E’londagi vaqt',
      textUz: 'Vaqt tabloda qanday yozilsa, şunday öqiladi: avval soat, keyin daqiqa.',
      noteUz: 'Eight fifteen va a quarter past eight — bir xil vaqt, 8:15. E’londa köpinça birinçisi aytiladi. Bu yerdagi vaqtlar öquv misoli.',
      rows: [
        { mark: '10:30', wordEn: 'The bus to Bukhara leaves at ten thirty.', wordUz: 'Buxoro avtobusi 10:30 da jönaydi.', audioId: clip('The bus to Bukhara leaves at ten thirty.') },
        { mark: '6:45', wordEn: 'The bus to Fergana leaves at six forty-five.', wordUz: 'Farğona avtobusi 6:45 da jönaydi.', audioId: clip('The bus to Fergana leaves at six forty-five.') },
        { mark: '7:20', wordEn: 'The train to Khiva leaves at seven twenty.', wordUz: 'Xiva poyezdi 7:20 da jönaydi.', audioId: clip('The train to Khiva leaves at seven twenty.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: What time does the train leaves? Does bor joyda fe’l qöşimçasiz: What time does the train leave?',
      pointsUz: ['Fifteen — 15, fifty — 50: oxirini tinglang.', 'Open — oçiq, closed — yopiq, every day — har kuni.', 'Every day except Monday — duşanbadan taşqari har kuni.'],
    },
  ],
  practice: [
    sample(leaves('w1', 'train to Samarkand', 'eight fifteen', ['8:50', '8:15', '5:15'])),
    ask(platform('w2', 4, [4, 5, 14])),
    ask(table('w3', 'Library: Monday to Friday, 9:00–18:00', 'Şanba kuni kutubxona işlaydimi?', ['Ha, 9:00 dan', 'Ha, 18:00 dan', 'Yöq, yopiq'], 3, 'Monday to Friday — duşanbadan jumagaça. Şanba röyxatda yöq.')),
    ask(leaves('w4', 'plane to Istanbul', 'eleven fifty', ['11:50', '11:15', '7:50'])),
    { kind: 'listen', id: 'compare', titleUz: 'Ikki oxşaş vaqt', textUz: 'Birinçi e’londa 8:15, ikkinçisida 8:50. Son oxiriga quloq soling.', audioIds: ['The train to Samarkand leaves at eight fifteen.', 'The train to Tashkent leaves at eight fifty.'].map(clip) },
    ask(askTime('w5', 'Poyezd soat neçada jönaydi?', ['What time the train leaves?', 'What time does the train leave?', 'What time does the train leaves?'], 2, 'What time + does + the train + leave?')),
    ask(platform('w6', 9, [5, 9, 19])),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz sörang', textUz: 'Ma’lumot oynasida ikki savol bering: soat neça böldi va poyezd soat neçada jönaydi? Keyin namunani tinglang.', audioIds: ['What time is it?', 'What time does the train leave?'].map(clip) },
    ask(table('w7', 'Café: open every day, 8:00–20:00', 'Kafe yakşanba kuni işlaydimi?', ['Ha, işlaydi', 'Yöq, yopiq', 'Faqat keçqurun'], 1, 'Every day — har kuni, demak yakşanba ham.')),
    ask(askTime('w8', 'Soat neça böldi?', ['What time it is?', 'What is time?', 'What time is it?'], 3, 'What time + is + it?')),
  ],
  test: [
    { skill: 'case', items: [leaves('t1', 'train to Andijan', 'nine forty', ['9:14', '9:40', '5:40']), leaves('t1b', 'train to Bukhara', 'five thirty', ['5:30', '5:13', '9:30']), leaves('t1c', 'bus to Andijan', 'two thirty-five', ['3:25', '2:25', '2:35'])] },
    {
      skill: 'name',
      items: [
        table('t2', 'Museum: open Tuesday to Sunday', 'Muzey qaysi kuni yopiq?', ['Duşanba', 'Seşanba', 'Yakşanba'], 1, 'Tuesday to Sunday — seşanbadan yakşanbagaça. Qolgan kun: duşanba.'),
        table('t2b', 'Market: open every day except Friday', 'Bozor qaysi kuni yopiq?', ['Payşanba', 'Şanba', 'Juma'], 3, 'Except Friday — jumadan taşqari.'),
        table('t2c', 'Swimming pool: closed on Thursday', 'Basseyn qaysi kuni yopiq?', ['Seşanba', 'Payşanba', 'Çorşanba'], 2, 'Closed on Thursday — payşanba kuni yopiq. Seşanba — Tuesday.'),
      ],
    },
    { skill: 'sound', items: [platform('t3', 6, [6, 16, 7]), platform('t3b', 3, [13, 2, 3]), platform('t3c', 12, [20, 12, 2])] },
    {
      skill: 'contrast',
      items: [
        askTime('t4', 'Muzey soat neçada oçiladi?', ['What time do the museum open?', 'What time the museum opens?', 'What time does the museum open?'], 3, 'What time + does + the museum + open?'),
        askTime('t4b', 'Dars soat neçada boşlanadi?', ['What time does the lesson start?', 'What time is the lesson start?', 'What time the lesson starts?'], 1, 'What time + does + the lesson + start?'),
        askTime('t4c', 'Dökon soat neçada yopiladi?', ['What time does the shop closes?', 'What time does the shop close?', 'What time do the shop close?'], 2, 'What time + does + the shop + close?'),
      ],
    },
  ],
  recovery: [
    leaves('r1', 'bus to Samarkand', 'eleven fifteen', ['11:15', '11:50']),
    table('r2', 'Bank: closed on Sunday', 'Bank qaysi kuni yopiq?', ['Şanba', 'Yakşanba'], 2, 'Sunday — yakşanba, Saturday — şanba.'),
    platform('r3', 8, [18, 8]),
    askTime('r4', 'Avtobus soat neçada jönaydi?', ['What time does the bus leave?', 'What time does the bus leaves?'], 1, 'Does bor, şuning uçun leave qöşimçasiz.'),
  ],
}

/* ---------- 3. Qisqa xabar ---------- */

const msgItem = maker('a1-ex-m4-message', {
  case: 'Xabardagi fe’lga qarang: late — keçikyapman, can’t come — kela olmayman, wait — kuting.',
  name: 'Savolning boşiga qarang: Where — joy, What time — vaqt, Do you want — xohlaysizmi.',
  sound: 'Please dan keyingi sözni eşiting: u nima qiliş kerakligini aytadi.',
  contrast: 'Gapda I’m bormi? Can’t va please dan keyin fe’l özgarmaydi.',
})
const means = (no: string, en: string, options: string[], key: number, why: string) => msgItem(no, 'case', `Danieldan xabar keldi: «${en}» Bu nima degani?`, options, key, why)
const answer = (no: string, en: string, options: string[], key: number, why: string) => msgItem(no, 'name', `Emma yozdi: «${en}» Qaysi javob mos?`, options, key, why)
const request = (no: string, said: string, options: string[], key: number, why: string) => msgItem(no, 'sound', 'Ovozli xabarni tinglang. Sizdan nima iltimos qilişyapti?', options, key, why, said)
const text = (no: string, uz: string, options: string[], key: number, why: string) => msgItem(no, 'contrast', `Danielga yozmoqçisiz: «${uz}» Qaysi xabar töğri?`, options, key, why)

const message: LetterLesson = {
  ...M4,
  id: 'a1-m4-message',
  titleUz: 'Qisqa xabar yoziş',
  headingUz: 'Telefondagi xabar',
  upper: 'SMS',
  lower: 'SMS',
  goalsUz: {
    case: 'Qisqa xabarning ma’nosini tuşunaman.',
    name: 'Xabarga mos javob tanlay olaman.',
    sound: 'Ovozli xabardagi iltimosni tuşunaman.',
    contrast: 'Keçikişim yoki kela olmasligim haqida yoza olaman.',
  },
  skillsUz: { case: 'Xabarni tuşuniş', name: 'Xabarga javob', sound: 'Ovozli iltimos', contrast: 'Xabar yoziş' },
  examples: {
    case: example('Late — keçikkan. Sorry bilan uzr söraladi.', 'Sorry, I’m late.'),
    name: example('Where are you? — joy söralyapti: I’m at …'),
    sound: example('Call — qönğiroq qiliş.', 'Please call Malika.'),
    contrast: example('Can’t dan keyin come özgarmaydi.', 'I can’t come today.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Ikki qatorlik xabar', textUz: 'Uçraşuvga keçikyapsiz. Uzun xat kerak emas: uzr, sabab va qaçon borişingiz yetarli. Xabar şunday boşlanadi:', audioId: clip('Sorry, I’m late.'), phraseEn: 'Sorry, I’m late.', phraseUz: 'Uzr, keçikyapman.' },
    {
      kind: 'sounds',
      titleUz: 'Iltimos qiliş',
      textUz: 'Please + fe’l: iltimos şunday boşlanadi.',
      noteUz: 'Please bölmasa, gap buyruqdek eşitiladi.',
      rows: [
        { mark: 'suv', wordEn: 'Please bring some water.', wordUz: 'Iltimos, suv olib keling.', audioId: clip('Please bring some water.') },
        { mark: 'kutiş', wordEn: 'Please wait for me at the bus stop.', wordUz: 'Iltimos, meni bekatda kuting.', audioId: clip('Please wait for me at the bus stop.') },
        { mark: 'çipta', wordEn: 'Please buy two tickets.', wordUz: 'Iltimos, ikkita çipta oling.', audioId: clip('Please buy two tickets.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: I late. Inglizçada am kerak: I’m late.',
      pointsUz: ['Kela olmaslik: I can’t come today.', 'Joy: I’m at home, I’m at work, I’m on the bus.', 'Xabar oxirida: See you soon — tez orada körişguniça.'],
    },
  ],
  practice: [
    sample(means('w1', 'Sorry, I’m late. I’m on the bus.', ['U uyda, kelmaydi', 'U keçikyapti, avtobusda', 'U bekatda sizni kutyapti'], 2, 'Late — keçikkan, on the bus — avtobusda.')),
    ask(request('w2', 'Please bring some water.', ['Suv olib keliş', 'Suv sotib yuboriş', 'Çoy olib keliş'], 1, 'Bring — olib kelmoq, water — suv.')),
    ask(answer('w3', 'Can you come at six?', ['Yes, I am. I’m six.', 'It’s six o’clock.', 'Yes, I can. See you at six.'], 3, 'Can you …? savoliga Yes, I can deb javob beriladi.')),
    ask(means('w4', 'I can’t come today. Can we meet tomorrow?', ['Bugun kela olmaydi, ertaga körişmoqçi', 'Ertaga kela olmaydi, bugun körişmoqçi', 'Bugun keladi, ertaga ketadi'], 1, 'Can’t come today — bugun kela olmaydi. Tomorrow — ertaga.')),
    { kind: 'listen', id: 'compare', titleUz: 'Ikki xabar', textUz: 'Birinçisida keçikayotgani, ikkinçisida umuman kela olmasligi aytildi.', audioIds: ['Sorry, I’m late.', 'I can’t come today.'].map(clip) },
    ask(text('w5', 'Uzr, keçikyapman.', ['Sorry, I late.', 'Sorry, I’m late.', 'Sorry, I have late.'], 2, 'Late — sifat, I’m bilan keladi.')),
    ask(request('w6', 'Please call Malika.', ['Malikani kutiş', 'Malikani uyğotiş', 'Malikaga qönğiroq qiliş'], 3, 'Call — qönğiroq qilmoq.')),
    { kind: 'recall', id: 'write-message', titleUz: 'Endi özingiz yozing', textUz: 'Döstingizga uç gapli xabar yozing: uzr sörang, qayerda ekaningizni va qaçon borişingizni ayting. Katta harf va nuqtani tekşiring. Bu yozuv ilovada tekşirilmaydi. Boşlaş uçun namuna:', audioIds: [clip('Sorry, I’m late.')] },
    ask(answer('w7', 'Where are you?', ['I’m at the café.', 'I’m fine, thanks.', 'I’m Aziz.'], 1, 'Where — qayerda, javob joy: at the café.')),
    ask(text('w8', 'Men avtobusdaman.', ['I on the bus.', 'I’m the bus.', 'I’m on the bus.'], 3, 'I’m + on the bus.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        means('t1', 'I’m at home. Please call me.', ['U işda, keyin qönğiroq qiladi', 'U uyda, sizni kutyapti', 'U uyda, qönğiroq qilişingizni sörayapti'], 3, 'At home — uyda, call me — menga qönğiroq qiling.'),
        means('t1b', 'The lesson is in room five, not room two.', ['Dars 5-xonada', 'Dars 2-xonada', 'Dars soat 5 da'], 1, 'Room five — 5-xona. Not room two — 2-xona emas.'),
        means('t1c', 'Don’t wait for me. I’m at work.', ['Uni kuting, işdan çiqyapti', 'Uni kutmang, u işda', 'Uni kutmang, u uyda'], 2, 'Don’t wait — kutmang, at work — işda.'),
      ],
    },
    {
      skill: 'name',
      items: [
        answer('t2', 'Are you at home?', ['No, I don’t.', 'No, I’m at work.', 'At six o’clock.'], 2, 'Are you …? savoliga I’m bilan javob beriladi.'),
        answer('t2b', 'What time is the lesson?', ['It’s in room five.', 'It’s English.', 'It’s at four.'], 3, 'What time — qaysi vaqtda, javob: at four.'),
        answer('t2c', 'Do you want some coffee?', ['Yes, please.', 'Yes, I am.', 'It’s coffee.'], 1, 'Taklifga rozi bölsangiz: Yes, please.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        request('t3', 'Please open the window.', ['Derazani oçiş', 'Derazani yopiş', 'Eşikni oçiş'], 1, 'Open — oçmoq, window — deraza.'),
        request('t3b', 'Please wait for me at the bus stop.', ['Vokzalda kutiş', 'Bekatga olib boriş', 'Bekatda kutiş'], 3, 'Wait for me — meni kuting, at the bus stop — bekatda.'),
        request('t3c', 'Please buy two tickets.', ['Oltita çipta oliş', 'Ikkita çipta oliş', 'Ikkita çiptani sotiş'], 2, 'Buy — sotib olmoq, two tickets — ikkita çipta.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        text('t4', 'Ertaga kela olmayman.', ['I can’t to come tomorrow.', 'I not can come tomorrow.', 'I can’t come tomorrow.'], 3, 'Can’t dan keyin fe’l to siz keladi: can’t come.'),
        text('t4b', 'Menga qönğiroq qiling, iltimos.', ['Please call me.', 'Please call I.', 'Please me call.'], 1, 'Call + me: «menga» — me.'),
        text('t4c', 'Soat beşda uydaman.', ['I at home at five.', 'I’m at home at five.', 'I’m at home on five.'], 2, 'I’m kerak, soat bilan at keladi.'),
      ],
    },
  ],
  recovery: [
    means('r1', 'I’m here. Where are you?', ['U keldi, sizni qidiryapti', 'U kelmaydi'], 1, 'I’m here — men şu yerdaman.'),
    answer('r2', 'Thank you for your help!', ['Yes, please.', 'You’re welcome!'], 2, 'Rahmatga javob: You’re welcome.'),
    request('r3', 'Please close the door.', ['Eşikni yopiş', 'Eşikni oçiş'], 1, 'Close — yopmoq, door — eşik.'),
    text('r4', 'Men işdaman.', ['I at work.', 'I’m at work.'], 2, 'Joyni aytişda: I’m + at work.'),
  ],
}

/* ---------- 4. Yetkaziş ---------- */

const passItem = maker('a1-ex-m4-pass', {
  case: 'Ikki qadam bor: avval qayergaça yuriş, keyin qaysi tomonga buriliş.',
  name: 'Vaqt bilan at, kun bilan on keladi. Bitta joy yoki narsa haqida: opens, closes, leaves.',
  sound: 'Ikki narsani alohida eşiting: soat va platform dan keyingi son.',
  contrast: 'Xabarni sözma-söz öqimang: nima böldi va Aziz nima qilişi kerak?',
})
const route = (no: string, said: string, options: string[], key: number, why: string) => passItem(no, 'case', 'Yölovçini tinglang. Buvingizga qanday aytasiz?', options, key, why, said)
const notice = (no: string, uz: string, options: string[], key: number, why: string) => passItem(no, 'name', `E’lon özbekça: «${uz}» Danielga qanday aytasiz?`, options, key, why)
const TRAIN: Record<string, string> = { 'nine twenty': '9:20', 'ten forty': '10:40', 'seven fifteen': '7:15', 'twelve thirty': '12:30', 'six fifty': '6:50', 'four ten': '4:10' }
const SMALL = ['', 'one', 'two', 'three', 'four', 'five', 'six']
const train = (no: string, city: string, t: string, n: number, options: [string, number][]) =>
  passItem(no, 'sound', 'E’lonni tinglang. Otangizga poyezd haqida qanday aytasiz?', options.map(([x, y]) => `Soat ${x} da, ${y}-yöldan`), options.findIndex(([x, y]) => x === TRAIN[t] && y === n) + 1, `Leaves at ${t} — ${TRAIN[t]}, platform ${SMALL[n]} — ${n}-yöl.`, `The train to ${city} leaves at ${t} from platform ${SMALL[n]}.`)
const forward = (no: string, en: string, options: string[], key: number, why: string) => passItem(no, 'contrast', `Daniel yozdi: «${en}» Azizga qanday yetkazasiz?`, options, key, why)

const passOn: LetterLesson = {
  ...M4,
  id: 'a1-m4-pass-on',
  titleUz: 'E’lon va yölni yetkaziş',
  headingUz: 'Safardagi yordam',
  upper: 'Info',
  lower: 'Info',
  goalsUz: {
    case: 'Inglizça aytilgan yölni yaqinimga özbekça ayta olaman.',
    name: 'Özbekça e’lonni mehmonga inglizça ayta olaman.',
    sound: 'E’londagi vaqt va yöl raqamini yetkaza olaman.',
    contrast: 'Xabarning asosiy mazmunini döstimga ayta olaman.',
  },
  skillsUz: { case: 'Yölni yetkaziş', name: 'E’lonni inglizça aytiş', sound: 'Poyezd haqida', contrast: 'Xabar mazmuni' },
  examples: {
    case: example('Go to … — gaça boring, go past … — dan ötib boring.', 'Go past the museum and turn left.'),
    name: example('Kun bilan on: on Monday.', 'The museum is closed on Monday.'),
    sound: example('Four ten — 4:10, platform four — 4-yöl.', 'The train to Tashkent leaves at four ten from platform four.'),
    contrast: example('I’m late — u keçikyapti. Me — uni, unga.', 'Sorry, I’m late.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Kerakli ikki söz', textUz: 'Buvingiz va otangiz bilan safardasiz. E’lon uzun, ularga esa ikki narsa kerak: qaçon va qayerda. Mehmonga ham şunday qisqa aytasiz:', audioId: clip('The museum is closed on Monday.'), phraseEn: 'The museum is closed on Monday.', phraseUz: 'Muzey duşanba kuni yopiq.' },
    {
      kind: 'sounds',
      titleUz: 'To va past',
      textUz: 'Kiçik söz yölni özgartiradi.',
      noteUz: 'Go to the bridge — köprikkaça boring. Go past the bridge — köprikdan ötib keting.',
      rows: [
        { mark: 'gaça', wordEn: 'Go to the bridge and turn left.', wordUz: 'Köprikkaça borib, çapga buriling.', audioId: clip('Go to the bridge and turn left.') },
        { mark: 'ötib', wordEn: 'Go past the school and turn right.', wordUz: 'Maktabdan ötib, öngga buriling.', audioId: clip('Go past the school and turn right.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: The shop open at nine. Dökon — bitta: The shop opens at nine.',
      pointsUz: ['E’londan ikki narsani oling: soat va yöl raqami.', 'Yölda ikki qadam: qayergaça, keyin qayerga.', 'I’m ni «u» ga aylantiring: I’m late — u keçikyapti.'],
    },
  ],
  practice: [
    sample(route('w1', 'Go straight ahead and turn left at the bank.', ['Töğri yurib, bank oldida öngga buriling', 'Töğri yurib, maktab oldida çapga buriling', 'Töğri yurib, bank oldida çapga buriling'], 3, 'Straight ahead — töğri, turn left at the bank — bank oldida çapga.')),
    ask(train('w2', 'Samarkand', 'nine twenty', 3, [['9:20', 3], ['9:12', 3], ['9:20', 2]])),
    ask(notice('w3', 'Dökon soat 9 da oçiladi.', ['The shop open at nine.', 'The shop opens at nine.', 'The shop closes at nine.'], 2, 'Oçiladi — opens, soat 9 da — at nine.')),
    ask(route('w4', 'Go past the school and turn right.', ['Maktabdan ötib, öngga buriling', 'Maktabdan ötib, çapga buriling', 'Maktab içiga kiring'], 1, 'Past the school — maktabdan ötib, turn right — öngga.')),
    { kind: 'listen', id: 'compare', titleUz: 'Bitta e’londa ikki ma’lumot', textUz: 'Buxoro poyezdi 10:40 da 6-yöldan, Xiva poyezdi 7:15 da 1-yöldan jönaydi. Ikkalasini tinglang.', audioIds: ['The train to Bukhara leaves at ten forty from platform six.', 'The train to Khiva leaves at seven fifteen from platform one.'].map(clip) },
    ask(forward('w5', 'I’m late. Wait for me at the bus stop.', ['Daniel bekatda sizni kutyapti', 'Daniel keçikyapti, uni bekatda kuting', 'Daniel kelmaydi, uyga boring'], 2, 'I’m late — keçikyapman, wait for me — meni kuting.')),
    ask(train('w6', 'Fergana', 'twelve thirty', 5, [['12:13', 5], ['12:30', 9], ['12:30', 5]])),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz yetkazing', textUz: 'Daniel muzeyga bormoqçi, eşikda esa «Duşanba kuni yopiq» deb yozilgan. Buni unga inglizça, ovoz çiqarib ayting. Keyin namunani tinglang.', audioIds: [clip('The museum is closed on Monday.')] },
    ask(notice('w7', 'Muzey duşanba kuni yopiq.', ['The museum is closed on Monday.', 'The museum is open on Monday.', 'The museum is closed on Sunday.'], 1, 'Yopiq — closed, duşanba kuni — on Monday.')),
    ask(forward('w8', 'I can’t come today. See you on Friday.', ['Daniel bugun keladi, juma kuni ketadi', 'Daniel juma kuni kela olmaydi', 'Daniel bugun kela olmaydi, juma kuni körişadi'], 3, 'Can’t come today — bugun kela olmaydi, on Friday — juma kuni.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        route('t1', 'Go to the bridge and turn left.', ['Köprikkaça borib, çapga buriling', 'Köprikkaça borib, öngga buriling', 'Boğgaça borib, çapga buriling'], 1, 'To the bridge — köprikkaça, turn left — çapga.'),
        route('t1b', 'Go straight ahead and turn right at the park.', ['Töğri yurib, boğ oldida çapga buriling', 'Töğri yurib, boğ oldida öngga buriling', 'Töğri yurib, bank oldida öngga buriling'], 2, 'Turn right — öngga, at the park — boğ oldida.'),
        route('t1c', 'Go past the museum and turn left.', ['Muzeydan ötib, öngga buriling', 'Maktabdan ötib, çapga buriling', 'Muzeydan ötib, çapga buriling'], 3, 'Past the museum — muzeydan ötib, turn left — çapga.'),
      ],
    },
    {
      skill: 'name',
      items: [
        notice('t2', 'Dars soat 3 da boşlanadi.', ['The lesson start at three.', 'The lesson starts at two.', 'The lesson starts at three.'], 3, 'Boşlanadi — starts, soat 3 da — at three.'),
        notice('t2b', 'Bank soat 5 da yopiladi.', ['The bank closes at five.', 'The bank opens at five.', 'The bank close at five.'], 1, 'Yopiladi — closes, soat 5 da — at five.'),
        notice('t2c', 'Avtobus soat 8 da jönaydi.', ['The bus leave at eight.', 'The bus leaves at eight.', 'The bus leaves on eight.'], 2, 'Jönaydi — leaves, soat bilan at.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        train('t3', 'Andijan', 'six fifty', 2, [['6:15', 2], ['6:50', 2], ['6:50', 3]]),
        train('t3b', 'Bukhara', 'ten forty', 6, [['10:40', 6], ['10:14', 6], ['10:40', 7]]),
        train('t3c', 'Khiva', 'seven fifteen', 1, [['7:50', 1], ['7:15', 4], ['7:15', 1]]),
      ],
    },
    {
      skill: 'contrast',
      items: [
        forward('t4', 'I’m at the station. Where is Aziz?', ['Daniel vokzalda, sizni qidiryapti', 'Daniel uyda, sizni kutyapti', 'Daniel vokzalga kela olmaydi'], 1, 'At the station — vokzalda. Where is Aziz? — Aziz qayerda?'),
        forward('t4b', 'The lesson is at four, not at five.', ['Dars soat 5 da, 4 da emas', 'Bugun dars yöq', 'Dars soat 4 da, 5 da emas'], 3, 'At four — soat 4 da, not at five — 5 da emas.'),
        forward('t4c', 'Please bring some bread. I have some cheese.', ['Pişloq oling, non Danielda bor', 'Non oling, pişloq Danielda bor', 'Non ham, pişloq ham oling'], 2, 'Bring some bread — non olib keling. I have some cheese — menda pişloq bor.'),
      ],
    },
  ],
  recovery: [
    route('r1', 'Go to the market and turn right.', ['Bozorgaça borib, çapga buriling', 'Bozorgaça borib, öngga buriling'], 2, 'Turn right — öngga buriling.'),
    notice('r2', 'Kafe yakşanba kuni yopiq.', ['The café is closed on Sunday.', 'The café is open on Sunday.'], 1, 'Yopiq — closed, yakşanba — Sunday.'),
    train('r3', 'Tashkent', 'four ten', 4, [['10:04', 4], ['4:10', 4]]),
    forward('r4', 'I’m on the bus. Wait for me.', ['Daniel yölda, uni kuting', 'Daniel uyda, uni kutmang'], 1, 'On the bus — avtobusda, yölda. Wait for me — meni kuting.'),
  ],
}

/* ---------- 5. Yakuniy dars ---------- */

const endItem = maker('a1-ex-m4-final', {
  case: 'Leaves at dan keyin vaqt keladi: avval soat, keyin daqiqa.',
  name: 'Savolda do, does yoki is bormi? Does bölsa, fe’lga -s qöşilmaydi.',
  sound: 'Ikki qadamni ajrating: qayergaça yoki nimadan ötib, keyin çapgami yoki öngga.',
  contrast: 'Gapda I’m, can’t yoki please bormi? Söz tartibini tekşiring.',
})
const endLeaves = (no: string, what: string, t: string, options: string[]) =>
  endItem(no, 'case', 'Aeroport yoki vokzaldasiz. Qaçon jönaydi?', options, options.indexOf(DIGIT[t]!) + 1, `Leaves at ${t} — ${DIGIT[t]} da jönaydi.`, `The ${what} leaves at ${t}.`)
const endAsk = (no: string, uz: string, options: string[], key: number, why: string) => endItem(no, 'name', `Safardasiz va söramoqçisiz: «${uz}» Qaysi savol töğri?`, options, key, why)
const endRoute = (no: string, said: string, options: string[], key: number, why: string) => endItem(no, 'sound', 'Yölni tinglang. Hamrohingizga qanday aytasiz?', options, key, why, said)
const endText = (no: string, uz: string, options: string[], key: number, why: string) => endItem(no, 'contrast', `Hamrohingizga yozmoqçisiz: «${uz}» Qaysi xabar töğri?`, options, key, why)

const final: LetterLesson = {
  ...M4,
  id: 'a1-m4-final',
  titleUz: '«Joy va vaqt» yakuniy darsi',
  headingUz: 'Yakuniy dars',
  upper: 'A1',
  lower: 'A1',
  goalsUz: {
    case: 'E’londan jönaş vaqtini bir eşitişda topa olaman.',
    name: 'Yöl va vaqt haqida özim savol bera olaman.',
    sound: 'Ikki qadamli yölni hamrohimga tuşuntira olaman.',
    contrast: 'Hamrohimga qisqa va töğri xabar yoza olaman.',
  },
  skillsUz: { case: 'E’londagi vaqt', name: 'Savol beriş', sound: 'Yölni tuşuntiriş', contrast: 'Qisqa xabar' },
  examples: {
    case: example('Three twenty — 3:20.', 'The plane to Tashkent leaves at three twenty.'),
    name: example('Vaqt: What time does … ? Yöl: How do I get to … ?', 'What time does the train leave?', 'Excuse me, how do I get to the station?'),
    sound: example('Past — ötib, to — gaça.', 'Go past the school and turn right.'),
    contrast: example('Uzr + holat: Sorry, I’m late.', 'Sorry, I’m late.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Özingiz yölga çiqasiz', textUz: 'Bu safar yordamsiz: e’lonni tinglaysiz, yöl söraysiz va hamrohingizga xabar yozasiz. Erkin yozuvingiz va gapirişingiz bu yerda baholanmaydi. Boşlaymiz:', audioId: clip('What time is it?'), phraseEn: 'What time is it?', phraseUz: 'Soat neça böldi?' },
    { kind: 'summary', titleUz: 'Testdan oldin', mistakeUz: 'Savolda does bölsa, fe’l qöşimçasiz: does it leave. Darak gapda -s bor: it leaves.', pointsUz: ['Fifteen — 15, fifty — 50. Thirteen — 13, thirty — 30.', 'Left — çap, right — öng, past — ötib, to — gaça.', 'Can’t va please dan keyin fe’l özgarmaydi.'] },
  ],
  practice: [
    sample(endLeaves('w1', 'plane to Tashkent', 'three twenty', ['3:20', '3:12', '2:30'])),
    ask(endRoute('w2', 'Go past the bank and turn right.', ['Bankdan ötib, çapga', 'Bankdan ötib, öngga', 'Bozordan ötib, öngga'], 2, 'Past the bank — bankdan ötib, turn right — öngga.')),
    ask(endAsk('w3', 'Muzeyga qanday boraman?', ['How I get to the museum?', 'How am I get to the museum?', 'How do I get to the museum?'], 3, 'How + do + I + get to + joy?')),
    ask(endLeaves('w4', 'train to Fergana', 'one forty', ['1:14', '1:40', '4:10'])),
    { kind: 'listen', id: 'compare', titleUz: 'Safar boşlandi', textUz: 'Yölovçi soatni söradi, keyin Farğona poyezdi 1:40 da jönaşini eşitdi.', audioIds: ['What time is it?', 'The train to Fergana leaves at one forty.'].map(clip) },
    ask(endText('w5', 'Men vokzaldaman.', ['I’m at the station.', 'I at the station.', 'I’m the station.'], 1, 'I’m + at the station.')),
    ask(endRoute('w6', 'Go to the school and turn left.', ['Maktabdan ötib, öngga', 'Bankkaça borib, çapga', 'Maktabgaça borib, çapga'], 3, 'To the school — maktabgaça, turn left — çapga.')),
    { kind: 'recall', id: 'role-play', titleUz: 'Rolli suhbat', textUz: 'Siz sayyohsiz. Yöl sörang, uzoqmi deb aniqlaştiring, oxirida rahmat ayting. Özingizni tekşiring: Excuse me dedimmi, savol tartibi töğrimi, tuşunarli aytdimmi? Savollar namunasi:', audioIds: ['Excuse me, how do I get to the station?', 'Is it far from here?'].map(clip) },
    ask(endAsk('w7', 'Muzey soat neçada yopiladi?', ['What time does the museum closes?', 'What time does the museum close?', 'What time the museum closes?'], 2, 'Does bor, şuning uçun close qöşimçasiz.')),
    ask(endText('w8', 'Iltimos, meni kuting.', ['Please wait for me.', 'Please wait for I.', 'Please to wait for me.'], 1, 'Please + wait for + me.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        endLeaves('t1', 'train to Khiva', 'seven twenty', ['7:12', '11:20', '7:20']),
        endLeaves('t1b', 'bus to Fergana', 'six forty-five', ['6:45', '6:54', '7:45']),
        endLeaves('t1c', 'bus to Bukhara', 'ten thirty', ['10:13', '10:30', '2:30']),
      ],
    },
    {
      skill: 'name',
      items: [
        endAsk('t2', 'Avtobus soat neçada jönaydi?', ['What time does the bus leave?', 'What time do the bus leave?', 'What time does the bus leaves?'], 1, 'The bus — u: does, fe’l qöşimçasiz.'),
        endAsk('t2b', 'Yaqin atrofda dorixona bormi?', ['Is a pharmacy there near here?', 'Are there a pharmacy near here?', 'Is there a pharmacy near here?'], 3, 'Bitta narsa bormi? — Is there a …?'),
        endAsk('t2c', 'Mehmonxonaga qanday boraman?', ['How does I get to the hotel?', 'How do I get to the hotel?', 'How I do get to the hotel?'], 2, 'How + do + I + get to + the hotel?'),
      ],
    },
    {
      skill: 'sound',
      items: [
        endRoute('t3', 'Go straight ahead and turn left at the library.', ['Töğri yurib, kutubxona oldida öngga', 'Töğri yurib, kutubxona oldida çapga', 'Töğri yurib, kafe oldida çapga'], 2, 'Turn left — çapga, at the library — kutubxona oldida.'),
        endRoute('t3b', 'Go past the station and turn left.', ['Vokzaldan ötib, çapga', 'Vokzaldan ötib, öngga', 'Bekatdan ötib, çapga'], 1, 'Past the station — vokzaldan ötib, turn left — çapga.'),
        endRoute('t3c', 'Go to the market and turn right.', ['Bozorgaça borib, çapga', 'Muzeygaça borib, öngga', 'Bozorgaça borib, öngga'], 3, 'To the market — bozorgaça, turn right — öngga.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        endText('t4', 'Uzr, men avtobusdaman.', ['Sorry, I on the bus.', 'Sorry, I’m the bus on.', 'Sorry, I’m on the bus.'], 3, 'I’m + on the bus.'),
        endText('t4b', 'Bugun kela olmayman.', ['I can’t come today.', 'I can’t to come today.', 'I don’t can come today.'], 1, 'Can’t + come, to kerak emas.'),
        endText('t4c', 'Iltimos, suv olib keling.', ['Please to bring some water.', 'Please bring some water.', 'Please some water bring.'], 2, 'Please + bring + some water.'),
      ],
    },
  ],
  recovery: [
    endLeaves('r1', 'train to Tashkent', 'eight fifty', ['8:15', '8:50']),
    endAsk('r2', 'Bank qayerda?', ['Where is the bank?', 'Where the bank is?'], 1, 'Where + is + the bank?'),
    endRoute('r3', 'Turn left at the bank.', ['Bank oldida öngga', 'Bank oldida çapga'], 2, 'Left — çap, right — öng.'),
    endText('r4', 'Uzr, keçikyapman.', ['Sorry, I’m late.', 'Sorry, I late.'], 1, 'Late oldidan I’m keladi: I’m late.'),
  ],
}

export const A1_M4: readonly LetterLesson[] = [way, timetable, message, passOn, final]
