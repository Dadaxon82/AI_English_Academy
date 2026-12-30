package com.dadaxon.aienglishacademy

import android.content.Context
import android.content.res.Configuration
import android.os.Bundle
import android.view.View
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AppCompatDelegate
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.navigation.NavController
import androidx.navigation.fragment.NavHostFragment
import com.dadaxon.aienglishacademy.data.THEME_DARK
import com.dadaxon.aienglishacademy.data.THEME_LIGHT
import com.dadaxon.aienglishacademy.data.THEME_SYSTEM
import com.dadaxon.aienglishacademy.domain.GameLogic
import com.dadaxon.aienglishacademy.store.StoreState
import com.dadaxon.aienglishacademy.store.SyncStatus
import com.dadaxon.aienglishacademy.ui.DevicePrefs
import kotlinx.coroutines.launch

/**
 * Yagona faoliyat: yuqori panel + navigatsiya. Barcha ma'lumot `AppStore`
 * orqali keladi — faoliyat hech qanday mantiq o'zi saqlamaydi.
 *
 * Mavzu (yorug'/tungi/tizim) sozlamadan olinadi va `setTheme` EMAS,
 * `AppCompatDelegate` orqali qo'llaniladi — chunki Material3 DayNight
 * tungi ranglar `values-night` dan shu yo'l bilan keladi.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var navController: NavController
    private var exitAt: Long = 0L

    /** "Ikki marta bosib chiqish" callback'i — faqat asosiy ekranlarda yoqiladi. */
    private var exitCallback: OnBackPressedCallback? = null

    /** Matn o'lchami (Sozlamalar): tizimdagi o'lcham ustiga ko'paytiriladi. */
    override fun attachBaseContext(base: Context) {
        val scale = DevicePrefs.textScale(base)
        super.attachBaseContext(
            if (scale == 1f) base
            else base.createConfigurationContext(Configuration().apply { fontScale = base.resources.configuration.fontScale * scale }),
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        // Mavzu kontent yuklanishidan OLDIN qo'yiladi — aks holda bir kadrdan
        // tungi rejim yorug' ko'rinar edi.
        applyTheme(runCatching { container().store.settings().theme }.getOrNull() ?: THEME_SYSTEM)
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val host = supportFragmentManager.findFragmentById(R.id.navHost) as NavHostFragment
        navController = host.navController
        setSupportActionBar(findViewById(R.id.toolbar))
        supportActionBar?.setDisplayShowTitleEnabled(false) // sarlavha ekranning özida, ikki marta yozilmaydi

        val bottom = findViewById<com.google.android.material.bottomnavigation.BottomNavigationView>(R.id.bottomNav)
        bottom.itemIconTintList = null // belgilar rangli rasm
        bottom.isItemActiveIndicatorEnabled = false
        bottom.setOnItemSelectedListener { item ->
            if (item.itemId == navController.currentDestination?.id) return@setOnItemSelectedListener true
            navController.navigate(item.itemId)
            true
        }
        val hud = findViewById<View>(R.id.hud)
        val toolbar = findViewById<View>(R.id.toolbar)
        navController.addOnDestinationChangedListener { _, dest, _ ->
            val top = TOP_LEVEL.contains(dest.id)
            // Kod orqali oçilgan ekranda (masalan «Yölga») ham panel töğri bandni belgilaydi.
            bottom.menu.findItem(dest.id)?.isChecked = true
            bottom.visibility = if (top) View.VISIBLE else View.GONE
            // Profilda örniga keng manzara va statistika bor
            hud.visibility = if (top && dest.id != R.id.progressFragment) View.VISIBLE else View.GONE
            toolbar.visibility = if (top || dest.id in FULL_SCREEN) View.GONE else View.VISIBLE
            // Sarlavha har o'tishda yangilanadi: aks holda oldingi ekran nomi keyingisida
            // turib qolardi. O'z sarlavhasi bor ekran buni keyin ustidan yozadi.
            supportActionBar?.title = dest.label ?: getString(R.string.app_name)
            supportActionBar?.setDisplayHomeAsUpEnabled(true)
            // Auth/onboarding'da orqaga qaytish YO'Q (skipping auth xavfi) —
            // shu sababli u yerda ham bizning "chiqish" qoidamiz ishlaydi.
            setBackMode(top || dest.id == R.id.authFragment || dest.id == R.id.onboardingFragment)
        }
        installBackHandling()
        findViewById<View>(R.id.hudSync).setOnClickListener { toastSync(container().store.syncNow()) }
        for ((id, target) in listOf(
            R.id.hudLevel to R.id.sectionsFragment,
            R.id.hudStreak to R.id.dashboardFragment,
            R.id.hudGems to R.id.leagueFragment,
            R.id.hudHearts to R.id.leagueFragment,
        )) {
            findViewById<View>(id).setOnClickListener {
                if (navController.currentDestination?.id != target) navController.navigate(target)
            }
        }

        val store = container().store
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                store.state.collect { render(it) }
            }
        }
    }

    /** Holat qatori: hamma son store'dan, sinxron holati bulut rangi va yozuvida. */
    private fun render(state: StoreState) {
        val store = container().store
        val d = state.data
        val hearts = GameLogic.heartsView(d, System.currentTimeMillis())
        val streak = store.streakValue()
        hud(R.id.hudLevel, R.id.hudLevelText, d.settings.currentLevel, getString(R.string.hud_level, d.settings.currentLevel))
        hud(R.id.hudStreak, R.id.hudStreakText, streak.toString(), getString(R.string.hud_streak, streak))
        hud(R.id.hudGems, R.id.hudGemsText, d.game.gems.toString(), getString(R.string.hud_gems, d.game.gems))
        hud(R.id.hudHearts, R.id.hudHeartsText, hearts.count.toString(), getString(R.string.hud_hearts, hearts.count, hearts.max))
        findViewById<View>(R.id.hudHearts).visibility = if (hearts.enabled) View.VISIBLE else View.GONE

        val (text, color) = when (state.syncStatus) {
            SyncStatus.IDLE -> getString(R.string.sync_idle) to R.color.ok
            SyncStatus.SYNCING -> getString(R.string.sync_busy) to R.color.teal
            SyncStatus.OFFLINE -> getString(R.string.sync_offline) to R.color.locked_icon
            SyncStatus.ERROR -> (state.lastSyncMessage ?: getString(R.string.sync_error)) to R.color.err_text
            SyncStatus.GUEST -> getString(R.string.sync_guest) to R.color.locked_icon
        }
        findViewById<android.widget.ImageButton>(R.id.hudSync).apply {
            contentDescription = text
            tooltipText = text
            imageTintList = android.content.res.ColorStateList.valueOf(getColor(color))
        }
    }

    private fun hud(box: Int, label: Int, value: String, description: String) {
        findViewById<android.widget.TextView>(label).text = value
        findViewById<View>(box).contentDescription = description
    }

    fun toastSync(stats: com.dadaxon.aienglishacademy.sync.SyncStats) {
        val msg = stats.reasonUz ?: if (stats.ok) {
            getString(R.string.sync_result_ok, stats.done, stats.failed + stats.rejected)
        } else {
            getString(R.string.sync_error)
        }
        android.widget.Toast.makeText(this, msg, android.widget.Toast.LENGTH_SHORT).show()
    }

    fun applyTheme(theme: String) {
        val mode = when (theme) {
            THEME_LIGHT -> AppCompatDelegate.MODE_NIGHT_NO
            THEME_DARK -> AppCompatDelegate.MODE_NIGHT_YES
            else -> AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM
        }
        if (AppCompatDelegate.getDefaultNightMode() != mode) AppCompatDelegate.setDefaultNightMode(mode)
    }

    override fun onOptionsItemSelected(item: android.view.MenuItem): Boolean {
        if (item.itemId == android.R.id.home) {
            if (!navController.popBackStack()) finish()
            return true
        }
        return super.onOptionsItemSelected(item)
    }

    /**
     * Orqaga tugma: asosiy ekranda bir marta bosish — ogohlantirish, ikkinchisi
     * chiqish. Foydalanuvchi tasodifan chiqib ketmasligi uchun (DULO namunasida
     * shu xulq).
     *
     * `onBackPressed` ENDI eskirgan — Android 13+ predictiv-back tizimida tugma
     * bizning metod orqali EMAS, `OnBackPressedDispatcher` orqali yuradi.
     * Shuning uchun qoida dispatcher'ga CALLBACK bo'lib qo'yiladi va FAQAT
     * 5 ta asosiy ekranda yoqiladi (`setBackMode`): og'ir ekranda NavHostFragment
     * o'z callback'i orqali ortga qaytadi — chunki asosiy ekranda orqaga
     * qaytish yo'li yo'q, u yerda "chiqish" kerak.
     */
    private fun installBackHandling() {
        val made = object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val now = System.currentTimeMillis()
                if (now - exitAt < EXIT_WINDOW_MS) {
                    container().store.flushSave()
                    finish()
                    return
                }
                exitAt = now
                android.widget.Toast.makeText(this@MainActivity, R.string.exit_hint, android.widget.Toast.LENGTH_SHORT).show()
            }
        }
        onBackPressedDispatcher.addCallback(this, made)
        exitCallback = made
    }

    /** Asosiy ekranda — "ikki marta bosib chiqish", batafsil ekranda — oddiy orqaga. */
    private fun setBackMode(topLevel: Boolean) {
        exitCallback?.isEnabled = topLevel
    }

    override fun onPause() {
        super.onPause()
        // Ekran tark etilganda saqlash debounce'i ishlamasligi mumkin —
        // majburiy yozamiz (5-vazifa: ma'lumot yo'qolmasin).
        runCatching { container().store.flushSave() }
    }

    private companion object {
        /** Pastki panel va holat qatori ko'rinadigan ekranlar (`bottom_nav.xml` bilan bir xil). */
        val TOP_LEVEL = setOf(
            R.id.learningPathFragment,
            R.id.practiceFragment,
            R.id.vocabularyFragment,
            R.id.leagueFragment,
            R.id.progressFragment,
        )

        /** Tepada hech qanday panel yo'q: pleyerning o'z tepa qatori bor, kirishda orqaga yo'l yo'q. */
        val FULL_SCREEN = setOf(R.id.exerciseFragment, R.id.authFragment, R.id.onboardingFragment)

        /** "Chiqish" uchun ikkinchi bosishga ruxsat beriladigan oynа (ms). */
        const val EXIT_WINDOW_MS = 2500L
    }
}
