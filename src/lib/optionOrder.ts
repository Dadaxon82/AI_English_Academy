/**
 * Variantlar tartibi: savol id'sidan hisoblanadi, shuning uchun sayt va Android'da bir xil,
 * qayta ochilganda ham o'zgarmaydi. Kontentda to'g'ri javob ko'p joyda birinchi yozilgan —
 * ekranda esa u har joyda teng uchraydi. Android nusxasi: `domain/OptionOrder.kt`
 * (umumiy namunalar: `src/test/option-order.test.ts`).
 */
export function optionOrder(id: string, n: number): number[] {
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193)
  const out = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    const j = (h >>> 1) % (i + 1)
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}
