/**
 * Supabase mijoz qatlami.
 *
 * Siyosat:
 *  - Supabase SOZLANMAGAN bo'lsa ilova to'liq ishlayveradi (mahalliy
 *    IndexedDB / localStorage). "Ulangan" deb ko'rsatilmaydi.
 *  - Anon kalit FQAT VITE_SUPABASE_ANON_KEY orqali keladi.
 *  - Service role key bu yerga HECH QACHON kirmaydi (serverda qoladi).
 */

import type { SupabaseClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const anon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

export const supabaseConfigured = Boolean(url && anon && /^https?:\/\//.test(url))

let client: Promise<SupabaseClient> | null = null

/**
 * Mijoz KERAK bo'lganda yuklanadi (dinamik import, alohida chunk): Supabase
 * sozlanmagan (mehmon) rejimda ~170 KB kutubxona umuman yuklanmaydi.
 */
export function getSupabase(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured) return Promise.resolve(null)
  client ??= import('@supabase/supabase-js')
    .then(({ createClient }) =>
      createClient(url as string, anon as string, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        global: { headers: { 'x-application-name': 'ai-english-academy' } },
      }),
    )
    .catch((err: unknown) => {
      client = null // tarmoq uzilgan paytdagi yiqiliş eslab qolinmasin — keyingi çaqiruv qayta yuklaydi
      throw err
    })
  return client
}

/**
 * Qurilmada saqlangan sessiya egasi. Internetsiz oçilganda muddati ötgan token
 * yangilanmaydi va `getSession()` sessiyani BÖŞ qaytaradi, lekin uni öçirmaydi
 * (server rad etsagina öçiradi) — şu holatda foydalanuvçi kiriş sahifasiga otilmasin.
 */
export function storedUser(): { id: string; email: string | null } | null {
  if (!supabaseConfigured) return null
  try {
    const raw = localStorage.getItem(`sb-${new URL(url as string).hostname.split('.')[0]}-auth-token`)
    const user = raw ? (JSON.parse(raw) as { user?: { id?: unknown; email?: unknown } }).user : null
    return typeof user?.id === 'string' ? { id: user.id, email: typeof user.email === 'string' ? user.email : null } : null
  } catch {
    return null
  }
}

/** Emaildagi eskirgan yoki işlatilgan havola `#error=…` bilan qaytadi: sababni oladi va manzilni tozalaydi. */
export function takeAuthLinkError(): string | null {
  if (!window.location.hash.startsWith('#error')) return null
  const code = new URLSearchParams(window.location.hash.slice(1)).get('error_code')
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
  return code === 'otp_expired' ? 'Havola eskirgan yoki allaqaçon işlatilgan. Yangisini sörang.' : 'Havola işlamadi. Yangisini sörang.'
}

export interface Profile {
  id: string
  email: string | null
  display_name: string | null
  created_at: string
}

/**
 * Auth holati. `offline` — Supabase sozlanmagan yoki tarmoq yo'q;
 * bu holda ilova mehmon (guest) rejimida ishlaydi.
 */
export type AuthState =
  | { kind: 'local-only'; userId: string }
  | { kind: 'signed-in'; userId: string; email: string | null }
  | { kind: 'signed-out' }
  | { kind: 'checking' }

let guestId = `local-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`

export function localGuestId(): string {
  const KEY = 'aea-guest-id'
  try {
    guestId = localStorage.getItem(KEY) ?? guestId
    localStorage.setItem(KEY, guestId)
  } catch {
    /* xotira yopiq — id faqat şu oynada yaşaydi */
  }
  return guestId
}

/** Xatolarni xavfsiz matnga aylantirish (token/SQL sizib chiqmasin). */
export function safeErrorMessage(err: unknown): string {
  if (!err) return "Noma'lum xatolik. Qayta urinib köring."
  const e = err as { message?: string; code?: string; status?: number }
  const msg = (e.message ?? '').toLowerCase()
  if (e.code === 'invalid_credentials' || msg.includes('invalid login')) return 'Email yoki parol notöğri.'
  if (msg.includes('network') || msg.includes('failed to fetch')) return 'Internet aloqasi yöq. Ulanişni tekşiring.'
  if (e.status === 429 || msg.includes('rate limit') || msg.includes('security purposes')) return 'Juda köp uriniş. Birozdan keyin qayta urinib köring.'
  if (msg.includes('already registered')) return 'Bu email allaqaçon röyxatdan ötgan.'
  if (e.code === 'email_not_confirmed' || msg.includes('not confirmed')) return 'Emailingizni tasdiqlang. Kelgan xatni tekşiring.'
  return 'Xatolik yuz berdi. Keyinroq qayta urinib köring.'
}
