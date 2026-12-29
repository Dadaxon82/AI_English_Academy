package com.dadaxon.aienglishacademy.ui

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.drawable.Drawable
import android.view.View
import com.dadaxon.aienglishacademy.R

/**
 * Yöldagi bitta qadam: girih yulduzi şaklidagi nişon. Oltin — bajarilgan yoki
 * joriy (atrofida nur), kumuş — keyingi qadam. Kun testi — sandiq.
 */
@SuppressLint("ViewConstructor")
class StepNodeView(ctx: Context, private val state: State, icon: Int, private val current: Boolean, private val chest: Boolean) : View(ctx) {

    enum class State { DONE, OPEN, LOCKED }

    private val gold = state == State.DONE || current
    private val face = image(if (chest) R.drawable.chest else if (gold) R.drawable.badge_gold else R.drawable.badge_silver)
    private val glow = if (current) image(R.drawable.badge_glow) else null
    private val sign = if (chest && state != State.DONE) null else image(icon)
    private val coloured = icon == R.drawable.c_book

    init {
        isFocusable = true
        if (state == State.LOCKED) {
            alpha = 0.7f
            if (chest) face.colorFilter = ColorMatrixColorFilter(ColorMatrix().apply { setSaturation(0f) })
        }
    }

    private fun image(id: Int): Drawable = requireNotNull(context.getDrawable(id)).mutate()

    override fun drawableStateChanged() {
        super.drawableStateChanged()
        invalidate()
    }

    /** Ölçam: kvadrat, 96 birlik; nur 136 birlik böladi va çetga çiqadi (ota `clipChildren=false`). */
    override fun onDraw(canvas: Canvas) {
        val u = width / 96f
        val cx = width / 2f
        val cy = 46 * u
        fun Drawable.at(x: Float, y: Float, half: Float) {
            setBounds((x - half).toInt(), (y - half).toInt(), (x + half).toInt(), (y + half).toInt())
            draw(canvas)
        }
        glow?.at(cx, cy, 68 * u)
        canvas.save()
        if (isPressed) canvas.translate(0f, 4 * u)
        face.at(cx, height / 2f, 48 * u)
        sign?.let { s ->
            if (chest) {
                s.setTintList(null)
                s.at(width - 20 * u, height - 26 * u, 14 * u)
            } else if (coloured) {
                s.at(cx, cy, 19 * u)
            } else {
                // Belgi atrofida töq hoşiya: oltin yuzada oq belgi aniq körinsin
                if (gold) {
                    s.setTint(context.getColor(R.color.gold_icon))
                    val o = 1.7f * u
                    for ((dx, dy) in RING) s.at(cx + dx * o, cy + dy * o, 16 * u)
                }
                s.setTint(context.getColor(if (gold) R.color.white else R.color.silver_icon))
                s.at(cx, cy, 16 * u)
            }
        }
        canvas.restore()
    }

    private companion object {
        val RING = listOf(-1f to 0f, 1f to 0f, 0f to -1f, 0f to 1f, -.7f to -.7f, .7f to -.7f, -.7f to .7f, .7f to .7f)
    }
}
