package com.dadaxon.aienglishacademy.ui

import android.os.Bundle
import android.os.CountDownTimer
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import androidx.fragment.app.Fragment
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.navigation.fragment.findNavController
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.container
import com.dadaxon.aienglishacademy.data.Skills
import com.dadaxon.aienglishacademy.databinding.FragmentShellBinding
import com.dadaxon.aienglishacademy.domain.countDue
import com.dadaxon.aienglishacademy.domain.countLearned
import com.dadaxon.aienglishacademy.domain.evaluateLevelPromotion
import com.dadaxon.aienglishacademy.domain.LearningEvents
import com.dadaxon.aienglishacademy.domain.lastNDays
import com.dadaxon.aienglishacademy.domain.planProgress
import com.dadaxon.aienglishacademy.domain.skillEvidence
import com.dadaxon.aienglishacademy.domain.streakOf
import com.dadaxon.aienglishacademy.store.AppStore
import com.dadaxon.aienglishacademy.store.StoreAction
import com.dadaxon.aienglishacademy.store.StoreState
import com.dadaxon.aienglishacademy.store.SyncStatus
import kotlinx.coroutines.launch
import java.util.UUID

/**
 * «Bugun» — kunlik vaqt halqasi, taymer, statistika, 7 kunlik grafik va
 * ko'nikmalar balansi (veb `Dashboard.tsx`). Holat qatoridagi alangadan yoki
 * Profildan ochiladi. Hamma son store va domen funksiyalaridan.
 */
class DashboardFragment : Fragment() {

    private var _b: FragmentShellBinding? = null
    private val b get() = requireNotNull(_b)

