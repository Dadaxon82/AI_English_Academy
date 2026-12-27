package com.dadaxon.aienglishacademy.domain

import com.dadaxon.aienglishacademy.data.AttemptRecord
import com.dadaxon.aienglishacademy.data.GameConfig
import com.dadaxon.aienglishacademy.data.GameState
import com.dadaxon.aienglishacademy.data.SrsState
import com.dadaxon.aienglishacademy.data.todayKey
import kotlin.math.max

/**
 * Dars hodisalari — yurak, XP va takror hisobining yagona qoidasi (A0 harf
 * darslari uchun taklif qilingan qoida; boshqa darslar eski [GameLogic]
 * qoidasida qoladi).
 *
 * MANBA: veb `src/lib/learningEvents.ts`. Ikkalasi bitta fixture bilan
 * tekshiriladi (`letter-parity.json`, `LetterParityTest`).
 *
 * Bitta javob = bitta hodisa = `exercise_attempts` dagi bitta satr. Hodisaning
 * muhim qismi uning ID sida turadi, qayta yuborilganda ID o'zgarmaydi:
 *
 *   le:<darsID>:<urinishID>:<savolID>:<tartib>:<rejim>[:<yakun>]
 */
object EventMode {
    /** A0 dagi birinchi namuna: jarimasiz, dalil emas. */
    const val SAMPLE = "sample"
    const val PRACTICE = "practice"
    const val TEST = "test"

    /** Bepul tiklanish mashqi. */
    const val RECOVERY = "recovery"
    const val REVIEW = "review"

    val ALL = listOf(SAMPLE, PRACTICE, TEST, RECOVERY, REVIEW)
}

/** `TASK` — dars birinchi marta mustaqil yakunlandi; `RECOVERY` — tiklanish mashqi tugadi. */
object Completes {
    const val TASK = "task"
    const val RECOVERY = "recovery"
}

object BonusKind {
    const val RECOVERY = "recovery"
    const val TASK = "task"
    const val REVIEWS = "reviews"
    const val STREAK = "streak"
}

data class LearningEvent(
    val id: String,
    val taskId: String,
    val attemptId: String,
    val itemId: String,
    val seq: Int,
    val mode: String,
    val completes: String?,
    val correct: Boolean,
    /** Javob yordam bilan berildi: to'g'ri bo'lsa ham mustaqil dalil emas. */
    val helped: Boolean,
    val difficulty: Int,
    val at: Long,
)

/** Hodisa qo'llangandan keyingi holat. */
data class EventOutcome(
    val game: GameState,
    val xp: Int,
    /** Shu hodisa uchun berilgan (yoki to'la yurakda yopilgan) bonus — [BonusKind]. */
    val bonus: String?,
    val heartDelta: Int,
)

/** Bitta qurilmadagi (yoki serverdagi) hisob. */
data class Ledger(val game: GameState, val xp: Int, val passedTests: Map<String, Int>)

object LearningEvents {
    private const val PREFIX = "le"
    private const val LETTER_KEY = "letter:"
    private val SEQ = Regex("""^[1-9]\d*$""")

    /** `events` ro'yxatining uzunligi. Undan eskilari `eventsFloor` bilan qoplanadi. */
    const val EVENTS_KEPT = 200

    fun eventId(taskId: String, attemptId: String, itemId: String, seq: Int, mode: String, completes: String?): String =
        listOfNotNull(PREFIX, taskId, attemptId, itemId, seq.toString(), mode, completes).joinToString(":")

    /** Harf darsi hodisasimi? Umumiy mashq urinishlari bu yerga tushmaydi. */
    fun isLearningEventId(id: String): Boolean = id.startsWith("$PREFIX:")

    /** Urinish satridan hodisani tiklash. Boshqa turdagi yoki buzilgan satr — `null`. */
    fun eventOf(a: AttemptRecord): LearningEvent? {
        if (!isLearningEventId(a.id)) return null
        val p = a.id.split(":")
        if (p.size !in 6..7 || p[5] !in EventMode.ALL || !SEQ.matches(p[4])) return null
        val completes = p.getOrNull(6)
        if (completes != null && completes != Completes.TASK && completes != Completes.RECOVERY) return null
        return LearningEvent(
            id = a.id,
            taskId = p[1],
            attemptId = p[2],
            itemId = p[3],
            seq = p[4].toIntOrNull() ?: return null,
            mode = p[5],
            completes = completes,
            correct = a.correct,
            helped = a.correct && a.partial < 1.0,
            difficulty = a.difficulty,
            at = a.at,
        )
    }

