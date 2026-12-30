/**
 * MEHMON (ro'yxatdan o'tmagan) rejimi cheklovlari.
 *
 * Qaror (foydalanuvchi bilan kelishilgan, 2026-11-10; 2026-12-30 da A0 qo'shildi):
 * Supabase ulangan saytda «Mehmon sifatida davom etiş» bilan kirgan
 * foydalanuvchi A0.1 va A1.1 bölimlaridan hamda alifbodan foydalanadi. Qolgan
 * sahifalar ochilmoqchi bo'lsa — ro'yxatdan o'tish taklif qilinadi (`GuestUpsell`).
 *
 * Supabase SOZLANMAGAN bo'lsa cheklov yo'q: u holda ro'yxatdan o'tishning
 * imkoni yo'q va ilova to'liq mahalliy rejimda ishlaydi (README siyosati).
 *
 * SOF funksiyalar — kontent registrydan boshqa bog'liqlik yo'q.
 */

import { getBundle } from '../content'
import { SECTION_PLAN } from './sections'

/** Mehmonga ochiq bölimlar: noldan boshlovchi va biroz biladigan uchun bittadan. */
export const GUEST_SECTION_IDS: readonly string[] = ['a0-1', 'a1-1']

/** Mehmonga ochiq kunlar (`DailyPlanDay.id`). */
export function guestDayIds(): Set<string> {
  return new Set(
    SECTION_PLAN.filter((s) => GUEST_SECTION_IDS.includes(s.id)).flatMap((entry) =>
      getBundle(entry.level)
        .days.filter((d) => entry.dayNumbers.includes(d.dayNumber))
        .map((d) => d.id),
    ),
  )
}

/**
 * Mehmonga ochiq sahifalar: bosh sahifa, o'quv yo'li, maşq va profil ro'yxatlari, alifbo,
 * bölimlar ro'yxati, sozlamalar (hisobni o'chirish / chiqish uchun), mobil ilova,
 * boshlang'ich sozlash va kirish sahifasi.
 */
const GUEST_PATHS = new Set(['/', '/dashboard', '/today', '/practice', '/league', '/profile', '/path', '/sections', '/settings', '/mobile-app', '/onboarding', '/login'])

/** Shu manzil mehmonga ochiqmi. */
export function isGuestAllowedPath(pathname: string): boolean {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (GUEST_PATHS.has(p)) return true
  if (/^\/lang\/[a-z]+$/.test(p)) return true // til sahifalari (bayroqlar) — hammaga ochiq
  if (/^\/(alphabet|day)\/[^/]+$/.test(p)) return true
  const m = /^\/lesson\/([^/]+)\/[^/]+$/.exec(p)
  return m !== null && guestDayIds().has(decodeURIComponent(m[1]!))
}

/** «Mehmon sifatida davom etiş» tanlovi — sahifa qayta yuklanganda ham eslab qolinadi. */
const GUEST_FLAG = 'aea-guest-mode'

export function rememberGuest(on: boolean): void {
  try {
    if (on) localStorage.setItem(GUEST_FLAG, '1')
    else localStorage.removeItem(GUEST_FLAG)
  } catch {
    /* xotira yopiq (maxfiy oyna) — tanlov faqat shu sessiyada */
  }
}

export function guestRemembered(): boolean {
  try {
    return localStorage.getItem(GUEST_FLAG) === '1'
  } catch {
    return false
  }
}
