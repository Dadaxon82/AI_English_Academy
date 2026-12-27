/**
 * Harf darsidagi bitta savol. Tinglash va tanlash alohida amallar: tovush
 * tugmasi javobni tanlamaydi. Savolning hamma yozuvi oxirigacha eshitilmaguncha
 * «Tekşiriş» ochilmaydi, yozuv ochilmasa savol baholanmasdan qoldiriladi.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { findLetterAudio, ipaOf, type LetterExample, type LetterItem, type LetterOption } from '../../content/a0/letters'
import type { Clips } from '../../lib/clipPlayer'
import { optionLabel } from '../../lib/letterLesson'
import { CHUNKY_GO, CHUNKY_NO, CHUNKY_OFF, chunkyPlain } from '../chunky'
import { NumBadge } from '../exercise/inputs'
import { cardCls, cardOn, chunkyBtn } from '../exercise/styles'
import { MascotExerciseFeedback, MascotSpeechBubble } from '../Mascot'
import { ClipButton, ClipControls, ClipIconButton } from './ClipButton'

/** Berilgan javobning ekrandagi natijasi. */
export interface Outcome {
  optionId: string
  correct: boolean
  xp: number
  /** «Yurak qaytdi» kabi bir martalik xabar. */
  noteUz: string | null
  /** To'g'ri variant va izoh ko'rsatiladimi (testda — faqat natija sahifasida). */
  reveal: boolean
}

export interface QuestionProps {
  item: LetterItem
  options: LetterOption[]
  clips: Clips
  heard: ReadonlySet<string>
  badgeUz: string
  noteUz?: string
  outcome: Outcome | null
  /** Birinchi xatodan keyin: yordam, yengilroq misol va o'chirilgan variant. */
  retry: { wrongId: string; example: LetterExample } | null
  allowTranscript: boolean
  children?: ReactNode
  onAnswer: (optionId: string, transcriptUsed: boolean) => void
  onNext: () => void
  onSkip: () => void
}

