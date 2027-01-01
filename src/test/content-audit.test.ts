/**
 * Kontent auditi — har bir mashqning to'g'ri javobi HAQIQIY to'g'ri va
 * topshiriq yaxlitmi, shuni tekshiradi.
 *
 * Nega kerak: `word-order` mashqlarida javob so'zi bankda yo'q bo'lsa
 * (masalan a1-ex-t4-07 — "bathroom" tushib qolgan), `gap-fill`da bo'shliq
 * soni javoblar soniga teng bo'lmasa — foydalanuvchi qancha urinmasin mashq
 * "noto'g'ri" deb qoladi. Bunday xatolar endi testda ko'rinadi.
 *
 * Test muammolarni JAMLAYDI — bitta expect'da to'xtab qolmaydi, barcha
 * xatolar bir marotaba ro'yxat bo'lib chiqadi.
 */
import { describe, expect, it } from 'vitest'
import { LOADED_LEVELS, diagnosticTest, getBundle, mockExamA1 } from '../content'
import { normalize } from '../lib/check'
import type { Exercise, ReadingPassage } from '../content/types'

interface Item {
  ex: Exercise
  owner: string
  passage?: ReadingPassage
  transcript?: string
}

function collect(): Item[] {
  const out: Item[] = []
  const add = (ex: Exercise, owner: string, passage?: ReadingPassage, transcript?: string) =>
    out.push({ ex, owner, passage, transcript })

  // Barcha yuklangan darajalar (A1, A2 …) — yangi daraja audit'dan chetda qolmasin.
  for (const b of LOADED_LEVELS.map(getBundle)) {
    for (const g of b.grammar) for (const e of g.exercises) add(e, g.id)
    for (const r of b.reading) for (const e of r.exercises) add(e, r.id, r)
    for (const l of b.listening) {
      const tr = l.audio.transcript.map((t) => t.text).join(' ')
      for (const e of l.exercises) add(e, l.id, undefined, tr)
    }
    for (const t of b.tests) for (const e of t.exercises) add(e, t.id)
  }
  for (const s of mockExamA1.sections) {
    const tr = s.audio?.transcript.map((t) => t.text).join(' ')
    for (const e of s.exercises) add(e, s.id, undefined, tr)
  }
  for (const e of diagnosticTest.exercises) add(e, diagnosticTest.id)
  return out
}

const ITEMS = collect()
/** check.ts'dagi bilan BIR xil normallashtirish (apostrof/tire belgilari). */
const norm = normalize
const GAP_RE = /_{2,}/g

function expectClean(problems: string[], header: string) {
  expect(problems, `${header} (${problems.length} ta):\n` + problems.join('\n')).toEqual([])
}

