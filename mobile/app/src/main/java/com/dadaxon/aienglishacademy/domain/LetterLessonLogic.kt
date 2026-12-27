package com.dadaxon.aienglishacademy.domain

import com.dadaxon.aienglishacademy.data.AttemptRecord
import com.dadaxon.aienglishacademy.data.LetterContent
import com.dadaxon.aienglishacademy.data.LetterItem
import com.dadaxon.aienglishacademy.data.LetterLesson
import com.dadaxon.aienglishacademy.data.LetterOption
import com.dadaxon.aienglishacademy.data.LetterPart
import com.dadaxon.aienglishacademy.data.LetterRun
import com.dadaxon.aienglishacademy.data.LetterSkills
import com.dadaxon.aienglishacademy.data.SrsState

/**
 * Harf darsining SOF mantig'i: variantlar tartibi, birinchi natija, dalillar va
 * keyingi savol. Hammasi javoblar tarixidan hisoblanadi, shuning uchun ekran
 * qayta ochilganda holat o'zi tiklanadi.
 *
 * MANBA: veb `src/lib/letterLesson.ts`. Natijalar tengligi `LetterParityTest` da.
 */
enum class SkillResult {
    INDEPENDENT,
    HELPED,
    WRONG,

    /** Javob yo'q — «dalil yetarli emas». */
    NONE,
}

data class SkillState(
    val skill: String,
    /** Shu urinishdagi BIRINCHI natija: keyingi savollar uni o'zgartirmaydi. */
    val first: SkillResult,
    /** Shu urinishda mustaqil to'g'ri javob bormi. */
    val proven: Boolean,
    /** Keyingi test savoli (hali berilmagani, tugasa boshidan). */
    val next: LetterItem,
    /** Oxirgi javob berilgan savol: izohi natija sahifasida chiqadi. */
    val last: LetterItem?,
)

data class DueSkill(val skill: String, val item: LetterItem)

object LetterLessonLogic {
    private const val ID_CHARS = "0123456789abcdefghijklmnopqrstuvwxyz"

    /** Tasodifiy urinish ID si: hodisa ID si butun bazada takrorlanmasligi kerak. */
    fun newAttemptId(now: Long = System.currentTimeMillis(), rand: () -> Double = Math::random): String =
        now.toString(36) + String(CharArray(8) { ID_CHARS[(rand() * ID_CHARS.length).toInt()] })

    private fun shuffled(ids: List<String>, rand: () -> Double): List<String> {
        val out = ids.toMutableList()
        for (i in out.lastIndex downTo 1) {
            val j = (rand() * (i + 1)).toInt()
            val tmp = out[i]
            out[i] = out[j]
            out[j] = tmp
        }
        return out
    }

    private fun orderOf(items: List<LetterItem>, rand: () -> Double): Map<String, List<String>> =
        items.associate { i -> i.id to shuffled(i.options.map { it.id }, rand) }

    /** Yangi urinish: har savolning variantlari BIR marta aralashtiriladi va shu tartib saqlanadi. */
    fun newRun(lesson: LetterLesson, attemptId: String, rand: () -> Double = Math::random): LetterRun =
        LetterRun(attemptId = attemptId, order = orderOf(lesson.allItems, rand))

    /** Shu savollar yangi urinishda beriladi (tiklanish mashqi, takrorlash): tartibi ham yangi. */
    fun reshuffle(run: LetterRun, items: List<LetterItem>, rand: () -> Double = Math::random): LetterRun =
        run.copy(order = run.order + orderOf(items, rand))

    /** Variantlar saqlangan tartibda. Kontent yangilanib ID mos kelmasa asl tartib olinadi. */
    fun optionsInOrder(item: LetterItem, run: LetterRun): List<LetterOption> {
        val ids = run.order[item.id] ?: return item.options
        val list = ids.mapNotNull { id -> item.options.firstOrNull { it.id == id } }
        return if (list.size == ids.size && ids.size == item.options.size) list else item.options
    }

