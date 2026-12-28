package com.dadaxon.aienglishacademy.domain

import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.AttemptRecord
import com.dadaxon.aienglishacademy.data.BadgeAward
import com.dadaxon.aienglishacademy.data.SelfRating
import com.dadaxon.aienglishacademy.data.DayActivity
import com.dadaxon.aienglishacademy.data.DiagnosticResult
import com.dadaxon.aienglishacademy.data.GameConfig
import com.dadaxon.aienglishacademy.data.GameState
import com.dadaxon.aienglishacademy.data.LearningPath
import com.dadaxon.aienglishacademy.data.LeagueRow
import com.dadaxon.aienglishacademy.data.LeagueSnapshot
import com.dadaxon.aienglishacademy.data.MockExamAttempt
import com.dadaxon.aienglishacademy.data.SpeakingSession
import com.dadaxon.aienglishacademy.data.SrsState
import com.dadaxon.aienglishacademy.data.UserSettings
import com.dadaxon.aienglishacademy.data.WritingSubmission
import kotlin.math.max

/**
 * Serverdagi holatni qurilmadagi holat bilan birlashtirish (toza funksiya).
 * MANBA: veb `src/lib/merge.ts` — qoidalar so'zma-so'z olindi (veb va mobil
 * BIR jadvalga yozgani uchun ikkala tomon ham shu qoidalarga bo'ysunadi).
 *
 * ESKI BUG: ilova serverdan HECH NARSA o'qimasdi, logout esa lokal keshni
 * tozalardi — qayta kirganda yoki boshqa qurilmada progress noldan boshlanardi.
 *
 * Qoidalar (qayta-qayta chaqirilsa ham natija o'zgarmaydi):
 *  - urinishlar, yozish/gapirish ishlari, mock natijalari — `id` bo'yicha birlashma;
 *  - SRS — ko'proq takrorlangan (`reps`) holat ustun, teng bo'lsa keyingisi;
 *  - kunlik faollik — har maydon bo'yicha maksimum (bir xil kun ikki marta
 *    o'qilsa ham vaqt ikki marta sanalmaydi);
 *  - sozlamalar — qurilmada hali hech narsa bo'lmasa serverdagisi, aks holda
 *    qurilmadagisi (foydalanuvchi shu yerda o'zgartirgan);
 *  - o'quv yo'li — tugatilgan kunlar birlashmasi, test ballari maksimumi;
 *  - rejani (yo'l, XP, o'yin holati) oxirgi marta shu qurilma o'qigan yoki yozgan
 *    bo'lsa (`planHash == planSeen`) u birlashtirilmaydi: unda yangilik yo'q,
 *    maksimum qoidasi esa hozirgina sarflangan gemlarni qaytarib berardi.
 */

/** Serverdan o'qilgan holat (faqat foydalanuvchining o'z qatorlari — RLS). */
data class RemotePlan(
    val path: RemotePath? = null,
    val xp: Int? = null,
    val diagnostic: DiagnosticResult? = null,
    val onboardedAt: Long? = null,
    /** Yutuq nishonlari — `plan.badges` (veb `merge.ts`). */
    val badges: List<BadgeAward>? = null,
    /** O'yin qatlami — `plan.game` (liga jadvali bu yerda SAQLANMAYDI). */
    val game: GameState? = null,
    /** O'z-o'zini baholash — `plan.selfAssessment` (veb `merge.ts`). */
    val selfAssessment: Map<String, SelfRating>? = null,
)

data class RemotePath(
    val completedDays: List<String> = emptyList(),
    val passedTests: Map<String, Int> = emptyMap(),
    val currentDayId: String = "a1-day-01",
)

/**
 * O'qilgan liga tablasi (`weekly_xp`). Snapshot emas — `rank` va
 * `prizeClaimed` bu yerda YO'Q: ular qurilmada hisoblanadi
 * (`applyLeagueSnapshot`).
 */
data class RemoteLeague(
    val weekStart: String,
    val leagueId: String,
    val entries: List<LeagueRow> = emptyList(),
)

