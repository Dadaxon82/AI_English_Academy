/**
 * «Kafeda buyurtma beriş» suhbati 3D sahnada. Dars mantiği — odatdagi `LessonPlayer`
 * (XP, yuraklar, Xatolar daftari öşaniki); bu komponent sahnani darsga boğlaydi:
 * savol oçilsa ofitsiant gapiradi, töğri javobda bola replikani aytadi va buyurtma keladi.
 * Sahna oçilmasa ham dars odatdagidek işlayveradi.
 */
import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { cafeItems, CAFE_SERVES, type CafeItemId } from '../../content/cafeScene'
import { filledLine } from '../../content/dialogues'
import type { Dialogue } from '../../content/types'
import type { LessonStep } from '../../lib/lessons'
import { speakDialogue, speakEnglish, speechText, ttsSupported } from '../../lib/speech'
import { useStore } from '../../lib/storeContext'
import { webglSupported } from '../../lib/world3d'
import type { LessonPlayerProps } from '../LessonPlayer'
import { Button } from '../ui'
import type { CafeStage } from './cafeStage'
import { QUALITIES, initialQuality, lowerQuality, saveQuality, savedQuality, type Quality } from './quality'
import { visemes } from './visemes'

const RATE = 0.88

export interface CafePlayerProps extends Pick<LessonPlayerProps, 'onStep' | 'onAnswer'> {
  d: Dialogue
  onClose: () => void
  ruleExtra?: ReactNode
}

