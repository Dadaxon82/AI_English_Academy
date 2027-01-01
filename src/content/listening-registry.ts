/** Tinglaş yozuvlari reyestri: `scripts/listening_audio.py` şu röyxat böyiça yozuv yaratadi. */
import { splitSpeaker } from '../lib/speech'
import type { AudioAsset } from './types'
import { LOADED_LEVELS, getBundle, loadLevels } from './index'

/** Namunaviy imtihon matnida sözlovçi nomi yozilmagan: ikki kişi navbat bilan gapiradi. */
const TURNS: Record<string, string[]> = { 'a1-mock-audio-01': ['Sardor', 'Dilnoza'], 'a1-l3-audio-file-01': ['Bekzod'] }

export async function listeningRegistry() {
  await loadLevels()
  const row = (a: AudioAsset) => ({
    id: a.id,
    level: a.level,
    title: a.title,
    license: a.license,
    attribution: a.attribution,
    lines: a.transcript.map((seg, i) => {
      const { speaker, text } = splitSpeaker(seg.text)
      const turns = TURNS[a.id]
      return { who: speaker ? speaker.split(' and ') : turns ? [turns[i % turns.length]!] : ['?'], text }
    }),
  })
  return LOADED_LEVELS.flatMap((l) => {
    const b = getBundle(l)
    return [...b.listening.map((t) => t.audio), ...(b.mockExam?.sections ?? []).flatMap((s) => (s.audio ? [s.audio] : []))].map(row)
  })
}
