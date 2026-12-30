/**
 * Tinglash bo'limi. Pleyer faqat yozuv manifestda bor bo'lsa chiziladi; bo'lmasa
 * suhbatni qurilmaning nutq sintezi o'qiydi va manba ochiq aytiladi.
 */

import TranscriptAudio from '../components/TranscriptAudio'
import { ttsSupported } from '../lib/speech'
import { useCallback, useEffect, useState } from 'react'
import ExerciseRunner from '../components/ExerciseRunner'
import { Button, Card, Chip, EmptyState, InfoBanner, LoadingBlock, StatTile } from '../components/ui'
import { getBundle } from '../content'
import type { AudioAsset, ListeningTask } from '../content/types'
import { prefOn } from '../lib/prefs'
import { lessonAudioSrc } from '../lib/audio'
import AudioPlayer from '../components/AudioPlayer'
import type { CheckResult } from '../lib/check'
import { useStore } from '../lib/storeContext'
import { ListeningLesson, LessonStartCard } from '../components/SectionLessons'
import { listeningLesson } from '../lib/lessons'

/* --------------------------------- sahifa --------------------------------- */

export default function Listening() {
  const { data, ready } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const [lessonId, setLessonId] = useState<string | null>(null)

  const tasks = getBundle(data.settings.currentLevel).listening

  if (!ready) return <LoadingBlock label="Tinglaş materiallari yuklanmoqda…" />

  const opened = openId ? tasks.find((t) => t.id === openId) ?? null : null
  const lessonTask = lessonId ? tasks.find((t) => t.id === lessonId) ?? null : null
  if (lessonTask) return <ListeningLesson task={lessonTask} onClose={() => setLessonId(null)} />
  const nextTask =
    tasks.find((t) => {
      const ids = new Set(t.exercises.map((e) => e.id))
      return new Set(data.attempts.filter((a) => ids.has(a.exerciseId)).map((a) => a.exerciseId)).size < t.exercises.length
    }) ?? tasks[0]

  if (!opened) {
    return (
      <div className="grid gap-4">
        <header>
          <h1 className="title text-2xl">Tinglaş</h1>
          <p className="muted text-sm">
            {data.settings.currentLevel} darajasi · {tasks.length} ta topşiriq
          </p>
        </header>

        {nextTask && (
          <LessonStartCard
            kicker="Tinglaş darsi"
            title={nextTask.title}
            body="Audioni tinglang, söng savollarga javob bering"
            steps={listeningLesson(nextTask)}
            onStart={() => setLessonId(nextTask.id)}
          />
        )}

        {tasks.length === 0 ? (
          <EmptyState
            title={`${data.settings.currentLevel} darajasi tinglaş materiallari hali yuklanmagan`}
            body="Sozlamalarda boşqa darajani tanlang."
          />
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {tasks.map((t) => {
              const ids = new Set(t.exercises.map((e) => e.id))
              const done = new Set(data.attempts.filter((a) => ids.has(a.exerciseId)).map((a) => a.exerciseId)).size
              return (
                <Card as="section" key={t.id} className="grid gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-bold leading-snug">{t.title}</h2>
                    <Chip>{t.level}</Chip>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip>{t.exercises.length} ta maşq</Chip>
                    <Chip>{t.audio.fileAvailable ? 'Yozilgan suhbat' : 'Ovoz: qurilmangizning nutq sintezi'}</Chip>
                    {done > 0 && <Chip tone="ok">maşqlar: {done}/{t.exercises.length}</Chip>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="success" onClick={() => setLessonId(t.id)}>
                      Darsni boşlaş
                    </Button>
                    <Button variant="secondary" onClick={() => setOpenId(t.id)}>{done > 0 ? 'Davom etiş' : 'Topşiriqni oçiş'}</Button>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return <TaskDetail task={opened} onBack={() => setOpenId(null)} />
}

/* --------------------------- topshiriq sahifasi --------------------------- */

type TranscriptUnlock = 'always' | 'needs-listen' | 'needs-check'

function TaskDetail({ task, onBack }: { task: ListeningTask; onBack: () => void }) {
  const { actions } = useStore()

  // `undefined` — manifest hali o'qilmoqda.
  const [src, setSrc] = useState<string | null>()
  useEffect(() => {
    let alive = true
    void lessonAudioSrc(task.audio).then((v) => alive && setSrc(v))
    return () => {
      alive = false
    }
  }, [task.audio])

  // --- mashqlar ---
  const total = task.exercises.length
  const [pos, setPos] = useState(0)
  const [results, setResults] = useState<Record<number, CheckResult>>({})
  const [showResults, setShowResults] = useState(false)
  const allChecked = Object.keys(results).length >= total && total > 0

  // --- transkript holat mashinasi ---
  const [listenedOnce, setListenedOnce] = useState(false)
  const [manualUnlock, setManualUnlock] = useState(() => prefOn('captions'))

  const unlockMode: TranscriptUnlock =
    task.transcriptPolicy === 'always' ? 'always' : task.transcriptPolicy === 'after-first-listen' ? 'needs-listen' : 'needs-check'

  const transcriptOpen =
    unlockMode === 'always' ||
    manualUnlock ||
    (src === null && !ttsSupported()) || // na fayl, na nutq sintezi — matn asosida ishlaymiz
    (unlockMode === 'needs-listen' && listenedOnce) ||
    (unlockMode === 'needs-check' && allChecked)

  const record = useCallback(
    (index: number, r: CheckResult, secondsSpent: number) => {
      const ex = task.exercises[index]
      if (!ex) return
      setResults((prev) => ({ ...prev, [index]: r }))
      actions.recordAttempt({
        exercise: ex,
        correct: r.correct,
        partial: r.partial,
        given: r.given,
        secondsSpent,
        source: 'practice',
      })
    },
    [task.exercises, actions],
  )

  const onNext = () => {
    const answered = Object.keys(results).length
    if (answered >= total) {
      // Dars yakuni: bonus XP + xatosiz dars hisobi (`lessonComplete`).
      actions.completeLesson(answered, Object.values(results).filter((r) => !r.correct).length)
      setShowResults(true)
      return
    }
    setPos((p) => {
      let n = p + 1
      while (n < total && results[n] !== undefined) n += 1
      return n < total ? n : p
    })
  }

  const answeredList = Object.entries(results).map(([k, r]) => ({ index: Number(k), result: r }))
  const right = answeredList.filter((a) => a.result.correct)
  const wrong = answeredList.filter((a) => !a.result.correct)
  const score = total === 0 ? 0 : Math.round((right.length / total) * 100)
  const current = task.exercises[pos]

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Button variant="ghost" size="sm" onClick={onBack} className="mb-1.5">
            ← Topşiriqlar röyxati
          </Button>
          <h1 className="text-xl sm:text-2xl font-bold">{task.title}</h1>
          <p className="text-sm muted mt-1">{task.audio.title}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip>{task.level}</Chip>
          <Chip>{total} maşq</Chip>
          {task.audio.durationSec !== undefined && <Chip>~{Math.round(task.audio.durationSec)} s</Chip>}
        </div>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <StatTile label="Bajarilgan" value={`${answeredList.length}/${total}`} hint="şu sessiyada" />
        <StatTile label="Töğri" value={right.length} tone="ok" />
        <StatTile label="Xato" value={wrong.length} tone={wrong.length > 0 ? 'bad' : 'ok'} />
        <StatTile label="Ball" value={`${score}%`} tone={score >= 70 ? 'ok' : 'warn'} />
      </div>

      {src === undefined ? (
        <LoadingBlock label="Yozuv yuklanmoqda…" />
      ) : src ? (
        <AudioPlayer
          src={src}
          title={task.title}
          durationSec={task.audio.durationSec}
          onFirstListen={() => setListenedOnce(true)}
          onText={() => setManualUnlock(true)}
        />
      ) : (
        <TranscriptAudio transcript={task.audio.transcript} title={task.title} withText={false} onFirstListen={() => setListenedOnce(true)} />
      )}
      {src && <p className="text-xs muted">Yozuv: {SOURCE_LABEL[task.audio.source]} · {task.audio.attribution} · {task.audio.license}</p>}

      {/* ------------------------- TRANSKRIPT ------------------------- */}
      <Card as="section" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">
            Suhbat matni
          </h2>
          {transcriptOpen ? (
            <Chip tone="ok">Oçiq</Chip>
          ) : (
            <Chip tone="warn">Hali yopiq</Chip>
          )}
        </div>

        {transcriptOpen ? (
          <>
            {src === null && !ttsSupported() && (
              <InfoBanner tone="warn">
                Qurilmangizda ovoz öqiydigan dastur yöq. Suhbatni matndan öqing: bu safar tinglaş emas, öqiş maşqi böladi.
              </InfoBanner>
            )}
            <ol className="grid gap-1.5">
              {task.audio.transcript.map((seg, i) => (
                <li key={i} className="flex gap-3 text-sm rounded-lg border bg-[var(--panel-2)] px-3 py-2">
                  <span className="tabular-nums muted shrink-0 text-xs pt-0.5">
                    {fmtClock(seg.start)}–{fmtClock(seg.end)}
                  </span>
                  <span>{seg.text}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <div className="grid gap-2">
            <p className="text-sm muted">
              {unlockMode === 'needs-listen' &&
                'Birinçi tinglaşdan keyin oçiladi.'}
              {unlockMode === 'needs-check' &&
                'Barça maşqlarni tekşirgandan keyin oçiladi.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setManualUnlock(true)}>
                Hozir oçiş
              </Button>

            </div>
          </div>
        )}
      </Card>

      {/* --------------------------- MASHQLAR --------------------------- */}
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Maşqlar</h2>
          <div className="flex flex-wrap gap-1.5">
            {src === null && !ttsSupported() && <Chip tone="warn">Matn asosida maşq</Chip>}
            {allChecked && <Chip tone="ok">barça maşqlar tekşirildi</Chip>}
          </div>
        </div>

        {total === 0 ? (
          <EmptyState title="Bu topşiriqda maşq yöq" body="Boşqa topşiriqni tanlang." />
        ) : !showResults && current ? (
          <Card className="grid gap-4">
            <ExerciseRunner
              key={`${task.id}-${current.id}`}
              exercise={current}
              index={pos}
              total={total}
              checked={(r, secondsSpent) => record(pos, r, secondsSpent)}
              onNext={onNext}
              /* `record()` har javobni `actions.recordAttempt(...)` bilan yozadi
                 — combo store'da o'sadi, shuning uchun chiziq haqiqiy. */
              comboTracked
              sourceOnPage
            />
          </Card>
        ) : (
          <Card className="grid gap-3">
            <h3 className="font-bold text-lg">Natija</h3>
            <p className="text-sm">
              {total} ta maşqdan {right.length} tasi töğri — ball <b>{score}%</b>.
            </p>
            {wrong.length > 0 && (
              <div className="grid gap-2">
                <h4 className="font-semibold text-sm text-[var(--bad)]">Xatolar</h4>
                {wrong.map(({ index, result }) => (
                  <div key={`bad-${index}`} className="rounded-xl border border-rose-400/40 bg-rose-50 dark:bg-rose-900/15 p-3 text-sm">
                    <b>{task.exercises[index]?.instructionUz}</b>
                    <p className="mt-1">
                      Töğri javob: <b>{result.expected}</b> · sizda: {result.given || '—'}
                    </p>
                    <p className="mt-1 muted">{result.whyUz}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  setResults({})
                  setPos(0)
                  setShowResults(false)
                }}
              >
                Maşqlarni qayta bajariş
              </Button>
              <Button variant="secondary" onClick={() => setShowResults(false)} disabled={answeredList.length >= total}>
                Maşqqa qaytiş
              </Button>
            </div>
          </Card>
        )}
      </section>
    </div>
  )
}

/* ------------------------------ yordamchi ------------------------------ */

const SOURCE_LABEL: Record<AudioAsset['source'], string> = {
  original: 'ilova uçun yozilgan',
  'public-domain': 'jamoat mulki',
  cc: 'Creative Commons',
  'generated-tts': 'sintez qilingan ovoz',
  missing: 'audio yöq',
}

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
