package com.dadaxon.aienglishacademy.sync

import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.UserSettings
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Vebda o'qigan foydalanuvchi yangi telefonda kiradi. Serverdagi o'quv yo'li,
 * XP va sozlamalar telefonning bo'sh holati bilan ALMASHTIRILMAYDI.
 *
 * ESKI XATO: `syncNow` avval navbatni yuborar, keyin o'qirdi. Kirishdan keyingi
 * birinchi sinxron `learning_plans` qatorini bo'sh reja bilan bosib ketardi.
 */
class FreshDeviceSyncTest {

    private fun serverWithProgress() = FakeServer().apply {
        put(
            "learning_plans",
            """{"id":"u-1","user_id":"u-1","updated_at":"2026-12-20T10:00:00+00:00","plan":{"xp":500,"onboardedAt":1,
               "path":{"completedDays":["a1-day-01","a1-day-02"],"passedTests":{"t-1":90},"currentDayId":"a1-day-03"}}}""",
        )
        put("user_settings", """{"user_id":"u-1","daily_minutes":60,"current_level":"A2","target_level":"B2"}""", listOf("user_id"))
    }

    /** Onboarding'dan endi o'tgan telefon: sozlama yozilgan, progress yo'q. */
    private fun freshPhoneData() =
        AppData.empty("u-1").copy(onboardedAt = System.currentTimeMillis(), settings = UserSettings(dailyMinutes = 90))

    private fun completedOnServer(s: FakeServer): List<String> =
        s.rows("learning_plans").single().getAsJsonObject("plan").getAsJsonObject("path").getAsJsonArray("completedDays").map { it.asString }

    @Test
    fun yangiTelefonServerdagiOquvYoliniOchirmaydi() {
        val server = serverWithProgress()
        val phone = FakePhone(server)
        val data = freshPhoneData()
        phone.local.saveData("u-1", data)

        phone.engine.pushAppData(data)
        phone.engine.syncNow("u-1", false)

        assertEquals(listOf("a1-day-01", "a1-day-02"), completedOnServer(server))
        assertEquals(500, server.rows("learning_plans").single().getAsJsonObject("plan").get("xp").asInt)
        assertEquals(listOf("a1-day-01", "a1-day-02"), phone.local.loadData("u-1").path.completedDays)
        assertEquals(500, phone.local.loadData("u-1").xp)
    }

    @Test
    fun serverniOqibBolmasaBoshHolatYuborilmaydi() {
        val server = serverWithProgress().apply { brokenReads.add("learning_plans") }
        val phone = FakePhone(server)
        val data = freshPhoneData()
        phone.local.saveData("u-1", data)

        phone.engine.pushAppData(data)
        val stats = phone.engine.syncNow("u-1", false)

        assertFalse(stats.ok)
        assertEquals(listOf("a1-day-01", "a1-day-02"), completedOnServer(server))
        assertTrue("yozuvlar navbatda qoladi", phone.local.queueSize("u-1") > 0)
    }
}
