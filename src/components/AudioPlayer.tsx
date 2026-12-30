/**
 * Dars yozuvi uchun yagona pleyer: Tinglash, dars, Mock imtihon va gapirish.
 * Holatlar: tayyor, yuklanmoqda, ochilmadi. Yozuv ochilmasa — qayta yuklash va
 * (matn berilgan bo'lsa) matn bilan davom etish.
 */
import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { prefOn } from '../lib/prefs'
import { Button, InfoBanner } from './ui'

function clock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function AudioPlayer({
  src,
  title,
  durationSec = 0,
  onFirstListen,
  text,
  onText,
}: {
  src: string
  title: string
  durationSec?: number
  onFirstListen?: () => void
  /** Yozuv ochilmaganda ko'rsatiladigan suhbat matni. */
  text?: ReactNode
  onText?: () => void
}) {
  const ref = useRef<HTMLAudioElement>(null)
  const played = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [failed, setFailed] = useState(false)
  const [withText, setWithText] = useState(() => prefOn('captions'))
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(durationSec)
  const [slow, setSlow] = useState(() => prefOn('slow'))

  const play = (reload = false) => {
    const el = ref.current
    if (!el) return
    if (reload) el.load()
    el.playbackRate = slow ? 0.75 : 1
    setFailed(false)
    setWaiting(true)
    // Yangi `load()` oldingi `play()` ni bekor qiladi (AbortError) — bu xato emas.
    Promise.resolve(el.play()).catch((e: unknown) => {
      setWaiting(false)
      if (!(e instanceof DOMException && e.name === 'AbortError')) setFailed(true)
    })
  }

  return (
    <div className="grid gap-2.5 w-full">
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => {
          setWaiting(false)
          setPlaying(true)
          if (!played.current) onFirstListen?.()
          played.current = true
        }}
        onPause={() => setPlaying(false)}
        onError={() => {
          setWaiting(false)
          setPlaying(false)
          setFailed(true)
        }}
      />
      <div role="group" aria-label={`Audio: ${title}`} className="row">
        <button
          type="button"
          onClick={() => (failed ? play(true) : playing ? ref.current?.pause() : play())}
          aria-label={failed ? 'Qayta yuklaş' : playing ? 'Töxtatiş' : 'Tinglaş'}
          className={`btn3d ${failed ? 'btn-amber' : 'btn-blue'} grid place-items-center size-14 shrink-0 !rounded-full`}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden className={waiting && !failed ? 'animate-spin' : ''}>
            {failed || waiting ? (
              <path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" />
            ) : playing ? (
              <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
            ) : (
              <path d="M8 5v14l11-7z" />
            )}
          </svg>
        </button>
        <div className="flex-1 min-w-0 grid">
          <input
            type="range"
            min={0}
            max={Math.max(1, duration)}
            step={0.1}
            value={Math.min(time, Math.max(1, duration))}
            aria-label="Audio joylaşuvi"
            aria-valuetext={`${clock(time)} / ${clock(duration)}`}
            disabled={failed}
            onChange={(e) => {
              const t = Number(e.target.value)
              if (ref.current) ref.current.currentTime = t
              setTime(t)
            }}
            className="scrub w-full h-7"
            style={{ '--at': `${duration > 0 ? Math.min(100, (time / duration) * 100) : 0}%` } as CSSProperties}
          />
          <span className="flex justify-between text-xs font-bold muted tabular-nums">
            <span>{clock(time)}</span>
            <span>{clock(duration)}</span>
          </span>
        </div>
        <button
          type="button"
          aria-pressed={slow}
          onClick={() => {
            if (ref.current) ref.current.playbackRate = slow ? 1 : 0.75
            setSlow(!slow)
          }}
          className={`min-h-11 px-2.5 rounded-xl border text-sm font-extrabold ${slow ? 'bg-[var(--teal-soft)] border-[var(--teal-line)] text-[var(--teal)]' : 'border-transparent text-[var(--info-text)]'}`}
        >
          Sekin
        </button>
      </div>
      {failed && (
        <InfoBanner tone="warn">
          <div role="status" className="grid gap-2 justify-items-start">
            <p>
              <b>Yozuv oçilmadi.</b> Internetni tekşirib, qayta yuklang{text || onText ? ' yoki suhbatni matndan öqing.' : '.'}
            </p>
            {(text || onText) && !withText && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setWithText(true)
                  onText?.()
                }}
              >
                Matn bilan davom etiş
              </Button>
            )}
          </div>
        </InfoBanner>
      )}
      {withText && text}
    </div>
  )
}
