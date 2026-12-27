/**
 * Qisqartma va to'liq shakl bitta javob: A1 ning 1-kun darsi buni o'quvchiga aytadi,
 * tekshiruvchi esa «We're going…» o'rniga faqat ro'yxatdagi yozuvni qabul qilardi.
 *
 * `contractions.json` holatlarini Android ham o'qiydi (`AnswerCheckerTest.kt`).
 */
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { getBundle, LOADED_LEVELS, loadLevels } from '../content'
import type { Exercise } from '../content/types'
import { checkAnswer, looseEquals } from '../lib/check'

const CASES = JSON.parse(readFileSync('mobile/app/src/test/resources/contractions.json', 'utf8')) as { accepted: string; given: string; correct: boolean }[]

describe('qisqartma = töliq şakl', () => {
  it.each(CASES)('«$accepted» ← «$given»: $correct', ({ accepted, given, correct }) => {
    expect(looseEquals(accepted, given)).toBe(correct)
  })
})

/** Tekshiruvchidan mustaqil ro'yxat: [to'liq, qisqa]. */
const PAIRS: [string, string][] = [
  ['I am', "I'm"], ['we are', "we're"], ['you are', "you're"], ['they are', "they're"],
  ['he is', "he's"], ['she is', "she's"], ['it is', "it's"], ['there is', "there's"],
  ['is not', "isn't"], ['are not', "aren't"], ['was not', "wasn't"], ['were not', "weren't"], ['do not', "don't"], ['does not', "doesn't"], ['did not', "didn't"],
  ['have not', "haven't"], ['has not', "hasn't"], ['had not', "hadn't"], ['cannot', "can't"], ['will not', "won't"], ['should not', "shouldn't"], ['would not', "wouldn't"], ['must not', "mustn't"],
  ['I will', "I'll"], ['you will', "you'll"], ['we will', "we'll"], ['they will', "they'll"], ['he will', "he'll"], ['she will', "she'll"],
  ['I would', "I'd"], ['we would', "we'd"], ['they would', "they'd"], ['he would', "he'd"], ['she would', "she'd"],
  ['I have been', "I've been"], ['have got', "'ve got"], ['she has got', "she's got"], ['he has got', "he's got"], ['I had received', "I'd received"], ['you had told', "you'd told"],
]

/** Javobning boshqa yozilishi; «Yes, I am.» kabi gap oxirida qisqarmaydi. */
function otherSpellings(answer: string): string[] {
  const text = answer.replace(/’/g, "'")
  const out: string[] = []
  for (const [full, short] of PAIRS) {
    for (const [from, to] of [[full, short], [short, full]]) {
      const m = new RegExp(`(^|\\s)${from}(?=\\s\\S|${/n't$|not$/.test(from) ? '$|[.,?]' : '$a'})`, 'i').exec(text)
      if (m) out.push(text.slice(0, m.index) + m[1] + to + text.slice(m.index + m[0].length))
    }
  }
  // "'ve got" oldingi so'zga yopishadi: "We 've got" → "We've got"
  return out.map((s) => s.replace(/(\w) '(ve|s|d)/g, "$1'$2"))
}

describe('kontentdagi har inglizça javob ikkala yozilişda ham qabul qilinadi', () => {
  const exercises = new Map<string, Exercise>()
  beforeAll(async () => {
    await loadLevels()
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) node.forEach(walk)
      else if (node && typeof node === 'object') {
        if ('instructionUz' in node && 'kind' in node && 'id' in node) exercises.set(String(node.id), node as Exercise)
        Object.values(node).forEach(walk)
      }
    }
    LOADED_LEVELS.forEach((l) => walk(getBundle(l)))
  })

  it('tarjima, böş joy va qisqa javob', () => {
    const rejected: string[] = []
    let tried = 0
    const ask = (ex: Exercise, answer: unknown, spelling: string) => {
      tried += 1
      if (!checkAnswer(ex, answer).correct) rejected.push(`${ex.id}: ${spelling}`)
    }
    for (const ex of exercises.values()) {
      if ((ex.kind === 'translation' && ex.sourceLang === 'uz') || ex.kind === 'short-answer') {
        for (const a of ex.accepted) for (const s of otherSpellings(a)) ask(ex, s, s)
      }
      if (ex.kind === 'gap-fill') {
        ex.answers.forEach((a, i) => {
          for (const known of [a, ...(ex.acceptAlternatives?.[i] ?? [])]) for (const s of otherSpellings(known)) ask(ex, ex.answers.map((x, j) => (j === i ? s : x)), s)
        })
      }
    }
    expect(tried).toBeGreaterThan(150)
    expect(rejected).toEqual([])
  })
})
