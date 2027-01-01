/**
 * A2.M2 «Uçraşuvni kelişiş»: ovozli xabar, vaqt taklif qiliş, yozma javob, yetkaziş
 * va yakuniy dars. Mexanizm A1 qisqa darslariniki (`../a1/m2.ts`).
 *
 * Erkin yozma iş va oğzaki nutq bu yerda baholanmaydi: ular 4-kundagi
 * `a2-w4-message-plans` va gapiriş topşiriqlarida bajariladi.
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit özgarmaydi: natijalar şu ID lar bilan saqlanadi.
 */
import { clip } from '../a0/letters/consonants'
import { ask, maker, sample } from '../a0/letters/talk'
import type { LetterLesson } from '../a0/letters/types'
import { COMMON, example } from '../a1/m2'

const M2 = { ...COMMON, level: 'A2', moduleUz: 'Uçraşuvni kelişiş' } as const

/** Ovozli xabarlar: bitta xabar turli savolda işlatiladi. */
const FRIDAY = 'Hi, it’s Daniel. Can we meet on Friday at six? Let’s meet at the café near the station.'
const TOMORROW = 'Hi, it’s Emma. I’m sorry, I can’t come today. Can we meet tomorrow at the same time?'
const AT_FOUR = 'Hello, it’s Emma. The lesson is at four, not at five. Please don’t be late.'
const TRAIN_LATE = 'Hi, it’s Daniel. My train is late. Please wait for me at the café.'
const DINNER = 'Hi, it’s Emma. We’re having dinner at home on Sunday at seven. Would you like to come?'
const SUNDAY = 'Hello, it’s Daniel. I can’t come on Saturday, because I have to work. Are you free on Sunday?'
const LIBRARY = 'Hi, it’s Emma. Let’s meet at the library on Tuesday at half past three. Please bring your book.'
const PARK = 'Hi, it’s Daniel. The café is closed today. Let’s meet at the park at five.'
const THANKS = 'Hello, it’s Emma. Thank you for your help yesterday. See you on Thursday at the museum.'
const CALL_ME = 'Hi, it’s Daniel. Our meeting is on Wednesday at quarter past two. Please call me tomorrow morning.'
const START = 'Hi, it’s Emma. I’m going to be twenty minutes late. Please start the meeting without me.'
const TICKETS = 'Hello, it’s Daniel. I have two tickets for the film on Saturday. Would you like to come with me?'
const ROOM_FIVE = 'Hi, it’s Emma. The meeting is in room five, on the second floor. Please bring your laptop.'
const MUSEUM = 'Hi, it’s Daniel. We can’t meet at the park, because it’s going to rain. Let’s meet at the museum.'
const MONDAY = 'Hi, it’s Emma. I’m free on Monday after five. Can we meet at half past five?'
const CINEMA = 'Hello, it’s Daniel. The film starts at quarter to eight on Saturday. Let’s meet at the cinema at seven.'
const MARKET = 'Hi, it’s Daniel. I’m near the bridge now. Let’s meet at the market, not at the bus stop.'

/* ---------- 1. Ovozli xabar ---------- */

const voiceItem = maker('a2-ex-m2-voice', {
  case: 'Ism va salomdan keyingi gapni tinglang: sorry, thank you, would you like yoki let’s bormi?',
  name: 'Avval kunni, keyin soatni eşiting. Half past — yarim, quarter past — 15 daqiqa ötdi, quarter to — 15 daqiqa kam.',
  sound: 'Joy nomi at yoki in dan keyin keladi. Not dan keyingi joy — u yer emas.',
  contrast: 'Please dan keyingi fe’lni eşiting: u sizdan nima qilişni sörayapti.',
})
const why = (no: string, said: string, options: string[], key: number, text: string) => voiceItem(no, 'case', 'Ovozli xabarni tinglang. Asosiy maqsad nima?', options, key, text, said)
const when = (no: string, said: string, options: string[], key: number, text: string) => voiceItem(no, 'name', 'Ovozli xabarni tinglang. Kun va soatni toping.', options, key, text, said)
const where = (no: string, said: string, options: string[], key: number, text: string) => voiceItem(no, 'sound', 'Ovozli xabarni tinglang. Qayerga borasiz?', options, key, text, said)
const todo = (no: string, said: string, options: string[], key: number, text: string) => voiceItem(no, 'contrast', 'Ovozli xabarni tinglang. Sizdan nima iltimos qilindi?', options, key, text, said)

