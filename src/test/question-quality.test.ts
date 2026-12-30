/** Savolda bitta töğri javob bölsin, uni joyidan topib bölmasin, töğri aytilgan javob rad etilmasin. */
import { beforeAll, describe, expect, it } from 'vitest'
import { allExercises, allVocab, getBundle, loadLevels, translationsOverlap } from '../content'
import type { Exercise } from '../content/types'
import { checkAnswer } from '../lib/check'
import { buildWordGame, seededRand } from '../lib/wordGame'

const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'] as const
let all: Exercise[] = []
beforeAll(async () => {
  await loadLevels()
  all = LEVELS.flatMap((l) => allExercises(l))
})

describe('savollar', () => {
  it('töğri javob bir örinda töplanmaydi', () => {
    for (const l of LEVELS) {
      const at = allExercises(l).flatMap((e) => (e.kind === 'multiple-choice' ? [e.answerIndex] : []))
      for (const i of [0, 1, 2, 3]) expect(at.filter((x) => x === i).length / at.length, `${l}: ${i + 1}-örin`).toBeLessThan(0.45)
    }
  })

  it('variantlar takrorlanmaydi, javob ular içida', () => {
    for (const e of all) {
      if (e.kind === 'multiple-choice') {
        expect(new Set(e.options.map((o) => o.toLowerCase())).size, e.id).toBe(e.options.length)
        expect(e.options[e.answerIndex], e.id).toBeTruthy()
      }
      if (e.kind === 'dropdown-cloze') e.answers.forEach((a, i) => expect(e.choices[i], e.id).toContain(a))
      if (e.kind === 'matching') expect(new Set(e.pairs.map((p) => p.right.toLowerCase())).size, e.id).toBe(e.pairs.length)
      if (e.kind === 'gap-fill') {
        expect(e.text.split('___').length - 1, e.id).toBe(e.answers.length)
        if (e.wordBank) for (const a of e.answers) expect(e.wordBank.map((w) => w.toLowerCase()), e.id).toContain(a.toLowerCase())
      }
    }
  })

  it('gap tuzişda qaysi söz birinçi ekani bosh harfdan bilinadi', () => {
    for (const e of all) if (e.kind === 'word-order') expect(e.answer[0]![0], e.id).toMatch(/[A-Z]/)
  })
})

describe('luğat variantlari', () => {
  it('ustma-ust tuşgan tarjima (qarz / qarz, kredit) variant bölmaydi', () => {
    expect(translationsOverlap('qarz, kredit', 'qarz')).toBe(true)
    expect(translationsOverlap('salom (norasmiy)', 'salom')).toBe(true)
    expect(translationsOverlap('non', 'nonuşta')).toBe(false)
    const vocab = allVocab()
    for (let seed = 1; seed <= 40; seed++) {
      for (const { exercise: e, vocabIds } of buildWordGame(getBundle(LEVELS[seed % 6]!).vocab, {}, seededRand(seed))) {
        if (e.kind !== 'multiple-choice') continue
        const own = vocab.find((v) => v.id === vocabIds[0])!
        const uz = e.options.map((o) => vocab.find((v) => v.level === own.level && v.word === o)?.translationUz ?? o)
        expect(uz.filter((o) => translationsOverlap(o, own.translationUz)), e.id).toHaveLength(1)
      }
    }
  })
})

describe('töğri aytilgan javob qabul qilinadi', () => {
  const tr = (sourceLang: 'en' | 'uz', accepted: string): Exercise =>
    ({ id: 't', kind: 'translation', instructionUz: '', source: '', sourceLang, accepted: [accepted], level: 'A1', skill: 'grammar', explanationUz: '', difficulty: 1, tags: [] })
  it('özbekça söz tartibi erkin, ammo sözlar va kesim şu', () => {
    const e = tr('en', 'Men har kuni maktabga boraman')
    expect(checkAnswer(e, ['Har kuni men maktabga boraman']).correct).toBe(true)
    expect(checkAnswer(e, ['Boraman men har kuni maktabga']).correct).toBe(false)
    expect(checkAnswer(e, ['Har kuni men işga boraman']).correct).toBe(false)
  })
  it('gap tuzişda payt boşida ham, oxirida ham', () => {
    const e = all.find((x) => x.id === 'b1-ex-t5-06')!
    expect(checkAnswer(e, ['we', 'will', 'stay', 'home', 'If', 'it', 'rains']).correct).toBe(true)
    expect(checkAnswer(e, ['If', 'we', 'stay', 'home', 'it', 'will', 'rains']).correct).toBe(false)
  })
})
