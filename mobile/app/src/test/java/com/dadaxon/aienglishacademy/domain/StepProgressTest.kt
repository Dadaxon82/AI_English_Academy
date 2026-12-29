package com.dadaxon.aienglishacademy.domain

import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.AttemptRecord
import com.dadaxon.aienglishacademy.data.DailyPlanDay
import com.dadaxon.aienglishacademy.data.DaySection
import com.dadaxon.aienglishacademy.data.LearningPath
import com.dadaxon.aienglishacademy.data.Skills
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Yo'ldagi qadam «bajarildi» belgisi faqat haqiqiy natijadan chiqadi (veb `stepProgress.ts` qoidasi). */
class StepProgressTest {
    private val day = DailyPlanDay(id = "d1", sections = listOf(DaySection(Skills.READING, itemIds = listOf("r1")), DaySection(Skills.WRITING, itemIds = listOf("w1"))))

    private fun step(skill: String, vararg ids: String, test: Boolean = false) =
        ChainStep(dayId = "d1", skill = skill, exerciseIds = ids.toList(), index = 0, minutes = 0, isTest = test, titleUz = "")

    private fun attempt(id: String, ok: Boolean) = AttemptRecord(
        id = "$id-$ok", exerciseId = id, skill = Skills.READING, level = "A1", correct = ok, partial = if (ok) 1.0 else 0.0,
        difficulty = 1, secondsSpent = 1, source = "practice", answerGiven = "", at = 1L,
    )

    @Test
    fun stepIsDoneOnlyWhenEveryExerciseWasSolvedOnce() {
        val reading = step(Skills.READING, "e1", "e2")
        val half = AppData(userId = "u").copy(attempts = listOf(attempt("e1", true), attempt("e2", false)))
        assertFalse(stepDoneChecker(half)(reading, day))
        // Remix urinishi asl mashqqa yoziladi.
        val full = half.copy(attempts = half.attempts + attempt(REMIX_PREFIX + "e2", true))
        assertTrue(stepDoneChecker(full)(reading, day))
    }

    @Test
    fun testStepNeedsTheCompletedDayAndWebScoreCounts() {
        val test = step(TEST_STEP, "t1", test = true)
        val solved = AppData(userId = "u").copy(attempts = listOf(attempt("t1", true)))
        assertFalse(stepDoneChecker(solved)(test, day))
        assertTrue(stepDoneChecker(solved.copy(path = LearningPath(completedDays = listOf("d1"))))(test, day))

        val writing = step(Skills.WRITING)
        assertFalse(stepDoneChecker(solved)(writing, day))
        assertTrue(stepDoneChecker(solved.copy(path = LearningPath(passedTests = mapOf("step:d1:writing" to 40))))(writing, day))
    }
}
