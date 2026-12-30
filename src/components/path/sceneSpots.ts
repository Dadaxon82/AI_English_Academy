/** Yöl manzarasidagi tugun joylari (bir kun = bitta plitka). */
export type SceneName = 'narrow' | 'wide'
export const SCENE: Record<SceneName, { w: number; h: number; spots: readonly (readonly [number, number])[] }> = {
  narrow: { w: 360, h: 880, spots: [[202, 64], [259, 173], [231, 282], [114, 391], [109, 500], [222, 608], [259, 718], [197, 826]] },
  wide: { w: 680, h: 880, spots: [[367, 64], [474, 173], [436, 282], [221, 391], [207, 500], [415, 608], [474, 717], [360, 826]] },
}
