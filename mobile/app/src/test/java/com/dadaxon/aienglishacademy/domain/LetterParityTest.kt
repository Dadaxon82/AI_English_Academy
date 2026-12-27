package com.dadaxon.aienglishacademy.domain

import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.AttemptRecord
import com.dadaxon.aienglishacademy.data.GameState
import com.dadaxon.aienglishacademy.data.LearningPath
import com.dadaxon.aienglishacademy.data.LetterContent
import com.dadaxon.aienglishacademy.data.LetterItem
import com.dadaxon.aienglishacademy.data.LetterPart
import com.dadaxon.aienglishacademy.data.LetterRun
import com.dadaxon.aienglishacademy.data.LetterSkills
import com.dadaxon.aienglishacademy.data.todayKey
import com.dadaxon.aienglishacademy.store.GameOps
import com.google.gson.Gson
import com.google.gson.JsonArray
import com.google.gson.JsonElement
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.math.BigDecimal

/**
 * Harf darsi: Android vebdagi kirishdan AYNAN vebdagi natijani olishi shart.
 * Kutilgan qiymatlarni veb kodi hisoblagan (`src/test/letterParity.ts`),
 * faylni `scripts/export-content-mobile.mjs` yozadi.
 */
class LetterParityTest {
    private val gson = Gson()
    private val fixture: JsonObject =
        JsonParser.parseString(File("src/test/resources/letter-parity.json").readText()).asJsonObject
    private val content: LetterContent =
        gson.fromJson(File("src/main/assets/content/letters.json").readText(), LetterContent::class.java)
    private val lesson = content.lesson(fixture.get("lessonId").asString)!!

    /** Kalitlar tartibi, `1`/`1.0` farqi va `null` maydonlar e'tiborga olinmaydi. */
    private fun canon(el: JsonElement): String = when {
        el.isJsonObject -> el.asJsonObject.entrySet().filter { !it.value.isJsonNull }.sortedBy { it.key }
            .joinToString(",", "{", "}") { "${it.key}:${canon(it.value)}" }
        el.isJsonArray -> el.asJsonArray.joinToString(",", "[", "]") { canon(it) }
        el.isJsonPrimitive && el.asJsonPrimitive.isNumber -> BigDecimal(el.asString).stripTrailingZeros().toPlainString()
        else -> el.toString()
    }

    private fun same(where: String, web: JsonElement, mine: Any?) = assertEquals(where, canon(web), canon(gson.toJsonTree(mine)))

    private fun list(o: JsonObject, key: String): List<JsonElement> = o.getAsJsonArray(key).toList()
    private fun objects(o: JsonObject, key: String): List<JsonObject> = list(o, key).map { it.asJsonObject }

    private fun record(row: JsonElement): AttemptRecord {
        val r = row.asJsonArray
        val id = r[0].asString
        return AttemptRecord(
            id = id,
            exerciseId = id.split(":").getOrNull(3) ?: id,
            skill = "vocabulary",
            level = "A0",
            correct = r[1].asBoolean,
            partial = r[2].asDouble,
            difficulty = r[3].asInt,
            secondsSpent = 5,
            source = "practice",
            answerGiven = "",
            at = r[4].asLong,
        )
    }

    private fun game(el: JsonElement): GameState = gson.fromJson(el, GameState::class.java)

    private fun tests(o: JsonObject): Map<String, Int> = o.getAsJsonObject("passedTests").entrySet().associate { it.key to it.value.asInt }

    @Test
    fun hodisaIdlariBirXilOqiladi() {
        val cases = objects(fixture, "ids")
        assertTrue(cases.size > 10)
        for (c in cases) {
            val a = record(c.get("row"))
            val e = LearningEvents.eventOf(a)
            same("ID «${a.id}»", c.get("event"), e)
            if (e != null) assertEquals(a.id, LearningEvents.eventId(e.taskId, e.attemptId, e.itemId, e.seq, e.mode, e.completes))
        }
        assertEquals(fixture.get("doneKey").asString, LearningEvents.letterDoneKey(lesson.id))
    }

