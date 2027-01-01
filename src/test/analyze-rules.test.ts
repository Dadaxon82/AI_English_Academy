/**
 * Qoidaviy tahlil dvigatelining regressiyalari.
 *
 * Ikkita asosiy xato tekshiriladi:
 *  1) to'g'ri A1 matniga soxta "agreement" xatolari chiqmasligi
 *     ("I go to school" — birinchi shaxs, fe'l o'zgarmaydi);
 *  2) `mustInclude` naqshlari matning boshida/oxirida turmasa ham
 *     topilishi (eski holatda `^ ... $` ancheri tufayli 12 ta naqsh
 *     buzilardi va task_achievement asossiz jarimaga borardi).
 */
import { describe, expect, it } from 'vitest'
import { analyzeSpeaking, analyzeSpeakingText, analyzeWriting, speakingScore } from '../lib/analyze'
import { skillEvidence } from '../lib/selectors'
import { emptyData } from '../lib/types'
import { a1 } from '../content'
import type { WritingTask } from '../content/types'

const cleanA1 =
  'I am twelve years old. I go to school every day and I like my teacher. ' +
  'My family has five people and we eat dinner together. We are happy.'

const stubTask: WritingTask = {
  id: 't-stub',
  level: 'A1',
  genre: 'paragraph',
  promptEn: 'About your family.',
  instructionUz: 'Oilangiz haqida yozing.',
  minWords: 25,
  maxWords: 80,
  minutes: 10,
  criteria: ['task_achievement', 'coherence', 'lexical_resource', 'grammatical_range', 'accuracy'],
  mustInclude: [{ pattern: 'my family', whyUz: 'Oilangizni titlang.' }],
}

describe('analyzeWriting — töğri matn jazolanmasin', () => {
  it('toza A1 matnida soxta kelişuv (agreement) xatosi çiqmaydi', () => {
    const a = analyzeWriting(cleanA1, stubTask)
    const agreement = a.errors.filter((e) => e.kind === 'agreement')
    expect(agreement, `topildi: ${JSON.stringify(agreement.map((e) => e.correction))}`).toEqual([])
    expect(a.criteriaScores.accuracy).toBe(5)
  })

  it('haqiqiy kelişuv xatosi esa topiladi („he go“)', () => {
    const a = analyzeWriting(cleanA1 + ' He go to the market.', stubTask)
    const agreement = a.errors.filter((e) => e.kind === 'agreement')
    expect(agreement).toHaveLength(1)
    expect(agreement[0]!.correction).toBe('He goes')
  })
})

describe('analyzeWriting — mustInclude qidiruvi', () => {
  it.each([
    ["didn't", 'I didn’t go out.'],
    ["didn't", 'I did not go out.'],
    ['i have', 'I’ve been to Khiva.'],
    ['will', 'It won’t rain.'],
  ])('«%s» bor: %s', (pattern, text) => {
    const a = analyzeWriting(text, { ...stubTask, mustInclude: [{ pattern, whyUz: 'Kerak.' }] })
    expect(a.errors.filter((e) => e.kind === 'content')).toEqual([])
  })

  it('naqş matn örtasida bölsa ham topiladi', () => {
    const text = 'Yesterday my family and friends went out last weekend because it was sunny. ' + cleanA1
    const a = analyzeWriting(text, {
      ...stubTask,
      mustInclude: [{ pattern: 'my family weekend', whyUz: 'Oilangiz haqida.' }],
    })
    const contentErrors = a.errors.filter((e) => e.kind === 'content')
    expect(contentErrors).toEqual([])
    expect(a.criteriaScores.task_achievement).toBeGreaterThanOrEqual(4)
  })

  it('loyihadagi barça yoziş topşiriqlarida köp sözli naqşlar topiladi (model javob)', () => {
    const bad: string[] = []
    for (const task of a1.writing) {
      if (!task.modelAnswerEn) continue
      const a = analyzeWriting(task.modelAnswerEn, task)
      const missed = a.errors.filter((e) => e.kind === 'content')
      if (missed.length) bad.push(`${task.id}: ${missed.map((m) => m.correction).join(', ')}`)
    }
    expect(bad, `Model javobda topilmagan mustInclude:\n${bad.join('\n')}`).toEqual([])
  })
})