export default function CafeLesson({
  d,
  onClose,
  Player,
  real = false,
}: Pick<CafePlayerProps, 'd' | 'onClose'> & {
  /** Fotorealistik qahramonlar sinovi. */
  real?: boolean
  Player: ComponentType<CafePlayerProps>
}) {
  const { data } = useStore()
  const [items] = useState(cafeItems)
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<CafeStage | null>(null)
  const [webgl] = useState(webglSupported)
  const [pct, setPct] = useState(0)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>(webgl ? 'loading' : 'failed')
  const [quality, setQuality] = useState<Quality>(initialQuality)
  const [auto, setAuto] = useState(() => savedQuality() === null)
  const [menu, setMenu] = useState(false)
  const [fps, setFps] = useState<number | null>(null)
  const [picked, setPicked] = useState<CafeItemId | null>(null)
  const [found, setFound] = useState<ReadonlySet<CafeItemId>>(() => new Set())
  const [caption, setCaption] = useState<number | null>(null)
  const stopTalk = useRef<() => void>(() => {})
  const slow = useRef(0)
  const root = useRef<HTMLDivElement>(null)
  const lesson = useRef<HTMLDivElement>(null)
  const opened = useRef<string | null>(null)

  const still = !data.settings.motionEnabled || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  const pick = useCallback((id: CafeItemId | null) => {
    setPicked(id)
    stage.current?.focus(id)
    if (!id) return
    stopTalk.current()
    setFound((f) => new Set(f).add(id))
    speakEnglish(items.find((x) => x.id === id)!.word, { rate: 0.8 })
  }, [items])

  /** Qatorlarni ketma-ket aytadi. Ovoz bölmasa ham lab harakati va matn vaqt böyiça yuradi. */
  const say = useCallback(
    (lines: readonly number[]) => {
      stopTalk.current()
      setPicked(null)
      stage.current?.focus(null)
      let dead = false
      let timers: number[] = []
      let stopVoice = () => {}
      const clear = () => {
        timers.forEach((t) => window.clearTimeout(t))
        timers = []
      }
      const run = (k: number) => {
        const i = lines[k]
        if (dead) return
        clear()
        if (i === undefined) {
          stage.current?.hush()
          timers.push(window.setTimeout(() => setCaption(null), 1600))
          return
        }
        const line = d.lines[i]!
        const text = speechText(filledLine(line))
        const who = line.speaker === 'a' ? 'waiter' : 'boy'
        const silentMs = (visemes(text).duration / RATE) * 1000
        setCaption(i)
        let begun = false
        let over = false
        const begin = () => {
          if (begun || dead) return
          begun = true
          stage.current?.talk(who, text, RATE)
        }
        const finish = () => {
          if (over || dead) return
          over = true
          stage.current?.hush()
          clear()
          timers.push(window.setTimeout(() => run(k + 1), 350))
        }
        const silent = () => {
          begin()
          timers.push(window.setTimeout(finish, silentMs + 500))
        }
        if (!ttsSupported()) return silent()
        const at = Date.now()
        stopVoice = speakDialogue([{ speaker: null, text, pitch: who === 'waiter' ? 0.85 : 1.3 }], {
          rate: RATE,
          onLine: begin,
          onWord: (_, c) => stage.current?.word(c),
          // Ovoz darhol «tugasa» (qurilmada inglizça ovoz yöq) — matn öqişga ulgursin.
          onEnd: () => (Date.now() - at < silentMs * 0.4 ? silent() : finish()),
        })
        timers.push(window.setTimeout(begin, 1200), window.setTimeout(finish, silentMs * 2 + 3000))
      }
      stopTalk.current = () => {
        dead = true
        clear()
        stopVoice()
        stage.current?.hush()
        setCaption(null)
      }
      run(0)
    },
    [d],
  )

  // Sahna: bir marta yaratiladi, sahifadan çiqilganda töliq böşatiladi
  const start = useRef(quality)
  useEffect(() => {
    const box = host.current
    if (!webgl || !box) return
    // Har safar yangi canvas: böşatilganda WebGL konteksti ham yopiladi, eskisini qayta işlatib bölmaydi.
    const el = document.createElement('canvas')
    el.className = 'block h-full w-full touch-pan-y'
    box.append(el)
    root.current?.scrollIntoView({ block: 'start' })
    const ac = new AbortController()
    void import('./cafeStage')
      .then((m) => m.createCafeStage(el, import.meta.env.BASE_URL, start.current, { onPick: pick, onProgress: setPct, onFps: setFps }, ac.signal, real))
      .then((s) => {
        if (ac.signal.aborted) return s.dispose()
        stage.current = s
        setState('ready')
        s.greet()
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted) return
        console.warn('3D sahna oçilmadi', e)
        setState('failed')
      })
    const ro = new ResizeObserver(() => stage.current?.resize())
    ro.observe(el)
    return () => {
      ac.abort()
      ro.disconnect()
      stopTalk.current()
      stage.current?.dispose()
      stage.current = null
      el.remove()
    }
  }, [webgl, pick, real])

  useEffect(() => stage.current?.setQuality(quality), [quality, state])
  useEffect(() => stage.current?.setStill(still), [still, state])

  // Avtomatik rejim: 3 soniya ketma-ket sekin bölsa — bir pog'ona yengillaşadi
  useEffect(() => {
    if (fps === null || !auto) return
    slow.current = fps < 24 ? slow.current + 1 : 0
    const next = lowerQuality(quality)
    if (slow.current >= 3 && next) {
      slow.current = 0
      setQuality(next)
    }
  }, [fps, auto, quality])

  const markers = useRef(new Map<CafeItemId, HTMLElement>())
  useEffect(() => stage.current?.setMarkers(markers.current), [state])

  const onStep = useCallback(
    (step: LessonStep) => {
      stopTalk.current()
      // Yangi qadam sahna ostidan boşlanadi (telefonda sahna yuqorida qotib turadi)
      if (opened.current && opened.current !== step.id) lesson.current?.scrollIntoView({ block: 'start' })
      opened.current = step.id
      const i = lineOf(d, step.id)
      if (i !== null && i > 0) say([i - 1])
    },
    [d, say],
  )
  const onAnswer = useCallback(
    (step: LessonStep, correct: boolean) => {
      const i = lineOf(d, step.id)
      if (i === null) return
      stage.current?.react(correct)
      if (!correct) return stopTalk.current()
      const item = CAFE_SERVES[i]
      if (item) stage.current?.serve(item)
      // Oxirgi buyurtmadan keyin ofitsiant suhbatni yakunlaydi (savoli yöq replika).
      say(i + 2 === d.lines.length ? [i, i + 1] : [i])
    },
    [d, say],
  )

  const item = items.find((x) => x.id === picked)
  const line = caption === null ? null : d.lines[caption]!

  return (
    <div ref={root} className="grid scroll-mt-20 content-start gap-4 overflow-x-clip lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
      <section aria-label="3D sahna: kafe" className="contents lg:sticky lg:top-20 lg:grid lg:gap-2">
        <div className="sticky top-14 z-20 h-[max(34vh,250px)] overflow-hidden rounded-2xl border bg-[#d9c9ae] lg:relative lg:top-0 lg:aspect-[10/9] lg:h-auto lg:max-h-[72vh]">
          {webgl && <div ref={host} className="h-full w-full" aria-hidden />}
          {state === 'loading' && (
            <div className="absolute inset-0 grid place-content-center gap-2 bg-[#d9c9ae] text-center text-slate-900" role="status">
              <p className="text-sm font-bold">Kafe tayyorlanmoqda… {pct}%</p>
              <div className="mx-auto h-2 w-48 overflow-hidden rounded-full bg-black/15">
                <div className="h-full rounded-full bg-[var(--btn-go)] transition-[width]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}
          {state === 'failed' && (
            <p className="absolute inset-0 grid place-content-center p-6 text-center text-sm text-slate-900">
              3D sahna oçilmadi (internet yoki grafika drayveri). Dars 3D’siz ham töliq işlaydi — davom etavering.
            </p>
          )}
          {state === 'ready' && (
            <>
              <div aria-hidden className={`pointer-events-none absolute inset-0 ${caption !== null || picked ? 'opacity-40' : ''}`}>
                {items.map((x) => (
                  <span
                    key={x.id}
                    ref={(el) => {
                      if (el) markers.current.set(x.id, el)
                      else markers.current.delete(x.id)
                    }}
                    style={{ display: 'none' }}
                    className={`absolute left-0 top-0 h-3 w-3 rounded-full border-2 border-white shadow-md ${found.has(x.id) ? 'bg-emerald-500' : 'bg-sky-500'}`}
                  />
                ))}
              </div>

              <div className="absolute right-2 top-2 grid justify-items-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setMenu((v) => !v)}
                  aria-expanded={menu}
                  className="rounded-full bg-black/55 px-3 py-2 text-xs font-bold text-white backdrop-blur hover:bg-black/70"
                >
                  Grafika: {QUALITIES.find((x) => x.id === quality)!.uz}
                </button>
                {menu && (
                  <div className="grid gap-1 rounded-2xl bg-black/70 p-2 text-white backdrop-blur" role="group" aria-label="Grafika rejimi">
                    {[{ id: null, uz: 'Avtomatik' }, ...QUALITIES].map((x) => {
                      const on = x.id === null ? auto : !auto && x.id === quality
                      return (
                        <button
                          key={x.uz}
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            saveQuality(x.id)
                            setAuto(x.id === null)
                            setQuality(x.id ?? initialQuality())
                          }}
                          className={`rounded-xl px-3 py-2 text-left text-xs font-bold ${on ? 'bg-white text-slate-900' : 'hover:bg-white/15'}`}
                        >
                          {x.uz}
                        </button>
                      )
                    })}
                    {fps !== null && <p className="px-3 py-1 text-[11px] tabular-nums">Tezlik: {fps} kadr/s</p>}
                  </div>
                )}
              </div>

              {line && (
                <div className="pointer-events-none absolute inset-x-2 bottom-2 grid justify-items-center" aria-live="polite">
                  <p className="max-w-lg rounded-2xl bg-black/65 px-4 py-2 text-center text-white backdrop-blur">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-amber-200">{d.roles[line.speaker]}</span>
                    <span lang="en" className="text-sm font-semibold sm:text-base">{filledLine(line)}</span>
                  </p>
                </div>
              )}

              {item && (
                <div className="absolute inset-x-2 bottom-2 rounded-2xl bg-white/95 p-3 text-slate-900 shadow-lg sm:left-3 sm:right-auto sm:w-80" role="status">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0">
                      <b lang="en" className="text-lg font-extrabold">{item.word}</b> <span className="text-xs text-slate-600">{item.ipa}</span>
                      <span className="block text-sm font-semibold text-emerald-800">{item.uz}</span>
                    </p>
                    <span className="flex shrink-0 gap-1">
                      {ttsSupported() && (
                        <button
                          type="button"
                          onClick={() => speakEnglish(`${item.word}. ${item.exampleEn}`, { rate: 0.85 })}
                          aria-label={`Tinglaş: ${item.word}`}
                          className="grid h-10 w-10 place-items-center rounded-xl bg-sky-100 text-sky-800 hover:bg-sky-200"
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                            <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                            <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" />
                          </svg>
                        </button>
                      )}
                      <button type="button" onClick={() => pick(null)} aria-label="Yopiş" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-slate-100">
                        ✕
                      </button>
                    </span>
                  </div>
                  <p lang="en" className="mt-1 text-sm">{item.explanationEn}</p>
                  <p className="mt-1 text-xs text-slate-600">
                    <span lang="en" className="font-semibold">{item.exampleEn}</span> {item.exampleUz}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
        {state === 'ready' && (
          <div className="grid gap-1.5">
            <p className="text-xs muted">
              Buyumni bosing: inglizça nomi va talaffuzi çiqadi. Topilgan sözlar: <b className="tabular-nums">{found.size}/{items.length}</b>
            </p>
            {/* Sahnaning klaviatura va ekran öquvçisi uçun muqobili */}
            <ul className="flex flex-wrap gap-1.5" aria-label="Sahnadagi buyumlar">
              {items.map((x) => (
                <li key={x.id}>
                  <button
                    type="button"
                    lang="en"
                    aria-pressed={picked === x.id}
                    onClick={() => pick(picked === x.id ? null : x.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                      found.has(x.id)
                        ? 'bg-emerald-100 text-emerald-950 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700'
                        : 'bg-[var(--panel)] hover:bg-[var(--panel-2)]'
                    }`}
                  >
                    {x.word}
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-[11px] muted">Ovoz: qurilmangizning nutq sintezi. 3D qahramonlar: MakeHuman (CC0) asosida{real && ', yuz va kiyim teksturasi loyiha egasi bergan rasmdan'}.</p>
          </div>
        )}
      </section>

      <div ref={lesson} className="scroll-mt-[calc(4rem+max(34vh,250px))] lg:scroll-mt-20">
        <Player
          d={d}
          onClose={onClose}
          onStep={onStep}
          onAnswer={onAnswer}
          ruleExtra={
            state === 'ready' && (
              <Button size="sm" variant="secondary" onClick={() => say(d.lines.map((_, i) => i))}>
                Töliq suhbatni sahnada köriş
              </Button>
            )
          }
        />
      </div>
    </div>
  )
}

/** `dlg-<suhbat>-<qator>` → qator raqami; boşqa qadamlarda (izoh, video short) — null. */
function lineOf(d: Dialogue, id: string): number | null {
  const m = /^dlg-(.+)-(\d+)$/.exec(id)
  return m && m[1] === d.id ? Number(m[2]) : null
}
