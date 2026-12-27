/**
 * Hisobga kirgan o'quvchining natijasi serverga o'zi boradi, tugma bosish shart emas
 * (Android: `AppStore.scheduleSync`). ESKI KAMCHILIK: veb faqat Sozlamalardagi tugma yoki
 * chiqishda yuborardi, shuning uchun oflayn berilgan javob ulanish qaytganda ham telefonda ko'rinmasdi.
 *
 * Yuboriladigan qator bo'lmasa so'rov ham ketmaydi. Server rad etgan qatorlar har daqiqada
 * qayta urinilmaydi: ular yangi javob bilan yoki internet qaytganda yana yuboriladi.
 */
import { useEffect, useRef, type RefObject } from 'react'
import { pendingRows } from './sync'
import type { AppData } from './types'

/** Birinchi o'zgarishdan keyin shuncha kutiladi — ketma-ket javoblar birga ketadi. */
export const AUTO_SYNC_DELAY_MS = 6_000
/** Ikki sinxron boshlanishi orasidagi eng kam vaqt. */
export const AUTO_SYNC_GAP_MS = 60_000
/** Serverni o'qib bo'lmasa keyingi urinish. */
export const AUTO_SYNC_RETRY_MS = 5 * 60_000

export function useAutoSync(data: AppData, active: boolean, sync: () => Promise<{ pulled: boolean }>, lastSyncAt: RefObject<number>): void {
  const latest = useRef({ data, sync })
  const onChange = useRef(() => {})

  useEffect(() => {
    latest.current = { data, sync }
  }, [data, sync])

  useEffect(() => {
    if (!active) return
    let closed = false
    let timer: number | undefined
    let dueAt = Infinity
    let refused = new Set<string>()

    const run = async () => {
      window.clearTimeout(timer)
      dueAt = Infinity
      const rows = await pendingRows(latest.current.data)
      if (closed || rows.every((r) => refused.has(r))) return
      const { pulled } = await latest.current.sync()
      if (closed) return
      if (!pulled) return later(AUTO_SYNC_RETRY_MS)
      const tried = new Set(rows)
      refused = new Set((await pendingRows(latest.current.data)).filter((r) => tried.has(r)))
    }
    /** Ertaroq belgilangan vaqt surilmaydi: uzluksiz mashqda ham yuboriladi. */
    const later = (ms: number) => {
      if (Date.now() + ms >= dueAt) return
      window.clearTimeout(timer)
      dueAt = Date.now() + ms
      timer = window.setTimeout(() => void run(), ms)
    }
    onChange.current = () => later(Math.max(AUTO_SYNC_DELAY_MS, lastSyncAt.current + AUTO_SYNC_GAP_MS - Date.now()))

    // Ilova yig'ilganda yoki yopilayotganda kutib o'tirilmaydi.
    const onHide = () => {
      if (document.visibilityState === 'hidden' && dueAt !== Infinity) void run()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      closed = true
      window.clearTimeout(timer)
      onChange.current = () => {}
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [active, lastSyncAt])

  useEffect(() => onChange.current(), [data, active])
}
