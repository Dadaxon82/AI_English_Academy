package com.dadaxon.aienglishacademy.ui

import android.os.Bundle
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.widget.NestedScrollView
import androidx.fragment.app.Fragment
import androidx.navigation.fragment.findNavController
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
 * Darajadagi kunlar egri yöl bo'ylab ketma-ket turadi (`RoadView`), har kunning
 * bo'limlari — qadam. Joriy kunning hamma qadami ochiq (veb qoidasi), birinchi
 * bajarilmagani belgilanadi (`stepDoneChecker`). Qadam bosilsa ostida oyna oçiladi.
 */
class LearningPathFragment : Fragment() {

    private var _b: FragmentPathBinding? = null
    private val b get() = requireNotNull(_b)

    /** Rasm birligi → px: manzara eni 360 birlik, keng ekranda 480 dp dan oşmaydi. */
    private var unit = 1f

    /** Oçiq qadam oynasi va uning uçi. */
    private var panel: List<View> = emptyList()

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, saved: Bundle?): View {
        _b = FragmentPathBinding.inflate(inflater, container, false)
        return b.root
    }

    override fun onViewCreated(view: View, saved: Bundle?) {
        b.pathMascot.setMood(MascotView.Mood.HAPPY)
        unit = resources.configuration.screenWidthDp.coerceAtMost(480) * resources.displayMetrics.density / RoadView.WIDTH
        render()
    }

    private fun px(v: Float) = (v * unit).toInt()

    /** Manzaraga markazi (x, y) da turadigan element qöşadi; ölçam birliklarda. */
    private fun put(v: View, x: Float, y: Float, w: Float, h: Float) = b.pathScene.addView(
        v,
        FrameLayout.LayoutParams(px(w), px(h)).apply {
            leftMargin = px(x - w / 2)
            topMargin = px(y - h / 2)
        },
    )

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
        if (level == Levels.A0) {
            LetterLessonFragment.addCards(this, b.pathTop, level)
            b.pathTop.visibility = View.VISIBLE
        }

        val currentDayId = nextDayId(level, days.map { it.id }, d.path.completedDays)
        val isDone = stepDoneChecker(d)
        val road = RoadView(ctx)
        b.pathScene.addView(road, 0)
        road.setOnClickListener { closePanel() }
        road.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO

        val dayStarts = ArrayList<Int>()
        var slot = 0
        var currentSlot = 0
        days.forEachIndexed { i, day ->
            val chain = buildChain(
                day = day,
                exerciseIdsBySkill = day.sections.associate { it.skill to exerciseIdsFor(c.content, bundle, it) },
                dayIndex = i,
                isCurrent = day.id == currentDayId,
                isDone = day.id in d.path.completedDays,
            )
            dayStarts += slot
            if (i > 0) dayTitle(chain, slot++) // birinçi kun nomi bannerda turibdi
            val done = chain.steps.map { isDone(it, day) }
            val next = if (chain.isCurrent) done.indexOf(false) else -1
            if (chain.isCurrent) currentSlot = slot + next.coerceAtLeast(0)
            chain.steps.forEachIndexed { n, step ->
                val state = when {
                    done[n] -> StepNodeView.State.DONE
                    chain.isCurrent -> StepNodeView.State.OPEN
                    else -> StepNodeView.State.LOCKED
                }
                stepNode(day, step, state, n == next, slot++)
            }
        }
        val height = RoadView.roadY(slot) + 40f
        road.layoutParams = FrameLayout.LayoutParams(px(RoadView.WIDTH), px(height))
        b.pathScene.layoutParams = b.pathScene.layoutParams.apply { width = px(RoadView.WIDTH) }
        placeHeroes(currentSlot, slot)

        if (level == Levels.A1 || level == Levels.A2) LetterLessonFragment.addCards(this, b.pathBottom, level)

        // Mock imtihon — daraja oxirida (veb: `mockExam` bo'limi).
        bundle.mockExam?.let { spec ->
            b.pathBottom.addView(
                Rows.row(ctx, getString(R.string.path_mock) + " — " + spec.titleUz, spec.descriptionUz, icon = R.drawable.ic_trophy_line to R.color.league) {
                    Nav.open(this, R.id.mockExamFragment, spec.id, spec.titleUz)
                },
            )
        }

        val info = SectionBannerUi.infoByDay(this)
        var shown = -1
        fun banner(scrollY: Int) {
            val y = scrollY + b.pathScroll.height / 3 - b.pathScene.top
            val i = dayStarts.indexOfLast { px(RoadView.roadY(it)) <= y }.coerceAtLeast(0)
            if (i == shown) return
            shown = i
            Rows.clear(b.bannerBox)
            val day = info[days[i].id] ?: return
            b.bannerBox.addView(Rows.sectionBanner(ctx, day, alt = i % 2 == 1) { findNavController().navigate(R.id.sectionsFragment) })
        }
        b.pathScroll.setOnScrollChangeListener(NestedScrollView.OnScrollChangeListener { _, _, y, _, _ -> if (_b != null) banner(y) })
        b.pathScroll.post {
            if (_b == null) return@post
            b.pathScroll.scrollTo(0, (b.pathScene.top + px(RoadView.roadY(currentSlot)) - b.pathScroll.height / 2).coerceAtLeast(0))
            banner(b.pathScroll.scrollY)
        }
    }

    /** Har burilişning böş tomonida bitta qahramon; joriy qadam yonida — bolakay. */
    private fun placeHeroes(currentSlot: Int, slots: Int) {
        val boyBend = currentSlot / 5 * 2 + if (currentSlot % 5 > 2) 1 else 0
        val others = MascotView.Hero.entries - MascotView.Hero.BOY
        val bends = (slots * RoadView.STEP / BEND).toInt()
        val at = 1 // manzara ustida, nişonlar ostida
        var n = 0
        for (bend in 0..maxOf(bends, boyBend)) {
            val y = RoadView.TOP + 156 + bend * BEND
            val x = if (bend % 2 == 0) 78f else 282f
            if (bend == boyBend) {
                b.pathScene.removeView(b.pathMascot)
                b.pathMascot.visibility = View.VISIBLE
                b.pathScene.addView(b.pathMascot, at, heroParams(x, y, 136f, 196f))
            } else {
                b.pathScene.addView(MascotView(requireContext()).apply { setHero(others[n++ % others.size]) }, at, heroParams(x, y, 120f, 168f))
            }
        }
    }

    private fun heroParams(x: Float, y: Float, w: Float, h: Float) = FrameLayout.LayoutParams(px(w), px(h)).apply {
        leftMargin = px(x - w / 2)
        topMargin = px(y - h / 2)
    }

    /** Kunlar orasidagi yorliq: «2-kun · Oila va egalik». */
    private fun dayTitle(chain: DayChain, slot: Int) {
        val ctx = requireContext()
        put(
            TextView(ctx).apply {
                setTextAppearance(R.style.Text_Aea_TitleSmall)
                text = getString(R.string.path_day_short, chain.day.dayNumber, chain.day.titleUz)
                gravity = Gravity.CENTER
                maxLines = 2
                ellipsize = android.text.TextUtils.TruncateAt.END
                setBackgroundResource(R.drawable.bg_hud)
                setPadding(Rows.dp(ctx, 12), Rows.dp(ctx, 4), Rows.dp(ctx, 12), Rows.dp(ctx, 7))
            },
            RoadView.roadX(slot).coerceIn(114f, 246f), RoadView.roadY(slot), 200f, 56f,
        )
    }

    /** Bitta qadam nişoni; joriysining ustida «Boşlaş» yorliği turadi. */
    private fun stepNode(day: DailyPlanDay, step: ChainStep, state: StepNodeView.State, current: Boolean, slot: Int) {
        val ctx = requireContext()
        val title = if (step.isTest) getString(R.string.path_chain_test) else step.titleUz.ifBlank { Rows.skillName(ctx, step.skill) }
        val minutes = if (step.minutes > 0) " · " + getString(R.string.path_chain_minutes, step.minutes) else ""
        val icon = when {
            state == StepNodeView.State.DONE -> if (step.isTest) R.drawable.mark_ok else R.drawable.ic_check
            step.skill == Skills.READING && current -> R.drawable.c_book
            else -> skillIcon(step.skill)
        }
        val x = RoadView.roadX(slot)
        val y = RoadView.roadY(slot)
        val open = View.OnClickListener { openPanel(day, step, title, state, x, y) }
        put(
            StepNodeView(ctx, state, icon, current, step.isTest).apply {
                contentDescription = title + minutes + " · " + getString(
                    when (state) {
                        StepNodeView.State.DONE -> R.string.path_chain_state_done
                        StepNodeView.State.OPEN -> if (current) R.string.path_chain_state_current else R.string.path_chain_state_open
                        StepNodeView.State.LOCKED -> R.string.path_chain_state_locked
                    },
                )
                setOnClickListener(open)
            },
            x, y, if (current) 100f else 90f, if (current) 100f else 90f,
        )
        if (!current) return
        val label = TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Section)
            setTextColor(ctx.getColor(R.color.teal))
            setText(R.string.path_node_start)
            isAllCaps = true
            gravity = Gravity.CENTER
            setBackgroundResource(R.drawable.bg_hud)
            setPadding(0, 0, 0, Rows.dp(ctx, 3))
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            setOnClickListener(open)
        }
        put(label, x, y - 72, 108f, 42f)
    }

    /** Qadam oynasi (tasdiqlangan dizayn): nomi, vaqti va «Boşlaş». Yopiq kunda sababi aytiladi. */
    private fun openPanel(day: DailyPlanDay, step: ChainStep, title: String, state: StepNodeView.State, x: Float, y: Float) {
        closePanel()
        val ctx = requireContext()
        val box = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_panel)
            setPadding(Rows.dp(ctx, 16), Rows.dp(ctx, 12), Rows.dp(ctx, 16), Rows.dp(ctx, 18))
            elevation = Rows.dp(ctx, 8).toFloat()
            isClickable = true
        }
        // «Öqiş: “Salom!”» — könikma nomi sarlavhada, qolgani ostida
        val head = if (step.isTest) title else Rows.skillName(ctx, step.skill)
        val rest = title.substringAfter(": ", if (title == head) "" else title)
        box.addView(Rows.title(ctx, head))
        if (rest.isNotBlank()) {
            box.addView(
                TextView(ctx).apply {
                    setTextAppearance(R.style.Text_Aea_TitleMedium)
                    text = rest
                },
            )
        }
        val facts = getString(R.string.path_panel_step, step.index + 1) +
            if (step.minutes > 0) " · " + getString(R.string.path_panel_minutes, step.minutes) else ""
        box.addView(Rows.small(ctx, if (state == StepNodeView.State.LOCKED) getString(R.string.path_node_locked) else facts))
        if (state != StepNodeView.State.LOCKED) {
            box.addView(
                Rows.goldButton(ctx, getString(if (state == StepNodeView.State.DONE) R.string.path_panel_again else R.string.path_node_start)).apply {
                    setOnClickListener { openStep(day, step, title) }
                },
            )
        }
        val tip = View(ctx).apply {
            setBackgroundColor(ctx.getColor(R.color.panel_top))
            rotation = 45f
            elevation = Rows.dp(ctx, 8).toFloat()
            outlineProvider = null
        }
        b.pathScene.addView(
            box,
            FrameLayout.LayoutParams(px(332f), ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                leftMargin = px(14f)
                topMargin = px(y + 60)
            },
        )
        put(tip, x, y + 61, 16f, 16f)
        panel = listOf(box, tip)
        box.post {
            if (_b == null) return@post
            val over = b.pathScene.top + box.bottom + Rows.dp(ctx, 12) - b.pathScroll.scrollY - b.pathScroll.height
            if (over > 0) b.pathScroll.smoothScrollBy(0, over)
        }
        Motion.stepIn(box)
    }

    private fun closePanel() {
        panel.forEach { b.pathScene.removeView(it) }
        panel = emptyList()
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
        panel = emptyList()
        _b = null
    }

    companion object {
        /** Yarim töliq (rasm birligida): har buriliş orasi. */
        private const val BEND = 260f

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