    /** Vaqt tartibida, bir xil paytda — raqami bo'yicha. */
    fun eventsOf(attempts: List<AttemptRecord>): List<LearningEvent> =
        attempts.mapNotNull(::eventOf).sortedWith(compareBy({ it.at }, { it.seq }))

    private fun isFree(e: LearningEvent) = e.mode == EventMode.SAMPLE || e.mode == EventMode.RECOVERY

    /** Namuna va tiklanish mashqi javobimi: XP, jarima va xatolar ro'yxatiga kirmaydi. */
    fun isFreeAttempt(a: AttemptRecord): Boolean = eventOf(a)?.let(::isFree) ?: false

    /** Daraja dalili va umumiy statistikaga harf darslari javoblari kirmaydi. */
    fun withoutLetterEvents(attempts: List<AttemptRecord>): List<AttemptRecord> = attempts.filter { !isLearningEventId(it.id) }

    /** Holatning oxirgi o'zgarish vaqti: ikki nusxadan qaysi biri yangiligini bildiradi. */
    fun gameChangedAt(g: GameState): Long = max(g.changedAt, g.heartsAt)

    /**
     * Hodisalarni bilmaydigan eski mijoz nusxasi: undagi hisob oxirgi o'zgarishgacha
     * (va ma'lum bo'lsa [at] gacha) to'liq deb olinadi — bir javobni ikki marta
     * sanashdan ko'ra ehtiyotkor.
     */
    fun withLegacyFloor(g: GameState, at: Long = 0L): GameState =
        g.copy(events = emptyMap(), eventsFloor = maxOf(g.eventsFloor, gameChangedAt(g), at))

    fun eventApplied(g: GameState, e: LearningEvent): Boolean = g.events.containsKey(e.id) || e.at <= g.eventsFloor

    private fun remember(g: GameState, ids: Map<String, Long>): GameState {
        val all = g.events + ids
        if (all.size <= EVENTS_KEPT) return g.copy(events = all)
        val list = all.entries.sortedWith(compareBy({ it.value }, { it.key }))
        val cut = list.size - EVENTS_KEPT
        return g.copy(
            events = list.drop(cut).associate { it.key to it.value },
            eventsFloor = max(g.eventsFloor, list[cut - 1].value),
        )
    }

    /** Dars shu hodisa bilan mustaqil yakunlandimi ([rewarded] — bir martalik mukofot oldin berilgan). */
    fun finishesTask(e: LearningEvent, rewarded: Boolean): Boolean =
        e.completes == Completes.TASK && e.correct && !e.helped && !rewarded

    /** XP miqdori amaldagi konfiguratsiyadan: bepul rejimda 0, yakunda dars bonusi. */
    private fun eventXp(g: GameState, e: LearningEvent, rewarded: Boolean): Int {
        if (isFree(e)) return 0
        return GameLogic.xpGain(g, e.correct, e.difficulty, e.at) + (if (finishesTask(e, rewarded)) GameConfig.LESSON_BONUS_XP else 0)
    }

    /**
     * Bitta hodisani qo'llash.
     *
     *  - takror kelgan hodisa: hech narsa o'zgarmaydi;
     *  - vaqt bo'yicha tiklanish yuraklar 5 dan tushgan paytdan yuradi, keyingi
     *    xato yoki bonus uni qaytadan boshlamaydi;
     *  - bonus ustuvorligi: tiklanish mashqi → mustaqil yakun → 8 takror → 5
     *    ketma-ket. Bitta hodisaga ko'pi bilan bitta yurak, qolgan shartlar ham
     *    bajarilgan hisoblanadi, to'la yurakda qarz yozilmaydi.
     */
    fun apply(g: GameState, e: LearningEvent, rewarded: Boolean): EventOutcome {
        if (eventApplied(g, e)) return EventOutcome(g, 0, null, 0)
        // Boshqa qurilmadan kechikib kelgan javob hozirgi ketma-ketlikni o'zgartirmaydi.
        val late = e.at < g.changedAt
        val xp = eventXp(g, e, rewarded)
        val reviewed = e.mode == EventMode.REVIEW
        var n = GameLogic.bumpToday(GameLogic.refillHearts(g, e.at), xp = xp, attempts = 1, reviews = if (reviewed) 1 else 0)
        val before = n.hearts

        var streak = false
        var reviews = false
        if (!isFree(e)) {
            if (!e.correct) {
                n = n.copy(
                    hearts = max(0, n.hearts - GameConfig.HEARTS_COST_WRONG),
                    heartsAt = if (n.hearts == GameConfig.HEARTS_MAX) e.at else n.heartsAt,
                    combo = if (late) n.combo else 0,
                )
            } else if (!e.helped && !late) {
                n = n.copy(combo = n.combo + 1)
                streak = n.combo % GameConfig.HEART_COMBO_STREAK == 0
            }
            if (reviewed) {
                val count = n.practiceReviews + 1
                reviews = count >= GameConfig.HEART_PRACTICE_REVIEWS
                n = n.copy(practiceReviews = if (reviews) count - GameConfig.HEART_PRACTICE_REVIEWS else count)
            }
        }

        val bonus = when {
            e.completes == Completes.RECOVERY && e.correct -> BonusKind.RECOVERY
            finishesTask(e, rewarded) -> BonusKind.TASK
            reviews -> BonusKind.REVIEWS
            streak -> BonusKind.STREAK
            else -> null
        }
        if (bonus != null && n.hearts < GameConfig.HEARTS_MAX) n = n.copy(hearts = n.hearts + 1)
        n = remember(n.copy(changedAt = max(n.changedAt, e.at)), mapOf(e.id to e.at))
        return EventOutcome(n, xp, bonus, n.hearts - before)
    }

