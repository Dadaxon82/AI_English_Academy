package com.dadaxon.aienglishacademy.ui

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import androidx.appcompat.app.AppCompatActivity
import androidx.fragment.app.Fragment
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.domain.LessonStep
import com.dadaxon.aienglishacademy.domain.grammarLesson
import com.dadaxon.aienglishacademy.container
import com.dadaxon.aienglishacademy.data.CommonMistake
import com.dadaxon.aienglishacademy.data.ExampleEn
import com.dadaxon.aienglishacademy.data.GrammarForms
import com.dadaxon.aienglishacademy.data.GrammarTopic
import com.dadaxon.aienglishacademy.data.Source
import com.dadaxon.aienglishacademy.databinding.FragmentShellBinding

/**
 * Grammatika — ro'yxat va mavzu sahifasi (bitta fragment, ikki holat).
 *
 * MANBA: veb `src/pages/Grammar.tsx` va `GrammarTopic.tsx`. Id berilmasa
 * (`Nav.ARG_ID` bo'sh) mavzular ro'yxati ochiladi — vebda alohida sahifa;
 * mobil bitta ekranda qatorma-qator ko'rsatadi (pastki panel saqlanadi).
 *
 * Mavzu ichida: izoh, formulalar, namunalar (en/uz), fe'l shakllari
 * (tasdiq/inkor/so'roq), tez-tez qilinadigan xatolar va "Mashq qilish"
 * tugmasi — mashq pleyeri shu mavzuning mashqlari bilan ochiladi.
 * Hech qanday son ixtir qilinmaydi: bo'lim bo'sh bo'lsa `content_empty`.
 */
class GrammarTopicFragment : Fragment() {

