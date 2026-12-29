/**
 * Matndan lab harakati: har harf guruhi — lab şakli (viseme). Brauzer nutq sintezi
 * tovuş vaqtlarini bermaydi, şuning uçun davomiylik söz uzunligidan taxmin qilinadi va
 * har söz boşida (`onboundary`) haqiqiy ovoz bilan qayta tenglaştiriladi (`seek`).
 */
export type Mouth = 'jawOpen' | 'v_E' | 'v_O' | 'v_U' | 'v_M' | 'v_F'

export interface VisemeKey {
  /** Boşlaniş vaqti, soniya. */
  t: number
  shape: Mouth | null
  weight: number
  /** Matndagi harf örni. */
  char: number
}

const RULES: [RegExp, Mouth | null, number, number][] = [
  [/^(oo|ou|ew|ue)/i, 'v_U', 0.9, 0.15],
  [/^(th)/i, 'jawOpen', 0.18, 0.07],
  [/^(ee|ea|ai|ay|ey)/i, 'v_E', 0.8, 0.15],
  [/^(oa|ow|aw)/i, 'v_O', 0.8, 0.15],
  [/^(sh|ch)/i, 'v_U', 0.5, 0.09],
  [/^[a]/i, 'jawOpen', 0.55, 0.11],
  [/^[eiy]/i, 'v_E', 0.6, 0.09],
  [/^[o]/i, 'v_O', 0.75, 0.11],
  [/^[u]/i, 'jawOpen', 0.35, 0.09],
  [/^[w]/i, 'v_U', 0.8, 0.07],
  [/^[mbp]/i, 'v_M', 1, 0.08],
  [/^[fv]/i, 'v_F', 0.9, 0.08],
  [/^[a-z0-9]/i, 'jawOpen', 0.12, 0.06],
  [/^[,;—–]/, null, 0, 0.22],
  [/^[.?!]/, null, 0, 0.34],
  [/^\s/, null, 0, 0.03],
]

export function visemes(text: string): { keys: VisemeKey[]; duration: number } {
  const keys: VisemeKey[] = []
  let t = 0
  for (let i = 0; i < text.length; ) {
    const rest = text.slice(i)
    const hit = RULES.find(([re]) => re.test(rest))
    if (hit) keys.push({ t, shape: hit[1], weight: hit[2], char: i })
    t += hit?.[3] ?? 0
    i += hit ? hit[0].exec(rest)![0].length : 1
  }
  return { keys, duration: t }
}

/** `char` harfidan boşlangan sözning vaqti — ovoz öşa yerga yetganda soat şunga qöyiladi. */
export function timeOfChar(keys: readonly VisemeKey[], char: number): number {
  return keys.find((k) => k.char >= char)?.t ?? 0
}