describe('analyzeSpeaking — baho va izoh bir-biriga zid bölmasin', () => {
  const task = { minSeconds: 30, targetSeconds: 60 }

  it('juda sekin gapiriş (wpm < 60) „ravon“ deb 5 ball olmaydi', () => {
    // 20 sekundda 20 so‘z → 60 wpm emas, ~? hisoblab tekshiramiz.
    const transcript = 'I like my cat. My cat is small. I feed my cat. I love my cat.'
    const a = analyzeSpeaking(transcript, 25, task)
    expect(a.wpm).toBeLessThan(60)
    expect(a.fluency).toBeLessThanOrEqual(2)
    expect(a.notesUz.some((n) => n.includes('sekin'))).toBe(true)
  })

  it('me’yordagi tezlik (100 wpm) yuqori ravonlik oladi', () => {
    const transcript = Array(12).fill('I go to school every day and I learn English words').join('. ')
    const a = analyzeSpeaking(transcript, 60, task)
    expect(a.wpm).toBeGreaterThan(90)
    expect(a.wpm).toBeLessThanOrEqual(190)
    expect(a.fluency).toBe(5)
  })
})

describe('analyzeSpeakingText — matnli muqobil javob ham baholanadi', () => {
  const task = { minSeconds: 30, targetSeconds: 60 }
  const text =
    'I am twelve years old. I usually go to school by bus because it is far. I can read and write English. ' +
    'Yesterday I went to the park with my friends and we played football.'

  it('ravonlik ölçanmaydi va bahoga kirmaydi; luğat va grammatika baholanadi', () => {
    const a = analyzeSpeakingText(text, task)
    expect(a.mode).toBe('text')
    expect(a.fluency).toBe(0)
    expect(a.wpm).toBe(0)
    expect(a.grammar).toBe(5)
    expect(a.lexis).toBeGreaterThan(0)
    expect(speakingScore(a)).toBe(Math.round(((a.grammar + a.lexis) / 2 / 5) * 100))
  })

  it('qisqa matn uçun hajm past va izoh beriladi', () => {
    const a = analyzeSpeakingText('I like cats.', task)
    expect(a.length).toBe(0)
    expect(a.notesUz.some((n) => n.includes('qisqa'))).toBe(true)
  })

  it('matnli javob gapiriş dalili sifatida hisobga olinadi (eski: heç qaçon)', () => {
    const a = analyzeSpeakingText(text, task)
    const data = {
      ...emptyData('u1'),
      speaking: [
        { id: 'sp-1', taskId: 't', audioBlobStored: false, durationSec: 0, transcript: null, transcriptionEngine: 'none' as const, analysis: a, textAnswer: text, createdAt: Date.now() },
      ],
    }
    // Faqat öz könikmasiga: öqiş, tinglaş va yoziş dalili özgarmaydi
    expect(skillEvidence(data).map((e) => [e.skill, e.evidenceCount])).toEqual([['reading', 0], ['listening', 0], ['writing', 0], ['speaking', 1]])
    const sp = skillEvidence(data).find((e) => e.skill === 'speaking')!
    expect(sp.evidenceCount).toBe(1)
    expect(sp.score).toBe(speakingScore(a))
  })

  it('ovozli javob bahosi avvalgidek: ravonlik, grammatika, luğat örtaçasi', () => {
    const a = analyzeSpeaking('I go to school every day. I can read. I like it because it is fun.', 20, task)
    expect(speakingScore(a)).toBe(Math.round(((a.fluency + a.grammar + a.lexis) / 3 / 5) * 100))
  })
})

describe('analyzeWriting — töğri jumla xato deb belgilanmasin', () => {
  const kinds = (t: string) => analyzeWriting(t, stubTask).errors.filter((e) => e.kind !== 'content').map((e) => e.correction)
  it('yordamçi fe’ldan keyin boş şakl töğri', () => {
    expect(kinds('Does she like tea? Can he go home? It didn’t rain, did it want to? Let it go.')).toEqual([])
    expect(kinds('She Like tea and it want milk.')).toEqual(['She likes', 'it wants'])
  })
  it('“i’m” (egri apostrof) va “i.e.” yakka “i” emas', () => {
    expect(kinds('We drink tea, i.e. green tea, and i’m happy.')).toEqual([])
  })
  it('-ed fe’llar ötgan zamon deb sanaladi, “need” esa yöq', () => {
    const range = (t: string) => analyzeWriting(t, stubTask).criteriaScores.grammatical_range
    expect(range('We visited our aunt.')).toBe(range('We need our aunt.') + 1)
  })
})
