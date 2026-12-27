/**
 * A a darsining audio reyestri: ID, fayl, transkript, talaffuz, ovoz turi,
 * manba, huquq va oflayn mavjudlik bitta joyda.
 *
 * Fayllar `node scripts/build-letter-audio.mjs` bilan yaratiladi. Fayl nomlari
 * ataylab betaraf: test paytida javobni nomidan bilib bo'lmasin.
 */
import type { LetterAudio, LetterAudioKind } from './types'

const VOICE = {
  accent: 'en-US',
  voice: 'synthetic',
  voiceLabelUz: 'Sintezlangan ovoz',
  source: 'Windows SAPI, Microsoft Zira Desktop. scripts/build-letter-audio.mjs, 2026-12-26',
  rights: 'Loyiha uçun yaratilgan. Tarqatiş huquqi va inson ovoziga almaştiriş: loyiha egasining qarori kutilmoqda',
  offlineUz: 'Android: ilova içida. Veb: dars bir marta oçilgandan keyin qurilmada saqlanadi',
} as const

const audio = (n: number, kind: LetterAudioKind, transcript: string, ipa: string, wordId: string | null = null): LetterAudio => {
  const id = `a0-p1-${String(n).padStart(2, '0')}`
  return { id, src: `audio/${id}.wav`, kind, transcript, ipa, wordId, ...VOICE }
}

export const LETTER_AUDIO: readonly LetterAudio[] = [
  audio(1, 'letter-name', 'A', 'eɪ'),
  audio(2, 'letter-name', 'B', 'biː'),
  audio(3, 'letter-name', 'E', 'iː'),
  audio(4, 'word', 'apple', 'ˈæpəl', 'apple'),
  audio(5, 'word', 'name', 'neɪm', 'name'),
  audio(6, 'word', 'ant', 'ænt', 'ant'),
  audio(7, 'word', 'hat', 'hæt', 'hat'),
  audio(8, 'word', 'cake', 'keɪk', 'cake'),
  audio(9, 'sound', 'æ', 'æ'),
  audio(10, 'sound', 'p', 'p'),
  audio(11, 'phrase', 'A, as in apple.', 'eɪ æz ɪn ˈæpəl'),
  audio(12, 'word', 'animal', 'ˈænɪməl', 'animal'),
  audio(13, 'word', 'bag', 'bæɡ', 'bag'),
  audio(14, 'word', 'table', 'ˈteɪbəl', 'table'),
  audio(15, 'word', 'actor', 'ˈæktɚ', 'actor'),
]

const BY_ID = new Map(LETTER_AUDIO.map((a) => [a.id, a]))

export function findLetterAudio(id: string | undefined): LetterAudio | undefined {
  return id === undefined ? undefined : BY_ID.get(id)
}
