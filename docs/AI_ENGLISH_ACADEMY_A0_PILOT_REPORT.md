# A0 sinov darsi hisoboti: A a harfi

| | |
|---|---|
| Sana | 2026-12-27 |
| Tarmoq | `a0-c1-electronic-textbook-v3`, faqat shu kompyuterda (GitHub'ga yuborilmagan, `main` ga birlashtirilmagan) |
| Asos commit | `4650f48` |
| Dars | `a0-p1-letter-a`, modul «A0.1 Alifbo», 7–9 daqiqa |
| Muhit | Windows 11, Node 24.24, Playwright 1.63 (Chromium), JDK 17, Gradle 8.2, Android 14 emulyatori (360 × 760 dp) |
| Sinov ma'lumoti | Sun'iy hisoblar va shu kompyuterdagi taqlid server. Ishlab turgan bazaga ulanilmadi, migratsiya qo'llanmadi |

Bog'liq hujjatlar: [audit](AI_ENGLISH_ACADEMY_A0_C1_AUDIT.md), [o'quv xaritasi](AI_ENGLISH_ACADEMY_A0_C1_CURRICULUM.md),
[dars va topshiriqlar ro'yxati](audit/a0-c1-kontent.csv), [topilmalar ro'yxati](audit/a0-c1-topilmalar.csv).

## 1. Natija

- Bitta to'liq A0 darsi veb va Android ilovasida ishlaydi: darslik (4 karta), mashq (8 qadam), test (T1–T4), kerak bo'lsa
  boshqa savol yoki bepul tiklanish mashqi, natija.
- Qabul jadvalidagi 11 sinovdan 9 tasi o'tdi. Ikkitasi o'tgan deb belgilanmadi: sinxronlashda
  mustaqil ko'rik ochiq xatolar topdi, hisoblar ajratilishining serverdagi qismi esa bajarilmadi (3-bo'lim).
- Audit davomida ma'lumot yo'qolishi yoki noto'g'ri baholashga olib keladigan 8 ta nuqson (P0) topildi va tuzatildi.
- **Ish tugamagan:** yakuniy kod ko'rigi yana 10 ta kamchilik topdi, ular hali tuzatilmagan (11-bo'lim).
- **Til ekspertizasi kutilmoqda.** Darsni o'qituvchi yoki til mutaxassisi ko'rmagan, ovozlar inson qulog'i bilan
  tekshirilmagan.

## 2. Darsni ochish

**Veb** (kompyuterda, internet va hisob shart emas):

```powershell
npm ci
```

```powershell
npm run dev
```

So'ng brauzerda `http://localhost:5173/AI_English_Academy/path` ni oching, **A0** ni tanlang va «Alifbo: harf va tovuş»
kartasidagi **Boşlaş** tugmasini bosing. Darsning o'z manzili: `http://localhost:5173/AI_English_Academy/alphabet/a0-p1-letter-a`.
Loyiha papkasida `.env` bo'lmasa, ilova mahalliy rejimda ishlaydi va natija faqat shu brauzerda turadi.

**Android.** Tayyor sinov yig'masi: `mobile/app/build/outputs/apk/debug/app-debug.apk`. Uni emulyatorga yoki ilova o'rnatilmagan
boshqa telefonga qo'ying. Ikki ehtiyot chorasi:

- Bu yig'ma ishlab turgan serverga ulangan. Shuning uchun **«Mehmon sifatida»** kiring: mehmon hech narsa yubormaydi.
- Uning imzosi tarqatilgan ilovanikidan boshqa, ustidan o'rnatilmaydi. Asosiy telefondagi ilovani o'chirmang, undagi
  yuborilmagan natija yo'qoladi.

Qayta yig'ish uchun JDK 17 va Gradle 8.2 kerak, loyihada gradle wrapper yo'q. Buyruq README ning 5b-bo'limida.

