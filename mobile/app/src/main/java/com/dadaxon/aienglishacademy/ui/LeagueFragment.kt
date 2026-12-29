package com.dadaxon.aienglishacademy.ui

import android.os.Bundle
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.LinearLayout
import androidx.fragment.app.Fragment
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.container
import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.GameConfig
import com.dadaxon.aienglishacademy.data.todayKey
import com.dadaxon.aienglishacademy.databinding.FragmentShellBinding
import com.dadaxon.aienglishacademy.domain.GameLogic
import com.dadaxon.aienglishacademy.store.StoreAction
import com.google.android.material.progressindicator.LinearProgressIndicator

/**
 * Liga bandi: shu haftadagi liga va XP, kunlik maqsad va topşiriqlar, yurak va
 * do'kon, yutuqlar. Hamma son `GameLogic`dan; jadval faqat serverdan o'qilgan
 * bo'lsa chiqadi (o'ylab topilgan raqib yo'q).
 */
class LeagueFragment : Fragment() {

    private var _b: FragmentShellBinding? = null
    private val b get() = requireNotNull(_b)

    /** Muvaffaqiyatli xarid/garov matni: rad sababi store'da (`gameMessage`), bunisi bir marta ko'rsatiladi. */
    private var pendingGameMsg: String? = null

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, saved: Bundle?): View {
        _b = FragmentShellBinding.inflate(inflater, container, false)
        return b.root
    }

    override fun onViewCreated(view: View, saved: Bundle?) {
        b.shellMascot.setPlain()
        b.shellMascot.setMood(MascotView.Mood.CHEER)
        render()
    }

    private fun render() {
        val ctx = requireContext()
        val d = container().store.state.value.data
        Rows.clear(b.rows)
        addLeague(d)

        b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.dash_quests_title)))
        val goal = GameLogic.goalView(d)
        addTask(getString(R.string.dash_stat_goal), goal.value, goal.target, if (goal.reached) getString(R.string.dash_goal_done) else null)
        for (q in GameLogic.questView(d)) {
            addTask(
                q.quest.titleUz, q.value, q.target,
                if (q.claimed) getString(R.string.dash_quest_claimed) else if (q.done) getString(R.string.dash_quest_reward) else null,
            )
        }
        b.rows.addView(Rows.small(ctx, getString(R.string.dash_quests_total, d.game.questsTotal)))

        addShop(d)

        b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.league_achievements)))
        for (a in GameLogic.achievementViews(d, container().store.streakValue())) {
            val next = a.nextTarget
            addTask(
                a.spec.titleUz + if (a.level > 0) " · " + getString(R.string.league_achievement_level, a.level) else "",
                a.value, next ?: a.value, if (next == null) getString(R.string.league_achievement_max) else null,
            )
        }
    }

    private fun addLeague(d: AppData) {
        val ctx = requireContext()
        val week = GameLogic.leagueWeek(d)
        val league = GameConfig.leagueById(week.leagueId)
        b.shellTitle.text = getString(R.string.league_name, league.titleUz)
        b.shellSubtitle.text = getString(R.string.league_week_xp, week.xp)

        // Ligalar qatori: joriysi rangli, qolganlari kulrang.
        val cups = LinearLayout(ctx).apply {
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                topMargin = Rows.dp(ctx, 12)
            }
            contentDescription = getString(R.string.league_place, GameConfig.leagueIndexOf(league.id) + 1, GameConfig.LEAGUES.size)
        }
        for ((i, l) in GameConfig.LEAGUES.withIndex()) {
            val here = l.id == league.id
            val side = Rows.dp(ctx, if (here) 44 else 24)
            cups.addView(
                ImageView(ctx).apply {
                    setImageResource(R.drawable.ic_trophy)
                    imageTintList = android.content.res.ColorStateList.valueOf(
                        ctx.getColor(if (i <= GameConfig.leagueIndexOf(league.id)) R.color.gold else R.color.locked_edge),
                    )
                },
                LinearLayout.LayoutParams(side, side).apply { marginEnd = Rows.dp(ctx, 4) },
            )
        }
        b.rows.addView(cups)

        val snap = d.game.league?.takeIf { it.weekStart == week.weekStart && it.entries.isNotEmpty() }
        if (snap == null) {
            b.rows.addView(Rows.body(ctx, getString(R.string.league_no_board)))
            return
        }
        for ((i, r) in snap.entries.sortedByDescending { it.xp }.take(GameConfig.LEAGUE_BOARD_SIZE).withIndex()) {
            val me = r.userId == d.userId
            b.rows.addView(
                Rows.row(ctx, "${i + 1}. " + r.name, if (me) getString(R.string.league_you) else null, getString(R.string.league_xp, r.xp)).apply {
                    if (me) strokeColor = ctx.getColor(R.color.teal)
                },
            )
        }
        if (league.promoteTop > 0) b.rows.addView(Rows.small(ctx, getString(R.string.league_promote, league.promoteTop)))
    }

    /** Topşiriq: nomi, haqiqiy soni va chizig'i bitta kartada. */
    private fun addTask(title: String, value: Int, target: Int, mark: String?) {
        val ctx = requireContext()
        val card = Rows.card(ctx)
        val box = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
        box.addView(Rows.body(ctx, title))
        box.addView(Rows.small(ctx, "$value / $target" + if (mark != null) " · $mark" else ""))
        box.addView(
            LinearProgressIndicator(ctx).apply {
                trackThickness = Rows.dp(ctx, 12)
                setProgressCompat(if (target <= 0) 100 else (100L * value / target).toInt().coerceIn(0, 100), false)
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                    topMargin = Rows.dp(ctx, 8)
                }
            },
        )
        card.addView(box)
        b.rows.addView(card)
    }

    private fun addShop(d: AppData) {
        val ctx = requireContext()
        val store = container().store
        val hearts = GameLogic.heartsView(d, System.currentTimeMillis())
        b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.settings_shop_title, d.game.gems)))
        b.rows.addView(
            Rows.small(
                ctx,
                getString(R.string.dash_stat_hearts) + ": " + when {
                    !hearts.enabled -> getString(R.string.dash_hearts_off)
                    hearts.blocked -> getString(R.string.dash_hearts_blocked, hearts.practiceNeeded)
                    hearts.minutesLeft > 0 -> "${hearts.count}/${hearts.max} · " + getString(R.string.dash_hearts_next, hearts.minutesLeft)
                    else -> getString(R.string.dash_hearts_full)
                },
            ),
        )
        b.rows.addView(
            Rows.small(
                ctx,
                getString(R.string.settings_shop_freezes, d.game.freezes) + " · " +
                    if (hearts.boostActive) getString(R.string.settings_boost_active, hearts.boostMinutesLeft) else getString(R.string.settings_boost_none),
            ),
        )
        val msg = store.state.value.gameMessage ?: pendingGameMsg
        pendingGameMsg = null
        if (!msg.isNullOrBlank()) b.rows.addView(Rows.body(ctx, msg))
        for (item in GameConfig.SHOP_ITEMS) {
            // Yuraklar to'la yoki gem yetmasa ham bosiladi: rad etish sababi ochiq aytiladi.
            b.rows.addView(
                Rows.row(ctx, item.titleUz, item.noteUz, getString(R.string.settings_shop_price, item.price)) {
                    spend(StoreAction.GameBuy(item.id), getString(R.string.settings_shop_ok, item.titleUz, item.price))
                },
            )
        }
        b.rows.addView(
            Rows.button(ctx, getString(R.string.settings_bet_button, GameConfig.BET_COST_GEMS, GameConfig.BET_STREAK_DAYS, GameConfig.BET_WIN_GEMS)).apply {
                setOnClickListener { spend(StoreAction.GameBet, getString(R.string.settings_bet_ok, GameConfig.BET_COST_GEMS)) }
            },
        )
        d.game.bet?.let { b.rows.addView(Rows.small(ctx, getString(R.string.settings_bet_open, it.startDay, it.gems))) }
        b.rows.addView(
            Rows.small(
                ctx,
                getString(R.string.settings_shop_hint, GameConfig.MAX_FREEZES) + " " +
                    getString(R.string.hud_streak, GameLogic.streakWithFreezes(d, todayKey())),
            ),
        )
    }

    /** Gem kamaygan bo'lsa olindi; aks holda sabab `gameMessage`da. */
    private fun spend(action: StoreAction, okText: String) {
        val store = container().store
        val before = store.state.value.data.game.gems
        store.dispatch(action)
        pendingGameMsg = okText.takeIf { store.state.value.data.game.gems < before }
        render()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _b = null
    }
}
