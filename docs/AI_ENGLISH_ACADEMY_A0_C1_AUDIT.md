# AI English Academy: A0–C1 auditi

| | |
|---|---|
| Sana | 2026-12-26 — 2026-12-27 |
| Tarmoq va commit | `a0-c1-electronic-textbook-v3`, tekshirilgan commit `4650f48` |
| Hisoblash buyrug'i | `node scripts/audit-content.mjs` (kontentni manbadan yig'ib sanaydi, taxminan 3 soniya) |
| Har dars va topshiriq | [`docs/audit/a0-c1-kontent.csv`](audit/a0-c1-kontent.csv) (skript yaratadi) |
| Har topilma, sahifa va ekran | [`docs/audit/a0-c1-topilmalar.csv`](audit/a0-c1-topilmalar.csv) |
| O'quv xaritasi | [`docs/AI_ENGLISH_ACADEMY_A0_C1_CURRICULUM.md`](AI_ENGLISH_ACADEMY_A0_C1_CURRICULUM.md) |
| Sinov darsi hisoboti | [`docs/AI_ENGLISH_ACADEMY_A0_PILOT_REPORT.md`](AI_ENGLISH_ACADEMY_A0_PILOT_REPORT.md) |

## 1. Xulosa

1. Loyiha egasining jadvalidagi barcha sonlar joriy commitda ham **bir xil chiqdi**, farq yo'q.
2. Auditda sakkizta P0 nuqson topildi, sakkizalasi tuzatildi. Olti tasi Android ilovasida: A0 urinishlari va darajasi yo'qolishi (F-01),
   fon sinxroni javobni o'chirib yuborishi (F-02), yiqilgan test bilan kunning yakunlanishi (F-03), ko'rsatilgan javobning
   to'g'ri deb sanalishi (F-04), yangi telefon serverdagi natijani bo'sh holat bilan almashtirishi (F-33), bir telefonda ikki
   hisob aralashishi (F-34). Bittasi ikkala platformada: navbatdagi eskirgan nusxa serverni ortga qaytarishi (F-35). Bittasi
   vebda: serverni o'qiy olmagan qurilma undagi rejani bosib ketishi (F-51).
3. **Ochiq qolgani:** ish oxiridagi mustaqil kod ko'rigi sinxronda yana 10 ta kamchilik topdi (F-68 … F-77), ular hali
   **tuzatilmagan**. Ikkitasi kam uchraydigan P0: ikki qurilma bir vaqtda saqlaganda natija yo'qolishi mumkin (F-71, F-73).
4. Vebda natija serverga o'zi yuborilmasdi, faqat Sozlamalardagi tugma yoki hisobdan chiqish yuborardi (F-46). Tuzatildi.
5. To'g'ri javob xato deb baholanardi: qisqartmalar (F-60), ro'yxatda yo'q to'g'ri tarjima (F-61), kaliti xato savol (F-62).
   Topilgan holatlar ikkala platformada tuzatildi, erkin tarjimaning ildiz muammosi qaror kutmoqda.
6. Barcha darajalarda javob kaliti taxmin qilinadigan o'rinda turibdi va variantlar ekranda ham shu tartibda chiqadi (F-06).
7. Server orqali begona hisobga kirish yo'li topilmadi: shaxsiy jadvallarning hammasida RLS bor. Bu xulosa SQL fayllarini
   o'qishga tayanadi, SQL testlari shu kompyuterda bajarilmadi (`psql` yo'q).
8. **Til ekspertizasi o'tkazilmagan.** Avtomatik tekshiruv kalit, ID va tuzilishni ko'radi, iboraning tabiiyligini emas.

## 2. Sonlar

| Daraja | Dars kuni | Mashqlar | Audiosi bor tinglash darslari | Daraja sinov imtihoni | Lug'at | Yozish | Gapirish |
|---|---:|---:|---:|---|---:|---:|---:|
| A0 | 7 | 217 | 0/7 | Yo'q | 84 | 7 | 21 |
| A1 | 7 | 238 | 7/7 | Bor | 84 | 7 | 21 |
| A2 | 7 | 238 | 0/7 | Yo'q | 84 | 7 | 21 |
| B1 | 7 | 218 | 0/7 | Yo'q | 84 | 7 | 21 |
| B2 | 7 | 217 | 0/7 | Yo'q | 84 | 7 | 21 |
| C1 | 7 | 217 | 0/7 | Yo'q | 84 | 7 | 21 |
| **Jami** | **42** | **1 345** | **7/42** | **1/6** | **504** | **42** | **126** |

