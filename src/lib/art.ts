/** Tasdiqlangan 2D çizmalar manzili va kim qayerda körinişi (`components/Art.tsx` çizadi). */
import type { Exercise, Skill } from '../content/types'

const BASE = import.meta.env.BASE_URL
export const uiArt = (file: string) => `${BASE}ui/${file}`

export type IcName = 'fire' | 'gem' | 'heart' | 'pin' | 'dumb' | 'abc' | 'cup' | 'user' | 'star' | 'shield' | 'chat' | 'ear' | 'fix' | 'book'

/** Beş holatli yangi qahramonlar va bitta holatli eskilari. */
const MOODY = ['munira', 'bahrom', 'kamron', 'malika'] as const
export type HeroMood = 'neutral' | 'happy' | 'cheer' | 'think' | 'fix'
export type HeroName = (typeof MOODY)[number] | 'boy' | 'boy-wave' | 'lola' | 'bobo' | 'qoplon' | 'teacher' | 'traveler'

export function heroFile(name: HeroName, mood: HeroMood): string {
  const file = (MOODY as readonly string[]).includes(name) ? `${name}-${mood}` : name !== 'boy' ? name : mood === 'happy' || mood === 'cheer' ? 'boy-happy' : 'boy-neutral'
  return `${BASE}heroes/${file}.webp`
}

/** Savol yonidagi qahramon: könikma va darajaga mos (tahririyat qoidasi, tasodif emas). */
export function heroFor(ex: Pick<Exercise, 'skill' | 'level'>): HeroName {
  const grown = ex.level === 'B1' || ex.level === 'B2' || ex.level === 'C1'
  switch (ex.skill) {
    case 'grammar':
      return 'teacher'
    case 'vocabulary':
      return 'bahrom'
    case 'reading':
      return grown ? 'malika' : 'munira'
    case 'listening':
      return 'kamron'
    case 'speaking':
      return grown ? 'malika' : 'lola'
    default:
      return grown ? 'malika' : 'munira'
  }
}

/** Yöl tugunlarining nomi. */
export const NODE_LABEL: Record<Skill | 'test', string> = {
  vocabulary: 'Luğat',
  grammar: 'Grammatika',
  reading: 'Öqiş',
  listening: 'Tinglaş',
  writing: 'Yoziş',
  speaking: 'Gapiriş',
  test: 'Kun testi',
}
