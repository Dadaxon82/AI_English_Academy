/**
 * Dars o'yinchisi — Duolingo dars MEXANIKASI (dizayn va qahramon bizniki):
 *  - qadamlar ketma-ket: info kartasi / mashq / gapirish;
 *  - dars ichida ketma-ket to'g'ri javoblar — progress ustida yoziladi;
 *  - xato qilingan mashq dars oxirida yana bir marta beriladi
 *    («XATOLARNI TUZATAMIZ»);
 *  - yakunda «Dars tugadi!»: XP, aniqlik (birinchi urinishlar bo'yicha),
 *    «Darsni ko'rib chiqish» ro'yxati.
 *
 * HAQIQIY HISOB: har javob `recordAttempt(source: 'practice')` — XP, yuraklar,
 * Xatolar daftari; yakunda `completeLesson`.
 */

import { speakEnglish } from '../lib/speech'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Exercise } from '../content/types'
import type { CheckResult } from '../lib/check'
import { SPEECH_PASS, isGraded, speechMatch, type LessonStep } from '../lib/lessons'
import { playFeedback } from '../lib/feedbackSound'
import { countWords } from '../lib/analyze'
import { useStore } from '../lib/storeContext'
import ExerciseRunner from './ExerciseRunner'
import LessonFrame from './LessonFrame'
import { MascotExerciseFeedback } from './Mascot'
import { Hero } from './Art'
import { type HeroName } from '../lib/art'
import { ContextToggle } from './QuestionSource'
import { InfoBanner } from './ui'
import { CHUNKY, CHUNKY_NO, CHUNKY_OFF, CHUNKY_OK, chunkyGreen, chunkyPlain } from './chunky'


interface QueueItem {
  step: LessonStep
  retry: boolean
}

interface ResultRow {
  step: LessonStep
  correct: boolean
  retry: boolean
}

export interface LessonPlayerProps {
  steps: LessonStep[]
  /** "×" yoki yakuniy "Davom etish" — darsdan chiqish. */
  onClose: () => void
  /** Dars yakunida bir marta: aniqlik (0–100, birinchi urinishlar bo'yicha). */
  onFinish?: (pct: number) => void
  /** Har qadam oçilganda (3D sahna suhbatni şu bilan yuritadi). */
  onStep?: (step: LessonStep) => void
  /** Info qadam tanasi (qoida, matn, audio, chaqiriq). */
  renderInfo?: (step: Extract<LessonStep, { type: 'info' }>) => ReactNode
  /** Savol paytida qayta ochiladigan kontekst (matn / audio). */
  renderContext?: (kind: 'passage' | 'audio') => ReactNode
  /** Har baholangan javobdan keyin (masalan, SRS bahosi). */
  onAnswer?: (step: LessonStep, correct: boolean) => void
  /** Vaqtga qarshi rejim: soniya. Vaqt tugasa dars shu zahoti yakunlanadi. */
  timeLimitSec?: number
}

function exerciseOf(step: LessonStep): Exercise | null {
  if (step.type === 'exercise') return step.exercise
  if (step.type === 'speak') return step.fallback
  return null
}

