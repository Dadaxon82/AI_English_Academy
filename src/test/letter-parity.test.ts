import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { LETTER_AUDIO, LETTER_LESSONS, lessonAudioIds } from '../content/a0/letters'
import { lettersContent, makeLetterParity } from './letterParity'

const mobile = (p: string) => path.join(process.cwd(), 'mobile', 'app', 'src', p)
const json = (p: string): unknown => JSON.parse(readFileSync(mobile(p), 'utf8'))
/** JSON ga yozilib o'qilgandagi ko'rinishi (`undefined` maydonlar tushib qoladi). */
const written = (v: unknown): unknown => JSON.parse(JSON.stringify(v))
const hint = 'node scripts/export-content-mobile.mjs'

describe('Android nusxasi veb manbasi bilan bir xil (harf darslari)', () => {
  it(`letters.json eskirmagan — aks holda: ${hint}`, () => {
    expect(json('main/assets/content/letters.json')).toEqual(written(lettersContent))
  })

  it(`letter-parity.json eskirmagan — aks holda: ${hint}`, () => {
    expect(json('test/resources/letter-parity.json')).toEqual(written(makeLetterParity()))
  })

  it('har yozuv ikkala platformada ham bor va baytma-bayt bir xil', () => {
    for (const a of LETTER_AUDIO) {
      const web = path.join(process.cwd(), 'public', a.src)
      expect(existsSync(web), a.src).toBe(true)
      expect(readFileSync(web).equals(readFileSync(mobile(`main/assets/${a.src}`))), a.src).toBe(true)
    }
    const known = new Set(LETTER_AUDIO.map((a) => a.id))
    for (const l of LETTER_LESSONS) for (const id of lessonAudioIds(l)) expect(known.has(id), id).toBe(true)
  })
})
