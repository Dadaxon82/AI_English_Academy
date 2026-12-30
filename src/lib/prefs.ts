/**
 * QURILMA sozlamalari: hisobga sinxronlanmaydi (Sozlamalarda shunday yoziladi).
 * Ovoz, matn o'lchami va kontrast har qurilmada boshqacha kerak bo'ladi; yangi
 * `user_settings` ustuni va migratsiya ham talab qilinmaydi.
 *
 * localStorage bloklangan bo'lsa (xususiy oyna) — standart qiymat, xato yo'q.
 */

import { useSyncExternalStore } from 'react'

const DEFAULTS = {
  /** Tarjimasiz o'rganish. */
  immersion: '0',
  /** To'g'ri va xato javob tovushi. */
  sound: '1',
  /** Dars yozuvi va nutq sintezi sekin boshlanadi. */
  slow: '0',
  /** Suhbat matni birinchi tinglashdan oldin ham ochiq. */
  captions: '0',
  /** Matn o'lchami, foizda. */
  text: '100',
  contrast: '0',
}
export type Pref = keyof typeof DEFAULTS

const EVENT = 'aea-prefs'
const keyOf = (p: Pref) => `aea-${p}`

export function readPref(p: Pref): string {
  try {
    return localStorage.getItem(keyOf(p)) ?? DEFAULTS[p]
  } catch {
    return DEFAULTS[p]
  }
}

export const prefOn = (p: Pref): boolean => readPref(p) === '1'

export function setPref(p: Pref, value: string | boolean): void {
  try {
    const v = typeof value === 'boolean' ? (value ? '1' : '0') : value
    if (v === DEFAULTS[p]) localStorage.removeItem(keyOf(p))
    else localStorage.setItem(keyOf(p), v)
  } catch {
    /* saqlab bo'lmadi — standart qiymat qoladi */
  }
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

export function usePref(p: Pref): string {
  return useSyncExternalStore(subscribe, () => readPref(p), () => DEFAULTS[p])
}

/** Immersion rejimi yoqilganmi. */
export const useImmersion = (): boolean => usePref('immersion') === '1'
