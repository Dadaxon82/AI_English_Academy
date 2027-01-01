/**
 * A1.M2 «Yangi taniş»: tanişuv, oila haqida savol, tanişi haqida yoziş, joy va
 * vaqtni yetkaziş, yakuniy dars. Mexanizm va şakl A0 qisqa darslariniki
 * (`../a0/letters`), tört könikma kaliti faqat örin.
 *
 * Erkin yozma iş va oğzaki nutq bu yerda baholanmaydi: ular 1- va 2-kundagi
 * `a1-w1-*`, `a1-w2-*`, `a1-s1-*`, `a1-s2-*` topşiriqlarida bajariladi.
 * Manba: loyiha uçun yozilgan original matn. Ekspertiza: kutilmoqda.
 *
 * Savol ID si, variant ID si va kalit özgarmaydi: natijalar şu ID lar bilan saqlanadi.
 */
import { clip } from '../a0/letters/consonants'
import { ask, maker, sample } from '../a0/letters/talk'
import type { LetterLesson } from '../a0/letters/types'

export const COMMON = {
  level: 'A1',
  moduleUz: 'Yangi taniş',
  minutesUz: '10–12 daqiqa',
  sourceUz: 'Matn va savollar loyiha uçun yozilgan. Ovoz: sintezlangan (Kokoro-82M). Til mutaxassisi körigi: kutilmoqda.',
} as const

export const example = (textUz: string, ...said: string[]) => ({ textUz, clips: said.map((s) => ({ audioId: clip(s), labelUz: s })) })

/* ---------- 1. Yangi odam bilan tanişiş ---------- */

const meetItem = maker('a1-ex-m2-meet', {
  case: 'Savolning boşini eşiting: Where — qayer, What do you do — kasb, How are you — hol-ahvol.',
  name: 'Kasbdan oldin a yoki an keladi, şahardan oldin from (qayerdan) yoki in (qayerda).',
  sound: 'Yozuvda bitta muhim söz bor. Uni topib, savolga qaytib qarang.',
  contrast: 'Vaziyatga qarang: birinçi marta körişyapsizmi, yana uçraşdingizmi yoki xayrlaşyapsizmi?',
})
const meetReply = (no: string, said: string, uz: string, options: string[], key: number) =>
  meetItem(no, 'case', 'Savolni tinglang. Qaysi javob mos?', options, key, `${said} — ${uz} Javob: ${options[key - 1]}`, said)
const meetSay = (no: string, uz: string, options: string[], key: number, why: string) => meetItem(no, 'name', `Özingiz haqingizda aytmoqçisiz: «${uz}» Qaysi gap töğri?`, options, key, why)
const meetFact = (no: string, said: string, promptUz: string, options: string[], key: number, why: string) => meetItem(no, 'sound', promptUz, options, key, why, said)
const meetWhen = (no: string, uz: string, options: string[], key: number, why: string) => meetItem(no, 'contrast', `${uz} Nima deysiz?`, options, key, why)
const FROM = 'Yangi tanişni tinglang. U qayerdan?'
const JOB = 'Yangi tanişni tinglang. U kim bölib işlaydi?'
const HOME = 'Yangi tanişni tinglang. U hozir qayerda yaşaydi?'

