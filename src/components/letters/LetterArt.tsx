import { LETTER_ART } from '../../content/a0/letters/art'

/** Dars so'zining rasmi (`content/a0/letters/art.ts`). */
export default function LetterArt({ word, className = '' }: { word: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      {LETTER_ART[word]?.map((p) => (
        <path key={p.d} d={p.d} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.width} strokeLinecap="round" />
      ))}
    </svg>
  )
}
