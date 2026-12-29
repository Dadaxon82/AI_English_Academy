package com.dadaxon.aienglishacademy.ui

import android.os.Bundle
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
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
        b.shellMascot.setMood(MascotView.Mood.HAPPY)
        b.shellMascot.visibility = View.GONE // bolakay «5 daqiqa» kartasida
        val d = container().store.state.value.data
        addQuick(countDue(LearningEvents.wordSrs(d.srs)))

        val mistakes = unresolvedMistakes(d.attempts) { container().content.findExercise(it) }.size
        grid(
            world(getString(R.string.conv_title), MascotView.Hero.LOLA, R.drawable.bg_world_teal, R.drawable.c_chat, R.id.conversationFragment),
            world(Rows.skillName(requireContext(), Skills.GRAMMAR), MascotView.Hero.TEACHER, R.drawable.bg_world_pink, R.drawable.c_abc, R.id.grammarTopicFragment),
        )
        grid(
            world(Rows.skillName(requireContext(), Skills.READING), MascotView.Hero.BOBO, R.drawable.bg_world_violet, R.drawable.c_book, R.id.readingFragment),
            world(Rows.skillName(requireContext(), Skills.LISTENING), MascotView.Hero.TRAVELER, R.drawable.bg_world_orange, R.drawable.c_ear, R.id.listeningFragment),
        )
        row(
            R.string.errlog_title,
            if (mistakes == 0) getString(R.string.practice_mistakes_none) else getString(R.string.practice_mistakes, mistakes),
            R.drawable.c_fix, 0, R.id.errorLogFragment,
        )
        section(R.string.practice_skills)
        row(R.string.pron_title, getString(R.string.pron_dash_body), R.drawable.ic_mic, R.color.node, R.id.pronunciationFragment)
        row(R.string.dlg_dash_title, getString(R.string.dlg_dash_body), R.drawable.ic_people, R.color.node, R.id.dialoguesFragment)
        skill(Skills.SPEAKING, R.id.speakingFragment, R.color.node)
        skill(Skills.WRITING, R.id.writingFragment, R.color.brand_blue)
        section(R.string.practice_check)
        row(R.string.mock_title, getString(R.string.practice_mock), R.drawable.ic_trophy_line, R.color.league, R.id.mockExamFragment)
        row(R.string.com_title, getString(R.string.com_dash_body), R.drawable.ic_people, R.color.league, R.id.communityFragment)
    }

    /** «5 daqiqa» tezkor sessiya — veb `Dashboard.tsx` kartasi. */
    private fun addQuick(due: Int) {
        val ctx = requireContext()
        val box = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                setMargins(Rows.dp(ctx, 16), Rows.dp(ctx, 12), Rows.dp(ctx, 132), Rows.dp(ctx, 10))
            }
        }
        box.addView(onColor(R.style.Text_Aea_TitleLarge, getString(R.string.quick_dash_title)))
        box.addView(onColor(R.style.Text_Aea_Small, if (due > 0) getString(R.string.quick_dash_body, due) else getString(R.string.quick_dash_body_empty)))
        box.addView(
            Rows.goldButton(ctx, getString(R.string.quick_dash_start)).apply {
                (layoutParams as LinearLayout.LayoutParams).topMargin = Rows.dp(ctx, 10)
                setOnClickListener { findNavController().navigate(R.id.quickSessionFragment) }
            },
        )
        b.rows.addView(
            FrameLayout(ctx).apply {
                setBackgroundResource(R.drawable.bg_hero)
                setPadding(0, 0, 0, Rows.dp(ctx, 7))
                addView(Rows.peeking(ctx, MascotView.Hero.BOY, 124, 12, 124))
                addView(box)
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            },
        )
    }

    /** Rangli fon ustidagi oq yozuv. */
    private fun onColor(style: Int, value: String) = TextView(requireContext()).apply {
        setTextAppearance(style)
        setTextColor(context.getColor(R.color.white))
        text = value
    }

    /** Qahramonli rangli karta. */
    private fun world(title: String, hero: MascotView.Hero, background: Int, icon: Int, dest: Int): View {
        val ctx = requireContext()
        return FrameLayout(ctx).apply {
            setBackgroundResource(background)
            setPadding(0, 0, 0, Rows.dp(ctx, 6))
            addView(Rows.peeking(ctx, hero, 88, 34, 90))
            addView(
                onColor(R.style.Text_Aea_Section, title),
                FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                    setMargins(Rows.dp(ctx, 14), Rows.dp(ctx, 10), Rows.dp(ctx, 8), 0)
                },
            )
            addView(
                Rows.image(ctx, icon).apply {
                    setBackgroundResource(R.drawable.bg_icon_white)
                    val pad = Rows.dp(ctx, 7)
                    setPadding(pad, pad, pad, pad)
                },
                FrameLayout.LayoutParams(Rows.dp(ctx, 38), Rows.dp(ctx, 38), Gravity.BOTTOM or Gravity.START).apply {
                    setMargins(Rows.dp(ctx, 14), 0, 0, Rows.dp(ctx, 12))
                },
            )
            contentDescription = title
            setOnClickListener { findNavController().navigate(dest) }
        }
    }

    private fun grid(left: View, right: View) {
        val ctx = requireContext()
        b.rows.addView(
            LinearLayout(ctx).apply {
                addView(left, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = Rows.dp(ctx, 12) })
                addView(right, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                    topMargin = Rows.dp(ctx, 12)
                }
            },
        )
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
