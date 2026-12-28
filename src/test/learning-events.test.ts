/**
 * Dars hodisalari qoidasi: yurak, XP va mukofotlar bir martadan, ustuvorlik
 * bilan. Shu holatlar `letter-parity.json` orqali Androidda ham tekshiriladi.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EVENTS_KEPT, applyLearningEvent, eventId, eventOf, eventsOf, letterDoneKey, letterSrsKey, type EventMode, type LearningEvent } from '../lib/learningEvents'
import { afterAttempt, dayCombo, refillHearts } from '../lib/gameCore'
import { XP_BOOST_MINUTES } from '../lib/gameConfig'
import { normalizeGame, settle } from '../lib/gameMeta'
import { mergeGame, mergeRemote, type RemoteSnapshot } from '../lib/merge'
import { reducer } from '../lib/reducer'
import { migrate } from '../lib/storage'
import { emptyData, emptyGame, type AppData, type AttemptRecord, type GameState } from '../lib/types'

const T0 = new Date(2026, 11, 26, 10, 0, 0).getTime()
const MIN = 60_000
const TASK = 'a0-p1-letter-a'

const ev = (n: number, p: Partial<LearningEvent> = {}): LearningEvent => {
  const e = { taskId: TASK, attemptId: 'try1', itemId: `a0-ex-p1-x${n}`, seq: n, mode: 'practice' as EventMode, completes: null, correct: true, helped: false, difficulty: 1, at: T0 + n * 1000, ...p }
  return { ...e, id: eventId(e) }
}
const game = (p: Partial<GameState> = {}): GameState => ({ ...emptyGame('2026-12-26'), heartsAt: T0, ...p })
const record = (e: LearningEvent): AttemptRecord => ({
  id: e.id, exerciseId: e.itemId, skill: 'vocabulary', level: 'A0', correct: e.correct, partial: e.correct ? (e.helped ? 0.5 : 1) : 0,
  difficulty: e.difficulty, secondsSpent: 5, source: 'practice', answerGiven: 'a', at: e.at,
})
const run = (g: GameState, list: LearningEvent[], rewarded = false) => list.reduce((s, e) => applyLearningEvent(s, e, rewarded).game, g)

describe('hodisa ID si', () => {
  it('yozuvdan to‘liq tiklanadi', () => {
    const e = ev(3, { mode: 'test', completes: 'task' })
    expect(eventOf(record(e))).toEqual(e)
    expect(e.id).toBe('le:a0-p1-letter-a:try1:a0-ex-p1-x3:3:test:task')
  })
  it('boshqa yoki buzilgan ID hodisa emas', () => {
    for (const id of ['att_1', 'le:a:b:c:1', 'le:a:b:c:0:test', 'le:a:b:c:1:exam', 'le:a:b:c:1:test:all', 'le:a:b:c:1:test:task:x'])
      expect(eventOf({ ...record(ev(1)), id }), id).toBeNull()
  })
})

describe('yurak qoidasi', () => {
  it('sinov misoli: 3 yurak, beshinchi to‘g‘ri javob darsni yakunlaydi → 4; qayta yuborish → 4; yangi xato → 3', () => {
    let g = run(game({ hearts: 3 }), [1, 2, 3, 4].map((n) => ev(n)))
    expect(g.hearts).toBe(3)
    const fifth = ev(5, { mode: 'test', completes: 'task' })
    const out = applyLearningEvent(g, fifth, false)
    expect([out.game.hearts, out.bonus, out.heartDelta]).toEqual([4, 'task', 1])
    expect(applyLearningEvent(out.game, fifth, true)).toEqual({ game: out.game, xp: 0, bonus: null, heartDelta: 0 })
    g = applyLearningEvent(out.game, ev(6, { correct: false }), true).game
    expect(g.hearts).toBe(3)
  })

  it.each([0, 1, 4, 5])('chegara: %i yurakda xato va mukofot 0–5 oralig‘ida qoladi', (h) => {
    expect(applyLearningEvent(game({ hearts: h }), ev(1, { correct: false }), false).game.hearts).toBe(Math.max(0, h - 1))
    const won = applyLearningEvent(game({ hearts: h }), ev(1, { completes: 'task' }), false)
    expect(won.game.hearts).toBe(Math.min(5, h + 1))
    expect(won.heartDelta).toBe(h === 5 ? 0 : 1)
  })

  it('namuna va tiklanish mashqida jarima, XP va ketma-ketlik yo‘q', () => {
    for (const mode of ['sample', 'recovery'] as const) {
      const g = game({ hearts: 2, combo: 3 })
      const out = applyLearningEvent(g, ev(1, { mode, correct: false }), false)
      expect([out.game.hearts, out.game.combo, out.xp]).toEqual([2, 3, 0])
    }
  })

  it('tiklanish mashqi yakunida bitta yurak, takror hisobiga yozilmaydi', () => {
    const out = applyLearningEvent(game({ hearts: 0, practiceReviews: 7 }), ev(4, { mode: 'recovery', completes: 'recovery' }), false)
    expect([out.game.hearts, out.bonus, out.game.practiceReviews]).toEqual([1, 'recovery', 7])
  })

  it('mustaqil yakun bir marta mukofotlanadi, yordam bilan yakun mukofotlanmaydi', () => {
    expect(applyLearningEvent(game({ hearts: 2 }), ev(1, { completes: 'task' }), true).game.hearts).toBe(2)
    expect(applyLearningEvent(game({ hearts: 2 }), ev(1, { completes: 'task', helped: true }), false).game.hearts).toBe(2)
  })

  it('ketma-ket 5 ta to‘g‘ri javobga +1; yordam bilan berilgan javob sanalmaydi, lekin uzmaydi', () => {
    const g = run(game({ hearts: 2 }), [ev(1), ev(2), ev(3, { helped: true }), ev(4), ev(5)])
    expect([g.combo, g.hearts]).toEqual([4, 2])
    expect(applyLearningEvent(g, ev(6), false)).toMatchObject({ bonus: 'streak', heartDelta: 1 })
  })

  it('8 ta takrorlashga +1, ortiqchasi keyingi hisobga o‘tadi', () => {
    const list = Array.from({ length: 9 }, (_, i) => ev(i + 1, { mode: 'review', helped: true }))
    const g = run(game({ hearts: 1 }), list)
    expect([g.hearts, g.practiceReviews, g.today.reviews]).toEqual([2, 1, 9])
  })

  it('bir hodisada bir nechta shart bajarilsa bitta yurak; boshqalari ham hisoblangan', () => {
    const g = game({ hearts: 1, combo: 4, practiceReviews: 7 })
    const out = applyLearningEvent(g, ev(1, { mode: 'review', completes: 'task' }), false)
    expect([out.game.hearts, out.bonus, out.game.practiceReviews, out.game.combo]).toEqual([2, 'task', 0, 5])
    expect(applyLearningEvent(game({ hearts: 1, combo: 4, practiceReviews: 7 }), ev(1, { mode: 'review' }), false).bonus).toBe('reviews')
  })

  it('to‘la yurakda bonus qarz bo‘lib qolmaydi', () => {
    const g = run(game({ hearts: 5, combo: 4 }), [ev(1), ev(2, { correct: false })])
    expect(g.hearts).toBe(4)
  })
})

describe('taymer', () => {
  it.each([[29, 2], [30, 3], [60, 4], [90, 5], [300, 5]])('2 yurak, %i daqiqadan keyin %i ta', (m, h) => {
    const g = game({ hearts: 2 })
    const a = refillHearts(g, T0 + m * MIN)
    expect(a.hearts).toBe(h)
    expect(refillHearts(a, T0 + m * MIN)).toBe(a) // qayta ochish ikkinchi marta bermaydi
  })

  it('hisob yuraklar 5 dan tushgan paytdan yuradi: keyingi xato uni qaytadan boshlamaydi', () => {
    const first = ev(1, { correct: false, at: T0 })
    const second = ev(2, { correct: false, at: T0 + 20 * MIN })
    const g = run(game({ hearts: 5, heartsAt: T0 - 500 * MIN }), [first, second])
    expect([g.hearts, g.heartsAt]).toEqual([3, T0])
    expect(refillHearts(g, T0 + 30 * MIN).hearts).toBe(4)
  })

  it('to‘la holatda vaqt jamlanmaydi', () => {
    const g = applyLearningEvent(game({ hearts: 5, heartsAt: T0 - 500 * MIN }), ev(1, { correct: false, at: T0 }), false).game
    expect(refillHearts(g, T0 + 29 * MIN).hearts).toBe(4)
  })
})

describe('reducer: letter-event', () => {
  const start = (p: Partial<GameState> = {}): AppData => ({ ...emptyData('u1'), game: { ...emptyGame(), ...p } })
  const now = Date.now()
  const at = (n: number, p: Partial<LearningEvent> = {}) => record(ev(n, { at: now + n, ...p }))

  it('bir xil hodisa ikki marta kelsa XP, yurak va tarix bir marta o‘zgaradi', () => {
    const r = at(1, { correct: false })
    const once = reducer(start({ hearts: 4, heartsAt: now }), { type: 'letter-event', record: r, skill: 'name' })
    const twice = reducer(once, { type: 'letter-event', record: r, skill: 'name' })
    expect(twice).toBe(once)
    expect([once.game.hearts, once.attempts.length, once.xp]).toEqual([3, 1, 1])
  })

  it('xato ko‘nikma takrorlash jadvaliga tushadi, so‘z sifatida sanalmaydi', () => {
    const wrong = reducer(start(), { type: 'letter-event', record: at(1, { correct: false, mode: 'test' }), skill: 'sound' })
    const key = letterSrsKey(TASK, 'sound')
    expect(wrong.srs[key]!.dueAt).toBeGreaterThan(now)
    const fixed = reducer(wrong, { type: 'letter-event', record: at(2, { mode: 'review' }), skill: 'sound' })
    expect(fixed.srs[key]!.intervalDays).toBeGreaterThanOrEqual(1)
    expect(reducer(start(), { type: 'letter-event', record: at(3, { mode: 'test' }), skill: 'sound' }).srs).toEqual({})
  })

  it('dars yakuni belgisi va mukofot bir marta', () => {
    const a = reducer(start({ hearts: 2, heartsAt: now }), { type: 'letter-event', record: at(1, { mode: 'test', completes: 'task' }), skill: 'case' })
    expect(a.path.passedTests[letterDoneKey(TASK)]).toBe(100)
    expect([a.game.hearts, a.xp]).toEqual([3, 8 + 10])
    const b = reducer(a, { type: 'letter-event', record: at(2, { attemptId: 'try2', mode: 'test', completes: 'task' }), skill: 'case' })
    expect([b.game.hearts, b.xp]).toEqual([3, 18 + 8])
  })
})

describe('ikki qurilma', () => {
  const now = Date.now()
  const base = (): AppData => ({ ...emptyData('u1'), xp: 100, onboardedAt: 1, game: { ...emptyGame(), hearts: 3, heartsAt: now - 1000 } })
  const answer = (d: AppData, n: number, p: Partial<LearningEvent> = {}) => reducer(d, { type: 'letter-event', record: record(ev(n, { at: now + n, ...p })), skill: 'name' })
  const snapshot = (d: AppData): RemoteSnapshot => ({
    settings: null, plan: { path: d.path, xp: d.xp, game: d.game, onboardedAt: 1 }, attempts: d.attempts, srs: d.srs, activity: d.activity, writing: [], speaking: [], mockAttempts: [],
  })

  it('oflayn javoblar har biri bir martadan hisoblanadi va ikkala qurilma bir xil natijaga keladi', () => {
    const phone = answer(answer(base(), 1, { attemptId: 'ph', correct: false }), 2, { attemptId: 'ph' })
    const web = answer(base(), 3, { attemptId: 'wb', correct: false })
    const a = mergeRemote(phone, snapshot(web))
    const b = mergeRemote(web, snapshot(phone))
    for (const d of [a, b]) expect([d.game.hearts, d.xp, d.attempts.length, d.game.today.attempts]).toEqual([1, 100 + 1 + 8 + 1, 3, 3])
    // Qayta birlashtirish hech narsa qo'shmaydi.
    const again = mergeRemote(a, snapshot(b))
    expect([again.game.hearts, again.xp, again.game.today.attempts]).toEqual([1, 110, 3])
  })

  it('bitta dars ikki qurilmada oflayn yakunlansa mukofot bir marta', () => {
    const done = { mode: 'test' as const, completes: 'task' as const }
    const phone = answer(base(), 1, { attemptId: 'ph', ...done })
    const web = answer(base(), 2, { attemptId: 'wb', ...done })
    for (const d of [mergeRemote(phone, snapshot(web)), mergeRemote(web, snapshot(phone))]) expect([d.game.hearts, d.xp]).toEqual([4, 100 + 8 + 8 + 10])
  })

  it('server mukofotni boshqa hodisaga bergan bo‘lsa, shu hodisa mukofotsiz hisoblanadi', () => {
    const e = ev(1, { attemptId: 'wb', at: now + 1, mode: 'test', completes: 'task' })
    const remote = { ...snapshot(base()), attempts: [record(e)] }
    expect(mergeRemote(base(), remote).game.hearts).toBe(4)
    expect(mergeRemote(base(), { ...remote, rewards: { [TASK]: 'le:boshqa' } }).game.hearts).toBe(3)
  })

  it('yangi qurilmada yurak va kunlik hisob serverdan olinadi', () => {
    const used = answer(answer(base(), 1, { correct: false }), 2, { correct: false })
    const fresh = mergeRemote(emptyData('u1'), snapshot(used))
    expect([fresh.game.hearts, fresh.xp, fresh.game.today.attempts]).toEqual([1, 102, 2])
  })

  it('hodisalarni bilmaydigan eski mijoz nusxasidagi javoblar ikkinchi marta sanalmaydi', () => {
    const d = answer(base(), 1)
    const old = { ...d.game, changedAt: undefined, events: undefined, eventsFloor: undefined, heartsAt: now + 5 } as unknown as GameState
    const out = mergeRemote(base(), { ...snapshot(d), plan: { ...snapshot(d).plan!, game: old } })
    expect(out.xp).toBe(108)
    const upgraded = migrate({ ...d, game: { ...old, heartsAt: now - 1000 } })
    expect(mergeRemote(upgraded, snapshot(d)).xp).toBe(108)
  })
})

/** Vaqt oralig'i katta bo'lgan holatlar: har javob o'z paytida yoziladi, keyin ikki nusxa birlashadi. */
describe('kechikib kelgan javoblar', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'] }))
  afterEach(() => void vi.useRealTimers())

  const HOUR = 60 * MIN
  const start = (p: Partial<GameState> = {}): AppData => ({ ...emptyData('u1'), onboardedAt: 1, game: { ...emptyGame('2026-12-26'), heartsAt: T0 - 100 * MIN, ...p } })
  const play = (d: AppData, list: LearningEvent[]) =>
    list.reduce((s, e) => {
      vi.setSystemTime(e.at)
      return reducer(s, { type: 'letter-event', record: record(e), skill: 'name' })
    }, d)
  const wrong = (n: number, at: number, attemptId: string) => ev(n, { at, attemptId, correct: false })
  const right = (n: number, at: number, attemptId: string) => ev(n, { at, attemptId, helped: true })
  const snap = (d: AppData): RemoteSnapshot => ({
    settings: null, plan: { path: d.path, xp: d.xp, game: d.game, onboardedAt: 1 }, attempts: d.attempts, srs: d.srs, activity: d.activity, writing: [], speaking: [], mockAttempts: [],
  })
  /** Ikkala yo'nalishda birlashtiradi, yana bir almashuv natijani o'zgartirmasligini ham tekshiradi. */
  const both = (phone: AppData, web: AppData, now: number) => {
    vi.setSystemTime(now)
    const a = mergeRemote(phone, snap(web))
    const b = mergeRemote(web, snap(phone))
    const brief = (d: AppData) => [d.game.hearts, d.game.heartsAt, d.xp]
    expect(brief(b)).toEqual(brief(a))
    for (const again of [mergeRemote(a, snap(b)), mergeRemote(a, snap(web)), mergeRemote(b, snap(phone)), mergeRemote(web, snap(a)), mergeRemote(phone, snap(b))]) expect(brief(again)).toEqual(brief(a))
    return a.game
  }
  const five = (at: number, id: string) => [1, 2, 3, 4, 5].map((n) => wrong(n, at + n * MIN, id))

  it('ertalabki xatolar kechqurungi yuraklarni olmaydi: ular allaqachon tiklangan', () => {
    const g = both(play(start(), five(T0, 'ph')), play(start(), [wrong(6, T0 + 6 * HOUR, 'wb')]), T0 + 6 * HOUR + MIN)
    expect([g.hearts, g.heartsAt]).toEqual([4, T0 + 6 * HOUR])
  })

  it('qisman tiklangan bo‘lsa faqat qolgani olinadi', () => {
    // 10:01 da 0 ga yaqinlashadi, 11:01 gacha ikkitasi qaytadi, vebdagi xato bittasini oladi.
    const g = both(play(start(), five(T0, 'ph')), play(start(), [wrong(6, T0 + 61 * MIN, 'wb')]), T0 + 62 * MIN)
    expect([g.hearts, g.heartsAt]).toEqual([1, T0 + 61 * MIN])
  })

  it('ikkala qurilmada yuraklar tugagan bo‘lsa tiklangani ikkinchi marta olinmaydi', () => {
    const g = both(play(start(), five(T0, 'ph')), play(start(), [...five(T0 + 10 * MIN, 'wb'), right(6, T0 + 80 * MIN, 'wb')]), T0 + 81 * MIN)
    expect(g.hearts).toBe(2)
  })

  it('oflayn olingan yurak birlashganda yo‘qolmaydi, to‘la yurakdagisi esa qarz bo‘lmaydi', () => {
    const bonus = ev(1, { at: T0, attemptId: 'ph', mode: 'recovery', completes: 'recovery' })
    const later = [right(2, T0 + 10 * MIN, 'wb')]
    const low = start({ hearts: 2, heartsAt: T0 - 5 * MIN })
    expect(both(play(low, [bonus]), play(low, later), T0 + 11 * MIN).hearts).toBe(3)
    expect(both(play(start(), [bonus]), play(start(), [wrong(2, T0 + 10 * MIN, 'wb')]), T0 + 11 * MIN).hearts).toBe(4)
    const streak = [1, 2, 3, 4, 5].map((n) => ev(n, { at: T0 + n * 1000, attemptId: 'ph' }))
    expect(both(play(low, streak), play(low, later), T0 + 11 * MIN).hearts).toBe(3)
  })

  it('ikki qurilmada bo‘lib berilgan javoblar bitta qurilmada berilgandek hisoblanadi', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    const diffs = Array.from({ length: 400 }, () => {
      const base = start({ hearts: Math.floor(rnd() * 6), heartsAt: T0 - Math.floor(rnd() * 29) * MIN })
      let at = T0
      const all = Array.from({ length: 3 + Math.floor(rnd() * 9) }, (_, i) => {
        at += 1000 + Math.floor(rnd() * 25 * MIN)
        const dev = rnd() < 0.5 ? 'ph' : 'wb'
        const kind = rnd()
        return kind < 0.55 ? wrong(i + 1, at, dev) : kind < 0.8 ? right(i + 1, at, dev) : ev(i + 1, { at, attemptId: dev, mode: 'recovery', completes: 'recovery' })
      })
      const of = (dev: string) => play(base, all.filter((e) => e.attemptId === dev))
      return both(of('ph'), of('wb'), at + MIN).hearts - play(base, all).game.hearts
    })
    // Ikkala qurilmada soat qaytadan boshlangan bo'lsa ajralish paytidagi sonni aniq topib
    // bo'lmaydi: bunda farq faqat o'quvchi foydasiga va juda kam uchraydi.
    expect(Math.min(...diffs)).toBe(0)
    expect(diffs.filter((d) => d !== 0).length).toBeLessThanOrEqual(8)
  })
})

