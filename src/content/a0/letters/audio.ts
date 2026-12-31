/**
 * Harf darslarining audio reyestri: ID, fayl, transkript, talaffuz, ovoz turi,
 * manba, huquq va oflayn mavjudlik bitta joyda.
 *
 * Fayllarni GitHub'dagi «Harf audiosi» ishi yaratadi (`scripts/letter_audio.py`):
 * u yetishmagan faylni `ipa` bo'yicha o'qiydi. Yozuvni qayta yaratish uchun faylni
 * o'chirib yuborish kifoya. Fayl nomlari ataylab betaraf: test paytida javobni
 * nomidan bilib bo'lmasin. `-k` — Kokoro ovozi; eski nomlar oflayn keshda
 * boshqa ovoz bilan qolgani uchun qayta ishlatilmaydi.
 */
import type { LetterAudio, LetterAudioKind } from './types'

const VOICE = {
  accent: 'en-US',
  voice: 'synthetic',
  voiceLabelUz: 'Sintezlangan ovoz',
  source: 'Kokoro-82M (hexgrad), ovoz: af_bella. scripts/letter_audio.py, 2026-12-31',
  rights: 'Loyiha uçun yaratilgan. Model litsenziyasi: Apache 2.0. Til mutaxassisi körigi: kutilmoqda',
  offlineUz: 'Android: ilova içida. Veb: dars bir marta oçilgandan keyin qurilmada saqlanadi',
} as const

const audio = (n: number, kind: LetterAudioKind, transcript: string, ipa: string, wordId: string | null = null): LetterAudio => {
  const id = `a0-p1-${String(n).padStart(2, '0')}`
  return { id, src: `audio/${id}-k.wav`, kind, transcript, ipa, wordId, ...VOICE }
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
  // Unli harflar nomi va tovushi: hamma harf darslarida umumiy.
  audio(16, 'letter-name', 'I', 'aɪ'),
  audio(17, 'letter-name', 'O', 'oʊ'),
  audio(18, 'letter-name', 'U', 'juː'),
  audio(19, 'sound', 'ɛ', 'ɛ'),
  audio(20, 'sound', 'ɪ', 'ɪ'),
  audio(21, 'sound', 'ɑ', 'ɑ'),
  audio(22, 'sound', 'ʌ', 'ʌ'),
  // E e darsi
  audio(23, 'word', 'egg', 'ɛɡ', 'egg'),
  audio(24, 'word', 'he', 'hiː', 'he'),
  audio(25, 'word', 'elbow', 'ˈɛlboʊ', 'elbow'),
  audio(26, 'word', 'exit', 'ˈɛɡzɪt', 'exit'),
  audio(27, 'word', 'elephant', 'ˈɛləfənt', 'elephant'),
  audio(28, 'word', 'me', 'miː', 'me'),
  audio(29, 'word', 'bed', 'bɛd', 'bed'),
  audio(30, 'word', 'we', 'wiː', 'we'),
  audio(31, 'word', 'pen', 'pɛn', 'pen'),
  audio(32, 'phrase', 'E, as in egg.', 'iː æz ɪn ɛɡ'),
  // I i darsi
  audio(33, 'word', 'insect', 'ˈɪnsɛkt', 'insect'),
  audio(34, 'word', 'five', 'faɪv', 'five'),
  audio(35, 'word', 'internet', 'ˈɪntɚnɛt', 'internet'),
  audio(36, 'word', 'ink', 'ɪŋk', 'ink'),
  audio(37, 'word', 'India', 'ˈɪndiə', 'India'),
  audio(38, 'word', 'nine', 'naɪn', 'nine'),
  audio(39, 'word', 'six', 'sɪks', 'six'),
  audio(40, 'word', 'milk', 'mɪlk', 'milk'),
  audio(41, 'word', 'bike', 'baɪk', 'bike'),
  audio(42, 'phrase', 'I, as in insect.', 'aɪ æz ɪn ˈɪnsɛkt'),
  // O o darsi
  audio(43, 'word', 'octopus', 'ˈɑktəpəs', 'octopus'),
  audio(44, 'word', 'no', 'noʊ', 'no'),
  audio(45, 'word', 'olive', 'ˈɑlɪv', 'olive'),
  audio(46, 'word', 'on', 'ɑn', 'on'),
  audio(47, 'word', 'opera', 'ˈɑprə', 'opera'),
  audio(48, 'word', 'home', 'hoʊm', 'home'),
  audio(49, 'word', 'box', 'bɑks', 'box'),
  audio(50, 'word', 'clock', 'klɑk', 'clock'),
  audio(51, 'word', 'phone', 'foʊn', 'phone'),
  audio(52, 'phrase', 'O, as in octopus.', 'oʊ æz ɪn ˈɑktəpəs'),
  // U u darsi
  audio(53, 'word', 'umbrella', 'ʌmˈbrɛlə', 'umbrella'),
  audio(54, 'word', 'music', 'ˈmjuːzɪk', 'music'),
  audio(55, 'word', 'up', 'ʌp', 'up'),
  audio(56, 'word', 'under', 'ˈʌndɚ', 'under'),
  audio(57, 'word', 'uncle', 'ˈʌŋkəl', 'uncle'),
  audio(58, 'word', 'menu', 'ˈmɛnjuː', 'menu'),
  audio(59, 'word', 'bus', 'bʌs', 'bus'),
  audio(60, 'word', 'cup', 'kʌp', 'cup'),
  audio(61, 'word', 'computer', 'kəmˈpjuːtɚ', 'computer'),
  audio(62, 'phrase', 'U, as in umbrella.', 'juː æz ɪn ʌmˈbrɛlə'),
  // B, C, D darsi
  audio(63, 'letter-name', 'C', 'siː'),
  audio(64, 'letter-name', 'D', 'diː'),
  audio(65, 'word', 'cat', 'kæt', 'cat'),
  audio(66, 'word', 'dog', 'dɔɡ', 'dog'),
  audio(67, 'word', 'door', 'dɔr', 'door'),
  audio(68, 'word', 'desk', 'dɛsk', 'desk'),
  audio(69, 'word', 'day', 'deɪ', 'day'),
  audio(70, 'word', 'city', 'ˈsɪti', 'city'),
  audio(71, 'word', 'rice', 'raɪs', 'rice'),
  audio(72, 'word', 'face', 'feɪs', 'face'),
  audio(73, 'phrase', 'B, as in bus.', 'biː æz ɪn bʌs'),
  audio(74, 'phrase', 'C, as in cat.', 'siː æz ɪn kæt'),
  audio(75, 'phrase', 'D, as in dog.', 'diː æz ɪn dɔɡ'),
]

const BY_ID = new Map(LETTER_AUDIO.map((a) => [a.id, a]))

export function findLetterAudio(id: string | undefined): LetterAudio | undefined {
  return id === undefined ? undefined : BY_ID.get(id)
}