**Nimani sinab ko'rish kerak:** bitta savolga ataylab xato javob bering, izohni o'qing va oxirida birinchi natija
saqlanganini ko'ring. Yuraklarni nolga tushirib, bepul tiklanish mashqini oching. Darsni yarmida yopib, qayta oching.

## 3. Qabul sinovlari

| Sinov | Holat | Dalil | Qolgan ish |
|---|---|---|---|
| Eski hisob | **O'tdi** (veb, Android) | Veb: `4650f48` yig'masida ishlagan brauzer profili yangi yig'mada ochildi. Urinishlar, kunlar, test natijalari, XP, yurak, takrorlash jadvali va xaritadagi o'rin (16 maydon) o'zgarmadi, murojaatlar suhbati joyida. Android: eski APK ustidan yangisi o'rnatildi, 16 maydon o'zgarmadi, ilova parol so'ramay ochildi | Haqiqiy o'quvchi hisobida sinalmagan |
| Yangi hisob | **O'tdi** (veb, Android) | Playwright (`letter-lesson.spec.ts`) darsni boshidan oxirigacha o'tadi. Emulyatorda ro'yxatdan o'tib, uchta ataylab qilingan xato bilan ikki mavzuda bajarildi: 13 javob, takror 0, yurak 5 → 4 → 3 → 4, mashq 4/5, test 3/4, dars yakunlandi | — |
| Javob kaliti | **O'tdi** (sinov darsi) | Har urinishda tartib bir marta tuziladi. Sahifa yangilanganda, telefon burilganda va ilova qayta ochilganda o'zgarmadi. Uch variantning olti xil tartibida ham javob ID bo'yicha to'g'ri baholandi (`letter-lesson.test.ts`, `LetterParityTest`) | Boshqa darslarda variantlar hali manbadagi tartibda: 13-bo'lim, 3-qaror |
| Savol turi | **O'tdi** (veb, Android) | `a0-ex-t1-08` («The English alphabet has 26 letters.») ikki javob bilan, `a1-ex-t2-04` matni va uch javob bilan chiqdi. Matnsiz 29 savolning kaliti va ID si o'zgarmadi (`rule-judgement.test.ts`, `RuleJudgementTest`) | — |
| Audio va mikrofon | **O'tdi** (veb, Android) | Yozuv ochilmasa «Tekşiriş» yopiq turadi, xabar chiqadi, urinish, XP va yurak o'zgarmaydi, qayta bosilganda davom etadi. Mikrofon rad etilganda harf darsi to'liq ishlaydi, Gapirish bo'limi matnli javobni taklif qiladi | Haqiqiy telefonda sinalmagan. Eski darslarda audio xatosi hali aytilmaydi (F-11) |
| Yurak chegarasi | **O'tdi** (veb, Android) | 0, 1, 4 va 5 yurakda jarima va bonus chegaradan chiqmadi (`learning-events.test.ts`, `LetterParityTest`). 0 da bepul tiklanish ochildi: undagi xato jarimasiz, oxirida +1 | — |
| Taymer | **O'tdi** (modellashtirilgan vaqt, veb va Android) | 2 yurakdan 29 / 30 / 60 / 90 daqiqada 2 / 3 / 4 / 5. Qayta ochishda bonus takrorlanmadi. Ikki platforma bitta holatlar faylidan sinaladi | Haqiqiy soatda 90 daqiqa kutilmadi. Qurilma soati oldinda bo'lsa tiklanish to'xtaydi (F-74) |
| Sinxronlash | **O'tmadi** (ssenariy o'tdi, ochiq xato bor) | Telefonda internetsiz yuraklar tugadi, ilova yopilib qayta ochildi: 6 javob va 0 yurak saqlandi. Ulangach telefon va server bir xil: 11 javob, 5 XP, 1 yurak. Eski navbat qayta yuborilganda bu sonlar o'zgarmadi. Vebda ikki qurilma bitta darsni internetsiz yakunladi: ulangach ikkalasida ham 22 javob, 156 XP, 4 yurak, bitta mukofot | Kod ko'rigida topilgan F-68, F-69, F-71 — F-74 va F-77 ni tuzatib, sinovni qaytarish. `0011` migratsiyasini alohida sinov bazasida ishga tushirish |
| Hisoblar ajratilishi | Qurilmada **O'tdi**. Serverda (RLS) **Bajarilmadi** | Bitta telefonda ikki hisob navbatma-navbat kirdi: aralashgan javob 0 ta, birinchi hisob natijasi o'zgarmadi. RLS qoidalari o'qib chiqildi | `bash scripts/test-sql.sh` (`psql` kerak) yoki CI dagi `sql` ishi. Hisobdan chiqishda kechikkan javob (F-68) |
| Interfeys | **O'tdi** (veb, Android) | Veb: 360, 768 va 1440 px, ikki mavzu, faqat klaviatura bilan butun dars. 13 kenglikda yonga surilish 0 px. axe tekshiruvi savol, izoh va natijada xato topmadi. Android: 360 × 760 dp, ikki mavzu, burilganda tanlov saqlanadi | Ekran o'quvchi (TalkBack, NVDA) bilan sinalmagan |
| Kontent eksporti | **O'tdi** | Ikkala platformada bir xil 13 javob berildi: savollar, natijalar, XP (84), yurak (4) va takrorlash jadvali bir xil chiqdi. 15 audio fayl baytma-bayt teng | — |

