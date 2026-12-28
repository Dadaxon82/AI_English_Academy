package com.dadaxon.aienglishacademy.sync

import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.AttemptRecord
import com.dadaxon.aienglishacademy.data.HttpResp
import com.dadaxon.aienglishacademy.data.HttpTransport
import com.dadaxon.aienglishacademy.data.KeyValueStore
import com.dadaxon.aienglishacademy.data.LearningPath
import com.dadaxon.aienglishacademy.data.LocalStore
import com.dadaxon.aienglishacademy.data.MemoryStore
import com.dadaxon.aienglishacademy.data.StoreKeys
import com.dadaxon.aienglishacademy.data.emptyGame
import com.dadaxon.aienglishacademy.data.todayKey
import com.dadaxon.aienglishacademy.domain.Completes
import com.dadaxon.aienglishacademy.domain.EventMode
import com.dadaxon.aienglishacademy.domain.LearningEvents
import com.dadaxon.aienglishacademy.domain.initialSrsState
import com.dadaxon.aienglishacademy.store.GameOps
import com.dadaxon.aienglishacademy.store.SyncStatus
import com.google.gson.Gson
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.concurrent.thread

/** Telefon va server orasidagi tartib: hech bir qurilmaning natijasi bosib ketilmaydi va ikki marta sanalmaydi. */
class SyncSafetyTest {
    private val now = System.currentTimeMillis()

    private fun attempt(id: String, correct: Boolean = true, at: Long = now) =
        AttemptRecord(id, id.split(":").getOrNull(3) ?: "ex", "vocabulary", "A0", correct, if (correct) 1.0 else 0.0, 1, 4, "practice", "a", at)

    private fun plan(s: FakeServer): JsonObject = s.rows("learning_plans").single().getAsJsonObject("plan")

    private fun FakePhone.sync(data: AppData): AppData {
        local.saveData(userId, data)
        engine.pushAppData(data)
        assertTrue(engine.syncNow(userId, true).ok)
        return local.loadData(userId)
    }

    @Test
    fun uzoqOfflaynTelefonYangiRejaniBosmaydi() {
        val server = FakeServer()
        val phone = FakePhone(server)
        val old = phone.sync(AppData.empty("u-1").copy(onboardedAt = now, xp = 100, path = LearningPath(completedDays = listOf("a1-day-01"))))

        // Foydalanuvchi vebda oldinga ketdi, telefon esa internetsiz bitta javob berdi.
        server.put(
            "learning_plans",
            """{"id":"u-1","user_id":"u-1","updated_at":"2026-12-20T10:00:00+00:00","plan":{"xp":900,"onboardedAt":1,
               "path":{"completedDays":["a1-day-01","a1-day-02"],"passedTests":{"t-1":90},"currentDayId":"a1-day-03"}}}""",
        )
        val after = phone.sync(old.copy(xp = 108, attempts = listOf(attempt("att-1"))))

        assertEquals(900, plan(server).get("xp").asInt)
        assertEquals(listOf("a1-day-01", "a1-day-02"), plan(server).getAsJsonObject("path").getAsJsonArray("completedDays").map { it.asString })
        assertEquals("a1-day-03", after.path.currentDayId)
        assertEquals(1, server.rows("exercise_attempts").size)
    }

    @Test
    fun sarflanganGemSinxrondanKeyinQaytmaydi() {
        val server = FakeServer()
        val phone = FakePhone(server)
        val rich = phone.sync(AppData.empty("u-1").copy(onboardedAt = now, game = emptyGame().copy(gems = 200)))
        val spent = phone.sync(rich.copy(game = rich.game.copy(gems = 50, freezes = 1)))

        assertEquals(50, spent.game.gems)
        assertEquals(50, plan(server).getAsJsonObject("game").get("gems").asInt)
        assertEquals("yana bir sinxron ham qaytarmaydi", 50, phone.sync(spent).game.gems)
    }

    @Test
    fun yangiTelefondaYuraklarToldirilmaydi() {
        val server = FakeServer()
        val first = FakePhone(server)
        first.sync(AppData.empty("u-1").copy(onboardedAt = now, attempts = listOf(attempt("att-1")), game = emptyGame().copy(hearts = 1, heartsAt = now)))
        val second = FakePhone(server).sync(AppData.empty("u-1"))
        assertEquals(1, second.game.hearts)
    }

