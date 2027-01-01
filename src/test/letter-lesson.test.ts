/**
 * A harfi darsi: kontent yaxlitligi va dars mantig'i (tartib, birinchi natija,
 * dalillar, keyingi qadam, takrorlash).
 */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LETTER_ART, LETTER_AUDIO, LETTER_LESSONS, LETTER_SKILLS, allLetterItems, findLetterAudio, findLetterItem, ipaOf, lessonAudioIds, type LetterItem, type LetterLesson } from '../content/a0/letters'
import { findExercise } from '../content'
import { eventOf, letterDoneKey } from '../lib/learningEvents'
import { answerRecord, completesTask, dueSkills, firstWrongOption, letterDone, letterQuestion, newAttemptId, newRun, nextLetterLesson, nextPosition, optionLabel, optionsInOrder, practiceStepFor, practiceSummary, reshuffle, skillStates } from '../lib/letterLesson'
import { reducer } from '../lib/reducer'
import { emptyData, type AppData, type LetterRun } from '../lib/types'

const lesson = LETTER_LESSONS[0]!
/** Takrorlanadigan «tasodif»: testlar har safar bir xil. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const T0 = Date.now()
/** Sözning tekşiriladigan harfi: birinçisi, x da oxirgisi. */
const letterIn = (l: LetterLesson, word: string) => (l.lower.includes('x') && word.endsWith('x') ? 'x' : word[0]!)
const lettersOf = (l: LetterLesson) => l.book.flatMap((c) => (c.kind === 'letter' ? c.letters : []))

/** Javob berish: hodisa reducerga ketadi, dars holati yangilanadi. */
function answer(data: AppData, run: LetterRun, item: LetterItem, correct: boolean, mode: 'practice' | 'test' | 'review' = 'test', helped = false): { data: AppData; run: LetterRun } {
  const optionId = correct ? item.answerId : item.options.find((o) => o.id !== item.answerId)!.id
  const states = skillStates(lesson, data.attempts, run.attemptId)
  const record = answerRecord({ lesson, run, item, optionId, mode, helped, secondsSpent: 3, at: T0 + run.seq, completes: mode === 'test' && completesTask(states, item.skill) ? 'task' : null })
  return {
    data: reducer(data, { type: 'letter-event', record, skill: item.skill }),
    run: { ...run, seq: run.seq + 1, ...(mode === 'review' ? {} : nextPosition(lesson, run, states)) },
  }
}

