package com.dadaxon.aienglishacademy.ui

import android.os.Bundle
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import androidx.fragment.app.Fragment
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.container
import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.GameConfig
import com.dadaxon.aienglishacademy.data.todayKey
import com.dadaxon.aienglishacademy.databinding.FragmentShellBinding
import com.dadaxon.aienglishacademy.domain.GameLogic
import com.dadaxon.aienglishacademy.store.StoreAction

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
        b.shellMascot.setMood(MascotView.Mood.CHEER)
        b.shellMascot.visibility = View.GONE // tepada liga qalqonlari
        b.shellTitle.gravity = Gravity.CENTER
        b.shellSubtitle.gravity = Gravity.CENTER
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
        for (a in GameLogic.achievementViews(d, container().store.streakValue())) b.rows.addView(Rows.achievement(ctx, a))
    }

    private fun addLeague(d: AppData) {
        val ctx = requireContext()
        val week = GameLogic.leagueWeek(d)
        val league = GameConfig.leagueById(week.leagueId)
        b.shellTitle.text = getString(R.string.league_name, league.titleUz)
        b.shellSubtitle.text = getString(R.string.league_week_xp, week.xp)

        // Oldingi liga, joriysi (katta) va hali yetilmagan keyingi ikkitasi.
        val at = GameConfig.leagueIndexOf(league.id)
        b.shellTop.removeAllViews()
        b.shellTop.visibility = View.VISIBLE
        b.shellTop.contentDescription = getString(R.string.league_place, at + 1, GameConfig.LEAGUES.size)
        b.shellTop.addView(
            LinearLayout(ctx).apply {
                gravity = Gravity.CENTER
                setPadding(0, Rows.dp(ctx, 8), 0, 0)
                for (i in at - 1..at + 2) {
                    val l = GameConfig.LEAGUES.getOrNull(i) ?: continue
                    val side = Rows.dp(ctx, if (i == at) 104 else 66)
                    addView(
                        Rows.image(ctx, if (i <= at) SHIELDS[l.id] ?: R.drawable.league_off else R.drawable.league_off),
                        LinearLayout.LayoutParams(side, side).apply { marginStart = Rows.dp(ctx, 6); marginEnd = Rows.dp(ctx, 6) },
                    )
                }
            },
        )

        if (!d.settings.leagueOptIn) {
            addInvite()
            return
        }
        val snap = d.game.league?.takeIf { it.weekStart == week.weekStart && it.entries.isNotEmpty() }
        if (snap == null) {
            b.rows.addView(Rows.body(ctx, getString(R.string.league_no_board)))
            return
        }
        for ((i, r) in snap.entries.filter { it.userId == d.userId || it.name.isNotBlank() }.sortedByDescending { it.xp }.take(GameConfig.LEAGUE_BOARD_SIZE).withIndex()) addPlace(i + 1, r.name, r.xp, r.userId, r.userId == d.userId)
        if (league.promoteTop > 0) b.rows.addView(Rows.small(ctx, getString(R.string.league_promote, league.promoteTop)))
    }

    /** Liga öçiq: nima körinişi aytiladi va öquvçi özi yoqadi. */
    private fun addInvite() {
        val ctx = requireContext()
        val guest = container().auth.session() == null
        b.rows.addView(Rows.sectionTitle(ctx, getString(R.string.league_off_title)))
        b.rows.addView(Rows.body(ctx, getString(R.string.league_off_text)))
        if (guest) {
            b.rows.addView(Rows.body(ctx, getString(R.string.league_off_guest)))
            return
        }
        b.rows.addView(
            Rows.button(ctx, getString(R.string.league_join)).apply {
                setOnClickListener {
                    val store = container().store
                    store.dispatch(StoreAction.Settings(store.settings().copy(leagueOptIn = true)))
                    render()
                }
            },
        )
    }

    /** Jadval qatori: örni, qahramon rasmi, ismi va XP. Odam rasmi yöq — qahramon id'dan tanlanadi. */
    private fun addPlace(place: Int, name: String, xp: Int, userId: String, me: Boolean) {
        val ctx = requireContext()
        val card = Rows.card(ctx).apply {
            if (me) setBackgroundResource(R.drawable.bg_card_me)
            setContentPadding(Rows.dp(ctx, 10), Rows.dp(ctx, 6), Rows.dp(ctx, 14), Rows.dp(ctx, 11))
        }
        val line = LinearLayout(ctx).apply { gravity = Gravity.CENTER_VERTICAL }
        val rank = LinearLayout.LayoutParams(Rows.dp(ctx, 36), Rows.dp(ctx, 36)).apply { marginEnd = Rows.dp(ctx, 10) }
        fun text(value: String, color: Int?) = TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_TitleMedium)
            text = value
            if (color != null) setTextColor(ctx.getColor(color))
        }
        if (place <= RANKS.size) {
            line.addView(Rows.image(ctx, RANKS[place - 1]).apply { contentDescription = place.toString(); importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES }, rank)
        } else {
            line.addView(text(place.toString(), null).apply { gravity = Gravity.CENTER }, rank)
        }
        line.addView(Rows.avatar(ctx, if (me) MascotView.Hero.BOY else OTHERS[Math.floorMod(userId.hashCode(), OTHERS.size)], 44))
        line.addView(
            text(if (me) getString(R.string.league_you) else name, null).apply {
                maxLines = 1
                ellipsize = android.text.TextUtils.TruncateAt.END
            },
            LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f),
        )
        line.addView(text(getString(R.string.league_xp, xp), R.color.value_text))
        card.addView(line)
        b.rows.addView(card)
    }

    private fun addTask(title: String, value: Int, target: Int, mark: String?) =
        b.rows.addView(Rows.achievement(requireContext(), null, title, value, target, mark))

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

    private companion object {
        val SHIELDS = mapOf(
            "bronze" to R.drawable.league_bronze,
            "silver" to R.drawable.league_silver,
            "gold" to R.drawable.league_gold,
            "sapphire" to R.drawable.league_sapphire,
            "ruby" to R.drawable.league_ruby,
            "emerald" to R.drawable.league_emerald,
            "amethyst" to R.drawable.league_amethyst,
            "pearl" to R.drawable.league_pearl,
            "obsidian" to R.drawable.league_obsidian,
            "diamond" to R.drawable.league_diamond,
        )
        val RANKS = listOf(R.drawable.rank_1, R.drawable.rank_2, R.drawable.rank_3)
        val OTHERS = MascotView.Hero.values().filter { it != MascotView.Hero.BOY }
    }
}