## 4. Buyruqlar

Barcha buyruqlar loyiha papkasida, Windows 11 da bajarildi. «Oldin» ustuni — `4650f48` commitining o'zgarishsiz holati.

| Buyruq | Oldin | Hozir |
|---|---|---|
| `npm ci` | 0 | Bog'liqliklar o'zgarmadi, qayta o'rnatilmadi |
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | 0 |
| `npm run lint:ci` | 0 | 0 |
| `npx vitest run` | 0: 64 fayl, 630 test | 0: 71 fayl, 741 test |
| `npm run stats -- --check` | **1** (F-27) | 0 |
| `npm run build` | 0 | 0 |
| `npm run bundle:check` | 0: 197,7 KB | 0: 200,1 KB (chegara 300 KB) |
| `npm run smoke` | Ishga tushirilmagan | 0. Skrinshot olinmadi (ogohlantirish: brauzer vaqtinchalik papkani bo'shatmadi), qolgan tekshiruvlar o'tdi |
| `npm run render:check` | Ishga tushirilmagan | 0: 16 sahifa, konsol xatosi yo'q |
| `npx playwright test` (Chromium, 1280 va 375 px) | 130 testdan 126 tasi birinchi urinishda, 4 tasi (ulanish uzilgan) qayta ishga tushirilganda o'tdi | 0: 152 o'tdi, 2 ataylab o'tkazib yuborilgan. Undan keyin o'zgargan sahifalar yangi yig'mada alohida: 16 o'tdi |
| `gradle :app:testDebugUnitTest` (JDK 17) | **1**: 422 testdan 4 tasi yiqilgan (F-25) | 0: 455 test, yiqilgani yo'q |
| `gradle :app:assembleDebug` | 0 | 0: 23,7 MB |
| `bash scripts/test-sql.sh` | Bajarilmadi: `psql` yo'q | Bajarilmadi: `psql` yo'q |

Avvaldan mavjud xatolar: `stats` va 4 ta Android testi. Ikkalasi tuzatildi.

## 5. Dars tarkibi

**Maqsad:** «Men A va a harfini taniyman, nomini eşitib ajrataman va *apple* sözining boşidagi tovuşni farqlayman».

| Qism | Nima bor | Baholash |
|---|---|---|
| Elektron darslik | A va a, harf nomi /eɪ/, *apple* so'zi va /æ/ tovushi. Harf nomi va so'z alohida eshittiriladi | Baholanmaydi |
| Interaktiv mashq daftari | Birinchi namuna, tanish, tinglash, yozib ko'rish, *apple* va *name* farqi, eslash | Namuna jarimasiz. Yozib ko'rish tekshirilmaydi va ball bermaydi |
| Mavzu testi | T1–T4, yordam ko'rsatilmaydi | Har ko'nikma mustaqil javob bilan o'zlashtirilgan hisoblanadi |
| Qayta o'rganish | Xato ko'nikmaga izoh va teng qiyinlikdagi boshqa savol | Birinchi natija saqlanadi, yangisi alohida yoziladi |

Test kalitlari berilgan jadvalga mos: T1 → a, T2 → A, T3 → /æ/, T4 → *name*. Har biriga ikkitadan teng variantli savol bor.
Variantlar har urinish boshida bir marta aralashadi, javob ID bo'yicha tekshiriladi. Mezon faqat shu darsga tegishli, daraja yoki
talaffuzni tasdiqlamaydi.

## 6. Yurak va XP: amaldagi qoidadan farqlar

Yangi qoida **faqat shu darsda** ishlaydi. Qolgan darslarda eski qoida turibdi. Hammaga tatbiq etish uchun tasdiq kerak.

| Holat | Hozir (barcha darslar) | Sinov darsida |
|---|---|---|
| Vaqt bo'yicha tiklanish | Har xato va har bonus 30 daqiqani boshidan boshlaydi | Yuraklar 5 dan tushgan paytdan yuradi, qayta boshlanmaydi |
| Test xatosi | Jarimasiz | −1 yurak |
| Birinchi mustaqil yakun | Bonus yo'q | +1, har dars uchun bir marta |
| 8 ta takrorlash | +1, faqat 0 yurakda | +1, har qanday holatda |
| 0 yurak | 8 ta so'z takrori yoki kutish | Bepul 3–8 savollik tiklanish mashqi, oxirida +1 |
| Bir hodisada bir nechta shart | Alohida-alohida ko'riladi | Bitta yurak: tiklanish → yakun → 8 takror → 5 ketma-ket |
| Ayni hodisa qayta kelsa | Tuzatildi: endi hamma darsda bir marta sanaladi (F-08) | Bir marta sanaladi |

XP miqdori o'zgarmagan (to'g'ri javob 6 + 2 × qiyinlik, xato 1, dars yakuni 10). Prompt misoli tekshirildi: 3 yurak, beshinchi
to'g'ri javob darsni yakunlaydi → 4, hodisa qayta kelsa → 4, yangi xato → 3.

**Hodisa ID si:** `le:<dars>:<urinish>:<savol>:<tartib>:<rejim>[:<yakun>]`. Foydalanuvchi satrning `user_id` ustunida. Yangi jadval yoki
ustun kerak emas, eski ilova versiyalari satrni o'qiy oladi. Bir martalik bonusni serverda tekshirish uchun
`supabase/migrations/0011_learning_rewards.sql` yozildi, **qo'llanmadi**. Usiz ham ilova ishlaydi: mukofot belgisi reja ichida
turadi va birlashtirishda bir marta sanaladi. Ortga qaytarish buyruqlari faylning boshida.

## 7. Mavjud darslarda nima o'zgardi

Auditda topilgan nosozliklar tuzatilgani uchun eski darslarda ham bir necha narsa boshqacha ishlaydi:

| Nima | Oldin | Hozir | Topilma |
|---|---|---|---|
| Veb: natijani serverga yuborish | Faqat Sozlamalardagi tugma yoki hisobdan chiqish | O'zi: javobdan keyin va internet qaytganda | F-46 |
| Android: yiqilgan yoki o'tkazib yuborilgan kun testi | Kun yakunlangan hisoblanardi | Kun ochiq qoladi, o'tish chegarasi vebdagidek | F-03 |
| Android: ko'rsatilgan javob | To'g'ri javob deb sanalardi | Natija, XP va yurakka ta'sir qilmaydi | F-04 |
| Qisqartmalar | «It's» yoki «It is» dan biri rad etilishi mumkin edi | Ikkalasi qabul qilinadi | F-60 |
| Matnsiz grammatik hukm (29 savol) | Uch javob, «Not Given» bilan | «Töğri» va «Notöğri» | F-05 |
| A1 kun testidagi 13 savol | Matn yoki suhbat ko'rinmasdi | Manba savolning yonida ochiladi | F-53 |
| Android: A0 darajasi | Tanlab bo'lmasdi | Boshlang'ich sozlama va bo'limlarda tanlanadi | F-15 |
| Savol, izoh va qabul qilinadigan javoblar | — | 116 yozuvda matn tuzatildi yoki to'g'ri variant qo'shildi | F-55, F-56, F-60 — F-62 |

To'liq ro'yxat va qayta sinov natijasi: [a0-c1-topilmalar.csv](audit/a0-c1-topilmalar.csv).

O'zgarmagani: 1 345 mashqning ID si va javob kaliti (eski va yangi eksport solishtirildi: yo'qolgan yoki qo'shilgan ID 0, o'zgargan
kalit 0), XP miqdori, yurak qoidasi, kunlar va bo'limlar tartibi, 2D va 3D xarita, qahramon va dizayn.