describe.each(LETTER_LESSONS.map((l) => [l.titleUz, l] as const))('kontent: %s', (_, lesson) => {
  const items = allLetterItems(lesson)

  it('har savolda barqaror ID, bitta kalit, yordam va izoh bor', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
    for (const i of items) {
      expect(i.id).toMatch(/^(a0-ex-p|a[12]-ex-m)\d-/)
      expect(i.id).not.toContain(':')
      expect(i.options.map((o) => o.id), i.id).toEqual(i.options.map((_, n) => `o${n + 1}`))
      expect(i.options.filter((o) => o.id === i.answerId), i.id).toHaveLength(1)
      const labels = i.options.map(optionLabel)
      expect(new Set(labels).size, `${i.id}: takror variant`).toBe(labels.length)
      expect(labels.every(Boolean), i.id).toBe(true)
      expect(i.hintUz.length, i.id).toBeGreaterThan(20)
      expect(i.whyUz.length, i.id).toBeGreaterThan(15)
      expect(findExercise(i.id), `${i.id} umumiy mashq bilan to'qnashdi`).toBeUndefined()
    }
  })

  it('test savoli mashq yoki tiklanish savolining aynan o‘zi emas', () => {
    const sig = (i: LetterItem) => [i.promptUz, i.audioId, ...i.options.map(optionLabel).sort()].join('|')
    const test = lesson.test.flatMap((t) => t.items).map(sig)
    const other = [...lesson.practice.flatMap((s) => (s.kind === 'item' ? [s.item] : [])), ...lesson.recovery].map(sig)
    expect(new Set(test).size).toBe(test.length)
    expect(test.filter((s) => other.includes(s))).toEqual([])
  })

  it('test to‘rt ko‘nikmani qamraydi, har biriga teng variantli zaxira savol bor', () => {
    expect(lesson.test.map((t) => t.skill)).toEqual([...LETTER_SKILLS])
    for (const t of lesson.test) {
      expect(t.items.length).toBeGreaterThanOrEqual(3)
      expect(t.items.every((i) => i.skill === t.skill)).toBe(true)
      expect(new Set(t.items.map((i) => i.options.length)).size, t.skill).toBe(1)
    }
    expect(lesson.recovery.length).toBeGreaterThanOrEqual(3)
    expect(lesson.recovery.length).toBeLessThanOrEqual(8)
  })

  it('savol matni javobni oshkor qilmaydi', () => {
    const names = lettersOf(lesson).map((x) => ipaOf(x.audioId))
    for (const i of items) {
      const key = i.options.find((o) => o.id === i.answerId)!
      if (key.audioId && !key.text) expect(names.reduce((t, n) => t.replace(n, ''), i.promptUz + i.hintUz), i.id).not.toContain(findLetterAudio(key.audioId)!.ipa)
    }
    for (const t of lesson.test)
      for (const i of t.items) {
        if (i.audioId) expect(i.promptUz.split(/[^\p{L}\p{N}]+/u), i.id).not.toContain(findLetterAudio(i.audioId)!.transcript)
        const key = i.options.find((o) => o.id === i.answerId)!.text
        if (key) expect(`${lesson.moduleUz} ${lesson.headingUz} ${i.promptUz}`.split(/[^\p{L}\p{N}]+/u), i.id).not.toContain(key)
      }
  })

  it('audio reyestri to‘liq: fayl, transkript, IPA, manba, huquq; nomi neytral', () => {
    expect(new Set(LETTER_AUDIO.map((a) => a.id)).size).toBe(LETTER_AUDIO.length)
    for (const a of LETTER_AUDIO) {
      expect(a.src).toMatch(/^audio\/a0-p1-\d{2,3}-k\.(wav|mp3)$/)
      expect(existsSync(`public/${a.src}`), a.src).toBe(true)
      expect(readFileSync(`public/${a.src}`).toString('latin1', 0, 4), a.src).toMatch(/^(RIFF|ID3|\xff[\xe2-\xfb])/)
      for (const v of [a.transcript, a.ipa, a.source, a.rights, a.voiceLabelUz, a.offlineUz]) expect(v.length, a.id).toBeGreaterThan(0)
    }
    expect([...new Set(LETTER_LESSONS.flatMap(lessonAudioIds))].sort()).toEqual(LETTER_AUDIO.map((a) => a.id).sort())
  })

  it('so‘z rasmi bor, savol ID si boshqa darsda takrorlanmaydi', () => {
    for (const c of lesson.book) if (c.kind === 'word') expect(LETTER_ART[c.wordEn]?.length, c.wordEn).toBeGreaterThan(0)
    const others = new Set(LETTER_LESSONS.filter((l) => l !== lesson).flatMap(allLetterItems).map((i) => i.id))
    expect(items.filter((i) => others.has(i.id))).toEqual([])
  })

  it('audio savolida variant yozuvi savolga mos: harf nomi, so‘z boshi va qo‘sh tovush IPA bilan tekshiriladi', () => {
    if (!lesson.id.startsWith('a0-p1-letter-')) return
    const name = ipaOf(lettersOf(lesson)[0]!.audioId).slice(1, -1)
    const short = ipaOf((lesson.book.find((c) => c.kind === 'word') as { soundAudioId: string }).soundAudioId).slice(1, -1)
    const ipa = (id?: string) => findLetterAudio(id)!.ipa.replace('ˈ', '')
    for (const i of items) {
      const key = i.options.find((o) => o.id === i.answerId)!
      if (i.skill === 'sound') {
        expect(ipa(key.audioId), i.id).toBe(short)
        expect(ipa(i.audioId).startsWith(short), i.id).toBe(true)
      }
      if (i.skill === 'contrast' && i.audioId) expect(ipa(i.audioId), i.id).toContain(ipa(key.audioId))
      if (i.skill === 'contrast' && !i.audioId)
        for (const o of i.options) expect(ipa(o.audioId).includes(name), `${i.id}/${o.text}`).toBe(o === key)
    }
  })
})

