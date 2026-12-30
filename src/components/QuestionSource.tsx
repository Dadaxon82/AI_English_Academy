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
import { lessonAudioSrc } from '../lib/audio'
import { Ic } from './Art'
import AudioPlayer from './AudioPlayer'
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
        className="justify-self-start inline-flex items-center gap-1.5 rounded-xl border-2 border-b-4 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide min-h-11 text-[var(--info-text)] bg-[var(--panel)] hover:bg-[var(--panel-2)]"
      >
        <Ic name={kind === 'passage' ? 'book' : 'ear'} size={22} /> {open ? 'Yopiş' : kind === 'passage' ? 'Matnni köriş' : 'Audioni qayta tinglaş'}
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
  const [src, setSrc] = useState<string | null>()
  useEffect(() => {
    let alive = true
    void lessonAudioSrc(task.audio).then((v) => alive && setSrc(v))
    return () => {
      alive = false
    }
  }, [task.audio])

  if (src === undefined) return <p className="text-sm muted">Yozuv yuklanmoqda…</p>
  if (src === null) return <TranscriptAudio transcript={task.audio.transcript} title={task.title} />
  return (
    <AudioPlayer
      src={src}
      title={task.title}
      durationSec={task.audio.durationSec}
      text={
        <div className="grid gap-1.5" lang="en">
          {task.audio.transcript.map((l, i) => (
            <p key={i}>{l.text}</p>
          ))}
        </div>
      }
    />
  )
}