## 8. Audio ro'yxati

> **2026-12-31 dan eskirgan.** Bu yozuvlar Kokoro-82M (Apache 2.0) bilan qayta yaratildi, fayllar `a0-p1-NN-k.wav`.
> Hozirgi holat: `docs/QUALITY_GATE.md`, «A0.1 Alifbo».

15 ta yozuv, jami 394 KB. Hammasi **sintezlangan ovoz**: Windows'dagi «Microsoft Zira Desktop» (en-US), dasturda ham shunday yozilgan.
Veb (`public/audio`) va Android (`assets/audio`) fayllari baytma-bayt bir xil. Android'da internetsiz ishlaydi, vebda bir marta
eshitilgandan keyin keshdan ishlaydi. Transkript, manba, huquq va qayerda ishlatilishi: [a0-pilot-audio.csv](audit/a0-pilot-audio.csv).

| ID | Turi | Transkript | IPA | Davomiyligi | Qayerda |
|---|---|---|---|---:|---|
| `a0-p1-01` | harf nomi | A | /eɪ/ | 0,42 s | darslik, mashq, test, tiklanish, izoh |
| `a0-p1-02` | harf nomi | B | /biː/ | 0,47 s | test, izoh |
| `a0-p1-03` | harf nomi | E | /iː/ | 0,41 s | test |
| `a0-p1-04` | so'z | apple | /ˈæpəl/ | 0,63 s | darslik, mashq, test, tiklanish, izoh |
| `a0-p1-05` | so'z | name | /neɪm/ | 0,65 s | mashq, test, tiklanish, izoh |
| `a0-p1-06` | so'z | ant | /ænt/ | 0,60 s | test |
| `a0-p1-07` | so'z | hat | /hæt/ | 0,61 s | test |
| `a0-p1-08` | so'z | cake | /keɪk/ | 0,58 s | test |
| `a0-p1-09` | tovush | — | /æ/ | 0,41 s | darslik, mashq, test, tiklanish, izoh |
| `a0-p1-10` | tovush | — | /p/ | 0,31 s | mashq, test, tiklanish |
| `a0-p1-11` | ibora | A, as in apple. | /eɪ æz ɪn ˈæpəl/ | 1,43 s | darslik, mashq |
| `a0-p1-12` | so'z | animal | /ˈænɪməl/ | 0,69 s | mashq |
| `a0-p1-13` | so'z | bag | /bæɡ/ | 0,56 s | test |
| `a0-p1-14` | so'z | table | /ˈteɪbəl/ | 0,70 s | test |
| `a0-p1-15` | so'z | actor | /ˈæktɚ/ | 0,71 s | test |