data class RemoteSnapshot(
    val settings: UserSettings? = null,
    val plan: RemotePlan? = null,
    val attempts: List<AttemptRecord> = emptyList(),
    val srs: Map<String, SrsState> = emptyMap(),
    val activity: Map<String, DayActivity> = emptyMap(),
    val writing: List<WritingSubmission> = emptyList(),
    val speaking: List<SpeakingSession> = emptyList(),
    val mockAttempts: List<MockExamAttempt> = emptyList(),
    /** Liga jadvali (o'sha hafta + o'sha liga). Bo'sh bo'lsa eski snapshot qoladi. */
    val league: RemoteLeague? = null,
    /** `profiles.display_name` — bo'sh kelsa lokal ism saqlanadi (ism ixtir qilinmaydi). */
    val profileName: String = "",
    /** Server bir marta bergan dars mukofotlari: darsID → hodisa ID si (`0011_learning_rewards.sql`). */
    val rewards: Map<String, String> = emptyMap(),
    /** O'qilgan reja mazmunining xeshi: uni shu qurilma yozganini tanish uchun ([AppData.planSeen]). */
    val planHash: String? = null,
)

/** Qurilmada hali hech qanday o'quv izi yo'q (yangi qurilma yoki chiqishdan keyin). */
fun isPristine(d: AppData): Boolean =
    d.attempts.isEmpty() &&
        d.srs.isEmpty() &&
        d.activity.isEmpty() &&
        d.writing.isEmpty() &&
        d.speaking.isEmpty() &&
        d.mockAttempts.isEmpty() &&
        d.path.completedDays.isEmpty() &&
        d.diagnostic == null &&
        d.onboardedAt == null

private fun <T : Any> unionById(local: List<T>, remote: List<T>, id: (T) -> String, at: (T) -> Long, cap: Int): List<T> {
    val map = LinkedHashMap<String, T>()
    for (r in remote) map[id(r)] = r
    // Lokal yozuv ustun: unda serverga yuborilmaydigan maydonlar ham bor
    // (masalan gapirish yozuvining qurilmadagi audio belgisi).
    for (l in local) map[id(l)] = l
    return map.values.sortedBy(at).takeLast(cap)
}

private fun pickSrs(local: SrsState, remote: SrsState): SrsState {
    if (local.reps != remote.reps) return if (local.reps > remote.reps) local else remote
    return if ((remote.lastReviewedAt ?: 0L) > (local.lastReviewedAt ?: 0L)) remote else local
}

/**
 * O'yin holatini birlashtirish — ikkala qurilmada ham gemlar/questlar/yutuqlar
 * hisoblanadi, shuning uchun qoidalar "bir tomon yutadi" emas, MAYDON BO'YICHA
 * (veb `merge.ts::mergeGame`):
 *  - gem, freeze, xatosiz darslar, questlar sanog'i, yutuq darajasi — MAKSIMUM
 *    (takror sanalmaydi, chunki har bir sovg'a marta belgilangan);
 *  - yurak — oxirgi o'zgarishi (`gameChangedAt`) KECHROQ bo'lgan tarafning soni
 *    va tiklanish soati (ikki qurilma bir tiklanishni IKKI marta sanamasligi
 *    uchun). Yangi qurilmada ([pristine]) hali hech narsa bo'lmagani uchun
 *    serverdagi son olinadi: aks holda qayta kirish yuraklarni to'ldirib qo'yardi;
 *  - kunlik hisoblar (`today`, `questsDay`) — `today.day` kechroq bo'lgan tara;
 *  - `frozenDays`, `chestsWeeks` — BIRLASHMA; `questsDone` — faqat bir xil kunda;
 *  - liga snapshoti — eng yangi `at`;
 *  - `combo` — qurilmadagisi (bu shu mashqning ketma-ketligi, serverda
 *    ma'nosi yo'q — shuning uchun u yuqoridagi ro'yxatda umuman ko'chirilmaydi).
 * Qayta-qaeta birlashtirilsa natija O'WGARMAYDI (idempotent).
 */