    @Test
    fun ozMalumotiniOchirganTelefonServerdaginiOchirmaydi() {
        val server = FakeServer()
        val phone = FakePhone(server)
        phone.sync(AppData.empty("u-1").copy(onboardedAt = now, xp = 300, path = LearningPath(completedDays = listOf("a1-day-01"))))
        val reset = phone.sync(AppData.empty("u-1")) // «Maʼlumotni öçiriş»: serverdagi yozuvlar saqlanadi

        assertEquals(300, plan(server).get("xp").asInt)
        assertEquals(listOf("a1-day-01"), reset.path.completedDays)
    }

    @Test
    fun yuborishPaytidaQoshilganJavobYoqolmaydi() {
        val server = FakeServer()
        var phone: FakePhone? = null
        var once = true
        val busy = object : HttpTransport {
            override fun request(method: String, url: String, headers: Map<String, String>, body: String?): HttpResp {
                if (method == "POST" && "exercise_attempts" in url && once) {
                    once = false
                    phone!!.engine.pushAppData(AppData.empty("u-1").copy(attempts = listOf(attempt("att-1"), attempt("att-2"))))
                }
                return server.request(method, url, headers, body)
            }
        }
        phone = FakePhone(busy)
        phone.engine.pushAppData(AppData.empty("u-1").copy(attempts = listOf(attempt("att-1"))))
        phone.engine.flush("u-1")
        assertTrue("yangi javob navbatda", phone.local.loadQueue("u-1").any { "att-2" in it.payload })
        phone.engine.flush("u-1")
        assertEquals(setOf("att-1", "att-2"), server.rows("exercise_attempts").map { it.get("id").asString }.toSet())
    }

    /** Bo'sh qiymat ham yuborilishi kerak: aks holda server eski sanani saqlab, uni telefonga qaytaradi. */
    @Test
    fun ochirilganImtihonSanasiQaytmaydi() {
        val server = FakeServer()
        val phone = FakePhone(server)
        val start = AppData.empty("u-1").copy(onboardedAt = now)
        val dated = phone.sync(start.copy(settings = start.settings.copy(examDate = "2027-03-01")))
        assertEquals("2027-03-01", server.rows("user_settings").single().get("exam_date").asString)

        val cleared = phone.sync(dated.copy(settings = dated.settings.copy(examDate = null)))
        assertNull(cleared.settings.examDate)
        assertTrue(server.rows("user_settings").single().get("exam_date").isJsonNull)
        assertNull("keyingi sinxronda ham qaytmaydi", phone.sync(cleared).settings.examDate)
    }

    /** O'zlashtirilgan so'zda `learned_at` bor, yangisida yo'q: ular bitta so'rovga aralashmaydi (PGRST102). */
    @Test
    fun aralashSozlarHarBiriAlohidaSorovBolmaydi() {
        val server = FakeServer()
        val srs = (1..6).associate { i -> "a1-v1-0$i" to initialSrsState(now).copy(learnedAt = if (i % 2 == 0) now else null, lastReviewedAt = now) }
        FakePhone(server).sync(AppData.empty("u-1").copy(onboardedAt = now, srs = srs))
        assertEquals(srs.keys, server.rows("user_vocabulary").map { it.get("vocabulary_id").asString }.toSet())
        assertEquals(2, server.writes.count { it == "user_vocabulary" })
    }

    @Test
    fun boshqaHisobSessiyasiBilanYuborilmaydi() {
        val server = FakeServer()
        val phone = FakePhone(server, userId = "u-1")
        phone.engine.pushAppData(AppData.empty("u-2").copy(attempts = listOf(attempt("att-1"))))
        assertFalse(phone.engine.syncNow("u-2", false).ok)
        assertTrue(server.rows("exercise_attempts").isEmpty())
        assertTrue("navbat o'z egasini kutadi", phone.local.queueSize("u-2") > 0)
    }

