package com.dadaxon.aienglishacademy.sync

import com.dadaxon.aienglishacademy.data.AuthStore
import com.dadaxon.aienglishacademy.data.HttpResp
import com.dadaxon.aienglishacademy.data.HttpTransport
import com.dadaxon.aienglishacademy.data.LocalStore
import com.dadaxon.aienglishacademy.data.MemoryStore
import com.dadaxon.aienglishacademy.data.Session
import com.dadaxon.aienglishacademy.data.SupabaseClient
import com.dadaxon.aienglishacademy.data.SupabaseConfig
import com.dadaxon.aienglishacademy.net.NetworkMonitor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * A0 (noldan) o'quvchisi vebda boshlab, telefonda davom etsa — darajasi va
 * urinishlari YO'QOLMAYDI.
 *
 * ESKI XATO: `Levels.ALL` da A0 yo'q edi, shuning uchun serverdan o'qishda A0
 * urinishlari jimgina tashlanar, `current_level = A0` e'tiborsiz qolar va telefon
 * keyin o'zining A1 darajasini serverga yozib yuborardi.
 */
class A0SyncTest {

    private fun engine(rows: Map<String, String>): SyncEngine {
        val transport = object : HttpTransport {
            override fun request(method: String, url: String, headers: Map<String, String>, body: String?): HttpResp =
                HttpResp(200, rows.entries.firstOrNull { url.contains("/rest/v1/${it.key}?") }?.value ?: "[]", null)
        }
        val client = SupabaseClient(SupabaseConfig("https://example.supabase.co", "anon-key"), transport)
        val kv = MemoryStore()
        val local = LocalStore(kv)
        val auth = AuthStore(kv, client)
        auth.save(Session("jwt", "r", System.currentTimeMillis() / 1000 + 3600, "u-a0", "a0@example.test"))
        return SyncEngine(
            client = client, auth = auth, local = local, protocol = SyncProtocol(local),
            network = NetworkMonitor(null), dayIds = { listOf("a0-day-01", "a1-day-01") }, online = { true },
        )
    }

    @Test
    fun a0UrinishiServerdanOqilgandaYoqolmaydi() {
        val row = """[{"id":"att-1","user_id":"u-a0","exercise_id":"a0-ex-g1-01","skill":"grammar","level":"A0","correct":true,
            "partial_score":1,"difficulty":1,"seconds_spent":5,"source":"practice","answer_text":"x","created_at":"2026-12-20T10:00:00Z"}]"""
        val snap = engine(mapOf("exercise_attempts" to row)).pullRemote("u-a0").snapshot!!
        assertEquals(listOf("A0"), snap.attempts.map { it.level })
    }

    @Test
    fun a0DarajasiServerdanOqilgandaSaqlanadi() {
        val snap = engine(mapOf("user_settings" to """[{"user_id":"u-a0","current_level":"A0","target_level":"A1"}]""")).pullRemote("u-a0").snapshot!!
        assertEquals("A0", snap.settings!!.currentLevel)
        assertTrue(snap.settings!!.targetLevel == "A1")
    }
}