fun mergeGame(local: GameState, remoteRaw: GameState?, pristine: Boolean = false): GameState {
    if (remoteRaw == null) return local
    val r = GameLogic.normalizeGame(remoteRaw, local.today.day)
    val heartsFrom = if (heartsFromRemote(local, r, pristine)) r else local
    val remoteDayNewer = todayFromRemote(local, r, pristine)

    // Vazifalar ro'yxati kunga bog'liq: boshqa kunniki qo'shilsa bugungi vazifa bajarilgan bo'lib qolardi.
    val sameQuestDay = r.questsDay == local.questsDay
    val questsDone = ArrayList((if (remoteDayNewer || sameQuestDay) r else local).questsDone)
    val qSeen = questsDone.mapTo(HashSet()) { it.id }
    if (sameQuestDay) for (q in local.questsDone) if (qSeen.add(q.id)) questsDone.add(q)

    val achievementLevels = LinkedHashMap(local.achievementLevels)
    for ((k, v) in r.achievementLevels) achievementLevels[k] = max(achievementLevels[k] ?: 0, max(0, v))

    // Garov: ikkalasi bo'lsa — yangiroq boshlangan saqlanadi (eski garov
    // allaqachon yakunlangan bo'lishi ehtimoli kuchli).
    val bet = when {
        local.bet == null -> r.bet
        r.bet == null -> local.bet
        r.bet.startDay > local.bet.startDay -> r.bet
        else -> local.bet
    }

    // Liga snapshoti: serverdan kelgani (bo'sh bo'lmasa) ustun, aks holda
    // `at` kechroq bo'lgan qoladi.
    val league: LeagueSnapshot? = validLeague(r.league)
        ?: local.league?.takeIf { it.at >= (r.league?.at ?: 0L) }
        ?: r.league

    return local.copy(
        hearts = heartsFrom.hearts,
        heartsAt = heartsFrom.heartsAt,
        practiceReviews = max(local.practiceReviews, r.practiceReviews),
        gems = max(local.gems, r.gems),
        freezes = max(local.freezes, r.freezes),
        boostUntil = max(local.boostUntil, r.boostUntil),
        bet = bet,
        frozenDays = (local.frozenDays + r.frozenDays).distinct(),
        today = if (remoteDayNewer) r.today else local.today,
        questsDay = if (remoteDayNewer) r.questsDay else local.questsDay,
        questsDone = questsDone,
        questsTotal = max(local.questsTotal, r.questsTotal),
        goalRewardedDay = if (r.goalRewardedDay > local.goalRewardedDay) r.goalRewardedDay else local.goalRewardedDay,
        achievementLevels = achievementLevels,
        perfectLessonsTotal = max(local.perfectLessonsTotal, r.perfectLessonsTotal),
        chestsWeeks = (local.chestsWeeks + r.chestsWeeks).distinct(),
        league = league,
    )
}

/** Yurak hisobi serverdagi nusxadan olinadimi. */
private fun heartsFromRemote(local: GameState, r: GameState, pristine: Boolean): Boolean =
    pristine || LearningEvents.gameChangedAt(r) > LearningEvents.gameChangedAt(local)

/** Kunlik hisob serverdan olinadimi: kechroq kun, yangi qurilmada bir xil kun ham. */
private fun todayFromRemote(local: GameState, r: GameState, pristine: Boolean): Boolean =
    r.today.day > local.today.day || (pristine && r.today.day == local.today.day)

/** Liga snapshoti HAQIQIY jadvalmi (bo'sh bo'lmasa) — aks holda null. */
private fun validLeague(s: LeagueSnapshot?): LeagueSnapshot? =
    if (s != null && s.entries.isNotEmpty()) s else null

/**
 * O'qilgan liga tablasini holatga kiritish (veb `merge.ts::applyLeagueSnapshot`).
 *
 *  - Tablo bo'sh bo'lsa OLDINKI snapshot saqlanadi (internet bo'lmasa ekranda
 *    oxirgi holat ko'rsatiladi — "eski sana" bilan ochiq aytiladi).
 *  - Eski haftaning sovg'asi hali OLINMAGAN bo'lsa (`prizeClaimed: false`)
 *    snapshot ALMASHIRILMAYDI — aks holda pull yakunlangan haftani bosib
 *    ketadi va sovg'a abadiy yo'qoladi. `settleLeaguePrize()` sovg'ani berib
 *    `prizeClaimed: true` qiladi — keyingi o'qish yangi haftani qabul qiladi.
 */
fun applyLeagueSnapshot(
    g: GameState,
    read: RemoteLeague?,
    userId: String,
    at: Long = System.currentTimeMillis(),
): GameState {
    if (read == null || read.entries.isEmpty()) return g
    val cur = g.league
    if (cur != null && !cur.prizeClaimed && cur.weekStart < read.weekStart) return g
    val sorted = read.entries.sortedByDescending { it.xp }.take(GameConfig.LEAGUE_BOARD_SIZE)
    val idx = sorted.indexOfFirst { it.userId == userId }
    return g.copy(
        league = LeagueSnapshot(
            weekStart = read.weekStart,
            leagueId = GameConfig.leagueById(read.leagueId).id,
            rank = if (idx == -1) 0 else idx + 1,
            boardSize = sorted.size,
            at = at,
            entries = sorted,
            prizeClaimed = false,
        ),
    )
}

