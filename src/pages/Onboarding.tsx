/**
 * Onboarding va boshlang'ich diagnostika.
 *
 * Foydalanuvchi A1 dan boshlaydi; diagnostika ixtiyoriy. Natija noaniq
 * bo'lsa aniq CEFR darajasi deb ko'rsatilmaydi.
 */

import { useMemo, useState, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, Chip, Field, InfoBanner, inputCls } from '../components/ui'
import { Hero } from '../components/Art'
import ExerciseRunner from '../components/ExerciseRunner'
import { diagnosticTest, diagnose } from '../content/diagnostic'
import { useStore } from '../lib/storeContext'
import { CEFR_LEVELS, type CefrLevel } from '../content/types'
import { LOADED_LEVELS } from '../content'
import { skillLabelUz } from '../lib/planning'
import { MIN_DAILY_MINUTES, clampDailyMinutes, todayKey } from '../lib/types'

export default function Onboarding() {
  const { data, actions } = useStore()
  const nav = useNavigate()
  const [step, setStep] = useState(0)

  const [level, setLevel] = useState<CefrLevel>(data.settings.currentLevel)
  const [target, setTarget] = useState<CefrLevel>(data.settings.targetLevel)
  const [minutes, setMinutes] = useState(data.settings.dailyMinutes)
  const [examDate, setExamDate] = useState(data.settings.examDate ?? '')

  // Maqsad hozirgi darajadan past bölmasin.
  const pickLevel = (l: CefrLevel) => {
    setLevel(l)
    if (CEFR_LEVELS.indexOf(target) < CEFR_LEVELS.indexOf(l)) setTarget(l)
  }

  // ESKI BUG: bu yerda to'g'ridan-to'g'ri setStep(2) qilardi — "Kundalik reja"
  // bosqichi (Schedule) HECH QACHON ochilmaydi, daqiqa/imtihon sanasi
  // sozlanmay qolardi. Endi 1 → 2 ketma-ketligi ishlaydi.
  const saveBasics = () => {
    actions.setSettings({ currentLevel: level, targetLevel: target })
    setStep(1)
  }

  const saveSchedule = () => {
    actions.setSettings({
      dailyMinutes: clampDailyMinutes(minutes),
      examDate: examDate || null,
    })
    setStep(2)
  }

  return (
    <div className="grid content-start min-h-[calc(100dvh-1.5rem)]">
      <div className="w-full max-w-xl mx-auto grid gap-4">
        <header className="flex items-center gap-3 min-h-11">
          <Link to="/dashboard" aria-label="Darslar yöliga qaytiş" className="inline-grid place-items-center size-11 -ml-1.5 rounded-xl muted">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </Link>
          {step < 3 && <span className="font-extrabold text-[var(--info-text)]">{step + 1}-qadam · 3 tadan</span>}
        </header>

        {step === 0 && <Basics level={level} setLevel={pickLevel} target={target} setTarget={setTarget} onNext={saveBasics} />}
        {step === 1 && <Schedule minutes={minutes} setMinutes={setMinutes} examDate={examDate} setExamDate={setExamDate} onNext={saveSchedule} onBack={() => setStep(0)} />}
        {step === 2 && (
          <DiagnosticStep
            onSkip={() => {
              actions.markOnboarded()
              setStep(3)
            }}
            onDone={(res) => {
              actions.setDiagnostic(res.level, res.labelUz, res.confidence)
              actions.markOnboarded()
              setStep(3)
            }}
          />
        )}
        {step === 3 && (
          <div className="text-center grid gap-4 justify-items-center">
            <Hero name="boy" mood="cheer" className="h-56" />
            <h1 className="title text-2xl">Hammasi tayyor</h1>
            <p className="font-bold">
              {data.settings.currentLevel} darajasidan boşlaymiz. Maqsad: {data.settings.targetLevel}, kuniga {data.settings.dailyMinutes} daqiqa.
            </p>
            {data.diagnostic && <InfoBanner>{data.diagnostic.labelUz}</InfoBanner>}
            <p className="text-sm muted">
              {data.diagnostic ? 'Bularni' : 'Darajani aniqlaydigan testni keyin «Progress» sahifasidan topşirasiz. Bularni'} sozlamalardan özgartirsa böladi.
            </p>
            <Button size="lg" className="w-full sm:w-auto" onClick={() => nav('/dashboard')}>
              Darslarni boşlaş
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

const ABOUT: Record<CefrLevel, [string, string]> = {
  A0: ['Noldan', 'Harflar, salomlaşiş, sonlar'],
  A1: ['Boşlanğiç', 'Oila, dökon, kun tartibi'],
  A2: ['Asosiy', 'Ötgan zamon, yöl söraş, xarid'],
  B1: ['Örta', 'Iş, sayohat, öz fikri'],
  B2: ['Örtadan yuqori', 'Dalil bilan suhbat, iş xatlari'],
  C1: ['Ilğor', 'Murakkab matn, taqdimot, esse'],
}

function Basics({
  level,
  setLevel,
  target,
  setTarget,
  onNext,
}: {
  level: CefrLevel
  setLevel: (l: CefrLevel) => void
  target: CefrLevel
  setTarget: (l: CefrLevel) => void
  onNext: () => void
}) {
  const loaded = new Set(LOADED_LEVELS)
  return (
    <div className="grid gap-4">
      <h1 className="title text-2xl">Ingliz tilini qayerdan boşlaymiz?</h1>
      <Field group label="Hozirgi darajangiz" hint="Işonçsiz bölsangiz, pastroğini tanlang: test darajani keyingi qadamda aniqlaydi.">
        <div className="grid gap-2.5">
          {CEFR_LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={level === l}
              onClick={() => setLevel(l)}
              disabled={!loaded.has(l)}
              className={`row text-left disabled:opacity-50 ${level === l ? '!bg-[var(--teal-soft)] !border-[var(--teal-line)]' : ''}`}
            >
              <span className={`grid place-items-center size-10 rounded-xl font-black ${level === l ? 'bg-[#5fe3bd] text-[#053d2f]' : 'bg-[var(--panel-2)] text-[var(--info-text)]'}`}>{l}</span>
              <span>
                <b className="block">{ABOUT[l][0]}</b>
                <span className="block text-sm font-semibold muted">{ABOUT[l][1]}</span>
              </span>
            </button>
          ))}
        </div>
      </Field>
      <Field group label="Qaysi darajaga yetmoqçisiz?">
        <div className="grid grid-cols-5 gap-1.5">
          {CEFR_LEVELS.filter((l) => l !== 'A0').map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={target === l}
              onClick={() => setTarget(l)}
              disabled={CEFR_LEVELS.indexOf(l) < CEFR_LEVELS.indexOf(level)}
              className={`seg ${target === l ? 'seg-on' : ''}`}
            >
              {l}
            </button>
          ))}
        </div>
      </Field>
      <Button size="lg" onClick={onNext}>Davom etiş</Button>
    </div>
  )
}