    /** Bitta hisob, ikki telefon, ikkalasi ham internetsiz: har javob bir martadan sanaladi. */
    @Test
    fun ikkiTelefonOfflaynJavoblariBirMartaSanaladi() {
        val server = FakeServer()
        val one = FakePhone(server)
        val two = FakePhone(server)
        val start = AppData.empty("u-1").copy(onboardedAt = now, game = emptyGame().copy(hearts = 3, heartsAt = now - 1000))
        one.sync(start)
        two.sync(AppData.empty("u-1"))

        val task = "a0-p1-letter-a"
        fun id(attempt: String, n: Int, completes: String? = null) = LearningEvents.eventId(task, attempt, "a0-ex-p1-t$n", n, EventMode.TEST, completes)
        fun answer(p: FakePhone, id: String, correct: Boolean, at: Long) {
            val d = p.local.loadData("u-1")
            p.local.saveData("u-1", GameOps.letterEvent(d, attempt(id, correct, at), "case", todayKey(at), false, at))
        }
        answer(one, id("bir", 1), correct = false, at = now + 1) // yurak 3 → 2
        answer(one, id("bir", 2, Completes.TASK), correct = true, at = now + 2) // birinchi yakun: 2 → 3
        answer(two, id("ikki", 1), correct = false, at = now + 3) // 3 → 2
        answer(two, id("ikki", 2, Completes.TASK), correct = true, at = now + 4) // yakun mukofoti ikkinchi marta berilmaydi

        for (p in listOf(one, two, one, two)) p.sync(p.local.loadData("u-1"))
        val a = one.local.loadData("u-1")
        val b = two.local.loadData("u-1")
        assertEquals(4, server.rows("exercise_attempts").size)
        assertEquals(2, a.game.hearts)
        assertEquals(2, b.game.hearts)
        // Xato 1 XP, to'g'ri 8 XP (6 + 2×1), birinchi yakun +10.
        assertEquals(1 + 8 + 10 + 1 + 8, a.xp)
        assertEquals(a.xp, b.xp)
        assertEquals(a.xp, plan(server).get("xp").asInt)
        assertEquals(a.xp, one.sync(a).xp)
        assertEquals(100, b.path.passedTests[LearningEvents.letterDoneKey(task)])
    }

    private fun FakeServer.otherDeviceSaves(days: List<String>, xp: Int) {
        val path = """{"completedDays":[${days.joinToString(",") { "\"$it\"" }}],"passedTests":{},"currentDayId":"a1-day-03"}"""
        put("learning_plans", """{"id":"u-1","user_id":"u-1","updated_at":"2026-12-27T11:00:00.123456+00:00","plan":{"xp":$xp,"onboardedAt":1,"path":$path}}""")
    }

    private fun days(plan: JsonObject) = plan.getAsJsonObject("path").getAsJsonArray("completedDays").map { it.asString }

    /** O'qish va yozish orasida boshqa qurilma saqlasa, uning rejasi ustidan yozilmaydi: qayta o'qilib birlashtiriladi. */
    @Test
    fun oqishVaYozishOrasidaSaqlanganRejaBosilmaydi() {
        val server = FakeServer()
        val phone = FakePhone(server)
        val start = phone.sync(AppData.empty("u-1").copy(onboardedAt = now, xp = 100, path = LearningPath(completedDays = listOf("a1-day-01"))))
        val mine = start.copy(
            xp = 130,
            path = start.path.copy(completedDays = listOf("a1-day-01", "a1-day-03")),
            settings = start.settings.copy(dailyMinutes = 45),
            attempts = listOf(attempt("att-1")),
        )
        server.beforeWrite = { table ->
            if (table == "learning_plans") {
                server.beforeWrite = null
                server.otherDeviceSaves(listOf("a1-day-01", "a1-day-02"), 160)
            }
        }
        phone.local.saveData("u-1", mine)
        phone.engine.pushAppData(mine)

        val first = phone.engine.syncNow("u-1", true)
        assertFalse(first.ok)
        assertTrue("to'qnashuv aytiladi", first.conflict && first.retry)
        assertEquals(listOf("a1-day-01", "a1-day-02"), days(plan(server)))
        assertEquals("javob esa ketaveradi", 1, server.rows("exercise_attempts").size)
        val waiting = phone.local.loadQueue("u-1").map { it.table }
        assertTrue("eskirgan o'qishdan hisoblangan qatorlar kutadi: $waiting", waiting.containsAll(listOf("learning_plans", "user_settings")))

        val second = phone.engine.syncNow("u-1", true)
        assertTrue(second.ok && !second.conflict)
        assertEquals(setOf("a1-day-01", "a1-day-02", "a1-day-03"), days(plan(server)).toSet())
        assertEquals(160, plan(server).get("xp").asInt)
        assertEquals(45, server.rows("user_settings").single().get("daily_minutes").asInt)
        assertEquals(0, phone.local.queueSize("u-1"))
    }

