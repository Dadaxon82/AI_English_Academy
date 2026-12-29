/**
 * «Kafeda buyurtma beriş» 3D sahnasidagi buyumlar. Matn — luğatdagi mavjud sözdan
 * (`vocabId`); luğatda yöq uçta-törttasi shu yerda yozilgan.
 */
import { findVocab } from './index'

export const CAFE_DIALOGUE_ID = 'a1-d5-cafe'

/** Modeldagi buyum nomi (`props.glb` tugunlari bilan bir xil). */
export type CafeItemId = 'teapot' | 'cup' | 'soup' | 'bread' | 'apple' | 'water' | 'menu' | 'spoon' | 'samovar'

export interface CafeItem {
  id: CafeItemId
  word: string
  uz: string
  ipa: string
  explanationEn: string
  exampleEn: string
  exampleUz: string
}

type Own = Omit<CafeItem, 'id'>

function fromVocab(vocabId: string): Own {
  const v = findVocab(vocabId)
  if (!v) throw new Error(`luğatda yöq: ${vocabId}`)
  return { word: v.word, uz: v.translationUz, ipa: v.ipa ?? '', explanationEn: v.explanationEn, exampleEn: v.exampleEn, exampleUz: v.exampleUz }
}

/** Funksiya, çunki A0 luğati alohida yuklanadi (`loadLevels`): modul oçilganda hali yöq bölişi mumkin. */
export const cafeItems = (): readonly CafeItem[] => [
  { id: 'menu', word: 'menu', uz: 'taomnoma', ipa: '/ˈmɛnjuː/', explanationEn: 'A list of food and drinks in a café.', exampleEn: 'Can I see the menu, please?', exampleUz: 'Taomnomani körsam böladimi?' },
  { id: 'teapot', ...fromVocab('a0-v5-tea') },
  { id: 'cup', ...fromVocab('a0-v3-cup') },
  { id: 'bread', ...fromVocab('a1-v5-bread') },
  { id: 'soup', word: 'soup', uz: 'şörva', ipa: '/suːp/', explanationEn: 'Hot food in a bowl. You eat it with a spoon.', exampleEn: 'The soup is hot.', exampleUz: 'Şörva issiq.' },
  { id: 'spoon', word: 'spoon', uz: 'qoşiq', ipa: '/spuːn/', explanationEn: 'You eat soup with it.', exampleEn: 'I need a spoon for my soup.', exampleUz: 'Şörvam uçun qoşiq kerak.' },
  { id: 'water', ...fromVocab('a1-v5-water') },
  { id: 'apple', ...fromVocab('a1-v5-apple') },
  { id: 'samovar', word: 'samovar', uz: 'samovar', ipa: '/ˈsæməvɑːr/', explanationEn: 'A big metal pot. It keeps water hot for tea.', exampleEn: 'The samovar is on the table.', exampleUz: 'Samovar stol ustida.' },
]

/** Qaysi töğri javobdan keyin ofitsiant nimani keltiradi (suhbat qatori → buyum). */
export const CAFE_SERVES: Readonly<Record<number, 'cup' | 'soup'>> = { 1: 'cup', 5: 'soup' }
