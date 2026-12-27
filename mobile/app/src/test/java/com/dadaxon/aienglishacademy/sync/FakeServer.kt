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
import com.google.gson.JsonArray
import com.google.gson.JsonObject
import com.google.gson.JsonParser

/**
 * Xotiradagi eng sodda PostgREST: `upsert` qatorni `on_conflict` kaliti bo'yicha
 * yangilaydi (yuborilmagan ustun o'zgarmaydi), bir so'rovdagi qatorlarning ustunlari
 * har xil bo'lsa rad etadi, `GET` jadvaldagi hamma qatorni qaytaradi. Tarmoq ishlatilmaydi.
 */
class FakeServer : HttpTransport {
    private val tables = LinkedHashMap<String, LinkedHashMap<String, JsonObject>>()

    /** Shu jadvallarni o'qish xato beradi (server yoki ruxsat nosozligi). */
    val brokenReads = HashSet<String>()

    /** Yozish so'rovlari (jadval nomi, kelgan tartibda). */
    val writes = ArrayList<String>()

    fun rows(table: String): List<JsonObject> = tables[table]?.values?.toList() ?: emptyList()

    fun put(table: String, row: String, keys: List<String> = listOf("id")) {
        val o = JsonParser.parseString(row).asJsonObject
        tables.getOrPut(table) { LinkedHashMap() }[keyOf(o, keys)] = o
    }

    private fun keyOf(o: JsonObject, keys: List<String>) = keys.joinToString("|") { o.get(it)?.toString() ?: "" }

    override fun request(method: String, url: String, headers: Map<String, String>, body: String?): HttpResp {
        val table = url.substringAfter("/rest/v1/").substringBefore("?")
        if (method == "GET") {
            if (table in brokenReads) return HttpResp(500, """{"code":"XX000","message":"server xatosi"}""")
            return HttpResp(200, JsonArray().apply { rows(table).forEach { add(it) } }.toString())
        }
        val keys = url.substringAfter("on_conflict=", "id").substringBefore("&").split(",")
        val el = JsonParser.parseString(body)
        val incoming = (if (el.isJsonArray) el.asJsonArray.toList() else listOf(el)).map { it.asJsonObject }
        writes += table
        if (incoming.map { it.keySet().toSet() }.distinct().size > 1) {
            return HttpResp(400, """{"code":"PGRST102","message":"All object keys must match"}""")
        }
        for (r in incoming) {
            val row = tables[table]?.get(keyOf(r, keys))?.deepCopy() ?: JsonObject()
            for ((k, v) in r.entrySet()) row.add(k, v)
            put(table, row.toString(), keys)
        }
        return HttpResp(201, "")
    }
}

/** Bitta telefon: o'z diski, o'z sessiyasi, umumiy server. */
class FakePhone(server: HttpTransport, val userId: String = "u-1", days: List<String> = listOf("a1-day-01", "a1-day-02", "a1-day-03")) {
    private val kv = MemoryStore()
    private val client = SupabaseClient(SupabaseConfig("https://example.supabase.co", "anon-key"), server)
    val auth = AuthStore(kv, client)
    val local = LocalStore(kv)
    val engine = SyncEngine(
        client = client, auth = auth, local = local, protocol = SyncProtocol(local),
        network = NetworkMonitor(null), dayIds = { days }, online = { true },
    )

    init {
        auth.save(Session("jwt", "r", System.currentTimeMillis() / 1000 + 3600, userId, "$userId@example.test"))
    }
}
