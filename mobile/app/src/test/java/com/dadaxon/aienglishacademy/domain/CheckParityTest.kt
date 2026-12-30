package com.dadaxon.aienglishacademy.domain

import com.dadaxon.aienglishacademy.data.ContentRepository
import com.dadaxon.aienglishacademy.data.FsAssetSource
import com.google.gson.Gson
import com.google.gson.JsonArray
import com.google.gson.JsonParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/**
 * Bir savolga bir javob saytda ham, ilovada ham bir xil baholanadi: baho, ko'rsatiladigan javob va izoh.
 * Namunalarni sayt tekshiruvchisi yozadi (`scripts/export-content-mobile.mjs`).
 */
class CheckParityTest {
    @Test
    fun saytBilanBirXilBaho() {
        val assets = listOf("src/main/assets", "app/src/main/assets", "mobile/app/src/main/assets").map(::File).first { it.isDirectory }
        val repo = ContentRepository(FsAssetSource(assets))
        val rows = JsonParser.parseString(javaClass.classLoader!!.getResource("check-parity.json")!!.readText()) as JsonArray
        assertTrue("namunalar kam: ${rows.size()}", rows.size() > 500)
        val wrong = ArrayList<String>()
        for (el in rows) {
            val o = el.asJsonObject
            val id = o["id"].asString
            val answer = Gson().fromJson(o["answer"], Any::class.java)
            val out = checkAnswer(requireNotNull(repo.findExercise(id)) { id }, answer)
            val expected = listOf(o["correct"].asBoolean, o["given"].asString, o["expected"].asString, o["whyUz"].asString)
            val got = listOf(out.correct, out.given, out.expected, out.whyUz)
            if (expected != got || Math.abs(o["partial"].asDouble - out.partial) > 1e-9) wrong += "$id ${o["answer"]}\n  sayt:  $expected ${o["partial"]}\n  ilova: $got ${out.partial}"
        }
        assertEquals("farq qilgan ${wrong.size} ta javob:\n" + wrong.take(10).joinToString("\n"), 0, wrong.size)
    }
}