    @Test
    fun yangiHisobdaIkkinchiQurilmaBirinchisiniBosmaydi() {
        val server = FakeServer()
        val phone = FakePhone(server)
        val mine = AppData.empty("u-1").copy(onboardedAt = now, xp = 20, path = LearningPath(completedDays = listOf("a1-day-01")))
        phone.local.saveData("u-1", mine)
        server.beforeWrite = { table ->
            if (table == "learning_plans") {
                server.beforeWrite = null
                server.otherDeviceSaves(listOf("a1-day-02"), 40)
            }
        }
        assertTrue(phone.engine.syncNow("u-1", true).conflict)
        assertEquals(listOf("a1-day-02"), days(plan(server)))
        assertTrue(phone.engine.syncNow("u-1", true).ok)
        assertEquals(setOf("a1-day-01", "a1-day-02"), days(plan(server)).toSet())
    }

    /** Eng birinchi versiya rejani o'z id'si bilan emas, tasodifiy id bilan (bo'sh) yozgan. */
    @Test
    fun birinchiVersiyadanQolganBoshRejaSaqlashniToxtatmaydi() {
        val server = FakeServer()
        server.put("learning_plans", """{"id":"eski-qator","user_id":"u-1","updated_at":"2027-01-01T10:00:00+00:00","plan":{}}""")
        val phone = FakePhone(server)
        val saved = phone.sync(AppData.empty("u-1").copy(onboardedAt = now, xp = 50, path = LearningPath(completedDays = listOf("a1-day-01"))))
        phone.sync(saved.copy(xp = 60))
        val own = server.rows("learning_plans").single { it.get("id").asString == "u-1" }.getAsJsonObject("plan")
        assertEquals(60, own.get("xp").asInt)
        assertEquals(listOf("a1-day-01"), days(own))
    }

    /**
     * Yuborish cho'zilganda ekran serverdagini hali ko'rmagan nusxasini diskka saqlashi mumkin (chiqish,
     * ilova yopilishi). U «birlashtirilgan» deb belgilansa, keyingi sinxron boshqa qurilma natijasini bosib ketardi.
     */
    @Test
    fun yuborishPaytidaSaqlanganNusxaBirlashganDebBelgilanmaydi() {
        val server = FakeServer()
        val phone = FakePhone(server)
        val old = phone.sync(AppData.empty("u-1").copy(onboardedAt = now, xp = 100, path = LearningPath(completedDays = listOf("a1-day-01"))))
        server.otherDeviceSaves(listOf("a1-day-01", "a1-day-02"), 400)

        val onScreen = old.copy(xp = 108, attempts = listOf(attempt("att-1")))
        phone.local.saveData("u-1", onScreen)
        phone.engine.pushAppData(onScreen)
        server.beforeWrite = { table ->
            if (table == "learning_plans") {
                server.beforeWrite = null
                phone.local.saveData("u-1", onScreen)
            }
        }
        assertTrue(phone.engine.syncNow("u-1", true).ok)

        // Ilova shu zahoti yopildi: keyingi ochilish diskdagi nusxadan boshlaydi.
        val after = phone.sync(phone.local.loadData("u-1"))
        assertEquals(listOf("a1-day-01", "a1-day-02"), days(plan(server)))
        assertEquals(400, plan(server).get("xp").asInt)
        assertEquals(listOf("a1-day-01", "a1-day-02"), after.path.completedDays)
    }

    /** Ikki oqim ishlatadigan disk. [beforeGet] — kalit o'qilishidan oldingi payt. */
    private class SharedStore(private val beforeGet: (String) -> Unit) : KeyValueStore {
        private val mem = MemoryStore()
        override fun get(key: String): String? {
            beforeGet(key)
            return synchronized(mem) { mem.get(key) }
        }
        override fun put(key: String, value: String) = synchronized(mem) { mem.put(key, value) }
        override fun remove(key: String) = synchronized(mem) { mem.remove(key) }
        override fun keysWithPrefix(prefix: String): List<String> = synchronized(mem) { mem.keysWithPrefix(prefix) }
    }

