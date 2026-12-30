import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { guessQuality, lowerQuality } from '../components/scene3d/quality'
import { PERSON_MAPS } from '../components/scene3d/person'
import { timeOfChar, visemes } from '../components/scene3d/visemes'
import { CAFE_DIALOGUE_ID, cafeItems, CAFE_SERVES } from '../content/cafeScene'
import { loadLevels } from '../content'
import { dialoguesFor, gapLineIndexes } from '../content/dialogues'

describe('3D kafe sahnasi', () => {
  it('har buyumning nomi, talaffuzi, izohi va misoli bor', async () => {
    await loadLevels()
    const CAFE_ITEMS = cafeItems()
    expect(new Set(CAFE_ITEMS.map((x) => x.id)).size).toBe(CAFE_ITEMS.length)
    for (const x of CAFE_ITEMS) for (const v of [x.word, x.uz, x.ipa, x.explanationEn, x.exampleEn, x.exampleUz]) expect(v, x.id).toBeTruthy()
  })

  it('ofitsiant faqat maşqli qatordan keyin narsa keltiradi', () => {
    const d = dialoguesFor('A1').find((x) => x.id === CAFE_DIALOGUE_ID)!
    for (const i of Object.keys(CAFE_SERVES)) expect(gapLineIndexes(d)).toContain(Number(i))
  })

  it('lab harakati matn oxirigaça yetadi va söz boşiga tenglaşadi', () => {
    const { keys, duration } = visemes('Hello! What would you like?')
    expect(duration).toBeGreaterThan(1)
    expect(keys.every((k, i) => i === 0 || k.t >= keys[i - 1]!.t)).toBe(true)
    expect(timeOfChar(keys, 7)).toBeGreaterThan(timeOfChar(keys, 0))
  })

  it('grafika: kuçsiz qurilmaga past, rejim faqat pastga tuşadi', () => {
    expect(guessQuality({ coarse: true, cores: 4, memoryGb: 4 })).toBe('low')
    expect(guessQuality({ coarse: true, cores: 8, memoryGb: 4 })).toBe('medium')
    expect(guessQuality({ coarse: false, cores: 8, memoryGb: undefined })).toBe('high')
    expect([lowerQuality('high'), lowerQuality('medium'), lowerQuality('low')]).toEqual(['medium', 'low', null])
  })

  it('kod soragan har fayl joyida, siqilmagan model qolmagan', () => {
    const dir = 'public/scene3d/cafe/'
    const code = readFileSync('src/components/scene3d/cafeStage.ts', 'utf8')
    for (const n of ['person/boy', 'person/waiter', 'props', 'room']) expect(existsSync(`${dir}${n}.glb.gz`)).toBe(true)
    for (const m of code.matchAll(/tex\('(\w+)'/g)) expect(existsSync(`${dir}${m[1]}.webp`), m[1]).toBe(true)
    for (const w of ['boy', 'waiter'] as const) for (const n of PERSON_MAPS(w)) for (const s of ['', '_s']) expect(existsSync(`${dir}person/${n}${s}.webp`), n + s).toBe(true)
    expect(readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.glb'))).toEqual([])
  })

  it('mimika jonli: har qahramonda 12 ta yuz harakati noldan farqli', () => {
    for (const who of ['boy', 'waiter']) {
      const glb = gunzipSync(readFileSync(`public/scene3d/cafe/person/${who}.glb.gz`))
      const len = glb.readUInt32LE(12)
      const j = JSON.parse(glb.toString('utf8', 20, 20 + len))
      const head = j.meshes.find((m: { name: string }) => m.name === 'skin')
      expect(head.extras.targetNames, who).toHaveLength(12)
      for (const [i, t] of head.primitives[0].targets.entries()) {
        const a = j.accessors[t.POSITION]
        const v = j.bufferViews[a.sparse ? a.sparse.values.bufferView : a.bufferView]
        const at = 28 + len + (v.byteOffset ?? 0) + ((a.sparse ? a.sparse.values.byteOffset : a.byteOffset) ?? 0)
        const n = a.sparse ? a.sparse.count * 6 : a.count * (v.byteStride ?? 6)
        expect(glb.subarray(at, at + n).some((b) => b !== 0), `${who}: ${head.extras.targetNames[i]}`).toBe(true)
      }
    }
  })
})