    /** Taymer jonli ko'rsatiladi (1 s) — holat baribir store'da. */
    private var ticker: CountDownTimer? = null

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, saved: Bundle?): View {
        _b = FragmentShellBinding.inflate(inflater, container, false)
        return b.root
    }

    override fun onViewCreated(view: View, saved: Bundle?) {
        b.shellTitle.setText(R.string.today_title)
        b.shellMascot.setMood(MascotView.Mood.HAPPY)
        b.emptyText.visibility = View.GONE
        val store = container().store
        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                store.state.collect { render(it) }
            }
        }
    }

    private fun render(s: StoreState) {
        val ctx = requireContext()
        val c = container()
        val d = s.data
        val plannedMin = c.store.settings().dailyMinutes
        val doneSec = c.store.todaySeconds()

        Rows.clear(b.rows)
        ticker?.cancel()
        ticker = null

        b.shellSubtitle.text = greeting() + " · " + d.settings.currentLevel +
            " — " + getString(R.string.dash_seconds_progress, doneSec / 60, plannedMin)
        b.shellMascot.setMood(
            when (s.syncStatus) {
                SyncStatus.ERROR, SyncStatus.OFFLINE -> MascotView.Mood.SAD
                else -> if (c.store.streakValue() > 0) MascotView.Mood.CHEER else MascotView.Mood.HAPPY
            },
        )

        /* 1) Reja halqasi va mashq taymeri */
        val ring = ProgressRingView(ctx)
        ring.setProgress(doneSec, plannedMin * 60)
        ring.layoutParams = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT,
        ).apply {
            topMargin = Rows.dp(ctx, 12)
            gravity = android.view.Gravity.CENTER_HORIZONTAL
        }
        b.rows.addView(ring)
        addTimerCard(doneSec, plannedMin)

        /* 2) Statistika plitkalari */
        val srs = LearningEvents.wordSrs(d.srs)
        b.rows.addView(
            Rows.statRow(
                ctx,
                Rows.statTile(ctx, d.xp.toString(), getString(R.string.dash_stat_xp), getString(R.string.dash_stat_xp_hint)),
                Rows.statTile(ctx, streakOf(d).toString(), getString(R.string.dash_stat_streak), getString(R.string.dash_stat_streak_hint)),
                Rows.statTile(ctx, countLearned(srs).toString(), getString(R.string.dash_stat_words), getString(R.string.dash_stat_words_hint)),
                Rows.statTile(ctx, countDue(srs).toString(), getString(R.string.dash_stat_due), if (countDue(srs) == 0) getString(R.string.dash_stat_due_none) else null),
            ),
        )

        /* 4) So'nggi 7 kun */
        b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.dash_week_title)))
        b.rows.addView(Rows.weekBar(ctx, lastNDays(d, 7)))

        /* 5) Ko'nikmalar balansi (dalil soni va ishonch bilan) */
        b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.dash_skills_title)))
        for (e in skillEvidence(d)) {
            b.rows.addView(Rows.skillBar(ctx, e.skill, e.score.toInt(), e.evidenceCount, e.confidence))
        }

        /* 6) Daraja tavsiyasi — domain qoidasi (4 ko'nikma >= 72 ball) */
        val promo = evaluateLevelPromotion(d.settings.currentLevel, skillEvidence(d))
        if (promo.recommendedLevel != null) addLevelUpCard(promo.reasonUz, promo.recommendedLevel)

        /* 8) Sinxron holati (so'nggi qator — halol ko'rsatkich) */
        b.rows.addView(
            Rows.small(
                ctx,
                syncText(s) + " · " + getString(R.string.settings_queue_size, c.store.queueSize()),
            ),
        )
    }

    private fun syncText(s: StoreState): String = when (s.syncStatus) {
        SyncStatus.GUEST -> getString(R.string.sync_guest)
        SyncStatus.IDLE -> getString(R.string.sync_idle)
        SyncStatus.SYNCING -> getString(R.string.sync_busy)
        SyncStatus.OFFLINE -> getString(R.string.sync_offline)
        SyncStatus.ERROR -> s.lastSyncMessage ?: getString(R.string.sync_error)
    }

    /** Veb: soat bo'yicha salomlashish. */
    private fun greeting(): String {
        val hour = java.time.LocalTime.now().hour
        return getString(
            when {
                hour < 12 -> R.string.dash_greeting_good_morning
                hour < 18 -> R.string.dash_greeting_good_day
                else -> R.string.dash_greeting_good_evening
            },
        )
    }

    /* ---------------------------- taymer kartasi ----------------------- */

    private fun addTimerCard(doneSec: Int, plannedMin: Int) {
        val ctx = requireContext()
        val store = container().store
        val card = Rows.card(ctx)
        val box = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }

        box.addView(Rows.sectionTitle(ctx, getString(R.string.dash_timer_title)))
        val value = android.widget.TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Number)
            text = AppStore.formatDuration(doneSec)
        }
        box.addView(value)

        val pp = planProgress(doneSec.toLong(), plannedMin)
        box.addView(
            Rows.small(
                ctx,
                getString(R.string.dash_seconds_progress, pp.doneMin, plannedMin) +
                    " · " + getString(R.string.dash_task_minutes, pp.leftMin),
            ),
        )

        val timer = store.state.value.timer
        val running = timer.startedAtRealtime != null
        if (running) box.addView(Rows.small(ctx, getString(R.string.dash_timer_resumed)))
        else if (timer.elapsedSec > 0) box.addView(Rows.small(ctx, getString(R.string.dash_timer_paused, AppStore.formatDuration(timer.elapsedSec))))

        val start = Rows.primaryButton(ctx, getString(R.string.dash_timer_start))
        start.isEnabled = !running
        // Taymer ko'nikma vaqtini yig'adi — vebda har bo'lim o'z skill'i bilan
        // ochiladi; panel umumiy "o'qish" sessiyasini boshlaydi (halol: tugma
        // ostida ko'rsatilgan).
        start.setOnClickListener {
            store.dispatch(StoreAction.TimerStart(UUID.randomUUID().toString(), Skills.READING))
        }
        val pause = Rows.button(ctx, getString(R.string.dash_timer_pause))
        pause.isEnabled = running
        pause.setOnClickListener { store.dispatch(StoreAction.TimerPause) }
        val stop = Rows.button(ctx, getString(R.string.dash_timer_stop))
        stop.isEnabled = true
        stop.setOnClickListener { store.dispatch(StoreAction.TimerStop) }
        // Uchalasi bir qatorda bo'lganda birinchisi butun enini egallab, «Pauza» va
        // «Yakunlash» ekrandan siqib chiqarilardi: yurgan taymerni to'xtatib bo'lmasdi.
        box.addView(start)
        val row = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL }
        for ((i, btn) in listOf(pause, stop).withIndex()) {
            btn.layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                topMargin = Rows.dp(ctx, 8)
                if (i == 0) marginEnd = Rows.dp(ctx, 8)
            }
            row.addView(btn)
        }
        box.addView(row)
        card.addView(box)
        b.rows.addView(card)

        if (running) {
            // Faqat taymer yurganda sikl — bosh holatda bo'sh qayta chizish yo'q.
            ticker = object : CountDownTimer(10 * 60 * 1000L, 1000L) {
                override fun onTick(ignored: Long) {
                    if (_b == null) return
                    value.text = AppStore.formatDuration(container().store.timerSeconds())
                }

                override fun onFinish() {
                    if (_b != null) render(container().store.state.value)
                }
            }.start()
        }
    }

    /* ------------------------ daraja tavsiyasi kartasi ----------------- */

    private fun addLevelUpCard(reasonUz: String, recommended: String) {
        val ctx = requireContext()
        val card = Rows.card(ctx)
        val box = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
        box.addView(Rows.sectionTitle(ctx, getString(R.string.dash_levelup_title)))
        box.addView(Rows.body(ctx, reasonUz))
        box.addView(
            // Format `%1$s` — tavsiya etilgan daraja. Argument bersak tugma
            // matnida "%1$s" so'zi ko'rinib qoladi (`getString(id)` formatlamaydi).
            Rows.primaryButton(ctx, getString(R.string.dash_levelup_action, recommended)).apply {
                setOnClickListener { container().store.dispatch(StoreAction.LevelSet(recommended)) }
            },
        )
        box.addView(
            Rows.button(ctx, getString(R.string.dash_levelup_ignore)).apply {
                setOnClickListener { findNavController().navigate(R.id.progressFragment) }
            },
        )
        card.addView(box)
        b.rows.addView(card)
    }

    override fun onDestroyView() {
        super.onDestroyView()
        ticker?.cancel()
        ticker = null
        _b = null
    }
}
