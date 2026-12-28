/**
 * Hisobga kirgan o'quvchining natijasi serverga o'zi boradi, tugma bosish shart emas
 * (Android: `AppStore.scheduleSync`). ESKI KAMCHILIK: veb faqat Sozlamalardagi tugma yoki
 * chiqishda yuborardi, shuning uchun oflayn berilgan javob ulanish qaytganda ham telefonda ko'rinmasdi.
 *
 * Yuboriladigan qator bo'lmasa so'rov ham ketmaydi; faqat server hali o'qilmagan bo'lsa (ilova internetsiz
 * ochilgan) bir marta o'qiladi. Vaqtinchalik xatodan keyin (server javob
 * bermadi, boshqa qurilma bilan to'qnashdi) o'zi qayta uriniladi. Server rad etgan qatorlar esa
 * har daqiqada qayta urinilmaydi: ular yangi javob bilan yoki internet qaytganda yana yuboriladi.
 */
import { useEffect, useRef, type RefObject } from 'react'
import { pendingRows } from './sync'
import type { AppData } from './types'

/** Birinchi o'zgarishdan keyin shuncha kutiladi — ketma-ket javoblar birga ketadi. */
export const AUTO_SYNC_DELAY_MS = 6_000
/** Ikki sinxron boshlanishi orasidagi eng kam vaqt. */
export const AUTO_SYNC_GAP_MS = 60_000
/** Vaqtinchalik xatodan keyingi urinish. */
export const AUTO_SYNC_RETRY_MS = 5 * 60_000

export function useAutoSync(data: AppData, active: boolean, sync: () => Promise<{ retry: boolean }>, lastSyncAt: RefObject<number>, unread: RefObject<boolean>): void {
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
    /** Yetmagan yozuvlar va ular qachongacha qayta yuborilmasligi (server rad etgani — `Infinity`). */
    let held = new Map<string, number>()

    /** Kutayotgan ishlar: yuboriladigan qatorlar va hali o'qilmagan server. */
    const waiting = async () => [...(await pendingRows(latest.current.data)), ...(unread.current ? ['unread'] : [])]

    const run = async () => {
      window.clearTimeout(timer)
      dueAt = Infinity
      const rows = await waiting()
      if (closed) return
      const free = Math.min(...rows.map((r) => held.get(r) ?? 0)) - Date.now()
      if (free > 0) return free < Infinity ? later(free) : undefined
      const { retry } = await latest.current.sync()
      if (closed) return
      const until = retry ? Date.now() + AUTO_SYNC_RETRY_MS : Infinity
      const tried = new Set(rows)
      held = new Map((await waiting()).filter((r) => tried.has(r)).map((r) => [r, until]))
      if (retry && !closed) later(AUTO_SYNC_RETRY_MS)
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
  }, [active, lastSyncAt, unread])

  useEffect(() => onChange.current(), [data, active])
}
