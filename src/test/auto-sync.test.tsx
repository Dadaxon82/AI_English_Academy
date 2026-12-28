/**
 * Avtomatik sinxron (veb): hisobga kirgan o'quvchining javobi tugma bosilmasdan serverga yetadi.
 */
import { act, cleanup, render } from '@testing-library/react'
import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', async (importOriginal) => {
  const real = await importOriginal<typeof import('../lib/supabase')>()
  const fake = await import('./fakeSupabase')
  return { ...real, supabaseConfigured: true, getSupabase: () => fake.client }
})

import { server } from './fakeSupabase'
import { AUTO_SYNC_DELAY_MS, AUTO_SYNC_GAP_MS, AUTO_SYNC_RETRY_MS } from '../lib/autoSync'
import { StoreProvider } from '../lib/store'
import { useStore, type StoreValue } from '../lib/storeContext'
import { a1 } from '../content'

const UID = 'u-test'
const live = {} as { store: StoreValue }
function Probe() {
  const store = useStore()
  useEffect(() => {
    live.store = store
  }, [store])
  return null
}
const upserts = () => server.calls.filter((c) => c.op === 'upsert').length
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const answer = (correct = true) =>
  act(async () => {
    live.store.actions.recordAttempt({ exercise: a1.grammar[0]!.exercises[0]!, correct, partial: correct ? 1 : 0, given: 'am', secondsSpent: 5, source: 'practice' })
  })
const setOnline = (v: boolean) => {
  Object.defineProperty(navigator, 'onLine', { value: v, configurable: true })
  return act(async () => void window.dispatchEvent(new Event(v ? 'online' : 'offline')))
}
async function open(userId = UID, remoteSync = true) {
  render(<StoreProvider userId={userId} remoteSync={remoteSync}><Probe /></StoreProvider>)
  await vi.waitFor(() => expect(live.store.ready).toBe(true))
}

beforeEach(() => {
  localStorage.clear()
  server.reset(UID)
  vi.useFakeTimers({ shouldAdvanceTime: true })
})
afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true })
})

