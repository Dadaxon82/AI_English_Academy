/** O'quv yo'lidagi qisqa darslar kartasi (A0 da alifbo, A1 va A2 da muloqot): hech bir kunni qulflamaydi. */
import { Link } from 'react-router-dom'
import { LETTER_LESSONS, type LetterLesson } from '../../content/a0/letters'
import { useNow } from '../../lib/clock'
import { dueSkills, letterDone } from '../../lib/letterLesson'
import { useStore } from '../../lib/storeContext'
import { chunkyGreen, chunkyPlain } from '../chunky'
import { Card, Chip } from '../ui'

function Row({ lesson }: { lesson: LetterLesson }) {
  const { data } = useStore()
  const run = data.letters[lesson.id]
  const done = letterDone(data.path.passedTests, lesson.id)
  const due = dueSkills(lesson, data.srs, data.attempts, useNow()).length
  const action = due > 0 ? 'Takrorlaş' : run && run.part !== 'result' ? 'Davom ettiriş' : done || run ? 'Natijani köriş' : 'Boşlaş'
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border-2 p-3 sm:p-4">
      <span lang="en" aria-hidden className={`grid place-items-center size-14 rounded-2xl bg-navy-50 font-extrabold text-navy-700 dark:bg-navy-900/40 dark:text-navy-200 ${lesson.upper.length > 1 ? 'text-lg' : 'text-2xl'}`}>
        {lesson.upper.length > 1 ? lesson.upper : `${lesson.upper} ${lesson.lower}`}
      </span>
      <div className="min-w-36 flex-1 grid gap-1">
        <h3 className="font-extrabold">{lesson.titleUz}</h3>
        <div className="flex flex-wrap gap-1.5">
          <Chip>{lesson.minutesUz}</Chip>
          {done && <Chip tone="ok">Yakunlangan</Chip>}
          {due > 0 && <Chip tone="warn">Takrorlaş vaqti keldi</Chip>}
        </div>
      </div>
      <Link to={`/alphabet/${lesson.id}`} className={done && due === 0 ? chunkyPlain : chunkyGreen} aria-label={`${lesson.titleUz}: ${action}`}>
        {action}
      </Link>
    </li>
  )
}

const TEXT: Record<LetterLesson['level'], { title: string; body: string }> = {
  A0: { title: 'Alifbo, tovuşlar va birinçi muloqot', body: 'Harfni taniş, nomini eşitib ajratiş va qisqa sözlarni öqiş.' },
  A1: { title: 'Qisqa muloqot darslari', body: 'Tanişuv, dökon, avtobus va dorixonada gaplaşiş, yöl söraş, qisqa xabar yoziş. Yetti kunlik darslardan keyin qulay.' },
  A2: { title: 'Qisqa muloqot darslari', body: 'Ovozli xabarni tuşuniş, vaqt taklif qiliş, javob yoziş va yetkaziş. Yetti kunlik darslardan keyin qulay.' },
}

export default function LetterLessonCard({ level }: { level: LetterLesson['level'] }) {
  const lessons = LETTER_LESSONS.filter((l) => l.level === level)
  return (
    <Card as="section" className="grid gap-3">
      <div className="grid gap-1">
        <h2 className="text-lg font-extrabold">{TEXT[level].title}</h2>
        <p className="text-sm muted">{TEXT[level].body} Bu darslar tavsiya: oçiq kunlaringiz va natijalaringiz özgarmaydi.</p>
      </div>
      {[...new Set(lessons.map((l) => l.moduleUz))].map((module) => (
        <div key={module} className="grid gap-2">
          <p className="font-extrabold muted">{module}</p>
          <ul aria-label={module} className="grid gap-2">
            {lessons.filter((l) => l.moduleUz === module).map((l) => (
              <Row key={l.id} lesson={l} />
            ))}
          </ul>
        </div>
      ))}
    </Card>
  )
}
