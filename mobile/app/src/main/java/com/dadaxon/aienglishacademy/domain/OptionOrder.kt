package com.dadaxon.aienglishacademy.domain

/**
 * Variantlar tartibi: savol id'sidan hisoblanadi, saytdagi (`src/lib/optionOrder.ts`) bilan bir xil.
 * Kontentda to'g'ri javob ko'p joyda birinchi yozilgan — ekranda esa u har joyda teng uchraydi.
 * Umumiy namunalar: `src/test/fixtures/option-order.json`.
 */
fun optionOrder(id: String, n: Int): List<Int> {
    var h = 0x811c9dc5.toInt()
    for (c in id) h = (h xor c.code) * 0x01000193
    val out = MutableList(n) { it }
    for (i in n - 1 downTo 1) {
        h = h xor (h shl 13)
        h = h xor (h ushr 17)
        h = h xor (h shl 5)
        val j = (h ushr 1) % (i + 1)
        out[i] = out[j].also { out[j] = out[i] }
    }
    return out
}
