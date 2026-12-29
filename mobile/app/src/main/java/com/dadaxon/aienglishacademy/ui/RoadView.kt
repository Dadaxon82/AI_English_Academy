package com.dadaxon.aienglishacademy.ui

import android.content.Context
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.view.View
import com.dadaxon.aienglishacademy.R
import kotlin.math.PI
import kotlin.math.sin

/** Yöl manzarasi: `scene` rasmi (kunduzgi va tungi) pastga qarab uzluksiz takrorlanadi. */
class RoadView(ctx: Context) : View(ctx) {

    private val tile = BitmapFactory.decodeResource(
        resources, R.drawable.scene, BitmapFactory.Options().apply { inScaled = false },
    )
    private val paint = Paint(Paint.FILTER_BITMAP_FLAG)

    override fun onDraw(canvas: Canvas) {
        val h = width * TILE / WIDTH
        var y = (TOP - TILE) * width / WIDTH
        while (y < height) {
            canvas.drawBitmap(tile, null, RectF(0f, y, width.toFloat(), y + h), paint)
            y += h
        }
    }

    companion object {
        /** Rasm birliklari: eni 360, takror bo'yi 1040, qadamlar orasi 104, birinçi qadam banner ostida. */
        const val WIDTH = 360f
        const val TILE = 1040f
        const val STEP = 104f
        const val TOP = 180f

        /** Yöl markazi (rasmdagi egri çiziq bilan bir xil formula). */
        fun roadX(slot: Int): Float = 180f + 80f * sin(2 * PI * slot * STEP / 520).toFloat()
        fun roadY(slot: Int): Float = TOP + slot * STEP
    }
}