describe('kun, soat va byust chegaralari', () => {
  it('kecha bajarilgan vazifa bugungisini bajarilgan qilib qo‘ymaydi', () => {
    const quest = (id: string) => ({ id, at: T0 })
    const day = (d: string, ids: string[]): GameState => ({ ...emptyGame(d), heartsAt: T0, questsDone: ids.map(quest) })
    const ids = (g: GameState) => g.questsDone.map((q) => q.id)
    expect(ids(mergeGame(day('2026-12-27', ['b']), day('2026-12-26', ['a'])))).toEqual(['b'])
    expect(ids(mergeGame(day('2026-12-26', ['a']), day('2026-12-27', ['b'])))).toEqual(['b'])
    expect(ids(mergeGame(day('2026-12-27', ['a']), day('2026-12-27', ['b']))).sort()).toEqual(['a', 'b'])
  })

  it('soati oldinda bo‘lgan qurilma yozgan vaqt hozirgi paytga keltiriladi', () => {
    const ahead = T0 + 24 * 60 * MIN
    const future = game({ hearts: 1, heartsAt: ahead, changedAt: ahead, eventsFloor: ahead })
    const g = normalizeGame(future, '2026-12-26', T0)
    expect([g.heartsAt, g.changedAt, g.eventsFloor]).toEqual([T0, T0, T0])
    // Ilova ochiq turganda soat to'g'rilansa ham: yurak tiklanadi, yangi javob hisoblanadi.
    const live = settle({ ...emptyData('u1'), game: future }, T0, '2026-12-26').game
    expect(refillHearts(live, T0 + 30 * MIN).hearts).toBe(2)
    expect(applyLearningEvent(live, ev(1, { at: T0 + 1000 }), false).xp).toBeGreaterThan(0)
  })

  it('tun yarmi harf darsidagi ketma-ketlikni uzmaydi, boshqa mashqlarda kun noldan boshlanadi', () => {
    const night = settle({ ...emptyData('u1'), game: game({ hearts: 3, combo: 4 }) }, T0 + MIN, '2026-12-27').game
    expect(night.today).toMatchObject({ day: '2026-12-27', attempts: 0 })
    const out = applyLearningEvent(night, ev(1, { at: T0 + 2 * MIN }), false)
    expect([out.bonus, out.game.combo]).toEqual(['streak', 5])
    expect([dayCombo(night), afterAttempt(night, true, 'practice', 8, T0 + 2 * MIN).combo]).toEqual([0, 1])
  })

  it('byust sotib olinishidan oldingi javobga ikki barobar XP berilmaydi', () => {
    const g = game({ boostUntil: T0 + XP_BOOST_MINUTES * MIN })
    const xp = (at: number) => applyLearningEvent(g, ev(1, { at }), false).xp
    expect([xp(T0 - 1), xp(T0), xp(T0 + XP_BOOST_MINUTES * MIN - 1), xp(T0 + XP_BOOST_MINUTES * MIN)]).toEqual([8, 16, 16, 8])
  })
})

describe('hodisalar ro‘yxati', () => {
  it('chegaradan oshganda eskilari tushadi, lekin hisoblangan bo‘lib qoladi', () => {
    const list = Array.from({ length: EVENTS_KEPT + 5 }, (_, i) => ev(i + 1))
    const g = run(game({ hearts: 5 }), list)
    expect(Object.keys(g.events)).toHaveLength(EVENTS_KEPT)
    expect(applyLearningEvent(g, list[0]!, false).game).toBe(g)
    expect(normalizeGame(JSON.parse(JSON.stringify(g)) as GameState, '2026-12-26')).toEqual(g)
  })
  it('vaqt tartibida o‘qiladi', () => {
    expect(eventsOf([record(ev(3)), { ...record(ev(1)), id: 'att_9' }, record(ev(2))]).map((e) => e.seq)).toEqual([2, 3])
  })
})
