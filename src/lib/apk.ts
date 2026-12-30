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

/** Relizlar röyxati. Sayt relizdan oldin deploy bölişi mumkin, şuning uçun versiya kodga yozilmaydi — şu yerdan olinadi. */
export const RELEASES_API = 'https://api.github.com/repos/Dadaxon82/AI_English_Academy/releases'

export interface ApkRelease {
  version: string
  /** ISO sana */
  date: string
  changes: string[]
}

/** Reliz izohidagi «… nima özgardi» bölimining bandlari (`mobile/RELEASE_NOTES.md` şakli). */
export function parseChanges(body: string): string[] {
  const section = body.split(/^## /m).find((s) => /^.*nima özgardi/.test(s)) ?? ''
  return [...section.matchAll(/^- (.+)$/gm)].map((m) => m[1]!.replace(/\*\*|`/g, '').trim())
}

/** GitHub javobidan yuklab olsa böladigan Android relizlari, yangisi birinçi. */
export function parseReleases(json: unknown): ApkRelease[] {
  if (!Array.isArray(json)) return []
  return json.flatMap((r) => {
    const version = /^v(\d+\.\d+\.\d+)-mobile$/.exec(r?.tag_name)?.[1]
    if (!version || r.draft || r.prerelease || !r.assets?.some((a: { name?: string }) => a.name === 'app-release.apk')) return []
    return [{ version, date: String(r.published_at), changes: parseChanges(String(r.body ?? '')) }]
  })
}

export async function fetchReleases(signal: AbortSignal): Promise<ApkRelease[]> {
  const res = await fetch(`${RELEASES_API}?per_page=5`, { signal })
  if (!res.ok) throw new Error(`GitHub ${res.status}`)
  return parseReleases(await res.json())
}

/** Yon menyudagi «Mobil ilova» bosilganda. iPhone/iPad’da APK işlamaydi — yuklanmaydi. */
export function startApkDownload(): void {
  if (isIos()) return
  // Server faylni `attachment` qilib beradi: sahifa oçiq qoladi, faqat yuklab oliş boşlanadi.
  const a = document.createElement('a')
  a.href = APK_URL
  a.click()
}