describe.each(LETTER_LESSONS.filter((l) => l.id.startsWith('a0-p1-set-')).map((l) => [l.titleUz, l] as const))('undoş harflar: %s', (_, lesson) => {
  it('har harfning öz kartasi bor; harf nomi va söz boşi savollarining kaliti yozuvga mos', () => {
    const letters = lettersOf(lesson)
    expect(letters.map((x) => x.upper).join('')).toBe(lesson.upper)
    expect(letters.map((x) => x.lower).join('')).toBe(lesson.lower)
    expect(lesson.book.flatMap((c) => (c.kind === 'word' ? [letterIn(lesson, c.wordEn)] : [])).join('')).toBe(lesson.lower)
    for (const i of allLetterItems(lesson)) {
      const key = i.options.find((o) => o.id === i.answerId)!
      const said = findLetterAudio(i.audioId)?.transcript
      // Harf nomi: «C» yoki «C, as in cat.»; söz boşi: «clock» -> C
      if (said && (i.skill === 'name' || i.skill === 'sound')) expect(key.text, i.id).toBe((i.skill === 'name' ? said[0]! : letterIn(lesson, said)).toUpperCase())
    }
  })

  it('ikki xil eşitiliş: kalit yozuvning IPA siga mos', () => {
    // [maxsus tovuş, oddiy tovuş]: qaysi yozuv qaysi javobga tegişli ekani imlodan emas, IPA dan tekşiriladi
    const RULES: Record<string, [RegExp, RegExp]> = { bcd: [/s/, /k/], fgh: [/dʒ/, /ɡ/], jkl: [/^n/, /k/], mnp: [/f/, /p/], qrs: [/z/, /s/], tvw: [/^w/, /^v/], xyz: [/aɪ$/, /^j/] }
    const [special, plain] = RULES[lesson.lower]!
    const ipa = (id?: string) => findLetterAudio(id)!.ipa.replaceAll('ˈ', '')
    const labels = new Set<string>()
    for (const i of allLetterItems(lesson).filter((x) => x.skill === 'contrast')) {
      const key = i.options.find((o) => o.id === i.answerId)!
      if (i.audioId) {
        expect(ipa(i.audioId), i.id).toMatch(special)
        labels.add(key.text!)
      } else for (const o of i.options) expect(ipa(o.audioId), `${i.id}/${o.id}`).toMatch(o === key ? special : plain)
    }
    expect(labels.size).toBe(1)
  })
})

const REVIEWS = LETTER_LESSONS.filter((l) => /^a0-p1-(mix-\d|final)$/.test(l.id))

describe.each(REVIEWS.map((l) => [l.titleUz, l] as const))('aralaş takror: %s', (_, lesson) => {
  it('kalit yozuvning özidan çiqadi, eşitib ajratib bölmaydigan variant yöq', () => {
    // Bitta tovuşni beradigan harflar bir savolda uçraşmaydi: söz boşidagi /k/ ham C, ham K böla oladi
    const SAME = ['CK', 'CS', 'KQ', 'CQ', 'GJ', 'XS']
    for (const i of allLetterItems(lesson)) {
      const key = i.options.find((o) => o.id === i.answerId)!
      const said = findLetterAudio(i.audioId)?.transcript
      if (i.skill === 'contrast') expect(key.text!.toUpperCase().split('').join(', '), i.id).toBe(said)
      if (i.skill === 'name' && said) expect(key.text, i.id).toBe(said[0])
      if (i.skill === 'name' && !said) expect(i.promptUz, i.id).toContain(` ${findLetterAudio(key.audioId)!.transcript} harfining`)
      if (i.skill === 'sound') {
        expect(key.text, i.id).toBe((i.promptUz.includes('tugaydi') ? said!.at(-1)! : said![0]!).toUpperCase())
        const shown = i.options.map((o) => o.text).join('')
        for (const s of SAME) expect(shown.includes(s[0]!) && shown.includes(s[1]!), `${i.id}: ${s}`).toBe(false)
      }
    }
  })

  it('faqat ötilgan harflar qatnaşadi', () => {
    const before = LETTER_LESSONS.slice(0, LETTER_LESSONS.indexOf(lesson)).filter((l) => !REVIEWS.includes(l))
    const known = new Set(before.map((l) => l.upper).join(''))
    for (const i of allLetterItems(lesson)) for (const o of i.options) for (const c of (o.text ?? findLetterAudio(o.audioId)!.transcript).toUpperCase().replace(/ /g, '')) expect(known.has(c), `${i.id}: ${c}`).toBe(true)
  })
})

