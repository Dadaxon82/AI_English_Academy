package com.dadaxon.aienglishacademy.domain

import com.google.gson.JsonParser
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File

/** Sayt va ilova variantlarni bir xil tartibda ko'rsatadi: ikkalasi bitta namunalar faylidan tekshiriladi. */
class OptionOrderTest {
    @Test
    fun saytBilanBirXilTartib() {
        val path = "src/test/fixtures/option-order.json"
        val file = generateSequence(File(".").absoluteFile) { it.parentFile }.map { File(it, path) }.first { it.isFile }
        val rows = JsonParser.parseString(file.readText()).asJsonArray
        assertEquals("namunalar yo'qolmasin", true, rows.size() >= 8)
        for (el in rows) {
            val o = el.asJsonObject
            val id = o["id"].asString
            assertEquals(id, o["order"].asJsonArray.map { it.asInt }, optionOrder(id, o["n"].asInt))
        }
    }

    @Test
    fun togriJavobHarJoydaUchraydi() {
        val seen = IntArray(4)
        for (i in 0 until 4000) seen[optionOrder("a1-day-$i-q", 4).indexOf(0)]++
        for (n in seen) assertEquals("har joyda 25% atrofida: ${seen.toList()}", 1000.0, n.toDouble(), 120.0)
    }
}
