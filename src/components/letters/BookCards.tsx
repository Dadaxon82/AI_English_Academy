/** Elektron darslik kartalari: maqsad, harf, so'z va qisqa xulosa. */
import { LETTER_ART, LETTER_SKILLS, ipaOf, type BookCard, type LetterLesson } from '../../content/a0/letters'
import type { Clips } from '../../lib/clipPlayer'
import { ClipButton, ClipControls, ClipIconButton } from './ClipButton'
import LetterArt from './LetterArt'

const Note = ({ children }: { children: string }) => <p className="rounded-2xl border-2 bg-[var(--panel-2)] p-3.5 text-sm">{children}</p>

function GoalCard({ card, lesson, clips }: { card: Extract<BookCard, { kind: 'goal' }>; lesson: LetterLesson; clips: Clips }) {
  return (
    <>
      <p>{card.textUz}</p>
      <div className="flex flex-wrap items-center gap-3">
        <ClipButton clips={clips} id={card.audioId} label="Tinglaş" />
        <p>
          <b lang="en">{card.phraseEn}</b> <span className="muted">— {card.phraseUz}</span>
        </p>
      </div>
      <div className="rounded-2xl border-2 bg-[var(--panel-2)] p-4 grid gap-2">
        <h3 className="font-extrabold">Dars maqsadi</h3>
        <ul className="grid gap-1 list-disc pl-5 text-sm">
          {LETTER_SKILLS.map((s) => (
            <li key={s}>{lesson.goalsUz[s]}</li>
          ))}
        </ul>
        <p className="text-xs muted">Davomiyligi: {lesson.minutesUz}.</p>
      </div>
    </>
  )
}

function WordCard({ card, clips }: { card: Extract<BookCard, { kind: 'word' }>; clips: Clips }) {
  const playing = clips.statusOf(card.wordAudioId) === 'playing'
  return (
    <>
      <div className="flex flex-wrap items-center gap-4 sm:gap-6">
        <button
          type="button"
          onClick={() => clips.toggle(card.wordAudioId)}
          aria-label={`${card.imageAltUz}. Bosib, ${card.wordEn} sözini tinglang`}
          className={`rounded-3xl border-2 border-b-4 p-3 hover:bg-[var(--panel-2)] ${playing ? 'border-navy-400' : ''}`}
        >
          <LetterArt word={card.wordEn} className="size-28 sm:size-36" />
        </button>
        <div className="grid gap-1">
          <p className="text-3xl font-extrabold" lang="en">
            {card.wordEn}
          </p>
          <p className="muted">
            {ipaOf(card.wordAudioId)} · {card.wordUz}
          </p>
          <p className="text-sm muted">Rasmni bosing va sözni tinglang.</p>
        </div>
      </div>
      <p className="text-lg font-semibold">{card.textUz}</p>
      <div className="flex flex-wrap gap-2">
        <ClipButton clips={clips} id={card.wordAudioId} label={card.wordEn} />
        {card.soundAudioId && <ClipButton clips={clips} id={card.soundAudioId} label={`Tovuş ${ipaOf(card.soundAudioId)}`} />}
        <ClipButton clips={clips} id={card.nameAudioId} label={`Harf nomi ${ipaOf(card.nameAudioId)}`} />
      </div>
      <Note>{card.noteUz}</Note>
    </>
  )
}

export default function BookCardView({ card, lesson, clips }: { card: BookCard; lesson: LetterLesson; clips: Clips }) {
  return (
    <section className="grid gap-4">
      <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">{card.titleUz}</h2>
      {card.kind === 'goal' && <GoalCard card={card} lesson={lesson} clips={clips} />}
      {card.kind === 'letter' && (
        <>
          <div className="flex flex-wrap gap-2">
            {card.letters.map((x) => (
              <p key={x.upper} lang="en" className={`flex items-baseline rounded-3xl border-2 bg-[var(--panel-2)] font-semibold text-navy-700 dark:text-navy-200 ${card.letters.length > 1 ? 'gap-1.5 px-3 py-2 text-4xl sm:text-5xl' : 'gap-6 px-8 py-4 text-8xl'}`}>
                <span>{x.upper}</span>
                <span>{x.lower}</span>
              </p>
            ))}
          </div>
          <p className="text-lg font-semibold">{card.textUz}</p>
          <div className="flex flex-wrap gap-2">
            {card.letters.map((x) => (
              <ClipButton key={x.upper} clips={clips} id={x.audioId} label={card.letters.length > 1 ? `${x.upper} nomi` : 'Harf nomi'} />
            ))}
          </div>
          <Note>{card.noteUz}</Note>
        </>
      )}
      {card.kind === 'sounds' && (
        <>
          <p className="text-lg font-semibold">{card.textUz}</p>
          <ul className="grid gap-2">
            {card.rows.map((r) => (
              <li key={r.wordEn} className="flex items-center gap-3 rounded-2xl border-2 px-3 py-2">
                {r.wordEn in LETTER_ART && <LetterArt word={r.wordEn} className="size-12 shrink-0" />}
                <p className="min-w-0 flex-1">
                  <b lang="en" className="text-xl">
                    {r.wordEn}
                  </b>{' '}
                  <span className="muted">— {r.wordUz}</span>
                  <span lang="en" className="block text-sm font-semibold text-navy-700 dark:text-navy-200">
                    {r.mark}{/* Bir neça gapli xabarda transkripsiya foyda bermaydi. */}
                    {!/[.?!] /.test(r.wordEn) && <span className="muted"> {ipaOf(r.audioId)}</span>}
                  </span>
                </p>
                <ClipIconButton clips={clips} id={r.audioId} label={r.wordEn} />
              </li>
            ))}
          </ul>
          <Note>{card.noteUz}</Note>
        </>
      )}
      {card.kind === 'word' && <WordCard card={card} clips={clips} />}
      {card.kind === 'summary' && (
        <>
          <ul className="grid gap-2">
            {card.pointsUz.map((p) => (
              <li key={p} className="rounded-2xl border-2 px-4 py-3 font-semibold">
                {p}
              </li>
            ))}
          </ul>
          <Note>{card.mistakeUz}</Note>
        </>
      )}
      {card.kind !== 'summary' && <ClipControls clips={clips} ids={card.kind === 'word' ? [card.wordAudioId] : card.kind === 'letter' ? card.letters.map((x) => x.audioId) : card.kind === 'sounds' ? card.rows.map((r) => r.audioId) : [card.audioId]} />}
    </section>
  )
}

/** Darslikni mashq vaqtida qayta ochish. Testda ko'rsatilmaydi. */
export function BookPeek({ lesson, clips }: { lesson: LetterLesson; clips: Clips }) {
  return (
    <details className="rounded-2xl border-2 px-4 py-3">
      <summary className="cursor-pointer font-bold">Darslikni qayta oçiş</summary>
      <div className="mt-4 grid gap-8">
        {lesson.book.map((c) => (
          <BookCardView key={c.titleUz} card={c} lesson={lesson} clips={clips} />
        ))}
      </div>
    </details>
  )
}
