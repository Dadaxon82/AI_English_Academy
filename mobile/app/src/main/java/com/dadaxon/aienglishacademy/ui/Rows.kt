package com.dadaxon.aienglishacademy.ui

import android.content.Context
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.widget.NestedScrollView
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.data.Skills
import com.dadaxon.aienglishacademy.domain.ActivityDay
import com.google.android.material.button.MaterialButton
import com.google.android.material.card.MaterialCardView
import com.google.android.material.progressindicator.LinearProgressIndicator

/**
 * Ekranlarda takrorlanadigan qatorlar (kartalar, sarlavhalar, statistika
 * plitkalari, ko'nikma chiziqlari, hafta diagrammasi).
 *
 * Nima uchun XML emas: 14 ekranning aksariyati BIR XIL ro'yxat qatorlarini
 * kontentdan dinamik yasaydi (kunlar, mavzular, matnlar, xatolar). Qatorlar
 * shu joyda yig'ilsa — layout id'lari chalkashmaydi va har ekranda bir xil
 * vizual til (radius 16dp, oraliq 8/12dp) saqlanadi.
 */
object Rows {

    /**
     * Baho ishonchining past chegarasi — bundan pastida foiz ko'rsatilmaydi
     * (veb: `Progress.tsx` noaniq baholarni son sizi beradi; bizda ham
     * `progress_evidence_hint` shu qoidani aytadi).
     */
    const val CONFIDENCE_FLOOR = 0.5

    /** Shu kenglikdan (dp) boshlab to'rtta plitka bir qatorga sig'adi. */
    private const val WIDE_SCREEN_DP = 600

    fun clear(host: ViewGroup) = host.removeAllViews()

