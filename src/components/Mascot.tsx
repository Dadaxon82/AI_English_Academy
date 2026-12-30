import React, { useMemo } from 'react'
import { SpeakIcon } from './exercise/SpeakIcon'

export type MascotMood = 'greeting' | 'cheer' | 'encourage' | 'thinking' | 'proud'

export interface MascotProps {
  mood?: MascotMood
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'hero'
  className?: string
  alt?: string
}

const SIZE_MAP = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-14 h-14',
  xl: 'w-20 h-20',
  '2xl': 'w-28 h-28',
  hero: 'w-36 h-36 sm:w-44 sm:h-44',
}

/**
 * AI English Academy Bosh Qahramoni — milliy libosdagi samimiy o'zbek o'quvchi yigit.
 * Barcha sahifalarda o'quvchiga hamrohlik qiladi va motivatsiya beradi.
 */
export function MascotAvatar({
  mood = 'greeting',
  size = 'md',
  className = '',
  alt = 'AI English Academy qahramoni',
}: MascotProps) {
  const glow = useMemo(() => {
    switch (mood) {
      case 'cheer':
      case 'proud':
        return 'ring-2 ring-emerald-400 dark:ring-emerald-500 shadow-emerald-500/20'
      case 'encourage':
        return 'ring-2 ring-amber-400 dark:ring-amber-500 shadow-amber-500/20'
      case 'thinking':
        return 'ring-2 ring-sky-400 dark:ring-sky-500 shadow-sky-500/20'
      case 'greeting':
      default:
        return 'ring-1 ring-indigo-400/50 dark:ring-indigo-500/40 shadow-indigo-500/10'
    }
  }, [mood])

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl overflow-hidden bg-gradient-to-b from-indigo-50 to-indigo-100 dark:from-slate-800 dark:to-slate-900 shadow-sm ${glow} ${SIZE_MAP[size]} ${className}`}
      aria-label={alt}
    >
      <img
        src={`${import.meta.env.BASE_URL}mascot/mascot-avatar.png`}
        alt={alt}
        className="w-full h-full object-cover object-top select-none transition-transform duration-300 hover:scale-105"
        loading="lazy"
      />
    </div>
  )
}

/**
 * To'liq bo'yli qahramon tasviri (Dashboard, Onboarding va yutuqlar sahifalari uchun)
 */
export function MascotFigure({
  className = '',
  maxHeight = 'max-h-56 sm:max-h-64',
  alt = 'AI English Academy qahramoni',
}: {
  className?: string
  maxHeight?: string
  alt?: string
}) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <img
        src={`${import.meta.env.BASE_URL}mascot/mascot-full.png`}
        alt={alt}
        className={`${maxHeight} w-auto object-contain drop-shadow-md select-none transition-transform duration-500 hover:scale-102`}
      />
    </div>
  )
}

/**
 * Qahramon nutq pufagi (speech bubble) bilan birga motivatsiya xabari
 */
export function MascotSpeechBubble({
  title,
  message,
  mood = 'greeting',
  children,
  className = '',
}: {
  title?: string
  message: React.ReactNode
  mood?: MascotMood
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div className={`flex items-start gap-3.5 sm:gap-4 ${className}`}>
      <MascotAvatar mood={mood} size="lg" className="mt-0.5 shadow-md" />
      <div className="relative flex-1 rounded-2xl border p-3.5 sm:p-4 bg-[var(--panel)] text-[var(--text)] shadow-sm">
        {/* Nutq pufagi uchburchak burchagi */}
        <div
          className="absolute -left-2 top-4 w-3 h-3 rotate-45 border-l border-b bg-[var(--panel)]"
          aria-hidden="true"
        />
        {title && <h3 className="font-bold text-sm text-navy-800 dark:text-navy-200 mb-1">{title}</h3>}
        <div className="text-sm leading-relaxed">{message}</div>
        {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  )
}

/**
 * Javob natijasi: töğri bölsa qisqa izoh, xato bölsa «Mana nega» (uyaltirmasdan), misol gap audiosi bilan.
 * `xp` — çaqiruvçi hisoblagan haqiqiy son.
 */
export function MascotExerciseFeedback({
  correct,
  expected,
  whyUz,
  xp,
  example,
  bare = false,
}: {
  correct: boolean
  expected?: string
  whyUz?: string
  xp?: number
  /** Töğri inglizça gap — eşitib köriş uçun. */
  example?: string | null
  /** `true` — ramka/fonsiz (rangli pastki panel ichida ishlatiladi). */
  bare?: boolean
}) {
  const why = whyUz?.replace(/^Tanlovingiz notöğri\. /, '')
  return (
    <div
      className={`relative grid gap-1.5 text-sm animate-[var(--animate-pop)] ${bare ? '' : `aea-sheet ${correct ? 'sheet-good' : 'sheet-fix'}`}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2.5">
        <span aria-hidden className={`shrink-0 grid place-items-center size-8 rounded-full ${correct ? 'bg-[#0b6b56] text-white' : ''}`}>
          <svg width={correct ? 20 : 28} height={correct ? 20 : 28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={correct ? 3.2 : 2} strokeLinecap="round" strokeLinejoin="round">
            <path d={correct ? 'm5 12.5 4.5 4.5L19 7.5' : 'M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.5-1 1.2-1 2V18h-5v-1.5c0-.8-.4-1.5-1-2Z'} />
          </svg>
        </span>
        <strong className="flex-1 text-lg font-black">{correct ? 'Töğri!' : 'Mana nega'}</strong>
        {xp !== undefined && xp > 0 && (
          <span className="font-extrabold tabular-nums" aria-label={`Bu javob uçun ${xp} XP`}>
            +{xp} XP
          </span>
        )}
      </div>
      {!correct && expected && expected !== example && (
        <p>
          Töğri javob: <b className="font-extrabold">{expected}</b>
        </p>
      )}
      {why && <p className="font-semibold leading-normal">{why}</p>}
      {example && (
        <p className="flex items-center gap-1 font-bold">
          <SpeakIcon text={example} /> <span lang="en">{example}</span>
        </p>
      )}
    </div>
  )
}
