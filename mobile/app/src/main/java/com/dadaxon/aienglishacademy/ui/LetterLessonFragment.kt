package com.dadaxon.aienglishacademy.ui

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.os.Bundle
import android.text.SpannableString
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.LocaleSpan
import android.text.style.StyleSpan
import android.text.style.UnderlineSpan
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.TextView
import androidx.appcompat.content.res.AppCompatResources
import androidx.core.graphics.ColorUtils
import androidx.core.view.ViewCompat
import androidx.core.view.isVisible
import androidx.fragment.app.Fragment
import androidx.fragment.app.viewModels
import androidx.lifecycle.ViewModel
import androidx.navigation.fragment.findNavController
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.container
import com.dadaxon.aienglishacademy.data.GameConfig
import com.dadaxon.aienglishacademy.data.LetterBookCard
import com.dadaxon.aienglishacademy.data.LetterExample
import com.dadaxon.aienglishacademy.data.LetterItem
import com.dadaxon.aienglishacademy.data.LetterLesson
import com.dadaxon.aienglishacademy.data.LetterPart
import com.dadaxon.aienglishacademy.data.LetterPracticeStep
import com.dadaxon.aienglishacademy.data.LetterRun
import com.dadaxon.aienglishacademy.data.LetterSkills
import com.dadaxon.aienglishacademy.data.LetterSoundRow
import com.dadaxon.aienglishacademy.data.Levels
import com.dadaxon.aienglishacademy.databinding.FragmentShellBinding
import com.dadaxon.aienglishacademy.domain.BonusKind
import com.dadaxon.aienglishacademy.domain.Completes
import com.dadaxon.aienglishacademy.domain.EventMode
import com.dadaxon.aienglishacademy.domain.EventOutcome
import com.dadaxon.aienglishacademy.domain.GameLogic
import com.dadaxon.aienglishacademy.domain.LearningEvents
import com.dadaxon.aienglishacademy.domain.LetterLessonLogic
import com.dadaxon.aienglishacademy.domain.SkillResult
import com.dadaxon.aienglishacademy.domain.SkillState
import com.dadaxon.aienglishacademy.store.StoreAction
import com.google.android.material.button.MaterialButton
import com.google.android.material.card.MaterialCardView
import com.google.android.material.chip.Chip
import com.google.android.material.progressindicator.LinearProgressIndicator
import java.util.Locale

/** Dars so'zlarining rasmlari: fayllarni `scripts/export-content-mobile.mjs` yasaydi. */
private val LETTER_ART = mapOf(
    "tea" to R.drawable.ic_letter_tea,
    "coffee" to R.drawable.ic_letter_coffee,
    "soup" to R.drawable.ic_letter_soup,
    "banana" to R.drawable.ic_letter_banana,
    "ship" to R.drawable.ic_letter_ship,
    "chair" to R.drawable.ic_letter_chair,
    "three" to R.drawable.ic_letter_three,
    "bath" to R.drawable.ic_letter_bath,
    "apple" to R.drawable.ic_letter_apple,
    "egg" to R.drawable.ic_letter_egg,
    "insect" to R.drawable.ic_letter_insect,
    "octopus" to R.drawable.ic_letter_octopus,
    "umbrella" to R.drawable.ic_letter_umbrella,
    "bus" to R.drawable.ic_letter_bus,
    "cat" to R.drawable.ic_letter_cat,
    "dog" to R.drawable.ic_letter_dog,
    "fish" to R.drawable.ic_letter_fish,
    "goat" to R.drawable.ic_letter_goat,
    "house" to R.drawable.ic_letter_house,
    "juice" to R.drawable.ic_letter_juice,
    "key" to R.drawable.ic_letter_key,
    "lemon" to R.drawable.ic_letter_lemon,
    "moon" to R.drawable.ic_letter_moon,
    "nose" to R.drawable.ic_letter_nose,
    "pen" to R.drawable.ic_letter_pen,
    "queen" to R.drawable.ic_letter_queen,
    "rain" to R.drawable.ic_letter_rain,
    "sun" to R.drawable.ic_letter_sun,
    "tree" to R.drawable.ic_letter_tree,
    "van" to R.drawable.ic_letter_van,
    "window" to R.drawable.ic_letter_window,
    "fox" to R.drawable.ic_letter_fox,
    "yogurt" to R.drawable.ic_letter_yogurt,
    "zebra" to R.drawable.ic_letter_zebra,
)

/**
 * Harf darsi: elektron darslik → mashq daftari → mavzu testi → natija.
 *
 * MANBA: veb `src/pages/LetterLesson.tsx`. Har qadam saqlanadi: dars o'sha
 * joydan va o'sha variantlar tartibi bilan davom etadi. Qoidalar sof
 * modullarda: javob va dalillar `domain/LetterLessonLogic.kt`, yurak va XP
 * `domain/LearningEvents.kt`.
 */
class LetterLessonFragment : Fragment() {

    data class Ask(val item: LetterItem, val mode: String, val canvas: String? = null)

    /** Berilgan javobning ekrandagi natijasi. [reveal] — to'g'ri variant va izoh ko'rsatiladimi. */
    data class Outcome(val ask: Ask, val optionId: String, val correct: Boolean, val xp: Int, val note: String?, val reveal: Boolean)

    /** Ekran aylantirilganda ham saqlanadigan holat: tanlov va javob izohi. */
    class Screen : ViewModel() {
        var fresh: LetterRun? = null
        var shown: Outcome? = null
        var review: List<LetterItem> = emptyList()
        var choice: String? = null
        var transcript = false
        var peek = false
        var askedAt = System.currentTimeMillis()
    }