const voice: LetterLesson = {
  ...M2,
  id: 'a2-m2-voice-message',
  titleUz: 'Ovozli xabarni tuşuniş',
  headingUz: 'Yangi ovozli xabar',
  upper: 'Voice',
  lower: 'Voice',
  goalsUz: {
    case: 'Ovozli xabar nima uçun yuborilganini tuşunaman.',
    name: 'Xabardan uçraşuv kuni va soatini topa olaman.',
    sound: 'Uçraşuv joyini, joy özgarsa ham, tuşunaman.',
    contrast: 'Xabarda mendan nima söralganini ayta olaman.',
  },
  skillsUz: { case: 'Xabar maqsadi', name: 'Kun va soat', sound: 'Uçraşuv joyi', contrast: 'Iltimos' },
  examples: {
    case: example('Sorry va can’t — reja özgaradi.', TOMORROW),
    name: example('Half past five — beş yarim, 5:30.', MONDAY),
    sound: example('Birinçi joy yopiq, yangi joy let’s meet dan keyin keladi.', PARK),
    contrast: example('Please wait for me — meni kuting.', TRAIN_LATE),
  },
  book: [
    { kind: 'goal', titleUz: 'Darsda edingiz, xabar keldi', textUz: 'Danieldan ovozli xabar bor. Har sözni tuşuniş şart emas. Uç savolga javob qidiring: nima uçun, qaçon, qayerda?', audioId: clip(FRIDAY), phraseEn: FRIDAY, phraseUz: 'Salom, bu Daniel. Juma kuni soat oltida uçraşa olamizmi? Vokzal yaqinidagi kafeda uçraşaylik.' },
    {
      kind: 'sounds',
      titleUz: 'Reja özgarganda',
      textUz: 'Xabarda ikkita vaqt yoki ikkita joy bölsa, qaysi biri kuçda qolganini toping.',
      noteUz: 'Not at five — beşda emas. Can’t yoki closed dan keyin yangi taklif keladi.',
      rows: [
        { mark: 'vaqt', wordEn: AT_FOUR, wordUz: 'Dars soat törtda, beşda emas. Iltimos, keçikmang.', audioId: clip(AT_FOUR) },
        { mark: 'joy', wordEn: PARK, wordUz: 'Kafe bugun yopiq. Soat beşda boğda uçraşaylik.', audioId: clip(PARK) },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: birinçi eşitilgan vaqtni yozib qöyiş. Oxirigaça tinglang, vaqt özgargan bölişi mumkin.',
      pointsUz: ['Quarter past two — 2:15, half past two — 2:30, quarter to three — 2:45.', 'At the same time — öşa vaqtning özida.', 'Ikkinçi marta tinglaganda faqat yetişmagan ma’lumotni qidiring.'],
    },
  ],
  practice: [
    sample(why('w1', FRIDAY, ['Uçraşuvga taklif qilyapti', 'Uçraşuvga kela olmasligini aytyapti', 'Yordam uçun rahmat aytyapti'], 1, 'Can we meet on Friday? — juma kuni uçraşa olamizmi? Bu taklif.')),
    ask(where('w2', PARK, ['Kafega', 'Boğga', 'Muzeyga'], 2, 'The café is closed — kafe yopiq. Let’s meet at the park — boğda uçraşaylik.')),
    ask(when('w3', LIBRARY, ['Payşanba, 3:30', 'Seşanba, 3:30', 'Seşanba, 2:30'], 2, 'Tuesday — seşanba, half past three — 3:30.')),
    ask(why('w4', TOMORROW, ['Uçraşuvni ertaga köçirmoqçi', 'Uçraşuvdan keyin rahmat aytyapti', 'Uçraşuv joyini özgartirmoqçi'], 1, 'I can’t come today — bugun kela olmaydi. Can we meet tomorrow? — ertaga uçraşsak-çi?')),
    { kind: 'listen', id: 'compare', titleUz: 'Ikki xabarni soliştiring', textUz: 'Birinçisida vaqt özgardi, ikkinçisida joy. Nima özgarganini özbekça ayting.', audioIds: [AT_FOUR, MUSEUM].map(clip) },
    ask(todo('w5', LIBRARY, ['Kutubxonadan kitob oliş', 'Keçikmaslik', 'Kitobni olib keliş'], 3, 'Please bring your book — kitobingizni olib keling.')),
    ask(where('w6', MUSEUM, ['Muzeyga', 'Boğga', 'Uyga'], 1, 'We can’t meet at the park — boğ bölmaydi. Let’s meet at the museum — muzeyda uçraşaylik.')),
    { kind: 'recall', id: 'retell', titleUz: 'Özbekça aytib bering', textUz: 'Xabarni bir marta tinglang va döstingizga ikki gapda aytib bering: nima uçun qönğiroq qilişdi va nima qiliş kerak? Keyin yana tinglab, tekşiring.', audioIds: [clip(START)] },
    ask(when('w7', CALL_ME, ['Çorşanba, 2:15', 'Çorşanba, 1:45', 'Juma, 2:15'], 1, 'Wednesday — çorşanba, quarter past two — 2 dan 15 daqiqa ötdi.')),
    ask(todo('w8', CALL_ME, ['Çorşanba kuni qönğiroq qiliş', 'Ertaga ertalab qönğiroq qiliş', 'Ertaga ertalab uçraşuvga keliş'], 2, 'Please call me tomorrow morning — ertaga ertalab menga qönğiroq qiling.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        why('t1', DINNER, ['Uyga keçki ovqatga taklif qilyapti', 'Keçki ovqat uçun rahmat aytyapti', 'Keçki ovqatga kela olmaydi'], 1, 'Would you like to come? — kelişni xohlaysizmi? Bu taklif.'),
        why('t1b', SUNDAY, ['Şanba kuni yordam sörayapti', 'Işga taklif qilyapti', 'Şanba örniga yakşanbani taklif qilyapti'], 3, 'I can’t come on Saturday — şanba kela olmaydi. Are you free on Sunday? — yakşanba böşmisiz?'),
        why('t1c', THANKS, ['Yordam sörayapti', 'Yordam uçun rahmat aytyapti', 'Uçraşuvni bekor qilyapti'], 2, 'Thank you for your help — yordamingiz uçun rahmat.'),
      ],
    },
    {
      skill: 'name',
      items: [
        when('t2', DINNER, ['Şanba, 7:00', 'Yakşanba, 7:00', 'Yakşanba, 11:00'], 2, 'Sunday — yakşanba, at seven — soat yettida.'),
        when('t2b', MONDAY, ['Duşanba, 5:30', 'Duşanba, 4:30', 'Juma, 5:30'], 1, 'Monday — duşanba, half past five — 5:30.'),
        when('t2c', FRIDAY, ['Juma, 7:00', 'Payşanba, 6:00', 'Juma, 6:00'], 3, 'Friday — juma, at six — soat oltida.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        where('t3', MARKET, ['Bekatga', 'Köprikka', 'Bozorga'], 3, 'Let’s meet at the market, not at the bus stop — bekatda emas, bozorda.'),
        where('t3b', CINEMA, ['Kinoteatrga', 'Muzeyga', 'Kafega'], 1, 'Let’s meet at the cinema — kinoteatrda uçraşaylik.'),
        where('t3c', ROOM_FIVE, ['Ikkinçi xonaga', 'Beşinçi xonaga', 'Beşinçi qavatga'], 2, 'In room five, on the second floor — beşinçi xona, ikkinçi qavat.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        todo('t4', ROOM_FIVE, ['Kitob olib keliş', 'Noutbuk olib keliş', 'Noutbukni uyda qoldiriş'], 2, 'Please bring your laptop — noutbukingizni olib keling.'),
        todo('t4b', START, ['Yiğilişni usiz boşlaş', 'Uni yigirma daqiqa kutiş', 'Yiğilişni ertaga köçiriş'], 1, 'Please start the meeting without me — yiğilişni mensiz boşlang.'),
        todo('t4c', AT_FOUR, ['Soat beşda keliş', 'Qönğiroq qiliş', 'Keçikmaslik'], 3, 'Please don’t be late — iltimos, keçikmang.'),
      ],
    },
  ],
  recovery: [
    why('r1', START, ['Keçikişini aytyapti', 'Uyga taklif qilyapti'], 1, 'I’m going to be twenty minutes late — 20 daqiqa keçikaman.'),
    when('r2', CINEMA, ['Şanba, 7:00', 'Yakşanba, 7:00'], 1, 'Saturday — şanba. Film 7:45 da, uçraşuv esa at seven — 7:00 da.'),
    where('r3', THANKS, ['Kutubxonaga', 'Muzeyga'], 2, 'See you at the museum — muzeyda körişguniça.'),
    todo('r4', TRAIN_LATE, ['Uni kafeda kutiş', 'Uni vokzalda kutiş'], 1, 'Please wait for me at the café — meni kafeda kuting.'),
  ],
}

/* ---------- 2. Vaqt taklif qiliş ---------- */

const planItem = maker('a2-ex-m2-suggest', {
  case: 'Avval taklifdagi kun va soatni eşiting, keyin kundalikka qarang: öşa payt böşmisiz?',
  name: 'Shall we, let’s, can we dan keyin fe’l özgarmaydi. How about dan keyin -ing. Would you like dan keyin to.',
  sound: 'Sorry, I’m afraid — rad etiş. Sure, great — rozilik. How about yoki Can we make it — yangi taklif.',
  contrast: 'Muloyim javobda uç narsa bor: uzr yoki rahmat, sabab va yangi taklif. Kun va joyni ham tekşiring.',
})
const diary = (no: string, busy: string, said: string, options: string[], key: number, text: string) => planItem(no, 'case', `Kundaligingizda: «${busy}». Taklifni tinglang. Qaysi javob mos?`, options, key, text, said)
const offer = (no: string, uz: string, options: string[], key: number, text: string) => planItem(no, 'name', `Taklif qilmoqçisiz: «${uz}» Qaysi gap töğri?`, options, key, text)
const reply = (no: string, yours: string, said: string, options: string[], key: number, text: string) => planItem(no, 'sound', `Siz ${yours} taklif qildingiz. Javobni tinglang. Döstingiz nima dedi?`, options, key, text, said)
const polite = (no: string, uz: string, options: string[], key: number, text: string) => planItem(no, 'contrast', `${uz} Qaysi javob muloyim va töğri?`, options, key, text)

const suggest: LetterLesson = {
  ...M2,
  id: 'a2-m2-suggest-time',
  titleUz: 'Boşqa vaqtni taklif qiliş',
  headingUz: 'Kundalik oldida',
  upper: 'Plan',
  lower: 'Plan',
  goalsUz: {
    case: 'Taklif qilingan vaqt menga mosligini tekşirib, javob bera olaman.',
    name: 'Kun, vaqt yoki joyni özim taklif qila olaman.',
    sound: 'Döstim rozi bölganini yoki rad etganini tuşunaman.',
    contrast: 'Muloyim rad etib, sababini va boşqa vaqtni ayta olaman.',
  },
  skillsUz: { case: 'Kundalikka qarab javob', name: 'Taklif qiliş', sound: 'Rozimi yoki yöqmi', contrast: 'Muloyim javob' },
  examples: {
    case: example('Avval savoldagi kun va soatni ajrating.', 'Are you free on Friday at three?', 'What about Wednesday at two?'),
    name: example('Shall we + fe’l. How about + kun yoki fe’l-ing.', 'Shall we meet at six?', 'How about Sunday morning?'),
    sound: example('I’m afraid I can’t — afsuski, qila olmayman. Bu yerda «qörqaman» degani emas.', 'I’m afraid I can’t. I’m working all day.'),
    contrast: example('Uzr + sabab + yangi taklif.', 'Sorry, I’m busy on Friday. How about Saturday?'),
  },
  book: [
    { kind: 'goal', titleUz: 'Ikkalangizga ham qulay vaqt', textUz: 'Emma bilan uçraşmoqçisiz, lekin har biringizning öz işi bor. Suhbatni şu savoldan boşlaysiz:', audioId: clip('Are you free on Friday?'), phraseEn: 'Are you free on Friday?', phraseUz: 'Juma kuni böşmisiz?' },
    {
      kind: 'sounds',
      titleUz: 'Kelişuv uç qadamda',
      textUz: 'Taklif, rad etiş va yangi taklif. Oxirida ikkalangiz bir vaqtni aytasiz.',
      noteUz: 'Can we make it five? — soat beşga kelişsak bölmaydimi?',
      rows: [
        { mark: 'taklif', wordEn: 'Shall we meet at six?', wordUz: 'Soat oltida uçraşsak-çi?', audioId: clip('Shall we meet at six?') },
        { mark: 'yangi taklif', wordEn: 'Six is too late for me. Can we make it five?', wordUz: 'Olti men uçun juda keç. Beşda bölsa-çi?', audioId: clip('Six is too late for me. Can we make it five?') },
        { mark: 'rozilik', wordEn: 'Sure, five o’clock is fine. See you then.', wordUz: 'Albatta, beş bölaveradi. Öşanda körişamiz.', audioId: clip('Sure, five o’clock is fine. See you then.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: How about to meet on Sunday? Töğrisi: How about meeting on Sunday?',
      pointsUz: ['Faqat No desangiz, qöpol eşitiladi. Sabab va yangi vaqt qöşing.', 'Kun bilan on, soat bilan at: on Friday at three.', 'Oxirida vaqtni qaytaring: So, Saturday at five.'],
    },
  ],
  practice: [
    sample(diary('w1', 'Juma, 2:00–4:00 — iş', 'Are you free on Friday at three?', ['Yes, three is fine for me.', 'Sorry, I’m working then. Is five OK?', 'I was free last Friday.'], 2, 'Juma soat uçda işdasiz, şuning uçun uzr sörab, boşqa vaqt aytasiz.')),
    ask(reply('w2', 'soat beşni', 'Sure, five o’clock is fine. See you then.', ['Soat beşga rozi böldi', 'Soat beş noqulayligini aytdi', 'Boşqa kunni taklif qildi'], 1, 'Sure — albatta, five o’clock is fine — beş bölaveradi.')),
    ask(offer('w3', 'Soat beşda uçraşsak-çi?', ['Shall we to meet at five?', 'Shall we meet at five?', 'Shall we meeting at five?'], 2, 'Shall we dan keyin fe’l qöşimçasiz: meet.')),
    ask(diary('w4', 'Yakşanba — kun böyi böş', 'How about Sunday morning?', ['Sunday morning is fine.', 'Sorry, I’m busy on Sunday.', 'Sorry, I have to work then.'], 1, 'Yakşanba böşsiz, demak rozi bölasiz.')),
    { kind: 'listen', id: 'compare', titleUz: 'Ikki xil rad etiş', textUz: 'Birinçisida yangi kun bor, ikkinçisida faqat sabab. Qaysi biridan keyin suhbatni davom ettiriş osonroq?', audioIds: ['Sorry, I’m busy on Friday. How about Saturday?', 'I’m afraid I can’t. I’m working all day.'].map(clip) },
    ask(polite('w5', 'Juma kuni kela olmaysiz, işlaysiz.', ['No, I can’t.', 'I’m sorry, I can’t come on Friday. I have to work.', 'Friday? I don’t want to come.'], 2, 'Uzr bor: I’m sorry. Sabab bor: I have to work.')),
    ask(reply('w6', 'şanbani', 'I’m not sure. Let me check and call you back.', ['Rozi böldi', 'Tekşirib, keyin qönğiroq qilişini aytdi', 'Şanba kuni işlaşini aytdi'], 2, 'Let me check and call you back — tekşirib, sizga qayta qönğiroq qilaman.')),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz kelişing', textUz: 'Ovoz çiqarib uç gap ayting: kun va vaqt taklif qiling, keyin uzr sörab rad eting, oxirida yangi vaqt ayting. Namuna bilan soliştiring.', audioIds: ['Are you free on Friday at three?', 'Sorry, I’m busy on Friday. How about Saturday?'].map(clip) },
    ask(offer('w7', 'Şanba kuni böşmisiz?', ['Do you free on Saturday?', 'Are you free in Saturday?', 'Are you free on Saturday?'], 3, 'Free — sifat, şuning uçun are. Kun bilan on: on Saturday.')),
    ask(polite('w8', 'Soat oltiga ulgurmaysiz, yettida bora olasiz.', ['I don’t like six o’clock.', 'I’m sorry, I can’t come at seven. Is six OK?', 'I’m sorry, I can’t come at six. Is seven OK?'], 3, 'Olti bölmaydi, yetti böladi: can’t come at six, is seven OK?')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        diary('t1', 'Ertaga, 9:00–11:00 — imtihon', 'Can we meet tomorrow at ten?', ['Ten is fine for me.', 'Yes, see you at ten.', 'Sorry, I have an exam then. Is twelve OK?'], 3, 'Ertaga soat önda imtihondasiz. Soat ön ikkida esa böşsiz.'),
        diary('t1b', 'Bugun, 5:00 dan keyin — böş', 'Shall we meet at six?', ['Yes, six is fine.', 'Sorry, I’m busy at six.', 'Sorry, I’m only free in the morning.'], 1, 'Soat beşdan keyin böşsiz, olti sizga mos.'),
        diary('t1c', 'Çorşanba, 2:00 — şifokor qabuli', 'What about Wednesday at two?', ['Yes, I’m free at two.', 'Sorry, I have a doctor’s appointment then.', 'Wednesday at two is perfect.'], 2, 'Çorşanba soat ikkida şifokor qabulidasiz: a doctor’s appointment.'),
      ],
    },
    {
      skill: 'name',
      items: [
        offer('t2', 'Yakşanba kuni uçraşsak-çi?', ['How about meet on Sunday?', 'How about to meet on Sunday?', 'How about meeting on Sunday?'], 3, 'How about dan keyin fe’l -ing bilan: meeting.'),
        offer('t2b', 'Birga tuşlik qilişni xohlaysizmi?', ['Would you like to have lunch together?', 'Would you like have lunch together?', 'Do you would like to have lunch together?'], 1, 'Would you like + to + fe’l: to have lunch.'),
        offer('t2c', 'Keling, kafeda uçraşamiz.', ['Let’s to meet at the café.', 'Let’s meet at the café.', 'Let’s meeting at the café.'], 2, 'Let’s dan keyin fe’l qöşimçasiz: meet.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        reply('t3', 'jumani', 'Sorry, I’m busy on Friday. How about Saturday?', ['Jumaga rozi böldi', 'Uçraşişni xohlamadi', 'Şanbani taklif qildi'], 3, 'I’m busy on Friday — juma band. How about Saturday? — şanba-çi?'),
        reply('t3b', 'soat oltini', 'Six is too late for me. Can we make it five?', ['Beşni taklif qildi', 'Oltiga rozi böldi', 'Yettini taklif qildi'], 1, 'Too late — juda keç. Can we make it five? — beşda bölsa-çi?'),
        reply('t3c', 'bugun uçraşişni', 'I’m afraid I can’t. I’m working all day.', ['Kun böyi böş ekan', 'Kela olmaydi, kun böyi işlaydi', 'Işdan keyin keladi'], 2, 'I’m afraid I can’t — afsuski, kela olmayman. All day — kun böyi.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        polite('t4', 'Ertaga bandsiz, payşanba kuni böşsiz.', ['I’m sorry, I’m busy tomorrow. Are you free on Thursday?', 'I’m busy tomorrow. Find another day.', 'I’m sorry, I’m busy on Thursday. Are you free tomorrow?'], 1, 'Ertaga band — busy tomorrow, payşanba — Thursday. Uzr ham bor.'),
        polite('t4b', 'Emma yakşanba kuni tuşlikka çaqirdi, siz xursandsiz va borasiz.', ['Lunch again? OK, I’ll come.', 'That sounds great, thank you. See you on Sunday!', 'Thank you, but I’m busy on Sunday.'], 2, 'That sounds great — ajoyib. Rahmat va kun ham aytilgan.'),
        polite('t4c', 'Kafe uzoq, sizga boğ qulay.', ['Your café is too far. I’m not coming.', 'The park is a bit far for me. Can we meet at the café?', 'The café is a bit far for me. Can we meet at the park?'], 3, 'A bit far — biroz uzoq. Kafe örniga boğ taklif qilinadi.'),
      ],
    },
  ],
  recovery: [
    diary('r1', 'Duşanba, 12:00–2:00 — böş', 'Would you like to have lunch on Monday?', ['Yes, I’d love to. Is one o’clock OK?', 'Sorry, I’m working at lunchtime.'], 1, 'Tuşlik payti böşsiz: I’d love to — jon deb.'),
    offer('r2', 'Soat oltida uçraşa olamizmi?', ['Can we meet at six?', 'Can we to meet at six?'], 1, 'Can we dan keyin fe’l to siz keladi.'),
    reply('r3', 'yakşanbani', 'That sounds great. I’ll see you on Sunday.', ['Rad etdi', 'Rozi böldi'], 2, 'That sounds great — ajoyib, ya’ni rozi.'),
    polite('r4', 'Tuşlikka bora olmaysiz, imtihoningiz bor.', ['I’m sorry, I can’t. I have an exam.', 'Lunch? No.'], 1, 'Uzr va sabab: I’m sorry, I have an exam.'),
  ],
}

/* ---------- 3. Yozma javob ---------- */

const writeItem = maker('a2-ex-m2-reply', {
  case: 'Xabardagi savolni toping: can you, could you yoki please dan keyin iltimos keladi.',
  name: 'Because — sabab: çunki. So — natija: şuning uçun. But — qarama-qarşi: lekin.',
  sound: 'Savol sözini eşiting: where — joy, what time — vaqt. Javobingizda aynan şu böliş kerak.',
  contrast: 'I’m bormi, fe’l töğri şakldami? Didn’t va have to dan keyin boşlanğiç şakl keladi.',
})
const request = (no: string, en: string, options: string[], key: number, text: string) => writeItem(no, 'case', `Danieldan xabar: «${en}» U nima iltimos qilyapti?`, options, key, text)
const join = (no: string, en: string, options: string[], key: number, text: string) => writeItem(no, 'name', `Javob yozyapsiz: «${en}» Böş joyga qaysi söz mos?`, options, key, text)
const answer = (no: string, said: string, options: string[], key: number, text: string) => writeItem(no, 'sound', 'Ovozli xabarni tinglang. Qaysi yozma javob unga mos?', options, key, text, said)
const line = (no: string, uz: string, options: string[], key: number, text: string) => writeItem(no, 'contrast', `Xabaringizga qöşmoqçisiz: «${uz}» Qaysi gap töğri?`, options, key, text)
const CLUB = 'Hi, it’s Emma. Are you coming to the club on Friday? We’re going to watch a film.'
const CANT_SEE = 'Hi, it’s Daniel. I’m at the café, but I can’t see you. Where are you?'
const ARRIVE = 'Hello, it’s Emma. What time does your train arrive? I can meet you at the station.'
const NEW_FLAT = 'Hi, it’s Daniel. Can you help me on Saturday? I’m moving to a new flat.'

const replyLesson: LetterLesson = {
  ...M2,
  id: 'a2-m2-reply',
  titleUz: 'Xabarga yozma javob',
  headingUz: 'Javob kutilyapti',
  upper: 'Reply',
  lower: 'Reply',
  goalsUz: {
    case: 'Xabarda mendan nima söralganini öqib tuşunaman.',
    name: 'Gaplarni because, so va but bilan boğlay olaman.',
    sound: 'Ovozli xabardagi savolga mos yozma javob tanlay olaman.',
    contrast: 'Javobimdagi gaplarni töğri tuza olaman.',
  },
  skillsUz: { case: 'Iltimosni tuşuniş', name: 'Gaplarni boğlaş', sound: 'Ovozli xabarga javob', contrast: 'Gapni töğri tuziş' },
  examples: {
    case: example('Could you …? — iltimosning muloyim şakli: … qila olasizmi? Avval iltimosni toping, keyin javob yozing.'),
    name: example('I’m ill, so I can’t come — kasalman, şuning uçun kela olmayman. I can’t come because I’m ill — kela olmayman, çunki kasalman.'),
    sound: example('What time — javobda soat böliş kerak.', ARRIVE),
    contrast: example('Keçikiş: I’m going to be ten minutes late. Ulgurmaslik: I missed the bus.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Javob qisqa, lekin töliq', textUz: 'Daniel sizni kafeda topolmayapti. U bitta savol berdi, javobda aynan şu savolga javob böliş kerak. Xabarni tinglang:', audioId: clip(CANT_SEE), phraseEn: CANT_SEE, phraseUz: 'Salom, bu Daniel. Men kafedaman, lekin sizni körmayapman. Qayerdasiz?' },
    {
      kind: 'sounds',
      titleUz: 'Savol va javob',
      textUz: 'Xabardagi savolni toping va javobni şunga moslang.',
      noteUz: 'Javob tartibi: salom, savolga javob, sabab yoki qöşimça savol, xayrlaşiş.',
      rows: [
        { mark: 'boraman', wordEn: CLUB, wordUz: 'Juma kuni klubga kelasizmi? Biz film körmoqçimiz.', audioId: clip(CLUB) },
        { mark: 'yordam', wordEn: NEW_FLAT, wordUz: 'Şanba kuni yordam bera olasizmi? Yangi kvartiraga köçyapman.', audioId: clip(NEW_FLAT) },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: I’ll call you when I will arrive. When dan keyin will kelmaydi: when I arrive.',
      pointsUz: ['So dan oldin sabab, because dan keyin sabab keladi.', 'Hamma savolga javob berdingizmi? Yuborişdan oldin xabarni yana öqing.', 'See you then — öşanda körişamiz.'],
    },
  ],
  practice: [
    sample(request('w1', 'I can’t find the café. Can you send me the address?', ['Manzilni yuborişni', 'Kafega olib borişni', 'Kafeni topib, kutişni'], 1, 'Send me the address — menga manzilni yuboring.')),
    ask(answer('w2', CANT_SEE, ['I’m at the bus stop. I’ll be there in five minutes.', 'I’m fine, thanks. And you?', 'The café is very nice.'], 1, 'Where are you? — qayerdasiz? Javobda joy bor: at the bus stop.')),
    ask(join('w3', 'I can’t come today ___ I have a fever.', ['so', 'but', 'because'], 3, 'Isitma — kela olmaslikning sababi: because.')),
    ask(request('w4', 'I’m going to be late. Can you buy my ticket, too?', ['Çiptasini sotişni', 'Unga ham çipta olişni', 'Unga pul yuborişni'], 2, 'Buy my ticket, too — mening çiptamni ham oling.')),
    { kind: 'listen', id: 'compare', titleUz: 'Qaysi savolga javob kerak?', textUz: 'Birinçi xabar vaqtni, ikkinçisi yordamni sörayapti. Tinglab, savol sözlarini toping.', audioIds: [ARRIVE, NEW_FLAT].map(clip) },
    ask(line('w5', 'Ön daqiqaga keçikaman.', ['I’m going to be ten minutes late.', 'I’m going to late ten minutes.', 'I going to be ten minutes late.'], 1, 'I’m going to be + ten minutes late.')),
    ask(answer('w6', CLUB, ['The club was good last Friday.', 'Yes, I’m coming. What time does it start?', 'I’m watching a film now.'], 2, 'Are you coming? savoliga: Yes, I’m coming. Keyin özingiz aniqlaştirasiz.')),
    { kind: 'recall', id: 'write-message', titleUz: 'Endi özingiz yozing', textUz: 'Emmaga tört gapli xabar yozing: uzr sörang, nega kela olmasligingizni because bilan ayting, boşqa kun va soatni taklif qiling, savol bilan tugating. Bu yozuv ilovada tekşirilmaydi. Keyin bu xabarga javob yozib köring:', audioIds: [clip(TOMORROW)] },
    ask(join('w7', 'I missed the bus, ___ I’m going to be late.', ['so', 'because', 'but'], 1, 'Avtobusdan qolişning natijasi — keçikiş: so.')),
    ask(line('w8', 'Juma kuni işlaşim kerak.', ['I have work on Friday to.', 'I have to work on Friday.', 'I has to work on Friday.'], 2, 'I have to + fe’l: I have to work.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        request('t1', 'I don’t feel well today. Can we move the meeting to Monday?', ['Duşanba kuni şifokorga olib borişni', 'Yiğilişni duşanbaga köçirişni', 'Bugun ertaroq uçraşişni'], 2, 'Move the meeting to Monday — yiğilişni duşanbaga köçiriş.'),
        request('t1b', 'I left my book at your house. Could you bring it to the lesson?', ['Kitobini darsga olib kelişni', 'Kitobni uyida qoldirişni', 'Unga yangi kitob olişni'], 1, 'Bring it to the lesson — uni darsga olib keling. It — my book.'),
        request('t1c', 'My phone is broken. Please write to me by email.', ['Telefonini tuzatişni', 'Unga qönğiroq qilişni', 'Unga elektron xat yozişni'], 3, 'Write to me by email — menga elektron poçta orqali yozing.'),
      ],
    },
    {
      skill: 'name',
      items: [
        join('t2', 'I can’t come on Friday, ___ I’m free on Saturday.', ['because', 'but', 'so'], 2, 'Juma bölmaydi, lekin şanba böladi: but.'),
        join('t2b', 'I’m late ___ my bus didn’t come.', ['because', 'so', 'but'], 1, 'Avtobus kelmagani — keçikiş sababi: because.'),
        join('t2c', 'The café is closed, ___ let’s meet at the park.', ['but', 'because', 'so'], 3, 'Kafe yopiq, şuning uçun boğda uçraşamiz: so.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        answer('t3', ARRIVE, ['It’s a fast train.', 'The station is near my house.', 'It arrives at half past nine. Thank you!'], 3, 'What time does your train arrive? Javobda soat bor: at half past nine.'),
        answer('t3b', NEW_FLAT, ['Of course. What time shall I come?', 'Yes, I moved last year.', 'Your flat is very nice.'], 1, 'Can you help me? savoliga Of course — albatta deb javob beriladi.'),
        answer('t3c', TICKETS, ['Yes, I saw it last Saturday.', 'I’d love to! Where shall we meet?', 'Two tickets, please.'], 2, 'Would you like to come? — I’d love to! — jon deb.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        line('t4', 'Poyezdga ulgurmadim.', ['I didn’t caught the train.', 'I didn’t catch the train.', 'I not caught the train.'], 2, 'Didn’t dan keyin boşlanğiç şakl: catch.'),
        line('t4b', 'Yetib borgaç, qönğiroq qilaman.', ['I’ll call you when I will arrive.', 'I call you when I’ll arrive.', 'I’ll call you when I arrive.'], 3, 'When dan keyin will işlatilmaydi: when I arrive.'),
        line('t4c', 'Men sizni kutyapman.', ['I’m waiting for you.', 'I’m waiting you.', 'I waiting for you.'], 1, 'I’m waiting + for + you: wait for — kutmoq.'),
      ],
    },
  ],
  recovery: [
    request('r1', 'Could you tell Emma about the new time?', ['Emmaga yangi vaqtni aytişni', 'Emmadan vaqtni söraşni'], 1, 'Tell Emma — Emmaga ayting, about the new time — yangi vaqt haqida.'),
    join('r2', 'I’d like to come, ___ I have an exam.', ['so', 'but'], 2, 'Borgim bor, lekin imtihon: but.'),
    answer('r3', DINNER, ['Thank you, I’d love to come!', 'I had dinner at seven.'], 1, 'Would you like to come? — taklif. Javob: I’d love to come.'),
    line('r4', 'Xabaringiz uçun rahmat.', ['Thanks your message.', 'Thanks for your message.'], 2, 'Thanks + for + nima uçun.'),
  ],
}

/* ---------- 4. Yetkaziş ---------- */

const passItem = maker('a2-ex-m2-pass', {
  case: 'Bitta asosiy özgarişni toping: vaqt, yöl raqami yoki kun. Özbekça variantda aynan şu böliş kerak.',
  name: 'Can — mumkin, mustn’t — mumkin emas, don’t have to — şart emas.',
  sound: 'Kun yoki payt, keyin ob-havo sözini eşiting: rain — yomğir, snow — qor, wind — şamol, cloudy — bulutli.',
  contrast: 'I ni he ga, my ni his ga aylantiring. He bilan fe’lga -s qöşiladi: has, lives, doesn’t.',
})
const announce = (no: string, said: string, options: string[], key: number, text: string) => passItem(no, 'case', 'E’lonni tinglang. Yoningizdagi yölovçiga özbekça nima deysiz?', options, key, text, said)
const sign = (no: string, uz: string, options: string[], key: number, text: string) => passItem(no, 'name', `Yozuv özbekça: «${uz}» Emmaga inglizça qanday aytasiz?`, options, key, text)
const weather = (no: string, said: string, options: string[], key: number, text: string) => passItem(no, 'sound', 'Ob-havo xabarini tinglang. Yaqinlaringizga nima deysiz?', options, key, text, said)
const tellEmma = (no: string, en: string, options: string[], key: number, text: string) => passItem(no, 'contrast', `Daniel aytdi: «${en}» Buni Emmaga qanday yetkazasiz?`, options, key, text)

const passOn: LetterLesson = {
  ...M2,
  id: 'a2-m2-pass-on',
  titleUz: 'Eşitganini boşqaga yetkaziş',
  headingUz: 'Siz orqali',
  upper: 'News',
  lower: 'News',
  goalsUz: {
    case: 'E’londagi özgarişni özbekça yetkaza olaman.',
    name: 'Özbekça yozuvdagi qoidani mehmonga inglizça tuşuntira olaman.',
    sound: 'Ob-havo xabarini yaqinlarimga aytib bera olaman.',
    contrast: 'Birovning gapini he says bilan uçinçi odamga yetkaza olaman.',
  },
  skillsUz: { case: 'E’lonni özbekça aytiş', name: 'Qoidani inglizça aytiş', sound: 'Ob-havoni yetkaziş', contrast: 'Gapni yetkaziş' },
  examples: {
    case: example('Thirty minutes late — 30 daqiqa keçikadi.', 'The train to Khiva is thirty minutes late.'),
    name: example('You can — mumkin, you mustn’t — mumkin emas, you don’t have to — şart emas.'),
    sound: example('It’s going to rain — yomğir yoğadi, take an umbrella — soyabon oling.', 'It’s going to rain this afternoon. Take an umbrella.'),
    contrast: example('I’m busy — he’s busy: gapirgan odam Daniel, şuning uçun he.', 'Daniel says he’s busy on Friday.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Siz köprik bölasiz', textUz: 'Daniel sizga «I’m busy on Friday» dedi. Endi buni Emmaga aytasiz. I qolsa, Emma sizni band deb öylaydi:', audioId: clip('Daniel says he’s busy on Friday.'), phraseEn: 'Daniel says he’s busy on Friday.', phraseUz: 'Daniel juma kuni band ekanini aytyapti.' },
    {
      kind: 'sounds',
      titleUz: 'Nimani yetkaziş kerak?',
      textUz: 'Hamma sözni emas, tinglovçiga kerak ma’lumotni ayting: nima özgardi va u nima qiladi.',
      noteUz: 'Not at six — oltida emas. Yangi vaqt: at five.',
      rows: [
        { mark: 'özgariş', wordEn: 'The museum closes at five today, not at six.', wordUz: 'Muzey bugun oltida emas, beşda yopiladi.', audioId: clip('The museum closes at five today, not at six.') },
        { mark: 'ob-havo', wordEn: 'It’s going to rain this afternoon. Take an umbrella.', wordUz: 'Tuşdan keyin yomğir yoğadi. Soyabon oling.', audioId: clip('It’s going to rain this afternoon. Take an umbrella.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: Daniel says he have a ticket. He bilan has: Daniel says he has a ticket.',
      pointsUz: ['I — he yoki she, my — his yoki her.', 'You don’t have to pay — tölaş şart emas, taqiq emas.', 'Son va vaqtni yetkazgaç, qaytarib tekşiring.'],
    },
  ],
  practice: [
    sample(announce('w1', 'The train to Khiva is thirty minutes late.', ['Xiva poyezdi 30 daqiqa keçikadi', 'Xiva poyezdi 13 daqiqa keçikadi', 'Xiva poyezdi bugun yurmaydi'], 1, 'Thirty minutes late — 30 daqiqa keçikadi. Thirteen — 13.')),
    ask(weather('w2', 'It’s going to rain this afternoon. Take an umbrella.', ['Ertalab yomğir yoğadi, uyda qoling', 'Tuşdan keyin yomğir yoğadi, soyabon oling', 'Tuşdan keyin quyoş çiqadi, soyabon kerak emas'], 2, 'This afternoon — bugun tuşdan keyin, umbrella — soyabon.')),
    ask(sign('w3', 'Yiğiliş ertaga soat 10 ga köçirildi.', ['The meeting is now tomorrow at ten.', 'The meeting was yesterday at ten.', 'The meeting is today at ten.'], 1, 'Ertaga — tomorrow, soat 10 da — at ten.')),
    ask(announce('w4', 'The museum closes at five today, not at six.', ['Muzey bugun 6 gaça işlaydi', 'Muzey bugun 5 da oçiladi', 'Muzey bugun 5 da yopiladi'], 3, 'Closes at five — beşda yopiladi, not at six — oltida emas.')),
    { kind: 'listen', id: 'compare', titleUz: 'Ikki xabar, ikki odam', textUz: 'Birinçisini bobongizga özbekça, ikkinçisini Emmaga inglizça aytib bering. Har biriga bitta gap yetadi.', audioIds: ['It will be sunny and hot tomorrow, about thirty-five degrees.', 'Daniel says he’s busy on Friday.'].map(clip) },
    ask(tellEmma('w5', 'I’m going to be late.', ['Daniel says I’m going to be late.', 'Daniel says he’s going to be late.', 'Daniel say he’s going to be late.'], 2, 'I’m — he’s. Daniel bilan fe’lga -s: says.')),
    ask(weather('w6', 'Tomorrow morning it will be cold, but the afternoon will be warm.', ['Ertaga kun böyi sovuq böladi', 'Ertaga ertalab iliq, tuşdan keyin sovuq böladi', 'Ertaga ertalab sovuq, tuşdan keyin iliq böladi'], 3, 'Morning — cold, afternoon — warm: sovuq, keyin iliq.')),
    { kind: 'recall', id: 'relay', titleUz: 'Oğzaki yetkazing', textUz: 'E’lonni tinglang, yozuvga qaramang. Uni avval özbekça, keyin inglizça öz sözingiz bilan bitta gapda ayting. Bu topşiriq baholanmaydi.', audioIds: [clip('There are no more tickets for the nine o’clock train.')] },
    ask(sign('w7', 'Kutubxona yakşanba kuni işlamaydi.', ['The library isn’t open on Sunday.', 'The library is only open on Sunday.', 'The library isn’t open on Saturday.'], 1, 'Işlamaydi — isn’t open, yakşanba — Sunday.')),
    ask(tellEmma('w8', 'I can’t find my keys.', ['Daniel says he can’t find my keys.', 'Daniel says he can’t find his keys.', 'Daniel says I can’t find his keys.'], 2, 'I — he, my — his: kalit Danielniki.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        announce('t1', 'The bus to Bukhara now leaves from platform two.', ['Buxoro avtobusi 2 soatdan keyin jönaydi', 'Buxoro avtobusi 2-yöldan jönaydi', 'Buxoro avtobusi 10-yöldan jönaydi'], 2, 'From platform two — ikkinçi yöldan.'),
        announce('t1b', 'There are no more tickets for the nine o’clock train.', ['Soat 9 dagi poyezdga çipta qolmagan', 'Soat 9 dagi poyezd keçikadi', 'Çiptalar soat 9 dan sotiladi'], 1, 'No more tickets — çipta qolmagan, the nine o’clock train — soat 9 dagi poyezd.'),
        announce('t1c', 'There is no lesson on Monday. See you on Wednesday.', ['Duşanba va çorşanba dars bor', 'Çorşanba dars yöq, duşanba bor', 'Duşanba dars yöq, çorşanba bor'], 3, 'No lesson on Monday — duşanba dars yöq. Wednesday — çorşanba.'),
      ],
    },
    {
      skill: 'name',
      items: [
        sign('t2', 'Çiptani internetdan olişingiz mumkin.', ['You must buy tickets at the station.', 'You can buy tickets online.', 'You can’t buy tickets online.'], 2, 'Mumkin — can, internetdan — online.'),
        sign('t2b', 'Bu yerga maşina qöyiş mumkin emas.', ['You don’t have to park here.', 'You can park here.', 'You mustn’t park here.'], 3, 'Mumkin emas — mustn’t. Don’t have to — şart emas.'),
        sign('t2c', 'Kiriş uçun pul tölaş şart emas.', ['You don’t have to pay.', 'You mustn’t pay.', 'You have to pay.'], 1, 'Şart emas — don’t have to. Mustn’t esa taqiq böladi.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        weather('t3', 'It will be sunny and hot tomorrow, about thirty-five degrees.', ['Ertaga issiq, 35 daraja böladi', 'Ertaga issiq, 25 daraja böladi', 'Bugun issiq, 35 daraja böladi'], 1, 'Tomorrow — ertaga, thirty-five degrees — 35 daraja.'),
        weather('t3b', 'There will be strong winds in the mountains on Sunday.', ['Şanba kuni toğda yomğir yoğadi', 'Yakşanba kuni toğda kuçli şamol böladi', 'Yakşanba kuni şaharda kuçli şamol böladi'], 2, 'Strong winds — kuçli şamol, in the mountains — toğda, Sunday — yakşanba.'),
        weather('t3c', 'Saturday will be cloudy, but it won’t rain.', ['Şanba kuni bulutli, yomğir yoğadi', 'Şanba kuni quyoşli, yomğir yoğmaydi', 'Şanba kuni bulutli, lekin yomğir yoğmaydi'], 3, 'Cloudy — bulutli, it won’t rain — yomğir yoğmaydi.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        tellEmma('t4', 'I don’t like coffee.', ['Daniel says he don’t like coffee.', 'Daniel says he doesn’t like coffee.', 'Daniel says I don’t like coffee.'], 2, 'I don’t — he doesn’t.'),
        tellEmma('t4b', 'My train is late.', ['Daniel says his train is late.', 'Daniel says my train is late.', 'Daniel says he train is late.'], 1, 'My — his: poyezd Danielniki.'),
        tellEmma('t4c', 'I have two tickets.', ['Daniel says he have two tickets.', 'Daniel says I have two tickets.', 'Daniel says he has two tickets.'], 3, 'I have — he has.'),
      ],
    },
  ],
  recovery: [
    announce('r1', 'Please don’t leave your bags here.', ['Sumkalarni bu yerda qoldirmang', 'Sumkalarni şu yerda qoldiring'], 1, 'Don’t leave — qoldirmang, here — bu yerda.'),
    sign('r2', 'Pasportingizni olib keling.', ['Take my passport, please.', 'Please bring your passport.'], 2, 'Olib keling — bring, pasportingiz — your passport.'),
    weather('r3', 'It’s going to snow tonight, so please drive carefully.', ['Bugun keçasi qor yoğadi, ehtiyot bölib haydang', 'Bugun keçasi yomğir yoğadi, maşinada bormang'], 1, 'Snow — qor, drive carefully — ehtiyot bölib haydang.'),
    tellEmma('r4', 'I live near the park.', ['Daniel says he lives near the park.', 'Daniel says he live near the park.'], 1, 'I live — he lives.'),
  ],
}

/* ---------- 5. Yakuniy dars ---------- */

const endItem = maker('a2-ex-m2-final', {
  case: 'Xabarda ikkita vaqt bölişi mumkin. Can’t, not yoki but dan keyin qaysi biri qolganini tinglang.',
  name: 'Söroqda yordamçi fe’l egadan oldin: shall we, can you, are you. How about dan keyin -ing.',
  sound: 'E’londa avval kim yoki nima haqida, keyin nima özgargani aytiladi. Closed, no seats, late sözlarini eşiting.',
  contrast: 'Har variantni vaziyat bilan soliştiring: uzr, sabab va yangi kun örnidami?',
})
const endWhen = (no: string, said: string, options: string[], key: number, text: string) => endItem(no, 'case', 'Ovozli xabarni tinglang. Qaysi vaqtni kundaligingizga yozasiz?', options, key, text, said)
const endAsk = (no: string, uz: string, options: string[], key: number, text: string) => endItem(no, 'name', `Xabar yozyapsiz: «${uz}» Qaysi savol töğri?`, options, key, text)
const endRelay = (no: string, said: string, options: string[], key: number, text: string) => endItem(no, 'sound', 'E’lonni tinglang. Hamrohingizga nima deysiz?', options, key, text, said)
const endReply = (no: string, uz: string, options: string[], key: number, text: string) => endItem(no, 'contrast', `${uz} Qaysi xabarni yuborasiz?`, options, key, text)
const HALF_SIX = 'Hi, it’s Emma. I can’t come at four. Can we meet at half past six?'
const AT_THREE = 'Hello, it’s Daniel. Friday is fine, but not in the morning. Let’s meet at three.'
const BEFORE_FILM = 'Hi, it’s Emma. The film is at eight, so let’s meet at quarter past seven.'
const THURSDAY = 'Hi, it’s Daniel. I’m free on Tuesday and Thursday. Thursday at two is better for me.'
const AT_TEN = 'Hello, it’s Emma. Our lesson isn’t at nine tomorrow. It starts at ten.'
const AT_FIVE = 'Hi, it’s Daniel. Can you come at five? I’m going to leave at six.'

const final: LetterLesson = {
  ...M2,
  id: 'a2-m2-final',
  titleUz: '«Uçraşuvni kelişiş» yakuniy darsi',
  headingUz: 'Yakuniy dars',
  upper: 'A2',
  lower: 'A2',
  goalsUz: {
    case: 'Vaqt özgargan ovozli xabardan kerakli vaqtni topa olaman.',
    name: 'Uçraşuv haqida özim savol bera olaman.',
    sound: 'E’londagi özgarişni hamrohimga ayta olaman.',
    contrast: 'Vaziyatga mos, töliq javob xabarini tanlay olaman.',
  },
  skillsUz: { case: 'Kelişilgan vaqt', name: 'Savol beriş', sound: 'E’lonni yetkaziş', contrast: 'Töliq javob' },
  examples: {
    case: example('Quarter past two — 2:15. Kuni: on Wednesday.', CALL_ME),
    name: example('Shall we …? Are you free …? Can we …?', 'Shall we meet at six?', 'Are you free on Friday?'),
    sound: example('No more tickets — çipta qolmagan.', 'There are no more tickets for the nine o’clock train.'),
    contrast: example('Uzr, sabab, yangi taklif.', 'I can’t come today. Can we meet tomorrow?'),
  },
  book: [
    { kind: 'goal', titleUz: 'Hammasi birga', textUz: 'Ovozli xabar keladi, vaqt mos kelmaydi, siz boşqa vaqtni taklif qilasiz va hamrohingizga aytasiz. Erkin yozuvingiz va gapirişingiz bu yerda baholanmaydi. Boşlaymiz:', audioId: clip('I can’t come today. Can we meet tomorrow?'), phraseEn: 'I can’t come today. Can we meet tomorrow?', phraseUz: 'Bugun kela olmayman. Ertaga uçraşa olamizmi?' },
    { kind: 'summary', titleUz: 'Testdan oldin', mistakeUz: 'Ikki vaqt aytilsa, oxirigaça tinglang: I can’t come at four. Can we meet at half past six?', pointsUz: ['Half past six — 6:30, quarter past seven — 7:15.', 'Shall we meet, how about meeting, would you like to meet.', 'Daniel says he … : I örniga he, my örniga his.'] },
  ],
  practice: [
    sample(endWhen('w1', HALF_SIX, ['6:30', '4:00', '5:30'], 1, 'At four — bölmaydi. Half past six — 6:30.')),
    ask(endRelay('w2', 'The bus to Samarkand is twenty minutes late.', ['Samarqand avtobusi 20 daqiqadan keyin yetib boradi', 'Samarqand avtobusi 20 daqiqa keçikadi', 'Samarqand avtobusi 12 daqiqa keçikadi'], 2, 'Twenty minutes late — 20 daqiqa keçikadi.')),
    ask(endAsk('w3', 'Çorşanba kuni böşmisiz?', ['Are you free on Wednesday?', 'Do you free on Wednesday?', 'Are you free at Wednesday?'], 1, 'Are you free + on + kun.')),
    ask(endWhen('w4', AT_TEN, ['Ertaga, 9:00', 'Ertaga, 10:00', 'Bugun, 10:00'], 2, 'Isn’t at nine — töqqizda emas. It starts at ten — önda boşlanadi.')),
    { kind: 'listen', id: 'compare', titleUz: 'Reja ikki marta özgardi', textUz: 'Avval kafe yopiq çiqdi, keyin yomğir haqida xabar keldi. Oxirida qayerda uçraşişadi?', audioIds: [PARK, MUSEUM].map(clip) },
    ask(endReply('w5', 'Emma jumani taklif qildi. Siz juma kuni işlaysiz, şanba böşsiz.', ['I’m sorry, I have to work on Friday. How about Saturday?', 'I’m sorry, I have to work on Saturday. How about Friday?', 'I’m free on Friday. See you then.'], 1, 'Juma — iş: have to work on Friday. Yangi taklif: Saturday.')),
    ask(endRelay('w6', 'The library is closed today. It opens tomorrow at nine.', ['Kutubxona bugun 9 gaça oçiq', 'Kutubxona ertaga yopiq', 'Kutubxona bugun yopiq, ertaga 9 da oçiladi'], 3, 'Closed today — bugun yopiq, opens tomorrow at nine — ertaga 9 da oçiladi.')),
    { kind: 'recall', id: 'role-play', titleUz: 'Ovozli xabarga javob', textUz: 'Bu xabarga 20–30 soniyalik ovozli javob ayting: salomlaşing, bu vaqt nega bölmasligini ayting va boşqa vaqtni taklif qiling. Özingizni tekşiring: sabab bormi, yangi kun va soat aniqmi?', audioIds: [clip(FRIDAY)] },
    ask(endAsk('w7', 'Soat yettida uçraşsak-çi?', ['Shall we meeting at seven?', 'Shall we meet at seven?', 'We shall to meet at seven?'], 2, 'Shall we + meet: fe’l qöşimçasiz.')),
    ask(endReply('w8', 'Keçikyapsiz, avtobus kelmadi. Daniel sizni kutyapti.', ['Sorry, I’m late. I don’t like the bus.', 'The bus is here. I’m not late.', 'Sorry, my bus didn’t come. I’ll be there in twenty minutes.'], 3, 'Uzr, sabab va qaçon yetib borişingiz bor.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        endWhen('t1', AT_THREE, ['Juma ertalab, 3:00', 'Juma, 2:00', 'Juma tuşdan keyin, 3:00'], 3, 'Not in the morning — ertalab emas. At three — soat uçda, ya’ni tuşdan keyin.'),
        endWhen('t1b', BEFORE_FILM, ['7:15', '8:00', '6:45'], 1, 'Film 8:00 da, uçraşuv esa quarter past seven — 7:15 da.'),
        endWhen('t1c', THURSDAY, ['Seşanba, 2:00', 'Payşanba, 2:00', 'Payşanba, 12:00'], 2, 'Thursday at two is better — payşanba soat ikki qulayroq.'),
      ],
    },
    {
      skill: 'name',
      items: [
        endAsk('t2', 'Seşanba kuni uçraşsak-çi?', ['How about to meet on Tuesday?', 'How about meeting on Tuesday?', 'How about meet on Tuesday?'], 2, 'How about + meeting.'),
        endAsk('t2b', 'Qayerda uçraşamiz?', ['Where shall we meet?', 'Where we shall meet?', 'Where shall we to meet?'], 1, 'Where + shall + we + meet.'),
        endAsk('t2c', 'Ertaga kelişni xohlaysizmi?', ['Would you like come tomorrow?', 'Do you would like to come tomorrow?', 'Would you like to come tomorrow?'], 3, 'Would you like + to come.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        endRelay('t3', 'There are no seats on the Friday bus. You can go on Saturday.', ['Juma kungi avtobusda joy yöq, şanba kuni borsa böladi', 'Şanba kungi avtobusda joy yöq, juma kuni borsa böladi', 'Juma kungi avtobus keçikadi'], 1, 'No seats on the Friday bus — juma avtobusida joy yöq.'),
        endRelay('t3b', 'The lesson is in room eight today, not in room three.', ['Dars bugun 3-xonada', 'Dars bugun 8-xonada', 'Dars bugun soat 8 da'], 2, 'In room eight — sakkizinçi xonada, not in room three — uçinçida emas.'),
        endRelay('t3c', 'Please wait here. The doctor will see you in ten minutes.', ['Şifokor bugun qabul qilmaydi', 'Şifokor 2 daqiqadan keyin qabul qiladi', 'Şu yerda kuting, şifokor 10 daqiqadan keyin qabul qiladi'], 3, 'Wait here — şu yerda kuting, in ten minutes — 10 daqiqadan keyin.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        endReply('t4', 'Daniel boğni taklif qildi. Yomğir yoğyapti, siz kafeni afzal körasiz.', ['It’s raining. I’m not going anywhere.', 'It’s raining, so how about meeting at the café?', 'The café is closed, so let’s meet at the park.'], 2, 'So — şuning uçun. How about meeting at the café? — kafe taklif qilindi.'),
        endReply('t4b', 'Emma ertaga soat beşga çaqirdi. Siz beşgaça darsdasiz, oltida böşsiz.', ['I have a lesson until five. Can we meet at six?', 'I have a lesson at six. Can we meet at five?', 'I’m free all day tomorrow. Five is fine.'], 1, 'Until five — beşgaça. Yangi taklif: at six.'),
        endReply('t4c', 'Daniel: «I can’t come today.» Siz buni Emmaga aytasiz.', ['Daniel says I can’t come today.', 'Daniel can come today, but he’s late.', 'Daniel says he can’t come today.'], 3, 'I — he: gap Daniel haqida.'),
      ],
    },
  ],
  recovery: [
    endWhen('r1', AT_FIVE, ['5:00', '6:00'], 1, 'Can you come at five? — beşda keling. Oltida esa u ketadi.'),
    endAsk('r2', 'Yakşanba kuni böşmisiz?', ['Are you free on Sunday?', 'Is you free on Sunday?'], 1, 'You bilan are: Are you free?'),
    endRelay('r3', 'Tomorrow will be windy, but it won’t be cold.', ['Ertaga şamolli va sovuq', 'Ertaga şamolli, lekin sovuq emas'], 2, 'Windy — şamolli, it won’t be cold — sovuq bölmaydi.'),
    endReply('r4', 'Emma uyiga taklif qildi, siz borasiz.', ['Thank you, I’d love to come. What time?', 'Thank you, but I can’t come.'], 1, 'I’d love to come — jon deb boraman.'),
  ],
}

export const A2_M2: readonly LetterLesson[] = [voice, suggest, replyLesson, passOn, final]