function Schedule({
  minutes,
  setMinutes,
  examDate,
  setExamDate,
  onNext,
  onBack,
}: {
  minutes: number
  setMinutes: (n: number) => void
  examDate: string
  setExamDate: (s: string) => void
  onNext: () => void
  onBack: () => void
}) {
  const split = { voc: 10, gr: 15, rd: 15, ls: 15, wr: 20, sp: 15 }
  const factors = [
    ['vocabulary', split.voc],
    ['grammar', split.gr],
    ['reading', split.rd],
    ['listening', split.ls],
    ['writing', split.wr],
    ['speaking', split.sp],
  ] as const
  return (
    <Card className="grid gap-4">
      <h1 className="title text-2xl">Kuniga qança vaqt ajratasiz?</h1>
      <Field label="Kunlik öqiş vaqti (daqiqa)">
        <div className="flex items-center gap-3">
          {/* Minimal 30 — reja (6 × 5 daq) va DB CHECK bilan bir xil; 15–25 serverga yozilmasdi. */}
          <input type="range" min={MIN_DAILY_MINUTES} max={180} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="scrub flex-1 h-11" style={{ '--at': `${((minutes - MIN_DAILY_MINUTES) / (180 - MIN_DAILY_MINUTES)) * 100}%` } as CSSProperties} />
          <span className="font-bold tabular-nums w-16 text-right">{minutes}′</span>
        </div>
      </Field>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {factors.map(([name, m]) => (
          <div key={name} className="rounded-xl border p-2.5 text-center">
            <div className="text-[11px] muted font-semibold">{skillLabelUz(name)}</div>
            <div className="font-bold tabular-nums">{Math.round((m / 90) * minutes)}′</div>
          </div>
        ))}
      </div>
      <Field label="Imtihon sanangiz (agar ma'lum bölsa)" hint="Imtihonga 30 kun qolganda öqiş va yoziş maşqlari köpayadi.">
        <input type="date" className={inputCls} value={examDate} onChange={(e) => setExamDate(e.target.value)} min={todayKey()} />
      </Field>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={onBack}>Orqaga</Button>
        <Button className="flex-1" size="lg" onClick={onNext}>Davom etiş</Button>
      </div>
    </Card>
  )
}

export function DiagnosticStep({ onDone, onSkip }: { onDone: (r: ReturnType<typeof diagnose>) => void; onSkip: () => void }) {
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<Record<string, boolean>>({})
  const [done, setDone] = useState(false)
  const ex = diagnosticTest.exercises[idx]
  const total = diagnosticTest.exercises.length

  const verdict = useMemo(() => (done ? diagnose(results) : null), [done, results])

  if (!ex) return null

  return (
    <Card className="grid gap-4">
      {!done ? (
        <>
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Diagnostika — {total} savol</h2>
            <Button variant="ghost" size="sm" onClick={onSkip}>
              Hozir ötkazmayman
            </Button>
          </div>
          <ExerciseRunner
            exercise={ex}
            index={idx}
            total={total}
            checked={(r) => setResults((prev) => ({ ...prev, [ex.id]: r.correct }))}
            onNext={() => {
              if (idx + 1 < total) setIdx(idx + 1)
              else setDone(true)
            }}
            // Diagnostika darajani o'lchash uchun — yurak jarimasi YO'Q
            // (foydalanuvchi yuraklari tugagan bo'lsa ham o'lcanadi).
            heartFree
          />
        </>
      ) : (
        <div className="grid gap-3 text-center">
          <h2 className="font-bold text-lg">Diagnostika yakunlandi</h2>
          <p className="text-sm">{verdict?.labelUz}</p>
          <p className="text-[11px] muted">Işonçlilik: {Math.round((verdict?.confidence ?? 0) * 100)}%</p>
          <div className="flex gap-2 justify-center">
            {verdict && verdict.level && <Chip tone="ok">Tavsiya: {verdict.level} daraja</Chip>}
            <Button onClick={() => onDone(verdict!)}>Davom etiş</Button>
          </div>
        </div>
      )}
    </Card>
  )
}
