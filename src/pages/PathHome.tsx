/** Bosh sahifa: darslar yöli. Joriy dars bitta bosişda oçiladi. */
import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Ic } from '../components/Art'
import { Bar } from '../components/Rail'
import Hud from '../components/Hud'
import PathMap from '../components/path/PathMap'
import { letterDone, nextLetterLesson } from '../lib/letterLesson'
import { buildPathLayout, focalNode } from '../lib/pathMap'
import { currentSectionInfo, pathLevel } from '../lib/sections'
import { useStore } from '../lib/storeContext'
import { useLevelPath } from '../lib/useLevelPath'

export default function PathHome() {
  const { data } = useStore()
  const nav = useNavigate()
  const level = pathLevel(data)
  const { chains, stepDone, stepScore } = useLevelPath(level)
  const layout = useMemo(() => buildPathLayout(chains, 360, [], stepDone, stepScore), [chains, stepDone, stepScore])
  const focus = useMemo(() => focalNode(layout), [layout])
  const [seen, setSeen] = useState<string | null>(null)
  const onVisible = useCallback((id: string) => setSeen(id), [])

  const unit = layout.units.find((u) => u.dayId === (seen ?? focus?.dayId)) ?? layout.units[0]
  const section = currentSectionInfo(data)?.section
  const part = section?.days.some((d) => d.id === unit?.dayId) ? section.part : unit && unit.dayNumber > 4 ? 2 : 1
  const short = level === 'A0' || level === 'A1' || level === 'A2' ? nextLetterLesson(data.path.passedTests, level) : undefined

  return (
    <div className="relative -mx-3 sm:mx-auto w-auto sm:w-full sm:max-w-[42.5rem] sm:rounded-3xl overflow-clip">
      <h1 className="sr-only">Darslar yöli</h1>
      {/* Balandligi 0: manzara ustida suzib turadi. */}
      <div className="sticky top-0 z-20 h-0">
        <div className="grid gap-2 p-3">
          <Hud className="xl:hidden" />
          {unit && (
            <div className="panel flex items-center gap-3 px-4 py-2.5">
              <div className="flex-1 min-w-0 grid gap-1">
                <p className="eyebrow">
                  {level} · {part}-bölim · {unit.dayNumber}-kun
                </p>
                <p className="text-lg leading-tight font-extrabold truncate">{unit.titleUz}</p>
                <Bar ratio={unit.stepsDone / Math.max(1, unit.steps)} label={`${unit.stepsDone} / ${unit.steps} dars bajarilgan`} />
              </div>
              <Link to={`/day/${unit.dayId}`} className="shrink-0 inline-flex items-center gap-2 min-h-12 border-l pl-3 font-extrabold" aria-label={`Qöllanma: ${unit.titleUz}`}>
                <Ic name="book" size={30} />
                <span className="hidden sm:inline">Qöllanma</span>
              </Link>
            </div>
          )}
        </div>
      </div>
      <PathMap
        layout={layout}
        focus={focus}
        grown={level === 'B1' || level === 'B2' || level === 'C1'}
        shortLesson={
          short
            ? { ...(level === 'A0' ? { dayNumber: 1, tagUz: 'Alifbo', art: 'abc' } : { dayNumber: 7, tagUz: 'Muloqot', art: 'mic' }), label: short.titleUz, done: letterDone(data.path.passedTests, short.id), onOpen: () => nav(`/alphabet/${short.id}`) }
            : undefined
        }
        onSelect={(n) => nav(n.isTest ? `/path?test=${n.dayId}` : `/lesson/${n.dayId}/${n.skill}`)}
        onVisible={onVisible}
      />
    </div>
  )
}
