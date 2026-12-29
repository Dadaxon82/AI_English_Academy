/**
 * Android APK — doimiy yuklab oliş manzili.
 *
 * GitHub `releases/latest/download/<fayl>` ni har doim eng oxirgi relizga
 * yönaltiradi: yangi versiya çiqqanda bu yerda heç narsa özgarmaydi.
 * Şarti: reliz «latest» bölişi va fayl nomi `app-release.apk` bölib qolişi —
 * buni `.github/workflows/android-release.yml` har relizda tekşiradi.
 */
import { isIos } from './install'

export const RELEASES_URL = 'https://github.com/Dadaxon82/AI_English_Academy/releases/latest'
export const APK_URL = `${RELEASES_URL}/download/app-release.apk`

/** Yon menyudagi «Mobil ilova» bosilganda. iPhone/iPad’da APK işlamaydi — yuklanmaydi. */
export function startApkDownload(): void {
  if (isIos()) return
  // Server faylni `attachment` qilib beradi: sahifa oçiq qoladi, faqat yuklab oliş boşlanadi.
  const a = document.createElement('a')
  a.href = APK_URL
  a.click()
}
