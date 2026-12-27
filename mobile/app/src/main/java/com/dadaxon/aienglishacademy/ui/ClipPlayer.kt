package com.dadaxon.aienglishacademy.ui

import android.content.Context
import android.media.MediaPlayer
import android.media.PlaybackParams

/**
 * Harf darsi audiosi: tinglash, pauza, davom ettirish va sekin tezlik.
 *
 * MANBA: veb `src/lib/clipPlayer.ts`. Yozuvlar APK ichida, internet kerak emas.
 * Ochilmagan yozuv jim qolmaydi: holati [Status.ERROR] bo'ladi, ekran buni
 * aytadi va savolni baholamaydi.
 */
class ClipPlayer(
    private val ctx: Context,
    /** Yozuv ID si → `assets/` dagi yo'l. */
    private val pathOf: (String) -> String?,
    private val onChange: () -> Unit,
    /** Yozuv OXIRIGACHA eshitildi. */
    private val onHeard: (String) -> Unit,
) {
    enum class Status { IDLE, PLAYING, PAUSED, ERROR }

    private var player: MediaPlayer? = null
    private var current: String? = null
    private var status = Status.IDLE

    var slow = false
        set(on) {
            field = on
            // Pauzada tezlik berilsa MediaPlayer o'zi o'ynay boshlaydi — keyingi bosishda beriladi.
            if (status == Status.PLAYING) player?.let(::applySpeed)
            onChange()
        }

    /** Oxirgi bosilgan yozuv ochilmadi. */
    val failed: Boolean get() = status == Status.ERROR

    fun statusOf(id: String): Status = if (id == current) status else Status.IDLE

    fun toggle(id: String) {
        val mp = player
        when {
            mp == null || id != current -> open(id)
            status == Status.PLAYING -> {
                mp.pause()
                change(Status.PAUSED)
            }
            status == Status.PAUSED -> play(mp)
            else -> open(id)
        }
    }

    /** Ovozni to'xtatib turish (ekran yopilganda). */
    fun pause() {
        if (status == Status.PLAYING) current?.let(::toggle)
    }

    /** Keyingi qadamga o'tilganda ovoz to'xtaydi. */
    fun stop() {
        release()
        current = null
        change(Status.IDLE)
    }

    fun release() {
        player?.let { runCatching { it.release() } }
        player = null
    }

    private fun open(id: String) {
        release()
        current = id
        val mp = MediaPlayer()
        player = mp
        mp.setOnCompletionListener {
            onHeard(id)
            change(Status.IDLE)
        }
        mp.setOnErrorListener { _, _, _ ->
            fail()
            true
        }
        try {
            ctx.assets.openFd(requireNotNull(pathOf(id))).use { mp.setDataSource(it.fileDescriptor, it.startOffset, it.length) }
            mp.prepare()
            play(mp)
        } catch (err: Exception) {
            fail()
        }
    }

    private fun play(mp: MediaPlayer) {
        mp.start()
        applySpeed(mp)
        change(Status.PLAYING)
    }

    /** Tezlikni qo'llamaydigan qurilmada yozuv oddiy tezlikda eshitiladi. */
    private fun applySpeed(mp: MediaPlayer) {
        runCatching { mp.playbackParams = PlaybackParams().setPitch(1f).setSpeed(if (slow) SLOW_RATE else 1f) }
    }

    private fun fail() {
        release()
        change(Status.ERROR)
    }

    private fun change(next: Status) {
        status = next
        onChange()
    }

    companion object {
        const val SLOW_RATE = 0.7f
    }
}