    @Test
    fun yurakVaXpHarQadamdaBirXil() {
        for (c in objects(fixture, "apply")) {
            val name = c.get("name").asString
            var g = game(c.get("start"))
            val done = HashSet<String>()
            val events = LearningEvents.eventsOf(list(c, "rows").map(::record))
            val steps = objects(c, "steps")
            assertEquals(name, steps.size, events.size)
            for ((i, e) in events.withIndex()) {
                val out = LearningEvents.apply(g, e, e.taskId in done)
                if (LearningEvents.finishesTask(e, false)) done.add(e.taskId)
                g = out.game
                assertTrue("$name: yurak 0…5", g.hearts in 0..5)
                same(
                    "$name, $i-hodisa ${e.id}", steps[i],
                    mapOf(
                        "xp" to out.xp, "bonus" to out.bonus, "heartDelta" to out.heartDelta,
                        "hearts" to g.hearts, "heartsAt" to g.heartsAt, "combo" to g.combo, "practiceReviews" to g.practiceReviews,
                        "changedAt" to g.changedAt, "eventsFloor" to g.eventsFloor, "events" to g.events.size,
                    ),
                )
            }
            same("$name: yakun", c.get("end"), g)
        }
    }

    @Test
    fun ikkiQurilmaBirXilBirlashadi() {
        for (c in objects(fixture, "merge")) {
            val name = c.get("name").asString
            val l = c.getAsJsonObject("local")
            val r = c.getAsJsonObject("remote")
            val local = AppData.empty("u-1").copy(
                onboardedAt = 1L,
                xp = l.get("xp").asInt,
                game = game(l.get("game")),
                path = LearningPath(passedTests = tests(l)),
                attempts = list(l, "rows").map(::record),
            )
            val remote = RemoteSnapshot(
                plan = RemotePlan(path = RemotePath(passedTests = tests(r)), xp = r.get("xp").asInt, game = game(r.get("game"))),
                attempts = list(r, "rows").map(::record),
                rewards = r.getAsJsonObject("rewards").entrySet().associate { it.key to it.value.asString },
            )
            val out = mergeRemote(local, remote)
            val web = c.getAsJsonObject("out")
            assertEquals(name, web.get("xp").asInt, out.xp)
            same("$name: o'yin holati", web.get("game"), out.game)
            same("$name: natijalar", web.get("passedTests"), out.path.passedTests)
            same("$name: javoblar", web.get("ids"), out.attempts.map { it.id })
            // Shu nusxa yana kelsa hech narsa o'zgarmaydi.
            val again = mergeRemote(out, remote)
            assertEquals("$name: takror XP", out.xp, again.xp)
            assertEquals("$name: takror yurak", out.game.hearts, again.game.hearts)
        }
    }

    @Test
    fun javobYozilgandagiHolatBirXil() {
        for (c in objects(fixture, "reducer")) {
            val name = c.get("name").asString
            val start = c.getAsJsonObject("start")
            var d = AppData.empty("u-1").copy(onboardedAt = start.get("onboardedAt").asLong, game = game(start.get("game")))
            for (s in objects(c, "steps")) {
                val now = s.get("now").asLong
                d = GameOps.letterEvent(d, record(s.get("row")), s.get("skill").asString, todayKey(now), timerCoversSkill = false, now = now)
            }
            val web = c.getAsJsonObject("out")
            assertEquals(name, web.get("xp").asInt, d.xp)
            same("$name: o'yin holati", web.get("game"), d.game)
            same("$name: takrorlash", web.get("srs"), d.srs)
            same("$name: natijalar", web.get("passedTests"), d.path.passedTests)
            same("$name: faollik", web.get("activity"), d.activity)
            same("$name: javoblar", web.get("ids"), d.attempts.map { it.id })
        }
    }

    private fun optString(o: JsonObject, key: String): String? = o.get(key)?.takeIf { !it.isJsonNull }?.asString

