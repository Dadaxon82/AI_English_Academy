package com.dadaxon.aienglishacademy.ui

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import androidx.fragment.app.Fragment
import androidx.navigation.fragment.findNavController
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.container
import com.dadaxon.aienglishacademy.data.Skills
import com.dadaxon.aienglishacademy.databinding.FragmentShellBinding
import com.dadaxon.aienglishacademy.domain.LearningEvents
import com.dadaxon.aienglishacademy.domain.countDue
import com.dadaxon.aienglishacademy.domain.unresolvedMistakes

/** Maşq bandi: yo'ldan tashqari hamma maşq turi bitta ro'yxatda. */
class PracticeFragment : Fragment() {

    private var _b: FragmentShellBinding? = null
    private val b get() = requireNotNull(_b)

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, saved: Bundle?): View {
        _b = FragmentShellBinding.inflate(inflater, container, false)
        return b.root
    }

    override fun onViewCreated(view: View, saved: Bundle?) {
        b.shellTitle.setText(R.string.nav_practice)
        b.shellSubtitle.setText(R.string.practice_subtitle)
        b.shellMascot.setPlain()
        b.shellMascot.setMood(MascotView.Mood.HAPPY)
        val d = container().store.state.value.data
        addQuick(countDue(LearningEvents.wordSrs(d.srs)))

        val mistakes = unresolvedMistakes(d.attempts) { container().content.findExercise(it) }.size
        section(R.string.practice_review)
        row(
            R.string.errlog_title,
            if (mistakes == 0) getString(R.string.practice_mistakes_none) else getString(R.string.practice_mistakes, mistakes),
            R.drawable.ic_repeat, R.color.err, R.id.errorLogFragment,
        )
        section(R.string.practice_speak)
        row(R.string.conv_title, getString(R.string.conv_dash_body), R.drawable.ic_chat, R.color.node, R.id.conversationFragment)
        row(R.string.pron_title, getString(R.string.pron_dash_body), R.drawable.ic_mic, R.color.node, R.id.pronunciationFragment)
        row(R.string.dlg_dash_title, getString(R.string.dlg_dash_body), R.drawable.ic_people, R.color.node, R.id.dialoguesFragment)
        skill(Skills.SPEAKING, R.id.speakingFragment, R.color.node)
        section(R.string.practice_skills)
        skill(Skills.LISTENING, R.id.listeningFragment, R.color.brand_blue)
        skill(Skills.READING, R.id.readingFragment, R.color.brand_blue)
        skill(Skills.WRITING, R.id.writingFragment, R.color.brand_blue)
        skill(Skills.GRAMMAR, R.id.grammarTopicFragment, R.color.brand_blue)
        section(R.string.practice_check)
        row(R.string.mock_title, getString(R.string.practice_mock), R.drawable.ic_trophy_line, R.color.league, R.id.mockExamFragment)
        row(R.string.com_title, getString(R.string.com_dash_body), R.drawable.ic_people, R.color.league, R.id.communityFragment)
    }

    /** «5 daqiqa» tezkor sessiya — veb `Dashboard.tsx` kartasi. */
    private fun addQuick(due: Int) {
        val ctx = requireContext()
        val box = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_banner)
            setPadding(Rows.dp(ctx, 16), Rows.dp(ctx, 14), Rows.dp(ctx, 16), Rows.dp(ctx, 21))
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                topMargin = Rows.dp(ctx, 12)
            }
        }
        fun line(style: Int, value: String) = TextView(ctx).apply {
            setTextAppearance(style)
            setTextColor(ctx.getColor(R.color.white))
            text = value
        }
        box.addView(line(R.style.Text_Aea_Section, getString(R.string.quick_dash_title)))
        box.addView(line(R.style.Text_Aea_Small, if (due > 0) getString(R.string.quick_dash_body, due) else getString(R.string.quick_dash_body_empty)))
        box.addView(
            Rows.button(ctx, getString(R.string.quick_dash_start)).apply {
                (layoutParams as LinearLayout.LayoutParams).topMargin = Rows.dp(ctx, 12)
                setOnClickListener { findNavController().navigate(R.id.quickSessionFragment) }
            },
        )
        b.rows.addView(box)
    }

    private fun section(title: Int) = b.rows.addView(Rows.sectionTitle(requireContext(), getString(title)))

    private fun skill(skill: String, dest: Int, color: Int) = b.rows.addView(
        Rows.row(requireContext(), Rows.skillName(requireContext(), skill), icon = LearningPathFragment.skillIcon(skill) to color) {
            findNavController().navigate(dest)
        },
    )

    private fun row(title: Int, sub: String, icon: Int, color: Int, dest: Int) = b.rows.addView(
        Rows.row(requireContext(), getString(title), sub, icon = icon to color) { findNavController().navigate(dest) },
    )

    override fun onDestroyView() {
        super.onDestroyView()
        _b = null
    }
}