    private fun resultOf(e: LearningEvent): SkillResult = when {
        !e.correct -> SkillResult.WRONG
        e.helped -> SkillResult.HELPED
        else -> SkillResult.INDEPENDENT
    }

    fun testItems(lesson: LetterLesson, skill: String): List<LetterItem> = lesson.test.first { it.skill == skill }.items

    fun skillStates(lesson: LetterLesson, attempts: List<AttemptRecord>, attemptId: String): List<SkillState> {
        val events = LearningEvents.eventsOf(attempts)
            .filter { it.taskId == lesson.id && it.attemptId == attemptId && it.mode == EventMode.TEST }
        return LetterSkills.ALL.map { skill ->
            val items = testItems(lesson, skill)
            val mine = events.filter { e -> items.any { it.id == e.itemId } }
            SkillState(
                skill = skill,
                first = mine.firstOrNull()?.let(::resultOf) ?: SkillResult.NONE,
                proven = mine.any { resultOf(it) == SkillResult.INDEPENDENT },
                next = items[mine.size % items.size],
                last = items.firstOrNull { it.id == mine.lastOrNull()?.itemId },
            )
        }
    }

    /**
     * Mashqdagi savolning birinchi xato varianti (hali yakunlanmagan bo'lsa) yoki
     * `null`. To'g'ri javob ham, ikkinchi xato ham savolni yakunlaydi: keyingi
     * safar u yana boshidan beriladi.
     */
    fun firstWrongOption(content: LetterContent, attempts: List<AttemptRecord>, attemptId: String, item: LetterItem): String? {
        var wrong: String? = null
        for (a in attempts) {
            val e = LearningEvents.eventOf(a) ?: continue
            if (e.attemptId != attemptId || e.itemId != item.id) continue
            wrong = if (e.correct || wrong != null) null else item.options.firstOrNull { content.optionLabel(it) == a.answerGiven }?.id
        }
        return wrong
    }

    /** Mashq daftari hisobi: (birinchi urinishda, yordamsiz yechilgani; jami savol). */
    fun practiceSummary(lesson: LetterLesson, attempts: List<AttemptRecord>, attemptId: String): Pair<Int, Int> {
        val events = LearningEvents.eventsOf(attempts)
            .filter { it.taskId == lesson.id && it.attemptId == attemptId && it.mode == EventMode.PRACTICE }
        val items = lesson.practice.filter { it.item != null && it.mode == EventMode.PRACTICE }.mapNotNull { it.item?.id }
        val solved = items.count { id -> events.firstOrNull { it.itemId == id }?.let(::resultOf) == SkillResult.INDEPENDENT }
        return solved to items.size
    }

    /**
     * Joriy qadamdan keyingi joy. Testda javobsiz qolgan ko'nikmaga o'tiladi;
     * hammasida natija bo'lsa — natija sahifasi. Testdan keyin mashqqa
     * qaytilganda faqat o'sha ko'nikmaning savollari beriladi.
     */
    fun nextPosition(lesson: LetterLesson, run: LetterRun, states: List<SkillState>): LetterRun {
        fun at(part: String, step: Int) = run.copy(part = part, step = step)
        fun openTest(from: Int): LetterRun {
            val i = (from until states.size).firstOrNull { states[it].first == SkillResult.NONE }
            return if (i == null) at(LetterPart.RESULT, 0) else at(LetterPart.TEST, i)
        }
        return when (run.part) {
            LetterPart.BOOK -> if (run.step + 1 < lesson.book.size) at(LetterPart.BOOK, run.step + 1) else at(LetterPart.PRACTICE, 0)
            LetterPart.TEST -> openTest(run.step + 1)
            LetterPart.RESULT -> at(LetterPart.RESULT, 0)
            else -> {
                val skill = lesson.practice.getOrNull(run.step)?.item?.skill
                if (skill != null && states.all { it.first != SkillResult.NONE }) {
                    val i = (run.step + 1 until lesson.practice.size).firstOrNull { lesson.practice[it].item?.skill == skill }
                    if (i == null) at(LetterPart.RESULT, 0) else at(LetterPart.PRACTICE, i)
                } else if (run.step + 1 < lesson.practice.size) {
                    at(LetterPart.PRACTICE, run.step + 1)
                } else {
                    openTest(0)
                }
            }
        }
    }

