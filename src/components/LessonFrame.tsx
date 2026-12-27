/** Dars ekranining tepa qatori: chiqish, jarayon chizig'i va yuraklar. */
import type { ReactNode } from 'react'
import { useStore } from '../lib/storeContext'
import { GameIcon } from './icons'

export default function LessonFrame({
  pos,
  total,
  streak,
  onExit,
  children,
}: {
  pos: number
  total: number
  streak: number
  onExit: () => void
  children: ReactNode
}) {
  const { hearts } = useStore()
  const pct = total > 0 ? Math.min(100, (pos / total) * 100) : 0
  return (
    <div className="aea-lesson grid gap-5">
      {streak >= 3 && (
        <p className="-mb-3 text-center text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
          {streak} ta ketma-ket töğri javob
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onExit}
          aria-label="Darsdan çiqiş"
          className="shrink-0 inline-grid place-items-center w-9 h-9 rounded-xl muted hover:bg-[var(--panel-2)]"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <div
          className={`aea-step-bar flex-1 ${streak >= 3 ? 'aea-step-bar-gold' : ''}`}
          role="progressbar"
          aria-label="Dars jarayoni"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={pos}
        >
          <span style={{ width: `${pct}%` }} />
        </div>
        {hearts.enabled && (
          <span className="shrink-0 inline-flex items-center gap-1 font-extrabold tabular-nums text-[var(--heart)]" title={`Yuraklar: ${hearts.count}/${hearts.max}`}>
            <GameIcon name="heart" size={22} filled={hearts.count > 0} />
            {hearts.count}
          </span>
        )}
      </div>
      {children}
    </div>
  )
}
