/**
 * Testlar uchun Supabase mijozining kichik in-memory nusxasi: auth sessiyasi,
 * upsert (bitta yoki bulk) va select zanjiri. Faqat sinxronlash ishlatadigan
 * qismlar bor. Ulash: `vi.mock('../lib/supabase', …)` ichida `client`ni qaytaring.
 */

export type Row = Record<string, unknown>
type DbError = { message: string; details: string; hint: string; code: string }

/** Sun'iy xato — PostgREST kabi kod VA matn (matn konkret ustunni aytadi). */
export type DbFault = { code: string; message: string }

const pkOf = (table: string, r: Row): string => {
  if (table === 'user_settings') return String(r.user_id)
  if (table === 'user_vocabulary') return `${String(r.user_id)}|${String(r.vocabulary_id)}`
  if (table === 'daily_activity') return `${String(r.user_id)}|${String(r.day)}`
  if (table === 'weekly_xp') return `${String(r.user_id)}|${String(r.week_start)}`
  return String(r.id)
}

const networkError: DbError = { message: 'TypeError: Failed to fetch', details: '', hint: '', code: '' }

export const server = {
  /** Sessiya egasi */
  userId: 'u-test',
  tables: new Map<string, Map<string, Row>>(),
  calls: [] as { table: string; op: 'upsert' | 'select' | 'delete'; rows: number }[],
  /** true — har so'rov tarmoq xatosi bilan qaytadi */
  network: false,
  /** Sekin tarmoq: har yozish shuncha millisekund kutadi. */
  slowMs: 0,
  /** true — o'qish xato qaytaradi, yozish esa ishlaydi. */
  failRead: false,
  /** Qatorni rad etish (SQLSTATE kodi yoki kod+matn) — null bo'lsa qabul */
  failRow: null as ((table: string, row: Row) => string | DbFault | null) | null,
  /**
   * Bazada YO'Q jadvalar (migratsiya qo'llanmagan holat). Ro'yxatdagi jadvalga
   * har bir so'rov jonli bazadagi kabi javob beradi: yozish/o'chirish →
   * 404 PGRST205, o'qish → `selectError` kodi (standart: PGRST205).
   */
  missingTables: [] as string[],
  /**
   * Jadvalda YO'Q ustunlar (0003/0004 migratsiyalari holati). Payload'da bunday
   * ustun qatnashsa so'rov PGRST204 bilan rad etiladi va PostgREST'dagi kabi
   * ANIQ ustun nomi aytiladi — mijoz shu matn asosida ustunni tushiradi.
   */
  missingColumns: {} as Record<string, string[]>,
  /** `missingTables` jadvaliga SELECT qilinganda qaytadigan kod. */
  selectError: 'PGRST205',
  reset(userId = 'u-test') {
    this.userId = userId
    this.tables = new Map()
    this.calls = []
    this.network = false
    this.slowMs = 0
    this.failRead = false
    this.failRow = null
    this.missingTables = []
    this.missingColumns = {}
    this.selectError = 'PGRST205'
  },
  rows(table: string): Row[] {
    return [...(this.tables.get(table)?.values() ?? [])]
  },
}

/** Jadval yo'q — PostgREST 404 javobi (2026-11-08 jonli o'lchov matni bilan). */
function missingTableError(table: string, op: 'upsert' | 'select' | 'delete'): DbError {
  const code = op === 'select' ? server.selectError : 'PGRST205'
  return {
    message: `Could not find the table 'public.${table}' in the schema cache`,
    details: '',
    hint: '',
    code,
  }
}

/** Ustun yo'q — PGRST204 (matn konkret ustunni aytadi, jonli bazadagidek). */
function missingColumnError(table: string, column: string): DbError {
  return {
    message: `Could not find the '${column}' column of 'public.${table}' in the schema cache`,
    details: '',
    hint: '',
    code: 'PGRST204',
  }
}

function select(table: string) {
  let single = false
  const builder = {
    eq: () => builder,
    order: () => builder,
    limit: () => builder,
    maybeSingle: () => {
      single = true
      return builder
    },
    then<A, B = never>(
      resolve: (v: { data: unknown; error: DbError | null }) => A | PromiseLike<A>,
      reject?: (e: unknown) => B | PromiseLike<B>,
    ): Promise<A | B> {
      server.calls.push({ table, op: 'select', rows: 0 })
      const rows = server.rows(table)
      const res = server.network || server.failRead
        ? { data: null, error: networkError }
        : server.missingTables.includes(table)
          ? { data: null, error: missingTableError(table, 'select') }
          : { data: single ? (rows[0] ?? null) : rows, error: null }
      return Promise.resolve(res).then(resolve, reject)
    },
  }
  return builder
}

function remove(table: string) {
  const filters: [string, unknown][] = []
  const builder = {
    eq: (column: string, value: unknown) => {
      filters.push([column, value])
      return builder
    },
    then<A, B = never>(
      resolve: (v: { error: DbError | null }) => A | PromiseLike<A>,
      reject?: (e: unknown) => B | PromiseLike<B>,
    ): Promise<A | B> {
      server.calls.push({ table, op: 'delete', rows: 0 })
      if (server.network) return Promise.resolve({ error: networkError }).then(resolve, reject)
      if (server.missingTables.includes(table)) {
        return Promise.resolve({ error: missingTableError(table, 'delete') }).then(resolve, reject)
      }
      const t = server.tables.get(table)
      for (const [key, row] of [...(t?.entries() ?? [])]) {
        if (filters.every(([c, v]) => row[c] === v)) t?.delete(key)
      }
      return Promise.resolve({ error: null }).then(resolve, reject)
    },
  }
  return builder
}

export const client = {
  auth: {
    getSession: async () => ({ data: { session: { user: { id: server.userId } } }, error: null }),
    signOut: async () => ({ error: null }),
  },
  from(table: string) {
    return {
      select: () => select(table),
      delete: () => remove(table),
      upsert: async (values: Row | Row[]): Promise<{ error: DbError | null }> => {
        const rows = Array.isArray(values) ? values : [values]
        server.calls.push({ table, op: 'upsert', rows: rows.length })
        if (server.slowMs) await new Promise((ok) => setTimeout(ok, server.slowMs))
        if (server.network) return { error: networkError }
        if (server.missingTables.includes(table)) return { error: missingTableError(table, 'upsert') }
        for (const r of rows) {
          const fault = server.failRow?.(table, r)
          if (fault) {
            const f: DbFault = typeof fault === 'string' ? { code: fault, message: 'rejected' } : fault
            return { error: { message: f.message, details: '', hint: '', code: f.code } }
          }
        }
        // Ustunlar tekshiruvi — PostgREST kabi: Bitta yo'q ustun, matnda nomi.
        const payloadCols = new Set<string>()
        for (const r of rows) for (const k of Object.keys(r)) {
          if ((server.missingColumns[table] ?? []).includes(k)) payloadCols.add(k)
        }
        if (payloadCols.size > 0) return { error: missingColumnError(table, [...payloadCols][0]!) }
        const t = server.tables.get(table) ?? new Map<string, Row>()
        for (const r of rows) t.set(pkOf(table, r), { ...(t.get(pkOf(table, r)) ?? {}), ...r })
        server.tables.set(table, t)
        return { error: null }
      },
    }
  },
}