    /**
     * Har javob ekrandagi nusxani boshqa oqimda navbatga qo'yadi. Sinxron birlashtirilgan rejani qo'yib,
     * navbatni olguncha u o'rnini egallasa, boshqa qurilmaning kunlari serverda bosilardi.
     */
    @Test
    fun ekrandagiNusxaBirlashganRejaOrniniOlmaydi() {
        val server = FakeServer()
        var queueReads = -1
        var answer: Thread? = null
        var onAnswer = {}
        val phone = FakePhone(server, kv = SharedStore { key ->
            if (key == StoreKeys.queue("u-1") && queueReads >= 0 && ++queueReads == 2) {
                queueReads = -1
                answer = thread { onAnswer() }.also { it.join(300) }
            }
        })
        val old = phone.sync(AppData.empty("u-1").copy(onboardedAt = now, xp = 100, path = LearningPath(completedDays = listOf("a1-day-01"))))
        server.otherDeviceSaves(listOf("a1-day-01", "a1-day-02"), 400)
        val onScreen = old.copy(xp = 108, attempts = listOf(attempt("att-1")))
        phone.local.saveData("u-1", onScreen)
        onAnswer = { phone.engine.pushAppData(onScreen) }

        queueReads = 0
        assertTrue(phone.engine.syncNow("u-1", true).ok)
        answer!!.join()
        assertEquals(listOf("a1-day-01", "a1-day-02"), days(plan(server)))
        assertEquals(400, plan(server).get("xp").asInt)
    }

    @Test
    fun oqishSoralmasaBoshNavbatServerniOqimaydi() {
        val server = FakeServer()
        val phone = FakePhone(server)
        phone.sync(AppData.empty("u-1").copy(onboardedAt = now, xp = 10))
        server.otherDeviceSaves(listOf("a1-day-01"), 90)
        assertNull(phone.engine.syncNow("u-1", false).merged)
        assertEquals(90, phone.engine.syncNow("u-1", true).merged!!.xp)
    }

    @Test
    fun tugamaganSinxronKeyingisidaServerniOqitadi() {
        assertEquals(listOf(SyncStatus.OFFLINE, SyncStatus.ERROR), SyncStatus.values().filter { it.unfinished })
    }

    /** Server vaqtincha javob bermasa qayta uriniladi, qatorni butunlay rad etsa urinilmaydi. */
    @Test
    fun qaytaUrinishFaqatVaqtinchalikXatoda() {
        fun retry(status: Int, code: String): Boolean {
            val server = FakeServer()
            val phone = FakePhone(object : HttpTransport {
                override fun request(method: String, url: String, headers: Map<String, String>, body: String?): HttpResp =
                    if (method == "GET") server.request(method, url, headers, body) else HttpResp(status, """{"code":"$code","message":"x"}""")
            })
            phone.local.saveData("u-1", AppData.empty("u-1").copy(onboardedAt = now, attempts = listOf(attempt("att-1"))))
            val res = phone.engine.syncNow("u-1", true)
            assertFalse(res.ok)
            return res.retry
        }
        assertTrue(retry(503, "PGRST002"))
        assertTrue(retry(500, "XX000"))
        assertFalse(retry(400, "23514"))
        val offline = FakeServer().apply { brokenReads += "learning_plans" }
        assertTrue("serverni o'qib bo'lmadi", FakePhone(offline).engine.syncNow("u-1", true).retry)
    }

    @Test
    fun eskiVersiyaSaqlaganHolatdaHodisalarQaytaSanalmaydi() {
        val kv = MemoryStore()
        val seen = attempt("le:a0-p1-letter-a:x:a0-ex-p1-t1:1:test", correct = false, at = now)
        val json = JsonParser.parseString(Gson().toJson(AppData.empty("u-1").copy(attempts = listOf(seen)))).asJsonObject
        kv.put(StoreKeys.data("u-1"), json.toString())
        assertEquals("yangi versiya nusxasi", 0L, LocalStore(kv).loadData("u-1").game.eventsFloor)

        for (k in listOf("events", "eventsFloor", "changedAt")) json.getAsJsonObject("game").remove(k)
        kv.put(StoreKeys.data("u-1"), json.toString())
        val old = LocalStore(kv).loadData("u-1")
        assertTrue(LearningEvents.eventApplied(old.game, LearningEvents.eventOf(seen)!!))
    }

    /** PostgREST vaqtni `+00:00` bilan qaytaradi; Android 8–13 dagi `Instant.parse` uni tushunmasdi. */
    @Test
    fun serverVaqtiHarKorinishdaOqiladi() {
        val t = 1_766_743_200_000L
        for (s in listOf("2025-12-26T10:00:00Z", "2025-12-26T10:00:00+00:00", "2025-12-26T10:00:00.000000+00:00", "2025-12-26T15:00:00+05:00")) assertEquals(s, t, IsoTime.parse(s))
        for (s in listOf("", "kecha", "2025-13-40T10:00:00Z")) assertNull(s, IsoTime.parse(s))
    }
}