    @Test
    fun darsYoliHarQadamdaBirXil() {
        val byId = lesson.allItems.associateBy { it.id }
        for (w in objects(fixture, "walks")) {
            val name = w.get("name").asString
            val shuffle = list(w, "shuffle").map { it.asDouble }
            var k = 0
            val rand = { shuffle[k++ % shuffle.size] }
            var run = LetterLessonLogic.newRun(lesson, name.replace("dars ", "sinov"), rand)
            same("$name: variantlar tartibi", w.get("started"), run)
            for (q in lesson.allItems) assertEquals(run.order[q.id], LetterLessonLogic.optionsInOrder(q, run).map { it.id })

            val attempts = ArrayList<AttemptRecord>()
            for ((n, s) in objects(w, "steps").withIndex()) {
                val where = "$name, $n-qadam"
                val at = s.getAsJsonObject("run")
                assertEquals(where, at.get("part").asString to at.get("step").asInt, run.part to run.step)
                val before = LetterLessonLogic.skillStates(lesson, attempts, run.attemptId)
                val item: LetterItem? = when (run.part) {
                    LetterPart.PRACTICE -> lesson.practice[run.step].item
                    LetterPart.TEST -> before[run.step].next
                    else -> null
                }
                s.get("answer").takeIf { it.isJsonObject }?.asJsonObject?.let { a ->
                    assertEquals(where, a.get("itemId").asString, item?.id)
                    val mode = a.get("mode").asString
                    val completes = if (mode == EventMode.TEST && LetterLessonLogic.completesTask(before, LetterSkills.ALL[run.step])) Completes.TASK else null
                    assertEquals("$where: yakunlaydimi", optString(a, "completes"), completes)
                    val made = LetterLessonLogic.answerRecord(
                        content, lesson, run, byId.getValue(a.get("itemId").asString), a.get("optionId").asString, mode,
                        a.get("helped").asBoolean, a.get("secondsSpent").asInt, a.get("at").asLong, completes,
                    )
                    same("$where: javob yozuvi", a.get("record"), made)
                    attempts.add(made)
                    run = run.copy(seq = run.seq + 1)
                }
                val states = LetterLessonLogic.skillStates(lesson, attempts, run.attemptId)
                same("$where: ko'nikmalar", s.get("states"), states.map { listOf(it.first.name.lowercase(), it.proven, it.next.id, it.last?.id ?: "") })
                val (solved, total) = LetterLessonLogic.practiceSummary(lesson, attempts, run.attemptId)
                same("$where: mashq hisobi", s.get("summary"), mapOf("solved" to solved, "total" to total))
                assertEquals("$where: birinchi xato", optString(s, "wrong"), item?.let { LetterLessonLogic.firstWrongOption(content, attempts, run.attemptId, it) })
                val (pos, all) = LetterLessonLogic.lessonProgress(lesson, run)
                same("$where: jarayon", s.get("progress"), mapOf("pos" to pos, "total" to all))

                val now = s.get("now").asLong
                val srs = s.getAsJsonObject("dueAt").entrySet().associate { it.key to initialSrsState(it.value.asLong) }
                same("$where: takrorlash vaqti", s.get("due"), LetterLessonLogic.dueSkills(lesson, srs, attempts, now).map { listOf(it.skill, it.item.id) })

                val missed = states.firstOrNull { it.first != SkillResult.NONE && !it.proven }
                val back = if (run.part == LetterPart.RESULT && missed != null) LetterLessonLogic.practiceStepFor(lesson, missed.skill) else null
                same("$where: qaytish", s.get("back"), back)
                run = if (back != null) run.copy(part = LetterPart.PRACTICE, step = back) else LetterLessonLogic.nextPosition(lesson, run, states)
                same("$where: keyingi joy", s.get("next"), mapOf("part" to run.part, "step" to run.step))
            }
            val again = LetterLessonLogic.reshuffle(run, lesson.recovery, rand)
            same("$name: tiklanish tartibi", w.get("recoveryOrder"), lesson.recovery.associate { it.id to again.order[it.id] })
        }
    }

    @Test
    fun variantYozuvlariVaAudioTogri() {
        val labels = lesson.allItems.flatMap { i -> i.options.map { "${i.id}/${it.id}" to content.optionLabel(it) } }.toMap()
        same("yozuvlar", fixture.get("labels"), labels)
        for (i in lesson.allItems) {
            assertEquals("${i.id}: javob variantlar ichida", 1, i.options.count { it.id == i.answerId })
            for (id in listOf(i.audioId) + i.options.map { it.audioId }) {
                if (id != null) assertTrue("$id fayli APK da bor", File("src/main/assets/${content.audio(id)!!.src}").isFile)
            }
        }
    }

    @Test
    fun kontentOzgarsaVariantlarAslTartibda() {
        val item = lesson.recovery.first()
        val broken = LetterRun(attemptId = "x", order = mapOf(item.id to item.options.map { it.id + "-eski" }))
        assertEquals(item.options, LetterLessonLogic.optionsInOrder(item, broken))
        assertEquals(item.options, LetterLessonLogic.optionsInOrder(item, LetterRun(attemptId = "x")))
        val ids = List(200) { LetterLessonLogic.newAttemptId(1_790_000_000_000L) }
        assertEquals("urinish ID lari takrorlanmaydi", 200, ids.toSet().size)
        assertTrue(ids.all { Regex("[0-9a-z]{16}").matches(it) })
    }

    /** Bo'sh ro'yxat `JsonArray` ekanini bir marta tekshirish: fixture o'qilmasa sinov jim o'tib ketmasin. */
    @Test
    fun fixtureToliq() {
        for (key in listOf("ids", "apply", "merge", "reducer", "walks")) assertTrue(key, (fixture.get(key) as JsonArray).size() >= 10)
    }
}
