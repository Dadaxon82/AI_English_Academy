/**
 * A1.M3 «Kundalik ehtiyoj»: dökon, avtobus, dorixona, xabar yetkaziş va yakuniy dars.
 * Mexanizm `m2.ts` dagidek. Erkin yozuv va oğzaki nutq baholanmaydi.
 *
 * Dorixona darsi faqat til uçun: dori nomi va davolaş maslahati ataylab yöq.
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit özgarmaydi: natijalar şu ID lar bilan saqlanadi.
 */
import { clip } from '../a0/letters/consonants'
import { ask, maker, sample } from '../a0/letters/talk'
import type { LetterLesson } from '../a0/letters/types'
import { COMMON, example } from './m2'

const M3 = { ...COMMON, moduleUz: 'Kundalik ehtiyoj' }

/* ---------- 1. Dökonda ---------- */

const shopItem = maker('a1-ex-m3-shop', {
  case: 'Savol nima haqida: yordammi, miqdormi yoki tanlaşmi? Javob şunga mos bölsin.',
  name: 'Miqdor qolipi: son + kilo yoki bottle + of + narsa. Söraşda avval can, do yoki is keladi.',
  sound: 'Thousand sözidan oldingi sonni eşiting. -teen oxiri çöziladi, -ty oxiri qisqa aytiladi.',
  contrast: 'Donalab sanasa böladimi? Ha bölsa many, yöq bölsa much.',
})
const shopReply = (no: string, said: string, uz: string, options: string[], key: number) =>
  shopItem(no, 'case', 'Sotuvçini tinglang. Qaysi javob mos?', options, key, `${said} — ${uz} Javob: ${options[key - 1]}`, said)
const shopAsk = (no: string, uz: string, options: string[], key: number, why: string) => shopItem(no, 'name', `Sotuvçiga aytmoqçisiz: «${uz}» Qaysi gap töğri?`, options, key, why)
const TENS: Record<number, string> = { 18: 'eighteen', 25: 'twenty-five', 30: 'thirty', 42: 'forty-two', 50: 'fifty', 60: 'sixty', 70: 'seventy' }
const total = (no: string, n: number, options: number[]) =>
  shopItem(no, 'sound', 'Sotuvçini tinglang. Jami qança bölibdi?', options.map((x) => `${x} 000 söm`), options.indexOf(n) + 1, `${TENS[n]} — ${n}, thousand — ming. Demak, ${n} 000 söm.`, `That’s ${TENS[n]} thousand som.`)
const howMuch = (no: string, gap: string, options: string[], key: number, why: string) => shopItem(no, 'contrast', `Boş joyga nima mos? ___ ${gap} do you want?`, options, key, why)

