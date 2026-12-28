import { describe, expect, it } from 'vitest'
import { checkAnswer, looseEquals, normalize } from '../lib/check'
import type { Exercise } from '../content/types'

const base = {
  id: 'x-1',
  level: 'A1' as const,
  skill: 'grammar' as const,
  difficulty: 2,
  explanationUz: 'Izoh.',
}

describe('checkAnswer — 6 maşq turi', () => {
  const mc: Exercise = {
    ...base,
    kind: 'multiple-choice',
    instructionUz: 'Töğri variantni tanlang.',
    question: 'She ___ to school every day.',
    options: ['go', 'goes', 'going'],
    answerIndex: 1,
  }
  it('multiple-choice: indeks böyiça tekşiradi', () => {
    const r = checkAnswer(mc, 1)
    expect(r.correct).toBe(true)
    expect(r.given).toBe('goes')
    const bad = checkAnswer(mc, 0)
    expect(bad.correct).toBe(false)
  })

  const tf: Exercise = {
    ...base,
    kind: 'true-false-notgiven',
    instructionUz: 'True / False / Not Given.',
    statement: 'Tom works on Sundays.',
    answer: 'notgiven',
    evidence: 'Tom works from Monday to Saturday.',
  }
  it('tfng: evidence izohga qöşiladi', () => {
    const r = checkAnswer(tf, 'notgiven')
    expect(r.correct).toBe(true)
    expect(r.whyUz).toContain('Tom works from Monday to Saturday.')
    expect(checkAnswer(tf, 'true').correct).toBe(false)
  })

  const match: Exercise = {
    ...base,
    kind: 'matching',
    instructionUz: 'Juftlaştiring.',
    pairs: [
      { left: 'apple', right: 'olma' },
      { left: 'bread', right: 'non' },
    ],
  }
  it('matching: qisman hisob (partial) beriladi', () => {
    const r = checkAnswer(match, { apple: 'olma', bread: 'suv' })
    expect(r.correct).toBe(false)
    expect(r.partial).toBeCloseTo(0.5)
    expect(r.whyUz).toContain('1/2')
  })

  const audioMatch: Exercise = {
    ...base,
    kind: 'audio-matching',
    instructionUz: 'Tovuşni tinglang, möslaşadigan sözni tanlang.',
    pairs: [
      { left: { word: 'hot', pronunciation: { kind: 'browser-tts', ttsText: 'hot', lang: 'en-US' } }, right: 'issiq' },
      { left: { word: 'tea', pronunciation: { kind: 'browser-tts', ttsText: 'tea', lang: 'en-US' } }, right: 'çay' },
      { left: { word: 'coffee', pronunciation: { kind: 'browser-tts', ttsText: 'coffee', lang: 'en-US' } }, right: 'kofe' },
    ],
  }
  it('audio-matching: hammasi töğri bölsa correct=true', () => {
    const r = checkAnswer(audioMatch, { hot: 'issiq', tea: 'çay', coffee: 'kofe' })
    expect(r.correct).toBe(true)
    expect(r.partial).toBe(1)
  })
  it('audio-matching: qisman hisob va xato juftlik izohi', () => {
    const r = checkAnswer(audioMatch, { hot: 'issiq', tea: 'kofe', coffee: 'çay' })
    expect(r.correct).toBe(false)
    expect(r.partial).toBeCloseTo(1 / 3)
    expect(r.whyUz).toContain('1/3')
    expect(r.whyUz).toContain('tea')
  })

  const listenSelect: Exercise = {
    ...base,
    kind: 'listening-select',
    instructionUz: 'Tovuşni tinglang va eşitgan sözni tanlang.',
    pronunciation: { kind: 'browser-tts', ttsText: 'coffee', lang: 'en-US' },
    targetText: 'coffee',
    answer: ['coffee'],
    bank: ['tea', 'coffee', 'sugar'],
  }
  it("listening-select: töğri so'z tanlansa correct=true", () => {
    const r = checkAnswer(listenSelect, ['coffee'])
    expect(r.correct).toBe(true)
  })
  it("listening-select: başqa so'z tanlansa correct=false", () => {
    const r = checkAnswer(listenSelect, ['tea'])
    expect(r.correct).toBe(false)
    expect(r.expected).toBe('coffee')
  })

  const listenFill: Exercise = {
    ...base,
    kind: 'listening-fill',
    instructionUz: 'Gapni tinglang va tüşgan sözni yozing.',
    audioText: 'I drink coffee every morning.',
    text: 'I drink ___ every morning.',
    answer: 'coffee',
    acceptAlternatives: ['Coffee'],
  }
  it('listening-fill: töğri javob (katta-kiçik harfga bardoşli)', () => {
    expect(checkAnswer(listenFill, ['Coffee']).correct).toBe(true)
    expect(checkAnswer(listenFill, ['tea']).correct).toBe(false)
  })

  const listenChoice: Exercise = {
    ...base,
    kind: 'listening-choice',
    instructionUz: 'Gapni tinglang va böşliqqa mos audio variantni tanlang.',
    text: 'I drink ___ every morning.',
    audioText: 'I drink coffee every morning.',
    options: ['tea', 'coffee'],
    answerIndex: 1,
  }
  it('listening-choice: indeks böyiça tekşiradi', () => {
    expect(checkAnswer(listenChoice, 1).correct).toBe(true)
    expect(checkAnswer(listenChoice, 0).correct).toBe(false)
  })

  const gap: Exercise = {
    ...base,
    kind: 'gap-fill',
    instructionUz: 'Böş joyni töldiring.',
    text: 'I ___ a student and she ___ a teacher.',
    answers: ['am', 'is'],
    acceptAlternatives: [[], ['is']],
  }
  it('gap-fill: alternativ javoblar qabul qilinadi', () => {
    expect(checkAnswer(gap, ['am', 'is']).correct).toBe(true)
    const part = checkAnswer(gap, ['am', 'are'])
    expect(part.correct).toBe(false)
    expect(part.partial).toBeCloseTo(0.5)
  })

  const wo: Exercise = {
    ...base,
    kind: 'word-order',
    instructionUz: 'Sözlarni tartib bilan tizing.',
    bank: ['a', 'doctor', 'She', 'is'],
    answer: ['She', 'is', 'a', 'doctor'],
    noteUz: 'Eslatma.',
  }
  it('word-order: normallaştirilgan taqqoslaş', () => {
    expect(checkAnswer(wo, ['she', 'IS', 'a', 'doctor.']).correct).toBe(true)
    const bad = checkAnswer(wo, ['is', 'she', 'a', 'doctor'])
    expect(bad.correct).toBe(false)
    expect(bad.whyUz).toContain('1-örin')
  })

  const tr: Exercise = {
    ...base,
    kind: 'translation',
    instructionUz: 'Tarjima qiling.',
    source: 'Kitob',
    sourceLang: 'uz',
    accepted: ['book'],
  }
  it('translation: registr va belgilardan qat’iy emas', () => {
    expect(checkAnswer(tr, 'Book').correct).toBe(true)
    expect(checkAnswer(tr, 'pen').correct).toBe(false)
  })
})