describe('Kontent auditi — maşqlar yaxlitligi', () => {
  it('maşqlar töplami böş emas', () => {
    expect(ITEMS.length).toBeGreaterThan(50)
  })

  it('har bir maşqda ID, topşiriq, izoh va qiyinlik bor', () => {
    const bad: string[] = []
    for (const { ex, owner } of ITEMS) {
      if (!ex.id.trim()) bad.push(`${owner}: böş ID`)
      if (ex.instructionUz.length <= 5) bad.push(`${ex.id}: topşiriq yöq`)
      if (ex.explanationUz.length <= 5) bad.push(`${ex.id}: izoh yöq`)
      if (ex.difficulty < 1 || ex.difficulty > 5) bad.push(`${ex.id}: qiyinlik ${ex.difficulty}`)
    }
    expectClean(bad, 'maydon yetişmaydi')
  })

  it('maşq IDlari takrorlanmagan (kunlar + mock + diagnostika)', () => {
    const seen = new Map<string, string>()
    const dup: string[] = []
    for (const { ex, owner } of ITEMS) {
      if (seen.has(ex.id)) dup.push(`${ex.id}: ${owner} va ${seen.get(ex.id)}`)
      else seen.set(ex.id, owner)
    }
    expectClean(dup, 'takroriy ID')
  })

  it('multiple-choice: javob indeksi çegarada, variantlar noyob', () => {
    const bad: string[] = []
    for (const { ex, owner } of ITEMS) {
      if (ex.kind !== 'multiple-choice') continue
      if (ex.options.length < 2) bad.push(`${ex.id}: variantlar soni ${ex.options.length}`)
      if (new Set(ex.options.map(norm)).size !== ex.options.length) bad.push(`${ex.id}: takroriy variant`)
      if (ex.answerIndex < 0 || ex.answerIndex >= ex.options.length)
        bad.push(`${owner}/${ex.id}: answerIndex=${ex.answerIndex} çegaradan taşqarida`)
    }
    expectClean(bad, 'multiple-choice')
  })

  it('multiple-choice (tinglaş): töğri variant audio mazmuniga mos', () => {
    // Variantlar paraphrase bo‘lishi mumkin, shuning uchun so‘z darajasida
    // solishtiramiz. Aniq signal: to‘g‘ri variantning barcha muhim so‘zlari
    // transkriptda YO‘Q, lekin biror xato variantning barcha so‘zlari BOR.
    // Bunday holat kalit noto‘g‘ri indeksda turibdi degani.
    const STOP = new Set(['and', 'the', 'with', 'some', 'his', 'her', 'for', 'from', 'that', 'this', 'they', 'there'])
    const tokens = (s: string) => norm(s).split(' ').filter((w) => w.length > 3 && !STOP.has(w))
    const bad: string[] = []
    for (const { ex, transcript, owner } of ITEMS) {
      if (ex.kind !== 'multiple-choice' || !transcript) continue
      const tr = norm(transcript)
      const rightToks = tokens(ex.options[ex.answerIndex] ?? '')
      if (rightToks.length === 0) continue
      const rightHits = rightToks.filter((t) => tr.includes(t)).length
      const fullWrong = ex.options
        .map((o, i) => ({ o, i, t: tokens(o) }))
        .filter(({ i, t }) => i !== ex.answerIndex && t.length >= 2 && t.every((w) => tr.includes(w)))
      if (rightHits === 0 && fullWrong.length > 0)
        bad.push(
          `${owner}/${ex.id}: javob “${ex.options[ex.answerIndex]}” audioda umuman eşitilmaydi, ` +
            `lekin “${fullWrong.map((w) => w.o).join(' | ')}” eşitiladi — kalit indeksini tekşiring`,
        )
    }
    expectClean(bad, 'tinglaş kaliti şubhali')
  })

  it('true/false/not given: javob ruxsat etilgan qiymatda', () => {
    const bad: string[] = []
    for (const { ex } of ITEMS) {
      if (ex.kind !== 'true-false-notgiven') continue
      if (!['true', 'false', 'notgiven'].includes(ex.answer)) bad.push(`${ex.id}: answer="${ex.answer}"`)
    }
    expectClean(bad, 'tfng javobi')
  })

  it('tfng “evidence” haqiqatan matndan olingan qator', () => {
    // Not Given’da evidence o‘zbekcha izoh bo‘lishi mumkin ("matnda yo‘q"),
    // lekin true/false uchun u matn yoki transkriptda so‘zma-so‘z bor bo‘lishi
    // shart — aks holda o‘quvchini aldaydi.
    const bad: string[] = []
    for (const { ex, passage, transcript, owner } of ITEMS) {
      if (ex.kind !== 'true-false-notgiven' || ex.answer === 'notgiven' || !ex.evidence) continue
      const src = [ex.passageExcerpt ?? '', ...(passage?.paragraphs ?? []), transcript ?? ''].join(' ')
      if (!src.trim()) continue // manba testda ko‘rinmaydi — tekshirmaymiz
      // "Malika: ..." ko‘rinishidagi nutq egasi boshi ixtiyoriy.
      const ev = ex.evidence.replace(/^[A-Z][\w ]*:\s*/, '')
      if (!norm(src).includes(norm(ev))) bad.push(`${owner}/${ex.id}: evidence matnda yöq — "${ex.evidence}"`)
    }
    expectClean(bad, 'tfng evidence')
  })

  it('matching: kamida 2 juftlik, çap/öng tomonlar noyob', () => {
    const bad: string[] = []
    for (const { ex } of ITEMS) {
      if (ex.kind !== 'matching') continue
      if (ex.pairs.length < 2) bad.push(`${ex.id}: juftliklar soni ${ex.pairs.length}`)
      if (new Set(ex.pairs.map((p) => norm(p.left))).size !== ex.pairs.length) bad.push(`${ex.id}: takroriy çap tomon`)
      if (new Set(ex.pairs.map((p) => norm(p.right))).size !== ex.pairs.length) bad.push(`${ex.id}: takroriy öng tomon`)
    }
    expectClean(bad, 'matching')
  })

  it('gap-fill: böşliq soni == javoblar soni, bankda javoblar bor', () => {
    const bad: string[] = []
    for (const { ex, owner } of ITEMS) {
      if (ex.kind !== 'gap-fill') continue
      const gaps = (ex.text.match(GAP_RE) || []).length
      if (gaps !== ex.answers.length) bad.push(`${owner}/${ex.id}: ${gaps} böşliq / ${ex.answers.length} javob`)
      if (ex.answers.some((a) => !a.trim())) bad.push(`${ex.id}: böş javob`)
      if (ex.acceptAlternatives && ex.acceptAlternatives.length !== ex.answers.length)
        bad.push(`${ex.id}: alternativalar ${ex.acceptAlternatives.length} ≠ javoblar ${ex.answers.length}`)
      if (ex.wordBank?.length)
        for (const a of ex.answers)
          if (!ex.wordBank.some((b) => norm(b) === norm(a)))
            bad.push(`${ex.id}: javob “${a}” bankda yöq (${ex.wordBank.join(', ')})`)
    }
    expectClean(bad, 'gap-fill')
  })

  it('gap-fill (öqiş): javob matnda sözma-söz uçraydi', () => {
    const bad: string[] = []
    for (const { ex, passage } of ITEMS) {
      if (ex.kind !== 'gap-fill' || !passage) continue
      const body = norm(passage.paragraphs.join(' '))
      for (const a of ex.answers) if (!body.includes(norm(a)) && !body.includes(norm(a) + 's')) bad.push(`${ex.id}: javob “${a}” matnda yöq`)
    }
    expectClean(bad, 'gap-fill javoblari matnda')
  })

  it('word-order: bank = javob sözlarining aniq töplami', () => {
    const bad: string[] = []
    for (const { ex, owner } of ITEMS) {
      if (ex.kind !== 'word-order') continue
      if (ex.answer.length < 3) bad.push(`${ex.id}: javob juda qisqa (${ex.answer.length})`)
      const bank = [...ex.bank].sort()
      const ans = [...ex.answer].sort()
      for (const w of ans) if (!bank.includes(w)) bad.push(`${owner}/${ex.id}: javob sözi “${w}” bankda yöq (${ex.bank.join(', ')})`)
      if (bank.length !== ans.length) bad.push(`${owner}/${ex.id}: bank ${bank.length} ≠ javob ${ans.length} söz`)
    }
    expectClean(bad, 'word-order banki')
  })

  it('gap-fill (a / an): artikel keyin keladigan söz ovozi bilan mos', () => {
    // "a banana" / "an apple" — og'zaki til qoidasi. Eski xato: a1-ex-g5-06 da
    // "I ate ___ banana" uchun kalit `a` edi (to'g'risi `an`).
    const VOWEL = /^[aeiou]/
    const bad: string[] = []
    for (const { ex, owner } of ITEMS) {
      if (ex.kind !== 'gap-fill') continue
      const parts = ex.text.split(GAP_RE)
      ex.answers.forEach((a, i) => {
        const article = norm(a)
        if (article !== 'a' && article !== 'an') return
        // Bo'shliqdan keyin keladagi birinchi so'zni olamiz.
        const next = (parts[i + 1] ?? '').trim().split(/[^A-Za-z]/)[0] ?? ''
        if (!next) return
        const soundsVowel = VOWEL.test(next) || /^(hour|honest|honor|umbrella|egg|apple|orange|eleven|eight)/i.test(next)
        if (soundsVowel && article === 'a') bad.push(`${owner}/${ex.id}: “a ${next}” — “an” kerak`)
        if (!soundsVowel && article === 'an') bad.push(`${owner}/${ex.id}: “an ${next}” — “a” kerak`)
      })
    }
    expectClean(bad, 'a/an artikellari')
  })

  it('translation: kamida bitta qabul qilinadigan javob', () => {
    const bad: string[] = []
    for (const { ex } of ITEMS) {
      if (ex.kind !== 'translation') continue
      if (ex.accepted.length === 0) bad.push(`${ex.id}: accepted böş`)
      if (ex.accepted.some((a) => !a.trim())) bad.push(`${ex.id}: böş accepted`)
    }
    expectClean(bad, 'translation')
  })

  /* ---------------------- yangi turlar (2026-11-08) ---------------------- */

  it('yangi turlarning har biridan kamida 7 ta maşq bor', () => {
    for (const k of ['multi-select', 'dropdown-cloze', 'sequence', 'categorize', 'short-answer'] as const) {
      expect(ITEMS.filter((i) => i.ex.kind === k).length, k).toBeGreaterThanOrEqual(7)
    }
  })

  it('multi-select: kamida 2 töğri javob, hammasi emas, indekslar çegarada, variantlar noyob', () => {
    const bad: string[] = []
    for (const { ex } of ITEMS) {
      if (ex.kind !== 'multi-select') continue
      const set = new Set(ex.answerIndexes)
      if (set.size < 2) bad.push(`${ex.id}: 2 tadan kam töğri javob (bitta bölsa multiple-choice işlating)`)
      if (set.size >= ex.options.length) bad.push(`${ex.id}: hamma variant töğri — tanlov ma’nosiz`)
      if ([...set].some((i) => i < 0 || i >= ex.options.length)) bad.push(`${ex.id}: indeks çegaradan taşqarida`)
      if (new Set(ex.options.map(norm)).size !== ex.options.length) bad.push(`${ex.id}: takroriy variant`)
    }
    expectClean(bad, 'multi-select')
  })

  it('dropdown-cloze: böşliq = variantlar röyxati = javoblar; javob variantlar içida', () => {
    const bad: string[] = []
    for (const { ex } of ITEMS) {
      if (ex.kind !== 'dropdown-cloze') continue
      const gaps = (ex.text.match(GAP_RE) ?? []).length
      if (gaps !== ex.answers.length || gaps !== ex.choices.length) bad.push(`${ex.id}: ${gaps} böşliq / ${ex.choices.length} röyxat / ${ex.answers.length} javob`)
      ex.answers.forEach((a, i) => {
        const ch = ex.choices[i] ?? []
        if (!ch.includes(a)) bad.push(`${ex.id}: ${i + 1}-javob “${a}” variantlarda yöq`)
        if (ch.length < 2) bad.push(`${ex.id}: ${i + 1}-röyxatda 2 tadan kam variant`)
        if (new Set(ch).size !== ch.length) bad.push(`${ex.id}: ${i + 1}-röyxatda takror`)
      })
    }
    expectClean(bad, 'dropdown-cloze')
  })

  it('sequence: aralaş tartib — xuddi öşa elementlar, lekin töğri tartib emas', () => {
    const bad: string[] = []
    for (const { ex } of ITEMS) {
      if (ex.kind !== 'sequence') continue
      if (ex.items.length < 3) bad.push(`${ex.id}: 3 tadan kam element`)
      if (new Set(ex.items).size !== ex.items.length) bad.push(`${ex.id}: takroriy element`)
      if ([...ex.items].sort().join('|') !== [...ex.itemsShuffled].sort().join('|')) bad.push(`${ex.id}: itemsShuffled boşqa töplam`)
      if (ex.items.join('|') === ex.itemsShuffled.join('|')) bad.push(`${ex.id}: aralaş tartib javobning özi`)
      if (ex.itemsShuffled[0] === ex.items[0]) bad.push(`${ex.id}: birinçi element joyida qolgan (juda oson)`)
    }
    expectClean(bad, 'sequence')
  })

  it('categorize: 2–3 guruh, har guruhda kamida 2 element, elementlar noyob', () => {
    const bad: string[] = []
    for (const { ex } of ITEMS) {
      if (ex.kind !== 'categorize') continue
      if (ex.categories.length < 2 || ex.categories.length > 3) bad.push(`${ex.id}: ${ex.categories.length} guruh`)
      ex.categories.forEach((c, ci) => {
        if (ex.sortItems.filter((it) => it.category === ci).length < 2) bad.push(`${ex.id}: “${c}” guruhida 2 tadan kam`)
      })
      if (ex.sortItems.some((it) => it.category < 0 || it.category >= ex.categories.length)) bad.push(`${ex.id}: guruh indeksi notöğri`)
      if (new Set(ex.sortItems.map((it) => norm(it.text))).size !== ex.sortItems.length) bad.push(`${ex.id}: takroriy element`)
    }
    expectClean(bad, 'categorize')
  })

  it('short-answer (öqiş): javob matnda uçraydi va söz çegarasiga siğadi', () => {
    const bad: string[] = []
    for (const { ex, passage } of ITEMS) {
      if (ex.kind !== 'short-answer') continue
      if (ex.accepted.length === 0 || ex.accepted.some((a) => !a.trim())) bad.push(`${ex.id}: accepted böş`)
      const first = ex.accepted[0] ?? ''
      if (ex.maxWords && first.trim().split(/\s+/).length > ex.maxWords) bad.push(`${ex.id}: asosiy javob ${ex.maxWords} sözdan uzun`)
      if (passage && !norm(passage.paragraphs.join(' ')).includes(norm(first))) bad.push(`${ex.id}: “${first}” matnda yöq`)
    }
    expectClean(bad, 'short-answer')
  })

  it('mock imtihon: bölim böş emas, savol könikmasi bölimga mos', () => {
    const bad: string[] = []
    for (const s of mockExamA1.sections) {
      const hasTask = Boolean(s.writingTask || s.speakingTask)
      if (!(s.exercises.length > 0 || hasTask)) bad.push(`${s.id}: böş bölim`)
      for (const e of s.exercises) if (e.skill !== s.skill) bad.push(`${e.id}: skill=${e.skill} ≠ bölim ${s.skill}`)
    }
    expectClean(bad, 'mock imtihon')
  })
})