private fun mergeDay(local: DayActivity, remote: DayActivity): DayActivity {
    val skills = LinkedHashMap(local.skills)
    for ((k, v) in remote.skills) skills[k] = max(skills[k] ?: 0, v)
    return DayActivity(
        date = local.date,
        seconds = max(local.seconds, remote.seconds),
        attempts = max(local.attempts, remote.attempts),
        correct = max(local.correct, remote.correct),
        newWords = max(local.newWords, remote.newWords),
        reviewedWords = max(local.reviewedWords, remote.reviewedWords),
        skills = skills,
    )
}

/**
 * `daysInLevel` — joriy darajaning kun id'lari TARTIBI bilan (ContentRepository
 * `bundle(level).days.map { it.id }` dan). Vebda bu `getBundle(level).days`.
 * Bo'sh bo'lsa joriy kun lokal qiymatda qoladi.
 */
fun mergeRemote(local: AppData, remote: RemoteSnapshot, daysInLevel: List<String> = emptyList()): AppData {
    val pristine = isPristine(local)
    val plan = remote.plan?.takeIf { remote.planHash == null || remote.planHash != local.planSeen }
    val settings: UserSettings =
        if (pristine && remote.settings != null) mergeSettings(local.settings, remote.settings) else local.settings

    val srs = LinkedHashMap(local.srs)
    for ((id, st) in remote.srs) {
        val mine = srs[id]
        srs[id] = if (mine != null) pickSrs(mine, st) else st
    }

    val activity = LinkedHashMap(local.activity)
    for ((day, act) in remote.activity) {
        val mine = activity[day]
        activity[day] = if (mine != null) mergeDay(mine, act) else act
    }

    val rp = plan?.path
    val completedDays = ArrayList(local.path.completedDays)
    for (d in rp?.completedDays ?: emptyList()) if (!completedDays.contains(d)) completedDays.add(d)
    val passedTests = LinkedHashMap(local.path.passedTests)
    for ((k, v) in rp?.passedTests ?: emptyMap()) passedTests[k] = max(passedTests[k] ?: 0, v)
    val fallbackDay = if (pristine && rp != null) rp.currentDayId else local.path.currentDayId
    val currentDayId = daysInLevel.firstOrNull { !completedDays.contains(it) } ?: fallbackDay

    // Nishonlar (yutuqlar) serverda `plan.badges` da yuradi — `id` bo'yicha
    // birlashma: ikkala qurilma ham yangi yutuq ochgan bo'lsa, ikkalasi qoladi.
    val badgeMap = LinkedHashMap<String, BadgeAward>()
    for (b in plan?.badges ?: emptyList()) badgeMap[b.id] = b
    for (b in local.badges) badgeMap[b.id] = b
    val badges = badgeMap.values.sortedBy { it.at }

    val ld = local.diagnostic
    val rd = plan?.diagnostic
    val diagnostic = when {
        rd == null -> ld
        ld == null -> rd
        rd.at > ld.at -> rd
        else -> ld
    }
    // Onboarding bir marta (istalgan qurilmada) yakunlangan bo'lsa yetarli — eng birinchisi.
    val ro = plan?.onboardedAt
    val onboardedAt = when {
        local.onboardedAt == null -> ro
        ro == null -> local.onboardedAt
        else -> minOf(local.onboardedAt, ro)
    }

    val attempts = unionById(local.attempts, remote.attempts, { it.id }, { it.at }, AppData.LIMIT_ATTEMPTS)
    val remoteXp = plan?.xp ?: 0
    val remoteGame = plan?.game?.let { GameLogic.normalizeGame(it, local.game.today.day) }
    var xp = max(local.xp, remoteXp)
    var game = mergeGame(local.game, remoteGame, pristine)
    // Harf darslari hodisalari: ikki qurilmada bajarilgan javoblar bir martadan hisoblanadi.
    val events = LearningEvents.eventsOf(attempts)
    if (events.isNotEmpty() || local.game.events.isNotEmpty() || remoteGame?.events?.isNotEmpty() == true) {
        val mine = Ledger(local.game, local.xp, local.path.passedTests)
        val theirs = if (remoteGame == null) mine else Ledger(remoteGame, remoteXp, rp?.passedTests ?: emptyMap())
        val remoteHearts = heartsFromRemote(local.game, theirs.game, pristine)
        val merged = LearningEvents.mergeLedgers(
            merged = game,
            hearts = if (remoteHearts) theirs else mine,
            older = (if (remoteHearts) mine else theirs).game,
            today = if (todayFromRemote(local.game, theirs.game, pristine)) theirs else mine,
            xp = if (remoteXp > local.xp) theirs else mine,
            events = events,
            rewards = remote.rewards,
        )
        game = merged.first
        xp = merged.second
        for (e in events) if (LearningEvents.finishesTask(e, false)) passedTests[LearningEvents.letterDoneKey(e.taskId)] = 100
    }

    return local.copy(
        settings = settings,
        srs = srs,
        activity = activity,
        attempts = attempts,
        writing = unionById(local.writing, remote.writing, { it.id }, { it.createdAt }, AppData.LIMIT_WRITING),
        speaking = unionById(local.speaking, remote.speaking, { it.id }, { it.createdAt }, AppData.LIMIT_SPEAKING),
        mockAttempts = unionById(local.mockAttempts, remote.mockAttempts, { it.id }, { it.completedAt }, AppData.LIMIT_MOCK),
        xp = xp,
        path = LearningPath(completedDays = completedDays, passedTests = passedTests, currentDayId = currentDayId),
        diagnostic = diagnostic,
        onboardedAt = onboardedAt,
        badges = badges,
        selfAssessment = mergeSelfAssessment(local.selfAssessment, plan?.selfAssessment ?: emptyMap()),
        // Profil nomi faqat serverdan o'qiladi (`profiles.display_name`); bo'sh
        // kelsa lokal qiymat saqlanadi — ism ixtir qilinmaydi.
        profileName = if (remote.profileName.isNotBlank()) remote.profileName else local.profileName,
        game = applyLeagueSnapshot(game, remote.league, local.userId),
        planSeen = remote.planHash ?: local.planSeen,
    )
}

