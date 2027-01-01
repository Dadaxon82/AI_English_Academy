# Sayt, PWA va Android bir xilligi

Holat: 2027-01-01, ilova 1.11.0 (kod tayyor, chiqarish tasdig'i yo'q; oxirgi chiqarilgani 1.10.0, unda A1 qisqa darslari va yangi tinglash yozuvlari yo'q). PWA — saytning o'zi, shuning uchun alohida ustun yo'q.

## Bitta manbadan keladigan narsalar

| Nima | Manba | Android qanday oladi | Nima tekshiradi |
|---|---|---|---|
| Darslar, savollar, so'zlar, suhbatlar | `src/content/` | `scripts/export-content-mobile.mjs` JSON yozadi | `ContentRepositoryTest`, `ExportedContentParityTest`, `DialoguesParityTest` |
| Harf darslari, A1 va A2 qisqa darslari | `src/content/a0/letters`, `src/content/a1/m2.ts`, `m3.ts`, `m4.ts`, `src/content/a2/m2.ts` | `letters.json` | `letter-parity.test.ts`, `LetterParityTest` |
| Yasama savollar (so'z o'yini, dars qadamlari) | sayt funksiyalari | Kotlin nusxasi | `GeneratedExercisesParityTest` (3538 savol, 294 dars) |
| Javobni tekshirish: baho, to'g'ri javob, izoh | `src/lib/check.ts` | `AnswerChecker.kt` | `CheckParityTest` (2028 javob) |
| Variantlar tartibi | `src/lib/optionOrder.ts` | `OptionOrder.kt` | `src/test/fixtures/option-order.json`: ikkala testda bir fayl |
| O'yin sonlari (yurak, gem, XP) | `src/lib/gameConfig.ts` | `game_manifest.json` | `GameManifestTest`, `game-manifest` testi |

Kontent yoki tekshiruv qoidasi o'zgarsa, eksport skripti qayta ishga tushiriladi va `mobile/` fayllari bitta commitda ketadi.

## Ekranlar

| Ekran yoki sozlama | Sayt va PWA | Android |
|---|---|---|
| Pastdagi besh band: Yöl, Maşq, Luğat, Liga, Profil | bor | bor |
| Xato javobda sariq «Mana nega», ko'k tanlov | bor | bor |
| Savol yonidagi qahramon (ko'nikma va darajaga qarab) | bor | bor |
| Liga ixtiyoriy, yoqilmaguncha ism yuborilmaydi | bor | bor |
| Tovuş, sekin öqiş, suhbat matni, tarjimani yaşiriş, matn ölçami | bor | bor |

## Farqlar

| Farq | Sabab | Holat |
|---|---|---|
| «Yuqori kontrast» faqat saytda | Android'da u telefonning o'z sozlamasida bor | qoladi |
| 3D kafe faqat saytda | hozirgi bosqichda 3D ga tegilmaydi | qoladi |
| Mehmon saytda A0.1 va A1.1 ni, ilovada hamma darsni ko'radi | ilovada kontent telefonning ichida | egasi hal qiladi |
| Misol gapni panelda tinglash faqat saytda | ilovada hali yozilmagan | keyingi ish |

## Tekshirilmagan

Haqiqiy telefonda ko'rinish, mikrofon va ovoz; ikki qurilma bir vaqtda o'zgartirgandagi sinxron (faqat soxta server bilan testlangan).
