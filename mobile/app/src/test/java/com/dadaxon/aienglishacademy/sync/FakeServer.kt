package com.dadaxon.aienglishacademy.sync

import com.dadaxon.aienglishacademy.data.AuthStore
import com.dadaxon.aienglishacademy.data.HttpResp
import com.dadaxon.aienglishacademy.data.HttpTransport
import com.dadaxon.aienglishacademy.data.KeyValueStore
import com.dadaxon.aienglishacademy.data.LocalStore
import com.dadaxon.aienglishacademy.data.MemoryStore
import com.dadaxon.aienglishacademy.data.Session
import com.dadaxon.aienglishacademy.data.SupabaseClient
import com.dadaxon.aienglishacademy.data.SupabaseConfig
import com.dadaxon.aienglishacademy.net.NetworkMonitor
import com.google.gson.JsonArray
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import java.net.URLDecoder

/**
 * Xotiradagi eng sodda PostgREST: `upsert` qatorni `on_conflict` kaliti bo'yicha
 * yangilaydi (yuborilmagan ustun o'zgarmaydi), bir so'rovdagi qatorlarning ustunlari
 * har xil bo'lsa rad etadi. `GET` va `PATCH` `ustun=eq.qiymat` shartiga mos qatorlar bilan
 * ishlaydi. `learning_plans.updated_at` ni har yozuvda server qo'yadi (`touch_plans`). Tarmoq ishlatilmaydi.
 */
class FakeServer : HttpTransport {
    private val tables = LinkedHashMap<String, LinkedHashMap<String, JsonObject>>()

    /** Shu jadvallarni o'qish xato beradi (server yoki ruxsat nosozligi). */
    val brokenReads = HashSet<String>()

    /** Yozish so'rovlari (jadval nomi, kelgan tartibda). */
    val writes = ArrayList<String>()

    /** Yozish so'rovi yetib kelganda, qator o'zgarmasidan oldin chaqiriladi (boshqa qurilma shu payt yozadi). */
    var beforeWrite: ((table: String) -> Unit)? = null
    private var stamps = 0

    fun rows(table: String): List<JsonObject> = tables[table]?.values?.toList() ?: emptyList()

    fun put(table: String, row: String, keys: List<String> = listOf("id")) {
        val o = JsonParser.parseString(row).asJsonObject
        tables.getOrPut(table) { LinkedHashMap() }[keyOf(o, keys)] = o
    }

    private fun keyOf(o: JsonObject, keys: List<String>) = keys.joinToString("|") { o.get(it)?.toString() ?: "" }

    /** Yuborilgan ustunlar almashadi, qolgani o'zgarmaydi. */
    private fun write(table: String, old: JsonObject?, sent: JsonObject, keys: List<String>): JsonObject {
        val row = old?.deepCopy() ?: JsonObject()
        for ((k, v) in sent.entrySet()) row.add(k, v)
        if (table == "learning_plans") row.addProperty("updated_at", "2026-12-27T10:00:00.%06d+00:00".format(++stamps))
        put(table, row.toString(), keys)
        return row
    }

    private fun json(rows: List<JsonObject>) = JsonArray().apply { rows.forEach { add(it) } }.toString()

    override fun request(method: String, url: String, headers: Map<String, String>, body: String?): HttpResp {
        val table = url.substringAfter("/rest/v1/").substringBefore("?")
        val query = url.substringAfter("?", "").split("&").filter { "=" in it }
            .associate { it.substringBefore("=") to URLDecoder.decode(it.substringAfter("="), "UTF-8") }
        val filters = query.filterValues { it.startsWith("eq.") }.mapValues { it.value.removePrefix("eq.") }
        val matching = { rows(table).filter { r -> filters.all { (k, v) -> r.get(k)?.asString == v } } }
        if (method == "GET") {
            if (table in brokenReads) return HttpResp(500, """{"code":"XX000","message":"server xatosi"}""")
            return HttpResp(200, json(matching()))
        }
        beforeWrite?.invoke(table)
        val el = JsonParser.parseString(body)
        val incoming = (if (el.isJsonArray) el.asJsonArray.toList() else listOf(el)).map { it.asJsonObject }
        writes += table
        if (method == "PATCH") return HttpResp(200, json(matching().map { write(table, it, incoming.single(), listOf("id")) }))
        val keys = (query["on_conflict"] ?: "id").split(",")
        val prefer = headers["Prefer"].orEmpty()
        if (incoming.map { it.keySet().toSet() }.distinct().size > 1) {
            return HttpResp(400, """{"code":"PGRST102","message":"All object keys must match"}""")
        }
        val written = incoming.mapNotNull { r ->
            val old = tables[table]?.get(keyOf(r, keys))
            if (old != null && "ignore-duplicates" in prefer) null else write(table, old, r, keys)
        }
        return HttpResp(201, if ("return=representation" in prefer) json(written) else "")
    }
}

/** Bitta telefon: o'z diski, o'z sessiyasi, umumiy server. */
class FakePhone(
    server: HttpTransport,
    val userId: String = "u-1",
    days: List<String> = listOf("a1-day-01", "a1-day-02", "a1-day-03"),
    kv: KeyValueStore = MemoryStore(),
) {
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