/** Qurilmadagi holatni server nusxasi ko'rinishida berish: ikki mahalliy holatni ham shu qoida birlashtiradi. */
private fun snapshotOf(d: AppData) = RemoteSnapshot(
    settings = d.settings,
    plan = RemotePlan(
        path = RemotePath(d.path.completedDays, d.path.passedTests, d.path.currentDayId),
        xp = d.xp,
        diagnostic = d.diagnostic,
        onboardedAt = d.onboardedAt,
        badges = d.badges,
        game = d.game,
        selfAssessment = d.selfAssessment,
    ),
    attempts = d.attempts,
    srs = d.srs,
    activity = d.activity,
    writing = d.writing,
    speaking = d.speaking,
    mockAttempts = d.mockAttempts,
    profileName = d.profileName,
)

/**
 * Sinxron davomida qilingan amallarni saqlab qolish. [base] — sinxron olgan holat,
 * [merged] — unga serverdagisi qo'shilgani, [current] — ekrandagi joriy holat.
 *
 * ESKI XATO: sinxron tugagach ekrandagi holat diskdagisi bilan almashtirilardi va
 * shu bir necha soniyada berilgan javob, XP va sozlama yo'qolardi.
 */
fun reconcileAfterSync(current: AppData, base: AppData, merged: AppData, daysInLevel: List<String> = emptyList()): AppData {
    if (current.copy(updatedAt = 0L, letters = emptyMap()) == base.copy(updatedAt = 0L, letters = emptyMap())) return merged.copy(letters = current.letters)
    val both = mergeRemote(current, snapshotOf(merged), daysInLevel)
    val serverGameSame = merged.game.copy(league = null) == base.game.copy(league = null)
    return both.copy(
        settings = if (current.settings == base.settings) merged.settings else current.settings,
        // Son hisoblar farq bo'yicha: maksimum olinsa shu oraliqdagi o'sish yoki sarf yo'qolardi.
        xp = max(both.xp, merged.xp + current.xp - base.xp),
        game = if (serverGameSame) current.game.copy(league = both.game.league) else both.game.copy(
            gems = max(0, merged.game.gems + current.game.gems - base.game.gems),
            freezes = (merged.game.freezes + current.game.freezes - base.game.freezes).coerceIn(0, GameConfig.MAX_FREEZES),
            bet = if (merged.game.bet == base.game.bet) current.game.bet else both.game.bet,
        ),
        planSeen = merged.planSeen,
    )
}

/** Veb `{...local.settings, ...remote.settings}` — faqat serverda bor maydonlar. */
private fun mergeSettings(local: UserSettings, remote: UserSettings): UserSettings = remote

/** Veb `mergeSelfAssessment`: kalit bo'yicha eng keyingi (`at`) baho; teng bo'lsa — lokal. */
fun mergeSelfAssessment(local: Map<String, SelfRating>, remote: Map<String, SelfRating>): Map<String, SelfRating> {
    val out = LinkedHashMap(local)
    for ((k, v) in remote) {
        val cur = out[k]
        if (cur == null || v.at > cur.at) out[k] = v
    }
    return out
}