const shop: LetterLesson = {
  ...M3,
  id: 'a1-m3-shop',
  titleUz: 'Dökonda xarid qiliş',
  headingUz: 'Dökonda',
  upper: '1 kg',
  lower: '1 kg',
  goalsUz: {
    case: 'Sotuvçining savoliga mos javob bera olaman.',
    name: 'Kerakli narsani miqdori bilan söray olaman.',
    sound: 'Kassada aytilgan summani eşitib tuşunaman.',
    contrast: 'How much va how many ni töğri işlata olaman.',
  },
  skillsUz: { case: 'Sotuvçiga javob', name: 'Narsa söraş', sound: 'Jami narx', contrast: 'Much yoki many' },
  examples: {
    case: example('Miqdor söralsa son ayting: Two kilos of apples, please.', 'How many apples do you want?', 'Two kilos of apples, please.'),
    name: example('Of — kilo va narsa orasida: a bottle of water.', 'Can I have a bottle of water, please?'),
    sound: example('Avval son, keyin thousand eşitiladi: seventy thousand — 70 000.', 'That’s seventy thousand som.'),
    contrast: example('Olma sanaladi: how many apples. Guruç sanalmaydi: how much rice.', 'How many apples do you want?', 'How much rice do you want?'),
  },
  book: [
    { kind: 'goal', titleUz: 'Çet eldagi dökon', textUz: 'Siz safardasiz va mehmonxona yonidagi kiçik dökonga kirdingiz. Sotuvçi faqat inglizça gaplaşadi. U şunday söraydi:', audioId: clip('Can I help you?'), phraseEn: 'Can I help you?', phraseUz: 'Yordam beraymi?' },
    {
      kind: 'sounds',
      titleUz: 'Xarid gaplari',
      textUz: 'Siz aytadigan uçta gap. Har birini tinglang.',
      noteUz: 'Please gap oxirida keladi va iltimosni xuşmuomala qiladi.',
      rows: [
        { mark: 'miqdor', wordEn: 'Two kilos of apples, please.', wordUz: 'Ikki kilo olma bering, iltimos.', audioId: clip('Two kilos of apples, please.') },
        { mark: 'narx', wordEn: 'How much is this?', wordUz: 'Bu qança turadi?', audioId: clip('How much is this?') },
        { mark: 'tamom', wordEn: 'No, that’s all, thanks.', wordUz: 'Yöq, şuning özi, rahmat.', audioId: clip('No, that’s all, thanks.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: two kilo apples. Ikkitadan boşlab kilos, keyin esa of keladi: two kilos of apples.',
      pointsUz: ['Söraş: Can I have …, please? Yoki: Do you have any …?', 'Sanaladigan narsa: how many eggs. Sanalmaydigan: how much rice.', 'Anything else? — Yana nimadir kerakmi? Javob: No, that’s all, thanks.'],
    },
  ],
  practice: [
    sample(shopReply('w1', 'Can I help you?', 'Yordam beraymi?', ['Yes, please. I need some rice.', 'I’m fine, thanks.', 'It’s ten o’clock.'], 1)),
    ask(total('w2', 25, [20, 25, 45])),
    ask(shopAsk('w3', 'Ikki kilo olma, iltimos.', ['Two kilo apples, please.', 'Two apples of kilos, please.', 'Two kilos of apples, please.'], 3, 'Ikkita — kilos, keyin of va narsa: two kilos of apples.')),
    ask(shopReply('w4', 'How many apples do you want?', 'Neçta olma kerak?', ['They’re red.', 'Six, please.', 'Yes, please.'], 2)),
    { kind: 'listen', id: 'compare', titleUz: 'Dökondagi suhbat', textUz: 'Xaridor olma söradi, keyin boşqa narsa kerak emasligini aytdi. Jami 18 ming söm böldi.', audioIds: ['Two kilos of apples, please.', 'Anything else?', 'No, that’s all, thanks.', 'That’s eighteen thousand som.'].map(clip) },
    ask(howMuch('w5', 'eggs', ['How much', 'How many', 'How old'], 2, 'Tuxum donalab sanaladi: how many eggs.')),
    ask(total('w6', 30, [30, 13, 3])),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz sörang', textUz: 'Sotuvçidan bir şişa suv sörang, keyin narxini bilib oling. Ovoz çiqarib ayting, söng namunani tinglang.', audioIds: ['Can I have a bottle of water, please?', 'How much is this?'].map(clip) },
    ask(shopAsk('w7', 'Sizda non bormi?', ['Do you have any bread?', 'Are you have any bread?', 'You any bread have?'], 1, 'Have bilan savol do bilan boşlanadi: Do you have any …?')),
    ask(howMuch('w8', 'water', ['How many', 'How long', 'How much'], 3, 'Suv donalab sanalmaydi: how much water.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        shopReply('t1', 'Anything else?', 'Yana nimadir kerakmi?', ['Yes, it is.', 'No, that’s all, thanks.', 'It’s six thousand som.'], 2),
        shopReply('t1b', 'Do you want a bag?', 'Paket kerakmi?', ['No, thank you.', 'No, it isn’t.', 'It’s Monday.'], 1),
        shopReply('t1c', 'Which one do you want?', 'Qaysi birini olasiz?', ['Yes, I do.', 'I’m from Tashkent.', 'The small one, please.'], 3),
      ],
    },
    {
      skill: 'name',
      items: [
        shopAsk('t2', 'Bir kilo guruç, iltimos.', ['One kilo of rice, please.', 'One kilo rice of, please.', 'One of rice kilo, please.'], 1, 'One kilo + of + rice.'),
        shopAsk('t2b', 'Bu qança turadi?', ['How many is this?', 'How much this is?', 'How much is this?'], 3, 'Narx — how much, keyin is va this.'),
        shopAsk('t2c', 'Bir şişa suv bera olasizmi?', ['I can have a bottle water, please?', 'Can I have a bottle of water, please?', 'Can I have a water of bottle, please?'], 2, 'Can I have + a bottle of water?'),
      ],
    },
    { skill: 'sound', items: [total('t3', 50, [15, 50, 5]), total('t3b', 42, [42, 24, 40]), total('t3c', 18, [80, 8, 18])] },
    {
      skill: 'contrast',
      items: [
        howMuch('t4', 'tomatoes', ['How much', 'How old', 'How many'], 3, 'Pomidor donalab sanaladi: how many tomatoes.'),
        howMuch('t4b', 'rice', ['How much', 'How many', 'How old'], 1, 'Guruç donalab sanalmaydi: how much rice.'),
        howMuch('t4c', 'bananas', ['How long', 'How many', 'How much'], 2, 'Banan donalab sanaladi: how many bananas.'),
      ],
    },
  ],
  recovery: [
    shopReply('r1', 'Here you are.', 'Marhamat, oling.', ['Thank you.', 'Yes, I am.'], 1),
    shopAsk('r2', 'Sizda sut bormi?', ['Are you have any milk?', 'Do you have any milk?'], 2, 'Have bilan do keladi.'),
    total('r3', 60, [60, 16]),
    howMuch('r4', 'bottles', ['How much', 'How many'], 2, 'Şişalar sanaladi: how many bottles.'),
  ],
}

/* ---------- 2. Avtobusda ---------- */

const busItem = maker('a1-ex-m3-bus', {
  case: 'Number sözidan keyingi sonni eşiting. -teen oxiri çöziladi, -ty oxiri qisqa aytiladi.',
  name: 'This bus — u, şuning uçun does. Joy va vaqt esa is bilan söraladi.',
  sound: 'Get off at … — tuşiş joyi. At dan keyingi sözni eşiting.',
  contrast: 'Siz söramoqçimisiz, rahmat aytmoqçimisiz yoki javob bermoqçimisiz? Vaziyatdan kelib çiqing.',
})
const BUS: Record<number, string> = { 12: 'twelve', 15: 'fifteen', 17: 'seventeen', 19: 'nineteen', 30: 'thirty', 40: 'forty', 65: 'sixty-five' }
const busNo = (no: string, n: number, options: number[]) =>
  busItem(no, 'case', 'Yölovçi maslahat beryapti. Neçançi avtobusga çiqasiz?', options.map((x) => `${x}-avtobus`), options.indexOf(n) + 1, `Number ${BUS[n]} — ${n}-raqam.`, `Take bus number ${BUS[n]}.`)
const busAsk = (no: string, uz: string, options: string[], key: number, why: string) => busItem(no, 'name', `Bekatda söramoqçisiz: «${uz}» Qaysi savol töğri?`, options, key, why)
const getOff = (no: string, said: string, options: string[], key: number, why: string) => busItem(no, 'sound', 'Haydovçini tinglang. Qayerda tuşasiz?', options, key, why, said)
const busSay = (no: string, uz: string, options: string[], key: number, why: string) => busItem(no, 'contrast', `${uz} Nima deysiz?`, options, key, why)

const bus: LetterLesson = {
  ...M3,
  id: 'a1-m3-bus',
  titleUz: 'Avtobusda yöl söraş',
  headingUz: 'Bekatda',
  upper: 'Bus',
  lower: 'Bus',
  goalsUz: {
    case: 'Avtobus raqamini eşitib tuşunaman.',
    name: 'Avtobus, bekat va çipta haqida savol bera olaman.',
    sound: 'Qayerda tuşişim kerakligini eşitib tuşunaman.',
    contrast: 'Avtobusdagi oddiy vaziyatda mos ibora ayta olaman.',
  },
  skillsUz: { case: 'Avtobus raqami', name: 'Savol beriş', sound: 'Tuşiş joyi', contrast: 'Vaziyatga mos ibora' },
  examples: {
    case: example('Seventeen — 17, seventy — 70: birida -teen, birida -ty.', 'Take bus number seventeen.'),
    name: example('Does bor, şuning uçun go qöşimçasiz.', 'Does this bus go to the market?'),
    sound: example('Get off — tuşmoq. Hospital — kasalxona.', 'Get off at the hospital.'),
    contrast: example('Joy boşligini bilmoqçi bölsangiz:', 'Is this seat free?'),
  },
  book: [
    { kind: 'goal', titleUz: 'Notaniş şaharda', textUz: 'Siz bozorga bormoqçisiz, lekin qaysi avtobus kerakligini bilmaysiz. Bekatda turgan ayoldan söraysiz:', audioId: clip('Does this bus go to the market?'), phraseEn: 'Does this bus go to the market?', phraseUz: 'Bu avtobus bozorga boradimi?' },
    {
      kind: 'sounds',
      titleUz: 'Tuşiş joyi',
      textUz: 'Haydovçi get off desa, u tuşiş joyini aytadi.',
      noteUz: 'Get on — avtobusga çiqmoq, get off — avtobusdan tuşmoq.',
      rows: [
        { mark: 'keyingi', wordEn: 'Get off at the next stop.', wordUz: 'Keyingi bekatda tuşing.', audioId: clip('Get off at the next stop.') },
        { mark: 'uçinçi', wordEn: 'Get off at the third stop.', wordUz: 'Uçinçi bekatda tuşing.', audioId: clip('Get off at the third stop.') },
        { mark: 'oxirgi', wordEn: 'Get off at the last stop.', wordUz: 'Oxirgi bekatda tuşing.', audioId: clip('Get off at the last stop.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: Do this bus go …? This bus — bitta, şuning uçun does: Does this bus go to the market?',
      pointsUz: ['13 va 30: thirteen oxiri çöziladi, thirty oxiri qisqa.', 'Birovdan söraşdan oldin: Excuse me.', 'Thank you ga javob: You’re welcome.'],
    },
  ],
  practice: [
    sample(busNo('w1', 12, [12, 20, 2])),
    ask(getOff('w2', 'Get off at the next stop.', ['Oxirgi bekatda', 'Keyingi bekatda', 'Ikkinçi bekatda'], 2, 'Next — keyingi. Oxirgi — last.')),
    ask(busAsk('w3', 'Bu avtobus bozorga boradimi?', ['Do this bus go to the market?', 'Is this bus go to the market?', 'Does this bus go to the market?'], 3, 'This bus + go: savol does bilan boşlanadi.')),
    ask(busNo('w4', 40, [14, 40, 4])),
    { kind: 'listen', id: 'compare', titleUz: 'Bekatdagi suhbat', textUz: 'Ayol qaysi avtobus borişini söradi. Unga 30-avtobusga çiqib, bozorda tuşiş kerakligini aytişdi.', audioIds: ['Does this bus go to the market?', 'Take bus number thirty.', 'Get off at the market.'].map(clip) },
    ask(busSay('w5', 'Yölovçining yonida joy bor. Boşmi yöqmi, bilmoqçisiz.', ['Is this seat free?', 'You’re welcome.', 'See you tomorrow.'], 1, 'Is this seat free? — Bu joy boşmi?')),
    ask(getOff('w6', 'Get off at the hospital.', ['Vokzalda', 'Maktabda', 'Kasalxonada'], 3, 'Hospital — kasalxona. Vokzal — station, maktab — school.')),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz sörang', textUz: 'Ikki savolni ovoz çiqarib bering: bu avtobus bozorga boradimi va keyingi avtobus qaçon? Keyin namunani tinglang.', audioIds: ['Does this bus go to the market?', 'When is the next bus?'].map(clip) },
    ask(busAsk('w7', 'Keyingi avtobus qaçon?', ['When is the next bus?', 'When the next bus is?', 'When are the next bus?'], 1, 'When + is + the next bus?')),
    ask(busSay('w8', 'Siz tuşmoqçisiz, lekin eşik oldida odam turibdi.', ['You’re welcome.', 'Excuse me, please.', 'Nice to meet you.'], 2, 'Excuse me, please — uzr, ötib olay. Yöl söraganda şunday deyiladi.')),
  ],
  test: [
    { skill: 'case', items: [busNo('t1', 15, [50, 5, 15]), busNo('t1b', 19, [19, 90, 9]), busNo('t1c', 65, [56, 65, 16])] },
    {
      skill: 'name',
      items: [
        busAsk('t2', 'Çipta qança turadi?', ['How much a ticket is?', 'How much is a ticket?', 'How many is a ticket?'], 2, 'Narx: How much + is + a ticket?'),
        busAsk('t2b', 'Avtobus bekati qayerda?', ['Where is the bus stop?', 'Where the bus stop is?', 'Where are the bus stop?'], 1, 'Where + is + the bus stop?'),
        busAsk('t2c', 'Qaysi avtobus vokzalga boradi?', ['Which bus go to the station?', 'Which bus is go to the station?', 'Which bus goes to the station?'], 3, 'Which bus — ega, bitta avtobus, fe’l -s oladi: goes.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        getOff('t3', 'Get off at the last stop.', ['Oxirgi bekatda', 'Keyingi bekatda', 'Uçinçi bekatda'], 1, 'Last — oxirgi. Keyingi — next.'),
        getOff('t3b', 'Get off at the museum.', ['Bozorda', 'Kutubxonada', 'Muzeyda'], 3, 'Museum — muzey. Bozor — market.'),
        getOff('t3c', 'Get off at the third stop.', ['Ikkinçi bekatda', 'Uçinçi bekatda', 'Birinçi bekatda'], 2, 'Third — uçinçi, second — ikkinçi, first — birinçi.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        busSay('t4', 'Keksa otaxonga joy bermoqçisiz.', ['Is this seat free?', 'Please, sit here.', 'How much is a ticket?'], 2, 'Please, sit here — marhamat, şu yerga ötiring.'),
        busSay('t4b', 'Sizga «Thank you very much» deyişdi.', ['Excuse me.', 'Yes, please.', 'You’re welcome.'], 3, 'You’re welcome — arzimaydi.'),
        busSay('t4c', 'Xaritani tuşunmadingiz, yölovçidan yordam söramoqçisiz.', ['Can you help me, please?', 'You can help me.', 'Can I help you?'], 1, 'Can you help me? — Menga yordam bera olasizmi? Can I help you? esa özingiz yordam taklif qilganda aytiladi.'),
      ],
    },
  ],
  recovery: [
    busNo('r1', 17, [70, 17]),
    busAsk('r2', 'Bu avtobus parkka boradimi?', ['Does this bus go to the park?', 'Do this bus go to the park?'], 1, 'This bus — bitta: does.'),
    getOff('r3', 'Get off at the market.', ['Muzeyda', 'Bozorda'], 2, 'Market — bozor, museum — muzey.'),
    busSay('r4', 'Sizga joy berişdi.', ['Thank you very much.', 'You’re welcome.'], 1, 'Sizga yaxşilik qilişdi, siz rahmat aytasiz.'),
  ],
}

/* ---------- 3. Dorixonada ---------- */

const pharmItem = maker('a1-ex-m3-pharmacy', {
  case: 'Ikki sonni ajrating: neçta tabletka va kuniga neça marta. Once — bir, twice — ikki marta.',
  name: 'Kasallik belgisi have bilan aytiladi, am bilan emas: I have a …',
  sound: 'Avval kim: son, daughter, mother. Keyin nima bölgani: has a …',
  contrast: 'Asosiy sözni toping: before — oldin, after — keyin, only — faqat, not — mumkin emas.',
})
const take = (no: string, said: string, options: string[], key: number, why: string) => pharmItem(no, 'case', 'Dorixonaçini tinglang. Qanday içiş kerak?', options, key, why, said)
const sick = (no: string, uz: string, options: string[], key: number, why: string) => pharmItem(no, 'name', `Dorixonaçiga aytmoqçisiz: «${uz}» Qaysi gap töğri?`, options, key, why)
const who = (no: string, said: string, options: string[], key: number, why: string) => pharmItem(no, 'sound', 'Navbatdagi kişini tinglang. Kimga nima bölgan?', options, key, why, said)
const label = (no: string, en: string, options: string[], key: number, why: string) => pharmItem(no, 'contrast', `Quti ustida yozilgan: «${en}». Bu nima degani?`, options, key, why)

const pharmacy: LetterLesson = {
  ...M3,
  id: 'a1-m3-pharmacy',
  titleUz: 'Dorixonada',
  headingUz: 'Dorixona',
  upper: 'Dori',
  lower: 'Dori',
  goalsUz: {
    case: 'Dori qança va qaçon içilişini eşitib tuşunaman.',
    name: 'Nima oğriyotganini inglizça ayta olaman.',
    sound: 'Kimga nima bölganini eşitib tuşunaman.',
    contrast: 'Dori qutisidagi qisqa yozuvni tuşunaman.',
  },
  skillsUz: { case: 'Qanday içiş', name: 'Şikoyatni aytiş', sound: 'Kimga nima bölgan', contrast: 'Qutidagi yozuv' },
  examples: {
    case: example('One tablet — bitta tabletka, twice a day — kuniga ikki marta.', 'Take one tablet twice a day.'),
    name: example('I have + a + kasallik belgisi.', 'I have a headache.', 'I have a sore throat.'),
    sound: example('My wife — ayolim, a cough — yötal.', 'My wife has a cough.'),
    contrast: example('Before food — ovqatdan oldin, after food — ovqatdan keyin.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Safarda boşingiz oğridi', textUz: 'Siz dorixonaga kirdingiz. Nima bölganini aytasiz va dorini qanday içişni tinglaysiz. Bu dars faqat til uçun: haqiqiy dorini şifokor aytganidek içing.', audioId: clip('I have a headache.'), phraseEn: 'I have a headache.', phraseUz: 'Boşim oğriyapti.' },
    {
      kind: 'sounds',
      titleUz: 'Kuniga neça marta',
      textUz: 'Har gapda ikki son bor: neçta va neça marta.',
      noteUz: 'Bir marta — once, ikki marta — twice, uçdan boşlab three times, four times.',
      rows: [
        { mark: '2 × 1', wordEn: 'Take two tablets once a day.', wordUz: 'Kuniga bir marta ikkitadan içing.', audioId: clip('Take two tablets once a day.') },
        { mark: '1 × 2', wordEn: 'Take one tablet twice a day.', wordUz: 'Kuniga ikki marta bittadan içing.', audioId: clip('Take one tablet twice a day.') },
        { mark: '1 × 3', wordEn: 'Take one tablet three times a day.', wordUz: 'Kuniga uç marta bittadan içing.', audioId: clip('Take one tablet three times a day.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: I am a headache. Belgi have bilan aytiladi: I have a headache.',
      pointsUz: ['Özingiz haqingizda I have, boşqa odam haqida he has yoki she has.', 'A cough — yötal, a fever — isitma, a sore throat — tomoq oğriği.', 'Tuşunmasangiz, qayta sörang: Can you say that again, please?'],
    },
  ],
  practice: [
    sample(take('w1', 'Take one tablet after breakfast.', ['Nonuştadan oldin 1 ta', 'Nonuştadan keyin 1 ta', 'Nonuştadan keyin 2 ta'], 2, 'One tablet — 1 ta, after breakfast — nonuştadan keyin.')),
    ask(who('w2', 'My son has a cough.', ['Öğlida yötal bor', 'Qizida yötal bor', 'Öğlining boşi oğriyapti'], 1, 'My son — öğlim, a cough — yötal.')),
    ask(sick('w3', 'Boşim oğriyapti.', ['I am a headache.', 'I has a headache.', 'I have a headache.'], 3, 'I + have + a headache.')),
    ask(take('w4', 'Take two tablets before lunch.', ['Tuşlikdan oldin 2 ta', 'Tuşlikdan keyin 2 ta', 'Tuşlikdan oldin 1 ta'], 1, 'Two tablets — 2 ta, before lunch — tuşlikdan oldin.')),
    { kind: 'listen', id: 'compare', titleUz: 'Dorixonadagi suhbat', textUz: 'Xaridor yötali borligini aytdi, dorixonaçi dorini qanday içişni tuşuntirdi.', audioIds: ['I have a cough.', 'Take one tablet three times a day.'].map(clip) },
    ask(label('w5', 'After food', ['Ovqatdan oldin', 'Ovqat örniga', 'Ovqatdan keyin'], 3, 'After — keyin. Oldin — before.')),
    ask(who('w6', 'My daughter has a fever.', ['Ayolining isitmasi bor', 'Qizining isitmasi bor', 'Qizining tişi oğriyapti'], 2, 'My daughter — qizim, a fever — isitma.')),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz ayting', textUz: 'Dorixonaçiga ikki gap ayting: tomoğingiz oğriyapti va sizda yötal bor. Keyin namunani tinglang.', audioIds: ['I have a sore throat.', 'I have a cough.'].map(clip) },
    ask(sick('w7', 'Öğlimda yötal bor.', ['My son have a cough.', 'My son has a cough.', 'My son is a cough.'], 2, 'My son — u, şuning uçun has.')),
    ask(label('w8', 'For adults only', ['Faqat kattalar uçun', 'Faqat bolalar uçun', 'Hamma uçun'], 1, 'Adults — kattalar, only — faqat.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        take('t1', 'Take one tablet twice a day.', ['Kuniga 1 marta 2 ta', 'Kuniga 3 marta 1 ta', 'Kuniga 2 marta 1 ta'], 3, 'One tablet — 1 ta, twice a day — kuniga 2 marta.'),
        take('t1b', 'Take two tablets once a day.', ['Kuniga 1 marta 2 ta', 'Kuniga 2 marta 1 ta', 'Kuniga 2 marta 2 ta'], 1, 'Two tablets — 2 ta, once a day — kuniga 1 marta.'),
        take('t1c', 'Take one tablet three times a day.', ['Kuniga 1 marta 3 ta', 'Kuniga 3 marta 1 ta', 'Kuniga 3 marta 3 ta'], 2, 'One tablet — 1 ta, three times a day — kuniga 3 marta.'),
      ],
    },
    {
      skill: 'name',
      items: [
        sick('t2', 'Tomoğim oğriyapti.', ['I have a sore throat.', 'I am a sore throat.', 'I has a sore throat.'], 1, 'I + have + a sore throat.'),
        sick('t2b', 'Qizimning isitmasi bor.', ['My daughter have a fever.', 'My daughter is a fever.', 'My daughter has a fever.'], 3, 'My daughter — u, şuning uçun has.'),
        sick('t2c', 'Menda yötal bor.', ['I has a cough.', 'I have a cough.', 'I am a cough.'], 2, 'I + have + a cough.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        who('t3', 'My mother has a headache.', ['Otasining boşi oğriyapti', 'Onasining boşi oğriyapti', 'Onasida yötal bor'], 2, 'My mother — onam, a headache — boş oğriği.'),
        who('t3b', 'My brother has a sore throat.', ['Ukasining tişi oğriyapti', 'Otasining tomoği oğriyapti', 'Ukasining tomoği oğriyapti'], 3, 'My brother — ukam, a sore throat — tomoq oğriği.'),
        who('t3c', 'My father has a toothache.', ['Otasining tişi oğriyapti', 'Onasining tişi oğriyapti', 'Otasining boşi oğriyapti'], 1, 'My father — otam, a toothache — tiş oğriği.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        label('t4', 'Do not take with milk', ['Sut bilan içing', 'Sut bilan içmang', 'Sutdan keyin içing'], 2, 'Do not take — içmang, with milk — sut bilan.'),
        label('t4b', 'Keep in the fridge', ['Muzlatgiçda saqlang', 'Quyoşda saqlang', 'Muzlatgiçda saqlamang'], 1, 'Keep — saqlang, fridge — muzlatgiç.'),
        label('t4c', 'For children over six', ['Olti yoşgaça bolalar uçun', 'Olti nafar bola uçun', 'Olti yoşdan katta bolalar uçun'], 3, 'Over six — oltidan katta.'),
      ],
    },
  ],
  recovery: [
    take('r1', 'Take one tablet at night.', ['Keçasi 1 ta', 'Ertalab 1 ta'], 1, 'At night — keçasi.'),
    sick('r2', 'Onamning boşi oğriyapti.', ['My mother have a headache.', 'My mother has a headache.'], 2, 'My mother — u: has.'),
    who('r3', 'My wife has a cough.', ['Ayolida yötal bor', 'Onasida yötal bor'], 1, 'My wife — ayolim.'),
    label('r4', 'Before food', ['Ovqatdan keyin', 'Ovqatdan oldin'], 2, 'Before — oldin, after — keyin.'),
  ],
}

/* ---------- 4. Yetkaziş ---------- */

const passItem = maker('a1-ex-m3-pass', {
  case: 'Röyxatda ikki narsa bor. Har birining miqdorini alohida eşiting.',
  name: 'Ikki narsani va sonni tekşiring. Boşqa odam haqida gapirganda needs yoki has keladi.',
  sound: 'Ikki narsani alohida eşiting: avtobus raqami va tuşiş joyi.',
  contrast: 'Kim va nima bölgan: ikkalasi ham özbekça gapdagidek bölsin.',
})
const list = (no: string, said: string, options: string[], key: number, why: string) => passItem(no, 'case', 'Daniel telefonda aytyapti. Bozordagi Azizga qanday yetkazasiz?', options, key, why, said)
const order = (no: string, whoUz: string, uz: string, options: string[], key: number, why: string) => passItem(no, 'name', `${whoUz} yozdi: «${uz}» Sotuvçiga qanday aytasiz?`, options, key, why)
const route = (no: string, said: string, options: string[], key: number, why: string) => passItem(no, 'sound', 'Yölni tinglang. Buvingizga qanday aytasiz?', options, key, why, said)
const health = (no: string, uz: string, options: string[], key: number, why: string) => passItem(no, 'contrast', `Buvingiz dedi: «${uz}» Dorixonaçiga qanday aytasiz?`, options, key, why)

const passOn: LetterLesson = {
  ...M3,
  id: 'a1-m3-pass-on',
  titleUz: 'Yaqinlar uçun gapiriş',
  headingUz: 'Örtada turib',
  upper: '2 til',
  lower: '2 til',
  goalsUz: {
    case: 'Inglizça xarid röyxatini özbekça yetkaza olaman.',
    name: 'Yaqinimga kerak narsani sotuvçiga ayta olaman.',
    sound: 'Inglizça aytilgan yölni özbekça tuşuntira olaman.',
    contrast: 'Yaqinimga nima bölganini dorixonaçiga ayta olaman.',
  },
  skillsUz: { case: 'Xarid röyxati', name: 'Sotuvçiga aytiş', sound: 'Yölni tuşuntiriş', contrast: 'Dorixonaçiga aytiş' },
  examples: {
    case: example('I need … — menga … kerak.', 'I need a kilo of rice and some tea.'),
    name: example('Ayol haqida: She needs …', 'She needs a kilo of tomatoes and six eggs.'),
    sound: example('Twelve — avtobus raqami, hospital — tuşiş joyi.', 'Take bus number twelve and get off at the hospital.'),
    contrast: example('Mening buvim — my grandmother.', 'My grandmother has a headache.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Siz tarjimonsiz', textUz: 'Oilangiz safarda. Buvingiz inglizça bilmaydi, sotuvçi va haydovçi esa özbekça. Siz ikki tomonga yetkazasiz. Dorixonada şunday deysiz:', audioId: clip('My grandmother has a headache.'), phraseEn: 'My grandmother has a headache.', phraseUz: 'Buvimning boşi oğriyapti.' },
    {
      kind: 'sounds',
      titleUz: 'I dan she ga',
      textUz: 'Birinçi gapni odam özi aytadi, ikkinçisida siz u haqida gapirasiz.',
      noteUz: 'Özi aytsa: I need, I have. Siz u haqida aytsangiz: she needs, she has.',
      rows: [
        { mark: 'özi', wordEn: 'I need some bread and six eggs.', wordUz: 'Menga non va oltita tuxum kerak.', audioId: clip('I need some bread and six eggs.') },
        { mark: 'siz', wordEn: 'She needs a kilo of tomatoes and six eggs.', wordUz: 'Unga bir kilo pomidor va oltita tuxum kerak.', audioId: clip('She needs a kilo of tomatoes and six eggs.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: My grandmother have a headache. Boşqa odam haqida: My grandmother has a headache.',
      pointsUz: ['Xaridda ikki narsa: nima va qança.', 'Yölda ikki narsa: neçançi avtobus va qayerda tuşiş.', 'Hammasini tarjima qilmang, muhimini yetkazing.'],
    },
  ],
  practice: [
    sample(list('w1', 'I need two kilos of potatoes and some milk.', ['2 kilo kartoşka va sut oling', '2 kilo pomidor va sut oling', '3 kilo kartoşka va sut oling'], 1, 'Two kilos of potatoes — 2 kilo kartoşka, milk — sut.')),
    ask(route('w2', 'Take bus number twelve and get off at the hospital.', ['20-avtobusga çiqib, kasalxonada tuşing', '12-avtobusga çiqib, kasalxonada tuşing', '12-avtobusga çiqib, vokzalda tuşing'], 2, 'Twelve — 12, hospital — kasalxona.')),
    ask(order('w3', 'Onangiz', 'Bir kilo pomidor va oltita tuxum kerak.', ['She needs a kilo of potatoes and six eggs.', 'She need a kilo of tomatoes and ten eggs.', 'She needs a kilo of tomatoes and six eggs.'], 3, 'Pomidor — tomatoes, oltita — six. She bilan needs.')),
    ask(list('w4', 'I need some bread and six eggs.', ['Non va 6 ta tuxum oling', 'Non va 7 ta tuxum oling', 'Guruç va 6 ta tuxum oling'], 1, 'Bread — non, six eggs — 6 ta tuxum.')),
    { kind: 'listen', id: 'compare', titleUz: 'Ikki kişi bir narsani aytadi', textUz: 'Daniel özi haqida gapirdi, siz esa buvingiz haqida. Have va has farqiga quloq soling.', audioIds: ['I have a headache.', 'My grandmother has a headache.'].map(clip) },
    ask(health('w5', 'Boşim oğriyapti.', ['My grandmother has a headache.', 'My grandmother has a cough.', 'My grandmother have a headache.'], 1, 'Boş oğriği — a headache, buvi — she: has.')),
    ask(route('w6', 'Take bus number nine and get off at the second stop.', ['9-avtobusga çiqib, uçinçi bekatda tuşing', '5-avtobusga çiqib, ikkinçi bekatda tuşing', '9-avtobusga çiqib, ikkinçi bekatda tuşing'], 3, 'Nine — 9, second — ikkinçi.')),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz yetkazing', textUz: 'Onangiz yozdi: «Bir kilo pomidor va oltita tuxum kerak.» Buni sotuvçiga inglizça, ovoz çiqarib ayting. Keyin namunani tinglang.', audioIds: [clip('She needs a kilo of tomatoes and six eggs.')] },
    ask(order('w7', 'Otangiz', 'Ikki şişa suv va non kerak.', ['He needs two bottles of milk and some bread.', 'He needs two bottles of water and some bread.', 'He needs a bottle of water and some bread.'], 2, 'Ikki şişa suv — two bottles of water, non — bread.')),
    ask(health('w8', 'Tomoğim oğriyapti.', ['My grandmother is a sore throat.', 'My grandmother has a toothache.', 'My grandmother has a sore throat.'], 3, 'Tomoq oğriği — a sore throat. Toothache — tiş oğriği.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        list('t1', 'I need a kilo of rice and some tea.', ['1 kilo guruç va qahva oling', '1 kilo guruç va çoy oling', '2 kilo guruç va çoy oling'], 2, 'A kilo of rice — 1 kilo guruç, tea — çoy.'),
        list('t1b', 'I need three lemons and a bottle of water.', ['3 ta limon va 1 şişa suv oling', '2 ta limon va 1 şişa suv oling', '3 ta limon va 1 şişa sut oling'], 1, 'Three lemons — 3 ta limon, a bottle of water — 1 şişa suv.'),
        list('t1c', 'I need some cheese and two bottles of juice.', ['Pişloq va 1 şişa şarbat oling', 'Saryoğ va 2 şişa şarbat oling', 'Pişloq va 2 şişa şarbat oling'], 3, 'Cheese — pişloq, two bottles of juice — 2 şişa şarbat. Saryoğ — butter.'),
      ],
    },
    {
      skill: 'name',
      items: [
        order('t2', 'Onangiz', 'Yarim kilo pişloq va non kerak.', ['She needs half a kilo of cheese and some bread.', 'She needs a kilo of cheese and some bread.', 'She needs half a kilo of butter and some bread.'], 1, 'Yarim kilo — half a kilo, pişloq — cheese.'),
        order('t2b', 'Otangiz', 'Uçta limon va çoy kerak.', ['He needs two lemons and some tea.', 'He needs three lemons and some coffee.', 'He needs three lemons and some tea.'], 3, 'Uçta — three, çoy — tea.'),
        order('t2c', 'Onangiz', 'Ikki kilo kartoşka va sut kerak.', ['She needs two kilos of tomatoes and some milk.', 'She needs two kilos of potatoes and some milk.', 'She needs two kilos of potatoes and some juice.'], 2, 'Kartoşka — potatoes, sut — milk.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        route('t3', 'Take bus number forty and get off at the library.', ['14-avtobusga çiqib, kutubxonada tuşing', '40-avtobusga çiqib, kutubxonada tuşing', '40-avtobusga çiqib, bozorda tuşing'], 2, 'Forty — 40, library — kutubxona.'),
        route('t3b', 'Take bus number sixteen and get off at the park.', ['16-avtobusga çiqib, boğda tuşing', '60-avtobusga çiqib, boğda tuşing', '16-avtobusga çiqib, maktabda tuşing'], 1, 'Sixteen — 16, park — boğ.'),
        route('t3c', 'Take bus number five and get off at the last stop.', ['5-avtobusga çiqib, keyingi bekatda tuşing', '9-avtobusga çiqib, oxirgi bekatda tuşing', '5-avtobusga çiqib, oxirgi bekatda tuşing'], 3, 'Five — 5, last — oxirgi.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        health('t4', 'Menda yötal bor.', ['My grandmother has a fever.', 'My grandmother have a cough.', 'My grandmother has a cough.'], 3, 'Yötal — a cough, buvi — she: has.'),
        health('t4b', 'Tişim oğriyapti.', ['My grandmother has a toothache.', 'My grandmother has a headache.', 'My grandmother is a toothache.'], 1, 'Tiş oğriği — a toothache. Headache — boş oğriği.'),
        health('t4c', 'Isitmam bor.', ['My grandmother has a cough.', 'My grandmother has a fever.', 'My grandmother have a fever.'], 2, 'Isitma — a fever, buvi — she: has.'),
      ],
    },
  ],
  recovery: [
    list('r1', 'I need some butter.', ['Saryoğ oling', 'Pişloq oling'], 1, 'Butter — saryoğ, cheese — pişloq.'),
    order('r2', 'Otangiz', 'Oltita tuxum kerak.', ['He needs seven eggs.', 'He needs six eggs.'], 2, 'Oltita — six, yettita — seven.'),
    route('r3', 'Take bus number eight and get off at the school.', ['8-avtobusga çiqib, maktabda tuşing', '18-avtobusga çiqib, maktabda tuşing'], 1, 'Eight — 8. 18 — eighteen.'),
    health('r4', 'Boşim oğriyapti.', ['My grandmother have a headache.', 'My grandmother has a headache.'], 2, 'Buvi — she: has.'),
  ],
}

/* ---------- 5. Yakuniy dars ---------- */

const endItem = maker('a1-ex-m3-final', {
  case: 'Savolning asosiy sözini toping: bag — paket, tickets — çipta, how much — qança.',
  name: 'Avval vaziyatni aniqlang: dökonmi, bekatmi yoki dorixona? Keyin söz tartibini tekşiring.',
  sound: 'Ikki narsani alohida eşiting: avtobus raqami va tuşiş joyi.',
  contrast: 'Tabletka soni va içiş vaqti: before — oldin, after — keyin, twice — ikki marta.',
})
const endReply = (no: string, said: string, uz: string, options: string[], key: number) =>
  endItem(no, 'case', 'Sizdan sörayaptilar. Qaysi javob mos?', options, key, `${said} — ${uz} Javob: ${options[key - 1]}`, said)
const endSay = (no: string, place: string, uz: string, options: string[], key: number, why: string) => endItem(no, 'name', `${place}: «${uz}» Inglizça qaysi gap töğri?`, options, key, why)
const endRoute = (no: string, said: string, options: string[], key: number, why: string) => endItem(no, 'sound', 'Yölni tinglang. Nima qilasiz?', options, key, why, said)
const endTake = (no: string, said: string, options: string[], key: number, why: string) => endItem(no, 'contrast', 'Dorixonaçini tinglang. Otangizga qanday aytasiz?', options, key, why, said)

const final: LetterLesson = {
  ...M3,
  id: 'a1-m3-final',
  titleUz: '«Kundalik ehtiyoj» yakuniy darsi',
  headingUz: 'Yakuniy dars',
  upper: 'A1',
  lower: 'A1',
  goalsUz: {
    case: 'Dökon, kassa va dorixonadagi savolga javob bera olaman.',
    name: 'Uç joyda ham kerakli gapni özim ayta olaman.',
    sound: 'Yölni bir marta eşitib, raqam va joyni topa olaman.',
    contrast: 'Dori içiş tartibini yaqinimga yetkaza olaman.',
  },
  skillsUz: { case: 'Savolga javob', name: 'Kerakli gap', sound: 'Yölni tuşuniş', contrast: 'Tartibni yetkaziş' },
  examples: {
    case: example('Qayerga? savoliga joy aytiladi: To the station, please.', 'Where do you want to go?'),
    name: example('Dökonda: Can I have … ? Dorixonada: I have a …', 'Can I have a bottle of water, please?', 'I have a headache.'),
    sound: example('Fourteen — 14, museum — muzey.', 'Take bus number fourteen and get off at the museum.'),
    contrast: example('After dinner — keçki ovqatdan keyin.', 'Take two tablets after dinner.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Bir kunda uç joy', textUz: 'Bugun otangiz bilan dökonga, bekatga va dorixonaga borasiz. Gapirişingiz bu yerda baholanmaydi, lekin rolli suhbatni ovoz çiqarib bajaring. Kassir şunday söraydi:', audioId: clip('Where do you want to go?'), phraseEn: 'Where do you want to go?', phraseUz: 'Qayerga bormoqçisiz?' },
    { kind: 'summary', titleUz: 'Testdan oldin', mistakeUz: 'Boşqa odam haqida: My father has …, he needs … Özingiz haqingizda: I have …, I need …', pointsUz: ['Dökon: Can I have …, please? How much is this?', 'Bekat: Does this bus go to …? When is the next bus?', 'Dorixona: I have a … Once — bir marta, twice — ikki marta.'] },
  ],
  practice: [
    sample(endReply('w1', 'How many tickets do you want?', 'Neçta çipta kerak?', ['Two, please.', 'Yes, I do.', 'It’s a ticket.'], 1)),
    ask(endRoute('w2', 'Take bus number thirty and get off at the market.', ['13-avtobus, bozorda tuşiş', '30-avtobus, muzeyda tuşiş', '30-avtobus, bozorda tuşiş'], 3, 'Thirty — 30, market — bozor.')),
    ask(endSay('w3', 'Dökonda', 'Bir şişa suv bera olasizmi?', ['Can I have a bottle water, please?', 'Can I have a bottle of water, please?', 'Can I has a bottle of water, please?'], 2, 'Can I have + a bottle + of + water?')),
    ask(endReply('w4', 'Is it for you?', 'Bu sizgami?', ['Yes, I do.', 'It’s twenty thousand som.', 'No, it’s for my father.'], 3)),
    { kind: 'listen', id: 'compare', titleUz: 'Ikki xil savol', textUz: 'Çipta sanaladi, guruç sanalmaydi. Many va much farqini eşiting.', audioIds: ['How many tickets do you want?', 'How much rice do you want?'].map(clip) },
    ask(endTake('w5', 'Take two tablets after dinner.', ['Keçki ovqatdan keyin 2 ta', 'Keçki ovqatdan oldin 2 ta', 'Keçki ovqatdan keyin 1 ta'], 1, 'Two — 2 ta, after dinner — keçki ovqatdan keyin.')),
    ask(endRoute('w6', 'Take bus number eighteen and get off at the next stop.', ['80-avtobus, keyingi bekatda tuşiş', '18-avtobus, keyingi bekatda tuşiş', '18-avtobus, oxirgi bekatda tuşiş'], 2, 'Eighteen — 18, next — keyingi.')),
    { kind: 'recall', id: 'role-play', titleUz: 'Rolli suhbat', textUz: 'Savollarga ovoz çiqarib javob bering, keyin özingiz bitta narsa sörang. Özingizni tekşiring: tuşunarli aytdimmi, miqdorni aytdimmi, please dedimmi?', audioIds: ['Can I help you?', 'Anything else?', 'Do you want a bag?'].map(clip) },
    ask(endSay('w7', 'Bekatda', 'Keyingi avtobus qaçon?', ['When is the next bus?', 'When does the next bus?', 'When the next bus?'], 1, 'When + is + the next bus?')),
    ask(endTake('w8', 'Take one tablet before breakfast.', ['Nonuştadan keyin 1 ta', 'Nonuştadan oldin 2 ta', 'Nonuştadan oldin 1 ta'], 3, 'One — 1 ta, before breakfast — nonuştadan oldin.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        endReply('t1', 'How much rice do you want?', 'Qança guruç kerak?', ['Yes, please.', 'Two kilos, please.', 'It’s white.'], 2),
        endReply('t1b', 'Where do you want to go?', 'Qayerga bormoqçisiz?', ['To the station, please.', 'At six o’clock.', 'Two, please.'], 1),
        endReply('t1c', 'Can I help you?', 'Yordam beraymi?', ['You’re welcome.', 'I’m a teacher.', 'Yes, please. I need some bread.'], 3),
      ],
    },
    {
      skill: 'name',
      items: [
        endSay('t2', 'Dorixonada', 'Otamning tişi oğriyapti.', ['My father has a toothache.', 'My father is a toothache.', 'My father have a toothache.'], 1, 'My father — u, şuning uçun has.'),
        endSay('t2b', 'Bekatda', 'Bu avtobus vokzalga boradimi?', ['Do this bus go to the station?', 'Is this bus go to the station?', 'Does this bus go to the station?'], 3, 'This bus + go: savol does bilan.'),
        endSay('t2c', 'Dökonda', 'Ikki kilo guruç, iltimos.', ['Two kilo rice, please.', 'Two kilos of rice, please.', 'Two rices of kilo, please.'], 2, 'Two kilos + of + rice.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        endRoute('t3', 'Take bus number fourteen and get off at the museum.', ['40-avtobus, muzeyda tuşiş', '14-avtobus, muzeyda tuşiş', '14-avtobus, bozorda tuşiş'], 2, 'Fourteen — 14, museum — muzey.'),
        endRoute('t3b', 'Take bus number two and get off at the bank.', ['2-avtobus, bankda tuşiş', '10-avtobus, bankda tuşiş', '2-avtobus, boğda tuşiş'], 1, 'Two — 2, bank — bank. Boğ — park.'),
        endRoute('t3c', 'Take bus number nine and get off at the second stop.', ['9-avtobus, birinçi bekatda tuşiş', '5-avtobus, ikkinçi bekatda tuşiş', '9-avtobus, ikkinçi bekatda tuşiş'], 3, 'Nine — 9, second — ikkinçi.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        endTake('t4', 'Take two tablets twice a day.', ['Kuniga 2 marta 1 ta', 'Kuniga 1 marta 2 ta', 'Kuniga 2 marta 2 ta'], 3, 'Two tablets — 2 ta, twice a day — kuniga 2 marta.'),
        endTake('t4b', 'Take one tablet once a day.', ['Kuniga 1 marta 1 ta', 'Kuniga 2 marta 1 ta', 'Kuniga 1 marta 2 ta'], 1, 'One tablet — 1 ta, once a day — kuniga 1 marta.'),
        endTake('t4c', 'Take one tablet three times a day.', ['Kuniga 1 marta 3 ta', 'Kuniga 3 marta 1 ta', 'Kuniga 3 marta 2 ta'], 2, 'One tablet — 1 ta, three times a day — kuniga 3 marta.'),
      ],
    },
  ],
  recovery: [
    endReply('r1', 'Do you want a bag?', 'Paket kerakmi?', ['It’s two kilos.', 'Yes, please.'], 2),
    endSay('r2', 'Dorixonada', 'Menda yötal bor.', ['I have a cough.', 'I am a cough.'], 1, 'I + have + a cough.'),
    endRoute('r3', 'Take bus number eight and get off at the school.', ['8-avtobus, kasalxonada tuşiş', '8-avtobus, maktabda tuşiş'], 2, 'School — maktab, hospital — kasalxona.'),
    endTake('r4', 'Take one tablet at night.', ['Keçasi 1 ta', 'Ertalab 1 ta'], 1, 'At night — keçasi.'),
  ],
}

export const A1_M3: readonly LetterLesson[] = [shop, bus, pharmacy, passOn, final]
