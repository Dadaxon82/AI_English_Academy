/**
 * Writing / Speaking tahlili — QOIDAVIY (rule-based) dvigatel.
 *
 * Loyiha talabi: "AI Writing tahlili mavjud bo'lmasa, sodda qoidaviy
 * tekshiruv va foydali ko'rsatmalardan foydalaning. AI xizmatini ulangan
 * deb ko'rsatib, amalda mavjud bo'lmagan natija yasama."
 *
 * Shuning uchun bu yerda har bir baholashning OCHIG'ICH qoidasi bor va
 * natijada `engine: 'rule-based'` ko'rsatiladi.
 */

import type { WritingTask } from '../content/types'
import { fullForm } from './check'
import type { CoreCriterionKey, SpeakingAnalysis, WritingAnalysis } from './types'

const CRITERIA_UZ: Record<CoreCriterionKey, string> = {
  task_achievement: 'Topşiriq bajarilişi',
  coherence: 'Mantiqiy boğlaniş',
  lexical_resource: 'Luğat boyligi',
  grammatical_range: 'Grammatik qamrov',
  accuracy: 'Aniqlik',
}

export function criterionLabelUz(k: CoreCriterionKey): string {
  return CRITERIA_UZ[k]
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length
}

function sentences(text: string): string[] {
  return text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

/** Yozma matnni qoida bilan tekshirish. */
export function analyzeWriting(text: string, task: WritingTask): WritingAnalysis {
  const words = countWords(text)
  const sents = sentences(text)
  const unique = uniqueWords(text)
  const errors: WritingAnalysis['errors'] = []
  const strengthsUz: string[] = []
  const weaknessesUz: string[] = []

  // --- 1. Aniq, tez tekshiriladigan xatolar ---
  const rules: { re: RegExp; kind: string; fix: (m: RegExpExecArray) => string | null; why: string }[] = [
    { re: /\bi\b(?!['’]|\.e\b)/g, kind: 'capitalization', fix: () => 'I', why: 'Ingliz tilida “I” har doim katta harf bilan yoziladi.' },
    { re: /\bdont\b/gi, kind: 'punctuation', fix: () => "don't", why: 'Apostrof tuşib qolgan.' },
    { re: /\bcant\b/gi, kind: 'punctuation', fix: () => "can't", why: 'Apostrof tuşib qolgan.' },
    { re: /\bim\b(?=\s)/gi, kind: 'contraction', fix: () => "I'm", why: 'Qisqartirma apostrof bilan yoziladi.' },
    { re: /\bive\b/gi, kind: 'contraction', fix: () => "I've", why: 'Apostrof kerak.' },
    { re: /\ba m\b/g, kind: 'spacing', fix: () => 'am', why: '“am” bir söz.' },
    { re: /\bisnt\b/gi, kind: 'punctuation', fix: () => "isn't", why: 'Apostrof tuşib qolgan.' },
    { re: /\bgonna\b/gi, kind: 'register', fix: () => 'going to', why: 'Rasmiy yozuvda “gonna” işlatilmaydi.' },
    { re: /\bthx\b/gi, kind: 'register', fix: () => 'thanks', why: 'Qisqartirma rasmiy uslubga mos emas.' },
    { re: /\bwich\b/gi, kind: 'spelling', fix: () => 'which', why: 'Imlo xatosi.' },
    { re: /\bbecouse\b/gi, kind: 'spelling', fix: () => 'because', why: 'Imlo xatosi.' },
    { re: /\bteh\b/gi, kind: 'spelling', fix: () => 'the', why: 'Imlo xatosi.' },
    { re: /\brecieve\b/gi, kind: 'spelling', fix: () => 'receive', why: 'Imlo xatosi.' },
    { re: /\b(alot)\b/gi, kind: 'spacing', fix: () => 'a lot', why: 'Ikki söz bilan yoziladi.' },
    {
      // FaqAT uchinchi shaxs birlikdagi xato tutadi: "he go" → "he goes".
      // Birinchi/ikkinchi shaxs ("I go", "we like") AVTODAN TO'G'RI — ularni
      // xato deb sanash toza A1 matnini sun'iy pasaytirardi (ESKI BUG).
      // Oldida yordamchi fe'l bo'lsa bosh shakl TO'G'RI: "Does she like…", "Can he go…", "Let it go".
      re: /\b(?:(do|does|did|can|could|will|would|shall|should|must|may|might|let|make|makes|made|help|helped)(?:n['’]?t)?\s+)?(he|she|it)\s+(go|do|have|like|want|need)\b(?!e?s\b|n['’]t)/gi,
      kind: 'agreement',
      fix: (m) => {
        const map: Record<string, string> = { go: 'goes', do: 'does', have: 'has', like: 'likes', want: 'wants', need: 'needs' }
        return m[1] ? null : `${m[2]} ${map[m[3]!.toLowerCase()]}`
      },
      why: 'Uçinçi şaxs birlikda fe’lga -s/-es qöşiladi.',
    },
  ]

  const seen = new Set<string>()
  for (const r of rules) {
    let m: RegExpExecArray | null
    r.re.lastIndex = 0
    while ((m = r.re.exec(text)) !== null) {
      const correction = r.fix(m)
      if (correction === null) continue
      const key = `${r.kind}:${m[0].toLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)
      errors.push({
        excerpt: sliceAround(text, m.index, m[0].length),
        kind: r.kind,
        correction,
        whyUz: r.why,
      })
      if (errors.length >= 12) break
    }
  }

  // --- 2. So'z xilma-xilligi (lexical variety) ---
  let lexical: number
  if (unique.size === 0) lexical = 0
  else {
    const ratio = unique.size / Math.max(1, words)
    lexical = clamp(Math.round(ratio * 10), 0, 5)
  }

  // --- 3. Bog'lanish (linkers) va nuqtali belgilar ---
  const linkers = (text.toLowerCase().match(/\b(and|but|because|so|then|after|before|when|also|first|next|finally|however)\b/g) ?? []).length
  const coherence = clamp(1 + Math.round(linkers / 2) + (sents.length >= 3 ? 1 : 0), 0, 5)

  // --- 4. Topshiriq bajarilishi: hajm + mustInclude ---
  let hit = 0
  for (const need of task.mustInclude ?? []) {
    const found = containsLoose(text, need.pattern)
    if (!found) {
      errors.push({ excerpt: '—', kind: 'content', correction: need.pattern, whyUz: `Topşiriqda bu ma’no kutiladi: ${need.whyUz}` })
    } else hit++
  }
  const lenScore = words < task.minWords ? (words >= task.minWords * 0.7 ? 2 : 0) : words > task.maxWords ? 3 : 4
  const needCount = (task.mustInclude ?? []).length
  const taskAchievement = clamp(Math.round(lenScore * 0.5 + (needCount === 0 ? 2.5 : (hit / needCount) * 2.5)), 0, 5)

  // --- 5. Grammatik qamrov: zamon xilma-xilligi ---
  const tenses = [
    /\b(am|is|are)\b/i.test(text),
    /\b(was|were)\b/i.test(text),
    /\b[a-z]+ing\b/i.test(text),
    /\b(can|must|should|will|would|could)\b/i.test(text),
    /\b(?!(?:need|feed|speed|seed|weed|hundred|indeed|embed|naked|wicked|sacred)\b)([a-z]{2,}ed|gone|been|done|had|went|saw)\b/i.test(text),
  ].filter(Boolean).length
  const grammarRange = clamp(1 + tenses, 0, 5)

  // --- 6. Aniqlik: xatolar zichligi ---
  const accuracy = clamp(5 - Math.round((errors.length / Math.max(1, sents.length)) * 2), 0, 5)

  const criteriaScores: Record<CoreCriterionKey, number> = {
    task_achievement: taskAchievement,
    coherence,
    lexical_resource: lexical,
    grammatical_range: grammarRange,
    accuracy,
  }

  if (words >= task.minWords) strengthsUz.push(`Hajm talabi bajarildi: ${words} söz.`)
  if (linkers >= 3) strengthsUz.push('Gaplar boğlovçilar bilan mantiqiy boğlangan.')
  if (unique.size >= words * 0.55 && words > 20) strengthsUz.push('Söz boyligi yaxşi — takrorlar kam.')
  if (errors.length === 0) strengthsUz.push('Tekşirilgan asosiy xatolar topilmadi.')

  if (words < task.minWords) weaknessesUz.push(`Matn qisqa: ${words} söz, kamida ${task.minWords} kerak.`)
  if (linkers < 2) weaknessesUz.push('Boğlovçilar kam: and, but, because, then, so qöşing.')
  if (sents.length < 3) weaknessesUz.push('Gaplar soni kam — fikrlarni alohida gaplarga böling.')
  if (errors.length > 0) weaknessesUz.push(`${errors.length} ta tuzatiladigan xato bor (pastda körsatilgan).`)

  const suggestionsUz = buildSuggestions(criteriaScores, task)

  return {
    engine: 'rule-based',
    criteriaScores,
    errors,
    strengthsUz,
    weaknessesUz,
    suggestionsUz,
    wordCount: words,
  }
}

function buildSuggestions(scores: Record<CoreCriterionKey, number>, task: WritingTask): string[] {
  const out: string[] = []
  if (scores.task_achievement < 3) out.push(`Topşiriqdagi har bir bandni alohida gap bilan javoblang (hajm: ${task.minWords}–${task.maxWords} söz).`)
  if (scores.coherence < 3) out.push('Fikrlarni first / next / then / finally bilan tartiblang.')
  if (scores.lexical_resource < 3) out.push('Bir sözni takrorlamang — sinonim izlang (vocabulary bölimidan foydalaning).')
  if (scores.grammatical_range < 3) out.push(`${task.genre === 'email' ? 'Hozirgi va ötmiş zamonlarini birga' : 'Ikki xil zamonni'} işlatişga harakat qiling.`)
  if (scores.accuracy < 3) out.push('Yozganingizdan söng har bir fe’lga e’tibor bering: kim işlayapti — -s kerakmi?')
  out.push('Qayta yozib, eski va yangi versiyani soliştiring — ösiş şu taqqoslaşda körinadi.')
  return out.slice(0, 5)
}

function containsLoose(text: string, pattern: string): boolean {
  // Telefon klaviaturasi ’ qöyadi, öquvçi «I'm» örniga «I am» ham yozadi: ikkalasi bir xil.
  const plain = (s: string) => s.toLowerCase().replace(/[’‘`]/g, "'")
  const t = fullForm(plain(text))
  const p = fullForm(plain(pattern))
  if (plain(text).includes(plain(pattern)) || t.includes(p)) return true
  // So'zlarni tartibdagi oraliq bilan ham qidirish (a ... b).
  // ESKI BUG: qator boshiga `^` va oxiriga `$` qo'yilgani uchun naqsh faqat
  // matnning BOSHIDA va OXIRIDA to'g'ri kelganda ishlardi — "my family went
  // out last weekend blah" topilmas, `task_achievement` asossiz jarimaga
  // borardi. Endi anchor yo'q.
  const parts = p.split(/\s+/).filter(Boolean)
  if (parts.length <= 1) return false
  const re = new RegExp(parts.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\S]{0,40}?'), 'i')
  return re.test(t)
}

function sliceAround(text: string, idx: number, len: number): string {
  const from = Math.max(0, idx - 24)
  const to = Math.min(text.length, idx + len + 24)
  return `${from > 0 ? '…' : ''}${text.slice(from, to).trim()}${to < text.length ? '…' : ''}`
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

/**
 *Speaking tahlili (transkript + davomiylik asosida).
 * Baho rasmiy imtihon natijasi EMMAS — disclaimer bilan qaytadi.
 */
export function analyzeSpeaking(transcript: string, durationSec: number, task: { minSeconds: number; targetSeconds: number }): SpeakingAnalysis {
  const words = countWords(transcript)
  const sents = sentences(transcript)
  const wpm = durationSec > 0 ? Math.round((words / durationSec) * 60) : 0

  const lengthScore = clamp(
    durationSec < task.minSeconds ? (durationSec >= task.minSeconds * 0.6 ? 1 : 0) : durationSec >= task.targetSeconds ? 5 : 3,
    0,
    5,
  )

  const unique = uniqueWords(transcript)
  const lexis = speakingLexis(unique, words)
  const grammar = speakingGrammar(transcript)

  // Ravonlik: so'z tezligi A1 uchun 60-140 wpm normal oralig'i.
  // ESKI BUG: 50-59 wpm (izohda "Gapirish sekin" deyilgan) baribir 5 ball
  // olardi — baho bilan izoh bir-biriga zid edi.
  const fluency = wpm === 0 ? 0 : wpm < 60 ? 2 : wpm > 190 ? 3 : 5

  const notesUz: string[] = []
  if (durationSec < task.minSeconds) notesUz.push(`Javob qisqa: ${durationSec}s. Kamida ${task.minSeconds} sekund gapirişga harakat qiling.`)
  if (wpm > 0 && wpm < 60) notesUz.push('Gapiriş sekin — gaplar orasidagi pauzalarni kamaytiring, kunni şu mavzuda 1 daqiqa maşq qilib köring.')
  if (unique.size <= 8 && words > 0) notesUz.push('Kam söz işlatdingiz — kunlik luğatdan 3–4 ta yangi sözni şu javobga qöşib köring.')
  if (sents.length < 3) notesUz.push('Fikrlarni alohida gaplarga böling: kim, nima, qaçon, nega.')
  if (notesUz.length === 0) notesUz.push('Yaxşi javob: davomiylik va tuziliş topşiriq me’yoriga mos.')

  return {
    engine: 'rule-based',
    fluency,
    lexis,
    grammar,
    length: lengthScore,
    wordCount: words,
    wpm,
    notesUz,
    disclaimerUz:
      'Bu baho maşq maqsadida berildi — rasmiy imtihon natijasi emas. Transkript avtomatik va aniq bölmasligi mumkin.',
  }
}

/**
 * Matnli muqobil javob tahlili — mikrofon yoki transkripsiya ishlamaganda.
 *
 * ESKI BUG: tahlil faqat transkript bo'lsa ishlardi — Firefox'da yoki
 * mikrofonsiz foydalanuvchi gapirish bo'yicha dalil to'play olmas, shuning
 * uchun keyingi daraja unga hech qachon tavsiya qilinmasdi.
 *
 * Ravonlik (tezlik, pauzalar) matndan O'LCHAB BO'LMAYDI: `mode: 'text'`,
 * `fluency`/`wpm` = 0 va u bahoga kirmaydi (`speakingScore`). Hajm og'zaki
 * me'yorga aylantiriladi: A1 uchun pastki chegara 60 wpm — topshiriqdagi har
 * sekundga ~1 so'z.
 */
export function analyzeSpeakingText(text: string, task: { minSeconds: number; targetSeconds: number }): SpeakingAnalysis {
  const words = countWords(text)
  const sents = sentences(text)
  const unique = uniqueWords(text)
  const minWords = Math.round(task.minSeconds)
  const targetWords = Math.round(task.targetSeconds)
  const length = clamp(words < minWords ? (words >= minWords * 0.6 ? 1 : 0) : words >= targetWords ? 5 : 3, 0, 5)

  const notesUz = ['Matnli javob: ravonlik va talaffuz baholanmadi — imkon bölsa javobni ovoz bilan ham yozib köring.']
  if (words < minWords) notesUz.push(`Javob qisqa: ${words} söz. Kamida ${minWords} söz yozişga harakat qiling.`)
  if (unique.size <= 8 && words > 0) notesUz.push('Sözlar kam — kunlik luğatdan 3–4 ta yangi sözni şu javobga qöşib köring.')
  if (sents.length < 3) notesUz.push('Fikrlarni alohida gaplarga böling: kim, nima, qaçon, nega.')

  return {
    engine: 'rule-based',
    mode: 'text',
    fluency: 0,
    lexis: speakingLexis(unique, words),
    grammar: speakingGrammar(text),
    length,
    wordCount: words,
    wpm: 0,
    notesUz,
    disclaimerUz: 'Bu baho maşq maqsadida berildi — rasmiy imtihon natijasi emas. Matnli javobda ravonlik ölçanmaydi.',
  }
}

/** Yozish bahosi 0..100 — besh mezon (0..5) o'rtachasi. */
export function writingScore(a: WritingAnalysis): number {
  const avg = Object.values(a.criteriaScores).reduce((x, y) => x + y, 0) / 5
  return Math.round((avg / 5) * 100)
}

/** Gapirish bahosi 0..100. Matnli javobda ravonlik o'lchanmagani uchun hisobga olinmaydi. */
export function speakingScore(a: SpeakingAnalysis): number {
  const avg = a.mode === 'text' ? (a.grammar + a.lexis) / 2 : (a.fluency + a.grammar + a.lexis) / 3
  return Math.round((avg / 5) * 100)
}

function uniqueWords(text: string): Set<string> {
  return new Set(text.toLowerCase().replace(/’/g, "'").match(/[a-z']+/g) ?? [])
}

function speakingLexis(unique: Set<string>, words: number): number {
  return clamp(unique.size <= 5 ? 1 : Math.round((unique.size / Math.max(1, words)) * 8), 0, 5)
}

/** Tuzilmalar xilma-xilligi (0..5) — ovozli va matnli javob uchun bir xil qoida. */
function speakingGrammar(text: string): number {
  const structures = [
    /\b(i|we)\s+(am|'m)\s+/i.test(text),
    /\b(go|goes|went|going)\b/i.test(text),
    /\b(can|cannot|can't)\b/i.test(text),
    /\b(because|so|but|and then)\b/i.test(text),
    /\b(yesterday|last week|tomorrow|usually|every day)\b/i.test(text),
  ].filter(Boolean).length
  return clamp(1 + structures, 0, 5)
}
