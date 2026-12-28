/**
 * Dars hodisalari — yurak, XP va takror hisobining yagona qoidasi (A0 harf
 * darslari uchun taklif qilingan qoida; boshqa darslar eski `gameCore.ts`
 * qoidasida qoladi).
 *
 * Bitta javob = bitta hodisa = `exercise_attempts` dagi bitta satr. Hodisaning
 * hamma muhim qismi uning ID sida turadi, shuning uchun yangi jadval ustuni
 * kerak emas va eski mijozlar ham satrni o'qiy oladi:
 *
 *   le:<darsID>:<urinishID>:<savolID>:<tartib>:<rejim>[:<yakun>]
 *
 * Qayta yuborilganda ID o'zgarmaydi va hodisa ikkinchi marta hisoblanmaydi.
 * Android jufti: `domain/LearningEvents.kt`. Ikkalasi bitta fixture bilan
 * tekshiriladi (`letter-parity.json`).
 */
import { HEARTS_COST_WRONG, HEARTS_MAX, HEART_COMBO_STREAK, HEART_PRACTICE_REVIEWS, HEART_REFILL_MINUTES, LESSON_BONUS_XP, XP_BOOST_MINUTES } from './gameConfig'
import { MINUTE_MS, bumpToday, refillHearts, xpGain } from './gameCore'
import type { AttemptRecord, GameState } from './types'
import { todayKey } from './types'

/**
 * sample — A0 dagi birinchi namuna (jarimasiz, dalil emas); practice — mashq
 * daftari; test — mavzu testi; recovery — bepul tiklanish mashqi; review — SRS.
 */
export const EVENT_MODES = ['sample', 'practice', 'test', 'recovery', 'review'] as const
export type EventMode = (typeof EVENT_MODES)[number]
/** task — dars birinchi marta mustaqil yakunlandi; recovery — tiklanish mashqi tugadi. */
export type Completes = 'task' | 'recovery'

export interface LearningEvent {
  id: string
  taskId: string
  attemptId: string
  itemId: string
  seq: number
  mode: EventMode
  completes: Completes | null
  correct: boolean
  /** Javob yordam bilan berildi: to'g'ri bo'lsa ham mustaqil dalil emas. */
  helped: boolean
  difficulty: number
  at: number
}

export type BonusKind = 'recovery' | 'task' | 'reviews' | 'streak'

const PREFIX = 'le'
/** `events` ro'yxatining uzunligi. Undan eskilari `eventsFloor` bilan qoplanadi. */
export const EVENTS_KEPT = 200

export function eventId(e: Pick<LearningEvent, 'taskId' | 'attemptId' | 'itemId' | 'seq' | 'mode' | 'completes'>): string {
  return [PREFIX, e.taskId, e.attemptId, e.itemId, e.seq, e.mode, ...(e.completes ? [e.completes] : [])].join(':')
}

/** Harf darsi hodisasimi? Umumiy mashq urinishlari bu yerga tushmaydi. */
export function isLearningEventId(id: string): boolean {
  return id.startsWith(`${PREFIX}:`)
}

/** Urinish satridan hodisani tiklash. Boshqa turdagi yoki buzilgan satr — `null`. */
export function eventOf(a: AttemptRecord): LearningEvent | null {
  if (!isLearningEventId(a.id)) return null
  const p = a.id.split(':')
  const mode = p[5] as EventMode
  const completes = p[6] ?? null
  if (p.length < 6 || p.length > 7 || !EVENT_MODES.includes(mode) || !/^[1-9]\d*$/.test(p[4]!)) return null
  if (completes !== null && completes !== 'task' && completes !== 'recovery') return null
  return {
    id: a.id,
    taskId: p[1]!,
    attemptId: p[2]!,
    itemId: p[3]!,
    seq: Number(p[4]),
    mode,
    completes,
    correct: a.correct,
    helped: a.correct && a.partial < 1,
    difficulty: a.difficulty,
    at: a.at,
  }
}

