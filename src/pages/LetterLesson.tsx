/**
 * Harf darsi — `/alphabet/:lessonId`: elektron darslik → mashq daftari →
 * mavzu testi → natija. Har qadam saqlanadi, sahifa qayta ochilganda dars o'sha
 * joydan va o'sha variantlar tartibi bilan davom etadi.
 *
 * Qoidalar sof modullarda: javob va dalillar `lib/letterLesson.ts`, yurak va XP
 * `lib/learningEvents.ts`.
 */
import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LessonFrame from '../components/LessonFrame'
import { chunkyGreen, chunkyPlain } from '../components/chunky'
import BookCardView, { BookPeek } from '../components/letters/BookCards'
import { ClipButton, ClipControls } from '../components/letters/ClipButton'
import HeartGate from '../components/letters/HeartGate'
import LetterCanvas from '../components/letters/LetterCanvas'
import Question, { type Outcome } from '../components/letters/Question'
import ResultView from '../components/letters/ResultView'
import { Card, EmptyState } from '../components/ui'
import { findLetterAudio, findLetterLesson, ipaOf, lessonAudioIds, type LetterItem, type LetterLesson as Lesson, type LetterSkill, type PracticeStep } from '../content/a0/letters'
import { useClips, usePreloadedClips } from '../lib/clipPlayer'
import { nowMs, secondsSince, useNow } from '../lib/clock'
import { playFeedback } from '../lib/feedbackSound'
import { HEART_COMBO_STREAK, HEART_PRACTICE_REVIEWS } from '../lib/gameConfig'
import { applyLearningEvent, eventOf, type BonusKind, type EventMode, type EventOutcome } from '../lib/learningEvents'
import { answerRecord, completesTask, dueSkills, firstWrongOption, lessonProgress, letterDone, newAttemptId, newRun, nextPosition, optionsInOrder, practiceStepFor, practiceSummary, reshuffle, skillStates } from '../lib/letterLesson'
import { useStore } from '../lib/storeContext'
import type { LetterRun } from '../lib/types'

const PARTS: readonly { id: LetterRun['part']; uz: string }[] = [
  { id: 'book', uz: 'Darslik' },
  { id: 'practice', uz: 'Maşq daftari' },
  { id: 'test', uz: 'Mavzu testi' },
  { id: 'result', uz: 'Natija' },
]

const BADGE: Record<EventMode, string> = {
  sample: 'Namuna',
  practice: 'Maşq',
  test: 'Mavzu testi',
  recovery: 'Tiklaniş maşqi',
  review: 'Takrorlaş',
}
const NOTE: Partial<Record<EventMode, string>> = {
  sample: 'Bu namuna: xato uçun yurak kamaymaydi va ball yozilmaydi.',
  test: 'Testda yordam körsatilmaydi. Izohlar natija sahifasida.',
  recovery: 'Xato uçun yurak kamaymaydi. Maşq oxirida 1 ta yurak qaytadi.',
}

const BONUS: Record<BonusKind, string> = {
  recovery: 'Tiklaniş maşqi tugadi',
  task: 'Dars birinçi marta mustaqil yakunlandi',
  reviews: `${HEART_PRACTICE_REVIEWS} ta takrorlaş bajarildi`,
  streak: `Ketma-ket ${HEART_COMBO_STREAK} ta töğri javob`,
}
const bonusNote = (o: EventOutcome): string | null => (o.bonus ? `${BONUS[o.bonus]}${o.heartDelta > 0 ? ': +1 yurak.' : '. Yuraklar töla.'}` : null)

interface Ask {
  item: LetterItem
  mode: EventMode
  canvas?: boolean
}

export default function LetterLesson() {
  const lesson = findLetterLesson(useParams().lessonId)
  if (!lesson)
    return (
      <EmptyState
        title="Bu harf darsi topilmadi"
        body="Öquv yöliga qaytib, A0 darajasidagi alifbo darsini oçing."
        action={
          <Link to="/path" className="underline font-semibold">
            Öquv yöli
          </Link>
        }
      />
    )
  return <Player key={lesson.id} lesson={lesson} />
}

