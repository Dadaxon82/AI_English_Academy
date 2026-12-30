package com.dadaxon.aienglishacademy.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.util.AttributeSet
import android.view.View
import com.dadaxon.aienglishacademy.R
import com.dadaxon.aienglishacademy.data.Levels
import com.dadaxon.aienglishacademy.data.Skills

/**
 * Qahramon: asosiy bolakay va yordamçi qahramonlar (`Hero`). Bolakayning rasmi
 * kayfiyatga qarab almaşadi, holat matni ekran öquvçisiga ham aytiladi.
 *
 * XOTIRA: bitmap körinadigan ölçamga mos `inSampleSize` bilan bir marta dekodlanadi.
 */
class MascotView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0,
) : View(context, attrs, defStyleAttr) {

    /** Qahramonlar. Munira, Bahrom, Kamron va Malikaning quvongan va tuşuntirayotgan holati ham bor. */
    enum class Hero(val image: Int, val happy: Int = image, val fix: Int = image) {
        BOY(R.drawable.hero_boy),
        LOLA(R.drawable.hero_lola),
        TEACHER(R.drawable.hero_teacher),
        TRAVELER(R.drawable.hero_traveler),
        BOBO(R.drawable.hero_bobo),
        QOPLON(R.drawable.hero_qoplon),
        MUNIRA(R.drawable.hero_munira_neutral, R.drawable.hero_munira_happy, R.drawable.hero_munira_fix),
        BAHROM(R.drawable.hero_bahrom_neutral, R.drawable.hero_bahrom_happy, R.drawable.hero_bahrom_fix),
        KAMRON(R.drawable.hero_kamron_neutral, R.drawable.hero_kamron_happy, R.drawable.hero_kamron_fix),
        MALIKA(R.drawable.hero_malika_neutral, R.drawable.hero_malika_happy, R.drawable.hero_malika_fix),
    }

    private var hero = Hero.BOY

    /** Yordamçi qahramon — bezak: ekran öquvçisi uni ötkazib yuboradi. */
    fun setHero(h: Hero) {
        hero = h
        importantForAccessibility = if (h == Hero.BOY) IMPORTANT_FOR_ACCESSIBILITY_AUTO else IMPORTANT_FOR_ACCESSIBILITY_NO
        invalidate()
    }

    private fun image(): Int = if (hero != Hero.BOY) when (mood) {
        Mood.NEUTRAL -> hero.image
        Mood.SAD -> hero.fix
        else -> hero.happy
    } else when (mood) {
        Mood.NEUTRAL -> R.drawable.hero_boy
        Mood.HAPPY -> R.drawable.hero_boy_wave
        Mood.SAD -> R.drawable.hero_boy_sad
        Mood.CHEER -> R.drawable.hero_boy_cheer
    }

    enum class Mood { NEUTRAL, HAPPY, SAD, CHEER }

    private var mood = Mood.NEUTRAL

    private val imgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        isFilterBitmap = true
        isDither = true
    }

    /** Dekodlangan bitmap va u qaysi px chegarasi bilan olingani. */
    private var bmp: Bitmap? = null
    private var bmpForMaxPx: Int = -1
    private var bmpRes = 0

    init {
        // `setMood` birinchi chaqiruvda NEUTRAL bo'lsa darrov qaytadi —
        // shuning uchun matn shu yerda ham beriladi (yoksa qahramon
        // ekran o'quvchisi ko'ziga ko'rinmas).
        applyDescription()
    }

    fun setMood(m: Mood) {
        if (mood == m) return
        mood = m
        applyDescription()
        invalidate()
    }

    fun getMood(): Mood = mood

    /**
     * Qahramon — bezak EMAS, holatni bildiradi, shuning uchun ekran o'quvchisi (TalkBack) uchun matn beriladi.
     *
     * Sabab (o'lchangan): dialoglardagi `MascotView` `MascotDialog.header`da
     * kod orqali yaratiladi va `contentDescription` berilmagani uchun
     * `uiautomator` dumpida umumin ko'rinmasdi — qahramon "bor"ligini
     * text asosida tekshirib bo'lmardi.
     */
    private fun applyDescription() {
        contentDescription = context.getString(R.string.mascot_alt) +
            " — " +
            context.getString(
                when (mood) {
                    Mood.HAPPY -> R.string.mascot_mood_happy
                    Mood.SAD -> R.string.mascot_mood_sad
                    Mood.CHEER -> R.string.mascot_mood_cheer
                    Mood.NEUTRAL -> R.string.mascot_mood_neutral
                },
            )
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val wanted = resources.getDimensionPixelSize(R.dimen.mascot_md)
        val w = resolveSize(wanted, widthMeasureSpec)
        val h = resolveSize(wanted, heightMeasureSpec)
        setMeasuredDimension(w, h)
    }

    /** Bitmapni kerakli chegaragacha kichraytirib dekodlash (RAM cheklovi). */
    private fun loadBitmap(maxPx: Int): Bitmap? {
        val res = image()
        if (bmp != null && bmpRes == res && bmpForMaxPx >= maxPx) return bmp
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeResource(resources, res, bounds)
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
        var sample = 1
        while (bounds.outWidth / (sample * 2) >= maxPx || bounds.outHeight / (sample * 2) >= maxPx) sample *= 2
        val opts = BitmapFactory.Options().apply {
            inSampleSize = sample
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        val made = try {
            BitmapFactory.decodeResource(resources, res, opts)
        } catch (err: OutOfMemoryError) {
            null
        }
        bmp?.takeIf { it !== made && !it.isRecycled }?.recycle()
        bmp = made
        bmpForMaxPx = maxPx
        bmpRes = res
        return made
    }

    override fun onDraw(canvas: Canvas) {
        val w = width.toFloat()
        val h = height.toFloat()
        if (w <= 0f || h <= 0f) return
        val b = loadBitmap(Math.max(w, h).toInt().coerceAtLeast(24)) ?: run {
            // Rasm yo'q bo'lsa ham qahramon "bor" ko'rinadi: ko'z/og'iz belgisi.
            drawFallbackFace(canvas, w / 2, h / 2, Math.min(w, h))
            return
        }
        val scale = Math.min(w / b.width, h / b.height)
        val dw = b.width * scale
        val dh = b.height * scale
        canvas.drawBitmap(b, null, RectF((w - dw) / 2, h - dh, (w + dw) / 2, h), imgPaint)
    }

    /** Bitmap o'rniga oddiy yuz — hech qachon "bo'sh kvadrat" bo'lmasligi uchun. */
    private fun drawFallbackFace(canvas: Canvas, cx: Float, cy: Float, side: Float) {
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF1D4ED8.toInt() }
        val r = side * 0.06f
        canvas.drawCircle(cx - side * 0.16f, cy - side * 0.08f, r, p)
        canvas.drawCircle(cx + side * 0.16f, cy - side * 0.08f, r, p)
        val smile = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = side * 0.04f
            color = if (mood == Mood.SAD) 0xFFDC2626.toInt() else 0xFF1D4ED8.toInt()
        }
        val arc = RectF(cx - side * 0.22f, cy - side * 0.05f, cx + side * 0.22f, cy + side * 0.28f)
        // Kulgi — pastki yoy (20°..160°), g'amgin — yuqori yoy (200°..340°).
        val start = if (mood == Mood.SAD) 200f else 20f
        canvas.drawArc(arc, start, 140f, false, smile)
    }

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        // Xotira tejalishi: view o'chsa bitmap bo'shatiladi (kichik, qayta
        // dekodlash arzon — `inSampleSize` bilan).
        bmp?.takeIf { !it.isRecycled }?.recycle()
        bmp = null
        bmpForMaxPx = -1
    }

    companion object {
        fun moodFromCorrect(correct: Boolean, partial: Double = if (correct) 1.0 else 0.0): Mood = when {
            correct && partial >= 0.999 -> Mood.CHEER
            correct -> Mood.HAPPY
            partial > 0.0 -> Mood.NEUTRAL
            else -> Mood.SAD
        }

        /** Savol yonidagi qahramon: könikma va darajaga mos (veb `src/lib/art.ts::heroFor`). */
        fun heroFor(skill: String, level: String): Hero {
            val grown = level in listOf(Levels.B1, Levels.B2, Levels.C1)
            return when (skill) {
                Skills.GRAMMAR -> Hero.TEACHER
                Skills.VOCABULARY -> Hero.BAHROM
                Skills.LISTENING -> Hero.KAMRON
                Skills.SPEAKING -> if (grown) Hero.MALIKA else Hero.LOLA
                else -> if (grown) Hero.MALIKA else Hero.MUNIRA
            }
        }

        val COLOR_NEUTRAL = Color.parseColor("#60A5FA")
    }
}
