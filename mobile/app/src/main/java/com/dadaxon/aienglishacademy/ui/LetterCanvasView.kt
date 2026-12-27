package com.dadaxon.aienglishacademy.ui

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.view.MotionEvent
import android.view.View

/**
 * Harfni barmoq bilan yozib ko'rish (veb `LetterCanvas.tsx`). Yozuv
 * tekshirilmaydi, ball bermaydi va saqlanmaydi: baholanadigan qism —
 * pastdagi variantlardan tanlash.
 */
@SuppressLint("ViewConstructor")
class LetterCanvasView(ctx: Context, private val letter: String) : View(ctx) {

    private val strokes = Path()
    private val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = Rows.dp(ctx, 7).toFloat()
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
        color = Rows.themeColor(ctx, com.google.android.material.R.attr.colorPrimary)
    }
    private val guide = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textAlign = Paint.Align.CENTER
        color = Rows.themeColor(ctx, com.google.android.material.R.attr.colorOnSurface)
        alpha = 40
    }

    init {
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
    }

    fun clear() {
        strokes.reset()
        invalidate()
    }

    override fun onMeasure(widthSpec: Int, heightSpec: Int) {
        val side = minOf(MeasureSpec.getSize(widthSpec), Rows.dp(context, 224))
        setMeasuredDimension(side, side)
    }

    override fun onDraw(canvas: Canvas) {
        guide.textSize = height * 0.7f
        canvas.drawText(letter, width / 2f, height / 2f - (guide.ascent() + guide.descent()) / 2f, guide)
        canvas.drawPath(strokes, ink)
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                // Chizayotganda sahifa surilib ketmasin.
                parent.requestDisallowInterceptTouchEvent(true)
                strokes.moveTo(e.x, e.y)
                strokes.lineTo(e.x + 0.1f, e.y)
            }
            MotionEvent.ACTION_MOVE -> strokes.lineTo(e.x, e.y)
        }
        invalidate()
        return true
    }
}
