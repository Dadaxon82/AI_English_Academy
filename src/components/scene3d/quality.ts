/** 3D sahna grafika rejimi. Tanlov QURILMADA saqlanadi (`lib/prefs.ts` kabi): kuçli kompyuter va eski telefon har xil. */
export type Quality = 'low' | 'medium' | 'high'
export const QUALITIES: { id: Quality; uz: string }[] = [
  { id: 'low', uz: 'Past' },
  { id: 'medium', uz: 'Örta' },
  { id: 'high', uz: 'Yuqori' },
]
const KEY = 'aea-3d-grafika'

export function guessQuality(d: { coarse: boolean; cores: number; memoryGb: number | undefined }): Quality {
  if (d.cores <= 4 || (d.memoryGb !== undefined && d.memoryGb <= 3)) return 'low'
  return d.coarse ? 'medium' : 'high'
}

export function lowerQuality(q: Quality): Quality | null {
  return q === 'high' ? 'medium' : q === 'medium' ? 'low' : null
}

export function savedQuality(): Quality | null {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'low' || v === 'medium' || v === 'high' ? v : null
  } catch {
    return null
  }
}

/** `null` — avtomatik tanlaş. */
export function saveQuality(q: Quality | null): void {
  try {
    if (q) localStorage.setItem(KEY, q)
    else localStorage.removeItem(KEY)
  } catch {
    /* xususiy oyna: tanlov faqat şu safar amal qiladi */
  }
}

export function initialQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number }
  return savedQuality() ?? guessQuality({ coarse: matchMedia('(pointer: coarse)').matches, cores: nav.hardwareConcurrency || 4, memoryGb: nav.deviceMemory })
}
