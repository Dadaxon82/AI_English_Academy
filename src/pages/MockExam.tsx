/**
 * Milliy CEFR / Multilevel Mock Exam.
 *
 * Talablar: 4 bo'lim, bo'lim vaqtlari, savol turlarini alohida boshqarish,
 * javoblarni saqlash, yakunlashdan oldin tasdiqlash, natijalar va xatolar
 * tahlili, kuchli/zaif jihatlar, tavsiyalar, format o'zgarsa konfiguratsiyani
 * yangilash imkoniyati. Material rasmiy emas — "mashq uchun yaratilgan
 * namuna" deb belgilanadi.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Chip, EmptyState, InfoBanner, LoadingBlock, Modal, ProgressRing, Spinner } from '../components/ui'
import ExerciseRunner from '../components/ExerciseRunner'
import { kindLabel } from '../components/exercise/helpers'
import { useStore } from '../lib/storeContext'
import { findExercise, getBundle } from '../content'
import { countWords, criterionLabelUz, speakingScore, writingScore } from '../lib/analyze'
import { checkAnswer, type CheckResult } from '../lib/check'
import { nowMs, secondsSince } from '../lib/clock'
import { skillLabelUz } from '../lib/planning'
import type { CoreCriterionKey, MockExamAttempt } from '../lib/types'
import { useSpeechInput, SPEECH_UNSUPPORTED_UZ } from '../lib/useSpeechInput'
import { audioItem, loadAudioManifest, hasAudio } from '../lib/audio'
import { clampDelta, formatDuration } from '../lib/timer'
import type { Exercise, MockExamSectionSpec, MockExamSpec, SpeakingTask } from '../content/types'

interface SectionProgress {
  sectionId: string
  idx: number
  results: Record<string, { correct: boolean; given: string }>
  startedAt: number
  finishedAt: number | null
  /** Yopilgan oraliqlarda bo'lim ochiq turgan sekundlar */
  secondsUsed: number
  /** Bo'lim hozir ochiq bo'lsa — ochilgan payt; aks holda null */
  activeSince: number | null
  /** Yozish / gapirish javobining qoralamasi — har harfda saqlanadi */
  draft?: string
  /**
   * Gapirish: mikrofon yoqilgan sekundlar. `null` — matnga qo'lda gap qo'shilgan:
   * ravonlikni o'lchab bo'lmaydi, javob matnli deb baholanadi.
   */
  spokenSec?: number | null
}

type Attempt = MockExamAttempt
type AttemptSection = Attempt['sections'][number]

const SPEAKING_ADVISORY = 'Gapiriş bahosi maşq uçun: u umumiy ballga kirmaydi va rasmiy imtihon natijasi emas.'

/** Yozish/gapirish bo'limida javob matni shu kalit bilan bog'lanadi (`note:` — savol emas). */
const SUBMISSION_NOTE = 'note:submission'

/** Umumiy ballga kiradigan bo'lim: baholangan va gapirish emas. */
const countsInTotal = (s: { skill: string; score: number | null }) => s.score !== null && s.skill !== 'speaking'

/** Birinchi javobsiz savol: ko'rilgan to'g'ri javobdan keyin savol qayta ochilmaydi. */
function firstOpen(s: MockExamSectionSpec, p: SectionProgress): number {
  const i = s.exercises.findIndex((e) => !p.results[e.id])
  return i > -1 ? i : s.exercises.length
}

/**
 * Bo'limda sarflangan vaqt = yopilgan oraliqlar + hozir ochiq oraliq.
 *
 * ESKI BUG: vaqt "startedAt → finishedAt" ayirmasi edi. Erta yakunlanganda
 * ochilmagan bo'limlar ham butun imtihon vaqtini olardi (kundalik hisob bir
 * necha barobar oshardi), bo'limga qaytilganda esa taymer boshidan boshlanardi.
 */
function usedSeconds(p: SectionProgress, now = Date.now()): number {
  return p.secondsUsed + (p.activeSince !== null ? Math.floor(clampDelta(now - p.activeSince) / 1000) : 0)
}

/** Ochiq oraliqni yopish (bo'limdan chiqish yoki yakunlash). */
function pauseSection(p: SectionProgress, now: number): SectionProgress {
  return p.activeSince === null ? p : { ...p, secondsUsed: usedSeconds(p, now), activeSince: null }
}

/** Jarayon holati — refresh'da yo'qolmasligi uchun shu kalitga saqlanadi (har foydalanuvchiga alohida). */
const sessionKey = (userId: string) => `aea-mock-session:${userId}`

interface SavedSession {
  examId: string
  sectionIdx: number
  progress: SectionProgress[]
  savedAt: number
}

function clearSession(userId: string) {
  try {
    localStorage.removeItem(sessionKey(userId))
  } catch {
    /* e'tibor bermang */
  }
}

