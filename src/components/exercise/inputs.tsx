/** Asosiy javob kiritish (variantlar, matn, TFNG, ko'p tanlov). */
import type { Exercise } from '../../content/types'
import { inputCls } from '../ui'
import { choicesOf, count, toggleIndex } from './helpers'
import { cardCls, optTone, tileCls } from './styles'
import { CategorizeInput, DropdownInput, SequenceInput } from './structuredInputs'
import { AudioMatchingInput, MatchingInput, TileBuilder, TranslationInput } from './tileInputs'
import { ListeningChoiceInput, ListeningFillInput, ListeningSelectInput } from './audioInputs'
export function NumBadge({ n }: { n: number }) {
  return (
    <span aria-hidden className="shrink-0 inline-grid place-items-center w-7 h-7 rounded-lg border-2 border-current/60 text-xs font-extrabold">
      {n}
    </span>
  )
}

/** Tekşirilgandan keyin variant çetidagi belgi; ekran öquvçiga ham aytiladi (faqat rang emas). */
export function OptMark({ on, right, locked }: { on: boolean; right: boolean; locked: boolean }) {
  if (!locked || (!right && !on)) return <span className="w-7 shrink-0" aria-hidden />
  return (
    <span className={`shrink-0 inline-grid place-items-center size-7 rounded-full text-white ${right ? 'bg-[#0b6b56]' : 'bg-[#b3261e]'}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={right ? 'm5 12.5 4.5 4.5L19 7.5' : 'M7 7l10 10M17 7 7 17'} />
      </svg>
      <span className="sr-only">{right ? 'töğri javob' : 'siz tanlagan'}</span>
    </span>
  )
}

// --------------------------- Javob kiritish ---------------------------

export function AnswerInput({
  exercise,
  answer,
  onChange,
  locked,
  icons,
}: {
  exercise: Exercise
  answer: unknown
  onChange: (v: unknown) => void
  locked: boolean
  icons?: string[]
}) {
  switch (exercise.kind) {
    case 'multiple-choice':
    case 'true-false-notgiven': {
      const opts = choicesOf(exercise)
      const chosen = answer
      if (icons && icons.length === opts.length) {
        return (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3" role="radiogroup" aria-label="Javob variantlari">
            {opts.map((o, i) => {
              const on = chosen === o.value
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={locked}
                  onClick={() => onChange(o.value)}
                  className={`aea-choice opt opt-pic flex flex-col rounded-2xl p-2.5 sm:p-3 ${optTone(on, o.right, locked)}`}
                >
                  <span aria-hidden className="grid place-items-center h-20 sm:h-28 text-5xl sm:text-7xl select-none">
                    {icons[o.index]}
                  </span>
                  <span className="flex items-center justify-between gap-1 pt-2">
                    <span className="text-sm sm:text-base font-semibold break-words text-left">{o.label}</span>
                    <NumBadge n={i + 1} />
                  </span>
                </button>
              )
            })}
          </div>
        )
      }
      return (
        <div className="grid gap-2.5" role="radiogroup" aria-label="Javob variantlari">
          {opts.map((o, i) => {
            const on = chosen === o.value
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={locked}
                onClick={() => onChange(o.value)}
                className={`${cardCls} ${optTone(on, o.right, locked)}`}
              >
                <NumBadge n={i + 1} />
                <span className="flex-1 text-center">{o.label}</span>
                <OptMark on={on} right={o.right} locked={locked} />
              </button>
            )
          })}
        </div>
      )
    }
    case 'gap-fill': {
      const arr = Array.isArray(answer) ? (answer as string[]) : exercise.answers.map(() => '')
      const parts = exercise.text.split('___')
      return (
        <div className="grid gap-4">
          <p className="text-base sm:text-lg leading-[2.6rem] font-medium">
            {parts.map((p, i) => (
              <span key={i}>
                {p}
                {i < parts.length - 1 && (
                  <input
                    className="inline-block w-28 mx-1 px-2 py-0.5 text-center font-bold bg-transparent border-0 border-b-2 border-[var(--border)] focus:border-[var(--accent)] outline-none"
                    value={arr[i] ?? ''}
                    disabled={locked}
                    aria-label={`${i + 1}-böşliq`}
                    onChange={(e) => {
                      const next = [...arr]
                      next[i] = e.target.value
                      onChange(next)
                    }}
                    placeholder="…"
                  />
                )}
              </span>
            ))}
          </p>
          {exercise.wordBank && (
            <div className="flex flex-wrap justify-center gap-2">
              {exercise.wordBank.map((w, bi) => {
                const used = count(arr, w) > count(exercise.wordBank!.slice(0, bi), w)
                return (
                  <button
                    key={`${w}-${bi}`}
                    type="button"
                    disabled={locked || used || arr.every((x) => String(x).trim() !== '')}
                    // Tugma ENG BIRINCHI BO'SH bo'shliqqa yozadi.
                    onClick={() => {
                      const next = [...arr]
                      const slot = next.findIndex((x) => String(x).trim() === '')
                      if (slot === -1) return
                      next[slot] = w
                      onChange(next)
                    }}
                    className={`${tileCls} ${used ? 'opacity-40' : ''}`}
                  >
                    {w}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )
    }
    case 'matching':
      return <MatchingInput exercise={exercise} answer={answer} onChange={onChange} locked={locked} />
    case 'audio-matching':
      return <AudioMatchingInput exercise={exercise} answer={answer} onChange={onChange} locked={locked} />
    case 'listening-select':
      return <ListeningSelectInput exercise={exercise} answer={answer} onChange={onChange} locked={locked} />
    case 'listening-fill':
      return <ListeningFillInput exercise={exercise} answer={answer} onChange={onChange} locked={locked} />
    case 'listening-choice':
      return <ListeningChoiceInput exercise={exercise} answer={answer} onChange={onChange} locked={locked} />
    case 'word-order':
      return (
        <TileBuilder
          bank={exercise.bank}
          chosen={Array.isArray(answer) ? (answer as string[]) : []}
          onChange={onChange}
          locked={locked}
          note={exercise.noteUz}
        />
      )
    case 'translation':
      return <TranslationInput exercise={exercise} answer={answer} onChange={onChange} locked={locked} />
    case 'multi-select': {
      const chosen = Array.isArray(answer) ? (answer as number[]) : []
      return (
        <div className="grid gap-2.5" role="group" aria-label="Javob variantlari (bir neçtasi)">
          <p className="text-xs font-bold muted text-center">Barça töğri javoblarni belgilang — bittadan köp böladi.</p>
          {choicesOf(exercise).map((o, i) => {
            const on = chosen.includes(o.index)
            return (
              <button
                key={i}
                type="button"
                role="checkbox"
                aria-checked={on}
                disabled={locked}
                onClick={() => onChange(toggleIndex(chosen, o.index))}
                className={`${cardCls} ${optTone(on, o.right, locked)}`}
              >
                <span
                  aria-hidden
                  className={`shrink-0 inline-grid place-items-center w-7 h-7 rounded-lg border-2 border-current/60 text-sm font-extrabold`}
                >
                  {on ? '✓' : i + 1}
                </span>
                <span className="flex-1 text-center">{o.label}</span>
                <OptMark on={on} right={o.right} locked={locked} />
              </button>
            )
          })}
        </div>
      )
    }
    case 'dropdown-cloze':
      return <DropdownInput exercise={exercise} answer={answer} onChange={onChange} locked={locked} />
    case 'sequence':
      return <SequenceInput exercise={exercise} answer={answer} onChange={onChange} locked={locked} />
    case 'categorize':
      return <CategorizeInput exercise={exercise} answer={answer} onChange={onChange} locked={locked} />
    case 'short-answer':
      return (
        <div className="grid gap-2">
          <input
            className={`${inputCls} text-base rounded-2xl border-2 py-3`}
            value={Array.isArray(answer) ? String(answer[0] ?? '') : String(answer ?? '')}
            disabled={locked}
            aria-label="Qisqa javob"
            autoComplete="off"
            spellCheck={false}
            placeholder={exercise.maxWords ? `Javob (${exercise.maxWords} sözgaça)…` : 'Javobingiz…'}
            onChange={(e) => onChange([e.target.value])}
          />
        </div>
      )
  }
}

/** Ro'yxatdagi indeksni qo'shish/olib tashlash (multi-select). */
