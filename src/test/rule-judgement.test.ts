/** Matnsiz «to'g'ri / noto'g'ri» savolida ikki javob, matn yoki audioli savolda uch javob. */
import { describe, expect, it } from 'vitest'
import { choiceCount, choiceLabels, choiceValue } from '../components/exercise/helpers'
import { LOADED_LEVELS, allExercises } from '../content'
import type { Exercise } from '../content/types'
import { checkAnswer, isRuleJudgement } from '../lib/check'

const all = LOADED_LEVELS.flatMap((l) => allExercises(l)).filter((e): e is Extract<Exercise, { kind: 'true-false-notgiven' }> => e.kind === 'true-false-notgiven')

describe('to‘g‘ri / noto‘g‘ri savollari', () => {
  it('matnsiz da’volarda faqat ikki javob bor va kalit shu ikkisidan biri', () => {
    const rules = all.filter(isRuleJudgement)
    expect(rules.length).toBeGreaterThan(20)
    for (const e of rules) {
      expect(choiceLabels(e), e.id).toEqual(['Töğri', 'Notöğri'])
      expect([choiceValue(e, 0), choiceValue(e, 1), choiceValue(e, 2)], e.id).toEqual(['true', 'false', ''])
      expect(e.answer, e.id).not.toBe('notgiven')
      expect(checkAnswer(e, e.answer), e.id).toMatchObject({ correct: true, expected: e.answer === 'true' ? 'Töğri' : 'Notöğri' })
    }
  })

  it('matnli va tinglash savollarida uch javob qoladi, natijasi o‘zgarmaydi', () => {
    const texts = all.filter((e) => !isRuleJudgement(e))
    expect(texts.length).toBeGreaterThan(20)
    for (const e of texts) {
      expect(choiceCount(e), e.id).toBe(3)
      expect(checkAnswer(e, e.answer).correct, e.id).toBe(true)
    }
    const ng = texts.find((e) => e.answer === 'notgiven')!
    expect(checkAnswer(ng, 'notgiven').expected).toBe('Not Given')
  })
})