it('yakuniy testning mashq qismi 26 harfning har birini bir martadan söraydi', () => {
  const asked = LETTER_LESSONS.find((l) => l.id === 'a0-p1-final')!.practice.flatMap((s) => (s.kind === 'item' && s.item.skill !== 'contrast' ? [s.item.options.find((o) => o.id === s.item.answerId)!.text!.toUpperCase()] : []))
  expect([...asked].sort().join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
})

describe.each(LETTER_LESSONS.filter((l) => l.id.startsWith('a0-p2-')).map((l) => [l.titleUz, l] as const))('tovuşlar: %s', (_, lesson) => {
  const ipa = (en: string) => LETTER_AUDIO.find((a) => a.wordId === en)!.ipa
  const vowel = (en: string) => /[æɛɪɑʌ]|iː|uː|eɪ/.exec(ipa(en))![0]
  const START: [string, RegExp][] = [['sh', /^ʃ/], ['ch', /^tʃ/], ['th', /^[θð]/], ['s', /^s/], ['t', /^t(?!ʃ)/], ['d', /^d(?!ʒ)/], ['z', /^z/], ['w', /^w/], ['v', /^v/]]

  it('kalit yozuvning talaffuziga mos va yagona', () => {
    for (const i of allLetterItems(lesson)) {
      const key = i.options.find((o) => o.id === i.answerId)!.text
      const said = findLetterAudio(i.audioId)?.transcript
      const options = i.options.map((o) => o.text!)
      if (i.skill === 'name') {
        const spelled = /: (.+?)\. Qaysi/.exec(i.promptUz)?.[1]?.replaceAll(' – ', '') ?? /«(.+?)»/.exec(i.promptUz)![1]
        expect(findLetterAudio(i.options.find((o) => o.id === i.answerId)!.audioId)!.transcript, i.id).toBe(spelled)
      } else if (i.promptUz.includes('unli tovuş xuddi')) expect(options.filter((o) => vowel(o) === vowel(said!)), i.id).toEqual([key])
      else if (i.promptUz.includes('neçta')) expect(key, i.id).toBe(`${ipa(said!).replaceAll('ː', '').length} ta`)
      else if (i.promptUz.includes('th qanday')) expect(key!.startsWith('Jarangli'), i.id).toBe(ipa(said!).includes('ð'))
      else if (i.promptUz.includes('(inglizça yozuvda sh)')) expect(key, i.id).toBe(/^ʃ/.test(ipa(said!)) ? 'Boşida' : /[^t]ʃ$/.test(ipa(said!)) ? 'Oxirida' : 'Bu sözda yöq')
      else if (i.promptUz.includes('boşlanadi')) expect(START.filter(([l, re]) => options.includes(l) && re.test(ipa(said!))).map(([l]) => l), i.id).toEqual([key])
      else if (i.promptUz.includes('tugaydi')) expect(options.filter((o) => said!.endsWith(o)), i.id).toEqual([key])
      else if (i.promptUz.includes('Örtasida')) expect(said!.slice(1, -1), i.id).toBe(key)
      else if (said) expect(key, i.id).toBe(said)
    }
  })
})

it('A0.2 yakuniy testidagi kamida beşta söz oldingi darslarda uçramaydi', () => {
  const last = LETTER_LESSONS.find((l) => l.id === 'a0-p2-final')!
  const before = new Set(LETTER_LESSONS.slice(0, LETTER_LESSONS.indexOf(last)).flatMap(lessonAudioIds))
  const read = allLetterItems(last).filter((i) => i.skill === 'name').map((i) => i.options.find((o) => o.id === i.answerId)!.audioId!)
  expect(read.filter((id) => !before.has(id)).length).toBeGreaterThanOrEqual(5)
})

describe('A0.3: narx va yakuniy test', () => {
  const NUMBERS: Record<string, number> = { five: 5, ten: 10, twelve: 12, fifteen: 15, eighteen: 18, twenty: 20 }
  const items = LETTER_LESSONS.filter((l) => l.id.startsWith('a0-p3-')).flatMap(allLetterItems)

  it('eşitilgan son va narsa faqat kalitda töğri keladi', () => {
    let checked = 0
    for (const i of items.filter((x) => x.audioId && x.id.includes('-price-'))) {
      const words = findLetterAudio(i.audioId)!.transcript.toLowerCase().split(/[^\p{L}]+/u)
      const n = words.map((w) => NUMBERS[w]).find(Boolean)
      const key = i.options.find((o) => o.id === i.answerId)!
      if (n) expect(key.text, i.id).toContain(`${n} 000`)
      if (key.art) expect(i.options.filter((o) => words.includes(o.art!)), i.id).toEqual([key])
      checked++
    }
    expect(checked).toBe(18)
  })

  it('variant rasmi çizilgan', () => {
    for (const o of items.flatMap((i) => i.options)) if (o.art) expect(LETTER_ART[o.art]?.length, o.art).toBeGreaterThan(0)
  })
})

describe('A1 «Yangi taniş»: eşitilgan joy, kun va vaqt', () => {
  const HOURS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
  const WORDS: [RegExp, RegExp][] = [
    [/Monday/, /Duşanba/], [/Tuesday/, /Seşanba/], [/Friday/, /juma/], [/Saturday/, /Şanba/], [/Sunday/, /Yakşanba/],
    [/park/, /boğ/], [/café/, /kafe/], [/station/, /vokzal/i], [/office/, /ofis/], [/the bank/, /bank/i], [/museum/, /muzey/], [/bus stop/, /bekat/], [/library/, /kutubxona/i],
    [/in front of/, /oldida/], [/behind/, /orqasida/], [/next to/, /yonida/],
  ]
  /** «at half past five» -> 5:30. */
  const clock = (said: string) => {
    const [, part, h] = /at (half past |a quarter past |a quarter to )?(\w+)\.$/.exec(said)!
    const hour = HOURS.indexOf(h!) + 1
    return part?.startsWith('half') ? `${hour}:30` : part?.endsWith('past ') ? `${hour}:15` : part ? `${hour - 1}:45` : `${hour}:00`
  }

  it('kalit yozuvga har jihatdan mos, qolgan variantlarning birortasi mos emas', () => {
    const items = LETTER_LESSONS.filter((l) => /^a1-m2-(pass-on|final)$/.test(l.id)).flatMap(allLetterItems)
    const timed = items.filter((i) => / at (half|a quarter|\w+\.$)/.test(findLetterAudio(i.audioId)?.transcript ?? ''))
    expect(timed).toHaveLength(18)
    for (const i of timed) {
      const said = findLetterAudio(i.audioId)!.transcript
      const hour = (o: string) => (/\d+:\d\d/.exec(o)?.[0] ?? `${/soat (\d+)/i.exec(o)![1]}:00`)
      const fits = (o: string) => hour(o) === clock(said) && (i.skill === 'case' || WORDS.every(([en, uz]) => !en.test(said) || uz.test(o)))
      expect(i.options.filter((o) => fits(o.text!)).map((o) => o.id), i.id).toEqual([i.answerId])
    }
  })
})

describe('A1 «Kundalik ehtiyoj»: eşitilgan son, joy va tartib', () => {
  const NUM: Record<string, number> = { two: 2, five: 5, eight: 8, nine: 9, twelve: 12, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, 'twenty-five': 25, thirty: 30, forty: 40, 'forty-two': 42, fifty: 50, sixty: 60, 'sixty-five': 65 }
  const WORDS: [RegExp, RegExp][] = [
    [/market/, /bozor/i], [/hospital/, /kasalxona/i], [/museum/, /muzey/i], [/library/, /kutubxona/], [/park/, /boğ/], [/school/, /maktab/], [/the bank/, /bankda/],
    [/next stop/, /keyingi/i], [/last stop/, /oxirgi/i], [/second stop/, /ikkinçi/], [/third stop/, /Uçinçi/],
    [/one tablet/, / 1 ta$/], [/two tablets/, / 2 ta$/], [/once a day/, /Kuniga 1 marta/], [/twice a day/, /Kuniga 2 marta/], [/three times/, /Kuniga 3 marta/], [/before/, /oldin/], [/after/, /keyin/], [/at night/, /Keçasi/],
  ]

  it('kalit yozuvga har jihatdan mos, qolgan variantlarning birortasi mos emas', () => {
    const items = LETTER_LESSONS.filter((l) => l.id.startsWith('a1-m3-')).flatMap(allLetterItems)
    const heard = items.filter((i) => /^(That’s|Take|Get off)/.test(findLetterAudio(i.audioId)?.transcript ?? ''))
    expect(heard).toHaveLength(42)
    for (const i of heard) {
      const said = findLetterAudio(i.audioId)!.transcript
      const n = /(?:number|That’s) (\S+?)\.?(?: |$)/.exec(said)?.[1]
      if (n) expect(NUM[n], n).toBeDefined()
      const fits = (o: string) => (!n || o.startsWith(`${NUM[n]}-`) || o.startsWith(`${NUM[n]} 000`)) && WORDS.every(([en, uz]) => !en.test(said) || uz.test(o))
      expect(i.options.filter((o) => fits(o.text!)).map((o) => o.id), i.id).toEqual([i.answerId])
    }
  })
})

describe('A1 «Joy va vaqt»: eşitilgan vaqt, yöl raqami va yönaliş', () => {
  const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, 'thirty-five': 35, forty: 40, 'forty-five': 45, fifty: 50 }
  const WORDS: [RegExp, RegExp][] = [
    [/left/, /çap/i], [/right/, /öng/i], [/straight ahead/, /Töğri/], [/first street/, /birinçi/], [/second street/, /ikkinçi/],
    [/past the/, /ötib/], [/Go to the/, /borib/], [/bank/, /bank/i], [/school/, /maktab/i], [/park/, /boğ/i], [/museum/, /muzey/i], [/bridge/, /köprik/i], [/market/, /bozor/i], [/library/, /kutubxona/], [/station/, /vokzal/i],
  ]

  it('kalit yozuvga har jihatdan mos, qolgan variantlarning birortasi mos emas', () => {
    const items = LETTER_LESSONS.filter((l) => l.id.startsWith('a1-m4-')).flatMap(allLetterItems)
    const heard = items.filter((i) => /^(The (train|bus|plane) |Turn|Go|Take)/.test(findLetterAudio(i.audioId)?.transcript ?? ''))
    expect(heard).toHaveLength(42)
    for (const i of heard) {
      const said = findLetterAudio(i.audioId)!.transcript
      const [, h, m] = /leaves at (\S+) ([a-z-]+)/.exec(said) ?? []
      const track = /platform ([a-z]+)/.exec(said)?.[1]
      const fits = (o: string) =>
        (!h || new RegExp(`(^|\\s)${NUM[h]}:${NUM[m!]}\\b`).test(o)) && (!track || new RegExp(`(^|\\s)${NUM[track]}-yöl`).test(o)) && (h !== undefined || track !== undefined || WORDS.every(([en, uz]) => !en.test(said) || uz.test(o)))
      expect(i.options.filter((o) => fits(o.text!)).map((o) => o.id), i.id).toEqual([i.answerId])
    }
  })
})

