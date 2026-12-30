package com.dadaxon.aienglishacademy.ui.runner

import com.dadaxon.aienglishacademy.ui.UsageTracker
import com.dadaxon.aienglishacademy.data.VOCAB_QUIZ_PREFIX
import com.dadaxon.aienglishacademy.domain.SrsGrade
import com.dadaxon.aienglishacademy.domain.vocabIdOfExercise
import com.dadaxon.aienglishacademy.domain.withQuizOptions
import android.content.Context
import android.os.Bundle
import android.os.SystemClock
import android.speech.tts.TextToSpeech
import android.text.InputType
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.InputMethodManager
import android.widget.CheckBox
import android.widget.CompoundButton
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.fragment.app.Fragment
import androidx.navigation.fragment.findNavController
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.container
import com.dadaxon.aienglishacademy.data.AttemptRecord
import com.dadaxon.aienglishacademy.data.Exercise
import com.dadaxon.aienglishacademy.data.GameConfig
import com.dadaxon.aienglishacademy.data.Kinds
import com.dadaxon.aienglishacademy.data.QuestionSource
import com.dadaxon.aienglishacademy.data.SectionTest
import com.dadaxon.aienglishacademy.data.Source
import com.dadaxon.aienglishacademy.databinding.FragmentExerciseBinding
import com.dadaxon.aienglishacademy.domain.CheckOutcome
import com.dadaxon.aienglishacademy.domain.JUMP_PASS_SCORE
import com.dadaxon.aienglishacademy.domain.buildChain
import com.dadaxon.aienglishacademy.domain.checkAnswer
import com.dadaxon.aienglishacademy.domain.GameLogic
import com.dadaxon.aienglishacademy.domain.evaluateLevelPromotion
import com.dadaxon.aienglishacademy.domain.LESSON_SPEAK_PREFIX
import com.dadaxon.aienglishacademy.domain.LESSON_WRITING_PREFIX
import com.dadaxon.aienglishacademy.domain.isRuleJudgement
import com.dadaxon.aienglishacademy.domain.jumpPassed
import com.dadaxon.aienglishacademy.domain.jumpScore
import com.dadaxon.aienglishacademy.domain.nextExerciseIndex
import com.dadaxon.aienglishacademy.domain.sectionLabelForId
import com.dadaxon.aienglishacademy.domain.skillEvidence
import com.dadaxon.aienglishacademy.domain.stepDoneChecker
import com.dadaxon.aienglishacademy.domain.tfngOptions
import com.dadaxon.aienglishacademy.domain.translationBank
import com.dadaxon.aienglishacademy.domain.wordOrderAnswer
import com.dadaxon.aienglishacademy.domain.xpForAttempt
import com.dadaxon.aienglishacademy.store.AppStore
import com.dadaxon.aienglishacademy.store.StoreAction
import com.dadaxon.aienglishacademy.ui.ClipPlayer
import com.dadaxon.aienglishacademy.ui.LearningPathFragment
import com.dadaxon.aienglishacademy.ui.MascotDialog
import com.dadaxon.aienglishacademy.ui.MascotView
import com.dadaxon.aienglishacademy.ui.Motion
import com.dadaxon.aienglishacademy.ui.Nav
import com.dadaxon.aienglishacademy.ui.Rows
import com.google.android.material.button.MaterialButton
import com.google.android.material.chip.Chip
import com.google.android.material.chip.ChipGroup
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.textfield.TextInputEditText
import com.google.android.material.textfield.TextInputLayout
import java.util.Locale
import java.util.UUID

/**
 * Mashq pleyeri — 6 mashq turi bitta ekranda.
 *
 * MANBA: veb `src/pages/…Practice…` sahifalari + `src/lib/check.ts`. Tekshirish qoidalari
 * (`checkAnswer`) va natijaga moslash (`nextExerciseIndex`) domen qatlamidan
 * olinadi — burada faqat interfeys, hisobga olish va qaytarish bor.
 *
 * Ish tartibi:
 *  1. Arguméntdagi mashq id'lari kontentdan ochiladi (topilmagan id o'tkazib
 *     yuboriladi — sabab ekranda ochiq aytiladi, son ixtir qilinmaydi).
 *  2. Javob yig'iladi → `checkAnswer` → natija kartasi + mascot kayfiyati.
 *  3. Har tekshirish `StoreAction.Attempt` bilan saqlanadi (XP, kundalik
 *     hisob, Xatolar daftariga tushadi) va sinxron navbatiga qo'shiladi.
 *  4. Yakunda umumiy hisob, XP va (dalil yetarli bo'lsa) daraja tavsiyasi.
 */
class ExerciseFragment : Fragment() {

    private var _b: FragmentExerciseBinding? = null
    private val b get() = requireNotNull(_b)

    private var pool: List<Exercise> = emptyList()

    /** Kontentda topilmagan id'lar soni — hisobotda ochiq ko'rsatiladi. */
    private var missingCount = 0
    private var index = 0
    private val results = ArrayList<CheckOutcome>()
    private var checked = false
    private var finished = false
    private var exerciseStart = 0L
    private var xpGained = 0
    private var secondsSpent = 0

    /** Dars boşidagi zanjir: tugaganda uzaysa, «ketma-ket kunlar» oynasi çiqadi. */
    private var streakBefore = 0
    private val tried = HashSet<String>()

    // Joriy mashq interfeys holati (turiga qarab bittasi faol).
    private var chosenOption = -1
    private var tfAnswer: String? = null
    private var chosenLeft: String? = null
    private var leftLabels: List<String> = emptyList()
    private val matches = LinkedHashMap<String, String>()
    private var gapFields: List<TextInputEditText> = emptyList()
    private var bankTokens: List<String> = emptyList()

    /** Tarjima klaviaturada yozilmoqda; `false` — söz plitkalari. */
    private var transTyping = false
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private val orderChosen = ArrayList<Int>()

    // 2026-11-08 — yangi turlar holati
    private val msChosen = sortedSetOf<Int>()
    private var dcChoices: Array<String?> = emptyArray()
    private var currentKind: String = ""

    private var contentId: String? = null
    private var dayId: String? = null
    private var source: String = Source.PRACTICE

    /**
     * Bo'lim SAKRASH testi bo'lsa — bo'lim id'si (`Nav.ARG_SECTION_ID`).
     * Kun testi (`dayId`) bilan aralashmasligi uchun alohida: sakrashda
     * KUN ochiq berilmaydi, natija `applySectionJump`ga yoziladi.
     */
    private var jumpSectionId: String? = null

    /**
     * Baholanadigan test: savollar tartib bilan bir martadan beriladi, javobni
     * ochib beradigan yordam yo'q, ball hamma savolga nisbatan hisoblanadi.
     */
    private val graded get() = source != Source.PRACTICE

    /** Takrorlash menejeri: so'z mashqi javobi SRS'ga ham yoziladi (`Nav.ARG_GRADE_VOCAB`). */
    private var gradeVocab = false

    /** Savol manbasi: ID, matn yoki audio (`showSource`). Shu manbali keyingi savolda holati saqlanadi. */
    private var sourceId = ""
    private var sourceText = ""
    private var sourceClip: String? = null
    private var sourceOpen = false
    private var clips: ClipPlayer? = null