export default function LessonPlayer({ steps, onClose, renderInfo, renderContext, onAnswer, timeLimitSec, onFinish, onStep }: LessonPlayerProps) {
  const { data, actions } = useStore()
  const [queue, setQueue] = useState<QueueItem[]>(() => steps.map((step) => ({ step, retry: false })))
  const [pos, setPos] = useState(0)
  const [streak, setStreak] = useState(0)
  const [results, setResults] = useState<ResultRow[]>([])
  const [xpStart] = useState(data.xp)
  const [ended, setEnded] = useState(false)
  const [deadline] = useState<number | null>(() => (timeLimitSec ? Date.now() + timeLimitSec * 1000 : null))
  const [now, setNow] = useState(() => Date.now())
  const timedOut = deadline !== null && now >= deadline

  // Taymer: har 250 ms yangilanadi; vaqt tugasa dars yakunlanadi (bir marta).
  useEffect(() => {
    if (deadline === null || ended) return
    const t = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [deadline, ended])
  const finishedOnce = useRef(false)
  useEffect(() => {
    if (!timedOut || finishedOnce.current) return
    finishedOnce.current = true
    actions.completeLesson(results.length, results.filter((x) => !x.correct).length)
    onFinish?.(lessonAccuracy(results))
    setEnded(true)
  }, [timedOut, actions, results, onFinish])

  const item = queue[pos]
  const opened = ended ? undefined : item?.step
  useEffect(() => {
    if (opened) onStep?.(opened)
    // `pos` — bitta maşq qayta berilganda ham xabar ketadi.
  }, [opened, pos, onStep])
  const wrap = (node: ReactNode) =>
    deadline === null ? (
      node
    ) : (
      <div className="grid gap-3">
        <TimerPill msLeft={Math.max(0, deadline - now)} totalMs={(timeLimitSec ?? 0) * 1000} solved={results.filter((r) => r.correct).length} />
        {node}
      </div>
    )

  const record = (r: { correct: boolean; partial: number; given: string }, secondsSpent: number) => {
    if (!item) return
    const ex = exerciseOf(item.step)
    if (ex) actions.recordAttempt({ exercise: ex, correct: r.correct, partial: r.partial, given: r.given, secondsSpent, source: 'practice' })
    setStreak((s) => (r.correct ? s + 1 : 0))
    setResults((rs) => [...rs, { step: item.step, correct: r.correct, retry: item.retry }])
    onAnswer?.(item.step, r.correct)
    // Xato — dars oxirida bir marta qayta beriladi.
    if (!r.correct && !item.retry) setQueue((q) => [...q, { step: item.step, retry: true }])
  }

  const next = () => {
    if (pos + 1 < queue.length) {
      setPos(pos + 1)
      return
    }
    if (finishedOnce.current) return
    finishedOnce.current = true
    const graded = results.length
    actions.completeLesson(graded, results.filter((x) => !x.correct).length)
    onFinish?.(lessonAccuracy(results))
    setEnded(true)
  }

  if (ended || !item || timedOut)
    return <LessonEnd results={results} xp={Math.max(0, data.xp - xpStart)} onClose={onClose} timedOut={timedOut} />

  const step = item.step
  const badge = item.retry ? 'Xatolarni tuzatamiz' : step.type === 'exercise' ? step.badge : undefined
  const badgeTone = item.retry ? 'fix' : step.type === 'exercise' ? step.badgeTone ?? 'new' : 'new'

  if (step.type === 'info') {
    return wrap(
      <LessonFrame pos={pos} total={queue.length} streak={streak} onExit={onClose}>
        <h2 className="title text-xl sm:text-2xl leading-tight">{step.titleUz}</h2>
        <div className="grid gap-3">{renderInfo?.(step)}</div>
        <div className="aea-sheet flex justify-end">
          <button type="button" className={`${chunkyGreen} w-full sm:w-auto`} onClick={next} autoFocus>
            Davom etiş
          </button>
        </div>
      </LessonFrame>
    )
  }

  if (step.type === 'speak') {
    return wrap(
      <SpeakStep
        key={`${pos}-${step.id}`}
        step={step}
        pos={pos}
        total={queue.length}
        streak={streak}
        badge={item.retry ? 'Xatolarni tuzatamiz' : undefined}
        onExit={onClose}
        onResult={record}
        onNext={next}
      />
    )
  }

  if (step.type === 'write') {
    return wrap(
      <WriteStep key={`${pos}-${step.id}`} step={step} pos={pos} total={queue.length} streak={streak} onExit={onClose} onResult={record} onNext={next} />
    )
  }

  return wrap(
    <ExerciseRunner
      key={`${pos}-${step.id}`}
      exercise={step.exercise}
      checked={(r: CheckResult, s: number) => record(r, s)}
      index={pos}
      total={queue.length}
      onNext={next}
      prevResult={null}
      skippable
      repeats={!item.retry}
      onExit={onClose}
      streak={streak}
      badge={badge}
      badgeTone={badgeTone}
      optionIcons={step.icons}
      context={step.context && renderContext ? <ContextToggle kind={step.context}>{renderContext(step.context)}</ContextToggle> : undefined}
    />
  )
}

/* ------------------------------ gapirish ------------------------------ */

interface RecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null
  onerror: ((e: { error?: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

function recognizerCtor(): (new () => RecognitionLike) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

function speak(text: string) {
  speakEnglish(text, { rate: 0.9 })
}

function SpeakStep({
  step,
  pos,
  total,
  streak,
  badge,
  onExit,
  onResult,
  onNext,
}: {
  step: Extract<LessonStep, { type: 'speak' }>
  pos: number
  total: number
  streak: number
  badge?: string
  onExit: () => void
  onResult: (r: { correct: boolean; partial: number; given: string }, seconds: number) => void
  onNext: () => void
}) {
  const { hearts } = useStore()
  const Ctor = recognizerCtor()
  const [mode, setMode] = useState<'mic' | 'tiles'>(Ctor ? 'mic' : 'tiles')
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ correct: boolean; score: number } | null>(null)
  const [startedAt] = useState(() => Date.now())
  const blocked = hearts.blocked
  // Mikrofon oçiq payt qadam tark etilsa: kelgan natija keyin yozilib qolmasin.
  const recRef = useRef<RecognitionLike | null>(null)
  const dropMic = useCallback(() => {
    const r = recRef.current
    recRef.current = null
    if (!r) return
    r.onresult = r.onerror = r.onend = null
    r.stop()
  }, [])
  useEffect(() => dropMic, [dropMic])

  if (mode === 'tiles') {
    return (
      <ExerciseRunner
        exercise={step.fallback}
        checked={(r, s) => onResult(r, s)}
        index={pos}
        total={total}
        onNext={onNext}
        prevResult={null}
        skippable
        repeats={!badge}
        onExit={onExit}
        streak={streak}
        badge={badge ?? (Ctor ? undefined : 'Mikrofon yöq — plitkalar bilan')}
        badgeTone={badge ? 'fix' : 'new'}
        context={<SentenceBubble sentence={step.sentence} hidden />}
      />
    )
  }

  const finish = (text: string) => {
    const score = speechMatch(step.sentence, text)
    const correct = score >= SPEECH_PASS
    setResult({ correct, score })
    onResult({ correct, partial: correct ? 1 : Math.round(score * 100) / 100, given: text }, Math.round((Date.now() - startedAt) / 1000))
    playFeedback(correct ? 'correct' : 'wrong')
  }

  const listen = () => {
    if (!Ctor || listening || result || blocked) return
    setError(null)
    setHeard('')
    try {
      const rec = new Ctor()
      rec.lang = 'en-US'
      rec.continuous = false
      rec.interimResults = true
      let finalText = ''
      rec.onresult = (e) => {
        let t = ''
        for (let i = 0; i < e.results.length; i++) t += e.results[i]![0].transcript
        setHeard(t)
        if (e.results[e.results.length - 1]?.isFinal) finalText = t
      }
      rec.onerror = (e) => {
        setError(e.error === 'not-allowed' ? 'Mikrofonga ruxsat berilmagan. Yurak va ball özgarmaydi: gapni sözlardan yiğing yoki brauzerda ruxsat bering.' : 'Ovoz tanilmadi — qayta urinib köring.')
      }
      rec.onend = () => {
        recRef.current = null
        setListening(false)
        if (finalText.trim()) finish(finalText)
      }
      rec.start()
      recRef.current = rec
      setListening(true)
    } catch {
      setError('Ovozni taniş işga tuşmadi.')
    }
  }

  return (
    <LessonFrame pos={result ? pos + 1 : pos} total={total} streak={streak} onExit={onExit}>
      <div className="grid gap-1">
        <p className={`text-[11px] font-extrabold uppercase tracking-wider ${badge ? 'text-[var(--hint-text)]' : 'text-[var(--info-text)]'}`}>
          {badge ?? 'Gapiriş'}
        </p>
        <h2 className="title text-xl sm:text-2xl leading-tight">Ovoz çiqarib ayting</h2>
      </div>
      <SentenceBubble sentence={step.sentence} />
      {blocked && <InfoBanner tone="warn">Yurak tugadi. U vaqt ötişi bilan özi qaytadi; kutmasangiz, sozlamada yuraklarni öçirib davom eting.</InfoBanner>}
      <div className="grid gap-2 justify-items-center">
        <button
          type="button"
          onClick={listen}
          disabled={listening || result !== null || blocked}
          aria-label={listening ? 'Tinglayapman, gapiring' : 'Gapiriş uçun bosing'}
          className={`btn3d btn-rose grid place-items-center size-24 !rounded-full disabled:opacity-60 ${listening ? 'animate-pulse ring-8 ring-rose-500/25' : ''}`}
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
          </svg>
        </button>
        <p aria-hidden className="font-extrabold">{listening ? 'Tinglayapman…' : 'Bosing va gapni ayting'}</p>
        <p className="text-sm muted font-semibold">Biz ovozingizni saqlamaymiz</p>
      </div>
      {heard && (
        <p className="text-sm text-center">
          Eşitildi: <b lang="en">{heard}</b>
        </p>
      )}
      {error && <InfoBanner tone="warn">{error}</InfoBanner>}
      <div className={`aea-sheet grid gap-3 ${result ? (result.correct ? 'sheet-good' : 'sheet-fix') : ''}`}>
        {result && (
          <div className={result.correct ? 'aea-outcome-correct' : 'aea-outcome-wrong'}>
            <MascotExerciseFeedback
              bare
              correct={result.correct}
              expected={step.sentence}
              example={result.correct ? null : step.sentence}
              whyUz={`Gapdagi sözlarning ${Math.round(result.score * 100)}% i aniq eşitildi (ötiş: ${Math.round(SPEECH_PASS * 100)}%).`}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {!result ? (
            <button
              type="button"
              onClick={() => {
                dropMic()
                setMode('tiles')
              }}
              className="min-h-12 px-2 mx-auto text-sm font-extrabold text-[var(--info-text)] hover:underline"
            >
              Hozir gapira olmayman
            </button>
          ) : (
            <button type="button" onClick={onNext} className={`${CHUNKY} ml-auto w-full sm:w-auto px-6 py-3 ${result.correct ? CHUNKY_OK : CHUNKY_NO}`}>
              {result.correct ? 'Davom etiş' : 'Tuşundim'}
            </button>
          )}
        </div>
      </div>
    </LessonFrame>
  )
}

/**
 * Yoziş qadami: erkin matn (textarea) — topşiriq matnida körsatilgan
 * böşliqni(lar)ni yoki butun matnni özi yozadi. `actions.addWriting` haqiqiy
 * saqlaş + tahlilni (qoidaviy, AI ulangan bölsa keyin AI bilan almaşadi)
 * işga tuşiradi — şu bilan Yoziş sahifasidagi natijalar röyxatida ham
 * köriniadi. «Töğri» hisoblaniş uçun kamida `minWords` söz yetarli
 * (hech narsa ixtiro qilinmaydi — faqat söz sonini hisoblaymiz).
 */
function WriteStep({
  step,
  pos,
  total,
  streak,
  onExit,
  onResult,
  onNext,
}: {
  step: Extract<LessonStep, { type: 'write' }>
  pos: number
  total: number
  streak: number
  onExit: () => void
  onResult: (r: { correct: boolean; partial: number; given: string }, seconds: number) => void
  onNext: () => void
}) {
  const { actions } = useStore()
  const task = step.task
  const [text, setText] = useState('')
  const [startedAt] = useState(() => Date.now())
  const [done, setDone] = useState(false)
  const words = countWords(text)
  const enough = words >= task.minWords

  const submit = () => {
    if (done || !enough) return
    const seconds = Math.round((Date.now() - startedAt) / 1000)
    actions.addWriting(task.id, text, seconds, null)
    setDone(true)
    onResult({ correct: true, partial: 1, given: text }, seconds)
  }

  return (
    <LessonFrame pos={pos} total={total} streak={streak} onExit={onExit}>
      <div className="grid gap-1">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--info-text)]">Yoziş</p>
        <h2 className="title text-xl sm:text-2xl leading-tight">Endi özingiz yozing</h2>
      </div>
      <blockquote className="rounded-2xl border-2 bg-[var(--panel-2)] p-3.5 font-medium" lang="en">
        {task.promptEn}
      </blockquote>
      <p className="text-sm muted">{task.instructionUz}</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={done}
        rows={8}
        placeholder="Write your answer in English…"
        className="w-full rounded-xl border bg-[var(--panel)] p-3.5 text-sm leading-6 outline-none focus:border-[var(--accent)] font-[inherit] disabled:opacity-70"
        aria-label="Yoziş maydoni"
        autoFocus
      />
      <p className={`text-xs tabular-nums font-semibold ${enough ? 'text-[var(--ok)]' : 'muted'}`}>
        {words} / {task.minWords}–{task.maxWords} söz
      </p>
      {done && (
        <div className="aea-outcome-correct">
          <MascotExerciseFeedback bare correct expected={task.promptEn} whyUz="Javobingiz saqlandi — tahlilni «Yoziş» bölimida köriş mumkin." />
        </div>
      )}
      <div className="aea-sheet flex justify-end">
        {!done ? (
          <button type="button" onClick={submit} disabled={!enough} className={`${CHUNKY} px-6 py-3 ${enough ? 'btn-blue' : CHUNKY_OFF}`}>
            Yuboriş
          </button>
        ) : (
          <button type="button" onClick={onNext} className={chunkyGreen} autoFocus>
            Davom etiş
          </button>
        )}
      </div>
    </LessonFrame>
  )
}

/**
 * Gap pufagi. `hidden` — plitkalar rejimida matn yashirin (aks holda javob
 * ko'chiriladi): faqat 🔊 orqali eshittiriladi, xohlasa "Matnni ko'rsatish".
 */
function SentenceBubble({ sentence, hidden = false }: { sentence: string; hidden?: boolean }) {
  const [shown, setShown] = useState(!hidden)
  return (
    <div className="flex items-end gap-2 sm:gap-3">
      <Hero name="lola" className="shrink-0 h-28 sm:h-36" />
      <div className="relative mb-6 sm:mb-8 rounded-2xl border-2 bg-[var(--panel)] px-3.5 py-2.5 min-w-0 flex items-center gap-2">
        <span aria-hidden className="absolute -left-[7px] bottom-4 w-3 h-3 rotate-45 border-l-2 border-b-2 bg-[var(--panel)]" />
        <button
          type="button"
          onClick={() => speak(sentence)}
          aria-label={`Tinglaş: ${sentence}`}
          className="shrink-0 inline-grid place-items-center size-11 rounded-xl text-[var(--info-text)] hover:bg-[var(--info)]"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M11 5 6 9H3v6h3l5 4V5Z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        {shown ? (
          <p className="font-semibold break-words" lang="en">
            {sentence}
          </p>
        ) : (
          <button type="button" onClick={() => setShown(true)} className="text-sm font-bold muted hover:underline">
            Tinglang va yiğing · matnni körsatiş
          </button>
        )}
      </div>
    </div>
  )
}

/* ------------------------------ yakun ------------------------------ */

/** Vaqtga qarshi rejim taymeri. */
function TimerPill({ msLeft, totalMs, solved }: { msLeft: number; totalMs: number; solved: number }) {
  const sec = Math.ceil(msLeft / 1000)
  const pct = totalMs > 0 ? (msLeft / totalMs) * 100 : 0
  const low = sec <= 15
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 px-3 py-2" role="timer" aria-label={`Qolgan vaqt: ${sec} soniya`}>
      <span className={`font-extrabold tabular-nums text-lg ${low ? 'text-rose-700 dark:text-rose-400 animate-pulse' : 'text-sky-700 dark:text-sky-400'}`}>
        ⏱ {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}
      </span>
      <div className="flex-1 h-2.5 rounded-full bg-[var(--panel-2)] overflow-hidden">
        <div className={`h-full rounded-full transition-[width] duration-300 ${low ? 'bg-rose-500' : 'bg-sky-500'}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">✓ {solved}</span>
    </div>
  )
}

/** Aniqlik — faqat BIRINCHI urinishlar; hech narsa yechilmagan bo'lsa 0% ("100%" emas). */
function lessonAccuracy(results: readonly ResultRow[]): number {
  const first = results.filter((r) => !r.retry && isGraded(r.step))
  return first.length === 0 ? 0 : Math.round((first.filter((r) => r.correct).length / first.length) * 100)
}

function LessonEnd({ results, xp, onClose, timedOut = false }: { results: ResultRow[]; xp: number; onClose: () => void; timedOut?: boolean }) {
  const [review, setReview] = useState(false)
  const pct = lessonAccuracy(results)
  const trio: HeroName[] = ['lola', 'boy', 'munira']
  const fixed = results.filter((r) => r.retry && r.correct).length
  const tiles = [
    { label: 'Jami XP', value: String(xp), top: '#f0ab1f', ink: '#4a2a04' },
    { label: 'Aniqlik', value: `${pct}%`, top: '#0b7a68', ink: '#fff' },
    { label: 'Savollar', value: String(results.filter((r) => !r.retry && isGraded(r.step)).length), top: '#226ce4', ink: '#fff' },
  ]
  return (
    <div className="aea-lesson flex flex-col items-center gap-5 py-2 text-center animate-[var(--animate-pop)]">
      <div className="flex items-end justify-center mt-auto pt-6" aria-hidden>
        {trio.map((n, i) => (
          <Hero key={n} name={n} mood="cheer" className={i === 1 ? 'h-52 z-10' : 'h-40 -mx-3'} />
        ))}
      </div>
      <h2 className="title text-3xl">{timedOut ? 'Vaqt tugadi!' : 'Dars tugadi!'}</h2>
      {timedOut ? (
        <p className="font-bold muted">{results.filter((r) => r.correct).length} ta maşq töğri yeçildi.</p>
      ) : (
        fixed > 0 && <p className="font-bold muted">{fixed} ta xatoni dars oxirida özingiz tuzatdingiz.</p>
      )}
      <dl className="grid grid-cols-3 gap-3 w-full max-w-md">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl overflow-hidden border-2 border-b-4" style={{ background: t.top, borderColor: t.top }}>
            <dt className="text-xs font-extrabold uppercase py-1" style={{ color: t.ink }}>
              {t.label}
            </dt>
            <dd className="rounded-xl bg-[var(--panel)] py-3 text-2xl font-black tabular-nums">{t.value}</dd>
          </div>
        ))}
      </dl>
      {review && (
        <ol className="grid gap-2 w-full max-w-lg text-left text-sm">
          {results.map((r, i) => {
            const ex = exerciseOf(r.step)
            const label = r.step.type === 'speak' ? r.step.sentence : r.step.type === 'write' ? 'Özingiz yozgan javob' : ex?.instructionUz ?? ''
            return (
              <li key={i} className={`rounded-xl border-2 px-3 py-2 flex items-start gap-2 ${r.correct ? 'bg-[var(--good)] border-[var(--good-line)]' : 'bg-[var(--hint)] border-[var(--hint-line)]'}`}>
                <b className="shrink-0">{r.correct ? 'Töğri' : 'Xato'}</b>
                <span className="flex-1 min-w-0 break-words">
                  {label}
                  {r.retry && <span className="ml-1 text-xs font-bold">(qayta)</span>}
                </span>
              </li>
            )
          })}
        </ol>
      )}
      <div className="aea-sheet w-full self-stretch grid sm:flex sm:justify-between gap-3">
        <button type="button" onClick={() => setReview((v) => !v)} className={chunkyPlain} aria-expanded={review}>
          {review ? 'Röyxatni yopiş' : 'Darsni körib çiqiş'}
        </button>
        <button type="button" onClick={onClose} className={chunkyGreen}>
          Davom etiş
        </button>
      </div>
    </div>
  )
}
