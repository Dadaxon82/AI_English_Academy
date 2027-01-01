/**
 * Darslar yöli: har kun bitta manzara plitkasi, tugunlar yöl ustida.
 * Holat va qulf `buildPathLayout` dan keladi, bu yerda faqat çiziladi.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { PathLayout, PathNode, PathUnit } from '../../lib/pathMap'
import type { Skill } from '../../content/types'
import { Hero } from '../Art'
import { NODE_LABEL, uiArt, type HeroName } from '../../lib/art'
import { SCENE } from './sceneSpots'

const NODE_ART: Record<Skill | 'test', string> = {
  vocabulary: 'abc',
  grammar: 'star',
  reading: 'book',
  listening: 'ear',
  writing: 'pen',
  speaking: 'mic',
  test: 'cup',
}
/** Kun qahramonlari: öngda bittasi, pastda çapda bittasi. */
const CAST: readonly (readonly [HeroName, HeroName])[] = [
  ['boy-wave', 'lola'],
  ['bahrom', 'qoplon'],
  ['bobo', 'munira'],
  ['lola', 'traveler'],
  ['kamron', 'bobo'],
  ['traveler', 'qoplon'],
  ['teacher', 'boy-wave'],
]
const CAST_B1: typeof CAST = [['malika', 'boy-wave'], ['munira', 'traveler'], ['kamron', 'qoplon'], ['malika', 'bobo'], ['bahrom', 'lola'], ['traveler', 'malika'], ['teacher', 'boy-wave']]

const { narrow: N, wide: W } = SCENE
const at = (n: readonly [number, number], w: readonly [number, number]) =>
  ({ '--nx': `${(n[0] / N.w) * 100}%`, '--wx': `${(w[0] / W.w) * 100}%`, '--y': `${(n[1] / N.h) * 100}%` }) as CSSProperties
const spot = (i: number) => at(N.spots[i % 8]!, W.spots[i % 8]!)

export default function PathMap({
  layout,
  focus,
  grown,
  shortLesson,
  onSelect,
  onVisible,
}: {
  layout: PathLayout
  focus: PathNode | null
  /** B1 va undan yuqori: boşqa qahramonlar. */
  grown: boolean
  /** Qisqa darslar tuguni: A0 da alifbo 1-kunda, A1 da muloqot 7-kunda. */
  shortLesson?: { dayNumber: number; tagUz: string; art: string; label: string; done: boolean; onOpen: () => void }
  onSelect: (node: PathNode) => void
  onVisible: (dayId: string) => void
}) {
  const focusRef = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [closed, setClosed] = useState<PathNode | null>(null)
  const focusId = focus?.id

  // Sahifa oçilganda joriy dars ekran örtasida tursin.
  useEffect(() => {
    focusRef.current?.scrollIntoView?.({ block: 'center' })
  }, [focusId])

  useEffect(() => {
    if (!closed) return
    const t = window.setTimeout(() => setClosed(null), 4000)
    return () => window.clearTimeout(t)
  }, [closed])

  // Tepadagi kartoçka ekrandagi kunni körsatadi.
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && onVisible((e.target as HTMLElement).dataset.day!)),
      { rootMargin: '-35% 0px -64% 0px' },
    )
    root.current.querySelectorAll('[data-day]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [onVisible, layout.units.length])

  const tile = (u: PathUnit) => {
    const nodes = layout.nodes.filter((n) => n.dayId === u.dayId)
    const cast = (grown ? CAST_B1 : CAST)[(u.dayNumber - 1) % CAST.length]!
    return (
      <section key={u.dayId} data-day={u.dayId} className="path-tile" aria-label={`${u.dayNumber}-kun: ${u.titleUz}`}>
        <span aria-hidden className="path-spot pointer-events-none h-[17%]" style={at([292, 455], [470, 440])}>
          <Hero name={cast[0]} className="h-full" />
        </span>
        <span aria-hidden className="path-spot pointer-events-none h-[14%]" style={at([62, 735], [112, 745])}>
          <Hero name={cast[1]} className="h-full" />
        </span>
        {shortLesson?.dayNumber === u.dayNumber && (
          <div className="path-spot grid justify-items-center" style={at([92, 205], [150, 215])}>
            <button type="button" onClick={shortLesson.onOpen} className="path-node" aria-label={`${shortLesson.label}${shortLesson.done ? ' — yakunlangan' : ''}`}>
              <img src={uiArt(shortLesson.done ? 'node-check-gold.svg' : `node-${shortLesson.art}-gold.svg`)} alt="" className="size-16" />
            </button>
            <span aria-hidden className="path-label">{shortLesson.tagUz}</span>
          </div>
        )}
        {nodes.map((n, i) => {
          // Sandiq — testdan oldin; test oxirgi joyda.
          const place = n.isTest ? 7 : i
          const isFocus = n.id === focusId && n.status === 'current'
          const art = n.status === 'done' ? 'check-gold' : `${NODE_ART[n.skill]}-${n.status === 'current' ? 'gold' : 'grey'}`
          const label = NODE_LABEL[n.skill]
          const state = n.status === 'done' ? (n.score !== null ? `natija ${n.score}%` : 'bajarilgan') : n.status === 'locked' ? 'qulflangan' : isFocus ? 'keyingi dars' : 'oçiq'
          return (
            <div key={n.id} ref={n.id === focusId ? focusRef : undefined} className={`path-spot grid justify-items-center ${isFocus ? 'z-10' : ''}`} style={spot(place)}>
              {isFocus && (
                <span aria-hidden className="path-start">
                  Boşlaş
                </span>
              )}
              <button
                type="button"
                className={`path-node ${isFocus ? 'path-focus' : ''}`}
                aria-disabled={n.status === 'locked' || undefined}
                aria-label={`${label}: ${n.titleUz} — ${state}`}
                onClick={() => (n.status === 'locked' ? setClosed(n) : onSelect(n))}
              >
                <img src={uiArt(`node-${art}.svg`)} alt="" className={isFocus ? 'size-24' : 'size-[4.6rem]'} />
              </button>
              {n.status !== 'done' && <span aria-hidden className="path-label">{label}</span>}
              {n.status === 'done' && n.score !== null && <span aria-hidden className="path-label">{n.score}%</span>}
            </div>
          )
        })}
        {nodes.length > 1 && (
          <img src={uiArt('chest.svg')} alt="" className={`path-spot pointer-events-none w-20 ${u.status === 'done' ? '' : 'opacity-90'}`} style={spot(6)} />
        )}
      </section>
    )
  }

  return (
    <div ref={root} role="group" aria-label="Öquv yöli xaritasi" className="path-map">
      <div className="path-lead" aria-hidden />
      {layout.units.map(tile)}
      <div role="status" className="fixed inset-x-0 bottom-24 lg:bottom-6 z-30 grid justify-items-center px-3 pointer-events-none">
        {closed && (
          <p className="panel px-4 py-3 text-sm font-bold max-w-sm text-center animate-[var(--animate-slide-up)]">
            {closed.dayNumber}-kun hali yopiq. Avval {closed.dayNumber - 1}-kun testidan öting.
          </p>
        )}
      </div>
    </div>
  )
}
