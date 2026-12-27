package com.dadaxon.aienglishacademy.domain

import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.AttemptRecord
import com.dadaxon.aienglishacademy.data.LearningPath
import com.dadaxon.aienglishacademy.data.LetterRun
import com.dadaxon.aienglishacademy.data.THEME_DARK
import com.dadaxon.aienglishacademy.data.emptyGame
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Test

/** Sinxron ketayotgan bir necha soniyada qilingan amallar yo'qolmaydi. */
class ReconcileTest {
    private fun attempt(id: String) = AttemptRecord(id, "ex", "grammar", "A1", true, 1.0, 1, 4, "practice", "a", 1L)

    private val base = AppData.empty("u-1").copy(onboardedAt = 1L, xp = 10, attempts = listOf(attempt("a1")), game = emptyGame().copy(gems = 100))
    private val merged = base.copy(xp = 500, attempts = listOf(attempt("web"), attempt("a1")), path = LearningPath(completedDays = listOf("a1-day-01")), planSeen = "h1")

    @Test
    fun hechNarsaOzgarmasaServerQoshilganHolat() {
        val current = base.copy(updatedAt = 5L, letters = mapOf("d" to LetterRun("x", step = 3)))
        val out = reconcileAfterSync(current, base, merged)
        assertEquals(500, out.xp)
        assertEquals("darsdagi qadam ekrandagidek", 3, out.letters.getValue("d").step)
        assertSame(merged.attempts, out.attempts)
    }

    @Test
    fun oradaBerilganJavobSaqlanadi() {
        val current = base.copy(xp = 18, attempts = base.attempts + attempt("a2"))
        val out = reconcileAfterSync(current, base, merged)
        assertEquals(setOf("web", "a1", "a2"), out.attempts.map { it.id }.toSet())
        assertEquals("serverdagi 500 + yangi 8", 508, out.xp)
        assertEquals(listOf("a1-day-01"), out.path.completedDays)
        assertEquals("h1", out.planSeen)
    }

    @Test
    fun oradaSarflanganGemQaytmaydi() {
        val bought = base.copy(game = base.game.copy(gems = 40, freezes = 1))
        assertEquals(40, reconcileAfterSync(bought, base, merged).game.gems)
        // Serverda (boshqa qurilmadan) 50 gem ko'proq edi: farq bo'yicha 150 − 60.
        val richer = merged.copy(game = merged.game.copy(gems = 150))
        val out = reconcileAfterSync(bought, base, richer)
        assertEquals(90, out.game.gems)
        assertEquals(1, out.game.freezes)
    }

    @Test
    fun oradaOzgartirilganSozlamaUstun() {
        val dark = base.copy(settings = base.settings.copy(theme = THEME_DARK))
        assertEquals(THEME_DARK, reconcileAfterSync(dark, base, merged).settings.theme)
        // Sozlamaga tegilmagan bo'lsa serverdan kelgani (yangi telefon) olinadi.
        val level = merged.copy(settings = merged.settings.copy(currentLevel = "A2"))
        assertEquals("A2", reconcileAfterSync(base.copy(xp = 18), base, level).settings.currentLevel)
    }
}
