/**
 * Harf darsining SOF mantig'i: variantlar tartibi, birinchi natija, dalillar va
 * keyingi savol. Hammasi javoblar tarixidan (`attempts`) hisoblanadi, shuning
 * uchun sahifa qayta ochilganda holat o'zi tiklanadi. Android jufti:
 * `domain/LetterLessonLogic.kt`.
 */
import { LETTER_LESSONS, LETTER_SKILLS, allLetterItems, findLetterItem, ipaOf, type LetterItem, type LetterLesson, type LetterOption, type LetterSkill } from '../content/a0/letters'
import { eventId, eventOf, eventsOf, letterDoneKey, letterSrsKey, type Completes, type EventMode, type LearningEvent } from './learningEvents'
import { isDue, type SrsState } from './srs'
import type { AttemptRecord, LetterRun } from './types'

function shuffled(ids: readonly string[], rand: () => number): string[] {
  const out = [...ids]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

function orderOf(items: readonly LetterItem[], rand: () => number): Record<string, string[]> {
  return Object.fromEntries(items.map((i) => [i.id, shuffled(i.options.map((o) => o.id), rand)]))
}

/** Tasodifiy urinish ID si: hodisa ID si butun bazada takrorlanmasligi kerak. */
export function newAttemptId(now: number = Date.now(), rand: () => number = Math.random): string {
  return now.toString(36) + rand().toString(36).slice(2, 10)
}

/** Yangi urinish: har savolning variantlari BIR marta aralashtiriladi va shu tartib saqlanadi. */
export function newRun(lesson: LetterLesson, attemptId: string, rand: () => number = Math.random): LetterRun {
  return { attemptId, part: 'book', step: 0, order: orderOf(allLetterItems(lesson), rand), seq: 0, recovery: null }
}

/** Shu savollar yangi urinishda beriladi (tiklanish mashqi, takrorlash): tartibi ham yangi. */
export function reshuffle(run: LetterRun, items: readonly LetterItem[], rand: () => number = Math.random): LetterRun {
  return { ...run, order: { ...run.order, ...orderOf(items, rand) } }
}

/** Variantlar saqlangan tartibda. Kontent yangilanib ID mos kelmasa asl tartib olinadi. */
export function optionsInOrder(item: LetterItem, run: LetterRun): LetterOption[] {
  const ids = run.order[item.id]
  if (!ids || ids.length !== item.options.length) return item.options
  const list = ids.map((id) => item.options.find((o) => o.id === id))
  return list.every((o) => o !== undefined) ? (list as LetterOption[]) : item.options
}

/** Variantning yozuvi: matni, tovush variantida esa transkripsiyasi (tarixda shu saqlanadi). */
export function optionLabel(o: LetterOption): string {
  return o.text ?? ipaOf(o.audioId)
}

/** 2 — mustaqil, 1 — yordam bilan, 0 — bajarilmadi; javob bo'lmasa «dalil yetarli emas». */
export type SkillResult = 'independent' | 'helped' | 'wrong' | 'none'

const resultOf = (e: LearningEvent): SkillResult => (!e.correct ? 'wrong' : e.helped ? 'helped' : 'independent')

export interface SkillState {
  skill: LetterSkill
  /** Shu urinishdagi BIRINCHI natija: keyingi savollar uni o'zgartirmaydi. */
  first: SkillResult
  /** Shu urinishda mustaqil to'g'ri javob bormi. */
  proven: boolean
  /** Shu ko'nikma bo'yicha keyingi test savoli (hali berilmagani, tugasa boshidan). */
  next: LetterItem
  /** Oxirgi javob berilgan savol: izohi natija sahifasida chiqadi. */
  last: LetterItem | null
}

export function skillStates(lesson: LetterLesson, attempts: readonly AttemptRecord[], attemptId: string): SkillState[] {
  const events = eventsOf(attempts).filter((e) => e.taskId === lesson.id && e.attemptId === attemptId && e.mode === 'test')
  return LETTER_SKILLS.map((skill) => {
    const items = lesson.test.find((t) => t.skill === skill)!.items
    const mine = events.filter((e) => items.some((i) => i.id === e.itemId))
    return {
      skill,
      first: mine[0] ? resultOf(mine[0]) : 'none',
      proven: mine.some((e) => resultOf(e) === 'independent'),
      next: items[mine.length % items.length]!,
      last: items.find((i) => i.id === mine.at(-1)?.itemId) ?? null,
    }
  })
}

/**
 * Mashqdagi savolning birinchi xato varianti (hali yakunlanmagan bo'lsa) yoki
 * `null`. To'g'ri javob ham, ikkinchi xato ham savolni yakunlaydi: keyingi safar
 * u yana boshidan beriladi.
 */
export function firstWrongOption(attempts: readonly AttemptRecord[], attemptId: string, item: LetterItem): string | null {
  let wrong: string | null = null
  for (const a of attempts) {
    const e = eventOf(a)
    if (!e || e.attemptId !== attemptId || e.itemId !== item.id) continue
    wrong = e.correct || wrong !== null ? null : (item.options.find((o) => optionLabel(o) === a.answerGiven)?.id ?? null)
  }
  return wrong
}

/** Mashq daftari hisobi: nechta savol birinchi urinishda, yordamsiz yechilgan. */
export function practiceSummary(lesson: LetterLesson, attempts: readonly AttemptRecord[], attemptId: string): { solved: number; total: number } {
  const events = eventsOf(attempts).filter((e) => e.taskId === lesson.id && e.attemptId === attemptId && e.mode === 'practice')
  const items = lesson.practice.flatMap((s) => (s.kind === 'item' && s.mode === 'practice' ? [s.item.id] : []))
  const first = items.map((id) => events.find((e) => e.itemId === id))
  return { solved: first.filter((e) => e && resultOf(e) === 'independent').length, total: items.length }
}

/**
 * Joriy qadamdan keyingi joy. Testda javobsiz qolgan ko'nikmaga o'tiladi;
 * hammasida natija bo'lsa — natija sahifasi. Testdan keyin mashqqa qaytilganda
 * faqat o'sha ko'nikmaning savollari beriladi.
 */
export function nextPosition(lesson: LetterLesson, run: LetterRun, states: readonly SkillState[]): Pick<LetterRun, 'part' | 'step'> {
  const openTest = (from: number): Pick<LetterRun, 'part' | 'step'> => {
    const i = states.findIndex((s, n) => n >= from && s.first === 'none')
    return i < 0 ? { part: 'result', step: 0 } : { part: 'test', step: i }
  }
  if (run.part === 'book') return run.step + 1 < lesson.book.length ? { part: 'book', step: run.step + 1 } : { part: 'practice', step: 0 }
  if (run.part === 'test') return openTest(run.step + 1)
  if (run.part === 'result') return { part: 'result', step: 0 }
  const cur = lesson.practice[run.step]
  if (states.every((s) => s.first !== 'none') && cur?.kind === 'item') {
    const skill = cur.item.skill
    const i = lesson.practice.findIndex((s, n) => n > run.step && s.kind === 'item' && s.item.skill === skill)
    return i < 0 ? { part: 'result', step: 0 } : { part: 'practice', step: i }
  }
  return run.step + 1 < lesson.practice.length ? { part: 'practice', step: run.step + 1 } : openTest(0)
}

/** Ko'nikmaning mashqdagi birinchi savoli (natija sahifasidan qaytish uchun). */
export function practiceStepFor(lesson: LetterLesson, skill: LetterSkill): number {
  return Math.max(0, lesson.practice.findIndex((s) => s.kind === 'item' && s.mode === 'practice' && s.item.skill === skill))
}

/** Jarayon chizig'i uchun: darsning nechanchi qadami. */
export function lessonProgress(lesson: LetterLesson, run: LetterRun): { pos: number; total: number } {
  const book = lesson.book.length
  const practice = lesson.practice.length
  const total = book + practice + lesson.test.length
  const pos = run.part === 'book' ? run.step : run.part === 'practice' ? book + run.step : run.part === 'test' ? book + practice + run.step : total
  return { pos, total }
}

/** Takrorlash vaqti kelgan ko'nikmalar va har biri uchun navbatdagi savol. */
export function dueSkills(
  lesson: LetterLesson,
  srs: Readonly<Record<string, SrsState>>,
  attempts: readonly AttemptRecord[],
  now: number,
): { skill: LetterSkill; item: LetterItem }[] {
  const reviews = eventsOf(attempts).filter((e) => e.taskId === lesson.id && e.mode === 'review')
  return LETTER_SKILLS.flatMap((skill) => {
    const st = srs[letterSrsKey(lesson.id, skill)]
    if (!st || !isDue(st, now)) return []
    const items = lesson.test.find((t) => t.skill === skill)!.items
    const asked = reviews.filter((e) => items.some((i) => i.id === e.itemId)).length
    return [{ skill, item: items[(asked + 1) % items.length]! }]
  })
}

export function letterDone(passedTests: Readonly<Record<string, number>>, lessonId: string): boolean {
  return passedTests[letterDoneKey(lessonId)] !== undefined
}

/** Darajada navbatdagi qisqa dars: birinchi yakunlanmagani, hammasi tugagan bo'lsa birinchisi. */
export function nextLetterLesson(passedTests: Readonly<Record<string, number>>, level: LetterLesson['level'] = 'A0'): LetterLesson {
  const lessons = LETTER_LESSONS.filter((l) => l.level === level)
  return lessons.find((l) => !letterDone(passedTests, l.id)) ?? lessons[0]!
}

export interface AnswerInput {
  lesson: LetterLesson
  run: LetterRun
  item: LetterItem
  optionId: string
  mode: EventMode
  /** Maslahat, izoh yoki transkriptdan keyin berilgan javob. */
  helped: boolean
  secondsSpent: number
  at: number
  completes: Completes | null
}

/** Javobni ID bo'yicha tekshirib, tarix yozuvini yasash. Yozuvning ID si — hodisa ID si. */
export function answerRecord(a: AnswerInput): AttemptRecord {
  const correct = a.optionId === a.item.answerId
  const option = a.item.options.find((o) => o.id === a.optionId)
  return {
    id: eventId({
      taskId: a.lesson.id,
      attemptId: a.run.attemptId,
      itemId: a.item.id,
      seq: a.run.seq + 1,
      mode: a.mode,
      completes: correct ? a.completes : null,
    }),
    exerciseId: a.item.id,
    // `vocabulary` — daraja dalili bo'lmaydigan ko'nikma: harf darsi CEFR bahosiga ta'sir qilmaydi.
    skill: 'vocabulary',
    level: a.lesson.level,
    correct,
    partial: correct ? (a.helped ? 0.5 : 1) : 0,
    difficulty: 1,
    secondsSpent: a.secondsSpent,
    source: a.mode === 'test' ? 'section_test' : 'practice',
    answerGiven: option ? optionLabel(option) : '',
    at: a.at,
  }
}

/** Shu ko'nikma isbotlansa to'rttala dalil yig'iladimi. */
export function completesTask(states: readonly SkillState[], skill: LetterSkill): boolean {
  return states.every((s) => (s.skill === skill ? !s.proven : s.proven))
}

/** Xatolar daftari uchun: harf savolining matni, to'g'ri javobi, izohi va darsi. */
export function letterQuestion(itemId: string): { promptUz: string; expected: string; whyUz: string; to: string; badgeUz: string } | null {
  const hit = findLetterItem(itemId)
  if (!hit) return null
  const { item, lesson } = hit
  return {
    promptUz: item.promptUz,
    expected: optionLabel(item.options.find((o) => o.id === item.answerId)!),
    whyUz: item.whyUz,
    to: `/alphabet/${lesson.id}`,
    badgeUz: lesson.level === 'A0' ? 'Alifbo' : 'Qisqa dars',
  }
}
