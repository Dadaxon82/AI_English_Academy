/**
 * Dars natijasi: har ko'nikma alohida. Birinchi natija keyingi savollar bilan
 * almashtirilmaydi, yetishmagan ko'nikmaga izoh, yengilroq misol va shu
 * qiyinlikdagi boshqa savol beriladi.
 */
import type { LetterLesson, LetterSkill } from '../../content/a0/letters'
import type { Clips } from '../../lib/clipPlayer'
import type { SkillResult, SkillState } from '../../lib/letterLesson'
import { chunkyGreen, chunkyPlain } from '../chunky'
import { MascotFigure } from '../Mascot'
import { Chip } from '../ui'
import { ExampleBox } from './Question'

const RESULT: Record<SkillResult, { uz: string; tone: 'ok' | 'warn' | 'bad' | 'default' }> = {
  independent: { uz: 'Mustaqil bajarildi', tone: 'ok' },
  helped: { uz: 'Yordam bilan bajarildi', tone: 'warn' },
  wrong: { uz: 'Hali bajarilmadi', tone: 'bad' },
  none: { uz: 'Dalil yetarli emas', tone: 'default' },
}

/** Ko'nikma boshqa savolda bajarilgach ham birinchi natija ko'rinib turadi. */
const FIRST: Record<Exclude<SkillResult, 'independent'>, string> = {
  helped: 'Birinçi natija: yordam bilan',
  wrong: 'Birinçi natija: xato',
  none: 'Birinçi natija: savol qoldirilgan',
}

export interface ResultViewProps {
  lesson: LetterLesson
  states: SkillState[]
  practice: { solved: number; total: number }
  clips: Clips
  onAsk: (skill: LetterSkill) => void
  onPractice: (skill: LetterSkill) => void
  onRestart: () => void
  onExit: () => void
}

export default function ResultView({ lesson, states, practice, clips, onAsk, onPractice, onRestart, onExit }: ResultViewProps) {
  const left = states.filter((s) => !s.proven)
  const done = left.length === 0
  const firstOk = states.filter((s) => s.first === 'independent').length
  return (
    <div className="grid gap-5">
      <div className="grid justify-items-center gap-3 text-center">
        <MascotFigure maxHeight="max-h-32" alt="" />
        <h2 className="text-2xl sm:text-3xl font-extrabold">{done ? 'Dars yakunlandi' : `Yana ${left.length} ta könikma qoldi`}</h2>
        <p className="muted text-sm">
          {done ? 'Törttala könikmani mustaqil körsatdingiz.' : 'Dars yakunlanişi uçun har könikmaga mustaqil töğri javob kerak.'}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-2xl border-2 p-3">
          <dt className="text-xs muted">Maşq daftari, birinçi urinişda</dt>
          <dd className="text-2xl font-extrabold tabular-nums">{`${practice.solved}/${practice.total}`}</dd>
        </div>
        <div className="rounded-2xl border-2 p-3">
          <dt className="text-xs muted">Mavzu testi, birinçi natija</dt>
          <dd className="text-2xl font-extrabold tabular-nums">{`${firstOk}/${states.length}`}</dd>
        </div>
      </dl>

      <ul className="grid gap-3">
        {states.map((s) => (
          <li key={s.skill} className="rounded-2xl border-2 p-4 grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-extrabold mr-auto">{lesson.skillsUz[s.skill]}</h3>
              {s.proven && s.first !== 'independent' ? (
                <>
                  <Chip>{FIRST[s.first]}</Chip>
                  <Chip tone="ok">Boşqa savolda bajarildi</Chip>
                </>
              ) : (
                <Chip tone={RESULT[s.first].tone}>{RESULT[s.first].uz}</Chip>
              )}
            </div>
            <div className="grid gap-2 text-sm">
              {s.proven && <p className="font-semibold">{lesson.goalsUz[s.skill]}</p>}
              <p>{s.last ? s.last.whyUz : 'Bu savol baholanmadi: yozuv tinglanmagan.'}</p>
              {!s.proven && s.last && <ExampleBox example={lesson.examples[s.skill]} clips={clips} />}
            </div>
            {!s.proven && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={chunkyGreen} onClick={() => onAsk(s.skill)}>
                  {s.last ? 'Boşqa savol' : 'Savolga javob beriş'}
                </button>
                <button type="button" className={chunkyPlain} onClick={() => onPractice(s.skill)}>
                  Maşqqa qaytiş
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={chunkyPlain} onClick={onRestart}>
          Darsni qaytadan boşlaş
        </button>
        <button type="button" className={done ? chunkyGreen : chunkyPlain} onClick={onExit}>
          Öquv yöliga qaytiş
        </button>
      </div>
      <p className="text-xs muted text-center">Natija faqat şu darsga tegişli. U daraja yoki talaffuz sertifikati emas.</p>
    </div>
  )
}
