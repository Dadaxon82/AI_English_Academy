/** Variantlar tartibi: Android bilan bir xil namunalar va töğri javob örnining teng taqsimlanişi. */
import { describe, expect, it } from 'vitest'
import { choicesOf } from '../components/exercise/helpers'
import { LOADED_LEVELS, allExercises } from '../content'
import { checkAnswer } from '../lib/check'
import { optionOrder } from '../lib/optionOrder'
import vectors from './fixtures/option-order.json'

describe('variantlar tartibi', () => {
  it('umumiy namunalar özgarmaydi (Android shu faylni tekşiradi)', () => {
    for (const v of vectors) expect(optionOrder(v.id, v.n), v.id).toEqual(v.order)
  })

  for (const level of LOADED_LEVELS) {
    it(`${level}: töğri javob har örinda teng uçraydi, kalit özgarmaydi`, () => {
      const mc = allExercises(level).filter((e) => e.kind === 'multiple-choice')
      const bySize = new Map<number, number[]>()
      for (const e of mc) {
        const cs = choicesOf(e)
        expect(cs.map((c) => c.index).sort(), e.id).toEqual(e.options.map((_, i) => i))
        const at = cs.findIndex((c) => c.right)
        expect(checkAnswer(e, cs[at]!.value).correct, e.id).toBe(true)
        const row = bySize.get(cs.length) ?? Array(cs.length).fill(0)
        row[at]!++
        bySize.set(cs.length, row)
      }
      for (const [n, row] of bySize) {
        const total = row.reduce((a, b) => a + b, 0)
        if (total < 40) continue
        for (const c of row) expect(Math.abs(c / total - 1 / n), `${n} variant: ${row}`).toBeLessThan(0.12)
      }
    })
  }
})
