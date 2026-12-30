package com.dadaxon.aienglishacademy.ui

import android.content.Context
import android.content.SharedPreferences

/** QURILMA sozlamalari (hisobga sinxronlanmaydi) — veb `src/lib/prefs.ts` bilan bir xil. */
object DevicePrefs {
    private const val IMMERSION = "aea-immersion"
    private const val SOUND = "aea-sound"
    private const val SLOW = "aea-slow"
    private const val CAPTIONS = "aea-captions"
    private const val TEXT = "aea-text"

    /** Oddiy, katta va juda katta matn. */
    val TEXT_SCALES = listOf(1f, 1.125f, 1.25f)

    private fun prefs(ctx: Context): SharedPreferences = ctx.getSharedPreferences("aea-device", Context.MODE_PRIVATE)
    private fun set(ctx: Context, key: String, on: Boolean) = prefs(ctx).edit().putBoolean(key, on).apply()

    /** O'zbekcha tarjima yashirin, «Tarjimani ko'rsatish» bilan ochiladi. */
    fun immersion(ctx: Context): Boolean = prefs(ctx).getBoolean(IMMERSION, false)
    fun setImmersion(ctx: Context, on: Boolean) = set(ctx, IMMERSION, on)

    /** To'g'ri va xato javob tovushi (animatsiyadan alohida). */
    fun sound(ctx: Context): Boolean = prefs(ctx).getBoolean(SOUND, true)
    fun setSound(ctx: Context, on: Boolean) = set(ctx, SOUND, on)

    /** Dars yozuvi va nutq sintezi sekin boshlanadi. */
    fun slow(ctx: Context): Boolean = prefs(ctx).getBoolean(SLOW, false)
    fun setSlow(ctx: Context, on: Boolean) = set(ctx, SLOW, on)

    /** Nutq sintezi tezligi (veb `speech.ts`: sekinida 0.7). */
    fun speechRate(ctx: Context): Float = if (slow(ctx)) ClipPlayer.SLOW_RATE else 1f

    /** Suhbat matni birinchi tinglashdan oldin ham ochiq. */
    fun captions(ctx: Context): Boolean = prefs(ctx).getBoolean(CAPTIONS, false)
    fun setCaptions(ctx: Context, on: Boolean) = set(ctx, CAPTIONS, on)

    fun textScale(ctx: Context): Float = prefs(ctx).getFloat(TEXT, 1f)

    /** `commit`: ekran shu zahoti qayta ochiladi va yangi o'lchamni o'qiydi. */
    fun setTextScale(ctx: Context, scale: Float) {
        prefs(ctx).edit().putFloat(TEXT, scale).commit()
    }
}
