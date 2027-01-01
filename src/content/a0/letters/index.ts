/** Harf darslari ro'yxati. Yangi harf qo'shilsa faqat shu yerga yoziladi. */
import { A1_M2 } from '../../a1/m2'
import { A1_M3 } from '../../a1/m3'
import { A1_M4 } from '../../a1/m4'
import { A2_M2 } from '../../a2/m2'
import { findLetterAudio } from './audio'
import { letterA } from './letter-a'
import { setBcd, setFgh, setJkl, setMnp, setQrs, setTvw, setXyz } from './consonants'
import { alphabetFinal, mix1, mix2, mix3 } from './mixes'
import { blend, shCh, shortVowels, soundsFinal, th } from './sounds'
import { a0Final, mediatePrice } from './talk'
import { letterE, letterI, letterO, letterU } from './vowels'
import type { LetterItem, LetterLesson } from './types'

export { LETTER_AUDIO, findLetterAudio } from './audio'
export { LETTER_ART } from './art'
export * from './types'

export const LETTER_LESSONS: readonly LetterLesson[] = [letterA, letterE, letterI, letterO, letterU, setBcd, setFgh, mix1, setJkl, setMnp, mix2, setQrs, setTvw, setXyz, mix3, alphabetFinal, shortVowels, blend, shCh, th, soundsFinal, mediatePrice, a0Final, ...A1_M2, ...A1_M3, ...A1_M4, ...A2_M2]

export function findLetterLesson(id: string | undefined): LetterLesson | undefined {
  return LETTER_LESSONS.find((l) => l.id === id)
}

export function practiceItems(l: LetterLesson): LetterItem[] {
  return l.practice.flatMap((s) => (s.kind === 'item' ? [s.item] : []))
}

export function allLetterItems(l: LetterLesson): LetterItem[] {
  return [...practiceItems(l), ...l.test.flatMap((t) => t.items), ...l.recovery]
}

/** Yozuvning transkripsiyasi ekrandagi ko'rinishida: /æ/. */
export function ipaOf(audioId: string | undefined): string {
  const a = audioId ? findLetterAudio(audioId) : undefined
  return a ? `/${a.ipa}/` : ''
}

/** Darsda ishlatiladigan hamma yozuvlar (oldindan yuklash va eksport uchun). */
export function lessonAudioIds(l: LetterLesson): string[] {
  const items = allLetterItems(l).flatMap((i) => [i.audioId, ...i.options.map((o) => o.audioId)])
  const book = l.book.flatMap((c) => (c.kind === 'word' ? [c.wordAudioId, c.soundAudioId, c.nameAudioId] : c.kind === 'letter' ? c.letters.map((x) => x.audioId) : c.kind === 'sounds' ? c.rows.map((r) => r.audioId) : c.kind === 'goal' ? [c.audioId] : []))
  const steps = l.practice.flatMap((s) => (s.kind === 'item' ? [] : s.audioIds))
  const examples = Object.values(l.examples).flatMap((e) => e.clips.map((c) => c.audioId))
  return [...new Set([...book, ...steps, ...items, ...examples].filter((id): id is string => id !== undefined))]
}

const ITEMS = new Map(LETTER_LESSONS.flatMap((l) => allLetterItems(l).map((i) => [i.id, { item: i, lesson: l }] as const)))

export function findLetterItem(id: string): { item: LetterItem; lesson: LetterLesson } | undefined {
  return ITEMS.get(id)
}