    /** Kontent yo'qligini halol ko'rsatuvchi matn. */
    fun empty(ctx: Context, text: CharSequence): TextView =
        TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Small)
            this.text = text
            setPadding(0, dp(ctx, 8), 0, dp(ctx, 8))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            )
        }

    fun title(ctx: Context, text: CharSequence): TextView =
        TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Title)
            this.text = text
        }

    fun sectionTitle(ctx: Context, text: CharSequence): TextView =
        TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Section)
            this.text = text
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(ctx, 16) }
        }

    fun body(ctx: Context, text: CharSequence): TextView =
        TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Body)
            this.text = text
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(ctx, 8) }
        }

    fun small(ctx: Context, text: CharSequence): TextView =
        TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Small)
            this.text = text
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(ctx, 4) }
        }

    /** Xizmatkor (outlined) karta — ro'yxat qatori uchun asos. */
    fun card(ctx: Context): MaterialCardView = MaterialCardView(ctx).apply {
        radius = ctx.resources.getDimension(R.dimen.card_radius)
        cardElevation = 0f
        strokeWidth = 0
        setBackgroundResource(R.drawable.bg_card)
        // `setPadding` CardView'da ishlamaydi: matn karta chetiga yopishib qolardi.
        setContentPadding(dp(ctx, 16), dp(ctx, 12), dp(ctx, 16), dp(ctx, 17))
        layoutParams = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,
        ).apply { topMargin = dp(ctx, 8) }
    }

    /** Sarlavh + izoh + (ixtiyoriy) o'ng belgi bilan qator-karta. */
    fun row(
        ctx: Context,
        main: CharSequence,
        sub: CharSequence? = null,
        trailing: CharSequence? = null,
        enabled: Boolean = true,
        /** Chapdagi belgi: (drawable, fon rangi); rang 0 — belgi özi rangli, fonsiz çiziladi. */
        icon: Pair<Int, Int>? = null,
        onClick: (() -> Unit)? = null,
    ): MaterialCardView {
        val c = card(ctx)
        if (onClick != null && enabled) {
            // Bosiladigan qator tugma kabi «baland»: pastki qirrasi bor.
            c.setBackgroundResource(R.drawable.bg_tile)
            c.setContentPadding(dp(ctx, 16), dp(ctx, 14), dp(ctx, 16), dp(ctx, 18))
        }
        c.isEnabled = enabled
        c.isClickable = onClick != null && enabled
        c.alpha = if (enabled) 1f else 0.55f

        val box = LinearLayout(ctx).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            )
        }
        if (icon != null) box.addView(iconTile(ctx, icon.first, icon.second))
        val texts = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        texts.addView(TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Body)
            text = main
            setTypeface(typeface, Typeface.BOLD)
        })
        if (sub != null) texts.addView(small(ctx, sub))
        box.addView(texts)
        if (trailing != null) box.addView(TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Small)
            text = trailing
            setTypeface(typeface, Typeface.BOLD)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { marginStart = dp(ctx, 8) }
        })
        c.addView(box)
        onClick?.let { fn ->
            c.setOnClickListener { fn() }
            c.contentDescription = main
        }
        return c
    }

    /** Rangli kvadrat ichida oq belgi. */
    private fun iconTile(ctx: Context, icon: Int, color: Int): View = android.widget.ImageView(ctx).apply {
        setImageResource(icon)
        layoutParams = LinearLayout.LayoutParams(dp(ctx, 44), dp(ctx, 44)).apply { marginEnd = dp(ctx, 14) }
        if (color == 0) return@apply
        imageTintList = android.content.res.ColorStateList.valueOf(ctx.getColor(R.color.white))
        background = GradientDrawable().apply {
            cornerRadius = dp(ctx, 12).toFloat()
            setColor(ctx.getColor(color))
        }
        val pad = dp(ctx, 10)
        setPadding(pad, pad, pad, pad)
    }

    /** Statistika plitkasi: katta son + nom + (ixtiyoriy) izoh. */
    fun statTile(ctx: Context, value: CharSequence, label: CharSequence, hint: CharSequence? = null, icon: Int? = null): MaterialCardView {
        val c = card(ctx).apply { setContentPadding(dp(ctx, 12), dp(ctx, 8), dp(ctx, 10), dp(ctx, 13)) }
        val box = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
        box.addView(TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Number)
            if (icon != null) textSize = 19f // belgi yonida «Marvarid» ham siğsin
            text = value
        })
        box.addView(TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Small)
            text = label
            setTypeface(typeface, Typeface.BOLD)
        })
        if (hint != null) box.addView(small(ctx, hint))
        if (icon == null) {
            c.addView(box)
            return c
        }
        c.addView(
            LinearLayout(ctx).apply {
                gravity = Gravity.CENTER_VERTICAL
                addView(image(ctx, icon), LinearLayout.LayoutParams(dp(ctx, 30), dp(ctx, 30)).apply { marginEnd = dp(ctx, 10) })
                addView(box)
            },
        )
        return c
    }

    /** Bezak rasm: ekran öquvçisi ötkazib yuboradi. */
    fun image(ctx: Context, id: Int): ImageView = ImageView(ctx).apply {
        setImageResource(id)
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
    }

    /** Qahramonning boşi va yelkasi dumaloq ichida (liga jadvali). */
    fun avatar(ctx: Context, hero: MascotView.Hero, side: Int): View = FrameLayout(ctx).apply {
        setBackgroundResource(R.drawable.bg_avatar)
        clipToOutline = true
        addView(MascotView(ctx).apply { setHero(hero); importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }, FrameLayout.LayoutParams(dp(ctx, side), dp(ctx, side * 2)).apply { topMargin = -dp(ctx, side / 8) })
        layoutParams = LinearLayout.LayoutParams(dp(ctx, side), dp(ctx, side)).apply { marginEnd = dp(ctx, 12) }
    }

    /** Yutuq yoki topşiriq: medal, nomi, haqiqiy soni va çiziği. */
    fun achievement(ctx: Context, medal: Int?, title: String, value: Int, target: Int, mark: String?, earned: Boolean = true): View {
        val card = card(ctx)
        val box = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
        box.addView(TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_TitleMedium)
            text = title
        })
        box.addView(small(ctx, "$value / $target" + if (mark != null) " · $mark" else ""))
        box.addView(
            LinearProgressIndicator(ctx).apply {
                trackThickness = dp(ctx, 12)
                setProgressCompat(if (target <= 0) 100 else (100L * value / target).toInt().coerceIn(0, 100), false)
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                    topMargin = dp(ctx, 8)
                }
            },
        )
        val line = LinearLayout(ctx).apply { gravity = Gravity.CENTER_VERTICAL }
        if (medal != null) line.addView(image(ctx, medal).apply { alpha = if (earned) 1f else 0.4f }, LinearLayout.LayoutParams(dp(ctx, 54), dp(ctx, 60)).apply { marginEnd = dp(ctx, 12) })
        line.addView(box, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        card.addView(line)
        return card
    }

    /** Yutuq kartasi: hali olinmagan bölsa medal xira. */
    fun achievement(ctx: Context, a: com.dadaxon.aienglishacademy.domain.GameLogic.AchievementView): View = achievement(
        ctx,
        if (a.spec.metric == "words_learned") R.drawable.medal_silver else R.drawable.medal_gold,
        a.spec.titleUz + if (a.level > 0) " · " + ctx.getString(R.string.league_achievement_level, a.level) else "",
        a.value, a.nextTarget ?: a.value, if (a.nextTarget == null) ctx.getString(R.string.league_achievement_max) else null,
        a.level > 0,
    )

    /** Karta içidagi qahramon: beligaça körinadi, pasti karta çegarasida kesiladi (`seen` — körinadigan balandlik). */
    fun peeking(ctx: Context, h: MascotView.Hero, width: Int, top: Int, seen: Int): View = MascotView(ctx).apply {
        setHero(h)
        if (h == MascotView.Hero.BOY) setMood(MascotView.Mood.HAPPY)
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        val height = width * 9 / 5
        layoutParams = FrameLayout.LayoutParams(dp(ctx, width), dp(ctx, height), Gravity.TOP or Gravity.END).apply {
            topMargin = dp(ctx, top)
            marginEnd = dp(ctx, 6)
            bottomMargin = dp(ctx, seen - height)
        }
    }

    /**
     * Plitkalarni bir qatorga teng bo'lib joylash (Dashboard statistikasi). Telefonda
     * to'rtta plitka ikki qatorga bo'linadi: bir qatorda «74/200» ham o'rtasidan uzilib qolardi.
     */
    fun statRow(ctx: Context, vararg tiles: View): LinearLayout = LinearLayout(ctx).apply {
        layoutParams = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,
        )
        if (tiles.size == 4 && resources.configuration.screenWidthDp < WIDE_SCREEN_DP) {
            orientation = LinearLayout.VERTICAL
            addView(statRow(ctx, tiles[0], tiles[1]))
            addView(statRow(ctx, tiles[2], tiles[3]))
            return@apply
        }
        orientation = LinearLayout.HORIZONTAL
        (layoutParams as LinearLayout.LayoutParams).topMargin = dp(ctx, 8)
        for (t in tiles) {
            // Bo'yi qatordagi eng baland plitkaga tenglashadi.
            t.layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f).apply {
                marginStart = dp(ctx, 4)
                marginEnd = dp(ctx, 4)
            }
            addView(t)
        }
    }

    /** Ko'nikma balansi: nom + baho + dalil/ishonch + chiziq. */
    fun skillBar(ctx: Context, skill: String, scorePercent: Int, evidenceCount: Int, confidence: Double): LinearLayout {
        val box = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(ctx, 10) }
        }
        val unsure = confidence < CONFIDENCE_FLOOR
        val conf = if (unsure) {
            ctx.getString(R.string.dash_confidence_low) + " " + ctx.getString(R.string.dash_confidence_note)
        } else {
            ctx.getString(R.string.dash_confidence_high, (confidence * 100).toInt())
        }
        box.addView(TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Body)
            // `%s` + `%d` — ALOHIDA satr (`skillbar_row`): `skillbar_percent`
            // faqat son uchun, nom bilan chaqirsak format xatosi chiqadi.
            text = if (unsure) {
                ctx.getString(R.string.skillbar_row_unsure, skillName(ctx, skill))
            } else {
                ctx.getString(R.string.skillbar_row, skillName(ctx, skill), scorePercent)
            }
        })
        box.addView(
            small(
                ctx,
                ctx.getString(R.string.progress_evidence_count, evidenceCount) + " · " + conf,
            ),
        )
        box.addView(LinearProgressIndicator(ctx).apply {
            setProgressCompat(scorePercent.coerceIn(0, 100), true)
            trackThickness = dp(ctx, 12)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(ctx, 4) }
        })
        return box
    }

    fun skillName(ctx: Context, skill: String): String = ctx.getString(
        when (skill) {
            Skills.VOCABULARY -> R.string.skill_vocabulary
            Skills.GRAMMAR -> R.string.skill_grammar
            Skills.READING -> R.string.skill_reading
            Skills.LISTENING -> R.string.skill_listening
            Skills.WRITING -> R.string.skill_writing
            Skills.SPEAKING -> R.string.skill_speaking
            else -> R.string.skill_grammar
        },
    )

    /**
     * Hafta diagrammasi — ustunlar `lastNDays` sekundlariga proportsional.
     * Har ustun ostida daqiqa yozilgan: grafik o'qilmasa ham son yo'qolmaydi.
     */
    fun weekBar(ctx: Context, days: List<ActivityDay>): LinearLayout = bars(ctx, days, wide = false)

    /** 30 kun va butun davr bitta qatorga siğmaydi: maşq qilingan kunlar sanasi bilan, yonga suriladi. */
    fun activityChart(ctx: Context, days: List<ActivityDay>): View {
        val active = days.filter { it.seconds > 0 }
        if (days.size <= 7 || active.isEmpty()) return weekBar(ctx, days.takeLast(7))
        return HorizontalScrollView(ctx).apply {
            addView(bars(ctx, active, wide = true))
            post { fullScroll(View.FOCUS_RIGHT) } // eng yangi kunlar öngda
        }
    }

    private fun bars(ctx: Context, days: List<ActivityDay>, wide: Boolean): LinearLayout {
        val box = LinearLayout(ctx).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.BOTTOM
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(ctx, 8) }
        }
        val maxSec = days.maxOf { it.seconds }.coerceAtLeast(60)
        val labels = intArrayOf(
            R.string.wd_yak, R.string.wd_du, R.string.wd_se, R.string.wd_chor,
            R.string.wd_pay, R.string.wd_jum, R.string.wd_shan,
        )
        val today = com.dadaxon.aienglishacademy.data.todayKey()
        for (d in days) {
            val mins = d.seconds / 60
            val col = LinearLayout(ctx).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER_HORIZONTAL
                layoutParams =
                    if (wide) LinearLayout.LayoutParams(dp(ctx, 52), ViewGroup.LayoutParams.WRAP_CONTENT)
                    else LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }
            val trackH = ctx.resources.getDimensionPixelSize(R.dimen.weekbar_height)
            val h = (trackH * (d.seconds.toFloat() / maxSec.toFloat())).toInt()
            col.addView(View(ctx).apply {
                layoutParams = LinearLayout.LayoutParams(dp(ctx, 14), if (h > 0) h else dp(ctx, 3))
                background = GradientDrawable().apply {
                    cornerRadius = dp(ctx, 3).toFloat()
                    setColor(
                        when {
                            mins == 0 -> ctx.getColor(R.color.line)
                            d.date == today -> ctx.getColor(R.color.teal)
                            else -> ctx.getColor(R.color.gold)
                        },
                    )
                }
            })
            col.addView(TextView(ctx).apply {
                setTextAppearance(R.style.Text_Aea_Small)
                gravity = Gravity.CENTER
                text = if (mins == 0) ctx.getString(R.string.weekbar_none)
                else ctx.getString(R.string.weekbar_minutes, mins)
            })
            col.addView(TextView(ctx).apply {
                setTextAppearance(R.style.Text_Aea_Small)
                gravity = Gravity.CENTER
                text = if (wide) d.date.takeLast(2) + "." + d.date.substring(5, 7) else ctx.getString(labels[dayIndex(d.date)])
                setTypeface(typeface, if (d.date == today) Typeface.BOLD else Typeface.NORMAL)
            })
            box.addView(col)
        }
        return box
    }

    /** `YYYY-MM-DD` → 0..6 (0 = yakshanba — `wd_*` tartibi bilan bir xil). */
    private fun dayIndex(dateKey: String): Int = try {
        java.time.LocalDate.parse(dateKey).dayOfWeek.value % 7
    } catch (err: Exception) {
        0
    }

    fun button(ctx: Context, text: CharSequence, style: Int = com.google.android.material.R.attr.materialButtonOutlinedStyle): MaterialButton =
        MaterialButton(ctx, null, style).apply {
            this.text = text
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(ctx, 8) }
        }

    fun primaryButton(ctx: Context, text: CharSequence): MaterialButton =
        button(ctx, text, com.google.android.material.R.attr.materialButtonStyle)

    /** Oltin tugma — asosiy çaqiriq («Boşlaş»). */
    fun goldButton(ctx: Context, text: CharSequence): MaterialButton = primaryButton(ctx, text).apply {
        setBackgroundResource(R.drawable.bg_btn_gold)
        setTextColor(ctx.getColorStateList(R.color.gold_text))
        isAllCaps = true
    }

    fun dp(ctx: Context, v: Int): Int = (v * ctx.resources.displayMetrics.density).toInt()

    /** Rejalashtirilgan rangni (theme attr) rangga aylantirish. */
    fun themeColor(ctx: Context, attr: Int): Int {
        val tv = TypedValue()
        ctx.theme.resolveAttribute(attr, tv, true)
        return if (tv.resourceId != 0) ctx.getColor(tv.resourceId) else tv.data
    }

    fun ripple(ctx: Context): Drawable? {
        val a = ctx.obtainStyledAttributes(intArrayOf(android.R.attr.selectableItemBackground))
        val d = a.getDrawable(0)
        a.recycle()
        return d
    }

    /** Ichki scroll — uzoq kontentli ekranlar uchun (fragmentlarda XML orqali). */
    fun newScroll(ctx: Context): NestedScrollView = NestedScrollView(ctx)

    /**
     * Joriy bo'lim banneri — veb `src/components/SectionBanner.tsx` ning
     * mobildagi ko'rinishi: "A1.1-BO'LIM · 2-KUN" + kun nomi + "Bo'limlar"
     * tugmasi. MA'LUMOT `domain/currentSectionInfo()`dan — son ixtir EMAS.
     *
     * Juft kunlar binafşa fonda (`alt`): yöl surilganda kun almaşgani körinadi.
     */
    fun sectionBanner(
        ctx: Context,
        info: com.dadaxon.aienglishacademy.domain.CurrentSectionInfo,
        alt: Boolean = false,
        onOpen: () -> Unit,
    ): View {
        val box = LinearLayout(ctx).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(ctx, 16), dp(ctx, 10), dp(ctx, 8), dp(ctx, 15))
            setBackgroundResource(if (alt) R.drawable.bg_banner_alt else R.drawable.bg_banner)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(ctx, 8) }
        }
        val texts = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        texts.addView(TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Small)
            setTypeface(typeface, Typeface.BOLD)
            setTextColor(ctx.getColor(if (alt) R.color.alt_label else R.color.label_text))
            isAllCaps = true
            text = ctx.getString(R.string.sec_banner_current, info.section.label, info.unitNumber)
        })
        texts.addView(TextView(ctx).apply {
            setTextAppearance(R.style.Text_Aea_Section)
            maxLines = 2
            ellipsize = android.text.TextUtils.TruncateAt.END
            text = info.day.titleUz
        })
        box.addView(texts)
        box.addView(
            android.widget.ImageButton(ctx).apply {
                setImageResource(R.drawable.c_book)
                background = ripple(ctx)
                contentDescription = ctx.getString(R.string.nav_sections)
                layoutParams = LinearLayout.LayoutParams(dp(ctx, 48), dp(ctx, 48))
                setOnClickListener { onOpen() }
            },
        )
        return box
    }
}