    private var _b: FragmentShellBinding? = null
    private val b get() = requireNotNull(_b)

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, saved: Bundle?): View {
        _b = FragmentShellBinding.inflate(inflater, container, false)
        return b.root
    }

    override fun onViewCreated(view: View, saved: Bundle?) {
        val id = Nav.idArg(this)
        b.shellMascot.setMood(MascotView.Mood.NEUTRAL)
        b.shellMascot.setHero(MascotView.Hero.TEACHER)
        if (id == null) renderList() else renderTopic(id)
    }

    /* --------------------------- mavzular ro'yxati -------------------- */

    private fun renderList() {
        val ctx = requireContext()
        (activity as? AppCompatActivity)?.supportActionBar?.title = getString(R.string.grammar_title)
        b.shellTitle.setText(R.string.grammar_title)
        b.shellSubtitle.setText(R.string.grammar_pick_hint)
        b.emptyText.visibility = View.GONE

        val level = container().store.settings().currentLevel
        val topics = runCatching { container().content.bundle(level).grammar }.getOrElse { emptyList() }
        if (topics.isEmpty()) {
            b.emptyText.setText(R.string.content_empty)
            b.emptyText.visibility = View.VISIBLE
            return
        }
        for (t in topics) {
            b.rows.addView(
                Rows.row(
                    ctx,
                    t.titleUz.ifBlank { t.titleEn },
                    getString(R.string.grammar_topic_level, t.level, t.exercises.size),
                    null,
                ).apply {
                    setOnClickListener {
                        Nav.open(
                            this@GrammarTopicFragment,
                            R.id.grammarTopicFragment,
                            t.id,
                            t.titleUz.ifBlank { t.titleEn },
                        )
                    }
                },
            )
        }
    }

    /* --------------------------- bitta mavzu --------------------------- */

    private fun renderTopic(id: String) {
        val ctx = requireContext()
        // Yöl xaritasi boşqa darajaning kunini ham körsatadi — mavzu barça darajalardan qidiriladi.
        val cr = container().content
        val topic = runCatching { cr.levels() }.getOrElse { emptyList() }
            .firstNotNullOfOrNull { l -> runCatching { cr.bundle(l).grammar.firstOrNull { it.id == id } }.getOrNull() }
        if (topic == null) {
            (activity as? AppCompatActivity)?.supportActionBar?.title = getString(R.string.grammar_title)
            b.shellTitle.setText(R.string.grammar_title)
            b.emptyText.setText(R.string.content_empty)
            b.emptyText.visibility = View.VISIBLE
            return
        }

        val title = topic.titleUz.ifBlank { topic.titleEn }
        (activity as? AppCompatActivity)?.supportActionBar?.title = title
        b.shellTitle.text = title
        b.shellSubtitle.text = topic.titleEn + " · " + topic.level
        b.shellMascot.visibility = View.GONE // öqituvçi quyida, izoh yonida
        b.emptyText.visibility = View.GONE

        var rest = emptyList<String>()
        if (topic.explanationUz.isEmpty()) {
            b.rows.addView(Rows.body(ctx, getString(R.string.content_empty)))
        } else {
            // Birinçi gapni öqituvçi aytadi, qolgani formula va namunalardan keyin.
            val first = topic.explanationUz.first().split(SENTENCE_END, limit = 2)
            addTeacher(first[0])
            rest = first.drop(1) + topic.explanationUz.drop(1)
        }

        if (topic.formula.isNotEmpty()) {
            b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.grammar_formula)))
            for (f in topic.formula) {
                val note = f.noteUz
                b.rows.addView(Rows.row(ctx, f.form, note))
            }
        }

        if (topic.examples.isNotEmpty()) {
            b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.grammar_examples)))
            for (e in topic.examples) addExample(e)
        }

        if (rest.isNotEmpty()) b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.grammar_explanation)))
        for (p in rest) b.rows.addView(Rows.body(ctx, p))

        topic.forms?.let { addForms(it) }

        val mistakes = topic.commonMistakes ?: emptyList()
        if (mistakes.isNotEmpty()) {
            b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.grammar_mistakes)))
            for (m in mistakes) addMistake(m)
        }

        // Mashq — mavzuning o'z mashqlari (bo'sh bo'lsa tugma o'chiriladi).
        if (topic.exercises.isNotEmpty()) {
            b.shellFooter.visibility = View.VISIBLE
            b.shellFooter.addView(
                Rows.primaryButton(ctx, getString(R.string.grammar_practice)).apply {
                    isAllCaps = true
                    setOnClickListener {
                        // Veb dars rejimi bilan bir xil tartib (`domain/Lessons.kt::grammarLesson`):
                        // avval osonlari, o'rtada misollardan gap yig'ish (`lesson-gtr-…`).
                        Nav.openExercises(
                            this@GrammarTopicFragment,
                            grammarLesson(topic).mapNotNull { (it as? LessonStep.Ex)?.exercise?.id },
                            topic.id,
                            null,
                            Source.PRACTICE,
                            title,
                            reorder = false,
                        )
                    }
                },
            )
        } else {
            b.rows.addView(Rows.small(ctx, getString(R.string.content_empty)))
        }
    }

    /** Öqituvçi va uning gapi. */
    private fun addTeacher(line: String) {
        val ctx = requireContext()
        val pad = Rows.dp(ctx, 14)
        b.rows.addView(
            LinearLayout(ctx).apply {
                gravity = android.view.Gravity.CENTER_VERTICAL
                addView(MascotView(ctx).apply { setHero(MascotView.Hero.TEACHER) }, LinearLayout.LayoutParams(Rows.dp(ctx, 84), Rows.dp(ctx, 168)))
                addView(
                    android.widget.TextView(ctx).apply {
                        setTextAppearance(R.style.Text_Aea_TitleMedium)
                        setBackgroundResource(R.drawable.bg_bubble)
                        setPadding(pad, pad, pad, pad)
                        text = line
                    },
                    LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginStart = Rows.dp(ctx, 12) },
                )
            },
        )
    }

    private fun addExample(e: ExampleEn) {
        val ctx = requireContext()
        val card = Rows.card(ctx)
        val box = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
        box.addView(android.widget.TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Body)
            setTextColor(ctx.getColor(R.color.title_text))
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            text = e.en
        })
        if (e.uz.isNotBlank()) box.addView(Rows.small(ctx, e.uz))
        card.addView(box)
        b.rows.addView(card)
    }

    /** Fe'l shakllari: tasdiq / inkor / so'roq (`GrammarForms`). */
    private fun addForms(f: GrammarForms) {
        val ctx = requireContext()
        val card = Rows.card(ctx)
        val box = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
        addFormList(box, getString(R.string.grammar_forms_aff), f.affirmative)
        addFormList(box, getString(R.string.grammar_forms_neg), f.negative)
        addFormList(box, getString(R.string.grammar_forms_ques), f.question)
        if (box.childCount == 0) return
        card.addView(box)
        b.rows.addView(card)
    }

    private fun addFormList(host: LinearLayout, label: String, lines: List<String>?) {
        val ctx = requireContext()
        if (lines.isNullOrEmpty()) return
        host.addView(Rows.small(ctx, label))
        for (l in lines) host.addView(Rows.body(ctx, l))
    }

    private fun addMistake(m: CommonMistake) {
        val ctx = requireContext()
        val errColor = androidx.core.content.ContextCompat.getColor(ctx, R.color.err)
        val okColor = androidx.core.content.ContextCompat.getColor(ctx, R.color.ok)
        val card = Rows.card(ctx)
        val box = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
        box.addView(android.widget.TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Small)
            setTextColor(errColor)
            text = getString(R.string.grammar_wrong, m.wrong)
        })
        box.addView(android.widget.TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Small)
            setTextColor(okColor)
            text = getString(R.string.grammar_right, m.right)
        })
        if (m.whyUz.isNotBlank()) box.addView(Rows.body(ctx, m.whyUz))
        card.addView(box)
        b.rows.addView(card)
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _b = null
    }

    private companion object {
        val SENTENCE_END = Regex("(?<=[.!?])\\s+")
    }
}