function loadSavedSession(examId: string, userId: string): SavedSession | null {
  try {
    const raw = localStorage.getItem(sessionKey(userId))
    if (!raw) return null
    const s = JSON.parse(raw) as SavedSession
    // Boshqa imtihon yoki 6 soatdan eski sessiya tiklanmaydi.
    if (s.examId !== examId || Date.now() - s.savedAt > 6 * 3600_000) return null
    if (!Array.isArray(s.progress) || s.progress.length === 0) return null
    return s
  } catch {
    return null
  }
}

export default function MockExam() {
  const { data, actions, netOnline, ready } = useStore()
  const exam = getBundle(data.settings.currentLevel).mockExam

  const [running, setRunning] = useState(false)
  const [sectionIdx, setSectionIdx] = useState(0)
  const [progress, setProgress] = useState<SectionProgress[]>([])
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [finished, setFinished] = useState<string | null>(null)
  const [manifestOk, setManifestOk] = useState<boolean | null>(null)
  const [saved, setSaved] = useState<SavedSession | null>(null)

  useEffect(() => {
    void loadAudioManifest().then((m) => setManifestOk(m !== null))
  }, [])

  // Saqlangan jarayon borimi? (sahifani yangilasak imtihon yo'qolmasin)
  // Imtihon (daraja) almashsa render paytida qayta o'qiladi — React'ning
  // "prop o'zgarsa holatni moslash" namuni, effect'siz.
  const examId = exam?.id ?? null
  const userId = data.userId
  const [savedFor, setSavedFor] = useState<string | null>(null)
  const savedKey = `${userId}|${examId ?? ''}`
  if (savedKey !== savedFor) {
    setSavedFor(savedKey)
    setSaved(examId ? loadSavedSession(examId, userId) : null)
  }

  // Bo'lim taymeri — vaqt tugasa bo'lim avtomatik yakunlanadi
  const [left, setLeft] = useState(0)
  const tickRef = useRef<number | null>(null)

  // Har 15 soniyada ham saqlanadi: sahifa yangilansa, oxirgi saqlashgacha
  // sarflangan vaqt yo'qolmaydi (`resume` uni `savedAt` gacha hisoblaydi).
  const saveTick = Math.floor(left / 15)
  useEffect(() => {
    if (!running || progress.length === 0 || !exam) return
    try {
      localStorage.setItem(sessionKey(userId), JSON.stringify({ examId: exam.id, sectionIdx, progress, savedAt: Date.now() }))
    } catch {
      /* kvota — jimgina o'tamiz */
    }
  }, [running, progress, sectionIdx, exam, saveTick, userId])

  const sections = exam?.sections ?? []
  const section = sections[sectionIdx]
  const prog = progress.find((p) => p.sectionId === section?.id)

  const start = () => {
    const now = nowMs()
    clearSession(userId)
    setProgress(
      sections.map((s, i) => ({
        sectionId: s.id,
        idx: 0,
        results: {},
        startedAt: now,
        finishedAt: null,
        secondsUsed: 0,
        activeSince: i === 0 ? now : null,
      })),
    )
    setSectionIdx(0)
    setRunning(true)
    setFinished(null)
    setSaved(null)
  }

  // Yarim qolgan imtihonni sahifa yangilangandan keyin davom ettirish.
  const resume = () => {
    const s = saved
    if (!s) return
    // Bo'limlar soni o'zgarsa (kontent yangilansa) tiklash xavfli — boshlaymiz.
    if (s.progress.length !== sections.length) {
      clearSession(userId)
      setSaved(null)
      return
    }
    const idx = Math.max(0, Math.min(sections.length - 1, s.sectionIdx))
    const currentId = sections[idx]?.id
    const now = nowMs()
    setProgress(
      s.progress.map((p) => {
        // Sahifa yopiq turgan vaqt hisoblanmaydi: oxirgi saqlashgacha ochiq
        // turgan qism qo'shiladi, joriy bo'lim esa hozirdan qayta ochiladi.
        const since = p.activeSince ?? null
        const credited = since !== null ? Math.floor(clampDelta(s.savedAt - since) / 1000) : 0
        const spec = sections.find((x) => x.id === p.sectionId)
        const base = { ...p, idx: spec ? firstOpen(spec, p) : p.idx, secondsUsed: (p.secondsUsed ?? 0) + credited, activeSince: null }
        return p.sectionId === currentId && !p.finishedAt ? { ...base, activeSince: now } : base
      }),
    )
    setSectionIdx(idx)
    setRunning(true)
    setFinished(null)
  }

  // Bo'limga o'tish (chip orqali): chiqilgan bo'lim pauzaga, kirilgan
  // (tugamagan) bo'lim ochiq holatga o'tadi — vaqt faqat ochiq bo'limga yoziladi.
  const gotoSection = (i: number) => {
    const target = sections[i]
    if (!target || i === sectionIdx) return
    const now = nowMs()
    setProgress((ps) =>
      ps.map((p) => {
        if (p.sectionId === target.id) return p.finishedAt ? p : { ...p, idx: firstOpen(target, p), activeSince: now }
        return pauseSection(p, now)
      }),
    )
    setSectionIdx(i)
  }

  const patch = (sectionId: string, fn: (p: SectionProgress) => Partial<SectionProgress>) =>
    setProgress((ps) => ps.map((p) => (p.sectionId === sectionId ? { ...p, ...fn(p) } : p)))

  const recordResult = (sectionId: string, ex: Exercise, r: CheckResult) => {
    patch(sectionId, (p) => ({ results: { ...p.results, [ex.id]: { correct: r.correct, given: r.given } } }))
    // Xatolar daftari va XP uchun. Vaqt 0: bo'lim vaqti yakunda `recordMockTime` bilan yoziladi.
    actions.recordAttempt({ exercise: ex, correct: r.correct, partial: r.partial, given: r.given, secondsSpent: 0, source: 'mock_exam' })
  }

  const advance = () => {
    if (!section || !prog) return
    const exCount = section.exercises.length
    if (prog.idx + 1 < exCount) {
      setProgress((ps) => ps.map((p) => (p.sectionId === section.id ? { ...p, idx: p.idx + 1 } : p)))
    } else {
      finishSection()
    }
  }

  const finishSection = () => {
    if (!section || !prog || prog.finishedAt) return
    const now = nowMs()
    // Avval keyingi, bo'lmasa oldinroq o'tkazib yuborilgan tugamagan bo'lim.
    const open = sections.map((s, i) => (i !== sectionIdx && !progress.some((p) => p.sectionId === s.id && p.finishedAt) ? i : -1)).filter((i) => i > -1)
    const nextIdx = open.find((i) => i > sectionIdx) ?? open[0] ?? -1
    // Keyingi bo'lim shu paytdan ochiq: uning taymeri o'z vaqtidan yuradi.
    const nextId = nextIdx > -1 ? sections[nextIdx]!.id : null
    setProgress((ps) =>
      ps.map((p) => {
        if (p.sectionId === section.id) return { ...pauseSection(p, now), finishedAt: now }
        if (p.sectionId === nextId) return { ...p, idx: firstOpen(sections[nextIdx]!, p), activeSince: now }
        return p
      }),
    )
    if (nextIdx > -1) setSectionIdx(nextIdx)
  }

  const allDone = () => sections.every((s) => progress.some((p) => p.sectionId === s.id && p.finishedAt))

  /**
   * ESKI BUG: Yozish va Gapirish har doim «0/0 javob, — ball» chiqardi. Ball faqat
   * mashqlardan hisoblanardi, bu bo'limlarda esa mashq yo'q; yozilgan matn tahlili
   * imtihon natijasiga ulanmagan, vaqt tugasa yoki «Imtihonni yakunlash» bosilsa
   * matnning o'zi ham yo'qolardi. Endi qoralama shu yerda topshiriladi va baholanadi.
   */
  const gradeTask = (s: MockExamSectionSpec, p: SectionProgress): { id: string; score: number | null } | null => {
    const text = (p.draft ?? '').trim()
    // Bo'sh javob saqlanmaydi: u ko'nikmaga soxta past ball (dalil) qo'shardi.
    if (countWords(text) === 0) return null
    if (s.writingTask) {
      const sub = actions.addWriting(s.writingTask.id, text, usedSeconds(p), null)
      return { id: sub.id, score: sub.analysis ? writingScore(sub.analysis) : null }
    }
    if (!s.speakingTask) return null
    const spoken = (p.spokenSec ?? 0) > 0
    const sub = actions.addSpeaking({
      taskId: s.speakingTask.id,
      transcript: spoken ? text : null,
      engine: spoken ? 'browser-speech' : 'none',
      durationSec: p.spokenSec ?? 0,
      audioStored: false,
      textAnswer: spoken ? null : text,
    })
    return { id: sub.id, score: sub.analysis ? speakingScore(sub.analysis) : null }
  }

  const buildAttempt = (list: SectionProgress[], now: number): Omit<Attempt, 'id' | 'completedAt'> => {
    const secs = sections.map((s): AttemptSection => {
      const p = list.find((x) => x.sectionId === s.id)!
      const base = { sectionId: s.id, skill: s.skill, startedAt: p.startedAt, finishedAt: p.finishedAt ?? now, secondsUsed: usedSeconds(p, now) }
      if (s.exercises.length === 0) {
        const task = gradeTask(s, p)
        return {
          ...base,
          answered: task ? 1 : 0,
          total: 1,
          score: task?.score ?? null,
          exerciseResults: task ? { [SUBMISSION_NOTE]: { correct: false, given: task.id } } : {},
        }
      }
      const graded = s.exercises.flatMap((e) => p.results[e.id] ?? [])
      return {
        ...base,
        answered: graded.length,
        total: s.exercises.length,
        // Birorta savolga ham javob berilmagan bo'lim baholanmaydi (0 ball — soxta dalil).
        score: graded.length === 0 ? null : Math.round((graded.filter((r) => r.correct).length / s.exercises.length) * 100),
        exerciseResults: p.results,
      }
    })
    const counted = secs.filter(countsInTotal)
    return {
      examId: exam?.id ?? '',
      sections: secs,
      totalScore: counted.length ? Math.round(counted.reduce((a, s) => a + (s.score ?? 0), 0) / counted.length) : null,
      speakingAdvisory: SPEAKING_ADVISORY,
    }
  }

  const submit = () => {
    const now = nowMs()
    const completed = buildAttempt(
      progress.map((p) => pauseSection(p, now)),
      now,
    )
    const attempt = actions.addMockAttempt(completed)
    // Bo'limlarda sarflangan vaqt KUNDALIK HISOBGA yoziladi — aks holda Mock
    // imtihon 90 daqiqa o'tirib, Dashboard'da "0/90 daq" bo'lib qolardi.
    actions.recordMockTime(completed.sections.map((s) => ({ skill: s.skill, seconds: s.secondsUsed ?? 0 })))
    // Saqlangan jarayon endi kerak emas — natija store'da.
    clearSession(userId)
    setSaved(null)
    setFinished(attempt.id)
    setRunning(false)
    setConfirmOpen(false)
  }

  // ---------- Bo'lim taymeri ----------
  useEffect(() => {
    if (!running || !section || !prog || prog.finishedAt) return
    const update = () => {
      const l = Math.max(0, section.minutes * 60 - usedSeconds(prog))
      setLeft(l)
      if (l === 0) finishSection()
    }
    update()
    tickRef.current = window.setInterval(update, 1000)
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, sectionIdx, progress])

  // Ma'lumot yuklanayotganda "topilmadi" ko'rsatmaslik kerak — aks holda
  // sahifa ochilganda bir lahza soxta bo'sholat ko'rinadi.
  if (!ready) return <LoadingBlock label="Mock Exam ma'lumotlari yuklanmoqda…" />
  if (!exam) {
    return <EmptyState title="Mock Exam topilmadi" body="Uşbu daraja uçun namunaviy imtihon hali mavjud emas." />
  }

  if (finished) {
    const attempt = data.mockAttempts.find((a) => a.id === finished)
    if (!attempt) return <EmptyState title="Natija topilmadi" body="Imtihon natijasi yuklanmadi. Qaytadan urinib köring." />
    return <Results exam={exam} attempt={attempt} onRetry={start} />
  }

  // ---------- Boshlash ekrani ----------
  if (!running) {
    const past = data.mockAttempts.filter((a) => a.examId === exam.id)
    return (
      <div className="grid gap-4">
        <Card className="grid gap-3">
          <h1 className="text-xl font-bold">{exam.titleUz}</h1>
          <p className="text-sm">{exam.descriptionUz}</p>
          <InfoBanner tone="warn">{exam.disclaimerUz}</InfoBanner>

          <div className="grid sm:grid-cols-2 gap-2">
            {sections.map((s) => (
              <div key={s.id} className="rounded-xl border p-3 grid gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{s.titleUz}</span>
                  <Chip>{s.minutes}′</Chip>
                </div>
                <ul className="text-xs muted">
                  {s.exercises.length > 0 && <li>{s.exercises.length} ta savol ({kindSummary(s)})</li>}
                  {s.writingTask && <li>Yoziş: {s.writingTask.minWords}–{s.writingTask.maxWords} söz</li>}
                  {s.speakingTask && <li>Gapiriş: {s.speakingTask.targetSeconds}s</li>}
                  {s.audio && !hasAudio(manifestOk, s.audio) && <li className="!text-[var(--warn)]">Audio fayl topilmadi — örniga suhbat matni körsatiladi</li>}
                </ul>
                {!s.formatVerified && (
                  <p className="text-[10px] muted italic">{s.formatNote}</p>
                )}
              </div>
            ))}
          </div>

          {!netOnline && <InfoBanner tone="warn">Internet yöq. Imtihon mahalliy işlaydi, natija keyin sinxronlanadi.</InfoBanner>}

          {saved && (
            <InfoBanner tone="warn">
              Yarim qolgan uriniş topildi ({new Date(saved.savedAt).toLocaleString('uz')}). Sahifa yangilanganda javoblar
              yöqolmasligi uçun saqlangan edi.
              <span className="flex flex-wrap gap-2 mt-2">
                <Button size="sm" onClick={resume}>
                  Davom ettiriş
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    clearSession(userId)
                    setSaved(null)
                  }}
                >
                  Taşlab, yangi boşlaş
                </Button>
              </span>
            </InfoBanner>
          )}

          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={start}>
              {past.length ? 'Yangi uriniş' : 'Imtihonni boşlaş'}
            </Button>
          </div>

          {past.length > 0 && (
            <div className="grid gap-2">
              <h2 className="font-semibold text-sm">Oxirgi urinişlar</h2>
              {past.slice(-3).reverse().map((a) => (
                <div key={a.id} className="flex items-center gap-3 text-sm border rounded-xl p-2.5">
                  <ProgressRing value={a.totalScore === null ? null : a.totalScore / 100} size={52} />
                  <div>
                    <div>{new Date(a.completedAt).toLocaleString('uz')}</div>
                    <div className="text-[11px] muted">{a.sections.map((s) => `${skillLabelUz(s.skill)}: ${s.score ?? '—'}`).join(' · ')}</div>
                  </div>
                  <span className="flex-1" />
                  <Button size="sm" variant="ghost" onClick={() => setFinished(a.id)}>
                    Köriş
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    )
  }

  // ---------- Jarayon ----------
  if (!section || !prog) return <EmptyState title="Bölim topilmadi" />
  const exList = section.exercises
  const ex = exList[prog.idx]
  const leftMin = Math.floor(left / 60)
  const leftSec = left % 60

  return (
    <div className="grid gap-4 content-start">
      <Card className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <b>{section.titleEn}</b>
          <span className="muted text-sm">— {section.titleUz}</span>
        </div>
        {!prog.finishedAt && (
          <span className={`tabular-nums font-mono text-sm ${left < 60 ? 'text-[var(--bad)] font-bold' : ''}`}>
            ⏱ {String(leftMin).padStart(2, '0')}:{String(leftSec).padStart(2, '0')}
          </span>
        )}
        <span className="flex-1" />
        <div className="flex flex-wrap gap-1.5">
          {sections.map((s, i) => {
            const p = progress.find((x) => x.sectionId === s.id)
            return (
              <button
                key={s.id}
                type="button"
                aria-current={i === sectionIdx ? 'step' : undefined}
                onClick={() => gotoSection(i)}
                className={`chip cursor-pointer ${i === sectionIdx ? '!border-[var(--accent)] !text-[var(--accent)]' : ''} ${p?.finishedAt ? '!text-[var(--ok)]' : ''}`}
                title={`${s.titleUz} — ${p?.finishedAt ? 'yakunlandi' : 'tugamagan'}`}
              >
                {s.titleEn}
              </button>
            )
          })}
        </div>
        <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
          Imtihonni yakunlaş
        </Button>
      </Card>

      {section.audio && !prog.finishedAt && (
        <AudioPanel audio={section.audio} manifestOk={manifestOk} />
      )}

      {allDone() ? (
        <Card className="grid gap-3 justify-items-start">
          <h2 className="font-bold">Barça bölimlar yakunlandi</h2>
          <p className="text-sm muted">Javoblaringiz saqlandi. Natijani köriş uçun imtihonni yakunlang.</p>
          <Button variant="success" onClick={() => setConfirmOpen(true)}>Natijani köriş</Button>
        </Card>
      ) : prog.finishedAt ? (
        <Card className="grid gap-1.5">
          <h2 className="font-bold">Bu bölim yakunlangan</h2>
          <p className="text-sm muted">Javoblari özgartirilmaydi. Yuqoridan tugamagan bölimni tanlang.</p>
        </Card>
      ) : ex ? (
        <Card>
          <ExerciseRunner
            exercise={ex}
            index={prog.idx}
            total={exList.length}
            checked={(r) => recordResult(section.id, ex, r)}
            onNext={advance}
            heartFree
            comboTracked
          />
        </Card>
      ) : section.writingTask ? (
        <TaskAnswer
          title={section.writingTask.promptEn}
          hint={section.writingTask.instructionUz}
          range={`${section.writingTask.minWords}–${section.writingTask.maxWords} söz`}
          text={prog.draft ?? ''}
          onChange={(draft) => patch(section.id, () => ({ draft }))}
          onDone={finishSection}
          ariaLabel="Imtihon javobi"
        />
      ) : section.speakingTask ? (
        <SpeakingAnswer
          key={section.id}
          task={section.speakingTask}
          text={prog.draft ?? ''}
          onType={(draft) =>
            patch(section.id, (p) => ({
              draft,
              spokenSec: draft.trim() === '' ? 0 : countWords(draft) > countWords(p.draft ?? '') ? null : p.spokenSec,
            }))
          }
          onSpoken={(said) => patch(section.id, (p) => ({ draft: `${p.draft ?? ''} ${said}`.trim() }))}
          onSpokenSec={(sec) => patch(section.id, (p) => ({ spokenSec: p.spokenSec === null ? null : (p.spokenSec ?? 0) + sec }))}
          onDone={finishSection}
        />
      ) : (
        <EmptyState title="Barça savollarga javob berildi" body="Bölimni yakunlab, keyingisiga öting." action={<Button onClick={finishSection}>Bölimni yakunlaş</Button>} />
      )}

      <Modal open={confirmOpen} title="Imtihonni yakunlaysizmi?" onClose={() => setConfirmOpen(false)}>
        <div className="grid gap-3 text-sm">
          <p>Yakunlaşdan oldin holat:</p>
          <ul className="grid gap-1.5">
            {sections.map((s) => {
              const p = progress.find((x) => x.sectionId === s.id)!
              const isTask = s.exercises.length === 0
              const total = isTask ? 1 : s.exercises.length
              const answered = isTask ? Number(countWords(p.draft ?? '') > 0) : s.exercises.filter((e) => p.results[e.id]).length
              return (
                <li key={s.id} className="flex justify-between border-b pb-1.5">
                  <span>{s.titleUz}</span>
                  <span className={answered < total ? 'text-[var(--warn)]' : 'text-[var(--ok)]'}>
                    {isTask ? (answered ? `${countWords(p.draft ?? '')} söz` : 'javob yöq') : `${answered}/${total} javob`}{' '}
                    {p.finishedAt ? '(yakunlandi)' : '(tugamagan)'}
                  </span>
                </li>
              )
            })}
          </ul>
          {!allDone() && <InfoBanner tone="warn">Ba’zi bölimlar tugamagan. Boşlangan bölimdagi javobsiz savollar notöğri hisoblanadi, umuman javob berilmagan bölim esa baholanmaydi.</InfoBanner>}
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Davom etiş
            </Button>
            <Button variant="success" onClick={submit}>
              Ha, yakunlaş
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function kindSummary(s: MockExamSectionSpec): string {
  const kinds = new Map<string, number>()
  for (const e of s.exercises) kinds.set(kindLabel(e), (kinds.get(kindLabel(e)) ?? 0) + 1)
  return [...kinds].map(([k, n]) => `${k}: ${n}`).join(', ')
}

// ---------------------- Audio paneli ----------------------
function AudioPanel({ audio, manifestOk }: { audio: NonNullable<MockExamSectionSpec['audio']>; manifestOk: boolean | null }) {
  // Fayl manzili MANIFESTDAN olinadi (id bo'yicha) — kontentdagi eski
  // taxminiy nom emas. Manifest bazaga (GitHub Pages /AI_English_Academy/)
  // moslashtirilgan holda keladi.
  const item = audioItem(audio.id)
  const src = item?.available ? item.src : null
  const [loadError, setLoadError] = useState(false)
  return (
    <Card className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Chip tone="brand">{audio.source}</Chip>
        <Chip>{audio.license}</Chip>
        <Chip>{audio.attribution}</Chip>
      </div>
      {manifestOk === null ? (
        <div className="flex items-center gap-2 text-sm muted">
          <Spinner size={16} /> Audio fayl tekşirilmoqda…
        </div>
      ) : src && !loadError ? (
        <audio
          key={src}
          src={src}
          controls
          className="w-full"
          onError={() => setLoadError(true)}
        />
      ) : (
        <InfoBanner tone="warn">
          Audio yuklanmadi. Suhbat matnini öqib, savollarga javob bering.
          <span className="grid gap-1 mt-2" lang="en">
            {audio.transcript.map((l) => (
              <span key={l.start}>{l.text}</span>
            ))}
          </span>
        </InfoBanner>
      )}
    </Card>
  )
}

// ---------------------- Yozma / og'zaki javob ----------------------
function TaskAnswer({
  title,
  hint,
  range,
  text,
  onChange,
  onDone,
  ariaLabel,
  busy = false,
  children,
}: {
  title: string
  hint: string
  range: string
  text: string
  onChange: (v: string) => void
  onDone: () => void
  ariaLabel: string
  /** Mikrofon yoqilgan — oxirgi gap yozilib ulgurishi uchun avval to'xtatiladi. */
  busy?: boolean
  children?: ReactNode
}) {
  const words = countWords(text)
  return (
    <Card className="grid gap-3">
      <h2 className="font-bold" lang="en">{title}</h2>
      <p className="text-sm muted">{hint}</p>
      {children}
      <textarea
        value={text}
        onChange={(e) => onChange(e.target.value)}
        rows={8}
        className="w-full rounded-xl border bg-[var(--panel)] p-3 text-sm"
        placeholder="Write in English…"
        aria-label={ariaLabel}
      />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="tabular-nums">
          {words} söz <span className="muted">(talab: {range})</span>
        </span>
        <span className="flex-1" />
        <Button onClick={onDone} disabled={busy}>
          {words > 0 ? 'Saqlaş va bölimni yakunlaş' : 'Javobsiz yakunlaş'}
        </Button>
      </div>
    </Card>
  )
}

function SpeakingAnswer({
  task,
  text,
  onType,
  onSpoken,
  onSpokenSec,
  onDone,
}: {
  task: SpeakingTask
  text: string
  onType: (v: string) => void
  onSpoken: (said: string) => void
  onSpokenSec: (sec: number) => void
  onDone: () => void
}) {
  const { supported, listening, error, start, stop } = useSpeechInput((r) => onSpoken(r.text), true)
  const addSec = useRef(onSpokenSec)
  useEffect(() => {
    addSec.current = onSpokenSec
  })
  useEffect(() => {
    if (!listening) return
    const since = nowMs()
    return () => addSec.current(secondsSince(since))
  }, [listening])

  return (
    <TaskAnswer
      title={task.questionEn}
      hint={task.hintUz ?? ''}
      range={`${task.minSeconds}–${task.targetSeconds} sekund yoki şunça söz`}
      text={text}
      onChange={onType}
      onDone={onDone}
      ariaLabel="Gapiriş bölimi javobi"
      busy={listening}
    >
      {supported ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant={listening ? 'danger' : 'secondary'} onClick={listening ? stop : start}>
            {listening ? 'Töxtatiş' : text ? 'Gapirişni davom ettiriş' : 'Gapirişni boşlaş'}
          </Button>
          <span className="text-xs muted">
            {listening ? 'Eşityapman. Sözlaringiz pastda matn bölib çiqadi.' : 'Brauzer nutqingizni matnga aylantiradi, ovoz yozuvi saqlanmaydi. Mikrofonsiz yozib ham javob bersangiz böladi.'}
          </span>
        </div>
      ) : (
        <InfoBanner tone="muted">{SPEECH_UNSUPPORTED_UZ}</InfoBanner>
      )}
      {error && <InfoBanner tone="warn">{error}</InfoBanner>}
    </TaskAnswer>
  )
}

// ---------------------- Natijalar ----------------------
const names = (list: readonly { skill: AttemptSection['skill'] }[]) => list.map((s) => skillLabelUz(s.skill)).join(', ')

function Results({ exam, attempt, onRetry }: { exam: MockExamSpec; attempt: Attempt; onRetry: () => void }) {
  // Baholanmagan bo'limlar kuchli ham, zaif ham deb hisoblanmaydi.
  const scored = attempt.sections.filter((s) => s.score !== null)
  const strong = scored.filter((s) => (s.score ?? 0) >= 75)
  const weak = scored.filter((s) => (s.score ?? 0) < 60)
  const unscored = attempt.sections.filter((s) => s.score === null)
  const counted = attempt.sections.filter(countsInTotal)

  const mistakes = attempt.sections.flatMap((s) =>
    Object.entries(s.exerciseResults)
      // `note:` yozuvlari — yozma/og'zaki javob, xato emas.
      .filter(([k, r]) => !k.startsWith('note:') && !r.correct && r.given.trim() !== '')
      .map(([exId, r]) => ({ skill: s.skill, exId, given: r.given })),
  )
  const questionsAnswered = attempt.sections.some((s) => Object.keys(s.exerciseResults).some((k) => !k.startsWith('note:')))

  return (
    <div className="grid gap-4">
      <Card className="grid gap-3 text-center">
        <h1 className="text-xl font-bold">Imtihon natijasi</h1>
        <div className="mx-auto">
          <ProgressRing value={attempt.totalScore === null ? null : attempt.totalScore / 100} size={110} label="umumiy" />
        </div>
        <p className="text-sm font-semibold">
          {counted.length ? `Umumiy ball: ${names(counted)} ${counted.length === 1 ? 'bölimi böyiça' : 'bölimlarining örtaçasi'}.` : 'Umumiy ball çiqmadi: baholanadigan javob yöq.'}
          {unscored.length > 0 && ` Baholanmagan: ${names(unscored)}.`}
        </p>
        <p className="text-sm">{exam.disclaimerUz}</p>
        <p className="text-[11px] muted">{attempt.speakingAdvisory}</p>
      </Card>

      <Card className="grid gap-2">
        <h2 className="font-bold">Bölimlar böyiça</h2>
        <div className="grid sm:grid-cols-2 gap-2">
          {attempt.sections.map((s) => (
            <div key={s.sectionId} className="rounded-xl border p-3 flex items-center gap-3">
              <ProgressRing value={s.score === null ? null : s.score / 100} size={64} />
              <div className="grid gap-0.5 justify-items-start">
                <b>{skillLabelUz(s.skill)}</b>
                <span className="text-xs muted">
                  {s.total > 0 && `${s.answered}/${s.total} javob · `}
                  {formatDuration(s.secondsUsed ?? Math.round((s.finishedAt - s.startedAt) / 1000))}
                </span>
                {s.score === null ? (
                  <Chip>{s.total > 0 && s.answered === 0 ? 'Javob berilmagan' : 'Baholanmagan'}</Chip>
                ) : (
                  <Chip tone={s.score >= 75 ? 'ok' : s.score >= 60 ? 'warn' : 'bad'}>{s.score} ball</Chip>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {attempt.sections.map((s) => {
        const id = s.exerciseResults[SUBMISSION_NOTE]?.given
        return id ? <TaskReview key={s.sectionId} skill={s.skill} id={id} /> : null
      })}

      <Card className="grid gap-2">
        <h2 className="font-bold">Kuçli va zaif jihatlar</h2>
        <div className="grid sm:grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-900/20 p-3">
            <b>Kuçli:</b> {strong.length ? names(strong) : 'hozirça yöq'}
          </div>
          <div className="rounded-xl bg-rose-50 dark:bg-rose-900/15 p-3">
            <b>Zaif:</b> {weak.length ? names(weak) : scored.length ? 'baholangan bölimlarda topilmadi' : 'hali aniqlanmadi'}
          </div>
        </div>
        <InfoBanner>
          <b>Tavsiya:</b>{' '}
          {weak.length
            ? `${names(weak)} maşqlarini takrorlang, keyin imtihonni qayta topşiring.`
            : unscored.length
              ? `Töliq natija uçun ${names(unscored)} bölimiga ham javob bering.`
              : 'Umumiy holat yaxşi. Keyingi daraja uçun bölim testlaridan ötişni davom ettiring.'}
        </InfoBanner>
      </Card>

      <Card className="grid gap-2">
        <h2 className="font-bold">Xatolar tahlili ({mistakes.length})</h2>
        {mistakes.length === 0 ? (
          <p className="text-sm muted">
            {questionsAnswered ? 'Öqiş va Tinglaş savollariga bergan javoblaringizda xato yöq.' : 'Öqiş va Tinglaş savollariga javob berilmadi.'}
          </p>
        ) : (
          mistakes.map((m) => {
            const ex = findExercise(m.exId)
            const g = ex ? guessAnswer(ex, m.given) : null
            const res = ex && g !== null ? checkAnswer(ex, g) : null
            return (
              <div key={m.exId} className="text-sm border-l-4 !border-l-[var(--bad)] pl-3 py-1">
                <div className="flex gap-2 items-center">
                  <Chip>{skillLabelUz(m.skill)}</Chip>
                  <span className="muted text-xs">{ex?.instructionUz ?? m.exId}</span>
                </div>
                {res && (
                  <p className="text-xs muted mt-0.5">
                    Sizning javobingiz: <span className="line-through">{res.given || '—'}</span> · Töğri: <b>{res.expected}</b>
                  </p>
                )}
                {ex && <p className="text-xs mt-0.5">{ex.explanationUz}</p>}
              </div>
            )
          })
        )}
      </Card>

      <div className="flex gap-2">
        <Button onClick={onRetry}>Qayta topşiriş</Button>
        <Link to="/errors" className="inline-flex">
          <Button variant="secondary">Xatolar daftari</Button>
        </Link>
      </div>
    </div>
  )
}

/** Yozma yoki og'zaki javobning tahlili: ball nimadan yig'ilgani va nimani tuzatish kerak. */
function TaskReview({ skill, id }: { skill: AttemptSection['skill']; id: string }) {
  const { data } = useStore()
  const w = data.writing.find((x) => x.id === id)
  const sp = data.speaking.find((x) => x.id === id)
  const sub = w ?? sp
  if (!sub?.analysis) return null
  const textOnly = sp?.analysis?.mode === 'text'
  const marks: [string, string][] = w?.analysis
    ? (Object.keys(w.analysis.criteriaScores) as CoreCriterionKey[]).map((k) => [criterionLabelUz(k), `${w.analysis!.criteriaScores[k]}/5`])
    : [
        ['Ravonlik', textOnly ? '—' : `${sp!.analysis!.fluency}/5`],
        ['Luğat', `${sp!.analysis!.lexis}/5`],
        ['Grammatika', `${sp!.analysis!.grammar}/5`],
      ]
  const notes = w?.analysis?.suggestionsUz ?? sp?.analysis?.notesUz ?? []
  return (
    <Card className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-bold">{skillLabelUz(skill)}: javobingiz tahlili</h2>
        <Chip>{sub.analysis.engine === 'ai' ? 'AI tahlil' : 'Qoidaviy tahlil'}</Chip>
      </div>
      <p className="text-sm whitespace-pre-wrap rounded-xl bg-[var(--panel-2)] p-3" lang="en">{w?.text ?? sp?.transcript ?? sp?.textAnswer}</p>
      <div className="flex flex-wrap gap-1.5">
        {marks.map(([label, v]) => (
          <Chip key={label}>{label}: {v}</Chip>
        ))}
      </div>
      {sub.analysis.engine === 'ai' && <p className="text-xs muted">AI izohi keyinroq keldi. Imtihon balli topşirilgan paytdagi qoidaviy tekşiruvdan olingan.</p>}
      {w?.analysis?.errors.map((e, i) => (
        <div key={i} className="text-sm border-l-4 !border-l-[var(--bad)] pl-3">
          {e.kind !== 'content' && <span className="line-through muted">{e.excerpt}</span>} <b className="text-[var(--ok)]">{e.correction}</b>
          <div className="text-xs muted">{e.whyUz}</div>
        </div>
      ))}
      <ul className="text-sm list-disc pl-5">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </Card>
  )
}

/**
 * Saqlangan javob matnini qayta tekshirish uchun boshlang'ich shakliga
 * qaytarish. `null` — qayta hisoblab bo'lmaydi (juftlik turi), sahifa
 * saqlangan matnni o'zini ko'rsatadi.
 */
function guessAnswer(ex: NonNullable<ReturnType<typeof findExercise>>, given: string): unknown {
  if (ex.kind === 'multiple-choice') {
    const i = ex.options.indexOf(given)
    return i > -1 ? i : null
  }
  if (ex.kind === 'true-false-notgiven') return given.toLowerCase().replace(' ', '')
  if (ex.kind === 'gap-fill' || ex.kind === 'translation') return given.split(' / ')
  if (ex.kind === 'word-order') return given.split(' ')
  return null
}
