/**
 * Harf darslari (A0.1 «Alifbo») uchun kontent shakli.
 *
 * Bu mashqlar umumiy `Exercise` turidan alohida: har VARIANTNING barqaror ID si
 * bor va javob faqat shu ID bo'yicha tekshiriladi, shuning uchun variantlar
 * tartibi o'zgarsa ham kalit buzilmaydi. Android ham shu ma'lumotni
 * `letters.json` dan o'qiydi (`scripts/export-content-mobile.mjs`).
 */

/** Yengilroq misol: xatodan keyin ko'rsatiladi. Yozuvi bor audio tugmalari. */
export interface LetterExample {
  textUz: string
  clips: { audioId: string; labelUz: string }[]
}

/** Dars tekshiradigan to'rt ko'nikma — har biriga alohida mustaqil dalil kerak. */
export const LETTER_SKILLS = ['case', 'name', 'sound', 'contrast'] as const
export type LetterSkill = (typeof LETTER_SKILLS)[number]

export type LetterAudioKind = 'letter-name' | 'sound' | 'word' | 'phrase' | 'spelling' | 'sentence'

/** Audio reyestri yozuvi. Fayl nomi javobni oshkor qilmaydi. */
export interface LetterAudio {
  id: string
  /** `public/` ga nisbatan yo'l (Androidda `assets/` ga). */
  src: string
  kind: LetterAudioKind
  transcript: string
  ipa: string
  /** Shu audio tegishli lug'at so'zi (bo'lsa). */
  wordId: string | null
  accent: 'en-US'
  voice: 'synthetic' | 'human'
  voiceLabelUz: string
  source: string
  rights: string
  offlineUz: string
}

export interface LetterOption {
  id: string
  /** Ekrandagi matn. Tovush variantida bo'lmaydi: o'rniga «1-tovuş» yoziladi. */
  text?: string
  audioId?: string
  /** Variant rasmi: `LETTER_ART` dagi söz. Matni ham doim yoziladi. */
  art?: string
}

export interface LetterItem {
  id: string
  skill: LetterSkill
  promptUz: string
  /** Savolning audiosi: o'ynalmaguncha javob baholanmaydi. */
  audioId?: string
  options: LetterOption[]
  answerId: string
  /** Xatodan keyingi yordam: javobni aytmaydi. */
  hintUz: string
  /** Javobdan keyingi izoh. */
  whyUz: string
}

export type BookCard =
  | { kind: 'goal'; titleUz: string; textUz: string; audioId: string; phraseEn: string; phraseUz: string }
  | { kind: 'letter'; titleUz: string; textUz: string; noteUz: string; letters: { upper: string; lower: string; audioId: string }[] }
  | { kind: 'word'; titleUz: string; textUz: string; noteUz: string; wordAudioId: string; /** Yakka tovuş yozuvi: undoşlarda yöq, ular sözda eşitiladi. */ soundAudioId?: string; nameAudioId: string; wordEn: string; wordUz: string; imageAltUz: string }
  /** Sözlar röyxati: belgi (a, sh, th), söz, rasmi bölsa rasmi va yozuvi. */
  | { kind: 'sounds'; titleUz: string; textUz: string; noteUz: string; rows: { mark: string; wordEn: string; wordUz: string; audioId: string }[] }
  | { kind: 'summary'; titleUz: string; mistakeUz: string; pointsUz: string[] }

export type PracticeStep =
  | { kind: 'item'; mode: 'sample' | 'practice'; item: LetterItem; /** Barmoq bilan yoziladigan harf. */ canvas?: string }
  | { kind: 'listen'; id: string; titleUz: string; textUz: string; audioIds: string[] }
  | { kind: 'recall'; id: string; titleUz: string; textUz: string; audioIds: string[] }

export interface LetterLesson {
  id: string
  /** A1 dan boşlab şu qolipda qisqa muloqot darslari (`../../a1/m2.ts`). */
  level: 'A0' | 'A1' | 'A2'
  moduleUz: string
  /** Ro'yxatdagi nom. */
  titleUz: string
  /** Dars ichidagi sarlavha. Harf yozilmaydi: «A ning kichik shakli» savolining javobi tepada turib qolardi. */
  headingUz: string
  /** Röyxatdagi belgi: «A» va «a», uç harfli darsda «BCD» va «bcd». */
  upper: string
  lower: string
  minutesUz: string
  /** «Men … olaman» — har ko'nikma uchun bitta aniq maqsad. */
  goalsUz: Record<LetterSkill, string>
  skillsUz: Record<LetterSkill, string>
  examples: Record<LetterSkill, LetterExample>
  book: BookCard[]
  practice: PracticeStep[]
  /** Har ko'nikma: birinchi savol, keyin teng qiyinlikdagi boshqa savollar. */
  test: { skill: LetterSkill; items: LetterItem[] }[]
  /** Yuraklar tugaganda ochiladigan bepul mashq (3–8 savol). */
  recovery: LetterItem[]
  sourceUz: string
}