describe('avtomatik sinxron', () => {
  it('javob tugma bosilmasdan serverga yetadi, ketma-ket javoblar birga ketadi', async () => {
    await open()
    await answer()
    await answer(false)
    expect(server.rows('exercise_attempts')).toHaveLength(0)
    await wait(AUTO_SYNC_DELAY_MS + 200)
    expect(server.rows('exercise_attempts')).toHaveLength(2)
  })

  it('yuboriladigan narsa bölmasa sörov ham ketmaydi', async () => {
    await open()
    await wait(AUTO_SYNC_GAP_MS * 2)
    const calls = server.calls.length
    await wait(AUTO_SYNC_GAP_MS * 10)
    expect(server.calls.length).toBe(calls)
  })

  it('tez-tez javob berilsa ham bir daqiqada bir martadan köp yuborilmaydi', async () => {
    await open()
    let runs = 0
    let last = 0
    for (let i = 0; i < 30; i++) {
      await answer()
      await wait(4_000)
      const n = server.rows('exercise_attempts').length
      if (n !== last) runs++
      last = n
    }
    expect(runs).toBeGreaterThanOrEqual(2)
    expect(runs).toBeLessThanOrEqual(3)
  })

  it('oflayn javob internet qaytganda özi yuboriladi', async () => {
    await open()
    await setOnline(false)
    await answer()
    await wait(AUTO_SYNC_GAP_MS * 3)
    expect(server.rows('exercise_attempts')).toHaveLength(0)
    await setOnline(true)
    await wait(AUTO_SYNC_DELAY_MS + 200)
    expect(server.rows('exercise_attempts')).toHaveLength(1)
  })

  it('oflayn javobdan keyin ilova yopilsa, keyingi oçilişda yuboriladi', async () => {
    await open()
    await setOnline(false)
    await answer()
    await wait(1_000)
    cleanup()
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true })
    await open()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    expect(server.rows('exercise_attempts')).toHaveLength(1)
  })

  it('server rad etgan qator har daqiqada qayta urinilmaydi, yangi javob esa yuboriladi', async () => {
    server.failRow = (table) => (table === 'user_settings' ? '23514' : null)
    await open()
    await answer()
    await wait(AUTO_SYNC_GAP_MS * 4)
    const calls = upserts()
    await wait(AUTO_SYNC_GAP_MS * 20)
    expect(upserts()).toBe(calls)
    await answer()
    await wait(AUTO_SYNC_GAP_MS + AUTO_SYNC_DELAY_MS)
    expect(server.rows('exercise_attempts')).toHaveLength(2)
  })

  it('server öqilmasa faqat javoblar ketadi: yangi qurilma serverdagi natijani bosib ketmaydi, keyin özi birlaştiradi', async () => {
    const plan = () => server.rows('learning_plans')[0]!.plan as { xp: number }
    await open()
    for (let i = 0; i < 3; i++) await answer()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    const first = plan().xp
    cleanup()
    localStorage.clear()
    server.failRead = true
    await open()
    expect(live.store.data.attempts).toHaveLength(0)
    await answer()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    expect(server.rows('exercise_attempts')).toHaveLength(4)
    expect(plan().xp).toBe(first)
    server.failRead = false
    await wait(AUTO_SYNC_RETRY_MS + 200)
    expect(live.store.data.attempts).toHaveLength(4)
    expect(live.store.data.xp).toBe(first)
    expect(plan().xp).toBe(first)
  })

  it('server vaqtinça yozmasa navbat keyinroq özi qayta yuboriladi', async () => {
    server.failRow = () => ({ code: 'PGRST002', message: 'Could not query the database for the schema cache. Retrying.' })
    await open()
    await answer()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    const calls = upserts()
    expect(calls).toBeGreaterThan(0)
    await wait(AUTO_SYNC_GAP_MS * 2)
    expect(upserts()).toBe(calls) // server nosoz paytda har daqiqada bezovta qilinmaydi
    server.failRow = null
    await wait(AUTO_SYNC_RETRY_MS)
    expect(server.rows('exercise_attempts')).toHaveLength(1)
    expect(server.rows('learning_plans')).toHaveLength(1)
  })

  it('boşqa qurilma öqiş va yoziş orasida saqlasa, ikkala natija ham serverda va ekranda qoladi', async () => {
    const plan = () => server.rows('learning_plans')[0]!.plan as { xp: number; path: { completedDays: string[] } }
    await open()
    await answer()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    let times = 0
    server.beforeWrite = (table) => {
      if (table !== 'learning_plans' || ++times > 2) return
      const row = server.rows(table)[0]!
      server.put(table, { ...row, plan: { ...plan(), path: { ...plan().path, completedDays: [...plan().path.completedDays, `a1-day-0${times}`] } } })
    }
    await answer()
    await wait(AUTO_SYNC_GAP_MS + AUTO_SYNC_DELAY_MS)
    expect(times).toBe(3) // ikki marta to'qnashdi, uchinchisida yozildi
    expect(plan().path.completedDays).toEqual(['a1-day-01', 'a1-day-02'])
    expect(live.store.data.path.completedDays).toEqual(['a1-day-01', 'a1-day-02'])
    expect(plan().xp).toBe(live.store.data.xp)
    expect(server.rows('exercise_attempts')).toHaveLength(2)
  })

  it('oflayn oçilgan ilova internet qaytganda boşqa qurilmadagi natijani özi öqiydi', async () => {
    await open()
    await answer()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    cleanup()
    const row = server.rows('learning_plans')[0]!
    const plan = row.plan as { path: { completedDays: string[] } }
    server.put('learning_plans', { ...row, plan: { ...plan, path: { ...plan.path, completedDays: ['a1-day-01'] } } })

    server.failRead = true
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })
    await open()
    await wait(AUTO_SYNC_GAP_MS * 2)
    expect(live.store.data.attempts).toHaveLength(1)
    expect(live.store.data.path.completedDays).toEqual([])
    server.failRead = false
    await setOnline(true)
    await wait(AUTO_SYNC_DELAY_MS + 200)
    expect(live.store.data.path.completedDays).toEqual(['a1-day-01'])
    const calls = server.calls.length
    await wait(AUTO_SYNC_GAP_MS * 10)
    expect(server.calls.length).toBe(calls) // bir marta öqildi, keyin server bezovta qilinmaydi
  })

  it('birinçi oçilişda server javob bermasa, natijasi bor qurilma ham uni keyinroq özi öqiydi', async () => {
    await open()
    await answer()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    cleanup()
    const row = server.rows('learning_plans')[0]!
    const plan = row.plan as { path: { completedDays: string[] } }
    server.put('learning_plans', { ...row, plan: { ...plan, path: { ...plan.path, completedDays: ['a1-day-01'] } } })
    server.failRead = true
    await open()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    const calls = server.calls.length
    await wait(AUTO_SYNC_GAP_MS * 3)
    expect(server.calls.length).toBe(calls) // server nosoz paytda har daqiqada soralmaydi
    server.failRead = false
    await wait(AUTO_SYNC_RETRY_MS)
    expect(live.store.data.path.completedDays).toEqual(['a1-day-01'])
  })

  it('yangi qurilmada server birinçi oçilişda javob bermasa, natija keyinroq özi keladi', async () => {
    await open()
    await answer()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    cleanup()
    localStorage.clear()
    server.failRead = true
    await open()
    await wait(AUTO_SYNC_DELAY_MS + 200)
    expect(live.store.data.attempts).toHaveLength(0)
    const calls = server.calls.length
    await wait(AUTO_SYNC_GAP_MS * 3)
    expect(server.calls.length).toBe(calls) // server nosoz paytda har daqiqada soralmaydi
    server.failRead = false
    await wait(AUTO_SYNC_RETRY_MS)
    expect(live.store.data.attempts).toHaveLength(1)
  })

  it('ketayotgan sinxron paytida berilgan javob çiqişdan oldin yetib boradi', async () => {
    server.slowMs = 200
    await open()
    await answer()
    act(() => void live.store.actions.sync())
    await wait(100)
    await answer()
    // Çiqiş tugmasi: sinxron tugagan zahoti hisob yopiladi
    let sent = 0
    act(() => void live.store.actions.sync().then(() => (sent = server.rows('exercise_attempts').length)))
    await wait(AUTO_SYNC_DELAY_MS - 1_000)
    expect(sent).toBe(2)
  })

  it('mehmon hisobida serverga heç narsa yuborilmaydi', async () => {
    await open('local-guest', false)
    await answer()
    await wait(AUTO_SYNC_GAP_MS * 2)
    expect(server.calls).toHaveLength(0)
  })
})
