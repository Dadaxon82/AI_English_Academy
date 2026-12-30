import { speakEnglish } from '../../lib/speech'

/** Gap pufagidagi karnay — matnni brauzer TTS bilan o'qiydi (fayl yo'q). */
export function SpeakIcon({ text }: { text: string }) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  return (
    <button
      type="button"
      aria-label={`Tinglaş: ${text}`}
      title="Tinglaş"
      onClick={() => {
        speakEnglish(text)
      }}
      className="shrink-0 inline-grid place-items-center size-11 rounded-xl text-[var(--info-text)] hover:bg-[var(--info)]"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
        <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  )
}
