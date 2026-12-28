# Release imzo kaliti — repoda SAQLANMAYDI

2026-11-10 xavfsizlik auditi: oldin `aea-release.jks` va uning paroli ochiq repoda
edi — bu kalit **buzilgan (kompromat)** hisoblanadi va endi ishlatilmaydi.

## Yangi kalit (bir marta)

`mobile/scripts/make_release_key.sh` parol va kalitni o'zi yaratadi va bitta fayl beradi:
`aea-imzo-kaliti.txt` (`parol:base64(jks)`). Kompyuterga hech narsa o'rnatmaslik uchun uni
brauzerdagi [Google Cloud Shell](https://shell.cloud.google.com)'da ishga tushirish
mumkin; faylni `cloudshell download ~/aea-imzo-kaliti.txt` yuklab beradi.

1. Fayl matnini GitHub'dagi `AEA_SIGNING_KEY` nomli Actions secret'iga qo'ying.
2. Faylni xavfsiz joyda saqlang. U yo'qolsa, keyingi versiyalar eskisining ustiga o'rnatilmaydi.

APK'ni `Android release` workflow'i (`.github/workflows/android-release.yml`) shu secret bilan
yig'ib, imzolaydi va GitHub Release'ga chiqaradi.

## Mahalliy yig'ish

`mobile/keystore.properties` (ham `.gitignore` da):

```properties
storeFile=keystores/aea-release-2026.jks
storePassword=...
keyAlias=aea
keyPassword=...
```

Yoki muhit o'zgaruvchilari: `AEA_KEYSTORE_FILE`, `AEA_KEYSTORE_PASSWORD`,
`AEA_KEY_ALIAS`, `AEA_KEY_PASSWORD`.

Kalit sozlanmagan bo'lsa `assembleRelease` imzosiz APK beradi.

Diqqat: yangi kalit bilan imzolangan APK eski kalitdagi o'rnatilgan ilovani
«yangilay» olmaydi — bir marta o'chirib, qayta o'rnatish kerak.