function Player({ lesson }: { lesson: Lesson }) {
  const nav = useNavigate()
  const { data, actions, hearts } = useStore()
  const [fresh] = useState(() => newRun(lesson, newAttemptId()))
  const run = data.letters[lesson.id] ?? fresh
  const [shown, setShown] = useState<{ ask: Ask; outcome: Outcome } | null>(null)
  const [review, setReview] = useState<LetterItem[]>([])
  const [heard, setHeard] = useState<ReadonlySet<string>>(() => new Set())
  const [askedAt, setAskedAt] = useState(nowMs)
  const clips = useClips(useCallback((id: string) => setHeard((h) => new Set(h).add(id)), []))
  usePreloadedClips(lessonAudioIds(lesson))

  const states = skillStates(lesson, data.attempts, run.attemptId)
  const due = dueSkills(lesson, data.srs, data.attempts, useNow())
  const step = run.part === 'practice' ? lesson.practice[run.step] : undefined

  const live = ((): Ask | null => {
    if (review[0]) return { item: review[0], mode: 'review' }
    if (run.recovery !== null) return { item: lesson.recovery[run.recovery]!, mode: 'recovery' }
    if (step?.kind === 'item') return { item: step.item, mode: step.mode, canvas: step.canvas }
    if (run.part === 'test') return { item: states[run.step]!.next, mode: 'test' }
    return null
  })()
  const ask = shown?.ask ?? live
  const gated = !shown && hearts.blocked && ask !== null && ask.mode !== 'sample' && ask.mode !== 'recovery'

  /** Keyingi ekranga o'tish: ovoz to'xtaydi, tinglash hisobi yangidan boshlanadi. */
  const turnPage = () => {
    clips.stop()
    setHeard(new Set())
    setShown(null)
    setAskedAt(nowMs())
  }
  const save = (patch: Partial<LetterRun>) => {
    turnPage()
    actions.saveLetterRun(lesson.id, { ...run, ...patch })
  }

  const answer = (optionId: string, transcriptUsed: boolean) => {
    if (!live) return
    const { item, mode } = live
    const wrongBefore = firstWrongOption(data.attempts, run.attemptId, item)
    const last = mode === 'recovery' && run.recovery === lesson.recovery.length - 1
    const record = answerRecord({
      lesson,
      run,
      item,
      optionId,
      mode,
      helped: transcriptUsed || wrongBefore !== null,
      secondsSpent: secondsSince(askedAt, 1),
      at: nowMs(),
      completes: last ? 'recovery' : mode === 'test' && completesTask(states, item.skill) ? 'task' : null,
    })
    const out = applyLearningEvent(data.game, eventOf(record)!, letterDone(data.path.passedTests, lesson.id))
    const again = !record.correct && (mode === 'recovery' || ((mode === 'practice' || mode === 'sample') && wrongBefore === null))
    const next: Partial<LetterRun> =
      again || mode === 'review' ? {} : mode === 'recovery' ? { recovery: last ? null : run.recovery! + 1 } : nextPosition(lesson, run, states)
    actions.answerLetter(record, item.skill)
    actions.saveLetterRun(lesson.id, { ...run, ...next, seq: run.seq + 1 })
    playFeedback(record.correct ? 'correct' : 'wrong', data.settings.motionEnabled)
    if (again) setAskedAt(nowMs())
    else setShown({ ask: live, outcome: { optionId, correct: record.correct, xp: out.xp, noteUz: hearts.enabled ? bonusNote(out) : null, reveal: mode !== 'test' } })
  }

  const next = () => {
    if (ask?.mode === 'review') setReview((r) => r.slice(1))
    turnPage()
  }
  const skip = () => {
    if (live?.mode === 'review') setReview((r) => r.slice(1))
    // Tiklanish mashqida yozuv ochilmasa mashq keyinroq qayta boshlanadi.
    save(live?.mode === 'recovery' ? { recovery: null } : live?.mode === 'review' ? {} : nextPosition(lesson, run, states))
  }

  const { pos, total } = lessonProgress(lesson, run)
  const wrongId = ask && !shown ? firstWrongOption(data.attempts, run.attemptId, ask.item) : null

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link to="/path" className="font-semibold underline">
          ← Öquv yöli
        </Link>
        <span className="muted">
          {lesson.moduleUz} · {lesson.headingUz}
        </span>
      </div>
      <Card className="p-3 sm:p-5">
        <LessonFrame pos={pos} total={total} streak={0} onExit={() => nav('/path')}>
          <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold" aria-label="Dars qismlari">
            {PARTS.map((p, i) => (
              <li key={p.id} aria-current={p.id === run.part ? 'step' : undefined} className={p.id === run.part ? 'text-navy-700 dark:text-navy-200 underline underline-offset-4' : 'muted'}>
                {i + 1}. {p.uz}
              </li>
            ))}
          </ol>

          {!ask && due.length > 0 && (run.part === 'book' || run.part === 'result') && (
            <div className="rounded-2xl border-2 p-4 grid gap-3 justify-items-start">
              <p>
                <b>Takrorlaş vaqti keldi.</b> Oldin xato bölgan {due.length} ta könikma uçun yangi savol tayyor.
              </p>
              <button
                type="button"
                className={chunkyGreen}
                onClick={() => {
                  const items = due.map((d) => d.item)
                  setReview(items)
                  save(reshuffle(run, items))
                }}
              >
                Takrorlaşni boşlaş
              </button>
            </div>
          )}

          {gated ? (
            <>
              <HeartGate questions={lesson.recovery.length} onStart={() => save({ ...reshuffle(run, lesson.recovery), recovery: 0 })} />
              <BookPeek lesson={lesson} clips={clips} />
            </>
          ) : ask ? (
            <>
              <Question
                key={`${ask.mode}:${ask.item.id}`}
                item={ask.item}
                options={optionsInOrder(ask.item, run)}
                clips={clips}
                heard={heard}
                badgeUz={ask.mode === 'recovery' && !shown ? `${BADGE.recovery} · ${run.recovery! + 1}/${lesson.recovery.length}` : BADGE[ask.mode]}
                noteUz={NOTE[ask.mode]}
                outcome={shown?.outcome ?? null}
                retry={wrongId ? { wrongId, example: lesson.examples[ask.item.skill] } : null}
                allowTranscript={ask.mode === 'practice' || ask.mode === 'recovery'}
                onAnswer={answer}
                onNext={next}
                onSkip={skip}
              >
                {ask.canvas && <LetterCanvas letter={lesson.lower} />}
              </Question>
              {ask.mode !== 'test' && ask.mode !== 'review' && <BookPeek lesson={lesson} clips={clips} />}
            </>
          ) : run.part === 'book' ? (
            <>
              <BookCardView card={lesson.book[run.step] ?? lesson.book[0]!} lesson={lesson} clips={clips} />
              <StepButtons onBack={run.step > 0 ? () => save({ step: run.step - 1 }) : undefined} onNext={() => save(nextPosition(lesson, run, states))} />
            </>
          ) : step && step.kind !== 'item' ? (
            <>
              <ListenStep step={step} clips={clips} />
              <StepButtons onNext={() => save(nextPosition(lesson, run, states))} />
            </>
          ) : (
            <ResultView
              lesson={lesson}
              states={states}
              practice={practiceSummary(lesson, data.attempts, run.attemptId)}
              clips={clips}
              onAsk={(skill: LetterSkill) => save({ part: 'test', step: states.findIndex((s) => s.skill === skill) })}
              onPractice={(skill: LetterSkill) => save({ part: 'practice', step: practiceStepFor(lesson, skill) })}
              onRestart={() => save(newRun(lesson, newAttemptId()))}
              onExit={() => nav('/path')}
            />
          )}
        </LessonFrame>
      </Card>
      <p className="text-xs muted">{lesson.sourceUz}</p>
    </div>
  )
}

