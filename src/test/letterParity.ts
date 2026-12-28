/**
 * Harf darsi qoidalarining veb va Android uchun UMUMIY sinov holatlari.
 *
 * Kutilgan natijani shu yerdagi veb kodi hisoblaydi, Android `LetterParityTest`
 * xuddi shu kirishdan xuddi shu natijani olishi shart. Fayl
 * (`letter-parity.json`) `scripts/export-content-mobile.mjs` bilan yoziladi;
 * eskirib qolsa `letter-parity.test.ts` yiqiladi.
 *
 * Tasodifiy ketma-ketliklar boshlang'ich soni qat'iy generatordan olinadi:
 * eksport har safar bir xil fayl beradi. Vaqtlar 09:00–15:00 UTC oralig'ida,
 * shuning uchun kun almashishi vaqt mintaqasiga bog'liq emas.
 */
import { LETTER_AUDIO, LETTER_LESSONS, allLetterItems, type LetterItem } from '../content/a0/letters'
import {
  EVENTS_KEPT,
  EVENT_MODES,
  applyLearningEvent,
  eventId,
  eventOf,
  eventsOf,
  letterDoneKey,
  letterSrsKey,
  type EventMode,
} from '../lib/learningEvents'
import {
  answerRecord,
  completesTask,
  dueSkills,
  firstWrongOption,
  lessonProgress,
  newRun,
  nextPosition,
  optionLabel,
  practiceStepFor,
  practiceSummary,
  reshuffle,
  skillStates,
  type SkillState,
} from '../lib/letterLesson'
import { mergeRemote } from '../lib/merge'
import { reducer } from '../lib/reducer'
import { initialSrsState } from '../lib/srs'
import { emptyData, emptyGame, type AppData, type AttemptRecord, type GameState, type LetterRun } from '../lib/types'

const DAY = '2026-11-02'
const T0 = Date.UTC(2026, 10, 2, 9)
const MIN = 60_000
const LESSON = LETTER_LESSONS[0]!

/** `assets/content/letters.json` mazmuni. */
export const lettersContent = { lessons: LETTER_LESSONS, audio: LETTER_AUDIO }

type Rand = () => number

