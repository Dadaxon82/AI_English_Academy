# AI English Academy: A0 dan C1 gacha o'quv xaritasi

Sana: 2026-12-26. Tarmoq: `a0-c1-electronic-textbook-v3`, boshlang'ich commit `4650f48`.
Hujjat holati: **tasdiq va til mutaxassisi ekspertizasi kutilmoqda.** Bu yerda «Yangi» deb yozilgan darslardan faqat
12 tasi (`a0-p1-letter-…` 5 ta, `a0-p1-set-…` 7 ta) tayyorlangan, qolganlari taklif.

## 1. Hujjatni qanday o'qish kerak

| Belgi | Ma'nosi |
|---|---|
| **Mavjud** | Dars hozir ilovada ishlaydi, ID va natijalari o'zgarmaydi |
| **Qayta ishlanadi** | Dars mavjud, lekin auditda kamchilik topilgan (`docs/AI_ENGLISH_ACADEMY_A0_C1_AUDIT.md`) |
| **Yangi** | Hali yozilmagan, faqat loyiha egasi tasdiqlagach yoziladi |
| **CEFR: shkala, daraja, bet** | Natija shu shkaladagi deskriptorga mos |
| **Ichki maqsad** | CEFR'da to'g'ridan to'g'ri mos deskriptor topilmadi yoki tekshirib bo'lmadi |

- Har darajadagi **7 kunlik blok boshlang'ich modul**, to'liq daraja emas. U grammatika va mavzuga kirish beradi.
- **Muddat kafolatlanmaydi.** «7 kunda A1» yoki shunga o'xshash va'da hech qayerda yozilmaydi.
- **A0** platformaning ichki nomi. CEFR'dagi eng yaqin bosqich Pre-A1. Alifbo va fonetika CEFR darajasi emas, tayanch ko'nikma.
- Ichki natija rasmiy CEFR sertifikati deb ko'rsatilmaydi.

### Manba va uning chegarasi