    /** Testda har savolning natijasi (veb `acc.current[ex.id]`): ball savollar SONIGA bo'linadi. */
    private val testOutcomes = LinkedHashMap<String, CheckOutcome>()

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, saved: Bundle?): View {
        _b = FragmentExerciseBinding.inflate(inflater, container, false)
        return b.root
    }

    override fun onViewCreated(view: View, saved: Bundle?) {
        contentId = Nav.stringArg(this, Nav.ARG_CONTENT_ID)
        dayId = Nav.stringArg(this, Nav.ARG_DAY_ID)
        source = Nav.stringArg(this, Nav.ARG_SOURCE) ?: Source.PRACTICE
        jumpSectionId = Nav.stringArg(this, Nav.ARG_SECTION_ID)

        gradeVocab = Nav.stringArg(this, Nav.ARG_GRADE_VOCAB) == "1"
        val ids = Nav.stringListArg(this, Nav.ARG_EXERCISE_IDS)
        val cr = container().content
        val resolved = ArrayList<Exercise>(ids.size)
        var miss = 0
        // Lug'at savoli id'dan variantsiz tiklanadi — havuzdan to'ldiriladi (veb Takrorlash menejeri kabi).
        val quizPool by lazy { runCatching { cr.allVocab() }.getOrElse { emptyList() } }
        for (id in ids) {
            val e = cr.findExercise(id)
            if (e == null) miss++ else resolved.add(withQuizOptions(e, if (id.startsWith(VOCAB_QUIZ_PREFIX)) quizPool else emptyList()))
        }
        pool = resolved
        missingCount = miss

        (activity as? AppCompatActivity)?.supportActionBar?.title =
            Nav.titleArg(this, R.string.ex_title)
        b.exMascot.setMood(MascotView.Mood.NEUTRAL)
        b.summaryMascot.setMood(MascotView.Mood.CHEER)
        b.summaryLeft.setHero(MascotView.Hero.LOLA)
        b.summaryRight.setHero(MascotView.Hero.TRAVELER)
        b.streakHero.setHero(MascotView.Hero.QOPLON)
        streakBefore = container().store.streakValue()

        b.exCheck.setOnClickListener { onCheck() }
        b.exNext.setOnClickListener { onNext() }
        b.exSkip.setOnClickListener { onSkip() }
        b.exClose.setOnClickListener { onClose() }
        b.matchClear.setOnClickListener { clearMatches() }
        b.orderClear.setOnClickListener { clearOrder() }
        b.transGiveUp.setOnClickListener { onGiveUp() }
        b.transMode.setOnClickListener { pool.getOrNull(index)?.takeIf { !checked }?.let { showTranslationInput(it, typing = !transTyping) } }
        b.orderListen.setOnClickListener { pool.getOrNull(index)?.let(::speakSentence) }
        // Dars gaplari ovozsiz çiqmasin: dvigatel oldindan tayyorlanadi.
        if (pool.any(::isSpoken)) tts = TextToSpeech(requireContext().applicationContext) { ttsReady = it == TextToSpeech.SUCCESS }
        b.exSource.setOnClickListener { onSource() }
        // Darvoza havolalari (veb: `<Link to="/vocabulary">` va `/settings`):
        // birinchi HAQIQIY takrorlash darsini ochadi (SRS navbati — yurak
        // qaytaradi), ikkinchi sozlamani ochadi (o'chirish tugmasi u yerda).
        b.heartsGatePractice.setOnClickListener {
            findNavController().navigate(R.id.vocabReviewFragment)
        }
        b.heartsGateSettings.setOnClickListener {
            findNavController().navigate(R.id.settingsFragment)
        }

        if (pool.isEmpty()) {
            b.exEmpty.visibility = View.VISIBLE
            b.exBottom.visibility = View.GONE
            b.exBody.visibility = View.GONE
            // Mashq yo'q — jarayon chizig'i ham yo'q (soxta to'ldirilgan bar
            // ko'rsatilmaydi; vebda shu holatda runner umuman chizilmaydi).
            b.exBar.visibility = View.GONE
            return
        }
        showExercise(index)
    }

    /* --------------------------- yurak darvozaSI ------------------------- */

    /**
     * Yurak darvozaSI — veb `ExerciseRunner.tsx` dagi `blocked =
     * hearts.blocked && !heartFree` moslamasi.
     *
     * Qoida (foydalanuvchi tanlovi): darvoza DARS BOSHLANISHIDA tekshiriladi —
     * mock imtihon, diagnostika va bo'lim testlarida (`HEART_FREE_SOURCES`)
     * umuman ishlamaydi. Holat `GameLogic.heartsView`dan o'qiladi: sonlar
     * ixtir qilinmaydi, sozlamada yuraklar o'chirilgan bo'lsa `blocked=false`.
     */
    private fun heartsGateBlocked(): Boolean {
        val hearts = GameLogic.heartsView(container().store.state.value.data, System.currentTimeMillis())
        b.exHearts.visibility = if (hearts.enabled && !GameLogic.heartFreeSource(source)) View.VISIBLE else View.GONE
        b.exHearts.text = hearts.count.toString()
        b.exHearts.contentDescription = getString(R.string.hud_hearts, hearts.count, hearts.max)
        val blocked = hearts.blocked && !GameLogic.heartFreeSource(source)
        b.heartsGate.visibility = if (blocked) View.VISIBLE else View.GONE
        if (blocked) {
            b.heartsGateTitle.text = getString(R.string.hearts_blocked_title) +
                if (hearts.minutesLeft > 0) getString(R.string.hearts_blocked_next, hearts.minutesLeft) else ""
            b.heartsGateHint.text = getString(
                R.string.hearts_blocked_hint,
                hearts.practiceNeeded,
                GameConfig.HEART_COMBO_STREAK,
            )
        }
        return blocked
    }

    /* ------------------------------ combo ------------------------------ */

    /**
     * Combo satiri (`R.id.exCombo`) — vebdagi combo chipining moslamasi
     * (`ExerciseRunner.tsx`: `showCombo = comboTracked && combo >= 2`).
     *
     * FAQAT HAQIQIY HOLAT: son `data.game.combo`dan olinadi — bu fayl
     * `GameLogic.afterAttempt` (`val combo = if (correct) base.combo + 1 else 0`)
     * tomonidan yoziladi va bizning har tekshiruvimiz `StoreAction.Attempt`
     * bilan shu yo'ldan o'tadi. Kombozorni o'zim sanamayman.
     *
     * Mobilda `comboTracked` doim true: ExerciseFragment HAR javobni
     * `StoreAction.Attempt` bilan yozadi. Onboarding'dagi diagnostika esa
     * alohida pleyerdan foydalanadi (`OnboardingFragment`) — u yerda
     * `recordAttempt` yo'q, shuning uchun combo satiri ham yo'q.
     *
     * Yurak qaytishigacha nechta qolgani — `GameConfig.HEART_COMBO_STREAK`
     * (5) dan hisoblanadi. `combo % 5 == 0` bo'lsa yurak ALLAQACHON qaytgan
     * (afterAttempt qoidasi) — "yana N" deb aldash kerak emas.
     */
    private fun showCombo() {
        val data = container().store.state.value.data
        val combo = GameLogic.dayCombo(data.game)
        if (combo < 2) {
            b.exCombo.visibility = View.GONE
            b.exCombo.text = ""
            return
        }
        val hearts = GameLogic.heartsView(data, System.currentTimeMillis())
        val free = GameLogic.heartFreeSource(source)
        val toHeart = combo % GameConfig.HEART_COMBO_STREAK == 0
        val sb = StringBuilder(getString(R.string.ex_combo, combo))
        if (hearts.enabled && !free && hearts.count < GameConfig.HEARTS_MAX && !toHeart) {
            sb.append(getString(R.string.ex_combo_heart, GameConfig.HEART_COMBO_STREAK - combo % GameConfig.HEART_COMBO_STREAK))
        }
        b.exCombo.text = sb
        b.exCombo.visibility = View.VISIBLE
    }

    /* ------------------------ jarayon chizig'i -------------------------- */

    /**
     * Mashq jarayonining chizig'i (`R.id.exBar`) — DULO tepadagi siljiydigan
     * chiziqning bizdagi ko'rinishi. Vebdagi moslash: `ExerciseRunner.tsx`
     * dagi `answeredCount` / `progressPct` / `.aea-step-bar`.
     *
     * HALOLLIK: son ixtir qilinmaydi. Qoida vebdagi `answeredCount`
     * (`ExerciseRunner.tsx`: `state === 'answered' ? index + 1 : index`)
     * BILAN BIR XIL — tekshirilgunga qadar `index` ta, tekshirilgach
     * `index + 1` ta. Mashq o'tkazib yuborilsa ham joyi almashadi (navbat
     * oldinga suriladi), shuning uchun bar ham suriladi.
     * Eski `exCounter` matni (`R.string.ex_index`) yo'qolmadi: u
     * `contentDescription` bo'lib qoldi, ekranni o'qiydigan dastur shu
     * sonni o'qiydi.
     *
     * `animate` — harakat byudjeti ichida siljiydi (`ProgressBar`ning
     * o'z animatsiyasi; yangi ms soni kiritilmagan). Harakat
     * o'chirilganda (`Motion.enabled` false) birdan joyiga o'tadi — vebdagi
     * `html.no-motion` qoidasi bilan BIR xil xulq.
     */
    private fun showProgress(animate: Boolean) {
        val total = pool.size
        val done = if (checked) index + 1 else index
        b.exBar.visibility = View.VISIBLE
        val pct = if (total > 0) (done.coerceIn(0, total) * 100 / total) else 0
        b.exBar.setProgress(pct, animate && Motion.enabled(requireContext()))
        b.exBar.contentDescription = getString(R.string.ex_index, done, total)
    }

    /* --------------------------- savol manbasi -------------------------- */

    /**
     * Matnga yoki audioga tayanadigan savolning manbasi yonida turadi
     * (veb `components/QuestionSource.tsx`).
     *
     * ESKI XATO: «2-kun matniga asoslanib…» savoli matnsiz chiqardi. Matn
     * tugma bilan ochiladi: testdagi topshiriqlarning bir qismi «matnni eslab»
     * deydi, ochiq matn unga zid bo'lardi.
     */
    private fun showSource(e: Exercise) {
        val excerpt = e.passageExcerpt.orEmpty()
        val id = if (excerpt.isBlank()) e.passageId.orEmpty() else ""
        if (id != sourceId) {
            clips?.stop()
            sourceId = id
            sourceOpen = false
        }
        val found = if (id.isEmpty()) null else runCatching { container().content.findQuestionSource(id) }.getOrNull()
        sourceClip = (found as? QuestionSource.Audio)?.item?.audio?.takeIf { it.fileAvailable && it.src.isNotBlank() }?.src
        sourceText = when (found) {
            is QuestionSource.Passage -> found.item.paragraphs.joinToString("\n\n")
            // Audio fayli yo'q suhbat: o'qish yagona yo'l (`ListeningFragment` bilan bir xil).
            is QuestionSource.Audio -> if (sourceClip == null) found.item.audio.transcript.joinToString("\n") { it.text } else ""
            null -> excerpt
        }
        renderSource()
    }

    private fun renderSource() {
        val box = _b ?: return
        val clip = sourceClip
        val playing = clip != null && clips?.statusOf(clip) == ClipPlayer.Status.PLAYING
        // Parcha savolning o'zida bo'lsa tugma yo'q: matn doim ko'rinadi.
        box.exSource.visibility = if (clip != null || (sourceId.isNotEmpty() && sourceText.isNotBlank())) View.VISIBLE else View.GONE
        box.exSource.setText(
            when {
                playing -> R.string.listening_pause
                clip != null -> R.string.ex_source_listen
                sourceOpen -> R.string.ex_source_close
                else -> R.string.ex_source_open
            },
        )
        if (clip == null) box.exSource.icon = null else box.exSource.setIconResource(if (playing) R.drawable.ic_pause else R.drawable.ic_listen)
        box.exPassage.text = sourceText
        box.exPassage.visibility = if (sourceText.isNotBlank() && (sourceId.isEmpty() || sourceOpen)) View.VISIBLE else View.GONE
    }

    private fun onSource() {
        val clip = sourceClip
        if (clip == null) {
            sourceOpen = !sourceOpen
            renderSource()
            return
        }
        val player = clips ?: ClipPlayer(
            requireContext(),
            pathOf = { "audio/" + it.substringAfterLast('/') },
            onChange = ::renderSource,
            onHeard = {},
        ).also { clips = it }
        player.toggle(clip)
        if (player.failed) Toast.makeText(requireContext(), R.string.listening_audio_missing, Toast.LENGTH_SHORT).show()
    }

    override fun onPause() {
        super.onPause()
        clips?.pause()
    }

    /* --------------------------- mashqni ochish ------------------------- */

    private fun showExercise(i: Int) {
        val ctx = requireContext()
        val e = pool.getOrNull(i) ?: run {
            onFinish()
            return
        }
        index = i
        checked = false
        exerciseStart = SystemClock.elapsedRealtime()

        val gateBlocked = heartsGateBlocked()
        finished = false
        b.exTop.visibility = View.VISIBLE
        b.exBody.visibility = View.VISIBLE
        b.resultMascot.visibility = View.INVISIBLE
        b.exMascot.setHero(SPEAKERS[Math.floorMod(e.id.hashCode(), SPEAKERS.size)])
        b.exBottom.setBackgroundResource(R.drawable.bg_nav_top)
        b.summaryCard.visibility = View.GONE
        b.exEmpty.visibility = View.GONE
        showProgress(animate = false)
        showCombo()
        b.exTimer.text = ""
        b.exSkill.text = Rows.skillName(ctx, e.skill) + " · " + e.level
        b.exInstruction.text = e.instructionUz
        b.exInstruction.visibility = View.VISIBLE

        showSource(e)

        hideAllInputs()
        currentKind = e.kind
        var supported = true
        when (e.kind) {
            Kinds.MULTIPLE_CHOICE -> supported = buildChoice(e)
            Kinds.TRUE_FALSE_NOTGIVEN -> supported = buildTfng(e)
            Kinds.MATCHING -> supported = buildMatching(e)
            Kinds.GAP_FILL -> buildGap(e)
            Kinds.WORD_ORDER -> supported = buildOrder(e)
            Kinds.TRANSLATION -> buildTranslation(e)
            Kinds.MULTI_SELECT -> supported = buildMultiSelect(e)
            Kinds.DROPDOWN_CLOZE -> supported = buildDropdown(e)
            Kinds.SEQUENCE -> supported = buildSequence(e)
            Kinds.CATEGORIZE -> supported = buildCategorize(e)
            Kinds.SHORT_ANSWER -> buildShortAnswer(e)
            else -> supported = false
        }
        b.exUnsupported.visibility = if (supported) View.GONE else View.VISIBLE
        // Savol topshiriqning o'zi bo'lsa bir matn ikki marta chiqmasin.
        if (b.exQuestion.text.toString() == e.instructionUz) b.exInstruction.visibility = View.GONE
        // Darvoza yopiq bo'lsa TEKSHIRISH tugmasi ham o'chiriladi (veb:
        // `<Button ... disabled={!canCheck || blocked}>`), javobni tanlash
        // esa mumkin — yuraklar o'rtada tiklanishi mumkin.
        b.exCheck.visibility = if (supported && !gateBlocked) View.VISIBLE else View.GONE
        b.exNext.visibility = View.GONE
        b.exSkip.visibility = if (supported) View.VISIBLE else View.GONE
        b.resultCard.visibility = View.GONE
        b.exMascot.setMood(MascotView.Mood.NEUTRAL)
        b.exScroll.scrollTo(0, 0)

        // Harakat: mashq bloki pastdan kiradi (DULO mashq o'tish animatsiyasining
        // mohiyati — eski mashq yo'qoladi, yangisi kiradi). O'chirilganda view
        // darhol holatida qoladi (`Motion.enabled` tekshiriladi).
        Motion.stepIn(b.exInstruction, enter = true)
        Motion.stepIn(b.exSkill, enter = true)
    }

    private fun hideAllInputs() {
        chosenOption = -1
        tfAnswer = null
        chosenLeft = null
        leftLabels = emptyList()
        matches.clear()
        gapFields = emptyList()
        bankTokens = emptyList()
        orderChosen.clear()
        msChosen.clear()
        dcChoices = emptyArray()
        b.choiceGroup.visibility = View.GONE
        b.matchCard.visibility = View.GONE
        b.gapCard.visibility = View.GONE
        b.orderCard.visibility = View.GONE
        b.transCard.visibility = View.GONE
        b.exUnsupported.visibility = View.GONE
        b.choiceGroup.removeAllViews()
        b.matchLeft.removeAllViews()
        b.matchRight.removeAllViews()
        b.gapFields.removeAllViews()
        b.wordBank.removeAllViews()
        b.orderBank.removeAllViews()
        b.matchStatus.text = ""
        b.orderAnswer.removeAllViews()
        b.exQuestion.text = ""
        b.transField.setText("")
    }

    /** multiple-choice — variantlar ro'yxati (javob: indeks). */
    private fun buildChoice(e: Exercise): Boolean {
        val ctx = requireContext()
        val opts = e.options ?: emptyList()
        if (opts.isEmpty()) return false
        b.exQuestion.text = e.question ?: e.instructionUz
        b.choiceGroup.removeAllViews()
        for (opt in opts) {
            val rb = RadioButton(ctx).apply {
                text = opt
                id = View.generateViewId()
                asOption(this)
                pressOnTouch(this)
            }
            b.choiceGroup.addView(rb)
        }
        b.choiceGroup.setOnCheckedChangeListener { group, checkedId ->
            chosenOption = (0 until group.childCount)
                .firstOrNull { group.getChildAt(it).id == checkedId } ?: -1
        }
        b.choiceGroup.visibility = View.VISIBLE
        return true
    }

    /** Variant — butun qatori bosiladigan plitka; oltin rangda, tanlangani yaşil. */
    private fun asOption(v: CompoundButton) {
        val ctx = v.context
        v.buttonDrawable = null
        v.setTextAppearance(R.style.Text_Aea_Body)
        v.setTypeface(v.typeface, android.graphics.Typeface.BOLD)
        v.setTextColor(ctx.getColorStateList(R.color.answer_text))
        v.setBackgroundResource(R.drawable.bg_answer)
        v.gravity = android.view.Gravity.CENTER
        v.minHeight = Rows.dp(ctx, 56)
        v.setPadding(Rows.dp(ctx, 16), Rows.dp(ctx, 14), Rows.dp(ctx, 16), Rows.dp(ctx, 18))
        v.layoutParams = RadioGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT,
        ).apply { bottomMargin = Rows.dp(ctx, 10) }
    }

    /** Tekşiruvdan keyin: to'g'ri variant yashil, xato tanlangani qizil; endi bosilmaydi. */
    private fun markOptions(e: Exercise) {
        val right: Set<Int> = when (e.kind) {
            Kinds.MULTIPLE_CHOICE -> setOf(e.answerIndex)
            Kinds.MULTI_SELECT -> e.answerIndexes.orEmpty().toSet()
            Kinds.TRUE_FALSE_NOTGIVEN ->
                (0 until b.choiceGroup.childCount).filter { b.choiceGroup.getChildAt(it).tag == e.answer }.toSet()
            else -> return
        }
        for (i in 0 until b.choiceGroup.childCount) {
            val v = b.choiceGroup.getChildAt(i) as CompoundButton
            v.isClickable = false
            val ok = i in right
            if (!ok && !v.isChecked) continue
            v.setBackgroundResource(if (ok) R.drawable.bg_tile_ok else R.drawable.bg_tile_err)
            v.setTextColor(if (ok) MINT_TEXT else v.context.getColor(R.color.white))
            v.setCompoundDrawablesRelativeWithIntrinsicBounds(0, 0, if (ok) R.drawable.mark_ok else R.drawable.mark_err, 0)
        }
    }

    /**
     * Bosish mikrota'siri — DULO'dagidek: tugma bosilganda seziladi.
     * Uzamlik `pressMs` (`res/raw/motion_manifest.json` = 120 ms), vebda
     * `.aea-choice` sinfi (`src/index.css`) oranq bir xil bajariladi.
     *
     * Nega `ACTION_DOWN`da emas, bosish BOSHLANGANDA: `Motion.press` masshtabni
     * 0,97 dan 1,03 orqali 1 ga qaytaradi — ya'ni "bosilib, o'sib joyiga
     * tushadi". ACTION_UPni kutish tugmani sekinlashtirardi.
     *
     * `soundEffectsEnabled = false`: Android'ning o'z "klik" ovozi O'CHiriladi
     * — u tizim ovozi (boshqa studiyaning audiosiga o'xshash noise), bizning
     * javob ovozi esa `Motion.playFeedback` orqali javob BILAN bog'langan.
     */
    private fun pressOnTouch(v: View) {
        // Kotlin'da Java `setSoundEffectsEnabled(boolean)` — `isSoundEffectsEnabled`
        // (Java-getter nomining `is` bilan qaytarilishi).
        v.isSoundEffectsEnabled = false
        v.setOnTouchListener { view, ev ->
            if (ev.actionMasked == android.view.MotionEvent.ACTION_DOWN) Motion.press(view)
            false
        }
    }

    /** true-false-notgiven — uch javob; manba matni yo'q hukmda ikkitasi (`isRuleJudgement`). */
    private fun buildTfng(e: Exercise): Boolean {
        val ctx = requireContext()
        b.exQuestion.text = e.statement ?: e.question ?: e.instructionUz
        b.choiceGroup.removeAllViews()
        val keys = listOf(
            "true" to R.string.ex_tf_true,
            "false" to R.string.ex_tf_false,
            "notgiven" to R.string.ex_tf_notgiven,
        )
        val rule = if (isRuleJudgement(e)) tfngOptions(e).toMap() else null
        for ((key, res) in keys) {
            if (rule != null && key !in rule) continue
            val rb = RadioButton(ctx).apply {
                text = rule?.get(key) ?: getString(res)
                id = View.generateViewId()
                tag = key
                asOption(this)
                pressOnTouch(this)
            }
            b.choiceGroup.addView(rb)
        }
        // `firstOrNull` INDEKS qaytaradi (View emas!) — shuning uchun kalit so'z
        // shu ro'yxatdan indeks bo'yicha olinadi. eski yozuv `(v as? RadioButton)`
        // Edit`da abadiy null qaytarardi (xato: "cast can never succeed") va
        // javob hamisha "javob berilmagan" deb qolardi.
        b.choiceGroup.setOnCheckedChangeListener { group, checkedId ->
            val i = (0 until group.childCount)
                .firstOrNull { group.getChildAt(it).id == checkedId }
            tfAnswer = i?.let { keys[it].first }
        }
        b.choiceGroup.visibility = View.VISIBLE
        return true
    }

    /**
     * matching — chapni bosib, keyin o'ngni bosish bilan juftlik tuziladi.
     * O'ng ustun har ochilishda BIR XIL tartibda aralashtiriladi (id hash'iga
     * asoslangan) — foydalanuvchi chalg'imasligi uchun.
     */
    private fun buildMatching(e: Exercise): Boolean {
        val ctx = requireContext()
        val pairs = e.pairs ?: emptyList()
        if (pairs.isEmpty()) return false
        leftLabels = pairs.map { it.left }

        for (p in pairs) {
            val btn = outlineButton(p.left)
            btn.setOnClickListener {
                chosenLeft = p.left
                markLeftSelection()
            }
            b.matchLeft.addView(btn)
        }
        val rightOrder = pairs.indices.toList()
            .shuffled(java.util.Random(e.id.hashCode().toLong() + 17L))
        for (i in rightOrder) {
            val value = pairs[i].right
            val btn = outlineButton(value)
            btn.setOnClickListener {
                val left = chosenLeft
                if (left == null) {
                    Toast.makeText(ctx, R.string.ex_match_hint, Toast.LENGTH_SHORT).show()
                } else {
                    matches[left] = value
                    chosenLeft = null
                    markLeftSelection()
                }
            }
            b.matchRight.addView(btn)
        }
        markLeftSelection()
        if (b.exQuestion.text.isEmpty()) b.exQuestion.setText(R.string.ex_match_hint)
        b.matchCard.visibility = View.VISIBLE
        return true
    }

    private fun outlineButton(label: String): MaterialButton {
        val ctx = requireContext()
        return MaterialButton(ctx, null, com.google.android.material.R.attr.materialButtonOutlinedStyle).apply {
            text = label
            isAllCaps = false
            textSize = 15f
            setBackgroundResource(R.drawable.bg_answer)
            setTextColor(ctx.getColorStateList(R.color.answer_text))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = Rows.dp(ctx, 6) }
            pressOnTouch(this)
        }
    }

    /** Chap ustundagi tugmalarda juftlik natijasini ko'rsatadi + hisob. */
    private fun markLeftSelection() {
        val total = leftLabels.size
        for (i in 0 until b.matchLeft.childCount) {
            val btn = b.matchLeft.getChildAt(i) as MaterialButton
            val label = leftLabels.getOrNull(i) ?: continue
            val paired = matches[label]
            btn.text = if (paired != null) "$label → $paired" else label
            btn.isActivated = label == chosenLeft
        }
        b.matchStatus.text = "${matches.size}/$total"
    }

    private fun clearMatches() {
        matches.clear()
        chosenLeft = null
        markLeftSelection()
    }

    /** gap-fill — har bo'shliq alohida maydon; so'z banki bosib to'ldiriladi. */
    private fun buildGap(e: Exercise) {
        val ctx = requireContext()
        val slots = (e.answers ?: emptyList()).size
        b.exQuestion.text = e.text ?: ""
        b.gapFields.removeAllViews()
        val fields = ArrayList<TextInputEditText>(slots)
        for (i in 0 until slots) {
            val lay = TextInputLayout(ctx, null, com.google.android.material.R.attr.textInputOutlinedStyle).apply {
                hint = getString(R.string.ex_gap_slot, i + 1)
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT,
                ).apply { topMargin = Rows.dp(ctx, 6) }
            }
            val f = TextInputEditText(lay.context) // TextInputLayout mavzusi: ramkali maydon
            f.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            lay.addView(
                f,
                LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT),
            )
            b.gapFields.addView(lay)
            fields.add(f)
        }
        gapFields = fields

        b.wordBank.removeAllViews()
        val bank = e.wordBank ?: emptyList()
        if (bank.isEmpty()) {
            b.wordBank.visibility = View.GONE
        } else {
            b.wordBank.visibility = View.VISIBLE
            for (w in bank.shuffled(java.util.Random(e.id.hashCode().toLong() + 5L))) {
                val chip = orderChip(w)
                chip.setOnClickListener { fillFirstEmptyGap(w) }
                b.wordBank.addView(chip)
            }
        }
        b.gapCard.visibility = View.VISIBLE
    }

    private fun fillFirstEmptyGap(word: String) {
        val f = gapFields.firstOrNull { (it.text?.toString() ?: "").isBlank() } ?: gapFields.lastOrNull()
        f?.setText(word)
    }

    /** word-order — bankdagi so'zlarni bosib tartib tuziladi. */
    private fun buildOrder(e: Exercise): Boolean {
        val bank = e.bank ?: emptyList()
        if (bank.isEmpty()) return false
        bankTokens = bank
        orderChosen.clear()

        b.exQuestion.text = e.noteUz?.ifBlank { null } ?: getString(R.string.ex_word_hint)
        fillOrderBank(bank)
        updateOrderUi()
        b.orderListen.visibility = if (isSpoken(e)) View.VISIBLE else View.GONE
        b.orderCard.visibility = View.VISIBLE
        return true
    }

    /** Dars gapi (yoziş, gapiriş): «Gapni tinglang…» topşiriği ovoz bilan beriladi. */
    private fun isSpoken(e: Exercise): Boolean = e.id.startsWith(LESSON_WRITING_PREFIX) || e.id.startsWith(LESSON_SPEAK_PREFIX)

    private fun speakSentence(e: Exercise) {
        val engine = tts
        val ok = engine != null && ttsReady &&
            runCatching { engine.setLanguage(Locale.ENGLISH) >= TextToSpeech.LANG_AVAILABLE }.getOrDefault(false) &&
            engine.speak(wordOrderAnswer(e).joinToString(" "), TextToSpeech.QUEUE_FLUSH, null, e.id) == TextToSpeech.SUCCESS
        if (!ok) Toast.makeText(requireContext(), R.string.vocab_tts_missing, Toast.LENGTH_SHORT).show()
    }

    private fun fillOrderBank(bank: List<String>) {
        b.orderBank.removeAllViews()
        for ((i, token) in bank.withIndex()) {
            val chip = orderChip(token)
            chip.tag = i
            chip.setOnClickListener { takeToken(i) }
            b.orderBank.addView(chip)
        }
    }

    /** Söz plitkasi: matn eniga teng oltin tugma. */
    private fun orderChip(token: String): MaterialButton = outlineButton(token).apply {
        val pad = Rows.dp(context, 14)
        minWidth = 0
        minimumWidth = 0
        setPadding(pad, Rows.dp(context, 9), pad, Rows.dp(context, 13))
        textSize = 17f
        layoutParams = ViewGroup.MarginLayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
    }

    private fun takeToken(i: Int) {
        if (checked || orderChosen.contains(i)) return
        orderChosen.add(i)
        updateOrderUi()
    }

    private fun clearOrder() {
        if (checked) return
        orderChosen.clear()
        updateOrderUi()
    }

    /** Tanlanganlar yuqorida tartib bilan turadi (bosilsa qaytadi), bankda o'rni bo'sh qoladi. */
    private fun updateOrderUi() {
        b.orderAnswer.removeAllViews()
        orderChosen.forEachIndexed { pos, i ->
            val token = bankTokens.getOrNull(i) ?: return@forEachIndexed
            val v = if (currentKind == Kinds.SEQUENCE) outlineButton("${pos + 1}. $token") else orderChip(token)
            v.setOnClickListener {
                if (!checked) {
                    orderChosen.remove(i)
                    updateOrderUi()
                }
            }
            b.orderAnswer.addView(v)
        }
        for (i in 0 until b.orderBank.childCount) {
            b.orderBank.getChildAt(i).isEnabled = i !in orderChosen // öçirilgani böş katak bölib körinadi
        }
    }

    /**
     * translation — söz plitkalari (veb `TranslationInput` bilan bir xil), xohlagan klaviaturada yozadi.
     *
     * ESKI XATO: faqat erkin matn edi, köp maşqda esa bitta javob qabul qilinadi —
     * boşqaça aytilgan töğri tarjima «xato» deb baholanardi.
     */
    private fun buildTranslation(e: Exercise) {
        b.exQuestion.text = e.source ?: e.question ?: e.instructionUz
        b.transGiveUp.visibility = if (graded) View.GONE else View.VISIBLE
        b.transCard.visibility = View.VISIBLE
        showTranslationInput(e, typing = false)
    }

    private fun showTranslationInput(e: Exercise, typing: Boolean) {
        val vocab = runCatching { container().content.bundle(e.level).vocab }.getOrElse { emptyList() }
        val bank = translationBank(e, vocab)
        transTyping = typing || bank.isEmpty()
        b.transField.setText("")
        orderChosen.clear()
        bankTokens = bank
        fillOrderBank(bank)
        updateOrderUi()
        b.orderListen.visibility = View.GONE
        b.orderCard.visibility = if (transTyping) View.GONE else View.VISIBLE
        b.transLayout.visibility = if (transTyping) View.VISIBLE else View.GONE
        b.transMode.visibility = if (bank.isEmpty()) View.GONE else View.VISIBLE
        b.transMode.setText(if (transTyping) R.string.ex_translation_tiles else R.string.ex_translation_type)
    }

    /* ------------------- 2026-11-08: yangi turlar (veb bilan bir xil) ------------------- */

    /** multi-select — checkbox'lar (javob: tanlangan indekslar ro'yxati). */
    private fun buildMultiSelect(e: Exercise): Boolean {
        val ctx = requireContext()
        val opts = e.options ?: emptyList()
        if (opts.isEmpty()) return false
        b.exQuestion.text = (e.question ?: e.instructionUz) + "\n" + getString(R.string.ex_multi_hint)
        b.choiceGroup.removeAllViews()
        b.choiceGroup.setOnCheckedChangeListener(null)
        for ((i, opt) in opts.withIndex()) {
            val cb = CheckBox(ctx).apply {
                text = opt
                id = View.generateViewId()
                asOption(this)
                pressOnTouch(this)
            }
            cb.setOnCheckedChangeListener { _, isChecked -> if (isChecked) msChosen.add(i) else msChosen.remove(i) }
            b.choiceGroup.addView(cb)
        }
        b.choiceGroup.visibility = View.VISIBLE
        return true
    }

    /** dropdown-cloze — har bo'shliq uchun variant chip'lari (bittasini tanlash). */
    private fun buildDropdown(e: Exercise): Boolean {
        val ctx = requireContext()
        val choices = e.choices ?: emptyList()
        if (choices.isEmpty()) return false
        dcChoices = arrayOfNulls(choices.size)
        b.exQuestion.text = e.text ?: ""
        b.gapFields.removeAllViews()
        b.wordBank.removeAllViews()
        b.wordBank.visibility = View.GONE
        for ((slot, opts) in choices.withIndex()) {
            val label = TextView(ctx).apply {
                text = getString(R.string.ex_gap_slot, slot + 1)
                setPadding(0, Rows.dp(ctx, 8), 0, Rows.dp(ctx, 2))
            }
            b.gapFields.addView(label)
            val group = ChipGroup(ctx).apply { isSingleSelection = true }
            for (opt in opts) {
                val chip = Chip(ctx).apply {
                    text = opt
                    isCheckable = true
                    id = View.generateViewId()
                    pressOnTouch(this)
                }
                chip.setOnCheckedChangeListener { _, isChecked ->
                    if (isChecked) dcChoices[slot] = opt else if (dcChoices[slot] == opt) dcChoices[slot] = null
                }
                group.addView(chip)
            }
            b.gapFields.addView(group)
        }
        b.gapCard.visibility = View.VISIBLE
        return true
    }

    /** sequence — word-order mexanikasi, lekin butun gaplar va raqamlangan javob. */
    private fun buildSequence(e: Exercise): Boolean {
        val shuffled = e.itemsShuffled ?: emptyList()
        if (shuffled.isEmpty()) return false
        bankTokens = shuffled
        orderChosen.clear()
        b.exQuestion.text = (e.question?.let { "$it\n" } ?: "") + getString(R.string.ex_seq_hint)
        b.orderBank.removeAllViews()
        // Butun gaplar: Chip uzun matnni bir qatorda kesadi — shuning uchun
        // ko'p qatorli MaterialButton (to'liq kenglikda) ishlatiladi.
        for ((i, item) in shuffled.withIndex()) {
            val btn = outlineButton(item)
            btn.tag = i
            btn.setOnClickListener { takeToken(i) }
            b.orderBank.addView(btn)
        }
        updateOrderUi()
        b.orderCard.visibility = View.VISIBLE
        return true
    }

    /** categorize — chapda elementlar, o'ngda guruhlar (juftlik mexanikasi). */
    private fun buildCategorize(e: Exercise): Boolean {
        val ctx = requireContext()
        val items = e.sortItems ?: emptyList()
        val cats = e.categories ?: emptyList()
        if (items.isEmpty() || cats.isEmpty()) return false
        leftLabels = items.map { it.text }
        for (item in items) {
            val btn = outlineButton(item.text)
            btn.setOnClickListener {
                chosenLeft = item.text
                markLeftSelection()
            }
            b.matchLeft.addView(btn)
        }
        for (c in cats) {
            val btn = outlineButton(c)
            btn.setOnClickListener {
                val left = chosenLeft
                if (left == null) {
                    Toast.makeText(ctx, R.string.ex_match_hint, Toast.LENGTH_SHORT).show()
                } else {
                    matches[left] = c
                    chosenLeft = null
                    markLeftSelection()
                }
            }
            b.matchRight.addView(btn)
        }
        markLeftSelection()
        if (b.exQuestion.text.isEmpty()) b.exQuestion.setText(R.string.ex_match_hint)
        b.matchCard.visibility = View.VISIBLE
        return true
    }

    /** short-answer — bitta qisqa matn maydoni (tarjima kartasi). */
    private fun buildShortAnswer(e: Exercise) {
        b.exQuestion.text = e.question ?: e.instructionUz
        b.transField.setText("")
        b.transLayout.visibility = View.VISIBLE
        b.transMode.visibility = View.GONE
        b.transGiveUp.visibility = if (graded) View.GONE else View.VISIBLE
        b.transCard.visibility = View.VISIBLE
    }

    /* --------------------------- tekshirish ----------------------------- */

    /** Joriy tur uchun javobni `checkAnswer` qabul qiladigan shaklda yig'adi. */
    private fun buildAnswer(e: Exercise): Any? = when (e.kind) {
        Kinds.MULTIPLE_CHOICE -> if (chosenOption < 0) null else chosenOption
        Kinds.TRUE_FALSE_NOTGIVEN -> tfAnswer
        Kinds.MATCHING -> if (matches.isEmpty()) null else LinkedHashMap(matches)
        Kinds.GAP_FILL -> gapFields.map { it.text?.toString()?.trim() ?: "" }
        Kinds.WORD_ORDER -> chosenTokens()
        Kinds.TRANSLATION -> if (transTyping) b.transField.text?.toString()?.trim() else chosenTokens()
        Kinds.MULTI_SELECT -> msChosen.toList()
        Kinds.DROPDOWN_CLOZE -> dcChoices.map { it ?: "" }
        Kinds.SEQUENCE -> orderChosen.mapNotNull { bankTokens.getOrNull(it) }
        Kinds.CATEGORIZE -> {
            val cats = e.categories ?: emptyList()
            matches.mapValues { (_, c) -> cats.indexOf(c) }
        }
        Kinds.SHORT_ANSWER -> b.transField.text?.toString()?.trim()
        else -> null
    }

    private fun chosenTokens(): String = orderChosen.mapNotNull { bankTokens.getOrNull(it) }.joinToString(" ")

    private fun answerEmpty(e: Exercise): Boolean = when (e.kind) {
        Kinds.MULTIPLE_CHOICE -> chosenOption < 0
        Kinds.TRUE_FALSE_NOTGIVEN -> tfAnswer == null
        Kinds.MATCHING -> matches.isEmpty()
        Kinds.GAP_FILL -> gapFields.all { (it.text?.toString() ?: "").isBlank() }
        Kinds.WORD_ORDER -> orderChosen.isEmpty()
        Kinds.TRANSLATION -> if (transTyping) b.transField.text.isNullOrBlank() else orderChosen.isEmpty()
        Kinds.MULTI_SELECT -> msChosen.isEmpty()
        Kinds.DROPDOWN_CLOZE -> dcChoices.any { it.isNullOrEmpty() }
        Kinds.SEQUENCE -> orderChosen.size < (e.items?.size ?: 0)
        Kinds.CATEGORIZE -> matches.size < (e.sortItems?.size ?: 0)
        Kinds.SHORT_ANSWER -> (b.transField.text?.toString() ?: "").isBlank()
        else -> true
    }

    private fun onCheck() {
        val e = pool.getOrNull(index) ?: return
        if (checked) return
        // Ikkinchi tekshiruv: foydalanuvchi javobni tanlab bo'lguniga qadar
        // yuraklar tugagan bo'lishi mumkin. Holat HOZIR qayta o'qiladi —
        // eski ekran holatiga ishonib jarima qilinmaydi.
        if (heartsGateBlocked()) {
            Toast.makeText(requireContext(), R.string.hearts_blocked_title, Toast.LENGTH_SHORT).show()
            return
        }
        if (answerEmpty(e)) {
            Toast.makeText(requireContext(), R.string.ex_answer_empty, Toast.LENGTH_SHORT).show()
            return
        }

        val out = checkAnswer(e, buildAnswer(e))
        checked = true
        results.add(out)
        if (graded) testOutcomes[e.id] = out
        // Jarayon chizig'i javob bilan BIRGA siljiydi (to'g'ri/noto'g'ri farqi
        // yo'q — vebdagi kabi: `answeredCount = index + 1` har tekshiruvda).
        showProgress(animate = true)

        val seconds = ((SystemClock.elapsedRealtime() - exerciseStart) / 1000L).toInt().coerceAtLeast(0)
        val firstTry = tried.add(e.id)
        val gain = xpForAttempt(out.correct, e.difficulty, firstTry)
        // Takrorlash menejeri: so'z bilan bog'liq mashq — SRS bahosi ham, faqat BIRINCHI urinishda
        // (dars oxiridagi qayta urinish ikkinchi baho bermaydi; veb `ErrorLog.tsx` bilan bir xil).
        if (gradeVocab && firstTry) {
            vocabIdOfExercise(e.id)?.let { vid ->
                container().store.dispatch(StoreAction.Srs(vid, if (out.correct) SrsGrade.GOOD else SrsGrade.AGAIN))
            }
        }
        xpGained += gain
        secondsSpent += seconds

        container().store.dispatch(
            StoreAction.Attempt(
                AttemptRecord(
                    id = UUID.randomUUID().toString(),
                    exerciseId = e.id,
                    skill = e.skill,
                    level = e.level,
                    correct = out.correct,
                    partial = out.partial,
                    difficulty = e.difficulty,
                    secondsSpent = seconds,
                    source = source,
                    answerGiven = out.given,
                    at = System.currentTimeMillis(),
                ),
            ),
        )

        // Combo satiri DISPATCHDAN KEYIN o'qiladi: `AppStore.dispatch` sinxron
        // (`_state.value = reduceLocal(...)`), shuning uchun hozirgi qadamning
        // natijasi allaqachon hisoblangan — eski ekrandagi son qaytarilmaydi.
        showCombo()
        heartsGateBlocked()
        markOptions(e)
        b.root.findFocus()?.let { f ->
            requireContext().getSystemService(InputMethodManager::class.java)?.hideSoftInputFromWindow(f.windowToken, 0)
        }

        b.exTimer.text = AppStore.formatDuration(seconds)
        showOutcome(out, gain)
        showNextButton()
    }

    private fun showNextButton() {
        b.exCheck.visibility = View.GONE
        b.exSkip.visibility = View.GONE
        b.exNext.visibility = View.VISIBLE
        b.exNext.setText(if (index + 1 >= pool.size) R.string.ex_finish else R.string.next)
    }

    /** Bolakay natija paneli ustidan qaraydi — javoblarni yopmasa. */
    private fun peek(correct: Boolean) {
        b.resultMascot.setMood(if (correct) MascotView.Mood.CHEER else MascotView.Mood.SAD)
        b.resultCard.post {
            val box = _b ?: return@post
            if (!checked || finished || box.exBody.bottom + box.resultMascot.height > box.exScroll.height) return@post
            box.resultMascot.visibility = View.VISIBLE
            Motion.pop(box.resultMascot)
        }
    }

    private fun nextStyle(background: Int, text: Int) {
        b.exNext.setBackgroundResource(background)
        b.exNext.setTextColor(text)
    }

    /**
     * «Javobni körsatiş»: to'g'ri javob va izoh chiqadi, natija esa yozilmaydi.
     *
     * ESKI XATO: tugma maydonga to'g'ri javobni yozib qo'yardi, keyingi tekshiruv
     * uni o'quvchining mustaqil javobi deb sanab, XP va to'g'ri natija berardi.
     */
    private fun onGiveUp() {
        val e = pool.getOrNull(index) ?: return
        if (checked) return
        checked = true
        showProgress(animate = true)
        b.exMascot.setMood(MascotView.Mood.NEUTRAL)
        b.resultTitle.setText(R.string.ex_shown_title)
        b.resultExpected.text = getString(R.string.ex_expected, e.accepted?.firstOrNull() ?: "")
        b.resultExpected.visibility = View.VISIBLE
        b.resultWhy.text = listOf(e.explanationUz, getString(R.string.ex_shown_note)).filter { it.isNotBlank() }.joinToString("\n")
        b.resultXp.text = ""
        b.resultTitle.setTextColor(Rows.themeColor(requireContext(), com.google.android.material.R.attr.colorOnSurface))
        b.resultTitle.setCompoundDrawablesRelativeWithIntrinsicBounds(0, 0, 0, 0)
        nextStyle(R.drawable.bg_btn_primary, requireContext().getColor(R.color.white))
        b.resultCard.visibility = View.VISIBLE
        b.transGiveUp.visibility = View.GONE
        b.transMode.visibility = View.GONE
        showNextButton()
    }

    /** Yopiş (×): javob berilgan darsda avval söraladi — testda çala natija yozilib qolmasin. */
    private fun onClose() {
        if (finished || results.isEmpty()) {
            findNavController().popBackStack()
            return
        }
        MaterialAlertDialogBuilder(requireContext())
            .setTitle(R.string.ex_close_title)
            .setView(MascotDialog.header(requireContext(), MascotView.Mood.NEUTRAL))
            .setMessage(if (graded) R.string.ex_close_test else R.string.ex_close_lesson)
            .setNegativeButton(R.string.ex_close_stay, null)
            .setPositiveButton(R.string.ex_finish) { _, _ -> if (_b != null) onFinish() }
            .show()
    }

    private fun showOutcome(out: CheckOutcome, xp: Int) {
        b.resultCard.visibility = View.VISIBLE
        b.exMascot.setMood(MascotView.moodFromCorrect(out.correct, out.partial))
        b.resultTitle.text = when {
            out.correct -> getString(R.string.ex_correct)
            out.partial > 0.0 -> getString(R.string.ex_partial, (out.partial * 100).toInt(), 100)
            else -> getString(R.string.ex_wrong)
        }
        b.resultExpected.text = if (out.expected.isBlank()) "" else getString(R.string.ex_expected, out.expected)
        b.resultWhy.text = out.whyUz
        b.resultXp.text = getString(R.string.ex_result_xp, xp)
        b.resultExpected.visibility = if (out.correct || out.expected.isBlank()) View.GONE else View.VISIBLE
        val tone = requireContext().getColor(if (out.correct) R.color.ok_text else R.color.err_text)
        b.resultTitle.setTextColor(tone)
        b.resultXp.setTextColor(tone)
        b.resultTitle.setCompoundDrawablesRelativeWithIntrinsicBounds(if (out.correct) R.drawable.mark_ok else R.drawable.mark_err, 0, 0, 0)
        b.resultExpected.setTextColor(tone)
        b.resultWhy.setTextColor(tone)
        b.exTimer.setTextColor(tone)
        b.exBottom.setBackgroundResource(if (out.correct) R.drawable.panel_ok else R.drawable.panel_err)
        nextStyle(if (out.correct) R.drawable.bg_btn_ok else R.drawable.bg_btn_err, if (out.correct) MINT_TEXT else requireContext().getColor(R.color.white))
        peek(out.correct)

        /* ---- harakat qatlami (klonlangan mexanika) ----
           1. natija kartasi kiradi (`stepIn`) — DULO natija qatlamining
              fade/slide ko'rinishi;
           2. qahramon "sakraydi" (`pop`) — `duo_perfect_*.riv` masshtabli
              qahramon animatsiyasi o'rniga;
           3. XP soni ko'tarilib so'nadi (`flyXp`) — `…xp…/score…` animatsiyalari;
           4. tebranish (`tap`) — `.hla` fayllaridagi Duration/Amplitudes juftligi.
           Byudjet `res/raw/motion_manifest.json`da; hammasi `Motion.enabled`
           orqali o'chiriladi (emulator o'lchovlarimiz uzilmasligi uchun ham). */
        val ctx = requireContext()
        Motion.stepIn(b.resultCard, enter = true)
        if (out.correct) {
            Motion.pop(b.exMascot)
            Motion.flyXp(b.exMascot, getString(R.string.path_xp_fly, xp), R.color.ok)
            Motion.tap(ctx, durationMs = 30L, amplitude = 127)
        } else {
            Motion.flyXp(b.exMascot, getString(R.string.path_xp_fly, xp), R.color.err)
            /* Noto'g'ri — karta silkitiladi (`Motion.shake`). Vebda bu
               `.aea-outcome-wrong` sinfi (`src/index.css` dagi `@keyframes shake`):
               bosqichlar (-7, +6, -4, +2 dp) ikkala tomonda BIR XIL, vaqt esa
               mavjud `outcomeMs`dan (`res/raw/motion_manifest.json`) — YANGI SON
               YO'Q. Qahramon esa "umidlaniş" kayfiyatida (`moodFromCorrect`) —
               masxaralama harakati qasddan yo'q. */
            Motion.shake(b.resultCard)
        }
        /* Javob ovozi — fayl YUKLAB OLINMAGAN: vebda Web Audio (`src/lib/feedbackSound.ts`),
           mobilda `Motion.playFeedback` toza PCM (`AudioTrack`) sintez qilinadi.
           Shuning uchun `public/audio/manifest.json`dagi "fayl bo'lmasa pleyer
           ko'rsatilmaydi" qoidasi buzilmaydi (soxta audio yo'q). Note chastotalari
           va uzamliklar (`popMs / 2`, `outcomeMs`) mavjud byudjetdan. */
        Motion.playFeedback(ctx, out.correct)
    }

    /* --------------------------- harakatlar ----------------------------- */

    private fun onNext() {
        if (finished) {
            if (container().store.streakValue() > streakBefore && b.streakCard.visibility != View.VISIBLE) showStreak()
            else findNavController().popBackStack()
            return
        }
        if (index + 1 >= pool.size) {
            onFinish()
            return
        }
        // Mashqda oxirgi natijalarga qarab indeks tanlanadi (xato -> bir oldingisini
        // mustahkamlash). Testda bu xatoni qayta javob berib yopish imkonini berardi,
        // shuning uchun u yerda tartib o'zgarmaydi (veb `pos + 1`).
        val next = if (graded) index + 1 else nextExerciseIndex(index, results, pool.size)
        val safe = if (next in pool.indices && next != index) next else (index + 1).coerceAtMost(pool.size - 1)
        showExercise(safe)
    }

    private fun onSkip() {
        if (index + 1 >= pool.size) onFinish() else showExercise(index + 1)
    }

    /** Zanjir uzaydi: haqiqiy son va şu haftaning maşq qilingan kunlari. */
    private fun showStreak() {
        val ctx = requireContext()
        b.streakNumber.text = container().store.streakValue().toString()
        b.streakOutline.text = b.streakNumber.text
        b.streakOutline.paint.style = android.graphics.Paint.Style.STROKE
        b.streakOutline.paint.strokeWidth = Rows.dp(ctx, 9).toFloat()
        b.streakOutline.paint.strokeJoin = android.graphics.Paint.Join.ROUND
        b.streakWeek.removeAllViews()
        val active = GameLogic.activeDayKeys(container().store.state.value.data).toSet()
        val today = java.time.LocalDate.now()
        val monday = today.minusDays((today.dayOfWeek.value - 1).toLong())
        val names = listOf(R.string.wd_du, R.string.wd_se, R.string.wd_chor, R.string.wd_pay, R.string.wd_jum, R.string.wd_shan, R.string.wd_yak)
        for ((i, name) in names.withIndex()) {
            val done = monday.plusDays(i.toLong()).toString() in active
            val col = LinearLayout(ctx).apply {
                orientation = LinearLayout.VERTICAL
                gravity = android.view.Gravity.CENTER_HORIZONTAL
                addView(TextView(ctx).apply {
                    setTextAppearance(R.style.Text_Aea_LabelMedium)
                    gravity = android.view.Gravity.CENTER
                    setText(name)
                })
                addView(
                    Rows.image(ctx, if (done) R.drawable.badge_gold else R.drawable.day_empty),
                    LinearLayout.LayoutParams(Rows.dp(ctx, 38), Rows.dp(ctx, 38)).apply { topMargin = Rows.dp(ctx, 4) },
                )
            }
            b.streakWeek.addView(col, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        }
        b.summaryCard.visibility = View.GONE
        b.streakCard.visibility = View.VISIBLE
        b.exScroll.scrollTo(0, 0)
        Motion.stepIn(b.streakCard, enter = true)
    }

    /** Dars yakunidagi rangli plitka: tepada nomi, içida soni. */
    private fun resultTile(color: String, label: String, value: String): View {
        val ctx = requireContext()
        fun round(r: Int, c: Int) = android.graphics.drawable.GradientDrawable().apply { cornerRadius = Rows.dp(ctx, r).toFloat(); setColor(c) }
        return LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            background = round(17, android.graphics.Color.parseColor(color))
            setPadding(Rows.dp(ctx, 3), Rows.dp(ctx, 5), Rows.dp(ctx, 3), Rows.dp(ctx, 3))
            addView(TextView(ctx).apply {
                setTextAppearance(R.style.Text_Aea_LabelMedium)
                text = label
                isAllCaps = true
                gravity = android.view.Gravity.CENTER
                setTextColor(0xFF0B1526.toInt())
            })
            addView(TextView(ctx).apply {
                setTextAppearance(R.style.Text_Aea_TitleLarge)
                text = value
                gravity = android.view.Gravity.CENTER
                background = round(14, ctx.getColor(R.color.card_top))
                setPadding(0, Rows.dp(ctx, 12), 0, Rows.dp(ctx, 12))
            }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = Rows.dp(ctx, 4) })
        }
    }

    private fun onFinish() {
        hideAllInputs()
        clips?.stop()
        finished = true
        b.exTop.visibility = View.GONE
        b.resultMascot.visibility = View.INVISIBLE
        b.exBody.visibility = View.GONE
        b.exHearts.visibility = View.GONE
        b.exCheck.visibility = View.GONE
        b.exSkip.visibility = View.GONE
        b.resultCard.visibility = View.GONE
        b.exBottom.setBackgroundResource(R.drawable.bg_nav_top)
        nextStyle(R.drawable.bg_btn_primary, requireContext().getColor(R.color.white))
        b.exNext.setText(R.string.next)
        // Sakrash testida o'z tugmalari bor (`finishJump`).
        b.exNext.visibility = if (jumpSectionId == null) View.VISIBLE else View.GONE
        // Jarayon yakunlanadi: chiziq JAVOB BERILGAN mashqlar hisobiga to'ladi
        // (o'tkazib yuborilganlar hisobga kirmaydi — son ixtir qilinmaydi).
        showProgress(animate = true)

        // Test bali hamma savolga nisbatan: javobsiz savol nol hisoblanadi (veb bilan bir xil).
        val answered = results.size
        val total = if (graded) pool.size else answered
        val correct = results.count { it.correct }
        val percent = if (graded) jumpScore(pool, testOutcomes) else if (total == 0) 0 else correct * 100 / total
        // Foydalanish o'lchovi (faqat qurilmada): suhbat darsi / Takrorlash menejeri oxirigacha yetdi.
        when {
            contentId?.startsWith("dialogue:") == true -> UsageTracker.track(requireContext(), "dialogue", started = false)
            contentId == "review" -> UsageTracker.track(requireContext(), "review", started = false)
        }
        val dayTest = if (source == Source.SECTION_TEST && jumpSectionId == null && dayId != null) dayTestPassScore() else null
        b.summaryText.text = buildString {
            append(getString(R.string.ex_result_summary, correct, total, percent))
            if (missingCount > 0) append(" · $missingCount ${getString(R.string.content_empty)}")
            if (dayTest != null) {
                append("\n")
                append(getString(if (percent >= dayTest) R.string.ex_test_pass else R.string.ex_test_fail, percent, dayTest))
            }
        }
        b.summaryTitle.setText(if (graded) R.string.ex_result_title else R.string.ex_done_title)
        val ctx = requireContext()
        Rows.clear(b.summaryTiles)
        b.summaryTiles.addView(
            Rows.statRow(
                ctx,
                resultTile("#F5AB1F", getString(R.string.dash_stat_xp), "+$xpGained"),
                resultTile("#1FB892", getString(R.string.ex_done_accuracy), "$percent%"),
                resultTile("#3B8CFF", getString(R.string.ex_done_time), AppStore.formatDuration(secondsSpent)),
            ),
        )

        // Daraja tavsiyasi — faqat DALIL YETARLI bo'lsa (domain qoidasi).
        val store = container().store
        val promo = evaluateLevelPromotion(store.settings().currentLevel, skillEvidence(store.state.value.data))
        b.summaryPromotion.text = if (promo.recommendedLevel != null) {
            getString(R.string.ex_level_up, promo.recommendedLevel)
        } else {
            promo.reasonUz
        }
        b.summaryPromotion.visibility = View.VISIBLE
        b.summaryMascot.setMood(if (percent >= 70) MascotView.Mood.CHEER else MascotView.Mood.HAPPY)
        b.summaryCard.visibility = View.VISIBLE

        // Yakuniy hisob — DULO dars yakunidagi "bayram" qatlami: qahramon
        // sakraydi, XP ko'tariladi, tebranish bir marta (foydalanuvchi
        // o'chirmaganida). Natija past bo'lsa ham qahramon quvonchi saqlanadi —
        // urinish uchun (veb: `ex_result_summary`).
        if (Motion.enabled(requireContext())) {
            Motion.stepIn(b.summaryCard, enter = true)
            Motion.pop(b.summaryMascot)
            if (xpGained > 0) Motion.flyXp(b.summaryMascot, getString(R.string.path_xp_fly, xpGained), R.color.ok)
            Motion.tap(requireContext(), durationMs = 40L, amplitude = 127)
        }

        // SAKRASH TESTI (dayId YO'Q — kun testi emas): kun belgilanmaydi,
        // natija `applySectionJump`ga yoziladi (`StoreAction.SectionJump`).
        // DARS bonusi esa beriladi — veb `JumpTest::onNext` ham
        // `actions.completeLesson(...)` chaqiradi (qoida parity).
        if (jumpSectionId == null && answered > 0 && dayId != null) {
            // Dars yakuni — o'yin qatlami: bonus XP va (0 xato bo'lsa) "xatosiz
            // dars" hisobi (`GameLogic.lessonComplete`, veb:
            // `actions.completeLesson(...)` — Grammar/Listening/Reading).
            // Bo'lim testi ham DARS hisoblanadi: yurak bu manbada jarima
            // qilinmaydi (`HEART_FREE_SOURCES`), lekin bonus beriladi — shu
            // sababli `source` ga qaramasdan chaqiriladi. Xatolar soni shu
            // yerda sanaladi (`results`dan bevosita).
            store.dispatch(StoreAction.LessonComplete(answered, results.count { !it.correct }))
            if (dayTest != null) {
                // ESKI XATO: kun yiqilgan test bilan ham yakunlanardi. Endi veb bilan
                // bir xil: faqat o'tish balidan past bo'lmagan natija kunni yopadi.
                if (percent >= dayTest) store.dispatch(StoreAction.DayComplete(dayId!!, contentId, percent))
            } else {
                offerDayComplete()
            }
        }
        if (jumpSectionId != null) finishJump()
        b.exScroll.scrollTo(0, 0)
    }

    /** Kun testining o'tish bali (kontentdan). */
    private fun dayTestPassScore(): Int {
        val days = pool.firstOrNull()?.let { e -> runCatching { container().content.bundle(e.level).days }.getOrNull() }
        return (days?.firstOrNull { it.id == dayId }?.sectionTest ?: SectionTest(id = "")).passScore
    }

    /**
     * Sakrash testini yakunlash (veb `JumpTest` natija bloki).
     *
     * BALL — `domain/jumpScore`: har savolga hissa (to'g'ri = 1, aks holda
     * `partial`), bo'luvchi — savollar soni.
     */
    private fun finishJump() {
        val id = jumpSectionId ?: return
        // Yorliq REJADAN olinadi (`sectionLabelForId`) — ekranga o'tkazilgan
        // sarlavha ixtir bo'lib qolmasin; noma'lum id bo'lsa ochiq so'z.
        val label = sectionLabelForId(id) ?: getString(R.string.sec_title)
        val score = jumpScore(pool, testOutcomes)
        /* DARS bonusi (veb `JumpTest::onNext` ham `completeLesson` chaqiradi):
           sonlar — JAVOB BERILGAN mashqlar va ulardan noto'g'rilari. */
        val answered = testOutcomes.size
        val wrong = testOutcomes.values.count { !it.correct }
        if (answered > 0) container().store.dispatch(StoreAction.LessonComplete(answered, wrong))
        b.jumpResultCard.visibility = View.VISIBLE
        b.jumpSummary.text = if (jumpPassed(score)) {
            getString(R.string.sec_jump_pass, score, JUMP_PASS_SCORE, label)
        } else {
            getString(R.string.sec_jump_fail, score, JUMP_PASS_SCORE)
        }
        b.jumpGoPath.visibility = if (jumpPassed(score)) View.VISIBLE else View.GONE
        b.jumpRetry.visibility = if (jumpPassed(score)) View.GONE else View.VISIBLE
        // Ikki tugma ham haqiqiy: "yo'lga o'tish" — O'quv yo'li ekrani,
        // "qayta urinish" — testni boshidan ochadi (veb `start()`).
        b.jumpGoPath.setOnClickListener { findNavController().navigate(R.id.learningPathFragment) }
        b.jumpRetry.setOnClickListener { restartJump() }
        b.jumpClose.setOnClickListener { findNavController().popBackStack() }
        container().store.dispatch(StoreAction.SectionJump(id, score))
        if (Motion.enabled(requireContext())) Motion.stepIn(b.jumpResultCard, enter = true)
    }

    /** Sakrash testini boshidan boshlash (veb `JumpTest::start`). */
    private fun restartJump() {
        results.clear()
        testOutcomes.clear()
        tried.clear()
        xpGained = 0
        secondsSpent = 0
        b.jumpResultCard.visibility = View.GONE
        // Tugmalar holatini `showExercise` o'zi belgilaydi (310–313-satrlar) —
        // burada qayta yozilmaydi: bitta manba, ikki xil xulq bo'lmasligi uchun.
        showExercise(0)
        b.exScroll.scrollTo(0, 0)
    }

    /** Kunni testsiz yakunlash: veb kabi ochiq aytiladi, foydalanuvchi rozi bo'lsagina belgilanadi. */
    private fun offerDayComplete() {
        val ctx: Context = requireContext()
        val data = container().store.state.value.data
        if (data.path.completedDays.contains(dayId)) return
        // Faqat kunning qolgan qadamlari tugagan bo'lsa: birinchi bo'limdan keyinoq so'ralmaydi.
        val level = pool.firstOrNull()?.level ?: return
        val day = runCatching { container().content.bundle(level).days }.getOrNull()?.firstOrNull { it.id == dayId } ?: return
        val isDone = stepDoneChecker(data)
        val rest = buildChain(day, day.sections.associate { it.skill to LearningPathFragment.exerciseIdsFor(container().content, container().content.bundle(level), it) })
        if (rest.steps.any { !it.isTest && !isDone(it, day) }) return
        MaterialAlertDialogBuilder(ctx)
            .setTitle(R.string.path_day_complete_title)
            .setView(MascotDialog.header(ctx, MascotView.Mood.NEUTRAL))
            .setMessage(R.string.path_day_complete_yes)
            .setNegativeButton(R.string.cancel, null)
            .setPositiveButton(R.string.yes) { _, _ ->
                container().store.dispatch(StoreAction.DayComplete(dayId!!, null, null))
            }
            .show()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        clips?.release()
        clips = null
        tts?.shutdown()
        tts = null
        ttsReady = false
        _b = null
    }

    private companion object {
        /** Savolni «aytadigan» qahramonlar: maşq id'siga qarab tanlanadi. */
        val SPEAKERS = listOf(MascotView.Hero.LOLA, MascotView.Hero.TEACHER, MascotView.Hero.TRAVELER, MascotView.Hero.BOBO)

        /** Yaşil tugma ustidagi matn: ikkala mavzuda ham bir xil. */
        const val MINT_TEXT = 0xFF063F33.toInt()
    }
}
