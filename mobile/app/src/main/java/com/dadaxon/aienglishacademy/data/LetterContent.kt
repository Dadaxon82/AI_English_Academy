package com.dadaxon.aienglishacademy.data

/**
 * Harf darslari (A0.1 «Alifbo») kontenti — `assets/content/letters.json`.
 *
 * MANBA: veb `src/content/a0/letters`. Fayl qo'lda tahrirlanmaydi, uni
 * `scripts/export-content-mobile.mjs` yozadi. Gson faylda yo'q maydonni `null`
 * qoldiradi, shuning uchun ixtiyoriylari `?` bilan e'lon qilingan.
 */
object LetterSkills {
    const val CASE = "case"
    const val NAME = "name"
    const val SOUND = "sound"
    const val CONTRAST = "contrast"
    val ALL = listOf(CASE, NAME, SOUND, CONTRAST)
}

data class LetterAudio(
    val id: String,
    /** `assets/` ga nisbatan yo'l. */
    val src: String,
    val kind: String,
    val transcript: String,
    val ipa: String,
    val wordId: String?,
    val accent: String,
    val voice: String,
    val voiceLabelUz: String,
    val source: String,
    val rights: String,
    val offlineUz: String,
)

/** Variant: matni yoki (tovush variantida) faqat audiosi bor. Javob [id] bo'yicha tekshiriladi. */
data class LetterOption(val id: String, val text: String?, val audioId: String?, /** Variant rasmi: dars sözi. */ val art: String?)

data class LetterItem(
    val id: String,
    val skill: String,
    val promptUz: String,
    /** Savolning audiosi: o'ynalmaguncha javob baholanmaydi. */
    val audioId: String?,
    val options: List<LetterOption>,
    val answerId: String,
    /** Xatodan keyingi yordam: javobni aytmaydi. */
    val hintUz: String,
    /** Javobdan keyingi izoh. */
    val whyUz: String,
)

data class LetterClip(val audioId: String, val labelUz: String)

/** Yengilroq misol: xatodan keyin ko'rsatiladi. */
data class LetterExample(val textUz: String, val clips: List<LetterClip>)

data class LetterShape(val upper: String, val lower: String, val audioId: String)

data class LetterSoundRow(val mark: String, val wordEn: String, val wordUz: String, val audioId: String)

/** Darslik kartasi; [kind]: `goal` | `letter` | `word` | `sounds` | `summary`. */
data class LetterBookCard(
    val kind: String,
    val titleUz: String,
    val textUz: String?,
    val noteUz: String?,
    val audioId: String?,
    val letters: List<LetterShape>?,
    val rows: List<LetterSoundRow>?,
    val phraseEn: String?,
    val phraseUz: String?,
    val wordAudioId: String?,
    val soundAudioId: String?,
    val nameAudioId: String?,
    val wordEn: String?,
    val wordUz: String?,
    val imageAltUz: String?,
    val mistakeUz: String?,
    val pointsUz: List<String>?,
)

/** Mashq daftari qadami; [kind]: `item` | `listen` | `recall`. */
data class LetterPracticeStep(
    val kind: String,
    val mode: String?,
    val item: LetterItem?,
    /** Barmoq bilan yoziladigan harf. */
    val canvas: String?,
    val id: String?,
    val titleUz: String?,
    val textUz: String?,
    val audioIds: List<String>?,
)

data class LetterTestGroup(val skill: String, val items: List<LetterItem>)

data class LetterLesson(
    val id: String,
    val level: String,
    val moduleUz: String,
    /** Ro'yxatdagi nom. */
    val titleUz: String,
    /** Dars ichidagi sarlavha: harf yozilmaydi, u savolning javobi bo'lishi mumkin. */
    val headingUz: String,
    val upper: String,
    val lower: String,
    val minutesUz: String,
    val goalsUz: Map<String, String>,
    val skillsUz: Map<String, String>,
    val examples: Map<String, LetterExample>,
    val book: List<LetterBookCard>,
    val practice: List<LetterPracticeStep>,
    /** Har ko'nikma: birinchi savol, keyin teng qiyinlikdagi boshqa savollar. */
    val test: List<LetterTestGroup>,
    /** Yuraklar tugaganda ochiladigan bepul mashq. */
    val recovery: List<LetterItem>,
    val sourceUz: String,
) {
    /** Hamma savollar vebdagi `allLetterItems` tartibida (aralashtirish shu tartibda yuradi). */
    val allItems: List<LetterItem> get() = practice.mapNotNull { it.item } + test.flatMap { it.items } + recovery
}

class LetterContent(val lessons: List<LetterLesson> = emptyList(), val audio: List<LetterAudio> = emptyList()) {
    fun lesson(id: String?): LetterLesson? = lessons.firstOrNull { it.id == id }

    fun audio(id: String?): LetterAudio? = audio.firstOrNull { it.id == id }

    /** Yozuvning transkripsiyasi ekrandagi ko'rinishida: /æ/. */
    fun ipaOf(audioId: String?): String = audio(audioId)?.let { "/${it.ipa}/" } ?: ""

    /** Variantning yozuvi: matni, tovush variantida esa transkripsiyasi (tarixda shu saqlanadi). */
    fun optionLabel(o: LetterOption): String = o.text ?: ipaOf(o.audioId)

    /** Xatolar ro'yxati uchun: savol va uning darsi. */
    fun findItem(itemId: String): Pair<LetterItem, LetterLesson>? =
        lessons.firstNotNullOfOrNull { l -> l.allItems.firstOrNull { it.id == itemId }?.let { it to l } }
}
