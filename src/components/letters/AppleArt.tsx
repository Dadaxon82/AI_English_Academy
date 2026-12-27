/** Olma rasmi — loyiha uchun chizilgan original vektor (Androidda `ic_letter_apple.xml`). */
export default function AppleArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <path d="M60 36C48 24 20 28 20 60c0 26 18 48 30 48 5 0 7-3 10-3s5 3 10 3c12 0 30-22 30-48 0-32-28-36-40-24Z" fill="#dc2626" />
      <path d="M34 48c-6 6-7 18-4 27" fill="none" stroke="#fecaca" strokeWidth="6" strokeLinecap="round" />
      <path d="M60 38c-1-10 2-18 9-25" fill="none" stroke="#78350f" strokeWidth="6" strokeLinecap="round" />
      <path d="M68 25c6-12 20-14 28-11-2 10-14 18-28 11Z" fill="#16a34a" />
    </svg>
  )
}