    /* ------------------------------ kalitlar ------------------------------ */

    /** `passedTests` kaliti: dars birinchi marta mustaqil yakunlangani (bir martalik mukofot belgisi). */
    fun letterDoneKey(taskId: String): String = LETTER_KEY + taskId

    /** `srs` kaliti: xato qilingan ko'nikma ham so'zlar kabi oraliqli takrorlanadi. */
    fun letterSrsKey(taskId: String, skill: String): String = "$LETTER_KEY$taskId:$skill"

    /** Takrorlash yozuvi so'zmi (harf ko'nikmasi «o'rganilgan so'z» sifatida sanalmaydi). */
    fun isWordSrs(id: String): Boolean = !id.startsWith(LETTER_KEY)

    /** So'zlar statistikasi uchun: harf ko'nikmalari so'z hisoblanmaydi. */
    fun wordSrs(srs: Map<String, SrsState>): List<SrsState> = srs.filterKeys(::isWordSrs).values.toList()

    /* ------------------------- ikki nusxani birlashtirish ------------------------- */

    /**
     * Har bir hodisani yurak, kunlik hisob va XP ga BIR MARTADAN kiritish. Uch
     * hisob turli nusxadan olingani uchun har biri o'z nusxasida yo'q hodisalarni
     * qo'shadi.
     *
     * [merged] — qolgan maydonlari birlashtirilgan holat, [hearts] — yurak hisobi
     * olinadigan nusxa (yangirog'i), [today] — kunlik hisob olinadigan nusxa,
     * [xp] — umumiy XP olinadigan nusxa (kattarog'i), [events] — ikkala nusxadagi
     * javoblar vaqt tartibida, [rewards] — server tasdiqlagan bir martalik
     * mukofotlar (darsID → hodisa ID si).
     */
    fun mergeLedgers(
        merged: GameState,
        hearts: Ledger,
        today: Ledger,
        xp: Ledger,
        events: List<LearningEvent>,
        rewards: Map<String, String>,
    ): Pair<GameState, Int> {
        val from = hearts.game
        fun rewardedIn(done: Set<String>, e: LearningEvent): Boolean {
            val granted = rewards[e.taskId]
            return done.contains(letterDoneKey(e.taskId)) || (granted != null && granted != e.id)
        }

        var g = merged.copy(
            hearts = from.hearts,
            heartsAt = from.heartsAt,
            combo = from.combo,
            practiceReviews = from.practiceReviews,
            changedAt = from.changedAt,
            events = from.events,
            eventsFloor = from.eventsFloor,
        )
        val heartsDone = hearts.passedTests.keys.toHashSet()
        for (e in events) {
            if (eventApplied(g, e)) continue
            g = apply(g, e, rewardedIn(heartsDone, e)).game
            if (finishesTask(e, false)) heartsDone.add(letterDoneKey(e.taskId))
        }

        var total = xp.xp
        val xpDone = xp.passedTests.keys.toHashSet()
        var day = g.copy(today = today.game.today)
        for (e in events) {
            val gained = eventXp(g, e, rewardedIn(xpDone, e))
            if (!eventApplied(xp.game, e)) {
                total += gained
                if (finishesTask(e, false)) xpDone.add(letterDoneKey(e.taskId))
            }
            if (!eventApplied(today.game, e) && todayKey(e.at) == day.today.day) {
                day = GameLogic.bumpToday(day, xp = gained, attempts = 1, reviews = if (e.mode == EventMode.REVIEW) 1 else 0)
            }
        }
        // Uch nusxaning birida hisoblangan hodisa endi hammasida hisoblangan.
        return remember(day, today.game.events + xp.game.events) to total
    }
}
