/**
 * Onboarding va boshlang'ich diagnostika.
 *
 * Foydalanuvchi A1 dan boshlaydi; diagnostika ixtiyoriy. Natija noaniq
 * bo'lsa aniq CEFR darajasi deb ko'rsatilmaydi.
 */

import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Chip, Field, InfoBanner, inputCls } from '../components/ui'
import { MascotAvatar } from '../components/Mascot'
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
  const steps = ['Maqsadlar', 'Kundalik reja', 'Diagnostika', 'Tayyor']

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
    <div className="min-h-dvh grid place-items-center p-4">
      <div className="w-full max-w-2xl grid gap-4">
        <header className="text-center grid gap-1.5">
          <div className="flex justify-center mb-1">
            <MascotAvatar size="lg" mood="greeting" alt="AI English Academy qahramoni" className="shadow-md" />
          </div>
          <h1 className="text-2xl font-bold">Xuş kelibsiz!</h1>
          <p className="muted text-sm">3 ta savol — söng boşlaymiz. Bularning barçasini keyin sozlamalardan özgartirasiz.</p>
          <ol className="flex justify-center gap-2 mt-2">
            {steps.map((s, i) => (
              <li key={s} className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${i === step ? 'bg-navy-700 text-white dark:bg-navy-300 dark:text-navy-950' : i < step ? 'text-[var(--ok)]' : 'muted'}`}>
                {i + 1}. {s}
              </li>
            ))}
          </ol>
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
          <Card className="text-center grid gap-3">
            <h2 className="text-xl font-bold">Hammasi tayyor 🎉</h2>
            <p className="muted text-sm">
              Boşlanğiç darajangiz: <b>{data.settings.currentLevel}</b> · Maqsad: <b>{data.settings.targetLevel}</b> ·
              Kunlik reja: <b>{data.settings.dailyMinutes} daqiqa</b>
            </p>
            {data.diagnostic && <InfoBanner>{data.diagnostic.labelUz}</InfoBanner>}
            {!data.diagnostic && (
              <InfoBanner tone="muted">
                Diagnostika ötkazilmadi — özingiz tanlagan {data.settings.currentLevel} darajasidan boşlaysiz. Testni Progress bölimidan keyin ham topşirişingiz
                mumkin.
              </InfoBanner>
            )}
            <div className="flex gap-2 justify-center">
              <Button size="lg" onClick={() => nav('/dashboard')}>
                Dashboardga ötiş
              </Button>
              <Button size="lg" variant="secondary" onClick={() => nav('/path')}>
                Darsni boşlaş
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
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
    <Card className="grid gap-4">
      <Field group label="Hozirgi darajangiz" hint="Işonçsiz bölsangiz A1 ni tanlang — dastur diagnostika bilan tekşiradi.">
        <div className="flex flex-wrap gap-2">
          {CEFR_LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={level === l}
              onClick={() => setLevel(l)}
              disabled={!loaded.has(l)}
              title={loaded.has(l) ? undefined : `${l} kontenti hali yuklanmagan — A1 dan boşlang`}
              className={`px-4 py-2 rounded-xl border font-bold ${level === l ? 'border-[var(--accent)] bg-navy-50 dark:bg-navy-900/40' : 'hover:bg-[var(--panel-2)]'} ${!loaded.has(l) ? 'opacity-50' : ''}`}
            >
              {l === 'A0' ? 'A0 · noldan' : l}
            </button>
          ))}
        </div>
      </Field>
      <Field group label="Qaysi darajaga yetmoqçisiz?">
        <div className="flex flex-wrap gap-2">
          {CEFR_LEVELS.filter((l) => l !== 'A0').map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={target === l}
              onClick={() => setTarget(l)}
              disabled={CEFR_LEVELS.indexOf(l) < CEFR_LEVELS.indexOf(level)}
              className={`px-4 py-2 rounded-xl border font-bold disabled:opacity-50 ${target === l ? 'border-[var(--accent)] bg-navy-50 dark:bg-navy-900/40' : 'hover:bg-[var(--panel-2)]'}`}
            >
              {l}
            </button>
          ))}
        </div>
      </Field>
      <Field group label="Asosiy könikmalar">
        <div className="flex flex-wrap gap-1.5">
          {(['reading', 'listening', 'writing', 'speaking'] as const).map((s) => (
            <Chip key={s} tone="brand">{skillLabelUz(s)}</Chip>
          ))}
        </div>
      </Field>
      <InfoBanner tone="muted">Interfeys tili: özbekça · Örganiladigan til: inglizça · Platformalar: kompyuter va telefon.</InfoBanner>
      <Button size="lg" onClick={onNext}>Davom etiş</Button>
    </Card>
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
      <Field label="Kunlik öqiş vaqti (daqiqa)" hint={`Boşlanğiç: 90 daqiqa. ${minutes} daqiqaga taqsimlanadi.`}>
        <div className="flex items-center gap-3">
          {/* Minimal 30 — reja (6 × 5 daq) va DB CHECK bilan bir xil; 15–25 serverga yozilmasdi. */}
          <input type="range" min={MIN_DAILY_MINUTES} max={180} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="flex-1 accent-[var(--accent)]" />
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
      <Field label="Imtihon sanangiz (agar ma'lum bölsa)" hint="Milliy CEFR / Multilevel imtihoniga tayyorgarlik rejasi şu sanaga moslaşadi.">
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
