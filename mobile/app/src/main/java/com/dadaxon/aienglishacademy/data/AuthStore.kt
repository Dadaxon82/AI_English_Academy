package com.dadaxon.aienglishacademy.data

/**
 * Auth sessiyasini saqlash — veb `supabase.ts` (`persistSession: true`) ning
 * mobil moslamasi. Sessiya bo'lmasa ilova **mehmon** rejimida ishlaydi:
 * ma'lumot faqat qurilmada, hech qanday so'rov yuborilmaydi.
 */
class AuthStore(
    private val store: KeyValueStore,
    private val client: SupabaseClient?,
) {
    private val KEY = "aea:auth:session"
    private val GUEST_KEY = "aea-guest-id"

    /** Bir vaqtda bitta yangilash: server har `refresh_token` ni bir marta qabul qiladi. */
    private val refreshLock = Any()

    /** Saqlangan sessiyani almashtirish. So'rov paytida ushlab turilmaydi: chiqish tarmoqni kutib qolmaydi. */
    private val sessionLock = Any()

    fun session(): Session? {
        val raw = store.get(KEY) ?: return null
        val s = try {
            com.google.gson.JsonParser.parseString(raw).asJsonObject.let {
                Session(
                    accessToken = it.get("accessToken")?.asString ?: return null,
                    refreshToken = it.get("refreshToken")?.asString ?: "",
                    expiresAt = it.get("expiresAt")?.asLong ?: 0L,
                    userId = it.get("userId")?.asString ?: return null,
                    email = it.get("email")?.takeIf { e -> !e.isJsonNull }?.asString,
                )
            }
        } catch (err: Exception) {
            null
        } ?: return null
        return s
    }

    fun save(s: Session) {
        val obj = com.google.gson.JsonObject().apply {
            addProperty("accessToken", s.accessToken)
            addProperty("refreshToken", s.refreshToken)
            addProperty("expiresAt", s.expiresAt)
            addProperty("userId", s.userId)
            if (s.email != null) addProperty("email", s.email) else add("email", com.google.gson.JsonNull.INSTANCE)
        }
        synchronized(sessionLock) { store.put(KEY, obj.toString()) }
    }

    fun clear() = synchronized(sessionLock) { store.remove(KEY) }

    /** Sessiya muddati o'tganmi? (yarim daqiqa zaxira bilan) */
    fun isExpired(): Boolean = session()?.isExpired() ?: true

    fun isSignedIn(): Boolean = session() != null

    /**
     * Foydalanuvchi id'si. Auth bo'lmasa — barqaror MAHALLiy id (veb
     * `localGuestId()`: bir qurilmada takrorlanadi, foydalanuvchi id'si kabi
     * ishlatiladi, lekin serverga yuborilmaydi).
     */
    fun userId(): String {
        session()?.let { return it.userId }
        val existing = store.get(GUEST_KEY)
        if (existing != null) return existing
        val fresh = "local-" + java.util.UUID.randomUUID().toString().replace("-", "").take(12)
        store.put(GUEST_KEY, fresh)
        return fresh
    }

    /** Mehmon id'si (auth bo'lmasa) — UI'da "hisobsiz" holatni ko'rsatish uchun. */
    fun isGuest(): Boolean = session() == null

    /**
     * Access token muddati o'tsa — `refresh_token` bilan yangilash. Bo'lmasa sababi qaytariladi.
     *
     * Sessiya faqat server uni RAD ETSA o'chiriladi (halol: mehmonga qaytish). ESKI XATO: internet
     * yoki server nosozligida ham o'chirilardi va o'quvchi qayta kirmaguncha natijasini ko'rmasdi.
     */
    fun ensureFresh(): Pair<Session?, String?> {
        val s = session() ?: return null to null
        if (!s.isExpired()) return s to null
        val c = client ?: return null to "Supabase sozlanmagan."
        return synchronized(refreshLock) { refresh(c) }
    }

    private fun refresh(c: SupabaseClient): Pair<Session?, String?> {
        // Navbat kutilguncha boshqa oqim yangilagan yoki foydalanuvchi chiqqan bo'lishi mumkin.
        val old = session() ?: return null to null
        if (!old.isExpired()) return old to null
        val r = if (old.refreshToken.isBlank()) null else c.refreshSession(old.refreshToken)
        return synchronized(sessionLock) {
            val now = session()
            when {
                // So'rov paytida chiqilgan yoki boshqa hisobga kirilgan: javob endi bu sessiyaga tegishli emas.
                now?.refreshToken != old.refreshToken -> now?.takeIf { !it.isExpired() } to null
                r?.session != null -> {
                    save(r.session)
                    r.session to null
                }
                r == null || r.rejected -> {
                    clear()
                    null to "Sessiya muddati tugadi — qaytadan kiring."
                }
                r.status == 0 -> null to r.errorUz
                else -> null to "Server hozir javob bermayapti. Birozdan keyin qayta urinib köring."
            }
        }
    }
}