/** Vaqt tartibida, bir xil paytda — raqami bo'yicha. */
export function eventsOf(attempts: readonly AttemptRecord[]): LearningEvent[] {
  return attempts.flatMap((a) => eventOf(a) ?? []).sort((a, b) => a.at - b.at || a.seq - b.seq)
}

/** Namuna va tiklanish mashqi javobimi: XP, jarima va xatolar ro'yxatiga kirmaydi. */
export function isFreeAttempt(a: AttemptRecord): boolean {
  const e = eventOf(a)
  return e !== null && isFree(e)
}

/** Daraja dalili va umumiy statistikaga harf darslari javoblari kirmaydi. */
export function withoutLetterEvents(attempts: readonly AttemptRecord[]): AttemptRecord[] {
  return attempts.filter((a) => !isLearningEventId(a.id))
}

/** Holatning oxirgi o'zgarish vaqti: ikki nusxadan qaysi biri yangiligini bildiradi. */
export function gameChangedAt(g: GameState): number {
  return Math.max(g.changedAt, g.heartsAt)
}

export function eventApplied(g: GameState, e: Pick<LearningEvent, 'id' | 'at'>): boolean {
  return g.events[e.id] !== undefined || e.at <= g.eventsFloor
}

function remember(g: GameState, ids: Readonly<Record<string, number>>): GameState {
  const all = { ...g.events, ...ids }
  const list = Object.entries(all)
  if (list.length <= EVENTS_KEPT) return { ...g, events: all }
  list.sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))
  const cut = list.length - EVENTS_KEPT
  return { ...g, events: Object.fromEntries(list.slice(cut)), eventsFloor: Math.max(g.eventsFloor, list[cut - 1]![1]) }
}

export interface EventOutcome {
  game: GameState
  xp: number
  /** Shu hodisa uchun berilgan (yoki to'la yurakda yopilgan) bonus. */
  bonus: BonusKind | null
  heartDelta: number
}

const isFree = (e: LearningEvent) => e.mode === 'sample' || e.mode === 'recovery'

/** Dars shu hodisa bilan mustaqil yakunlandimi (`rewarded` — bir martalik mukofot oldin berilgan). */
export function finishesTask(e: LearningEvent, rewarded: boolean): boolean {
  return e.completes === 'task' && e.correct && !e.helped && !rewarded
}

/**
 * XP miqdori amaldagi konfiguratsiyadan: bepul rejimda 0, yakunda dars bonusi.
 * Byust sotib olinishidan oldin berilgan (kechikib kelgan) javobga byust tegmaydi.
 */
function eventXp(g: GameState, e: LearningEvent, rewarded: boolean): number {
  if (isFree(e)) return 0
  const early = e.at < g.boostUntil - XP_BOOST_MINUTES * MINUTE_MS
  return xpGain(early ? { ...g, boostUntil: 0 } : g, e.correct, e.difficulty, e.at) + (finishesTask(e, rewarded) ? LESSON_BONUS_XP : 0)
}

/** Xato bitta yurak oladi; tiklanish soati yuraklar 5 dan tushgan paytdan yuradi. */
const loseHeart = (g: GameState, at: number): GameState => ({
  ...g,
  hearts: Math.max(0, g.hearts - HEARTS_COST_WRONG),
  heartsAt: g.hearts === HEARTS_MAX ? at : g.heartsAt,
})
/** Bonus bitta yurak beradi, to'la yurakda qarz yozilmaydi. */
const winHeart = (g: GameState): GameState => (g.hearts < HEARTS_MAX ? { ...g, hearts: g.hearts + 1 } : g)

