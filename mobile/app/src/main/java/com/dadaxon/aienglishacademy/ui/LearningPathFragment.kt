package com.dadaxon.aienglishacademy.ui

import android.os.Bundle
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.fragment.app.Fragment
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.container
import com.dadaxon.aienglishacademy.data.ContentRepository
import com.dadaxon.aienglishacademy.data.DailyPlanDay
import com.dadaxon.aienglishacademy.data.DaySection
import com.dadaxon.aienglishacademy.data.LevelBundle
import com.dadaxon.aienglishacademy.data.Levels
import com.dadaxon.aienglishacademy.data.Skills
import com.dadaxon.aienglishacademy.data.Source
import com.dadaxon.aienglishacademy.databinding.FragmentPathBinding
import com.dadaxon.aienglishacademy.domain.ChainStep
import com.dadaxon.aienglishacademy.domain.DayChain
import com.dadaxon.aienglishacademy.domain.TEST_STEP
import com.dadaxon.aienglishacademy.domain.buildChain
import com.dadaxon.aienglishacademy.domain.nextDayId
import com.dadaxon.aienglishacademy.domain.pathLevel
import com.dadaxon.aienglishacademy.domain.stepDoneChecker

/**
 * O'quv yo'li — ilovaning bosh ekrani (veb `LearningPath.tsx`).
 *
 * Darajadagi kunlar ketma-ket, har kunning bo'limlari bitta yo'lda qadam bo'lib
 * turadi. Joriy kunning hamma qadami ochiq (veb qoidasi), birinchi
 * bajarilmagani belgilab ko'rsatiladi (`stepDoneChecker`).
 */
class LearningPathFragment : Fragment() {