**Ochiq savol:** bu ovozni tarqatiladigan ilovada ishlatish huquqi aniqlanmagan. Tarqatishdan oldin inson ovozini yozish yoki
litsenziyasi aniq ovozni tanlash kerak.

## 9. Skrinshotlar

Hammasi oxirgi yig'madan, sun'iy sinov hisobida olingan. Papka: [`docs/screenshots/a0-pilot`](screenshots/a0-pilot).

| | Veb (Chromium) | Android 14 emulyatori |
|---|---|---|
| Dars | <img src="screenshots/a0-pilot/veb-1-darslik.png" width="420" alt="Veb: darslikning ikkinchi kartasi, A va a"> | <img src="screenshots/a0-pilot/android-1-darslik.png" width="200" alt="Android: darslikning ikkinchi kartasi, qorong'i mavzu"> |
| Xato izohi | <img src="screenshots/a0-pilot/veb-2-xato-izohi.png" width="200" alt="Veb: mashqdagi xato izohi, 360 px"> | <img src="screenshots/a0-pilot/android-2-xato-izohi.png" width="200" alt="Android: mashqdagi xato izohi"> |
| Mavzu testi | <img src="screenshots/a0-pilot/veb-3-mavzu-testi.png" width="200" alt="Veb: testning birinchi savoli, javobni ko'rsatuvchi yordam yo'q"> | <img src="screenshots/a0-pilot/android-3-mavzu-testi.png" width="200" alt="Android: testning birinchi savoli"> |
| Tiklanish mashqi | <img src="screenshots/a0-pilot/veb-4-tiklanish-mashqi.png" width="200" alt="Veb: yurak nolga tushganda bepul mashq"> | <img src="screenshots/a0-pilot/android-4-tiklanish-mashqi.png" width="200" alt="Android: yurak nolga tushganda bepul mashq"> |
| Yurak qaytdi | <img src="screenshots/a0-pilot/veb-5-yurak-qaytdi.png" width="200" alt="Veb: tiklanish mashqi oxirida bitta yurak"> | <img src="screenshots/a0-pilot/android-5-yurak-qaytdi.png" width="200" alt="Android: tiklanish mashqi oxirida bitta yurak"> |
| Yakuniy natija | <img src="screenshots/a0-pilot/veb-6-yakuniy-natija.png" width="420" alt="Veb: birinchi natija va ko'nikmalar"> | <img src="screenshots/a0-pilot/android-6-yakuniy-natija.png" width="200" alt="Android: birinchi natija va ko'nikmalar"> |