/**
 * Bitta hodisani qo'llash.
 *
 *  - takror kelgan hodisa: hech narsa o'zgarmaydi;
 *  - vaqt bo'yicha tiklanish yuraklar 5 dan tushgan paytdan yuradi, keyingi
 *    xato yoki bonus uni qaytadan boshlamaydi;
 *  - bonus ustuvorligi: tiklanish mashqi → mustaqil yakun → 8 takror → 5
 *    ketma-ket. Bitta hodisaga ko'pi bilan bitta yurak, qolgan shartlar ham
 *    bajarilgan hisoblanadi, to'la yurakda qarz yozilmaydi.
 *
 * `rewarded` — shu dars uchun bir martalik mukofot oldin berilganmi.
 */
export function applyLearningEvent(g: GameState, e: LearningEvent, rewarded: boolean): EventOutcome {
  if (eventApplied(g, e)) return { game: g, xp: 0, bonus: null, heartDelta: 0 }
  // Boshqa qurilmadan kechikib kelgan javob hozirgi ketma-ketlikni o'zgartirmaydi.
  const late = e.at < g.changedAt
  const xp = eventXp(g, e, rewarded)
  let n = bumpToday(refillHearts(g, e.at), { attempts: 1, xp, reviews: e.mode === 'review' ? 1 : 0 })
  const before = n.hearts

  let streak = false
  let reviews = false
  if (!isFree(e)) {
    if (!e.correct) {
      n = { ...loseHeart(n, e.at), combo: late ? n.combo : 0 }
    } else if (!e.helped && !late) {
      n = { ...n, combo: n.combo + 1 }
      streak = n.combo % HEART_COMBO_STREAK === 0
    }
    if (e.mode === 'review') {
      const count = n.practiceReviews + 1
      reviews = count >= HEART_PRACTICE_REVIEWS
      n = { ...n, practiceReviews: reviews ? count - HEART_PRACTICE_REVIEWS : count }
    }
  }

  const bonus: BonusKind | null =
    e.completes === 'recovery' && e.correct ? 'recovery' : finishesTask(e, rewarded) ? 'task' : reviews ? 'reviews' : streak ? 'streak' : null
  if (bonus) n = winHeart(n)
  n = remember({ ...n, changedAt: Math.max(n.changedAt, e.at) }, { [e.id]: e.at })
  return { game: n, xp, bonus, heartDelta: n.hearts - before }
}

/* ------------------------------ kalitlar ------------------------------ */

const LETTER_KEY = 'letter:'

/** `passedTests` kaliti: dars birinchi marta mustaqil yakunlangani (bir martalik mukofot belgisi). */
export function letterDoneKey(taskId: string): string {
  return `${LETTER_KEY}${taskId}`
}

/** `srs` kaliti: xato qilingan ko'nikma ham so'zlar kabi oraliqli takrorlanadi. */
export function letterSrsKey(taskId: string, skill: string): string {
  return `${LETTER_KEY}${taskId}:${skill}`
}

/** Takrorlash yozuvi so'zmi (harf ko'nikmasi «o'rganilgan so'z» sifatida sanalmaydi). */
export function isWordSrs(id: string): boolean {
  return !id.startsWith(LETTER_KEY)
}

/* -------------------------- kechikib kelgan javoblar -------------------------- */

/** Bitta javobning yurakka ta'siri. */
interface HeartStep {
  at: number
  wrong: boolean
  bonus: BonusKind | null
}

/** Shu nusxada hisoblangan javoblar yurakka qanday ta'sir qilgani (takrorlash bonusidan tashqari). */
function heartSteps(copy: GameState, events: readonly LearningEvent[]): Map<string, HeartStep> {
  const steps = new Map<string, HeartStep>()
  const done = new Set<string>()
  let combo = 0
  for (const e of events) {
    if (!eventApplied(copy, e)) continue
    const alone = !isFree(e) && e.correct && !e.helped
    if (alone) combo += 1
    else if (!isFree(e) && !e.correct) combo = 0
    const task = finishesTask(e, done.has(e.taskId))
    if (task) done.add(e.taskId)
    const streak = alone && combo % HEART_COMBO_STREAK === 0
    const bonus = e.completes === 'recovery' && e.correct ? 'recovery' : task ? 'task' : streak ? 'streak' : null
    steps.set(e.id, { at: e.at, wrong: !isFree(e) && !e.correct, bonus })
  }
  return steps
}