export function ExampleBox({ example, clips }: { example: LetterExample; clips: Clips }) {
  return (
    <div className="grid gap-2">
      <p>
        <b>Yengilroq misol.</b> {example.textUz}
      </p>
      {example.clips.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {example.clips.map((c) => (
            <ClipButton key={c.audioId} clips={clips} id={c.audioId} label={c.labelUz} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function Question({ item, options, clips, heard, badgeUz, noteUz, outcome, retry, allowTranscript, children, onAnswer, onNext, onSkip }: QuestionProps) {
  const [choice, setChoice] = useState<string | null>(null)
  const [transcript, setTranscript] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  // Yangi savol yoki ikkinchi urinish: klaviatura va ekran o'quvchi savol boshidan davom etadi.
  useEffect(() => heading.current?.focus(), [retry?.wrongId])

  const needed = [...new Set([item.audioId, ...options.map((o) => o.audioId)].filter((x): x is string => x !== undefined))]
  const played = needed.filter((id) => heard.has(id)).length
  const allHeard = played === needed.length
  const picked = choice !== null && choice !== retry?.wrongId ? choice : null
  const canCheck = allHeard && picked !== null

  const main = outcome ? onNext : canCheck ? () => onAnswer(picked!, transcript) : null

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return
      const tag = document.activeElement?.tagName
      if (e.key === 'Enter') {
        // Tugma yoki havola focus'da bo'lsa brauzer uni o'zi bosadi.
        if (!main || tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return
        e.preventDefault()
        main()
        return
      }
      const o = options[Number(e.key) - 1]
      if (outcome || !o || o.id === retry?.wrongId) return
      e.preventDefault()
      setChoice(o.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const audio = item.audioId ? findLetterAudio(item.audioId) : undefined
  const tone = (o: LetterOption) => {
    if (outcome?.reveal && o.id === item.answerId) return 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 font-bold'
    if (outcome && o.id === outcome.optionId) return outcome.correct ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 font-bold' : 'border-rose-400 bg-rose-50 dark:bg-rose-950/30 font-bold'
    return o.id === picked ? cardOn : outcome ? '' : 'hover:bg-[var(--panel-2)]'
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">{badgeUz}</p>
        <h2 ref={heading} tabIndex={-1} className="text-xl sm:text-2xl font-extrabold leading-tight outline-none">
          {item.promptUz}
        </h2>
        {noteUz && <p className="text-sm muted">{noteUz}</p>}
        <div role="status">
          {retry && !outcome && (
            <MascotSpeechBubble
              className="mt-3"
              mood="encourage"
              title="Hali töğri emas. Yana bir urinib köring."
              message={
                <div className="grid gap-3">
                  <p>{item.hintUz}</p>
                  <ExampleBox example={retry.example} clips={clips} />
                </div>
              }
            />
          )}
        </div>
      </div>

      {children}

      {audio && (
        <div className="grid gap-2">
          <div className="flex flex-wrap gap-2">
            <ClipButton clips={clips} id={audio.id} label="Tinglaş" />
            {allowTranscript && !outcome && !transcript && (
              <button type="button" className="rounded-xl px-3 py-2 text-sm font-semibold underline" onClick={() => setTranscript(true)}>
                Matnini körsatiş
              </button>
            )}
          </div>
          {(transcript || outcome?.reveal) && (
            <p className="text-sm">
              <span lang="en" className="font-bold">
                {audio.transcript}
              </span>{' '}
              <span className="muted">{ipaOf(audio.id)}</span>
              {transcript && !outcome && <span className="muted"> · javob «yordam bilan» deb yoziladi</span>}
            </p>
          )}
        </div>
      )}

      <fieldset className="grid gap-2.5" disabled={outcome !== null}>
        <legend className="sr-only">Javob variantlari</legend>
        {options.map((o, i) => (
          <div key={o.id} className="flex items-stretch gap-2">
            {o.audioId && <ClipIconButton clips={clips} id={o.audioId} label={o.text ?? `${i + 1}-tovuş`} />}
            <label
              className={`${cardCls} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ring)] ${tone(o)} ${
                o.id === retry?.wrongId ? 'opacity-50 line-through' : ''
              }`}
            >
              <input
                type="radio"
                name={item.id}
                value={o.id}
                className="sr-only"
                checked={(outcome?.optionId ?? picked) === o.id}
                disabled={o.id === retry?.wrongId}
                onChange={() => setChoice(o.id)}
              />
              <NumBadge n={i + 1} on={o.id === picked} />
              <span className="flex-1 text-center text-lg" lang={o.text ? 'en' : undefined}>
                {o.text ?? `${i + 1}-tovuş`}
                {outcome?.reveal && !o.text && <span className="muted"> {optionLabel(o)}</span>}
              </span>
              <span className="w-7 shrink-0" aria-hidden />
            </label>
          </div>
        ))}
      </fieldset>

      {needed.length > 0 && <ClipControls clips={clips} ids={needed} />}

      <div
        className={`rounded-2xl border-2 px-3.5 sm:px-5 py-3.5 sm:py-4 grid gap-3 ${
          !outcome
            ? 'bg-[var(--panel-2)]'
            : outcome.correct
              ? 'bg-emerald-50 border-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-700'
              : 'bg-rose-50 border-rose-300 dark:bg-rose-950/30 dark:border-rose-700'
        }`}
      >
        {outcome && (
          <MascotExerciseFeedback
            bare
            correct={outcome.correct}
            xp={outcome.xp}
            whyUz={[outcome.reveal ? item.whyUz : 'Izohi natija sahifasida.', outcome.noteUz].filter(Boolean).join(' ')}
          />
        )}
        {!outcome && !allHeard && (
          <p className="text-sm" role="status">
            Avval yozuvlarni oxirigaça tinglang: <b className="tabular-nums">{`${played}/${needed.length}`}</b>
          </p>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {!outcome && clips.failed && (
            <button type="button" className={chunkyPlain} onClick={onSkip}>
              Savolni qoldiriş
            </button>
          )}
          <button
            type="button"
            className={`${chunkyBtn} ${!main ? CHUNKY_OFF : outcome && !outcome.correct ? CHUNKY_NO : CHUNKY_GO}`}
            disabled={!main}
            onClick={() => main?.()}
          >
            {outcome ? 'Davom etiş' : 'Tekşiriş'}
          </button>
        </div>
        <p className="text-[11px] muted hidden sm:block">
          Klaviatura: <b>1–{options.length}</b> — variant tanlaş, <b>Enter</b> — {outcome ? 'davom etiş' : 'tekşiriş'}.
        </p>
      </div>
    </div>
  )
}