const meet: LetterLesson = {
  ...COMMON,
  id: 'a1-m2-meet',
  titleUz: 'Yangi odam bilan tanişiş',
  headingUz: 'Ingliz tili klubida',
  upper: 'Hi!',
  lower: 'Hi!',
  goalsUz: {
    case: 'Tanişuvda beriladigan savolga mos javob bera olaman.',
    name: 'Qayerdanligim va kasbimni töğri gap bilan ayta olaman.',
    sound: 'Suhbatdoşning davlati, kasbi va yaşaş joyini eşitib tuşunaman.',
    contrast: 'Körişiş, yana uçraşiş va xayrlaşişda mos ibora tanlay olaman.',
  },
  skillsUz: { case: 'Savolga javob', name: 'Özi haqida aytiş', sound: 'Eşitib tuşuniş', contrast: 'Vaziyatga mos ibora' },
  examples: {
    case: example('«Qayerdansiz?» savoliga I’m from … deb javob beriladi.', 'Where are you from?', 'I’m from Canada.'),
    name: example('Kasb nomidan oldin a, unli tovuşdan oldin an keladi.', 'I’m a nurse.', 'I’m an engineer.'),
    sound: example('From dan keyin davlat yoki şahar nomi eşitiladi.', 'I’m from Canada.'),
    contrast: example('Birinçi marta: Nice to meet you. Keyingi safar: Nice to see you again.', 'Nice to meet you.', 'Nice to see you again.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Klubga yangi odam keldi', textUz: 'Toşkentdagi ingliz tili klubiga Daniel keldi. U Kanadadan, muhandis. Siz u bilan birinçi bölib tanişasiz. U şunday gap boşlaydi:', audioId: clip('Hi! I’m Daniel.'), phraseEn: 'Hi! I’m Daniel.', phraseUz: 'Salom! Men Danielman.' },
    {
      kind: 'sounds',
      titleUz: 'Uçta savol',
      textUz: 'Savolni tinglang va nima söralayotganiga qarang.',
      noteUz: 'What do you do? — «Kasbingiz nima?» degani. Javobi kasb: I’m a teacher.',
      rows: [
        { mark: 'qayer', wordEn: 'Where are you from?', wordUz: 'Qayerdansiz?', audioId: clip('Where are you from?') },
        { mark: 'kasb', wordEn: 'What do you do?', wordUz: 'Kasbingiz nima?', audioId: clip('What do you do?') },
        { mark: 'uy', wordEn: 'Do you live in Tashkent?', wordUz: 'Toşkentda yaşaysizmi?', audioId: clip('Do you live in Tashkent?') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: I from Samarkand. Özbekçada fe’l yöq, inglizçada esa am kerak: I’m from Samarkand.',
      pointsUz: ['Kasb: I’m a nurse. I’m an engineer.', 'Do you …? savoliga qisqa javob: Yes, I do. Yoki: No, I don’t.', 'Nice to meet you faqat birinçi tanişuvda aytiladi.'],
    },
  ],
  practice: [
    sample(meetReply('w1', 'Where are you from?', 'Qayerdansiz?', ['I’m from Canada.', 'I’m an engineer.', 'I’m twenty.'], 1)),
    ask(meetFact('w2', 'I’m from Canada.', FROM, ['Turkiya', 'Kanada', 'Koreya'], 2, 'I’m from Canada — men Kanadadanman.')),
    ask(meetSay('w3', 'Men Samarqanddanman.', ['I from Samarkand.', 'I’m Samarkand.', 'I’m from Samarkand.'], 3, 'Qayerdan — from, undan oldin I’m: I’m from Samarkand.')),
    ask(meetReply('w4', 'Do you live in Tashkent?', 'Toşkentda yaşaysizmi?', ['Yes, I do.', 'Yes, I am.', 'No, I’m not.'], 1)),
    { kind: 'listen', id: 'compare', titleUz: 'Tanişuv suhbati', textUz: 'Savol va javobni ketma-ket tinglang. Daniel park yaqinida yaşaydi.', audioIds: ['Where are you from?', 'I’m from Canada.', 'Do you live in Tashkent?', 'Yes, I live near the park.'].map(clip) },
    ask(meetWhen('w5', 'Daniel bilan birinçi marta körişdingiz.', ['See you tomorrow.', 'Nice to meet you.', 'Nice to see you again.'], 2, 'Nice to meet you — tanişganimdan xursandman. Again — yana, u keyingi uçraşuvda aytiladi.')),
    ask(meetFact('w6', 'I’m an engineer.', JOB, ['Muhandis', 'Haydovçi', 'Şifokor'], 1, 'Engineer — muhandis. Haydovçi — driver, şifokor — doctor.')),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingizni taniştiring', textUz: 'Uç gapni ovoz çiqarib ayting: ismingiz, qayerdanligingiz, kasbingiz yoki öqişingiz. Keyin Leylaning gapini tinglab soliştiring.', audioIds: ['I’m Leyla. I’m from Turkey.', 'I’m a nurse.'].map(clip) },
    ask(meetSay('w7', 'Men öqituvçiman.', ['I’m a teacher.', 'I’m teacher.', 'I teacher.'], 1, 'Kasbdan oldin a keladi: I’m a teacher.')),
    ask(meetWhen('w8', 'Keçagi yangi tanişingizni bugun yana uçratdingiz.', ['Nice to meet you.', 'Goodbye.', 'Nice to see you again.'], 3, 'Again — yana. Nice to see you again — sizni yana körganimdan xursandman.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        meetReply('t1', 'How are you?', 'Qalaysiz?', ['I’m a doctor.', 'I’m fine, thanks.', 'I’m from Tashkent.'], 2),
        meetReply('t1b', 'What do you do?', 'Kasbingiz nima?', ['I’m fine, thank you.', 'I’m from Samarkand.', 'I’m a teacher.'], 3),
        meetReply('t1c', 'Do you speak English?', 'Inglizça gapirasizmi?', ['Yes, a little.', 'Yes, I am.', 'It’s Monday.'], 1),
      ],
    },
    {
      skill: 'name',
      items: [
        meetSay('t2', 'Men hamşiraman.', ['I’m nurse.', 'I a nurse.', 'I’m a nurse.'], 3, 'Kasb: I’m + a + nurse.'),
        meetSay('t2b', 'Men Toşkentda yaşayman.', ['I live in Tashkent.', 'I’m live in Tashkent.', 'I live Tashkent.'], 1, 'Live — fe’l, yonida am kerak emas. Şahardan oldin in keladi.'),
        meetSay('t2c', 'Men Buxorodanman.', ['I’m in Bukhara.', 'I’m from Bukhara.', 'I from Bukhara.'], 2, 'From — qayerdan. I’m in Bukhara — men hozir Buxorodaman degani.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        meetFact('t3', 'I’m Leyla. I’m from Turkey.', FROM, ['Turkiya', 'Kanada', 'Yaponiya'], 1, 'I’m from Turkey — men Turkiyadanman.'),
        meetFact('t3b', 'I’m a nurse.', JOB, ['Öqituvçi', 'Oşpaz', 'Hamşira'], 3, 'Nurse — hamşira. Öqituvçi — teacher, oşpaz — cook.'),
        meetFact('t3c', 'I’m from Korea, but I live in Tashkent.', HOME, ['Koreyada', 'Toşkentda', 'Samarqandda'], 2, 'From Korea — asli Koreyadan. But I live in Tashkent — lekin Toşkentda yaşaydi.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        meetWhen('t4', 'Suhbat tugadi, ertaga yana körişasiz.', ['See you tomorrow.', 'How are you?', 'Good morning.'], 1, 'Tomorrow — ertaga. See you tomorrow — ertagaça.'),
        meetWhen('t4b', 'Daniel tez gapirdi, siz tuşunmay qoldingiz.', ['I’m fine, thanks.', 'Can you say that again, please?', 'Nice to see you again.'], 2, 'Can you say that again, please? — Yana bir marta ayta olasizmi? Bunday söraş odatiy hol.'),
        meetWhen('t4c', 'Yoningizda Daniel turibdi. Uni döstingiz Azizga taniştiryapsiz.', ['I’m Daniel.', 'Who is Daniel?', 'This is Daniel.'], 3, 'Boşqa odamni taniştirganda This is … deyiladi.'),
      ],
    },
  ],
  recovery: [
    meetReply('r1', 'What is your name?', 'Ismingiz nima?', ['My name is Aziz.', 'I’m nineteen.'], 1),
    meetSay('r2', 'Men şifokorman.', ['I’m doctor.', 'I’m a doctor.'], 2, 'Kasbdan oldin a keladi: a doctor.'),
    meetFact('r3', 'I live near the station.', 'Yangi tanişni tinglang. U nimaning yaqinida yaşaydi?', ['Vokzal', 'Bozor'], 1, 'Near the station — vokzal yaqinida.'),
    meetWhen('r4', 'Sizga «Nice to meet you» deyişdi.', ['See you tomorrow.', 'Nice to meet you too.'], 2, 'Too — ham: men ham tanişganimdan xursandman.'),
  ],
}

/* ---------- 2. Oila haqida söraş ---------- */

const famItem = maker('a1-ex-m2-family', {
  case: 'Kim haqida söralyapti: brother — u (he), sister va mother — u (she). Javob ham şunga mos böladi.',
  name: 'Savol tartibi: söroq sözi, keyin do, does yoki is, keyin odam. He va she bilan does keladi.',
  sound: 'My sözidan keyingi sözni eşiting: u kim haqidaligini aytadi.',
  contrast: 'Egasi erkak — his, ayol — her, ikki yoki undan köp odam — their.',
})
const famReply = (no: string, said: string, uz: string, options: string[], key: number) =>
  famItem(no, 'case', 'Daniel oilangiz haqida sörayapti. Qaysi javob mos?', options, key, `${said} — ${uz} Javob: ${options[key - 1]}`, said)
const famAsk = (no: string, uz: string, options: string[], key: number, why: string) => famItem(no, 'name', `Danieldan «${uz}» deb söramoqçisiz. Qaysi savol töğri?`, options, key, why)
const famWho = (no: string, said: string, options: string[], key: number, why: string) => famItem(no, 'sound', 'Daniel surat körsatyapti. U kim haqida gapiryapti?', options, key, why, said)
const famGap = (no: string, en: string, options: string[], key: number, why: string) => famItem(no, 'contrast', `Boş joyga qaysi söz mos? ${en}`, options, key, why)

const family: LetterLesson = {
  ...COMMON,
  id: 'a1-m2-ask-family',
  titleUz: 'Oila haqida söraş',
  headingUz: 'Oilaviy surat',
  upper: 'Who?',
  lower: 'Who?',
  goalsUz: {
    case: 'Oilam haqidagi savolga mos javob bera olaman.',
    name: 'Suhbatdoşning oilasi haqida töğri savol tuza olaman.',
    sound: 'Oilaviy surat haqidagi gapda kim haqida gap ketayotganini tuşunaman.',
    contrast: 'His, her va their sözlarini egasiga qarab tanlay olaman.',
  },
  skillsUz: { case: 'Savolga javob', name: 'Savol tuziş', sound: 'Suratdagi odam', contrast: 'His, her, their' },
  examples: {
    case: example('Savolda brother bölsa, javob He bilan boşlanadi.', 'How old is your brother?'),
    name: example('Savolda does örtada, fe’l esa qöşimçasiz: live.', 'Where does your sister live?'),
    sound: example('Wife — ayoli, ya’ni rafiqasi.', 'This is my wife. She’s a teacher.'),
    contrast: example('Daniel — erkak: his wife. Sara — ayol: her husband.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Daniel surat körsatdi', textUz: 'Tanaffusda Daniel telefonidagi oilaviy suratni körsatdi. Suratdagilar haqida sörang, keyin özingiz haqingizda ayting. Daniel sizdan şuni söraydi:', audioId: clip('Do you have any brothers or sisters?'), phraseEn: 'Do you have any brothers or sisters?', phraseUz: 'Aka-uka yoki opa-singlingiz bormi?' },
    {
      kind: 'sounds',
      titleUz: 'Savollar qolipi',
      textUz: 'Har savolda your dan keyin oila a’zosi keladi.',
      noteUz: '2-kunda Have you got …? şaklini öqigansiz. Do you have …? ham xuddi şu ma’noda.',
      rows: [
        { mark: 'yoş', wordEn: 'How old is your brother?', wordUz: 'Ukangiz neça yoşda?', audioId: clip('How old is your brother?') },
        { mark: 'joy', wordEn: 'Where does your sister live?', wordUz: 'Opangiz qayerda yaşaydi?', audioId: clip('Where does your sister live?') },
        { mark: 'kasb', wordEn: 'What does your mother do?', wordUz: 'Onangiz nima iş qiladi?', audioId: clip('What does your mother do?') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: Where does your sister lives? Savolda does bor, şuning uçun fe’lga -s qöşilmaydi.',
      pointsUz: ['Inglizçada brother — aka ham, uka ham. Sister — opa ham, singil ham.', 'Is your father …? — Yes, he is. Do you have …? — Yes, I do.', 'His — uning (erkak), her — uning (ayol), their — ularning.'],
    },
  ],
  practice: [
    sample(famReply('w1', 'Do you have any brothers or sisters?', 'Aka-uka yoki opa-singlingiz bormi?', ['Yes, I am.', 'Yes, I have two brothers.', 'He is ten.'], 2)),
    ask(famWho('w2', 'This is my wife. She’s a teacher.', ['Rafiqasi', 'Opasi', 'Onasi'], 1, 'My wife — rafiqam. Opa — sister, ona — mother.')),
    ask(famAsk('w3', 'Opangiz qayerda yaşaydi?', ['Where your sister lives?', 'Where do your sister live?', 'Where does your sister live?'], 3, 'Where + does + your sister + live. Sister — u, şuning uçun does.')),
    ask(famReply('w4', 'How old is your brother?', 'Ukangiz neça yoşda?', ['She’s twelve.', 'He’s twelve.', 'He’s a student.'], 2)),
    { kind: 'listen', id: 'compare', titleUz: 'Savol va javob', textUz: 'Daniel söraydi, Leyla javob beradi: uning bitta ukasi bor.', audioIds: ['Do you have any brothers or sisters?', 'I have one brother.'].map(clip) },
    ask(famGap('w5', 'Daniel has a wife. ___ name is Sara.', ['Her', 'His', 'She'], 1, 'Ism ayolniki: her name. She — «u», egalikni bildirmaydi.')),
    ask(famWho('w6', 'This is my brother. He’s a driver.', ['Otasi', 'Öğli', 'Akasi'], 3, 'Brother — aka yoki uka. Ota — father, öğil — son.')),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz sörang', textUz: 'Danielga uçta savol bering: ukasi neça yoşda, opasi qayerda yaşaydi, onasi nima iş qiladi. Keyin namunalarni tinglang.', audioIds: ['How old is your brother?', 'Where does your sister live?', 'What does your mother do?'].map(clip) },
    ask(famAsk('w7', 'Farzandlaringiz bormi?', ['Do you have any children?', 'Are you have any children?', 'You do have children any?'], 1, 'Do + you + have + any children? Have bilan are işlatilmaydi.')),
    ask(famGap('w8', 'Daniel has a brother. ___ brother is a driver.', ['Her', 'His', 'He'], 2, 'Daniel — erkak, demak uning akasi: his brother.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        famReply('t1', 'Where does your sister live?', 'Opangiz qayerda yaşaydi?', ['She lives in Bukhara.', 'He lives in Bukhara.', 'She is a nurse.'], 1),
        famReply('t1b', 'What does your mother do?', 'Onangiz nima iş qiladi?', ['She’s fine, thanks.', 'He’s a cook.', 'She’s a cook.'], 3),
        famReply('t1c', 'Is your father a doctor?', 'Otangiz şifokormi?', ['Yes, she is.', 'Yes, he is.', 'Yes, he does.'], 2),
      ],
    },
    {
      skill: 'name',
      items: [
        famAsk('t2', 'Akangiz neça yoşda?', ['How old your brother is?', 'How old is your brother?', 'How old does your brother?'], 2, 'How old + is + your brother? Yoş be fe’li bilan söraladi.'),
        famAsk('t2b', 'Onangiz nima iş qiladi?', ['What does your mother do?', 'What your mother does?', 'What do your mother do?'], 1, 'What + does + your mother + do?'),
        famAsk('t2c', 'Otangiz şifokormi?', ['Does your father a doctor?', 'Are your father a doctor?', 'Is your father a doctor?'], 3, 'Kasb be fe’li bilan: your father bitta odam, demak is.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        famWho('t3', 'My son is five years old.', ['Ukasi', 'Öğli', 'Otasi'], 2, 'My son — öğlim. Uka — brother, ota — father.'),
        famWho('t3b', 'My parents live in Canada.', ['Ota-onasi', 'Farzandlari', 'Döstlari'], 1, 'Parents — ota-ona. Farzandlar — children, döstlar — friends.'),
        famWho('t3c', 'We have two daughters.', ['Opalari', 'Öğillari', 'Qizlari'], 3, 'Daughters — qizlar. Öğillar — sons, opalar — sisters.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        famGap('t4', 'Sara is a teacher. ___ school is in Tashkent.', ['His', 'She', 'Her'], 3, 'Sara — ayol: her school.'),
        famGap('t4b', 'Daniel and Sara have two daughters. ___ daughters are at school.', ['Their', 'They', 'Them'], 1, 'Ikki kişi: their daughters — ularning qizlari.'),
        famGap('t4c', 'Daniel is an engineer. ___ office is near the park.', ['He', 'His', 'Her'], 2, 'Daniel — erkak: his office.'),
      ],
    },
  ],
  recovery: [
    famReply('r1', 'Are you married?', 'Oilalimisiz?', ['Yes, I do.', 'Yes, I am.'], 2),
    famAsk('r2', 'Singlingiz bormi?', ['Do you have a sister?', 'Are you have a sister?'], 1, 'Have bilan do keladi: Do you have …?'),
    famWho('r3', 'My grandmother is eighty.', ['Onasi', 'Buvisi'], 2, 'Grandmother — buvi, mother — ona.'),
    famGap('r4', 'My sister is a nurse. ___ name is Leyla.', ['Her', 'His'], 1, 'Sister — ayol: her name.'),
  ],
}

/* ---------- 3. Yangi taniş haqida yoziş ---------- */

const noteItem = maker('a1-ex-m2-write', {
  case: 'Ikki narsani tekşiring: qaysi qator (City, Work, Likes) va undagi ma’lumot.',
  name: 'He va she dan keyin fe’lga -s qöşiladi: lives, works, likes. Kasb esa is a … bilan aytiladi.',
  sound: 'Uç narsaga qarang: gap boşi, ism va joy nomlari, oxirgi belgi.',
  contrast: 'And — va, but — lekin, or — yoki, because — çunki. Özbekça gapdagi boğlovçini toping.',
})
const note = (no: string, said: string, options: string[], key: number, why: string) => noteItem(no, 'case', 'Leyla haqidagi gapni tinglang. Daftarga nima deb yozasiz?', options, key, why, said)
const toSentence = (no: string, who: string, row: string, options: string[], key: number, why: string) => noteItem(no, 'name', `Daftarda ${who} haqida yozilgan: «${row}» Undan qaysi gap töğri tuzilgan?`, options, key, why)
const spelling = (no: string, options: string[], key: number, why: string) => noteItem(no, 'sound', 'Qaysi gap töğri yozilgan?', options, key, why)
const link = (no: string, uz: string, en: string, options: string[], key: number, why: string) => noteItem(no, 'contrast', `«${uz}» Boş joyga qaysi söz mos? ${en}`, options, key, why)

const write: LetterLesson = {
  ...COMMON,
  id: 'a1-m2-write-about-friend',
  titleUz: 'Yangi taniş haqida yoziş',
  headingUz: 'Daftardagi yozuv',
  upper: 'She',
  lower: 'She',
  goalsUz: {
    case: 'Odam haqida eşitganimni qisqa yozib ola olaman.',
    name: 'Qisqa yozuvdan boşqa odam haqida töğri gap tuza olaman.',
    sound: 'Gapni katta harf va tiniş belgisi bilan töğri yoza olaman.',
    contrast: 'Ikki fikrni and, but yoki because bilan boğlay olaman.',
  },
  skillsUz: { case: 'Eşitib yozib oliş', name: 'Yozuvdan gap tuziş', sound: 'Töğri yozuv', contrast: 'Gaplarni boğlaş' },
  examples: {
    case: example('«She’s from Turkey» — Country: Turkey.', 'She’s from Turkey.'),
    name: example('Work: hospital — She works in a hospital. Fe’lda -s bor.', 'She works in a hospital.'),
    sound: example('Leyla, Turkey, English, Monday — doim katta harf bilan.'),
    contrast: example('But ikki qarama-qarşi fikrni boğlaydi.', 'She likes tea, but she doesn’t like coffee.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Leyla haqida beş gap', textUz: 'Klubga Leyla ham qöşildi. Siz guruh uçun u haqida beş gap yozasiz. Avval qisqa yozib olasiz, keyin gap tuzasiz. Masalan:', audioId: clip('She’s from Turkey.'), phraseEn: 'She’s from Turkey.', phraseUz: 'U Turkiyadan.' },
    {
      kind: 'sounds',
      titleUz: 'Qisqa yozuv va tayyor gap',
      textUz: 'Çapda daftardagi qator, öngda undan tuzilgan gap.',
      noteUz: 'She, he bilan fe’lga -s qöşiladi: I live, lekin she lives.',
      rows: [
        { mark: 'Work', wordEn: 'She works in a hospital.', wordUz: 'U kasalxonada işlaydi.', audioId: clip('She works in a hospital.') },
        { mark: 'Home', wordEn: 'She lives with her sister.', wordUz: 'U opasi bilan yaşaydi.', audioId: clip('She lives with her sister.') },
        { mark: 'Languages', wordEn: 'She speaks Turkish and English.', wordUz: 'U turkça va inglizça gapiradi.', audioId: clip('She speaks Turkish and English.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Yozib bölgaç tekşiring',
      mistakeUz: 'Köp uçraydigan xato: She live in Tashkent. She bor joyda fe’l -s oladi: She lives in Tashkent.',
      pointsUz: ['Gap katta harf bilan boşlanib, nuqta bilan tugaydi.', 'Ism, davlat, şahar, til va hafta kuni katta harf bilan: Leyla, Turkey, English, Monday.', 'Ikki gapni and, but yoki because bilan boğlang.'],
    },
  ],
  practice: [
    sample(note('w1', 'She’s from Turkey.', ['Country: Korea', 'City: Turkey', 'Country: Turkey'], 3, 'Turkey — davlat, şuning uçun Country qatoriga yoziladi.')),
    ask(spelling('w2', ['Leyla is from Turkey.', 'leyla is from Turkey.', 'Leyla is from turkey.'], 1, 'Ism ham, davlat nomi ham katta harf bilan: Leyla, Turkey.')),
    ask(toSentence('w3', 'Leyla', 'City: Tashkent', ['She live in Tashkent.', 'She lives in Tashkent.', 'He lives in Tashkent.'], 2, 'Leyla — she, fe’l -s oladi: She lives.')),
    ask(note('w4', 'She works in a hospital.', ['Work: hospital', 'Work: school', 'Home: hospital'], 1, 'Works in a hospital — kasalxonada işlaydi. Bu Work qatori.')),
    { kind: 'listen', id: 'compare', titleUz: 'Leyla haqida', textUz: 'Uç gapni tinglang. Har birida fe’l oxiridagi -s ga quloq soling: works, lives, speaks.', audioIds: ['She works in a hospital.', 'She lives with her sister.', 'She speaks Turkish and English.'].map(clip) },
    ask(link('w5', 'Leyla çoyni yoqtiradi, lekin qahvani yoqtirmaydi.', 'Leyla likes tea, ___ she doesn’t like coffee.', ['and', 'or', 'but'], 3, 'Lekin — but: ikkinçi fikr birinçisiga zid.')),
    ask(spelling('w6', ['She speaks english.', 'She speaks English.', 'she speaks English.'], 2, 'Til nomi katta harf bilan: English. Gap boşi ham katta harf.')),
    { kind: 'recall', id: 'write-five', titleUz: 'Endi özingiz yozing', textUz: 'Daftaringizga yangi tanişingiz yoki döstingiz haqida beş gap yozing: ismi, qayerdanligi, işi, oilasi, nimani yoqtirişi. Keyin katta harf, nuqta va fe’ldagi -s ni tekşiring. Bu yozuv ilovada tekşirilmaydi. Ikki namuna gap:', audioIds: ['She works in a hospital.', 'She likes tea, but she doesn’t like coffee.'].map(clip) },
    ask(toSentence('w7', 'Leyla', 'Job: nurse', ['She’s a nurse.', 'She a nurse.', 'She’s nurse.'], 1, 'Kasb: she + is + a nurse. Qisqasi: She’s a nurse.')),
    ask(link('w8', 'Leyla turkça va inglizça gapiradi.', 'Leyla speaks Turkish ___ English.', ['but', 'and', 'because'], 2, 'Va — and: ikki fikr qöşib aytiladi.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        note('t1', 'She lives with her sister.', ['Home: alone', 'Home: with her sister', 'Work: with her sister'], 2, 'Lives with her sister — opasi yoki singlisi bilan yaşaydi. Bu Home qatori.'),
        note('t1b', 'She speaks Turkish and English.', ['Languages: Turkish, English', 'Languages: English', 'Country: England'], 1, 'Ikkita til aytildi: Turkish and English.'),
        note('t1c', 'She likes tea, but she doesn’t like coffee.', ['Likes: coffee', 'Doesn’t like: tea', 'Likes: tea'], 3, 'Likes tea — çoyni yoqtiradi. Doesn’t like coffee — qahvani yoqtirmaydi.'),
      ],
    },
    {
      skill: 'name',
      items: [
        toSentence('t2', 'Leyla', 'Languages: English', ['She speak English.', 'He speaks English.', 'She speaks English.'], 3, 'Leyla — she, fe’l -s oladi: speaks.'),
        toSentence('t2b', 'Aziz', 'Work: bank', ['He works in a bank.', 'He work in a bank.', 'She works in a bank.'], 1, 'Aziz — he, fe’l -s oladi: works.'),
        toSentence('t2c', 'Malika', 'Likes: music', ['She like music.', 'She likes music.', 'She’s like music.'], 2, 'Likes — fe’l, yonida is kerak emas.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        spelling('t3', ['Daniel lives in tashkent.', 'daniel lives in Tashkent.', 'Daniel lives in Tashkent.'], 3, 'Ism ham, şahar nomi ham katta harf bilan.'),
        spelling('t3b', ['Is he from Canada?', 'Is he from Canada.', 'is he from Canada?'], 1, 'Savol söroq belgisi bilan tugaydi, gap boşi katta harf.'),
        spelling('t3c', ['We meet on sunday.', 'We meet on Sunday.', 'we meet on Sunday.'], 2, 'Hafta kuni inglizçada doim katta harf bilan: Sunday.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        link('t4', 'Daniel Kanadadan, lekin Toşkentda yaşaydi.', 'Daniel is from Canada, ___ he lives in Tashkent.', ['but', 'or', 'because'], 1, 'Lekin — but: ikkinçi fikr birinçisiga zid.'),
        link('t4b', 'Aziz inglizça öqiydi, çunki Kanadaga bormoqçi.', 'Aziz studies English ___ he wants to go to Canada.', ['but', 'because', 'or'], 2, 'Çunki — because. U sababni bildiradi.'),
        link('t4c', 'Malika hamşira va kasalxonada işlaydi.', 'Malika is a nurse ___ she works in a hospital.', ['or', 'but', 'and'], 3, 'Va — and: ikki fikr qöşib aytiladi.'),
      ],
    },
  ],
  recovery: [
    note('r1', 'She gets up at six.', ['Gets up: 6:00', 'Gets up: 7:00'], 1, 'At six — soat 6 da.'),
    toSentence('r2', 'Aziz', 'City: Bukhara', ['He live in Bukhara.', 'He lives in Bukhara.'], 2, 'He bilan fe’l -s oladi: lives.'),
    spelling('r3', ['I am Aziz.', 'i am Aziz.'], 1, 'I — «men» doim katta harf bilan yoziladi.'),
    link('r4', 'Uyimiz kiçik, lekin çiroyli.', 'Our house is small, ___ it is nice.', ['or', 'but'], 2, 'Lekin — but: ikkinçi fikr birinçisiga zid.'),
  ],
}

/* ---------- 4. Joy va vaqtni yetkaziş ---------- */

const passItem = maker('a1-ex-m2-pass', {
  case: 'Half past six — 6:30. A quarter past five — 5:15. A quarter to eight — 7:45.',
  name: 'Joy sözidan oldingi predlogni eşiting: in front of — oldida, behind — orqasida, next to — yonida, in — içida.',
  sound: 'Uç narsani alohida eşiting: qayerda, qaysi kun, soat neçada.',
  contrast: 'Uç narsani tekşiring: joy, kun va soat. Uçalasi ham özbekça xabardagidek böliş kerak.',
})
const time = (no: string, said: string, options: string[], key: number, why: string) => passItem(no, 'case', 'Danielning ovozli xabarini tinglang. Soat neçada uçraşasiz?', options, key, why, said)
const place = (no: string, said: string, options: string[], key: number, why: string) => passItem(no, 'name', 'Daniel telefon qildi. U qayerda turibdi?', options, key, why, said)
const toUzbek = (no: string, said: string, who: string, options: string[], key: number, why: string) => passItem(no, 'sound', `Danielning xabarini tinglang. ${who} qanday aytasiz?`, options, key, why, said)
const toEnglish = (no: string, who: string, uz: string, options: string[], key: number, why: string) => passItem(no, 'contrast', `${who} yozdi: «${uz}» Danielga qanday aytasiz?`, options, key, why)

const passOn: LetterLesson = {
  ...COMMON,
  id: 'a1-m2-pass-on',
  titleUz: 'Joy va vaqtni yetkaziş',
  headingUz: 'Ovozli xabar',
  upper: '6:30',
  lower: '6:30',
  goalsUz: {
    case: 'Ovozli xabardan uçraşuv vaqtini topa olaman.',
    name: 'Odam qayerda turganini eşitib tuşunaman.',
    sound: 'Inglizça xabardagi joy va vaqtni döstimga özbekça yetkaza olaman.',
    contrast: 'Özbekça xabardagi joy va vaqtni inglizça ayta olaman.',
  },
  skillsUz: { case: 'Uçraşuv vaqti', name: 'Qayerda turibdi', sound: 'Özbekça yetkaziş', contrast: 'Inglizça yetkaziş' },
  examples: {
    case: example('Half past six — olti yarim, 6:30.', 'Let’s meet at half past six.'),
    name: example('In front of — oldida, next to — yonida.', 'I’m in front of the school.', 'I’m next to the bank.'),
    sound: example('Park — joy, five — soat. Soat oldidan at keladi.', 'Meet me at the park at five.'),
    contrast: example('Tartib: Meet + kim bilan + joy + vaqt.', 'Meet Daniel at the park at five.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Ikki döst orasida', textUz: 'Aziz inglizça tuşunmaydi, Daniel esa özbekça bilmaydi. Ular siz orqali uçraşuvni kelişişadi. Daniel Azizga şunday dedi:', audioId: clip('Meet me at the park at five.'), phraseEn: 'Meet me at the park at five.', phraseUz: 'Soat 5 da boğda uçraşaylik.' },
    {
      kind: 'sounds',
      titleUz: 'Soatni eşitiş',
      textUz: 'Past — ötdi, to — qoldi.',
      noteUz: 'Half past six — olti yarim. Half sözini eşitib, soatni bittaga oşirib yubormang.',
      rows: [
        { mark: '6:30', wordEn: 'Let’s meet at half past six.', wordUz: 'Olti yarimda uçraşaylik.', audioId: clip('Let’s meet at half past six.') },
        { mark: '5:15', wordEn: 'Let’s meet at a quarter past five.', wordUz: 'Beşdan çorak ötganda uçraşaylik.', audioId: clip('Let’s meet at a quarter past five.') },
        { mark: '7:45', wordEn: 'Let’s meet at a quarter to eight.', wordUz: 'Sakkizga çorak qolganda uçraşaylik.', audioId: clip('Let’s meet at a quarter to eight.') },
      ],
    },
    {
      kind: 'summary',
      titleUz: 'Esda tuting',
      mistakeUz: 'Köp uçraydigan xato: at Sunday, on five. Soat bilan at, kun bilan on keladi: on Sunday at five.',
      pointsUz: ['Yetkazişda uç narsa: qayerda, qaysi kun, soat neçada.', 'Me sözini almaştiring: Meet me … — Meet Daniel …', 'Aniq eşitmagan bölsangiz, qayta sörang: Can you say that again, please?'],
    },
  ],
  practice: [
    sample(time('w1', 'Let’s meet at six.', ['5:00', '6:00', '7:00'], 2, 'At six — soat 6 da.')),
    ask(toUzbek('w2', 'Meet me at the park at five.', 'Azizga', ['Soat 5 da boğda', 'Soat 9 da boğda', 'Soat 5 da bozorda'], 1, 'The park — boğ, at five — soat 5 da.')),
    ask(place('w3', 'I’m in front of the school.', ['Maktab orqasida', 'Maktab içida', 'Maktab oldida'], 3, 'In front of — oldida. Orqasida — behind, içida — in.')),
    ask(time('w4', 'Let’s meet at half past six.', ['6:30', '5:30', '6:15'], 1, 'Half past six — oltidan yarim soat ötdi, 6:30.')),
    { kind: 'listen', id: 'compare', titleUz: 'Me örniga ism', textUz: 'Birinçi gapni Daniel aytdi, ikkinçisini siz Azizga yetkazasiz. Farqi bitta sözda: me va Daniel.', audioIds: ['Meet me at the park at five.', 'Meet Daniel at the park at five.'].map(clip) },
    ask(toEnglish('w5', 'Aziz', 'Soat 5 da maktab oldida kutaman.', ['Meet Aziz behind the school at five.', 'Meet Aziz in front of the school at five.', 'Meet Aziz in front of the school at nine.'], 2, 'Maktab oldida — in front of the school, soat 5 da — at five.')),
    ask(toUzbek('w6', 'Come to the café on Sunday at three.', 'Azizga', ['Şanba kuni soat 3 da kafega', 'Yakşanba kuni soat 2 da kafega', 'Yakşanba kuni soat 3 da kafega'], 3, 'Sunday — yakşanba, at three — soat 3 da. Şanba — Saturday.')),
    { kind: 'recall', id: 'say-aloud', titleUz: 'Özingiz yetkazing', textUz: 'Aziz yozdi: «Soat 5 da maktab oldida kutaman.» Buni Danielga inglizça, ovoz çiqarib ayting. Joy va soat aytildimi? Keyin namunani tinglang.', audioIds: [clip('Meet Aziz in front of the school at five.')] },
    ask(place('w7', 'I’m next to the bank.', ['Bank yonida', 'Bank içida', 'Bank orqasida'], 1, 'Next to — yonida.')),
    ask(toEnglish('w8', 'Aziz', 'Şanba kuni soat 10 da bozorda uçraşaylik.', ['Meet Aziz at the market on Sunday at ten.', 'Meet Aziz at the market on Saturday at ten.', 'Meet Aziz at the market on Saturday at two.'], 2, 'Şanba — Saturday, kun bilan on. Soat 10 da — at ten.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        time('t1', 'Let’s meet at half past four.', ['3:30', '4:15', '4:30'], 3, 'Half past four — törtdan yarim soat ötdi, 4:30.'),
        time('t1b', 'Let’s meet at a quarter past five.', ['5:15', '5:45', '5:30'], 1, 'A quarter past five — beşdan 15 daqiqa ötdi, 5:15.'),
        time('t1c', 'Let’s meet at a quarter to eight.', ['8:15', '7:45', '8:45'], 2, 'A quarter to eight — sakkizga 15 daqiqa qoldi, 7:45.'),
      ],
    },
    {
      skill: 'name',
      items: [
        place('t2', 'I’m at the bus stop.', ['Avtobus bekatida', 'Avtobus içida', 'Vokzalda'], 1, 'Bus stop — avtobus bekati. Avtobus içida — on the bus.'),
        place('t2b', 'I’m behind the station.', ['Vokzal oldida', 'Vokzal içida', 'Vokzal orqasida'], 3, 'Behind — orqasida.'),
        place('t2c', 'I’m in the library.', ['Kutubxona yonida', 'Kutubxona içida', 'Kutubxona orqasida'], 2, 'In — içida, library — kutubxona.'),
      ],
    },
    {
      skill: 'sound',
      items: [
        toUzbek('t3', 'Meet me at the station at seven.', 'Azizga', ['Soat 7 da vokzalda', 'Soat 11 da vokzalda', 'Soat 7 da bekatda'], 1, 'Station — vokzal, at seven — soat 7 da.'),
        toUzbek('t3b', 'Come to my office on Monday at ten.', 'Malikaga', ['Duşanba kuni soat 2 da ofisga', 'Duşanba kuni soat 10 da ofisga', 'Yakşanba kuni soat 10 da ofisga'], 2, 'Monday — duşanba, at ten — soat 10 da.'),
        toUzbek('t3c', 'The lesson is on Friday at four.', 'Azizga', ['Dars payşanba kuni soat 4 da', 'Dars juma kuni soat 5 da', 'Dars juma kuni soat 4 da'], 3, 'Friday — juma, at four — soat 4 da. Payşanba — Thursday.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        toEnglish('t4', 'Malika', 'Soat 7 da vokzalda kutaman.', ['Meet Malika at the station at six.', 'Meet Malika at the bus stop at seven.', 'Meet Malika at the station at seven.'], 3, 'Vokzal — station, soat 7 da — at seven.'),
        toEnglish('t4b', 'Aziz', 'Juma kuni soat 3 da kutubxonada kutaman.', ['Meet Aziz at the library on Friday at three.', 'Meet Aziz at the library on Monday at three.', 'Meet Aziz at the market on Friday at three.'], 1, 'Juma — Friday, kutubxona — library.'),
        toEnglish('t4c', 'Aziz', 'Soat 6 da bank yonida kutaman.', ['Meet Aziz behind the bank at six.', 'Meet Aziz next to the bank at six.', 'Meet Aziz next to the bank at seven.'], 2, 'Yonida — next to, soat 6 da — at six.'),
      ],
    },
  ],
  recovery: [
    time('r1', 'Let’s meet at nine.', ['5:00', '9:00'], 2, 'Nine — töqqiz. Beş — five.'),
    place('r2', 'I’m at the market.', ['Bozorda', 'Maktabda'], 1, 'Market — bozor, maktab — school.'),
    toUzbek('r3', 'Come to the bank at two.', 'Azizga', ['Soat 10 da bankka', 'Soat 2 da bankka'], 2, 'At two — soat 2 da. 10 — ten.'),
    toEnglish('r4', 'Malika', 'Soat 4 da kafeda kutaman.', ['Meet Malika at the café at four.', 'Meet Malika at the café at five.'], 1, 'Soat 4 da — at four.'),
  ],
}

/* ---------- 5. Yakuniy dars ---------- */

const endItem = maker('a1-ex-m2-final', {
  case: 'Savolning boşini tinglang: Where — joy, What … do — kasb, Do you have — bor yoki yöq.',
  name: 'Kasb va yaşaş joyi do yoki does bilan, yoş esa is bilan söraladi.',
  sound: 'Kenji özi haqida I bilan gapiradi. Siz u haqida he bilan yozasiz, fe’l şunga qarab özgaradi.',
  contrast: 'Joy, kun va soatni alohida eşiting. Half past — yarim.',
})
const endReply = (no: string, said: string, uz: string, options: string[], key: number) =>
  endItem(no, 'case', 'Kenji sizni tanimoqçi. Savolni tinglang: qaysi javob mos?', options, key, `${said} — ${uz} Javob: ${options[key - 1]}`, said)
const endAsk = (no: string, uz: string, options: string[], key: number, why: string) => endItem(no, 'name', `Kenjidan «${uz}» deb söramoqçisiz. Qaysi savol töğri?`, options, key, why)
const endWrite = (no: string, said: string, options: string[], key: number, why: string) => endItem(no, 'sound', 'Kenjini tinglang. U haqida qaysi gap mazmunan ham, yozilişi ham töğri?', options, key, why, said)
const endPass = (no: string, said: string, options: string[], key: number, why: string) => endItem(no, 'contrast', 'Kenjining ovozli xabarini tinglang. Malikaga qanday aytasiz?', options, key, why, said)

const final: LetterLesson = {
  ...COMMON,
  id: 'a1-m2-final',
  titleUz: '«Yangi taniş» yakuniy darsi',
  headingUz: 'Yakuniy dars',
  upper: 'A1',
  lower: 'A1',
  goalsUz: {
    case: 'Yangi odamning savollariga özim javob bera olaman.',
    name: 'Yangi odamdan işi va oilasi haqida söray olaman.',
    sound: 'Eşitganim asosida u haqida töğri gap yoza olaman.',
    contrast: 'U aytgan joy va vaqtni boşqa kişiga yetkaza olaman.',
  },
  skillsUz: { case: 'Savolga javob', name: 'Savol beriş', sound: 'U haqida yoziş', contrast: 'Xabarni yetkaziş' },
  examples: {
    case: example('Where do you live? savoliga I live in … deb javob beriladi.', 'Where do you live?'),
    name: example('Özi haqida: do you. Uning akasi haqida: does your brother.', 'What do you do?', 'What does your mother do?'),
    sound: example('I live … dan He lives … hosil böladi.', 'I live in Samarkand.'),
    contrast: example('The bus stop — bekat, eight — sakkiz.', 'Meet me at the bus stop at eight.'),
  },
  book: [
    { kind: 'goal', titleUz: 'Kenji bilan tanişing', textUz: 'Bu safar yordamsiz: Yaponiyadan kelgan Kenji bilan tanişasiz, u haqida yozasiz va xabarini Malikaga yetkazasiz. Erkin yozuvingiz va gapirişingiz bu yerda baholanmaydi.', audioId: clip('Hi! I’m Kenji. I’m from Japan.'), phraseEn: 'Hi! I’m Kenji. I’m from Japan.', phraseUz: 'Salom! Men Kenjiman. Yaponiyadanman.' },
    { kind: 'summary', titleUz: 'Testdan oldin', mistakeUz: 'Savolda does bölsa, fe’lga -s qöşilmaydi. Darak gapda esa qöşiladi: He lives in Samarkand.', pointsUz: ['Kasb: What do you do? Yaşaş joyi: Where do you live?', 'Ism, şahar va davlat nomi katta harf bilan.', 'Xabarda uç narsa: qayerda, qaysi kun, soat neçada.'] },
  ],
  practice: [
    sample(endReply('w1', 'Where do you live?', 'Qayerda yaşaysiz?', ['I live in Fergana.', 'I’m a student.', 'Yes, I do.'], 1)),
    ask(endWrite('w2', 'I’m from Japan.', ['Kenji is from japan.', 'kenji is from Japan.', 'Kenji is from Japan.'], 3, 'Ism ham, davlat nomi ham katta harf bilan.')),
    ask(endAsk('w3', 'Kasbingiz nima?', ['What you do?', 'What do you do?', 'What does you do?'], 2, 'What + do + you + do? You bilan do keladi.')),
    ask(endReply('w4', 'What do you do?', 'Kasbingiz nima?', ['I’m fine, thanks.', 'I’m from Fergana.', 'I’m a student.'], 3)),
    { kind: 'listen', id: 'compare', titleUz: 'Suhbat boşi', textUz: 'Kenji özini taniştirdi, Leyla unga javob qaytardi.', audioIds: ['Hi! I’m Kenji. I’m from Japan.', 'I’m Leyla. I’m from Turkey.', 'Nice to meet you.'].map(clip) },
    ask(endPass('w5', 'Meet me at the museum at eleven.', ['Soat 11 da muzeyda', 'Soat 7 da muzeyda', 'Soat 11 da bozorda'], 1, 'Museum — muzey, eleven — 11.')),
    ask(endWrite('w6', 'I work in a school.', ['He work in a school.', 'He works in a school.', 'He works in a hospital.'], 2, 'He bilan fe’l -s oladi: works. School — maktab.')),
    { kind: 'recall', id: 'role-play', titleUz: 'Rolli suhbat', textUz: 'Kenji bilan gaplaşayotganingizni tasavvur qiling. Ikki savoliga javob bering, keyin özingiz ikkita savol bering. Özingizni tekşiring: tuşunarli aytdimmi, gaplar tugallanganmi, savolim tartibi töğrimi? Kenjining savollari:', audioIds: ['Where do you live?', 'What do you do?'].map(clip) },
    ask(endAsk('w7', 'Ukangiz qayerda yaşaydi?', ['Where does your brother live?', 'Where does your brother lives?', 'Where your brother live?'], 1, 'Does bor, şuning uçun live qöşimçasiz.')),
    ask(endPass('w8', 'Come to the park on Saturday at half past nine.', ['Yakşanba kuni 9:30 da boğga', 'Şanba kuni 9:30 da boğga', 'Şanba kuni 8:30 da boğga'], 2, 'Saturday — şanba, half past nine — 9:30.')),
  ],
  test: [
    {
      skill: 'case',
      items: [
        endReply('t1', 'Where are you from?', 'Qayerdansiz?', ['I’m a driver.', 'I’m from Fergana.', 'I’m fine, thanks.'], 2),
        endReply('t1b', 'Do you have any brothers or sisters?', 'Aka-uka yoki opa-singlingiz bormi?', ['Yes, I have a sister.', 'Yes, I am.', 'She’s ten.'], 1),
        endReply('t1c', 'What does your mother do?', 'Onangiz nima iş qiladi?', ['He’s a driver.', 'She’s from Fergana.', 'She’s a teacher.'], 3),
      ],
    },
    {
      skill: 'name',
      items: [
        endAsk('t2', 'Opangiz nima iş qiladi?', ['What does your sister do?', 'What do your sister do?', 'What your sister does?'], 1, 'Your sister — u, şuning uçun does: What does your sister do?'),
        endAsk('t2b', 'Öğlingiz neça yoşda?', ['How old your son is?', 'How old does your son?', 'How old is your son?'], 3, 'Yoş is bilan söraladi: How old is your son?'),
        endAsk('t2c', 'Toşkentda yaşaysizmi?', ['Are you live in Tashkent?', 'Do you live in Tashkent?', 'You do live Tashkent?'], 2, 'Live — fe’l, savol do bilan: Do you live …?'),
      ],
    },
    {
      skill: 'sound',
      items: [
        endWrite('t3', 'I live in Samarkand.', ['She lives in Samarkand.', 'He live in Samarkand.', 'He lives in Samarkand.'], 3, 'Kenji — he: He lives in Samarkand.'),
        endWrite('t3b', 'I have two sons.', ['He has two sons.', 'He have two sons.', 'He has two sisters.'], 1, 'He bilan have özgaradi: has. Sons — öğillar.'),
        endWrite('t3c', 'I like green tea.', ['He like green tea.', 'He likes green tea.', 'He doesn’t like green tea.'], 2, 'He likes — u yoqtiradi. Doesn’t like — yoqtirmaydi.'),
      ],
    },
    {
      skill: 'contrast',
      items: [
        endPass('t4', 'Meet me at the bus stop at eight.', ['Soat 8 da vokzalda', 'Soat 8 da bekatda', 'Soat 3 da bekatda'], 2, 'Bus stop — bekat, eight — sakkiz. Vokzal — station.'),
        endPass('t4b', 'Come to the library on Tuesday at two.', ['Payşanba kuni soat 2 da kutubxonaga', 'Seşanba kuni soat 10 da kutubxonaga', 'Seşanba kuni soat 2 da kutubxonaga'], 3, 'Tuesday — seşanba, Thursday — payşanba. At two — soat 2 da.'),
        endPass('t4c', 'Meet me in front of the bank at half past five.', ['5:30 da bank oldida', '5:30 da bank orqasida', '4:30 da bank oldida'], 1, 'In front of — oldida, half past five — 5:30.'),
      ],
    },
  ],
  recovery: [
    endReply('r1', 'How are you?', 'Qalaysiz?', ['I’m fine, thanks.', 'I’m from Fergana.'], 1),
    endAsk('r2', 'Qizingiz bormi?', ['Are you have a daughter?', 'Do you have a daughter?'], 2, 'Have bilan do keladi.'),
    endWrite('r3', 'I speak Japanese and English.', ['He speak Japanese and English.', 'He speaks Japanese and English.'], 2, 'He bilan fe’l -s oladi: speaks.'),
    endPass('r4', 'Come to the café at one.', ['Soat 1 da kafega', 'Soat 9 da kafega'], 1, 'At one — soat 1 da. 9 — nine.'),
  ],
}

export const A1_M2: readonly LetterLesson[] = [meet, family, write, passOn, final]
