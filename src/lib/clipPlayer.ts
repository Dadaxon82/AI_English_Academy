/**
 * Harf darsi audiosi: tinglash, pauza, qayta tinglash va sekin tezlik.
 *
 * Fayl avval to'liq yuklanadi (`fetch` → service worker keshi → oflayn ham
 * ishlaydi), keyin o'ynaladi. Yuklanmagan yozuv jim qolmaydi: holati `error`
 * bo'ladi, sahifa buni aytadi va savolni baholamaydi. `onHeard` faqat yozuv
 * OXIRIGACHA eshitilganda chaqiriladi.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { findLetterAudio } from '../content/a0/letters'
import { assetUrl } from './audio'

export type ClipStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

export const SLOW_RATE = 0.7

const ready = new Map<string, string>()

/** Yozuvni yuklab, mahalliy manzilini qaytaradi. Xato keshlanmaydi: keyingi bosishda qayta uriniladi. */
async function loadClip(id: string): Promise<string> {
  const hit = ready.get(id)
  if (hit) return hit
  const clip = findLetterAudio(id)
  if (!clip) throw new Error(`audio topilmadi: ${id}`)
  const res = await fetch(assetUrl(clip.src))
  if (!res.ok) throw new Error(`audio yuklanmadi: ${res.status}`)
  const url = URL.createObjectURL(await res.blob())
  ready.set(id, url)
  return url
}

/** Dars ochilganda hamma yozuvni oldindan yuklash (keyin internet uzilsa ham eshitiladi). */
export function usePreloadedClips(ids: readonly string[]): void {
  const key = ids.join()
  useEffect(() => {
    for (const id of key.split(',').filter(Boolean)) void loadClip(id).catch(() => undefined)
  }, [key])
}

export interface Clips {
  statusOf(id: string): ClipStatus
  toggle(id: string): void
  /** Keyingi qadamga o'tilganda ovoz to'xtaydi. */
  stop(): void
  slow: boolean
  setSlow(on: boolean): void
  /** Oxirgi bosilgan yozuv ochilmadi. */
  failed: boolean
}

export function useClips(onHeard?: (id: string) => void): Clips {
  const [cur, setCur] = useState<{ id: string; status: ClipStatus } | null>(null)
  const [slow, setSlowState] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const turn = useRef(0)

  useEffect(
    () => () => {
      turn.current += 1
      audio.current?.pause()
    },
    [],
  )

  const start = useCallback(
    async (id: string, rate: number) => {
      const mine = ++turn.current
      const set = (status: ClipStatus) => {
        if (mine === turn.current) setCur({ id, status })
      }
      audio.current?.pause()
      set('loading')
      try {
        const url = ready.get(id) ?? (await loadClip(id))
        if (mine !== turn.current) return
        const el = new Audio(url)
        el.playbackRate = rate
        el.onended = () => {
          set('idle')
          if (mine === turn.current) onHeard?.(id)
        }
        el.onerror = () => set('error')
        audio.current = el
        await el.play()
        if (!el.ended) set('playing')
      } catch {
        set('error')
      }
    },
    [onHeard],
  )

  const toggle = (id: string) => {
    const el = audio.current
    if (el && cur?.id === id && cur.status === 'playing') {
      el.pause()
      setCur({ id, status: 'paused' })
    } else if (el && cur?.id === id && cur.status === 'paused') {
      setCur({ id, status: 'playing' })
      void el.play().catch(() => setCur({ id, status: 'error' }))
    } else {
      void start(id, slow ? SLOW_RATE : 1)
    }
  }

  const stop = useCallback(() => {
    turn.current += 1
    audio.current?.pause()
    setCur(null)
  }, [])

  return {
    stop,
    statusOf: (id) => (cur?.id === id ? cur.status : 'idle'),
    toggle,
    slow,
    setSlow: (on) => {
      setSlowState(on)
      if (audio.current) audio.current.playbackRate = on ? SLOW_RATE : 1
    },
    failed: cur?.status === 'error',
  }
}
