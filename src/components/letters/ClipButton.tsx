/** Harf darsining tinglash tugmalari: matnli tugma, ikonkali tugma va tezlik. */
import { findLetterAudio } from '../../content/a0/letters'
import type { Clips, ClipStatus } from '../../lib/clipPlayer'
import { InfoBanner, Spinner } from '../ui'

const ACTION: Record<ClipStatus, string> = {
  idle: 'tinglaş',
  loading: 'yuklanmoqda',
  playing: 'pauza',
  paused: 'davom ettiriş',
  error: 'qayta uriniş',
}

function ClipIcon({ status }: { status: ClipStatus }) {
  if (status === 'loading') return <Spinner size={20} />
  const d = status === 'playing' ? 'M9 5v14M15 5v14' : 'M11 5 6 9H3v6h3l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12'
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  )
}

const TONE: Record<'on' | 'off', string> = {
  on: 'bg-navy-50 text-navy-800 border-navy-400 dark:bg-navy-900/40 dark:text-navy-100 dark:border-navy-500',
  off: 'bg-[var(--panel)] hover:bg-[var(--panel-2)]',
}

/** Yozuvli tugma: nomi ekranda, holati ekran o'quvchi uchun ham aytiladi. */
export function ClipButton({ clips, id, label }: { clips: Clips; id: string; label: string }) {
  const status = clips.statusOf(id)
  return (
    <button
      type="button"
      onClick={() => clips.toggle(id)}
      className={`inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-b-4 px-3.5 py-2 text-sm font-bold ${TONE[status === 'playing' ? 'on' : 'off']}`}
    >
      <ClipIcon status={status} />
      <span lang={/^[A-Za-z]+$/.test(label) ? 'en' : undefined}>{label}</span>
      <span className="sr-only">, {ACTION[status]}</span>
    </button>
  )
}

/** Variant yonidagi alohida tinglash tugmasi: bosish javobni tanlamaydi. */
export function ClipIconButton({ clips, id, label }: { clips: Clips; id: string; label: string }) {
  const status = clips.statusOf(id)
  return (
    <button
      type="button"
      onClick={() => clips.toggle(id)}
      aria-label={`${label}, ${ACTION[status]}`}
      className={`grid size-14 shrink-0 place-items-center rounded-2xl border-2 border-b-4 ${TONE[status === 'playing' ? 'on' : 'off']}`}
    >
      <ClipIcon status={status} />
    </button>
  )
}

/** Tezlik, ovoz manbasi va yozuv ochilmaganda aniq xabar. */
export function ClipControls({ clips, ids }: { clips: Clips; ids: readonly string[] }) {
  const voices = [...new Set(ids.map((id) => findLetterAudio(id)?.voiceLabelUz).filter(Boolean))]
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-pressed={clips.slow}
          onClick={() => clips.setSlow(!clips.slow)}
          className={`min-h-9 rounded-xl border-2 px-3 py-1.5 text-xs font-bold ${TONE[clips.slow ? 'on' : 'off']}`}
        >
          Sekin tinglaş
        </button>
        <span className="text-xs muted">{voices.join(', ')}</span>
      </div>
      {clips.failed && (
        <div role="alert">
          <InfoBanner tone="warn">Yozuv oçilmadi. Internetni tekşirib, tugmani qayta bosing. Bu yurak va natijaga ta’sir qilmaydi.</InfoBanner>
        </div>
      )}
    </div>
  )
}