describe('A2 «Uçraşuvni kelişiş»: özgargan vaqt va joy', () => {
  const HOURS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
  const DAYS: [RegExp, RegExp][] = [[/Monday/, /Duşanba/], [/Tuesday/, /Seşanba/], [/Wednesday/, /Çorşanba/], [/Thursday/, /Payşanba/], [/Friday/, /Juma/], [/Saturday/, /^Şanba/], [/Sunday/, /Yakşanba/], [/tomorrow/, /Ertaga/]]
  const PLACES: [RegExp, RegExp][] = [[/park/, /Boğ/], [/museum/, /Muzey/], [/market/, /Bozor/], [/cinema/, /Kinoteatr/], [/room five/, /Beşinçi xona/]]
  /** Kuçda qolmagan vaqt: rad etilgan, film boşlanişi yoki ketiş vaqti. */
  const GONE = /not at \w+|isn’t at \w+|can’t come at \w+|The film (is|starts) at (quarter to )?\w+|leave at \w+|Tuesday and |Please call me tomorrow morning/g
  const TIME = / at (half past |quarter past |quarter to )?(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g
  const items = LETTER_LESSONS.filter((l) => l.id.startsWith('a2-m2-')).flatMap(allLetterItems)
  const said = (i: (typeof items)[number]) => findLetterAudio(i.audioId)!.transcript

  it('kun va soat: kuçda qolgan bitta vaqt faqat kalitga mos', () => {
    const timed = items.filter((i) => /Kun va soatni toping|kundaligingizga yozasiz/.test(i.promptUz))
    expect(timed).toHaveLength(12)
    for (const i of timed) {
      const text = said(i).replace(GONE, '')
      const times = [...text.matchAll(TIME)]
      expect(times, said(i)).toHaveLength(1)
      const hour = HOURS.indexOf(times[0]![2]!) + 1
      const part = times[0]![1]
      const clock = part?.startsWith('half') ? `${hour}:30` : part === 'quarter past ' ? `${hour}:15` : part ? `${hour - 1}:45` : `${hour}:00`
      const fits = (o: string) => ` ${o}`.endsWith(` ${clock}`) && !/ertalab/.test(o) && (!o.includes(',') || DAYS.every(([en, uz]) => !en.test(text) || uz.test(o)))
      expect(i.options.filter((o) => fits(o.text!)).map((o) => o.id), i.id).toEqual([i.answerId])
    }
  })

  it('joy: uçraşuv joyi faqat kalitga mos', () => {
    const where = items.filter((i) => /Qayerga borasiz/.test(i.promptUz))
    expect(where).toHaveLength(6)
    for (const i of where) {
      const place = /(?:Let’s meet|See you on Thursday|meeting is) (?:at the|in) (room five|\w+)/.exec(said(i))![1]!
      const uz = PLACES.find(([en]) => en.test(place))![1]
      expect(i.options.filter((o) => uz.test(o.text!)).map((o) => o.id), i.id).toEqual([i.answerId])
    }
  })
})

describe('urinish va variantlar tartibi', () => {
  it('tartib bir marta aralashadi, qayta ochilganda o‘zgarmaydi, kalit ID bo‘yicha qoladi', () => {
    const orders = new Set<string>()
    for (let s = 1; s <= 40; s++) {
      const run = newRun(lesson, 'x', seeded(s))
      const reopened = JSON.parse(JSON.stringify(run)) as LetterRun
      for (const i of allLetterItems(lesson)) {
        const shown = optionsInOrder(i, run)
        expect(shown.map((o) => o.id).sort()).toEqual(i.options.map((o) => o.id))
        expect(optionsInOrder(i, reopened)).toEqual(shown)
        expect(shown.filter((o) => o.id === i.answerId)).toHaveLength(1)
      }
      orders.add(run.order[lesson.test[0]!.items[0]!.id]!.join())
    }
    expect(orders.size).toBe(6)
  })

  it('kontent o‘zgarib saqlangan ID topilmasa asl tartib ko‘rsatiladi', () => {
    const item = lesson.recovery[0]!
    const run = newRun(lesson, 'x')
    expect(optionsInOrder(item, { ...run, order: { [item.id]: ['o1', 'o9'] } })).toEqual(item.options)
    expect(optionsInOrder(item, { ...run, order: {} })).toEqual(item.options)
  })

  it('tiklanish mashqi boshqa savollar tartibini o‘zgartirmaydi', () => {
    const run = newRun(lesson, 'x', seeded(5))
    const again = reshuffle(run, lesson.recovery, seeded(9))
    for (const i of allLetterItems(lesson)) if (!lesson.recovery.includes(i)) expect(again.order[i.id]).toEqual(run.order[i.id])
  })

  it('urinish ID si takrorlanmaydi va hodisa ID sini buzmaydi', () => {
    const ids = Array.from({ length: 500 }, () => newAttemptId(T0))
    expect(new Set(ids).size).toBe(500)
    expect(ids.every((i) => /^[a-z0-9]{12,}$/.test(i))).toBe(true)
  })
})

describe('dars yo‘li', () => {
  it('navbatdagi harf darsi: birinchi yakunlanmagani, hammasi tugasa birinchisi', () => {
    const a0 = LETTER_LESSONS.filter((l) => l.level === 'A0')
    const done = (n: number) => Object.fromEntries(a0.slice(0, n).map((l) => [letterDoneKey(l.id), 100]))
    expect(nextLetterLesson({}).id).toBe('a0-p1-letter-a')
    expect(nextLetterLesson(done(2)).id).toBe('a0-p1-letter-i')
    expect(nextLetterLesson(done(a0.length)).id).toBe('a0-p1-letter-a')
    expect(nextLetterLesson({}, 'A1').id).toBe('a1-m2-meet')
    expect(nextLetterLesson({}, 'A2').id).toBe('a2-m2-voice-message')
  })

  it('darslik → mashq → test → natija', () => {
    let run = newRun(lesson, 'x')
    const none = skillStates(lesson, [], 'x')
    const seen: string[] = []
    for (let n = 0; n < 40 && run.part !== 'result'; n++) {
      seen.push(run.part)
      run = { ...run, ...nextPosition(lesson, run, none) }
    }
    expect(seen).toEqual([...lesson.book.map(() => 'book'), ...lesson.practice.map(() => 'practice'), ...lesson.test.map(() => 'test')])
  })

  it('to‘rtta mustaqil javob darsni yakunlaydi; mukofot belgisi faqat oxirgisida', () => {
    let s = { data: emptyData('u'), run: { ...newRun(lesson, 'x'), part: 'test' as const, step: 0 } as LetterRun }
    for (const t of lesson.test) {
      expect(letterDone(s.data.path.passedTests, lesson.id)).toBe(false)
      s = answer(s.data, s.run, t.items[0]!, true)
    }
    expect(s.run.part).toBe('result')
    expect(letterDone(s.data.path.passedTests, lesson.id)).toBe(true)
    expect(s.data.attempts.map((a) => eventOf(a)!.completes)).toEqual([null, null, null, 'task'])
  })

  it('birinchi natija keyingi savol bilan almashtirilmaydi, dars dalil yig‘ilganda yakunlanadi', () => {
    let s = { data: emptyData('u'), run: { ...newRun(lesson, 'x'), part: 'test' as const, step: 0 } as LetterRun }
    lesson.test.forEach((t, i) => {
      s = answer(s.data, s.run, t.items[0]!, i !== 2)
    })
    let st = skillStates(lesson, s.data.attempts, 'x')
    expect(st.map((x) => x.first)).toEqual(['independent', 'independent', 'wrong', 'independent'])
    expect(st[2]).toMatchObject({ proven: false, next: lesson.test[2]!.items[1], last: lesson.test[2]!.items[0] })
    expect(letterDone(s.data.path.passedTests, lesson.id)).toBe(false)

    s = answer(s.data, { ...s.run, part: 'test', step: 2 }, st[2]!.next, true)
    st = skillStates(lesson, s.data.attempts, 'x')
    expect(st[2]).toMatchObject({ first: 'wrong', proven: true })
    expect(s.run.part).toBe('result')
    expect(letterDone(s.data.path.passedTests, lesson.id)).toBe(true)
  })

  it('ovozi ochilmay qoldirilgan savol «dalil yetarli emas» bo‘lib qoladi', () => {
    let s = { data: emptyData('u'), run: { ...newRun(lesson, 'x'), part: 'test' as const, step: 0 } as LetterRun }
    s = answer(s.data, s.run, lesson.test[0]!.items[0]!, true)
    s.run = { ...s.run, ...nextPosition(lesson, s.run, skillStates(lesson, s.data.attempts, 'x')) }
    expect(s.run.step).toBe(2)
    expect(skillStates(lesson, s.data.attempts, 'x')[1]).toMatchObject({ first: 'none', proven: false, last: null })
    expect(s.data.attempts).toHaveLength(1)
  })

  it('natijadan mashqqa qaytilganda faqat o‘sha ko‘nikma savollari beriladi', () => {
    const answered = skillStates(lesson, [], 'x').map((x) => ({ ...x, first: 'wrong' as const }))
    let run: LetterRun = { ...newRun(lesson, 'x'), part: 'practice', step: practiceStepFor(lesson, 'name') }
    const skills: string[] = []
    while (run.part === 'practice') {
      const step = lesson.practice[run.step]!
      if (step.kind === 'item') skills.push(step.item.skill)
      run = { ...run, ...nextPosition(lesson, run, answered) }
    }
    expect(skills).toEqual(['name', 'name'])
    expect(run.part).toBe('result')
  })

  it('mashqda birinchi xato eslab qolinadi, yakunlangach tozalanadi; hisob birinchi urinish bo‘yicha', () => {
    const item = lesson.practice.flatMap((s) => (s.kind === 'item' && s.mode === 'practice' ? [s.item] : []))[0]!
    const wrong = item.options.find((o) => o.id !== item.answerId)!.id
    let s = { data: emptyData('u'), run: newRun(lesson, 'x') }
    s = answer(s.data, s.run, item, false, 'practice')
    expect(firstWrongOption(s.data.attempts, 'x', item)).toBe(wrong)
    expect(firstWrongOption(s.data.attempts, 'boshqa', item)).toBeNull()
    s = answer(s.data, s.run, item, true, 'practice', true)
    expect(firstWrongOption(s.data.attempts, 'x', item)).toBeNull()
    expect(s.data.attempts.map((a) => a.partial)).toEqual([0, 0.5])
    expect(practiceSummary(lesson, s.data.attempts, 'x')).toEqual({ solved: 0, total: 5 })
    s = answer(s.data, s.run, item, false, 'practice')
    s = answer(s.data, s.run, item, false, 'practice')
    expect(firstWrongOption(s.data.attempts, 'x', item)).toBeNull()
  })
})

describe('takrorlash', () => {
  it('xato ko‘nikma vaqti kelganda boshqa savol bilan chiqadi, to‘g‘ri javobdan keyin uzoqlashadi', () => {
    let s = { data: emptyData('u'), run: newRun(lesson, 'x') }
    s = answer(s.data, s.run, lesson.test[1]!.items[0]!, false)
    expect(dueSkills(lesson, s.data.srs, s.data.attempts, T0)).toEqual([])
    const later = T0 + 3 * 86_400_000
    const due = dueSkills(lesson, s.data.srs, s.data.attempts, later)
    expect(due.map((d) => [d.skill, d.item.id])).toEqual([['name', lesson.test[1]!.items[1]!.id]])
    s = answer(s.data, s.run, due[0]!.item, true, 'review')
    expect(dueSkills(lesson, s.data.srs, s.data.attempts, T0 + 1000)).toEqual([])
  })
})

describe('xatolar daftari', () => {
  it('harf savolining matni, to‘g‘ri javobi va darsi topiladi', () => {
    const t3 = findLetterItem('a0-ex-p1-t3')!.item
    expect(letterQuestion(t3.id)).toEqual({ promptUz: t3.promptUz, expected: '/æ/', whyUz: t3.whyUz, to: '/alphabet/a0-p1-letter-a', badgeUz: 'Alifbo' })
    expect(letterQuestion('a1-ex-m2-meet-t1')).toMatchObject({ to: '/alphabet/a1-m2-meet', badgeUz: 'Qisqa dars' })
    expect(letterQuestion('a1-ex-1')).toBeNull()
  })
})