describe.each(['A0', 'A2', 'B1', 'B2', 'C1'] as const)('%s kontenti — tuzilma (A1 bilan bir xil)', (LVL) => {
  const a2 = getBundle(LVL)
  const lvl = LVL.toLowerCase()
  it(`${LVL} yuklangan`, () => {
    expect(LOADED_LEVELS).toContain(LVL)
    expect(a2.days.length).toBeGreaterThan(0)
  })
  it('har kun: 12 söz + 5 glossariy, grammatika, öqiş, tinglaş, yoziş, 3 gapiriş, kun testi', () => {
    const bad: string[] = []
    for (const d of a2.days) {
      const ids = (skill: string) => d.sections.find((s) => s.skill === skill)?.itemIds ?? []
      if (ids('vocabulary').length !== 12) bad.push(`${d.id}: luğat ${ids('vocabulary').length} ≠ 12`)
      const rd = a2.reading.find((r) => r.id === ids('reading')[0])
      if (!rd || (rd.glossary ?? []).length !== 5) bad.push(`${d.id}: öqiş matni yoki 5 ta glossariy yöq`)
      if (!a2.grammar.some((g) => g.id === ids('grammar')[0])) bad.push(`${d.id}: grammatika mavzusi yöq`)
      if (!a2.listening.some((l) => l.id === ids('listening')[0])) bad.push(`${d.id}: tinglaş yöq`)
      if (!a2.writing.some((w) => w.id === ids('writing')[0])) bad.push(`${d.id}: yoziş yöq`)
      if (ids('speaking').length !== 3) bad.push(`${d.id}: gapiriş ${ids('speaking').length} ≠ 3`)
      if (!d.sectionTest || d.sectionTest.exercises.length < 8) bad.push(`${d.id}: kun testi 8 savoldan kam`)
      for (const id of [...ids('vocabulary')]) if (!a2.vocab.some((v) => v.id === id)) bad.push(`${d.id}: söz ${id} topilmadi`)
    }
    expectClean(bad, `${LVL} kun tuzilmasi`)
  })
  it(`${LVL} maşqlari darajasi ${LVL}, IDlari ${lvl}- bilan boşlanadi`, () => {
    const exs = [...a2.grammar, ...a2.reading, ...a2.listening].flatMap((x) => x.exercises).concat(a2.tests.flatMap((t) => t.exercises))
    const bad = exs.filter((e) => e.level !== LVL || !e.id.startsWith(`${lvl}-`)).map((e) => e.id)
    expectClean(bad, `${LVL} darajasi / ID`)
  })
  it('audio fayli yöq tinglaşlar pleyersiz (soxta audio yöq)', () => {
    const bad = a2.listening.filter((l) => !l.audio.fileAvailable && l.audio.src !== '').map((l) => l.id)
    expectClean(bad, 'fayli yöq audio uçun src böş bölişi kerak')
  })
})

describe('kun testi daraja imtihoniga aralaştirilgan holda boradi', () => {
  it.each(LOADED_LEVELS)('%s: kun içidagi test röyxatdagi test bilan bir xil', (level) => {
    const b = getBundle(level)
    for (const d of b.days) expect(d.sectionTest, d.id).toEqual(b.tests.find((t) => t.id === d.sectionTest?.id))
  })
})
