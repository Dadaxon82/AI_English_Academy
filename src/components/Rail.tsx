/** Kompyuterda öng ustun: holat, bugungi vaqt, topşiriqlar va takror. `TodayCards` telefonda «Bugun» sahifasida ham turadi. */
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/storeContext'
import { findExercise } from '../content'
import { unresolvedMistakes } from '../lib/mistakes'
import type { QuestKind } from '../lib/gameConfig'
import { CHUNKY, CHUNKY_ALT } from './chunky'
import { Ic } from './Art'
import { type IcName } from '../lib/art'
import Hud from './Hud'

const QUEST_IC: Record<QuestKind, IcName> = { xp: 'star', attempts: 'dumb', reviews: 'abc', perfect_lesson: 'cup', minutes: 'fire', listening: 'ear', speaking: 'chat' }
/** Vaqtli topşiriqlar soniyada saqlanadi, ekranda daqiqa körsatiladi. */
const inMinutes = (k: QuestKind) => k === 'minutes' || k === 'listening' || k === 'speaking'

export function Bar({ ratio, label }: { ratio: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100)
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function QuestCard() {
  const { quests } = useStore()
  return (
    <section className="panel p-4 grid gap-3" aria-labelledby="quests-h">
      <h2 id="quests-h" className="text-lg font-extrabold">
        Bugungi topşiriqlar
      </h2>
      {quests.map((q) => (
        <div key={q.quest.id} className="flex items-center gap-3">
          <Ic name={QUEST_IC[q.quest.kind]} size={30} />
          <div className="flex-1 min-w-0 grid gap-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-bold">{q.quest.titleUz}</span>
              <span className="muted font-bold tabular-nums">
                {inMinutes(q.quest.kind) ? `${Math.floor(q.value / 60)}/${q.target / 60}` : `${q.value}/${q.target}`}
              </span>
            </div>
            <Bar ratio={q.value / Math.max(1, q.target)} label={q.quest.titleUz} />
          </div>
        </div>
      ))}
    </section>
  )
}

export function ReviewCard() {
  const { data, dueCount } = useStore()
  const mistakes = useMemo(() => unresolvedMistakes(data.attempts, findExercise).length, [data.attempts])
  if (dueCount + mistakes === 0) return null
  return (
    <section className="panel p-4 grid gap-3" aria-labelledby="review-h">
      <div className="flex items-center gap-3">
        <Ic name="fix" size={36} />
        <div>
          <h2 id="review-h" className="font-extrabold">
            Takror kutmoqda
          </h2>
          <p className="muted text-sm font-semibold">
            {[dueCount > 0 && `${dueCount} ta söz`, mistakes > 0 && `${mistakes} ta xato`].filter(Boolean).join(', ')}
          </p>
        </div>
      </div>
      <Link to={dueCount > 0 ? '/vocabulary' : '/errors'} className={`${CHUNKY} ${CHUNKY_ALT} py-2.5`}>
        Takrorlaş
      </Link>
    </section>
  )
}

export function TimeCard() {
  const { allocation, dayProgress } = useStore()
  return (
    <section className="panel p-4 grid gap-2.5" aria-labelledby="time-h">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="time-h" className="text-lg font-extrabold">
          Bugun
        </h2>
        <span className="muted text-sm font-bold tabular-nums">
          {dayProgress.doneMin} / {allocation.total} daqiqa
        </span>
      </div>
      <Bar ratio={dayProgress.ratio} label="Bugungi öqiş vaqti" />
    </section>
  )
}

export default function Rail() {
  return (
    <aside aria-label="Bugungi holat" className="hidden xl:grid w-80 shrink-0 gap-4 content-start self-start sticky top-5">
      <Hud />
      <TimeCard />
      <QuestCard />
      <ReviewCard />
    </aside>
  )
}