    private var _b: FragmentPathBinding? = null
    private val b get() = requireNotNull(_b)

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, saved: Bundle?): View {
        _b = FragmentPathBinding.inflate(inflater, container, false)
        return b.root
    }

    override fun onViewCreated(view: View, saved: Bundle?) {
        b.pathMascot.setPlain()
        b.pathMascot.setMood(MascotView.Mood.HAPPY)
        render()
    }

    private fun render() {
        val ctx = requireContext()
        val c = container()
        val d = c.store.state.value.data
        // O'quv yo'li darajasi (veb `pathLevel` bilan bir xil): A1 tugasa yoki A2.1 ga
        // sakralsa — A2 kunlari. Baholangan daraja (`currentLevel`) o'zgarmaydi.
        val level = pathLevel(d.path, d.settings.currentLevel) { lvl -> runCatching { c.content.bundle(lvl).days }.getOrDefault(emptyList()) }
        val bundle = runCatching { c.content.bundle(level) }.getOrNull()
        val days = bundle?.days.orEmpty()
        if (bundle == null || days.isEmpty()) {
            b.emptyText.setText(R.string.dash_plan_empty)
            b.emptyText.visibility = View.VISIBLE
            return
        }
        SectionBannerUi.show(this, b.bannerBox)
        if (level == Levels.A0) LetterLessonFragment.addCards(this, b.rows)

        val currentDayId = nextDayId(level, days.map { it.id }, d.path.completedDays)
        val isDone = stepDoneChecker(d)
        var current: View? = null
        var turn = 0
        days.forEachIndexed { i, day ->
            val chain = buildChain(
                day = day,
                exerciseIdsBySkill = day.sections.associate { it.skill to exerciseIdsFor(c.content, bundle, it) },
                dayIndex = i,
                isCurrent = day.id == currentDayId,
                isDone = day.id in d.path.completedDays,
            )
            b.rows.addView(dayTitle(chain))
            val done = chain.steps.map { isDone(it, day) }
            val next = if (chain.isCurrent) done.indexOf(false) else -1
            chain.steps.forEachIndexed { n, step ->
                val state = when {
                    done[n] -> StepNodeView.State.DONE
                    chain.isCurrent -> StepNodeView.State.OPEN
                    else -> StepNodeView.State.LOCKED
                }
                val ring = if (n == next) done.count { it }.toFloat() / done.size else null
                val shift = TURNS[turn++ % TURNS.size]
                val cell = stepCell(day, step, state, ring)
                cell.translationX = Rows.dp(ctx, shift).toFloat()
                b.rows.addView(cell)
                if (n == next) {
                    current = cell
                    cell.tag = shift
                }
            }
        }

        // Mock imtihon — daraja oxirida (veb: `mockExam` bo'limi).
        bundle.mockExam?.let { spec ->
            b.rows.addView(
                Rows.row(ctx, getString(R.string.path_mock) + " — " + spec.titleUz, spec.descriptionUz, icon = R.drawable.ic_trophy_line to R.color.league) {
                    Nav.open(this, R.id.mockExamFragment, spec.id, spec.titleUz)
                },
            )
        }
        current?.let { cell -> b.pathScroll.post { if (_b != null) placeMascot(cell) } }
    }

    /** Qahramon joriy qadamning bo'sh tomonida turadi, ekran shu joydan ochiladi. */
    private fun placeMascot(cell: View) {
        val ctx = requireContext()
        val edge = Rows.dp(ctx, 12)
        val m = b.pathMascot
        m.translationX = if ((cell.tag as Int) > 0) edge.toFloat() else (b.rows.width - m.width - edge).toFloat()
        m.translationY = (cell.bottom - m.height - Rows.dp(ctx, 28)).toFloat().coerceAtLeast(0f)
        m.visibility = View.VISIBLE
        b.pathScroll.scrollTo(0, (cell.top - b.pathScroll.height / 3).coerceAtLeast(0))
    }

    /** Kun nomi — ikki chiziq orasida. */
    private fun dayTitle(chain: DayChain): View {
        val ctx = requireContext()
        fun line() = View(ctx).apply {
            setBackgroundResource(R.color.line)
            layoutParams = LinearLayout.LayoutParams(0, Rows.dp(ctx, 2), 1f)
        }
        return LinearLayout(ctx).apply {
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                topMargin = Rows.dp(ctx, if (chain.dayIndex == 0) 12 else 28)
                bottomMargin = Rows.dp(ctx, 16)
            }
            addView(line())
            addView(
                TextView(ctx).apply {
                    setTextAppearance(R.style.Text_Aea_Section)
                    setTextColor(ctx.getColor(R.color.muted))
                    text = getString(R.string.path_day_short, chain.day.dayNumber, chain.day.titleUz)
                    gravity = Gravity.CENTER
                    maxWidth = Rows.dp(ctx, 260)
                    setPadding(Rows.dp(ctx, 12), 0, Rows.dp(ctx, 12), 0)
                },
            )
            addView(line())
        }
    }

    /** Bitta qadam: (joriy bo'lsa) «Boşlaş» yorlig'i, yulduz tugma va nomi. */
    private fun stepCell(day: DailyPlanDay, step: ChainStep, state: StepNodeView.State, ring: Float?): View {
        val ctx = requireContext()
        val title = if (step.isTest) getString(R.string.path_chain_test) else step.titleUz.ifBlank { Rows.skillName(ctx, step.skill) }
        val minutes = if (step.minutes > 0) " · " + getString(R.string.path_chain_minutes, step.minutes) else ""
        val open = View.OnClickListener {
            if (state == StepNodeView.State.LOCKED) {
                Toast.makeText(ctx, R.string.path_node_locked, Toast.LENGTH_SHORT).show()
            } else {
                openStep(day, step, title)
            }
        }
        val icon = when {
            state == StepNodeView.State.DONE -> R.drawable.ic_check
            step.isTest -> R.drawable.ic_trophy_line
            else -> skillIcon(step.skill)
        }
        return LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(Rows.dp(ctx, 148), ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                gravity = Gravity.CENTER_HORIZONTAL
                bottomMargin = Rows.dp(ctx, 10)
            }
            if (ring != null) {
                addView(
                    TextView(ctx).apply {
                        setTextAppearance(R.style.Text_Aea_Section)
                        setTextColor(ctx.getColor(R.color.teal))
                        setText(R.string.path_node_start)
                        isAllCaps = true
                        setBackgroundResource(R.drawable.bg_bubble)
                        setPadding(Rows.dp(ctx, 16), Rows.dp(ctx, 8), Rows.dp(ctx, 16), Rows.dp(ctx, 8))
                        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
                        setOnClickListener(open)
                    },
                    LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = Rows.dp(ctx, 6) },
                )
            }
            addView(
                StepNodeView(ctx, state, icon, ring).apply {
                    contentDescription = title + minutes + " · " + getString(
                        when (state) {
                            StepNodeView.State.DONE -> R.string.path_chain_state_done
                            StepNodeView.State.OPEN -> if (ring != null) R.string.path_chain_state_current else R.string.path_chain_state_open
                            StepNodeView.State.LOCKED -> R.string.path_chain_state_locked
                        },
                    )
                    setOnClickListener(open)
                },
            )
            addView(
                TextView(ctx).apply {
                    setTextAppearance(R.style.Text_Aea_Small)
                    text = title + minutes
                    gravity = Gravity.CENTER
                    maxLines = 3
                    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
                    setOnClickListener(open)
                },
            )
        }
    }

    /**
     * Bo'limni o'z ekranida ochadi (veb `SKILL_ROUTE`): nazariya, matn va audio o'sha yerda,
     * mashqqa o'sha ekrandan o'tiladi. Lug'at va kun testi to'g'ridan-to'g'ri pleyerda.
     */
    private fun openStep(day: DailyPlanDay, step: ChainStep, title: String) {
        val firstId = day.sections.firstOrNull { it.skill == step.skill }?.itemIds?.firstOrNull() ?: ""
        when (step.skill) {
            TEST_STEP -> Nav.openExercises(this, step.exerciseIds, day.sectionTest?.id, day.id, Source.SECTION_TEST, title)
            Skills.WRITING -> Nav.open(this, R.id.writingFragment, firstId, title)
            Skills.SPEAKING -> Nav.open(this, R.id.speakingFragment, firstId, title)
            Skills.GRAMMAR -> Nav.open(this, R.id.grammarTopicFragment, firstId, title)
            Skills.READING -> Nav.open(this, R.id.readingFragment, firstId, title)
            Skills.LISTENING -> Nav.open(this, R.id.listeningFragment, firstId, title)
            else -> Nav.openExercises(this, step.exerciseIds, day.id, day.id, Source.PRACTICE, title)
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _b = null
    }

    companion object {
        /** Yo'l burilishlari: markazdan siljish (dp). */
        private val TURNS = intArrayOf(0, -58, -84, -58, 0, 58, 84, 58)

        /** Bo'limdagi mashq id'lari (veb `planning.ts`): lug'atda so'z savoli, qolganida topşiriq mashqlari. */
        fun exerciseIdsFor(cr: ContentRepository, bundle: LevelBundle, sec: DaySection): List<String> = sec.itemIds.flatMap { id ->
            when (sec.skill) {
                Skills.VOCABULARY -> listOfNotNull(cr.findVocab(id)?.let { cr.vocabQuizExercise(it).id })
                Skills.GRAMMAR -> bundle.grammar.firstOrNull { it.id == id }?.exercises.orEmpty().map { it.id }
                Skills.READING -> bundle.reading.firstOrNull { it.id == id }?.exercises.orEmpty().map { it.id }
                Skills.LISTENING -> bundle.listening.firstOrNull { it.id == id }?.exercises.orEmpty().map { it.id }
                else -> listOfNotNull(cr.findExercise(id)?.id)
            }
        }

        fun skillIcon(skill: String): Int = when (skill) {
            Skills.VOCABULARY -> R.drawable.ic_words
            Skills.READING -> R.drawable.ic_book
            Skills.LISTENING -> R.drawable.ic_headphones
            Skills.WRITING -> R.drawable.ic_pen
            Skills.SPEAKING -> R.drawable.ic_mic
            else -> R.drawable.ic_grammar
        }
    }
}
