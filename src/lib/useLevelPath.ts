/** Bitta darajaning 7 kunlik zanjiri: qulf va «bajarilgan» qoidasi yagona joyda (yöl xaritasi va kunlar röyxati uçun). */
import { useMemo } from 'react'
import { findExercise, getBundle, vocabQuizExercise } from '../content'
import { CEFR_LEVELS, type CefrLevel, type VocabularyItem } from '../content/types'
import { buildChain, exerciseIdsForSection } from './lessonChain'
import { pathLevel } from './sections'
import { stepDoneChecker, stepScoreReader } from './stepProgress'
import { useStore } from './storeContext'

export function useLevelPath(level: CefrLevel) {
  const { data } = useStore()
  // Joriy darajaga nisbatan: past — oçiq (takrorlaş), yuqori — qulflangan (sakraş testi bilan oçiladi).
  const rel = Math.sign(CEFR_LEVELS.indexOf(level) - CEFR_LEVELS.indexOf(pathLevel(data)))
  const bundle = useMemo(() => getBundle(level), [level])
  const stepDone = useMemo(() => stepDoneChecker(data), [data])
  const stepScore = useMemo(() => stepScoreReader(data), [data])
  const days = bundle.days
  const completed = data.path.completedDays

  const currentIdx = useMemo(() => {
    if (rel > 0) return -1
    if (rel === 0) {
      const i = days.findIndex((d) => d.id === data.path.currentDayId)
      if (i >= 0) return i
    }
    const open = days.findIndex((d) => !completed.includes(d.id))
    return open >= 0 ? open : days.length - 1
  }, [days, data.path.currentDayId, completed, rel])

  const chains = useMemo(
    () =>
      days.map((day, i) =>
        buildChain(
          day,
          Object.fromEntries(
            day.sections.map((s) => [
              s.skill,
              exerciseIdsForSection(s, {
                vocabQuizIds: (ids) =>
                  ids
                    .map((id) => bundle.vocab.find((v) => v.id === id))
                    .filter((v): v is VocabularyItem => v !== undefined)
                    .map((v) => vocabQuizExercise(v).id),
                grammarExercises: (id) => bundle.grammar.find((g) => g.id === id)?.exercises ?? [],
                readingExercises: (id) => bundle.reading.find((r) => r.id === id)?.exercises ?? [],
                listeningExercises: (id) => bundle.listening.find((l) => l.id === id)?.exercises ?? [],
                findExercise,
              }),
            ]),
          ),
          i,
          rel < 0 ? !completed.includes(day.id) : day.id === (days[currentIdx]?.id ?? ''),
          completed.includes(day.id),
        ),
      ),
    [days, completed, currentIdx, bundle, rel],
  )

  return { bundle, days, completed, currentIdx, chains, stepDone, stepScore }
}