- **Audio fayllar soni 8**, audio bilan qamralgan **darslar soni 7**. Sakkizinchi fayl A1 sinov imtihoniniki.
- Sinov imtihonidagi 8 ta mashq 1 345 ga kirmaydi.
- Bo'limlar bo'yicha (grammatika / o'qish / tinglash / kun testi): A0 63/56/42/56, A1 80/60/42/56, A2 84/56/42/56,
  B1 64/56/42/56, B2 63/56/42/56, C1 63/56/42/56.
- Veb manbasi va Android JSON fayllari solishtirildi: ID, variant va kalitlarda **0 ta farq**.
- Jadval sinov darsi qo'shilishidan oldingi holatni ko'rsatadi. Sinov darsining savollari alohida sanaladi.

## 3. Qayta tekshirilgan holatlar

### 3.1. Alifbo

26 harfdan nomi IPA bilan berilgani 8 ta (A, E, G, H, I, J, R, Y), katta-kichik jufti 0 ta, yozilishi 0 ta, mashqda
qatnashgani 6 ta (C, D, E, F, G, Z), 2–7-kunlarda takrorlangani 0 ta. I, Q, U, V, X harflaridan boshlangan so'z yo'q.
Demak A0 da harfni o'rganish va eslab qolishni **kuzatib bo'lmaydi**.

### 3.2. Javob kalitining o'rni

| Daraja | Savollar | Manbadagi o'rin 1 / 2 / 3 / 4 | Ekrandagi o'rin |
|---|---:|---|---|
| A0 | 69 | 69 / 0 / 0 / 0 | Bir xil |
| A1 | 62 | 28 / 25 / 9 / 0 | Bir xil |
| A2 | 69 | 6 / 52 / 11 / 0 | Bir xil |
| B1 | 72 | 7 / 53 / 12 / 0 | Bir xil |
| B2 | 72 | 6 / 55 / 11 / 0 | Bir xil |
| C1 | 72 | 11 / 57 / 4 / 0 | Bir xil |

Ekrandagi tartib har savolni `ExerciseRunner` da chizib o'lchandi. Muammo A0 va C1 bilan cheklanmaydi: A2, B1 va B2 da ham
savollarning 74–76 foizida kalit ikkinchi o'rinda, to'rtinchi o'rinda esa hech qachon emas.

### 3.3. Matnga bog'lanmagan 29 ta hukm

A0 da 7 ta, A2 da 1 ta, B1, B2 va C1 da 7 tadan. ID lar: `a0-ex-t1-08` … `a0-ex-t7-08`, `a2-ex-t1-08`, `b1-ex-t1-08` …
`b1-ex-t7-08`, `b2-ex-t1-08` … `b2-ex-t7-08`, `c1-ex-t1-08` … `c1-ex-t7-08`. Har biri o'qib chiqildi:

- 29 tasining hammasi qoida yoki til haqidagi hukm, manba matni talab qilmaydi;
- topshiriq matnining o'zi ham «töğrimi yoki xatomi» deb so'raydi, uchinchi javob esa ekranda ortiqcha chiqardi;
- kalitlardan 15 tasi «to'g'ri», 14 tasi «noto'g'ri», birortasi «Not Given» emas. Shuning uchun ikki javobga o'tish eski
  natijalarni buzmaydi.

Aksincha holat ham topildi: A1 kun testlaridagi 13 savol (`a1-ex-t1-05` … `a1-ex-t7-07`) matn yoki suhbatga tayanadi, lekin
manbasi ekranda yo'q edi (F-53). Endi manba savolning yonida turadi. Manbaga bog'langan savollar jami 436 ta,
har biri mavjud matn yoki suhbatga olib borishini test tekshiradi (`question-source.test.tsx`, `ContentRepositoryTest`).

### 3.4. Topshiriq matni, kalit va qabul qilinadigan javoblar

| Nima tekshirildi | Qanday | Natija |
|---|---|---|
| Takrorlanmas topshiriq matnlari, A0–C1 | O'qib chiqildi | A0–A1 da buzilgan gaplar tuzatildi (F-56). A0, A2–C1 da javobni aytib qo'yadigan 35 topshiriq bor (F-59) |
| A1 ning hamma savoli, kaliti va izohi | O'qib, matn bilan solishtirildi | 1 xato kalit, 1 ikki javobli savol, 10 dan ortiq noaniq izoh tuzatildi (F-56, F-62) |
| Kaliti «Not Given» bo'lgan 38 savol, A0, A2–C1 | Fikr va izoh solishtirildi | Zid kalit topilmadi, 4 izoh savolga mos emas edi, tuzatildi |
| 83 ta o'zbekcha → inglizcha tarjima | 129 qisqartma variant haqiqiy tekshiruvchiga berildi | 23 savolda to'g'ri variant rad etildi, tuzatishdan keyin 0 (F-60) |
| Bo'sh joyli 209 savol | 81 variant tekshiruvchiga berildi | 5 savolda rad etildi, tuzatishdan keyin 0 (F-60) |
| 119 tarjimaning javoblar ro'yxati | Ko'zdan kechirildi | A0–A2 to'ldirildi, B1–C1 da faqat aniq topilganlari (F-61) |

A0 va A2–C1 darajalarida qolgan izoh va kalitlar **to'liq o'qilmagan**.

### 3.5. Audio va nutq sintezi

- 35 tinglash darsi va 504 lug'at yozuvi qurilmaning nutq sinteziga bog'liq.
- Brauzerda inglizcha ovoz bo'lmasa `speechSynthesis` boshqa ovozni tanlashi yoki jim qolishi mumkin. Ilova buni
  o'quvchiga aytmaydi (F-11).
- Oflaynda: A1 audio fayllari bir marta ochilgandan keyin keshdan ishlaydi (`aea-audio`, 40 ta faylgacha). Qolgan
  darslar o'rnatilgan ovozga bog'liq.
- Bu kompyuterdagi ovoz o'chirilgan qurilma holati kod bo'yicha tekshirildi, haqiqiy qurilmada **Tekshirilmadi**.

### 3.6. Yurak, XP, ketma-ket javob va takror qayerda hisoblanadi

| Nima | Veb | Android | Serverda |
|---|---|---|---|
| Parametrlar | `src/lib/gameConfig.ts` | `data/GameConfig.kt`, `res/raw/game_manifest.json` | — |
| Yurak va ketma-ket javob | `src/lib/gameCore.ts` (`afterAttempt`, `refillHearts`) | `domain/GameLogic.kt` | Faqat saqlanadi, tekshirilmaydi |
| Takror bonusi (8 ta) | `afterReview` | `GameLogic.afterReview` | Faqat saqlanadi |
| XP | `xpForAttempt`, `xpGain`: to'g'ri javob 6 + 2 × qiyinlik, xato 1 | Xuddi shunday | Faqat saqlanadi |
| Birlashtirish | `src/lib/merge.ts` | `domain/Merge.kt` | — |

Amaldagi qoida: 5 yurak, xato −1, har 30 daqiqada +1, 5 ta ketma-ket to'g'ri javob +1, 0 yurakda 8 takror +1. Taklif qilingan
qoidadan farqi F-07 da.

### 3.7. Yozish va gapirish bahosi

| Mezon | Kim baholaydi | Nima tekshiriladi |
|---|---|---|
| So'z soni, majburiy iboralar, gap uzunligi | Avtomatik qoida (`analyze.ts`) | Shakliy belgilar |
| Ayrim keng tarqalgan xatolar | Avtomatik qoida | Ro'yxatdagi qoliplar. Sinovda xatoli matndan 0 ta xato topildi |
| Ravonlik va nutq uzunligi | Avtomatik qoida | So'z soni va vaqt. Ma'nosiz nutq ham 5/5 oldi |
| Talaffuz | Baholanmaydi | «Taxminiy moslik» faqat tanilgan so'zlarni solishtiradi |
| Mazmun, mantiq, uslub, tushunarlilik | **Hech kim** | Mutaxassis tekshiruvi jarayoni loyihada yo'q |
| AI izohi | Ixtiyoriy, server kaliti bo'lsa | Bu auditda **Tekshirilmadi** |

## 4. Topilmalar

Ustuvorlik: P0 — ma'lumot yo'qolishi yoki noto'g'ri baholash, P1 — darsga yoki dalilga jiddiy ta'sir, P2 — uslubiy yoki
platforma farqi, P3 — kichik matn kamchiligi.

Jami 77 ta: 48 tasi tuzatildi, 8 tasi qisman (faqat sinov darsida yoki topilgan joylarda), 21 tasi ochiq. Ochiqlarining 10 tasi
oxirgi kod ko'rigidan (F-68 … F-77), 11 tasi loyiha egasining qarorini yoki alohida ishni kutmoqda.

| # | Platforma | Ustuvorlik | Topilma | Dalil | Yechim | Qayta sinov |
|---|---|---|---|---|---|---|
| F-01 | Android | P0 | **A0 darajasi ro'yxatda yo'q**<br>`data/ContentModels.kt:22` | A0SyncTest: 2 testdan 2 tasi o'tmadi (o'zgarishdan oldin) | Levels.ALL ga A0 qo'shish; serverdan o'qish testi | Tuzatildi. A0SyncTest o'tdi (oldin 2 dan 2 tasi yiqilgan). Emulyatorda A0 hisobi bilan darslar, sinxron va qayta ochish ishladi |
| F-02 | Android | P0 | **Fon sinxroni javobni o'chirib yuborishi**<br>`store/AppStore.kt:462` | Sinxron tugagach xotiradagi holat diskdagi eski nusxaga almashtiriladi; saqlash 500 ms kechikadi | Diskdagi holatni joriy holat bilan birlashtirish | Tuzatildi. AppStore va ReconcileTest o'tdi. Emulyatorda ketma-ket javoblar yo'qolmadi (13 javob, 0 takror, 0 yo'qolgan) |
| F-03 | Android | P0 | **Kun testi bali tekshirilmaydi**<br>`ui/runner/ExerciseFragment.kt:1011` | DayComplete foizdan qat'i nazar yuboriladi, foiz esa faqat javob berilgan savollardan olinadi (bitta to'g'ri javob = 100 %), xatodan keyin o'sha savol test ichida qayta beriladi; veb LearningPath.tsx:515 da passScore talab qilinadi | Faqat o'tish balidan yuqori natijada kunni yakunlash | Tuzatildi. Emulyatorda tasdiqlandi: 25 % natijada kun ochiq qoldi (eski versiyada 46 % bilan yopilgan edi) |
| F-04 | Android | P0 | **«Javobni ko'rsatish» to'g'ri javob deb sanaladi**<br>`ui/runner/ExerciseFragment.kt:162` | Tugma tarjima maydoniga birinchi to'g'ri javobni yozadi, keyingi tekshiruv uni to'g'ri deb oladi va XP beradi | Yordam bilan ochilgan javobni mustaqil natija deb sanamaslik | Tuzatildi. Emulyatorda tasdiqlandi: javob ko'rsatilganda urinish, XP va yurak o'zgarmadi (26 / 129 / 5) |
| F-05 | Veb, Android | P1 | **Matnsiz hukm uch javob bilan ko'rsatiladi**<br>`*-ex-t*-08 (29 ta)` | 253 ta TFNG savolidan 29 tasida manba matni yo'q; «Not Given» javobi hech birida kalit emas. Har biri mazmunan ko'rildi: hammasi qoida haqidagi hukm | Ekranda ikki javob: «To'g'ri / Noto'g'ri»; ID va kalit o'zgarmaydi | Tuzatildi. rule-judgement.test.ts va RuleJudgementTest o'tdi. Emulyatorda a0-ex-t1-08 ikki javob bilan chiqdi (yk-1-hukm-ikki-javob) |
| F-06 | Veb, Android | P1 | **Variantlar manbadagi tartibda chiqadi**<br>`components/exercise/inputs.tsx:60` | Barcha yakka javobli savolda ekrandagi tartib manbadagidek. Kalit o'rni 1/2/3/4: A0 69/0/0/0, A1 28/25/9/0, A2 6/52/11/0, B1 7/53/12/0, B2 6/55/11/0, C1 11/57/4/0 | Har variantga barqaror ID va urinish boshida bir marta aralashtirish. Sinov darsida bajarildi, barcha darajaga tasdiq kerak | Sinov darsida tuzatildi (letter-lesson.test.ts, LetterParityTest). Qolgan darajalarda tuzatilmagan: tasdiq kutilmoqda |
| F-07 | Veb, Android | P1 | **Yurak qoidalari taklif qilingan qoidadan farq qiladi**<br>`lib/gameCore.ts:193, domain/GameLogic.kt` | Har xato va har bonus tiklanish vaqtini qaytadan boshlaydi; 8 takror bonusi faqat 0 yurakda; birinchi mustaqil yakun bonusi yo'q; 0 yurakda 3–8 savollik tiklanish mashqi yo'q; ketma-ketlik har kuni nolga tushadi | Yangi qoida sinov darsida; hamma uchun almashtirishga tasdiq kerak | Yangi qoida faqat sinov darsida (learning-events.test.ts, LetterParityTest). Hamma dars uchun tasdiq kutilmoqda |
| F-08 | Veb | P1 | **Bir hodisa ikki marta kelsa ikki marta sanaladi**<br>`lib/reducer.ts:102` | attempt amali id bo'yicha takrorni tekshirmaydi; ikki qurilmada XP katta qiymat bo'yicha olinadi | Hodisa ID si bo'yicha bir marta hisoblash. Oddiy mashq XP si ikki qurilma birlashganda avvalgidek katta qiymat bo'yicha olinadi | Tuzatildi. Vebda ham, Androidda ham hodisa ID bo'yicha bir marta sanaladi. Qayta yuborish sinovi: 11 urinish, 5 XP, 1 yurak o'zgarmadi |
| F-09 | Veb | P1 | **Yozma ish so'z soni bo'yicha to'g'ri deb olinadi**<br>`components/LessonPlayer.tsx:471` | minWords ga yetgan har matn correct: true, partial: 1 bo'ladi | Avtomatik qoida nimani tekshirganini aytish va «Mutaxassis tekshiruvi kutilmoqda» holati. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-10 | Veb, Android | P1 | **Yozish va gapirish bahosi qoidalarga tayanadi**<br>`lib/analyze.ts, domain/Analyze.kt` | Ko'p xatoli A1 matnda 0 ta grammatik xato topildi (aniqlik 3/5); ma'nosiz nutqda ravonlik 5/5 | Mezonlarni alohida ko'rsatish, inson bahosi uchun holat. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-11 | Veb | P1 | **Audio xatosi o'quvchiga aytilmaydi**<br>`components/exercise/audioInputs.tsx:40, lib/speech.ts` | play() xatosi jimgina yutiladi; inglizcha ovoz bo'lmasa brauzer jim qolishi mumkin | Xabar, qayta urinish va audio o'ynamasa baholamaslik. Sinov darsida bajarildi | Sinov darsida tuzatildi: yozuv ochilmasa «Tekşiriş» yopiq, xabar chiqadi, jarima yo'q (Playwright va emulyator). Qolgan darslarda tuzatilmagan |
| F-12 | Veb, Android | P1 | **35 tinglash darsida audio fayl yo'q**<br>`*-l*-audio-* (35 ta)` | 42 darsdan 7 tasida (A1) audio fayl bor; audio fayllar soni 8, sakkizinchisi sinov imtihoniniki | Original yoki litsenziyali yozuvlar. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-13 | Veb, Android | P2 | **Lug'at so'zlarida audio fayl yo'q**<br>`vocab (504 ta)` | 504 yozuvdan 0 tasida audio fayl bor | Avval A0 va A1 so'zlari uchun yozuv. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-14 | Veb, Android | P1 | **Alifbo qisqa berilgan**<br>`a0-g1-alphabet-name` | 26 harfdan: nomi IPA bilan 8 ta, katta-kichik juft 0 ta, yozilishi 0 ta, mashqda 6 ta, 2–7-kunlarda takror 0 ta, shu harfdan boshlangan so'z 21 ta | A0.1 Alifbo moduli; birinchi dars tayyorlandi | Birinchi dars (A a) tayyor. Qolgan 25 harf tasdiqdan keyin |
| F-15 | Android | P1 | **Telefonda A0 darslarini ochib bo'lmaydi**<br>`ui/OnboardingFragment.kt, SettingsFragment.kt, Sections.kt` | A0 kontenti APK ichida bor, lekin boshlash, sozlama, lug'at va bo'limlarda A0 yo'q | A0 ni barcha tanlovlarga qo'shish | Tuzatildi. Emulyatorda A0 boshlang'ich sozlama, yo'l, bo'limlar, lug'at va sozlamalarda tanlandi |
| F-16 | Android | P1 | **B1–C1 bo'limlari bo'sh ko'rsatiladi**<br>`domain/Sections.kt:88` | dayNumbers = emptyList(), karta «kontent tayyorlanmoqda» deydi; kontent esa APK ichida bor | Bo'lim rejasini vebdagi bilan bir xil qilish. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-17 | Veb | P2 | **O'tkazib yuborish ikki platformada har xil**<br>`components/ExerciseRunner.tsx:376` | Vebda xato deb sanaladi va 1 yurak olinadi; Androidda hech narsa yozilmaydi | Yagona qoida. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-18 | Veb | P1 | **Ovozli variant klaviaturadan eshitilmaydi**<br>`components/exercise/audioInputs.tsx:189` | Karnay radio tugma ichida, role=button va tabIndex=-1 | Tinglash va tanlash alohida tugma. Sinov darsida shunday | Sinov darsida tuzatildi (klaviatura sinovi o'tdi). Qolgan darslarda tuzatilmagan |
| F-19 | Veb | P2 | **Boshqa darajadagi ish tahlilsiz qoladi**<br>`lib/store.tsx:191, 217` | Topshiriq faqat joriy daraja paketidan qidiriladi | Topshiriqni barcha yuklangan darajalardan qidirish | Tuzatildi. pages.test.tsx: A1 o'quvchisi A0 topshirig'ini bajarsa izoh chiqadi (tuzatishsiz yiqiladi) |
| F-20 | Veb | P1 | **Nutqni tanish haqidagi izoh to'liq emas**<br>`pages/Speaking.tsx:173` | Brauzerning SpeechRecognition xizmati ovozni brauzer ishlab chiqaruvchisiga yuborishi mumkin, sahifa esa serverga yuborilmasligini aytadi | Izohni aniqlashtirish. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-21 | Veb | P2 | **A0 kuni ham 90 daqiqalik tuzilishga ega**<br>`lib/planning.ts:2` | Asosiy taqsimot 90 daqiqaga tuzilgan (kunlik vaqtni o'quvchi o'zgartira oladi), A0 uchun talab 5–10 daqiqalik dars | A0 kunini qismlarga ajratish. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-22 | Veb, Android | P3 | **Texnik matn o'quvchiga ko'rinadi**<br>`pages/LearningPath.tsx:399, ui/LearningPathFragment.kt` | O'quv yo'lida «Zanjir böyiça: … maşq qadami (+… takrorlaş) · bir xil tur qöşni …» satri; Androidda izoh ham mashq turlari almashinuvini tushuntirardi | Satrni olib tashlash yoki sodda yozish | Tuzatildi. Veb va emulyatorda ko'rildi |
| F-23 | Veb | P3 | **Eski alifbodagi so'z**<br>`lib/sections.ts:46` | a0-1 tavsifida «ko‘plik» | «köplik» deb yozish | Tuzatildi. Matn almashtirildi |
| F-24 | Veb | P3 | **Ilova tavsifi eskirgan**<br>`vite.config.ts:44` | «hozir A1 va A2 darslari» deyilgan, kontent esa A0–C1 | Tavsifni yangilash | Tuzatildi. Tavsif A0–C1 ga moslandi |
| F-25 | Android | P2 | **4 ta Android testi eskirgan**<br>`ContentRepositoryTest, GeneratedExercisesParityTest` | 422 testdan 4 tasi faqat A1/A2 kontentini kutadi | Testni A0–C1 kontentiga moslash | Tuzatildi. 455 testdan yiqilgani 0 |
| F-26 | Android | P2 | **CI Android testlarini ishga tushirmaydi**<br>`.github/workflows/ci.yml` | Workflow fayllarida gradle yo'q | Android ishini CI ga qo'shish. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-27 | Veb | P3 | **Statistika tekshiruvi Windows'da yiqiladi**<br>`scripts/stats.mjs` | npm run stats -- --check: README CRLF, skript esa LF kutadi | Satr oxirini bir xillashtirib solishtirish | Tuzatildi. stats -- --check: chiqish kodi 0 |
| F-28 | Supabase | P1 | **XP va yurak serverda tekshirilmaydi**<br>`learning_plans.plan` | XP va yurak klient yuborgan jsonb da saqlanadi | 0011 migratsiya: hodisa va mukofot jadvallari. Yozildi, ishlab turgan bazaga QO'LLANMADI | Migratsiya va SQL testi yozildi, QO'LLANMADI. SQL testi bajarilmadi (psql yo'q) |
| F-29 | Supabase | P1 | **Oldingi auditdan qolgan xavfsizlik ishlari**<br>`docs/AUDIT_2026-11-10.md` | Yangi Android imzo kaliti, Auth server sozlamalari va 0008 migratsiyasi egasining tasdig'ini kutmoqda | Loyiha egasi bajaradi | Tuzatilmagan. Loyiha egasi bajaradi |
| F-30 | Veb, Android | P2 | **Qayta kirganda yurak va kunlik hisob boshidan boshlanadi**<br>`lib/merge.ts, domain/Merge.kt` | Yangi qurilma yoki qayta kirishda bo'sh mahalliy holat serverdagidan ustun olinadi: yurak 5 bo'lib qoladi | Hali o'zgarmagan mahalliy o'yin holati o'rniga serverdagisi olinadi | Tuzatildi. Birlashtirish testlari o'tdi. Emulyatorda boshqa hisobga kirib qaytilganda yurak va XP joyida qoldi |
| F-31 | Veb | P3 | **Imtihon tahlilida to'g'ri javob o'rniga chiziqcha**<br>`pages/MockExam.tsx` | Uch javobli savolda xato qilingan «Not Given» tahlilda «—» bo'lib chiqadi | Javob nomini umumiy funksiyadan olish | Tuzatildi. pages.test.tsx: tahlilda «Not Given» yoziladi (tuzatishsiz yiqiladi) |
| F-32 | Android | P1 | **Android 8–13 da server vaqti o'qilmaydi**<br>`sync/SyncProtocol.kt` | Server vaqtni «+00:00» bilan yuboradi, Instant.parse esa uni faqat Android 14 dan tushunadi (minSdk 26) | Vaqtni OffsetDateTime bilan o'qish | Kod tuzatildi, birlik testi o'tdi. Android 8–13 qurilmada bajarilmadi (faqat Android 14 emulyatori bor) |
| F-33 | Android | P0 | **Yangi telefon serverdagi natijani bo'sh holat bilan almashtiradi**<br>`sync/SyncEngine.kt` | Android avval yuborib, keyin o'qirdi: bo'sh reja serverdagi XP, kunlar va testlar ustiga yozilardi | Avval o'qish va birlashtirish, keyin yuborish; o'qish muvaffaqiyatsiz bo'lsa faqat javoblar yuboriladi | Tuzatildi. FreshDeviceSyncTest o'tdi (oldin 2 dan 2 tasi yiqilgan) |
| F-34 | Android | P0 | **Bir telefonda ikki hisob aralashishi mumkin**<br>`store/AppStore.kt, sync/SyncEngine.kt` | Hisob almashganda kechikkan saqlash va navbat yangi hisob nomidan bajarilishi mumkin edi | Saqlash va yuborish hisob ID siga bog'landi, boshqa hisob sessiyasida navbat yuborilmaydi | Tuzatildi. SyncSafetyTest va emulyator: bir telefonda ikki hisob, aralashgan javob 0 ta |
| F-35 | Veb, Android | P0 | **Navbatdagi eskirgan nusxa serverni ortga qaytaradi**<br>`lib/storage.ts, lib/sync.ts, data/LocalStore.kt, sync/SyncProtocol.kt` | Holat serverdagidek bo'lib qaytsa, navbatda qolgan oldingi nusxa baribir yuborilardi (masalan, XP 300 o'rniga 0) | Serverdagi holatga teng yozuvning eski nusxasi navbatdan olib tashlanadi | Tuzatildi. Veb va Android testlari o'tdi |
| F-36 | Veb | P2 | **360 px kenglikda sahifa yonga suriladi**<br>`components/Layout.tsx, LanguageFlags.tsx` | Hamma sahifada yuqori qator 360 px ekrandan 6 px chiqib turardi; mavjud testlar faqat 375 va 1280 px ni tekshiradi | Qatordagi oraliqni kamaytirish, bayroqlar o'z ichida suriladi | Tuzatildi. 360 px da yonga surilish 0 px (13 kenglikda o'lchandi) |
| F-37 | Android | P1 | **Bitta bo'limdan keyin «Kun yakunlandi 🎉» oynasi**<br>`ui/runner/ExerciseFragment.kt (offerDayComplete)` | Har bir bo'lim mashqidan keyin kunni yopish taklif qilinadi, test topshirilmagani aytilmaydi. Vebda bu alohida ogohlantirish bilan tasdiqlanadi | Oynada testsiz yakunlash ochiq aytiladi | Tuzatildi. Emulyatorda oyna matni va «Bekor qiliş» tekshirildi (ys-56-kun-oynasi) |
| F-38 | Veb, Android | P2 | **Sarflangan olmos va tugagan garov qaytishi mumkin**<br>`lib/merge.ts:107, domain/Merge.kt:150` | Birlashtirishda olmos sonining kattasi, garovning esa boshlanish kuni kechrog'i olinadi | Yuraklardagi kabi oxirgi o'zgarish vaqti bo'yicha olish. Tasdiq kerak | Tuzatilmagan. Tasdiq kutilmoqda |
| F-39 | Android | P2 | **O'chirilgan imtihon sanasi qaytib keladi**<br>`sync/SyncProtocol.kt, data/SupabaseClient.kt` | Android bo'sh qiymatni yubormasdi, server esa yuborilmagan ustunni o'zgartirmaydi: keyingi o'qishda eski sana telefonga qaytardi | Sana o'chirilgani serverga aniq bo'sh qiymat bilan yuboriladi (veb allaqachon shunday qiladi) | Tuzatildi. SyncSafetyTest o'tdi. Emulyatorda sana tanlandi, olib tashlandi: serverda ham, qayta ochilganda ham bo'sh |
| F-40 | Android | P2 | **Kartalarda matn yumaloq burchakda kesiladi**<br>`ui/Rows.kt (card, statTile)` | MaterialCardView setPadding ni e'tiborga olmaydi, matn karta chetiga yopishib, birinchi va oxirgi satr harflari kesilib qoladi | setContentPadding; telefonda to'rtta plitka ikki qatorga bo'linadi | Tuzatildi. Emulyatorda ko'rildi |
| F-41 | Android | P3 | **Yuqoridagi sarlavha oldingi ekrannikicha qoladi**<br>`MainActivity.kt` | Test ekranidan boshqa ekranga o'tilganda sarlavhada «1-kun yakuniy testi» turib qoladi | Sarlavha har o'tishda ekran nomidan olinadi | Tuzatildi. Emulyatorda ko'rildi |
| F-42 | Android | P1 | **Taymerni to'xtatib bo'lmaydi: «Pauza» va «Yakunlash» ko'rinmaydi**<br>`ui/DashboardFragment.kt (taymer)` | Bir qatordagi birinchi tugma butun enni egallaydi, qolgan ikkitasining eni 0 bo'lib qoladi | «Boshlash» alohida qatorda, qolgan ikkitasi yonma-yon | Tuzatildi. Emulyatorda taymer to'xtatildi |
| F-43 | Android | P2 | **XP maqsadi va mavzu tugmalari ekrandan chiqib ketadi**<br>`ui/SettingsFragment.kt` | Besh XP bosqichidan faqat ikkitasi ko'rinadi; mavzu yorliqlarida «light», «dark», «system» texnik nomlari turardi | XP bosqichlari ustma-ust, mavzu tugmalari teng enli; yorliqlar boshlang'ich sozlamadagidek | Tuzatildi. Emulyatorda ko'rildi |
| F-44 | Android | P1 | **Hisobiga kirgan o'quvchidan ilova har ochilganda parol so'raladi**<br>`ui/AuthFragment.kt` | Sessiya saqlangan bo'lsa ham kirish formasi chiqadi; ustida qizil «Ulanish: …» yozuvi, davom etish uchun esa «Mehmon sifatida» tugmasini bosish kerak | Sessiya bo'lsa forma ko'rsatilmaydi, ilova darhol davom etadi (oflaynda ham) | Tuzatildi. Emulyatorda qayta ochilganda forma chiqmadi |
| F-45 | Veb | P2 | **Boshlang'ich sozlamada izoh ustiga bosilsa daraja o'zgarib ketadi**<br>`pages/Onboarding.tsx, components/ui.tsx (Field)` | Bir nechta tugma bitta <label> ichida: izoh yoki bo'sh joy bosilganda brauzer birinchi tugmani (A0) bosadi, ekran o'quvchi esa birinchi tugmani yorliq nomi bilan o'qiydi | Tugmalar guruhi <label> emas, nomli guruh (role=group) | Tuzatildi. pages.test.tsx: izoh bosilganda daraja o'zgarmaydi (tuzatishsiz yiqiladi) |
| F-46 | Veb | P1 | **Natija serverga o'zi yuborilmaydi**<br>`lib/store.tsx (sync), pages/Settings.tsx` | Veb faqat Sozlamalardagi tugma bosilganda yoki hisobdan chiqishda yuborardi, matnlarda esa «ulanish qaytganda yuboriladi» deyilgan. Android har javobdan keyin o'zi yuboradi | Javobdan keyin, internet qaytganda va sahifa yopilayotganda o'zi yuboradi; o'zgarish bo'lmasa so'rov ketmaydi | Tuzatildi. auto-sync.test.tsx (9 ta) va ikki brauzer sinovi: tugma bosilmasdan serverga yetib bordi |
| F-47 | Veb, Android | P3 | **Sozlamalarda boshqa platforma nomi va texnik izohlar**<br>`pages/Settings.tsx, res/values/strings_extra.xml` | XP maqsadi va do'kon izohlarida narx va bosqichlar boshqa platformadan olingani, harakatlar izohida millisekundlar yozilgan edi | Sodda izoh: nima bo'ladi va qayerda o'zgaradi. Manba kod izohlarida qoldi | Tuzatildi. Emulyatorda sozlamalar ekrani ko'rildi |
| F-48 | Android | P2 | **Orqaga tugmasi deyarli ko'rinmaydi**<br>`res/layout/activity_main.xml` | Ko'k fondagi strelkaning kontrasti 1,39:1, kamida 3:1 kerak | Strelka sarlavha kabi oq rangda | Tuzatildi. Emulyatorda ko'rildi: strelka oq |
| F-49 | Android | P3 | **Bosilmaydigan kartalar bosiladigandek e'lon qilinadi**<br>`ui/Rows.kt (card)` | Har karta isClickable va isFocusable bilan yaratilardi, bosilganda esa hech narsa bo'lmasdi | Faqat amali bor karta bosiladi | Kod tuzatildi. Ekran o'quvchi (TalkBack) bilan bajarilmadi |
| F-50 | Veb, Android | P1 | **Sinov darsida sarlavha test javobini ko'rsatib turardi**<br>`pages/LetterLesson.tsx, ui/LetterLessonFragment.kt` | «Katta A ning kichik shaklini toping» savolida tepada «A a harfi» yozilgan edi | Dars ichida neytral sarlavha: «A0.1 Alifbo, 1-dars». Tekshiruv testlarga qo'shildi | Tuzatildi. Playwright va emulyator: sarlavhada harf ko'rinmaydi |
| F-51 | Veb | P0 | **Serverni o'qib bo'lmagan qurilma boshqa qurilmadagi rejani bosib ketadi**<br>`lib/store.tsx (sync), lib/sync.ts` | O'qish xato berganda ham reja, sozlama va takrorlash qatorlari yuborilardi. Android tomonida shu himoya F-33 bilan qo'shilgan, vebda yo'q edi | O'qib bo'lmasa faqat qo'shiladigan qatorlar (javoblar, yozma va og'zaki ishlar) yuboriladi, qolgani o'qilgandan keyin birlashtirib yuboriladi; besh daqiqada qayta uriniladi | Tuzatildi. auto-sync.test.tsx: o'qib bo'lmaganda reja yuborilmaydi |
| F-52 | Veb | P2 | **Planshetda (768 px) yuqori qator sig'maydi**<br>`components/Layout.tsx, LanguageFlags.tsx, SignOutButton.tsx` | 768 px kenglikda har sahifa 37 px yonga surilardi; mavjud testlar faqat 375 va 1280 px ni tekshiradi | Kunlik vaqt chizig'i 1024 px dan chiziladi, soni («0/90 daq») 768 px da ham qoladi | Tuzatildi. 768 px da yonga surilish 0 px |
| F-53 | Veb, Android | P1 | **Matn yoki suhbatga tayangan test savoli manbasiz chiqadi**<br>`a1-ex-t1-05 … a1-ex-t7-07 (13 ta)` | A1 kun testlarida 7 savol o'qish matniga, 6 savol suhbatga tayanadi («2-kun matniga asoslanib…»), ekranda esa manba yo'q edi. Sakrash testida o'quvchi bu matnni umuman o'qimagan bo'ladi. Androidda o'qish va tinglash darsining savollari ham manbasiz ekranda ochilardi | Manba savol yonida: matn «Matnni köriş» tugmasi bilan ochiladi (topshiriqlarning oltitasi «matnni eslab» deydi, ochiq matn unga zid bo'lardi), audio esa pleyer bo'lib turadi. ID, kalit va eski natijalar o'zgarmadi | Tuzatildi. question-source.test.tsx, ContentRepositoryTest. Vebda va emulyatorda matn va audio ochildi |
| F-54 | Veb, Android | P3 | **Daraja tavsiyasida inglizcha ko'nikma nomlari**<br>`lib/skillScoring.ts, domain/SkillScoring.kt` | «zaif: reading, listening, writing, speaking» yozuvi chiqardi; hali ishlanmagan ko'nikma ham «zaif» deb atalardi | O'zbekcha nomlar va «hali yetarli emas» iborasi | Tuzatildi. SkillScoringTest, sections testi. Emulyatorda o'zbekcha nomlar chiqdi |
| F-55 | Veb, Android | P3 | **Ikki izoh audioga mos emas**<br>`a1-ex-t4-06, a1-ex-t5-06` | Birinchisi «oşxonada ovqat bor» deydi, audioda esa ovqat hali tayyor emas; ikkinchisida gap buzilgan. Manbaga tayangan 13 savolning kaliti matn va transkript bilan solishtirildi, xato kalit topilmadi | Ikkala izoh audiodagi gapga tayanib qayta yozildi. ID va kalit o'zgarmadi | Tuzatildi. Matn bilan qayta solishtirildi |
| F-56 | Veb, Android | P3 | **Topshiriq va izohlarda buzilgan gaplar**<br>`content/a1/day-01…07.ts, a0/day-01, a2/day-05, b1/day-02, 05, 07, b2/day-03, 05, 06, 07, c1/day-07, pages/Listening.tsx` | A1 da 33 joyda «audioni» o'rniga «audioyani» kabi yozuv; «Alifboda qaysi harf yöq joyda?», «tarjimaga qöying», «answer’ini tanlang» kabi buzilgan topshiriqlar; ichki nom «notgiven»; savolga aloqasi yo'q izohlar (masalan, fikr turk tili haqida, izoh nechta til bilishi haqida); uch joyda eski alifbo | A0–A1 topshiriq matnlari va topilgan izohlar qayta yozildi. ID va kalitlar o'zgarmadi (eksport har mashq bo'yicha solishtirildi). A0, A2–C1 izohlari to'liq o'qilmagan | Topilganlari tuzatildi, eksport har mashq bo'yicha solishtirildi. A0 va A2–C1 izohlari to'liq o'qilmagan |
| F-57 | Android | P3 | **Yozish ekranida topshiriq ikki marta yozilgan**<br>`ui/WritingFragment.kt` | To'liq topshiriq matni sarlavhada ham, «Vazifa» satrida ham chiqardi va ekranning yarmini egallardi | Sarlavha «Yozish», topshiriq bir marta (vebdagidek) | Tuzatildi. Emulyatorda ko'rildi: topshiriq bir marta chiqadi (yk-8-yozish) |
| F-58 | Android | P3 | **Lug'at natijasi so'zma-so'z alohida so'rovda yuboriladi**<br>`sync/SyncEngine.kt (chunkForBulk)` | Server bir so'rovda ustunlari har xil qatorlarni qabul qilmaydi (PGRST102); yangi va o'zlashtirilgan so'zlar aralashsa, birinchi so'rov rad etilib, har so'z alohida ketardi. Ma'lumot yo'qolmasdi | Qatorlar ustunlari bo'yicha guruhlanadi: 6 ta aralash so'z 7 ta emas, 2 ta so'rovda ketadi | Tuzatildi. SyncSafetyTest: 6 aralash so'z 2 ta so'rovda ketdi |
| F-59 | Veb, Android | P2 | **Topshiriq matni javobni oldindan aytadi**<br>`o'qish bo'limi: *-ex-r1…r7-05 (35 savol)` | «Matnda ma’lumot bölmasa, notgiven ni tanlang» va «Matnda bu haqda ma’lumot bormi?» deyilgan 35 savolning 35 tasida kalit — Not Given. Bundan tashqari o'rin ham shama beradi: A2 va B2 da har kuni 3-savol doim True, 4-savol doim False, 5-savol doim Not Given. A2–C1 da ichki nom «notgiven» 114 matnda ko'rinadi | A1 da shama va ichki nom olib tashlandi. Qolgan darajalar: betaraf topshiriq matni va kalitlar o'rnini aralashtirish — egasining tasdig'i kerak | A1 da tuzatildi. A0, A2–C1 da tuzatilmagan: tasdiq kutilmoqda |
| F-60 | Veb, Android | P1 | **To'g'ri qisqartma yoki to'liq shakl xato deb baholanadi**<br>`lib/check.ts, domain/AnswerChecker.kt` | O'zbekchadan inglizchaga 83 tarjimadan 23 tasida «We're going…» yoki «If you'd told me…» rad etilardi, 5 ta bo'sh joyli savolda «can't» o'rniga «cannot» ham. A1 ning 1-darsi esa «qisqartma va töliq şakl ikkalasi ham töğri» deb o'rgatadi | Tekshiruvchi ikkala shaklni teng ko'radi, «She's long hair» kabi xatoni esa o'tkazmaydi. Veb va Android bitta holatlar faylidan sinaladi (contractions.json) | Tuzatildi. contractions.test.ts va AnswerCheckerTest: 37 ta umumiy holat. Emulyatorda «It's my father's bike» qabul qilindi |
| F-61 | Veb, Android | P1 | **Tarjimaning ro'yxatda yo'q to'g'ri varianti xato deb baholanadi**<br>`119 ta tarjima mashqi (check.ts, AnswerChecker.kt, content)` | «Keça men uyda edim» uchun «Yesterday I was at home», «Men … buvimnikiga bordim» uchun «I went to my grandmother’s…», «There are three windows in my room» uchun «Xonamda uçta deraza bor» rad etilardi | 35 savolga 109 ta to'g'ri variant qo'shildi (A0–A2 to'liq ko'zdan kechirildi). Ildizi qoladi: ro'yxatga tushmagan javobni «Dalil yetarli emas» deb belgilash va yurak olmaslik — egasining tasdig'i kerak | Topilgan 109 variant qo'shildi. Ildiz muammosi tuzatilmagan: tasdiq kutilmoqda |
| F-62 | Veb, Android | P1 | **Kalitning o'zi xato yoki ikki javob to'g'ri**<br>`a1-ex-r6-04, a2-ex-t7-05, a1-ex-t3-07` | Matnda «sometimes brings his guitar», fikrda «every Saturday»: bu False, kalit esa Not Given edi. «How many eggs we need» xato gap bo'la turib qabul qilinardi. «The weekend days are ___ and ___» da Sunday va Saturday tartibi xato sanalardi | Fikr va savol matni bir javobli qilib yozildi, xato variant olib tashlandi. ID va kalit o'zgarmadi. Boshqa darajalardagi 38 ta Not Given savolining izohi ham o'qildi: bunday zid kalit topilmadi | Tuzatildi. Uch savol qayta o'qildi, kontent testlari o'tdi |
| F-63 | Android | P3 | **Oxirgi savolda ikkita bir xil «Yakunlaş» tugmasi**<br>`ui/runner/ExerciseFragment.kt (showNextButton)` | Oxirgi savol tekshirilgandan keyin «Keyingi maşq» tugmasi «Yakunlaş» deb ataladi, ostida esa doimiy «Yakunlaş» ham turardi | Oxirgi savolda bitta «Yakunlaş» qoladi | Tuzatildi. Emulyatorda ko'rildi: oxirgi savolda bitta «Yakunlaş» (yk-10-oxirgi-savol) |
| F-64 | Android | P2 | **Qorong'i mavzuda yuqori qator yozuvi xira**<br>`res/layout/activity_main.xml` | Och ko'k fonda oq sarlavha, strelka va sinxron belgisi: kontrast 2,54:1, matn uchun kamida 4,5:1 kerak | Rang mavzudan olinadi (colorOnPrimary): qorong'ida 7,02:1, yorug'da avvalgidek oq | Tuzatildi. Emulyatorda ko'rildi, hisoblangan kontrast 7,02:1 |
| F-65 | Veb | P3 | **«5 daqiqa» kartasi surilganda butun sahifa yonga ketadi**<br>`pages/QuickSession.tsx` | Karta barmoq bilan surilganda sahifa 375 px ekranda 106 px, 1280 px da 62 px yonga suriladi. Test buni ba'zan ushlardi, chunki faqat harakat tugagach tekshirardi | Surilgan karta panel ichida qoladi; test endi surish paytida ham o'lchaydi | Tuzatildi. flows.spec.ts: surish paytida ham sahifa siljimaydi (tuzatishsiz 106 px) |
| F-66 | Veb | P3 | **Admin panelda A0 o'quvchilar «Belgilanmagan» deb sanaladi**<br>`lib/admin.ts (levelBucket)` | 0010-migratsiya serverda A0 ni qabul qiladi, admin statistikasi esa uni tanimaydi va darajasi yo'qlar bilan qo'shib yuboradi | A0 «Beginner» guruhiga qo'shildi | Tuzatildi. admin.test.ts: A0 «Beginner» guruhida |
| F-67 | Veb | P3 | **Kirish va til sahifalarida kurs «A1 dan C1 gaça» deb yozilgan**<br>`pages/Login.tsx, pages/LanguageHome.tsx` | Kursda A0 bor va uni boshlang'ich sozlamada tanlash mumkin | Matn «A0 dan C1 gaça» bo'ldi | Tuzatildi. Brauzerda ko'rildi |
| F-68 | Android | P1 | **Internet uzilib tursa o'quvchi hisobidan chiqib qoladi**<br>`data/AuthStore.kt (ensureFresh)` | Kirish muddati tugaganda yangilash so'rovi internet yoki server xatosi bilan tugasa ham sessiya o'chiriladi. Hisobdan chiqish paytida kechikib kelgan javob esa eski sessiyani qayta yozib qo'yishi mumkin | Sessiya faqat server rad etganda o'chiriladi; yangi sessiya faqat eskisi almashmagan bo'lsa saqlanadi | Tuzatilmagan. Navbatdagi ish |
| F-69 | Veb, Android | P1 | **Allaqachon tiklangan yuraklar uchun eski xatolar yana ayiriladi**<br>`lib/learningEvents.ts, domain/LearningEvents.kt (mergeLedgers)` | Telefonda ertalab internetsiz 5 xato qilinib, yuraklar tushgacha tiklanadi. Kunduzi vebda 1 xato qilinsa va keyin telefon ulansa, 4 o'rniga 0 yurak chiqadi | Ikki nusxadagi javoblarni vaqt tartibida, tiklanish bilan birga qayta hisoblash | Tuzatilmagan. Navbatdagi ish |
| F-70 | Veb, Android | P2 | **Kechagi bajarilgan vazifa bugungisini yopib qo'yadi**<br>`lib/merge.ts, domain/Merge.kt (questsDone)` | Birlashtirishda bajarilgan kunlik vazifalar ro'yxati kuniga qaramay qo'shiladi. Bugun ayni vazifa yana tushsa, bajarilgan deb ko'rinadi | Ro'yxatlar faqat kuni bir xil bo'lsa qo'shiladi | Tuzatilmagan. Navbatdagi ish |
| F-71 | Android | P0 | **Sekin internetda chiqish boshqa qurilma natijasini yo'qotishi mumkin**<br>`sync/SyncEngine.kt (syncNow), store/AppStore.kt (signOut)` | Yuborish 8 soniyadan cho'zilsa va shu payt hisobdan chiqilsa, birlashtirilmagan nusxa «birlashtirilgan» deb belgilanadi. Keyingi kirishda serverdagi reja o'qilmay, ustidan yoziladi | Belgi faqat diskdagi nusxa shu sinxronda o'qilgani bo'lsa qo'yiladi | Tuzatilmagan. Navbatdagi ish |
| F-72 | Android | P1 | **Internet qaytganda server o'qilmaydi**<br>`sync/SyncEngine.kt (syncNow), store/AppStore.kt (tarmoq qaytishi)` | Ilova internetsiz ochilib, navbat bo'sh bo'lsa, aloqa qaytganda faqat yuborish bajariladi, holat esa «sinxronlandi» deb ko'rsatiladi | Aloqa qaytganda to'liq sinxron: avval o'qish, keyin yuborish | Tuzatilmagan. Navbatdagi ish |
| F-73 | Veb, Android | P0 | **Ikki qurilma bir necha soniya ichida saqlasa, keyingisi oldingisini bosib ketadi**<br>`lib/store.tsx, lib/sync.ts, sync/SyncEngine.kt` | Reja o'qilgan paytdan beri o'zgarganmi, yozishdan oldin tekshirilmaydi. Oldingi qurilma tizimda qolgan bo'lsa keyingi sinxronda o'zi tiklaydi, hisobdan chiqqan bo'lsa tiklamaydi | Faqat o'qilgandan beri o'zgarmagan qatorni yangilash, aks holda qayta birlashtirish | Tuzatilmagan. Navbatdagi ish |
| F-74 | Veb, Android | P2 | **Soati oldinda bo'lgan qurilma yurak tiklanishini to'xtatadi**<br>`lib/gameMeta.ts (normalizeGame), domain/GameLogic.kt` | Kelajakdagi vaqt bilan yozilgan nusxa har doim eng yangi deb olinadi va soat o'sha vaqtga yetguncha yurak qaytmaydi | O'qilgan vaqtlarni hozirgi paytdan katta qilmaslik | Tuzatilmagan. Navbatdagi ish |
| F-75 | Veb, Android | P2 | **5 ta ketma-ket javob hisobi yarim tunda nolga tushadi**<br>`lib/gameCore.ts (ensureFreshDay), domain/GameLogic.kt` | 4 ta to'g'ri javob 23:58 da, beshinchisi 00:01 da berilsa bonus chiqmaydi. Taklif qilingan qoidada bunday chek yo'q | Harf darsida ketma-ketlikni kun almashganda saqlash | Tuzatilmagan. Navbatdagi ish |
| F-76 | Veb, Android | P3 | **Ikki hissa XP xariddan oldingi javobga ham qo'llanadi**<br>`lib/gameCore.ts (xpGain), domain/LearningEvents.kt` | Faqat ikki hissa XP ning tugash vaqti saqlanadi. Undan oldin internetsiz berilgan harf darsi javoblari birlashganda ham ikki baravar sanaladi | Boshlanish vaqtini ham hisobga olish | Tuzatilmagan. Navbatdagi ish |
| F-77 | Veb | P2 | **Server vaqtincha rad etgan yozuv o'zi qayta yuborilmaydi**<br>`lib/autoSync.ts` | O'qish o'tib, yozish 503 bilan qaytsa, navbat keyingi javob, aloqa qaytishi yoki sahifa yangilanishini kutadi | Vaqtinchalik xatoda belgilangan oraliqda qayta urinish | Tuzatilmagan. Navbatdagi ish |

## 5. Sahifa va ekranlar

29 ta veb yo'l va 23 ta Android ekrani `docs/audit/a0-c1-topilmalar.csv` da alohida satrlarda. 24 ta veb sahifa va harf darsi
ikki rangda va ikki o'lchamda axe bilan avtomatik tekshirildi, qolganlari boshqa testlarda ochildi. Ikki admin sahifasi faqat
sun'iy server javoblari bilan ochildi, haqiqiy serverda ochilmadi. Android ekranlarining hammasi emulyatorda (Android 14,
360 × 760 dp) ochildi va skrinshoti ko'zdan kechirildi. Bu «ochildi va yiqilmadi» degani: har ekrandagi har tugma alohida bosib chiqilmagan.