/** Javoblarni faqat yurak bo'yicha qayta hisoblash: `until` paytidagi son va tiklanish soati. */
function replayHearts(start: GameState, steps: readonly HeartStep[], until: number): GameState {
  let g = start
  for (const s of steps) {
    g = refillHearts(g, s.at)
    if (s.wrong) g = loseHeart(g, s.at)
    if (s.bonus) g = winHeart(g)
  }
  return refillHearts(g, until)
}

const sameHearts = (a: GameState, b: GameState) => a.hearts === b.hearts && (a.hearts === HEARTS_MAX || a.heartsAt === b.heartsAt)

/**
 * Yangi nusxadagi (`from`) yuraklarga kechikkan javoblarni (`late`) o'z vaqti
 * bilan qo'shish: natija hamma javob bitta qurilmada berilgandek chiqadi. Hozirgi
 * sondan shunchaki ayirib bo'lmaydi — ertalabki xatolarning yuragi kechgacha
 * tiklanib bo'lgan.
 *
 * Avval ikki nusxa ajralgan paytdagi son topiladi: undan boshlab hisoblansa eski
 * nusxadagi (`older`), iloji bo'lsa yangi nusxadagi son ham chiqishi kerak.
 * Topilmasa (orada boshqa qoidadagi mashq yoki xarid bo'lgan) 5 deb olinadi va
 * faqat farq qo'llanadi. Bir nechtasi mos kelsa o'quvchi uchun foydalirog'i olinadi.
 */
function heartsWithLate(from: GameState, older: GameState, late: readonly HeartStep[], events: readonly LearningEvent[]): GameState {
  const split = events.find((e) => eventApplied(from, e) !== eventApplied(older, e))
  const t0 = Math.min(late[0]!.at, split?.at ?? Infinity)
  const until = gameChangedAt(from)
  const since = (g: GameState) => [...heartSteps(g, events).values()].filter((s) => s.at >= t0)
  const mine = since(from).filter((s) => s.at <= until)
  const theirs = since(older)

  // Soat yarim soatlab suriladi, shuning uchun uning `t0` dan oldingi holati ikkala nusxadan ham tiklanadi.
  const period = HEART_REFILL_MINUTES * MINUTE_MS
  const clockBefore = (at: number) => at - Math.max(0, Math.ceil((at - t0) / period)) * period
  const full: GameState = { ...from, hearts: HEARTS_MAX, heartsAt: t0 }
  const starts = [full]
  for (let hearts = HEARTS_MAX - 1; hearts >= 0; hearts--)
    for (const g of [older, from]) starts.push({ ...from, hearts, heartsAt: clockBefore(g.heartsAt) })
  const fitsOld = starts.filter((s) => sameHearts(replayHearts(s, theirs, gameChangedAt(older)), older))
  const fitsBoth = fitsOld.filter((s) => sameHearts(replayHearts(s, mine, until), from))
  const every = [...mine, ...late].sort((a, b) => a.at - b.at)
  return (fitsBoth.length > 0 ? fitsBoth : fitsOld.length > 0 ? fitsOld : [full])
    .map((s) => {
      const without = replayHearts(s, mine, until)
      const all = replayHearts(s, every, until)
      return {
        ...from,
        hearts: Math.min(HEARTS_MAX, Math.max(0, from.hearts + all.hearts - without.hearts)),
        heartsAt: from.hearts === HEARTS_MAX || sameHearts(without, from) ? all.heartsAt : from.heartsAt,
      }
    })
    .reduce((a, b) => (b.hearts > a.hearts || (b.hearts === a.hearts && b.heartsAt < a.heartsAt) ? b : a))
}

/* ------------------------- ikki nusxani birlashtirish ------------------------- */

/** Bitta qurilmadagi (yoki serverdagi) hisob. */
export interface Ledger {
  game: GameState
  xp: number
  passedTests: Record<string, number>
}

