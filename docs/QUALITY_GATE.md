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

Barcha darajalarda: 130 ta o'qish va tinglash savolida manba havolasi (`passageId`) yo'q edi, shuning uchun
ular Xatolar ro'yxatida matnsiz chiqardi. Endi havola kontent yig'ilganda qo'yiladi, test buni qo'riqlaydi
(`src/test/question-source.test.tsx`).

## Hali tekshirilmagan

- Ingliz tilida so'zlashuvchi yoki o'qituvchi A0 matnlarini o'qimagan.
- A0 tinglash darslarida yozuv yo'q: suhbat qurilma ovozi bilan o'qiladi, matni ochiq turadi.
- Mikrofon va haqiqiy telefondagi ko'rinish.
