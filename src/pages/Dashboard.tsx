/** «Bugun» sahifasi (`/today`): kunlik reja, könikma natijalari, haftalik faollik, xatolar va tavsiya. */

import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart, Button, Card, Chip, EmptyState, InfoBanner, LoadingBlock, StatTile } from '../components/ui'
import { Ic } from '../components/Art'
import Hud from '../components/Hud'
import { QuestCard, ReviewCard, TimeCard } from '../components/Rail'
import { findExercise, getBundle } from '../content'
import type { Skill } from '../content/types'
import { buildDayTasks, nextDayId, skillLabelUz } from '../lib/planning'
import { pathLevel } from '../lib/sections'
import { levelLabel } from '../lib/skillScoring'
import { isFreeAttempt } from '../lib/learningEvents'
import { letterQuestion } from '../lib/letterLesson'
import { useStore } from '../lib/storeContext'
import { lastNDays } from '../lib/selectors'
import { todayKey } from '../lib/types'

const SKILL_SEQ: Skill[] = ['vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking']

const SKILL_ROUTE: Record<Skill, string> = {
  vocabulary: '/vocabulary',
  grammar: '/grammar',
  reading: '/reading',
  listening: '/listening',
  writing: '/writing',
  speaking: '/speaking',
}

const linkPrimary = 'btn3d btn-blue inline-flex items-center justify-center min-h-11 px-4 text-sm font-extrabold'
const linkSecondary = 'btn3d btn-plain inline-flex items-center justify-center min-h-11 px-4 text-sm font-extrabold'

/** TimerState.skill maydoni string | null — xavfsiz tartda Skill ga qaytarish. */
function asSkill(s: string | null): Skill {
  return s !== null && (SKILL_SEQ as readonly string[]).includes(s) ? (s as Skill) : 'reading'
}

const WEEK_SHORT = ['Yak', 'Du', 'Se', 'Çor', 'Pay', 'Jum', 'Shan']

function weekdayShortUz(dateKey: string): string {
  const d = new Date(dateKey + 'T00:00:00')
  return Number.isNaN(d.getTime()) ? dateKey.slice(5) : WEEK_SHORT[d.getDay()]
}

