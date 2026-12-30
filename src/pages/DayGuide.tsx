/** Kun qöllanmasi: maqsad, yangi sözlar, ibora va qoida. Matnlar darslarning özidan olinadi. */
import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Hero } from '../components/Art'
import { CHUNKY, CHUNKY_ALT } from '../components/chunky'
import { SpeakIcon } from '../components/exercise/SpeakIcon'
import { NODE_LABEL } from '../lib/art'
import { EmptyState } from '../components/ui'
import { LOADED_LEVELS, getBundle } from '../content'
import { buildPathLayout, focalNode } from '../lib/pathMap'
import { pathLevel } from '../lib/sections'
import { useStore } from '../lib/storeContext'
import { useLevelPath } from '../lib/useLevelPath'

export default function DayGuide() {
  const { dayId = '' } = useParams()
  const { data } = useStore()
  const level = LOADED_LEVELS.find((l) => getBundle(l).days.some((d) => d.id === dayId)) ?? pathLevel(data)
  const { bundle, chains, stepDone, stepScore } = useLevelPath(level)
  const nodes = useMemo(() => buildPathLayout(chains, 360, [], stepDone, stepScore).nodes.filter((n) => n.dayId === dayId), [chains, stepDone, stepScore, dayId])
  const day = bundle.days.find((d) => d.id === dayId)
  if (!day) return <EmptyState title="Kun topilmadi" action={<Link to="/dashboard" className="underline font-bold">Darslar yöliga qaytiş</Link>} />

  const ids = new Set(day.sections.flatMap((s) => s.itemIds))
  const words = bundle.vocab.filter((v) => ids.has(v.id))
  const topic = bundle.grammar.find((g) => ids.has(g.id))
  const next = nodes.some((n) => n.status === 'current') ? focalNode({ nodes, units: [], milestones: [], chests: [], width: 0, height: 0 }) : null
  const locked = nodes[0]?.status === 'locked'

  return (
    <div className="grid gap-4 w-full max-w-2xl mx-auto">
      <section className="relative overflow-hidden rounded-3xl p-5 pr-32 min-h-32 text-white border-b-4 border-[#064a3f]" style={{ background: 'linear-gradient(135deg,#0b7a68,#0a5f58)' }}>
        <p className="font-extrabold text-sm">
          {level} · {day.dayNumber}-kun
        </p>
        <h1 className="text-2xl font-black">{day.titleUz}</h1>
        <p className="font-bold text-sm">{nodes.length} ta qisqa dars</p>
        <Hero name="boy-wave" className="absolute right-3 -bottom-10 h-40" />
      </section>
      <section className="panel p-4 grid gap-1">
        <h2 className="eyebrow">{day.goalUz.startsWith('Men qila olaman') ? 'Men qila olaman' : 'Bu kunda'}</h2>
        <p className="font-bold">{day.goalUz.replace(/^Men qila olaman:\s*/, '')}</p>
      </section>
      {words.length > 0 && (
        <section className="panel p-4 grid gap-2">
          <h2 className="eyebrow">Yangi sözlar · {words.length} ta</h2>
          <ul className="grid sm:grid-cols-2 gap-x-4">
            {words.map((w) => (
              <li key={w.id} className="flex items-center gap-2 min-h-11">
                <SpeakIcon text={w.word} />
                <span>
                  <b lang="en">{w.word}</b> <span className="muted">{w.translationUz}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {topic && (
        <section className="panel p-4 grid gap-2">
          <h2 className="eyebrow">Iboralar</h2>
          {topic.examples.slice(0, 3).map((e) => (
            <div key={e.en} className="flex items-start gap-2">
              <SpeakIcon text={e.en} />
              <p>
                <b lang="en">{e.en}</b>
                <span className="block muted text-sm">{e.uz}</span>
              </p>
            </div>
          ))}
        </section>
      )}
      <div className="grid gap-3 sm:flex sm:justify-end">
        <Link to="/path" className={`${CHUNKY} btn-plain px-6 py-3`}>
          Kun bölimlari
        </Link>
        {next && (
          <Link to={next.isTest ? `/path?test=${day.id}` : `/lesson/${day.id}/${next.skill}`} className={`${CHUNKY} ${CHUNKY_ALT} px-6 py-3`}>
            Davom etiş: {NODE_LABEL[next.skill]}
          </Link>
        )}
      </div>
      {locked && <p className="muted text-sm font-bold text-center">Bu kun oldingi kun testidan keyin oçiladi.</p>}
    </div>
  )
}
