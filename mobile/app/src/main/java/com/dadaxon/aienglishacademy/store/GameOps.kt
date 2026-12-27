package com.dadaxon.aienglishacademy.store

import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.AttemptRecord
import com.dadaxon.aienglishacademy.data.DayActivity
import com.dadaxon.aienglishacademy.data.GameConfig
import com.dadaxon.aienglishacademy.data.SrsState
import com.dadaxon.aienglishacademy.data.UserSettings
import com.dadaxon.aienglishacademy.domain.EventMode
import com.dadaxon.aienglishacademy.domain.GameLogic
import com.dadaxon.aienglishacademy.domain.LearningEvents
import com.dadaxon.aienglishacademy.domain.SrsGrade
import com.dadaxon.aienglishacademy.domain.initialSrsState
import com.dadaxon.aienglishacademy.domain.review

/**
 * O'yin qatlami bilan BIRGALASHTIRILGAN doiraviy amallar — [AppStore] ning
 * harakatlari shu funksiyalarni chaqiradi (mantiq ikki marta yozilmaydi).
 *
 * Nima uchun alohida fayl: [AppStore] Android `Context` talab qiladi, shuning
 * uchun unit testda qurilmaydi. Bu yerda esa SOF funksiqlar yozilgan —
 * `store/GameOpsTest.kt` ularni INTERNETSIZ tekshiradi.
 *
 * MANBA: veb `src/lib/store.tsx` (`reducer`: `attempt`, `srs`, `settings`,
 * `lesson-complete`, `game-buy`, `game-bet`, `game-settle` bandlari). Qoidalar
 * so'zma-so'z shu yerda: avval `settle()` (kun/yurak/sovg'alarni yig'adi),
 * keyin yangi natija yoziladi, oxirida yana `settle()`.
 */
object GameOps {

    /**
     * Veb: `settled(state)` — idempotent yig'uvchi. Hech narsa o'zgarmasa
     * SAYO BILAN BIR XIL obyekt qaytadi, shuning uchun chaqiruvchi keraksiz
     * saqlash/sinxron navbatini qo'zg'atmaydi.
     */
    fun settle(data: AppData, now: Long, key: String): AppData = GameLogic.settle(data, now, key)

    /**
     * Veb: `case 'attempt'`. `xp` ENDI `xpGain` orqali (byust faol bo'lsa ×2),
     * shuning uchun umumiy `xp` bilan `game.today.xp` BIR XIL o'sadi — aksi
     * holda quest/maqsad hisobi ekran ko'rsatgan XP dan orqada qolardi.
     *
     * Shu ID bilan yozilgan urinish qayta kelsa hech narsa o'zgarmaydi.
     */
    fun attempt(
        data: AppData,
        r: AttemptRecord,
        key: String,
        timerCoversSkill: Boolean,
        now: Long,
    ): AppData {
        if (data.attempts.any { it.id == r.id }) return data
        // Avval kun/yurak holati yangilanadi (kecha qolib ketgan `today` hisobi
        // bugungi mashqqa yozilib qolmasin — veb izohi bilan bir xil).
        val fresh = settle(data, now, key)
        val gained = GameLogic.xpGain(fresh.game, r.correct, r.difficulty, now)
        val game = GameLogic.afterAttempt(fresh.game, r.correct, r.source, gained, now)
        return settle(recorded(fresh, r, key, timerCoversSkill).copy(xp = fresh.xp + gained, game = game), now, key)
    }

    /**
     * Javobni tarixga va bugungi faollikka yozish. `timerCoversSkill` — vebdagi
     * `timed`: taymer shu ko'nikmani sanayotgan bo'lsa vaqt allaqachon devor-soat
     * bo'yicha hisoblangan, ikki marta qo'shilmaydi.
     */
    private fun recorded(data: AppData, r: AttemptRecord, key: String, timerCoversSkill: Boolean): AppData {
        val cur = data.activity[key] ?: DayActivity(date = key)
        val seconds = if (timerCoversSkill) 0 else r.secondsSpent.coerceAtLeast(0)
        val act = cur.copy(
            attempts = cur.attempts + 1,
            correct = cur.correct + (if (r.correct) 1 else 0),
            seconds = cur.seconds + seconds,
            skills = cur.skills + (r.skill to (cur.skills[r.skill] ?: 0) + seconds),
        )
        return data.copy(
            attempts = (data.attempts + r).takeLast(AppData.LIMIT_ATTEMPTS),
            activity = data.activity + (key to act),
        )
    }