    /** Ko'nikmaning mashqdagi birinchi savoli (natija sahifasidan qaytish uchun). */
    fun practiceStepFor(lesson: LetterLesson, skill: String): Int =
        lesson.practice.indexOfFirst { it.mode == EventMode.PRACTICE && it.item?.skill == skill }.coerceAtLeast(0)

    /** Jarayon chizig'i uchun: (darsning nechanchi qadami; jami qadam). */
    fun lessonProgress(lesson: LetterLesson, run: LetterRun): Pair<Int, Int> {
        val book = lesson.book.size
        val practice = lesson.practice.size
        val total = book + practice + lesson.test.size
        val pos = when (run.part) {
            LetterPart.BOOK -> run.step
            LetterPart.PRACTICE -> book + run.step
            LetterPart.TEST -> book + practice + run.step
            else -> total
        }
        return pos to total
    }

    /** Takrorlash vaqti kelgan ko'nikmalar va har biri uchun navbatdagi savol. */
    fun dueSkills(lesson: LetterLesson, srs: Map<String, SrsState>, attempts: List<AttemptRecord>, now: Long): List<DueSkill> {
        val reviews = LearningEvents.eventsOf(attempts).filter { it.taskId == lesson.id && it.mode == EventMode.REVIEW }
        return LetterSkills.ALL.mapNotNull { skill ->
            val st = srs[LearningEvents.letterSrsKey(lesson.id, skill)]
            if (st == null || !isDue(st, now)) return@mapNotNull null
            val items = testItems(lesson, skill)
            val asked = reviews.count { e -> items.any { it.id == e.itemId } }
            DueSkill(skill, items[(asked + 1) % items.size])
        }
    }

    fun letterDone(passedTests: Map<String, Int>, lessonId: String): Boolean =
        passedTests.containsKey(LearningEvents.letterDoneKey(lessonId))

    /** Javobni ID bo'yicha tekshirib, tarix yozuvini yasash. Yozuvning ID si — hodisa ID si. */
    fun answerRecord(
        content: LetterContent,
        lesson: LetterLesson,
        run: LetterRun,
        item: LetterItem,
        optionId: String,
        mode: String,
        /** Maslahat, izoh yoki transkriptdan keyin berilgan javob. */
        helped: Boolean,
        secondsSpent: Int,
        at: Long,
        completes: String?,
    ): AttemptRecord {
        val correct = optionId == item.answerId
        return AttemptRecord(
            id = LearningEvents.eventId(lesson.id, run.attemptId, item.id, run.seq + 1, mode, if (correct) completes else null),
            exerciseId = item.id,
            // `vocabulary` — daraja dalili bo'lmaydigan ko'nikma: harf darsi CEFR bahosiga ta'sir qilmaydi.
            skill = com.dadaxon.aienglishacademy.data.Skills.VOCABULARY,
            level = lesson.level,
            correct = correct,
            partial = if (!correct) 0.0 else if (helped) 0.5 else 1.0,
            difficulty = 1,
            secondsSpent = secondsSpent,
            source = if (mode == EventMode.TEST) "section_test" else "practice",
            answerGiven = item.options.firstOrNull { it.id == optionId }?.let(content::optionLabel) ?: "",
            at = at,
        )
    }

    /** Shu ko'nikma isbotlansa to'rttala dalil yig'iladimi. */
    fun completesTask(states: List<SkillState>, skill: String): Boolean =
        states.all { if (it.skill == skill) !it.proven else it.proven }
}