export default function Dashboard() {
  const { data, ready, allocation, evidence, promotion, streak, learnedCount, dueCount, timerLabel, actions } = useStore()
  const nav = useNavigate()

  // --- Hisoblab olinadigan ma'lumotlar (hook'lar katta return oldidan) ---
  // O'quv yo'li darajasi (A1 tugasa yoki A2.1 ga sakralsa — A2 kunlari).
  // Baholangan daraja (`settings.currentLevel`) bundan o'zgarmaydi.
  const pLevel = pathLevel(data)
  const bundle = useMemo(() => getBundle(pLevel), [pLevel])

  const today = useMemo(() => {
    if (bundle.days.length === 0) return null
    const cur = bundle.days.find((d) => d.id === data.path.currentDayId)
    // Joriy kun allaqachon yakunlangan bo'lsa — keyingi (yoyilmagan) kun olinadi
    if (cur && !data.path.completedDays.includes(cur.id)) return cur
    const nid = nextDayId(
      pLevel,
      bundle.days,
      data.path.completedDays,
    )
    return bundle.days.find((d) => d.id === nid) ?? null
  }, [bundle.days, data.path.currentDayId, data.path.completedDays, pLevel])

  const tasks = useMemo(() => {
    if (!today) return []
    // "Bajarilgan" halol ko'rsatiladi: BUGUNGI faoliyatda skill bo'yicha
    // rejalashtirilgan daqiqadan ko'p vaqt sarflangan bo'lsa.
    const act = data.activity[todayKey()]
    const doneBySkill: Partial<Record<Skill, string>> = {}
    for (const s of SKILL_SEQ) {
      const spent = act?.skills?.[s] ?? 0
      if (spent >= allocation.minutes[s] * 60) doneBySkill[s] = today.id
    }
    return buildDayTasks(today, allocation, doneBySkill)
  }, [today, allocation, data.activity])

  const week = useMemo(() => lastNDays(data, 7), [data])
  const weekTotalSec = useMemo(() => week.reduce((a, d) => a + d.seconds, 0), [week])
  const mistakes = useMemo(() => data.attempts.filter((a) => !a.correct && !isFreeAttempt(a)).slice(-5).reverse(), [data.attempts])

  const doneCount = tasks.filter((t) => t.done).length
  const remainingTask = tasks.find((t) => !t.done)

  if (!ready) return <LoadingBlock label="Ma'lumotlaringiz yuklanmoqda…" />

  const timer = data.timer
  const running = timer.startedAt !== null
  const paused = timer.startedAt === null && timer.sessionId !== null

  return (
    <div className="grid gap-4 sm:gap-5">
      <div>
        <h1 className="title text-2xl">Bugun</h1>
        <p className="font-bold muted">
          {allocation.total} daqiqalik reja{today ? `, ${doneCount}/${tasks.length} maşğulot bajarildi` : ''}.
        </p>
      </div>

      {/* ---------- Jonli taymer ---------- */}
      {running && (
        <Card className="flex flex-wrap items-center gap-3">
          <span className="text-2xl font-bold tabular-nums" aria-live="off">{timerLabel}</span>
          {timer.skill && <Chip>{skillLabelUz(asSkill(timer.skill))}</Chip>}
          <span className="flex-1" />
          <Button variant="secondary" size="sm" onClick={actions.pauseTimer}>
            Pauza
          </Button>
          <Button variant="danger" size="sm" onClick={actions.stopTimer}>
            Töxtatiş
          </Button>
        </Card>
      )}
      {!running && paused && (
        <InfoBanner tone="muted">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm">
              Taymer pauzada — <b className="tabular-nums">{timerLabel}</b>
            </span>
            <span className="flex-1" />
            <Button size="sm" onClick={() => actions.startTimer(timer.sessionId ?? '', asSkill(timer.skill))}>
              Davom etiş
            </Button>
          </div>
        </InfoBanner>
      )}

      <div className="grid lg:grid-cols-[1fr_320px] gap-4 sm:gap-5 items-start">
        <div className="grid gap-4 sm:gap-5 min-w-0">
      {/* ---------- «5 daqiqa» tezkor sessiya (/quick) ---------- */}
      <Card as="section" className="flex flex-wrap items-center gap-3">
        <Ic name="fire" size={36} />
        <div className="grid gap-0.5 flex-1 min-w-48">
          <h2 className="font-bold">Vaqtingiz kammi? 5 daqiqa yetadi</h2>
          <p className="text-sm muted">
            {dueCount > 0 ? `${dueCount} ta takror` : 'Takror navbati böş'} + bitta mavzudan yangi sözlar. Kunlik zanjir saqlanadi.
          </p>
        </div>
        <Link to="/quick" className={linkPrimary}>
          5 daqiqa boşlaş
        </Link>
      </Card>


      {/* ---------- Bugungi reja (taqsimot + nega o'zgargani) ---------- */}
      <Card className="grid gap-3.5">
        <h2 className="font-bold">Bugungi reja — {allocation.total} daqiqa</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {tasks.map((t) => (
            <div key={`alloc-${t.skill}`} className="rounded-xl border p-2.5 text-center">
              <div className="text-[11px] muted font-semibold leading-tight">{skillLabelUz(t.skill)}</div>
              <div className="font-bold tabular-nums">{allocation.minutes[t.skill]}′</div>
            </div>
          ))}
          {tasks.length === 0 && (
            <p className="col-span-full text-sm muted">Hozirgi daraja uçun reja kontenti yuklanmagan.</p>
          )}
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold muted">
            Taqsimot qanday hisoblanadi?
          </summary>
          <InfoBanner tone="muted">
            <ul className="list-disc pl-5 grid gap-1">
              {allocation.reasonUz.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </InfoBanner>
        </details>
      </Card>

      {/* ---------- Statistika qatori ---------- */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile label="Ketma-ket kun" value={streak} hint="Har kuni maşq qiliş zanjiri" tone={streak > 0 ? 'ok' : 'default'} />
        <StatTile label="XP" value={data.xp} hint="Darajaga ta’sir qilmaydi" />
        <StatTile label="Özlaştirilgan sözlar" value={learnedCount} />
        <StatTile
          label="Takrorlaş navbati"
          value={dueCount}
          hint={dueCount > 0 ? 'Luğat bölimida takrorlang' : 'Hozir navbatda yöq'}
          tone={dueCount > 0 ? 'warn' : 'default'}
        />
      </div>

      {/* ---------- Bugungi mashg'ulotlar ---------- */}
      <Card className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-bold">Bugungi maşğulotlar</h2>
          {today && <Chip tone={doneCount === tasks.length ? 'ok' : 'default'}>{doneCount}/{tasks.length} bajarilgan</Chip>}
        </div>
        {today ? (
          <>
            <p className="text-sm muted">
              Bosqiç: <b>{today.dayNumber}-kun — {today.titleUz}</b>
            </p>
            {today.goalUz && <p className="text-sm">{today.goalUz}</p>}
            <div className="grid gap-2">
              {tasks.map((t) => (
                <Link
                  key={t.sectionId}
                  to={SKILL_ROUTE[t.skill]}
                  className="flex items-center gap-3 rounded-xl border px-3.5 py-2.5 hover:bg-[var(--panel-2)] transition-colors"
                >
                  <Chip tone={t.done ? 'ok' : 'default'}>{t.done ? '✓ Bajarildi' : 'Rejada'}</Chip>
                  <span className="flex-1 min-w-0">
                    <span className="font-semibold text-sm">{skillLabelUz(t.skill)}</span>
                    <span className="block text-xs muted truncate">{t.titleUz}</span>
                  </span>
                  <span className="text-sm font-bold tabular-nums">{t.minutes}′</span>
                </Link>
              ))}
            </div>
            <p className="text-[11px] muted">
              “Bajarildi” belgisi — bugun şu könikmaga rejalaştirilgan daqiqadan köproq vaqt sarflangan bölsa qöyiladi.
            </p>
          </>
        ) : (
          <EmptyState
            title="Bugungi reja topilmadi"
            body={
              bundle.days.length === 0
                ? 'Uşbu daraja uçun kunlik reja hali tayyor emas — A1 yölidagi maşqlar mavjud.'
                : 'Yöldagi barça kunlar yakunlangan. Sozlamalardan darajani körib çiqing.'
            }
            action={<Link to="/path" className={linkSecondary}>"Öquv yöli"ni oçiş</Link>}
          />
        )}
      </Card>

      {/* ---------- Ko'nikma natijalari ---------- */}
      <Card className="grid gap-3.5">
        <h2 className="font-bold">Asosiy könikmalar natijalari</h2>
        <div className="grid gap-3">
          {evidence.map((e) => (
            <div key={e.skill} className="grid gap-1">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold">{skillLabelUz(e.skill)}</span>
                <span className="flex items-center gap-2 tabular-nums">
                  {e.evidenceCount === 0 ? (
                    <span className="muted text-xs">dalillar yiğilmagan</span>
                  ) : (
                    <>
                      <span className={e.confidence < 0.6 ? 'muted italic' : 'font-bold'}>
                        {e.confidence < 0.6 ? '≈' : ''}
                        {e.score}/100
                      </span>
                      <Chip tone={e.confidence < 0.6 ? 'warn' : 'ok'}>
                        {e.confidence < 0.6 ? 'noaniq' : `${Math.round(e.confidence * 100)}% işonçli`}
                      </Chip>
                    </>
                  )}
                </span>
              </div>
              <div className="bar">
                <span style={{ width: `${Math.max(0, Math.min(100, e.score))}%` }} />
              </div>
              <p className="text-[11px] muted">
                {e.evidenceCount} ta natija saqlangan
                {e.lastAt ? ` · oxirgisi ${new Date(e.lastAt).toLocaleString('uz')}` : ''}
                {e.confidence < 0.6 && e.evidenceCount > 0 ? ' — bu baho aniq natija deb taqdim etilmaydi' : ''}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* ---------- Haftalik faollik ---------- */}
      <Card className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-bold">Sönggi 7 kundagi faollik</h2>
          <Chip>{Math.round(weekTotalSec / 60)} daqiqa jami</Chip>
        </div>
        {weekTotalSec === 0 ? (
          <EmptyState
            title="Hozirça faollik yöq"
            body="Birinçi maşğulotdan keyin bu yerda har kungi vaqt körinadi."
            action={<Button onClick={() => nav('/path')}>Birinçi maşğulotni oçiş</Button>}
          />
        ) : (
          <BarChart data={week.map((d) => ({ label: weekdayShortUz(d.date), value: d.seconds }))} />
        )}
      </Card>

      {/* ---------- Oxirgi xatolar ---------- */}
      <Card className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-bold">Sönggi xatolar</h2>
          <Link to="/errors" className="text-sm font-semibold text-navy-700 dark:text-navy-300 hover:underline">
            Xatolar daftari →
          </Link>
        </div>
        {mistakes.length === 0 ? (
          <EmptyState
            title={data.attempts.length === 0 ? 'Hali maşq qilinmagan' : 'Sönggi maşqlarda xato yöq'}
            body={data.attempts.length === 0 ? 'Birinçi maşqni boşlang — xatolar şu yerda körinadi.' : undefined}
            action={
              data.attempts.length === 0 ? (
                <Button onClick={() => nav('/path')}>“Öquv yöli”dan boşlaş</Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="grid gap-2">
            {mistakes.map((a) => {
              const letter = letterQuestion(a.exerciseId)
              const text = letter?.promptUz ?? findExercise(a.exerciseId)?.instructionUz
              return (
                <li key={a.id} className="rounded-xl border-l-4 !border-l-[var(--bad)] bg-[var(--panel-2)] px-3.5 py-2.5 text-sm grid gap-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Chip>{letter ? 'Alifbo' : skillLabelUz(a.skill)}</Chip>
                    <span className="muted">{new Date(a.at).toLocaleString('uz')}</span>
                  </div>
                  <p className="text-xs muted">{text ?? 'Maşq'}</p>
                  {a.answerGiven && (
                    <p className="text-xs">
                      Sizning javobingiz: <span className="line-through">{a.answerGiven.slice(0, 80)}</span>
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      {/* ---------- Keyingi tavsiya ---------- */}
      <Card className="grid gap-3">
        <h2 className="font-bold">Keyingi tavsiya etilgan maşğulot</h2>
        <p className="text-sm">{promotion.reasonUz}</p>
        {promotion.recommendedLevel && (
          <InfoBanner tone="warn">
            <b>{promotion.recommendedLevel} — {levelLabel(promotion.recommendedLevel).titleUz}</b> darajasi tavsiya etiladi.
            Bu avtomatik ötiş emas — özingiz sozlamalardan tasdiqlaysiz.
          </InfoBanner>
        )}
        <div className="flex flex-wrap gap-1.5">
          {promotion.readySkills.length > 0 && <Chip tone="ok">Tayyor: {promotion.readySkills.map(skillLabelUz).join(', ')}</Chip>}
          {promotion.weakSkills.length > 0 && <Chip tone="warn">Zaif: {promotion.weakSkills.map(skillLabelUz).join(', ')}</Chip>}
        </div>
        {remainingTask ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border px-3.5 py-2.5">
            <span className="text-sm">
              Navbatdagi maşğulot: <b>{skillLabelUz(remainingTask.skill)}</b> — {remainingTask.minutes} daqiqa
            </span>
            <span className="flex-1" />
            <Link to={SKILL_ROUTE[remainingTask.skill]} className={linkSecondary}>
              Oçiq maşğulot
            </Link>
          </div>
        ) : (
          today && <p className="text-sm muted">Bugungi barça maşğulotlar reja böyiça bajarilgan</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="lg" onClick={() => nav('/path')}>
            Darsni davom ettiriş
          </Button>
        </div>
      </Card>

      {/* ---------- Mock exam va diagnostika ---------- */}
      <Card className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-48 grid gap-1">
          <h2 className="font-bold">Töliq Mock Exam</h2>
          <p className="text-sm muted">
            Reading · Listening · Writing · Speaking — namunaviy imtihon. Natijalar könikma bahosiga kuçliroq hisobga
            olinadi.
          </p>
          {data.diagnostic && (
            <p className="text-[11px] muted">
              Diagnostika natijangiz: {data.diagnostic.labelUz} ({new Date(data.diagnostic.at).toLocaleString('uz')},
              işonç {Math.round(data.diagnostic.confidence * 100)}%)
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {data.diagnostic && (
            <Link to="/progress?retake=1" className={linkSecondary}>
              Diagnostikani qayta topşiriş
            </Link>
          )}
          <Link to="/mock-exam" className={linkPrimary}>
            Mock Examni oçiş
          </Link>
        </div>
      </Card>
        </div>

        <div className="grid gap-4 lg:sticky lg:top-5">
          <Hud />
          <TimeCard />
          <QuestCard />
          <ReviewCard />
        </div>
      </div>
    </div>
  )
}