    /**
     * Veb: `case 'letter-event'` — harf darsidagi bitta javob. Yurak va XP
     * [LearningEvents] qoidasi bo'yicha; [skill] — harf ko'nikmasi.
     */
    fun letterEvent(data: AppData, r: AttemptRecord, skill: String, key: String, timerCoversSkill: Boolean, now: Long): AppData {
        val e = LearningEvents.eventOf(r) ?: return data
        if (data.attempts.any { it.id == r.id }) return data
        val fresh = settle(data, now, key)
        val doneKey = LearningEvents.letterDoneKey(e.taskId)
        val out = LearningEvents.apply(fresh.game, e, rewarded = doneKey in fresh.path.passedTests)
        // Xato qilingan ko'nikma takrorlash jadvaliga tushadi; keyin yangi savolga
        // mustaqil to'g'ri javob berilsa oralig'i uzayadi.
        val srsKey = LearningEvents.letterSrsKey(e.taskId, skill)
        val prev = fresh.srs[srsKey]
        val grade = when {
            e.mode == EventMode.SAMPLE || e.mode == EventMode.RECOVERY -> null
            !e.correct -> SrsGrade.AGAIN
            prev != null && !e.helped && e.mode != EventMode.PRACTICE -> SrsGrade.GOOD
            else -> null
        }
        val passed = fresh.path.passedTests
        val built = recorded(fresh, r, key, timerCoversSkill).copy(
            xp = fresh.xp + out.xp,
            game = out.game,
            srs = if (grade == null) fresh.srs else fresh.srs + (srsKey to review(prev ?: initialSrsState(now), grade, now)),
            path = fresh.path.copy(passedTests = if (LearningEvents.finishesTask(e, false)) passed + (doneKey to 100) else passed),
        )
        return settle(built, now, key)
    }

    /**
     * Veb: `case 'srs'`. `reviewed` — HAQIQIY takror (birinchi marta
     * o'rganilgan so'z takror sanalmaydi), shu hisob `HEART_PRACTICE_REVIEWS`
     * yetganda bitta yurak qaytaradi va quest mezoniga yoziladi.
     */
    fun srs(
        data: AppData,
        vocabId: String,
        next: SrsState,
        firstLearn: Boolean,
        reviewed: Boolean,
        key: String,
        now: Long,
    ): AppData {
        val fresh = settle(data, now, key)
        val cur = fresh.activity[key] ?: DayActivity(date = key)
        val act = cur.copy(
            newWords = cur.newWords + (if (firstLearn) 1 else 0),
            reviewedWords = cur.reviewedWords + (if (firstLearn) 0 else 1),
        )
        val built = fresh.copy(
            srs = LinkedHashMap(fresh.srs).apply { put(vocabId, next) },
            game = GameLogic.afterReview(fresh.game, reviewed, now),
            activity = LinkedHashMap(fresh.activity).apply { put(key, act) },
        )
        return settle(built, now, key)
    }

    /**
     * Veb: `case 'settings'`. XP maqsadi FAQAT bosqich qiymati — ro'yxatdan
     * tashqari son ENG YAQIN bosqichga qaytadi (`GameConfig.nearestXpGoal`),
     * chunki DB `CHECK (50,100,200,300,500)` boshqa sonni rad etadi.
     */
    fun settings(data: AppData, patch: UserSettings): AppData =
        data.copy(
            settings = patch.copy(xpGoalXp = GameConfig.nearestXpGoal(patch.xpGoalXp)),
        )

    /** Veb: `case 'lesson-complete'` — dars bonusi va (0 xato bo'lsa) "xatosiz dars". */
    fun lesson(data: AppData, exercises: Int, mistakes: Int, key: String, now: Long): AppData =
        settle(GameLogic.lessonComplete(data, exercises, mistakes), now, key)

    /** Veb: `case 'game-buy'`. Sabab (`reasonUz`) ochiq qaytadi — ekranda ko'rsatiladi. */
    fun buy(data: AppData, item: String, key: String, now: Long): GameLogic.BuyOutcome {
        val res = GameLogic.buy(data, item, now)
        return if (res.ok) GameLogic.BuyOutcome(settle(res.data, now, key), true, null) else res
    }

    /** Veb: `case 'game-bet'` — "Double or Nothing". */
    fun bet(data: AppData, key: String, now: Long): GameLogic.BuyOutcome {
        val streak = GameLogic.streakWithFreezes(data, key)
        val res = GameLogic.placeBet(data, streak)
        return if (res.ok) GameLogic.BuyOutcome(settle(res.data, now, key), true, null) else res
    }
}