function seeded(seed: number): Rand {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = <T>(r: Rand, list: readonly T[]): T => list[Math.floor(r() * list.length)]!

/** Reducer soatni o'zi o'qiydi — hisob vaqtida soat to'xtatib turiladi. */
function atTime<T>(ms: number, run: () => T): T {
  const Real = globalThis.Date
  globalThis.Date = new Proxy(Real, {
    construct: (target, args) => Reflect.construct(target, args.length > 0 ? args : [ms]) as object,
    get: (target, key) => (key === 'now' ? () => ms : (Reflect.get(target, key) as unknown)),
  })
  try {
    return run()
  } finally {
    globalThis.Date = Real
  }
}

/** Urinish satri qisqa ko'rinishda: `[id, to'g'rimi, ball, qiyinlik, vaqt]`. */
type Row = [string, boolean, number, number, number]

const rowOf = (a: AttemptRecord): Row => [a.id, a.correct, a.partial, a.difficulty, a.at]

function recordOf([id, correct, partial, difficulty, at]: Row): AttemptRecord {
  return {
    id,
    exerciseId: id.split(':')[3] ?? id,
    skill: 'vocabulary',
    level: 'A0',
    correct,
    partial,
    difficulty,
    secondsSpent: 5,
    source: 'practice',
    answerGiven: '',
    at,
  }
}

function randomRow(r: Rand, seq: number, at: number, taskId: string, attemptId: string): Row {
  const mode: EventMode = pick(r, EVENT_MODES)
  const correct = r() < 0.62
  const completes = r() < 0.25 ? (mode === 'recovery' ? 'recovery' : 'task') : null
  const id = eventId({ taskId, attemptId, itemId: `i${1 + Math.floor(r() * 9)}`, seq, mode, completes })
  return [id, correct, correct ? (r() < 0.2 ? 0.5 : 1) : 0, 1 + Math.floor(r() * 3), at]
}

const gameWith = (patch: Partial<GameState>): GameState => ({ ...emptyGame(DAY), ...patch })

/** Yurak hisobiga tegadigan maydonlar (har qadamda butun holatni yozish faylni shishirardi). */
const heartsOf = (g: GameState) => ({
  hearts: g.hearts,
  heartsAt: g.heartsAt,
  combo: g.combo,
  practiceReviews: g.practiceReviews,
  changedAt: g.changedAt ?? 0,
  eventsFloor: g.eventsFloor ?? 0,
  events: Object.keys(g.events ?? {}).length,
})

/* ------------------------------- holatlar ------------------------------- */

function idCases() {
  const rows: Row[] = [
    ['le:a0-p1-letter-a:abc:t1:7:test:task', true, 1, 1, T0],
    ['le:a0-p1-letter-a:abc:t1:7:test:task', true, 0.5, 1, T0],
    ['le:a0-p1-letter-a:abc:r4:12:recovery:recovery', true, 1, 2, T0],
    ['le:a0-p1-letter-a:abc:w1:1:sample', false, 0, 1, T0],
    ...['', 'att-1', 'le:x', 'le:a:b:c:0:test', 'le:a:b:c:01:test', 'le:a:b:c:1.5:test', 'le:a:b:c:-1:test', 'le:a:b:c: 1:test'].map((id): Row => [id, true, 1, 1, T0]),
    ...['le:a:b:c:1:exam', 'le:a:b:c:1:test:done', 'le:a:b:c:1:test:task:x', 'le:a:b:c:1:test:'].map((id): Row => [id, true, 1, 1, T0]),
  ]
  return rows.map((row) => ({ row, event: eventOf(recordOf(row)) }))
}

function applyCase(name: string, start: GameState, rows: Row[]) {
  let game = start
  const done = new Set<string>()
  const steps = eventsOf(rows.map(recordOf)).map((e) => {
    const out = applyLearningEvent(game, e, done.has(e.taskId))
    if (e.completes === 'task' && e.correct && !e.helped) done.add(e.taskId)
    game = out.game
    return { xp: out.xp, bonus: out.bonus, heartDelta: out.heartDelta, ...heartsOf(out.game) }
  })
  return { name, start, rows, steps, end: game }
}

function applyCases() {
  const cases = Array.from({ length: 30 }, (_, i) => {
    const r = seeded(100 + i)
    const hearts = i % 6
    const start = gameWith({
      hearts,
      heartsAt: T0 - Math.floor(r() * 90) * MIN,
      combo: Math.floor(r() * 5),
      practiceReviews: Math.floor(r() * 8),
      changedAt: r() < 0.5 ? 0 : T0 - 5 * MIN,
      boostUntil: r() < 0.3 ? T0 + 30 * MIN : 0,
    })
    let at = T0
    const rows = Array.from({ length: 14 }, (_v, n): Row => {
      // Ba'zan oldingi javobdan ertaroq vaqt: boshqa qurilmadan kechikib kelgan hodisa.
      at += Math.floor((r() < 0.1 ? -10 : r() * 40) * MIN)
      return randomRow(r, n + 1, at, pick(r, ['d1', 'd2']), 'u')
    })
    return applyCase(`tasodifiy ${i}`, start, rows)
  })
  const long = Array.from({ length: EVENTS_KEPT + 6 }, (_, n): Row => [`le:d1:u:i1:${n + 1}:practice`, n % 4 !== 0, n % 4 !== 0 ? 1 : 0, 1, T0 + n * MIN])
  return [...cases, applyCase('hodisalar ro’yxati to’lgan', gameWith({ hearts: 3, heartsAt: T0 }), long)]
}

/**
 * Bitta hisob, ikki qurilma: umumiy boshlanishdan keyin har biri o'zicha javob beradi.
 * Oxirgi 24 holatda qurilmalar uzoq ajralgan: javoblar aralash vaqtda, orada yurak
 * tiklangan, birida byust olingan, vazifalar ro'yxati turli kunniki.
 */
function mergeCases() {
  const data = (rows: Row[], from: AppData = emptyData('u-1')): AppData =>
    rows.reduce((d, row) => atTime(row[4] + 1000, () => reducer(d, { type: 'letter-event', record: recordOf(row), skill: 'case' })), from)

  return Array.from({ length: 40 }, (_, i) => {
    const r = seeded(500 + i)
    const far = i >= 16
    let at = T0
    const make = (n: number, attempt: string, from: number): Row[] =>
      Array.from({ length: n }, (_v, k): Row => {
        at += Math.floor(r() * (far ? 38 : 18) * MIN)
        return randomRow(r, from + k, at, 'd1', attempt)
      })
    const start: AppData = { ...emptyData('u-1'), onboardedAt: T0 - 60 * MIN, game: gameWith({ hearts: far ? i % 6 : 2 + (i % 4), heartsAt: T0 - 10 * MIN }) }
    const base = data(make(far ? 1 : 3, 'u', 1), start)
    const mixed = far ? Array.from({ length: 8 }, (_v, k) => make(1, r() < 0.5 ? 'telefon' : 'veb', k + 1)[0]!) : []
    const mine = far ? mixed.filter((row) => row[0].includes(':telefon:')) : make(4, 'telefon', 1)
    const theirs = far ? mixed.filter((row) => row[0].includes(':veb:')) : make(4, 'veb', 1)
    const local = data(mine, base)
    const other = data(!far && i % 3 === 0 ? [...theirs, ...mine.slice(0, 2)] : theirs, base)
    if (far) {
      const boosted = i % 3 === 0 ? local : other
      if (i % 3 !== 2) boosted.game = { ...boosted.game, boostUntil: T0 + 2 * 60 * MIN }
      const old = i % 4 < 2 ? local : other
      old.game = { ...old.game, questsDone: [{ id: 'q-kecha', at: T0 }], questsDay: i % 4 === 0 || i % 4 === 2 ? '2026-11-01' : DAY }
      const fresh = old === local ? other : local
      fresh.game = { ...fresh.game, questsDone: [{ id: 'q-bugun', at: T0 }] }
    }
    const task = eventsOf(other.attempts).find((e) => e.completes === 'task' && e.correct && !e.helped)
    const remote = {
      plan: { path: other.path, xp: other.xp, game: other.game, onboardedAt: other.onboardedAt ?? undefined },
      attempts: other.attempts,
      rewards: i % 2 === 0 && task ? { [task.taskId]: task.id } : {},
    }
    const out = atTime(at + MIN, () => mergeRemote(local, { settings: null, srs: {}, activity: {}, writing: [], speaking: [], mockAttempts: [], ...remote }))
    return {
      name: `ikki qurilma ${i}`,
      now: at + MIN,
      local: { xp: local.xp, game: local.game, passedTests: local.path.passedTests, rows: local.attempts.map(rowOf) },
      remote: { xp: other.xp, game: other.game, passedTests: other.path.passedTests, rows: other.attempts.map(rowOf), rewards: remote.rewards },
      out: { xp: out.xp, game: out.game, passedTests: out.path.passedTests, ids: out.attempts.map((a) => a.id) },
    }
  })
}

/** Haqiqiy reducer: yurak, XP, takrorlash jadvali, kunlik faollik va yutuqlar birga. */
function reducerCases() {
  return Array.from({ length: 10 }, (_, i) => {
    const r = seeded(900 + i)
    // Toq holatlarda oldingi javoblar kecha berilgan: harf darsida tun yarmi ketma-ketlikni uzmaydi.
    const before = i % 2 === 1 ? { combo: 3, today: { ...emptyGame('2026-11-01').today, attempts: 4 }, questsDay: '2026-11-01' } : {}
    const start: AppData = { ...emptyData('u-1'), onboardedAt: T0 - MIN, game: gameWith({ hearts: i % 6, heartsAt: T0 - 20 * MIN, ...before }) }
    let at = T0
    let data = start
    const steps = Array.from({ length: 12 }, (_v, n) => {
      at += Math.floor(r() * 25 * MIN)
      // Har to'rtinchi yozuv — oldingisining takrori (qayta yuborilgan hodisa).
      const last = data.attempts.at(-1)
      const row = n % 4 === 3 && last ? rowOf(last) : randomRow(r, n + 1, at, 'd1', 'u')
      const skill = pick(r, ['case', 'name', 'sound', 'contrast'])
      const now = Math.max(at, row[4]) + 500
      data = atTime(now, () => reducer(data, { type: 'letter-event', record: recordOf(row), skill }))
      return { row, skill, now }
    })
    return {
      name: `reducer ${i}`,
      start: { onboardedAt: start.onboardedAt, game: start.game },
      steps,
      out: { xp: data.xp, game: data.game, srs: data.srs, passedTests: data.path.passedTests, activity: data.activity, ids: data.attempts.map((a) => a.id) },
    }
  })
}

/** Ko'nikma holati qisqa ko'rinishda: `[birinchi natija, isbotlangan, keyingi savol, oxirgi savol]`. */
const brief = (s: SkillState) => [s.first, s.proven, s.next.id, s.last?.id ?? '']

/** Darsni tasodifiy yo'l bilan o'tish: har qadamda ekran mantig'ining natijasi yoziladi. */
function walkCases() {
  return Array.from({ length: 10 }, (_, i) => {
    const r = seeded(40 + i)
    // Aralashtirish uchun alohida qisqa ro'yxat: Android xuddi shu sonlarni oladi.
    const shuffle = Array.from({ length: 7 }, () => r())
    let k = 0
    const rand = () => shuffle[k++ % shuffle.length]!
    let run: LetterRun = newRun(LESSON, `sinov${i}`, rand)
    const started = run
    const attempts: AttemptRecord[] = []
    const srs: AppData['srs'] = {}
    let at = T0
    const steps = []
    for (let n = 0; n < 46; n++) {
      at += Math.floor((1 + r() * 9) * MIN * 0.5)
      const states = skillStates(LESSON, attempts, run.attemptId)
      const cur = run.part === 'practice' ? LESSON.practice[run.step] : undefined
      const state = run.part === 'test' ? states[run.step] : undefined
      const item: LetterItem | undefined = cur?.kind === 'item' ? cur.item : state?.next
      let answer: unknown = null
      if (item && r() < 0.85) {
        const mode: EventMode = cur?.kind === 'item' ? cur.mode : r() < 0.15 ? 'review' : 'test'
        const input = {
          run,
          item,
          optionId: r() < 0.6 ? item.answerId : pick(r, item.options).id,
          mode,
          helped: r() < 0.2,
          secondsSpent: Math.floor(r() * 20),
          at,
          completes: mode === 'test' && state && completesTask(states, state.skill) ? ('task' as const) : null,
        }
        const record = answerRecord({ lesson: LESSON, ...input })
        attempts.push(record)
        run = { ...run, seq: run.seq + 1 }
        answer = { itemId: item.id, optionId: input.optionId, mode, helped: input.helped, secondsSpent: input.secondsSpent, at, completes: input.completes, record }
      }
      const after = skillStates(LESSON, attempts, run.attemptId)
      const missed = after.find((s) => s.first !== 'none' && !s.proven)
      const back = run.part === 'result' && missed ? practiceStepFor(LESSON, missed.skill) : null
      const pos = back === null ? nextPosition(LESSON, run, after) : { part: 'practice' as const, step: back }
      // Takrorlash jadvali: har beshinchi qadamda bitta ko'nikma navbatga tushadi.
      if (n % 5 === 4) {
        const skill = after[Math.floor(n / 5) % 4]!.skill
        srs[letterSrsKey(LESSON.id, skill)] = { ...initialSrsState(at), dueAt: at + (n % 2 === 0 ? 0 : 60 * MIN) }
      }
      steps.push({
        run: { part: run.part, step: run.step, seq: run.seq },
        answer,
        states: after.map(brief),
        summary: practiceSummary(LESSON, attempts, run.attemptId),
        wrong: item ? firstWrongOption(attempts, run.attemptId, item) : null,
        progress: lessonProgress(LESSON, run),
        back,
        next: pos,
        dueAt: Object.fromEntries(Object.entries(srs).map(([key, s]) => [key, s.dueAt])),
        now: at,
        due: dueSkills(LESSON, srs, attempts, at).map((d) => [d.skill, d.item.id]),
      })
      run = { ...run, ...pos }
    }
    const again = reshuffle(run, LESSON.recovery, rand)
    return {
      name: `dars ${i}`,
      shuffle,
      started,
      steps,
      recoveryOrder: Object.fromEntries(LESSON.recovery.map((q) => [q.id, again.order[q.id]])),
    }
  })
}

export function makeLetterParity() {
  const labels = Object.fromEntries(allLetterItems(LESSON).flatMap((i) => i.options.map((o) => [`${i.id}/${o.id}`, optionLabel(o)])))
  return {
    lessonId: LESSON.id,
    doneKey: letterDoneKey(LESSON.id),
    labels,
    ids: idCases(),
    apply: applyCases(),
    merge: mergeCases(),
    reducer: reducerCases(),
    walks: walkCases(),
  }
}