function StepButtons({ onBack, onNext }: { onBack?: () => void; onNext: () => void }) {
  return (
    <div className="flex flex-wrap justify-end gap-2 rounded-2xl border-2 bg-[var(--panel-2)] px-3.5 sm:px-5 py-3.5">
      {onBack && (
        <button type="button" className={chunkyPlain} onClick={onBack}>
          Orqaga
        </button>
      )}
      <button type="button" className={chunkyGreen} onClick={onNext}>
        Davom etiş
      </button>
    </div>
  )
}

function ListenStep({ step, clips }: { step: Exclude<PracticeStep, { kind: 'item' }>; clips: ReturnType<typeof useClips> }) {
  const label = (id: string) => {
    const a = findLetterAudio(id)
    if (!a) return id
    if (a.kind === 'letter-name') return step.kind === 'recall' ? 'Harf nomi' : `Tovuş ${ipaOf(id)}`
    return a.kind === 'sound' ? `Tovuş ${ipaOf(id)}` : a.transcript
  }
  return (
    <section className="grid gap-4">
      <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">{step.titleUz}</h2>
      <p>{step.textUz}</p>
      <div className="flex flex-wrap gap-2">
        {step.audioIds.map((id) => (
          <ClipButton key={id} clips={clips} id={id} label={label(id)} />
        ))}
      </div>
      <ClipControls clips={clips} ids={step.audioIds} />
      {step.kind === 'recall' && <p className="text-sm muted">Ovozingiz yozib olinmaydi va baholanmaydi. Mikrofon kerak emas.</p>}
    </section>
  )
}
