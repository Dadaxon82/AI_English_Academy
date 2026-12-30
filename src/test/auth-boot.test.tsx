/** Ilova oçilişi: internetsiz sessiya, tiklaş havolasi, kutubxona yuklanmasligi. */
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({
  session: null as unknown,
  listener: null as ((event: string, session: unknown) => void) | null,
  duringGetSession: null as string | null,
  failLoad: false,
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => {
    if (auth.failLoad) throw new Error('chunk')
    return {
      auth: {
        onAuthStateChange: (cb: typeof auth.listener) => {
          auth.listener = cb
          return { data: { subscription: { unsubscribe: () => {} } } }
        },
        getSession: async () => {
          if (auth.duringGetSession) auth.listener?.(auth.duringGetSession, auth.session)
          return { data: { session: auth.session }, error: null }
        },
        signOut: async () => ({ error: null }),
      },
    }
  },
}))

const KEY = 'sb-demo-auth-token'

async function openApp() {
  const { default: App } = await import('../App')
  render(<App />)
}

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('VITE_SUPABASE_URL', 'https://demo.supabase.co')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon')
  Object.assign(auth, { session: null, listener: null, duringGetSession: null, failLoad: false })
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})
afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

describe('ilova oçilişi (Supabase ulangan)', () => {
  it('token yangilanmasa ham saqlangan hisob bilan oçiladi, kiriş sahifasiga otmaydi', async () => {
    localStorage.setItem(KEY, JSON.stringify({ user: { id: 'u-1', email: 'a@example.com' } }))
    await openApp()
    await waitFor(() => expect(screen.queryAllByRole('navigation').length).toBeGreaterThan(0))
    expect(screen.queryByText('Mehmon sifatida davom etiş')).toBeNull()
  })

  it('sessiya yöq bölsa — kiriş sahifasi', async () => {
    await openApp()
    expect(await screen.findByText('Mehmon sifatida davom etiş')).toBeTruthy()
  })

  it('`getSession` payti kelgan PASSWORD_RECOVERY yöqolmaydi', async () => {
    auth.session = { user: { id: 'u-1', email: 'a@example.com' } }
    auth.duringGetSession = 'PASSWORD_RECOVERY'
    await openApp()
    expect(await screen.findByText('Yangi parol örnatiş')).toBeTruthy()
  })

  it('kutubxona yuklanmasa ham kiriş sahifasi körinadi', async () => {
    auth.failLoad = true
    await openApp()
    expect(await screen.findByText('Mehmon sifatida davom etiş')).toBeTruthy()
  })

  it('eskirgan havola sababi aytiladi', async () => {
    window.history.replaceState(null, '', '/#error=access_denied&error_code=otp_expired')
    await openApp()
    expect(await screen.findByText(/Havola eskirgan/)).toBeTruthy()
    expect(window.location.hash).toBe('')
  })
})

describe('safeErrorMessage', () => {
  it('sabab aniq kod yoki iboradan olinadi', async () => {
    const { safeErrorMessage } = await import('../lib/supabase')
    expect(safeErrorMessage({ message: 'Error generating link' })).toMatch(/Xatolik yuz berdi/)
    expect(safeErrorMessage({ message: 'email rate limit exceeded', status: 429 })).toMatch(/Juda köp/)
    expect(safeErrorMessage({ message: 'Invalid API key', status: 401 })).not.toMatch(/parol/)
    expect(safeErrorMessage({ message: 'Invalid login credentials', status: 400 })).toMatch(/Email yoki parol/)
  })
})

describe('reja izi (addieRemote)', () => {
  it('server rad etsa keyingi safar qayta yuboriladi, saqlansa — yuborilmaydi', async () => {
    const insert = vi.fn().mockResolvedValueOnce({ error: { code: 'X' } }).mockResolvedValue({ error: null })
    vi.doMock('../lib/supabase', () => ({
      supabaseConfigured: true,
      getSupabase: async () => ({ auth: { getSession: async () => ({ data: { session: { user: { id: 'u-1' } } }, error: null }) }, from: () => ({ insert }) }),
    }))
    const { saveAdaptivePlan } = await import('../lib/addieRemote')
    const plan = { level: 'A1', targetDifficulty: 2, difficultyReasonUz: '', weakSkills: [], focus: [], actions: [] } as never
    expect((await saveAdaptivePlan(plan)).ok).toBe(false)
    expect(await saveAdaptivePlan(plan)).toEqual({ ok: true, data: 'saved' })
    expect(await saveAdaptivePlan(plan)).toEqual({ ok: true, data: 'unchanged' })
    vi.doUnmock('../lib/supabase')
  })
})