Shkala nomi, daraja va bet *CEFR Companion Volume with New Descriptors* kitobining 56–162-betlaridan olindi
(2018-yilgi nashr, Kipr maktablarining CEFR saytidagi ochiq nusxa:
<https://cefr.schools.ac.cy/downloads/CEFR-Companion%20Volume%20with%20new%20descriptors%20-%202018-56-162.pdf>).
Har deskriptorning darajasi jadvaldagi o'rni bo'yicha tekshirildi.

- 2020-yilgi nashr va `coe.int` deskriptor qidiruvi **tekshirilmadi**: sayt avtomatik so'rovga HTTP 403 qaytardi, uni aylanib
  o'tilmadi. 2020-yilgi nashrda ba'zi nomlar boshqacha (masalan, *spoken* o'rniga *oral*), betlar ham farq qiladi.
- Umumiy tinglash shkalasi (*Overall listening comprehension*) nusxadagi betlardan oldin joylashgan, shuning uchun
  **tekshirilmadi**. Unga tayanadigan natijalar «Ichki maqsad» deb belgilandi.
- Darajalar farqi uchun British Council tavsifi ham o'qildi:
  <https://learnenglish.britishcouncil.org/level/understand-your-english-level>.
- Deskriptorlar o'zbekcha qisqa mazmunda berildi, asl matn ko'chirilmadi.

## 2. Umumiy qoidalar

**Har dars uch qismdan iborat:** elektron darslik (tushuntirish, jarimasiz), mashq daftari (yordam bilan), mavzu testi
(yangi misol, yordamsiz). Test natijasi mashq natijasidan alohida saqlanadi.

**Baholash:** 0 = hali bajara olmadi, 1 = qisman yoki yordam bilan, 2 = mustaqil. «Dalil yetarli emas» alohida holat.
XP, yurak, streak va dars soni faqat faollik ko'rsatkichi.

**Yozma va og'zaki ish mezonlari.** Har mezon alohida 0–2 ball oladi, umumiy ball bitta kuchli mezon hisobiga ko'tarilmaydi:

| Mezon | 2 ball nimani bildiradi | Qayerda |
|---|---|---|
| Vazifani bajarish | Topshiriqdagi hamma band bor | Yozma, og'zaki |
| Mazmun izchilligi | Gaplar bir-biriga bog'langan, tartib tushunarli | Yozma, og'zaki |
| Lug'at | Mavzuga oid so'zlar o'rnida ishlatilgan | Yozma, og'zaki |
| Grammatika | Shu darajada o'rgatilgan shakllar to'g'ri, xato ma'noni buzmaydi | Yozma, og'zaki |
| Uslub va imlo | Ohang vaziyatga mos, imlo o'qishga xalal bermaydi | Yozma |
| Tushunarlilik | Tinglovchi qayta so'ramasdan tushunadi | Og'zaki |
| Suhbatdoshga javob | Savolga javob beradi va suhbatni davom ettiradi | Dialog |

Misol (A2, «Vazifani bajarish»): o'quvchi uchrashuv vaqti va joyini aniqlab, mos boshqa vaqt taklif qilsa 2 ball, faqat vaqtni aytsa
1 ball. Har mezonga darajaga mos namunaviy javoblar shu daraja darslari bilan birga yoziladi va mutaxassis ko'rigidan o'tadi:
**hali tayyorlanmagan.**

**Takrorlash:** xato qilingan ko'nikma SRS'ga tushadi. `src/lib/srs.ts` qoidasi: xatodan keyin 10 daqiqa, birinchi
muvaffaqiyatdan keyin 1 kun, keyin oraliq uzayadi. Bu raqamlar loyihaning ichki qoidasi.

**Tarjima yordami asta-sekin kamayadi:**

| Daraja | Topshiriq matni | Tarjima |
|---|---|---|
| A0 | O'zbekcha | Doim ko'rinadi |
| A1 | O'zbekcha, takroriy topshiriqlar inglizcha ham beriladi | Bosilganda ochiladi |
| A2 | Inglizcha, o'zbekchasi bir bosishda | Bosilganda ochiladi |
| B1–B2 | Inglizcha | Faqat grammatika izohi va lug'atda |
| C1 | Inglizcha | So'ralganda |

Faqat inglizcha rejim ixtiyoriy sozlama bo'ladi va hech qachon majburiy qilinmaydi. Hozir bunday sozlama yo'q («Yangi»).

**Olti faoliyat:** har modulda tinglash (T), o'qish (O'), yozish (Y), gapirish (G), o'zaro muloqot (M) va vositachilik (V) bor.
Mavjud 42 kunda T, O', Y va G to'liq. **V deyarli yo'q**: faqat `b2-day-01` (telefondagi xabarni yetkazish) va
`c1-s3-news` (xabarni aytib berish) shunga yaqin. **M** ayrim gapirish topshiriqlari va Dialoglar bo'limida bor, lekin kun
darslariga bog'lanmagan. Shuning uchun har darajaga vositachilik va muloqot darsi qo'shilishi taklif qilinadi.

## 3. A0 (Pre-A1 ga tayyorlov)

**Maqsad:** «Ismimni ayta olaman va tanish so'zni rasm bilan bog'lay olaman.»
**Mustaqil vazifa:** salomlashish, ismini aytish va eshitilgan predmet rasmini tanlash.

| Modul | Darslar | Holat |
|---|---|---|
| **A0.1 Alifbo** | `a0-p1-letter-a` | **Tayyorlandi (sinov darsi)**, tasdiq kutilmoqda |
| | `a0-p1-letter-e`, `-i`, `-o`, `-u` (unlilar: har biriga alohida dars, chunki ular bir nechta tovush beradi) | **Tayyorlandi** (2026-12-31), til mutaxassisi körigi kutilmoqda |
| | `a0-p1-set-bcd`, `-fgh`, `-jkl`, `-mnp`, `-qrs`, `-tvw`, `-xyz` (undoshlar uchtadan) | **Tayyorlandi** (2026-12-31), til mutaxassisi körigi kutilmoqda |
| | `a0-p1-mix-1`, `-2`, `-3` (aralash tartibda takror) va `a0-p1-final` (26 harfning hammasi) | **Tayyorlandi** (2026-12-31), til mutaxassisi körigi kutilmoqda |
| **A0.2 Tovushlar** | `a0-p2-short-vowels` (*cat, pen, sit, dog, sun*), `a0-p2-blend` (bo'lish va birlashtirish), `a0-p2-sh-ch`, `a0-p2-th` (*thin / this*), `a0-p2-final` | **Tayyorlandi** (2027-01-01), til mutaxassisi körigi kutilmoqda |
| **A0.3 Birinchi muloqot** (boshlang'ich 7 kunlik modul) | `a0-day-01` … `a0-day-07` | Mavjud. Qayta ishlanadi: kalit o'rni, 7 ta matnsiz hukm, 7 ta audio |
| | `a0-p3-mediate-price` (narxni boshqa kishiga aytib berish), `a0-p3-final` (eshitish va o'qish yakuni; yozma va og'zaki vazifa 1-kunda) | **Tayyorlandi** (2027-01-01), til mutaxassisi körigi kutilmoqda |

26 harf uchun 16 dars taklif qilindi: har harfga alohida dars ochilsa 26 dars va takrorlar kerak bo'lardi. Qaysi variant
tanlanishi **loyiha egasi qarori**. Mavjud o'quvchiga A0.1 faqat tavsiya qilinadi, ochilgan kunlari qayta qulflanmaydi.

| Natija | CEFR mosligi | Dars | Oldingi bilim | Mashq | Mustaqil dalil | Takror |
|---|---|---|---|---|---|---|
| A a harfini taniyman, nomini eshitib topaman, *apple* boshidagi tovushni ajrataman | Ichki maqsad (alifbo va fonetika) | `a0-p1-letter-a` | Yo'q | `a0-ex-p1-*` mashq daftari | T1–T4, har biri yordamsiz | SRS: `letter:a0-p1-letter-a:*` |
| 26 harfni istalgan tartibda taniyman | Ichki maqsad. *Orthographic control* Pre-A1 da deskriptor yo'q (137-bet) | `a0-p1-*`, `a0-p1-final` | `a0-p1-letter-a` | Aralash mashqlar | Yakuniy tekshiruv: 26 harf | Har mix darsida oldingi harflar |
| Tovushlarni ajratib, qisqa so'zni o'qiyman | Ichki maqsad | `a0-p2-*` | A0.1 | Bo'lish va birlashtirish | Notanish 5 ta qisqa so'z | Keyingi modul boshida |
| Salomlashaman, ismimni aytaman va so'rayman | *Conversation*, Pre-A1, 85-bet; *Information exchange*, Pre-A1, 90-bet | `a0-day-01` | A0.1 tavsiya | `a0-g1-alphabet-name`, `a0-s1-hello` | `a0-p3-final`: og'zaki tanishuv, rubrika bilan | `a0-day-04` |
| Ismimni harflab aytaman | *Orthographic control*, **A1**, 137-bet (A0 da tayanch) | `a0-day-01` | A0.1 | `a0-s1-spell`, `a0-l1-audio-01` | `a0-t1-day1-test` | `a0-p1-mix-*` |
| 0–20 sonlari, kun va soatni aytaman | *Information exchange*, Pre-A1, 90-bet | `a0-day-02`, `a0-day-06` | `a0-day-01` | `a0-s2-count`, `a0-s6-days` | `a0-t2-day2-test`, `a0-t6-day6-test` | SRS lug'at |
| Tanish so'zni rasm bilan bog'layman | *Overall reading comprehension*, Pre-A1, 60-bet | `a0-day-03`, `a0-day-05` | A0.2 tavsiya | `a0-r3-text-01`, `a0-r5-text-01` | `a0-p3-final`: rasm tanlash | SRS lug'at |
| Eshitilgan predmet rasmini tanlayman | Ichki maqsad (tinglash shkalasi tekshirilmadi) | `a0-day-03` | `a0-day-02` | `a0-l3-audio-01` | `a0-p3-final`: audio va rasm | `a0-day-05` |
| Anketaga ism, familiya, telefon yozaman | *Notes, messages and forms*, Pre-A1, 95-bet | `a0-day-01`, `a0-day-02` | `a0-p1-final` | `a0-w1-form-name`, `a0-w2-form-age-phone` | Yozma ish. **Mutaxassis tekshiruvi kutilmoqda** | `a0-p3-final` |
| Ko'chadagi yozuvni tushunaman | *Reading for orientation*, Pre-A1, 62-bet | `a0-day-07` | `a0-day-05` | `a0-r7-text-01` | `a0-t7-day7-test` | `a0-p3-final` |
| Narxni boshqa kishiga aytib beraman (V) | *Relaying specific information in speech*, Pre-A1, 108-bet | `a0-p3-mediate-price` (yangi) | `a0-day-02`, `a0-day-05` | Menyudan narx aytish | Yangi menyu, og'zaki, rubrika | A1 birinchi modul |

## 4. A1

**Maqsad:** «O'zim va oilam haqida sodda savol berib, javob qaytara olaman.»
**Mustaqil vazifa:** qisqa tanishuv suhbatidan so'ng yangi tanish haqida sodda gaplar yozish.

| Modul | Darslar | Holat |
|---|---|---|
| **A1.M1 Boshlang'ich 7 kun** | `a1-day-01` … `a1-day-07`, sinov imtihoni bor | Mavjud. Qayta ishlanadi: kalit o'rni |
| **A1.M2 Yangi tanish** | `a1-m2-meet`, `-ask-family`, `-write-about-friend`, `-pass-on`, `-final` | Tayyor, inson tekshiruvi kerak. Erkin yozuv va og'zaki suhbat baholanmaydi |
| **A1.M3 Kundalik ehtiyoj** (dorixona, avtobus, do'kon) | `a1-m3-shop`, `-bus`, `-pharmacy`, `-pass-on`, `-final` | Tayyor, inson tekshiruvi kerak. Og'zaki suhbat baholanmaydi |
| **A1.M4 Joy va vaqt** | `a1-m4-directions`, `-timetable`, `-message`, `-pass-on`, `-final` | Tayyor, inson tekshiruvi kerak. Erkin yozuv va og'zaki suhbat baholanmaydi |

| Natija | CEFR mosligi | Dars | Oldingi bilim | Mashq | Mustaqil dalil | Takror |
|---|---|---|---|---|---|---|
| O'zimni tanishtiraman | *Sustained monologue: describing experience*, A1, 70-bet; *Conversation*, A1, 85-bet | `a1-day-01` | A0.3 | `a1-g1-verb-to-be`, `a1-s1-introduce-yourself` | `a1-t1-day1-test` va og'zaki topshiriq | `a1-m2-meet` |
| Oila va tanishlar haqida savol beraman, javob qaytaraman | *Information exchange*, A1, 90-bet | `a1-day-02`, `a1-m2-ask-family` | `a1-day-01` | `a1-g2-possessives-have-got`, `a1-s2-family-photo` | `a1-m2-final`: rolli suhbat, rubrika | `a1-m4-message` |
| Tanishuv suhbatini tinglab, yangi tanish haqida gaplar yozaman | *Creative writing*, A1, 76-bet; tinglash qismi ichki maqsad | `a1-m2-write-about-friend` | `a1-day-01`, `a1-day-02` | `a1-l1-audio-01`, `a1-w2-family-message` | Yangi audio bo'yicha 5 gap. **Mutaxassis tekshiruvi kutilmoqda** | A2 birinchi modul |
| Audiodan joy va vaqtni topaman | *Listening to audio media and recordings*, A1, 59-bet | `a1-day-03`, `a1-day-06` | A0 sonlar va soat | `a1-l3-audio-01`, `a1-l-audio-06` | Sinov imtihoni, tinglash bo'limi | `a1-m4-timetable` |
| Anketa va qisqa matnda asosiy ma'lumotni topaman | *Overall reading comprehension*, A1, 60-bet | `a1-day-02`, `a1-day-04` | A0.3 | `a1-r2-text-01`, `a1-r-text-04` | Sinov imtihoni, o'qish bo'limi | `a1-m3-*` |
| Narsa so'rayman va beraman | *Obtaining goods and services*, A1, 89-bet | `a1-day-05`, `a1-m3-shop` | `a1-day-04` | `a1-g5-some-any-food`, `a1-l-audio-05` | `a1-m3-final`: do'kondagi suhbat | A2 `a2-day-07` |
| Joy va vaqtni boshqaga yetkazaman (V) | *Relaying specific information in speech*, A1, 108-bet | `a1-m2-pass-on`, `a1-m4-pass-on` (yangi) | `a1-day-03` | Eshitgan vaqtni do'stga aytish | Yangi xabar, og'zaki | Keyingi modul |

## 5. A2

**Maqsad:** «Kechagi voqeani aytib, ertangi uchrashuvni kelisha olaman.»
**Mustaqil vazifa:** ovozli xabardan vaqt va joyni aniqlab, boshqa vaqtni taklif qilish.

| Modul | Darslar | Holat |
|---|---|---|
| **A2.M1 Boshlang'ich 7 kun** | `a2-day-01` … `a2-day-07` | Mavjud, tekshirildi va tuzatildi (2027-01-01), yozuvlari bor. Inson tekshiruvi kerak. Sinov imtihoni yo'q |
| **A2.M2 Uchrashuvni kelishish** | `a2-m2-voice-message`, `-suggest-time`, `-reply`, `-pass-on`, `-final` | Tayyor, inson tekshiruvi kerak (2027-01-01) |
| **A2.M3 Kecha nima bo'ldi** | `a2-m3-tell`, `-ask-details`, `-diary`, `-pass-on`, `-final` | Yangi |
| **A2.M4 Shifokor, bank, sayohat** | `a2-m4-clinic`, `-bank`, `-hotel`, `-pass-on`, `-final` | Yangi |
| **A2 sinov imtihoni** | `a2-mock` (A1 dagi tuzilishda) | Yangi |

| Natija | CEFR mosligi | Dars | Oldingi bilim | Mashq | Mustaqil dalil | Takror |
|---|---|---|---|---|---|---|
| Kechagi voqeani aytaman | *Sustained monologue: describing experience*, A2, 70-bet | `a2-day-01`, `a2-day-02` | `a1-day-07` | `a2-g1-past-simple-regular`, `a2-s1-yesterday` | `a2-m3-final`: og'zaki hikoya, rubrika | B1 `b1-day-04` |
| O'tgan voqea haqida savol beraman | *Information exchange*, A2, 90-bet | `a2-m3-ask-details` | `a2-day-01` | `a2-l1-audio-01`, `a2-g2-past-simple-irregular` | Suhbatda 4 savol | `a2-m4-*` |
| Uchrashuv vaqti va joyini kelishaman | *Informal discussion (with friends)*, A2, 86-bet | `a2-day-04`, `a2-m2-suggest-time` | `a1-day-06` | `a2-g4-going-to-will`, `a2-w4-message-plans` | `a2-m2-final`: boshqa vaqt taklif qilish | `a2-m4-clinic` |
| Ovozli xabardan kerakli ma'lumotni olaman | *Listening to audio media and recordings*, A2, 59-bet | `a2-day-04`, `a2-m2-voice-message` | `a1-m4-timetable` | `a2-l4-audio-01` | Yangi ovozli xabar | B1 birinchi modul |
| Qisqa xabar va elektron xat yozaman | *Correspondence*, A2, 94-bet | `a2-day-01`, `a2-m2-reply` | `a1-w3-my-day-paragraph` | `a2-w1-email-weekend` | Yozma javob. **Mutaxassis tekshiruvi kutilmoqda** | `a2-m4-hotel` |
| Do'kon va shifokorda oddiy suhbatlashaman | *Obtaining goods and services*, A2, 89-bet | `a2-day-06`, `a2-day-07` | `a1-m3-shop` | `a2-l6-audio-01`, `a2-l7-audio-01` | `a2-m4-final` | B1 `b1-day-05` |
| E'lon mazmunini boshqaga yetkazaman (V) | *Relaying specific information in speech*, A2, 108-bet | `a2-m2-pass-on` (yangi) | `a1-m4-pass-on` | Ob-havo xabarini do'stga aytish | Yangi e'lon, og'zaki | Keyingi modul |

## 6. B1

**Maqsad:** «Voqeani izchil bayon qilib, qarorimni tushuntira olaman.»
**Mustaqil vazifa:** hikoyaning asosiy mazmunini do'stiga yetkazish va o'z yechimini asoslash.

| Modul | Darslar | Holat |
|---|---|---|
| **B1.M1 Boshlang'ich 7 kun** | `b1-day-01` … `b1-day-07` | Mavjud. Qayta ishlanadi: kalit o'rni, 7 ta matnsiz hukm, 7 ta audio, sinov imtihoni yo'q |
| **B1.M2 Hikoya va uning mazmuni** | `b1-m2-listen-story`, `-sequence`, `-retell`, `-my-solution`, `-final` | Yangi |
| **B1.M3 Muammo va yechim** (ish, uy-joy, xizmat) | `b1-m3-complain`, `-explain-problem`, `-letter`, `-summarise`, `-final` | Yangi |
| **B1.M4 Fikr va dalil** | `b1-m4-article`, `-agree-disagree`, `-short-essay`, `-summarise`, `-final` | Yangi |
| **B1 sinov imtihoni** | `b1-mock` | Yangi |

| Natija | CEFR mosligi | Dars | Oldingi bilim | Mashq | Mustaqil dalil | Takror |
|---|---|---|---|---|---|---|
| Voqeani izchil bayon qilaman | *Sustained monologue: describing experience*, B1, 70-bet | `b1-day-04`, `b1-m2-sequence` | `a2-m3-tell` | `b1-g4-used-to-would`, `b1-s4-childhood` | `b1-m2-final`: og'zaki hikoya | B2 `b2-day-04` |
| Fikrim va qarorimga sabab keltiraman | *Sustained monologue: putting a case*, B1, 72-bet | `b1-day-02`, `b1-m2-my-solution` | `a2-day-03` | `b1-w2-opinion-technology`, `b1-s6-remote-or-office` | Yangi vaziyatda yechim va ikki sabab | `b1-m4-agree-disagree` |
| Radio va yozuvdagi asosiy fikrni tushunaman | *Listening to audio media and recordings*, B1, 59-bet | `b1-day-03`, `b1-day-07` | `a2-m2-voice-message` | `b1-l3-audio-01`, `b1-l7-audio-01` | Yangi audio, yordamsiz | B2 birinchi modul |
| Tanish mavzudagi maqolani tushunaman | *Reading for information and argument*, B1, 63-bet | `b1-day-02`, `b1-day-06` | `a2-r5-text-01` | `b1-r2-text-01`, `b1-r6-text-01` | `b1-m4-final` | `b1-m4-summarise` |
| Bog'langan matn yozaman | *Overall written production*, B1, 75-bet | `b1-day-01`, `b1-day-07` | `a2-w7-recipe` | `b1-w1-cover-letter`, `b1-w7-essay-traditions` | Yozma ish. **Mutaxassis tekshiruvi kutilmoqda** | `b1-m3-letter` |
| Hikoya mazmunini do'stimga yetkazaman (V) | *Processing text in speech*, B1, 112-bet | `b1-m2-retell` (yangi) | `a2-m3-pass-on` | Radio lavhani qayta aytish | Yangi hikoya, og'zaki, rubrika | `b1-m3-summarise` |

## 7. B2

**Maqsad:** «Qarama-qarshi fikrlarni taqqoslab, o'z nuqtayi nazarimni himoya qila olaman.»
**Mustaqil vazifa:** intervyu va maqoladagi dalillarni solishtirish, munozarada e'tirozga javob berish.

| Modul | Darslar | Holat |
|---|---|---|
| **B2.M1 Boshlang'ich 7 kun** | `b2-day-01` … `b2-day-07` | Mavjud. Qayta ishlanadi: kalit o'rni, 7 ta matnsiz hukm, 7 ta audio, sinov imtihoni yo'q |
| **B2.M2 Ikki manba, bitta savol** | `b2-m2-interview`, `-article`, `-compare-evidence`, `-objection`, `-final` | Yangi |
| **B2.M3 Kasbiy vaziyat** | `b2-m3-meeting`, `-report`, `-negotiate`, `-synthesise`, `-final` | Yangi |
| **B2.M4 Bahsli mavzu** | `b2-m4-lecture`, `-essay`, `-debate`, `-synthesise`, `-final` | Yangi |
| **B2 sinov imtihoni** | `b2-mock` | Yangi |

| Natija | CEFR mosligi | Dars | Oldingi bilim | Mashq | Mustaqil dalil | Takror |
|---|---|---|---|---|---|---|
| Variantlarning foyda va zararini tushuntiraman | *Sustained monologue: putting a case*, B2, 72-bet | `b2-day-05`, `b2-day-06` | `b1-m4-agree-disagree` | `b2-s5-cash-or-card`, `b2-w6-opinion-essay` | `b2-m4-final`: munozara, rubrika | C1 `c1-day-01` |
| Munozarada e'tirozga javob beraman | *Informal discussion (with friends)*, B2, 86-bet | `b2-m2-objection` (yangi) | `b1-m4-agree-disagree` | `b2-g2-relative-clauses`, `b2-s2-privacy` | Yangi e'tirozga 2 dalil | `b2-m4-debate` |
| Bir nechta manbadagi dalilni solishtiraman | *Written reports and essays*, B2, 77-bet | `b2-m2-compare-evidence` (yangi) | `b1-m4-summarise` | `b2-r3-text-01`, `b2-l3-audio-01` | Ikki yangi manba, yozma | `b2-m3-synthesise` |
| Ma'ruza va taqdimotning mohiyatini tushunaman | *Listening as a member of a live audience*, B2, 57-bet | `b2-day-02`, `b2-m4-lecture` | `b1-l3-audio-01` | `b2-l2-audio-01` | Yangi ma'ruza | C1 birinchi modul |
| Dalilli insho yozaman | *Written reports and essays*, B2, 77-bet | `b2-day-05`, `b2-day-06` | `b1-w7-essay-traditions` | `b2-w5-advice-article`, `b2-w6-opinion-essay` | Yozma ish. **Mutaxassis tekshiruvi kutilmoqda** | `b2-m4-essay` |
| Turli manbalarni jamlab, boshqaga aytib beraman (V) | *Processing text in speech*, B2, 111-bet | `b2-day-01`, `b2-m3-synthesise` | `b1-m2-retell` | `b2-l1-audio-01`, `b2-w1-email-report-meeting` | Ikki manba, og'zaki xulosa | `b2-m4-synthesise` |

## 8. C1

**Maqsad:** «Murakkab manbalardagi yashirin ma'noni anglab, xulosani tinglovchiga mos ifodalay olaman.»
**Mustaqil vazifa:** uzun ma'ruza va ikki matn asosida tahliliy xulosa yozish, uni hamkasblarga og'zaki tushuntirish.

| Modul | Darslar | Holat |
|---|---|---|
| **C1.M1 Boshlang'ich 7 kun** | `c1-day-01` … `c1-day-07` | Mavjud. Qayta ishlanadi: kalit o'rni, 7 ta matnsiz hukm, 7 ta audio, sinov imtihoni yo'q |
| **C1.M2 Yashirin ma'no** | `c1-m2-tone`, `-understatement`, `-source-bias`, `-explain`, `-final` | Yangi |
| **C1.M3 Ma'ruza va ikki matn** | `c1-m3-long-lecture`, `-two-texts`, `-analytic-summary`, `-brief-colleagues`, `-final` | Yangi |
| **C1.M4 Auditoriyaga moslash** | `c1-m4-non-expert`, `-register`, `-questions`, `-adapt`, `-final` | Yangi |
| **C1 sinov imtihoni** | `c1-mock` | Yangi |

| Natija | CEFR mosligi | Dars | Oldingi bilim | Mashq | Mustaqil dalil | Takror |
|---|---|---|---|---|---|---|
| Matn va nutqdagi yashirin munosabatni anglayman | *Identifying cues and inferring*, C1, 67-bet | `c1-day-01`, `c1-m2-tone` | `b2-m2-article` | `c1-r1-text-01`, `c1-g5-hedging` | `c1-m2-final`: yangi matn, dalil bilan | `c1-m3-two-texts` |
| Uzun va murakkab matnni batafsil tushunaman | *Reading for information and argument*, C1, 63-bet | `c1-day-02`, `c1-day-03` | `b2-r7-text-01` | `c1-r2-text-01`, `c1-r3-text-01` | `c1-m3-final` | `c1-m4-*` |
| Murakkab mavzuda ravon taqdimot qilaman | *Overall spoken production*, C1, 69-bet | `c1-day-07` | `b2-m4-debate` | `c1-s7-presentation` | Og'zaki taqdimot. **Mutaxassis tekshiruvi kutilmoqda** | `c1-m3-brief-colleagues` |
| Aniq tuzilgan rasmiy matn yozaman | *Overall written production*, C1, 75-bet | `c1-day-02`, `c1-day-06` | `b2-w2-product-review` | `c1-w2-proposal`, `c1-w6-report-outreach` | Yozma ish. **Mutaxassis tekshiruvi kutilmoqda** | `c1-m3-analytic-summary` |
| Murakkab matnni aniq auditoriya uchun yozma umumlashtiraman (V) | *Processing text in writing*, C1, 112-bet | `c1-m3-analytic-summary` (yangi) | `b2-m3-synthesise` | `c1-l6-audio-01`, `c1-r6-text-01` | Bitta ma'ruza va ikki matn, yozma | `c1-m4-adapt` |
| Texnik mavzuni soha vakili bo'lmaganga tushuntiraman (V) | *Strategies to explain a new concept: adapting language*, C1, 128-bet | `c1-day-06`, `c1-m4-non-expert` | `b2-m4-synthesise` | `c1-s6-invention` | Hamkasblarga og'zaki tushuntirish, rubrika | Yakuniy vazifa |

## 9. Ilovadagi «Men qila olaman» jumlalari

`src/content/canDo.ts` dagi 36 jumla solishtirildi. Tinglash bo'yicha umumiy shkala tekshirilmagani uchun ayrim jumlalar
«Ichki maqsad» bo'lib qoldi.

| ID | Mos shkala, daraja, bet | Izoh |
|---|---|---|
| `cd-a0-speak` | *Conversation*, Pre-A1, 85 | Mos |
| `cd-a0-listen` | Ichki maqsad | Raqam va narx eshitish *Listening to announcements* da A1 (58) |
| `cd-a0-read` | *Reading for orientation*, Pre-A1, 62 | Mos |
| `cd-a0-write` | *Notes, messages and forms*, Pre-A1, 95 | Mos |
| `cd-a0-vocab`, `cd-a0-grammar` | Ichki maqsad | Harf, son va tayyor ibora ro'yxati deskriptor emas |
| `cd-a1-speak` | *Sustained monologue: describing experience*, A1, 70 | Mos |
| `cd-a1-listen` | Ichki maqsad | Sekin berilgan savolni tushunish *Information exchange* A1 (90) ga yaqin |
| `cd-a1-read` | *Overall reading comprehension*, A1, 60 | Mos |
| `cd-a1-write` | *Creative writing*, A1, 76 | «O'zim» qismi mos. «Oila» haqida bog'langan gaplar A2 da (76) |
| `cd-a1-vocab`, `cd-a1-grammar` | Ichki maqsad | Aniq so'z va qoida ro'yxati |
| `cd-a2-speak` | *Obtaining goods and services*, A2, 89 | Mos |
| `cd-a2-listen` | *Listening to announcements and instructions*, A2, 58 | Mos |
| `cd-a2-read` | *Reading for orientation*, A2, 62 | Mos |
| `cd-a2-write` | *Correspondence*, A2, 94 | Mos |
| `cd-a2-vocab`, `cd-a2-grammar` | Ichki maqsad | Aniq so'z va qoida ro'yxati |
| `cd-b1-speak` | *Sustained monologue: putting a case*, B1, 72 | Mos |
| `cd-b1-listen` | *Listening to audio media and recordings*, B1, 59 | Mos |
| `cd-b1-read` | *Reading for information and argument*, B1, 63 | «Tafsilotlarini» so'zi deskriptordan kengroq |
| `cd-b1-write` | *Overall written production*, B1, 75 | Mos |
| `cd-b1-vocab` | *Identifying cues and inferring*, B1, 67 | Mos |
| `cd-b1-grammar` | Ichki maqsad | Aniq qoida |
| `cd-b2-speak` | *Overall spoken interaction*, B2, 83 | Mos |
| `cd-b2-listen` | *Listening as a member of a live audience*, B2, 57 | Mos |
| `cd-b2-read`, `cd-b2-vocab` | Ichki maqsad | Aniq moslik topilmadi, ekspertizada tekshiriladi |
| `cd-b2-write` | *Written reports and essays*, B2, 77 | Mos |
| `cd-b2-grammar` | Ichki maqsad | «Xatosiz» talabi B2 uchun ortiqcha, qayta yozish taklif qilinadi |
| `cd-c1-speak` | *Overall spoken interaction*, C1, 83 | Mos |
| `cd-c1-listen` | Ichki maqsad | Umumiy tinglash shkalasi tekshirilmadi |
| `cd-c1-read` | *Identifying cues and inferring*, C1, 67 | Mos |
| `cd-c1-write` | *Overall written production*, C1, 75 | Mos |
| `cd-c1-vocab`, `cd-c1-grammar` | Ichki maqsad | *Vocabulary range* va *Grammatical accuracy* bilan ekspertizada solishtiriladi |

## 10. Keyingi darajaga o'tish mezonlari

Mezonlar oldindan yozildi. Raqamlar loyihaning ichki qarori, **til mutaxassisi ekspertizasi kutilmoqda.**

1. Darajadagi har modulning yakuniy tekshiruvi topshirilgan, har natijada kamida bitta mustaqil dalil (2 ball) bor.
2. Olti faoliyatning (T, O', Y, G, M, V) har birida kamida ikkita mustaqil dalil bor. Birining kuchli natijasi boshqasining
   kamchiligini yopmaydi.
3. Daraja sinov imtihoni topshirilgan: audio, matn, yozma va og'zaki qism, har biri o'z rubrikasi bilan.
4. Yozma va og'zaki ishni inson baholagan. Bungacha holat «Mutaxassis tekshiruvi kutilmoqda» bo'lib turadi.
5. Kamida 7 kundan keyin o'tkazilgan takror tekshiruvda asosiy natijalar saqlangan.
6. XP, streak, yurak va o'tilgan kunlar soni hisobga olinmaydi.

**Qayta topshirish.** Faqat topshirilmagan qism qayta topshiriladi. O'quvchi avval izohni ko'radi va shu ko'nikma mashqini bajaradi,
kamida 1 kundan keyin boshqa savollar to'plami beriladi. Birinchi natija o'chirilmaydi, yangisi yonida saqlanadi. Urinishlar soni
cheklanmaydi, yurak yoki XP talab qilinmaydi. Yozma va og'zaki ish uchun yangi mavzu beriladi.

Hozirgi kod qoidasi (`src/lib/skillScoring.ts`): to'rt asosiy ko'nikmaning har birida kamida 4 ta natija, og'irlikli ball
72 dan yuqori bo'lsa daraja **tavsiya qilinadi**. U 1-, 2- va 6-bandga qisman mos, 3–5-bandlarni tekshirmaydi. O'zgartirish
uchun tasdiq kerak.

**A0 dan A1 ga:** `a0-p1-final`, `a0-p2-final` va `a0-p3-final` mustaqil topshirilgan bo'lishi kerak. Bitta sinov darsining
(`a0-p1-letter-a`) yakunlanishi daraja yoki talaffuz sertifikati emas.

## 11. Hisob

| Daraja | Mavjud dars kuni | Qayta ishlanadigan | Taklif qilingan yangi dars | Shundan tayyor |
|---|---:|---:|---:|---:|
| A0 | 7 | 7 | 23 | 23 |
| A1 | 7 | 7 | 15 | 15 |
| A2 | 7 | 7 | 15 va sinov imtihoni | 5 |
| B1 | 7 | 7 | 15 va sinov imtihoni | 0 |
| B2 | 7 | 7 | 15 va sinov imtihoni | 0 |
| C1 | 7 | 7 | 15 va sinov imtihoni | 0 |
| **Jami** | **42** | **42** | **98 va 5 sinov imtihoni** | **43** |

Mavjud darslarning hammasi «Qayta ishlanadi» deb belgilandi, chunki javob kalitining o'rni barcha darajalarda taxmin
qilinadigan bo'lib chiqdi. ID, matn va natijalar saqlanadi.

Ishlash tartibi loyiha egasi tasdig'idan keyin: A0 → A1 → A2 → B1 → B2 → C1.