## 6. Ma'lumotlar bazasi

- `0001`–`0010` migratsiyalar o'qildi: shaxsiy jadvallarning hammasida RLS yoqilgan, foydalanuvchi faqat o'z satrini ko'radi.
- `weekly_xp` faqat o'z ligasi doirasida ko'rinadi, admin funksiyalari `is_admin()` ni tekshiradi.
- AI funksiyalari JWT va kunlik chegarani talab qiladi.
- Ishlab turgan bazaga ulanilmadi va hech qanday migratsiya qo'llanmadi.

## 7. Tekshirilmagan joylar

| Nima | Sabab | Qanday tekshirish mumkin |
|---|---|---|
| Barcha topshiriqning til sifati | Til mutaxassisi kerak | CSV dagi «til ekspertizasi» ustunini to'ldirish |
| SQL va RLS testlari | Bu kompyuterda `psql` yo'q | `bash scripts/test-sql.sh` yoki CI dagi `sql` ishi |
| 2020-yilgi CEFR nashri | `coe.int` avtomatik so'rovni rad etdi (HTTP 403) | Brauzerda qo'lda ochish |
| Topilgan vaqt xatosi (F-32) Android 8–13 da | Emulyatorda faqat Android 14 bor, Android 12 tasvirini yuklab olish kerak | Android 12 tasvirini o'rnatib, hisobga kirish va natijani yuborish |
| A0, A2–C1 izohlari va kalitlari to'liq | Faqat A1 boshidan oxirigacha o'qildi | Tasdiqdan keyin daraja navbati bilan (A0 dan) |
| Real telefon, real mikrofon | Faqat emulyator bor | APK ni telefonga o'rnatish |
| Admin sahifalari | Admin hisobi kerak, ishlab turgan bazaga kirilmadi | Alohida sinov bazasida |
