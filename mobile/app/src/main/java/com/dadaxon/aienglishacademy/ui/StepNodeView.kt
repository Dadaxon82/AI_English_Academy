package com.dadaxon.aienglishacademy.ui

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.CornerPathEffect
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.drawable.Drawable
import android.view.View
import com.dadaxon.aienglishacademy.R
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * Yo'ldagi bitta qadam: sakkiz qirrali girih yulduzi shaklidagi «baland» tugma.
 * Oltin — bajarilgan, feruza — ochiq, kulrang — hali yopiq.
 */
@SuppressLint("ViewConstructor")
class StepNodeView(ctx: Context, state: State, icon: Int, private val ring: Float?) : View(ctx) {

    enum class State { DONE, OPEN, LOCKED }

    private val face = ctx.getColor(
        when (state) { State.DONE -> R.color.gold; State.OPEN -> R.color.node; State.LOCKED -> R.color.locked },
    )
    private val edge = ctx.getColor(
        when (state) { State.DONE -> R.color.gold_edge; State.OPEN -> R.color.node_edge; State.LOCKED -> R.color.locked_edge },
    )
    private val drawable: Drawable = requireNotNull(ctx.getDrawable(icon)).mutate().apply {
        setTint(
            ctx.getColor(
                when (state) { State.DONE -> R.color.gold_icon; State.OPEN -> R.color.white; State.LOCKED -> R.color.locked_icon },
            ),
        )
    }
    private val u = resources.displayMetrics.density
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { pathEffect = CornerPathEffect(8 * u) }
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val outer = star(36 * u)
    private val inner = star(27 * u)

    init {
        isFocusable = true
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
        setMeasuredDimension((92 * u).toInt(), (96 * u).toInt())

    override fun drawableStateChanged() {
        super.drawableStateChanged()
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        val depth = 7 * u
        val cx = width / 2f
        val cy = 45 * u
        if (ring != null) {
            val box = RectF(cx - 43 * u, cy + depth / 2 - 43 * u, cx + 43 * u, cy + depth / 2 + 43 * u)
            line.strokeWidth = 5 * u
            line.color = context.getColor(R.color.line)
            canvas.drawArc(box, 0f, 360f, false, line)
            line.color = context.getColor(R.color.gold)
            if (ring > 0f) canvas.drawArc(box, -90f, 360f * ring, false, line)
        }
        val down = if (isPressed) depth else 0f
        canvas.save()
        canvas.translate(cx, cy + depth)
        fill.color = edge
        canvas.drawPath(outer, fill)
        canvas.translate(0f, down - depth)
        fill.color = face
        canvas.drawPath(outer, fill)
        line.strokeWidth = 1.5f * u
        line.color = edge
        line.alpha = 90
        canvas.drawPath(inner, line)
        val half = (15 * u).toInt()
        drawable.setBounds(-half, -half, half, half)
        drawable.draw(canvas)
        canvas.restore()
    }

    private fun star(r: Float) = Path().apply {
        for (i in 0 until 16) {
            val a = PI * i / 8 - PI / 2
            val d = if (i % 2 == 0) r else r * 0.84f
            val x = (d * cos(a)).toFloat()
            val y = (d * sin(a)).toFloat()
            if (i == 0) moveTo(x, y) else lineTo(x, y)
        }
        close()
    }
}