export interface MergeInput {
  /** Qolgan maydonlari birlashtirilgan holat. */
  merged: GameState
  /** Yurak hisobi olinadigan nusxa (yangirog'i). */
  hearts: Ledger
  /** Ikkinchi, eskiroq nusxa. */
  older: GameState
  /** Kunlik hisob olinadigan nusxa. */
  today: Ledger
  /** Umumiy XP olinadigan nusxa (kattarog'i). */
  xp: Ledger
  /** Ikkala nusxadagi javoblar, vaqt tartibida (`eventsOf`). */
  events: readonly LearningEvent[]
  /** Server tasdiqlagan bir martalik mukofotlar: darsID → hodisa ID si. */
  rewards: Readonly<Record<string, string>>
}

/**
 * Har bir hodisani yurak, kunlik hisob va XP ga BIR MARTADAN kiritish. Uch hisob
 * turli nusxadan olingani uchun har biri o'z nusxasida yo'q hodisalarni qo'shadi.
 */
export function mergeLedgers(input: MergeInput): { game: GameState; xp: number } {
  const from = input.hearts.game
  const rewardedIn = (done: ReadonlySet<string>, e: LearningEvent) =>
    done.has(letterDoneKey(e.taskId)) || (input.rewards[e.taskId] !== undefined && input.rewards[e.taskId] !== e.id)

  let g: GameState = {
    ...input.merged,
    hearts: from.hearts,
    heartsAt: from.heartsAt,
    combo: from.combo,
    practiceReviews: from.practiceReviews,
    changedAt: from.changedAt,
    events: from.events,
    eventsFloor: from.eventsFloor,
  }
  const heartsDone = new Set(Object.keys(input.hearts.passedTests))
  const add = (e: LearningEvent): EventOutcome => {
    const out = applyLearningEvent(g, e, rewardedIn(heartsDone, e))
    if (finishesTask(e, false)) heartsDone.add(letterDoneKey(e.taskId))
    return out
  }
  const until = gameChangedAt(from)
  const missing = input.events.filter((e) => !eventApplied(from, e))
  const oldSteps = heartSteps(input.older, input.events)
  const late: HeartStep[] = []
  for (const e of missing) {
    if (e.at >= until) break
    const out = add(e)
    // Boshqa qurilmada ketma-ket javoblar uchun olingan yurak ham saqlanadi.
    const streak = oldSteps.get(e.id)?.bonus === 'streak' ? 'streak' : null
    late.push({ at: e.at, wrong: !isFree(e) && !e.correct, bonus: out.bonus ?? streak })
    g = { ...out.game, hearts: from.hearts, heartsAt: from.heartsAt }
  }
  if (late.length > 0) {
    const { hearts, heartsAt } = heartsWithLate(from, input.older, late, input.events)
    // Birlashtirish ham o'zgarish: natija ikkala nusxadan yangiroq bo'lib qoladi.
    g = { ...g, hearts, heartsAt, changedAt: until + 1 }
  }
  for (const e of missing.slice(late.length)) g = add(e).game

  let xp = input.xp.xp
  const xpDone = new Set(Object.keys(input.xp.passedTests))
  let day: GameState = { ...g, today: input.today.game.today }
  for (const e of input.events) {
    const gained = eventXp(g, e, rewardedIn(xpDone, e))
    if (!eventApplied(input.xp.game, e)) {
      xp += gained
      if (finishesTask(e, false)) xpDone.add(letterDoneKey(e.taskId))
    }
    if (!eventApplied(input.today.game, e) && todayKey(new Date(e.at)) === day.today.day)
      day = bumpToday(day, { attempts: 1, xp: gained, reviews: e.mode === 'review' ? 1 : 0 })
  }
  // Uch nusxaning birida hisoblangan hodisa endi hammasida hisoblangan.
  return { game: remember(day, { ...input.today.game.events, ...input.xp.game.events }), xp }
}