describe('normalize', () => {
  it('apostrof va diacritic belgilarni bir xillaştiradi', () => {
    expect(normalize('Don’t TELL')).toBe("don't tell")
    expect(normalize(' café ')).toBe('cafe')
  })
})

describe('A1 öquvçi klaviaturasi — apostrof va böşliq bardoşliligi', () => {
  const tr: Exercise = {
    ...base,
    kind: 'translation',
    instructionUz: 'Tarjima qiling.',
    source: 'I am twelve years old.',
    sourceLang: 'en',
    accepted: ['Mening ismim Aziza va men ön ikki yoşdaman'],
  }
  it('o‘ (U+2018), ʻ (U+02BB), ASCII apostrof va yangi alifbo (ö, ş) — barçasi qabul qilinadi', () => {
    // Eski yozuvning har xil apostroflari va yangi alifbo bir xil ko'rinishga keladi.
    expect(normalize('men oʻn ikki yoshdaman')).toBe("men o'n ikki yoshdaman")
    expect(normalize('men o‘n ikki yoshdaman')).toBe("men o'n ikki yoshdaman")
    expect(normalize('men ön ikki yoşdaman')).toBe("men o'n ikki yoshdaman")
    expect(normalize('ÖQUVÇI ĞALABA')).toBe("o'quvchi g'alaba")
    // Kutilgan javob yangi alifboda — o'quvchi eski shaklda yozsa ham to'g'ri.
    expect(checkAnswer(tr, 'Mening ismim Aziza va men ön ikki yoşdaman').correct).toBe(true)
    expect(checkAnswer(tr, 'Mening ismim Aziza va men oʻn ikki yoshdaman').correct).toBe(true)
    expect(checkAnswer(tr, "Mening ismim Aziza va men o'n ikki yoshdaman").correct).toBe(true)
    // Apostrof umuman tushirib qo'yilsa ham rad etilmaydi.
    expect(checkAnswer(tr, 'Mening ismim Aziza va men on ikki yoshdaman').correct).toBe(true)
  })

  const gap: Exercise = {
    ...base,
    kind: 'gap-fill',
    instructionUz: 'Böş joyni töldiring.',
    text: 'He ___ any money.',
    answers: ["doesn't"],
  }
  it('gap-fill: apostrofsiz variant („doesnt“) rad etilmaydi', () => {
    expect(checkAnswer(gap, ["doesn't"]).correct).toBe(true)
    expect(checkAnswer(gap, ['doesnt']).correct).toBe(true)
    expect(checkAnswer(gap, ['isnt']).correct).toBe(false)
  })

  const wo: Exercise = {
    ...base,
    kind: 'word-order',
    instructionUz: 'Sözlarni tartib bilan tizing.',
    bank: ['a', 'doctor', 'She', 'is'],
    answer: ['She', 'is', 'a', 'doctor'],
    noteUz: 'Eslatma.',
  }
  it('word-order: qator körinişidagi javob tokenlarga ajratiladi', () => {
    const r = checkAnswer(wo, 'She  is a doctor.')
    expect(r.correct).toBe(true)
    const bad = checkAnswer(wo, 'is she a doctor')
    expect(bad.correct).toBe(false)
    expect(bad.whyUz).toContain('1-örin')
  })

  const mc: Exercise = {
    ...base,
    kind: 'multiple-choice',
    instructionUz: 'Töğri variantni tanlang.',
    question: 'She ___ to school every day.',
    options: ['go', 'goes', 'going'],
    answerIndex: 0,
  }
  it('multiple-choice: javob BERILMAGAN bölsa 0-variant „töğri“ bölmaydi', () => {
    for (const empty of ['', null, undefined, '   ']) {
      const r = checkAnswer(mc, empty)
      expect(r.correct).toBe(false)
      expect(r.given).toBe('')
      expect(r.expected).toBe('go')
    }
    expect(checkAnswer(mc, 0).correct).toBe(true)
    expect(checkAnswer(mc, '1').correct).toBe(false)
  })
})

describe('checkAnswer — söz tartibi izohi va defis', () => {
  const wo = {
    id: 'wo-ny', skill: 'grammar', level: 'A1', difficulty: 1, tags: [], explanationUz: 'Izoh.',
    kind: 'word-order', instructionUz: '', bank: ['live', 'New York', 'I', 'in', 'on'], answer: ['I', 'live', 'in', 'New York'],
  } as unknown as Exercise
  it('ortiqça plitka va köp sözli plitka tuşunarli izoh oladi', () => {
    expect(checkAnswer(wo, ['I', 'live', 'in', 'New York', 'on']).whyUz).toBe('Ortiqça söz bor: “on”. Izoh.')
    expect(checkAnswer(wo, ['I', 'live', 'in', 'on', 'New York']).whyUz).toContain('4-örinda “New” turişi kerak edi, sizda “on”')
  })
  it('“part time” = “part-time”', () => {
    expect(looseEquals('She has a part-time job.', 'she has a part time job')).toBe(true)
    expect(looseEquals('part-time', 'full time')).toBe(false)
  })
})