    private var _b: FragmentShellBinding? = null
    private val b get() = requireNotNull(_b)
    private val s: Screen by viewModels()
    private val letters by lazy { container().content.letters() }
    private lateinit var lesson: LetterLesson
    private lateinit var clips: ClipPlayer

    /** Audio yoki tanlov o'zgarganda ekranni qayta qurmasdan yangilanadigan qismlar. */
    private val updaters = ArrayList<() -> Unit>()

    /** Yangi sahifada ekran o'quvchi (TalkBack) shu joydan boshlaydi. */
    private var focus: View? = null

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, saved: Bundle?): View {
        _b = FragmentShellBinding.inflate(inflater, container, false)
        return b.root
    }

    override fun onViewCreated(view: View, saved: Bundle?) {
        val found = letters.lesson(Nav.idArg(this))
        if (found == null) {
            b.shellTitle.setText(R.string.letters_not_found)
            b.shellSubtitle.setText(R.string.letters_not_found_hint)
            b.shellMascot.setMood(MascotView.Mood.SAD)
            return
        }
        lesson = found
        b.shellTitle.text = found.headingUz
        b.shellSubtitle.text = found.moduleUz
        clips = ClipPlayer(requireContext(), { letters.audio(it)?.src }, onChange = ::refresh)
        render()
    }

    override fun onStop() {
        super.onStop()
        if (::clips.isInitialized) clips.pause()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        updaters.clear()
        focus = null
        if (::clips.isInitialized) clips.release()
        _b = null
    }

    /* ------------------------------- holat ------------------------------- */

    private val data get() = container().store.state.value.data

    private val run: LetterRun
        get() = data.letters[lesson.id]
            ?: s.fresh
            ?: LetterLessonLogic.newRun(lesson, LetterLessonLogic.newAttemptId()).also { s.fresh = it }

    private fun states(): List<SkillState> = LetterLessonLogic.skillStates(lesson, data.attempts, run.attemptId)

    private fun ask(): Ask? {
        val run = run
        s.review.firstOrNull()?.let { return Ask(it, EventMode.REVIEW) }
        run.recovery?.let { i -> lesson.recovery.getOrNull(i) }?.let { return Ask(it, EventMode.RECOVERY) }
        val step = practiceStep(run)
        if (step?.item != null) return Ask(step.item, step.mode ?: EventMode.PRACTICE, step.canvas)
        return if (run.part == LetterPart.TEST) states().getOrNull(run.step)?.let { Ask(it.next, EventMode.TEST) } else null
    }

    private fun practiceStep(run: LetterRun): LetterPracticeStep? =
        if (run.part == LetterPart.PRACTICE) lesson.practice.getOrNull(run.step) else null

    /** Keyingi ekranga o'tish: ovoz to'xtaydi. */
    private fun turnPage() {
        clips.stop()
        s.shown = null
        s.choice = null
        s.transcript = false
        s.peek = false
        s.askedAt = System.currentTimeMillis()
    }

    private fun save(next: LetterRun) {
        turnPage()
        container().store.dispatch(StoreAction.LetterRunSave(lesson.id, next))
        render()
    }

    private fun advance() = save(LetterLessonLogic.nextPosition(lesson, run, states()))

    private fun answer() {
        val ask = ask() ?: return
        val optionId = s.choice ?: return
        val run = run
        val data = data
        val states = states()
        val now = System.currentTimeMillis()
        val wrongBefore = LetterLessonLogic.firstWrongOption(letters, data.attempts, run.attemptId, ask.item)
        val last = ask.mode == EventMode.RECOVERY && run.recovery == lesson.recovery.lastIndex
        val record = LetterLessonLogic.answerRecord(
            letters, lesson, run, ask.item, optionId, ask.mode,
            helped = s.transcript || wrongBefore != null,
            secondsSpent = ((now - s.askedAt) / 1000).toInt().coerceAtLeast(1),
            at = now,
            completes = when {
                last -> Completes.RECOVERY
                ask.mode == EventMode.TEST && LetterLessonLogic.completesTask(states, ask.item.skill) -> Completes.TASK
                else -> null
            },
        )
        val out = LearningEvents.apply(
            data.game,
            LearningEvents.eventOf(record) ?: return,
            LetterLessonLogic.letterDone(data.path.passedTests, lesson.id),
        )
        val again = !record.correct && when (ask.mode) {
            EventMode.RECOVERY -> true
            EventMode.PRACTICE, EventMode.SAMPLE -> wrongBefore == null
            else -> false
        }
        val next = when {
            again || ask.mode == EventMode.REVIEW -> run
            ask.mode == EventMode.RECOVERY -> run.copy(recovery = if (last) null else (run.recovery ?: 0) + 1)
            else -> LetterLessonLogic.nextPosition(lesson, run, states)
        }
        container().store.dispatch(StoreAction.LetterAnswer(record, ask.item.skill))
        container().store.dispatch(StoreAction.LetterRunSave(lesson.id, next.copy(seq = run.seq + 1)))
        Motion.playFeedback(requireContext(), record.correct)
        s.choice = null
        if (again) {
            s.askedAt = now
        } else {
            val note = if (GameLogic.heartsEnabled(data)) bonusNote(out) else null
            s.shown = Outcome(ask, optionId, record.correct, out.xp, note, reveal = ask.mode != EventMode.TEST)
        }
        render()
    }

    /** Yozuv ochilmasa savol baholanmasdan qoldiriladi. */
    private fun skip() {
        when (ask()?.mode) {
            // Tiklanish mashqi keyinroq qayta boshlanadi.
            EventMode.RECOVERY -> save(run.copy(recovery = null))
            EventMode.REVIEW -> {
                s.review = s.review.drop(1)
                save(run)
            }
            else -> advance()
        }
    }

    private fun next() {
        if (s.shown?.ask?.mode == EventMode.REVIEW) s.review = s.review.drop(1)
        turnPage()
        render()
    }

    private fun bonusNote(o: EventOutcome): String? {
        val text = when (o.bonus ?: return null) {
            BonusKind.RECOVERY -> getString(R.string.letters_bonus_recovery)
            BonusKind.TASK -> getString(R.string.letters_bonus_task)
            BonusKind.REVIEWS -> getString(R.string.letters_bonus_reviews, GameConfig.HEART_PRACTICE_REVIEWS)
            else -> getString(R.string.letters_bonus_streak, GameConfig.HEART_COMBO_STREAK)
        }
        return text + getString(if (o.heartDelta > 0) R.string.letters_bonus_heart else R.string.letters_bonus_full)
    }

    /* ------------------------------- ekran ------------------------------- */

    private fun refresh() {
        if (_b != null) updaters.forEach { it() }
    }

    private fun render() {
        val ctx = requireContext()
        val host = b.rows
        updaters.clear()
        focus = null
        Rows.clear(host)
        val run = run
        val shown = s.shown
        val ask = shown?.ask ?: ask()
        val hearts = GameLogic.heartsView(data)
        b.shellMascot.setMood(
            when {
                shown != null -> MascotView.moodFromCorrect(shown.correct, 0.0)
                run.part == LetterPart.RESULT && states().all { it.proven } -> MascotView.Mood.CHEER
                else -> MascotView.Mood.NEUTRAL
            },
        )

        host.addView(progressRow(ctx, run, hearts))
        host.addView(partsLine(ctx, run.part))
        if (ask == null && (run.part == LetterPart.BOOK || run.part == LetterPart.RESULT)) addDueBox(host)

        val step = practiceStep(run)
        when {
            shown == null && ask != null && hearts.blocked && ask.mode != EventMode.SAMPLE && ask.mode != EventMode.RECOVERY -> {
                addHeartGate(host, hearts.minutesLeft)
                addPeek(host)
            }
            ask != null -> {
                addQuestion(host, ask, shown)
                if (ask.mode != EventMode.TEST && ask.mode != EventMode.REVIEW) addPeek(host)
            }
            run.part == LetterPart.BOOK -> {
                addBookCard(host, lesson.book.getOrNull(run.step) ?: lesson.book.first(), first = true)
                host.addView(primary(R.string.letters_next) { advance() })
                if (run.step > 0) host.addView(plain(R.string.letters_back) { save(run.copy(step = run.step - 1)) })
            }
            step != null -> {
                addListenStep(host, step)
                host.addView(primary(R.string.letters_next) { advance() })
            }
            else -> addResult(host)
        }
        host.addView(Rows.small(ctx, lesson.sourceUz).apply { top(16) })
        refresh()

        if (shown == null) Motion.stepIn(host)
        val target = focus ?: return
        target.post {
            if (_b == null) return@post
            // Izoh ekranning pastida chiqadi: u ko'rinadigan joygacha suriladi.
            if (shown != null) target.requestRectangleOnScreen(Rect(0, 0, target.width, target.height)) else b.shellScroll.scrollTo(0, 0)
            target.performAccessibilityAction(AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null)
        }
    }

    private fun progressRow(ctx: Context, run: LetterRun, hearts: GameLogic.HeartsView): View = row(ctx).apply {
        val (pos, total) = LetterLessonLogic.lessonProgress(lesson, run)
        addView(
            LinearProgressIndicator(ctx).apply {
                max = total
                setProgressCompat(pos, false)
                trackThickness = Rows.dp(ctx, 10)
                trackCornerRadius = Rows.dp(ctx, 5)
                contentDescription = getString(R.string.letters_progress, pos, total)
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            },
        )
        if (hearts.enabled) {
            addView(
                TextView(ctx).apply {
                    setTextAppearance(R.style.Text_Aea_Section)
                    text = hearts.count.toString()
                    contentDescription = getString(R.string.letters_hearts, hearts.count, hearts.max)
                    setCompoundDrawablesRelativeWithIntrinsicBounds(R.drawable.ic_heart, 0, 0, 0)
                    compoundDrawablePadding = Rows.dp(ctx, 4)
                    setPaddingRelative(Rows.dp(ctx, 12), 0, 0, 0)
                },
            )
        }
    }

    private fun partsLine(ctx: Context, part: String): View {
        val names = PARTS.mapIndexed { i, (id, res) -> id to "${i + 1}. ${getString(res)}" }
        val line = SpannableStringBuilder()
        for ((id, name) in names) {
            if (line.isNotEmpty()) line.append("   ")
            val from = line.length
            line.append(name)
            if (id == part) {
                line.setSpan(StyleSpan(Typeface.BOLD), from, line.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                line.setSpan(UnderlineSpan(), from, line.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            }
        }
        return Rows.small(ctx, line).apply {
            contentDescription = getString(R.string.letters_part_now, names.first { it.first == part }.second)
        }
    }

    private fun addDueBox(host: ViewGroup) {
        val due = LetterLessonLogic.dueSkills(lesson, data.srs, data.attempts, System.currentTimeMillis())
        if (due.isEmpty()) return
        host.addView(
            panel(host.context) {
                it.addView(strong(R.string.letters_due))
                it.addView(Rows.body(it.context, getString(R.string.letters_due_body, due.size)))
                it.addView(
                    primary(R.string.letters_due_start) {
                        s.review = due.map { d -> d.item }
                        save(LetterLessonLogic.reshuffle(run, s.review))
                    },
                )
            },
        )
    }

    private fun addHeartGate(host: ViewGroup, minutesLeft: Int) {
        val ctx = host.context
        host.addView(heading(getString(R.string.hearts_blocked_title)))
        host.addView(Rows.body(ctx, getString(R.string.letters_gate_body, lesson.recovery.size)))
        host.addView(
            primary(R.string.letters_gate_start) {
                save(LetterLessonLogic.reshuffle(run, lesson.recovery).copy(recovery = 0))
            },
        )
        val wait = if (minutesLeft > 0) getString(R.string.letters_gate_wait, minutesLeft) + " " else ""
        host.addView(Rows.small(ctx, wait + getString(R.string.letters_gate_open)))
    }

    /* ------------------------------ darslik ------------------------------ */

    /** Darslikni mashq vaqtida qayta ochish. Testda ko'rsatilmaydi. */
    private fun addPeek(host: ViewGroup) {
        val box = column(host.context)
        fun fill() {
            Rows.clear(box)
            box.addView(
                plain(if (s.peek) R.string.letters_peek_close else R.string.letters_peek) {
                    s.peek = !s.peek
                    fill()
                    refresh()
                },
            )
            if (s.peek) lesson.book.forEach { addBookCard(box, it, first = false) }
        }
        fill()
        host.addView(box)
    }

    private fun addBookCard(host: ViewGroup, card: LetterBookCard, first: Boolean) {
        val ctx = host.context
        host.addView(heading(card.titleUz, first))
        when (card.kind) {
            "goal" -> {
                host.addView(Rows.body(ctx, card.textUz.orEmpty()))
                host.addView(clipButton(card.audioId.orEmpty(), getString(R.string.letters_listen)))
                host.addView(
                    Rows.body(
                        ctx,
                        SpannableStringBuilder().append(english(card.phraseEn.orEmpty(), bold = true)).append(" — ${card.phraseUz}"),
                    ),
                )
                host.addView(
                    panel(ctx) {
                        it.addView(strong(R.string.letters_goals))
                        for (skill in LetterSkills.ALL) it.addView(Rows.body(ctx, "• ${lesson.goalsUz[skill]}").apply { top(4) })
                        it.addView(Rows.small(ctx, getString(R.string.letters_minutes, lesson.minutesUz)))
                    },
                )
            }
            "letter" -> {
                val shapes = card.letters.orEmpty()
                val many = shapes.size > 1
                host.addView(
                    TextView(ctx).apply {
                        text = english(shapes.joinToString("\n") { "${it.upper}  ${it.lower}" })
                        textSize = if (many) 48f else 88f
                        includeFontPadding = false
                        setTextColor(Rows.themeColor(ctx, com.google.android.material.R.attr.colorPrimary))
                    },
                )
                host.addView(Rows.body(ctx, card.textUz.orEmpty()).apply { setTypeface(typeface, Typeface.BOLD) })
                for (x in shapes) host.addView(clipButton(x.audioId, if (many) getString(R.string.letters_name_of, x.upper) else getString(R.string.letters_name)))
                host.addView(Rows.body(ctx, card.noteUz.orEmpty()))
            }
            "word" -> addWordCard(host, card)
            "sounds" -> {
                host.addView(Rows.body(ctx, card.textUz.orEmpty()).apply { setTypeface(typeface, Typeface.BOLD) })
                for (r in card.rows.orEmpty()) host.addView(soundRow(ctx, r))
                host.addView(Rows.body(ctx, card.noteUz.orEmpty()))
            }
            else -> {
                for (point in card.pointsUz.orEmpty()) {
                    host.addView(panel(ctx) { it.addView(Rows.body(ctx, point).apply { setTypeface(typeface, Typeface.BOLD); top(0) }) })
                }
                host.addView(Rows.body(ctx, card.mistakeUz.orEmpty()))
            }
        }
        val ids = card.letters?.map { it.audioId } ?: card.rows?.map { it.audioId } ?: listOfNotNull(card.audioId ?: card.wordAudioId)
        if (ids.isNotEmpty()) addClipControls(host, ids)
    }

    /** Sözning kiçik rasmi, bölsa. Matni yonida turadi, şuning uçun ekran öquvçi uni ötkazib yuboradi. */
    private fun ViewGroup.addArt(word: String?) {
        val art = LETTER_ART[word] ?: return
        addView(
            ImageView(context).apply {
                setImageResource(art)
                importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
                layoutParams = LinearLayout.LayoutParams(Rows.dp(context, 48), Rows.dp(context, 48)).apply { marginEnd = Rows.dp(context, 12) }
            },
        )
    }

    /** Söz, tarjimasi va transkripsiyasi; rasmi bölsa çapda turadi. */
    private fun soundRow(ctx: Context, r: LetterSoundRow) = row(ctx).apply {
        addArt(r.wordEn)
        addView(
            column(ctx).apply {
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
                // Bir neça gapli xabarda transkripsiya foyda bermaydi (veb `BookCards` bilan bir xil).
                val ipa = if (Regex("[.?!] ").containsMatchIn(r.wordEn)) "" else " " + letters.ipaOf(r.audioId)
                addView(Rows.body(ctx, "${r.mark}$ipa · ${r.wordUz}").apply { top(0) })
                addView(clipButton(r.audioId, english(r.wordEn)))
            },
        )
    }

    private fun addWordCard(host: ViewGroup, card: LetterBookCard) {
        val ctx = host.context
        val wordId = card.wordAudioId.orEmpty()
        host.addView(
            row(ctx).apply {
                addView(
                    ImageButton(ctx).apply {
                        setImageResource(LETTER_ART[card.wordEn] ?: R.drawable.ic_letter_apple)
                        background = AppCompatResources.getDrawable(ctx, R.drawable.bg_stat)
                        foreground = Rows.ripple(ctx)
                        contentDescription = getString(R.string.letters_picture, card.imageAltUz, card.wordEn)
                        setOnClickListener { clips.toggle(wordId) }
                        layoutParams = LinearLayout.LayoutParams(Rows.dp(ctx, 136), Rows.dp(ctx, 136))
                    },
                )
                addView(
                    column(ctx).apply {
                        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginStart = Rows.dp(ctx, 16) }
                        addView(TextView(ctx).apply { setTextAppearance(R.style.Text_Aea_Number); text = english(card.wordEn.orEmpty()) })
                        addView(Rows.body(ctx, "${letters.ipaOf(wordId)} · ${card.wordUz}").apply { top(2) })
                        addView(Rows.small(ctx, getString(R.string.letters_picture_hint)))
                    },
                )
            },
        )
        host.addView(Rows.body(ctx, card.textUz.orEmpty()).apply { setTypeface(typeface, Typeface.BOLD) })
        host.addView(clipButton(wordId, english(card.wordEn.orEmpty())))
        card.soundAudioId?.let { host.addView(clipButton(it, getString(R.string.letters_sound, letters.ipaOf(it)))) }
        host.addView(clipButton(card.nameAudioId.orEmpty(), getString(R.string.letters_name) + " " + letters.ipaOf(card.nameAudioId)))
        host.addView(Rows.body(ctx, card.noteUz.orEmpty()))
    }

    private fun addListenStep(host: ViewGroup, step: LetterPracticeStep) {
        val ctx = host.context
        val recall = step.kind == "recall"
        val ids = step.audioIds.orEmpty()
        host.addView(heading(step.titleUz.orEmpty()))
        host.addView(Rows.body(ctx, step.textUz.orEmpty()))
        for (id in ids) {
            val audio = letters.audio(id) ?: continue
            val label = when {
                audio.kind == "letter-name" && recall -> getString(R.string.letters_name)
                audio.kind == "letter-name" || audio.kind == "sound" -> getString(R.string.letters_sound, letters.ipaOf(id))
                else -> english(audio.transcript)
            }
            host.addView(clipButton(id, label))
        }
        addClipControls(host, ids)
        if (recall) host.addView(Rows.small(ctx, getString(R.string.letters_recall_note)))
    }

    /* ------------------------------- savol ------------------------------- */

    private fun addQuestion(host: ViewGroup, ask: Ask, outcome: Outcome?) {
        val ctx = host.context
        val item = ask.item
        val run = run
        val wrongId = if (outcome == null) LetterLessonLogic.firstWrongOption(letters, data.attempts, run.attemptId, item) else null

        val badge = if (ask.mode == EventMode.RECOVERY && outcome == null) {
            getString(R.string.letters_badge_recovery_n, (run.recovery ?: 0) + 1, lesson.recovery.size)
        } else {
            getString(BADGE.getValue(ask.mode))
        }
        host.addView(Rows.small(ctx, badge).apply { setTypeface(typeface, Typeface.BOLD); top(12) })
        host.addView(heading(item.promptUz, first = outcome == null).apply { top(2) })
        NOTE[ask.mode]?.let { host.addView(Rows.small(ctx, getString(it))) }
        if (wrongId != null) {
            host.addView(
                panel(ctx) {
                    it.addView(strong(R.string.letters_retry))
                    it.addView(Rows.body(ctx, item.hintUz))
                    addExample(it, lesson.examples.getValue(item.skill))
                },
            )
        }
        ask.canvas?.let { addCanvas(host, it) }
        if (item.audioId != null) addQuestionAudio(host, item.audioId, ask.mode, outcome)

        val options = LetterLessonLogic.optionsInOrder(item, run)
        val radios = LinkedHashMap<String, RadioButton>()
        for ((i, o) in options.withIndex()) {
            val name = o.text ?: getString(R.string.letters_sound_n, i + 1)
            val right = outcome?.reveal == true && o.id == item.answerId
            val mine = outcome?.optionId == o.id
            val radio = RadioButton(ctx).apply {
                val shownName = if (o.text == null && outcome?.reveal == true) "$name ${letters.optionLabel(o)}" else name
                text = if (o.text == null) shownName else english(shownName)
                textSize = 18f
                minHeight = Rows.dp(ctx, 48)
                isChecked = (outcome?.optionId ?: s.choice) == o.id
                isEnabled = outcome == null && o.id != wrongId
                if (o.id == wrongId) paintFlags = paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
                // Rang yagona belgi emas: natija ekran o'quvchiga ham aytiladi.
                contentDescription = when {
                    o.id == wrongId || (mine && outcome?.correct == false) -> getString(R.string.letters_option_wrong, shownName)
                    right || mine -> getString(R.string.letters_option_right, shownName)
                    else -> null
                }
                setOnClickListener {
                    s.choice = o.id
                    radios.forEach { (id, rb) -> rb.isChecked = id == o.id }
                    refresh()
                }
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }
            radios[o.id] = radio
            val card = panel(ctx) { box ->
                box.addView(
                    row(ctx).apply {
                        top(0)
                        o.audioId?.let { addView(clipIcon(it, name)) }
                        addArt(o.art)
                        addView(radio)
                        if (right || mine) {
                            addView(Rows.small(ctx, getString(if (right || outcome?.correct == true) R.string.letters_mark_right else R.string.letters_mark_wrong)).apply {
                                importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
                                setTypeface(typeface, Typeface.BOLD)
                                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
                            })
                        }
                    },
                )
            }
            card.setContentPadding(Rows.dp(ctx, 8), Rows.dp(ctx, 2), Rows.dp(ctx, 12), Rows.dp(ctx, 2))
            if (right || (mine && outcome?.correct == true)) tint(card, R.color.ok) else if (mine) tint(card, R.color.warn)
            host.addView(card)
        }

        val needed = (listOf(item.audioId) + options.map { it.audioId }).filterNotNull().distinct()
        if (needed.isNotEmpty()) addClipControls(host, needed)
        if (outcome == null) addCheck(host, wrongId) else addFeedback(host, item, outcome)
    }

    private fun addQuestionAudio(host: ViewGroup, audioId: String, mode: String, outcome: Outcome?) {
        val ctx = host.context
        host.addView(clipButton(audioId, getString(R.string.letters_listen)))
        if (s.transcript || outcome?.reveal == true) {
            val line = SpannableStringBuilder().append(english(letters.audio(audioId)?.transcript.orEmpty(), bold = true)).append(" ").append(letters.ipaOf(audioId))
            if (outcome == null) line.append(getString(R.string.letters_transcript_note))
            host.addView(Rows.body(ctx, line))
        } else if (outcome == null && (mode == EventMode.PRACTICE || mode == EventMode.RECOVERY)) {
            host.addView(
                plain(R.string.letters_transcript) {
                    s.transcript = true
                    render()
                },
            )
        }
    }

    /** Javob tanlansa tekshiriladi: tinglash shart emas. Yozuv ochilmasa savol baholanmaydi, uni qoldirsa bo'ladi. */
    private fun addCheck(host: ViewGroup, wrongId: String?) {
        val hint = Rows.small(host.context, getString(R.string.letters_pick_first))
        val skip = plain(R.string.letters_skip) { skip() }
        val check = primary(R.string.ex_check) { answer() }
        updaters += {
            val picked = s.choice != null && s.choice != wrongId
            hint.isVisible = !picked
            skip.isVisible = clips.failed
            check.isEnabled = picked && !clips.failed
        }
        host.addView(hint)
        host.addView(skip)
        host.addView(check)
    }

    private fun addFeedback(host: ViewGroup, item: LetterItem, outcome: Outcome) {
        val ctx = host.context
        val card = panel(ctx) {
            it.addView(strong(if (outcome.correct) R.string.ex_correct else R.string.ex_wrong))
            it.addView(Rows.body(ctx, if (outcome.reveal) item.whyUz else getString(R.string.letters_why_later)))
            if (outcome.note != null) it.addView(Rows.body(ctx, outcome.note).apply { setTypeface(typeface, Typeface.BOLD) })
            if (outcome.xp > 0) it.addView(Rows.small(ctx, getString(R.string.ex_result_xp, outcome.xp)))
            it.addView(primary(R.string.letters_next) { next() })
        }
        tint(card, if (outcome.correct) R.color.ok else R.color.warn)
        host.addView(card)
        focus = card
    }

    private fun addCanvas(host: ViewGroup, letter: String) {
        val ctx = host.context
        val pad = LetterCanvasView(ctx, letter)
        host.addView(
            panel(ctx) {
                it.addView(pad.apply {
                    layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { gravity = Gravity.CENTER_HORIZONTAL }
                })
                it.addView(plain(R.string.letters_canvas_clear) { pad.clear() })
                it.addView(Rows.small(ctx, getString(R.string.letters_canvas_note)))
            },
        )
    }

    private fun addExample(host: ViewGroup, example: LetterExample) {
        val ctx = host.context
        val text = SpannableStringBuilder(getString(R.string.letters_example))
        text.setSpan(StyleSpan(Typeface.BOLD), 0, text.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        host.addView(Rows.body(ctx, text.append(" ").append(example.textUz)))
        for (c in example.clips) host.addView(clipButton(c.audioId, c.labelUz))
    }

    /* ------------------------------- natija ------------------------------ */

    /** Har ko'nikma alohida: birinchi natija keyingi savollar bilan almashtirilmaydi. */
    private fun addResult(host: ViewGroup) {
        val ctx = host.context
        val states = states()
        val left = states.count { !it.proven }
        host.addView(heading(if (left == 0) getString(R.string.letters_result_done) else getString(R.string.letters_result_left, left)))
        host.addView(Rows.body(ctx, getString(if (left == 0) R.string.letters_result_done_body else R.string.letters_result_left_body)))
        val (solved, total) = LetterLessonLogic.practiceSummary(lesson, data.attempts, run.attemptId)
        host.addView(
            Rows.statRow(
                ctx,
                Rows.statTile(ctx, "$solved/$total", getString(R.string.letters_result_practice)),
                Rows.statTile(ctx, "${states.count { it.first == SkillResult.INDEPENDENT }}/${states.size}", getString(R.string.letters_result_test)),
            ),
        )
        for ((i, st) in states.withIndex()) {
            host.addView(
                panel(ctx) {
                    it.addView(strong(lesson.skillsUz.getValue(st.skill)))
                    val later = st.proven && st.first != SkillResult.INDEPENDENT
                    it.addView(Rows.small(ctx, getString((if (later) FIRST else RESULT).getValue(st.first))).apply { setTypeface(typeface, Typeface.BOLD) })
                    if (later) it.addView(Rows.small(ctx, getString(R.string.letters_result_later)))
                    if (st.proven) it.addView(Rows.body(ctx, lesson.goalsUz.getValue(st.skill)))
                    it.addView(Rows.body(ctx, st.last?.whyUz ?: getString(R.string.letters_result_unheard)))
                    if (!st.proven) {
                        if (st.last != null) addExample(it, lesson.examples.getValue(st.skill))
                        it.addView(
                            primary(if (st.last != null) R.string.letters_result_another else R.string.letters_result_answer) {
                                save(run.copy(part = LetterPart.TEST, step = i))
                            },
                        )
                        it.addView(
                            plain(R.string.letters_result_practice_again) {
                                save(run.copy(part = LetterPart.PRACTICE, step = LetterLessonLogic.practiceStepFor(lesson, st.skill)))
                            },
                        )
                    }
                },
            )
        }
        host.addView(plain(R.string.letters_restart) { save(LetterLessonLogic.newRun(lesson, LetterLessonLogic.newAttemptId())) })
        val exit = { val nav = findNavController(); if (!nav.popBackStack(R.id.learningPathFragment, false)) nav.navigate(R.id.learningPathFragment) }
        host.addView(if (left == 0) primary(R.string.letters_to_path, exit) else plain(R.string.letters_to_path, exit))
        host.addView(Rows.small(ctx, getString(R.string.letters_result_note)))
    }

    /* -------------------------------- audio ------------------------------- */

    private fun statusText(id: String) = getString(
        when (clips.statusOf(id)) {
            ClipPlayer.Status.IDLE -> R.string.letters_clip_idle
            ClipPlayer.Status.PLAYING -> R.string.letters_clip_playing
            ClipPlayer.Status.PAUSED -> R.string.letters_clip_paused
            ClipPlayer.Status.ERROR -> R.string.letters_clip_error
        },
    )

    private fun iconOf(id: String) =
        if (clips.statusOf(id) == ClipPlayer.Status.PLAYING) R.drawable.ic_pause else R.drawable.ic_listen

    private fun clipButton(id: String, label: CharSequence): View = Rows.button(requireContext(), label).apply {
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        top(8)
        updaters += {
            setIconResource(iconOf(id))
            contentDescription = SpannableStringBuilder(label).append(", ").append(statusText(id))
        }
        setOnClickListener { clips.toggle(id) }
    }

    /** Variant yonidagi alohida tinglash tugmasi: bosish javobni tanlamaydi. */
    private fun clipIcon(id: String, label: String): View = ImageButton(requireContext()).apply {
        background = Rows.ripple(context)
        imageTintList = ColorStateList.valueOf(Rows.themeColor(context, com.google.android.material.R.attr.colorPrimary))
        layoutParams = LinearLayout.LayoutParams(Rows.dp(context, 48), Rows.dp(context, 48))
        updaters += {
            setImageResource(iconOf(id))
            contentDescription = "$label, ${statusText(id)}"
        }
        setOnClickListener { clips.toggle(id) }
    }

    /** Tezlik, ovoz manbasi va yozuv ochilmaganda aniq xabar. */
    private fun addClipControls(host: ViewGroup, ids: List<String>) {
        val ctx = host.context
        val slow = Chip(ctx).apply {
            setText(R.string.letters_slow)
            isCheckable = true
            setOnClickListener { clips.slow = isChecked }
        }
        val failed = Rows.body(ctx, getString(R.string.letters_clip_failed)).apply {
            ViewCompat.setAccessibilityLiveRegion(this, ViewCompat.ACCESSIBILITY_LIVE_REGION_ASSERTIVE)
        }
        updaters += {
            slow.isChecked = clips.slow
            failed.isVisible = clips.failed
        }
        host.addView(
            row(ctx).apply {
                addView(slow)
                addView(Rows.small(ctx, ids.mapNotNull { letters.audio(it)?.voiceLabelUz }.distinct().joinToString()).apply {
                    layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginStart = Rows.dp(ctx, 12) }
                })
            },
        )
        host.addView(failed)
    }

    /* ------------------------------ qismlar ------------------------------ */

    /** Sahifa sarlavhasi; [first] — yangi sahifada ekran o'quvchi shu yerdan boshlaydi. */
    private fun heading(text: CharSequence, first: Boolean = true): TextView = Rows.title(requireContext(), text).apply {
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        top(16)
        ViewCompat.setAccessibilityHeading(this, true)
        if (first && focus == null) focus = this
    }

    private fun strong(res: Int): TextView = strong(getString(res))

    private fun strong(text: CharSequence): TextView =
        Rows.body(requireContext(), text).apply { setTextAppearance(R.style.Text_Aea_Section); top(0) }

    private fun primary(res: Int, onClick: () -> Unit): MaterialButton =
        Rows.primaryButton(requireContext(), getString(res)).apply { setOnClickListener { onClick() } }

    private fun plain(res: Int, onClick: () -> Unit): MaterialButton =
        Rows.button(requireContext(), getString(res)).apply { setOnClickListener { onClick() } }

    private fun column(ctx: Context) = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }

    private fun row(ctx: Context) = LinearLayout(ctx).apply {
        gravity = Gravity.CENTER_VERTICAL
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        top(8)
    }

    /** Bosilmaydigan karta: ichidagi matn va tugmalar alohida o'qiladi. */
    private fun panel(ctx: Context, fill: (LinearLayout) -> Unit): MaterialCardView = Rows.card(ctx).apply {
        isClickable = false
        isFocusable = false
        val pad = Rows.dp(ctx, 14)
        setContentPadding(pad, pad, pad, pad)
        addView(column(ctx).also(fill))
    }

    private fun tint(card: MaterialCardView, colorRes: Int) {
        val c = card.context.getColor(colorRes)
        card.strokeColor = c
        card.strokeWidth = Rows.dp(card.context, 2)
        card.setCardBackgroundColor(ColorUtils.compositeColors(ColorUtils.setAlphaComponent(c, 0x1F), Rows.themeColor(card.context, com.google.android.material.R.attr.colorSurface)))
    }

    private fun View.top(dp: Int) {
        (layoutParams as? ViewGroup.MarginLayoutParams)?.topMargin = Rows.dp(context, dp)
    }

    companion object {
        private val PARTS = listOf(
            LetterPart.BOOK to R.string.letters_part_book,
            LetterPart.PRACTICE to R.string.letters_part_practice,
            LetterPart.TEST to R.string.letters_part_test,
            LetterPart.RESULT to R.string.letters_part_result,
        )
        private val BADGE = mapOf(
            EventMode.SAMPLE to R.string.letters_badge_sample,
            EventMode.PRACTICE to R.string.letters_badge_practice,
            EventMode.TEST to R.string.letters_part_test,
            EventMode.RECOVERY to R.string.letters_badge_recovery,
            EventMode.REVIEW to R.string.letters_action_review,
        )
        private val NOTE = mapOf(
            EventMode.SAMPLE to R.string.letters_note_sample,
            EventMode.TEST to R.string.letters_note_test,
            EventMode.RECOVERY to R.string.letters_note_recovery,
        )
        /** Ko'nikma boshqa savolda bajarilgach ham birinchi natija ko'rinib turadi. */
        private val FIRST = mapOf(
            SkillResult.HELPED to R.string.letters_first_helped,
            SkillResult.WRONG to R.string.letters_first_wrong,
            SkillResult.NONE to R.string.letters_first_none,
        )

        private val RESULT = mapOf(
            SkillResult.INDEPENDENT to R.string.letters_skill_independent,
            SkillResult.HELPED to R.string.letters_skill_helped,
            SkillResult.WRONG to R.string.letters_skill_wrong,
            SkillResult.NONE to R.string.letters_skill_none,
        )

        /** Inglizcha so'z: ekran o'quvchi uni inglizcha o'qiydi. */
        fun english(text: String, bold: Boolean = false): CharSequence = SpannableString(text).apply {
            setSpan(LocaleSpan(Locale.ENGLISH), 0, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            if (bold) setSpan(StyleSpan(Typeface.BOLD), 0, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }

        /** Darajaning qisqa darslari ro'yxati (veb `LetterLessonCard.tsx`): hech bir kunni qulflamaydi. */
        fun addCards(f: Fragment, host: ViewGroup, level: String) {
            val ctx = f.requireContext()
            val data = f.container().store.state.value.data
            val lessons = f.container().content.letters().lessons.filter { it.level == level }
            if (lessons.isEmpty()) return
            val body = when (level) {
                Levels.A0 -> R.string.letters_card_body
                Levels.A1 -> R.string.letters_card_body_a1
                else -> R.string.letters_card_body_a2
            }
            host.addView(Rows.sectionTitle(ctx, f.getString(if (level == Levels.A0) R.string.letters_card_title else R.string.letters_card_title_a1)))
            host.addView(Rows.small(ctx, f.getString(body)))
            var module = ""
            for (l in lessons) {
                if (l.moduleUz != module) host.addView(Rows.small(ctx, l.moduleUz).apply { setTypeface(typeface, Typeface.BOLD) })
                module = l.moduleUz
                val run = data.letters[l.id]
                val done = LetterLessonLogic.letterDone(data.path.passedTests, l.id)
                val due = LetterLessonLogic.dueSkills(l, data.srs, data.attempts, System.currentTimeMillis()).isNotEmpty()
                val sub = buildList {
                    add(l.minutesUz)
                    if (done) add(f.getString(R.string.letters_done))
                    if (due) add(f.getString(R.string.letters_due))
                }
                val action = when {
                    due -> R.string.letters_action_review
                    run != null && run.part != LetterPart.RESULT -> R.string.letters_action_continue
                    done || run != null -> R.string.letters_action_result
                    else -> R.string.letters_action_start
                }
                host.addView(
                    Rows.row(ctx, l.titleUz, sub.joinToString(" · "), f.getString(action)) {
                        Nav.open(f, R.id.letterLessonFragment, l.id, l.titleUz)
                    },
                )
            }
        }
    }
}
