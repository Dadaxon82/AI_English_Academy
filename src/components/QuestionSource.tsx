/**
 * Savol manbasi: matn yoki audio savolning yonida turadi.
 *
 * ESKI XATO: kun testi, sakrash testi va Xatolar kundaligida matnga tayanadigan
 * savol («2-kun matniga asoslanib…») matnsiz chiqardi. Manbasiz True / False /
 * Not Given savoliga asosli javob berib bo'lmaydi.
 */

import { useEffect, useState, type ReactNode } from 'react'
import { findQuestionSource } from '../content'
import type { Exercise, ListeningTask, ReadingPassage } from '../content/types'
import { audioItem, loadAudioManifest } from '../lib/audio'
import { MascotFigure } from './Mascot'
import TranscriptAudio from './TranscriptAudio'

/**
 * Darsdan tashqarida chiqqan savol uchun. Matn tugma bilan ochiladi: testdagi
 * topshiriqlarning bir qismi «matnni eslab» deydi, ochiq matn unga zid bo'lardi.
 * Audio darhol pleyer bo'lib turadi: eshitilmaguncha u hech narsani oshkor qilmaydi.
 */
export default function QuestionSource({ exercise }: { exercise: Exercise }) {
  const id = 'passageId' in exercise ? exercise.passageId : undefined
  // Parcha savolning o'zida bo'lsa (`passageExcerpt`), uni mashq oynasi ko'rsatadi.
  if (!id || ('passageExcerpt' in exercise && exercise.passageExcerpt)) return null
  const source = findQuestionSource(id)
  if (!source) return null
  return (
    <ContextToggle key={id} kind={source.kind} startOpen={source.kind === 'audio'}>
      {source.kind === 'passage' ? <PassageText passage={source.item} /> : <LessonAudio task={source.item} />}
    </ContextToggle>
  )
}

export function ContextToggle({ kind, startOpen = false, children }: { kind: 'passage' | 'audio'; startOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(startOpen)
  return (
    <div className="grid gap-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="justify-self-start inline-flex items-center gap-1.5 rounded-xl border-2 border-b-4 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-sky-700 dark:text-sky-300 bg-[var(--panel)] hover:bg-[var(--panel-2)]"
      >
        {kind === 'passage' ? '📖' : '🎧'} {open ? 'Yopiş' : kind === 'passage' ? 'Matnni köriş' : 'Audioni qayta tinglaş'}
      </button>
      {open && (
        // Uzun matn klaviaturada ham aylansin: maydon fokus oladi.
        <div
          role="region"
          aria-label={kind === 'passage' ? 'Savol matni' : 'Savol audiosi'}
          tabIndex={kind === 'passage' ? 0 : undefined}
          className="rounded-2xl border-2 bg-[var(--panel-2)] p-3.5 text-sm max-h-72 overflow-auto"
        >
          {children}
        </div>
      )}
    </div>
  )
}

export function PassageText({ passage }: { passage: ReadingPassage }) {
  return (
    <div className="grid gap-2.5">
      {passage.paragraphs.map((p, i) => (
        <p key={i} className="leading-relaxed" lang="en">
          {p}
        </p>
      ))}
    </div>
  )
}

/**
 * Audio — FAQAT manifestda mavjud bo'lsa pleyer chiziladi (loyiha qoidasi:
 * soxta pleyer yo'q). Bo'lmasa ochiq xabar va transkript.
 */
export function LessonAudio({ task }: { task: ListeningTask }) {
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading')
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    void loadAudioManifest().then(() => {
      if (!alive) return
      const it = audioItem(task.audio.id)
      if (it && it.available && task.audio.fileAvailable) {
        setSrc(it.src)
        setState('ok')
      } else setState('missing')
    })
    return () => {
      alive = false
    }
  }, [task.audio.id, task.audio.fileAvailable])

  if (state === 'loading') return <p className="text-sm muted">Audio tekşirilmoqda…</p>
  if (state === 'missing' || !src) return <TranscriptAudio transcript={task.audio.transcript} title={task.title} />
  return (
    <div className="grid gap-2 justify-items-center">
      <MascotFigure maxHeight="max-h-24" alt="" />
      <audio controls preload="metadata" src={src} className="w-full max-w-md" aria-label={`Audio: ${task.title}`} />
    </div>
  )
}