Haqiqiy telefondan va iPhone brauzeridan rasm olinmadi: bunday qurilma yo'q.

## 10. O'zgargan fayllar

To'liq ro'yxat: `git status --short` va `git diff --stat`. Hammasi commit qilinmagan, ishchi papkada turibdi.

| Guruh | Yangi | O'zgargan |
|---|---:|---:|
| Sinov darsi: kontent | 5 | 0 |
| Sinov darsi: audio | 31 | 0 |
| Sinov darsi: veb | 13 | 0 |
| Sinov darsi: Android | 9 | 0 |
| Veb: sinxron, saqlash, hisob-kitob | 1 | 14 |
| Veb: sahifa va komponentlar | 1 | 26 |
| Kontent: matn va javoblar | 0 | 29 |
| Android: sinxron, saqlash, hisob-kitob | 0 | 19 |
| Android: ekranlar | 0 | 19 |
| Android: eksport qilingan kontent (skript yaratadi) | 0 | 10 |
| Testlar | 19 | 17 |
| Server (qo'llanmagan) | 1 | 0 |
| Skript va hujjatlar | 19 | 3 |
| **Jami** | **99** | **137** |

Asosiy fayllar:

- **Kontent:** `src/content/a0/letters/letter-a.ts` (matn, savollar, kalitlar), `audio.ts` (yozuvlar ro'yxati).
- **Qoidalar:** `src/lib/learningEvents.ts` va `domain/LearningEvents.kt` (yurak, XP, bir martalik hisob), `src/lib/letterLesson.ts` va
  `domain/LetterLessonLogic.kt` (dars tartibi, natija).
- **Ekran:** `src/pages/LetterLesson.tsx` va `ui/LetterLessonFragment.kt`.
- **Moslik sinovi:** `letter-parity.json` va `contractions.json`. Veb va Android testlari shu ikki fayldan bir xil holatlarni o'qiydi.

**Yangi bog'liqlik qo'shilmadi, serverdagi jadvallar o'zgarmadi.** Saqlanadigan ma'lumotga ixtiyoriy maydonlar qo'shildi:

| Maydon | Qayerda | Nima uchun |
|---|---|---|
| `letters` | Faqat qurilmada | Boshlangan harf darsining qadami va variantlar tartibi |
| `planSeen` | Faqat Android, qurilmada | Serverdagi reja o'zgarmagan bo'lsa qayta birlashtirmaslik |
| `game.events`, `game.eventsFloor`, `game.changedAt` | Reja ichida, serverga ham boradi | Hodisani bir marta hisoblash |

Bu maydonlar bo'lmagan eski ma'lumot o'zgarishsiz ochiladi, ularni bilmaydigan eski ilova esa javoblarni ikki marta sanamaydi
(`learning-events.test.ts`). Ortga qaytish: oldingi versiyaga o'tish yetarli, ma'lumotni ko'chirish shart emas.

**Mening o'zgarishim emas:** `public/mascot/mascot-full.png`, `mobile/app/src/main/res/drawable-nodpi/mascot.png` va
`mascot_avatar.png` 26-dekabr kechqurun va 27-dekabr 00:28 da boshqa ishda yangilangan (o'sha qahramon, foni tozaroq). Ularga tegmadim va ro'yxatga
qo'shmadim.

## 11. Ochiq nosozliklar

Ish oxirida sinxron va hisob-kitob kodi mustaqil ko'rikdan o'tkazildi. U 10 ta kamchilik topdi, hammasi kodda tasdiqlandi va
**hali tuzatilmagan**:

| # | Nima bo'ladi | Platforma | Daraja |
|---|---|---|---|
| F-71 | Sekin internetda hisobdan chiqilsa, boshqa qurilmadagi natija yo'qolishi mumkin (kam uchraydi) | Android | P0 |
| F-73 | Ikki qurilma bir necha soniya ichida saqlasa, keyingisi oldingisini bosib ketadi (kam uchraydi) | Veb, Android | P0 |
| F-68 | Kirish muddati tugaganda internet uzilib tursa, o'quvchi hisobidan chiqib qoladi | Android | P1 |
| F-69 | Allaqachon tiklangan yuraklar uchun eski xatolar yana ayiriladi (faqat sinov darsida) | Veb, Android | P1 |
| F-72 | Ilova internetsiz ochilgan bo'lsa, aloqa qaytganda server o'qilmaydi | Android | P1 |
| F-70 | Kechagi bajarilgan kunlik vazifa bugungisini yopib qo'yadi | Veb, Android | P2 |
| F-74 | Soati oldinda bo'lgan qurilma yurak tiklanishini to'xtatadi (kam uchraydi) | Veb, Android | P2 |
| F-75 | 5 ta ketma-ket javob hisobi yarim tunda nolga tushadi (sinov darsi) | Veb, Android | P2 |
| F-77 | Server vaqtincha rad etgan yozuv keyingi javobgacha qayta yuborilmaydi | Veb | P2 |
| F-76 | Ikki hissa XP xariddan oldingi javobga ham qo'llanadi (kam uchraydi) | Veb, Android | P3 |

F-69, F-71, F-72, F-75, F-76 va F-77 shu ishda yozilgan yangi koddan. F-68, F-70, F-73 va F-74 avvaldan bor, lekin ilova endi o'zi
sinxronlagani uchun F-68 va F-73 ga tushish ehtimoli oshdi. Hammasi tuzatilib, sinov qaytarilguncha bu tarmoqni **tarqatib bo'lmaydi**.

## 12. Bajarilmagan tekshiruvlar

| Nima | Sabab | Qayta sinash |
|---|---|---|
| SQL va RLS testlari, `0011` migratsiyasi | Bu kompyuterda PostgreSQL yo'q | `bash scripts/test-sql.sh` yoki tarmoqni GitHub'ga yuborganda CI dagi `sql` ishi |
| Haqiqiy server bilan sinxron | Ishlab turgan bazaga tegmaslik talab qilingan | Alohida Supabase loyihasi ochib, `.env` ga uning manzilini yozish |
| Haqiqiy telefon, karnay va mikrofon | Faqat emulyator bor | `app-debug.apk` ni ilova o'rnatilmagan telefonga qo'yish |
| Android 8–13 (F-32 vaqt xatosi) | Kompyuterda faqat Android 14 tasviri bor | Android 12 tasvirini yuklab, hisobga kirib javob yuborish |
| Ekran o'quvchi: TalkBack, NVDA | Qo'lda sinash kerak | Darsni ko'zni yumib, faqat ovozga tayanib o'tish |
| Safari va Firefox | Testlar faqat Chromium uchun sozlangan | `npx playwright install firefox webkit`, so'ng `playwright.config.ts` ga qo'shish |
| Audioni inson qulog'i bilan eshitish | Men yozuvlarni faqat to'lqin va davomiylik bo'yicha tekshirdim | 15 yozuvni ro'yxat bo'yicha tinglash |
| Til ekspertizasi | Mutaxassis kerak | **Ekspertiza kutilmoqda** |

## 13. Tasdiq kutayotgan qarorlar

1. **Sinov darsi.** Dars tuzilishi, ko'rinishi va matni ma'qulmi? Tasdiqlangach A0 ning qolgan darslari shu qolipda yasaladi.
2. **Yurak qoidasi.** 6-bo'limdagi yangi qoidani hamma darsga joriy etish. Tavsiya: ha, test xatosi uchun jarimani alohida hal qilib.
3. **Variantlarni aralashtirish** barcha darajalarda (F-06). Tavsiya: ha. ID va kalitlar o'zgarmaydi.
4. **Erkin tarjima** (F-61). Ro'yxatda yo'q javob xato emas, «Dalil yetarli emas» bo'lsin va yurak ketmasin. Tavsiya: ha.
5. **Javobni aytib qo'yadigan 35 topshiriq** (F-59). A0 va A2–C1 da matnni betaraf qilish va kalit o'rnini aralashtirish. Tavsiya: ha.
6. **Ovoz.** Inson ovozini yozish yoki litsenziyasi aniq sintezni tanlash. Hozirgi 15 yozuv faqat sinov uchun.
7. **Alifbo hajmi.** 16 dars (o'xshash harflar birga) yoki har harfga bittadan 26 dars. Tavsiya: 16.
8. **Mehmonlar.** Tarqatilgan saytda hisobsiz kirgan odam alifbo darsi o'rniga qulf oynasini ko'radi. Birinchi darsni mehmonga ochish kerakmi?
9. **Android B1–C1 bo'limlari** (F-16). Kontent ilovada bor, bo'limlar sahifasi esa «tayyorlanmoqda» deydi. Ochish kerakmi?
10. **Bitta qoida ikki platformaga:** o'tkazib yuborish (F-17), sarflangan olmosni birlashtirish (F-38).
11. **Yozish va gapirish bahosi** (F-09, F-10): «Mutaxassis tekshiruvi kutilmoqda» holati va gapirish sahifasidagi maxfiylik matni (F-20).
12. **Server va CI:** `0011` ni sinov bazasida tekshirish, Android testlarini CI ga qo'shish (F-26), noyabr auditidan qolgan ishlar: Android imzo kaliti, `0008` (F-29).
13. **Til mutaxassisi:** kim va qachon ko'radi?
