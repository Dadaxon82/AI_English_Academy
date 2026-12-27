package com.dadaxon.aienglishacademy.domain

import com.dadaxon.aienglishacademy.data.ContentRepository
import com.dadaxon.aienglishacademy.data.FsAssetSource
import com.dadaxon.aienglishacademy.data.Kinds
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Matnsiz «to'g'ri / noto'g'ri» savolida ikki javob, matn yoki audioli savolda uch javob (veb `rule-judgement.test.ts`). */
class RuleJudgementTest {

    private val repo = ContentRepository(
        FsAssetSource(
            listOf("src/main/assets", "app/src/main/assets", "mobile/app/src/main/assets").map(::File)
                .first { File(it, ContentRepository.MANIFEST_PATH).isFile },
        ),
    )
    private val all = repo.levels().flatMap { repo.allExercises(it) }.filter { it.kind == Kinds.TRUE_FALSE_NOTGIVEN }

    @Test
    fun matnsizDavodaFaqatIkkiJavobBorVaKalitShuIkkisidanBiri() {
        val rules = all.filter(::isRuleJudgement)
        assertTrue(rules.size > 20)
        for (e in rules) {
            assertEquals(e.id, listOf("true" to "Töğri", "false" to "Notöğri"), tfngOptions(e))
            assertNotEquals(e.id, "notgiven", e.answer)
            val r = checkAnswer(e, e.answer)
            assertTrue(e.id, r.correct)
            assertEquals(e.id, if (e.answer == "true") "Töğri" else "Notöğri", r.expected)
        }
    }

    @Test
    fun matnliVaTinglashSavollaridaUchJavobQoladi() {
        val texts = all.filterNot(::isRuleJudgement)
        assertTrue(texts.size > 20)
        for (e in texts) {
            assertEquals(e.id, 3, tfngOptions(e).size)
            assertTrue(e.id, checkAnswer(e, e.answer).correct)
        }
        assertEquals("Not Given", checkAnswer(texts.first { it.answer == "notgiven" }, "notgiven").expected)
    }
}
