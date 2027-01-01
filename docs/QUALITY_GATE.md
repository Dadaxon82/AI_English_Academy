# Sifat darvozasi: har dars uchun tekshiruv yozuvi

Keyingi darajaga faqat shu jadvaldagi dars «o'tdi» yoki «inson tekshiruvi kerak» deb yozilgach o'tiladi.
Tekshirilmagan narsa «o'tdi» deyilmaydi.

## Nima tekshiriladi

1. **Matn:** ingliz tili tabiiymi, o'zbekcha tarjima aniqmi, daraja mosmi.
2. **Savol va kalit:** javob bittami, «Not Given» matndan aniq chiqadimi, kalit o'rni aralashganmi.
3. **Manba:** matn yoki suhbatga tayanadigan savol darsdan tashqarida ham manbasi bilan chiqadimi.
4. **Audio:** yozuv bormi, yo'q bo'lsa bu ochiq aytilganmi.
5. **Ishlashi:** avtomatik testlar, sayt va ilova uchun bir xil JSON.

## A0, 1–7-kun

| Kun | Matn va kalit (AI o'qib chiqdi) | Topilgan va tuzatilgan | Holat |
|---|---|---|---|
| 1 | ha | `a0-ex-l1-02` topshirig'i «harflab yozing» der edi, kalit esa bitta so'z; matndagi e-mail begona haqiqiy domenda edi | inson tekshiruvi kerak |
| 2 | ha | `a0-ex-g2-07`: «I'm 20 years old» qabul qilinadiganlar ro'yxatida yo'q edi | inson tekshiruvi kerak |
| 3 | ha | `a0-ex-r3-05`: «is lost in a bus» g'ayritabiiy ingliz tili | inson tekshiruvi kerak |
| 4 | ha | `a0-ex-r4-05`: suratda yo'qligi «False» ham, «Not Given» ham bo'lishi mumkin edi | inson tekshiruvi kerak |
| 5 | ha | `a0-ex-r5-05`: taomnomada yo'q taom «False» deb ham tushunilardi; «I want…» xushmuomala buyurtma deb o'rgatilgan edi; ofitsiant «What do you want?» der edi; pul birligi «som» ga keltirildi | inson tekshiruvi kerak |
| 6 | ha | qo'shimcha mashqdagi «I rest tomorrow» o'rniga «See you tomorrow!» | inson tekshiruvi kerak |
| 7 | ha | xato topilmadi | inson tekshiruvi kerak |

## A0.1 Alifbo

| Dars | Savol | Matn va kalit (AI o'qib chiqdi) | Holat |
|---|---|---|---|
| `a0-p1-letter-a` | o'zgarmadi | ha | inson tekshiruvi kerak |
| `a0-p1-letter-e`, `-i`, `-o`, `-u` | har birida 6 mashq, 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |
| `a0-p1-set-bcd`, `-fgh`, `-jkl`, `-mnp`, `-qrs`, `-tvw`, `-xyz` | har birida 7 mashq, 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |
| `a0-p1-mix-1`, `-2`, `-3` | har birida 7 mashq, 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |
| `a0-p1-final` | 27 mashq (26 harfning har biriga bittadan va bitta harflab aytilgan ism), 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |

Yakuniy testda dars to'rt ko'nikma isbotlanganda yakunlanadi. 26 harfning natijasi mashq hisobida ko'rinadi («27 tadan
nechtasi birinchi urinishda»), lekin dars yakunlanishiga shart qilib qo'yilmagan.

## A0.2 Tovushlar

| Dars | Savol | Matn va kalit (AI o'qib chiqdi) | Holat |
|---|---|---|---|
| `a0-p2-short-vowels`, `-blend`, `-sh-ch`, `-th`, `-final` | har birida 7 mashq (yakuniyda 8), 12 test savoli, 4 tiklanish savoli; kalitlar yozuvning transkripsiyasi bilan avtomatik solishtirilgan | ha | inson tekshiruvi kerak |

Yakuniy testda oldingi darslarda bo'lmagan 8 ta so'z bor: jam, hen, mud, fix, wet, math, shelf, chin.

**Ovoz (A0.1 va A0.2).** 241 yozuv: 218 tasi model bilan yaratilgan, 23 tasi (harflab aytilgan so'z va ismlar) shu yozuvlardagi harf
nomlaridan ulangan. Hammasi sintezlangan: Kokoro-82M, `af_bella` ovozi. Har yozuvni alohida nutq tanuvchi model eshitib,
kutilgan fonemalar bilan solishtirgan (`scripts/letter_audio.py`, «Harf audiosi» ishi logi). Shu tekshiruvda birinchi
to'plam rad etildi: yakka unlilar oldida begona undosh bor edi. Endi harf nomi ibora ichidan, yakka tovush tekshirilgan
so'zdan kesib olinadi (/ɪ/ «six» so'zidan), kuchsiz f, v, p bilan boshlanadigan so'zlar esa qisqa gapdan.

A0.2 so'zlari uchun yana bir o'lchov qo'shildi: yozuv unlisi boshqa so'zdan (pan va pen) qancha uzoq. «nut» va «sit» shu sababli
olib tashlandi. Tanuvchi model unlisini aniq ajrata olmagan, **birinchi navbatda inson eshitishi kerak bo'lgan** so'zlar: big, bug, hut, mud,
shut, fix, ship, math, cash, bath, fan, fun, net, chess.

**Inson eshitishi kerak bo'lgan boshqa yozuvlar:** yakka tovushlar `a0-p1-09` /æ/, `-10` /p/, `-19` /ɛ/, `-20` /ɪ/, `-21` /ɑ/,
`-22` /ʌ/ (model bunday qisqa bo'lakni baholay olmaydi) `-68` desk, `-70` city, `-78` fish, `-117` photo, `-125` quiet, `-139` video, `-153` yes, `-156` zero va `-07` hat, `-44` no, `-46` on, `-55` up, `-59` bus, `-60` cup
(model unlini biroz boshqacha eshitdi).

## A0.3 Narxni aytib berish va A0 yakuniy testi

| Dars | Savol | Matn va kalit (AI o'qib chiqdi) | Holat |
|---|---|---|---|
| `a0-p3-mediate-price` | 7 mashq, 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |
| `a0-p3-final` | 7 mashq, 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |

Yakuniy testda anketa to'ldirish va o'zini og'zaki tanishtirish baholanmaydi: ular 1-kun vazifalarida (`a0-w1-form-name`,
`a0-s1-hello`) qolgan. Bu darsning maqsad kartasida ham yozilgan.

**Ovoz.** 35 yangi yozuv (`a0-p1-245`…`-279`: 4 so'z va 31 gap), jami 276. Nutq tanuvchi model hammasini kutilgan matnga yaqin
eshitdi. Inson eshitishi kerak: `-248` banana (model oxirini boshqacha eshitdi), `-268` «Where is the bus?» (bus unlisi) va
narx gaplaridagi thousand som.

## A1, 1–7-kun va namunaviy imtihon

| Kun | Matn va kalit (AI o'qib chiqdi) | Topilgan va tuzatilgan | Holat |
|---|---|---|---|
| 1 | ha | gapirish topshirig'i o'quvchining haqiqiy telefon raqamini so'rardi, endi o'ylab topilgan raqam | inson tekshiruvi kerak |
| 2 | ha | yozma ish «my mother» ni talab qilardi, holbuki istalgan qarindosh mumkin; «Who is your grandmother?» g'alati savol edi; otni takrorlamaslik misolida ot takrorlangan edi | inson tekshiruvi kerak |
| 3 | ha | saralash mashqi «matnga ko'ra» der edi, matn esa ko'rinmasdi; «fe'l -siz qoladi» noaniq qoida | inson tekshiruvi kerak |
| 4 | ha | yozma ish «under» so'zini majbur qilardi, holbuki predlogni o'quvchi tanlaydi | inson tekshiruvi kerak |
| 5 | ha | «like dan keyin doim -ing» noto'g'ri qoida edi (like to cook ham to'g'ri); a/an qoidasida «oldingi tovush» yozilgan edi | inson tekshiruvi kerak |
| 6 | ha | `a1-ex-g6-01` va `a1-d6-dc-01`: «can» ham, «can't» ham to'g'ri bo'lishi mumkin edi; «can not» o'rniga «cannot» | inson tekshiruvi kerak |
| 7 | ha | «My brother and I» uchun «they» deyilgan edi (to'g'risi we); yozma ish «station» so'zini majbur qilardi | inson tekshiruvi kerak |
| Imtihon | ha | yozma topshiriq bu modulda o'rgatilmagan zamonlarni so'rardi (Past Simple, Present Continuous) | inson tekshiruvi kerak |

**Tinglash yozuvlari (A0 va A1).** 15 suhbat Kokoro-82M bilan qayta yozildi: har so'zlovchining o'z ovozi bor, tezlik A0 da
daqiqasiga 85–125, A1 da 119–147 so'z (ism yorliqlarisiz). Gaplarning vaqti yozuvdan olingan; ilgari matndagi vaqt yozuvga to'g'ri
kelmasdi. Nutq tanuvchi model (Whisper) ismlardan boshqa hamma so'zni to'g'ri eshitdi. **Inson eshitishi kerak:** o'zbekcha ismlar
(Javlon, Gulnora Saidova, Bekzod, Dilnoza, Farrukh) va sekinlashtirilgan ovozning tabiiyligi. B1–C1 suhbatlarida yozuv hali yo'q.

## A1 «Yangi tanish» (A1.M2)

| Dars | Savol | Matn va kalit (AI o'qib chiqdi) | Holat |
|---|---|---|---|
| `a1-m2-meet`, `-ask-family`, `-write-about-friend`, `-pass-on`, `-final` | har birida 7 mashq va 1 namuna, 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |

Joy, kun va soat so'raladigan 18 savolda kalit yozuv matni bilan avtomatik solishtirilgan: qolgan variantlarning hech biri mos kelmaydi.
Erkin yozuv (beshta gap) va rolli suhbat shu darslarda bor, lekin ilova ularni baholamaydi. Bu darsning o'zida ham yozilgan.

**Ovoz.** 67 gap, ikki ovoz: ayol (`af_bella`) va erkak (`am_michael`). Nutq tanuvchi model barchasini eshitdi va kutilgan
fonemalarga yaqin deb baholadi. **Birinchi navbatda inson eshitishi kerak:** «Let’s meet …» gaplari (`a0-p1-313` … `-317`, model
ba'zisida «Let’s» oxiridagi s ni eshitmadi) va `a0-p1-323` «library».

## A1 «Kundalik ehtiyoj» (A1.M3)

| Dars | Savol | Matn va kalit (AI o'qib chiqdi) | Holat |
|---|---|---|---|
| `a1-m3-shop`, `-bus`, `-pharmacy`, `-pass-on`, `-final` | har birida 7 mashq va 1 namuna, 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |

Narx, avtobus raqami, tushish joyi va dori tartibi so'raladigan 42 savolda kalit yozuv matni bilan avtomatik solishtirilgan.
Dorixona darsida dori nomi va davolash maslahati yo'q, maqsad kartasida «haqiqiy dorini shifokor aytganidek iching» deb yozilgan.

**Ovoz.** 74 yangi gap, shu ikki ovozda. Nutq tanuvchi model barchasini kutilgan so'zlarga yaqin eshitdi; sonlar (thirty, forty, sixteen)
aniq. **Birinchi navbatda inson eshitishi kerak:** `a0-p1-403` (library), `-353` (seventy), `-374` (next stop).

## A1 «Joy va vaqt» (A1.M4)

| Dars | Savol | Matn va kalit (AI o'qib chiqdi) | Holat |
|---|---|---|---|
| `a1-m4-directions`, `-timetable`, `-message`, `-pass-on`, `-final` | har birida 7 mashq va 1 namuna, 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |

Vaqt, yo'l raqami va yo'nalish so'raladigan 42 savolda kalit yozuv matni bilan avtomatik solishtirilgan. E'lonlardagi vaqtlar o'quv
misoli, darsning o'zida ham shunday yozilgan.

**Ovoz.** 62 yangi gap (`a0-p1-421`…`-482`), shu ikki ovozda. Nutq tanuvchi model barchasini kutilgan so'zlarga yaqin eshitdi; soat va
platforma raqamlari alohida ko'rib chiqildi. Inson qulog'i bilan hali tekshirilmagan.

## A2, 1–7-kun

| Kun | Matn va kalit (AI o'qib chiqdi) | Topilgan va tuzatilgan | Holat |
|---|---|---|---|
| 1 | ha | suhbatda Jasur «o'ynamadim» deb, keyin o'yin o'n daqiqada to'xtaganini aytardi; undosh ikkilanishi qoidasi «visit → visited» ga to'g'ri kelmasdi | inson tekshiruvi kerak |
| 2 | ha | yozma ishda «One day …» bilan boshlash mumkin deyilgan, tahlil esa «When I was» ni talab qilardi; tarjimada to'g'ri javoblar yetishmasdi | inson tekshiruvi kerak |
| 3 | ha | «ikki bo'g'inli sifatlarga more» qoidasi darsning o'zidagi quieter va friendlier ga zid edi | inson tekshiruvi kerak |
| 4 | ha | «probably» ga «balki» deb tarjima berilgan; «in your next holiday», «with thirty-four degrees», «going to arrive» g'alati iboralar edi | inson tekshiruvi kerak |
| 5 | ha | «Have you ever …?» savoli talab qilinardi, lekin topshiriqda aytilmagan; Istanbulga parvoz vaqti haqiqatga yaqinlashtirildi | inson tekshiruvi kerak |
| 6 | ha | «cough» ot deb berilib, fe'l sifatida izohlangan; «because» talabi topshiriqda yo'q edi | inson tekshiruvi kerak |
| 7 | ha | «two waters» xato deb berilgan, og'zaki nutqda u uchraydi; «on a low fire»; «There's no milk» va shunga o'xshash to'g'ri javoblar qabul qilinmasdi | inson tekshiruvi kerak |

**Yozma ish tahlili (hamma daraja, sayt va Android).** Telefon klaviaturasidagi egri apostrof (didn’t) va qisqartmalar (I've, won't)
«topilmadi» deb hisoblanib, ball kamayardi. Endi «didn't», «didn’t» va «did not» bir xil.

**Tinglash yozuvlari.** 7 suhbat Kokoro-82M bilan yozildi, har so'zlovchining o'z ovozi bor, tezlik daqiqasiga 137–153 so'z. Nutq
tanuvchi model (Whisper) ismlar va joy nomlaridan boshqa hamma so'zni to'g'ri eshitdi. **Inson eshitishi kerak:** Dilshod, Anvar, Nigora,
Khorezm, Fergana va «som». Matn endi A1 dagidek birinchi eshitishdan keyin ochiladi, «Hozir oçiş» tugmasi qoladi.

## A2 «Uchrashuvni kelishish» (A2.M2)

| Dars | Savol | Matn va kalit (AI o'qib chiqdi) | Holat |
|---|---|---|---|
| `a2-m2-voice-message`, `-suggest-time`, `-reply`, `-pass-on`, `-final` | har birida 7 mashq va 1 namuna, 12 test savoli, 4 tiklanish savoli | ha | inson tekshiruvi kerak |

Kun, soat va joy so'raladigan 18 savolda kalit yozuv matni bilan avtomatik solishtirilgan: rad etilgan vaqt (masalan, «not at five»)
variantlarda bo'lsa ham kalit bo'la olmaydi. Erkin yozuv va og'zaki javob baholanmaydi.

**Ovoz.** 60 yangi gap (`a0-p1-483`…`-542`), shu ikki ovozda, ko'pi ikki-uch gapli ovozli xabar. Nutq tanuvchi model natijasi ish
jurnalida; inson qulog'i bilan hali tekshirilmagan.

## Barcha darajalar

Daraja imtihoni va sakrash testi savollarida variantlar aralashtirilmagan edi: to'g'ri javob deyarli doim birinchi yoki ikkinchi
o'rinda turardi. Endi olti darajada ham aralashtiriladi va test buni qo'riqlaydi (`src/test/content-audit.test.ts`).

Barcha darajalarda: 130 ta o'qish va tinglash savolida manba havolasi (`passageId`) yo'q edi, shuning uchun
ular Xatolar ro'yxatida matnsiz chiqardi. Endi havola kontent yig'ilganda qo'yiladi, test buni qo'riqlaydi
(`src/test/question-source.test.tsx`).

## Hali tekshirilmagan

- Ingliz tilida so'zlashuvchi yoki o'qituvchi A0 matnlarini o'qimagan.
- Tinglash yozuvlarini hech kim quloq bilan eshitib tasdiqlamagan.
- Harf darslari yozuvlarini hech kim quloq bilan eshitib tasdiqlamagan.
- Mikrofon va haqiqiy telefondagi ko'rinish.
